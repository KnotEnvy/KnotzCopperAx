"""Deterministic procedural atlases; no reference pixels. Baked height cavity + AO."""
import bpy, math, json, struct, zlib, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def noise_grid(rng,n,cells):
    """Isotropic interpolated mineral noise, independent of timber strips."""
    g=rng.random((cells+1,cells+1)).astype(np.float32)
    t=np.linspace(0,cells-.0001,n,dtype=np.float32);a=t.astype(np.int32);f=t-a;f=f*f*(3-2*f)
    return (g[a[:,None],a[None,:]]*(1-f[None,:])+g[a[:,None],a[None,:]+1]*f[None,:])*(1-f[:,None])+(g[a[:,None]+1,a[None,:]]*(1-f[None,:])+g[a[:,None]+1,a[None,:]+1]*f[None,:])*f[:,None]

def png(path, pixels):
    h,w,c=pixels.shape
    raw=b''.join(b'\x00'+row.tobytes() for row in pixels)
    def chunk(k,b):return struct.pack('!I',len(b))+k+b+struct.pack('!I',zlib.crc32(k+b)&0xffffffff)
    with open(path,'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,6))+chunk(b'IEND',b''))

def atlas(cfg,kind,size,out):
    n=size//4; y,x=np.mgrid[0:n,0:n].astype(np.float32); x/=n; y/=n
    rng=np.random.default_rng(cfg['seed']+len(kind)); al=np.empty((size,size,3),np.uint8); normal=np.empty_like(al);orm=np.empty_like(al)
    wood=[(.065,.044,.029),(.051,.037,.027),(.018,.016,.015),(.095,.065,.039)]
    palette=wood+[(.047,.043,.041),(.088,.075,.050),(.120,.064,.035),(.076,.070,.054)]+[(.105,.10,.089)]*8
    for tile in range(16):
        if tile not in cfg['used_regions'][kind]:
            y0=(3-tile//4)*n; x0=tile%4*n
            al[y0:y0+n,x0:x0+n]=np.array([65,57,48],np.uint8)
            normal[y0:y0+n,x0:x0+n]=np.array([128,128,255],np.uint8)
            orm[y0:y0+n,x0:x0+n]=np.array([255,240,0],np.uint8)
            # Consume the tile's noise draw to keep all used regions deterministic.
            rng.normal(0,.012,(n,n))
            continue
        grit=rng.normal(0,.012,(n,n)).astype(np.float32)
        broad=(np.sin(x*17+y*9+tile)+np.sin(x*33-y*19+tile*2))*.12
        if kind=='stones':
            base=np.array([(.102,.108,.111),(.093,.104,.106),(.111,.107,.099),(.087,.095,.101),(.104,.107,.102),(.090,.103,.101),(.108,.108,.104),(.099,.103,.106)][tile%8])
            coarse=noise_grid(rng,n,9);medium=noise_grid(rng,n,31);fine=noise_grid(rng,n,115);micro=noise_grid(rng,n,230)
            f=(coarse-.5)*.8+(medium-.5)*.46+(fine-.5)*.26
            fissure=np.maximum(0,1-np.abs(medium-.43)*35)*(coarse>.48)
            pits=np.maximum(0,.24-fine)*3
            h=f*.32-pits*.14-fissure*.12+(micro-.5)*.035
            value=.77+f*.75-pits*.28-fissure*.28+(micro-.5)*.15
            rgb=base[None,None,:]*value[:,:,None]
            lichen=np.clip((coarse-.55)*6,0,1)*np.clip((fine-.36)*7,0,1)
            rgb=rgb*(1-lichen[:,:,None]*.36)+np.array([.058,.063,.047])[None,None,:]*lichen[:,:,None]*.36
            # Distinct tiny pale/dark mineral inclusions; no directional grain signal.
            inclusions=np.clip((micro-.77)*8,0,1)
            rgb+=inclusions[:,:,None]*np.array([.017,.018,.017])
        elif tile in (0,1,2):
            base=np.array(palette[tile]); warp=x+np.sin(y*12+tile)*.004+np.sin(y*31+x*18)*.002
            grain=np.sin(warp*480+np.sin(y*21+tile)*2.5)
            groove=np.maximum(0,np.sin(warp*115+np.sin(y*7)*.5))**24
            knot=np.sqrt(((x-.31)*1.4)**2+((y-.62)*.55)**2)
            rings=np.sin(knot*330+np.sin(y*18)*.6)*np.exp(-knot*9)
            cross=np.exp(-np.abs(np.sin(y*88+x*5))*25) if tile==2 else 0
            mottling=noise_grid(rng,n,22)-.5
            h=.025*grain-.22*groove+.07*rings-cross*.12+grit*.3+mottling*.07
            value=.80+broad*.25+.055*grain-.35*groove+.13*rings-cross*.28+grit+mottling*.3
            rgb=base[None,None,:]*value[:,:,None]
        elif tile==3:
            base=np.array(palette[tile]); rad=np.sqrt((x-.5)**2+(y-.5)**2)
            theta=np.arctan2(y-.5,x-.5); ring=np.sin(rad*175+np.sin(theta*5)*.7)
            split=np.exp(-np.abs(np.sin(theta*3.5+.3))*90)*np.clip(rad*4,0,1)
            h=ring*.05-split*.25+grit; rgb=base[None,None,:]*(.92+ring*.09-split*.42+grit*3)[:,:,None]
        elif tile==4:
            base=np.array(palette[tile]);weather=noise_grid(rng,n,33); h=grit*.5+(weather-.5)*.12
            rust=np.clip((weather-.48)*3,0,1)
            rgb=base[None,None,:]*(.72+grit*2+broad*.3)[:,:,None]
            rgb[:,:,0]+=rust*.028;rgb[:,:,1]+=rust*.006;rgb[:,:,2]-=rust*.012
        elif tile==5:
            base=np.array(palette[tile]); weave=np.sin(x*390)*np.sin(y*390)
            folds=np.sin(x*24+y*9+np.sin(y*11))
            h=weave*.025+folds*.07+grit
            rgb=base[None,None,:]*(.9+weave*.06+folds*.13+grit*2)[:,:,None]
        elif tile==6:
            base=np.array(palette[tile]); h=grit*1.2+np.sin(y*180)*.015
            rgb=base[None,None,:]*(.91+broad*.2+grit*3)[:,:,None]
        else:
            base=np.array(palette[tile]); h=np.sin(x*71+y*45)*.08+grit*2
            rgb=base[None,None,:]*(.92+broad*.2+grit*3)[:,:,None]
        # Bake local hemispherical cavity from height neighbourhoods into colour.
        cavity=np.zeros_like(h)
        for d in (2,5,11):
            for axis in (0,1):
                cavity+=np.maximum(0,np.roll(h,d,axis)-h)+np.maximum(0,np.roll(h,-d,axis)-h)
        ao=np.clip(1-cavity*.15,.62,1)
        rgb=np.clip(rgb*ao[:,:,None],.002,cfg['rework']['stone_linear_ceiling'] if kind=='stones' else .19)
        srgb=np.where(rgb<=.0031308,rgb*12.92,1.055*rgb**(1/2.4)-.055)
        dy,dx=np.gradient(h); scale=n*cfg['normal_relief']
        vec=np.stack((-dx*scale,-dy*scale,np.ones_like(h)),axis=2); vec/=np.linalg.norm(vec,axis=2)[:,:,None]
        # PNG rows start at top, UV atlas rows start at bottom.
        y0=(3-tile//4)*n; x0=tile%4*n
        pad=max(2,int(n*.045))
        colour=np.uint8(np.clip(srgb*255,0,255));norm=np.uint8(np.clip((vec*.5+.5)*255,0,255))
        # Dilate tile edges explicitly; all face coordinates stay inside this guard.
        for p in (colour,norm):
            p[:pad]=p[pad];p[-pad:]=p[-pad-1];p[:,:pad]=p[:,pad:pad+1];p[:,-pad:]=p[:,-pad-1:-pad]
        al[y0:y0+n,x0:x0+n]=np.flipud(colour)
        normal[y0:y0+n,x0:x0+n]=np.flipud(norm)
        rough=np.clip(.94+h*.14,.87,.99) if kind=='stones' else np.clip(.92+h*.14,.84,.99)
        metal=np.zeros_like(h)
        if kind!='stones' and tile==4:
            rough=np.clip(.79+rust*.18,.79,.97);metal=.32*(1-rust)
        orm[y0:y0+n,x0:x0+n]=np.flipud(np.uint8(np.stack((np.ones_like(h),rough,metal),axis=2)*255))
    os.makedirs(out,exist_ok=True)
    colorpath=os.path.join(out,f'{kind}_albedo.png'); normalpath=os.path.join(out,f'{kind}_normal.png')
    ormpath=os.path.join(out,f'{kind}_orm.png')
    png(colorpath,al); png(normalpath,normal);png(ormpath,orm)
    mat=bpy.data.materials.new(f's1HD_{kind}_atlas'); mat.use_nodes=True; ns=mat.node_tree.nodes; ns.clear(); ln=mat.node_tree.links
    outnode=ns.new('ShaderNodeOutputMaterial'); bs=ns.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value=.91; bs.inputs['Specular IOR Level'].default_value=.2
    tex=ns.new('ShaderNodeTexImage'); tex.image=bpy.data.images.load(colorpath); tex.image.colorspace_settings.name='sRGB'
    col=ns.new('ShaderNodeVertexColor'); col.layer_name='COLOR_0'
    mul=ns.new('ShaderNodeMixRGB'); mul.blend_type='MULTIPLY'; mul.inputs[0].default_value=1
    ln.new(tex.outputs['Color'],mul.inputs[1]); ln.new(col.outputs['Color'],mul.inputs[2]); ln.new(mul.outputs[0],bs.inputs['Base Color'])
    nt=ns.new('ShaderNodeTexImage'); nt.image=bpy.data.images.load(normalpath); nt.image.colorspace_settings.name='Non-Color'
    nm=ns.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=.55; ln.new(nt.outputs['Color'],nm.inputs['Color']); ln.new(nm.outputs['Normal'],bs.inputs['Normal']); ln.new(bs.outputs[0],outnode.inputs['Surface'])
    ot=ns.new('ShaderNodeTexImage');ot.image=bpy.data.images.load(ormpath);ot.image.colorspace_settings.name='Non-Color'
    sep=ns.new('ShaderNodeSeparateColor');sep.mode='RGB';ln.new(ot.outputs['Color'],sep.inputs[0]);ln.new(sep.outputs[1],bs.inputs['Roughness']);ln.new(sep.outputs[2],bs.inputs['Metallic'])
    mat['kcaRimScale']=.2; mat['atlasCavityBaked']=True; mat['contactAO']='COLOR_0, raycast on actual retained geometry'; mat['roughnessContract']='matte 0.91'
    return mat,[colorpath,normalpath,ormpath]

def contact_ao(ob,samples=10):
    me=ob.data; verts=[v.co.copy() for v in me.vertices]; faces=[list(p.vertices) for p in me.polygons]
    bvh=BVHTree.FromPolygons(verts,faces,all_triangles=False)
    normals=[Vector((0,0,0)) for _ in verts]
    for p in me.polygons:
        for vi in p.vertices:normals[vi]+=p.normal
    values=[]
    for i,(p,n) in enumerate(zip(verts,normals)):
        if n.length<1e-5:n=Vector((0,0,1))
        n.normalize(); u=n.cross(Vector((0,0,1)) if abs(n.z)<.9 else Vector((0,1,0))).normalized(); v=n.cross(u)
        occ=0
        for j in range(samples):
            z=math.sqrt((j+.5)/samples); a=j*2.3999632297; r=math.sqrt(1-z*z)
            direction=(u*(math.cos(a)*r)+v*(math.sin(a)*r)+n*z).normalized()
            hit=bvh.ray_cast(p+n*.002,direction,.22)
            if hit[0] is not None:occ+=(1-hit[3]/.22)
        values.append(max(.48,1-.58*occ/samples))
    attr=me.color_attributes['COLOR_0']
    for li,loop in enumerate(me.loops):
        old=attr.data[li].color; ao=values[loop.vertex_index]; attr.data[li].color=(old[0]*ao,old[1]*ao,old[2]*ao,1)
    return {'samples':samples,'min':min(values),'mean':sum(values)/len(values),'distance_m':.22}
