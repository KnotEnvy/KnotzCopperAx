#!/usr/bin/env python3
"""Stage 1 B high-detail kit. Run only through tools/blender-run.mjs.
--preview [all|stones|props|palisade] / --fast / --release. All outputs stay in staging.
"""
import bpy, bmesh, math, random, json, os, sys, argparse, time
from mathutils import Vector, Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from stage1_hd_kit_geometry import Mesh, beam, plank, ring, wheel, nail, island_stats
from stage1_hd_kit_materials import atlas, contact_ao

CONFIG={
 'seed':340102,'out':'progress/tmp/hd-s1-kit','panels':'progress/shots/hd-stage1/B2',
 'atlas_release':4096,'atlas_fast':1024,'normal_relief':.017,'ao_samples':12,
 'used_regions':{'stones':list(range(8)),'props':[0,1,2,3,4,5,6,7],'palisade':[0,1,2,3,4,7]},
 'caps':{'stones':25200,'props':150000,'palisade':65000,'stone':3000,'chip':300,'stake':1500,'watchtower':40000},
 'stone_scales':[(1,.78,.68),(.94,.67,.86),(1,.81,.48),(.89,.75,.91),(1,.69,.57),(.97,.85,.65),(.94,.79,.72),(1,.81,.62)],
 'stake_heights':[3.5,3.85,2.72,3.25,2.12,3.62],
 'tower':{'halfwidth':1.4,'platform':5.2,'posts':7.4,'roof':8.8},
 'rework':{'stone_linear_ceiling':.145,'studio_exposure':1.0,'studio_samples':16,'sheet_size':640},
 'dusk':{'key':(1,.672,.456),'sun_energy':2.3,'fill':(.068,.098,.631),'fill_energy':.42,'world':(.06,.055,.12)},
}

def log(s):print('[s1HD-kit] '+s,flush=True)

