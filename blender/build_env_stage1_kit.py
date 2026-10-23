"""Ashen Wilds C2: layered burnt thatch, pitch rafters, wattle/daub, rubble foundations.
Only run through tools/blender-run.mjs. --fast makes a preview; one final release.
Blender Z-up, front -Y. One baked atlas + normal map, opaque vertex-tinted material.
COLOR_0 alpha carries ember weight, unpacked by stage1/kit.js (never opacity).
"""
import os, sys, math, random, json
import bpy, bmesh, numpy as np
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from lib import pipeline, meshutil, sdf
ROOT=os.path.dirname(HERE)
FAST='--fast' in sys.argv
OUT=os.path.join(ROOT,'public/assets/models/env_stage1_kit.glb')
META=os.path.join(ROOT,'public/assets/models/env_stage1_kit.json')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
random.seed(913)

def srgb(c):
    a=np.asarray(c,float); return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)

def atlas():
    """Cycles bake four procedural surface studies into a shared padded UV atlas."""
    pipeline.setup_cycles(samples=4 if FAST else 12)
    size=512 if FAST else 1024
    color=bpy.data.images.new('Ashen_surface_bake',width=size,height=size,alpha=False)
    normal=bpy.data.images.new('Ashen_normal_bake',width=size,height=size,alpha=False); normal.colorspace_settings.name='Non-Color'
    planes=[]
    palettes=[((.20,.185,.15),(.62,.55,.41),(65,1.2,1)),((.045,.038,.034),(.22,.17,.12),(28,1.5,1)),((.23,.20,.17),(.64,.57,.45),(8,8,8)),((.18,.20,.21),(.50,.48,.43),(10,10,10))]
    for k,(c0,c1,stretch) in enumerate(palettes):
        bpy.ops.mesh.primitive_plane_add(size=2,location=(k*3,0,0)); ob=bpy.context.object; planes.append(ob)
        for uv in ob.data.uv_layers.active.data: uv.uv=(uv.uv.x*.5+(k%2)*.5,uv.uv.y*.5+(k//2)*.5)
        m=bpy.data.materials.new('bake_source_'+str(k)); m.use_nodes=True; ob.data.materials.append(m)
        n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
        tc=n.new('ShaderNodeTexCoord'); scale=n.new('ShaderNodeVectorMath'); scale.operation='MULTIPLY'; scale.inputs[1].default_value=stretch; l.new(tc.outputs['Generated'],scale.inputs[0])
        noise=n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=3; noise.inputs['Detail'].default_value=3; noise.inputs['Roughness'].default_value=.72; l.new(scale.outputs['Vector'],noise.inputs['Vector'])
        if k==0:
            # Long, wandering fibres with fine raised reed ribs, baked once.
            wave=n.new('ShaderNodeTexWave'); wave.wave_type='BANDS'; wave.bands_direction='X'
            wave.inputs['Scale'].default_value=24; wave.inputs['Distortion'].default_value=6
            wave.inputs['Detail Scale'].default_value=.7; wave.inputs['Detail Roughness'].default_value=.8
            l.new(tc.outputs['Generated'],wave.inputs['Vector'])
            mix=n.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY'; mix.inputs[0].default_value=.72
            l.new(noise.outputs['Fac'],mix.inputs[1]); l.new(wave.outputs['Color'],mix.inputs[2])
            fibre=mix.outputs[0]
        else:fibre=noise.outputs['Fac']
        ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.2; ramp.color_ramp.elements[1].position=.8
        ramp.color_ramp.elements[0].color=(*srgb(c0),1); ramp.color_ramp.elements[1].color=(*srgb(c1),1); l.new(fibre,ramp.inputs[0])
        bs=n.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value=.94; l.new(ramp.outputs[0],bs.inputs['Base Color'])
        bump=n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=.55; bump.inputs['Distance'].default_value=.035 if k<2 else .075; l.new(fibre,bump.inputs['Height']); l.new(bump.outputs[0],bs.inputs['Normal'])
        em=n.new('ShaderNodeEmission'); l.new(ramp.outputs[0],em.inputs[0]); out=n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0],out.inputs['Surface'])
        target=n.new('ShaderNodeTexImage'); target.image=color; n.active=target
        ob['bs']=bs.name; ob['out']=out.name; ob['target']=target.name
    bpy.ops.object.select_all(action='DESELECT')
    for ob in planes: ob.select_set(True)
    bpy.context.view_layer.objects.active=planes[0]; bpy.context.scene.render.bake.use_clear=False; bpy.context.scene.render.bake.margin=8
    bpy.ops.object.bake(type='EMIT')
    for ob in planes:
        m=ob.data.materials[0]; n=m.node_tree.nodes; m.node_tree.links.new(n[ob['bs']].outputs[0],n[ob['out']].inputs['Surface']); n[ob['target']].image=normal
    bpy.ops.object.bake(type='NORMAL')
    for im in (color,normal): im.pack()
    for ob in planes:bpy.data.objects.remove(ob,do_unlink=True)
    mat=bpy.data.materials.new('Ashen_baked_thatch_daub_char_stone'); mat.use_nodes=True
    n=mat.node_tree.nodes; l=mat.node_tree.links; bs=n.get('Principled BSDF'); bs.inputs['Roughness'].default_value=.95
    tx=n.new('ShaderNodeTexImage'); tx.image=color; l.new(tx.outputs['Color'],bs.inputs['Base Color'])
    nt=n.new('ShaderNodeTexImage'); nt.image=normal; nm=n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=.55; l.new(nt.outputs['Color'],nm.inputs['Color']); l.new(nm.outputs[0],bs.inputs['Normal'])
    return mat

