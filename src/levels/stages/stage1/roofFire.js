// Fire-only seating on the approved baked hut: never changes its geometry/materials.
import * as THREE from 'three';

// Clip a source triangle in the patch's tangent plane; interpolated points remain
// on that source triangle. Fuel cannot bridge the aperture or hang beyond an eave.
function clipPatch(vertices, centre, normal, width, height) {
  const right=new THREE.Vector3().crossVectors(normal,new THREE.Vector3(0,0,1)).normalize();
  const up=new THREE.Vector3().crossVectors(normal,right);
  let polygon=vertices.map(p=>{const d=p.clone().sub(centre);return {p:p.clone(),u:d.dot(right)/width+.5,v:d.dot(up)/height+.5};});
  for(const [axis,bound,sign] of [['u',0,1],['u',1,-1],['v',0,1],['v',1,-1]]) {
    const next=[];
    for(let i=0;i<polygon.length;i++) {
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
      if(da>=0)next.push(a);
      if((da>=0)!==(db>=0)) {
        const t=da/(da-db);next.push({p:a.p.clone().lerp(b.p,t),u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t});
      }
    }
    polygon=next;if(!polygon.length)break;
  }
  return polygon;
}

export function emitHutFire(pool, hut) {
  hut.group.updateMatrixWorld(true);
  const roof=hut.group.getObjectByName('hutBaked');
  const geometry=roof?.geometry;
  const triangles=[];
  if(geometry) {
    const position=geometry.attributes.position,index=geometry.index;
    const count=index ? index.count : position.count;
    for(let i=0;i<count;i+=3) {
      const vertices=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(position,index ? index.getX(i+k) : i+k).applyMatrix4(roof.matrixWorld));
      const tri=new THREE.Triangle(...vertices),normal=tri.getNormal(new THREE.Vector3());
      if(normal.y>.35) triangles.push({tri,normal,vertices});
    }
  }
  const q=new THREE.Vector3(),fuel=pool.roofFuel ||= {positions:[],uvs:[],patches:0};
  const anchors=[...hut.flames];
  // Add short intermediate fires only when projection finds real fuel nearby.
  // Their roots cannot occupy empty aperture space between the contour anchors.
  for(const [a,b] of [[0,1],[2,3],[4,5]]) {
    const left=hut.flames[a],right=hut.flames[b];
    if(!left || !right || left.p.y-hut.group.position.y<2 || right.p.y-hut.group.position.y<2)continue;
    anchors.push({p:left.p.clone().lerp(right.p,.5),h:1.0,w:.48,seed:(a*.173+.23)%1,maxDistance:.38});
  }
  for(const [i,f] of anchors.entries()) {
    if(f.seed === undefined) { // Explicit doorway emitter, not a low broken roof edge.
      pool.emit({clip:'flame',loop:true,pos:[f.p.x,f.p.y+f.h*.34,f.p.z],size:[f.w*1.4,f.h],phase:.3,core:.6});
      continue;
    }
    let nearest=null,distance=Infinity;
    for(const surface of triangles) {
      surface.tri.closestPointToPoint(f.p,q);
      const d=q.distanceToSquared(f.p);
      if(d<distance) {distance=d;nearest={pos:q.clone(),normal:surface.normal};}
    }
    if(!nearest || distance>(f.maxDistance ?? .8)**2) continue;
    const phase=(f.seed ?? i*.317)%1,width=Math.max(.55,f.w*1.2);
    pool.emitRoofEdge({pos:nearest.pos.toArray(),normal:nearest.normal.toArray(),fuel:false,
      height:Math.max(.8,f.h*1.35),width,phase,life:.70+phase*.55});
    const pw=Math.max(1.05,width*2.1),ph=Math.max(.85,width*1.7);
    for(const surface of triangles) {
      // Exclude far pitch, interior floors and beams behind the selected surface.
      if(surface.normal.dot(nearest.normal)<.8)continue;
      surface.tri.closestPointToPoint(nearest.pos,q);
      if(q.distanceTo(nearest.pos)>Math.hypot(pw,ph)*.55)continue;
      if(Math.abs(q.clone().sub(nearest.pos).dot(nearest.normal))>.12)continue;
      const poly=clipPatch(surface.vertices,nearest.pos,nearest.normal,pw,ph);
      for(let k=1;k+1<poly.length;k++)for(const v of [poly[0],poly[k],poly[k+1]]) {
        fuel.positions.push(...v.p.clone().addScaledVector(surface.normal,.025).toArray());fuel.uvs.push(v.u,v.v);
      }
    }
    fuel.patches++;
  }
}

export function finishHutFuel(pool) {
  const data=pool.roofFuel;if(!data?.positions.length)return null;
  const geo=new THREE.InstancedBufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
  const values={iPosition:[0,0,0,0],iFrame:[1,1,0,0],iTint:[1,1,1,1],iLife:[0,0,0,0],iExtra:[0,2,0,1],iSurface:[0,1,0,2]};
  for(const [key,value] of Object.entries(values))geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(value),4));
  geo.instanceCount=1;geo.computeBoundingSphere();
  // Same shader/material as the already prewarmed fire pool; one village-wide draw.
  const mesh=new THREE.Mesh(geo,pool.mesh.material);mesh.name='s1RoofFuel';mesh.renderOrder=6;
  mesh.userData.firePatches=data.patches;
  pool.roofFuel=null;return mesh;
}
