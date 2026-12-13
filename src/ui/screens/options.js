// Options: master / music / sfx volume (0–10), screen shake · flashes · pause-when-unfocused (accessibility / comfort, r35), difficulty
// (Squire · Warrior · Legend), graphics quality + stage detail (High-detail stages, High graphics only; both apply on reload, so they are
// LOCKED when Options was opened from the in-stage pause menu: the reload would silently throw the run away), a HOW TO PLAY row (the MOVES
// card) and the controls reference (keyboard 1P/2P + gamepad). Gamepad/keyboard: ▴▾ row, ◂▸ change, HEAVY/START = back.
// Values persist via game/Settings.js (localStorage, wrapped). opts: { onClose() }
import { forge } from '../lettering.js';
import { h, panel, seg, sfx, BACK } from '../widgets.js';
import * as Settings from '../../game/Settings.js';

// Reduced flashes level (settings.flash 0..1, used as the flash strength by render/comfort.js flashScale, floor 0.3): not 0 so
// hit sparks / screen flashes still read as feedback, just gentler. Full = 1.
export const FLASH_REDUCED = 0.35;
const ROWS = [
  { id: 'master', k: 'Master volume', type: 'vol' },
  { id: 'music', k: 'Music', type: 'vol' },
  { id: 'sfx', k: 'Sound effects', type: 'vol' },
  { id: 'shake', k: 'Screen shake', type: 'enum', values: [0, 0.5, 1], dflt: 1, label: (v) => (v === 0 ? 'Off' : v === 0.5 ? 'Half' : 'Full') },
  { id: 'flash', k: 'Flashes', type: 'enum', values: [FLASH_REDUCED, 1], dflt: 1, label: (v) => (v === 1 ? 'Full' : 'Reduced') },
  { id: 'pauseOnBlur', k: 'Pause when unfocused', type: 'enum', values: [true, false], dflt: true, label: (v) => (v ? 'On' : 'Off') },
  { id: 'difficulty', k: 'Difficulty', type: 'enum', values: ['easy', 'normal', 'hard'], label: (v) => Settings.DIFFICULTY[v].label },
  { id: 'quality', k: 'Graphics', type: 'enum', values: ['high', 'low'], reload: true, label: (v) => (v === 'high' ? 'High' : 'Low') },
  // r34: High-detail stages are a separate (bigger) download; Low graphics never loads them, so the row locks to Standard there.
  { id: 'detail', k: 'Stage detail', type: 'enum', values: ['high', 'low'], reload: true, label: (v) => (v === 'low' ? 'Standard' : 'High'), locked: (s) => s.quality === 'low' },
  { id: 'moves', k: 'How to play', type: 'moves' },
  { id: 'back', k: 'Back', type: 'back' },
];

