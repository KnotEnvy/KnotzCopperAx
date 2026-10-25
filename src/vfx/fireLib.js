// Shared authored flipbooks: one atlas, one premultiplied material, one instanced draw per pool.
import * as THREE from 'three';

export const FIRE_CLIPS = Object.freeze({ flame: 0, fireBurst: 1, smoke: 2, embers: 3, slash: 4, blunt: 5, knockdown: 6, storm: 7,
  // r12 procedural combustion (same program): rows >= 8 are evaluated in the shader, the fraction carries a per-instance seed.
  blaze: 8, burn: 9, ignite: 10, glow: 11 });
const PROC = 8;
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
uniform float uTime;
varying vec4 vExtra; varying vec3 vProc;
varying vec2 vUv; varying vec4 vFrame; varying vec4 vTint; varying vec4 vLife;
varying float vY; varying float vDepth;
float vHash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vNoise(float a,float b) {
  vec2 p=vec2(a,b),i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(vHash(i),vHash(i+vec2(1.,0.)),f.x),mix(vHash(i+vec2(0.,1.)),vHash(i+vec2(1.,1.)),f.x),f.y);
}
void main() {
  vUv=vec2(iExtra.w<0. ? 1.-uv.x : uv.x,uv.y); vFrame=iFrame; vTint=iTint; vLife=iLife; vExtra=iExtra;
  // r13 per-instance motion, constant across the card (computed per vertex, not per pixel): slow
  // lateral sway, tongue-split phase, and a licking height pulse so flames grow and drop back
  // instead of holding one stretched ribbon.
  vProc=vec3(0.,0.,1.);
  if(iFrame.w>7.5) {
    float seed=fract(iFrame.w+.001), s=seed*71.3, t=uTime*(1.05+.5*fract(seed*7.31))+seed*23.;
    vProc=vec3(vNoise(s+9.,t*.55)-.5,(vNoise(s*2.,t*.8)-.5)*2.8,
      .70+.24*vNoise(s*1.7,t*1.7)+.10*vNoise(s+4.,t*4.6));
  }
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
uniform float uFade; uniform float uTime;
varying vec4 vExtra; varying vec3 vProc;
varying vec2 vUv; varying vec4 vFrame; varying vec4 vTint; varying vec4 vLife;
varying float vY; varying float vDepth;
float pHash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float pNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(pHash(i),pHash(i+vec2(1.,0.)),f.x),mix(pHash(i+vec2(0.,1.)),pHash(i+vec2(1.,1.)),f.x),f.y);
}
float band(float v,float edge,float aa) { return smoothstep(edge-aa,edge+aa,v); }
// Procedural combustion (r13 rendering): an envelope eroded by rising, domain-warped multi-octave
// noise. The edge is a soft noise threshold (licking sub-tongues, no outline band), the fill is
// ONE continuous temperature ramp (no posterized steps), transparency holes open and rise through
// the body, hot cores are small discontinuous streaks, and tips tear into separate fragments.
// style 0 blaze (tongue cluster), 1 burn (body sheet), 2 ignite (contact burst), 3 glow.
float pHot;
vec3 fireRamp(float T) {
  // Linear, kept below 1 so AgX keeps it saturated: dark red -> red -> orange -> yellow.
  vec3 c=mix(vec3(.24,.008,.001),vec3(.72,.055,.002),smoothstep(0.,.38,T));
  c=mix(c,vec3(.95,.25,.006),smoothstep(.30,.70,T));
  return mix(c,vec3(1.,.50,.05),smoothstep(.66,.98,T));
}
vec4 procFire(vec2 uv,float seed,float style,float burn,float px) {
  float s=seed*71.3, t=uTime*(1.05+.5*fract(seed*7.31))+seed*23.;
  float x=uv.x*2.-1., y=uv.y;
  pHot=0.;
  if(style>2.5) { // radiance on thatch/stones: broken warm patches, additive
    vec2 p=vec2(x,y*2.-1.); float r=length(p);
    float n=pNoise(vec2(x*3.1+s,y*4.3-t*.7));
    float g=(1.-smoothstep(.0,1.,r+(n-.5)*.55))*(.55+.45*n);
    g*=g;
    return vec4(vec3(1.,.16,.012)*g,g);
  }
  if(style>1.5) { // ignition burst (+0 ms contact): ragged spikes, granular heat, NOT a white disc
    vec2 p=vec2(x,y*2.-1.); float r=length(p), a=atan(p.y,p.x);
    float spikes=pNoise(vec2(a*2.6+s,s))*.6+pNoise(vec2(a*6.1-s,s*.5))*.4;
    float n=pNoise(p*4.+s), f=pNoise(p*10.5-s+vec2(0.,t*2.));
    float F=1.-r/(.42+.62*spikes*spikes)-burn*1.3-.30*n-.16*f;
    float T=clamp(.30+F*1.55+(f-.5)*.30,0.,1.);
    vec3 c=fireRamp(T);
    pHot=smoothstep(.62,.82,f*.6+n*.4)*smoothstep(.25,.55,F);
    c=mix(c,vec3(1.,.86,.50),pHot);
    return vec4(c,smoothstep(0.,max(px*1.5,.10),F));
  }
  bool sheet=style>.5;
  // Height pulse (vertex): the flame licks up and drops back inside its card.
  y/=vProc.z;
  if(y>1.) return vec4(0.);
  // Large slow lick plus faster domain warp; lateral motion grows with height (S-curves).
  float lean=(fract(seed*3.17)-.5)*.5;
  float bend=(pNoise(vec2(s,y*1.3-t*1.1))-.5)*1.6*y*y+vProc.x*.5*y+lean*y*y;
  float w1=pNoise(vec2(x*2.3+s,y*3.0-t*3.2));
  float xw=x+bend+(w1-.5)*.6*(.15+y);
  float base=sheet ? mix(.52,.88,smoothstep(0.,.22,y)) : mix(.48,.86,smoothstep(0.,.26,y));
  float halfW=base*pow(max(0.,1.-y),sheet ? .55 : .8);
  float across=clamp(1.-(xw*xw)/(halfW*halfW+.0001),0.,1.);
  // Outside the warped envelope nothing can burn: skip the remaining noise work.
  if(across<=0.) return vec4(0.);
  float env=sqrt(across)*(1.-y*y*.4);
  // Separate tongues in the upper body; more and narrower on body sheets.
  float count=sheet ? 3.6+fract(seed*5.7)*1.8 : 1.5+fract(seed*3.9)*1.4;
  float split=.5+.5*cos((xw*count+fract(seed*13.)*2.)*3.14159+vProc.y);
  env*=mix(1.,.18+.82*split,smoothstep(.06,.48,y));
  // Rising erosion, three octaves: the finest one licks the edge into sub-tongues.
  float n1=pNoise(vec2(xw*3.2+s*3.,y*2.6-t*3.4));
  // Fine octaves are stretched vertically: they bite pointed, upward licks into the edge, not round notches.
  // Their density follows the card's world height, so big roof/camp tongues keep small-scale breakup.
  float k=clamp(vFrame.y*.62,1.,1.9);
  float n2=pNoise(vec2(xw*8.0*k-s,y*4.2*k-t*5.0));
  float n3=pNoise(vec2(xw*15.*k+s*.5,y*6.0*k-t*7.4));
  float e=n1*.52+n2*.31+n3*.17;
  // Ragged roots fade in ALPHA (hot, translucent base), not by darkening the paint.
  float rootA=smoothstep(0.,.04+.20*n2,y);
  env*=mix(.45+.55*smoothstep(.70,.30,e),1.,smoothstep(.06,.30,y));
  // Burn-away dies back toward the roots: tips go first, ragged by the same noise.
  float F=env*.86-e*(.24+.66*y)-burn*(.40+.80*e+1.8*y);
  // Upper body tears apart: the fine octaves dominate, so tips split and detach as they rise.
  F+=((n2-.5)*.56+(n3-.5)*.30)*smoothstep(.34,1.,y)+(n3-.5)*.12-.11*y*y;
  // Perforation: transparent holes open and rise through the mid body (alpha, not dark paint).
  float gap=pNoise(vec2(xw*7.0*k+s*.7,y*3.4*k-t*3.6))+(n3-.5)*.30;
  float holeZone=smoothstep(.05,.28,y);
  float hole=smoothstep(.64,.64+max(px*.5,.01),gap)*holeZone;
  // Temperature: continuous; streaky heat field, hottest low in the fuel zone, cooling to the tips.
  float streak=pNoise(vec2(xw*11.*k+s,y*1.8*k-t*3.1));
  float H=F*1.05+(streak-.5)*.42+(n3-.5)*.14-y*.16;
  // Hole rims cool to red (as in the reference), so a hole never reads as faded yellow smudge.
  // The edge is never hotter than orange: no faded-yellow fringe over dark backgrounds.
  float T=clamp(min(.24+H*1.65,.36+F*3.2)-smoothstep(.55,.65,gap)*holeZone*.30,0.,1.);
  vec3 c=fireRamp(T);
  // Granular hot cores: small discontinuous streaks, never one rounded root.
  pHot=smoothstep(.64,.80,streak*.6+n3*.4)*smoothstep(.22,.48,H)*smoothstep(.06,.16,F)*(1.-smoothstep(.25,.70,y));
  pHot*=1.-smoothstep(.54,.62,gap)*holeZone;
  c=mix(c,vec3(1.,.86,.50),pHot);
  // Soft noise-shaped edge (no outline), translucent cool body, dense hot regions, holes punched.
  float alpha=smoothstep(0.,max(px*.7,.012),F)*mix(.86,.98,smoothstep(.08,.45,H));
  // Tips fade as they tear off: torn fragments thin out instead of staying solid to the point.
  alpha*=(1.-hole)*rootA*(1.-(sheet ? .80 : .55)*smoothstep(sheet ? .42 : .55,1.,y));
  return vec4(c,alpha);
}
float eyeDepth(float z) { return uDepthInfo.y*uDepthInfo.z/(uDepthInfo.z-z*(uDepthInfo.z-uDepthInfo.y)); }
vec4 frame(float f,vec2 gx,vec2 gy) {
  // Smooth transparent padding + RGB bleed; clamp to texel centres inside this cell.
  // Bound to mip 3: the eight-pixel gutter remains at least one texel wide.
  vec2 p=vec2(mod(f,8.),7.-floor(vFrame.w+.001))+clamp(vUv,vec2(.5/256.),vec2(255.5/256.));
  vec2 dx=gx/8.,dy=gy/8.;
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
  // All screen derivatives are taken here, outside the proc/atlas branch: no implicit-gradient op
  // inside either side, so the D3D/ANGLE compiler keeps a real branch instead of running both.
  vec2 gx=dFdx(vUv), gy=dFdy(vUv);
  float px=length(abs(gx)+abs(gy))*2.6+.002;
  float row=floor(vFrame.w+.001);
  float alpha, erode=1., hot;
  vec3 color;
  if(row>7.5) {
    vec4 pf=procFire(vUv,fract(vFrame.w+.001),row-8.,vLife.x,px);
    color=pf.rgb; alpha=pf.a;
  } else {
    float f=floor(vFrame.z), k=fract(vFrame.z);
    vec4 a=frame(f,gx,gy), b=frame(mod(f+1.,8.),gx,gy);
    // Interpolate premultiplied samples: transparent texels cannot introduce dark seams.
    vec4 tex=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),k);
    alpha=tex.a;
    color=tex.rgb/max(alpha,.0001);
    erode=smoothstep(vLife.x,vLife.x+.09,alpha);
  }
  float visibility=vTint.a*uFade;
  if(vLife.z>0.) visibility*=smoothstep(vLife.w,vLife.w+vLife.z,vY);
  if(uDepthInfo.x>.5) visibility*=clamp((eyeDepth(texture2D(uDepth,gl_FragCoord.xy/uViewport).r)-vDepth)/uDepthInfo.w,0.,1.);
  alpha*=erode*visibility;
  // Continuous premultiplied falloff; no alpha-test contour on impact silhouettes.
  hot=row>7.5 ? pHot : smoothstep(.55,.92,min(color.r,min(color.g,color.b)));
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
      uniforms: { uAtlas: { value: atlas }, uFade: fade, uTime: { value: 0 }, uDepth: { value: null }, uDepthInfo: { value: new THREE.Vector4(0,.1,100,.2) }, uViewport: { value: new THREE.Vector2(1600,900) } },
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
    tint = '#ffc8a4', alpha = .93, fuel = true } = {}) {
    const bed=fuel ? this.emit({clip:'flame',loop:true,emberBed:true,spread:false,
      pos:pos.map((v,i)=>v+normal[i]*.025),surface:normal,size:[width*1.9,Math.max(.70,width*1.5)],
      life,phase,alpha:.9,core:0}) : null;
    const rootZ=pos[2]-height*.18;
    const roofY=pos[1]-normal[2]/Math.max(.1,normal[1])*(rootZ-pos[2]);
    const tongue=this.emit({clip:'blaze',loop:true,rooted:true,spread:false,tint,core:.65,alpha,life,phase,seed:(phase*7.13+pos[0]*.37)%1,radiance:1.3,
      pos:[pos[0],roofY+height*(.31-.13*normal[2]/Math.max(.1,normal[1]))-.04,rootZ],size:[width*1.65,height],rootNormal:normal,
      mirror:phase>.5?-1:1,skew:(phase-.5)*.35,soft:height*.18,floor:roofY-.06});
    return {bed,tongue};
  }
  /** Body combustion (r12): procedural sheets/tongues ride 2-4 posed bones (chest, hips, near arm and
   * thigh), so the fire hugs the torso and limbs instead of standing beside them. A ragged ignition
   * burst owns the +0 ms contact frame; sheets then burn away (erosion) into attached embers and soot. */
  emitCombustion({pos=[0,1,0],target=null,scale=1,dir=1}={}) {
    const root=target?.modelRoot;
    const tracker=(name)=>{
      const node=root?.getObjectByName(name);
      if(node) {
        const initial=node.getWorldPosition(new THREE.Vector3()),current=new THREE.Vector3();
        return {at:initial.clone(),follow:()=>node.getWorldPosition(current).sub(initial)};
      }
      return null;
    };
    let chest=tracker('chest');
    if(!chest && target?.pos) {
      const initial=target.pos.clone(),current=new THREE.Vector3();
      chest={at:new THREE.Vector3(...pos),follow:()=>current.copy(target.pos).sub(initial)};
    }
    if(!chest) chest={at:new THREE.Vector3(...pos),follow:null};
    const follow=chest.follow, k=scale;
    // r13: the body's chest-hips axis (one read per frame, shared by every body flame). Flames lean
    // with it and compress along it as the body falls, so a knocked-down victim burns ALONG the body.
    const chestNode=root?.getObjectByName('chest'), hipsNode=root?.getObjectByName('hips');
    let tiltAt=-1, tiltVal=0;
    const va=new THREE.Vector3(), vb=new THREE.Vector3();
    const tilt=chestNode && hipsNode ? ()=>{
      if(tiltAt!==this.time) { tiltAt=this.time; chestNode.getWorldPosition(va); hipsNode.getWorldPosition(vb); tiltVal=Math.atan2(va.x-vb.x,va.y-vb.y); }
      return tiltVal;
    } : null;
    const seed=(this._seed=(this._seed||0)+1)*.618034;
    const s=i=>((seed+i*.381966)%1);
    const parts=[];
    // Ignition: one bright ragged burst on the contact point, gone by ~100 ms.
    // r13: hot but shaped (granular core, capped HDR), not a white mass over the torso.
    this.emit({clip:'ignite',pos:[pos[0],pos[1],pos[2]+.10],size:[.92*k,.92*k],life:.10,follow,seed:s(0),
      core:.55,radiance:1.3,erosion:.6,fadeStart:.4,grow:.40});
    // Torso: a sheet on the chest front and a taller one behind the body whose tongues show
    // at the silhouette (depth from the bone, not the contact point which sits in front).
    const c=chest.at;
    const burn=(clip,o)=>{const it=this.emit({clip,fallShrink:true,core:.8,radiance:1.25,erosion:.34,fadeStart:.80,growY:.12,tint:'#ffc4a0',...o}); if(it) it.tilt=tilt; parts.push(it);};
    burn('burn',{pos:[c.x,c.y+.22*k,c.z+.30],size:[.64*k,.84*k],life:.56,follow,seed:s(1),mirror:dir,core:.9});
    // r13: the back sheet is shorter and wider (more, smaller tongues), no single dominant ribbon.
    burn('burn',{pos:[c.x-dir*.06*k,c.y+.24*k,c.z-.22],size:[.92*k,.92*k],life:.60,delay:.02,follow,seed:s(2),mirror:-dir,core:.5});
    const hips=tracker('hips');
    const h=hips ? hips.at : new THREE.Vector3(c.x,c.y-.12*k,c.z);
    for(const [dx,w,hh,dl] of [[-.11,.30,.50,.035],[.12,.26,.42,.05]])
      burn('blaze',{pos:[h.x+dx*k,h.y+hh*.30*k,h.z+.28],size:[w*k,hh*k],life:.46,delay:dl,follow:hips?.follow||follow,seed:s(parts.length+3),mirror:dx<0?1:-1});
    // Limbs: arms and the near thigh catch a beat later with small tongues.
    for(const [name,w,hh,delay] of [['forearm_R',.26,.46,.05],['upperarm_L',.26,.46,.065],['forearm_L',.22,.40,.08],['thigh_R',.26,.40,.09]]) {
      const b=tracker(name); if(!b) continue;
      burn('blaze',{pos:[b.at.x,b.at.y+hh*.30*k,b.at.z+.16],size:[w*k,hh*k],life:.44,delay,follow:b.follow,seed:s(parts.length+4),erosion:.5});
    }
    const residue=this.emit({clip:'embers',pos:[pos[0],pos[1]-.20*scale,pos[2]+.04],
      size:[.80*scale,.85*scale],life:.43,delay:.24,fadeIn:.08,follow,core:.35,alpha:.72,grow:-.30});
    this.emit({clip:'smoke',pos:[pos[0],pos[1]+.12*scale,pos[2]+.025],size:[1.05*scale,1.75*scale],
      life:.64,delay:.18,fadeIn:.12,follow,core:0,alpha:.52,vel:[0,.32,0],grow:.24});
    return [parts[0],residue];
  }

  emit({ clip = 'flame', pos = [0,0,0], size = [1,1], life = .4, loop = false, phase = 0,
    rot = 0, tint = '#ffffff', alpha = 1, core = .65, erosion = .15, vel = [0,0,0], grow = 0, soft = 0, floor = 0, delay = 0, spin = 0, growY = grow,
    additive = false, rooted = false, spread = true, emberBed = false, fadeIn = 0, fadeStart = .65, radiance = 0, mirror = 1, skew = 0, follow = null, surface = null, rootNormal = null, seed = null, fallShrink = false } = {}) {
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
      tint:[c.r,c.g,c.b], alpha, core, erosion, vel:[...vel], grow, growY, spin, soft, floor, additive, rooted, emberBed, fadeIn, fadeStart, radiance, mirror, follow, surface, rootNormal, origin:follow ? [...pos] : null, fallShrink, seed:(((seed ?? (this._seed=(this._seed||0)+1)*.754877)%1)+1)%1, skew:Math.max(-.4,Math.min(.4,skew)), age:-delay };
    this.items.push(o);
    this.update(0); return o;
  }
  update(dt) {
    const A=this.attributes; let n=0;
    this.time=(this.time||0)+dt; this.mesh.material.uniforms.uTime.value=this.time%600;
    for(let i=0;i<this.items.length;i++) {
      const o=this.items[i]; o.age+=dt;
      if(!o.loop && o.age>=o.life) { this.items.splice(i--,1); continue; }
      if(o.age<0) continue;
      const t=o.loop ? ((o.age/o.life+o.phase)%1) : Math.min(1,o.age/o.life);
      const impact=o.row===FIRE_CLIPS.slash || o.row===FIRE_CLIPS.blunt;
      const frame=o.loop ? t*8 : impact ? Math.min(3,o.age/.033) : Math.min(6.999,(o.row===FIRE_CLIPS.fireBurst ? o.phase+(1-o.phase)*t : t)*7);
      let hk=1, wk=1, lean=0;
      if(o.follow) {
        const px=o.pos[0], delta=o.follow();
        if(delta) for(let axis=0;axis<3;axis++) o.pos[axis]=o.origin[axis]+delta.getComponent(axis);
        // Upright body fire shortens toward its root when the body falls (no tips hanging in the air).
        if(delta && o.fallShrink) hk=Math.max(.35,1+Math.min(0,delta.y)*1.15);
        if(o.tilt) {
          // r13: lean with the body axis and compress along it (shorter, wider, more tongues hugging
          // the body as it goes horizontal); fast travel drags the flames back against the motion.
          const a=o.tilt(), dead=Math.sign(a)*Math.max(0,Math.abs(a)-.12), tf=Math.min(1,Math.abs(Math.sin(dead)));
          hk*=1-.6*tf; wk=1+.5*tf;
          if(dt>0) o.drag=(o.drag||0)*.7+.3*Math.max(-.4,Math.min(.4,(o.pos[0]-px)/dt*.045));
          lean=-dead*.62+(o.drag||0);
        }
      }
      const growth=1+o.grow*t, fullH=o.size[1]*(1+o.growY*t), h=fullH*hk;
      // Pivot on the root: the card centre sits half its (shrunk) height from the root along its lean.
      A.iPosition.setXYZW(n,o.pos[0]+o.vel[0]*o.age-Math.sin(lean)*h*.5,o.pos[1]+o.vel[1]*o.age-fullH*.5+Math.cos(lean)*h*.5,o.pos[2]+o.vel[2]*o.age,o.rot+o.spin*o.age+lean);
      A.iFrame.setXYZW(n,o.size[0]*growth*wk,h,Math.min(7.999,frame),o.row>=PROC ? o.row+(o.seed%1)*.98 : o.row);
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
