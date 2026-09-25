// Character readability ("character light rig"): every hero/enemy/boss/mount material gets, on top of the scene
// lighting, (1) a pixel-width SILHOUETTE RIM — a sun-coloured edge whose width is measured in screen pixels
// (fwidth of N·V), so it stays a crisp 2–3 px line at game distance instead of vanishing like a plain Fresnel —
// only on the KEY side (tapers to 0 on the shadow side — r3), (2) a soft Fresnel glow, (3) an actor-only KEY light (unshadowed lambert, like a
// light-linked character key in film/games) so combatants can be lit brighter than the ground they stand on, and
// (4) a small ambient floor. Renderer applies it automatically to hero/enemy/boss/mount actors (their `modelRoot`).
// Opt out per material with material.userData.noCharacterLook = true.
// The emissive hit-flash in combat/Combatant.js keeps working (it drives material.emissive; this adds on top).
//
//   charUniforms.kRimColor / kRimParams (fresnel intensity, power, ambient floor, non-directional share) — Lighting.apply
//   charUniforms.kRimEdge  (edge intensity, width px, max N·V, DEBUG: w>0.5 shows lit rim red / suppressed blue)             — Lighting.apply
//   charUniforms.kKeyColor (colour × intensity) / kKeyAmb (flat actor ambient, linear rgb)               — Lighting.apply
//   charUniforms.kRimDir / kKeyDir — view-space directions, refreshed every frame by Lighting.update
//   applyCharacterLook(root, { strength })  strength scales the rim (heroes/enemies/bosses 1, mounts 0.9)
//   boostRim(root, amount)                  transient per-actor rim boost (e.g. hit confirm, magic cast glow)
//   preset.character = { rim, intensity, power, floor, base, edge, width, maxNdv,
//                        key: { color, intensity, wrap (shadow-side share, 0.12), dir:[x,y,z] (world, toward the light) }, ambient: '#hex', ambientIntensity }
import * as THREE from 'three';

export const charUniforms = {
  kRimColor: { value: new THREE.Color('#ffc090') },
  kRimParams: { value: new THREE.Vector4(0.8, 3.0, 0.05, 0.35) },
  kRimEdge: { value: new THREE.Vector4(1.2, 2.5, 0.5, 0.0) },
  kRimDir: { value: new THREE.Vector3(0, 0.4, -1).normalize() },
  kKeyColor: { value: new THREE.Color(0, 0, 0) },
  kKeyDir: { value: new THREE.Vector3(0.5, 0.6, 0.6).normalize() },
  kKeyAmb: { value: new THREE.Color(0, 0, 0) },
  kKeyWrap: { value: 0.12 },
  kKeyTone: { value: new THREE.Vector4(0, 1, 2, 0.5) }, // albedo floor, max lift, spec cap, metal studio-ambient
  kClamp: { value: new THREE.Vector2(0.75, 1.1) },      // actor HDR shoulder: knee, max (below bloom threshold)
};
/** World-space key direction (toward the light); Lighting.update converts it to view space each frame. */
export const charKeyWorldDir = new THREE.Vector3(0.5, 0.6, 0.6).normalize();

const LIT = (m) => m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial);

