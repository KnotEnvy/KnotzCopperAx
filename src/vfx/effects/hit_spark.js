// Hit feedback per weight (default HIT spark). opts: { point, dir:±1, level, attacker, target, blocked, killed,
// knockdown, launch, otg, moveId, hitstop (ticks), element?, kind? (force: light|heavy|knockdown|ko|block|otg|throw|magic) }
// r5: six-point opaque copper-backed contact on every hit; graded arcs, procedural eroding fire and stone grit.
//   light      six-point copper-backed white-hot contact + directional spark fan + short slash tick
//   heavy      two layered gradient blade arcs + three separated slivers + ground dust ring
//   knockdown  larger paired gradient CRESCENTS + dust kick
//   ko         freeze-flash: wide anamorphic flare + broken gold halo + shock ring + rising SOUL WISP streak + glints
//   block      metal clank: blue-white bouncing sparks + cross glint, no ring
//   otg        downward stab: big glowing GROUND CRACK + upward spark fountain + dust ring (no stone chips)
//   throw      body slam at the victim's feet: flattened impact burst + wide shock ring + crack + dust wave
//   magic      element motif - fire: swept curling licks at the contact + embers + smoke / storm: FORKED bolts +
//              sky strike + violet flare / earth: erupting ROCK CHIPS + jade crack + dust wave
// A physical hit carrying an element (hit.element) adds a small element accent on top of its weight motif.
// Sparks orient along the attacker's actual weapon-tip velocity (vfx.trails.swingDir) when known.
import * as THREE from 'three';
import { hitKind, hitPalette, PALETTES } from '../palette.js';
import { coreGlow, impactBurst, sparkSpray, slashStreak, speedLines, groundRing, dustRing, dustPuffs, embers, flare, crackDecal, smoke } from './_lib.js';

// Per-VFX-system weak target keys: despawned actors are not retained, and a new world starts fresh.
const contactWindows = new WeakMap();
function repeatContact(vfx, target) {
  if (!target) return false;
  let state = contactWindows.get(vfx);
  if (!state || state.world !== vfx.game.world) { state = { world: vfx.game.world, targets: new WeakMap() }; contactWindows.set(vfx, state); }
  const tick = vfx.game.tick || 0, last = state.targets.get(target);
  // Anchor to the first burst, so a continuous string cannot suppress large contacts forever.
  if (last !== undefined && tick >= last && tick - last < 6) return true;
  state.targets.set(target, tick);
  return false;
}

const _dir = new THREE.Vector3(), _sw = new THREE.Vector3(), _v = new THREE.Vector3();

function swing(vfx, o, kind) {
  const d = o.dir || 1;
  const sw = o.attacker && vfx.trails ? vfx.trails.swingDir(o.attacker) : null;
  if (sw) {
    _sw.copy(sw); _sw.z *= 0.4;
    if (Math.sign(_sw.x) !== Math.sign(d) && Math.abs(_sw.x) > 0.3) _sw.x *= -0.4;
    if (_sw.lengthSq() > 1e-4) return _sw.normalize();
  }
  const r = vfx.rng;
  const tilt = kind === 'heavy' || kind === 'knockdown' || kind === 'ko' ? r.range(-0.75, 0.25) : r.range(-0.45, 0.45);
  return _sw.set(d * Math.cos(tilt), Math.sin(tilt), r.range(-0.12, 0.12)).normalize();
}

/** Camera-plane unit direction at angle a (radians, 0 = screen right). */
function camDir(vfx, a, out = _v) {
  const c = vfx.camBasis();
  return out.set(c.right.x * Math.cos(a) + c.up.x * Math.sin(a), c.right.y * Math.cos(a) + c.up.y * Math.sin(a), c.right.z * Math.cos(a) + c.up.z * Math.sin(a));
}

/** Thin blade line (axial) through p at screen angle a. */
function bladeLine(vfx, p, a, { length = 1, width = 0.06, color, intensity = 2.2, life = 0.1, hold = 0, delay = 0 } = {}) {
  const d = camDir(vfx, a);
  vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [p.x, p.y, p.z], dir: [d.x, d.y, d.z], size: [length, width], grow: [0.55, 1.15], growY: [1.3, 0.3], ease: 'out',
    life, hold, delay, color, intensity, p0: [0.5, 1, 1], occ: 0.65 });
}

