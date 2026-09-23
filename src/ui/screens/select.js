// Character select (stub). Each player moves a cursor independently; P2 drops in by pressing start/light.
// opts: { heroes: [def...], onConfirm([{ player, heroId }]) , onCursor(player, heroId) }
export default {
  id: 'select',
  create(ui, opts = {}) {
    const heroes = opts.heroes || [];
    const el = document.createElement('div');
    el.className = 'kca-select';
    el.innerHTML = `<h1>CHOOSE YOUR CHAMPION</h1><div class="kca-cards">${heroes.map((h) => `
      <div class="kca-hcard" style="--pc:${(h.ui && h.ui.color) || '#c8874a'}"><span class="who"></span><h2>${h.name}</h2><h3>${h.title || ''}</h3>
      <p>${(h.ui && h.ui.blurb) || ''}</p><div class="tags">${(h.magic && h.magic.element || '').toUpperCase()} MAGIC · ${h.magic ? h.magic.maxTier : 0} LEVELS</div></div>`).join('')}</div>
      <div class="kca-hint">◂ ▸ CHOOSE · LIGHT / START CONFIRM · 2P PRESS START TO JOIN</div>`;
    const cards = [...el.querySelectorAll('.kca-hcard')];
    const cur = [{ i: 0, joined: true, locked: false }, { i: Math.min(1, heroes.length - 1), joined: false, locked: false }];
    const paint = () => cards.forEach((c, k) => {
      const p1 = cur[0].joined && cur[0].i === k, p2 = cur[1].joined && cur[1].i === k;
      c.classList.toggle('p1', p1); c.classList.toggle('p2', p2);
      c.querySelector('.who').textContent = [p1 ? (cur[0].locked ? '1P ✓' : '1P') : '', p2 ? (cur[1].locked ? '2P ✓' : '2P') : ''].filter(Boolean).join(' ');
    });
    paint();
    const done = () => {
      const picks = cur.map((c, p) => (c.joined ? { player: p, heroId: heroes[c.i].id } : null)).filter(Boolean);
      if (opts.onConfirm) opts.onConfirm(picks);
    };
    return {
      el,
      onAction(player, action) {
        const c = cur[player];
        if (!c.joined) { if (action === 'start' || action === 'light') { c.joined = true; paint(); } return true; }
        if (c.locked) return true;
        if (action === 'left') c.i = (c.i + heroes.length - 1) % heroes.length;
        else if (action === 'right') c.i = (c.i + 1) % heroes.length;
        else if (action === 'light' || action === 'start' || action === 'jump') {
          c.locked = true;
          if (cur.every((x) => !x.joined || x.locked)) ui.game.after(21, done); // sim clock (deterministic in captures)
        }
        if (opts.onCursor) opts.onCursor(player, heroes[c.i].id);
        paint();
        return true;
      },
    };
  },
};
