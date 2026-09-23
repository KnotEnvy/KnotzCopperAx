// Ground dust puff (landings, body falls, running steps). opts: { pos:{x,y,z}, amount: 0..1.5, color, groundY }
export default {
  id: 'dust',
  spawn(vfx, o = {}) {
    const r = vfx.rng, p = o.pos || { x: 0, y: 0, z: 0 };
    const amt = o.amount ?? 1;
    const n = Math.max(2, Math.round(10 * amt * vfx.scale));
    const gy = o.groundY || 0;
    for (let i = 0; i < n; i++) {
      const a = r.range(0, Math.PI * 2), sp = r.range(0.6, 2.4) * (0.5 + amt * 0.6);
      vfx.alpha.emit({
        pos: [p.x + Math.cos(a) * 0.15, gy + 0.08, p.z + Math.sin(a) * 0.1],
        vel: [Math.cos(a) * sp, r.range(0.2, 0.9), Math.sin(a) * sp * 0.6],
        life: r.range(0.5, 1.0), size: [0.25 * (0.6 + amt * 0.4), r.range(0.8, 1.3) * (0.6 + amt * 0.5)],
        color: [[0.42, 0.34, 0.27, 0.55], [0.36, 0.3, 0.25, 0]], shape: 'smoke', drag: 3, gravity: -0.3, rot: r.range(0, 6.28), spin: r.range(-1, 1),
      });
    }
  },
};
