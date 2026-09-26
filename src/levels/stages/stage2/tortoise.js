// Stage 2 — Old Shellfather: the Blender head/neck (skinned: neck_1..3, head) + a fore leg, from
// env_stage2_tortoise.glb (authored at 1/10 scale).
// r4 staging: the HEAD IS ALWAYS IN FRAME. The tortoise has craned his long neck around to regard the passengers on
// his back: the neck rises out of the misty lake far behind the crest (upper right of the belt frame) with the head in
// profile against the bright horizon sky. As the fight advances along the shell (camera focus x) the head swings closer
// and turns further toward the camera. The head material skips the scene fog (it would grey it into a rock) and uses its
// own light aerial haze + a strong warm rim light, a saturated warm hide, a big glowing amber eye that blinks, and an
// additive eye-glow sprite so the eye reads at 100 m.
// Foreground cue: a giant clawed fore leg periodically heaves up out of the lake at the camera-side rim (lower right
// of the frame), rakes back through the water and plunges, with splashes and foam.
import * as THREE from 'three';
import { patchStandard } from '../../../render/shaderlib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const TORTOISE = {
  S: 14,                                                   // head/neck scale (GLB authored at 1/10)
  // head target (world) relative to the camera focus x: far = first screen, near = last screen
  // placed along the BASE belt camera's ray through a fixed screen point (ndc), at a distance that closes in
  // over the stage — the head keeps its spot in the frame (between the stage card and the P2 panel, above the
  // hut roofs) while it grows and turns toward the camera. yaw = rig heading (deg), 0 = head faces +Z.
  far: { ndc: [0.24, 0.65], dist: 128, yaw: -72 },
  near: { ndc: [0.2, 0.6], dist: 86, yaw: -50 },
  frame: { height: 4.1, lookHeight: 1.5, distance: 15, fov: 32, aspect: 16 / 9 },
  span: [4, 64],
  turn: { neck_1: [0, 0], neck_2: [0, 0], neck_3: [0, 0], head: [0, 0] },   // [pitch, yaw] deg per bone (−pitch = up)
  rim: { color: '#ffdca0', intensity: 2.2 },
  haze: { color: '#d0d6c8', amount: 0.1, start: 40, range: 300 },
  tint: [1.4, 1.05, 0.66], sat: 1.9,
  leg: { S: 5.0, period: 10.5, shoulder: [0, -6.5, 4.6], dx0: 6.6, dx1: 3.0, z: 5.0, peak: 0.9 },
};

function tortoiseMaterial(T, { wet = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0, envMapIntensity: 0.8 });
  m.fog = !!wet;             // the far head does its own haze
  const U = {
    kTRim: { value: new THREE.Vector4(...new THREE.Color(T.rim.color).toArray(), T.rim.intensity) },
    kTHaze: { value: new THREE.Vector4(...new THREE.Color(T.haze.color).toArray(), wet ? 0 : T.haze.amount) },
    kTHz: { value: new THREE.Vector2(T.haze.start, T.haze.range) },
    kTTint: { value: new THREE.Vector4(...T.tint, T.sat) },
    kTEye: { value: 1 },
  };
  patchStandard(m, {
    key: wet ? 'kcaShellfatherLeg4' : 'kcaShellfather4', uniforms: U,
    vertHead: 'attribute float aGlow; varying float vGlow;',
    vertMain: 'vGlow = aGlow;',
    fragHead: 'varying float vGlow; float kTWet; uniform vec4 kTRim, kTHaze, kTTint; uniform vec2 kTHz; uniform float kTEye;',
    albedo: /* glsl */`
    {
      vec4 n = kTri(vKW * 0.35, vKN, 1.0), n2 = kTri(vKW * 1.9, vKN, 1.0);
      vec3 c = diffuseColor.rgb * (0.86 + 0.28 * n.r * n2.g + 0.1 * (n2.b - 0.5));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(vec3(0.0), mix(vec3(l), c, kTTint.w)) * kTTint.rgb;
      ${wet ? 'kTWet = 1.0; c *= 0.95;' : 'kTWet = 0.0;'}
      diffuseColor.rgb = c;
    }`,
    rough: 'roughnessFactor = mix(roughnessFactor, 0.22, kTWet); roughnessFactor = mix(roughnessFactor, 0.1, step(0.2, vGlow));',
    emissive: 'totalEmissiveRadiance += (vec3(1.0, 0.55, 0.12) * min(vGlow, 0.6) * 4.0 + vec3(1.0, 0.97, 0.9) * smoothstep(0.85, 0.98, vGlow) * 3.0) * kTEye;',
    fragEnd: /* glsl */`
    {
      float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += kTRim.rgb * kTRim.a * pow(1.0 - ndv, 2.4) * (0.35 + 0.65 * diffuseColor.r * 2.0);
      float hz = clamp((length(vViewPosition) - kTHz.x) / kTHz.y, 0.0, 1.0) * kTHaze.a;
      outgoingLight = mix(outgoingLight, kTHaze.rgb, hz);
    }`,
  });
  m.userData.U = U;
  return m;
}

