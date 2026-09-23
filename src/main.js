// TEMPORARY bootstrap stub (replaced by the foundation agent). Only here to validate tools/capture.mjs.
import * as THREE from 'three';
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.getElementById('app').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x201510);
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100); cam.position.set(0, 1.5, 5);
const cube = new THREE.Mesh(new THREE.TorusKnotGeometry(0.8, 0.3, 128, 16), new THREE.MeshStandardMaterial({ color: 0xd4814a, metalness: 0.8, roughness: 0.3 }));
scene.add(cube, new THREE.HemisphereLight(0xffe0c0, 0x202030, 2)); const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(3, 4, 5); scene.add(d);
let manual = false, t = 0;
const render = () => { cube.rotation.set(t * 0.7, t, 0); renderer.render(scene, cam); };
renderer.setAnimationLoop(() => { if (!manual) { t += 1 / 60; render(); } });
window.__KCA = { ready: Promise.resolve(), setManualClock(v) { manual = v; }, async advance(ms) { t += ms / 1000; render(); }, input: { press() {}, hold() {} }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
