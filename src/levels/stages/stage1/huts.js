// Smouldering thatched huts (procedural, per-hut seed): hewn timber frame (posts, sills, plates, braces, gable
// trusses, rafters, ridge), wattle-and-daub panels (one broken, sooted), a thick lumpy thatch roof with jagged
// eaves and a burnt-through COLLAPSE hole whose edges glow with embers, fallen rafters, a doorway with firelight.
// Fire/smoke/glow emitters are pushed into the shared fire kit; `lights` collects candidate spots for the pooled
// flicker lights. Each hut = 3 draw calls (wood, daub, thatch).
import * as THREE from 'three';
import { timber, panel, tube, merge, xform, rngFrom, V3, smooth, fbm2 } from './geo.js';

function thatchSlope(o, rng, side) {
  // Local hut frame: long axis X, ridge at (u, H, 0), eave toward z = side * (d/2 + ov).
  const { w, d, wallH, rise, ov, gov, hole } = o;
  const H = wallH + rise;
  const eaveY = wallH - 0.28, eaveZ = side * (d / 2 + ov);
  const Dv = V3(0, eaveY - H, eaveZ).normalize();
  const slopeLen = Math.hypot(eaveY - H, eaveZ);
  const Nn = V3(0, Math.abs(Dv.z), -side * Dv.y * side * -1).normalize(); // outward (up + toward the eave side)
  Nn.set(0, Math.abs(Dv.z), side * Math.abs(Dv.y)).normalize();
  const Lu = w + gov * 2, nu = Math.ceil(Lu / 0.22), nv = Math.ceil(slopeLen / 0.2);
  const seed = rng.next() * 100;
  const top = [], bot = [], uvs = [], km = [];
  const keep = [];
  const holeOn = hole && hole.side === side;
  const holeF = (u, v) => {
    if (!holeOn) return 9;
    const du = (u - hole.u) / hole.ru, dv = (v - hole.v * slopeLen) / hole.rv;
    return Math.sqrt(du * du + dv * dv) + (fbm2(u * 1.3 + seed, v * 1.3, 4, 3) - 0.5) * 0.7;
  };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = -Lu / 2 + (i / nu) * Lu;
    const vMax = slopeLen + (fbm2(u * 2.2 + seed, side * 3, 2, 2) - 0.5) * 0.34;
    const v = (j / nv) * vMax;
    const hf = holeF(u, v);
    const sag = holeOn ? (1 - smooth(1, 1.9, hf)) * 0.35 : 0;
    const bulge = (fbm2(u * 1.1 + seed, v * 1.1, 5, 3) - 0.5) * 0.12 + Math.sin((v / slopeLen) * Math.PI) * 0.05 - Math.sin(((u + Lu / 2) / Lu) * Math.PI) * 0.06 * (v / slopeLen);
    const base = V3(u, H, 0).addScaledVector(Dv, v).addScaledVector(Nn, 0.1 + bulge - sag);
    const thick = 0.24 - 0.1 * (v / slopeLen);
    top.push(base); bot.push(base.clone().addScaledVector(Nn, -thick));
    uvs.push([u, v]);
    const burnt = holeOn ? 1 - smooth(1.0, 1.75, hf) : 0;
    const patch = smooth(0.62, 0.78, fbm2(u * 0.5 + seed, v * 0.5, 8, 3)) * o.char;
    const emb = holeOn ? (1 - smooth(1.0, 1.35, hf)) * smooth(0.8, 1.0, hf) : 0;
    km.push([Math.min(1, burnt + patch * 0.7), Math.min(1, emb + patch * 0.3), 0, 1]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = -Lu / 2 + ((i + 0.5) / nu) * Lu, v = ((j + 0.5) / nv) * slopeLen;
    keep.push(holeF(u, v) > 1.0);
  }
  const K = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && keep[j * nu + i];
  const id = (i, j) => j * (nu + 1) + i;
  const mk = (pts, rev) => {
    const pos = [], uv = [], m = [], idx = [];
    for (let k = 0; k < pts.length; k++) { pos.push(pts[k].x, pts[k].y, pts[k].z); uv.push(...uvs[k]); m.push(...km[k]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (!K(i, j)) continue;
      const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), e = id(i + 1, j + 1);
      // Winding so the TOP faces outward (+Nn): check once with a cross product sign.
      if (!rev) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('kmask', new THREE.Float32BufferAttribute(m, 4));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // Decide winding from geometry: normal of (a,c,b) for cell (0,0) must point along +Nn.
  const t0 = top[id(0, 0)], t1 = top[id(0, 1)], t2 = top[id(1, 0)];
  const nrm = t1.clone().sub(t0).cross(t2.clone().sub(t0));
  const flip = nrm.dot(Nn) < 0;
  const gTop = mk(top, flip), gBot = mk(bot, !flip);
  // Edge strips wherever a kept cell borders a removed/out-of-range cell (gives the thatch its thickness).
  const sp = [], su = [], sm = [], si = [];
  const strip = (pa, pb, qa, qb, ua, ub, ka, kb) => {
    const base = sp.length / 3;
    for (const [p, u, k] of [[pa, ua, ka], [pb, ub, kb], [qa, ua, ka], [qb, ub, kb]]) { sp.push(p.x, p.y, p.z); sm.push(...k); su.push(u, 0); }
    su[su.length - 3] = 0.24; su[su.length - 1] = 0.24;
    si.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (!K(i, j)) continue;
    const edges = [[i, j, i + 1, j, 0, -1], [i, j + 1, i + 1, j + 1, 0, 1], [i, j, i, j + 1, -1, 0], [i + 1, j, i + 1, j + 1, 1, 0]];
    for (const [ai, aj, bi, bj, di, dj] of edges) {
      if (K(i + di, j + dj)) continue;
      if (dj === -1 && j === 0) continue; // ridge line is covered by the ridge cap
      const A = id(ai, aj), B = id(bi, bj);
      const kA = km[A], kB = km[B];
      strip(top[A], top[B], bot[A], bot[B], uvs[A][0] + uvs[A][1], uvs[B][0] + uvs[B][1], kA, kB);
    }
  }
  const gS = new THREE.BufferGeometry();
  gS.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  gS.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  gS.setAttribute('kmask', new THREE.Float32BufferAttribute(sm, 4));
  gS.setIndex(si); gS.computeVertexNormals();
  // Hole rim points (for flames/embers) in local space.
  const rim = [];
  if (holeOn) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (!K(i, j)) continue;
    if ((!K(i, j - 1) && j > 0) || !K(i, j + 1) || !K(i - 1, j) || !K(i + 1, j)) { if (j < nv - 1 && i > 0 && i < nu - 1) rim.push(top[id(i, j)].clone()); }
  }
  return { geos: [gTop, gBot, gS], rim, H, slopeLen, Dv, Nn };
}

export function buildHut(o, rng0) {
  const rng = rngFrom(o.seed ?? 1);
  const w = o.w ?? 5.4, d = o.d ?? 3.9, wallH = o.wallH ?? 2.05, rise = o.rise ?? 2.5, ov = o.ov ?? 0.55, gov = 0.4;
  const burn = o.burning ?? 1, char = o.char ?? 0.5, gutted = !!o.gutted;
  const H = wallH + rise;
  const wood = [], daub = [], thatch = [];
  const out = { flames: [], smoke: [], glows: [], lights: [], sparks: [] };
  const wm = (base, emb = 0) => (t) => [Math.min(1, base + (rng.next() - 0.5) * 0.2 + t * 0.15), emb, 0, 1];
  const T = (a, b, r, extra = {}) => wood.push(timber(a, b, { r, r2: r * 0.92, rng, mask: wm(char * 0.8, extra.emb ?? 0), sides: 5, ...extra }));
  // ---- frame
  const hx = w / 2, hz = d / 2;
  const posts = [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz], [-w / 6, hz], [w / 6, hz], [-w / 6, -hz], [w / 6, -hz], [-hx, 0], [hx, 0]];
  const lostPost = gutted ? 2 : -1;
  posts.forEach(([x, z], i) => {
    if (i === lostPost) { T(V3(x, -0.1, z), V3(x + 0.05, 0.9, z), 0.12, { broken: 0.25, emb: 0.9 }); return; }
    const hTop = gutted && i % 3 === 0 ? wallH * (0.45 + rng.next() * 0.4) : wallH + 0.05;
    T(V3(x, -0.1, z), V3(x + (rng.next() - 0.5) * 0.06, hTop, z + (rng.next() - 0.5) * 0.06), 0.12, gutted && hTop < wallH ? { broken: 0.2, emb: 0.8 } : {});
  });
  // sills + plates
  for (const z of [-hz, hz]) { T(V3(-hx - 0.2, 0.14, z), V3(hx + 0.2, 0.14, z), 0.09); if (!gutted || z < 0) T(V3(-hx - 0.25, wallH, z), V3(hx + 0.25, wallH, z), 0.1); }
  for (const x of [-hx, hx]) { T(V3(x, 0.14, -hz - 0.2), V3(x, 0.14, hz + 0.2), 0.09); T(V3(x, wallH, -hz - 0.25), V3(x, wallH, hz + 0.25), 0.1); }
  // braces in the outer bays
  T(V3(-hx, 0.2, hz), V3(-w / 6, wallH - 0.1, hz), 0.06);
  T(V3(hx, 0.2, hz), V3(w / 6, wallH - 0.1, hz), 0.06);
  T(V3(-hx, 0.2, -hz), V3(-hx, wallH - 0.1, 0), 0.06);
  // gable trusses + ridge
  const holeSide = o.collapse > 0 ? (o.holeEnd ?? 1) : 0;
  for (const x of [-hx, hx]) {
    const broken = gutted || (holeSide !== 0 && Math.sign(x) === holeSide && o.collapse > 0.6);
    T(V3(x, wallH + 0.05, -hz - ov * 0.6), V3(x, broken ? H - 0.9 : H, 0), 0.085, broken ? { broken: 0.2, emb: 0.9 } : {});
    if (!broken) T(V3(x, wallH + 0.05, hz + ov * 0.6), V3(x, H, 0), 0.085);
    if (!gutted) T(V3(x, wallH, 0), V3(x, H - 0.05, 0), 0.07);
  }
  if (!gutted) T(V3(-hx - 0.5, H + 0.02, 0), V3(hx + (holeSide > 0 && o.collapse > 0.6 ? 0.2 : 0.5), H + 0.02, 0), 0.1);
  // common rafters (show through the hole)
  if (!gutted) for (let x = -hx + 0.7; x < hx - 0.3; x += 0.75) for (const s of [-1, 1]) {
    const inHole = o.collapse > 0 && s === 1 && Math.abs(x - (o.holeU ?? hx * 0.4)) < 0.9;
    if (inHole && rng.next() < 0.6) {
      // snapped rafter hanging into the hut
      T(V3(x, H - 0.1, 0.1), V3(x + 0.1, wallH + 0.3, hz * 0.55), 0.05, { broken: 0.15, emb: 1 });
      continue;
    }
    T(V3(x, H - 0.12, 0), V3(x, wallH - 0.15, s * (hz + ov * 0.8)), 0.05);
  }
  // ---- walls (daub panels between posts, 0.1 thick), front has the doorway + a burnt-through panel
  const soot = (t) => [smooth(0.3, 1.0, t) * 0.7 + 0.1, 0, 0, 1];
  const P = (x0, x1, y0, y1, z, rot = 0, mask = soot) => {
    const g = panel(Math.abs(x1 - x0) - 0.14, y1 - y0, 0.1, { mask: (t) => mask(t) });
    if (rot) { g.rotateY(rot); g.translate(z, (y0 + y1) / 2, (x0 + x1) / 2); } else g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
    daub.push(g);
  };
  if (!gutted) {
    P(-hx, -w / 6, 0.2, wallH, hz);                              // front left bay
    P(-w / 6, w / 6, 1.75, wallH, hz);                           // above the doorway
    P(w / 6, hx, 0.2, wallH * (0.45 + rng.next() * 0.2), hz, 0, (t) => [0.6 + t * 0.4, 0, 0, 1]);  // burnt-through
    // exposed wattle weave above the broken panel
    for (let y = wallH * 0.62; y < wallH - 0.1; y += 0.16) wood.push(timber(V3(w / 6 + 0.1, y, hz), V3(hx - 0.1, y + (rng.next() - 0.5) * 0.05, hz + 0.02), { r: 0.018, sides: 4, seg: 3, bow: 0.04, rng, mask: () => [0.9, rng.next() < 0.3 ? 1 : 0, 0, 1] }));
    for (let x = w / 6 + 0.25; x < hx - 0.1; x += 0.3) wood.push(timber(V3(x, wallH * 0.5, hz), V3(x, wallH - 0.05, hz), { r: 0.022, sides: 4, seg: 2, rng, mask: () => [0.95, 0.5, 0, 1] }));
    P(-hx, hx, 0.2, wallH, -hz);                                 // back
    P(-hz, 0, 0.2, wallH, -hx, Math.PI / 2); P(0, hz, 0.2, wallH, -hx, Math.PI / 2);
    P(-hz, 0, 0.2, wallH, hx, Math.PI / 2); P(0, hz, 0.2, wallH * 0.7, hx, Math.PI / 2);
    // gable triangles (daub) at both ends
    for (const x of [-hx, hx]) {
      if (holeSide !== 0 && Math.sign(x) === holeSide && o.collapse > 0.6) continue;
      const tri = new THREE.BufferGeometry();
      const pts = [0, wallH, -hz, 0, wallH, hz, 0, H - 0.12, 0];
      tri.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      tri.setAttribute('uv', new THREE.Float32BufferAttribute([-hz, wallH, hz, wallH, 0, H], 2));
      tri.setAttribute('kmask', new THREE.Float32BufferAttribute([0.5, 0, 0, 1, 0.5, 0, 0, 1, 0.9, 0, 0, 1], 4));
      tri.setIndex(x > 0 ? [0, 2, 1] : [0, 1, 2]);
      tri.computeVertexNormals();
      tri.translate(x, 0, 0);
      daub.push(tri);
    }
    // dark interior backdrop behind the doorway (reads as a deep burnt room with fire inside)
    const back = panel(w - 0.4, wallH, 0.05, { mask: () => [1, 0, 0, 1] }); back.translate(0, wallH / 2, -hz + 0.3); daub.push(back);
  }
  // ---- roof
  let rim = [];
  if (!gutted) {
    const hole = o.collapse > 0 ? { side: 1, u: o.holeU ?? hx * 0.4, v: o.holeV ?? 0.45, ru: 0.9 + o.collapse * 1.1, rv: 0.55 + o.collapse * 0.7 } : null;
    for (const side of [1, -1]) {
      const s = thatchSlope({ w, d, wallH, rise, ov, gov, hole, char }, rng, side);
      thatch.push(...s.geos);
      if (side === 1) rim = s.rim;
    }
    // ridge cap bundle
    const rp = [], rr = [];
    for (let i = 0; i <= 12; i++) { const x = -hx - gov + (i / 12) * (w + gov * 2); rp.push(V3(x, H + 0.1 + Math.sin(i * 1.7) * 0.02, 0)); rr.push(0.2 + Math.sin(i * 2.3) * 0.02); }
    thatch.push(tube(rp, rr, { sides: 7, rng, jitter: 0.12, mask: (t) => [smooth(0.55, 0.9, t) * (holeSide > 0 ? 0.8 : 0.2), 0, 0, 1] }));
  } else {
    // gutted: a few charred roof remnants
    T(V3(-hx, wallH, hz), V3(-hx * 0.2, H * 0.8, 0.2), 0.07, { broken: 0.2, emb: 1 });
    T(V3(hx * 0.3, 0.15, hz + 0.6), V3(hx * 0.9, wallH * 0.9, -hz * 0.3), 0.1, { emb: 0.6 });
  }
  // fallen beams at the base
  for (let i = 0; i < 3; i++) {
    const x = (rng.next() - 0.3) * w, z = hz + 0.4 + rng.next() * 0.9;
    T(V3(x, 0.08, z), V3(x + (rng.next() - 0.5) * 2.4, 0.1 + rng.next() * 0.5, z - 0.5 - rng.next()), 0.08 + rng.next() * 0.05, { emb: rng.next() < 0.5 ? 0.8 : 0 });
  }
  // ---- fire emitters (local space; transformed below)
  if (burn > 0) {
    const rimPts = rim.length ? rim : [V3(0, H - 0.4, hz * 0.3)];
    const nF = gutted ? 3 : Math.round(3 + burn * 5);
    for (let i = 0; i < nF; i++) {
      const p = rimPts[Math.floor(rng.next() * rimPts.length)];
      out.flames.push({ p: p.clone().add(V3(0, 0.05, 0.05)), h: (0.9 + rng.next() * 1.2) * (0.6 + burn * 0.5), I: 3 + rng.next() * 2 });
    }
    if (!gutted) {
      out.flames.push({ p: V3(-0.2, 0, -hz + 0.6), h: 1.4, I: 3.5 }, { p: V3(0.4, 0, -hz + 0.9), h: 1.0, I: 3 });   // inside, seen through the door
      out.glows.push({ p: V3(0, 0.9, hz + 0.1), s: 3.2, c: '#ff5a1a', I: 0.8 });
    }
    const c = rimPts.reduce((a, b) => a.add(b), V3()).multiplyScalar(1 / rimPts.length);
    out.glows.push({ p: c.clone().add(V3(0, 0.6, 0.2)), s: 4.5 + burn * 2, c: '#ff6a24', I: 0.7 });
    out.smoke.push({ p: c.clone().add(V3(0, 0.6, 0)), puffs: gutted ? 6 : 10, rise: gutted ? 7 : 11, size: [1.1, gutted ? 3.8 : 6.0], opacity: gutted ? 0.47 : 0.7, life: 7 });   // perf-1650 r3: was 10/18 puffs (S1 od p95 hot spot)
    out.sparks.push({ p: c.clone(), rate: gutted ? 10 : 22 });
    out.lights.push(c.clone().add(V3(0, 0.3, 1.2)));
  }
  // ---- assemble
  const grp = new THREE.Group(); grp.name = 'hut';
  const mats = o.mats;
  const add = (list, mat, name) => { const g = merge(list); if (!g) return; const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.name = name; grp.add(m); };
  add(wood, mats.wood, 'hutWood'); add(daub, mats.daub, 'hutDaub'); add(thatch, mats.thatch, 'hutThatch');
  grp.position.set(o.x, o.y ?? 0, o.z); grp.rotation.y = o.yaw ?? 0;
  grp.updateMatrixWorld(true);
  const toW = (p) => p.clone().applyMatrix4(grp.matrixWorld);
  for (const k of ['flames', 'smoke', 'glows', 'sparks']) for (const e of out[k]) e.p = toW(e.p);
  out.lights = out.lights.map(toW);
  out.group = grp;
  return out;
}
