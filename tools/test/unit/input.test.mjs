// Input regression tests (src/core/Input.js): press edges, double-tap run, SOCD pivots, freezes, quick taps.
// Written against the DESIRED behaviour of the catch-up sprint (input-flow team): some cases fail on the base
// commit 10a11f8f and pass once that fix lands. Each such case says so in its name ("[fix]").
//   node --test tools/test/unit/input.test.mjs
import { win } from './_env.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const { PlayerInput, InputManager, BUFFER_TICKS, DOUBLE_TAP_TICKS } = await import('../../../src/core/Input.js');

/** A fresh player driven only by its virtual device (the bot/test path: same edges as keyboard/gamepad). */
function player() { const p = new PlayerInput(0); p.devices = []; return p; }
/** Run `n` sim ticks starting at p.tick+1 (or `from`); returns the last tick. */
function run(p, n, from = p.tick + 1) { let t = from; for (let i = 0; i < n; i++, t++) p.update(t); return t - 1; }
/** Count ticks in which pressed(a) was true over n ticks. */
function countEdges(p, a, n) { let c = 0; for (let i = 0; i < n; i++) { p.update(p.tick + 1); if (p.pressed(a)) c++; } return c; }

test('a held button gives exactly one press edge', () => {
  const p = player();
  run(p, 3, 1);
  p.virtual.hold('light', true);
  assert.equal(countEdges(p, 'light', 20), 1);
  p.virtual.hold('light', false);
  run(p, 1);
  assert.equal(p.isDown('light'), false);
});

test('a timed virtual press of 1 tick registers one edge and one consume', () => {
  const p = player();
  run(p, 2, 1);
  p.virtual.press('light', 1);
  p.update(p.tick + 1);
  assert.equal(p.pressed('light'), true);
  assert.equal(p.consume('light'), true, 'first consume takes the buffered press');
  assert.equal(p.consume('light'), false, 'second consume of the same press is refused');
  assert.equal(countEdges(p, 'light', 10), 0);
});

test('buffered press expires after BUFFER_TICKS', () => {
  const p = player();
  run(p, 2, 1);
  p.virtual.press('heavy', 1);
  run(p, 1);
  run(p, BUFFER_TICKS + 1);
  assert.equal(p.buffered('heavy'), false);
});

test('double-tap Right starts a run (positive control)', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('right', true); run(p, 3);
  p.virtual.hold('right', false); run(p, 3);
  p.virtual.hold('right', true); run(p, 2);
  assert.equal(p.runDir, 1);
  p.virtual.hold('right', false); run(p, 1);
  assert.equal(p.runDir, 0, 'run ends on release');
});

test('two Right taps further apart than DOUBLE_TAP_TICKS do not run', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('right', true); run(p, 3);
  p.virtual.hold('right', false); run(p, DOUBLE_TAP_TICKS + 4);
  p.virtual.hold('right', true); run(p, 3);
  assert.equal(p.runDir, 0);
});

test('[fix] pivot Left→Right (rolling, keys overlap a few ticks) does NOT start a run', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('left', true); run(p, 10);           // walking left
  p.virtual.hold('right', true); run(p, 3);           // roll onto Right: both held for 3 ticks (SOCD)
  p.virtual.hold('left', false); run(p, 6);           // now only Right
  assert.equal(p.moveX(), 1, 'walks right after the pivot');
  assert.equal(p.runDir, 0, 'a single Right press after Left is a pivot, not a double-tap');
});

test('[fix] pivot Right→Left (rolling) does NOT start a run either', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('right', true); run(p, 10);
  p.virtual.hold('left', true); run(p, 4);
  p.virtual.hold('right', false); run(p, 6);
  assert.equal(p.moveX(), -1);
  assert.equal(p.runDir, 0);
});

test('[fix] walking Left and tapping Right twice quickly does NOT start a Left run (SOCD re-appearance is not a tap)', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('left', true); run(p, 10);           // walking left
  for (let k = 0; k < 2; k++) {                       // two quick Right taps while Left stays held
    p.virtual.hold('right', true); run(p, 2);
    p.virtual.hold('right', false); run(p, 2);
  }
  run(p, 4);
  assert.equal(p.moveX(), -1, 'still walking left');
  assert.equal(p.runDir, 0, 'Left re-appearing after each Right release is not a double-tap');
});

test('[fix] holding both opposite directions does not create repeated press edges', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('left', true); run(p, 4);
  p.virtual.hold('right', true);
  assert.ok(countEdges(p, 'left', 8) <= 0, 'Left was already held: no new Left edge while Right is also held');
  p.virtual.hold('right', false); p.virtual.hold('left', false); run(p, 2);
});

test('clean pivot Left→Right (no overlap) does not run', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('left', true); run(p, 8);
  p.virtual.hold('left', false); p.virtual.hold('right', true); run(p, 6);
  assert.equal(p.runDir, 0);
  assert.equal(p.moveX(), 1);
});

