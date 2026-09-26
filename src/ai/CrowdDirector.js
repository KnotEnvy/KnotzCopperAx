// CrowdDirector (game.ai.director): the SoR4-style crowd brain above the per-enemy behaviours.
//   - co-op target splitting: engaged enemies are balanced across living heroes (sticky; re-evaluated every 15 ticks)
//   - surround / flank slots: each hero has slots on BOTH sides and in depth; enemies take the cheapest free slot
//     (no walking through the hero to reach the far side), token holders get the near slots
//   - combo pressure: damage a hero deals raises that hero's pressure → the crowd's aggression and token cap rise
//     (they try to break the combo); a hit on the hero vents it
//   - thrown-ally reactions: allies in the flight path of a thrown enemy dodge aside in depth or brace
//   - anti-stunlock limit and difficulty scaling (tokens, reaction time, aggression)
//   - SHARED PRESSURE CAP per hero (r2): every type's strike budget is tuned alone, so a mixed elite crowd (knight +
//     skeleton + viper + marauders) used to stack up. Now (a) token holders' summed def.threat ≤ cfg.threatCap and at
//     most cfg.eliteCap elites (threat ≥ 1.5) hold a token / swing at one hero at once, and (b) a damage-rate governor
//     (rolling ~10 s window vs cfg.dmgPerMin) stretches the strike gap while a hero is taking more than the budget.
//   - retreat budget (at most one hurt foe backs off per hero at a time) and shared group state (Brute Brothers)
// API used by behaviours (src/ai/_kit.js wraps it):
//   director.targetFor(e) · director.slotFor(e, t) → { side, dz, ring } · director.aggression(e, t, base)
//   director.reaction(ticks) · director.tokenCap(t) · director.stunLimit(e) · director.pressure(t)
//   director.requestRetreat(e, t, ticks) → bool · director.group(name) → shared object
// Events: 'ai:react' { actor, order: 'dodge'|'brace', from }
import { EV } from '../core/EventBus.js';

export const DIFFICULTY = {
  easy: { tokens: 1, tokenHold: 130, reaction: 1.35, aggro: 0.8, stunLimit: 14, dodge: 0.25, brace: 0.35, strikeGap: 130, pressureToken: false, threatCap: 2, eliteCap: 1, dmgPerMin: 42 },
  normal: { tokens: 2, tokenHold: 150, reaction: 1.0, aggro: 1.0, stunLimit: 10, dodge: 0.45, brace: 0.35, strikeGap: 96, pressureToken: false, threatCap: 3, eliteCap: 1, dmgPerMin: 60 },
  hard: { tokens: 3, tokenHold: 170, reaction: 0.75, aggro: 1.2, stunLimit: 8, dodge: 0.6, brace: 0.3, strikeGap: 60, pressureToken: true, threatCap: 4.5, eliteCap: 2, dmgPerMin: 100 },
};

const ELITE = 1.5;   // threat at/above which an enemy counts as an elite for cfg.eliteCap
const HEAT_TAU = 10; // s — damage-rate governor window
const HEAT_CEIL = 1.2; // heat at/above which new strikes on that hero are held (chains too: Enemy.js)

// Slot table: side (±1 = right/left of the hero), dz (depth offset), ring (spacing multiplier). Near slots first.
const SLOTS = [
  { side: 1, dz: 0, ring: 1 }, { side: -1, dz: 0, ring: 1 },
  { side: 1, dz: -1.15, ring: 1.05 }, { side: -1, dz: 1.15, ring: 1.05 },
  { side: -1, dz: -1.2, ring: 1.1 }, { side: 1, dz: 1.2, ring: 1.1 },
  { side: 1, dz: 0.3, ring: 1.75 }, { side: -1, dz: -0.3, ring: 1.75 },
  { side: 1, dz: -1.6, ring: 1.9 }, { side: -1, dz: 1.6, ring: 1.9 },
];

