// Stage 2 — the carapace of Old Shellfather: one lofted mesh (side wall under the near lip → scalloped marginal
// lip → the flat fight shelf → the dome rising to the crest behind the belt → falling away behind it), shaped per X
// by the shell outline (rounds in at the back and at the front where the neck emerges) and a crest height that drops
// toward the front, so the early screens have the shell as their horizon and the later ones open onto the lake.
// Material: world-space scute voronoi (large horn plates with growth rings, deep mossy seams, lichen, a walked-smooth
// belt, wet near the water), derivative bump. Heights are analytic so groundAt() matches the mesh exactly.
import * as THREE from 'three';
import { patchStandard } from '../../../render/shaderlib.js';
import { smooth, fbm2 } from '../stage1/geo.js';

export const ZC = -16;          // tortoise centreline (world z)
export const WATER_Y = -1.0;    // mean lake level
export const LIP_Z = 3.5;       // canonical near rim
export const BELT = { near: 2.7, far: -3.0 };
export const FRONT = { x0: 72, len: 12 };    // rim arcs in over [72, 84]
export const BACK = { x0: -20, len: 16 };

const scallop = (x) => { const f = ((x / 4.3) % 1 + 1) % 1; return 0.12 * Math.pow(Math.sin(f * Math.PI), 0.5) - 0.05; };

/** Loft squeeze factor (1 along the straight flank, → 0 at the front/back tips). */
export function squeeze(x) {
  if (x > FRONT.x0) { const u = Math.min(1, (x - FRONT.x0) / FRONT.len); return Math.sqrt(Math.max(0, 1 - u * u)); }
  if (x < BACK.x0) { const u = Math.min(1, (BACK.x0 - x) / BACK.len); return Math.sqrt(Math.max(0, 1 - u * u)); }
  return 1;
}
/** Near-side rim z at x (scalloped marginal scutes). */
export const rimZ = (x) => { const k = squeeze(x); return ZC + (LIP_Z - ZC + scallop(x)) * k; };

/** Crest height of the dome over the deck (drops toward the front → the reveal). */
export function crestH(x) {
  let h = 3.4 - 2.4 * smooth(24, 60, x);
  h -= 2.2 * smooth(-12, -34, x);
  return Math.max(0.6, h);
}

// Canonical cross-section (z, y), near → far. Belt z ∈ [BELT.far, BELT.near] is flat (y = 0).
function profile() {
  const P = [[3.05, -2.6, 'w'], [3.3, -1.5, 'w'], [3.52, -0.72, 'w'], [3.6, -0.42, 'l'], [3.5, -0.2, 'l'], [3.2, -0.06, 'l'], [2.8, -0.01, 'b']];
  for (let z = 2.2; z > BELT.far; z -= 0.55) P.push([z, 0, 'b']);
  P.push([BELT.far, 0, 'b']);
  for (let i = 1; i <= 22; i++) { const u = i / 22; P.push([BELT.far + (ZC - BELT.far) * u, u, 'd']); }
  for (let i = 1; i <= 8; i++) { const u = i / 8; P.push([ZC - 16 * u, 1 + u, 'r']); }
  return P;
}
const PROFILE = profile();

// Dome profile u ∈ [0,1] (belt edge → crest), r ∈ [1,2] behind the crest.
const domeY = (u, H) => H * Math.pow(Math.sin(u * Math.PI / 2), 1.5);
const rearY = (r, H) => H - (r - 1) * (r - 1) * (H + 4.5);

/** Scute voronoi in world XZ (JS twin of the shader's; used for geometric bulges on the dome). */
function cell2(x, z, s) {
  const px = x / s, pz = z / s, ix = Math.floor(px), iz = Math.floor(pz);
  let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cz = iz + j;
    const h = Math.sin(cx * 127.1 + cz * 311.7) * 43758.5453, h2 = Math.sin(cx * 269.5 + cz * 183.3) * 43758.5453;
    const qx = cx + 0.5 + 0.38 * Math.sin(h), qz = cz + 0.5 + 0.38 * Math.sin(h2);
    const d = Math.hypot(px - qx, pz - qz);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return (f2 - f1) * s * 0.5;
}

