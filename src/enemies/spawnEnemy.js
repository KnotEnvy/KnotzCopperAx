// Enemy factory. Resolves a type from the registry (src/enemies/types/<id>.js), builds its model (GLB or
// placeholder), attaches its behaviour (src/ai/behaviours/<id>.js) and adds it to the world.
//
//   const e = await spawnEnemy(game, 'marauder', { x, z, facing, tier: 'rust', enterFrom: { x, z } });
//
// Type module contract (default export):
//   { id, name, hp, speed, height, radius, weight, asset?, proportions?, palette?, style?, weapon?,
//     behaviour: 'grunt' | null, ai: {...behaviour params}, moves: { id: MoveDef }, score: { hit, ko },
//     tiers?: { rust: { hp, palette, speed, ai } }, create?(game, opts, ctx) → Actor (fully custom types),
//     preload?(game) }
import { registries } from '../core/registries.js';
import { Enemy } from './Enemy.js';
import { reportError } from '../core/log.js';

export async function preloadEnemy(game, id) {
  const def = await registries.enemies.load(id);
  if (!def) return null;
  if (def.preload) await def.preload(game);
  if (def.behaviour) await registries.behaviours.load(def.behaviour);
  return def;
}

export async function spawnEnemy(game, id, opts = {}) {
  const base = await registries.enemies.load(id);
  if (!base) return null;
  const tier = opts.tier && base.tiers ? base.tiers[opts.tier] : null;
  const def = tier ? { ...base, ...tier, palette: { ...(base.palette || {}), ...(tier.palette || {}) }, ai: { ...(base.ai || {}), ...(tier.ai || {}) } } : base;
  let actor = null;
  try {
    if (def.create) actor = await def.create(game, opts, { Enemy, def });
    else {
      const model = await game.assets.character({ ...def, asset: def.asset || `enemy_${def.id}` });
      actor = new Enemy(game, def, model, opts);
    }
  } catch (e) { reportError(`enemy:${id}.create`, e); return null; }
  if (!actor) return null;
  // Co-op scaling: +60% HP per extra hero for spawns without an explicit hp (stage waves), so a 2-player crowd
  // lives long enough to push back. def.coopHp overrides the factor (0 = none, bosses set their own).
  const heroes = game.world.query({ kind: 'hero' }).length;
  const coop = def.coopHp ?? (actor.kind === 'boss' ? 0 : 0.6);
  if (opts.hp === undefined && heroes > 1 && coop > 0) { actor.maxHp = Math.round(actor.maxHp * (1 + coop * (heroes - 1))); actor.hp = actor.maxHp; }
  if (def.behaviour && !actor.brain) {
    const beh = await registries.behaviours.load(def.behaviour);
    if (beh) { try { actor.brain = beh.create(actor, game, def.ai || {}); } catch (e) { reportError(`behaviour:${def.behaviour}`, e); } }
  }
  if (opts.add !== false) game.world.add(actor);
  return actor;
}
