// HD r34 (HIGH detail only): per-screen UNIQUE set dressing. The Low critics marked "same layout on all 3 screens";
// each screen here gets its own authored clusters (a collapsed lean-to, a spilled cart load, a gutted hut's fallen
// rafters, a toppled store, a stacked crate corner, a fence breach) plus margin stones, all outside the walkable lane
// centre and clear of the gameplay breakables. Pure visuals: no colliders, no gameplay change.
// With builder B's props/stones the pieces are B's (instanced, one draw per piece type); without them (B not delivered
// or failed) the wood/clay pieces are built procedurally in the stage's wood material and the stones reuse the Low kit
// stones, so the fallback still gets unique per-screen clusters. Placement jitter uses a High-only rng.
import * as THREE from 'three';
import { timber, panel, merge, rngFrom, V3 } from './geo.js';
import { terrainH } from './terrain.js';
import { placeMatrix, instanceAll } from './hdKit.js';

// [piece, x, z, yaw, scale, tiltX, tiltZ, dy]  (world x/z; yaw in radians; pieces face +Z = toward the camera)
const CLUSTERS = {
  // Rule: the near verge (z > 2.9, between the fighters and the camera) gets only LOW pieces (beams, planks, shards,
  // tools, sacks, stones); anything upright (fences, crates, barrels) stands on the back verge or by the huts.
  // ---- screen 0 (x -3..16): hut_3 forecourt lean-to, the cart's spilled load, a burnt fence end, tools in front
  s0: [
    ['beam_fallen_a', 3.0, -6.3, 0.42, 1, 0, 0.05], ['beam_fallen_b', 4.1, -6.0, -0.35, 0.9, 0, -0.04],
    ['planks_pile', 6.0, -5.8, 0.3, 0.9], ['sack_a', 6.9, -6.4, 2.1, 1], ['pot_shards', 4.7, -5.4, 1.4, 1],
    ['sack_b', 11.8, -5.95, 1.2, 1], ['sack_a', 12.5, -6.45, -0.6, 0.9], ['crate_c', 15.3, -5.7, 0.5, 1],
    ['tool_spade', 9.4, -4.3, 1.9, 1, 0, 0, 'flat'], ['fence_rail_c', -1.4, -4.45, 0.25, 1],
    ['beam_fallen_b', 1.4, 3.75, 2.9, 0.55], ['tool_rake', 4.7, 4.45, 1.75, 1, 0, 0, 'flat'], ['pot_shards', 2.9, 4.85, 0.5, 0.8],
    ['planks_pile', 10.6, 3.7, 1.9, 0.6],
    ['stone', -1.3, -3.25, 0.4, 0.22], ['stone', 6.3, -3.15, 1.9, 0.16], ['stone', 15.7, 3.15, 2.6, 0.2], ['stone', 9.6, 3.3, 0.8, 0.12],
  ],
  // ---- screen 1 (x 16..36): the gutted hut's fallen rafters and planks, a toppled store, burnt fence ends at the back
  s1: [
    ['beam_fallen_a', 16.3, -5.9, 0.95, 1.1, 0, 0.06], ['beam_fallen_a', 19.0, -6.2, -0.55, 0.95, 0, -0.05],
    ['planks_pile', 20.3, -5.7, 1.1, 1], ['pot_shards', 17.3, -5.3, 2.2, 1],
    ['barrel_broken', 23.7, -5.45, 2.0, 1], ['sack_b', 24.7, -5.95, 0.7, 1], ['crate_b', 22.4, -6.35, 0.3, 1],
    ['tool_spade', 27.0, -8.7, 1.2, 1, 0, 0, 'flat'], ['sack_a', 29.7, -8.95, -0.4, 1],
    ['fence_rail_b', 21.6, -4.1, -0.15, 1, 0, 0.1], ['fence_rail_c', 31.4, -4.25, 2.9, 1],
    ['beam_fallen_b', 32.1, 4.15, 0.25, 0.7], ['planks_pile', 19.6, 3.75, 2.6, 0.6], ['pot_shards', 25.4, 4.25, 1.1, 0.85],
    ['stone', 19.2, -3.3, 0.7, 0.2], ['stone', 25.6, -3.2, 2.2, 0.15], ['stone', 33.8, 3.1, 1.3, 0.22], ['stone', 30.4, -3.4, 0.1, 0.12],
  ],
  // ---- screen 2 (x 36..56): a stacked crate corner by hut_11, a fence breach with a dropped rake, barrels at the back
  s2: [
    ['crate_b', 40.0, -6.05, 0.25, 1], ['crate_c', 40.05, -6.0, -0.2, 0.85, 0, 0, 'stack'], ['planks_pile', 41.5, -5.6, 2.4, 0.9],
    ['fence_rail_c', 37.2, -4.35, 1.4, 1, 0, 0.05], ['tool_rake', 38.1, -4.95, 2.8, 1, 0, 0, 'flat'], ['beam_fallen_b', 51.2, -6.3, 0.3, 1],
    ['barrel_a', 53.2, -5.45, 0.4, 1], ['barrel_broken', 54.5, -5.0, 1.1, 1],
    ['beam_fallen_a', 50.3, 4.3, -0.2, 0.75], ['pot_shards', 49.0, 4.05, 0.9, 0.9], ['sack_b', 52.3, -6.2, 2.5, 0.9],
    ['planks_pile', 44.6, 3.75, 0.6, 0.6],
    ['stone', 43.6, 3.2, 1.0, 0.18], ['stone', 55.1, -3.3, 2.4, 0.2], ['stone', 38.8, -3.2, 0.6, 0.14], ['stone', 46.0, -3.35, 1.7, 0.12],
  ],
};

