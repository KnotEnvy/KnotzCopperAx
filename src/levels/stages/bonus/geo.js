// Thieves' Night camp — procedural prop geometry (vertex-coloured, baked AO/grime, merged per material).
// Everything is built at game scale (1 unit = 1 m, Y up, +Z toward the camera, origin on the ground).
//   const b = new Geo();  tent(b, M(x,y,z,yaw), {...});  bedroll(b, ...);  …  b.build() → BufferGeometry
// Props: tent · bedroll · fireRing (stones + teepee logs) · logSeat · tripod (+ cook pot) · potStash · sack · post
// · stump · pine (instanced tree ring) · bush (foreground value plane) · crate.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const _c = new THREE.Color();
export const col = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sat = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Seeded hash noise (value noise, 1D/2D/3D-ish) — deterministic geometry. */
export function rngFrom(seed) { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, y = 0, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const n = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(n(0, 0, 0), n(1, 0, 0), u), L(n(0, 1, 0), n(1, 1, 0), u), v), L(L(n(0, 0, 1), n(1, 0, 1), u), L(n(0, 1, 1), n(1, 1, 1), u), v), w);
}
const fbm = (x, y, z, o = 3) => { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < o; i++) { a += vnoise(x * f, y * f, z * f) * amp; f *= 2.03; amp *= 0.5; } return a / (1 - Math.pow(0.5, o)); };

/** Placement matrix: position + yaw (+ optional pitch/roll, scale). */
export function M(x = 0, y = 0, z = 0, yaw = 0, { pitch = 0, roll = 0, s = 1 } = {}) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), new THREE.Vector3(s, s, s));
  return m;
}

