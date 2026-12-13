// AssetLoader: GLB loading with cache + per-instance cloning (SkeletonUtils.clone for skinned models), with
// automatic procedural fallback when a GLB is missing or fails the rig check.
//
// Convention: asset id X → /assets/models/X.glb (override in src/assets/manifest.js).
//   await assets.gltf(id)                     cached GLTF or null (missing/invalid, never throws)
//   await assets.instance(id, { fallback })   { root, animations, source: 'glb'|'placeholder' }
//   await assets.character(def)               rigged humanoid for a hero/enemy def:
//        { root, rig:'humanoid', source, rigInfo, sockets: { R, L }, weapon, weaponL, hipHeight }
//   assets.exists(id)                         Promise<boolean>
// HD r34 (docs/notes/hd-r34/foundation.md): on game.detail === 'high' only, ids in the ACTIVE stage's set of
// src/assets/manifestHd.js resolve to their High-detail files (src/assets/hdTier.js; Low falls back on any failure):
//   assets.loadStageHd(stage, { evict })      Promise<summary> | null   activate + load a stage's HD set
//   assets.sidecar(id, ext) / sidecarUrl(id, ext)   tier-matched sidecar (e.g. env_stage1_kit.json ↔ .hd.json)
//   assets.lowUrl(id) · assets.detail · assets.progress { active, stage, loaded, total, items } · assets.hdInfo()
// On detail 'low' none of it is constructed: same code path, URLs and bytes as before.
// A Blender GLB appearing at /assets/models/hero_brann.glb is picked up automatically on the next load.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import manifest from './manifest.js';
import { buildHumanoid, proportionsFor, REQUIRED_BONES } from './placeholderRig.js';
import { buildWeapon } from './placeholderWeapons.js';
import { RigInfo, attachToSocket } from '../anim/retarget.js';
import { reportError, warnOnce } from '../core/log.js';
import { HdTier, hdOnlyIds } from './hdTier.js';

export class AssetLoader {
  constructor(game) {
    this.game = game;
    this.loader = new GLTFLoader();
    this.cache = new Map();      // id → Promise<gltf|null>
    this.loaded = new Map();     // id → resolved gltf (sync view of `cache`, for releaseGpu)
    this.placeholders = new Map(); // look key → built placeholder prototype
    this.manifest = manifest;
    this.bust = game && game.params && game.params.raw.has('nocache') ? `?v=${Date.now()}` : '';
    /** &placeholder=1 forces procedural characters (readable gameplay captures while a GLB is mid-production). */
    this.forcePlaceholder = !!(game && game.params && game.params.bool && game.params.bool('placeholder'));
    /** HD r34: stage-detail tier ('high' | 'low', core/config.js). The HD tier itself is constructed on 'high' ONLY. */
    this.detail = game && game.detail === 'high' ? 'high' : 'low';
    /** HD r34: pollable HD load progress (bytes; total 0 = unknown). Only ever changes on detail 'high'. */
    this.progress = { active: false, stage: null, loaded: 0, total: 0, items: [] };
    this.hd = null;
    if (this.detail === 'high') { try { this.hd = new HdTier(this); } catch (e) { warnOnce('hd:tier', `high-detail tier unavailable: ${e && e.message}`); } }
    this._hdOnly = this.hd ? null : hdOnlyIds(); // Low: HD-only extras resolve null without a fetch
  }

  url(id) { if (this.hd) { const u = this.hd.url(id); if (u) return u; } return this.lowUrl(id); }
  /** HD r34: the Low-tier url of an asset id (= url(id) before HD r34). */
  lowUrl(id) { const m = this.manifest[id]; return (m && m.url) || `/assets/models/${id}.glb`; }

  /** Fetch + validate + parse a GLB. Missing files (Vite serves index.html → no 'glTF' magic) resolve null. */
  gltf(id) {
    if (!id) return Promise.resolve(null);
    if (this.hd) { const p = this.hd.gltf(id); if (p) return p; } // HD r34: active-stage HD files (High only)
    else if (this._hdOnly && this._hdOnly.has(id)) return Promise.resolve(null);
    return this._gltfLow(id);
  }

