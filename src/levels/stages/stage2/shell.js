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

const scallop = (x) => { const f = ((x / 4.3) % 1 + 1) % 1; return 0.36 * Math.pow(Math.sin(f * Math.PI), 0.45) - 0.18; };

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
  // near lip: the shell rolls DOWN off the deck (camber) into the scalloped marginal scutes just above the lake
  const P = [[3.05, -2.7, 'w'], [3.3, -1.75, 'w'], [3.56, -1.12, 'w'], [3.68, -0.86, 'l'], [3.62, -0.68, 'l'], [3.42, -0.58, 'l'], [3.1, -0.52, 'l'], [2.85, -0.5, 'b']];
  for (let z = 2.6; z > BELT.far + 0.05; z -= 0.22) P.push([z, 0, 'b']);
  P.push([BELT.far, 0, 'b']);
  for (let i = 1; i <= 22; i++) { const u = i / 22; P.push([BELT.far + (ZC - BELT.far) * u, u, 'd']); }
  for (let i = 1; i <= 8; i++) { const u = i / 8; P.push([ZC - 16 * u, 1 + u, 'r']); }
  return P;
}
const PROFILE = profile();

// Dome profile u ∈ [0,1] (belt edge → crest), r ∈ [1,2] behind the crest.
const domeY = (u, H) => H * Math.pow(Math.sin(u * Math.PI / 2), 1.5);
const rearY = (r, H) => H - (r - 1) * (r - 1) * (H + 4.5);

/** Scute lattice (JS twin of the shader's kScHex): warped hexagonal plates in (x, z + 0.6 y) / SCUTE metres.
 * Returns the distance to the nearest seam in metres (0 on a seam, SCUTE/2 at a plate centre). */
export const SCUTE = 5.0;
const SQ3 = 1.7320508;
const fmod = (a, b) => a - b * Math.floor(a / b);
export const DOME_K = 0.62;
/** Seam distance (metres) on the dome's larger plates. */
export function domeEdge(x, z, y = 0) { return hexEdge(x * DOME_K, (z + y * 0.6) * DOME_K + 7.3) / DOME_K; }
export function scuteEdge(x, z, y = 0) { return z < -3.05 ? domeEdge(x, z, y) : hexEdge(x, z + y * 0.6); }
function hexEdge(sx, sz) {
  let u = sx / SCUTE, v = sz / SCUTE;
  const wu = 0.09 * Math.sin(1.7 * v + 0.8 * Math.sin(1.1 * u)), wv = 0.09 * Math.sin(1.5 * u + 2.1 + 0.7 * Math.sin(1.3 * v));
  u += wu; v += wv;
  const ax = fmod(u, 1) - 0.5, ay = fmod(v, SQ3) - SQ3 / 2;
  const bx = fmod(u - 0.5, 1) - 0.5, by = fmod(v - SQ3 / 2, SQ3) - SQ3 / 2;
  const [gx, gy] = ax * ax + ay * ay < bx * bx + by * by ? [ax, ay] : [bx, by];
  const px = Math.abs(gx), py = Math.abs(gy);
  return (0.5 - Math.max(px, px * 0.5 + py * 0.8660254)) * SCUTE;
}

/** Belt camber: a crown a little behind the lane centre, rolling down ~0.5 m toward the near lip (the carapace
 * curving away toward the water). */
export const camber = (z) => 0.12 * smooth(-3.0, -1.2, z) - 0.62 * Math.pow(smooth(0.2, 2.85, z), 1.5);
/** Per-scute dome of the fight-belt plates (metres; 0 in the seam, ~0.26 at a plate centre, groove −0.07). */
export function beltBulge(x, z, base) {
  const e = hexEdge(x, z + base * 0.6);
  const u = Math.min(1, e / 2.3);
  const taper = smooth(-3.0, -2.45, z) * (1 - smooth(2.35, 2.85, z));
  return (0.27 * (1 - Math.pow(1 - u, 2.4)) - 0.08 * (1 - smooth(0.0, 0.24, e)) - 0.03 * (1 - smooth(0.15, 0.6, e))) * taper - 0.06 * (1 - taper);
}
export const beltH = (x, z) => { const b = camber(z); return b + beltBulge(x, z, b); };

