// End-of-game YOUR STRENGTH / CLASS screen (DESIGN §7, after GA's ranking): a parchment ledger with score and
// deaths per stage, the strength formula and value, and the class ladder (A+++ … F) with a joke "percent of players"
// column; a sword cursor slides down the ladder to your class; PERFECT! stamps for a no-death clear.
// 2P runs show each player in turn. opts: { run (RunStats.run), players: [0,1], heroes: {0:'brann'}, onDone() }
import { forge } from '../lettering.js';
import { sword, rule } from '../art.js';
import { h, fmt, CONFIRM } from '../widgets.js';
import { strength, CLASSES } from '../../game/RunStats.js';

// Ledger labels: the arcade stage number (1–5; Thieves' Night camps are named, not numbered) + the stage's short name.
const STAGE_NAMES = { 1: 'Ashen Wilds', 2: 'Shellback Crossing', 3: 'Eaglespine Skies', 4: 'Serpent Keep Gates', 5: 'Throne of Coils' };

export default {
  id: 'ranking',
  create(ui, opts = {}) {
    const run = opts.run || { stages: [] };
    const players = (opts.players && opts.players.length ? opts.players : [0]);
    const el = h('<div class="kca-rank"></div>');
    let idx = 0, t = 0, finished = false, S = null, cur = null, meRow = null, perf = null, curY = 20;
    const render = () => {
      const p = players[idx];
      S = strength(run, p);
      // The ledger formula shows the RAW kill value and the division, so the worked line agrees with the number shown (r7: it used to print the
      // already-divided value, "30 + 164 = 194, ÷ 5", while STRENGTH said 194).
      let kv = 0; for (const r of run.stages) { const P = r.players && r.players[p]; if (P && P.active) kv += P.killValue * (r.num || (r.id === 'bonus' ? 0.5 : 1)); }
      let kvShown = Math.round(kv); const dv = S.deaths + 1;
      if (Math.round(30 + kvShown / dv) !== S.value) kvShown = (S.value - 30) * dv;
      const rows = S.rows.map((r) => `<tr><td><span class="sn${r.num ? '' : ' camp'}">${r.num || '·'}</span>${r.id === 'bonus' ? 'Thieves’ Night' : STAGE_NAMES[r.num] || `Stage ${r.num || r.id}`}</td><td>${fmt(r.score)}</td><td>${r.kills}</td><td>${r.deaths}</td></tr>`).join('');
      const tot = S.rows.reduce((a, r) => ({ s: a.s + r.score, k: a.k + r.kills, d: a.d + r.deaths }), { s: 0, k: 0, d: 0 });
      const hero = (opts.heroes && opts.heroes[p]) || '';
      el.innerHTML = `<div class="sheet kca-parch">
        <div><h2>${forge('YOUR STRENGTH', { metal: 'bronze', track: 14 })}</h2>
          <div style="text-align:center;margin:-4px 0 10px;font-variant:small-caps;letter-spacing:.3em;color:#6a3c14">${players.length > 1 ? `${p + 1}P · ` : ''}${hero}</div>
          <table><thead><tr><th>Stage</th><th>Score</th><th>Kills</th><th>Deaths</th></tr></thead><tbody>${rows || '<tr><td colspan="4">— no stages —</td></tr>'}
          <tr class="tot"><td>Total</td><td>${fmt(tot.s)}</td><td>${tot.k}</td><td>${tot.d}</td></tr></tbody></table>
          <div class="strength">${forge(String(S.value), { metal: 'copper', track: 6 })}<span class="cap">Strength</span></div>
          <div class="formula"><b>Strength</b> = 30 + (stage-weighted kill value ÷ (deaths + 1))<br>this run: 30 + ${fmt(kvShown)} ÷ ${dv} = <b>${S.value}</b> · ${S.deaths} death${S.deaths === 1 ? '' : 's'}<br>later stages weigh more · ring-out kills count ×2</div></div>
        <div><h2>${forge('CLASS', { metal: 'bronze', track: 14 })}</h2>
          <div style="position:relative"><table class="kca-ladder"><thead><tr><th>Class</th><th style="text-align:left">Title</th><th>Players</th></tr></thead><tbody>
          ${CLASSES.map((c) => `<tr class="${c.id === S.cls.id ? 'me' : ''}" data-c="${c.id}"><td class="c">${c.id}</td><td class="t">${c.title}</td><td>${c.pct}%</td></tr>`).join('')}</tbody></table>
          <div class="cur">${sword({ size: 54 })}</div></div>
          <div class="verdict">Your class <b>${S.cls.id}</b> · ${S.cls.title}</div></div>
        <div class="foot${S.perfect ? ' has-perfect' : ''}">${S.perfect
          ? `${rule({ width: 340 })}<div class="perfect"><div class="seal">${forge('PERFECT!', { metal: 'ember', track: 8, glint: 1.4 })}<small>no life lost · the realm remembers</small></div></div>${rule({ width: 340 })}`
          : rule({ width: 700 })}</div></div>`;
      cur = el.querySelector('.cur'); meRow = el.querySelector('tr.me'); perf = el.querySelector('.perfect');
      cur.style.top = '20px'; curY = 20; cur.dataset.arrived = '';
      t = 0;
    };
    render();
    if (opts.t0) t = Math.min(opts.t0, 8); // showcase: preview a later moment
    const fit = () => { const sh = el.querySelector('.sheet'); if (!sh) return; const z = ui.zoom || 1; const k = Math.min(1, (innerWidth / z - 40) / 1180, (innerHeight / z - 72) / (sh.offsetHeight || 700)); sh.style.setProperty('--fit', k.toFixed(3)); };
    requestAnimationFrame(fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); // metrics change once the bundled face lands
    const next = () => {
      if (idx < players.length - 1) { idx++; render(); requestAnimationFrame(fit); return; }
      if (finished) return; finished = true; if (opts.onDone) opts.onDone();
    };
    return {
      el, get result() { return S; },
      update(dt) {
        if (finished) return;
        t += Math.min(dt, 0.5);
        if (t < 1) fit();
        // The sword slides to the awarded row on the UI clock (a CSS transition ran on wall time, so a frame-stepped capture caught it half way
        // down beside row A while the highlighted row and caption said F). The target is re-read every frame so late font / fit layout shifts follow.
        if (t > 0.4 && meRow && cur) {
          const goal = meRow.offsetTop + meRow.offsetHeight / 2 - 13;
          curY += (goal - curY) * Math.min(1, Math.min(dt, 0.5) * 7);
          if (Math.abs(goal - curY) < 0.6) { curY = goal; cur.dataset.arrived = '1'; }
          cur.style.top = `${curY.toFixed(1)}px`;
        }
        if (t > 1.4 && S && S.perfect && perf && !perf.classList.contains('on')) perf.classList.add('on');
        if (t > 9) next();
      },
      onAction(player, action) { if (CONFIRM.includes(action) && t > 0.8) next(); return true; },
    };
  },
};