export class CrowdDirector {
  constructor(game, ai, cfg = DIFFICULTY.normal) {
    this.game = game;
    this.ai = ai;
    this.cfg = cfg;
    this._pressure = new Map();
    this.groups = new Map();
    this.retreats = new Map(); // heroId → { id, until }
    this.flying = [];
    this.stats = { reacts: 0, dodges: 0, braces: 0, breakouts: 0, blocks: 0, telegraphs: 0 };
    const bus = game.bus;
    this.scope = bus.scope ? bus.scope() : bus;
    this.scope.on(EV.HIT, (ev) => {
      const a = ev.attacker, t = ev.target;
      if (!a || !t) return;
      if (a.kind === 'hero' && t.team === 'enemies' && !ev.blocked) this._pressure.set(a.id, Math.min(80, (this._pressure.get(a.id) || 0) + (ev.damage || 0)));
      if (t.kind === 'hero') this._pressure.set(t.id, (this._pressure.get(t.id) || 0) * 0.4);
      // Rider jump-slash (GA): an enemy hit flagged `dismount` knocks a mounted hero off its beast (Mount API).
      if (a.team === 'enemies' && ev.hit && ev.hit.dismount && !ev.blocked && t.mountedOn && t.mountedOn.dismount) {
        try { t.mountedOn.dismount({ knocked: true }); } catch (e) { /* mounts specialist owns the rules */ }
      }
    });
    this.lastStrike = new Map();
    this._heat = new Map(); // heroId → decayed recent damage taken (τ = HEAT_TAU s)
    this.scope.on(EV.HIT, (ev) => {
      const a = ev.attacker, t = ev.target;
      if (a && t && t.kind === 'hero' && a.team === 'enemies' && !ev.blocked) { this._heat.set(t.id, (this._heat.get(t.id) || 0) + (ev.damage || 0)); this.stats.heatPeak = Math.max(this.stats.heatPeak || 0, this.heat(t)); }
    });
    this.scope.on(EV.ATTACK_START, (ev) => {
      const a = ev.actor;
      if (a && a.team === 'enemies' && a.kind !== 'boss' && a.target && a.target.kind === 'hero') this.lastStrike.set(a.target.id, { tick: game.tick, w: (a.def && a.def.strikeWeight) || 1 });
    });
    this.scope.on(EV.THROW, (ev) => { if (ev.victim && ev.victim.team === 'enemies') this.flying.push({ v: ev.victim, reacted: new Set(), t: game.tick }); });
    this.scope.on('ai:breakout', () => this.stats.breakouts++);
    this.scope.on('ai:block', () => this.stats.blocks++);
    this.scope.on('ai:telegraph', () => this.stats.telegraphs++);
  }

  reset() { this._heat.clear(); this._pressure.clear(); this.groups.clear(); this.retreats.clear(); this.flying.length = 0; }

  heroes() { return this.game.world.query({ kind: 'hero' }).filter((h) => h.alive && !(h.fsm && h.fsm.is('dead'))); }
  engaged() { return this.game.world.query({ team: 'enemies' }).filter((e) => e.alive && e.brain && !(e.def && e.def.passive) && e.kind !== 'boss'); }

