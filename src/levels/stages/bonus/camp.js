// Thieves' Night — the camp game (DESIGN §6/§7/§10, GA night bonus):
//   sleep  heroes lie asleep on their bedrolls by the fire; blue thieves tip-toe in and pinch pots from their stock
//   wake   the first theft (or a player's button, or a failsafe) wakes everyone: "THIEVES!" → a timed hunt
//   hunt   kick the thieves before they escape: stolen pots come back plus extras (thief AI stealBonus); green
//          thieves carry meat; more thieves scurry in while the timer runs
//   tally  CAMP TALLY panel (stolen / recovered / meat) → bonus score → stage clear
// Quiet camp (the last one before the throne, or &quiet=1): no thieves — the heroes sit by a banked fire, share
// rations (+1 bar each) and "THE KEEP AWAITS" … then the stage clears.
// Hooks used: thief behaviour spawn opts { steal, sack } + 'ai:steal' / 'ai:escape' / 'ai:thiefSpill';
// EV.POT_PICKUP { hero, kind: 'pot'|'food' }. Pots/life carry over between stages via Flow's snapshotCarry (session.players[i].carry).
import { EV } from '../../../core/EventBus.js';
import { safeImport } from '../../../core/safeImport.js';
import { createCampHud } from './hud.js';
import { CAMP } from './env.js';

const HUNT_SECONDS = 20;
const WAKE_FAILSAFE = 60 * 7;

/** Per-instance scripted hero states (no controller input while in them). */
export function installScriptStates(h) {
  if (!h || !h.fsm || h.fsm.states.campSleep) return;
  h.fsm.define({
    campSleep: {
      tags: ['down'],
      enter(a) { a.vel.set(0, 0, 0); a.play('down_loop', { fade: 0.05, fallback: ['knockdown', 'idle'] }); },
      update(a, dt) { a.friction(20, dt); if (a._campWake) { a._campWake = false; return 'getup'; } return undefined; },
    },
    campPose: {
      enter(a, d) { a.vel.set(0, 0, 0); a._poseClip = (d && d.clip) || 'idle'; a.play(a._poseClip, { fade: (d && d.fade) ?? 0.25, fallback: ['idle'] }); },
      update(a, dt) {
        a.friction(14, dt);
        const w = a._walkTo;
        if (w) {
          const dx = w.x - a.pos.x, dz = w.z - a.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.08) { a._walkTo = null; a.vel.set(0, 0, 0); if (w.face) a.facing = w.face; a.play(w.then || 'idle', { fade: 0.25, fallback: ['idle'] }); }
          else { const sp = w.speed || 1.6; a.vel.x = dx / d * sp; a.vel.z = dz / d * sp; if (Math.abs(dx) > 0.05) a.facing = Math.sign(dx); }
        }
        if (a._campFree) { a._campFree = false; return 'idle'; }
        return undefined;
      },
    },
  });
}
/** Walk a posed hero to (x, z), then play `then`. */
export function walkTo(h, x, z, { speed = 1.6, face = 0, then = 'idle' } = {}) {
  installScriptStates(h);
  if (!h.fsm.is('campPose')) h.fsm.go('campPose', { clip: 'walk', fade: 0.2 }); else h.play('walk', { fade: 0.2 });
  h._walkTo = { x, z, speed, face, then };
}
export function pose(h, clip, fade = 0.25) { installScriptStates(h); h._walkTo = null; h.fsm.go('campPose', { clip, fade }); }

/** Which camp of the run (1–4): flow position, &camp=N override, else 1. */
export function campNumber(game) {
  const p = game.params || {};
  const get = (k) => (p.get ? p.get(k) : p[k]);
  if (get('camp')) return Math.max(1, Math.min(4, Number(get('camp')) || 1));
  const f = game.flow;
  if (f && f.mode === 'arcade' && f.seqIndex >= 0 && f.state === 'stage') return Math.max(1, Math.min(4, Math.round((f.seqIndex + 1) / 2)));
  return 1;
}
export function isQuietCamp(game) {
  const p = game.params || {};
  const q = p.get ? p.get('quiet') : p.quiet;
  if (q != null) return q === '1' || q === true || q === 1;
  return campNumber(game) >= 4;
}

