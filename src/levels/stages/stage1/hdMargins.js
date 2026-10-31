// HD r34 D2 (HIGH detail only): rut-margin dressing. At the grazing game camera C's wheel ruts ran nearly straight across
// the frame (orchestrator review). Grouped clods, B's chips and a few small stones on the OUTER rut lips (some tumbled
// into the trough) and burnt verge grass reaching in over the lane margins interrupt those lines. Authored anchors per
// screen (different counts, kinds and sides on each screen); the walkable centre between the ruts stays empty, and no
// group sits on a gameplay breakable or one of C's puddles. Visual only: no colliders, no gameplay change.
// Anchor z = C2's rut lips measured on its height master (progress/tmp/hd-s1-release/anchors.mjs); heights come from the
// lane surface itself (`ground`, hdLane.js), so pieces sit on the lips and in the troughs, never on terrainH.
import * as THREE from 'three';
import { createGrass } from '../../../render/foliage.js';
import { rngFrom, smooth } from './geo.js';
import { placeMatrix } from './hdKit.js';

// [x, z, side (+1 near rut, -1 back rut), kind, size] — z = the rut's OUTER lip (kind 't': the trough floor). Generated
// once from C2's height master with jittered 1.0-2.8 m spacing, per-screen kind orders, ≥ 1.3 m from C2's puddles and
// the gameplay breakables (progress/tmp/hd-s1-release/anchors2.mjs), then frozen here.
//   c = clods + chips · cs = + one small stone (back lips only: never between the fighters and the camera)
//   g = verge grass reaching in over the lip (+ a few clods) · cg = clods + chips + grass
//   k = a broken shoulder: crust slabs tilted on the lip + clods + grass · t = clods / chips tumbled into the trough
export const ANCHORS = {
  s0: [[-3.4, 1.21, 1, 't', 1.2], [-1.3, 1.22, 1, 'c', 1.02], [1.1, 1.23, 1, 'c', 0.82], [3, 1.51, 1, 'c', 1.21], [4.2, 1.68, 1, 'cg', 1.09], [5.8, 1.84, 1, 'k', 1.25], [11.4, 1.99, 1, 'c', 0.97], [-2.5, -1.43, -1, 'k', 1.17], [2.4, -1.34, -1, 'c', 1.22], [3.8, -1.15, -1, 'cs', 0.92], [5.9, -0.92, -1, 'c', 0.99], [11.1, -0.77, -1, 'k', 1.22]],
  s1: [[16.4, 1.25, 1, 'k', 1.25], [22.2, 1.61, 1, 'c', 0.76], [24.1, 1.72, 1, 't', 1.25], [26.3, 2, 1, 'g', 1.16], [15.7, -1.6, -1, 'k', 1.19], [16.9, -1.78, -1, 'c', 0.77], [18, -1.72, -1, 't', 0.97], [20.3, -2.76, -1, 'g', 0.82], [21.5, -1.99, -1, 'cs', 1.12], [29.5, -1.17, -1, 'c', 1.03]],
  s2: [[36.9, 0.88, 1, 'c', 0.85], [38, 1.11, 1, 'g', 1.06], [39.3, 1.43, 1, 'cg', 0.88], [40.5, 1.69, 1, 'k', 1.24], [42.9, 2.12, 1, 'c', 1.2], [45.4, 1.92, 1, 't', 1.21], [36.2, -1.86, -1, 'cg', 0.84], [37.8, -1.63, -1, 'k', 0.81], [41, -1.04, -1, 't', 1.16], [43.5, -1.03, -1, 'g', 1.2], [48.3, -1.64, -1, 'g', 0.78], [50.7, -1.98, -1, 'cg', 1.19]],
};
const CENTRE = [-0.35, 0.7]; // between the wheel ruts: nothing is placed here (and grass never reaches it)

