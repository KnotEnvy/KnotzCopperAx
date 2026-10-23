// Thieves' Night — the campfire (bonus-camp r10). An authored layered fire instead of three flat cards:
//   · 14 flame quads in 4 roles — a dim red envelope, a fan of tongues of different height/width/phase, a pale core, quick small licks —
//     each with a soft, noise-eroded silhouette (no hard card edge), cylindrical billboards that sway with the shared wind;
//   · a bed of ~44 lumpy HDR coals (unlit, per-vertex ember glow + dark crust, flickering) between the charred logs;
//   · rising smoke, two sizes of embers, ground glow + the warm key lights.
// The flame/glow billboards share one `kFade` uniform (camp.js softens the fire if a fighter ever overlaps it on screen).
import * as THREE from 'three';
import { createFireKit } from '../../../render/fire.js';
import { shared, noiseTexture } from '../../../render/shaderlib.js';
import { Geo, M, rngFrom, vnoise } from './geo.js';

const FLAME_V = /* glsl */`
attribute vec4 iSeed;   // seed, intensity, speed, lean
attribute float iKind;  // 0 envelope · 1 tongue · 2 core · 3 lick
varying vec2 vUv; varying vec4 vSeed; varying float vKind;
uniform float kTime; uniform vec4 kWind;
void main() {
  vUv = uv; vSeed = iSeed; vKind = iKind;
  vec3 c = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz) * length(modelMatrix[1].xyz);
  vec3 toCam = cameraPosition - c; toCam.y = 0.0; toCam = normalize(toCam + vec3(1e-4, 0.0, 0.0));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
  float h = uv.y;
  float sway = sin(kTime * 2.6 * iSeed.z + iSeed.x * 20.0) * 0.07 + kWind.z * 0.16 + iSeed.w;
  vec3 wp = c + right * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy + vec3(kWind.x, 0.0, kWind.y) * sway * h * h * sy;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const FLAME_F = /* glsl */`