def rock(name,i,chip=False):
    rng=random.Random(CONFIG['seed']+i*47+(1000 if chip else 0)); bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=1 if chip else 3,radius=1)
    scale=(1,.65,.4) if chip else CONFIG['stone_scales'][i]
    for v in bm.verts:
        p=v.co.copy()
        noise=1+.10*math.sin(p.x*4+i)*math.cos(p.y*3+i*.5)+.06*math.sin(p.z*7+p.x*3+i)
        v.co=(p.x*scale[0]*noise,p.y*scale[1]*noise,p.z*scale[2]*noise)
    # Large fracture surfaces at different axes; preserve curved weathered backs on 6/7.
    planes=[((0,0,-scale[2]*.53),(0,0,-1))]
    if chip or i<6:
        planes += [((scale[0]*.73,0,0),(1,.17+.05*i,.28)),((0,-scale[1]*.7,.15),(-.15,-1,.4))]
        if i%2==0:planes += [((-.5*scale[0],0,.2),(-.7,.12,.8))]
    for p,n in planes:
        geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
        result=bmesh.ops.bisect_plane(bm,geom=geom,dist=.00001,plane_co=p,plane_no=n,clear_outer=True,clear_inner=False)
        edges=[e for e in result['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
        if edges:bmesh.ops.holes_fill(bm,edges=edges,sides=0)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    # Subtle edge chips, not a padded bevel around every triangle.
    if not chip:
        edges=[e for e in bm.edges if e.is_manifold and e.calc_face_angle()>.64]
        if edges:bmesh.ops.bevel(bm,geom=edges,offset=.012,segments=2,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bmesh.ops.dissolve_degenerate(bm,dist=.0001,edges=list(bm.edges))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces)); bm.verts.ensure_lookup_table()
    verts=[v.co.copy() for v in bm.verts]; lo=[min(v[k] for v in verts) for k in range(3)]; hi=[max(v[k] for v in verts) for k in range(3)]
    factor=1/(hi[0]-lo[0]); cx=(hi[0]+lo[0])/2; cy=(hi[1]+lo[1])/2
    m=Mesh(name); vv=[((v.x-cx)*factor,(v.y-cy)*factor,(v.z-lo[2])*factor) for v in verts]
    m.add(vv,[tuple(v.index for v in f.verts) for f in bm.faces],region=i%8,tone=(.88,.90,.87),label='retained fractured mineral')
    bm.free(); return m

def barrel(name,variant,rng):
    m=Mesh(name); H=.94 if variant!=1 else 1.06; N=16; broken=variant==2
    for i in range(N):
        if broken and i in (1,2,3):continue
        top=H-(.18 if i%7==0 else 0)-(rng.uniform(.06,.16) if broken else 0)
        spread=.16 if broken and i in (0,4,6) else 0
        verts=[]; steps=7
        for inner in (False,True):
            for j in range(steps):
                t=j/(steps-1); z=t*top; R=.305+.060*math.sin(z/H*math.pi)-(.038 if inner else 0)+spread*t*t
                for s in (0,1):
                    a=(i+(s*.988+.006))*math.tau/N+.073
                    verts.append((math.cos(a)*R,math.sin(a)*R,z))
        faces=[]; uv=[]; row=steps*2
        for j in range(steps-1):
            faces.extend([(2*j,2*j+1,2*j+3,2*j+2),(row+2*j+1,row+2*j,row+2*j+2,row+2*j+3),
                          (2*j,row+2*j,row+2*j+2,2*j+2),(2*j+1,2*j+3,row+2*j+3,row+2*j+1)])
            uv.extend([[ (.1,.04+j/(steps-1)*.9),(.9,.04+j/(steps-1)*.9),(.9,.04+(j+1)/(steps-1)*.9),(.1,.04+(j+1)/(steps-1)*.9)]]*4)
        faces += [(0,row,row+1,1),(row-2,row-1,2*row-1,2*row-2)]; uv += [None,None]
        tone=.80+rng.random()*.16; m.add(verts,faces,region=i%2,tone=(tone,tone,tone),uvs=uv,label='individual barrel stave')
    for z in (.12,.43,.78 if not broken else .70):
        R=.305+.060*math.sin(z/H*math.pi)+.007
        ring(m,(0,0,z),R,.049,.025,segments=32,region=4,label='flat wrought hoop')
        for a in (0,math.pi): nail(m,(math.cos(a)*(R+.012),math.sin(a)*(R+.012),z),axis=(math.cos(a),math.sin(a),0),r=.011)
    for j in range(5):
        x=(j-2)*.112; L=2*math.sqrt(max(.01,.272**2-x*x))
        plank(m,(x,-L/2,.035),(x,L/2,.035),width=.116,thick=.055,rng=rng,broken=.006,label='recessed barrel base')
        if not broken and (variant==0 or j!=2):
            z=H-.09+(j%2)*.005
            plank(m,(x,-L/2,z),(x,L/2,z),width=.112,thick=.032,rng=rng,broken=.015,label='split recessed lid')
    if broken:
        # Side lies on the ground. Sprung staves are attached at their lower ends.
        m.transform(Matrix.Rotation(math.radians(88),4,'Y')); m.transform(Matrix.Rotation(.22,4,'Z')); m.ground()
    else:m.ground()
    return m

def crate(name,variant,rng):
    m=Mesh(name); w=.84+(variant==1)*.16; d=.76; H=.78-(variant==2)*.15
    for x in (-w/2,w/2):
        for y in (-d/2,d/2):beam(m,(x,y,.015),(x,y,H+.035),r=1,r2=1,rect=(.08,.075),seg=2,region=1,rng=rng,label='crate corner batten')
    for row in range(4):
        z=.11+row*(H-.12)/4
        for y in (-d/2,d/2):
            end=w/2-(.16 if variant==2 and row==3 and y<0 else 0)
            plank(m,(-w/2,y,z),(end,y,z),width=(H-.12)/4*.95,thick=.046,rng=rng,broken=.024,label='horizontal crate plank',vertical=True)
        for x in (-w/2,w/2):plank(m,(x,-d/2,z),(x,d/2,z),width=(H-.12)/4*.95,thick=.046,rng=rng,broken=.018,label='side crate plank',vertical=True)
    for j in range(4):
        x=-w*.375+j*w/4
        plank(m,(x,-d/2,.035),(x,d/2,.035),width=w/4*.96,thick=.065,rng=rng,label='crate floor')
        if variant!=2 or j==0:
            # Uneven broken lid plus a visible slot to the dark interior.
            length=d-(.22 if j==2 else .05); z=H-.055+(j==2)*.008
            plank(m,(x,-d/2,z),(x,-d/2+length,z),width=w/4*.94,thick=.045,rng=rng,broken=.07 if j==2 else .02,label='split lid')
    for y in (-d/2-.04,d/2+.04):
        plank(m,(-w*.39,y,.10),(w*.33,y,H-.05),width=.095,thick=.055,rng=rng,broken=.027,label='proud diagonal crate brace',vertical=True)
        for x,z in [(-w*.34,.12),(w*.27,H-.08)]:nail(m,(x,y-.03,z),r=.013)
    for y in (-d/2+.025,d/2-.025):
        plank(m,(-w/2,y,H-.065),(w/2,y,H-.065),width=.09,thick=.08,rng=rng,region=1,label='inner lid support cleat')
    m.ground(); return m

def cart(rng):
    m=Mesh('cart')
    # Front is Blender -Y / glTF +Z. Bed tilts towards its broken shaft end.
    def z(y):return .76+.11*y
    for x in (-.62,.62):beam(m,(x,-1.36,z(-1.36)-.1),(x,1.36,z(1.36)-.1),r=1,r2=1,rect=(.15,.15),seg=4,region=1,rng=rng,label='cart bed sill')
    for j in range(7):
        x=(j-3)*.223; end=1.34-(.3 if j==5 else 0)
        plank(m,(x,-1.33,z(-1.33)),(x,end,z(end)),width=.214,thick=.075,rng=rng,broken=.09 if j in (1,5) else .035,label='cart bed split plank')
    beam(m,(-1.02,.48,.64),(1.02,.48,.64),r=.105,r2=.095,sides=6,seg=3,region=1,rng=rng,label='exposed axle')
    for x in (-.81,.81):
        for y in (-1.25,.1,1.25):beam(m,(x,y,z(y)-.08),(x,y,z(y)+(.46 if y!=.1 else .30)),r=1,r2=1,rect=(.095,.09),seg=2,region=1,rng=rng,broken=.065,label='side stake')
        for level in (.18,.40):
            if x>0 and level==.40:continue
            if x<0 and level==.40:
                for a,b in [(-1.3,-.32),(.75,1.32)]:plank(m,(x,a,z(a)+level),(x,b,z(b)+level),width=.17,thick=.045,rng=rng,broken=.14,label='near-side snapped board with broad gap',vertical=True)
                continue
            plank(m,(x,-1.3,z(-1.3)+level),(x,1.32,z(1.32)+level),width=.17,thick=.045,rng=rng,broken=.09,label='uneven sideboard',vertical=True)
    for level in (.12,.32):plank(m,(-.8,1.31,z(1.31)+level),(.8,1.31,z(1.31)+level),width=.16,thick=.055,rng=rng,broken=.04,label='tailgate plank',vertical=True)
    for x in (-.56,.56):
        beam(m,(x,-1.2,.63),(x*1.2,-3.25,.075),r=1,r2=1,rect=(.11,.12),seg=5,region=1,rng=rng,broken=.06,char=.3,label='grounded cart shaft')
    wheel(m,(-1.02,.48,.66),rotation=Matrix.Rotation(math.pi/2,3,'Y'),rng=rng)
    # Off wheel is visibly detached on the camera-facing left, grounded independently.
    off_start=len(m.v);floor=min(v[2] for v in m.v)
    wheel(m,(-1.67,-.61,.19),rotation=Matrix.Rotation(.20,3,'X'),rng=rng,broken=True)
    off_min=min(v[2] for v in m.v[off_start:]);m.v[off_start:]=[(x,y,z+floor-off_min) for x,y,z in m.v[off_start:]]
    for x in (-.82,.82):
        for y in (-1.22,1.2):nail(m,(x,y-.035,z(y)+.20),r=.019)
    loose=Mesh('grounded cart board');plank(loose,(.77,-.5,.15),(1.1,.5,.055),width=.16,thick=.065,rng=rng,broken=.07,label='dropped side plank');loose.ground();loose.transform(Matrix.Translation((0,0,floor)));rework.append(m,loose)
    m.ground();return m

def fence(name,variant,rng):
    m=Mesh(name); L=[2.5,2.15,1.6][variant]
    for i,x in enumerate((-L/2,L/2)):
        h=(1.22 if i==0 else 1.08) if variant!=2 else (.76 if i==0 else .48)
        beam(m,(x,0,.03),(x+(.04 if i==0 else -.07),.025,h),r=.08,r2=.064,sides=6,seg=4,region=1,rng=rng,char=.8 if variant==2 else .15,broken=.09,label='fence split post')
    for j,h in enumerate((.43,.91) if variant<2 else (.33,)):
        end=L/2 if variant!=1 or j==0 else L*.12
        plank(m,(-L/2,-.055,h),(end,-.065,h-.07),width=.11,thick=.075,rng=rng,broken=.09,char=.8 if variant==2 else .25,label='split fence rail',vertical=True)
        for x in (-L/2,end):nail(m,(x,-.09,h-.03),r=.012)
    m.ground();return m

def sack(name,i,rng):
    m=Mesh(name); verts=[]; faces=[]; uv=[]; N=28; rings=15
    for j in range(rings):
        t=j/(rings-1); rad=(.25+.15*math.sin(t*math.pi))*((1-t)**.45) + .025
        if t>.8:rad=.065+(t-.8)*.10
        for k in range(N):
            a=math.tau*k/N; fold=1+.035*math.sin(a*8+t*11)+.045*math.sin(a*5-t*7)
            verts.append((rad*math.cos(a)*fold*(1+i*.22)+.04*t,rad*math.sin(a)*fold*(.8-i*.08),t*(.72-i*.10)))
    for j in range(rings-1):
        for k in range(N):
            faces.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k))
            uv.append([(.03+k/N*.94,.03+j/(rings-1)*.94),(.03+(k+1)/N*.94,.03+j/(rings-1)*.94),(.03+(k+1)/N*.94,.03+(j+1)/(rings-1)*.94),(.03+k/N*.94,.03+(j+1)/(rings-1)*.94)])
    faces.extend([tuple(reversed(range(N))),tuple((rings-1)*N+k for k in range(N))]);uv.extend([None,None]);m.add(verts,faces,region=5,tone=(.85,.84,.82),uvs=uv,label='folded coarse sack')
    for j in range(2):ring(m,(.035,0,(.72-i*.1)*.82+j*.017),.079,.012,.009,segments=20,region=1,label='sack neck binding')
    m.ground();return m

