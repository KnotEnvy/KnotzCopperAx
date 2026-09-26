// Stage 2 — the carapace of Old Shellfather (r4: the fight belt runs along the CREST). One lofted mesh per canonical
// cross-section: near side = the marginal rim curling down into the lake just in front of the lane; the belt = the
// vertebral row along the crest (a gentle crown); far side = the costal plates dropping away steeply to the water
// ~3.5 m behind the lane, so open water shows beyond the shell on both sides of every frame. Front/back the shell
// rounds down into the lake (the curved shell horizon on the first and last screens).
// Plates: FEW, HUGE scutes laid out in (x, w) where w is the unrolled across-shell coordinate (w = z on the belt, arc
// length beyond it): vertebrals 7 m long on the belt, costals behind (offset half a plate), marginals 3.5 m at the rim.
// Each plate is a real geometric dome with a deep seam; the material paints bold concentric growth-ring bands
// (umber / olive / ochre / tan) parallel to the plate edge, a pale areola, wet keratin sheen, moss + barnacles only in
// the seams and at the waterline. Heights are analytic so groundAt() matches the mesh on the belt.
import * as THREE from 'three';
import { patchStandard } from '../../../render/shaderlib.js';
import { smooth } from '../stage1/geo.js';

export const WATER_Y = -1.0;    // mean lake level
export const CZ = -0.3;         // crest line (world z)
export const BELT = { near: 2.8, far: -3.1 };
// waterline footprint used by the water shader (centre z, near waterline z)
export const ZC = -1.2;
export const LIP_Z = 3.55;
export const FRONT = { x0: 76, len: 16 };    // shell rounds down into the lake over [76, 92]
export const BACK = { x0: -5, len: 15 };     // and over [-5, -20]

// ---------------------------------------------------------------------------------------------- plate lattice
export const PV = 7.0, OV = 4.0, PM = 3.5;
const fract = (a) => a - Math.floor(a);
const tri = (t, P) => Math.abs(fract(t / P) - 0.5) * 2;               // 1 on a column seam, 0 mid-plate
const bend = (w) => 0.6 * Math.sin(w * 0.45 + 0.5);
// soft min (rounded plate corners → rounded growth rings)
const smin3 = (a, b, c, k) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k) + Math.exp(-c / k));
export const SK = 0.55;
const seamD = (x, w, off, P) => Math.abs(fract((x - off - bend(w)) / P + 0.5) - 0.5) * P;
const cellI = (x, w, off, P) => Math.floor((x - off - bend(w)) / P);
export const bVC = (x) => -3.0 - 1.1 * (1 - tri(x - OV, PV));        // vertebral / costal seam (hex points outward)
export const bVM = (x) => 2.75 + 0.3 * (1 - tri(x - OV, PV));                                         // vertebral / marginal seam
const EMAX = [2.9, 3.4, 1.15];
/** Plate at (x, w): { e: metres to the seam, row: 0 vertebral | 1 costal | 2 marginal, id, emax }. */
export function plate(x, w) {
  const vc = bVC(x), vm = bVM(x);
  if (w > vm) return { e: Math.max(0, smin3(w - vm, seamD(x, w, OV + PM / 2, PM), 9, SK * 0.6)), row: 2, id: cellI(x, w, OV + PM / 2, PM), emax: EMAX[2] };
  if (w > vc) return { e: Math.max(0, smin3(vm - w, w - vc, seamD(x, w, OV, PV), SK)), row: 0, id: cellI(x, w, OV, PV), emax: EMAX[0] };
  return { e: Math.max(0, smin3(vc - w, seamD(x, w, OV + PV / 2, PV), 9, SK)), row: 1, id: cellI(x, w, OV + PV / 2, PV), emax: EMAX[1] };
}
const BULGE = [[0.5, 0.16], [0.9, 0.24], [0.22, 0.1]];              // [dome height, seam groove] per row
/** Plate relief (metres, along the surface normal): a dome per plate, a deep groove in the seam. */
export function bulge(x, w) {
  const p = plate(x, w);
  const [A, G] = BULGE[p.row];
  const u = Math.min(1, p.e / p.emax);
  return A * (1 - Math.pow(1 - u, 2.2)) - G * (1 - smooth(0.0, 0.32, p.e));
}

