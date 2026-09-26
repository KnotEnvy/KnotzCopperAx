// Shared brain kit (private helper: '_' files are not registered as behaviours).
//   meleeBrain(e, game, P, hooks) → brain  — the common crowd-fighter loop used by grunt / skeleton / knight / viper /
//   ogre: director target + slot, token-gated approach, surround/flank circling, feints, retreat-when-hurt, wake-up
//   swings, whiff punishes, rider jump-slashes. Per-type flavour comes from hooks:
//     hooks.choose(c) → moveId | null      pick the melee move once in range with a token (c = context below)
//     hooks.special(c) → bool              act outside the normal loop (dash, leap, backflip, counter); true = acted
//     hooks.canAttack(c) → bool            veto taking a token (Brute Brothers alternate)
//     hooks.guard(ev) / preHit / onHit / react / onAttackTick   passed through onto the brain (see Enemy.js)
//   context c = { t, dx, dz, adx, adz, aggr, behind, punish, rng, game, e, P, tick, mounted, heroBusy }
//   P (enemy def.ai): spacing, attackRange, reaction, aggression, cooldown [min,max], depthTol, rush, feint, taunt,
//     retreatHp, retreatChance, retreatTicks, wakeSwing
export const defaults = {
  spacing: 2.2, attackRange: 1.25, reaction: 12, aggression: 0.6, cooldown: [34, 80], depthTol: 0.36, rush: 1.15,
  feint: 0.12, taunt: 0.05, retreatHp: 0.34, retreatChance: 0.55, retreatTicks: 100, wakeSwing: 1,
};

/** Can an enemy grab/affect this hero right now? */
export function grabbable(v) {
  return !!(v && v.kind === 'hero' && v.alive && !v.removed && v.grounded && !v.mountedOn && v.invuln <= 0 && v.fsm
    && !v.fsm.is('dead', 'down', 'getup', 'grabbed', 'thrown', 'dodge', 'magic', 'magicSelect', 'knockdown', 'clinch', 'throw'));
}

/** Is the hero recovering from a move that missed (punish window)? */
export function heroOpen(t) {
  const ta = t && t.attack;
  return !!(ta && !ta.anyHit && ta.frame > (ta.def.startup || 0) + (ta.def.active || 0));
}

/** Visible x range at depth z (thieves run off-screen, spawners). */
export function viewRange(game, z = 0) {
  const r = game.cameraRig && game.cameraRig.visibleRange ? game.cameraRig.visibleRange(z) : null;
  return r && Number.isFinite(r.xMin) ? r : { xMin: -9, xMax: 9 };
}

export function clampZ(game, z, pad = 0.2) {
  const b = game.world.band || { zMin: -3, zMax: 3 };
  return Math.max(b.zMin + pad, Math.min(b.zMax - pad, z));
}

