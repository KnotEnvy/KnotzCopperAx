// Thieves' Night camp — environment build: a firelit clearing under the stars, ringed by black pines.
// Value planes (back → front): starry sky + moon · far ridge silhouette · black pine ring (cool moon rim) · tents +
// tethered beasts (warm fire-lit fronts) · the belt: bedrolls, log seat, stash, the campfire (the brightest value) ·
// near-camera bush silhouettes. All props = 2 merged vertex-coloured meshes + 1 instanced pine set (low draw cost).
import * as THREE from 'three';
import { createFireKit } from '../../../render/fire.js';
import { createAmbient } from '../../../render/particles.js';
import { createGrass } from '../../../render/foliage.js';
import { Geo, M, rngFrom, tent, bedroll, fireRing, logSeat, potStash, tripod, post, stump, crate, sack, pine, bush, pot } from './geo.js';

/** Camp anchors (world metres) shared by the camp script and the ending vignettes. */
export const CAMP = {
  fire: { x: 0, z: -0.7 },
  beds: [{ x: -2.55, z: 0.55, facing: 1 }, { x: 2.55, z: 0.55, facing: -1 }, { x: 1.3, z: -2.05, facing: -1 }],
  stash: { x: -4.0, z: 1.0 },
  posts: [{ x: 6.7, z: -3.5 }, { x: -7.0, z: -3.8 }],
  seat: { x: -1.3, z: -2.25 },
};

/** Camp ground options (shared with bonus.js prefetch(), which pre-generates its textures during the tally). */
export const CAMP_GROUND = { x0: -60, x1: 60, z0: -60, z1: 14, colorA: '#0a0907', colorB: '#221c12', scale: 7, seed: 41, repeat: 0.16, normalStrength: 0.55, rough: 1 };

