"""Read-only geometric diagnostics on B's authored GLB/Blend, through blender-run."""
import bpy,bmesh,sys,json,os
args=sys.argv[sys.argv.index('--')+1:]
if args[0].endswith('.blend'):bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args[0]))
else:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=os.path.abspath(args[0]))
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7)
 bad=[e for e in bm.edges if not e.is_manifold and not e.is_boundary]
 if bad:print('NONMANIFOLD',o.name,len(bad),[tuple(round(x,4) for x in e.verts[0].co) for e in bad[:8]],flush=True)
 bm.free()
