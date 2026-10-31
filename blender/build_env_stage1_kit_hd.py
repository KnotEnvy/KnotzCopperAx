"""HD r34 A: deterministic hero huts. Run ONLY through tools/blender-run.mjs.

--preview: geometry + quick surface studies and matched close-up renders
--fast: full geometry, reduced textures; --release: final 4K bake + KTX2/meshopt GLB
--render-only <file.blend>: regenerate matched evidence from a saved build
All writable output stays in progress/tmp/hd-s1-huts and progress/shots/hd-stage1/A2.
"""
import os
import sys
import json
import math
import random
import time
import struct
import argparse
import copy
import shutil
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from stage1_hd_mesh import Mesh, solid_patch, seat_small_fragments, snap_rim_to_reeds
import stage1_hd_surfaces as surfaces

CONFIG = {
    'seed': 340913,
    'out': os.path.join(ROOT, 'progress/tmp/hd-s1-huts'),
    'panels': os.path.join(ROOT, 'progress/shots/hd-stage1/A2'),
    'donor': os.path.join(ROOT, 'public/assets/models/env_stage1_kit.glb'),
    'donor_meta': os.path.join(ROOT, 'public/assets/models/env_stage1_kit.json'),
    'donor_albedo': os.path.join(ROOT, 'progress/tmp/hd-s1-huts/baseline/Ashen_surface_bake.png'),
    'donor_straw': os.path.join(ROOT, 'progress/tmp/hd-s1-huts/baseline/Ashen_straw_fringe_RGBA.png'),
    'contract': os.path.join(ROOT, 'progress/tmp/hd-s1-huts/baseline/contract.json'),
    'atlas': 4096,
    'preview_atlas': 1024,
    'straw': (2048, 1024),
    'preview_straw': (1024, 512),
    'atlas_value_scale': .96,
    'hut_budget': 60000,
    'aggregate_budget': 420000,
    'node': '/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node',
    'encoder': os.path.join(ROOT, 'progress/tmp/hd-r34-foundation/enc05/node_modules/ktx2-encoder'),
    'roof_courses': 7,
    'roof_shoulder_inset': .50,
    'eave_kick_m': .26,
    'eave_droop_m': .13,
    'course_lift_m': .105,
    'course_toe_lift_m': .075,
    'course_root_ao': .45,
    'preserve_donor_reed_study': True,
    'linear_alpha_mips': True,
    'wall_height': 2.05,
    'render_size': (1600, 900),
    'render_samples': 24,
    'gates': (3, 5, 7, 11, 13, 19, 17),
    'specs': [
        # seed, width, depth, rise, collapse, hole-u, gutted, yaw
        (3, 5.6, 4.0, 2.5, .75, 1.0, False, .12),
        (5, 5.4, 3.9, 2.5, 0, None, True, -.25),
        (7, 6.0, 4.2, 2.8, 1, -.6, False, -.30),
        (11, 5.2, 3.9, 2.5, .35, 1.2, False, .22),
        (13, 5.8, 3.9, 2.5, .8, None, False, -.12),
        (19, 5.2, 3.9, 2.5, .5, None, False, .20),
        (17, 5.4, 3.9, 2.5, 0, None, True, .30),
    ],
}


def log(*args):
    print('[HD huts]', *args, flush=True)


def build_foundation(B, s):
    from stage1_hd_huts_rework import foundation
    foundation(B, s, CONFIG)


