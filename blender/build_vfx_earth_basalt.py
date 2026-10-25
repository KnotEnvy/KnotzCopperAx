"""C2 r15: heavy prismatic basalt, interrupted recessed faults and an articulated stone titan fist.
ONLY run via tools/blender-run.mjs. Preview/release have identical game topology.
A displaced subdivision sculpt is baked to the game mesh: tangent normal + AO/cavity.
UV1 = signed heat (negative = fresh break)/bounce, UV2/3 = rigid fracture pivot/id.
UV0 = shared metric six-asset atlas. AO.R=cavity, AO.G=roughness, AO.B=sharp branching heat.
"""
import bpy, math, os, sys, random, shutil, json
import numpy as np
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'blender'))
from lib import pipeline, meshutil
OUTDIR = os.path.join(ROOT, 'progress/tmp/earth-basalt-r15-build')
os.makedirs(OUTDIR, exist_ok=True)
RELEASE = '--release' in sys.argv
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)

class Rock:
    def __init__(self, name):
        self.name=name; self.v=[]; self.f=[]; self.heat=[]; self.bounce=[]; self.pivot=[]; self.seed=[]; self.shade=[]; self.chunks=0
    def vertex(self, p, heat, bounce, pivot, seed, shade):
        self.v.append(tuple(p)); self.heat.append(heat); self.bounce.append(bounce)
        self.pivot.append(tuple(pivot)); self.seed.append(seed); self.shade.append(shade)
        return len(self.v)-1
    def quad(self,a,b,c,d): self.f.extend([(a,b,c),(a,c,d)])
    def finish(self):
        me=bpy.data.meshes.new(self.name); me.from_pydata(self.v,[],self.f); me.update()
        ob=bpy.data.objects.new(self.name,me); bpy.context.collection.objects.link(ob)
        # Broad prismatic face normals; the high sculpt supplies fine mineral relief.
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
    # Piecewise rock faults: at least nine direction changes over the full shaft.
    f=t*10; k=math.floor(f); u=f-k
    return (math.sin(k*2.37+seed)*.17*(1-u)+math.sin((k+1)*2.37+seed)*.17*u)

def column(variant):
    # Four individually crowned hexagonal prisms. The low mesh is stored unit-height;
    # unwrap/sculpt/bake below use its actual gameplay metric (1.4 x 1.4 x 3.65m).
    rng=random.Random(15120+variant*47); R=Rock('magic_basalt%d'%variant)
    cluster=[(-.12,.09,.265,1.0),(.25,.12,.205,.83),(-.29,-.22,.19,.64),(.13,-.24,.225,.75)]
    for prism,(cx,cy,radius,h) in enumerate(cluster):
        h*=1+(.025*math.sin(variant*3+prism) if prism else 0)
        phase=.12+variant*.19+prism*.16
        corners=[Vector((math.cos(phase+k*math.tau/6)*radius*rng.uniform(.93,1.07),math.sin(phase+k*math.tau/6)*radius*rng.uniform(.93,1.07),0)) for k in range(6)]
        splits=[0,h*(.29+.045*math.sin(prism*2+variant)),h*(.63+.035*math.cos(prism+variant)),h]
        crown=[.020*math.sin(k*2.2+prism+variant)+.008*math.cos(k*4.1) for k in range(6)]
        for layer in range(3):
            seed=R.chunks+1;R.chunks+=1
            z0,z1=splits[layer:layer+2];pivot=Vector((cx,cy,(z0+z1)/2))
            shade=rng.uniform(.70,.96);rows=[]
            fault=(4+prism+variant)%6
            fork=(fault+1)%6 if layer==1 and prism in [0,3] else -1
            # Only selected joints are molten; intact stone bridges interrupt each fault.
            heat_gain=(.94-.29*z0/h)*(1 if prism!=2 else .62)
            for j,t in enumerate([0,.10,.46,.88,1]):
                z=z0+(z1-z0)*t;row=[]
                bevel=(.81 if layer==2 and j==4 else .92) if j in [0,4] else 1
                for k in range(6):
                    A=corners[k]; B=corners[(k+1)%6]
                    us=[.08,.92]
                    # A true recessed, tapered channel with a diagonal fork at the upper shoulder.
                    if k in [fault,fork]:us=[.08,.34,.46,.54,.66,.92]
                    wobble=max(-.23,min(.23,.20*math.sin(j*2.5+seed)+(.13*t if layer%2 else -.12*t)))
                    for ii,u0 in enumerate(us):
                        inner=k in [fault,fork] and ii in [2,3]
                        shoulder=k in [fault,fork] and ii in [1,4]
                        u=u0+((wobble if k==fault else -.24+.43*t) if k in [fault,fork] and ii in [1,2,3,4] else 0)
                        q=A.lerp(B,u)*bevel
                        if inner:q*=.77 if j not in [0,4] else .94
                        elif shoulder:q*=.99
                        top=crown[k]*(1-u)+crown[(k+1)%6]*u
                        q+=Vector((cx,cy,z+top*(t if layer==2 else .25)))
                        q.z+=.002 if j==0 else -.002 if j==4 else 0
                        hot=heat_gain*([.18,.82,1,.35,0][j])*(.64 if k==fork else 1) if inner else 0
                        bounce=.47*([.3,.9,1,.5,.08][j]) if shoulder else .025
                        face_shade=shade*(.73+.32*math.sin(k*1.9+prism)**2)
                        if j in [0,4] or ii in [0,len(us)-1]:face_shade*=1.23
                        row.append(R.vertex(q,hot,bounce,pivot,seed,face_shade))
                rows.append(row)
            n=len(rows[0])
            for j in range(4):
                for k in range(n):R.quad(rows[j][k],rows[j][(k+1)%n],rows[j+1][(k+1)%n],rows[j+1][k])
            # Thick solid hexagonal cross-sections, each belongs to its own rigid chunk.
            for j in [0,4]:
                c=sum((Vector(R.v[i]) for i in rows[j]),Vector())/n
                cap=[]
                for vi in rows[j]:cap.append(R.vertex(R.v[vi],-1,.04,pivot,seed,shade*.92))
                ci=R.vertex(c,-1,.04,pivot,seed,shade*.88)
                for k in range(n):R.f.append((ci,cap[(k+1)%n],cap[k]) if j==0 else (ci,cap[k],cap[(k+1)%n]))
    return R.finish()

