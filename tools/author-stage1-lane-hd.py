"""Original deterministic HD clay field (F1 lane re-sculpt, hd-r34 fix round). No Low files or reference pixels are read.

Run using Python with numpy/Pillow/scipy. PNG masters are intermediate only; §9 KTX2 encoding happens after Blender
exports. Row zero = minimum world Z; UV V is reversed. +z is toward the game camera (the bottom of the screen).

F1 (board r1 fix): C2's two x-monotone wheel routes stayed within ±0.5 m of z = -1.2 / +1.4 over the whole lane, which the
grazing game camera (31 px per metre of z) compressed into two lines at the same screen height on every screen; their
+4.8 cm proud shoulders and the ash dust on every lip were the pale lines. The rut network is now a set of hand-authored
PATHS per screen (arc-length splines: cart pairs with a 1.55 m gauge, single tracks) that curve across metres of z, fork,
cross, braid, fade out or end in churn. Troughs are cuts (dark damp floor, gentle far wall, steep near wall, cavity on
floor and near wall); shoulders are low and broken; the lip dust is gone; ash is warm grey with dark fringes and soot.
"""
from pathlib import Path
import argparse
import json
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import CubicSpline
from scipy.spatial import Delaunay, cKDTree

ROOT = Path(__file__).resolve().parents[1]
CONFIG = dict(seed=34103, size=(8192, 2048), origin=(-20., -16.), span=(96., 24.),
              belt=(-2.6, 2.6), relief=(-.079, .049), edge_feather=.5,
              soil_rgb=(.053328, .0506616, .0453288),
              # warm neutral ash (linear luma .1963 < C2's .2467) and the dirty thin-ash fringe tone
              ash_rgb=(.205, .196, .172), dirty_ash_rgb=(.105, .097, .085),
              panels='progress/shots/hd-stage1/F1',
              huts=[(-9.5,-9.8,5.2),(4.8,-10.4,5.6),(17.8,-8.4,5.4),
                    (28.2,-12.8,6.),(42.2,-9.4,5.2),(55.8,-11.9,5.8),(68.5,-9.8,5.4)],
              rocks=[(-1.8,4.5,.68),(11.5,4.6,.56),(24.4,4.7,.74),(38.5,4.6,.62),
                     (52.5,4.4,.7),(9.,-5.7,.8),(31.,-5.9,.9),(47.,-5.6,.78)],
              # Rut network. pts are world (x, z) in increasing x; kind pair (two wheels at ±gauge/2 along the path
              # normal) or single; depth = floor cut (m); floor = floor half width (m); wheel = depth factors (far, near);
              # ramps = fade-in / fade-out lengths (m); ends = start / end treatment ('fade' | 'churn' | 'edge');
              # age < 1 = older, partly filled track (shallower, fewer shoulders).
              paths=[
                # s0: the cart pair comes in at the FRONT, swings to the back, then the carts split around a puddle at
                # x 8.6: the older pair A keeps to the back verge, the newer pair A2 forks toward the front (its far
                # wheel braids across A's near wheel) and fades before screen 1.
                dict(name='A', kind='pair', gauge=1.55, depth=.076, floor=.10, wheel=(1.0,.82), age=1.0,
                     pts=[(-9,1.4),(-6,1.55),(-3,1.35),(0,.55),(2.5,-.55),(4.5,-1.2),(6.5,-1.7),(8.5,-2.0),(10.5,-1.95),
                          (12.5,-1.5),(14.5,-.8),(15.8,-.4)], ramps=(2.0,3.0), ends=('edge','fade')),
                dict(name='A2', kind='pair', gauge=1.55, depth=.068, floor=.095, wheel=(.9,1.0), age=.78,
                     pts=[(4.0,-1.1),(6.0,-.6),(8.0,.3),(10.0,.6),(12.0,.75),(14.0,1.2),(16.0,1.7)], ramps=(1.6,2.6),
                     ends=('fade','fade')),
                # s1: the delivery cart ran diagonally from the front-right to the gutted hut's apron and ENDED there
                # (churn + a stuck-wheel pit); a single barrow wheel crosses the lane the other way.
                dict(name='C', kind='pair', gauge=1.55, depth=.078, floor=.10, wheel=(.84,1.0), age=1.0,
                     pts=[(18.0,-2.75),(18.9,-2.2),(20.2,-1.35),(21.8,-.35),(23.5,.9),(26.0,1.6),(28.5,2.0),(31.5,2.3),
                          (34.5,2.4)], ramps=(.45,3.5), ends=('churn','fade')),
                dict(name='D', kind='single', depth=.048, floor=.065, wheel=(1.0,1.0), age=.85,
                     pts=[(16.0,2.3),(18.5,1.9),(21.0,1.1),(23.5,0.0),(26.0,-1.1),(28.5,-1.9),(30.5,-2.35)], ramps=(2.0,2.5),
                     ends=('fade','fade')),
                # s2: a fresh pair E sweeps from the front-left to the back-right; an older pair F braids across it
                # (an X at x 44.4) and ends in churn near the front edge of the frame.
                dict(name='E', kind='pair', gauge=1.55, depth=.078, floor=.10, wheel=(1.0,.84), age=1.0,
                     pts=[(33.5,1.6),(36.5,1.9),(39.5,1.7),(42.0,1.1),(44.5,.2),(46.5,-.7),(48.5,-1.5),(51.0,-2.1),
                          (54.0,-2.3),(56.5,-2.2)], ramps=(2.5,3.0), ends=('fade','fade')),
                dict(name='F', kind='pair', gauge=1.55, depth=.064, floor=.095, wheel=(.9,1.0), age=.7,
                     pts=[(35.0,-2.3),(37.5,-2.25),(40.0,-1.8),(42.5,-1.0),(44.5,-.1),(46.0,.8),(47.3,1.7),(48.0,2.25)],
                     ramps=(2.0,.45), ends=('fade','churn')),
              ],
              # churn patches: (x, z, rx, rz, heading) where a cart stood / bogged; the pit lies along the heading
              churn=[(17.55,-3.05,1.05,.75,-.55),(48.35,2.5,.9,.6,1.05)],
              # relief basins (a rut low widens) and dim pools, both as (track, x, rx, rz); track = path name + wheel
              # ('A/far', 'D') or a free world point ('@', x, z, rx, rz). 2 / 3 / 2 per screen.
              relief_basins=[('A/far',2.6,.40,.20),('A2/near',12.6,.39,.19),('C/far',21.4,.38,.20),('D',24.6,.41,.20),
                             ('C/near',29.6,.39,.18),('E/near',40.8,.40,.20),('F/far',46.2,.41,.20)],
              pools=[('A/far',1.0,.40,.30),('@',8.6,-.78,.44,.32),('C/far',20.3,.39,.30),('D',26.9,.40,.30),
                     ('C/near',27.1,.40,.30),('E/far',39.4,.40,.30),('F/near',47.4,.40,.30)])


