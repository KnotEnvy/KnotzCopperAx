// Animator: plays baked clips on one model with crossfades, loop/one-shot, speed, time-warp to a duration,
// normalized-time events, and hitstop-aware time.
//
//   const an = new Animator(model, { library, rig: 'humanoid', character: 'brann' });
//   an.play('light_1', { fade: 0.06, duration: 26 / 60 })   // time-warp the clip to a move's length
//   an.play('idle')                                          // loops if the ClipDef says loop:true
//   an.on('footstep', (e) => ...)                           // ClipDef events { t|f|n, name, ... }
//   an.normalizedTime / an.done / an.name
//
// Timing model: tick(dt) runs in the SIM (skipped while the actor is in hitstop) and advances the logical
// clock + fires events. render(visualTime) runs every frame and advances the THREE.AnimationMixer to the
// interpolated actor-local time, so slow-mo and hitstop look smooth at any frame rate.
import * as THREE from 'three';
import { RigInfo } from './retarget.js';

export class Animator {
  constructor(model, { library, rig = 'humanoid', character = null } = {}) {
    this.model = model;
    this.library = library;
    this.rig = rig;
    this.character = character;
    this.rigInfo = RigInfo.of(model);
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = new Map();   // name → [actionA, actionB] (B used for self-crossfade restarts)
    this.cur = null;            // { name, clip, action, time, duration, loop, speed, done, events, evIdx }
    this.listeners = new Map();
    this.visualTime = 0;
    this._applied = 0;
    this.speed = 1;
    /** Additive/override hooks for specialists: called after the mixer each frame (e.g. look-at, springs). */
    this.postProcessors = [];
  }

  has(name) { return !!this.library && this.library.has(name, { rig: this.rig, character: this.character }); }

  on(name, fn) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name).add(fn);
    return () => this.listeners.get(name).delete(fn);
  }

  _emit(ev) {
    const run = (set) => { if (set) for (const fn of set) fn(ev, this); };
    run(this.listeners.get(ev.name));
    run(this.listeners.get('*'));
  }

  _action(name, alt = false) {
    let pair = this.actions.get(name);
    if (!pair) {
      const clip = this.library && this.library.clip(name, this.rigInfo, { rig: this.rig, character: this.character });
      if (!clip) return null;
      const a = this.mixer.clipAction(clip);
      const b = this.mixer.clipAction(clip.clone());
      pair = [a, b];
      this.actions.set(name, pair);
    }
    return alt ? pair[1] : pair[0];
  }

  /**
   * @param {string} name   clip name (falls back through opts.fallback list if missing)
   * @param {object} o      { fade=0.12, speed=1, loop (default: clip def), restart=false, duration (s), startAt (normalized), fallback: [] }
   * @returns {boolean} true if a clip is now playing
   */
  play(name, o = {}) {
    if (this.cur && this.cur.name === name && !o.restart && !this.cur.done) {
      if (o.speed !== undefined) this.setSpeed(o.speed);
      return true;
    }
    let action = this._action(name);
    if (!action && o.fallback) {
      for (const f of o.fallback) { action = this._action(f); if (action) { name = f; break; } }
    }
    if (!action) return false;
    const clip = action.getClip();
    const prev = this.cur;
    let useAlt = false;
    if (prev && prev.name === name) useAlt = prev.action === action; // restart same clip → crossfade from its twin
    if (useAlt) action = this._action(name, true);
    const loop = o.loop !== undefined ? o.loop : !!clip.userData.loop;
    const duration = o.duration || clip.duration;
    const speed = (o.speed ?? 1) * (clip.duration / duration);
    action.reset();
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !loop;
    action.timeScale = speed;
    action.setEffectiveWeight(1);
    const startAt = (o.startAt || 0) * clip.duration;
    action.time = startAt;
    const fade = o.fade ?? 0.12;
    if (prev && prev.action && fade > 0) {
      action.play();
      prev.action.crossFadeTo(action, fade, false);
    } else {
      if (prev && prev.action) prev.action.stop();
      action.play();
    }
    const events = clip.userData.events || [];
    this.cur = { name, clip, action, time: startAt, duration: clip.duration, loop, speed, baseSpeed: speed, mul: 1, done: false, events, evIdx: events.findIndex((e) => e.t >= startAt) };
    if (this.cur.evIdx < 0) this.cur.evIdx = events.length;
    return true;
  }

  stop() { this.mixer.stopAllAction(); this.cur = null; }

  /** Multiply the current clip's playback rate (e.g. walk cycle matched to ground speed). */
  setSpeed(m) { const c = this.cur; if (!c) return; c.mul = m; c.speed = c.baseSpeed * m; c.action.timeScale = c.speed; }

  get name() { return this.cur ? this.cur.name : null; }
  get time() { return this.cur ? this.cur.time : 0; }
  get normalizedTime() { return this.cur ? Math.min(1, this.cur.time / this.cur.duration) : 0; }
  get done() { return !this.cur || this.cur.done; }

  /** Sim tick: logical clock + events. */
  tick(dt) {
    this.visualTarget = undefined;
    const c = this.cur;
    if (!c || c.done) return;
    const prevT = c.time;
    c.time += dt * c.speed;
    if (c.loop) {
      if (c.time >= c.duration) {
        // fire remaining events, wrap
        this._fire(prevT, c.duration);
        c.time %= c.duration;
        c.evIdx = 0;
        this._fire(0, c.time);
        this._emit({ name: 'loop', clip: c.name });
      } else this._fire(prevT, c.time);
    } else {
      if (c.time >= c.duration) { c.time = c.duration; this._fire(prevT, c.time + 1e-6); c.done = true; this._emit({ name: 'end', clip: c.name }); }
      else this._fire(prevT, c.time);
    }
  }

  _fire(t0, t1) {
    const c = this.cur;
    while (c.evIdx < c.events.length && c.events[c.evIdx].t < t1) {
      const e = c.events[c.evIdx++];
      if (e.t >= t0 - 1e-6) this._emit({ ...e, clip: c.name });
    }
  }

  /** Render: advance the mixer to `visualTime` (actor-local seconds, interpolated). */
  render(visualTime) {
    if (this._applied === 0 && this.visualTime === 0) this._applied = visualTime;
    let d = visualTime - this._applied;
    if (d < 0) d = 0;
    if (d > 0.25) d = 0.25;
    this._applied = visualTime;
    this.mixer.update(d);
    for (const p of this.postProcessors) p(d, this);
  }

  dispose() { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.model); }
}
