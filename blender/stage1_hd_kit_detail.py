"""Render-only neutral detail evidence from the single release .blend."""
import bpy,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build_env_stage1_hdx_kit import render_piece
a=sys.argv[sys.argv.index('--')+1:];bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0]));out=os.path.abspath(a[1]);os.makedirs(out,exist_ok=True)
sc=bpy.context.scene;sc.cycles.device='CPU';sc.cycles.samples=16;sc.view_settings.exposure=1
sc.render.resolution_x=1200;sc.render.resolution_y=1200
bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.7
for ob in sc.objects:
    if ob.type=='LIGHT':ob.data.color=(1,1,1);ob.data.energy={'key':2.8,'fill':1,'rim':.8}.get(ob.name,1)
for name in ['cart','watchtower','stone_hd_0','stone_hd_2','stone_hd_6','stake_2','stake_4','barrel_a','sack_b']:
    render_piece(bpy.data.objects[name],os.path.join(out,name+'-neutral.png'),.60)
    print('[B2-detail]',name,'COMPLETE',flush=True)
