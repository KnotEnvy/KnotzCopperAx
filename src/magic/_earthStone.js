// Earth spell surface and actor protection. Shared by the instanced rock fields; no extra draw calls.
import * as THREE from 'three';

let surface;
let authoredSurface;
export async function preloadStoneSurface() {
  if (!authoredSurface) authoredSurface = new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL || '/'}assets/textures/magic_earth_basalt.png`).then(map => {
    map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const bump = map.clone(); bump.colorSpace = THREE.NoColorSpace; bump.needsUpdate = true;
    const tex = stoneSurface(); tex.map.image = map.image; tex.map.needsUpdate = true;
    tex.bump.image = bump.image; tex.bump.needsUpdate = true;
  });
  return authoredSurface;
}
export function stoneSurface() {
  if (surface) return surface;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d'), image = g.createImageData(256, 256);
  const grainAt = (x, y) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967295;
  };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const grain = grainAt(x, y), mineral = grainAt(x >> 3, y >> 3);
    const v = 158 + (mineral - .5) * 12 + (grain - .5) * 32;
    const i = (y * 256 + x) * 4;
    image.data[i] = v * 1.05; image.data[i + 1] = v; image.data[i + 2] = v * 0.94; image.data[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  // A separate linear bump texture uses the same pixels (albedo remains sRGB).
  const bump = new THREE.CanvasTexture(canvas); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return (surface = { map, bump });
}

export function stoneMaterial(color, glow, veins, protect, basalt = false) {
  const tex = stoneSurface();
  const mat = new THREE.MeshStandardMaterial({ color, map: tex.map, bumpMap: tex.bump, bumpScale: basalt ? .025 : .055,
    roughness: 0.91, metalness: 0, flatShading: true, vertexColors: basalt,
    emissive: new THREE.Color(glow), emissiveMap: basalt ? null : veins, emissiveIntensity: 0,
    transparent: false, depthWrite: true });
  const heatGain = mat.userData.stoneHeatGain = { value: 1 };
  mat.onBeforeCompile = (shader) => {
    // Low rock-coloured fill preserves shaded stone during the spell's cinematic world-darkening.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.2;');
    if (basalt) {
      shader.uniforms.uStoneGain = heatGain;
      shader.vertexShader = 'attribute float aStoneHeat; attribute float aStoneEnergy; varying float vStoneHeat; varying float vStoneEnergy;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStoneHeat = aStoneHeat; vStoneEnergy = aStoneEnergy;');
      shader.fragmentShader = 'uniform float uStoneGain; varying float vStoneHeat; varying float vStoneEnergy;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float heat = vStoneHeat;
        vec3 stoneRadiance = mix(vec3(28.0, 5.5, .16), vec3(65.0, 33.0, 9.0), vStoneEnergy);
        totalEmissiveRadiance = stoneRadiance * heat * uStoneGain;
        // Warm mineral bevels immediately beside the recessed cores; part of the same stone draw.
        totalEmissiveRadiance += diffuseColor.rgb * vec3(.35, .12, .025) * (.3 + vStoneEnergy);
        totalEmissiveRadiance += vec3(.11, .025, .004) * sqrt(max(0.0, heat));`);
    }
    if (basalt) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= .60;');

  };
  mat.customProgramCacheKey = () => `earth_stone_c2_r9_${protect ? 'protected' : 'solid'}_${basalt ? 'basalt' : 'rock'}`;
  return mat;
}

// Placement uses actual camera depth. Rocks remain fully opaque: no alpha, masks or stipple.
// The actor box is deliberately broad enough for weapons, launched bodies and captain armour.
export function stoneSightlines(vfx) {
  const actors = [], v = new THREE.Vector3(), box = new THREE.Box3();
  const rock = {}, inv = new THREE.Matrix4();
  const rect = (b, out) => {
    out.x0 = out.y0 = out.near = Infinity; out.x1 = out.y1 = out.far = -Infinity;
    for (let j = 0; j < 8; j++) {
      v.set(j & 1 ? b.max.x : b.min.x, j & 2 ? b.max.y : b.min.y, j & 4 ? b.max.z : b.min.z).project(vfx.game.camera);
      out.x0 = Math.min(out.x0, v.x); out.x1 = Math.max(out.x1, v.x);
      out.y0 = Math.min(out.y0, v.y); out.y1 = Math.max(out.y1, v.y);
      out.near = Math.min(out.near, v.z); out.far = Math.max(out.far, v.z);
    }
  };
  let count = 0;
  return {
    prepare() {
      count = 0; vfx.game.camera.updateMatrixWorld(true);
      for (const a of vfx.game.world.actors) {
        if (a.removed || a.alive === false || !a.pos || !a.height || (a.team !== 'players' && a.team !== 'enemies') || a.kind === 'projectile' || a.kind === 'mount') continue;
        const h = a.height + (a.mountedOn ? a.mountedOn.saddleY || 1.2 : 0), w = Math.max(a.radius || .3, h * .32);
        box.min.set(a.pos.x - w, a.pos.y - .08, a.pos.z - .45);
        box.max.set(a.pos.x + w, a.pos.y + h + .18, a.pos.z + .45);
        const r = actors[count] || (actors[count] = {}); rect(box, r); r.box = r.box || new THREE.Box3(); r.box.copy(box); count++;
      }
    },
    blocked(geometry, matrix) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.copy(geometry.boundingBox).applyMatrix4(matrix); rect(box, rock);
      for (let j = 0; j < count; j++) {
        const a = actors[j];
        if (rock.x0 >= a.x1 || rock.x1 <= a.x0 || rock.y0 >= a.y1 || rock.y1 <= a.y0 || rock.near >= a.far) continue;
        // Sample rays through the overlapping actor silhouette against the stone's local bounds.
        // This distinguishes a tall crown behind a fighter from an actual foreground obstruction.
        inv.copy(matrix).invert();
        const bounds = geometry.boundingBox;
        for (let ix = 0; ix < 11; ix++) for (let iy = 0; iy < 15; iy++) {
          const sx = (ix + .5) / 11, sy = (iy + .5) / 15;
          const px = a.x0 + (a.x1 - a.x0) * sx, py = a.y0 + (a.y1 - a.y0) * sy;
          if (px < rock.x0 || px > rock.x1 || py < rock.y0 || py > rock.y1) continue;
          v.set(px, py, .5).unproject(vfx.game.camera);
          const ray = this.ray; ray.origin.copy(vfx.game.camera.position); ray.direction.copy(v).sub(ray.origin).normalize();
          const actorHit = ray.intersectBox(a.box, this.hitActor);
          if (!actorHit) continue;
          const distance = actorHit.distanceTo(ray.origin);
          ray.applyMatrix4(inv);
          const hit = ray.intersectBox(bounds, this.hitStone);
          if (hit && hit.applyMatrix4(matrix).distanceTo(vfx.game.camera.position) < distance - .08) return true;
        }
      }
      return false;
    },
    ray: new THREE.Ray(), hitActor: new THREE.Vector3(), hitStone: new THREE.Vector3(),
  };
}
