"""Offline painted flipbooks; original math/paths, never reference-image pixels.
Run from repo root: python3 src/vfx/author_atlas.py
Eight 256px frames per row, smooth padded cell gutters; --check verifies every 2px border. Seeded and reproducible.
"""
from pathlib import Path
import math
import json
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 256
OUT = Path(__file__).resolve().parents[2] / 'public/assets/vfx'
y, x = np.mgrid[0:SIZE, 0:SIZE] / (SIZE - 1)
x = x * 2 - 1
y = 1 - y

def rgba(col, alpha):
    a = np.clip(alpha, 0, 1)
    a[:4] = a[-4:] = 0
    a[:, :4] = a[:, -4:] = 0
    return Image.fromarray(np.uint8(np.dstack([np.clip(col, 0, 1), a]) * 255))

def flame(t, burst=False):
    # One amber combustion bed; interlocking curled licks keep deep interior channels.
    phase=t*math.tau
    noise=turbulence(x,y,t*2)
    base=np.sqrt((x/.79)**2+((y-.13)/.14)**2)
    field=1-smooth(.66,1.05,base+.16*noise)
    heat=field*np.clip(1.02-base*.62+.16*noise,0,1)
    for j in range(6):
        base_x=-.52+j*.205
        height=.30+.55*(.5+.5*math.sin(phase+j*2.4))
        width=.145+.045*math.sin(phase*2+j*3)
        yy=y/height
        bend=base_x+.19*np.sin(yy*6-phase+j)*yy+.15*np.sin(phase+j*3)*yy*yy
        w=width*np.maximum(0,1-yy)**1.18+.003
        d=np.abs(x-bend)/w
        torn=.12*noise+.08*np.sin(x*39+y*43-phase*3)
        body=(1-smooth(.83,1.02,d+torn))*(1-smooth(.86,1.02,yy))*smooth(.035,.10,y)
        field=np.maximum(field,body)
        lick=np.clip(.96-.74*yy-.32*d+.12*np.sin(y*35+x*21-phase*4)+.13*noise,0,1)
        # Narrow sinuous hot filaments inside each tongue, with cool breaks between them.
        filament=np.exp(-((x-bend+.025*np.sin(yy*23-phase*3+j))/(w*.17+.004))**2)
        lick=np.clip(lick+filament*.39*(1-yy),0,1)
        # Deep curved channels remain visible even when several ambient layers overlap.
        channel=np.exp(-((x-bend-w*.36*np.sin(yy*8+j))/(w*.25+.003))**2)
        body*=1-channel*smooth(.13,.33,yy)*.88
        field=np.maximum(field*(1-channel*smooth(.20,.40,yy)*.26),body)
        heat=np.maximum(heat,lick*body*.84)
        # A detached curling tip changes position, brightness and silhouette every loop cell.
        cx=base_x+.18*math.sin(phase+j);cy=height+.07
        tip=np.sqrt(((x-cx)/.05)**2+((y-cy)/.055)**2)
        fleck=(1-smooth(.55,1.05,tip))*max(0,math.sin(phase+j*2))
        field=np.maximum(field,fleck);heat=np.maximum(heat,fleck*.55)
    field*=smooth(.025,.09,y+.012*np.sin(x*19+phase))
    heat=np.maximum(heat,(1-smooth(.12,.25,y+.025*np.sin(x*22-phase*3)))*(1-smooth(.12,.46,np.abs(x+.05*np.sin(y*25-phase))))*(.73+.14*noise+.14*np.sin(x*23+y*28-phase*3)))
    stops=np.array([[.34,.022,.002],[.76,.10,.004],[1,.31,.009],[1,.58,.035],[1,.80,.14],[1,.94,.42]])
    value=np.clip(heat*5,0,4.999);i=value.astype(int);f=(value-i)[...,None]
    return rgba(stops[i]*(1-f)+stops[i+1]*f,field)

def smooth(a, b, v):
    q = np.clip((v-a)/(b-a), 0, 1)
    return q*q*(3-2*q)


# Original smooth random fields avoid a visible crossed-sine/grid pattern.
_NOISE=[]
_rng=np.random.default_rng(7621)
for resolution in [7,17,39]:
    grid=Image.fromarray(_rng.random((resolution,resolution)).astype(np.float32)*2-1)
    _NOISE.append(np.asarray(grid.resize((SIZE,SIZE),Image.Resampling.BICUBIC)))


def turbulence(u, v, t):
    return sum(weight*np.roll(field,(int(t*13),int(-t*19)),axis=(0,1))
               for field,weight in zip(_NOISE,[.55,.30,.15]))


