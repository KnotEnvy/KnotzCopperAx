// HD r34 capture scenario (tools/capture.mjs --scenario tools/hd/scenarios/hd_probe.mjs): shot of the stage after the
// card clears + a JSON probe of the tier state (hd_probe.json): __KCA.info().detail/hd, every 'assets:progress' event
// (phase + bytes), the curtain/prewarm timing, the drawing buffer, renderer memory, warnings are in report.json.
//   HDP_SHOTS="4000,9000"  game-ms marks to shoot at (default: one shot at the current time)
import fs from 'node:fs';
import path from 'node:path';

export default async function (api) {
  const marks = String(process.env.HDP_SHOTS || '').split(',').map(Number).filter((x) => x > 0);
  let t = 0;
  const probe = { shots: [] };
  for (const m of marks.length ? marks : [0]) {
    if (m > t) { await api.advance(m - t); t = m; }
    const name = `shot_${String(m).padStart(5, '0')}`;
    await api.shot(name);
    probe.shots.push(name);
  }
  Object.assign(probe, await api.evalGame(() => {
    const K = window.__KCA, g = K.game, info = K.info();
    const ev = (K.events('assets:progress') || []).map((e) => ({ tick: e.tick, s: e.summary }));
    const W = g.renderer.webgl, gl = W.getContext();
    const cur = document.getElementById('kca-warm-curtain');
    return {
      detail: info.detail, quality: info.quality, hd: info.hd, progressEvents: ev, progress: g.assets && g.assets.progress,
      prewarm: g.prewarmReport ? { totalMs: g.prewarmReport.totalMs, doneAt: g.prewarmReport.doneAt } : null,
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], memory: W.info.memory, programs: info.programs,
      curtainOpacity: cur ? cur.style.opacity : null, hdRender: g.hdRender || null,
      shadowMapSize: g.renderer.lighting.sun.shadow.mapSize.x, envSize: g.renderer.lighting.envSize,
      kitTier: (() => { let tint = null; g.renderer.envGroup.traverse((o) => { if (!tint && o.material && o.material.name === 's1BakedVillage') tint = o.material.color.toArray().map((v) => +v.toFixed(3)); }); return tint; })(),
      errors: info.errors,
    };
  }));
  fs.writeFileSync(path.join(api.outDir, 'hd_probe.json'), JSON.stringify(probe, null, 1));
  api.log('probe ' + JSON.stringify({ detail: probe.detail, hd: probe.hd && probe.hd.current, events: probe.progressEvents.length, kitTint: probe.kitTier, db: probe.drawingBuffer }));
}
