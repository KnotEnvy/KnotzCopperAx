// Cinderwyrm fireball bodies (mounts agent; private helper of mount_fire.js — effect API lives in that file's header).
//   COMET  — the projectile in flight: closed hemispherical head + a licking, wobbling tail, shaped in the vertex shader.
//   BLAST  — the impact: a thin, TRANSPARENT-CENTRED shell of fire whose surface is pushed out into licking tongues and
//            eroded by the same flow-stretched fbm the breath cone uses. Its middle is nearly see-through (the struck foe
//            stays readable), the silhouette is dense flame that breaks into tongues, then dissolves in ~0.5 s. Smoke,
//            flash, embers, scorch and light are layered around it by mount_fire.js (`ballBurst`).
// Both are premultiplied 'over' single meshes (1 draw call each, never at the same time except a 0.1 s hand-off).
// COLOUR: a smooth analytic heat ramp (exponential red channel, power-law green/blue: C1-continuous, no piecewise kinks
// = no Mach bands) + interleaved-gradient-noise dither on the heat, so there are no posterised contour bands.
import * as THREE from 'three';
import { NOISE, FOG_ADDITIVE } from '../glsl.js';

const RAMP = /* glsl */`
float vfxIGN(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 fireRamp(float h) {
  h = clamp(h, 0.0, 1.0);
  return vec3(1.0 - exp(-4.4 * h), pow(h, 1.85), pow(h, 4.3) * 0.9);   // black-red → orange → yellow → cream-white
}
`;

// ---------------------------------------------------------------- COMET (in flight)
const COMET_VERT = /* glsl */`
uniform float uTime, uLen, uR, uSeed;
varying vec2 vUv;
varying float vFacing, vT;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  float x = position.x, ang = uv.y * 6.2831853;
  vec2 rad = position.yz;
  float s = x * uLen;
  float t = clamp((s - uR) / max(0.01, uLen - uR), 0.0, 1.0);
  float r = s < uR ? sqrt(max(0.0, uR * uR - (uR - s) * (uR - s))) : uR * pow(1.0 - t, 1.1);
  r *= 1.0 + (0.06 + 0.4 * t) * sin(s * 5.5 - uTime * 19.0 + ang * 2.0 + uSeed) + 0.18 * t * sin(s * 9.0 - uTime * 27.0 - ang * 3.0);
  vec3 p = vec3(s, rad * r);
  p.y += t * t * uR * 1.1 + sin(s * 3.2 - uTime * 13.0 + uSeed) * 0.12 * t;
  p.z += cos(s * 2.7 - uTime * 11.0) * 0.1 * t;
  vec3 nc = s < uR ? vec3(s - uR, rad * r) / max(0.001, uR) : vec3(0.0, rad);
  vT = t;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * normalize(nc));
  vFacing = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
  vec4 mvPosition = mv;
  #include <fog_vertex>
}`;
const COMET_FRAG = /* glsl */`
uniform float uTime, uK, uSeed, uI, uLen;
varying vec2 vUv;
varying float vFacing, vT;
#include <common>
#include <fog_pars_fragment>
${NOISE}
${RAMP}
void main() {
  float u = vT, f = vFacing, sx = vUv.x * uLen;
  float n1 = vfxFbm(vec2(sx * 1.4 - uTime * 4.8, vUv.y * 7.0) + uSeed);
  float n2 = vfxFbm(vec2(sx * 3.6 - uTime * 9.5, vUv.y * 13.0 + 5.0) + uSeed * 1.7);
  float n = clamp((n1 * 0.6 + n2 * 0.4 - 0.5) * 1.8 + 0.5, 0.0, 1.0);
  float dens = smoothstep(0.0, 0.22, f * 1.75 - (1.0 - n) * (0.5 + u * 2.0));
  float a = dens * uK;
  if (a < 0.004) discard;
  float heat = f * f * f * (1.2 - u * 1.6) + (n - 0.5) * 0.75 - (1.0 - dens) * 0.35;
  heat = clamp(heat + (vfxIGN(gl_FragCoord.xy) - 0.5) * 0.04, 0.0, 1.0);
  vec3 col = fireRamp(heat) * mix(0.4, 1.4, heat * heat) * uI;
  col *= mix(0.45, 1.0, smoothstep(0.15, 0.55, f));          // dark-red smouldering rim
  float occ = mix(0.95, 0.35, heat);
  gl_FragColor = vec4(col * a, a * occ);
  ${FOG_ADDITIVE}
}`;
let _cometGeo = null;
function cometGeo() {
  if (_cometGeo) return _cometGeo;
  const SX = 26, SA = 20, pos = [], uv = [], idx = [];
  for (let i = 0; i <= SX; i++) for (let j = 0; j <= SA; j++) {
    const x = Math.pow(i / SX, 1.55), a = (j / SA) * Math.PI * 2;   // rings bunched at the head
    pos.push(x, Math.cos(a), Math.sin(a)); uv.push(x, j / SA);
  }
  for (let i = 0; i < SX; i++) for (let j = 0; j < SA; j++) {
    const a = i * (SA + 1) + j, b = a + SA + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(1, 0, 0), 3);
  return (_cometGeo = g);
}