def smooth(a, b, v):
    t = np.clip((v-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def jsnoise(x, z, seed):
    def h(i, j):
        n = (i.astype(np.int64)*374761393 + j.astype(np.int64)*668265263 + seed*982451653).astype(np.uint32)
        n = ((n ^ (n >> 13)).astype(np.uint64)*1274126177).astype(np.uint32)
        return (n ^ (n >> 16)).astype(np.float64)/4294967296
    x = np.asarray(x, np.float64); z = np.asarray(z, np.float64)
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


def noise1d(s, scale, seed, phase=0.0):
    """Smooth 0..1 value noise along an arc length (metres)."""
    return jsnoise(np.asarray(s)/scale+phase, np.full(np.shape(s), .37), seed)


class Track:
    """One wheel track: a dense polyline (1 cm) with tangents, normals (toward +z) and arc length."""
    def __init__(self, name, P, spec, wheel_factor, side):
        self.name=name; self.spec=spec; self.wheel_factor=wheel_factor; self.side=side
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
        keep=np.r_[True,np.diff(d)>1e-6]; P=P[keep]; d=d[keep]
        self.P=P.astype(np.float64); self.s=d; self.L=float(d[-1])
        t=np.gradient(self.P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)
        n=np.c_[-t[:,1],t[:,0]]
        n[n[:,1]<0]*=-1                       # normals point toward +z (the camera side)
        self.T=t; self.N=n; self.tree=cKDTree(self.P)
        self.seed=CONFIG['seed']+sum(map(ord,name))*7

    def window(self, x, z, margin):
        xa,za=self.P.min(0)-margin; xb,zb=self.P.max(0)+margin
        ia=max(0,int(np.searchsorted(x,xa))); ib=min(len(x),int(np.searchsorted(x,xb))+1)
        ja=max(0,int(np.searchsorted(z,za))); jb=min(len(z),int(np.searchsorted(z,zb))+1)
        return (slice(ja,jb),slice(ia,ib))

    def query(self, X, Z):
        pts=np.c_[X.ravel(),Z.ravel()]
        dist,idx=self.tree.query(pts,workers=-1)
        rel=pts-self.P[idx]
        d=np.einsum('ij,ij->i',rel,self.N[idx])
        return d.reshape(X.shape), self.s[idx].reshape(X.shape), idx.reshape(X.shape)

    def strength(self, s):
        sp=self.spec; rin,rout=sp['ramps']; e0,e1=sp['ends']
        k=np.ones_like(s)
        k*=smooth(0,rin,s) if e0!='edge' else smooth(0,.6,s)
        k*=(1-smooth(self.L-rout,self.L,s)) if e1!='edge' else (1-smooth(self.L-.6,self.L,s))
        # wear: metre-scale drop-outs (filled / collapsed stretches) so no trough or wall runs unbroken for long
        w=noise1d(s,1.7,self.seed+1,.3*self.side)
        k*=1-.80*smooth(.60,.70,w)
        return k*sp['age']

    def at_x(self, x):
        i=int(np.argmin(np.abs(self.P[:,0]-x))); return float(self.P[i,0]),float(self.P[i,1]),i


def build_tracks():
    tracks=[]; paths={}
    for sp in CONFIG['paths']:
        pts=np.asarray(sp['pts'],np.float64)
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]
        cs=CubicSpline(d,pts,bc_type='natural')
        ss=np.arange(0,d[-1],.01); C=cs(ss)
        t=cs(ss,1); t/=np.linalg.norm(t,axis=1,keepdims=True); n=np.c_[-t[:,1],t[:,0]]; n[n[:,1]<0]*=-1
        paths[sp['name']]=dict(C=C,n=n,spec=sp)
        if sp['kind']=='pair':
            g=sp['gauge']/2
            tracks.append(Track(sp['name']+'/far',C-n*g,sp,sp['wheel'][0],-1))
            tracks.append(Track(sp['name']+'/near',C+n*g,sp,sp['wheel'][1],+1))
        else:
            tracks.append(Track(sp['name'],C,sp,sp['wheel'][0],0))
    return tracks,paths


def resolve_station(tracks, st):
    if st[0]=='@': return float(st[1]),float(st[2]),float(st[3]),float(st[4])
    name,x,rx,rz=st; tr=[t for t in tracks if t.name==name][0]; cx,cz,_=tr.at_x(x)
    return cx,cz,rx,rz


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
    macro=noise(96,24); medium=noise(520,130); grain=noise(2300,575); ripple=noise(1100,275)
    quiet=(1-smooth(.5,1.0,np.abs(Z)))                      # the fighters' centre band: shallower cuts, fewer clods
    micro=((medium-.5)*.010+(grain-.5)*.003)*(1-quiet*.8*.65)
    relief=np.zeros((H,W),np.float32)
    trough=np.zeros_like(relief); nearwall=np.zeros_like(relief); farwall=np.zeros_like(relief)
    shoulder=np.zeros_like(relief)
    tracks,paths=build_tracks()
    trough_profiles=[]
    for tr in tracks:
        sp=tr.spec; s_=tr.window(x,z,.9); Xw=X[s_]; Zw=Z[s_]
        d,s,_=tr.query(Xw,Zw)
        d=d+(medium[s_]-.5)*.022+(grain[s_]-.5)*.004        # ragged edges, never a drawn line
        k=tr.strength(s)*(1-.42*quiet[s_])
        wf=sp['floor']+.012*np.sin(s*1.1+tr.side)+.010*(macro[s_]-.5)
        # far wall (away from the camera) is the long, lit wall; it collapses to a gentler slope in stretches so the
        # lit band breaks; the near wall is a steep cut the camera barely sees.
        collapse=smooth(.48,.68,noise1d(s,1.6,tr.seed+2,.7))
        far_w=.12+.13*collapse; near_w=.07+.03*collapse
        dn=np.where(d<0,(-d-wf)/far_w,(d-wf)/near_w)
        dnc=np.clip(dn,0,1)
        cut=1-(dnc*.6+smooth(0,1,dnc)*.4)                      # mostly planar walls with a little rounding
        depth=sp['depth']*tr.wheel_factor*(1-.22*collapse)
        floor_var=(medium[s_]-.5)*.014*(cut>.95)
        relief[s_]-= (depth*cut-floor_var)*k
        wallgrad=np.clip(cut*(1-cut)*4,0,1)*k
        nearwall[s_]=np.maximum(nearwall[s_],wallgrad*(d>0))
        farwall[s_]=np.maximum(farwall[s_],wallgrad*(d<0))
        trough[s_]=np.maximum(trough[s_],cut*k/ max(sp['age'],.5))
        # low broken shoulders: short gated segments, different on each side, never a continuous berm
        for sign,h,ph in [(-1,.022,.1),(1,.016,.9)]:
            gate=smooth(.50,.60,noise1d(s,.85,tr.seed+3+sign,ph))*(1-collapse*.6)
            pos=wf+(far_w if sign<0 else near_w)+.045
            m=np.exp(-((sign*d-pos)/.075)**2)*gate*k*(.75+.35*medium[s_])*sp['age']
            relief[s_]+=m*h; shoulder[s_]=np.maximum(shoulder[s_],m)
        # audit: half-depth width at nine stations
        for q in np.linspace(.12,.88,9):
            i=int(q*(len(tr.s)-1)); p=tr.P[i]; n=tr.N[i]
            offs=np.linspace(-.6,.6,241); pts=p+n*offs[:,None]
            r=map_coordinates(relief,[(pts[:,1]-z[0])*px,(pts[:,0]-x[0])*px],order=1,mode='nearest')
            lo=r.min(); hi=np.median(np.r_[r[:20],r[-20:]])
            if hi-lo>.03:
                half=lo+(hi-lo)*.5; w=np.sum(r<half)*(offs[1]-offs[0])
                trough_profiles.append(dict(track=tr.name,x=float(p[0]),z=float(p[1]),depth_cm=float((hi-lo)*100),half_depth_width_cm=float(w*100)))
    # churn where a cart stood or bogged: dense clods, hoof hollows and one stuck-wheel pit along the heading
    churn=np.zeros_like(relief)
    def patch(cx,cz,R):
        ix=int((cx-X0)*px); iz=int((cz-Z0)*px); r=max(2,int(R*px)+2)
        xa,xb=max(0,ix-r),min(W,ix+r+1); ya,yb=max(0,iz-r),min(H,iz+r+1)
        return (slice(ya,yb),slice(xa,xb))
    for cx,cz,rx,rz,ang in CONFIG['churn']:
        s_=patch(cx,cz,max(rx,rz)*1.3); dx=X[s_]-cx; dz=Z[s_]-cz
        m=1-smooth(.55,1.15,(dx/rx)**2+(dz/rz)**2+(medium[s_]-.5)*.5)
        churn[s_]=np.maximum(churn[s_],m)
        # the pit: an elongated hollow with a broken thrown-up rim ahead of it
        u=dx*math.cos(ang)+dz*math.sin(ang); v=-dx*math.sin(ang)+dz*math.cos(ang)
        pit=1-smooth(.6,1.1,(u/.30)**2+(v/.17)**2)
        rim=np.exp(-(((u-.42)/.14)**2+(v/.26)**2))*smooth(.45,.6,medium[s_])
        relief[s_]=relief[s_]*(1-pit)+np.minimum(relief[s_],-.072)*pit+rim*.028*(1-pit)
        for j in range(int(26*rx*rz*4)):
            hx=cx+float(rng.normal(0,rx*.5)); hz=cz+float(rng.normal(0,rz*.5))
            sh=patch(hx,hz,.16); ddx=X[sh]-hx; ddz=Z[sh]-hz; a=float(rng.uniform(0,math.pi))
            uu=ddx*math.cos(a)+ddz*math.sin(a); vv=-ddx*math.sin(a)+ddz*math.cos(a)
            hol=1-smooth(.5,1.05,(uu/.11)**2+(vv/.07)**2)
            relief[sh]-=hol*float(rng.uniform(.012,.03))*m[sh[0].start-s_[0].start:sh[0].stop-s_[0].start,
                                                           sh[1].start-s_[1].start:sh[1].stop-s_[1].start] if False else hol*float(rng.uniform(.010,.026))
    trough=np.maximum(trough,churn*.55)
    # ---- ash: lee pockets, verge tongues; warm grey with body, never a lip dust line
    ash=np.zeros_like(relief)
    obstacles=[(hx,hz+2.1,hw*.32,.5) for hx,hz,hw in CONFIG['huts']]
    obstacles += [(rx,rz,rs*1.3,.22+rs*.18) for rx,rz,rs in CONFIG['rocks']]
    obstacles += [(10.6,-4.3,.7,.26),(21,-4.4,.6,.24),(38,-5.2,.8,.30),
                  (52,4.2,.65,.25),(-6,-5.5,.55,.23),(29,4.8,.8,.3)]
    for cx,cz,rx,rz in obstacles:
        dx=X-cx-.4; dz=Z-cz-.14
        tail=np.maximum(dx,0)
        d=(dx/(rx+tail*.7))**2+((dz-tail*.12)/(rz+tail*.07))**2
        m=(1-smooth(.35,1.45,d+(medium-.5)*.7))*np.exp(-tail/(rx*1.4))
        ash=np.maximum(ash,m*(.80+.20*macro))
    # Asymmetric tapering tongues at the lane edges, feathered wide; a few thin dirty smears reach the crown.
    # (x, z, length, breadth, slope, amplitude): edge drifts are short lobes (<= 1.3 m), tilted, at a different z and
    # size on every screen (no two at the same screen height); the thin low-amplitude ones are dirty smears on the crown;
    # the small in-belt drifts (0.5-0.9 m) sit in the lee of shoulders and clods and give the mud its ash identity.
    tongues=[(-2.6,-3.0,1.1,.45,.22,1.0),(-1.3,-3.1,.8,.35,-.15,.9),(5.4,-2.45,1.0,.42,.3,.95),(9.8,-1.95,.6,.28,.1,.8),
             (1.2,2.9,1.2,.5,-.25,1.0),(2.6,3.15,.8,.35,.1,.9),(11.0,1.75,1.0,.38,-.3,.85),
             (18.3,-2.9,1.3,.6,.28,1.0),(20.6,-2.6,.7,.32,-.1,.85),(27.0,-1.9,.9,.4,.2,.9),(16.5,2.5,.9,.38,-.2,.9),
             (23.4,3.0,1.2,.5,-.3,1.0),(24.9,3.25,.8,.35,.15,.9),(30.5,2.1,1.0,.45,-.35,.9),
             (36.3,-2.85,1.0,.42,.32,.95),(40.2,-2.25,.6,.28,-.1,.85),(46.5,-2.3,.9,.4,.2,.85),(40.5,2.0,1.0,.42,-.28,.9),
             (49.5,2.9,1.3,.55,-.25,1.0),(51.0,3.2,.8,.35,.1,.9),(53.5,2.3,1.0,.45,-.3,.9),(-7.5,2.4,1.1,.45,-.2,.9),
             (58.5,-2.4,1.2,.45,.2,.9),
             (1.6,.03,1.4,.22,-.10,.6),(25.1,.12,1.6,.23,.12,.55),
             (40.1,.05,1.25,.22,-.16,.55),(12.2,-.9,1.1,.2,.14,.55),
             (6.9,1.1,1.0,.2,.1,.5),(30.2,-1.4,1.3,.22,-.1,.5),(49.0,-.4,1.1,.2,.12,.5),
             (-3.6,-1.1,.7,.3,.2,.85),(0.4,1.9,.6,.28,-.3,.8),(3.1,-2.2,.8,.3,.15,.85),(5.6,.9,.55,.25,.3,.75),
             (9.7,1.5,.7,.3,-.2,.85),(12.9,-1.75,.6,.28,.25,.8),
             (16.8,-1.3,.7,.3,.2,.85),(20.8,1.75,.6,.28,-.3,.8),(22.6,-2.1,.8,.32,.15,.85),(25.8,-.9,.55,.25,.3,.75),
             (28.4,1.1,.7,.3,-.25,.85),(31.6,-2.15,.6,.28,.2,.8),
             (36.2,.6,.7,.3,.25,.85),(39.4,-1.25,.6,.28,-.2,.8),(42.4,2.15,.8,.32,.15,.85),(45.3,1.6,.55,.25,-.3,.75),
             (47.9,-1.7,.7,.3,.2,.85),(51.3,-.5,.6,.28,-.25,.8)]
    for cx,cz,L,B,slope,amp in tongues:
        dx=X-cx;dz=Z-cz-dx*slope-.10*np.sin(dx*1.8+cx)
        taper=np.clip(1-dx/(L*2.1),.20,1.35)
        r=(dx/(L*1.12))**2+(dz/(B*1.40*taper))**2+(medium-.5)*1.15+(grain-.5)*.35
        m=(1-smooth(.30,1.35,r))*(.82+.16*macro)*amp
        ash=np.maximum(ash,m)
    ash*=.85+.15*grain
    ash*=.80+.20*ripple
    ash*=1-trough*.94
    ash*=1-churn*.6
    # ---- clods: disconnected elongated lumps along the tracks' shoulders and walls, grouped at the margins
    clods=np.zeros_like(relief)
    debris=np.zeros_like(relief);pebbles=np.zeros_like(relief)
    mesh_seeds=[]
    track_len=np.array([t.L for t in tracks]); track_p=track_len/track_len.sum()
    for i in range(26000):
        inash=False
        if i<9000:
            tr=tracks[int(rng.choice(len(tracks),p=track_p))]
            j=int(rng.uniform(0,len(tr.P)-1)); off=float(rng.choice([-1,1]))*float(rng.uniform(.16,.50))
            cx=float(tr.P[j,0]+tr.N[j,0]*off); cz=float(tr.P[j,1]+tr.N[j,1]*off)
            if not (-19.4<cx<75.4): continue
        else:
            cx=float(rng.uniform(-19.4,75.4)); cz=float(rng.uniform(-6.7,6.6))
            inash=ash[min(H-1,int((cz-Z0)*px)),min(W-1,int((cx-X0)*px))]>.4
            if abs(cz)<.55 and rng.random()<.92 and not inash: continue
            if abs(cz)<2.6 and rng.random()<.50 and not 16<cx<22 and not inash: continue
        cluster=.5+.35*math.sin(cx*1.12+cz*2.5)+.15*math.sin(cx*.47-cz*3.2)
        if i>=9000 and rng.random()>cluster and not inash:continue
        L=float(rng.uniform(.045,.23));b=float(rng.uniform(.025,.105));a=float(rng.uniform(-3.14,3.14))
        s_=patch(cx,cz,L*1.4); dx=X[s_]-cx; dz=Z[s_]-cz
        u=(dx*math.cos(a)+dz*math.sin(a))/L;v=(-dx*math.sin(a)+dz*math.cos(a))/b
        m=np.maximum(0,1-np.maximum(np.abs(u+v*.32),np.abs(v-u*.12)))
        height=float(rng.uniform(.008,.035));clods[s_]+=m*height
        if i%7==0 and abs(cz)>1.8:
            pebbles[s_]=np.maximum(pebbles[s_],m)
        if i%5==0 and -3<cx<56 and abs(cz)>1.5:
            mesh_seeds.extend([(cx,cz),(cx-L*.72*math.cos(a),cz-L*.72*math.sin(a)),
                               (cx+L*.72*math.cos(a),cz+L*.72*math.sin(a)),
                               (cx-b*.8*math.sin(a),cz+b*.8*math.cos(a))])
    # dense clods in the churn patches
    for cx,cz,rx,rz,ang in CONFIG['churn']:
        for j in range(520):
            hx=cx+float(rng.normal(0,rx*.55)); hz=cz+float(rng.normal(0,rz*.55))
            L=float(rng.uniform(.05,.18));b=float(rng.uniform(.03,.09));a=float(rng.uniform(-3.14,3.14))
            s_=patch(hx,hz,L*1.4); dx=X[s_]-hx; dz=Z[s_]-hz
            u=(dx*math.cos(a)+dz*math.sin(a))/L;v=(-dx*math.sin(a)+dz*math.cos(a))/b
            m=np.maximum(0,1-np.maximum(np.abs(u+v*.32),np.abs(v-u*.12)))
            clods[s_]+=m*float(rng.uniform(.010,.034))
            if j%4==0: mesh_seeds.append((hx,hz))
    # Short angular char/reed fragments collect in pockets and along the verge; soot specks inside the ash.
    for i in range(4300):
        cx=float(rng.uniform(-19,75));cz=float(rng.uniform(-6,6))
        if abs(cz)<1.9 or rng.random()>.55+.4*math.sin(cx*.91+cz*1.3):continue
        L=float(rng.uniform(.05,.26));B=float(rng.uniform(.008,.022));a=float(rng.uniform(-math.pi,math.pi))
        s_=patch(cx,cz,L*1.4);dx=X[s_]-cx;dz=Z[s_]-cz
        u=(dx*math.cos(a)+dz*math.sin(a))/L;v=(-dx*math.sin(a)+dz*math.cos(a))/B
        m=1-smooth(.65,1.05,np.maximum(np.abs(u),np.abs(v+u*.16)))
        debris[s_]=np.where(m>np.abs(debris[s_]),m*(1 if i%3 else -.65),debris[s_])
        clods[s_]+=m*.008
    micro+=clods*(1-trough*.5)
    # ash sits in the hollows between clods: clod tops poke through it (broken, feathered edges)
    clodtop=smooth(.012,.03,clods)
    ash*=1-clodtop*.75
    core=smooth(.42,.95,ash); fringe=smooth(.06,.50,ash)*(1-core)
    micro+=ash*(.006+.006*medium)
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
            s_=patch(cx,cz,.25);dx=X[s_]-cx;dz=Z[s_]-cz
            u=dx*math.cos(angle)+dz*math.sin(angle);v=-dx*math.sin(angle)+dz*math.cos(angle)
            sole=((u-.025)/.145)**4+(v/.060)**4
            heel=((u+.12)/.043)**4+(v/.052)**4
            m=1-smooth(.5,1.05,np.minimum(sole,heel))
            foot[s_]=np.maximum(foot[s_],m)
    micro-=foot*.022;ash*=1-foot*.92
    core*=1-foot*.92; fringe*=1-foot*.5
    # A cross-lane compacted path into the gutted-hut apron; the centre stays quiet.
    crossing=np.exp(-((X-(20.9-.38*Z))/.42)**4)*(1-smooth(-5,-6,Z))
    micro*=1-crossing*.15
    relief+=micro
    # ash drifts have body: a 1-3 cm mound where the ash is thick, thinner where wheels ran
    relief+=core*(.010+.016*macro)*(1-trough)
    wet=np.zeros_like(relief)
    for st in CONFIG['relief_basins']:
        cx,cz,rx,rz=resolve_station(tracks,st);s_=patch(cx,cz,rx*1.3);dx=X[s_]-cx;dz=Z[s_]-cz
        r=(dx/rx)**2+(dz/rz)**2+(medium[s_]-.5)*.28
        m=(1-smooth(.60,1,r))
        relief[s_]=relief[s_]*(1-m)+np.minimum(relief[s_],-.059)*m
    # The game camera is grazing: a 12cm lip hides a 25cm floor completely. Open real 60cm-wide basins and taper the
    # shoulders away around each pool so its flat surface is actually visible.
    pool_pts=[]
    for st in CONFIG['pools']:
        cx,cz,rx,rz=resolve_station(tracks,st); pool_pts.append((cx,cz,rx,rz))
        s_=patch(cx,cz,max(rx+.15,rz+.15)*1.15);dx=X[s_]-cx;dz=Z[s_]-cz
        basin=(dx/(rx+.15))**2+(dz/(rz+.15))**2
        opening=1-smooth(.54,1.20,basin)
        relief[s_]=np.clip(relief[s_],-.079,.049)*(1-opening)-.056*opening
        r=(dx/rx)**2+(dz/rz)**2+(medium[s_]-.5)*.28
        m=(1-smooth(.60,1,r))
        wet[s_]=np.maximum(wet[s_],m)
    # Damp rut floors, dry crowns and ash; seven sky-tinted pools remain dim.
    rough=np.clip(.95-.025*medium-.30*trough-.34*wet-.10*churn,.57,.98)
    rough=rough*(1-ash*.7)+.97*ash*.7
    crevice=np.clip((gaussian_filter(clods,1.25)-clods)*100,0,1)
    hollow=np.clip((gaussian_filter(relief,3.0)-relief)*60,0,1)*churn
    # the cut read: dark damp floor and a shadowed near wall; the far wall keeps its full value (lit by the key)
    ao=np.clip(1-.46*trough-.26*nearwall-.22*foot-.24*crack-.32*crevice-.30*hollow,.40,1)
    ao=ao*(1-wet*.85)+.88*wet*.85
    field=smooth(2.2,5.5,np.abs(Z))
    # Neutral clay pigment is calibrated against Low soil-only camera boxes (C2). Verge channels unchanged (D2 gains).
    base=np.array(CONFIG['soil_rgb'],np.float32)[None,None,:]*(.79+.36*macro)[...,None]
    base*=((.69+.35*medium+.24*grain)*(1-field*.25)*(1-trough*.36)*(1-nearwall*.14))[...,None]
    base*=((1-crack*.19)*(1-foot*.16))[...,None]
    # ash: a dirty thin fringe, a warm grey core, soot specks; never above C2's ash value
    ac=np.array(CONFIG['ash_rgb'],np.float32)[None,None,:]*(.80+.26*medium)[...,None]
    dirty=np.array(CONFIG['dirty_ash_rgb'],np.float32)[None,None,:]*(.85+.3*medium)[...,None]
    base=base*(1-core-fringe)[...,None]+ac*core[...,None]+dirty*fringe[...,None]
    speck=smooth(.88,.95,grain)*smooth(.42,.6,medium)*core
    base*=(1-speck*.72)[...,None]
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
    # Geometry holds macro relief. Tangent normal carries only sub-mesh relief (keeps the 4-15 cm clods).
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
    np.save(out/'lane_height.npy',relief)
    Image.fromarray(np.uint16(np.clip((relief+.20)/.35,0,1)*65535)).save(out/'lane_height_u16.png')
    np.save(out/'lane_x.npy',x);np.save(out/'lane_z.npy',z)
    belt=(z>=-2.6)&(z<=2.6)
    br=relief[belt]
    assert float(br.min())>=-.0800001 and float(br.max())<=.0500001
    lum=base[...,0]*.2126+base[...,1]*.7152+base[...,2]*.0722
    ashsel=ash>.45
    meta=dict(revision='hd-r34-F1-lane-resculpt',seed=CONFIG['seed'],size=[W,H],origin=[X0,Z0],span=[SX,SZ],
              texelsPerMetre=px,donorTexelsPerMetre=4096/96,
              belt_relief_cm=[float(br.min()*100),float(br.max()*100)],
              all_relief_cm=[float(relief.min()*100),float(relief.max()*100)],
              ash_coverage_pct={str(s):float(np.mean(ash[belt][:,(x>=a)&(x<b)]>.45)*100)
                                for s,(a,b) in enumerate([(-3,16),(16,36),(36,56)])},
              ash_core_coverage_pct={str(s):float(np.mean(core[belt][:,(x>=a)&(x<b)]>.5)*100)
                                for s,(a,b) in enumerate([(-3,16),(16,36),(36,56)])},
              ash_coverage_definition='fraction of belt z=-2.6..2.6 with ash material weight >0.45',
              ash_mean_linear_luma=float(lum[ashsel].mean()) if ashsel.any() else None,
              soil_mean_linear_luma_belt=float(lum[belt][(ash[belt]<.1)&(wet[belt]<.1)].mean()),
              tracks=[dict(name=t.name,length_m=t.L,depth_m=t.spec['depth']*t.wheel_factor,age=t.spec['age'],
                           ends=list(t.spec['ends'])) for t in tracks],
              trough_profiles=trough_profiles,
              puddles=[dict(x=cx,z=cz,screen=0 if cx<16 else 1 if cx<36 else 2,authored_diameter_m=[2*rx,2*rz]) for cx,cz,rx,rz in pool_pts],
              churn=CONFIG['churn'],
              cracks='1150 independent open polylines; no cells/Voronoi/distance tessellation',
              maps=dict(albedo='sRGB pigment + cavity AO; no direct illumination',normal='linear OpenGL tangent RGB; residual fine relief',
                        orm='linear R cavity AO, G roughness (dry ~.94, damp trough .62-.70, pools >=.57), B metal=0',
                        ash_wetness='linear R ash, G puddles/wetness, B unused (master only)',
                        height='float32 metres; u16 maps -0.20..+0.15m'),
              uv='U=(x+20)/96; V=1-(z+16)/24; image top row is world z=-16')
    (out/'field-audit.json').write_text(json.dumps(meta,indent=2))
    print('[lane-hd] field complete',json.dumps({k:meta[k] for k in ['size','belt_relief_cm','all_relief_cm','ash_coverage_pct','ash_mean_linear_luma']}),flush=True)
    np.save(out/'lane_detail_seeds.npy',np.asarray(mesh_seeds,dtype=np.float32))
    build_mesh(out,relief,x,z,fast,tracks,pool_pts)
    preview_field(out,srgb,relief,ao,x,z,tracks)
    camera_preview(out,base,relief,x,z)
    return meta


def sample_field(a,x,z,pxs,pzs):
    return map_coordinates(a,[(pzs-z[0])/(z[1]-z[0]),(pxs-x[0])/(x[1]-x[0])],order=1,mode='nearest')


def build_mesh(out,relief,x,z,fast,tracks,pool_pts):
    # Coarse centre/far rows plus narrow full-resolution strips along every wheel track (normal offsets).
    pts=[]
    xx=np.arange(-20,76.001,.24)
    zz=np.r_[np.arange(-16,-4,.65),np.arange(-4,4.001,.23),np.arange(4.3,8,.55),8]
    X,Z=np.meshgrid(xx,zz);pts.append(np.c_[X.ravel(),Z.ravel()])
    along=8 if fast else 5                                  # 1 cm samples → 8 / 5 cm along the track
    offsets=np.arange(-.50,.501,.060 if fast else .035)
    for tr in tracks:
        P=tr.P[::along];N=tr.N[::along]
        pts.append((P[:,None,:]+N[:,None,:]*offsets[None,:,None]).reshape(-1,2))
    # churn patches and pool openings: dense local grids
    for cx,cz,rx,rz,ang in CONFIG['churn']:
        st=.09 if fast else .045
        xx=np.arange(cx-rx*1.3,cx+rx*1.3,st);zz=np.arange(cz-rz*1.3,cz+rz*1.3,st);X,Z=np.meshgrid(xx,zz)
        m=((X-cx)/(rx*1.3))**2+((Z-cz)/(rz*1.3))**2<=1;pts.append(np.c_[X[m],Z[m]])
    for cx,cz,rx,rz in pool_pts:
        st=.10 if fast else .05;R=max(rx,rz)+.35
        xx=np.arange(cx-R,cx+R,st);zz=np.arange(cz-R,cz+R,st);X,Z=np.meshgrid(xx,zz)
        m=(X-cx)**2+(Z-cz)**2<=R*R;pts.append(np.c_[X[m],Z[m]])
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
    pairs=cKDTree(p).query_pairs(.004)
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
                        edge_delta_m=float(np.abs(r[edge<1e-5]).max()),rut_sampling_m=[along*.01,float(offsets[1]-offsets[0])],
                        quiet_belt_sampling_m=[.24,.23],far_sampling_m=[.24,.65],discarded_islands=0)
    (out/'field-audit.json').write_text(json.dumps(audit,indent=2))
    print('[lane-hd] mesh complete',json.dumps(audit['mesh']),flush=True)


