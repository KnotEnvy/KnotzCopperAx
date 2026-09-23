// Grunt brain: approach → take an attack token → close in and swing; without a token, hold a spacing ring
// around the player and drift in depth (circling). Params (enemy def.ai): spacing, attackRange, reaction
// (ticks between decisions), aggression (0..1), cooldown [min,max] ticks between attacks.
export default {
  id: 'grunt',
  create(e, game, p = {}) {
    const P = { spacing: 2.4, attackRange: 1.25, reaction: 14, aggression: 0.55, cooldown: [50, 110], ...p };
    const rng = game.rng;
    let think = rng.int(0, P.reaction);
    let cooldown = rng.int(20, 60);
    let side = rng.sign();
    let orbit = rng.range(-0.8, 0.8);
    let mode = 'approach';
    const tokens = () => game.ai && game.ai.tokens;
    return {
      get mode() { return mode; },
      update() {
        const heroes = game.world.query({ kind: 'hero' });
        if (!heroes.length) { e.stopMoving(); return; }
        if (!e.target || !e.target.alive || --think <= 0) {
          think = P.reaction + rng.int(0, 6);
          e.target = game.world.nearest(e, { kind: 'hero' }) || heroes[0];
          side = Math.sign(e.pos.x - e.target.pos.x) || side;
          if (rng.chance(0.15)) orbit = rng.range(-0.9, 0.9);
        }
        const t = e.target;
        if (cooldown > 0) cooldown--;
        const dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z;
        const tk = tokens();
        const wantsAttack = cooldown <= 0 && t.alive && t.fsm && !t.fsm.is('dead');
        const hasToken = wantsAttack && tk ? tk.request(e, t) : wantsAttack;
        if (hasToken) {
          mode = 'attack';
          if (Math.abs(dx) <= P.attackRange + 0.15 && Math.abs(dz) < 0.32 && Math.abs(dx) > 0.35) {
            const move = e.moves.smash && rng.chance(0.25 * P.aggression) ? 'smash' : 'swing';
            e.attackWith(move, t);
            cooldown = rng.int(P.cooldown[0], P.cooldown[1]) * (1.4 - P.aggression);
            if (tk) tk.release(e);
            return;
          }
          e.moveTo(t.pos.x - side * P.attackRange * 0.9, t.pos.z, 1);
          return;
        }
        mode = 'circle';
        const ring = P.spacing + 0.4 * Math.sin((game.tick + e.id * 37) / 50);
        const gx = t.pos.x - side * ring;
        const gz = t.pos.z + orbit * 1.4;
        if (Math.hypot(gx - e.pos.x, gz - e.pos.z) > 0.25) e.moveTo(gx, gz, 0.6);
        else e.stopMoving();
        e.faceToward(t);
      },
    };
  },
};
