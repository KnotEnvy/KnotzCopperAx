// Iron Chancellor Varkhul — own stance (bosses C2 r1; board C1 r9: "every boss idles and carries its weapon the same
// way" — he used Brann's two-handed greatsword guard). Ref docs/refs/c2/bosses/varkhul.png: towering, upright,
// IMPERIOUS — chest out, chin up, weight back on the rear leg, the flail hanging at arm's length so the spiked ball
// rests / drags on the floor (the runtime chain in bosses/_varkhul.js hangs from the mace's head_tip), free fist on the
// hip. Walk: a slow, stately stride, upright, the ball dragging. Everything else (attacks, reactions) is still the
// boss_morvane.js set (Brann grammar), which this set out-prioritises only for these clips.
import { dir, W, torso, feet, gait } from './_kit.js';

const ST = feet([0.13, 0, -0.04, 0, 10], [-0.16, 0, 0.08, 0, 24]);
const T = (p = 0, hp = 0) => torso({ pelvis: -8, yaw: 6, pitch: 1 + p, look: 0.5, hp: 9 + hp });
const FL = (s = 0, e = 0) => W([0.36 + s, -0.56, 0.44], dir(24, -34 + e), [0, 0, 1]);   // arm down-forward and out: the chain hangs clear of the legs, ball on the floor ahead
const AKIMBO = [0.0, -0.44, -0.46];
const k = (f, x = {}) => ({ f, pose: T(), hips: [0, -0.03, 0], ...ST, wpn: FL(), handL: AKIMBO, ...x });

const walk = gait({
  P: 0.84, v: 2.1, duty: 0.57, cx: 0.32, lift: 0.11, heel: 0.1, bob: 0.02, hipsY: -0.045, hipsX: 0, sway: 0.012,
  width: 0.04, toeOut: 12, twist: 4, lean: 3,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2);
    return { wpn: FL(-s * 0.07, s * 6), handL: AKIMBO, pose: { head: [0, 0, 8] } };
  },
});

// run: Enemy plays 'run' at clip speed = ground speed / 6 → v = 6 / hip height (1.5 m) = 4.0 to keep the feet planted.
// A heavy, upright armoured jog — flail trailing low behind the hand.
const run = gait({
  P: 0.7, v: 4.0, duty: 0.42, cx: 0.4, lift: 0.2, heel: 0.1, bob: 0.04, hipsY: -0.07, sway: 0.015, width: 0.05,
  toeOut: 10, twist: 7, lean: -6, flight: 0.05,
  upper: (ph) => {
    const s = Math.sin(ph * Math.PI * 2);
    return { wpn: W([0.12 - s * 0.12, -0.6, 0.44], dir(150, -40 + s * 8), [0, 0, 1]), handL: [0.3 + s * 0.12, -0.3, -0.36], pose: { head: [0, 0, 5] } };
  },
});

export default {
  rig: 'humanoid', character: ['boss_varkhul'], priority: 13,
  clips: {
    idle: {
      frames: 180, loop: true, plant: 1, breathe: 1, grip: 0, tags: ['idle'],
      keys: [
        k(0),
        k(90, { pose: T(1.6, 2), hips: [-0.01, -0.025, 0], wpn: FL(0.05, 5) }),
        k(180),
      ],
    },
    walk: { duration: 0.84, loop: true, grip: 0, keys: walk, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
    run: { duration: 0.7, loop: true, grip: 0, keys: run, events: [{ n: 0.02, name: 'footstep', foot: 'L' }, { n: 0.52, name: 'footstep', foot: 'R' }] },
  },
};
