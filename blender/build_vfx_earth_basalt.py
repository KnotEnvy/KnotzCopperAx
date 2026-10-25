"""C2 r16: continuous hexagonal basalt prisms, a connected clenched titan fist and irregular break faces.
ONLY run via tools/blender-run.mjs. Preview/release have identical game topology.
A displaced subdivision sculpt is baked to the game mesh: tangent normal + AO/cavity.
UV1 = signed heat (negative = fresh break)/bounce, UV2/3 = rigid fracture pivot/id.
UV0 = shared metric six-asset atlas. AO.R=cavity, AO.G=roughness, AO.B=sharp branching heat.
Flags: --release (finer sculpt) · --no-publish · --geometry-only (no bake/textures, GLBs to OUTDIR only).
Design (board r15): a column prism is ONE continuous shaft. Its rigid collapse chunks meet on hidden, tilted,
faceted break planes (coincident while intact: no horizontal seams); crowns are chamfered and faceted; the magma
runs in one meandering, tapering channel per prism with a diverging branch; warm bounce spills onto neighbours.
"""
import bpy, math, os, sys, random, shutil, json
import numpy as np
from mathutils import Vector, Euler
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'blender'))
from lib import pipeline, meshutil
OUTDIR = os.path.join(ROOT, 'progress/tmp/earth-basalt-r16-build')
os.makedirs(OUTDIR, exist_ok=True)
RELEASE = '--release' in sys.argv
GEOMETRY_ONLY = '--geometry-only' in sys.argv
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
COLUMN_SCALE = (1.4, 1.4, 3.65)   # unit column mesh -> gameplay metres (unwrap/sculpt/bake/spill use this)

class Rock:
    def __init__(self, name):
        self.name=name; self.v=[]; self.f=[]; self.heat=[]; self.bounce=[]; self.pivot=[]; self.seed=[]; self.shade=[]; self.chunks=0
    def vertex(self, p, heat, bounce, pivot, seed, shade):
        self.v.append(tuple(p)); self.heat.append(heat); self.bounce.append(bounce)
        self.pivot.append(tuple(pivot)); self.seed.append(seed); self.shade.append(shade)
        return len(self.v)-1
    def quad(self,a,b,c,d): self.f.extend([(a,b,c),(a,c,d)])
    def fan(self, ring, centre, up):
        # Faceted cap: the centre vertex is offset so every triangle has its own normal.
        n=len(ring)
        for k in range(n): self.f.append((centre,ring[(k+1)%n],ring[k]) if not up else (centre,ring[k],ring[(k+1)%n]))
    def spill(self, scale, radius=.34, gain=.55):
        # Warm light from molten channels falls on neighbouring stone faces (metric falloff).
        hot=np.array([np.array(self.v[i])*scale for i,h in enumerate(self.heat) if h>.3])
        if not len(hot): return
        P=np.array(self.v)*scale
        d=np.sqrt(((P[:,None,:]-hot[None,:,:])**2).sum(-1)).min(1)
        for i in range(len(self.v)):
            if self.heat[i]<=.05: self.bounce[i]=max(self.bounce[i], gain*math.exp(-d[i]/radius))
    def finish(self):
        me=bpy.data.meshes.new(self.name); me.from_pydata(self.v,[],self.f); me.update()
        ob=bpy.data.objects.new(self.name,me); bpy.context.collection.objects.link(ob)
        for poly in me.polygons: poly.use_smooth=False
        mat=bpy.data.materials.new(self.name); mat.diffuse_color=(.2,.21,.23,1);me.materials.append(mat)
        col=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='CORNER')
        layers=[me.uv_layers.new(name=n) for n in ['UVMap','HeatUV','ChunkXY','ChunkZI']]
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi=me.loops[li].vertex_index; s=self.shade[vi]; p=self.pivot[vi]
                col.data[li].color=(s,s,s*.99,1)
                layers[1].data[li].uv=(self.heat[vi],self.bounce[vi])
                layers[2].data[li].uv=(p[0],p[1]); layers[3].data[li].uv=(p[2],self.seed[vi])
        me.uv_layers.active=layers[0]
        for l in layers: l.active_render=(l==layers[0])
        ob['earthChunkCount']=self.chunks
        return ob

