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
    # Connected turbulent tongues with narrow curled tips; no punched-out noise holes.
    phase = t * math.tau
    h = y / (.93 if not burst else .66 + .24 * math.sin(t * math.pi))
    field = np.zeros_like(x)
    heat = np.zeros_like(x)
    for j, (base, height, width) in enumerate([(-.37,.58,.22),(-.05,.95,.31),(.33,.72,.23),(-.57,.36,.13),(.58,.43,.13)]):
        yy = h / height
        bend = base + .15*np.sin(yy*7 + phase + j*1.7)*yy + .18*np.sin(phase+j)*yy**2
        w = (width * np.maximum(0, 1-yy)**.65 + .006) * (1 + .18*np.sin(yy*21+phase*2+j) + .1*np.sin(yy*43-phase*3))
        d = np.abs(x-bend) / w
        rag = .045*np.sin(x*58+y*48-phase*2) + .025*np.sin(x*103-y*71+phase)
        body = np.clip((1-d+rag)*8,0,1) * np.clip((1-yy)*30,0,1) * np.clip(y*45,0,1)
        field = np.maximum(field, body)
        heat = np.maximum(heat, np.clip(1-d*.73-yy*.7 + .05*np.sin(x*45+y*35-phase*2),0,1)*body)
    # Ragged transparent attachment, not a horizontal flame-icon baseline.
    root=.026+.025*np.sin(x*9+phase)+.012*np.sin(x*23-phase*2)
    field*=np.clip((y-root)/.09,0,1)
    if burst:
        field *= np.clip((1-t)*3,0,1)
    stops=np.array([[.58,.025,.004],[.88,.055,.008],[1,.27,.015],[1,.66,.055],[1,.92,.4],[1,.99,.84]])
    v=np.clip(heat*5,0,4.999)
    i=v.astype(int); f=(v-i)[...,None]
    col=stops[i]*(1-f)+stops[i+1]*f
    return rgba(col, field)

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
    # Round, overlapping rolls on an S spine, with open spiral creases.
    u=x*.5; v=y-.5
    col=np.zeros((*x.shape,3)); alpha=np.zeros_like(x)
    for j in range(7):
        q=j/6
        cx=.12*math.sin(q*7+t*1.8)
        cy=-.24+q*.47+t*.035
        radius=(.115+.025*math.sin(j*2.3))*(1+t*.13)
        dx=u-cx; dy=v-cy
        angle=np.arctan2(dy,dx)
        d=np.sqrt(dx*dx+dy*dy)/radius
        warped=d+.06*turbulence(u,v,t)+.07*np.sin(angle*5+j+t*2)
        edge=(1-smooth(.79,1.08,warped))
        # A rolled highlight and dark inward curl, not an outline around a disk.
        curl=np.exp(-((d-(.43+.17*np.sin(angle+j+t*2)))/.15)**2)*smooth(-.7,.4,np.sin(angle+j))
        light=np.clip(.16+.15*(1-d)+.09*dy/radius-.035*dx/radius-.10*curl, .055,.40)
        sa=edge*(.87-.25*t)
        tint=np.dstack([light*1.13,light*1.03,light*1.06])
        col=col*(1-sa[...,None])+tint*sa[...,None]
        alpha=alpha+sa*(1-alpha)
    # Elliptical envelope reaches zero >20px before any cell edge.
    envelope=1-smooth(.77,.91,np.sqrt((u/.49)**2+(v/.49)**2))
    return rgba(col/np.maximum(alpha[...,None],.001),alpha*envelope*(1-.72*t))


