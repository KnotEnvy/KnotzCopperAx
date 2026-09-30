// AI depth-spread audit (enemies-ai r8): do crowd fights use the whole walkable depth, or collapse onto ONE screen row?
// Samples every AI_EVERY ticks (default 20) the projected FEET row (screen y in px of the 1600x900 viewport) of every
// standing, on-screen, non-boss foe and hero, then reports how far the feet rows are spread apart.
//   node tools/capture.mjs --url "/?mode=showcase&what=ai&id=crowd" --scenario tools/scenarios/ai_depth.mjs --out <dir>
// Env: AI_SECONDS (default 40), AI_EVERY, AI_FLAGS='{json}' (director A/B hooks), AI_SEED (seeded respawns), AI_NOSHOT=1
// Writes ai_depth.json:
//   samples          samples with >= 4 standing foes on screen
//   spreadPx         mean / p10 / min of (max feet y - min feet y) over the foes (px)
//   rows             mean number of distinct feet rows (foes clustered when < ROW_PX apart)
//   oneRow           fraction of samples where ALL foes' feet lie within 60 px (a single-file conga line)
//   spread150        fraction of samples with spreadPx >= 150 (three readable depth bands)
//   zSpread          mean world z spread (m); frontBack = mean of (max z - min z) among the foes
//   heroRow          mean number of foes standing in the hero's own row (|dy| < 40 px) -> attackers
//   fused            fraction of samples where two foes overlap on screen (|dx| < 0.8 m projected AND |dy| < 55 px)
export default async (api) => {
  const secs = Number(process.env.AI_SECONDS || 40);
  const every = Number(process.env.AI_EVERY || 20);
  const E = (fn, arg) => api.evalGame(fn, arg);
  if (process.env.AI_FLAGS) await E((f) => Object.assign(window.__KCA.game.ai.director, f), JSON.parse(process.env.AI_FLAGS));
  await E((cfg) => {
    const k = window.__KCA, g = k.game;
    k.debug.god(true);
    const S = (window.__DEPTH = { seed: cfg.seed, n: 0, spread: [], rows: [], oneRow: 0, spread150: 0, zs: [], heroRow: [], fused: 0, last: [] });
    const cam = () => g.cameraRig && g.cameraRig.camera;
    const STAND = (e) => e.alive && !e.removed && e.pos.y < 0.5 && !(e.fsm && e.fsm.is('thrown', 'grabbed', 'clinch', 'bones', 'rise', 'dead', 'enter'));
    const sample = () => {
      if (g.tick % cfg.every) return;
      const c = cam(); if (!c) return;
      const W = window.innerWidth, H = window.innerHeight;
      const V = c.position.constructor;
      const proj = (x, z) => { const v = new V(x, 0, z).project(c); return { px: (v.x + 1) / 2 * W, py: (1 - v.y) / 2 * 900, on: v.z < 1 && Math.abs(v.x) < 0.98 }; }; // py normalised to a 900 px tall viewport
      const foes = g.world.query({ team: 'enemies' }).filter((e) => e.kind !== 'boss' && e.typeId !== 'thief' && STAND(e)).map((e) => ({ e, p: proj(e.pos.x, e.pos.z) })).filter((o) => o.p.on && o.p.py > 0 && o.p.py < 900);
      if (foes.length < 4) return;
      const ys = foes.map((o) => o.p.py), zs = foes.map((o) => o.e.pos.z);
      const spread = Math.max(...ys) - Math.min(...ys);
      const sorted = ys.slice().sort((a, b) => a - b);
      let rows = 1; for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] >= 45) rows++;
      const hero = g.world.query({ kind: 'hero' })[0];
      const hp = hero ? proj(hero.pos.x, hero.pos.z) : null;
      const inHeroRow = hp ? foes.filter((o) => Math.abs(o.p.py - hp.py) < 40).length : 0;
      let fused = false;
      const D = g.ai && g.ai.director, SX = (e) => (D && D.sx ? D.sx(e.pos.x, e.pos.z) : e.pos.x);
      const tag = (e) => e.fsm.name + '/' + (e.brain && e.brain.mode) + (g.ai.tokens && g.ai.tokens.has(e) ? 'T' : '');
      for (let i = 0; i < foes.length && !fused; i++) for (let j = i + 1; j < foes.length; j++) if (Math.abs(SX(foes[i].e) - SX(foes[j].e)) < 0.8 && Math.abs(foes[i].p.py - foes[j].p.py) < 55) { fused = true; const k = [tag(foes[i].e), tag(foes[j].e)].sort().join(' + '); (S.fusedCause = S.fusedCause || {})[k] = (S.fusedCause[k] || 0) + 1; break; }
      S.n++; (S.series = S.series || []).push([g.tick, Math.round(spread), foes.length, hero ? +hero.pos.z.toFixed(1) : null, rows]); S.spread.push(spread); S.rows.push(rows); S.zs.push(Math.max(...zs) - Math.min(...zs)); S.heroRow.push(inHeroRow);
      if (spread < 60) S.oneRow++;
      if (spread >= 150) S.spread150++;
      if (fused) S.fused++;
      if (S.last.length >= 8) S.last.shift();
      S.last.push({ t: g.tick, hero: hero ? [+hero.pos.x.toFixed(1), +hero.pos.z.toFixed(1), Math.round(hp.py)] : null, rows: hero && D && D._rowSt && D._rowSt.get(hero.id) ? [D._rowSt.get(hero.id).mode, +D._rowSt.get(hero.id).a.toFixed(2), +D._rowSt.get(hero.id).b.toFixed(2)] : null, foes: foes.map((o) => [o.e.typeId[0] + o.e.id, o.e.brain && o.e.brain.mode, +o.e.pos.x.toFixed(1), +o.e.pos.z.toFixed(1), Math.round(o.p.py), o.e.aiSlot ? o.e.aiSlot.row + ':' + (o.e.aiSlot.dz != null ? o.e.aiSlot.dz.toFixed(1) : '?') : '-', o.e.fsm && o.e.fsm.name]) });
    };
    const sys = { name: 'depth-probe', order: 99, update: sample };
    if (g.addSystem) g.addSystem(sys); else if (g.systems) g.systems.push(sys);
  }, { every, seed: Number(process.env.AI_SEED || 12345) });
  for (let s = 0; s < secs; s += 2) {
    await api.advance(2000);
    if (s % 20 === 0 && !process.env.AI_NOSHOT) { try { await api.frames(1, 16, 'dpt'); } catch (err) { api.log('frame skipped: ' + String(err.message).slice(0, 120)); } }
    await E(() => { // keep the crowd topped up (seeded, same as ai_spacing)
      const k = window.__KCA, g = k.game, S = window.__DEPTH;
      if (!S.comp) S.comp = g.world.query({ team: 'enemies' }).map((e) => e.typeId).filter((t) => t !== 'thief');
      const R = () => ((S.rs = ((S.rs ?? Number(S.seed || 12345)) * 1103515245 + 12345) >>> 0) / 4294967296);
      const alive = g.world.query({ team: 'enemies' }).map((e) => e.typeId);
      for (const c of S.comp) { const i = alive.indexOf(c); if (i >= 0) { alive.splice(i, 1); continue; } const h = g.world.query({ kind: 'hero' })[0]; k.debug.spawn(c, (h ? h.pos.x : 0) + (R() < 0.5 ? -7 : 7), (R() - 0.5) * 2, {}); }
    });
  }
  const out = await E(() => {
    const S = window.__DEPTH, avg = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null);
    const sorted = S.spread.slice().sort((a, b) => a - b);
    return { samples: S.n, spreadPx: { mean: avg(S.spread), p10: sorted.length ? Math.round(sorted[Math.floor(sorted.length * 0.1)]) : null, min: sorted.length ? Math.round(sorted[0]) : null, max: sorted.length ? Math.round(sorted[sorted.length - 1]) : null },
      rows: avg(S.rows), oneRow: S.n ? +(S.oneRow / S.n).toFixed(3) : null, spread150: S.n ? +(S.spread150 / S.n).toFixed(3) : null, zSpread: avg(S.zs), heroRow: avg(S.heroRow), fused: S.n ? +(S.fused / S.n).toFixed(3) : null,
      fusedCause: S.fusedCause || {}, series: S.series, last: S.last, errors: window.__KCA.info().errors.slice(-4) };
  });
  api.log('DEPTH ' + JSON.stringify({ ...out, last: undefined, series: undefined }));
  const fs = await import('node:fs'), path = await import('node:path');
  fs.writeFileSync(path.join(api.outDir, 'ai_depth.json'), JSON.stringify(out, null, 2));
};
