// In-game benchmark (perf-1650): /?mode=bench[&stages=1,2,3,4,5][&secs=14][&p1=brann][&quality=low|high]
// Plays a deterministic bot run of each stage in REAL TIME (the real frame loop, DRS and frame pacing as shipped):
// ~14 s steady combat → a top-tier spell → the boss arena (intro + fight). The &perf overlay is on throughout; the run
// ends on a results card with per-stage median / 1 %-low frame time (+ spell and boss segments), the preset, the
// resolution and DRS scale, so anyone can verify performance on their own browser. Press R (or click) to run again.
// Wall-clock numbers depend on what else the machine is doing — the contention-robust numbers are tools/perfbench.mjs.
import { forge } from '../ui/lettering.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function stats(frames) {
  const d = frames.map((f) => f[1]).filter((x) => x > 0).sort((a, b) => a - b);
  if (!d.length) return null;
  const med = d[d.length >> 1];
  const n = Math.max(1, Math.floor(d.length * 0.01));
  const low1 = d.slice(-n).reduce((s, v) => s + v, 0) / n;
  return { frames: d.length, med: Math.round(med * 10) / 10, low1: Math.round(low1 * 10) / 10, over20: Math.round((d.filter((x) => x > 20.5).length / d.length) * 1000) / 10, worst: Math.round(d[d.length - 1]) };
}

/** Route for mode=bench: loads the first stage (so __KCA.ready covers it) and schedules the real-time run. */
export async function startBench(game, params) {
  const stages = String(params.get('stages', '1,2,3,4,5')).split(',').map((s) => s.trim()).filter(Boolean);
  const secs = Math.max(4, Number(params.get('secs', 14)) || 14);
  const hero = params.p1 || 'brann';
  const P = window.__PERF;
  if (P && P.overlay) P.overlay();
  const B = { stages, secs, results: [], running: true };
  window.__BENCH = B;
  await loadStage(game, stages[0], hero);
  (async () => {
    while (!game.running) await sleep(100);
    await sleep(500);
    try { await run(game, B, hero); } catch (e) { B.error = String(e && e.message || e); }
    B.running = false;
    showCard(game, B);
  })();
}

async function loadStage(game, stage, hero) {
  const players = [{ player: 0, heroId: hero, bot: true, magic: 3 }];
  if (game.session) { game.session.reset(); game.session.join(0, hero, { bot: true }); game.session.autoContinue = true; }
  await game.flow.go('stage', { stage, players, direct: true });
}

async function waitFor(fn, ms) { const t0 = performance.now(); while (!fn() && performance.now() - t0 < ms) await sleep(100); return fn(); }

async function run(game, B, hero) {
  const P = window.__PERF;
  const d = window.__KCA.debug;
  for (let i = 0; i < B.stages.length; i++) {
    const stage = B.stages[i];
    if (i > 0) await loadStage(game, stage, hero);
    const L = game.levels;
    await waitFor(() => L.phase === 'fight', 30000);
    d.god(true); d.pots(1, 9);
    let segName = 'reveal';
    const seg = async (ms, name) => { segName = name; const i0 = P.frames.length; await sleep(ms); segName = 'between'; return P.frames.slice(i0); };
    const r = { stage, drs: [], spikes: [] };
    // r3: every frame gap > 100 ms with what changed since the previous frame (new linked programs, DRS scale, JS heap)
    // → B.results[i].spikes; tells a program link / resize / GC stall from machine contention (no change at all)
    const W = game.renderer.webgl;
    let live = true, lastT = performance.now(), progs = W.info.programs ? W.info.programs.length : 0, drs0 = game.renderer.drs ? game.renderer.drs.scale : 1;
    const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0);
    let heap0 = heap();
    const watch = () => {
      if (!live) return;
      const now = performance.now(), dt = now - lastT; lastT = now;
      const pn = W.info.programs ? W.info.programs.length : 0, ds = game.renderer.drs ? game.renderer.drs.scale : 1, hp = heap();
      if (dt > 100 && r.spikes.length < 40) {
        const np = W.info.programs ? W.info.programs.slice(progs).map((x) => (x.name || x.cacheKey.slice(0, 24)) + ' ' + x.cacheKey.slice(-90)) : [];
        r.spikes.push({ seg: segName, t: Math.round(now), ms: Math.round(dt), newProg: pn - progs, progNames: np.slice(0, 4), drs: ds !== drs0 ? `${drs0}>${ds}` : '', heapMB: `${heap0}>${hp}` });
      }
      progs = pn; drs0 = ds; heap0 = hp;
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    await sleep(1500); // stage card / reveal settles
    r.combat = stats(await seg(B.secs * 1000, 'combat'));
    r.drs.push(game.renderer.drs ? game.renderer.drs.scale : 1);
    d.cast(1, 9);
    r.cast = stats(await seg(4000, 'cast'));
    // boss arena: clear the remaining screens and start the boss wave (as the perf scenarios do)
    const last = L.screens.length - 1;
    for (let k = L.screenIndex; k < last; k++) { d.kill('enemies'); L.waveActors.clear(); }
    for (const h of game.world.query({ kind: 'hero' })) h.pos.x = L.screens[last].x[0] + 3;
    L.pendingSpawns = 0; L.waveActors.clear(); L.enterScreen(last);
    if (game.cameraRig && game.cameraRig.snap) game.cameraRig.snap();
    L.waveActors.clear(); L.pendingSpawns = 0; L.waveIndex = (L.screens[last].waves || []).length - 1; L.nextWave();
    let intro = false; const off = game.bus.on ? game.bus.on('bossIntro', () => { intro = true; }) : null;
    const t0 = performance.now();
    while (!intro && performance.now() - t0 < 45000) {
      for (const a of L.waveActors) if (a.alive && !a.inStage && !(a.kind === 'boss' || (a.def && a.def.boss))) { a.hp = 0; try { a.kill && a.kill(); } catch (e) { /* ignore */ } }
      await sleep(250);
    }
    if (typeof off === 'function') off();
    const keep = setInterval(() => { for (const a of game.world.actors) if (a.kind === 'boss' || a.inStage || (a.def && a.def.boss)) { a.maxHp = Math.max(a.maxHp || 0, 99999); a.hp = 99999; } }, 300);
    r.boss = stats(await seg(8000, 'boss'));
    clearInterval(keep);
    r.drs.push(game.renderer.drs ? game.renderer.drs.scale : 1);
    live = false;
    B.results.push(r);
  }
}

