import bpy,sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build_env_stage1_hdx_kit import render_piece
a=sys.argv[sys.argv.index('--')+1:];bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0]));out=os.path.abspath(a[1]);os.makedirs(out,exist_ok=True)
sc=bpy.context.scene;sc.cycles.samples=8;sc.view_settings.exposure=1
for ob in sc.objects:
    if ob.type=='LIGHT':ob.data.color=(1,1,1)
mat=bpy.data.materials.new('mineral diagnostic clay');mat.diffuse_color=(.18,.18,.18,1);mat.use_nodes=True;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.18,.18,.18,1)
sc.view_layers[0].material_override=mat
for name in ['stone_hd_0','stone_hd_2','stone_hd_6','sack_a']:
    render_piece(bpy.data.objects[name],os.path.join(out,name+'-clay.png'),.60)
