// Stage 2 — the village on the shell: stilt huts on the dome (stage-1 hut builder, intact + weathered, reed thatch),
// a boardwalk behind the belt, ladders, rope bridges between hut platforms, paper lanterns (swing with the sway),
// prayer-flag lines (wind flutter), barrels/crates, a low log rail along the near lip that is ABSENT over the ring-out
// zones (marked by red warning posts, banners and bells), hanging lake-weed along the lip, moss/fern tufts.
// Everything static is merged per material; lanterns/flags/props are instanced.
import * as THREE from 'three';
import * as M from '../../../render/materials.js';
import { patchStandard } from '../../../render/shaderlib.js';
import { buildHut } from '../stage1/huts.js';
import { timber, tube, panel, merge, xform, rngFrom, V3 } from '../stage1/geo.js';
import { shellH, rimZ } from './shell.js';

export const HUTS = [
  { x: -8.5, z: -7.2, yaw: 0.1, w: 4.8, d: 3.6, seed: 21 },
  { x: 3.5, z: -9.0, yaw: -0.08, w: 5.4, d: 3.8, rise: 2.8, seed: 3 },
  { x: 12.8, z: -6.6, yaw: 0.16, w: 4.4, d: 3.4, seed: 5 },
  { x: 22.5, z: -10.2, yaw: -0.2, w: 5.8, d: 4.0, rise: 3.0, seed: 7 },
  { x: 31.0, z: -7.0, yaw: 0.05, w: 4.6, d: 3.5, seed: 11 },
  { x: 40.5, z: -9.4, yaw: 0.22, w: 5.2, d: 3.8, seed: 13 },
  { x: 49.0, z: -6.8, yaw: -0.1, w: 4.4, d: 3.4, seed: 17 },
  { x: 58.5, z: -8.6, yaw: 0.12, w: 5.0, d: 3.6, rise: 2.6, seed: 19 },
  { x: -1.5, z: -14.5, yaw: 0.3, w: 4.8, d: 3.6, seed: 23 },
  { x: 17.0, z: -15.5, yaw: -0.25, w: 5.2, d: 3.8, seed: 29 },
  { x: 34.5, z: -15.0, yaw: 0.2, w: 4.6, d: 3.4, seed: 31 },
];

const lerp = (a, b, t) => a + (b - a) * t;

/** Catenary-ish sag from a to b (Vector3), n points. */
function sagLine(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0))); }
  return pts;
}