const FRAG = /* glsl */`{
  vec3 kcv = normalize(vViewPosition);
  float kndv = clamp(dot(normal, kcv), 0.0, 1.0);
  // r4: PBR-aware actor key. Metals get no diffuse key (it was painting iron/chainmail flat white); instead a
  // roughness-shaped, energy-normalised specular key + a mid-grey "studio" reflection so metal holds a mid-tone
  // with a crisp highlight. Dark albedos get a capped readability lift on the KEY only (not the scene lights).
#ifdef STANDARD
  // baked metal masks are often 0.5–0.85, not 1: gate the actor KEY by a steep metal mask so partially-metal texels
  // never take the diffuse key (the scene lights stay physically correct)
  float kMet = smoothstep(0.15, 0.6, metalnessFactor);
  float kRgh = clamp(roughnessFactor, 0.08, 1.0);
#else
  float kMet = 0.0;
  float kRgh = 0.7;
#endif
  vec3 kalb = diffuseColor.rgb;
  float kal = dot(kalb, vec3(0.2126, 0.7152, 0.0722));
  kalb *= clamp(kKeyTone.x / max(kal, 1e-3), 1.0, kKeyTone.y);
  float kkl = max(dot(normal, kKeyDir), 0.0);
  outgoingLight += kalb * (1.0 - kMet) * (kKeyColor * (kKeyWrap + (1.0 - kKeyWrap) * kkl) + kKeyAmb);
  vec3 kF0 = mix(vec3(0.04), diffuseColor.rgb, kMet);
  vec3 kH = normalize(kKeyDir + kcv);
  float kA = kRgh * kRgh;
  float kSh = 2.0 / max(kA * kA, 1e-3) - 2.0;
  float kD = (kSh + 2.0) / 8.0 * pow(max(dot(normal, kH), 0.0), kSh);
  vec3 kFr = kF0 + (1.0 - kF0) * pow(1.0 - max(dot(kH, kcv), 0.0), 5.0);
  outgoingLight += kFr * kKeyColor * min(kD * kkl, kKeyTone.z);
  // metal "studio" reflection: a soft key-side gradient (not flat) so curved plate reads as form, at a mid-tone
  outgoingLight += kF0 * kMet * kKeyTone.w * (kKeyAmb + kKeyColor * 0.1 * (0.15 + 0.85 * kkl * kkl));
  // DIRECTIONAL (r3): the rim is sunlight catching the key side of the silhouette, not an outline. Weight by how much
  // the surface faces the key (3D, so interior creases facing away never light up) and by the key's screen-space side;
  // tapers to 0 on the shadow side. kRimParams.w = residual floor (0 = none).
  vec3 kkd = kKeyDir;
  vec2 kn2 = normal.xy / max(length(normal.xy), 1e-4);
  vec2 krd = normalize(kkd.xy + vec2(1e-4, 0.0));
  float kcd = smoothstep(0.1, 0.7, dot(normal, kkd)) * smoothstep(0.25, 0.85, dot(kn2, krd));
  kcd = mix(kRimParams.w, 1.0, kcd);
  // soft Fresnel glow
  float kcf = pow(1.0 - kndv, kRimParams.y);
  // pixel-width silhouette edge: N·V falls to 0 at the silhouette; fwidth(N·V) = its change per pixel
  float kfw = max(fwidth(kndv), 1e-4);
  float kedge = 1.0 - smoothstep(kRimEdge.y * kfw * 0.45, kRimEdge.y * kfw, kndv);
  kedge *= 1.0 - smoothstep(kRimEdge.z * 0.6, kRimEdge.z, kndv);
  outgoingLight += kRimColor * kcd * kRimK * (kcf * kRimParams.x + kedge * kRimEdge.x);
  outgoingLight = max(outgoingLight, diffuseColor.rgb * kRimParams.z);
  // r4: actor highlight shoulder (max-channel, hue-preserving) on everything except emissive: combatants never exceed
  // kClamp.y in HDR, which sits under the bloom threshold -> only true emissives (hit flash, magic, fire) bloom, and
  // lit skin / polished metal keep a crisp un-clipped highlight after the tonemap + grade.
  {
    vec3 kem = min(totalEmissiveRadiance, outgoingLight);
    vec3 kc = max(outgoingLight - kem, 0.0);
    float km = max(max(kc.r, kc.g), kc.b);
    float kk = kClamp.x, kw = max(kClamp.y - kClamp.x, 1e-3);
    float kt = km <= kk ? km : kk + kw * (1.0 - exp(-(km - kk) / kw));
    outgoingLight = kc * (kt / max(km, 1e-5)) + kem;
  }
  if (kRimEdge.w > 1.5) outgoingLight = vec3(0.0, 0.1 + step(0.5, kMet) * 0.6, 0.0); // debug 2: metalness mask (green)
  else if (kRimEdge.w > 0.5) outgoingLight = vec3(kcd * 10.0 * kedge, 0.0, kedge * 0.3); // debug: red = lit rim, blue = suppressed edge
}
`;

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
        for (const u in charUniforms) shader.uniforms[u] = charUniforms[u];
        shader.uniforms.kRimK = k;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 kRimColor;\nuniform vec4 kRimParams;\nuniform vec4 kRimEdge;\nuniform vec3 kRimDir;\nuniform float kRimK;\nuniform vec3 kKeyColor;\nuniform vec3 kKeyDir;\nuniform vec3 kKeyAmb;\nuniform float kKeyWrap;\nuniform vec4 kKeyTone;\nuniform vec2 kClamp;')
          .replace('#include <opaque_fragment>', FRAG + '#include <opaque_fragment>');
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|kcaChar4';
      m.needsUpdate = true;
    }
  });
}

/** Push preset.character into the shared uniforms (called by Lighting.apply). */
export function setCharacterLook(c = {}) {
  charUniforms.kRimColor.value.set(c.rim || '#ffc090');
  charUniforms.kRimParams.value.set(c.intensity ?? 0.7, c.power ?? 3, c.floor ?? 0.04, c.base ?? 0.35);
  charUniforms.kRimEdge.value.set(c.edge ?? 1.2, c.width ?? 2.5, c.maxNdv ?? 0.5, 0);
  const key = c.key || {};
  charUniforms.kKeyColor.value.set(key.color || '#ffffff').multiplyScalar(key.intensity ?? 0);
  charKeyWorldDir.fromArray(key.dir || [0.5, 0.6, 0.6]).normalize();
  charUniforms.kKeyWrap.value = key.wrap ?? 0.12;
  charUniforms.kKeyTone.value.set(key.albedoFloor ?? 0, key.albedoLiftMax ?? 1, key.specMax ?? 2, key.metalAmbient ?? 0.5);
  charUniforms.kClamp.value.set(c.clamp?.knee ?? 1.2, c.clamp?.max ?? 2.4);
  charUniforms.kKeyAmb.value.set(c.ambient || '#ffffff').multiplyScalar(c.ambientIntensity ?? 0);
}

/** Multiply the rim of every character material under root (1 = normal). */
export function boostRim(root, amount = 1) {
  if (!root) return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.userData.kcaRimK) m.userData.kcaRimK.value = m.userData.kcaRimBase * amount;
  });
}

const ROLE = { hero: 1, boss: 1, enemy: 1, mount: 0.9 };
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