  pressure(t) { return t ? this._pressure.get(t.id) || 0 : 0; }
  aggression(e, t, base = 0.6) { return Math.min(1.25, base * this.cfg.aggro * (1 + Math.min(0.5, this.pressure(t) / 40))); }
  reaction(ticks) { return Math.max(2, Math.round(ticks * this.cfg.reaction)); }
  tokenCap(t) { return Math.min(4, this.cfg.tokens + (this.cfg.pressureToken && this.pressure(t) > 22 ? 1 : 0)); }
  /** Threat of one enemy (def.threat; grunts 1, elite ranks +0.5). ≥ ELITE counts against cfg.eliteCap. */
  threatOf(e) { return ((e && e.def && e.def.threat) || 1) + (e && e.eliteLevel ? 0.5 : 0); }
  isElite(e) { return this.threatOf(e) >= ELITE; }
  /** Recent damage heat vs the difficulty's damage budget: 1 = on budget, >1 = hero is being over-pressured. */
  heat(t) { return t ? (this._heat.get(t.id) || 0) / (this.cfg.dmgPerMin / 60 * HEAT_TAU) : 0; }
  /** Enemies (other than `except`) currently mid-swing on hero t. */
  swinging(t, except) {
    const out = [];
    for (const o of this.engaged()) if (o !== except && o.target === t && o.fsm && o.fsm.is('attack')) out.push(o);
    return out;
  }
  /** Token veto (AttackTokenDirector.canGrant): shared threat + elite caps over holders and live swingers. */
  canGrant(e, t, holders) {
    const w = this.game.world, seen = new Set();
    let sum = 0, elites = 0, n = 0;
    const add = (o) => { if (!o || o === e || seen.has(o.id)) return; seen.add(o.id); n++; sum += this.threatOf(o); if (this.isElite(o)) elites++; };
    if (holders) for (const id of holders.keys()) add(w.byId.get(id));
    for (const o of this.swinging(t, e)) add(o);
    if (!n) return true; // the first attacker is always allowed (a lone ogre still fights)
    if (this.isElite(e) && elites >= this.cfg.eliteCap) { this.stats.eliteHolds = (this.stats.eliteHolds || 0) + 1; return false; }
    if (sum + this.threatOf(e) > this.cfg.threatCap) { this.stats.threatHolds = (this.stats.threatHolds || 0) + 1; return false; }
    return true;
  }
  /** Strike budget: minimum ticks between enemy attack starts on one hero (a punish window halves it). Passing the
   *  striker `e` also applies the elite concurrency cap (so token-free specials — dashes, leaps — obey it too). */
  canStrike(t, punish = false, e = null) {
    if (!t) return false;
    const last = this.lastStrike.get(t.id) || { tick: -9999, w: 1 };
    // Damage-rate governor: over budget → the gap stretches (up to ×3); a punish window no longer halves it.
    const h = this.heat(t), gov = h > 1 ? Math.min(3, h * h) : 1;
    // A heavy hitter's swing (knight, ogre: def.strikeWeight) buys the hero a longer breather before the next one.
    const gap = this.cfg.strikeGap * last.w * gov * (punish && h <= 1 ? 0.5 : 1) * (1 - Math.min(0.3, this.pressure(t) / 120));
    if (this.game.tick - last.tick < gap) return false;
    // Hard ceiling: well over the damage budget → nobody starts a new strike on this hero until the heat vents.
    if (h >= HEAT_CEIL) { this.stats.heatHolds = (this.stats.heatHolds || 0) + 1; return false; }
    if (e && this.isElite(e)) {
      let elites = 0;
      for (const o of this.swinging(t, e)) if (this.isElite(o)) elites++;
      if (elites >= this.cfg.eliteCap) return false;
    }
    return true;
  }
  stunLimit(e) { return this.cfg.stunLimit + (e && e.def && e.def.stunBonus ? e.def.stunBonus : 0); }
  group(name) { let g = this.groups.get(name); if (!g) this.groups.set(name, (g = { members: [] })); return g; }

  targetFor(e) {
    const t = e.aiTarget;
    if (t && t.alive && !t.removed && !(t.fsm && t.fsm.is('dead'))) return t;
    const hs = this.heroes();
    if (!hs.length) return null;
    let best = hs[0], bd = Infinity;
    for (const h of hs) { const d = Math.abs(h.pos.x - e.pos.x) + Math.abs(h.pos.z - e.pos.z) * 0.5; if (d < bd) { bd = d; best = h; } }
    e.aiTarget = best;
    return best;
  }

  slotFor(e) { return e.aiSlot || { side: Math.sign(e.pos.x - (e.aiTarget ? e.aiTarget.pos.x : 0)) || 1, dz: 0, ring: 1 }; }

  requestRetreat(e, t, ticks = 90) {
    if (!t) return false;
    const r = this.retreats.get(t.id);
    if (r && r.id !== e.id && r.until > this.game.tick && this.game.world.byId.get(r.id)) return false;
    this.retreats.set(t.id, { id: e.id, until: this.game.tick + ticks });
    return true;
  }

  update() {
    const g = this.game;
    const hd = Math.exp(-1 / (60 * HEAT_TAU));
    for (const [k, v] of this._heat) { const n = v * hd; if (n < 0.2) this._heat.delete(k); else this._heat.set(k, n); }
    for (const [k, v] of this._pressure) { const n = v * 0.985; if (n < 0.5) this._pressure.delete(k); else this._pressure.set(k, n); }
    if (g.tick % 15 === 0) this.assign();
    this.reactToThrows();
  }

