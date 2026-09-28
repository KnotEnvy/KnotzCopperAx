// AI contact-spacing audit (enemies-ai r4): bot heroes vs an AI showcase crowd, sampling every contact frame
// (a hit between a hero and an enemy) for crowd spacing.
//   node tools/capture.mjs --url "/?mode=showcase&what=ai&id=crowd" --scenario tools/scenarios/ai_spacing.mjs --out <dir>
// Env: AI_SECONDS (default 30). Writes ai_spacing.json:
//   contacts            contact frames sampled
//   minPair             closest two grounded, standing foes near the hero on any contact frame (m, euclidean x/z)
//   under1              contact frames with a pair < 1.0 m
//   engaged3            contact frames with ≥ 3 foes engaged (within 3.2 m x / 1.4 m z of that hero, standing)
//   bothSides3          …of those, frames with foes on BOTH sides of the hero
//   maxTargetsPerSwing  most distinct foes one hero attack run hit; swingHist = histogram
//   SCREEN-X (r5, side camera: depth-stacked bodies merge into one blob):
//   pairX08            contact frames with two near foes < 0.8 m apart in x (any depth)
//   heroX06            contact frames with a foe < 0.6 m in x from the hero (any depth)
//   minPairX           smallest x gap between two near foes on any contact frame; worstX = samples
export default async (api) => {
  const secs = Number(process.env.AI_SECONDS || 30);
  const E = (fn, arg) => api.evalGame(fn, arg);
  if (process.env.AI_NOHANDOVER) await E(() => { window.__KCA.game.ai.director.noHandover = true; }); // A/B the r5 front-row hand-over
  await E(() => {
    const k = window.__KCA, g = k.game;
    k.debug.god(true);
    const S = (window.__SPACING = { contacts: 0, minPair: 99, pairX08: 0, heroX06: 0, minPairX: 99, worstX: [], under1: 0, engaged3: 0, bothSides3: 0, swings: new Map(), worst: [] });
    const STAND = (e) => e.alive && !e.removed && e.pos.y < 0.5 && !(e.fsm && e.fsm.is('thrown', 'grabbed', 'clinch', 'bones', 'rise', 'down', 'knockdown', 'getup', 'dead'));
    let lastTick = -1;
    g.bus.on('hit', (ev) => {
      const a = ev.attacker, t = ev.target;
      if (!a || !t) return;
      const hero = a.kind === 'hero' ? a : t.kind === 'hero' ? t : null;
      const foe = hero === a ? t : a;
      if (!hero || !foe || foe.team !== 'enemies') return;
      if (a.kind === 'hero' && a.attack) {
        let set = S.swings.get(a.attack); if (!set) S.swings.set(a.attack, (set = new Set()));
        set.add(t.id);
      }
      if (g.tick === lastTick) return;
      lastTick = g.tick;
      S.contacts++;
      const near = g.world.query({ team: 'enemies' }).filter((e) => e.kind !== 'boss' && STAND(e) && Math.abs(e.pos.x - hero.pos.x) < 4 && Math.abs(e.pos.z - hero.pos.z) < 2);
      let m = 99;
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) m = Math.min(m, Math.hypot(near[i].pos.x - near[j].pos.x, near[i].pos.z - near[j].pos.z));
      if (m < S.minPair) S.minPair = m;
      let mx = 99;
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) mx = Math.min(mx, Math.abs(near[i].pos.x - near[j].pos.x));
      if (mx < S.minPairX) S.minPairX = mx;
      // cause histogram: states of every pair closer than 0.8 m in x (fsm/brain mode, X = crossing), with depth gap
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
        const A = near[i], B = near[j];
        if (Math.abs(A.pos.x - B.pos.x) >= 0.8) continue;
        const tag = (e) => e.fsm.name + '/' + (e.brain && e.brain.mode) + (e.aiCrossing ? 'X' : '');
        const k = [tag(A), tag(B)].sort().join(' + ') + (Math.abs(A.pos.z - B.pos.z) < 0.6 ? ' ~z' : ' dz');
        (S.xCause = S.xCause || {})[k] = (S.xCause[k] || 0) + 1;
      }
      for (const e of near) if (Math.abs(e.pos.x - hero.pos.x) < 0.6) { const k = e.fsm.name + '/' + (e.brain && e.brain.mode) + (e.aiCrossing ? 'X' : ''); (S.hCause = S.hCause || {})[k] = (S.hCause[k] || 0) + 1; }
      const hx = near.some((e) => Math.abs(e.pos.x - hero.pos.x) < 0.6);
      if (hx) S.heroX06++;
      if (mx < 0.8) S.pairX08++;
      if (mx < 0.6) S.pairX06 = (S.pairX06 || 0) + 1;
      if ((mx < 0.8 || hx) && S.worstX.length < 8) S.worstX.push({ tick: g.tick, dx: +mx.toFixed(2), hero: [+hero.pos.x.toFixed(2), +hero.pos.z.toFixed(2)], foes: near.map((e) => [e.typeId, e.fsm.name, e.brain && e.brain.mode, +e.pos.x.toFixed(2), +e.pos.z.toFixed(2), e.aiCrossing ? 'X' : '']) });
      if (m < 1.0) { S.under1++; if (S.worst.length < 6) S.worst.push({ tick: g.tick, d: +m.toFixed(2), foes: near.map((e) => [e.typeId, e.fsm.name, +e.pos.x.toFixed(2), +e.pos.z.toFixed(2)]) }); }
      const eng = near.filter((e) => (!e.aiTarget || e.aiTarget === hero) && Math.abs(e.pos.x - hero.pos.x) < 3.2 && Math.abs(e.pos.z - hero.pos.z) < 1.4);
      if (eng.length >= 3) {
        S.engaged3++;
        const l = eng.some((e) => e.pos.x < hero.pos.x - 0.2), r = eng.some((e) => e.pos.x > hero.pos.x + 0.2);
        if (l && r) S.bothSides3++;
        else if ((S.oneSide = S.oneSide || []).push({ tick: g.tick, hero: [hero.id, +hero.pos.x.toFixed(2), +hero.pos.z.toFixed(2)], heroes: g.world.query({ kind: 'hero' }).map((h) => [h.id, +h.pos.x.toFixed(1), +h.pos.z.toFixed(1)]), foes: g.world.query({ team: 'enemies' }).map((e) => [e.typeId, e.fsm.name, e.brain && e.brain.mode, +e.pos.x.toFixed(1), +e.pos.z.toFixed(1), e.aiTarget && e.aiTarget.id, g.ai.tokens.has(e) ? "T" : "", e.aiSlot && e.aiSlot.side]) }) > 4) S.oneSide.shift();
      }
    });
  });
  for (let s = 0; s < secs; s += 2) {
    await api.advance(2000);
    if (s % 10 === 0) await api.frames(1, 16, 'spc');
    // keep the crowd topped up (same as ai_balance): respawn KO'd foes off to a side
    await E(() => {
      const k = window.__KCA, g = k.game;
      const n = g.world.query({ team: 'enemies' }).length;
      if (!window.__SPACING.comp) window.__SPACING.comp = g.world.query({ team: 'enemies' }).map((e) => e.typeId).filter((t) => t !== 'thief');
      const comp = window.__SPACING.comp, alive = g.world.query({ team: 'enemies' }).map((e) => e.typeId);
      for (const c of comp) { const i = alive.indexOf(c); if (i >= 0) { alive.splice(i, 1); continue; } const h = g.world.query({ kind: 'hero' })[0]; k.debug.spawn(c, (h ? h.pos.x : 0) + (Math.random() < 0.5 ? -7 : 7), (Math.random() - 0.5) * 2, {}); }
      return n;
    });
  }
  const out = await E(() => {
    const S = window.__SPACING, hist = {};
    let mx = 0;
    for (const set of S.swings.values()) { hist[set.size] = (hist[set.size] || 0) + 1; mx = Math.max(mx, set.size); }
    const d = window.__KCA.game.ai.director.stats;
    return { contacts: S.contacts, pairX08: S.pairX08, pairX06: S.pairX06 || 0, heroX06: S.heroX06, minPairX: +S.minPairX.toFixed(2), minPair: +S.minPair.toFixed(2), under1: S.under1, engaged3: S.engaged3, bothSides3: S.bothSides3, maxTargetsPerSwing: mx, swingHist: hist, xCause: S.xCause || {}, hCause: S.hCause || {}, worstX: S.worstX, worst: S.worst, oneSide: S.oneSide || [], directorMinSep: d.minSep != null ? +d.minSep.toFixed(2) : null, errors: window.__KCA.info().errors.slice(-4) };
  });
  api.log('SPACING ' + JSON.stringify(out));
  const fs = await import('node:fs'), path = await import('node:path');
  fs.writeFileSync(path.join(api.outDir, 'ai_spacing.json'), JSON.stringify(out, null, 2));
};
