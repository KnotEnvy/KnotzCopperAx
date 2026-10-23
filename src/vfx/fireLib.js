// Shared authored flipbooks: one atlas, one premultiplied material, one instanced draw per pool.
import * as THREE from 'three';

export const FIRE_CLIPS = Object.freeze({ flame: 0, fireBurst: 1, smoke: 2, embers: 3, slash: 4, blunt: 5, knockdown: 6, storm: 7 });
let atlas, ready;
export function preloadFireLibrary() {
  if (!ready) {
    ready = new Promise((resolve, reject) => {
      atlas = new THREE.TextureLoader().load('/assets/vfx/fire-hit-atlas.png', resolve, undefined, reject);
    });
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.generateMipmaps = true; // padded cells + bounded gradients keep mip footprints inside each clip
    atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
    atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter;
  }
  return ready;
}

const VERT = /* glsl */`
attribute vec4 iPosition; // centre xyz, rotation
attribute vec4 iFrame; // width, height, frame, row
attribute vec4 iTint; // linear tint, opacity
attribute vec4 iLife; // erosion, HDR hot core, ground fade, floor y
attribute vec4 iExtra; // additive, rooted base, radiance ceiling, mirror sign + silhouette skew
varying vec4 vExtra;
varying vec2 vUv; varying vec4 vFrame; varying vec4 vTint; varying vec4 vLife;
varying float vY; varying float vDepth;
void main() {
  vUv=vec2(iExtra.w<0. ? 1.-uv.x : uv.x,uv.y); vFrame=iFrame; vTint=iTint; vLife=iLife; vExtra=iExtra;
  vec4 p=modelViewMatrix*vec4(iPosition.xyz,1.);
  float c=cos(iPosition.w),s=sin(iPosition.w);
  vec2 q=position.xy*iFrame.xy;
  q.x+=q.y*(abs(iExtra.w)-1.);
  vec2 rotated=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  p.xy+=rotated;
  // Camera up/right transformed to world: analytical soft ground intersection, no extra pass.
  vY=iPosition.y+viewMatrix[1][1]*rotated.y+viewMatrix[1][0]*rotated.x;
  vDepth=-p.z;
  gl_Position=projectionMatrix*p;
}`;
const FRAG = /* glsl */`
uniform sampler2D uAtlas; uniform sampler2D uDepth;
uniform vec4 uDepthInfo; // enabled, camera near, far, softness metres
uniform vec2 uViewport;
uniform float uFade;
varying vec4 vExtra;
varying vec2 vUv; varying vec4 vFrame; varying vec4 vTint; varying vec4 vLife;
varying float vY; varying float vDepth;
float eyeDepth(float z) { return uDepthInfo.y*uDepthInfo.z/(uDepthInfo.z-z*(uDepthInfo.z-uDepthInfo.y)); }
vec4 frame(float f) {
  // Smooth transparent padding + RGB bleed; clamp to texel centres inside this cell.
  // Bound to mip 3: the eight-pixel gutter remains at least one texel wide.
  vec2 p=vec2(mod(f,8.),7.-vFrame.w)+clamp(vUv,vec2(.5/256.),vec2(255.5/256.));
  vec2 dx=dFdx(vUv)/8.,dy=dFdy(vUv)/8.;
  float footprint=max(length(dx),length(dy))*2048.;
  float limit=min(1.,8./max(footprint,.001));
  return textureGrad(uAtlas,p/8.,dx*limit,dy*limit);
}
void main() {
  float f=floor(vFrame.z), k=fract(vFrame.z);
  vec4 a=frame(f), b=frame(mod(f+1.,8.));
  // Interpolate premultiplied samples: transparent texels cannot introduce dark seams.
  vec4 tex=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),k);
  float alpha=tex.a;
  vec3 color=tex.rgb/max(alpha,.0001);
  float erode=smoothstep(vLife.x,vLife.x+.09,alpha);
  alpha*=erode*vTint.a*uFade;
  if(vLife.z>0.) alpha*=smoothstep(vLife.w,vLife.w+vLife.z,vY);
  if(uDepthInfo.x>.5) alpha*=clamp((eyeDepth(texture2D(uDepth,gl_FragCoord.xy/uViewport).r)-vDepth)/uDepthInfo.w,0.,1.);
  // Continuous premultiplied falloff; no alpha-test contour on impact silhouettes.
  float hot=smoothstep(.55,.92,min(color.r,min(color.g,color.b)));
  color*=vTint.rgb*(1.+hot*vLife.y);
  // Impact paint must retain its orange/yellow structure through the scene bloom threshold.
  // Per-instance ceiling: ambient fire/embers retain their established HDR range.
  if(vExtra.z>0.) color*=min(1.,vExtra.z/max(.0001,max(color.r,max(color.g,color.b))));
  // Rooted roof flames emerge from a dark brown/red combustion bed in the thatch.
  float root=vExtra.y*(1.-smoothstep(.12,.44,vUv.y));
  color=mix(color,vec3(.035,.006,.001)+color*vec3(.15,.025,.006),root);
  alpha*=mix(1.,smoothstep(.025,.075,vUv.y),vExtra.y);
  // Invisible padded texels need not shade/blend. Threshold is below one alpha byte;
  // the visible premultiplied edge remains continuous (no opaque silhouette cutout).
  if(alpha < .002) discard;
  // One material/draw: zero destination attenuation for hot arcs/fire, normal alpha for smoke.
  gl_FragColor=vec4(color*alpha,alpha*(1.-vExtra.x));
}`;

