"""env-r33 Stage 4 FIX (Fable 5.1) — authored continuous raised ashlar faces over a shared recessed mortar bed.

Scratch copy of blender/env_stage4_r33/masonry.py (first build, Sol 6.1) with the board-driven stone-identity fix:
  * every stone keeps its first-build BOND (cells() consumes the module RNG exactly as before: same course/stone layout,
    same original wear/bevel draws) — the fix only changes how each stone FACE is built, using a second deterministic RNG
    (module seed * salt) so the bond is byte-for-byte the released one;
  * per-stone FACE TYPES (dressed / rock-faced boss / broken): a centre vertex fan with per-vertex depth gives each stone
    2-8 flat-shaded facets that tilt 3-9 deg (real broken planes, not noise), plus a per-stone base depth so neighbours
    sit proud/recessed of each other by up to ~3.5 cm (joint side walls become visible shadow lines at 72 px/m);
  * SELECTED arris loss: a wider bottom (down-facing) chamfer on ~22 % of stones, one wider side chamfer on ~15 %, and a
    large chipped corner on ~10 % — not an identical bevel on every block;
  * TONE FAMILIES baked in COLOR_0, darken-only (x1 / x.87 / x.76, coherent groups of neighbouring stones from a
    metre-scale field + 7 % single outliers x.70), with a luma-neutral-or-darker cool/warm tint per family. Never lifts.
  * slightly darker mortar (#252b31) so the shader can tell the bed from the darkest damp stones by vertex luminance.
The mortar ring IS the load-bearing surface between blocks. No connecting wires, hidden QA bridges, detached chip
fragments, texture assets, or random face noise. Low (_lo) modules take none of this (low_mode guards): byte-identical.
"""
import math
import numpy as np

CONFIG = {
    'module_seeds': {'wall':3,'wall_door':4,'tower':5,'tower_spire':6,'gatehouse':9},
    'low_course_scale': 3.2,
    'low_length_scale': 2.8,
    'low_gatehouse_course_scale': 4.5,
    'low_gatehouse_length_scale': 3.5,
    'length_families': [0.60, 1.08, 1.80],
    'length_weights': [0.24, 0.37, 0.39],
    'gap_half_m': 0.014,
    'mortar_recess_m': 0.055,
    'arrises_m': [0.008, 0.020],
    'worn_corner_probability': 0.24,
    'worn_corner_m': [0.035, 0.075],
    'stone_srgb': ['#555a60','#575c62','#53595f'],
    'mortar_srgb': '#252b31',          # fix: was #2a3037 (first build); darker bed = joint shadow + shader mortar id (high modules)
    'mortar_srgb_low': '#2a3037',      # Low (_lo, far keep) modules keep the first-build bed: byte-identical to the release
    'grime_srgb': '#262e34',
    'budgets': {'wall':12056,'wall_door':10472,'tower':26272,
                'tower_spire':28550,'gatehouse':27908,'wall_lo':2400,
                'tower_lo':3998,'tower_spire_lo':4499,'gatehouse_lo':4998},
    'lod_targets': {'wall':2350,'tower':3900,'tower_spire':4400,'gatehouse':4900},
    # ---- env-r33 fix: stone face identity (all of it guarded by `not low_mode`)
    'fix_seed_salt': 7919,                        # second RNG per module: seed * salt + module_offset
    'face_type_p': {'dressed': 0.25, 'boss': 0.40},   # rest = 'broken'
    'stone_depth_m': [-0.034, 0.006],             # per-stone base depth of the face (negative = proud of nominal)
    'dressed_depth_m': [-0.012, 0.006],
    'dressed_jitter_m': 0.004,
    'boss_m': [0.012, 0.045],                     # proud high point of a rock-faced stone (second point 30-90 % of it)
    'boss_margin_jitter_m': [-0.004, 0.008],
    'boss_corner_push_m': 0.014,
    'broken_corner_m': 0.024,                     # +- per octagon corner
    'broken_centre_m': 0.016,                     # +- for the two interior break points
    'break_point_lerp': [0.0, 0.5],               # interior points sit between each half's centroid and the stone centre
    'bottom_arris_p': 0.22, 'bottom_arris_m': [0.035, 0.070],
    'side_arris_p': 0.15,   'side_arris_m': [0.030, 0.060],
    'big_corner_p': 0.10,   'big_corner_m': [0.080, 0.130],
    'tone_families': [1.0, 0.87, 0.76],
    'tone_outlier_p': 0.07, 'tone_outlier': 0.70,
    'tone_micro_m': [0.94, 1.0],                  # per-stone darken-only jitter inside a family
    'tint_cool': [0.975, 0.995, 1.03],            # Rec709 luma 0.993 (never lifts)
    'tint_warm': [1.02, 0.995, 0.965],            # Rec709 luma 0.998
    'centre_fan_modules': ['wall','wall_door','tower','tower_spire','gatehouse'],   # boss/broken faces get the two-point broken topology
    'plinth_quiet_z': 0.9,                        # module-local z below which (battered / buried plinth) faces keep first-build depths
    'centre_fan_broken_p': {},                    # per-module probability that a broken face gets a centre fan (default 1)
}