// ---------------------------------------------------------------- BLAST (impact)
const BLAST_VERT = /* glsl */`
uniform float uTime, uRb, uReach, uAge, uSeed;
varying vec3 vDir;
varying float vFacing, vTip;
#include <fog_pars_vertex>
${NOISE}
// Sparse peaks over the sphere (continuous: a linear map of the direction into a 2D noise domain) = flame tongues.
float tongueField(vec3 d, float seed) {
  float a = vfxNoise(d.xy * 2.7 + d.z * 1.9 + seed);
  float b = vfxNoise(d.yz * 3.9 - d.x * 1.4 + seed * 1.7 + 4.0);
  return clamp((a * 0.55 + b * 0.45 - 0.34) * 2.3, 0.0, 1.0);
}
void main() {
  vec3 d = normalize(position);
  vDir = d;
  float tg = tongueField(d, uSeed);
  tg = pow(tg, 1.6);                                             // fewer, sharper peaks
  float lump = 1.0 + 0.09 * sin(d.x * 5.0 + d.y * 3.0 + uTime * 6.0 + uSeed) + 0.06 * sin(d.z * 7.0 - d.y * 4.0 - uTime * 9.0);
  float lick = uReach * tg * (0.3 + 0.7 * smoothstep(0.0, 0.45, uAge));      // tongues lick OUTWARD as the blast ages
  vec3 p = d * (uRb * lump + lick);
  p.x *= 1.14; p.z *= 0.8;                                       // wider than deep: less shell in front of the foe
  p.y += (tg * 0.4 + 0.25) * uRb * uAge;                         // heat lift: tips curl upward
  vTip = tg;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * d);
  vFacing = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
  vec4 mvPosition = mv;
  #include <fog_vertex>
}`;
const BLAST_FRAG = /* glsl */`
uniform float uTime, uK, uSeed, uI, uAge, uCentre;
varying vec3 vDir;
varying float vFacing, vTip;
#include <common>
#include <fog_pars_fragment>
${NOISE}
${RAMP}
void main() {
  float f = vFacing, rim = 1.0 - f;
  vec3 d = vDir;
  // the breath cone's erosion: a slow broad layer + a fast fine layer racing upward over the surface
  // (licks: tall in y, narrow across the surface, scrolling upward)
  float n1 = vfxFbm(vec2(d.x * 3.6 + d.z * 3.1, d.y * 1.5 - uTime * 3.4) + uSeed);
  float n2 = vfxFbm(vec2(d.z * 8.5 - d.x * 5.2, d.y * 3.2 - uTime * 7.5) + uSeed * 1.7 + 3.0);
  float n = clamp((n1 * 0.55 + n2 * 0.45 - 0.5) * 2.0 + 0.5, 0.0, 1.0);
  // see-through middle, dense silhouette: the victim behind the blast's centre stays visible
  float shell = mix(uCentre, mix(0.85, 0.45, uAge), smoothstep(0.05, 0.9, rim));
  // erosion front sweeps in with age: the body breaks into separate tongues, the tips last longest
  float thr = mix(0.02, 0.92, pow(uAge, 0.9));                    // young: closed shell (no dark pin-holes in the glow)
  float dens = smoothstep(thr, thr + 0.15, n * 0.9 + vTip * 0.4);
  float a = dens * shell * uK;
  if (a < 0.004) discard;
  float life = 1.0 - uAge;
  float heat = pow(life, 1.3) * (0.4 + 0.65 * f) + (n - 0.5) * mix(0.3, 0.9, uAge) - vTip * 0.1;   // young = evenly white-hot, ages into streaky orange/red
  heat = clamp(heat + (vfxIGN(gl_FragCoord.xy) - 0.5) * 0.04, 0.0, 1.0);
  vec3 col = fireRamp(heat) * mix(0.5, 1.5, heat * heat) * uI;
  float occ = mix(0.38, 0.06, smoothstep(0.3, 0.85, heat)) * (0.25 + 0.75 * smoothstep(0.0, 0.6, uAge));   // soot darkening arrives with age          // hot = almost additive glow, cool edge = darker flame body
  gl_FragColor = vec4(col * a, a * occ);
  ${FOG_ADDITIVE}
}`;
let _blastGeo = null;
function blastGeo() {
  if (_blastGeo) return _blastGeo;
  const g = new THREE.SphereGeometry(1, 56, 34);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 3);
  return (_blastGeo = g);
}

