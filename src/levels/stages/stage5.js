// Stage 5 — Throne of Coils: the Adder King's obsidian hall, green witchfire, the Copper Ax relic.
// Foundation baseline (obsidian floor, pillars, witchfire braziers, relic glow); the stage-5 agent replaces it.
export default {
  id: 'stage5',
  number: 5,
  name: 'Throne of Coils',
  subtitle: 'FINAL STAGE',
  zBand: [-2.6, 2.6],
  extents: [-3, 44],
  playerStart: { x: 3, z: 0 },
  lighting: {
    sky: { top: '#020403', horizon: '#0e1a12', bottom: '#020302', sunDir: [0, 0.6, -1], sunColor: '#40ff80', sunGlow: 0.2 },
    sun: { color: '#a0ffc0', intensity: 1.2, dir: [0.1, 0.9, 0.5] },
    hemi: { sky: '#2a5a3a', ground: '#0a0a0a', intensity: 0.4 },
    rim: { color: '#50ff90', intensity: 2.4, dir: [0, 0.5, -1] },
    fog: { color: '#050a07', near: 16, far: 60 },
    env: { intensity: 0.3 },
    exposure: 1.15,
  },
  async build(ctx) {
    const { kit, THREE, group } = ctx;
    kit.ground(ctx, { x0: -20, x1: 80, z0: -14, z1: 10, colorA: '#0c0e0d', colorB: '#262b2a', seed: 31, scale: 10, rough: 0.6, normalStrength: 0.5 });
    const pillar = new THREE.CylinderGeometry(0.9, 1.1, 14, 10);
    pillar.translate(0, 7, 0);
    kit.scatter(ctx, pillar, kit.mat('#141816', { rough: 0.4 }), { count: 10, x0: -4, x1: 50, z0: -9, z1: -7, scale: [1, 1], yaw: false, name: 'pillars' });
    const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), kit.mat('#000000', { emissive: '#ff9a40', emissiveIntensity: 5 }));
    relic.position.set(38, 3, -7); group.add(relic);
    const f1 = kit.flicker(ctx, { pos: [10, 2.5, -6], color: '#40ff80', intensity: 26, distance: 16, speed: 12 });
    const f2 = kit.flicker(ctx, { pos: [30, 2.5, -6], color: '#40ff80', intensity: 26, distance: 16, speed: 12 });
    const spin = (dt, t) => { relic.rotation.y = t * 0.8; relic.position.y = 3 + Math.sin(t * 1.5) * 0.15; };
    return { update: kit.updaters([f1, f2, spin]) };
  },
  screens: [
    { x: [-3, 20], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0.6, tier: 'iron' }, { type: 'marauder', side: 'left', z: -0.8, tier: 'violet', delay: 30 }] }] },
    { x: [20, 44], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0, tier: 'iron', hp: 140 }] }] },
  ],
  next: 'ending',
};