/** Layered, graded sweeps and separated mineral-like slivers rather than a filled star polygon. */
function cutArcs(vfx, q, sw, { scale, hold, color }) {
  for (let i = 0; i < 2; i++) vfx.shapeLit.emit({ shape: 'cutarc', mode: 'axial',
    pos: [q.x - sw.x * i * 0.16, q.y - 0.1 + i * 0.18, q.z + i * 0.025],
    dir: [sw.x, sw.y + i * 0.25, sw.z], size: [(1.7 - i * 0.3) * scale, (0.8 - i * 0.23) * scale],
    grow: [0.86, 1.15], growY: [1, 0.3], life: 0.14 + i * 0.035, delay: i * 0.025, hold,
    color: [color, '#a7240c'], alpha: [1, 0], p0: [i ? -0.36 : 0.42, 0.27, 0, 0] });
  for (let i = 0; i < 3; i++) {
    const d = camDir(vfx, Math.atan2(sw.y, sw.x) - 0.65 + i * 0.63).clone();
    vfx.shape.emit({ shape: 'shard', mode: 'axial', pos: [q.x + d.x * 0.42, q.y + d.y * 0.42, q.z + 0.04],
      dir: [d.x,d.y,d.z], vel: [d.x * 2,d.y * 2,0], size: [(0.5 + i * 0.12) * scale,0.11 * scale],
      life: 0.16, hold, color: ['#ffc56c','#bf3912'], intensity: 1.2, occ: 0.9 });
  }
}

