// Weapon ribbon trails / smears (vfx.trails). All trails share ONE dynamic mesh (one draw call).
//
//   trails.start(actor, { hand: 'R'|'L'|'both', seconds, style, color: [hot, tint], alpha, persist, base, tip })
//   trails.stop(actor)                    stop emitting (ribbon fades out over `persist`)
//   trails.swingDir(actor) → Vector3|null last weapon-tip velocity direction (world), for sparks along the swing
//   trails.auto = true                    auto-drive from move hit windows (EV.ATTACK_START arms the actor; the ribbon
//                                         emits from `pre` ticks before each hit window to `post` ticks after it)
// MoveDef/hit-window overrides (read-only, optional): `def.trail = false | { hand, style, color, pre, post }`.
// Samples age on the actor's clock: during hitstop the ribbon freezes with the pose. Opacity follows tip speed
// (slow windups don't smear), fades head→tail, soft edges across, hot white at the leading edge.
import * as THREE from 'three';
import { EV } from '../core/EventBus.js';
import { FOG_ADDITIVE } from './glsl.js';

const MAX_TRAILS = 12, MAX_RAW = 14, SUB = 3, MAX_PTS = (MAX_RAW - 1) * SUB + 1;

/** Per weapon kind: blade span along the weapon's long axis (0 = grip, 1 = tip), persistence, opacity. */
export const TRAIL_STYLES = {
  greatsword: { base: 0.3, tip: 1.03, persist: 0.2, alpha: 0.9, width: 1, minSpeed: 3.5, fullSpeed: 10 },
  sabre: { base: 0.5, tip: 1.02, persist: 0.13, alpha: 0.75, width: 1, minSpeed: 4, fullSpeed: 11 },
  copperax: { base: 0.6, tip: 1.06, persist: 0.2, alpha: 0.95, width: 1, minSpeed: 3.5, fullSpeed: 10 },
  club: { base: 0.45, tip: 1.0, persist: 0.1, alpha: 0.4, minSpeed: 4, fullSpeed: 10 },
  default: { base: 0.4, tip: 1.0, persist: 0.1, alpha: 0.5, minSpeed: 4, fullSpeed: 10 },
};

const VERT = /* glsl */`
attribute vec4 color;
attribute vec2 tuv;
varying vec4 vColor;
varying vec2 vT;
#include <fog_pars_vertex>
void main() {
  vColor = color; vT = tuv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
varying vec4 vColor;
varying vec2 vT;   // x: 0 head → 1 tail, y: 0 base → 1 tip
#include <fog_pars_fragment>
void main() {
  float v = vT.y, u = vT.x;
  // Smear profile across the blade: transparent toward the grip, a luminous band near the edge, a thin hot
  // leading line right at the tip edge; along the ribbon it falls off fast behind the head.
  float edge = smoothstep(0.0, 0.6, v) * (1.0 - smoothstep(0.95, 1.0, v));
  float body = pow(smoothstep(0.05, 0.95, v), 1.8);
  float a = vColor.a * edge * body * (1.0 - u * 0.5);
  if (a < 0.003) discard;
  float hot = smoothstep(0.84, 0.97, v) * (1.0 - smoothstep(0.0, 0.35, u));
  float mx = max(vColor.r, max(vColor.g, vColor.b));
  vec3 col = mix(vColor.rgb, vec3(mx * 1.15), hot * 0.7);
  gl_FragColor = vec4(col * a, a * 0.12);
  ${FOG_ADDITIVE}
}`;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _inv = new THREE.Matrix4(), _box = new THREE.Box3(), _m = new THREE.Matrix4();
const _c = new THREE.Color();

function catmull(p0, p1, p2, p3, t, out) {
  const t2 = t * t, t3 = t2 * t;
  out.set(0, 0, 0)
    .addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t)
    .addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1)
    .addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t)
    .addScaledVector(p3, 0.5 * t3 - 0.5 * t2);
  return out;
}