MAT=atlas()
class Build:
    def __init__(self,name):self.name=name;self.v=[];self.f=[];self.uv=[];self.c=[];self.s=[]
    def face(self,pts,tile=0,uv=None,col=(1,1,1),ember=0,smooth=False):
        start=len(self.v); self.v.extend(pts); self.f.append(tuple(range(start,start+len(pts))));self.s.append(smooth)
        uv=uv or [(0,0),(1,0),(1,1),(0,1)][:len(pts)]
        for i,p in enumerate(pts):
            u,v=uv[i]; self.uv.append(((tile%2)*.5+.012+max(0,min(.999,u))*.476,(tile//2)*.5+.012+max(0,min(.999,v))*.476))
            cc=col[i] if isinstance(col,list) else col; ee=ember[i] if isinstance(ember,list) else ember
            self.c.append((*cc,ee))
    def box(self,c,h,tile=1,col=(1,1,1)):
        x,y,z=c; a,b,d=h
        v=[(x+i*a,y+j*b,z+k*d) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:self.face([v[i] for i in f],tile,col=col)
    def masonry(self,c,h,tint,rng):
        # Chamfered chipped corners and uneven planes preserve a block silhouette.
        x,y,z=c;a,b,d=h;q=.035
        rings=[]
        for zz,inset in [(-d,q),(-d+q,0),(d-q,0),(d,q)]:
            aa,bb=a-inset,b-inset
            xy=[(-aa+q,-bb),(aa-q,-bb),(aa,-bb+q),(aa,bb-q),(aa-q,bb),(-aa+q,bb),(-aa,bb-q),(-aa,-bb+q)]
            rings.append([(x+u+rng.uniform(-.012,.012),y+v+rng.uniform(-.012,.012),z+zz+rng.uniform(-.012,.012)) for u,v in xy])
        for j in range(3):
            for i in range(8):
                k=(i+1)%8;v=tint*rng.uniform(.86,1.04)
                self.face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],3,col=(v*.91,v*.95,v))
        for ring in [rings[0][::-1],rings[-1]]:
            self.face(ring,3,[(.5+p[0]-x,.5+p[1]-y) for p in ring],col=(tint,tint*.98,tint*.94))
    def beam(self,a,b,r=.09,tile=1,col=(1,1,1),ember=0):
        a,b=Vector(a),Vector(b); axis=(b-a).normalized(); side=axis.cross(Vector((0,0,1)))
        if side.length<.01:side=axis.cross(Vector((0,1,0)))
        side.normalize(); up=axis.cross(side); rings=[]; sides=3 if r<.02 else 6
        ts=[0,1] if r<.03 else [0,.48,1]
        for t in ts:
            rr=r*(1-.18*t); rings.append([a.lerp(b,t)+side*(math.cos(i*math.tau/sides)*rr)+up*(math.sin(i*math.tau/sides)*rr) for i in range(sides)])
        for j in range(len(ts)-1):
            for i in range(sides):
                k=(i+1)%sides;self.face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],tile,[(i/sides,.02),(k/sides,.02),(k/sides,.98),(i/sides,.98)],col,ember)
        self.face(list(reversed(rings[0])),tile,[(i/sides,.1) for i in range(sides)],col,ember)
        self.face(rings[-1],tile,[(i/sides,.8) for i in range(sides)],col,ember)
    def stone(self,verts,faces,c,scale):
        for f in faces:
            pp=[tuple(np.asarray(verts[i])*scale+c) for i in f]
            # Cool ash in recesses, warmer exposed crowns; deterministic per stone.
            tone=.66+.20*math.sin(float(c[0])*9+float(c[1])*13+float(c[2])*17)
            cols=[]
            for i in f:
                crown=max(0,min(1,(verts[i][2]+.05)*1.3))
                cols.append((tone*(.69+.34*crown),tone*(.72+.25*crown),tone*(.75+.14*crown)))
            self.face(pp,3,[(verts[i][0]*.31+.5,verts[i][2]*.41+.5) for i in f],col=cols)
    def finish(self):
        me=bpy.data.meshes.new(self.name);me.from_pydata(self.v,[],self.f);me.update()
        ob=bpy.data.objects.new(self.name,me);bpy.context.collection.objects.link(ob);me.materials.append(MAT)
        uv=me.uv_layers.new(name='UVMap'); ca=me.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
        ca.data.foreach_set('color',np.asarray([self.c[loop.vertex_index] for loop in me.loops],dtype=np.float32).ravel()); me.color_attributes.active_color=ca
        for p in me.polygons:
            p.use_smooth=self.s[p.index]
            for li in p.loop_indices:uv.data[li].uv=self.uv[me.loops[li].vertex_index]
        # Recalculate consistent manifold fragment normals before export.
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
        return ob