def build_frame(B, s):
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    hx, hz, wall, H = w/2, d/2, CONFIG['wall_height'], CONFIG['wall_height']+rise
    rng = B.rng
    for x in (-hx, -w/6, w/6, hx):
        for y in (-hz, hz):
            h = wall
            if gutted and ((seed == 5 and x == w/6 and y > 0) or (seed == 17 and x == -w/6 and y < 0)):
                h = .91
            B.timber((x, y, .16), (x+rng.uniform(-.035, .035), y, h), .125, .92, broken=h<1.2, cap_heat=.15)
            if h > 1.4 and y < 0:
                B.joint((x, y, wall-.055), .13, (0, 0, 1), 2+(seed % 2))
    for y in (-hz, hz):
        B.timber((-hx-.20, y, wall), (hx+.20, y, wall-.035), .13, .88)
        B.timber((-hx, y, .27), (-.72, y, .27), .085, .63)
        B.timber((.72, y, .27), (hx, y, .27), .085, .63)
    for x in (-hx, hx):
        B.timber((x, -hz, wall), (x, 0, H), .115, .9)
        B.timber((x, 0, H), (x, hz, wall), .11, .82)
        B.timber((x, -hz, .26), (x, hz, .26), .08, .65)
        B.timber((x, -hz, .35), (x, -.30, wall), .075, .78)
        B.joint((x, 0, H-.04), .135, (1, 0, 0), 2)
    ridge_end = .38 if gutted else .04
    B.timber((-hx-ridge_end, 0, H), (hx+ridge_end, 0, H-.10), .145, .92)
    if hu is None:
        hu = hx*.4
    count = 8 if seed != 17 else 7
    for i in range(count):
        x = -hx+.12+(w-.24)*i/(count-1)+rng.uniform(-.04, .04)
        for side in (-1, 1):
            a = Vector((x, 0, H-.08))
            b = Vector((x+rng.uniform(-.04, .04), side*(hz+.46), wall-.17))
            if seed == 7 and side == -1:
                drop = .49*max(0, 1-abs(x+.5)/2.6)
                a.z -= drop*.65
                b.z -= drop
            broken = side == -1 and abs(x-hu) < (1.20+collapse*.7)
            if gutted:
                broken = (i+seed) % 3 == 0
            if broken:
                B.timber(a, a.lerp(b, rng.uniform(.24, .39)), .105, .58, broken=True, cap_heat=.34)
                B.timber(b, b.lerp(a, rng.uniform(.14, .28)), .10, .51, broken=True, cap_heat=.28)
            else:
                B.timber(a, b, .10, .77)
    for side in (-1, 1):
        for j, t in enumerate((.30, .64)):
            y, z = side*(hz+.45)*t, H-(rise+.16)*t
            if side < 0:
                gap = .24 if j == 0 else .36
                c = -.20 if seed in (5, 17) else hu
                B.timber((-hx, y, z), (c-gap, y, z-.04), .086, .73, broken=True, cap_heat=.18)
                B.timber((hx, y, z-.03), (c+gap, y, z-.10), .077, .61, broken=True, cap_heat=.21)
            else:
                B.timber((-hx, y, z), (hx, y, z-.035), .085, .73)
    # Set back from the aperture: genuine oblique braces with dark air between.
    if not gutted:
        for i in range(4):
            x = max(-hx+.2, min(hx-.2, hu-1.30+i*.71))
            B.timber((x, hz*.46, wall+.08), (x+.29, hz*.05, H-.50), .077, .47)
    else:
        # One long fallen rafter bears against the frame; a second hangs off plate.
        sign = 1 if seed == 5 else -1
        B.timber((sign*(hx-.35), -.18, wall+.02), (sign*(hx-.87), -hz-.96, -.015), .13, .68, broken=True, cap_heat=.13)
        B.timber((-sign*.6, -hz-.01, wall+.07), (-sign*.30, -hz-.33, .96), .10, .62, broken=True, cap_heat=.18)


