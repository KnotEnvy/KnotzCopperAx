// Boss-fight camera mode (bosses agent; CameraRig.setMode API). Started by the hook runner when a boss wave spawns and
// held until the finale token dies (or the boss leaves the world — continue/stage change). Critic r2: in 3/5 in-stage
// fights the boss sat on/over the right edge of the frame (arena locks end at the stage edge and bosses back into it).
//   - framing target: the centroid of every live hero + boss member, biased 35 % toward the arena (lock) centre;
//   - the lead boss is kept inside the centre 68 % of the frame, every hero/boss inside 90 % (pull-out up to ×1.3);
//   - a slightly higher, slightly wider base framing (bosses stand 1.35–1.6× hero height);
//   - arena "soft walls": once a boss member has walked into the arena it cannot back further than the point where
//     the locked camera still holds it inside the centre ~50 % (knockback/retreats stop there).
//   const cam = bossCam(game, { lead, members, arena: [x0, x1], wallLeft = .25, wallRight = .75 }) · cam.stop()
//   (wall* = frame fractions the boss may reach when the camera sits at a lock end; stage 3 keeps the Wyrm Rider
//   left of the eagle's head, a foreground prop that hid him)
import { clamp, damp, lerp } from '../../core/math.js';

const INNER = 0.68, OUTER = 0.88, EDGE = 0.9, MAXPULL = 1.3, BIAS = 0.35;

export function bossCam(game, { lead, members, arena, wallLeft = 0.25, wallRight = 0.75 } = {}) {
  const rig = game.cameraRig;
  if (!rig || !rig.setMode || !lead) return { stop() {} };
  const list = () => (members ? (typeof members === 'function' ? members() : members) : (lead.members || [lead]));
  const base = rig.base;
  const framing = { distance: base.distance * 1.05, height: base.height + 0.25, lookHeight: base.lookHeight + 0.3, fov: base.fov };
  const probe = { ...framing };
  const inside = new WeakSet();
  let stopped = false, hwNow = null;
  const dt = 1 / 60;
  const visible = (m) => m && m.alive !== false && !m.removed && (!m.view || m.view.visible !== false);
  const gone = () => {
    if (lead.token ? !lead.token.alive : lead.removed) return true;
    const L = list();
    return !L.length || L.every((m) => !m || m.removed || (m.world && m.world !== game.world));
  };
  const mode = {
    framing, blend: 1.2, id: 'boss',
    desired(d) {
      if (stopped) return null;
      if (gone()) { api.stop(); return null; }
      const B = list().filter(visible);
      if (!B.length) return null;
      const H = game.world.query({ kind: 'hero' }).filter((h) => h && !h.removed && h.alive !== false);
      const lk = rig.lock || (arena ? { xMin: arena[0], xMax: arena[1] } : null);
      const mid = lk ? (lk.xMin + lk.xMax) / 2 : null;
      const all = [...B, ...H];
      let xMin = Infinity, xMax = -Infinity, cx = 0, cz = 0;
      for (const a of all) { xMin = Math.min(xMin, a.pos.x); xMax = Math.max(xMax, a.pos.x); cx += a.pos.x; cz += a.pos.z; }
      cx /= all.length; cz /= all.length;
      const bl = (lead.members ? B[0] : (visible(lead) ? lead : B[0])).pos.x;
      // pull out just enough for the whole group (+ ~1 m of body/weapon margin each side)
      probe.distance = base.distance * 1.05;
      const hw0 = rig.halfWidth(probe);
      const need = Math.max((xMax - xMin) / 2 + 1.1, 0) / OUTER;
      const k = clamp(need / hw0, 1, MAXPULL);
      framing.distance = damp(framing.distance, base.distance * 1.05 * k, 1.6, dt);
      framing.height = base.height + 0.25 + (k - 1) * 1.2;
      framing.lookHeight = base.lookHeight + 0.3;
      const hw = rig.halfWidth(framing);
      hwNow = hw;
      let c = mid === null ? cx : lerp(cx, mid, BIAS);
      // constraints: lead boss inside the centre band, everyone inside the outer band
      const lo = Math.max(bl - INNER * hw, xMax + 0.6 - EDGE * hw), hi = Math.min(bl + INNER * hw, xMin - 0.6 + EDGE * hw);
      c = lo <= hi ? clamp(c, lo, hi) : clamp(c, bl - INNER * hw, bl + INNER * hw);
      // arena soft walls (the camera itself is still clamped to the lock by CameraRig)
      if (lk) {
        const wl = lk.xMin + hw * 2 * wallLeft + 0.4, wr = lk.xMax - hw * 2 * (1 - wallRight) - 0.4;   // frame fractions at the lock ends
        if (wl < wr) for (const m of B) {
          const x = m.pos.x;
          // latch once inside the walls, or once its entrance walk has ended (a flanker parked near the edge is
          // then eased in at ≤ 6 m/s instead of snapping)
          if (!inside.has(m)) { if ((x > wl && x < wr) || (m.fsm && !m.fsm.is('enter', 'bossWait', 'bossIntro'))) inside.add(m); else continue; }
          if (x > wr || x < wl) {
            const cl = clamp(x, wl, wr), nx = Math.abs(x - cl) > 0.4 ? x + Math.sign(cl - x) * 0.1 : cl;
            m.pos.x = nx; if (m.vel && Math.sign(m.vel.x) === Math.sign(x - nx)) m.vel.x = 0;
            const mt = m.mountedOn; if (mt && mt.pos) mt.pos.x = nx;
          }
        }
      }
      return { x: c, z: lerp(d.z, cz, 0.5) };
    },
  };
  const api = {
    mode, lead, members: () => list(),
    get halfWidth() { return hwNow; },
    stop() { if (stopped) return; stopped = true; rig.clearMode(mode); if (game._bossCam === api) game._bossCam = null; },
  };
  rig.setMode(mode);
  game._bossCam = api;
  return api;
}
