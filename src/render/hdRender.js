// HD r34: High-detail-only render options, OPT-IN per stage module (docs/notes/hd-r34/foundation.md "hd.render").
// A stage module declares them next to its lighting:
//
//   export default { ..., lighting: {...},
//     hd: { render: {
//       shadow: { mapSize: 4096,              // sun shadow map (High default 2048; clamped to the GPU max, power of two)
//                 frustum: [l, r, t, b],      // tighter/wider sun shadow camera (default: the lighting preset's)
//                 radius, bias, normalBias }, // PCF softness / acne tuning for the new texel size
//       anisotropy: 16,                       // every env texture (renderer.envGroup) → min(n, GPU max)
//       envResolution: 512,                   // PMREM environment size (High default 256)
//       ao: { radius: 1, intensity: 3,        // screen-space ambient occlusion (n8ao, depth-only; see AO below).
//             distanceFalloff: 1, halfRes: true, color: 0x000000, quality: 'Medium',   // `ao: true` = these defaults
//             actors: 0.35,                   // share of the AO the fighters keep (1 = full AO on them, 0 = none)
//             glow: true },                   // bright HDR pixels (fire, sparks, magic: what blooms) skip AO; 0 = off
//     } } }
//
// game/StageRunner.startStage imports this module ONLY when game.detail === 'high' (Low never loads or constructs any of
// it): resetHdRender() before the stage's lighting/build (undoes the previous stage's options), applyHdRender() after the
// build and before the prewarm (so the new shadow-map / env / AO programs and texture uploads happen behind the curtain;
// startStage awaits it). Every option is OFF unless the stage sets it. The report lands in game.hdRender.
// Test switch (High only): &hdrender=shadow.mapSize:4096,anisotropy:16,envResolution:512,shadow.frustum:-20|20|16|-12,
// ao:1,ao.radius:0.6,ao.intensity:2.5,ao.halfRes:0,ao.quality:2,ao.actors:1,ao.glow:0 — merges over the stage's own hd.render (A/B an option
// with the High gate before writing it into the stage module); ao:0 turns a stage's AO off.
//
// AO: n8ao's N8AOPostPass (MIT, npm n8ao 2.0.1) inserted right after the RenderPass. It reads the depth buffer the colour
// pass wrote (normals rebuilt from depth), so alpha-tested cutouts and vertex-animated foliage occlude exactly as drawn
// and it needs no extra scene render, override material or per-material program. Transparent objects are NOT re-rendered
// (autoDetectTransparency off: its transparency mode draws every transparent object twice and would link a new
// compositor variant the first time a VFX appears). It is applied to the linear HDR colour before exposure / bloom /
// tonemapping. Two KCA additions in its compositor (one patched program, built before the prewarm): FIGHTERS keep only
// `actors` of the AO (per-actor vertical capsules, updated every frame, that stop 8 cm above the ground so the contact
// shading at their feet stays) — full AO turned skin and cloth dull at radius 2; and pixels brighter than the stage's
// bloom threshold fade out of the AO (the AO pass runs after the transparent VFX were drawn into the same buffer).
// The module is imported by PATH (node_modules/n8ao/dist/N8AO.js), not as the bare 'n8ao' id: a bare id
// the running dev server has not pre-bundled makes Vite re-optimise its deps and full-reload every open page; by path,
// its own `three` / `postprocessing` imports still resolve to the app's single pre-bundled copies (and the build
// bundles it as one lazy chunk). Measured: docs/notes/hd-r34/foundation.md §4 D.
import * as THREE from 'three';

const state = { shadow: null, aniso: null, env: false, ao: null };
const pow2 = (n) => 2 ** Math.round(Math.log2(Math.max(256, n)));

/** Defaults (Stage 1, ~72 px/m at 1600x900: radius 1 m ≈ 72 px; 0.5 m / intensity 2 was barely visible). Off unless a
 *  stage (or &hdrender) sets ao. */
export const AO_DEFAULTS = { radius: 1, intensity: 3, distanceFalloff: 1, halfRes: true, color: 0x000000, quality: 'Medium', actors: 0.35, glow: true };
const AO_QUALITY = ['Performance', 'Low', 'Medium', 'High', 'Ultra'];