def smoke(t):
    # One continuous tapering plume. Curl creases modulate its interior, never a stack of discs.
    phase=t*math.tau
    spine=.13*np.sin(y*9-phase)+.065*np.sin(y*19+phase)
    width=.09+.20*np.sin(np.clip(y,0,1)*math.pi)**.8
    width*=1+.22*np.sin(y*25-phase*2)
    d=(x*.5-spine)/width
    n=turbulence(x,y,t)
    edge=1-smooth(.72,1.08,np.abs(d)+.09*n)
    envelope=smooth(.035,.17,y)*(1-smooth(.72,.94,y))
    curl=np.sin(y*30+np.arctan2(y-.45,d*.18)*2+phase)
    crease=smooth(.40,.96,curl)*(.4+.6*np.abs(d))
    light=np.clip(.038+.045*(1-d*d)+.024*n-.055*crease,.012,.105)
    col=np.dstack([light*1.12,light*.72,light*.48])
    return rgba(col,edge*envelope*(.96-.29*y)*(1-crease*.34))


def fireball(t):
    # Four unequal torn tongues peel toward +X. Dark cuts remain between them at ignition.
    n=turbulence(x,y,t*.7)
    field=np.zeros_like(x);heat=np.zeros_like(x)
    for j,(root,height,width,bend) in enumerate([(-.32,.64,.061,.09),(-.12,.83,.065,.12),(.10,.51,.052,.13),(.31,.69,.046,.055)]):
        base=[.13,.25,.08,.31][j]+t*(.13+.04*j)
        yy=(y-base)/(height*(1-.27*t))
        along=np.clip(yy,0,1)
        spine=root+bend*along+.043*np.sin(along*12-t*7+j*1.9)*along
        w=width*np.maximum(0,1-along)**1.2
        w*=1+.22*np.sin(along*37+t*6+j)+.12*n
        d=np.abs(x*.5-spine)/np.maximum(w,.003)
        torn=.15*np.sin(y*71+x*39+j+t*6)+.14*n
        body=(1-smooth(.72,1.02,d+torn))*smooth(-.04,.055,yy)*(1-smooth(.88,1.,yy))
        # Open inner rips roll and stretch independently of the silhouette.
        rip=np.exp(-((x*.5-spine-.028*np.sin(along*21+t*5+j))/(.009+.016*(1-along)))**2)
        body*=1-rip*smooth(.12,.34,along)*.84
        body*=1-smooth(.48+.03*j,1.,t)
        field=np.maximum(field,body)
        h=np.clip(1.02-.64*along-.93*t-.28*d+.10*n,0,1)
        heat=np.maximum(heat,h*body)
    # Small yellow-white ignition, no round luminous body underneath the tongues.
    core_shape=np.sqrt(((x+.24+.012*np.sin(y*49))/.065)**2+((y-.30)/.046)**2)+.10*n
    core=(1-smooth(.65,1.,core_shape))*(1-smooth(.02,.29,t))
    field=np.maximum(field,core);heat=np.maximum(heat,core)
    stops=np.array([[.28,.006,.001],[.75,.025,.002],[1,.14,.003],[1,.40,.009],[1,.77,.07],[1,.99,.73]])
    value=np.clip(heat*5,0,4.999);i=value.astype(int);f=(value-i)[...,None]
    return rgba(stops[i]*(1-f)+stops[i+1]*f,field)

def knockdown(t):
    u=x*.5;v=y
    n=turbulence(u,v,t*2)
    alpha=np.zeros_like(x);col=np.zeros((*x.shape,3))
    # Ground-hugging ochre rolls; no descending lance or vertical energy column.
    for j in range(11):
        cx=(j-5)*(.055+.019*t)
        cy=.29+.08*math.sin(j*2.7)+.055*math.sin(t*math.pi)
        rad=.08+.035*t
        d=np.sqrt(((u-cx)/rad)**2+((v-cy)/(rad*.78))**2)+.12*n
        a=(1-smooth(.65,1.1,d))*(.85-.5*t)
        light=np.clip(.42+.12*(v-cy)/rad-.1*d+.09*n,.18,.62)
        tint=np.dstack([light*1.23,light*.88,light*.55])
        col=col*(1-a[...,None])+tint*a[...,None]
        alpha+=a*(1-alpha)
    return rgba(col/np.maximum(alpha[...,None],.001),alpha)