// ---------------------------------------------------------------------------------------------- cross-section
/** Belt crown (canonical z → y): highest just behind the lane centre, rolling toward both edges. */
export const camber = (z) => 0.12 - 0.035 * (z - CZ) * (z - CZ) - 0.2 * smooth(1.2, 2.8, z);
const farY = (d) => camber(BELT.far) - 0.05 * d - 0.14 * d * d;        // d = metres past the far belt edge
function profile() {
  const P = [];
  // near: the marginal rim curling down under the lake (listed bottom → top)
  const nearPts = [[3.5, -3.4], [3.72, -2.3], [3.8, -1.6], [3.76, -1.15], [3.62, -0.86], [3.42, -0.66], [3.18, -0.54], [2.98, -0.47]];
  for (const [z, y] of nearPts) P.push({ z, y, kind: 'm' });
  for (let z = 2.8; z > BELT.far - 0.01; z -= 0.2) P.push({ z, y: camber(z), kind: 'b' });
  for (let d = 0.3; d <= 8.01; d += d < 3 ? 0.3 : 0.5) P.push({ z: BELT.far - d, y: farY(d), kind: 'c' });
  // unrolled coordinate w: z on the belt, arc length beyond the belt edges
  const iN = P.findIndex((p) => p.kind === 'b');
  const iF = P.length - 1 - [...P].reverse().findIndex((p) => p.kind === 'b');
  for (let i = iN; i <= iF; i++) P[i].w = P[i].z;
  for (let i = iN - 1; i >= 0; i--) P[i].w = P[i + 1].w + Math.hypot(P[i].z - P[i + 1].z, P[i].y - P[i + 1].y);
  for (let i = iF + 1; i < P.length; i++) P[i].w = P[i - 1].w - Math.hypot(P[i].z - P[i - 1].z, P[i].y - P[i - 1].y);
  // outward normals of the section (for the plate relief)
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let tz = b.z - a.z, ty = b.y - a.y; const L = Math.hypot(tz, ty) || 1; tz /= L; ty /= L;
    // traversal runs near → far (z decreasing on top), so the outward normal is (-ty, tz) rotated to point up
    let nz = ty, ny = -tz; if (ny < 0 && P[i].kind === 'b') { nz = -nz; ny = -ny; }
    P[i].nz = nz; P[i].ny = ny;
  }
  return P;
}
const PROFILE = profile();
const FAR_TABLE = PROFILE.filter((p) => p.kind === 'c' || p.kind === 'b').sort((a, b) => a.z - b.z);

/** End rounding: u ∈ [0,1] past FRONT/BACK.x0 → { k: across-shell squeeze, drop: metres }. */
export function ends(x) {
  let u = 0;
  if (x > FRONT.x0) u = Math.min(1, (x - FRONT.x0) / FRONT.len);
  else if (x < BACK.x0) u = Math.min(1, (BACK.x0 - x) / BACK.len);
  return { u, k: Math.sqrt(Math.max(0.02, 1 - u * u * 0.85)), drop: 7.5 * u * u };
}
export function squeeze(x) { return ends(x).k; }
/** Near-side waterline z at x (scalloped marginals). */
export const rimZ = (x) => { const { k } = ends(x); const f = fract((x - OV - PM / 2) / PM); return CZ + (3.72 + 0.1 * Math.sin(f * Math.PI) - CZ) * k; };

/** Crest height (the belt crown) at x. */
export const crestH = (x) => camber(CZ) - ends(x).drop;

/** World height of the shell at (x, z) (mesh-exact on the belt, close elsewhere). */
export function shellH(x, z) {
  const { k, drop } = ends(x);
  const zc = CZ + (z - CZ) / k;
  if (zc > BELT.near) {                        // near rim
    if (zc > 3.7) return WATER_Y - 0.4;
    const t = smooth(BELT.near, 3.7, zc);
    return camber(BELT.near) + (WATER_Y - 0.1 - camber(BELT.near)) * t * t - drop;
  }
  if (zc >= BELT.far) return camber(zc) + bulge(x, zc) - drop;
  // far slope: y from the table, relief along the (mostly upward) normal
  const d = BELT.far - zc;
  let w = BELT.far;
  for (let i = FAR_TABLE.length - 1; i > 0; i--) { const a = FAR_TABLE[i - 1], b = FAR_TABLE[i]; if (zc >= a.z && zc <= b.z) { const t = (zc - a.z) / (b.z - a.z); w = a.w + (b.w - a.w) * t; break; } }
  if (zc < FAR_TABLE[0].z) w = FAR_TABLE[0].w - (FAR_TABLE[0].z - zc);
  return farY(d) + bulge(x, w) * 0.6 - drop;
}
/** Seam distance (metres) at (x, z) — for tufts / props in the seams. */
export function scuteEdge(x, z) { return plate(x, z < BELT.far ? BELT.far - (BELT.far - z) * 1.25 : z).e; }

