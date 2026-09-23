// QA r1 (foundation-engine) — gameplay slice with numeric checks. Does NOT throw on failed checks;
// writes outDir/slice.json { checks[], trace[] } so two runs can be diffed for determinism.
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&seed=7" --scenario progress/qa/qa_slice.mjs --sheet --out ...
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [], trace: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const r2 = (v) => Math.round(v * 1000) / 1000;
  const hero = () => E(() => { const h = window.__KCA.game.world.query({ kind: 'hero', alive: false })[0]; return { id: h.id, x: h.pos.x, y: h.pos.y, z: h.pos.z, vx: h.vel.x, vy: h.vel.y, vz: h.vel.z, state: h.fsm.name, facing: h.facing, hitstop: h.hitstop, invuln: h.invuln, hp: h.hp, move: h.moveId }; });
  const place = (x, z, facing = 1) => E(([x, z, f]) => { const h = window.__KCA.game.world.query({ kind: 'hero', alive: false })[0]; h.pos.set(x, 0, z); h.vel.set(0, 0, 0); h.prevPos.copy(h.pos); h.facing = f; h.endMove && h.endMove(); h.fsm.go('idle'); }, [x, z, facing]);
  const trace = async (label) => { const h = await hero(); R.trace.push([label, r2(h.x), r2(h.y), r2(h.z), h.state]); return h; };
  const tick = () => E(() => window.__KCA.game.tick);
  const evs = (type, since) => E(([t, s]) => window.__KCA.events(t, s), [type, since]);

  // ---------- info() contract fields
  const info0 = await E(() => window.__KCA.info());
  const need = ['ready', 'mode', 'fps', 'drawCalls', 'triangles', 'geometries', 'textures', 'programs', 'actors', 'enemies', 'heroes', 'tick', 'time', 'timeScale', 'stage', 'flow', 'session', 'quality', 'errors'];
  const missing = need.filter((k) => !(k in info0));
  const hNeed = ['id', 'hero', 'hp', 'maxHp', 'x', 'y', 'z', 'state', 'pots', 'tier', 'player'];
  const hMissing = info0.heroes[0] ? hNeed.filter((k) => !(k in info0.heroes[0])) : hNeed;
  ok('info() has all §6 fields', !missing.length && !hMissing.length, { missing, hMissing, stage: info0.stage, flow: info0.flow, hero: info0.heroes[0] });
  ok('hero is Brann with 48 HP', info0.heroes[0] && info0.heroes[0].hero === 'brann' && info0.heroes[0].maxHp === 48, info0.heroes[0]);

  // ---------- clean arena
  await E(() => { const k = window.__KCA; k.debug.god(true); k.game.levels.scriptEnabled = false; k.game.levels.phase = 'idle'; for (const a of k.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  await api.advance(300);
  const band = await E(() => window.__KCA.game.world.band);

  // ---------- 8-way walk
  const dirs = [['right'], ['left'], ['up'], ['down'], ['right', 'up'], ['right', 'down'], ['left', 'up'], ['left', 'down']];
  const walk = [];
  for (const d of dirs) {
    await place(7, 0, 1); await api.advance(100);
    const a = await hero();
    for (const k of d) await api.hold(1, k, true);
    await api.advance(500);
    const mid = await hero();
    for (const k of d) await api.hold(1, k, false);
    await api.advance(200);
    const b = await trace('walk:' + d.join('+'));
    const ex = d.includes('right') ? 1 : d.includes('left') ? -1 : 0, ez = d.includes('down') ? 1 : d.includes('up') ? -1 : 0;
    const dx = b.x - a.x, dz = b.z - a.z;
    const good = (ex ? Math.sign(dx) === ex && Math.abs(dx) > 0.8 : Math.abs(dx) < 0.05) && (ez ? Math.sign(dz) === ez && Math.abs(dz) > 0.5 : Math.abs(dz) < 0.05) && Math.abs(b.y) < 1e-6;
    walk.push({ d: d.join('+'), dx: r2(dx), dz: r2(dz), vx: r2(mid.vx), vz: r2(mid.vz), state: mid.state, good });
  }
  ok('8-way walk on belt plane (signs + magnitudes, y stays 0)', walk.every((w) => w.good), walk);
  const wr = walk[0];
  ok('walk speed ≈ 3.2 m/s', Math.abs(Math.abs(wr.vx) - 3.2) < 0.25 && wr.state === 'walk', { vx: wr.vx, state: wr.state });
  // Depth clamp
  await place(7, 0, 1); await api.hold(1, 'down', true); await api.advance(3500); await api.hold(1, 'down', false); await api.advance(100);
  const zc = await hero();
  await place(7, 0, 1); await api.hold(1, 'up', true); await api.advance(3500); await api.hold(1, 'up', false); await api.advance(100);
  const zc2 = await hero();
  ok('depth band clamps the hero', Math.abs(zc.z - band.zMax) < 0.02 && Math.abs(zc2.z - band.zMin) < 0.02, { band, zNear: r2(zc.z), zFar: r2(zc2.z) });

  // ---------- double-tap run
  await place(3, 0, 1); await api.advance(200);
  await api.press(1, 'right', 50); await api.advance(80); await api.hold(1, 'right', true); await api.advance(300);
  const run1 = await hero(); await api.advance(300); const run2 = await hero();
  await api.hold(1, 'right', false); await api.advance(300);
  const runV = (run2.x - run1.x) / 0.3;
  ok('double-tap → run at ≈ 7 m/s', run1.state === 'run' && Math.abs(runV - 7) < 0.8, { state: run1.state, speed: r2(runV) });
  // single tap should NOT run
  await place(3, 0, 1); await api.advance(300);
  await api.hold(1, 'right', true); await api.advance(300); const nr = await hero(); await api.hold(1, 'right', false); await api.advance(200);
  ok('single press walks (no run)', nr.state === 'walk', { state: nr.state });

  // ---------- jump with gravity
  await place(6, 0, 1); await api.advance(200);
  await api.press(1, 'jump', 50);
  const ys = [];
  for (let i = 0; i < 70; i++) { await api.advance(1000 / 60); const h = await hero(); ys.push([r2(h.y), h.state]); }
  const maxY = Math.max(...ys.map((v) => v[0]));
  const tApex = ys.findIndex((v) => v[0] === maxY) + 1;
  const tLand = ys.findIndex((v, i) => i > 3 && v[0] === 0);
  ok('jump apex ≈ 2.1 m, parabolic, lands', Math.abs(maxY - 2.1) < 0.15 && tLand > 40 && tLand < 62 && ys[ys.length - 1][0] === 0, { maxY, tApexTicks: tApex, tLandTicks: tLand, states: [...new Set(ys.map((v) => v[1]))] });
  R.trace.push(['jump', ys.map((v) => v[0])]);
  await api.advance(300);

  // ---------- light string vs a brainless marauder
  await place(6, 0, 1);
  await E(async () => { const s = await window.__KCA.debug.spawn('marauder', 7.3, 0); const e = window.__KCA.game.world.byId.get(s.id); e.brain = null; e.facing = -1; window.__qaFoe = s.id; });
  await api.advance(400);
  const foe = () => E(() => { const e = window.__KCA.game.world.byId.get(window.__qaFoe); return e ? { x: e.pos.x, y: e.pos.y, z: e.pos.z, hp: e.hp, state: e.fsm.name, hitstop: e.hitstop } : null; });
  const f0 = await foe();
  let t0 = await tick();
  const series = [];
  const stepN = async (n) => { for (let i = 0; i < n; i++) { await api.advance(1000 / 60); const h = await hero(); const f = await foe(); series.push({ t: await tick(), hs: h.hitstop, hm: h.move, fs: f.state, fhs: f.hitstop, fx: r2(f.x), fy: r2(f.y) }); } };
  await api.press(1, 'light', 50); await stepN(10);
  await api.press(1, 'light', 50); await stepN(10);
  await api.press(1, 'light', 50); await stepN(30);
  await api.frames(2, 120, 'string');
  const hits = (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero'));
  const kds = await evs('knockdown', t0);
  const moveSeq = hits.map((e) => e.summary.moveId);
  const f1 = await foe();
  const hsSeen = series.some((s) => s.hs > 0) && series.some((s) => s.fhs > 0);
  const stunSeen = series.some((s) => s.fs === 'hitstun');
  const kdSeen = series.some((s) => s.fs === 'knockdown' || s.fs === 'down');
  ok('3-hit light string light_1→light_2→light_3 connects', moveSeq[0] === 'light_1' && moveSeq[1] === 'light_2' && (moveSeq[2] === 'light_3'), { moveSeq, damage: hits.map((e) => e.summary.damage) });
  ok('last hit knocks down (knockdown event + foe state)', hits.length >= 3 && hits[2].summary.knockdown === true && kdSeen && kds.length >= 1, { lastHit: hits[2] && hits[2].summary, kdEvents: kds.length, states: [...new Set(series.map((s) => s.fs))] });
  ok('hits cause hitstop on attacker+victim, hit reaction and knockback', hsSeen && stunSeen && f1.x - f0.x > 0.5, { hitstopSeen: hsSeen, hitstun: stunSeen, knockbackDx: r2(f1.x - f0.x), maxFoeY: Math.max(...series.map((s) => s.fy)) });
  R.trace.push(['string', series.map((s) => [s.t, s.hs, s.fs, s.fx])]);
  // string must NOT continue on whiff
  await api.advance(2500);
  await place(2, 0, 1); await api.advance(200);
  t0 = await tick();
  await api.press(1, 'light', 50); await api.advance(150); await api.press(1, 'light', 50); await api.advance(150); await api.press(1, 'light', 50); await api.advance(500);
  const whiffStarts = (await evs('attackStart', t0)).filter((e) => String(e.summary.actor).startsWith('hero')).map((e) => e.summary.moveId);
  ok('string does NOT continue on whiff', !whiffStarts.includes('light_2') && !whiffStarts.includes('light_3'), { whiffStarts });

  // ---------- run attack
  await E(() => { const e = window.__KCA.game.world.byId.get(window.__qaFoe); e.hp = e.maxHp; });
  await api.advance(1500);
  let F = await foe();
  await place(F.x - 4.5, F.z, 1); await api.advance(200);
  t0 = await tick();
  await api.press(1, 'right', 50); await api.advance(80); await api.hold(1, 'right', true); await api.advance(250);
  const hrun = await hero();
  await api.press(1, 'light', 50); await api.frames(2, 100, 'runatk'); await api.hold(1, 'right', false); await api.advance(700);
  let h2 = (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero')).map((e) => e.summary.moveId);
  ok('run attack (double-tap → Light) connects', hrun.state === 'run' && h2.includes('run_attack'), { stateBefore: hrun.state, hits: h2 });

  // ---------- jump attack
  await api.advance(2000);
  F = await foe();
  await place(F.x - 1.1, F.z, 1); await api.advance(200);
  t0 = await tick();
  await api.press(1, 'jump', 50); await api.advance(330); await api.press(1, 'light', 50); await api.frames(2, 100, 'jumpatk'); await api.advance(700);
  h2 = (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero')).map((e) => e.summary);
  ok('jump attack connects and knocks down', h2.some((s) => s.moveId === 'jump_attack' && s.knockdown), { hits: h2.map((s) => [s.moveId, s.knockdown]) });

  // ---------- back attack (Light+Jump)
  await api.advance(2000);
  F = await foe();
  await place(F.x + 1.0, F.z, 1); await api.advance(200); // foe BEHIND the hero
  t0 = await tick();
  await E(() => { window.__KCA.input.press(1, 'light', 50); window.__KCA.input.press(1, 'jump', 50); });
  await api.advance(600);
  const baStarts = (await evs('attackStart', t0)).filter((e) => String(e.summary.actor).startsWith('hero')).map((e) => e.summary.moveId);
  h2 = (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero')).map((e) => e.summary.moveId);
  ok('back attack (Light+Jump) hits a foe behind', baStarts.includes('back_attack') && h2.includes('back_attack'), { starts: baStarts, hits: h2 });

  // ---------- dodge
  await api.advance(1500);
  await place(8, 0, 1); await api.advance(200);
  t0 = await tick();
  const d0 = await hero();
  await api.press(1, 'dodge', 50);
  const dser = [];
  for (let i = 0; i < 26; i++) { await api.advance(1000 / 60); const h = await hero(); dser.push([r2(h.x), h.state, h.invuln]); }
  const dodgeEv = await evs('dodge', t0);
  ok('dodge: backstep roll with i-frames', dser.some((v) => v[1] === 'dodge') && dser.some((v) => v[2] > 0) && d0.x - dser[dser.length - 1][0] > 1.2 && dodgeEv.length >= 1, { dx: r2(dser[dser.length - 1][0] - d0.x), invulnTicks: dser.filter((v) => v[2] > 0).length, events: dodgeEv.length });
  // dodge actually avoids damage: hero not god, marauder smash during i-frames
  R.trace.push(['dodge', dser]);

  // ---------- enemies approach + attack
  await E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  await place(8, 0, 1); await api.advance(200);
  await E(async () => { await window.__KCA.debug.spawn('marauder', 13.5, 1.0); await window.__KCA.debug.spawn('marauder', 3.0, -1.0); });
  t0 = await tick();
  const dist = async () => E(() => { const h = window.__KCA.game.world.query({ kind: 'hero' })[0]; return window.__KCA.game.world.query({ team: 'enemies' }).map((e) => Math.round(Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) * 100) / 100); });
  const dA = await dist();
  await api.frames(3, 1000, 'enemies');
  await api.advance(3000);
  const dB = await dist();
  const eStarts = (await evs('attackStart', t0)).filter((e) => String(e.summary.actor).startsWith('enemy')).map((e) => e.summary.moveId);
  const eHits = (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('enemy'));
  ok('enemies approach the hero and attack', dB.every((d, i) => d < dA[i] - 1) && eStarts.length >= 1 && eHits.length >= 1, { before: dA, after: dB, enemyAttacks: eStarts, enemyHits: eHits.length });
  const hFin = await trace('end');
  R.trace.push(['enemies', dB]);

  // ---------- hitstop pressed-during-freeze (global) should not create a run
  await E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  await place(8, 0, 1); await api.advance(300);
  await E(() => window.__KCA.debug.hitstop(12));
  await api.press(1, 'right', 50); await api.advance(60); await api.hold(1, 'right', true); await api.advance(0);
  await api.advance(300);
  const hsRun = await hero(); await api.hold(1, 'right', false); await api.advance(200);
  ok('single tap during a global hitstop does not register as a double-tap run', hsRun.state !== 'run', { state: hsRun.state });

  const fin = await E(() => window.__KCA.info());
  ok('no runtime errors in info().errors', fin.errors.length === 0, fin.errors.slice(0, 5));
  R.final = { tick: fin.tick, heroes: fin.heroes, drawCalls: fin.drawCalls, triangles: fin.triangles };
  fs.writeFileSync(path.join(api.outDir, 'slice.json'), JSON.stringify(R, null, 1));
  await api.shot('slice_end');
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
