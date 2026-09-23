// Impact spark: core flash + hot streak sparks sprayed along the hit direction + (heavy) shock ring + embers
// + a point-light pop. opts: { point:{x,y,z}, dir:±1, level:'light'|'heavy'|'magic', damage, blocked, killed }
export default {
  id: 'hit_spark',
  spawn(vfx, o = {}) {
    const r = vfx.rng, p = o.point || { x: 0, y: 1, z: 0 };
    const dir = o.dir || 1;
    const heavy = o.level === 'heavy' || o.killed;
    const k = vfx.scale;
    const hot = o.blocked ? '#bcd8ff' : '#ffd79a';
    const tail = o.blocked ? '#4a78ff' : '#ff4a12';
    // Core flash (two layers: tight white-hot + wide warm glow).
    vfx.add.emit({ pos: p, life: 0.07, size: [0.5, heavy ? 1.7 : 1.1], color: ['#ffffff', hot], intensity: 5, shape: 'soft' });
    vfx.add.emit({ pos: p, life: heavy ? 0.16 : 0.1, size: [0.9, heavy ? 2.6 : 1.6], color: [hot, tail], intensity: 1.6, shape: 'soft' });
    vfx.add.emit({ pos: p, life: heavy ? 0.12 : 0.08, size: [heavy ? 1.2 : 0.7, heavy ? 1.8 : 1.0], color: ['#ffffff', hot], intensity: 3, shape: 'spark', rot: r.range(0, Math.PI) });
    // Streak sparks in a cone along the hit direction.
    const n = Math.round((heavy ? 22 : 12) * k);
    for (let i = 0; i < n; i++) {
      const sp = r.range(5, heavy ? 16 : 11);
      const a = r.range(-0.9, 0.9), up = r.range(-0.35, 1.0);
      vfx.add.emit({
        pos: p, vel: [dir * Math.cos(a) * sp, up * sp * 0.7, Math.sin(a) * sp * 0.6],
        life: r.range(0.12, heavy ? 0.36 : 0.26), size: [r.range(0.035, 0.06), 0.012], color: ['#fff2c8', tail], intensity: 4,
        shape: 'streak', stretch: 0.02, gravity: 14, drag: 3.5,
      });
    }
    // Embers that linger and fall.
    const ne = Math.round((heavy ? 10 : 4) * k);
    for (let i = 0; i < ne; i++) {
      vfx.add.emit({ pos: p, vel: [dir * r.range(0.5, 3.5), r.range(1, 4), r.range(-1.5, 1.5)], life: r.range(0.4, 0.9), size: [0.05, 0.02], color: ['#ffb060', '#ff3000'], intensity: 3, shape: 'soft', gravity: 5, drag: 1.5 });
    }
    if (heavy) {
      vfx.add.emit({ pos: p, life: 0.2, size: [0.3, 2.4], color: [hot, tail], intensity: 1.8, shape: 'ring' });
    }
    vfx.light(p, { color: o.blocked ? 0x88aaff : 0xffa050, intensity: heavy ? 55 : 25, distance: heavy ? 9 : 6, life: heavy ? 0.18 : 0.1 });
  },
};
