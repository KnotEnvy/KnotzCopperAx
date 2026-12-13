// npm test smoke (tools/test/smoke.mjs): the stage-1 boss arrives (bossIntro) and the fight starts without errors.
//   node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&bot=1&screen=2" --scenario tools/scenarios/test_boss.mjs --out <dir>
// Reuses tools/scenarios/boss_stage.mjs (god-mode hero, clears the boss screen's regular waves until bossIntro, throws
// if none within 90 s), shooting only 0.5 s after the intro; then checks the boss is on the field 1.5 s later (a boss
// actor, or for group bosses such as the stage-1 Brute Brothers, live enemies) and no runtime errors.
import bossStage from './boss_stage.mjs';

export default async (api) => {
  process.env.BOSS_AFTER = process.env.BOSS_AFTER || '0.5';
  await bossStage(api);
  await api.advance(1500);
  const r = await api.evalGame(() => {
    const K = window.__KCA, g = K.game;
    return { intro: K.events('bossIntro').length, bosses: g.world.actors.filter((a) => (a.kind === 'boss' || a.isBoss) && a.alive).length, enemies: K.info().enemies, errors: K.info().errors };
  });
  api.log('boss check ' + JSON.stringify(r).slice(0, 400));
  if (!r.intro) throw new Error('test_boss: no bossIntro event');
  if (!r.bosses && !r.enemies) throw new Error('test_boss: no boss / enemies on the field 1.5 s after the intro');
  if (r.errors.length) throw new Error('test_boss: runtime errors ' + JSON.stringify(r.errors.slice(0, 3)));
};
