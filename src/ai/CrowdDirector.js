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
//   - TANK PRIORITY (r3): tanks (def.tank or threat ≥ 2.5: knight, ogre) used to starve behind the caps (a knight
//     swung ~4× per 40 s in a mixed crowd). A tank that has wanted a token for STARVE ticks may pre-empt a
//     non-swinging lower-threat holder, ignores the threat cap (not a swinging elite), and RESERVES the hero's next
//     strike (others hold their swing until the tank commits or RESERVE ticks pass). Every hit still telegraphs.
//   - CONTACT SPACING (r4): critic saw attackers pile onto one spot on one side while others parked at the frame
//     edge. Now (a) the 2nd token holder on a hero is always given the opposite side (attackSide), a 3rd takes a
//     depth-offset lane, (b) every enemy steers away from allies inside STEER m (steer) and a hard belt-plane
//     constraint keeps foes ≥ SEP m apart (a mid-swing striker is the anchor, the other one yields), (c) slots that
//     fall outside the camera view are penalised and circlers keep drifting in depth instead of parking.
//   - SCREEN-X LANES (r5): under the side camera two foes at the same x but different depth merge into one blob, and
//     a foe in the hero's own column hides behind / in front of him. Now (a) the waiting slots on each side sit on
//     DISTINCT x rings (depth-lane slots are also further out in x, never straight behind a front-row foe), (b) a 3rd
//     attacker on a busy flank queues one lane (>= XSEP) behind the foe already there instead of stacking in depth,
//     (c) steer() repels allies inside the same x lane at ANY visible depth and keeps foes out of a hero's column,
//     (d) separate() adds a soft x-lane push (swinging foe / token holder anchors, the waiting one yields outward),
//     (e) an attacker only strikes from a spot whose x lane is free (laneFree).
//   - DEPTH ROWS (r8): the critic saw 8+ foes on ONE screen row (feet within ~45 px, a conga line, same-colour foes
//     fusing, hero not findable). Slots now carry a row: `m` = the hero's row (strikers), `a` / `b` = two waiting rows at
//     the band's front / back edges (rows(hero)), so the crowd stands in three bands ≥ 2 m apart in depth; waiters are
//     spread over the rows (rowBal / rowMid / rowStick), the lane hand-out runs per row, ZVIS 2.5 (bodies on other rows are
//     separate silhouettes), entryLane fans a wave's arrivals over the rows. e.aiSlot.z = the absolute row z.
//   - WING (r8): the second arrival while someone fights the hero and a token is free rushes in like the vanguard (from the
//     opposite edge when the hero is < 12 m from it); vanguard / wing stay committed while the hero is down and swing when
//     he can act. eliteCap counts only threat ≥ 1.8 (knights, ogres): skeletons / vipers no longer share one elite slot.
//   - retreat budget (at most one hurt foe backs off per hero at a time) and shared group state (Brute Brothers)
// API used by behaviours (src/ai/_kit.js wraps it):
//   director.targetFor(e) · director.slotFor(e, t) → { side, dz, ring } · director.aggression(e, t, base)
//   director.reaction(ticks) · director.tokenCap(t) · director.stunLimit(e) · director.pressure(t)
//   director.requestRetreat(e, t, ticks) → bool · director.group(name) → shared object
// Events: 'ai:react' { actor, order: 'dodge'|'brace', from }
import { EV } from '../core/EventBus.js';
import { viewRange } from './_kit.js';

export const DIFFICULTY = {
  easy: { tokens: 1, tokenHold: 130, reaction: 1.35, aggro: 0.8, stunLimit: 14, dodge: 0.25, brace: 0.35, strikeGap: 130, pressureToken: false, threatCap: 2, eliteCap: 1, dmgPerMin: 42 },
  normal: { tokens: 2, tokenHold: 150, reaction: 1.0, aggro: 1.0, stunLimit: 10, dodge: 0.45, brace: 0.35, strikeGap: 88, pressureToken: false, threatCap: 3, eliteCap: 1, dmgPerMin: 46 }, // r8: strike gap 96→88 (more attack starts), dmgPerMin 60→46 (skeletons / vipers attack now: 40 s runs measured 55–90 dmg per hero-min at 52) (the heat governor keeps damage in budget; threatCap 3.5 measured hot: knight + grunt pairs)
  hard: { tokens: 3, tokenHold: 170, reaction: 0.75, aggro: 1.2, stunLimit: 8, dodge: 0.6, brace: 0.3, strikeGap: 60, pressureToken: true, threatCap: 4.5, eliteCap: 2, dmgPerMin: 100 },
};

const ELITE = 1.8;   // threat at/above which an enemy counts as an elite for cfg.eliteCap (r8: was 1.5 — skeleton / viper / elite marauders all shared ONE elite slot and starved: 2 skeleton attacks in 40 s; they still count in the threatCap sum)
const HEAT_TAU = 10; // s — damage-rate governor window
const HEAT_CEIL = 1.2;
const TANK = 2.5;     // threat at/above which an enemy is a tank (token priority)
const STARVE = 80;    // ticks a tank may be denied a token before it gets priority
const RESERVE = 110;  // ticks a starved tank's granted strike stays reserved // heat at/above which new strikes on that hero are held (chains too: Enemy.js)

const SEP = 1.15;   // m — hard minimum spacing between two grounded foes (belt plane, euclidean)
const DZW = 0.85;   // depth weight (<1: foes need MORE room in depth — depth-stacked foes overlap on screen)
const STEER = 1.8;  // m — radius of the soft ally-avoidance steering
const XSEP = 0.95;  // m: screen-x lane, two visible foes want at least this much x between them at any depth
const ZVIS = 2.5;   // m: depth window inside which two bodies overlap on screen (side camera). r8: was 3.4; rows sit ≥ 2.5 m apart, bodies on different rows are separate silhouettes
const HCOL = 0.75;  // m: a hero's own screen column, waiting / walking foes keep out of it
const VIEWPAD = 1.5; // m: r6, waiting goals stay this far inside the frame edge (was 2.0: packed the outer lanes together)
const WAITX = 2.0;  // m: r6, waiting foes stand at least this far (screen x) from any hero: the strike columns at ~1.1 m stay clear
const ENTRY_GAP = 1.1; // m: r5b, distinct arrival x between entering foes and every other visible body
const SLIDE_MODES = ['circle', 'retreat', 'keep']; // r5b: brain modes that may be slid sideways out of a shared screen column
const NOPUSH = ['thrown', 'grabbed', 'clinch', 'bones', 'rise', 'dead'];