  /** The Low-tier GLB path (unchanged by HD r34; also the fallback of a failed HD variant).
   *  catch-up r35: a NETWORK failure (fetch threw, 5xx / 408 / 429, body cut off) is retried twice (0.5 s, 1.5 s) and, if it
   *  still fails, NOT cached — the next gltf(id) (next stage, a continue) tries again instead of a placeholder for the
   *  session. A real miss (404, the SPA's index.html, not a GLB) or a parse failure stays cached as null like before. */
  _gltfLow(id) {
    if (this.cache.has(id)) return this.cache.get(id);
    const p = (async () => {
      try {
        const buf = await fetchRetry(this.lowUrl(id) + this.bust, id);
        if (buf === TRANSIENT) { if (this.cache.get(id) === p) this.cache.delete(id); return null; }
        if (!buf) return null;
        if (buf.byteLength < 12) return null;
        const magic = new Uint32Array(buf, 0, 1)[0];
        if (magic !== 0x46546c67) return null; // 'glTF'
        const base = this.lowUrl(id).replace(/[^/]*$/, '');
        const gltf = await this.loader.parseAsync(buf, base);
        await fitTextures(gltf, textureCap(id, this.game && this.game.quality), id);
        prepSkinnedBounds(gltf.scene);
        this.loaded.set(id, gltf);
        return gltf;
      } catch (e) {
        reportError(`asset:${id}`, e);
        return null;
      }
    })();
    this.cache.set(id, p);
    return p;
  }

  exists(id) { return this.gltf(id).then((g) => !!g); }

  /** HD r34: activate + load a stage's High-detail set (evict: free other stages' HD files first). null on Low or for a
   *  stage without HD files. Progress: game.bus 'assets:progress' + this.progress. */
  loadStageHd(stage, opts) { return this.hd ? this.hd.stage(stage, opts) : null; }

  /** HD r34: tier-matched sidecar url, valid once gltf(id) has settled: the HD sidecar when the HD variant loaded,
   *  else the Low one beside the Low GLB (/assets/models/<id>.<ext>). */
  sidecarUrl(id, ext = 'json') { const u = this.hd ? this.hd.sidecarUrl(id, ext) : null; return u || this.lowUrl(id).replace(/\.glb$/i, '') + '.' + ext; }

  /** HD r34: tier-matched sidecar contents (parsed JSON for *json, else ArrayBuffer); waits for the GLB's tier. */
  async sidecar(id, ext = 'json') {
    const json = /json$/i.test(ext);
    if (this.hd) {
      await this.gltf(id);
      const b = this.hd.sidecarBytes(id, ext);
      if (b) return json ? JSON.parse(new TextDecoder().decode(b)) : b;
    }
    const r = await fetch(this.sidecarUrl(id, ext));
    if (!r.ok) throw new Error(`${id}.${ext}: ${r.status}`);
    return json ? r.json() : r.arrayBuffer();
  }

  /** HD r34: what the HD tier loaded / fell back to / evicted (null on Low). */
  hdInfo() { return this.hd ? this.hd.info() : null; }

  /** HD r34: parse a fetched HD GLB with the same texture cap + skinned-bounds prep as the Low path. */
  async _parseHd(buf, e) {
    const L = await this._hdGltfLoader(buf);
    const gltf = await L.parseAsync(buf, e.url.replace(/[^/]*$/, ''));
    await fitTextures(gltf, e.maxTexture || textureCap(e.id, this.game && this.game.quality), e.id + '.hd');
    prepSkinnedBounds(gltf.scene);
    gltf.kcaTier = 'hd';
    return gltf;
  }

