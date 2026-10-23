"""Title screen Serpent Throne (ui-flow C2 r1): the throne is now a REAL lit 3D asset rendered with Cycles, not a flat vector paint.
Obsidian gothic throne with a tall spired back, carved caduceus-knot medallion, two colossal scaled cobras coiled round the dais
whose hooded heads rear over the backrest, cracked basalt dais + stairs with a ragged crimson runner, two stone braziers with green
witchfire, the copper axe relic glowing on the seat, rubble - lit by the dusk sun from behind-left (orange rim), violet sky fill and
the green fire.  Renders RGBA (transparent film) as a float .npy that blender/ui_title_paint.py composites into the dusk backdrop.

    node tools/blender-run.mjs --owner ui-flow --what "ui throne" -- -b --factory-startup -P blender/build_ui_throne.py -- [--fast] [--w 1408] [--samples 192]
    -> progress/tmp/throne_rgba.npy (float16, H x W x 4, premultiplied-by-Cycles straight RGBA) + progress/tmp/throne_preview.png
Reference (look only, never shipped): docs/refs/c2/world/serpent_throne.png.
"""
import os
import sys
import math
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import numpy as np
import bpy
import bmesh
from mathutils import Vector, noise as mnoise

from lib import meshutil, pipeline

ROOT = os.path.dirname(HERE)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None, cast=str):
    if name in ARGS:
        i = ARGS.index(name)
        return cast(ARGS[i + 1]) if i + 1 < len(ARGS) and not ARGS[i + 1].startswith('--') else True
    return default


FAST = '--fast' in ARGS
RW = int(arg('--w', 704 if FAST else 1408, int))
ASPECT = 1.10                                  # width / height of the throne frame
RH = int(round(RW / ASPECT))
SAMPLES = int(arg('--samples', 24 if FAST else 192, int))
LOG = lambda *a: print('[throne]', *a, flush=True)
T00 = time.time()
rs = np.random.RandomState(7)

meshutil.clear_scene()
sc = bpy.context.scene
pipeline.setup_cycles('AUTO', SAMPLES)
try:
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
sc.render.resolution_x = RW
sc.render.resolution_y = RH
sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
try:
    sc.view_settings.look = 'None'
except Exception:
    pass
try:
    sc.cycles.max_bounces = 8
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 4
    sc.cycles.sample_clamp_indirect = 8.0
except Exception:
    pass

