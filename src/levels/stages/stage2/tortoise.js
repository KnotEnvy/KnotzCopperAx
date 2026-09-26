// Stage 2 — Old Shellfather: the Blender head/neck (skinned: neck_1..3, head) + the near front leg, loaded from
// env_stage2_tortoise.glb (authored at 1/10 scale). Material: vertex-painted albedo (AO/seams baked in) + fine scale
// noise, a wet sheen near the waterline and a faint amber eye glow. Motion: a slow breathing sway of the neck, a head
// that turns to regard the village, a heavy swimming stroke of the near front leg (rises out of the lake, sweeps
// forward, plunges with a splash), and reveal(): the head lifts out of the mist (screen-3 set piece).
import * as THREE from 'three';
import { patchStandard } from '../../../render/shaderlib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const DEG = Math.PI / 180;

export const TORTOISE = {
  neck: { pos: [72, -2.6, -17], heading: -60 },            // heading: degrees from +X toward -Z
  turn: { neck_1: [-10, 13], neck_2: [2, 16], neck_3: [8, 16], head: [12, 18] },   // [pitch, yaw] degrees per bone (−pitch = up, +yaw = toward +Z)
  headScale: 1.15,
  // near-side legs. r3: a wading leg in the belt camera's foreground read as a grey boulder occluding the lane, so
  // only the fore leg remains, beside the neck (seen from the reveal / screen-4 edge); `legacy` = the r2 swim stroke.
  legs: [
    { pos: [76.5, -2.6, -0.5], period: 11, phase: 0, scale: 1, yaw: 0, legacy: true },
  ],
};

function tortoiseMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.6 });
  patchStandard(m, {
    key: 'kcaShellfather',
    vertHead: 'attribute float aGlow; varying float vGlow;',
    vertMain: 'vGlow = aGlow;',
    fragHead: 'varying float vGlow; float kTWet;',
    albedo: /* glsl */`
    {
      vec4 n = kTri(vKW * 0.35, vKN, 1.0), n2 = kTri(vKW * 1.9, vKN, 1.0);
      diffuseColor.rgb *= 0.86 + 0.28 * n.r * n2.g + 0.1 * (n2.b - 0.5);
      kTWet = smoothstep(0.3, -1.2, vKW.y);
      diffuseColor.rgb *= 1.0 - 0.4 * kTWet;
    }`,
    rough: 'roughnessFactor = mix(roughnessFactor, 0.3, kTWet); roughnessFactor = mix(roughnessFactor, 0.12, step(0.2, vGlow));',
    emissive: 'totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * min(vGlow, 0.6) * 1.1 + vec3(1.0, 0.97, 0.9) * smoothstep(0.85, 0.98, vGlow) * 2.5;',
  });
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