def fireball(t):
    if t < .08:
        return painted('blunt',0)
    u=x*.5; v=y-.5-t*.035
    expansion=.19+.15*min(1,t/.52)
    theta=np.arctan2(v,u)
    n=turbulence(u,v,t)
    # Coherent round envelope with low-frequency scallops and eroded soft edges.
    distance=np.sqrt(u*u+v*v)/expansion
    rolled=distance+.075*np.sin(theta*7+t*4)+.035*np.sin(theta*13-t*3)+.055*n
    alpha=1-smooth(.83,1.04,rolled)
    heat=np.clip(1-distance*.83+.16*n,0,1)
    # Internal advected billows shade the sphere while preserving one hot core.
    for j in range(10):
        angle=j*2.399+t*.25
        rr=expansion*(.35+.23*math.sin(j*3.3))
        cx=math.cos(angle)*rr; cy=math.sin(angle)*rr
        rad=expansion*(.35+.07*math.sin(j*4.2))
        dx=u-cx;dy=v-cy
        d=np.sqrt(dx*dx+dy*dy)/rad
        roll=np.exp(-((d-.83)/.18)**2)
        heat-=roll*(.09+.035*math.sin(j))*(.6+.4*distance)
        heat+=np.exp(-(d/.6)**2)*.075
    heat=np.clip(heat+.12*(1-t)-max(0,t-.3)*.67,0,1)
    stops=np.array([[.12,.025,.018],[.49,.041,.008],[.97,.17,.012],
                    [1,.48,.035],[1,.82,.23],[1,.99,.80]])
    value=np.clip(heat*5.8,0,4.999); i=value.astype(int);f=(value-i)[...,None]
    col=stops[i]*(1-f)+stops[i+1]*f
    soot=np.asarray(smoke(t*.65)).astype(float)/255
    mix=smooth(.34,.94,t)
    hot_alpha=alpha*(1-mix)
    smoke_alpha=soot[...,3]*mix
    out_alpha=hot_alpha+smoke_alpha*(1-hot_alpha)
    out_rgb=(col*hot_alpha[...,None]+soot[...,:3]*smoke_alpha[...,None]*(1-hot_alpha[...,None]))/np.maximum(out_alpha[...,None],.001)
    return rgba(out_rgb,out_alpha)


def knockdown(t):
    u=x*.5; v=1-y
    n=turbulence(u,v,t)
    # Slender descending hot stroke, then a low rising spray of eroding jets.
    axis=-.075+.07*np.sin(v*4+t*.6)
    width=.012+.023*(1-v)
    lance=(1-smooth(.7,1.2,np.abs(u-axis)/width))*smooth(.06,.14,v)*(1-smooth(.65,.75,v))
    field=lance*(1-smooth(.18,.76,t)); heat=lance*.73
    for j in range(9):
        a=math.pi*(.10+j*.10)
        dx=u-math.cos(a)*(.08+t*.06);dy=(.76-v)-math.sin(a)*(.08+t*.06)
        along=dx*math.cos(a)+dy*math.sin(a)
        across=-dx*math.sin(a)+dy*math.cos(a)
        length=.10+.13*(.5+.5*math.sin(j*4.1))
        taper=np.clip(1-along/length,0,1)
        jet=(1-smooth(.4,1.1,np.abs(across)/(.009+.017*taper)))
        jet*=smooth(-.04,.01,along)*(1-smooth(length*.7,length,along))
        jet*=1-smooth(.2,.95,t+.13*n+along*.7)
        field=np.maximum(field,jet*.88)
        heat=np.maximum(heat,jet*(.35+.4*taper))
    # Ochre rolling dust and angular warm fragments at the base (no mesh debris).
    dust=np.zeros_like(x)
    for j in range(9):
        cx=-.29+j*.071;cy=.77+.018*math.sin(j*3)
        d=np.sqrt(((u-cx)/(.048+t*.018))**2+((v-cy)/.035)**2)
        dust=np.maximum(dust,(1-smooth(.62,1.13,d+.12*n))*.62*(1-t*.7))
    alpha=np.maximum(field,dust)
    heat*=1-.48*t
    stops=np.array([[.23,.11,.045],[.65,.25,.055],[1,.40,.025],[1,.72,.15],[1,.93,.55]])
    value=np.clip(heat*4.8,0,3.999);i=value.astype(int);f=(value-i)[...,None]
    col=stops[i]*(1-f)+stops[i+1]*f
    for j in range(8):
        cx=-.30+j*.084+t*(j-3.5)*.013
        cy=.72-.045*math.sin(j*3.1)-t*.08+t*t*.12
        chip=(np.abs((u-cx)/.015)+np.abs((v-cy)/.022))<1
        col[chip]=[.36+.035*(j%3),.19,.075];alpha[chip]=.8*(1-t)
    alpha*=1-smooth(.40,1.0,t+.18*n)
    return rgba(col,alpha)