export class Geo {
  constructor() { this.P = []; this.C = []; this.I = []; this.n = 0; }
  /** Raw add: pts [[x,y,z]…] (local), idx triangles, cols [[r,g,b]…], transform m. */
  add(pts, idx, cols, m = null) {
    const v = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      v.set(pts[i][0], pts[i][1], pts[i][2]); if (m) v.applyMatrix4(m);
      this.P.push(v.x, v.y, v.z); const c = cols[i]; this.C.push(c[0], c[1], c[2]);
    }
    for (const k of idx) this.I.push(k + this.n);
    this.n += pts.length;
  }
  /** Parametric sheet: fn(u, v) → [x,y,z]; colFn(u, v, p) → rgb. closedU wraps u. */
  grid(nu, nv, fn, colFn, m = null, { closedU = false, flip = false } = {}) {
    const pts = [], cols = [], idx = [];
    const cu = closedU ? nu : nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) { const u = i / nu, v = j / nv; const p = fn(u, v); pts.push(p); cols.push(colFn(u, v, p)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const i1 = closedU ? (i + 1) % nu : i + 1;
      const a = j * cu + i, b = j * cu + i1, c = (j + 1) * cu + i1, d = (j + 1) * cu + i;
      if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
    }
    this.add(pts, idx, cols, m);
  }
  /** Surface of revolution around local +Y: prof [[r, y]…] bottom→top; rFn(a, t) radius multiplier; caps. */
  lathe(prof, seg, colFn, m = null, { rFn = null, capTop = false, capBot = false } = {}) {
    const nv = prof.length - 1;
    this.grid(seg, nv, (u, v) => {
      const k = Math.min(nv, Math.round(v * nv)); const [r, y] = prof[k]; const a = u * TAU;
      const rr = r * (rFn ? rFn(a, k / nv) : 1);
      return [Math.cos(a) * rr, y, -Math.sin(a) * rr];
    }, (u, v, p) => colFn(u, v, p), m, { closedU: true });
    const cap = (k, up) => {
      const [r, y] = prof[k]; if (r <= 1e-4) return;
      const pts = [[0, y, 0]], cols = [colFn(0.5, k / nv, [0, y, 0], true)], idx = [];
      for (let i = 0; i < seg; i++) { const a = i / seg * TAU; const rr = r * (rFn ? rFn(a, k / nv) : 1); const p = [Math.cos(a) * rr, y, -Math.sin(a) * rr]; pts.push(p); cols.push(colFn(i / seg, k / nv, p, true)); }
      for (let i = 0; i < seg; i++) { const a = 1 + i, b = 1 + (i + 1) % seg; if (up) idx.push(0, a, b); else idx.push(0, b, a); }
      this.add(pts, idx, cols, m);
    };
    if (capTop) cap(nv, true);
    if (capBot) cap(0, false);
  }
  /** Cylinder between two local points (sticks, poles, logs, ropes). */
  rod(a, b, r0, r1, seg, colFn, m = null, { rings = 1, noise = 0, seed = 0, caps = false } = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const mm = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1));
    if (m) mm.premultiply(m);
    const prof = []; for (let i = 0; i <= rings; i++) prof.push([r0 + (r1 - r0) * i / rings, L * i / rings]);
    this.lathe(prof, seg, colFn, mm, { rFn: noise ? (ang, t) => 1 + (vnoise(Math.cos(ang) * 2 + seed, Math.sin(ang) * 2, t * L * 3) - 0.5) * noise : null, capTop: caps, capBot: caps });
  }
  /** Rounded lumpy blob (stones, sacks, bush clumps): radii rx, ry, rz; noise amplitude; flattened bottom. */
  blob(c, rx, ry, rz, colFn, m = null, { seg = 10, rings = 6, noise = 0.25, seed = 1, flatBottom = true } = {}) {
    this.grid(seg, rings, (u, v) => {
      const th = u * TAU, ph = v * Math.PI;
      const nx = Math.sin(ph) * Math.cos(th), ny = -Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
      const k = 1 + (fbm(nx * 1.6 + seed, ny * 1.6, nz * 1.6, 3) - 0.5) * 2 * noise;
      let y = ny * ry * k; if (flatBottom && y < 0) y *= 0.25;
      return [c[0] + nx * rx * k, c[1] + y, c[2] - nz * rz * k];
    }, colFn, m, { closedU: true, flip: true });
  }
  /** Chamfer-free box (crates, planks): centre, half sizes. */
  box(c, h, colFn, m = null) {
    const [x, y, z] = c, [a, b, d] = h;
    const F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
      [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const f of F) {
      const pts = f.map((s) => [x + s[0] * a, y + s[1] * b, z + s[2] * d]);
      this.add(pts, [0, 1, 2, 0, 2, 3], pts.map((p) => colFn(p)), m);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

// ------------------------------------------------------------------------------------------------ palettes
const CANVAS = col('#9c8a66'), CANVAS_D = col('#5e4e38'), MUD = col('#2e2418'), POLE = col('#5a4030'), ROPE = col('#8a7656');
const BARK = col('#3a2c22'), BARK_D = col('#1c1510'), HEART = col('#b08a5e'), RINGS = col('#7a5a3a');
const STONE = col('#6a645c'), STONE_D = col('#2c2826'), SOOT = col('#141010'), ASH = col('#4a4440');
const CLAY = col('#a8603a'), CLAY_D = col('#5a2e1c'), GLAZE = col('#2a4e9a');
const IRON = col('#2a2828'), SACK = col('#8a7250'), SACK_D = col('#4a3a28');

/** Ground-contact AO: darker toward y=0 (grime, contact shadow baked into vertices). */
const ao = (c, y, h = 0.35, k = 0.45) => mul(c, 1 - k * (1 - smooth(0, h, y)));

// ------------------------------------------------------------------------------------------------ props
/** A-frame canvas tent (ridge along local X, door facing +Z), sagging panels, open door flaps, poles, guys, stakes. */
export function tent(b, m, { L = 2.8, W = 2.5, H = 1.75, seed = 1, tint = null } = {}) {
  const cv = tint ? mix(CANVAS, col(tint), 0.35) : CANVAS;
  const hw = W / 2, hl = L / 2;
  const panel = (side) => b.grid(14, 9, (u, v) => {
    const x = -hl + u * L;
    const sag = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.1)) * 0.11 + (vnoise(u * 6 + seed, v * 5) - 0.5) * 0.035;
    const flare = v > 0.9 ? (v - 0.9) * 0.9 : 0;                           // hem kicks out at the ground
    const zz = side * (v * hw + flare - sag * 0.8), y = H * (1 - v) - sag * 0.55 * (1 - v) + 0.02;
    return [x, Math.max(0.02, y), zz];
  }, (u, v, p) => {
    let c = mix(cv, CANVAS_D, 0.25 + 0.35 * fbm(u * 5 + seed, v * 4, side, 3));
    c = mix(c, MUD, smooth(0.62, 1, v) * 0.75);                             // mud-splashed hem
    if (Math.abs(u - 0.5) < 0.012 || Math.abs(u - 0.25) < 0.008 || Math.abs(u - 0.75) < 0.008) c = mul(c, 0.72); // seams
    if (v < 0.04) c = mul(c, 0.8);
    return ao(c, p[1], 0.3, 0.5);
  }, m, { flip: side < 0 });
  panel(1); panel(-1);
  // back wall + dark interior (door open at +Z)
  const back = [[-hl + 0.02, 0.02, -hw], [-hl + 0.02, 0.02, hw], [-hl + 0.02, H, 0]];
  const inCol = mul(CANVAS_D, 0.35);
  b.add(back, [0, 1, 2], back.map(() => inCol), m);
  const ground = [[-hl, 0.015, -hw], [hl, 0.015, -hw], [hl, 0.015, hw], [-hl, 0.015, hw]];
  b.add(ground, [0, 2, 1, 0, 3, 2], ground.map(() => mul(MUD, 0.5)), m);
  // front end: two door flaps tied back (triangular panels folded outward)
  for (const s of [-1, 1]) {
    const pts = [[hl, H, 0], [hl, 0.02, s * hw], [hl + 0.28, 0.02, s * (hw * 0.55)], [hl + 0.18, H * 0.55, s * 0.2]];
    b.add(pts, s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], pts.map((p, i) => ao(mul(cv, i === 3 ? 0.62 : 0.8), p[1])), m);
    b.add(pts, s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], pts.map((p) => mul(CANVAS_D, 0.6)), m);
  }
  const pc = (u, v, p) => ao(mix(POLE, BARK_D, fbm(p[0] * 3, p[1] * 5, p[2] * 3) * 0.6), p[1]);
  b.rod([hl + 0.05, 0, 0], [hl + 0.05, H + 0.22, 0], 0.035, 0.028, 6, pc, m);
  b.rod([-hl - 0.05, 0, 0], [-hl - 0.05, H + 0.22, 0], 0.035, 0.028, 6, pc, m);
  b.rod([-hl - 0.2, H + 0.02, 0], [hl + 0.2, H + 0.02, 0], 0.03, 0.03, 6, pc, m);
  const rc = () => ROPE;
  for (const s of [-1, 1]) {
    b.rod([s * (hl + 0.05), H + 0.15, 0], [s * (hl + 1.1), 0.05, 0], 0.008, 0.008, 4, rc, m);
    b.rod([s * (hl + 1.1), -0.05, 0], [s * (hl + 1.14), 0.22, 0], 0.025, 0.018, 5, pc, m);
    for (const z of [-1, 1]) b.rod([s * (hl - 0.25), 0.05, z * (hw + 0.05)], [s * (hl - 0.25), 0.22, z * (hw + 0.2)], 0.02, 0.014, 4, pc, m);
  }
}

