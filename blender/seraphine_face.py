"""r25 face fix: upright lower-face planes, sculpted nose/lips, continuous welded normals.

Run with ~/kca-assets/venv/bin/python blender/seraphine_face.py [--preview|--fast|--release].
No Blender needed here; preview assembly / QA use the team builder through blender-run.
"""
import argparse
import json
import math
import os
import sys
import time
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seraphine_team as T

CONFIG = {
    "seed": 24, "size": (640, 704), "gutter": 8,
    "chart_angle": 1.27, "chart_z": (1.557, 1.749), "chart_y": .035,
    "jaw_in_mm": 4.6, "chin_back_mm": 2.2, "nose_narrow": .13, "nose_base_fill_mm": 6.0,
    "cheek_lift_mm": 1.0, "cheek_fill_mm": 8.5, "cheek_fill_x": .057, "normal_smooth_mm": 7.0,
    "smooth_steps": 26, "smooth_factor": .32, "nose_smooth": 2.0,
    "eye_x": .032, "eye_z": 1.672, "eye_w": .029, "eye_h": .0108, "eye_tilt": 5.0,
    "mouth_z": 1.6058, "mouth_w": .047, "lip_upper": .0053, "lip_lower": .0072,
    "paint_z": 1.645, "paint_h": .0152, "paint_rgb": (157, 75, 39),
    "skin_rgb": (190, 142, 113), "skin_repaint": .98,
    "lower_plane_blend": .96, "lower_plane_y": -.0775,
    "lower_plane_fade": (1.560,1.576), "chin_round_mm": 4.0, "chin_hold": .02,
    "lower_skin_lift": .08,
    "nose_bridge_mm": 5.0, "nose_tip_mm": 4.0, "nose_wing_mm": 5.0,
    "nose_columella_mm": 3.0, "upper_roll_mm": 4.0, "lower_roll_mm": 4.5,
    "final_upper_roll_mm": 2.0, "final_lower_roll_mm": 1.4, "final_mouth_crease_mm": .6,
    "paint_opacity": .78, "lash_mm": 1.7, "catchlight_mm": 1.15,
    "polish_steps": 60, "polish_factor": .32, "polish_cranium_fade_mm": 12.0,
}
OUT = os.path.join(T.TEAM, "face")
PART = os.path.join(T.PARTS_DIR, "face")

def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)

def bell(P, center, radius):
    return np.exp(-.5*np.sum(((P-np.asarray(center))/np.asarray(radius))**2, axis=-1))

def normals(P, F, pid):
    q = P[F]
    fn = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0])
    acc = np.zeros((pid.max()+1, 3))
    for k in range(3):
        np.add.at(acc, pid[F[:, k]], fn)
    acc /= np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-12)
    # Area-weighted geometric normals, regularised with a small spatial Gaussian.
    # Position-neighbour filtering removes the decimator's long thin triangle bias;
    # feature creases and the unchanged body keep the raw geometric normals.
    radius=CONFIG.get("normal_smooth_mm",0)*.001
    if radius>0:
        _,first=np.unique(pid,return_index=True);points=P[first]
        distance,idx=cKDTree(points).query(points,k=32,distance_upper_bound=radius*2.5)
        good=idx<len(points);idx=np.minimum(idx,len(points)-1)
        w=np.exp(-.5*(distance/radius)**2)*good
        sm=(acc[idx]*w[...,None]).sum(1)/np.maximum(w.sum(1,keepdims=True),1e-12)
        x,y,z=points.T
        blend=(1-smooth(-.025,.015,y))*smooth(1.559,1.580,z)*(1-smooth(1.71,1.74,z))
        for c,r in [((0,-.08,1.606),(.028,.04,.012)),((-.032,-.06,1.672),(.021,.04,.011)),((.032,-.06,1.672),(.021,.04,.011))]:
            blend*=1-.85*bell(points,c,r)
        acc=acc*(1-blend[:,None])+sm*blend[:,None]
        acc/=np.maximum(np.linalg.norm(acc,axis=1,keepdims=True),1e-12)
    return acc[pid[F]]

