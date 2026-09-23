// MagicSystem (game.magic): casts a hero's spell book (src/magic/spells/<def.magic.spell>.js) at a tier.
//
//   await game.magic.cast(hero, tier)
//
// Spell book module (default export):
//   { id, element, maxTier, tiers?: { [n]: { name } }, preload?(ctx), cast(ctx, hero, tier) → Promise }
// ctx (SpellContext) gives choreography helpers so spell files stay declarative:
//   ctx.game, ctx.vfx, ctx.camera, ctx.combat, ctx.bus, ctx.rng
//   ctx.wait(ticks) · ctx.enemies({ onScreen:true }) · ctx.hitAll(hitData, filter?) · ctx.hit(target, hitData)
//   ctx.drama(opts) → handle (camera pull-back; see CameraRig.drama) · ctx.darken(amount, seconds) (world dim)
//   ctx.slowmo(scale, hold) · ctx.shake(t) · ctx.flash({ color, strength, duration })
import { registries } from '../core/registries.js';
import { EV } from '../core/EventBus.js';
import { reportError } from '../core/log.js';

export class MagicSystem {
  constructor(game) {
    this.game = game;
    this.name = 'magic';
    this.order = 45;
    this.active = null;
    this._dark = { t: 0, dur: 0, amount: 0 };
  }

  async preload(ids) {
    for (const id of ids) { const s = await registries.spells.load(id); if (s && s.preload) try { await s.preload(this.ctx()); } catch (e) { reportError(`spell:${id}.preload`, e); } }
  }

  ctx(hero = null) {
    const g = this.game;
    return {
      game: g, hero, vfx: g.vfx, camera: g.cameraRig, combat: g.combat, bus: g.bus, rng: g.fxRng,
      wait: (ticks) => g.wait(ticks),
      enemies: ({ onScreen = true } = {}) => {
        const list = g.world.query({ team: 'enemies', filter: (e) => e.hurtable !== false });
        if (!onScreen || !g.cameraRig) return list;
        const r = g.cameraRig.visibleRange();
        return list.filter((e) => e.pos.x > r.xMin - 0.5 && e.pos.x < r.xMax + 0.5);
      },
      hit: (target, hitData) => g.combat && g.combat.applyHit(hero, target, { level: 'magic', ...hitData }),
      hitAll: (hitData, filter = null) => {
        let n = 0;
        for (const e of this.ctx(hero).enemies()) if ((!filter || filter(e)) && g.combat && g.combat.applyHit(hero, e, { level: 'magic', ...hitData })) n++;
        return n;
      },
      drama: (opts) => (g.cameraRig ? g.cameraRig.drama(opts) : { release() {} }),
      darken: (amount = 0.45, seconds = 1) => { this._dark = { t: 0, dur: seconds, amount }; },
      slowmo: (scale, hold) => g.slowmo(scale, hold),
      shake: (t) => g.cameraRig && g.cameraRig.shake(t),
      flash: ({ color = '#ffffff', strength = 0.6, duration = 0.3 } = {}) => g.renderer && g.renderer.post && g.renderer.post.pulse({ flash: strength, flashColor: color, duration }),
    };
  }

  /** Cast `hero`'s spell at `tier` (1..maxTier). Resolves when the spell's choreography finishes. */
  async cast(hero, tier) {
    const def = hero.def && hero.def.magic;
    if (!def || tier <= 0) return;
    const book = await registries.spells.load(def.spell || hero.typeId);
    const t = Math.min(tier, book ? book.maxTier || tier : tier);
    this.game.bus.emit(EV.MAGIC_CAST, { hero, tier: t, spell: def.spell });
    this.active = { hero, tier: t };
    try {
      if (book && book.cast) await book.cast(this.ctx(hero), hero, t);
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
