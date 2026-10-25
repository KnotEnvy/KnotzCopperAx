"""C2 r17: dark faceted basalt (chamfered edges, per-face value steps), fractured asymmetric prisms (leaning, snapped,
split and chipped crowns), forked magma junctions, an articulated titan fist and cracked debris.
C2 r16 base: continuous hexagonal basalt prisms, a connected clenched titan fist and irregular break faces.
ONLY run via tools/blender-run.mjs. Preview/release have identical game topology.
A displaced subdivision sculpt is baked to the game mesh: tangent normal + AO/cavity.
UV1 = signed heat (negative = fresh break)/bounce, UV2/3 = rigid fracture pivot/id.
UV0 = shared metric six-asset atlas. AO.R=cavity, AO.G=roughness, AO.B=sharp branching heat.
Flags: --release (finer sculpt) · --no-publish · --geometry-only (no bake/textures, GLBs to OUTDIR only).
Design (board r15): a column prism is ONE continuous shaft. Its rigid collapse chunks meet on hidden, tilted,
faceted break planes (coincident while intact: no horizontal seams); crowns are chamfered and faceted; the magma
runs in one meandering, tapering channel per prism with a diverging branch; warm bounce spills onto neighbours.
Design (board r16): every hex corner carries a narrow chamfer facet (12-point ring) and the vertex colour is a
PER-FACE value step from a fixed key direction (>= 15 % between neighbouring faces, bevel highlight on key-side
edges) so the facets read in the full frame; the pigment is cool blue-black; the warm spill is cut back. Prisms lean,
one per cluster is snapped (offset, shrunk upper shaft on a tilted ledge), one kinks above its break, one has a split
crown, one a spalled corner; crowns are tilted break planes of varied cut. Four magma motifs: fork that pools at a
wide junction and runs over the edge onto the adjacent face, inverted fork from the base, a jag that crosses the
edge, and a dying channel. The fist has negative-field finger gaps, a hard knuckle row, a tapered wrist and a cube-
element faceted forearm; chips carry a glowing crack.
"""
import bpy, math, os, sys, random, shutil, json
import numpy as np
from mathutils import Vector, Euler
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'blender'))
from lib import pipeline, meshutil
OUTDIR = os.path.join(ROOT, 'progress/tmp/earth-basalt-r17-build')
os.makedirs(OUTDIR, exist_ok=True)
RELEASE = '--release' in sys.argv
GEOMETRY_ONLY = '--geometry-only' in sys.argv
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
COLUMN_SCALE = (1.4, 1.4, 3.65)   # unit column mesh -> gameplay metres (unwrap/sculpt/bake/spill use this)

KEY=Vector((-.62,-.66,.42)).normalized()   # fixed key for the baked per-face value steps (upper left, camera side)
class Rock:
    def __init__(self, name, facet=1.0):
        self.name=name; self.v=[]; self.f=[]; self.heat=[]; self.bounce=[]; self.pivot=[]; self.seed=[]; self.shade=[]; self.chunks=0
        self.facet=facet   # strength of the per-face key step (1 = columns)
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
            # r17: crisp per-FACE value step (board: adjacent hex faces got the same light -> rounded cylinders).
            # A fixed key gives neighbouring faces >= 15 % luminance difference and a bevel highlight where a
            # chamfer facet points at the key; up-facing facets are a step lighter (sky).
            n=poly.normal; d=max(0.,n.dot(KEY))
            fs=1.+self.facet*((.54+.46*d)-1.+.15*d**10+(.06 if n.z>.6 else 0.))
            for li in poly.loop_indices:
                vi=me.loops[li].vertex_index; s=self.shade[vi]*fs; p=self.pivot[vi]
                col.data[li].color=(s*.97,s,s*1.04,1)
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

def sstep(a,b,x):
    u=max(0.,min(1.,(x-a)/(b-a))); return u*u*(3-2*u)

