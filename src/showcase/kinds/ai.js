// what=ai&id=<crowd|tokens|duel> — AI scenarios.
//   crowd:  bot hero vs 5 marauders (token director + circling)
//   tokens: idle god-mode hero vs 6 marauders (see at most 2 attackers at a time)
//   duel:   bot hero vs 1 iron marauder
export default {
  id: 'ai',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'crowd';
    await ctx.stage('test');
    const h = await ctx.hero(params.get('hero', 'brann'), { x: 0, z: 0 });
    h.godMode = id === 'tokens';
    if (id !== 'tokens') game.bots.attach(h, { skill: 0.85 });
    const spots = id === 'duel' ? [[4, 0]] : id === 'tokens' ? [[4, 0.5], [5, -1], [-4, 1], [-5, -0.5], [6, 1.5], [-6, -1.5]] : [[4, 0.5], [5, -1], [-4, 1], [-5, -0.5], [6.5, 1.5]];
    for (const [x, z] of spots) await ctx.enemy('marauder', { x, z, tier: id === 'duel' ? 'iron' : undefined });
    ctx.gameCam([h], { lock: [-12, 24] });
    ctx.label(`ai · ${id}`);
    ctx.expose({ tokens: () => [...game.ai.tokens.byTarget.values()].map((m) => m.size) });
  },
};
