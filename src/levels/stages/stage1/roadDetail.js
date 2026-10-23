// Packed, seamless eight-metre road tile: reflectance, relief, ash, live coal.
// CPU authoring happens once per stage load; both scales share one mipmapped map.
import * as THREE from 'three';
import { rngFrom } from './geo.js';
import { groundZones } from './groundZones.js';

function roadTile() {
  const N = 512, rng = rngFrom(717), data = new Float32Array(N * N * 4);
  const wrap = n => (n + N) % N;
  const noise = [];
  for (const size of [8, 32, 128]) {
    const values = Float32Array.from({ length: size * size }, () => rng.next());
    noise.push((x, y) => {
      x = x / N * size; y = y / N * size;
      const i = Math.floor(x), j = Math.floor(y);
      let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
      const at = (a, b) => values[((b + size) % size) * size + (a + size) % size];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v)
        + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    });
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4;
    const a = noise[0](x, y), b = noise[1](x, y), c = noise[2](x, y);
    const ash = Math.max(0, (a - .48) * 2.8);
    data[k] = .23 + b * .36 + c * .15 + ash * .18;
    data[k + 1] = .3 + b * .16 + c * .06;
    data[k + 2] = ash;
  }
  // All stamps wrap at the tile boundary. Different silhouettes and split faces
  // distinguish pale angular grit, compacted scuffs, and elongated char flakes.
  const stamp = (cx, cy, rx, ry, angle, kind) => {
    const ca = Math.cos(angle), sa = Math.sin(angle), R = Math.ceil(Math.max(rx, ry) + 2);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
      const d = kind === 1 ? Math.max(Math.abs(u + .09 * Math.sin(v * 8)), Math.abs(v) / Math.max(.12, .83 - .48 * u + .17 * Math.sin(u * 13 + cx)))
        : kind === 0 ? Math.max(Math.abs(u*.84+v*.27), Math.abs(v*.92-u*.15), Math.abs(u-v)*.68) : Math.hypot(u, v);
      if (d > 1) continue;
      const k = (wrap(Math.round(cy) + dy) * N + wrap(Math.round(cx) + dx)) * 4;
      const edge = Math.min(1, (1 - d) * 8), raised = Math.sqrt(Math.max(0, 1 - d * d));
      const tone = kind === 1 ? .20 + .13 * (u > .1) : kind === 2 ? .25 : .31 + .22 * (u + v < -.1) + .11*Math.sin(cx*7+cy*3);
      data[k] += (tone - data[k]) * edge;
      data[k + 1] += ((kind === 2 ? .24 : .43 + raised * .4) - data[k + 1]) * edge;
      data[k + 2] *= 1 - edge * .75;
      if (kind === 1 && rx > 11 && Math.abs(v) < .11 && u > -.7 && u < .45) data[k + 3] = .85;
    }
  };
  for (let i = 0; i < 390; i++) {
    const char = i % 23 === 0, r = 1.2 + Math.pow(rng.next(), 2) * (char ? 13 : 5);
    stamp(rng.next() * N, rng.next() * N, r, char ? 1.2 + rng.next() * 2 : r * (.45 + rng.next() * .4), rng.next() * 6.28, char ? 1 : 0);
  }
  // A few uneven char clusters replace the regular black confetti distribution.
  for (let i = 0; i < 9; i++) {
    const cx = rng.next() * N, cy = rng.next() * N, angle = rng.next() * 6.28;
    for (let j = 0; j < 5; j++) stamp(wrap(cx + (rng.next() - .5) * 42), wrap(cy + (rng.next() - .5) * 32),
      3 + rng.next() * 14, .8 + rng.next() * 2, angle + rng.next() * .5, 1);
  }
  // Broken heel/toe impressions, not a repeating line of identical boot symbols.
  for (let i = 0; i < 40; i++) {
    const x = rng.next() * N, y = rng.next() * N, a = (rng.next() - .5) * .8;
    stamp(x, y, 8 + rng.next() * 4, 4, a, 2);
    stamp(x - 13, y, 3, 3.5, a, 2);
  }
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = Math.round(THREE.MathUtils.clamp(data[i], 0, 1) * 255);
  const tex = new THREE.DataTexture(bytes, N, N);
  tex.name = 'stage1-packed-earth-char-ash-relief';
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter; tex.anisotropy = 1; tex.needsUpdate = true;
  return tex;
}