def zig(t, seed):
    # Piecewise rock faults: direction changes every tenth of the shaft.
    f=t*10; k=math.floor(f); u=f-k
    return (math.sin(k*2.37+seed)*.17*(1-u)+math.sin((k+1)*2.37+seed)*.17*u)

def column(variant):
    rng=random.Random(16120+variant*53); R=Rock('magic_basalt%d'%variant)
    cluster=[(-.12,.09,.265,1.0),(.25,.12,.205,.83),(-.29,-.22,.19,.64),(.13,-.24,.225,.75)]
    for prism,(cx,cy,radius,h) in enumerate(cluster):
        h*=1+(.025*math.sin(variant*3+prism) if prism else 0)
        phase=.12+variant*.19+prism*.16
        corners=[Vector((math.cos(phase+k*math.tau/6)*radius*rng.uniform(.93,1.07),math.sin(phase+k*math.tau/6)*radius*rng.uniform(.93,1.07),0)) for k in range(6)]
        centre=Vector((cx,cy,0))
        # The molten face must face the gameplay camera after the runtime yaw (variant*2.13 about up).
        # Blender -Y is the camera side; glTF yaw th maps local (-sin th, -cos th) in Blender xy to the camera.
        th=variant*2.13; cam=Vector((-math.sin(th),-math.cos(th),0))
        facing=sorted(range(6),key=lambda k:-((corners[k]+corners[(k+1)%6]).normalized()).dot(cam))
        fk=facing[0] if prism%2==0 else facing[1]     # alternate: two best camera-facing faces across the cluster
        A,B=corners[fk],corners[(fk+1)%6]; nf=(A+B).normalized()
        cold=prism==2 and variant!=1               # one prism per cluster carries a weak, dying channel
        gain=(.60 if cold else 1.0)
        t_end=.80+.06*math.sin(prism+variant*2); t_branch=.36+.05*math.cos(prism*3+variant)
        branch_side=1 if (prism+variant)%2 else -1
        cuts=[.30+.05*math.sin(prism*2+variant), .62+.04*math.cos(prism+variant)]
        tilts=[(rng.uniform(-.07,.07),rng.uniform(-.07,.07)) for _ in cuts]
        crown=[.030*math.sin(k*2.2+prism+variant)+.012*math.cos(k*4.1+variant) for k in range(6)]
        chip_k=(fk+3+prism)%6; crown[chip_k]-=.055          # one chipped crown corner
        peak=Vector((cx+rng.uniform(-.25,.25)*radius, cy+rng.uniform(-.25,.25)*radius, h*(1+.05)))
        key=math.atan2(-.8,-.6)
        def channel(t):
            # Main channel centre/half-width/depth (fractions of the face) and the diverging branch.
            um=.44+.16*zig(t,prism*5+variant)+.05*math.sin(t*9+prism)
            taper=max(0.,min(1.,(t_end-t)/.16))
            wm=max(.006,(.125-.060*t)*taper)
            dm=(.040+.55*wm)*taper if taper>0 else 0.
            open_b=max(0.,min(1.,(t-t_branch)/.07))
            run=max(0.,t-t_branch)
            wb=max(.006,.072*open_b*max(0.,min(1.,(t_end-.03-t)/.14)))
            db=(.036+.55*wb)*open_b if wb>.0061 else 0.
            return um,wm,dm,wb,db,run
        def ring(t, z_of, chunk, pivot, seed):
            # Fixed vertex order along the molten face (never sorted): twisted quads between rows are impossible.
            row=[]
            um,wm,dm,wb,db,run=channel(t)
            for k in range(6):
                items=[(0.,0.,0,0.)]
                if k==fk:
                    main=[(um-wm-.07,0.,0,1.),(um-wm,dm,1,0.),(um+wm,dm,1,0.),(um+wm+.07,0.,0,1.)]
                    if branch_side>0:
                        b0=min(um+wm+.082+run*.95,.96-.05-2*wb)
                        items+=main+[(b0,db,2,0.),(b0+2*wb,db,2,0.),(b0+2*wb+.05,0.,0,.8)]
                    else:
                        b1=max(um-wm-.082-run*.95,.04+.05+2*wb)
                        items+=[(b1-2*wb-.05,0.,0,.8),(b1-2*wb,db,2,0.),(b1,db,2,0.)]+main
                Ak=corners[k]; Bk=corners[(k+1)%6]
                for u,depth,kind,shoulder in items:
                    q=Ak.lerp(Bk,u)
                    if k==fk and depth>0: q=q-nf*depth
                    q=q+centre; q.z=z_of(q.x,q.y)
                    hot=(gain*(.97-.40*t)*(1. if kind==1 else .72)) if (kind and depth>0) else 0.
                    bounce=.50*shoulder*max(0.,min(1.,(t_end-t)/.18))
                    ang=math.atan2(q.y-cy,q.x-cx)
                    shade=(.80+.17*math.cos(ang-key))*(.90+.14*t)
                    if kind and depth>0: shade*=.55
                    row.append(R.vertex(q,hot,bounce,pivot,seed,shade))
            return row
        # Three rigid chunks per prism; rows of each chunk include its own copies of the break rows.
        rows_t=[0.,.15,cuts[0],.46,cuts[1],.78,.90,.955,1.]
        chunk_rows=[rows_t[0:3],rows_t[2:5],rows_t[4:9]]
        def z_fn(j_t):
            if j_t in cuts:
                a,b=tilts[cuts.index(j_t)]
                return lambda x,y,t=j_t: h*t+a*(x-cx)+b*(y-cy)+.012*math.sin((x-cx)*31+(y-cy)*27)
            if j_t==1.:
                return lambda x,y: h+(crown[int(round(((math.atan2(y-cy,x-cx)-phase)/(math.tau/6)))%6)])*.5
            if j_t==.955:
                return lambda x,y: h*.955
            return lambda x,y,t=j_t: h*t
        for ci,trow in enumerate(chunk_rows):
            seed=R.chunks+1; R.chunks+=1
            z0,z1=h*trow[0],h*trow[-1]; pivot=Vector((cx,cy,(z0+z1)/2))
            shift=Vector((.011,-.007,0)) if (ci==2 and prism==1) else Vector((0,0,0))   # one visible diagonal offset break
            rings=[]
            for t in trow:
                zf=z_fn(t)
                scale_r=1.
                if t==.955: scale_r=.90
                if t==1.: scale_r=.80
                def zo(x,y,zf=zf,sc=scale_r):
                    return zf(x,y)
                row=ring(t,zo,ci,pivot,seed)
                if scale_r<1.:
                    for vi in row:
                        p=Vector(R.v[vi]); p.x=cx+(p.x-cx)*scale_r; p.y=cy+(p.y-cy)*scale_r; R.v[vi]=tuple(p)
                if t==1.:
                    for vi in row:
                        p=Vector(R.v[vi]); R.v[vi]=(p.x,p.y,p.z); R.shade[vi]*=1.12
                if shift.length>0:
                    for vi in row:
                        p=Vector(R.v[vi])+shift; R.v[vi]=tuple(p)
                rings.append(row)
            n=len(rings[0])
            for j in range(len(rings)-1):
                for k in range(n): R.quad(rings[j][k],rings[j][(k+1)%n],rings[j+1][(k+1)%n],rings[j+1][k])
            # Caps. Bottom of chunk 0 and top crown are real surfaces; break caps are coincident interior facets.
            for which,row_t,ring_v in [('bottom',trow[0],rings[0]),('top',trow[-1],rings[-1])]:
                pts=[Vector(R.v[i]) for i in ring_v]; c=sum(pts,Vector())/len(pts)
                if row_t==1.:
                    cpt=peak+shift
                    cap=[R.vertex(R.v[vi],0.,.03,pivot,seed,1.14*(.80+.17*math.cos(math.atan2(R.v[vi][1]-cy,R.v[vi][0]-cx)-key))) for vi in ring_v]
                    ci_=R.vertex(cpt,0.,.03,pivot,seed,1.22); R.fan(cap,ci_,up=True)
                elif row_t==0.:
                    cap=[R.vertex(R.v[vi],0.,.02,pivot,seed,.7) for vi in ring_v]
                    ci_=R.vertex(c-Vector((0,0,.01)),0.,.02,pivot,seed,.7); R.fan(cap,ci_,up=False)
                else:
                    k=cuts.index(row_t); rc=random.Random(900+variant*31+prism*7+k)
                    off=Vector((rc.uniform(-.05,.05)*radius,rc.uniform(-.05,.05)*radius,rc.uniform(-.018,.018)*h))
                    cap=[R.vertex(R.v[vi],-1.,.04,pivot,seed,.85) for vi in ring_v]
                    ci_=R.vertex(c+off,-1.,.04,pivot,seed,.9)
                    R.fan(cap,ci_,up=(which=='top'))
    R.spill(np.array(COLUMN_SCALE),radius=.36,gain=.52)
    return R.finish()