// Slot table: side (±1 = right/left of the hero), row (depth row, see rows()), ring (spacing multiplier). Near slots first.
// r5: every slot on one side has its own x ring (~0.95 m apart at spacing 2.2) so depth lanes never share a column.
// r8 DEPTH ROWS: the two strike slots sit on the hero's own row ('m'); every waiting slot sits on row 'a' or 'b', the
// two waiting rows rows() spreads ≥ ROW_GAP m away from it (front/back across the walkable band), so a crowd of eight
// stands in three readable bands on screen instead of one conga line. `dz` (resolved per hero in assign()) is the
// depth offset the rest of the AI reads (lane pass, kit circle goal).
const ROW_GAP = 2.3;  // m: depth between the hero's row and a waiting row (and between the two waiting rows when the band allows)
const SLOTS = [
  { side: 1, row: 'm', ring: 1 }, { side: -1, row: 'm', ring: 1 },
  { side: 1, row: 'a', ring: 1.43 }, { side: -1, row: 'b', ring: 1.43 },
  { side: -1, row: 'a', ring: 1.86 }, { side: 1, row: 'b', ring: 1.86 },
  { side: 1, row: 'a', ring: 2.3 }, { side: -1, row: 'b', ring: 2.3 },
  { side: -1, row: 'a', ring: 2.75 }, { side: 1, row: 'b', ring: 2.75 },
  { side: 1, row: 'm', ring: 2.3 }, { side: -1, row: 'm', ring: 2.3 },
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
    this._lastGo = new Map(); // enemy id → tick of its last attack start (front-row hand-over fairness)
    this._want = new Map();    // tank id → tick it first asked for a token and was refused
    this._reserve = new Map(); // heroId → { id, until } strike reserved for a starved tank
    this._heat = new Map(); // heroId → decayed recent damage taken (τ = HEAT_TAU s)
    this.scope.on(EV.HIT, (ev) => {
      const a = ev.attacker, t = ev.target;
      if (a && t && t.kind === 'hero' && a.team === 'enemies' && !ev.blocked) { this._heat.set(t.id, (this._heat.get(t.id) || 0) + (ev.damage || 0)); this.stats.heatPeak = Math.max(this.stats.heatPeak || 0, this.heat(t)); }
    });
    this.scope.on(EV.ATTACK_START, (ev) => {
      const a = ev.actor;
      if (a && a.team === 'enemies' && a.kind !== 'boss' && a.target && a.target.kind === 'hero') {
        this.lastStrike.set(a.target.id, { tick: game.tick, w: (a.def && a.def.strikeWeight) || 1 });
        this._lastGo.set(a.id, game.tick);
        const r = this._reserve.get(a.target.id);
        if (r && r.id === a.id) this._reserve.delete(a.target.id);
      }
    });
    this.scope.on(EV.THROW, (ev) => { if (ev.victim && ev.victim.team === 'enemies') this.flying.push({ v: ev.victim, reacted: new Set(), t: game.tick }); });
    this.scope.on('ai:breakout', () => this.stats.breakouts++);
    this.scope.on('ai:block', () => this.stats.blocks++);
    this.scope.on('ai:telegraph', () => this.stats.telegraphs++);
  }

  reset() { if (this._rowSt) this._rowSt.clear(); this._lastGo.clear(); this._want.clear(); this._reserve.clear(); this._heat.clear(); this._pressure.clear(); this.groups.clear(); this.retreats.clear(); this.flying.length = 0; }

  heroes() { return this.game.world.query({ kind: 'hero' }).filter((h) => h.alive && !(h.fsm && h.fsm.is('dead'))); }
  engaged() { return this.game.world.query({ team: 'enemies' }).filter((e) => e.alive && e.brain && !(e.def && e.def.passive) && e.kind !== 'boss'); }

  pressure(t) { return t ? this._pressure.get(t.id) || 0 : 0; }
  aggression(e, t, base = 0.6) { return Math.min(1.25, base * this.cfg.aggro * (1 + Math.min(0.5, this.pressure(t) / 40))); }
  reaction(ticks) { return Math.max(2, Math.round(ticks * this.cfg.reaction)); }
  tokenCap(t) { return Math.min(4, this.cfg.tokens + (this.cfg.pressureToken && this.pressure(t) > 22 ? 1 : 0)); }
  /** Threat of one enemy (def.threat; grunts 1, elite ranks +0.5). ≥ ELITE counts against cfg.eliteCap. */
  threatOf(e) { return ((e && e.def && e.def.threat) || 1) + (e && e.eliteLevel ? 0.5 : 0); }
  isElite(e) { return this.threatOf(e) >= ELITE; }
  isTank(e) { return !!(e && e.def && (e.def.tank || (e.def.threat || 0) >= TANK)); }
  /** A tank that has been refused a token for STARVE ticks (it gets priority). */
  starved(e) { const w = this._want.get(e.id); return w !== undefined && this.game.tick - w >= STARVE; }
  _refuse(e) { if (this.isTank(e) && !this._want.has(e.id)) this._want.set(e.id, this.game.tick); return false; }
  _granted(e, t) {
    if (this.isTank(e) && this.starved(e)) { this._reserve.set(t.id, { id: e.id, until: this.game.tick + RESERVE }); this.stats.tankPriority = (this.stats.tankPriority || 0) + 1; }
    this._want.delete(e.id);
    return true;
  }
  /** Token cap full: a starved tank bumps the lowest-threat holder that isn't mid-swing (AttackTokenDirector hook). */
  preempt(e, t, holders) {
    if (!this.isTank(e) || !this.starved(e)) { this._refuse(e); return null; }
    let best = null, bt = Infinity;
    for (const id of holders.keys()) {
      const o = this.game.world.byId.get(id);
      if (!o || this.isTank(o) || (o.fsm && o.fsm.is('attack'))) continue;
      const th = this.threatOf(o);
      if (th < bt) { bt = th; best = id; }
    }
    return best;
  }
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
    if (!n) return this._granted(e, t); // the first attacker is always allowed (a lone ogre still fights)
    if (this.isTank(e) && this.starved(e)) {
      // Priority: only another elite actually mid-swing on this hero keeps a starved tank waiting.
      for (const o of this.swinging(t, e)) if (this.isElite(o)) return false;
      return this._granted(e, t);
    }
    if (this.isElite(e) && elites >= this.cfg.eliteCap) { this.stats.eliteHolds = (this.stats.eliteHolds || 0) + 1; return this._refuse(e); }
    if (sum + this.threatOf(e) > this.cfg.threatCap) { this.stats.threatHolds = (this.stats.threatHolds || 0) + 1; return this._refuse(e); }
    return this._granted(e, t);
  }
  /** Strike budget: minimum ticks between enemy attack starts on one hero (a punish window halves it). Passing the
   *  striker `e` also applies the elite concurrency cap (so token-free specials — dashes, leaps — obey it too). */
  canStrike(t, punish = false, e = null) {
    if (!t) return false;
    const last = this.lastStrike.get(t.id) || { tick: -9999, w: 1 };
    // Damage-rate governor: over budget → the gap stretches (up to ×3); a punish window no longer halves it.
    const h = this.heat(t), gov = h > 1 ? Math.min(3, h * h) : 1;
    // A heavy hitter's swing (knight, ogre: def.strikeWeight) buys the hero a longer breather before the next one.
    // r4: surround makes back-side strikes common; an elite striking from behind the hero waits a little longer
    // (flanking stays a threat, but a pincer of heavies doesn't turn into free back hits).
    const back = e && this.isElite(e) && Math.sign(e.pos.x - t.pos.x) === -(t.facing || 1) ? 1.35 : 1;
    // r8: co-op has two heroes soaking the crowd (twice the attack starts at the same per-hero gap): a wider gap keeps a 2P run in budget
    const gap = this.cfg.strikeGap * (this._nh > 1 ? 1.2 : 1) * last.w * gov * back * (punish && h <= 1 ? 0.5 : 1) * (1 - Math.min(0.3, this.pressure(t) / 120));
    if (this.game.tick - last.tick < gap) return false;
    // A starved tank's reserved strike: everybody else holds their swing until it commits (or the hold lapses).
    const r = this._reserve.get(t.id);
    if (r && e && r.id !== e.id) {
      const o = this.game.world.byId.get(r.id);
      if (o && o.alive && !o.removed && this.game.tick < r.until && !(o.fsm && o.fsm.tagged && o.fsm.tagged('stunned'))) return false;
      this._reserve.delete(t.id);
    }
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

  /** r8 depth rows for hero h. The hero's own row `m` is where the strikers stand; the two WAITING rows `a` / `b` use
   *  the whole walkable band: with room on both sides they sit at the band's back and front edges (≥ 2 m from the
   *  hero row, ~4.5 m from each other in stage 1), so a crowd of eight stands in three bands on screen instead of one
   *  conga line. A hero at the near/far edge of the band gets both rows on the roomy side (a nearer, b at the far
   *  edge). Rows are absolute z (they don't follow every hero step) slewed 0.4 m per assign when the layout changes.
   *  → { m: 0, a: dz, b: dz, az, bz }: dz relative to the hero (what slots store), az / bz the absolute row z. */
  rows(h) {
    const band = this.game.world.band || { zMin: -3, zMax: 3 };
    const lo = band.zMin + 0.25, hi = band.zMax - 0.25, z = Math.max(lo, Math.min(hi, h.pos.z));
    const up = hi - z, dn = z - lo, T = this.rowMin ?? 1.0;
    const st = (this._rowSt = this._rowSt || new Map()).get(h.id) || { mode: 'both', a: z, b: z, init: false };
    // layout with hysteresis (±0.25 m): both = one row at each band edge, back / front = the hero hugs an edge, so
    // both rows go on the roomy side (a half-way, b at the far edge)
    let mode = st.mode;
    if (mode === 'both') { if (up < T) mode = 'back'; else if (dn < T) mode = 'front'; }
    else if (up >= T + 0.25 && dn >= T + 0.25) mode = 'both';
    else if (mode === 'back' && dn < T) mode = up > dn ? 'front' : 'back';
    else if (mode === 'front' && up < T) mode = dn > up ? 'back' : 'front';
    let a, b;
    if (this.noRows) { a = z + 1.1; b = z - 1.1; } // A/B: r7 layout (±1.1 m)
    else if (mode === 'both') { a = hi; b = lo; }
    else if (mode === 'back') { b = lo; a = z - Math.max(1.5, dn / 2); }
    else { b = hi; a = z + Math.max(1.5, up / 2); }
    if (!st.init) { st.a = a; st.b = b; st.init = true; }
    else { st.a += Math.max(-0.4, Math.min(0.4, a - st.a)); st.b += Math.max(-0.4, Math.min(0.4, b - st.b)); }
    st.mode = mode; st.tick = this.game.tick;
    this._rowSt.set(h.id, st);
    return { m: 0, a: st.a - h.pos.z, b: st.b - h.pos.z, az: st.a, bz: st.b };
  }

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
    this.separate();
    if (g.tick % 60 === 0) for (const id of this._want.keys()) { const o = g.world.byId.get(id); if (!o || !o.alive || o.removed) this._want.delete(id); }
    this.reactToThrows();
  }

  /** Hard spacing constraint: no two grounded foes closer than SEP m. The one mid-swing holds its ground. */
  separate() {
    const list = this.game.world.query({ team: 'enemies' }).filter((e) => e.kind !== 'boss' && e.solid !== false && e.pos.y < 0.6 && !(e.fsm && e.fsm.is(...NOPUSH)));
    let minD = Infinity;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        // Depth counts for less (DZW < 1) so two foes need extra room in depth: depth-stacked foes overlap on screen.
        let dx = b.pos.x - a.pos.x, dz = (b.pos.z - a.pos.z) * DZW;
        let d = Math.hypot(dx, dz);
        if (d >= SEP) continue;
        if (d < 1e-4) { dx = a.id < b.id ? 0.01 : -0.01; dz = 0.005; d = Math.hypot(dx, dz); }
        const nx = dx / d, nz = dz / d, fix = (SEP - d) * (d < 0.75 ? 0.9 : 0.55); // deep overlap (knocked into a mate): resolve fast
        const aa = a.fsm && a.fsm.is('attack'), ba = b.fsm && b.fsm.is('attack');
        let wa = (b.mass || 1) / ((a.mass || 1) + (b.mass || 1));
        if (aa && !ba) wa = 0.1; else if (ba && !aa) wa = 0.9;
        a.pos.x -= nx * fix * wa; a.pos.z -= nz * fix * wa / DZW;
        b.pos.x += nx * fix * (1 - wa); b.pos.z += nz * fix * (1 - wa) / DZW;
        if (d < minD) minD = d;
      }
    }
    // Screen-x lanes (r5): soft push apart in x for visible pairs sharing a column at different depths. Whoever is
    // swinging / holding a token (or nearer its hero) keeps the lane; the other yields outward from its hero.
    const tk = this.ai.tokens;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const adx = Math.abs(this.sx(b.pos.x, b.pos.z) - this.sx(a.pos.x, a.pos.z)), adz = Math.abs(b.pos.z - a.pos.z);
        if (adx >= XSEP || adz >= ZVIS || adz < 0.35) continue; // same-depth overlaps are the euclidean rule's job
        const pr = (o) => (o.fsm && o.fsm.is('attack') ? 2 : 0) + (tk && tk.has(o) ? 1 : 0);
        const pa = pr(a), pb = pr(b);
        let y = pb > pa ? a : pa > pb ? b : null;
        if (!y) { const ha = a.aiTarget || a.target, hb = b.aiTarget || b.target; y = (ha ? Math.abs(a.pos.x - ha.pos.x) : 0) >= (hb ? Math.abs(b.pos.x - hb.pos.x) : 0) ? a : b; }
        // Only a WAITING foe (circling, not crossing) is ever slid: pushing a walking attacker fights its own steering.
        // r6: a body knocked back (hitstun / knockdown) into the column of a walking attacker makes the attacker
        // side-step too (the reel passes in a beat; the fused silhouette is what the player sees).
        const reel = (o) => o.fsm && o.fsm.is('hitstun', 'knockdown');
        const busyB = (o, other) => !o.brain || !(SLIDE_MODES.includes(o.brain.mode) || (o.brain.mode === 'attack' && reel(other))) || o.aiCrossing || (o.fsm && o.fsm.is('attack', 'hitstun', 'knockdown', 'down', 'getup', 'block'));
        if (busyB(y, y === a ? b : a)) { const z = y === a ? b : a; if (busyB(z, y)) continue; y = z; } // never slide a reacting body: the other yields
        const o = y === a ? b : a, ht = y.aiTarget || y.target;
        let dir = Math.sign(y.pos.x - o.pos.x);
        if (ht && dir && Math.sign(y.pos.x - ht.pos.x) === -dir && Math.abs(y.pos.x - ht.pos.x) < 1.6) dir = -dir; // yield outward, not through the hero
        if (!dir) dir = ht ? Math.sign(y.pos.x - ht.pos.x) || 1 : 1;
        y.pos.x += dir * Math.min(reel(o) ? 0.06 : 0.035, (XSEP - adx) * (reel(o) ? 0.12 : 0.07));
        this.stats.xLanePush = (this.stats.xLanePush || 0) + 1;
      }
    }
    this.stats.minSep = Math.min(this.stats.minSep ?? Infinity, minD);
  }

  /** r5b: perspective-true screen x, in metres on the z = 0 plane. The camera is a perspective side view, so at the
   *  frame edges a body 2 m deeper sits ~0.8 m further toward the centre on screen: lanes must be judged here. */
  sx(x, z) {
    const c = this.game.cameraRig && this.game.cameraRig.camera;
    if (!c) return x;
    const cz = c.position.z, d = cz - z;
    return d > 1 ? c.position.x + (x - c.position.x) * cz / d : x;
  }

  /** r6: inverse of sx — the world x at depth z that lands on screen x s. */
  unsx(s, z) {
    const c = this.game.cameraRig && this.game.cameraRig.camera;
    if (!c) return s;
    const cz = c.position.z, d = cz - z;
    return d > 1 ? c.position.x + (s - c.position.x) * d / cz : s;
  }

  /** Soft steering: shift a movement goal away from nearby allies (so foes flow around each other, not into). */
  steer(e, gx, gz, waiting = false) {
    let sx = 0, sz = 0;
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.kind === 'boss' || o.pos.y > 0.8 || o.removed) continue;
      const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, d = Math.hypot(dx, dz);
      if (d < STEER && d > 1e-4) {
        const k = (STEER - d) / STEER * 1.4;
        sx += dx / d * k; sz += dz / d * k;
      }
      // Screen-x lane (r5): judged at the GOAL, so a foe never plans to stand in an ally's column at any depth.
      const gdx = this.sx(gx, gz) - this.sx(o.pos.x, o.pos.z), gdz = gz - o.pos.z, agx = Math.abs(gdx);
      if (agx < XSEP && Math.abs(gdz) < ZVIS && !(o.fsm && o.fsm.is('dead'))) {
        const out = Math.sign(gdx) || Math.sign(e.pos.x - o.pos.x) || (e.id < o.id ? -1 : 1);
        sx += out * (XSEP - agx) * (Math.abs(gdz) < 1.2 ? 1.0 : 0.8);
      }
    }
    // Keep the goal out of every hero's own column (a body straight behind / in front of the hero hides both).
    for (const h of this.heroes()) {
      const hx = this.sx(gx + sx, gz) - this.sx(h.pos.x, h.pos.z);
      const hc = waiting ? this.waitX ?? WAITX : HCOL; // r6: a waiting foe keeps out of the attackers' strike columns too
      if (Math.abs(hx) < hc && Math.abs(gz - h.pos.z) < ZVIS) sx += (Math.sign(hx) || Math.sign(e.pos.x - h.pos.x) || 1) * (hc - Math.abs(hx));
    }
    return { x: gx + sx, z: gz + sz * 1.2 };
  }

  /** Front row first (r5): a waiting ally nearer the hero on e's flank at another depth is about to attack, so e (which
   *  would walk through its screen column to get in) holds. */
  frontReady(e, t) {
    const ex = Math.abs(e.pos.x - t.pos.x), s = Math.sign(e.pos.x - t.pos.x), tk = this.ai.tokens;
    for (const o of this.engaged()) {
      if (o === e || o.aiTarget !== t || !o.brain || o.brain.mode !== 'circle' || (tk && tk.has(o))) continue;
      if (o.fsm && o.fsm.is(...NOPUSH, 'hitstun', 'down', 'getup', 'knockdown', 'attack')) continue;
      const ox = Math.abs(o.pos.x - t.pos.x);
      if (Math.sign(o.pos.x - t.pos.x) !== s || ox > ex - 0.5 || Math.abs(o.pos.z - e.pos.z) < 0.35) continue;
      if ((o.brain.cooldown ?? 99) <= 40) return true;
    }
    return false;
  }

  /** Front-row hand-over (r5): an attacker still walking in from an outer ring would pass through the screen column
   *  of a waiting ally nearer the hero at another depth. Returns that ally (if it hasn't swung for 2 s) so the kit
   *  can pass the turn to it instead. Starved tanks never hand over (r3 tank priority). */
  frontFoe(e, t) {
    if (this.noHandover || (this.isTank(e) && this.starved(e))) return null;
    const ex = Math.abs(e.pos.x - t.pos.x), s = Math.sign(e.pos.x - t.pos.x), tk = this.ai.tokens, now = this.game.tick;
    let best = null, bx = Infinity;
    for (const o of this.engaged()) {
      if (o === e || o.aiTarget !== t || !o.brain || o.brain.mode !== 'circle' || (tk && tk.has(o)) || !o.controllable) continue;
      if (o.fsm && o.fsm.is(...NOPUSH, 'hitstun', 'down', 'getup', 'knockdown', 'attack', 'block')) continue;
      const ox = Math.abs(o.pos.x - t.pos.x);
      if (Math.sign(o.pos.x - t.pos.x) !== s || ox > ex - 0.5 || ox < 0.6 || Math.abs(o.pos.z - e.pos.z) < 0.35) continue;
      if (now - (this._lastGo.get(o.id) ?? -9999) < 120) continue;
      if (ox < bx) { bx = ox; best = o; }
    }
    return best;
  }

  /** A reeling body (hitstun / knockdown) in the x lane of (x, z) at another depth, between e and that spot? */
  reeling(e, x, z) {
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || o.kind === 'boss' || !(o.fsm && o.fsm.is('hitstun', 'knockdown'))) continue;
      const adz = Math.abs(o.pos.z - z);
      if (Math.abs(this.sx(o.pos.x, o.pos.z) - this.sx(x, z)) < XSEP && adz < ZVIS && adz >= 0.35 && Math.abs(o.pos.x - e.pos.x) < Math.abs(x - e.pos.x) + XSEP) return true;
    }
    return false;
  }

  /** r5b entry lanes: a wave's foes all spawn at the same off-screen x, so without this they walk in single-column
   *  (one fused blob on screen). Gives an entering foe its own arrival x (≥ ENTRY_GAP from every other visible body's
   *  x / entry x, and out of the heroes' columns) and staggers its start further off-screen behind recent entrants on
   *  the same side. Mutates t (the enter target) and e.pos.x. */
  entryLane(e, t) {
    if (!t || !Number.isFinite(t.x) || this.noEntryLanes) return t;
    const g = this.game, z = t.z ?? e.pos.z;
    const vr = viewRange(g, z), mid = (vr.xMin + vr.xMax) / 2;
    let side = Math.sign(e.pos.x - mid) || 1, inward = -side;
    // Only generic off-screen walk-ins: scripted set-piece entrances (climbs over a wall, boss adds) keep their marks.
    if (e.kind === 'boss' || (e.pos.x > vr.xMin + 0.2 && e.pos.x < vr.xMax - 0.2)) return t;
    t.lane = true; // generic walk-in: the brain may take over as soon as it is well inside the frame
    // r7 arrival rhythm. (1) Vanguard: the first foe to arrive while nobody is on the hero goes straight at them
    // (brain rushes in with the token, no queueing) — a new wave engages within a beat instead of loitering at the
    // edge. If the hero stands at the far end of the frame, the vanguard comes in from the hero's side (GA: foes pour
    // in from both edges). (2) Everyone else joins a per-side arrival queue (0.55–0.95 s apart, whatever the asset
    // loader did: a stalled load releases a whole wave on one tick) with its own walk speed and gait phase.
    const now = g.tick, h = this.targetFor(e);
    const vOk = this._vanguard && this._vanguard.until > now && (() => { const o = g.world.byId.get(this._vanguard.id); return o && o.alive && !o.removed; })();
    let van = !!(h && e.brain && e.brain.P && !this.noVanguard && !vOk && !this.engagedOn(h, e));
    // r8 WING: the second arrival while the vanguard is fighting (critic r7: 2nd foe of a wave took 4.3–9.4 s to swing
    // and spectated) also goes straight in — token now, at a run, no plant-and-taunt — and enters from the OPPOSITE
    // edge when the hero is reachable from there (GA: foes pour in from both sides = a pincer), as long as a token is free.
    let wing = false;
    let cm = null;
    if (!van && h && e.brain && e.brain.P && !this.noWing && this.cfg.tokens >= 2) {
      const wOk = this._wing && this._wing.until > now && (() => { const o = g.world.byId.get(this._wing.id); return o && o.alive && !o.removed; })();
      cm = this.committed(h, e);
      if (!wOk && cm.length < this.cfg.tokens && (cm.length || vOk)) wing = true; // someone is fighting the hero (or the vanguard is on its way) and a token is free
    }
    if (wing) {
      const opp = -side, dOpp = opp > 0 ? vr.xMax - h.pos.x : h.pos.x - vr.xMin;
      if (!this.noFlip && dOpp < 12 && (cm.some((o) => Math.sign(o.pos.x - h.pos.x) === side) || (this._vanguard && this._vanguard.side === side))) {
        const inset = side > 0 ? vr.xMax - t.x : t.x - vr.xMin, off = side > 0 ? e.pos.x - vr.xMax : vr.xMin - e.pos.x;
        side = opp; inward = -side;
        e.pos.x = side > 0 ? vr.xMax + off : vr.xMin - off;
        t.x = side > 0 ? vr.xMax - inset : vr.xMin + inset;
        e.setFacing(-side);
        this.stats.entryFlip = (this.stats.entryFlip || 0) + 1; this.stats.wingFlip = (this.stats.wingFlip || 0) + 1;
      }
      e.vanguard = now; this._wing = { id: e.id, until: now + 240 };
      const q = (this._entryQ = this._entryQ || {});
      t.run = true; t.spMul = 1.3; t.delay = Math.min(45, Math.max(0, (q[side] ?? -1e9) - now)); t.delay0 = t.delay;
      q[side] = Math.max(q[side] ?? -1e9, now + t.delay + this.game.rng.int(34, 56));
      this.stats.wings = (this.stats.wings || 0) + 1;
    }
    if (van) {
      // Another fighter already walking in on this side goes first (a vanguard spawned behind it would run through it).
      let lead = null, ld = Infinity;
      for (const o of g.world.query({ team: 'enemies' })) {
        if (o === e || o.removed || !o.alive || !o.brain || !o.brain.P || !(o.fsm && o.fsm.is('enter')) || !o.enterTarget || !o.enterTarget._laned || !o.enterTarget.lane || o.enterTarget.delay > 0 || o.vanguard) continue;
        if ((Math.sign(o.pos.x - mid) || 1) !== side) continue;
        const d = Math.abs(o.pos.x - mid); if (d < ld) { ld = d; lead = o; }
      }
      if (lead) {
        lead.vanguard = now; this._vanguard = { id: lead.id, until: now + 240, side };
        Object.assign(lead.enterTarget, { run: true, spMul: 1.45, _gait: false });
        this.stats.vanguards = (this.stats.vanguards || 0) + 1; this.stats.vanPromote = (this.stats.vanPromote || 0) + 1;
        van = false;
      }
    }
    if (van) {
      const far = side > 0 ? vr.xMax - h.pos.x : h.pos.x - vr.xMin, near = side > 0 ? h.pos.x - vr.xMin : vr.xMax - h.pos.x;
      if (!this.noFlip && far > 8 && near < far * 0.5) {
        const inset = side > 0 ? vr.xMax - t.x : t.x - vr.xMin, off = side > 0 ? e.pos.x - vr.xMax : vr.xMin - e.pos.x;
        side = -side; inward = -side;
        e.pos.x = side > 0 ? vr.xMax + off : vr.xMin - off;
        t.x = side > 0 ? vr.xMax - inset : vr.xMin + inset;
        e.setFacing(-side);
        this.stats.entryFlip = (this.stats.entryFlip || 0) + 1;
      }
      e.vanguard = now; this._vanguard = { id: e.id, until: now + 240, side };
      t.run = true; t.spMul = 1.45; t.delay = 0;
      const q = (this._entryQ = this._entryQ || {}); q[side] = Math.max(q[side] ?? -1e9, now + this.game.rng.int(34, 56));
      this.stats.vanguards = (this.stats.vanguards || 0) + 1;
    } else if (!wing) {
      const q = (this._entryQ = this._entryQ || {});
      const delay = Math.max(0, (q[side] ?? -1e9) - now);
      q[side] = now + delay + this.game.rng.int(34, 56);
      t.delay = delay; t.delay0 = delay; t.spMul = this.game.rng.range(0.86, 1.1);
      if (delay) this.stats.entryDelay = (this.stats.entryDelay || 0) + 1;
    }
    const xs = [];
    for (const o of g.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || o.pos.y > 0.8) continue;
      const oz = o.enterTarget && o.fsm && o.fsm.is('enter') ? (o.enterTarget.z ?? o.pos.z) : o.pos.z;
      if (Math.abs(oz - z) >= ZVIS) continue;
      xs.push({ x: this.sx(o.fsm && o.fsm.is('enter') && o.enterTarget ? o.enterTarget.x : o.pos.x, oz), gap: ENTRY_GAP });
    }
    for (const h of this.heroes()) xs.push({ x: this.sx(h.pos.x, h.pos.z), gap: 1.2 });
    const lo = vr.xMin + 0.9, hi = vr.xMax - 0.9;
    const clampV = (x) => Math.max(lo, Math.min(hi, x));
    const score = (x) => { let m = Infinity; const px = this.sx(x, z); for (const o of xs) m = Math.min(m, Math.abs(o.x - px) - o.gap); return m; };
    let best = clampV(t.x), bs = score(best);
    for (let k = 1; k <= 8 && bs < 0; k++) {
      for (const dir of [inward, side]) {
        const x = clampV(t.x + dir * k * 0.55);
        const s = score(x) - (dir === side ? 0.15 : 0); // prefer stepping further in over hugging the frame edge
        if (s > bs) { bs = s; best = x; }
      }
    }
    t.x = best;
    // Depth lane: entrants arriving together fan out in depth too (a wave reads as a staggered formation, not a
    // conga line at one depth).
    const band = g.world.band || { zMin: -3, zMax: 3 };
    const near = [];
    for (const o of g.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || o.kind === 'boss' || o.pos.y > 0.8) continue;
      const en = o.fsm && o.fsm.is('enter') && o.enterTarget;
      const ox = en ? o.enterTarget.x : o.pos.x, oz = en ? (o.enterTarget.z ?? o.pos.z) : o.pos.z;
      if (Math.abs(ox - best) < 4.5) near.push(oz); // r8: was 2.6 m / 0.9 m — a wave now fans out over the depth rows (≥ ~2 m apart)
    }
    const zGap = (zz) => near.reduce((m, oz) => Math.min(m, Math.abs(oz - zz)), Infinity);
    if (near.length && zGap(z) < 1.9) {
      let bz = z, bg = zGap(z) - 0;
      for (let zz = band.zMin + 0.35; zz <= band.zMax - 0.35; zz += 0.25) {
        const gsc = Math.min(2.3, zGap(zz)) - Math.abs(zz - z) * 0.12;
        if (gsc > bg) { bg = gsc; bz = zz; }
      }
      t.z = bz;
      this.stats.entryDepth = (this.stats.entryDepth || 0) + 1;
    }
    // Stagger: every same-side foe still entering puts this one another ~1.3 m further back off-screen (a file,
    // not a blob — the lane pick above then fans them out in x as they arrive).
    let ahead = 0;
    for (const o of g.world.query({ team: 'enemies' })) {
      if (o !== e && !o.removed && o.fsm && o.fsm.is('enter') && Math.sign(o.pos.x - mid) === side && Math.abs(o.pos.x - mid) > (vr.xMax - vr.xMin) / 2 - 1.5) ahead++;
    }
    if (ahead && !t.delay && !t.run) { e.pos.x += side * Math.min(3, ahead) * 1.3; this.stats.entryStagger = (this.stats.entryStagger || 0) + 1; }
    this.stats.entryLanes = (this.stats.entryLanes || 0) + 1;
    return t;
  }

  /** r7: is some foe other than `except` already fighting hero t (token holder, mid-swing, or standing in control
   *  within 3.4 m of it)? No → the next arrival is the wave's vanguard. */
  engagedOn(t, except) {
    if (this.committed(t, except).length) return true;
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === except || o.removed || !o.alive || o.kind === 'mount' || !(o.brain && o.brain.P) || (o.fsm && o.fsm.is('enter', 'dead'))) continue; // fighters only (a thief near the hero isn't a fight)
      if (o.aiTarget === t && Math.abs(o.pos.x - t.pos.x) < 3.4 && Math.abs(o.pos.z - t.pos.z) < 1.6) return true;
    }
    return false;
  }

  /** r5b: an entering foe with another body in its screen column just ahead holds back (walks in single file, then
   *  fans out to its own entry lane) instead of merging into it. */
  entryHold(e, dirX) {
    if (this.noEntryLanes) return false;
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || !(o.fsm && o.fsm.is('enter'))) continue;
      const dx = this.sx(o.pos.x, o.pos.z) - this.sx(e.pos.x, e.pos.z);
      if (Math.abs(dx) < XSEP && Math.sign(dx) === Math.sign(dirX) && Math.abs(o.pos.z - e.pos.z) < ZVIS) return true;
    }
    return false;
  }

  /** r5b: is another standing foe in e's screen column just ahead of it (moving toward gx)? Walkers then hold back
   *  and fall into single file instead of travelling fused with it. */
  columnAhead(e, gx) {
    const dir = Math.sign(gx - e.pos.x);
    if (!dir || Math.abs(gx - e.pos.x) < 0.5) return false;
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || o.kind === 'boss' || o.pos.y > 0.8 || (o.fsm && o.fsm.is(...NOPUSH))) continue;
      const dx = this.sx(o.pos.x, o.pos.z) - this.sx(e.pos.x, e.pos.z), adz = Math.abs(o.pos.z - e.pos.z);
      if (Math.abs(dx) < XSEP && Math.sign(dx) === dir && adz < ZVIS && adz >= 0.35) return true;
    }
    return false;
  }

  /** r6 clear path: another visible standing body whose screen column lies on e's walk from where it stands to
   *  (gx, gz), at another depth (passing it = two silhouettes fused for a beat). → that body or null. Reeling bodies
   *  count (a foe knocked back across the lane). The mover's own depth-mates are the euclidean rule's job. */
  pathBlocker(e, gx, gz) {
    if (this.noPathGate) return null;
    const s0 = this.sx(e.pos.x, e.pos.z), s1 = this.sx(gx, gz), dir = Math.sign(s1 - s0);
    if (!dir || Math.abs(s1 - s0) < 0.35) return null;
    const lo = Math.min(s0, s1), hi = Math.max(s0, s1);
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || o.kind === 'boss' || o.pos.y > 0.8 || (o.fsm && o.fsm.is(...NOPUSH))) continue;
      // r6: judged where the body is now AND where it will be in ~0.4 s (a foe walking or reeling into my lane)
      const la = this.pathLook ?? 0.4, v = o.vel || { x: 0, z: 0 };
      const s0o = this.sx(o.pos.x, o.pos.z), s1o = this.sx(o.pos.x + (v.x || 0) * la, o.pos.z + (v.z || 0) * la);
      const inside = (q) => q >= lo - 0.3 && q <= hi + 0.3;
      if (!inside(s0o) && !inside(s1o)) continue;
      const so = inside(s0o) ? s0o : s1o;
      if ((so - s0) * dir < 0.2) continue; // behind me / already beside me: walking on clears it
      const dzA = Math.abs(o.pos.z - e.pos.z), dzB = Math.abs(o.pos.z - gz);
      if (Math.min(dzA, dzB) >= ZVIS || (dzA < 0.35 && dzB < 0.35)) continue;
      return o;
    }
    return null;
  }

  /** r6: a standing body sharing e's screen column right now (other depth) that is nearer e's hero — it owns the
   *  lane, e must not take a turn from there (two attackers side by side in depth read as one). */
  columnMate(e, t) {
    if (this.noPathGate || this.noColMate || !t) return null;
    const se = this.sx(e.pos.x, e.pos.z), ex = Math.abs(e.pos.x - t.pos.x);
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.removed || !o.alive || o.kind === 'boss' || o.pos.y > 0.8 || (o.fsm && o.fsm.is(...NOPUSH))) continue;
      const adz = Math.abs(o.pos.z - e.pos.z);
      if (adz < 0.35 || adz >= ZVIS || Math.abs(this.sx(o.pos.x, o.pos.z) - se) >= XSEP * 0.85) continue;
      const ox = Math.abs(o.pos.x - t.pos.x);
      if (ox < ex - 0.05 || (Math.abs(ox - ex) <= 0.05 && o.id < e.id)) return o;
    }
    return null;
  }

  /** Is the x lane at (x, z) free of other visible foes? (an attacker strikes only from its own silhouette lane) */
  laneFree(e, x, z) {
    for (const o of this.game.world.query({ team: 'enemies' })) {
      if (o === e || o.kind === 'boss' || o.removed || o.pos.y > 0.8 || (o.fsm && o.fsm.is(...NOPUSH))) continue;
      if (Math.abs(this.sx(o.pos.x, o.pos.z) - this.sx(x, z)) < XSEP * 0.8 && Math.abs(o.pos.z - z) < ZVIS && Math.abs(o.pos.z - z) >= 0.35) return false;
    }
    return true;
  }

  /** Enemies other than e committed on hero t (token holders + live swingers). */
  committed(t, e) {
    const out = new Set(this.swinging(t, e));
    const tk = this.ai.tokens;
    if (tk) for (const id of tk.holders(t).keys()) { const o = this.game.world.byId.get(id); if (o && o !== e && o.alive && !o.removed) out.add(o); }
    return [...out];
  }

  /** Attack lane for a committing foe: the side of the hero no other committed foe is using (surround, never a
   *  pile-up), plus a depth offset when both sides are already taken. → { side, dz } */
  attackSide(e, t) {
    const own = Math.sign(e.pos.x - t.pos.x) || (e.aiSlot && e.aiSlot.side) || 1;
    const busy = { 1: 0, '-1': 0 }, far = { 1: 0, '-1': 0 }, ex = Math.abs(e.pos.x - t.pos.x);
    for (const o of this.committed(t, e)) {
      const ox = Math.abs(o.pos.x - t.pos.x), s = Math.sign(o.pos.x - t.pos.x) || 1;
      if (ox >= 3.2) continue;
      // On my own side only a foe ahead of me (or mid-swing) owns the flank — the farther one yields, not both.
      if (s === own && !(o.fsm && o.fsm.is('attack')) && (ox > ex || (Math.abs(ox - ex) < 0.05 && o.id > e.id))) continue;
      busy[s]++; far[s] = Math.max(far[s], ox);
    }
    if (!busy[own]) return { side: own, dz: 0 };
    // Co-op (r5): the space round each hero is shared with the other hero's crowd, and a flanking run crosses one
    // hero's screen column and often the other's too, so with 2+ heroes a foe never crosses: it yields its turn.
    if (!busy[-own] && this.heroes().length > 1) return { side: own, dz: 0, yield: true };
    if (!busy[-own]) {
      // r5: crossing to the free flank walks through the hero's screen column. If an uncommitted ally already waits on
      // that flank, hand over instead (yield: the kit releases the token so the ally takes the next one).
      const tk = this.ai.tokens;
      for (const o of this.engaged()) {
        if (o === e || o.aiTarget !== t || (tk && tk.has(o)) || (o.fsm && o.fsm.is(...NOPUSH, 'hitstun', 'down', 'getup', 'knockdown'))) continue;
        const ox = (o.pos.x - t.pos.x) * -own;
        if (ox > 0.6 && ox < 4.6 && Math.abs(o.pos.z - t.pos.z) < 3.0) return { side: own, dz: 0, yield: true }; // r8: waiting rows sit ~2.3 m off the hero's row
      }
      return { side: -own, dz: 0 };
    }
    // Both flanks taken (r5): queue one screen-x lane behind the foe already on the flank (no depth stacking) and
    // step in once it clears. queue = minimum |x| from the hero for this attacker.
    const side = busy[own] <= busy[-own] ? own : -own;
    return { side, dz: 0, queue: far[side] + XSEP, yield: true };
  }

  /** Is side `side` of hero t already used by another committed foe? (token-free specials: leaps, dashes) */
  sideBusy(e, t, side) {
    for (const o of this.committed(t, e)) if (Math.sign(o.pos.x - t.pos.x) === side && Math.abs(o.pos.x - t.pos.x) < 2.0) return true;
    return false;
  }

  /** Co-op split + slot assignment. */
  assign() {
    const g = this.game, hs = this.heroes(), es = this.engaged();
    this._nh = hs.length;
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
        // r5: never hand over a foe that would have to walk through its old hero's screen column to reach the new one.
        const k = hiL.findIndex((f) => !((hi.pos.x - f.pos.x) * (lo.pos.x - hi.pos.x) > 0 && Math.abs(hi.pos.x - f.pos.x) > 0.3));
        if (k < 0) break;
        const mv = hiL.splice(k, 1)[0]; loL.push(mv); mv.aiTarget = lo;
      }
    }
    // Slots: token holders first, then nearest; cost = distance to the slot point + a crossing penalty.
    const tk = this.ai.tokens;
    for (const [hid, list] of by) {
      const h = g.world.byId.get(hid);
      list.sort((a, b) => ((tk && tk.has(b)) - (tk && tk.has(a))) || dist(a, h) - dist(b, h));
      const used = new Set();
      const side = { 1: 0, '-1': 0 };
      const R = this.rows(h), rowN = { m: 0, a: 0, b: 0 }; // r8: depth rows + how many waiters already stand on each
      const cells = new Map(); // r8: 'side|row' → looks already standing there (two same-colour foes side by side read as one body)
      const look = (e) => e.typeId + '|' + (e.tier || '');
      let holders = 0;
      for (const e of list) {
        const sp = (e.def.ai && e.def.ai.spacing) || 2.2;
        const holder = tk && tk.has(e);
        let best = -1, bc = Infinity;
        const prev = e.aiSlot ? e.aiSlot.i ?? SLOTS.indexOf(e.aiSlot) : -1, prevRow = e.aiSlot && e.aiSlot.row, costs = [];
        SLOTS.forEach((s, i) => {
          if (used.has(i)) return;
          // 2nd token holder: forced to the opposite side of the 1st (both flanks attack; one swing can't sweep both).
          if (holder && holders === 1 && side[s.side] > 0) return;
          const px = h.pos.x + s.side * sp * s.ring, pz = s.row === 'm' ? h.pos.z : R[s.row + 'z'];
          const cross = !holder && Math.sign(e.pos.x - h.pos.x) !== s.side && Math.abs(e.pos.x - h.pos.x) > 0.6 ? (this.crossCost ?? 2.2) : 0; // r6 A/B: 5 (fewer side swaps) measured worse, packing goes infeasible
          const vr = viewRange(g, pz), off = px < vr.xMin + 2.0 || px > vr.xMax - 2.0 ? 8 : 0; // never park off-frame
          // Waiting foes balance the flanks too (a crowd on one side only reads as a queue).
          const bal = holder ? 0 : side[s.side] * 1.3;
          // Co-op (r5): the gap between two heroes belongs to the attackers; waiting foes wrap round the outside.
          const betw = !holder && hs.some((o) => o !== h && Math.sign(o.pos.x - h.pos.x) === s.side && Math.abs(o.pos.x - h.pos.x) < 7) ? 2.5 : 0;
          // r8: waiters spread over the depth rows (a crowd sharing one row is the conga line), the hero's row is for strikers
          // r8 stickiness: a waiter keeps its row (each row change is a 2–4 m walk across the fight)
          const rowBal = holder ? 0 : rowN[s.row] * (this.rowBal ?? 1.7) + (s.row === 'm' ? this.rowMid ?? 2.5 : 0) + (prevRow && prevRow !== s.row ? this.rowStick ?? 1.8 : 0);
          const twin = !holder && (cells.get(s.side + '|' + s.row) || '').includes(look(e) + ';') ? this.twinCost ?? 2.2 : 0;
          const c = Math.hypot(px - e.pos.x, (pz - e.pos.z) * 1.3) + cross + off + bal + betw + rowBal + twin + i * 0.25;
          costs[i] = c;
          if (c < bc) { bc = c; best = i; }
        });
        // r5 hysteresis: keep the current slot unless another is clearly better (slot shuffles walk bodies through
        // each other's screen column).
        if (prev >= 0 && best >= 0 && prev !== best && costs[prev] !== undefined && costs[prev] < bc + 0.9) best = prev;
        if (best < 0) best = SLOTS.findIndex((s, i) => !used.has(i));
        if (best < 0) best = 0;
        used.add(best);
        side[SLOTS[best].side]++;
        if (holder) holders++; else rowN[SLOTS[best].row]++;
        { const ck = SLOTS[best].side + '|' + SLOTS[best].row; cells.set(ck, (cells.get(ck) || '') + look(e) + ';'); }
        e.aiSlot = { ...SLOTS[best], dz: R[SLOTS[best].row], z: SLOTS[best].row === 'm' ? undefined : R[SLOTS[best].row + 'z'], i: best };
      }
      // r5 screen-x lanes: turn the chosen slots into concrete x distances per flank, innermost ring first, each at
      // least XSEP+0.05 outside the previous one whatever the foe types' own spacing (knight 2.6 vs grunt 2.2 used
      // to put a knight's front slot and a grunt's depth slot in the same column).
      for (const sd of [1, -1]) {
        const mine = list.filter((e) => e.aiSlot && e.aiSlot.side === sd && !(tk && tk.has(e)))
          .map((e) => ({ e, x: ((e.def.ai && e.def.ai.spacing) || 2.2) * e.aiSlot.ring }))
          .sort((p, q) => p.x - q.x);
        let last = -Infinity;
        for (const m of mine) {
          const x = Math.max(m.x, last + XSEP + 0.05);
          last = x;
          m.e.aiSlot = { ...m.e.aiSlot, x };
        }
      }
    }
    // Global lane pass (r5, r6 in perspective-true screen x): relax every waiting foe's goal apart from every other
    // waiting goal, from every body that is busy fighting (token holders, swingers, reeling foes: fixed obstacles) and
    // from each hero's strike columns — judged as the player sees it (sx), since at the frame edges two goals 1 m apart
    // in world x at different depths land in one screen column. Then write the distances back into the slots.
    const W = [], F = [], GAP = this.laneGap ?? XSEP + 0.05;
    for (const e of g.world.query({ team: 'enemies' })) {
      if (e.removed || !e.alive || e.kind === 'boss' || e.pos.y > 0.8 || (e.fsm && e.fsm.is(...NOPUSH))) continue;
      const h = e.aiTarget, sl = e.aiSlot;
      const waiting = es.includes(e) && h && sl && sl.x != null && !(tk && tk.has(e)) && !(e.fsm && e.fsm.is('attack', 'hitstun', 'knockdown', 'down', 'getup', 'block', 'enter'));
      // r6: a waiter holding its spot (its walk was blocked) is a fixed body for this pass, not a movable goal
      if (!waiting || (!this.noHoldFix && g.tick - (e.aiHold ?? -99) < 20)) { F.push(this.sx(e.pos.x, e.pos.z)); continue; }
      const z = sl.z ?? h.pos.z + sl.dz, vr = viewRange(g, z);
      W.push({ e, h, z, vr, sd: this.sx(h.pos.x + sl.side * sl.x, z) });
    }
    if (W.length) {
      const need = this.waitX ?? WAITX; // r6: clear of the attackers' strike columns (~1.1 m), not just the hero's
      const H = hs.map((o) => this.sx(o.pos.x, o.pos.z));
      // 1D packing in screen x: forbidden bands round each hero (strike columns) and each busy body, merged; waiters
      // placed left→right in desired order (snapping to the nearer edge of a band), then right→left against the frame.
      const M = [];
      for (const iv of [...H.map((x) => [x - need, x + need, 1]), ...F.map((x) => [x - GAP, x + GAP, 0])].sort((p, q) => p[0] - q[0])) {
        const L = M[M.length - 1];
        if (L && iv[0] <= L[1]) { L[1] = Math.max(L[1], iv[1]); L[2] |= iv[2]; } else M.push(iv);
      }
      const inBand = (x) => M.find((iv) => x > iv[0] + 1e-6 && x < iv[1] - 1e-6);
      // A band holding a hero is never jumped across (that walks the waiter through the hero and the fight): the
      // waiter keeps to its own side, packed tighter if it must.
      const edge = (iv, x, from, pref) => iv[2] ? (from < (iv[0] + iv[1]) / 2 ? iv[0] : iv[1]) : pref;
      // A full screen (co-op: two heroes' strike bands + attackers + waiters) can't hold every waiting lane inside the
      // frame: then the outer waiters stand just past the frame edge (off-screen, the classic arcade wait) rather
      // than doubling up in a column.
      let worst = Infinity;
      for (const pad of [VIEWPAD, -0.6]) {
      for (const w of W) { w.s = w.sd; w.lo = this.sx(w.vr.xMin + pad, w.z); w.hi = this.sx(w.vr.xMax - pad, w.z); }
      W.sort((p, q) => p.s - q.s);
      let prev = -Infinity;
      for (const w of W) {
        let x = Math.max(w.s, prev + GAP);
        const iv = inBand(x);
        if (iv) x = edge(iv, x, w.s, iv[0] >= prev + GAP && x - iv[0] < iv[1] - x ? iv[0] : iv[1]);
        if (w.lo < w.hi) x = Math.max(x, w.lo);
        w.s0 = w.s; w.s = prev = x;
      }
      let next = Infinity;
      for (let i = W.length - 1; i >= 0; i--) {
        const w = W[i];
        let x = Math.min(w.s, next - GAP);
        if (w.lo < w.hi) x = Math.min(x, w.hi);
        const iv = x < w.s ? inBand(x) : null;
        if (iv) x = edge(iv, x, w.s0, iv[0]);
        w.s = next = x;
      }
      W.sort((p, q) => p.s - q.s);
      worst = Infinity;
      for (let i = 1; i < W.length; i++) worst = Math.min(worst, W[i].s - W[i - 1].s);
      if (worst >= GAP - 0.05) break;
      this.stats.waitOverflow = (this.stats.waitOverflow || 0) + (pad > 0 ? 1 : 0);
      }
      this.stats.waitGap = worst;
      // r6 order-preserving hand-out: the k-th waiting foe from the left (on screen, now) takes the k-th goal from the
      // left, so waiting foes never walk through each other's columns to swap places.
      // r8: the hand-out runs per depth row (a foe on the front row never swaps rows just to keep the x order: that
      // walks it 4+ m across the fight); rows share the x packing above, so lanes stay distinct across rows too.
      const goals = new Map(W.map((w) => [w, { s: w.s, z: w.z, h: w.h, slot: w.e.aiSlot }]));
      const across = (w, gl) => { const a = this.sx(w.e.pos.x, w.e.pos.z); return H.some((hx) => (a - hx) * (gl.s - hx) < 0 && Math.abs(a - hx) > 0.6); };
      const byRow = new Map();
      for (const w of W) { const r = (w.e.aiSlot && w.e.aiSlot.row) || 'm'; if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push(w); }
      const perm = new Map();
      for (const ws of byRow.values()) {
        const gs = ws.map((w) => goals.get(w)).sort((p, q) => p.s - q.s);
        [...ws].sort((p, q) => this.sx(p.e.pos.x, p.e.pos.z) - this.sx(q.e.pos.x, q.e.pos.z)).forEach((w, k) => perm.set(w, gs[k]));
      }
      // …unless that sends more of them across a hero than their own goals do (a walk through the whole fight).
      let nPerm = 0, nOwn = 0;
      for (const w of W) { nPerm += across(w, perm.get(w)); nOwn += across(w, goals.get(w)); }
      const keep = this.noOrder || (!this.permAlways && nPerm > nOwn);
      for (const w of W) {
        const gl = keep ? goals.get(w) : perm.get(w);
        const r = this.unsx(gl.s, gl.z) - gl.h.pos.x;
        w.e.aiTarget = gl.h;
        w.e.aiSlot = { ...gl.slot, side: Math.sign(r) || gl.slot.side, x: Math.abs(r) };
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
