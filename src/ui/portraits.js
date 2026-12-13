// HUD portraits: render-to-texture of the LIVE hero model (head-and-shoulders, front 3/4) in a FIXED STUDIO, stage
// geometry hidden, on a dark ground. Rendered once per hero type per page (cached), converted to a data URL, then
// painted into the HUD medallion via hud.setPortrait(). Linear RT → sRGB + a soft filmic curve by hand (the post chain
// is bypassed). Falls back silently to the heraldic crest.
//   capturePortrait(game, hero) → dataURL | null
// catch-up r35: the medallions came out as a side profile / back of the head (the camera was placed from hero.visualYaw,
// which is not what the body shows when the prewarm captures before the first actor render) and a washed-out white bust
// under the Stage 3-5 lights (the stage's own sun / fill / rim / point lights, IBL and actor key lit the capture). Now:
//   - framing comes from the MODEL ROOT's world facing (the model's rest forward, local +Z) → always the front 3/4;
//   - a fixed 3-point rig (key + fill + rim) drives the lighting rig's own fill / rim / hemi lights and the actor-look
//     key / rim uniforms (characterLook.js charUniforms); every other light is set to intensity 0, the IBL to 0 and the
//     fog to no effect. Nothing is added or hidden among the lights and the fog object stays → the SAME shader programs
//     as the stage frame (no link at capture), and the result is the same in every stage and the camp;
//   - fixed exposure (EXPO below), as before. Everything touched is restored right after the one render.
import * as THREE from 'three';
import { charUniforms, lookForActors } from '../render/characterLook.js';
import { fogUniforms } from '../render/fog.js';

const cache = new Map();
const SIZE = 384, OUT = 160;
const GUARD_HIDE = 1 << 30;   // programGuard.js HIDE_MASK
const PORTRAIT_SIDE = 0.55;   // metres the camera sits off the face axis toward the model's left (≈ 24° front 3/4)

function findHead(root) {
  let head = null;
  root.traverse((o) => { if (!head && (o.name === 'head' || /(^|[_:.])head$/i.test(o.name))) head = o; });
  return head;
}

// Studio rig, in CAMERA space (x right, y up, z toward the camera): a warm key high camera-left, a soft hemisphere
// fill, a warm rim from behind on the key's far side. Colours are linear intensities, tuned against EXPO below.
const STUDIO = {
  key: [-0.78, 0.55, 0.42], keyColor: '#fff0d4', keyI: 1.6,       // three DirectionalLight (lighting.fill re-aimed)
  actorKey: 1.0, wrap: 0.2,                                        // characterLook actor key (same direction)
  rim: [0.75, 0.42, -0.75], rimColor: '#ffd6a8', rimI: 2.2,       // lighting.rim re-aimed
  hemiSky: '#a4a8bc', hemiGround: '#3a2c24', hemiI: 0.4,           // soft fill / ambient
  fresnel: '#ffd8b4',
};
const _v = new THREE.Vector3();

/** Light the capture with the fixed studio; returns a restore function (everything touched goes back). */
function studio(game, scene, cam, hp) {
  const undo = [];
  const L = game.renderer && game.renderer.lighting;
  const place = (o, p) => { o.position.copy(p); o.updateMatrix(); o.updateWorldMatrix(true, false); };
  const save = (o) => { const pos = o.position.clone(); undo.push(() => place(o, pos)); };
  // every light in the scene to 0 (kept visible: same light set → same programs); the rig's own lights are re-lit below
  scene.traverse((o) => {
    if (!o.isLight) return;
    const i = o.intensity, c = o.color.clone(), gc = o.groundColor ? o.groundColor.clone() : null;
    undo.push(() => { o.intensity = i; o.color.copy(c); if (gc) o.groundColor.copy(gc); });
    o.intensity = 0;
  });
  const toWorld = (d) => _v.fromArray(d).normalize().transformDirection(cam.matrixWorld).clone();
  const kW = toWorld(STUDIO.key), rW = toWorld(STUDIO.rim);
  const aim = (light, dirW, color, I) => {
    if (!light) return;
    save(light); save(light.target);
    place(light.target, hp); place(light, _v.copy(hp).addScaledVector(dirW, 30));
    light.color.set(color); light.intensity = I;
  };
  if (L) {
    aim(L.fill, kW, STUDIO.keyColor, STUDIO.keyI);
    aim(L.rim, rW, STUDIO.rimColor, STUDIO.rimI);
    if (L.hemi) { L.hemi.color.set(STUDIO.hemiSky); L.hemi.groundColor.set(STUDIO.hemiGround); L.hemi.intensity = STUDIO.hemiI; }
  }
  // actor-look uniforms (shared by every character material): fixed key / rim, view-space dirs for THIS camera
  const U = charUniforms, saved = {};
  for (const k of Object.keys(U)) { const v = U[k].value; saved[k] = v && v.clone ? v.clone() : v; }
  undo.push(() => { for (const k of Object.keys(saved)) { const v = saved[k]; if (v && v.clone) U[k].value.copy(v); else U[k].value = v; } });
  U.kRimColor.value.set(STUDIO.fresnel);
  U.kRimParams.value.set(0.35, 3.0, 0.05, 0.0);
  U.kRimEdge.value.set(1.0, 2.5, 0.5, 0.0);
  U.kRimNear.value.set(1.5, 4.0);
  U.kRimDir.value.fromArray(STUDIO.rim).normalize();               // camera space = view space
  U.kKeyDir.value.fromArray(STUDIO.key).normalize();
  U.kKeyColor.value.set(STUDIO.keyColor).multiplyScalar(STUDIO.actorKey);
  U.kKeyAmb.value.set('#ffffff').multiplyScalar(0.03);
  U.kKeyWrap.value = STUDIO.wrap;
  U.kKeyTone.value.set(0.3, 4, 2, 2.1);
  U.kClamp.value.set(0.8, 1.15);
  U.kSceneGrade.value.set(1, 1, 1, 0);
  // no IBL (each stage's environment is its own sky), no fog (kept as an object: same program, zero effect)
  const ei = scene.environmentIntensity; scene.environmentIntensity = 0; undo.push(() => { scene.environmentIntensity = ei; });
  const f = scene.fog;
  if (f) {
    const n = f.near, fa = f.far, de = f.density;
    undo.push(() => { if (n !== undefined) { f.near = n; f.far = fa; } if (de !== undefined) f.density = de; });
    if (n !== undefined) { f.near = 1e6; f.far = 2e6; }
    if (de !== undefined) f.density = 0;
  }
  const A = fogUniforms.kFogA.value, Cc = fogUniforms.kFogC.value, D = fogUniforms.kFogD.value, E = fogUniforms.kFogE.value;
  const fv = [A.x, Cc.w, D.w, E.z, E.w];
  undo.push(() => { [A.x, Cc.w, D.w, E.z, E.w] = fv; });
  A.x = 0; Cc.w = 0; D.w = 0; E.z = 0; E.w = 0;
  return () => { for (let i = undo.length - 1; i >= 0; i--) undo[i](); };
}

