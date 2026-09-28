// perf-1650: verifies the in-game benchmark (/?mode=bench) end to end — run with --realtime:
//   node tools/capture.mjs --realtime --url "/?mode=bench&stages=1&secs=5" --scenario tools/scenarios/perf_bench.mjs --out ...
// Waits for the run to finish (window.__BENCH.running === false), logs the results and shoots the results card.
export default async function (api) {
  const { page, log, shot } = api;
  const t0 = Date.now();
  while (Date.now() - t0 < 420000) {
    const s = await page.evaluate(() => (window.__BENCH ? { running: window.__BENCH.running, n: window.__BENCH.results.length, err: window.__BENCH.error || null } : null));
    if (s && !s.running) break;
    await page.waitForTimeout(2000);
  }
  const B = await page.evaluate(() => window.__BENCH && { results: window.__BENCH.results, error: window.__BENCH.error || null, card: !!document.querySelector('.kca-bench') });
  log('bench: ' + JSON.stringify(B));
  await page.waitForTimeout(800);
  await shot('bench_card');
}
