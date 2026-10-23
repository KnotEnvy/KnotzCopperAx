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
    # Separated fuel roots, rather than a continuous luminous ellipse underneath the licks.
    phase=t*math.tau
    noise=turbulence(x,y,t*2)
    field=np.zeros_like(x);heat=np.zeros_like(x)
    for j in range(4):
        base_x=-.58+j*.37
        height=.30+.55*(.5+.5*math.sin(phase+j*2.4))
        width=.19+.028*math.sin(phase*2+j*3)
        yy=y/height
        bend=base_x+.19*np.sin(yy*6-phase+j)*yy+.15*np.sin(phase+j*3)*yy*yy
        w=width*np.maximum(0,1-yy)**1.18+.003
        d=np.abs(x-bend)/w
        torn=.12*noise+.08*np.sin(x*39+y*43-phase*3)
        body=(1-smooth(.83,1.02,d+torn))*(1-smooth(.86,1.02,yy))*smooth(.035,.10,y)
        lick=np.clip(.96-.74*yy-.32*d+.12*np.sin(y*35+x*21-phase*4)+.13*noise,0,1)
        # Narrow sinuous hot filaments inside each tongue, with cool breaks between them.
        filament=np.exp(-((x-bend+.025*np.sin(yy*23-phase*3+j))/(w*.17+.004))**2)
        lick=np.clip(lick+filament*.39*(1-yy),0,1)
        # Deep curved channels remain visible even when several ambient layers overlap.
        channel=np.exp(-((x-bend-w*.36*np.sin(yy*8+j))/(w*.25+.003))**2)
        body*=1-channel*smooth(.13,.33,yy)*.88
        field=np.maximum(field*(1-channel*smooth(.20,.40,yy)*.26),body)
        heat=np.maximum(heat,lick*body*.86)
        # A detached curling tip changes position, brightness and silhouette every loop cell.
        cx=base_x+.18*math.sin(phase+j);cy=height+.07
        tip=np.sqrt(((x-cx)/.05)**2+((y-cy)/.055)**2)
        fleck=(1-smooth(.55,1.05,tip))*max(0,math.sin(phase+j*2))
        field=np.maximum(field,fleck);heat=np.maximum(heat,fleck*.55)
    field*=smooth(.025,.09,y+.012*np.sin(x*19+phase))
    # Fuel breaks stay dark even when the consumer overlaps several phased cards.
    roots=np.maximum.reduce([np.exp(-((x-c)/.17)**4) for c in [-.58,-.21,.16,.53]])
    field*=1-(1-roots)*(1-smooth(.10,.31,y))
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
    spine=.055*np.sin(y*8-phase)+.025*np.sin(y*17+phase)
    width=.10+.18*np.sin(np.clip(y,0,1)*math.pi)**.8
    width*=1+.13*np.sin(y*23-phase*2)
    d=(x*.5-spine)/width
    n=turbulence(x,y,t)
    edge=1-smooth(.62,1.14,np.abs(d)+.19*n)
    envelope=smooth(.035,.17,y)*(1-smooth(.72,.94,y))
    crease=np.zeros_like(x)
    for j,cy in enumerate([.23,.44,.65,.80]):
        dx=x*.5-spine+(-1 if j%2 else 1)*.075
        dy=y-cy
        radius=np.sqrt((dx/.16)**2+(dy/.14)**2)
        curl=np.sin(np.arctan2(dy,dx)*1.4-radius*6+phase*.6+j)
        crease=np.maximum(crease,smooth(.38,.94,curl)*(1-smooth(.5,1.45,radius)))
    # Atlas is sRGB: values near .04 decoded to .003 linear and disappeared after grading.
    # Charcoal rolls now retain a visible shaded face with nearly black curl creases.
    light=np.clip(.29+.095*(1-d*d)+.038*n-.16*crease,.12,.43)
    col=np.dstack([light*1.06,light*.94,light*.87])
    return rgba(col,edge*envelope*(.96-.29*y)*(1-crease*.34))


def fireball(t):
    # Four unequal torn tongues peel toward +X. Dark cuts remain between them at ignition.
    n=turbulence(x,y,t*.7)
    field=np.zeros_like(x);heat=np.zeros_like(x)
    for j,(root,height,width,bend) in enumerate([(-.34,.57,.105,.07),(-.08,.78,.114,.13),(.22,.54,.094,.12)]):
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
        rip=np.exp(-((x*.5-spine-.055*np.sin(along*15+t*5+j))/(.007+.012*(1-along)))**2)
        body*=1-rip*smooth(.42,.65,along)*.65
        body*=1-smooth(.48+.03*j,1.,t)
        field=np.maximum(field,body)
        h=np.clip(1.13-.43*along-.74*t-.70*d+.06*n,0,1)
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
        # A single five/six-tooth silhouette with a continuous thermal ramp, never
        # separately outlined, nested triangles. Same heavy recipe scales to light.
        rays=[(-1.23,.31,.105),(-.46,.44,.14),(.12,.47,.15),(.84,.34,.12),(2.15,.26,.09),(-2.73,.31,.11)]
        if kind=='slash': rays.pop(4)
        U=x*.5; V=.5-y
        alpha=np.zeros_like(x); heat=np.zeros_like(x)
        for j,(a,length,width) in enumerate(rays):
            a+=math.sin(j*3.7+t*4)*t*.32
            travel=max(0,t-.48)*(.69+.04*j)
            cx=math.cos(a)*travel;cy=math.sin(a)*travel
            length*=1-.68*t;width*=1-.48*t
            root=-.065 if t<.55 else .018
            pts=[(cx+math.cos(a)*root,cy+math.sin(a)*root),
                 (cx-math.sin(a)*width,cy+math.cos(a)*width),
                 (cx+math.cos(a)*length*.70-math.sin(a)*width*.12,cy+math.sin(a)*length*.70+math.cos(a)*width*.12),
                 (cx+math.cos(a)*length,cy+math.sin(a)*length),
                 (cx+math.sin(a)*width*.61,cy-math.cos(a)*width*.61)]
            mask=Image.new('L',(s,s));md=ImageDraw.Draw(mask)
            md.polygon([(int((u+.5)*s),int((v+.5)*s)) for u,v in pts],fill=255)
            coverage=np.asarray(mask.resize((SIZE,SIZE),Image.Resampling.LANCZOS)).astype(float)/255
            along=(U-cx)*math.cos(a)+(V-cy)*math.sin(a)
            cross=-(U-cx)*math.sin(a)+(V-cy)*math.cos(a)
            span=width*np.maximum(.08,1-along/max(length,.001))
            ridge=np.clip(1-np.abs(cross+span*.15)/np.maximum(span,.001),0,1)
            value=.20+.61*ridge-.17*np.maximum(0,along)/max(length,.001)
            heat=np.maximum(heat,value*coverage)
            alpha=np.maximum(alpha,coverage)
        # Soft thermal falloff within an angular union; no flat grey polygon centre.
        ignition=(1-smooth(.42,.65,t))*np.exp(-((U/.087)**2+(V/.066)**2)*1.25)
        heat=np.maximum(heat,ignition)
        stops=np.array([[.55,.025,.002],[.92,.09,.003],[1,.30,.007],
                        [1,.60,.035],[1,.83,.22],[1,.96,.62],[1,1,.96]])
        value=np.clip(heat*6,0,5.999);index=value.astype(int);f=(value-index)[...,None]
        col=stops[index]*(1-f)+stops[index+1]*f
        alpha*=max(0,1-t)**.40
        return rgba(col,alpha)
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
