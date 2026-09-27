// Thieves' Night overlay (DOM, in the UI fx layer): hunt timer, steal/recover flashes, CAMP TALLY panel and the
// quiet-camp caption. Uses the game's forged lettering so it reads as part of the UI kit.
import { forge } from '../../../ui/lettering.js';

const CSS = `
.kca-camp{position:absolute;inset:0;pointer-events:none;font-family:"Palatino Linotype","Book Antiqua",Georgia,serif;color:#f0dcb0}
.kca-camp .tm{position:absolute;left:50%;top:calc(96px*var(--uiz,1));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;opacity:0;transition:opacity .3s}
.kca-camp .tm.on{opacity:1}
.kca-camp .tm small{letter-spacing:.35em;font-size:calc(13px*var(--uiz,1));color:#b8a6ff;text-shadow:0 2px 6px #000}
.kca-camp .tm .d svg{height:calc(58px*var(--uiz,1));width:auto;filter:drop-shadow(0 3px 6px #000)}
.kca-camp .tm.low .d{animation:kcaCampPulse .5s infinite alternate}
@keyframes kcaCampPulse{from{transform:scale(1)}to{transform:scale(1.12)}}
.kca-camp .fl{position:absolute;top:calc(150px*var(--uiz,1));font-size:calc(30px*var(--uiz,1));font-weight:700;text-shadow:0 2px 8px #000;animation:kcaCampFl 1.3s ease-out forwards}
.kca-camp .fl.p0{left:12%}.kca-camp .fl.p1{right:12%}
.kca-camp .fl.pot{color:#a8c8ff}.kca-camp .fl.food{color:#b4f090}.kca-camp .fl.lose{color:#ffb0a0;-webkit-text-stroke:1px #5a0a04}
@keyframes kcaCampFl{from{transform:translateY(0);opacity:1}to{transform:translateY(-60px);opacity:0}}
.kca-camp .toast{position:absolute;left:50%;top:32%;transform:translateX(-50%);animation:kcaCampFl 1.4s ease-out forwards}
.kca-camp .toast svg{height:calc(34px*var(--uiz,1))}
.kca-camp .tally{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);opacity:0;transition:all .45s cubic-bezier(.2,1.4,.4,1);
  background:radial-gradient(ellipse at 50% 0%,rgba(60,40,90,.55),rgba(8,6,14,.88) 70%);border:1px solid rgba(200,170,110,.45);border-radius:6px;
  padding:calc(26px*var(--uiz,1)) calc(46px*var(--uiz,1));box-shadow:0 20px 60px rgba(0,0,0,.7),inset 0 0 40px rgba(0,0,0,.6);text-align:center;min-width:calc(460px*var(--uiz,1))}
.kca-camp .tally.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.kca-camp .tally .k svg{height:calc(18px*var(--uiz,1))}.kca-camp .tally .m svg{height:calc(46px*var(--uiz,1))}
.kca-camp .tally .rows{margin-top:calc(14px*var(--uiz,1));display:grid;gap:calc(6px*var(--uiz,1));font-size:calc(19px*var(--uiz,1))}
.kca-camp .tally .row{display:flex;justify-content:space-between;gap:40px;opacity:0;transform:translateX(-12px);transition:all .3s}
.kca-camp .tally .row.on{opacity:1;transform:none}
.kca-camp .tally .row b{color:#ffd88a}.kca-camp .tally .row.bad b{color:#ff8a7a}
.kca-camp .quiet{position:absolute;left:0;right:0;bottom:18%;text-align:center;opacity:0;transition:opacity 1.6s}
.kca-camp .quiet.on{opacity:1}
.kca-camp .quiet svg{height:calc(54px*var(--uiz,1));filter:drop-shadow(0 4px 10px #000)}
.kca-camp .quiet p{margin:calc(12px*var(--uiz,1)) auto 0;font-style:italic;font-size:calc(20px*var(--uiz,1));color:#e8d4b0;text-shadow:0 2px 8px #000;max-width:60%}
`;

export function createCampHud(game) {
  const ui = game.ui;
  const host = (ui && (ui.fxLayer || ui.root)) || document.body;
  if (!document.getElementById('kca-camp-css')) { const s = document.createElement('style'); s.id = 'kca-camp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.className = 'kca-camp'; host.appendChild(el);
  const tm = document.createElement('div'); tm.className = 'tm'; tm.innerHTML = '<small>THIEVES\' NIGHT</small><div class="d"></div>'; el.appendChild(tm);
  const digits = tm.querySelector('.d');
  let shownSec = -1, rowsEl = [], rowT = 0;
  const api = {
    timer(sec) {
      if (sec == null) { tm.classList.remove('on'); return; }
      tm.classList.add('on');
      const s = Math.ceil(sec);
      if (s !== shownSec) { shownSec = s; digits.innerHTML = forge(String(s).padStart(2, '0'), { metal: s <= 5 ? 'ember' : 'gold', track: 8, glint: false }); tm.classList.toggle('low', s <= 5); }
    },
    flash(text, player = 0, kind = null) {
      const f = document.createElement('div');
      f.className = `fl p${player ? 1 : 0} ${kind || (String(text).startsWith('-') ? 'lose' : 'pot')}`;
      f.textContent = String(text).startsWith('-') ? `${text} POTS` : text; el.appendChild(f); setTimeout(() => f.remove(), 1400);
    },
    toast(text) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = forge(text, { metal: 'iron', track: 8 }); el.appendChild(t); setTimeout(() => t.remove(), 1500); },
    tally({ stolen, rows, camp }) {
      const p = document.createElement('div'); p.className = 'tally';
      const line = (k, v, bad = false) => `<div class="row${bad ? ' bad' : ''}"><span>${k}</span><b>${v}</b></div>`;
      const body = [line('Pots stolen in the night', stolen, stolen > 0)];
      for (const r of rows) {
        const who = rows.length > 1 ? `${r.player + 1}P · ` : '';
        body.push(line(`${who}Pots recovered`, `× ${r.recovered}`), line(`${who}Meat taken`, `× ${r.meat}`), line(`${who}Camp bonus`, `+${r.bonus.toLocaleString('en-US')}`));
      }
      p.innerHTML = `<div class="k">${forge(`CAMP ${camp || 1}`, { metal: 'bronze', track: 18 })}</div><div class="m">${forge('THIEVES CAUGHT', { metal: 'gold', track: 12, glint: 2.2 })}</div><div class="rows">${body.join('')}</div>`;
      el.appendChild(p); requestAnimationFrame(() => p.classList.add('on')); setTimeout(() => p.classList.add('on'), 30);
      rowsEl = [...p.querySelectorAll('.row')]; rowT = 0;
    },
    quiet(title, text) {
      const q = document.createElement('div'); q.className = 'quiet';
      q.innerHTML = `${forge(title, { metal: 'copper', track: 14, glint: 3 })}<p>${text}</p>`; el.appendChild(q);
      setTimeout(() => q.classList.add('on'), 30);
    },
    update(dt) {
      if (!rowsEl.length) return;
      rowT += dt;
      rowsEl.forEach((r, i) => r.classList.toggle('on', rowT > 0.35 + i * 0.28));
    },
    hide() { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; },
    dispose() { el.remove(); },
  };
  return api;
}
