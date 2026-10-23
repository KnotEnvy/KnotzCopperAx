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
        vec3 stoneRadiance = mix(vec3(10.0, 1.9, .055), vec3(36.0, 25.0, 10.0), vStoneEnergy);
        totalEmissiveRadiance = stoneRadiance * heat * uStoneGain;
        // Warm mineral bevels immediately beside the recessed cores; part of the same stone draw.
        totalEmissiveRadiance += diffuseColor.rgb * vec3(.35, .12, .025) * (.3 + vStoneEnergy);
        totalEmissiveRadiance += vec3(.11, .025, .004) * sqrt(max(0.0, heat));`);
    }
    if (basalt) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= .60;');
    if (protect) {
      shader.vertexShader = 'attribute float aStoneOpacity; attribute vec4 aStoneProtect; attribute vec4 aStoneProtect1; attribute vec4 aStoneProtect2; attribute vec4 aStoneProtect3; varying float vStoneOpacity; varying vec4 vStoneProtect; varying vec4 vStoneProtect1; varying vec4 vStoneProtect2; varying vec4 vStoneProtect3; varying vec4 vStoneClip;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStoneOpacity = aStoneOpacity; vStoneProtect = aStoneProtect; vStoneProtect1 = aStoneProtect1; vStoneProtect2 = aStoneProtect2; vStoneProtect3 = aStoneProtect3;');
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vStoneClip = gl_Position;');
      shader.fragmentShader = `varying float vStoneOpacity; varying vec4 vStoneProtect; varying vec4 vStoneProtect1; varying vec4 vStoneProtect2; varying vec4 vStoneProtect3; varying vec4 vStoneClip;
        float stoneMask(vec2 p, vec4 r) {
          vec2 centre = (r.xy + r.zw) * 0.5, halfSize = max((r.zw - r.xy) * 0.5, vec2(0.0001));
          vec2 q = abs(p - centre) / halfSize;
          // Tapered silhouette: broad shoulders and tapered ends; feather spans the whole body edge.
          float width = mix(1.38, 1.12, smoothstep(.55, 1.15, q.y));
          float d = length(vec2(q.x / width, q.y / 1.55));
          return (1.0 - smoothstep(1.02, 1.48, d)) * step(0.0001, r.z - r.x);
        }\n` + shader.fragmentShader;
      // Four independent body masks, never the empty space between fighters. Solid stone writes depth;
      // fully protected pixels are discarded, so neither hidden rock nor its seams can bloom over a fighter.
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // gl_FragCoord reconstructed from the actual clip position stays correct under perspective.
        vec2 stoneScreen = vStoneClip.xy / vStoneClip.w;
        float stoneInside = max(max(stoneMask(stoneScreen, vStoneProtect), stoneMask(stoneScreen, vStoneProtect1)),
          max(stoneMask(stoneScreen, vStoneProtect2), stoneMask(stoneScreen, vStoneProtect3)));
        float stoneVisibility = mix(1.0, vStoneOpacity, stoneInside);
        // Stable interleaved-gradient dither, opaque survivors: no transparent depth-writing windows.
        float stoneNoise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        if (stoneNoise >= stoneVisibility) discard;`);
    }
  };
  mat.customProgramCacheKey = () => `earth_stone_c2_r1b_${protect ? 'protected' : 'solid'}_${basalt ? 'basalt' : 'rock'}`;
  return mat;
}

