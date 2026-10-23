"""Original numpy reed cards: no reference pixels. Called by stage1 kit wrapper."""
import bpy, numpy as np, random, math

def material():
    # Three overlapping beds of individual curved stalks, with naturally broken tips.
    w,h=1024,512; yy,xx=np.mgrid[0:h,0:w]; y=yy/(h-1)
    rgb=np.zeros((h,w,3),np.float32);rgb[:]=(.21,.17,.11)
    alpha=np.zeros((h,w),np.float32);height=np.zeros_like(alpha)
    rng=random.Random(1127)
    for layer in range(3):
        for i in range(115):
            cx=(i+rng.uniform(-.35,.35))/115
            length=min(.995,rng.uniform(.67,.94)+.055*math.sin(i*.73)) if layer==2 else rng.uniform(.54,.86)
            width=rng.uniform(1.5,3.4);phase=rng.random()*6.28
            centre=cx*w+np.sin(y*4+phase)*rng.uniform(2,7)+y*y*rng.uniform(-9,9)
            dist=np.abs(xx-centre);radius=width*(1-.58*y**3)
            mask=(dist<radius)&(y<length)&(y>.015)
            rib=np.sqrt(np.clip(1-(dist/np.maximum(radius,.1))**2,0,1))
            tone=rng.uniform(.64,1.18)
            grey=rng.random()>.45
            base=np.array((.56,.51,.40) if grey else (.64,.47,.27))*tone
            lit=.50+.50*rib+.05*np.sin(y*135+phase)
            # Dark compressed root; brighter raised fringe.
            lit*=.52+.48*np.clip(y/.20,0,1)
            rgb[mask]=(base[None,None,:]*lit[:,:,None])[mask]
            height[mask]=(rib*.65+layer*.24)[mask]
            alpha[mask]=1
    # Normal map from cylindrical reed relief; opaque mip interiors retain coverage.
    gy,gx=np.gradient(height);norm=np.stack((-gx*2.8,gy*2.8,np.ones_like(gx)),axis=-1)
    norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
    def image(name,data,noncolor=False):
        im=bpy.data.images.new(name,width=w,height=h,alpha=True)
        if noncolor:im.colorspace_settings.name='Non-Color'
        im.pixels.foreach_set(np.ascontiguousarray(data[::-1],dtype=np.float32).ravel());im.pack();return im
    albedo=image('Ashen_straw_fringe_RGBA',np.dstack((rgb,alpha)))
    normal=image('Ashen_straw_fringe_normal',np.dstack((norm*.5+.5,np.ones_like(alpha))),True)
    mat=bpy.data.materials.new('Ashen_alpha_straw');mat.use_nodes=True
    mat.surface_render_method='DITHERED';mat.use_transparency_overlap=False
    n=mat.node_tree.nodes;l=mat.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=.98
    tx=n.new('ShaderNodeTexImage');tx.image=albedo;l.new(tx.outputs['Color'],bs.inputs['Base Color']);l.new(tx.outputs['Alpha'],bs.inputs['Alpha'])
    nt=n.new('ShaderNodeTexImage');nt.image=normal;nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.7
    l.new(nt.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs[0],bs.inputs['Normal'])
    return mat

