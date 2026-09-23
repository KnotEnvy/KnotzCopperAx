// Cluckhorn: bipedal beaked beast with a spiked club-tail (the chicken-leg analogue). Procedural placeholder
// body + procedural gait until the mounts specialist ships a rigged GLB and riding.
import * as THREE from 'three';

function mat(color, rough = 0.7, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }

export default {
  id: 'cluckhorn',
  name: 'Cluckhorn',
  hp: 40,
  speed: 5.5,
  height: 2.0,
  radius: 0.65,
  attacks: {
    tail_whip: { startup: 10, active: 8, recovery: 18, hits: [{ box: { x: 0, y: 0.3, w: 3.2, h: 1.2, d: 1.2 }, damage: 10, knockdown: true, knockback: 5, launch: 4, hitstop: 8, level: 'heavy' }] },
  },
  create(game, opts, { Mount, def }) {
    const m = new Mount(game, def, opts);
    const g = new THREE.Group();
    const hide = mat('#8a7a5a', 0.8), belly = mat('#c9b48a', 0.8), beak = mat('#d8b048', 0.45), horn = mat('#e8dcc0', 0.5), spike = mat('#6a6a70', 0.35, 0.8), dark = mat('#161010', 0.4);
    const sphere = (r, sx, sy, sz, mt) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mt); x.scale.set(sx, sy, sz); x.castShadow = true; return x; };
    const body = sphere(0.55, 1.5, 1.0, 1.0, hide); body.position.set(0, 1.35, 0); g.add(body);
    const chest = sphere(0.42, 1.0, 1.0, 1.0, belly); chest.position.set(0, 1.28, 0.45); g.add(chest);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.8, 12), hide); neck.position.set(0, 1.85, 0.62); neck.rotation.x = 0.5; neck.castShadow = true; g.add(neck);
    const head = sphere(0.24, 1.0, 0.9, 1.2, hide); head.position.set(0, 2.25, 0.85); g.add(head);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 10), beak); bk.rotation.x = Math.PI / 2; bk.position.set(0, 2.18, 1.15); g.add(bk);
    for (const s of [1, -1]) { const e = sphere(0.035, 1, 1, 1, dark); e.position.set(s * 0.14, 2.3, 1.0); g.add(e); const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 8), horn); h.position.set(s * 0.12, 2.5, 0.78); h.rotation.x = -0.6; g.add(h); }
    const tail = new THREE.Group(); tail.position.set(0, 1.35, -0.75); g.add(tail);
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 1.0, 10), hide); t1.rotation.x = Math.PI / 2 + 0.3; t1.position.z = -0.45; tail.add(t1);
    const club = sphere(0.2, 1, 1, 1.2, hide); club.position.set(0, -0.15, -0.95); tail.add(club);
    for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 6), spike); const a = (i / 5) * Math.PI * 2; sp.position.set(Math.cos(a) * 0.2, -0.15 + Math.sin(a) * 0.2, -0.95); sp.lookAt(new THREE.Vector3(Math.cos(a) * 2, -0.15 + Math.sin(a) * 2, -0.95)); sp.rotateX(Math.PI / 2); tail.add(sp); }
    const legs = [];
    for (const s of [1, -1]) {
      const hip = new THREE.Group(); hip.position.set(s * 0.32, 1.2, 0.05); g.add(hip);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.6, 10), hide); thigh.position.y = -0.3; thigh.castShadow = true; hip.add(thigh);
      const knee = new THREE.Group(); knee.position.y = -0.6; hip.add(knee);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.6, 8), beak); shin.position.y = -0.3; shin.castShadow = true; knee.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.34), beak); foot.position.set(0, -0.6, 0.1); knee.add(foot);
      legs.push({ hip, knee, s });
    }
    m.saddle.position.set(0, 1.95, -0.05); g.add(m.saddle);
    m.body.add(g);
    m.model = g;
    m.animate = (dt, speed) => {
      const ph = m.gait;
      const amp = Math.min(0.7, 0.15 + speed * 0.12);
      for (const L of legs) {
        const p = ph + (L.s > 0 ? 0 : Math.PI);
        L.hip.rotation.x = Math.sin(p) * amp;
        L.knee.rotation.x = Math.max(0, Math.cos(p)) * amp * 1.2 + 0.25;
      }
      body.position.y = 1.35 + Math.abs(Math.sin(ph)) * 0.05 * (0.5 + speed * 0.2);
      tail.rotation.y = Math.sin(ph * 0.5) * 0.2;
      head.position.y = 2.25 + Math.sin(ph * 2) * 0.03;
    };
    return m;
  },
};
