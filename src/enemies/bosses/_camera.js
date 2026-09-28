// Boss-fight camera mode (bosses agent; CameraRig.setMode API). Started by the hook runner when a boss wave spawns and
// held until the finale token dies (or the boss leaves the world — continue/stage change). Critic r2: in 3/5 in-stage
// fights the boss sat on/over the right edge of the frame (arena locks end at the stage edge and bosses back into it).
//   - framing target: the centroid of every live hero + boss member, biased 35 % toward the arena (lock) centre;
//   - the lead boss is kept inside the centre 68 % of the frame, every hero/boss inside 90 % (pull-out up to ×1.3);
//   - a slightly higher, slightly wider base framing (bosses stand 1.35–1.6× hero height);
//   - arena "soft walls": once a boss member has walked into the arena it cannot back further than the point where
//     the locked camera still holds it inside the centre ~50 % (knockback/retreats stop there).
//   const cam = bossCam(game, { lead, members, arena: [x0, x1], wallLeft = .3, wallRight = .7 }) · cam.stop()
//   (wall* = frame fractions the boss may reach when the camera sits at a lock end; stage 3 keeps the Wyrm Rider
//   left of the eagle's head, a foreground prop that hid him)
import { clamp, damp, lerp } from '../../core/math.js';
import { fadeOccluders } from './_occluders.js';

const INNER = 0.56, OUTER = 0.88, EDGE = 0.9, BIAS = 0.05, LEADPULL = 0.5;
// r5 focal framing: lead feet at FEET ndc (−1 bottom), lead silhouette ≈ SPAN of frame height; every combatant's feet
// above BOT, head below TOPN (ndc); lead-boss camera depth in [DMIN, base×DMAXK]
const FEET = -0.66, SPAN = 0.52, BOT = 0.94, TOPN = 0.9, DMIN = 7.2, DMAXK = 1.3;

