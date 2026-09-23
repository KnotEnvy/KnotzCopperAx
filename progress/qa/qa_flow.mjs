// QA r2 (foundation-engine) — flow/contract checks: GO after wave clear, camera lock/follow, drop-in, HUD life bars,
// perf with 2 heroes + enemies, __KCA contract details, ENGINE_API functional spot-checks, CONTINUE countdown, GAME OVER.
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&seed=3&placeholder=1" --scenario progress/qa/qa_flow.mjs --out ...
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const T = (n) => api.advance((1000 / 60) * n);
  const tick = () => E(() => window.__KCA.game.tick - 1);
  const evs = (type, since) => E(([t, s]) => window.__KCA.events(t, s), [type, since]);
  const r2 = (v) => Math.round(v * 100) / 100;
  const st = () => E(() => { const k = window.__KCA, g = k.game, i = k.info(); const h = g.world.query({ kind: 'hero', alive: false }); return { stage: i.stage, phase: g.levels.phase, lock: g.cameraRig.lock && { ...g.cameraRig.lock }, camX: g.camera.position.x, heroes: h.map((a) => ({ p: a.playerIndex, x: a.pos.x, st: a.fsm.name, hp: a.hp })), enemies: i.enemies, go: !!document.querySelector('.kca-go.on') }; });

  // ================= 1. __KCA contract details
  const c = await E(() => { const k = window.__KCA; const d = k.debug || {}; return {
    ready: k.ready instanceof Promise || typeof (k.ready && k.ready.then) === 'function', setManualClock: typeof k.setManualClock, advance: typeof k.advance,
    input: ['press', 'hold', 'releaseAll'].map((f) => typeof (k.input && k.input[f])), events: typeof k.events, info: typeof k.info, game: !!k.game, register: typeof k.register,
    debug: Object.fromEntries(['spawn', 'setHP', 'kill', 'god', 'pots', 'cast', 'timeScale', 'hitstop', 'hitboxes', 'skinCheck', 'actors', 'heroes', 'events'].map((f) => [f, typeof d[f]])) }; });
  const missingDebug = Object.entries(c.debug).filter(([, t]) => t !== 'function').map(([f]) => f);
  ok('__KCA surface matches ARCHITECTURE §6', c.ready && c.setManualClock === 'function' && c.advance === 'function' && c.input.every((t) => t === 'function') && c.events === 'function' && c.register === 'function' && c.game && !missingDebug.length, { ...c, missingDebug });
  // advance(ms) steps fixed 60 Hz ticks
  const tk0 = await E(() => window.__KCA.game.tick); await api.advance(500); const tk1 = await E(() => window.__KCA.game.tick);
  ok('advance(500) steps 30 fixed ticks', tk1 - tk0 === 30, { ticks: tk1 - tk0 });
  // events(type, sinceTick) off-by-one probe: an event emitted in the very next stepped tick
  const probe = await E(async () => { const k = window.__KCA, g = k.game; const t = g.tick; g.bus.emit('qa:probe', {}); const a = k.events('qa:probe', t).length, b = k.events('qa:probe', t - 1).length; return { tickNow: t, stamped: g.bus.recent.filter((e) => e.type === 'qa:probe').map((e) => e.tick), sinceNow: a, sincePrev: b }; });
  const probe2 = await E(async () => { const k = window.__KCA, g = k.game; const t = g.tick; k.input.press(1, 'jump', 50); await k.advance(1000 / 60); const r = { sinceT: k.events('jump', t).length, sinceTminus1: k.events('jump', t - 1).length, tickAfter: g.tick }; await k.advance(1500); return r; });
  ok('events(type, sinceTick=game.tick) includes events from the next stepped tick', probe2.sinceT === probe2.sinceTminus1 && probe2.sinceT > 0, { direct: probe, jumpPressNextTick: probe2, note: 'bus stamps events with the pre-increment tick (Game.step increments after systems run)' });

  // ================= 2. Screen lock → wave clear → GO → camera follows → next lock
  const s0 = await st();
  ok('stage starts locked on screen 0 in fight phase', s0.phase === 'fight' && s0.lock && s0.stage.screen === 0 && s0.enemies > 0, s0);
  await E(() => window.__KCA.debug.god(true));
  let t0 = await tick();
  let s1 = s0;
  for (let i = 0; i < 12 && s1.phase !== 'go'; i++) { await E(() => window.__KCA.debug.kill('enemies')); await api.advance(1500); s1 = await st(); }
  const clr = await evs('screenClear', t0), go = await evs('go', t0), waves = await evs('waveStart', t0);
  ok('all waves cleared → screenClear + GO event + GO arrow shown + lock widened', s1.phase === 'go' && clr.length >= 1 && go.length >= 1 && s1.go && s1.lock && s1.lock.xMax > s0.lock.xMax, { phase: s1.phase, clear: clr.length, go: go.length, goArrow: s1.go, wavesSeen: waves.length, lock0: s0.lock, lock1: s1.lock });
  await api.shot('go_arrow');
  // walk right: camera follows, next screen locks
  t0 = await tick();
  const camTrail = [];
  await api.hold(1, 'right', true);
  for (let i = 0; i < 14; i++) { await api.advance(500); const s = await st(); camTrail.push([r2(s.heroes[0].x), r2(s.camX), s.phase, s.stage.screen]); }
  await api.hold(1, 'right', false);
  const s2 = await st();
  const lk = await evs('screenLock', t0);
  const follows = camTrail[camTrail.length - 1][1] - camTrail[0][1] > 3;
  ok('camera follows the hero right and the next screen locks (screenLock idx 1, fight)', follows && lk.some((e) => e.summary.index === 1) && s2.stage.screen === 1 && !s2.go, { camTrail, locks: lk.map((e) => e.summary), s2: { phase: s2.phase, screen: s2.stage.screen, lock: s2.lock } });
  // push against the lock's right edge: hero and camera must be held inside the lock
  await api.hold(1, 'right', true); await api.advance(4000); await api.hold(1, 'right', false);
  const s3 = await st();
  const halfW = await E(() => window.__KCA.game.cameraRig.halfWidth());
  ok('camera/hero held by the screen lock', s3.lock && s3.heroes[0].x <= s3.lock.xMax + 0.05 && s3.camX + halfW <= s3.lock.xMax + 1.0, { heroX: r2(s3.heroes[0].x), camX: r2(s3.camX), halfW: r2(halfW), lock: s3.lock });

  // ================= 3. 2P drop-in (START mid-stage)
  t0 = await tick();
  await api.press(2, 'start', 50); await api.advance(2000); await api.advance(50); // DOM reflects the previous rendered frame
  const joined = await E(() => window.__KCA.info());
  const pj = await evs('playerJoin', t0);
  const hud2 = await E(() => { const el = document.querySelector('.kca-pp.p2'); return el ? { empty: el.classList.contains('empty'), name: (el.querySelector('.nm') || {}).textContent, blocks: el.querySelectorAll('.kca-block').length } : null; });
  ok('P2 drops in with START mid-stage (free hero, HUD slot filled)', joined.heroes.length === 2 && joined.heroes.some((h) => h.player === 2) && pj.length >= 1 && hud2 && !hud2.empty, { heroes: joined.heroes.map((h) => [h.player, h.hero, h.hp]), playerJoin: pj.length, hud2 });

  // ================= 4. Perf: 2 heroes + enemies (stage 1)
  await E(async () => { const k = window.__KCA; const h = k.game.world.query({ kind: 'hero' })[0]; for (let i = 0; i < 5; i++) await k.debug.spawn('marauder', h.pos.x + 2 + i * 0.8, -1.5 + i * 0.7); });
  await api.advance(1200);
  const perf = await E(() => { const i = window.__KCA.info(); return { drawCalls: i.drawCalls, triangles: i.triangles, geometries: i.geometries, textures: i.textures, programs: i.programs, actors: i.actors, enemies: i.enemies, heroes: i.heroes.length, quality: i.quality }; });
  ok('perf: stage 1, 2 heroes + ≥5 enemies within budget (≤400 draws, ≤1.5M tris)', perf.heroes === 2 && perf.enemies >= 5 && perf.drawCalls <= 400 && perf.triangles <= 1.5e6, perf);
  R.perf = perf;
  await api.shot('perf_2p');

  // ================= 5. HUD life bars: 3 blocks × 16 HP, partial fill
  await E(() => { const k = window.__KCA; k.debug.kill('enemies'); k.debug.setHP('p1', 40); });
  await api.advance(1500);
  const life = await E(() => { const blocks = [...document.querySelectorAll('.kca-pp.p1 .kca-block')]; return blocks.map((b) => { const f = b.querySelector('.fill'); const r = f.getBoundingClientRect(), R = b.getBoundingClientRect(); return Math.round((r.width / Math.max(1, R.width)) * 100) / 100; }); });
  const hp40 = await E(() => window.__KCA.info().heroes.find((h) => h.player === 1).hp);
  ok('HUD: 3 life blocks; 40/48 HP shows full, full, half', life.length === 3 && life[0] > 0.9 && life[1] > 0.9 && life[2] > 0.35 && life[2] < 0.65 && hp40 === 40, { fills: life, hp: hp40 });
  await E(() => window.__KCA.debug.setHP('p1', 48));

  // ================= 6. ENGINE_API functional spot-checks
  const A = await E(async () => {
    const k = window.__KCA, g = k.game, out = {};
    // (a) game.after(ticks, fn) → cancel ; game.wait
    let fired = 0, fired2 = 0; g.after(10, () => { fired++; }); const cancel = g.after(10, () => { fired2++; }); cancel();
    await k.advance((1000 / 60) * 9); const at9 = fired; await k.advance((1000 / 60) * 2);
    out.after = { at9, at11: fired, cancelled: fired2 === 0, waitIsPromise: typeof g.wait === 'function' && typeof (g.wait(1) || {}).then === 'function' };
    // (b) game.hitstop freezes game.tick
    const tA = g.tick; g.hitstop(6); await k.advance((1000 / 60) * 6); out.hitstop = { tickDelta: g.tick - tA };
    await k.advance(200);
    // (c) bus.scope() on/dispose
    const sc = g.bus.scope(); let n = 0; sc.on('qa:x', () => n++); g.bus.emit('qa:x'); sc.dispose(); g.bus.emit('qa:x'); out.scope = { calls: n };
    // (d) enemy API + tokens (≤2 attackers per player)
    const hero = g.world.query({ kind: 'hero' })[0];
    const ids = []; for (let i = 0; i < 3; i++) ids.push((await k.debug.spawn('marauder', hero.pos.x + 3 + i, 0)).id);
    const es = ids.map((id) => g.world.byId.get(id)); es.forEach((e) => { e.brain = null; });
    out.enemyApi = ['moveTo', 'stopMoving', 'attackWith', 'faceToward'].map((f) => [f, typeof es[0][f]]);
    const x0 = es[0].pos.x; for (let i = 0; i < 18; i++) { es[0].moveTo(hero.pos.x, hero.pos.z, 1); await k.advance(1000 / 60); } out.moveToDx = Math.round((es[0].pos.x - x0) * 100) / 100; es[0].stopMoving();
    const tS = g.tick - 1; es[1].attackWith('swing', hero); await k.advance(50); out.attackWith = k.events('attackStart', tS).filter((e) => String(e.summary.actor).includes('marauder')).map((e) => e.summary.moveId);
    for (const e of es) g.ai.tokens.release(e);
    out.tokens = es.map((e) => g.ai.tokens.request(e, hero)); for (const e of es) g.ai.tokens.release(e);
    // (e) world.query near + world.sorted far→near
    out.near = g.world.query({ team: 'enemies', near: { x: es[0].pos.x, z: es[0].pos.z, r: 0.3 } }).length;
    const sorted = g.world.sorted().map((a) => a.pos.z); out.sortedFarToNear = sorted.every((z, i) => i === 0 || z >= sorted[i - 1] - 1e-6);
    // (f) fsm.define custom state + virtual input press(ticks) semantics
    hero.fsm.define({ qaState: { enter(a) { a.__qa = 1; }, update(a) { return a.fsm.ticks >= 3 ? 'idle' : undefined; } } }); hero.fsm.go('qaState'); await k.advance((1000 / 60) * 5);
    out.fsmDefine = { entered: hero.__qa === 1, backToIdle: hero.fsm.name };
    const inp = g.input.players[0]; g.input.virtual(1).press('heavy', 20); let held = 0; for (let i = 0; i < 30; i++) { await k.advance(1000 / 60); if (inp.isDown('heavy')) held++; }
    out.virtualPressTicks = held;
    out.rng = { rng: typeof (g.rng && (g.rng.next || g.rng.float || g.rng.range)), fxRng: typeof (g.fxRng && (g.fxRng.next || g.fxRng.float || g.fxRng.range)) };
    for (const e of es) e.remove();
    return out;
  });
  ok('ENGINE_API §1 game.after(ticks)/cancel fires on the sim clock', A.after.at9 === 0 && A.after.at11 === 1 && A.after.cancelled && A.after.waitIsPromise, A.after);
  ok('ENGINE_API §1 game.hitstop(ticks) freezes game.tick', A.hitstop.tickDelta === 0, A.hitstop);
  ok('ENGINE_API §1 bus.scope() listeners stop after dispose()', A.scope.calls === 1, A.scope);
  ok('ENGINE_API §3 enemy.moveTo/stopMoving/attackWith/faceToward work', A.enemyApi.every(([, t]) => t === 'function') && A.moveToDx < -0.3 && A.attackWith.includes('swing'), { api: A.enemyApi, moveToDx: A.moveToDx, attackWith: A.attackWith });
  ok('ENGINE_API §3 attack tokens: at most 2 attackers per player', A.tokens[0] === true && A.tokens[1] === true && A.tokens[2] === false, { tokens: A.tokens });
  ok('ENGINE_API §2 world.query near / world.sorted far→near', A.near >= 1 && A.sortedFarToNear, { near: A.near, sorted: A.sortedFarToNear });
  ok('ENGINE_API §2 fsm.define + go custom state', A.fsmDefine.entered && A.fsmDefine.backToIdle === 'idle', A.fsmDefine);
  ok('ENGINE_API §2 input.virtual(1).press(action, TICKS) holds ~20 ticks', Math.abs(A.virtualPressTicks - 20) <= 2, { heldTicks: A.virtualPressTicks });
  ok('ENGINE_API §1 game.rng / game.fxRng exist', A.rng.rng === 'function' && A.rng.fxRng === 'function', A.rng);

  // ================= 7. CONTINUE countdown → take continue; P2 lapses → out; last player out → GAME OVER
  await E(() => { const k = window.__KCA, s = k.game.session; s.autoContinue = false; k.debug.god(false); s.players[0].lives = 1; s.players[1].lives = 1; });
  t0 = await tick();
  await E(() => window.__KCA.debug.kill('p1'));
  await api.advance(1500);
  
  const hudC = async (p) => E((p) => { const el = document.querySelector(`.kca-pp.p${p} .kca-continue`); return el ? { on: el.classList.contains('on'), digit: (el.querySelector('b') || {}).textContent, visible: getComputedStyle(el).opacity !== '0' && getComputedStyle(el).display !== 'none' } : null; }, p);
  const cA = await hudC(1);
  await api.advance(3000);
  const cB = await hudC(1);
  const sess = await E(() => window.__KCA.info().session);
  const cs = await evs('continueStart', t0); const ctk = (await evs('continueTick', t0)).map((e) => e.summary.seconds);
  await api.shot('continue');
  ok('P1 death with 0 lives → CONTINUE? countdown shown and ticking (9…0)', cs.length >= 1 && cA && cA.on && cB && cB.on && Number(cA.digit) >= 8 && Number(cB.digit) <= Number(cA.digit) - 2, { continueStart: cs.length, continueTicks: ctk, hudAt1_5s: cA, hudAt4_5s: cB, session: sess });
  t0 = await tick();
  await api.press(1, 'start', 50); await api.advance(3000);
  const ct = await evs('continueTaken', t0);
  const afterCont = await E(() => window.__KCA.info());
  const p1 = afterCont.heroes.find((h) => h.player === 1);
  ok('START during countdown continues: hero back with 48 HP, continues−1', ct.length >= 1 && p1 && p1.hp === 48 && afterCont.session[0].continues === 2, { continueTaken: ct.length, p1, session: afterCont.session[0] });
  // P2: no continues → out; then P1 with 0 continues → GAME OVER
  t0 = await tick();
  await E(() => { const s = window.__KCA.game.session; s.players[1].continues = 0; s.players[1].lives = 1; });
  await E(() => window.__KCA.debug.kill('p2')); await api.advance(3000);
  const po = await evs('playerOut', t0);
  await E(() => { const s = window.__KCA.game.session; s.players[0].continues = 0; s.players[0].lives = 1; });
  await E(() => window.__KCA.debug.kill('p1')); await api.advance(4000);
  const gov = await evs('gameOver', t0);
  const fl = await E(() => ({ flow: window.__KCA.info().flow, goText: [...document.querySelectorAll('.kca-ui *')].map((e) => e.textContent).filter((t) => /GAME\s*OVER/i.test(t || '')).length }));
  await api.shot('gameover');
  ok('no continues left: playerOut, then GAME OVER when all players are out', po.length >= 1 && gov.length >= 1, { playerOut: po.map((e) => e.summary), gameOver: gov.length, flow: fl });

  const fin = await E(() => window.__KCA.info());
  ok('no runtime errors in info().errors', fin.errors.length === 0, fin.errors.slice(0, 5));
  fs.writeFileSync(path.join(api.outDir, 'flow.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
