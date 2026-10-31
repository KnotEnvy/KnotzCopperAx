// HD r34 (HIGH detail only): builder C's lane mesh (env_stage1_hdx_lane, world-placed: origin = world origin) on top of
// the Low terrain sheet. The lane's relief goes 8 cm below terrainH on the belt (20 cm off it), so the Low sheet would
// poke through its troughs: on High every Low terrain vertex inside the lane footprint is lowered (this build's own
// geometry; the Low terrain module is not touched): 8 cm at the edge (the lane's outer 0.5 m is feathered to terrainH
// exactly, so a sunk sheet loses the coplanar strip without any depth bias) to 0.45 m from 1 m inward. No polygon
// offset: with the depth prepass it printed thin straight dashes on the rut crowns (C's pass-2 review).
// The Low ground shader adds warm bounce pools from the burning huts (firelight.js). The lane material gets the same
// pools from a stage-local heat bake (same sources and falloff, no contact/ash channels: C's maps carry AO and ash).
//
// D2 (release owner) additions, all in this High-only material / module:
// - VALUE PLAN: C's verge soil is ~0.55-0.65 × the Low verge albedo (the Low verge carried a pale ash carpet), which
//   turned the lower frame into one dark band. The near verge, the frame-bottom band and the back verge get a soil gain
//   per screen that RESTORES the Low verge mean (solved offline on the two albedo maps, target 0.97 × Low, never above;
//   progress/tmp/hd-s1-release/vergegain.mjs). Pale ash texels keep their value (knee), the belt soil stays as C tuned it.
// - CLAY CRUST: a stage-local tiling detail (procedural, periodic) adds crack/plate normals, a little crack darkening
//   and roughness variation on the DRY clay only (masked by C's own roughness: damp troughs and pools stay smooth; pale
//   ash stays soft), strongest close to the camera. No albedo lift.
// - GROUND HEIGHT: `ground(x, z)` samples the lane surface (rasterised from the mesh once) so High dressing sits on the
//   real rut lips / troughs instead of terrainH (0 on the belt).
import * as THREE from 'three';
import { fbm2, smooth } from './geo.js';
import { terrainH } from './terrain.js';
import { LOOK } from './hdLook.js';

const SINK = 0.45; // m: below the lane's deepest authored relief (≤ 20 cm off the belt)

// Soil gains per screen [s0, s1, s2] (x = 4.1 / 23.6 / 43.1, interpolated in x): near verge z 2.6-4.3, the frame-bottom
// band beyond z 4.3, back verge z -4.6..-2.7. Near: the gain that gives exactly the Low near-verge albedo mean (ash
// knee below; vergegain.mjs, never above Low); back: 0.97 × the Low mean. Bottom band: Low keeps a DARKER framing band
// at the frame bottom (its pigment there is 0.6 × its verge); the solved gains (1.36-1.46) put the rendered bottom
// 16-34 % above Low, so it keeps only what brings it to Low's luma (measured, D2 notes).
export const VALUE = {
  near: [2.36, 2.23, 1.96], bottom: [1.15, 1.0, 1.05], back: [1.89, 1.73, 2.03],
  knee: [0.07, 0.14],      // linear albedo luminance: texels above keep their value (C's pale ash)
  mix: [1, 1],             // share of the restore applied: [near + bottom, back]
  crust: [1.0, 5, 24, 0.5], // strength, full-strength distance, fade distance (m), strength left beyond the fade
  // F3 part B (F1 lane, build 3): its ash pigment is 0.66 × board-1's (median linear .120 vs .183, p99 .171 vs .229) and
  // covers 3 % instead of 6.7 % of the visible lane, so the lower frame read as one flat brown field. Ash texels (pigment
  // above the ash knee) get a gain, capped at board-1's ash p99 — restored, never above (orchestrator, part B go). Only
  // for F1's lane geometry (LANE_F1) in the F3 look; any other lane file: gain 1. [gain, knee0, knee1, cap]
  ash: [1.0, 0.08, 0.11, 0.229], ashF1: [1.45, 0.08, 0.11, 0.229],
  // back-verge gain step (wK, z -3.35 → -2.55): under the burnt-grass verge it printed one straight same-height tonal edge
  // on s2 (F1); the F3 look moves the step ±0.45 m along x and widens it. [amount, 0 = board-1 straight step]
  backFeather: 0.45,
  heat: [0.90, 0.78, 0.28, 0.90], // hut fire bounce: gain (belt + forecourts), belt share, reflectance floor, gain on the near
                                  // verge / frame bottom (z > 4.2) — board-1 release; F3 look: LOOK.laneHeat
};

