// Hit feedback per weight (default HIT spark). opts: { point, dir:±1, level, attacker, target, blocked, killed,
// knockdown, launch, otg, moveId, hitstop (ticks), element?, kind? (force: light|heavy|knockdown|ko|block|otg|throw|magic) }
// r3: every weight owns a DISTINCT SILHOUETTE + a hue (palette.KIND_PALETTES); cores are coloured (no white blow-out).
//   light      tight directional spark fan + short slash tick + small coloured 4-point glint (no star)
//   heavy      big ANGULAR comic burst (hollows from the centre) + radial speed lines + ground dust ring
//   knockdown  thick impact CRESCENT (+ echo crescent) + chunky debris spray from the contact + dust kick
//   ko         freeze-flash: wide anamorphic flare + gold burst + shock ring + rising SOUL WISP streak + glints
//   block      metal clank: blue-white bouncing sparks + cross glint, no ring
//   otg        downward stab: big glowing GROUND CRACK + upward spark fountain + dust ring + chips (no star)
//   throw      body slam at the victim's feet: flattened impact burst + wide shock ring + crack + dust wave + debris
//   magic      element motif - fire: upward flame TONGUES licking the body + embers + smoke / storm: FORKED bolts +
//              sky strike + violet flare / earth: erupting ROCK CHIPS + jade crack + dust wave
// A physical hit carrying an element (hit.element) adds a small element accent on top of its weight motif.
// Sparks orient along the attacker's actual weapon-tip velocity (vfx.trails.swingDir) when known.
import * as THREE from 'three';
import { hitKind, hitPalette, PALETTES } from '../palette.js';
import { coreGlow, impactBurst, sparkSpray, slashStreak, speedLines, groundRing, dustRing, dustPuffs, embers, flare, debris, crackDecal, smoke } from './_lib.js';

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
    // r3: flame TONGUES rise from the contact and lick up the body (fire goes UP): thin, hot at the root, ragged
    // tips. (r2 fanned fat soft tongues radially all round the point = a peach "ghost" of limbs around the victim.)
    const r = vfx.rng, N = Math.max(3, Math.round(6 * s));
    for (let i = 0; i < N; i++) {
      const u = N > 1 ? i / (N - 1) - 0.5 : 0;
      const a = Math.PI / 2 + u * 1.9 + r.range(-0.15, 0.15) - dir * 0.25;
      const d = camDir(vfx, a).clone();
      const h = r.range(0.7, 1.15) * (0.6 + 0.4 * s) * (1.15 - Math.abs(u) * 0.6), w = h * r.range(0.3, 0.38);
      const off = r.range(0.05, 0.18);
      vfx.shape.emit({ shape: 'flame', mode: 'axial', pos: [q.x + d.x * (h * 0.42 + off), q.y + d.y * (h * 0.42 + off), q.z + 0.08], dir: [d.x, d.y, d.z], size: [h, w], grow: [0.35, 1.05], growY: [0.8, 0.45], ease: 'out',
        vel: [0, r.range(0.6, 1.4), 0], drag: 2,
        life: r.range(0.24, 0.38), hold: hs * 0.5, delay: r.range(0, 0.04), color: [pal.hot, pal.tail], alpha: [1, 0], intensity: 3.2, p0: [0.6, 0.5, 2.4, 0.9], seed: r.range(0, 1), occ: 0 });
    }
    // one hot churning fireball kernel at the contact (the ignition), fading fast
    vfx.shape.emit({ shape: 'orb', pos: [q.x, q.y, q.z + 0.06], size: [0.75 * s + 0.2, 0.75 * s + 0.2], grow: [0.5, 1.25], life: 0.16, hold: hs * 0.6, color: [pal.mid, pal.tail], alpha: [1, 0], intensity: 1.6, p0: [0.55, 0.6, 3, 0.5], p1: [0.8, 0.9, 3, 0.1], occ: 0.1 });
    embers(vfx, q, { n: Math.round(16 * s), dir, speed: [0.4, 2.5], up: [1.5, 4.5], color: [pal.hot, pal.tail], intensity: 3.6, life: [0.5, 1.1], gravity: -0.8, spread: 1.2 });
    if (s >= 1) {
      smoke(vfx, { x: q.x, y: q.y + 0.2, z: q.z - 0.1 }, { n: 4, color: [0.1, 0.075, 0.065], alpha: 0.5, size: [0.35, 1.0], rise: [0.9, 1.8], spread: 0.2, life: [0.9, 1.5] });
      groundRing(vfx, gx, gy, gz, { radius: 1.4, color: [pal.mid, pal.tail], intensity: 0.5, life: 0.34 });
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
        life: r.range(0.14, 0.22), hold: hs * 0.8, color: [pal.hot, pal.mid], intensity: 2.2, alpha: [1, 0.2], ease: 'linear', seed, p0: [0.45, 0.05, 0.1, 0.6], occ: 0.45 });
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [q.x + d.x * L * 0.5, q.y + d.y * L * 0.5, q.z + d.z * L * 0.5 + 0.04], dir: [d.x, d.y, d.z], size: [L * 1.05, 0.7],
        life: 0.18, hold: hs * 0.8, delay: 0.02, color: [pal.mid, pal.tail], intensity: 1.4, alpha: [0.8, 0], ease: 'linear', seed: seed + 0.37, p0: [0.55, 0.03, 0.08, 0.8] });
    }
    coreGlow(vfx, q, { size: 0.7 * s, color: pal.hot, tail: pal.mid, intensity: 2.0, life: 0.1, hold: hs, core: 0.25 });
    flare(vfx, q, { width: 2.6 * s, height: 0.3, color: [pal.hot, pal.tail], intensity: 1.6, life: 0.14, hold: hs });
    _dir.set(0, 1, 0);
    sparkSpray(vfx, q, _dir, { n: Math.round(18 * s), speed: [6, 15], cone: 1.6, life: [0.08, 0.22], color: [pal.core, pal.mid], intensity: 4.5, gravity: 4, floor: gy + 0.02, stretch: 0.024 });
    if (s >= 1) {
      // strike from above
      const f = { x: q.x + r.range(-0.6, 0.6), y: q.y + 5, z: q.z };
      _v.set(q.x - f.x, q.y - f.y, q.z - f.z); const len = _v.length(); _v.normalize();
      vfx.shape.emit({ shape: 'bolt', mode: 'axial', pos: [(f.x + q.x) / 2, (f.y + q.y) / 2, (f.z + q.z) / 2 + 0.05], dir: [_v.x, _v.y, _v.z], size: [len, 1.0], life: 0.2, hold: hs * 0.5,
        color: [pal.hot, pal.mid], intensity: 1.8, alpha: [1, 0.1], ease: 'linear', seed: r.range(0, 1), p0: [0.4, 0.035, 0.1, 0.6] });
      groundRing(vfx, gx, gy, gz, { radius: 1.4, color: [pal.mid, pal.tail], intensity: 0.55, life: 0.3 });
    }
    vfx.light(q, { color: pal.mid, intensity: 6, distance: 2.6, life: 0.14 });
  },
  earth(vfx, q, pal, { gy, gx, gz, hs, dir, s = 1 }) {
    // r3: ROCK CHIPS are the read: chunky lit shards blasted off the contact + shards erupting at the feet.
    const r = vfx.rng;
    impactBurst(vfx, q, { size: 0.9 * s, spikes: 5, valley: 0.5, color: [pal.mid, pal.tail], intensity: 0.7, occ: 0.3, life: 0.14, hold: hs });
    coreGlow(vfx, q, { size: 0.45 * s, color: pal.hot, tail: pal.mid, intensity: 1.6, life: 0.08, hold: hs, core: 0.2 });
    vfx.debris.burst({ pos: { x: q.x, y: q.y, z: q.z }, groundY: gy, count: Math.max(3, Math.round(12 * s * vfx.scale)), speed: [3, 7], up: [1.5, 4.5], size: [0.06, 0.15],
      dir: [dir, 0.3, 0], spread: 1.3, kind: 'rock', color: vfx.debrisColor(), life: [0.8, 1.4] }, r);
    debris(vfx, gx, gy, gz, { n: Math.round(10 * s), speed: [1.2, 3.5], up: [4, 7.5], size: [0.08, 0.2], kind: 'rock' });
    _dir.set(dir * 0.6, 0.8, 0).normalize();
    sparkSpray(vfx, q, _dir, { n: Math.round(10 * s), speed: [4, 9], cone: 0.9, life: [0.12, 0.3], size: [0.03, 0.014], color: [pal.hot, pal.tail], intensity: 3.0, gravity: 18, floor: gy + 0.02 });
    if (s >= 1) {
      crackDecal(vfx, gx, gy, gz, { radius: 1.1, glow: pal.tail, glowIntensity: 1.8, life: 1.6 });
      dustRing(vfx, gx, gy, gz, { radius: 1.5, alpha: 0.8, life: 0.9 });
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
      impactBurst(vfx, s, { size: 1.3, stretch: 1.9, spikes: 9, valley: 0.4, color: [pal.mid, pal.tail], intensity: 0.9, life: 0.18, hold: hs, rot: 0, occ: 0.35 });
      coreGlow(vfx, s, { size: 0.6, color: pal.hot, tail: pal.mid, intensity: 1.8, life: 0.1, hold: hs, core: 0.2 });
      groundRing(vfx, gx, gy, gz, { radius: 2.2, color: [pal.mid, pal.tail], intensity: 0.65, life: 0.4 });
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

    const accent = (sc) => { if (o.element && ELEMENT_FX[o.element]) ELEMENT_FX[o.element](vfx, q, PALETTES[o.element], { ...ctx, s: sc }); };
    const nearGround = p.y - gy < 2.4;

    if (kind === 'light') {
      // tight DIRECTIONAL spark fan along the swing + a short slash tick + a small coloured glint
      coreGlow(vfx, q, { size: 0.32, color: pal.hot, tail: pal.mid, intensity: 2.0, life: 0.06, hold: hs * 0.8, core: 0.25 });
      sparkSpray(vfx, q, sw, { n: 16, speed: [9, 16], cone: 0.28, up: 0.1, life: [0.07, 0.18], size: [0.03, 0.012], color: [pal.hot, pal.tail], intensity: 4.2, gravity: 8, floor: gy + 0.02, stretch: 0.026 });
      slashStreak(vfx, q, sw, { length: 1.15, width: 0.2, color: [pal.hot, pal.mid], intensity: 1.6, life: 0.1, hold: hs * 0.5, flip: r.range(0, 1) < 0.5 });
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [0.75, 0.75], life: 0.09, hold: hs * 0.8, rot: swA + Math.PI / 4, color: [pal.hot, pal.mid], intensity: 2.0, p0: [4, 40, 1, 0.2], p1: [4, 60, 0.5, 0.05] });
      embers(vfx, q, { n: 3, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 2, distance: 1.5, life: 0.07 });
      accent(0.35);
      return;
    }

    if (kind === 'otg') {
      // downward stab: the GROUND CRACK is the silhouette: bright glowing fissure + upward fountain, no star
      const g = { x: gx, y: gy + 0.12, z: gz + 0.15 };
      coreGlow(vfx, g, { size: 0.5, color: pal.hot, tail: pal.mid, intensity: 1.8, life: 0.1, hold: hs, core: 0.2 });
      crackDecal(vfx, gx, gy, gz, { radius: 1.35, glow: pal.mid, glowIntensity: 2.4, life: 1.8 });
      groundRing(vfx, gx, gy, gz, { radius: 1.0, color: [pal.mid, pal.tail], intensity: 0.45, life: 0.22 });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, g, _dir, { n: 18, speed: [5, 11], cone: 0.35, life: [0.2, 0.42], color: [pal.hot, pal.tail], intensity: 3.8, gravity: 16, floor: gy + 0.02 });
      vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [g.x, g.y + 0.7, g.z], dir: [0, 1, 0], size: [1.5, 0.12], grow: [0.4, 1.2], growY: [1.2, 0.2], life: 0.14, hold: hs * 0.5, color: [pal.hot, pal.mid], intensity: 1.8, p0: [0.5, 1, 1], occ: 0.4 });
      dustRing(vfx, gx, gy, gz, { radius: 1.2, alpha: 0.7, life: 0.85 });
      debris(vfx, gx, gy, gz, { n: 9, up: [2.5, 5] });
      vfx.light(g, { color: pal.mid, intensity: 3.5, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    if (kind === 'heavy') {
      // big ANGULAR comic burst + radial speed lines + ground dust ring
      coreGlow(vfx, q, { size: 0.45, color: pal.hot, tail: pal.mid, intensity: 1.8, life: 0.08, hold: hs * 0.8, core: 0.2 });
      impactBurst(vfx, q, { size: 2.0, spikes: 7, valley: 0.38, color: [pal.mid, pal.tail], intensity: 1.0, occ: 0.4, life: 0.17, hold: hs, rot: swA });
      speedLines(vfx, q, { n: 12, r0: 0.55, r1: 1.9, length: 0.7, width: 0.045, color: [pal.hot, pal.tail], intensity: 1.4, life: 0.18, hold: hs * 0.5 });
      sparkSpray(vfx, q, sw, { n: 14, speed: [8, 15], cone: 0.7, life: [0.12, 0.3], color: [pal.hot, pal.tail], intensity: 3.6, gravity: 11, floor: gy + 0.02 });
      if (nearGround) {
        dustRing(vfx, gx, gy, gz, { radius: 1.4, alpha: 0.7, life: 0.8 });
        groundRing(vfx, gx, gy, gz, { radius: 1.3, color: [pal.mid, pal.tail], intensity: 0.6, life: 0.26 });
      }
      embers(vfx, q, { n: 5, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 3.5, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    if (kind === 'knockdown') {
      // thick impact CRESCENT carved along the swing (+ echo) + chunky debris spray from the contact
      coreGlow(vfx, q, { size: 0.5, color: pal.hot, tail: pal.mid, intensity: 1.8, life: 0.09, hold: hs * 0.8, core: 0.2 });
      const flip = r.range(0, 1) < 0.5;
      vfx.shape.emit({ shape: 'slash', mode: 'axial', pos: [q.x, q.y, q.z], dir: [sw.x, sw.y, sw.z], size: [2.6, 0.95 * (flip ? -1 : 1)], grow: [0.85, 1.12], life: 0.2, hold: hs * 0.7,
        color: [pal.hot, pal.tail], intensity: 1.8, alpha: [1, 0.5], p0: [0.55, 0.42, 0.55, 1], occ: 0.6 });
      vfx.shape.emit({ shape: 'slash', mode: 'axial', pos: [q.x - dir * 0.15, q.y - 0.08, q.z - 0.02], dir: [sw.x, sw.y, sw.z], size: [2.1, 0.6 * (flip ? -1 : 1)], grow: [0.9, 1.2], life: 0.18, hold: hs * 0.7, delay: 0.035,
        color: [pal.mid, pal.tail], intensity: 1.2, alpha: [0.8, 0.3], p0: [0.5, 0.3, 0.6, 0.6], occ: 0.4 });
      vfx.debris.burst({ pos: { x: q.x, y: q.y, z: q.z }, groundY: gy, count: Math.max(3, Math.round(10 * vfx.scale)), speed: [3.5, 8], up: [1, 4], size: [0.05, 0.12], dir: [dir, 0.2, 0], spread: 0.9,
        kind: 'rock', color: vfx.debrisColor(), life: [0.8, 1.4] }, r);
      sparkSpray(vfx, q, sw, { n: 20, speed: [9, 18], cone: 0.6, life: [0.12, 0.32], color: [pal.hot, pal.tail], intensity: 4, gravity: 12, floor: gy + 0.02 });
      if (nearGround) { dustPuffs(vfx, gx, gy, gz, { n: 8, dir, bias: 0.6, speed: [1, 3], size: [0.25, 0.8], alpha: 0.6 }); debris(vfx, gx, gy, gz, { n: 6, dir: [dir, 0, 0], spread: 1.2 }); }
      vfx.light(q, { color: pal.mid, intensity: 4.5, distance: 2, life: 0.1 });
      accent(0.55);
      return;
    }

    // KO: freeze-flash + soul wisp
    coreGlow(vfx, q, { size: 0.7, color: pal.hot, tail: pal.mid, intensity: 2.4, life: 0.12, hold: hs, core: 0.35 });
    flare(vfx, q, { width: 4.2, height: 0.42, color: [pal.hot, pal.mid], intensity: 1.8, life: 0.2, hold: hs });
    impactBurst(vfx, q, { size: 2.3, spikes: 11, valley: 0.3, color: [pal.hot, pal.mid], intensity: 0.85, occ: 0.35, life: 0.2, hold: hs, rot: swA });
    vfx.shape.emit({ shape: 'ring', pos: [q.x, q.y, q.z - 0.05], size: [3.2, 3.2], life: 0.3, hold: hs * 0.6, color: [pal.hot, pal.tail], alpha: [1, 0], intensity: 1.3, p0: [0.15, 0.08, 0.6, 1], p1: [0.95, 0.02, 0.6, 1] });
    sparkSpray(vfx, q, sw, { n: 22, speed: [9, 18], cone: 0.8, life: [0.14, 0.36], color: [pal.hot, pal.tail], intensity: 4, gravity: 10, floor: gy + 0.02 });
    // soul wisp: a pale streak lifts off the body right after the freeze
    vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [q.x, q.y + 0.9, q.z + 0.05], dir: [0, 1, 0], size: [1.8, 0.16], vel: [0, 2.5, 0], drag: 2, grow: [0.3, 1.2], growY: [1, 0.3],
      life: 0.45, delay: hs * 0.8, color: ['#e8f4ff', '#7aa0ff'], alpha: [1, 0], intensity: 1.6, p0: [0.5, 1, 1], occ: 0.2 });
    for (let i = 0; i < 6; i++) {
      vfx.add.emit({ pos: [q.x + r.range(-0.25, 0.25), q.y + r.range(0, 0.4), q.z + 0.05], vel: [r.range(-0.4, 0.4), r.range(1.8, 3.5), 0], life: r.range(0.5, 0.9), delay: hs * 0.8 + i * 0.03,
        size: [0.06, 0.02], color: ['#eef6ff', '#6a8cff'], intensity: 2.4, shape: 'ember', gravity: -0.5, drag: 1.2 });
      vfx.add.emit({ pos: [q.x + r.range(-0.7, 0.7), q.y + r.range(-0.5, 0.6), q.z + 0.05], life: 0.22, delay: 0.02 + i * 0.04, size: [0.2, 0.55], color: [pal.glint, pal.mid], intensity: 2.0, shape: 'glint', rot: r.range(-0.3, 0.3) });
    }
    if (nearGround) {
      dustRing(vfx, gx, gy, gz, { radius: 1.6, alpha: 0.7, life: 0.9 });
      groundRing(vfx, gx, gy, gz, { radius: 2.4, color: [pal.hot, pal.tail], intensity: 0.8, life: 0.45, delay: 0.06 });
    }
    vfx.light(q, { color: pal.mid, intensity: 5, distance: 2.4, life: 0.14 });
    accent(0.6);
  },
};