def polyhedron(R, centre, scale, seed, planes=6, sub=1, roughness=.07, angles=(0,0,0)):
    # Irregular broken polyhedron: a jittered ico-sphere clipped by random planes -> flat chipped facets.
    rng=random.Random(700+seed*17)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=(0,0,0))
    ob=bpy.context.object; rot=Euler(angles).to_matrix(); pivot=Vector(centre); start=len(R.v)
    cuts=[]
    for _ in range(planes):
        n=Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1))).normalized(); cuts.append((n,rng.uniform(.58,.86)))
    pts=[]
    for vi in ob.data.vertices:
        p=vi.co.copy()
        p*=1+roughness*math.sin(p.x*5.1+seed)*math.sin(p.y*4.3-p.z*3.7+seed*.7)
        for n,d in cuts:
            s=p.dot(n)
            if s>d: p=p-n*(s-d)
        pts.append(p)
    for p in pts:
        q=pivot+rot@Vector(tuple(p[i]*scale[i] for i in range(3)))
        shade=(.84+.14*math.sin(seed*2.1)**2)*(.84+.16*math.sin(p.x*7+p.y*5+p.z*6+seed)**2)
        R.vertex(q,0.,.02,pivot,seed,shade)
    for face in ob.data.polygons:
        ids=[start+i for i in face.vertices]
        for i in range(1,len(ids)-1):R.f.append((ids[0],ids[i],ids[i+1]))
    R.chunks+=1;bpy.data.objects.remove(ob,do_unlink=True)

