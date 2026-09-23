// QA r2 (foundation-engine) — bot=1 plays stage 1 unattended: hits land, foes die, screens advance, camera travels.
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&placeholder=1" --scenario progress/qa/qa_bot.mjs --sheet --out ...
import fs from 'node:fs';
import path from 'node:path';

export default async (api) => {
  const R = { checks: [], trail: [] };
  const ok = (name, pass, detail) => { R.checks.push({ name, pass: !!pass, detail }); api.log((pass ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
  const E = (fn, arg) => api.evalGame(fn, arg);
  const snap = () => E(() => { const k = window.__KCA, i = k.info(); return { t: Math.round(i.time), screen: i.stage.screen, wave: i.stage.wave, phase: i.stage.phase, enemies: i.enemies, camX: Math.round(k.game.camera.position.x * 10) / 10, heroes: i.heroes.map((h) => `${h.hero}:${Math.round(h.x * 10) / 10}:${h.hp}:${h.state}`) }; });
  const s0 = await snap();
  for (let i = 0; i < 16; i++) { await api.frames(1, 16, 'bot'); await api.advance(4000); R.trail.push(await snap()); }
  const ev = await E(() => { const k = window.__KCA; const all = k.events(); const c = (t, f) => all.filter((e) => e.type === t && (!f || f(e))).length; return { heroHits: c('hit', (e) => String(e.summary.attacker).startsWith('hero')), enemyHits: c('hit', (e) => String(e.summary.attacker).startsWith('enemy')), kos: c('ko'), go: c('go'), locks: c('screenLock'), clears: c('screenClear'), stageClear: c('stageClear'), moves: [...new Set(all.filter((e) => e.type === 'attackStart' && String(e.summary.actor).startsWith('hero')).map((e) => e.summary.moveId))] }; });
  const s1 = R.trail[R.trail.length - 1];
  const maxScreen = Math.max(...R.trail.map((s) => s.screen));
  ok('bot=1: heroes fight (hits + KOs), varied moves', ev.heroHits >= 15 && ev.kos >= 4 && ev.moves.length >= 3, ev);
  ok('bot=1: stage progresses (GO + next screen lock) and the camera travels', ev.go >= 1 && maxScreen >= 1 && s1.camX - s0.camX > 5, { s0, s1, maxScreen, go: ev.go, locks: ev.locks, clears: ev.clears, stageClear: ev.stageClear });
  const fin = await E(() => window.__KCA.info());
  ok('bot=1: no runtime errors', fin.errors.length === 0, fin.errors.slice(0, 5));
  fs.writeFileSync(path.join(api.outDir, 'bot.json'), JSON.stringify(R, null, 1));
  api.log(`SUMMARY ${R.checks.filter((c) => c.pass).length}/${R.checks.length} passed`);
};
