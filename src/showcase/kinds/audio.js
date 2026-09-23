// what=audio — plays every synthesized sound in turn (click/keypress unlocks audio in a normal browser).
export default {
  id: 'audio',
  async setup(ctx) {
    const { game } = ctx;
    ctx.studio({ plinth: false });
    ctx.orbit({ target: [0, 1, 0], distance: 6 });
    const names = [...game.audio.sounds.keys()];
    let i = 0;
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;font:20px "Palatino Linotype",Georgia,serif;letter-spacing:.2em;color:#f0dcb8;pointer-events:none;z-index:6;text-align:center';
    document.body.appendChild(el);
    ctx.every(0.9, () => {
      const n = names[i++ % names.length];
      game.audio.unlock();
      game.audio.play(n);
      el.innerHTML = `AUDIO BANK<br><br>${names.map((x) => (x === n ? `<b style="color:#ffb060">▸ ${x}</b>` : x)).join('<br>')}<br><br><small style="opacity:.6">context: ${game.audio.ctx ? game.audio.ctx.state : 'locked (press a key)'}</small>`;
    });
    ctx.expose({ play: (n) => game.audio.play(n), sounds: () => names });
  },
};
