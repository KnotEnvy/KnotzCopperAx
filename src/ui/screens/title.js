// Title screen (stub by foundation; UI agent elevates). Logo + PRESS START, then a small mode menu.
// opts: { onSelect(mode) } where mode ∈ 'arcade' | 'duel' | 'options'
export default {
  id: 'title',
  create(ui, opts = {}) {
    const el = document.createElement('div');
    el.className = 'kca-title';
    el.innerHTML = `<div class="kca-logo">KNOTZ COPPER AX<small>A LEGEND REFORGED</small></div>
      <div class="kca-press">PRESS START</div>
      <div class="kca-menu" style="display:none"><div data-m="arcade">ARCADE</div><div data-m="duel">DUEL</div><div data-m="options">OPTIONS</div></div>
      <div class="kca-copy">© 2026 KNOTZ · 1–2 PLAYERS</div>`;
    const press = el.querySelector('.kca-press'), menu = el.querySelector('.kca-menu');
    const items = [...menu.children];
    let stage = 'press', sel = 0;
    const paint = () => items.forEach((d, i) => d.classList.toggle('sel', i === sel));
    return {
      el,
      onAction(player, action) {
        if (stage === 'press') {
          if (['start', 'light', 'jump'].includes(action)) { stage = 'menu'; press.style.display = 'none'; menu.style.display = 'flex'; paint(); }
          return true;
        }
        if (action === 'up') { sel = (sel + items.length - 1) % items.length; paint(); }
        else if (action === 'down') { sel = (sel + 1) % items.length; paint(); }
        else if (['start', 'light', 'jump'].includes(action)) { if (opts.onSelect) opts.onSelect(items[sel].dataset.m, player); }
        return true;
      },
    };
  },
};
