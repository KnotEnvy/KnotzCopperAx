#!/usr/bin/env node
// HD r34 T2 — HIGH GATE (docs/notes/hd-r34/foundation.md "Tools"). What a stage's High-detail tier costs, on quality=high:
//
//   node tools/hd/highgate.mjs [--stages 1] [--out <dir>] [--extra "&hdfixture=1"] [--size 2560x1440]
//        [--checks load,perf,fallback,evict] [--samples 12] [--phases reveal,combat,cast,boss] [--host http://127.0.0.1:5190]
//        [--arms hd,low] (load arms) [--keep] (keep public/_bench/hd-cand) [--tag <name>] (build dir hd-cand-<name>)
//
//  load      per stage, two arms on the shared dev server: HD (&detail=high + --extra) and the Low assets on High
//            (&detail=low): cold load ms (navigation → __KCA.ready), HD job ms, bytes under /assets/ + every ".hd." file,
//            ASSERTED drawing buffer == --size, VRAM estimate (perfbench census: textures incl. compressed mips + render
//            targets + geometry), renderer.info memory, JS heap after GC, 0 console errors.
//  perf      tools/perfbench.mjs on a production build, --quality high --size 2560x1440, interleaved A/B of the SAME build:
//            cand = HD arm, base = &detail=low. Gate: every HD stage × phase ≤ 12 ms on the RAW RTX 5070 column (estIdleMs)
//            and census.drawingBuffer == --size.
//  fallback  (stage 1 fixture, needs tools/hd/make_fixture.mjs) &hdfixture=missing | corrupt | a stalled response
//            (route held open, &hdstall=4000): each must draw the Low kit, print ONE "high-detail" warning, 0 console errors.
//  evict     on the dev server: stage 1 (HD fixture) → 2 → 1 → 2 in one page via StageRunner.startStage; after each: what
//            the HD tier holds, evicted counts, renderer.info.memory, JS heap after GC, and whether the evicted HD
//            ImageBitmaps were closed. Gate: HD memory does not accumulate.
// Output: <out>/highgate.json + highgate.md. Builds (perf) go to public/_bench/hd-cand and are deleted afterwards.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../lib/browser.mjs';
import { acquire } from '../lib/locks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2); const opt = {};
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('--')) continue; const k = a.slice(2), n = argv[i + 1]; if (n === undefined || n.startsWith('--')) opt[k] = true; else { opt[k] = n; i++; } }
const list = (v, d) => String(v ?? d).split(',').map((s) => s.trim()).filter(Boolean);
const STAGES = list(opt.stages, '1');
const CHECKS = new Set(list(opt.checks, 'load,perf'));
const EXTRA = String(opt.extra || '');
const [VW, VH] = String(opt.size || '2560x1440').split('x').map(Number);
const HOST = String(opt.host || 'http://127.0.0.1:5190').replace(/\/$/, '');
const OUT = path.resolve(opt.out || path.join(ROOT, 'progress/tmp/hd/highgate', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)));
const N = process.execPath;
const PAGE_KIT = fs.readFileSync(path.join(ROOT, 'tools/perfbench.page.js'), 'utf8');
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log('[highgate]', ...a);
const MB = (b) => Math.round((b / 1048576) * 10) / 10;
const report = { date: new Date().toISOString(), stages: STAGES, size: [VW, VH], extra: EXTRA, checks: {} };
// resume: checks from an earlier run into the same --out stay in the report unless re-run now (--checks none = re-render)
try { const prev = JSON.parse(fs.readFileSync(path.join(OUT, 'highgate.json'), 'utf8')); for (const [k, v] of Object.entries(prev.checks || {})) if (!CHECKS.has(k)) report.checks[k] = v; } catch { /* fresh */ }
const save = () => { fs.writeFileSync(path.join(OUT, 'highgate.json'), JSON.stringify(report, null, 1)); fs.writeFileSync(path.join(OUT, 'highgate.md'), markdown()); };
const stageUrl = (stage, extra) => `${HOST}/?mode=stage&stage=${stage}&p1=brann&p2=seraphine&bot=1&capture=1&quality=high${extra}`;
const HMR_STUB = 'export const createHotContext=()=>({accept(){},dispose(){},prune(){},on(){},off(){},send(){},invalidate(){},data:{}});export const updateStyle=(id,css)=>{let s=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(!s){s=document.createElement("style");s.setAttribute("data-vite-dev-id",id);document.head.appendChild(s);}s.textContent=css;};export const removeStyle=(id)=>{const s=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(s)s.remove();};export const injectQuery=(u)=>u;export class ErrorOverlay{};';