def build_head(D):
    B = D.mesh["body"]
    _, first, inv = np.unique(B.pos_id, return_index=True, return_inverse=True)
    P = B.P[first].copy()
    x, y, z = P.T
    front = 1-smooth(-.025, .025, y)
    lower = np.exp(-.5*((z-1.589)/.025)**2)*front
    Q = P.copy()
    Q[:, 0] -= np.sign(x)*CONFIG["jaw_in_mm"]*.001*lower*smooth(.012, .037, abs(x))
    Q[:, 1] += CONFIG["chin_back_mm"]*.001*bell(P, (0,-.064,1.576), (.021,.04,.015))
    # Continuous zygomatic lift, no hollow carved below it.
    for side in (-1, 1):
        ch = bell(P, (side*.051,-.049,1.650), (.019,.032,.013))
        Q[:, 2] += CONFIG["cheek_lift_mm"]*.001*ch
        Q[:, 1] -= .0008*ch
        Q[:, 1] -= CONFIG["cheek_fill_mm"]*.001*bell(P,(side*CONFIG["cheek_fill_x"],-.035,1.615),(.023,.040,.028))
    nose = bell(P, (0,-.078,1.641), (.020,.026,.022))
    Q[:, 0] -= x*CONFIG["nose_narrow"]*nose
    Q[:, 1] += .0012*bell(P, (0,-.074,1.633), (.020,.024,.008))
    Q[:, 1] += .0025*bell(P, (0,-.090,1.642), (.017,.021,.011))
    Q[:, 1] -= CONFIG["nose_base_fill_mm"]*.001*bell(P,(0,-.079,1.6315),(.015,.025,.007))
    # Upper and lower lip rolls, broad enough to avoid pinching donor triangles.
    for zz, amount in ((1.610, .0008), (1.602, .0012)):
        Q[:, 1] -= amount*bell(P, (0,-.078,zz), (.018,.025,.005))
    protected = np.zeros(len(P), bool)
    protected[B.pos_id[np.isin(B.pos_id, D.pinned_positions("face"))]] = True
    cr = np.unique(B.pos_id[D.cranium_vertices()])
    head = np.zeros(len(P), bool); head[B.pos_id[B.verts_of("head")]] = True
    editable = head & ~protected
    # Welded Laplacian, with smooth falloff away from nose/lip/eye creases.
    edges = np.concatenate([B.pos_id[B.F][:, [0,1]], B.pos_id[B.F][:, [1,2]], B.pos_id[B.F][:, [2,0]]])
    edges = np.unique(np.sort(edges, axis=1), axis=0)
    mask = front*smooth(1.559,1.58,z)*(1-smooth(1.71,1.74,z))
    for c, r in [((0,-.08,1.642),(.023,.04,.019)), ((0,-.08,1.606),(.030,.04,.014))]:
        mask *= 1-.60*bell(P,c,r)
    for s in (-1,1):
        mask *= 1-.95*bell(P,(s*.032,-.06,1.672),(.020,.035,.012))
    mask *= editable
    mask=np.maximum(mask,CONFIG["nose_smooth"]*bell(P,(0,-.078,1.648),(.020,.035,.021))*editable)
    counts = np.bincount(edges.ravel(), minlength=len(P))
    for _ in range(CONFIG["smooth_steps"]):
        acc = np.zeros_like(Q)
        np.add.at(acc,edges[:,0],Q[edges[:,1]]); np.add.at(acc,edges[:,1],Q[edges[:,0]])
        avg = acc/np.maximum(counts[:,None],1)
        Q += (avg-Q)*mask[:,None]*CONFIG["smooth_factor"]
    # r25: the donor's V-section chin pointed down and sideways into the key
    # terminator. A broad upright perioral plane replaces that keel. This is a
    # position edit, not a painted light or a camera-dependent normal field.
    ax=np.abs(Q[:,0]);zz=Q[:,2]
    lower_plane=CONFIG["lower_plane_blend"]*smooth(*CONFIG["lower_plane_fade"],zz)*(1-smooth(1.625,1.654,zz))
    lower_plane*=front*(1-smooth(.039,.060,ax))*editable
    target=CONFIG["lower_plane_y"]+.025*(ax/.041)**3.4
    target-=CONFIG["chin_round_mm"]*.001*np.exp(-.5*((zz-1.588)/.019)**2)
    Q[:,1]+=(target-Q[:,1])*lower_plane
    # Nose bridge descends into a rounded tip with separate alar wings and
    # shallow nostril recesses. Features follow relaxation so it cannot erase
    # their relief. All fields are bilateral, smooth and welded.
    surface=front*editable
    Q[:,1]-=CONFIG["nose_bridge_mm"]*.001*bell(Q,(0,-.075,1.659),(.007,.05,.020))*surface
    Q[:,1]-=CONFIG["nose_tip_mm"]*.001*bell(Q,(0,-.083,1.640),(.0085,.05,.0080))*surface
    Q[:,1]-=CONFIG["nose_columella_mm"]*.001*bell(Q,(0,-.083,1.632),(.005,.05,.004))*surface
    for side in (-1,1):
        Q[:,1]-=CONFIG["nose_wing_mm"]*.001*bell(Q,(side*.011,-.077,1.635),(.005,.05,.005))*surface
        Q[:,1]+=.0015*bell(Q,(side*.0085,-.088,1.6315),(.0027,.05,.0018))*surface
    # The mouth line is a shallow crease between two continuous vermilion rolls.
    u=Q[:,0]/(CONFIG["mouth_w"]*.5);span=np.maximum(0,1-u*u)**.75
    line=CONFIG["mouth_z"]+.0005*u*u
    upper_z=line+.0028+.0010*np.exp(-((ax-.0065)/.004)**2)
    Q[:,1]-=CONFIG["upper_roll_mm"]*.001*np.exp(-.5*((zz-upper_z)/.0026)**2)*span*surface
    Q[:,1]-=CONFIG["lower_roll_mm"]*.001*np.exp(-.5*((zz-(line-.0038))/.0031)**2)*span*surface
    Q[:,1]+=.0007*np.exp(-.5*((zz-line)/.0009)**2)*span*surface
    for side in (-1,1):
        Q[:,1]+=.0009*bell(Q,(side*.022,-.078,1.606),(.003,.05,.003))*surface
    # Smooth the bottom of the chin into the upright plane, with no centre cut.
    Q[:,1]-=.0015*bell(Q,(0,-.071,1.586),(.017,.05,.010))*surface
    # Respect the Tier A movement envelope smoothly, including at cheek sides.
    delta=Q-P;length=np.linalg.norm(delta,axis=1)
    scale=np.minimum(1,.0195/np.maximum(length,1e-12))
    Q=P+delta*scale[:,None]
    # Relax triangulation bias in the newly widened cheek/chin transitions.
    # Small nose/lip/eye bands retain their actual geometric relief.
    px,py,pz=Q.T
    polish=(1-smooth(-.025,.02,py))*smooth(1.56,1.58,pz)*(1-smooth(1.71,1.74,pz))*editable
    cr_distance,_=cKDTree(Q[cr]).query(Q)
    polish*=smooth(0,CONFIG["polish_cranium_fade_mm"]*.001,cr_distance)
    for c,r in [((0,-.08,1.606),(.028,.06,.012)),((0,-.08,1.638),(.017,.06,.013)),
                ((-.032,-.06,1.672),(.021,.06,.012)),((.032,-.06,1.672),(.021,.06,.012))]:
        polish*=1-.85*bell(Q,c,r)
    sculpted=Q.copy()
    hold=CONFIG["chin_hold"]*front*editable*smooth(1.565,1.580,pz)*(1-smooth(1.597,1.616,pz))
    hold*=1-smooth(.025,.048,abs(px))
    for _ in range(CONFIG["polish_steps"]):
        acc=np.zeros_like(Q)
        np.add.at(acc,edges[:,0],Q[edges[:,1]]);np.add.at(acc,edges[:,1],Q[edges[:,0]])
        Q+=(acc/np.maximum(counts[:,None],1)-Q)*polish[:,None]*CONFIG["polish_factor"]
        Q+=(sculpted-Q)*hold[:,None]
    # Keep the final vermilion relief after fairing: smoothing the cheeks must
    # not turn the upper lip back into a painted stripe.
    lx,ly,lz=Q.T;u=lx/(CONFIG["mouth_w"]*.5)
    lip_span=np.maximum(0,1-u*u)**.8
    line=CONFIG["mouth_z"]+.0005*u*u
    top=line+.0028+.0009*np.exp(-((abs(lx)-.0065)/.004)**2)
    lip_surface=(1-smooth(-.025,.005,ly))*editable
    Q[:,1]-=CONFIG["final_upper_roll_mm"]*.001*np.exp(-.5*((lz-top)/.0019)**2)*lip_span*lip_surface
    Q[:,1]-=CONFIG["final_lower_roll_mm"]*.001*np.exp(-.5*((lz-line+.0038)/.0022)**2)*lip_span*lip_surface
    Q[:,1]+=CONFIG["final_mouth_crease_mm"]*.001*np.exp(-.5*((lz-line)/.00085)**2)*lip_span*lip_surface
    Q[~editable] = P[~editable]
    # Scalp may relax, but stays within the shared 2mm donor tolerance.
    delta=Q[cr]-P[cr];scale=np.minimum(1,.0018/np.maximum(np.linalg.norm(delta,axis=1),1e-12))
    Q[cr]=P[cr]+delta*scale[:,None]
    new = Q[inv]
    moved = np.flatnonzero(np.linalg.norm(new-B.P,axis=1)>1e-8)
    return new, moved