/** Bedroll along local X (head at -X): lumpy wool blanket with a plaid band, rolled pillow, strap. */
export function bedroll(b, m, { L = 2.0, W = 0.95, color = '#6a2a22', stripe = '#c8a060', seed = 3 } = {}) {
  const base = col(color), st = col(stripe), dark = mul(col(color), 0.45);
  b.grid(16, 8, (u, v) => {
    const x = -L / 2 + u * L, z = -W / 2 + v * W;
    const edge = Math.min(v, 1 - v), lump = (fbm(u * 4 + seed, v * 3, 0, 3) - 0.5) * 0.05;
    const y = 0.02 + 0.07 * smooth(0, 0.18, edge) + lump * smooth(0, 0.2, edge);
    return [x, y, z];
  }, (u, v, p) => {
    let c = base;
    const band = Math.abs(((u * 7 + 0.5) % 1) - 0.5) < 0.06 || Math.abs(((v * 3 + 0.5) % 1) - 0.5) < 0.05;
    if (band) c = mix(c, st, 0.55);
    c = mix(c, dark, 0.35 * fbm(u * 9, v * 9, seed, 2));
    return mul(c, 0.55 + 0.45 * smooth(0.02, 0.08, p[1]));
  }, m);
  // folded-back top edge (turned blanket) at the foot
  b.grid(8, 3, (u, v) => [L / 2 - 0.35 - v * 0.25, 0.1 + Math.sin(v * Math.PI) * 0.05, -W / 2 + 0.05 + u * (W - 0.1)], () => mul(base, 0.8), m);
  // rolled pillow
  b.rod([-L / 2 - 0.05, 0.13, -W / 2 + 0.05], [-L / 2 - 0.05, 0.13, W / 2 - 0.05], 0.13, 0.13, 10, (u, v, p) => mix(st, dark, 0.3 + 0.3 * vnoise(u * 8, v * 4)), m, { caps: true, noise: 0.18, seed });
  b.rod([-L / 2 - 0.19, 0.03, -0.12], [-L / 2 + 0.09, 0.03, -0.12], 0.01, 0.01, 4, () => col('#3a2618'), m);
}

