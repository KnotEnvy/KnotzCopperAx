// Small glint/sparkle (pickups, pots, UI anchors). opts: { pos, color, count }
export default {
  id: 'sparkle',
  spawn(vfx, o = {}) {
    const r = vfx.rng, p = o.pos || { x: 0, y: 1, z: 0 };
    const c = o.color || '#9fd8ff';
    vfx.add.emit({ pos: p, life: 0.35, size: [0.2, 0.7], color: ['#ffffff', c], intensity: 3, shape: 'spark', rot: r.range(0, 1) });
    for (let i = 0; i < (o.count ?? 8); i++) {
      const a = r.range(0, Math.PI * 2);
      vfx.add.emit({ pos: p, vel: [Math.cos(a) * r.range(0.5, 2), r.range(0.5, 2.5), Math.sin(a) * 0.8], life: r.range(0.3, 0.7), size: [0.05, 0.01], color: ['#ffffff', c], intensity: 3, shape: 'soft', gravity: 3, drag: 2 });
    }
  },
};
