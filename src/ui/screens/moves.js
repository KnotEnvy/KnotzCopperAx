// MOVES / How to play card (catch-up r35). Controls for keyboard P1, keyboard P2 and gamepad, plus the Golden-Axe advanced inputs the
// heroes really implement (characters/Hero.js: double-tap run, dash attack, jump attack, Death Stab, back attack, throw, charge, magic tap /
// hold, dodge + perfect dodge, mount / dismount). Key and pad names mirror core/Input.js KEYMAPS / PADMAP.
// Shown once automatically before the first stage (see maybeShowFirstRun, called by the map interlude; never in &capture=1 so captures stay
// deterministic) and any time from the pause menu / Options. Skippable with START / LIGHT / JUMP / HEAVY / DODGE; input is ignored for the
// first INPUT_GUARD seconds so the press that started the run cannot skip it unseen.
// opts: { onClose(), first (bool: marks seenMoves) }
import { forge } from '../lettering.js';
import { rule } from '../art.js';
import { h, panel, sfx, CONFIRM, BACK } from '../widgets.js';
import * as Settings from '../../game/Settings.js';

const INPUT_GUARD = 0.5;

const CONTROLS = [
  ['Move', 'W A S D', '← ↑ ↓ →', 'D-pad · stick'],
  ['Light', 'J', 'Num 1', 'X'],
  ['Heavy', 'K', 'Num 2', 'Y'],
  ['Jump', 'L · Space', 'Num 3', 'A'],
  ['Magic', 'I', 'Num 5', 'RB'],
  ['Dodge', 'U', 'Num 0', 'B · LB'],
  ['Pause', 'Enter · Esc', 'Num Enter', 'Start'],
];
const MOVES = [
  ['Run', 'Double-tap ◂ or ▸ and keep holding'],
  ['Dash attack', 'While running, Light or Heavy'],
  ['Jump attack', 'Light in the air · Heavy in the air slams down'],
  ['Death Stab', 'Run, Jump, then Light near the top of the leap'],
  ['Back attack', 'Light + Jump together: a knockdown strike behind you'],
  ['Throw', 'Walk into a dazed foe to grab it, Light to knee, then Light + ◂ / ▸ to throw'],
  ['Heavy charge', 'Hold Heavy for up to three levels'],
  ['Magic', 'Tap = spend every pot · hold = step the level down, release to cast'],
  ['Dodge', 'Roll through blows; dodge just before a hit for a perfect dodge (slow-mo)'],
  ['Mount', 'Jump onto a free beast · Dodge + Jump to dismount'],
];

/** True when the move list should pop up on its own: first launch, not a capture run, a human in the session, and not an
 *  automated page (navigator.webdriver: realtime tool runs use a fresh profile and no one would press START) unless &moves=1,
 *  mirroring Flow._installAutoPause. &moves=0 never shows it. */
export function shouldShowFirstRun(ui) {
  const g = ui.game, raw = g.params && g.params.raw;
  if (g.params && g.params.capture) return false;
  const force = raw && raw.get && raw.get('moves');
  if (force === '0') return false;
  if (force !== '1' && typeof navigator !== 'undefined' && navigator.webdriver) return false;
  const players = g.session && g.session.players;
  if (players && !players.some((p) => p.active && !p.bot)) return false; // bot-only run: nobody to read or close it
  try { return !Settings.get().seenMoves; } catch { return false; }
}

/** Show the card once (first run) and call `then()` when it closes; calls `then()` straight away when it is not due. */
export function maybeShowFirstRun(ui, then) {
  if (!shouldShowFirstRun(ui)) { then(); return; }
  let called = false;
  const go = () => { if (called) return; called = true; ui.hide('moves'); then(); };
  Settings.set({ seenMoves: true }); // set up front: a reload mid-card still counts as seen
  ui.show('moves', { first: true, onClose: go }).then((s) => { if (!s) go(); }, go);
}

export default {
  id: 'moves',
  create(ui, opts = {}) {
    const game = ui.game;
    if (opts.first && !(game.params && game.params.capture)) { try { Settings.set({ seenMoves: true }); } catch { /* storage blocked */ } }
    const el = h('<div class="kca-moves"><div class="kca-dim"></div></div>');
    const ctl = CONTROLS.map(([a, p1, p2, pad]) => `<tr><th>${a}</th><td>${p1}</td><td>${p2}</td><td>${pad}</td></tr>`).join('');
    const mv = MOVES.map(([k, v]) => `<div class="mv"><b>${k}</b><span>${v}</span></div>`).join('');
    const p = panel(`<div class="hd">${forge('HOW TO PLAY', { metal: 'gold', track: 18, glint: 3 })}</div>${rule({ width: 640 })}
      <div class="cols"><div class="ctl"><h4>Controls</h4><table><thead><tr><th></th><td>1P keys</td><td>2P keys</td><td>Gamepad</td></tr></thead><tbody>${ctl}</tbody></table></div>
      <div class="mvs"><h4>Moves</h4>${mv}</div></div>
      <div class="kca-btnrow"><span class="go"><b>START</b>${opts.first ? 'CONTINUE' : 'CLOSE'}</span></div>`);
    const c = h('<div class="kca-center"></div>'); c.appendChild(p); el.appendChild(c);
    let t = 0, closed = false;
    const close = () => { if (closed) return; closed = true; sfx(ui, 'back'); if (opts.onClose) opts.onClose(); };
    return {
      el,
      get age() { return t; },
      update(dt) { t += Math.min(dt, 0.5); },
      onAction(player, action) {
        if (t < INPUT_GUARD) return true; // swallow the press that opened it
        if (action === 'start' || CONFIRM.includes(action) || BACK.includes(action)) close();
        return true;
      },
    };
  },
};
