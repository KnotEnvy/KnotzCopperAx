// Stage 4 — Serpent Keep Gates: midnight thunderstorm, drawbridge, torch-lit courtyard.
// Foundation baseline (flagstones + walls + torches + lightning flashes); the stage-4 agent replaces it.
export default {
  id: 'stage4',
  number: 4,
  name: 'Serpent Keep Gates',
  subtitle: 'STAGE 4',
  zBand: [-2.6, 2.6],
  extents: [-3, 54],
  playerStart: { x: 3, z: 0 },
  lighting: {
    sky: { top: '#05070f', horizon: '#1e2638', bottom: '#080a10', sunDir: [0.3, 0.4, -1], sunColor: '#6070a0', sunGlow: 0.4, hazeHeight: 0.5 },
    sun: { color: '#8aa0d8', intensity: 1.5, dir: [0.3, 0.9, 0.4] },
    hemi: { sky: '#3a4a70', ground: '#1a1410', intensity: 0.45 },
    rim: { color: '#80a0ff', intensity: 1.8, dir: [0.2, 0.5, -1] },
    fog: { color: '#10141e', near: 20, far: 80 },
    env: { intensity: 0.35 },
    exposure: 1.1,
  },
  async build(ctx) {
    const { kit, THREE, group, game } = ctx;
    kit.ground(ctx, { x0: -20, x1: 90, z0: -12, z1: 10, colorA: '#2a2a30', colorB: '#4a4a52', seed: 21, scale: 20, normalStrength: 1.6 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(120, 12, 2), kit.mat('#3a3a40', { rough: 0.95 }));
    wall.position.set(30, 6, -9); wall.receiveShadow = true; group.add(wall);
    // Torch lights sit 1.5 m off the wall face (z = -8) so the wall doesn't get a blown-out hot spot.
    const t1 = kit.flicker(ctx, { pos: [8, 2.6, -6.5], color: '#ff9a4a', intensity: 8, distance: 11 });
    const t2 = kit.flicker(ctx, { pos: [28, 2.6, -6.5], color: '#ff9a4a', intensity: 8, distance: 11 });
    let next = 3;
    const storm = (dt, t) => {
      if (t > next) { next = t + 3 + ctx.rng.next() * 5; if (game.renderer.post) game.renderer.post.pulse({ flash: 0.35, flashColor: '#c8d8ff', duration: 0.25 }); }
    };
    return { update: kit.updaters([t1, t2, storm]) };
  },
  screens: [
    { x: [-3, 17], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0.6, tier: 'violet' }, { type: 'marauder', side: 'left', z: -0.8, delay: 30 }] }] },
    { x: [17, 36], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 1.0, tier: 'iron' }, { type: 'marauder', side: 'right', z: -1.0, tier: 'rust', delay: 30 }] }] },
    { x: [36, 54], waves: [{ spawns: [{ type: 'marauder', side: 'right', z: 0, tier: 'iron' }, { type: 'marauder', side: 'left', z: 1.2, tier: 'violet', delay: 40 }] }] },
  ],
  next: 'bonus',
};