def storm(t):
    s=SIZE*3
    paths=[[(.62,.10),(.40,.28),(.53,.30),(.41,.46),(.55,.49),(.49,.74)],
           [(.42,.44),(.24,.31),(.29,.24),(.18,.17)],
           [(.51,.57),(.74,.40),(.68,.32),(.80,.23)],
           [(.48,.73),(.27,.63),(.31,.55),(.22,.48)]]
    im=Image.new('RGBA',(s,s))
    fade=max(0,1-t)**.65
    for width,blur,color,opacity in [(66,15,(16,50,255),.46),(35,7,(28,107,255),.76),
                                    (18,2,(70,169,255),.96),(10,0,(225,249,255),1),(5,0,(255,255,255),1)]:
        layer=Image.new('RGBA',(s,s));d=ImageDraw.Draw(layer)
        for j,points in enumerate(paths):
            pts=[(int((a+math.sin(i*7+t*12)*.008)*s),int(b*s)) for i,(a,b) in enumerate(points)]
            w=max(1,int(width*(1 if j==0 else .62)*(1-t*.5)))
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
    if kind=='slash':
        # Hand-shaped crescent, whose leading edge travels and tail tears away.
        for scale,c in [(1.13,(105,20,7,fade)),(1.0,(250,65,10,fade)),(.77,(255,171,35,fade)),(.48,(255,252,213,fade))]:
            pts=[]
            for k in range(60):
                u=k/59; a=-1.46+u*2.9
                xx=.19+.62*math.cos(a); yy=.49+.39*math.sin(a)
                thick=math.sin(u*math.pi)**.8*.19*scale*(1-.75*t)*(1+.08*math.sin(u*87+t*9))
                pts.append((xx+thick*.5+t*.08, yy))
            for k in reversed(range(60)):
                u=k/59; a=-1.46+u*2.9
                xx=.19+.62*math.cos(a); yy=.49+.39*math.sin(a)
                thick=math.sin(u*math.pi)**.8*.19*scale*(1-.75*t)*(1+.08*math.sin(u*87+t*9))
                pts.append((xx-thick+t*.08, yy))
            poly(pts,c)
    elif kind=='blunt':
        for scale,c in [(1.12,(91,27,12,fade)),(1,(255,92,19,fade)),(.78,(255,189,58,fade)),(.53,(255,254,221,fade))]:
            pts=[]
            for j in range(34):
                a=j/34*math.tau
                r=(.25+float(rng.random())*.19) if j%2==0 else (.14+float(rng.random())*.045)
                r*=scale*(1-.35*t)
                xx=.5+math.cos(a)*r
                yy=(.61 if kind=='knockdown' else .53)+math.sin(a)*r*(1.2 if kind=='knockdown' else .82)
                pts.append((xx,yy))
            poly(pts,c)
        # Broken, varying-width shock segments; broad ochre dust behind hot rim.
        for j in range(16):
            a=j/16*math.tau; radius=.25+t*.17
            pts=[]
            for k in range(9):
                aa=a+k*.022
                rr=radius+.022*math.sin(j*4+k)
                pts.append((.5+math.cos(aa)*rr,.72+math.sin(aa)*rr*.43))
            for k in reversed(range(9)):
                aa=a+k*.022; rr=radius-.018
                pts.append((.5+math.cos(aa)*rr,.72+math.sin(aa)*rr*.43))
            poly(pts,(255,183,67,fade))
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