def loose_rock():
    R=Rock('magic_earth_chip');polyhedron(R,(0,0,.40),(.44,.36,.40),1,planes=7,sub=2,roughness=.09)
    return R.finish()

def boulder():
    R=Rock('magic_earth_boulder')
    for seed,centre,scale,ang in [(1,(0,0,0),(.88,.70,.72),(0,.2,.3)),(2,(-.58,.12,.10),(.50,.46,.50),(.4,0,.9)),(3,(.41,-.26,.29),(.54,.44,.52),(.1,.5,.2))]:
        polyhedron(R,centre,scale,seed,planes=8,sub=3,roughness=.06,angles=ang)
    return R.finish()

def fist():
    # ONE connected clenched fist (knuckles down, forearm +Z, negative Y faces the gameplay camera) built as a
    # metaball union, converted to a mesh and decimated into angular stone planes.
    R=Rock('magic_earth_fist')
    mb=bpy.data.metaballs.new('fist_mb'); ob=bpy.data.objects.new('fist_mb',mb); bpy.context.collection.objects.link(ob)
    mb.resolution=.036; mb.render_resolution=.036; mb.threshold=.6
    def el(x,y,z,r,s=(1,1,1),rot=None,stiff=2.0):
        # Visible semi-axes = r*s: Blender's field is stiff*(1-d^2/R^2)^3, so R = r / sqrt(1-(threshold/stiff)^(1/3)).
        e=mb.elements.new(); e.type='ELLIPSOID'; e.co=(x,y,z); e.radius=r/math.sqrt(1-(.6/stiff)**(1/3)); e.stiffness=stiff
        e.size_x,e.size_y,e.size_z=s
        if rot: e.rotation=Euler(rot).to_quaternion()
    def seg(p0,p1,r,stiff=6,bulge=1.0):
        # Capsule-like phalanx between two joints: an ellipsoid whose local Y runs along the segment.
        d=Vector(p1)-Vector(p0); L=d.length; c=(Vector(p0)+Vector(p1))/2
        ang=math.atan2(d.z,d.y); el(c.x,c.y,c.z,r,((bulge,(L/2+r*.55)/r,bulge)),rot=(ang,0,0),stiff=stiff)
    # Palm faces the gameplay camera (-Y). The metacarpal mass is the widest part of the arm; each finger is a fat
    # curled arc of balls hugging the lower palm, so the fist reads as one compact block with carved creases.
    el(0,.02,.78,.54,(1.55,.72,.85),stiff=3)
    el(0,.30,.86,.44,(1.30,.52,.80),stiff=4)                     # dorsal slab behind
    FX=[-.60,-.20,.20,.60]
    for i,x in enumerate(FX):
        st=[.02,.07,.04,-.04][i]; r=[.25,.27,.26,.235][i]
        knots=[((x,.16,.44+st),r*.98,6),((x,-.08,.30+st),r*1.0,7),((x,-.32,.25+st*1.3),r*1.06,7),
               ((x,-.52,.42+st),r*.96,8),((x*.98,-.54,.62+st),r*.84,8),((x*.96,-.40,.78+st),r*.70,8)]
        for (kx,ky,kz),kr,ks in knots: el(kx,ky,kz,kr,stiff=ks)
    # Opposed thumb: root on the radial side of the palm, crossing in front of the index and middle fingers.
    el(.80,.00,.86,.30,stiff=4)
    for (kx,ky,kz),kr in [((.78,-.30,.74),.26),((.66,-.58,.60),.25),((.46,-.74,.55),.23),((.22,-.80,.53),.21),((.02,-.78,.53),.17)]: el(kx,ky,kz,kr,stiff=7)
    # Thick wrist and forearm (about 0.8 of the fist width) that swell and bend slightly instead of a straight box.
    el(0,.14,1.36,.34,(1.25,1.00,.80),stiff=3)
    el(.02,.16,1.74,.50,(1.10,.88,1.00),stiff=3)
    el(.08,.18,2.12,.56,(1.10,.88,1.00),stiff=3)
    el(.14,.20,2.44,.54,(1.15,.90,.80),stiff=3)
    el(.34,.04,1.96,.36,stiff=3)      # flexor mass, thumb side
    el(-.40,.30,2.28,.33,stiff=3)     # ulnar ridge
    meshutil.select_only([ob],ob); bpy.ops.object.convert(target='MESH')
    ob=bpy.context.object
    # Carve finger creases and a knuckle fold into the camera-facing surface (metaball blending has none).
    for v in ob.data.vertices:
        p=v.co
        if p.z<.95 and p.y<.0 and v.normal.y<.25:
            w=0.
            for xm in [(FX[0]+FX[1])/2,(FX[1]+FX[2])/2,(FX[2]+FX[3])/2]: w=max(w,math.exp(-((p.x-xm)/.05)**2))
            v.co.y+=.11*w*min(1.,max(0.,(.90-p.z)/.15))
        if p.y<-.35 and abs(p.z-.44)<.12 and v.normal.y<-.3: v.co.y+=.06*math.exp(-((p.z-.44)/.045)**2)
        # crease along the thumb's lower edge where it crosses the fingers
        if p.y<-.45 and p.x>-.05 and p.x<.75 and v.normal.y<-.2:
            tz=.53+(.74-.53)*max(0.,min(1.,(p.x-.02)/.76))-.21
            v.co.y+=.07*math.exp(-((p.z-tz)/.05)**2)
    tris0=sum(len(p.vertices)-2 for p in ob.data.polygons)
    import bmesh
    smooth=ob.data.copy()
    def nonmanifold(o):
        bm=bmesh.new(); bm.from_mesh(o.data); n=sum(1 for e in bm.edges if not e.is_manifold); bm.free(); return n
    # Collapse then planar-dissolve into stone planes; the planar pass can leave non-manifold slivers, so clean up
    # and fall back to a finer angle until the fist is watertight (the family check demands manifold meshes).
    def repair(o, rounds=8):
        # Delete faces around over-shared edges, drop wire/loose geometry, fill boundary holes, repeat.
        for _ in range(rounds):
            bm=bmesh.new(); bm.from_mesh(o.data)
            bad=[e for e in bm.edges if not e.is_manifold]
            if not bad: bm.free(); return 0
            over=set(f for e in bad if len(e.link_faces)>2 for f in e.link_faces)
            if over: bmesh.ops.delete(bm,geom=list(over),context='FACES')
            wire=[e for e in bm.edges if not e.link_faces]
            if wire: bmesh.ops.delete(bm,geom=wire,context='EDGES')
            loose=[v for v in bm.verts if not v.link_faces]
            if loose: bmesh.ops.delete(bm,geom=loose,context='VERTS')
            bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
            boundary=[e for e in bm.edges if e.is_boundary]
            if boundary: bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
            bmesh.ops.triangulate(bm,faces=bm.faces)
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            bm.to_mesh(o.data); bm.free()
        return nonmanifold(o)
    for angle in [26,22,18,14,10]:
        ob.data=smooth.copy()
        mod=ob.modifiers.new('stone planes','DECIMATE'); mod.ratio=min(1.,3400./max(1,tris0)); bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('planar','DECIMATE'); mod.decimate_type='DISSOLVE'; mod.angle_limit=math.radians(angle); bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('tri','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=mod.name)
        bad=repair(ob)
        print('FIST_METABALL',tris0,'-> angle',angle,'tris',sum(len(p.vertices)-2 for p in ob.data.polygons),'nonmanifold',bad,flush=True)
        if bad==0: break
    assert nonmanifold(ob)==0,'fist decimate left non-manifold edges'
    pivot=Vector((0,.1,1.3)); seed=1; start=len(R.v)
    for vi in ob.data.vertices:
        p=vi.co.copy()
        shade=.86+.12*math.sin(p.x*6+p.y*5+p.z*4)**2
        R.vertex(p,0.,.02,pivot,seed,shade)
    for face in ob.data.polygons:
        ids=[start+i for i in face.vertices]
        for i in range(1,len(ids)-1):R.f.append((ids[0],ids[i],ids[i+1]))
    R.chunks+=1; bpy.data.objects.remove(ob,do_unlink=True)
    return R.finish()

# UV-rasterized fissures supplement low vertex heat on rounded fist/boulder masses.
# Barycentric object positions keep widths metric and continuous over UV seams.
def heat_atlas(obs,res):
    heat=np.zeros((res,res),np.float32)
    for ob in obs[3:]:
        me=ob.data;uv=me.uv_layers['UVMap']; seeds=me.uv_layers['ChunkZI']
        fist=ob.name.endswith('fist')
        groups={}
        for poly in me.polygons:
            seed=round(seeds.data[poly.loop_start].uv.y)
            groups.setdefault(seed,[]).append(poly)
        for seed,polys in groups.items():
            coords=np.array([me.vertices[vi].co[:] for p in polys for vi in p.vertices]);lo=coords.min(axis=0);hi=coords.max(axis=0)
            for poly in polys:
                lis=list(poly.loop_indices);tri=[lis[0],lis[1],lis[2]]
                t=np.array([uv.data[li].uv[:] for li in tri])*res
                q=np.array([me.vertices[me.loops[li].vertex_index].co[:] for li in tri])
                x0,y0=np.maximum(0,np.floor(t.min(axis=0)).astype(int));x1,y1=np.minimum(res-1,np.ceil(t.max(axis=0)).astype(int))
                xx,yy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
                den=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
                if abs(den)<1e-8:continue
                a=((t[1,1]-t[2,1])*(xx-t[2,0])+(t[2,0]-t[1,0])*(yy-t[2,1]))/den
                b=((t[2,1]-t[0,1])*(xx-t[2,0])+(t[0,0]-t[2,0])*(yy-t[2,1]))/den;c=1-a-b
                inside=(a>=0)&(b>=0)&(c>=0)
                p=a[:,:,None]*q[0]+b[:,:,None]*q[1]+c[:,:,None]*q[2]
                p=(p-(lo+hi)/2)/np.maximum((hi-lo)/2,.01)
                x,y,z=p[:,:,0],p[:,:,1],p[:,:,2]
                segment=(z+1)*4;k=np.floor(segment);blend=segment-k
                path=.22*(np.sin(k*2.37+seed)*(1-blend)+np.sin((k+1)*2.37+seed)*blend)-.13
                width=.047*(.55+.45*np.sin(z*4+seed)**2)
                d=np.abs(x-path)
                fork=np.abs(x-path-(z-.05)*.70)
                fork2=np.abs(x-path+(z-.45)*.55)
                d=np.minimum(d,np.where((z>.05)&(z<.78),fork*1.25,10))
                d=np.minimum(d,np.where((z>-.6)&(z<.0),fork2*1.4,10))
                fade=np.clip((.92-np.abs(z))/.28,0,1)
                if fist: fade=fade*np.clip((z+.05)/.30,0,1)*np.clip((y+1.1)/.5,0,1)   # keep the curled fingers clean
                value=np.clip(1-d/width,0,1)**.65*fade*(.62 if fist else .92)
                patch=heat[y0:y1+1,x0:x1+1];patch[inside]=value[inside]
    return heat

obs=[column(i) for i in range(3)]+[loose_rock(),boulder(),fist()]
if GEOMETRY_ONLY:
    for ob in obs:
        meshutil.select_only([ob],ob)
        tris=sum(len(p.vertices)-2 for p in ob.data.polygons)
        out=os.path.join(OUTDIR,ob.name+'.glb')
        bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_normals=True,
            export_texcoords=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT')
        print('EARTH_R16_GEOMETRY',dict(name=ob.name,triangles=tris,chunks=ob['earthChunkCount']),flush=True)
    print('EARTH_C2_R16_GEOMETRY_COMPLETE',flush=True); sys.exit(0)
for ob in obs[:3]:
    for v in ob.data.vertices:v.co.x*=COLUMN_SCALE[0];v.co.y*=COLUMN_SCALE[1];v.co.z*=COLUMN_SCALE[2]
# UV islands are unwrapped per game mesh then assigned one stable tile in the shared normal/AO atlas.
for tile,ob in enumerate(obs):
    meshutil.select_only([ob],ob);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.003);bpy.ops.object.mode_set(mode='OBJECT')
    for uv in ob.data.uv_layers['UVMap'].data:
        uv.uv=( (tile%3+ .04+uv.uv.x*.92)/3, tile//3/2+.02+uv.uv.y*.92/3 )
# Bake from displaced subdivision sculpts, retaining original low topology and fracture metadata.
pipeline.setup_cycles(samples=8)
res=2048
normal=pipeline.new_image('basalt_normal',res,color=(.5,.5,1,1))
ao=pipeline.new_image('basalt_ao',res,color=(1,1,1,1))
albedo=pipeline.new_image('basalt_mineral',res,color=(.30,.30,.30,1))
normal.colorspace_settings.name='Non-Color';ao.colorspace_settings.name='Non-Color'
for ob in obs:
    for other in obs:other.hide_render=other!=ob
    hi=ob.copy();hi.data=ob.data.copy();bpy.context.collection.objects.link(hi);hi.name=ob.name+'_sculpt'
    meshutil.select_only([hi],hi)
    sub=hi.modifiers.new('sculpt resolution','SUBSURF');sub.subdivision_type='SIMPLE';sub.levels=3 if not RELEASE else 4
    bpy.ops.object.modifier_apply(modifier=sub.name)
    tex=bpy.data.textures.new(hi.name+'_chips',type='CLOUDS');tex.noise_scale=.035;tex.noise_depth=2
    dis=hi.modifiers.new('basalt micro chips','DISPLACE');dis.texture=tex;dis.strength=.006;dis.mid_level=.5
    bpy.ops.object.modifier_apply(modifier=dis.name)
    hi.hide_render=False
    mat=bpy.data.materials.new(hi.name+'_mineral');mat.use_nodes=True
    nodes=mat.node_tree.nodes;nodes.clear();links=mat.node_tree.links
    out=nodes.new('ShaderNodeOutputMaterial');em=nodes.new('ShaderNodeEmission')
    coord=nodes.new('ShaderNodeTexCoord');noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=32;noise.inputs['Detail'].default_value=3
    links.new(coord.outputs['Position'] if 'Position' in coord.outputs else coord.outputs['Object'],noise.inputs['Vector'])
    # Basalt pigment a step lighter than r15 so the stone reads under scene light, warm-grey, with pale feldspar flecks.
    ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.22;ramp.color_ramp.elements[0].color=(.17,.165,.155,1)
    ramp.color_ramp.elements[1].position=.78;ramp.color_ramp.elements[1].color=(.50,.49,.47,1)
    links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs['Color'],em.inputs['Color']);links.new(em.outputs[0],out.inputs['Surface'])
    hi.data.materials.clear();hi.data.materials.append(mat)
    pipeline.bake_pass(ob,[hi],albedo,kind='EMIT',extrusion=.006,max_ray=.012,samples=1)
    pipeline.bake_pass(ob,[hi],normal,kind='NORMAL',extrusion=.006,max_ray=.012,samples=4)
    pipeline.bake_pass(ob,[hi],ao,kind='AO',extrusion=.006,max_ray=.012,samples=8)
    bpy.data.objects.remove(hi,do_unlink=True)
