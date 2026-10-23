// Morvane Deathcoil — own stance (bosses C2 r1; board C1 r9: "Morvane reads as another armoured captain — broader,
// forward-weighted torso and a low planted stance"; brief: axe on the shoulder, witchfire hand forward). Ref
// docs/refs/c2/bosses/morvane.png. Hunched, heavy and low: wide planted feet, pelvis dropped, chest pitched forward over
// the front foot; the great-axe rides on the right shoulder (haft up and back, the crescent above/behind the head —
// a silhouette none of the other bosses have); the left hand reaches forward, claw open (the witchfire hand).
// Walk: a slow, wide, rolling stomp, axe still shouldered. Attacks stay in boss_morvane.js (Brann grammar).
import { dir, W, torso, feet, gait } from './_kit.js';

const ST = feet([0.27, 0, -0.14, 0, 10], [-0.25, 0, 0.2, 0, 34]);
const T = (p = 0, y = 0) => torso({ pelvis: -16, yaw: 12 + y, pitch: -30 + p, look: 1, hp: 6, pelvisPitch: -6 });
// blade = dir(186, 50) (haft up and back over the shoulder); edge ⊥ blade in the side plane → the bit faces up-forward
const AXE = (b = 0) => W([0.3, 0.06 + b, 0.38], dir(186, 50), [0.766, 0.643, 0]);
const CLAW = (d = 0) => [0.8 + d, -0.08 + d * 0.5, -0.1];
const k = (f, x = {}) => ({ f, pose: T(), hips: [-0.07, -0.17, 0], ...ST, wpn: AXE(), handL: CLAW(), ...x });

const walk = gait({
  P: 0.95, v: 2.1, duty: 0.6, cx: 0.36, lift: 0.1, heel: 0.08, bob: 0.045, hipsY: -0.17, hipsX: -0.05, sway: 0.035,
  width: 0.09, toeOut: 14, twist: 9, lean: -28,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2), b = Math.sin(ph * Math.PI * 4);
    return { wpn: AXE(b * 0.02), handL: [0.72 + s * 0.06, -0.14, -0.12] };
  },
});

// run: clip speed = ground speed / 6 → v = 6 / 1.5 m = 4.0. A hunched, charging lope — axe still on the shoulder.
const run = gait({
  P: 0.74, v: 4.0, duty: 0.44, cx: 0.42, lift: 0.18, heel: 0.08, bob: 0.05, hipsY: -0.2, hipsX: -0.05, sway: 0.03,
  width: 0.09, toeOut: 12, twist: 10, lean: -32, flight: 0.05,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2);
    return { wpn: AXE(Math.sin(ph * Math.PI * 4) * 0.03), handL: [0.6 + s * 0.15, -0.2, -0.16] };
  },
});

export default {
  rig: 'humanoid', character: ['boss_morvane'], priority: 13,
  clips: {
    idle: {
      frames: 160, loop: true, plant: 1, breathe: 1, grip: 0, tags: ['idle'],
      keys: [
        k(0),
        k(80, { pose: T(2.5, -2), hips: [-0.07, -0.155, 0], wpn: AXE(0.02), handL: CLAW(0.04) }),
        k(160),
      ],
    },
    walk: { duration: 0.95, loop: true, grip: 0, keys: walk, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
    run: { duration: 0.74, loop: true, grip: 0, keys: run, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
  },
};