def tools(name,spade,rng):
    m=Mesh(name); beam(m,(0,0,.12),(.20,.02,1.57),r=.023,r2=.018,sides=6,seg=4,region=0,rng=rng,label='tool wood handle')
    if not spade:
        beam(m,(-.36,-.01,.16),(.36,-.01,.16),r=1,r2=1,rect=(.06,.065),seg=2,region=1,rng=rng,label='rake head')
        for j in range(9):beam(m,(-.32+j*.08,-.01,.17),(-.32+j*.08,-.07,.015),r=.012,r2=.009,sides=4,seg=2,region=4,rng=rng,label='rake tine')
    else:
        vv=[(-.13,-.025,.02),(.13,-.025,.02),(.14,-.025,.25),(-.14,-.025,.25),(-.10,.018,0),(.10,.018,0),(.14,.018,.25),(-.14,.018,.25)]
        m.add(vv,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)],region=4,label='thick iron spade blade')
        beam(m,(0,0,.19),(.025,0,.37),r=.035,r2=.029,sides=6,seg=2,region=4,rng=rng,label='spade socket')
    m.ground();return m

def shards(rng):
    m=Mesh('pot_shards')
    for k in range(6):
        vv=[]; ff=[]; rows=4; cols=8; angle=.85+k*.10
        for inner in (0,1):
            for j in range(rows):
                z=j/(rows-1)*.23; rad=.24+.04*math.sin(j/3*math.pi)-inner*.022
                for i in range(cols):
                    a=i/(cols-1)*angle; vv.append(Vector((math.cos(a)*rad,math.sin(a)*rad,z)))
        offset=rows*cols
        for j in range(rows-1):
            for i in range(cols-1):
                a=j*cols+i;ff.extend([(a,a+1,a+cols+1,a+cols),(offset+a+cols,offset+a+cols+1,offset+a+1,offset+a)])
        for j in range(rows-1):
            a=j*cols;b=(j+1)*cols;ff.extend([(a,b,offset+b,offset+a),(a+cols-1,offset+a+cols-1,offset+b+cols-1,b+cols-1)])
        for i in range(cols-1):
            ff.extend([(i,offset+i,offset+i+1,i+1),((rows-1)*cols+i,(rows-1)*cols+i+1,offset+(rows-1)*cols+i+1,offset+(rows-1)*cols+i)])
        rot=Matrix.Rotation(.6+k*.45,3,'Y')@Matrix.Rotation(k*1.7,3,'Z'); vv=[rot@v for v in vv]; gz=min(v.z for v in vv)
        vv=[(v.x-.25+(k%3)*.29,v.y-.25+(k//3)*.36,v.z-gz) for v in vv]
        m.add(vv,ff,region=6,tone=(.83,.84,.83),label='grounded thick ceramic shard')
    return m

def stake(name,i,rng):
    m=Mesh(name); h=CONFIG['stake_heights'][i]
    beam(m,(0,0,0),(.035*math.sin(i),.025*math.cos(i),h),r=.16,r2=.123,sides=7,seg=6,region=1,rng=rng,char=.95 if i in (3,4) else .38,point=.88 if i in (0,1,5) else .2,broken=.15 if i in (2,3,4) else .06,label='split pointed bark stake')
    if i%2==0:
        for z in (.95,1.02):ring(m,(0,0,z),.158,.025,.014,segments=18,region=1,label='stake lashing')
    else:
        for z in (.95,2.2):nail(m,(0,-.14,min(h*.7,z)),r=.018)
    m.ground();return m

def tower(rng):
    m=Mesh('watchtower'); c=CONFIG['tower']; hw=c['halfwidth']; P=c['platform']; H=c['posts']
    corners=[(-hw,-hw),(hw,-hw),(-hw,hw),(hw,hw)]
    for i,(x,y) in enumerate(corners):
        top=P+.6 if i==3 else H
        beam(m,(x,y,.02),(x*.85,y*.85,top),r=1,r2=1,rect=(.29,.29),seg=8,region=1,rng=rng,char=.97 if i==3 else .45,broken=.16 if i==3 else .055,label='tower squared post')
    for a,b in ((0,1),(2,3),(0,2),(1,3)):
        ax,ay=corners[a]; bx,by=corners[b]
        beam(m,(ax,ay,.6),(bx*.9,by*.9,P-.12),r=1,r2=1,rect=(.13,.14),seg=6,region=1,rng=rng,char=.5,label='load-bearing diagonal brace')
        if a in (0,2):beam(m,(bx,by,.8),(ax*.9,ay*.9,P-.15),r=1,r2=1,rect=(.105,.11),seg=6,region=1,rng=rng,char=.3,label='cross brace')
    for y in (-1.3,0,1.3):beam(m,(-1.48,y,P-.14),(1.48,y,P-.14),r=1,r2=1,rect=(.19,.18),seg=4,region=1,rng=rng,char=.5,label='platform bearer')
    for i in range(10):
        if i in (6,7):continue
        x=-1.39+i*.309; end=1.48 if i<8 else .55
        plank(m,(x,-1.49,P),(x,end,P-(.25 if i==9 else 0)),width=.292,thick=.095,rng=rng,char=.95 if i>4 else .4,broken=.09,label='missing and charred platform planks')
    for y,end in ((-1.24,1.21),(1.24,.48)):
        beam(m,(-1.21,y,P+1.0),(end,y,P+1.02),r=1,r2=1,rect=(.095,.09),seg=4,region=1,rng=rng,char=.7,broken=.13,label='broken railing')
        for x in (-.65,.25):beam(m,(x,y,P-.02),(x,y,P+1.02),r=1,r2=1,rect=(.065,.065),seg=3,region=1,rng=rng,char=.6,label='railing upright')
    apex=(0,0,c['roof'])
    for start in [(-1.19,1.19,H),(1.19,1.19,H),(-1.19,-1.19,H)]:
        end=apex if start[1]>0 else (.4,-.3,H+.7)
        beam(m,start,end,r=1,r2=1,rect=(.13,.12),seg=4,region=1,rng=rng,char=.7,broken=.08,label='half-collapsed roof frame')
    # Ladder stays within the donor platform's 3.08 m footprint.
    for x in (-.31,.31):beam(m,(x,-1.53,.02),(x,-1.21,P+.08),r=1,r2=1,rect=(.07,.075),seg=6,region=0,rng=rng,char=.35,label='ladder stile')
    for j in range(15):
        z=.23+j*.325; y=-1.53+.32*z/P
        beam(m,(-.32,y,z),(.32,y,z),r=1,r2=1,rect=(.048,.055),seg=2,region=0,rng=rng,label='ladder rung')
    for i,(x,y) in enumerate(corners):
        for z in (.65,P-.25):
            top=P+.6 if i==3 else H
            px=x*(1-.15*z/top);py=y*(1-.15*z/top)
            nail(m,(px,py-.14,z),r=.028)
            ring(m,(px,py,z),.18,.035,.040,segments=12,region=4,label='post iron binding')
    return m

def build_kind(kind):
    rng=random.Random(CONFIG['seed']+len(kind)*29)
    if kind=='stones':return [rock(f'stone_hd_{i}',i) for i in range(8)]+[rock(f'chip_hd_{i}',i,True) for i in range(4)]
    if kind=='props':
        result=[cart(rng)]+[barrel(n,i,rng) for i,n in enumerate(['barrel_a','barrel_b','barrel_broken'])]+[crate(f'crate_{chr(97+i)}',i,rng) for i in range(3)]+[fence(f'fence_rail_{chr(97+i)}',i,rng) for i in range(3)]
        m=Mesh('planks_pile')
        for i in range(9):
            a=rng.uniform(-.65,.3); y=rng.uniform(-.38,.38); ang=rng.uniform(-.5,.8); L=rng.uniform(.65,1.4)
            plank(m,(a,y,.055+(i%3)*.05),(a+math.cos(ang)*L,y+math.sin(ang)*L,.055+(i%3)*.05),width=rng.uniform(.12,.23),thick=.07,rng=rng,broken=.09,char=.5,label='thick overlapping plank debris')
        m.ground(); result+=[m,sack('sack_a',0,rng),sack('sack_b',1,rng),tools('tool_rake',False,rng),tools('tool_spade',True,rng),shards(rng)]
        for i in range(2):
            result.append(rework.fallen('beam_fallen_'+chr(97+i),i,rng))
        return result
    result=[stake(f'stake_{i}',i,rng) for i in range(6)]
    for i in range(2):
        result.append(rework.rail('rail_'+chr(97+i),i,rng))
    m=Mesh('breach_debris');beam(m,(0,0,0),(.08,0,.66),r=.22,r2=.18,sides=7,seg=4,region=1,rng=rng,char=.95,broken=.21,label='burnt breach stump')
    for i in range(3):beam(m,(-1.3+i*.45,-.15+i*.12,.14),(1.3-i*.35,-.12+i*.07,.18),r=.14,r2=.11,sides=6,seg=5,region=1,rng=rng,char=.95,broken=.18,label='fallen breach stake')
    m.ground(); result.extend([m,tower(rng)]);return result

def triangles(ob):return sum(len(p.vertices)-2 for p in ob.data.polygons)

def render_piece(ob,out,angle):
    sc=bpy.context.scene
    for o in bpy.data.objects:
        if o.type=='MESH':o.hide_render=o!=ob
    corners=[Vector(v) for v in ob.bound_box]; lo=Vector(tuple(min(v[k] for v in corners) for k in range(3)));hi=Vector(tuple(max(v[k] for v in corners) for k in range(3)))
    centre=(lo+hi)/2; size=max(hi-lo);cam=sc.camera
    direction=Vector((math.sin(angle)*math.cos(.25),-math.cos(angle)*math.cos(.25),math.sin(.25)))
    cam.location=centre+direction*size*3;cam.rotation_euler=(centre-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO'
    inverse=cam.rotation_euler.to_matrix().transposed();projected=[inverse@(v-centre) for v in corners]
    cam.data.ortho_scale=max(max(v.x for v in projected)-min(v.x for v in projected),max(v.y for v in projected)-min(v.y for v in projected))*1.15
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)

def setup_dusk():
    sc=bpy.context.scene; sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=12;sc.cycles.use_denoising=True
    sc.render.resolution_x=640;sc.render.resolution_y=640;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False
    sc.world=bpy.data.worlds.new('Stage1 dusk');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(*CONFIG['dusk']['world'],1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
    for name,color,power,d in [('key',CONFIG['dusk']['key'],2.3,(.64,-.3,.66)),('fill',CONFIG['dusk']['fill'],.42,(-.7,-.65,.3)),('rim',(1,.144,.023),.7,(.35,1,.06))]:
        data=bpy.data.lights.new(name,'SUN');data.energy=power;data.color=color;data.angle=.12;o=bpy.data.objects.new(name,data);sc.collection.objects.link(o);o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.objects.new('kit contact camera',bpy.data.cameras.new('kit contact camera'));sc.collection.objects.link(cam);sc.camera=cam;sc.view_settings.view_transform='AgX'

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--preview',nargs='?',const='all');ap.add_argument('--fast',action='store_true');ap.add_argument('--release',action='store_true');ap.add_argument('--out',default=CONFIG['out']);ap.add_argument('--sheets',action='store_true')
    args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    mode='release' if args.release else 'fast' if args.fast else 'preview';out=os.path.abspath(os.path.join(args.out,mode));os.makedirs(out,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False); report={'mode':mode,'config':CONFIG,'files':{},'nodes':{},'textures':[],'island_assert':'zero discarded vertices, faces and islands; all component sizes retained'}
    kinds=[args.preview] if args.preview in ('stones','props','palisade') else ['stones','props','palisade']
    setup_dusk(); allobs=[]
    for kind in kinds:
        t=time.time();log('building '+kind); mat,textures=atlas(CONFIG,kind,CONFIG['atlas_release'] if args.release else CONFIG['atlas_fast'],out);report['textures']+=textures
        obs=[]
        for mesh in build_kind(kind):
            ob=mesh.object(mat,CONFIG);ao=contact_ao(ob,CONFIG['ao_samples'] if args.release else 6);count=triangles(ob)
            cap=CONFIG['caps']['stone'] if ob.name.startswith('stone_') else CONFIG['caps']['chip'] if ob.name.startswith('chip_') else CONFIG['caps']['stake'] if ob.name.startswith('stake_') else CONFIG['caps']['watchtower'] if ob.name=='watchtower' else CONFIG['caps'][kind]
            assert count<=cap,(ob.name,count,cap)
            bounds=[list(v) for v in ob.bound_box]; dims=[max(v[k] for v in bounds)-min(v[k] for v in bounds) for k in range(3)]
            report['nodes'][ob.name]={'file':kind,'tris':count,'size_gltf_xyz':[round(dims[0],4),round(dims[2],4),round(dims[1],4)],'bbox_blender':bounds,'islands':island_stats(ob),'contact_ao':ao,'designed_parts':len(mesh.parts)}
            obs.append(ob); log(f'{ob.name}: {count} triangles, {len(mesh.parts)} designed parts retained')
        total=sum(triangles(o) for o in obs);assert total<=CONFIG['caps'][kind]
        anchors=[]
        if kind=='palisade':
            parent=next(o for o in obs if o.name=='watchtower')
            for i,p in enumerate([(-.9,-.6,5.25),(-.55,.35,5.25),(.1,.7,5.25),(.3,-.5,5.25),(1.08,-.8,5.25),(1.25,-.3,5.02)]):
                empty=bpy.data.objects.new(f'fx_flame_{i}',None);bpy.context.collection.objects.link(empty);empty.parent=parent;empty.location=p;empty['height']=1.2+(i%3)*.3;empty['authoredFuel']='charred platform timber';anchors.append(empty)
            report['flame_anchors_gltf']=[{'name':o.name,'position':[o.location.x,o.location.z,-o.location.y],'height':o['height']} for o in anchors]
            dims=report['nodes']['watchtower']['size_gltf_xyz'];assert 2.8*.9<=dims[0]<=3.08*1.1 and 8.8*.9<=dims[1]<=8.8*1.1 and 2.8*.9<=dims[2]<=3.08*1.1, dims
        bpy.ops.object.select_all(action='DESELECT')
        for ob in obs+anchors:ob.select_set(True);ob.hide_render=False
        file=os.path.join(out,f'env_stage1_hdx_{kind}.hd.glb')
        bpy.ops.export_scene.gltf(filepath=file,export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_animations=False,export_image_format='AUTO',export_materials='EXPORT',export_vertex_color='NAME',export_vertex_color_name='COLOR_0',export_all_vertex_colors=False)
        report['files'][kind]={'path':file,'tris':total,'bytes':os.path.getsize(file),'nodes':[o.name for o in obs]}
        with open(os.path.join(out,'build-report.json'),'w') as f:json.dump(report,f,indent=2)
        if args.sheets or args.preview:
            panel=os.path.abspath(os.path.join(CONFIG['panels'],mode,'pieces'));os.makedirs(panel,exist_ok=True)
            for ob in obs:
                for tag,angle in [('front',0),('three-quarter',.60)]:render_piece(ob,os.path.join(panel,ob.name+'-'+tag+'.png'),angle)
        allobs+=obs;log(f'{kind} stage done in {time.time()-t:.1f}s, {total} tris')
    for ob in allobs:ob.hide_render=False
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'kit.blend'))
    with open(os.path.join(out,'build-report.json'),'w') as f:json.dump(report,f,indent=2)
    log('ALL COMPLETE '+out)

# Pass 2 uses the same entrypoint, frames and export contract with richer construction.
import stage1_hd_kit_rework as rework
rework.CFG=CONFIG
beam=rework.timber;plank=rework.board;wheel=rework.wheel;rock=rework.rock;stake=rework.stake;sack=rework.sack
_crate=crate
def crate(name,variant,rng):return rework.crate_b(rng) if variant==1 else _crate(name,variant,rng)
_cart=cart
def cart(rng):
    m=_cart(rng)
    # A snapped upper sideboard leaves a large irregular gap rather than an omitted rail.
    plank(m,(.81,-1.28,.76+.11*(-1.28)+.40),(.81,-.38,.76+.11*(-.38)+.40),width=.17,thick=.045,rng=rng,broken=.13,vertical=True,label='cart snapped upper sideboard front')
    plank(m,(.81,.72,.76+.11*.72+.40),(.81,1.30,.76+.11*1.30+.40),width=.17,thick=.045,rng=rng,broken=.10,vertical=True,label='cart snapped upper sideboard rear')
    m.ground();return m
_tower=tower
def tower(rng):
    m=_tower(rng);P=CONFIG['tower']['platform'];H=CONFIG['tower']['posts']
    for i,(x,y) in enumerate([(-1.4,-1.4),(1.4,-1.4),(-1.4,1.4),(1.4,1.4)]):
        top=P+.6 if i==3 else H
        for z in (1.0,P-.25):
            px=x*(1-.15*z/top);py=y*(1-.15*z/top)
            rework.rope(m,(px,py,z),.143,turns=3,width=.018,square=True)
    # Deck underside and tenons remain visible through the deliberately absent boards.
    for x in (-1.25,-.6,.3,1.22):beam(m,(x,-1.45,P-.30),(x,1.45,P-.30),r=1,r2=1,rect=(.14,.16),seg=10,region=1,rng=rng,char=.8 if x>.2 else .3,label='deck underfloor joist')
    for x in (-1.24,1.24):
        end=.15 if x>0 else 1.23
        beam(m,(x,-1.24,P+.62),(x,end,P+.62),r=1,r2=1,rect=(.09,.095),seg=8,region=1,rng=rng,char=.9 if x>0 else .4,broken=.18,label='fractured side railing')
        for y in (-.65,.05):beam(m,(x,y,P-.04),(x,y,P+.68),r=1,r2=1,rect=(.075,.075),seg=5,region=1,rng=rng,char=.75,label='side railing support')
    # Collapsed triangular truss is still attached to the rear post and platform fuel.
    for a,b in [((-1.18,1.18,H),(.92,1.16,P+.30)),((.92,1.16,P+.30),(-.78,.32,P+.08)),((-.78,.32,P+.08),(-1.18,1.18,H))]:
        beam(m,a,b,r=1,r2=1,rect=(.14,.12),seg=10,region=1,rng=rng,char=.95,broken=.14,label='collapsed roof truss')
    return m

if __name__=='__main__':main()
