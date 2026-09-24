// Perfect dodge "time ripple": chromatic ripple rings around the hero + orbiting motes + a short desaturating
// CA pulse (the slow-mo itself is the Hero's). opts: { actor } or { pos }
export default {
  id: 'time_ripple',
  spawn(vfx, o = {}) {
    const a = o.actor, r = vfx.rng;
    const gy = a ? vfx.groundY(a) : 0;
    const p = a ? { x: a.pos.x, y: gy + (a.height || 1.8) * 0.55, z: a.pos.z + 0.2 } : (o.pos || { x: 0, y: 1, z: 0 });
    const pos = [p.x, p.y, p.z];
    // two offset rings (cyan / magenta) read as a lens ripple
    vfx.shape.emit({ shape: 'ripple', pos, size: [4.2, 4.2], life: 0.5, color: ['#bff4ff', '#4a9cff'], intensity: 1.1, ease: 'out', p0: [0.06, 0.03, 0.09, 0.8], p1: [0.95, 0.012, 0.14, 0.4] });
    vfx.shape.emit({ shape: 'ripple', pos, size: [4.3, 4.3], life: 0.5, delay: 0.03, color: ['#ffc8f4', '#a040ff'], intensity: 0.55, ease: 'out', p0: [0.05, 0.025, 0.09, 0.5], p1: [0.93, 0.01, 0.14, 0.2] });
    vfx.shape.emit({ shape: 'ring', mode: 'plane', pos: [p.x, gy + 0.03, p.z - 0.2], size: [3.2, 3.2], life: 0.45, color: ['#c8f4ff', '#3a70ff'], intensity: 0.8, p0: [0.1, 0.12, 0.3, 1], p1: [0.95, 0.02, 0.3, 1] });
    vfx.shape.emit({ shape: 'glow', pos, size: [0.9, 0.9], life: 0.18, color: ['#e8fbff', '#6ab0ff'], intensity: 0.9, p0: [3, 0.6] });
    for (let i = 0; i < Math.round(14 * vfx.scale); i++) {
      const ang = r.range(0, Math.PI * 2), rad = r.range(0.35, 0.8);
      vfx.add.emit({ pos: [p.x + Math.cos(ang) * rad, p.y + Math.sin(ang) * rad * 1.2, p.z], vel: [-Math.sin(ang) * 1.6, Math.cos(ang) * 1.6 + 0.4, 0], life: r.range(0.35, 0.7), size: [0.05, 0.015], color: ['#e8fbff', '#4a8cff'], intensity: 2.5, shape: 'ember', drag: 2 });
    }
    const post = vfx.game.renderer && vfx.game.renderer.post;
    if (post) post.pulse({ ca: 0.004, desat: 0.35, duration: 0.55 });
  },
};
