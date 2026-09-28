// HitFlash: LOCALISED victim flash. Combatant.flash() drives material.emissive for the whole body; this patches every
// actor flash material (onBeforeCompile chain, same pattern as render/characterLook) so that, while a hit is active,
// the flash emissive is masked by a falloff sphere around the actual point of impact (tracked in the victim's
// model space, so it rides the body through hitstop / knockback). Outside the sphere the body keeps only its base
// emissive → a hot bloom at the contact point, never a white statue. With no active hit the patch is inert
// (kHitW.w = 0). Hero charge flashes are masked to the weapon hand via follow/until (VfxSystem EV.CHARGE).
//
//   vfx.hitFlash.hit(target, point, { radius, gain, color, ticks })   (ScreenFx calls this on EV.HIT)
//   radius = falloff radius (m) · gain = multiplier on the flash emissive inside the core (the spot may be hotter
//   than the old full-body value because it is small)
import * as THREE from 'three';
import { orderFreeKey } from '../render/shaderlib.js';

const _w = new THREE.Vector3();
const TAG = '|kcaHitFlash1';

const FRAG = /* glsl */`
#include <emissivemap_fragment>
if (kHitW.w > 0.0) {
  vec3 khp = (viewMatrix * vec4(kHitW.xyz, 1.0)).xyz;
  float khd = distance(-vViewPosition, khp);
  float khf = 1.0 - smoothstep(0.0, kHitW.w, khd);
  khf = khf * khf * (0.35 + 0.65 * khf);                 // tight hot centre, soft skirt
  vec3 khx = max(totalEmissiveRadiance - kHitBase, vec3(0.0));
  totalEmissiveRadiance = kHitBase + khx * khf * kHitGain;
}
`;

function patchMaterial(m) {
  if (m.userData.kcaHitFlash) return m.userData.kcaHitFlash;
  const u = {
    kHitW: { value: new THREE.Vector4(0, 0, 0, 0) },
    kHitBase: { value: new THREE.Color(0, 0, 0) },
    kHitGain: { value: 1 },
  };
  if (m.userData.baseEmissive) u.kHitBase.value.copy(m.userData.baseEmissive).multiplyScalar(m.userData.baseEmissiveIntensity ?? 1);
  m.userData.kcaHitFlash = u;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, r) => {
    if (prev) prev.call(m, shader, r);
    shader.uniforms.kHitW = u.kHitW; shader.uniforms.kHitBase = u.kHitBase; shader.uniforms.kHitGain = u.kHitGain;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 kHitW;\nuniform vec3 kHitBase;\nuniform float kHitGain;')
      .replace('#include <emissivemap_fragment>', FRAG);
  };
  m.customProgramCacheKey = () => orderFreeKey(m, prevKey, prev, TAG); // perf-1650: same program whichever patch ran first
  m.needsUpdate = true;
  return u;
}

export class HitFlash {
  constructor(game) {
    this.game = game;
    this.active = [];     // { actor, local: Vector3, radius, gain, t }
  }

  /** Patch any actor whose model is new (cheap flag check). Runs every render frame. */
  scan() {
    const w = this.game.world;
    if (!w || !w.actors) return;
    for (const a of w.actors) {
      const root = a.modelRoot;
      if (!root || !a.flashMaterials || root.userData.kcaHitFlash) continue;
      root.userData.kcaHitFlash = true;
      for (const m of a.flashMaterials) if (m && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) patchMaterial(m);
    }
  }

  /**
   * Localise a flash around a point. `follow()` (optional) returns a fresh world point every frame (e.g. a weapon
   * socket) and `until()` keeps the mask on past the flash (sustained charge glow pulses stay local too).
   */
  hit(target, point, { radius = 0.45, gain = 1, ticks = 6, color, strength, follow = null, until = null } = {}) {
    if (!target || !target.modelRoot || !point) return;
    this.scan();
    if (color && target.flash) target.flash(color, ticks, strength ?? 0.3);
    const root = target.modelRoot;
    root.updateWorldMatrix(true, false);
    const local = root.worldToLocal(_w.set(point.x, point.y, point.z).clone());
    let e = this.active.find((x) => x.actor === target);
    if (!e) { e = { actor: target }; this.active.push(e); }
    e.local = local; e.radius = radius; e.gain = gain; e.t = 0; e.follow = follow; e.until = until;
    this._write(e);
  }

  _write(e) {
    const a = e.actor, root = a.modelRoot;
    const f = a._flash;
    let hold = false;
    if (e.until) { try { hold = !!e.until(); } catch { hold = false; } }
    const on = (f && f.t > 0) || hold;
    if (on && e.follow) { const pt = e.follow(); if (pt) _w.copy(pt); else { root.updateWorldMatrix(true, false); _w.copy(e.local); root.localToWorld(_w); } }
    else if (on && root) { root.updateWorldMatrix(true, false); _w.copy(e.local); root.localToWorld(_w); }
    for (const m of a.flashMaterials || []) {
      const u = m.userData.kcaHitFlash;
      if (!u) continue;
      if (on) { u.kHitW.value.set(_w.x, _w.y, _w.z, e.radius); u.kHitGain.value = e.gain; } else u.kHitW.value.w = 0;
    }
    return on;
  }

  render(dt) {
    this.scan();
    for (let i = 0; i < this.active.length; i++) {
      const e = this.active[i];
      e.t += dt;
      const alive = e.actor.modelRoot && (e.actor.alive !== false || e.t < 2);
      if (!this._write(e) || !alive) { e.local && (e.actor.flashMaterials || []).forEach((m) => { const u = m.userData.kcaHitFlash; if (u) u.kHitW.value.w = 0; }); this.active.splice(i--, 1); }
    }
  }

  clear() { for (const e of this.active) for (const m of e.actor.flashMaterials || []) { const u = m.userData.kcaHitFlash; if (u) u.kHitW.value.w = 0; } this.active.length = 0; }
}
