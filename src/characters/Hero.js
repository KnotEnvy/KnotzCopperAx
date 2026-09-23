// Hero: a player-controlled Combatant. Reads a PlayerInput (keyboard / gamepad / bot / test hook — all the
// same path) and drives locomotion + the moveset (DESIGN.md §3):
//   8-way belt movement · double-tap run · jump (+ air control) · light string (continues only on hit; close
//   branch → pommel/pommel/finisher, range branch → finisher) · heavy · run (dash) attack · jump attack ·
//   run-jump attack · Death Stab (dash → jump → Light near the apex) · back attack (Light+Jump) ·
//   dodge roll with i-frames + perfect dodge slow-mo · magic (tap = spend all pots, hold = pick a lower tier)
// Frame data is authoritative in characters/movesets/<id>.js (format: combat/MoveRunner.js, docs/ENGINE_API.md).
// Extend by adding states with hero.fsm.define({...}) or by subclassing (def.heroClass); the controller hooks are
// chooseGroundMove / chooseAirMove / cancelAllowed.
import { Combatant } from '../combat/Combatant.js';
import { GRAVITY, DEPTH_TOL } from '../core/config.js';
import { EV } from '../core/EventBus.js';
import { BUFFER_TICKS } from '../core/Input.js';

/** Hold Magic longer than this (ticks) to enter tier selection instead of a tap (spend-all) cast. */
export const MAGIC_TAP_TICKS = 14;
/** While holding Magic, the selected tier steps down every this many ticks. */
export const MAGIC_STEP_TICKS = 20;
/** Perfect dodge: an attack that would have connected within this many ticks of the dodge start. */
export const PERFECT_DODGE_TICKS = 6;

export class Hero extends Combatant {
  /**
   * @param {import('../core/Game.js').Game} game
   * @param {object} def     hero definition (characters/heroes/<id>.js)
   * @param {object} model   AssetLoader character result
   * @param {object} moveset movesets/<id>.js default export
   * @param {object} opts    { x, z, facing, playerIndex, input, pots }
   */
  constructor(game, def, model, moveset, opts = {}) {
    const st = def.stats || {};
    super(game, {
      kind: 'hero', typeId: def.id, team: 'players', def, model, character: def.id,
      moves: (moveset && moveset.moves) || {},
      x: opts.x, z: opts.z, facing: opts.facing ?? 1,
      hp: st.hp ?? 48, radius: st.radius ?? 0.36, height: def.height ?? 1.8,
      boundsMode: 'screen', weight: st.weight ?? 1, mass: 2,
    });
    this.playerIndex = opts.playerIndex ?? 0;
    this.input = opts.input || game.input.players[this.playerIndex];
    this.stats = {
      walk: 3.2 * (st.speed ?? 1), run: 7.0 * (st.speed ?? 1), depth: st.depthSpeed ?? 0.72,
      jumpVel: Math.sqrt(2 * GRAVITY * (st.jumpApex ?? 2.1)), airControl: st.airControl ?? 4, accel: st.accel ?? 38,
      closeRange: st.closeRange ?? 0.95,
    };
    /** Incoming damage multiplier (DESIGN §7: Gorrim ×0.85, Seraphine ×1.1). CombatSystem applies it. */
    this.damageTakenMul = st.defense ?? 1;
    if (st.hurt) Object.assign(this.hurt, st.hurt);
    this.hurt.d = st.hurtDepth ?? DEPTH_TOL;
    // Magic pots + uneven tier thresholds (DESIGN §2). tiers[i] = pots needed for tier i+1.
    const mg = def.magic || {};
    this.tierThresholds = mg.tiers || [1, 2, 3];
    this.maxPots = mg.pots ?? this.tierThresholds[this.tierThresholds.length - 1];
    this.maxTier = this.tierThresholds.length;
    this.pots = Math.min(this.maxPots, opts.pots ?? 0);
    this.removeOnDeath = false;
    /** Global ticks this hero spent frozen in hitstop (recent only): presses don't age while frozen. */
    this._frozenTicks = [];
    this.runJump = false;
    this.fsm.define(heroStates());
    this.fsm.go('idle');
  }

  // ------------------------------------------------------------ magic pots
  /** Tier reachable with `pots` (0 = none). */
  magicTier(pots = this.pots) { let t = 0; for (const th of this.tierThresholds) if (pots >= th) t++; return t; }
  /** Pots spent by a HOLD cast of `tier` (the tier's threshold). */
  tierCost(tier) { return this.tierThresholds[Math.max(0, Math.min(this.maxTier, tier) - 1)] ?? 0; }
  addPots(n = 1) { this.pots = Math.max(0, Math.min(this.maxPots, this.pots + n)); return this.pots; }
  /** Force a cast (debug/showcase): tops pots up to the tier's cost, then casts that tier (spending its cost). */
  castMagic(tier = this.magicTier() || 1) {
    const t = Math.max(1, Math.min(this.maxTier, tier));
    this.pots = Math.max(this.pots, this.tierCost(t));
    this.endMove();
    this.fsm.go('magic', { tier: t, cost: this.tierCost(t) });
  }

