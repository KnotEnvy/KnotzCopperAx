// Iron Chancellor Varkhul — visual attachments (chain-and-spiked-ball flail, tattered cloak) + intro / phaseShift
// choreography (bosses agent; paired with types/boss_varkhul.js and src/ai/bosses/varkhul.js).
import * as THREE from 'three';
import { fxSystem, cape } from './_fx.js';
import { reportError } from '../../core/log.js';
import { revealCam, introStandoff } from './_camera.js';

function envOf(g) {
  const reg = typeof window !== 'undefined' && window.__KCA && window.__KCA.registry && window.__KCA.registry.stage4;
  return (g.levels && g.levels.env) || reg || null;
}

/** Iron chain (12 interlocking instanced links — 5 read as floating dots in the r8 stills) + spiked ball driven by damped verlet from the mace's `head_tip` anchor; attack moves override
 *  the ball target so smash slams the ground ahead and sweep/spin whip it around a wide arc. */
function flailRig(fx, b) {
  const game = b.game, H = b.height;
  const g = new THREE.Group(); g.name = 'varkhul_flail';
  const N = 12, L = H * 0.42;
  const linkMat = new THREE.MeshStandardMaterial({ color: '#26282e', roughness: 0.45, metalness: 0.85 });
  const linkGeo = new THREE.TorusGeometry(H * 0.02, H * 0.0065, 6, 10);
  const links = new THREE.InstancedMesh(linkGeo, linkMat, N);
  links.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  g.add(links);
  const ball = new THREE.Group(); g.add(ball);
  const fallback = () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(H * 0.085, 1), new THREE.MeshStandardMaterial({ color: '#1c1e24', roughness: 0.4, metalness: 0.88 }));
    for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(H * 0.018, H * 0.06, 6), m.material); const d = new THREE.Vector3().randomDirection(); s.position.copy(d.clone().multiplyScalar(H * 0.08)); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); m.add(s); }
    return m;
  };
  game.assets.instance('boss_varkhul_ball').then((inst) => {
    const r = inst && inst.source === 'glb' ? inst.root : fallback();
    if (inst && inst.source === 'glb') r.scale.setScalar(H / 2.0);          // built at the 2 m reference; ring at origin
    r.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    ball.add(r);
  }).catch((e) => { reportError('varkhul.ball', e); ball.add(fallback()); });
  fx.add(g);
  const anchor = new THREE.Vector3(), p = new THREE.Vector3(b.pos.x, 0.3, b.pos.z), prev = p.clone();
  const tmp = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let tip = null;
  const findTip = () => { const w = b.model && b.model.weapon; if (w) tip = w.getObjectByName('head_tip') || w; };
  return {
    ball: p, drive: null,
    update(dt) {
      if (!tip) findTip();
      if (tip) tip.getWorldPosition(anchor); else anchor.set(b.pos.x + b.facing * 0.6, H * 0.45, b.pos.z);
      const vel = tmp.copy(p).sub(prev).multiplyScalar(0.985);
      prev.copy(p);
      p.add(vel); p.y -= 9.8 * dt * dt * 1.2;
      if (this.drive) p.lerp(this.drive, Math.min(1, dt * 14));
      const d = tmp.copy(p).sub(anchor), len = d.length();
      if (len > L) p.copy(anchor).addScaledVector(d.normalize(), L);
      if (p.y < H * 0.07) p.y = H * 0.07;
      ball.position.copy(p);
      const dir = tmp.copy(p).sub(anchor); const dl = dir.length() || 1; dir.divideScalar(dl);
      q.setFromUnitVectors(up, dir);
      for (let i = 0; i < N; i++) {
        const k = (i + 0.5) / N;
        const pos = anchor.clone().lerp(p, k); pos.y -= Math.sin(k * Math.PI) * Math.max(0, L - dl) * 0.5;
        const qi = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, (i % 2) * Math.PI / 2));
        m4.compose(pos, qi, new THREE.Vector3(1, 1, 1)); links.setMatrixAt(i, m4);
      }
      links.instanceMatrix.needsUpdate = true;
    },
  };
}

