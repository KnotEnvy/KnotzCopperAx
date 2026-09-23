// QA r2 (foundation-engine) — magic ladder per hero vs DESIGN §2 canon (tap spends all / hold picks a tier),
// HUD tier boxes, pot cap, tier damage 4/8/16/24/32/40. Tests every hero present (use p1 + p2).
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=seraphine&p2=gorrim&placeholder=1" --scenario progress/qa/qa_magic.mjs --out ...
import fs from 'node:fs';
import path from 'node:path';

const CANON = {
  brann: { max: 6, tierOf: [0, 1, 1, 2, 2, 3, 4], th: [1, 3, 5, 6] },
  seraphine: { max: 9, tierOf: [0, 1, 1, 1, 1, 2, 3, 4, 5, 6], th: [1, 5, 6, 7, 8, 9] },
  gorrim: { max: 4, tierOf: [0, 1, 2, 2, 3], th: [1, 2, 4] },
};
const DMG = [4, 8, 16, 24, 32, 40];

export default async (api) => {
  const R = { checks: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const T = (n) => api.advance((1000 / 60) * n);
  const tick = () => E(() => window.__KCA.game.tick - 1);
  const evs = (type, since) => E(([t, s]) => window.__KCA.events(t, s), [type, since]);
  const setPots = (p, n) => E(([p, n]) => { const h = window.__KCA.game.world.query({ kind: 'hero', alive: false }).find((a) => a.playerIndex === p - 1); h.pots = n; }, [p, n]);
  const waitIdle = async (p) => { for (let i = 0; i < 40; i++) { const st = await E((p) => window.__KCA.game.world.query({ kind: 'hero', alive: false }).find((a) => a.playerIndex === p - 1).fsm.name, p); if (st === 'idle') return i; await api.advance(250); } return -1; };
  const H = (p) => E((p) => window.__KCA.info().heroes.find((h) => h.player === p), p);

  await E(() => { const k = window.__KCA; k.debug.god(true); k.game.levels.scriptEnabled = false; k.debug.kill('enemies'); });
  await api.advance(1500);
  await E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
  const heroes = (await E(() => window.__KCA.info().heroes)).map((h) => [h.player, h.hero]);
  { // does the FIRST cast start within the sim step, or only after real time passes (untracked async load)?
    const p = heroes[0][0]; await setPots(p, 1); const t0 = await tick();
    await api.press(p, 'magic', 50); await api.advance(1000);
    const simOnly = (await evs('magicCast', t0)).length;
    await E(() => new Promise((r) => setTimeout(r, 1500)));
    const afterRealWait = (await evs('magicCast', t0)).length;
    await api.advance(100); const afterNextAdvance = (await evs('magicCast', t0)).length;
    ok('first cast is deterministic: magicCast fires within 1 s of SIM time (spell load tracked by advance)', simOnly >= 1, { simOnly, afterRealWait, afterNextAdvance });
    await api.advance(6000); await waitIdle(p);
  }

  for (const [p, id] of heroes) {
    const C = CANON[id];
    // ladder: pots → tier (info().heroes[].tier)
    const lad = [];
    for (let n = 0; n <= C.max; n++) { await setPots(p, n); await T(1); const h = await H(p); lad.push([n, h.pots, h.tier]); }
    ok(`${id}: pot→tier ladder matches DESIGN §2`, lad.every(([n, pots, tier]) => pots === n && tier === C.tierOf[n]), { got: lad.map((v) => `${v[0]}:${v[2]}`).join(' '), want: C.tierOf.map((t, n) => `${n}:${t}`).join(' ') });
    // HUD tier boxes
    const hud = await E((p) => { const el = document.querySelector(`.kca-pp.p${p}`); return el ? { tiers: el.querySelectorAll('.kca-tier').length, pots: el.querySelectorAll('.kca-pot').length } : null; }, p);
    ok(`${id}: HUD shows ${C.th.length} numbered tier boxes holding ${C.max} pot slots`, hud && hud.tiers === C.th.length && hud.pots === C.max, hud);
    // pot cap via a real pickup
    await setPots(p, C.max - 1); await E((p) => window.__KCA.debug.pots(p, 99), p); const viaDebug = (await H(p)).pots; await setPots(p, C.max);
    await E(async (p) => { const k = window.__KCA; const h = k.game.world.query({ kind: 'hero' }).find((a) => a.playerIndex === p - 1); await k.debug.spawn('pot', h.pos.x, h.pos.z); }, p);
    await api.advance(1500);
    const capped = await H(p);
    const t0cap = await tick();
    ok(`${id}: pots cap at ${C.max} (pickup + debug.pots add)`, capped.pots === C.max && viaDebug === C.max, { afterPickup: capped.pots, debugAdd99: viaDebug });

    // target dummy with huge HP to read spell damage
    const castTest = async (pots, mode, holdTicks = 0) => {
      await E(() => { for (const a of window.__KCA.game.world.query({ team: 'enemies', alive: false })) a.remove(); });
      await E(async (p) => { const k = window.__KCA; const h = k.game.world.query({ kind: 'hero' }).find((a) => a.playerIndex === p - 1); const s = await k.debug.spawn('marauder', h.pos.x + 3, h.pos.z, { hp: 5000 }); const e = k.game.world.byId.get(s.id); e.brain = null; window.__qaT = s.id; }, p);
      await api.advance(300);
      await setPots(p, pots);
      const t0 = await tick();
      const hp0 = await E(() => window.__KCA.game.world.byId.get(window.__qaT).hp);
      if (mode === 'tap') await api.press(p, 'magic', 50);
      else { await api.hold(p, 'magic', true); await T(holdTicks); await api.hold(p, 'magic', false); }
      await api.advance(5000); const idleWait = await waitIdle(p);
      const cast = (await evs('magicCast', t0)).map((e) => e.summary);
      const sel = (await evs('magicSelect', t0)).map((e) => e.summary.tier);
      const hp1 = await E(() => { const e = window.__KCA.game.world.byId.get(window.__qaT); return e ? e.hp : null; });
      const h = await H(p);
      return { idleWait, pots, mode, holdTicks, castTier: cast[0] && cast[0].tier, casts: cast.length, sel, potsAfter: h.pots, dmg: hp1 === null ? null : hp0 - hp1 };
    };
    const full = await castTest(C.max, 'tap');
    const top = C.th.length;
    ok(`${id}: TAP at ${C.max} pots casts T${top} and spends all`, full.castTier === top && full.potsAfter === 0, full);
    const midPots = C.th[1] ?? 1; // lowest count reaching T2
    const mid = await castTest(midPots + (C.tierOf[midPots + 1] === 2 ? 1 : 0), 'tap');
    ok(`${id}: TAP at ${mid.pots} pots casts T${C.tierOf[mid.pots]} and spends ALL ${mid.pots}`, mid.castTier === C.tierOf[mid.pots] && mid.potsAfter === 0, mid);
    const hold1 = await castTest(C.max, 'hold', 40);
    ok(`${id}: HOLD ~40 ticks steps down to T${top - 1} and spends only its threshold (${C.th[top - 2]})`, hold1.castTier === top - 1 && hold1.potsAfter === C.max - C.th[top - 2], hold1);
    const holdLong = await castTest(C.max, 'hold', 145);
    ok(`${id}: long HOLD walks down to T1 (costs 1 pot)`, holdLong.castTier === 1 && holdLong.potsAfter === C.max - 1, holdLong);
    const dm = [full, hold1, holdLong].filter((r) => r.castTier).map((r) => ({ tier: r.castTier, dmg: r.dmg, want: DMG[r.castTier - 1] }));
    ok(`${id}: spell damage per tier ≈ 4/8/16/24/32/40 (DESIGN §2)`, dm.length === 3 && dm.every((d) => d.dmg !== null && Math.abs(d.dmg - d.want) <= Math.max(2, d.want * 0.15)), dm);
    void t0cap;
  }
  await api.shot('magic_end');
  const fin = await E(() => window.__KCA.info());
  ok('no runtime errors in info().errors', fin.errors.length === 0, fin.errors.slice(0, 5));
  fs.writeFileSync(path.join(api.outDir, 'magic.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