// Angular clay clods: plane-faced lumps (hard creases read at 72 px/m; round bumps read as a zipper), darker at contact.
function clodGeometry(seed) {
  const rng = rngFrom(seed);
  // detail-1 icosahedron (80 faces) jittered per vertex: an irregular broken lump, not a clean gem
  const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.getAttribute('position'), jit = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!jit.has(key)) { const r = 0.7 + rng.next() * 0.55; jit.set(key, [r * (0.9 + rng.next() * 0.2), r * (0.85 + rng.next() * 0.3), r * (0.9 + rng.next() * 0.2)]); }
    const [a, b, c] = jit.get(key);
    p.setXYZ(i, p.getX(i) * a, p.getY(i) * b * 0.55, p.getZ(i) * c);
  }
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y - 0.06, 0); // seat: ~6 % of the unit lump below the surface
  g.computeVertexNormals(); // non-indexed: flat faces
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const f = 0.9 + rng.next() * 0.1;
    for (let k = i; k < i + 3; k++) { const v = f * (0.7 + 0.3 * smooth(-0.02, 0.22, p.getY(k))); col.set([v, v, v], k * 3); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

// Broken crust slabs: thin angular plates (5-7 sided, hard edges) that sit tilted on a rut shoulder.
function slabGeometry(seed) {
  const rng = rngFrom(seed), n = 5 + Math.floor(rng.next() * 3), shape = new THREE.Shape();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (rng.next() - 0.5) * 0.5, r = 0.32 + rng.next() * 0.2; i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.11, bevelEnabled: false }); // already non-indexed: flat faces
  g.rotateX(-Math.PI / 2); g.translate(0, -0.02, 0);
  g.computeVertexNormals();
  const p = g.getAttribute('position'), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = 0.6 + 0.4 * smooth(0, 0.09, p.getY(i)); col.set([v, v, v], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

/** Margin groups → { rocks (extra stone/chip placements for placeStonesHd), meshes }. ground(x, z) = lane height. */
export function buildMarginsHd(ctx, { ground, q }) {
  const rng = rngFrom(8231);
  const rocks = [], clods = [[], [], []], patches = [];
  const free = (x, z) => z < CENTRE[0] || z > CENTRE[1];
  const tone = () => { const t = 0.8 + rng.next() * 0.2; return new THREE.Color(t, t * (0.96 + rng.next() * 0.04), t * (0.9 + rng.next() * 0.08)); };
  const clod = (x, z, s, v = rng.next() < 0.5 ? 0 : 1) => {
    if (!free(x, z)) return;
    const m = placeMatrix(x, ground(x, z) - s * 0.06, z, rng.next() * 6.28, [s * (0.8 + rng.next() * 0.5), s * (0.6 + rng.next() * 0.6), s * (0.8 + rng.next() * 0.5)], (rng.next() - 0.5) * 0.5, (rng.next() - 0.5) * 0.5);
    clods[v].push({ m, c: tone() });
  };
  const chip = (x, z, s, o = {}) => { if (free(x, z)) rocks.push({ x, z, s, yaw: rng.next() * 6.28, sy: 0.4 + rng.next() * 0.6, sx: 0.6 + rng.next() * 0.9, tx: (rng.next() - 0.5) * 0.3, buried: 0.18 + rng.next() * 0.2, margin: true, ...o }); };
  // an ellipse turned ACROSS the lip (rot): a spill from the shoulder into the trough / verge breaks the line; one
  // stretched along it would only bead it
  const scatter = (n, cx, cz, rx, rz, f, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const a = rng.next() * 6.28, d = Math.sqrt(rng.next()), u = Math.cos(a) * rx * d, v = Math.sin(a) * rz * d; f(cx + u * c - v * s, cz + u * s + v * c, i); } };
  for (const list of Object.values(ANCHORS)) for (const [ax, az, side, kind, size] of list) {
    const rx = (0.5 + rng.next() * 0.5) * size, rz = 0.24 * size;
    if (kind === 't') { // tumbled into the trough floor: a short run of clods and chips along the rut
      scatter(Math.round((5 + rng.next() * 4) * size), ax, az, rx * 1.3, 0.07, (x, z) => clod(x, z, (0.05 + rng.next() * 0.08) * size));
      scatter(1 + Math.floor(rng.next() * 3), ax, az, rx, 0.06, (x, z) => chip(x, z, 0.04 + rng.next() * 0.06));
      continue;
    }
    const cz = az + side * 0.12, rot = (rng.next() < 0.5 ? -1 : 1) * (0.5 + rng.next() * 0.6);
    const nClod = kind === 'g' ? 3 + Math.floor(rng.next() * 3) : Math.round((8 + rng.next() * 6) * size);
    scatter(nClod, ax, cz, rx * 0.8, rz * 1.5, (x, z) => clod(x, z, (0.05 + Math.pow(rng.next(), 1.6) * 0.12) * (0.8 + size * 0.25)), rot);
    if (kind === 'k') { // broken shoulder: 2-4 crust slabs tilted on the lip, leaning into the trough
      const n = 2 + Math.floor(rng.next() * 3);
      for (let i = 0; i < n; i++) {
        const x = ax + (i - (n - 1) / 2) * (0.28 + rng.next() * 0.2) * size, z = az + side * (rng.next() - 0.3) * 0.18, s = (0.16 + rng.next() * 0.14) * size;
        if (!free(x, z)) continue;
        clods[2].push({ m: placeMatrix(x, ground(x, z) + 0.005, z, rng.next() * 6.28, [s, s * (0.8 + rng.next() * 0.5), s * (0.7 + rng.next() * 0.5)], side * (0.25 + rng.next() * 0.3), (rng.next() - 0.5) * 0.4), c: tone() });
      }
    }
    if (kind !== 'g') scatter(Math.round((3 + rng.next() * 4) * size), ax, cz + side * 0.08, rx * 0.9, rz * 1.4, (x, z) => chip(x, z, 0.035 + Math.pow(rng.next(), 1.5) * 0.09), rot);
    if (kind === 'cs' && side < 0) chip(ax + (rng.next() - 0.5) * rx, az - 0.2 - rng.next() * 0.25, 0.18 + rng.next() * 0.07, { sy: 0.6 + rng.next() * 0.3, sx: 0.7 + rng.next() * 0.5, buried: 0.22 + rng.next() * 0.1 });
    if (kind === 'g' || kind === 'cg' || kind === 'k' || (kind === 'c' && rng.next() < 0.5)) patches.push([ax + (rng.next() - 0.5) * 0.5, az + side * 0.18, (1.0 + rng.next() * 0.8) * size, 0.55 * size, side]);
  }
  const meshes = [];
  // clods + slabs: three instanced draws (+ shadow); clay tone inside C's belt albedo range, darker at contact
  // clay of C's belt soil (linear albedo ≈ .06: between its median .049 and mean .07) — never paler than the ground
  const mat = new THREE.MeshStandardMaterial({ color: '#48433c', roughness: 0.97, metalness: 0, vertexColors: true });
  mat.name = 's1HdClods';
  const geos = [clodGeometry(9001), clodGeometry(9018), slabGeometry(9035)];
  clods.forEach((list, v) => {
    if (!list.length) { geos[v].dispose(); return; }
    const im = new THREE.InstancedMesh(geos[v], mat, list.length);
    list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, it.c); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.name = v === 2 ? 'marginSlabs' : 'marginClods';
    ctx.group.add(im); meshes.push(im);
  });
  // verge grass reaching in over the lip at the grass anchors (never into the walkable centre); one chunk per screen
  if (patches.length) {
    const g = createGrass(rng, {
      x0: -4, x1: 56, z0: -3.2, z1: 3.2, density: 50, chunk: 20, height: [0.16, 0.58], width: 0.056, blades: 5, wind: 0.14,
      y: ground, quality: q, distinctForms: true,
      densityFn: (x, z) => {
        if (z > CENTRE[0] - 0.45 && z < CENTRE[1] + 0.35) return 0;
        let d = 0;
        for (const [px, pz, rx, rz, side] of patches) {
          if (Math.abs(x - px) > rx * 1.6) continue;
          const u = (x - px) / rx, w = (z - pz) / rz;
          // a tongue, fuller on its verge side, ragged along x so it does not read as a stamped oval
          const rag = 0.75 + 0.25 * Math.sin(x * 7.3 + px) * Math.sin(x * 3.1 - pz * 5.0);
          d = Math.max(d, Math.exp(-(u * u + w * w) * 1.4) * rag * (0.55 + 0.45 * smooth(-0.6, 0.8, w * side)));
        }
        return d;
      },
      base: '#141418', tip: '#6e6c5c', dry: '#80725e', tints: ['#ffffff', '#e4e2dc', '#ece0cc', '#c8ccc0', '#b0aa9a', '#9a98a0'],
    });
    g.name = 'grass'; ctx.group.add(g); meshes.push(g);
  }
  return { rocks, meshes, report: { anchors: Object.values(ANCHORS).reduce((n, l) => n + l.length, 0), clods: clods[0].length + clods[1].length, slabs: clods[2].length, rocks: rocks.length, patches: patches.length } };
}
