"""Offline bark atlas for builder C. Original strokes/noise, no reference pixels."""
from pathlib import Path
import argparse
import json
import math
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter

CONFIG=dict(seed=34107,size=2048)


def build(out,size):
    rng=np.random.default_rng(CONFIG['seed']);N=size
    def noise(w,h):
        im=Image.fromarray(rng.integers(0,256,(h,w),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC)
        return np.asarray(im,dtype=np.float32)/255
    wide=noise(70,130);grain=noise(700,1100);fibres=noise(260,55)
    Y,X=np.mgrid[0:N,0:N].astype(np.float32)/N
    cracks=Image.new('L',(N,N));d=ImageDraw.Draw(cracks)
    for i in range(145):
        x=float(rng.uniform(0,N));y=float(rng.uniform(-N*.1,N));a=float(rng.uniform(.25,.9));pts=[]
        for j in range(int(rng.integers(6,25))):
            pts.append((x,y));x+=float(rng.uniform(-.006,.006))*N;y+=float(rng.uniform(.008,.030))*N
        d.line(pts,fill=int(rng.integers(120,245)),width=max(1,int(N*float(rng.uniform(.0008,.002)))))
    fissure=np.asarray(cracks,dtype=np.float32)/255
    # Small horizontal checking, irregular and finite (not a tiled rectangular grid).
    checks=Image.new('L',(N,N));d=ImageDraw.Draw(checks)
    for i in range(240):
        x=float(rng.uniform(0,N));y=float(rng.uniform(0,N));L=float(rng.uniform(.004,.021))*N
        d.line([(x,y),(x+L*.4,y+L*.15),(x+L,y-L*.10)],fill=int(rng.integers(80,200)),width=max(1,int(N*.001)))
    check=np.asarray(checks,dtype=np.float32)/255
    relief=(wide-.5)*.003+(fibres-.5)*.002-fissure*.009-check*.002
    gy,gx=np.gradient(relief,2.0/N,2.0/N)
    normal=np.stack((-gx,gy,np.ones_like(gx)),axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    ao=np.clip(1-fissure*.48-check*.22,.46,1)
    tone=(.68+.35*wide+.12*grain)*(1-fissure*.32-check*.14)
    base=np.stack((.102*tone,.075*tone,.052*tone),axis=-1)*ao[...,None]
    srgb=np.where(base<=.0031308,base*12.92,1.055*base**(1/2.4)-.055)
    rough=np.clip(.94-.045*wide,.86,.98)
    out.mkdir(parents=True,exist_ok=True)
    def save(name,a):Image.fromarray(np.uint8(np.clip(a,0,1)*255)).save(out/name)
    save('trees_albedo.png',srgb);save('trees_normal.png',normal*.5+.5)
    save('trees_orm.png',np.stack((ao,rough,np.zeros_like(ao)),axis=-1))
    (out/'trees-atlas.json').write_text(json.dumps(dict(size=[N,N],seed=CONFIG['seed'],
        albedo='sRGB bark pigment + cavity AO; no direct light',normal='linear tangent normal',
        orm='linear R cavity AO, G roughness, B metal=0',char='linear vertex COLOR_0 multiplier'),indent=2))
    print('[trees-hd] atlas complete',N,flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--fast',action='store_true')
    a=p.parse_args();build(a.out,1024 if a.fast else CONFIG['size'])