/** Campfire: ring of fire-blackened stones, ash bed, teepee of split logs + a couple of fallen ones. */
export function fireRing(b, m, { r = 0.62, seed = 7 } = {}) {
  const R = rngFrom(seed);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * 0.25, rr = r + (R() - 0.5) * 0.08;
    const sx = 0.13 + R() * 0.06, sy = 0.1 + R() * 0.06;
    b.blob([Math.cos(a) * rr, 0, Math.sin(a) * rr], sx, sy, sx * 0.9, (u, v, p) => {
      const inner = smooth(r + 0.05, r - 0.1, Math.hypot(p[0], p[2]));
      return ao(mix(mix(STONE, STONE_D, fbm(p[0] * 6, p[1] * 6, p[2] * 6) * 0.7), SOOT, inner * 0.7 + smooth(0.08, 0.2, p[1]) * 0.1), p[1], 0.12, 0.5);
    }, m, { seg: 8, rings: 5, noise: 0.3, seed: seed + i });
  }
  b.grid(12, 3, (u, v) => { const a = u * TAU, rr = v * (r - 0.02); return [Math.cos(a) * rr, 0.025 + (1 - v) * 0.03 + (vnoise(a * 2, v * 3) - 0.5) * 0.02, -Math.sin(a) * rr]; },
    (u, v) => mix(mul(ASH, 0.5), ASH, v), m, { closedU: true, flip: true });
  const logC = (u, v, p) => mix(mix(BARK, BARK_D, fbm(p[0] * 5, p[1] * 8, p[2] * 5)), SOOT, smooth(0.05, 0.5, 1 - p[1] / 0.9) * 0.85);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + 0.3;
    b.rod([Math.cos(a) * 0.42, 0.02, Math.sin(a) * 0.42], [Math.cos(a + 0.5) * 0.05, 0.72, Math.sin(a + 0.5) * 0.05], 0.06, 0.035, 7, logC, m, { noise: 0.25, seed: seed + i, caps: true });
  }
  b.rod([-0.55, 0.06, 0.2], [0.35, 0.09, 0.42], 0.065, 0.06, 7, logC, m, { noise: 0.2, seed: 11, caps: true });
}