  /** HD r34: GLTFLoader for an HD file — the plain one, or (only when the file uses them, imported lazily on High) one with
   *  KTX2 (KHR_texture_basisu → BC7 on desktop; three's transcoder) and meshopt (EXT_meshopt_compression) decoders. */
  async _hdGltfLoader(buf) {
    let used = [];
    try { const jl = new DataView(buf).getUint32(12, true); used = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))).extensionsUsed || []; } catch (e) { /* parse reports it */ }
    if (!used.includes('KHR_texture_basisu') && !used.includes('EXT_meshopt_compression')) return this.loader;
    if (!this._hdLoader) {
      this._hdLoader = (async () => {
        const [{ KTX2Loader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/KTX2Loader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
        const L = new GLTFLoader(), k = new KTX2Loader();
        if (this.game && this.game.renderer && this.game.renderer.webgl) k.detectSupport(this.game.renderer.webgl);
        L.setKTX2Loader(k); L.setMeshoptDecoder(MeshoptDecoder);
        return L;
      })();
    }
    return this._hdLoader;
  }

  /**
   * Free the GPU copies of the cached GLBs' textures (perf-1650 r4). The cache keeps every GLB for the session (so a
   * retry / next stage never re-fetches), and three keeps a texture on the GPU until texture.dispose(): a 5-stage run
   * therefore piled up every hero / enemy tier / boss atlas it had ever drawn — ~1 GB of RGBA8 + mips (a boss is
   * 3 × 2048² = 64 MB, the Brute Brothers 128 MB), ~600 MB more than one stage needs, on a 4 GB card shared with the
   * desktop and other pages. That overcommit is what turns into multi-second WDDM paging stalls in the later stages of
   * a real-time run. A disposed texture keeps its image (ImageBitmap) and re-uploads by itself the next time a clone
   * draws, so this is safe at any time; call it while nothing is drawn (stage start, before prewarm re-uploads what the
   * stage needs). `keep`: Set of asset ids (or an id predicate) whose textures stay resident.
   * Returns { textures, mb } released.
   */
  releaseGpu({ keep = null } = {}) {
    let n = 0, bytes = 0;
    const seen = new Set();
    for (const [id, g] of this.loaded) {
      if (keep && (typeof keep === 'function' ? keep(id) : keep.has(id))) continue;
      g.scene.traverse((o) => {
        for (const m of o.material ? [].concat(o.material) : []) {
          for (const k in m) {
            const t = m[k];
            if (!t || !t.isTexture || t.isRenderTargetTexture || seen.has(t)) continue;
            seen.add(t);
            const im = t.image; if (im && im.width) bytes += im.width * im.height * 4 * (t.generateMipmaps !== false ? 4 / 3 : 1);
            t.dispose(); n++;
          }
        }
      });
    }
    return { textures: n, mb: Math.round(bytes / 1048576) };
  }

  /** Generic instance of a GLB (props, env pieces, weapons). */
  async instance(id, { fallback = null, cloneMaterials = true } = {}) {
    const g = await this.gltf(id);
    if (g) {
      const root = skeletonClone(g.scene);
      if (cloneMaterials) cloneMats(root);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      return { root, animations: g.animations || [], source: 'glb', gltf: g, tier: g.kcaTier || 'low' };
    }
    const root = fallback ? fallback() : new THREE.Group();
    return { root, animations: [], source: 'placeholder' };
  }

  /**
   * Rigged humanoid for a hero/enemy definition:
   *   def = { id, asset, height, proportions, palette, style, weapon, weaponL }
   */
  async character(def) {
    const assetId = def.asset || `char_${def.id}`;
    const g = this.forcePlaceholder ? null : await this.gltf(assetId);
    let root = null, source = 'placeholder', hipHeight = 1;
    if (g) {
      const missing = REQUIRED_BONES.filter((b) => !g.scene.getObjectByName(b));
      if (missing.length) {
        warnOnce(`rig:${assetId}`, `${assetId}.glb is missing bones [${missing.join(', ')}] — using placeholder rig`);
      } else {
        root = skeletonClone(g.scene);
        cloneMats(root);
        root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
        const m = this.manifest[assetId] || {};
        if (m.scale) root.scale.setScalar(m.scale);
        if (m.yaw) root.rotation.y = (m.yaw * Math.PI) / 180;
        source = 'glb';
      }
    }
    if (!root) {
      // Placeholder builds are cached per look; instances share geometry and get their own materials (hit flash).
      const key = `${assetId}|${def.height}|${JSON.stringify(def.proportions || {})}|${JSON.stringify(def.palette || {})}|${JSON.stringify(def.style || {})}`;
      let proto = this.placeholders.get(key);
      if (!proto) {
        proto = buildHumanoid({
          proportions: proportionsFor(def.height || 1.8, def.proportions || {}),
          palette: def.palette, style: def.style, name: assetId,
        });
        prepSkinnedBounds(proto.root);
        this.placeholders.set(key, proto);
      }
      root = skeletonClone(proto.root);
      cloneMats(root);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.userData.sharedGeometry = true; } });
      hipHeight = proto.hipHeight;
    }
    // Rest info must be captured before any animation touches the bones (it is relative to `root`).
    root.userData.rigKey = `${source}:${assetId}`;
    const rigInfo = RigInfo.of(root);
    if (source === 'glb') hipHeight = rigInfo.hipHeight;

    // Weapons: GLB named in the manifest if present, else the procedural placeholder.
    const man = this.manifest[assetId] || {};
    const weapon = await this.weapon(man.weapon !== undefined ? man.weapon : null, def.weapon);
    const weaponL = def.weaponL ? await this.weapon(man.weaponL || null, def.weaponL) : null;
    const hasEmbeddedWeapon = source === 'glb' && !!root.getObjectByName('weapon');
    if (weapon && !hasEmbeddedWeapon) attachToSocket(rigInfo, 'socket_hand_R', weapon);
    if (weaponL) attachToSocket(rigInfo, 'socket_hand_L', weaponL);
    return {
      root, rig: 'humanoid', source, rigInfo, hipHeight, weapon, weaponL,
      sockets: { R: rigInfo.bones.get('socket_hand_R')?.node || null, L: rigInfo.bones.get('socket_hand_L')?.node || null },
      animations: g ? g.animations : [],
    };
  }

  /** Weapon GLB (grip at origin, blade +Y) or the procedural kind as fallback. */
  async weapon(assetId, kind) {
    if (assetId) {
      const g = await this.gltf(assetId);
      if (g) { const r = skeletonClone(g.scene); cloneMats(r); r.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return r; }
    }
    if (!kind || kind === 'none') return null;
    if (!this.weaponProtos) this.weaponProtos = new Map();
    if (!this.weaponProtos.has(kind)) this.weaponProtos.set(kind, buildWeapon(kind, {}));
    const w = this.weaponProtos.get(kind).clone(true);
    cloneMats(w);
    w.traverse((o) => { if (o.isMesh) o.userData.sharedGeometry = true; });
    return w;
  }
}

