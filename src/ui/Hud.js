// HUD: per-player panels (DESIGN §7) — portrait medallion, name, LIFE BLOCKS (16 HP each, 3 per life; a smooth
// drain + damage ghost inside each block), numbered MAGIC TIER BOXES that fill with pot icons (DESIGN §2), lives,
// score, the "CONTINUE? 9…0" countdown, and the combo/style counter. Reads game.session (players) and falls back to
// live heroes in showcases. Only touches the DOM when values change.
import { EV } from '../core/EventBus.js';

export const HP_PER_BAR = 16;

export class Hud {
  constructor(ui, layer) {
    this.ui = ui;
    this.game = ui.game;
    this.el = document.createElement('div');
    this.el.className = 'kca-hud';
    layer.appendChild(this.el);
    this.panels = [0, 1].map((i) => this._panel(i));
    this.combos = [0, 1].map((i) => {
      const c = document.createElement('div');
      c.className = 'kca-combo';
      c.style[i === 0 ? 'left' : 'right'] = '96px';
      c.innerHTML = '<span class="n">0</span><span class="l">HITS</span><span class="r"></span>';
      this.el.appendChild(c);
      return { el: c, n: c.querySelector('.n'), r: c.querySelector('.r'), t: 0, count: 0 };
    });
    const bus = this.game.bus;
    this.scope = bus.scope();
    this.scope.on(EV.COMBO, (e) => {
      const c = this.combos[e.player]; if (!c) return;
      c.count = e.count; c.t = 2.5; c.n.textContent = e.count; c.r.textContent = e.rank || '';
      c.el.classList.toggle('on', e.count >= 2);
      if (c.n.animate) c.n.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 140 });
    });
    this.scope.on(EV.COMBO_END, (e) => { const c = this.combos[e.player]; if (c) c.t = Math.min(c.t, 0.6); });
    this.scope.on(EV.MAGIC_SELECT, (e) => { const P = e.hero && this.panels[e.hero.playerIndex]; if (P) { P.state.sel = e.tier; P.state.selT = 1.2; P.state.pots = -1; } });
  }

  _panel(i) {
    const d = document.createElement('div');
    d.className = `kca-pp p${i + 1} empty`;
    d.innerHTML = `<div class="kca-portrait">?</div><div class="kca-pinfo">
      <div class="kca-name"><b>${i === 0 ? '1P' : '2P'}</b><span class="nm">PRESS START</span></div>
      <div class="kca-life"></div>
      <div class="kca-row"><div class="kca-tiers"></div><div class="kca-lives"></div><div class="kca-score">0</div></div></div>
      <div class="kca-continue"><span>CONTINUE?</span><b>9</b></div>`;
    this.el.appendChild(d);
    return {
      el: d, portrait: d.querySelector('.kca-portrait'), name: d.querySelector('.nm'), life: d.querySelector('.kca-life'),
      tiers: d.querySelector('.kca-tiers'), lives: d.querySelector('.kca-lives'), score: d.querySelector('.kca-score'),
      cont: d.querySelector('.kca-continue'), contN: d.querySelector('.kca-continue b'),
      blocks: [], potEls: [], tierEls: [],
      state: { hero: null, hp: -1, ghost: -1, bars: -1, pots: -1, lives: -1, score: -1, cont: -2, sel: 0, selT: 0 },
    };
  }

  show(on) { this.el.classList.toggle('on', !!on); }

  _playerData(i) {
    const s = this.game.session;
    if (s && s.players[i] && s.players[i].active) {
      const p = s.players[i];
      return { hero: p.actor, lives: p.lives, score: p.score, cont: p.continueTimer ?? -1 };
    }
    const h = this.game.world.query({ kind: 'hero', alive: false }).find((x) => x.playerIndex === i);
    if (h) return { hero: h, lives: 3, score: 0, cont: -1 };
    return null;
  }

  /** Build life blocks for a max HP (3 bars normally, 8 in Duel). */
  _buildLife(P, maxHp) {
    const n = Math.max(1, Math.ceil(maxHp / HP_PER_BAR));
    P.life.innerHTML = Array.from({ length: n }, () => '<div class="kca-block"><i class="ghost"></i><i class="fill"></i></div>').join('');
    P.blocks = [...P.life.children].map((b) => ({ ghost: b.children[0], fill: b.children[1], el: b }));
    P.state.bars = n;
  }

  /** Numbered tier boxes; box k holds the pots from tier k's threshold up to the next one (Brann: 2·2·1·1). */
  _buildTiers(P, hero) {
    const th = hero.tierThresholds || [];
    const max = hero.maxPots ?? th[th.length - 1] ?? 0;
    let html = '';
    th.forEach((t, k) => {
      const n = Math.max(1, (k + 1 < th.length ? th[k + 1] : max + 1) - t);
      html += `<div class="kca-tier" data-t="${k + 1}"><em>${k + 1}</em>${'<span class="kca-pot"></span>'.repeat(n)}</div>`;
    });
    P.tiers.innerHTML = html;
    P.tierEls = [...P.tiers.children];
    P.potEls = [...P.tiers.querySelectorAll('.kca-pot')];
  }

  render(dt) {
    for (let i = 0; i < 2; i++) {
      const P = this.panels[i], st = P.state, d = this._playerData(i);
      if (!d || !d.hero) {
        if (st.hero !== null) { P.el.classList.add('empty'); P.name.textContent = 'PRESS START'; P.portrait.textContent = '?'; st.hero = null; P.cont.classList.remove('on'); }
        continue;
      }
      const h = d.hero;
      if (st.hero !== h) {
        st.hero = h; P.el.classList.remove('empty');
        const ui = (h.def && h.def.ui) || {};
        P.el.style.setProperty('--pc', ui.color || '#c8874a');
        P.portrait.textContent = ui.initial || (h.def && h.def.name ? h.def.name[0] : '?');
        P.name.textContent = (h.def && h.def.name ? h.def.name.split(' ')[0] : h.typeId).toUpperCase();
        this._buildLife(P, h.maxHp);
        this._buildTiers(P, h);
        st.hp = -1; st.ghost = Math.max(0, h.hp); st.pots = -1;
      }
      if (Math.ceil(h.maxHp / HP_PER_BAR) !== st.bars) this._buildLife(P, h.maxHp);
      // Life: smooth drain of the fill + a lagging damage ghost (per block).
      const hp = Math.max(0, h.hp);
      st.hp = st.hp < 0 ? hp : st.hp + (hp - st.hp) * Math.min(1, dt * 14);
      st.ghost = st.ghost > st.hp ? Math.max(st.hp, st.ghost - dt * HP_PER_BAR * 0.9) : st.hp;
      for (let b = 0; b < P.blocks.length; b++) {
        const lo = b * HP_PER_BAR;
        const f = Math.max(0, Math.min(1, (st.hp - lo) / HP_PER_BAR)), g = Math.max(0, Math.min(1, (st.ghost - lo) / HP_PER_BAR));
        const B = P.blocks[b];
        B.fill.style.transform = `scaleX(${f.toFixed(3)})`;
        B.ghost.style.transform = `scaleX(${g.toFixed(3)})`;
        B.el.classList.toggle('empty', g <= 0);
      }
      P.life.classList.toggle('low', hp > 0 && hp <= HP_PER_BAR * 0.5);
      // Magic tier boxes.
      if (st.selT > 0) { st.selT -= dt; if (st.selT <= 0) { st.sel = 0; st.pots = -1; } }
      if (h.pots !== st.pots) {
        P.potEls.forEach((p, k) => p.classList.toggle('full', k < h.pots));
        const tier = h.magicTier ? h.magicTier() : 0;
        P.tierEls.forEach((t, k) => { t.classList.toggle('ready', k < tier); t.classList.toggle('sel', st.sel === k + 1); });
        st.pots = h.pots;
      }
      if (d.lives !== st.lives) { P.lives.textContent = `✦ ${Math.max(0, d.lives)}`; st.lives = d.lives; }
      if (d.score !== st.score) { P.score.textContent = String(Math.floor(d.score)).padStart(7, '0'); st.score = d.score; }
      const cont = d.cont >= 0 ? Math.max(0, Math.min(9, Math.ceil(d.cont) - 1)) : -1; // 9 … 0
      if (cont !== st.cont) { P.cont.classList.toggle('on', cont >= 0); if (cont >= 0) P.contN.textContent = String(cont); st.cont = cont; }
    }
    for (const c of this.combos) { if (c.t > 0) { c.t -= dt; if (c.t <= 0) c.el.classList.remove('on'); } }
  }

  dispose() { this.scope.dispose(); this.el.remove(); }
}
