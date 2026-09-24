// Hit feedback per weight (default HIT spark). opts: { point, dir:±1, level, attacker, target, blocked, killed,
// knockdown, launch, otg, moveId, hitstop (ticks), element?, kind? (force: light|heavy|knockdown|ko|block|otg|throw|magic) }
//   light      tight hot core + short crescent slash streak along the swing + directional spark spray
//   heavy      + 8-ray star burst (held through hitstop) + radial speed lines + ground shock ring + dust kick
//   knockdown  + anamorphic flare + debris + wider ring      ko  + bigger star, glints, embers (victim freeze-flash: ScreenFx)
//   block      metal clank: yellow-white bouncing sparks + cross glint, cool tint, no ring
//   otg        downward stab: crack decal + dust ring + upward spark fountain + chips
//   throw      thrown body lands: ground ring + dust ring + debris
// Sparks orient along the attacker's actual weapon-tip velocity (vfx.trails.swingDir) when known.
import * as THREE from 'three';
import { hitKind, paletteOf, PALETTES } from '../palette.js';
import { coreGlow, sparkSpray, slashStreak, starBurst, speedLines, groundRing, dustRing, dustPuffs, embers, flare, debris, crackDecal } from './_lib.js';

const _dir = new THREE.Vector3(), _sw = new THREE.Vector3();

function swing(vfx, o, kind) {
  const d = o.dir || 1;
  const sw = o.attacker && vfx.trails ? vfx.trails.swingDir(o.attacker) : null;
  if (sw) {
    _sw.copy(sw); _sw.z *= 0.4;
    // keep it travelling away from the attacker along X
    if (Math.sign(_sw.x) !== Math.sign(d) && Math.abs(_sw.x) > 0.3) _sw.x *= -0.4;
    if (_sw.lengthSq() > 1e-4) return _sw.normalize();
  }
  const r = vfx.rng;
  const tilt = kind === 'heavy' || kind === 'knockdown' || kind === 'ko' ? r.range(-0.75, 0.25) : r.range(-0.45, 0.45);
  return _sw.set(d * Math.cos(tilt), Math.sin(tilt), r.range(-0.12, 0.12)).normalize();
}

