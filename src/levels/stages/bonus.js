// Thieves' Night — between-stage bonus camp: campfire under the stars; thieves sneak in to steal pots.
// Foundation baseline (camp + campfire light); the bonus-stage agent adds thieves + the timed kick game.
export default {
  id: 'bonus',
  number: 0,
  name: "Thieves' Night",
  subtitle: 'BONUS',
  zBand: [-2.2, 2.2],
  extents: [-8, 8],
  playerStart: { x: -1.5, z: 0 },
  lighting: {
    sky: { top: '#03040c', horizon: '#141a30', bottom: '#040406', sunDir: [0.2, 0.5, -1], sunColor: '#a0b0ff', sunGlow: 0.25 },
    sun: { color: '#8a9ad8', intensity: 0.8, dir: [0.3, 0.9, 0.3] },
    hemi: { sky: '#2a3450', ground: '#1a100a', intensity: 0.35 },
    rim: { color: '#90a8ff', intensity: 1.0, dir: [0.2, 0.5, -1] },
    fog: { color: '#070810', near: 14, far: 50 },
    env: { intensity: 0.25 },
    exposure: 1.2,
  },
  async build(ctx) {
    const { kit, THREE, group } = ctx;
    kit.ground(ctx, { x0: -30, x1: 30, z0: -30, z1: 10, colorA: '#1a140e', colorB: '#3a2c1e', seed: 41 });
    const fireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.2, 10), kit.mat('#2a2018'));
    fireBase.position.set(0, 0.1, -0.5); group.add(fireBase);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 8), kit.mat('#000000', { emissive: '#ff8a30', emissiveIntensity: 8 }));
    flame.position.set(0, 0.6, -0.5); group.add(flame);
    kit.deadTrees(ctx, { count: 14, x0: -25, x1: 25, z0: -22, z1: -6 });
    kit.rocks(ctx, { count: 20, x0: -14, x1: 14, z0: -10, z1: -3, color: '#2a2420' });
    const fl = kit.flicker(ctx, { pos: [0, 1.2, -0.5], color: '#ff9040', intensity: 40, distance: 14, speed: 14 });
    const lick = (dt, t) => { flame.scale.set(1 + Math.sin(t * 17) * 0.08, 1 + Math.sin(t * 11) * 0.15, 1); };
    return { update: kit.updaters([fl, lick]) };
  },
  screens: [],
  // Placeholder timing: the camp scene clears after this many seconds (the bonus agent replaces it with the
  // timed thief-kicking game and emits the clear itself).
  autoClear: 12,
  next: 'next',
};