  // ------------------------------------------------------------ input helpers
  /** Buffer window for `action`: 8 ticks (DESIGN §8) plus every tick this hero was frozen in hitstop since the press. */
  bufferWindow(action) {
    const since = this.input.pressTick[action];
    let extra = 0;
    for (let i = this._frozenTicks.length - 1; i >= 0 && this._frozenTicks[i] >= since; i--) extra++;
    return BUFFER_TICKS + extra;
  }
  /** Consume a buffered press (hitstop time doesn't eat the buffer window). */
  take(action) { return this.input.consume(action, this.bufferWindow(action)); }
  has(action) { return this.input.buffered(action, this.bufferWindow(action)); }
  moveDir() { return { x: this.input.moveX(), z: this.input.moveZ() }; }

  onHitstopTick() {
    super.onHitstopTick();
    this._frozenTicks.push(this.game.tick);
    if (this._frozenTicks.length > 90) this._frozenTicks.splice(0, 30);
  }

  /** Face the held horizontal direction (used when a move starts, classic turnaround). */
  faceInput() { const x = this.input.moveX(); if (x) this.facing = x; }

  /** Nearest standing foe in front within grab/pommel range (drives the close branch of the light string). */
  foeClose() {
    const r = this.stats.closeRange;
    for (const e of this.game.world.query({ team: 'enemies' })) {
      if (!e.hurtable || (e.fsm && e.fsm.is('down', 'knockdown'))) continue;
      const dx = (e.pos.x - this.pos.x) * this.facing;
      if (dx > -0.1 && dx <= r && Math.abs(e.pos.z - this.pos.z) <= DEPTH_TOL) return e;
    }
    return null;
  }

  // ------------------------------------------------------------ CombatSystem contract
  canBeHit(ev) {
    // Perfect dodge: the attack would have connected just after the dodge started → slow-mo reward.
    if (this.fsm.is('dodge') && !this.perfectDodged && this.fsm.ticks <= PERFECT_DODGE_TICKS + 2 && ev.attacker && ev.attacker !== this) {
      this.perfectDodged = true;
      this.game.slowmo(0.3, 0.6, { out: 0.2 });
      this.game.bus.emit(EV.DODGE, { actor: this, perfect: true, by: ev.attacker });
    }
    return super.canBeHit(ev);
  }

  // ------------------------------------------------------------ move selection (override points)
  /** Ground move from neutral/walk/land states. Returns true if a move/state started. */
  chooseGroundMove() {
    if (this.has('light') && this.has('jump') && this.moves.back_attack && !this.mountedOn) { this.take('light'); this.take('jump'); this.startMove('back_attack'); return true; }
    if (this.take('magic')) { if (this.pots > 0 && this.game.magic) { this.fsm.go('magicSelect'); return true; } }
    if (this.take('dodge')) { this.fsm.go('dodge'); return true; }
    if (this.take('light')) { this.faceInput(); this.startMove('light_1'); return true; }
    if (this.take('heavy') && this.moves.heavy) { this.faceInput(); this.startMove('heavy'); return true; }
    if (this.take('jump')) { this.fsm.go('jump', { run: false }); return true; }
    return false;
  }

  chooseAirMove() {
    if (this.take('light') || this.take('heavy')) {
      let id = 'jump_attack';
      if (this.runJump) id = this.moves.death_stab && !this.mountedOn && Math.abs(this.vel.y) < 3.2 ? 'death_stab' : 'run_jump_attack';
      if (!this.moves[id]) id = 'jump_attack';
      if (this.moves[id]) { this.startMove(id); return true; }
    }
    return false;
  }

  /** Extra cancel conditions (MoveDef cancels[].cond). */
  cancelAllowed(c) {
    if (c.cond === 'close') return !!this.foeClose();
    if (c.cond === 'far') return !this.foeClose();
    if (c.cond === 'air') return !this.grounded;
    if (c.cond === 'ground') return this.grounded;
    return true;
  }

  /** Called every attack tick before the runner advances: cancels + buffered strings. */
  onAttackTick(run) {
    for (const c of run.cancelsNow()) {
      if (!this.has(c.on)) continue;
      if (c.cond && !this.cancelAllowed(c)) continue;
      this.take(c.on);
      if (c.into === '@dodge') { this.endMove(); this.fsm.go('dodge'); return 'dodge'; }
      if (c.into === '@jump') { this.endMove(); this.fsm.go('jump', { run: false }); return 'jump'; }
      if (c.into === '@idle') { this.endMove(); return 'idle'; }
      if (this.moves[c.into]) { if (c.turn !== false) this.faceInput(); this.startMove(c.into); return undefined; }
    }
    return undefined;
  }