a= pipeline.image_np(ao);n=pipeline.image_np(normal)
print('BAKE_RANGE',float(n[:,:,:3].min()),float(n[:,:,:3].max()),float(np.std(n[:,:,0])),float(a[:,:,:3].min()),flush=True)
assert np.std(n[:,:,0])>.001 and a[:,:,:3].min()<.98,'Blank normal/AO bake rejected'
a[:,:,:3]=np.clip(a[:,:,:3],.15,1)
yy,xx=np.mgrid[0:res,0:res]
a[:,:,1]=np.clip(.88+.055*np.sin(xx*.13)*np.sin(yy*.17)+(1-a[:,:,0])*.07,.83,.99)
ao.pixels.foreach_set(a.ravel())
for image,name in [(normal,'magic_earth_normal.png'),(ao,'magic_earth_ao.png')]:
    image.filepath_raw=os.path.join(OUTDIR,name);image.file_format='PNG';image.save()
packed=pipeline.image_np(ao);packed[:,:,2]=heat_atlas(obs,res);ao.pixels.foreach_set(packed.ravel())
mask=np.max(np.abs(pipeline.image_np(normal)[:,:,:3]-np.array([.5,.5,1])),axis=2)>.001
for im,name in [(normal,'magic_earth_normal.png'),(ao,'magic_earth_ao.png'),(albedo,'magic_earth_basalt.png')]:
    arr=pipeline.image_np(im);valid=mask.copy()
    for _ in range(8):
        fresh=valid.copy()
        for dy,dx in [(0,1),(0,-1),(1,0),(-1,0)]:
            take=(~fresh)&np.roll(valid,(dy,dx),(0,1))
            arr[take]=np.roll(arr,(dy,dx),(0,1))[take];fresh|=take
        valid=fresh
    im.pixels.foreach_set(arr.ravel());im.filepath_raw=os.path.join(OUTDIR,name);im.file_format='PNG';im.save()
