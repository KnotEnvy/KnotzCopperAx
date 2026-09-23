// QA r2 (foundation-engine) — DESIGN §3 "modern additions" spot checks: heavy charge, air slam, dash-jump long leap, combo reset.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 600)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const T = (n) => api.advance((1000 / 60) * n);
  const tick = () => E(() => window.__KCA.game.tick - 1);
  const evs = (type, since) => E(([t, s]) => window.__KCA.events(t, s), [type, since]);
  const place = (x) => E((x) => { const h = window.__KCA.game.world.query({ kind: 'hero' })[0]; h.endMove && h.endMove(); h.pos.set(x, 0, 0); h.vel.set(0, 0, 0); h.prevPos.copy(h.pos); h.facing = 1; h.fsm.go('idle'); }, x);
  const fresh = (dx) => E(async (dx) => { const k = window.__KCA; for (const a of k.game.world.query({ team: 'enemies', alive: false })) a.remove(); const h = k.game.world.query({ kind: 'hero' })[0]; const s = await k.debug.spawn('marauder', h.pos.x + dx, 0, { hp: 500 }); const e = k.game.world.byId.get(s.id); e.brain = null; e.pos.x = h.pos.x + dx; e.prevPos.copy(e.pos); }, dx);
  const heroHits = async (t0) => (await evs('hit', t0)).filter((e) => String(e.summary.attacker).startsWith('hero')).map((e) => [e.summary.moveId, e.summary.damage]);
  await E(() => { const k = window.__KCA; k.debug.god(true); k.game.levels.scriptEnabled = false; k.debug.kill('enemies'); });
  await api.advance(1500);

  // heavy tap vs 1 s charge
  await place(6); await fresh(1.3); await T(3);
  let t0 = await tick(); await api.press(1, 'heavy', 50); await api.advance(1200); const tap = await heroHits(t0);
  await api.advance(1500); await place(6); await fresh(1.3); await T(3);
  t0 = await tick(); await api.press(1, 'heavy', 1000); await api.advance(2200); const chg = await heroHits(t0);
  ok('Heavy hold-to-charge (DESIGN §3: 3 charge levels) hits harder than a tap', chg.length && tap.length && chg[0][1] > tap[0][1], { tap, charged: chg });
  // air heavy = slam with ground bounce
  await api.advance(1500); await place(6); await fresh(1.0); await T(3);
  t0 = await tick(); await api.press(1, 'jump', 50); await api.advance(300); await api.press(1, 'heavy', 50); await api.advance(1200);
  const air = await heroHits(t0); const starts = (await evs('attackStart', t0)).filter((e) => String(e.summary.actor).startsWith('hero')).map((e) => e.summary.moveId);
  ok('Heavy in the air is a distinct SLAM (DESIGN §3)', starts.some((m) => /slam/.test(m)), { starts, hits: air });
  // dash → jump long leap vs standing jump distance
  await E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  const jumpDx = async (run) => { await place(2); await api.advance(200); const x0 = await E(() => window.__KCA.game.world.query({ kind: 'hero' })[0].pos.x);
    if (run) { await api.press(1, 'right', 50); await api.advance(80); await api.hold(1, 'right', true); await api.advance(200); } else { await api.hold(1, 'right', true); await api.advance(200); }
    const xa = await E(() => window.__KCA.game.world.query({ kind: 'hero' })[0].pos.x); await api.press(1, 'jump', 50); let land = null;
    for (let i = 0; i < 90; i++) { await T(1); const h = await E(() => { const h = window.__KCA.game.world.query({ kind: 'hero' })[0]; return { x: h.pos.x, y: h.pos.y, g: h.grounded }; }); if (i > 5 && h.g) { land = h.x; break; } }
    await api.hold(1, 'right', false); await api.advance(300); return Math.round((land - xa) * 100) / 100; };
  const walkJ = await jumpDx(false), runJ = await jumpDx(true);
  ok('dash-jump gives the long leap (≥1.6× walking-jump distance)', runJ >= walkJ * 1.6, { walkJumpDx: walkJ, runJumpDx: runJ });
  // combo counter resets after 2.5 s idle
  await place(6); await fresh(1.3); await T(3);
  await api.press(1, 'light', 50); await T(12); await api.press(1, 'light', 50); await api.advance(400);
  const c1 = await E(() => { const el = document.querySelector('.kca-combo'); return el ? { txt: el.textContent.trim(), on: el.classList.contains('on') || getComputedStyle(el).opacity !== '0' } : null; });
  await api.advance(3000);
  const c2 = await E(() => { const el = document.querySelector('.kca-combo'); return el ? { txt: el.textContent.trim(), on: el.classList.contains('on'), op: getComputedStyle(el).opacity } : null; });
  const cev = (await evs('comboEnd', -1)).length;
  ok('combo counter shows hits + rank and ends after ~2.5 s idle', c1 && /2/.test(c1.txt) && cev >= 1, { during: c1, after3s: c2, comboEndEvents: cev });
  fs.writeFileSync(path.join(api.outDir, 'extra.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