def build_walls(B, s):
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    hx, hz, wall = w/2, d/2, CONFIG['wall_height']
    rng = B.rng
    for side in (-1, 1):
        for bay in range(3):
            x0, x1 = -hx+bay*w/3+.07, -hx+(bay+1)*w/3-.07
            if bay == 1 and side == -1:
                continue
            top = wall-.14
            if side < 0 and bay == 2:
                top = 1.0+seed % 3*.11
            # Every weave differs in pitch, broken ends and stick spacing.
            uprights = np.linspace(x0+.05, x1-.05, 6 if (seed+bay) % 2 else 5)
            for i, x in enumerate(uprights):
                end = wall-rng.uniform(.08, .36)
                B.timber((x, side*(hz-.015), .25), (x+rng.uniform(-.035, .035), side*(hz-.015), end), .024, .82, sides=6, bark=False)
            for row in range(9+(seed+bay) % 3):
                z = .46+row*(.125+(seed % 4)*.006)
                if z > wall-.10 or (gutted and rng.random() < .20):
                    continue
                previous = None
                for i, x in enumerate(uprights):
                    p = (x, side*(hz+.006)+(.029 if (i+row+bay) % 2 else -.029), z+rng.uniform(-.016, .016))
                    if previous is not None:
                        B.timber(previous, p, .019, .90 if row % 3 else .69, sides=5, bark=False)
                    previous = p
            if not gutted:
                outline = [(x0, side*(hz-.055), .30), (x1, side*(hz-.055), .30),
                           (x1, side*(hz-.055), top-.10), (x1-.22, side*(hz-.055), top+.08),
                           (x1-.38, side*(hz-.055), top-.03), ((x0+x1)/2, side*(hz-.055), top+.12),
                           (x0+.25, side*(hz-.055), top-.04), (x0, side*(hz-.055), top+.04)]
                # Missing chunks expose withies, with thickness on broken edges.
                if side == -1 and bay == 2:
                    outline[2:5] = [(x1, side*(hz-.055), .71), (x1-.32, side*(hz-.055), .83), (x1-.56, side*(hz-.055), .65)]
                B.solid(outline, .11, 2, (.78, .75, .67), (0, -side, 0))
            elif bay == (seed % 3):
                B.solid([(x0, side*(hz-.03), .28), (x1, side*(hz-.03), .28), (x1-.14, side*(hz-.03), .60), (x0+.17, side*(hz-.03), .81)], .10, 2, (.43, .45, .42), (0, -side, 0))
            if seed in (11, 13) and side < 0:
                # Split plank remnants are polygonal hewn lengths, not cuboids.
                for i in range(7):
                    x = x0+.10+(x1-x0-.2)*i/6
                    t = wall-rng.uniform(.05, .53)
                    B.timber((x, -hz-.09, .30), (x+rng.uniform(-.025, .025), -hz-.09, t), .09, .74+i % 3*.06, broken=True, sides=6, flattened=.40)
                if bay == 2:
                    B.timber((x0, -hz-.13, .60), (x1, -hz-.13, 1.66), .073, .77, flattened=.5)
    if not gutted:
        # End wall fields close the room, allowing a dark spatial interior.
        H = wall+rise
        for x in (-hx, hx):
            pts = [(x, -hz+.04, .30), (x, hz-.04, .30), (x, hz-.04, wall-.07), (x, 0, H-.19), (x, -hz+.04, wall-.07)]
            B.solid(pts, .10, 2, (.55, .55, .50), (-1 if x > 0 else 1, 0, 0))
        # Recessed rear wall broken into framed fields; no flat black aperture fill.
        for j in range(3):
            x0, x1 = -hx+j*w/3+.1, -hx+(j+1)*w/3-.1
            B.solid([(x0, hz-.12, .28), (x1, hz-.12, .28), (x1-.05, hz-.12, 1.82), (x0+.06, hz-.12, 1.72)], .06, 2, (.32, .35, .35))
        # Door posts have asymmetric cheek faces; opening dimensions remain Low's.
        for x in (-.76, .74):
            B.timber((x, -hz-.06, .24), (x+.025, -hz-.06, wall-.05), .095, .94, sides=7)
        B.timber((-.84, -hz-.06, wall-.16), (.82, -hz-.06, wall-.16), .085, .78)
        if seed in (3, 19):
            count = 3 if seed == 3 else 4
            for i in range(count):
                x = -.63+i*.17
                B.timber((x, -hz-.13, .30), (x+.025, -hz-.13, 1.63-i*(.10 if seed == 3 else .065)), .087, .81, sides=6, flattened=.55, broken=True)
            B.timber((-.72, -hz-.17, .77), (-.06, -hz-.17, .65), .045, .9, flattened=.6)
        elif seed == 7:
            for i in range(4):
                B.timber((-.45+i*.22, -hz-.02, .20), (-.46+i*.22, -hz-1.10, -.015), .09, .65, sides=6, flattened=.48, broken=True)
        elif seed == 11:
            B.timber((.66, -hz+.03, 1.40), (1.42, -hz-.60, .12), .11, .74, sides=7, flattened=.5, broken=True)