async function openStage(browser, url, { route = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  await ctx.route(/\/@vite\/client(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: HMR_STUB }));
  if (route) await ctx.route(route.match, route.handler);
  const page = await ctx.newPage();
  const net = { assets: 0, hd: 0, hdFiles: [], files: 0 }, errs = [], warns = [];
  page.on('response', async (r) => {
    let u; try { u = new URL(r.url()); } catch { return; }
    const hd = /\.hd\./i.test(u.pathname) && !/^\/(src|node_modules|@vite|@fs|@id)\//.test(u.pathname);
    if (!u.pathname.startsWith('/assets/') && !hd) return;
    const len = Number((await r.allHeaders().catch(() => ({})))['content-length']) || 0;
    if (hd) { net.hd += len; net.hdFiles.push(`${u.pathname} ${r.status()} ${len}`); } else { net.assets += len; net.files++; }
  });
  page.on('pageerror', (e) => errs.push('page: ' + String(e.message).slice(0, 240)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 240)); else if (m.type() === 'warning') warns.push(m.text().slice(0, 240)); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.waitForFunction(() => window.__KCA && window.__KCA.ready, null, { timeout: 300000 });
  await page.evaluate(() => window.__KCA.ready);
  const loadMs = Date.now() - t0;
  await page.evaluate(async () => { window.__KCA.setManualClock(true); await window.__KCA.advance(1500); });
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp, net, errs, warns, loadMs };
}
async function heapMB(P) { try { await P.cdp.send('HeapProfiler.collectGarbage'); const h = await P.cdp.send('Runtime.getHeapUsage'); return MB(h.usedSize); } catch { return null; } }
async function census(P) {
  await P.page.addScriptTag({ content: PAGE_KIT }).catch(() => {});
  return P.page.evaluate(() => {
    const K = window.__KCA, g = K.game, i = K.info(), c = window.__PB ? window.__PB.census() : null;
    const kit = (() => { let t = null; g.renderer.envGroup.traverse((o) => { if (!t && o.material && o.material.name === 's1BakedVillage') t = o.material.color.toArray().map((v) => +v.toFixed(3)); }); return t; })();
    return { detail: i.detail, quality: i.quality, hd: i.hd, prewarm: g.prewarmReport ? { totalMs: g.prewarmReport.totalMs, doneAt: g.prewarmReport.doneAt } : null, memory: g.renderer.webgl.info.memory, programs: i.programs, census: c, kitTint: kit, hdRender: g.hdRender || null, errors: i.errors };
  });
}

// ------------------------------------------------------------------ load
async function checkLoad(browser) {
  const rows = [];
  for (const stage of STAGES) {
    for (const [arm, extra] of [['hd', '&detail=high' + EXTRA], ['low', '&detail=low']].filter(([a]) => list(opt.arms, 'hd,low').includes(a))) {
      let P = null;
      try {
        P = await openStage(browser, stageUrl(stage, extra));
        const c = await census(P);
        const heap = await heapMB(P);
        const db = c.census && c.census.drawingBuffer;
        const row = { stage, arm, loadMs: P.loadMs, hdJobMs: c.hd && c.hd.timing ? c.hd.timing.ms : null, hdDoneAt: c.hd && c.hd.timing ? c.hd.timing.at : null, prewarm: c.prewarm,
          curtainWaited: c.hd && c.hd.timing && c.hd.timing.at != null && c.prewarm ? c.hd.timing.at <= c.prewarm.doneAt - c.prewarm.totalMs : null,
          assetsMB: MB(P.net.assets), hdMB: MB(P.net.hd), hdFiles: P.net.hdFiles, drawingBuffer: db, dbOk: !!(db && db[0] === VW && db[1] === VH),
          vramMB: c.census && c.census.vramEstMB, texMB: c.census && c.census.texMB, geoMB: c.census && c.census.geoMB, rtMB: c.census && c.census.rtMB,
          calls: c.census && c.census.calls, tris: c.census && c.census.triangles, memory: c.memory, programs: c.programs, heapMB: heap, detail: c.detail,
          hdItems: c.hd && c.hd.current ? c.hd.current.items.map((x) => `${x.id}:${x.status}`) : [], kitTint: c.kitTint, hdRender: c.hdRender, errors: P.errs.slice(0, 5) };
        rows.push(row);
        log(`  load s${stage} ${arm}: ${row.loadMs} ms (hd job ${row.hdJobMs}) · ${row.assetsMB} MB assets + ${row.hdMB} MB HD · db ${db} · VRAM ≈${row.vramMB} MB (tex ${row.texMB}) · heap ${heap} MB · errors ${P.errs.length}`);
      } catch (e) { rows.push({ stage, arm, error: e.message.split('\n')[0] }); log(`  load s${stage} ${arm} FAILED ${e.message.split('\n')[0]}`); }
      finally { if (P) await P.ctx.close().catch(() => {}); }
    }
  }
  const pass = rows.every((r) => !r.error && r.dbOk && !r.errors.length && (r.arm !== 'hd' || r.detail === 'high'));
  report.checks.load = { pass, rows }; save();
}