// ---------------------------------------------------------------- meshes + lifecycle
export const FIREBALL_R = 0.38, FIREBALL_LEN = 2.5, BLAST_LIFE = 0.55;
const shader = (vertexShader, fragmentShader, uniforms, side) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, fog: true, transparent: true, depthWrite: false, side,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, uniforms]),
});
function makeBlast() {
  const m = new THREE.Mesh(blastGeo(), shader(BLAST_VERT, BLAST_FRAG, { uTime: { value: 0 }, uK: { value: 0 }, uSeed: { value: 0 }, uI: { value: 1 },
    uRb: { value: 0.3 }, uReach: { value: 0.6 }, uAge: { value: 0 }, uCentre: { value: 0.3 } }, THREE.DoubleSide));
  m.name = 'mount_fireblast'; m.frustumCulled = false; m.renderOrder = 17; m.castShadow = false; m.receiveShadow = false;
  m.onAfterRender = () => { if (!m.userData.live) m.visible = false; };
  return m;
}
/** A beast's fireball body (one per Cinderwyrm: one fireball in flight). Add it under the beast's body so stage prewarm
 *  links its program (it hides itself after its first draw); Fireball actors borrow it via fireballAttach(). The
 *  impact BLAST rides along as its child (same prewarm) until an impact hands it to the VFX group. */
export function makeFireballMesh() {
  const m = new THREE.Mesh(cometGeo(), shader(COMET_VERT, COMET_FRAG, { uTime: { value: 0 }, uK: { value: 0 }, uSeed: { value: 0 }, uI: { value: 1 },
    uLen: { value: FIREBALL_LEN }, uR: { value: FIREBALL_R } }, THREE.FrontSide));
  m.name = 'mount_fireball'; m.frustumCulled = false; m.renderOrder = 16; m.castShadow = false; m.receiveShadow = false;
  m.onAfterRender = () => { if (!m.userData.live) m.visible = false; };
  m.userData.seed = Math.random() * 10;
  const blast = makeBlast();
  blast.userData.seed = Math.random() * 10;
  m.userData.blast = blast; m.add(blast);
  return m;
}
/** Put the fireball body on `parent` (the projectile's world-aligned view) flying toward dir (+-1): head centre at the
 *  parent origin, tail streaming behind. fireballTick(mesh, time) animates it in flight. */
