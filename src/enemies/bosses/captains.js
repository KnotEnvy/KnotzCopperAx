// Boss encounter: HOLLOW KNIGHT CAPTAINS (stage 2, tortoise-shell shrine). Two elite Hollow Knights (Col. Patina in
// crimson, Gen. Oxide in gold: types/knight.js + ai/behaviours/knight.js — frontal guard, halberd sweeps, counters,
// pincer from both sides) marching in from both flanks as one group boss. Showcase: &id=captains&scene=fight
import { spawnEnemy } from '../spawnEnemy.js';
import { groupBoss } from './_group.js';
import { bossScale } from './_look.js';

const NAME = 'Hollow Knight Captains', TITLE = 'Oathbound of the Drowned Shrine';

export default {
  id: 'captains',
  name: NAME,
  title: TITLE,
  stage: 'stage2',
  arenaX: 40,
  async encounter(game, ctx = {}) {
    const x = ctx.x ?? 0;
    const vis = game.cameraRig && game.cameraRig.visibleRange ? game.cameraRig.visibleRange(0) : { xMin: x - 9, xMax: x + 9 };
    const two = game.world.query({ kind: 'hero' }).length > 1;
    const spec = [
      { tier: 'red', elite: 3, x: vis.xMax + 1.5, to: vis.xMax - 4.3, z: 0.8, facing: -1 },
      { tier: 'gold', elite: 4, x: vis.xMin - 1.5, to: vis.xMin + 4.3, z: -1.0, facing: 1 },
    ];
    const members = [];
    for (const s of spec) {
      const e = await spawnEnemy(game, 'knight', { x: s.x, z: s.z, facing: s.facing, tier: s.tier, elite: s.elite, hp: Math.round((two ? 1.5 : 1) * 190), enterFrom: { x: s.to, z: s.z } });
      if (e) { bossScale(e, 1.15); members.push(e); }   // captains stand a head over the rank-and-file (critic r2)
    }
    const G = groupBoss(game, { name: NAME, title: TITLE, typeId: 'knight', members, element: 'storm' });
    return {
      lead: G.proxy, actors: members, tokens: [G.token], group: G,
      begin() {
        const focus = { pos: { x: (vis.xMin + vis.xMax) / 2, y: 0, z: 0 } };
        game.track(G.intro({ focus, ticks: 150, distance: 13, announceAt: 90, onBeat(t) {
          if (t === 80) for (const m of members) if (m.alive && m.pause) m.pause(50, { anim: 'taunt', face: true });
          if (t === 92 && game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.35);
        } }));
      },
    };
  },
  async create(game, opts = {}) { const enc = await this.encounter(game, opts); enc.begin(); return enc.actors[0]; },
};