def chart_uv(P):
    theta = np.arctan2(P[...,0], CONFIG["chart_y"]-P[...,1])
    z0,z1 = CONFIG["chart_z"]
    w,h = CONFIG["size"]; g=CONFIG["gutter"]
    return np.stack([g/w+(theta/CONFIG["chart_angle"]*.5+.5)*(1-2*g/w),
                     g/h+(P[...,2]-z0)/(z1-z0)*(1-2*g/h)],axis=-1)

def resample_chart(B, P):
    w,h = CONFIG["size"]
    uvall = chart_uv(P[B.F])
    inside = ((uvall > np.array([7/w,7/h])) & (uvall < np.array([1-7/w,1-7/h]))).all((1,2))
    fidx = B.faces("head"); fidx = fidx[inside[fidx]]
    UV = uvall[fidx]
    # Keep the donor chart's sampled pixels, including at the exact boundary.
    donor = np.asarray(Image.open(os.path.join(T.DONOR_DIR,"seraphine_albedo.webp")).convert("RGB"))[::-1]/255.
    col=np.zeros((h,w,3)); pos=np.zeros_like(col); valid=np.zeros((h,w),bool); depth=np.full((h,w),np.inf)
    for fi,uv in zip(fidx,UV):
        q=uv*[w,h]; lo=np.maximum(np.floor(q.min(0)).astype(int),0); hi=np.minimum(np.ceil(q.max(0)).astype(int),[w-1,h-1])
        if (hi<lo).any(): continue
        xx,yy=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
        a,b,c=q;det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(det)<1e-10:continue
        v=((xx-a[0])*(c[1]-a[1])-(yy-a[1])*(c[0]-a[0]))/det
        t=((b[0]-a[0])*(yy-a[1])-(b[1]-a[1])*(xx-a[0]))/det
        bary=np.stack([1-v-t,v,t],-1)
        pp=bary@P[B.F[fi]]; old=bary@B.UV[fi]
        sy=np.clip(old[...,1]*donor.shape[0]-.5,0,donor.shape[0]-1).astype(int)
        sx=np.clip(old[...,0]*donor.shape[1]-.5,0,donor.shape[1]-1).astype(int)
        sl=np.s_[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
        hit=(bary.min(-1)>=-1e-7)&(pp[...,1]<depth[sl])
        col[sl][hit]=donor[sy,sx][hit];pos[sl][hit]=pp[hit];depth[sl][hit]=pp[...,1][hit];valid[sl][hit]=True
    return fidx,UV,col,pos,valid

def paint_face(base, pos, valid):
    cfg=CONFIG;x,y,z=pos.transpose(2,0,1); ax=abs(x)
    col=base.copy(); edge=distance_transform_edt(valid)
    # Sample donor's unpainted forehead/cheek skin, avoiding dark baked features.
    skin_samples=base[valid&(ax>.022)&(ax<.048)&(z>1.687)&(z<1.704)]
    skin=np.median(skin_samples,axis=0) if len(skin_samples) else np.array(cfg["skin_rgb"])/255
    print("skin sample sRGB",skin*255,flush=True)
    clean=np.zeros_like(base)+skin
    clean += (.012*np.cos(x*43)+.007*np.sin(z*176))[...,None]*np.array([1,.8,.6])
    warmth=bell(pos,(0,-.07,1.64),(.075,.09,.045))
    clean += warmth[...,None]*np.array([.009,-.002,-.006])
    bounce=(1-smooth(1.624,1.653,z))*smooth(1.560,1.582,z)*(1-smooth(.034,.064,ax))
    clean+=bounce[...,None]*skin*cfg["lower_skin_lift"]
    blend=smooth(0,22,edge)*cfg["skin_repaint"]
    # Fade to exact donor pixels on chart boundary, including near the nape and hairline.
    col=col*(1-blend[...,None])+clean*blend[...,None]
    def layer(rgb,alpha):
        nonlocal col
        a=np.clip(alpha,0,1)*valid*blend
        c=np.asarray(rgb)/255.
        if c.ndim==1:col=col*(1-a[...,None])+c*a[...,None]
        else:col=col*(1-a[...,None])+c*a[...,None]
    for side in (-1,1):
        # Eye socket wash, subdued lower lid, almond sclera, iris and upper lash.
        dx=side*x-cfg["eye_x"]; dz=z-cfg["eye_z"]-dx*math.tan(math.radians(cfg["eye_tilt"]))
        u=dx/(cfg["eye_w"]*.5); curve=np.maximum(0,1-u*u)**.68
        upper=cfg["eye_h"]*.56*curve; lower=-cfg["eye_h"]*.44*curve
        span=(1-smooth(.98,1.06,abs(u)))
        layer((120,83,65), .22*np.exp(-((dz-.007)/.006)**2)*np.exp(-(u/1.1)**4))
        eye=span*smooth(lower-.0005,lower+.0003,dz)*(1-smooth(upper-.0003,upper+.0005,dz))
        layer((196,192,175),eye)
        layer((148,133,112),eye*.22*np.exp(-((dz-upper+.0010)/.0020)**2))
        ir=np.sqrt((dx+.0005)**2+(dz-.0017)**2)
        iris=1-smooth(.0060,.0065,ir)
        layer((61,43,25),iris*eye)
        layer((137,96,44),(1-smooth(.0051,.0057,ir))*eye)
        angle=np.arctan2(dz-.0017,dx+.0005)
        layer((181,131,63),(.18+.14*np.sin(angle*19))*iris*eye)
        layer((26,24,21),(1-smooth(.0022,.0025,ir))*eye)
        catch=np.exp(-(((dx+.0020)/(cfg["catchlight_mm"]*.001))**2+((dz-.0030)/(cfg["catchlight_mm"]*.001))**2)*2)
        layer((245,234,209),catch*eye*.92)
        layer((111,75,57),np.exp(-((dz-lower+.0004)/.00065)**2)*span*.6)
        lash=np.exp(-((dz-upper-.0002)/(cfg["lash_mm"]*.001))**2)*span
        wing=np.exp(-((dz-(.0016+.30*(dx-.012)))/.0008)**2)*smooth(.010,.014,dx)*(1-smooth(.015,.018,dx))
        layer((48,31,26),np.maximum(lash,wing)*.98)
        # Tapered arch, broader medially, taper outward.
        browz=cfg["eye_z"]+.0125+.0032*np.exp(-((u-.35)/.70)**2)-.0010*np.maximum(u-.45,0)+.0010*u
        thick=.0023*(1-.65*smooth(-.25,1.15,u))
        brow=(1-smooth(thick*.8,thick+ .0005,abs(z-browz)))*(1-smooth(1.,1.2,abs(u)))
        layer((68,42,30),brow*.97)
    # Broken thin rust stripe: deterministic brush variation, no raised material.
    mid=cfg["paint_z"]+.0020*np.exp(-(x/.020)**2)-.0024*smooth(.02,.064,ax)
    rng=np.random.default_rng(cfg["seed"])
    coarse=gaussian_filter(rng.normal(size=valid.shape),sigma=(2.3,5.4))
    coarse/=max(float(coarse.std()),1e-9)
    fine=gaussian_filter(rng.normal(size=valid.shape),sigma=(.5,1.6))
    fine/=max(float(fine.std()),1e-9)
    brush=.00075*np.clip(coarse,-2,2)+.00055*np.sin(x*390+1.2)
    half=cfg["paint_h"]*.5*(1-.24*smooth(.043,.072,ax))
    stripe=1-smooth(half+brush-.0005,half+brush+.0006,abs(z-mid))
    stripe*=1-smooth(.054,.067,ax)
    dry=np.clip(.91+.055*fine,.65,1)
    dry*=1-.40*smooth(.65,1,abs(z-mid)/np.maximum(half,.001))*smooth(.6,1.6,fine)
    # Pigment transmits the skin's plane/value, with a soft dry edge and small
    # gaps through the body of the stroke instead of an opaque plaster ribbon.
    stripe=gaussian_filter(stripe,sigma=.65)
    pigment=col*.20+np.asarray(cfg["paint_rgb"])/255*.80
    opacity=stripe*dry*cfg["paint_opacity"]*(.88+.12*np.clip(coarse,-1,1))
    a=np.clip(opacity,0,1)*valid*blend
    col=col*(1-a[...,None])+pigment*a[...,None]
    # Warm high cheekbone rather than a carved or dark buccal plane.
    for side in (-1,1):
        layer((212,151,113),.22*bell(pos,(side*.046,-.061,1.654),(.016,.035,.008)))
    # Closed lips: shaped Cupid's bow, full lower vermilion and restrained highlight.
    u=x/(cfg["mouth_w"]*.5); t=np.maximum(0,1-u*u); line=cfg["mouth_z"]+.0005*u*u
    top=cfg["lip_upper"]*t**.8+.0010*np.exp(-((ax-.0065)/.0038)**2)-.0007*np.exp(-(x/.0035)**2)
    low=cfg["lip_lower"]*t**.72
    mouth=(1-smooth(.97,1.04,abs(u)))
    upper=mouth*smooth(line-.0002,line+.0003,z)*(1-smooth(line+top-.0003,line+top+.0003,z))
    lower=mouth*(1-smooth(line-.0003,line+.0002,z))*smooth(line-low-.0004,line-low+.0002,z)
    layer((145,65,53),upper*.94);layer((178,88,71),lower*.94)
    layer((220,146,118),.45*np.exp(-((z-line+.0035)/.0014)**2)*np.exp(-(u/.65)**4)*lower)
    layer((194,109,86),.24*np.exp(-((z-line-.0038)/.0012)**2)*np.exp(-(u/.66)**4)*upper)
    layer((100,53,42),.75*np.exp(-((z-line)/.00045)**2)*mouth)
    # Small separated warm nostrils and corners, never one black nose smudge.
    for side in (-1,1):
        layer((112,65,45),.60*bell(pos,(side*.0085,-.088,1.6315),(.0025,.030,.0013)))
        layer((103,53,43),.56*bell(pos,(side*.022,-.078,1.606),(.0024,.030,.0014)))
    layer((204,144,104),.13*bell(pos,(0,-.091,1.649),(.004,.030,.014)))
    return np.clip(col,0,1), {"skin_rgb":(skin*255).round(2).tolist()}

def dihedral(P,F,pid):
    v=pid[F];q=P[F];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    e={};angles=[]
    for i,tri in enumerate(v):
        for a,b in zip(tri,np.roll(tri,-1)):
            key=tuple(sorted((int(a),int(b))))
            if key in e: angles.append(math.degrees(math.acos(float(np.clip(n[i]@n[e[key]],-1,1)))))
            else:e[key]=i
    return float(np.percentile(angles,95)) if angles else 0

def boundary_normals(B, P, fidx, NC):
    """Geometric normals in the face; match existing donor corner normals at the UV boundary.

    This only joins the new chart to the unchanged nape/neck/scalp shading; it adds no facial normal-wrap field.
    """
    inside=np.zeros(len(B.F),bool);inside[fidx]=True
    a=np.unique(B.pos_id[B.F[inside]]);b=np.unique(B.pos_id[B.F[~inside]])
    boundary=np.intersect1d(a,b)
    _,first=np.unique(B.pos_id,return_index=True)
    # Reproduce the team's assembler: outside triangles touching moved vertices
    # get raw area-weighted geometric normals, untouched triangles keep donor N.
    q=P[B.F];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);acc=np.zeros((B.pos_id.max()+1,3))
    for k in range(3):np.add.at(acc,B.pos_id[B.F[:,k]],fn)
    acc/=np.maximum(np.linalg.norm(acc,axis=1,keepdims=True),1e-12)
    raw=acc[B.pos_id[B.F]]
    moved=np.linalg.norm(P-B.P,axis=1)>1e-8
    outer=B.NC.copy();touched=moved[B.F].any(1);outer[touched]=raw[touched]
    target=np.zeros_like(acc);count=np.zeros(len(acc))
    for k in range(3):
        np.add.at(target,B.pos_id[B.F[~inside,k]],outer[~inside,k]);np.add.at(count,B.pos_id[B.F[~inside,k]],1)
    target/=np.maximum(count[:,None],1);target/=np.maximum(np.linalg.norm(target,axis=1,keepdims=True),1e-12)
    distance,nearest=cKDTree(P[first[boundary]]).query(P[B.F[fidx]].reshape(-1,3))
    seam=target[boundary[nearest]].reshape(-1,3,3)
    distance=distance.reshape(-1,3)
    weight=smooth(0,.007,distance)[...,None]
    n=NC[fidx]*weight+seam*(1-weight)
    return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)

