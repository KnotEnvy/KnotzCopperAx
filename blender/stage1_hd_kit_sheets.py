"""Render every retained piece twice under dusk and neutral studio illumination.
Render only: preserves source .blend / GLBs. Run through blender-run.
"""
import bpy,sys,os,json,math
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];source=os.path.abspath(args[0]);out=os.path.abspath(args[1]);os.makedirs(out,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=source)
report=json.load(open(os.path.join(os.path.dirname(source),'build-report.json')))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=8;sc.cycles.use_denoising=True
sc.render.image_settings.file_format='PNG';sc.render.resolution_percentage=100
originals={n:bpy.data.objects[n] for n in report['nodes']}
for ob in originals.values():ob.hide_render=True
direction=Vector((0,-math.cos(.25),math.sin(.25)));quat=(-direction).to_track_quat('-Z','Y');right=quat@Vector((1,0,0));up=quat@Vector((0,1,0))
cam=sc.camera;cam.rotation_euler=quat.to_euler();cam.data.type='ORTHO'
dusk=[(ob,ob.data.energy,tuple(ob.data.color)) for ob in sc.objects if ob.type=='LIGHT']
for kind in ['stones','props','palisade']:
    names=[n for n,v in report['nodes'].items() if v['file']==kind];rows=math.ceil(len(names)*2/4);W=12.8;H=rows*3.4;copies=[]
    for i,n in enumerate(names):
        ob=originals[n]
        for view,angle in enumerate([0,.60]):
            at=i*2+view;col=at%4;row=at//4;rot=Matrix.Rotation(angle,4,'Z')
            corners=[rot@Vector(v) for v in ob.bound_box];xs=[p.dot(right) for p in corners];ys=[p.dot(up) for p in corners]
            scale=min(2.85/(max(xs)-min(xs)),2.68/(max(ys)-min(ys)));centre=right*((max(xs)+min(xs))/2)+up*((max(ys)+min(ys))/2)
            target=right*((col+.5)*3.2-W/2)+up*(H/2-(row+.5)*3.4+.12)
            cp=ob.copy();cp.data=ob.data;sc.collection.objects.link(cp);cp.parent=None;cp.matrix_world=Matrix.Translation(target-centre*scale)@Matrix.Scale(scale,4)@rot;cp.hide_render=False;copies.append(cp)
    cam.location=direction*40;cam.data.ortho_scale=H
    sc.render.resolution_x=1600;sc.render.resolution_y=rows*425
    for light in ['dusk','neutral']:
        for ob,power,color in dusk:
            ob.data.energy=power if light=='dusk' else {'key':2.8,'fill':1.0,'rim':.8}.get(ob.name,1)
            ob.data.color=color if light=='dusk' else (1,1,1)
        sc.view_settings.exposure=0 if light=='dusk' else report['config']['rework']['studio_exposure']
        bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(*((.06,.055,.12) if light=='dusk' else (.18,.18,.18)),1);bg.inputs[1].default_value=.5 if light=='dusk' else .7
        sc.render.filepath=os.path.join(out,kind+'-'+light+'-raw.png');bpy.ops.render.render(write_still=True)
        print('[B2-sheet]',kind,light,'COMPLETE',flush=True)
    for cp in copies:bpy.data.objects.remove(cp,do_unlink=True)
print('[B2-sheet] ALL COMPLETE',flush=True)