# Per cluster: prism 0 is the dominant shaft. Styles: snap (offset, shrunk upper shaft on a tilted ledge), kink (upper
# shaft leans away above its break), split (V-notched crown, two heights), chip (spalled crown corner).
STYLES=[['snap','kink','split','chip'],['kink','snap','chip','split'],['split','snap','kink','chip']]
# Magma motifs: 0 fork-up (pools at a wide junction, branch runs over the edge onto the next face), 1 inverted fork
# (two base channels merge), 2 jag (lateral jog with a pool, crosses the edge), 3 cold dying channel.
MOTIFS=[[0,2,3,1],[1,0,2,0],[2,0,1,3]]
CHAMFER=.11   # chamfer facet width as a fraction of a hex edge

def column(variant):
    rng=random.Random(17120+variant*53); R=Rock('magic_basalt%d'%variant)
    cluster=[(-.12,.09,.265,1.0),(.25,.12,.205,.83),(-.29,-.22,.19,.64),(.13,-.24,.225,.75)]
    # The molten face must face the gameplay camera after the runtime yaw (variant*2.13 about up).
    # Blender -Y is the camera side; glTF yaw th maps local (-sin th, -cos th) in Blender xy to the camera.
    th=variant*2.13; cam=Vector((-math.sin(th),-math.cos(th),0))
    for prism,(cx,cy,radius,h) in enumerate(cluster):
        h*=1+(.025*math.sin(variant*3+prism) if prism else 0)
        style=STYLES[variant][prism]; motif=MOTIFS[variant][prism]
        phase=.12+variant*.19+prism*.16
        corners=[Vector((math.cos(phase+k*math.tau/6)*radius*rng.uniform(.90,1.10),math.sin(phase+k*math.tau/6)*radius*rng.uniform(.90,1.10),0)) for k in range(6)]
        centre=Vector((cx,cy,0))
        # Chamfered ring: every corner splits into a before/after point; wide face k runs after_k -> before_{k+1}.
        pts=[]
        for k in range(6):
            A=corners[k];B=corners[(k+1)%6];F=corners[(k-1)%6]
            pts.append((A+(F-A)*CHAMFER, A+(B-A)*CHAMFER))
        wide=[(pts[k][1],pts[(k+1)%6][0]) for k in range(6)]
        facing=sorted(range(6),key=lambda k:-((wide[k][0]+wide[k][1]).normalized()).dot(cam))
        fk=facing[0] if prism%2==0 else facing[1]     # alternate: two best camera-facing faces across the cluster
        side=1 if (prism+variant)%2 else -1
        fk2=(fk+side)%6                                 # adjacent wide face that receives the fork / jag
        A,B=wide[fk]; nf=(A+B).normalized()
        A2,B2=wide[fk2]; nf2=(A2+B2).normalized()
        # Lean, kink above the top break, snapped upper shaft, tilted crown plane, split notch, spalled corner.
        lean=Vector((rng.uniform(-.10,.10),rng.uniform(-.06,.06),0))
        if prism==0: lean.x=.085 if variant%2 else -.095
        kink=Vector((rng.uniform(.045,.075)*rng.choice((-1,1)),rng.uniform(-.05,.05),0)) if style in ('kink','snap') else Vector((0,0,0))
        snap=Vector((.022*(1 if lean.x<0 else -1),-.014,0)) if style=='snap' else Vector((0,0,0))
        snap_scale=.965 if style=='snap' else 1.
        ta=rng.uniform(0,math.tau); tilt=rng.uniform(.22,.36)*(1.2 if style=='kink' else 1.)
        sx,sy=math.cos(ta)*tilt,math.sin(ta)*tilt
        na=ta+rng.uniform(1.0,2.1); nn=Vector((math.cos(na),math.sin(na),0))
        chamfer_scale={'snap':.985,'kink':.95,'split':.95,'chip':.96}[style]
        top_scale={'snap':.95,'kink':.86,'split':.90,'chip':.91}[style]
        crown=[.030*math.sin(k*2.2+prism+variant)+.012*math.cos(k*4.1+variant) for k in range(6)]
        chip_k=(fk+3+prism)%6; crown[chip_k]-=(.16 if style=='chip' else .07)
        cold=motif==3
        gain=.60 if cold else 1.0
        t_end={0:.82,1:.80,2:.70,3:.50}[motif]+.04*math.sin(prism+variant*2)
        t_j=.36+.05*math.cos(prism*3+variant)          # junction / merge / jog height
        cuts=[.30+.05*math.sin(prism*2+variant), .62+.04*math.cos(prism+variant)]
        tilts=[(rng.uniform(-.10,.10),rng.uniform(-.10,.10)) for _ in cuts]
        peak_dir=Vector((sx,sy,0)).normalized()
        def notch(lx,ly):
            if style!='split': return 0.
            return -.13*max(0.,1.-abs(lx*nn.x+ly*nn.y)/.15)
        def gfac(k,t):
            # Spalled corner: the crown corner's two chamfer points move inward above t=.78.
            if k==chip_k and t>.78: return 1.-(.30 if style=='chip' else .12)*min(1.,(t-.78)/.22)
            return 1.
        def rs(t):
            if t==.955: return chamfer_scale
            if t==1.: return top_scale
            return 1.+.04*math.sin(t*4.2+phase)
        def taper(t,end,w=.16): return max(0.,min(1.,(end-t)/w))
        def um_of(t): return .44+.16*zig(t,prism*5+variant)+.05*math.sin(t*9+prism)
        # ---- channel programme per motif: main + extra on face fk, one channel on face fk2 ----
        def chan_main(t):
            um=um_of(t); tp=taper(t,t_end)
            wm=max(.006,(.125-.060*t)*tp); pool=0.; hotb=0.
            if motif==0:
                pool=math.exp(-((t-t_j)/.045)**2); wm*=1+.45*pool; hotb=.14*pool
            if motif==2:
                jog=sstep(.40,.47,t); um+=side*.26*jog
                pool=math.exp(-((t-.435)/.04)**2); wm*=1+.55*pool; hotb=.12*pool
            if motif==3: wm=max(.006,.095*tp)
            dm=min(.085,(.040+.55*wm))*tp if tp>0 else 0.
            return um,wm,dm,hotb
        t_x=None   # height where the fork leaves face fk over the edge
        def chan_extra(t):
            # Returns (centre u, half width, depth, kind) of the extra channel on face fk or None (closed).
            um,wm,dm,_=chan_main(t)
            if motif==0:
                o=max(0.,min(1.,(t-t_j)/.07)); run=max(0.,t-t_j)
                wb=max(.006,.095*o*taper(t,t_end-.02,.14))
                b=um+side*(wm+.085+run*1.15)
                hi=.95 if side>0 else .05
                over=max(0.,(b+wb)-hi) if side>0 else max(0.,(hi-(b-wb)))
                if over>0: b=(hi-wb) if side>0 else (hi+wb); wb=max(.006,wb*max(0.,1-over/.05))
                return b,wb,(.036+.55*wb)*o if wb>.0061 else 0.,2
            if motif==1:
                k=max(0.,1.-t/t_j); w2=max(.006,.080*k**.6*(1 if k>0 else 0))
                b=um-side*(.30*k+wm+.03)
                return b,w2,(.036+.55*w2) if w2>.0061 else 0.,2
            return None
        if motif==0:
            for i in range(400):
                tt=i/400
                e=chan_extra(tt)
                if tt>t_j and e[1]<=.0061: t_x=tt; break
            if t_x is None: t_x=t_end-.1
        def chan_face2(t):
            # Channel on the adjacent face fk2: starts at the shared edge.
            edge=.05 if side>0 else .95; inward=1 if side>0 else -1
            if motif==0:
                if t<t_x: return None
                o=max(0.,min(1.,(t-t_x)/.05)); run=t-t_x
                w=max(.006,.080*o*taper(t,t_end-.03,.14)); u=edge+inward*(.03+run*.60)
                return u,w,(.034+.5*w)*o if w>.0061 else 0.,2
            if motif==2:
                if t<.42: return None
                o=max(0.,min(1.,(t-.42)/.05)); run=t-.42
                w=max(.006,.075*o*taper(t,t_end-.05,.12)); u=edge+inward*(.04+run*.45)
                return u,w,(.034+.5*w)*o if w>.0061 else 0.,2
            if motif==1:
                if t>.40: return None
                w=max(.006,.030*taper(t,.40,.10)); u=edge+inward*.10
                return u,w,.025 if w>.0061 else 0.,2
            return None
        def face_items(k,t):
            # Fixed structure per face (never sorted): face fk = main 4 + extra 4, face fk2 = 4.
            tp=taper(t,t_end)
            def four(c,w,d,kind,hot):
                return [(c-w-.07,0.,0,1.,0.),(c-w,d,kind,0.,hot),(c+w,d,kind,0.,hot),(c+w+.07,0.,0,1.,0.)]
            items=[]
            if k==fk:
                um,wm,dm,hotb=chan_main(t)
                hot=min(.99,gain*(.97-.40*t)+hotb)
                main=four(um,wm,dm,1,hot)
                e=chan_extra(t)
                if e is None: extra=four(um+side*(wm+.09),.006,0.,2,0.)
                else: extra=four(e[0],e[1],e[2],e[3],gain*(.97-.40*t)*.74)
                ex_side=side if motif!=1 else -side
                items=main+extra if ex_side>0 else extra+main
            elif k==fk2:
                e=chan_face2(t)
                edge=.05 if side>0 else .95
                if e is None: items=four(edge+(.12 if side>0 else -.12),.006,0.,2,0.)
                else: items=four(e[0],e[1],e[2],e[3],gain*(.97-.40*t)*.68)
            # Monotone u (no inverted quads) inside the face.
            out=[]; last=.012
            for u,d,kind,sh,hot in items:
                u=max(last+.006,min(.985,u)); last=u; out.append((u,d,kind,sh,hot))
            return out
        def bridge_hot(t):
            # The crack crossing the edge between fk and fk2: warm the chamfer between them around the crossing.
            if motif==0 and t_x is not None and abs(t-t_x)<.06: return .55*gain
            if motif==2 and .40<t<.50: return .50*gain
            return 0.
        def place(loc,t,chunk,pivot,seed,z_of,hot,bounce,shade):
            z=z_of(loc.x,loc.y)
            q=Vector(loc)
            if chunk==2: q=q*snap_scale+snap
            q=q+centre+lean*t+(kink*max(0.,t-cuts[1]) if chunk==2 else Vector((0,0,0)))
            q.z=z
            return R.vertex(q,hot,bounce,pivot,seed,shade)
        def ring(t, z_of, chunk, pivot, seed):
            row=[]
            tp=taper(t,t_end)
            for k in range(6):
                P,Q=wide[k]; items=[(0.,0.,0,0.,0.)]+face_items(k,t)
                nfk=(P+Q).normalized()
                for u,depth,kind,shoulder,hot in items:
                    g=(1-u)*gfac(k,t)+u*gfac((k+1)%6,t)
                    loc=P.lerp(Q,u)*rs(t)*g
                    if depth>0: loc=loc-nfk*depth
                    bounce=.42*shoulder*max(0.,min(1.,(t_end-t)/.18))
                    shade=(.92+.10*t)*(.55 if (kind and depth>0) else 1.)
                    hb=hot
                    if u==0. and kind==0 and ((side>0 and k==fk2) or (side<0 and k==fk)): hb=bridge_hot(t)
                    row.append(place(loc,t,chunk,pivot,seed,z_of,hb,bounce,shade))
                # chamfer start point before_{k+1}
                kk=(k+1)%6
                loc=pts[kk][0]*rs(t)*gfac(kk,t)
                hb=bridge_hot(t) if ((side>0 and kk==fk2) or (side<0 and kk==fk)) else 0.
                row.append(place(loc,t,chunk,pivot,seed,z_of,hb,0.,(.92+.10*t)))
            return row
        rows_t=[0.,.15,cuts[0],.46,cuts[1],.78,.90,.955,1.]
        chunk_rows=[rows_t[0:3],rows_t[2:5],rows_t[4:9]]
        def corner_of(lx,ly): return int(round(((math.atan2(ly,lx)-phase)/(math.tau/6))))%6
        def z_fn(j_t):
            if j_t in cuts:
                a,b=tilts[cuts.index(j_t)]
                return lambda lx,ly,t=j_t: h*t+a*lx+b*ly+.012*math.sin(lx*31+ly*27)
            if j_t==1.:
                return lambda lx,ly: h+sx*lx+sy*ly+crown[corner_of(lx,ly)]*.5+notch(lx,ly)
            if j_t==.955:
                return lambda lx,ly: h*.955+.6*(sx*lx+sy*ly)+.6*notch(lx,ly)
            return lambda lx,ly,t=j_t: h*t
        for ci,trow in enumerate(chunk_rows):
            seed=R.chunks+1; R.chunks+=1
            z0,z1=h*trow[0],h*trow[-1]; pivot=Vector((cx,cy,(z0+z1)/2))
            rings=[ring(t,z_fn(t),ci,pivot,seed) for t in trow]
            for vi in rings[-1] if trow[-1]==1. else []: R.shade[vi]*=1.10
            n=len(rings[0])
            for j in range(len(rings)-1):
                for k in range(n): R.quad(rings[j][k],rings[j][(k+1)%n],rings[j+1][(k+1)%n],rings[j+1][k])
            # Caps. Bottom of chunk 0 and top crown are real surfaces; break caps are coincident interior facets
            # (the snapped prism exposes an up-facing ledge of its lower cap).
            for which,row_t,ring_v in [('bottom',trow[0],rings[0]),('top',trow[-1],rings[-1])]:
                ptsv=[Vector(R.v[i]) for i in ring_v]; c=sum(ptsv,Vector())/len(ptsv)
                if row_t==1.:
                    pl=peak_dir*radius*.28*top_scale
                    pz=h+sx*pl.x+sy*pl.y+.022+notch(pl.x,pl.y)
                    pq=Vector((pl.x,pl.y,0))*snap_scale+snap+centre+lean+kink*max(0.,1.-cuts[1]); pq.z=pz
                    cap=[R.vertex(R.v[vi],0.,.03,pivot,seed,1.12*(.92+.10)) for vi in ring_v]
                    ci_=R.vertex(pq,0.,.03,pivot,seed,1.18); R.fan(cap,ci_,up=True)
                elif row_t==0.:
                    cap=[R.vertex(R.v[vi],0.,.02,pivot,seed,.7) for vi in ring_v]
                    ci_=R.vertex(c-Vector((0,0,.01)),0.,.02,pivot,seed,.7); R.fan(cap,ci_,up=False)
                else:
                    k=cuts.index(row_t); rc=random.Random(900+variant*31+prism*7+k)
                    off=Vector((rc.uniform(-.05,.05)*radius,rc.uniform(-.05,.05)*radius,rc.uniform(-.018,.018)*h))
                    cap=[R.vertex(R.v[vi],-1.,.04,pivot,seed,.85) for vi in ring_v]
                    ci_=R.vertex(c+off,-1.,.04,pivot,seed,.9)
                    R.fan(cap,ci_,up=(which=='top'))
    R.spill(np.array(COLUMN_SCALE),radius=.26,gain=.34)
    return R.finish()