def preview_field(out,color,relief,ao,x,z,tracks):
    panels=ROOT/CONFIG['panels'];panels.mkdir(parents=True,exist_ok=True)
    # Shaded evidence only. Direct illumination is deliberately absent from masters.
    gz,gx=np.gradient(relief,float(z[1]-z[0]),float(x[1]-x[0]))
    light=np.clip((1-gx*.6+gz*.7)/np.sqrt(1+gx*gx+gz*gz),.10,1.4)
    shaded=np.uint8(np.clip(color*(.52+.48*light)[...,None],0,1)*255)
    for s,(a,b) in enumerate([(-5,16),(14,34),(34,56)]):
        xa=int((a+20)/96*len(x));xb=int((b+20)/96*len(x));za=int((-4+16)/24*len(z));zb=int((4+16)/24*len(z))
        im=Image.fromarray(shaded[za:zb,xa:xb]);im.save(panels/f'lane-s{s}-top.png')
        cx=[5.2,19.4,45.5][s];cz=[-1.3,-.6,.3][s]
        ix=int((cx+20)/96*len(x));iz=int((cz+16)/24*len(z))
        crop=Image.fromarray(shaded[max(0,iz-80):iz+80,ix-180:ix+180])
        crop.resize((crop.width*2,crop.height*2),Image.Resampling.NEAREST).save(panels/f'lane-s{s}-ruts-2x.png')


