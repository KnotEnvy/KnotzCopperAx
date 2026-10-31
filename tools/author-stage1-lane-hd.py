"""Original deterministic HD clay field. No Low files or reference pixels are read.

Run using Python with numpy/Pillow/scipy. PNG masters are intermediate only; §9 KTX2
encoding happens after Blender exports. Row zero = minimum world Z; UV V is reversed.
"""
from pathlib import Path
import argparse
import json
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import Delaunay, cKDTree

ROOT = Path(__file__).resolve().parents[1]
CONFIG = dict(seed=34103, size=(8192, 2048), origin=(-20., -16.), span=(96., 24.),
              belt=(-2.6, 2.6), relief=(-.079, .049), edge_feather=.5,
              soil_rgb=(.053328, .0506616, .0453288), ash_rgb=(.245, .248, .238),
              panels='progress/shots/hd-stage1/C2',
              huts=[(-9.5,-9.8,5.2),(4.8,-10.4,5.6),(17.8,-8.4,5.4),
                    (28.2,-12.8,6.),(42.2,-9.4,5.2),(55.8,-11.9,5.8),(68.5,-9.8,5.4)],
              rocks=[(-1.8,4.5,.68),(11.5,4.6,.56),(24.4,4.7,.74),(38.5,4.6,.62),
                     (52.5,4.4,.7),(9.,-5.7,.8),(31.,-5.9,.9),(47.,-5.6,.78)],
              relief_basins=[(2.5,0,.40,.20),(11.4,1,.39,.19),(19.5,1,.38,.20),
                             (26.7,0,.41,.20),(33.,1,.39,.18),(40.5,0,.40,.20),(49.8,1,.41,.20)],
              pools=[(1.1,0,.40,.30),(8.4,1,.40,.30),(18.8,1,.39,.30),
                     (24.7,0,.40,.30),(28.3,1,.40,.30),(39.2,0,.40,.30),(47.3,1,.40,.30)])


