// KnotzCopperAx — standalone GLB inspector (served by Vite at /tools/viewer.html).
//
//   /tools/viewer.html?model=/assets/models/hero_brann.glb&weapon=/assets/models/weapon_grudgebrand.glb
//        &pose=rest|apose|lunge|armsup|crouch|twist|ready  &view=front|three-quarter|side|back|game|face|hand|weapon
//        &turntable=0|1  [&yaw=deg] [&zoom=1] [&exposure=1] [&bones=1] [&wire=1] [&channel=albedo|normal|rough|metal|ao]
//        [&bg=studio|dusk] [&capture=1 (set by tools/capture.mjs)]
//
// window.__KCA = { ready, setManualClock(bool), advance(ms), info(), viewer: { setPose, setView, model } }
// so `node tools/capture.mjs --url "/tools/viewer.html?..."` works exactly like on the game.
//
// TEST-POSE CONVENTION (identical to src/anim/retarget.js, but self-contained — no import):
//   character space: +X = forward (facing), +Y = up, +Z = character's RIGHT (right-handed).
//   model space (glTF rest): +Z = forward, +Y = up, +X = character's LEFT.  char→model = Ry(−90°): (x,y,z)→(−z,y,x).
//   A pose entry is [x,y,z] degrees (Euler 'XYZ' about CHARACTER axes at rest), or {twist: deg} = rotation about the
//   bone's own rest direction (forearm/hand pronation tests), or {axis:[x,y,z], deg} in character space.
//   Per bone:  local = Qparent_rest⁻¹ · R · Qbone_rest   (FK: children follow).  Signs: +Z raises a hanging limb
//   forward / tips the torso back (forward lean = −Z, knee bend = −Z on the shin); +Y turns left; +X on a LEFT limb
//   abducts it (a RIGHT limb abducts with −X).  hips: [x,y,z] metres for a 1 m hip height (scaled by the rig's).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const Q = new URLSearchParams(location.search);
const P = {
  model: Q.get('model') || '/assets/models/hero_brann.glb',
  weapon: Q.get('weapon') || '',
  weaponL: Q.get('weaponL') || '',
  pose: Q.get('pose') || 'rest',
  view: Q.get('view') || 'three-quarter',
  turntable: Q.get('turntable') === '1',
  capture: Q.get('capture') === '1',
  bones: Q.get('bones') === '1',
  wire: Q.get('wire') === '1',
  exposure: parseFloat(Q.get('exposure') || '1'),
  yaw: parseFloat(Q.get('yaw') || '0'),
  zoom: parseFloat(Q.get('zoom') || '1'),
  bg: Q.get('bg') || 'studio',
  channel: Q.get('channel') || '',
};

const errors = [];
const errEl = document.getElementById('err');
function reportError(msg) {
  errors.push(String(msg).slice(0, 500));
  errEl.textContent = errors.slice(-4).join('\n');
}
window.addEventListener('error', (e) => reportError(e.message || e));
window.addEventListener('unhandledrejection', (e) => reportError(e.reason && (e.reason.stack || e.reason.message) || e.reason));

// ------------------------------------------------------------------------------------------ renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(P.capture ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = P.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.05, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = false;
controls.enabled = !P.capture;