// Procedural fallback pieces (local frame: origin at ground contact, long axis X). Wood → kmask [char, ember, 0, 1].
function fallbackGeometry(name, rng) {
  const char = (a) => () => [a + rng.next() * 0.2, 0, 0, 1];
  switch (name) {
    case 'beam_fallen_a': case 'beam_fallen_b': {
      const L = name.endsWith('a') ? 2.6 : 1.8, r = name.endsWith('a') ? 0.11 : 0.085;
      return timber(V3(-L / 2, r * 0.9, 0), V3(L / 2, r * 1.1, 0.04), { r, r2: r * 0.85, rng, sides: 6, seg: 3, bow: 0.03, broken: 0.12, mask: (t) => [0.62 + t * 0.35, t > 0.85 ? 0.4 : 0, 0, 1] });
    }
    case 'planks_pile': {
      const parts = [];
      for (let i = 0; i < 4; i++) {
        const g = panel(0.9 + rng.next() * 0.6, 0.045, 0.16 + rng.next() * 0.08, { mask: char(0.3) });
        g.rotateY((rng.next() - 0.5) * 1.1); g.rotateZ((rng.next() - 0.5) * 0.08);
        g.translate((rng.next() - 0.5) * 0.3, 0.025 + i * 0.045, (rng.next() - 0.5) * 0.35); parts.push(g);
      }
      return merge(parts);
    }
    case 'fence_rail_a': case 'fence_rail_b': case 'fence_rail_c': {
      const parts = [timber(V3(-0.9, -0.15, 0), V3(-0.86, name === 'fence_rail_c' ? 0.55 : 1.05, 0.02), { r: 0.065, rng, sides: 5, seg: 2, broken: 0.1, mask: (t) => [0.5 + t * 0.4, 0, 0, 1] })];
      if (name === 'fence_rail_c') parts.push(timber(V3(-0.84, 0.5, 0.06), V3(0.95, 0.04, 0.32), { r: 0.045, rng, sides: 5, seg: 3, broken: 0.08, mask: char(0.7) }));
      else parts.push(timber(V3(-0.88, 0.85, 0.05), V3(0.95, name === 'fence_rail_b' ? 0.35 : 0.8, 0.07), { r: 0.045, rng, sides: 5, seg: 3, bow: 0.04, mask: char(0.4) }));
      return merge(parts);
    }
    default: return null; // sacks, tools, crates, barrels: only with B's pieces
  }
}

function shardsGeometry(rng) {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.LatheGeometry([new THREE.Vector2(0.17, 0.08), new THREE.Vector2(0.24, -0.08), new THREE.Vector2(0.223, -0.08), new THREE.Vector2(0.153, 0.08), new THREE.Vector2(0.17, 0.08)], 7, 0, 1.0 + rng.next() * 0.8);
    g.rotateZ(0.55 + rng.next()); g.rotateY(rng.next() * 6.28); g.translate((rng.next() - 0.5) * 0.6, 0.1, (rng.next() - 0.5) * 0.45); parts.push(g);
  }
  return merge(parts);
}

