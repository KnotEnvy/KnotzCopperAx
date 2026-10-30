"""Authored continuous raised ashlar faces over a shared recessed mortar bed.

The mortar ring IS the load-bearing surface between blocks. No connecting wires,
hidden QA bridges, detached chip fragments, texture assets, or random face noise.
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
    'mortar_srgb': '#2a3037',
    'grime_srgb': '#262e34',
    'budgets': {'wall':12056,'wall_door':10472,'tower':26272,
                'tower_spire':28550,'gatehouse':27908,'wall_lo':2400,
                'tower_lo':3998,'tower_spire_lo':4499,'gatehouse_lo':4998},
    'lod_targets': {'wall':2350,'tower':3900,'tower_spire':4400,'gatehouse':4900},
}

def install(ns):
    ns['is_low']=lambda:bool(CONFIG.get('low_mode'))
    srgb=ns['srgb']; smooth=ns['smooth01']; M_STONE=ns['M_STONE']
    pal=np.array([srgb(c) for c in CONFIG['stone_srgb']])
    mortar=srgb(CONFIG['mortar_srgb']); grime=srgb(CONFIG['grime_srgb'])
    ns['STONE']=list(pal); ns['MORTAR']=mortar; ns['GRIME']=grime

    def field(x,z):
        # Coherent multi-stone mineral bands and basal damp. Static, metre-scale.
        t=.5+.28*math.sin(x*.71+z*.23)+.17*math.sin(x*.23-z*.67+1.9)
        t=max(0.,min(1.,t)); c=pal[0]*(1-t)+pal[1]*t
        c*=.89+.035*math.sin(x*.39-z*.33)
        damp=float(smooth(1.7,-.7,z))*.46
        return c*(1-damp)+grime*damp

    def stone_col(R,z,wet_line=.6,dark=1.):
        return field(0.,z)*dark
    ns['stone_col']=stone_col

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
        if CONFIG.get('low_mode'):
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
            p=np.mean([verts[i] for i in ids],axis=0);c=np.mean([cols[i] for i in ids],axis=0)
            mid=len(verts);verts.append(p);cols.append(c)
            for i,a in enumerate(ids):
                bb=ids[(i+1)%len(ids)]
                if np.linalg.norm(np.cross(verts[a]-p,verts[bb]-p))>1e-10:faces.append([mid,a,bb])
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
            wear=[R.u(.012,.025) for _ in range(4)]
            if R.u()<CONFIG['worn_corner_probability']:
                wear[int(R.u(0,4))]=R.u(*CONFIG['worn_corner_m'])
            wear=[min(w,(r-l)*.21,(hi-lo)*.21) for w in wear]
            if CONFIG.get('low_mode'):wear=[0.]*4
            def octagon(inset):
                ll,rr,dd,uu=l+inset,r-inset,lo+inset,hi-inset
                a,c,d,e=wear
                return [(ll+a,dd),(rr-c,dd),(rr,dd+c),(rr,uu-d),
                        (rr-d,uu),(ll+e,uu),(ll,uu-e),(ll,dd+a)]
            base=octagon(0.); bevel=R.u(*CONFIG['arrises_m'])
            if CONFIG.get('low_mode'):bevel=0.
            front=octagon(bevel)
            front_depth=-R.u(.0,.012)
            c=field((xa+xb)/2,(za+zb)/2)*dark
            B=[v(x,z,CONFIG['mortar_recess_m'],mortar*dark) for x,z in base]
            F=[v(x,z,front_depth,c) for x,z in front]
            if flatten:
                for i in F:verts[i]=flatten(verts[i],(xa+xb)/2,(za+zb)/2,za,zb,front_depth)
            for k,(i,j) in enumerate([(0,1),(2,3),(4,5),(6,7)]):
                poly(O[k]+[B[j],B[i]])
                # Corner of grout between the two adjacent faces.
                poly([O[k][0],B[i],B[(i-1)%8]])
            for i in range(8):
                j=(i+1)%8;faces.append([B[i],B[j],F[j]]);faces.append([B[i],F[j],F[i]])
            # Broad face: no blanket grain, tiny pits or extra chip islands.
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
