// Morvane Deathcoil encounter script (intro → phase 2 corruption → Copper Ax finale). Used by types/boss_morvane.js.
// Stage 5 hooks read (all optional; see docs/notes/bosses.md "Stage hooks"): game.levels.env.boss = {
//   relic: {x,y,z} (the Copper Ax on the altar), crack(stage?), arena: { x: [x0, x1] }, captives: false }.
import * as THREE from 'three';
import { fxSystem, bonePile, snakeSwarm, serpentCoils, cape, captives, arenaCracks, copperAxImpale, WITCH } from './_fx.js';
import { reportError } from '../../core/log.js';

const envHook = (game) => {
  const env = game.levels && game.levels.env;
  if (!env) return null;
  if (env.boss || env.bossHooks) return env.boss || env.bossHooks;
  // Stage 5 (stage5-env): env.anchors (ARENA_ANCHORS) + env.arena runtime (crackAll auto on BOSS_PHASE 2, own captives).
  if (env.arena && env.anchors) {
    const A = env.anchors, R = env.arena;
    return { arena: A.arena, relic: A.relic, swarm: A.swarm, captives: false, stageCracks: true, relicGroup: R.relic,
      lowerCaptives: () => { try { R.lowerCaptives(); } catch (e) { reportError('stage5.lowerCaptives', e); } } };
  }
  return null;
};

// C2 r1 (ref morvane.png: "green witchfire in the off hand"; his new stance holds that claw forward): a small witchfire
// flame on the left hand while he stands / stalks — the shared pooled VFX (shape glow + flame, add sparks; prewarmed), no new
// programs; off during attacks, reactions, intro, defeat. &witchhand=0 disables.
const WH_OFF = typeof location !== 'undefined' && /[?&]witchhand=0/.test(location.search);
const _wh = { v: null };
function witchHand(b) {
  const g = b.game, v = g.vfx;
  if (WH_OFF || !v || !v.shape || !v.add || !b.alive || b.defeated || !b.introDone || !b.fsm.is('idle', 'walk', 'run', 'pause', 'puppet')) return;   // puppet = showcase plinth / lineup
  const t = g.tick;
  if (t % 2) return;
  const hand = b._hand || (b._hand = b.modelRoot && b.modelRoot.getObjectByName('hand_L'));
  if (!hand) return;
  const p = _wh.v || (_wh.v = hand.position.clone());
  hand.getWorldPosition(p);
  const k = 0.85 + 0.15 * Math.sin(t * 0.21) * Math.sin(t * 0.077), fx0 = p.x + b.facing * 0.1;
  if (t % 4 === 0) v.shape.emit({ shape: 'glow', pos: [fx0, p.y + 0.06, p.z], size: [0.75 * k, 0.75 * k], life: 0.14, color: [WITCH.hot, WITCH.mid], intensity: 1.5, alpha: [0.8, 0] });
  v.shape.emit({ shape: 'flame', pos: [fx0, p.y + 0.16, p.z], vel: [0, 0.5, 0], size: [0.26 * k, 0.5 * k], life: 0.2, color: [WITCH.core, WITCH.mid], intensity: 2.6, rot: (Math.random() - 0.5) * 0.4 });
  if (t % 6 === 0) v.add.emit({ pos: [fx0, p.y + 0.12, p.z], vel: [(Math.random() - 0.5) * 0.5, 1.0 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4], life: 0.5, size: [0.08, 0.012], color: [WITCH.hot, WITCH.tail], intensity: 3.5, shape: 'spark', stretch: 0.02, gravity: -1.5, drag: 1.5 });
}

