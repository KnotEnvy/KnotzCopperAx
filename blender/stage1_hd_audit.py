"""Read-only audit of an HD hut GLB (uncompressed or decoded meshopt companion)."""
import argparse
import hashlib
import json
import math
import os
import struct
import sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def read_glb(path):
    b = open(path, 'rb').read()
    assert struct.unpack_from('<I', b)[0] == 0x46546c67
    n = struct.unpack_from('<I', b, 12)[0]
    return json.loads(b[20:20+n]), b[28+n:]


def prepare_baseline(cfg):
    """Recreate ignored donor studies/contract so the builder survives a prune."""
    directory = os.path.dirname(cfg['contract'])
    os.makedirs(directory, exist_ok=True)
    readonly = ['public/assets/models/env_stage1_kit.glb', 'public/assets/models/env_stage1_kit.json',
                'blender/build_env_stage1_kit.py', 'blender/stage1_straw.py']
    hashes = {p:hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest() for p in readonly}
    if os.path.exists(cfg['contract']):
        existing = json.load(open(cfg['contract']))
        assert existing['sha256'] == hashes, 'Low donor changed since this HD build baseline'
    doc, binary = read_glb(cfg['donor'])
    baseline = {'sha256':hashes, 'meshes':{}, 'nodes':doc['nodes']}
    for m in doc['meshes']:
        positions = [doc['accessors'][p['attributes']['POSITION']] for p in m['primitives']]
        baseline['meshes'][m['name']] = {
            'min':[min(a['min'][k] for a in positions) for k in range(3)],
            'max':[max(a['max'][k] for a in positions) for k in range(3)],
            'triangles':sum(doc['accessors'][p['indices']]['count']//3 for p in m['primitives'])}
    for im in doc['images']:
        path = os.path.join(directory, im['name']+'.png')
        if not os.path.exists(path):
            view = doc['bufferViews'][im['bufferView']]
            offset = view.get('byteOffset', 0)
            with open(path, 'wb') as f:
                f.write(binary[offset:offset+view['byteLength']])
    if not os.path.exists(cfg['contract']):
        with open(cfg['contract'], 'w') as f:
            json.dump(baseline, f, indent=2)
    return baseline


def accessor(doc, binary, idx):
    a = doc['accessors'][idx]
    view = doc['bufferViews'][a['bufferView']]
    assert 'EXT_meshopt_compression' not in view.get('extensions', {}), 'Decode meshopt before numeric audit'
    dtype = {5120:'i1', 5121:'u1', 5122:'<i2', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[a['componentType']]
    count = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4, 'MAT4':16}[a['type']]
    dt = np.dtype(dtype)
    offset = view.get('byteOffset', 0)+a.get('byteOffset', 0)
    stride = view.get('byteStride', dt.itemsize*count)
    data = np.ndarray((a['count'], count), dt, buffer=binary, offset=offset, strides=(stride, dt.itemsize)).astype(np.float64)
    if a.get('normalized') and a['componentType'] != 5126:
        info = np.iinfo(dt)
        data = np.maximum(-1, data/info.max)
    return data


def audit(glb, meta, output):
    doc, binary = read_glb(glb)
    baseline = json.load(open(os.path.join(ROOT, 'progress/tmp/hd-s1-huts/baseline/contract.json')))
    metadata = json.load(open(meta))
    low_meta = json.load(open(os.path.join(ROOT, 'public/assets/models/env_stage1_kit.json')))
    checks = []
    def check(name, ok, detail=None):
        checks.append({'name':name, 'status':'PASS' if ok else 'FAIL', 'detail':detail})
    check('all Low mesh names exact', set(m['name'] for m in doc['meshes']) == set(baseline['meshes']))
    check('all Low node names present', set(baseline['meshes']).issubset({n.get('name') for n in doc['nodes']}))
    check('two materials with map and normal', len(doc['materials']) == 2 and all(m.get('normalTexture') and m.get('pbrMetallicRoughness', {}).get('baseColorTexture') for m in doc['materials']))
    check('sidecar top-level keys retained', set(low_meta).issubset(metadata))
    check('revision bumped', metadata['version'] > low_meta['version'] and metadata['revision'] != low_meta['revision'])
    report = {'glb':glb, 'sha256':hashlib.sha256(open(glb, 'rb').read()).hexdigest(), 'checks':checks, 'meshes':{}, 'anchors':{}}
    for node in doc['nodes']:
        if 'mesh' in node:
            refnode = next(n for n in baseline['nodes'] if n['name'] == node['name'])
            check(node['name']+' identical node frame', all(node.get(k, default) == refnode.get(k, default) for k, default in [('translation', [0, 0, 0]), ('rotation', [0, 0, 0, 1]), ('scale', [1, 1, 1])]))
    for mesh in doc['meshes']:
        name = mesh['name']
        positions, colors, tris = [], [], 0
        for p in mesh['primitives']:
            pos = accessor(doc, binary, p['attributes']['POSITION'])
            col = accessor(doc, binary, p['attributes']['COLOR_0'])
            check(name+' finite attributes / RGBA', col.shape[1] == 4 and bool(np.isfinite(pos).all()) and bool(np.isfinite(col).all()))
            if name.startswith('hut_'):
                check(name+' heat only on warm fracture faces', not bool(((col[:, 3] > .001) & (col[:, 0] <= col[:, 1]*1.1)).any()))
            tris += doc['accessors'][p['indices']]['count']//3
            positions.append(pos)
            colors.append(col)
        pos = np.concatenate(positions)
        col = np.concatenate(colors)
        ref = baseline['meshes'][name]
        delta = np.concatenate((pos.min(0)-ref['min'], pos.max(0)-ref['max']))
        check(name+' sidecar triangle count', tris == metadata['triangles'][name])
        if not name.startswith('straw_'):
            check(name+' same opaque placement bounds', float(np.abs(delta).max()) < .00001, delta.tolist())
        else:
            # Fringe silhouette is rebuilt, not an origin/placement frame change.
            # Bound differences are reported separately from exact solid frames.
            check(name+' fringe inside authored placement envelope', float(np.abs(delta).max()) < .75, delta.tolist())
        report['meshes'][name] = {'triangles':tris, 'vertices':len(pos), 'min':pos.min(0).tolist(), 'max':pos.max(0).tolist(), 'bbox_delta_vs_low':delta.tolist(), 'heat_vertices':int((col[:, 3] > .001).sum())}
    for seed, hut in metadata['huts'].items():
        check('hut_'+seed+' metadata identity', all(hut[k] == low_meta['huts'][seed][k] for k in ('door', 'walls', 'damage')))
        check('hut_'+seed+' metadata keys', set(low_meta['huts'][seed]).issubset(hut))
        rim = np.array(metadata['hd']['rimSamples'][seed])
        anchors = np.array(hut['flames'])
        distances = [float(np.linalg.norm(rim-p, axis=1).min()) for p in anchors]
        check('hut_'+seed+' flames on newly authored rim', all(d < .00001 for d in distances), distances)
        check('hut_'+seed+' smoke above consumed geometry', all(min(p[1] for p in hut['smoke']) > min(p[1] for p in hut['flames']) for _ in [0]))
        report['anchors'][seed] = {'flames':len(anchors), 'rim_samples':len(rim), 'max_distance_m':max(distances)}
        total = sum(metadata['triangles'].get(prefix+seed, 0) for prefix in ('hut_', 'straw_'))
        check('hut_'+seed+' triangle budget', total <= 60000, total)
    check('aggregate hut budget', sum(t for n, t in metadata['triangles'].items() if not n.startswith('stone_')) <= 420000)
    check('stone budget', all(t <= 1500 for n, t in metadata['triangles'].items() if n.startswith('stone_')))
    check('no discarded islands / vertices', metadata['hd']['islandsDiscarded'] == 0 and metadata['hd']['verticesDiscarded'] == 0)
    for path, expected in baseline['sha256'].items():
        check('Low immutable '+path, hashlib.sha256(open(os.path.join(ROOT, path), 'rb').read()).hexdigest() == expected)
    report['status'] = 'PASS' if all(c['status'] == 'PASS' for c in checks) else 'FAIL'
    if output:
        with open(output, 'w') as f:
            json.dump(report, f, indent=2)
    print(json.dumps({'status':report['status'], 'meshes':{k:v['triangles'] for k, v in report['meshes'].items()}, 'failed':[c for c in checks if c['status'] == 'FAIL']}))
    return report


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--glb', required=True)
    ap.add_argument('--meta', required=True)
    ap.add_argument('--out', required=True)
    args = ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    result = audit(args.glb, args.meta, args.out)
    raise SystemExit(0 if result['status'] == 'PASS' else 1)
