// HD r34 F3 (Stage 1 fix round, HIGH detail only): light, fire and atmosphere for the High-detail set. Built by
// stage1/hd.js (imported only when ctx.detail === 'high'); nothing here exists on Low. Notes: docs/notes/hd-r34/stage1-fix.md.
//
// Board round 1 (docs/notes/hd-r34/stage1-board1.md): "dark set, fighters mid-brown on mid-brown with no rim, hut interiors
// near-black, one flat purple haze, no volumetric light, the watchtower fire reads as cards". All fixed by LIGHT here —
// never an albedo lift, never a hero / enemy / boss material, model or clip:
//  1. FIRE BACK LIGHT + ACTOR RIM: the lighting rig's back light (Lighting.rim, the only light from behind the action) is
//     warmer and stronger but kept near-horizontal, so it catches edges (fighters, props, grass tips) without washing the
//     ground (a higher one lifted the frame bottom 1.3-1.5 × Low and flattened the fire pools). The actor rim (character
//     light-rig uniforms — the values a stage's `lighting.character` sets) is wider, warmer and 30 % two-sided, so dark
//     armour separates from dark ground (a stronger, whiter rim outlined every strap on the bosses: cut paper).
//     Runtime light-rig values only: the next stage's lighting.apply() resets them (LevelDirector.load).
//  2. HEARTH LIGHTS: 2 pooled short-range point lights at the floor fires of the burning huts nearest the camera (Stage 1
//     already holds 6 point lights and ProgramGuard pads every stage to 8: more = a shader relink + a warning). Pooled by
//     distance to the camera focus with a short fade, never toggled visible (no program change). The HD hut material keeps
//     only 28 % of incident-light chroma (kit.js: keeps fire from painting the thatch pink), which turned firelit interiors
//     grey: on High it keeps 55 %, and a warm hearth-bounce term over the 4 nearest hearths (irradiance × albedo, N·L with
//     a little wrap, short falloff; not a scene light) lights interiors, door jambs and rafter undersides amber by light,
//     not by paint. The watchtower deck is a hearth spot too (hdPlace.js adds it).
//  3. HAZE LIGHT: soft additive halos in the haze above / behind each burning hut (the roofline silhouettes against lit
//     smoke instead of flat purple) and a warm glow in the belly of every smoke column (lit from below, drawn over the smoke).
//  4. FIELD UNDER THE FEET: the lane's fire bounce (hdLane.js heat bake) is a little stronger on the belt and forecourts
//     (mild on purpose: the fighters are lighter than the ground, a bright belt lowered their contrast — measured).
//  5. MATERIAL IDENTITY (props): B2's props atlas (Physical, roughness + specular maps) reflects the dusk sky at 0.5 instead
//     of the scene's 0.1 environment intensity (three.js applies scene.environmentIntensity unless the material has its own
//     envMap, so the scene environment is assigned to it and re-synced every frame: hdRender rebuilds the env after the
//     build). Plank tops, wheel rims and iron fittings catch a soft sky sheen; stones excluded (their cool cast was removed
//     on purpose by D2); same program (same env type), no wet glare.
// Test switch: &s1hdLook=live = the board-1 release look (none of the above; hdLane / hdPlace extras off too).
import * as THREE from 'three';
import { terrainH } from './terrain.js';
import { shared } from '../../../render/shaderlib.js';
import { charUniforms } from '../../../render/characterLook.js';

export const LOOK_DEFAULT = 'f3'; // shipped (F3 fix release); &s1hdLook=live renders the board-1 look (test switch)
export function lookMode() {
  const v = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('s1hdLook') : null;
  return v === 'live' || v === 'f3' ? v : LOOK_DEFAULT;
}

