// HD r34 (HIGH detail only): Stage 1's HD-only extras → placeable pieces.
//   B: env_stage1_hdx_stones (stone_hd_N, chip_hd_N) · env_stage1_hdx_props (cart, barrel_*, crate_*, fence_rail_*, …)
//      env_stage1_hdx_palisade (stake_N, rail_a/b, breach_debris, watchtower + fx_flame_N empties)
//   C: env_stage1_hdx_lane (one world-placed mesh) · env_stage1_hdx_trees (tree_hd_N, tree_far_hd_N)
// stage1.js calls this only when ctx.detail === 'high'; nothing here runs on Low. An extra that is not in the active HD
// set (manifestHd.js or &hdtry) or that failed to load stays null, and stage1.js builds that part procedurally exactly
// as on Low. Contract (docs/notes/blueprints/stage1_hd.md "Interfaces"): one root node per placeable type, named,
// origin at ground contact, +Y up, metres, facing +Z. A root's translation in the file is layout only (pieces sit side
// by side for previews) and is stripped; its rotation and scale are kept. Non-mesh descendants (e.g. `fx_flame_0`)
// become anchors in the piece's own frame.
// Eviction rule (foundation §2.2): nothing here is cached at module level; pieces live as long as one stage build.
import * as THREE from 'three';

export const HD_IDS = {
  stones: 'env_stage1_hdx_stones', props: 'env_stage1_hdx_props', palisade: 'env_stage1_hdx_palisade',
  lane: 'env_stage1_hdx_lane', trees: 'env_stage1_hdx_trees',
};

/** Load the HD-only extras of the active Stage 1 set → { stones, props, palisade, lane, trees, report }. */
export async function loadStage1Hd(ctx) {
  const assets = ctx.game.assets;
  const info = assets.hdInfo ? assets.hdInfo() : null;
  // Only ids the active set declares: anything else would fall through to a pointless Low-path fetch.
  const listed = new Set(((info && info.current && info.current.items) || []).map((i) => i.id));
  const out = { report: {} };
  await Promise.all(Object.entries(HD_IDS).map(async ([key, id]) => {
    out[key] = null;
    if (!listed.has(id)) { out.report[key] = 'procedural (not in the HD set)'; return; }
    const r = await assets.instance(id, { cloneMaterials: false });
    if (r.source !== 'glb') { out.report[key] = 'procedural (HD file unavailable)'; return; }
    out[key] = new HdPieces(id, r.root);
    out.report[key] = 'hd';
  }));
  return out;
}

const suffix = (n) => { const m = /(\d+)$/.exec(n); return m ? +m[1] : 0; };

export class HdPieces {
  constructor(id, root) {
    this.id = id; this.root = root; this.cache = new Map();
    root.updateMatrixWorld(true);
  }

  /** Names of nodes matching `re`, ordered by their numeric suffix. */
  names(re) {
    const seen = new Set();
    this.root.traverse((o) => { if (o.name && re.test(o.name)) seen.add(o.name); });
    return [...seen].sort((a, b) => suffix(a) - suffix(b) || a.localeCompare(b));
  }

  has(name) { return !!this.piece(name); }

  /** → { name, parts: [{ geometry, material, rel }], anchors: { name: Vector3 }, box: Box3, size: Vector3 } | null */
  piece(name) {
    if (this.cache.has(name)) return this.cache.get(name);
    const node = this.root.getObjectByName(name);
    let pc = null;
    if (node) {
      const t = new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
      const strip = new THREE.Matrix4().makeTranslation(-t.x, -t.y, -t.z);
      const parts = [], anchors = {}, box = new THREE.Box3();
      node.traverse((o) => {
        const rel = strip.clone().multiply(o.matrixWorld);
        if (o.isMesh) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.union(o.geometry.boundingBox.clone().applyMatrix4(rel));
          parts.push({ geometry: o.geometry, material: o.material, rel, name: o.name });
        } else if (o !== node) anchors[o.name] = new THREE.Vector3().setFromMatrixPosition(rel);
      });
      if (parts.length) pc = { name, parts, anchors, box, size: box.getSize(new THREE.Vector3()) };
    }
    this.cache.set(name, pc);
    return pc;
  }

  /** Anchors of a piece whose names match `re` (piece frame). */
  anchors(name, re) { const p = this.piece(name); return p ? Object.entries(p.anchors).filter(([k]) => re.test(k)).sort((a, b) => suffix(a[0]) - suffix(b[0])).map(([, v]) => v) : []; }
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** World matrix for a placed piece: position, yaw (Y), tilts (X then Z, small leans), scale (number or [x, y, z]). */
export function placeMatrix(x, y, z, yaw = 0, scale = 1, tiltX = 0, tiltZ = 0) {
  _e.set(tiltX, yaw, tiltZ, 'YXZ'); _q.setFromEuler(_e);
  if (typeof scale === 'number') _s.set(scale, scale, scale); else _s.set(scale[0], scale[1], scale[2]);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s);
}

/** One InstancedMesh per part of `piece` at the given world matrices (one draw per part, shared atlas material).
 *  o.chunk (m): split the placements into world-x buckets of that width, one InstancedMesh each, so long rows
 *  (the 158 m palisade, stones spread over 180 m) are frustum-culled per stretch instead of drawn whole every frame. */
export function instancePiece(group, piece, matrices, o = {}) {
  if (!piece || !matrices.length) return [];
  if (o.chunk) {
    const buckets = new Map(), out = [];
    matrices.forEach((w, i) => { const k = Math.floor(w.elements[12] / o.chunk); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); });
    for (const idx of buckets.values()) out.push(...instancePiece(group, piece, idx.map((i) => matrices[i]), { ...o, chunk: 0, colors: o.colors ? idx.map((i) => o.colors[i]) : null }));
    return out;
  }
  const out = [], m = new THREE.Matrix4();
  for (const part of piece.parts) {
    const im = new THREE.InstancedMesh(part.geometry, o.material || part.material, matrices.length);
    matrices.forEach((w, i) => im.setMatrixAt(i, m.multiplyMatrices(w, part.rel)));
    if (o.colors) o.colors.forEach((c, i) => im.setColorAt(i, c));
    im.castShadow = o.castShadow !== false; im.receiveShadow = o.receiveShadow !== false;
    im.computeBoundingSphere();
    im.name = o.name || piece.name;
    im.userData.hdPiece = piece.name;
    group.add(im); out.push(im);
  }
  return out;
}

/** Group placements by piece name and instance them: list of { name, m } → meshes. Unknown names are skipped. */
export function instanceAll(group, kit, list, o = {}) {
  const by = new Map();
  for (const it of list) { if (!by.has(it.name)) by.set(it.name, { m: [], c: [] }); const b = by.get(it.name); b.m.push(it.m); b.c.push(it.c || null); }
  const out = [];
  for (const [name, b] of by) {
    const pc = kit.piece(name); if (!pc) continue;
    const colors = b.c.some(Boolean) ? b.c.map((c) => c || new THREE.Color(1, 1, 1)) : null;
    out.push(...instancePiece(group, pc, b.m, { ...o, colors, name: o.name || name }));
  }
  return out;
}