// ------------------------------------------------------------------ catch-up r35: fetch retries
const TRANSIENT = Symbol('transient');
const RETRY_MS = [500, 1500];
const transientStatus = (s) => s >= 500 || s === 408 || s === 429;
/** GET → ArrayBuffer; null for a definite miss (404 etc. / an HTML page); TRANSIENT when every attempt hit a network error. */
async function fetchRetry(url, id) {
  for (let i = 0; ; i++) {
    let why = null;
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.ok) {
        if (/text\/html/i.test(res.headers.get('content-type') || '')) return null; // Vite / host SPA fallback: file missing
        try { return await res.arrayBuffer(); } catch (e) { why = e; } // body cut off mid-download
      } else if (!transientStatus(res.status)) return null;
      else why = new Error(`HTTP ${res.status}`);
    } catch (e) { why = e; } // offline, DNS, connection reset
    if (i >= RETRY_MS.length) { warnOnce(`asset-net:${id}`, `${id}: network error after ${i + 1} tries (${(why && why.message) || why}) — will retry on the next load`); return TRANSIENT; }
    await new Promise((r) => setTimeout(r, RETRY_MS[i]));
  }
}

// ------------------------------------------------------------------ perf-1650: texture budget
// Blender exports 2048² albedo/normal/ORM atlases for every character and 1024² for weapons: ~64 MB of VRAM per
// enemy/tier GLB (RGBA8 + mips) and ~1 GB per stage on a 4 GB GTX 1650 Ti, with multi-second driver stalls once VRAM
// overcommits, plus a 60–80 ms upload per atlas on first draw. At game distance a character is ≤ ~350 px tall and
// samples mip 1–2 of a 2K atlas anyway, so capping enemy/mount atlases at 1024 and weapons at 512 is invisible.
// Heroes and bosses keep 2K on High (select-screen / cut-in / boss-intro close-ups). Low halves everything.
// Override per asset with manifest[id].maxTexture.
export function textureCap(id, quality) {
  const low = quality && quality.name === 'low';
  const m = manifest[id];
  if (m && m.maxTexture) return low ? Math.max(256, m.maxTexture >> 1) : m.maxTexture;
  const s = String(id || '');
  let cap = 4096;
  if (/^(hero_|boss_)/.test(s) && !/_(axe|flail|hammer|ball|weapon)/.test(s)) cap = 2048;
  else if (/^(enemy_|mount_)/.test(s)) cap = 1024;
  else if (/^weapon_|^boss_.*_(axe|flail|hammer|ball)/.test(s)) cap = 512;
  if (low) cap = cap >= 4096 ? 2048 : Math.max(256, cap >> 1);
  return cap;
}