def lab_l(rgb):
    c=np.asarray(rgb);c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    yy=c@np.array([.2126,.7152,.0722])
    return 116*np.where(yy>.008856,np.cbrt(yy),7.787*yy+16/116)-16

def form_measurements(B, P):
    p=P[B.verts_of("head")]
    def span(z0,z1,ymax):
        q=p[(p[:,2]>=z0)&(p[:,2]<=z1)&(p[:,1]<ymax)]
        return float(np.ptp(q[:,0]))
    jaw=span(1.581,1.601,-.015);cheek=span(1.638,1.658,-.020)
    return {"eye_w_mm":CONFIG["eye_w"]*1000,"eye_h_mm":CONFIG["eye_h"]*1000,"tilt_deg":CONFIG["eye_tilt"],
            "eye_level_delta_mm":0.0,"eye_measure_method":"analytic painted aperture in donor-frame metres",
            "jaw_over_cheek":jaw/cheek,"jaw_mm":jaw*1000,"cheek_mm":cheek*1000,
            "width_method":"head-surface X extent: jaw z1.581..1.601/y<-.015; cheek z1.638..1.658/y<-.020",
            "mouth_w_mm":CONFIG["mouth_w"]*1000,"lip_upper_mm":CONFIG["lip_upper"]*1000,"lip_lower_mm":CONFIG["lip_lower"]*1000,
            "paint_h_mm":CONFIG["paint_h"]*1000,"paint_target_Lstar":float(lab_l(np.array(CONFIG["paint_rgb"])/255)),
            "sclera_target_Lstar":float(lab_l(np.array([196,192,175])/255)),"paint_roughness":.8}

