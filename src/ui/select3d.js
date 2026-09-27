// Character-select set (DESIGN §7, §10): the three heroes stand in GIANT SKELETAL HANDS rising from a dark
// barrow floor, lit by iron torches and a moving "chosen" spotlight per player cursor. Built from render/assets
// APIs only (fire kit, procedural textures, lighting.apply); lives in renderer.envGroup so levels.dispose() and
// resetStage() clean it up. The UI screen drives it:
//   const set = await buildSelectSet(game, heroIds) → { heroes: [Hero], hover(player, idx|null), confirm(idx, player),
//     update(dt), dispose() }
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createFireKit } from '../render/fire.js';
import { noiseTexture, normalFromNoise } from '../assets/proceduralTextures.js';
import { createHero } from '../characters/spawnHero.js';

export const SELECT_LIGHTING = {
  sky: { top: '#050508', horizon: '#1a0e0c', bottom: '#050303', zenith: '#030306', sunDir: [0, 0.2, -1], sunColor: '#ff9a50', sunGlow: 0, hazeHeight: 0.4, stars: 0 },
  sun: { color: '#b8c4ff', intensity: 1.5, dir: [-0.25, 0.9, 0.55], frustum: [-10, 10, 8, -4] },
  background: '#060303',
  hemi: { sky: '#4a4a70', ground: '#2a160c', intensity: 0.28 },
  rim: { color: '#ffb070', intensity: 2.4, dir: [0.2, 0.5, -1] },
  fill: { color: '#ff9050', intensity: 0.25, dir: [0, 0.3, 1] },
  fog: { color: '#0a0605', near: 16, far: 46 },
  env: { intensity: 0.25 },
  exposure: 1.05,
  character: { rim: '#ffb070', key: { color: '#ffc890', intensity: 1.2, dir: [0.35, 0.7, 0.8] }, ambientIntensity: 0.35 },
  bloom: { intensity: 0.8, threshold: 0.85 },
};
export const HAND_X = [-3.9, 0, 3.9];
const HAND_SCALE = 1.25;
const PALM_Y = 1.18 * HAND_SCALE;

/** A tapered bone between a and b (cylinder + knuckle sphere caps), as a non-indexed geometry for merging. */
function bone(a, b, r0, r1 = r0 * 0.8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, len, 10, 3);
  // Slight waist in the shaft (bone reads as bone, not a pipe).
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / len + 0.5; const k = 1 - 0.22 * Math.sin(y * Math.PI); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q); g.translate(A.x, A.y, A.z);
  const k0 = new THREE.SphereGeometry(r0 * 1.28, 10, 8); k0.translate(A.x, A.y, A.z);
  const k1 = new THREE.SphereGeometry(r1 * 1.22, 10, 8); k1.translate(B.x, B.y, B.z);
  return [g, k0, k1].map((x) => x.toNonIndexed());
}