/** Build the per-screen clusters. propsKit / stonesKit: HdPieces or null; kit: the Low village kit (stones fallback). */
export function buildDressingHd(ctx, { propsKit = null, stonesKit = null, kit, mats, stoneMat = null }) {
  const rng = rngFrom(4441);
  const gnd = ctx.hdGround || terrainH; // D2: the HD lane surface where it exists
  const list = [], stoneList = [], wood = [], clay = [];
  const report = { hd: 0, procedural: 0, skipped: 0 };
  const stoneNames = stonesKit ? stonesKit.names(/^stone_hd_\d+$/) : [];
  for (const items of Object.values(CLUSTERS)) {
    let lastTop = 0;
    for (const [name, x0, z0, yaw0, s0 = 1, tx = 0, tz = 0, mode] of items) {
      const x = x0 + (rng.next() - 0.5) * 0.12, z = z0 + (rng.next() - 0.5) * 0.08, yaw = yaw0 + (rng.next() - 0.5) * 0.15, s = s0 * (0.94 + rng.next() * 0.12);
      if (name === 'stone') {
        if (stoneNames.length) {
          const pc = stonesKit.piece(stoneNames[Math.floor(rng.next() * stoneNames.length)]);
          const k = (2 * s) / Math.max(pc.size.x, pc.size.z, 0.1);
          stoneList.push({ name: pc.name, m: placeMatrix(x, gnd(x, z) - pc.box.max.y * k * 0.12, z, yaw, k, tx, (rng.next() - 0.5) * 0.12) });
          report.hd++;
        } else { stoneList.push({ low: Math.floor(rng.next() * 3), m: placeMatrix(x, gnd(x, z) - s * 0.2, z, yaw, [s * (0.8 + rng.next() * 0.5), s * (0.6 + rng.next() * 0.4), s], tx, 0) }); report.procedural++; }
        continue;
      }
      const dy = mode === 'stack' ? lastTop : 0;
      const pc = propsKit ? propsKit.piece(name) : null;
      if (pc) {
        // 'flat': B's tools stand upright (root at the tine/blade contact): lay them on the ground, thin side up
        const fx = mode === 'flat' ? -Math.PI / 2 + (rng.next() - 0.5) * 0.06 : tx, fy = mode === 'flat' ? Math.min(pc.size.x, pc.size.z) * 0.5 : 0;
        list.push({ name, m: placeMatrix(x, gnd(x, z) + dy + fy, z, yaw, s, fx, tz) });
        lastTop = pc.box.max.y * s; report.hd++;
        continue;
      }
      const m = placeMatrix(x, gnd(x, z) + dy, z, yaw, s, tx, tz);
      if (name === 'pot_shards') { clay.push(shardsGeometry(rng).applyMatrix4(m)); report.procedural++; continue; }
      const g = fallbackGeometry(name, rng);
      if (g) { wood.push(g.applyMatrix4(m)); report.procedural++; } else report.skipped++;
    }
  }
  const out = [];
  // chunked per screen (24 m) so the other screens' clusters are frustum-culled (main and shadow pass)
  if (propsKit && list.length) out.push(...instanceAll(ctx.group, propsKit, list, { name: 'dressingHd', chunk: 24 }));
  if (stonesKit && stoneList.length) out.push(...instanceAll(ctx.group, stonesKit, stoneList.filter((s) => s.name), { name: 'dressingStones', chunk: 24, material: stoneMat || undefined }));
  const lowStones = stoneList.filter((s) => s.low != null);
  if (lowStones.length && kit) {
    for (let v = 0; v < 3; v++) {
      const L = lowStones.filter((s) => s.low === v); if (!L.length) continue;
      const im = new THREE.InstancedMesh(kit.geometries[`stone_${v}`], kit.material, L.length);
      L.forEach((s, i) => im.setMatrixAt(i, s.m));
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'dressingStones';
      ctx.group.add(im); out.push(im);
    }
  }
  const wg = merge(wood);
  if (wg) { const m = new THREE.Mesh(wg, mats.wood); m.castShadow = true; m.receiveShadow = true; m.name = 'dressingWood'; ctx.group.add(m); out.push(m); }
  const cg = merge(clay);
  if (cg) {
    const cm = new THREE.MeshLambertMaterial({ color: '#6e5038', side: THREE.DoubleSide });
    const m = new THREE.Mesh(cg, cm); m.castShadow = true; m.receiveShadow = true; m.name = 'dressingClay'; ctx.group.add(m); out.push(m);
  }
  return { meshes: out, report };
}
