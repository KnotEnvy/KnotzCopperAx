"""C2 earth family: chipped basalt with physically recessed, branching magma fractures.
Only run with tools/blender-run.mjs. Preview uses the same inexpensive fracture topology as release.
UV1.x stores heat independently of albedo. All surfaces, lips and fracture beds merge into one draw.
"""
import bpy
import math
import os
import random
import sys
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def texture():
    rng = np.random.default_rng(8204)
    n = 512
    # Isotropic, seamless mineral mottling; no square stretched bands resembling wood grain.
    yy, xx = np.mgrid[0:n, 0:n] / n * math.tau
    value = np.zeros((n, n)) + .58
    for frequency, amplitude in [(3, .012), (7, .014), (17, .022), (39, .027), (83, .022)]:
        for axis in range(7):
            fx = int(rng.integers(1, frequency + 1)); fy = frequency - fx + 1
            value += np.sin(xx * fx + yy * fy + rng.uniform(0, math.tau)) * amplitude
    value += (rng.random((n, n)) - .5) * .13
    pits = rng.random((n, n)) > .988
    value[pits] *= .64
    rgba = np.ones((n, n, 4), dtype=np.float32)
    rgba[:, :, :3] = value[:, :, None] * np.array([1.0, 1.0, .98])
    image = bpy.data.images.new('earth_basalt_mineral', width=n, height=n, alpha=True)
    image.pixels.foreach_set(rgba.ravel())
    image.filepath_raw = os.path.join(ROOT, 'public/assets/textures/magic_earth_basalt.png')
    os.makedirs(os.path.dirname(image.filepath_raw), exist_ok=True)
    image.file_format = 'PNG'
    image.save()