def roof_functions(s, side):
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    hx, hz, H = w/2, d/2, CONFIG['wall_height']+rise
    hu = hu if hu is not None else hx*.4
    slope = math.hypot(rise+.28, hz+.55)
    D = Vector((0, side*(hz+.55)/slope, -(rise+.28)/slope))
    N = Vector((0, side*(rise+.28)/slope, (hz+.55)/slope))
    def hole(u, v):
        rag = .052*math.sin(u*11+v*8+seed)+.034*math.sin(u*23-v*13)
        if side > 0:
            return 1+(u+.68)+.12*math.sin(v*9+u*4) if seed == 7 else 50
        if seed == 11:
            ax, ay = (u+1.15)/.70, (v-.36*slope)/.64
            a = max(abs(ax)*.85-ay*.30, ay*.92, -ay*.95)+rag
            bx, by = (u-1.04)/.88, (v-.61*slope)/.68
            b = max(abs(bx+by*.35), abs(by))+.10*math.sin(v*5+u*3)
            notch = max(abs(u-1.34)/.24, (.71*slope-v)/.56+1)
            return min(a, b, notch)+rag
        if seed == 7:
            return 1+(abs(u+.30)-1.33-.27*v-.20*math.sin(v*2.7))+rag
        du, dv = (u-hu)/(1+collapse*.95), (v-.45*slope)/(.65+collapse*.62)
        main = max(abs(du+dv*.17), abs(dv)*.93)+rag+.10*math.sin(v*4+seed)
        notch = max(abs(u-hu-.2*math.sin(v*3))/.27, (.58*slope-v)/.48+1)+rag
        return min(main, notch) if seed in (3, 13) else main
    def sag(u, v):
        broad = .085*math.sin(u*1.50+seed)*math.sin(v/slope*math.pi)
        if seed == 7 and side < 0:
            broad += .48*max(0, 1-abs(u+.5)/2.8)*math.sin(min(1, v/slope)*math.pi*.8)
        return broad
    def point(u, v):
        return Vector((u, 0, H-sag(u, v)))+D*v
    def paint(u, v):
        h = hole(u, v)
        clamp = lambda x: max(0, min(1, x))
        burn = clamp((1.40-h+.065*math.sin(u*43-v*6))/.20)
        patch = .5+.5*math.sin(u*2.6+v*.9+seed)*math.sin(v*3.1-u)
        weather = clamp(v/slope*.75+patch*.40)
        straw = np.array((.90, .77, .59))*(1-weather)+np.array((.52, .60, .65))*weather
        straw *= .63+.42*patch
        soot = 0
        if side < 0:
            soot = math.exp(-((u-hu)/(1+collapse*.75))**2)*clamp((slope*.46-v)/.75)*(.54+.30*math.sin(u*13+v*.7)**2)
        else:
            # Shaded rear pitch carries sparse low moss and damp weathering.
            damp = clamp((patch-.72)/.28)*.15
            straw *= np.array((1-damp*.7, 1-damp*.25, 1-damp))
        straw *= 1-soot*.38
        carbon = np.array((.018, .020, .019))*(.72+.48*abs(math.sin(u*31-v*17)))
        return tuple(straw*(1-burn)+carbon*burn)
    return slope, D, N, point, hole, paint


def build_roof(B, C, s, rim):
    from stage1_hd_huts_rework import roof
    roof(B, C, s, CONFIG, rim, roof_functions)


def build_chimney(B, s):
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    if seed not in (3, 7, 13):
        return
    x, y = -w/2+.42, .45
    # Fractured fieldstone stack around a dark shaft; no cubic repeated courses.
    for j in range(10):
        z = 2.02+j*.36
        for k in range(2):
            off = (k-.5)*.29
            B.rock((x+(off if j % 2 else 0), y+(0 if j % 2 else off), z),
                   (.23 if j % 2 else .32, .32 if j % 2 else .23, .23), j % 3, .44+j % 3*.055)
    B.face([(x-.18, y-.18, 5.48), (x+.18, y-.18, 5.48), (x+.18, y+.18, 5.48), (x-.18, y+.18, 5.48)], 1, color=(.06, .07, .08))


def fit_frame(objects, seed, baseline, rim, fractures):
    # Match donor opaque bounding box exactly with a single common affine map
    # applied to BOTH opaque geometry and fringe/anchors. Origin remains (0,0,0).
    body = objects[0]
    co = np.array([v.co[:] for v in body.data.vertices])
    target = baseline['meshes'][f'hut_{seed}']
    # Y-up GLB -> Blender Z-up
    lo = np.array((target['min'][0], -target['max'][2], target['min'][1]))
    hi = np.array((target['max'][0], -target['min'][2], target['max'][1]))
    scale = (hi-lo)/(co.max(0)-co.min(0))
    shift = lo-co.min(0)*scale
    for ob in objects:
        for v in ob.data.vertices:
            v.co = np.asarray(v.co)*scale+shift
        ob.data.update()
    def xf(p):
        return tuple(np.asarray(p)*scale+shift)
    return [xf(p) for p in rim], [xf(p) for p in fractures], {'scale':scale.tolist(), 'translation_baked':shift.tolist()}


