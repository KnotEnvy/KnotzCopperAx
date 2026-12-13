// Settings.get() normalisation (src/game/Settings.js). Cases marked "[fix]" cover the catch-up sprint contract
// (settings team: clamping + keys shake / flash / pauseOnBlur / seenMoves) and fail on the base commit 10a11f8f.
//   node --test tools/test/unit/settings.test.mjs
import { setStorage } from './_env.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const KEY = 'kca.settings.v1';
let n = 0;
/** Settings caches get() in module state: every case imports a fresh module instance (distinct URL query). */
async function fresh(stored, search = '') {
  globalThis.location = { search, href: 'http://localhost/' + search };
  setStorage(stored === undefined ? {} : { [KEY]: typeof stored === 'string' ? stored : JSON.stringify(stored) });
  return import(`../../../src/game/Settings.js?case=${++n}`);
}

test('nothing saved → DEFAULTS', async () => {
  const S = await fresh();
  const s = S.get();
  for (const [k, v] of Object.entries(S.DEFAULTS)) assert.deepEqual(s[k], v, k);
});

test('corrupt JSON → DEFAULTS, no throw', async () => {
  const S = await fresh('{not json');
  assert.equal(S.get().difficulty, 'normal');
});

test('non-object JSON (number / array / null) → DEFAULTS', async () => {
  for (const raw of ['42', '"x"', 'null']) {
    const S = await fresh(raw);
    assert.equal(S.get().master, S.DEFAULTS.master, raw);
  }
});

test('saved values are kept', async () => {
  const S = await fresh({ master: 3, difficulty: 'hard', quality: 'low' });
  const s = S.get();
  assert.equal(s.master, 3); assert.equal(s.difficulty, 'hard'); assert.equal(s.quality, 'low');
});

test('set() persists and merges', async () => {
  const S = await fresh({ music: 2 });
  S.set({ sfx: 4 });
  const saved = JSON.parse(globalThis.localStorage.getItem(KEY));
  assert.equal(saved.music, 2); assert.equal(saved.sfx, 4);
  assert.equal(S.get().sfx, 4);
});

test('set() survives a throwing localStorage', async () => {
  const S = await fresh();
  globalThis.localStorage.setItem = () => { throw new Error('QuotaExceeded'); };
  assert.doesNotThrow(() => S.set({ master: 1 }));
  assert.equal(S.get().master, 1);
});

test('[fix] new keys have their defaults: shake 1, flash 1, pauseOnBlur true, seenMoves false', async () => {
  const S = await fresh();
  const s = S.get();
  assert.equal(s.shake, 1); assert.equal(s.flash, 1);
  assert.equal(s.pauseOnBlur, true); assert.equal(s.seenMoves, false);
});

test('[fix] shake / flash are clamped to 0..1, junk → default', async () => {
  let s = (await fresh({ shake: 5, flash: -2 })).get();
  assert.equal(s.shake, 1); assert.equal(s.flash, 0);
  s = (await fresh({ shake: 0.4, flash: 0 })).get();
  assert.equal(s.shake, 0.4); assert.equal(s.flash, 0, '0 = off is a valid value');
  s = (await fresh({ shake: 'lots', flash: null })).get();
  assert.equal(s.shake, 1); assert.equal(s.flash, 1);
});

test('[fix] pauseOnBlur / seenMoves are booleans', async () => {
  let s = (await fresh({ pauseOnBlur: false, seenMoves: true })).get();
  assert.equal(s.pauseOnBlur, false); assert.equal(s.seenMoves, true);
  s = (await fresh({ pauseOnBlur: 'yes', seenMoves: 7 })).get();
  assert.equal(typeof s.pauseOnBlur, 'boolean'); assert.equal(typeof s.seenMoves, 'boolean');
});

test('[fix] volumes clamp to 0..10 and junk falls back to the default', async () => {
  const S = await fresh({ master: 99, music: -3, sfx: 'loud' });
  const s = S.get();
  assert.equal(s.master, 10); assert.equal(s.music, 0); assert.equal(s.sfx, S.DEFAULTS.sfx);
});

test('[fix] unknown difficulty / quality / detail fall back to defaults', async () => {
  const S = await fresh({ difficulty: 'nightmare', quality: 'ultra', detail: 7 });
  const s = S.get();
  assert.equal(s.difficulty, 'normal'); assert.equal(s.quality, S.DEFAULTS.quality); assert.equal(s.detail, S.DEFAULTS.detail);
});

test('[fix] &capture=1 → deterministic comfort values whatever is saved (saved values untouched)', async () => {
  const saved = { shake: 0, flash: 0.2, pauseOnBlur: true, seenMoves: false };
  const S = await fresh(saved, '?capture=1');
  const s = S.get();
  assert.equal(s.shake ?? 1, 1); assert.equal(s.flash ?? 1, 1);
  assert.equal(s.pauseOnBlur ?? false, false); assert.equal(s.seenMoves ?? true, true);
  assert.equal(JSON.parse(globalThis.localStorage.getItem(KEY)).shake, 0, 'the saved value is not overwritten');
});

test('[fix] &capture=0 is not capture mode', async () => {
  const s = (await fresh({ shake: 0 }, '?capture=0')).get();
  assert.equal(s.shake, 0);
});

test('DIFFICULTY table is ordered easy < normal < hard', async () => {
  const { DIFFICULTY: D } = await fresh();
  assert.ok(D.easy.enemies < D.normal.enemies && D.normal.enemies < D.hard.enemies);
  assert.ok(D.easy.attackers < D.hard.attackers);
});