// Project logical body boxes (including launched actors). Only their separate local regions are cut out.
// The union rectangle is retained solely for the existing QA probe; it is never used to shade the column.
export function stoneSightlines(vfx) {
  const actors = [], v = new THREE.Vector3(), box = new THREE.Box3();
  const rock = { x0: 0, x1: 0, y0: 0, y1: 0, near: 0 };
  const rect = (b, out) => {
    out.x0 = out.y0 = out.near = Infinity; out.x1 = out.y1 = -Infinity;
    for (let j = 0; j < 8; j++) {
      v.set(j & 1 ? b.max.x : b.min.x, j & 2 ? b.max.y : b.min.y, j & 4 ? b.max.z : b.min.z).project(vfx.game.camera);
      out.x0 = Math.min(out.x0, v.x); out.x1 = Math.max(out.x1, v.x);
      out.y0 = Math.min(out.y0, v.y); out.y1 = Math.max(out.y1, v.y); out.near = Math.min(out.near, v.z);
    }
  };
  let count = 0;
  const protectRect = new Float32Array(4);
  const masks = new Float32Array(16);
  return {
    protectRect, masks, overlapArea: 0,
    prepare() {
      count = 0;
      for (const a of vfx.game.world.actors) {
        if (a.removed || a.alive === false || !a.pos || !a.height || (a.team !== 'players' && a.team !== 'enemies') || a.kind === 'projectile' || a.kind === 'mount') continue;
        const h = a.height + (a.mountedOn ? a.mountedOn.saddleY || 1.2 : 0), w = Math.max(a.radius || 0.3, h * 0.27);
        box.min.set(a.pos.x - w, a.pos.y - 0.1, a.pos.z - 0.4); box.max.set(a.pos.x + w, a.pos.y + h + 0.15, a.pos.z + 0.4);
        const r = actors[count] || (actors[count] = {}); rect(box, r); r.frontZ = box.max.z;
        r.priority = a.team === 'players' ? 0 : a.poise || a.kind === 'boss' || a.def?.boss ? 1 : 2; count++;
      }
      // Four silhouettes fit the vertex-attribute budget: the two heroes and two captains take priority.
      for (let i = 1; i < count; i++) for (let j = i; j > 0 && actors[j].priority < actors[j - 1].priority; j--)
        [actors[j], actors[j - 1]] = [actors[j - 1], actors[j]];
    },
    opacity(geometry, matrix) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.copy(geometry.boundingBox).applyMatrix4(matrix); rect(box, rock);
      protectRect[0] = protectRect[1] = Infinity; protectRect[2] = protectRect[3] = -Infinity;
      masks.fill(0); let maskCount = 0;
      this.overlapArea = 0;
      for (let j = 0; j < count; j++) {
        const a = actors[j];
        // Deep clusters have projecting joints and crowns. Conservatively protect every projected body overlap;
        // a root/corner depth shortcut missed the captain's lower body for two frames in the r7 preview.
        if (rock.x0 < a.x1 && rock.x1 > a.x0 && rock.y0 < a.y1 && rock.y1 > a.y0 && maskCount < 4) {
          masks.set([a.x0, a.y0, a.x1, a.y1], maskCount++ * 4);
          this.overlapArea += (Math.min(rock.x1, a.x1) - Math.max(rock.x0, a.x0)) * (Math.min(rock.y1, a.y1) - Math.max(rock.y0, a.y0));
          protectRect[0] = Math.min(protectRect[0], a.x0); protectRect[1] = Math.min(protectRect[1], a.y0);
          protectRect[2] = Math.max(protectRect[2], a.x1); protectRect[3] = Math.max(protectRect[3], a.y1);
        }
      }
      if (!maskCount) protectRect.fill(0);
      return maskCount ? .025 : 1;
    },
  };
}

// Same expected pixel coverage as the GPU silhouette/dither, for probes (never a whole-instance opacity).
export function stonePixelCoverage(masks, index, x, y, floor = .025) {
  let inside = 0;
  const smooth = (a, b, v) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (const mask of masks) {
    const j = index * 4, w = (mask[j + 2] - mask[j]) * .5, h = (mask[j + 3] - mask[j + 1]) * .5;
    if (w <= .00005 || h <= .00005) continue;
    const qx = Math.abs(x - (mask[j] + w)) / w, qy = Math.abs(y - (mask[j + 1] + h)) / h;
    const width = 1.38 + (1.12 - 1.38) * smooth(.55, 1.15, qy);
    const d = Math.hypot(qx / width, qy / 1.55);
    inside = Math.max(inside, 1 - smooth(1.02, 1.48, d));
  }
  return 1 + (floor - 1) * inside;
}
