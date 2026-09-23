// HeroBot: AI that drives a hero through its PlayerInput's virtual device, exactly like a human pad
// (used by &bot=1 captures and title-screen attract mode). Approaches the nearest enemy, lines up in depth,
// runs when far, strings lights (ending close strings in aimed throws), mixes in heavies (some charged), air
// slams and jump attacks on downed foes, run attacks and Death Stabs from a dash, back attacks when flanked,
// dodges incoming swings, casts magic into crowds, and walks right when the stage shows GO. The attract mode
// therefore shows the whole DESIGN §3 grammar.
//   game.addSystem(new HeroBotSystem(game)); system.attach(hero, { skill: 0.8 })
export class HeroBot {
  constructor(game, hero, { skill = 0.8 } = {}) {
    this.game = game;
    this.hero = hero;
    this.dev = hero.input.virtual;
    this.rng = game.rng.fork();
    this.skill = skill;
    this.held = new Set();
    this.cool = 0;
    this.string = 0;
    this.queue = [];
    this.lastRunTick = -999;
  }

  hold(dirs) {
    for (const d of [...this.held]) if (!dirs.includes(d)) { this.dev.hold(d, false); this.held.delete(d); }
    for (const d of dirs) if (!this.held.has(d)) { this.dev.hold(d, true); this.held.add(d); }
  }

  tap(action, ticks = 3) { this.dev.press(action, ticks); }
  later(ticks, fn) { this.queue.push({ at: this.game.tick + ticks, fn }); }

