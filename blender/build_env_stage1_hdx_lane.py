"""Builder C's world-aligned High-only lane (F1 fix round: re-sculpted rut network), exported only to owned scratch."""
from pathlib import Path
import json
import sys
import time
import bpy
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from stage1_hd_ground_common import args,reset,pbr,island_assert,export,counts,workbench_render,studio_render,dump,ROOT

CONFIG=dict(name='lane_hd',triangle_budget=400000,origin=(0,0,0),seed=34103)


def build_lane(a):
    f=np.load(a.field/'lane_mesh.npz');v=f['vertices'];tri=f['triangles'];uv=f['uv']
    me=bpy.data.meshes.new('lane_hd_displaced_clay');me.from_pydata(v.tolist(),[],tri.tolist());me.update()
    ob=bpy.data.objects.new(CONFIG['name'],me);bpy.context.collection.objects.link(ob)
    layer=me.uv_layers.new(name='UVMap')
    loops=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',loops)
    layer.data.foreach_set('uv',uv[loops].ravel())
    # Keep the broad cut walls and clod faces planar; smooth the quiet crown.
    for p in me.polygons:p.use_smooth=p.normal.z>.82
    mat=pbr('Ashen_HD_clay',{r:a.field/f'lane_{r}.png' for r in ['albedo','normal','orm']})
    me.materials.append(mat)
    ob['placement']='world origin; +Y up after glTF export; do not translate'
    ob['height_contract']='terrainH(x,z) + authored relief; belt -0.079..0.049m; edge delta exactly zero'
    audit=json.loads((a.field/'field-audit.json').read_text())
    report=dict(triangles=counts(ob),islands=island_assert(ob,1),field=audit)
    assert report['triangles']<=CONFIG['triangle_budget']
    # Delaunay winding must face sky in Blender Z-up.
    assert min(p.normal.z for p in me.polygons)>0
    return ob,report


def main():
    a=args('HD r34 ground');a.out.mkdir(parents=True,exist_ok=True);reset();t=time.time()
    ob,report=build_lane(a);print('[lane-hd] geometry/assertions complete',flush=True)
    path=a.out/'env_stage1_hdx_lane.hd.glb';export([ob],path)
    side=dict(version=1,revision='hd-r34-F1-lane-resculpt',node='lane_hd',units='metres',up='+Y',origin=[0,0,0],
              worldWindow=dict(x=[-20,76],z=[-16,8]),placement='add at world origin without transform',
              maps=report['field']['maps'],uv=report['field']['uv'],
              beltReliefCm=report['field']['belt_relief_cm'],edgeFeatherMetres=.5,
              terrainIntegration='Low terrain must be removed beneath this sheet, including trough lows; polygon clip the covered window rather than overlaying it',
              triangles=report['triangles'],fieldAudit='field-audit.json',
              material='standard PBR; opaque; metal=0; no emissive; matte surrounds and seven dim pools',
              fix=dict(round='F1 (board r1: lane read as two straight pale lines)',
                       rutNetwork='per-screen hand-authored paths: s0 cart pair front→back that forks around a puddle; s1 diagonal pair ending in churn at the gutted hut + a single crossing; s2 two pairs braiding (X), one ending in churn',
                       tracks=report['field'].get('tracks'),puddles=report['field'].get('puddles'),churn=report['field'].get('churn'),
                       ashMeanLinearLuma=report['field'].get('ash_mean_linear_luma'),ashCoveragePct=report['field'].get('ash_coverage_pct')))
    dump(a.out/'env_stage1_hdx_lane.hd.json',side)
    report['seconds']=time.time()-t;report['path']=str(path);dump(a.out/'lane-build-report.json',report)
    if a.renders:
        panels=ROOT/'progress/shots/hd-stage1/F1';panels.mkdir(parents=True,exist_ok=True)
        for s in range(3):
            d=json.loads((ROOT/f'progress/shots/hd-stage1/baseline/high-1600/s{s}-2P-brann-gorrim.details.json').read_text())['camera']
            conv=lambda p:(p[0],-p[2],p[1])
            workbench_render(panels/f'lane-s{s}-game-camera.png',conv(d['position']),conv(d['lookAt']),d['fov'])
            cx=[5.2,21.0,44.4][s]
            studio_render(panels/f'lane-s{s}-neutral-studio.png',(cx,-8,9),(cx,0,0),ortho=11)
    print('[lane-hd] done',report['triangles'],str(path),flush=True)


if __name__=='__main__':main()
