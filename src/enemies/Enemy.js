// Enemy: generic AI-driven Combatant built from an enemy type definition (src/enemies/types/<id>.js).
// A behaviour ("brain", src/ai/behaviours/<id>.js) steers it through a tiny command API while it's in a
// controllable state (idle / walk / enter). Reactions (hitstun, knockdown, down, getup, dead) come from Combatant.
//
// Brain command API:
//   enemy.moveTo(x, z, speedScale=1)   walk toward a point this tick (sets desired velocity)
//   enemy.stopMoving()
//   enemy.attackWith(moveId, target)   start a move from def.moves (faces the target)
//   enemy.controllable                 true when the brain may act this tick
//   enemy.target                       current target (brain sets it)
import { Combatant } from '../combat/Combatant.js';
import { DEPTH_TOL } from '../core/config.js';
import { reportError } from '../core/log.js';

export class Enemy extends Combatant {
  constructor(game, def, model, opts = {}) {
    super(game, {
      kind: def.kind || 'enemy', typeId: def.id, team: def.team || 'enemies', def, model, character: def.id,
      moves: def.moves || {}, x: opts.x, z: opts.z, facing: opts.facing ?? -1,
      hp: opts.hp ?? def.hp ?? 30, radius: def.radius ?? 0.36, height: def.height ?? 1.8,
      boundsMode: 'band', weight: def.weight ?? 1, mass: def.mass ?? 1.5,
      downTicks: def.downTicks ?? 34, getupInvuln: def.getupInvuln ?? 20, // back up quicker than heroes (pressure)
    });
    this.speed = def.speed ?? 2.4;
    this.getupTicks = def.getupTicks ?? 24; // quicker get-up than heroes (30)
    this.hurt.d = def.hurtDepth ?? DEPTH_TOL;
    this.target = null;
    this.brain = null;
    this.score = def.score || { hit: 10, ko: 150 };
    this.desired = { x: 0, z: 0, active: false, speed: 1 };
    this.tier = opts.tier || null;
    this.spawnOpts = opts;
    this.fsm.define(enemyStates());
    this.fsm.go(opts.enterFrom ? 'enter' : 'idle', opts.enterFrom || null);
  }

  get controllable() { return this.alive && this.fsm.is('idle', 'walk') && this.hitstop <= 0; }

  moveTo(x, z, speedScale = 1) { this.desired.x = x; this.desired.z = z; this.desired.speed = speedScale; this.desired.active = true; }
  stopMoving() { this.desired.active = false; }
  attackWith(id, target = this.target) {
    if (!this.moves[id]) return false;
    if (target) this.faceToward(target);
    this.desired.active = false;
    this.startMove(id, { target });
    return true;
  }

  update(dt) {
    if (this.brain && this.controllable) {
      try { this.brain.update(dt); } catch (e) { this.brain = null; reportError(`ai:${this.typeId}`, e); }
    }
    super.update(dt);
    this.desired.active = false; // the brain re-issues moveTo every tick
  }

  onDeath() {
    if (this.game.ai && this.game.ai.tokens) this.game.ai.tokens.release(this);
  }

  onRemove() { if (this.game.ai && this.game.ai.tokens) this.game.ai.tokens.release(this); }
}

function enemyStates() {
  const steer = (e, dt) => {
    const d = e.desired;
    if (!d.active) { e.friction(12, dt); return false; }
    const dx = d.x - e.pos.x, dz = d.z - e.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.08) { e.friction(14, dt); return false; }
    const sp = e.speed * d.speed;
    const k = Math.min(1, dist / 0.4);
    e.vel.x += ((dx / dist) * sp * k - e.vel.x) * Math.min(1, 10 * dt);
    e.vel.z += ((dz / dist) * sp * 0.75 * k - e.vel.z) * Math.min(1, 10 * dt);
    if (e.target) e.faceToward(e.target); else if (Math.abs(dx) > 0.05) e.setFacing(dx);
    return true;
  };
  return {
    idle: {
      enter(e) { e.play('idle', { fade: 0.2 }); },
      update(e, dt) {
        if (!e.grounded) return 'fall';
        if (steer(e, dt)) return 'walk';
        return undefined;
      },
    },
    walk: {
      enter(e) { e.play('walk', { fade: 0.15 }); },
      update(e, dt) {
        if (!e.grounded) return 'fall';
        const moving = steer(e, dt);
        if (e.animator) e.animator.setSpeed(Math.max(0.5, Math.hypot(e.vel.x, e.vel.z) / 3.2));
        if (!moving && Math.hypot(e.vel.x, e.vel.z) < 0.3) return 'idle';
        return undefined;
      },
    },
    fall: {
      enter(e) { e.play('jump_fall', { fade: 0.15, fallback: ['idle'] }); },
      update(e) { if (e.grounded) return 'idle'; return undefined; },
    },
    /** Scripted entrance: walk in from off-screen to data.x before the brain takes over. */
    enter: {
      enter(e, data) {
        e.enterTarget = data;
        e.invulnEnter = true;
        e.play('walk', { fade: 0.1 });
      },
      update(e, dt) {
        const t = e.enterTarget;
        const dx = t.x - e.pos.x, dz = (t.z ?? e.pos.z) - e.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.3 || e.fsm.ticks > 60 * 6) return 'idle';
        const sp = e.speed * (e.def.enterSpeed ?? 1.35); // brisk walk-in: foes reach the fight quickly
        e.vel.x = (dx / dist) * sp; e.vel.z = (dz / dist) * sp * 0.6;
        e.setFacing(dx);
        return undefined;
      },
    },
  };
}
