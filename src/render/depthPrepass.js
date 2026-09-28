// Depth pre-pass for the opaque stage environment (perf-1650 r2d).
// Measured (tools/perfbench.mjs overdraw): opaque fragments shaded per pixel 2.6–3.1 in every stage — three sorts opaque
// objects front-to-back by object CENTRE, which does little for big floor / wall / kit pieces, so the heavy stage
// shaders (PBR + analytic torch/fire loops + fbm weathering) run ~3× per pixel. The pre-pass draws the eligible env
// meshes depth-only (trivial fragment shader) into the scene target first; the normal colour pass then early-z rejects
// every hidden env fragment, and actors / props behind env are rejected too.
//
// Eligibility (per mesh, rescanned by Renderer on scene changes): under the env group, opaque, depth-tested and
// depth-writing, FrontSide or DoubleSide, no alphaTest / alphaMap / displacement / morphs / skinning / clipping, no
// custom onBeforeRender, and either stock vertex code or a known stage patch that does not move vertices
// (userData.s4 / s5 — stage 4/5 patchMaterial; userData.prepassSafe for any other). Anything else simply draws as
// before. The pre-pass depth is pushed back by a polygon offset so the colour pass (LessEqual) never z-fights with it.
// Only FROZEN pieces (render/staticFreeze.js: matrixAutoUpdate off, parent frozen too) are flagged, so the pre-pass can
// skip three's scene-wide matrix update (scene.matrixWorldAutoUpdate off during it): their world matrices cannot have
// changed since the last frame, and a piece that starts moving is unflagged in the same frame (checked here, after
// StaticFreeze.update). &prepass=0 disables (A/B).
import * as THREE from 'three';

export const PREPASS_LAYER = 7;
const DEFAULT_OBC = THREE.Material.prototype.onBeforeCompile;
const DEFAULT_OBR = THREE.Object3D.prototype.onBeforeRender;

function eligibleMaterial(m) {
  if (!m || m.transparent || !m.depthTest || !m.depthWrite || m.colorWrite === false) return false;
  if (m.side === THREE.BackSide) return false;
  if (m.alphaTest > 0 || m.alphaMap || m.alphaToCoverage || (m.displacementMap && m.displacementScale !== 0)) return false;
  if (m.clippingPlanes && m.clippingPlanes.length) return false;
  if (m.userData && m.userData.noPrepass) return false; // shaders that discard (e.g. S5 floor gallery break / pits)
  if (m.isShaderMaterial || m.isRawShaderMaterial) return !!(m.userData && m.userData.prepassSafe);
  if (m.onBeforeCompile !== DEFAULT_OBC) return !!(m.userData && (m.userData.s4 || m.userData.s5 || m.userData.prepassSafe));
  return true;
}

export class DepthPrepass {
  constructor() {
    this.enabled = true;
    this.material = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    this.material.name = 'kca-prepass';
    this.count = 0;
    this.list = [];
  }

  /** Flag (layer PREPASS_LAYER) every eligible env mesh; unflag what stopped being eligible. */
  scan(envGroup, scene = null) {
    // the scene's lights must be visible to the pre-pass camera too: three shares ONE render state (light setup) per
    // scene between the pre-pass and the colour pass, and a pre-pass that collected no lights flipped the light hash
    // twice a frame → every lit material re-derived its program every frame (getParameters + cache key: the top JS
    // allocator in every stage, ~100 KB/frame)
    if (scene) { const Ls = this.lights = []; scene.traverse((o) => { if (o.isLight) Ls.push(o); }); }
    let n = 0;
    const list = [];
    envGroup.traverse((o) => {
      if (!(o.isMesh) || o.isSkinnedMesh) return;
      const g = o.geometry;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      // DYNAMIC entries (userData.prepassMat: an owner-made depth twin with the same vertex code, e.g. S3's alpha-tested
      // eagle feathers): moving is fine (world matrix refreshed in _draw), material rules are the owner's
      if (o.userData.prepassMat && o.visible !== false) { o.layers.enable(PREPASS_LAYER); n++; list.push(o, o.material); return; }
      const ok = o.visible !== false && o.matrixAutoUpdate === false && o.parent && o.parent.matrixAutoUpdate === false && g && !(g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length)
        && o.onBeforeRender === DEFAULT_OBR && !o.morphTargetInfluences && ms.every(eligibleMaterial);
      if (ok) { o.layers.enable(PREPASS_LAYER); n++; list.push(o, o.material); } else o.layers.disable(PREPASS_LAYER);
    });
    this.count = n; this.list = list;
    return n;
  }

