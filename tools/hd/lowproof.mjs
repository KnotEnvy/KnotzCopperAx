#!/usr/bin/env node
// HD r34 T1 — LOW-UNCHANGED PROOF (docs/notes/hd-r34/foundation.md "Tools"). Proves that the working tree's quality=low
// game requests the same asset bytes, draws the same pixels and costs no more GPU time than a base commit.
//
//   node tools/hd/lowproof.mjs --base 0609b503 [--stages 1,2,3,4,5] --out <dir>
//        [--checks ledger,static,captures,perf] [--players 1,2] [--perf-samples 12] [--perf-phases reveal,combat,cast,boss]
//        [--wt <worktree dir>] [--keep] (keep the base server + builds for a rerun) [--no-noise] (skip the base-vs-base floor)
//        [--tag <name>] (bench dirs hd-base-<sha>-<name> / hd-cand-<name>: two agents' runs never share a build dir)
//
// Checks (each PASS/FAIL in <out>/lowproof.json + lowproof.md):
//  (a) ledger   every response under /assets/ (and any URL containing ".hd.") with the sha256 of the bytes served, per
//               stage × 1P/2P on ?mode=stage&quality=low&capture=1&bot=1 (fixed seed), after __KCA.ready + 4 s of game
//               time. BASE = a second dev server (:5191, tools/hd/vite.base.config.mjs) on a git worktree of --base, so it
//               serves the base's own public/ files; CAND = the shared :5190 server (working tree). Two cand arms: plain,
//               and LOW_IGNORES ("&detail=high&hdfixture=1&hdtry=…&hdrender=ao:1": Low must ignore every High-detail switch).
//               PASS = same path set, same bytes, zero ".hd." fetches, and no High-only code module (HIGH_CODE: hdRender.js,
//               n8ao, the KTX2 / meshopt decoders) requested by a Low page.
//  (b) static   every file in the base ledger: git blob of <base>:public/<path> == working-tree file (git hash-object).
//  (c) captures tools/capture.mjs (shared slots, real GPU), 1600x900, quality=low, 1P + 2P, shots at 4.5 s (screen 0
//               after the stage card) and 9 s (bot combat). First base vs base (noise floor), then base vs cand. PASS =
//               every cand pair within the measured floor (see the threshold note in the report).
//  (d) perf     tools/perfbench.mjs --quality low --baseline <base production build> (interleaved A/B, one browser):
//               every cand stage × phase ≤ 12 ms on the ≈1650 Ti column and the A/B ratio's CI not above 1.05.
// Builds go to public/_bench/hd-base-<sha> and public/_bench/hd-cand and are DELETED at the end (dev-server memory).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { launchBrowser } from '../lib/browser.mjs';
import { acquire } from '../lib/locks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2); const opt = {};
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('--')) continue; const k = a.slice(2), n = argv[i + 1]; if (n === undefined || n.startsWith('--')) opt[k] = true; else { opt[k] = n; i++; } }
const list = (v, d) => String(v ?? d).split(',').map((s) => s.trim()).filter(Boolean);
const BASE = String(opt.base || '0609b503');
const SHA = execSync(`git rev-parse --short ${BASE}`, { cwd: ROOT, encoding: 'utf8' }).trim();
const STAGES = list(opt.stages, '1,2,3,4,5');
const PLAYERS = list(opt.players, '1,2').map(Number);
const CHECKS = new Set(list(opt.checks, 'ledger,static,captures,perf'));
const OUT = path.resolve(opt.out || path.join(ROOT, 'progress/tmp/hd/lowproof', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)));
const WT = path.resolve(opt.wt || path.join(ROOT, 'progress/tmp/hd', `wt-${SHA}`));
const N = process.execPath;
const CAND_HOST = 'http://127.0.0.1:5190', BASE_PORT = Number(opt['base-port'] || 5191), BASE_HOST = `http://127.0.0.1:${BASE_PORT}`;
const HEROES = ['brann', 'seraphine'];
const SHOTS = [4500, 9000];
/** The "Low ignores" arm: every High-detail dev/test switch at once (fixture variant, an &hdtry candidate, AO). */
const LOW_IGNORES = '&detail=high&hdfixture=1&hdtry=env_stage1_kit=/progress/tmp/hd-r34-fixture/env_stage1_kit.hd.glb&hdrender=ao:1';
/** Modules only a High-detail page may load (a Low page requesting one = FAIL). */
const HIGH_CODE = /\/render\/hdRender\.js|\/n8ao\/|KTX2Loader|meshopt_decoder/i;
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log('[lowproof]', ...a);
const sh = (cmd, cwd = ROOT) => execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const stageUrl = (host, stage, np, extra = '') => `${host}/?mode=stage&stage=${stage}&p1=${HEROES[0]}${np > 1 ? `&p2=${HEROES[1]}` : ''}&bot=1&capture=1&quality=low${extra}`;
const report = { base: SHA, stages: STAGES, players: PLAYERS, date: new Date().toISOString(), git: sh('git rev-parse --short HEAD'), checks: {} };
// resume: checks from an earlier run into the same --out stay in the report unless re-run now
try { const prev = JSON.parse(fs.readFileSync(path.join(OUT, 'lowproof.json'), 'utf8')); if (prev.base === SHA) for (const [k, v] of Object.entries(prev.checks || {})) if (!CHECKS.has(k)) report.checks[k] = v; } catch { /* fresh */ }
const save = () => { fs.writeFileSync(path.join(OUT, 'lowproof.json'), JSON.stringify(report, null, 1)); fs.writeFileSync(path.join(OUT, 'lowproof.md'), markdown()); };

