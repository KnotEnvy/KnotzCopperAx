// UI/flow regression (ui-flow agent): drives the REAL flow with scripted input and reads the DOM.
//   node tools/capture.mjs --url "/?mode=title" --scenario tools/scenarios/ui-flow.mjs --out progress/shots/ui-flow/rN/flow --timeout 180000
// title (PRESS START → menu) → ARCADE → select (P2 joins, duplicate blocked, both READY) → map → stage 1 (card, HUD,
// portraits) → pause/resume → forced stage clear → tally → bonus → GAME OVER → ranking → initials → high scores → title.
// Writes ui-flow.json with PASS/FAIL checks.
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? '').slice(0, 300)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const flow = () => E(() => window.__KCA.game.flow.state);
  const has = (sel) => E((s) => !!document.querySelector(s), sel);
  const press = async (p, a, wait = 250) => { await api.press(p, a, 60); await api.advance(wait); };
  const walk = async (ms, step = 100) => { for (let t = 0; t < ms; t += step) await api.advance(step); }; // many rendered frames (UI animations run on frame dt)
  const until = async (fn, ms = 20000, step = 250) => { for (let t = 0; t < ms; t += step) { if (await fn()) return true; await api.advance(step); } return false; };

  await api.advance(800);
  ok('title screen shown', (await flow()) === 'title' && (await has('.kca-screen-title .kca-logo')), await flow());
  await api.shot('01_title');
  await press(1, 'start', 600);
  ok('PRESS START opens the mode menu', await E(() => !document.querySelector('.kca-menuwrap.hidden') && document.querySelector('.kca-mi.sel').dataset.id === 'arcade'));
  await press(1, 'down'); await press(1, 'down');
  const sel2 = await E(() => document.querySelector('.kca-mi.sel').dataset.id);
  await press(1, 'up'); await press(1, 'up');
  ok('menu navigates (down ×2 = options)', sel2 === 'options', sel2);
  await api.shot('02_menu');
  await press(1, 'light', 400);
  ok('ARCADE → character select', await until(async () => (await flow()) === 'select' && (await has('.kca-screen-select .kca-hcard'))), await flow());
  await until(() => E(() => !!window.__KCA.game.renderer.scene.getObjectByName('selectSet')), 20000);
  await api.advance(1200);
  await api.shot('03_select');
  await press(2, 'start', 300);
  ok('2P drops in on select', await E(() => document.querySelectorAll('.kca-flag.f2.on').length === 1));
  await press(1, 'light', 300);                        // P1 readies Brann
  await press(2, 'left'); await press(2, 'left');      // P2 cursor onto Brann
  await press(2, 'light', 300);
  ok('duplicate pick blocked (TAKEN)', await E(() => document.querySelectorAll('.kca-stamp.s2.on').length === 0 && !!document.querySelector('.kca-toast')));
  await press(2, 'right'); await press(2, 'light', 300); // P2 readies Seraphine
  await api.advance(300); await api.shot('04_select_ready');
  ok('both READY', await E(() => document.querySelectorAll('.kca-stamp.on').length === 2));
  ok('select → map interlude', await until(async () => (await flow()) === 'map', 8000), await flow());
  await walk(3200); await api.shot('05_map');
  await press(1, 'light', 200); await press(1, 'light', 200);
  ok('map → stage 1', await until(async () => (await flow()) === 'stage' && (await E(() => window.__KCA.info().heroes.length === 2)), 30000), await flow());
  await api.advance(600);
  const card = await E(() => { const c = document.querySelector('.kca-card'); return c && { t: c.dataset.title, s: c.dataset.sub }; });
  ok('stage title card', card && /STAGE 1/.test(card.t) && /Ashen Wilds/i.test(card.s), card);
  await api.shot('06_stage_card');
  const pl1 = await E(() => { const p = document.querySelector('.kca-stageplate'); return p && { on: p.classList.contains('on'), key: p.parentNode && window.__KCA && document.querySelector('.kca-stageplate .sn').textContent, num: (window.__KCA.game || {}).ui ? window.__KCA.game.ui.hud.stageKey : null }; });
  ok('HUD arcade stage plate = 1', pl1 && pl1.on && /^1\|/.test(String(pl1.num)), pl1);
  const ai = await E(() => { const g = window.__KCA.game; return g.ai && g.ai.tokens && { max: g.ai.tokens.maxPerTarget, hold: g.ai.tokens.holdTicks, d: g.ai.difficulty }; });
  ok('difficulty drives AI attack tokens', ai && ai.max === ({ easy: 1, normal: 2, hard: 3 })[ai.d], ai);
  await api.advance(3000);
  const hud = await E(() => ({ names: [...document.querySelectorAll('.kca-pp:not(.empty) .kca-name svg')].map((s) => s.getAttribute('aria-label')), blocks: document.querySelectorAll('.kca-pp.p1 .kca-block').length, portraits: document.querySelectorAll('.kca-medal .face img').length }));
  ok('HUD shows both heroes with 3 life blocks', hud.names.length === 2 && hud.blocks === 3, hud);
  ok('HUD live portraits rendered', hud.portraits >= 1, hud.portraits);
  await api.shot('07_hud');
  await press(1, 'start', 400);
  const t0 = await E(() => window.__KCA.game.tick);
  await api.advance(500);
  const t1 = await E(() => window.__KCA.game.tick);
  ok('pause freezes the sim', (await has('.kca-screen-pause')) && t1 === t0, { t0, t1 });
  await api.shot('08_pause');
  await press(1, 'down', 200); await press(1, 'up', 200); await press(1, 'light', 300);
  await api.advance(300);
  const t2 = await E(() => window.__KCA.game.tick);
  ok('resume', !(await has('.kca-screen-pause')) && t2 > t1, { t2 });
  // Force a stage clear → tally.
  await E(() => { window.__KCA.debug.kill('enemies'); window.__KCA.game.bus.emit('stageClear', { stageId: 'stage1' }); });
  ok('stage clear → tally', await until(async () => (await flow()) === 'tally' && (await has('.kca-screen-tally')), 8000), await flow());
  await walk(3600); await api.shot('09_tally');
  const rate = await E(() => [...document.querySelectorAll('.kca-rate svg')].map((s) => s.getAttribute('aria-label')));
  ok('tally shows a rating per player', rate.length === 2, rate);
  await press(1, 'light', 300); await press(1, 'light', 300);
  ok('tally → Thieves’ Night camp', await until(async () => (await flow()) === 'stage' && (await E(() => window.__KCA.info().stage.id)) === 'bonus', 20000), await E(() => window.__KCA.info().stage));
  // Camp auto-clears → map (1→2) → stage 2.
  ok('camp → map interlude (1→2)', await until(async () => (await flow()) === 'map', 90000, 500), await flow());
  await walk(3200); await api.shot('09b_map2');
  await press(1, 'light', 200); await press(1, 'light', 200);
  ok('map → stage 2', await until(async () => (await flow()) === 'stage' && /2$/.test(String(await E(() => window.__KCA.info().stage.id))), 30000), await E(() => window.__KCA.info().stage.id));
  const pl3 = await E(() => { const p = document.querySelector('.kca-stageplate'); return p && { on: p.classList.contains('on'), key: p.parentNode && window.__KCA && document.querySelector('.kca-stageplate .sn').textContent, num: (window.__KCA.game || {}).ui ? window.__KCA.game.ui.hud.stageKey : null }; });
  ok('HUD arcade stage plate = 3 (stage 2 after camp)', pl3 && /^3\|/.test(String(pl3.num)), pl3);
  await api.advance(1500);
  // GAME OVER.
  await E(() => { const k = window.__KCA, s = k.game.session; for (const p of s.players) { p.lives = 1; p.continues = 0; } k.debug.kill('p1'); k.debug.kill('p2'); });
  ok('GAME OVER card', await until(() => E(() => { const c = document.querySelector('.kca-card.big'); return !!c && c.dataset.sub === 'GAME OVER'; }), 6000));
  await api.advance(600); await api.shot('10_gameover');
  ok('→ ranking (YOUR STRENGTH / CLASS)', await until(async () => (await flow()) === 'ranking', 12000), await flow());
  await walk(2200); await api.shot('11_ranking');
  const cls = await E(() => { const r = document.querySelector('.kca-ladder tr.me'); return r && r.dataset.c; });
  ok('ranking highlights a class', !!cls, cls);
  await press(1, 'light', 1000);                       // 2P run: one ledger page per player
  if ((await flow()) === 'ranking') { await walk(1000); await press(1, 'light', 400); }
  ok('ranking → high-score entry (or table)', await until(async () => (await flow()) === 'highscore', 12000), await flow());
  const entry = await has('.kca-entry');
  for (let k = 0; k < 2 && (await has('.kca-entry')); k++) {
    const who = await E(() => Number((document.querySelector('.kca-entry .who b') || {}).textContent?.[0] || 1));
    await press(who, 'down'); await press(who, 'down'); await press(who, 'light');
    await press(who, 'down'); await press(who, 'light'); if (!k) await api.shot('12_initials'); await press(who, 'start', 400);
  }
  await api.advance(600); await api.shot('13_scores');
  ok('high-score table shown', await has('.kca-hs table'), { entry });
  const scores = await E(() => { try { return JSON.parse(localStorage.getItem('kca.highscores.v1') || 'null'); } catch { return 'blocked'; } });
  R.scores = scores;
  const info = await E(() => window.__KCA.info());
  R.errors = info.errors;
  ok('no runtime errors', !info.errors.length, info.errors.slice(0, 3));
  fs.writeFileSync(path.join(api.outDir, 'ui-flow.json'), JSON.stringify(R, null, 1));
};