def install(ns):
    ns['is_low']=lambda:bool(CONFIG.get('low_mode'))
    srgb=ns['srgb']; smooth=ns['smooth01']; M_STONE=ns['M_STONE']
    pal=np.array([srgb(c) for c in CONFIG['stone_srgb']])
    mortar_hi=srgb(CONFIG['mortar_srgb']); mortar_low=srgb(CONFIG['mortar_srgb_low']); grime=srgb(CONFIG['grime_srgb'])
    ns['STONE']=list(pal); ns['MORTAR']=mortar_low; ns['GRIME']=grime
    LUMA=np.array([.2126,.7152,.0722])
    tint_cool=np.array(CONFIG['tint_cool']); tint_warm=np.array(CONFIG['tint_warm'])
    assert float(tint_cool@LUMA)<=1.0 and float(tint_warm@LUMA)<=1.0, 'tints must never lift luminance'
    FIX_STATS={'stones':0,'dressed':0,'boss':0,'broken':0,'centre_fans':0,'two_point_fallbacks':0,'bottom_arris':0,'side_arris':0,'big_corner':0,
               'tone':{'1.0':0,'0.87':0,'0.76':0,'outlier':0}}
    ns['FIX_STATS']=FIX_STATS

    def field(x,z):
        # Coherent multi-stone mineral bands and basal damp. Static, metre-scale.
        t=.5+.28*math.sin(x*.71+z*.23)+.17*math.sin(x*.23-z*.67+1.9)
        t=max(0.,min(1.,t)); c=pal[0]*(1-t)+pal[1]*t
        c*=.89+.035*math.sin(x*.39-z*.33)
        damp=float(smooth(1.7,-.7,z))*.46
        return c*(1-damp)+grime*damp

    def tone_group(x,z):
        # Coherent tone groups: a smooth field quantised to the three families (groups of 1-4 neighbouring stones).
        t=.5+.30*math.sin(x*1.9+z*.7+.4)+.20*math.sin(x*.6-z*2.3+1.3)+.12*math.sin(x*3.1+z*1.1)
        return 2 if t<.22 else (1 if t<.45 else 0)

    def stone_col(R,z,wet_line=.6,dark=1.):
        return field(0.,z)*dark
    ns['stone_col']=stone_col

    def fix_rng(b):
        # second deterministic RNG per module; the module's own R keeps its first-build sequence
        key=b.name if b.name in CONFIG['module_seeds'] else 'wall'
        off={'wall':11,'wall_door':23,'tower':37,'tower_spire':41,'gatehouse':53}[key]
        if not hasattr(b,'_fixR'):
            b._fixR=np.random.default_rng(CONFIG['module_seeds'][key]*CONFIG['fix_seed_salt']+off)
        return b._fixR

    def cells(R,x0,x1,z0,z1,course,scale,quoins):
        ans=[]; z=z0; row=0
        while z<z1-1e-5:
            # A pair of coursed rows, with a selected two-course quoin/header.
            h=R.u(*course)
            heights=[h,h*R.u(.82,1.06)]
            if row%5==2: heights=[h*.61,h*1.39]
            end=min(z+sum(heights),z1)
            qside=(row//2)%2
            qw=min(.82*scale,(x1-x0)*.18)
            useq=quoins and row%3!=1 and end-z>h*1.2
            xa=x0+qw if useq and qside==0 else x0
            xb=x1-qw if useq and qside==1 else x1
            if useq:
                qx=x0 if qside==0 else xb
                ans.append((qx,qx+qw,z,end,'quoin'))
            zz=z
            for hh in heights:
                hi=min(zz+hh,end)
                if hi-zz<.09: break
                # A long first stone avoids tiny scraps at module edges.
                x=xa; ri=0
                while x<xb-1e-5:
                    k=int(R.r.choice(3,p=CONFIG['length_weights']))
                    length=CONFIG['length_families'][k]*scale*R.u(.94,1.06)
                    if ri==0: length*=([.71,1.18,.92][row%3])
                    xx=min(x+length,xb)
                    if xb-xx<.30*scale: xx=xb
                    ans.append((x,xx,zz,hi,'face'))
                    x=xx;ri+=1
                zz=hi; row+=1
            z=end
        return ans

    def panel(b,R,x0,x1,z0,z1,map_point,course=(.54,.73),skip=None,dark=1.,scale=1.,quoins=True,wrap=False,flatten=None):
        low=bool(CONFIG.get('low_mode'))
        mortar=mortar_low if low else mortar_hi
        if low:
            course=tuple(v*CONFIG['low_gatehouse_course_scale' if b.name=='gatehouse' else 'low_course_scale'] for v in course)
            scale*=CONFIG['low_gatehouse_length_scale' if b.name=='gatehouse' else 'low_length_scale']
        rects=cells(R,x0,x1,z0,z1,course,scale,quoins)
        if skip and not wrap:
            # Clip cells at architectural break lines before evaluating the hole.
            # A broad stone may border a slit/arch without erasing its neighbours.
            if b.name=='wall': xc=[-.31,.31];zc=[4.7,6.5]
            elif b.name=='wall_door': xc=[-1.95,-1.45,0.,1.45,1.95];zc=[0.,2.55,3.45,4.5]
            else: xc=[-3.32,-2.7,0.,2.7,3.32];zc=[0.,3.6,5.4,7.6]
            refined=[]
            for xa,xb,za,zb,fam in rects:
                if b.name=='wall': relevant=zb>4.7 and za<6.5 and xb>-.7 and xa<.7
                elif b.name=='wall_door': relevant=za<4.5 and xb>-2.4 and xa<2.4
                else: relevant=za<8.5 and xb>-3.6 and xa<3.6
                if not relevant:refined.append((xa,xb,za,zb,fam));continue
                xs=[xa]+[x for x in xc if xa+1e-4<x<xb-1e-4]+[xb]
                zs=[za]+[z for z in zc if za+1e-4<z<zb-1e-4]+[zb]
                for aa,bb in zip(xs,xs[1:]):
                    for cc,dd in zip(zs,zs[1:]):refined.append((aa,bb,cc,dd,fam))
            rects=refined
        corners=[(x,z) for a,c,d,e,_ in rects for x,z in [(a,d),(c,d),(c,e),(a,e)]]
        verts=[]; cols=[]; faces=[]; cache={}
        def v(x,z,depth,col):
            p=np.asarray(map_point(x,z,depth),float)
            key=tuple(np.round(p,7))
            # Same position at every mortar seam has one vertex and one colour.
            if key in cache: return cache[key]
            idx=len(verts);cache[key]=idx;verts.append(p);cols.append(col);return idx
        def poly(points):
            # Convex sides contain collinear seam splits: fan from interior.
            ids=[]
            for p in points:
                if not ids or ids[-1]!=p: ids.append(p)
            if ids[0]==ids[-1]: ids.pop()
            if len(ids)==3: faces.append(ids);return
            if len(ids)==4 and not low:
                # fix: a plain quad (no seam split) is two triangles, not a 4-fan around an extra vertex (same surface;
                # frees ~8 tris per stone so the centre-fan faces fit every cap). Low modules keep the first-build fan.
                faces.append([ids[0],ids[1],ids[2]]);faces.append([ids[0],ids[2],ids[3]]);return
            p=np.mean([verts[i] for i in ids],axis=0);c=np.mean([cols[i] for i in ids],axis=0)
            mid=len(verts);verts.append(p);cols.append(c)
            for i,a in enumerate(ids):
                bb=ids[(i+1)%len(ids)]
                if np.linalg.norm(np.cross(verts[a]-p,verts[bb]-p))>1e-10:faces.append([mid,a,bb])
        F2=None if low else fix_rng(b)
        cf_broken_p=CONFIG['centre_fan_broken_p'].get(b.name,1.0)
        centre_ok=(not low) and b.name in CONFIG['centre_fan_modules']
        for xa,xb,za,zb,family in rects:
            # Outer boundary ordered CCW in parameter X/Z (front faces -Y).
            edge=[sorted(set((x,za) for x,z in corners if abs(z-za)<1e-6 and xa-1e-6<=x<=xb+1e-6)),
                  sorted(set((xb,z) for x,z in corners if abs(x-xb)<1e-6 and za-1e-6<=z<=zb+1e-6)),
                  sorted(set((x,zb) for x,z in corners if abs(z-zb)<1e-6 and xa-1e-6<=x<=xb+1e-6),reverse=True),
                  sorted(set((xa,z) for x,z in corners if abs(x-xa)<1e-6 and za-1e-6<=z<=zb+1e-6),reverse=True)]
            O=[[v(x,z,CONFIG['mortar_recess_m'],mortar*dark) for x,z in e] for e in edge]
            poly([v(x,z,.20,mortar*dark) for e in edge[::-1] for x,z in e[::-1][:-1]])
            if skip and skip((xa+xb)/2,(za+zb)/2,0.,0.):
                poly([i for ids in O for i in ids[:-1]])
                continue
            gap=CONFIG['gap_half_m']; l,r=xa+gap,xb-gap;lo,hi=za+gap,zb-gap
            # --- first-build draws kept in the SAME order (bond + original wear/bevel sequence unchanged)
            wear=[R.u(.012,.025) for _ in range(4)]
            if R.u()<CONFIG['worn_corner_probability']:
                wear[int(R.u(0,4))]=R.u(*CONFIG['worn_corner_m'])
            bevel=R.u(*CONFIG['arrises_m'])
            front_depth=-R.u(.0,.012)
            # --- env-r33 fix: per-stone face identity from the second RNG
            ins=[bevel]*4                   # per-edge arris inset: bottom, right, top, left
            wz=list(wear)                   # corner cut along z (first build: equal to the x cut = a 45 deg chamfer)
            ftype='dressed'; dc=None; dm=None; centre=False
            if not low:
                u=F2.uniform
                if u()<CONFIG['big_corner_p']:
                    k=int(u(0,4)); wear[k]=u(*CONFIG['big_corner_m']); FIX_STATS['big_corner']+=1
                wz=[w*u(0.45,1.6) for w in wear]   # irregular (non-45 deg) corner loss
                if u()<CONFIG['bottom_arris_p']:
                    ins[0]=u(*CONFIG['bottom_arris_m']); FIX_STATS['bottom_arris']+=1
                if u()<CONFIG['side_arris_p']:
                    ins[1 if u()<.5 else 3]=u(*CONFIG['side_arris_m']); FIX_STATS['side_arris']+=1
                t=u()
                ftype='dressed' if t<CONFIG['face_type_p']['dressed'] else ('boss' if t<CONFIG['face_type_p']['dressed']+CONFIG['face_type_p']['boss'] else 'broken')
                # buried / battered plinth courses (module-local z below the ground line) keep the first-build depth range so
                # the proud faces never push the module's front envelope (the donor glTF bounds are fitted after the build)
                plinth=(za+zb)/2<CONFIG['plinth_quiet_z']
                FIX_STATS[ftype]+=1; FIX_STATS['stones']+=1
                if ftype=='dressed':
                    d0=u(*CONFIG['dressed_depth_m']); j=CONFIG['dressed_jitter_m']
                    dc=[d0+u(-j,j) for _ in range(8)]; dm=None; centre=False
                elif ftype=='boss':
                    d0=u(*(CONFIG['dressed_depth_m'] if plinth else CONFIG['stone_depth_m']))
                    dc=[d0+u(*CONFIG['boss_margin_jitter_m']) for _ in range(8)]
                    k=int(u(0,8)); dc[k]-=u(0,CONFIG['boss_corner_push_m'])
                    hb=u(*CONFIG['boss_m'])*(0.3 if plinth else 1.0)
                    dm=(d0-hb,d0-hb*u(0.3,0.9)); centre=centre_ok
                else:
                    d0=u(*(CONFIG['dressed_depth_m'] if plinth else CONFIG['stone_depth_m'])); j=CONFIG['broken_corner_m']*(0.5 if plinth else 1.0)
                    dc=[d0+u(-j,j) for _ in range(8)]
                    jc=CONFIG['broken_centre_m']*(0.5 if plinth else 1.0)
                    dm=(d0+u(-jc,jc),d0+u(-jc,jc)); centre=centre_ok and (u()<cf_broken_p)
                front_depth=d0
            # chamfers / wear are bounded by the stone size (never cross the stone)
            wear=[min(w,(r-l)*.21) for w in wear]
            wz=[min(w,(hi-lo)*.21) for w in wz]
            ins=[min(w,(r-l)*.2,(hi-lo)*.2) for w in ins]
            if low:wear=[0.]*4; wz=[0.]*4; ins=[0.]*4
            def octagon(insets):
                ll,rr,dd,uu=l+insets[3],r-insets[1],lo+insets[0],hi-insets[2]
                a,c,d,e=wear; az,cz,dz,ez=wz
                return [(ll+a,dd),(rr-c,dd),(rr,dd+cz),(rr,uu-dz),
                        (rr-d,uu),(ll+e,uu),(ll,uu-ez),(ll,dd+az)]
            base=octagon([0.]*4)
            front=octagon(ins)
            c=field((xa+xb)/2,(za+zb)/2)*dark
            if not low:
                g=tone_group((xa+xb)/2,(za+zb)/2)
                fam=CONFIG['tone_families'][g]
                if F2.uniform()<CONFIG['tone_outlier_p']:
                    fam=CONFIG['tone_outlier']; FIX_STATS['tone']['outlier']+=1
                else: FIX_STATS['tone'][str(CONFIG['tone_families'][g])]+=1
                tint=tint_cool if g==0 else (tint_warm if g==2 else np.ones(3))
                c=c*fam*F2.uniform(*CONFIG['tone_micro_m'])*tint
            B=[v(x,z,CONFIG['mortar_recess_m'],mortar*dark) for x,z in base]
            if dc is None:
                F=[v(x,z,front_depth,c) for x,z in front]
                if flatten:
                    for i in F:verts[i]=flatten(verts[i],(xa+xb)/2,(za+zb)/2,za,zb,front_depth)
            else:
                F=[v(x,z,dc[i],c) for i,(x,z) in enumerate(front)]
                if flatten:
                    for i,fi in enumerate(F):verts[fi]=flatten(verts[fi],(xa+xb)/2,(za+zb)/2,za,zb,dc[i])
            for k,(i,j) in enumerate([(0,1),(2,3),(4,5),(6,7)]):
                poly(O[k]+[B[j],B[i]])
                # Corner of grout between the two adjacent faces.
                poly([O[k][0],B[i],B[(i-1)%8]])
            for i in range(8):
                j=(i+1)%8;faces.append([B[i],B[j],F[j]]);faces.append([B[i],F[j],F[i]])
            if centre:
                # rock-faced / broken stone: TWO interior break points, each off-centre in its half of the face, an
                # irregular ridge between them: 10 flat facets per stone that differ stone to stone (no X / pyramid).
                u=F2.uniform
                s=int(u(0,8)); idx=[(s+i)%8 for i in range(9)]
                ctr=np.array([(l+r)/2,(lo+hi)/2])
                fr=np.array(front)
                cL=fr[idx[0:5]].mean(axis=0); cR=fr[idx[4:9]].mean(axis=0)
                p1=cL+(ctr-cL)*u(*CONFIG['break_point_lerp']); p2=cR+(ctr-cR)*u(*CONFIG['break_point_lerp'])
                def ccw(a,b,cc):
                    return (b[0]-a[0])*(cc[1]-a[1])-(b[1]-a[1])*(cc[0]-a[0])>1e-9
                tri2=[(fr[idx[i]],fr[idx[i+1]],p1) for i in range(4)]+[(fr[idx[i]],fr[idx[i+1]],p2) for i in range(4,8)]
                tri2+=[(fr[idx[0]],p1,p2),(p1,fr[idx[4]],p2)]
                if all(ccw(*tt) for tt in tri2):
                    P1=v(p1[0],p1[1],dm[0],c); P2=v(p2[0],p2[1],dm[1],c)
                    if flatten:
                        verts[P1]=flatten(verts[P1],(xa+xb)/2,(za+zb)/2,za,zb,dm[0])
                        verts[P2]=flatten(verts[P2],(xa+xb)/2,(za+zb)/2,za,zb,dm[1])
                    for i in range(4):faces.append([F[idx[i]],F[idx[i+1]],P1])
                    for i in range(4,8):faces.append([F[idx[i]],F[idx[i+1]],P2])
                    faces.append([F[idx[0]],P1,P2]);faces.append([P1,F[idx[4]],P2])
                    FIX_STATS['centre_fans']+=1
                else:
                    # degenerate (very narrow scrap): single interior point fan
                    M=v(ctr[0],ctr[1],dm[0],c)
                    if flatten:verts[M]=flatten(verts[M],(xa+xb)/2,(za+zb)/2,za,zb,dm[0])
                    for i in range(8):faces.append([F[i],F[(i+1)%8],M])
                    FIX_STATS['two_point_fallbacks']+=1
            else:
                # Broad face: no blanket grain, tiny pits or extra chip islands (corner fan; non-planar when dc varies).
                for i in range(1,7):faces.append([F[0],F[i],F[i+1]])
        # This panel is the front of a real mortar bed, entering the source core.
        # Close its sides and back, with every boundary split represented.
        boundary=[]
        for key in [(0,z0),(1,x1),(2,z1),(3,x0)]:
            side,k=key
            if wrap and side in (1,3): continue
            if side==0: pts=sorted(set((x,z0) for x,z in corners if abs(z-z0)<1e-6))
            elif side==1: pts=sorted(set((x1,z) for x,z in corners if abs(x-x1)<1e-6))
            elif side==2: pts=sorted(set((x,z1) for x,z in corners if abs(z-z1)<1e-6),reverse=True)
            else: pts=sorted(set((x0,z) for x,z in corners if abs(x-x0)<1e-6),reverse=True)
            if wrap:
                A=[v(x,z,CONFIG['mortar_recess_m'],mortar*dark) for x,z in pts]
                B=[v(x,z,.20,mortar*dark) for x,z in pts]
                for i in range(len(A)-1):
                    j=i+1;faces.append([A[i],B[i],B[j]]);faces.append([A[i],B[j],A[j]])
            else: boundary.extend(pts[:-1])
        A=[v(x,z,CONFIG['mortar_recess_m'],mortar*dark) for x,z in boundary]
        B=[v(x,z,.20,mortar*dark) for x,z in boundary]
        for i in range(len(A)):
            j=(i+1)%len(A);faces.append([A[i],B[i],B[j]]);faces.append([A[i],B[j],A[j]])
        b.add(np.array(verts),[],faces,np.array(cols),M_STONE)
        return len(rects)

    def ashlar(b,R,x0,x1,z0,z1,yf,depth=.32,course=(.42,.6),blen=(.62,1.35),skip=None,batter=None,
               gap=.028,ao=None,dark=1.,pro=.05):
        def mp(x,z,d):return (x,yf+d-(batter(z) if batter else 0.),z)
        return panel(b,R,x0,x1,z0,z1,mp,course=tuple(v*1.18 for v in course),skip=skip,dark=dark)
    ns['ashlar']=ashlar

    def curved_ashlar(b,R,z0,z1,radius,course=(.54,.73),center=(0,0),bond_scale=1.):
        r=radius((z0+z1)/2); extent=math.pi*r
        def mp(x,z,d):
            th=x/r; rr=radius(z)+.12-d
            return (center[0]+math.sin(th)*rr,center[1]-math.cos(th)*rr,z)
        def skip(x,z,hw,hh):
            # Rear stays a quiet mortar surface; match source's visible arc/slits.
            th=x/r
            return -math.cos(th)>.45 or (center==(0,0) and
                ((abs(math.sin(th))<.10 and 5.5<z<7.2) or
                 (abs(math.sin(th)-.72)<.10 and 10.2<z<11.8 and -math.cos(th)<0)))
        def flat(p,x,z,za,zb,depth):
            th=x/r; n=np.array([math.sin(th),-math.cos(th),0.])
            dz=(radius(zb)-radius(za))/max(zb-za,1e-6)
            want=radius(z)+.12-depth+dz*(p[2]-z)
            c=np.array([center[0],center[1],0.])
            return p+n*(want-np.dot(p-c,n))
        return panel(b,R,-extent,extent,z0,z1,mp,course=course,skip=skip,flatten=flat,
                     scale=bond_scale,quoins=False,wrap=True)
    ns['curved_ashlar']=curved_ashlar

    def passage_vault(b,W,spring,y0,y1,R):
        # One supported masonry vault spanning the passage, replacing floating
        # individual donor rib cubes. The jambs bear its two spring endpoints.
        P=[]
        n=24 if not CONFIG.get('low_mode') else 12
        xs=np.linspace(-W,W,n+1)
        for y in (y0,y1):
            for top in (False,True):
                for x in xs:P.append((x,y,ns['pointed_top'](x,W,spring)+(.24 if top else -.10)))
        faces=[];k=n+1
        for i in range(n):
            faces.extend([[i,i+1,2*k+i+1,2*k+i],
                          [k+i,3*k+i,3*k+i+1,k+i+1],
                          [i,k+i,k+i+1,i+1],
                          [2*k+i,2*k+i+1,3*k+i+1,3*k+i]])
        faces.extend([[0,2*k,3*k,k],[n,k+n,3*k+n,2*k+n]])
        b.add(np.array(P),faces,[],field(0.,6)*.30,M_STONE)
    ns['passage_vault']=passage_vault