// ------------------------------------------------------------------ fallback
async function checkFallback(browser) {
  const rows = [];
  const arms = [['missing', '&detail=high&hdfixture=missing', null], ['corrupt', '&detail=high&hdfixture=corrupt', null],
    ['stall', '&detail=high&hdfixture=1&hdstall=4000', { match: (u) => /\.hd\.glb$/.test(u.pathname), handler: () => { /* never answered: the loader's stall timer must fire */ } }]];
  for (const [arm, extra, route] of arms) {
    let P = null;
    try {
      P = await openStage(browser, stageUrl(1, extra), { route });
      const c = await census(P);
      const hdw = P.warns.filter((w) => /high-detail/.test(w));
      const item = c.hd && c.hd.current && c.hd.current.items[0];
      const row = { arm, loadMs: P.loadMs, kitTint: c.kitTint, status: item && item.status, err: item && item.err, hdWarnings: hdw, consoleErrors: P.errs };
      row.ok = !!(item && item.status === 'low' && hdw.length === 1 && !P.errs.length && c.kitTint && c.kitTint.every((v) => v === 1));
      rows.push(row);
      log(`  fallback ${arm}: status ${row.status} (${row.err}) · kit ${row.kitTint} · hd warnings ${hdw.length} · errors ${P.errs.length} → ${row.ok ? 'ok' : 'FAIL'}`);
    } catch (e) { rows.push({ arm, ok: false, error: e.message.split('\n')[0] }); log(`  fallback ${arm} FAILED ${e.message.split('\n')[0]}`); }
    finally { if (P) await P.ctx.close().catch(() => {}); }
  }
  report.checks.fallback = { pass: rows.every((r) => r.ok), rows }; save();
}

