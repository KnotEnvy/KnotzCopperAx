// HD r34: Stage 1's High-detail scene layer — the single entry stage1.js imports DYNAMICALLY and only when
// ctx.detail === 'high' (Low never fetches or evaluates any stage1/hd*.js module). Notes + hand-off:
// docs/notes/hd-r34/stage1-D-composition.md.
//
//   const hd = ctx.detail === 'high' ? await import('./stage1/hd.js').then((m) => m.stage1Hd(ctx)) : null;
//   if (!(hd && hd.palisade(fx, lightSpots))) buildPalisade(...);   // HD pieces when delivered, else the Low build
//
// Each part method returns a truthy result when it placed the HD version, or a falsy one when the HD file is missing or
// lacks the pieces it needs (the caller then builds the procedural Low version exactly as on Low). Set dressing and
// grass always run on High (they have procedural fallbacks of their own). The report lands in game.hdStage1.
import { loadStage1Hd } from './hdKit.js';
import { placeStonesHd, placeTreesHd, buildPalisadeHd, buildWoodPropsHd } from './hdPlace.js';
import { addLaneHd } from './hdLane.js';
import { buildDressingHd } from './hdDressing.js';
import { buildGrassHd } from './hdGrass.js';

const count = (r) => (Array.isArray(r) ? r.length : r ? 1 : 0);

export async function stage1Hd(ctx) {
  const parts = await loadStage1Hd(ctx);
  const used = {};
  const rep = { files: parts.report, used };
  if (ctx.game) ctx.game.hdStage1 = rep;
  const run = (key, fn) => { const r = fn(); used[key] = r ? `hd (${count(r.meshes || r)} meshes)` : 'procedural'; return r; };
  return {
    parts,
    report: rep,
    palisade: (fx, lightSpots) => parts.palisade && run('palisade', () => buildPalisadeHd(ctx, parts.palisade, fx, lightSpots)),
    trees: (mid, far) => parts.trees && run('trees', () => placeTreesHd(ctx, parts.trees, mid, far)),
    stones: (rocks) => parts.stones && run('stones', () => placeStonesHd(ctx, parts.stones, rocks)),
    props: (mats, fx, rocks, huts) => parts.props && run('props', () => buildWoodPropsHd(ctx, parts.props, mats, fx, rocks, huts)),
    lane: (huts) => parts.lane && run('lane', () => addLaneHd(ctx, parts.lane, huts)),
    dressing: (kit, mats) => { const r = buildDressingHd(ctx, { propsKit: parts.props, stonesKit: parts.stones, kit, mats }); used.dressing = r.report; return r; },
    grass: (huts, q) => { const r = buildGrassHd(ctx, huts, q); used.grass = `${r.length} layers`; return r; },
  };
}
