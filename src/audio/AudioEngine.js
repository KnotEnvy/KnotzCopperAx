// AudioEngine (game.audio): WebAudio mixer + synthesized SFX banks (src/audio/banks/<id>.js) + music cues.
//
//   audio.play(id, { volume=1, pitch=1, pan=0, bus='sfx' })   safe no-op until an AudioContext is running
//   audio.unlock()   called on the first user gesture (keydown/pointerdown/gamepad); captures may autoplay
//   audio.buses: master → { sfx, music, ui }   audio.duck(amount, seconds)
// Bank module: { id, sounds: { name(ctx, out, opts) } } — each sound schedules nodes into `out` (a GainNode)
// at ctx.currentTime. Game events are mapped to sounds in _wire() (the audio specialist owns this mapping).
import { registries } from '../core/registries.js';
import { reportError } from '../core/log.js';
import { EV } from '../core/EventBus.js';

export class AudioEngine {
  constructor(game) {
    this.game = game;
    this.name = 'audio';
    this.order = 95;
    this.freezable = false;
    this.ctx = null;
    this.sounds = new Map();
    this.buses = {};
    this.volume = { master: 0.8, sfx: 1, music: 0.6, ui: 0.8 };
    this.enabled = !game.params.raw.has('mute');
    this._last = new Map();
    const unlock = () => this.unlock();
    window.addEventListener('keydown', unlock, { once: false });
    window.addEventListener('pointerdown', unlock, { once: false });
    this._wire();
  }

  async preload() {
    const banks = await registries.sfx.loadAll();
    for (const [, b] of banks) for (const [name, fn] of Object.entries(b.sounds || {})) this.sounds.set(name, fn);
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const master = this.ctx.createGain(); master.gain.value = this.volume.master;
        const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        master.connect(comp); comp.connect(this.ctx.destination);
        this.buses.master = master;
        for (const b of ['sfx', 'music', 'ui']) { const g = this.ctx.createGain(); g.gain.value = this.volume[b]; g.connect(master); this.buses[b] = g; }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { reportError('audio.unlock', e); }
  }

  get running() { return !!(this.ctx && this.ctx.state === 'running'); }

  play(id, o = {}) {
    if (!this.enabled || !this.running) return;
    const fn = this.sounds.get(id);
    if (!fn) return;
    // Voice limiting: same sound at most every 25 ms.
    const now = this.ctx.currentTime, last = this._last.get(id) || 0;
    if (now - last < 0.025) return;
    this._last.set(id, now);
    try {
      const out = this.ctx.createGain();
      out.gain.value = o.volume ?? 1;
      let node = out;
      if (o.pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); out.connect(p); node = p; }
      node.connect(this.buses[o.bus || 'sfx']);
      fn(this.ctx, out, { pitch: o.pitch ?? 1, ...o });
      setTimeout(() => { try { out.disconnect(); if (node !== out) node.disconnect(); } catch { /* */ } }, 3000);
    } catch (e) { reportError(`audio:${id}`, e); }
  }

  duck(amount = 0.5, seconds = 0.5) {
    if (!this.running) return;
    const g = this.buses.music.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(this.volume.music * (1 - amount), t, 0.03); g.setTargetAtTime(this.volume.music, t + seconds, 0.2);
  }

  /** Screen-space pan for an actor (−1 left … +1 right). */
  panFor(actor) {
    const cam = this.game.cameraRig;
    if (!cam || !actor) return 0;
    const r = cam.visibleRange();
    return ((actor.pos.x - r.xMin) / Math.max(1, r.xMax - r.xMin)) * 2 - 1;
  }

  _wire() {
    const bus = this.game.bus;
    bus.on(EV.ATTACK_ACTIVE, (e) => this.play('swing', { pitch: e.hit && e.hit.level === 'heavy' ? 0.75 : 1 + this.game.fxRng.range(-0.08, 0.08), pan: this.panFor(e.actor) * 0.6, volume: 0.6 }));
    bus.on(EV.HIT, (e) => this.play(e.level === 'heavy' || e.knockdown ? 'hit_heavy' : 'hit_light', { pitch: 1 + this.game.fxRng.range(-0.1, 0.1), pan: this.panFor(e.target) * 0.6 }));
    bus.on(EV.LAND, (e) => { if (e.body || e.speed > 6) this.play('thud', { volume: e.body ? 0.9 : 0.5, pan: this.panFor(e.actor) * 0.5 }); });
    bus.on(EV.CHARGE, (e) => { if (e.level) this.play('ui_move', { pitch: 0.7 + e.level * 0.25, volume: 0.35 + e.level * 0.12, pan: this.panFor(e.actor) * 0.5 }); });
    bus.on(EV.GRAB, (e) => this.play('hit_light', { pitch: 0.7, volume: 0.5, pan: this.panFor(e.actor) * 0.5 }));
    bus.on(EV.THROW, (e) => this.play('swing', { pitch: 0.6, volume: 0.8, pan: this.panFor(e.actor) * 0.6 }));
    bus.on(EV.POT_PICKUP, (e) => this.play(e.kind === 'food' ? 'pickup_food' : 'pickup_pot', { bus: 'ui' }));
    bus.on(EV.MAGIC_CAST, () => { this.play('magic_rise'); this.duck(0.6, 2); });
  }

  update() {}
}
