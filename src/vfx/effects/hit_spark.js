// Hit feedback per weight (default HIT spark). opts: { point, dir:±1, level, attacker, target, blocked, killed,
// knockdown, launch, otg, moveId, hitstop (ticks), element?, kind? (force: light|heavy|knockdown|ko|block|otg|throw|magic) }
// r2: every weight owns a SHAPE motif AND a hue (palette.KIND_PALETTES); magic owns an ELEMENT motif + palette.
//   light      crisp white-gold X-tick (two crossing blade lines) + 4-point glint + short slash + tight sparks
//   heavy      amber 8-ray star burst (held through hitstop) + radial speed lines + ground shock ring + dust kick
//   knockdown  crimson double crescent (crossed slashes) + anamorphic flare + 10-ray star + debris + dust wave
//   ko         gold/blood: 12-ray star + counter-rotated crimson star + wide flare + glints + double ring + embers
//   block      metal clank: blue-white bouncing sparks + cross glint, no ring
//   otg        downward stab: glowing crack decal + dust ring + upward spark fountain + chips
//   throw      body slam at the victim's feet: flattened impact star + wide shock ring + crack + dust wave + debris
//   magic      element motif — fire: radial flame tongues + embers + smoke · storm: forked bolts + violet flare +
//              cyan sparks · earth: jade-gold star + erupting rock shards + glowing crack + dust wave
// A physical hit carrying an element (hit.element) adds a small element accent on top of its weight motif.
// Sparks orient along the attacker's actual weapon-tip velocity (vfx.trails.swingDir) when known.
import * as THREE from 'three';
import { hitKind, hitPalette, PALETTES } from '../palette.js';
import { coreGlow, sparkSpray, slashStreak, starBurst, speedLines, groundRing, dustRing, dustPuffs, embers, flare, debris, crackDecal, smoke } from './_lib.js';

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

