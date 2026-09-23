// what=moveset&id=<hero> — the hero performs its move list against training dummies, driven through the
// real input path (virtual device): light string, heavy, run attack, jump attack, back attack, dodge.
export default {
  id: 'moveset',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'brann';
    await ctx.stage('test');
    const h = await ctx.hero(id, { x: -1.5, z: 0 });
    const dummies = [];
    for (const [x, z] of [[0.2, 0], [1.4, 0.8], [1.6, -0.8]]) { const d = await ctx.enemy('dummy', { x, z, facing: -1 }); if (d) dummies.push(d); }
    ctx.gameCam([h], { lock: [-12, 24] });
    const dev = h.input.virtual;
    const seq = [
      ['light', 0], ['light', 10], ['light', 10], ['wait', 50],
      ['light', 0], ['light', 10], ['heavy', 10], ['wait', 60],
      ['heavy', 0], ['wait', 70],
      ['jump', 0], ['light', 16], ['wait', 60],
      ['light+jump', 0], ['wait', 45],
      ['dodge', 0], ['wait', 40],
      ['back', 0], ['run', 30], ['light', 14], ['wait', 70],
    ];
    let i = 0, wait = 30;
    const home = () => { h.pos.x = -1.5; h.pos.z = 0; h.facing = 1; h.vel.set(0, 0, 0); };
    ctx.every(1 / 60, () => {
      if (wait-- > 0) return;
      const [a, w] = seq[i];
      i = (i + 1) % seq.length;
      if (i === 0) home();
      wait = seq[i][1];
      if (a === 'wait') { wait = w; return; }
      if (a === 'light+jump') { dev.press('light', 3); dev.press('jump', 3); return; }
      if (a === 'back') { h.pos.x = -6; h.prevPos.copy(h.pos); return; }
      if (a === 'run') { dev.press('right', 3); game.after(5, () => dev.hold('right', true)); game.after(28, () => dev.hold('right', false)); return; }
      dev.press(a, 4);
    });
    ctx.label(`${h.def.name} · move list`);
    ctx.expose({ actor: h, dummies });
  },
};