export function buildCampEnv(ctx, { quiet = false } = {}) {
  const { THREE: T = THREE, group, kit, game } = ctx;
  const q = ctx.quality || {};
  const low = q.name === 'low';
  const rng = rngFrom(4242);

  // ---- ground: dark loam with a trampled, ash-grey clearing (the fire light does the rest)
  kit.ground(ctx, CAMP_GROUND);


  // ---- props (one merged mesh; DoubleSide because the canvas/blankets are single sheets)
  const P = new Geo();
  tent(P, M(-4.8, 0, -5.6, -Math.PI / 2 + 0.42), { seed: 1 });
  tent(P, M(4.2, 0, -6.0, -Math.PI / 2 - 0.4), { seed: 2, L: 3.2, W: 2.7, H: 1.95, tint: '#6a7a8a' });
  tent(P, M(-11.0, 0, -7.6, -Math.PI / 2 + 0.7), { seed: 3, L: 2.6, H: 1.6 });
  CAMP.beds.forEach((bd, i) => bedroll(P, M(bd.x, 0, bd.z, bd.facing > 0 ? 0 : Math.PI), { color: ['#6a2420', '#23405e', '#3e5a2a'][i], stripe: ['#c8a060', '#b0b8c8', '#c89a50'][i], seed: 3 + i }));
  fireRing(P, M(CAMP.fire.x, 0, CAMP.fire.z));
  tripod(P, M(CAMP.fire.x, 0, CAMP.fire.z, 0.4));
  logSeat(P, M(CAMP.seat.x, 0, CAMP.seat.z, 0.22), { L: 2.3 });
  logSeat(P, M(-5.2, 0, -2.4, -0.9), { L: 1.6, r: 0.17, seed: 8 });
  potStash(P, M(CAMP.stash.x, 0, CAMP.stash.z, 0.5));
  for (const p of CAMP.posts) post(P, M(p.x, 0, p.z));
  stump(P, M(5.4, 0, -2.9)); stump(P, M(-9.4, 0, -1.9), { r: 0.4, h: 0.36, seed: 3 });
  crate(P, M(-3.0, 0, -4.4, 0.4)); crate(P, M(-2.45, 0, -4.1, -0.2), { s: 0.4 }); crate(P, M(-2.8, 0.5, -4.3, 0.9), { s: 0.36 });
  sack(P, M(5.2, 0, -4.5)); sack(P, M(5.7, 0, -4.2, 1), { h: 0.45, seed: 5 }); sack(P, M(-4.3, 0, 1.55, 0.3), { h: 0.4, seed: 7, tie: false });
  pot(P, M(4.45, 0, -2.6, 0.2), { h: 0.3, seed: 9 });
  // foreground: a fallen log + stones on the near edge (dark value plane framing the belt)
  logSeat(P, M(-5.0, 0, 3.5, 0.15), { L: 2.6, r: 0.24, seed: 13 });
  stump(P, M(5.3, 0, 3.8), { r: 0.36, h: 0.3, seed: 14 });
  // firewood pile + axe-split kindling by the right bedroll
  for (let i = 0; i < 6; i++) P.rod([3.9 + (i % 3) * 0.05, 0.08 + Math.floor(i / 3) * 0.13, -1.55 + (i % 3) * 0.15 - 0.15], [4.85, 0.08 + Math.floor(i / 3) * 0.13, -1.5 + (i % 3) * 0.15 - 0.15], 0.065, 0.06, 7,
    (u, v, p) => (v < 0.05 || v > 0.95 ? [0.35, 0.24, 0.14] : [0.05 + 0.02 * (i % 2), 0.035, 0.025]), null, { caps: true, noise: 0.2, seed: 20 + i });
  const propMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: T.DoubleSide });
  const props = new T.Mesh(P.build(), propMat); props.castShadow = true; props.receiveShadow = true; props.name = 'camp_props'; group.add(props);

  // ---- pine ring (instanced) + far black ridge + near bush silhouettes
  const pg = new Geo(); pine(pg, null, { seed: 3 });
  const pineGeo = pg.build();
  const treeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const trees = [];
  for (let i = 0; i < 44; i++) {
    const t = i / 43, a = Math.PI * (0.02 + 0.96 * t);
    const r = 13 + rng() * 5 + (Math.abs(t - 0.5) < 0.2 ? 2 : 0);
    const x = Math.cos(a) * -r * 1.9, z = -Math.sin(a) * r * 0.62 - 4.5 - rng() * 3;
    if (z > -7 && Math.abs(x) < 12) continue;
    trees.push({ x, z, s: 0.8 + rng() * 0.75, yaw: rng() * 6 });
  }
  for (let i = 0; i < 30; i++) trees.push({ x: -34 + i * 2.35 + (rng() - 0.5) * 1.6, z: -24 - rng() * 8, s: 1.1 + rng() * 0.8, yaw: rng() * 6 });
  for (const [x, z, s] of [[-13.5, -3.2, 0.9], [14.5, -3.6, 1.0], [-17, 0.5, 1.2], [18, 1.5, 1.15]]) trees.push({ x, z, s, yaw: rng() * 6 });
  const im = new T.InstancedMesh(pineGeo, treeMat, trees.length);
  const m4 = new T.Matrix4();
  trees.forEach((tr, i) => { m4.copy(M(tr.x, 0, tr.z, tr.yaw, { s: tr.s })); im.setMatrixAt(i, m4); });
  im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; im.name = 'camp_pines'; group.add(im);
  kit.hills(ctx, { x0: -120, x1: 120, z: -70, height: 16, jag: 0.6, color: '#06080e', seed: 5, step: 4 });

  const B = new Geo();
  for (const [x, z, r, h, s] of [[-8.6, 3.3, 1.3, 0.9, 1], [-11.2, 3.8, 1.2, 1.0, 2], [8.4, 3.4, 1.4, 0.95, 3], [11.4, 3.0, 1.2, 1.1, 4], [-6.6, 3.7, 1.1, 0.7, 5], [6.9, 3.6, 1.0, 0.65, 6], [-3.6, 4.3, 0.7, 0.4, 11], [3.2, 4.4, 0.6, 0.35, 12]]) bush(B, M(x, 0, z), { r, h, seed: s });
  for (const [x, z, r, h, s] of [[-7.6, -4.6, 1.0, 0.8, 7], [9.8, -5.0, 1.1, 0.9, 8], [-1.2, -7.5, 1.3, 0.9, 9], [12.4, -2.4, 0.9, 0.8, 10]]) bush(B, M(x, 0, z), { r, h, seed: s });
  const bushes = new T.Mesh(B.build(), treeMat); bushes.name = 'camp_bushes'; bushes.receiveShadow = true; group.add(bushes);

  // ---- grass around the clearing edge (not on the trampled ground)
  const fx0 = CAMP.fire.x, fz0 = CAMP.fire.z;
  const dens = (x, z) => { const d = Math.hypot((x - fx0) / 1.35, (z - fz0) / 0.75); return d < 6.5 ? 0 : Math.min(1, (d - 6.5) / 2.5); };
  try {
    group.add(createGrass({ next: rng, range: (a, b) => a + (b - a) * rng(), int: (a, b) => Math.floor(a + (b - a + 1) * rng()) }, { x0: -22, x1: 22, z0: -12, z1: 6, density: 2.4, densityFn: dens, y: () => 0, quality: q, height: [0.3, 0.7],
      base: '#050706', tip: '#1e2a1c', dry: '#2e2e20', tints: ['#ffffff', '#d8dcd0', '#c0c8b8'] }));
  } catch (e) { console.warn('[bonus] grass', e); }

  // ---- the campfire: layered flame, smoke column, sparks, glow + coal bed, and the warm key light
  const fx = createFireKit({ quality: q });
  const F = [CAMP.fire.x, 0.12, CAMP.fire.z];
  fx.flame(F, { height: 1.25, width: 0.85, intensity: 3.2, seed: 3, heat: true, soot: false });
  fx.flame([F[0] + 0.18, F[1], F[2] + 0.1], { height: 0.7, width: 0.5, intensity: 2.6, seed: 8 });
  fx.flame([F[0] - 0.2, F[1], F[2] - 0.05], { height: 0.8, width: 0.5, intensity: 2.4, seed: 5 });
  fx.smoke([F[0], 1.6, F[2]], { puffs: 16, rise: 9, spread: 1.4, size: [0.5, 3.2], life: 9, drift: 0.5, opacity: 0.12, warm: 0.3, dark: 0.6, seed: 4 });
  fx.glow([F[0], 0.6, F[2]], { size: 4.2, color: '#ff8a3a', intensity: 0.9, flicker: 0.25 });
  fx.glow([-4.6, 0.8, -5.2], { size: 1.6, color: '#ffa050', intensity: 0.5, flicker: 0.12 });   // lantern inside the left tent
  fx.sparks([F[0], 0.5, F[2]], { count: low ? 20 : 40, life: 2.4, rise: 3.2, spread: 0.9, size: 0.06, radius: 0.5 });
  const fxObj = fx.build(); if (fxObj) group.add(fxObj);
  const coals = new T.Mesh(new T.CircleGeometry(0.42, 16), new T.MeshBasicMaterial({ color: new T.Color('#ff5a18').multiplyScalar(2.2), toneMapped: true }));
  coals.rotation.x = -Math.PI / 2; coals.position.set(F[0], 0.05, F[2]); group.add(coals);
  const fire = new T.PointLight('#ff8c42', 0, 17, 1.6); fire.position.set(F[0], 1.05, F[2] + 0.2); group.add(fire);
  const bounce = new T.PointLight('#ff6a2a', 0, 9, 2); bounce.position.set(F[0], 0.35, F[2] + 1.6); group.add(bounce);

  // drifting sparks / motes around the camera
  const motes = createAmbient({ kind: 'ember', count: low ? 60 : 120, box: [20, 5, 10], offset: [0, 0.3, -2], quality: q, velocity: [0.15, 0.35, 0.02], size: 0.08, intensity: 3.5 });
  group.add(motes.object);

  let fireScale = 1;
  const update = (dt, t) => {
    const fl = 0.8 + 0.12 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.08 * Math.sin(t * 23.7);
    fire.intensity = 34 * fl * fireScale; bounce.intensity = 7 * fl * fireScale;
    coals.material.color.setRGB(2.2 * (0.85 + 0.15 * fl), 0.72 * (0.8 + 0.2 * fl), 0.12);
    const cam = game.cameraRig;
    if (cam && cam.camera) motes.update(cam.camera, cam.focus, game.renderer ? game.renderer.height : 900);
  };
  update(0, 0);
  return {
    update, fire, anchors: CAMP,
    /** Dim/raise the fire (0..1.5): the quiet camp banks it low. */
    setFire(k) { fireScale = k; },
    dispose() { /* meshes/materials die with envGroup */ },
  };
}