export function roadDetail(material) {
  const w = 1024, h = 256, bytes = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const z = groundZones(-40 + (i + .5) / w * 150, -28 + (j + .5) / h * 46);
    bytes.set([z.track, z.ash, z.char, z.clump].map(v => Math.round(v * 255)), (j * w + i) * 4);
  }
  const zones = new THREE.DataTexture(bytes, w, h);
  zones.generateMipmaps = true; zones.minFilter = THREE.LinearMipmapLinearFilter;
  zones.magFilter = THREE.LinearFilter; zones.needsUpdate = true;
  material.userData.prepassSafe = true; // fragment colour/normal only
  const tex = roadTile(), prev = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.uniforms.s1SoilMap = { value: tex };
    shader.uniforms.s1Zones = { value: zones };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D s1SoilMap;
uniform sampler2D s1Zones;
vec4 s1Soil; float s1Reflectance; float s1Ash;`)
      .replace('deb * 0.8 * kgRoad', 'deb * 0.22 * kgRoad')
      .replace('deb * 0.6 * (1.0 - kgRoad)', 'deb * 0.20 * (1.0 - kgRoad)')
      .replace('kgRut = exp(-rutD * rutD / 0.07) * kgRoad;',
        'kgRut = exp(-rutD * rutD / 0.07) * kgRoad * smoothstep(.30,.67,nF.r*.7+nM.b*.3);')
      .replace('crown * 0.45', 'crown * 0.20 * smoothstep(.3,.7,nF.r)')
      .replace('diffuseColor.rgb *= col;', `
  s1Soil = texture2D(s1SoilMap, p / 8.0);
  vec4 soilWide = texture2D(s1SoilMap, mat2(0.8, -0.6, 0.6, 0.8) * p / 19.7 + 0.37);
  // Relief and pigment continue through the bounced firelight, rather than
  // disappearing underneath an unmodulated emissive wash.
  s1Reflectance = clamp((s1Soil.r * 1.85 - 0.25) * (0.65 + soilWide.r * 0.65), 0.07, 1.35);
  float rutBreak = smoothstep(.29,.62,soilWide.b*.55+soilWide.r*.72);
  float track = exp(-pow(abs(p.y - 0.1 + sin(p.x * .23) * .19 + (soilWide.r-.5)*.65) - .86, 2.0) / .045) * rutBreak;
  s1Reflectance *= 1.0 - track * .48;
  vec4 zone = texture2D(s1Zones, (p + vec2(40.,28.)) / vec2(150.,46.));
  s1Ash = zone.g * (1.0 - zone.b*.75);
  // Quiet packed wheel bed, cool windblown ash and deeply scorched verge islands.
  float furrow = exp(-pow(p.y - 2.5 - sin(p.x*.29)*.17 - (soilWide.r-.5)*.7, 2.)/.035) * rutBreak;
  s1Reflectance *= (1.0 - zone.b * .69) * (1.0 - furrow * .45);
  col = mix(col, vec3(.105,.086,.072), zone.r * .55);
  col = mix(col, vec3(.15,.15,.165), zone.g * .72);
  col *= (1.0-zone.a*.42) * s1Reflectance;
  kgH -= furrow*.065;

  col = mix(col, vec3(.13, .12, .115) * s1Reflectance, s1Soil.b * .28);
  kgH += s1Soil.g * .07 - track * .045;
  diffuseColor.rgb *= col;`);
  };
  material.customProgramCacheKey = () => key.call(material) + '|s1RoadDetail-r12';
  material.addEventListener('dispose', () => { tex.dispose(); zones.dispose(); });
}