function showCard(game, B) {
  const R = game.renderer, W = R.webgl, gl = W.getContext();
  let gpu = '';
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* ignore */ }
  gpu = gpu.replace(/^ANGLE \(|\)$/g, '').replace(/Direct3D11.*$/, '').replace(/,\s*$/, '');
  const f = (s) => (s ? `<b>${s.med.toFixed(1)}</b><i>${s.low1.toFixed(1)}</i>` : '<b>—</b><i></i>');
  const cls = (s) => (!s ? '' : s.med <= 17.2 && s.low1 <= 25 ? 'ok' : s.med <= 17.2 ? 'warn' : 'bad');
  const rows = B.results.map((r) => `<tr><td class="st">Stage ${r.stage}</td><td class="${cls(r.combat)}">${f(r.combat)}</td><td class="${cls(r.cast)}">${f(r.cast)}</td><td class="${cls(r.boss)}">${f(r.boss)}</td><td class="drs">${r.drs.map((x) => Math.round(x * 100) + '%').join(' / ')}</td></tr>`).join('');
  const el = document.createElement('div');
  el.className = 'kca-bench';
  el.innerHTML = `<style>
.kca-bench{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:10000;background:radial-gradient(ellipse at center,rgba(20,11,6,.93),rgba(8,4,2,.985));font-family:Constantia,"Palatino Linotype",Georgia,serif;color:#f4e6c8}
.kca-bench .card{min-width:min(760px,94vw);padding:28px 34px 22px;background:linear-gradient(#2a1a0e,#140b06);border:2px solid #8a6034;box-shadow:0 0 0 1px #3a2412,0 18px 60px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,197,138,.25);border-radius:6px}
.kca-bench .hd{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;margin-bottom:14px}
.kca-bench .meta{font-size:13px;color:#b89868;text-align:right;line-height:1.5}
.kca-bench table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.kca-bench th{font-weight:400;font-variant:small-caps;letter-spacing:.08em;color:#b89868;font-size:14px;padding:6px 10px;border-bottom:1px solid #3a2412;text-align:right}
.kca-bench th:first-child,.kca-bench td.st{text-align:left}
.kca-bench td{padding:9px 10px;border-bottom:1px solid rgba(138,96,52,.25);text-align:right;font-size:15px}
.kca-bench td b{font-size:19px;color:#ffe0b0;margin-right:8px}.kca-bench td i{font-style:normal;color:#b89868;font-size:13px}
.kca-bench td.ok b{color:#9fe08a}.kca-bench td.warn b{color:#ffd070}.kca-bench td.bad b{color:#ff7a50}
.kca-bench td.drs{color:#b89868;font-size:13px}.kca-bench .ft{margin-top:14px;font-size:12px;color:#8a6a44;display:flex;justify-content:space-between}
</style><div class="card"><div class="hd">${forge('BENCHMARK', { metal: 'gold', height: 40 })}<div class="meta">Preset <b>${(game.quality.name || '').toUpperCase()}</b> · ${W.domElement.width}×${W.domElement.height} internal<br>${gpu}</div></div>
<table><tr><th>stage</th><th>combat ms · 1% low</th><th>top spell</th><th>boss</th><th>DRS</th></tr>${rows}</table>
<div class="ft"><span>median frame time · 1 %-low (ms) — 16.7 = 60 fps${B.error ? ' · error: ' + B.error : ''}</span><span>R / click: run again</span></div></div>`;
  document.body.appendChild(el);
  const again = () => { location.reload(); };
  el.addEventListener('click', again);
  window.addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R') again(); });
}