  // ------------------------------------------------------------ pickups / respawn
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }

  respawn({ x, z, fromSky = true } = {}) {
    this.hp = this.maxHp;
    this.alive = true; this.hurtable = true; this.solid = true; this.removed = false;
    if (x !== undefined) this.pos.x = x;
    if (z !== undefined) this.pos.z = z;
    this.pos.y = fromSky ? 6 : 0; this.grounded = !fromSky;
    this.vel.set(0, 0, 0);
    this.prevPos.copy(this.pos);
    this.invuln = 150; this.blink = 150;
    this.endMove();
    this.fsm.go(fromSky ? 'fall' : 'idle');
  }

  onDeath() { this.deathTicks = 0; }
}

function heroStates() {
  const loco = (h, dt, speedX, speedZ) => {
    const d = h.moveDir();
    const tx = d.x * speedX, tz = d.z * speedZ;
    const acc = h.stats.accel * dt;
    h.vel.x += Math.max(-acc, Math.min(acc, tx - h.vel.x));
    h.vel.z += Math.max(-acc, Math.min(acc, tz - h.vel.z));
    if (d.x) h.facing = d.x;
    return d;
  };
  return {
    idle: {
      enter(h) { h.play('idle', { fade: 0.18 }); },
      update(h, dt) {
        h.friction(14, dt);
        if (!h.grounded) return 'fall';
        if (h.chooseGroundMove()) return undefined;
        if (h.input.runDir) return 'run';
        const d = h.moveDir();
        if (d.x || d.z) return 'walk';
        return undefined;
      },
    },
    walk: {
      enter(h) { h.play('walk', { fade: 0.14 }); },
      update(h, dt) {
        if (!h.grounded) return 'fall';
        if (h.chooseGroundMove()) return undefined;
        if (h.input.runDir) return 'run';
        const d = loco(h, dt, h.stats.walk, h.stats.walk * h.stats.depth);
        // Cadence matched to ground speed, normalized by leg length so short heroes take quicker steps.
        if (h.animator) h.animator.setSpeed(Math.max(0.5, Math.hypot(h.vel.x, h.vel.z) / h.stats.walk) * (1.95 / (h.height || 1.8)) ** 0.5);
        if (!d.x && !d.z) return 'idle';
        return undefined;
      },
    },
    run: {
      enter(h) { h.play('run', { fade: 0.1 }); h.runDir = h.input.runDir || h.facing; h.facing = h.runDir; },
      update(h, dt) {
        if (!h.grounded) return 'fall';
        if (h.input.runDir !== h.runDir) return h.moveDir().x || h.moveDir().z ? 'walk' : 'idle';
        if (h.take('light') || h.take('heavy')) { if (h.moves.run_attack) { h.startMove('run_attack'); return undefined; } }
        if (h.take('jump')) { h.fsm.go('jump', { run: true }); return undefined; }
        if (h.take('dodge')) { h.fsm.go('dodge'); return undefined; }
        const d = h.moveDir();
        h.vel.x += (h.runDir * h.stats.run - h.vel.x) * Math.min(1, 12 * dt);
        h.vel.z += (d.z * h.stats.walk * 0.5 - h.vel.z) * Math.min(1, 10 * dt);
        return undefined;
      },
    },
    jump: {
      tags: ['air'],
      enter(h, data) {
        h.runJump = !!(data && data.run);
        h.vel.y = h.stats.jumpVel * (h.runJump ? 0.92 : 1);
        if (h.runJump) h.vel.x = h.facing * h.stats.run * 0.95; // dash → jump = the long leap
        h.grounded = false;
        h.play('jump_up', { restart: true, fade: 0.06 });
        h.game.bus.emit(EV.JUMP, { actor: h, run: h.runJump });
      },
      update(h, dt) {
        if (h.landedThisTick) return 'land';
        if (h.chooseAirMove()) return undefined;
        const d = h.moveDir();
        if (!h.runJump) {
          h.vel.x += (d.x * h.stats.walk - h.vel.x) * Math.min(1, h.stats.airControl * dt);
          if (d.x) h.facing = d.x;
        }
        h.vel.z += (d.z * h.stats.walk * h.stats.depth - h.vel.z) * Math.min(1, h.stats.airControl * dt);
        if (h.vel.y < 0 && h.animator && h.animator.name !== 'jump_fall') h.play('jump_fall', { fade: 0.2 });
        return undefined;
      },
    },
    fall: {
      tags: ['air'],
      enter(h) { h.play('jump_fall', { fade: 0.15 }); },
      update(h, dt) {
        if (h.grounded || h.landedThisTick) return 'land';
        if (h.chooseAirMove()) return undefined;
        const d = h.moveDir();
        h.vel.x += (d.x * h.stats.walk - h.vel.x) * Math.min(1, h.stats.airControl * dt);
        h.vel.z += (d.z * h.stats.walk * h.stats.depth - h.vel.z) * Math.min(1, h.stats.airControl * dt);
        return undefined;
      },
    },
    land: {
      enter(h) {
        h.landTimer = 5;
        h.play('land', { restart: true, fade: 0.04, duration: 0.24 });
        h.game.bus.emit(EV.LAND, { actor: h, pos: h.pos, speed: h.lastLandSpeed });
        h.runJump = false;
      },
      update(h, dt) {
        h.friction(18, dt);
        if (h.chooseGroundMove()) return undefined;
        if (--h.landTimer <= 0) return 'idle';
        return undefined;
      },
    },
    dodge: {
      tags: ['busy', 'invuln'],
      enter(h) {
        const d = h.moveDir();
        let dx = d.x, dz = d.z;
        if (!dx && !dz) dx = -h.facing; // neutral dodge = backstep roll
        const mag = Math.hypot(dx, dz * 0.8) || 1;
        h.dodgeVel = { x: (dx / mag) * 7.2, z: (dz / mag) * 5.2 };
        const back = dx && Math.sign(dx) !== h.facing;
        h.dodgeFlip = back;
        if (dx) h.facing = Math.sign(dx);
        h.dodgeTicks = 22;
        h.perfectDodged = false;
        h.play(!dx && dz ? 'sidestep' : 'dodge_roll', { restart: true, fade: 0.05, duration: 22 / 60, fallback: ['dodge_roll'] });
        h.game.bus.emit(EV.DODGE, { actor: h, perfect: false });
      },
      update(h, dt) {
        const t = 22 - h.dodgeTicks;
        if (t >= 1 && t < 15) h.invuln = Math.max(h.invuln, 1);
        const k = t < 16 ? 1 : 0.25;
        h.vel.x = h.dodgeVel.x * k; h.vel.z = h.dodgeVel.z * k;
        if (--h.dodgeTicks <= 0) { if (h.dodgeFlip) h.facing = -h.facing; return 'idle'; }
        if (t > 16 && h.chooseGroundMove()) return undefined;
        return undefined;
      },
    },
    /** Magic button went down: a quick release casts everything (tap, GA1); holding steps the tier down (GA2). */
    magicSelect: {
      tags: ['busy'],
      enter(h) {
        h.selTier = h.magicTier();
        h.vel.x *= 0.3; h.vel.z *= 0.3;
        h.game.bus.emit(EV.MAGIC_SELECT, { hero: h, tier: h.selTier, pots: h.pots });
      },
      update(h, dt) {
        h.friction(16, dt);
        const t = h.fsm.ticks;
        const held = h.input.isDown('magic');
        if (held && t >= MAGIC_TAP_TICKS && (t - MAGIC_TAP_TICKS) % MAGIC_STEP_TICKS === 0 && t > MAGIC_TAP_TICKS && h.selTier > 1) {
          h.selTier--;
          h.game.bus.emit(EV.MAGIC_SELECT, { hero: h, tier: h.selTier, pots: h.pots });
        }
        if (!held || t > 150) {
          const tap = t < MAGIC_TAP_TICKS;
          const tier = tap ? h.magicTier() : h.selTier;
          h.fsm.go('magic', { tier, cost: tap ? h.pots : h.tierCost(tier) });
        }
        return undefined;
      },
    },
    magic: {
      tags: ['busy', 'invuln'],
      enter(h, data) {
        const tier = (data && data.tier) || h.magicTier();
        const cost = data && data.cost !== undefined ? data.cost : h.pots;
        h.pots = Math.max(0, h.pots - cost);
        h.vel.set(0, h.grounded ? 0 : h.vel.y, 0);
        h.play('magic_cast', { restart: true, fade: 0.08, fallback: ['idle'] });
        h.castDone = false;
        h.castTicks = 0;
        const p = tier > 0 && h.game.magic ? h.game.magic.cast(h, tier) : null;
        Promise.resolve(p).finally(() => { h.castDone = true; });
      },
      update(h, dt) {
        h.invuln = Math.max(h.invuln, 2);
        h.friction(20, dt);
        h.castTicks++;
        if ((h.castDone && h.castTicks > 40) || h.castTicks > 60 * 8) return 'idle';
        return undefined;
      },
    },
    dead: {
      tags: ['dead'],
      enter(h) { h.alive = false; h.hurtable = false; h.deadTicks = 0; h.play('death', { fade: 0.2, fallback: ['down_loop'] }); },
      update(h) {
        h.deadTicks++;
        if (h.deadTicks === 50) h.game.bus.emit(EV.PLAYER_DOWN, { player: h.playerIndex, hero: h });
        return undefined;
      },
    },
  };
}
