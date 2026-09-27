// Chrome trace around the stage reveal (perf-1650): what stalls the first frames after the prewarm curtain lifts?
// Prints the longest trace events (> 60 ms) by thread with their names, from 1 s before the curtain lifts to 4 s after.
import fs from 'node:fs';
import path from 'node:path';
export default async (api) => {
  const E = (fn, a) => api.evalGame(fn, a);
  const N = Number(process.env.WP_STAGE || 1);
  const cdp = await api.page.context().newCDPSession(api.page);
  const events = [];
  cdp.on('Tracing.dataCollected', (d) => { for (const e of d.value) events.push(e); });
  const done = new Promise((r) => cdp.on('Tracing.tracingComplete', r));
  await E((n) => {
    const g = window.__KCA.game, f = g.flow;
    g.session.reset(); g.session.join(0, 'brann', { bot: true }); g.session.autoContinue = true;
    f.mode = 'arcade'; f.seqIndex = ['1', 'bonus', '2', 'bonus', '3', 'bonus', '4', 'bonus', '5'].indexOf(String(n));
    window.__RT = { done: 0 }; g.bus.on('prewarm:done', () => { window.__RT.done = performance.now(); console.timeStamp('KCA_PREWARM_DONE'); });
    f.go('map', { from: n - 1, to: n, then: { stage: String(n), players: [{ player: 0, heroId: 'brann', bot: true, magic: 3 }] } });
  }, N);
  // start tracing once the prewarm is compiling (curtain up): poll for the curtain
  for (let t = 0; t < 240000; t += 200) { if (await E(() => { const c = document.getElementById('kca-warm-curtain'); return !!(c && c.style.opacity !== '0'); })) break; await api.page.waitForTimeout(200); }
  await cdp.send('Tracing.start', { categories: 'blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline,gpu,viz,cc,toplevel,v8,blink,disabled-by-default-devtools.timeline.frame', transferMode: 'ReportEvents' });
  for (let t = 0; t < 240000; t += 200) { if (await E(() => window.__RT.done > 0)) break; await api.page.waitForTimeout(200); }
  await api.page.waitForTimeout(4000);
  await cdp.send('Tracing.end');
  await done;
  const threads = {};
  for (const e of events) if (e.ph === 'M' && e.name === 'thread_name') threads[e.pid + ':' + e.tid] = e.args.name;
  const long = events.filter((e) => e.ph === 'X' && e.dur > 60000).map((e) => ({ th: threads[e.pid + ':' + e.tid] || e.tid, name: e.name, ms: Math.round(e.dur / 1000), ts: e.ts, args: JSON.stringify(e.args || {}).slice(0, 120) }));
  let t0 = Infinity; for (const e of events) if (e.ts && e.ts < t0) t0 = e.ts;
  long.sort((a, b) => b.ms - a.ms);
  const mk = events.find((e) => e.name === 'TimeStamp' && e.args && e.args.data && e.args.data.message === 'KCA_PREWARM_DONE');
  api.log('PREWARM_DONE @' + (mk ? Math.round((mk.ts - t0) / 1000) : '?'));
  const md = mk ? mk.ts : 0; const out = long.filter((e) => e.ts > md - 200000).sort((a, b) => a.ts - b.ts).slice(0, 60).map((e) => `${e.ms}ms @${Math.round((e.ts - t0) / 1000)} [${e.th}] ${e.name} ${e.args}`);
  api.log(out.join('\n'));
  fs.writeFileSync(path.join(api.outDir, 'revealtrace.txt'), out.join('\n'));
};
