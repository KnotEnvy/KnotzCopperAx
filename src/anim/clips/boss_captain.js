// Hollow Knight Captains — own stance (bosses C2 r1; the captains used the generic one-hander guard, halberd angled
// forward like every other boss). Ref docs/refs/c2/bosses/hollow_knight_captain.png: crested helm, planted DEFENSIVE
// stance. The boss bodies carry no shield yet (requested from Enemy Art, _coord-C2.md), so the guard is a sentinel's:
// halberd planted upright in front of the lead foot, both hands on the haft, body bladed behind it, knees bent.
// Walk: a measured march, halberd carried upright at the side, free arm swinging. Character 'boss_captain'
// (types/boss_captain.js); everything else falls through to the generic humanoid set exactly as before.
import { dir, W, torso, feet, gait, swingArm } from './_kit.js';

const ST = feet([0.3, 0, -0.08, 0, 6], [-0.28, 0, 0.12, 0, 32]);
const T = (p = 0) => torso({ pelvis: -20, yaw: 14, pitch: -3 + p, look: 0.9 });
// upright haft; edge ⊥ in the side plane → the halberd's axe blade faces forward (full crescent in profile)
const HAL = (x = 0, y = 0) => W([0.5 + x, -0.12 + y, 0.18], dir(4, 86), [0.998, -0.07, 0]);
const k = (f, x = {}) => ({ f, pose: T(), hips: [0, -0.14, 0], ...ST, wpn: HAL(), handL: [0.48, 0.14, 0.12], ...x });

const walk = gait({
  P: 0.76, v: 2.15, duty: 0.55, cx: 0.34, lift: 0.13, heel: 0.1, bob: 0.022, hipsY: -0.08, twist: 4, lean: -2, toeOut: 10,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2);
    return { wpn: W([0.36 + s * 0.04, -0.2, 0.32], dir(8, 84), [0.995, -0.1, 0]), pose: swingArm('L', -20 * s, 24, 0.3) };
  },
});

// run (v = 6 / ~1.4 m hip ≈ 4.3): halberd at port arms (diagonal across the chest, both hands), upright charge.
const run = gait({
  P: 0.62, v: 4.3, duty: 0.4, cx: 0.4, lift: 0.22, heel: 0.1, bob: 0.04, hipsY: -0.09, twist: 6, lean: -10, flight: 0.06,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2);
    return { wpn: W([0.32, -0.28 + s * 0.02, 0.22], dir(10, 52), [0.788, -0.606, 0]), handL: [0.48, 0.02, -0.02] };
  },
});

export default {
  rig: 'humanoid', character: ['boss_captain'], priority: 6,
  clips: {
    idle: {
      frames: 150, loop: true, plant: 1, breathe: 1, tags: ['idle'],
      keys: [k(0), k(75, { pose: T(-1.2), hips: [0, -0.15, 0], wpn: HAL(0, -0.01), handL: [0.48, 0.13, 0.12] }), k(150)],
    },
    run: { duration: 0.62, loop: true, keys: run, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
    walk: { duration: 0.76, loop: true, keys: walk, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
  },
};
