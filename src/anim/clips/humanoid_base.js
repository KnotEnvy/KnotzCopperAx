// Base humanoid clip set (rough but correct). The animation specialist replaces or overrides these;
// per-character overrides go in their own files ({ rig:'humanoid', character:'brann', priority:10, clips:{...} }).
// Convention: see anim/retarget.js (character space +X fwd, +Y up, +Z right; Euler XYZ degrees).
// Attack clips are keyed in 60 Hz frames (f) to match characters/movesets/*.js; the Animator time-warps
// them to the move's actual length anyway.
import { arm, leg, pose } from '../poseKit.js';

// ------------------------------------------------------------------ shared poses
const guardArms = pose(
  arm('R', { upper: [0.35, -0.85, 0.42], fore: [0.92, 0.32, 0.12], blade: [0.45, 0.88, -0.12], edge: [1, -0.4, 0] }),
  arm('L', { upper: [0.28, -0.9, -0.38], fore: [0.85, 0.38, -0.12] }),
);
const guardLegs = pose(
  leg('L', { thigh: [0.25, -1, -0.12], shin: [0.04, -1, -0.1], toe: [1, -0.22, -0.1] }),
  leg('R', { thigh: [-0.2, -1, 0.15], shin: [-0.36, -1, 0.1], toe: [1, -0.3, 0.25] }),
);
const guardTorso = { spine: [0, -10, -4], chest: [0, -8, -2], neck: [0, 8, 2], head: [0, 9, 3] };
const GUARD = pose(guardArms, guardLegs, guardTorso);
const GUARD_HIPS = [0, -0.03, 0];

const lungeLegs = pose(
  leg('L', { thigh: [0.6, -1, -0.12], shin: [0.08, -1, -0.1], toe: [1, -0.2, -0.1] }),
  leg('R', { thigh: [-0.5, -1, 0.14], shin: [-0.7, -1, 0.1], toe: [0.8, -0.6, 0.2] }),
);

// Lying on the back (hips tipped back ~88°, feet toward facing direction).
const LYING = pose(
  { hips: [0, 0, 88], spine: [0, 0, 2], chest: [0, 0, 0], neck: [0, 0, -12], head: [0, 10, -6] },
  leg('L', { thigh: [0.35, -1, -0.18], shin: [-0.12, -1, -0.12], toe: [0.3, 0.9, -0.1] }),
  leg('R', { thigh: [0.12, -1, 0.2], shin: [0.02, -1, 0.16], toe: [0.3, 0.9, 0.2] }),
  arm('L', { upper: [-0.15, -0.55, -0.82], fore: [-0.1, -0.25, -0.95] }),
  arm('R', { upper: [-0.15, -0.5, 0.85], fore: [-0.25, -0.1, 0.96], blade: [-0.2, -0.1, 1] }),
);
const LYING_HIPS = [-0.1, -0.84, 0];

// ------------------------------------------------------------------ procedural gait (walk / run)
function gait({ period, thighAmp, kneeAmp, kneeBase, bob, lean, armAmp, twist, elbow = 20, weaponAmp = 0.35, spread = 0.1, keys = 8 }) {
  const D = Math.PI / 180;
  const out = [];
  for (let i = 0; i < keys; i++) {
    const ph = (i / keys) * Math.PI * 2;
    const legDir = (p, side) => {
      const a = thighAmp * Math.sin(p) * D;
      const k = (kneeBase + kneeAmp * Math.pow(Math.max(0, Math.cos(p)), 1.4)) * D;
      const s = side === 'L' ? -1 : 1;
      const thigh = [Math.sin(a), -Math.cos(a), s * spread];
      const shin = [Math.sin(a - k), -Math.cos(a - k), s * spread * 0.8];
      const toeA = a - k * 0.35 + (Math.cos(p) > 0 ? 0.25 : -0.1);
      const toe = [Math.cos(toeA - 0.35), Math.sin(toeA - 0.35), s * 0.08];
      return leg(side, { thigh, shin, toe });
    };
    const swingL = -armAmp * Math.sin(ph) * D, swingR = armAmp * weaponAmp * Math.sin(ph) * D;
    const armL = arm('L', {
      upper: [Math.sin(swingL), -Math.cos(swingL), -0.32],
      fore: [Math.sin(swingL + elbow * D), -Math.cos(swingL + elbow * D), -0.25],
    });
    const armR = arm('R', {
      upper: [0.3 + Math.sin(swingR), -0.88, 0.4],
      fore: [0.9, 0.3 + Math.sin(swingR) * 0.3, 0.12],
      blade: [0.5, 0.85, -0.1], edge: [1, -0.4, 0],
    });
    out.push({
      t: (i / keys) * period,
      pose: pose(legDir(ph, 'L'), legDir(ph + Math.PI, 'R'), armL, armR, {
        hips: [0, twist * 0.5 * Math.sin(ph), 0],
        spine: [0, -twist * Math.sin(ph) - 6, lean],
        chest: [0, -twist * 0.6 * Math.sin(ph) - 4, lean * 0.5],
        neck: [0, twist * 0.8 * Math.sin(ph) + 6, -lean * 0.6],
        head: [0, 4, -lean * 0.3],
      }),
      hips: [0, bob * 0.5 * Math.cos(2 * ph) - bob * 0.5, 0],
    });
  }
  return out;
}

