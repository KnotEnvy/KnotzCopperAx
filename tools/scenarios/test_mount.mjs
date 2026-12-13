// npm test smoke (tools/test/smoke.mjs): a hero mounts a free Cluckhorn with Jump, rides it and attacks from the saddle,
// all through the real input path.
//   node tools/capture.mjs --url "/?mode=stage&stage=test&p1=brann" --scenario tools/scenarios/test_mount.mjs --out <dir>
// (The full rider knock-off / steal / knock-down beat is tools/scenarios/mounts.mjs in the riding sandbox.)
// Throws on the first failed check.
export default async (api) => {
  const E = (fn, arg) => api.evalGame(fn, arg);
  const expect = (cond, msg, detail) => { if (!cond) throw new Error('test_mount: ' + msg + ' ' + JSON.stringify(detail ?? '').slice(0, 400)); api.log('ok  ' + msg); };
  const st = () => E(() => {
    const g = window.__KCA.game, h = g.world.query({ kind: 'hero' })[0];
    return { hx: h.pos.x, hz: h.pos.z, state: h.fsm.name, mounted: !!h.mountedOn };
  });
  // Clean arena: no wave script, and any enemy the test stage still spawns is killed on sight (a stray marauder's
  // jump slash would knock the hero out of the saddle and make the check flaky).
  await E(() => {
    const k = window.__KCA, g = k.game; k.debug.god(true); g.levels.scriptEnabled = false; g.levels.phase = 'idle'; k.debug.kill('enemies');
    g.addSystem({ name: 'test-mount-calm', order: 1, update() { for (const e of g.world.query({ team: 'enemies' })) if (e.alive && !e.mountedOn && e.kind !== 'mount') { e.brain = null; k.debug.kill(e.id); } } });
  });
  await api.advance(1200);
  const t0 = await E(() => window.__KCA.game.tick);
  const h0 = await st();
  const spawned = await E(([x, z]) => window.__KCA.debug.spawn('cluckhorn', x + 2.2, z), [h0.hx, h0.hz]);
  expect(!!spawned, 'a free Cluckhorn spawned', spawned);
  await api.advance(300);
  // walk into the beast
  const beastPos = () => E(() => { const g = window.__KCA.game; const m = g.world.actors.find((a) => a.kind === 'mount' && !a.removed); return m ? { x: m.pos.x, z: m.pos.z } : null; });
  for (let t = 0; t < 3000; t += 100) {
    const s = await st(), b = await beastPos();
    if (!b) break;
    const dx = b.x - s.hx, dz = b.z - s.hz;
    if (Math.hypot(dx, dz) < 0.9) break;
    await api.hold(1, 'right', dx > 0.2); await api.hold(1, 'left', dx < -0.2);
    await api.hold(1, 'down', dz > 0.15); await api.hold(1, 'up', dz < -0.15);
    await api.advance(100);
  }
  for (const a of ['left', 'right', 'up', 'down']) await api.hold(1, a, false);
  await api.press(1, 'jump', 60);
  await api.advance(900);
  const m1 = await st();
  const mountEv = await E((t) => window.__KCA.events(null, t).filter((e) => /^(mount|dismount|hit)$/.test(e.type)).map((e) => [e.type, e.tick, e.summary]), t0);
  expect(m1.mounted && mountEv.length >= 1, 'Jump next to a free beast mounts it', { m1, mountEv });
  await api.shot('mounted');
  // ride right
  await api.hold(1, 'right', true); await api.advance(700); await api.hold(1, 'right', false);
  const m2 = await st();
  expect(m2.mounted && m2.hx > m1.hx + 0.5, `rides under input (${m1.hx.toFixed(2)} → ${m2.hx.toFixed(2)})`);
  // attack from the saddle
  const t1 = await E(() => window.__KCA.game.tick);
  await api.press(1, 'light', 60);
  await api.advance(600);
  const atk = await E((t) => window.__KCA.events('attackStart', t).map((e) => e.summary.moveId), t1);
  expect(atk.length >= 1, 'Light from the saddle starts an attack', atk);
  const fin = await E(() => window.__KCA.info());
  expect(!fin.errors.length, `no runtime errors (${fin.errors.length})`, fin.errors.slice(0, 3));
};