export class FirePool {
  constructor({ capacity = 96, fade = { value: 1 }, name = 'authored_fire' } = {}) {
    preloadFireLibrary();
    this.capacity = capacity; this.items = [];
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    this.attributes = {};
    for (const key of ['iPosition', 'iFrame', 'iTint', 'iLife', 'iExtra']) {
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(key, attr); this.attributes[key] = attr;
    }
    geo.instanceCount = 0;
    const material = new THREE.ShaderMaterial({ name: 'shared_fire_flipbook', vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uAtlas: { value: atlas }, uFade: fade, uDepth: { value: null }, uDepthInfo: { value: new THREE.Vector4(0,.1,100,.2) }, uViewport: { value: new THREE.Vector2(1600,900) } },
      transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.NormalBlending, toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geo, material); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
    this.mesh.onBeforeRender = r => material.uniforms.uViewport.value.set(r.domElement.width,r.domElement.height);
    // Compile during normal stage warmup even when no hits have happened.
    this.emit({ clip: 'embers', pos: [0,-100,0], size: [0,0], loop: true });
  }
  /** Optional PREVIOUS/opaque depth texture (never the active draw target). No render pass is created. */
  setDepth(texture, camera, softness = .2) {
    const u=this.mesh.material.uniforms;
    u.uDepth.value=texture;
    if (!texture) { u.uDepthInfo.value.x=0; return; }
    u.uDepthInfo.value.set(1,camera.near,camera.far,Math.max(.001,softness));
  }
  emit({ clip = 'flame', pos = [0,0,0], size = [1,1], life = .4, loop = false, phase = 0,
    rot = 0, tint = '#ffffff', alpha = 1, core = .65, erosion = .15, vel = [0,0,0], grow = 0, soft = 0, floor = 0, delay = 0, spin = 0, growY = grow,
    additive = false, rooted = false, fadeIn = 0, radiance = 0, mirror = 1, skew = 0 } = {}) {
    if (!(clip in FIRE_CLIPS)) throw new Error(`Unknown fire clip: ${clip}`);
    if (this.items.length >= this.capacity) return null;
    const c = new THREE.Color(tint);
    const o={ row: FIRE_CLIPS[clip], pos:[...pos], size:[...size], life:Math.max(.001,life), loop, phase:((phase%1)+1)%1, rot,
      tint:[c.r,c.g,c.b], alpha, core, erosion, vel:[...vel], grow, growY, spin, soft, floor, additive, rooted, fadeIn, radiance, mirror, skew:Math.max(-.4,Math.min(.4,skew)), age:-delay };
    this.items.push(o); this.update(0); return o;
  }
  update(dt) {
    const A=this.attributes; let n=0;
    for(let i=0;i<this.items.length;i++) {
      const o=this.items[i]; o.age+=dt;
      if(!o.loop && o.age>=o.life) { this.items.splice(i--,1); continue; }
      if(o.age<0) continue;
      const t=o.loop ? ((o.age/o.life+o.phase)%1) : Math.min(1,o.age/o.life);
      const frame=o.loop ? t*8 : Math.min(6.999,t*7);
      const growth=1+o.grow*t;
      A.iPosition.setXYZW(n,o.pos[0]+o.vel[0]*o.age,o.pos[1]+o.vel[1]*o.age,o.pos[2]+o.vel[2]*o.age,o.rot+o.spin*o.age);
      A.iFrame.setXYZW(n,o.size[0]*growth,o.size[1]*(1+o.growY*t),Math.min(7.999,frame),o.row);
      const onset=o.fadeIn>0 ? Math.min(1,o.age/o.fadeIn) : 1;
      A.iTint.setXYZW(n,o.tint[0],o.tint[1],o.tint[2],o.alpha*onset*(o.loop ? 1 : 1-Math.max(0,(t-.65)/.35)));
      A.iExtra.setXYZW(n,o.additive ? 1 : 0,o.rooted ? 1 : 0,o.radiance,(o.mirror<0 ? -1 : 1)*(1+o.skew));
      A.iLife.setXYZW(n,o.loop ? 0 : o.erosion*t,o.core,o.soft,o.floor); n++;
    }
    this.mesh.geometry.instanceCount=n;
    for(const a of Object.values(A)) a.needsUpdate=true;
  }
  clear() { this.items.length=0; this.mesh.geometry.instanceCount=0; }
  dispose() { this.clear(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