# ================================================================================================ small helpers
def mk_mat(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    sh = build(nt)
    nt.links.new(sh.outputs[0], out.inputs['Surface'])
    return m


def N(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def L(nt, a, ao, b, bi):
    nt.links.new(a.outputs[ao] if isinstance(ao, (int, str)) else ao, b.inputs[bi])


def ramp(nt, stops):
    r = N(nt, 'ShaderNodeValToRGB')
    el = r.color_ramp.elements
    while len(el) > len(stops):
        el.remove(el[-1])
    while len(el) < len(stops):
        el.new(0.5)
    for e, (p, c) in zip(el, stops):
        e.position = p
        e.color = c if len(c) == 4 else (c[0], c[1], c[2], 1)
    return r


def _sock(v):
    if hasattr(v, 'outputs'):
        return v.outputs[2] if v.bl_idname == 'ShaderNodeMix' else v.outputs[0]     # Mix(RGBA): colour result is socket 2
    return v


def _is_link(v):
    return hasattr(v, 'outputs') or hasattr(v, 'links')


def mix(nt, fac, a, b):
    m = N(nt, 'ShaderNodeMix', data_type='RGBA')
    if _is_link(fac):
        nt.links.new(_sock(fac), m.inputs[0])
    else:
        m.inputs[0].default_value = fac
    for idx, v in ((6, a), (7, b)):
        if _is_link(v):
            nt.links.new(_sock(v), m.inputs[idx])
        else:
            m.inputs[idx].default_value = v if len(v) == 4 else (v[0], v[1], v[2], 1)
    return m


def principled(nt, base=(0.1, 0.1, 0.1, 1), rough=0.6, metal=0.0, spec=0.5):
    b = N(nt, 'ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = base
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs:
            b.inputs[k].default_value = spec
    return b


def mathn(nt, op, a=None, b=None, clamp=False):
    m = N(nt, 'ShaderNodeMath', operation=op)
    m.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if hasattr(v, 'outputs'):
            nt.links.new(v.outputs[0], m.inputs[i])
        else:
            m.inputs[i].default_value = v
    return m


def noise_tex(nt, vec, scale, detail=4.0, rough=0.55):
    n = N(nt, 'ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if vec is not None:
        nt.links.new(vec, n.inputs['Vector'])
    return n


# ------------------------------------------------------------------------------------------------ materials
def stone_shader(nt, tint=(1, 1, 1), moss=0.8, crack=1.0):
    tc = N(nt, 'ShaderNodeTexCoord')
    geo = N(nt, 'ShaderNodeNewGeometry')
    big = noise_tex(nt, tc.outputs['Object'], 0.7, 5, 0.6)
    fine = noise_tex(nt, tc.outputs['Object'], 9.0, 6, 0.65)
    vor = N(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 0.75
    vor.inputs['Randomness'].default_value = 1.0
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    crk = ramp(nt, [(0.0, (0, 0, 0, 1)), (0.035, (0.6, 0.6, 0.6, 1)), (0.06, (1, 1, 1, 1))])
    nt.links.new(vor.outputs['Distance'], crk.inputs['Fac'])
    base = ramp(nt, [(0.25, (0.034 * tint[0], 0.027 * tint[1], 0.042 * tint[2], 1)), (0.55, (0.10 * tint[0], 0.080 * tint[1], 0.10 * tint[2], 1)),
                     (0.85, (0.19 * tint[0], 0.155 * tint[1], 0.165 * tint[2], 1))])
    nt.links.new(big.outputs['Fac'], base.inputs['Fac'])
    # moss in concave crevices
    cav = ramp(nt, [(0.40, (1, 1, 1, 1)), (0.50, (0, 0, 0, 1))])
    nt.links.new(geo.outputs['Pointiness'], cav.inputs['Fac'])
    col = mix(nt, 0.0, base, (0.05, 0.10, 0.03, 1))
    mf = mathn(nt, 'MULTIPLY', cav, fine)
    mf2 = mathn(nt, 'MULTIPLY', mf, moss)
    nt.links.new(mf2.outputs[0], col.inputs[0])
    col2 = mix(nt, crk, (0.004, 0.003, 0.005, 1), col)
    # edge wear: lighten convex edges
    edge = ramp(nt, [(0.52, (0, 0, 0, 1)), (0.66, (1, 1, 1, 1))])
    nt.links.new(geo.outputs['Pointiness'], edge.inputs['Fac'])
    col3 = mix(nt, mathn(nt, 'MULTIPLY', edge, 0.55), col2, (0.20, 0.17, 0.17, 1))
    b = principled(nt, rough=0.78, spec=0.35)
    nt.links.new(col3.outputs[2], b.inputs['Base Color'])
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.8
    bump.inputs['Distance'].default_value = 0.08
    hh = mathn(nt, 'ADD', mathn(nt, 'MULTIPLY', fine, 0.5), mathn(nt, 'MULTIPLY', crk, 0.7))
    nt.links.new(hh.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return b


def obsidian_shader(nt, panel=False):
    tc = N(nt, 'ShaderNodeTexCoord')
    n1 = noise_tex(nt, tc.outputs['Object'], 1.3, 5, 0.6)
    n2 = noise_tex(nt, tc.outputs['Object'], 18.0, 4, 0.5)
    vor = N(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 2.1
    vor.inputs['Randomness'].default_value = 1.0
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    crk = ramp(nt, [(0.0, (1, 1, 1, 1)), (0.022, (0, 0, 0, 1))])           # thin hairline cracks
    nt.links.new(vor.outputs['Distance'], crk.inputs['Fac'])
    base = ramp(nt, [(0.30, (0.007, 0.006, 0.012, 1)), (0.7, (0.028, 0.020, 0.040, 1))])
    nt.links.new(n1.outputs['Fac'], base.inputs['Fac'])
    b = principled(nt, rough=0.3, spec=0.7)
    b.inputs['Coat Weight'].default_value = 0.35
    b.inputs['Coat Roughness'].default_value = 0.2
    nt.links.new(base.outputs[0], b.inputs['Base Color'])
    rr = ramp(nt, [(0.3, (0.16, 0.16, 0.16, 1)), (0.8, (0.50, 0.50, 0.50, 1))])
    nt.links.new(n2.outputs['Fac'], rr.inputs['Fac'])
    r2 = mathn(nt, 'MAXIMUM', rr, mathn(nt, 'MULTIPLY', crk, 0.9))
    nt.links.new(r2.outputs[0], b.inputs['Roughness'])
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.55
    bump.inputs['Distance'].default_value = 0.05
    hh = mathn(nt, 'ADD', mathn(nt, 'MULTIPLY', n2, 0.35), mathn(nt, 'MULTIPLY', crk, 0.9))
    nt.links.new(hh.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return b


def scale_shader(nt):
    """Cobra skin: imbricate overlapping scales (staggered rows, rounded free tips pointing to the tail, dark grooves between them),
    per-scale tone from a white-noise hash, wet specular, pale belly/hood front via the 'Col' red channel."""
    uv = N(nt, 'ShaderNodeUVMap', uv_map='UV')
    col_attr = N(nt, 'ShaderNodeAttribute', attribute_name='Col', attribute_type='GEOMETRY')
    sep = N(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    X, Y = sep.outputs['X'], sep.outputs['Y']

    def m(op, a, b=None):
        n = N(nt, 'ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    row = m('FLOOR', Y)
    par = m('MODULO', row, 2.0)
    xs = m('ADD', X, m('MULTIPLY', par, 0.5))
    fx = m('SUBTRACT', m('FRACT', xs), 0.5)
    fy = m('SUBTRACT', 1.0, m('FRACT', Y))                                   # 0 at the scale's rooted edge .. 1 at the free tip
    tipy = m('ADD', 0.66, m('MULTIPLY', 0.34, m('SUBTRACT', 1.0, m('MULTIPLY', m('MULTIPLY', fx, fx), 4.0))))
    rel = m('DIVIDE', fy, tipy)
    hr = ramp(nt, [(0.0, (0.0, 0, 0, 1)), (0.30, (0.45, 0.45, 0.45, 1)), (0.80, (0.9, 0.9, 0.9, 1)), (0.93, (1, 1, 1, 1)), (0.985, (0.25, 0.25, 0.25, 1)), (1.0, (0.0, 0, 0, 1))])
    nt.links.new(rel, hr.inputs['Fac'])
    cells = N(nt, 'ShaderNodeCombineXYZ')
    nt.links.new(m('FLOOR', xs), cells.inputs['X'])
    nt.links.new(row, cells.inputs['Y'])
    wn = N(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='3D')
    nt.links.new(cells.outputs[0], wn.inputs['Vector'])
    big = N(nt, 'ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = 0.35
    big.inputs['Detail'].default_value = 3.0
    nt.links.new(uv.outputs['UV'], big.inputs['Vector'])
    tonef = m('ADD', m('MULTIPLY', wn.outputs['Value'], 0.55), m('MULTIPLY', big.outputs['Fac'], 0.9))
    sk = ramp(nt, [(0.0, (0.003, 0.012, 0.011, 1)), (0.55, (0.010, 0.042, 0.027, 1)), (1.0, (0.036, 0.085, 0.036, 1))])
    nt.links.new(tonef, sk.inputs['Fac'])
    shade = mix(nt, hr, (0.0015, 0.004, 0.003, 1), sk)                          # grooves dark, scale body = tone
    pale = mix(nt, hr, (0.01, 0.01, 0.006, 1), mix(nt, wn.outputs['Value'], (0.20, 0.17, 0.09, 1), (0.34, 0.29, 0.15, 1)))
    sp = N(nt, 'ShaderNodeSeparateColor')
    nt.links.new(col_attr.outputs['Color'], sp.inputs['Color'])
    fin = mix(nt, 0.0, shade, pale)
    nt.links.new(sp.outputs['Red'], fin.inputs[0])
    b = principled(nt, rough=0.42, spec=0.35)
    b.inputs['Coat Weight'].default_value = 0.0
    b.inputs['Coat Roughness'].default_value = 0.25
    nt.links.new(fin.outputs[2], b.inputs['Base Color'])
    rg = m('ADD', 0.62, m('MULTIPLY', hr.outputs[0], -0.30))
    nt.links.new(rg, b.inputs['Roughness'])
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 1.0
    bump.inputs['Distance'].default_value = 0.05
    nt.links.new(hr.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return b


def metal_shader(nt, col=(0.80, 0.36, 0.14, 1), rough=0.28, glow=0.0):
    b = principled(nt, base=col, rough=rough, metal=1.0, spec=0.6)
    tc = N(nt, 'ShaderNodeTexCoord')
    n = noise_tex(nt, tc.outputs['Object'], 14.0, 5, 0.6)
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.4
    bump.inputs['Distance'].default_value = 0.01
    nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    rr = ramp(nt, [(0.3, (0.18, 0.18, 0.18, 1)), (0.8, (0.55, 0.55, 0.55, 1))])
    nt.links.new(n.outputs['Fac'], rr.inputs['Fac'])
    nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    if glow > 0:
        b.inputs['Emission Color'].default_value = (1.0, 0.40, 0.10, 1)
        b.inputs['Emission Strength'].default_value = glow
    return b


def cloth_shader(nt):
    tc = N(nt, 'ShaderNodeTexCoord')
    n = noise_tex(nt, tc.outputs['Object'], 3.5, 5, 0.6)
    w = N(nt, 'ShaderNodeTexWave', wave_type='BANDS')
    w.inputs['Scale'].default_value = 90
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    base = ramp(nt, [(0.2, (0.045, 0.003, 0.004, 1)), (0.7, (0.20, 0.014, 0.014, 1))])
    nt.links.new(n.outputs['Fac'], base.inputs['Fac'])
    b = principled(nt, rough=0.9, spec=0.15)
    b.inputs['Sheen Weight'].default_value = 0.6
    nt.links.new(base.outputs[0], b.inputs['Base Color'])
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    bump.inputs['Distance'].default_value = 0.01
    nt.links.new(w.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return b


def emit_shader(nt, col, strength):
    e = N(nt, 'ShaderNodeEmission')
    e.inputs['Color'].default_value = col
    e.inputs['Strength'].default_value = strength
    return e


def flame_shader(nt):
    tc = N(nt, 'ShaderNodeTexCoord')
    sep = N(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    r = ramp(nt, [(0.0, (0.02, 0.8, 0.05, 1)), (0.55, (0.10, 1.0, 0.06, 1)), (1.0, (0.45, 1.0, 0.12, 1))])
    nt.links.new(sep.outputs['Z'], r.inputs['Fac'])
    e = N(nt, 'ShaderNodeEmission')
    e.inputs['Strength'].default_value = 1.7
    nt.links.new(r.outputs[0], e.inputs['Color'])
    # soft edges: fade the tip + the silhouette (layer-weight facing) towards transparent
    t = N(nt, 'ShaderNodeBsdfTransparent')
    fade = ramp(nt, [(0.30, (0, 0, 0, 1)), (1.0, (0.9, 0.9, 0.9, 1))])
    nt.links.new(sep.outputs['Z'], fade.inputs['Fac'])
    lw = N(nt, 'ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    face = ramp(nt, [(0.0, (1, 1, 1, 1)), (0.85, (0.0, 0, 0, 1))])
    nt.links.new(lw.outputs['Facing'], face.inputs['Fac'])
    ofac = mathn(nt, 'SUBTRACT', 1.0, mathn(nt, 'MULTIPLY', mathn(nt, 'SUBTRACT', 1.0, fade), face))
    m = N(nt, 'ShaderNodeMixShader')
    nt.links.new(ofac.outputs[0], m.inputs[0])
    nt.links.new(e.outputs[0], m.inputs[1])
    nt.links.new(t.outputs[0], m.inputs[2])
    return m


M = {
    'stone': mk_mat('stone', lambda nt: stone_shader(nt)),
    'stone_b': mk_mat('stone_b', lambda nt: stone_shader(nt, tint=(1.15, 1.0, 0.9), moss=1.0)),
    'obsidian': mk_mat('obsidian', obsidian_shader),
    'scales': mk_mat('scales', scale_shader),
    'copper': mk_mat('copper', lambda nt: metal_shader(nt)),
    'axe': mk_mat('axe', lambda nt: metal_shader(nt, (0.50, 0.20, 0.07, 1), 0.42, glow=0.35)),
    'gold': mk_mat('gold', lambda nt: metal_shader(nt, (0.85, 0.55, 0.14, 1), 0.34)),
    'iron': mk_mat('iron', lambda nt: metal_shader(nt, (0.10, 0.10, 0.12, 1), 0.5)),
    'cloth': mk_mat('cloth', cloth_shader),
    'wood': mk_mat('wood', lambda nt: principled(nt, (0.06, 0.035, 0.02, 1), 0.7, 0.0, 0.3)),
    'eye': mk_mat('eye', lambda nt: emit_shader(nt, (0.35, 1.0, 0.10, 1), 5.0)),
    'mouth': mk_mat('mouth', lambda nt: principled(nt, (0.30, 0.01, 0.015, 1), 0.5, 0.0, 0.3)),
    'tongue': mk_mat('tongue', lambda nt: principled(nt, (0.55, 0.03, 0.03, 1), 0.4, 0.0, 0.3)),
    'fang': mk_mat('fang', lambda nt: principled(nt, (0.85, 0.80, 0.62, 1), 0.3, 0.0, 0.5)),
    'flame': mk_mat('flame', flame_shader),
    'rune': mk_mat('rune', lambda nt: emit_shader(nt, (0.2, 1.0, 0.15, 1), 0.32)),
    'ember': mk_mat('ember', lambda nt: emit_shader(nt, (1.0, 0.45, 0.10, 1), 6.0)),
}


# ------------------------------------------------------------------------------------------------ geometry helpers
def link(ob):
    sc.collection.objects.link(ob)
    return ob


def obj_from_bm(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


def grid_box_bm(size, step=0.55, bevel=0.07, chip=0.05, seed=0, fn=3.0, rough_top=0.0):
    """Closed grid box (resolution ~step), outer edges bevelled, surface noise-displaced along the normal (chipped stone)."""
    sx, sy, sz = size
    bm = bmesh.new()
    faces = []
    for ax in range(3):
        for sgn in (-1, 1):
            others = [a for a in range(3) if a != ax]
            na, nb = max(1, int(math.ceil(size[others[0]] / step))), max(1, int(math.ceil(size[others[1]] / step)))
            vs = []
            for i in range(na + 1):
                row = []
                for j in range(nb + 1):
                    p = [0.0, 0.0, 0.0]
                    p[ax] = sgn * size[ax] / 2
                    p[others[0]] = (i / na - 0.5) * size[others[0]]
                    p[others[1]] = (j / nb - 0.5) * size[others[1]]
                    row.append(bm.verts.new(p))
                vs.append(row)
            for i in range(na):
                for j in range(nb):
                    q = [vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]]
                    if (ax + (0 if sgn > 0 else 1)) % 2 == 1:
                        q = q[::-1]
                    try:
                        bm.faces.new(q)
                    except ValueError:
                        pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel > 0:
        bm.edges.ensure_lookup_table()
        sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.9]
        bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=2, affect='EDGES', profile=0.6)
    bm.normal_update()
    if chip > 0:
        for v in bm.verts:
            p = v.co
            d = mnoise.noise(Vector((p.x * fn + seed * 7.3, p.y * fn + 1.7, p.z * fn - seed * 3.1))) * chip
            d += mnoise.noise(Vector((p.x * fn * 3 + 9, p.y * fn * 3, p.z * fn * 3 + seed))) * chip * 0.35
            v.co = p + v.normal * d
    return bm


def place(ob, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    ob.location = loc
    ob.rotation_euler = rot
    ob.scale = scale
    return ob


def box(name, center, size, mat, rot=(0, 0, 0), step=0.55, bevel=0.07, chip=0.05, seed=0, fn=3.0):
    bm = grid_box_bm(size, step, bevel, chip, seed, fn)
    return place(obj_from_bm(name, bm, mat), center, rot)


def lathe(name, prof, mat, seg=40, center=(0, 0, 0), noise_amp=0.0, seed=0):
    """Revolve profile [(r, z), ...] about Z."""
    prof = np.asarray(prof, np.float32)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    V = np.zeros((len(prof), seg, 3), np.float32)
    V[:, :, 0] = prof[:, 0, None] * np.cos(th)[None, :]
    V[:, :, 1] = prof[:, 0, None] * np.sin(th)[None, :]
    V[:, :, 2] = prof[:, 1, None]
    if noise_amp > 0:
        for i in range(len(prof)):
            for j in range(seg):
                p = V[i, j]
                V[i, j, :2] *= 1 + noise_amp * mnoise.noise(Vector((p[0] * 2 + seed, p[1] * 2, p[2] * 2)))
    bm = bmesh.new()
    vs = [[bm.verts.new(V[i, j]) for j in range(seg)] for i in range(len(prof))]
    for i in range(len(prof) - 1):
        for j in range(seg):
            try:
                bm.faces.new((vs[i][j], vs[i][(j + 1) % seg], vs[i + 1][(j + 1) % seg], vs[i + 1][j]))
            except ValueError:
                pass
    # caps
    try:
        bm.faces.new([vs[0][j] for j in range(seg)][::-1])
        bm.faces.new([vs[-1][j] for j in range(seg)])
    except ValueError:
        pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return place(obj_from_bm(name, bm, mat), center)


def rock(name, center, r, mat, sq=(1, 1, 0.7), seed=0, amp=0.32):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        p = v.co.copy()
        d = 1 + amp * mnoise.noise(Vector((p.x * 1.7 + seed, p.y * 1.7, p.z * 1.7))) + amp * 0.5 * mnoise.noise(Vector((p.x * 4.1, p.y * 4.1 + seed, p.z * 4.1)))
        # a few flat facets for broken stone
        v.co = Vector((p.x * d * sq[0], p.y * d * sq[1], max(p.z * d * sq[2], -0.25 * sq[2])))
    bm.normal_update()
    ob = obj_from_bm(name, bm, mat)
    return place(ob, center, (rs.uniform(0, 6.28) * 0, 0, rs.uniform(0, 6.28)), (r, r, r))


def prism(name, base_c, w, d, h, mat, sides=4, rot=0.0, top=0.0):
    prof = [(w, 0), (w * 0.98, h * 0.02), (top, h)]
    ob = lathe(name, prof, mat, seg=sides, center=base_c)
    ob.rotation_euler = (0, 0, rot + math.pi / sides)
    ob.data.shade_flat()
    return ob


# ---------------------------------------------------------------- swept tubes (cobra bodies, tails, tongues)
def catmull(P, n_per=14):
    P = np.asarray(P, np.float64)
    Q = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        t = np.linspace(0, 1, n_per, endpoint=False)[:, None]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1][None, :])
    return np.vstack(out)


def frames(P, wref=None, wref_from=1e9):
    """Rotation-minimising frames along polyline P; optionally blend into 'width axis = projected wref' from arclength fraction wref_from."""
    n = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    f = s / s[-1]
    ref = np.array([0.0, 0.0, 1.0]) if abs(T[0, 2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    Bw = np.zeros((n, 3))
    b = ref - T[0] * np.dot(ref, T[0])
    b /= np.linalg.norm(b)
    Bw[0] = b
    for i in range(1, n):
        b = Bw[i - 1] - T[i] * np.dot(Bw[i - 1], T[i])
        b /= np.linalg.norm(b) + 1e-9
        Bw[i] = b
    if wref is not None:
        W0 = np.asarray(wref, np.float64)
        for i in range(n):
            if f[i] < wref_from:
                continue
            w = W0 - T[i] * np.dot(W0, T[i])
            nw = np.linalg.norm(w)
            if nw < 1e-3:
                continue
            w /= nw
            if np.dot(w, Bw[i]) < 0:
                w = -w
            k = min(1.0, (f[i] - wref_from) / 0.04)
            k = k * k * (3 - 2 * k)
            bb = Bw[i] * (1 - k) + w * k
            Bw[i] = bb / (np.linalg.norm(bb) + 1e-9)
    Bd = np.cross(T, Bw)
    return T, Bw, Bd, s


def sweep(name, P, A, B, mat, seg=28, wref=None, wref_from=1e9, cap_start=True, cap_end=True, scale_u=1.0, scale_v=1.0, pale=None,
          offset_fn=None):
    """Swept elliptical tube: width axis A (along Bw), depth axis B (along Bd).  UV u = around (scale units), v = along (scale rows)."""
    P = np.asarray(P, np.float64)
    n = len(P)
    T, Bw, Bd, s = frames(P, wref, wref_from)
    A = np.broadcast_to(np.asarray(A, np.float64), (n,))
    B = np.broadcast_to(np.asarray(B, np.float64), (n,))
    th = np.linspace(0, 2 * np.pi, seg + 1)
    ct, st = np.cos(th), np.sin(th)
    V = P[:, None, :] + (A[:, None, None] * ct[None, :, None]) * Bw[:, None, :] + (B[:, None, None] * st[None, :, None]) * Bd[:, None, :]
    if offset_fn is not None:
        V = offset_fn(V, s)
    # uvs: around-count follows the local circumference so scales keep a constant size
    circ = 2 * np.pi * np.sqrt((A ** 2 + B ** 2) / 2)
    cs = np.maximum(np.round(circ / (0.17 * scale_u)), 3.0)
    U = np.cumsum(np.concatenate([[0], 0.5 * (cs[1:] + cs[:-1]) * 0])) * 0
    uu = (th / (2 * np.pi))[None, :] * cs[:, None]
    vv = np.broadcast_to((s / (0.15 * scale_v))[:, None], uu.shape)
    verts = V.reshape(-1, 3)
    faces = []
    for i in range(n - 1):
        for j in range(seg):
            a = i * (seg + 1) + j
            faces.append((a, a + 1, a + 1 + (seg + 1), a + (seg + 1)))
    uvs = np.stack([uu.reshape(-1), vv.reshape(-1)], 1)
    extra_v, extra_uv, extra_f = [], [], []
    for flag, ring in ((cap_start, 0), (cap_end, n - 1)):          # close the tube ends with a fan to the ring centre
        if not flag:
            continue
        ci = len(verts) + len(extra_v)
        extra_v.append(P[ring])
        extra_uv.append(uvs[ring * (seg + 1)])
        for j in range(seg):
            a_ = ring * (seg + 1) + j
            extra_f.append((ci, a_, a_ + 1) if ring else (ci, a_ + 1, a_))
    if extra_v:
        verts = np.vstack([verts, np.array(extra_v)])
        uvs = np.vstack([uvs, np.array(extra_uv)])
        faces = faces + extra_f
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    uvl = me.uv_layers.new(name='UV')
    loop_v = np.array([l.vertex_index for l in me.loops])
    uvl.data.foreach_set('uv', uvs[loop_v].ravel())
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    col = np.zeros((n, seg + 1, 4), np.float32)
    col[..., 3] = 1
    NEXTRA = len(extra_v)
    if pale is not None:
        # pale(f, nx, ny, nz) -> 0..1 ; normal approx from ring geometry
        nrm = (V - P[:, None, :])
        nrm /= np.linalg.norm(nrm, axis=2, keepdims=True) + 1e-9
        col[..., 0] = pale(s / s[-1], nrm)
    flat = np.concatenate([col.reshape(-1, 4), np.tile(np.array([[0, 0, 0, 1]], np.float32), (NEXTRA, 1))]) if NEXTRA else col.reshape(-1, 4)
    ca.data.foreach_set('color', flat.reshape(-1))
    me.shade_smooth()
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    # end caps (closed with a fan to the ring centre)
    return ob, (T, Bw, Bd, s)


# ================================================================================================ the scene
LOG('building scene')
# ---- dais: three tiers of cracked basalt + front stairs
TIERS = [  # (size x,y,z), centre y, top z
    ((19.0, 11.4, 0.80), 0.8, 0.0),
    ((16.0, 9.6, 0.80), 1.4, 0.8),
    ((13.2, 7.8, 0.80), 2.0, 1.6),
]
for i, (sz, cy, z0) in enumerate(TIERS):
    box(f'tier{i}', (0, cy, z0 + sz[2] / 2 - 0.3 * 0), sz, M['stone'] if i % 2 == 0 else M['stone_b'], step=0.62, bevel=0.09, chip=0.07, seed=i + 1, fn=2.4)
DAIS_TOP = 2.4
# bottom plinth ring of broken blocks in front (rubble steps)
for i in range(9):
    x = -8.2 + i * 2.05 + rs.uniform(-0.2, 0.2)
    box(f'step{i}', (x, -5.0 + rs.uniform(-0.1, 0.15), 0.35), (1.9 + rs.uniform(-0.3, 0.2), 0.9, 0.7 + rs.uniform(-0.12, 0.1)), M['stone'], bevel=0.08, chip=0.07, seed=20 + i,
        rot=(0, 0, rs.uniform(-0.05, 0.05)))

# ---- crimson runner down the stairs (follows tier tops/risers, ragged)
runner = [(-5.4, 0.0), (-5.4 + 0.0, 0.0)]
tx0, tx1 = -1.75, 1.75
steps = [(-5.15, 0.0, 0.8), (-4.0, 0.8, 1.6), (-2.7, 1.6, 2.4)]  # (y edge of riser, z bottom, z top)
for k, (yy, z0, z1) in enumerate(steps):
    bm = bmesh.new()
    nx, nz = 14, 5
    ytop_to = yy + (1.25 if k < 2 else 1.3)
    # riser
    vs = []
    for i in range(nx + 1):
        row = []
        for j in range(nz + 1):
            x = tx0 + (tx1 - tx0) * i / nx
            z = z0 + (z1 - z0) * j / nz
            row.append(bm.verts.new((x, yy - 0.08, z + 0.06)))
        vs.append(row)
    for i in range(nx):
        for j in range(nz):
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    # tread
    ny = 6
    vs2 = []
    for i in range(nx + 1):
        row = []
        for j in range(ny + 1):
            x = tx0 + (tx1 - tx0) * i / nx
            y = yy - 0.08 + (ytop_to - yy + 0.08) * j / ny
            row.append(bm.verts.new((x, y, z1 + 0.06)))
        vs2.append(row)
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((vs2[i][j], vs2[i + 1][j], vs2[i + 1][j + 1], vs2[i][j + 1]))
    for v in bm.verts:
        v.co.z += 0.05 * mnoise.noise(Vector((v.co.x * 2.2 + k * 4, v.co.y * 1.6, v.co.z * 2))) + 0.03 * math.sin(v.co.x * 7 + k)
        v.co.y += 0.05 * mnoise.noise(Vector((v.co.x * 1.5, 3 + v.co.z * 2, k)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj_from_bm(f'runner{k}', bm, M['cloth'])
# runner on the tier-3 tread running back to the seat
bm = bmesh.new()
nx, ny = 14, 8
vsr = [[bm.verts.new((tx0 + (tx1 - tx0) * i / nx, -2.7 - 0.08 + (2.6 + 0.08) * j / ny, 2.46 + 0.04 * mnoise.noise(Vector((i * .4, j * .5, 7))))) for j in range(ny + 1)] for i in range(nx + 1)]
for i in range(nx):
    for j in range(ny):
        bm.faces.new((vsr[i][j], vsr[i + 1][j], vsr[i + 1][j + 1], vsr[i][j + 1]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
obj_from_bm('runner_top', bm, M['cloth'])
# gold trim lines along the runner edges
for sx_ in (tx0 + 0.18, tx1 - 0.18):
    for k, (yy, z0, z1) in enumerate(steps):
        pass

# ---- the throne
CY = 3.6       # centre depth of throne body
seat = box('seat_base', (0, CY - 0.2, DAIS_TOP + 0.95), (5.6, 3.6, 1.9), M['obsidian'], step=0.5, bevel=0.1, chip=0.03, seed=40, fn=2.0)
box('seat_plinth', (0, CY - 0.2, DAIS_TOP + 0.12), (6.4, 4.3, 0.34), M['stone_b'], step=0.6, bevel=0.07, chip=0.05, seed=41)
# cushion (crimson with gold piping)
cushion = box('cushion', (0, CY - 0.1, DAIS_TOP + 2.02), (4.1, 2.9, 0.36), M['cloth'], step=0.35, bevel=0.14, chip=0.04, seed=3, fn=3)
for dy in (-1.46, 1.46):
    pass
# armrests
for sg in (-1, 1):
    box(f'arm{sg}', (sg * 3.0, CY - 0.2, DAIS_TOP + 2.5), (1.15, 3.6, 2.2), M['obsidian'], step=0.5, bevel=0.12, chip=0.03, seed=50 + sg)
    box(f'armcap{sg}', (sg * 3.0, CY - 0.2, DAIS_TOP + 3.72), (1.45, 3.9, 0.3), M['stone_b'], step=0.5, bevel=0.07, chip=0.04, seed=52 + sg)
    # armrest finial: ball on a collar
    lathe(f'fin{sg}', [(0.32, 0), (0.38, 0.1), (0.3, 0.2), (0.5, 0.45), (0.62, 0.75), (0.5, 1.05), (0.12, 1.28)], M['gold'], seg=24, center=(sg * 3.0, CY - 1.7, DAIS_TOP + 3.9))

# tall back: slab + ogive crown + spires
BACK_Y = CY + 1.9
back = box('back', (0, BACK_Y, DAIS_TOP + 5.2), (5.9, 1.0, 6.8), M['obsidian'], step=0.5, bevel=0.1, chip=0.03, seed=60, fn=1.8)
box('back_frame_l', (-2.95, BACK_Y - 0.18, DAIS_TOP + 5.3), (0.45, 1.15, 7.0), M['stone_b'], step=0.5, bevel=0.07, chip=0.05, seed=61)
box('back_frame_r', (2.95, BACK_Y - 0.18, DAIS_TOP + 5.3), (0.45, 1.15, 7.0), M['stone_b'], step=0.5, bevel=0.07, chip=0.05, seed=62)
box('back_panel', (0, BACK_Y - 0.55, DAIS_TOP + 5.0), (3.6, 0.3, 5.0), M['obsidian'], step=0.4, bevel=0.1, chip=0.03, seed=63)
box('back_cap', (0, BACK_Y - 0.05, DAIS_TOP + 8.75), (5.2, 1.0, 0.8), M['stone_b'], step=0.5, bevel=0.08, chip=0.05, seed=64)
BACK_TOP = DAIS_TOP + 9.15
# spires: central tall + two side + crockets
def spire(name, x, y, z, w, h, mat=None, sides=4, top=0.0):
    ob = lathe(name, [(w, 0), (w * 0.92, h * 0.55), (top, h)], mat or M['stone_b'], seg=sides, center=(x, y, z))
    ob.rotation_euler = (0, 0, math.pi / sides)
    ob.data.shade_flat()
    return ob


spire('sp_c', 0, BACK_Y - 0.05, BACK_TOP - 0.2, 0.62, 3.6, M['obsidian'])
spire('sp_l', -1.75, BACK_Y - 0.05, BACK_TOP - 0.3, 0.42, 2.2, M['obsidian'])
spire('sp_r', 1.75, BACK_Y - 0.05, BACK_TOP - 0.3, 0.42, 2.2, M['obsidian'])
spire('sp_ll', -2.95, BACK_Y - 0.15, BACK_TOP - 0.45, 0.34, 1.4, M['stone_b'])
spire('sp_rr', 2.95, BACK_Y - 0.15, BACK_TOP - 0.45, 0.34, 1.4, M['stone_b'])
for k in range(5):
    for sg in (-1, 1):
        zc = BACK_TOP + 0.3 + k * 0.62
        spire(f'crock{k}{sg}', sg * (0.42 - k * 0.03), BACK_Y - 0.4, zc, 0.12, 0.45, M['obsidian'], 3)
for sg in (-1, 1):
    for k in range(6):
        spire(f'cs{k}{sg}', sg * 2.95, BACK_Y - 0.75, DAIS_TOP + 2.7 + k * 1.15, 0.14, 0.5, M['stone_b'], 3)
# carved medallion on the back panel: two intertwined glowing rings (serpent knot)
for k, (ox, rr_) in enumerate(((-0.42, 0.9), (0.42, 0.9))):
    th = np.linspace(0, 2 * np.pi, 60)
    pts = np.stack([ox + rr_ * np.cos(th), np.full_like(th, BACK_Y - 0.74), DAIS_TOP + 5.6 + rr_ * 1.25 * np.sin(th)], 1)
    ob, _ = sweep(f'knot{k}', np.vstack([pts, pts[:3]]), 0.075, 0.075, M['rune'], seg=10)
# vertical carved flutes on the panel (sunk emissive lines)
for xx in (-1.35, 1.35):
    box(f'flute{xx}', (xx, BACK_Y - 0.74, DAIS_TOP + 5.0), (0.07, 0.05, 4.2), M['rune'], bevel=0.0, chip=0.0, step=2)
# gold inlay bands across the panel
for zz in (2.9, 7.55):
    box(f'inlay{zz}', (0, BACK_Y - 0.72, DAIS_TOP + zz), (3.2, 0.08, 0.14), M['gold'], bevel=0.02, chip=0.0, step=0.6)

# ---- copper axe relic on the seat (head up on the right of the cushion), glowing faintly
def axe():
    haft = [(-2.4, CY - 0.9, DAIS_TOP + 2.40), (1.3, CY - 0.8, DAIS_TOP + 3.55)]
    a, b = Vector(haft[0]), Vector(haft[1])
    mid = (a + b) / 2
    ln = (b - a).length
    d = (b - a).normalized()
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.085, radius2=0.075, depth=ln)
    ob = obj_from_bm('haft', bm, M['wood'])
    ob.location = mid
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    # leather grip bands + pommel
    for t in np.linspace(-0.45, -0.12, 5):
        bmx = bmesh.new()
        bmesh.ops.create_cone(bmx, cap_ends=True, segments=14, radius1=0.1, radius2=0.1, depth=0.07)
        o2 = obj_from_bm('band', bmx, M['gold'])
        o2.location = a + d * (ln * (0.5 + t))
        o2.rotation_euler = ob.rotation_euler
    # axe head: bearded crescent profile in the (along haft, perpendicular) plane, extruded
    prof = [(0.00, 0.10), (0.12, 0.30), (0.28, 0.62), (0.42, 0.98), (0.56, 1.18), (0.66, 1.0), (0.72, 0.50), (0.72, 0.12),
            (0.72, -0.12), (0.72, -0.50), (0.66, -0.95), (0.56, -1.12), (0.40, -1.02), (0.30, -0.70), (0.16, -0.40), (0.0, -0.10)]
    perp = Vector((0, 0.0, 1.0))
    side = d.cross(perp).normalized()
    up = side.cross(d).normalized()
    base_pt = a + d * (ln * 0.74)
    bm = bmesh.new()
    top, bot = [], []
    for (u, v_) in prof:
        # blade lies in the plane (d, up); thickness along side
        p = base_pt + d * (u * 1.10 - 0.2) + up * (v_ * 1.10)
        top.append(bm.verts.new(p + side * 0.07))
        bot.append(bm.verts.new(p - side * 0.07))
    bm.faces.new(top)
    bm.faces.new(bot[::-1])
    for i in range(len(prof)):
        j = (i + 1) % len(prof)
        bm.faces.new((top[i], bot[i], bot[j], top[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.edges.ensure_lookup_table()
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2], offset=0.012, segments=1, affect='EDGES')
    obj_from_bm('axehead', bm, M['axe'], smooth=False)
    # spike
    bmx = bmesh.new()
    bmesh.ops.create_cone(bmx, cap_ends=True, segments=8, radius1=0.09, radius2=0.0, depth=0.5)
    o3 = obj_from_bm('spike', bmx, M['axe'])
    o3.location = a + d * (ln * 0.97 + 0.2)
    o3.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return base_pt


AXE_HEAD = axe()

# ---- braziers (stone pedestal, bowl, green witchfire)
BR = [(-6.6, -1.4), (6.6, -1.4)]
for k, (bx, by) in enumerate(BR):
    z0 = 1.6 if abs(bx) < 7 else 0.8
    prof = [(1.0, 0.0), (1.05, 0.25), (0.78, 0.45), (0.62, 0.9), (0.55, 1.5), (0.7, 1.7), (0.58, 1.9), (0.9, 2.2), (1.35, 2.7), (1.45, 2.95), (1.28, 2.95), (1.18, 2.7), (0.7, 2.45)]
    br = lathe(f'brazier{k}', prof, M['stone'], seg=36, center=(bx, by, DAIS_TOP - 1.4 + 0.0), noise_amp=0.05, seed=k)
    # iron bands
    for zz in (1.05, 2.2):
        lathe(f'band{k}{zz}', [(0.66 if zz < 2 else 0.95, 0), (0.7 if zz < 2 else 1.0, 0.08)], M['iron'], seg=36, center=(bx, by, DAIS_TOP - 1.4 + zz))
    # embers heap
    rock(f'embers{k}', (bx, by, DAIS_TOP - 1.4 + 2.78), 0.95, M['ember'], (1, 1, 0.35), seed=k + 3, amp=0.3)
    # flame tongues
    for t in range(0):
        ang = rs.uniform(0, 6.283)
        rad = rs.uniform(0.0, 0.85) * (1 if t > 0 else 0)
        h = rs.uniform(1.4, 3.1) if t > 0 else 3.8
        w = rs.uniform(0.32, 0.55)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=14, radius=1.0)
        lean = Vector((rs.uniform(-0.3, 0.3), rs.uniform(-0.3, 0.3), 0)) * h
        for v in bm.verts:
            z = (v.co.z + 1) / 2
            taper = (1 - z) ** 0.7 * (0.6 + 0.4 * math.sin(math.pi * min(1, z * 1.15)))
            wob = 1 + 0.25 * mnoise.noise(Vector((v.co.x * 2 + t * 5, v.co.y * 2, z * 3)))
            v.co = Vector((v.co.x * w * taper * wob + lean.x * z * z, v.co.y * w * taper * wob + lean.y * z * z, z * h))
        ob = obj_from_bm(f'flame{k}_{t}', bm, M['flame'])
        ob.location = (bx + rad * math.cos(ang), by + rad * math.sin(ang), DAIS_TOP - 1.4 + 2.9)
        ob.visible_shadow = False
    ln_ = bpy.data.lights.new(f'green{k}', 'POINT')
    ln_.color = (0.20, 1.0, 0.12)
    ln_.energy = 900.0
    ln_.shadow_soft_size = 0.8
    lo = link(bpy.data.objects.new(f'green{k}', ln_))
    lo.location = (bx, by - 0.2, DAIS_TOP - 1.4 + 4.0)

# ---- cobras
FR = 1.0
PSI = math.radians(24)


def cobra(sg, seed, name):
    """One colossal cobra, mirrored by sg (+1 right / -1 left): tail climbs the stairs, coils twice round the dais corner, trunk rises
    along the back's flank, hood flares over the throne, head leans toward the camera with the jaw open."""
    r_ = np.random.RandomState(seed)
    cx, cy = 5.1, CY - 0.3
    pts = []
    # tail: lies on the plinth, then up and onto the dais
    pts += [(sg * 9.0, -4.9, 0.95), (sg * 8.0, -4.6, 1.15), (sg * 7.0, -4.0, 1.25), (sg * 6.6, -3.2, 2.2), (sg * 6.9, -2.4, 2.95)]
    # helix coils round (cx, cy)
    th0 = -0.35 * math.pi
    turns = 1.95
    nh = 40
    for i in range(1, nh + 1):
        t = i / nh
        th = th0 + t * turns * 2 * math.pi * 1.0
        R = 2.35 - 0.55 * t + 0.12 * math.sin(t * 17)
        z = 3.1 + t * 3.55 + 0.1 * math.sin(t * 11)
        pts.append((sg * (cx + R * math.cos(th * (1))), cy + R * math.sin(th) * 0.9, z))
    # trunk up the flank of the backrest
    pts += [(sg * 4.25, BACK_Y - 1.2, 7.3), (sg * 4.05, BACK_Y - 1.5, 8.4), (sg * 3.95, BACK_Y - 1.7, 9.5), (sg * 3.95, BACK_Y - 1.8, 10.6),
            (sg * 3.95, BACK_Y - 1.7, 11.7)]
    P = catmull(pts, 12)
    # head forward bend
    hx = sg * 3.95
    top = P[-1]
    hood_end = top + np.array([0, 0.0, 0.0])
    P = np.vstack([P, catmull([top, top + np.array([sg * 0.35, -0.45, 0.70]), top + np.array([sg * 0.95, -1.15, 0.70]), top + np.array([sg * 1.85, -2.05, 0.25])], 10)[1:]])
    n = len(P)
    seglen = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seglen)])
    S_total = s[-1]
    s_top = s[len(catmull(pts, 12)) - 1]
    s_hood0 = s_top - 4.6
    s_hood1 = s_top - 0.35
    f = s / S_total
    A = np.zeros(n)
    Bd = np.zeros(n)
    for i in range(n):
        si = s[i]
        # body radius profile: tail thin -> belly thick -> trunk
        u = si / (s_top)
        r = 0.30 + 0.48 * np.clip(u / 0.2, 0, 1) ** 0.7
        r *= 1.0 + 0.04 * math.sin(si * 3.1)
        r = r * (1 - 0.30 * np.clip((u - 0.72) / 0.28, 0, 1))
        a_, b_ = r, r
        if si > s_hood0 - 0.01:
            # hood: smooth rise then rounded top, depth stays thin
            q = np.clip((si - s_hood0) / (s_hood1 - s_hood0), 0, 1.2)
            rise = np.clip(q / 0.84, 0, 1)
            rise = rise ** 1.15 * (3 - 2 * rise) * 0.5 + rise * 0.5
            fall = math.sqrt(max(0.0, 1 - ((max(q, 0.84) - 0.84) / 0.16) ** 2)) if q < 1.0 else 0.0
            flare = rise * (fall if q > 0.84 else 1.0)
            a_ = r + (2.0 - r) * flare
            b_ = r * (1 - 0.5 * flare) + 0.12
        if si > s_top - 0.05:
            # head: wedge, width tapering to the snout, height flattening
            h_ = np.clip((si - s_top + 0.05) / (S_total - s_top + 0.05), 0, 1)
            a_ = 1.20 * (1 - 0.52 * h_ ** 0.9) * (0.7 + 0.3 * min(1, h_ * 8))
            b_ = 0.72 * (1 - 0.50 * h_ ** 0.9) * (0.6 + 0.4 * min(1, h_ * 8))
        if si > S_total - 0.12:
            a_ *= 0.4
            b_ *= 0.4
        A[i] = a_
        Bd[i] = b_

    def pale(ff, nrm):
        # hood front + throat/belly pale: normals facing the camera (-y) inside the hood, down on the head
        front = np.clip((-nrm[..., 1] - 0.15) / 0.6, 0, 1)
        sc_ = (s / 1.0)[:, None]
        inhood = np.clip((sc_ - (s_hood0 + 0.25)) / 0.8, 0, 1) * np.clip((s_top + 0.25 - sc_) / 0.5, 0, 1)
        thr = np.clip((-nrm[..., 2] - 0.2) / 0.5, 0, 1) * np.clip((sc_ - s_top + 0.2) / 0.5, 0, 1)
        band = 0.72 + 0.28 * np.sin(sc_ * 17.0)
        return np.clip(front * inhood * band + thr, 0, 1)

    ob, fr = sweep(name, P, A, Bd, M['scales'], seg=36, wref=(math.cos(PSI), sg * math.sin(PSI), 0), wref_from=(s_top - 5.0) / S_total, pale=pale)
    # taper the tail tip closed with a cone
    T, Bw, Bdv, s_ = fr
    # --- head details (placed relative to the head's local frame)
    i0 = int(np.searchsorted(s, s_top + 0.15))
    head_p0 = P[i0]
    head_dir = (P[-1] - P[i0])
    head_dir /= np.linalg.norm(head_dir)
    side = np.cross(head_dir, np.array([0.0, 0.0, 1.0]))
    side /= np.linalg.norm(side)
    up = np.cross(side, head_dir)
    up /= np.linalg.norm(up)
    # lower jaw: swept tube from the head base, opened ~30 deg
    jaw_len = 2.1
    d_open = head_dir * math.cos(math.radians(40)) - up * math.sin(math.radians(40))
    jp = [head_p0 - up * 0.18 + head_dir * 0.1, head_p0 - up * 0.30 + head_dir * 0.5 + d_open * 0.35, head_p0 + d_open * jaw_len - up * 0.3]
    JP = catmull(jp, 8)
    ja = np.linspace(0.85, 0.30, len(JP))
    jb = np.linspace(0.34, 0.14, len(JP))
    jaw, _ = sweep(name + '_jaw', JP, ja, jb, M['scales'], seg=16, wref=tuple(side), wref_from=0.0)
    # mouth interior (dark crimson wedge) between the jaws
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * 0.46, v.co.y * 1.05, v.co.z * 0.38))
    mo = obj_from_bm(name + '_mouth', bm, M['mouth'])
    mid = head_p0 + head_dir * 1.0 + d_open * 0.0 - up * 0.30
    mo.location = tuple(mid)
    mo.rotation_euler = Vector(tuple(head_dir)).to_track_quat('Y', 'Z').to_euler()
    # fangs (two curved cones on the upper jaw)
    for sx in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.13, radius2=0.0, depth=1.1)
        fa = obj_from_bm(name + f'_fang{sx}', bm, M['fang'])
        fa.location = tuple(head_p0 + head_dir * 1.25 + side * sx * 0.30 - up * 0.50)
        fa.rotation_euler = Vector(tuple(up * 1.0 - head_dir * 0.25)).to_track_quat('Z', 'Y').to_euler()
    # lower teeth row not modelled; forked tongue
    tp = [head_p0 + head_dir * 1.0 - up * 0.32, head_p0 + head_dir * 1.8 + d_open * 0.7 - up * 0.45, head_p0 + head_dir * 2.55 + d_open * 0.9 - up * 0.4]
    TP = catmull(tp, 8)
    tongue, _ = sweep(name + '_tongue', TP, np.linspace(0.07, 0.035, len(TP)), np.linspace(0.03, 0.02, len(TP)), M['tongue'], seg=8, wref=tuple(side), wref_from=0.0)
    for sx in (-1, 1):
        fk = [TP[-1], TP[-1] + head_dir * 0.2 + side * sx * 0.15, TP[-1] + head_dir * 0.4 + side * sx * 0.32]
        FK = catmull(fk, 6)
        sweep(name + f'_fork{sx}', FK, np.linspace(0.035, 0.012, len(FK)), np.linspace(0.02, 0.01, len(FK)), M['tongue'], seg=6, wref=tuple(side), wref_from=0.0)
    # glowing slit eyes
    for sx in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * 0.15, v.co.y * 0.34, v.co.z * 0.13))
        e = obj_from_bm(name + f'_eye{sx}', bm, M['eye'])
        e.location = tuple(head_p0 + head_dir * 0.72 + side * sx * 0.74 + up * 0.22)
        e.rotation_euler = Vector(tuple(head_dir)).to_track_quat('Y', 'Z').to_euler()
    # brow ridge: small dark wedge over each eye
    for sx in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * 0.24, v.co.y * 0.50, v.co.z * 0.14))
        br_ = obj_from_bm(name + f'_brow{sx}', bm, M['scales'])
        br_.location = tuple(head_p0 + head_dir * 0.70 + side * sx * 0.70 + up * 0.42)
        br_.rotation_euler = Vector(tuple(head_dir)).to_track_quat('Y', 'Z').to_euler()
    return ob


cobra(1, 1, 'cobraR')
cobra(-1, 2, 'cobraL')

# ---- foreground rubble, broken pillars, shield + spear
for i in range(46):
    side_ = rs.choice([-1, 1])
    x = rs.uniform(-11.5, 11.5)
    y = rs.uniform(-6.6, -4.4) if rs.rand() < 0.6 else rs.uniform(-4.6, 5.0)
    if abs(x) < 8.8 and y > -4.4:
        x = side_ * rs.uniform(8.9, 11.5)
    z0 = 0.15 if y < -4.0 else 0.8
    rock(f'rub{i}', (x, y, z0 + 0.1), rs.uniform(0.25, 0.8), M['stone'] if rs.rand() < 0.7 else M['stone_b'], (1, rs.uniform(0.7, 1.1), rs.uniform(0.5, 0.85)), seed=i, amp=0.35)
for sg in (-1, 1):
    for k in range(7):                       # tumbled blocks where the old pillars stood
        rock(f'blk{sg}{k}', (sg * (8.6 + rs.uniform(-0.5, 1.2)), rs.uniform(-1.8, 2.8), 0.9 + rs.uniform(0, 0.6)), rs.uniform(0.5, 1.0), M['stone_b'], (1, rs.uniform(.8, 1.2), rs.uniform(.6, 1.0)), seed=90 + k + sg * 9, amp=0.28)

# ---- tattered war banners on iron poles flanking the dais (frame the throne, catch the sunset)
def banner(sg, x, y, h, seed, lean):
    r2 = np.random.RandomState(seed)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.12, radius2=0.09, depth=h)
    pole = obj_from_bm(f'pole{sg}', bm, M['iron'])
    pole.location = (x, y, 0.8 + h / 2 - 0.3)
    pole.rotation_euler = (0.0, lean, 0.0)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.16, radius2=0.0, depth=0.9)
    tip = obj_from_bm(f'ptip{sg}', bm, M['iron'])
    tip.location = (x + math.sin(lean) * h * 0.5, y, 0.8 + h - 0.3 + 0.35)
    tip.rotation_euler = (0.0, lean, 0.0)
    # crossbar + ring
    bar = box(f'pbar{sg}', (x + math.sin(lean) * h * 0.46, y, 0.8 + h - 1.0), (2.6, 0.12, 0.12), M['iron'], bevel=0.03, chip=0.0, step=1.3)
    # cloth: hangs from the bar, ragged hem + side rips, billows in a breeze
    bm = bmesh.new()
    nx, nz = 14, 22
    cw, ch = 2.1, 4.8
    vs = []
    for j in range(nz + 1):
        row = []
        for i in range(nx + 1):
            u = i / nx - 0.5
            v = j / nz
            hem = (0.35 * mnoise.noise(Vector((u * 5 + seed, v * 3, 1))) + 0.35) * ch * 0.35 * (v ** 3)     # ragged lower edge (pulled up in places)
            z = 0.8 + h - 1.1 - (v * ch - hem * (1 if abs(u) < .5 else 0))
            wob = 0.28 * math.sin(v * 5.0 + seed) * v + 0.4 * v * v * sg * 0.5 + 0.15 * mnoise.noise(Vector((u * 3, v * 4 + seed, 0)))
            row.append(bm.verts.new((x + math.sin(lean) * h * 0.46 + u * cw * (1 - 0.2 * v), y + wob + 0.05, z)))
        vs.append(row)
    for j in range(nz):
        for i in range(nx):
            # rip a few ragged holes in the lower half
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = obj_from_bm(f'cloth{sg}', bm, M['cloth'])
    sol = ob.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = 0.03


banner(-1, -9.5, 4.2, 11.2, 5, 0.04)
banner(1, 9.4, 4.4, 10.2, 8, -0.05)

# ================================================================================================ lighting + camera
w = bpy.data.worlds.new('w')
w.use_nodes = True
sc.world = w
nt = w.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
wout = N(nt, 'ShaderNodeOutputWorld')
bg = N(nt, 'ShaderNodeBackground')
tcw = N(nt, 'ShaderNodeTexCoord')
sepw = N(nt, 'ShaderNodeSeparateXYZ')
nt.links.new(tcw.outputs['Generated'], sepw.inputs['Vector'])
zr = ramp(nt, [(0.30, (0.30, 0.10, 0.16, 1)), (0.50, (0.10, 0.04, 0.14, 1)), (0.75, (0.025, 0.012, 0.06, 1)), (1.0, (0.012, 0.008, 0.03, 1))])
nt.links.new(sepw.outputs['Z'], zr.inputs['Fac'])
dirv = N(nt, 'ShaderNodeVectorMath', operation='DOT_PRODUCT')
nt.links.new(tcw.outputs['Window'] if False else tcw.outputs['Generated'], dirv.inputs[0])
dirv.inputs[1].default_value = (-0.45, 0.9, 0.05)
sunr = ramp(nt, [(0.55, (0, 0, 0, 1)), (1.0, (1.0, 0.42, 0.12, 1))])
nt.links.new(dirv.outputs['Value'], sunr.inputs['Fac'])
adds = N(nt, 'ShaderNodeVectorMath', operation='ADD')
nt.links.new(zr.outputs[0], adds.inputs[0])
nt.links.new(sunr.outputs[0], adds.inputs[1])
nt.links.new(adds.outputs[0], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.45
nt.links.new(bg.outputs[0], wout.inputs['Surface'])

sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 9.0
sun.angle = 0.06
sun.color = (1.0, 0.50, 0.20)
so = link(bpy.data.objects.new('sun', sun))
tosun = Vector((-0.12, 0.93, 0.34)).normalized()
so.rotation_euler = (-tosun).to_track_quat('-Z', 'Y').to_euler()

fill = bpy.data.lights.new('fill', 'AREA')
fill.energy = 1100.0
fill.specular_factor = 0.4
fill.size = 18.0
fill.color = (0.55, 0.42, 1.0)
fo = link(bpy.data.objects.new('fill', fill))
fo.location = (6.0, -18.0, 12.0)
fo.rotation_euler = Vector((-6.0, 18.0, -12.0 + 6.0)).to_track_quat('-Z', 'Y').to_euler()

warm = bpy.data.lights.new('warm', 'SUN')          # raking sunset key from the camera's left: glints on scales, warm planes on the stone
warm.energy = 5.0
warm.angle = 0.30
warm.color = (1.0, 0.52, 0.24)
wo = link(bpy.data.objects.new('warm', warm))
wo.rotation_euler = (-Vector((-0.78, -0.42, 0.40)).normalized()).to_track_quat('-Z', 'Y').to_euler()

axl = bpy.data.lights.new('axeglow', 'POINT')
axl.energy = 260.0
axl.color = (1.0, 0.45, 0.14)
axl.shadow_soft_size = 0.4
ao_ = link(bpy.data.objects.new('axeglow', axl))
ao_.location = (AXE_HEAD.x, AXE_HEAD.y - 0.9, AXE_HEAD.z + 0.5)

for _nm in (arg('--off', '', str) or '').split(','):      # debugging: --off warm,fill,sun,green0,green1,axeglow
    if _nm and _nm in bpy.data.objects:
        bpy.data.objects[_nm].hide_render = True
cam = bpy.data.cameras.new('cam')
cam.lens = 47.0
cam.sensor_fit = 'HORIZONTAL'
cam.sensor_width = 36.0
cam.clip_end = 400
co = link(bpy.data.objects.new('cam', cam))
cam_pos = Vector((0.0, -27.0, 2.6))
look = Vector((0.0, 3.0, 5.7))
co.location = cam_pos
co.rotation_euler = (look - cam_pos).to_track_quat('-Z', 'Y').to_euler()
sc.camera = co
LOG('scene built', round(time.time() - T00, 1), 's')
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view
import json
KEY = {'braziers': [], 'axe': None}
for (bx, by) in BR:
    v = world_to_camera_view(sc, co, Vector((bx, by, DAIS_TOP - 1.4 + 2.9)))
    v2 = world_to_camera_view(sc, co, Vector((bx + 1.0, by, DAIS_TOP - 1.4 + 2.9)))
    KEY['braziers'].append({'x': v.x, 'y': 1 - v.y, 'unit': abs(v2.x - v.x)})
v = world_to_camera_view(sc, co, AXE_HEAD)
KEY['axe'] = {'x': v.x, 'y': 1 - v.y}
os.makedirs(os.path.join(ROOT, 'progress', 'tmp'), exist_ok=True)
json.dump(KEY, open(os.path.join(ROOT, 'progress', 'tmp', 'throne_keys.json'), 'w'))

# ================================================================================================ render
tmp = os.path.join(ROOT, 'progress', 'tmp')
os.makedirs(tmp, exist_ok=True)
sc.render.image_settings.file_format = 'OPEN_EXR'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '16'
p = os.path.join(tmp, 'throne_rgba.exr')
sc.render.filepath = p
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(p)
im.colorspace_settings.name = 'Non-Color'
wd, ht = im.size
a = np.empty(wd * ht * 4, np.float32)
im.pixels.foreach_get(a)
a = a.reshape(ht, wd, 4)[::-1]
np.save(os.path.join(tmp, 'throne_rgba.npy'), a.astype(np.float16))
bpy.data.images.remove(im)
try:
    os.remove(p)
except OSError:
    pass
LOG('rendered', wd, ht, round(time.time() - T00, 1), 's -> progress/tmp/throne_rgba.npy')