export const LOOK = {
  back: { color: '#ff7a3a', intensity: 1.1, dir: [0.3, 0.03, -1] }, // near-horizontal: edges, not a ground wash (stage: '#ff6a2a' .7 [.35, .06, -1])
  rim: { edge: 2.25, width: 2.0, base: 0.3, fresnel: 0.28, color: '#ffa870' }, // stage: edge 1.45, width 1.8, base 0, fresnel .16, '#ffc38b'
  // lane fire bounce: gain, belt share, reflectance floor, near-verge gain (board-1: .90, .78, .28, .90). Mild: the fighters
  // are lighter than the ground, so a much brighter belt lowered their contrast (b3: dLow fell; measured, F3 notes)
  // part B (F1 lane: darker, fewer pale accents): belt pools 1.5; the rafter pools sit on the near verge (hdLane VERGE_POOLS)
  laneHeat: [1.5, 0.9, 0.28, 0.90],
  // n = 2: Stage 1 already holds 6 point lights (2 stage pool + 3 VFX pop + 1 spell) and ProgramGuard pads every stage
  // to its 8-light budget (more = a relink + one '[perf] light budget' warning)
  hearth: { n: 2, color: '#ff8a3c', range: 6.5, intensity: 12, flicker: 0.22, fade: 3 },
  // hut-material hearth bounce over the 4 nearest hearths (× their cd; not a scene light), and the share of incident-light
  // chroma the HD hut material keeps (kit.js: .28 → fire light turned interiors grey)
  hutBounce: { color: '#ff9a50', gain: 0.55, radius: 6.0, wrap: 0.35, chroma: 0.55 },
  halo: { color: '#ff7a3a', intensity: 0.24, size: [15, 10], y: 4.6, back: -1.8 },
  propsEnv: { material: 's1HD_props_atlas', intensity: 0.5 },
  smokeGlow: { color: '#ff8a4a', intensity: 0.22, size: [3.2, 4.4] },
};

// ---------------------------------------------------------------- soft additive haze halos (one draw per layer)
const HALO_V = /* glsl */`
attribute vec4 iC;   // rgb (intensity-scaled), flicker
attribute vec4 iS;   // width, height, bottom fade share, seed
uniform float kTime;
varying vec2 vUv; varying vec3 vCol; varying float vBot;
void main() {
  vUv = uv;
  vec3 c = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float f = 1.0 - iC.w * (0.5 + 0.5 * sin(kTime * 6.1 + iS.w * 17.0) * sin(kTime * 3.7 + iS.w * 5.0));
  vCol = iC.rgb * f; vBot = iS.z;
  vec4 mv = viewMatrix * vec4(c, 1.0);
  mv.xy += position.xy * iS.xy;
  gl_Position = projectionMatrix * mv;
}`;
const HALO_F = /* glsl */`
varying vec2 vUv; varying vec3 vCol; varying float vBot;
void main() {
  vec2 d = (vUv - 0.5) * 2.0;
  float g = pow(max(1.0 - length(d), 0.0), 1.8);
  g *= smoothstep(-1.0, -1.0 + max(vBot, 1e-3) * 2.0, d.y); // fades out toward its bottom: no hard cut where it meets the ground
  gl_FragColor = vec4(min(vCol * g, vec3(8.0)), g);
}`;

function haloLayer(list, name, renderOrder) {
  if (!list.length) return null;
  const geo = new THREE.PlaneGeometry(1, 1);
  const C = new Float32Array(list.length * 4), S = new Float32Array(list.length * 4);
  const mat = new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, uniforms: { kTime: shared.uTime },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach((h, i) => {
    im.setMatrixAt(i, m.makeTranslation(h.p[0], h.p[1], h.p[2]));
    c.set(h.color).multiplyScalar(h.I);
    C.set([c.r, c.g, c.b, h.flicker ?? 0.1], i * 4); S.set([h.size[0], h.size[1], h.bottom ?? 0.4, h.seed ?? i * 0.37], i * 4);
  });
  geo.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4));
  geo.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4));
  im.frustumCulled = false; im.renderOrder = renderOrder; im.name = name;
  return im;
}