export function buildVillage(ctx, { ringZones, lightSpots }) {
  const { group } = ctx;
  const q = ctx.quality || {};
  const rng = rngFrom(4242);
  const mats = {
    wood: M.wood({ color: '#4a4034', color2: '#6e604e', charColor: '#2a241e', char: 0, emberIntensity: 0 }),
    daub: M.daub({ color: '#857a62', color2: '#a0957a', soot: '#4a4a3a' }),
    thatch: M.thatch({ color: '#6e6444', color2: '#8e8458', burnt: '#4a4a30', emberIntensity: 0 }),
    red: M.wood({ color: '#6a1c16', color2: '#8e2a1e', charColor: '#2a0e0a', char: 0, emberIntensity: 0 }),
  };
  const woodG = [], redG = [], ropeG = [];
  const wmask = () => [0, 0, 0, 1];
  const T = (a, b, r, o = {}) => woodG.push(timber(a, b, { r, r2: r * 0.9, rng, mask: wmask, sides: 5, ...o }));
  const plank = (x, y, z, w, d, yaw = 0, th = 0.06) => woodG.push(xform(panel(w, th, d), { pos: [x, y, z], rot: [0, yaw, (rng.next() - 0.5) * 0.03] }));
  const rope = (pts, r = 0.025) => ropeG.push(tube(pts, pts.map(() => r), { sides: 4, cap: false }));
  const lanterns = [], flagLines = [], props = [];
  const platforms = [];

  // ---- stilt huts
  for (const h of HUTS) {
    const hw = (h.w ?? 5) / 2 + 0.6, hd = (h.d ?? 3.7) / 2 + 0.6;
    const cs = Math.cos(h.yaw), sn = Math.sin(h.yaw);
    const corner = (u, v) => [h.x + u * cs + v * sn, h.z - u * sn + v * cs];
    let top = -9;
    for (const [u, v] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd], [0, 0]]) { const [x, z] = corner(u, v); top = Math.max(top, shellH(x, z)); }
    const floor = top + 1.1 + rng.next() * 0.6;
    // stilts + cross braces
    const posts = [];
    for (const [u, v] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd], [0, -hd], [0, hd]]) {
      const [x, z] = corner(u * 0.95, v * 0.95);
      const g = shellH(x, z) - 0.2;
      T(V3(x, g, z), V3(x, floor, z), 0.12);
      posts.push([x, g, z]);
    }
    for (let i = 0; i < 4; i += 1) {
      const a = posts[i], b = posts[(i + 1) % 4];
      if (i === 1 || i === 3) continue;
      T(V3(a[0], lerp(a[1], floor, 0.3), a[2]), V3(b[0], lerp(b[1], floor, 0.85), b[2]), 0.06);
    }
    // platform (planks across the hut's short axis) with an apron in front
    for (let u = -hw; u <= hw; u += 0.3) {
      const [x, z] = corner(u, 0.25);
      plank(x, floor + 0.03, z, 0.27, hd * 2 + 0.5, h.yaw);
    }
    platforms.push({ x: h.x, z: h.z, y: floor, front: corner(0, hd + 0.3), hw, yaw: h.yaw });
    const r = buildHut({ ...h, y: floor + 0.06, mats, burning: 0, char: 0, collapse: 0 }, rng);
    group.add(r.group);
    // eave lanterns (front corners) + door glow
    for (const s of [-1, 1]) {
      const [x, z] = corner(s * ((h.w ?? 5) / 2 + 0.2), (h.d ?? 3.7) / 2 + 0.55);
      lanterns.push({ x, y: floor + 2.0, z, len: 0.5, s: 0.9 });
    }
    lightSpots.push(new THREE.Vector3(...[corner(0, hd + 1.2)[0], floor + 1.6, corner(0, hd + 1.2)[1]]));
    // ladder down to the dome
    const [lx, lz] = corner(hw * 0.4, hd + 0.2);
    const gy = shellH(lx, lz + 1.0);
    const lb = V3(lx, gy, lz + 1.0), lt = V3(lx, floor, lz);
    for (const o of [-0.25, 0.25]) T(lb.clone().add(V3(o * cs, 0, -o * sn)), lt.clone().add(V3(o * cs, 0.5, -o * sn)), 0.04);
    for (let t = 0.12; t < 1; t += 0.14) { const p = lb.clone().lerp(lt, t); T(p.clone().add(V3(-0.27 * cs, 0, 0.27 * sn)), p.clone().add(V3(0.27 * cs, 0, -0.27 * sn)), 0.025); }
    // barrels/crates on the platform or under it
    if (rng.next() < 0.8) props.push({ kind: rng.next() < 0.5 ? 'barrel' : 'crate', x: corner(-hw * 0.7, hd)[0], y: floor + 0.06, z: corner(-hw * 0.7, hd)[1], yaw: rng.next() * 3, s: 0.8 + rng.next() * 0.3 });
  }

  // ---- rope bridges between neighbouring platforms (front row → back row and along the rows)
  const pairs = [[0, 8], [1, 8], [2, 3], [3, 9], [4, 3], [4, 10], [5, 10], [6, 5], [7, 6], [1, 2]];
  for (const [ia, ib] of pairs) {
    const A = platforms[ia], B = platforms[ib];
    if (!A || !B) continue;
    const a = V3(A.x, A.y + 0.05, A.z), b = V3(B.x, B.y + 0.05, B.z);
    const dir = b.clone().sub(a); const L = dir.length(); dir.normalize();
    a.addScaledVector(dir, A.hw * 0.9); b.addScaledVector(dir, -B.hw * 0.9);
    const n = Math.max(6, Math.round(a.distanceTo(b) / 0.34));
    const sag = 0.35 + L * 0.03;
    const deck = sagLine(a, b, sag, n);
    const side = V3(-dir.z, 0, dir.x).normalize();
    const yaw = Math.atan2(-dir.z, dir.x);
    for (let i = 1; i < deck.length - 1; i++) if (rng.next() > 0.06) { const p = deck[i]; woodG.push(xform(panel(0.22, 0.04, 0.8), { pos: [p.x, p.y, p.z], rot: [0, yaw, (rng.next() - 0.5) * 0.12] })); }
    for (const s of [-0.42, 0.42]) {
      rope(deck.map((p) => p.clone().addScaledVector(side, s)), 0.02);
      const hand = sagLine(a.clone().addScaledVector(side, s).add(V3(0, 0.9, 0)), b.clone().addScaledVector(side, s).add(V3(0, 0.9, 0)), sag * 0.85, n);
      rope(hand, 0.022);
      for (let i = 2; i < n - 1; i += 3) rope([deck[i].clone().addScaledVector(side, s), hand[i]], 0.012);
      T(a.clone().addScaledVector(side, s).add(V3(0, -0.1, 0)), a.clone().addScaledVector(side, s).add(V3(0, 1.1, 0)), 0.06);
      T(b.clone().addScaledVector(side, s).add(V3(0, -0.1, 0)), b.clone().addScaledVector(side, s).add(V3(0, 1.1, 0)), 0.06);
    }
    // flag line along the handrail of every other bridge
    if ((ia + ib) % 2 === 0) flagLines.push({ a: a.clone().add(V3(0, 1.7, 0)), b: b.clone().add(V3(0, 1.7, 0)), sag: sag * 0.6 });
  }

  // ---- boardwalk behind the belt (z ≈ -3.5 … -4.9), raised on short posts, with gaps and steps
  const BW = { z0: -3.45, z1: -4.9, y: 0.28 };
  const bwY = (x) => Math.max(BW.y, shellH(x, BW.z1) + 0.22);
  for (let x = -12; x < 67; x += 0.29) {
    if ((x > 7.8 && x < 9.2) || (x > 36.2 && x < 37.6)) continue;
    const zc = (BW.z0 + BW.z1) / 2 + Math.sin(x * 0.07) * 0.1;
    woodG.push(xform(panel(0.26, 0.05, BW.z0 - BW.z1 + (rng.next() - 0.5) * 0.12), { pos: [x, bwY(x) + (rng.next() - 0.5) * 0.015, zc], rot: [(rng.next() - 0.5) * 0.02, (rng.next() - 0.5) * 0.04, 0] }));
  }
  for (let x = -12; x < 67; x += 2.4) {
    for (const z of [BW.z0 + 0.1, BW.z1 - 0.1]) T(V3(x, -0.25, z), V3(x, bwY(x), z), 0.07);
    T(V3(x - 1.2, bwY(x - 1.2) - 0.12, BW.z0 + 0.1), V3(x + 1.2, bwY(x + 1.2) - 0.12, BW.z0 + 0.1), 0.06, { sides: 4 });
    // back handrail posts + rail (keeps the far edge of the boardwalk from looking like a ledge)
    T(V3(x, bwY(x), BW.z1 - 0.05), V3(x, bwY(x) + 1.0, BW.z1 - 0.05), 0.05);
  }
  for (let x = -12; x < 64.6; x += 2.4) T(V3(x, bwY(x) + 0.95, BW.z1 - 0.05), V3(x + 2.4, bwY(x + 2.4) + 0.95, BW.z1 - 0.05), 0.04, { sides: 4, bow: 0.01 });
  // lantern poles along the boardwalk (every ~7 m), crates/barrels stacked against the rail
  for (let x = -9; x < 66; x += 6.5 + rng.next() * 2) {
    const z = BW.z1 + 0.15;
    T(V3(x, -0.3, z), V3(x, 3.1, z), 0.075);
    T(V3(x, 2.95, z), V3(x + 0.9, 3.05, z + 0.25), 0.045);
    lanterns.push({ x: x + 0.85, y: 3.02, z: z + 0.25, len: 0.55, s: 1 });
    lightSpots.push(new THREE.Vector3(x + 0.85, 2.3, z + 0.6));
    if (rng.next() < 0.7) {
      const px = x + 1.4 + rng.next() * 1.4;
      props.push({ kind: 'crate', x: px, y: bwY(px) + 0.03, z: BW.z1 + 0.55, yaw: rng.next() * 0.4, s: 0.85 + rng.next() * 0.3 });
      if (rng.next() < 0.6) props.push({ kind: 'barrel', x: px + 0.9, y: bwY(x) + 0.03, z: BW.z1 + 0.5, yaw: rng.next() * 3, s: 0.9 });
      if (rng.next() < 0.35) props.push({ kind: 'crate', x: px + 0.1, y: bwY(x) + 0.03 + 0.62, z: BW.z1 + 0.55, yaw: rng.next(), s: 0.65 });
    }
  }
  // prayer flags strung between the boardwalk poles and the huts' ridges (the village skyline)
  for (let i = 0; i < HUTS.length - 1; i++) {
    const A = platforms[i], B = platforms[i + 1];
    if (!A || !B || Math.abs(A.x - B.x) > 14) continue;
    flagLines.push({ a: V3(A.x, A.y + 4.2, A.z), b: V3(B.x, B.y + 4.2, B.z), sag: 0.9 });
  }

  // ---- near lip: low log rail on stubby posts, broken off at the ring-out zones (red warning posts + bells)
  const inZone = (x) => ringZones.some((z) => x > z.x0 - 0.2 && x < z.x1 + 0.2);
  const railZ = (x) => Math.min(rimZ(x) - 0.3, 3.3);
  for (let x = -12; x < 69; x += 2.9) {
    const x2 = x + 2.9;
    if (inZone(x) || inZone(x2)) continue;
    const z1 = railZ(x), z2 = railZ(x2), b1 = shellH(x, z1) - 0.12, b2 = shellH(x2, z2) - 0.12;
    T(V3(x, b1, z1), V3(x, b1 + 0.72, z1), 0.07, { sharpen: 0.08 });
    woodG.push(timber(V3(x, b1 + 0.5, z1 + 0.02), V3(x2, b2 + 0.5, z2 + 0.02), { r: 0.085, r2: 0.08, rng, mask: wmask, sides: 6, bow: 0.01 }));
    if (rng.next() < 0.5) rope(sagLine(V3(x, b1 + 0.7, z1), V3(x2, b2 + 0.7, z2), 0.12, 6), 0.018);
  }
  for (const zn of ringZones) {
    for (const [x, s] of [[zn.x0, -1], [zn.x1, 1]]) {
      const z = railZ(x);
      redG.push(timber(V3(x, shellH(x, z) - 0.15, z), V3(x, 1.75, z), { r: 0.09, r2: 0.08, rng, mask: wmask, sides: 6 }));
      redG.push(timber(V3(x, 1.62, z), V3(x - s * 0.55, 1.68, z), { r: 0.045, rng, mask: wmask, sides: 5 }));
      lanterns.push({ x: x - s * 0.5, y: 1.64, z, len: 0.35, s: 0.7, red: true });
      // snapped rail stub pointing into the gap
      woodG.push(timber(V3(x + s * 0.1, shellH(x, z) + 0.45, z), V3(x - s * 0.9, shellH(x, z) + 0.41, z + 0.08), { r: 0.08, rng, mask: wmask, sides: 6, broken: 0.15 }));
      flagLines.push({ a: V3(x, 1.72, z), b: V3(x + s * 2.2, 3.1, BW.z1 + 0.15 + 0.6), sag: 0.35, red: true });
    }
  }

  // ---- assemble static meshes
  const addMesh = (list, mat, name) => { const g = merge(list); if (!g) return null; const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.name = name; group.add(m); return m; };
  addMesh(woodG, mats.wood, 'villageWood');
  addMesh(redG, mats.red, 'ringoutPosts');
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#7a6c4e', roughness: 0.95 });
  addMesh(ropeG, ropeMat, 'ropes');

  // ---- flags (instanced quads; the vertex shader flutters them)
  const flags = [];
  const palette = ['#c8902c', '#2e7a78', '#a8321e', '#d8d2c0', '#3c6a3a', '#284a78'];
  for (const L of flagLines) {
    const n = Math.max(3, Math.round(L.a.distanceTo(L.b) / 0.55));
    const pts = sagLine(L.a, L.b, L.sag, n);
    const d = L.b.clone().sub(L.a).normalize();
    rope(pts, 0.008);
    for (let i = 1; i < n; i++) flags.push({ p: pts[i], yaw: Math.atan2(-d.z, d.x), c: L.red ? (i % 2 ? '#a8241a' : '#e0d8c4') : palette[(i + flags.length) % palette.length], k: rng.next() });
  }
  addMesh(ropeG.splice(0), ropeMat, 'flagRopes');
  if (flags.length) {
    const fg = new THREE.PlaneGeometry(0.34, 0.42, 3, 1); fg.translate(0, -0.22, 0);
    const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
    patchStandard(fm, {
      key: 'kcaFlag2',
      vertMain: /* glsl */`
      {
        float ph = kTime * 3.1 + vKW.x * 0.9 + vKW.z * 0.4;
        float u = uv.x;
        float amp = (1.0 - uv.y) * 0.12 + 0.03;
        transformed.z += sin(ph + u * 2.4) * amp * (0.6 + 0.4 * sin(kTime * 0.7 + vKW.x));
        transformed.x += sin(ph * 0.8) * 0.02 * (1.0 - uv.y);
      }`,
      albedo: /* glsl */`
      { float fr = texture2D(kNoise, vKUv * vec2(1.0, 2.0) + vKW.xz * 0.1).r; diffuseColor.rgb *= 0.75 + 0.35 * fr; }`,
    });
    const im = new THREE.InstancedMesh(fg, fm, flags.length);
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), col = new THREE.Color();
    flags.forEach((f, i) => {
      qq.setFromEuler(new THREE.Euler(0, f.yaw, (f.k - 0.5) * 0.2));
      m4.compose(f.p, qq, V3(1, 1, 1));
      im.setMatrixAt(i, m4); im.setColorAt(i, col.set(f.c));
    });
    im.castShadow = true; im.name = 'prayerFlags';
    group.add(im);
  }

  // ---- props (instanced): barrels + crates
  const barrelG = new THREE.LatheGeometry([...Array(9)].map((_, i) => { const t = i / 8; return new THREE.Vector2(0.27 + Math.sin(t * Math.PI) * 0.05, t * 0.78); }), 10);
  const crateG = new THREE.BoxGeometry(0.62, 0.6, 0.62); crateG.translate(0, 0.3, 0);
  for (const g of [barrelG, crateG]) M.addMask(g);
  const hoopG = new THREE.TorusGeometry(0.31, 0.018, 4, 14); hoopG.rotateX(Math.PI / 2); M.addMask(hoopG);
  const mk = (geo, mat, list, name, extra) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length * (extra ? extra.length : 1));
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion();
    let k = 0;
    for (const p of list) {
      qq.setFromEuler(new THREE.Euler(0, p.yaw, 0));
      if (extra) for (const y of extra) { m4.compose(V3(p.x, p.y + y * p.s, p.z), qq, V3(p.s, p.s, p.s)); im.setMatrixAt(k++, m4); }
      else { m4.compose(V3(p.x, p.y, p.z), qq, V3(p.s, p.s, p.s)); im.setMatrixAt(k++, m4); }
    }
    im.castShadow = true; im.receiveShadow = true; im.name = name; group.add(im);
  };
  const barrels = props.filter((p) => p.kind === 'barrel'), crates = props.filter((p) => p.kind === 'crate');
  mk(barrelG, mats.wood, barrels, 'barrels');
  mk(crateG, mats.wood, crates, 'crates');
  mk(hoopG, M.metal({ color: '#3a3632', rust: '#4a2a18', rustAmount: 0.5 }), barrels, 'barrelHoops', [0.14, 0.64]);

  // ---- lanterns: paper body (emissive), wooden cap, halo sprites; CPU-swung each frame with the sway
  const bodyG = new THREE.LatheGeometry([...Array(9)].map((_, i) => { const t = i / 8; return new THREE.Vector2(0.04 + Math.sin(t * Math.PI) * 0.17, -t * 0.42); }), 10);
  const capG = new THREE.CylinderGeometry(0.1, 0.12, 0.06, 8); capG.translate(0, 0.0, 0);
  const lanMat = new THREE.MeshStandardMaterial({ color: '#e0a060', emissive: '#ff9a40', emissiveIntensity: 2.4, roughness: 0.8 });
  const lanRed = new THREE.MeshStandardMaterial({ color: '#c04030', emissive: '#ff4a2a', emissiveIntensity: 2.2, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.9 });
  const warm = lanterns.filter((l) => !l.red), red = lanterns.filter((l) => l.red);
  const imW = new THREE.InstancedMesh(bodyG, lanMat, warm.length), imR = new THREE.InstancedMesh(bodyG, lanRed, Math.max(1, red.length));
  const imC = new THREE.InstancedMesh(capG, capMat, lanterns.length);
  imR.count = red.length;
  for (const im of [imW, imR, imC]) { im.name = 'lanterns'; group.add(im); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  // halos (additive points)
  const hp = new Float32Array(lanterns.length * 3), hc = new Float32Array(lanterns.length * 3);
  lanterns.forEach((l, i) => { const c = new THREE.Color(l.red ? '#ff4a30' : '#ffa050'); hc.set([c.r, c.g, c.b], i * 3); });
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uScale: { value: 900 }, uI: { value: 1.2 } }]),
    vertexShader: /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec3 color; varying vec3 vC; uniform float uScale;
