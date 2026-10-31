"""Per-placeable attachment audit; overlapping library nodes cannot hide gaps."""
import bpy,os,sys,json,types
args=sys.argv[sys.argv.index('--')+1:]
qa=types.ModuleType('qa');qa.__file__=os.path.abspath('.claude/skills/kca-model-builder/scripts/qa_model.py')
exec(open(qa.__file__).read().split('sys.exit(1 if main()')[0],qa.__dict__)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=os.path.abspath(args[0]))
report={}
for ob in qa.mesh_objects():
    parts,info,floating,inverted,hygiene,bms=qa.geometry_report([ob],.003)
    # Only intentionally detached ground dressing may be a separate component.
    grounded=[p for p in floating if p['bbox_min'][2]<=.004]
    invalid=[p for p in floating if p not in grounded]
    report[ob.name]={'islands':len(parts),'grounded_components':grounded,'unattached':invalid,'inverted':inverted,'hygiene':hygiene}
    print('[B2-attachment]',ob.name,'unattached',len(invalid),'grounded',len(grounded),flush=True)
    for bm in bms.values():bm.free()
with open(args[1],'w') as f:json.dump(report,f,indent=2)
assert not any(v['unattached'] or v['inverted'] for v in report.values()),'Per-node attachment FAIL: '+str({k:len(v['unattached']) for k,v in report.items() if v['unattached']})