export function morvaneScript() {
  let fx = null, pile = null, swarm = null, coils = null, capeFx = null, capt = null, cracks = null, cam = null;
  let introT = -1, coilGrow = 0, coilTarget = 0, strike = 0, dissolve = 0, veins = 0;
  const S = {
    hiddenIntro: true,   // he rises from the pile at t 92 (_Boss bossIntro keeps him hidden from the first frame)
    async setup(b, opts = {}) {
      fx = b.fx = fxSystem(b);
      const H0 = envHook(b.game);
      if (H0 && H0.swarm && !b.showcase) {  // rise from the stage's own bone pile
        const band = b.game.world && b.game.world.band;
        b.pos.x = H0.swarm.x; b.pos.z = band ? Math.max(band.zMin + 0.3, Math.min(band.zMax - 0.3, H0.swarm.z)) : H0.swarm.z;
        if (b.prevPos) b.prevPos.copy(b.pos);
      } else pile = bonePile(fx, b.pos.x, b.pos.z - 0.2);
      capeFx = cape(fx, b, { color: '#4a1a1a', trim: '#b8903a', lining: '#2c1a14',   // C2 r1: dark oxblood (ref morvane.png; a hue break from the green hall) now that it is key-lit
        width: 1.0, length: 1.0, top: 0.8 });
      const H = envHook(b.game);
      if (opts.captives !== false && !(H && H.captives === false)) {
        try { capt = await captives(fx, b.pos.x - 1.2, b.pos.z, { y: 4.4 }); } catch (e) { reportError('morvane.captives', e); }
      }
      if (opts.phase >= 2) { S.corrupt(b, true); b.phase = 2; }
    },
    relicPos(b) {
      const H = envHook(b.game);
      if (H && H.relic) return H.relic;
      return { x: b.pos.x + 3.5, y: 4.2, z: b.pos.z - 4.5 };
    },
    /** Apply the corrupted look (coils, green veins, bulk). instant = showcase phase=2. */
    corrupt(b, instant = false) {
      if (!coils) coils = serpentCoils(fx, b);
      coilTarget = 1; if (instant) coilGrow = 1;
      veins = 1;
      if (b.lightRig) b.lightRig.k = 1.15;   // r6: the relic's copper fire burns brighter on him in phase 2
      // r6: copper-ember corruption veins (was witch-green #1c8a3a — green-on-green vanished into the lime hall)
      for (const m of b.flashMaterials) { if (m.userData.baseEmissive) { m.userData.baseEmissive.set('#a8401a'); m.userData.baseEmissiveIntensity = 0.15; m.emissive.set('#a8401a'); m.emissiveIntensity = 0.15; } }
      if (b.modelRoot) b.modelRoot.scale.multiplyScalar(1.12);   // phase 2 towers (critic r2: larger phase 2)
      b.height *= 1.08;
    },
    intro(b, t) {
      const g = b.game;
      introT = t;
      const H = b.height;
      if (t === 1) {
        if (g.cameraRig && g.cameraRig.drama) cam = g.cameraRig.drama({ focus: b, distance: 9, height: 2.7, fov: 30, lookHeight: H * 0.5, in: 0.5, hold: null, priority: 4 });
        swarm = snakeSwarm(fx, { x: b.pos.x, y: H * 0.88, z: b.pos.z }, { n: 20, radius: 3.6 });
        if (g.audio && g.audio.play) g.audio.play('roar', { volume: 0.5, pitch: 0.6 });
      }
      if (t > 1 && t < 110 && t % 3 === 0 && g.vfx && g.vfx.alpha) g.vfx.alpha.emit({ pos: [b.pos.x + (Math.random() - 0.5) * 3, 0.3, b.pos.z + (Math.random() - 0.5) * 1.5], vel: [0, 0.6, 0], life: 2.2, size: [0.8, 2.2], color: ['#0c1a10', '#0c1a10'], alpha: [0.55, 0], drag: 0.8 });
      if (t === 92) {
        b.view.visible = true; if (b.modelRoot) b.modelRoot.position.y = -H * 0.9;
        b.play('getup', { restart: true, fade: 0, duration: 1.1, fallback: ['idle'] });
        b.flash(WITCH.hot, 30, 1.6);
        if (g.vfx && g.vfx.shape) { g.vfx.shape.emit({ shape: 'ring', pos: [b.pos.x, H * 0.85, b.pos.z + 0.3], size: [2.4, 2.4], life: 0.5, color: [WITCH.core, WITCH.mid], intensity: 4, grow: [0.3, 1.2] }); g.vfx.shape.emit({ shape: 'glow', pos: [b.pos.x, H * 0.85, b.pos.z + 0.3], size: [1.3, 1.3], life: 0.4, color: [WITCH.hot, WITCH.mid], intensity: 3 }); }
      }
      if (t >= 92 && t <= 140 && b.modelRoot) { const k = (t - 92) / 48; b.modelRoot.position.y = -H * 0.9 * (1 - (1 - (1 - k) ** 3)); b.view.visible = true; }
      if (t < 92) b.view.visible = false;
      if (t === 118 && swarm) { swarm.dispose(); swarm = null; }
      if (t === 150) {
        b.play('taunt', { restart: true, fade: 0.1, fallback: ['idle'] });
        b.announce();
        if (g.cameraRig && g.cameraRig.shake) g.cameraRig.shake(0.55);
        if (g.cameraRig && g.cameraRig.punch) g.cameraRig.punch(0.6, 10);
      }
      if (t >= 215) { if (b.modelRoot) b.modelRoot.position.y = 0; if (cam) { cam.release(); cam = null; } return true; }
      return false;
    },
    phaseShift(b, t) {
      const g = b.game, H = b.height;
      if (t === 1) {
        if (g.cameraRig && g.cameraRig.drama) cam = g.cameraRig.drama({ focus: b, distance: 12, height: 3.6, fov: 31, lookHeight: H * 0.5, in: 0.4, hold: null, priority: 4 });
        b.play('summon', { restart: true, fade: 0.1, duration: 1.4 });
        g.slowmo(0.6, 0.8);
        g.bus.emit('boss:corrupt', { boss: b });
      }
      const rp = S.relicPos(b);
      if (t < 110 && t % 2 === 0 && g.vfx && g.vfx.shape) {
        const a = new THREE.Vector3(rp.x, rp.y, rp.z), c = new THREE.Vector3(b.pos.x, H * 0.7, b.pos.z);
        const d = c.clone().sub(a), L = d.length(); d.normalize();
        const k = Math.random();
        const p = a.clone().addScaledVector(d, L * k);
        g.vfx.shape.emit({ shape: 'line', mode: 'axial', pos: [p.x, p.y, p.z], dir: [d.x, d.y, d.z], size: [L * 0.35, 0.18], life: 0.12, color: ['#ffe2b0', '#ff7a30'], intensity: 5 });
        g.vfx.add.emit({ pos: [p.x, p.y, p.z], vel: [d.x * 6, d.y * 6, d.z * 6], life: 0.4, size: [0.1, 0.02], color: ['#ffd8a0', WITCH.mid], intensity: 5 });
      }
      if (t % 24 === 0) b.flash(WITCH.hot, 6, 1.2);
      if (t === 60) { S.corrupt(b); if (g.audio && g.audio.play) g.audio.play('roar', { volume: 0.9, pitch: 0.7 }); }
      if (t === 100) {
        const A = envHook(g), band = g.levels && g.levels.stage && g.cameraRig ? g.cameraRig.visibleRange(0) : { xMin: b.pos.x - 8, xMax: b.pos.x + 8 };
        const x0 = (A && A.arena && A.arena.x) ? A.arena.x[0] : band.xMin + 1, x1 = (A && A.arena && A.arena.x) ? A.arena.x[1] : band.xMax - 1;
        if (!(A && A.stageCracks)) { cracks = arenaCracks(fx, x0, x1); cracks.burst(); }  // stage 5 cracks itself on BOSS_PHASE 2
        if (A && typeof A.crack === 'function') try { A.crack(2); } catch (e) { reportError('stage5.crack', e); }
        if (g.cameraRig && g.cameraRig.shake) g.cameraRig.shake(0.8);
        b.play('taunt', { restart: true, fade: 0.1 });
      }
      if (t >= 175) { if (cam) { cam.release(); cam = null; } return true; }
      return false;
    },
    onPhase(b, phase) { if (phase >= 2 && b.brain && b.brain.onPhase) b.brain.onPhase(phase); },
    update(b) {
      if (fx) fx.update();
      witchHand(b);
      if (cracks) cracks.update();
      if (b.attack && b.moveId === 'lunge') strike = Math.min(1, strike + 0.12); else strike = Math.max(0, strike - 0.06);
    },
    render(b, alpha, dt) {
      const time = b.game.time;
      if (swarm && introT >= 0) swarm.update(Math.min(1, introT / 110), time);
      if (capeFx) capeFx.update(dt, time);
      if (coils) { coilGrow += (coilTarget - coilGrow) * Math.min(1, dt * 1.6); const lying = b.fsm.is('knockdown', 'down', 'getup') ? 0.25 : 1; coils.update(time, coilGrow * (1 - dissolve) * lying, strike); }
      if (capt) capt.update(dt, time);
      if (veins && b.flashMaterials.length && !b._flash.t) {
        const k = 0.13 + 0.07 * Math.sin(time * 3.2);   // r6: ember veins are a pulse, not a body wash
        for (const m of b.flashMaterials) { m.emissiveIntensity = k; }
      }
    },
    async finale(b) {
      const g = b.game;
      await g.wait(50);
      b.play('hit_high', { restart: true, fade: 0.1, duration: 1.2 });
      const rp = S.relicPos(b);
      g.bus.emit('boss:relicFree', { boss: b, pos: rp });
      const HR = envHook(g);
      if (HR && HR.relicGroup) HR.relicGroup.visible = false;  // the stage's hovering relic tears free → our flying ax
      const ax = await copperAxImpale(fx, b, { from: rp });
      b.play('taunt', { restart: true, fade: 0.05, speed: 0.5 });
      b.flash('#ff9a50', 40, 2);
      // unravel into snakes + witchfire smoke
      swarm = snakeSwarm(fx, { x: b.pos.x, y: b.height * 0.6, z: b.pos.z }, { n: 16, radius: 4.2 });
      for (let i = 0; i <= 110; i++) {
        const k = i / 110;
        dissolve = k;
        if (swarm) swarm.update(1 - k, g.time);
        if (b.modelRoot) { b.modelRoot.scale.y = Math.max(0.02, b.modelRoot.scale.x * (1 - k * 0.98)); b.modelRoot.position.y = -k * 0.3; }
        if (i % 3 === 0 && g.vfx && g.vfx.alpha) g.vfx.alpha.emit({ pos: [b.pos.x + (Math.random() - 0.5) * 1.6, 0.3 + Math.random() * b.height * (1 - k), b.pos.z], vel: [0, 1.2, 0], life: 1.8, size: [0.7, 1.8], color: ['#0c1a10', '#0c1a10'], alpha: [0.6, 0], drag: 0.8 });
        if (i % 2 === 0 && g.vfx && g.vfx.add) g.vfx.add.emit({ pos: [b.pos.x + (Math.random() - 0.5), Math.random() * b.height * (1 - k), b.pos.z], vel: [0, 2.5, 0], life: 0.8, size: [0.09, 0.01], color: [WITCH.core, WITCH.mid], intensity: 5 });
        await g.wait(1);
      }
      b.view.visible = false;
      if (ax) { ax.position.set(b.pos.x, 0.9, b.pos.z + 0.2); ax.rotation.set(0, 0, Math.PI * 0.9); }
      if (swarm) { swarm.dispose(); swarm = null; }
      const HL = envHook(g);
      if (capt) capt.lower(3.2); else if (HL && HL.lowerCaptives) HL.lowerCaptives();
      const lowered = !!(capt || (HL && HL.lowerCaptives));
      if (lowered) g.bus.emit('boss:captivesLowered', { boss: b });
      await g.wait(lowered ? 220 : 60);
    },
    dispose(b) {
      if (cam) { cam.release(); cam = null; }
      if (b.brain && b.brain.dispose) b.brain.dispose();
      if (fx) fx.dispose();
      pile = null;
    },
  };
  return S;
}
