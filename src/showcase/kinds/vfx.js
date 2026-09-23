// what=vfx&id=<effect>[&every=seconds][&level=light|heavy][&stage=test] — fires the effect repeatedly at centre.
import { registries } from '../../core/registries.js';

export default {
  id: 'vfx',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'hit_spark';
    await ctx.stage(params.get('stage', 'test'));
    game.renderer.lighting.apply({ ...game.renderer.lighting.preset, exposure: 0.8 });
    ctx.orbit({ target: [0, 1, 0], distance: 6.5, height: 0.6, fov: 30 });
    let n = 0;
    const fire = () => {
      n++;
      const level = params.get('level') || (n % 2 ? 'light' : 'heavy');
      game.vfx.spawn(id, { point: { x: 0, y: 1.1, z: 0 }, pos: { x: 0, y: 0, z: 0 }, dir: n % 4 < 2 ? 1 : -1, level, element: ['earth', 'fire', 'storm'][n % 3], power: 1 + (n % 4), amount: 1.2 });
    };
    ctx.after(0.1, fire);
    ctx.every(Number(params.get('every', '0.8')), fire);
    ctx.label(`vfx · ${id} (${registries.effects.ids().join(' · ')})`);
    ctx.expose({ fire, effects: () => registries.effects.ids() });
  },
};