export async function buildTortoise(ctx, { splash } = {}) {
  const { game, group } = ctx;
  const res = game.assets && game.assets.instance ? await game.assets.instance('env_stage2_tortoise', { cloneMaterials: false }).catch(() => null) : null;
  const root = res && res.root;
  if (!root || res.source === 'placeholder') return null;
  const mat = tortoiseMaterial();
  let neckMesh = null, legMesh = null;
  const bones = {};
  root.traverse((o) => {
    if (o.isMesh) { prepGeometry(o.geometry); o.material = mat; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    if (o.name === 'tortoise_neck') neckMesh = o;
    if (o.name === 'tortoise_leg') legMesh = o;
    if (o.isBone) bones[o.name] = o;
  });
  const T = TORTOISE;
  const yawOf = (a) => Math.atan2(Math.cos(a * DEG), -Math.sin(a * DEG));
  // neck rig: the whole GLB scene minus the leg
  const neckG = new THREE.Group(); neckG.name = 'shellfatherNeck';
  neckG.position.set(...T.neck.pos); neckG.rotation.y = yawOf(T.neck.heading); neckG.scale.setScalar(10);
  if (legMesh) {
    legMesh.removeFromParent();
    // the belt camera sees the legs up close: weld + smooth the normals (the GLB leg comes in faceted)
    try { const g = mergeVertices(legMesh.geometry, 1e-4); g.computeVertexNormals(); legMesh.geometry = g; } catch (e) { /* keep as authored */ }
  }
  neckG.add(root);
  group.add(neckG);
  // legs: pivot at the shoulder; heading +X; the stroke pitches it forward/up and rolls it outward (+Z)
  const legs = T.legs.map((L, i) => {
    const pivot = new THREE.Group(); pivot.name = 'shellfatherLeg' + i;
    const inner = new THREE.Group();
    const mesh = legMesh ? (i === 0 ? legMesh : legMesh.clone()) : null;
    if (mesh) { mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.setScalar(10 * (L.scale || 1)); inner.add(mesh); }
    pivot.add(inner); group.add(pivot);
    return { L, pivot, inner, mesh, prev: { v: 0 } };
  });
  const legPivot = legs[0].pivot;
  const rest = {};
  for (const k of Object.keys(bones)) rest[k] = bones[k].quaternion.clone();
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  let lift = 0, liftT = 0, liftTarget = 0;
  const foot = new THREE.Vector3();
  // wading stroke: 0..0.45 the leg heaves up out of the lake and reaches forward (streaming water), 0.45..0.56 it
  // slams down (splash), 0.56..1 it drags back under the surface. out > 90° = above the shoulder's horizontal.
  const stroke = (ph, lo = 58, hi = 112, legacy = false) => {
    let fwd, out;
    if (legacy) {
      if (ph < 0.4) { const u = ph / 0.4, s = u * u * (3 - 2 * u); fwd = -15 + 95 * s; out = 35 + 25 * Math.sin(u * Math.PI); }
      else if (ph < 0.5) { const u = (ph - 0.4) / 0.1; fwd = 80 - 25 * u; out = 35 - 5 * u; }
      else { const u = (ph - 0.5) / 0.5, s = u * u * (3 - 2 * u); fwd = 55 - 70 * s; out = 30 + 5 * s; }
      return [fwd, out];
    }
    if (ph < 0.45) { const u = ph / 0.45, s = u * u * (3 - 2 * u); fwd = -28 + 58 * s; out = lo + (hi - lo) * Math.pow(Math.sin(Math.min(1, u * 1.25) * Math.PI / 2), 1.4); }
    else if (ph < 0.56) { const u = (ph - 0.45) / 0.11, s = u * u; fwd = 30 + 4 * u; out = hi - (hi - lo + 6) * s; }
    else { const u = (ph - 0.56) / 0.44, s = u * u * (3 - 2 * u); fwd = 34 - 62 * s; out = lo - 6 + 6 * s; }
    return [fwd, out];
  };
  const footSplash = (mesh, prev, big) => {
    foot.copy(footLocal).applyMatrix4(mesh.matrixWorld);
    prev.foot = prev.foot || new THREE.Vector3(); prev.foot.copy(foot);
    const wy = -1.0;
    if (splash && prev.v > wy + 0.2 && foot.y <= wy + 0.2) splash(foot.x, wy + 0.1, foot.z, big);
    if (splash && prev.v < wy - 0.1 && foot.y >= wy - 0.1) splash(foot.x, wy + 0.1, foot.z, big * 0.6);
    prev.v = foot.y;
  };
  const footLocal = new THREE.Vector3(0, -1.1, 0.25);   // model space (x10 applied by the mesh scale)

  const api = {
    neckG, legPivot, legs, bones, T,
    headWorld: new THREE.Vector3(),
    reveal(seconds = 3.5) { liftTarget = 1; liftT = seconds; },
    lower() { liftTarget = 0; },
    update(dt, t, sway) {
      // head/neck: breathing sway + turn toward the village; `lift` raises the head for the reveal
      neckG.position.set(...T.neck.pos); neckG.rotation.y = yawOf(T.neck.heading);
      if (bones.head) bones.head.scale.setScalar(T.headScale || 1);
      lift += (liftTarget - lift) * Math.min(1, dt / Math.max(0.4, liftT * 0.35));
      const br = Math.sin(t * 0.42) * 0.5 + Math.sin(t * 0.23 + 1.3) * 0.5;
      for (const [name, [p, y]] of Object.entries(T.turn)) {
        const b = bones[name]; if (!b) continue;
        const k = name === 'head' ? 1.4 : 1;
        const pitch = (p + br * 2.2 * k - lift * (name === 'neck_1' ? 14 : name === 'neck_2' ? 6 : -4)) * DEG;
        const yaw = (y + Math.sin(t * 0.17 + k) * 4 * k + (sway || 0) * 30) * DEG;
        e.set(pitch, 0, yaw); q.setFromEuler(e);
        b.quaternion.copy(rest[name]).multiply(q);
      }
      // leg strokes: phase 0..0.4 rises + sweeps forward out of the water, 0.4..0.5 plunge, 0.5..1 pulls back under
      for (const g of legs) {
        const L = g.L;
        g.pivot.position.set(...L.pos); g.pivot.rotation.y = yawOf(L.yaw || 0);
        if (g.mesh) g.mesh.scale.setScalar(10 * (L.scale || 1));
        const [fwd, out] = stroke(((t / L.period + (L.phase || 0)) % 1 + 1) % 1, L.lo, L.hi, L.legacy);
        g.inner.rotation.set(-fwd * DEG, 0, -out * DEG, 'ZXY');
        g.pivot.updateMatrixWorld(true);
        if (g.mesh) footSplash(g.mesh, g.prev, 2.2 * (L.scale || 1));
      }
      if (bones.head) bones.head.getWorldPosition(api.headWorld);
    },
  };
  return api;
}