void main() { vC = color; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = 1.7 * uScale / max(1.0, -mvPosition.z);
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <fog_pars_fragment>
varying vec3 vC; uniform float uI;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-r * r * 5.0) * (1.0 - r); if (a <= 0.0) discard;
  gl_FragColor = vec4(vC * a * uI, 1.0);
  #include <fog_fragment>
  gl_FragColor.rgb *= a;
}`,
  });
  const halos = new THREE.Points(hg, haloMat); halos.frustumCulled = false; halos.name = 'lanternHalos'; group.add(halos);
  lanterns.forEach((l, i) => { l.ph = rng.next() * 6.28; l.i = i; });
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), off = new THREE.Vector3(), one = V3(1, 1, 1);
  const swing = (t, tilt) => {
    let iw = 0, ir = 0;
    for (const l of lanterns) {
      const ax = tilt * 0.8 + Math.sin(t * 1.1 + l.ph) * 0.06, az = Math.sin(t * 0.8 + l.ph * 1.7) * 0.05 - tilt * 0.3;
      eu.set(ax, 0, az); qq.setFromEuler(eu);
      off.set(0, -l.len, 0).applyQuaternion(qq);
      const px = l.x + off.x, py = l.y + off.y, pz = l.z + off.z;
      m4.compose(V3(px, py, pz), qq, V3(l.s, l.s, l.s));
      if (l.red) imR.setMatrixAt(ir++, m4); else imW.setMatrixAt(iw++, m4);
      imC.setMatrixAt(l.i, m4);
      hp[l.i * 3] = px; hp[l.i * 3 + 1] = py - 0.2 * l.s; hp[l.i * 3 + 2] = pz;
    }
    imW.instanceMatrix.needsUpdate = true; imR.instanceMatrix.needsUpdate = true; imC.instanceMatrix.needsUpdate = true;
    hg.attributes.position.needsUpdate = true;
  };
  swing(0, 0);
  void one; void q;
  return { swing, lanterns, platforms, mats, boardwalk: BW };
}