// ------------------------------------------------------------------ evict
async function evictSeq(browser, seq, extra, arm) {
  let P = null;
  const snaps = [];
  try {
    P = await openStage(browser, stageUrl(seq[0], extra));
    const snap = async (label) => {
      const s = await P.page.evaluate(() => {
        const K = window.__KCA, g = K.game, A = g.assets, hd = A.hd;
        // HD textures the tier still holds (deduplicated, GPU bytes incl. mips) + every HD bitmap seen so far
        const texs = new Set();
        if (hd) for (const r of hd.recs.values()) if (r.gltf) r.gltf.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) for (const k in m) { const t = m[k]; if (t && t.isTexture) texs.add(t); } });
        let bytes = 0;
        for (const t of texs) { if (t.isCompressedTexture && t.mipmaps) bytes += t.mipmaps.reduce((a, m) => a + ((m.data && m.data.byteLength) || 0), 0); else if (t.image && t.image.width) bytes += t.image.width * t.image.height * 4 * 4 / 3; }
        window.__hdBitmaps = window.__hdBitmaps || [];
        for (const t of texs) { const d = t.source && t.source.data; if (d && typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap && !window.__hdBitmaps.includes(d)) window.__hdBitmaps.push(d); }
        const live = window.__hdBitmaps.filter((b) => b.width > 0).length;
        return { stage: g.levels.stage && g.levels.stage.id, hd: K.info().hd, hdTextures: texs.size, hdTexMB: Math.round(bytes / 1048576), memory: { ...g.renderer.webgl.info.memory }, bitmapsSeen: window.__hdBitmaps.length, bitmapsLive: live };
      });
      s.label = label; s.heapMB = await heapMB(P); snaps.push(s);
      log(`  evict[${arm}] ${label}: stage ${s.stage} · HD held ${(s.hd && s.hd.loaded.join(',')) || '-'} (${s.hdTextures} tex, ${s.hdTexMB} MB) · evicted ${s.hd ? `${s.hd.evicted.assets}/${s.hd.evicted.mb} MB` : '-'} · gl tex ${s.memory.textures} geo ${s.memory.geometries} · heap ${s.heapMB} MB · HD bitmaps live ${s.bitmapsLive}/${s.bitmapsSeen}`);
    };
    await snap(`start s${seq[0]}`);
    for (let i = 1; i < seq.length; i++) {
      await P.page.evaluate(async (st) => {
        const g = window.__KCA.game, players = [{ player: 0, heroId: 'brann', bot: true }, { player: 1, heroId: 'seraphine', bot: true }];
        if (g.flow) await g.flow.go('stage', { stage: st, players, direct: true }); // the real Flow → StageRunner.startStage path
        else { const S = await import('/src/game/StageRunner.js'); await S.startStage(g, { stage: st, players }); }
        await window.__KCA.advance(1500);
      }, seq[i]);
      await snap(`→ s${seq[i]}`);
    }
  } catch (e) { snaps.push({ error: e.message.split('\n')[0] }); log(`  evict[${arm}] FAILED`, e.message.split('\n')[0]); }
  finally { if (P) await P.ctx.close().catch(() => {}); }
  return snaps;
}
async function checkEvict(browser) {
  const seq = list(opt['evict-seq'], '1,2,1,2');
  const hd = await evictSeq(browser, seq, '&detail=high' + (EXTRA || '&hdfixture=1'), 'hd');
  const low = await evictSeq(browser, seq, '&detail=low', 'low');
  const ok = hd.filter((s) => !s.error), okL = low.filter((s) => !s.error);
  const non1 = ok.filter((s) => s.stage !== 'stage1'), ones = ok.filter((s) => s.stage === 'stage1');
  const non1L = okL.filter((s) => s.stage !== 'stage1');
  const grow = (a, f) => (a.length >= 2 ? f(a[a.length - 1]) - f(a[0]) : 0);
  const g = { hdTex: grow(non1, (s) => s.memory.textures), lowTex: grow(non1L, (s) => s.memory.textures), hdHeap: grow(non1, (s) => s.heapMB), lowHeap: grow(non1L, (s) => s.heapMB) };
  const pass = ok.length === seq.length && okL.length === seq.length
    && non1.every((s) => s.hdTextures === 0 && s.bitmapsLive === 0) && ones.every((s) => s.hdTextures > 0)
    && g.hdTex <= g.lowTex + 2 && g.hdHeap <= g.lowHeap + 10;
  report.checks.evict = { pass, seq, growth: g, snaps: hd, lowSnaps: low, rule: 'HD arm: on a non-HD stage the tier holds 0 HD textures and every HD ImageBitmap seen so far is closed; stage-1 visits hold the HD kit again; gl texture count and JS heap (after GC) grow no more between the non-HD visits than the same sequence on detail=low (the pre-HD baseline growth) + 2 textures / 10 MB' };
  log(`  evict growth between non-HD visits: gl tex HD +${g.hdTex} vs Low +${g.lowTex} · heap HD +${g.hdHeap} vs Low +${g.lowHeap} MB → ${pass ? 'PASS' : 'FAIL'}`);
  save();
}

