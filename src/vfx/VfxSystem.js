// VfxSystem (game.vfx): effect registry front-end + shared particle pools + pooled flash lights.
//
//   vfx.spawn(id, opts)     run src/vfx/effects/<id>.js → effect.spawn(vfx, opts). Sync if preloaded, else queued.
//   vfx.add / vfx.alpha     ParticlePool (additive / alpha-blended) → pool.emit({...})
//   vfx.light(pos, { color, intensity, distance, life })   short-lived point-light flash (fixed pool, no shader recompiles)
//   vfx.group               THREE.Group for effect meshes (rings, decals) → vfx.track(obj, life, update?)
//   vfx.rng                 cosmetic RNG (game.fxRng)
// Default bus wiring (hit → spark, land → dust, footstep → puff) lives in vfx/ScreenFx.js + here.
// Particles simulate on render frames with frameDt × game.timeScale, so slow-mo is smooth and hitstop
// doesn't freeze sparks.
import * as THREE from 'three';
import { ParticlePool } from './ParticleSystem.js';
import { registries } from '../core/registries.js';
import { reportError } from '../core/log.js';
import { EV } from '../core/EventBus.js';
import { ScreenFx } from './ScreenFx.js';

export class VfxSystem {
  constructor(game) {
    this.game = game;
    this.name = 'vfx';
    this.order = 60;
    this.freezable = false;
    this.rng = game.fxRng;
    this.scale = game.quality.particleScale;
    const cap = game.quality.maxParticles;
    this.add = new ParticlePool({ capacity: Math.round(cap * 0.6), additive: true, name: 'vfx_add' });
    this.alpha = new ParticlePool({ capacity: Math.round(cap * 0.4), additive: false, name: 'vfx_alpha' });
    this.group = new THREE.Group();
    this.group.name = 'vfx';
    this.group.add(this.alpha.mesh, this.add.mesh);
    game.scene.add(this.group);
    this.tracked = [];
    this.lights = [];
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xffc080, 0, 8, 2);
      l.castShadow = false;
      this.group.add(l);
      this.lights.push({ light: l, t: 0, life: 0, base: 0 });
    }
    this.queue = [];
    this.scope = game.bus.scope();
    this.screen = new ScreenFx(game, this);
    this._wire();
  }

  async preload() {
    const all = await registries.effects.loadAll();
    for (const [id, fx] of all) { try { if (fx.preload) await fx.preload(this); } catch (e) { reportError(`vfx:${id}.preload`, e); } }
    return all;
  }

  /** Run an effect by id. Returns whatever the effect returns (handle) or null if not loaded yet. */
  spawn(id, opts = {}) {
    const fx = registries.effects.get(id);
    if (fx) {
      try { return fx.spawn(this, opts); } catch (e) { reportError(`vfx:${id}`, e); return null; }
    }
    if (!registries.effects.has(id)) { reportError('vfx', new Error(`unknown effect '${id}'`)); return null; }
    this.game.track(registries.effects.load(id).then((m) => { if (m) try { m.spawn(this, opts); } catch (e) { reportError(`vfx:${id}`, e); } }));
    return null;
  }

  /** Short point-light flash from the fixed pool (steals the oldest). */
  light(pos, { color = 0xffc080, intensity = 30, distance = 7, life = 0.12 } = {}) {
    let slot = this.lights.find((s) => s.t >= s.life) || this.lights.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b));
    slot.light.position.set(pos.x, pos.y, pos.z);
    slot.light.color.set(color);
    slot.light.distance = distance;
    slot.base = intensity; slot.t = 0; slot.life = life;
    slot.light.intensity = intensity;
  }

  /** Keep an Object3D alive for `life` seconds, calling update(obj, t01, dt) each frame, then remove it. */
  track(obj, life, update = null, { dispose = true } = {}) {
    this.group.add(obj);
    this.tracked.push({ obj, life, t: 0, update, dispose });
    return obj;
  }

  _wire() {
    const bus = this.scope;
    bus.on(EV.HIT, (ev) => {
      const id = (ev.hit && ev.hit.spark) || 'hit_spark';
      this.spawn(id, { point: ev.point, dir: ev.dir, level: ev.level, damage: ev.damage, attacker: ev.attacker, target: ev.target, blocked: ev.blocked, killed: ev.killed });
    });
    bus.on(EV.LAND, (e) => { if (e.actor && (e.speed > 3 || e.body)) this.spawn('dust', { pos: e.actor.pos, amount: e.body ? 1.4 : Math.min(1.2, e.speed / 9), groundY: e.actor.groundY }); });
    // Heavy charge levels: a glint that grows per level + a warm light pop on the hero.
    bus.on(EV.CHARGE, (e) => {
      const h = e.actor; if (!h || !e.level) return;
      const col = ['#ffe2a8', '#ffb25a', '#fff6e0'][e.level - 1];
      const pos = { x: h.pos.x + h.facing * 0.35, y: h.pos.y + (h.height || 1.8) * 0.72, z: h.pos.z };
      this.spawn('sparkle', { pos, color: col, count: 6 + e.level * 6 });
      this.light(pos, { color: e.level === 3 ? 0xfff0d0 : 0xffb060, intensity: 14 + e.level * 12, distance: 5, life: 0.18 });
    });
    bus.on(EV.THROW, (e) => { if (e.actor) this.spawn('dust', { pos: e.actor.pos, amount: 0.6, groundY: e.actor.groundY }); });
    bus.on(EV.FOOTSTEP, (e) => { if (e.actor && e.actor.fsm && e.actor.fsm.is('run')) this.spawn('dust', { pos: e.actor.pos, amount: 0.25, groundY: e.actor.groundY }); });
  }

  update() {}

  render(alpha, frameDt) {
    const dt = Math.min(0.1, frameDt) * this.game.timeScale;
    this.add.update(dt);
    this.alpha.update(dt);
    for (const s of this.lights) {
      if (s.t < s.life) { s.t += dt; const k = Math.max(0, 1 - s.t / s.life); s.light.intensity = s.base * k * k; }
      else s.light.intensity = 0;
    }
    for (let i = 0; i < this.tracked.length; i++) {
      const tr = this.tracked[i];
      tr.t += dt;
      const u = Math.min(1, tr.t / tr.life);
      if (tr.update) { try { tr.update(tr.obj, u, dt); } catch (e) { reportError('vfx.track', e); tr.t = tr.life; } }
      if (tr.t >= tr.life) {
        this.group.remove(tr.obj);
        if (tr.dispose) tr.obj.traverse((o) => { if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose(); if (o.material && !o.userData.sharedMaterial) o.material.dispose(); });
        this.tracked.splice(i--, 1);
      }
    }
    this.screen.render(frameDt);
  }

  clear() {
    this.add.clear(); this.alpha.clear();
    for (const tr of this.tracked) this.group.remove(tr.obj);
    this.tracked.length = 0;
  }

  dispose() { this.scope.dispose(); this.clear(); this.game.scene.remove(this.group); }
}
