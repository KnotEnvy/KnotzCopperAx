// QA r1 (foundation-engine): run capture.mjs over a URL list sequentially and summarize errors + info.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const OUT = process.argv[4] || 'progress/shots/foundation-engine/qa-r1';
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const summary = [];
for (const [name, url, extra = []] of list) {
  const t0 = Date.now();
  const r = spawnSync('node', ['tools/capture.mjs', '--url', url, '--out', `${OUT}/${name}`, '--warm', '1500', ...extra], { encoding: 'utf8', timeout: 240000 });
  let j = null;
  try { const s = r.stdout; const li = s.lastIndexOf('\n{\n'); j = JSON.parse(s.slice(li >= 0 ? li + 1 : s.indexOf('{'))); } catch (e) { j = { parseError: String(e), stdout: (r.stdout || '').slice(-1500), stderr: (r.stderr || '').slice(-800) }; }
  const i = j.info || {};
  const row = { name, url, code: r.status, ok: j.ok, secs: ((Date.now() - t0) / 1000).toFixed(1), pageErrors: j.pageErrors, consoleErrors: j.consoleErrors,
    infoErrors: i.errors, fps: i.fps, drawCalls: i.drawCalls, triangles: i.triangles, actors: i.actors, enemies: i.enemies, mode: i.mode, flow: i.flow,
    heroes: (i.heroes || []).map((h) => `${h.hero}@${h.x},${h.z},${h.y} ${h.state} hp${h.hp}/${h.maxHp}`), stage: i.stage, parseError: j.parseError, stdout: j.stdout };
  summary.push(row);
  console.log(JSON.stringify({ name, code: r.status, pe: (j.pageErrors || []).length, ce: (j.consoleErrors || []).length, ie: (i.errors || []).length, dc: i.drawCalls, tri: i.triangles, fps: i.fps }));
  fs.writeFileSync(process.argv[3], JSON.stringify(summary, null, 2));
}
