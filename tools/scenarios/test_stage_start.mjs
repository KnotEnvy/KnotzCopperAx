// npm test smoke (tools/test/smoke.mjs): a stage boots straight into play and is not softlocked.
//   node tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann" --scenario tools/scenarios/test_stage_start.mjs --out <dir>
// Checks: P1 hero spawned · the stage reports an id · the sim ticks · the hero walks right under real input ·
// the wave script spawns enemies within ~12 s · no runtime errors. Throws on the first failed check.
export default async (api) => {
  const E = (fn, arg) => api.evalGame(fn, arg);
  const info = () => E(() => window.__KCA.info());
  const expect = (cond, msg, detail) => { if (!cond) throw new Error('stage_start: ' + msg + ' ' + JSON.stringify(detail ?? '').slice(0, 300)); api.log('ok  ' + msg); };
  await E(() => window.__KCA.debug.god(true));
  await api.advance(1000);
  const i0 = await info();
  const h0 = i0.heroes.find((h) => h.player === 1);
  expect(!!h0, 'P1 hero spawned', i0.heroes);
  expect(i0.stage && i0.stage.id, `stage id ${i0.stage && i0.stage.id}`, i0.stage);
  await api.hold(1, 'right', true);
  await api.advance(800);
  await api.hold(1, 'right', false);
  const i1 = await info();
  const h1 = i1.heroes.find((h) => h.player === 1);
  expect(i1.tick > i0.tick + 30, `sim ticks (${i0.tick} → ${i1.tick})`);
  expect(Math.abs(h1.x - h0.x) > 0.5, `hero walks under input (${h0.x} → ${h1.x})`);
  let spawned = false;
  for (let t = 0; t < 12000 && !spawned; t += 500) { await api.advance(500); spawned = (await info()).enemies > 0 || (await E(() => window.__KCA.events('spawn').filter((e) => !/^hero/.test(String(e.summary && e.summary.actor))).length)) > 0; }
  expect(spawned, 'the wave script spawns enemies');
  await api.shot('stage_start');
  const fin = await info();
  expect(!fin.errors.length, `no runtime errors (${fin.errors.length})`, fin.errors.slice(0, 3));
};