function gradientTexture(stops, w = 4, h = 512, radial = false) {
  const c = document.createElement('canvas');
  c.width = radial ? h : w; c.height = h;
  const g = c.getContext('2d');
  const grad = radial ? g.createRadialGradient(h / 2, h / 2, 0, h / 2, h / 2, h / 2) : g.createLinearGradient(0, 0, 0, h);
  for (const [t, col] of stops) grad.addColorStop(t, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const BG = {
  studio: [[0, '#4a4f58'], [0.55, '#2b2e34'], [1, '#141518']],
  dusk: [[0, '#5b3a3a'], [0.5, '#2c2226'], [1, '#121015']],
};
scene.background = gradientTexture(BG[P.bg] || BG.studio);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

// key / fill / rims — neutral look-dev rig (warm key, cool fill, strong rims for silhouette)
const key = new THREE.DirectionalLight(0xfff0dc, 2.7);
key.position.set(-2.6, 4.6, 3.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.025;
key.shadow.radius = 3;
const fill = new THREE.DirectionalLight(0xc8d8ff, 0.7);
fill.position.set(3.5, 1.6, 3.0);
const rimA = new THREE.DirectionalLight(0xffe2c4, 2.4);
rimA.position.set(2.8, 3.8, -4.0);
const rimB = new THREE.DirectionalLight(0xb8ccff, 1.3);
rimB.position.set(-3.2, 2.6, -3.4);
const rig = new THREE.Group();
rig.add(key, key.target, fill, fill.target, rimA, rimA.target, rimB, rimB.target);
scene.add(rig);

const groundTex = gradientTexture([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,0.85)'], [1, 'rgba(255,255,255,0)']], 4, 512, true);
const ground = new THREE.Mesh(new THREE.CircleGeometry(4.5, 96),
  new THREE.MeshStandardMaterial({ color: 0x34373d, roughness: 0.93, metalness: 0, alphaMap: groundTex, transparent: true, depthWrite: false }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
ground.renderOrder = -1;
scene.add(ground);
// shadow catcher (opaque shadow only) so the fading ground doesn't wash the contact shadow out
const shadowCatcher = new THREE.Mesh(new THREE.CircleGeometry(4.5, 96), new THREE.ShadowMaterial({ opacity: 0.55 }));
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.position.y = 0.001;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

// ------------------------------------------------------------------------------------------ rig helpers
const Yax = new THREE.Vector3(0, 1, 0);
const C2M = new THREE.Quaternion().setFromAxisAngle(Yax, -Math.PI / 2);
const M2C = C2M.clone().invert();
const DEG = Math.PI / 180;
const charToModel = (v) => new THREE.Vector3(-v[2], v[1], v[0]);

const POSES = {
  rest: {},
  apose: {},
  lunge: {
    hips: [0.10, -0.30, 0.0],
    rot: {
      hips: [0, 12, 0], spine: [0, -6, -12], chest: [0, -8, -8], neck: [0, 0, 6], head: [0, 4, 12],
      thigh_L: [4, 0, 70], shin_L: [0, 0, -80], foot_L: [0, 0, 10],
      thigh_R: [-4, 0, -35], shin_R: [0, 0, -25], foot_R: [0, 0, 32],
      clavicle_R: [0, 0, 8], upperarm_R: [-15, 0, 72], forearm_R: [0, 0, 28], hand_R: [0, 0, -10],
      upperarm_L: [25, 0, -30], forearm_L: [0, 0, 45],
    },
  },
  armsup: {
    rot: {
      clavicle_L: [18, 0, 0], clavicle_R: [-18, 0, 0],
      upperarm_L: [125, 0, 6], upperarm_R: [-125, 0, 6], forearm_L: [0, 0, 18], forearm_R: [0, 0, 18],
      chest: [0, 0, 6], head: [0, 0, 10],
    },
  },
  crouch: {
    hips: [-0.06, -0.52, 0.0],
    rot: {
      thigh_L: [10, 0, 100], thigh_R: [-10, 0, 100], shin_L: [0, 0, -118], shin_R: [0, 0, -118],
      foot_L: [0, 0, 18], foot_R: [0, 0, 18], spine: [0, 0, -28], chest: [0, 0, -12], neck: [0, 0, 12], head: [0, 0, 24],
      upperarm_L: [-15, 0, 42], upperarm_R: [15, 0, 42], forearm_L: [0, 0, 55], forearm_R: [0, 0, 55],
    },
  },
  twist: {
    rot: {
      hips: [0, -10, 0], spine: [0, 24, 0], chest: [0, 30, 0], neck: [0, 12, 0], head: [0, 12, 0],
      upperarm_R: [-10, 0, 48], forearm_R: [0, 0, 50], hand_R: { twist: -60 },
      upperarm_L: [20, 0, 30], forearm_L: [0, 0, 70], hand_L: { twist: 75 },
      thigh_L: [0, -10, 12], shin_L: [0, 0, -14],
    },
  },
  ready: {  // two-handed guard: sword held diagonally in front
    hips: [0.0, -0.06, 0.0],
    rot: {
      hips: [0, 18, 0], spine: [0, -6, -6], chest: [0, -10, -4], head: [0, -12, 4],
      thigh_L: [6, 8, 22], shin_L: [0, 0, -26], thigh_R: [-6, -4, -12], shin_R: [0, 0, -18], foot_R: [0, 0, 10],
      clavicle_R: [0, 0, 6], upperarm_R: [-40, 20, 40], forearm_R: [0, 0, 70], hand_R: [0, 0, -20],
      clavicle_L: [0, 0, 6], upperarm_L: [55, -25, 30], forearm_L: [0, 0, 75],
    },
  },
};

class Rig {
  constructor(root) {
    this.root = root;
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    this.bones = new Map();
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    root.traverse((o) => {
      if (!o.name || o === root || this.bones.has(o.name)) return;
      m.multiplyMatrices(inv, o.matrixWorld).decompose(p, q, s);
      this.bones.set(o.name, { o, restQ: o.quaternion.clone(), restP: o.position.clone(), modelQ: q.clone(), modelP: p.clone() });
    });
    const hips = this.bones.get('hips');
    this.hipHeight = hips ? hips.modelP.y : 1.0;
  }
  parentModelQ(o) {
    const pe = o.parent && this.bones.get(o.parent.name);
    return pe && o.parent !== this.root ? pe.modelQ : new THREE.Quaternion();
  }
  childDir(name) {
    const e = this.bones.get(name);
    let best = null;
    for (const c of e.o.children) {
      const ce = this.bones.get(c.name);
      if (ce && !c.name.startsWith('socket')) { best = ce; break; }
    }
    const d = new THREE.Vector3();
    if (best) d.copy(best.modelP).sub(e.modelP);
    else d.set(0, 1, 0).applyQuaternion(e.modelQ);
    return d.normalize();
  }
  reset() {
    for (const e of this.bones.values()) { e.o.quaternion.copy(e.restQ); e.o.position.copy(e.restP); }
  }
  apply(pose) {
    this.reset();
    const rot = Object.assign({}, pose.rot || {});
    // kilt panels follow the thighs (stand-in for the runtime secondary-motion springs)
    const tz = (n) => (rot[n] && Array.isArray(rot[n]) ? rot[n] : [0, 0, 0]);
    const L = tz('thigh_L'), R = tz('thigh_R');
    const fwd = Math.max(L[2], R[2], 0), back = Math.min(L[2], R[2], 0);
    const kilt = { F: [0, 0, fwd * 0.72], B: [0, 0, back * 0.72 + Math.max(0, Math.min(L[2], R[2])) * 0.35],
      L: [L[0] * 0.6, 0, L[2] * 0.4], R: [R[0] * 0.6, 0, R[2] * 0.4] };
    for (const side of ['F', 'B', 'L', 'R']) {
      const nm = `kilt_${side}_1`;
      if (this.bones.has(nm) && !rot[nm]) rot[nm] = kilt[side];
    }
    const order = [];
    this.root.traverse((o) => { if (this.bones.has(o.name)) order.push(o.name); });
    for (const name of order) {
      const spec = rot[name];
      if (!spec) continue;
      const e = this.bones.get(name);
      const R = new THREE.Quaternion();
      if (Array.isArray(spec)) {
        R.setFromEuler(new THREE.Euler(spec[0] * DEG, spec[1] * DEG, spec[2] * DEG, 'XYZ'));
        R.premultiply(C2M).multiply(M2C);
      } else if (spec.twist !== undefined) {
        R.setFromAxisAngle(this.childDir(name), spec.twist * DEG);
      } else if (spec.axis) {
        R.setFromAxisAngle(charToModel(spec.axis).normalize(), spec.deg * DEG);
      }
      const qp = this.parentModelQ(e.o);
      e.o.quaternion.copy(qp.clone().invert().multiply(R).multiply(e.modelQ));
    }
    if (pose.hips && this.bones.has('hips')) {
      const e = this.bones.get('hips');
      const d = charToModel(pose.hips).multiplyScalar(this.hipHeight / 1.0);
      d.applyQuaternion(this.parentModelQ(e.o).clone().invert());
      e.o.position.copy(e.restP).add(d);
    }
    this.root.updateMatrixWorld(true);
  }
}

// socket convention (same as src/anim/retarget.js SOCKET_CONVENTION): at rest the weapon's +Y (blade) points
// forward (+Z model), its +Z up (+Y model), its +X to the character's right (−X model), whatever the socket axes.
const SOCKET_CONV = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));

// ------------------------------------------------------------------------------------------ load
const loader = new GLTFLoader();
const state = { model: null, rig: null, weapons: [], t: 0, manual: false, fps: 0, stats: {} };
const holder = new THREE.Group();
scene.add(holder);

function prepMeshes(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (P.wire) m.wireframe = true;
      if (P.channel) debugChannel(m);
    }
  });
}

function debugChannel(m) {
  const ch = P.channel;
  const mk = (map, colorSpace) => {
    const b = new THREE.MeshBasicMaterial({ map });
    if (map) map.colorSpace = colorSpace;
    return b;
  };
  let alt = null;
  if (ch === 'albedo') alt = mk(m.map, THREE.SRGBColorSpace);
  else if (ch === 'normal') alt = mk(m.normalMap, THREE.NoColorSpace);
  else if (ch === 'rough' || ch === 'metal' || ch === 'ao') {
    const tex = ch === 'ao' ? m.aoMap : m.roughnessMap;
    const comp = { rough: 'g', metal: 'b', ao: 'r' }[ch];
    alt = new THREE.ShaderMaterial({
      uniforms: { t: { value: tex } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main(){ float v = texture2D(t, vUv).${comp}; gl_FragColor = vec4(vec3(v),1.); }`,
    });
  }
  if (alt) Object.assign(m, { __alt: alt });
}

function useDebugMaterials(root) {
  root.traverse((o) => { if (o.isMesh && o.material.__alt) { o.material = o.material.__alt; } });
}

function modelStats(gltf, root) {
  let tris = 0, skinned = 0;
  const texs = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) skinned++;
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      const t = m[k];
      if (t && t.image) texs.set(t.uuid, { slot: k, w: t.image.width, h: t.image.height });
    }
  });
  const box = new THREE.Box3().setFromObject(root, true);
  return { tris: Math.round(tris), skinnedMeshes: skinned, textures: [...texs.values()],
    bbox: { min: box.min.toArray().map((v) => +v.toFixed(3)), max: box.max.toArray().map((v) => +v.toFixed(3)) },
    height: +(box.max.y - box.min.y).toFixed(3) };
}

async function loadAll() {
  const gltf = await loader.loadAsync(P.model);
  const model = gltf.scene;
  prepMeshes(model);
  holder.add(model);
  state.model = model;
  state.rig = new Rig(model);
  state.stats = modelStats(gltf, model);
  state.stats.bones = [...state.rig.bones.keys()].length;
  for (const [url, sock] of [[P.weapon, 'socket_hand_R'], [P.weaponL, 'socket_hand_L']]) {
    if (!url) continue;
    const wg = await loader.loadAsync(url);
    const w = wg.scene;
    prepMeshes(w);
    const se = state.rig.bones.get(sock);
    if (!se) { reportError('no ' + sock + ' in model'); continue; }
    w.quaternion.copy(se.modelQ.clone().invert().multiply(SOCKET_CONV));
    se.o.add(w);
    state.weapons.push(w);
    state.stats.weapon = modelStats(wg, w);
  }
  if (P.channel) { useDebugMaterials(model); for (const w of state.weapons) useDebugMaterials(w); }
  if (P.bones) {
    const sh = new THREE.SkeletonHelper(model);
    scene.add(sh);
  }
  state.rig.apply(POSES[P.pose] || POSES.rest);
  setView(P.view);
}

// ------------------------------------------------------------------------------------------ views
function boneWorld(name) {
  const e = state.rig && state.rig.bones.get(name);
  const v = new THREE.Vector3();
  if (e) e.o.getWorldPosition(v);
  return v;
}

function setView(view) {
  P.view = view;
  const model = state.model;
  holder.rotation.set(0, (P.yaw || 0) * DEG, 0);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder, true);
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  let target = c.clone(), fitH = size.y * 1.12, az = 0, pitch = 4, fov = 30;
  switch (view) {
    case 'front': az = 0; break;
    case 'three-quarter': az = 35; break;
    case 'side': az = -90; break;
    case 'back': az = 180; break;
    case 'face': target = boneWorld('head').add(new THREE.Vector3(0, 0.09, 0.02)); fitH = 0.40; az = 22; pitch = 2; fov = 24; break;
    case 'face-front': target = boneWorld('head').add(new THREE.Vector3(0, 0.09, 0.02)); fitH = 0.40; az = 0; pitch = 2; fov = 24; break;
    case 'bust': target = boneWorld('chest').add(new THREE.Vector3(0, 0.25, 0)); fitH = 0.95; az = 25; pitch = 3; break;
    case 'hand': target = boneWorld('hand_R').lerp(boneWorld('socket_hand_R'), 0.5); fitH = 0.34; az = -55; pitch = 20; fov = 24; break;
    case 'hand-l': target = boneWorld('hand_L').lerp(boneWorld('socket_hand_L'), 0.5); fitH = 0.34; az = 55; pitch = 20; fov = 24; break;
    case 'weapon': fitH = Math.max(size.y, size.z) * 1.1; az = 14; pitch = 6; break;          // show the flat of the blade
    case 'game': break;
    default: az = parseFloat(view) || 35;
  }
  if (view === 'game') {
    // gameplay framing: actor faces +X (screen right), camera ~16 m in front and ~5.6 m up, FOV 32
    holder.rotation.y = Math.PI / 2 + (P.yaw || 0) * DEG;
    camera.fov = 32;
    camera.position.set(0, 5.6, 16.0);
    controls.target.set(0, 1.15, 0);
    camera.lookAt(controls.target);
    ground.scale.setScalar(3);
    shadowCatcher.scale.setScalar(3);
  } else {
    camera.fov = fov;
    const d = (fitH / P.zoom) * 0.5 / Math.tan((fov * DEG) / 2);
    const a = az * DEG, p = pitch * DEG;
    camera.position.set(target.x + Math.sin(a) * Math.cos(p) * d, target.y + Math.sin(p) * d, target.z + Math.cos(a) * Math.cos(p) * d);
    controls.target.copy(target);
    camera.lookAt(target);
  }
  camera.near = 0.02; camera.far = 200;
  camera.updateProjectionMatrix();
  // keep the key-light shadow frustum tight around the model
  const r = Math.max(size.x, size.y, size.z) * 0.75 + 0.3;
  const cam = key.shadow.camera;
  cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.near = 0.1; cam.far = 30;
  cam.updateProjectionMatrix();
  for (const l of [key, fill, rimA, rimB]) { l.target.position.copy(c); }
  rig.position.set(c.x, 0, c.z);
}

// ------------------------------------------------------------------------------------------ loop + hooks
const hud = document.getElementById('hud');
if (P.capture) hud.classList.add('hidden');
let lastT = performance.now(), frames = 0, fpsT = lastT;

function update() {
  if (P.turntable && state.model) {
    const base = P.view === 'game' ? Math.PI / 2 : 0;
    holder.rotation.y = base + (P.yaw || 0) * DEG + (state.t / 8000) * Math.PI * 2;
  }
  controls.update();
}

function renderOnce() {
  update();
  renderer.render(scene, camera);
  frames++;
  const now = performance.now();
  if (now - fpsT > 1000) { state.fps = (frames * 1000) / (now - fpsT); frames = 0; fpsT = now; }
  if (!P.capture && state.model) {
    const s = state.stats;
    hud.textContent = `${P.model}\ntris ${s.tris}  bones ${s.bones}  height ${s.height} m\n` +
      `textures ${s.textures.map((t) => `${t.slot}:${t.w}`).join(' ')}\npose ${P.pose}  view ${P.view}  calls ${renderer.info.render.calls}`;
  }
}

function loop() {
  requestAnimationFrame(loop);
  if (state.manual) return;
  const now = performance.now();
  state.t += now - lastT;
  lastT = now;
  renderOnce();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const ready = (async () => {
  try {
    await loadAll();
  } catch (e) {
    reportError('load failed: ' + (e && (e.stack || e.message) || e));
    throw e;
  }
  await renderer.compileAsync(scene, camera);
  renderOnce();
  loop();
  return true;
})();

window.__KCA = {
  ready,
  setManualClock(b) { state.manual = !!b; lastT = performance.now(); },
  async advance(ms) { state.t += ms; renderOnce(); await new Promise((r) => requestAnimationFrame(() => r())); },
  info() {
    const i = renderer.info;
    return { fps: +state.fps.toFixed(1), drawCalls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries,
      textures: i.memory.textures, actors: 1, errors: errors.slice(), model: state.stats, pose: P.pose, view: P.view };
  },
  viewer: {
    setPose(name) { P.pose = name; state.rig.apply(POSES[name] || POSES.rest); setView(P.view); renderOnce(); },
    setView(v) { setView(v); renderOnce(); },
    poses: Object.keys(POSES),
    get model() { return state.model; },
    get rig() { return state.rig; },
  },
};