def camera_preview(out,base,relief,x,z,screens=(4.132,23.132,43.132),size=(1600,900),rows=(470,900)):
    """Lane-only diagnostic at the real game camera (position (cx,3.9,13.8), lookAt (cx,1.6,0), fov 32): rays hit the
    y=0 plane, the field is shaded with the stage key direction (-.55,.9,.55) + ambient. Forms, not the final light."""
    panels=ROOT/CONFIG['panels'];panels.mkdir(parents=True,exist_ok=True)
    W,H=size;asp=W/H;th=math.tan(math.radians(16))
    gz,gx=np.gradient(relief,float(z[1]-z[0]),float(x[1]-x[0]))
    l=np.array([-.55,.9,.55]);l/=np.linalg.norm(l)
    for s,cx in enumerate(screens):
        C=np.array([cx,3.9,13.8]);f=np.array([cx,1.6,0])-C;f/=np.linalg.norm(f)
        r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f)
        j=np.arange(rows[0],rows[1]);i=np.arange(W)
        ndx=(i+.5)/W*2-1;ndy=1-(j+.5)/H*2
        d=f[None,None,:]+r[None,None,:]*(ndx[None,:,None]*th*asp)+u[None,None,:]*(ndy[:,None,None]*th)
        t=-C[1]/d[...,1];P=C[None,None,:]+d*t[...,None]
        ok=(t>0)&(P[...,0]>x[0])&(P[...,0]<x[-1])&(P[...,2]>z[0])&(P[...,2]<z[-1])
        px_=P[...,0];pz=P[...,2]
        col=np.stack([sample_field(base[...,k],x,z,px_,pz) for k in range(3)],-1)
        sgx=sample_field(gx,x,z,px_,pz);sgz=sample_field(gz,x,z,px_,pz)
        n=np.stack((-sgx,np.ones_like(sgx),-sgz),-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
        lam=np.clip(n@l,0,1)
        shade=(.28+1.05*lam)[...,None]*col*1.7
        img=np.zeros((H,W,3),np.float32);img[rows[0]:rows[1]]=np.where(ok[...,None],shade,0)
        srgb=np.where(img<=.0031308,img*12.92,1.055*np.clip(img,0,1)**(1/2.4)-.055)
        Image.fromarray(np.uint8(np.clip(srgb,0,1)*255)).save(panels/f'lane-s{s}-camera-preview.png')


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,default=ROOT/'progress/tmp/hd-s1-fix/lane/field')
    ap.add_argument('--fast',action='store_true');ap.add_argument('--release',action='store_true')
    a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True);build_field(a.out,a.fast)


if __name__=='__main__': main()