// ---------------------------------------------------------------------------------------------- material
const GLSL_PLATE = /* glsl */`
float kFr(float a) { return a - floor(a); }
float kTriW(float t, float P) { return abs(kFr(t / P) - 0.5) * 2.0; }
float kBend(float w) { return 0.6 * sin(w * 0.45 + 0.5); }
float kSmin3(float a, float b, float c, float k) { return max(0.0, -k * log(exp(-a / k) + exp(-b / k) + exp(-c / k))); }
float kSeamD(float x, float w, float off, float P) { return abs(kFr((x - off - kBend(w)) / P + 0.5) - 0.5) * P; }
float kCellI(float x, float w, float off, float P) { return floor((x - off - kBend(w)) / P); }
// x = seam distance (m), y = row (0 vertebral, 1 costal, 2 marginal), z = cell id, w = plate half-size
vec4 kPlate(vec2 p) {
  float x = p.x, w = p.y;
  float tv = 1.0 - kTriW(x - ${OV.toFixed(2)}, ${PV.toFixed(2)}); float vc = -3.0 - 1.1 * tv, vm = 2.75 + 0.3 * tv;
  if (w > vm) return vec4(kSmin3(w - vm, kSeamD(x, w, ${(OV + PM / 2).toFixed(3)}, ${PM.toFixed(2)}), 9.0, ${(0.55 * 0.6).toFixed(3)}), 2.0, kCellI(x, w, ${(OV + PM / 2).toFixed(3)}, ${PM.toFixed(2)}), ${EMAX[2].toFixed(2)});
  if (w > vc) return vec4(kSmin3(vm - w, w - vc, kSeamD(x, w, ${OV.toFixed(2)}, ${PV.toFixed(2)}), 0.55), 0.0, kCellI(x, w, ${OV.toFixed(2)}, ${PV.toFixed(2)}), ${EMAX[0].toFixed(2)});
  return vec4(kSmin3(vc - w, kSeamD(x, w, ${(OV + PV / 2).toFixed(2)}, ${PV.toFixed(2)}), 9.0, 0.55), 1.0, kCellI(x, w, ${(OV + PV / 2).toFixed(2)}, ${PV.toFixed(2)}) + 50.0, ${EMAX[1].toFixed(2)});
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
`;