uniform sampler2D kNoise; uniform float kTime; uniform float kFade;
varying vec2 vUv; varying vec4 vSeed; varying float vKind;
vec3 ramp(float h, float kind) {
  vec3 c0 = vec3(0.50, 0.035, 0.008), c1 = vec3(1.0, 0.26, 0.03), c2 = vec3(1.0, 0.58, 0.10), c3 = vec3(1.0, 0.86, 0.48);
  if (kind < 0.5) { c1 = vec3(0.75, 0.12, 0.02); c2 = vec3(1.0, 0.34, 0.05); c3 = vec3(1.0, 0.55, 0.14); }          // envelope: redder, never white
  if (kind > 1.5 && kind < 2.5) { c1 = vec3(1.0, 0.45, 0.08); c2 = vec3(1.0, 0.78, 0.3); c3 = vec3(1.0, 0.96, 0.74); } // core: pale gold
  vec3 c = mix(c0, c1, smoothstep(0.06, 0.32, h));
  c = mix(c, c2, smoothstep(0.3, 0.58, h));
  return mix(c, c3, smoothstep(0.55, 0.92, h));
}
void main() {
  float s = vSeed.x, sp = vSeed.z;
  float x = (vUv.x - 0.5) * 2.0, y = vUv.y;
  float n1 = texture2D(kNoise, vec2(x * 0.35 + s * 5.3, y * 0.55 - kTime * 0.85 * sp)).r;
  float n2 = texture2D(kNoise, vec2(x * 0.8 - s * 2.1, y * 1.25 - kTime * 1.9 * sp)).g;
  float wob = (n1 - 0.5) * 1.05 * y + sin(kTime * (2.6 + s * 3.0) * sp + y * 4.5 + s * 30.0) * 0.14 * y;
  float prof = pow(max(1.0 - y, 0.0), 0.8) * (0.5 + 0.5 * smoothstep(0.0, 0.2, y));
  if (vKind > 2.5) prof = pow(max(1.0 - y, 0.0), 0.55) * smoothstep(0.0, 0.12, y);       // licks: thin, tapering
  float d = abs(x - wob) / max(prof, 0.02);
  float body = 1.0 - smoothstep(0.12, 1.0, d);                                            // very soft edge
  float heat = body * (1.0 - 0.8 * y) + (n2 - 0.35) * 0.9 * body * y * 0.8 + (n1 - 0.5) * 0.2 * body;
  heat *= 1.0 - smoothstep(0.88, 1.0, y);
  float a = smoothstep(0.05, 0.55, heat);
  vec3 col = ramp(heat, vKind);
  float I = vSeed.y * (0.85 + 0.3 * sin(kTime * (9.0 + s * 7.0) * sp + s * 40.0));
  vec3 o = col * I * a * kFade;
  gl_FragColor = vec4(min(o, vec3(30.0)), a * kFade);
}`;

// [kind, x, z, height, width, intensity, seed, speed, lean]
const FLAMES = [
  [0, 0.0, -0.06, 1.02, 1.5, 0.75, 0.11, 0.6, 0], [0, 0.06, 0.06, 0.82, 1.1, 0.7, 0.57, 0.75, 0.02],
  [1, 0.0, 0.0, 1.3, 0.62, 2.3, 0.23, 1.0, 0], [1, -0.22, 0.1, 0.92, 0.5, 2.4, 0.41, 1.15, -0.04], [1, 0.24, -0.02, 0.98, 0.52, 2.4, 0.66, 0.9, 0.04],
  [1, 0.09, 0.22, 0.66, 0.42, 2.2, 0.82, 1.3, 0.02], [1, -0.12, -0.2, 0.84, 0.46, 2.1, 0.07, 1.05, 0], [1, 0.32, 0.12, 0.52, 0.34, 2.0, 0.49, 1.4, 0.05],
  [2, 0.0, 0.05, 0.56, 0.44, 2.8, 0.94, 1.25, 0], [2, -0.1, 0.12, 0.36, 0.3, 2.4, 0.34, 1.5, 0],
  [3, -0.36, 0.0, 0.38, 0.2, 2.6, 0.18, 1.8, -0.05], [3, 0.38, 0.05, 0.34, 0.18, 2.5, 0.73, 2.0, 0.06], [3, 0.0, 0.3, 0.3, 0.17, 2.4, 0.61, 1.7, 0], [3, -0.2, -0.3, 0.34, 0.18, 2.5, 0.39, 1.9, 0],
];

export function buildCampfire({ group, quality = {}, at }) {
  const low = quality.name === 'low';
  noiseTexture();
  const F = [at.x, 0.1, at.z];
  const kFade = { value: 1 };

  // ---- flame quads (one instanced draw)
  const geo = new THREE.PlaneGeometry(1, 1, 1, 7); geo.translate(0, 0.5, 0);
  const seeds = new Float32Array(FLAMES.length * 4), kinds = new Float32Array(FLAMES.length);
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLAME_V, fragmentShader: FLAME_F, uniforms: { kTime: shared.uTime, kWind: shared.uWind, kNoise: shared.uNoise, kFade },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
  const flames = new THREE.InstancedMesh(geo, mat, FLAMES.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  FLAMES.forEach(([kind, x, z, h, w, I, sd, sp, lean], i) => {
    flames.setMatrixAt(i, m4.compose(p.set(x, 0, z), q, s.set(w, h, 1)));
    seeds.set([sd, I, sp, lean], i * 4); kinds[i] = kind;
  });
  geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  geo.setAttribute('iKind', new THREE.InstancedBufferAttribute(kinds, 1));
  flames.position.set(F[0], F[1], F[2]); flames.frustumCulled = false; flames.renderOrder = 4; flames.name = 'flames';
  group.add(flames);

  // ---- smoke, embers, glows (the shared kit; its flame() is not used)
  const fx = createFireKit({ quality });
  fx.smoke([F[0], 1.6, F[2]], { puffs: 16, rise: 9, spread: 1.4, size: [0.5, 3.2], life: 9, drift: 0.5, opacity: 0.12, warm: 0.3, dark: 0.6, seed: 4 });
  fx.glow([F[0], 0.6, F[2]], { size: 4.2, color: '#ff8a3a', intensity: 0.9, flicker: 0.25 });
  fx.glow([F[0], 0.18, F[2]], { size: 1.7, color: '#ff4a12', intensity: 1.1, flicker: 0.35 });
  fx.glow([-4.6, 0.8, -5.2], { size: 1.6, color: '#ffa050', intensity: 0.5, flicker: 0.12 });   // lantern inside the left tent
  fx.sparks([F[0], 0.5, F[2]], { count: low ? 20 : 40, life: 2.4, rise: 3.2, spread: 0.9, size: 0.06, radius: 0.5 });
  fx.sparks([F[0], 0.35, F[2]], { count: low ? 6 : 14, life: 3.8, rise: 2.0, spread: 1.4, size: 0.1, radius: 0.35 });     // fewer, bigger, slower drifters
  const fxObj = fx.build(); if (fxObj) group.add(fxObj);
  if (fxObj) for (const o of fxObj.children) {
    if (o.name !== 'fireGlow' || !o.material || !o.material.fragmentShader) continue;
    const fs = o.material.fragmentShader, end = fs.lastIndexOf('}');
    o.material.fragmentShader = 'uniform float kFade;\n' + fs.slice(0, end) + '  gl_FragColor *= kFade;\n}' + fs.slice(end + 1);
    o.material.uniforms.kFade = kFade;
  }

  // ---- coal bed: lumpy unlit coals — dark crust, hot cracks (HDR, so the bloom catches them), a few lone orange embers
  const CB = new Geo(), Rn = rngFrom(77);
  for (let i = 0; i < 46; i++) {
    const a = Rn() * Math.PI * 2, r = Math.sqrt(Rn()) * 0.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.92, rr = 0.04 + Rn() * 0.065, hot = 1 - r / 0.55;
    const seed = i * 3.1;
    CB.blob([x, 0.03 + rr * 0.35 + (1 - r) * 0.025, z], rr * (1 + Rn() * 0.4), rr * 0.7, rr * (1 + Rn() * 0.3), (u, v, pp) => {
      const crack = vnoise(pp[0] * 38 + seed, pp[1] * 38, pp[2] * 38);
      const glow = Math.max(0, Math.min(1, (crack - 0.46) * 4.2)) * (0.45 + 0.9 * hot) * (v > 0.2 ? 1 : 0.35);
      return [0.07 + 2.5 * glow, 0.035 + 0.78 * glow * glow, 0.02 + 0.1 * glow * glow * glow];
    }, M(0, 0, 0), { seg: 7, rings: 4, noise: 0.35, seed: i + 3, flatBottom: true });
  }
  const coalMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
  const coals = new THREE.Mesh(CB.build(), coalMat); coals.position.set(F[0], 0, F[2]); coals.name = 'camp_coals'; group.add(coals);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a10').multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true }));
  bed.rotation.x = -Math.PI / 2; bed.position.set(F[0], 0.032, F[2]); group.add(bed);

  const fire = new THREE.PointLight('#ff8c42', 0, 17, 1.6); fire.position.set(F[0], 1.05, F[2] + 0.2); group.add(fire);
  const bounce = new THREE.PointLight('#ff6a2a', 0, 9, 2); bounce.position.set(F[0], 0.35, F[2] + 1.6); group.add(bounce);

  return {
    fire, bounce, kFade,
    /** per tick: fl = flicker 0.7..1 · scale = fire size 0..1.5 */
    update(fl, scale) {
      fire.intensity = 34 * fl * scale; bounce.intensity = 7 * fl * scale;
      coalMat.color.setScalar((0.8 + 0.3 * fl) * Math.min(1, 0.35 + scale * 0.65));
      bed.material.opacity = 0.5 * fl * Math.min(1, scale);
      flames.visible = scale > 0.02; flames.scale.set(1, Math.max(0.35, 0.55 + 0.45 * scale), 1);
    },
  };
}
