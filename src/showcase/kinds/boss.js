// what=boss&id=<boss id>[&anim=clip][&phase=N] — bosses live in src/enemies/bosses/<id>.js ({ id, name, create(game, opts) → Actor }).
// Until a boss module exists, shows a scaled iron marauder stand-in so the pipeline is testable.
// __KCA.showcase: actor, play(clip), setYaw(deg), clips() (ARCHITECTURE §6).
import { registries } from '../../core/registries.js';

export default {
  id: 'boss',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'morvane';
    ctx.studio({ plinth: { radius: 2.2 } });
    let actor = null;
    const mod = registries.bosses.has(id) ? await registries.bosses.load(id) : null;
    if (mod && mod.create) { actor = await mod.create(game, { x: 0, z: 0, facing: 1, showcase: true, phase: Number(params.get('phase', '1')) }); if (actor && !actor.view.parent) game.world.add(actor); }
    if (!actor) {
      actor = await ctx.enemy('marauder', { x: 0, z: 0, facing: 1, tier: 'iron', puppet: true });
      if (actor) actor.body.scale.setScalar(1.35);
      ctx.label(`boss '${id}' not found — stand-in (known: ${registries.bosses.ids().join(', ') || 'none'})`);
    } else ctx.label(mod.name || id);
    if (actor && actor.fsm && actor.fsm.has('puppet') === false && ctx.puppet) ctx.puppet(actor);
    const H = (actor && actor.height ? actor.height : 2) * (actor ? actor.body.scale.y : 1);
    ctx.orbit({ target: [0, H * 0.5, 0], distance: H * 2.4 + 1.5, height: 0.3, fov: 30 });
    if (actor) { ctx.turntable(actor, params.get('yaw') !== null ? { yaw: Number(params.get('yaw')) } : { speed: 16 }); if (actor.play) actor.play(params.anim || 'idle', { loop: true, fade: 0 }); }
    const charId = actor ? (actor.character || actor.typeId || id) : id;
    ctx.expose({
      actor,
      play: (c, o = {}) => !!(actor && actor.play && actor.play(c, { loop: true, restart: true, fade: 0.1, ...o }) !== false),
      setYaw: (d) => { if (actor) ctx.turntable(actor, { yaw: d }); return d; },
      clips: () => (game.anim ? game.anim.names({ rig: (actor && actor.model && actor.model.rig) || 'humanoid', character: charId }) : []),
    });
  },
};