def patch_export(path):
    b = open(path, 'rb').read()
    n = struct.unpack_from('<I', b, 12)[0]
    doc = json.loads(b[20:20+n])
    for m in doc['materials']:
        m['doubleSided'] = True
        if 'alpha_straw' in m.get('name', ''):
            m['alphaMode'], m['alphaCutoff'] = 'MASK', .45
        else:
            m['alphaMode'] = 'OPAQUE'
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' '*((-len(js)) % 4)
    rest = b[20+n:]
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546c67, 2, 20+len(js)+len(rest))+struct.pack('<II', len(js), 0x4e4f534a)+js+rest)


def bake_contact_ao(ob):
    """Deterministic local hemisphere visibility baked into RGB, never heat alpha."""
    me = ob.data
    me.calc_loop_triangles()
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles], all_triangles=True)
    ca = me.color_attributes.active_color
    factors = []
    for p in me.polygons:
        n = p.normal.copy()
        t = n.cross(Vector((0, 0, 1)))
        if t.length < .1:
            t = n.cross(Vector((0, 1, 0)))
        t.normalize()
        bitangent = n.cross(t).normalized()
        center = p.center+n*.004
        rays = [n*.75+t*.66, n*.75-t*.66, n*.75+bitangent*.66, n*.75-bitangent*.66]
        vis = sum(1 if bvh.ray_cast(center, ray.normalized(), .48)[0] is None else .12 for ray in rays)/len(rays)
        ao = .61+.39*vis
        factors.append(ao)
        for li in p.loop_indices:
            c = ca.data[li].color
            ca.data[li].color = (c[0]*ao, c[1]*ao, c[2]*ao, c[3])
    return {'rays_per_face':4, 'radius_m':.48, 'mean_visibility_factor':float(np.mean(factors)), 'alpha_untouched':True}


def set_vertex_render_material(mat):
    n, l = mat.node_tree.nodes, mat.node_tree.links
    bs = n.get('Principled BSDF')
    base = bs.inputs['Base Color'].links[0].from_socket
    vc = n.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    mix = n.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    l.new(base, mix.inputs[1])
    l.new(vc.outputs['Color'], mix.inputs[2])
    l.new(mix.outputs[0], bs.inputs['Base Color'])
    # Ember shader is deliberately omitted in both arms: forms/materials compared
    # in the SAME fixed dusk light, without flames obscuring hole geometry.
    bs.inputs['Specular IOR Level'].default_value = .08


