// Stage 3 — Eaglespine Skies: fighting on a giant eagle's back through a canyon of cloud and spires.
// Foundation baseline (feathered deck strip + cloud floor); the stage-3 environment agent replaces it.
export default {
  id: 'stage3',
  number: 3,
  name: 'Eaglespine Skies',
  subtitle: 'STAGE 3',
  zBand: [-2.0, 2.0],
  extents: [-3, 48],
  playerStart: { x: 3, z: 0 },
  lighting: {
    sky: { top: '#2a5a9a', horizon: '#f0d8b8', bottom: '#f0e8e0', sunDir: [0.2, 0.5, -1], sunColor: '#fff4e0', sunGlow: 1.1, hazeHeight: 0.45 },
    sun: { color: '#fff4e4', intensity: 3.2, dir: [0.2, 0.9, 0.4] },
    hemi: { sky: '#bcd4f0', ground: '#d0c0b0', intensity: 0.8 },
    rim: { color: '#ffe8c8', intensity: 1.5, dir: [0.1, 0.4, -1] },
    fog: { color: '#d8e0e8', near: 30, far: 140 },
    env: { intensity: 0.8 },
  },
  async build(ctx) {
    const { kit, THREE, group } = ctx;
    kit.ground(ctx, { x0: -10, x1: 70, z0: -3.2, z1: 3.2, colorA: '#5a4028', colorB: '#a07a4a', seed: 12, scale: 14 });
    const clouds = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), new THREE.MeshStandardMaterial({ color: '#f4f0ea', roughness: 1 }));
    clouds.rotation.x = -Math.PI / 2; clouds.position.set(40, -30, -60); group.add(clouds);
    const spire = new THREE.ConeGeometry(4, 60, 7);
    kit.scatter(ctx, spire, kit.mat('#8a7a6a', { rough: 1, flat: true }), { count: 24, x0: -60, x1: 160, z0: -140, z1: -40, y: -20, scale: [0.6, 1.6], name: 'spires', castShadow: false });
    return {};
  },
  screens: [
    { x: [-3, 16], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0.5 }, { type: 'marauder', side: 'right', z: -0.8, delay: 40 }] }] },
    { x: [16, 32], waves: [{ spawns: [{ type: 'marauder', side: 'left', z: 0.8, tier: 'rust' }, { type: 'marauder', side: 'right', z: -0.6, tier: 'rust', delay: 30 }] }] },
    { x: [32, 48], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0, tier: 'iron' }] }] },
  ],
  next: 'bonus',
};