// ------------------------------------------------------------------ element motifs (magic + accents)
const ELEMENT_FX = {
  fire(vfx, q, pal, { gy, gx, gz, hs, dir, s = 1 }) {
    const r = vfx.rng, N = Math.max(3, Math.round(7 * s));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + r.range(-0.3, 0.3) + Math.PI / 2 * 0.2;
      const d = camDir(vfx, a); d.y += 0.35; d.normalize();
      const h = r.range(0.55, 1.0) * (0.7 + 0.3 * s) * 1.25, w = h * r.range(0.4, 0.55);
      vfx.shape.emit({ shape: 'flame', mode: 'axial', pos: [q.x + d.x * h * 0.45, q.y + d.y * h * 0.45, q.z + d.z * h * 0.45 + 0.05], dir: [d.x, d.y, d.z], size: [h, w], grow: [0.45, 1.1], growY: [0.9, 0.6], ease: 'out',
        life: r.range(0.26, 0.4), hold: hs * 0.6, color: [[1.0, 0.2, 0.02, 1], [0.6, 0.02, 0.0, 0]], intensity: 0.8, p0: [0.5, 0.8, 1.8, 0.18], seed: r.range(0, 1), occ: 0.12 });
    }
    coreGlow(vfx, q, { size: 0.7 * s, color: pal.hot, tail: pal.tail, intensity: 1.8, life: 0.14, hold: hs });
    embers(vfx, q, { n: Math.round(14 * s), dir, speed: [0.5, 3.5], up: [1.5, 4.5], color: [pal.hot, pal.tail], intensity: 3.6, life: [0.5, 1.1], gravity: -0.8, spread: 1.6 });
    if (s >= 1) {
      smoke(vfx, { x: q.x, y: q.y - 0.1, z: q.z - 0.1 }, { n: 4, color: [0.12, 0.09, 0.08], alpha: 0.45, size: [0.35, 1.1], rise: [0.8, 1.6], spread: 0.25, life: [0.9, 1.5] });
      groundRing(vfx, gx, gy, gz, { radius: 1.5, color: [pal.hot, pal.tail], intensity: 1.0, life: 0.34 });
    }
    vfx.light(q, { color: pal.mid, intensity: 5, distance: 2.4, life: 0.16 });
  },
  storm(vfx, q, pal, { gy, gx, gz, hs, s = 1 }) {
    const r = vfx.rng, N = Math.max(2, Math.round(4 * s));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + r.range(-0.4, 0.4);
      const d = camDir(vfx, a); const L = r.range(0.9, 1.6) * (0.6 + 0.4 * s);
      const seed = r.range(0, 1);
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [q.x + d.x * L * 0.5, q.y + d.y * L * 0.5, q.z + d.z * L * 0.5 + 0.06], dir: [d.x, d.y, d.z], size: [L, 0.42],
        life: r.range(0.14, 0.22), hold: hs * 0.8, color: [pal.core, pal.mid], intensity: 3.0, alpha: [1, 0.2], ease: 'linear', seed, p0: [0.45, 0.05, 0.1, 0.6], occ: 0.55 });
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [q.x + d.x * L * 0.5, q.y + d.y * L * 0.5, q.z + d.z * L * 0.5 + 0.04], dir: [d.x, d.y, d.z], size: [L * 1.05, 0.7],
        life: 0.18, hold: hs * 0.8, delay: 0.02, color: [pal.mid, pal.tail], intensity: 1.4, alpha: [0.8, 0], ease: 'linear', seed: seed + 0.37, p0: [0.55, 0.03, 0.08, 0.8] });
    }
    coreGlow(vfx, q, { size: 0.85 * s, color: pal.core, tail: pal.mid, intensity: 2.8, life: 0.1, hold: hs });
    flare(vfx, q, { width: 2.6 * s, height: 0.3, color: [pal.hot, pal.tail], intensity: 1.6, life: 0.14, hold: hs });
    _dir.set(0, 1, 0);
    sparkSpray(vfx, q, _dir, { n: Math.round(18 * s), speed: [6, 15], cone: 1.6, life: [0.08, 0.22], color: [pal.core, pal.mid], intensity: 4.5, gravity: 4, floor: gy + 0.02, stretch: 0.024 });
    if (s >= 1) {
      // strike from above
      const f = { x: q.x + r.range(-0.6, 0.6), y: q.y + 5, z: q.z };
      _v.set(q.x - f.x, q.y - f.y, q.z - f.z); const len = _v.length(); _v.normalize();
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [(f.x + q.x) / 2, (f.y + q.y) / 2, (f.z + q.z) / 2 + 0.05], dir: [_v.x, _v.y, _v.z], size: [len, 1.0], life: 0.2, hold: hs * 0.5,
        color: [pal.core, pal.mid], intensity: 2.6, alpha: [1, 0.1], ease: 'linear', seed: r.range(0, 1), p0: [0.4, 0.035, 0.1, 0.6] });
      groundRing(vfx, gx, gy, gz, { radius: 1.4, color: [pal.mid, pal.tail], intensity: 1.1, life: 0.3 });
    }
    vfx.light(q, { color: pal.mid, intensity: 6, distance: 2.6, life: 0.14 });
  },
  earth(vfx, q, pal, { gy, gx, gz, hs, dir, s = 1 }) {
    const r = vfx.rng;
    starBurst(vfx, q, { size: 1.5 * s, rays: 6, color: [pal.mid, pal.tail], intensity: 1.4, life: 0.16, hold: hs, sharp: 14, core: 0.8 });
    coreGlow(vfx, q, { size: 0.6 * s, color: pal.hot, tail: pal.tail, intensity: 1.9, life: 0.1, hold: hs });
    // erupting shards from the victim's feet + chips from the contact point
    debris(vfx, gx, gy, gz, { n: Math.round(14 * s), speed: [1.5, 4.5], up: [4, 8], size: [0.07, 0.17], kind: 'rock' });
    _dir.set(dir * 0.4, 1, 0).normalize();
    sparkSpray(vfx, q, _dir, { n: Math.round(12 * s), speed: [4, 10], cone: 1.0, life: [0.15, 0.35], color: [pal.hot, pal.tail], intensity: 3.4, gravity: 16, floor: gy + 0.02 });
    if (s >= 1) {
      crackDecal(vfx, gx, gy, gz, { radius: 1.1, glow: pal.mid, glowIntensity: 1.8, life: 1.6 });
      groundRing(vfx, gx, gy, gz, { radius: 1.8, color: [pal.mid, pal.tail], intensity: 1.1, life: 0.38 });
      dustRing(vfx, gx, gy, gz, { radius: 1.5, alpha: 0.75, life: 0.9 });
      for (let i = 0; i < 5; i++) vfx.add.emit({ pos: [gx + r.range(-0.8, 0.8), gy + r.range(0.1, 0.6), gz + r.range(-0.3, 0.3)], vel: [r.range(-0.3, 0.3), r.range(0.6, 1.4), 0], life: r.range(0.6, 1.0), size: [0.05, 0.02], color: [pal.mote, pal.tail], intensity: 2.6, shape: 'ember', gravity: -0.3, drag: 1 });
    }
    vfx.light(q, { color: pal.mid, intensity: 4.5, distance: 2.2, life: 0.14 });
  },
};

