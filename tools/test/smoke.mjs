#!/usr/bin/env node
// npm run test:smoke — deterministic in-browser smoke suite (catch-up r35 regression net).
// Starts its OWN Vite dev server on a free high port (never 5173 / 5190-5193, which are other projects' / shared
// servers), waits for it, runs a short list of capture scenarios through tools/capture.mjs --host (frame-stepped
// &capture=1, real GPU browser), asserts on each report.json, prints a PASS/FAIL table and ALWAYS stops the server.
//
//   node tools/test/smoke.mjs                 all cases
//   node tools/test/smoke.mjs flow stage3     only cases whose name contains one of the words
// env: KCA_TEST_PORT (first port to try, default 5199) · KCA_TEST_OUT (default progress/tmp/test-smoke/<timestamp>)
//      KCA_TEST_JOBS (parallel captures, default 3) · KCA_TEST_CASE_TIMEOUT_S (per case, default 300)
// A case FAILS when: capture.mjs exits non-zero (READY FAILED, or the scenario threw = a check failed / softlock),
// report.pageErrors is non-empty (page exceptions, Vite overlay, GPU loss, software renderer) or report.info.errors
// (the game's reportError log) is non-empty. Console errors are counted in the table but do not fail a case.
// Infra flakes get ONE retry, marked "retried" in the table: a Vite module fetch that failed (another agent saved a file
// mid-transform on the shared checkout), READY FAILED, or a GPU context loss / readback garbage. A real missing module or
// boot failure fails the retry too.
const FLAKE = /Failed to fetch dynamically imported module|READY FAILED|WEBGL CONTEXT LOST|GPU READBACK GARBAGE|SOFTWARE RENDERER at the end/;
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.resolve(process.env.KCA_TEST_OUT || path.join(ROOT, 'progress', 'tmp', 'test-smoke', new Date().toISOString().replace(/[:.]/g, '-')));
const JOBS = Math.max(1, Number(process.env.KCA_TEST_JOBS || 3));
const CASE_TIMEOUT_S = Number(process.env.KCA_TEST_CASE_TIMEOUT_S || 300);
const RESERVED = new Set([5173, 5190, 5191, 5192, 5193]);

// name, url, scenario, extra env. Ordered longest first so the parallel pool finishes early.
const CASES = [
  { name: 'flow_title_to_camp', url: '/?mode=title', scenario: 'tools/scenarios/test_flow.mjs', what: 'boot → title → select → stage 1 → pause/resume → tally → camp' },
  { name: 'boss_intro_stage1', url: '/?mode=stage&stage=1&p1=brann&bot=1&screen=2', scenario: 'tools/scenarios/test_boss.mjs', what: 'stage 1 boss intro' },
  { name: 'smoke_stage1', url: '/?mode=stage&stage=1&p1=brann', scenario: 'tools/scenarios/smoke.mjs', what: 'walk / attack / jump in stage 1' },
  { name: 'combo_test', url: '/?mode=stage&stage=test&p1=brann', scenario: 'tools/scenarios/combo.mjs', what: 'light string, run attack, jump attack' },
  { name: 'mount_ride', url: '/?mode=stage&stage=test&p1=brann', scenario: 'tools/scenarios/test_mount.mjs', what: 'mount a Cluckhorn with Jump, ride, saddle attack' },
  ...[2, 3, 4, 5].map((n) => ({ name: `stage${n}_start`, url: `/?mode=stage&stage=${n}&p1=brann`, scenario: 'tools/scenarios/test_stage_start.mjs', what: `stage ${n} boots into play` })),
];

const filters = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const cases = filters.length ? CASES.filter((c) => filters.some((f) => c.name.includes(f))) : CASES;

// ------------------------------------------------------------------ server lifecycle
let server = null;
function portFree(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  for (let p = Number(process.env.KCA_TEST_PORT || 5199); p < 5299; p++) if (!RESERVED.has(p) && await portFree(p)) return p;
  throw new Error('no free port in 5199-5298');
}
const children = new Set(); // capture processes (own process groups)
function killGroup(child, sig = 'SIGTERM') { try { process.kill(-child.pid, sig); } catch { try { child.kill(sig); } catch {} } }
function cleanup() {
  for (const c of children) killGroup(c, 'SIGKILL');
  if (server && server.exitCode === null) { killGroup(server, 'SIGTERM'); const s = server; setTimeout(() => { if (s.exitCode === null) killGroup(s, 'SIGKILL'); }, 1500).unref(); }
}
process.on('exit', () => { for (const c of children) killGroup(c, 'SIGKILL'); if (server && server.exitCode === null) killGroup(server, 'SIGKILL'); });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { console.error(`[smoke] ${sig}: stopping`); cleanup(); process.exit(130); });

