// Pure core modules: seeded RNG (src/core/rng.js) and EventBus (src/core/EventBus.js).
//   node --test tools/test/unit/core.test.mjs
import './_env.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const { RNG } = await import('../../../src/core/rng.js');
const { EventBus, EV } = await import('../../../src/core/EventBus.js');

// ------------------------------------------------------------------ RNG
test('rng: same seed → same sequence (captures are reproducible)', () => {
  const a = new RNG(1), b = new RNG(1);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('rng: golden values for seed 1 (mulberry32 must not silently change)', () => {
  const r = new RNG(1);
  const v = [r.next(), r.next(), r.next()].map((x) => +x.toFixed(9));
  assert.deepEqual(v, GOLDEN_SEED1);
});

test('rng: different seeds differ; seed 0 / NaN fall back to 1', () => {
  assert.notEqual(new RNG(1).next(), new RNG(2).next());
  assert.equal(new RNG(0).next(), new RNG(1).next());
  assert.equal(new RNG('x').next(), new RNG(1).next());
});

test('rng: ranges stay in bounds', () => {
  const r = new RNG(7);
  for (let i = 0; i < 2000; i++) {
    const f = r.next(); assert.ok(f >= 0 && f < 1);
    const k = r.int(2, 5); assert.ok(Number.isInteger(k) && k >= 2 && k <= 5);
    const x = r.range(-3, 3); assert.ok(x >= -3 && x < 3);
    assert.ok([-1, 1].includes(r.sign()));
    assert.ok(['a', 'b', 'c'].includes(r.pick(['a', 'b', 'c'])));
  }
});

test('rng: int covers both ends', () => {
  const r = new RNG(3), seen = new Set();
  for (let i = 0; i < 500; i++) seen.add(r.int(0, 3));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});

test('rng: fork is stable given the parent state and independent afterwards', () => {
  const a = new RNG(9).fork(), b = new RNG(9).fork();
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('rng: re-seed restarts the sequence', () => {
  const r = new RNG(5); const first = r.next(); r.next(); r.seed(5);
  assert.equal(r.next(), first);
  assert.equal(r.initialSeed, 5);
});

// ------------------------------------------------------------------ EventBus
test('bus: on / emit / unsubscribe', () => {
  const bus = new EventBus(); const got = [];
  const off = bus.on('hit', (p) => got.push(p.damage));
  bus.emit('hit', { damage: 3 }); off(); bus.emit('hit', { damage: 4 });
  assert.deepEqual(got, [3]);
});

test('bus: once fires once', () => {
  const bus = new EventBus(); let c = 0;
  bus.once('ko', () => c++); bus.emit('ko'); bus.emit('ko');
  assert.equal(c, 1);
});

test('bus: off(type, fn) and clear()', () => {
  const bus = new EventBus(); let c = 0; const fn = () => c++;
  bus.on('a', fn); bus.off('a', fn); bus.emit('a');
  bus.on('b', fn); bus.clear(); bus.emit('b');
  assert.equal(c, 0);
});

test('bus: a throwing listener does not stop the others', () => {
  const bus = new EventBus(); const got = [];
  const ce = console.error; console.error = () => {};
  try {
    bus.on('hit', () => { throw new Error('boom'); });
    bus.on('hit', () => got.push('second'));
    assert.doesNotThrow(() => bus.emit('hit', {}));
  } finally { console.error = ce; }
  assert.deepEqual(got, ['second']);
});

test('bus: wildcard gets (type, payload)', () => {
  const bus = new EventBus(); const got = [];
  bus.on('*', (t, p) => got.push([t, p.x]));
  bus.emit('land', { x: 1 }); bus.emit('jump', { x: 2 });
  assert.deepEqual(got, [['land', 1], ['jump', 2]]);
});

test('bus: listener added during emit is not called in that emit', () => {
  const bus = new EventBus(); let late = 0;
  bus.on('go', () => bus.on('go', () => late++));
  bus.emit('go');
  assert.equal(late, 0);
});

test('bus: scope().dispose() removes only that scope', () => {
  const bus = new EventBus(); let a = 0, b = 0;
  const sc = bus.scope(); sc.on('x', () => a++); bus.on('x', () => b++);
  sc.dispose(); bus.emit('x');
  assert.equal(a, 0); assert.equal(b, 1);
});

test('bus: recent ring records tick + serializable summary, capped at 1500', () => {
  const bus = new EventBus(); let tick = 7; bus.tickRef = () => tick;
  const actor = { id: 3, kind: 'hero', typeId: 'brann', pos: { x: 1 } };
  bus.emit(EV.HIT, { attacker: actor, damage: 5, moveId: 'light_1', point: { x: 1 } });
  const r = bus.recent[0];
  assert.equal(r.type, 'hit'); assert.equal(r.tick, 7);
  assert.deepEqual(r.summary, { attacker: 'hero:brann#3', damage: 5, moveId: 'light_1' });
  JSON.stringify(bus.recent); // must not throw (no actor objects / cycles)
  for (let i = 0; i < 1600; i++) bus.emit('footstep', {});
  assert.equal(bus.recent.length, 1500);
  bus.record = false; bus.emit('jump', {});
  assert.notEqual(bus.recent[bus.recent.length - 1].type, 'jump');
});

test('bus: EV catalogue values are unique strings', () => {
  const vals = Object.values(EV);
  assert.equal(new Set(vals).size, vals.length);
  assert.ok(vals.every((v) => typeof v === 'string'));
});

// Captured from src/core/rng.js at 10a11f8f.
const GOLDEN_SEED1 = [0.627073941, 0.002735721, 0.52744704];