def smooth(a, b, v):
    t = np.clip((v-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def route(x, which):
    """Independent, hand-authored wheel trajectories. Gauge and heading both change."""
    from scipy.interpolate import PchipInterpolator
    knots = [-20,-6,0,5,10,15,19,23,28,32,36,40,44,48,52,56,64,76]
    values = ([-1.2,-1.05,-1.35,-.85,-.55,-1.12,-1.9,-1.7,-.8,-1.35,-1.7,-1.05,-.8,-1.45,-1.8,-1.1,-1.55,-1.2]
              if which == 0 else
              [1.1,1.45,1.0,1.6,1.88,1.28,.8,1.55,1.9,1.2,.65,1.4,2.05,1.7,1.0,1.45,1.15,1.6])
    return np.asarray(PchipInterpolator(knots, values)(x), dtype=np.float32)


def jsnoise(x, z, seed):
    def h(i, j):
        n = (i.astype(np.int64)*374761393 + j.astype(np.int64)*668265263 + seed*982451653).astype(np.uint32)
        n = ((n ^ (n >> 13)).astype(np.uint64)*1274126177).astype(np.uint32)
        return (n ^ (n >> 16)).astype(np.float64)/4294967296
    xi, zi = np.floor(x), np.floor(z)
    fx, fz = x-xi, z-zi
    u, v = fx*fx*(3-2*fx), fz*fz*(3-2*fz)
    a,b,c,d = h(xi,zi),h(xi+1,zi),h(xi,zi+1),h(xi+1,zi+1)
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v


def fbm(x,z,seed,octaves):
    out=np.zeros(np.broadcast_shapes(np.shape(x),np.shape(z)),np.float64)
    amp=.5; total=0
    for i in range(octaves):
        out += amp*jsnoise(x*(2**i),z*(2**i),seed+13*i)
        total+=amp; amp*=.5
    return out/total


def terrain_h(x,z):
    """Exact numeric port of terrain.js/geo.js (including uint32 Math.imul hash)."""
    back=smooth(-3.4,-12,z)*.55+smooth(-14,-34,z)*2.6+smooth(-40,-80,z)*3.5
    bh=back*(.55+fbm(x*.045,z*.05,3,4)*.9)+(fbm(x*.3,z*.3,9,2)-.5)*.25*smooth(-3.4,-8,z)-smooth(-60,-100,z)*3
    fh=smooth(3.6,10,z)*.6*(.5+fbm(x*.08,z*.1,5,3)*.9)
    return np.where(z<=-3.4,bh,np.where(z>=3.6,fh,0))


def build_field(out, fast=False):
    rng=np.random.default_rng(CONFIG['seed'])
    W,H=(4096,1024) if fast else CONFIG['size']
    X0,Z0=CONFIG['origin']; SX,SZ=CONFIG['span']; px=W/SX
    x=X0+(np.arange(W,dtype=np.float32)+.5)/px
    z=Z0+(np.arange(H,dtype=np.float32)+.5)/px
    X,Z=np.meshgrid(x,z)
    def noise(w,h):
        im=Image.fromarray(rng.integers(0,256,(h,w),dtype=np.uint8)).resize((W,H),Image.Resampling.BICUBIC)
        return np.asarray(im,dtype=np.float32)/255
    macro=noise(96,24); medium=noise(520,130); grain=noise(2300,575)
    quiet=(1-smooth(.45,1.0,np.abs(Z)))*.8
    micro=((medium-.5)*.010+(grain-.5)*.003)*(1-quiet*.65)
    relief=np.zeros((H,W),np.float32)
    trough=np.zeros_like(relief); wall=np.zeros_like(relief)
    lipmask=np.zeros_like(relief)
    for k in range(2):
        d=Z-route(X,k)+(medium-.5)*.025+(grain-.5)*.005
        # A 23-28cm trough at half depth, a broad floor and a steep cut wall.
        # The proud shoulder is ~11cm above the floor, inside the belt contract.
        width=.113+.018*np.sin(X*.47+k)**2+.007*macro
        bottom=1-smooth(width*.78,width+.025,np.abs(d))
        # Broken trapezoidal clay plates rather than smoothly rounded pipe lips.
        shoulders=1-smooth(.024,.092,np.abs(np.abs(d)-width-.082-(medium-.5)*.045))
        shoulders*=.80+.25*medium+.12*np.sin(X*4.1+k+Z*2)
        # Different interruptions in each track; churn replaces one run by the gutted hut.
        if k == 0:
            strength=1-.80*np.exp(-((X-18.8)/2.3)**4)-.55*np.exp(-((X-46.5)/1.05)**4)
        else:
            strength=1-.72*np.exp(-((X-30.1)/1.4)**4)-.35*np.exp(-((X-8.4)/.65)**4)
        strength*=.90+.10*macro
        strength*=1-.10*smooth(.65,.85,medium)
        relief+=(-.078*bottom+.048*shoulders)*strength
        trough=np.maximum(trough,bottom*strength)
        wall=np.maximum(wall,np.exp(-((np.abs(d)-width)/.042)**2)*strength)
        lipmask=np.maximum(lipmask,shoulders*strength)
    # A delivery turn merges with the rear wheel, then curves toward the gutted hut.
    turn=route(X,0)-2.2*np.sin(np.clip((X-18)/12,0,1)*np.pi*.5)
    d=Z-turn
    gate=smooth(16,20,X)*(1-smooth(28,32,X))
    t=(1-smooth(.095,.17,np.abs(d)))*gate
    relief+=(-.062*t+.039*np.exp(-((np.abs(d)-.25)/.075)**2)*gate)
    trough=np.maximum(trough,t*.8)
    # Independent narrow wheel routes cross the cart trail and terminate gradually.
    for start,end,za,zb,phase in [(9,26,2.7,-.65,.6),(35,54,-.6,2.35,1.7)]:
        q=np.clip((X-start)/(end-start),0,1)
        path=za+(zb-za)*q+.18*np.sin(q*7+phase)
        gate=smooth(start,start+2,X)*(1-smooth(end-2,end,X))
        d=Z-path; t=np.exp(-(d/.105)**4)*gate
        relief-=t*.043
        relief+=np.exp(-((np.abs(d)-.19)/.055)**2)*gate*.027
        trough=np.maximum(trough,t*.68)
    ash=np.zeros_like(relief)
    # Elliptical lee pockets with long tapering wind tails; no verge-wide bands.
    obstacles=[(hx,hz+2.1,hw*.32,.5) for hx,hz,hw in CONFIG['huts']]
    obstacles += [(rx,rz,rs*1.3,.22+rs*.18) for rx,rz,rs in CONFIG['rocks']]
    obstacles += [(10.6,-4.3,.7,.26),(21,-4.4,.6,.24),(38,-5.2,.8,.30),
                  (52,4.2,.65,.25),(-6,-5.5,.55,.23),(29,4.8,.8,.3)]
    for cx,cz,rx,rz in obstacles:
        dx=X-cx-.4; dz=Z-cz-.14
        tail=np.maximum(dx,0)
        d=(dx/(rx+tail*.7))**2+((dz-tail*.12)/(rz+tail*.07))**2
        m=(1-smooth(.45,1.25,d+(medium-.5)*.6))*np.exp(-tail/(rx*1.4))
        ash=np.maximum(ash,m*(.80+.20*macro))
    # Broken, pale deposits on raised lips: drifted material, never parallel paint.
    dustgate=smooth(.34,.59,macro+.12*np.sin(X*.9+Z*1.8))
    ash=np.maximum(ash,lipmask*dustgate*.82)
    # Asymmetric tapering tongues at the lane edges. Each terminates, curls and
    # breaks independently; some extend inward toward the crown under foot traffic.
    tongues=[(-1.4,-2.48,2.0,.60,.13),(4.0,2.38,2.3,.54,-.12),
             (10.8,-2.05,1.65,.55,.21),(14.4,2.35,1.5,.62,-.17),
             (18.3,-2.40,2.4,.62,.18),(23.4,2.27,2.1,.58,-.16),
             (28.6,-2.12,2.1,.66,.11),(33.1,2.35,1.8,.58,-.20),
             (38.4,-2.35,1.6,.65,.19),(42.8,2.30,2.2,.64,-.13),
             (47.6,-2.20,2.4,.64,.10),(53.0,2.30,2.1,.64,-.16),
             (1.6,.03,1.4,.22,-.10),(8.9,.30,1.2,.19,.13),
             (25.1,.12,1.6,.23,.12),(31.0,-.20,1.2,.20,-.15),
             (40.1,.05,1.25,.22,-.16),(50.4,-.12,1.5,.21,.11)]
    for cx,cz,L,B,slope in tongues:
        dx=X-cx;dz=Z-cz-dx*slope-.10*np.sin(dx*1.8+cx)
        taper=np.clip(1-dx/(L*2.1),.20,1.35)
        r=(dx/(L*1.12))**2+(dz/(B*1.40*taper))**2+(medium-.5)*.65+(grain-.5)*.15
        m=(1-smooth(.48,1.12,r))*(.82+.16*macro)
        ash=np.maximum(ash,m)
    ash*=.85+.15*grain
    ash*=1-trough*.94
    micro+=ash*(.012+.010*medium)
    # Churned mud: disconnected elongated clods; never a tiled/cellular construction.
    clods=np.zeros_like(relief)
    def patch(cx,cz,R):
        ix=int((cx-X0)*px); iz=int((cz-Z0)*px); r=max(2,int(R*px)+2)
        xa,xb=max(0,ix-r),min(W,ix+r+1); ya,yb=max(0,iz-r),min(H,iz+r+1)
        return (slice(ya,yb),slice(xa,xb))
    debris=np.zeros_like(relief);pebbles=np.zeros_like(relief)
    mesh_seeds=[]
    for i in range(26000):
        cx=float(rng.uniform(-19.4,75.4))
        if i<9000:
            cz=float(route(cx,i%2))+float(rng.choice([-1,1]))*float(rng.uniform(.18,.48))
        else:
            cz=float(rng.uniform(-6.7,6.6))
            if abs(cz)<.55 and rng.random()<.92: continue
            if abs(cz)<2.6 and rng.random()<.50 and not 16<cx<22: continue
        # Cluster density with metre-scale breaks; no uniform scratch distribution.
        cluster=.5+.35*math.sin(cx*1.12+cz*2.5)+.15*math.sin(cx*.47-cz*3.2)
        if i>=9000 and rng.random()>cluster:continue
        L=float(rng.uniform(.045,.23));b=float(rng.uniform(.025,.105));a=float(rng.uniform(-3.14,3.14))
        s=patch(cx,cz,L*1.4); dx=X[s]-cx; dz=Z[s]-cz
        u=(dx*math.cos(a)+dz*math.sin(a))/L;v=(-dx*math.sin(a)+dz*math.cos(a))/b
        m=np.maximum(0,1-np.maximum(np.abs(u+v*.32),np.abs(v-u*.12)))
        height=float(rng.uniform(.008,.035));clods[s]+=m*height
        if i%7==0 and abs(cz)>1.8:
            pebbles[s]=np.maximum(pebbles[s],m)
        if i%5==0 and -3<cx<56 and abs(cz)>1.5:
            mesh_seeds.extend([(cx,cz),(cx-L*.72*math.cos(a),cz-L*.72*math.sin(a)),
                               (cx+L*.72*math.cos(a),cz+L*.72*math.sin(a)),
                               (cx-b*.8*math.sin(a),cz+b*.8*math.cos(a))])
    # Short angular char/reed fragments collect in pockets and along the verge.
    for i in range(4300):
        cx=float(rng.uniform(-19,75));cz=float(rng.uniform(-6,6))
        if abs(cz)<1.9 or rng.random()>.55+.4*math.sin(cx*.91+cz*1.3):continue
        L=float(rng.uniform(.05,.26));B=float(rng.uniform(.008,.022));a=float(rng.uniform(-math.pi,math.pi))
        s=patch(cx,cz,L*1.4);dx=X[s]-cx;dz=Z[s]-cz
        u=(dx*math.cos(a)+dz*math.sin(a))/L;v=(-dx*math.sin(a)+dz*math.cos(a))/B
        m=1-smooth(.65,1.05,np.maximum(np.abs(u),np.abs(v+u*.16)))
        debris[s]=np.where(m>np.abs(debris[s]),m*(1 if i%3 else -.65),debris[s])
        clods[s]+=m*.008
    micro+=clods*(1-trough*.63)
    # Open branching cracks drawn as terminating strokes. No distance cells or closed loops.
    crack_im=Image.new('L',(W,H)); draw=ImageDraw.Draw(crack_im)
    for i in range(1150):
        cx=float(rng.uniform(-19.5,75.5));cz=float(rng.uniform(-7,7))
        if abs(cz)<.55 or (abs(cz)<2.3 and rng.random()<.65): continue
        a=float(rng.uniform(0,math.tau));pts=[]
        for j in range(int(rng.integers(3,8))):
            pts.append(((cx-X0)*px,(cz-Z0)*px))
            a+=float(rng.uniform(-.75,.75));step=float(rng.uniform(.035,.10))
            cx+=math.cos(a)*step;cz+=math.sin(a)*step
        draw.line(pts,fill=int(rng.integers(110,230)),width=max(1,int(px*.009)))
        if i%3 == 0:
            q=pts[len(pts)//2]; draw.line([q,(q[0]+math.cos(a+1.0)*px*.12,q[1]+math.sin(a+1.0)*px*.12)],fill=140,width=1)
    crack=np.asarray(crack_im,dtype=np.float32)/255
    crack*=1-trough*.9
    micro-=crack*.004
    foot=np.zeros_like(relief)
    for startx,startz,angle,n in [(6,3.3,-1.21,18),(22,3.1,-1.93,22),(45,3.3,-1.27,19)]:
        for j in range(n):
            if rng.random()<.15:continue
            side=.12 if j%2 else -.12
            cx=startx+j*.43*math.cos(angle)-side*math.sin(angle)
            cz=startz+j*.43*math.sin(angle)+side*math.cos(angle)
            s=patch(cx,cz,.25);dx=X[s]-cx;dz=Z[s]-cz
            u=dx*math.cos(angle)+dz*math.sin(angle);v=-dx*math.sin(angle)+dz*math.cos(angle)
            sole=((u-.025)/.145)**4+(v/.060)**4
            heel=((u+.12)/.043)**4+(v/.052)**4
            m=1-smooth(.5,1.05,np.minimum(sole,heel))
            foot[s]=np.maximum(foot[s],m)
    micro-=foot*.022;ash*=1-foot*.92
    # A cross-lane compacted path into the gutted-hut apron; the centre stays quiet.
    crossing=np.exp(-((X-(20.9-.38*Z))/.42)**4)*(1-smooth(-5,-6,Z))
    micro*=1-crossing*.15
    relief+=micro
    wet=np.zeros_like(relief)
    for cx,k,rx,rz in CONFIG['relief_basins']:
        cz=float(route(cx,k));s=patch(cx,cz,rx*1.3);dx=X[s]-cx;dz=Z[s]-cz
        r=(dx/rx)**2+(dz/rz)**2+(medium[s]-.5)*.28
        # A local rut low widens to a pool; don't crop the pool to a hairline mask.
        m=(1-smooth(.60,1,r))
        relief[s]=relief[s]*(1-m)+np.minimum(relief[s],-.059)*m
    # The game camera is grazing: a 12cm lip hides a 25cm floor completely. Open
    # real 60cm-wide basins and taper the shoulders away around each pool so its
    # flat surface is actually visible, rather than painting unseen trough floors.
    for cx,k,rx,rz in CONFIG['pools']:
        cz=float(route(cx,k));s=patch(cx,cz,max(rx+.15,rz+.15)*1.15);dx=X[s]-cx;dz=Z[s]-cz
        basin=(dx/(rx+.15))**2+(dz/(rz+.15))**2
        opening=1-smooth(.54,1.20,basin)
        relief[s]=np.clip(relief[s],-.079,.049)*(1-opening)-.056*opening
        r=(dx/rx)**2+(dz/rz)**2+(medium[s]-.5)*.28
        m=(1-smooth(.60,1,r))
        wet[s]=np.maximum(wet[s],m)
    # Damp rut floors, dry crowns and ash; seven sky-tinted pools remain dim.
    rough=np.clip(.95-.025*medium-.30*trough-.34*wet,.57,.98)
    rough=rough*(1-ash*.7)+.97*ash*.7
    crevice=np.clip((gaussian_filter(clods,1.25)-clods)*100,0,1)
    ao=np.clip(1-.37*trough-.12*wall-.22*foot-.24*crack-.32*crevice,.40,1)
    ao=ao*(1-wet*.85)+.88*wet*.85
    field=smooth(2.2,5.5,np.abs(Z))
    # Neutral clay pigment is calibrated against Low soil-only camera boxes.
    # This is a material match, not a blanket luminance lift or baked key light.
    base=np.array(CONFIG['soil_rgb'],np.float32)[None,None,:]*(.79+.36*macro)[...,None]
    base*=((.69+.35*medium+.24*grain)*(1-field*.25)*(1-trough*.10))[...,None]
    base*=((1-crack*.19)*(1-foot*.16))[...,None]
    ac=np.array(CONFIG['ash_rgb'],np.float32)[None,None,:]*(.81+.28*medium)[...,None]
    base=base*(1-ash[...,None])+ac*ash[...,None]
    pc=np.stack((.074+.004*medium,.089+.004*medium,.113+.006*medium),axis=-1)
    base=base*(1-wet[...,None]) + pc*wet[...,None]
    stone=np.stack((.095+.025*medium,.098+.024*medium,.093+.025*medium),axis=-1)
    base=base*(1-pebbles[...,None]*.8)+stone*pebbles[...,None]*.8
    reed=np.stack((.115+.02*medium,.093+.02*medium,.060+.01*medium),axis=-1)
    dm=np.abs(debris)[...,None]
    fragment=np.where((debris>0)[...,None],np.array([.021,.024,.025]),reed)
    base=base*(1-dm)+fragment*dm
    base*=ao[...,None]
    # Bound walkable relief. Outside the belt, shallow ditches and heaped lee ash.
    outside=smooth(2.6,3.5,np.abs(Z))
    relief+=outside*(-.055*np.exp(-((np.abs(Z)-3.45)/.4)**2)+ash*.055)
    lower=-.079-outside*.10;upper=.049+outside*.085
    relief=np.maximum(lower,np.minimum(upper,relief))
    edge=np.minimum(np.minimum(X-X0,X0+SX-X),np.minimum(Z-Z0,Z0+SZ-Z))
    feather=smooth(0,CONFIG['edge_feather'],edge)
    relief*=feather
    # Geometry holds macro relief. Tangent normal carries only sub-mesh relief.
    # Coarse centre triangles cannot carry 4-15cm clods. Keep those forms in the
    # tangent normal rather than filtering everything larger than two texels away.
    detail=(micro-gaussian_filter(micro,12.0))*.75
    gz,gx=np.gradient(detail,1/px,1/px)
    normal=np.stack((-gx,gz,np.ones_like(gx)),axis=-1)
    normal=normal*(1-wet[...,None])+np.array([0,0,1],np.float32)*wet[...,None]
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    srgb=np.where(base<=.0031308,base*12.92,1.055*np.maximum(base,0)**(1/2.4)-.055)
    def save(name,a): Image.fromarray(np.uint8(np.clip(a,0,1)*255)).save(out/name)
    save('lane_albedo.png',srgb);save('lane_normal.png',normal*.5+.5)
    save('lane_orm.png',np.stack((ao,rough,np.zeros_like(ao)),axis=-1))
    save('lane_ash_wetness.png',np.stack((ash,wet,np.zeros_like(ash)),axis=-1))
    # Float32 metric relief master and 16-bit inspection map, linear -20..+15 cm.
    np.save(out/'lane_height.npy',relief)
    Image.fromarray(np.uint16(np.clip((relief+.20)/.35,0,1)*65535)).save(out/'lane_height_u16.png')
    np.save(out/'lane_x.npy',x);np.save(out/'lane_z.npy',z)
    belt=(z>=-2.6)&(z<=2.6)
    br=relief[belt]
    assert float(br.min())>=-.0800001 and float(br.max())<=.0500001
    meta=dict(revision='hd-r34-C2-ground-rework',seed=CONFIG['seed'],size=[W,H],origin=[X0,Z0],span=[SX,SZ],
              texelsPerMetre=px,donorTexelsPerMetre=4096/96,
              belt_relief_cm=[float(br.min()*100),float(br.max()*100)],
              all_relief_cm=[float(relief.min()*100),float(relief.max()*100)],
              ash_coverage_pct={str(s):float(np.mean(ash[belt][:,(x>=a)&(x<b)]>.45)*100)
                                for s,(a,b) in enumerate([(-3,16),(16,36),(36,56)])},
              ash_coverage_definition='fraction of belt z=-2.6..2.6 with ash material weight >0.45',
              puddles=[dict(x=cx,z=float(route(cx,k)),screen=0 if cx<16 else 1 if cx<36 else 2,
                            authored_diameter_m=[2*rx,2*rz]) for cx,k,rx,rz in CONFIG['pools']],
              cracks='1150 independent open polylines; no cells/Voronoi/distance tessellation',
              maps=dict(albedo='sRGB pigment + cavity AO; no direct illumination',normal='linear OpenGL tangent RGB; residual fine relief',
                        orm='linear R cavity AO, G roughness (dry ~.94, damp trough .62-.70, pools >=.57), B metal=0',
                        ash_wetness='linear R ash, G puddles/wetness, B unused (master only)',
                        height='float32 metres; u16 maps -0.20..+0.15m'),
              uv='U=(x+20)/96; V=1-(z+16)/24; image top row is world z=-16')
    (out/'field-audit.json').write_text(json.dumps(meta,indent=2))
    print('[lane-hd] field complete',json.dumps({k:meta[k] for k in ['size','belt_relief_cm','all_relief_cm']}),flush=True)
    np.save(out/'lane_detail_seeds.npy',np.asarray(mesh_seeds,dtype=np.float32))
    build_mesh(out,relief,x,z,fast)
    preview_field(out,srgb,relief,ao,x,z)
    return meta


def sample_field(a,x,z,pxs,pzs):
    return map_coordinates(a,[(pzs-z[0])/(z[1]-z[0]),(pxs-x[0])/(x[1]-x[0])],order=1,mode='nearest')


def build_mesh(out,relief,x,z,fast):
    # Coarse centre/far rows plus narrow full-resolution strips at each primary rut.
    pts=[]
    xx=np.arange(-20,76.001,.24)
    zz=np.r_[np.arange(-16,-4,.65),np.arange(-4,4.001,.23),np.arange(4.3,8,.55),8]
    X,Z=np.meshgrid(xx,zz);pts.append(np.c_[X.ravel(),Z.ravel()])
    step=.07 if fast else .035
    xx=np.unique(np.r_[np.arange(-20,-3,.09),np.arange(-3,56,step),np.arange(56,76.001,.09),76])
    offsets=np.arange(-.42,.421,.030 if not fast else .055)
    for k in range(2):
        X,O=np.meshgrid(xx,offsets);Z=route(X,k)+O
        pts.append(np.c_[X.ravel(),Z.ravel()])
    xx=np.arange(16,32,.08 if fast else .05)
    X,O=np.meshgrid(xx,np.arange(-.26,.261,.04))
    Z=route(X,0)-2.2*np.sin(np.clip((X-18)/12,0,1)*np.pi*.5)+O
    pts.append(np.c_[X.ravel(),Z.ravel()])
    # Ensure crossing single-wheel trails carry physical shoulders, not only paint.
    for start,end,za,zb,phase in [(9,26,2.7,-.65,.6),(35,54,-.6,2.35,1.7)]:
        xx=np.arange(start,end,.10 if fast else .075)
        X,O=np.meshgrid(xx,np.arange(-.26,.261,.065))
        q=np.clip((X-start)/(end-start),0,1)
        Z=za+(zb-za)*q+.18*np.sin(q*7+phase)+O
        pts.append(np.c_[X.ravel(),Z.ravel()])
    pts.append(np.load(out/'lane_detail_seeds.npy'))
    # Extra footprint/churn samples; cap them to the visible hut approach.
    xx=np.arange(16,22,.13);zz=np.arange(-5,3.51,.12);X,Z=np.meshgrid(xx,zz)
    pts.append(np.c_[X.ravel(),Z.ravel()])
    # Boundary includes exact outer coordinates, then an inner 0.5m feather ring.
    for edge in [0,.25,.5]:
        xx=np.arange(-20+edge,76-edge+.01,.35);zz=np.arange(-16+edge,8-edge+.01,.35)
        pts.extend([np.c_[xx,np.full_like(xx,-16+edge)],np.c_[xx,np.full_like(xx,8-edge)],
                    np.c_[np.full_like(zz,-20+edge),zz],np.c_[np.full_like(zz,76-edge),zz]])
    p=np.unique(np.round(np.concatenate(pts),5),axis=0)
    p=p[(p[:,0]>=-20)&(p[:,0]<=76)&(p[:,1]>=-16)&(p[:,1]<=8)]
    # Remove near coincident points before triangulation; never delete an island after building.
    pairs=cKDTree(p).query_pairs(.002)
    drop={b for a,b in sorted(pairs)}
    if drop: p=p[[i not in drop for i in range(len(p))]]
    tri=Delaunay(p).simplices.copy()
    assert len(tri)<=400000, f'{len(tri)} > lane triangle budget'
    ab=p[tri[:,1]]-p[tri[:,0]];ac=p[tri[:,2]]-p[tri[:,0]]
    area=ab[:,0]*ac[:,1]-ab[:,1]*ac[:,0]
    assert np.min(np.abs(area))>1e-12
    # Delaunay CCW X/Z becomes DOWN after (x,-z,height): reverse each triangle.
    tri[:,[1,2]]=tri[:,[2,1]]
    r=sample_field(relief,x,z,p[:,0],p[:,1])
    edge=np.minimum.reduce([p[:,0]+20,76-p[:,0],p[:,1]+16,8-p[:,1]])
    r=np.where(edge<1e-5,0,r)
    h=terrain_h(p[:,0],p[:,1])+r
    v=np.c_[p[:,0],-p[:,1],h].astype(np.float32)
    uv=np.c_[(p[:,0]+20)/96,1-(p[:,1]+16)/24].astype(np.float32)
    np.savez(out/'lane_mesh.npz',vertices=v,triangles=tri.astype(np.int32),uv=uv,relief=r.astype(np.float32))
    audit=json.loads((out/'field-audit.json').read_text())
    belt=(p[:,1]>=-2.6)&(p[:,1]<=2.6)
    audit['mesh']=dict(vertices=len(p),triangles=len(tri),belt_relief_cm=[float(r[belt].min()*100),float(r[belt].max()*100)],
                        edge_delta_m=float(np.abs(r[edge<1e-5]).max()),rut_sampling_m=[step,.030 if not fast else .055],
                        quiet_belt_sampling_m=[.24,.23],far_sampling_m=[.24,.65],discarded_islands=0)
    (out/'field-audit.json').write_text(json.dumps(audit,indent=2))
    print('[lane-hd] mesh complete',json.dumps(audit['mesh']),flush=True)


def preview_field(out,color,relief,ao,x,z):
    from PIL import ImageFont
    panels=ROOT/CONFIG['panels'];panels.mkdir(parents=True,exist_ok=True)
    # Shaded evidence only. Direct illumination is deliberately absent from masters.
    gz,gx=np.gradient(relief,float(z[1]-z[0]),float(x[1]-x[0]))
    light=np.clip((1-gx*.6+gz*.7)/np.sqrt(1+gx*gx+gz*gz),.10,1.4)
    shaded=np.uint8(np.clip(color*(.52+.48*light)[...,None],0,1)*255)
    for s,(a,b) in enumerate([(-3,16),(16,36),(36,56)]):
        xa=int((a+20)/96*len(x));xb=int((b+20)/96*len(x));za=int((-4+16)/24*len(z));zb=int((4+16)/24*len(z))
        im=Image.fromarray(shaded[za:zb,xa:xb]);im.save(panels/f'lane-s{s}-top.png')
        # 2x nearest crop does not invent detail or hide cellular construction.
        cx=[5.2,19.4,45.5][s];cz=float(route(cx,0))
        ix=int((cx+20)/96*len(x));iz=int((cz+16)/24*len(z))
        crop=Image.fromarray(shaded[max(0,iz-80):iz+80,ix-180:ix+180])
        crop.resize((crop.width*2,crop.height*2),Image.Resampling.NEAREST).save(panels/f'lane-s{s}-ruts-2x.png')


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,default=ROOT/'progress/tmp/hd-s1-ground/field')
    ap.add_argument('--fast',action='store_true');ap.add_argument('--release',action='store_true')
    a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True);build_field(a.out,a.fast)


if __name__=='__main__': main()