def donor_render_materials(donors):
    # glTF import multiplies COLOR_0 alpha into straw opacity. Here alpha is heat,
    # so rebuild the donor shader with ONLY texture alpha and one RGB multiply.
    cache = {}
    for ob in donors:
        for slot in ob.material_slots:
            original = slot.material
            if original not in cache:
                images = [n.image for n in original.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
                color = next(i for i in images if 'normal' not in i.name.lower())
                normal = next(i for i in images if 'normal' in i.name.lower())
                is_straw = 'straw' in original.name.lower()
                m = surfaces.material(original.name+'__render', color, normal, is_straw)
                next(n for n in m.node_tree.nodes if n.type == 'NORMAL_MAP').inputs['Strength'].default_value = .70 if is_straw else .55
                cache[original] = m
            slot.material = cache[original]


def render_gates(hd, donors, out):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = CONFIG['render_samples']
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = CONFIG['render_size']
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world.color = (.16, .12, .17)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (.23, .18, .27, 1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value = .45
    # Match the stage's directional key intensity and orientation in Blender axes.
    sun_data = bpy.data.lights.new('stage_key_2_3', 'SUN')
    sun_data.energy, sun_data.color, sun_data.angle = 2.3, (1, .78, .62), .09
    sun = bpy.data.objects.new('stage_key_2_3', sun_data)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (-Vector((.64, -.30, .66))).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.035))
    ground = bpy.context.object
    ground.name = 'evidence_ground_only'
    gm = bpy.data.materials.new('evidence_matte_ground')
    gm.use_nodes = True
    gm.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.085, .071, .073, 1)
    gm.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = 1
    ground.data.materials.append(gm)
    for name, energy, color, pos, size in [
        ('dusk_key', 900, (1, .69, .45), (-6, -7, 10), 5),
        ('dusk_fill', 450, (.53, .60, 1), (5, -3, 7), 7),
        ('dusk_rim', 1000, (1, .45, .23), (2, 5, 8), 4),
    ]:
        light = bpy.data.lights.new(name, 'AREA')
        light.energy, light.color, light.shape, light.size = energy, color, 'DISK', size
        ob = bpy.data.objects.new(name, light)
        bpy.context.collection.objects.link(ob)
        ob.location = pos
        ob.rotation_euler = (Vector((0, 0, 2.4))-ob.location).to_track_quat('-Z', 'Y').to_euler()
    camera_data = bpy.data.cameras.new('stage_camera_same_pitch')
    camera = bpy.data.objects.new('stage_camera_same_pitch', camera_data)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    camera_data.type = 'PERSP'
    camera_data.sensor_fit = 'VERTICAL'
    camera_data.sensor_height = 32
    camera_data.lens = 32/(2*math.tan(math.radians(32)/2))
    ray = Vector((0, -13.8, 2.3)).normalized()
    panel_info = []
    for seed in CONFIG['gates']:
        spec = next(s for s in CONFIG['specs'] if s[0] == seed)
        target = Vector((0, 0, 2.55 if seed in (3, 7) else 2.2))
        height = 6.07 if seed in (3, 7) else 4.93
        distance = height/(.60*2*math.tan(math.radians(32)/2))
        camera.location = target+ray*distance
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        for objects, label in ((donors, 'low'), (hd, 'hd')):
            for ob in donors+hd:
                ob.hide_render = True
            active = [o for o in objects if o.name.split('__')[0] in (f'hut_{seed}', f'straw_{seed}')]
            for ob in active:
                ob.hide_render = False
                ob.rotation_euler.z = spec[7]
            scene.render.filepath = os.path.join(out, f'hut_{seed}-{label}.png')
            bpy.ops.render.render(write_still=True)
            for ob in active:
                ob.rotation_euler.z = 0
            log('gate render', seed, label)
        panel_info.append({'seed':seed, 'camera':list(camera.location), 'target':list(target), 'view_ray':list(ray), 'vertical_fov':32, 'yaw':spec[7], 'object_height_fraction_target':.60, 'same_light':True})
    with open(os.path.join(out, 'cameras.json'), 'w') as f:
        json.dump(panel_info, f, indent=2)