// ------------------------------------------------------------------ base checkout + base server
const started = { server: null };
function ensureWorktree() {
  if (fs.existsSync(path.join(WT, 'index.html'))) return;
  log('git worktree', SHA, '→', path.relative(ROOT, WT));
  fs.mkdirSync(path.dirname(WT), { recursive: true });
  sh(`git worktree add --detach "${WT}" ${SHA}`);
}
async function up(host) { try { const r = await fetch(host + '/', { signal: AbortSignal.timeout(3000) }); return r.ok; } catch { return false; } }
async function ensureBaseServer() {
  if (await up(BASE_HOST)) {
    const html = await (await fetch(`${BASE_HOST}/src/core/config.js`)).text().catch(() => '');
    log(`base server already on :${BASE_PORT}`, /detail/.test(html) ? '(WARNING: it serves code with the detail tier — is it the base?)' : '');
    return;
  }
  const logf = fs.openSync(path.join(OUT, `vite${BASE_PORT}.log`), 'a');
  const p = spawn(N, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--config', path.join(ROOT, 'tools/hd/vite.base.config.mjs')], { cwd: ROOT, env: { ...process.env, HD_BASE_ROOT: WT, HD_BASE_PORT: String(BASE_PORT) }, stdio: ['ignore', logf, logf], detached: true });
  started.server = p.pid; p.unref();
  fs.writeFileSync(path.join(OUT, `vite${BASE_PORT}.pid`), String(p.pid));
  for (let i = 0; i < 60 && !(await up(BASE_HOST)); i++) await new Promise((r) => setTimeout(r, 1000));
  if (!(await up(BASE_HOST))) throw new Error(`base server :${BASE_PORT} did not come up (see ${OUT}/vite${BASE_PORT}.log)`);
  log(`base server :${BASE_PORT} pid ${p.pid}`);
}
function stopBaseServer() {
  if (!started.server || opt.keep) return;
  try { process.kill(-started.server, 'SIGTERM'); } catch { try { process.kill(started.server, 'SIGTERM'); } catch { /* gone */ } }
  log(`stopped base server pid ${started.server}`);
}

// ------------------------------------------------------------------ (a) ledger
async function ledgerRun(browser, host, stage, np, extra) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await ctx.route(/\/@vite\/client(\?.*)?$/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: 'export const createHotContext=()=>({accept(){},dispose(){},prune(){},on(){},off(){},send(){},invalidate(){},data:{}});export const updateStyle=(id,css)=>{let s=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(!s){s=document.createElement("style");s.setAttribute("data-vite-dev-id",id);document.head.appendChild(s);}s.textContent=css;};export const removeStyle=(id)=>{const s=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(s)s.remove();};export const injectQuery=(u)=>u;export class ErrorOverlay{};' }));
  const page = await ctx.newPage();
  const rows = [], hd = [], errs = [], jobs = [], code = [];
  page.on('response', (r) => {
    let u; try { u = new URL(r.url()); } catch { return; }
    if (HIGH_CODE.test(u.pathname)) code.push(u.pathname);
    const isHd = /\.hd\./i.test(u.pathname) && !/^\/(src|node_modules|@vite|@fs|@id)\//.test(u.pathname); // asset files only (not source modules)
    if (!u.pathname.startsWith('/assets/') && !isHd) return;
    if (isHd) hd.push(u.pathname);
    jobs.push(r.body().then((b) => rows.push({ path: u.pathname, status: r.status(), sha: sha256(b), bytes: b.length })).catch((e) => rows.push({ path: u.pathname, status: r.status(), sha: null, err: String(e.message).slice(0, 80) })));
  });
  page.on('pageerror', (e) => errs.push('page: ' + String(e.message).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  const t0 = Date.now();
  await page.goto(stageUrl(host, stage, np, extra), { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.waitForFunction(() => window.__KCA && window.__KCA.ready, null, { timeout: 300000 });
  await page.evaluate(() => window.__KCA.ready);
  await page.evaluate(async () => { window.__KCA.setManualClock(true); await window.__KCA.advance(4000); });
  await new Promise((r) => setTimeout(r, 500));
  await Promise.all(jobs);
  const info = await page.evaluate(() => { const i = window.__KCA.info(); return { detail: i.detail, quality: i.quality, hd: i.hd, errors: i.errors }; }).catch(() => null);
  await ctx.close();
  return { rows, hd, errs, info, code, ms: Date.now() - t0 };
}
const ledgerMap = (rows) => { const m = new Map(); for (const r of rows) { if (r.status !== 200 && r.status !== 304) continue; const k = r.path; const v = m.get(k) || { shas: new Set(), n: 0, bytes: 0 }; if (r.sha && r.status === 200) v.shas.add(r.sha); v.n++; v.bytes = Math.max(v.bytes, r.bytes || 0); m.set(k, v); } return m; };
function diffLedgers(a, b) {
  const out = { onlyBase: [], onlyCand: [], changed: [] };
  for (const [k, v] of a) { const w = b.get(k); if (!w) out.onlyBase.push(k); else if ([...v.shas].sort().join() !== [...w.shas].sort().join()) out.changed.push(k); }
  for (const k of b.keys()) if (!a.has(k)) out.onlyCand.push(k);
  return out;
}
async function checkLedger() {
  const rel = await acquire('capture', { slots: Number(process.env.KCA_CAPTURE_SLOTS || 6), info: { owner: 'hd-r34', what: 'lowproof ledger' } });
  const browser = await launchBrowser({ tool: 'hd-lowproof' });
  const res = { runs: [], pass: true, baseFiles: new Set() };
  try {
    for (const stage of STAGES) for (const np of PLAYERS) {
      const arms = [['base', BASE_HOST, ''], ['cand', CAND_HOST, ''], ['cand+hd', CAND_HOST, LOW_IGNORES]];
      const got = {};
      for (const [arm, host, extra] of arms) {
        let r = null;
        for (let k = 0; k < 2 && !r; k++) { try { r = await ledgerRun(browser, host, stage, np, extra); } catch (e) { log(`  ${arm} s${stage} ${np}P load failed (${e.message.split('\n')[0]})${k ? '' : ' — retry'}`); } }
        got[arm] = r;
      }
      const B = got.base && ledgerMap(got.base.rows);
      const row = { stage, players: np };
      if (B) for (const k of B.keys()) res.baseFiles.add(k);
      for (const arm of ['cand', 'cand+hd']) {
        const C = got[arm] && ledgerMap(got[arm].rows);
        const d = B && C ? diffLedgers(B, C) : null;
        const hd = got[arm] ? got[arm].hd : ['(load failed)'];
        const code = got[arm] ? [...new Set(got[arm].code)] : [];
        const ok = !!(d && !d.onlyBase.length && !d.onlyCand.length && !d.changed.length && !hd.length && !code.length && got[arm].info && got[arm].info.detail === 'low');
        row[arm] = { ok, files: C ? C.size : 0, diff: d, hdFetches: hd, highCode: code, detail: got[arm] && got[arm].info && got[arm].info.detail, hdInfo: got[arm] && got[arm].info && got[arm].info.hd, errors: got[arm] ? got[arm].errs.slice(0, 5) : ['load failed'], ms: got[arm] && got[arm].ms };
        if (!ok) res.pass = false;
      }
      row.base = { files: B ? B.size : 0, bytes: B ? [...B.values()].reduce((s, v) => s + v.bytes, 0) : 0, errors: got.base ? got.base.errs.slice(0, 5) : ['load failed'] };
      if (!B) res.pass = false;
      res.runs.push(row);
      log(`  ledger s${stage} ${np}P: base ${row.base.files} files · cand ${row.cand.ok ? 'SAME' : 'DIFF'} · cand+HD switches ${row['cand+hd'].ok ? 'SAME' : 'DIFF'} (hd fetches ${row['cand+hd'].hdFetches.length}, High-only code ${row['cand+hd'].highCode.length + row.cand.highCode.length})`);
      report.checks.ledger = { pass: res.pass, runs: res.runs }; save();
    }
  } finally { await browser.close().catch(() => {}); rel(); }
  report.checks.ledger = { pass: res.pass, runs: res.runs, baseFiles: [...res.baseFiles].sort() };
  return res;
}

// ------------------------------------------------------------------ (b) static
function checkStatic(files) {
  const out = { pass: true, checked: 0, mismatched: [], missing: [] };
  for (const p of [...files].sort()) {
    const rel = 'public' + decodeURIComponent(p);
    let blob = null;
    try { blob = sh(`git rev-parse ${SHA}:${JSON.stringify(rel).slice(1, -1)}`); } catch { out.missing.push(rel + ' (not in base)'); continue; }
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) { out.missing.push(rel); out.pass = false; continue; }
    const wt = sh(`git hash-object "${rel}"`);
    out.checked++;
    if (wt !== blob) { out.mismatched.push(rel); out.pass = false; }
  }
  report.checks.static = out;
  log(`  static: ${out.checked} files, ${out.mismatched.length} changed, ${out.missing.length} missing → ${out.pass ? 'PASS' : 'FAIL'}`);
  return out;
}

// ------------------------------------------------------------------ (c) captures
function capture(host, stage, np, dir) {
  return new Promise((resolve) => {
    const p = spawn(N, [path.join(ROOT, 'tools/capture.mjs'), '--host', host, '--url', stageUrl('', stage, np).replace(/^\//, '/'), '--out', dir, '--size', '1600x900', '--warm', '0', '--scenario', path.join(ROOT, 'tools/hd/scenarios/hd_probe.mjs')],
      { cwd: ROOT, env: { ...process.env, HDP_SHOTS: SHOTS.join(',') }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', () => {
      let rep = null; try { rep = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8')); } catch { /* failed */ }
      resolve({ dir, ok: !!(rep && rep.ok), pageErrors: rep ? rep.pageErrors : ['no report'], consoleErrors: rep ? rep.consoleErrors : [], log: out.slice(-400) });
    });
  });
}
async function pool(jobs, n = 2) { const res = new Array(jobs.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const k = i++; res[k] = await jobs[k](); } })); return res; }
async function imgdiff(a, b, thr = 8) {
  const load = async (f) => { const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
  const A = await load(a), B = await load(b);
  if (A.w !== B.w || A.h !== B.h) return { error: 'size' };
  let sum = 0, max = 0, over = 0; const n = A.w * A.h;
  for (let i = 0; i < n; i++) { let m = 0; for (let c = 0; c < 3; c++) { const d = Math.abs(A.data[i * 3 + c] - B.data[i * 3 + c]); sum += d; if (d > m) m = d; } if (m > max) max = m; if (m > thr) over++; }
  return { meanAbs: +(sum / (n * 3)).toFixed(4), max, overShare: +(over / n).toFixed(6), overPx: over };
}
async function checkCaptures() {
  const dirOf = (arm, stage, np) => path.join(OUT, 'captures', `${arm}_s${stage}_${np}p`);
  const jobs = [];
  const have = (d) => opt.reuse && fs.existsSync(path.join(d, 'report.json')); // --reuse: diff the shots already in <out>/captures
  for (const stage of STAGES) for (const np of PLAYERS) {
    if (!have(dirOf('base', stage, np))) jobs.push(() => capture(BASE_HOST, stage, np, dirOf('base', stage, np)));
    if (!opt['no-noise'] && !have(dirOf('base2', stage, np))) jobs.push(() => capture(BASE_HOST, stage, np, dirOf('base2', stage, np)));
    if (!have(dirOf('cand', stage, np))) jobs.push(() => capture(CAND_HOST, stage, np, dirOf('cand', stage, np)));
  }
  log(`  captures: ${jobs.length} runs, 2 at a time`);
  const caps = await pool(jobs, 2);
  if (opt.reuse) for (const stage of STAGES) for (const np of PLAYERS) for (const arm of ['base', 'base2', 'cand']) {
    const d = dirOf(arm, stage, np); if (caps.some((c) => c.dir === d)) continue;
    try { const r = JSON.parse(fs.readFileSync(path.join(d, 'report.json'), 'utf8')); caps.push({ dir: d, ok: !!r.ok, pageErrors: r.pageErrors || [], consoleErrors: r.consoleErrors || [] }); } catch { /* not captured */ }
  }
  const errs = caps.filter((c) => !c.ok || c.pageErrors.length || c.consoleErrors.length).map((c) => ({ dir: path.relative(OUT, c.dir), pageErrors: c.pageErrors.slice(0, 3), consoleErrors: c.consoleErrors.slice(0, 3) }));
  const pairs = [];
  for (const stage of STAGES) for (const np of PLAYERS) for (const ms of SHOTS) {
    const f = (arm) => path.join(dirOf(arm, stage, np), `shot_${String(ms).padStart(5, '0')}.png`);
    const row = { stage, players: np, ms };
    if (!opt['no-noise'] && fs.existsSync(f('base')) && fs.existsSync(f('base2'))) row.noise = await imgdiff(f('base'), f('base2'));
    if (fs.existsSync(f('base')) && fs.existsSync(f('cand'))) row.diff = await imgdiff(f('base'), f('cand')); else row.diff = { error: 'missing shot' };
    // the cand is judged against the NEARER of the two base runs (a base run can itself diverge in gameplay timing)
    if (!opt['no-noise'] && fs.existsSync(f('base2')) && fs.existsSync(f('cand'))) { row.diff2 = await imgdiff(f('base2'), f('cand')); if (!row.diff.error && row.diff2.overShare < row.diff.overShare) { row.diffBase1 = row.diff; row.diff = { ...row.diff2, vs: 'base2' }; } }
    pairs.push(row);
  }
  // Threshold: the manual clock + fixed seed make a run nearly reproducible, but two runs of the SAME base build still
  // differ (pre-existing async load order / wall-time watchdogs: fire, particles, the odd moment that diverges fully).
  // That base-vs-base floor is measured PER STAGE (max over its 1P/2P × two moments); a cand pair passes when its
  // changed-pixel share and mean |Δ| stay within max(2 × its stage's floor, 0.0005 share / 0.05 mean).
  // a moment where the two base runs DIVERGED (≥ 20 % of pixels: bot/camera timing, not render noise) says nothing about the
  // noise floor: it is left out of the floor, and its cand pair is judged against the nearer base run.
  const DIVERGED = 0.2;
  for (const p of pairs) if (p.noise && p.noise.overShare >= DIVERGED) p.diverged = true;
  const fl = pairs.filter((p) => p.noise && !p.noise.error && !p.diverged);
  const floor = { overShare: Math.max(0, ...fl.map((p) => p.noise.overShare)), meanAbs: Math.max(0, ...fl.map((p) => p.noise.meanAbs)), max: Math.max(0, ...fl.map((p) => p.noise.max)) };
  const stageFloor = {}, lims = {};
  for (const st of STAGES) { const f = fl.filter((p) => String(p.stage) === String(st)); stageFloor[st] = { overShare: Math.max(0, ...f.map((p) => p.noise.overShare)), meanAbs: Math.max(0, ...f.map((p) => p.noise.meanAbs)) }; lims[st] = { overShare: Math.max(stageFloor[st].overShare * 2, 0.0005), meanAbs: Math.max(stageFloor[st].meanAbs * 2, 0.05) }; }
  const lim = lims;
  let pass = !errs.length;
  for (const p of pairs) {
    // diverged moment: the cand must sit within the observed base-to-base spread (nearer-run distance ≤ 1.1 × base-vs-base)
    const L = p.diverged ? { overShare: p.noise.overShare * 1.1, meanAbs: p.noise.meanAbs * 1.1 } : lims[p.stage];
    p.limit = L; p.ok = !!(p.diff && !p.diff.error && p.diff.overShare <= L.overShare && p.diff.meanAbs <= L.meanAbs); if (!p.ok) pass = false;
  }
  const maxDiff = { overShare: Math.max(0, ...pairs.map((p) => (p.diff && p.diff.overShare) || 0)), meanAbs: Math.max(0, ...pairs.map((p) => (p.diff && p.diff.meanAbs) || 0)), max: Math.max(0, ...pairs.map((p) => (p.diff && p.diff.max) || 0)) };
  report.checks.captures = { pass, floor, stageFloor, limit: lim, maxDiff, pairs, errors: errs, threshold: 'pixel counted when its max channel |Δ| > 8; cand compared with the NEARER of two base runs; per stage: pass = overShare ≤ max(2 × that stage\'s base-vs-base floor, 0.0005) and meanAbs ≤ max(2 × floor, 0.05); the floor leaves out moments where the two base runs themselves diverged (≥ 20 % of pixels: gameplay timing); such a moment passes when the cand is no farther from the nearer base run than 1.1 × the base-vs-base distance (within the observed run-to-run spread)' };
  log(`  captures: floor share ${floor.overShare} mean ${floor.meanAbs} · cand max share ${maxDiff.overShare} mean ${maxDiff.meanAbs} max|Δ| ${maxDiff.max} · errors ${errs.length} → ${pass ? 'PASS' : 'FAIL'}`);
}

// ------------------------------------------------------------------ (d) perf
function buildTo(srcRoot, outDir) {
  log('  build', path.relative(ROOT, srcRoot) || '.', '→', path.relative(ROOT, outDir));
  const r = spawnSync(N, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--config', path.join(ROOT, 'tools/perfbench.vite.mjs')], { cwd: srcRoot, env: { ...process.env, PB_OUT: outDir, PB_MINIFY: '1' }, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('build failed: ' + (r.stderr || r.stdout).slice(-1500));
}
async function checkPerf() {
  const tag = opt.tag && opt.tag !== true ? '-' + String(opt.tag).replace(/[^\w-]/g, '') : '';
  const bdir = path.join(ROOT, 'public/_bench', `hd-base-${SHA}${tag}`), cdir = path.join(ROOT, 'public/_bench', `hd-cand${tag}`);
  buildTo(WT, bdir); buildTo(ROOT, cdir);
  const pout = path.join(OUT, 'perf');
  const args = [path.join(ROOT, 'tools/perfbench.mjs'), '--quality', 'low', '--stages', STAGES.join(','), '--phases', String(opt['perf-phases'] || 'reveal,combat,cast,boss'), '--dist', cdir, '--baseline', bdir, '--samples', String(opt['perf-samples'] || 12), '--no-alloc', '--out', pout];
  log('  perfbench', args.slice(1).join(' '));
  const r = spawnSync(N, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
  fs.writeFileSync(path.join(OUT, 'perf.log'), (r.stdout || '') + (r.stderr || ''));
  let pj = null; try { pj = JSON.parse(fs.readFileSync(path.join(pout, 'perfbench.json'), 'utf8')); } catch { /* failed */ }
  const rows = [];
  if (pj) for (const x of pj.runs) {
    if (x.target !== 'cand') continue;
    const b = pj.runs.find((y) => y.target === 'base' && y.stage === x.stage && y.phase === x.phase && y.rep === x.rep);
    rows.push({ stage: x.stage, phase: x.phase, candMs: x.gpu && x.gpu.estRefMs, baseMs: b && b.gpu && b.gpu.estRefMs, method: x.gpu && x.gpu.method, ab: x.ab || null, newPrograms: x.newPrograms ? x.newPrograms.length : null, error: x.error || null });
  }
  const maxMs = Math.max(0, ...rows.map((x) => x.candMs || 0));
  const pass = !!rows.length && rows.every((x) => !x.error && x.candMs != null && x.candMs <= 12 && (!x.ab || x.ab.lo == null || x.ab.lo <= 1.05));
  report.checks.perf = { pass, maxMs, rows, summary: path.relative(ROOT, path.join(pout, 'summary.md')), rule: 'every cand row ≤ 12 ms ≈1650 Ti and the A/B 95 % CI lower bound ≤ 1.05 (no significant regression)' };
  log(`  perf: ${rows.length} rows, max ${maxMs} ms ≈1650 Ti → ${pass ? 'PASS' : 'FAIL'}`);
  if (!opt.keep) { for (const d of [bdir, cdir]) fs.rmSync(d, { recursive: true, force: true }); log('  removed', path.relative(ROOT, bdir), path.relative(ROOT, cdir)); }
}

// ------------------------------------------------------------------ report
function markdown() {
  const c = report.checks, v = (x) => (!x ? 'not run' : x.pass ? '**PASS**' : '**FAIL**');
  const L = [`# Low-unchanged proof — base ${SHA} vs working tree (${report.git}+dirty) · ${report.date}`, '',
    `| check | verdict | detail |`, `|---|---|---|`,
    `| (a) asset ledger | ${v(c.ledger)} | ${c.ledger ? `${c.ledger.runs.length} stage×players runs, ${(c.ledger.baseFiles || []).length} distinct files; arms cand + cand${LOW_IGNORES}; .hd. fetches on Low: ${c.ledger.runs.reduce((s, r) => s + ((r.cand && r.cand.hdFetches.length) || 0) + ((r['cand+hd'] && r['cand+hd'].hdFetches.length) || 0), 0)}; High-only code modules on Low: ${c.ledger.runs.reduce((s, r) => s + ((r.cand && r.cand.highCode ? r.cand.highCode.length : 0)) + ((r['cand+hd'] && r['cand+hd'].highCode ? r['cand+hd'].highCode.length : 0)), 0)}` : ''} |`,
    `| (b) static bytes | ${v(c.static)} | ${c.static ? `${c.static.checked} files, ${c.static.mismatched.length} changed` : ''} |`,
    `| (c) Low captures | ${v(c.captures)} | ${c.captures ? `per-stage base-vs-base floor (max share ${c.captures.floor.overShare} / mean ${c.captures.floor.meanAbs}); cand max share ${c.captures.maxDiff.overShare} / mean ${c.captures.maxDiff.meanAbs} / max|Δ| ${c.captures.maxDiff.max}` : ''} |`,
    `| (d) Low perf | ${v(c.perf)} | ${c.perf ? `max ${c.perf.maxMs} ms ≈1650 Ti over ${c.perf.rows.length} rows` : ''} |`, ''];
  if (c.ledger) { L.push('## Ledger', '', '| stage | P | base files | cand | cand + all HD switches (Low ignores) |', '|---|---|---|---|---|'); for (const r of c.ledger.runs) L.push(`| ${r.stage} | ${r.players} | ${r.base.files} (${(r.base.bytes / 1048576).toFixed(1)} MB) | ${r.cand.ok ? 'same' : 'DIFF ' + JSON.stringify(r.cand.diff)} | ${r['cand+hd'].ok ? 'same' : 'DIFF ' + JSON.stringify(r['cand+hd'].diff) + ' hd:' + r['cand+hd'].hdFetches.join(' ') + ' code:' + (r['cand+hd'].highCode || []).join(' ')} |`); L.push(''); }
  if (c.captures) { L.push('## Captures (max-channel |Δ| > 8 share / mean |Δ| / max |Δ|)', '', `Threshold: ${c.captures.threshold}.`, '', '| stage | P | t ms | base vs base | base vs cand | stage limit (share / mean) | ok |', '|---|---|---|---|---|---|---|'); for (const p of c.captures.pairs) L.push(`| ${p.stage} | ${p.players} | ${p.ms} | ${p.noise ? `${p.noise.overShare} / ${p.noise.meanAbs} / ${p.noise.max}` : '-'} | ${p.diff && !p.diff.error ? `${p.diff.overShare} / ${p.diff.meanAbs} / ${p.diff.max}` : (p.diff && p.diff.error)} | ${p.limit ? `${+p.limit.overShare.toFixed(5)} / ${+p.limit.meanAbs.toFixed(3)}` : '-'} | ${p.ok ? 'yes' : 'NO'}${p.diverged ? ' (base runs diverged; cand vs ' + (p.diff && p.diff.vs || 'base') + ')' : ''} |`); if (c.captures.errors.length) L.push('', 'Capture errors: ' + JSON.stringify(c.captures.errors)); L.push(''); }
  if (c.perf) { L.push('## Perf (≈1650 Ti ms, quality=low 1920x1080)', '', `Rule: ${c.perf.rule}. perfbench summary: ${c.perf.summary}`, '', '| stage | phase | base | cand | A/B [95% CI] | method |', '|---|---|---|---|---|---|'); for (const r of c.perf.rows) L.push(`| ${r.stage} | ${r.phase} | ${r.baseMs} | ${r.candMs} | ${r.ab ? `${r.ab.ratio} [${r.ab.lo}, ${r.ab.hi}]` : '-'} | ${r.method}${r.error ? ' ERR ' + r.error : ''} |`); }
  return L.join('\n') + '\n';
}

// ------------------------------------------------------------------ main
try {
  ensureWorktree();
  if (CHECKS.has('ledger') || CHECKS.has('captures')) await ensureBaseServer();
  let files = null;
  if (CHECKS.has('ledger')) { log('(a) ledger'); const r = await checkLedger(); files = r.baseFiles; save(); }
  if (CHECKS.has('static')) {
    log('(b) static');
    if (!files) { const prev = path.join(OUT, 'lowproof.json'); files = new Set(); try { for (const k of JSON.parse(fs.readFileSync(prev, 'utf8')).checks.ledger.baseFiles || []) files.add(k); } catch { /* none */ } }
    if (!files.size) files = new Set(sh(`git ls-tree -r --name-only ${SHA} public/assets`).split('\n').filter(Boolean).map((f) => f.replace(/^public/, '')));
    checkStatic(files); save();
  }
  if (CHECKS.has('captures')) { log('(c) captures'); await checkCaptures(); save(); }
  if (CHECKS.has('perf')) { log('(d) perf'); await checkPerf(); save(); }
} catch (e) { report.error = String(e.stack || e).slice(0, 2000); log('ERROR', e.message); } finally { stopBaseServer(); save(); }
const verdict = Object.values(report.checks).every((c) => c.pass) && !report.error;
log(`verdict ${verdict ? 'PASS' : 'FAIL'} → ${path.relative(ROOT, path.join(OUT, 'lowproof.md'))}`);
process.exit(verdict ? 0 : 1);
