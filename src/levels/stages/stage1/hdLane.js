// HD r34 (HIGH detail only): builder C's lane mesh (env_stage1_hdx_lane, world-placed: origin = world origin) on top of
// the Low terrain sheet. The lane's relief goes 8 cm below terrainH on the belt (20 cm off it), so the Low sheet would
// poke through its troughs: on High every Low terrain vertex inside the lane footprint is lowered (this build's own
// geometry; the Low terrain module is not touched): 8 cm at the edge (the lane's outer 0.5 m is feathered to terrainH
// exactly, so a sunk sheet loses the coplanar strip without any depth bias) to 0.45 m from 1 m inward. No polygon
// offset: with the depth prepass it printed thin straight dashes on the rut crowns (C's pass-2 review).
// The lane does NOT cast shadows: tried for trough self-shadowing (C's request) — no visible difference at 1:1 at the
// game camera (8 cm troughs vs the PCF footprint), so its 329k tris stay out of the shadow pass (D notes C6).
// The Low ground shader adds warm bounce pools from the burning huts (firelight.js). The lane material gets the same
// pools from a stage-local heat bake (same sources and falloff, no contact/ash channels: C's maps carry AO and ash).
import * as THREE from 'three';
import { fbm2, smooth } from './geo.js';

const SINK = 0.45; // m: below the lane's deepest authored relief (≤ 20 cm off the belt)

function heatTexture(huts) {
  const w = 512, h = 128, data = new Uint8Array(w * h * 4);
  const sources = huts.map((o) => [o.x, o.z + 4, 4.8, 9.5, o.burning]);
  for (const x of [-12, -2.5, 12.5, 25, 39, 53, 69, 84]) sources.push([x, 6.0, 2.7, 3.1, 0.52, true]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = -40 + ((i + 0.5) / w) * 150, z = -28 + ((j + 0.5) / h) * 46;
    const broad = fbm2(x * 0.34, z * 0.4, 81, 3);
    let heat = 0;
    for (const [sx, sz, rx, rz, strength, vergeOnly] of sources) {
      const d = ((x - sx) / rx) ** 2 + ((z - sz) / rz) ** 2;
      heat += Math.exp(-d * 1.2) * strength * (vergeOnly ? smooth(2.6, 4.0, z) : 1);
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

function laneMaterial(src, heat) {
  const mat = src.clone();
  mat.name = (src.name || 'lane') + '|s1HdLane';
  mat.userData.prepassSafe = true;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.s1HdHeat = { value: heat };
    shader.vertexShader = 'varying vec3 vS1HdW;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvS1HdW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'uniform sampler2D s1HdHeat; varying vec3 vS1HdW;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        // Same warm bounce as the Low ground (firelight.js): hut pools across the road, belt kept in its value range.
        float heat = texture2D(s1HdHeat, (vS1HdW.xz + vec2(40.0, 28.0)) / vec2(150.0, 46.0)).r;
        float nearGround = 1.0 - smoothstep(8.0, 20.0, -vS1HdW.z);
        float beltBalance = mix(.78, 1.0, smoothstep(2.2, 3.6, abs(vS1HdW.z)));
        // Low scales the bounce by the lane pigment (lum × 3.2, ≈ .25-.4 on its mud). C's clay is darker (mean linear
        // .046) by design (no pale ash carpet); a floor keeps the same hut light on it instead of losing the pools.
        float refl = max(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)) * 3.2, .28);
        totalEmissiveRadiance += vec3(0.48, 0.205, 0.075) * heat * heat * .90 * beltBalance * nearGround * refl;
      }`);
  };
  mat.customProgramCacheKey = () => 's1HdLane-r34|' + (src.customProgramCacheKey ? src.customProgramCacheKey() : '');
  mat.addEventListener('dispose', () => heat.dispose());
  return mat;
}

/** Add the HD lane; returns { mesh, footprint } or null when the file has no mesh. */
export function addLaneHd(ctx, kit, huts) {
  const meshes = [];
  kit.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return null;
  const heat = heatTexture(huts);
  const box = new THREE.Box3();
  kit.root.updateMatrixWorld(true);
  for (const m of meshes) {
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
    m.material = laneMaterial(m.material, heat);
    m.castShadow = false; m.receiveShadow = true; // see the header: casting is off (measured)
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
  return { meshes, footprint: [box.min.x, box.max.x, box.min.z, box.max.z] };
}