def main():
    argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--preview', action='store_true')
    mode.add_argument('--fast', action='store_true')
    mode.add_argument('--release', action='store_true')
    mode.add_argument('--render-only')
    ap.add_argument('--no-render', action='store_true')
    ap.add_argument('--no-codec', action='store_true', help='authoring PNG only; default --release also builds the shipping KTX2/meshopt GLB')
    ap.add_argument('--out')
    args = ap.parse_args(argv)
    out = args.out or os.path.join(CONFIG['out'], 'release' if args.release else 'preview')
    os.makedirs(out, exist_ok=True)
    textures = os.path.join(out, 'textures')
    os.makedirs(textures, exist_ok=True)
    t0 = time.time()
    if args.render_only:
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.render_only))
        hd = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.endswith('__low')]
        donors = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name.endswith('__low')]
        render_gates(hd, donors, out)
        return
    from stage1_hd_audit import prepare_baseline
    prepare_baseline(CONFIG)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=CONFIG['donor'])
    donors = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for ob in donors:
        ob.name += '__low'
        ob.data.name += '__low'
        ob.hide_render = True
    log('donor imported', time.time()-t0)
    mat, surface_report = surfaces.atlas(CONFIG, textures, not args.release)
    straw = surfaces.straw(CONFIG, textures, not args.release)
    log('surface normal/cavity bakes complete', time.time()-t0)
    baseline = json.load(open(CONFIG['contract']))
    metadata = copy.deepcopy(json.load(open(CONFIG['donor_meta'])))
    metadata.update(version=5, revision='HD-r34-F2-hut5-gutted-rework', fast=not args.release)
    metadata['stoneBake'] = {'normal':'original HD surface-height tangent bake', 'ao':'surface cavity albedo + structural vertex occlusion', 'atlasSize':CONFIG['atlas'] if args.release else CONFIG['preview_atlas']}
    metadata['hd'] = {'material':'lambert-compatible', 'islandsDiscarded':0, 'verticesDiscarded':0, 'surfaceStudies':surface_report, 'parts':{}, 'frameFit':{}, 'rimSamples':{}}
    hd = []
    metadata['hd']['contactAO'] = {}
    metadata['hd']['fragmentSeating'] = {}
    for s in CONFIG['specs']:
        seed = s[0]
        B, C = Mesh(f'hut_{seed}', CONFIG, random.Random(CONFIG['seed']+seed*17)), Mesh(f'straw_{seed}', CONFIG, random.Random(seed+77))
        rim = []
        hut5 = None
        if seed == 5:
            # F2 (fix round): the screen-1 gutted hut is rebuilt in its own module (broken truss, surviving
            # daub mass, interior). Every other hut keeps the A2 builders below and its own RNG stream.
            from stage1_hd_hut5_fix import build_hut5
            hut5 = build_hut5(B, s, CONFIG, build_foundation)
        else:
            for name, fn in [('foundation', build_foundation), ('timber', build_frame), ('walls', build_walls), ('chimney', build_chimney)]:
                before = len(B.f)
                fn(B, s)
                B.mark(name, before)
            before = len(B.f)
            build_roof(B, C, s, rim)
            B.mark('thatch_mass', before)
            # A few grounded timber lengths at varied angles, touching the footing.
            for i in range(4):
                x = B.rng.uniform(-s[1]/2+.2, s[1]/2-.2)
                B.timber((x, -s[2]/2+.03, .015), (x+B.rng.uniform(-.55, .55), -s[2]/2-B.rng.uniform(.65, 1.40), -.03), .065, .59, broken=True, cap_heat=.09)
        objects = [B.finish(mat)]
        if C.f:
            objects.append(C.finish(straw))
        from stage1_hd_huts_rework import root_cut_fragments
        roots = root_cut_fragments(objects[0], objects[1] if C.f else None)
        seating = [seat_small_fragments(objects) for _ in range(3)]
        metadata['hd']['fragmentSeating'][str(seed)] = {'passes':seating, 'fragments_seated':sum(p['fragments_seated'] for p in seating),
            'max_translation_m':max(p['max_translation_m'] for p in seating), 'discarded_islands':0, 'discarded_vertices':0}
        metadata['hd']['fragmentSeating'][str(seed)]['physical_reed_roots'] = roots
        rim = snap_rim_to_reeds(objects[1] if C.f else None, rim)
        if hut5:
            # F2: the flame anchors are the fracture ends of the hearth debris inside the door (pre-fit here).
            rim = list(hut5['pit_fractures'])
        rim, fractures, fit = fit_frame(objects, seed, baseline, rim, B.fractures)
        # Recheck in the final placement frame, and then project the rim to the
        # final reeds. No component or vertex is removed by contact repair.
        final_seating = seat_small_fragments(objects)
        metadata['hd']['fragmentSeating'][str(seed)]['final_frame'] = final_seating
        if hut5:
            # F2: after the last normal recalculation, no closed hut_5 island may have negative volume.
            from stage1_hd_hut5_fix import fix_inverted
            metadata['hd']['fragmentSeating'][str(seed)]['inverted_islands_flipped'] = fix_inverted(objects[0])
            log('hut_5 inverted islands flipped', metadata['hd']['fragmentSeating'][str(seed)]['inverted_islands_flipped'])
        rim = snap_rim_to_reeds(objects[1] if C.f else None, rim)
        metadata['hd']['contactAO'][str(seed)] = bake_contact_ao(objects[0])
        hd += objects
        if not rim:
            rim = [p for p in fractures if p[2] < 2.2 and p[1] < 0]
        # Deterministically sample the actual new consumed contour, never donor anchors.
        if s[0] == 11:
            ordered = sorted(rim, key=lambda p:(p[0] > 0, p[2], p[0]))
        else:
            cx = s[5] if s[5] is not None else s[1]*.2
            ordered = sorted(rim, key=lambda p:math.atan2(p[2]-3.1, p[0]-cx))
        count = 3 if s[6] else 6
        anchors = [ordered[min(len(ordered)-1, int((i+.5)*len(ordered)/count))] for i in range(count)]
        y_up = lambda p:[float(p[0]), float(p[2]), float(-p[1])]
        hm = metadata['huts'][str(seed)]
        hm['flames'] = [y_up(p) for p in anchors]
        smoke_groups = ([p for p in anchors if p[0] < 0], [p for p in anchors if p[0] >= 0]) if seed == 11 else (anchors,)
        hm['smoke'] = [y_up(tuple(np.mean(group, axis=0)+np.array((0, .05, .55)))) for group in smoke_groups if group]
        if hut5:
            # F2: extra anchors for the release owner's interior fire light (Y-up, hut-local, same frame as flames).
            xf = lambda p: tuple(np.asarray(p, dtype=float)*np.asarray(fit['scale'])+np.asarray(fit['translation_baked']))
            for key, value in hut5['anchors'].items():
                hm[key] = [y_up(xf(p)) for p in value] if isinstance(value, list) else y_up(xf(value))
        metadata['hd']['parts'][str(seed)] = B.parts
        metadata['hd']['frameFit'][str(seed)] = fit
        metadata['hd']['rimSamples'][str(seed)] = [y_up(p) for p in rim]
        log('geometry complete', seed, [(o.name, sum(len(p.vertices)-2 for p in o.data.polygons)) for o in objects], 'rim samples', len(rim), time.time()-t0)
    # Keep the contracted donor scatter-rock geometry exactly, with the shared HD atlas.
    for ob in donors:
        if ob.name.startswith('stone_'):
            cp = ob.copy()
            cp.data = ob.data.copy()
            cp.name = ob.name.replace('__low', '')
            cp.data.name = cp.name
            cp.data.materials.clear()
            cp.data.materials.append(mat)
            bpy.context.collection.objects.link(cp)
            hd.append(cp)
    metadata['triangles'] = {o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in hd}
    for s in CONFIG['specs']:
        total = sum(n for name, n in metadata['triangles'].items() if name in (f'hut_{s[0]}', f'straw_{s[0]}'))
        assert total <= CONFIG['hut_budget'], (s[0], total)
    assert sum(metadata['triangles'].values()) <= CONFIG['aggregate_budget']+4500
    bpy.ops.object.select_all(action='DESELECT')
    for ob in hd:
        ob.select_set(True)
        ob.hide_render = False
    bpy.context.view_layer.objects.active = hd[0]
    path = os.path.join(out, 'env_stage1_kit.png.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_animations=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='AUTO', export_extras=True)
    patch_export(path)
    with open(os.path.join(out, 'env_stage1_kit.hd.json'), 'w') as f:
        json.dump(metadata, f, indent=2)
    from stage1_hd_audit import audit
    result = audit(path, os.path.join(out, 'env_stage1_kit.hd.json'), os.path.join(out, 'contract-audit.json'))
    assert result['status'] == 'PASS', 'HD kit contract audit failed'
    if args.release and not args.no_codec:
        from stage1_hd_codec import encode_release
        encode_release(path, os.path.join(out, 'env_stage1_kit.hd.json'), out, CONFIG['node'], CONFIG['encoder'],
                       repair_alpha_mips=CONFIG['linear_alpha_mips'])
    elif not args.release:
        shutil.copyfile(path, os.path.join(out, 'env_stage1_kit.hd.glb'))
    log('export complete', path, sum(metadata['triangles'].values()), time.time()-t0)
    # Vertex tint is explicit for Blender evidence, after export has preserved RGBA.
    donor_render_materials(donors)
    materials = {m for ob in hd+donors for m in ob.data.materials if m}
    for m in materials:
        set_vertex_render_material(m)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'huts_hd.blend'))
    if not args.no_render:
        panel_dir = os.path.join(CONFIG['panels'], 'release' if args.release else 'preview')
        os.makedirs(panel_dir, exist_ok=True)
        render_gates(hd, donors, panel_dir)
    log('DONE', time.time()-t0, metadata['triangles'])


if __name__ == '__main__':
    main()