def add_mass(R, centre, scale, seed, angles=(0,0,0), block=False, detail=1, channels=False):
    # Sculpted angular rock mass; bevelled thick shoulders, chipped faces and an unequal silhouette.
    if channels and seed==3:
        bpy.ops.mesh.primitive_cone_add(vertices=7,radius1=.88,radius2=1.08,depth=2,location=(0,0,0))
    elif block:bpy.ops.mesh.primitive_cone_add(vertices=6 if seed%3 else 5,radius1=1.04,radius2=.90,depth=2,rotation=(0,0,.19*seed),location=(0,0,0))
    else:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1)
    ob=bpy.context.object
    if block:
        mod=ob.modifiers.new('thick chipped edges','BEVEL');mod.width=.12 if channels and seed==3 else .22;mod.segments=2
        bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
        if detail:
            mod=ob.modifiers.new('sculpt grid','SUBSURF');mod.subdivision_type='SIMPLE';mod.levels=detail;bpy.ops.object.modifier_apply(modifier=mod.name)
    from mathutils import Euler
    rot=Euler(angles).to_matrix();pivot=Vector(centre); start=len(R.v)
    for vi in ob.data.vertices:
        p=vi.co.copy(); a=math.atan2(p.y,p.x); zz=p.z
        # Branching channels carved into the mass, not just a colour painted on its facet edges.
        d=min(abs(math.sin(a*2+zig(zz*.5+.5,seed)*4)),abs(math.sin(a*3-zz*2+seed))+.18)
        if channels:
            path=-.20+zig((zz+1)*.5,seed)*1.8+.07*math.sin(p.y*5)
            branch=.48+zig((zz+1)*.5,seed+7)*1.2
            d=min(abs(p.x-path),abs(p.x-branch)+.025)
        groove=max(0,1-d/(.22 if not channels else .26)); rough=(.055 if block else .075)*math.sin(p.x*4+p.y*3+seed)*math.sin(p.z*5-p.x*4)
        p*=1+rough-groove*.065
        q=pivot+rot@Vector(tuple(p[i]*scale[i] for i in range(3)))
        R.vertex(q,0,math.exp(-d/.18)*.36,pivot,seed,(.70+.24*math.sin(seed*2.1)**2)*(.80+.20*math.sin(p.x*11+p.y*8+p.z*7+seed)**2))
    for face in ob.data.polygons:
        ids=[start+i for i in face.vertices]
        # Heat follows a broken geological fault, never all bevels around a joint.
        for i in range(1,len(ids)-1):R.f.append((ids[0],ids[i],ids[i+1]))
    R.chunks+=1;bpy.data.objects.remove(ob,do_unlink=True)