# Sculpt stones using overlapping volumes and broad chipped planes, then decimate.
rockdata=[]; objects=[]
for k in range(3):
    S=sdf.Sculpt(materials=('rock',),default_mat='rock')
    shape=sdf.Union(sdf.Ellipsoid((0,0,.2),(1,.79,.73)),sdf.Ellipsoid((.39,-.1,.35),(.62,.65,.52)),k=.13)
    shape=sdf.Inter(shape,sdf.HalfSpace((.78,0,.5),(.8,.15,.5)),sdf.HalfSpace((-.65,0,.55),(-.6,.1,.7)))
    S.add(sdf.Displace(shape,.085,4.4,octaves=3,seed=19+k*13))
    ob=pipeline.sculpt_mesh(S,'rock_sculpt',.10 if FAST else .065,attrs=False,face_mats=False)
    meshutil.decimate(ob,650 if FAST else 950)
    vv=np.asarray([tuple(v.co) for v in ob.data.vertices]); ff=[tuple(p.vertices) for p in ob.data.polygons]
    # Slightly different proportions/chipped crowns per variant, no rotationally symmetric blob.
    vv[:,0]*=1+k*.1;vv[:,1]*=1-k*.09
    B=Build('stone_'+str(k)); B.stone(vv,ff,np.zeros(3),np.ones(3)); out=B.finish()
    bm=bmesh.new();bm.from_mesh(out.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001);bm.to_mesh(out.data);bm.free()
    for p in out.data.polygons:p.use_smooth=True
    objects.append(out)
    meshutil.decimate(ob,100); rv=[tuple(v.co) for v in ob.data.vertices]; rf=[tuple(p.vertices) for p in ob.data.polygons];rockdata.append((rv,rf));bpy.data.objects.remove(ob,do_unlink=True)

