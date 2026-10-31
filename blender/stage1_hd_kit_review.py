"""Render-only review framing repair; never rebuilds/bakes the release."""
import bpy,os,sys,math
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build_env_stage1_hdx_kit import render_piece
args=sys.argv[sys.argv.index('--')+1:];bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args[0]))
sc=bpy.context.scene
for n in ('crate_a','crate_b','crate_c'):
 ob=bpy.data.objects[n]
 for tag,angle in [('front',0),('three-quarter',.60)]:
  # Orthographic fit derives both dimensions in camera coordinates.
  corners=[Vector(v) for v in ob.bound_box];lo=Vector(tuple(min(v[k] for v in corners) for k in range(3)));hi=Vector(tuple(max(v[k] for v in corners) for k in range(3)));centre=(lo+hi)/2;size=max(hi-lo)
  direction=Vector((math.sin(angle)*math.cos(.25),-math.cos(angle)*math.cos(.25),math.sin(.25)));cam=sc.camera;cam.location=centre+direction*size*3;cam.rotation_euler=(centre-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO'
  inverse=cam.rotation_euler.to_matrix().transposed();projected=[inverse@(v-centre) for v in corners]
  cam.data.ortho_scale=max(max(v.x for v in projected)-min(v.x for v in projected),max(v.y for v in projected)-min(v.y for v in projected))*1.15
  for o in bpy.data.objects:
   if o.type=='MESH':o.hide_render=o!=ob
  sc.render.filepath=os.path.abspath(f'progress/shots/hd-stage1/B/release/pieces/{n}-{tag}.png');bpy.ops.render.render(write_still=True)