/** World height of the shell at (x, z) (mesh-exact on the belt; approximate elsewhere). */
export function shellH(x, z) {
  const k = Math.max(0.05, squeeze(x));
  const zc = ZC + (z - ZC) / k;       // back to canonical
  if (zc >= BELT.far && zc <= BELT.near) return 0;
  if (zc > BELT.near) return zc > 3.55 ? -0.6 : -0.34 * smooth(BELT.near, 3.54, zc);
  const H = crestH(x);
  if (zc >= ZC) return domeY((BELT.far - zc) / (BELT.far - ZC), H) * Math.min(1, k * 1.4);
  return rearY(1 + (ZC - zc) / 16, H) * Math.min(1, k * 1.4);
}

export function shellMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 });
  const U = {
    kScA: { value: new THREE.Color(o.plate || '#564c32') }, kScB: { value: new THREE.Color(o.plate2 || '#7a6a46') },
    kScSeam: { value: new THREE.Color(o.seam || '#16180f') }, kScMoss: { value: new THREE.Color(o.moss || '#44682a') },
    kScLich: { value: new THREE.Color(o.lichen || '#9aa696') }, kScWet: { value: new THREE.Color(o.wet || '#1e2622') },
    kScOpt: { value: new THREE.Vector4(o.scale ?? 5.2, LIP_Z, ZC, 0) },
  };
  patchStandard(m, {
    key: 'kcaShell2', uniforms: U,
    fragHead: /* glsl */`
uniform vec3 kScA, kScB, kScSeam, kScMoss, kScLich, kScWet; uniform vec4 kScOpt;
vec3 kVor(vec2 p) {                 // x = F1, y = edge distance (F2-F1)/2, z = cell hash
  vec2 ip = floor(p), fp = fract(p); float f1 = 9.0, f2 = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = vec2(float(i), float(j)), cp = ip + c;
    vec2 o = 0.5 + 0.38 * sin(vec2(sin(dot(cp, vec2(127.1, 311.7))) * 43758.5453, sin(dot(cp, vec2(269.5, 183.3))) * 43758.5453));
    float d = length(c + o - fp);
    if (d < f1) { f2 = f1; f1 = d; id = fract(sin(dot(cp, vec2(12.9898, 78.233))) * 43758.5453); } else if (d < f2) f2 = d;
  }
  return vec3(f1, (f2 - f1) * 0.5, id);
}
float kScH; float kScMossAmt; float kScWetAmt;
`,
    albedo: /* glsl */`
  float s = kScOpt.x;
  vec2 p = vec2(vKW.x, vKW.z + vKW.y * 0.6) / s;
  vec3 v = kVor(p);
  float e = v.y * s;                                   // metres to the seam
  float seam = 1.0 - smoothstep(0.03, 0.16, e);
  float rings = 0.5 + 0.5 * sin(e * 26.0 + v.z * 6.0);
  rings = smoothstep(0.25, 0.9, rings) * smoothstep(0.1, 0.5, e);
  vec4 n1 = kN(vKW.xz * 0.045), n2 = kN(vKW.xz * 0.31 + 0.3), n3 = kN(vKW.xz * 1.7);
  vec3 c = mix(kScA, kScB, v.z * 0.75 + n1.r * 0.35);
  c = mix(c, c * vec3(1.18, 1.02, 0.78), smoothstep(0.6, 0.1, v.x) * (0.35 + 0.4 * v.z));
  c = mix(c, c * vec3(0.86, 0.95, 1.02), smoothstep(0.25, 0.05, e) * 0.6);
  c *= 0.93 + 0.035 * rings + 0.1 * (n3.g - 0.5);
  float areola = smoothstep(0.55, 0.05, v.x) * 0.12;   // lighter, smoother plate centres
  c = mix(c, kScB * 1.15, areola);
  // belt: walked-smooth, paler along the lane; dome: more moss
  float onBelt = smoothstep(-3.6, -2.6, vKW.z) * (1.0 - smoothstep(2.6, 3.2, vKW.z)) * step(vKW.y, 0.25);
  float moss = smoothstep(0.5, 0.78, n1.g * 0.6 + n2.r * 0.5 + seam * 0.35) * mix(0.8, 0.22, onBelt);
  moss = max(moss, seam * mix(0.95, 0.55, onBelt) * smoothstep(0.3, 0.6, n2.b + 0.15));
  kScMossAmt = moss;
  c = mix(c, kScMoss * (0.75 + 0.5 * n3.r), moss);
  c = mix(c, kScSeam, seam * (1.0 - moss * 0.55));
  float lich = smoothstep(0.78, 0.84, n2.g) * smoothstep(0.5, 0.7, n1.b) * (1.0 - moss) * (1.0 - seam);
  c = mix(c, kScLich * 0.7, lich * 0.35);
  // wet near the water: the marginal lip and the side wall below it
  float wet = smoothstep(2.3, 3.4, vKW.z) * step(-3.0, vKW.z);
  wet = max(wet, smoothstep(-0.25, -0.7, vKW.y));
  kScWetAmt = wet;
  c = mix(c, c * 0.45 + kScWet * 0.3, wet * 0.8);
  // waterline slime / barnacle band on the wall
  float band = smoothstep(-0.55, -0.9, vKW.y) * smoothstep(-1.6, -1.1, vKW.y);
  c = mix(c, vec3(0.05, 0.07, 0.045) + n3.r * 0.03, band * 0.7);
  diffuseColor.rgb = c;
  kScH = -seam * 0.07 + rings * 0.004 + areola * 0.05 + n3.b * 0.006 + moss * 0.01;
`,
    rough: /* glsl */`
  roughnessFactor = mix(0.78, 0.9, kScMossAmt);
  roughnessFactor = mix(roughnessFactor, 0.28, kScWetAmt);
`,
    bump: /* glsl */`
  normal = kBump(-vViewPosition, normal, kScH, 1.0, faceDirection);
`,
  });
  return m;
}