def crease_mask(center):
    """Narrow crease bands; do not exclude the whole eye/nose/mouth area."""
    x,y,z=center.T;cfg=CONFIG;crease=np.zeros(len(center),bool)
    for side in (-1,1):
        dx=side*x-cfg["eye_x"];dz=z-cfg["eye_z"]-dx*math.tan(math.radians(cfg["eye_tilt"]))
        u=dx/(cfg["eye_w"]*.5);curve=np.maximum(0,1-u*u)**.68
        crease|=(abs(u)<1.1)&((abs(dz-cfg["eye_h"]*.56*curve)<.002)|(abs(dz+cfg["eye_h"]*.44*curve)<.002))
    u=x/(cfg["mouth_w"]*.5);line=cfg["mouth_z"]+.0005*u*u
    top=cfg["lip_upper"]*np.maximum(0,1-u*u)**.8;low=cfg["lip_lower"]*np.maximum(0,1-u*u)**.72
    crease|=(abs(u)<1.08)&((abs(z-line)<.0018)|(abs(z-line-top)<.0015)|(abs(z-line+low)<.0015))
    crease|=(abs(x)>.003)&(abs(x)<.019)&(abs(z-1.633)<.0035)
    return crease

def build():
    start=time.monotonic();os.makedirs(OUT,exist_ok=True);os.makedirs(os.path.join(PART,"tiles"),exist_ok=True)
    D=T.Donor();B=D.mesh["body"];P,moved=build_head(D)
    fidx,UV,base,pos,valid=resample_chart(B,P)
    Image.fromarray(np.uint8(np.clip(base[::-1]*255,0,255))).save(os.path.join(OUT,"donor_resampled.png"))
    painted,report=paint_face(base,pos,valid)
    # Nearest valid pixel dilation across every empty texel prevents mip rims.
    _,inds=distance_transform_edt(~valid,return_indices=True)
    painted[~valid]=painted[tuple(inds[:,~valid])]
    for kind,a in {"albedo":painted,"orm":np.zeros_like(painted)+[1,.80,0],"normal":np.zeros_like(painted)+[.5,.5,1]}.items():
        Image.fromarray(np.uint8(np.clip(a[::-1]*255+.5,0,255))).save(os.path.join(PART,"tiles",f"face_{kind}.png"))
    NC=normals(P,B.F,B.pos_id)
    T.save_edits(PART,vidx=moved,P_new=P[moved],fidx=fidx,UV=UV,N=boundary_normals(B,P,fidx,NC),tile="face",
                 meta={"role":"face","round":25,"method":"Tier A welded upright lower-face planes; post-relaxation bridge/alar/nostril and lip-roll sculpt; scalp-aware polish; continuous area-weighted normals; translucent pigment + painted eyes"})
    T.save_part(PART,"eyes",P=np.zeros((0,3)),F=np.zeros((0,3),int),UV=np.zeros((0,3,2)),N=np.zeros((0,3,3)),
                W=np.zeros((0,1)),bones=["head"],tile="face",meta={"role":"face","mesh":"body","replaces":["eyes"],"notes":"Remove the two inverted floating hidden donor spheres; eyes painted on closed head surface."})
    q=P[B.F[fidx]];area=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1).sum()*.5
    uvpx=UV*np.array(CONFIG["size"]);a=uvpx[:,1]-uvpx[:,0];b=uvpx[:,2]-uvpx[:,0]
    density=float(np.sqrt(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()*.5/area))
    center=q.mean(1);crease=crease_mask(center)
    visible=(abs(center[:,0])<.064)&(center[:,1]<-.035)&(center[:,2]<1.717)
    report.update({"config":CONFIG,"head_tris":len(B.faces("head")),"eyes_tris":0,"face_chart_tris":len(fidx),"chart_fill":float(valid.mean()),"density_px_m":density,"density_x_body":density/700,"dihedral_p95_deg":dihedral(P,B.F[fidx[~crease]],B.pos_id),"max_move_mm":float(np.linalg.norm(P-B.P,axis=1).max()*1000),"cranium_max_mm":float(np.linalg.norm((P-B.P)[D.cranium_vertices()],axis=1).max()*1000),"seconds":time.monotonic()-start})
    report["chart_dihedral_p95_deg"]=report["dihedral_p95_deg"]
    report["dihedral_p95_deg"]=dihedral(P,B.F[fidx[visible&~crease]],B.pos_id)
    report["dihedral_scope"]="visible front face, abs(X)<64mm, Y<-35mm,Z<1.717; narrow 1.5-2mm lid/lip crease bands and 7mm nostril band excluded; ears/scalp separately in chart_dihedral"
    report["dihedral_face_tri_count"]=int((visible&~crease).sum())
    report["dihedral_excluded_crease_tris"]=int((visible&crease).sum())
    report["measures"]=form_measurements(B,P)
    report["seam_max_delta_Lstar"]=float(np.abs(lab_l(base)-lab_l(painted))[valid&(distance_transform_edt(valid)<=1.5)].max())
    T.save_json(os.path.join(OUT,"measurements.json"),report)
    print(json.dumps(report,indent=2));T.check_part(PART)

if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--preview",action="store_true");parser.add_argument("--fast",action="store_true");parser.add_argument("--release",action="store_true");parser.parse_args();build()
