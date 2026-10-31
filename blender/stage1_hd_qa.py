"""Run the unmodified house QA with exact AABB pruning of its complement BVH.

Large kits have thousands of intentional components. The stock checker rebuilds
the entire 250k-triangle complement for every candidate. Prune only components
whose bounding-box distance is already > the floating threshold: none can change
an overlap or <=3mm contact decision. No parts/checks/thresholds are suppressed.
"""
import os
import sys
import json
import ast
import numpy as np
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from stage1_hd_audit import audit


def main():
    argv = sys.argv[sys.argv.index('--')+1:]
    i = argv.index('--meta')
    meta = argv[i+1]
    del argv[i:i+2]
    glb = argv[argv.index('--glb')+1]
    out = argv[argv.index('--out')+1]
    os.makedirs(out, exist_ok=True)
    assert audit(glb, meta, os.path.join(out, 'contract-audit.json'))['status'] == 'PASS'
    threshold = float(argv[argv.index('--float-mm')+1])/1000 if '--float-mm' in argv else .003
    qa_path = os.path.join(ROOT, '.claude/skills/kca-model-builder/scripts/qa_model.py')
    tree = ast.parse(open(qa_path).read(), qa_path)
    # The house script calls main() unconditionally; load its identical function
    # definitions first so the exact spatial optimization can be installed.
    tree.body = [node for node in tree.body if not (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call) and
        ((isinstance(node.value.func, ast.Name) and node.value.func.id == 'main') or
         (isinstance(node.value.func, ast.Attribute) and isinstance(node.value.func.value, ast.Name) and node.value.func.value.id == 'sys' and node.value.func.attr == 'exit')))]
    qa = {'__name__':'hd_house_qa', '__file__':qa_path}
    exec(compile(tree, qa_path, 'exec'), qa)
    bounds = []
    stats = {'method':'AABB lower-distance bound; identical overlap / floating threshold decisions', 'threshold_m':threshold, 'parts_discarded':0, 'calls':0, 'candidate_parts':0}
    def complement(parts, skip):
        if not bounds:
            for ob, bm, fids in parts:
                ids = {v.index for fi in fids for v in bm.faces[fi].verts}
                co = np.array([bm.verts[i].co[:] for i in ids])
                bounds.append((co.min(0), co.max(0)))
        lo, hi = bounds[skip]
        vertices, polys = [], []
        candidates = 0
        for k, (ob, bm, fids) in enumerate(parts):
            if k == skip:
                continue
            other_lo, other_hi = bounds[k]
            gap = np.maximum(0, np.maximum(lo-other_hi, other_lo-hi))
            if float(np.linalg.norm(gap)) > threshold+1e-9:
                continue
            candidates += 1
            mapping = {}
            for fi in fids:
                poly = []
                for v in bm.faces[fi].verts:
                    if v.index not in mapping:
                        mapping[v.index] = len(vertices)
                        vertices.append(v.co.copy())
                    poly.append(mapping[v.index])
                polys.append(poly)
        stats['calls'] += 1
        stats['candidate_parts'] += candidates
        if stats['calls'] % 100 == 0:
            print('[HD huts QA] exact spatial contact candidates', stats['calls'], 'mean', round(stats['candidate_parts']/stats['calls'], 1), flush=True)
        return BVHTree.FromPolygons(vertices, polys, all_triangles=True) if polys else None
    qa['main'].__globals__['complement_bvh'] = complement
    native_geometry = qa['geometry_report']
    def geometry_report(*args, **kwargs):
        result = native_geometry(*args, **kwargs)
        checkpoint = {'parts':len(result[1]), 'floating_parts':len([p for p in result[2] if p['tris'] > 8]),
                      'floating_debris':len([p for p in result[2] if p['tris'] <= 8]), 'inverted':len(result[3]), 'hygiene':result[4]}
        with open(os.path.join(out, 'geometry_checkpoint.json'), 'w') as f:
            json.dump(checkpoint, f, indent=2)
        print('[HD huts QA] geometry complete', checkpoint, flush=True)
        return result
    qa['main'].__globals__['geometry_report'] = geometry_report
    sys.argv = ['qa_model.py', '--']+argv
    try:
        result = qa['main']()
        assert result != 'FAIL', 'House QA reported FAIL; see qa.json'
    finally:
        with open(os.path.join(out, 'qa_spatial_optimization.json'), 'w') as f:
            json.dump(stats, f, indent=2)


if __name__ == '__main__':
    main()
