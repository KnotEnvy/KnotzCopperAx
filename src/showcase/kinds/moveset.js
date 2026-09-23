// what=moveset&id=<hero> — the hero performs its move list against training dummies, driven through the
// real input path (virtual device): light string, heavy, charged heavy (L3), air slam, close string + THROW,
// run attack, jump attack, back attack, dodge.
export default {
  id: 'moveset',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'brann';
    await ctx.stage('test');
    const h = await ctx.hero(id, { x: -1.5, z: 0 });
    const dummies = [];
    const spots = [[0.2, 0], [1.4, 0.8], [1.6, -0.8]];
    for (const [x, z] of spots) { const d = await ctx.enemy('dummy', { x, z, facing: -1 }); if (d) { d.home = { x, z }; dummies.push(d); } }
    ctx.gameCam([h], { lock: [-12, 24] });
    const dev = h.input.virtual;
    const seq = [
      ['light', 0], ['light', 10], ['light', 10], ['wait', 50],
      ['light', 0], ['light', 10], ['heavy', 10], ['wait', 60],
      ['heavy', 0], ['wait', 70],
      ['charge', 0], ['wait', 110],
      ['jump', 0], ['light', 16], ['wait', 60],
      ['jump', 0], ['heavy', 16], ['wait', 80],
      ['near', 0], ['light', 4], ['light', 10], ['light', 10], ['light', 10], ['throw', 8], ['wait', 90], ['reset', 0],
      ['light+jump', 0], ['wait', 45],
      ['dodge', 0], ['wait', 40],
      ['back', 0], ['run', 30], ['light', 14], ['wait', 70],
    ];
    let i = 0, wait = 30;
    const home = () => { h.pos.x = -1.5; h.pos.z = 0; h.facing = 1; h.vel.set(0, 0, 0); };
    const resetDummies = () => { for (const d of dummies) { if (d.fsm.is('grabbed', 'thrown')) continue; d.pos.set(d.home.x, 0, d.home.z); d.prevPos.copy(d.pos); d.vel.set(0, 0, 0); d.facing = -1; } };
    ctx.every(1 / 60, () => {
      if (wait-- > 0) return;
      const [a, w] = seq[i];
      i = (i + 1) % seq.length;
      if (i === 0) home();
      wait = seq[i][1];
      if (a === 'wait') { wait = w; return; }
      if (a === 'light+jump') { dev.press('light', 3); dev.press('jump', 3); return; }
      if (a === 'back') { h.pos.x = -6; h.prevPos.copy(h.pos); return; }
      if (a === 'near') { resetDummies(); h.pos.x = -0.5; h.pos.z = 0; h.facing = 1; h.prevPos.copy(h.pos); return; }
      if (a === 'reset') { resetDummies(); home(); return; }
      if (a === 'charge') { dev.press('heavy', 84); return; } // hold past charge level 3
      if (a === 'throw') { dev.hold('left', true); game.after(1, () => dev.press('light', 3)); game.after(12, () => dev.hold('left', false)); return; } // aim behind
      if (a === 'run') { dev.press('right', 3); game.after(5, () => dev.hold('right', true)); game.after(28, () => dev.hold('right', false)); return; }
      dev.press(a, 4);
    });
    ctx.label(`${h.def.name} · move list`);
    ctx.expose({ actor: h, dummies });
  },
};