async function startServer(port) {
  const log = fs.openSync(path.join(OUT, 'vite.log'), 'a');
  server = spawn(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { cwd: ROOT, detached: true, stdio: ['ignore', log, log] });
  const host = `http://127.0.0.1:${port}`;
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    if (server.exitCode !== null) throw new Error(`vite exited (${server.exitCode}); see ${path.join(OUT, 'vite.log')}`);
    try { const r = await fetch(host + '/'); if (r.ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  // Warm the module graph once (first-request dependency optimisation) so no capture page is reloaded mid-boot.
  try { await fetch(host + '/src/main.js'); } catch {}
  return host;
}

// ------------------------------------------------------------------ one case
function runCase(c, host) {
  return new Promise((resolve) => {
    const out = path.join(OUT, c.name);
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    const args = ['tools/capture.mjs', '--host', host, '--url', c.url, '--scenario', c.scenario, '--out', out, '--timeout', '180000'];
    const t0 = Date.now();
    const log = fs.openSync(path.join(out, 'capture.log'), 'w');
    const child = spawn(process.execPath, args, { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, KCA_WIN_RESETS: '0', ...(c.env || {}) } });
    children.add(child);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; killGroup(child, 'SIGKILL'); }, CASE_TIMEOUT_S * 1000);
    child.on('exit', (code) => {
      clearTimeout(timer); children.delete(child);
      const seconds = (Date.now() - t0) / 1000;
      let rep = null;
      try { rep = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8')); } catch {}
      const pageErrors = rep ? rep.pageErrors : [];
      const gameErrors = rep && rep.info && rep.info.errors ? rep.info.errors : [];
      const consoleErrors = rep ? rep.consoleErrors.length : 0;
      const problems = [];
      if (timedOut) problems.push(`timed out after ${CASE_TIMEOUT_S} s`);
      else if (code !== 0) problems.push(`capture exit ${code}`);
      if (!rep && !timedOut) problems.push('no report.json');
      for (const e of pageErrors) problems.push('pageError: ' + String(e).split('\n')[0].slice(0, 300));
      for (const e of gameErrors) problems.push('game error: ' + String(e).slice(0, 300));
      const scenarioLog = fs.readFileSync(path.join(out, 'capture.log'), 'utf8').split('\n').filter((l) => l.startsWith('[scenario]'));
      resolve({ ...c, out, seconds, pass: problems.length === 0, problems, consoleErrors, scenarioLog, timedOut });
    });
  });
}

// ------------------------------------------------------------------ main
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
let results = [];
let exitCode = 1;
try {
  const port = await pickPort();
  const host = await startServer(port);
  console.log(`[smoke] vite on ${host} (pid ${server.pid}) · ${cases.length} cases · ${JOBS} parallel · out ${OUT}`);
  const queue = cases.slice();
  const worker = async () => {
    while (queue.length) {
      const c = queue.shift();
      console.log(`[smoke] start ${c.name}`);
      let r = await runCase(c, host);
      if (!r.pass && !r.timedOut && r.problems.some((p) => FLAKE.test(p))) {
        console.log(`[smoke] retry ${c.name} (infra flake: ${r.problems.find((p) => FLAKE.test(p)).slice(0, 160)})`);
        r = { ...(await runCase(c, host)), retried: r.problems[0] };
      }
      console.log(`[smoke] ${r.pass ? 'PASS' : 'FAIL'} ${c.name} (${r.seconds.toFixed(0)} s)${r.pass ? '' : ' — ' + r.problems[0]}`);
      results.push(r);
    }
  };
  await Promise.all(Array.from({ length: Math.min(JOBS, cases.length) }, worker));
  results = cases.map((c) => results.find((r) => r.name === c.name));
  exitCode = results.every((r) => r.pass) ? 0 : 1;
} catch (e) {
  console.error('[smoke] ERROR ' + (e.stack || e.message));
  exitCode = 1;
} finally {
  cleanup();
}

// ------------------------------------------------------------------ report
const pad = (s, n) => String(s).padEnd(n);
console.log('\nSMOKE RESULTS');
console.log(pad('case', 22) + pad('result', 8) + pad('time', 8) + pad('console', 9) + 'what / first problem');
for (const r of results) console.log(pad(r.name, 22) + pad((r.pass ? 'PASS' : 'FAIL') + (r.retried ? '*' : ''), 8) + pad(r.seconds.toFixed(0) + ' s', 8) + pad(r.consoleErrors, 9) + (r.pass ? r.what : r.problems[0]));
for (const r of results.filter((x) => !x.pass)) {
  console.log(`\n--- ${r.name} (${r.out})`);
  for (const p of r.problems.slice(0, 6)) console.log('  ' + p);
  for (const l of r.scenarioLog.slice(-6)) console.log('  ' + l);
}
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ seconds: (Date.now() - t0) / 1000, results: results.map(({ scenarioLog, ...r }) => r) }, null, 1));
if (results.some((r) => r.retried)) console.log('\n* = passed/failed on the retry after an infra flake (see summary.json "retried")');
console.log(`\nsmoke: ${results.filter((r) => r.pass).length}/${cases.length} passed in ${((Date.now() - t0) / 1000).toFixed(0)} s · ${OUT}`);
process.exit(exitCode);