export function createCamp(game, env) {
  const scope = game.bus.scope();
  const n = campNumber(game), quiet = isQuietCamp(game);
  const hud = createCampHud(game);
  const heroes = () => game.world.query({ kind: 'hero', alive: false }).filter((h) => h.alive);
  const S = { phase: 'wait', t: 0, huntT: 0, stolen: 0, recovered: [0, 0], meat: [0, 0], spawned: 0, pending: 0, live: new Set(), schedule: [], ended: false };
  let E = null;
  const loadE = async () => E || (E = await safeImport(() => import('../../../enemies/spawnEnemy.js'), 'enemies/spawnEnemy'));
  loadE();

  const spawnThief = async (side, { tier = 'blue', steal = 0, sack = 1, z = null } = {}) => {
    const mod = await loadE(); if (!mod || S.ended) return;
    const cam = game.cameraRig;
    const zz = z ?? (Math.random() * 3 - 1.5);
    const vr = cam && cam.visibleRange ? cam.visibleRange(zz) : { xMin: -9, xMax: 9 };
    const x = side > 0 ? vr.xMax + 1.2 : vr.xMin - 1.2;
    S.pending++;
    try {
      const pr = mod.spawnEnemy(game, 'thief', { x, z: zz, facing: -side, tier, steal, sack });
      if (game.track) game.track(pr);
      const e = await pr;
      if (e) { S.live.add(e); S.spawned++; }
    } catch (err) { console.warn('[camp] thief', err); }
    S.pending--;
  };

  // ------------------------------------------------------------------ events
  scope.on('ai:steal', (ev) => {
    if (!ev || !ev.n) return;
    S.stolen += ev.n;
    hud.flash(`-${ev.n}`, ev.hero && ev.hero.playerIndex);
    if (S.phase === 'sleep') game.after(26, () => wake('steal'));
  });
  scope.on('ai:escape', (ev) => { if (ev && ev.actor) S.live.delete(ev.actor); if (ev && ev.carried > 0 && S.phase === 'hunt') hud.toast('ESCAPED!'); });
  scope.on(EV.DESPAWN, (ev) => { if (ev && ev.actor) S.live.delete(ev.actor); });
  scope.on(EV.POT_PICKUP, (ev) => {
    if (!ev || !ev.hero || S.phase === 'wait') return;
    const i = ev.hero.playerIndex || 0;
    if (ev.kind === 'food') S.meat[i] += ev.amount || 1; else S.recovered[i] += ev.amount || 1;
  });

  // ------------------------------------------------------------------ phases
  const setupHeroes = () => {
    const hs = heroes();
    hs.forEach((h, k) => {
      installScriptStates(h);
      const bed = CAMP.beds[k] || CAMP.beds[0];
      h.pos.set(bed.x + (bed.facing > 0 ? 0.25 : -0.25), 0, bed.z); h.prevPos && h.prevPos.copy(h.pos);
      h.facing = bed.facing; h.vel.set(0, 0, 0);
      if (quiet) pose(h, 'idle'); else h.fsm.go('campSleep');
    });
    return hs;
  };
  const wake = (why) => {
    if (S.phase !== 'sleep') return;
    S.phase = 'hunt'; S.huntT = 0;
    for (const h of heroes()) if (h.fsm.is('campSleep')) h._campWake = true;
    if (game.ui && game.ui.card) game.ui.card('THIEVES!', 'CATCH THEM', 1.8);
    if (game.audio && game.audio.play) game.audio.play('ui_confirm', { bus: 'ui', volume: 0.7 });
    if (game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.18);
    hud.timer(HUNT_SECONDS);
    // the hunt: more thieves scurry in while the clock runs (count grows with the camp number)
    const H = [[90, 1, { tier: 'green', sack: 2 }], [260, -1, { sack: 3 }], [430, 1, { sack: 2 }], [600, -1, { tier: 'green', sack: 1 }]];
    if (n >= 2) H.push([740, 1, { sack: 2 }]);
    if (n >= 3) H.push([820, -1, { sack: 3 }], [900, 1, { tier: 'green', sack: 2 }]);
    for (const [at, side, o] of H) S.schedule.push({ at: S.t + at, fn: () => spawnThief(side, o) });
    game.bus.emit('camp:wake', { why });
  };
  const endHunt = () => {
    if (S.phase !== 'hunt') return;
    S.phase = 'tally';
    hud.timer(null);
    // leftover thieves bolt with whatever they carry
    for (const h of heroes()) { pose(h, 'idle'); }
    const players = heroes().map((h) => h.playerIndex || 0);
    const rows = players.map((i) => ({ player: i, recovered: S.recovered[i], meat: S.meat[i], bonus: S.recovered[i] * 1000 + S.meat[i] * 500 }));
    for (const r of rows) if (r.bonus && game.session) game.session.addScore(r.player, r.bonus, 'camp');
    hud.tally({ stolen: S.stolen, rows, camp: n });
    game.bus.emit('camp:tally', { stolen: S.stolen, rows });
    game.after(60 * 4.2, finish);
  };
  const quietBeat = () => {
    S.phase = 'quiet';
    if (env.setFire) env.setFire(0.7);
    const hs = heroes();
    // rations: one bar each, then a long look at the keep's direction
    hs.forEach((h, k) => {
      game.after(40 + k * 25, () => { walkTo(h, CAMP.fire.x + (k ? 1.35 : -1.35), CAMP.fire.z + 0.9, { speed: 1.1, face: k ? -1 : 1, then: 'idle' }); });
      game.after(170 + k * 20, () => { if (h.maxHp) h.hp = Math.min(h.maxHp, h.hp + 16); hud.flash('+1', h.playerIndex, 'food'); });
    });
    game.after(90, () => hud.quiet('THE KEEP AWAITS', 'Rations are shared. The fire burns low. Tomorrow, the Adder King.'));
    game.after(60 * 7.5, () => { hs.forEach((h) => { h.facing = 1; walkTo(h, h.pos.x + 0.6, h.pos.z, { speed: 1.0, face: 1, then: 'idle' }); }); });
    game.after(60 * 9, finish);
  };
  const finish = () => {
    if (S.ended) return;
    S.ended = true;
    for (const h of heroes()) h._campFree = true;
    hud.hide();
    if (game.levels && game.levels.stage && game.levels.phase !== 'clear') game.levels.stageClear();
  };

  scope.on(EV.STAGE_START, () => {
    const hs = setupHeroes();
    if (game.cameraRig) { game.cameraRig.setLock(-7.5, 7.5); game.cameraRig.snap(); }
    S.t = 0;
    if (quiet) { S.phase = 'quiet0'; game.after(20, quietBeat); return; }
    S.phase = 'sleep';
    // the sneak-in: blue thieves tip-toe to the sleepers (one per sleeper with pots, plus one on later camps)
    const potted = hs.filter((h) => (h.pots || 0) > 0).length;
    const k = Math.max(1, Math.min(3, potted + (n >= 2 ? 1 : 0)));
    for (let i = 0; i < k; i++) S.schedule.push({ at: 90 + i * 70, fn: () => spawnThief(i % 2 ? 1 : -1, { steal: 1 + (n >= 3 ? 1 : 0) + (i === 0 ? 1 : 0), sack: 1, z: CAMP.beds[i % 2].z + (i % 2 ? 0.3 : -0.3) }) });
    game.bus.emit('camp:start', { camp: n, quiet });
  });

  return {
    state: S,
    update(dt) {
      S.t++;
      for (let i = S.schedule.length - 1; i >= 0; i--) if (S.t >= S.schedule[i].at) { const it = S.schedule.splice(i, 1)[0]; it.fn(); }
      if (S.phase === 'sleep') {
        // a human player's button wakes their hero early (bots sleep until the theft)
        const ins = game.input.players || [];
        for (const h of heroes()) {
          const sp = game.session && game.session.players[h.playerIndex];
          const inp = ins[h.playerIndex || 0];
          if (sp && !sp.bot && inp && ['light', 'heavy', 'jump', 'magic'].some((a) => inp.pressed && inp.pressed(a))) { wake('button'); break; }
        }
        if (S.t > WAKE_FAILSAFE) wake('failsafe');
      } else if (S.phase === 'hunt') {
        S.huntT++;
        const left = HUNT_SECONDS - S.huntT / 60;
        hud.timer(Math.max(0, left));
        const idle = !S.schedule.length && !S.pending && ![...S.live].some((e) => !e.removed);
        if (left <= 0 || (idle && S.huntT > 120)) endHunt();
      }
      hud.update(dt);
    },
    dispose() { scope.dispose(); hud.dispose(); },
  };
}
