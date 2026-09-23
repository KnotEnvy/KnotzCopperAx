// Clip baker: code-authored ClipDef → THREE.AnimationClip for one rig (via RigInfo), sampled densely so the
// authored interpolation (Catmull-Rom by default, or per-key easing) survives three's linear slerp playback.
//
// ClipDef:
//   { duration: seconds | frames: n (60 Hz ticks),  loop: bool,
//     keys: [ { t: s | f: frame, pose: { bone: [x,y,z] deg }, hips: [x,y,z] m, ease?: 'linear'|'in'|'out'|'inOut'|'outBack'|'outExpo'|'inExpo'|'outCubic'|'inCubic'|'step' } ],
//     tracks?: { bone: [ [t, x, y, z, ease?], ... ] },   // optional per-bone channels (t in seconds)
//     hipsTrack?: [ [t, x, y, z, ease?], ... ],
//     events?: [ { t | f | n (normalized), name, ...data } ],
//     mirror?: 'otherClipName' (pose L↔R mirrored from another clip in the same set),
//     bakeFps?: 30 }
// A bone appears only in the keys that mention it; its channel interpolates between those keys.
import * as THREE from 'three';
import { EASE } from '../core/math.js';
import { mirrorPose } from './retarget.js';

const TICK = 1 / 60;
export const clipDuration = (def) => (def.frames !== undefined ? def.frames * TICK : def.duration ?? 1);
const keyTime = (k) => (k.f !== undefined ? k.f * TICK : k.t ?? 0);

/** Resolve a `mirror` def against its source. */
export function resolveMirror(def, getDef) {
  if (!def.mirror) return def;
  const src = getDef(def.mirror);
  if (!src) return def;
  const out = { ...src, ...def, mirror: undefined };
  out.keys = (src.keys || []).map((k) => ({ ...k, pose: k.pose ? mirrorPose(k.pose) : undefined, hips: k.hips ? [k.hips[0], k.hips[1], -k.hips[2]] : undefined }));
  if (src.tracks) {
    out.tracks = {};
    for (const b in src.tracks) {
      const m = b.endsWith('_L') ? b.slice(0, -2) + '_R' : b.endsWith('_R') ? b.slice(0, -2) + '_L' : b;
      out.tracks[m] = src.tracks[b].map(([t, x, y, z, e]) => [t, -x, -y, z, e]);
    }
  }
  if (src.hipsTrack) out.hipsTrack = src.hipsTrack.map(([t, x, y, z, e]) => [t, x, y, -z, e]);
  if (def.events) out.events = def.events;
  return out;
}

/** Build channels: Map name → sorted [{ t, v:[x,y,z], ease }] ('@hips' = translation). */
export function channelsOf(def) {
  const ch = new Map();
  const push = (name, t, v, ease) => { if (!ch.has(name)) ch.set(name, []); ch.get(name).push({ t, v: v.slice(0, 3), ease }); };
  for (const k of def.keys || []) {
    const t = keyTime(k);
    if (k.pose) for (const b in k.pose) push(b, t, k.pose[b], k.ease);
    if (k.hips) push('@hips', t, k.hips, k.ease);
  }
  if (def.tracks) for (const b in def.tracks) for (const [t, x, y, z, e] of def.tracks[b]) push(b, t, [x, y, z], e);
  if (def.hipsTrack) for (const [t, x, y, z, e] of def.hipsTrack) push('@hips', t, [x, y, z], e);
  for (const list of ch.values()) list.sort((a, b) => a.t - b.t);
  return ch;
}