// verge = the smouldering-rafter pools: board-1 bakes them at z 6.0 (rz 3.1: mostly the frame-bottom band, like Low's
// firelight.js); the F3 look puts them where hdPlace lays those rafters (z 3.95-4.75, the near verge) with a tighter spread.
export const VERGE_POOLS = { live: { z: 6.0, rx: 2.7, rz: 3.1, k: 0.52, mask: [2.6, 4.0] }, f3: { z: 4.4, rx: 2.5, rz: 1.5, k: 0.62, mask: [2.4, 3.2] } };
function heatTexture(huts, verge = VERGE_POOLS.live) {
  const w = 512, h = 128, data = new Uint8Array(w * h * 4);
  const sources = huts.map((o) => [o.x, o.z + 4, 4.8, 9.5, o.burning]);
  for (const x of [-12, -2.5, 12.5, 25, 39, 53, 69, 84]) sources.push([x, verge.z, verge.rx, verge.rz, verge.k, true]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = -40 + ((i + 0.5) / w) * 150, z = -28 + ((j + 0.5) / h) * 46;
    const broad = fbm2(x * 0.34, z * 0.4, 81, 3);
    let heat = 0;
    for (const [sx, sz, rx, rz, strength, vergeOnly] of sources) {
      const d = ((x - sx) / rx) ** 2 + ((z - sz) / rz) ** 2;
      heat += Math.exp(-d * 1.2) * strength * (vergeOnly ? smooth(verge.mask[0], verge.mask[1], z) : 1);
    }
    const edge = Math.min(1, Math.max(0, (z + 28) / 6), Math.max(0, (18 - z) / 5));
    const k = (j * w + i) * 4;
    data[k] = Math.min(255, Math.round(heat * (0.79 + broad * 0.22) * edge * 255));
    data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, w, h);
  tex.name = 'stage1-hd-lane-heat'; tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

// ---- clay crust: periodic value noise (tiles seamlessly) → R,G = height slopes (0.5 = flat), B = height, A = crack.
// Cracks are level-set lines of a warped noise, cut by a second noise so they branch and END (no closed cells, no hex
// pattern: the Low mud's cobble-cell read was a marked-down gap).
function hash(i, j, s) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function pnoise(x, y, P, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (a) => ((a % P) + P) % P;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function pfbm(x, y, P, s, oct) { let t = 0, amp = 0.5, n = 0, f = 1; for (let i = 0; i < oct; i++) { t += amp * pnoise(x * f, y * f, P * f, s + i * 31); n += amp; amp *= 0.5; f *= 2; } return t / n; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// linear-interpolated periodic value noise: its level sets kink at the lattice lines (angular crack runs, not worms)
function plnoise(x, y, P, s) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, m = (q) => ((q % P) + P) % P;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function crustTexture(S = 512) {
  const n1 = new Float32Array(S * S), n2 = new Float32Array(S * S), m1 = new Float32Array(S * S), m2 = new Float32Array(S * S), base = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S, v = j / S, k = j * S + i;
    const wx = pfbm(u * 4, v * 4, 4, 11, 2) - 0.5, wy = pfbm(u * 4, v * 4, 4, 23, 2) - 0.5;
    n1[k] = 0.72 * plnoise(u * 6 + wx * 0.7, v * 6 + wy * 0.7, 6, 41) + 0.28 * pnoise(u * 13 + wx, v * 13 + wy, 13, 43);
    n2[k] = 0.7 * plnoise(u * 15 + wy * 0.6, v * 15 + wx * 0.6, 15, 57) + 0.3 * pnoise(u * 31, v * 31, 31, 59);
    m1[k] = sstep(0.28, 0.46, pfbm(u * 3, v * 3, 3, 83, 2));
    m2[k] = sstep(0.44, 0.60, pfbm(u * 5, v * 5, 5, 71, 2));
    base[k] = 0.5 + (pfbm(u * 9, v * 9, 9, 97, 3) - 0.5) * 0.5 + (pnoise(u * 128, v * 128, 128, 131) * 0.6 + pnoise(u * 256, v * 256, 256, 137) * 0.4 - 0.5) * 0.2;
  }
  const w = (A, i, j) => A[((j + S) % S) * S + ((i + S) % S)];
  // distance to the 0.5 level set in texels (|n - .5| / |grad n|): uniform thin lines, no blots where the noise is flat
  const line = (A, i, j) => { const g = Math.hypot(w(A, i + 1, j) - w(A, i - 1, j), w(A, i, j + 1) - w(A, i, j - 1)) * 0.5; return Math.abs(w(A, i, j) - 0.5) / Math.max(g, 1e-4); };
  const H = new Float32Array(S * S), C = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, d1 = line(n1, i, j), d2 = line(n2, i, j);
    const c1 = (1 - sstep(0.45, 1.5, d1)) * m1[k], c2 = (1 - sstep(0.35, 1.1, d2)) * m2[k] * 0.75;
    const shoulder = Math.exp(-d1 / 5) * m1[k] * 0.12 + Math.exp(-d2 / 4) * m2[k] * 0.06; // plates dip into the cracks
    C[k] = Math.max(c1, c2); H[k] = base[k] - shoulder - C[k] * 0.55;
  }
  const data = new Uint8Array(S * S * 4), at = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
  const K = 2.2; // slope gain (≈ 6 mm crust relief over 2.7 mm texels at the 1.37 m tile)
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, sx = (at(i + 1, j) - at(i - 1, j)) * K, sz = (at(i, j + 1) - at(i, j - 1)) * K;
    data[k * 4] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + sx * 0.5)));
    data[k * 4 + 1] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + sz * 0.5)));
    data[k * 4 + 2] = Math.round(255 * Math.min(1, Math.max(0, H[k])));
    data[k * 4 + 3] = Math.round(255 * C[k]);
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.name = 'stage1-hd-lane-crust'; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