// Off-main-thread resize (texResize.worker.js); null when workers are unavailable → main-thread fallback.
let _tw = null, _twSeq = 0; const _twJobs = new Map();
function resizeWorker() {
  if (_tw !== null) return _tw || null;
  try {
    _tw = new Worker(new URL('./texResize.worker.js', import.meta.url), { type: 'module' });
    _tw.onmessage = (e) => { const j = _twJobs.get(e.data.id); if (!j) { if (e.data.out) e.data.out.close(); return; } _twJobs.delete(e.data.id); clearTimeout(j.timer); if (e.data.out) j.res(e.data.out); else j.rej(new Error(e.data.error || 'resize failed')); };
    _tw.onerror = () => { for (const j of _twJobs.values()) { clearTimeout(j.timer); j.rej(new Error('worker error')); } _twJobs.clear(); try { _tw.terminate(); } catch (e) { /* gone */ } _tw = false; };
  } catch (e) { _tw = false; }
  return _tw || null;
}
function resizeOff(im, w, h) {
  const W = typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap ? resizeWorker() : null;
  if (!W) return createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  // catch-up r35: the bitmap is COPIED to the worker, not transferred — a transferred original was detached (0×0) for good
  // when the worker crashed, leaving a texture with no pixels. The caller closes the original once the resized one is back.
  // A worker that never answers (hung) cannot hold the GLB forever either: after 30 s the original is kept.
  return new Promise((res, rej) => {
    const id = ++_twSeq;
    const timer = setTimeout(() => { if (_twJobs.delete(id)) rej(new Error('resize worker timed out')); }, 30000);
    _twJobs.set(id, { res, rej, timer });
    try { W.postMessage({ id, bmp: im, w, h }); } catch (e) { clearTimeout(timer); _twJobs.delete(id); rej(e); }
  });
}

async function fitTextures(gltf, cap, id) {
  if (!cap || typeof createImageBitmap === 'undefined' || !gltf.textures && !gltf.parser) return;
  const texs = new Set();
  gltf.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) for (const k in m) { const t = m[k]; if (t && t.isTexture) texs.add(t); } });
  const bySource = new Map();
  // HD r34: GPU-compressed (KTX2) textures ship at their final size (never in Low files)
  for (const t of texs) { const im = t.image; if (!im || t.isCompressedTexture || !(im.width > cap || im.height > cap)) continue; if (!bySource.has(t.source)) bySource.set(t.source, []); bySource.get(t.source).push(t); }
  await Promise.all([...bySource.entries()].map(async ([src, ts]) => {
    const im = src.data, k = cap / Math.max(im.width, im.height);
    try {
      const bmp = await resizeOff(im, Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k)));
      src.data = bmp; src.needsUpdate = true;
      if (im.close) im.close(); // the worker got a copy (catch-up r35), so the original is still ours to free
    } catch (e) { warnOnce(`texfit:${id}`, `texture downscale failed for ${id}: ${e && e.message}`); } // src.data = the intact original
  }));
}

/** SkinnedMesh.computeBoundingSphere CPU-skins every vertex (5–15 ms per character mesh, on the first frame each
 *  new actor is drawn — three needs it for depth sorting). Characters are never frustum-culled, so a padded
 *  bind-pose sphere is all that is needed; clones inherit it (SkinnedMesh.copy). */
function prepSkinnedBounds(root) {
  root.traverse((o) => {
    if (!o.isSkinnedMesh || o.boundingSphere) return;
    const g = o.geometry; if (!g) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (g.boundingSphere) { o.boundingSphere = g.boundingSphere.clone(); o.boundingSphere.radius *= 1.5; }
  });
}

function cloneMats(root) {
  const map = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const conv = (m) => { if (!map.has(m)) map.set(m, m.clone()); return map.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    o.userData.ownsMaterial = true;
  });
}