// ------------------------------------------------------------------ element motifs (magic + accents)
const ELEMENT_FX = {
  fire(vfx, q, pal, { gy, hs, dir, s = 1 }) {
    // A broad turbulent ignition plus three independently seeded tongues; no repeated flame decal.
    const r = vfx.rng;
    const d = camDir(vfx, Math.PI / 2 - dir * 0.28).clone();
    const L = 1.28 * (0.65 + s * 0.35);
    vfx.shapeLit.emit({ shape: 'combustion', mode: 'axial', pos: [q.x + d.x * L * 0.29, q.y + d.y * L * 0.29, q.z],
      dir: [d.x, d.y, d.z], size: [L, L * 0.95], grow: [0.85, 1.12], growY: [1.0, 0.48],
      life: 0.24, color: '#ffffff', alpha: [1, 0], seed: r.range(0,1) });
    for (let i = 0; i < 3; i++) {
      const a = 0.75 + i * 0.7, d = camDir(vfx, a).clone();
      const L = (0.43 + i * 0.115) * s;
      vfx.shapeLit.emit({ shape: 'combustion', mode: 'axial', pos: [q.x + (i - 1) * 0.2, q.y + 0.18 + i * 0.08, q.z + 0.03 + i * 0.02],
        dir: [d.x, d.y, d.z], size: [L, (0.28 + i * 0.09) * s], vel: [(i - 1) * 0.7, 1.7 + i * 0.3, 0],
        delay: 0.018 + i * 0.023, life: 0.2 + i * 0.025, grow: [0.6, 1.2], growY: [1, 0.1],
        color: '#ffffff', alpha: [0.95, 0], seed: r.range(0,1) });
    }
    embers(vfx, q, { n: Math.round(14 * s), dir, speed: [0.8, 2.5], up: [2, 4], color: ['#ffd06a', '#c32b09'], intensity: 1.6, life: [0.3, 0.65], gravity: -0.8, spread: 1.1 });
    if (s >= 1) smoke(vfx, { x: q.x, y: q.y + 0.1, z: q.z - 0.1 }, { n: 3, color: [0.08, 0.045, 0.035], alpha: 0.4, size: [0.22, 0.65], rise: [0.8, 1.4], spread: 0.15, life: [0.5, 0.85] });
    vfx.light(q, { color: pal.mid, intensity: 1.5, distance: 1.6, life: 0.1 });
  },
  storm(vfx, q, pal, { gy, gx, gz, hs, s = 1 }) {
    const r = vfx.rng, N = Math.max(2, Math.round(3 * s));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + r.range(-0.4, 0.4);
      const d = camDir(vfx, a); const L = r.range(0.9, 1.6) * (0.6 + 0.4 * s);
      const seed = r.range(0, 1);
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [q.x + d.x * L * 0.5, q.y + d.y * L * 0.5, q.z + d.z * L * 0.5 + 0.06], dir: [d.x, d.y, d.z], size: [L, 0.42],
        life: r.range(0.14, 0.22), hold: hs * 0.8, color: [pal.mid, pal.tail], intensity: 1.15, alpha: [1, 0.2], ease: 'linear', seed, p0: [0.45, 0.05, 0.1, 0.6], occ: 0.45 });
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [q.x + d.x * L * 0.5, q.y + d.y * L * 0.5, q.z + d.z * L * 0.5 + 0.04], dir: [d.x, d.y, d.z], size: [L * 1.05, 0.7],
        life: 0.18, hold: hs * 0.8, delay: 0.02, color: [pal.mid, pal.tail], intensity: 0.812, alpha: [0.8, 0], ease: 'linear', seed: seed + 0.37, p0: [0.55, 0.03, 0.08, 0.8] });
    }
    coreGlow(vfx, q, { size: 0.36 * s, color: pal.mid, tail: pal.mid, intensity: 1.16, life: 0.1, hold: hs, core: 0.1 });
    flare(vfx, q, { width: 1.5 * s, height: 0.16, color: [pal.hot, pal.tail], intensity: 0.928, life: 0.14, hold: hs });
    _dir.set(0, 1, 0);
    sparkSpray(vfx, q, _dir, { n: Math.round(18 * s), speed: [6, 15], cone: 1.6, life: [0.08, 0.22], color: [pal.mid, pal.tail], intensity: 1.7, gravity: 4, floor: gy + 0.02, stretch: 0.024 });
    if (s >= 1) {
      // strike from above
      const f = { x: q.x + r.range(-0.6, 0.6), y: q.y + 5, z: q.z };
      _v.set(q.x - f.x, q.y - f.y, q.z - f.z); const len = _v.length(); _v.normalize();
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [(f.x + q.x) / 2, (f.y + q.y) / 2, (f.z + q.z) / 2 + 0.05], dir: [_v.x, _v.y, _v.z], size: [len, 1.0], life: 0.2, hold: hs * 0.5,
        color: [pal.mid, pal.tail], intensity: 1.15, alpha: [1, 0.1], ease: 'linear', seed: r.range(0, 1), p0: [0.4, 0.035, 0.1, 0.6] });
      groundRing(vfx, gx, gy, gz, { radius: 1.4, color: [pal.mid, pal.tail], intensity: 0.319, life: 0.3 });
    }
    vfx.light(q, { color: pal.mid, intensity: 3.48, distance: 2.6, life: 0.14 });
  },
  earth(vfx, q, pal, { gy, gx, gz, dir, s = 1 }) {
    // Only the full earth spell hit emits stone; physical element accents stay dust-only.
    const r = vfx.rng;
    if (s >= 1) for (let i = 0, N = Math.max(1, Math.round(5 * vfx.scale)); i < N; i++) {
      const side = N > 1 ? (i / (N - 1) - 0.5) * 0.8 : 0;
      vfx.debris.emit({ pos: [gx + side, gy + 0.12 + r.range(0, 0.12), gz + r.range(-0.1, 0.15)],
        vel: [side * 2.2, r.range(2.8, 4.3), r.range(-0.4, 0.5)], size: r.range(0.09, 0.18),
        color: i % 2 === 0 ? '#c9b58e' : '#b5a580', kind: 'stone', groundY: gy,
        life: r.range(0.28, 0.42), spin: r.range(-9, 9), bounce: 0.12 });
    }
    if (s >= 1) {
      crackDecal(vfx, gx, gy, gz, { radius: 0.9, glow: '#658c47', glowIntensity: 0.65, life: 0.8 });
      dustPuffs(vfx, gx, gy, gz, { n: 7, spread: 0.55, speed: [1, 2], size: [0.18, 0.5], alpha: 0.55 });
      dustRing(vfx, gx, gy, gz, { radius: 1.1, alpha: 0.5, life: 0.55 });
    }
    vfx.light(q, { color: '#a1ad63', intensity: 0.65, distance: 1.4, life: 0.08 });
  },
};