  update() {
    const g = this.game, h = this.hero, rng = this.rng;
    for (const q of this.queue.filter((q) => q.at <= g.tick)) q.fn();
    this.queue = this.queue.filter((q) => q.at > g.tick);
    if (!h.alive || h.removed) { this.hold([]); return; }
    if (this.cool > 0) this.cool--;
    const enemies = g.world.query({ team: 'enemies', filter: (e) => e.hurtable });
    if (!enemies.length) {
      const adv = g.levels && g.levels.canAdvance && g.levels.canAdvance();
      this.hold(adv ? ['right'] : []);
      return;
    }
    // Prefer a standing target in front; downed targets are jump-attack bait.
    let target = null, best = Infinity;
    for (const e of enemies) {
      const d = Math.abs(e.pos.x - h.pos.x) + Math.abs(e.pos.z - h.pos.z) * 2 + (e.fsm.is('down') ? 1.5 : 0);
      if (d < best) { best = d; target = e; }
    }
    const dx = target.pos.x - h.pos.x, dz = target.pos.z - h.pos.z, adx = Math.abs(dx);
    const dirX = dx > 0 ? 'right' : 'left';
    const busy = h.fsm.tagged('busy') || h.fsm.is('attack');
    const dirs = [];
    if (Math.abs(dz) > 0.2) dirs.push(dz < 0 ? 'up' : 'down');
    const reach = 1.35;
    if (adx > reach) dirs.push(dirX);
    else if (adx < 0.55) dirs.push(dx > 0 ? 'left' : 'right');
    const aimKeep = this.aimUntil > g.tick ? [this.aimDir] : []; // throw aim stays held until the Light is read
    if (busy) this.hold([...dirs.filter((d) => d === 'up' || d === 'down'), ...aimKeep]);
    else this.hold([...dirs.filter((d) => !aimKeep.length || (d !== 'left' && d !== 'right')), ...aimKeep]);

    // Run toward far targets (double-tap through the same input path).
    if (!busy && adx > 4.6 && h.grounded && g.tick - this.lastRunTick > 90 && !h.fsm.is('run')) {
      this.lastRunTick = g.tick;
      this.dev.hold(dirX, false); this.held.delete(dirX);
      this.tap(dirX, 3);
      this.later(5, () => { this.dev.hold(dirX, true); this.held.add(dirX); });
    }
    if (h.fsm.is('run') && adx < 2.4 && Math.abs(dz) < 0.35 && this.cool <= 0) { this.tap('light'); this.cool = 30; return; }

    // Dash → jump → Light near the apex = Death Stab; plain dash near the foe = run attack.
    if (h.fsm.is('run') && adx > 3.0 && adx < 4.4 && Math.abs(dz) < 0.3 && this.cool <= 0 && rng.chance(0.35 * this.skill)) { this.tap('jump'); this.cool = 20; return; }
    if (h.fsm.is('jump', 'fall') && h.runJump && Math.abs(h.vel.y) < 3 && !h.attack) { this.tap('light'); return; }
    // Airborne: strike on the way down (slam onto downed / clustered foes).
    if (h.fsm.is('jump', 'fall') && h.vel.y < 1 && adx < 1.8 && Math.abs(dz) < 0.4 && !h.attack) { this.tap(target.fsm.is('down') || rng.chance(0.3) ? 'heavy' : 'light'); return; }

    // Close string: end on an aimed THROW (toward the bigger crowd side) about half the time.
    if (h.moveId === 'pommel_2' && h.attack && h.attack.anyHit && !this.throwAimed) {
      this.throwAimed = true;
      if (rng.chance(0.55)) {
        const left = enemies.filter((e) => e !== target && e.pos.x < h.pos.x).length, right = enemies.filter((e) => e !== target && e.pos.x > h.pos.x).length;
        const aim = left > right ? 'left' : right > left ? 'right' : (h.facing > 0 ? 'left' : 'right');
        this.aimDir = aim; this.aimUntil = g.tick + 8; this.hold([aim]); this.later(1, () => this.tap('light')); this.cool = 50; return;
      }
    }
    if (h.moveId !== 'pommel_2') this.throwAimed = false;

    // Read incoming swings: dodge an enemy attack that is about to become active nearby.
    if (!busy && this.cool <= 0 && h.grounded) {
      const threat = enemies.find((e) => e.attack && e.attack.frame < (e.attack.def.startup || 0) - 2 && Math.abs(e.pos.x - h.pos.x) < 2 && Math.abs(e.pos.z - h.pos.z) < 0.5);
      if (threat && rng.chance(0.3 * this.skill)) { this.hold([]); this.tap('dodge'); this.cool = 26; return; }
    }
    // Magic into a crowd (or with a full stock).
    const near = enemies.filter((e) => Math.abs(e.pos.x - h.pos.x) < 7 && !e.fsm.is('down')).length;
    if (!busy && h.grounded && h.pots > 0 && this.cool <= 0 && (near >= 3 || (h.pots >= h.maxPots && near >= 2)) && rng.chance(0.03)) { this.tap('magic'); this.cool = 90; return; }
    // Flanked: back attack (Light+Jump) on the foe behind.
    const behind = enemies.find((e) => Math.sign(e.pos.x - h.pos.x) === -h.facing && Math.abs(e.pos.x - h.pos.x) < 1.3 && Math.abs(e.pos.z - h.pos.z) < 0.4 && !e.fsm.is('down'));
    if (!busy && behind && this.cool <= 0 && h.moves.back_attack && rng.chance(0.25 * this.skill)) { this.tap('light'); this.tap('jump'); this.cool = 36; return; }

    // Mid-string: press Light exactly when the move offers a Light cancel (it connected), like a player reading the hit.
    if (h.attack && h.attack.anyHit && h.attack.cancelsNow().some((c) => c.on === 'light')) {
      if (h.moveId === 'light_2' && h.moves.launcher && rng.chance(0.2 * this.skill)) { this.tap('heavy'); this.cool = 30; return; }
      this.tap('light'); this.cool = 3; return;
    }
    const inRange = adx <= reach + 0.1 && Math.abs(dz) < 0.3;
    if (!inRange || this.cool > 0 || busy) return;
    const facing = Math.sign(dx) === h.facing;
    if (!facing) { this.tap(dirX, 2); return; }
    if (target.fsm.is('down') && h.grounded && rng.chance(0.5)) { this.tap('jump'); this.later(14, () => this.tap(rng.chance(0.5) ? 'heavy' : 'light')); this.cool = 40; return; }
    const crowd = enemies.filter((e) => Math.abs(e.pos.x - h.pos.x) < 1.6 && Math.abs(e.pos.z - h.pos.z) < 0.6).length;
    if (crowd >= 3 && rng.chance(0.08 * this.skill)) { this.tap('dodge'); this.cool = 24; return; }
    const r = rng.next();
    if (h.moves.heavy && h.moves.heavy.charge && r < 0.08 * this.skill) { this.hold([]); this.tap('heavy', 58); this.cool = 90; return; } // charged (level 2)
    if (h.moves.heavy && r < 0.2 * this.skill) { this.tap('heavy'); this.cool = 40; return; }
    this.tap('light'); // opener; the string continues above on hit
    this.cool = 30;
  }

  dispose() { this.hold([]); this.dev.releaseAll(); }
}

/** System wrapper: runs every attached bot before input sampling. */
export class HeroBotSystem {
  constructor(game) { this.game = game; this.name = 'bots'; this.order = -10; this.bots = []; }
  attach(hero, opts) { const b = new HeroBot(this.game, hero, opts); this.bots.push(b); return b; }
  detach(hero) { this.bots = this.bots.filter((b) => { if (b.hero === hero) { b.dispose(); return false; } return true; }); }
  update() { for (const b of this.bots) b.update(); }
  dispose() { for (const b of this.bots) b.dispose(); this.bots = []; }
}
