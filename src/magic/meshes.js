// Procedural spell props (magic-owned): lit instanced stone (earth spikes, basalt columns, boulders, the titan
// fist) with glowing element veins, and an emissive lightning-hammer. One InstancedMesh per prop kind, lazily built
// and kept for the session (a draw call only while something is alive).
//
//   const f = rockField(vfx, 'spike'|'column'|'boulder'|'fist', { glow: '#7cff9a' })
//   f.add({ pos:{x,y,z}, scale:[sx,sy,sz], yaw, tilt:[x,z], rise, hold, sink, delay, vel:[..], gravity, spin:[..],
//           onLand(inst), sinkDepth }) → inst      (rise: seconds to erupt out of the ground; sink: crumble back down)
//   f.glow(v)   vein emissive (0..)       energyHammer(vfx) → { mesh, material } (additive shader, uniform uT/uA)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }

/** Jitter every vertex by a position hash (seams stay closed), then recompute flat normals. */
function roughen(geo, amt, { keepBase = false, yScale = 1 } = {}) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.round(x * 1000) * 0.001, l = Math.round(y * 1000) * 0.001, m = Math.round(z * 1000) * 0.001;
    const base = keepBase && y < 0.02 ? 0.25 : 1;
    p.setXYZ(i, x + (hash3(k, l, m) - 0.5) * amt * base, y + (hash3(l, m, k) - 0.5) * amt * yScale * base, z + (hash3(m, k, l) - 0.5) * amt * base);
  }
  geo.computeVertexNormals();
  return geo;
}

let _veinTex = null;
function veinTexture() {
  if (_veinTex) return _veinTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 16; i++) {
      let x = rnd() * 256, y = rnd() * 256, a = rnd() * 6.28;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.4; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); }
      g.strokeStyle = pass ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.18)';
      g.lineWidth = pass ? 1.6 : 7; g.stroke();
    }
  }
  _veinTex = new THREE.CanvasTexture(c);
  _veinTex.wrapS = _veinTex.wrapT = THREE.RepeatWrapping;
  return _veinTex;
}

function spikeGeo() {
  const g = new THREE.ConeGeometry(0.34, 1.9, 5, 4, false);
  g.translate(0, 0.95, 0);
  return roughen(g.toNonIndexed(), 0.12, { keepBase: true });
}
function columnGeo() {
  // hexagonal basalt column, height 1 (scaled per instance), bevelled cracked top
  const g = new THREE.CylinderGeometry(0.5, 0.58, 1, 6, 5, false);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.99) p.setY(i, 1 + (p.getX(i) * 0.12 + p.getZ(i) * 0.07));
  return roughen(g.toNonIndexed(), 0.06, { keepBase: true, yScale: 0.4 });
}
function boulderGeo() { return roughen(new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), 0.38); }
function fistGeo() {
  // Stone titan fist, knuckles down (+Y up the forearm). ~1 unit = 1 m at scale 1; instance scale ~3.
  const parts = [];
  const box = (w, h, d, x, y, z, rx = 0, rz = 0) => { const b = new THREE.BoxGeometry(w, h, d, 2, 2, 2); b.rotateX(rx); b.rotateZ(rz); b.translate(x, y, z); parts.push(b); };
  box(1.5, 1.0, 1.2, 0, 0.75, 0);                                    // palm block
  for (let i = 0; i < 4; i++) {                                        // curled fingers: knuckle row at the bottom
    const x = -0.56 + i * 0.37;
    box(0.34, 0.42, 0.5, x, 0.2, 0.36, 0.2);
    box(0.32, 0.36, 0.42, x, 0.12, -0.08, -0.3);
  }
  box(0.4, 0.75, 0.42, 0.86, 0.6, 0.25, 0.3, -0.5);                   // thumb
  const arm = new THREE.CylinderGeometry(0.62, 0.8, 5.5, 7, 6); arm.translate(0, 3.9, -0.05); parts.push(arm);
  const bands = new THREE.TorusGeometry(0.72, 0.1, 5, 9); bands.rotateX(Math.PI / 2); bands.translate(0, 2.2, -0.05); parts.push(bands);
  const g = mergeGeometries(parts.map((q) => q.toNonIndexed()));
  return roughen(g, 0.09);
}

const GEOS = { spike: spikeGeo, column: columnGeo, boulder: boulderGeo, fist: fistGeo };

/** Box-projected UVs (per-face dominant axis) so the vein emissive map wraps a sculpted GLB without seams mattering. */
function boxUV(geo, scale = 0.5) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 3; k++) { nx += Math.abs(n.getX(i + k)); ny += Math.abs(n.getY(i + k)); nz += Math.abs(n.getZ(i + k)); }
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      const [u, v] = nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y];
      uv[(i + k) * 2] = u * scale; uv[(i + k) * 2 + 1] = v * scale;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