// hut-local → world (buildBakedHut: group at (x, terrainH − .04, z), rotation.y = yaw)
const hutPoint = (h, lx, ly, lz) => { const c = Math.cos(h.yaw || 0), s = Math.sin(h.yaw || 0); return new THREE.Vector3(h.x + lx * c + lz * s, terrainH(h.x, h.z) - 0.04 + ly, h.z - lx * s + lz * c); };

/** Build the look on High. huts = stage1 HUTS, kit = the loaded village kit (sidecar anchors), extraSpots = more hearth
 *  spots (the watchtower platform). Returns { update(dt, t, focusX), report } or null in 'live' mode. */
export function buildLookHd(ctx, { huts, kit, extraSpots = [] }) {
  if (lookMode() === 'live') return null;
  const game = ctx.game, L = game && game.renderer && game.renderer.lighting;
  const rep = { mode: 'f3' };
  // 1. back light + actor rim (runtime light-rig values; LevelDirector.load → lighting.apply resets them next stage)
  if (L) {
    L.rim.color.set(LOOK.back.color); L.rim.intensity = LOOK.back.intensity; L.rimDir.fromArray(LOOK.back.dir).normalize();
    rep.back = { ...LOOK.back };
  }
  const u = charUniforms;
  u.kRimEdge.value.x = LOOK.rim.edge; u.kRimEdge.value.y = LOOK.rim.width; u.kRimParams.value.w = LOOK.rim.base; u.kRimParams.value.x = LOOK.rim.fresnel;
  u.kRimColor.value.set(LOOK.rim.color);
  rep.rim = { ...LOOK.rim };

  // 2. hearth lights
  const spots = [];
  for (const h of huts) {
    if (!(h.burning > 0)) continue;
    const I = (h.gutted ? 0.7 : 1) * (0.55 + 0.45 * h.burning);
    const meta = kit && kit.metadata && kit.metadata.huts && kit.metadata.huts[h.seed];
    if (meta && Array.isArray(meta.firePit)) {
      // sidecar anchors (F2 hut_5 rework: huts.5.firePit, interiorLight[]): the hearth sits just above the pit; interior
      // anchors away from it feed only the hut bounce (no extra scene light)
      const fp = meta.firePit, hp = hutPoint(h, fp[0], fp[1] + 0.45, fp[2]);
      spots.push({ p: hp, I: Math.max(I, 0.9), x: h.x, seed: h.seed });
      for (const il of meta.interiorLight || []) {
        const q = hutPoint(h, il[0], il[1], il[2]);
        if (q.distanceTo(hp) > 0.5) spots.push({ p: q, I: 0.6, x: h.x + 0.01, seed: h.seed + 0.5, bounceOnly: true });
      }
      continue;
    }
    // at the floor fire (stage1 buildBakedHut: local (0, .45, 0) on the intact huts): walls get a gradient, not a flat wash
    spots.push({ p: hutPoint(h, 0, h.gutted ? 0.9 : 0.65, h.gutted ? -0.2 : (h.d || 3.9) * 0.1), I, x: h.x, seed: h.seed });
  }
  for (const s of extraSpots) spots.push({ p: s.p.clone ? s.p.clone() : new THREE.Vector3(...s.p), I: s.I ?? 1, x: (s.p.x ?? s.p[0]), seed: s.seed ?? 99, range: s.range });
  const H = LOOK.hearth, lights = [];
  const lightSpots = spots.filter((s) => !s.bounceOnly);
  for (let i = 0; i < Math.min(H.n, lightSpots.length); i++) {
    const l = new THREE.PointLight(H.color, 0, H.range, 2); l.name = 's1HdHearth'; l.castShadow = false;
    l.userData.spot = null; l.userData.k = 0; ctx.group.add(l); lights.push(l);
  }
  rep.hearth = { lights: lights.length, spots: lightSpots.length, bounceOnly: spots.length - lightSpots.length };
  // 2b. the same pool as a warm bounce term in the HD hut materials (bypasses their 28 %-chroma clamp, see the header)
  const HB = LOOK.hutBounce, hU = {
    s1HdHearthP: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
    s1HdHearthC: { value: new THREE.Color(HB.color) },
    s1HdHearthK: { value: new THREE.Vector4(HB.gain, HB.radius, HB.wrap, 0) },
  };
  rep.hutBounce = [kit && kit.material, kit && kit.strawMaterial].filter(Boolean).map((m) => hearthBounce(m, hU, HB.chroma)).filter(Boolean).length;
  rep.hutBounceK = { ...HB };
  if (game) game.hdStage1LookU = hU; // test handle (runtime tuning from capture scenarios)

  // 3a. haze halos behind burning huts + smoke-belly glows
  const halos = [], bellies = [];
  for (const h of huts) {
    if (!(h.burning > 0)) continue;
    const b = h.burning, top = hutPoint(h, 0, LOOK.halo.y, LOOK.halo.back);
    halos.push({ p: top.toArray(), size: [LOOK.halo.size[0] * (0.8 + 0.3 * b), LOOK.halo.size[1] * (0.8 + 0.3 * b)], color: LOOK.halo.color, I: LOOK.halo.intensity * b, flicker: 0.07, bottom: 0.55, seed: h.seed * 0.13 });
    const meta = kit && kit.metadata && kit.metadata.huts && kit.metadata.huts[h.seed];
    const smoke = (meta && meta.smoke) || [];
    for (const s of smoke) {
      const p = hutPoint(h, s[0], s[1], s[2]);
      bellies.push({ p: [p.x + 0.1, p.y + 2.2, p.z + 0.15], size: LOOK.smokeGlow.size, color: LOOK.smokeGlow.color, I: LOOK.smokeGlow.intensity * (0.4 + 0.6 * b), flicker: 0.18, bottom: 0.3, seed: h.seed * 0.71 });
    }
  }
  const hl = haloLayer(halos, 's1HdHaloBack', 4); if (hl) ctx.group.add(hl);
  const bl = haloLayer(bellies, 's1HdSmokeBelly', 8); if (bl) ctx.group.add(bl);
  rep.halos = halos.length; rep.bellies = bellies.length;

  // 5. props sky sheen (see the header)
  const envMats = new Set();
  ctx.group.traverse((o) => { const m = o.isMesh && o.material; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && m.name === LOOK.propsEnv.material) envMats.add(m); });
  for (const m of envMats) m.envMapIntensity = LOOK.propsEnv.intensity;
  rep.propsEnv = { materials: envMats.size, intensity: LOOK.propsEnv.intensity };
  const scene = game && game.renderer && game.renderer.scene;

  let t0 = 0;
  const update = (dt, t, fx) => {
    t0 += dt || 0;
    if (scene) for (const m of envMats) if (m.envMap !== scene.environment) m.envMap = scene.environment; // same env type → same program
    // the n spots nearest the focus; a light keeps its spot while it stays in that set, else fades out and moves
    const want = lightSpots.slice().sort((a, b) => Math.abs(a.x - fx) - Math.abs(b.x - fx)).slice(0, lights.length);
    const taken = new Set(lights.map((l) => l.userData.spot).filter((s) => s && want.includes(s)));
    for (const l of lights) {
      const ud = l.userData;
      if (ud.spot && !want.includes(ud.spot)) { ud.k = Math.max(0, ud.k - (dt || 0) * H.fade); if (ud.k <= 0) ud.spot = null; }
      if (!ud.spot) { const s = want.find((w) => !taken.has(w)); if (s) { ud.spot = s; taken.add(s); l.position.copy(s.p); l.distance = s.range || H.range; } }
      else if (want.includes(ud.spot)) ud.k = Math.min(1, ud.k + (dt || 0) * H.fade);
      const s = ud.spot; if (!s) { l.intensity = 0; continue; }
      const ph = s.seed * 1.7;
      const fl = 1 - H.flicker * (0.5 + 0.5 * Math.sin(t0 * 8.7 + ph) * Math.sin(t0 * 4.9 + ph * 2.3)) - 0.06 * Math.sin(t0 * 21.0 + ph * 5);
      l.intensity = H.intensity * s.I * fl * ud.k;
    }
    // hut bounce: the 4 nearest hearths (off-screen beyond the 2nd, so no fade needed), same flicker as the lights
    const near4 = spots.slice().sort((a, b) => Math.abs(a.x - fx) - Math.abs(b.x - fx));
    for (let i = 0; i < 4; i++) {
      const s = near4[i], P = hU.s1HdHearthP.value[i];
      if (!s) { P.set(0, -100, 0, 0); continue; }
      const ph = s.seed * 1.7;
      const fl = 1 - H.flicker * (0.5 + 0.5 * Math.sin(t0 * 8.7 + ph) * Math.sin(t0 * 4.9 + ph * 2.3)) - 0.06 * Math.sin(t0 * 21.0 + ph * 5);
      P.set(s.p.x, s.p.y, s.p.z, H.intensity * s.I * fl);
    }
  };
  // the first frame of a stage is fully lit (no fade-in from black behind the curtain)
  for (let i = 0; i < 3; i++) update(1, 0, game && game.cameraRig ? game.cameraRig.focus.x : 0);
  return { update, report: rep, uniforms: hU };
}