/** &hdrender=a.b:1,c:2|3 → { a: { b: 1 }, c: [2, 3] } (numbers; '|' separates array items). */
export function parseHdRenderParam(v) {
  const out = {};
  for (const part of String(v || '').split(',')) {
    const i = part.indexOf(':'); if (i < 1) continue;
    const keys = part.slice(0, i).trim().split('.'), raw = part.slice(i + 1).trim();
    const val = raw.includes('|') ? raw.split('|').map(Number) : Number(raw);
    if (Array.isArray(val) ? val.some((x) => !Number.isFinite(x)) : !Number.isFinite(val)) continue;
    let o = out; for (let k = 0; k < keys.length - 1; k++) o = o[keys[k]] = (o[keys[k]] && typeof o[keys[k]] === 'object') ? o[keys[k]] : {};
    o[keys[keys.length - 1]] = val;
  }
  return out;
}

/** Stage `ao` (true | object | falsy) + URL `ao` (0 | 1 | object) → the AO options, or null (off). */
export function aoOptions(stageAo, urlAo) {
  if (urlAo === 0 || urlAo === false) return null;
  const s = stageAo && typeof stageAo === 'object' ? stageAo : stageAo ? {} : null;
  const u = urlAo && typeof urlAo === 'object' ? urlAo : urlAo ? {} : null;
  if (!s && !u) return null;
  const o = { ...AO_DEFAULTS, ...(s || {}), ...(u || {}) };
  if (o.enabled === false || o.enabled === 0) return null;
  const q = typeof o.quality === 'number' ? AO_QUALITY[Math.max(0, Math.min(4, Math.round(o.quality)))] : AO_QUALITY.find((x) => x.toLowerCase() === String(o.quality).toLowerCase());
  const actors = Number(o.actors);
  return { radius: +o.radius || AO_DEFAULTS.radius, intensity: +o.intensity || AO_DEFAULTS.intensity, distanceFalloff: +o.distanceFalloff || AO_DEFAULTS.distanceFalloff,
    halfRes: !!o.halfRes, color: o.color ?? 0, quality: q || AO_DEFAULTS.quality,
    actors: Number.isFinite(actors) ? Math.max(0, Math.min(1, actors)) : AO_DEFAULTS.actors, glow: o.glow === true ? true : (+o.glow > 0 ? +o.glow : 0) };
}

// ---- KCA compositor patch: fighters keep `actors` of the AO; glowing pixels skip it (see the header)
const MAX_CAPS = 16;
const CHAR_KINDS = new Set(['hero', 'enemy', 'boss', 'mount']);
const PROTECT_GLSL = /* glsl */`
uniform mat4 kcaViewInv;
uniform vec4 kcaCap[${MAX_CAPS}];
uniform float kcaCapTop[${MAX_CAPS}];
uniform int kcaCapN;
uniform float kcaActorFade;
uniform vec2 kcaGlow;
float kcaProtect(vec3 viewPos, vec3 c) {
  float p = 0.0;
  if (kcaCapN > 0) {
    vec3 w = (kcaViewInv * vec4(viewPos, 1.0)).xyz;
    for (int i = 0; i < ${MAX_CAPS}; i++) {
      if (i >= kcaCapN) break;
      vec4 s = kcaCap[i];
      float d = length(w - vec3(s.x, clamp(w.y, s.y, kcaCapTop[i]), s.z));
      p = max(p, 1.0 - smoothstep(s.w * 0.8, s.w, d));
    }
    p *= kcaActorFade;
  }
  if (kcaGlow.y > 0.0) p = max(p, smoothstep(kcaGlow.x, kcaGlow.y, dot(c, vec3(0.2126, 0.7152, 0.0722))));
  return p;
}
`;

/** Fill the fighter capsules (bottom sphere 8 cm above the feet, top above the head) for this frame. */
function fillCaps(game, U) {
  const A = game.world && game.world.actors;
  let n = 0;
  if (A) for (const a of A) {
    if (n >= MAX_CAPS) break;
    if (!a || a.removed || !a.pos || !(CHAR_KINDS.has(a.kind) || a.character) || (a.view && a.view.visible === false)) continue;
    const r = Math.max(0.45, (a.radius || 0.35) * 1.4), y0 = a.pos.y + 0.08 + r;
    U.kcaCap.value[n].set(a.pos.x, y0, a.pos.z, r);
    U.kcaCapTop.value[n] = Math.max(y0, a.pos.y + (a.height || 1.8) * 1.05 - r * 0.5);
    n++;
  }
  U.kcaCapN.value = n;
}

