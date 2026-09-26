// Dragon fire for bizarrians, built from the shared VFX pools (game.vfx.shape / add / alpha; ENGINE_API §8).
//   breathTick(game, mouth, facing, k, { color })   one tick of a fire-breath STREAM from `mouth` (world Vector3) along
//                                                   ±X; k = 0..1 intensity (ramps in/out). Cosmetic only (fxRng).
//   Fireball (projectile Actor): new Fireball(game, owner, { x, y, z, dir, speed, hit }) — flies along X, hits the
//   first foe of another team (combat.applyHit), bursts on impact / after `range`. Mount types keep one in flight.
import * as THREE from 'three';
import { Actor } from '../core/Actor.js';

const HOT = ['#fff6d0', '#ffb040'], MID = ['#ffc060', '#e0400c'], BLUEHOT = ['#e8f4ff', '#6ab8ff'];

export function breathTick(game, mouth, facing, k = 1, { blue = false } = {}) {
  const v = game.vfx;
  if (!v || !v.add || k <= 0) return;
  const r = game.fxRng || { range: (a, b) => a + Math.random() * (b - a) };
  const f = facing;
  // Flame tongues: axial shape quads streaming forward, widening with distance.
  if (v.shape && v.shape.emit) {
    for (let i = 0; i < 2; i++) {
      const len = r.range(1.1, 1.9) * k, dy = r.range(-0.12, 0.08), dz = r.range(-0.15, 0.15);
      v.shape.emit({ shape: 'flame', mode: 'axial', pos: [mouth.x + f * (0.55 + i * 0.7) * k, mouth.y + dy - i * 0.06, mouth.z + dz], dir: [f, dy - 0.08, dz * 0.5],
        vel: [f * 6.0, 0.35, dz * 2], drag: 2.5, size: [len, 0.5 + i * 0.35], grow: [0.35, 1.3], growY: [0.6, 1.8], ease: 'out', life: r.range(0.26, 0.38),
        color: [[1.0, 0.46, 0.08, 1], [0.55, 0.06, 0.01, 0]], intensity: 0.85, p0: [0.5, 0.8, 1.8, 0.45], seed: r.range(0, 1) });
    }
  }
  // Small hot throat + billowing fireballs widening into a cone + sparks (additive HDR, kept below white).
  v.add.emit({ pos: [mouth.x + f * 0.1, mouth.y, mouth.z], vel: [f * 3, 0, 0], life: 0.07, size: [0.18 * k, 0.28 * k], color: blue ? BLUEHOT : HOT, intensity: 1.5, shape: 'soft' });
  for (let i = 0; i < 4; i++) {
    const sp = r.range(6.5, 10.5);
    v.add.emit({ pos: [mouth.x + f * 0.2, mouth.y + r.range(-0.05, 0.05), mouth.z + r.range(-0.05, 0.05)], vel: [f * sp, r.range(-0.9, 1.1), r.range(-1.8, 1.8)],
      life: r.range(0.3, 0.5), size: [r.range(0.12, 0.2), r.range(0.6, 1.0)], color: i === 0 ? ['#ffd07a', '#ff5a10'] : ['#ff9a30', '#8a1606'], intensity: i === 0 ? 1.4 : 1.1, shape: 'soft', drag: 2.2, gravity: -1.6 });
  }
  if (r.range(0, 1) < 0.6) v.add.emit({ pos: [mouth.x + f * 0.3, mouth.y, mouth.z], vel: [f * r.range(8, 13), r.range(0, 2.5), r.range(-1.5, 1.5)], life: r.range(0.35, 0.7), size: [0.035, 0.012], color: ['#ffe0a0', '#ff5010'], intensity: 3.5, shape: 'ember', gravity: 2, drag: 1.2 });
  // Smoke curling off the far end (lit pool).
  if (v.alpha && r.range(0, 1) < 0.35) v.alpha.emit({ pos: [mouth.x + f * r.range(2.2, 3.2), mouth.y + 0.25, mouth.z], vel: [f * 1.2, r.range(0.8, 1.5), 0], life: r.range(0.8, 1.2), size: [0.35, 1.1], color: [[0.2, 0.17, 0.15, 0.45], [0.12, 0.1, 0.1, 0]], shape: 'smoke', drag: 1.2 });
  if (v.light && (game.tick & 3) === 0) v.light({ x: mouth.x + f * 1.4, y: mouth.y, z: mouth.z }, { color: 0xff8030, intensity: 5 * k, distance: 2.6, life: 0.1 });
}

