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
//     } } }
//
// game/StageRunner.startStage imports this module ONLY when game.detail === 'high' (Low never loads or constructs any of
// it): resetHdRender() before the stage's lighting/build (undoes the previous stage's options), applyHdRender() after the
// build and before the prewarm (so the new shadow-map / env programs and texture uploads happen behind the curtain).
// Every option is OFF unless the stage sets it. The report lands in game.hdRender (also __KCA.game.hdRender).
// Ambient occlusion was evaluated and is NOT offered here yet: see foundation.md "AO".
// Test switch (High only): &hdrender=shadow.mapSize:4096,anisotropy:16,envResolution:512,shadow.frustum:-20|20|16|-12
// merges over the stage's own hd.render (A/B an option with the High gate before writing it into the stage module).
const state = { shadow: null, aniso: null, env: false };
const pow2 = (n) => 2 ** Math.round(Math.log2(Math.max(256, n)));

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

export function resetHdRender(game) {
  const R = game && game.renderer, L = R && R.lighting;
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

export function applyHdRender(game, mod) {
  let o = mod && mod.hd && mod.hd.render;
  const q = game && game.params && game.params.get ? game.params.get('hdrender') : null;
  if (q) { const u = parseHdRenderParam(q); o = { ...(o || {}), ...u, shadow: u.shadow || (o && o.shadow) ? { ...((o && o.shadow) || {}), ...(u.shadow || {}) } : undefined }; }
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
  game.hdRender = rep;
  return rep;
}