export default {
  id: 'options',
  create(ui, opts = {}) {
    const game = ui.game;
    const s0 = Settings.get();
    const startQuality = s0.quality;
    const detailOf = (s) => (s.quality === 'low' || s.detail === 'low' ? 'low' : 'high'); // saved effective tier (a missing value = 'high')
    const startDetail = detailOf(s0);
    // Opened from the in-stage pause menu (opts.fromPause, or the pause screen is up)? Graphics / Stage detail reload the page, which would
    // silently lose the run, so those rows lock with a note.
    const fromPause = !!opts.fromPause || ui.screens.has('pause');
    const rowLocked = (r, s) => !!((r.reload && fromPause) || (r.locked && r.locked(s)));
    const valueOf = (r, s) => { const v = s[r.id]; return v === undefined || v === null ? r.dflt : v; };
    // nearest listed value (a hand-edited / older save may hold 0.8 for shake)
    const idxOf = (r, v) => { let b = 0, bd = Infinity; r.values.forEach((x, i) => { const d = typeof x === 'number' && typeof v === 'number' ? Math.abs(x - v) : x === v ? 0 : 1; if (d < bd) { bd = d; b = i; } }); return b; };
    const el = h('<div class="kca-opts"><div class="kca-dim"></div></div>');
    const p = panel(`<div class="hd">${forge('OPTIONS', { metal: 'gold', track: 20, glint: 3 })}</div><div class="rows"></div>
      <div class="kca-controls"><h4>Controls</h4>
        <span>Move <b>WASD</b> · <b>Arrows</b></span><span>Light <b>J</b> · <b>Num1</b> · <b>X</b></span><span>Heavy <b>K</b> · <b>Num2</b> · <b>Y</b></span>
        <span>Jump <b>L/Space</b> · <b>Num3</b> · <b>A</b></span><span>Magic <b>I</b> · <b>Num5</b> · <b>RB</b></span><span>Dodge <b>U</b> · <b>Num0</b> · <b>B/LB</b></span>
        <span>Start <b>Enter</b> · <b>NumEnt</b> · <b>Start</b></span><span>Run <b>double-tap</b></span><span>Mount <b>Jump onto a beast</b></span></div>`);
    const rowsEl = p.querySelector('.rows');
    const rowEls = ROWS.map((r) => { const d = h(`<div class="kca-orow" data-id="${r.id}"><span class="k">${r.k}</span><span class="v"></span></div>`); rowsEl.appendChild(d); return d; });
    let sel = 0;
    const paint = () => {
      const s = Settings.get();
      ROWS.forEach((r, i) => {
        const v = rowEls[i].querySelector('.v');
        rowEls[i].classList.toggle('sel', i === sel);
        if (r.type === 'vol') v.innerHTML = `<span class="arr">◂</span>${seg(s[r.id])}<span class="arr">▸</span>`;
        else if (r.type === 'enum') {
          const lowLock = !!(r.locked && r.locked(s)), lock = rowLocked(r, s);
          const val = r.id === 'detail' ? (lowLock ? 'low' : s.detail === 'low' ? 'low' : 'high') : r.values[idxOf(r, valueOf(r, s))];
          const note = lock && !lowLock ? ' · title screen only'
            : (r.id === 'quality' && s.quality !== startQuality) || (r.id === 'detail' && detailOf(s) !== startDetail) ? ' · on reload' : '';
          rowEls[i].classList.toggle('locked', lock);
          // r34: Graphics chosen by the first-launch slow-GPU check says so until the player picks one (qualitySource 'user')
          const auto = r.id === 'quality' && s.qualitySource === 'auto' ? ` <span class="auto" title="${String(s.qualityReason || 'chosen for your graphics card').replace(/"/g, '')}" style="font-size:.78em;opacity:.7;letter-spacing:.12em">(auto)</span>` : '';
          v.innerHTML = `<span class="arr">◂</span><span>${r.label(val)}${auto}${note}</span><span class="arr">▸</span>`;
        }
        else if (r.type === 'moves') v.innerHTML = '<span class="arr">▸</span>';
        else v.innerHTML = '';
      });
    };
    const close = () => {
      const s = Settings.get();
      if (!fromPause && (s.quality !== startQuality || detailOf(s) !== startDetail) && !(game.params && game.params.capture)) {
        try {
          const u = new URL(location.href);
          u.searchParams.set('quality', s.quality);
          if (detailOf(s) !== startDetail) u.searchParams.set('detail', detailOf(s));
          location.replace(u.toString()); return;
        } catch { /* ignore */ }
      }
      if (opts.onClose) opts.onClose();
    };
    const change = (dir) => {
      const r = ROWS[sel], s = Settings.get();
      if (rowLocked(r, s)) {
        if (r.reload && fromPause && !(r.locked && r.locked(s))) ui.toast('CHANGE THIS FROM THE TITLE SCREEN', 1.8, 'top');
        sfx(ui, 'back'); return;
      }
      if (r.type === 'vol') Settings.set({ [r.id]: Math.max(0, Math.min(10, s[r.id] + dir)) }, game);
      else if (r.type === 'enum') { const i = idxOf(r, valueOf(r, s)); Settings.set({ [r.id]: r.values[(i + dir + r.values.length) % r.values.length], ...(r.id === 'quality' ? { qualitySource: 'user' } : {}) }, game); }
      else if (r.type === 'moves') { sfx(ui, 'confirm'); ui.show('moves', { onClose: () => ui.hide('moves') }); return; }
      else return;
      sfx(ui, 'move'); paint();
    };
    paint();
    const c = h('<div class="kca-center"></div>'); c.appendChild(p); el.appendChild(c);
    return {
      el,
      get row() { return ROWS[sel].id; },
      onAction(player, action) {
        if (action === 'up') { sel = (sel + ROWS.length - 1) % ROWS.length; sfx(ui, 'move'); paint(); }
        else if (action === 'down') { sel = (sel + 1) % ROWS.length; sfx(ui, 'move'); paint(); }
        else if (action === 'left') change(-1);
        else if (action === 'right') change(1);
        else if (action === 'light' || action === 'jump') { if (ROWS[sel].type === 'back') { sfx(ui, 'back'); close(); } else change(1); }
        else if (action === 'start' || BACK.includes(action)) { sfx(ui, 'back'); close(); }
        return true;
      },
    };
  },
};