specs=[(19,5.2,3.9,2.5,.5,None,False),(3,5.6,4,2.5,.75,1,False),(5,5.4,3.9,2.5,0,None,True),(7,6,4.2,2.8,1,-.6,False),(11,5.2,3.9,2.5,.35,1.2,False),(13,5.8,3.9,2.5,.8,None,False),(17,5.4,3.9,2.5,0,None,True)]
meta={'version':2,'revision':'C2-r10-torn-fine-thatch','fast':FAST,'huts':{}}
for seed,w,d,rise,collapse,hu,gutted in specs:
    rng=random.Random(seed);B=Build('hut_'+str(seed)); wall=2.05;H=wall+rise;hx=w/2;hz=d/2;hu=hu if hu is not None else hx*.4
    # Rubble foundation: two staggered courses, recessed joints, individual sculpted blocks.
    for side in [-1,1]:
        for row in range(2):
            for x in np.arange(-hx+.2,hx,.49):
                if side==-1 and abs(x)<.65:continue
                rv,rf=rockdata[(int((x+hx)*3)+row)%3];B.stone(rv,rf,np.array((x+row*.15+rng.uniform(-.07,.07),side*hz+rng.uniform(-.08,.06),.10+row*.24)),np.array((rng.uniform(.22,.38),rng.uniform(.20,.30),rng.uniform(.17,.29))))
    for x in [-hx,hx]:
        for z in np.arange(-hz,hz,.5):
            rv,rf=rockdata[0];B.stone(rv,rf,np.array((x,z,.17)),np.array((.25,.31,.28)))
    # Frame follows roof pitch. Broken front-right posts on gutted variants.
    for x in [-hx,-w/6,w/6,hx]:
        for y in [-hz,hz]:B.beam((x,y,.15),(x+rng.uniform(-.06,.06),y,wall if not gutted else rng.uniform(.7,wall)),.115)
    for y in [-hz,hz]:B.beam((-hx-.2,y,wall),(hx+.2,y,wall),.115)
    for x in [-hx,hx]:
        B.beam((x,-hz,wall),(x,0,H),.10);B.beam((x,0,H),(x,hz,wall),.10)
        B.beam((x,-hz,.5),(x,-.3,wall),.07)
    B.beam((-hx-.4,0,H),(hx+.4,0,H-.12),.115)
    for x in np.arange(-hx+.25,hx,.63):
        for side in [-1,1]:
            if gutted and rng.random()<.45:continue
            end=(x,side*(hz+.45),wall-.16)
            if side==-1 and abs(x-hu)<1.2 and rng.random()<.3:end=(x+.2,-hz*.55,wall+.2)
            B.beam((x,0,H-.08),end,.075,col=(.6,.65,.7))
    for side in [-1,1]:
        for t in [.32,.68]:B.beam((-hx,side*(hz+.45)*t,H-(rise+.16)*t),(hx,side*(hz+.45)*t,H-(rise+.16)*t),.055)
    # Daub has irregular missing patches, with woven rods underneath.
    for side in [-1,1]:
        for bay in range(3):
            x0=-hx+bay*w/3; x1=x0+w/3
            if side==-1 and bay==1:continue
            if not gutted:
                top=wall-.1 if not (side==-1 and bay==2) else 1.25
                # Crumbled top contour rather than a ruler-straight panel.
                pts=[(x0+.1,side*(hz-.025),.4),(x1-.1,side*(hz-.025),.4),(x1-.1,side*(hz-.025),top-.14),(x1-.48,side*(hz-.025),top+.04),((x0+x1)/2,side*(hz-.025),top-.07),(x0+.1,side*(hz-.025),top)]
                B.face(pts,2,[(0,.02),(.98,.02),(.98,.95),(.75,.98),(.5,.9),(.02,.98)],col=[(.96,.94,.9),(.95,.92,.88),(.32,.30,.29),(.42,.39,.36),(.57,.53,.48),(.72,.67,.59)])
            if side==-1:
                for z in np.arange(.65,wall-.1,.13):
                    if bay==0 and not gutted and z<1.72:continue
                    B.beam((x0+.1,-hz-.03,z),(x1-.1,-hz-.045,z+rng.uniform(-.035,.035)),.021,col=(1.5,1.35,1.1))
                for x in np.arange(x0+.18,x1,.27):B.beam((x,-hz-.055,.5),(x,-hz-.06,wall-.1),.025)
    if not gutted:
        for x in [-hx,hx]:
            B.box((x,0,1.2),(.055,hz-.1,.8),2,col=(.75,.71,.64))
            B.face([(x,-hz,wall),(x,hz,wall),(x,0,H-.15)],2,[(.01,.01),(.99,.01),(.5,.99)],(.55,.52,.47))
        # Crooked door planks, a dark recess visible between them.
        B.box((0,hz-.2,1.1),(hx-.1,.05,1),1,col=(.2,.24,.3))
        for i in range(3):B.beam((-.55+i*.22,-hz-.10,.37),( -.42+i*.22,-hz-.13,1.50+rng.random()*.25),.12,col=(.6,.65,.7))
    if seed in (3,7,13):
        # Smoke-blackened stone chimney, deliberately off-centre in the roof mass.
        B.box((-hx+.42,.45,3.85),(.24,.24,1.95),3,col=(.24,.25,.25))
        # Interlocked, nearly rectangular masonry: no broad disc-like courses.
        for row in range(11):
            z=2.0+row*.34
            for j in range(2):
                offset=(j-.5)*.33
                c=(-hx+.42+(offset if row%2 else 0),.45+(0 if row%2 else offset),z+rng.uniform(-.035,.035))
                half=(.15,.31,.16) if row%2 else (.31,.15,.16)
                # Chipped box corners give block silhouettes, varied ash tint.
                tint=rng.uniform(.48,.82)
                B.masonry(c,tuple(v*rng.uniform(.90,1.08) for v in half),tint,rng)
    rim=[]
    for side in [-1,1]:
        if gutted:continue
        slope=math.hypot(rise+.28,hz+.55);D=Vector((0,side*(hz+.55)/slope,-(rise+.28)/slope));N=Vector((0,side*(rise+.28)/slope,(hz+.55)/slope))
        def hole(u,v):
            if side==1:return 99
            du=(u-hu)/(1+collapse*1.25);dv=(v-.45*slope)/(.65+collapse*.8)
            rag=.10*math.sin(u*9+v*7)+.05*math.sin(u*19-v*11)
            main=math.hypot(du,dv)+rag
            notch=max(abs(u-hu-.2*math.sin(v*3))/.40,(.55*slope-v)/.48+1)+rag
            return min(main,notch)
        def clamp(x):return max(0,min(1,x))
        def paint(u,v):
            h=hole(u,v)
            # Broad black -> scorched brown -> weathered straw. Keep the cut
            # fully carbonised; above the opening, smoke runs uphill in streaks.
            burn=clamp((1.64-h+.11*math.sin(u*23-v*17))/.55)
            soot=0
            if side==-1:
                soot=math.exp(-((u-hu)/(1.0+collapse*.75))**2)*clamp((slope*.5-v)/.7)*(.48+.16*math.sin(u*19+v*.8))
            patch=.5+.5*math.sin(u*2.6+v*.9+seed)*math.sin(v*3.1-u)
            natural=(.70+.22*patch)*(1-soot*.82)
            straw=(natural*.92,natural*.94,natural*.91)
            scorch=(.14,.105,.075); char=(.018,.021,.024)
            q=clamp(burn*1.8); dark=clamp((burn-.35)/.65)
            return tuple((straw[k]*(1-q)+scorch[k]*q)*(1-dark)+char[k]*dark for k in range(3))
        def heat(u,v):
            # Disconnected carbon pockets, not a glowing contour.
            field=math.sin(u*18+v*12+seed)+.55*math.sin(u*37-v*23)
            return clamp((field-.52)*1.7)*clamp((1.14-hole(u,v))/.14)*.75
        # Six tightly overlapping, thin irregular sheaves; frayed tips break each edge.
        for row in range(6):
            cx=-hx-.48-rng.random()*.18
            while cx<hx+.40:
                bw=rng.uniform(.24,.48);cx+=bw*.88
                phase=rng.random()*math.tau
                start=row*slope/6-.14+rng.uniform(-.10,.10)
                length=slope/6+rng.uniform(.19,.34)
                depth=rng.uniform(.045,.085)
                nu,nv=3,4
                def make(u,t):
                    spread=.93+.07*math.sin(t*math.pi*.8)
                    x=cx+(u-.5)*bw*spread+.065*math.sin(t*2+phase)
                    sag=.025*math.sin(u*math.pi)+.04*math.sin(u*9+phase)
                    v=start+t*length+sag*t+.07*math.sin(u*29+phase)*t**5
                    # A full barrel cross section and rolled, drooping eave.
                    crown=math.sin(u*math.pi)**.75
                    roll=math.sin(min(1,t/.84)*math.pi*.72) if t<.84 else .77-(t-.84)*3.7
                    bulge=.10+depth*crown*roll+.012*math.sin(u*13+t*4+phase)
                    p=Vector((x,0,H))+D*v+N*bulge
                    return (x,v,p,u,t)
                def emit(poly):
                    if len(poly)<3:return
                    uv=[(clamp(p[3]*.8+.08+p[4]*math.sin(phase)*.10),p[4]*.94) for p in poly]
                    B.face([p[2] for p in poly],0,uv,[paint(p[0],p[1]) for p in poly],smooth=True)
                def edge(a,b,burnt):
                    # Thick cut surface; scattered heat runs across the char, with
                    # different widths/strengths at its ends and a cold underside.
                    if burnt:
                        ha,hb=heat(a[0],a[1])*.55,heat(b[0],b[1])*.55
                        wa=.018+.045*(.5+.5*math.sin(a[0]*31+a[1]*21))
                        wb=.018+.045*(.5+.5*math.sin(b[0]*31+b[1]*21))
                        B.face([a[2],b[2],b[2]-N*wb,a[2]-N*wa],1,[(.1,.1),(.9,.1),(.9,.5),(.1,.5)],(.32,.30,.28),[ha,hb,hb*.1,ha*.1],smooth=True)
                        B.face([a[2]-N*wa,b[2]-N*wb,b[2]-N*.24,a[2]-N*.24],1,col=(.24,.26,.29),smooth=True)
                        rim.append(tuple((a[2]+b[2])*.5))
                    else:
                        B.face([a[2],b[2],b[2]-N*.15,a[2]-N*.15],0,[(a[3],.75),(b[3],.75),(b[3],.98),(a[3],.98)],[paint(a[0],a[1]),paint(b[0],b[1]),tuple(c*.45 for c in paint(b[0],b[1])),tuple(c*.45 for c in paint(a[0],a[1]))],smooth=True)
                def cross(a,b):
                    lo,hi=a,b
                    for _ in range(10):
                        mid=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])*.5,(lo[3]+hi[3])/2,(lo[4]+hi[4])/2)
                        if (hole(mid[0],mid[1])>=1)==(hole(lo[0],lo[1])>=1):lo=mid
                        else:hi=mid
                    return mid
                grid=[[make(i/nu,j/nv) for i in range(nu+1)] for j in range(nv+1)]
                for j in range(nv):
                    for i in range(nu):
                        for tri in [[grid[j][i],grid[j][i+1],grid[j+1][i+1]],[grid[j][i],grid[j+1][i+1],grid[j+1][i]]]:
                            poly=[];cut=[]
                            for a,b in zip(tri,tri[1:]+tri[:1]):
                                A=hole(a[0],a[1])>=1;BB=hole(b[0],b[1])>=1
                                if A:poly.append(a)
                                if A!=BB:c=cross(a,b);poly.append(c);cut.append(c)
                            emit(poly)
                            if len(cut)==2:edge(*cut,True)
                for j in range(nv):
                    for i in [0,nu]:
                        a,b=grid[j][i],grid[j+1][i]
                        if min(hole(a[0],a[1]),hole(b[0],b[1]))>=1:edge(a,b,False)
                for i in range(nu):
                    a,b=grid[nv][i],grid[nv][i+1]
                    if min(hole(a[0],a[1]),hole(b[0],b[1]))>=1:
                        edge(a,b,False)
                # Tapered reed tufts begin ON the bulging surface and fan out
                # with several lengths, avoiding the previous comb-tooth skirt.
                for reed in range(12):
                    u=rng.uniform(.04,.96);t=rng.uniform(.62,.94)
                    a=make(u,t);b=make(clamp(u+rng.uniform(-.07,.07)),min(1.24,t+rng.uniform(.20,.43)))
                    if hole(a[0],a[1])<1.02:continue
                    p=a[2]+N*.012;q=b[2]+N*.008+D*rng.uniform(.015,.09)
                    mid=p.lerp(q,.65)+N*.018
                    reedwidth=rng.uniform(.005,.013);across=Vector((reedwidth,0,0))
                    col=tuple(c*rng.uniform(.8,1.15) for c in paint(a[0],a[1]))
                    B.face([p-across,p+across,mid+across*.45,mid-across*.45],0,[(u,.05),(u+.02,.05),(u+.015,.7),(u,.7)],col,smooth=True)
                    B.face([mid-across*.45,mid+across*.45,q],0,[(u,.7),(u+.015,.7),(u+.008,.98)],col,smooth=True)
    # Broken timbers spill outward, do not obstruct the combat lane.
    for i in range(5):
        x=rng.uniform(-hx,hx);B.beam((x,-hz-.5,.14),(x+rng.uniform(-1,1),-hz-rng.uniform(.7,1.6),rng.uniform(.06,.35)),.06)
    if gutted:rim=[(0,-hz*.35,H*.55),(-hx*.4,-hz*.6,1.2),(hx*.5,-hz,.45)]
    objects.append(B.finish())
    # Deterministic spread along the actual burnt edges, in glTF Y-up coordinates.
    pts=sorted(rim,key=lambda p:math.atan2(p[2]-H*.65,p[0]-hu))
    count=3 if gutted else 6
    anchors=[pts[int((i+.5)*len(pts)/count)%len(pts)] for i in range(count)] if pts else []
    meta['huts'][str(seed)]={'flames':[[p[0],p[2],-p[1]] for p in anchors]}

bpy.ops.object.select_all(action='DESELECT')
for ob in objects:ob.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
bpy.ops.export_scene.gltf(filepath=OUT+'.tmp.glb',export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_materials='EXPORT',export_image_format='AUTO',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_extras=False)
meta['triangles']={o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in objects}
with open(META+'.tmp','w') as f:json.dump(meta,f,indent=2)
os.replace(OUT+'.tmp.glb',OUT)
os.replace(META+'.tmp',META)
print('STAGE1_KIT',json.dumps(meta),flush=True)
