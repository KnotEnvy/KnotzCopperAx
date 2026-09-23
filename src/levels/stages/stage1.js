// Stage 1 — Ashen Wilds: burned village outskirts at blood-red dusk (DESIGN.md §6).
// Foundation baseline environment; the stage-1 environment agent replaces build()/lighting and extends screens.
export default {
  id: 'stage1',
  number: 1,
  name: 'Ashen Wilds',
  subtitle: 'STAGE 1',
  zBand: [-2.6, 2.6],
  extents: [-3, 56],
  playerStart: { x: 3, z: 0 },
  lighting: {
    sky: { top: '#1d1f38', horizon: '#e0703c', bottom: '#2a1410', sunDir: [0.5, 0.08, -1], sunColor: '#ff8a40', sunGlow: 1.3, hazeHeight: 0.35 },
    sun: { color: '#ffb27a', intensity: 3.4, dir: [0.45, 0.62, 0.64] },
    hemi: { sky: '#6a78a8', ground: '#5a2a1a', intensity: 0.6 },
    rim: { color: '#ff7a3a', intensity: 2.6, dir: [0.4, 0.35, -1] },
    fog: { color: '#6a3a2c', near: 26, far: 110 },
    env: { intensity: 0.5 },
    exposure: 1.05,
  },
  async build(ctx) {
    const { kit } = ctx;
    kit.ground(ctx, { x0: -40, x1: 140, z0: -70, z1: 14, colorA: '#2a1a12', colorB: '#6a4428', seed: 3 });
    kit.hills(ctx, { z: -95, height: 16, color: '#3a1c18', seed: 1, x0: -120, x1: 240 });
    kit.hills(ctx, { z: -60, height: 7, color: '#2a1612', seed: 4, x0: -100, x1: 220 });
    kit.rocks(ctx, { count: 70, x0: -20, x1: 90, z0: -30, z1: 10, avoidBand: [-3.2, 3.4], color: '#4a3a32' });
    kit.rocks(ctx, { count: 18, x0: -5, x1: 60, z0: -3.4, z1: -2.8, scale: [0.3, 0.6], color: '#4a3a32' });
    kit.deadTrees(ctx, { count: 26, x0: -20, x1: 100, z0: -34, z1: -6 });
    kit.deadTrees(ctx, { count: 8, x0: -10, x1: 80, z0: 5, z1: 10 });
    kit.grass(ctx, { count: 500, x0: -20, x1: 90, z0: -14, z1: 8, color: '#7a5a28' });
    for (const [x, z, yaw] of [[8, -9, 0.2], [22, -12, -0.3], [31, -8, 0.5], [47, -11, 0.1]]) kit.hut(ctx, { x, z, yaw, burning: true });
    const fl = kit.flicker(ctx, { pos: [22, 2.2, -8.5], color: '#ff7a2a', intensity: 30, distance: 16 });
    const em = kit.embers(ctx, { rate: 26, x0: -12, x1: 12, z0: -8, z1: 4 });
    return { update: kit.updaters([fl, em]) };
  },
  screens: [
    { x: [-3, 16], waves: [
      { spawns: [{ type: 'marauder', side: 'right', z: 0.8 }, { type: 'marauder', side: 'right', z: -1.0, delay: 40 }] },
      { spawns: [{ type: 'marauder', side: 'left', z: 1.2 }, { type: 'marauder', side: 'right', z: -0.4, tier: 'rust', delay: 30 }] },
    ] },
    { x: [16, 36], waves: [
      { spawns: [{ type: 'marauder', side: 'right', z: 1.4 }, { type: 'marauder', side: 'right', z: -1.2, delay: 20 }, { type: 'marauder', side: 'left', z: 0, tier: 'rust', delay: 60 }] },
    ] },
    { x: [36, 56], waves: [
      { spawns: [{ type: 'marauder', side: 'right', z: 0.6, tier: 'rust' }, { type: 'marauder', side: 'left', z: -1.0, tier: 'violet', delay: 40 }] },
      { spawns: [{ type: 'marauder', side: 'right', z: 1.0, tier: 'iron' }, { type: 'marauder', side: 'right', z: -1.4, tier: 'rust', delay: 30 }] },
    ] },
  ],
  next: 'bonus',
};
