// Machine-wide resource locks shared by every agent and session working on KnotzCopperAx.
// Lock files live in progress/locks/, which Vite ignores, so they never trigger reloads.
// A lock records the holder's PID. If that PID is dead, the lock is stale and is taken over.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const LOCK_DIR = path.join(root, 'progress', 'locks');
fs.mkdirSync(LOCK_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function pidAlive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

function readLock(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function tryCreate(file, info) {
  try {
    const fd = fs.openSync(file, 'wx');
    fs.writeSync(fd, JSON.stringify(info));
    fs.closeSync(fd);
    return true;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    const cur = readLock(file);
    if (!cur || !pidAlive(cur.pid)) { // stale → remove and let the caller retry
      try { fs.unlinkSync(file); } catch {}
    }
    return false;
  }
}

/**
 * Acquire one of `slots` interchangeable slots named `${name}-<i>.lock` (slots=1 → an exclusive lock).
 * Resolves to a release() function. Waits (polling) until a slot frees up; logs while waiting.
 */
export async function acquire(name, { slots = 1, info = {}, pollMs = 3000, waitMaxMs = 6 * 3600e3, quiet = false, extraBusy = null } = {}) {
  const t0 = Date.now();
  let lastLog = 0;
  for (;;) {
    const busyElsewhere = extraBusy ? await extraBusy() : false;
    if (!busyElsewhere) {
      for (let i = 0; i < slots; i++) {
        const file = path.join(LOCK_DIR, `${name}-${i}.lock`);
        const data = { pid: process.pid, started: new Date().toISOString(), cwd: process.cwd(), ...info };
        if (tryCreate(file, data)) {
          let released = false;
          const release = () => {
            if (released) return; released = true;
            const cur = readLock(file);
            if (cur && cur.pid === process.pid) { try { fs.unlinkSync(file); } catch {} }
          };
          process.once('exit', release);
          for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.once(sig, () => { release(); process.exit(130); });
          return release;
        }
      }
    }
    if (Date.now() - t0 > waitMaxMs) throw new Error(`timed out waiting for lock "${name}"`);
    if (!quiet && Date.now() - lastLog > 30000) {
      lastLog = Date.now();
      const holders = [];
      for (let i = 0; i < slots; i++) { const h = readLock(path.join(LOCK_DIR, `${name}-${i}.lock`)); if (h) holders.push(`${h.pid}${h.owner ? ' ' + h.owner : ''}${h.what ? ' (' + h.what + ')' : ''}`); }
      console.error(`[locks] waiting for "${name}" (${slots} slot${slots > 1 ? 's' : ''}; held by ${holders.join(', ') || (busyElsewhere ? 'an unmanaged process' : '?')}) — ${Math.round((Date.now() - t0) / 1000)} s`);
    }
    await sleep(pollMs);
  }
}

/** Describe current holders of a lock family (for --status). */
export function status(name, slots = 1) {
  const out = [];
  for (let i = 0; i < slots; i++) {
    const file = path.join(LOCK_DIR, `${name}-${i}.lock`);
    const h = readLock(file);
    if (h) out.push({ slot: i, ...h, alive: pidAlive(h.pid) });
  }
  return out;
}
