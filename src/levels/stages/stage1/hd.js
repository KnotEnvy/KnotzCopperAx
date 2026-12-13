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
import { placeStonesHd, placeTreesHd, buildPalisadeHd, buildPalisadeLowWallHd, buildWoodPropsHd, stoneMaterial } from './hdPlace.js';
import { addLaneHd } from './hdLane.js';
import { buildDressingHd } from './hdDressing.js';
import { buildGrassHd } from './hdGrass.js';
import { buildMarginsHd } from './hdMargins.js';
import { buildLookHd, lookMode } from './hdLook.js';

// D2 palisade decision (review: B's stakes CONDITIONAL, the HD watchtower ships either way): 'low' = the Low procedural
// wall + B's tower (SHIPPED: at the game camera on all three screens the Low wall keeps crisp pointed tops with sky gaps,
// B's stakes go hazy and blocky in the fog even when placed densely — D2 notes, panels progress/shots/hd-stage1/D2/
// palisade-*.png); 'hd' = B's stakes, rails and breaches + tower. Test switch (High only): &s1hdPal=hd|low.
const PALISADE = 'low';

// F3 (fix round) light / fire / haze layer (hdLook.js): 'f3' = shipped, 'live' = the board-1 release look (test switch
// &s1hdLook=live|f3). ctx.hdLook tells hdLane / hdPlace which look to build; the look itself is built in dressing() (it
// needs the village kit's sidecar anchors) and updated every frame through update().

const count = (r) => (Array.isArray(r) ? r.length : r ? 1 : 0);

export async function stage1Hd(ctx) {
  const parts = await loadStage1Hd(ctx);
  const palMode = new URLSearchParams(location.search).get('s1hdPal') || PALISADE;
  // one toned clone of B's stone atlas material for every stone / chip of this build (never cached across builds)
  let stoneMat = null;
  if (parts.stones) { const pc = parts.stones.piece(parts.stones.names(/^stone_hd_\d+$/)[0] || ''); if (pc) stoneMat = stoneMaterial(pc.parts[0].material); }
  ctx.hdGround = null; // set by lane(): the HD lane surface height (dressing sits on the real lips / troughs)
  const lookName = lookMode();
  ctx.hdLook = { mode: lookName, on: lookName !== 'live', spots: [] }; // spots: extra hearth-light spots (the watchtower)
  let huts = null, look = null;
  const used = {};
  const rep = { files: parts.report, used, look: { mode: lookName } };
  if (ctx.game) ctx.game.hdStage1 = rep;
  const run = (key, fn) => { const r = fn(); used[key] = r ? `hd (${count(r.meshes || r)} meshes)` : 'procedural'; return r; };
  return {
    parts,
    report: rep,
    palisade: (fx, lightSpots, mats) => parts.palisade && run('palisade', () => (palMode === 'low' && mats
      ? buildPalisadeLowWallHd(ctx, parts.palisade, mats, fx, lightSpots) : buildPalisadeHd(ctx, parts.palisade, fx, lightSpots))),
    trees: (mid, far) => parts.trees && run('trees', () => placeTreesHd(ctx, parts.trees, mid, far)),
    stones: (rocks) => {
      // D2 rut-margin groups (needs the HD lane): clods + grass always, their chips / small stones join B's stone sets
      const mg = ctx.hdGround ? buildMarginsHd(ctx, { ground: ctx.hdGround, q: ctx.quality || {} }) : null;
      if (mg) used.margins = mg.report;
      return parts.stones && run('stones', () => placeStonesHd(ctx, parts.stones, mg && parts.stones ? rocks.concat(mg.rocks) : rocks, { ground: ctx.hdGround, material: stoneMat }));
    },
    props: (mats, fx, rocks, h) => { huts = h; return parts.props && run('props', () => buildWoodPropsHd(ctx, parts.props, mats, fx, rocks, h)); },
    lane: (h) => { huts = h; return parts.lane && run('lane', () => {
      const r = addLaneHd(ctx, parts.lane, h);
      if (r) { ctx.hdGround = r.ground; rep.tune = r.uniforms; rep.groundCoverage = +r.ground.coverage.toFixed(3); }
      return r;
    }); },
    dressing: (kit, mats) => {
      const r = buildDressingHd(ctx, { propsKit: parts.props, stonesKit: parts.stones, kit, mats, stoneMat }); used.dressing = r.report;
      if (ctx.hdLook.on && huts) { look = buildLookHd(ctx, { huts, kit, extraSpots: ctx.hdLook.spots }); if (look) rep.look = look.report; }
      return r;
    },
    update: (dt, t, focusX) => { if (look) look.update(dt, t, focusX); },
    grass: (huts, q) => { const r = buildGrassHd(ctx, huts, q); used.grass = `${r.length} layers`; return r; },
  };
}