export default {
  id: 'hit_spark',
  spawn(vfx, o = {}) {
    const r = vfx.rng;
    const p = o.point || { x: 0, y: 1, z: 0 };
    const kind = hitKind(o);
    const dir = o.dir || 1;
    const pal = hitPalette(kind, o.attacker, o.element);
    const hs = Math.max(0, (o.hitstop ?? 5) / 60);
    const t = o.target;
    const gy = t ? vfx.groundY(t) : 0;
    const gx = t ? t.pos.x : p.x, gz = t ? t.pos.z : p.z;
    const sw = swing(vfx, o, kind);
    const swA = Math.atan2(sw.y, sw.x);
    _dir.set(dir, 0.15, 0).normalize();
    // Push the effect a touch toward the camera so it sits in front of the victim's silhouette.
    const q = { x: p.x, y: p.y, z: p.z + 0.25 };
    const ctx = { gy, gx, gz, hs, dir };

    if (kind === 'block') {
      const M = PALETTES.metal;
      coreGlow(vfx, q, { size: 0.3, color: '#ffffff', tail: '#b8d4ff', intensity: 2.6, life: 0.06, hold: hs * 0.5 });
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [0.95, 0.95], life: 0.09, hold: hs * 0.6, rot: r.range(-0.2, 0.2) + Math.PI / 4, color: ['#ffffff', '#a8c8ff'], intensity: 2.4, p0: [4, 40, 1, 0.5], p1: [4, 60, 0.5, 0.2] });
      _dir.set(-dir, 0.55, 0).normalize();
      sparkSpray(vfx, q, _dir, { n: 18, speed: [5, 12], cone: 0.9, up: 0.6, life: [0.22, 0.5], size: [0.024, 0.01], color: [M.hot, '#8ab4ff'], intensity: 4.8, gravity: 20, drag: 1.6, floor: gy + 0.02, stretch: 0.014 });
      embers(vfx, q, { n: 3, dir: -dir, color: ['#fff2c0', '#ff7a20'], life: [0.2, 0.45] });
      vfx.light(q, { color: 0xd8e8ff, intensity: 2, distance: 1.6, life: 0.06 });
      return;
    }

    if (kind === 'magic') {
      const el = ELEMENT_FX[o.element] ? o.element : (pal === PALETTES.storm ? 'storm' : pal === PALETTES.earth ? 'earth' : 'fire');
      ELEMENT_FX[el](vfx, q, pal, ctx);
      speedLines(vfx, q, { n: 8, r0: 0.5, r1: 1.5, length: 0.5, color: [pal.mid, pal.tail], intensity: 1.3, life: 0.16, hold: hs * 0.5 });
      return;
    }

    if (kind === 'throw') {
      // body slam: flattened impact star at the victim's hip/feet + ground shock
      const s = { x: gx, y: gy + 0.4, z: gz + 0.3 };
      vfx.shape.emit({ shape: 'star', pos: [s.x, s.y, s.z], size: [2.2, 1.1], grow: [0.7, 1.15], ease: 'out', life: 0.16, hold: hs, rot: 0, color: [pal.hot, pal.mid], intensity: 2.0, alpha: [1, 0], p0: [8, 18, 1, 0.7], p1: [8, 30, 0.5, 0.2] });
      coreGlow(vfx, s, { size: 0.8, color: pal.core, tail: pal.mid, intensity: 2.2, life: 0.1, hold: hs });
      groundRing(vfx, gx, gy, gz, { radius: 2.2, color: [pal.hot, pal.tail], intensity: 1.1, life: 0.4 });
      groundRing(vfx, gx, gy, gz, { radius: 1.3, color: [pal.core, pal.mid], intensity: 0.8, life: 0.28, delay: 0.04 });
      crackDecal(vfx, gx, gy, gz, { radius: 0.9, glow: pal.mid, glowIntensity: 1.0, life: 1.4 });
      dustRing(vfx, gx, gy, gz, { radius: 1.8, alpha: 0.8, life: 1.0, stretchX: 1.35, n: 16 });
      dustPuffs(vfx, gx, gy, gz, { n: 12, spread: 0.6, speed: [1, 3.2], size: [0.35, 1.0], alpha: 0.7 });
      debris(vfx, gx, gy, gz, { n: 12, up: [3, 6] });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, s, _dir, { n: 12, speed: [4, 9], cone: 1.3, life: [0.15, 0.35], color: [pal.hot, pal.tail], intensity: 3.4, gravity: 14, floor: gy + 0.02 });
      speedLines(vfx, s, { n: 8, r0: 0.5, r1: 1.6, length: 0.55, color: [pal.core, pal.mid], intensity: 1.5, life: 0.16, hold: hs * 0.5 });
      vfx.light(s, { color: pal.mid, intensity: 4, distance: 2.2, life: 0.12 });
      if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, s, PALETTES[o.element], { ...ctx, s: 0.5 });
      return;
    }

    const big = kind === 'knockdown' || kind === 'ko';
    // 1. Contact core (tight; never a dome)
    coreGlow(vfx, q, { size: kind === 'light' ? 0.55 : big ? 0.6 : 0.5, color: pal.core, tail: pal.mid, intensity: kind === 'light' ? 2.6 : 2.0, life: kind === 'light' ? 0.07 : 0.09, hold: hs * 0.8 });
    // 2. Crescent slash streak along the swing
    if (kind !== 'otg') {
      slashStreak(vfx, q, sw, { length: kind === 'light' ? 1.5 : big ? 1.9 : 1.65, width: kind === 'light' ? 0.3 : 0.36, color: kind === 'light' ? [pal.core, pal.mid] : [pal.hot, pal.tail], intensity: kind === 'light' ? 1.7 : 1.4, life: kind === 'light' ? 0.13 : 0.16, hold: hs * 0.5, flip: r.range(0, 1) < 0.5 });
    }
    // 3. Directional spark spray
    sparkSpray(vfx, q, sw, {
      n: kind === 'light' ? 12 : big ? 24 : 18, speed: kind === 'light' ? [7, 13] : [8, 17], cone: kind === 'light' ? 0.55 : 0.75,
      life: kind === 'light' ? [0.1, 0.24] : [0.12, 0.32], color: [pal.hot, pal.tail], intensity: 4, gravity: 11, floor: gy + 0.02,
    });
    if (kind === 'light') {
      // X-tick: two crossing blade lines + a crisp 4-point glint
      bladeLine(vfx, q, swA + 0.78, { length: 1.5, width: 0.07, color: [pal.core, pal.mid], intensity: 2.6, life: 0.11, hold: hs * 0.8 });
      bladeLine(vfx, q, swA - 0.78, { length: 1.15, width: 0.06, color: [pal.core, pal.mid], intensity: 2.2, life: 0.1, hold: hs * 0.8, delay: 0.015 });
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [1.6, 1.6], life: 0.11, hold: hs * 0.8, rot: swA, color: [pal.core, pal.mid], intensity: 2.4, p0: [4, 34, 1, 0.55], p1: [4, 60, 0.45, 0.2] });
      speedLines(vfx, q, { n: 5, r0: 0.35, r1: 0.95, length: 0.32, width: 0.03, color: [pal.core, pal.mid], intensity: 1.6, life: 0.12, hold: hs * 0.4 });
      embers(vfx, q, { n: 3, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 2, distance: 1.5, life: 0.07 });
      if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, q, PALETTES[o.element], { ...ctx, s: 0.35 });
      return;
    }
    // Heavy+
    starBurst(vfx, q, { size: big ? (kind === 'ko' ? 2.1 : 1.65) : 1.35, rays: kind === 'ko' ? 12 : big ? 10 : 8, color: [pal.mid, pal.tail], intensity: 1.35, core: 0.35, life: big ? 0.16 : 0.13, hold: hs });
    speedLines(vfx, q, { n: big ? 12 : 9, r0: 0.45, r1: big ? 1.8 : 1.4, length: big ? 0.65 : 0.5, color: [pal.hot, pal.tail], intensity: 1.3, life: 0.17, hold: hs * 0.5 });
    embers(vfx, q, { n: big ? 9 : 5, dir, color: [pal.hot, pal.tail] });
    vfx.light(q, { color: pal.mid, intensity: big ? 4.5 : 3.5, distance: 2, life: 0.1 });
    if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, q, PALETTES[o.element], { ...ctx, s: 0.55 });
    if (kind === 'otg') {
      crackDecal(vfx, gx, gy, gz, { radius: 0.9, glow: pal.mid, glowIntensity: 1.5 });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, { x: gx, y: gy + 0.1, z: gz + 0.1 }, _dir, { n: 14, speed: [4, 9], cone: 0.45, life: [0.2, 0.4], color: [pal.hot, pal.tail], intensity: 3.8, gravity: 14, floor: gy + 0.02 });
      dustRing(vfx, gx, gy, gz, { radius: 1.1, alpha: 0.65, life: 0.8 });
      debris(vfx, gx, gy, gz, { n: 7, up: [2, 4] });
      return;
    }
    const nearGround = p.y - gy < 2.4;
    if (nearGround) {
      groundRing(vfx, gx, gy, gz, { radius: big ? 1.7 : 1.15, color: [pal.mid, pal.tail], intensity: big ? 0.9 : 0.55, life: big ? 0.36 : 0.26 });
      dustPuffs(vfx, gx, gy, gz, { n: big ? 8 : 5, dir, bias: 0.5, speed: [0.8, 2.4], size: [0.22, 0.7], alpha: 0.55 });
    }
    if (big) {
      // crossed double crescent — the "you are going DOWN" read
      const a2 = swA + (r.range(0, 1) < 0.5 ? 1.1 : -1.1);
      const d2 = camDir(vfx, a2, new THREE.Vector3());
      slashStreak(vfx, q, d2, { length: kind === 'ko' ? 2.2 : 1.9, width: 0.34, color: [pal.hot, pal.tail], intensity: 1.6, life: 0.17, hold: hs * 0.6, flip: r.range(0, 1) < 0.5 });
      flare(vfx, q, { width: kind === 'ko' ? 3.4 : 2.6, height: 0.36, color: [pal.core, pal.mid], intensity: 1.5, life: 0.14, hold: hs });
      if (nearGround) {
        dustRing(vfx, gx, gy, gz, { radius: 1.3, alpha: 0.6, life: 0.75 });
        debris(vfx, gx, gy, gz, { n: kind === 'ko' ? 9 : 6, dir: [dir, 0, 0], spread: 1.2 });
      }
      if (kind === 'ko') {
        starBurst(vfx, q, { size: 1.5, rays: 6, color: [pal.mid, pal.tail], intensity: 1.3, life: 0.2, hold: hs, sharp: 12, core: 0.3 });
        if (nearGround) groundRing(vfx, gx, gy, gz, { radius: 2.4, color: [pal.hot, pal.tail], intensity: 0.8, life: 0.45, delay: 0.06 });
        for (let i = 0; i < 4; i++) {
          vfx.add.emit({ pos: [q.x + r.range(-0.6, 0.6), q.y + r.range(-0.4, 0.5), q.z + 0.05], life: 0.24, delay: 0.03 + i * 0.05, size: [0.22, 0.6], color: ['#ffffff', pal.glint], intensity: 2.4, shape: 'glint', rot: r.range(-0.3, 0.3) });
        }
      }
    }
  },
};