function protectAo(game, pass, o) {
  const fade = 1 - o.actors, R = game.renderer;
  const thr = o.glow === true ? (R.post && R.post.bloom && R.post.bloom.luminanceMaterial ? +R.post.bloom.luminanceMaterial.threshold || 1.1 : 1.1) * 0.9 : o.glow;
  if (fade <= 0 && !(thr > 0)) return null;
  const m = pass.effectCompositerQuad && pass.effectCompositerQuad.material;
  const head = 'void main() {', hook = 'finalAo = mix(finalAo, 1.0, fogFactor);';
  if (!m || typeof m.fragmentShader !== 'string' || m.fragmentShader.split(head).length !== 2 || !m.fragmentShader.includes(hook)) {
    console.warn('[KCA] hd.render.ao: n8ao compositor layout changed — fighters / glow are not protected from the AO');
    return { error: 'compositor layout' };
  }
  m.fragmentShader = m.fragmentShader.replace(head, PROTECT_GLSL + head).replace(hook, hook + '\n        finalAo = mix(finalAo, 1.0, kcaProtect(getWorldPos(depth, vUv), sceneTexel.rgb));');
  const U = { kcaViewInv: { value: R.camera.matrixWorld }, kcaCap: { value: Array.from({ length: MAX_CAPS }, () => new THREE.Vector4()) }, kcaCapTop: { value: new Float32Array(MAX_CAPS) },
    kcaCapN: { value: 0 }, kcaActorFade: { value: fade }, kcaGlow: { value: new THREE.Vector2(thr > 0 ? thr : 0, thr > 0 ? thr * 2 : 0) } };
  m.uniforms = { ...m.uniforms, ...U };
  m.needsUpdate = true;
  const render = pass.render;
  pass.render = function (renderer, inputBuffer, outputBuffer, dt, st) { if (fade > 0) fillCaps(game, U); return render.call(this, renderer, inputBuffer, outputBuffer, dt, st); };
  pass.kcaProtect = U;
  return { actors: o.actors, glow: thr > 0 ? [+thr.toFixed(3), +(thr * 2).toFixed(3)] : 0 };
}

/** Free an n8ao pass completely (postprocessing's Pass.dispose misses its full-screen triangles). */
function disposeAo(pass) {
  try { pass.dispose(); } catch (e) { /* partial */ }
  for (const k of Object.keys(pass)) {
    const v = pass[k];
    if (v && typeof v.dispose === 'function' && v._mesh) { try { v.dispose(); } catch (e) { /* already */ } }
  }
}

function removeAo() {
  const a = state.ao; if (!a) return;
  state.ao = null;
  try { a.composer.removePass(a.pass); } catch (e) { /* composer gone */ }
  disposeAo(a.pass);
}

async function applyAo(game, o, rep) {
  const R = game.renderer, post = R && R.post, comp = post && R.postEnabled !== false ? post.composer : null;
  if (!comp || !R.camera) { rep.ao = { skipped: 'no post chain' }; return; }
  const { N8AOPostPass } = await import('../../node_modules/n8ao/dist/N8AO.js');
  const w = comp.inputBuffer.width, h = comp.inputBuffer.height;
  const pass = new N8AOPostPass(R.scene, R.camera, w, h);
  pass.name = 'kca-hd-ao';
  pass.autoDetectTransparency = false;
  pass.setQualityMode(o.quality);
  const c = pass.configuration;
  c.halfRes = o.halfRes;
  c.aoRadius = o.radius; c.distanceFalloff = o.distanceFalloff; c.intensity = o.intensity;
  c.color = new THREE.Color(o.color);
  c.screenSpaceRadius = false; c.depthAwareUpsampling = true; c.accumulate = false;
  pass.autosetGamma = false; c.gammaCorrection = false; // linear HDR in, linear HDR out (tonemapping comes later)
  const prot = protectAo(game, pass, o); // after every configuration change (halfRes etc. rebuild the compositor)
  const at = comp.passes.indexOf(post.renderPass);
  comp.addPass(pass, at >= 0 ? at + 1 : 1);
  pass.setSize(comp.inputBuffer.width, comp.inputBuffer.height);
  state.ao = { pass, composer: comp };
  rep.ao = { ...o, glow: prot && prot.glow !== undefined ? prot.glow : 0, protect: prot, color: '#' + c.color.getHexString(), size: [w, h], internal: o.halfRes ? [w >> 1, h >> 1] : [w, h] };
}

