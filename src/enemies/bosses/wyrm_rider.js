// Boss encounter: THE WYRM RIDER (stage 3, the eagle's back). A Viper Maiden captain (elite Gen. Oxide, types/viper.js)
// riding a Cinderwyrm (mounts API: game.mounts.spawn('cinderwyrm', { rider: 'viper', riderOpts })): fireball arcs
// (one in flight at a time), bites, rams; knock her off and she fights on foot (and climbs back on if she can).
// The HUD boss bar tracks the captain; the beast is stealable. Showcase: &id=wyrm_rider&scene=fight
import { groupBoss } from './_group.js';
import { spawnEnemy } from '../spawnEnemy.js';

const NAME = 'The Wyrm Rider', TITLE = 'Captain Sskara of the Cinder Flight';

export default {
  id: 'wyrm_rider',
  name: NAME,
  title: TITLE,
  stage: 'stage3',
  arenaX: 30,
  async encounter(game, ctx = {}) {
    const x = ctx.x ?? 0;
    const vis = game.cameraRig && game.cameraRig.visibleRange ? game.cameraRig.visibleRange(0) : { xMin: x - 9, xMax: x + 9 };
    const two = game.world.query({ kind: 'hero' }).length > 1;
    const riderOpts = { elite: 4, tier: 'captain', hp: two ? 640 : 420 };
    let rider = null, mount = null;
    if (game.mounts && game.mounts.spawn) {
      try { mount = await game.mounts.spawn('cinderwyrm', { x: vis.xMax + 2, z: -0.3, facing: -1, rider: 'viper', riderOpts }); rider = mount && mount.rider; } catch (e) { rider = null; }
    }
    if (!rider) rider = await spawnEnemy(game, 'viper', { x: vis.xMax + 1.5, z: -0.3, facing: -1, ...riderOpts, enterFrom: { x, z: -0.3 } });
    const members = rider ? [rider] : [];
    const G = groupBoss(game, { name: NAME, title: TITLE, typeId: 'cinderwyrm', members, element: 'fire' });
    return {
      lead: G.proxy, actors: members, tokens: [G.token], group: G, mount,
      begin() {
        game.track(G.intro({ focus: rider || { pos: { x, y: 0, z: 0 } }, ticks: 140, announceAt: 70, onBeat(t) {
          if (t === 70 && game.audio && game.audio.play) game.audio.play('roar', { volume: 0.9, pitch: 0.8 });
          if (t === 72 && game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.4);
        } }));
      },
    };
  },
  async create(game, opts = {}) { const enc = await this.encounter(game, opts); enc.begin(); return enc.actors[0]; },
};