/** High-only hearth bounce in a village-kit material (chained after kit.js's own onBeforeCompile; one extra program key). */
function hearthBounce(mat, U, chroma) {
  if (!mat || mat.userData.s1HdHearth) return false;
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prev) prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, U);
    const tok = '#include <emissivemap_fragment>';
    if (!shader.fragmentShader.includes(tok)) { mat.userData.s1HdHearth = 'no emissive hook'; return; }
    mat.userData.s1HdHearth = 'compiled';
    const clamp = 'min(s1Irradiance, vec3(3.0)), .28)';
    if (shader.fragmentShader.includes(clamp)) { shader.fragmentShader = shader.fragmentShader.replace(clamp, `min(s1Irradiance, vec3(3.0)), ${chroma.toFixed(3)})`); mat.userData.s1HdChroma = chroma; }
    shader.fragmentShader = 'uniform vec4 s1HdHearthP[4]; uniform vec3 s1HdHearthC; uniform vec4 s1HdHearthK;\n' + shader.fragmentShader.replace(tok, `${tok}
      {
        // F3: warm hearth bounce (the pooled hearth lights' positions / candela), full hue, irradiance × albedo
        vec3 s1hP = -vViewPosition; float s1hA = 0.0;
        for (int i = 0; i < 4; i++) {
          vec4 hp = s1HdHearthP[i];
          if (hp.w <= 0.0) continue;
          vec3 lv = (viewMatrix * vec4(hp.xyz, 1.0)).xyz - s1hP;
          float d2 = max(dot(lv, lv), 1e-4);
          float win = clamp(1.0 - d2 / (s1HdHearthK.y * s1HdHearthK.y), 0.0, 1.0);
          float ndl = clamp((dot(normal, lv * inversesqrt(d2)) + s1HdHearthK.z) / (1.0 + s1HdHearthK.z), 0.0, 1.0);
          s1hA += hp.w / (d2 + 1.0) * win * win * ndl;
        }
        totalEmissiveRadiance += diffuseColor.rgb * s1HdHearthC * s1hA * s1HdHearthK.x;
      }`);
  };
  mat.customProgramCacheKey = () => (key ? key.call(mat) : '') + '|s1HdHearth-f3c' + chroma;
  mat.userData.s1HdHearth = true;
  mat.needsUpdate = true;
  return true;
}