export default {
  id: 'hit_spark',
  spawn(vfx, o = {}) {
    const r = vfx.rng;
    const hitPoint = o.point || { x: 0, y: 1, z: 0 };
    const kind = hitKind(o);
    const dir = o.dir || 1;
    const pal = hitPalette(kind, o.attacker, o.element);
    const hs = Math.max(0, (o.hitstop ?? 5) / 60);
    const t = o.target;
    const boss = t && (t.kind === 'boss' || t.modelRoot?.userData.kcaBossFlash);
    const repeat = kind !== 'block' && repeatContact(vfx, t);
    const compact = boss || repeat;
    const gy = t ? vfx.groundY(t) : 0;
    // A throw landing's event point can be the attacker/victim midpoint (over the thrower's face).
    // Its contact kernel belongs to the victim's landing, alongside the existing body-slam layers.
    const thrownContact = kind === 'throw' || o.moveId === 'throw_impact';
    const p = thrownContact && t?.pos ? { x: t.pos.x, y: kind === 'throw' ? gy + 0.4 : t.pos.y + (t.height || 1.8) * 0.55, z: t.pos.z } : hitPoint;
    const gx = t ? t.pos.x : p.x, gz = t ? t.pos.z : p.z;
    const sw = swing(vfx, o, kind);
    const swA = Math.atan2(sw.y, sw.x);
    _dir.set(dir, 0.15, 0).normalize();
    // Push the effect a touch toward the camera so it sits in front of the victim's silhouette.
    const cb = vfx.camBasis();
    const q = { x: p.x - cb.fwd.x * 0.72, y: p.y - cb.fwd.y * 0.72, z: p.z - cb.fwd.z * 0.72 };
    // Size from the camera projection, with a world-space ceiling for close inspection.
    // 68px quad yields about 60px of opaque silhouette at 1600x900, before bloom.
    const camera = vfx.game.camera;
    const depth = camera ? _v.set(q.x, q.y, q.z).sub(camera.position).dot(cb.fwd) : 18;
    const px = camera ? 2 * Math.max(1, depth) * Math.tan(camera.fov * Math.PI / 360) / 900 : 0.015;
    const diameter = Math.min(1.3, Math.max(0.72, px * 68));
    if (kind !== 'block') vfx.shapeLit.emit({ shape: 'contact', pos: [q.x, q.y, q.z + 0.025],
      size: [diameter * (compact ? (repeat ? 0.32 : 0.52) : kind === 'light' ? 1 : 1.18), diameter * (compact ? (repeat ? 0.32 : 0.52) : kind === 'light' ? 1 : 1.18)], rot: swA + 0.12,
      p0: [compact ? 1 : 0, 0, 0, 0],
      life: 0.065, hold: compact ? 0.015 : 0.05, grow: [1, 0.78], color: '#ffffff', alpha: [1, 0], ease: 'linear' });
    const ctx = { gy, gx, gz, hs, dir };

    if (kind === 'block') {
      const M = PALETTES.metal;
      coreGlow(vfx, q, { size: 0.3, color: '#ffffff', tail: '#b8d4ff', intensity: 1.508, life: 0.06, hold: hs * 0.5 });
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [0.95, 0.95], life: 0.09, hold: hs * 0.6, rot: r.range(-0.2, 0.2) + Math.PI / 4, color: ['#ffffff', '#a8c8ff'], intensity: 1.392, p0: [4, 40, 1, 0.5], p1: [4, 60, 0.5, 0.2] });
      _dir.set(-dir, 0.55, 0).normalize();
      sparkSpray(vfx, q, _dir, { n: 18, speed: [5, 12], cone: 0.9, up: 0.6, life: [0.22, 0.5], size: [0.024, 0.01], color: [M.hot, '#8ab4ff'], intensity: 2.784, gravity: 20, drag: 1.6, floor: gy + 0.02, stretch: 0.014 });
      embers(vfx, q, { n: 3, dir: -dir, color: ['#fff2c0', '#ff7a20'], life: [0.2, 0.45] });
      vfx.light(q, { color: 0xd8e8ff, intensity: 1.16, distance: 1.6, life: 0.06 });
      return;
    }

    if (kind === 'magic' && !repeat) {
      const el = ELEMENT_FX[o.element] ? o.element : (pal === PALETTES.storm ? 'storm' : pal === PALETTES.earth ? 'earth' : 'fire');
      ELEMENT_FX[el](vfx, q, pal, ctx);
      return;
    }

    // Boss physical contacts / repeat elemental hits: small kernel plus directional moving sparks.
    // Repeat hits on any target keep their own point/direction, without another broad burst/ring/light.
    if (compact) {
      sparkSpray(vfx, q, sw, { n: repeat ? 5 : kind === 'light' ? 8 : 12, speed: [5, 10], cone: 0.32,
        up: 0.12, life: [0.06, 0.14], size: [0.022, 0.008], color: [pal.mid, pal.tail], intensity: 1.45,
        gravity: 9, floor: gy + 0.02, stretch: 0.018 });
      bladeLine(vfx, q, swA, { length: repeat ? 0.24 : 0.42, width: 0.025,
        color: [pal.mid, pal.tail], intensity: 0.85, life: 0.065 });
      if (!repeat && kind !== 'light' && p.y - gy < 1.2)
        dustPuffs(vfx, gx, gy, gz, { n: 3, spread: 0.18, size: [0.1, 0.25], alpha: 0.3 });
      return;
    }

    if (kind === 'throw') {
      // body slam: flattened impact star at the victim's hip/feet + ground shock
      const s = { x: gx, y: gy + 0.4, z: gz + 0.3 };
      impactBurst(vfx, s, { size: 1.3, stretch: 1.9, spikes: 9, valley: 0.4, color: [pal.mid, pal.tail], intensity: 0.522, life: 0.18, hold: hs, rot: 0, occ: 0.35 });
      coreGlow(vfx, s, { size: 0.6, color: pal.hot, tail: pal.mid, intensity: 1.044, life: 0.1, hold: hs, core: 0.1 });
      groundRing(vfx, gx, gy, gz, { radius: 2.2, color: [pal.mid, pal.tail], intensity: 0.377, life: 0.4 });
      groundRing(vfx, gx, gy, gz, { radius: 1.3, color: [pal.core, pal.mid], intensity: 0.464, life: 0.28, delay: 0.04 });
      crackDecal(vfx, gx, gy, gz, { radius: 0.9, glow: pal.mid, glowIntensity: 1.0, life: 1.4 });
      dustRing(vfx, gx, gy, gz, { radius: 1.8, alpha: 0.8, life: 1.0, stretchX: 1.35, n: 16 });
      dustPuffs(vfx, gx, gy, gz, { n: 12, spread: 0.6, speed: [1, 3.2], size: [0.35, 1.0], alpha: 0.7 });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, s, _dir, { n: 12, speed: [4, 9], cone: 1.3, life: [0.15, 0.35], color: [pal.hot, pal.tail], intensity: 1.972, gravity: 14, floor: gy + 0.02 });
      speedLines(vfx, s, { n: 8, r0: 0.5, r1: 1.6, length: 0.55, color: [pal.core, pal.mid], intensity: 0.87, life: 0.16, hold: hs * 0.5 });
      vfx.light(s, { color: pal.mid, intensity: 2.32, distance: 2.2, life: 0.12 });
      if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, s, PALETTES[o.element], { ...ctx, s: 0.5 });
      return;
    }

    const accent = (sc) => { if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, q, PALETTES[o.element], { ...ctx, s: sc }); };
    const nearGround = p.y - gy < 2.4;

    if (kind === 'light') {
      // A shaped contact flash must survive gameplay distance, even on a jab.
      coreGlow(vfx, q, { size: 0.32, color: pal.hot, tail: pal.mid, intensity: 1.16, life: 0.06, hold: hs * 0.8, core: 0.1 });
      sparkSpray(vfx, q, sw, { n: 10, speed: [9, 16], cone: 0.28, up: 0.1, life: [0.07, 0.18], size: [0.03, 0.012], color: [pal.mid, pal.tail], intensity: 1.8, gravity: 8, floor: gy + 0.02, stretch: 0.026 });
      slashStreak(vfx, q, sw, { length: 0.7, width: 0.14, color: [pal.hot, pal.mid], intensity: 0.928, life: 0.1, hold: hs * 0.5, flip: r.range(0, 1) < 0.5 });
      bladeLine(vfx, q, swA - 0.28, { length: 0.65, width: 0.035, color: [pal.mid, pal.tail], intensity: 0.9, life: 0.065, hold: hs * 0.4 });
      embers(vfx, q, { n: 3, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 1.16, distance: 1.5, life: 0.07 });
      accent(0.35);
      return;
    }

    if (kind === 'otg') {
      // downward stab: the GROUND CRACK is the silhouette: bright glowing fissure + upward fountain, no star
      const g = { x: gx, y: gy + 0.12, z: gz + 0.15 };
      coreGlow(vfx, g, { size: 0.5, color: pal.hot, tail: pal.mid, intensity: 1.044, life: 0.1, hold: hs, core: 0.1 });
      crackDecal(vfx, gx, gy, gz, { radius: 1.35, glow: pal.mid, glowIntensity: 2.4, life: 1.8 });
      groundRing(vfx, gx, gy, gz, { radius: 1.0, color: [pal.mid, pal.tail], intensity: 0.261, life: 0.22 });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, g, _dir, { n: 18, speed: [5, 11], cone: 0.35, life: [0.2, 0.42], color: [pal.hot, pal.tail], intensity: 2.204, gravity: 16, floor: gy + 0.02 });
      vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [g.x, g.y + 0.7, g.z], dir: [0, 1, 0], size: [1.5, 0.12], grow: [0.4, 1.2], growY: [1.2, 0.2], life: 0.14, hold: hs * 0.5, color: [pal.mid, pal.tail], intensity: 1.15, p0: [0.5, 1, 1], occ: 0.4 });
      for (let i = -1; i <= 1; i++) {
        vfx.shape.emit({ shape: 'shard', mode: 'axial', pos: [g.x + i * 0.16, g.y + 0.18, g.z],
          dir: [i * 0.4, 1, 0], vel: [i * 0.6, 0.8, 0], size: [0.55, 0.16], grow: [0.7, 1.05],
          delay: 0.035, life: 0.22, color: [pal.mid, pal.tail], intensity: 0.7, occ: 0.65 });
      }
      dustRing(vfx, gx, gy, gz, { radius: 1.2, alpha: 0.7, life: 0.85 });
      dustPuffs(vfx, gx, gy, gz, { n: 4, spread: 0.3, size: [0.16, 0.4], alpha: 0.4 });
      vfx.light(g, { color: pal.mid, intensity: 2.03, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    if (kind === 'heavy') {
      // big ANGULAR comic burst + radial speed lines + ground dust ring
      coreGlow(vfx, q, { size: 0.45, color: pal.hot, tail: pal.mid, intensity: 1.044, life: 0.08, hold: hs * 0.8, core: 0.1 });
      cutArcs(vfx, q, sw, { scale: 1, hold: hs * 0.45, color: '#ef9a29' });
      sparkSpray(vfx, q, sw, { n: 14, speed: [8, 15], cone: 0.7, life: [0.12, 0.3], color: [pal.hot, pal.tail], intensity: 2.088, gravity: 11, floor: gy + 0.02 });
      if (nearGround) {
        dustRing(vfx, gx, gy, gz, { radius: 1.4, alpha: 0.7, life: 0.8 });
        groundRing(vfx, gx, gy, gz, { radius: 1.3, color: [pal.mid, pal.tail], intensity: 0.348, life: 0.26 });
      }
      embers(vfx, q, { n: 5, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 2.03, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    if (kind === 'knockdown') {
      // thick impact CRESCENT carved along the swing (+ echo) + dust kick
      coreGlow(vfx, q, { size: 0.5, color: pal.hot, tail: pal.mid, intensity: 1.044, life: 0.09, hold: hs * 0.8, core: 0.1 });
      cutArcs(vfx, q, sw, { scale: 1.3, hold: hs * 0.55, color: '#e9561b' });
      sparkSpray(vfx, q, sw, { n: 20, speed: [9, 18], cone: 0.6, life: [0.12, 0.32], color: [pal.hot, pal.tail], intensity: 2.32, gravity: 12, floor: gy + 0.02 });
      if (nearGround) { dustPuffs(vfx, gx, gy, gz, { n: 8, dir, bias: 0.6, speed: [1, 3], size: [0.25, 0.8], alpha: 0.6 }); }
      vfx.light(q, { color: pal.mid, intensity: 2.61, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    // KO: freeze-flash + soul wisp
    coreGlow(vfx, q, { size: 0.38, color: pal.mid, tail: pal.mid, intensity: 1.392, life: 0.12, hold: hs, core: 0.15 });
    flare(vfx, q, { width: 4.2, height: 0.42, color: ['#e4b440', '#a51e4c'], intensity: 0.95, life: 0.2, hold: hs });

    vfx.shape.emit({ shape: 'ring', pos: [q.x, q.y, q.z - 0.05], size: [2.1, 2.1], life: 0.3, hold: hs * 0.6, color: ['#e8b63f', '#a82855'], alpha: [1, 0], intensity: 0.8, p0: [0.55, 0.035, 0.8, 1], p1: [0.95, 0.025, 0.8, 1] });
    sparkSpray(vfx, q, sw, { n: 22, speed: [9, 18], cone: 0.8, life: [0.14, 0.36], color: [pal.hot, pal.tail], intensity: 2.32, gravity: 10, floor: gy + 0.02 });
    // soul wisp: a pale streak lifts off the body right after the freeze
    vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [q.x, q.y + 0.9, q.z + 0.05], dir: [0, 1, 0], size: [1.8, 0.16], vel: [0, 2.5, 0], drag: 2, grow: [0.3, 1.2], growY: [1, 0.3],
      life: 0.45, delay: hs * 0.8, color: ['#e8f4ff', '#7aa0ff'], alpha: [1, 0], intensity: 0.928, p0: [0.5, 1, 1], occ: 0.2 });
    for (let i = 0; i < 6; i++) {
      vfx.add.emit({ pos: [q.x + r.range(-0.25, 0.25), q.y + r.range(0, 0.4), q.z + 0.05], vel: [r.range(-0.4, 0.4), r.range(1.8, 3.5), 0], life: r.range(0.5, 0.9), delay: hs * 0.8 + i * 0.03,
        size: [0.06, 0.02], color: ['#eef6ff', '#6a8cff'], intensity: 1.392, shape: 'ember', gravity: -0.5, drag: 1.2 });
      vfx.add.emit({ pos: [q.x + r.range(-0.7, 0.7), q.y + r.range(-0.5, 0.6), q.z + 0.05], life: 0.22, delay: 0.02 + i * 0.04, size: [0.2, 0.55], color: [pal.glint, pal.mid], intensity: 1.16, shape: 'glint', rot: r.range(-0.3, 0.3) });
    }
    if (nearGround) {
      dustRing(vfx, gx, gy, gz, { radius: 1.6, alpha: 0.7, life: 0.9 });
      groundRing(vfx, gx, gy, gz, { radius: 2.4, color: [pal.hot, pal.tail], intensity: 0.464, life: 0.45, delay: 0.06 });
    }
    vfx.light(q, { color: pal.mid, intensity: 2.9, distance: 2.4, life: 0.14 });
    accent(0.6);
  },
};