/** Mimics Game.step(): the input system runs every step, but game.tick only advances on unfrozen steps and only
 *  unfrozen (freezable) gameplay reads the edges. Returns how many gameplay steps saw pressed(a). */
function gameplayEdges(p, a, steps) {
  let tick = p.tick + 1, seen = 0;
  for (const frozen of steps) {
    p.update(tick);
    if (!frozen) { if (p.pressed(a)) seen++; tick++; }
  }
  return seen;
}

test('a press made during a freeze reaches gameplay exactly once (not lost, not duplicated)', () => {
  // Game.step: the input system is not freezable, but game.tick only advances on unfrozen steps, so during hitstop or
  // PAUSE the input is updated many times with the SAME tick.
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('start', true);
  const n = gameplayEdges(p, 'start', [true, true, true, true, true, true, false, false, false, false]);
  assert.equal(n, 1);
});

test('a press across a short hitstop between live ticks reaches gameplay once', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.press('light', 2); // 2-tick tap starting inside the freeze
  const n = gameplayEdges(p, 'light', [false, true, true, true, false, false, false, false]);
  assert.equal(n, 1);
});

test('a press during live ticks with no freeze reaches gameplay once', () => {
  const p = player();
  run(p, 5, 1);
  p.virtual.hold('jump', true);
  assert.equal(gameplayEdges(p, 'jump', Array(12).fill(false)), 1);
});

test('[fix] clearEdges(): the START that closed a menu is not replayed into gameplay', () => {
  // Flow.resume() / state changes drop pending edges so the resume press cannot re-pause on the first live tick.
  const p = player();
  run(p, 5, 1);
  assert.equal(typeof p.clearEdges, 'function', 'PlayerInput.clearEdges() exists');
  const T = p.tick + 1;
  p.virtual.hold('start', true); p.update(T); p.update(T);   // pressed during PAUSE (frozen tick)
  p.clearEdges();                                            // resume
  assert.equal(gameplayEdges(p, 'start', [false, false, false]), 0, 'no edge after clearEdges while still held');
  assert.equal(p.consume('start'), false, 'nothing buffered');
  p.virtual.hold('start', false); run(p, 2);
  p.virtual.hold('start', true);
  assert.equal(gameplayEdges(p, 'start', [false, false]), 1, 'a NEW press edges normally');
});

// ------------------------------------------------------------------ keyboard (through InputManager, as the game does)
function kbPlayer() {
  const m = new InputManager();
  let t = 0;
  const step = (n = 1) => { for (let i = 0; i < n; i++) m.update(++t); };
  const edges = (a, n) => { let c = 0; for (let i = 0; i < n; i++) { step(); if (m.players[0].pressed(a)) c++; } return c; };
  return { m, p: m.players[0], step, edges };
}

test('keyboard: a held key gives one edge', () => {
  const k = kbPlayer();
  k.step(2);
  win.dispatch('keydown', { code: 'KeyJ' });
  assert.equal(k.edges('light', 10), 1);
  win.dispatch('keyup', { code: 'KeyJ' });
  k.step(2);
  assert.equal(k.p.isDown('light'), false);
});

test('[fix] keyboard: a quick tap entirely between two samples yields exactly one edge', () => {
  const k = kbPlayer();
  k.step(2);
  win.dispatch('keydown', { code: 'KeyL' });
  win.dispatch('keyup', { code: 'KeyL' });
  assert.equal(k.edges('jump', 6), 1, 'the tap is not lost, and is not repeated');
  assert.equal(k.p.isDown('jump'), false, 'and the key is not stuck down');
});

test('keyboard: auto-repeat keydowns while held do not add edges', () => {
  const k = kbPlayer();
  k.step(2);
  win.dispatch('keydown', { code: 'KeyK' });
  let c = 0;
  for (let i = 0; i < 8; i++) { win.dispatch('keydown', { code: 'KeyK', repeat: true }); k.step(); if (k.p.pressed('heavy')) c++; }
  win.dispatch('keyup', { code: 'KeyK' }); k.step(2);
  assert.equal(c, 1);
});

test('keyboard: window blur releases every key', () => {
  const k = kbPlayer();
  k.step(2);
  win.dispatch('keydown', { code: 'KeyD' });
  k.step(2);
  assert.equal(k.p.isDown('right'), true);
  win.dispatch('blur');
  k.step(2);
  assert.equal(k.p.isDown('right'), false);
});

test('keyboard: P2 keys do not drive P1', () => {
  const k = kbPlayer();
  k.step(2);
  win.dispatch('keydown', { code: 'Numpad1' });
  k.step(2);
  assert.equal(k.p.isDown('light'), false);
  assert.equal(k.m.players[1].isDown('light'), true);
  win.dispatch('keyup', { code: 'Numpad1' }); k.step(2);
});

test('disabled player samples nothing', () => {
  const p = player();
  p.enabled = false;
  p.virtual.hold('light', true);
  assert.equal(countEdges(p, 'light', 5), 0);
});