export function fireballAttach(mesh, parent, dir) {
  if (mesh.userData.home === undefined) mesh.userData.home = mesh.parent || null;      // where to park it between shots
  if (mesh.parent !== parent) { if (mesh.parent) mesh.parent.remove(mesh); parent.add(mesh); }
  const d = dir >= 0 ? 1 : -1, U = mesh.material.uniforms;
  mesh.position.set(d * FIREBALL_R, 0, 0); mesh.rotation.set(0, d > 0 ? Math.PI : 0, 0);
  U.uK.value = 1; U.uI.value = 1; U.uLen.value = FIREBALL_LEN; U.uSeed.value = mesh.userData.seed;
  mesh.visible = true; mesh.userData.live = true;
  mesh.userData.token = (mesh.userData.token | 0) + 1;
}
export function fireballTick(mesh, time) {
  const U = mesh.material.uniforms;
  U.uTime.value = time; U.uI.value = 1 + 0.12 * Math.sin(time * 37);
}
/** Back to the beast's body (hidden) so the projectile's view can be discarded without taking the mesh with it. */
function park(mesh, home) {
  if (home) home.add(mesh); else if (mesh.parent) mesh.parent.remove(mesh);
}
/** Park the body (projectile expired without an impact). */
export function fireballHide(mesh) {
  mesh.visible = false; mesh.userData.live = false; mesh.userData.token = (mesh.userData.token | 0) + 1;
  park(mesh, mesh.userData.home);
}
const _wp = new THREE.Vector3();
/** Impact at `c` ({x,y,z}, on the struck foe's near side): the comet flares and collapses in 0.1 s while the BLAST shell
 *  (transparent middle, tongues) takes over and burns out in BLAST_LIFE s. */
export function fireballExplode(vfx, comet, c, seed = 0) {
  comet.getWorldPosition(_wp);
  const q = comet.rotation.y, home = comet.userData.home;
  if (comet.parent) comet.parent.remove(comet);
  vfx.group.add(comet); comet.position.copy(_wp); comet.rotation.set(0, q, 0);
  const tokC = comet.userData.token, UC = comet.material.uniforms;
  comet.visible = true; comet.userData.live = true;
  vfx.emitter(0.1, (t) => {
    if (comet.userData.token !== tokC) return false;              // a new fireball took the body over
    UC.uTime.value = vfx.game.time || 0;
    UC.uK.value = 1 - t * t; UC.uLen.value = FIREBALL_LEN * (1 - 0.7 * t); UC.uI.value = 1.4 + 0.8 * t;
    if (t >= 0.999) { comet.visible = false; comet.userData.live = false; park(comet, home); }
    return true;
  });
  const B = comet.userData.blast;
  if (!B) return;
  if (B.parent) B.parent.remove(B);
  vfx.group.add(B); B.position.set(c.x, c.y, c.z);
  const tokB = B.userData.token = (B.userData.token | 0) + 1, U = B.material.uniforms;
  U.uSeed.value = seed || B.userData.seed; U.uAge.value = 0; U.uK.value = 1;
  B.visible = true; B.userData.live = true;
  vfx.emitter(BLAST_LIFE, (t) => {
    if (B.userData.token !== tokB) return false;
    const grow = 1 - Math.pow(1 - Math.min(1, t * 2.4), 3);
    U.uTime.value = vfx.game.time || 0;
    U.uAge.value = t;
    U.uRb.value = 0.26 + 0.32 * grow;
    U.uReach.value = 0.5;
    U.uCentre.value = 0.34 - 0.16 * t;                            // the middle thins out as it ages
    U.uI.value = 1.6 - 0.8 * t;
    U.uK.value = t < 0.6 ? 1 : Math.max(0, (1 - t) / 0.4);
    if (t >= 0.999) { B.visible = false; B.userData.live = false; park(B, comet); }
    return true;
  });
}