function laneMaterial(src, heat, crust, U) {
  const mat = src.clone();
  mat.name = (src.name || 'lane') + '|s1HdLane';
  mat.userData.prepassSafe = true;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.s1HdHeat = { value: heat };
    shader.uniforms.s1HdCrust = { value: crust };
    Object.assign(shader.uniforms, U);
    shader.vertexShader = 'varying vec3 vS1HdW;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvS1HdW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = `uniform sampler2D s1HdHeat; uniform sampler2D s1HdCrust; varying vec3 vS1HdW;
uniform vec3 s1HdGainN; uniform vec3 s1HdGainB; uniform vec3 s1HdGainK; uniform vec4 s1HdVal; uniform vec4 s1HdCrustK; uniform vec4 s1HdHeatK; uniform vec4 s1HdAsh; uniform float s1HdBackF;
float s1HdX(vec3 g, float x) { float t = clamp((x - 4.1) / 19.5, 0.0, 2.0); return t < 1.0 ? mix(g.x, g.y, t) : mix(g.y, g.z, t - 1.0); }
vec2 s1HdSlope; float s1HdCrustW;
` + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        // D2 value plan: restore the Low verge albedo mean on the verges (per screen), pale ash keeps its value.
        float z = vS1HdW.z, L = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        float wB = smoothstep(4.0, 4.6, z), wN = smoothstep(2.6, 3.1, z) * (1.0 - wB);
        // F3: the back-verge step wanders ±s1HdBackF m along x and is wider (0 = the board-1 straight step)
        float bw = s1HdBackF * (0.6 * sin(vS1HdW.x * 0.83 + 1.3) + 0.4 * sin(vS1HdW.x * 2.17 + 4.1));
        float wK = (1.0 - smoothstep(-3.35 + bw - s1HdBackF * 0.5, -2.55 + bw + s1HdBackF * 0.5, z)) * smoothstep(-6.2, -4.8, z);
        float g = 1.0 + (s1HdX(s1HdGainN, vS1HdW.x) - 1.0) * wN * s1HdVal.x + (s1HdX(s1HdGainB, vS1HdW.x) - 1.0) * wB * s1HdVal.x
                + (s1HdX(s1HdGainK, vS1HdW.x) - 1.0) * wK * s1HdVal.y;
        g = mix(g, 1.0, smoothstep(s1HdVal.z, s1HdVal.w, L));
        diffuseColor.rgb *= max(1.0, g);
        // F3: F1-lane ash restored toward board-1's pigment (capped at its p99, never above; gain 1 = off)
        float aw = smoothstep(s1HdAsh.y, s1HdAsh.z, L);
        if (s1HdAsh.x > 1.0 && aw > 0.0) {
          float La = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
          float ga = min(mix(1.0, s1HdAsh.x, aw), max(1.0, s1HdAsh.w / max(La, 1e-4)));
          diffuseColor.rgb *= ga;
        }
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        // D2 clay crust (two rotated scales of one periodic tile), dry clay only, strongest near the camera.
        vec4 c1 = texture2D(s1HdCrust, vS1HdW.xz / 1.37);
        vec2 q = mat2(.8, .6, -.6, .8) * vS1HdW.xz / 0.61;
        vec4 c2 = texture2D(s1HdCrust, q + .37);
        vec2 s2 = c2.rg * 2.0 - 1.0;
        s1HdSlope = (c1.rg * 2.0 - 1.0) + mat2(.8, -.6, .6, .8) * s2 * .55;
        float L = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        float dry = smoothstep(.80, .92, roughnessFactor) * (1.0 - smoothstep(.10, .17, L));
        float near = mix(1.0, s1HdCrustK.w, smoothstep(s1HdCrustK.y, s1HdCrustK.z, length(vViewPosition)));
        s1HdCrustW = dry * near * s1HdCrustK.x;
        float crack = max(c1.a, c2.a * .7);
        roughnessFactor = clamp(roughnessFactor + ((c1.b - .5) * .10 - crack * .07) * s1HdCrustW, .5, 1.0);
        diffuseColor.rgb *= 1.0 - crack * .22 * s1HdCrustW; // crack shade only (never a lift)
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + mat3(viewMatrix) * vec3(-s1HdSlope.x, 0.0, -s1HdSlope.y) * s1HdCrustW);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        // Same warm bounce as the Low ground (firelight.js): hut pools across the road, belt kept in its value range.
        float heat = texture2D(s1HdHeat, (vS1HdW.xz + vec2(40.0, 28.0)) / vec2(150.0, 46.0)).r;
        float nearGround = 1.0 - smoothstep(8.0, 20.0, -vS1HdW.z);
        float beltBalance = mix(s1HdHeatK.y, 1.0, smoothstep(2.2, 3.6, abs(vS1HdW.z)));
        // Low scales the bounce by the lane pigment (lum × 3.2, ≈ .25-.4 on its mud). C's clay is darker (mean linear
        // .046) by design (no pale ash carpet); a floor keeps the same hut light on it instead of losing the pools.
        // F3: gain / belt share / floor are uniforms (board-1: .90 / .78 / .28). The F3 look lights the belt under the feet
        // and the hut forecourts; the near verge and the frame-bottom band keep the board-1 gain (w): D2's value plan.
        float refl = max(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)) * 3.2, s1HdHeatK.z);
        float heatGain = mix(s1HdHeatK.x, s1HdHeatK.w, smoothstep(2.8, 4.2, vS1HdW.z));
        totalEmissiveRadiance += vec3(0.48, 0.205, 0.075) * heat * heat * heatGain * beltBalance * nearGround * refl;
      }`);
  };
  mat.customProgramCacheKey = () => 's1HdLane-r34f3b|' + (src.customProgramCacheKey ? src.customProgramCacheKey() : '');
  mat.addEventListener('dispose', () => { heat.dispose(); crust.dispose(); });
  return mat;
}