def roof(B,C,rng,hx,H,slope,D,N,hole,paint,rim,side):
    def clipgrid(make,nu,nv,emit,edge=None):
        grid=[[make(i/nu,j/nv) for i in range(nu+1)] for j in range(nv+1)]
        for j in range(nv):
            for i in range(nu):
                for tri in [[grid[j][i],grid[j][i+1],grid[j+1][i+1]],[grid[j][i],grid[j+1][i+1],grid[j+1][i]]]:
                    poly=[];cut=[]
                    for a,b in zip(tri,tri[1:]+tri[:1]):
                        inside=hole(a[0],a[1])>=1
                        if inside:poly.append(a)
                        if inside!=(hole(b[0],b[1])>=1):
                            lo,hi=a,b
                            for _ in range(9):
                                mid=tuple((lo[k]+hi[k])*.5 for k in range(5))
                                if (hole(mid[0],mid[1])>=1)==inside:lo=mid
                                else:hi=mid
                            poly.append(mid);cut.append(mid)
                    if len(poly)>2:emit(poly)
                    if len(cut)==2 and edge:edge(*cut)
    from mathutils import Vector
    # Recess the opaque core behind the fringes and shorten its eave silhouette.
    def core(u,t):
        x=-hx-.38+u*(hx*2+.76);v=t*(slope-.03)
        return x,v,Vector((x,0,H))+D*v-N*.035,u,t
    clipgrid(core,30,20,lambda p:B.face([a[2] for a in p],1,[(a[3],a[4]) for a in p],(.23,.21,.18)))
    for row in range(8):
        x=-hx-.48
        while x<hx+.40:
            width=min(rng.uniform(.65,1.05),hx+.52-x);start=row*slope/8-.10+rng.uniform(-.065,.065)
            length=slope/8+rng.uniform(.22,.29);phase=rng.random()*6.28
            def card(u,t):
                px=x+width*u+.025*math.sin(t*3+phase)
                v=start+t*length+.025*math.sin(u*7+phase)*t
                # Top course sits above the next root; tips curl away from pitch.
                lift=.055+(7-row)*.009+.075*t*t+.012*math.sin(u*7+phase)
                return px,v,Vector((px,0,H))+D*v+N*lift,u,t
            def emit(p):
                C.face([a[2] for a in p],-1,[(a[3],1-a[4]) for a in p],
                       [paint(a[0],a[1]) for a in p],smooth=True)
            def edge(a,b):
                # A physical, broad combustion bed follows the cut surface.
                # The old ribbon ran down the thickness, presenting only a pixel
                # to the camera. This band runs OUT across the visible pitch.
                def outward(p):
                    dx=hole(p[0]+.015,p[1])-hole(p[0]-.015,p[1])
                    dv=hole(p[0],p[1]+.015)-hole(p[0],p[1]-.015)
                    return (Vector((dx,0,0))+D*dv).normalized()
                aa,bb=a[2]+N*.012,b[2]+N*.012
                oa,ob=outward(a),outward(b)
                wave=.5+.5*math.sin((a[0]+b[0])*9+(a[1]+b[1])*6)
                width=.055+.055*wave
                # Carbon thickness and ash-black outer lip, with orange pockets
                # across a continuous dull-red bed rather than a dashed outline.
                B.face([aa,bb,bb+ob*(width+.07),aa+oa*(width+.07)],1,col=(.026,.030,.034))
                hot=.07+.07*wave
                B.face([aa+N*.006,bb+N*.006,bb+ob*width+N*.006,aa+oa*width+N*.006],1,
                       col=(.028,.032,.035),ember=[hot,hot*.85,.005,.012])
                # Small incandescent stalk ends sit in a dark, continuous bed.
                # Their thin divisions remain charcoal instead of flat peach.
                steps=max(1,int((bb-aa).length/.025))
                for j in range(steps):
                    t=(j+.2)/steps;p=aa.lerp(bb,t);out=oa.lerp(ob,t).normalized()
                    tangent=(bb-aa).normalized()*.008
                    length=width*rng.uniform(.35,.95)
                    weight=rng.uniform(.10,.30) if rng.random()<.75 else .025
                    B.face([p-tangent+N*.012,p+tangent+N*.012,p+tangent+out*length+N*.012,p-tangent+out*length+N*.012],1,
                           col=(.025,.03,.032),ember=[weight,weight,.008,.008])
                B.face([aa,aa-N*.15,bb-N*.15,bb],1,col=(.025,.029,.032),ember=[.035,.002,.003,.05])
                rim.append(tuple((aa+bb)*.5+(oa+ob)*width*.18))
                if rng.random()<.58:
                    p=aa+oa*(width+.05);mid=aa-oa*.045+N*.055;end=mid+D*.045+N*.09
                    B.beam(p,mid,.015,col=(.035,.041,.046),ember=.025)
                    B.beam(mid,end,.007,col=(.065,.038,.015),ember=.11+.12*wave)
            # Resolve char on the cards themselves. Spend geometry only around
            # the aperture; far courses need no dense grid to hold their curl.
            near=side==-1 and min(hole(x+width*u,start+length*t) for u in (0,.5,1) for t in (0,.5,1))<1.75
            clipgrid(card,6 if near else 2,5 if near else 3,emit,edge if side==-1 else None)
            x+=width*.98