export default {
  id: 'hit_spark',
  spawn(vfx, o = {}) {
    const r = vfx.rng;
    const p = o.point || { x: 0, y: 1, z: 0 };
    const kind = hitKind(o);
    const dir = o.dir || 1;
    const pal = o.element ? (PALETTES[o.element] || paletteOf(o.attacker)) : paletteOf(o.attacker);
    const hs = Math.max(0, (o.hitstop ?? 5) / 60);
    const t = o.target;
    const gy = t ? vfx.groundY(t) : 0;
    const gx = t ? t.pos.x : p.x, gz = t ? t.pos.z : p.z;
    const sw = swing(vfx, o, kind);
    _dir.set(dir, 0.15, 0).normalize();
    // Push the effect a touch toward the camera so it sits in front of the victim's silhouette.
    const q = { x: p.x, y: p.y, z: p.z + 0.25 };

    if (kind === 'block') {
      const M = PALETTES.metal;
      coreGlow(vfx, q, { size: 0.26, color: '#ffffff', tail: '#b8d4ff', intensity: 2.4, life: 0.06, hold: hs * 0.5 });
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [0.8, 0.8], life: 0.09, hold: hs * 0.6, rot: r.range(-0.2, 0.2) + Math.PI / 4, color: ['#ffffff', '#a8c8ff'], intensity: 2.2, p0: [4, 40, 1, 0.5], p1: [4, 60, 0.5, 0.2] });
      _dir.set(-dir, 0.55, 0).normalize();
      sparkSpray(vfx, q, _dir, { n: 16, speed: [5, 12], cone: 0.9, up: 0.6, life: [0.22, 0.5], size: [0.022, 0.01], color: [M.hot, M.tail], intensity: 4.5, gravity: 20, drag: 1.6, floor: gy + 0.02, stretch: 0.014 });
      embers(vfx, q, { n: 3, dir: -dir, color: ['#fff2c0', '#ff7a20'], life: [0.2, 0.45] });
      vfx.light(q, { color: 0xfff0d8, intensity: 2, distance: 1.6, life: 0.06 });
      return;
    }

    if (kind === 'throw') {
      groundRing(vfx, gx, gy, gz, { radius: 1.7, color: [pal.mid, pal.tail], intensity: 0.7, life: 0.36 });
      dustRing(vfx, gx, gy, gz, { radius: 1.6, alpha: 0.75, life: 0.9, stretchX: 1.35 });
      dustPuffs(vfx, gx, gy, gz, { n: 10, spread: 0.5, speed: [1, 3], size: [0.3, 0.9] });
      debris(vfx, gx, gy, gz, { n: 9 });
      coreGlow(vfx, q, { size: 0.5, color: pal.core, tail: pal.mid, intensity: 1.6, life: 0.08 });
      return;
    }

    const heavyish = kind !== 'light';
    const big = kind === 'knockdown' || kind === 'ko';
    // 1. Contact core (tight; never a dome)
    coreGlow(vfx, q, { size: kind === 'light' ? 0.4 : big ? 0.5 : 0.45, color: pal.hot, tail: pal.mid, intensity: kind === 'light' ? 2.0 : 2.2, life: kind === 'light' ? 0.06 : 0.08, hold: hs * 0.8 });
    // 2. Crescent slash streak along the swing
    if (kind !== 'otg') {
      slashStreak(vfx, q, sw, { length: kind === 'light' ? 1.25 : big ? 1.7 : 1.45, width: kind === 'light' ? 0.28 : 0.32, color: [pal.core, pal.mid], intensity: kind === 'light' ? 1.3 : 1.6, life: kind === 'light' ? 0.12 : 0.15, hold: hs * 0.5, flip: r.range(0, 1) < 0.5 });
    }
    // 3. Directional spark spray
    sparkSpray(vfx, q, sw, {
      n: kind === 'light' ? 9 : big ? 22 : 16, speed: kind === 'light' ? [6, 12] : [8, 17], cone: kind === 'light' ? 0.5 : 0.75,
      life: kind === 'light' ? [0.08, 0.2] : [0.12, 0.3], color: [pal.hot, pal.tail], intensity: 3.6, gravity: 11, floor: gy + 0.02,
    });
    if (kind === 'light') {
      vfx.shape.emit({ shape: 'star', pos: [q.x, q.y, q.z], size: [0.95, 0.95], life: 0.09, hold: hs * 0.8, rot: Math.atan2(sw.y, sw.x) + Math.PI / 4, color: [pal.hot, pal.mid], intensity: 1.9, p0: [4, 34, 1, 0.55], p1: [4, 60, 0.45, 0.2] });
      embers(vfx, q, { n: 2, dir, color: [pal.hot, pal.tail] });
      vfx.light(q, { color: pal.mid, intensity: 1.5, distance: 1.4, life: 0.06 });
      return;
    }
    // Heavy+
    starBurst(vfx, q, { size: big ? (kind === 'ko' ? 1.8 : 1.45) : 1.1, rays: kind === 'ko' ? 10 : 8, color: [pal.hot, pal.mid], intensity: 1.7, life: big ? 0.15 : 0.12, hold: hs });
    speedLines(vfx, q, { n: big ? 10 : 8, r0: 0.4, r1: big ? 1.6 : 1.25, length: big ? 0.6 : 0.45, color: [pal.core, pal.mid], intensity: 1.5, life: 0.16, hold: hs * 0.5 });
    embers(vfx, q, { n: big ? 8 : 5, dir, color: [pal.hot, pal.tail] });
    vfx.light(q, { color: pal.mid, intensity: big ? 4 : 3, distance: 2, life: 0.1 });
    if (kind === 'otg') {
      crackDecal(vfx, gx, gy, gz, { radius: 0.85, glow: pal.mid });
      _dir.set(0, 1, 0);
      sparkSpray(vfx, { x: gx, y: gy + 0.1, z: gz + 0.1 }, _dir, { n: 12, speed: [4, 9], cone: 0.45, life: [0.2, 0.4], color: [pal.hot, pal.tail], intensity: 3.5, gravity: 14, floor: gy + 0.02 });
      dustRing(vfx, gx, gy, gz, { radius: 1.1, alpha: 0.6, life: 0.8 });
      debris(vfx, gx, gy, gz, { n: 6, up: [2, 4] });
      return;
    }
    // ground shock ring + dust kick at the victim's feet (only if the hit is near the ground plane)
    const nearGround = p.y - gy < 2.4;
    if (nearGround) {
      groundRing(vfx, gx, gy, gz, { radius: big ? 1.6 : 1.05, color: [pal.mid, pal.tail], intensity: big ? 0.7 : 0.4, life: big ? 0.36 : 0.24 });
      dustPuffs(vfx, gx, gy, gz, { n: big ? 7 : 4, dir, bias: 0.5, speed: [0.8, 2.4], size: [0.22, 0.7], alpha: 0.5 });
    }
    if (big) {
      flare(vfx, q, { width: kind === 'ko' ? 3.0 : 2.3, height: 0.34, color: [pal.core, pal.mid], intensity: 1.3, life: 0.13, hold: hs });
      if (nearGround) {
        dustRing(vfx, gx, gy, gz, { radius: 1.25, alpha: 0.55, life: 0.75 });
        debris(vfx, gx, gy, gz, { n: kind === 'ko' ? 8 : 5, dir: [dir, 0, 0], spread: 1.2 });
      }
      if (kind === 'ko') {
        for (let i = 0; i < 3; i++) {
          vfx.add.emit({ pos: [q.x + r.range(-0.5, 0.5), q.y + r.range(-0.35, 0.45), q.z + 0.05], life: 0.22, delay: 0.03 + i * 0.05, size: [0.2, 0.55], color: ['#ffffff', pal.glint], intensity: 2.2, shape: 'glint', rot: r.range(-0.3, 0.3) });
        }
      }
    }
  },
};