def build(variant):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    rng = random.Random(8204 + variant * 67)
    verts, faces, heat, uv, colors = [], [], [], [], []
    def vertex(p, t, hot, tint):
        verts.append(p); uv.append(t); heat.append(hot)
        colors.append((tint * .99, tint * .99, tint * .96, 1))
        return len(verts) - 1

    def clipped(poly, nx, ny, limit):
        result = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            da, db = a[0] * nx + a[1] * ny - limit, b[0] * nx + b[1] * ny - limit
            if da <= 1e-8:
                result.append(a)
            if (da < 0) != (db < 0):
                t = da / (da - db)
                result.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return result

    def triangulate(indices):
        # Ear clipping across the polygon, with no radial centre vertex or pinwheel normals.
        points = [Vector(verts[i]) for i in indices]
        lookup = {tuple(v): i for v, i in zip(points, indices)}
        for tri in tessellate_polygon([points]):
            faces.append(tuple(indices[v] if isinstance(v, int) else lookup[tuple(v)] for v in tri))

    # Separate stepped basalt masses. The silhouette breaks at the strata themselves;
    # sparse deep fissures carry heat, rather than a luminous outline around every face.
    rods = [(-.18, .02, .32, 1), (.26, -.14, .25, .66 + variant * .055),
            (-.40, -.18, .21, .43 + variant * .04), (.03, .22, .19, .36)]
    if variant == 3:
        rods = [(0, 0, .48, .82)]
    first_shard_count = 0
    for rod, (cx, cy, radius, height) in enumerate(rods):
        sides = 7 if variant != 3 else 5
        phase = .19 + variant * .43 + rod * .37
        ring = [(math.cos(phase + k * math.tau / sides) * radius * rng.uniform(.78, 1.15),
                 math.sin(phase + k * math.tau / sides) * radius * rng.uniform(.78, 1.15)) for k in range(sides)]
        levels = [0, .15, .34, .57, .79, 1] if variant != 3 else [0, .19, .69, 1]
        shifts = [(rng.uniform(-.045, .045), rng.uniform(-.035, .035), rng.uniform(.80, 1.12)) for _ in levels]
        slope = (-.35 + rng.random() * .4, -.25 + rng.random() * .35)
        crown_heights = [height + x * slope[0] + y * slope[1] - rng.uniform(0, .13) for x, y in ring]
        # Wedge-like debris has unequal corners and broad, sharp fracture faces, never a rounded cube.
        if variant == 3:
            crown_heights = [.39, .88, .62, .81, .46]
            shifts[0] = (.10, -.07, .65); shifts[-1] = (-.11, .03, .71)

        def point(side, level, inset=0):
            x, y = ring[side % sides]; dx, dy, scale = shifts[level]
            scale -= inset / radius
            px, py = cx + x * scale + dx, cy + y * scale + dy
            z = levels[level] * crown_heights[side % sides]
            if level == len(levels) - 1:
                section = 0 if px < cx - radius * .3 else 1 if px < cx + radius * .3 else 2
                z = height + (px - cx) * slope[0] + (py - cy) * slope[1] - section * .10 - .045
            return (px, py, z)

        def lerp(a, b, u): return tuple(x + (y - x) * u for x, y in zip(a, b))
        def face(points, hot=0, shade=.8):
            ids = [vertex(p, (p[0] * 4 + p[1] * 2, p[2] * 5), hot, shade) for p in points]
            triangulate(ids)

        crack_paths = [[max(.16, min(.84, .48 + math.sin(level * 1.8 + side * 2.7 + rod) * .25))
                        for level in range(len(levels))] for side in range(sides)]
        for band in range(len(levels) - 1):
            for side in range(sides):
                b0, b1 = point(side, band), point(side + 1, band)
                t0, t1 = point(side, band + 1), point(side + 1, band + 1)
                # A chipped bevel with a real dark bed below each offset layer.
                bevel = rng.uniform(.012, .027)
                inner0, inner1 = point(side, band, bevel), point(side + 1, band, bevel)
                upper0 = lerp(b0, t0, .09); upper1 = lerp(b1, t1, .09)
                shade = rng.uniform(.62, .96)
                face([b0, b1, inner1, inner0], 0, .38)
                face([inner0, inner1, upper1, upper0], 0, shade * .76)
                active = side % 3 != 1 and (band < 3 or rng.random() < .22)
                if active:
                    u0, u1 = crack_paths[side][band], crack_paths[side][band + 1]
                    gap = rng.uniform(.022, .072) * (1 if band < 3 else .45)
                    l0, l1 = lerp(upper0, upper1, u0 - gap), lerp(t0, t1, u1 - gap)
                    r0, r1 = lerp(upper0, upper1, u0 + gap), lerp(t0, t1, u1 + gap)
                    mid0, mid1 = lerp(l0, r0, .5), lerp(l1, r1, .5)
                    # Recess the molten core into the rock, with dark fracture walls.
                    def recess(p): return (p[0] + (cx - p[0]) * .14, p[1] + (cy - p[1]) * .14, p[2])
                    m0, m1 = recess(mid0), recess(mid1)
                    face([upper0, l0, l1, t0], 0, shade)
                    face([r0, upper1, t1, r1], 0, shade * rng.uniform(.84, 1.03))
                    face([l0, m0, m1, l1], 0, .25)
                    face([m0, r0, r1, m1], 0, .32)
                    heat_value = rng.uniform(.35, 1) * (.95 - levels[band] * .83)
                    # Narrow incandescent ribbon at the deepest part; uneven width and brightness.
                    face([lerp(m0, l0, .58), lerp(m0, r0, .58), lerp(m1, r1, .58), lerp(m1, l1, .58)], heat_value, .35)
                    if band < 2 and side % 2 == 0:
                        face([inner0, inner1, upper1, upper0], heat_value * .35, .42)
                else:
                    face([upper0, upper1, t1, t0], 0, shade)
        # Chipped uneven summit: three oblique cleaved planes and vertical fracture steps.
        top = [point(k, len(levels) - 1) for k in range(sides)]
        poly2 = [(p[0], p[1]) for p in top]
        cuts = [cx - radius * .30, cx + radius * .30]
        for section in range(3):
            poly = poly2
            if section > 0: poly = clipped(poly, -1, 0, -cuts[section - 1])
            if section < 2: poly = clipped(poly, 1, 0, cuts[section])
            if len(poly) < 3: continue
            crown = lambda x, y: height + (x - cx) * slope[0] + (y - cy) * slope[1] - section * .10
            mx, my = sum(x for x, y in poly) / len(poly), sum(y for x, y in poly) / len(poly)
            outer = [(x, y, crown(x, y) - .045) for x, y in poly]
            inner = [(x + (mx - x) * .18, y + (my - y) * .18, crown(x, y)) for x, y in poly]
            face(inner, 0, .9 - section * .1)
            for k in range(len(poly)):
                j = (k + 1) % len(poly)
                face([outer[k], outer[j], inner[j], inner[k]], 0, .53 + (k % 3) * .1)
        for section, cut in enumerate(cuts):
            cross = []
            for a, b in zip(poly2, poly2[1:] + poly2[:1]):
                if (a[0] < cut) != (b[0] < cut):
                    t = (cut - a[0]) / (b[0] - a[0]); cross.append((cut, a[1] + (b[1] - a[1]) * t))
            if len(cross) == 2:
                a, b = cross
                z = lambda p: height + (p[0] - cx) * slope[0] + (p[1] - cy) * slope[1] - section * .1 - .045
                face([(*a, z(a)), (*b, z(b)), (*b, z(b) - .1), (*a, z(a) - .1)], 0, .35)
        # Seal the sidewall to its oblique chipped crown and the base to a solid fracture plane.
        for k in range(sides):
            j = (k + 1) % sides
            a, b = top[k], top[j]
            def crown_edge(p):
                section = 0 if p[0] < cuts[0] else 1 if p[0] < cuts[1] else 2
                return (p[0], p[1], height + (p[0] - cx) * slope[0] + (p[1] - cy) * slope[1] - section * .1 - .045)
            if any(abs(p[2] - crown_edge(p)[2]) > 1e-5 for p in [a, b]):
                face([a, b, crown_edge(b), crown_edge(a)], 0, .55)
        face([point(k, 0) for k in reversed(range(sides))], 0, .56)
        if rod == 0: first_shard_count = len(faces) * 3

    mesh = bpy.data.meshes.new('earth_relief_fracture')
    mesh.from_pydata(verts, [], faces); mesh.update()
    col = mesh.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
    tex = mesh.uv_layers.new(name='UVMap'); hot = mesh.uv_layers.new(name='HeatUV')
    for p in mesh.polygons:
        for li in p.loop_indices:
            vi = mesh.loops[li].vertex_index
            col.data[li].color = colors[vi]
            tex.data[li].uv = uv[vi]; hot.data[li].uv = (heat[vi], 0)
    obj = bpy.data.objects.new('earth_basalt_%d' % variant, mesh)
    bpy.context.collection.objects.link(obj); obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    mat = bpy.data.materials.new('earth_basalt'); mat.diffuse_color = (.24, .26, .29, 1)
    obj.data.materials.append(mat)
    obj['earthShardIndexCount'] = first_shard_count
    # Smooth microscopic relief while retaining the six broad fractured planes.
    for p in mesh.polygons:
        p.use_smooth = False
    out = os.path.join(ROOT, 'public/assets/models/' + ('magic_earth_chip.glb' if variant == 3 else 'magic_basalt%d.glb' % variant))
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True,
        export_yup=True, export_normals=True, export_texcoords=True, export_extras=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT')
    print('EARTH_C2', variant, 'tris', len(faces), 'bytes', os.path.getsize(out), flush=True)


texture()
for variant in range(4):
    build(variant)