const _geo = new THREE.SphereGeometry(0.22, 16, 12);

export class Fireball extends Actor {
  constructor(game, owner, o = {}) {
    super(game, { kind: 'projectile', typeId: 'mount_fireball', team: owner.team, x: o.x, y: o.y ?? 1.2, z: o.z, facing: o.dir ?? 1, radius: 0.25, height: 0.5, shadowRadius: 0.35, shadowOpacity: 0.35, boundsMode: 'none' });
    this.owner = owner; this.dir = o.dir ?? 1; this.speed = o.speed ?? 11; this.hitData = o.hit || { damage: 8, knockdown: true, launch: 4, knockback: 4, level: 'magic', hitstop: 6 };
    this.range = o.range ?? 18; this.travel = 0;
    this.gravityScale = 0; this.grounded = false; this.solid = false; this.hurtable = false;
    this.vel.set(this.dir * this.speed, 0, 0);
    const core = new THREE.Mesh(_geo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd070').multiplyScalar(3), toneMapped: true }));
    const shell = new THREE.Mesh(_geo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5a10').multiplyScalar(2), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    shell.scale.setScalar(1.6);
    this.body.add(core, shell); this.shell = shell;
  }
  integrate(dt) { this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.travel += Math.abs(this.vel.x * dt); }
  update(dt) {
    super.update(dt);
    const g = this.game;
    for (const t of g.world.query({ notTeam: this.team, near: { x: this.pos.x, z: this.pos.z, r: 0.9 } })) {
      if (t === this.owner || t.team === 'neutral' || !t.hurtable || t.kind === 'projectile' || t.kind === 'pickup' || t.kind === 'mount') continue;
      if (Math.abs(t.pos.z - this.pos.z) > 0.55 || this.pos.y < t.pos.y - 0.2 || this.pos.y > t.pos.y + (t.height || 1.8) + 0.3) continue;
      if (g.combat && g.combat.applyHit(this.owner.rider || this.owner, t, { ...this.hitData, dir: this.dir }, { moveId: 'beast_fireball' })) { this.burst(); return; }
    }
    const cam = g.cameraRig, vis = cam && cam.visibleRange ? cam.visibleRange(this.pos.z) : null;
    if (this.travel > this.range || (vis && (this.pos.x < vis.xMin - 4 || this.pos.x > vis.xMax + 4))) this.remove();
  }
  burst() {
    const v = this.game.vfx;
    if (v && v.spawn) { v.spawn('fx_flame', { pos: { x: this.pos.x, y: 0, z: this.pos.z }, height: 1.4, width: 1.0, life: 0.5 }); v.spawn('hit_spark', { pos: this.pos.clone(), point: this.pos.clone(), level: 'heavy', element: 'fire' }); }
    this.remove();
  }
  render(alpha, frameDt) {
    super.render(alpha, frameDt);
    const v = this.game.vfx;
    this.shell.scale.setScalar(1.5 + Math.sin(this.game.time * 40) * 0.15);
    if (v && v.add && this.hitstop <= 0) {
      const r = this.game.fxRng || { range: (a, b) => a + Math.random() * (b - a) };
      v.add.emit({ pos: [this.view.position.x, this.view.position.y,this.view.position.z], vel: [-this.dir * 1.5, r.range(0.2, 1), r.range(-0.4, 0.4)], life: r.range(0.18, 0.3), size: [0.3, 0.1], color: MID, intensity: 2.2, shape: 'soft', drag: 3 });
    }
  }
}