/** Seat log along local X: bark with cracks, pale cut ends with growth rings. */
export function logSeat(b, m, { L = 2.2, r = 0.2, seed = 5 } = {}) {
  b.rod([-L / 2, r * 0.9, 0], [L / 2, r * 0.9, 0], r, r * 0.9, 12, (u, v, p) => {
    const crack = Math.abs(Math.sin(u * TAU * 9 + vnoise(v * 6, u * 4) * 3)) < 0.12;
    let c = mix(BARK, BARK_D, fbm(u * 10, v * 6, seed, 3) * 0.8); if (crack) c = mul(c, 0.5);
    return ao(c, p[1], 0.2, 0.55);
  }, m, { rings: 6, noise: 0.14, seed });
  for (const s of [-1, 1]) {
    const pts = [[s * L / 2, r * 0.9, 0]], cols = [mul(HEART, 0.8)], idx = [];
    const rr = s < 0 ? r : r * 0.9;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push([s * L / 2, r * 0.9 + Math.cos(a) * rr, -Math.sin(a) * rr]); cols.push(RINGS); }
    for (let i = 0; i < 12; i++) { const a = 1 + i, c = 1 + (i + 1) % 12; if (s > 0) idx.push(0, a, c); else idx.push(0, c, a); }
    b.add(pts, idx, cols, m);
  }
}

/** Clay magic pot (lathe) — blue-glazed shoulders, rope-tied neck. */
export function pot(b, m, { h = 0.34, seed = 1 } = {}) {
  const prof = [[0.0, 0], [0.09, 0.005], [0.14, 0.06], [0.16, 0.14], [0.14, 0.22], [0.08, 0.27], [0.06, 0.3], [0.075, 0.34]].map(([r, y]) => [r * h / 0.34, y * h / 0.34]);
  b.lathe(prof, 12, (u, v, p) => {
    let c = mix(CLAY, CLAY_D, fbm(u * 8 + seed, v * 4, 0, 2) * 0.6);
    if (v > 0.45 && v < 0.8) c = mix(c, GLAZE, 0.7);
    if (v > 0.78 && v < 0.88) c = ROPE;
    return ao(c, p[1], 0.08, 0.5);
  }, m, { capTop: true });
}

/** Grain sack / pack. */
export function sack(b, m, { h = 0.55, seed = 2, tie = true } = {}) {
  b.blob([0, 0, 0], 0.26, h * 0.62, 0.22, (u, v, p) => ao(mix(SACK, SACK_D, fbm(p[0] * 7 + seed, p[1] * 7, p[2] * 7) * 0.7), p[1], 0.15, 0.5), m, { seg: 10, rings: 7, noise: 0.18, seed });
  if (tie) b.rod([0, h * 0.58, 0], [0.02, h * 0.82, 0], 0.07, 0.03, 7, () => mul(SACK, 0.75), m);
}

/** Pot stash: basket with 3 pots (the heroes' magic stock) — thieves go for this. */
export function potStash(b, m, { seed = 4 } = {}) {
  b.lathe([[0.02, 0], [0.3, 0.02], [0.33, 0.12], [0.34, 0.2]], 14, (u, v, p) => {
    const weave = (Math.sin(u * TAU * 22) * Math.sin(p[1] * 90) > 0) ? 1 : 0.72;
    return mul(col('#7a5a34'), weave * (0.55 + 0.45 * v));
  }, m, { capBot: true });
  pot(b, new THREE.Matrix4().multiplyMatrices(m, M(-0.1, 0.05, 0.05)), { h: 0.34, seed });
  pot(b, new THREE.Matrix4().multiplyMatrices(m, M(0.13, 0.05, -0.02, 0.4)), { h: 0.3, seed: seed + 1 });
  pot(b, new THREE.Matrix4().multiplyMatrices(m, M(0.0, 0.05, -0.15, 1.2)), { h: 0.26, seed: seed + 2 });
}

/** Cooking tripod over the fire with an iron pot on a chain. */
export function tripod(b, m, { H = 1.45 } = {}) {
  const pc = (u, v, p) => mix(POLE, SOOT, smooth(0.9, 0.2, p[1]) * 0.6);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; b.rod([Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], [Math.cos(a) * -0.08, H + 0.1, Math.sin(a) * -0.08], 0.03, 0.022, 6, pc, m); }
  b.rod([0, H, 0], [0, 0.95, 0], 0.008, 0.008, 4, () => IRON, m);
  b.lathe([[0.0, 0.62], [0.12, 0.63], [0.2, 0.7], [0.22, 0.8], [0.2, 0.9], [0.18, 0.93]], 12, (u, v) => mul(IRON, 0.7 + v * 0.5), m.clone().multiply(M(0, 0.02, 0)));
}