export class TrailSystem {
  constructor(vfx) {
    this.vfx = vfx;
    this.game = vfx.game;
    this.auto = true;
    this.trails = [];          // { actor, hand, ref, tipL, baseL, samples[], style, col0, col1, until, auto, lastTip, vel }
    this.armed = new Map();    // actor → { hand, style, color, pre, post }
    const V = MAX_TRAILS * MAX_PTS * 2;
    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(V * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(new Float32Array(V * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aUv = new THREE.BufferAttribute(new Float32Array(V * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.aPos); geo.setAttribute('color', this.aCol); geo.setAttribute('tuv', this.aUv);
    const idx = new Uint16Array(MAX_TRAILS * (MAX_PTS - 1) * 6);
    geo.setIndex(new THREE.BufferAttribute(idx, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    this.geo = geo;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fog: true,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 18;
    this.mesh.name = 'vfx_trails';
    this._pts = Array.from({ length: MAX_PTS }, () => ({ b: new THREE.Vector3(), t: new THREE.Vector3(), age: 0, sp: 0 }));
    const sc = vfx.scope;
    sc.on(EV.ATTACK_START, (e) => { if (this.auto && e.actor) this.arm(e.actor, e.move); });
    sc.on(EV.DESPAWN, (e) => { if (e.actor) this.forget(e.actor); });
  }

  /** Style for an actor: weapon kind table + element tint (heroes) or a dim neutral (enemies). */
  styleFor(actor, over = {}) {
    const def = actor.def || {};
    const kind = over.style || def.trailStyle || def.weapon || 'default';
    const st = { ...(TRAIL_STYLES[kind] || TRAIL_STYLES.default), ...(def.trail || {}), ...over };
    const pal = this.vfx.palette(actor);
    st.col0 = st.color ? st.color[0] : pal.trail[0];
    st.col1 = st.color ? st.color[1] : pal.trail[1];
    if (actor.kind !== 'hero' && !over.alpha && !(def.trail && def.trail.alpha)) st.alpha = Math.min(st.alpha, 0.42);
    return st;
  }

  arm(actor, move) {
    const tr = move && move.trail;
    if (tr === false || !actor.model) return;
    this.armed.set(actor, { ...(typeof tr === 'object' ? tr : {}), move });
  }

  forget(actor) { this.armed.delete(actor); for (const t of this.trails) if (t.actor === actor) t.dead = true; }

  /** Manual API (animator/combat/magic): emit a ribbon for `seconds`. */
  start(actor, o = {}) {
    for (const t of this._trailsFor(actor, o.hand || this._defaultHand(actor), o)) t.until = Math.max(t.until, this._now() + (o.seconds ?? 0.2));
  }

  stop(actor) { for (const t of this.trails) if (t.actor === actor) { t.until = 0; t.autoOn = false; } }

  swingDir(actor) {
    let best = null, bs = 0;
    for (const t of this.trails) if (t.actor === actor && t.speed > bs && this._now() - t.velAt < 0.1) { bs = t.speed; best = t.vel; }
    return best && bs > 2 ? best : null;
  }

  /** World position of the weapon tip (hand 'R'|'L'), or null if the actor has no weapon. */
  tipOf(actor, hand = 'R') {
    const t = this._trailsFor(actor, hand)[0];
    if (!t) return null;
    t.ref.updateWorldMatrix(true, false);
    return t.tipL.clone().applyMatrix4(t.ref.matrixWorld);
  }

  _now() { return this.game.time; }

  _defaultHand(actor) { return actor.model && actor.model.weaponL ? 'both' : 'R'; }

  _trailsFor(actor, hand, o = {}) {
    const hands = hand === 'both' ? ['R', 'L'] : [hand];
    const out = [];
    for (const h of hands) {
      let t = this.trails.find((x) => x.actor === actor && x.hand === h && !x.dead);
      if (!t) t = this._create(actor, h, o);
      if (t) out.push(t);
    }
    return out;
  }

  _create(actor, hand, o) {
    const model = actor.model;
    if (!model) return null;
    let src = hand === 'L' ? model.weaponL : model.weapon;
    if (!src && hand === 'R' && model.root) src = model.root.getObjectByName('weapon');
    if (!src) return null;
    const sock = model.sockets && model.sockets[hand];
    const ref = sock && isAncestor(sock, src) ? sock : src;
    // Measure the blade in ref-local space: longest extent from the grip = blade axis.
    ref.updateWorldMatrix(true, true);
    _inv.copy(ref.matrixWorld).invert();
    const bb = new THREE.Box3();
    src.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _box.copy(m.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(_inv, m.matrixWorld));
      bb.union(_box);
    });
    if (bb.isEmpty()) return null;
    const ext = [[bb.max.x, 0], [-bb.min.x, 0], [bb.max.y, 1], [-bb.min.y, 1], [bb.max.z, 2], [-bb.min.z, 2]];
    let bi = 0; for (let i = 1; i < 6; i++) if (ext[i][0] > ext[bi][0]) bi = i;
    const len = ext[bi][0], axis = new THREE.Vector3(); axis.setComponent(ext[bi][1], bi % 2 === 0 ? 1 : -1);
    if (len < 0.2) return null;
    const style = this.styleFor(actor, o);
    const t = {
      actor, hand, ref, style, len, axis,
      tipL: axis.clone().multiplyScalar(len * style.tip), baseL: axis.clone().multiplyScalar(len * style.base),
      samples: [], until: 0, autoOn: false, dead: false, last: null, vel: new THREE.Vector3(), speed: 0, velAt: -1,
    };
    this.trails.push(t);
    return t;
  }

  _autoEmitting(actor, arm) {
    const run = actor.attack;
    if (!run || run.done || !arm || (arm.move && run.def !== arm.move)) return false;
    const pre = arm.pre ?? 3, post = arm.post ?? 2;
    for (const w of run.wins) if (run.frame >= w.from - pre && run.frame < w.to + post) return true;
    return false;
  }

  update(dt) {
    const now = this._now();
    // Auto-drive from armed moves.
    for (const [actor, arm] of this.armed) {
      const on = !actor.removed && this._autoEmitting(actor, arm);
      if (on) for (const t of this._trailsFor(actor, arm.hand || this._defaultHand(actor), arm)) t.autoOn = true;
      else {
        for (const t of this.trails) if (t.actor === actor) t.autoOn = false;
        const run = actor.attack;
        if (actor.removed || !run || run.done || (arm.move && run.def !== arm.move)) this.armed.delete(actor);
      }
    }
    const pos = this.aPos.array, col = this.aCol.array, uv = this.aUv.array, idx = this.geo.index.array;
    let v = 0, ii = 0;
    for (let k = 0; k < this.trails.length; k++) {
      const t = this.trails[k];
      const a = t.actor;
      if (a.removed) t.dead = true;
      const frozen = a.hitstop > 0;
      const adt = frozen ? 0 : dt;
      const emitting = !t.dead && (t.autoOn || t.until > now);
      for (const s of t.samples) s.age += adt;
      if (emitting && !frozen && adt > 0) {
        t.ref.updateWorldMatrix(true, false);
        const tip = t.tipL.clone().applyMatrix4(t.ref.matrixWorld), base = t.baseL.clone().applyMatrix4(t.ref.matrixWorld);
        let sp = 0;
        if (t.last) { _a.subVectors(tip, t.last); sp = _a.length() / Math.max(1e-4, adt); if (sp > 0.01) { t.vel.copy(_a).normalize(); t.speed = sp; t.velAt = now; } }
        t.last = tip.clone();
        t.samples.unshift({ b: base, t: tip, age: 0, sp });
        if (t.samples.length > MAX_RAW) t.samples.length = MAX_RAW;
      } else if (!emitting) t.last = null;
      const persist = t.style.persist;
      while (t.samples.length && t.samples[t.samples.length - 1].age > persist) t.samples.pop();
      if (t.dead && !t.samples.length) { this.trails.splice(k--, 1); continue; }
      if (t.samples.length < 2 || k >= MAX_TRAILS) continue;
      // Build: subdivide with Catmull-Rom, write verts.
      const S = t.samples, n = S.length, P = this._pts;
      let np = 0;
      for (let i = 0; i < n - 1; i++) {
        const s0 = S[Math.max(0, i - 1)], s1 = S[i], s2 = S[i + 1], s3 = S[Math.min(n - 1, i + 2)];
        for (let j = 0; j < SUB; j++) {
          const u = j / SUB, q = P[np++];
          catmull(s0.b, s1.b, s2.b, s3.b, u, q.b); catmull(s0.t, s1.t, s2.t, s3.t, u, q.t);
          q.age = s1.age + (s2.age - s1.age) * u; q.sp = s1.sp + (s2.sp - s1.sp) * u;
        }
      }
      { const q = P[np++], s = S[n - 1]; q.b.copy(s.b); q.t.copy(s.t); q.age = s.age; q.sp = s.sp; }
      const st = t.style;
      const c0 = _c.set(st.col0), r0 = c0.r, g0 = c0.g, b0 = c0.b;
      const c1 = _c.set(st.col1), r1 = c1.r, g1 = c1.g, b1 = c1.b;
      const v0 = v;
      for (let i = 0; i < np; i++) {
        const q = P[i];
        const u = Math.min(1, q.age / persist);
        const velK = Math.min(1, Math.max(0, (q.sp - st.minSpeed) / (st.fullSpeed - st.minSpeed)));
        const al = st.alpha * 0.75 * (1 - u) ** 2 * velK * (i === 0 ? 0.6 : 1);
        _b.copy(q.b).lerp(q.t, u * 0.55); // tail thins toward the tip edge
        const cr = r0 + (r1 - r0) * Math.min(1, u * 2.4), cg = g0 + (g1 - g0) * Math.min(1, u * 2.4), cb = b0 + (b1 - b0) * Math.min(1, u * 2.4);
        for (let e = 0; e < 2; e++) {
          const p = e ? q.t : _b;
          pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z;
          col[v * 4] = cr; col[v * 4 + 1] = cg; col[v * 4 + 2] = cb; col[v * 4 + 3] = al;
          uv[v * 2] = u; uv[v * 2 + 1] = e;
          v++;
        }
      }
      for (let i = 0; i < np - 1; i++) {
        const a0 = v0 + i * 2;
        idx[ii++] = a0; idx[ii++] = a0 + 1; idx[ii++] = a0 + 2;
        idx[ii++] = a0 + 1; idx[ii++] = a0 + 3; idx[ii++] = a0 + 2;
      }
    }
    this.geo.setDrawRange(0, ii);
    for (const at of [this.aPos, this.aCol, this.aUv]) { at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, v) * at.itemSize); at.needsUpdate = true; }
    this.geo.index.clearUpdateRanges(); this.geo.index.addUpdateRange(0, Math.max(1, ii)); this.geo.index.needsUpdate = true;
  }

  clear() { this.trails.length = 0; this.armed.clear(); this.geo.setDrawRange(0, 0); }
  dispose() { this.geo.dispose(); this.material.dispose(); }
}

function isAncestor(anc, o) { for (let p = o; p; p = p.parent) if (p === anc) return true; return false; }
