// Procedural gradient sky dome with sun disc/glow and a horizon haze band. Also used as the source for the
// PMREM environment map so PBR materials pick up matching ambient/specular light.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w * 0.99999; // always at the far plane
}`;

const FRAG = /* glsl */`
uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom;
uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunSize; uniform float sunGlow; uniform float hazeHeight;
uniform float intensity;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h > 0.0 ? mix(horizon, top, pow(clamp(h / max(hazeHeight, 0.001), 0.0, 1.0), 0.55)) : mix(horizon, bottom, clamp(-h * 3.0, 0.0, 1.0));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  col += sunColor * (pow(s, 6.0) * 0.35 * sunGlow + pow(s, 64.0) * 0.8 * sunGlow);
  col += sunColor * smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s) * 6.0;
  gl_FragColor = vec4(col * intensity, 1.0);
}`;

export class Sky {
  constructor() {
    this.uniforms = {
      top: { value: new THREE.Color('#2a3350') },
      horizon: { value: new THREE.Color('#d88a5a') },
      bottom: { value: new THREE.Color('#2a1c16') },
      sunDir: { value: new THREE.Vector3(-0.4, 0.25, -1).normalize() },
      sunColor: { value: new THREE.Color('#ffb070') },
      sunSize: { value: 0.0025 },
      sunGlow: { value: 1 },
      hazeHeight: { value: 0.55 },
      intensity: { value: 1 },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG,
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), this.material);
    this.mesh.name = 'sky';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
  }

  /** sky preset: { top, horizon, bottom, sunDir:[x,y,z], sunColor, sunSize, sunGlow, hazeHeight, intensity } */
  set(p = {}) {
    const u = this.uniforms;
    for (const k of ['top', 'horizon', 'bottom', 'sunColor']) if (p[k] !== undefined) u[k].value.set(p[k]);
    if (p.sunDir) u.sunDir.value.fromArray(p.sunDir).normalize();
    for (const k of ['sunSize', 'sunGlow', 'hazeHeight', 'intensity']) if (p[k] !== undefined) u[k].value = p[k];
  }
}