def storm(t):
    s=SIZE*3
    # Regrow a jagged discharge tree each cell, never a closed zigzag emblem.
    rng=np.random.default_rng(511+int(t*7))
    trunk=[(.50+float(rng.uniform(-.10,.10)),.09)]
    for i in range(1,15):
        trunk.append((.49+float(rng.uniform(-.095,.095))*(1-i/22),.09+i*.048))
    paths=[trunk]
    for j in [3,5,7,9,11]:
        a,b=trunk[j];side=-1 if j%4==1 else 1
        branch=[(a,b)]
        for k in range(1,5):
            branch.append((a+side*k*.038+float(rng.uniform(-.025,.025)),b-k*.026+float(rng.uniform(-.025,.025))))
        paths.append(branch)
        paths.append([branch[2],(branch[2][0]-side*.035,branch[2][1]-.065),(branch[2][0]-side*.02,branch[2][1]-.10)])
    im=Image.new('RGBA',(s,s))
    fade=(.78+.22*math.cos(t*math.tau*3))*max(0,1-t)**.55
    for width,blur,color,opacity in [(38,11,(16,50,255),.38),(19,4,(28,107,255),.66),
                                    (9,1,(70,169,255),.96),(5,0,(225,249,255),1),(2,0,(255,255,255),1)]:
        layer=Image.new('RGBA',(s,s));d=ImageDraw.Draw(layer)
        for j,points in enumerate(paths):
            pts=[(int(a*s),int(b*s)) for a,b in points]
            w=max(1,int(width*(1 if j==0 else .40)*(1-t*.5)))
            d.line(pts,fill=(*color,int(255*opacity*fade)),width=w,joint='curve')
        if blur:layer=layer.filter(ImageFilter.GaussianBlur(blur))
        im=Image.alpha_composite(im,layer)
    # Short contact flash rooted where the trunk ends, fading before the bolt.
    u=x*.5;v=1-y
    radius=np.sqrt(((u+.01)/.085)**2+((v-.74)/.07)**2)
    flash=(1-smooth(.1,1.1,radius))*(1-smooth(.02,.44,t))
    flash_im=rgba(np.ones((*x.shape,3))*[.80,.94,1],flash)
    return Image.alpha_composite(im.resize((SIZE,SIZE),Image.Resampling.LANCZOS),flash_im)


def painted(kind,t):
    if kind == 'knockdown': return knockdown(t)
    if kind == 'storm': return storm(t)
    s=768; im=Image.new('RGBA',(s,s)); d=ImageDraw.Draw(im)
    def poly(points,c): d.polygon([(int(a*s),int(b*s)) for a,b in points],fill=c)
    rng=np.random.default_rng(982)
    fade=int(255*(1-max(0,t-.35)/.8))
    if kind in ('slash','blunt'):
        # Full designed silhouette on frame zero; five blade spikes vs seven heavy teeth.
        heavy=kind=='blunt'
        rays=([(-1.27,.34,.092),(-.63,.45,.125),(-.08,.46,.132),(.51,.39,.105),(1.31,.30,.078),(2.55,.23,.073),(-2.65,.28,.081)] if heavy else
              [(-1.15,.28,.073),(-.32,.46,.105),(.43,.37,.092),(1.70,.25,.071),(-2.58,.30,.078)])
        opening=1-smooth(.12,.42,t)
        # A single connected wedge fan opens first, then tears into independent travelling shards.
        if t<.24:
            outline=[]
            for j,(a,length,width) in enumerate(sorted(rays)):
                outline.extend([(.5+math.cos(a-.32)*.10,.5+math.sin(a-.32)*.10),
                                (.5+math.cos(a)*length,.5+math.sin(a)*length),
                                (.5+math.cos(a+.30)*.14,.5+math.sin(a+.30)*.14)])
            for scale,c in [(1.09,(174,24,5,255)),(.95,(255,104,10,255)),(.75,(255,194,43,255))]:
                poly([(.5+(a-.5)*scale,.5+(b-.5)*scale) for a,b in outline],c)
        # Opaque warm contour, orange interior, separated yellow blades and a hairline white rim.
        for j,(a,length,width) in enumerate(rays):
            a+=math.sin(j*4+t*6)*t*.38
            travel=.008+max(0,t-.14)*(.43+.06*j)
            cx=.5+math.cos(a)*travel;cy=.5+math.sin(a)*travel
            length*=1-.79*t
            width*=1-.62*t
            root=.075 if t<.24 else -.025
            def wedge(scale):
                return [(cx-math.cos(a)*root,cy-math.sin(a)*root),
                        (cx-math.sin(a)*width*scale,cy+math.cos(a)*width*scale),
                        (cx+math.cos(a)*length*scale,cy+math.sin(a)*length*scale),
                        (cx+math.sin(a)*width*.65*scale,cy-math.cos(a)*width*.65*scale)]
            poly(wedge(1.08),(193,32,7,int(fade*.90)))
            poly(wedge(.93),(255,110,13,fade))
            poly(wedge(.69),(255,201,45,fade))
            pts=wedge(.88)
            d.line([(int(pts[k][0]*s),int(pts[k][1]*s)) for k in [1,2]],fill=(255,254,221,fade),width=3)
            # The white is a thin edge and narrow sliver, never the entire spike interior.
            poly([(cx,cy),(cx+math.cos(a)*length*.65,cy+math.sin(a)*length*.65),
                  (cx-math.sin(a)*width*.19,cy+math.cos(a)*width*.19)],(255,243,151,int(fade*.90)))
        if opening>0:
            poly([(.412,.48),(.476,.426),(.536,.456),(.58,.51),(.518,.564),(.457,.548)],(255,255,242,int(255*opening)))
        if kind=='slash' and t>.12:
            for segment in range(2):
                pts=[];start=-1.4+segment*1.1+t*.6
                for side in [1,-1]:
                    for k in (range(28) if side==1 else reversed(range(28))):
                        u=k/27;a=start+u*.85
                        r=.24+t*.12+side*.025*math.sin(u*math.pi)*(1-t)
                        pts.append((.48+math.cos(a)*r,.5+math.sin(a)*r*.8))
                poly(pts,(255,153,24,int(fade*.65)))
    # Deliberately unequal tapered impact streaks, separate from central shape.
    for j in range(30 if kind=='embers' else 11):
        a=float(rng.random())*math.tau
        r=.10+float(rng.random())*.31+t*.10
        cx=.5+math.cos(a)*r; cy=.5+math.sin(a)*r
        l=(.008+float(rng.random())*(.018 if kind=='embers' else .09))*(1-t*.7)
        if kind=='embers': cy=.08+((cy+t*.37+j*.031)%.83)
        w=.002+float(rng.random())*(.003 if kind=='embers' else .007)
        poly([(cx-math.cos(a)*l,cy-math.sin(a)*l),(cx-math.sin(a)*w,cy+math.cos(a)*w),(cx+math.cos(a)*l,cy+math.sin(a)*l),(cx+math.sin(a)*w,cy-math.cos(a)*w)],((106,213,255,fade) if kind=='storm' else (255,198,71,fade)))
    return im.resize((SIZE,SIZE),Image.Resampling.LANCZOS)

