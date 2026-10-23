// Blender-authored Ashen Wilds kit. One shared baked material; emissive cut edges
// use an opaque vertex weight, never an extra transparent layer or light.
import * as THREE from 'three';

export async function loadStage1Kit(game) {
  const [asset, metadata] = await Promise.all([
    game.assets.instance('env_stage1_kit', { cloneMaterials: false }),
    fetch('/assets/models/env_stage1_kit.json').then(r => {
      if (!r.ok) throw new Error(`stage1 kit metadata: ${r.status}`);
      return r.json();
    }),
  ]);
  if (asset.source !== 'glb') throw new Error('Blender stage1 kit is missing');
  const geometries = {};
  let material;
  asset.root.updateMatrixWorld(true);
  asset.root.traverse(o => {
    if (!o.isMesh) return;
    if (!material) {
      material = o.material.clone();
      material.name = 's1BakedVillage';
      material.transparent = false; material.opacity = 1;
      material.side = THREE.DoubleSide;
      material.vertexColors = true;
      material.roughness = .95;
      material.userData.prepassSafe = true; // attributes only; no displacement/discard
      material.map.anisotropy = 8;
      if (material.normalMap) material.normalMap.anisotropy = 8;
      const previous = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        previous.call(material, shader, renderer);
        shader.vertexShader = 'attribute float s1Ember; attribute float s1Warm; varying float vS1Ember; varying float vS1Warm;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS1Ember = s1Ember; vS1Warm = s1Warm;');
        shader.fragmentShader = 'varying float vS1Ember; varying float vS1Warm;\n' + shader.fragmentShader;
        // Porous carbon should stay matte beside a nearby flame. The baked
        // vertex tint supplies the same char transition as the roof albedo.
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
          #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
            float s1Carbon = 1.0 - smoothstep(.035, .24, max(vColor.r, max(vColor.g, vColor.b)));
            float s1Porosity = mix(1.0, .08, s1Carbon);
            material.specularColor *= s1Porosity;
            material.specularColorBlended *= s1Porosity;
            material.specularF90 *= s1Porosity;
          #endif`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(3.1, .24, .012) * vS1Ember + vec3(.19, .028, .003) * vS1Warm;`);
      };
      material.customProgramCacheKey = () => 's1BakedVillage-C2-r10-root-glow';
    }
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const c = g.getAttribute('color');
    const rgb = new Float32Array(c.count * 3), ember = new Float32Array(c.count);
    for (let i = 0; i < c.count; i++) {
      rgb.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
      ember[i] = c.itemSize === 4 ? c.getW(i) : 0;
    }
    const warm = new Float32Array(c.count), pos = g.getAttribute('position');
    const anchors = metadata.huts[o.name.replace('hut_', '')]?.flames || [];
    for (let i=0;i<c.count;i++) {
      let glow=0;
      for(const a of anchors) {
        const d=(pos.getX(i)-a[0])**2+(pos.getY(i)-a[1])**2+(pos.getZ(i)-a[2])**2;
        glow=Math.max(glow, Math.exp(-d/.22));
      }
      warm[i]=glow * (.50 + .50 * Math.min(1, Math.max(c.getX(i),c.getY(i),c.getZ(i))*3));
    }
    g.setAttribute('s1Warm', new THREE.BufferAttribute(warm, 1));
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    g.setAttribute('s1Ember', new THREE.BufferAttribute(ember, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    geometries[o.name] = g;
  });
  return { geometries, material, metadata };
}