  /** Co-op split + slot assignment. */
  assign() {
    const g = this.game, hs = this.heroes(), es = this.engaged();
    if (!hs.length) return;
    const dist = (e, h) => Math.abs(h.pos.x - e.pos.x) + Math.abs(h.pos.z - e.pos.z) * 0.5;
    const by = new Map(hs.map((h) => [h.id, []]));
    for (const e of es) {
      let t = e.aiTarget && by.has(e.aiTarget.id) ? e.aiTarget : null;
      if (!t) { t = hs[0]; for (const h of hs) if (dist(e, h) < dist(e, t)) t = h; }
      e.aiTarget = t; by.get(t.id).push(e);
    }
    // Balance: while one hero has ≥ 2 more attackers than another, hand over the one that is relatively closest.
    if (hs.length > 1) {
      for (let guard = 0; guard < 8; guard++) {
        const sorted = [...by.entries()].sort((a, b) => b[1].length - a[1].length);
        const [hiId, hiL] = sorted[0], [loId, loL] = sorted[sorted.length - 1];
        if (hiL.length - loL.length < 2) break;
        const lo = g.world.byId.get(loId), hi = g.world.byId.get(hiId);
        hiL.sort((a, b) => (dist(a, lo) - dist(a, hi)) - (dist(b, lo) - dist(b, hi)));
        const mv = hiL.shift(); loL.push(mv); mv.aiTarget = lo;
      }
    }
    // Slots: token holders first, then nearest; cost = distance to the slot point + a crossing penalty.
    const tk = this.ai.tokens;
    for (const [hid, list] of by) {
      const h = g.world.byId.get(hid);
      list.sort((a, b) => ((tk && tk.has(b)) - (tk && tk.has(a))) || dist(a, h) - dist(b, h));
      const used = new Set();
      for (const e of list) {
        const sp = (e.def.ai && e.def.ai.spacing) || 2.2;
        let best = 0, bc = Infinity;
        SLOTS.forEach((s, i) => {
          if (used.has(i)) return;
          const px = h.pos.x + s.side * sp * s.ring, pz = h.pos.z + s.dz;
          const cross = Math.sign(e.pos.x - h.pos.x) !== s.side && Math.abs(e.pos.x - h.pos.x) > 0.6 ? 3.2 : 0;
          const c = Math.hypot(px - e.pos.x, (pz - e.pos.z) * 1.3) + cross + i * 0.25;
          if (c < bc) { bc = c; best = i; }
        });
        used.add(best);
        e.aiSlot = SLOTS[best];
      }
    }
  }

  /** Allies in a thrown enemy's flight path dodge aside in depth or brace for the impact. */
  reactToThrows() {
    const g = this.game;
    this.flying = this.flying.filter((f) => f.v && !f.v.removed && f.v.fsm.is('thrown') && g.tick - f.t < 90);
    for (const f of this.flying) {
      const v = f.v, dir = Math.sign(v.vel.x) || 1;
      for (const e of this.engaged()) {
        if (e === v || f.reacted.has(e.id) || !e.controllable) continue;
        const ahead = (e.pos.x - v.pos.x) * dir;
        if (ahead < 0.6 || ahead > 5.5 || Math.abs(e.pos.z - v.pos.z) > 0.8) continue;
        f.reacted.add(e.id);
        const agile = (e.def.ai && e.def.ai.agility) ?? 1;
        const r = g.rng.next ? g.rng.next() : g.rng.range(0, 1);
        let order = r < this.cfg.dodge * agile ? 'dodge' : r < this.cfg.dodge * agile + this.cfg.brace ? 'brace' : null;
        if (!order) continue;
        if (e.def.cannotDodge && order === 'dodge') order = 'brace';
        if (e.brain && e.brain.react && e.brain.react(order, { from: v }) === true) { /* brain handled it */ }
        else if (order === 'dodge') {
          const side = e.pos.z > v.pos.z ? 1 : -1;
          e.pause(16, { anim: 'sidestep', vz: side * 6.5, face: false });
        } else { e.braced = 40; e.pause(22, { anim: 'blocked', face: false }); e.faceToward(v); }
        this.stats.reacts++; if (order === 'dodge') this.stats.dodges++; else this.stats.braces++;
        g.bus.emit('ai:react', { actor: e, order, from: v });
      }
    }
  }

  dispose() { if (this.scope && this.scope.dispose) this.scope.dispose(); }
}
