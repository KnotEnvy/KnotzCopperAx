// Boss encounter: THE WYRM RIDER (stage 3, the eagle's back). A Viper Maiden captain (elite Gen. Oxide, types/viper.js)
// riding a Cinderwyrm (mounts API: game.mounts.spawn('cinderwyrm', { rider: 'viper', riderOpts })): fireball arcs
// (one in flight at a time), bites, rams; knock her off and she fights on foot (and climbs back on if she can).
// The HUD boss bar tracks the captain; the beast is stealable. Showcase: &id=wyrm_rider&scene=fight
import { groupBoss } from './_group.js';
import { bossRim, bossScale } from './_look.js';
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
    if (rider) bossScale(rider, 1.16);   // critic r2: the captain read hero-sized (2.07 m vs Brann 1.97)
    const members = rider ? [rider] : [];
    // boss-only art (viper captain tier + the wyrm): stronger rim so the pair reads over heroes + fire VFX
    for (const a of [rider, mount]) if (a && (a.modelRoot || a.view)) try { bossRim(a.modelRoot || a.view, 1.4); } catch (e) { /* optional */ }
    const G = groupBoss(game, { name: NAME, title: TITLE, typeId: 'cinderwyrm', members, element: 'fire' });
    return {
      lead: G.proxy, actors: members, tokens: [G.token], group: G, mount,
      camera: { wallRight: 0.56 },   // the eagle's head (foreground, right third) hid her in r2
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