KINDS=['flame','fireBurst','smoke','embers','slash','blunt','knockdown','storm']


def pack_cell(im):
    pixels=np.asarray(im).copy()
    # Smooth padding for every row; no step from opaque art to a cleared gutter.
    yy,xx=np.mgrid[:SIZE,:SIZE]
    border=np.minimum.reduce([xx,yy,SIZE-1-xx,SIZE-1-yy])
    pixels[...,3]=(pixels[...,3]*smooth(8,18,border)).astype(np.uint8)
    # RGB bleed into transparent texels protects linear interpolation at the edge.
    rgb=pixels[...,:3].astype(float);known=pixels[...,3]>0
    for _ in range(6):
        total=np.zeros_like(rgb);count=np.zeros_like(border,dtype=float)
        for axis,shift in [(0,1),(0,-1),(1,1),(1,-1)]:
            k=np.roll(known,shift,axis=axis)
            total+=np.roll(rgb,shift,axis=axis)*k[...,None];count+=k
        fill=(~known)&(count>0)
        rgb[fill]=total[fill]/count[fill,None];known|=fill
    pixels[...,:3]=rgb.astype(np.uint8)
    return Image.fromarray(pixels)


def check_atlas(file):
    atlas=np.asarray(Image.open(file).convert('RGBA'))
    assert atlas.shape==(SIZE*8,SIZE*8,4)
    cells=[]
    for row,kind in enumerate(KINDS):
        for frame in range(8):
            a=atlas[row*SIZE:(row+1)*SIZE,frame*SIZE:(frame+1)*SIZE,3]
            maximum=int(max(a[:2].max(),a[-2:].max(),a[:,:2].max(),a[:,-2:].max()))
            assert maximum==0,(kind,frame,maximum)
            yy,xx=np.where(a>0)
            cells.append(dict(clip=kind,frame=frame,border2pxMaxAlpha=maximum,
                              transparentPaddingPx=int(min(xx.min(),yy.min(),SIZE-1-xx.max(),SIZE-1-yy.max())) if len(xx) else SIZE))
    result=dict(passAll=True,cells=len(cells),maxBorderAlpha=max(c['border2pxMaxAlpha'] for c in cells),
                minimumPaddingPx=min(c['transparentPaddingPx'] for c in cells),frames=cells)
    (OUT/'fire-hit-atlas.check.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='frames'}))


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    file=OUT/'fire-hit-atlas.png'
    if '--check' in sys.argv:
        check_atlas(file);return
    atlas=Image.new('RGBA',(SIZE*8,SIZE*8))
    for row,kind in enumerate(KINDS):
        for frame in range(8):
            t=frame/8 if row==0 else frame/7
            im=flame(t) if row==0 else fireball(t) if row==1 else smoke(t) if row==2 else painted(kind,t)
            atlas.paste(pack_cell(im),(frame*SIZE,row*SIZE))
    atlas.save(file,optimize=True)
    check_atlas(file)
    print(file)

if __name__=='__main__': main()
