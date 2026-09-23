// Blue magic pot: +1 pot (tiers unlock at the hero's thresholds, DESIGN §2).
import * as THREE from 'three';

let proto = null;
function build() {
  if (!proto) {
    const pts = [[0, 0], [0.09, 0.01], [0.13, 0.08], [0.13, 0.16], [0.08, 0.24], [0.05, 0.28], [0.06, 0.33], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 14);
    const m = new THREE.MeshStandardMaterial({ color: '#2a5cff', roughness: 0.25, metalness: 0.1, emissive: '#1a50ff', emissiveIntensity: 1.6 });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = true;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 8), new THREE.MeshStandardMaterial({ color: '#8a6a40', roughness: 0.9 }));
    cork.position.y = 0.35;
    proto = new THREE.Group(); proto.add(mesh, cork);
    proto.traverse((o) => { if (o.isMesh) { o.userData.sharedGeometry = true; o.userData.sharedMaterial = true; } });
  }
  return proto.clone();
}

export default {
  id: 'pot',
  glint: '#8fc8ff',
  score: 100,
  build,
  onCollect(game, hero) {
    if (hero.addPots) hero.addPots(1);
    if (game.session) game.session.addScore(hero.playerIndex, 100, 'pot');
    return true;
  },
};