/** Evaluate a channel at time t (seconds). Catmull-Rom (non-uniform Hermite) unless the arriving key names an ease. */
export function evalChannel(list, t, duration, loop, out = [0, 0, 0]) {
  const n = list.length;
  const set = (v) => { out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; return out; };
  if (n === 1) return set(list[0].v);
  let L = list;
  if (loop) {
    t = ((t % duration) + duration) % duration;
    const a = list[n - 1], b = list[n - 2 >= 0 ? n - 2 : 0], c = list[0], d = list[1 % n];
    L = [{ t: b.t - duration, v: b.v, ease: b.ease }, { t: a.t - duration, v: a.v, ease: a.ease }, ...list,
      { t: c.t + duration, v: c.v, ease: c.ease }, { t: d.t + duration, v: d.v, ease: d.ease }];
  } else {
    if (t <= list[0].t) return set(list[0].v);
    if (t >= list[n - 1].t) return set(list[n - 1].v);
  }
  let i = 0;
  while (i < L.length - 2 && L[i + 1].t <= t) i++;
  const k0 = L[i], k1 = L[i + 1];
  const span = Math.max(1e-6, k1.t - k0.t);
  const u = Math.min(1, Math.max(0, (t - k0.t) / span));
  if (k1.ease && EASE[k1.ease]) {
    const e = EASE[k1.ease](u);
    for (let c = 0; c < 3; c++) out[c] = k0.v[c] + (k1.v[c] - k0.v[c]) * e;
    return out;
  }
  const tan = (j, c) => (j > 0 && j < L.length - 1 ? (L[j + 1].v[c] - L[j - 1].v[c]) / Math.max(1e-6, L[j + 1].t - L[j - 1].t) : 0);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (let c = 0; c < 3; c++) out[c] = h00 * k0.v[c] + h10 * span * tan(i, c) + h01 * k1.v[c] + h11 * span * tan(i + 1, c);
  return out;
}

/**
 * Bake a ClipDef for a rig.
 * @param {string} name
 * @param {object} def   ClipDef (mirror already resolved)
 * @param {import('./retarget.js').RigInfo} rig
 */
export function bakeClip(name, def, rig) {
  const duration = clipDuration(def);
  const loop = !!def.loop;
  const fps = def.bakeFps || 30;
  const ch = channelsOf(def);
  const times = new Set();
  const steps = Math.max(1, Math.round(duration * fps));
  for (let i = 0; i <= steps; i++) times.add(+((i / steps) * duration).toFixed(5));
  for (const list of ch.values()) for (const k of list) if (k.t >= 0 && k.t <= duration) times.add(+k.t.toFixed(5));
  const T = [...times].sort((a, b) => a - b);
  const tracks = [];
  const v = [0, 0, 0];
  const q = new THREE.Quaternion(), p = new THREE.Vector3();
  for (const [bone, list] of ch) {
    if (bone === '@hips') {
      if (!rig.has('hips')) continue;
      const vals = new Float32Array(T.length * 3);
      T.forEach((t, i) => { evalChannel(list, t, duration, loop, v); rig.localPos('hips', v[0], v[1], v[2], p); vals[i * 3] = p.x; vals[i * 3 + 1] = p.y; vals[i * 3 + 2] = p.z; });
      tracks.push(new THREE.VectorKeyframeTrack(`${rig.bones.get('hips').node.name}.position`, T, vals));
      continue;
    }
    if (!rig.has(bone)) continue;
    const vals = new Float32Array(T.length * 4);
    let prevQ = null;
    T.forEach((t, i) => {
      evalChannel(list, t, duration, loop, v);
      rig.localQuat(bone, v[0], v[1], v[2], q);
      if (prevQ && prevQ.dot(q) < 0) { q.x = -q.x; q.y = -q.y; q.z = -q.z; q.w = -q.w; } // hemisphere continuity
      vals[i * 4] = q.x; vals[i * 4 + 1] = q.y; vals[i * 4 + 2] = q.z; vals[i * 4 + 3] = q.w;
      prevQ = (prevQ || new THREE.Quaternion()).copy(q);
    });
    tracks.push(new THREE.QuaternionKeyframeTrack(`${rig.bones.get(bone).node.name}.quaternion`, T, vals));
  }
  const clip = new THREE.AnimationClip(name, duration, tracks);
  clip.userData = { loop, events: normalizeEvents(def.events, duration) };
  return clip;
}

export function normalizeEvents(events = [], duration) {
  return (events || []).map((e) => {
    const t = e.n !== undefined ? e.n * duration : e.f !== undefined ? e.f * TICK : e.t ?? 0;
    return { ...e, t };
  }).sort((a, b) => a.t - b.t);
}
