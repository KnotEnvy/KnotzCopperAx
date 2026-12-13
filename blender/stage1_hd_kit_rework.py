"""B2 construction. Closed, retained mineral/timber shells; no island cleanup."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from stage1_hd_kit_geometry import Mesh, section_frame, ring, nail

CFG=None

def timber(m,a,b,r=.1,r2=None,sides=8,seg=4,region=0,rng=None,char=0,point=0,broken=0,rect=None,label='timber'):
    rng=rng or random.Random(34); a,b,u,v,w=section_frame(a,b)
    length=(b-a).length; seg=max(seg,5 if label=='attached shattered top prong' else 8 if length>.8 else 5)
    r2=r*.88 if r2 is None else r2
    if rect:
        x,y=rect; x/=2; y/=2; c=min(x,y)*.18
        # Broad hewn planes separated by bevels and two recessed longitudinal checks.
        shape=[(-x+c,-y),(-.12*x,-y),(-.04*x,-y+c*.8),(.07*x,-y),
               (x-c,-y),(x,-y+c),(x,y-c),(x-c,y),
               (.18*x,y),(.09*x,y-c),(-.03*x,y),(-x+c,y),
               (-x,y-c),(-x,-.1*y),(-x+c*.8,-.2*y),(-x,-y+c)]
    else:
        shape=[]
        for i in range(sides):
            a0=math.tau*i/sides; rr=1+rng.uniform(-.11,.09)
            for da,fac in [(-.15,1),(0,.83),(.13,1)]:
                shape.append((math.cos(a0+da)*rr*fac,math.sin(a0+da)*rr*fac))
    n=len(shape); vv=[]; ff=[]; uv=[]; tones=[]; regs=[]
    phase=rng.uniform(0,6.28)
    for j in range(seg+1):
        t=j/seg; rad=r*(1-t)+r2*t
        centre=a.lerp(b,t)+u*(math.sin(t*math.pi)*(.014 if rect else r*.12))
        for k,(x,y) in enumerate(shape):
            irregular=1+.035*math.sin(k*2.71+t*9+phase)+.018*math.sin(t*25+k)
            taper=1-point*max(0,(t-.78)/.22)
            off=0
            if j==seg and broken:
                # Two broad split notches, not a regular sawtooth fringe.
                off=broken*(.35*math.sin(k/n*math.tau+phase)-.8*max(0,math.cos(k/n*math.tau*2+phase))**8)
            vv.append(centre+u*x*(1 if rect else rad)*irregular*taper+v*y*(1 if rect else rad)*irregular*taper+w*off)
    for j in range(seg):
        t=(j+.5)/seg; burn=char*max(0,(t-.12)/.88)**1.05
        for k in range(n):
            ff.append((j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k))
            uv.append([(.07+k/n*.86,.06+j/seg*.88),(.07+(k+1)/n*.86,.06+j/seg*.88),(.07+(k+1)/n*.86,.06+(j+1)/seg*.88),(.07+k/n*.86,.06+(j+1)/seg*.88)])
            wear=.88+.10*math.sin(k*2.3+phase)**2
            tones.append((wear*(1-.65*burn),wear*(1-.64*burn),wear*(1-.59*burn)))
            regs.append(2 if burn>.72 else region)
    ff.extend([tuple(reversed(range(n))),tuple(seg*n+k for k in range(n))]); uv.extend([None,None])
    tones.extend([(.7,.72,.69),(.5,.51,.49) if char>.6 else (.88,.85,.78)]); regs.extend([3,2 if char>.65 else 3])
    offset=len(m.v);m.v.extend(tuple(p) for p in vv)
    for f,c,tile,coords in zip(ff,tones,regs,uv):m.f.append(tuple(offset+k for k in f));m.info.append((tile,c,coords))
    m.parts.append({'label':label,'vertices':len(vv),'faces':len(ff)})

def board(m,a,b,width=.22,thick=.06,rng=None,region=0,broken=.025,char=0,label='plank',vertical=False):
    timber(m,a,b,r=1,r2=1,seg=6,region=region,rng=rng,char=char,rect=((thick,width) if vertical else (width,thick)),broken=broken,label=label)

def append(m,other):
    n=len(m.v);m.v.extend(other.v);m.f.extend(tuple(n+k for k in f) for f in other.f);m.info.extend(other.info);m.parts.extend(other.parts)

def rope(m,c,rad=.18,turns=4,width=.014,square=False):
    # Continuous flat-sided cord, not separate floating beads.
    c=Vector(c);vv=[];ff=[];steps=turns*24;N=5
    for j in range(steps+1):
        a=j/24*math.tau; z=(j/steps-.5)*width*turns*1.55
        factor=1/max(abs(math.cos(a)),abs(math.sin(a))) if square else 1
        centre=c+Vector((math.cos(a)*rad*factor,math.sin(a)*rad*factor,z))
        for k in range(N):
            q=k/N*math.tau;vv.append(centre+Vector((math.cos(a)*math.cos(q)*width,math.sin(a)*math.cos(q)*width,math.sin(q)*width)))
    for j in range(steps):
        for k in range(N):ff.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k))
    ff.extend([tuple(reversed(range(N))),tuple(steps*N+k for k in range(N))])
    m.add(vv,ff,region=7,tone=(.78,.76,.69),label='continuous rope lashing')

def bark_strip(m,a,b,radius,angle,rng,char=0):
    a,b=Vector(a),Vector(b);radial=Vector((math.cos(angle),math.sin(angle),0));side=Vector((-math.sin(angle),math.cos(angle),0))
    vv=[];rows=7
    for j in range(rows):
        t=j/(rows-1);centre=a.lerp(b,t)+radial*(radius+math.sin(t*math.pi)*.018)
        width=radius*(.35+.12*math.sin(t*7))
        for depth in (0,.014):
            vv.extend([centre-side*width+radial*depth,centre+side*width+radial*depth])
    ff=[]
    for j in range(rows-1):
        p=j*4;q=p+4
        ff.extend([(p,q,q+1,p+1),(p+2,p+3,q+3,q+2),(p,p+2,q+2,q),(p+1,q+1,q+3,p+3)])
    ff.extend([(0,1,3,2),(4*(rows-1),4*(rows-1)+2,4*(rows-1)+3,4*(rows-1)+1)])
    m.add(vv,ff,region=2 if char>.7 else 1,tone=(.65,.67,.63),label='attached peeling bark ribbon')

def rock(name,i,chip=False):
    rng=random.Random(CFG['seed']+i*47+(1000 if chip else 0));bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=3 if chip else 6,radius=1)
    sx,sy,sz=(1,.64,.42) if chip else CFG['stone_scales'][i]
    for v in bm.verts:
        p=v.co.copy();noise=1+.085*math.sin(p.x*7+i)*math.cos(p.y*5+i)+.025*math.sin(p.x*19+p.y*11)*math.sin(p.y*23+p.z*17)*math.cos(p.z*21+p.x*15)
        if i in (2,5) and not chip:
            # Actual bedding ledges, independently shifted strata with narrow eroded seams.
            band=math.sin((p.z+.2*p.x)*24+i)
            noise-=.032*max(0,band)**12
        v.co=(p.x*sx*noise,p.y*sy*noise,p.z*sz*noise)
    planes=[((0,0,-sz*.52),(0,0,-1)),((sx*.71,0,.05),(1,.12,.26)),((-.72*sx,0,.06),(-1,.10,.30)),
            ((0,-sy*.64,.02),(.13,-1,.18)),((0,0,sz*.65),(.18,.22,1))]
    if i%2:planes.append(((0,sy*.73,0),(-.20,1,.15)))
    if i in (6,7) and not chip:planes=planes[:2]+[planes[3]]
    varied=[]
    rot=Matrix.Rotation(i*.73,3,'Z')
    for k,(p,n) in enumerate(planes):
        if k==0:varied.append((p,n));continue
        p=rot@Vector(p);n=rot@Vector(n);p*=rng.uniform(.88,1.13)
        if k==len(planes)-1:n.z+=.12*math.sin(i*2)
        varied.append((p,n))
    planes=varied;cut=[]
    for p,n in planes:
        n=Vector(n).normalized();p=Vector(p)
        result=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=1e-6,plane_co=p,plane_no=n,clear_outer=True)
        edges=[e for e in result['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
        if edges:bmesh.ops.holes_fill(bm,edges=edges,sides=0)
        cut.append((p,n))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    # Cut off small corners of the main fracture arrises. Each is a real new chip plane.
    if not chip:
        arris=[v.co.copy() for v in bm.verts if sum(abs((v.co-p).dot(n))<1e-4 for p,n in cut)>=2 and v.co.z>-.3*sz]
        for p in rng.sample(arris,min(len(arris),4)):
            n=sum((n for q,n in cut if abs((p-q).dot(n))<1e-4),Vector()).normalized()
            n=(n+Vector((rng.uniform(-.25,.25),rng.uniform(-.25,.25),rng.uniform(-.2,.2)))).normalized()
            q=p-n*rng.uniform(.018,.038)
            res=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=1e-6,plane_co=q,plane_no=n,clear_outer=True)
            edges=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
            if edges:bmesh.ops.holes_fill(bm,edges=edges,sides=0)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    # Bedding is sculpted into the original body above. Keep the fracture caps
    # genuinely planar: inserting thin horizontal cap rings made pinched slivers.
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    # Add tessellation to broad cap triangles for pitted mineral relief, preserving their planes.
    large=[e for e in bm.edges if e.calc_length()>(.36 if not chip else .48)]
    if large:bmesh.ops.subdivide_edges(bm,edges=large,cuts=1,use_grid_fill=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces));bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-6)
    limit=250 if chip else 2700
    if len(bm.faces)>limit+30:
        # Reduce tessellation on the displaced weathered backs while retaining the
        # cut planes. This changes no component count and discards no designed part.
        temp=bpy.data.meshes.new('mineral tessellation');bm.to_mesh(temp);bm.free()
        ob=bpy.data.objects.new('mineral tessellation',temp);bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.objects.active=ob;ob.select_set(True)
        mod=ob.modifiers.new('mineral silhouette budget','DECIMATE');mod.ratio=limit/len(temp.polygons);mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name);bm=bmesh.new();bm.from_mesh(ob.data)
        bpy.data.objects.remove(ob,do_unlink=True)
    bm.normal_update();bm.verts.ensure_lookup_table();bm.verts.index_update()
    seen=set();components=[]
    for v in bm.verts:
        if v in seen:continue
        stack=[v];seen.add(v);count=0
        while stack:
            q=stack.pop();count+=1
            for e in q.link_edges:
                neighbour=e.other_vert(q)
                if neighbour not in seen:seen.add(neighbour);stack.append(neighbour)
        components.append(count)
    assert len(components)==1,(name,'unexpected mineral islands; no island has been discarded',components)
    vv=[v.co.copy() for v in bm.verts];lo=[min(v[k] for v in vv) for k in range(3)];hi=[max(v[k] for v in vv) for k in range(3)];fac=1/(hi[0]-lo[0]);cx=(lo[0]+hi[0])/2;cy=(lo[1]+hi[1])/2
    m=Mesh(name);verts=[((v.x-cx)*fac,(v.y-cy)*fac,(v.z-lo[2])*fac) for v in vv];m.v=verts
    texture_centre=Vector((0,0,(hi[2]-lo[2])*fac*.5))
    for f in bm.faces:
        ids=[v.index for v in f.verts];normal=f.normal;axis=normal.cross(Vector((0,0,1)) if abs(normal.z)<.9 else Vector((0,1,0))).normalized();other=normal.cross(axis)
        # Local tangent projection has nonzero area at every face. Isotropic mineral texture cannot streak at a strip edge.
        coords=[(.5+(Vector(verts[k])-texture_centre).dot(axis)*.60,.5+(Vector(verts[k])-texture_centre).dot(other)*.60) for k in ids]
        assert all(.045<u<.955 and .045<v<.955 for u,v in coords),(name,'mineral UV clamp would smear',coords)
        centre=sum((Vector(verts[k]) for k in ids),Vector())/len(ids)
        lichen=max(0,math.sin(centre.x*21+centre.y*14+i)*math.cos(centre.z*19)-.32)
        moss=(max(0,1-centre.z/.22)+max(0,normal.z)*.23+max(0,normal.y)*.15)*lichen
        soot=.12*max(0,math.sin(centre.x*9-centre.z*7+i))
        tone=(.80-soot-moss*.22,.83-soot-moss*.07,.84-soot-moss*.25)
        m.f.append(tuple(ids));m.info.append((i%8,tone,coords))
    m.parts.append({'label':'retained fractured mineral body','vertices':len(m.v),'faces':len(m.f)})
    bm.free();return m

def stake(name,i,rng):
    m=Mesh(name);H=CFG['stake_heights'][i];N=24;S=15;vv=[];ff=[];uv=[]
    phase=i*.9;R=[.17,.15,.185,.17,.205,.175][i]
    for j in range(S+1):
        t=j/S;centre=Vector((.05*math.sin(i)*t*t,.045*math.cos(i)*t*t,H*t))
        for k in range(N):
            a=k/N*math.tau;rad=R*(1-.18*t)*(1+.07*math.sin(a*7+phase)+.055*math.sin(t*15+a*3))
            # Four to six broad axe facets; broken variants retain broad, split shoulders.
            if i in (0,1,5):rad*=1-.94*max(0,(t-(.76 if i!=5 else .67))/(.24 if i!=5 else .33))
            z=0
            if j==S and i in (2,3,4):
                z=-H*.12*(.5+.5*math.cos(a*2+phase))**3
                rad*=.73 if i!=4 else .92
            if i in (0,1,5) and t>(.76 if i!=5 else .67):
                side=k//4;f=(k%4)/4;aa=side*math.tau/6;bb=(side+1)*math.tau/6
                q=Vector((math.cos(aa),math.sin(aa),0)).lerp(Vector((math.cos(bb),math.sin(bb),0)),f)
                rr=R*(1-.18*t)*(1-.94*max(0,(t-(.76 if i!=5 else .67))/(.24 if i!=5 else .33)))
                vv.append(centre+q*rr+Vector((0,0,z)))
            else:vv.append(centre+Vector((math.cos(a)*rad,math.sin(a)*rad,z)))
    for j in range(S):
        for k in range(N):ff.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k));uv.append([(.05+k/N*.9,.05+j/S*.9),(.05+(k+1)/N*.9,.05+j/S*.9),(.05+(k+1)/N*.9,.05+(j+1)/S*.9),(.05+k/N*.9,.05+(j+1)/S*.9)])
    ff.extend([tuple(reversed(range(N))),tuple(S*N+k for k in range(N))]);uv.extend([None,None])
    offset=len(m.v);m.v.extend(tuple(p) for p in vv)
    for k,f in enumerate(ff):
        t=min(1,(k//N+.5)/S);burn=([.32,.12,.48,1,.82,.22][i])*max(0,(t-.2)/.8)
        region=3 if t>.77 and i in (0,1,5) else 2 if burn>.64 else 1
        m.f.append(tuple(offset+q for q in f));m.info.append((region,(.92-.65*burn,.92-.63*burn,.90-.59*burn),uv[k]))
    m.parts.append({'label':'axe-cut / shattered retained stake core','vertices':len(vv),'faces':len(ff)})
    for k in range(7 if i in (1,4) else 4):
        a=k*1.57+.6+i*.2;z=.25+(k%2)*H*.18
        bark_strip(m,(0,0,z),(.02*math.sin(i),.02*math.cos(i),min(H*.75,z+H*.47)),R*.86,a,rng,char=.85 if i in (3,4) else 0)
    if i in (0,2,5):rope(m,(0,0,H*.30),R*.95,turns=1 if i==2 else 2,width=.011)
    else:
        for t in (.32,.62):
            j=int(t*S);p=Vector(vv[j*N+18]).lerp(Vector(vv[(j+1)*N+18]),t*S-j)
            nail(m,p,r=.024)
    if i in (2,3):
        # Attached long slivers flank the missing crown, giving the split a distinct silhouette.
        for x,height in [(-R*.55,H*1.02),(R*.5,H*1.10)]:
            timber(m,(x,0,H*.74),(x+.03,.015,height),r=.05,r2=.018,sides=4,seg=3,region=2 if i==3 else 3,rng=rng,char=.8 if i==3 else 0,point=.7,broken=.06,label='attached shattered top prong')
    m.ground();return m

def wheel(m,c,r=.64,rotation=None,rng=None,broken=False):
    rng=rng or random.Random(34);local=Mesh('wheel')
    ring(local,(0,0,0),r,.125,.135,segments=48,region=0,label='segmented polygon felloe')
    ring(local,(0,0,0),r+.064,.142,.026,segments=48,region=4,label='worn iron tyre')
    for i in range(10):
        a=i*math.tau/10
        timber(local,(math.cos(a)*.08,math.sin(a)*.08,0),(math.cos(a)*(r-.02),math.sin(a)*(r-.02),0),r=1,r2=1,rect=(.075,.065),seg=5,region=0,rng=rng,broken=.012,label='tenoned broad wheel spoke')
        nail(local,(math.cos(a)*r,math.sin(a)*r,.072),axis=(0,0,1),r=.014)
    timber(local,(0,0,-.19),(0,0,.19),r=.14,r2=.13,sides=8,seg=4,region=3,rng=rng,label='checked wheel hub')
    for z in (-.15,.15):ring(local,(0,0,z),.14,.045,.022,segments=24,region=4,label='hub collar')
    if rotation:local.transform(rotation.to_4x4())
    local.transform(Matrix.Translation(Vector(c)));append(m,local)

def sack(name,i,rng):
    m=Mesh(name);N=48;S=25;vv=[];ff=[];uv=[];H=.76-i*.12
    for j in range(S+1):
        t=j/S
        if t<.60:rad=.26+.075*math.sin(t/.60*math.pi)
        elif t<.83:rad=.056+(.26-.056)*(.5+.5*math.cos((t-.60)/.23*math.pi))
        else:rad=.056+.043*(t-.83)/.17
        for k in range(N):
            a=k/N*math.tau
            fold=.028*math.sin(a*9+t*5)*(.3+.7*t)+.006*math.sin(a*15-t*8)+.009*math.sin(t*31+a*3)*(1-t)
            if t>.74:fold*=.46
            x=(rad+fold)*math.cos(a)*(1+i*.25);y=(rad+fold)*math.sin(a)*.83
            z=H*t+.012*math.sin(a*5)*math.sin(t*math.pi)
            # A deep seam tear on the near side of the second sack, with folded cloth lips.
            if i and j<15 and abs(a-4.7)<.15:y+=.065*math.sin(t/.6*math.pi)
            vv.append((x+.035*t,y,z))
    for j in range(S):
        for k in range(N):
            ff.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k));uv.append([(.05+k/N*.9,.05+j/S*.9),(.05+(k+1)/N*.9,.05+j/S*.9),(.05+(k+1)/N*.9,.05+(j+1)/S*.9),(.05+k/N*.9,.05+(j+1)/S*.9)])
    ff.extend([tuple(reversed(range(N))),tuple(S*N+k for k in range(N))]);uv.extend([None,None]);m.add(vv,ff,region=5,tone=(.78,.78,.73),uvs=uv,label='deep folded tied cloth shell')
    rope(m,(.03,0,H*.85),.061,turns=3,width=.009)
    # The knot is rooted in the neck binding, with two angular hanging cord tails.
    timber(m,(.055,-.035,H*.85),(.10,-.07,H*.73),r=.015,r2=.009,sides=4,seg=3,region=7,rng=rng,label='tied cord tail')
    if i:
        # Closed black inset in the cloth fold and a grounded granular ash/grain spill.
        timber(m,(-.018,-.235,.08),(.016,-.245,.38),r=.025,r2=.014,sides=4,seg=4,region=2,rng=rng,label='open split seam inset')
        for j in range(38):
            x=rng.uniform(-.23,.24);y=rng.uniform(-.55,-.18);z=.012
            rad=rng.uniform(.016,.029)
            # Every grain touches the ground; intentionally separate, never dropped.
            pts=[(x-rad,y,.0),(x+rad,y,0),(x,y-rad,0),(x,y+rad,0),(x,y,rad*.85)]
            m.add(pts,[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(3,1,2,0)],region=7,tone=(.62,.60,.53),label='grounded spilled grain/ash')
    m.ground();return m

def fallen(name,i,rng):
    m=Mesh(name)
    timber(m,(-1.15,0,.16),(1.15,.08,.19),r=1,r2=1,rect=(.27,.27),seg=27,region=1,rng=rng,char=1,broken=.24,label='deep checked charred fallen beam')
    for k in range(5):
        x=-1.05+k*.44
        # Broad splinter plates remain in contact with the checked beam.
        board(m,(x,-.05,.28),(min(1.12,x+.60),-.04,.31),width=.07,thick=.028,rng=rng,region=2,char=.8,broken=.06,label='split coal crust')
    m.ground();return m

def rail(name,i,rng):
    m=Mesh(name)
    timber(m,(-2.1,0,.13),(2.1,.04,.16),r=.14,r2=.11,sides=7,seg=13,region=1,rng=rng,char=.72 if i else .25,broken=.18,label='barked irregular split rail')
    m.ground();return m

def crate_b(rng):
    m=Mesh('crate_b');w=1.08;d=.69;H=.66
    for x in (-w/2,w/2):
        for y in (-d/2,d/2):timber(m,(x,y,0),(x,y,H),r=1,r2=1,rect=(.075,.08),seg=4,region=1,rng=rng,label='crate b corner')
    # Vertical board layout, low wide size, one missing front board; clearly distinct from A.
    for j in range(6):
        x=-w*.42+j*w*.168
        for y in (-d/2,d/2):
            if j==3 and y<0:continue
            board(m,(x,y,.04),(x,y,H-.04-(.16 if j==4 and y<0 else 0)),width=.169,thick=.044,rng=rng,region=0,broken=.055,label='vertical split crate b board',vertical=False)
    for x in (-w/2,w/2):
        for row in range(3):board(m,(x,-d/2,.13+row*.19),(x,d/2,.13+row*.19),width=.17,thick=.045,rng=rng,vertical=True,label='crate b sideboard')
    for j in range(5):
        x=-w*.4+j*w*.2
        board(m,(x,-d/2,.045),(x,d/2,.045),width=.21,thick=.06,rng=rng,label='crate b floor')
        if j in (0,1,4):board(m,(x,-d/2,H-.015),(x,d/2,H-.015),width=.20,thick=.045,rng=rng,broken=.07,label='crate b missing lid')
    for y in (-d/2-.03,d/2+.03):
        for z in (.09,H-.08):board(m,(-w/2,y,z),(w/2,y,z),width=.065,thick=.055,rng=rng,vertical=True,label='horizontal binding batten')
    m.ground();return m