// ---- lane surface height: rasterise the lane triangles once into a 4 cm grid (belt + verges), bilinear lookups.
function heightGrid(meshes) {
  const X0 = -20, X1 = 76, Z0 = -9, Z1 = 8.5, C = 0.04, nx = Math.round((X1 - X0) / C) + 1, nz = Math.round((Z1 - Z0) / C) + 1;
  const grid = new Float32Array(nx * nz).fill(NaN);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of meshes) {
    const pos = m.geometry.getAttribute('position'), idx = m.geometry.index, n = idx ? idx.count : pos.count;
    m.updateMatrixWorld(true);
    const mw = m.matrixWorld, ident = mw.equals(new THREE.Matrix4());
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
      if (!ident) { a.applyMatrix4(mw); b.applyMatrix4(mw); c.applyMatrix4(mw); }
      const minx = Math.max(X0, Math.min(a.x, b.x, c.x)), maxx = Math.min(X1, Math.max(a.x, b.x, c.x));
      const minz = Math.max(Z0, Math.min(a.z, b.z, c.z)), maxz = Math.min(Z1, Math.max(a.z, b.z, c.z));
      if (minx > maxx || minz > maxz) continue;
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-12) continue;
      for (let gz = Math.ceil((minz - Z0) / C); gz <= Math.floor((maxz - Z0) / C); gz++) {
        const z = Z0 + gz * C;
        for (let gx = Math.ceil((minx - X0) / C); gx <= Math.floor((maxx - X0) / C); gx++) {
          const x = X0 + gx * C;
          const l1 = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d, l2 = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d, l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          grid[gz * nx + gx] = l1 * a.y + l2 * b.y + l3 * c.y;
        }
      }
    }
  }
  let filled = 0; for (const v of grid) if (v === v) filled++;
  const at = (gx, gz, x, z) => { const v = grid[gz * nx + gx]; return v === v ? v : terrainH(x, z); };
  const ground = (x, z) => {
    if (x < X0 || x > X1 || z < Z0 || z > Z1) return terrainH(x, z);
    const fx = (x - X0) / C, fz = (z - Z0) / C, ix = Math.min(nx - 2, Math.floor(fx)), iz = Math.min(nz - 2, Math.floor(fz)), tx = fx - ix, tz = fz - iz;
    const x0 = X0 + ix * C, z0 = Z0 + iz * C;
    return (at(ix, iz, x0, z0) * (1 - tx) + at(ix + 1, iz, x0 + C, z0) * tx) * (1 - tz) + (at(ix, iz + 1, x0, z0 + C) * (1 - tx) + at(ix + 1, iz + 1, x0 + C, z0 + C) * tx) * tz;
  };
  ground.coverage = filled / grid.length;
  return ground;
}

