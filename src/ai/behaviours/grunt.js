// Grunt brain: approach → take an attack token → close in and swing; without a token, hold a spacing ring
// around the player and drift in depth (circling). Params (enemy def.ai): spacing, attackRange, reaction
// (ticks between decisions), aggression (0..1), cooldown [min,max] ticks between attacks, depthTol (lane
// tolerance for starting a swing), rush (approach speed scale with a token).
// Pressure (QA r3): shorter cooldowns, wake-up swings (a grunt that just recovered from a hit or get-up often
// swings at once), punishes a hero recovering from a whiffed move, and a second token holder flanks to the far
// side of the target so heroes get surrounded (the attack-token cap still limits simultaneous attackers).
export default {
  id: 'grunt',
  create(e, game, p = {}) {
    const P = { spacing: 2.2, attackRange: 1.25, reaction: 12, aggression: 0.6, cooldown: [34, 80], depthTol: 0.36, rush: 1.15, ...p };
    const rng = game.rng;
    let think = rng.int(0, P.reaction);
    let cooldown = rng.int(16, 44);
    let side = rng.sign();
    let orbit = rng.range(-0.8, 0.8);
    let flankUntil = 0;
    let lastCtl = game.tick;
    let mode = 'approach';
    const tokens = () => game.ai && game.ai.tokens;
    // Co-op: a crowd facing two heroes swings ~20% more often.
    const cool = () => Math.round(rng.int(P.cooldown[0], P.cooldown[1]) * (1.3 - P.aggression) * (game.world.query({ kind: 'hero' }).length > 1 ? 0.8 : 1));
    return {
      get mode() { return mode; },
      update() {
        const heroes = game.world.query({ kind: 'hero' });
        if (!heroes.length) { e.stopMoving(); return; }
        // Back in control after being hit or getting up (not after its own swing): often swing straight away.
        const woke = e.fsm.prevName === 'getup' ? 0.85 : e.fsm.prevName === 'hitstun' ? 0.5 : 0; // rising swing
        if (game.tick - lastCtl > 8 && cooldown > 10 && woke && rng.chance(woke * P.aggression)) cooldown = rng.int(2, 8);
        lastCtl = game.tick;
        if (!e.target || !e.target.alive || --think <= 0) {
          think = P.reaction + rng.int(0, 6);
          e.target = game.world.nearest(e, { kind: 'hero' }) || heroes[0];
          if (game.tick > flankUntil) side = Math.sign(e.pos.x - e.target.pos.x) || side;
          if (rng.chance(0.15)) orbit = rng.range(-0.9, 0.9);
        }
        const t = e.target;
        if (cooldown > 0) cooldown--;
        const dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z;
        const tk = tokens();
        // A hero finishing a move that missed is open: punish it even if the cooldown has a little left.
        const ta = t.attack;
        const punish = !!(ta && !ta.anyHit && ta.frame > (ta.def.startup || 0) + (ta.def.active || 0));
        const wantsAttack = (cooldown <= 0 || (punish && cooldown < 30)) && t.alive && t.fsm && !t.fsm.is('dead');
        const hasToken = wantsAttack && tk ? tk.request(e, t) : wantsAttack;
        if (hasToken) {
          mode = 'attack';
          // Surround: if another token holder already works this side of the target, take the far side.
          if (tk && game.tick > flankUntil) {
            for (const id of tk.holders(t).keys()) {
              const o = id !== e.id && game.world.byId.get(id);
              if (o && Math.sign(o.pos.x - t.pos.x) === side && Math.abs(o.pos.x - t.pos.x) < Math.abs(e.pos.x - t.pos.x)) { side = -side; flankUntil = game.tick + 120; break; }
            }
          }
          if (Math.abs(dx) <= P.attackRange + 0.15 && Math.abs(dz) < P.depthTol && Math.abs(dx) > 0.35) {
            const behind = Math.sign(e.pos.x - t.pos.x) === -(t.facing || 1); // at the hero's back
            const move = e.moves.smash && rng.chance((behind ? 0.45 : 0.25) * P.aggression) ? 'smash' : 'swing';
            e.attackWith(move, t);
            cooldown = cool();
            if (tk) tk.release(e);
            return;
          }
          e.moveTo(t.pos.x + side * P.attackRange * 0.85, t.pos.z, P.rush); // side = our side of the target
          return;
        }
        mode = 'circle';
        const ring = P.spacing + 0.4 * Math.sin((game.tick + e.id * 37) / 50);
        const gx = t.pos.x + side * ring; // (was − side: every grunt walked through the hero to the far side)
        const gz = t.pos.z + orbit * 1.4;
        if (Math.hypot(gx - e.pos.x, gz - e.pos.z) > 0.25) e.moveTo(gx, gz, 0.7);
        else e.stopMoving();
        e.faceToward(t);
      },
    };
  },
};
