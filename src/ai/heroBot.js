// HeroBot: AI that drives a hero through its PlayerInput's virtual device, exactly like a human pad
// (used by &bot=1 captures and title-screen attract mode). Approaches the nearest enemy, lines up in depth,
// runs when far, strings lights, mixes in heavies, jump attacks on downed foes, dodges when crowded, and
// walks right when the stage shows GO.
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
    if (busy) this.hold(dirs.filter((d) => d === 'up' || d === 'down'));
    else this.hold(dirs);

    // Run toward far targets (double-tap through the same input path).
    if (!busy && adx > 6 && h.grounded && g.tick - this.lastRunTick > 90 && !h.fsm.is('run')) {
      this.lastRunTick = g.tick;
      this.dev.hold(dirX, false); this.held.delete(dirX);
      this.tap(dirX, 3);
      this.later(5, () => { this.dev.hold(dirX, true); this.held.add(dirX); });
    }
    if (h.fsm.is('run') && adx < 2.4 && Math.abs(dz) < 0.35 && this.cool <= 0) { this.tap('light'); this.cool = 30; return; }

    // Airborne: strike on the way down.
    if (h.fsm.is('jump', 'fall') && h.vel.y < 1 && adx < 1.8 && Math.abs(dz) < 0.4) { this.tap('light'); return; }

    const inRange = adx <= reach + 0.1 && Math.abs(dz) < 0.3;
    if (!inRange || this.cool > 0) return;
    const facing = Math.sign(dx) === h.facing;
    if (!facing && !busy) { this.tap(dirX, 2); return; }
    if (target.fsm.is('down') && h.grounded && rng.chance(0.5)) { this.tap('jump'); this.later(14, () => this.tap('light')); this.cool = 40; return; }
    const crowd = enemies.filter((e) => Math.abs(e.pos.x - h.pos.x) < 1.6 && Math.abs(e.pos.z - h.pos.z) < 0.6).length;
    if (crowd >= 3 && rng.chance(0.08 * this.skill)) { this.tap('dodge'); this.cool = 24; return; }
    if (h.pots >= 2 && crowd >= 3 && rng.chance(0.02)) { this.tap('magic'); this.cool = 60; return; }
    if (this.string >= 2 && rng.chance(0.25 * this.skill) && h.moves.heavy) { this.tap('heavy'); this.string = 0; this.cool = 40; return; }
    this.tap('light');
    this.string = (this.string + 1) % 4;
    this.cool = this.string === 0 ? 34 : 9;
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
