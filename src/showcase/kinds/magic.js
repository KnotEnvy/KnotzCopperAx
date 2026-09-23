// what=magic&id=<hero>&tier=N — casts the hero's spell at tier N against a group of marauders (repeats).
export default {
  id: 'magic',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'brann';
    const tier = Math.max(1, params.tier || 1);
    await ctx.stage(params.get('stage', 'stage1'));
    const h = await ctx.hero(id, { x: 1, z: 0 });
    h.godMode = true;
    const foes = [];
    const spawnFoes = async () => {
      for (const [x, z] of [[4.5, 0.6], [5.5, -0.9], [6.8, 0.2], [-2.5, 0.8], [8, -1.2]]) {
        const e = await ctx.enemy('marauder', { x, z, facing: -1 });
        if (e) { e.brain = null; foes.push(e); }
      }
    };
    await spawnFoes();
    ctx.gameCam([h], { lock: [-6, 14] });
    const cast = () => h.castMagic(tier);
    ctx.after(0.6, cast);
    ctx.every(7, async () => { for (const f of foes) if (!f.removed) f.remove(); foes.length = 0; await spawnFoes(); ctx.after(0.5, cast); });
    ctx.label(`${h.def.name} · magic tier ${tier}`);
    ctx.expose({ actor: h, cast: (t = tier) => h.castMagic(t) });
  },
};
