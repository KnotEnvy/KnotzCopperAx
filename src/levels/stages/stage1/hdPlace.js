// HD r34 (HIGH detail only): place builder B's / C's HD pieces where the procedural Low versions stand.
// Each function returns null when the pieces it needs are missing; stage1.js then builds the Low version unchanged.
// All variation comes from High-only rngs (never the stage's main rng, whose sequence the Low path depends on).
import * as THREE from 'three';
import { timber, merge, rngFrom, V3 } from './geo.js';
import { terrainH } from './terrain.js';
import { PALISADE_Z } from './palisade.js';
import { groundZones } from './groundZones.js';
import { placeMatrix, instancePiece, instanceAll } from './hdKit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pieces = (kit, re) => kit.names(re).map((n) => kit.piece(n)).filter(Boolean);
const lowestTop = (pc) => Math.max(0.05, pc.box.max.y);

// ---------------------------------------------------------------- stones (scatterRocks' placements)
// Low kit stones are ~2 m across at s = 1 with the origin at their centre, sunk 0.16·s (≈ 57 % buried). HD stones sit
// on their ground-contact origin: match the Low footprint (2·s across), keep B's proportions within a small stretch, and
// seat them a little (deeper for the rubble islands, whose Low burial was .18-.45).
// D2: B's cool grey mineral read bluish under the dusk light (review): the per-instance tones are all warm now (≤ 1,
// multiplicative), and stoneMaterial() adds soot / earth toward the ground and soot / moss in the crevices.
const STONE_TONES = ['#f4ede2', '#e8dfd2', '#ded6c9', '#d6cbbd', '#e9ddcb', '#d4ccc0'].map((c) => new THREE.Color(c));

/** D2: High-only tone pass on B's stone atlas material (clone): earth / soot toward the ground contact (piece-local
 *  height: B's stones are 1 m nominal with the origin at ground contact) and soot / moss in the crevices (B's COLOR_0
 *  contact AO), per-instance mix. Every factor is ≤ 1: a hue/value shift by darkening, never an albedo lift. */
