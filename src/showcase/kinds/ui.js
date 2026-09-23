// what=ui&id=<hud|title|select|card|go> — a UI screen in isolation over a stage backdrop.
import { registries } from '../../core/registries.js';
import { HERO_IDS } from '../../core/config.js';

export default {
  id: 'ui',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'hud';
    await ctx.stage(params.get('stage', 'stage1'));
    if (id === 'hud' || id === 'go' || id === 'card') {
      const h1 = await ctx.hero('brann', { x: 2, z: 0, puppet: true, playerIndex: 0 });
      const h2 = await ctx.hero('seraphine', { x: 4, z: 0.8, puppet: true, playerIndex: 1 });
      game.session.join(0, 'brann'); game.session.players[0].actor = h1; game.session.players[0].score = 48250;
      game.session.join(1, 'seraphine'); game.session.players[1].actor = h2; game.session.players[1].score = 12900; game.session.players[1].lives = 2;
      h1.hp = 30; h1.pots = 3; h2.hp = 11; h2.pots = 6;
      ctx.gameCam([h1, h2]);
      game.ui.hud.show(true);
      if (id === 'go') game.ui.go(true);
      if (id === 'card') game.ui.card('STAGE 1', 'Ashen Wilds', 999);
      game.bus.emit('combo', { player: 0, count: 14, rank: 'B', multiplier: 1.5 });
    } else {
      game.cameraRig.focus.set(8, 0, 0);
      game.cameraRig.drama({ distance: 24, height: 7.5, fov: 30, lookHeight: 3.2, in: 0.001, hold: null });
      game.cameraRig.snap();
      const heroes = (await Promise.all(HERO_IDS.map((h) => registries.heroes.load(h)))).filter(Boolean);
      await game.ui.show(id, { heroes, onSelect() {}, onConfirm() {} });
    }
    ctx.label(`ui · ${id}`);
  },
};
