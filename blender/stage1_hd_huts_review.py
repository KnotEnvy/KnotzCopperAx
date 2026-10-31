"""A2 neutral higher-exposure per-hut comparisons; run via blender-run only."""
import os, sys, json, math, argparse, re
import bpy
import numpy as np
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from build_env_stage1_kit_hd import CONFIG, donor_render_materials, set_vertex_render_material
ROOT=os.path.dirname(HERE)

def load(file,label):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(file))
    obs=[o for o in bpy.context.scene.objects if o not in before and o.type=='MESH']
    for o in obs:
        o.name=re.sub(r'\.\d+$','',o.name)+'__'+label
        o.hide_render=True
    donor_render_materials(obs)
    for m in {m for o in obs for m in o.data.materials if m}:set_vertex_render_material(m)
    return obs

def measures(groups,meta,out):
    report={'definition':{'pitch':'least-squares physical unburnt mid-pitch reed plane; exposed frame rise/run for gutted huts',
        'overhang':'median front eave-tip extent over 16 local-width bins minus front wall plane, in metres',
        'outline':'alpha-tested straw canopy envelope at matched stage yaw/pitch; frame above wall for gutted huts'},'huts':{}}
    for s in CONFIG['specs']:
        seed,w,d,rise,collapse,hu,gutted,yaw=s
        entry={}
        for label,obs in groups.items():
            fit={} if label=='low' else meta[label]['hd']['frameFit'][str(seed)]
            scale=fit.get('scale',[1,1,1]);shift=fit.get('translation_baked',[0,0,0])
            if gutted:
                angle=math.degrees(math.atan2(rise*scale[2],d/2*scale[1]))
                body=next(o for o in obs if o.name==f'hut_{seed}__{label}')
                p=np.array([v.co[:] for v in body.data.vertices])
                raw=(p-np.array(shift))/np.array(scale)
                tips=p[(raw[:,1]<-d/2-.20)&(raw[:,2]>1.72)&(raw[:,2]<2.32)]
                wall=d/2*scale[1]-shift[1]
                overhang=float(np.quantile(-tips[:,1],.99))-wall
                entry[label]={'roof_pitch_deg':round(angle,2),'eave_overhang_m':round(overhang,3),
                              'basis':'exposed end rafter rise/run and 99th-percentile rafter-tip projection; no thatch'}
                continue
            o=next(o for o in obs if o.name==f'straw_{seed}__{label}')
            p=np.array([v.co[:] for v in o.data.vertices])
            color=np.zeros((len(p),3));ca=o.data.color_attributes.active_color
            for loop in o.data.loops:color[loop.vertex_index]=ca.data[loop.index].color[:3]
            raw=(p-np.array(shift))/np.array(scale)
            good=(raw[:,1]<-.35)&(raw[:,1]>-d/2*.90)&(raw[:,2]>2.65)&(raw[:,2]<2.05+rise-.25)&(np.max(color,axis=1)>.2)
            good &= np.abs(raw[:,0])<w/2-.35
            samples=p[good]
            if len(samples)<20:raise RuntimeError(f'No roof samples {seed} {label}')
            coef=np.linalg.lstsq(np.column_stack((np.ones(len(samples)),samples[:,0],-samples[:,1])),samples[:,2],rcond=None)[0]
            angle=math.degrees(math.atan(abs(coef[2])))
            tips=[]
            front=p[raw[:,1]<-d/2]
            bins=np.linspace(np.quantile(front[:,0],.03),np.quantile(front[:,0],.97),17)
            for x0,x1 in zip(bins,bins[1:]):
                q=front[(front[:,0]>=x0)&(front[:,0]<=x1)]
                if len(q):tips.append(float((-q[:,1]).max()))
            wall=d/2*scale[1]-shift[1]
            entry[label]={'roof_pitch_deg':round(angle,2),'plane_samples':len(samples),
                'eave_overhang_m':round(float(np.median(tips))-wall,3),
                'front_wall_plane_m':round(wall,4),'fit_rms_m':round(float(np.sqrt(np.mean((samples[:,2]-np.column_stack((np.ones(len(samples)),samples[:,0],-samples[:,1]))@coef)**2))),4)}
        report['huts'][f'hut_{seed}']=entry
    with open(os.path.join(out,'roof-measurements.json'),'w')as f:json.dump(report,f,indent=2)
    print('[A2 review] measurements',json.dumps(report),flush=True)

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True);ap.add_argument('--out',required=True);ap.add_argument('--seeds',default='3,5,7,11,13,19,17');ap.add_argument('--measure-only',action='store_true')
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);os.makedirs(a.out,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    files={'low':CONFIG['donor'],'pass1':os.path.join(CONFIG['out'],'release-pass1/env_stage1_kit.png.glb'),'pass2':a.candidate}
    groups={label:load(file,label)for label,file in files.items()}
    meta={label:json.load(open(os.path.join(os.path.dirname(file),'env_stage1_kit.hd.json')))for label,file in files.items()if label!='low'}
    measures(groups,meta,a.out)
    if a.measure_only:return
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=True
    scene.render.resolution_x=1200;scene.render.resolution_y=675;scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.7
    scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.7
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.06));ground=bpy.context.object
    m=bpy.data.materials.new('neutral grey');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.18,.18,.18,1);bs.inputs['Roughness'].default_value=1;ground.data.materials.append(m)
    for name,power,pos,size in [('studio_key',1200,(-5,-7,9),6),('studio_fill',800,(6,-3,7),7),('studio_back',1100,(2,5,8),5)]:
        l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,2.4))-o.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('stage pitch neutral camera');cam=bpy.data.objects.new(data.name,data);bpy.context.collection.objects.link(cam);scene.camera=cam
    data.type='PERSP';data.sensor_fit='VERTICAL';data.sensor_height=32;data.lens=32/(2*math.tan(math.radians(32)/2))
    rays=[]
    for seed in map(int,a.seeds.split(',')):
        s=next(s for s in CONFIG['specs']if s[0]==seed);height=6.07 if seed in(3,7,13)else 4.93;target=Vector((0,0,2.55 if height==6.07 else 2.2));ray=Vector((0,-13.8,2.3)).normalized();dist=height/(.60*2*math.tan(math.radians(32)/2));cam.location=target+ray*dist;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
        for label,obs in groups.items():
            active=[o for o in obs if o.name in(f'hut_{seed}__{label}',f'straw_{seed}__{label}')]
            for o in active:o.hide_render=False;o.rotation_euler.z=s[7]
            scene.render.filepath=os.path.join(a.out,f'hut_{seed}-{label}.png');bpy.ops.render.render(write_still=True)
            for o in active:o.hide_render=True;o.rotation_euler.z=0
            print('[A2 review] studio',seed,label,flush=True)
        rays.append({'seed':seed,'camera':list(cam.location),'target':list(target),'view_ray':list(ray),'vertical_fov':32,'yaw':s[7],'height_fraction':.60,'exposure_ev':.7,'neutral_light':True})
    with open(os.path.join(a.out,'cameras.json'),'w')as f:json.dump(rays,f,indent=2)
if __name__=='__main__':main()
