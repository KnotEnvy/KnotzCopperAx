// Boss-fight framing QA (bosses agent). Use with /?mode=stage&stage=<n>&p1=..&p2=..&bot=1&screen=<boss screen>
// [&bosscam=0 for the old follow cam]. God bots; kills regular wave foes until the boss spawns, then samples every
// 0.25 s: each boss member's screen-x fraction (centre of body) → % of samples outside the centre 70 % / off-frame,
// model heights (world Box3) of heroes vs bosses, HUD rects (boss bar vs stage plate overlap). Shots at AT (s after
// spawn, default "7,16,28"); ends at boss:finaleDone or MAX s. Writes boss_cam.json.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const AT = (process.env.AT || '7,16,28').split(',').map(Number), MAX = Number(process.env.MAX || 90);
  await api.evalGame(() => {
    const K = window.__KCA, g = K.game; K.debug.god(true);
    window.__bc = { done: false, n: 0, out70: 0, off: 0, xs: [], heights: null, hud: null };
    g.bus.on('boss:finaleDone', () => { window.__bc.done = true; });
  });
  let spawnT = null;
  for (let i = 0; i < 240 && spawnT === null; i++) {
    await api.advance(500);
    spawnT = await api.evalGame(() => {
      const K = window.__KCA, g = K.game;
      if (g._bossCam || g.world.query({ kind: 'boss' }).length) return g.tick / 60;
      for (const e of g.world.query({ team: 'enemies' })) if (e.alive && !e.inStage) K.debug.kill(e.id);
      return null;
    });
  }
  if (spawnT === null) throw new Error('no boss');
  api.log('boss spawn @' + spawnT);
  const sample = () => api.evalGame(() => {
    const g = window.__KCA.game, B = window.__bc, THREE = g.__THREE;
    const mem = g._bossCam ? g._bossCam.members() : g.world.query({ team: 'enemies' }).filter((e) => e.inStage || e.kind === 'boss');
    const W = g.renderer.width;
    for (const m of mem) {
      if (!m || !m.alive || m.removed || (m.view && m.view.visible === false)) continue;
      const s = g.cameraRig.worldToScreen({ x: m.pos.x, y: m.pos.y + (m.height || 2) * 0.5, z: m.pos.z, clone() { return this; } });
      const f = s.x / W; B.n++; B.xs.push(+f.toFixed(3));
      if (f < 0.15 || f > 0.85) { B.out70++; if ((B.outT = B.outT || []).length < 40) B.outT.push([+(g.tick / 60).toFixed(2), m.typeId, m.tier, +f.toFixed(2), m.fsm && m.fsm.name, +m.pos.x.toFixed(2), +g.cameraRig.focus.x.toFixed(2), g.cameraRig.lock && [g.cameraRig.lock.xMin, g.cameraRig.lock.xMax], g._bossCam && +(g._bossCam.halfWidth || 0).toFixed(2), g._bossCam && g._bossCam.members()[0] === m]); }
      if (f < 0.02 || f > 0.98) B.off++;
    }
    if (!B.heights && mem.some((m) => m && m.modelRoot && m.alive && m.view && m.view.visible !== false)) {
      const hgt = (a) => { const r = a.modelRoot; if (!r) return null; let lo = Infinity, hi = -Infinity; r.updateWorldMatrix(true, true); const v = new r.position.constructor(); r.traverse((o) => { if (o.isSkinnedMesh || o.isMesh) { o.geometry.computeBoundingBox && o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (!bb) return; for (const y of [bb.min, bb.max]) { v.copy(y).applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } } }); return +(hi - lo).toFixed(2); };
      B.heights = { heroes: g.world.query({ kind: 'hero' }).map((h) => [h.typeId, hgt(h)]), bosses: mem.filter(Boolean).map((m) => [m.typeId, m.tier, hgt(m), m.height]) };
    }
    const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return b.width ? [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] : null; };
    const bb = r('.kca-bosshp'), sp = r('.kca-stageplate');
    if (bb && !B.hud) B.hud = { boss: bb, plate: sp, overlap: !!(bb && sp && bb[0] < sp[2] && sp[0] < bb[2] && bb[1] < sp[3] && sp[1] < bb[3]) };
    return B.done;
  });
  let t = 0, k = 0;
  const shots = [...AT];
  while (t < MAX) {
    await api.advance(250); t += 0.25;
    const done = await sample();
    if (shots.length && t >= shots[0]) { await api.shot('t' + shots.shift()); }
    if (done) break;
    k++;
  }
  const res = await api.evalGame(() => { const B = window.__bc; return { samples: B.n, out70: B.out70, off: B.off, pctOut70: +(100 * B.out70 / Math.max(1, B.n)).toFixed(1), pctOff: +(100 * B.off / Math.max(1, B.n)).toFixed(1), min: Math.min(...B.xs), max: Math.max(...B.xs), heights: B.heights, outT: B.outT, hud: B.hud, done: B.done, t: window.__KCA.game.tick / 60 }; });
  res.fightS = t;
  api.log(JSON.stringify(res));
  fs.writeFileSync(path.join(api.outDir, 'boss_cam.json'), JSON.stringify(res, null, 2));
};
