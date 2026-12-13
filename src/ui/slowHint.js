// Slow-GPU runtime backup (HD r34, docs/notes/hd-r34/gpucheck.md): on High, if the renderer's dynamic resolution sits at its
// floor for ~20 s of gameplay in the FIRST stage played, show ONE non-blocking hint: "Running slow? Try Graphics: Low in Options."
// Never switches or reloads anything. Shown at most once per install (Settings.slowHintSeen). Never during a boss intro.
//   installSlowHint()  — started by core/config.js on High outside captures; polls until the game exists (window.__KCA.game).
// Reads only public state: game.renderer.drs {scale, min, off}, game.flow.state/paused, game.levels.phase/stage, game.warming.
// Test switch: &slowhint=<seconds> treats the DRS as floored and shortens the 20 s trigger (also ignores the saved once-flag).
import * as Settings from '../game/Settings.js';

const TEXT = 'Running slow? Try Graphics: Low in Options.';
const NEED_S = 20, POLL_MS = 250, SHOW_S = 7, BOSS_INTRO_MS = 7000;

export function installSlowHint() {
  let wait = 0;
  const find = () => {
    const g = typeof window !== 'undefined' && window.__KCA && window.__KCA.game;
    if (!g || !g.ui || !g.flow) return;
    clearInterval(wait);
    watch(g);
  };
  wait = setInterval(find, 1000);
  find();
}

function watch(game) {
  const test = Number(game.params && game.params.get ? game.params.get('slowhint', 0) : 0);
  if (!(test > 0) && Settings.get().slowHintSeen) return;
  const need = test > 0 ? test : NEED_S;
  let atFloor = 0, stage = null, last = performance.now(), introUntil = 0, done = false;
  const off = game.bus && game.bus.on ? game.bus.on('bossIntro', () => { introUntil = performance.now() + BOSS_INTRO_MS; }) : null;
  const finish = () => { done = true; clearInterval(timer); if (typeof off === 'function') off(); };
  const bossIntro = () => {
    if (performance.now() < introUntil) return true;
    const acts = game.world && game.world.actors;
    if (!acts) return false;
    for (const a of acts) if (a && (a.kind === 'boss' || a.isBoss) && a.fsm && (a.fsm.name === 'bossIntro' || a.fsm.name === 'bossWait')) return true;
    return false;
  };
  const timer = setInterval(() => {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (done) return;
    const inStage = game.flow.state === 'stage' && !game.flow.paused && !game.warming && !game.manual && game.levels && game.levels.stage;
    if (!inStage) {
      // the first stage is over once one has been seen and the game has left the stage state (map / tally / title / game over)
      if (stage && game.flow.state !== 'stage') finish();
      return;
    }
    if (!stage) stage = game.levels.stage;
    else if (game.levels.stage !== stage) { finish(); return; }
    const ph = game.levels.phase;
    if (ph !== 'fight' && ph !== 'go') return; // only gameplay frames count (same filter as the renderer's DRS)
    if (document.visibilityState !== 'visible') return;
    const d = game.renderer && game.renderer.drs;
    const floored = test > 0 || !!(d && !d.off && d.scale <= d.min + 1e-3);
    if (floored) atFloor += dt; else atFloor = Math.max(0, atFloor - dt * 2); // a brief recovery doesn't reset the whole window
    if (atFloor < need || bossIntro()) return;
    finish();
    if (!(test > 0)) Settings.set({ slowHintSeen: true });
    try { game.ui.toast(TEXT, SHOW_S, 'top'); } catch { /* UI not ready: skip */ }
  }, POLL_MS);
}
