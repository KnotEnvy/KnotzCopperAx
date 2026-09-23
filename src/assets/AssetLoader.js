// AssetLoader: GLB loading with cache + per-instance cloning (SkeletonUtils.clone for skinned models), with
// automatic procedural fallback when a GLB is missing or fails the rig check.
//
// Convention: asset id X → /assets/models/X.glb (override in src/assets/manifest.js).
//   await assets.gltf(id)                     cached GLTF or null (missing/invalid, never throws)
//   await assets.instance(id, { fallback })   { root, animations, source: 'glb'|'placeholder' }
//   await assets.character(def)               rigged humanoid for a hero/enemy def:
//        { root, rig:'humanoid', source, rigInfo, sockets: { R, L }, weapon, weaponL, hipHeight }
//   assets.exists(id)                         Promise<boolean>
// A Blender GLB appearing at /assets/models/hero_brann.glb is picked up automatically on the next load.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import manifest from './manifest.js';
import { buildHumanoid, proportionsFor, REQUIRED_BONES } from './placeholderRig.js';
import { buildWeapon } from './placeholderWeapons.js';
import { RigInfo, attachToSocket } from '../anim/retarget.js';
import { reportError, warnOnce } from '../core/log.js';

export class AssetLoader {
  constructor(game) {
    this.game = game;
    this.loader = new GLTFLoader();
    this.cache = new Map();      // id → Promise<gltf|null>
    this.placeholders = new Map(); // look key → built placeholder prototype
    this.manifest = manifest;
    this.bust = game && game.params && game.params.raw.has('nocache') ? `?v=${Date.now()}` : '';
    /** &placeholder=1 forces procedural characters (readable gameplay captures while a GLB is mid-production). */
    this.forcePlaceholder = !!(game && game.params && game.params.bool && game.params.bool('placeholder'));
  }

  url(id) { const m = this.manifest[id]; return (m && m.url) || `/assets/models/${id}.glb`; }

  /** Fetch + validate + parse a GLB. Missing files (Vite serves index.html → no 'glTF' magic) resolve null. */
  gltf(id) {
    if (!id) return Promise.resolve(null);
    if (this.cache.has(id)) return this.cache.get(id);
    const p = (async () => {
      try {
        const res = await fetch(this.url(id) + this.bust, { cache: 'no-cache' });
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 12) return null;
        const magic = new Uint32Array(buf, 0, 1)[0];
        if (magic !== 0x46546c67) return null; // 'glTF'
        const base = this.url(id).replace(/[^/]*$/, '');
        const gltf = await this.loader.parseAsync(buf, base);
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

  /** Generic instance of a GLB (props, env pieces, weapons). */
  async instance(id, { fallback = null, cloneMaterials = true } = {}) {
    const g = await this.gltf(id);
    if (g) {
      const root = skeletonClone(g.scene);
      if (cloneMaterials) cloneMats(root);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      return { root, animations: g.animations || [], source: 'glb', gltf: g };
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

function cloneMats(root) {
  const map = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const conv = (m) => { if (!map.has(m)) map.set(m, m.clone()); return map.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    o.userData.ownsMaterial = true;
  });
}