  /**
   * Prewarm (assets/prewarm.js, behind the curtain): link every pre-pass program variant (plain / instanced / batched)
   * before play. Pieces are only flagged once StaticFreeze has frozen them (~60 frames in), so the warm frames alone
   * never drew the pre-pass → its instanced variant linked mid-combat (perfbench smoke1). Draws every eligible env
   * mesh once, frozen or not, into the current target; layers are restored to the scan state afterwards.
   */
  warm(renderer, scene, camera, envGroup) {
    if (!this.enabled || !envGroup) return 0;
    { const Ls = this.lights = []; scene.traverse((o) => { if (o.isLight) Ls.push(o); }); }
    const tmp = [];
    envGroup.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.layers.isEnabled(PREPASS_LAYER)) return;
      if (o.userData.prepassMat) { o.layers.enable(PREPASS_LAYER); tmp.push(o); return; }
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (o.onBeforeRender === DEFAULT_OBR && !o.morphTargetInfluences && ms.every(eligibleMaterial)) { o.layers.enable(PREPASS_LAYER); tmp.push(o); }
    });
    const all = [...tmp]; for (let i = 0; i < this.list.length; i += 2) all.push(this.list[i]);
    try { if (all.length) this._draw(renderer, scene, camera, all, 1); } finally { for (const o of tmp) o.layers.disable(PREPASS_LAYER); }
    return tmp.length;
  }

  /** Depth-only draw of the flagged meshes into the current render target (caller cleared it). */
  render(renderer, scene, camera) {
    if (!this.enabled || !this.count) return;
    // same-frame safety: a flagged mesh whose material was swapped since the scan (boss occluder fades, dissolves…)
    // must not write pre-pass depth — it could hide what is behind a now-transparent wall
    const L = this.list;
    for (let i = 0; i < L.length; i += 2) {
      const o = L[i];
      const m = L[i + 1];
      if (o.material === m && o.parent && ((!o.matrixAutoUpdate && !o.parent.matrixAutoUpdate) || o.userData.prepassMat) && (Array.isArray(m) || (!m.transparent && m.depthWrite))) continue;
      o.layers.disable(PREPASS_LAYER); L[i] = L[L.length - 2]; L[i + 1] = L[L.length - 1]; L.length -= 2; i -= 2; this.count--;
    }
    if (!this.count) return;
    this._draw(renderer, scene, camera, L, 2);
  }

  /** Pre-pass material for a mesh: one per program variant (plain / instanced / instanced+colour / batched), so three
   *  never flips a shared material's instancing state per draw (that re-derives the program: getParameters + cache key
   *  join every draw = the #1 per-frame allocator in perfbench alloc, ~100–120 KB/frame with scene.overrideMaterial). */
  _matFor(o) {
    if (o.userData.prepassMat) return o.userData.prepassMat;
    const k = o.isBatchedMesh ? 'batched' : o.isInstancedMesh ? (o.instanceColor ? 'instColor' : 'inst') : 'plain';
    const V = this._variants || (this._variants = { plain: this.material });
    let m = V[k];
    if (!m) { m = V[k] = this.material.clone(); m.name = 'kca-prepass-' + k; }
    return m;
  }

  /** Draw objects list[i] (i += stride) depth-only: materials swapped for the pass, restored after. */
  _draw(renderer, scene, camera, list, stride) {
    const saved = this._saved || (this._saved = []);
    saved.length = 0;
    for (let i = 0; i < list.length; i += stride) { const o = list[i]; saved.push(o.material); o.material = this._matFor(o); if (o.userData.prepassMat) o.updateWorldMatrix(true, false); }
    const mask = camera.layers.mask, bg = scene.background, sau = renderer.shadowMap.autoUpdate, mwa = scene.matrixWorldAutoUpdate;
    camera.layers.set(PREPASS_LAYER);
    const Ls = this.lights || [], lOn = this._lOn || (this._lOn = []);
    lOn.length = 0;
    for (let i = 0; i < Ls.length; i++) { const l = Ls[i]; if (!l.layers.isEnabled(PREPASS_LAYER)) { l.layers.enable(PREPASS_LAYER); lOn.push(l); } }
    scene.background = null; renderer.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false;
    try { renderer.render(scene, camera); } finally {
      for (let i = 0, j = 0; i < list.length; i += stride, j++) list[i].material = saved[j];
      saved.length = 0;
      for (let i = 0; i < lOn.length; i++) lOn[i].layers.disable(PREPASS_LAYER);
      lOn.length = 0;
      camera.layers.mask = mask; scene.background = bg; renderer.shadowMap.autoUpdate = sau; scene.matrixWorldAutoUpdate = mwa;
    }
  }
}
