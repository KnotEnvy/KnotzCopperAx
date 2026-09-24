// StageRunner: tear down whatever is running and start a stage with the session's players.
//   await startStage(game, { stage: '1', players: [{ player: 0, heroId: 'brann', bot: true, magic: 0 }], screen: 0 })
//   await spawnPlayerHero(game, { player: 1, heroId: 'gorrim' }, { dropIn: true })   mid-stage join
//   resetStage(game)   clear actors/effects/timers/env but keep services (showcases call this too)
import { createHero } from '../characters/spawnHero.js';
import { reportError } from '../core/log.js';

/** Clear actors, effects, timers and env (keeps services). */
export function resetStage(game) {
  if (game.bots) game.bots.dispose();
  game.world.clear();
  if (game.vfx) game.vfx.clear();
  if (game.ai) game.ai.reset();
  game.clearTimers();
  if (game.ui) { game.ui.clearStage(); game.ui.hideAll(); if (game.ui.hud) game.ui.hud.show(false); }
  if (game.levels) game.levels.dispose();
  if (game.cameraRig) { game.cameraRig.clearDrama(); game.cameraRig.clearLock(); game.cameraRig.manual = false; game.cameraRig.trauma = 0; game.cameraRig.follow([]); }
  game.removeSystem('showcase');
  game.input.releaseAll();
  game.timeScale = 1;
  game.freeze = 0;
}

/** Create a player's hero at the stage start (or next to the camera focus for a drop-in) and wire session/bot/camera. */
export async function spawnPlayerHero(game, p, { x = null, z = null, dropIn = false } = {}) {
  let hx = x, hz = z;
  if (dropIn && game.cameraRig) { hx = game.cameraRig.focus.x - 2; hz = 0; }
  const hero = await createHero(game, p.heroId, { x: hx ?? 0, z: hz ?? 0, playerIndex: p.player, facing: 1 });
  if (p.magic) hero.addPots(p.magic);
  if (dropIn) { hero.pos.y = 5; hero.grounded = false; hero.fsm.go('fall'); hero.invuln = 90; hero.blink = 90; }
  game.world.add(hero);
  if (game.session) {
    const sp = game.session.players[p.player];
    if (!sp.active) game.session.join(p.player, p.heroId, { bot: p.bot });
    sp.actor = hero;
  }
  if (p.bot && game.bots) game.bots.attach(hero, { skill: p.skill ?? 0.85 });
  if (game.cameraRig) game.cameraRig.follow(game.world.query({ kind: 'hero', alive: false }));
  return hero;
}

/** Title-card wording (UI copy) for stage names that read better with an article. */
const CARD_NAMES = { 'Ashen Wilds': 'The Ashen Wilds' };

export async function startStage(game, { stage = '1', players = [], screen = 0, script = true, card = true } = {}) {
  resetStage(game);
  const mod = await game.levels.load(stage, { script });
  const start = mod.playerStart || { x: 2, z: 0 };
  const screens = mod.screens || [];
  const sx = screens[screen] ? screens[screen].x[0] + (start.x - (screens[0] ? screens[0].x[0] : 0)) : start.x;
  const heroes = [];
  for (const p of players) {
    try { heroes.push(await spawnPlayerHero(game, p, { x: sx + p.player * 1.2, z: (start.z || 0) + (p.player ? 1.0 : 0) })); } catch (e) { reportError('stage.hero', e); }
  }
  game.cameraRig.follow(heroes);
  if (screens[screen]) game.cameraRig.setLock(screens[screen].x[0], screens[screen].x[1]);
  game.cameraRig.snap();
  if (game.ui) {
    game.ui.hud.show(true);
    if (card && mod.name) game.ui.card(mod.subtitle || '', CARD_NAMES[mod.name] || mod.name, 3.2);
  }
  game.levels.start(screen);
  return { stage: mod, heroes };
}