export function bossCam(game, { lead, members, arena, wallLeft = 0.35, wallRight = 0.65 } = {}) {
  const rig = game.cameraRig;
  if (!rig || !rig.setMode || !lead) return { stop() {} };
  const list = () => (members ? (typeof members === 'function' ? members() : members) : (lead.members || [lead]));
  const base = rig.base;
  const framing = { distance: base.distance, height: base.height, lookHeight: base.lookHeight, fov: base.fov };
  // stage pitch lowered 1.5° (a more heroic, upward-leaning view of the boss), kept within 5–9°
  const pitch = clamp(Math.atan2(base.height - base.lookHeight, base.distance) - 0.026, 0.087, 0.157);
  const dMax = base.distance * DMAXK;
  let depth = null, breath = 0;
  const offBus = [];
  if (game.bus && game.bus.on) for (const ev of ['boss:summon', 'boss:rally', 'boss:phaseShift', 'boss:eruption', 'boss:corrupt'])
    offBus.push(game.bus.on(ev, () => { breath = 1.6; }));
  const inside = new WeakSet();
  let stopped = false, hwNow = null;
  const occ = game.params && game.params.get && game.params.get('bossfade') === '0' ? null : fadeOccluders(game, { members: () => list() });
  const dt = 1 / 60;
  const space = !(game.params && game.params.get && game.params.get('bossspace') === '0');
  // SPACING RULE (critic r3: heroes standing in the lane in front of the boss hid it): a hero that stands between the
  // camera and a boss member — out of that boss's attack lane (|dz| > LANE, so he could not hit it anyway) and over
  // its screen body (|dx| < body half-width) — is eased sideways out of the boss's silhouette at ≤ PUSH m/s (like a
  // soft body block). Heroes fighting IN the lane, grabbed or behind the boss are never moved.
  const LANE = 0.45, PUSH = 2.6;
  const spacing = (B, H) => {
    const cz = game.camera ? game.camera.position.z : 99;
    for (const m of B) {
      const side = Math.sign(cz - m.pos.z) || 1;
      const half = Math.max(0.75, (m.radius || 0.5) * 1.4) + 0.3 + (m.mountedOn ? 0.5 : 0);
      for (const h of H) {
        const dz = (h.pos.z - m.pos.z) * side;
        if (dz < LANE || dz > 3.2 || h.mountedOn && h.mountedOn === m.mountedOn) continue;
        const dx = h.pos.x - m.pos.x, ax = Math.abs(dx);
        if (ax >= half) continue;
        const lk = rig.lock, mid = lk ? (lk.xMin + lk.xMax) / 2 : m.pos.x;
        const dir = ax > 0.05 ? Math.sign(dx) : (m.pos.x < mid ? 1 : -1);
        const step = Math.min(half - ax, PUSH * dt * (0.4 + 0.6 * (1 - ax / half)));
        h.pos.x += dir * step;
      }
    }
  };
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
      if (space) spacing(B, H);
      const lk = rig.lock || (arena ? { xMin: arena[0], xMax: arena[1] } : null);
      const mid = lk ? (lk.xMin + lk.xMax) / 2 : null;
      const all = [...B, ...H];
      let xMin = Infinity, xMax = -Infinity, cx = 0, cz = 0;
      for (const a of all) { xMin = Math.min(xMin, a.pos.x); xMax = Math.max(xMax, a.pos.x); cx += a.pos.x; cz += a.pos.z; }
      cx /= all.length; cz /= all.length;
      // r5 FOCAL FRAMING (critic r4: lead boss only 32–39 % of frame height, bottom quarter empty floor): a lower,
      // closer camera solved each tick — the lead boss's feet sit at FEET ndc and its silhouette spans SPAN of the
      // frame; the camera then backs off (×1.04 steps) only as far as needed to keep every combatant's head, feet and
      // x-spread inside the frame, plus a short "breath" out on big moves (summon / rally / phase shift / eruption).
      const lb = (lead.members ? B[0] : (visible(lead) ? lead : B[0]));
      const top = (a) => { let t = (a.pos.y || 0) + (a.height || 2); const mt = a.mountedOn; if (mt && mt.pos) t = Math.max(t, (mt.pos.y || 0) + (mt.height || 0)); return t; };
      const Hb = Math.max(1.6, top(lb));
      const tf = Math.tan((framing.fov * Math.PI / 180) / 2), asp = (game.camera && game.camera.aspect) || 16 / 9;
      const fz = rig.focus ? rig.focus.z : cz, zb = lb.pos.z;
      const off = Math.atan(-FEET * tf);                      // angle of the lead's feet below the view axis
      let dd = clamp(Hb / (tf * SPAN * 2), DMIN, dMax);         // lead-boss depth for the target span
      // r5: frame centre leans toward the lead boss (critic: focal point), mildly toward the arena centre; the zoom is
      // solved for the symmetric group spread (tightest shot) and the centre is then clamped into the feasible band
      let c = lerp(cx, lb.pos.x, LEADPULL);
      if (mid !== null) c = lerp(c, mid, BIAS);
      if (lk) { const hw0 = rig.halfWidth(framing); c = clamp(c, lk.xMin + hw0, Math.max(lk.xMin + hw0, lk.xMax - hw0)); }
      const spreadX = (xMax - xMin) / 2 + 0.9;
      const ok = (d) => {
        const h = d * Math.tan(pitch + off), D = d - (fz - zb);
        for (const a of all) {
          const da = Math.max(2, D + fz - a.pos.z), y0 = a.pos.y || 0;
          if (Math.tan(Math.atan((h - y0) / da) - pitch) / tf > BOT) return false;          // feet below the frame
          if (Math.tan(pitch - Math.atan((h - top(a)) / da)) / tf > TOPN) return false;     // head above the frame
          if (spreadX > EDGE * Math.hypot(da, h - top(a) * 0.5) * tf * asp) return false;
        }
        return true;
      };
      for (let i = 0; i < 16 && dd < dMax && !ok(dd); i++) dd = Math.min(dMax, dd * 1.04);
      if (breath > 0) { dd *= 1 + 0.14 * Math.min(1, breath / 0.4); breath -= dt; }
      depth = depth === null ? dd : damp(depth, dd, dd > depth ? 3.2 : 1.4, dt);
      const hC = depth * Math.tan(pitch + off), Dc = Math.max(4, depth - (fz - zb));
      framing.distance = damp(framing.distance, Dc, 3, dt);
      framing.height = damp(framing.height, hC, 3, dt);
      framing.lookHeight = damp(framing.lookHeight, hC - Dc * Math.tan(pitch), 3, dt);
      const hw = rig.halfWidth(framing);
      hwNow = hw;
      const bl = lb.pos.x;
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
    occluders: occ,
    stop() { if (stopped) return; stopped = true; for (const f of offBus) try { f && f(); } catch (e) { /* */ } if (occ) { occ.stop(); if (game.removeSystem) game.removeSystem('boss.occluders'); } rig.clearMode(mode); if (game._bossCam === api) game._bossCam = null; },
  };
  // the fader runs as its own system: intro / drama cameras override this mode's desired() but must fade too
  if (occ && game.addSystem) game.addSystem({ name: 'boss.occluders', order: 95, update: () => { if (stopped) return; if (gone()) { api.stop(); return; } occ.update(dt); } });
  rig.setMode(mode);
  game._bossCam = api;
  return api;
}
