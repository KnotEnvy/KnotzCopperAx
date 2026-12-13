// HD r34 (HIGH detail only): Stage 1 grass on High, built with the shared createGrass (render/foliage.js, read-only) and
// stage-local parameters. Low's three layers become six: clumped field with bare patches, denser lane verges, burnt
// stubble rings around the huts, a two-part foreground (tall clumps + low stubble in the gaps) and a thinner far field
// behind the palisade (mostly fog: its budget moves to the verges the camera actually sees). Palette stays inside the
// Low ash/straw tints. Uses its own High-only rng (the stage's main rng sequence is Low's).
import { createGrass } from '../../../render/foliage.js';
import { terrainH, ROAD } from './terrain.js';
import { PALISADE_Z } from './palisade.js';
import { groundZones } from './groundZones.js';
import { fbm2, smooth, rngFrom } from './geo.js';

const ASH_TINTS = ['#ffffff', '#e4e2dc', '#ece0cc', '#c8ccc0', '#b0aa9a', '#9a98a0'];

export function buildGrassHd(ctx, huts, q) {
  const rng = rngFrom(6151);
  const hutDist = (x, z) => huts.reduce((m, h) => Math.min(m, Math.hypot(h.x - x, h.z - z)), 1e9);
  const roadHalf = ROAD.halfWidth - 0.4;
  const burnt = (x, z) => { const b = fbm2(x * 0.08, z * 0.08, 21, 3); return 0.35 + 0.65 * Math.min(1, Math.max(0, (0.72 - b) * 3)); };
  // clumps with bare patches: a sharp threshold on a broad noise (≈ 35 % cover, clear edges) × a finer variation so a
  // clump is several tufts of different heights, not a uniform mat. `lo`/`hi` set the cover.
  const clump = (x, z, sc, seed, lo = 0.47, hi = 0.57) => smooth(lo, hi, fbm2(x * sc, z * sc * 1.3, seed, 3)) * (0.6 + 0.4 * fbm2(x * sc * 3.1, z * sc * 3.4, seed + 7, 2));
  const out = [];
  const y = ctx.hdGround || terrainH; // D2: roots on the HD lane surface where it exists (lips / troughs), else terrainH
  const add = (o) => { const g = createGrass(rng, { y, quality: q, distinctForms: true, ...o }); out.push(g); ctx.group.add(g); return g; };

  // 1. field behind the belt: dense clumps + bare patches (+ a few strays), cut back near the huts (stubble = layer 3)
  add({ x0: -34, x1: 96, z0: -17, z1: -3.4, density: 7.5, height: [0.32, 0.82], width: 0.065, blades: 5, wind: 0.28,
    densityFn: (x, z) => { const hd = hutDist(x, z); return (hd < 3.6 ? 0.06 : 1) * burnt(x, z) * (0.08 + 0.92 * clump(x, z, 0.16, 31, 0.46, 0.56)); },
    base: '#141418', tip: '#6e6c5c', dry: '#80725e', tints: ASH_TINTS });
  // 2. lane verges, both sides: clumps ramping in from the lane edge, bare mud between; the walkable centre stays bare
  add({ x0: -34, x1: 96, z0: -3.4, z1: 3.4, density: 28, height: [0.22, 0.78], width: 0.06, blades: 5, wind: 0.26,
    densityFn: (x, z) => {
      const dz = Math.abs(z - ROAD.z); if (dz < roadHalf) return 0;
      const ramp = 0.3 + 0.7 * smooth(roadHalf, 3.3, dz);
      return ramp * burnt(x, z) * (0.05 + 0.95 * clump(x, z, 0.42, 53));
    },
    base: '#141418', tip: '#6e6c5c', dry: '#80725e', tints: ASH_TINTS });
  // 3. burnt stubble rings around the huts: short charred stalks with ash-grey tips where the field is cut back
  add({ x0: -16, x1: 76, z0: -16, z1: -4, density: 9, height: [0.12, 0.36], width: 0.05, blades: 6, wind: 0.08,
    densityFn: (x, z) => { const hd = hutDist(x, z); return smooth(2.2, 3.0, hd) * (1 - smooth(4.6, 6.0, hd)) * (0.25 + 0.75 * clump(x, z, 0.7, 77, 0.42, 0.58)); },
    base: '#0e0d10', tip: '#5a524c', dry: '#5c4a3a', tints: ['#ffffff', '#d8d0c8', '#bdb4ac', '#a39a94'] });
  // 4a. foreground band: tall clumps (Low's clump field, a little denser and taller where the clump is strong)
  add({ x0: -34, x1: 96, z0: 2.9, z1: 7.5, density: 30, height: [0.24, 0.78], width: 0.067, blades: 6, wind: 0.10, receiveShadow: false,
    densityFn: (x, z) => { const c = groundZones(x, z).clump; return c * (0.75 + 0.25 * c); },
    base: '#18191d', tip: '#8d8870', dry: '#9c8965', tints: ['#ffffff', '#d3ccae', '#a5aaa3', '#bd9673', '#717c75'] });
  // 4b. foreground stubble in the gaps between clumps (short, so the charred bank and debris still read)
  add({ x0: -34, x1: 96, z0: 3.0, z1: 7.5, density: 6, height: [0.07, 0.2], width: 0.055, blades: 5, wind: 0.05, receiveShadow: false,
    densityFn: (x, z) => { const g = groundZones(x, z); return (1 - g.clump) * g.char * 0.8 + (1 - g.clump) * 0.15; },
    base: '#121216', tip: '#4e4840', dry: '#5e5040', tints: ['#ffffff', '#cfc6b8', '#a8a29a'] });
  // 5. far field behind the palisade: thinner than Low (0.45 vs 0.9) and only over the x range any stage camera sees
  //    there (Low: -60..130); it sits in the height fog
  add({ x0: -40, x1: 104, z0: -44, z1: -17, density: 0.45, chunk: 32, height: [0.6, 1.25], blades: 7, width: 0.075, receiveShadow: false,
    densityFn: (x, z) => (Math.abs(z - PALISADE_Z(x)) < 1 ? 0 : 0.9),
    base: '#2a261c', tip: '#8a7644', dry: '#a08a5a' });
  return out;
}
