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
.kca-camp .wp{position:absolute;transform:translate(-50%,-100%);font-size:calc(34px*var(--uiz,1));font-weight:900;letter-spacing:.04em;white-space:nowrap;text-shadow:0 3px 0 #1a0c04,0 0 12px #000;-webkit-text-stroke:1.5px #1a0c04;animation:kcaCampWp .9s cubic-bezier(.2,1.6,.4,1) forwards}
.kca-camp .wp small{display:block;font-size:.5em;letter-spacing:.2em;text-align:center}
.kca-camp .wp.pot{color:#bcd8ff}.kca-camp .wp.food{color:#c8f49a}.kca-camp .wp.lose{color:#ff9a86}.kca-camp .wp.taunt{color:#ffe08a;font-size:calc(24px*var(--uiz,1))}
@keyframes kcaCampWp{0%{transform:translate(-50%,-60%) scale(.3) rotate(-8deg);opacity:0}18%{transform:translate(-50%,-100%) scale(1.25) rotate(4deg);opacity:1}35%{transform:translate(-50%,-105%) scale(1) rotate(0)}80%{opacity:1}100%{transform:translate(-50%,-135%) scale(.95);opacity:0}}
.kca-camp .toast{position:absolute;left:50%;top:32%;transform:translateX(-50%);animation:kcaCampFl 1.4s ease-out forwards}
.kca-camp .toast svg{height:calc(34px*var(--uiz,1))}
.kca-camp .veil{position:absolute;inset:0;background:radial-gradient(ellipse 38% 48% at 50% 50%,rgba(6,4,12,.78),rgba(6,4,12,.5) 70%,rgba(4,3,8,.28) 100%);opacity:0}
.kca-camp .tally{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);opacity:0;
  background:linear-gradient(180deg,#221a2e 0%,#130e1a 38%,#0c0910 100%);border:2px solid #7a6038;border-radius:6px;
  outline:1px solid rgba(255,216,138,.18);outline-offset:-7px;
  padding:calc(24px*var(--uiz,1)) calc(40px*var(--uiz,1)) calc(22px*var(--uiz,1));box-shadow:0 24px 70px #000,inset 0 1px 0 rgba(255,220,150,.25),inset 0 0 50px rgba(0,0,0,.7);text-align:center;min-width:calc(520px*var(--uiz,1))}
.kca-camp .tally .k svg{height:calc(18px*var(--uiz,1))}.kca-camp .tally .m{margin-top:calc(4px*var(--uiz,1))}.kca-camp .tally .m svg{height:calc(46px*var(--uiz,1));filter:drop-shadow(0 3px 6px #000)}
.kca-camp .tally .sub{font-style:italic;font-size:calc(15px*var(--uiz,1));color:#b8a6c8;margin-top:calc(4px*var(--uiz,1))}
.kca-camp .tally .rule{height:1px;margin:calc(14px*var(--uiz,1)) 0 calc(8px*var(--uiz,1));background:linear-gradient(90deg,transparent,#7a6038,transparent)}
.kca-camp .tally table{width:100%;border-collapse:collapse;font-size:calc(19px*var(--uiz,1))}
.kca-camp .tally th{font-weight:700;letter-spacing:.2em;font-size:calc(14px*var(--uiz,1));padding:0 0 calc(6px*var(--uiz,1))}
.kca-camp .tally th.p0{color:#ffcf7a}.kca-camp .tally th.p1{color:#9fc4ff}
.kca-camp .tally td{padding:calc(4px*var(--uiz,1)) calc(10px*var(--uiz,1));text-align:right;font-weight:700;color:#ffd88a;min-width:calc(80px*var(--uiz,1))}
.kca-camp .tally td:first-child{text-align:left;font-weight:400;color:#e8d4b0;padding-left:0}
.kca-camp .tally tr.r{opacity:0}
.kca-camp .tally td small.full{font-size:.62em;font-weight:400;letter-spacing:.08em;color:#c8b48a}
.kca-camp .tally td.bad{color:#ff8a7a}.kca-camp .tally td.good{color:#a8ffb0}.kca-camp .tally td.zero{color:#8a7c6a}
.kca-camp .tally tr.net td{border-top:1px solid rgba(200,170,110,.3);padding-top:calc(7px*var(--uiz,1))}
.kca-camp .tally tr.bonus td{font-size:calc(22px*var(--uiz,1))}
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
  let shownSec = -1, rowsEl = [], rowT = 0, panel = null;
  const boxes = []; // live world-pop screen boxes (lanes)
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
    /** World-anchored comic pop (kick "+2 POP!", "-1 GONE", taunt "NYEH!"). pos = {x,y,z}. */
    // Lanes (bonus-camp r6): each pop reserves its screen box (incl. its rise) until it fades; a new pop that would
    // overlap steps up a lane (max 3), and a taunt that still collides is dropped (loot words win).
    pop(text, pos, kind = 'pot', sub = '') {
      const cam = game.cameraRig; if (!cam || !cam.worldToScreen || !pos) return;
      const s = cam.worldToScreen(pos); if (!s.visible) return;
      const now = performance.now(), LIFE = 900;
      for (let i = boxes.length - 1; i >= 0; i--) if (boxes[i].until <= now) boxes.splice(i, 1);
      const f = document.createElement('div'); f.className = `wp ${kind}`;
      f.textContent = text; if (sub) { const sm = document.createElement('small'); sm.textContent = sub; f.appendChild(sm); }
      el.appendChild(f);
      // measured layout box; the pop anchors at its bottom-centre, overshoots to ×1.25 about its centre and rises 35%
      // of its height — so it covers [y − 1.5H, y + 0.15H] vertically and ±0.63W horizontally over its life
      const W = f.offsetWidth, H = f.offsetHeight, hw = W * 0.63 + 4, up = H * 1.5 + 3, dn = H * 0.15 + 3;
      const hits = (x, y) => boxes.filter((b) => Math.abs(b.x - x) < b.hw + hw && y - up < b.y + b.dn && b.y - b.up < y + dn);
      let x = s.x, y = Math.max(up + 8, s.y), lane = 0;
      while (hits(x, y).length && lane < 3) { lane++; y = Math.min(...hits(x, y).map((b) => b.y - b.up)) - dn; }
      if (y - up < 8) y = Math.max(up + 8, s.y);
      let clash = hits(x, y);
      if (clash.length) {
        if (kind === 'taunt' || clash.some((b) => b.kind !== 'taunt' && kind === 'taunt')) { f.remove(); return; }
        // a loot word replaces whatever it would sit on (older words already had their moment)
        for (const b of clash) { b.el.remove(); boxes.splice(boxes.indexOf(b), 1); }
      }
      f.style.left = `${Math.round(x)}px`; f.style.top = `${Math.round(y)}px`;
      boxes.push({ x, y, hw, up, dn, kind, el: f, until: now + LIFE });
      setTimeout(() => f.remove(), LIFE + 50);
    },
    clearPops() { for (const f of el.querySelectorAll('.fl,.toast,.wp')) f.remove(); boxes.length = 0; },
    tally({ stolen, escaped = 0, rows, camp, outcome = 'caught' }) {
      tm.classList.remove('on'); tm.style.display = 'none'; api.clearPops();
      const veil = document.createElement('div'); veil.className = 'veil'; el.appendChild(veil);
      const p = document.createElement('div'); p.className = 'tally';
      const HEAD = {
        caught: ['THIEVES CAUGHT', 'gold', 'Every stolen pot is back in the pack.'],
        some: ['SOME GOT AWAY', 'bronze', escaped > 0 ? 'A few sacks vanished into the dark.' : 'Not every pot came home.'],
        away: ['THEY GOT AWAY', 'ember', 'The thieves are gone, and your pots with them.'],
        held: ['THE CAMP HOLDS', 'copper', 'Nothing was taken tonight.'],
      }[outcome] || ['THIEVES CAUGHT', 'gold', ''];
      const sgn = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
      const cls = (v, inv = false) => (v === 0 ? 'zero' : (v > 0) !== inv ? 'good' : 'bad');
      const multi = rows.length > 1;
      const head = multi ? `<tr><th></th>${rows.map((r) => `<th class="p${r.player ? 1 : 0}">${r.player + 1}P</th>`).join('')}</tr>` : '';
      const tr = (label, f, extra = '') => `<tr class="r ${extra}"><td>${label}</td>${rows.map(f).join('')}</tr>`;
      const body = [
        tr('Pots stolen', (r) => `<td class="${r.stolen ? 'bad' : 'zero'}">${r.stolen ? `−${r.stolen}` : '0'}</td>`),
        // pots actually banked (Hero.addPots caps at maxPots — a full pack shows "+N (full)", matching the HUD)
        tr('Pots recovered', (r) => { const k = r.kept ?? r.recovered; return `<td class="${k ? 'good' : 'zero'}">${k ? `+${k}` : '0'}${r.full ? ' <small class="full">(full)</small>' : ''}</td>`; }),
        tr('Meat taken', (r) => `<td class="${r.meat ? 'good' : 'zero'}">× ${r.meat}</td>`),
        tr('Net pots', (r) => `<td class="${cls(r.net)}">${sgn(r.net)}</td>`, 'net'),
        tr('Camp bonus', (r) => `<td class="${r.bonus ? '' : 'zero'}">+${r.bonus.toLocaleString('en-US')}</td>`, 'bonus'),
      ];
      const sub = HEAD[2] + (stolen ? ` <span style="opacity:.75">(${stolen} stolen in the night)</span>` : '');
      p.innerHTML = `<div class="k">${forge(`CAMP ${camp || 1}`, { metal: 'bronze', track: 18 })}</div><div class="m">${forge(HEAD[0], { metal: HEAD[1], track: 12, glint: outcome === 'caught' ? 2.2 : false })}</div><div class="sub">${sub}</div><div class="rule"></div><table>${head}${body.join('')}</table>`;
      el.appendChild(p);
      rowsEl = [...p.querySelectorAll('tr.r')]; rowT = 0; panel = { p, veil };
    },
    quiet(title, text) {
      const q = document.createElement('div'); q.className = 'quiet';
      q.innerHTML = `${forge(title, { metal: 'copper', track: 14, glint: 3 })}<p>${text}</p>`; el.appendChild(q);
      setTimeout(() => q.classList.add('on'), 30);
    },
    update(dt) {
      if (!rowsEl.length) return;
      rowT += dt;
      // game-time driven (not CSS transitions) so the card animates with the sim clock, pauses with it and captures cleanly
      const cl = (v) => Math.max(0, Math.min(1, v));
      const a = cl(rowT / 0.4), k = 1 - Math.pow(1 - a, 3), over = Math.sin(a * Math.PI) * 0.035;
      panel.veil.style.opacity = cl(rowT / 0.5).toFixed(3);
      panel.p.style.opacity = a.toFixed(3);
      panel.p.style.transform = `translate(-50%,-50%) scale(${(0.9 + 0.1 * k + over).toFixed(4)})`;
      rowsEl.forEach((r, i) => {
        const u = cl((rowT - 0.45 - i * 0.24) / 0.25);
        r.style.opacity = u.toFixed(3); r.style.transform = u < 1 ? `translateX(${(-12 * (1 - u)).toFixed(1)}px)` : '';
      });
    },
    hide() { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; },
    dispose() { el.remove(); },
  };
  return api;
}
