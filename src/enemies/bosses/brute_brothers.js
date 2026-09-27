// Boss encounter: THE BRUTE BROTHERS (stage 1; GA Bad Brothers). Two Ogre Brutes (types/ogre.js + ai/behaviours/ogre.js:
// alternating lead, ground-pound shockwaves, grab-and-toss, dash, the survivor ENRAGES) as one group boss: they wait
// until the grunts are dead (boss wave), stomp in from the right, pound the ground in unison (intro camera + card),
// then share one HUD boss bar; the last KO plays the defeat beat. Art: dedicated boss bodies (types/boss_brute.js:
// GOR the Anvil + MOG the Butcher, blender/build_boss_brutes.py) — the ogre fighter kit with boss-only art. Showcase: /?mode=showcase&what=boss&id=brute_brothers&scene=fight
import { spawnEnemy } from '../spawnEnemy.js';
import { groupBoss } from './_group.js';
import { bossLook, bossRim } from './_look.js';

const NAME = 'The Brute Brothers', TITLE = 'Butchers of the Ashen Wilds';

export default {
  id: 'brute_brothers',
  name: NAME,
  title: TITLE,
  stage: 'stage1',
  arenaX: 46,
  async encounter(game, ctx = {}) {
    const x = ctx.x ?? 0;
    const vis = game.cameraRig && game.cameraRig.visibleRange ? game.cameraRig.visibleRange(0) : { xMin: x - 9, xMax: x + 9 };
    const two = game.world.query({ kind: 'hero' }).length > 1;
    const hp = [290, 330], tiers = ['gor', 'mog'], zs = [0.9, -1.1];
    const members = [];
    for (let i = 0; i < 2; i++) {
      const e = await spawnEnemy(game, 'boss_brute', { x: vis.xMax + 1.8 + i * 1.2, z: zs[i], facing: -1, tier: tiers[i], hp: Math.round(hp[i] * (two ? 1.5 : 1)), group: 'brutes', enterFrom: { x: x - i * 1.6, z: zs[i] } });
      if (e) { bossLook(e.modelRoot || e.view); bossRim(e.modelRoot || e.view, 1.35); members.push(e); }
    }
    const G = groupBoss(game, { name: NAME, title: TITLE, typeId: 'ogre', members, element: 'earth' });
    return {
      lead: G.proxy, actors: members, tokens: [G.token], group: G,
      begin() {
        const focus = { get pos() { const a = members.filter((m) => m.alive); return a.length ? { x: a.reduce((s, m) => s + m.pos.x, 0) / a.length, y: 0, z: 0 } : { x, y: 0, z: 0 }; } };
        game.track(G.intro({ focus, ticks: 170, announceAt: 112, onBeat(t) {
          if (t === 100) for (const m of members) if (m.alive && m.pause) m.pause(50, { anim: 'light_3', face: true });
          if (t === 118) {
            for (const m of members) if (m.alive && game.vfx && game.vfx.spawn) { const p = { x: m.pos.x + m.facing * 1.1, y: 0.02, z: m.pos.z }; game.vfx.spawn('fx_shockwave', { pos: p, radius: 2.6, element: 'earth', dust: true, debris: 10 }); game.vfx.spawn('fx_crack', { pos: p, radius: 1.3, element: 'earth' }); }
            if (game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.7);
          }
        } }));
      },
    };
  },
  async create(game, opts = {}) { const enc = await this.encounter(game, opts); enc.begin(); return enc.actors[0]; },
};