export function shellMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, envMapIntensity: o.env ?? 0.9 });
  const U = {
    kScUmber: { value: new THREE.Color(o.edge || '#2a1a0c') },     // plate rim band
    kScOlive: { value: new THREE.Color(o.olive || '#5f5a26') },
    kScOchre: { value: new THREE.Color(o.plate || '#a8702a') },
    kScTan: { value: new THREE.Color(o.tan || '#c89a58') },
    kScCore: { value: new THREE.Color(o.core || '#d8b070') },       // areola
    kScSeam: { value: new THREE.Color(o.seam || '#0a0806') },
    kScMoss: { value: new THREE.Color(o.moss || '#4c7a2a') },
    kScBarn: { value: new THREE.Color(o.barnacle || '#c8c4b2') },
    kScWet: { value: new THREE.Color(o.wet || '#16201a') },
    kScOpt: { value: new THREE.Vector4(WATER_Y, o.small ? 1 : 0, 0, 0) },
  };
  patchStandard(m, {
    key: 'kcaShell4', uniforms: U,
    vertHead: 'attribute vec2 aSc; varying vec2 vSc;',
    vertMain: 'vSc = aSc;',
    fragHead: /* glsl */`
uniform vec3 kScUmber, kScOlive, kScOchre, kScTan, kScCore, kScSeam, kScMoss, kScBarn, kScWet; uniform vec4 kScOpt; varying vec2 vSc;
${GLSL_PLATE}
float kScH; float kScMossAmt; float kScWetAmt; float kScGloss;
`,
    albedo: /* glsl */`
  vec4 n1 = kN(vKW.xz * 0.05), n2 = kN(vSc * 0.23 + 0.3), n3 = kN(vSc * 1.3 + vKW.y * 0.2);
  vec4 pl = kPlate(vSc);
  float e = pl.x, row = pl.y, emax = pl.w;
  float idh = fract(sin(pl.z * 12.9898 + row * 78.233) * 43758.5453);
  float en = clamp(e / emax, 0.0, 1.0);                         // 0 seam .. 1 plate crown
  float seam = 1.0 - smoothstep(0.04, 0.2, e);
  // growth annuli: the plate colour steps in concentric bands from a dark umber rim through olive / ochre / tan to a
  // pale areola (stepped, soft-edged), with many thin dark growth lines crowded toward the rim
  float wob = (n2.r - 0.5) * 0.16 + (n3.g - 0.5) * 0.04;
  float g = clamp((e + wob) / (emax * 0.82), 0.0, 1.0);
  float gs = floor(g * 5.0) / 5.0;
  gs = mix(gs, g, 0.25) + smoothstep(0.82, 1.0, fract(g * 5.0)) * 0.2 * (1.0 - g);
  vec3 c = kScUmber;
  c = mix(c, kScOlive, smoothstep(0.05, 0.2, gs));
  c = mix(c, kScOchre, smoothstep(0.3, 0.45, gs));
  c = mix(c, kScTan, smoothstep(0.55, 0.7, gs));
  float core = smoothstep(0.76, 0.9, g + (n2.g - 0.5) * 0.08);
  c = mix(c, kScCore * (0.92 + 0.16 * n3.r), core);
  float rw = row > 1.5 ? 0.13 : 0.2;
  float r = (e + wob) / (rw * (0.6 + 1.6 * g));
  float fr = fract(r);
  float groove = (1.0 - smoothstep(0.0, 0.16, fr)) * (1.0 - core) * smoothstep(0.06, 0.2, e);
  c *= 1.0 - 0.45 * groove;
  // baked dome shading: plate shoulders darker, crowns lighter (reads the dome at distance)
  c *= 0.7 + 0.42 * sqrt(g);
  float idh2 = idh;
  // horn grain: fine streaks radiating from the areola, plate-to-plate tone variation
  c *= 0.93 + 0.1 * n3.b;
  c *= mix(0.88, 1.1, idh);
  // the fight lane: walked smooth (grain + dirt polished off)
  float onBelt = step(-3.3, vSc.y) * step(vSc.y, 2.7) * step(0.5, 1.0 - kScOpt.y);
  // moss ONLY packed in the seams (and a fringe creeping over the plate rims on the far slope / near the water)
  float mossE = 0.1 + 0.28 * n2.b + 0.25 * (1.0 - onBelt);
  float moss = (1.0 - smoothstep(0.03, mossE, e)) * smoothstep(0.25, 0.55, n1.g + 0.35) * mix(1.0, 0.75, onBelt);
  kScMossAmt = moss;
  c = mix(c, kScSeam, seam * 0.92);
  c = mix(c, kScMoss * (0.65 + 0.7 * n3.r), moss);
  // barnacle crusts at the waterline (marginals + the lower costal slope), wet dark band just above the water
  float wy = vKW.y - kScOpt.x;
  vec2 bv = kVor2(vec2(vSc.x, vSc.y) * 6.5);
  float barnZone = (1.0 - smoothstep(0.35, 1.3, wy)) * step(-0.4, wy) * smoothstep(0.55, 0.72, n2.g + 0.25 * (1.0 - en));
  float barn = step(0.8, bv.y) * barnZone * smoothstep(0.62, 0.75, n1.b);
  float cone = smoothstep(0.46, 0.12, bv.x) * barn;
  float hole = smoothstep(0.14, 0.07, bv.x) * barn;
  c = mix(c, kScBarn * (0.75 + 0.35 * bv.y), cone * 0.9);
  c = mix(c, kScSeam * 2.0, hole * 0.7);
  float wet = 1.0 - smoothstep(0.05, 0.9, wy);
  kScWetAmt = wet * (1.0 - cone);
  c = mix(c, c * 0.55 + kScWet * 0.2, wet * 0.7 * (1.0 - cone));
  diffuseColor.rgb = c;
  kScGloss = (1.0 - moss) * (1.0 - seam) * (0.55 + 0.45 * core);
  kScH = -seam * 0.05 - groove * 0.016 + moss * 0.012 + cone * 0.04 - hole * 0.035 + (n3.r - 0.5) * 0.006;
`,
    rough: /* glsl */`
  // keratin: a waxy wet sheen on the plates (glossier on the areola), dull moss, glassy at the waterline
  roughnessFactor = mix(0.9, mix(0.46, 0.3, kScGloss), 1.0 - kScMossAmt * 0.9);
  roughnessFactor = mix(roughnessFactor, 0.2, kScWetAmt);
`,
    bump: /* glsl */`
  normal = kBump(-vViewPosition, normal, kScH, 1.0, faceDirection);
`,
  });
  return m;
}

/** Build the carapace mesh. */
export function buildShell(ctx, o = {}) {
  const x0 = o.x0 ?? (BACK.x0 - BACK.len - 1), x1 = o.x1 ?? (FRONT.x0 + FRONT.len + 1), dx = o.dx ?? 0.25;
  const nx = Math.ceil((x1 - x0) / dx);
  const np = PROFILE.length;
  const pos = new Float32Array((nx + 1) * np * 3);
  const sc = new Float32Array((nx + 1) * np * 2);
  let k3 = 0, k2 = 0;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (i / nx) * (x1 - x0);
    const { k, drop } = ends(x);
    for (let j = 0; j < np; j++) {
      const p = PROFILE[j];
      const b = bulge(x, p.w) * (p.kind === 'c' ? 1 : p.kind === 'm' ? 0.9 : 1);
      let z = p.z + p.nz * b, y = p.y + p.ny * b;
      if (p.kind === 'm') { const f = fract((x - OV - PM / 2) / PM); z += 0.1 * Math.sin(f * Math.PI) * smooth(-0.5, -1.5, y); }   // scalloped marginal edge
      z = CZ + (z - CZ) * k; y -= drop;
      sc[k2++] = x; sc[k2++] = p.w;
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
