// Copied verbatim from KCA_promo/trailer-v1/title/src/kca_logo_heat.js (the title engineer's driver; edit it there, re-copy).
// Heat driver for kca_logo.glb (film hook H11: film.propHeat). Engine-agnostic three.js; no textures, no new passes.
//
//   import { prepareLogo, setLogoHeat } from './kca_logo_heat.js';
//   const logo = prepareLogo(gltf.scene, THREE, { spread: true });   // once, after GLTFLoader
//   setLogoHeat(logo, { logo: 1.0, line: 0.0, strike: [x, y, z], radius: 12 });  // every frame (cheap: uniforms only)
//
// Model: every material carries userData.heat (a weight from the GLB extras) and userData.group ('line' for the line
// beneath, else the lockup). Effective heat x = heat(group) * weight; emissive = RAMP(x) * INTENSITY(x).
// Bevels weigh 1.0, faces 0.78, sides 0.6, rim 0.45, enamel 0.12 → the heat reads as thin bright edges over darker
// faces (black → deep red → orange → yellow-white), never a blurred glow. Heat 0 → emissive exactly black (bit-stable).
// Optional spread: with { spread: true }, heat is masked by distance from the strike point (object space, metres):
// mask = 1 - smoothstep(radius - 1.5, radius, |p - strike|). Animate radius 0 → 16 over ~6 frames at the strike.

export const RAMP = [
  [0.0, [0, 0, 0]],
  [0.18, [0.16, 0.012, 0.0]],
  [0.38, [0.62, 0.07, 0.0]],
  [0.58, [1.0, 0.3, 0.04]],
  [0.8, [1.0, 0.66, 0.2]],
  [1.0, [1.0, 0.93, 0.78]],
];
export const PEAK_INTENSITY = 3.2; // emissive multiplier at x = 1 (the engine's AgX + bloom chain; tune on the plate)

export function rampColor(x, out = [0, 0, 0]) {
  x = Math.min(1, Math.max(0, x));
  for (let i = 1; i < RAMP.length; i++) {
    if (x <= RAMP[i][0]) {
      const [x0, c0] = RAMP[i - 1], [x1, c1] = RAMP[i], t = (x - x0) / (x1 - x0);
      for (let k = 0; k < 3; k++) out[k] = c0[k] + (c1[k] - c0[k]) * t;
      return out;
    }
  }
  return RAMP[RAMP.length - 1][1].slice();
}
export const rampIntensity = (x) => PEAK_INTENSITY * Math.pow(Math.min(1, Math.max(0, x)), 0.9);

/** Collect materials once; optionally patch the spread mask in. Returns a handle for setLogoHeat. */
export function prepareLogo(root, THREE, { spread = false } = {}) {
  const mats = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (mats.has(m.uuid)) continue;
      m.userData.heat = m.userData.heat ?? 0;
      m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 1;
      if (spread) {
        const u = { uStrike: { value: new THREE.Vector3() }, uRadius: { value: 1e4 } };
        m.userData.heatUniforms = u;
        m.userData.prepassSafe = true; // emissive-only fragment change (KCA depthPrepass.js opt-in)
        m.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, u);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHeatP;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeatP = position;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHeatP;\nuniform vec3 uStrike;\nuniform float uRadius;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - smoothstep(uRadius - 1.5, uRadius, distance(vHeatP, uStrike));');
        };
        m.customProgramCacheKey = () => 'kcaLogoHeat';
        m.needsUpdate = true;
      }
      mats.set(m.uuid, m);
    }
  });
  return { root, mats: [...mats.values()], spread };
}

/** heat: { logo, line, strike?, radius? } — logo/line in 0..1. Meshes are in the GLB's own (object) space. */
export function setLogoHeat(h, { logo = 0, line = 0, strike = null, radius = null } = {}) {
  const c = [0, 0, 0];
  for (const m of h.mats) {
    const x = (m.userData.group === 'line' ? line : logo) * m.userData.heat;
    if (x <= 0) { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 1; }
    else { rampColor(x, c); m.emissive.setRGB(c[0], c[1], c[2]); m.emissiveIntensity = rampIntensity(x); }
    const u = m.userData.heatUniforms;
    if (u) { if (strike) u.uStrike.value.set(strike[0], strike[1], strike[2]); u.uRadius.value = radius ?? 1e4; }
  }
}

/** Point light colour/intensity for the logo's heat (put it ~1.5 m in front of the pivot; lights the pines). */
export function heatLight(heat, out = [0, 0, 0]) { rampColor(Math.min(1, heat * 0.9), out); return { color: out, intensity: 40 * Math.pow(heat, 1.5) }; }