// ------------------------------------------------------------------ perf
async function checkPerf() {
  const tag = opt.tag && opt.tag !== true ? '-' + String(opt.tag).replace(/[^\w-]/g, '') : '';
  const cdir = path.join(ROOT, 'public/_bench', `hd-cand${tag}`);
  log(`  build → public/_bench/hd-cand${tag}`);
  const b = spawnSync(N, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--config', path.join(ROOT, 'tools/perfbench.vite.mjs')], { cwd: ROOT, env: { ...process.env, PB_OUT: cdir, PB_MINIFY: '1' }, encoding: 'utf8' });
  if (b.status !== 0) { report.checks.perf = { pass: false, error: 'build failed: ' + (b.stderr || b.stdout).slice(-800) }; save(); return; }
  const pout = path.join(OUT, 'perf');
  const args = [path.join(ROOT, 'tools/perfbench.mjs'), '--quality', 'high', '--size', `${VW}x${VH}`, '--stages', STAGES.join(','), '--phases', String(opt.phases || 'reveal,combat,cast,boss'),
    '--dist', cdir, '--baseline', 'self', '--url-extra', '&detail=high' + EXTRA, '--base-extra', '&detail=low', '--samples', String(opt.samples || 12), '--no-alloc', '--out', pout];
  log('  perfbench', args.slice(1).join(' '));
  const r = spawnSync(N, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
  fs.writeFileSync(path.join(OUT, 'perf.log'), (r.stdout || '') + (r.stderr || ''));
  let pj = null; try { pj = JSON.parse(fs.readFileSync(path.join(pout, 'perfbench.json'), 'utf8')); } catch { /* failed */ }
  const rows = [];
  if (pj) for (const x of pj.runs) {
    if (x.target !== 'cand') continue;
    const y = pj.runs.find((z) => z.target === 'base' && z.stage === x.stage && z.phase === x.phase && z.rep === x.rep);
    const db = x.census && x.census.drawingBuffer;
    rows.push({ stage: x.stage, phase: x.phase, hdMs: x.gpu && x.gpu.estIdleMs, lowMs: y && y.gpu && y.gpu.estIdleMs, method: x.gpu && x.gpu.method, ab: x.ab || null, drawingBuffer: db, dbOk: !!(db && db[0] === VW && db[1] === VH), vramMB: x.census && x.census.vramEstMB, lowVramMB: y && y.census && y.census.vramEstMB, calls: x.census && x.census.calls, tris: x.census && x.census.triangles, newPrograms: x.newPrograms ? x.newPrograms.length : null, error: x.error || null });
  }
  const maxMs = Math.max(0, ...rows.map((x) => x.hdMs || 0));
  const pass = !!rows.length && rows.every((x) => !x.error && x.hdMs != null && x.hdMs <= 12 && x.dbOk);
  report.checks.perf = { pass, maxMs, rows, summary: path.relative(ROOT, path.join(pout, 'summary.md')), rule: 'HD arm ≤ 12 ms on the raw RTX 5070 column (estIdleMs) in every stage × phase at a drawing buffer of exactly --size' };
  log(`  perf: ${rows.length} rows, HD max ${maxMs} ms raw 5070 → ${pass ? 'PASS' : 'FAIL'}`);
  if (!opt.keep) { fs.rmSync(cdir, { recursive: true, force: true }); log(`  removed public/_bench/hd-cand${tag}`); }
  save();
}

function markdown() {
  const c = report.checks, v = (x) => (!x ? 'not run' : x.pass ? '**PASS**' : '**FAIL**');
  const L = [`# High gate — ${report.size.join('x')} quality=high · extra "${EXTRA}" · ${report.date}`, '', '| check | verdict |', '|---|---|',
    ...['load', 'perf', 'fallback', 'evict'].map((k) => `| ${k} | ${v(c[k])} |`), ''];
  if (c.load) { L.push('## Load (dev server)', '', '| stage | arm | load ms | HD job ms | curtain waited | assets MB | HD MB | drawing buffer | VRAM est MB (tex/geo/RT) | heap MB | gl tex/geo | errors |', '|---|---|---|---|---|---|---|---|---|---|---|---|'); for (const r of c.load.rows) L.push(r.error ? `| ${r.stage} | ${r.arm} | ERROR ${r.error} |` : `| ${r.stage} | ${r.arm} | ${r.loadMs} | ${r.hdJobMs ?? '-'} | ${r.curtainWaited ?? '-'} | ${r.assetsMB} | ${r.hdMB} | ${r.drawingBuffer && r.drawingBuffer.join('x')}${r.dbOk ? '' : ' (WRONG)'} | ${r.vramMB} (${r.texMB}/${r.geoMB}/${r.rtMB}) | ${r.heapMB} | ${r.memory.textures}/${r.memory.geometries} | ${r.errors.length} |`); L.push(''); }
  if (c.perf && c.perf.rows) { L.push('## GPU (raw RTX 5070 est ms, interleaved A/B of one build)', '', `Rule: ${c.perf.rule}. perfbench: ${c.perf.summary}`, '', '| stage | phase | HD ms | Low-assets ms | HD/Low [95% CI] | drawing buffer | VRAM HD/Low MB | calls | tris k | method |', '|---|---|---|---|---|---|---|---|---|---|'); for (const r of c.perf.rows) L.push(`| ${r.stage} | ${r.phase} | ${r.hdMs} | ${r.lowMs} | ${r.ab ? `${r.ab.ratio} [${r.ab.lo}, ${r.ab.hi}]` : '-'} | ${r.drawingBuffer && r.drawingBuffer.join('x')} | ${r.vramMB}/${r.lowVramMB} | ${r.calls} | ${Math.round((r.tris || 0) / 1000)} | ${r.method}${r.error ? ' ERR ' + r.error : ''} |`); L.push(''); }
  if (c.fallback) { L.push('## Fallback (stage 1 fixture)', '', '| arm | status | reason | kit tint | HD warnings | console errors | ok |', '|---|---|---|---|---|---|---|'); for (const r of c.fallback.rows) L.push(`| ${r.arm} | ${r.status} | ${r.err || r.error || ''} | ${r.kitTint} | ${(r.hdWarnings || []).length} | ${(r.consoleErrors || []).length} | ${r.ok ? 'yes' : 'NO'} |`); L.push(''); }
  if (c.evict) { L.push('## Eviction', '', `Rule: ${c.evict.rule}.`, '', `Growth between the non-HD visits: gl textures HD +${c.evict.growth.hdTex} vs Low +${c.evict.growth.lowTex}; heap HD +${c.evict.growth.hdHeap} vs Low +${c.evict.growth.lowHeap} MB.`, '', '| step | stage | HD held | HD tex (MB) | evicted (assets/MB total) | gl tex/geo | heap MB | HD bitmaps live/seen |', '|---|---|---|---|---|---|---|---|'); for (const s of [...c.evict.snaps.map((x) => ({ ...x, label: 'HD ' + x.label })), ...(c.evict.lowSnaps || []).map((x) => ({ ...x, label: 'Low ' + x.label }))]) L.push(s.error ? `| ERROR ${s.error} |` : `| ${s.label} | ${s.stage} | ${(s.hd && s.hd.loaded.join(',')) || '-'} | ${s.hdTextures} (${s.hdTexMB}) | ${s.hd ? `${s.hd.evicted.assets}/${s.hd.evicted.mb}` : '-'} | ${s.memory.textures}/${s.memory.geometries} | ${s.heapMB} | ${s.bitmapsLive}/${s.bitmapsSeen} |`); }
  return L.join('\n') + '\n';
}

try {
  if (CHECKS.has('load') || CHECKS.has('fallback') || CHECKS.has('evict')) {
    const rel = await acquire('capture', { slots: Number(process.env.KCA_CAPTURE_SLOTS || 6), info: { owner: 'hd-r34', what: 'highgate' } });
    const browser = await launchBrowser({ tool: 'hd-highgate' });
    try {
      if (CHECKS.has('load')) { log('load'); await checkLoad(browser); }
      if (CHECKS.has('fallback')) { log('fallback'); await checkFallback(browser); }
      if (CHECKS.has('evict')) { log('evict'); await checkEvict(browser); }
    } finally { await browser.close().catch(() => {}); rel(); }
  }
  if (CHECKS.has('perf')) { log('perf'); await checkPerf(); }
} catch (e) { report.error = String(e.stack || e).slice(0, 1500); log('ERROR', e.message); } finally { save(); }
const verdict = Object.values(report.checks).every((c) => c.pass) && !report.error;
log(`verdict ${verdict ? 'PASS' : 'FAIL'} → ${path.relative(ROOT, path.join(OUT, 'highgate.md'))}`);
process.exit(verdict ? 0 : 1);
