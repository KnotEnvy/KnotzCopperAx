// Boss DOMINANCE QA (bosses agent, r4 critic gap "the boss loses the silhouette fight"). GPU-independent: every number
// comes from scene state + CPU raycasts, so it is stable on a busy machine (no fps / wall-clock dependence).
// Use with /?mode=stage&stage=<n>&p1=brann&p2=gorrim&bot=1&screen=<boss screen>. God bots; kills the regular wave
// foes until the boss spawns, then samples every STEP s (default 1) until boss:finaleDone or MAX s:
//   ratio    projected screen height of the lead boss silhouette (incl. its mount) / the tallest hero's (≥ 1.5 wanted)
//   vis      share of a GRID (default 5×8) of points over the boss's projected body box NOT covered by a nearer
//            hero / enemy body box or an unfaded foreground stage bbox (analytic, conservative: boxes over-cover
//            silhouettes); heroOcc / stageOcc / otherOcc = covered by a hero / foreground stage mesh / other actor
//   fx       lead boss centre screen-x fraction; mounted = the lead member rides a beast (wyrm rider)
// Shots at AT (s after spawn). Writes boss_dom.json { summary, samples[] }.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const AT = (process.env.AT || '').split(',').filter(Boolean).map(Number), MAX = Number(process.env.MAX || 100), STEP = Number(process.env.STEP || 1);
  const GRID = (process.env.GRID || '5x8').split('x').map(Number);
  await api.evalGame(async (grid) => {
    const K = window.__KCA, g = K.game; K.debug.god(true);
    const res = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /\/three\.js|three\.module\.js|deps\/three/.test(n));
    const THREE = res ? await import(res) : null;
    const B = window.__bd = { done: false, S: [], err: THREE ? null : 'no three module' };
    g.bus.on('boss:finaleDone', () => { B.done = true; });
    if (!THREE) return;
    const rc = new THREE.Raycaster(); rc.params.Points.threshold = 0; rc.params.Line.threshold = 0;
    const v = new THREE.Vector3(), box = new THREE.Box3(), ndc = new THREE.Vector2();
    const owner = new Map();   // mesh → 'boss' | 'hero' | 'actor'
    const visibleChain = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const meshes = (root, out = []) => { if (root) root.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && visibleChain(o)) out.push(o); }); return out; };
    const rect = (list) => {   // screen rect of a set of meshes (world bbox corners → pixels)
      const W = g.renderer.width, H = g.renderer.height; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const o of list) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(g.camera);
          const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        }
      }
      return { x0, x1, y0, y1, h: y1 - y0 };
    };
    // skinned / morph bounding boxes are bind-pose: use the actor's logical height for the projected height instead
    const pxHeight = (a, extra = 0) => {
      const top = (a.height || 2) + extra; const H = g.renderer.height;
      v.set(a.pos.x, a.pos.y, a.pos.z).project(g.camera); const yb = (1 - v.y) / 2 * H;
      v.set(a.pos.x, a.pos.y + top, a.pos.z).project(g.camera); return yb - (1 - v.y) / 2 * H;
    };
    B.sample = () => {
      const cam = g._bossCam; if (!cam) return null;
      const mem = cam.members().filter((m) => m && m.alive && !m.removed && m.view && m.view.visible !== false);
      if (!mem.length) return null;
      g.scene.updateMatrixWorld(true);
      const lead = mem[0];
      const heroes = g.world.query({ kind: 'hero' }).filter((h) => h && !h.removed && h.view);
      owner.clear();
      const bossMesh = [];
      for (const m of mem) { for (const o of meshes(m.view)) { owner.set(o, 'boss'); if (m === lead) bossMesh.push(o); } if (m.mountedOn) for (const o of meshes(m.mountedOn.view)) { owner.set(o, 'boss'); if (m === lead) bossMesh.push(o); } }
      for (const h of heroes) for (const o of meshes(h.view)) owner.set(o, 'hero');
      for (const a of g.world.query({})) if (a && a.view && !heroes.includes(a) && !mem.includes(a)) for (const o of meshes(a.view)) if (!owner.has(o)) owner.set(o, 'actor');
      // ANALYTIC occlusion (r4: CPU raycasts against skinned meshes crashed the tab): every actor = a projected
      // body box (pos, height, ~0.55×height wide); stage occluders = projected world bboxes of unfaded foreground
      // stage meshes (camera side of the band, taller than knee height); a grid over the boss box counts which is
      // nearest to the camera at each point.
      const W = g.renderer.width, H = g.renderer.height, cp = g.camera.position;
      const actorBox = (a, extra = 0, wk = 0.28) => { const h = (a.height || 2) + extra, hw = Math.max(a.radius || 0.4, h * wk); box.min.set(a.pos.x - hw, a.pos.y, a.pos.z - 0.3); box.max.set(a.pos.x + hw, a.pos.y + h, a.pos.z + 0.3); return box; };
      const rectB = (b) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(g.camera); const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } return { x0, x1, y0, y1 }; };
      const dist = (b) => { const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = b.max.z; return Math.hypot(cx - cp.x, cy - cp.y, cz - cp.z); };
      const mtl = lead.mountedOn;
      const bb = actorBox(lead, mtl ? (mtl.saddleY || 1.2) : 0, mtl ? 0.34 : 0.28).clone();
      const r = rectB(bb), bossD = dist(bb);
      const occ = [];
      for (const h of heroes) { const b = actorBox(h); if (dist(b) < bossD - 0.2) occ.push({ k: 'hero', r: rectB(b), nm: h.typeId }); }
      for (const a of g.world.query({ team: 'enemies' })) if (a && a.alive && !mem.includes(a) && a.view) { const b = actorBox(a); if (dist(b) < bossD - 0.2) occ.push({ k: 'actor', r: rectB(b), nm: a.typeId }); }
      const band = g.world.band;
      g.scene.traverse((o) => {
        if (!(o.isMesh || o.isInstancedMesh) || o.isSkinnedMesh || !visibleChain(o)) return;
        for (let p = o; p; p = p.parent) if (p.userData && p.userData.actor) return;
        const mt = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!mt || mt.blending === THREE.AdditiveBlending || mt.blending === 2 || mt.depthWrite === false || (mt.transparent && (mt.opacity ?? 1) < 0.5)) return;
        const test = (b) => { if (b.max.y < 0.9 || b.min.z < band.zMin) return; const cz = (b.min.z + b.max.z) / 2; if (!(b.min.z > band.zMax + 0.25 || cz > band.zMax + 1)) return; if (dist(b) >= bossD) return; occ.push({ k: 'stage', r: rectB(b), nm: o.name || (o.parent && o.parent.name) || '?' }); };
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.isInstancedMesh) { if (o.count > 64) return; const m4 = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; test(box.copy(o.geometry.boundingBox).applyMatrix4(m4).applyMatrix4(o.matrixWorld)); } }
        else test(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      });
      const rr = { x0: Math.max(0, r.x0), x1: Math.min(W, r.x1), y0: Math.max(0, r.y0), y1: Math.min(H, r.y1) };
      const c = { boss: 0, hero: 0, stage: 0, actor: 0, miss: 0 }, names = {};
      const pri = { hero: 1, actor: 2, stage: 0 };
      if (rr.x1 > rr.x0 && rr.y1 > rr.y0) for (let i = 0; i < grid[0]; i++) for (let j = 0; j < grid[1]; j++) {
        const px = rr.x0 + (i + 0.5) / grid[0] * (rr.x1 - rr.x0), py = rr.y0 + (j + 0.5) / grid[1] * (rr.y1 - rr.y0);
        let f = 'boss';
        for (const q of occ) if (px > q.r.x0 && px < q.r.x1 && py > q.r.y0 && py < q.r.y1) { if (f === 'boss' || pri[q.k] < pri[f]) f = q.k; if (q.k === 'stage') names[q.nm] = (names[q.nm] || 0) + 1; }
        c[f]++;
      }
      c.miss = 0;
      void rc; void ndc; void owner; void rect; void bossMesh;
      const tot = c.boss + c.hero + c.stage + c.actor;
      const mt = lead.mountedOn;
      const bossPx = pxHeight(lead, mt ? (mt.saddleY || 1.2) * (mt.modelScale || 1) : 0);
      const hh = Math.max(1, ...heroes.map((h) => pxHeight(h)));
      const s = { t: +(g.tick / 60).toFixed(1), fx: +(((r.x0 + r.x1) / 2) / W).toFixed(3), ratio: +(bossPx / hh).toFixed(2), bossPx: Math.round(bossPx), heroPx: Math.round(hh),
        vis: tot ? +(c.boss / tot).toFixed(2) : null, heroOcc: tot ? +(c.hero / tot).toFixed(2) : null, stageOcc: tot ? +(c.stage / tot).toFixed(2) : null, otherOcc: tot ? +(c.actor / tot).toFixed(2) : null,
        mounted: lead.mountedOn ? 1 : 0, lead: lead.typeId + (lead.tier ? ':' + lead.tier : ''), n: mem.length, pz: lead.poise ? +lead.poise.frac.toFixed(2) : null };
      // foreground stage cover of the WHOLE frame (clipped bbox areas, unfaded occluders only) + what the fader holds
      let fg = 0; for (const q of occ) if (q.k === 'stage') { const a = Math.max(0, Math.min(W, q.r.x1) - Math.max(0, q.r.x0)) * Math.max(0, Math.min(H, q.r.y1) - Math.max(0, q.r.y0)); fg += a / (W * H); }
      s.fgFrame = +Math.min(1, fg).toFixed(3);
      { const rg = g.cameraRig, lk = rg.lock, lm = rg.limits; s.cam = [+rg.focus.x.toFixed(1), lk ? [+lk.xMin.toFixed(1), +lk.xMax.toFixed(1)] : null, lm ? [+lm.xMin.toFixed(1), +lm.xMax.toFixed(1)] : null, +(cam.halfWidth || 0).toFixed(1)];
        s.xs = [+lead.pos.x.toFixed(1), ...heroes.map((h) => +h.pos.x.toFixed(1) + (h.alive === false ? 'd' : ''))]; s.st = lead.fsm && lead.fsm.name; }
      const oc = cam.occluders; s.faded = oc && oc.list ? oc.list.size : 0;
      if (g.mounts && g.mounts.list) { const L = g.mounts.list(); if (L.length) s.beasts = L.map((m) => [m.mode, m.rider ? m.rider.typeId : null, +Math.hypot(m.pos.x - lead.pos.x, m.pos.z - lead.pos.z).toFixed(1), (m.noMount.get(lead.id) || 0) - g.tick, lead.controllable ? 1 : 0, lead.fsm && lead.fsm.name]); }
      if (c.stage) s.stageHit = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 3);
      B.S.push(s); return s;
    };
  }, GRID);
  let spawnT = null;
  for (let i = 0; i < 240 && spawnT === null; i++) {
    await api.advance(500);
    spawnT = await api.evalGame(() => {
      const K = window.__KCA, g = K.game;
      if (g._bossCam) return g.tick / 60;
      for (const e of g.world.query({ team: 'enemies' })) if (e.alive && !e.inStage) K.debug.kill(e.id);
      return null;
    });
  }
  if (spawnT === null) throw new Error('no boss');
  api.log('boss spawn @' + spawnT);
  const shots = [...AT];
  let t = 0;
  while (t < MAX) {
    await api.advance(STEP * 1000); t += STEP;
    const done = await api.evalGame(() => { const B = window.__bd; try { B.sample && B.sample(); } catch (e) { B.err = String(e && e.stack || e).slice(0, 300); } return B.done; });
    if (shots.length && t >= shots[0]) await api.shot('t' + shots.shift());
    if (done) break;
  }
  const out = await api.evalGame(() => {
    const B = window.__bd, S = B.S.filter((s) => s.vis !== null);
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
    const avg = (k) => S.length ? +(S.reduce((q, s) => q + s[k], 0) / S.length).toFixed(3) : null;
    // r7 (poise): lead-boss STATE shares over the fight (samples inside the intro / phase-shift script excluded)
    const SK = ['bossWait', 'bossIntro', 'phaseShift', 'enter', 'bossDying', 'dead', 'bones', 'reform'], ST = B.S.filter((s) => s.st && !SK.includes(s.st));
    const sp = (names) => ST.length ? +(100 * ST.filter((s) => names.includes(s.st)).length / ST.length).toFixed(1) : null;
    const stc = {}; for (const s of ST) stc[s.st] = (stc[s.st] || 0) + 1;
    return { err: B.err, done: B.done, n: B.S.length,
      summary: { groundedPct: sp(['knockdown', 'down', 'getup']), stunnedPct: sp(['hitstun', 'block', 'grabbed', 'thrown', 'stagger']), attackPct: sp(['attack', 'clinch']), threatPct: sp(['attack', 'clinch', 'walk', 'idle', 'pause']), states: stc,
        ratioMed: med(B.S.map((s) => s.ratio)), ratioMin: Math.min(...B.S.map((s) => s.ratio)), pctRatioLt15: +(100 * B.S.filter((s) => s.ratio < 1.5).length / Math.max(1, B.S.length)).toFixed(1),
        vis: avg('vis'), heroOcc: avg('heroOcc'), stageOcc: avg('stageOcc'), otherOcc: avg('otherOcc'),
        pctVisLt60: +(100 * S.filter((s) => s.vis < 0.6).length / Math.max(1, S.length)).toFixed(1),
        fgFrame: B.S.length ? +(B.S.reduce((q, s) => q + (s.fgFrame || 0), 0) / B.S.length).toFixed(3) : null, fgFrameMax: Math.max(0, ...B.S.map((s) => s.fgFrame || 0)),
        fadedMax: Math.max(0, ...B.S.map((s) => s.faded || 0)),
        mounted: B.S.length ? +(B.S.reduce((q, s) => q + s.mounted, 0) / B.S.length).toFixed(2) : null,
        fxMin: Math.min(...B.S.map((s) => s.fx)), fxMax: Math.max(...B.S.map((s) => s.fx)) },
      samples: B.S };
  });
  out.fightS = t;
  api.log(JSON.stringify(out.summary) + ' n=' + out.n + ' err=' + out.err);
  fs.writeFileSync(path.join(api.outDir, 'boss_dom.json'), JSON.stringify(out, null, 1));
};
