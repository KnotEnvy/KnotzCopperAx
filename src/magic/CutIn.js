// CutIn: T3+ spell close-up of a burning / shocked enemy face, as a slanted comic-panel INSET composited in the
// main scene pass (so bloom + grade apply). A second small camera renders the victim's head into a render target
// during MagicSystem.render (before the frame's main render); the panel is a clip-space quad (depthTest off).
//
//   cutIn.show(target, { element, seconds = 1.0, side = +1 (panel on the right), zoom = 1 })
//   cutIn.update(frameDt)    (MagicSystem.render)      cutIn.lastCalls = draw calls of the inset render (budget)
import * as THREE from 'three';
import { PALETTES } from '../vfx/palette.js';

const W = 700, H = 200;
const _hb = new THREE.Vector3();

export class CutIn {
  constructor(game) {
    this.game = game;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 });
    this.cam = new THREE.PerspectiveCamera(15, W / H, 0.6, 80);
    this.active = null;
    this.lastCalls = 0;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: this.rt.texture }, uRect: { value: new THREE.Vector4(0.2, 0.3, 0.75, 0.34) }, uA: { value: 0 }, uT: { value: 0 },
        uEdge: { value: new THREE.Color('#ff7a20') }, uTint: { value: new THREE.Color('#ffb070') }, uGain: { value: 1 }, uSide: { value: 1 }, uMode: { value: 0 },
      },
      vertexShader: `uniform vec4 uRect; varying vec2 vUv;
        void main(){ vUv = uv; vec2 c = uRect.xy + (uv - 0.5) * uRect.zw; gl_Position = vec4(c, 0.0, 1.0); }`,
      fragmentShader: `uniform sampler2D uTex; uniform float uA; uniform float uT; uniform vec3 uEdge; uniform vec3 uTint; uniform float uGain; uniform float uSide; uniform float uMode;
        varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vn(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          // slanted parallelogram panel that wipes in along its length
          float sl = 0.16 * uSide;
          float x = vUv.x + (vUv.y - 0.5) * sl;
          float wipe = clamp(uA * 1.25, 0.0, 1.0);
          float x0 = uSide > 0.0 ? 1.0 - wipe : 0.0, x1 = uSide > 0.0 ? 1.0 : wipe;
          if (x < x0 || x > x1 || x < 0.02 || x > 0.98) discard;
          float bx = min(x - max(0.02, x0), min(x1, 0.98) - x), by = min(vUv.y, 1.0 - vUv.y);
          float border = 1.0 - smoothstep(0.0, 0.012, min(bx * 0.45, by));
          vec2 uv = vec2(clamp(x, 0.0, 1.0), vUv.y);
          vec3 img = texture2D(uTex, uv).rgb * uGain;
          // sanitize: a NaN/negative texel here would be smeared over the whole frame by bloom (black frame)
          img = clamp(img, vec3(0.0), vec3(64.0));
          if (img.r != img.r || img.g != img.g || img.b != img.b) img = vec3(0.0);
          img = 1.0 - exp(-img * 1.35);   // local tone curve: HDR fire/bolts in the inset never wash to white
          // comic grade: crush, push toward the element tint, radial speed lines in the margins
          float l = dot(img, vec3(0.3, 0.55, 0.15));
          img = mix(img, uTint * l * 1.3, 0.4);
          img = pow(max(img, vec3(0.0)), vec3(1.25)) * 1.15;  // comic contrast
          vec2 q = (uv - 0.5) * vec2(2.2, 1.0);
          float ang = atan(q.y, q.x), r = length(q);
          float lines = step(0.82, h(vec2(floor(ang * 40.0), floor(uT * 20.0)))) * smoothstep(0.55, 1.1, r);
          img += uEdge * lines * 0.9;
          img *= 1.0 - smoothstep(0.7, 1.25, r) * 0.55;
          // stylised element overlay (the VFX pools are hidden in the inset render so the face stays readable)
          if (uMode < 0.5) {            // fire: tongues licking up from the panel's lower edge
            float n = fbm(vec2(uv.x * 7.0, uv.y * 3.0 - uT * 5.0));
            float f = smoothstep(0.0, 0.9, (0.62 - uv.y) * 1.6 + (n - 0.5) * 1.1);
            img = mix(img, mix(uEdge * 2.2, uTint * 3.0, smoothstep(0.35, 0.9, f)), clamp(f, 0.0, 1.0) * 0.85);
          } else if (uMode < 1.5) {     // storm: crackling arcs across the face
            for (int k = 0; k < 3; k++) {
              float fk = float(k);
              float yy = 0.25 + 0.25 * fk + (fbm(vec2(uv.x * 6.0 + fk * 7.0, floor(uT * 16.0) + fk)) - 0.5) * 0.35;
              float bl = 1.0 - smoothstep(0.0, 0.012, abs(uv.y - yy));
              img += (uTint * 3.0) * bl * step(0.35, h(vec2(fk, floor(uT * 12.0))));
            }
          } else {                      // earth: dust veil + flying grit
            float n = fbm(uv * vec2(5.0, 3.0) + vec2(uT * 1.5, 0.0));
            img = mix(img, uEdge * 0.6, smoothstep(0.45, 0.8, n) * 0.35);
            img += uTint * step(0.985, h(floor(uv * vec2(90.0, 30.0) + floor(uT * 10.0)))) * 1.5;
          }
          vec3 col = mix(img, uEdge * 3.0, border);
          gl_FragColor = vec4(col, 1.0);
        }`,
      depthTest: false, depthWrite: false, transparent: true,
    });
    const geo = new THREE.PlaneGeometry(1, 1);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10000;
    this.mesh.visible = false;
    this.mesh.name = 'magic_cutin';
    this._hp = new THREE.Vector3();
  }

  _attach() { if (!this.mesh.parent && this.game.scene) this.game.scene.add(this.mesh); }

  show(target, { element = 'fire', seconds = 1.0, side = 1, zoom = 1 } = {}) {
    if (!target || !this.game.renderer || !this.game.renderer.webgl) return;
    this._attach();
    const pal = PALETTES[element] || PALETTES.fire;
    this.material.uniforms.uEdge.value.set(pal.mid);
    this.material.uniforms.uTint.value.set(pal.hot);
    this.material.uniforms.uSide.value = side;
    this.material.uniforms.uMode.value = element === 'storm' ? 1 : element === 'earth' ? 2 : 0;
    const bones = target.model && target.model.rigInfo && target.model.rigInfo.bones;
    this.active = { target, head: bones && bones.get('head') ? bones.get('head').node : null, t: 0, seconds, side, zoom };
    // freeze the victim mid-reaction for the close-up beat (the Golden Axe "burning face" hold)
    target.hitstop = Math.max(target.hitstop || 0, 16);
  }

  hide() { this.active = null; this.mesh.visible = false; }

  update(frameDt) {
    const a = this.active;
    if (!a) return;
    a.t += frameDt; // real time: a cut-in holds through slow-mo
    const k = a.t / a.seconds;
    if (k >= 1 || !a.target || a.target.removed) { this.hide(); return; }
    const inA = Math.min(1, a.t / 0.12), outA = Math.min(1, (a.seconds - a.t) / 0.14);
    const U = this.material.uniforms;
    U.uA.value = Math.min(inA, outA); U.uT.value = a.t;
    const r = this.game.renderer;
    U.uGain.value = 1.1 / Math.max(0.5, r.exposureMul ?? 1);
    // panel rect in NDC: upper band, on `side`
    U.uRect.value.set(a.side * 0.47, 0.5, 0.9, 0.46);
    // camera: in front of the head (toward the viewer), slow push-in
    const hp = this._hp;
    // aim: the head bone when it sits where a head should (top 25% of the body), else the body's head height
    const H = a.target.height || 1.8;
    hp.set(a.target.pos.x, a.target.pos.y + H * 0.9, a.target.pos.z);
    if (a.head) { a.head.getWorldPosition(_hb); if (_hb.y - a.target.pos.y > H * 0.7 || a.target.fsm && !a.target.fsm.is('idle', 'walk', 'hurt', 'hitstun')) hp.copy(_hb); }
    hp.y += 0.04;
    // telephoto zoom along the gameplay view ray (nothing new can occlude; near plane clips what is in front)
    const mc = this.game.camera;
    const dist = (2.0 - k * 0.35) / a.zoom;
    const dx = mc.position.x - hp.x, dy = mc.position.y - hp.y, dz = mc.position.z - hp.z, L = Math.hypot(dx, dy, dz) || 1;
    const face = a.target.facing || 1;
    this.cam.position.set(hp.x + (dx / L) * dist + face * 0.35, hp.y + (dy / L) * dist * 0.35 + 0.05, hp.z + (dz / L) * dist);
    this.cam.lookAt(hp.x, hp.y - 0.04, hp.z);
    this.cam.rotateZ(a.side * -0.06);
    const gl = r.webgl;
    const prevTarget = gl.getRenderTarget(), prevAuto = gl.autoClear, prevShadow = gl.shadowMap.autoUpdate;
    this.mesh.visible = false;
    const vg = this.game.vfx && this.game.vfx.group, vgVis = vg ? vg.visible : true;
    if (vg) vg.visible = false;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(this.rt);
    gl.autoClear = true;
    const before = gl.info.render.calls;
    try { gl.render(this.game.scene, this.cam); } finally {
      this.lastCalls = gl.info.render.calls - before;
      gl.setRenderTarget(prevTarget); gl.autoClear = prevAuto; gl.shadowMap.autoUpdate = prevShadow;
      if (vg) vg.visible = vgVis;
    }
    this.mesh.visible = true;
  }

  dispose() { this.hide(); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); this.rt.dispose(); this.material.dispose(); this.mesh.geometry.dispose(); }
}