// F1 lane build 3 (sidecar revision hd-r34-F1-lane-resculpt): 322,208 triangles / 223,707 vertices (C2's: 328,624 / 312,243)
const isLaneF1 = (g) => !!g && !!g.index && g.index.count === 966624 && g.getAttribute('position').count === 223707;

/** Add the HD lane; returns { meshes, footprint, ground, uniforms } or null when the file has no mesh. */
export function addLaneHd(ctx, kit, huts) {
  const meshes = [];
  kit.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return null;
  const f3 = !!(ctx.hdLook && ctx.hdLook.on);
  const heat = heatTexture(huts, f3 ? VERGE_POOLS.f3 : VERGE_POOLS.live), crust = crustTexture();
  const f1 = meshes.length === 1 && isLaneF1(meshes[0].geometry);
  const V = VALUE, U = {
    s1HdGainN: { value: new THREE.Vector3(...V.near) }, s1HdGainB: { value: new THREE.Vector3(...V.bottom) },
    s1HdGainK: { value: new THREE.Vector3(...V.back) },
    s1HdVal: { value: new THREE.Vector4(V.mix[0], V.mix[1], V.knee[0], V.knee[1]) },
    s1HdCrustK: { value: new THREE.Vector4(...V.crust) },
    s1HdHeatK: { value: new THREE.Vector4(...(f3 ? LOOK.laneHeat : V.heat)) },
    s1HdAsh: { value: new THREE.Vector4(...(f3 && f1 ? V.ashF1 : V.ash)) },
    s1HdBackF: { value: f3 ? V.backFeather : 0 },
  };
  const box = new THREE.Box3();
  kit.root.updateMatrixWorld(true);
  for (const m of meshes) {
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
    m.material = laneMaterial(m.material, heat, crust, U);
    m.castShadow = false; m.receiveShadow = true;
    m.name = 'laneHd';
  }
  kit.root.name = 'laneHd';
  ctx.group.add(kit.root);
  // Sink the Low terrain under the whole footprint: 8 cm at the edge → SINK from 1 m inward.
  const terrain = ctx.group.getObjectByName('terrain');
  if (terrain && terrain.geometry) {
    const p = terrain.geometry.getAttribute('position');
    let n = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const d = Math.min(x - box.min.x, box.max.x - x, z - box.min.z, box.max.z - z);
      if (d > 0) { p.setY(i, p.getY(i) - (0.08 + (SINK - 0.08) * smooth(0, 1, d))); n++; }
    }
    p.needsUpdate = true;
    terrain.geometry.computeBoundingSphere();
    terrain.userData.hdSunk = n;
  }
  const ground = heightGrid(meshes);
  return { meshes, footprint: [box.min.x, box.max.x, box.min.z, box.max.z], ground, uniforms: U, laneF1: f1 };
}
