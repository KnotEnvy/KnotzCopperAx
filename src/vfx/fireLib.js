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
attribute vec4 iSurface; // world surface normal, enabled for roof-conformed fuel patches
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
  if(iSurface.w<-.5) {
    // Signed height above the real roof plane: fade the root along the slope,
    // not a camera-horizontal cut. Camera-facing cards otherwise lean through eaves.
    vec3 delta=vec3(dot(vec2(viewMatrix[0][0],viewMatrix[0][1]),rotated),
      dot(vec2(viewMatrix[1][0],viewMatrix[1][1]),rotated),
      dot(vec2(viewMatrix[2][0],viewMatrix[2][1]),rotated));
    vY=vLife.w+dot(iSurface.xyz,delta+vec3(0.,iPosition.y-vLife.w,0.));
  }
  if(iSurface.w>.5) {
    vec3 normal=normalize(iSurface.xyz);
    vec3 right=normalize(cross(normal,vec3(0.,0.,1.)));
    vec3 up=cross(normal,right);
    vec3 world=iPosition.xyz+right*rotated.x+up*rotated.y;
    p=modelViewMatrix*vec4(world,1.);
    vY=world.y;
  }
  if(iSurface.w>1.5) { // Shared-material, mesh-conformed roof fuel vertices.
    p=modelViewMatrix*vec4(position,1.); vY=position.y;
  }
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
float fuelHash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float fuelNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(fuelHash(i),fuelHash(i+vec2(1.,0.)),f.x),
    mix(fuelHash(i+vec2(0.,1.)),fuelHash(i+vec2(1.,1.)),f.x),f.y);
}
void main() {
  float f=floor(vFrame.z), k=fract(vFrame.z);
  vec4 a=frame(f), b=frame(mod(f+1.,8.));
  // Interpolate premultiplied samples: transparent texels cannot introduce dark seams.
  vec4 tex=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),k);
  float alpha=tex.a;
  vec3 color=tex.rgb/max(alpha,.0001);
  float erode=smoothstep(vLife.x,vLife.x+.09,alpha);
  float visibility=vTint.a*uFade;
  if(vLife.z>0.) visibility*=smoothstep(vLife.w,vLife.w+vLife.z,vY);
  if(uDepthInfo.x>.5) visibility*=clamp((eyeDepth(texture2D(uDepth,gl_FragCoord.xy/uViewport).r)-vDepth)/uDepthInfo.w,0.,1.);
  alpha*=erode*visibility;
  // Continuous premultiplied falloff; no alpha-test contour on impact silhouettes.
  float hot=smoothstep(.55,.92,min(color.r,min(color.g,color.b)));
  // Preserve near-white thermal roots; tint belongs to cool paint, not the hot core.
  color*=mix(vTint.rgb,vec3(1.),hot);
  // Impact paint must retain its orange/yellow structure through the scene bloom threshold.
  // Per-instance ceiling: ambient fire/embers retain their established HDR range.
  if(vExtra.z>0.) color*=min(1.,vExtra.z/max(.0001,max(color.r,max(color.g,color.b))));
  // Cap painted orange structure BEFORE emission. Capping after this term turned the
  // white contact into .95 linear grey below the stage's 1.7 bloom threshold.
  // Only the authored ivory kernel receives HDR; its lifetime is bounded on the CPU.
  color*=1.+hot*vLife.y;
  // Rooted roof flames emerge from a dark brown/red combustion bed in the thatch.
  float root=min(1.,vExtra.y)*(1.-smoothstep(.06,.18,vUv.y));
  color=mix(color,vec3(.035,.006,.001)+color*vec3(.15,.025,.006),root);
  alpha*=mix(1.,smoothstep(.025,.075,vUv.y),min(1.,vExtra.y));
  if(vExtra.y>1.5) {
    // Broad carbon with irregular incandescent pockets, no ring/cell outlines.
    vec2 q=vUv*vec2(11.,13.);
    float coarse=fuelNoise(q),fine=fuelNoise(q*2.7+8.3);
    float ember=smoothstep(.46,.78,coarse*.78+fine*.22);
    float fissure=smoothstep(.58,.77,fine)*smoothstep(.43,.70,coarse);
    float edge=length((vUv-vec2(.5))/vec2(.49,.47));
    float bed=1.-smoothstep(.58,1.,edge+(coarse-.5)*.18);
    color=vec3(.018,.004,.002)+vec3(.72,.065,.002)*ember+vec3(.60,.16,.008)*fissure;
    alpha=bed*.88*visibility;
  }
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
    for (const key of ['iPosition', 'iFrame', 'iTint', 'iLife', 'iExtra', 'iSurface']) {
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
  /** Roof fuel lies on the supplied surface normal; tongues rise through its charred edge.
   * Uses the same instanced material as hits/camp, with no extra draw or program. */
  emitRoofEdge({ pos = [0,0,0], normal = [0,1,0], height = 1.4, width = height*.6, phase = 0, life = .9,
    tint = '#ffffff', alpha = .93, fuel = true } = {}) {
    const bed=fuel ? this.emit({clip:'flame',loop:true,emberBed:true,spread:false,
      pos:pos.map((v,i)=>v+normal[i]*.025),surface:normal,size:[width*1.9,Math.max(.70,width*1.5)],
      life,phase,alpha:.9,core:0}) : null;
    const rootZ=pos[2]-height*.18;
    const roofY=pos[1]-normal[2]/Math.max(.1,normal[1])*(rootZ-pos[2]);
    const tongue=this.emit({clip:'flame',loop:true,rooted:true,spread:false,tint,core:.65,alpha,life,phase,
      pos:[pos[0],roofY+height*(.31-.13*normal[2]/Math.max(.1,normal[1]))-.04,rootZ],size:[width*1.65,height],rootNormal:normal,
      mirror:phase>.5?-1:1,skew:(phase-.5)*.35,soft:height*.18,floor:roofY-.06});
    return {bed,tongue};
  }
  /** Body ignition tongues, cooling residue and advected soot share the posed chest
   * displacement through knockback. Tips evolve inside the eight-frame mantle. */
  emitCombustion({pos=[0,1,0],target=null,scale=1,dir=1}={}) {
    const node=target?.modelRoot?.getObjectByName('chest') || target?.modelRoot;
    let follow=null;
    if(node) {
      const initial=node.getWorldPosition(new THREE.Vector3()), current=new THREE.Vector3();
      follow=()=>node.getWorldPosition(current).sub(initial);
    } else if(target?.pos) {
      const initial=target.pos.clone(),current=new THREE.Vector3();
      follow=()=>current.copy(target.pos).sub(initial);
    }
    // One atlas mantle contains separated, staggered body ignition roots. The second
    // transient is a small attached ember residue, never another floating tongue.
    const mantle=this.emit({clip:'fireBurst',pos:[pos[0],pos[1]+.20*scale,pos[2]+.025],
      size:[1.38*scale,1.72*scale],life:.56,follow,core:.65,radiance:1.15,fadeStart:.49,
      erosion:0,mirror:dir,grow:-.08,growY:-.04});
    const residue=this.emit({clip:'embers',pos:[pos[0],pos[1]-.20*scale,pos[2]+.04],
      size:[.80*scale,.85*scale],life:.43,delay:.20,fadeIn:.08,follow,core:.35,alpha:.72,grow:-.30});
    this.emit({clip:'smoke',pos:[pos[0],pos[1]+.12*scale,pos[2]+.025],size:[1.05*scale,1.75*scale],
      life:.64,delay:.15,fadeIn:.12,follow,core:0,alpha:.52,vel:[0,.32,0],grow:.24});
    return [mantle,residue];
  }

  emit({ clip = 'flame', pos = [0,0,0], size = [1,1], life = .4, loop = false, phase = 0,
    rot = 0, tint = '#ffffff', alpha = 1, core = .65, erosion = .15, vel = [0,0,0], grow = 0, soft = 0, floor = 0, delay = 0, spin = 0, growY = grow,
    additive = false, rooted = false, spread = true, emberBed = false, fadeIn = 0, fadeStart = .65, radiance = 0, mirror = 1, skew = 0, follow = null, surface = null, rootNormal = null } = {}) {
    if (!(clip in FIRE_CLIPS)) throw new Error(`Unknown fire clip: ${clip}`);
    if (this.items.length >= this.capacity) return null;
    if (loop && clip==='smoke') {
      // The tall roof plume must crest the roofline; its lower companion stays in the hole.
      if(size[1]>=4) { pos=[pos[0],pos[1]-.40,pos[2]+.08]; size=[size[0]*1.12,size[1]*1.10]; }
      size=[size[0]*1.38,size[1]]; alpha=Math.min(1,alpha*1.45);
    }
    const c = new THREE.Color(tint);
    if(loop && clip==='smoke') c.lerp(new THREE.Color('#ffffff'),.82);
    const o={ row: FIRE_CLIPS[clip], pos:[...pos], size:[...size], life:Math.max(.001,life), loop, phase:((phase%1)+1)%1, rot,
      tint:[c.r,c.g,c.b], alpha, core, erosion, vel:[...vel], grow, growY, spin, soft, floor, additive, rooted, emberBed, fadeIn, fadeStart, radiance, mirror, follow, surface, rootNormal, origin:follow ? [...pos] : null, skew:Math.max(-.4,Math.min(.4,skew)), age:-delay };
    this.items.push(o);
    this.update(0); return o;
  }
  update(dt) {
    const A=this.attributes; let n=0;
    for(let i=0;i<this.items.length;i++) {
      const o=this.items[i]; o.age+=dt;
      if(!o.loop && o.age>=o.life) { this.items.splice(i--,1); continue; }
      if(o.age<0) continue;
      const t=o.loop ? ((o.age/o.life+o.phase)%1) : Math.min(1,o.age/o.life);
      const impact=o.row===FIRE_CLIPS.slash || o.row===FIRE_CLIPS.blunt;
      const frame=o.loop ? t*8 : impact ? Math.min(3,o.age/.033) : Math.min(6.999,(o.row===FIRE_CLIPS.fireBurst ? o.phase+(1-o.phase)*t : t)*7);
      if(o.follow) {
        const delta=o.follow();
        if(delta) for(let axis=0;axis<3;axis++) o.pos[axis]=o.origin[axis]+delta.getComponent(axis);
      }
      const growth=1+o.grow*t;
      A.iPosition.setXYZW(n,o.pos[0]+o.vel[0]*o.age,o.pos[1]+o.vel[1]*o.age,o.pos[2]+o.vel[2]*o.age,o.rot+o.spin*o.age);
      A.iFrame.setXYZW(n,o.size[0]*growth,o.size[1]*(1+o.growY*t),Math.min(7.999,frame),o.row);
      const onset=o.fadeIn>0 ? Math.min(1,o.age/o.fadeIn) : 1;
      A.iTint.setXYZW(n,o.tint[0],o.tint[1],o.tint[2],o.alpha*onset*(o.loop ? 1 : 1-Math.max(0,(t-o.fadeStart)/Math.max(.001,1-o.fadeStart))));
      A.iSurface.setXYZW(n,...(o.surface || o.rootNormal || [0,1,0]),o.surface ? 1 : o.rootNormal ? -1 : 0);
      A.iExtra.setXYZW(n,o.additive ? 1 : 0,o.emberBed ? 2 : o.rooted ? 1 : 0,o.radiance,(o.mirror<0 ? -1 : 1)*(1+o.skew));
      const cool=Math.max(0,Math.min(1,(o.age-(o.row===FIRE_CLIPS.blunt ? .066 : .045))/.040));
      const heat=impact ? 1-cool*cool*(3-2*cool) : 1;
      A.iLife.setXYZW(n,o.loop ? 0 : o.erosion*t,o.core*heat,o.soft,o.floor); n++;
    }
    this.mesh.geometry.instanceCount=n;
    for(const a of Object.values(A)) a.needsUpdate=true;
  }
  clear() { this.items.length=0; this.mesh.geometry.instanceCount=0; }
  dispose() { this.clear(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
