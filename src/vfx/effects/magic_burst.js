// Generic elemental burst used by the baseline spells. opts: { pos, element:'earth'|'fire'|'storm', power: 1..6 }
const PALETTE = {
  earth: { core: '#ffe0a0', mid: '#e08a3a', tail: '#6a3a1a', dust: [[0.45, 0.35, 0.25, 0.7], [0.3, 0.24, 0.2, 0]] },
  fire: { core: '#fff0c0', mid: '#ff7a20', tail: '#c01800', dust: [[0.25, 0.18, 0.15, 0.5], [0.15, 0.1, 0.1, 0]] },
  storm: { core: '#ffffff', mid: '#8fd0ff', tail: '#3a60ff', dust: [[0.4, 0.45, 0.55, 0.5], [0.3, 0.35, 0.45, 0]] },
};

export default {
  id: 'magic_burst',
  spawn(vfx, o = {}) {
    const r = vfx.rng, p = o.pos || { x: 0, y: 0, z: 0 };
    const pal = PALETTE[o.element] || PALETTE.fire;
    const pw = o.power ?? 1;
    const k = vfx.scale;
    const y = (p.y || 0) + 0.9;
    vfx.add.emit({ pos: [p.x, y, p.z], life: 0.25, size: [0.6, 3 + pw * 0.4], color: [pal.core, pal.mid], intensity: 4, shape: 'soft' });
    vfx.add.emit({ pos: [p.x, 0.15, p.z], life: 0.35, size: [0.4, 3.2 + pw * 0.3], color: [pal.mid, pal.tail], intensity: 2, shape: 'ring' });
    const n = Math.round((18 + pw * 6) * k);
    for (let i = 0; i < n; i++) {
      const a = r.range(0, Math.PI * 2), sp = r.range(3, 9 + pw);
      vfx.add.emit({ pos: [p.x, y, p.z], vel: [Math.cos(a) * sp, r.range(2, 9), Math.sin(a) * sp * 0.6], life: r.range(0.3, 0.8), size: [0.07, 0.02], color: [pal.core, pal.tail], intensity: 4, shape: 'streak', stretch: 0.02, gravity: 12, drag: 2 });
    }
    for (let i = 0; i < Math.round(8 * k); i++) {
      vfx.alpha.emit({ pos: [p.x + r.range(-0.5, 0.5), 0.2, p.z + r.range(-0.3, 0.3)], vel: [r.range(-1.5, 1.5), r.range(0.5, 2), r.range(-0.6, 0.6)], life: r.range(0.8, 1.4), size: [0.5, 1.8], color: pal.dust, shape: 'smoke', drag: 2, rot: r.range(0, 6), spin: r.range(-0.8, 0.8) });
    }
    vfx.light({ x: p.x, y, z: p.z }, { color: pal.mid, intensity: 80, distance: 10, life: 0.35 });
  },
};
