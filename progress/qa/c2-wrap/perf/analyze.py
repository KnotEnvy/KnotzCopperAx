#!/usr/bin/env python3 -I
# C2 wrap perf QA: tables from the two perfbench passes + every watch-list probe → analysis.json / analysis.md
import json, os, sys, glob, statistics as st
OUT = os.path.dirname(os.path.abspath(__file__))
def load(p):
    try: return json.load(open(p))
    except Exception as e: return None
P = {}
for n in ('pass1','pass2'):
    d = load(os.path.join(OUT, n, 'perfbench.json'))
    if d: P[n] = {(r['stage'], r['phase']): r for r in d['runs'] if not r.get('error')}
md = []; A = {'stages': [], 'misses': []}
md.append('## perfbench 1920x1080 High, quiet machine, two passes (same build; ≈1650 Ti = est × 9.58)')
md.append('| stage | phase | GPU 5070 ms p1/p2 | ≈1650 Ti ms p1/p2 | Δ% | clean n | JS p50 / p99 / max ms raw (p1/p2) | JS max laptop-norm | >50 raw | calls | tris k | passPx | od mean/p95 | alloc KB/f | new prog |')
md.append('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
worst1650 = 0
for s in '12345':
    for ph in ('reveal','combat','cast','boss'):
        r1 = P.get('pass1',{}).get((s,ph)); r2 = P.get('pass2',{}).get((s,ph))
        rs = [r for r in (r1,r2) if r]
        if not rs: continue
        g = [r['gpu'] for r in rs if r.get('gpu')]
        e5 = [x['estIdleMs'] for x in g]; e16 = [x.get('estRefMs') for x in g]
        sl = [r['slices'] for r in rs if r.get('slices')]
        c = rs[0].get('census') or {}; o = rs[0].get('overdraw') or {}
        dpct = (abs(e16[0]-e16[1])/st.mean(e16)*100) if len(e16)==2 and e16[0] and e16[1] else None
        row = {'stage': f's{s}', 'phase': ph, 'gpu_5070_ms': max(e5) if e5 else None, 'gpu_5070_pass': e5, 'gpu_1650_ms': max(e16) if e16 else None, 'gpu_1650_pass': e16, 'delta_pct': round(dpct,1) if dpct is not None else None,
               'method': [x['method']+str(x['nClean']) for x in g], 'js_p50_ms': max(x['p50'] for x in sl) if sl else None, 'js_p99_ms': max(x['p99'] for x in sl) if sl else None, 'js_max_ms': max(x['max'] for x in sl) if sl else None,
               'js_max_laptop': max((x.get('maxNorm') or 0) for x in sl) if sl else None, 'js_over50': [x['over50'] for x in sl], 'draws': c.get('calls'), 'tris': c.get('triangles'), 'passPx': c.get('passPixels1080'), 'od_mean': o.get('mean'), 'od_p95': o.get('p95'),
               'alloc_kb': [r['alloc']['kbPerFrame'] for r in rs if r.get('alloc')], 'new_prog': max(len(r.get('newPrograms') or []) for r in rs), 'big': [b for r in rs for b in (r.get('slices') or {}).get('big', [])][:4]}
        A['stages'].append(row)
        if row['gpu_1650_ms']: worst1650 = max(worst1650, row['gpu_1650_ms'])
        if row['gpu_1650_ms'] and row['gpu_1650_ms'] > 12: A['misses'].append(f"S{s} {ph} GPU ≈1650 Ti {row['gpu_1650_ms']} ms > 12 budget")
        if row['passPx'] and row['passPx'] > 8: A['misses'].append(f"S{s} {ph} passPx {row['passPx']} > 8 budget")
        if ph == 'cast' and o and (o.get('mean',0) > 3 or o.get('p95',0) > 8): A['misses'].append(f"S{s} cast overdraw {o.get('mean')}/{o.get('p95')} > 3/8 budget")
        if row['new_prog']: A['misses'].append(f"S{s} {ph} {row['new_prog']} new programs")
        if row['js_max_laptop'] and row['js_max_laptop'] > 50: A['misses'].append(f"S{s} {ph} JS max {row['js_max_laptop']} ms laptop-norm > 50 (raw {row['js_max_ms']})")
        f = lambda a: '/'.join(str(x) for x in a)
        md.append(f"| {s} | {ph} | {f(e5)} | {f(e16)} | {row['delta_pct'] if row['delta_pct'] is not None else '-'} | {f(row['method'])} | {f([x['p50'] for x in sl])} / {f([x['p99'] for x in sl])} / {f([x['max'] for x in sl])} | {f([x.get('maxNorm') for x in sl])} | {f(row['js_over50'])} | {row['draws']} | {round((row['tris'] or 0)/1000)} | {row['passPx']} | {row['od_mean']}/{row['od_p95']} | {f(row['alloc_kb'])} | {row['new_prog']} |")
A['worst_1650_ms'] = worst1650
deltas = [r['delta_pct'] for r in A['stages'] if r['delta_pct'] is not None]
A['pass_variance'] = {'median_delta_pct': round(st.median(deltas),2) if deltas else None, 'max_delta_pct': max(deltas) if deltas else None, 'n_cells': len(deltas)}
md.append(f"\nworst ≈1650 Ti cell {worst1650} ms · pass-to-pass |Δ| median {A['pass_variance']['median_delta_pct']} % max {A['pass_variance']['max_delta_pct']} % over {len(deltas)} cells")
# big JS slices (where the max frames are)
md.append('\n### JS frames > 50 ms raw (attribution: top systems · rsub = patch/freeze/guard/scans/draw ms)')
for r in A['stages']:
    for b in r['big']: md.append(f"- S{r['stage'][1]} {r['phase']}: {b['ms']} ms (sim {b['sim']} render {b['render']}) frame {b['frame']} · {' '.join(b['top'][:3])} · rsub {b.get('rsub')}")
# realtime bench
md.append('\n## realtime bench (/?mode=bench, 1600x900 High, DRS on) — median / 1%-low / worst ms')
RT = {}
for n in ('rt_bench1','rt_bench2'):
    d = load(os.path.join(OUT, n, 'bench_results.json'))
    if not d: continue
    RT[n] = d
    md.append(f"### {n}: exclusive={d.get('exclusive')} error={d.get('error')}")
    for r in d.get('results') or []:
        f = lambda x: f"{x['med']}/{x['low1']}/w{x['worst']} js{x['js']}" if x else '-'
        md.append(f"- S{r['stage']} combat {f(r.get('combat'))} | cast {f(r.get('cast'))} | boss {f(r.get('boss'))} | drs {r.get('drs')} | cpu× {r.get('cpu')}")
        for sp in r.get('spikes') or []:
            if sp['ms'] >= 100: md.append(f"    spike {sp['seg']} {sp['ms']} ms prog+{sp.get('newProg')} drs {sp.get('drs')} {';'.join(sp.get('progNames') or [])[:120]}")
A['rt'] = {n: [{'stage': r['stage'], 'combat': r.get('combat'), 'cast': r.get('cast'), 'boss': r.get('boss'), 'drs': r.get('drs'), 'cpu': r.get('cpu'), 'spikes': [s for s in (r.get('spikes') or []) if s['ms'] >= 100]} for r in (d.get('results') or [])] for n, d in RT.items()}
# bossintro
md.append('\n## boss appearance + reveal (bossintro.mjs, realtime arcade entry) — worst rAF gap / min fps / longtask max')
A['bi'] = {}
for s in '12345':
    d = load(os.path.join(OUT, 'bi', f's{s}', 'bossintro.json'))
    if not d: continue
    A['bi'][f's{s}'] = {w['name']: {'worst': w['worst'], 'minFps': w['minFps'], 'ltMax': w['ltMax'], 'longtasks': w['longtasks'], 'gaps': w['gaps'][:6]} for w in d['windows']}
    md.append(f"- S{s} boss {d.get('boss')} intro {d.get('waitIntroMs')} ms after jump · " + ' · '.join(f"{w['name']}: worst {w['worst']} ms minFps {w['minFps']} lt {w['ltMax']}" for w in d['windows']))
# context loss
d = load(os.path.join(OUT, 'ctxloss', 'context_loss.json'))
if d:
    A['ctxloss'] = {'timeline': d['timeline'], 'blankAfter': d['blankAfter'], 'maxAdvanceMs': d['maxAdvanceMs'], 'warnings': d['warnings'], 'errors': d.get('errors')}
    md.append('\n## WebGL context loss: ' + json.dumps({k: v for k, v in A['ctxloss'].items() if k != 'timeline'}) + '\n' + '\n'.join('- ' + json.dumps(t) for t in d['timeline']))
for n, f in (('select_hands2','select_hands.json'),('s4_flash2','s4_flash.json'),('nanguard_mat2','nanguard_mat_ab.json')):
    d = load(os.path.join(OUT, n, f))
    if d:
        A[n] = d
        md.append(f'\n## {n}: ' + json.dumps({k: v for k, v in d.items() if k in ('fonts','js','gpu','pooled','sameFrame','deltaMs1650','strikeJs','envJsMax','envJsMaxLaptop','newProg','errors','flash0','flash1')} | ({'census': {k2: d['census'].get(k2) for k2 in ('calls','triangles','passPixels1080')}, 'hands': d['hands']['hands'], 'totalTris': d['hands']['totalTris']} if 'hands' in d else {}) | ({'base': d['base']['gpu'], 'flashPeak': d['flashPeak']['gpu'], 'lumaBase': d['base']['luma'], 'lumaFlash': d['flashPeak']['luma']} if 'flashPeak' in d else {}), default=str))
for n in ('nanguard_ab','s1_odmats'):
    p = os.path.join(OUT, n, 'summary.md')
    if os.path.exists(p): md.append(f'\n## {n}\n' + open(p).read())
    lg = os.path.join(OUT, n + '.log')
    if n == 's1_odmats' and os.path.exists(lg): md.append('```\n' + '\n'.join(l for l in open(lg) if 'od by material' in l) + '```')
open(os.path.join(OUT, 'analysis.json'), 'w').write(json.dumps(A, indent=1))
open(os.path.join(OUT, 'analysis.md'), 'w').write('\n'.join(md) + '\n')
print('\n'.join(md))