export function varkhulScript() {
  let fx = null, capeFx = null, flail = null, cam = null, strode = false;
  const S = {
    async setup(b, opts = {}) {
      fx = b.fx = fxSystem(b);
      capeFx = cape(fx, b, { color: '#6c1a1e', trim: '#d0a450', lining: '#a07834',   // C2 r1: darker now that the cape is key-lit (read coral)
        width: 1.05, length: 0.95, top: 0.8 });
      flail = b.flail = flailRig(fx, b);
      b.homeX = b.pos.x;
      const gx = opts.hook && opts.hook.arena && opts.hook.arena.gateX;
      if (Number.isFinite(gx) && !opts.showcase) { b.pos.x = gx + 1.2; b.homeX = Math.max(b.homeX, gx - 1.6); b.gateStart = true; }
    },
    intro(b, t) {
      const g = b.game, env = envOf(g);
      if (t === 1) {
        if (env && env.sp && typeof env.sp.openInner === 'function') try { env.sp.openInner(); } catch (e) { reportError('stage4.openInner', e); }
        if (env && env.storm && typeof env.storm.strike === 'function') try { env.storm.strike(); } catch (e) { reportError('stage4.strike', e); }
        // C2 r12: the shared reveal camera (_camera.js revealCam — heroes framed with him, feet clear of the card)
        if (/[?&]bossreveal=0/.test(typeof location !== 'undefined' ? location.search : '')) { if (g.cameraRig && g.cameraRig.drama) cam = g.cameraRig.drama({ focus: b, distance: 11, height: 3.0, fov: 30, lookHeight: b.height * 0.5, in: 0.6, hold: null, priority: 4 }); }
        else cam = revealCam(b, { yaw: 8, fill: 0.46, lift: 0.1 });   // crest + flail spin rise well over his 3.15 m
        b.view.visible = true;
      }
      if (cam && cam.tick) { cam.tick(t); introStandoff(b, t, 3.2); }
      // stride out from the gate to the fighting spot
      if (!strode) {
        const dx = b.homeX - b.pos.x;
        if (Math.abs(dx) > 0.25 && t < 80) { b.vel.x = Math.sign(dx) * 2.4; b.setFacing(dx); if (t % 30 === 1) b.play('walk', { fade: 0.2, loop: true }); return false; }
        strode = true; b.vel.x = 0; b.faceToward(b.heroes()[0] || { pos: { x: b.pos.x - 1 } });
        b.play('flail_spin', { restart: true, fade: 0.15, duration: 1.0 });
        b.introMark = t;
      }
      const k = t - (b.introMark ?? t);
      if (k === 28) {
        b.play('taunt', { restart: true, fade: 0.1 });
        b.announce();
        if (env && env.storm && typeof env.storm.strike === 'function') try { env.storm.strike(); } catch (e) { reportError('stage4.strike', e); }
        if (g.cameraRig && g.cameraRig.shake) g.cameraRig.shake(0.5);
      }
      if (k >= 92) { if (cam) { cam.release(); cam = null; } return true; }
      return false;
    },
    phaseShift(b, t) {
      const g = b.game;
      if (t === 1) {
        if (g.cameraRig && g.cameraRig.drama) cam = g.cameraRig.drama({ focus: b, distance: 12, height: 3.4, fov: 31, lookHeight: b.height * 0.5, in: 0.4, hold: null, priority: 4 });
        b.play('summon', { restart: true, fade: 0.1, duration: 1.3 });
        b.flash('#ffd080', 20, 1.4);
        g.bus.emit('boss:rally', { boss: b });
        if (b.brain && b.brain.callWall) b.brain.callWall();
      }
      if (t === 70) b.play('taunt', { restart: true, fade: 0.1 });
      if (t >= 130) { if (cam) { cam.release(); cam = null; } return true; }
      return false;
    },
    update(b) { if (fx) fx.update(); },
    render(b, alpha, dt) {
      const time = b.game.time;
      if (capeFx) capeFx.update(dt, time);
      if (flail) {
        const run = b.attack, H = b.height;
        flail.drive = null;
        if (run && b.moveId && b.moveId.startsWith('flail')) {
          const d = run.def, f = run.frame, s = d.startup || 0, a = d.active || 1;
          const k = Math.max(0, Math.min(1, (f - s * 0.4) / (s * 0.6 + a)));
          const fwd = b.facing;
          if (b.moveId === 'flail_smash') flail.drive = new THREE.Vector3(b.pos.x + fwd * H * (k < 0.7 ? -0.2 + k * 0.6 : 1.1), H * (k < 0.7 ? 1.2 : 0.1 + (1 - k) * 2), b.pos.z);
          else if (b.moveId === 'flail_sweep') { const ang = -2.2 + k * 3.6; flail.drive = new THREE.Vector3(b.pos.x + Math.cos(ang) * H * 0.85 * fwd, H * 0.45, b.pos.z + Math.sin(ang) * H * 0.6); }
          else if (b.moveId === 'flail_spin') { const ang = time * 9; flail.drive = new THREE.Vector3(b.pos.x + Math.cos(ang) * H * 0.75, H * 0.55, b.pos.z + Math.sin(ang) * H * 0.55); }
        }
        flail.update(Math.min(dt, 1 / 30));
      }
    },
    dispose(b) { if (cam) { cam.release(); cam = null; } if (b.brain && b.brain.dispose) b.brain.dispose(); if (fx) fx.dispose(); },
  };
  return S;
}