export function meleeBrain(e, game, params = {}, hooks = {}) {
  const P = { ...defaults, ...params };
  const rng = game.rng;
  const D = () => game.ai && game.ai.director;
  const tokens = () => game.ai && game.ai.tokens;
  const rankAggro = e.rank ? e.rank.aggro : 0;
  let think = rng.int(0, P.reaction);
  let cooldown = rng.int(16, 44);
  let orbit = rng.range(-0.8, 0.8);
  let lastCtl = game.tick;
  let retreatUntil = 0, nextRetreat = 0, feintCool = 0, tauntCool = rng.int(120, 300);
  let mode = 'approach';
  const heroCount = () => game.world.query({ kind: 'hero' }).length;
  const cool = (aggr) => Math.round(rng.int(P.cooldown[0], P.cooldown[1]) * Math.max(0.5, 1.3 - aggr) * (heroCount() > 1 ? 0.85 : 1));
  const brain = {
    P,
    get mode() { return mode; },
    set cooldown(v) { cooldown = v; },
    get cooldown() { return cooldown; },
    update() {
      const d = D();
      const t = d ? d.targetFor(e) : game.world.nearest(e, { kind: 'hero' });
      if (!t) { e.stopMoving(); mode = 'idle'; return; }
      e.target = t;
      const tick = game.tick;
      // Back in control after a hit or get-up (not after its own swing): often swing straight away.
      const woke = e.fsm.prevName === 'getup' ? 0.85 : e.fsm.prevName === 'hitstun' ? 0.5 : e.fsm.prevName === 'block' ? 0.6 : 0;
      if (tick - lastCtl > 8 && cooldown > 10 && woke && rng.chance(woke * P.aggression * P.wakeSwing)) cooldown = rng.int(2, 8);
      lastCtl = tick;
      if (--think <= 0) { think = (d ? d.reaction(P.reaction) : P.reaction) + rng.int(0, 6); if (rng.chance(0.15)) orbit = rng.range(-0.9, 0.9); }
      if (cooldown > 0) cooldown--;
      if (feintCool > 0) feintCool--;
      if (tauntCool > 0) tauntCool--;
      const dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z, adx = Math.abs(dx), adz = Math.abs(dz);
      const aggr = d ? d.aggression(e, t, P.aggression + rankAggro) : P.aggression;
      const c = { t, dx, dz, adx, adz, aggr, rng, game, e, P, tick, mounted: !!t.mountedOn, punish: heroOpen(t),
        behind: Math.sign(e.pos.x - t.pos.x) === -(t.facing || 1), heroBusy: !!(t.fsm && t.fsm.is('down', 'getup', 'dead')) };
      c.canStrike = d ? d.canStrike(t, false, e) : true; // offensive specials respect the per-hero strike budget
      const tk = tokens();
      // Retreat when hurt: one foe per hero backs off to catch its breath, then returns.
      if (tick < retreatUntil) {
        mode = 'retreat';
        if (tk) tk.release(e);
        const side = Math.sign(e.pos.x - t.pos.x) || 1;
        e.moveTo(t.pos.x + side * P.spacing * 2.3, clampZ(game, t.pos.z + orbit * 1.8), 1.05);
        e.faceToward(t);
        if (adx < 1.1 && adz < P.depthTol && hooks.choose && (!d || d.canStrike(t, true, e))) { const m = hooks.choose(c); if (m) { e.attackWith(m, t); retreatUntil = 0; cooldown = cool(aggr); } }
        return;
      }
      if (e.hp < e.maxHp * P.retreatHp && tick > nextRetreat && e.def.canRetreat !== false) {
        nextRetreat = tick + 600;
        if (rng.chance(P.retreatChance) && (!d || d.requestRetreat(e, t, P.retreatTicks))) {
          retreatUntil = tick + P.retreatTicks;
          if (e.moves && hooks.onRetreat) hooks.onRetreat(c);
          return;
        }
      }
      if (hooks.special && hooks.special(c)) { mode = 'special'; if (tk) tk.release(e); cooldown = Math.max(cooldown, cool(aggr) >> 1); return; }
      const wantsAttack = (cooldown <= 0 || (c.punish && cooldown < 30)) && !c.heroBusy && (!hooks.canAttack || hooks.canAttack(c));
      const hasToken = wantsAttack && (tk ? tk.request(e, t) : true);
      if (hasToken) {
        mode = 'attack';
        const slot = d ? d.slotFor(e) : { side: Math.sign(e.pos.x - t.pos.x) || 1 };
        let side = Math.sign(e.pos.x - t.pos.x) || slot.side;
        // Surround: two token holders on the same side → the farther one takes the other side.
        if (tk) for (const id of tk.holders(t).keys()) {
          const o = id !== e.id && game.world.byId.get(id);
          if (o && Math.sign(o.pos.x - t.pos.x) === side && Math.abs(o.pos.x - t.pos.x) < adx && slot.side !== side) { side = slot.side; break; }
        }
        const reach = (c.mounted && e.moves.jump_slash ? 1.7 : P.attackRange);
        if (adx <= reach + 0.15 && adz < P.depthTol && adx > 0.3) {
          // Feint: step in, then hop back out of range (baits a whiff, which the brain then punishes).
          if (!c.punish && feintCool <= 0 && rng.chance(P.feint * aggr)) {
            feintCool = 240; cooldown = rng.int(10, 22);
            e.faceToward(t); e.pause(14, { anim: 'sidestep', vx: -3.2 });
            game.bus.emit('ai:feint', { actor: e, target: t });
            return;
          }
          // Strike budget: attacks on one hero are spaced out (never two swings landing on the same frame).
          if (d && !d.canStrike(t, c.punish, e)) { e.stopMoving(); e.faceToward(t); return; }
          let m = c.mounted && e.moves.jump_slash ? 'jump_slash' : hooks.choose ? hooks.choose(c) : Object.keys(e.moves)[0];
          if (m && e.attackWith(m, t)) { cooldown = cool(aggr); if (tk) tk.release(e); return; }
        }
        const crossing = Math.sign(e.pos.x - t.pos.x) !== side && adx > 0.3;
        e.moveTo(t.pos.x + side * reach * 0.85, crossing ? clampZ(game, t.pos.z + (e.pos.z >= t.pos.z ? 1.6 : -1.6)) : t.pos.z, P.rush);
        return;
      }
      mode = 'circle';
      const slot = d ? d.slotFor(e) : { side: Math.sign(e.pos.x - t.pos.x) || 1, dz: orbit, ring: 1 };
      const ring = P.spacing * slot.ring + 0.35 * Math.sin((tick + e.id * 37) / 50);
      const gx = t.pos.x + slot.side * ring;
      // Going round to the far side: detour in depth instead of walking through the hero.
      const crossing = Math.sign(e.pos.x - t.pos.x) !== slot.side && adx < ring;
      const gz = clampZ(game, crossing ? t.pos.z + (e.pos.z >= t.pos.z ? 1.7 : -1.7) : t.pos.z + slot.dz + orbit * 0.35);
      if (Math.hypot(gx - e.pos.x, gz - e.pos.z) > 0.25) e.moveTo(gx, gz, adx > P.spacing * 2.6 ? 1.35 : 0.72);
      else {
        e.stopMoving();
        if (tauntCool <= 0 && e.moves && rng.chance(P.taunt)) { tauntCool = rng.int(240, 480); e.pause(40, { anim: 'taunt' }); game.bus.emit('ai:taunt', { actor: e }); return; }
      }
      e.faceToward(t);
    },
  };
  for (const k of ['guard', 'preHit', 'onHit', 'react', 'onAttackTick', 'onDeath']) if (hooks[k]) brain[k] = hooks[k];
  return brain;
}