export function resetHdRender(game) {
  const R = game && game.renderer, L = R && R.lighting;
  removeAo();
  if (!L) return;
  if (state.shadow) {
    const sh = L.sun.shadow, s = state.shadow;
    if (sh.mapSize.x !== s.mapSize) { sh.mapSize.set(s.mapSize, s.mapSize); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    sh.radius = s.radius; sh.bias = s.bias; sh.normalBias = s.normalBias;
    sh.needsUpdate = true;
    state.shadow = null;
  }
  if (state.aniso) {
    for (const [t, a] of state.aniso) if (t.anisotropy !== a) { t.anisotropy = a; if (t.image) t.needsUpdate = true; }
    state.aniso = null;
  }
  if (state.env) { L.envSize = null; state.env = false; } // the next lighting.apply() rebuilds the env at the preset size
  game.hdRender = null;
}

export async function applyHdRender(game, mod) {
  let o = mod && mod.hd && mod.hd.render;
  const q = game && game.params && game.params.get ? game.params.get('hdrender') : null;
  let urlAo;
  if (q) { const u = parseHdRenderParam(q); urlAo = u.ao; o = { ...(o || {}), ...u, ao: o && o.ao, shadow: u.shadow || (o && o.shadow) ? { ...((o && o.shadow) || {}), ...(u.shadow || {}) } : undefined }; }
  const R = game && game.renderer, L = R && R.lighting;
  if (!o || typeof o !== 'object' || !L) return null;
  const rep = {};
  const caps = R.webgl && R.webgl.capabilities;
  if (o.shadow && typeof o.shadow === 'object') {
    const sh = L.sun.shadow, s = o.shadow;
    state.shadow = { mapSize: sh.mapSize.x, radius: sh.radius, bias: sh.bias, normalBias: sh.normalBias };
    if (s.mapSize) {
      const n = Math.min(pow2(s.mapSize), (caps && caps.maxTextureSize) || 4096);
      if (n !== sh.mapSize.x) { sh.mapSize.set(n, n); if (sh.map) { sh.map.dispose(); sh.map = null; } }
      rep.shadowMapSize = n;
    }
    if (Array.isArray(s.frustum) && s.frustum.length === 4) {
      const c = sh.camera; [c.left, c.right, c.top, c.bottom] = s.frustum; c.updateProjectionMatrix();
      rep.shadowFrustum = s.frustum.slice();
    }
    for (const k of ['radius', 'bias', 'normalBias']) if (typeof s[k] === 'number') { sh[k] = s[k]; rep[k] = s[k]; }
    sh.needsUpdate = true;
  }
  if (o.anisotropy) {
    const a = Math.min(Number(o.anisotropy) || 1, caps && caps.getMaxAnisotropy ? caps.getMaxAnisotropy() : 16);
    const seen = new Map();
    R.envGroup.traverse((obj) => {
      for (const m of obj.material ? [].concat(obj.material) : []) {
        for (const k in m) {
          const t = m[k];
          if (!t || !t.isTexture || t.isRenderTargetTexture || seen.has(t) || t.anisotropy >= a) continue;
          seen.set(t, t.anisotropy);
          t.anisotropy = a;
          if (t.image) t.needsUpdate = true;
        }
      }
    });
    state.aniso = seen;
    rep.anisotropy = { value: a, textures: seen.size };
  }
  if (o.envResolution) {
    const n = Math.min(pow2(o.envResolution), 1024);
    L.envSize = n; state.env = true;
    L.buildEnv((L.preset && L.preset.env && L.preset.env.intensity) ?? 0.5);
    rep.envResolution = n;
  }
  const ao = aoOptions(o.ao, urlAo);
  if (ao) { try { await applyAo(game, ao, rep); } catch (e) { removeAo(); rep.ao = { error: String((e && e.message) || e).slice(0, 160) }; console.warn('[KCA] hd.render.ao unavailable:', e && e.message); } }
  game.hdRender = rep;
  return rep;
}