let _fistGLB = null;
/** Swap the procedural fist for the sculpted GLB (blender/build_fx_titanfist.py). Safe to call repeatedly. */
export function preloadTitanFist(vfx) {
  if (!_fistGLB) {
    _fistGLB = import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) =>
      new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL || '/'}assets/models/fx_titan_fist.glb`)).then((gltf) => {
      let geo = null;
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => { if (!geo && o.isMesh) geo = o.geometry.clone().applyMatrix4(o.matrixWorld); });
      return geo ? boxUV(geo, 0.45) : null;
    }).catch(() => null);
  }
  return _fistGLB.then((geo) => {
    if (!geo) return;
    const f = rockField(vfx, 'fist');
    if (f.mesh.geometry !== geo) { f.mesh.geometry.dispose(); f.mesh.geometry = geo; }
  });
}
const CAPS = { spike: 96, column: 40, boulder: 40, fist: 2 };
const TINT = { spike: '#5a5046', column: '#34302c', boulder: '#4a4038', fist: '#a0937e' };

const fields = new WeakMap();

export function rockField(vfx, kind, { glow = '#8dff9e' } = {}) {
  let per = fields.get(vfx);
  if (!per) { per = {}; fields.set(vfx, per); }
  if (per[kind]) { per[kind].mat.emissive.set(glow); return per[kind]; }
  const geo = GEOS[kind]();
  const tex = veinTexture();
  const mat = new THREE.MeshStandardMaterial({ color: TINT[kind], roughness: 0.93, metalness: 0.02, flatShading: true, emissive: new THREE.Color(glow), emissiveMap: tex, emissiveIntensity: 0 });
  const cap = CAPS[kind];
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false;
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.name = `magic_${kind}`;
  vfx.group.add(mesh);
  const list = [];
  let running = false;
  const f = {
    mesh, mat, list, glowV: 0,
    glow(v) { f.glowV = v; mat.emissiveIntensity = v; },
    add(o) {
      if (list.length >= cap) list.shift();
      const inst = { x: o.pos.x, y: o.pos.y ?? 0, z: o.pos.z, s: o.scale || [1, 1, 1], yaw: o.yaw ?? vfx.rng.range(0, 6.28), tilt: o.tilt || [0, 0],
        rise: o.rise ?? 0.12, hold: o.hold ?? 1.2, sink: o.sink ?? 0.5, delay: o.delay ?? 0, t: 0, vel: o.vel ? [...o.vel] : null, gravity: o.gravity ?? 0,
        spin: o.spin || [0, 0, 0], rot: [0, 0, 0], onLand: o.onLand, landed: false, groundY: o.groundY ?? (o.pos.y ?? 0), depth: o.sinkDepth ?? (o.scale ? o.scale[1] : 1) * 1.1,
        update: o.update || null };
      list.push(inst);
      if (!running) { running = true; vfx.emitter(1e9, (u, dt) => f._tick(dt)); }
      return inst;
    },
    _tick(dt) {
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        it.t += dt;
        const a = it.t - it.delay;
        if (a < 0) continue;
        const end = it.rise + it.hold + it.sink;
        if (a > end) { list.splice(i--, 1); continue; }
        let oy = 0, sc = 1;
        if (it.vel && !it.landed) {
          it.vel[1] -= it.gravity * dt;
          it.x += it.vel[0] * dt; it.y += it.vel[1] * dt; it.z += it.vel[2] * dt;
          for (let k = 0; k < 3; k++) it.rot[k] += it.spin[k] * dt;
          if (it.y <= it.groundY && it.vel[1] < 0) { it.landed = true; it.y = it.groundY; it.hold = Math.max(0, a - it.rise) + it.hold; if (it.onLand) try { it.onLand(it); } catch (e) { /* cosmetic */ } }
        } else if (!it.vel) {
          if (a < it.rise) { const k = a / it.rise; oy = -it.depth * (1 - (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2)); }
        }
        if (it.update) it.update(it, a, dt);
        if (a > it.rise + it.hold) { const k = (a - it.rise - it.hold) / it.sink; oy -= it.depth * k * k * 0.9; sc = 1 - k * 0.35; }
        _e.set(it.tilt[0] + it.rot[0], it.yaw + it.rot[1], it.tilt[1] + it.rot[2]);
        _q.setFromEuler(_e);
        _s.set(it.s[0] * sc, it.s[1] * (it.vel ? sc : 1), it.s[2] * sc);
        _p.set(it.x, it.y + oy, it.z);
        mesh.setMatrixAt(n++, _m.compose(_p, _q, _s));
      }
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (!list.length) { running = false; return false; }
      return true;
    },
  };
  per[kind] = f;
  return f;
}

/** Additive lightning-hammer mesh (Thunder Anvil): box head + haft with a crackling energy shader. */
export function energyHammer() {
  const head = new THREE.BoxGeometry(3.4, 1.7, 1.7, 6, 3, 3);
  const haft = new THREE.CylinderGeometry(0.22, 0.26, 4.6, 8, 8); haft.translate(0, 3.1, 0);
  const pom = new THREE.OctahedronGeometry(0.45, 0); pom.translate(0, 5.5, 0);
  const geo = mergeGeometries([head.toNonIndexed(), haft.toNonIndexed(), pom.toNonIndexed()]);
  const material = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uCol: { value: new THREE.Color('#58c8ff') }, uHot: { value: new THREE.Color('#e8f8ff') } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; uniform float uA; uniform vec3 uCol; uniform vec3 uHot; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        float n = n3(vP * 2.3 + vec3(0.0, uT * 6.0, uT * 2.0));
        float veins = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5));
        float flick = 0.75 + 0.25 * sin(uT * 70.0 + vP.y * 3.0);
        vec3 c = uCol * (0.25 + fres * 1.6) + uHot * veins * 2.2 * flick;
        float a = uA * clamp(0.18 + fres * 0.9 + veins, 0.0, 1.0);
        gl_FragColor = vec4(c * a, a * 0.25);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 18; mesh.frustumCulled = false;
  return { mesh, material };
}
