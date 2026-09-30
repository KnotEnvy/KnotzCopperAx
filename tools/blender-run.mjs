#!/usr/bin/env node
// The ONLY sanctioned way to run Blender for KnotzCopperAx. It enforces ONE Blender process machine-wide:
// more than one crashes this laptop (GTX 1650 Ti / i5-10300H). Callers queue on progress/locks/blender-0.lock.
//
//   node tools/blender-run.mjs [--log <file>] [--what "<short label>"] [--owner <agent/item id>] -- <blender args…>
//   e.g. node tools/blender-run.mjs --log blender/out/gorrim_rel.log --what "gorrim release" --owner hero-gorrim -- -b --factory-startup -P blender/build_hero_gorrim.py -- --release
//   node tools/blender-run.mjs --status        (who holds the lock / is any blender.exe running)
//
// The wrapper also waits if ANY blender.exe is running (even one started by hand or by another tool that bypassed
// the lock). Its exit code is Blender's exit code. To run it in the background, launch THIS wrapper in the background.
// Never call blender.exe directly.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { acquire, status, LOCK_DIR } from './lib/locks.mjs';

const BLENDER = process.env.BLENDER_EXE || 'C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe';
const argv = process.argv.slice(2);
const sep = argv.indexOf('--');
const own = sep >= 0 ? argv.slice(0, sep) : argv;
const blenderArgs = sep >= 0 ? argv.slice(sep + 1) : [];
const opt = {};
for (let i = 0; i < own.length; i++) {
  if (!own[i].startsWith('--')) continue;
  const k = own[i].slice(2); const v = own[i + 1] && !own[i + 1].startsWith('--') ? own[++i] : true;
  opt[k] = v;
}

function runningBlenders() {
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq blender.exe', '/FO', 'CSV', '/NH'], { encoding: 'utf8', windowsHide: true });
    return out.split(/\r?\n/).filter((l) => /blender\.exe/i.test(l)).map((l) => Number(l.split('","')[1]));
  } catch { return []; }
}

if (opt.status) {
  console.log(JSON.stringify({ lock: status('blender', 1), runningBlenderPids: runningBlenders() }, null, 2));
  process.exit(0);
}
if (!blenderArgs.length) { console.error('usage: node tools/blender-run.mjs [--log f] [--what label] [--owner id] -- <blender args>'); process.exit(2); }

const release = await acquire('blender', {
  slots: 1,
  info: { owner: opt.owner || process.env.KCA_OWNER || '', what: opt.what || blenderArgs.join(' ').slice(0, 120) },
  pollMs: 5000,
  // Also wait while an unmanaged blender.exe is alive (bypassers, or a build from a crashed wrapper).
  extraBusy: async () => runningBlenders().length > 0,
});

let out = 'inherit';
let logStream = null;
if (opt.log) {
  fs.mkdirSync(path.dirname(path.resolve(opt.log)), { recursive: true });
  logStream = fs.createWriteStream(opt.log, { flags: 'a' });
  out = 'pipe';
}
console.error(`[blender-run] lock acquired → ${BLENDER} ${blenderArgs.join(' ')}`);
const child = spawn(BLENDER, blenderArgs, { stdio: ['ignore', out, out], windowsHide: true });
// perf-1650 r4: Blender uses every core (34 threads) for minutes; at normal priority it starves the game's renderer / GPU threads of
// every headless browser on the shared 8-thread laptop (multi-second rAF gaps in the real-time benchmark). Builds only slow down
// while the CPU is contended, they never stop.
try { (await import('node:os')).setPriority(child.pid, (await import('node:os')).constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* best effort */ }
fs.writeFileSync(path.join(LOCK_DIR, 'blender-0.child'), String(child.pid));
if (logStream) { child.stdout.pipe(logStream); child.stderr.pipe(logStream); }
const kill = () => { try { child.kill(); } catch {} };
process.on('SIGINT', kill); process.on('SIGTERM', kill);
child.on('exit', (code, sig) => {
  release();
  try { fs.unlinkSync(path.join(LOCK_DIR, 'blender-0.child')); } catch {}
  console.error(`[blender-run] blender exited code=${code} sig=${sig || ''}`);
  if (logStream) logStream.end(() => process.exit(code ?? 1)); else process.exit(code ?? 1);
});