function handGeometry(mirror = 1, seed = 0) {
  const parts = [];
  const add = (a, b, r0, r1) => parts.push(...bone(a.map((v, i) => (i === 0 ? v * mirror : v)), b.map((v, i) => (i === 0 ? v * mirror : v)), r0, r1));
  const j = (i, k) => Math.sin(seed * 12.9 + i * 3.1 + k * 1.7) * 0.04;
  // Forearm (radius + ulna) rising out of the ground toward the camera, into the wrist.
  add([-0.34, -0.7, 1.9], [-0.2, 1.02, 0.72], 0.16, 0.12);
  add([0.36, -0.7, 1.75], [0.2, 1.0, 0.7], 0.14, 0.11);
  // Carpals: a knot of small bones at the wrist.
  for (let i = 0; i < 7; i++) { const s = new THREE.SphereGeometry(0.1 + (i % 3) * 0.015, 9, 7); s.scale(1.2, 0.8, 1); s.translate(-0.3 + (i % 4) * 0.2, 1.06 + (i > 3 ? 0.03 : 0), 0.52 - Math.floor(i / 4) * 0.16); parts.push(s.toNonIndexed()); }
  // Metacarpals (the palm the hero stands on) → four fingers that rise behind/beside the hero and CURL FORWARD
  // over it (a cupped claw cradle, fingertips pointing at the viewer).
  const fx = [-0.56, -0.19, 0.18, 0.54];
  fx.forEach((x, i) => {
    const s = [0.82, 1, 0.96, 0.78][i];               // middle finger longest, little finger shortest
    const side = Math.sign(x) * (0.06 + Math.abs(x) * 0.1);
    const k = [x * 1.08, 1.06, -0.5];
    add([x * 0.5, 1.06, 0.36], k, 0.12, 0.1);
    const p1 = [x * 1.14 + side * 0.4 + j(i, 1), 1.12 + 0.56 * s, -0.98 + j(i, 2)];
    const p2 = [x * 1.16 + side * 0.9 + j(i, 3), 1.62 + 0.72 * s, -0.86];
    const p3 = [x * 0.98 + side * 0.4, 1.98 + 0.6 * s, -0.36 + j(i, 4)];
    const p4 = [x * 0.8, 1.84 + 0.42 * s, 0.06];                     // tips converge: a cupping claw
    add(k, p1, 0.1, 0.09); add(p1, p2, 0.09, 0.078); add(p2, p3, 0.078, 0.064); add(p3, p4, 0.064, 0.046);
    // Claw tip, hooking down toward the camera.
    const d = new THREE.Vector3(p4[0] - p3[0], p4[1] - p3[1] - 0.12, p4[2] - p3[2]).normalize();
    const tip = new THREE.ConeGeometry(0.05, 0.26, 8); tip.translate(0, 0.13, 0);
    tip.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    tip.translate(p4[0] * mirror, p4[1], p4[2]); parts.push(tip.toNonIndexed());
  });
  // Thumb, splayed out to the side, rising and curling in front of the hero.
  add([0.46, 1.04, 0.46], [0.98, 1.22, 0.3], 0.12, 0.1);
  add([0.98, 1.22, 0.3], [1.3, 1.66, 0.34], 0.1, 0.082);
  add([1.3, 1.66, 0.34], [1.24, 2.0, 0.58], 0.082, 0.056);
  const geo = mergeGeometries(parts, false);
  geo.scale(HAND_SCALE, HAND_SCALE, HAND_SCALE);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted hand GLB (blender/build_ui_skeletal_hand.py; right hand, hand units, COLOR_0 age tint) → geometry
 *  pair [left (mirrored, winding flipped), right], already scaled. null when the asset is missing/broken. */
async function loadHandGLB() {
  try {
    const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL || '/'}assets/models/ui_skeletal_hand.glb`);
    let src = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (!src && o.isMesh) src = o; });
    if (!src) return null;
    const right = src.geometry.clone().applyMatrix4(src.matrixWorld);
    right.scale(HAND_SCALE, HAND_SCALE, HAND_SCALE);
    const left = right.clone().scale(-1, 1, 1);
    if (left.index) { const a = left.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } left.index.needsUpdate = true; }
    return [left, right];
  } catch (e) { return null; }
}

function puppet(a) {
  a.brain = null;
  if (a.input) a.input = { consume: () => false, buffered: () => false, isDown: () => false, pressed: () => false, moveX: () => 0, moveZ: () => 0, runDir: 0, virtual: a.input.virtual };
  a.fsm.define({ puppet: { update(x, dt) { x.friction(20, dt); } } });
  a.fsm.go('puppet');
  a.boundsMode = 'none';
  return a;
}

export async function buildSelectSet(game, heroIds) {
  const R = game.renderer;
  R.lighting.apply(SELECT_LIGHTING);
  const group = new THREE.Group(); group.name = 'selectSet';
  const q = game.quality;
  // Bone material: aged ivory with grime in the crevices (noise map + normal).
  const boneMap = noiseTexture({ size: 256, scale: 10, octaves: 5, seed: 31, colorA: '#8a7a60', colorB: '#efe2c4' });
  const boneN = normalFromNoise({ size: 256, scale: 14, octaves: 4, seed: 9, strength: 2.5 });
  const boneMat = new THREE.MeshStandardMaterial({ color: '#f2ead8', map: boneMap, normalMap: boneN, roughness: 0.62, metalness: 0.0 });
  const glb = await loadHandGLB();
  const sculptMat = glb && new THREE.MeshStandardMaterial({ color: '#e4e0d2', vertexColors: true, roughness: 0.66, metalness: 0.0 });
  HAND_X.forEach((x, i) => {
    const m = glb ? new THREE.Mesh(glb[i === 0 ? 0 : 1], sculptMat) : new THREE.Mesh(handGeometry(i === 0 ? -1 : 1, i), boneMat);
    // Turned 3/4 so palm, curled fingers and thumb overlap like a real hand (a flat front view reads as a candelabrum).
    m.position.set(x, 0, 0); m.rotation.y = [0.55, 0.38, -0.55][i] ?? 0;
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  });
  // Barrow floor: dark flagstones fading into fog, bones scattered, a low back wall of stacked skulls' silhouettes.
  const floorMap = noiseTexture({ size: 512, scale: 6, octaves: 5, seed: 4, colorA: '#0c0806', colorB: '#3a2a20' });
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping; floorMap.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: '#8a7a6a', map: floorMap, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  const rubble = [];
  for (let i = 0; i < 70; i++) {
    const a = (i * 2.399) % (Math.PI * 2), r = 2.2 + ((i * 7.31) % 9);
    const s = new THREE.DodecahedronGeometry(0.12 + ((i * 0.37) % 0.28), 0);
    s.scale(1, 0.55, 1); s.translate(Math.cos(a) * r, 0.04, -1.2 - Math.abs(Math.sin(a)) * r * 0.8 + 2.2);
    rubble.push(s.toNonIndexed());
  }
  const rub = new THREE.Mesh(mergeGeometries(rubble), boneMat); rub.receiveShadow = true; group.add(rub);
  // Back wall: rough standing stones (a barrow ring) far behind, catching torch rim.
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#2a2220', roughness: 0.95, map: floorMap });
  const stones = [];
  for (let i = 0; i < 13; i++) {
    const a = -1.2 + (i / 12) * 2.4;
    const g = new THREE.BoxGeometry(1.4 + (i % 3) * 0.4, 3.6 + ((i * 1.7) % 2.2), 0.9, 2, 3, 1);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (1 - (p.getY(k) + 3) * 0.04));
    g.rotateZ(Math.sin(i * 5.1) * 0.08); g.rotateY(-a);
    g.translate(Math.sin(a) * 17, 1.4, -Math.cos(a) * 17 + 2);
    stones.push(g.toNonIndexed());
  }
  const st = new THREE.Mesh(mergeGeometries(stones), stoneMat); st.receiveShadow = true; group.add(st);
  // Torches: iron poles with bowls between the hands.
  const fx = createFireKit({ quality: q });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.55, metalness: 0.8 });
  const torchX = [-5.9, -1.95, 1.95, 5.9];
  const torches = [];
  const tg = [];
  for (const x of torchX) {
    const z = -0.9, hgt = 2.7;
    const pole = new THREE.CylinderGeometry(0.05, 0.08, hgt, 8); pole.translate(x, hgt / 2, z); tg.push(pole.toNonIndexed());
    const bowl = new THREE.CylinderGeometry(0.32, 0.14, 0.26, 10, 1, true); bowl.translate(x, hgt + 0.1, z); tg.push(bowl.toNonIndexed());
    const foot = new THREE.CylinderGeometry(0.3, 0.36, 0.12, 8); foot.translate(x, 0.06, z); tg.push(foot.toNonIndexed());
    fx.flame([x, hgt + 0.18, z], { height: 0.95, width: 0.52, intensity: 5, soot: true, sootPuffs: 3 });
    fx.glow([x, hgt + 0.4, z], { size: 2.6, color: '#ff7a2a', intensity: 1.1 });
    fx.sparks([x, hgt + 0.3, z], { count: 10, radius: 0.3, rise: 2.2 });
    const L = new THREE.PointLight('#ff9448', 18, 9, 1.6); L.position.set(x, hgt + 0.5, z + 0.3); group.add(L);
    torches.push({ L, base: 18, phase: x });
  }
  const tm = new THREE.Mesh(mergeGeometries(tg), ironMat); tm.castShadow = true; group.add(tm);
  fx.sparks([0, 0.2, 0], { count: 36, radius: 12, rise: 3.5, life: 4 });
  const fxObj = fx.build(); if (fxObj) group.add(fxObj);
  // Chosen spotlights (P1 warm amber, P2 cool blue) that glide between hands.
  const spots = [['#ffb060', 0], ['#7ab8ff', 1]].map(([c]) => {
    const S = new THREE.SpotLight(c, 0, 16, 0.3, 0.6, 1.2);
    S.position.set(0, 8.5, 3.5); S.target.position.set(0, PALM_Y, 0); group.add(S, S.target);
    return { S, x: 0, tx: 0, on: 0, ton: 0 };
  });
  R.envGroup.add(group);

  // Heroes, puppeted on the palms, turned 3/4 toward the camera.
  game.world.groundAt = (x, z) => (HAND_X.some((hx) => Math.abs(x - hx) < 1.2) && Math.abs(z) < 1.2 ? PALM_Y : 0);
  const heroes = [];
  for (let i = 0; i < heroIds.length; i++) {
    const hx = HAND_X[i] ?? i * 3;
    try {
      const h = await createHero(game, heroIds[i], { x: hx, z: -0.05, facing: hx > 0.1 ? -1 : 1, playerIndex: 0 });
      // A fast confirm can leave 'select' while these load: never add display puppets into the next stage's world.
      if (game.flow && game.flow.state !== 'select' && game.flow.state !== 'boot') { heroes.push(null); continue; }
      game.world.add(h); puppet(h);
      h.cheatYaw = hx === 0 ? 1.2 : 1.0;
      h.visualYaw = h.targetYaw();
      if (h.play) h.play('idle');
      heroes.push(h);
    } catch (e) { heroes.push(null); }
  }
  // Camera: fixed, low and slightly heroic.
  const cam = game.cameraRig;
  cam.manual = true;
  const focus = new THREE.Vector3(0, 2.1, 0);
  cam.manualFocus = focus;
  const camera = cam.camera;
  let t = 0, punch = 0;
  const hov = [null, null];
  const place = () => {
    const sway = Math.sin(t * 0.35) * 0.25;
    camera.position.set(sway, 2.75 + Math.sin(t * 0.5) * 0.05, 10.4 - punch * 0.6);
    camera.lookAt(sway * 0.4, 1.35, 0);
    if (camera.fov !== 32) { camera.fov = 32; camera.updateProjectionMatrix(); }
  };
  place();
  return {
    heroes, group,
    hover(player, idx) {
      hov[player] = idx;
      const s = spots[player]; if (!s) return;
      s.ton = idx == null ? 0 : 1; if (idx != null) s.tx = HAND_X[idx];
    },
    confirm(idx, player) {
      const h = heroes[idx];
      if (h && h.play) { h.play('victory', { restart: true }); }
      punch = 1;
      const s = spots[player]; if (s) s.S.intensity *= 1.8;
      if (game.cameraRig.shake) game.cameraRig.shake(0.25);
    },
    idle(idx) { const h = heroes[idx]; if (h && h.play) h.play('idle'); },
    taunt(idx) { const h = heroes[idx]; if (h && h.play) h.play('taunt', { restart: true }); },
    update(dt) {
      t += dt; punch = Math.max(0, punch - dt * 2.5);
      for (const T of torches) T.L.intensity = T.base * (0.8 + 0.14 * Math.sin(t * 9.3 + T.phase) * Math.sin(t * 5.1 + T.phase * 2) + 0.06 * Math.sin(t * 23 + T.phase));
      spots.forEach((s, i) => {
        s.x += (s.tx - s.x) * Math.min(1, dt * 9); s.on += (s.ton - s.on) * Math.min(1, dt * 6);
        const both = hov[0] != null && hov[0] === hov[1];
        s.S.position.set(s.x + (both ? (i ? 0.5 : -0.5) : 0), 8.5, 3.5); s.S.target.position.set(s.x, PALM_Y + 0.6, 0);
        s.S.intensity += (s.on * 260 - s.S.intensity) * Math.min(1, dt * 6);
      });
      place();
    },
    dispose() {
      game.world.groundAt = () => 0;
      cam.manual = false;
    },
  };
}
