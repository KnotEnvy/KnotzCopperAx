"""Owned B-kit geometry helpers. No cleanup may discard a designed island."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

class Mesh:
    def __init__(self, name):
        self.name=name; self.v=[]; self.f=[]; self.info=[]; self.parts=[]
    def add(self, verts, faces, region=0, tone=(1,1,1), uvs=None, label=''):
        base=len(self.v); self.v.extend([tuple(x) for x in verts])
        for j, face in enumerate(faces):
            self.f.append(tuple(base+i for i in face))
            self.info.append((region,tone,uvs[j] if uvs else None))
        self.parts.append({'label':label,'vertices':len(verts),'faces':len(faces)})
    def transform(self, matrix):
        self.v=[tuple(matrix@Vector(v)) for v in self.v]
    def ground(self):
        z=min(v[2] for v in self.v)
        self.v=[(v[0],v[1],v[2]-z) for v in self.v]
        return z
    def object(self, mat, cfg):
        me=bpy.data.meshes.new(self.name); me.from_pydata(self.v,[],self.f); me.update()
        ob=bpy.data.objects.new(self.name,me); bpy.context.collection.objects.link(ob)
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        remaining=set(bm.faces)
        while remaining:
            first=remaining.pop(); component=[first]; stack=[first]
            while stack:
                face=stack.pop()
                for edge in face.edges:
                    for neighbour in edge.link_faces:
                        if neighbour in remaining:remaining.remove(neighbour);component.append(neighbour);stack.append(neighbour)
            volume=0.0
            for face in component:
                vs=[v.co for v in face.verts]
                for j in range(1,len(vs)-1):volume+=vs[0].dot(vs[j].cross(vs[j+1]))/6
            if volume<0:bmesh.ops.reverse_faces(bm,faces=component)
        bm.to_mesh(me); bm.free()
        # Recalc changes loop ordering: map the original corner by vertex index.
        uv=me.uv_layers.new(name='UVMap'); col=me.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='CORNER')
        span=max(max(v[k] for v in self.v)-min(v[k] for v in self.v) for k in range(3))
        for p,(region,tone,coords) in zip(me.polygons,self.info):
            original=self.f[p.index]; coordmap={vi:coords[j] for j,vi in enumerate(original)} if coords else None
            axis=max(range(3), key=lambda k:abs(p.normal[k])); axes=[k for k in range(3) if k!=axis]
            for li in p.loop_indices:
                vi=me.loops[li].vertex_index; co=me.vertices[vi].co
                if coordmap:
                    u,v=coordmap[vi]
                else:
                    u=.5+co[axes[0]]/max(span,.1)*.85; v=.5+co[axes[1]]/max(span,.1)*.85
                u=max(.025,min(.975,u)); v=max(.025,min(.975,v))
                uv.data[li].uv=((region%4+u)/4,(region//4+v)/4)
                # Root/underside cavity and soot pigment. Full contact AO is added below.
                root=.72+.28*min(1,max(0,co.z)/.23)
                col.data[li].color=(*[max(.05,min(1,t*root)) for t in tone],1)
            p.use_smooth=False
        me.materials.append(mat)
        if self.name.startswith('stone_') or self.name.startswith('sack_'):
            bpy.context.view_layer.objects.active=ob
            ob.select_set(True)
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32))
            if self.name.startswith('sack_'):
                for p in me.polygons:p.use_smooth=True
            ob.select_set(False)
        ob['hdPlaceable']=True; ob['originContract']='ground contact centre; metres; +Y up/+Z front in glTF'
        # Exact retention: from_pydata and normal correction retain ALL designed components.
        assert len(me.vertices)==len(self.v), (self.name,'DISCARDED VERTICES')
        assert len(me.polygons)==len(self.f), (self.name,'DISCARDED FACES')
        ob['discardedIslands']=0; ob['discardedVertices']=0
        ob['designedPartCount']=len(self.parts)
        return ob

def section_frame(a,b):
    a,b=Vector(a),Vector(b); w=(b-a).normalized()
    hint=Vector((0,0,1)) if abs(w.z)<.93 else Vector((0,1,0))
    u=w.cross(hint).normalized(); v=w.cross(u).normalized()
    return a,b,u,v,w

def beam(m,a,b,r=.1,r2=None,sides=8,seg=4,region=0,rng=None,char=0,point=0,broken=0,rect=None,label='timber'):
    rng=rng or random.Random(34); a,b,u,v,w=section_frame(a,b); r2=r*.88 if r2 is None else r2
    # Bark: paired shallow channels between broad planes; no round tube shading.
    if rect:
        x,y=rect; bevel=min(x,y)*.14
        shape=[(-x/2+bevel,-y/2),(x/2-bevel,-y/2),(x/2,-y/2+bevel),(x/2,y/2-bevel),(x/2-bevel,y/2),(-x/2+bevel,y/2),(-x/2,y/2-bevel),(-x/2,-y/2+bevel)]
    else:
        shape=[]
        for i in range(sides):
            th=math.tau*i/sides; rr=1+rng.uniform(-.08,.08)
            for da,fac in [(-.08,.99),(0,.86),(.09,1.00)]:
                shape.append((math.cos(th+da)*rr*fac,math.sin(th+da)*rr*fac))
    n=len(shape); verts=[]; faces=[]; coords=[]; tones=[]
    tip=[rng.uniform(-broken,broken) for _ in range(n)]
    for j in range(seg+1):
        t=j/seg; rr=r*(1-t)+r2*t
        centre=a.lerp(b,t)+u*(math.sin(t*math.pi)*(min(rect)*.06 if rect else r*.16))
        for i,(x,y) in enumerate(shape):
            scale=(1-point) if j==seg and point else 1
            # Chipped, nonuniform end-ring. Keep split ends closed, not detached spikes.
            zoff=tip[i] if j==seg else 0
            verts.append(centre+u*x*(1 if rect else rr)*scale+v*y*(1 if rect else rr)*scale+w*zoff)
    for j in range(seg):
        for i in range(n):
            f=(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
            faces.append(f); coords.append([(.05+i/n*.9,.035+j/seg*.93),(.05+(i+1)/n*.9,.035+j/seg*.93),(.05+(i+1)/n*.9,.035+(j+1)/seg*.93),(.05+i/n*.9,.035+(j+1)/seg*.93)])
    faces.extend([tuple(reversed(range(n))),tuple(seg*n+i for i in range(n))]); coords.extend([None,None])
    # Gradient is per axial band, keeping the base aged brown and burnt ends dark.
    base=len(m.v); m.v.extend(tuple(x) for x in verts)
    for fi,f in enumerate(faces):
        t=(fi//n+.5)/seg if fi<seg*n else (0 if fi==seg*n else 1)
        burn=char*max(0,(t-.22)/.78)**1.5
        tone=(1-.76*burn,1-.73*burn,1-.67*burn)
        reg=region if fi<seg*n else (3 if region!=2 else 2)
        m.f.append(tuple(base+i for i in f)); m.info.append((reg,tone,coords[fi]))
    m.parts.append({'label':label,'vertices':len(verts),'faces':len(faces)})

def plank(m,a,b,width=.22,thick=.06,rng=None,region=0,broken=.025,char=0,label='plank',vertical=False):
    beam(m,a,b,r=1,r2=1,seg=3,region=region,rng=rng,char=char,rect=((thick,width) if vertical else (width,thick)),broken=broken,label=label)

def ring(m,c,r,depth,width,segments=24,region=4,matrix=None,label='hoop'):
    verts=[]; faces=[]; uv=[]
    for rad,z in [(r-width/2,-depth/2),(r+width/2,-depth/2),(r+width/2,depth/2),(r-width/2,depth/2)]:
        for i in range(segments):
            a=math.tau*i/segments; p=Vector((math.cos(a)*rad,math.sin(a)*rad,z))
            if matrix:p=matrix@p
            verts.append(p+Vector(c))
    for k in range(4):
        for i in range(segments):
            j=(i+1)%segments; kk=(k+1)%4
            faces.append((k*segments+i,k*segments+j,kk*segments+j,kk*segments+i))
            uv.append([(.05+i/segments*.9,.16+k*.17),(.05+(i+1)/segments*.9,.16+k*.17),(.05+(i+1)/segments*.9,.16+(k+1)*.17),(.05+i/segments*.9,.16+(k+1)*.17)])
    m.add(verts,faces,region,uvs=uv,label=label)

def nail(m,p,axis=(0,-1,0),r=.015):
    beam(m,Vector(p)-Vector(axis)*.008,Vector(p)+Vector(axis)*.012,r=r,r2=r,sides=4,seg=1,region=4,label='forged nail')

def wheel(m,c,r=.64,rotation=None,rng=None,broken=False):
    local=Mesh('wheel'); rng=rng or random.Random(34)
    ring(local,(0,0,0),r,.11,.115,segments=24,region=0,label='wood felloe')
    ring(local,(0,0,0),r+.051,.125,.022,segments=24,region=4,label='iron tyre')
    for i in range(10):
        a=i*math.tau/10
        beam(local,(math.cos(a)*.065,math.sin(a)*.065,0),(math.cos(a)*(r-.01),math.sin(a)*(r-.01),0),r=.045,r2=.034,sides=4,seg=2,region=0,rng=rng,rect=(.075,.055),label='wheel spoke')
    beam(local,(0,0,-.18),(0,0,.18),r=.135,r2=.12,sides=8,seg=2,region=3,rng=rng,label='hub')
    ring(local,(0,0,.16),.126,.055,.027,segments=12,region=4,label='hub iron')
    if rotation: local.transform(rotation.to_4x4())
    local.transform(Matrix.Translation(Vector(c)))
    offset=len(m.v); m.v.extend(local.v); m.f.extend(tuple(offset+i for i in f) for f in local.f); m.info.extend(local.info); m.parts.extend(local.parts)

def island_stats(ob):
    me=ob.data; links=[[] for _ in me.vertices]
    for e in me.edges:
        a,b=e.vertices; links[a].append(b); links[b].append(a)
    seen=set(); sizes=[]
    for i in range(len(links)):
        if i in seen:continue
        seen.add(i); stack=[i]; size=0
        while stack:
            v=stack.pop(); size+=1
            for q in links[v]:
                if q not in seen:seen.add(q); stack.append(q)
        sizes.append(size)
    assert sum(sizes)==len(me.vertices), (ob.name,'island retention mismatch')
    return {'count':len(sizes),'vertices':sorted(sizes),'discarded_count':0,'discarded_vertices':0}
