// Lighting rig: one shadow-casting sun that follows the camera focus (texel-snapped to avoid shimmer),
// a hemisphere fill, a no-shadow rim/back light for the painted "box-art" edge, the sky dome, fog, and a
// PMREM environment generated from the sky. Stages call game.renderer.lighting.apply(preset).
//
// preset = {
//   sky:  { top, horizon, bottom, sunDir:[x,y,z], sunColor, sunSize, sunGlow, hazeHeight, intensity },
//   sun:  { color, intensity, dir:[x,y,z] (direction light travels FROM, i.e. toward the sun), shadow:true, bias },
//   hemi: { sky, ground, intensity },
//   rim:  { color, intensity, dir:[x,y,z] },
//   fog:  { color, near, far } | { color, density },
//   env:  { intensity },   exposure: 1.0,   background: 'sky' | '#hex'
// }
import * as THREE from 'three';
import { Sky } from './Sky.js';

export const DEFAULT_LIGHTING = {
  sky: { top: '#27324d', horizon: '#d68b5c', bottom: '#241914', sunDir: [-0.45, 0.22, -1], sunColor: '#ffae6b', sunGlow: 1, hazeHeight: 0.5 },
  sun: { color: '#ffd2a1', intensity: 3.2, dir: [-0.55, 0.9, 0.55], shadow: true },
  hemi: { sky: '#8aa0c8', ground: '#4a3024', intensity: 0.55 },
  rim: { color: '#ffb27a', intensity: 1.6, dir: [0.3, 0.55, -1] },
  fog: { color: '#8a6452', near: 30, far: 140 },
  env: { intensity: 0.55 },
  exposure: 1.0,
};

export class Lighting {
  constructor(renderer, scene, quality) {
    this.renderer = renderer; // THREE.WebGLRenderer
    this.scene = scene;
    this.quality = quality;
    this.group = new THREE.Group();
    this.group.name = 'lighting';
    scene.add(this.group);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    s.camera.left = -16; s.camera.right = 16; s.camera.top = 14; s.camera.bottom = -10;
    s.camera.near = 0.5; s.camera.far = 80;
    s.bias = -0.0004; s.normalBias = 0.03; s.radius = 3; s.blurSamples = 12;
    this.sunTarget = new THREE.Object3D();
    this.sun.target = this.sunTarget;
    this.group.add(this.sun, this.sunTarget);
    this.sunDir = new THREE.Vector3(-0.55, 0.9, 0.55).normalize();

    this.hemi = new THREE.HemisphereLight(0x8aa0c8, 0x4a3024, 0.5);
    this.group.add(this.hemi);
    this.rim = new THREE.DirectionalLight(0xffb27a, 1.5);
    this.rimTarget = new THREE.Object3D();
    this.rim.target = this.rimTarget;
    this.rimDir = new THREE.Vector3(0.3, 0.55, -1).normalize();
    this.group.add(this.rim, this.rimTarget);

    this.sky = new Sky();
    scene.add(this.sky.mesh);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null;
    this.focus = new THREE.Vector3();
    this.preset = null;
  }

  apply(preset = {}) {
    const p = mergePreset(DEFAULT_LIGHTING, preset);
    this.preset = p;
    this.sky.set(p.sky);
    this.sun.color.set(p.sun.color); this.sun.intensity = p.sun.intensity;
    this.sunDir.fromArray(p.sun.dir).normalize();
    this.sun.castShadow = p.sun.shadow !== false;
    if (p.sun.bias !== undefined) this.sun.shadow.bias = p.sun.bias;
    this.hemi.color.set(p.hemi.sky); this.hemi.groundColor.set(p.hemi.ground); this.hemi.intensity = p.hemi.intensity;
    this.rim.color.set(p.rim.color); this.rim.intensity = p.rim.intensity; this.rimDir.fromArray(p.rim.dir).normalize();
    const f = p.fog;
    if (f === null || f === false) this.scene.fog = null;
    else if (f.density !== undefined) this.scene.fog = new THREE.FogExp2(f.color, f.density);
    else this.scene.fog = new THREE.Fog(f.color, f.near ?? 30, f.far ?? 140);
    this.sky.mesh.visible = p.background === undefined || p.background === 'sky';
    this.scene.background = this.sky.mesh.visible ? null : new THREE.Color(p.background);
    this.exposure = p.exposure ?? 1;
    this.buildEnv(p.env?.intensity ?? 0.5);
  }

  /** Regenerate the PMREM environment from the current sky (call after changing sky colours). */
  buildEnv(intensity = 0.5) {
    const envScene = new THREE.Scene();
    const skyCopy = new THREE.Mesh(this.sky.mesh.geometry, this.sky.material);
    envScene.add(skyCopy);
    // A warm ground bounce disc so the lower hemisphere isn't black.
    const ground = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(this.hemi.groundColor).multiplyScalar(0.6), side: THREE.DoubleSide }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -8;
    envScene.add(ground);
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(envScene, 0.02, 0.1, 1000, { size: this.quality.envResolution });
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = intensity;
    ground.geometry.dispose(); ground.material.dispose();
  }

  /** Called every render with the camera focus + camera; keeps the sun's shadow frustum on the action. */
  update(focus, camera) {
    this.focus.copy(focus);
    // Texel snapping: quantize the focus along the light's view plane.
    const size = this.quality.shadowMapSize;
    const cam = this.sun.shadow.camera;
    const texel = (cam.right - cam.left) / size;
    const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
    this.sunTarget.position.set(fx, 0, fz);
    this.sun.position.set(fx + this.sunDir.x * 40, this.sunDir.y * 40, fz + this.sunDir.z * 40);
    this.rimTarget.position.set(focus.x, 1, focus.z);
    this.rim.position.set(focus.x + this.rimDir.x * 30, 1 + this.rimDir.y * 30, focus.z + this.rimDir.z * 30);
    if (camera) this.sky.mesh.position.copy(camera.position);
  }
}

function mergePreset(base, over) {
  const out = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(over)])) {
    const b = base[k], o = over[k];
    if (o === undefined) out[k] = b;
    else if (o && typeof o === 'object' && !Array.isArray(o) && b && typeof b === 'object' && !Array.isArray(b)) out[k] = { ...b, ...o };
    else out[k] = o;
  }
  return out;
}