def polyhedron(R, centre, scale, seed, planes=6, sub=1, roughness=.07, angles=(0,0,0), crack=None):
    # Irregular broken polyhedron: a jittered ico-sphere clipped by random planes -> flat chipped facets.
    # crack=(normal, offset, half width, heat): a glowing seam where the chunk is splitting (r17: L1 shards / chips).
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
        heat=0.
        if crack:
            cn,cd,cw,ch=crack; dist=abs(p.dot(cn)-cd+.05*math.sin(p.z*6+p.x*4))
            heat=ch*max(0.,1-dist/cw)**1.4
        R.vertex(q,heat,.02 if heat<.05 else 0.,pivot,seed,shade*(.6 if heat>.3 else 1.))
    for face in ob.data.polygons:
        ids=[start+i for i in face.vertices]
        for i in range(1,len(ids)-1):R.f.append((ids[0],ids[i],ids[i+1]))
    R.chunks+=1;bpy.data.objects.remove(ob,do_unlink=True)

def loose_rock():
    # The chip doubles as the L1 Tremor Shard (scaled tall at runtime): a broad base and a glowing crack up one side.
    R=Rock('magic_earth_chip',facet=.9);polyhedron(R,(0,0,.40),(.50,.40,.42),1,planes=7,sub=2,roughness=.10,crack=(Vector((.78,.18,.60)).normalized(),.06,.10,.80))
    return R.finish()