/** World height of the shell at (x, z) (mesh-exact on the belt; approximate elsewhere). */
export function shellH(x, z) {
  const k = Math.max(0.05, squeeze(x));
  const zc = ZC + (z - ZC) / k;       // back to canonical
  if (zc >= BELT.far && zc <= 2.85) return k > 0.98 ? beltH(x, z) : camber(zc);
  if (zc > 2.85) return zc > 3.6 ? -0.95 : -0.5 - 0.3 * smooth(2.85, 3.6, zc);
  const H = crestH(x);
  if (zc >= ZC) return domeY((BELT.far - zc) / (BELT.far - ZC), H) * Math.min(1, k * 1.4);
  return rearY(1 + (ZC - zc) / 16, H) * Math.min(1, k * 1.4);
}

export function shellMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 });
  const U = {
    kScEdge: { value: new THREE.Color(o.edge || '#2c2016') }, kScMid: { value: new THREE.Color(o.plate || '#6e5232') },
    kScCore: { value: new THREE.Color(o.core || '#8e6e3c') }, kScSeam: { value: new THREE.Color(o.seam || '#0e0d08') },
    kScMoss: { value: new THREE.Color(o.moss || '#4a6c28') }, kScBarn: { value: new THREE.Color(o.barnacle || '#c4c0ae') },
    kScWet: { value: new THREE.Color(o.wet || '#1a201c') },
    kScOpt: { value: new THREE.Vector4(SCUTE, LIP_Z, ZC, 0) },
  };
  patchStandard(m, {
    key: 'kcaShell3', uniforms: U,
    vertHead: 'attribute vec2 aSc; varying vec2 vSc;',
    vertMain: 'vSc = aSc;',
    fragHead: /* glsl */`
uniform vec3 kScEdge, kScMid, kScCore, kScSeam, kScMoss, kScBarn, kScWet; uniform vec4 kScOpt; varying vec2 vSc;
// warped hexagonal scute lattice: x = seam distance (cell units, 0.5 at the centre), yz = cell id
vec3 kScHex(vec2 q) {
  q += 0.09 * vec2(sin(1.7 * q.y + 0.8 * sin(1.1 * q.x)), sin(1.5 * q.x + 2.1 + 0.7 * sin(1.3 * q.y)));
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 a = mod(q, r) - r * 0.5, b = mod(q - r * 0.5, r) - r * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 p = abs(g);
  return vec3(0.5 - max(p.x, p.x * 0.5 + p.y * 0.8660254), q - g);
}
vec2 kVor2(vec2 p) {                 // x = F1, y = cell hash
  vec2 ip = floor(p), fp = fract(p); float f1 = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = vec2(float(i), float(j)), cp = ip + c;
    vec2 o = 0.5 + 0.36 * sin(vec2(sin(dot(cp, vec2(127.1, 311.7))) * 43758.5453, sin(dot(cp, vec2(269.5, 183.3))) * 43758.5453));
    float d = length(c + o - fp);
    if (d < f1) { f1 = d; id = fract(sin(dot(cp, vec2(12.9898, 78.233))) * 43758.5453); }
  }
  return vec2(f1, id);
}
float kScH; float kScMossAmt; float kScWetAmt; float kScPolish;
`,
    albedo: /* glsl */`
  float s = kScOpt.x;
  vec4 n1 = kN(vKW.xz * 0.045), n2 = kN(vKW.xz * 0.31 + 0.3), n3 = kN(vKW.xz * 1.7 + vKW.y * 0.3);
  // plates: hex scutes on the deck/dome; on the rolled lip + side wall: the marginal scutes (one per scallop)
  vec3 hx = kScHex(vSc / s);
  float e = hx.x * s;                                   // metres to the seam
  float idh = fract(sin(dot(floor(hx.yz * vec2(2.0, 1.1547005) + 0.5), vec2(12.9898, 78.233))) * 43758.5453);   // snap the cell centre first (float noise → per-pixel speckle)
  float lip = smoothstep(2.75, 3.05, vKW.z) * step(-4.0, vKW.z);
  lip = clamp(lip, 0.0, 1.0);
  float mu = fract(vKW.x / 4.3);
  float em = min(min(mu, 1.0 - mu) * 4.3, max(0.0, vKW.z - 2.86) * 3.0 + 0.0);   // marginal: seams at the scallop valleys + along the deck edge
  float idm = fract(sin(floor(vKW.x / 4.3) * 91.7) * 4375.5);
  float dome = step(vKW.z, -3.05) * step(-4.0 - 40.0, vKW.z);
  e /= mix(1.0, ${DOME_K.toFixed(3)}, dome);
  e = min(e, abs(vKW.z + 3.05) + step(0.6, vKW.y) * 9.0);         // costal/marginal seam along the back of the deck
  e = mix(e, em, step(0.5, lip)); idh = mix(idh, idm, step(0.5, lip));
  float seam = 1.0 - smoothstep(0.05, 0.19, e);                     // the deep groove
  float bevel = smoothstep(0.1, 0.8, e);                           // plate shoulder rolling into the groove
  float en = e / (0.5 * s / mix(1.0, ${DOME_K.toFixed(3)}, dome));             // 0 on the seam .. 1 at the plate centre
  float core = smoothstep(0.52, 0.84, en + (n2.g - 0.5) * 0.14);   // areola (the old first-year plate)
  // growth annuli: concentric raised ridges parallel to the plate edge, crowded near the rim, gone on the areola
  float rp = e / (0.26 + 0.14 * smoothstep(0.2, 1.6, e)) + idh * 3.0;
  float ringS = 0.5 + 0.5 * cos(rp * 6.2831853);
  float ringMask = smoothstep(0.1, 0.24, e) * (1.0 - core) * (1.0 - smoothstep(0.2, 0.45, fwidth(rp)));
  float ridge = smoothstep(0.55, 1.0, ringS) * ringMask;
  float furrow = smoothstep(0.4, 0.0, ringS) * ringMask;
  vec3 c = mix(kScEdge, kScMid, smoothstep(0.03, 0.4, en) * smoothstep(0.02, 0.3, e));
  c = mix(c, kScCore * (0.85 + 0.3 * n3.r), core * (0.45 + 0.3 * idh));
  c *= mix(0.84, 1.12, idh) * (0.9 + 0.2 * n1.r);
  c *= 1.0 + 0.2 * ridge - 0.32 * furrow;
  c *= 0.94 + 0.08 * n3.g;
  c = mix(c, c * vec3(1.12, 1.0, 0.78), smoothstep(0.25, 0.9, en) * 0.5);   // amber horn toward the plate crown
  // radiating streaks from the areola (horn grain)
  c *= 0.95 + 0.07 * sin(atan(vSc.x / s - hx.y, vSc.y / s - hx.z) * 23.0 + idh * 40.0) * (1.0 - core) * bevel;
  // deck: walked-smooth, polished + paler in the lane; dome: weathered, lichen
  float onBelt = smoothstep(-3.6, -2.6, vKW.z) * (1.0 - smoothstep(2.75, 3.05, vKW.z)) * step(vKW.y, 0.45);
  kScPolish = onBelt * bevel * (1.0 - furrow);
  // moss: packed in the seams (thicker on the dome), creeping a little over the plate rims; patches on the dome
  float mossSeam = 1.0 - smoothstep(0.06, 0.3 + 0.3 * n2.r, e);
  float moss = mossSeam * mix(0.95, 0.8, onBelt) * smoothstep(0.2, 0.5, n2.b + 0.25);
  moss = max(moss, smoothstep(0.66, 0.8, n1.g * 0.6 + n2.r * 0.5) * (1.0 - onBelt) * 0.8);
  moss *= 1.0 - lip * 0.7;
  kScMossAmt = moss;
  c = mix(c, kScSeam, seam * 0.9);
  c = mix(c, kScMoss * (0.7 + 0.6 * n3.r), moss);
  // barnacle crusts: on the wet lip + wall and creeping along the seams near the water
  vec2 bq = vec2(vKW.x, vKW.z + vKW.y * 1.3) * 7.0;
  vec2 bv = kVor2(bq);
  float barnZone = clamp(lip * smoothstep(-1.25, -0.9, vKW.y) + mossSeam * smoothstep(1.4, 2.6, vKW.z) * 0.8, 0.0, 1.0);
  barnZone *= smoothstep(0.64, 0.8, n2.g + 0.1 * lip);
  float barn = step(0.62, bv.y) * barnZone;
  float cone = smoothstep(0.46, 0.12, bv.x) * barn;
  float hole = smoothstep(0.14, 0.07, bv.x) * barn;
  c = mix(c, kScBarn * (0.75 + 0.35 * bv.y), cone * 0.9);
  c = mix(c, kScSeam * 2.0, hole * 0.7);
  // wet: the marginal lip + side wall; slime band at the waterline
  float wet = clamp(smoothstep(3.0, 3.55, vKW.z) * step(-3.0, vKW.z) + smoothstep(-0.7, -1.0, vKW.y), 0.0, 1.0);
  kScWetAmt = wet * (1.0 - cone);
  c = mix(c, c * 0.5 + kScWet * 0.25, wet * 0.75 * (1.0 - cone));
  float band = smoothstep(-0.85, -1.05, vKW.y) * smoothstep(-1.75, -1.2, vKW.y);
  c = mix(c, vec3(0.05, 0.075, 0.045) + n3.r * 0.03, band * 0.75 * (1.0 - cone));
  diffuseColor.rgb = c;
  kScH = bevel * 0.06 + core * 0.02 - seam * 0.06 + ridge * 0.01 - furrow * 0.008 + moss * 0.012 + cone * 0.045 - hole * 0.04;
`,
    rough: /* glsl */`
  // keratin: horn plates carry a waxy sheen that varies plate to plate (fresh wet patches, dull dry scurf)
  float kSheen = smoothstep(0.35, 0.75, kN(vKW.xz * 0.11 + 0.7).g);
  roughnessFactor = mix(mix(0.64, 0.4, kSheen), 0.93, kScMossAmt);
  roughnessFactor = mix(roughnessFactor, 0.3, kScPolish * 0.55);
  roughnessFactor = mix(roughnessFactor, 0.26, kScWetAmt);
`,
    bump: /* glsl */`
  normal = kBump(-vViewPosition, normal, kScH, 1.0, faceDirection);
`,
  });
  return m;
}