function prepGeometry(geo) {
  // COLOR_0 is rgba (a = eye glow); split the alpha into aGlow so the opaque colour path stays rgb
  const c = geo.getAttribute('color');
  if (!c) { geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count), 1)); return; }
  if (c.itemSize === 4) {
    const n = c.count, rgb = new Float32Array(n * 3), glow = new Float32Array(n);
    for (let i = 0; i < n; i++) { rgb[i * 3] = c.getX(i); rgb[i * 3 + 1] = c.getY(i); rgb[i * 3 + 2] = c.getZ(i); glow[i] = c.getW(i); }
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  } else geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(c.count), 1));
}

function glowTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.18, 'rgba(255,170,60,0.85)'); gr.addColorStop(0.5, 'rgba(255,120,30,0.22)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function buildTortoise(ctx, { splash } = {}) {
  const { game, group } = ctx;
  const res = game.assets && game.assets.instance ? await game.assets.instance('env_stage2_tortoise', { cloneMaterials: false }).catch(() => null) : null;
  const root = res && res.root;
  if (!root || res.source === 'placeholder') return null;
  const T = TORTOISE;
  const headMat = tortoiseMaterial(T), legMat = tortoiseMaterial(T, { wet: true });
  let legMesh = null, neckMesh = null;
  const bones = {};
  root.traverse((o) => {
    if (o.isMesh) { prepGeometry(o.geometry); o.material = headMat; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; }
    if (o.name === 'tortoise_neck') neckMesh = o;
    if (o.name === 'tortoise_leg') legMesh = o;
    if (o.isBone) bones[o.name] = o;
  });
  const neckG = new THREE.Group(); neckG.name = 'shellfatherNeck';
  neckG.scale.setScalar(T.S);
  if (legMesh) {
    legMesh.removeFromParent();
    try { const g0 = legMesh.geometry.clone(); for (const k of Object.keys(g0.attributes)) if (k !== 'position' && k !== 'color' && k !== 'aGlow') g0.deleteAttribute(k); const g = mergeVertices(g0, 1e-3); g.computeVertexNormals(); legMesh.geometry = g; } catch (e) { /* keep as authored */ }
    legMesh.material = legMat;
  }
  neckG.add(root);
  group.add(neckG);
  const rest = {};
  for (const k of Object.keys(bones)) rest[k] = bones[k].quaternion.clone();

  // eye glow sprite (the eye facing the camera). Eye centre in the head bone's space, from the rest pose.
  neckG.updateMatrixWorld(true);
  const eyeLocal = [];
  if (bones.head) {
    const inv = bones.head.matrixWorld.clone().invert();
    const rootW = root.matrixWorld;
    for (const s of [-1, 1]) eyeLocal.push(new THREE.Vector3(0.25 * s, 1.07, 2.27).applyMatrix4(rootW).applyMatrix4(inv));
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sprite.name = 'shellfatherEyeGlow';
  sprite.renderOrder = 5;
  group.add(sprite);

  // foreground leg: shoulder deep under the rim; the forearm + claws break the surface
  let leg = null;
  if (legMesh) {
    const pivot = new THREE.Group(); pivot.name = 'shellfatherLeg';
    legMesh.position.set(0, 0, 0); legMesh.rotation.set(0, 0, 0); legMesh.scale.setScalar(T.leg.S);
    legMesh.castShadow = false;
    pivot.add(legMesh); group.add(pivot);
    leg = { pivot, mesh: legMesh, prevY: -9, foot: new THREE.Vector3(), xs: null, cyc: -1 };
  }

  const q = new THREE.Quaternion(), e = new THREE.Euler(), hw = new THREE.Vector3(), cp = new THREE.Vector3();
  const mBasis = new THREE.Matrix4(), vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3();
  let lift = 0, liftT = 0, liftTarget = 0, blinkT = 3, blink = 0;
  const target = new THREE.Vector3();
  let inited = false;

  const api = {
    neckG, bones, T, leg,
    headWorld: new THREE.Vector3(),
    reveal(seconds = 3.5) { liftTarget = 1; liftT = seconds; },
    lower() { liftTarget = 0; },
    /** focusX = camera focus x; camera = the THREE camera (for the eye glow). */
    update(dt, t, sway, focusX = 0, camera = null) {
      // ---- head placement (per camera focus): far + in profile early, closer + turned toward the camera later
      const u = sm(T.span[0], T.span[1], focusX);
      const F = T.far, N = T.near;
      lift += (liftTarget - lift) * Math.min(1, dt / Math.max(0.4, liftT * 0.35));
      const bob = Math.sin(t * 0.42) * 0.35 + Math.sin(t * 0.23 + 1.3) * 0.25;
      {
        const fr = T.frame, p = Math.atan2(fr.height - fr.lookHeight, fr.distance), ty = Math.tan(fr.fov * DEG / 2);
        const nx = lerp(F.ndc[0], N.ndc[0], u), ny = lerp(F.ndc[1], N.ndc[1], u), D = lerp(F.dist, N.dist, u);
        // dir = right * nx*tx + up * ny*ty + forward, camera pitched down by p
        const dx = nx * ty * fr.aspect, dy = ny * ty * Math.cos(p) - Math.sin(p), dz = -ny * ty * Math.sin(p) - Math.cos(p);
        const k = D / Math.hypot(dx, dz);
        target.set(focusX + dx * k, fr.height + dy * k + bob + lift * 1.5, fr.distance + dz * k);
      }
      neckG.rotation.y = (lerp(F.yaw, N.yaw, u) + Math.sin(t * 0.13) * 4 + (sway || 0) * 20) * DEG;
      const br = Math.sin(t * 0.42) * 0.5 + Math.sin(t * 0.23 + 1.3) * 0.5;
      for (const [name, [p, y]] of Object.entries(T.turn)) {
        const b = bones[name]; if (!b) continue;
        const k = name === 'head' ? 1.4 : 1;
        const pitch = (p + br * 1.6 * k - lift * (name === 'neck_1' ? 8 : name === 'neck_3' ? -6 : 0)) * DEG;
        const yaw = (y + Math.sin(t * 0.17 + k) * 3 * k) * DEG;
        e.set(pitch, 0, yaw); q.setFromEuler(e);
        b.quaternion.copy(rest[name]).multiply(q);
      }
      // move the rig so the head bone lands on the target (one correction per frame converges; first frame: several)
      for (let it = 0; it < (inited ? 1 : 4); it++) {
        neckG.updateMatrixWorld(true);
        if (!bones.head) break;
        bones.head.getWorldPosition(hw);
        neckG.position.add(cp.copy(target).sub(hw));
      }
      inited = true;
      neckG.updateMatrixWorld(true);
      if (bones.head) bones.head.getWorldPosition(api.headWorld);
      // ---- blink every 3–7 s (lids are geometry; the glow shuts off + the sprite squashes)
      blinkT -= dt;
      if (blinkT < 0) { blink = 0.22; blinkT = 3 + ((Math.sin(t * 12.9898) * 43758.5453) % 1 + 1) % 1 * 4; }
      blink = Math.max(0, blink - dt);
      const open = blink > 0 ? Math.abs(blink - 0.11) / 0.11 : 1;
      headMat.userData.U.kTEye.value = 0.15 + 0.85 * open;
      if (bones.head && eyeLocal.length && camera) {
        const a = eyeLocal[0].clone().applyMatrix4(bones.head.matrixWorld), b = eyeLocal[1].clone().applyMatrix4(bones.head.matrixWorld);
        const eye = a.distanceToSquared(camera.position) < b.distanceToSquared(camera.position) ? a : b;
        const toCam = cp.copy(camera.position).sub(eye); const D = toCam.length();
        sprite.position.copy(eye).addScaledVector(toCam, 2.2 / D);
        const s = T.S * 0.75 * (0.8 + 0.2 * Math.sin(t * 2.1));
        sprite.scale.set(s, s * (0.12 + 0.88 * open), 1);
        sprite.material.opacity = 0.9 * open;
      }
      // ---- foreground leg stroke
      if (leg) {
        const L = T.leg, P = L.period;
        const cyc = Math.floor(t / P), ph = (t / P) % 1;
        if (cyc !== leg.cyc) { leg.cyc = cyc; leg.xs = focusX; }
        const xs = focusX;
        // foot path: rise at the right edge, rake back toward the frame centre skimming the surface, plunge
        let fx, fy;
        if (ph < 0.12) { const s = sm(0, 0.12, ph); fx = xs + L.dx0 + 0.6; fy = lerp(-4.5, L.peak, s); }
        else if (ph < 0.56) { const s = sm(0.12, 0.56, ph); fx = xs + lerp(L.dx0, L.dx1, s); fy = L.peak - 0.45 * Math.sin(s * Math.PI) + 0.12 * Math.sin(ph * 40); }
        else if (ph < 0.66) { const s = sm(0.56, 0.66, ph); fx = xs + L.dx1 - 0.6 * s; fy = lerp(L.peak, -5.0, s); }
        else { fx = xs + L.dx1; fy = -6; }
        const sh = vX.set(fx + 2.5, L.shoulder[1], L.shoulder[2]);
        leg.foot.set(fx, fy, L.z);
        // orient: local −Y (leg axis) → shoulder→foot, local +Z (claws) → world −X (raking back) tilted toward camera
        vY.copy(sh).sub(leg.foot).normalize();                     // local +Y = foot → shoulder
        vZ.set(-1, 0.2, 0.55).addScaledVector(vY, -vY.dot(vZ.set(-1, 0.2, 0.55))).normalize();
        const vx2 = new THREE.Vector3().crossVectors(vY, vZ).normalize();
        mBasis.makeBasis(vx2, vY, vZ);
        leg.pivot.quaternion.setFromRotationMatrix(mBasis);
        const len = 1.37 * L.S;   // GLB leg spans y 0.40 .. -1.37 (claw tips) in model units
        leg.pivot.position.copy(leg.foot).addScaledVector(vY, len);
        leg.pivot.visible = fy > -5.5;
        // splashes crossing the surface
        const wy = -1.0;
        if (splash && leg.prevY < wy + 0.1 && fy >= wy + 0.1) splash(fx, wy + 0.1, L.z, 2.4);
        if (splash && leg.prevY > wy + 0.1 && fy <= wy + 0.1) splash(fx, wy + 0.1, L.z, 3.0);
        if (splash && ph > 0.14 && ph < 0.56 && fy < 0.6 && Math.floor(t * 5) !== Math.floor((t - dt) * 5)) splash(fx + 0.8, wy + 0.1, L.z - 0.3, 0.9);
        leg.prevY = fy;
      }
    },
  };
  return api;
}