def boulder():
    R=Rock('magic_earth_boulder',facet=.8)
    for seed,centre,scale,ang,crack in [(1,(0,0,0),(.88,.70,.72),(0,.2,.3),(Vector((.3,-.9,.3)).normalized(),.02,.07,.55)),(2,(-.58,.12,.10),(.50,.46,.50),(.4,0,.9),None),(3,(.41,-.26,.29),(.54,.44,.52),(.1,.5,.2),(Vector((-.6,-.7,.4)).normalized(),.1,.06,.5))]:
        polyhedron(R,centre,scale,seed,planes=8,sub=3,roughness=.06,angles=ang,crack=crack)
    return R.finish()

def fist():
    # ONE connected clenched fist (knuckles down, forearm +Z, negative Y faces the gameplay camera) built as a
    # metaball union, converted to a mesh and decimated into angular stone planes. r17: negative-field carvers cut
    # real occluded gaps between the curled fingers and under the thumb, a hard knuckle row protrudes on the dorsal
    # edge, the wrist tapers and the forearm is a stack of twisted CUBE elements (faceted, with spall notches).
    R=Rock('magic_earth_fist',facet=.8)
    mb=bpy.data.metaballs.new('fist_mb'); ob=bpy.data.objects.new('fist_mb',mb); bpy.context.collection.objects.link(ob)
    mb.resolution=.034; mb.render_resolution=.034; mb.threshold=.6
    def el(x,y,z,r,s=(1,1,1),rot=None,stiff=2.0,neg=False,kind='ELLIPSOID'):
        # Visible semi-axes = r*s: Blender's field is stiff*(1-d^2/R^2)^3, so R = r / sqrt(1-(threshold/stiff)^(1/3)).
        e=mb.elements.new(); e.type=kind; e.co=(x,y,z); e.radius=r/math.sqrt(1-(.6/stiff)**(1/3)); e.stiffness=stiff
        e.size_x,e.size_y,e.size_z=s; e.use_negative=neg
        if rot: e.rotation=Euler(rot).to_quaternion()
    # Palm faces the gameplay camera (-Y). Wide metacarpal block; the dorsal slab behind.
    el(0,.02,.80,.52,(1.58,.70,.84),stiff=3)
    el(0,.30,.88,.42,(1.32,.50,.78),stiff=4)
    FX=[-.63,-.21,.21,.63]
    for i,x in enumerate(FX):
        st=[.02,.07,.04,-.04][i]; r=[.255,.27,.265,.245][i]
        knots=[((x,.16,.44+st),r*.98,6),((x,-.08,.30+st),r*1.0,7),((x,-.32,.25+st*1.3),r*1.06,7),
               ((x,-.52,.42+st),r*.96,8),((x*.98,-.54,.62+st),r*.84,8),((x*.96,-.40,.78+st),r*.70,8)]
        for (kx,ky,kz),kr,ks in knots: el(kx,ky,kz,kr,stiff=ks)
        # Hard knuckle: a stiff bump on the dorsal edge of each MCP joint.
        el(x,.22,.47+st,.15,stiff=10)
    # Negative carvers: deep occluded gaps between the fingers (follow the curl), and the fold under the thumb.
    for xm in [(FX[0]+FX[1])/2,(FX[1]+FX[2])/2,(FX[2]+FX[3])/2]:
        el(xm,-.34,.42,.040,(1.,3.0,2.0),rot=(.35,0,0),stiff=10,neg=True)
        el(xm,-.47,.72,.035,(1.,1.3,1.6),stiff=10,neg=True)
    el(0,-.50,.46,.030,(12.,1.,1.2),stiff=10,neg=True)      # proximal fold across the knuckle row
    # Opposed thumb: root on the radial side of the palm, crossing in front of the index and middle fingers.
    el(.82,.00,.88,.30,stiff=4)
    for (kx,ky,kz),kr in [((.80,-.30,.74),.27),((.66,-.60,.60),.26),((.46,-.76,.55),.24),((.22,-.82,.53),.22),((.02,-.80,.53),.18)]: el(kx,ky,kz,kr,stiff=7)
    el(.40,-.72,.33,.032,(6.,1.,1.3),rot=(0,0,.22),stiff=10,neg=True)   # crease under the thumb
    # Tapered wrist, then a faceted forearm: twisted CUBE elements (hard planes) with two spall notches.
    el(0,.14,1.32,.36,(1.05,.84,.70),stiff=3)
    el(.02,.16,1.70,.15,(.42,.30,.26),rot=(0,0,.22),stiff=5,kind='CUBE')
    el(.06,.18,2.06,.15,(.48,.34,.28),rot=(.08,.04,-.16),stiff=5,kind='CUBE')
    el(.10,.20,2.34,.14,(.42,.30,.22),rot=(-.05,.06,.26),stiff=5,kind='CUBE')
    el(.36,.02,1.92,.11,(.20,.16,.30),rot=(0,.3,.15),stiff=5,kind='CUBE')     # flexor mass, thumb side
    el(-.42,.28,2.22,.11,(.16,.14,.34),rot=(.25,0,-.2),stiff=5,kind='CUBE')   # ulnar ridge
    el(-.30,-.30,1.70,.10,(.18,.10,.14),rot=(.3,.2,0),stiff=6,kind='CUBE')    # chipped bulge, camera side
    el(.30,-.26,2.30,.10,(.16,.10,.16),rot=(0,.3,.4),stiff=6,kind='CUBE')
    el(-.50,-.20,1.90,.06,(.08,.12,.12),stiff=8,neg=True,kind='CUBE')        # spall notches
    el(.56,.24,2.28,.06,(.08,.10,.14),rot=(0,0,.4),stiff=8,neg=True,kind='CUBE')
    el(.10,-.34,2.46,.05,(.14,.06,.08),rot=(.2,0,.3),stiff=8,neg=True,kind='CUBE')
    meshutil.select_only([ob],ob); bpy.ops.object.convert(target='MESH')
    ob=bpy.context.object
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
    for angle in [24,20,16,12,9]:
        ob.data=smooth.copy()
        mod=ob.modifiers.new('stone planes','DECIMATE'); mod.ratio=min(1.,4600./max(1,tris0)); bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('planar','DECIMATE'); mod.decimate_type='DISSOLVE'; mod.angle_limit=math.radians(angle); bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('tri','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=mod.name)
        bad=repair(ob)
        print('FIST_METABALL',tris0,'-> angle',angle,'tris',sum(len(p.vertices)-2 for p in ob.data.polygons),'nonmanifold',bad,flush=True)
        if bad==0: break
    assert nonmanifold(ob)==0,'fist decimate left non-manifold edges'
    # Keep only the largest shell (a negative carver can pinch off a sliver).
    bm=bmesh.new(); bm.from_mesh(ob.data)
    seen=set(); shells=[]
    for f in bm.faces:
        if f.index in seen: continue
        stack=[f]; comp=[]
        while stack:
            g=stack.pop()
            if g.index in seen: continue
            seen.add(g.index); comp.append(g)
            for e in g.edges:
                for n in e.link_faces:
                    if n.index not in seen: stack.append(n)
        shells.append(comp)
    if len(shells)>1:
        shells.sort(key=len)
        for comp in shells[:-1]: bmesh.ops.delete(bm,geom=comp,context='FACES')
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        print('FIST_SHELLS',[len(c) for c in shells],flush=True)
    bm.to_mesh(ob.data); bm.free()
    pivot=Vector((0,.1,1.3)); seed=1; start=len(R.v)
    mids=[(FX[0]+FX[1])/2,(FX[1]+FX[2])/2,(FX[2]+FX[3])/2]
    for vi in ob.data.vertices:
        p=vi.co.copy(); n=vi.normal
        shade=.86+.12*math.sin(p.x*6+p.y*5+p.z*4)**2
        # Magma glows from inside the finger gaps and the thumb fold: side-facing vertices deep in a carved gap.
        heat=0.
        if p.z<.92 and p.y<.05:
            g=min(abs(p.x-m) for m in mids)
            if g<.075 and abs(n.x)>.45: heat=.62*max(0.,1-g/.075)
        if .25<p.x<.62 and -.80<p.y<-.50 and abs(p.z-.36)<.06 and n.z<-.3: heat=max(heat,.5)
        R.vertex(p,heat,.02 if heat==0. else .0,pivot,seed,shade*(.6 if heat>0 else 1.))
    for face in ob.data.polygons:
        ids=[start+i for i in face.vertices]
        for i in range(1,len(ids)-1):R.f.append((ids[0],ids[i],ids[i+1]))
    R.chunks+=1; bpy.data.objects.remove(ob,do_unlink=True)
    R.spill(np.array((1.,1.,1.)),radius=.16,gain=.30)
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
                if fist:
                    fade=fade*np.clip((z+.05)/.30,0,1)*np.clip((y+1.1)/.5,0,1)   # keep the curled fingers clean
                    width=width*1.5
                    # second fracture system on the forearm facets (r17: cracks that light the mass)
                    d=np.minimum(d,np.where(z>.15,np.abs(x+.35-path*.5+(z-.5)*.9)*1.1,10))
                value=np.clip(1-d/width,0,1)**.65*fade*(.95 if fist else .92)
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
        print('EARTH_R17_GEOMETRY',dict(name=ob.name,triangles=tris,chunks=ob['earthChunkCount']),flush=True)
    print('EARTH_C2_R17_GEOMETRY_COMPLETE',flush=True); sys.exit(0)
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
    coord=nodes.new('ShaderNodeTexCoord');noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7;noise.inputs['Detail'].default_value=2.5
    links.new(coord.outputs['Position'] if 'Position' in coord.outputs else coord.outputs['Object'],noise.inputs['Vector'])
    # r17 pigment: cool blue-black basalt (board r16: the r16 warm-grey read as pale sandstone/cork next to the snowy
    # ground). Broad mineral patches; the baked micro-chip normal supplies the fine grain.
    ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.30;ramp.color_ramp.elements[0].color=(.115,.122,.140,1)
    ramp.color_ramp.elements[1].position=.72;ramp.color_ramp.elements[1].color=(.33,.345,.375,1)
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
    print('EARTH_R17_ASSET',manifest[-1],flush=True)
# Publish complete family only; failed Blender Python scripts sometimes return exit 0.
if '--no-publish' not in sys.argv:
    for ob in obs:shutil.copyfile(os.path.join(OUTDIR,ob.name+'.glb'),os.path.join(ROOT,'public/assets/models',ob.name+'.glb'))
    for name in ['magic_earth_normal.png','magic_earth_ao.png','magic_earth_basalt.png']:
        shutil.copyfile(os.path.join(OUTDIR,name),os.path.join(ROOT,'public/assets/textures',name))
with open(os.path.join(OUTDIR,'manifest.json'),'w') as f:json.dump(dict(release=RELEASE,assets=manifest),f,indent=2)
print('EARTH_C2_R17_FAMILY_COMPLETE',flush=True)
