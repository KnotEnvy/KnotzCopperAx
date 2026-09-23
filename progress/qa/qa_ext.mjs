// QA r2 (foundation-engine) — extension architecture: temp files dropped into src/enemies/types + src/levels/stages
// are discovered without index edits; a module that throws at import is contained.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const r = await api.evalGame(async () => {
    const k = window.__KCA, g = k.game, out = {};
    const { registries } = await import('/src/core/registries.js');
    out.enemyIds = registries.enemies.ids(); out.stageIds = registries.stages.ids();
    out.stageNow = k.info().stage;
    const e0 = k.info().errors.length;
    const s = await k.debug.spawn('qaprobe', g.world.query({ kind: 'hero' })[0].pos.x + 3, 0);
    out.spawnProbe = s && { id: s.id, type: s.type || s.typeId || s.kind || null, keys: Object.keys(s) };
    let broken = null; try { broken = await k.debug.spawn('qabroken', 5, 0); out.spawnBroken = broken === null || broken === undefined ? 'null' : JSON.stringify(broken).slice(0, 120); } catch (e) { out.spawnBrokenThrew = String(e); }
    const t0 = g.tick; await k.advance(1000); out.ticksAfterBroken = g.tick - t0;
    const probe = g.world.query({ team: 'enemies' }).filter((a) => String(a.typeId || a.def && a.def.id).includes('qaprobe'));
    out.probeAlive = probe.length; out.probeState = probe[0] && probe[0].fsm.name;
    out.newErrors = k.info().errors.slice(e0).map((x) => String(x.message || x.msg || JSON.stringify(x)).slice(0, 160));
    return out;
  });
  const pass = r.enemyIds.includes('qaprobe') && r.stageIds.includes('qaprobe') && r.enemyIds.includes('qabroken') && r.probeAlive >= 1 && r.ticksAfterBroken === 60;
  api.log(`${pass ? 'PASS' : 'FAIL'} ext ${JSON.stringify(r).slice(0, 1500)}`);
  fs.writeFileSync(path.join(api.outDir, 'ext.json'), JSON.stringify({ pass, ...r }, null, 1));
  await api.shot('ext');
};
