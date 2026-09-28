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
  scan(envGroup) {
    let n = 0;
    const list = [];
    envGroup.traverse((o) => {
      if (!(o.isMesh) || o.isSkinnedMesh) return;
      const g = o.geometry;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const ok = o.visible !== false && o.matrixAutoUpdate === false && o.parent && o.parent.matrixAutoUpdate === false && g && !(g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position.length)
        && o.onBeforeRender === DEFAULT_OBR && !o.morphTargetInfluences && ms.every(eligibleMaterial);
      if (ok) { o.layers.enable(PREPASS_LAYER); n++; list.push(o, o.material); } else o.layers.disable(PREPASS_LAYER);
    });
    this.count = n; this.list = list;
    return n;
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
      if (o.material === m && o.parent && !o.matrixAutoUpdate && !o.parent.matrixAutoUpdate && (Array.isArray(m) || (!m.transparent && m.depthWrite))) continue;
      o.layers.disable(PREPASS_LAYER); L[i] = L[L.length - 2]; L[i + 1] = L[L.length - 1]; L.length -= 2; i -= 2; this.count--;
    }
    if (!this.count) return;
    const mask = camera.layers.mask, bg = scene.background, om = scene.overrideMaterial, sau = renderer.shadowMap.autoUpdate, mwa = scene.matrixWorldAutoUpdate;
    camera.layers.set(PREPASS_LAYER);
    scene.background = null; scene.overrideMaterial = this.material; renderer.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false;
    try { renderer.render(scene, camera); } finally {
      camera.layers.mask = mask; scene.background = bg; scene.overrideMaterial = om; renderer.shadowMap.autoUpdate = sau; scene.matrixWorldAutoUpdate = mwa;
    }
  }
}
