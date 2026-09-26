// Pot Thief brain (DESIGN §4, GA Blue/Green Thief): non-hostile loot runner.
//   enter    runs in from off-screen to a spot near (not at) the heroes
//   cackle   stops to taunt (taunt clip + 'thief_cackle'), then keeps away at 3–4.5 m, dodging round in depth
//   kicked   every hit kicks it flying (knockdown) and spills 1–2 items from its sack (bouncing pots / meat)
//   flee     when the sack is empty or its time is up it sprints off-screen and escapes ('ai:escape')
//   steal    camp / bonus mode (params.steal = n or spawn opts.steal): sneaks to the hero with the most pots, pinches
//            up to n pots from their stock ('ai:steal') and bolts; kicking it gets them back plus extras
// Params (def.ai / spawn opts): sack [min,max], escapeAfter (ticks), keep [min,max] distance, steal, stealBonus.
// Loot kind: def.loot 'magic' → 'pot' pickups, 'meat' → 'food' pickups (tiers blue / green).
// Events: 'ai:thiefSpill' { actor, kind, n, left } · 'ai:steal' { actor, hero, n } · 'ai:escape' { actor, carried, stolen }
import { viewRange, clampZ } from '../_kit.js';

export default {
  id: 'thief',
  create(e, game, p = {}) {
    const rng = game.rng;
    const o = e.spawnOpts || {};
    const P = { sack: [2, 4], escapeAfter: 60 * 10, keep: [3.0, 4.4], stealBonus: 2, ...p };
    const loot = e.def.loot === 'meat' ? 'food' : 'pot';
    e.sack = o.sack ?? rng.int(P.sack[0], P.sack[1]);
    e.stolen = 0;
    let steal = o.steal ?? P.steal ?? 0;
    let mode = steal ? 'steal' : 'enter';
    let born = game.tick, side = rng.sign(), zOff = rng.range(-1, 1), keepD = rng.range(P.keep[0] + 0.2, P.keep[1]), cackled = false, bonusGiven = false, stealT = 0, forced = 0, forcedSide = 1;
    const heroes = () => game.world.query({ kind: 'hero' }).filter((h) => h.alive);
    const nearest = () => { let b = null, bd = Infinity; for (const h of heroes()) { const d = Math.abs(h.pos.x - e.pos.x) + Math.abs(h.pos.z - e.pos.z); if (d < bd) { bd = d; b = h; } } return b; };
    const cackle = (ticks = 44) => {
      e.pause(ticks, { anim: 'taunt' });
      if (game.audio && game.audio.play) game.audio.play('thief_cackle', { pan: game.audio.panFor ? game.audio.panFor(e) : 0, volume: 0.85 });
      game.bus.emit('ai:taunt', { actor: e, cackle: true });
    };
    const spill = (n, dir) => {
      n = Math.min(n, e.sack);
      if (n <= 0 || !game.spawnPickup) return 0;
      e.sack -= n;
      for (let i = 0; i < n; i++) {
        const vx = dir * rng.range(1.2, 3.2) + rng.range(-0.6, 0.6), vz = rng.range(-1.6, 1.6);
        const pr = game.spawnPickup(loot, e.pos.x, clampZ(game, e.pos.z), { y: 0.9, vx, vy: rng.range(4.8, 6.8), vz, delay: 24 });
        if (game.track && pr) game.track(pr);
      }
      game.bus.emit('ai:thiefSpill', { actor: e, kind: loot, n, left: e.sack });
      return n;
    };
    return {
      get mode() { return mode; },
      get sack() { return e.sack; },
      preHit(ev) {
        // Every kick sends the thief flying (GA), and it can't be killed — it only runs away.
        ev.knockdown = true; ev.launch = Math.max(ev.launch || 0, 4.2); ev.knockback = Math.max(ev.knockback || 0, 3.2);
      },
      onHit(ev) {
        if (ev.blocked) return;
        // Caught after stealing: the stolen pots come back plus extras (GA camp rule).
        if (e.stolen > 0 && !bonusGiven) { bonusGiven = true; e.sack += P.stealBonus; }
        const dir = ev.dir || Math.sign(e.pos.x - (ev.attacker ? ev.attacker.pos.x : 0)) || 1;
        spill(e.sack > 3 ? 2 : 1, dir);
        if (mode === 'steal') mode = 'flee';
        if (e.sack <= 0) mode = 'flee';
        else if (mode !== 'flee') mode = 'keep';
        e.invuln = Math.max(e.invuln, 0);
      },
      update() {
        const h = nearest();
        const vr = viewRange(game, e.pos.z);
        if (!h) { e.stopMoving(); return; }
        const age = game.tick - born;
        // Dazed after a kick (seeing stars): a short window to chase it down for the next kick.
        if (e.fsm.prevName === 'getup' && e.fsm.ticks < 2 && mode !== 'flee') { e.pause(26, { anim: 'idle' }); return; }
        if (mode !== 'flee' && mode !== 'steal' && age > P.escapeAfter) mode = 'flee';
        const dx = e.pos.x - h.pos.x;
        if (mode === 'steal') {
          e.faceMove = false;
          // Sneak to the hero with the most pots and pinch them.
          const mark = heroes().filter((x) => (x.pots || 0) > 0).sort((a, b) => b.pots - a.pots)[0];
          if (!mark) { mode = e.stolen ? 'flee' : 'keep'; return; }
          e.target = mark;
          const gx = mark.pos.x + (Math.sign(e.pos.x - mark.pos.x) || 1) * 0.55;
          if (Math.abs(e.pos.x - gx) < 0.3 && Math.abs(e.pos.z - mark.pos.z) < 0.35) {
            if (++stealT >= 3) {
              const n = Math.min(steal, mark.pots || 0);
              if (n > 0 && mark.addPots) { mark.addPots(-n); e.sack += n; e.stolen += n; }
              game.bus.emit('ai:steal', { actor: e, hero: mark, n });
              steal = 0; mode = 'flee';
              cackle(30);
            } else e.stopMoving();
            return;
          }
          stealT = 0;
          e.moveTo(gx, mark.pos.z, Math.abs(e.pos.x - gx) > 3 ? 1.3 : 0.8); // scurry in, tip-toe the last steps
          return;
        }
        if (mode === 'flee') {
          const dir = Math.sign(dx) || side;
          e.target = null; e.faceMove = true;
          const edge = dir > 0 ? vr.xMax + 2.5 : vr.xMin - 2.5;
          e.moveTo(edge + dir * 2, clampZ(game, e.pos.z + zOff * 0.2), 1.65);
          if ((dir > 0 && e.pos.x > vr.xMax + 1.4) || (dir < 0 && e.pos.x < vr.xMin - 1.4)) {
            game.bus.emit('ai:escape', { actor: e, carried: e.sack, stolen: e.stolen });
            e.remove();
          }
          return;
        }
        e.faceMove = false;
        e.target = h;
        if (mode === 'enter') {
          const gx = h.pos.x + (Math.sign(dx) || side) * P.keep[1];
          e.moveTo(gx, clampZ(game, h.pos.z + zOff), 1.6);
          if (Math.abs(e.pos.x - gx) < 0.6 || age > 240) { mode = 'keep'; if (!cackled) { cackled = true; cackle(); return; } }
          return;
        }
        // keep away: hold 3–4.5 m from the nearest hero; if cornered at the screen edge, dart past in depth.
        let s = Math.sign(dx) || side;
        const near = Math.abs(dx) < P.keep[0];
        const cornered = (s > 0 && e.pos.x > vr.xMax - 1.2) || (s < 0 && e.pos.x < vr.xMin + 1.2);
        if (game.tick < forced) s = forcedSide;
        else if (cornered && near) { forcedSide = -s; forced = game.tick + 75; s = forcedSide; zOff = e.pos.z > h.pos.z ? 1.9 : -1.9; }
        const want = h.pos.x + s * keepD;
        const gz = clampZ(game, h.pos.z + zOff);
        if (near || Math.abs(e.pos.x - want) > 0.8 || Math.abs(e.pos.z - gz) > 0.5) e.moveTo(want, gz, near ? 1.4 : 1.0);
        else {
          e.stopMoving();
          if (rng.chance(0.006)) cackle(36);
          else if (rng.chance(0.01)) { zOff = rng.range(-1.4, 1.4); keepD = rng.range(P.keep[0] + 0.2, P.keep[1]); }
        }
      },
    };
  },
};
