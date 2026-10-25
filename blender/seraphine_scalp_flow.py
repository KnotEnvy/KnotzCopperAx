"""Continuous hairline-to-plait scalp, C2 r8. Pure numpy; shares the existing hair material.

Each hemisphere is a single swept patch. Its longitudinal coordinate follows hair from
its root to the centre plait, so both the clump relief and atlas fibres converge there.
No overlapping scalp cards, transverse cut edges, or additional runtime material.
"""
import math
import numpy as np


def scalp_flow(skin_dist, hc, s=1.0, nu=46, nv=20):
    from seraphine_hair_cards import _base_radius, _dir
    hc = np.asarray(hc, float)
    u = np.linspace(0, 1, nu + 1)
    v = np.linspace(0, 1, nv + 1)
    # Front hairline -> temple -> over ear -> nape. Ends disappear under the plait.
    az = np.interp(u, [0, .24, .44, .59, .76, 1], [0, 45, 76, 101, 134, 180])
    el = np.interp(u, [0, .24, .44, .59, .76, 1], [37, 30, 15, -1, -18, -29])
    target = np.interp(u, [0, .24, .44, .59, .76, 1], [57, 32, 4, -16, -29, -33])
    out = []
    for side in (1, -1):
        roots = np.array([_dir(math.radians(side*a), math.radians(e)) for a,e in zip(az, el)])
        ends = np.array([_dir(math.pi, math.radians(e)) for e in target])
        # Great-circle sweep, bowed upward midway to give the side locks a curved, descending fan.
        dot = np.clip(np.sum(roots*ends,axis=1), -.999999, .999999)
        theta = np.arccos(dot)
        D = (np.sin((1-v[None,:])*theta[:,None])[...,None]*roots[:,None,:] +
             np.sin(v[None,:]*theta[:,None])[...,None]*ends[:,None,:]) / np.sin(theta)[:,None,None]
        D[:,:,2] += .10*np.sin(np.pi*v)[None,:]*np.sin(np.pi*u)[:,None]
        D /= np.linalg.norm(D,axis=2,keepdims=True)
        # Radial envelope comes from the skull/cap, never the old horizontal lock supports.
        R = _base_radius(skin_dist, hc, D.reshape(-1,3), sigma=2.2).reshape(D.shape[:2])
        U,V = np.meshgrid(u,v,indexing='ij')
        flow_phase = 2*np.pi*(9.0*U + .08*np.sin(np.pi*V)*np.sin(np.pi*U))
        clump = .0025*(.5+.5*np.cos(flow_phase))*np.sin(np.pi*U)**.35
        volume = .006 + .0065*np.sin(np.pi*V)**.8
        # The front centre has a fuller swept crest; all roots grow smoothly from the cap.
        volume += .004*np.exp(-((U-.15)/.25)**2)*np.sin(np.pi*V)
        root = np.clip(V/.12,0,1); root = root*root*(3-2*root)
        lift = (.0008 + (volume+clump)*root)*s
        P = hc + D*(R+lift)[...,None]
        # Same boundary on both halves. The terminal edge is hidden inside the braid.
        du,dv = np.gradient(P,axis=0),np.gradient(P,axis=1)
        N = np.cross(du,dv)
        N *= np.where(np.sum(N*D,axis=2)>0,1,-1)[...,None]
        N /= np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-12)
        N[0,:,0] = 0; N[0] /= np.linalg.norm(N[0],axis=1,keepdims=True)
        # Reserved continuous opaque flow patches: atlas strips 4/5, same material as braid/wisps.
        # A hemisphere is nearly square in metres. Mapping it to a 128x800 strip
        # selected mip 2-3 and erased every fine fibre across U. Use a square
        # 115x118 texel patch, keeping isotropic texel density without shader changes.
        k=4 if side==1 else 5
        UV = np.stack([(k+.05+.90*U)/8, 1-(.05+.115*V)],axis=2)
        Q=[]
        for i in range(nu):
            for j in range(nv):
                a=i*(nv+1)+j
                Q.append((a,a+nv+1,a+nv+2,a+1))
        out.append(dict(kind='scalp_flow',verts=P.reshape(-1,3),normal=N.reshape(-1,3),uv=UV.reshape(-1,2),
                        quads=np.array(Q,np.int64),tris=np.empty((0,3),np.int64),grid_shape=(nu+1,nv+1)))
    return out


def flow_strip(rng,H,W,pal):
    """Opaque strand field; the UV's vertical axis follows the swept patch into the braid.

    Broad group shading and fine fibres are continuous along the entire sweep. Highlights
    are painted along fibres and modulated by the existing tangent normal map.
    """
    from seraphine_hair_cards import _srgb
    u=(np.linspace(0,1,W)[None,:]-.05)/.90; v=(np.linspace(0,1,H)[:,None]-.05)/.115
    base=pal.get('hair',_srgb(126,40,9))
    phase=2*np.pi*(9*u+.08*np.sin(np.pi*v)*np.sin(np.pi*u))
    group=.5+.5*np.cos(phase)
    strand_phase=2*np.pi*(36*u+.15*np.sin(2*np.pi*7*u)+.055*np.sin(v*9+u*7))
    fibre=(.5+.5*np.cos(strand_phase))**4
    fine=.5+.5*np.sin(2*np.pi*73*u+v*2)
    val=.48+.40*group+.60*fibre+.09*fine
    rgb=base[None,None,:]*val[...,None]
    sheen=np.exp(-((v-.40-.10*np.sin(u*5))/.17)**2)*(.35+.65*group)
    hi=pal.get('hair_hi',_srgb(232,138,66))
    rgb += (hi-rgb)*(.08*fibre*(.28+.72*sheen))[...,None]
    height=2.0*group+.90*fibre+.12*fine
    return np.ones((H,W)),rgb,height,fibre


def edge_wisps(shells, tendrils, skin_dist, skin_grad, s=1.0):
    from seraphine_hair_cards import _resample
    out=[]
    for shell in shells:
        shape=shell['grid_shape']
        P=shell['verts'].reshape(*shape,3)
        N=shell['normal'].reshape(*shape,3)
        for i in (round((shape[0]-1)*f) for f in (.18,.39,.58)):
            path=P[i,:9].copy()+N[i,:9]*.0006*s
            widths=np.linspace(.006,.003,len(path))*s
            out.append(dict(kind='hairline',path=path,normal=N[i,:9],width=widths,
                            strip=6+(i%2),flip=False,cup=0))
    for raw in tendrils:
        P=_resample(np.asarray(raw,float),10)
        for _ in range(6):
            d=skin_dist(P)-.0015*s
            P-=skin_grad(P)*np.minimum(d,0)[:,None]
        out.append(dict(kind='tendril',path=P,normal=skin_grad(P),
                        width=np.interp(np.linspace(0,1,len(P)),[0,.2,.7,1],[.006,.013,.009,.002])*s,
                        strip=7,flip=False,cup=0))
    return out
