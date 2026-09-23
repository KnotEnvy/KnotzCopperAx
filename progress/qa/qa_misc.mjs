// QA r2 (foundation-engine) — remaining __KCA/debug contract details + bonus autoClear → next stage.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const stageId = await E(() => window.__KCA.info().stage.id);
  if (stageId === 'bonus') {
    const t0 = await E(() => window.__KCA.game.tick - 1);
    const auto = await E(async () => (await import('/src/levels/stages/bonus.js')).default.autoClear);
    const trail = [];
    for (let i = 0; i < 12; i++) { await api.advance(2500); trail.push(await E(() => { const i = window.__KCA.info(); return `${i.flow}:${i.stage.id}:${i.stage.phase}`; })); }
    const sc = await E((t) => window.__KCA.events('stageClear', t).length, t0);
    ok('bonus camp (no screens) auto-clears after autoClear s and flows to the next stage', sc >= 1 && trail.some((s) => !s.includes(':bonus:')), { autoClear: auto, stageClear: sc, trail });
  } else {
    const r = await E(async () => {
      const k = window.__KCA, g = k.game, d = k.debug, out = {};
      const inp = g.input.players[0];
      k.input.press(1, 'heavy', 500); let held = 0; for (let i = 0; i < 45; i++) { await k.advance(1000 / 60); if (inp.isDown('heavy')) held++; }
      out.pressMsHeldTicks = held;
      k.input.hold(1, 'right', true); await k.advance(100); const dn = inp.isDown('right'); k.input.releaseAll(); await k.advance(50); out.releaseAll = dn && !inp.isDown('right');
      // manual clock: no ticks pass in real time
      const t0 = g.tick; await new Promise((r) => setTimeout(r, 600)); out.manualClockHolds = g.tick === t0;
      d.timeScale(0.5); await k.advance(100); out.timeScale = k.info().timeScale; d.timeScale(1); await k.advance(50);
      out.actors = Array.isArray(d.actors()) && d.actors().length; out.heroes = Array.isArray(d.heroes()) && d.heroes().length;
      try { d.hitboxes(true); await k.advance(100); d.hitboxes(false); out.hitboxes = 'ok'; } catch (e) { out.hitboxes = String(e); }
      try { const s = await d.skinCheck('p1'); out.skinCheck = s && typeof s === 'object' ? Object.keys(s).slice(0, 8) : String(s); } catch (e) { out.skinCheck = 'threw ' + String(e); }
      k.register('qa', { v: 42 }); out.register = k.qa && k.qa.v === 42 ? 'k.qa' : (k.ns && k.ns.qa ? 'k.ns.qa' : Object.keys(k).filter((x) => /qa/.test(x)).join(','));
      const tc = g.tick - 1; d.cast(1, 1); await k.advance(3000); out.debugCast = k.events('magicCast', tc).length; await new Promise((r) => setTimeout(r, 800)); await k.advance(3000); out.debugCastAfterRealWait = k.events('magicCast', tc).length;
      const s = await d.spawn('pot', g.world.query({ kind: 'hero' })[0].pos.x + 1.5, 0); out.spawnPot = s && (s.kind || s.type);
      const s2 = await d.spawn('cluckhorn', g.world.query({ kind: 'hero' })[0].pos.x + 4, 0); out.spawnMount = s2 && (s2.kind || s2.type);
      d.setHP('p1', 10); await k.advance(50); out.setHP = k.info().heroes[0].hp;
      out.errors = k.info().errors.slice(0, 3);
      return out;
    });
    ok('__KCA.input.press(p, a, ms) holds for ms of SIM time (500 ms ≈ 30 ticks)', Math.abs(r.pressMsHeldTicks - 30) <= 2, { heldTicks: r.pressMsHeldTicks });
    ok('input.releaseAll releases held actions', r.releaseAll, { releaseAll: r.releaseAll });
    ok('manual clock: no sim ticks pass in real time', r.manualClockHolds, {});
    ok('debug.timeScale / actors / heroes / hitboxes / skinCheck / register / setHP / spawn pot+mount', r.timeScale === 0.5 && r.actors > 0 && r.heroes > 0 && r.hitboxes === 'ok' && Array.isArray(r.skinCheck) && r.register === 'k.qa' && r.setHP === 10 && !!r.spawnPot && !!r.spawnMount, r);
    ok('debug.cast(player, tier) casts within sim time', r.debugCast >= 1, { debugCast: r.debugCast, afterRealWait: r.debugCastAfterRealWait });
    await api.shot('misc');
  }
  fs.writeFileSync(path.join(api.outDir, 'misc.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
