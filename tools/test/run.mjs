#!/usr/bin/env node
// npm test — the whole regression net, in order: production build (to a temp dir, deleted after) → unit tests
// (node:test, no browser) → in-browser smoke suite (own dev server). Every step runs even if an earlier one failed;
// exit code is non-zero if any step failed, and a PASS/FAIL table is printed at the end.
//   node tools/test/run.mjs [--no-smoke] [--no-build]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = new Set(process.argv.slice(2));

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opts });
    const fwd = (sig) => () => { try { child.kill(sig); } catch {} };
    const handlers = ['SIGINT', 'SIGTERM'].map((s) => [s, fwd(s)]);
    for (const [s, h] of handlers) process.on(s, h);
    child.on('exit', (code, sig) => { for (const [s, h] of handlers) process.off(s, h); resolve({ code: code ?? (sig ? 1 : 0), seconds: (Date.now() - t0) / 1000 }); });
  });
}

const steps = [];
if (!argv.has('--no-build')) steps.push({ name: 'build', fn: async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kca-test-build-'));
  try { return await run(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'warn']); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
} });
steps.push({ name: 'unit', fn: () => run('npm', ['run', '--silent', 'test:unit']) });
if (!argv.has('--no-smoke')) steps.push({ name: 'smoke', fn: () => run('npm', ['run', '--silent', 'test:smoke']) });

const results = [];
for (const s of steps) {
  console.log(`\n========== ${s.name} ==========`);
  const r = await s.fn();
  results.push({ name: s.name, ...r });
}
console.log('\n========== npm test ==========');
for (const r of results) console.log(`${r.name.padEnd(8)} ${r.code === 0 ? 'PASS' : 'FAIL'}  ${r.seconds.toFixed(0).padStart(4)} s${r.code === 0 ? '' : `  (exit ${r.code})`}`);
const failed = results.filter((r) => r.code !== 0);
console.log(failed.length ? `FAIL (${failed.map((r) => r.name).join(', ')})` : 'PASS');
process.exit(failed.length ? 1 : 0);
