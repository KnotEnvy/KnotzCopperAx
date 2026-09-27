// Boss fight probe (bosses agent). Use with /?mode=showcase&what=boss&id=<id>&scene=fight.
// Steps the fight in 1 s chunks up to BOSS_MAX seconds (default 150), logs boss HP/phase/state + hero damage taken,
// takes frames at BOSS_SHOTS (comma list of seconds, default "2,3.5,5,20,40,60,80,100") and writes boss_fight.json.
// BOSS_GOD=1 (default) keeps the heroes alive so TTK is measurable; damage the heroes WOULD take is still summed.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const MAX = Number(process.env.BOSS_MAX || 150);
  const shots = (process.env.BOSS_SHOTS || '2,3.5,5,20,40,60,80,100').split(',').map(Number);
  const god = process.env.BOSS_GOD !== '0';
  await api.evalGame((g) => {
    const K = window.__KCA;
    window.__bossLog = { dmg: 0, hits: 0, moves: {}, events: [] };
    const L = window.__bossLog;
    K.game.bus.on('hit', (e) => { if (e.target && e.target.kind === 'hero' && e.attacker && (e.attacker.kind === 'boss' || e.attacker.team === 'enemies')) { L.dmg += e.damage || 0; L.hits++; } });
    K.game.bus.on('boss:move', (e) => { L.moves[e.moveId] = (L.moves[e.moveId] || 0) + 1; });
    for (const t of ['bossIntro', 'bossPhase', 'boss:defeat', 'boss:finaleDone', 'boss:summon', 'boss:stolenSpell', 'boss:captivesLowered', 'stageClear']) K.game.bus.on(t, () => L.events.push({ t, s: K.game.tick / 60 }));
    if (g) for (const h of K.showcase.heroes || []) h.godMode = true;
  }, god);
  const log = [];
  let t = 0, si = 0, done = false;
  // BOSS_CLIP=N: N frames (50 ms apart) from the start (intro) for --sheet/--mp4.
  // BOSS_CLIP_AT=s starts the clip s seconds in; BOSS_CLIP_STEP=ms (default 50).
  if (process.env.BOSS_CLIP) {
    const at = Number(process.env.BOSS_CLIP_AT || 0), step = Number(process.env.BOSS_CLIP_STEP || 50), n = Number(process.env.BOSS_CLIP);
    if (at > 0) await api.advance(at * 1000);
    await api.frames(n, step, 'clip'); t = at + n * step / 1000;
  }
  // Event shots: 1.2 s after the phase change, 1.5 s and 4.5 s after the defeat blow.
  const evShots = { bossPhase: [1.2, 2.6], 'boss:defeat': [1.0, 3.2, 5.5] };
  const taken = new Set();
  const evCheck = async () => {
    const L = await api.evalGame(() => window.__bossLog.events);
    for (const e of L) for (const d of evShots[e.t] || []) {
      const key = e.t + d;
      if (!taken.has(key) && t >= e.s + d - 0.5) { taken.add(key); await api.shot(`ev_${e.t.replace(':', '_')}_${String(d).replace('.', '_')}`); }
    }
  };
  while (t < MAX && !done) {
    await evCheck();
    const next = si < shots.length && shots[si] - t < 1 ? shots[si] : null;
    if (next !== null) {
      if (next > t) await api.advance((next - t) * 1000);
      t = next; si++;
      await api.shot(`t${String(Math.round(t * 10)).padStart(4, '0')}`);
      continue;
    }
    await api.advance(1000); t += 1;
    const s = await api.evalGame(() => window.__KCA.showcase.stats());
    log.push({ t, ...s });
    if (Math.round(t) % 10 === 0) api.log(`t=${t} hp=${Math.round(s.hp)}/${s.maxHp} phase=${s.phase} state=${s.state} alive=${s.alive} finale=${s.finale}`);
    if (!s.alive && s.finale) done = true;
  }
  const L = await api.evalGame(() => window.__bossLog);
  const info = await api.evalGame(() => window.__KCA.info());
  const dead = log.find((r) => !r.alive);
  const out = { ttk: dead ? dead.t : null, max: MAX, heroDamagePerMin: L.dmg / (t / 60), heroHits: L.hits, moves: L.moves, events: L.events, drawCalls: info.drawCalls, triangles: info.triangles, errors: info.errors, log };
  fs.writeFileSync(path.join(api.outDir, 'boss_fight.json'), JSON.stringify(out, null, 1));
  api.log(`TTK ${out.ttk}s · hero dmg/min ${out.heroDamagePerMin.toFixed(1)} · moves ${JSON.stringify(L.moves)} · events ${L.events.map((e) => e.t + '@' + e.s.toFixed(1)).join(' ')}`);
};
