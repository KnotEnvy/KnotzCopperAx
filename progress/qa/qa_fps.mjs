// QA r2 (foundation-engine) — real-time frame rate with the manual clock OFF (headless Edge, real GPU), 2 heroes + 6 enemies.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const r = await api.evalGame(async () => {
    const k = window.__KCA, g = k.game;
    const h = g.world.query({ kind: 'hero' })[0];
    for (let i = 0; i < 6; i++) await k.debug.spawn('marauder', h.pos.x + 3 + i * 0.7, -1.6 + i * 0.6);
    k.debug.god(true);
    k.setManualClock(false);
    await new Promise((res) => setTimeout(res, 2000));
    const frames = []; let last = performance.now();
    await new Promise((res) => { const t0 = performance.now(); const f = (t) => { frames.push(t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    frames.shift(); frames.sort((a, b) => a - b);
    const i = k.info();
    k.setManualClock(true);
    return { frames: frames.length, avgMs: frames.reduce((a, b) => a + b, 0) / frames.length, p95Ms: frames[Math.floor(frames.length * 0.95)], maxMs: frames[frames.length - 1], infoFps: i.fps, drawCalls: i.drawCalls, triangles: i.triangles, enemies: i.enemies, heroes: i.heroes.length, size: [innerWidth, innerHeight, devicePixelRatio] };
  });
  api.log('FPS ' + JSON.stringify(r));
  fs.writeFileSync(path.join(api.outDir, 'fps.json'), JSON.stringify(r, null, 1));
};
