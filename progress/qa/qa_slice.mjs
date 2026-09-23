// QA r2 (foundation-engine) — gameplay slice with numeric checks (Brann). Does NOT throw on failed checks;
// writes outDir/slice.json { checks[], trace[], hash } so two runs can be diffed for determinism.
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&seed=7&placeholder=1" --scenario progress/qa/qa_slice.mjs --out ...
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export default async (api) => {
  const R = { checks: [], trace: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 600)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const r2 = (v) => Math.round(v * 1000) / 1000;
  const T = (n) => api.advance((1000 / 60) * n);
  const hero = () => E(() => { const h = window.__KCA.game.world.query({ kind: 'hero', alive: false })[0]; return { id: h.id, x: h.pos.x, y: h.pos.y, z: h.pos.z, vx: h.vel.x, vy: h.vel.y, vz: h.vel.z, state: h.fsm.name, facing: h.facing, hitstop: h.hitstop, invuln: h.invuln, hp: h.hp, move: h.moveId, ts: window.__KCA.game.timeScale }; });
  const place = (x, z, facing = 1) => E(([x, z, f]) => { const h = window.__KCA.game.world.query({ kind: 'hero', alive: false })[0]; h.endMove && h.endMove(); h.pos.set(x, 0, z); h.vel.set(0, 0, 0); h.prevPos.copy(h.pos); h.facing = f; h.grounded = true; h.fsm.go('idle'); }, [x, z, facing]);
  const trace = async (label) => { const h = await hero(); R.trace.push([label, r2(h.x), r2(h.y), r2(h.z), h.state]); return h; };
  // NOTE: bus events are stamped with the PRE-increment tick, so events from the first stepped tick carry tick == game.tick; use tick-1 as sinceTick.
  const tick = () => E(() => window.__KCA.game.tick - 1);
  const evs = (type, since) => E(([t, s]) => window.__KCA.events(t, s), [type, since]);
  const heroHits = async (t0) => (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero'));
  const heroStarts = async (t0) => (await evs('attackStart', t0)).filter((e) => String(e.summary.actor).startsWith('hero')).map((e) => e.summary.moveId);
  const clearFoes = () => E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  // brainless marauder at an offset from the hero (dx along facing), full HP
  const fresh = async (dx, dz = 0, opts = {}) => {
    await clearFoes(); await T(1);
    await E(async ([dx, dz, o]) => { const k = window.__KCA; const h = k.game.world.query({ kind: 'hero' })[0]; const s = await k.debug.spawn('marauder', h.pos.x + dx, h.pos.z + dz, o); const e = k.game.world.byId.get(s.id); e.brain = null; e.facing = dx >= 0 ? -1 : 1; e.pos.x = h.pos.x + dx; e.pos.z = h.pos.z + dz; e.prevPos.copy(e.pos); window.__qaFoe = s.id; }, [dx, dz, opts]);
    await T(2);
  };
  const foe = () => E(() => { const e = window.__KCA.game.world.byId.get(window.__qaFoe); return e ? { x: e.pos.x, y: e.pos.y, z: e.pos.z, hp: e.hp, state: e.fsm.name, hitstop: e.hitstop, alive: e.alive } : null; });

  // ---------- info() contract fields
  const info0 = await E(() => window.__KCA.info());
  const need = ['ready', 'mode', 'fps', 'drawCalls', 'triangles', 'geometries', 'textures', 'programs', 'actors', 'enemies', 'heroes', 'tick', 'time', 'timeScale', 'stage', 'flow', 'session', 'quality', 'errors'];
  const missing = need.filter((k) => !(k in info0));
  const hNeed = ['id', 'hero', 'hp', 'maxHp', 'x', 'y', 'z', 'state', 'pots', 'tier', 'player'];
  const hMissing = info0.heroes[0] ? hNeed.filter((k) => !(k in info0.heroes[0])) : hNeed;
  ok('info() has all §6 fields', !missing.length && !hMissing.length && info0.ready === true, { missing, hMissing, ready: info0.ready, stage: info0.stage, flow: info0.flow });
  ok('hero is Brann with 48 HP (3×16)', info0.heroes[0] && info0.heroes[0].hero === 'brann' && info0.heroes[0].maxHp === 48 && info0.heroes[0].hp === 48, info0.heroes[0]);

  // ---------- clean arena
  await E(() => { const k = window.__KCA; k.debug.god(true); k.game.levels.scriptEnabled = false; k.game.levels.phase = 'idle'; });
  await clearFoes();
  await api.advance(300);
  const band = await E(() => window.__KCA.game.world.band);

  // ---------- 8-way walk
  const dirs = [['right'], ['left'], ['up'], ['down'], ['right', 'up'], ['right', 'down'], ['left', 'up'], ['left', 'down']];
  const walk = [];
  await E(() => window.__KCA.debug.kill('enemies')); await api.advance(1500); await clearFoes();
  const tw = await tick();
  for (const d of dirs) {
    await clearFoes(); await place(7, 0, 1); await api.advance(100);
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
    walk.push({ d: d.join('+'), dx: r2(dx), dz: r2(dz), vx: r2(mid.vx), vz: r2(mid.vz), state: mid.state, facing: mid.facing, good });
  }
  const hitsOnHero = (await evs('hit', tw)).filter((e) => String(e.summary.victim || e.summary.target || '').startsWith('hero')).map((e) => e.summary);
  ok('8-way walk on belt plane (signs + magnitudes, y stays 0)', walk.every((w) => w.good), { walk, hitsOnHero });
  ok('walk speed ≈ 3.2 m/s (DESIGN §8)', Math.abs(Math.abs(walk[0].vx) - 3.2) < 0.25 && walk[0].state === 'walk', { vx: walk[0].vx, state: walk[0].state });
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
  await place(3, 0, 1); await api.advance(300);
  await api.hold(1, 'right', true); await api.advance(300); const nr = await hero(); await api.hold(1, 'right', false); await api.advance(200);
  ok('single press walks (no run)', nr.state === 'walk', { state: nr.state });

  // ---------- jump (fixed height)
  const jumpOnce = async (holdMs) => {
    await place(6, 0, 1); await api.advance(200);
    await api.press(1, 'jump', holdMs);
    const ys = [];
    for (let i = 0; i < 70; i++) { await T(1); const h = await hero(); ys.push([r2(h.y), h.state]); }
    await api.advance(300);
    return ys;
  };
  const ys = await jumpOnce(50);
  const maxY = Math.max(...ys.map((v) => v[0]));
  const tApex = ys.findIndex((v) => v[0] === maxY) + 1;
  const tLand = ys.findIndex((v, i) => i > 3 && v[0] === 0);
  const ysLong = await jumpOnce(400);
  const maxY2 = Math.max(...ysLong.map((v) => v[0]));
  ok('jump apex ≈ 2.1 m, lands', Math.abs(maxY - 2.1) < 0.15 && tLand > 30 && tLand < 70 && ys[ys.length - 1][0] === 0, { maxY, tApexTicks: tApex, tLandTicks: tLand, states: [...new Set(ys.map((v) => v[1]))] });
  ok('jump height is fixed (tap vs long hold)', Math.abs(maxY - maxY2) < 0.02, { tap: maxY, hold400ms: maxY2 });
  R.trace.push(['jump', ys.map((v) => v[0])]);

  // ---------- light string, RANGE branch: light_1 → light_2 → light_3 (knockdown)
  await place(6, 0, 1); await fresh(1.6);
  const f0 = await foe();
  let t0 = await tick();
  const series = [];
  const stepN = async (n) => { for (let i = 0; i < n; i++) { await T(1); const h = await hero(); const f = await foe(); series.push({ t: await tick(), hs: h.hitstop, hm: h.move, fs: f.state, fhs: f.hitstop, fx: r2(f.x), fy: r2(f.y) }); } };
  for (let i = 0; i < 3; i++) { await api.press(1, 'light', 50); await stepN(i < 2 ? 12 : 34); }
  let hits = await heroHits(t0);
  const kds = await evs('knockdown', t0);
  const farSeq = hits.map((e) => e.summary.moveId);
  const f1 = await foe();
  const hsHero = series.filter((s) => s.hs > 0).length, hsFoe = series.filter((s) => s.fhs > 0).length;
  const stunSeen = series.some((s) => s.fs === 'hitstun');
  const kdSeen = series.some((s) => s.fs === 'knockdown' || s.fs === 'down');
  ok('range string light_1→light_2→light_3 connects', farSeq.join() === 'light_1,light_2,light_3', { farSeq, damage: hits.map((e) => e.summary.damage) });
  ok('range finisher knocks down', hits.length >= 3 && hits[2].summary.knockdown === true && kdSeen && kds.length >= 1, { lastHit: hits[2] && hits[2].summary, kdEvents: kds.length, states: [...new Set(series.map((s) => s.fs))] });
  ok('hitstop on attacker + victim, hitstun reaction, knockback', hsHero >= 4 && hsFoe >= 4 && stunSeen && f1.x - f0.x > 0.5, { hitstopTicksHero: hsHero, hitstopTicksFoe: hsFoe, hitstun: stunSeen, knockbackDx: r2(f1.x - f0.x), maxFoeY: Math.max(...series.map((s) => s.fy)) });
  R.trace.push(['string', series.map((s) => [s.t, s.hs, s.fs, s.fx])]);
  await api.frames(1, 16, 'string_end');

  // ---------- light string, CLOSE branch: light_1 → light_2 → pommel_1 → pommel_2 → close_finisher
  await place(6, 0, 1); await fresh(0.8);
  t0 = await tick();
  for (let i = 0; i < 5; i++) { await api.press(1, 'light', 50); await T(i < 4 ? 12 : 40); }
  hits = await heroHits(t0);
  const closeSeq = hits.map((e) => e.summary.moveId);
  const closeStarts = await heroStarts(t0);
  ok('close string light_1→light_2→pommel_1→pommel_2→close_finisher', closeSeq.join() === 'light_1,light_2,pommel_1,pommel_2,close_finisher', { closeSeq, closeStarts });
  ok('close finisher knocks down', hits.length >= 5 && hits[4].summary.knockdown === true, { last: hits[hits.length - 1] && hits[hits.length - 1].summary });
  // throw (DESIGN: "kick or throw, hold ← or → to aim"): hold toward during finisher
  await place(6, 0, 1); await fresh(0.8);
  t0 = await tick();
  for (let i = 0; i < 4; i++) { await api.press(1, 'light', 50); await T(12); }
  await api.hold(1, 'left', true); await api.press(1, 'light', 50); await T(50); await api.hold(1, 'left', false);
  const thrStarts = await heroStarts(t0);
  const thrEv = [...(await evs('throw', t0)), ...(await evs('grab', t0))];
  ok('close branch can end in an aimed THROW (hold ←/→)', thrStarts.some((m) => /throw/.test(m)) || thrEv.length > 0, { starts: thrStarts, throwEvents: thrEv.length });

  // ---------- string must NOT continue on whiff
  await clearFoes(); await place(2, 0, 1); await api.advance(200);
  t0 = await tick();
  for (let i = 0; i < 3; i++) { await api.press(1, 'light', 50); await api.advance(150); }
  await api.advance(400);
  const whiffStarts = await heroStarts(t0);
  ok('string does NOT continue on whiff', whiffStarts.length >= 1 && !whiffStarts.includes('light_2') && !whiffStarts.includes('light_3'), { whiffStarts });

  // ---------- launcher: light, light, heavy
  await place(6, 0, 1); await fresh(1.2);
  t0 = await tick();
  let fy = 0;
  await api.press(1, 'light', 50); await T(12); await api.press(1, 'light', 50); await T(12); await api.press(1, 'heavy', 50);
  for (let i = 0; i < 50; i++) { await T(1); const f = await foe(); fy = Math.max(fy, f.y); }
  const lSeq = (await heroHits(t0)).map((e) => e.summary.moveId);
  ok('launcher (L,L,Heavy) launches the foe high', lSeq.includes('launcher') && fy > 1.5, { seq: lSeq, foeMaxY: r2(fy) });
  await api.advance(1500);

  // ---------- run (dash) attack
  await place(3, 0, 1); await fresh(4.5);
  t0 = await tick();
  await api.press(1, 'right', 50); await api.advance(80); await api.hold(1, 'right', true); await api.advance(250);
  const hrun = await hero();
  await api.press(1, 'light', 50); await api.frames(2, 100, 'runatk'); await api.hold(1, 'right', false); await api.advance(700);
  let h2 = (await heroHits(t0)).map((e) => e.summary.moveId);
  ok('dash attack (double-tap → Light) connects', hrun.state === 'run' && h2.includes('run_attack'), { stateBefore: hrun.state, hits: h2 });

  // ---------- jump attack (in place)
  await place(6, 0, 1); await fresh(1.1);
  t0 = await tick();
  await api.press(1, 'jump', 50); await api.advance(330); await api.press(1, 'light', 50); await api.frames(2, 100, 'jumpatk'); await api.advance(700);
  h2 = (await heroHits(t0)).map((e) => e.summary);
  ok('jump attack connects and knocks down', h2.some((s) => s.moveId === 'jump_attack' && s.knockdown), { hits: h2.map((s) => [s.moveId, s.knockdown]) });

  // ---------- Death Stab: dash → jump → Light at the apex (foe teleported under the plunge)
  await clearFoes(); await place(2, 0, 1); await api.advance(200);
  await api.press(1, 'right', 50); await api.advance(80); await api.hold(1, 'right', true); await api.advance(300);
  await api.press(1, 'jump', 50);
  let dsApex = null;
  for (let i = 0; i < 40; i++) { await T(1); const h = await hero(); if (h.vy < 2.5 && h.y > 0.5) { dsApex = h; break; } }
  t0 = await tick();
  await api.press(1, 'light', 50); await T(3);
  await E(async () => { const k = window.__KCA; const h = k.game.world.query({ kind: 'hero' })[0]; const s = await k.debug.spawn('marauder', h.pos.x + 0.6, h.pos.z); const e = k.game.world.byId.get(s.id); e.brain = null; e.facing = -1; window.__qaFoe = s.id; });
  await api.hold(1, 'right', false);
  await api.frames(3, 100, 'deathstab'); await api.advance(500);
  const dsStarts = await heroStarts(t0);
  const dsHits = (await heroHits(t0)).map((e) => e.summary);
  ok('Death Stab starts from dash-jump + Light at apex', dsStarts.includes('death_stab'), { starts: dsStarts, atApex: dsApex && { y: r2(dsApex.y), vy: r2(dsApex.vy), state: dsApex.state } });
  ok('Death Stab hits big (≥ 14 dmg) and knocks down', dsHits.some((s) => s.moveId === 'death_stab' && s.damage >= 14 && s.knockdown), { hits: dsHits.map((s) => [s.moveId, s.damage, s.knockdown]) });

  // ---------- back attack (Light+Jump) vs a foe behind
  await place(6, 0, 1); await fresh(-1.0);
  t0 = await tick();
  await E(() => { window.__KCA.input.press(1, 'light', 50); window.__KCA.input.press(1, 'jump', 50); });
  await api.advance(600);
  const baStarts = await heroStarts(t0);
  h2 = (await heroHits(t0)).map((e) => e.summary);
  ok('back attack (Light+Jump) hits a foe behind and knocks down', baStarts.includes('back_attack') && h2.some((s) => s.moveId === 'back_attack' && s.knockdown), { starts: baStarts, hits: h2.map((s) => [s.moveId, s.knockdown]) });

  // ---------- dodge (neutral = backstep roll) with i-frames
  await clearFoes(); await place(8, 0, 1); await api.advance(200);
  t0 = await tick();
  const d0 = await hero();
  await api.press(1, 'dodge', 50);
  const dser = [];
  for (let i = 0; i < 26; i++) { await T(1); const h = await hero(); dser.push([r2(h.x), h.state, h.invuln]); }
  ok('dodge: roll with i-frames', dser.some((v) => v[1] === 'dodge') && dser.some((v) => v[2] > 0) && Math.abs(dser[dser.length - 1][0] - d0.x) > 1.2 && (await evs('dodge', t0)).length >= 1, { dx: r2(dser[dser.length - 1][0] - d0.x), invulnTicks: dser.filter((v) => v[2] > 0).length });
  R.trace.push(['dodge', dser]);

  // ---------- perfect dodge → 0.6 s slow-mo; and a late/early dodge does NOT trigger it; hero takes no damage
  await E(() => window.__KCA.debug.god(false));
  const pd = async (leadTicks) => {
    await place(8, 0, 1); await fresh(1.2); await api.advance(100);
    await E(() => { const h = window.__KCA.game.world.query({ kind: 'hero' })[0]; h.hp = h.maxHp; });
    const tt = await tick();
    await E(() => { const k = window.__KCA; const e = k.game.world.byId.get(window.__qaFoe); const h = k.game.world.query({ kind: 'hero' })[0]; e.attackWith('swing', h); });
    await T(12 - leadTicks); await api.press(1, 'dodge', 50);
    let minTs = 1; const tsSeries = [];
    for (let i = 0; i < 60; i++) { await T(1); const h = await hero(); minTs = Math.min(minTs, h.ts); if (i % 5 === 0) tsSeries.push(r2(h.ts)); }
    const d = (await evs('dodge', tt)).map((e) => e.summary);
    const hh = await hero();
    await api.advance(800);
    return { lead: leadTicks, perfect: d.some((s) => s.perfect === true || s.perfect === 'true'), minTs: r2(minTs), hp: hh.hp, tsSeries, dodgeEv: d };
  };
  const pdGood = await pd(3);
  const pdEarly = await pd(12);
  ok('perfect dodge (hit arrives ≤6 ticks after dodge) → slow-mo, no damage', pdGood.perfect && pdGood.minTs < 0.5 && pdGood.hp === 48, pdGood);
  ok('early dodge (12 ticks before hit) is NOT perfect', !pdEarly.perfect && pdEarly.minTs > 0.95, pdEarly);
  await E(() => window.__KCA.debug.god(true));

  // ---------- enemies approach + attack (real AI)
  await clearFoes();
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
  await trace('end');
  R.trace.push(['enemies', dB]);

  // ---------- dash-attack uniqueness per hero (data): clash priority + reach + damage differ
  const dash = await E(async () => { const out = {}; for (const id of ['brann', 'seraphine', 'gorrim']) { const m = (await import(`/src/characters/movesets/${id}.js`)).default.moves.run_attack; out[id] = { clash: m.clash, anim: m.anim || 'run_attack', reach: m.hits[0].box.x + m.hits[0].box.w / 2, dmg: m.hits[0].damage, y: m.hits[0].box.y }; } return out; });
  const cl = Object.values(dash).map((d) => d.clash);
  ok('unique dash attack per hero (distinct clash priority; Seraphine widest reach)', new Set(cl).size === 3 && dash.seraphine.reach >= Math.max(dash.brann.reach, dash.gorrim.reach), dash);

  const fin = await E(() => window.__KCA.info());
  ok('no runtime errors in info().errors', fin.errors.length === 0, fin.errors.slice(0, 5));
  R.final = { tick: fin.tick, heroes: fin.heroes.map((h) => ({ ...h, x: r2(h.x), z: r2(h.z), y: r2(h.y) })) };
  R.hash = crypto.createHash('sha1').update(JSON.stringify([R.trace, R.final])).digest('hex');
  fs.writeFileSync(path.join(api.outDir, 'slice.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed hash=${R.hash}`);
};
