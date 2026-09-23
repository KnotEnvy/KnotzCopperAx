// Stage 2 — Shellback Crossing: a village on the shell of a colossal tortoise wading a misty lake.
// Foundation baseline (placeholder shell deck + water plane); the stage-2 environment agent replaces it.
export default {
  id: 'stage2',
  number: 2,
  name: 'Shellback Crossing',
  subtitle: 'STAGE 2',
  zBand: [-2.4, 2.4],
  extents: [-3, 52],
  playerStart: { x: 3, z: 0 },
  lighting: {
    sky: { top: '#3a5a78', horizon: '#b8c8c0', bottom: '#44545a', sunDir: [-0.3, 0.35, -1], sunColor: '#fff0d0', sunGlow: 0.7, hazeHeight: 0.6 },
    sun: { color: '#fff0dc', intensity: 2.6, dir: [-0.4, 0.8, 0.5] },
    hemi: { sky: '#a8c0d0', ground: '#3a4a3a', intensity: 0.7 },
    rim: { color: '#d8f0ff', intensity: 1.2, dir: [-0.2, 0.5, -1] },
    fog: { color: '#9aaeb0', near: 18, far: 80 },
    env: { intensity: 0.7 },
  },
  async build(ctx) {
    const { kit, THREE, group } = ctx;
    kit.ground(ctx, { x0: -20, x1: 80, z0: -9, z1: 7, colorA: '#3a4a2a', colorB: '#6a7a4a', seed: 7 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: '#2a4a50', roughness: 0.12, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.set(40, -1.6, -40); group.add(water);
    kit.rocks(ctx, { count: 30, x0: -10, x1: 70, z0: -8.5, z1: -3.2, color: '#4a5a44' });
    for (const [x, z] of [[6, -6.5], [18, -7], [30, -6.2], [42, -7]]) kit.hut(ctx, { x, z, wall: '#5a4a36', roof: '#3a4a2a' });
    kit.hills(ctx, { z: -120, height: 20, color: '#56707a', x0: -150, x1: 250 });
    return {};
  },
  screens: [
    { x: [-3, 17], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0.6 }, { type: 'marauder', side: 'left', z: -0.8, delay: 30 }] }] },
    { x: [17, 34], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 1.0, tier: 'rust' }, { type: 'marauder', side: 'right', z: -1.0, delay: 30 }] }] },
    { x: [34, 52], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0, tier: 'violet' }, { type: 'marauder', side: 'left', z: 1.2, tier: 'rust', delay: 40 }] }] },
  ],
  next: 'bonus',
};
