// MagicSystem (game.magic): casts a hero's spell book (src/magic/spells/<def.magic.spell>.js) at a tier.
//
//   await game.magic.cast(hero, tier)
//
// Spell book module (default export):
//   { id, element, maxTier, tiers?: { [n]: { name } }, preload?(ctx), cast(ctx, hero, tier) → Promise }
// ctx (SpellContext) gives choreography helpers so spell files stay declarative:
//   ctx.game, ctx.vfx, ctx.camera, ctx.combat, ctx.bus, ctx.rng, ctx.tier, ctx.damage (= TIER_DAMAGE[tier])
//   ctx.wait(ticks) · ctx.enemies({ onScreen:true }) · ctx.hitAll(hitData, filter?) · ctx.hit(target, hitData)
//   hitData.damage defaults to ctx.damage, the canon per-enemy total for the tier (DESIGN §2: 4/8/16/24/32/40).
//   A multi-hit spell splits it: ctx.hitAll({ damage: ctx.damage / 4 }) ×4. Magic damage ignores the
//   difficulty/attacker multipliers (only the target's damageTakenMul applies, e.g. hero defence in PvP/duel).
// Determinism: spell books are preloaded (and game.track()ed) when a hero spawns, so cast() runs synchronously:
// magicCast is emitted on the tick the hero enters the cast, under the manual clock and in live play alike.
//   ctx.drama(opts) → handle (camera pull-back; see CameraRig.drama) · ctx.darken(amount, seconds) (world dim)
//   ctx.slowmo(scale, hold) · ctx.shake(t) · ctx.flash({ color, strength, duration })
import { registries } from '../core/registries.js';
import { EV } from '../core/EventBus.js';
import { reportError } from '../core/log.js';

/** Canon damage each enemy takes from one cast, by tier (index 1..6; DESIGN §2). */
export const TIER_DAMAGE = Object.freeze([0, 4, 8, 16, 24, 32, 40]);
export function tierDamage(tier) { return TIER_DAMAGE[Math.max(0, Math.min(TIER_DAMAGE.length - 1, tier | 0))]; }

export class MagicSystem {
  constructor(game) {
    this.game = game;
    this.name = 'magic';
    this.order = 45;
    this.active = null;
    this._dark = { t: 0, dur: 0, amount: 0 };
    this._preloaded = new Map();
    // Preload a hero's spell book the moment the hero exists (tracked, so __KCA.advance waits for it).
    game.bus.on(EV.SPAWN, ({ actor } = {}) => {
      if (actor && actor.kind === 'hero' && actor.def && actor.def.magic) this.preload([actor.def.magic.spell || actor.typeId]);
    });
  }

  /** Load (and run the optional preload hook of) spell books. Tracked; safe to call repeatedly. */
  preload(ids) {
    return Promise.all(ids.map((id) => {
      if (!this._preloaded.has(id)) {
        const p = registries.spells.load(id).then(async (s) => {
          if (s && s.preload) try { await s.preload(this.ctx()); } catch (e) { reportError(`spell:${id}.preload`, e); }
          return s;
        });
        this._preloaded.set(id, p);
        this.game.track(p);
      }
      return this._preloaded.get(id);
    }));
  }

  ctx(hero = null, tier = 0) {
    const g = this.game;
    const dmg = tierDamage(tier);
    // Canon magic damage: bypass the attacker/difficulty scale (makeEvent multiplies by it), keep target defence.
    const canon = (hitData) => {
      const d = hitData.damage ?? dmg;
      const out = hero && g.combat ? (g.combat.damageScale[hero.team] ?? 1) * (hero.damageMul ?? 1) : 1;
      return { level: 'magic', ...hitData, damage: out ? d / out : d };
    };
    return {
      game: g, hero, tier, damage: dmg, vfx: g.vfx, camera: g.cameraRig, combat: g.combat, bus: g.bus, rng: g.fxRng,
      wait: (ticks) => g.wait(ticks),
      enemies: ({ onScreen = true } = {}) => {
        const list = g.world.query({ team: 'enemies', filter: (e) => e.hurtable !== false });
        if (!onScreen || !g.cameraRig) return list;
        const r = g.cameraRig.visibleRange();
        return list.filter((e) => e.pos.x > r.xMin - 0.5 && e.pos.x < r.xMax + 0.5);
      },
      hit: (target, hitData = {}) => !!(g.combat && g.combat.applyHit(hero, target, canon(hitData), { moveId: `magic_t${tier}` })),
      hitAll: (hitData = {}, filter = null) => {
        let n = 0;
        for (const e of this.ctx(hero, tier).enemies()) if ((!filter || filter(e)) && g.combat && g.combat.applyHit(hero, e, canon(hitData), { moveId: `magic_t${tier}` })) n++;
        return n;
      },
      drama: (opts) => (g.cameraRig ? g.cameraRig.drama(opts) : { release() {} }),
      darken: (amount = 0.45, seconds = 1) => { this._dark = { t: 0, dur: seconds, amount }; },
      slowmo: (scale, hold) => g.slowmo(scale, hold),
      shake: (t) => g.cameraRig && g.cameraRig.shake(t),
      flash: ({ color = '#ffffff', strength = 0.6, duration = 0.3 } = {}) => g.renderer && g.renderer.post && g.renderer.post.pulse({ flash: strength, flashColor: color, duration }),
    };
  }

  /**
   * Cast `hero`'s spell at `tier` (1..maxTier). Resolves when the spell's choreography finishes.
   * With the book already loaded (the normal case: preloaded on spawn) this starts synchronously, so the
   * magicCast event lands on the calling tick; otherwise the load is game.track()ed.
   */
  cast(hero, tier) {
    const def = hero.def && hero.def.magic;
    if (!def || tier <= 0) return Promise.resolve();
    const id = def.spell || hero.typeId;
    const book = registries.spells.get(id);
    if (book) return this._run(hero, def, book, tier);
    return this.game.track(this.preload([id]).then(([b]) => this._run(hero, def, b, tier)));
  }

  async _run(hero, def, book, tier) {
    const t = Math.min(tier, book ? book.maxTier || tier : tier);
    this.game.bus.emit(EV.MAGIC_CAST, { hero, tier: t, spell: def.spell, damage: tierDamage(t) });
    this.active = { hero, tier: t };
    try {
      if (book && book.cast) await book.cast(this.ctx(hero, t), hero, t);
    } catch (e) { reportError(`spell:${def.spell}`, e); }
    this.active = null;
    this.game.bus.emit(EV.MAGIC_END, { hero, tier: t });
  }

  update() {}

  render(alpha, frameDt) {
    // World darkening envelope for cinematic casts (ease in 0.15 s, hold, ease out 0.3 s).
    const d = this._dark;
    const r = this.game.renderer;
    if (!r) return;
    if (d.dur > 0) {
      d.t += frameDt;
      const tin = Math.min(1, d.t / 0.15), tout = d.t > d.dur ? Math.max(0, 1 - (d.t - d.dur) / 0.3) : 1;
      r.exposureMul = 1 - d.amount * tin * tout;
      if (d.t > d.dur + 0.3) { d.dur = 0; r.exposureMul = 1; }
    }
  }
}