def loose_rock():
    R=Rock('magic_earth_chip');add_mass(R,(0,0,.40),(.42,.36,.40),1)
    return R.finish()

def boulder():
    R=Rock('magic_earth_boulder')
    for seed,centre,scale in [(1,(0,0,0),(.85,.68,.70)),(2,(-.58,.12,.10),(.48,.46,.49)),(3,(.41,-.26,.29),(.53,.43,.50))]:
        add_mass(R,centre,scale,seed,block=False)
    return R.finish()

def fist():
    R=Rock('magic_earth_fist')
    # A knuckles-down closed fist. Negative Blender Y faces the gameplay camera.
    # A broad metacarpal bridge sits behind four fingers, never in front of their silhouette.
    add_mass(R,(0,.13,.95),(.76,.35,.48),1,block=True,detail=0,channels=True)
    # Tapering forearm and wrist carry the titan scale cue above the curled hand.
    add_mass(R,(0,.14,1.55),(.47,.34,.29),2,block=True,detail=0,channels=True)
    add_mass(R,(-.02,.18,2.06),(.51,.39,.64),3,angles=(0,.05,.025),block=True,detail=0,channels=True)
    for i,x in enumerate([-.64,-.22,.22,.64]):
        # One continuous curled digit with a broad knuckle, a distal fold and an
        # inward fingertip. Hexagonal/chipped sections retain geological planes.
        f=[.86,1.05,1.0,.82][i];seed=5+i;R.chunks+=1
        path=[(-.16,1.12,.16),(-.37,1.02,.205),(-.59,.84,.225),(-.66,.58,.215),(-.57,.36,.19),(-.35,.30,.155),(-.23,.43,.10)]
        rows=[];pivot=Vector((x,-.43,.65))
        for j,(y,z,r) in enumerate(path):
            prev=path[max(0,j-1)];nxt=path[min(len(path)-1,j+1)]
            tangent=Vector((0,nxt[0]-prev[0],nxt[1]-prev[1])).normalized()
            cross=Vector((0,tangent.z,-tangent.y));row=[]
            for k in range(8):
                a=math.tau*k/8+.12;radius=r*[.93,1.05,1,.84][i]*(1+.045*math.sin(k*3+seed+j))
                q=Vector((x,y*f,1.12+(z-1.12)*f)) + Vector((math.cos(a)*radius,0,0))+cross*math.sin(a)*radius
                row.append(R.vertex(q,0,.025,pivot,seed,.76+.12*math.sin(k*2+seed)**2))
            rows.append(row)
        for j in range(len(rows)-1):
            for k in range(8):R.quad(rows[j][k],rows[j][(k+1)%8],rows[j+1][(k+1)%8],rows[j+1][k])
        for j in [0,len(rows)-1]:
            c=sum((Vector(R.v[v]) for v in rows[j]),Vector())/8;ci=R.vertex(c,0,.02,pivot,seed,.78)
            for k in range(8):R.f.append((ci,rows[j][(k+1)%8],rows[j][k]) if j==0 else (ci,rows[j][k],rows[j][(k+1)%8]))
    # Opposed thumb projects to the side, then bends across the index finger.
    add_mass(R,(.99,-.13,.96),(.26,.26,.31),18,angles=(.12,.12,-.28),block=True,detail=0,channels=True)
    add_mass(R,(.92,-.55,.80),(.20,.27,.19),19,angles=(.1,.25,-.55),block=True,detail=0,channels=True)
    add_mass(R,(.57,-.77,.75),(.26,.16,.15),20,angles=(.12,.2,-.12),block=True,detail=0,channels=True)
    return R.finish()

# UV-rasterized fissures supplement low vertex heat on rounded fist/boulder masses.
# Barycentric object positions keep widths metric and continuous over UV seams.
def heat_atlas(obs,res):
    heat=np.zeros((res,res),np.float32)
    for ob in obs[3:]:
        me=ob.data;uv=me.uv_layers['UVMap']; seeds=me.uv_layers['ChunkZI']
        # One field per anatomical stone mass, normalized by its true bounding box.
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
                # Y branch occupies the upper-middle mass, converges into the main fault.
                d=np.minimum(d,np.where((z>.05)&(z<.78),fork*1.25,10))
                fade=np.clip((.92-np.abs(z))/.28,0,1)
                value=np.clip(1-d/width,0,1)**.65*fade*.88
                patch=heat[y0:y1+1,x0:x1+1];patch[inside]=value[inside]
    return heat