/** Build the carapace mesh. Returns { mesh, heightAt }. */
export function buildShell(ctx, o = {}) {
  const x0 = o.x0 ?? -40, x1 = o.x1 ?? 82, dx = o.dx ?? 0.3;
  const nx = Math.ceil((x1 - x0) / dx);
  const np = PROFILE.length;
  const pos = new Float32Array((nx + 1) * np * 3);
  const sc = new Float32Array((nx + 1) * np * 2);
  let k3 = 0, k2 = 0;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (i / nx) * (x1 - x0);
    const k = Math.max(0.004, squeeze(x));
    const H = crestH(x), kh = Math.min(1, k * 1.4);
    for (let j = 0; j < np; j++) {
      const [zc, t, kind] = PROFILE[j];
      let z = ZC + (zc - ZC) * k, y = 0;
      if (kind === 'w' || kind === 'l') { z = ZC + (zc - ZC + scallop(x)) * k; y = t; }
      else if (kind === 'b') y = camber(zc);
      else if (kind === 'd') y = domeY(t, H) * kh;
      else if (kind === 'r') y = rearY(t, H) * kh;
      // scute lattice coords (pre-bulge, so seams sit in the grooves); the dome's vertebral/costal plates are ~1.6x bigger
      const big = kind === 'd' || kind === 'r';
      sc[k2++] = big ? x * DOME_K : x; sc[k2++] = big ? (z + y * 0.6) * DOME_K + 7.3 : z + y * 0.6;
      if (kind === 'b' && k > 0.98) y += beltBulge(x, z, y);
      if (kind === 'd' || kind === 'r') {
        // scute bulges on the dome (not on the fight shelf)
        const e = domeEdge(x, z, y);
        y += (0.45 * smooth(0.0, 1.3, e) + 0.55 * smooth(1.0, 4.0, e) - 0.4 * (1 - smooth(0.0, 0.35, e))) * smooth(0.02, 0.2, t) + (fbm2(x * 0.15, z * 0.15, 5, 2) - 0.5) * 0.15 * smooth(0.1, 0.5, t);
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
  g.setAttribute('aSc', new THREE.BufferAttribute(sc, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // orient faces up (flip if the winding came out downward)
  const n = g.getAttribute('normal');
  let up = 0; for (let i = 0; i < n.count; i += 37) up += n.getY(i);
  if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  const mesh = new THREE.Mesh(g, shellMaterial(o.material));
  mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'shell';
  ctx.group.add(mesh);
  return mesh;
}
