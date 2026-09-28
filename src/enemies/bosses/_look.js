// Per-boss "character look" tone override. The shared actor key (render/characterLook.js) lifts every albedo below
// preset key.albedoFloor (stage 1: 0.3 linear luminance, ×4 max) and wraps the key 35 % round the shadow side — right
// for small heroes, but on a 3 m boss filling a third of the screen it turns dark, textured hide + iron into flat
// pastel clay (critic r1). bossLook(root) applies the look NOW (so the renderer's lookForActors skips it) and gives
// this boss's materials their own derived uniforms: a lower albedo floor + lift cap, a slightly dimmer and less wrapped
// key. Everything else (rim, clamp, scene lights, hit flash) is untouched, and the values still follow the stage preset.
import * as THREE from 'three';
import { applyCharacterLook, charUniforms } from '../../render/characterLook.js';
import { orderFreeKey } from '../../render/shaderlib.js';

export function bossLook(root, { floor = 0.25, liftMax = 1.5, key = 0.72, wrap = 0.4, metal = 0.5 } = {}) {
  if (!root) return;
  applyCharacterLook(root, { strength: 1 });
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.userData.kcaChar || m.userData.bossLook) continue;
      m.userData.bossLook = true;
      const tone = new THREE.Vector4(), col = new THREE.Color();
      const uTone = { get value() { const t = charUniforms.kKeyTone.value; return tone.set(t.x * floor, Math.min(t.y, liftMax), t.z, t.w * metal); } };
      const uKey = { get value() { return col.copy(charUniforms.kKeyColor.value).multiplyScalar(key); } };
      const uWrap = { get value() { return charUniforms.kKeyWrap.value * wrap; } };
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(m, sh, r);
        sh.uniforms.kKeyTone = uTone; sh.uniforms.kKeyColor = uKey; sh.uniforms.kKeyWrap = uWrap;
      };
      // perf-1650 r3: order-free key (render/shaderlib COMMUTING_TAGS): the prewarm patches in another order than a
      // live spawn → '…|kcaHitFlash1|bossLook' vs '…|bossLook|kcaChar4c…' linked 2 brute programs at the S1 boss
      m.customProgramCacheKey = () => orderFreeKey(m, prevKey, prev, '|bossLook');
      m.needsUpdate = true;
    }
  });
}

/** Boss silhouette separation (critic r2: bosses got lost among heroes + hit VFX): a stronger character rim on this
 *  boss's own materials (boss-only GLBs — never call it on shared regular-enemy art). Hit-confirm boostRim() still
 *  works on top (it scales from the new base). */
export function bossRim(root, k = 1.4) {
  if (!root) return;
  if (!root.userData.kcaLook) applyCharacterLook(root, { strength: 1 });
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.userData.kcaRimK) { m.userData.kcaRimBase = k; m.userData.kcaRimK.value = k; }
  });
}

/** Boss-size a regular-enemy body (group bosses built from shared art: captains, the wyrm rider). Per-instance
 *  modelRoot scale + hurtbox height; moves/reach are unchanged (≤ 1.2 keeps the swings honest). */
export function bossScale(actor, k = 1.15) {
  if (!actor || !(k > 0)) return;
  if (actor.modelRoot) actor.modelRoot.scale.multiplyScalar(k);
  if (actor.height) actor.height *= k;
}