obs=[column(i) for i in range(3)]+[loose_rock(),boulder(),fist()]
for ob in obs[:3]:
    for v in ob.data.vertices:v.co.x*=1.4;v.co.y*=1.4;v.co.z*=3.65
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
albedo=pipeline.new_image('basalt_mineral',res,color=(.28,.29,.30,1))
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
    ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.24;ramp.color_ramp.elements[0].color=(.125,.125,.12,1)
    ramp.color_ramp.elements[1].position=.76;ramp.color_ramp.elements[1].color=(.38,.375,.36,1)
    links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs['Color'],em.inputs['Color']);links.new(em.outputs[0],out.inputs['Surface'])
    hi.data.materials.clear();hi.data.materials.append(mat)
    pipeline.bake_pass(ob,[hi],albedo,kind='EMIT',extrusion=.006,max_ray=.012,samples=1)
    pipeline.bake_pass(ob,[hi],normal,kind='NORMAL',extrusion=.006,max_ray=.012,samples=4)
    pipeline.bake_pass(ob,[hi],ao,kind='AO',extrusion=.006,max_ray=.012,samples=8)
    bpy.data.objects.remove(hi,do_unlink=True)
# AO also supplies the cavity modulation: two scales avoid a dirty uniform face tint.
a= pipeline.image_np(ao);n=pipeline.image_np(normal)
print('BAKE_RANGE',float(n[:,:,:3].min()),float(n[:,:,:3].max()),float(np.std(n[:,:,0])),float(a[:,:,:3].min()),flush=True)
assert np.std(n[:,:,0])>.001 and a[:,:,:3].min()<.98,'Blank normal/AO bake rejected'
a[:,:,:3]=np.clip(a[:,:,:3],.15,1)
# One atlas carries baked cavity in R, restrained mineral roughness in G; heat is packed in B below.
yy,xx=np.mgrid[0:res,0:res]
a[:,:,1]=np.clip(.88+.055*np.sin(xx*.13)*np.sin(yy*.17)+(1-a[:,:,0])*.07,.83,.99)
ao.pixels.foreach_set(a.ravel())
# Save actual selected-to-active bake outputs (never concept image pixels).
for image,name in [(normal,'magic_earth_normal.png'),(ao,'magic_earth_ao.png')]:
    image.filepath_raw=os.path.join(OUTDIR,name);image.file_format='PNG';image.save()
packed=pipeline.image_np(ao);packed[:,:,2]=heat_atlas(obs,res);ao.pixels.foreach_set(packed.ravel())
# Dilate all three maps together into UV gutters; no black/magenta mip seams.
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
    for v in ob.data.vertices:v.co.x/=1.4;v.co.y/=1.4;v.co.z/=3.65
manifest=[]
for ob in obs:
    ob.hide_render=False;meshutil.select_only([ob],ob)
    tris=sum(len(p.vertices)-2 for p in ob.data.polygons)
    assert tris<16000,(ob.name,tris)
    out=os.path.join(OUTDIR,ob.name+'.glb')
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_normals=True,
        export_texcoords=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT')
    manifest.append(dict(name=ob.name,triangles=tris,chunks=ob['earthChunkCount'],bytes=os.path.getsize(out)))
    print('EARTH_R15_ASSET',manifest[-1],flush=True)
# Publish complete family only; failed Blender Python scripts sometimes return exit 0.
if '--no-publish' not in sys.argv:
    for ob in obs:shutil.copyfile(os.path.join(OUTDIR,ob.name+'.glb'),os.path.join(ROOT,'public/assets/models',ob.name+'.glb'))
    for name in ['magic_earth_normal.png','magic_earth_ao.png','magic_earth_basalt.png']:
        shutil.copyfile(os.path.join(OUTDIR,name),os.path.join(ROOT,'public/assets/textures',name))
with open(os.path.join(OUTDIR,'manifest.json'),'w') as f:json.dump(dict(release=RELEASE,assets=manifest),f,indent=2)
print('EARTH_C2_R15_FAMILY_COMPLETE',flush=True)
