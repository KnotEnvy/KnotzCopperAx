// Soft contact ("blob") shadow under actors. Grounds characters in addition to the real shadow map,
// shrinks/fades as the actor rises. Shared geometry + material; one draw call per actor.
import * as THREE from 'three';
import { radialTexture } from '../assets/proceduralTextures.js';

let geo = null, mat = null;

export function createContactShadow(radius = 0.45, opacity = 0.55) {
  if (!geo) {
    geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    mat = new THREE.MeshBasicMaterial({
      map: radialTexture({ size: 128, inner: 0.0, outer: 1, power: 1.8, color: '0,0,0' }),
      transparent: true, depthWrite: false, opacity: 1, color: 0x000000,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  }
  const m = new THREE.Mesh(geo, mat.clone());
  m.material.opacity = opacity;
  m.userData.baseOpacity = opacity;
  m.userData.radius = radius;
  m.scale.setScalar(radius * 2.6);
  m.renderOrder = -1;
  m.name = 'contactShadow';
  return m;
}

/** Update blob for actor height above ground (metres). */
export function updateContactShadow(m, heightAboveGround) {
  const k = 1 / (1 + Math.max(0, heightAboveGround) * 0.55);
  m.position.y = -heightAboveGround + 0.015;
  m.scale.setScalar(m.userData.radius * 2.6 * (0.55 + 0.45 * k));
  m.material.opacity = m.userData.baseOpacity * k;
}