export function stoneMaterial(src) {
  const mat = src.clone();
  mat.name = (src.name || 'stones') + '|s1HdTone';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying float vS1Y; varying float vS1Ao; varying float vS1Seed;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vS1Y = position.y;
      #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
        vS1Ao = dot(color.rgb, vec3(.3333));
      #else
        vS1Ao = 1.0;
      #endif
      #ifdef USE_INSTANCING
        vS1Seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      #else
        vS1Seed = .5;
      #endif`);
    shader.fragmentShader = 'varying float vS1Y; varying float vS1Ao; varying float vS1Seed;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        float ground = 1.0 - smoothstep(.04, .30, vS1Y);
        float L = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        float crevice = max(1.0 - smoothstep(.40, .85, vS1Ao), 1.0 - smoothstep(.012, .05, L));
        vec3 earth = mix(vec3(.80, .69, .56), vec3(.60, .56, .52), step(.55, vS1Seed));   // clay earth | soot
        vec3 moss = mix(vec3(.62, .58, .54), vec3(.74, .78, .52), step(.62, fract(vS1Seed * 7.13))); // soot | moss
        diffuseColor.rgb *= vec3(1.0, .975, .93) * mix(vec3(1.0), earth, ground * .85) * mix(vec3(1.0), moss, crevice * .65);
      }`);
  };
  mat.customProgramCacheKey = () => 's1HdStoneTone-r34d2|' + (src.customProgramCacheKey ? src.customProgramCacheKey() : '');
  return mat;
}

export function placeStonesHd(ctx, kit, rocks, o = {}) {
  const gnd = o.ground || terrainH;
  const big = pieces(kit, /^stone_hd_\d+$/);
  if (!big.length) return null;
  const chipP = pieces(kit, /^chip_hd_\d+$/), chips = chipP.length ? chipP : big;
  const rng = rngFrom(7019);
  const lists = new Map();
  for (const p of rocks) {
    const chip = p.s < 0.18, pool = chip ? chips : big;
    const pc = pool[Math.floor(rng.next() * pool.length)];
    const w = Math.max(pc.size.x, pc.size.z) || 1, h = lowestTop(pc);
    // burial from the Low list (built on terrainH); seat on the real ground (D2: the HD lane surface where it exists)
    const buried = p.buried ?? (terrainH(p.x, p.z) - p.y) / p.s, g = gnd(p.x, p.z);
    const k = (2.0 * p.s) / w;
    const lowCrown = p.s * Math.max(0.2, 1.08 * (p.sy || 1) - 0.16 + 0.12); // visible Low crown (+ a little: HD stones read taller)
    // B's contract: match the footprint, keep the designed proportions (only a mild stretch toward the Low crown),
    // bury 8-22 % of the height (deeper for the Low rubble islands, whose burial was .18-.45 of s).
    // near verge (between the fighters and the camera): keep the Low crown so a tall B variant never hides feet
    const sy = k * clamp(lowCrown / (h * k), p.z > 2.9 ? 0.5 : 0.85, 1.15), sx = k * (0.6 + 0.4 * clamp(p.sx || 1, 0.65, 1.5)), sz = k;
    const sink = h * sy * Math.min(0.22, 0.1 + (rng.next() * 0.04) + Math.max(0, buried - 0.16) * 0.4);
    const m = placeMatrix(p.x, g - sink, p.z, p.yaw, [sx, sy, sz], (p.tx || 0) * 0.5, (rng.next() - 0.5) * 0.14);
    const c = STONE_TONES[Math.abs(Math.floor(p.x * 17 + p.z * 23)) % STONE_TONES.length];
    // far boulders (behind the hut rows, outside the fitted shadow frustum) go in their own non-casting set: one
    // InstancedMesh's bounds span every instance, so a mixed set sent all of them through the shadow pass
    // small stones (s < .3: a few pixels of shadow; B bakes contact AO into COLOR_0) do not cast either
    const far = !chip && (p.z < -18 || p.s < 0.3), key = `${pc.name}|${chip ? 'c' : far ? 'f' : 'n'}`;
    if (!lists.has(key)) lists.set(key, { pc, chip, far, m: [], c: [] });
    const L = lists.get(key); L.m.push(m); L.c.push(c);
  }
  const out = [];
  for (const L of lists.values()) out.push(...instancePiece(ctx.group, L.pc, L.m, { colors: L.c, castShadow: !L.chip && !L.far, name: L.chip ? 'gravel' : 'rocks', material: o.material })); // not x-chunked: chunks only add (shadow) draws
  return out;
}

// ---------------------------------------------------------------- dead trees (the `mid` / `far` placements)
const LOW_TREE_TOP = [7.0, 6.57, 8.32, 4.87], LOW_FAR_TOP = [6.06, 4.94]; // treeGeometry bbox tops (measured)
export function placeTreesHd(ctx, kit, mid, far) {
  const near = pieces(kit, /^tree_hd_\d+$/);
  if (!near.length) return null;
  const farP = pieces(kit, /^tree_far_hd_\d+$/), farPool = farP.length ? farP : near;
  const put = (list, pool, tops, cast, name) => {
    const by = new Map();
    for (const p of list) {
      const pc = pool[p.v % pool.length], top = tops[p.v % tops.length];
      const k = p.s * clamp(top / lowestTop(pc), 0.6, 1.6);
      if (!by.has(pc)) by.set(pc, []);
      by.get(pc).push(placeMatrix(p.x, p.y, p.z, p.yaw || 0, k, p.tilt || 0, 0));
    }
    const out = [];
    for (const [pc, m] of by) out.push(...instancePiece(ctx.group, pc, m, { castShadow: cast, name }));
    return out;
  };
  return [...put(mid, near, LOW_TREE_TOP, true, 'deadTrees'), ...put(far, farPool, LOW_FAR_TOP, false, 'farTrees')];
}

// ---------------------------------------------------------------- palisade + watchtower (buildPalisade's layout)
export function buildPalisadeHd(ctx, kit, fx, lightSpots) {
  const stakes = pieces(kit, /^stake_\d+$/), tower = kit.piece('watchtower');
  if (!stakes.length || !tower) return null;
  const rails = pieces(kit, /^rail_[a-z]$/), debris = kit.piece('breach_debris');
  const rng = rngFrom(3107);
  const list = [];
  const radiusOf = (pc) => Math.max(0.02, Math.min(pc.size.x, pc.size.z) / 2);
  const stake = (x, z, h, r, lean) => {
    const pc = stakes[Math.floor(rng.next() * stakes.length)];
    // B's contract: normalise each variant's height to the wanted one, bury the root .10-.25 m (Low: 0.3 m below)
    const bury = 0.1 + rng.next() * 0.15;
    const sy = (h - 0.3 + bury) / lowestTop(pc), sr = clamp(r / radiusOf(pc), 0.6, 1.6);
    // lean ±(2-7)° mostly sideways, a little toward/away from the camera; random yaw shows different split faces
    list.push({ name: pc.name, m: placeMatrix(x, terrainH(x, z) - bury, z, rng.next() * 6.28, [sr, sy, sr], (rng.next() - 0.5) * 0.07, lean) });
  };
  const railAlong = (pc, xa, xb, za, zb, y, roll) => {
    const L = Math.max(pc.size.x, pc.size.z), alongX = pc.size.x >= pc.size.z;
    const len = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(len / (L * 0.92)));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t;
      const span = (len / n) * 1.05 / L;
      const yaw = Math.atan2(-(zb - za), xb - xa) + (alongX ? 0 : Math.PI / 2) + (rng.next() - 0.5) * 0.04;
      list.push({ name: pc.name, m: placeMatrix(x, terrainH(x, z) + y + (rng.next() - 0.5) * 0.12, z, yaw, alongX ? [span, 1, 1] : [1, 1, span], 0, roll + (rng.next() - 0.5) * 0.05) });
    }
  };
  let x = -46;
  while (x < 112) {
    const segLen = 7 + rng.next() * 9, x1 = Math.min(112, x + segLen);
    const hBase = 3.1 + rng.next() * 1.0, segLean = (rng.next() - 0.5) * 0.06;
    // D2 (review: "densely, height ±25 %, lean ±6°"): tighter and thicker than D1's first placement, which read as a
    // sparse picket fence next to the Low wall at the game camera
    for (let sx = x; sx < x1; sx += 0.3 + rng.next() * 0.07) {
      const z = PALISADE_Z(sx) + (rng.next() - 0.5) * 0.14;
      stake(sx, z, hBase * (1 + (rng.next() - 0.5) * 0.5) + Math.sin(sx * 0.9) * 0.2, 0.15 + rng.next() * 0.08, segLean + (rng.next() - 0.5) * 0.15);
    }
    if (rails.length) for (const ry of [1.0, 2.5]) {
      const pc = rails[Math.floor(rng.next() * rails.length)];
      railAlong(pc, x, x1, PALISADE_Z(x) - 0.28, PALISADE_Z(x1) - 0.28, ry, 0);
    }
    // breach: debris (fallen stakes + stump), a fallen rail or two in front, smoulder at the stump
    const gap = 2.5 + rng.next() * 4.5, g0 = x1, g1 = x1 + gap;
    if (debris) for (let i = 0; i < 1 + (gap > 4.6 ? 1 : 0); i++) {
      const dx = g0 + gap * (0.25 + 0.5 * rng.next()), dz = PALISADE_Z(dx) + 0.3 + rng.next() * 0.6;
      const m = placeMatrix(dx, terrainH(dx, dz), dz, rng.next() * 6.28, 0.85 + rng.next() * 0.3);
      list.push({ name: debris.name, m });
      const top = new THREE.Vector3(0, debris.box.max.y * 0.75, 0).applyMatrix4(m);
      if (rng.next() < 0.35) fx.smoke([top.x, top.y, top.z], { puffs: 6, rise: 4, size: [0.5, 2], opacity: 0.3, life: 5, warm: 0.4 });
      if (rng.next() < 0.3) fx.flame([top.x, top.y - 0.05, top.z], { height: 0.5 + rng.next() * 0.4, intensity: 3.5 });
    }
    if (rails.length) for (let i = 0; i < 1 + Math.floor(rng.next() * 2); i++) {
      const pc = rails[Math.floor(rng.next() * rails.length)];
      const fxp = g0 + rng.next() * gap, z = PALISADE_Z(fxp) + 0.6 + rng.next() * 2.2, ang = (rng.next() - 0.5) * 1.6;
      const len = 2 + rng.next() * 2.2; // B's rails have their bottom face at the origin: seat it 2 cm into the ground
      const L = Math.max(pc.size.x, pc.size.z), alongX = pc.size.x >= pc.size.z, span = len / L;
      list.push({ name: pc.name, m: placeMatrix(fxp, terrainH(fxp, z) - 0.02, z, ang + (alongX ? 0 : Math.PI / 2), alongX ? [span, 1, 1] : [1, 1, span], 0, (rng.next() - 0.5) * 0.08) });
    }
    x = g1;
  }
  placeTowerHd(kit, tower, fx, lightSpots, rng, list, ctx.hdLook);
  // Like the Low palisade: no shadow casting (the key falls behind the wall; a 150 m caster set costs every frame).
  return instanceAll(ctx.group, kit, list, { castShadow: false, name: 'palisade', chunk: 32 }); // ≈ 2 of 5 stretches in view
}

// ---- watchtower at the Low spot (x 31), fire from its fx_flame_* empties
// F3 look (board r1, haiku: "the fire reads as stacked flat cards"): around every platform anchor two shorter tongues of
// unequal height (own rng: the board-1 tongues keep their sequence), a hotter low glow on the deck, a second, faster ember
// stream, and a hearth-light spot (hdLook.js pool) so the fire lights its own posts, ladder and deck.
function placeTowerHd(kit, tower, fx, lightSpots, rng, list, look = null) {
  const tx = 31, tz = PALISADE_Z(31) + 0.9, ty = terrainH(tx, tz);
  const tm = placeMatrix(tx, ty, tz, 0, 1);
  list.push({ name: tower.name, m: tm });
  const anchors = kit.anchors('watchtower', /^fx_flame/i).map((a) => a.clone().applyMatrix4(tm));
  let plat = 5.2;
  if (anchors.length) {
    plat = anchors.reduce((s, a) => s + a.y, 0) / anchors.length - ty;
    for (const a of anchors) fx.flame([a.x, a.y, a.z], { height: 1.2 + rng.next() * 1.4, intensity: 4 });
  } else for (let i = 0; i < 6; i++) fx.flame([tx - 0.8 + rng.next() * 1.8, ty + plat + 0.05, tz - 0.6 + rng.next() * 1.4], { height: 1.2 + rng.next() * 1.4, intensity: 4 });
  fx.glow([tx, ty + plat + 1.2, tz + 0.5], { size: 9, color: '#ff5a1a', intensity: 0.8 });
  fx.smoke([tx, ty + plat + 1.5, tz], { puffs: 16, rise: 16, size: [1.7, 8.8], opacity: 0.7, life: 11, drift: 0.9, warm: 0.7 });
  fx.sparks([tx, ty + plat + 0.6, tz], { count: 40, rise: 3.5, spread: 1.6, radius: 1.6 });
  lightSpots.push(V3(tx, ty + plat + 0.8, tz + 2));
  if (look && look.on) {
    const r2 = rngFrom(3119), src = anchors.length ? anchors : [V3(tx, ty + plat + 0.05, tz)];
    for (const a of src) for (let k = 0; k < 2; k++) {
      fx.flame([a.x + (r2.next() - 0.5) * 0.8, a.y - 0.04, a.z + (r2.next() - 0.5) * 0.5], { height: 0.55 + r2.next() * 0.75, intensity: 3.2, seed: r2.next() });
    }
    fx.glow([tx, ty + plat + 0.45, tz + 0.3], { size: 4.2, color: '#ff8a3a', intensity: 0.42, flicker: 0.22 });
    fx.sparks([tx, ty + plat + 1.0, tz], { count: 34, rise: 6, spread: 2.4, radius: 1.3, life: 3.4, size: 0.055 });
    look.spots.push({ p: V3(tx, ty + plat + 0.35, tz + 0.9), I: 1.25, range: 8.5, seed: 31 });
  }
}

// D2 (review: B's stakes are CONDITIONAL, the tower ships either way): the Low procedural stake wall with B's watchtower.
// The wall below is buildPalisade()'s stake / rail / breach loop verbatim (same rngFrom(31) sequence → the same wall as
// Low); the Low tower that follows it there is replaced by B's (own rng). Low's palisade.js itself is not touched.
export function buildPalisadeLowWallHd(ctx, kit, mats, fx, lightSpots) {
  const tower = kit.piece('watchtower');
  if (!tower) return null;
  const rng = rngFrom(31);
  const wood = [];
  const stake = (x, z, h, r, o = {}) => {
    const y0 = terrainH(x, z) - 0.3;
    const lx = (rng.next() - 0.5) * 0.08 + (o.lean || 0), lz = (rng.next() - 0.5) * 0.06;
    const top = V3(x + lx * h, y0 + h, z + lz * h);
    const broken = o.broken ?? (rng.next() < 0.1 || Math.sin(x * 1.4) + Math.sin(x * .6) > .9);
    if (broken) top.y -= h * (.12 + .2 * Math.abs(Math.sin(x * 1.7)));
    const charTop = o.char ?? (0.25 + rng.next() * 0.35);
    wood.push(timber(V3(x, y0, z), top, {
      r, r2: r * 0.9, rng, sides: 6, seg: 3, bow: 0.012, jitter: 0.14,
      sharpen: broken ? 0 : 0.3 + rng.next() * 0.15, broken: broken ? 0.18 : 0,
      mask: (t) => [Math.min(1, charTop + t * t * (broken ? 0.9 : 0.5)), broken ? t * t : 0, 0, 1],
    }));
    return { top, broken };
  };
  let x = -46;
  while (x < 112) {
    const segLen = 7 + rng.next() * 9;
    const x1 = Math.min(112, x + segLen);
    const hBase = 3.2 + rng.next() * 0.8;
    for (let sx = x; sx < x1; sx += 0.36 + rng.next() * 0.08) {
      const z = PALISADE_Z(sx) + (rng.next() - 0.5) * 0.12;
      stake(sx, z, hBase + (rng.next() - 0.5) * 0.9 + Math.sin(sx * 0.9) * 0.2, 0.12 + rng.next() * 0.07, { lean: (rng.next() - 0.5) * 0.06 });
    }
    for (const ry of [1.0, 2.5]) {
      const za = PALISADE_Z(x) - 0.28, zb = PALISADE_Z(x1) - 0.28;
      wood.push(timber(V3(x, terrainH(x, za) + ry, za), V3(x1, terrainH(x1, zb) + ry, zb), { r: 0.08, rng, seg: 5, bow: 0.01, mask: () => [0.3, 0, 0, 1] }));
    }
    const gap = 2.5 + rng.next() * 4.5;
    const g0 = x1, g1 = x1 + gap;
    for (let sx = g0 + 0.2; sx < g1 - 0.2; sx += 0.5 + rng.next() * 0.4) {
      const z = PALISADE_Z(sx);
      if (rng.next() < 0.7) {
        const s = stake(sx, z, 0.5 + rng.next() * 1.1, 0.14 + rng.next() * 0.05, { broken: true, char: 0.7 });
        if (rng.next() < 0.35) fx.smoke([s.top.x, s.top.y, s.top.z], { puffs: 6, rise: 4, size: [0.5, 2], opacity: 0.3, life: 5, warm: 0.4 });
        if (rng.next() < 0.3) fx.flame([s.top.x, s.top.y - 0.05, s.top.z], { height: 0.5 + rng.next() * 0.4, intensity: 3.5 });
      }
    }
    for (let i = 0; i < 2 + Math.floor(rng.next() * 3); i++) {
      const fxp = g0 + rng.next() * gap, z = PALISADE_Z(fxp) + 0.6 + rng.next() * 2.2;
      const len = 2 + rng.next() * 2.2, ang = (rng.next() - 0.5) * 1.6;
      const a = V3(fxp, terrainH(fxp, z) + 0.12, z), b = a.clone().add(V3(Math.cos(ang) * len, 0.05 + rng.next() * 0.4, Math.sin(ang) * len));
      wood.push(timber(a, b, { r: 0.15, rng, seg: 3, sharpen: rng.next() < 0.5 ? 0.3 : 0, mask: (t) => [0.6 + t * 0.3, rng.next() < 0.3 ? 0.8 : 0, 0, 1] }));
    }
    x = g1;
  }
  const m = new THREE.Mesh(merge(wood), mats.wood);
  m.castShadow = false; m.receiveShadow = true; m.name = 'palisade';
  ctx.group.add(m);
  const list = [];
  placeTowerHd(kit, tower, fx, lightSpots, rngFrom(3109), list, ctx.hdLook);
  return [m, ...instanceAll(ctx.group, kit, list, { castShadow: false, name: 'palisade' })];
}

// ---------------------------------------------------------------- wood props (buildWoodProps' stations)
// B's pieces at the procedural props' stations; stumps (smouldering) and the thin fallen straw stay procedural in one
// merged wood draw. Facing: B's pieces face +Z (toward the camera); the cart is turned broadside like the Low wreck.
export const PROP_YAW = { cart: Math.PI / 2 - 0.12 };
export function buildWoodPropsHd(ctx, kit, mats, fx, rocks = [], huts = []) {
  const need = ['cart', 'barrel_a', 'crate_a', 'fence_rail_a'];
  if (need.some((n) => !kit.piece(n))) return null;
  const has = (n) => !!kit.piece(n);
  const pick = (rng, names) => { const ok = names.filter(has); return ok[Math.floor(rng.next() * ok.length)]; };
  const rng = rngFrom(5309);
  const list = [], wood = [];
  const gnd = ctx.hdGround || terrainH; // D2: the HD lane surface where it exists
  const put = (name, x, z, yaw = 0, s = 1, tiltX = 0, tiltZ = 0, dy = 0) => { if (has(name)) list.push({ name, m: placeMatrix(x, gnd(x, z) + dy, z, yaw, s, tiltX, tiltZ) }); };
  // fences behind the belt (Low runs: x -18..2, 9..15, 33..45, 58..76) in broken runs
  const fenceRun = (x0, x1, z) => {
    const w = Math.max(0.8, kit.piece('fence_rail_a').size.x);
    for (let x = x0; x <= x1 - w * 0.5;) {
      const span = w * (0.92 + rng.next() * 0.16);
      if (rng.next() < 0.16) { x += span * (0.6 + rng.next() * 0.8); continue; } // a gap
      const r = rng.next(), name = r < 0.55 ? 'fence_rail_a' : r < 0.85 ? pick(rng, ['fence_rail_b', 'fence_rail_a']) : pick(rng, ['fence_rail_c', 'fence_rail_b', 'fence_rail_a']);
      put(name, x + span / 2, z + (rng.next() - 0.5) * 0.14, (rng.next() - 0.5) * 0.12 + (rng.next() < 0.12 ? Math.PI : 0), 1, (rng.next() - 0.5) * 0.06, (rng.next() - 0.5) * 0.1);
      x += span;
    }
  };
  fenceRun(-18, 2, -3.75); fenceRun(9, 15, -3.8); fenceRun(33, 45, -3.7); fenceRun(58, 76, -3.8);
  // wrecked cart at the roadside
  put('cart', 13.2, -4.9, PROP_YAW.cart);
  // barrels / crates near the huts and the cart (same stations as the Low props)
  put('barrel_a', 10.6, -4.3, rng.next() * 6.28);
  put(pick(rng, ['barrel_broken', 'barrel_b', 'barrel_a']), 11.3, -3.9, 0.4 + rng.next() * 0.6);
  put(pick(rng, ['barrel_b', 'barrel_a']), 45.5, -4.4, rng.next() * 6.28);
  put('crate_a', 46.3, -4.0, rng.next() * 0.8 - 0.4);
  put(pick(rng, ['crate_b', 'crate_a']), 7.8, -5.9, rng.next() * 0.8 - 0.4);
  // displaced cart remnants at two verge rock piles (Low: loose wheels)
  put('planks_pile', 24.0, 4.6, 0.3 + rng.next() * 0.5, 0.8); // near verge: low pieces only
  put(pick(rng, ['beam_fallen_b', 'beam_fallen_a']), 52.1, 4.7, 2.6 + rng.next() * 0.4, 0.7);
  // burnt stumps (a couple smoulder) — procedural, like Low
  for (const [x, z, sm] of [[-6, -5.5, 1], [21, -4.4, 0], [38, -5.2, 1], [52, 4.2, 0], [29, 4.8, 1]]) {
    const r = 0.25 + rng.next() * 0.15, h = 0.4 + rng.next() * 0.5;
    wood.push(timber(V3(x, gnd(x, z) - 0.1, z), V3(x + 0.05, gnd(x, z) + h, z), { r, r2: r * 0.9, rng, sides: 7, seg: 3, broken: 0.15, mask: (t) => [0.6 + t * 0.4, t > 0.8 ? 0.9 : 0, 0, 1] }));
    if (sm) fx.smoke([x, gnd(x, z) + h + 0.1, z], { puffs: 7, rise: 3.5, size: [0.4, 1.8], opacity: 0.3, life: 5, warm: 0.5 });
  }
  // collapsed rafters anchoring the near-verge firelight pools (groundFirelight's verge sources)
  for (const x of [-12, -2.5, 12.5, 25, 39, 53, 69, 84]) {
    for (let i = 0; i < 2; i++) {
      const px = x + (rng.next() - 0.5) * 1.4, z = 3.95 + rng.next() * 0.8;
      put(pick(rng, ['beam_fallen_a', 'beam_fallen_b']), px, z, (rng.next() - 0.5) * 1.1 + (i ? Math.PI : 0), 0.42 + rng.next() * 0.2, 0, (rng.next() - 0.5) * 0.06);
    }
  }
  // splintered planks around the near-verge stone piles and in front of each hut
  const piles = rocks.filter((p) => p.z <= 3.8 && p.z > 2.9 && p.s > 0.18).map((p) => [p.x, p.z, p.s]);
  for (const h of huts) piles.push([h.x, h.z + 3.2, 0.7]);
  for (const [cx, cz, sc] of piles) {
    if (rng.next() < 0.35) continue;
    put('planks_pile', cx + (rng.next() - 0.5) * 1.4, cz + (rng.next() - 0.5) * 0.6, rng.next() * 6.28, 0.55 + sc * 0.4);
  }
  // wreckage clusters at each screen's near corners: pot shards + planks; fallen reed straws stay procedural
  for (const [cx, cz] of [[1.2, 5.3], [8.0, 5.5], [20.2, 5.2], [27.7, 5.4], [40.3, 5.3], [47.5, 5.4]]) {
    put('pot_shards', cx + (rng.next() - 0.5) * 0.8, cz + (rng.next() - 0.5) * 0.4, rng.next() * 6.28, 0.9 + rng.next() * 0.3);
    if (rng.next() < 0.6) put('planks_pile', cx + 0.5 + (rng.next() - 0.5) * 0.8, cz + (rng.next() - 0.5) * 0.4, rng.next() * 6.28, 0.6 + rng.next() * 0.25);
    for (let i = 0; i < 12; i++) {
      const x = cx + 0.6 + (rng.next() - 0.5) * 0.5, z = cz + (rng.next() - 0.5) * 0.3;
      wood.push(timber(V3(x, gnd(x, z) + 0.025, z), V3(x + 0.3 + rng.next() * 0.35, gnd(x, z) + 0.04, z + (rng.next() - 0.5) * 0.3), { r: 0.009, rng, seg: 1, sides: 3, mask: () => [0.55, 0, 0, 1] }));
    }
  }
  for (let i = 0; i < 150; i++) {
    const x = -14 + rng.next() * 90, z = 3.0 + rng.next() * 3.5;
    if (rng.next() > groundZones(x, z).ash * 0.9) continue;
    const angle = rng.next() * 1.2 - 0.6;
    for (let j = 0; j < 5; j++) {
      const px = x + (rng.next() - 0.5) * 0.22, pz = z + (rng.next() - 0.5) * 0.16, y = gnd(px, pz) + 0.018, len = 0.16 + rng.next() * 0.35;
      wood.push(timber(V3(px, y, pz), V3(px + len * Math.cos(angle), y + 0.012, pz + len * Math.sin(angle)), { r: 0.009, rng, seg: 1, sides: 3, mask: () => [0.68, 0, 0, 1] }));
    }
  }
  // per-screen chunks (24 m): the stations span all three screens; one InstancedMesh per piece was never culled
  const out = instanceAll(ctx.group, kit, list, { name: 'woodPropsHd', chunk: 24 });
  const g = merge(wood);
  if (g) { const m = new THREE.Mesh(g, mats.wood); m.castShadow = true; m.receiveShadow = true; m.name = 'woodProps'; ctx.group.add(m); out.push(m); }
  return out;
}
