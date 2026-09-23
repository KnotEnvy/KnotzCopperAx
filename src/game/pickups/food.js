// Green food (roast meat): restores one life bar (16 HP), capped at the hero's 3 bars (DESIGN §7).
import * as THREE from 'three';

let proto = null;
function build() {
  if (!proto) {
    const meat = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: '#8a3a1a', roughness: 0.55, emissive: '#3a1000', emissiveIntensity: 0.4 }));
    meat.scale.set(1.3, 0.9, 1); meat.position.y = 0.14; meat.castShadow = true;
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), new THREE.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.6 }));
    bone.rotation.z = Math.PI / 2; bone.position.set(0.24, 0.14, 0);
    proto = new THREE.Group(); proto.add(meat, bone);
    proto.traverse((o) => { if (o.isMesh) { o.userData.sharedGeometry = true; o.userData.sharedMaterial = true; } });
  }
  return proto.clone();
}

export default {
  id: 'food',
  glint: '#8fff9a',
  score: 50,
  build,
  onCollect(game, hero) {
    if (hero.heal) hero.heal(16);
    if (game.session) game.session.addScore(hero.playerIndex, 50, 'food');
    return true;
  },
};
