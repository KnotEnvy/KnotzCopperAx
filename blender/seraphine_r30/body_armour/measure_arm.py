import sys; sys.path.insert(0,'/home/knotz2/code/KnotzCopperAx/blender')
import numpy as np, seraphine_r29_team as T
R=T.Rig(); B=T.load_body(); P=B['P'] if len(sys.argv)<2 else np.load(sys.argv[1])['P'].astype(float)
z=np.load(T.PARTS_DIR+'/anim/weights_body.npz'); W=z['W']; bones=[str(b) for b in z['bones']]
for b in ['neck','clavicle_R','upperarm_R','forearm_R','hand_R','clavicle_L','upperarm_L','chest','head']:
    print(b, np.round(R.joints[b],4))
ua=W[:,bones.index('upperarm_R')]
a=R.joints['upperarm_R']; b=R.joints['forearm_R']; ax=(b-a)/np.linalg.norm(b-a); L=np.linalg.norm(b-a)
print('arm axis',np.round(ax,3),'len',round(L,3), 'angle below horiz', np.degrees(np.arcsin(-ax[2])))
t=(P-a)@ax/L; rad=P-a-np.outer(t*L,ax); r=np.linalg.norm(rad,axis=1)
front=np.array([0,-1,0.]); front-=ax*(front@ax); front/=np.linalg.norm(front); up=np.cross(front,ax)
print('up dir',np.round(up,3))
m=(ua>.3)
for tt in np.arange(-.1,1.01,.1):
    s=m&(np.abs(t-tt)<.04)
    if s.sum()<5: continue
    rr=rad[s]; fx=rr@front; ux=rr@up
    print(f"t {tt:.1f} n{s.sum():4d} front/back {fx.max()*1000:.0f}/{fx.min()*1000:.0f} up/down {ux.max()*1000:.0f}/{ux.min()*1000:.0f} mean r {r[s].mean()*1000:.0f}")
for x in np.arange(-.05,-.30,-.025):
    s=(np.abs(P[:,0]-x)<.008)&(np.abs(P[:,1]-0.0)<.06)&(P[:,2]>1.3)&(P[:,2]<1.6)
    print(f"x {x:.3f} top z {P[s,2].max() if s.any() else 0:.3f}")