/** Build the carapace mesh. Returns { mesh, heightAt }. */
export function buildShell(ctx, o = {}) {
  const x0 = o.x0 ?? -40, x1 = o.x1 ?? 82, dx = o.dx ?? 0.7;
  const nx = Math.ceil((x1 - x0) / dx);
  const np = PROFILE.length;
  const pos = new Float32Array((nx + 1) * np * 3);
  let k3 = 0;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (i / nx) * (x1 - x0);
    const k = Math.max(0.004, squeeze(x));
    const H = crestH(x), kh = Math.min(1, k * 1.4);
    for (let j = 0; j < np; j++) {
      const [zc, t, kind] = PROFILE[j];
      let z = ZC + (zc - ZC) * k, y = 0;
      if (kind === 'w' || kind === 'l') { z = ZC + (zc - ZC + scallop(x)) * k; y = t; }
      else if (kind === 'd') y = domeY(t, H) * kh;
      else if (kind === 'r') y = rearY(t, H) * kh;
      if (kind === 'd' || kind === 'r') {
        // scute bulges on the dome (not on the fight shelf)
        const e = cell2(x, z, 6.4);
        y += (0.55 * smooth(0.0, 1.6, e) - 0.2) * smooth(0.02, 0.2, t) + (fbm2(x * 0.15, z * 0.15, 5, 2) - 0.5) * 0.4 * smooth(0.1, 0.5, t);
      }
      pos[k3++] = x; pos[k3++] = y; pos[k3++] = z;
    }
  }
  const idx = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < np - 1; j++) {
    const a = i * np + j, b = a + np;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // orient faces up (flip if the winding came out downward)
  const n = g.getAttribute('normal');
  let up = 0; for (let i = 0; i < n.count; i += 37) up += n.getY(i);
  if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  const mesh = new THREE.Mesh(g, shellMaterial(o.material));
  mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'shell';
  ctx.group.add(mesh);
  return mesh;
}
