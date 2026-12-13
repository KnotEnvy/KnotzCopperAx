// npm test smoke (tools/test/smoke.mjs): the arcade path a player takes, entered from a cold title boot.
//   node tools/capture.mjs --url "/?mode=title" --scenario tools/scenarios/test_flow.mjs --out <dir> --timeout 240000
// title (PRESS START → menu) → ARCADE → select (1P Brann) → map → stage 1 starts (hero + title card) → START pauses
// (sim frozen) → START resumes AND STAYS RESUMED (catch-up r35: the resume press used to re-pause on the first live
// tick) → forced stage clear → tally → Thieves' Night camp starts. Throws on the first failed check (capture exit 3);
// writes test_flow.json with every check.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [] };
  const save = () => fs.writeFileSync(path.join(api.outDir, 'test_flow.json'), JSON.stringify(R, null, 1));
  const ok = (name, pass, detail) => {
    R.checks.push({ name, pass: !!pass, detail }); save();
    api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? '').slice(0, 300));
    if (!pass) throw new Error('test_flow: ' + name);
  };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const flow = () => E(() => window.__KCA.game.flow.state);
  const paused = () => E(() => !!window.__KCA.game.flow.paused);
  const tick = () => E(() => window.__KCA.game.tick);
  const has = (sel) => E((s) => !!document.querySelector(s), sel);
  const press = async (p, a, wait = 250) => { await api.press(p, a, 60); await api.advance(wait); };
  const until = async (fn, ms = 20000, step = 250) => { for (let t = 0; t < ms; t += step) { if (await fn()) return true; await api.advance(step); } return false; };
  const stageId = () => E(() => { const s = window.__KCA.info().stage; return s && s.id; });

  await api.advance(800);
  ok('boot: title screen', (await flow()) === 'title' && (await has('.kca-screen-title')), await flow());
  await api.shot('01_title');
  await press(1, 'start', 600);
  ok('PRESS START opens the mode menu', await until(() => E(() => { const m = document.querySelector('.kca-mi.sel'); return !!m && m.dataset.id === 'arcade'; }), 3000, 100));
  await press(1, 'light', 400);
  ok('ARCADE → character select', await until(async () => (await flow()) === 'select' && (await has('.kca-screen-select .kca-hcard'))), await flow());
  await until(() => E(() => !!window.__KCA.game.renderer.scene.getObjectByName('selectSet')), 20000);
  await api.advance(1200);
  await api.shot('02_select');
  await press(1, 'light', 400); // P1 readies the hero under the cursor
  ok('select → map interlude', await until(async () => (await flow()) === 'map', 12000), await flow());
  await api.advance(1500);
  await press(1, 'light', 200); await press(1, 'light', 200);
  ok('map → stage 1 with a P1 hero', await until(async () => (await flow()) === 'stage' && (await E(() => window.__KCA.info().heroes.length >= 1)), 40000), await flow());
  ok('stage 1 is stage "1"', /1$/.test(String(await stageId())), await stageId());
  await api.advance(2500);
  await api.shot('03_stage1');

  // Pause / resume with START.
  await press(1, 'start', 400);
  ok('START pauses (pause screen up)', (await paused()) && (await has('.kca-screen-pause')), { paused: await paused() });
  const t0 = await tick(); await api.advance(600); const t1 = await tick();
  ok('pause freezes the sim', t1 === t0, { t0, t1 });
  await api.shot('04_pause');
  await press(1, 'start', 300);
  ok('START resumes', !(await paused()) && !(await has('.kca-screen-pause')), { paused: await paused() });
  let stayed = true; const t2 = await tick();
  for (let i = 0; i < 8; i++) { await api.advance(250); if ((await paused()) || (await has('.kca-screen-pause'))) { stayed = false; break; } }
  const t3 = await tick();
  ok('resume STAYS resumed for 2 s and the sim runs', stayed && t3 > t2 + 60, { stayed, t2, t3 });

  // Forced clear → tally → camp.
  await E(() => { window.__KCA.debug.kill('enemies'); window.__KCA.game.bus.emit('stageClear', { stageId: 'stage1' }); });
  ok('stage clear → tally', await until(async () => (await flow()) === 'tally', 8000), await flow());
  await api.advance(3600);
  await press(1, 'light', 300); await press(1, 'light', 300);
  ok('tally → bonus camp starts', await until(async () => (await flow()) === 'stage' && (await stageId()) === 'bonus', 30000), await stageId());
  await api.advance(2000);
  ok('bonus camp has the P1 hero', await E(() => window.__KCA.info().heroes.some((h) => h.player === 1)));
  await api.shot('05_camp');
  const info = await E(() => window.__KCA.info());
  ok('no runtime errors', !info.errors.length, info.errors.slice(0, 3));
};