export function capturePortrait(game, hero) {
  const id = hero.typeId || (hero.def && hero.def.id);
  if (cache.has(id)) return cache.get(id);
  const R = game.renderer; if (!R || !R.webgl || !hero.view) return null;
  const gl = R.webgl, scene = R.scene;
  // r9: the P1 portrait came out EMPTY BLACK (cached forever) while P2's rendered, because the first capture can land on a frame
  // where the hero view is hidden / has zero-opacity materials (spawn invulnerability flicker, entry fade) or stale matrices.
  // Force the view visible + opaque for the capture, refresh matrices, and only cache an image that really contains the hero.
  // The program guard (render/programGuard.js) parks an actor on HIDE_MASK (layer 30) until its shader programs are linked; a
  // camera on layer 0 then draws NOTHING of it - that was the actual cause of the black P1 medallion. Not ready yet → null (the
  // HUD retries shortly) rather than caching an empty frame.
  let guardHidden = false; hero.view.traverse((o) => { if (o.layers && (o.layers.mask & GUARD_HIDE) && !(o.layers.mask & 1)) guardHidden = true; });
  if (guardHidden) { (globalThis.__KCA_PORTRAIT_LOG = globalThis.__KCA_PORTRAIT_LOG || []).push({ id, ok: false, guardHidden: true }); return null; }
  // same patch order as Renderer.render (hit flash, then the look) so the capture uses the stage frame's programs
  try { const hf = game.vfx && game.vfx.hitFlash; if (hf && hf.scan) hf.scan(); lookForActors(game.world); } catch { /* cosmetic */ }
  const wasVisible = hero.view.visible; hero.view.visible = true;
  const mr = hero.modelRoot || null, mrVisible = mr ? mr.visible : true; if (mr) mr.visible = true;   // invulnerability blink
  const restoreMats = [];
  hero.view.traverse((o) => {
    if (o.isMesh && o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.opacity < 0.999 && m.transparent) { restoreMats.push([m, m.opacity]); m.opacity = 1; }
  });
  hero.view.updateMatrixWorld(true);
  const head = findHead(hero.body || hero.view);
  const hp = new THREE.Vector3();
  if (head) head.getWorldPosition(hp); else hp.set(hero.pos.x, (hero.height || 1.8) * 0.9, hero.pos.z);
  const bb = new THREE.Box3().setFromObject(hero.view);
  // a head bone that is not near the top of the body box (stale / wrong node) → frame the top of the box instead
  if (!bb.isEmpty() && (hp.y < bb.min.y + (bb.max.y - bb.min.y) * 0.6 || hp.y > bb.max.y + 0.2)) hp.set((bb.min.x + bb.max.x) / 2, bb.max.y - 0.2, (bb.min.z + bb.max.z) / 2);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  // Front 3/4 from the model's REST facing: the model root's local +Z in world, flattened (not hero.visualYaw — the
  // body's rotation can still be the spawn default when the prewarm captures, which gave the side profiles).
  const e = (mr || hero.body || hero.view).matrixWorld.elements;
  const fwd = new THREE.Vector3(e[8], 0, e[10]);
  if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1); fwd.normalize();
  const side = new THREE.Vector3(fwd.z, 0, -fwd.x);   // the model's left-hand side (local +X)
  // The head bone sits at the skull base: frame ~10 cm above it (face centre), a touch of chin/shoulder below.
  hp.y += 0.1;
  cam.position.copy(hp).addScaledVector(fwd, 1.25).addScaledVector(side, PORTRAIT_SIDE).add(new THREE.Vector3(0, 0.1, 0));
  cam.lookAt(hp.x, hp.y - 0.06, hp.z);
  cam.updateMatrixWorld(true);
  cam.layers.mask = 1;   // layer 0 only (the actors' normal layer): never the guard / pre-pass layers
  // Hide every renderable except this hero (lights stay visible: the light set, and so the programs, must not change).
  const hidden = [];
  scene.traverse((o) => {
    if (o === hero.view || o.isLight || !o.visible) return;
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    for (let p = o.parent; p; p = p.parent) if (p === hero.view) return;
    hidden.push(o); o.visible = false;
  });
  const bg = scene.background;
  scene.background = new THREE.Color('#0a0605');
  const restoreLight = studio(game, scene, cam, hp);
  // the stage's shadow map is not needed (every shadow-casting light is at 0): skip its pass, unless it has never been
  // rendered (a first draw must allocate it — see magic/CutIn.js perf-1650 r4)
  const sun = game.renderer.lighting && game.renderer.lighting.sun;
  const sau = gl.shadowMap.autoUpdate, snu = gl.shadowMap.needsUpdate;
  if (!sun || sun.shadow.map) { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = false; }
  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  let url = null, lit = 0, mean = 0;
  try {
    const prev = gl.getRenderTarget();
    const px = new Float32Array(SIZE * SIZE * 4);
    // r9: the very first render of a freshly built hero (new materials / shadow + light-budget state) can come back empty, so
    // render up to 3 times (warming programs + textures) and keep the first pass that actually contains the hero.
    for (let pass = 0; pass < 3; pass++) {
      gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam);
      gl.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px);
      let n = 0; for (let i = 0; i < px.length; i += 16) if (px[i] + px[i + 1] + px[i + 2] > 0.12) n++;
      if (n > px.length / 16 * 0.06) break;
    }
    gl.setRenderTarget(prev);
    const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
    const g2 = c.getContext('2d'); const img = g2.createImageData(SIZE, SIZE);
    // Flip Y, linear → sRGB with a gentle shoulder (exposure-matched to the in-game AgX look).
    // HDR linear → exposure → Reinhard-style shoulder (luminance-preserving) → sRGB.
    const EXPO = 1.5;
    const tm = (v) => 255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4;
      const r = px[s] * EXPO, g = px[s + 1] * EXPO, b = px[s + 2] * EXPO;
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b, k = 1 / (1 + L * 0.9);
      // catch-up r35: AgX-like hue rolloff — a channel running past white desaturates toward the luminance instead of
      // clipping to a flat orange (skin under the warm key), no global desat (that turned tan skin salmon-pink)
      const lk = L * k, mx = Math.max(r, g, b) * k, ds = 0.45 * Math.min(1, Math.max(0, (mx - 0.7) / 0.5));
      img.data[d] = tm(r * k + (lk - r * k) * ds); img.data[d + 1] = tm(g * k + (lk - g * k) * ds); img.data[d + 2] = tm(b * k + (lk - b * k) * ds); img.data[d + 3] = 255;
    }
    g2.putImageData(img, 0, 0);
    // fraction of pixels clearly brighter than the clear colour (#0a0605 ≈ 7/255) = how much of the frame is actually hero
    let nlit = 0, sum = 0;
    for (let i = 0; i < img.data.length; i += 4) { const l = (img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3; sum += l; if (l > 22) nlit++; }
    lit = nlit / (SIZE * SIZE); mean = sum / (SIZE * SIZE);
    const o = document.createElement('canvas'); o.width = OUT; o.height = OUT;
    const g3 = o.getContext('2d'); g3.imageSmoothingQuality = 'high';
    g3.filter = 'contrast(1.1)';
    g3.drawImage(c, 0, 0, OUT, OUT);
    url = o.toDataURL('image/png');
  } catch { url = null; }
  rt.dispose();
  gl.shadowMap.autoUpdate = sau; gl.shadowMap.needsUpdate = snu;
  restoreLight();
  for (const o of hidden) o.visible = true;
  hero.view.visible = wasVisible; if (mr) mr.visible = mrVisible;
  for (const [m, op] of restoreMats) m.opacity = op;
  scene.background = bg;
  // Validate the PIXELS: the portrait must hold more than the clear colour (a black medallion must never be cached)
  const log = (globalThis.__KCA_PORTRAIT_LOG = globalThis.__KCA_PORTRAIT_LOG || []);
  log.push({ id, ok: !!url && lit >= 0.06, lit: +lit.toFixed(3), mean: +mean.toFixed(1), guardHidden });
  if (url && lit >= 0.06) { cache.set(id, url); return url; }
  return null;
}
