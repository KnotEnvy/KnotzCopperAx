// Character readability: a view-space Fresnel rim (biased toward the stage's rim-light side) plus a small ambient
// floor, injected into every actor material so heroes and enemies always separate from the background, whatever
// the stage lighting does. Renderer applies it automatically to hero/enemy/boss/mount actors (their `modelRoot`,
// or `view` when there is no model). Opt out per material with material.userData.noCharacterLook = true.
// The emissive hit-flash in combat/Combatant.js keeps working (it drives material.emissive; this adds on top).
//
//   charUniforms.kRimColor / kRimParams (intensity, power, ambient floor, non-directional share) — set by Lighting.apply
//   charUniforms.kRimDir — view-space direction toward the rim light, refreshed every frame by Lighting.update
//   applyCharacterLook(root, { strength })  strength scales the rim (heroes 1, enemies ~0.7)
//   boostRim(root, amount)                  transient per-actor rim boost (e.g. hit confirm, magic cast glow)
import * as THREE from 'three';

export const charUniforms = {
  kRimColor: { value: new THREE.Color('#ffc090') },
  kRimParams: { value: new THREE.Vector4(0.8, 3.0, 0.05, 0.35) },
  kRimDir: { value: new THREE.Vector3(0, 0.4, -1).normalize() },
};

const LIT = (m) => m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial);

export function applyCharacterLook(root, { strength = 1 } = {}) {
  if (!root) return;
  root.userData.kcaLook = true;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) {
      if (!LIT(m) || m.userData.kcaChar || m.userData.noCharacterLook) continue;
      m.userData.kcaChar = true;
      const k = { value: strength };
      m.userData.kcaRimK = k;
      m.userData.kcaRimBase = strength;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = (shader, r) => {
        if (prev) prev.call(m, shader, r);
        shader.uniforms.kRimColor = charUniforms.kRimColor;
        shader.uniforms.kRimParams = charUniforms.kRimParams;
        shader.uniforms.kRimDir = charUniforms.kRimDir;
        shader.uniforms.kRimK = k;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 kRimColor;\nuniform vec4 kRimParams;\nuniform vec3 kRimDir;\nuniform float kRimK;')
          .replace('#include <opaque_fragment>', `{
  vec3 kcv = normalize(vViewPosition);
  float kcf = pow(1.0 - clamp(dot(normal, kcv), 0.0, 1.0), kRimParams.y);
  float kcd = mix(kRimParams.w, 1.0, smoothstep(-0.25, 0.65, dot(normal, kRimDir)));
  outgoingLight += kRimColor * kcf * kcd * kRimParams.x * kRimK;
  outgoingLight = max(outgoingLight, diffuseColor.rgb * kRimParams.z);
}
#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|kcaChar';
      m.needsUpdate = true;
    }
  });
}

/** Multiply the rim of every character material under root (1 = normal). */
export function boostRim(root, amount = 1) {
  if (!root) return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.userData.kcaRimK) m.userData.kcaRimK.value = m.userData.kcaRimBase * amount;
  });
}

const ROLE = { hero: 1, boss: 0.8, enemy: 0.7, mount: 0.7 };
/** Called by Renderer each frame: patch any new actor model (cheap flag check per actor). */
export function lookForActors(world) {
  if (!world || !world.actors) return;
  for (const a of world.actors) {
    const s = ROLE[a.kind];
    if (s === undefined) continue;
    const root = a.modelRoot || null;
    if (root && !root.userData.kcaLook) applyCharacterLook(root, { strength: s });
  }
}