export default {
  rig: 'humanoid',
  priority: 0,
  clips: {
    idle: {
      duration: 1.8, loop: true,
      keys: [
        { t: 0, pose: GUARD, hips: GUARD_HIPS },
        { t: 0.9, pose: pose(GUARD, { spine: [0, -11, -2.5], chest: [0, -8, -0.5], neck: [0, 8, 1], ...arm('L', { upper: [0.26, -0.9, -0.4], fore: [0.84, 0.42, -0.12] }) }), hips: [0, -0.042, 0] },
      ],
    },
    walk: {
      duration: 0.84, loop: true,
      keys: gait({ period: 0.84, thighAmp: 30, kneeAmp: 52, kneeBase: 8, bob: 0.035, lean: -5, armAmp: 24, twist: 7 }),
      events: [{ n: 0.25, name: 'footstep', foot: 'L' }, { n: 0.75, name: 'footstep', foot: 'R' }],
    },
    run: {
      duration: 0.52, loop: true,
      keys: gait({ period: 0.52, thighAmp: 48, kneeAmp: 100, kneeBase: 18, bob: 0.06, lean: -15, armAmp: 48, twist: 12, elbow: 75, weaponAmp: 0.5 }),
      events: [{ n: 0.25, name: 'footstep', foot: 'L' }, { n: 0.75, name: 'footstep', foot: 'R' }],
    },
    jump_up: {
      duration: 0.32, loop: false,
      keys: [
        { t: 0, pose: pose(GUARD, lungeLegs), hips: [0, -0.12, 0] },
        { t: 0.12, pose: pose(guardArms, { spine: [0, -6, 6], chest: [0, -4, 4], neck: [0, 6, -4] },
          leg('L', { thigh: [0.5, -1, -0.1], shin: [-0.4, -1, -0.1], toe: [0.6, -0.8, 0] }),
          leg('R', { thigh: [-0.1, -1, 0.1], shin: [-0.2, -1, 0.1], toe: [0.4, -0.9, 0] }),
          arm('L', { upper: [0.3, 0.3, -0.9], fore: [0.5, 0.8, -0.3] })), hips: [0, 0.02, 0] },
        { t: 0.32, pose: pose(guardArms, { spine: [0, -6, -4], chest: [0, -4, -2] },
          leg('L', { thigh: [0.8, -0.8, -0.1], shin: [-0.2, -1, -0.1], toe: [1, -0.3, 0] }),
          leg('R', { thigh: [0.2, -1, 0.1], shin: [-0.7, -0.8, 0.1], toe: [0.5, -0.8, 0] }),
          arm('L', { upper: [0.2, 0.1, -1], fore: [0.6, 0.6, -0.4] })), hips: [0, 0, 0] },
      ],
    },
    jump_fall: {
      duration: 0.6, loop: true,
      keys: [
        { t: 0, pose: pose(guardArms, { spine: [0, -6, -6], chest: [0, -4, -2], neck: [0, 6, 4] },
          leg('L', { thigh: [0.7, -0.9, -0.12], shin: [-0.1, -1, -0.1], toe: [1, -0.4, 0] }),
          leg('R', { thigh: [0.1, -1, 0.12], shin: [-0.5, -1, 0.1], toe: [0.6, -0.8, 0] }),
          arm('L', { upper: [0.1, -0.2, -1], fore: [0.4, 0.4, -0.8] })) },
        { t: 0.3, pose: pose(guardArms, { spine: [0, -6, -4], chest: [0, -4, -1], neck: [0, 6, 3] },
          leg('L', { thigh: [0.6, -1, -0.12], shin: [0, -1, -0.1], toe: [1, -0.4, 0] }),
          leg('R', { thigh: [0.05, -1, 0.12], shin: [-0.4, -1, 0.1], toe: [0.6, -0.8, 0] }),
          arm('L', { upper: [0.1, -0.1, -1], fore: [0.4, 0.5, -0.8] })) },
      ],
    },
    land: {
      duration: 0.3, loop: false,
      keys: [
        { t: 0, pose: pose(guardArms, { spine: [0, -8, -18], chest: [0, -6, -6], neck: [0, 6, 10] },
          leg('L', { thigh: [0.75, -0.7, -0.15], shin: [-0.45, -0.9, -0.1], toe: [1, -0.15, -0.1] }),
          leg('R', { thigh: [0.3, -0.95, 0.18], shin: [-0.6, -0.8, 0.12], toe: [1, -0.25, 0.2] })), hips: [0, -0.2, 0] },
        { t: 0.3, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
    },
    light_1: {
      frames: 23, loop: false,
      keys: [
        { f: 0, pose: GUARD, hips: GUARD_HIPS },
        { f: 5, pose: pose(guardLegs, { spine: [0, -24, 2], chest: [0, -18, 2], neck: [0, 22, 0], head: [0, 12, 0] },
          arm('R', { upper: [-0.25, -0.35, 0.9], fore: [-0.3, 0.35, 0.88], blade: [-0.35, 0.3, 1], edge: [1, 0, 0] }),
          arm('L', { upper: [0.45, -0.7, -0.45], fore: [0.9, 0.3, 0.1] })), hips: [-0.03, -0.05, 0], ease: 'inOut' },
        { f: 7, pose: pose(lungeLegs, { spine: [0, 14, -10], chest: [0, 14, -5], neck: [0, -12, 4], head: [0, -8, 4] },
          arm('R', { upper: [0.92, -0.2, 0.35], fore: [1, 0.02, 0.05], blade: [1, 0.04, -0.2], edge: [0.1, 0, -1] }),
          arm('L', { upper: [-0.3, -0.85, -0.45], fore: [0.1, -0.8, -0.5] })), hips: [0.12, -0.09, 0], ease: 'outCubic' },
        { f: 10, pose: pose(lungeLegs, { spine: [0, 30, -12], chest: [0, 22, -6], neck: [0, -24, 4], head: [0, -12, 4] },
          arm('R', { upper: [0.7, -0.35, -0.45], fore: [0.35, -0.12, -0.95], blade: [0.2, -0.15, -1], edge: [-1, 0, -0.1] }),
          arm('L', { upper: [-0.4, -0.8, -0.4], fore: [0, -0.8, -0.6] })), hips: [0.14, -0.1, 0], ease: 'linear' },
        { f: 16, pose: pose(lungeLegs, { spine: [0, 26, -9], chest: [0, 18, -5], neck: [0, -20, 3] },
          arm('R', { upper: [0.6, -0.45, -0.4], fore: [0.4, -0.2, -0.9], blade: [0.3, -0.25, -0.95], edge: [-1, 0, 0] }),
          arm('L', { upper: [-0.3, -0.85, -0.4], fore: [0.1, -0.8, -0.5] })), hips: [0.12, -0.09, 0] },
        { f: 23, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 5, name: 'swing' }],
    },
    light_2: {
      frames: 23, loop: false,
      keys: [
        { f: 0, pose: pose(lungeLegs, { spine: [0, 26, -9], chest: [0, 18, -5], neck: [0, -20, 3] }, arm('R', { upper: [0.6, -0.45, -0.4], fore: [0.4, -0.2, -0.9], blade: [0.3, -0.25, -0.95] }), arm('L', { upper: [-0.3, -0.85, -0.4], fore: [0.1, -0.8, -0.5] })), hips: [0.12, -0.09, 0] },
        { f: 4, pose: pose(lungeLegs, { spine: [0, 34, -6], chest: [0, 26, -3], neck: [0, -28, 2] },
          arm('R', { upper: [0.45, -0.3, -0.85], fore: [-0.1, 0.45, -0.9], blade: [-0.2, 0.4, -1], edge: [1, 0, 0] }),
          arm('L', { upper: [-0.4, -0.8, -0.4], fore: [-0.1, -0.8, -0.55] })), hips: [0.1, -0.1, 0], ease: 'inOut' },
        { f: 6, pose: pose(lungeLegs, { spine: [0, 0, -12], chest: [0, 0, -6], neck: [0, 0, 4] },
          arm('R', { upper: [0.95, -0.15, 0.2], fore: [1, 0.1, 0.1], blade: [1, 0.12, 0.25], edge: [0, 0, 1] }),
          arm('L', { upper: [-0.2, -0.9, -0.4], fore: [0.2, -0.8, -0.5] })), hips: [0.16, -0.1, 0], ease: 'outCubic' },
        { f: 9, pose: pose(lungeLegs, { spine: [0, -28, -10], chest: [0, -20, -5], neck: [0, 24, 3] },
          arm('R', { upper: [0.3, -0.4, 0.9], fore: [0.2, 0.05, 1], blade: [0, 0.05, 1], edge: [1, 0, 0] }),
          arm('L', { upper: [0.3, -0.8, -0.5], fore: [0.8, 0.2, -0.2] })), hips: [0.16, -0.1, 0], ease: 'linear' },
        { f: 15, pose: pose(lungeLegs, { spine: [0, -24, -8], chest: [0, -16, -4], neck: [0, 20, 2] },
          arm('R', { upper: [0.25, -0.5, 0.85], fore: [0.3, 0, 0.95], blade: [0.2, 0.2, 0.95] }),
          arm('L', { upper: [0.3, -0.85, -0.45], fore: [0.85, 0.3, -0.15] })), hips: [0.12, -0.08, 0] },
        { f: 23, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 4, name: 'swing' }],
    },
    light_3: {
      frames: 34, loop: false,
      keys: [
        { f: 0, pose: GUARD, hips: GUARD_HIPS },
        { f: 7, pose: pose({ spine: [0, -6, 10], chest: [0, -4, 8], neck: [0, 4, -8], head: [0, 2, -6] },
          leg('L', { thigh: [0.35, -1, -0.12], shin: [0.05, -1, -0.1], toe: [0.8, -0.6, -0.1] }),
          leg('R', { thigh: [-0.25, -1, 0.14], shin: [-0.35, -1, 0.1], toe: [0.6, -0.8, 0.2] }),
          arm('R', { upper: [-0.05, 1, 0.3], fore: [-0.55, 0.85, 0.1], blade: [-0.85, 0.45, 0], edge: [0, 1, 0] }),
          arm('L', { upper: [0.05, 1, -0.25], fore: [-0.45, 0.85, 0.05] })), hips: [-0.05, 0.03, 0], ease: 'inOut' },
        { f: 9, pose: pose(lungeLegs, { spine: [0, 4, -24], chest: [0, 2, -12], neck: [0, -2, 16], head: [0, 0, 10] },
          arm('R', { upper: [0.95, -0.25, 0.2], fore: [0.75, -0.65, 0.05], blade: [0.7, -0.72, 0], edge: [0.6, -0.4, 0] }),
          arm('L', { upper: [0.95, -0.25, -0.15], fore: [0.8, -0.6, 0.1] })), hips: [0.2, -0.2, 0], ease: 'outExpo' },
        { f: 14, pose: pose(lungeLegs, { spine: [0, 4, -28], chest: [0, 2, -14], neck: [0, -2, 18], head: [0, 0, 10] },
          arm('R', { upper: [0.85, -0.5, 0.2], fore: [0.6, -0.8, 0.05], blade: [0.55, -0.85, 0], edge: [0.6, -0.4, 0] }),
          arm('L', { upper: [0.85, -0.5, -0.15], fore: [0.65, -0.75, 0.1] })), hips: [0.22, -0.24, 0] },
        { f: 24, pose: pose(lungeLegs, { spine: [0, 0, -20], chest: [0, 0, -10], neck: [0, 0, 12] },
          arm('R', { upper: [0.7, -0.7, 0.3], fore: [0.8, -0.3, 0.1], blade: [0.7, 0.3, 0] }),
          arm('L', { upper: [0.4, -0.85, -0.35], fore: [0.8, 0, -0.1] })), hips: [0.14, -0.14, 0] },
        { f: 34, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 7, name: 'swing' }, { f: 9, name: 'impact' }],
    },
    heavy: {
      frames: 42, loop: false,
      keys: [
        { f: 0, pose: GUARD, hips: GUARD_HIPS },
        { f: 12, pose: pose(guardLegs, { spine: [0, -40, 4], chest: [0, -28, 4], neck: [0, 36, -2], head: [0, 20, 0] },
          arm('R', { upper: [-0.55, 0.2, 0.8], fore: [-0.7, 0.55, 0.45], blade: [-0.7, 0.55, 0.4], edge: [0.3, 0, 1] }),
          arm('L', { upper: [-0.3, 0.1, 0.9], fore: [-0.6, 0.6, 0.5] })), hips: [-0.08, -0.1, 0], ease: 'inOut' },
        { f: 15, pose: pose(lungeLegs, { spine: [0, 20, -12], chest: [0, 18, -6], neck: [0, -16, 4] },
          arm('R', { upper: [1, -0.1, 0.1], fore: [1, 0, -0.1], blade: [1, 0.05, -0.3], edge: [0, 0, -1] }),
          arm('L', { upper: [0.95, -0.1, -0.2], fore: [1, 0, -0.2] })), hips: [0.2, -0.12, 0], ease: 'outExpo' },
        { f: 19, pose: pose(lungeLegs, { spine: [0, 42, -14], chest: [0, 30, -8], neck: [0, -34, 4] },
          arm('R', { upper: [0.45, -0.3, -0.85], fore: [0.1, -0.15, -1], blade: [-0.2, -0.15, -1], edge: [-1, 0, 0] }),
          arm('L', { upper: [0.4, -0.3, -0.9], fore: [0.05, -0.1, -1] })), hips: [0.24, -0.14, 0], ease: 'linear' },
        { f: 30, pose: pose(lungeLegs, { spine: [0, 38, -10], chest: [0, 26, -6], neck: [0, -30, 3] },
          arm('R', { upper: [0.4, -0.45, -0.8], fore: [0.2, -0.3, -0.95], blade: [0, -0.3, -1] }),
          arm('L', { upper: [0.35, -0.5, -0.8], fore: [0.1, -0.3, -0.95] })), hips: [0.2, -0.12, 0] },
        { f: 42, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 12, name: 'swing' }],
    },
    run_attack: {
      frames: 29, loop: false,
      keys: [
        { f: 0, pose: pose({ spine: [0, -10, -18], chest: [0, -6, -8] }, lungeLegs,
          arm('R', { upper: [-0.1, -0.6, 0.8], fore: [0.3, 0.1, 0.95], blade: [0.4, 0.2, 0.9] }), arm('L', { upper: [0.6, -0.4, -0.6], fore: [0.9, 0.2, -0.2] })), hips: [0.1, -0.12, 0] },
        { f: 5, pose: pose({ spine: [0, 10, -24], chest: [0, 8, -10], neck: [0, -8, 14] }, lungeLegs,
          arm('R', { upper: [1, -0.05, 0.25], fore: [1, 0.05, 0.05], blade: [1, 0.02, 0], edge: [0, -1, 0] }),
          arm('L', { upper: [-0.4, -0.7, -0.6], fore: [-0.1, -0.8, -0.6] })), hips: [0.24, -0.16, 0], ease: 'outCubic' },
        { f: 12, pose: pose({ spine: [0, 12, -22], chest: [0, 8, -10], neck: [0, -8, 12] }, lungeLegs,
          arm('R', { upper: [0.95, -0.1, 0.25], fore: [1, 0, 0], blade: [1, 0, 0] }),
          arm('L', { upper: [-0.4, -0.7, -0.6], fore: [-0.1, -0.8, -0.6] })), hips: [0.22, -0.15, 0] },
        { f: 29, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 3, name: 'swing' }],
    },
    jump_attack: {
      frames: 24, loop: false,
      keys: [
        { f: 0, pose: pose({ spine: [0, -4, 4], chest: [0, 0, 2] },
          leg('L', { thigh: [0.8, -0.6, -0.12], shin: [-0.3, -1, -0.1], toe: [0.6, -0.8, 0] }),
          leg('R', { thigh: [0.5, -0.9, 0.12], shin: [-0.6, -0.8, 0.1], toe: [0.5, -0.8, 0] }),
          arm('R', { upper: [0.1, 1, 0.3], fore: [-0.3, 0.95, 0.1], blade: [-0.3, 0.95, 0] }),
          arm('L', { upper: [0.1, 1, -0.3], fore: [-0.3, 0.95, -0.1] })) },
        { f: 5, pose: pose({ spine: [0, 0, -22], chest: [0, 0, -12], neck: [0, 0, 18] },
          leg('L', { thigh: [0.9, -0.4, -0.12], shin: [0.1, -1, -0.1], toe: [0.8, -0.6, 0] }),
          leg('R', { thigh: [0.4, -0.95, 0.12], shin: [-0.5, -0.85, 0.1], toe: [0.5, -0.8, 0] }),
          arm('R', { upper: [0.7, -0.7, 0.25], fore: [0.45, -0.9, 0.05], blade: [0.35, -1, 0], edge: [1, 0, 0] }),
          arm('L', { upper: [0.7, -0.7, -0.2], fore: [0.45, -0.9, 0.05] })), ease: 'outCubic' },
        { f: 24, pose: pose({ spine: [0, 0, -22], chest: [0, 0, -12], neck: [0, 0, 18] },
          leg('L', { thigh: [0.9, -0.4, -0.12], shin: [0.1, -1, -0.1], toe: [0.8, -0.6, 0] }),
          leg('R', { thigh: [0.4, -0.95, 0.12], shin: [-0.5, -0.85, 0.1], toe: [0.5, -0.8, 0] }),
          arm('R', { upper: [0.7, -0.7, 0.25], fore: [0.45, -0.9, 0.05], blade: [0.35, -1, 0], edge: [1, 0, 0] }),
          arm('L', { upper: [0.7, -0.7, -0.2], fore: [0.45, -0.9, 0.05] })) },
      ],
      events: [{ f: 3, name: 'swing' }],
    },
    dodge_roll: {
      frames: 24, loop: false,
      keys: [
        { f: 0, pose: pose(GUARD, { hips: [0, 0, -10] }), hips: [0, -0.1, 0] },
        { f: 5, pose: pose({ hips: [0, 0, -80], spine: [0, 0, -30], chest: [0, 0, -20], neck: [0, 0, -25] },
          leg('L', { thigh: [0.95, -0.2, -0.12], shin: [-0.6, -0.8, -0.1] }), leg('R', { thigh: [0.9, -0.3, 0.12], shin: [-0.6, -0.8, 0.1] }),
          arm('R', { upper: [0.6, -0.6, 0.4], fore: [0.3, 0.6, 0.3], blade: [0.2, 0.9, 0.3] }), arm('L', { upper: [0.6, -0.6, -0.4], fore: [0.3, 0.6, -0.3] })), hips: [0.1, -0.5, 0] },
        { f: 11, pose: pose({ hips: [0, 0, -190], spine: [0, 0, -30], chest: [0, 0, -20], neck: [0, 0, -25] },
          leg('L', { thigh: [0.95, -0.2, -0.12], shin: [-0.7, -0.7, -0.1] }), leg('R', { thigh: [0.9, -0.3, 0.12], shin: [-0.7, -0.7, 0.1] }),
          arm('R', { upper: [0.6, -0.6, 0.4], fore: [0.3, 0.6, 0.3], blade: [0.2, 0.9, 0.3] }), arm('L', { upper: [0.6, -0.6, -0.4], fore: [0.3, 0.6, -0.3] })), hips: [0.15, -0.55, 0] },
        { f: 17, pose: pose({ hips: [0, 0, -300], spine: [0, 0, -24], chest: [0, 0, -14], neck: [0, 0, -10] },
          leg('L', { thigh: [0.8, -0.6, -0.12], shin: [-0.6, -0.8, -0.1] }), leg('R', { thigh: [0.6, -0.8, 0.12], shin: [-0.7, -0.7, 0.1] }),
          arm('R', { upper: [0.5, -0.8, 0.4], fore: [0.8, 0.3, 0.2], blade: [0.5, 0.8, 0] }), arm('L', { upper: [0.5, -0.8, -0.4], fore: [0.8, 0.3, -0.2] })), hips: [0.1, -0.35, 0] },
        { f: 24, pose: pose(GUARD, { hips: [0, 0, -360] }), hips: GUARD_HIPS, ease: 'out' },
      ],
    },
    hit_high: {
      frames: 22, loop: false,
      keys: [
        { f: 0, pose: GUARD, hips: GUARD_HIPS },
        { f: 3, pose: pose(guardLegs, { spine: [4, -4, 14], chest: [2, 0, 10], neck: [0, 0, 16], head: [6, 0, 14] },
          arm('R', { upper: [0.5, -0.6, 0.65], fore: [0.8, 0.4, 0.4], blade: [0.3, 0.9, 0.3] }),
          arm('L', { upper: [0.45, -0.5, -0.75], fore: [0.8, 0.3, -0.5] })), hips: [-0.08, -0.05, 0], ease: 'outExpo' },
        { f: 9, pose: pose(guardLegs, { spine: [2, -6, 8], chest: [1, -4, 6], neck: [0, 4, 8], head: [3, 4, 6] }, guardArms), hips: [-0.06, -0.05, 0] },
        { f: 22, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
    },
    knockdown: {
      frames: 44, loop: false,
      keys: [
        { f: 0, pose: pose(guardLegs, { spine: [0, 0, 18], chest: [0, 0, 12], neck: [0, 0, 18], head: [0, 0, 10] }, arm('R', { upper: [0.7, -0.2, 0.7], fore: [0.8, 0.5, 0.3], blade: [0.3, 1, 0] }), arm('L', { upper: [0.7, -0.2, -0.7], fore: [0.8, 0.5, -0.3] })), hips: [-0.05, -0.05, 0] },
        { f: 10, pose: pose({ hips: [0, 0, 40], spine: [0, 0, 10], chest: [0, 0, 6], neck: [0, 0, -10] },
          leg('L', { thigh: [0.6, -1, -0.15], shin: [0.2, -1, -0.1] }), leg('R', { thigh: [0.4, -1, 0.15], shin: [0, -1, 0.1] }),
          arm('R', { upper: [0.6, 0.3, 0.75], fore: [0.3, 0.8, 0.5], blade: [0, 1, 0.3] }), arm('L', { upper: [0.6, 0.3, -0.75], fore: [0.3, 0.8, -0.5] })), hips: [-0.05, -0.15, 0] },
        { f: 22, pose: pose({ hips: [0, 0, 78], spine: [0, 0, 6], chest: [0, 0, 2], neck: [0, 0, -16] },
          leg('L', { thigh: [0.6, -1, -0.15], shin: [0.3, -1, -0.1] }), leg('R', { thigh: [0.5, -1, 0.15], shin: [0.2, -1, 0.1] }),
          arm('R', { upper: [0.3, 0.1, 0.95], fore: [0, 0.4, 0.9], blade: [-0.2, 0.3, 1] }), arm('L', { upper: [0.3, 0.1, -0.95], fore: [0, 0.4, -0.9] })), hips: [-0.08, -0.55, 0] },
        { f: 30, pose: pose(LYING, { hips: [0, 0, 92] }, leg('L', { thigh: [0.55, -1, -0.18], shin: [0.1, -1, -0.12] }), leg('R', { thigh: [0.45, -1, 0.2], shin: [0.15, -1, 0.16] })), hips: [-0.1, -0.84, 0], ease: 'in' },
        { f: 36, pose: pose(LYING, { hips: [0, 0, 86] }), hips: [-0.1, -0.8, 0] },
        { f: 44, pose: LYING, hips: LYING_HIPS },
      ],
      events: [{ f: 30, name: 'bodyfall' }],
    },
    down_loop: {
      duration: 2.2, loop: true,
      keys: [
        { t: 0, pose: LYING, hips: LYING_HIPS },
        { t: 1.1, pose: pose(LYING, { chest: [0, 0, -2], neck: [0, 0, -14] }), hips: [-0.1, -0.835, 0] },
      ],
    },
    getup: {
      frames: 32, loop: false,
      keys: [
        { f: 0, pose: LYING, hips: LYING_HIPS },
        { f: 10, pose: pose({ hips: [0, 0, 55], spine: [0, 0, -28], chest: [0, 0, -18], neck: [0, 0, -10] },
          leg('L', { thigh: [0.95, -0.35, -0.2], shin: [-0.3, -1, -0.12], toe: [1, 0, 0] }), leg('R', { thigh: [0.6, -0.8, 0.2], shin: [-0.2, -1, 0.15], toe: [1, 0, 0] }),
          arm('R', { upper: [-0.5, -0.85, 0.3], fore: [-0.2, -1, 0.1], blade: [0.3, 0.2, 1] }), arm('L', { upper: [-0.5, -0.85, -0.3], fore: [-0.2, -1, -0.1] })), hips: [-0.06, -0.62, 0] },
        { f: 20, pose: pose({ hips: [0, 0, 0], spine: [0, -6, -26], chest: [0, -4, -12], neck: [0, 6, 18] },
          leg('L', { thigh: [0.87, -0.5, -0.18], shin: [-0.42, -0.9, -0.12], toe: [1, -0.15, 0] }), leg('R', { thigh: [0.5, -0.87, 0.2], shin: [-0.6, -0.8, 0.14], toe: [1, -0.3, 0] }),
          arm('R', { upper: [0.4, -0.85, 0.4], fore: [0.8, 0.1, 0.2], blade: [0.5, 0.8, 0] }), arm('L', { upper: [0.5, -0.8, -0.35], fore: [0.8, 0.1, -0.2] })), hips: [0, -0.26, 0] },
        { f: 32, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
    },
    death: {
      frames: 60, loop: false,
      keys: [
        { f: 0, pose: pose(guardLegs, { spine: [0, 0, 20], chest: [0, 0, 14], neck: [0, 0, 20], head: [0, 0, 12] }, arm('R', { upper: [0.7, -0.2, 0.7], fore: [0.8, 0.5, 0.3], blade: [0.3, 1, 0] }), arm('L', { upper: [0.7, -0.2, -0.7], fore: [0.8, 0.5, -0.3] })), hips: [-0.05, -0.05, 0] },
        { f: 16, pose: pose({ hips: [0, 0, 45], spine: [0, 0, 12], chest: [0, 0, 8], neck: [0, 0, -8] },
          leg('L', { thigh: [0.6, -1, -0.15], shin: [0.2, -1, -0.1] }), leg('R', { thigh: [0.4, -1, 0.15], shin: [0, -1, 0.1] }),
          arm('R', { upper: [0.6, 0.3, 0.75], fore: [0.3, 0.8, 0.5], blade: [0, 1, 0.3] }), arm('L', { upper: [0.6, 0.3, -0.75], fore: [0.3, 0.8, -0.5] })), hips: [-0.05, -0.2, 0] },
        { f: 34, pose: pose(LYING, { hips: [0, 0, 92] }), hips: [-0.1, -0.84, 0], ease: 'in' },
        { f: 42, pose: pose(LYING, { hips: [0, 0, 86] }), hips: [-0.1, -0.8, 0] },
        { f: 60, pose: pose(LYING, { neck: [0, 20, -4], head: [0, 20, 0] }), hips: LYING_HIPS },
      ],
      events: [{ f: 34, name: 'bodyfall' }],
    },
    magic_cast: {
      frames: 50, loop: false,
      keys: [
        { f: 0, pose: GUARD, hips: GUARD_HIPS },
        { f: 12, pose: pose(guardLegs, { spine: [0, 0, -18], chest: [0, 0, -10], neck: [0, 0, 14] },
          arm('R', { upper: [0.6, -0.8, 0.3], fore: [0.4, -0.5, -0.4], blade: [0.2, 0.9, 0] }), arm('L', { upper: [0.6, -0.8, -0.3], fore: [0.4, -0.5, 0.4] })), hips: [0, -0.18, 0] },
        { f: 22, pose: pose({ spine: [0, 0, 12], chest: [0, 0, 8], neck: [0, 0, 14], head: [0, 0, 10] },
          leg('L', { thigh: [0.1, -1, -0.25], shin: [0, -1, -0.2] }), leg('R', { thigh: [-0.05, -1, 0.25], shin: [0, -1, 0.2] }),
          arm('R', { upper: [0.2, 1, 0.45], fore: [0.1, 1, 0.3], blade: [0, 1, 0] }), arm('L', { upper: [0.2, 1, -0.45], fore: [0.1, 1, -0.3] })), hips: [0, 0.02, 0], ease: 'outCubic' },
        { f: 40, pose: pose({ spine: [0, 0, 10], chest: [0, 0, 6], neck: [0, 0, 12], head: [0, 0, 8] },
          leg('L', { thigh: [0.1, -1, -0.25], shin: [0, -1, -0.2] }), leg('R', { thigh: [-0.05, -1, 0.25], shin: [0, -1, 0.2] }),
          arm('R', { upper: [0.25, 1, 0.5], fore: [0.15, 1, 0.35], blade: [0, 1, 0] }), arm('L', { upper: [0.25, 1, -0.5], fore: [0.15, 1, -0.35] })), hips: [0, 0.02, 0] },
        { f: 50, pose: GUARD, hips: GUARD_HIPS, ease: 'inOut' },
      ],
      events: [{ f: 22, name: 'castPeak' }],
    },
    victory: {
      duration: 1.6, loop: true,
      keys: [
        { t: 0, pose: pose({ spine: [0, -12, 6], chest: [0, -8, 4], neck: [0, 10, 8], head: [0, 6, 10] },
          leg('L', { thigh: [0.2, -1, -0.25], shin: [0.05, -1, -0.2] }), leg('R', { thigh: [-0.1, -1, 0.25], shin: [-0.1, -1, 0.2] }),
          arm('R', { upper: [0.2, 1, 0.35], fore: [0.1, 1, 0.1], blade: [0.1, 1, 0], edge: [1, 0, 0] }), arm('L', { upper: [0.1, -0.9, -0.45], fore: [0.5, -0.2, 0.5] })) },
        { t: 0.8, pose: pose({ spine: [0, -12, 8], chest: [0, -8, 5], neck: [0, 10, 10], head: [0, 6, 12] },
          leg('L', { thigh: [0.2, -1, -0.25], shin: [0.05, -1, -0.2] }), leg('R', { thigh: [-0.1, -1, 0.25], shin: [-0.1, -1, 0.2] }),
          arm('R', { upper: [0.25, 1, 0.3], fore: [0.12, 1, 0.08], blade: [0.12, 1, 0], edge: [1, 0, 0] }), arm('L', { upper: [0.1, -0.9, -0.45], fore: [0.5, -0.2, 0.5] })), hips: [0, 0.01, 0] },
      ],
    },
  },
};