for ob in obs[:3]:
    for v in ob.data.vertices:v.co.x/=COLUMN_SCALE[0];v.co.y/=COLUMN_SCALE[1];v.co.z/=COLUMN_SCALE[2]
manifest=[]
for ob in obs:
    ob.hide_render=False;meshutil.select_only([ob],ob)
    tris=sum(len(p.vertices)-2 for p in ob.data.polygons)
    assert tris<16000,(ob.name,tris)
    out=os.path.join(OUTDIR,ob.name+'.glb')
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_normals=True,
        export_texcoords=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT')
    manifest.append(dict(name=ob.name,triangles=tris,chunks=ob['earthChunkCount'],bytes=os.path.getsize(out)))
    print('EARTH_R16_ASSET',manifest[-1],flush=True)
# Publish complete family only; failed Blender Python scripts sometimes return exit 0.
if '--no-publish' not in sys.argv:
    for ob in obs:shutil.copyfile(os.path.join(OUTDIR,ob.name+'.glb'),os.path.join(ROOT,'public/assets/models',ob.name+'.glb'))
    for name in ['magic_earth_normal.png','magic_earth_ao.png','magic_earth_basalt.png']:
        shutil.copyfile(os.path.join(OUTDIR,name),os.path.join(ROOT,'public/assets/textures',name))
with open(os.path.join(OUTDIR,'manifest.json'),'w') as f:json.dump(dict(release=RELEASE,assets=manifest),f,indent=2)
print('EARTH_C2_R16_FAMILY_COMPLETE',flush=True)