/** Tether post (beasts are tied here). */
export function post(b, m) {
  b.rod([0, -0.1, 0], [0, 1.2, 0], 0.08, 0.065, 8, (u, v, p) => ao(mix(POLE, BARK_D, fbm(u * 6, p[1] * 3, 0) * 0.7), p[1]), m, { noise: 0.15, caps: true });
  b.rod([0, 0.95, 0.07], [0.02, 0.9, 0.09], 0.09, 0.09, 8, () => ROPE, m);
}

export function stump(b, m, { r = 0.32, h = 0.45, seed = 9 } = {}) {
  b.lathe([[r * 1.35, 0], [r * 1.05, 0.08], [r, 0.2], [r * 0.97, h]], 12, (u, v, p) => ao(mix(BARK, BARK_D, fbm(u * 9, p[1] * 5, seed) * 0.8), p[1], 0.15, 0.5), m,
    { rFn: (a, t) => 1 + (vnoise(a * 2 + seed, t) - 0.5) * 0.3, capTop: true });
}

export function crate(b, m, { s = 0.5 } = {}) {
  const wd = col('#6a4e34');
  b.box([0, s / 2, 0], [s / 2, s / 2, s / 2], (p) => ao(mix(wd, BARK_D, 0.3 + 0.4 * vnoise(p[0] * 9, p[1] * 9, p[2] * 9)), p[1], 0.2, 0.5), m);
  for (const y of [0.07, s - 0.07]) b.box([0, y, s / 2 + 0.01], [s / 2 + 0.01, 0.04, 0.012], () => mul(wd, 0.55), m);
}

/** Conifer (instanced tree ring): tapered trunk + 7 jagged, drooping needle skirts; dark blue-green, tips lighter. */
export function pine(b, m, { H = 8, R = 2.1, seed = 1, tiers = 7 } = {}) {
  b.rod([0, -0.2, 0], [0, H * 0.92, 0], 0.22, 0.05, 7, (u, v, p) => ao(mix(BARK, BARK_D, 0.5), p[1], 1, 0.3), m, { rings: 2 });
  const deep = col('#0e1a16'), mid = col('#1e3226'), tip = col('#3a4e36');
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1);
    const y0 = H * (0.18 + 0.7 * t), rr = R * (1 - t * 0.78), hh = H * 0.24 * (1 - t * 0.35);
    b.lathe([[rr, y0 - hh * 0.28], [rr * 0.6, y0], [rr * 0.28, y0 + hh * 0.5], [0.02, y0 + hh]], 14, (u, v, p) => {
      const n = fbm(u * 8 + seed + k, v * 3, 0, 2);
      let c = mix(deep, mid, v * 0.6 + n * 0.3);
      if (v < 0.2) c = mix(c, tip, (0.2 - v) * 3 * n);
      return mul(c, 0.7 + 0.3 * t);
    }, m, { rFn: (a) => { const j = vnoise(a * 3.2 + seed * 7 + k * 3, k); return 0.72 + 0.5 * j * j + (Math.sin(a * 7 + seed) > 0.6 ? 0.12 : 0); } });
  }
}

/** Foreground bush / fern clump (near-camera value plane: nearly black silhouettes with a faint warm rim from the fire). */
export function bush(b, m, { r = 0.9, h = 0.8, seed = 2 } = {}) {
  const R = rngFrom(seed);
  for (let i = 0; i < 4; i++) {
    const x = (R() - 0.5) * r, z = (R() - 0.5) * r * 0.5, s = 0.55 + R() * 0.45;
    b.blob([x, 0, z], r * 0.6 * s, h * s, r * 0.5 * s, (u, v, p) => mix(col('#070a08'), col('#1e2a1c'), sat(p[1] / h) * 0.8 * fbm(p[0] * 5, p[1] * 5, p[2] * 5)), m,
      { seg: 12, rings: 6, noise: 0.45, seed: seed * 10 + i });
  }
}
