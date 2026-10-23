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
    for frequency, amplitude in [(3, .025), (7, .025), (17, .022), (39, .016), (83, .009)]:
        for axis in range(3):
            fx = int(rng.integers(1, frequency + 1)); fy = frequency - fx + 1
            value += np.sin(xx * fx + yy * fy + rng.uniform(0, math.tau)) * amplitude
    value += (rng.random((n, n)) - .5) * .075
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

    # Broad interlocking splinters; split, oblique crowns and chipped shoulders.
    rods = [(-.16, .01, .34, 1), (.30, -.10, .27, .70 + variant * .035),
            (-.41, -.12, .22, .48 + variant * .045)]
    if variant == 3:
        rods = [(0, 0, .46, .85)]
    first_shard_count = 0
    for rod, (cx, cy, radius, height) in enumerate(rods):
        sides = 6
        phase = .17 + variant * .31
        ring = [(math.cos(phase + k * math.tau / sides) * radius * rng.uniform(.91, 1.12),
                 math.sin(phase + k * math.tau / sides) * radius * rng.uniform(.91, 1.12)) for k in range(sides)]
        slope = (rng.uniform(-.40, -.18), rng.uniform(-.22, .28))
        # Off-centre cleavage: two sloped plateaux, separated by a real dark step.
        cut = radius * (.08 + .06 * variant)
        def crown(x, y, high):
            return height + slope[0] * (x - cx) + slope[1] * (y - cy) - (0 if high else .075)

        for side in range(sides):
            ax, ay = ring[side]; bx, by = ring[(side + 1) % sides]
            nx, ny = ay - by, bx - ax
            norm = math.hypot(nx, ny); nx /= norm; ny /= norm
            nx, ny = -nx, -ny
            def point(u, v, inset=0):
                x, y = ax * (1 - u) + bx * u, ay * (1 - u) + by * u
                # Horizontal fracture ledges, not evenly spaced corrugated boards.
                fault = .010 * math.sin(v * 19 + rod * 3) + .006 * math.sin(v * 37 + side)
                z = v * (crown(cx + x, cy + y, x < cut) - .022 * (.3 + .7 * abs(math.sin(x * 37 + y * 29))))
                relief = .008 * math.sin(u * 31 + side * 7) * math.sin(v * 53 + rod)
                return (cx + x - nx * (inset - fault + relief), cy + y - ny * (inset - fault + relief), z)

            # Anisotropic Voronoi fractures: staggered strata with diagonal Y branches.
            # Each cell is a broad stone platelet with its own recessed bed and chipped bevel.
            seeds = [(rng.uniform(.10, .46) if k % 2 == 0 else rng.uniform(.56, .90),
                      (k // 2 + rng.uniform(.20, .85)) / (2 if variant == 3 else 5))
                     for k in range(4 if variant == 3 else 10)]
            aspect = .58 if variant == 3 else .34
            for cell, seed in enumerate(seeds):
                poly = [(0, 0), (1, 0), (1, 1), (0, 1)]
                for other in seeds:
                    if other == seed: continue
                    dx, dy = other[0] - seed[0], (other[1] - seed[1]) / aspect ** 2
                    limit = (other[0] ** 2 - seed[0] ** 2 + (other[1] ** 2 - seed[1] ** 2) / aspect ** 2) * .5
                    poly = clipped(poly, dx, dy, limit)
                    if not poly: break
                if len(poly) < 3: continue
                centre = (sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly))
                gap = rng.uniform(.012, .034) * (1.4 if variant == 3 else 1)
                lip = rng.uniform(.035, .065)
                tint = rng.uniform(.61, .90)
                depth = rng.uniform(-.036, .004)
                rings = []
                for shrink, inset, hot, shade in [(0, .025, 1, .32), (gap, .022, .55, .42),
                                                   (gap + lip, depth, 0, tint)]:
                    ids = []
                    for u, v in poly:
                        pu = u + (centre[0] - u) * shrink
                        pv = v + (centre[1] - v) * shrink
                        # Hot roots cool toward the crown; some branches nearly close at the summit.
                        warmth = ((1 - v) ** 2 * .90 + .004)
                        warmth *= max(.025, min(1, (math.sin(u * 11 + v * 13 + side * 4) + .45) * 1.25))
                        ids.append(vertex(point(pu, pv, inset), (pu * .75 + side * .17, pv * height * 5.0),
                                          hot * warmth, shade))
                    rings.append(ids)
                for outer, inner in zip(rings, rings[1:]):
                    for k in range(len(poly)):
                        j = (k + 1) % len(poly)
                        faces.extend([(outer[k], outer[j], inner[j]), (outer[k], inner[j], inner[k])])
                triangulate(rings[-1])

        # Polygon-clipped planar broken summits: no triangle fan, no centre indentation.
        for high in (True, False):
            poly = clipped(ring, 1 if high else -1, 0, cut if high else -cut)
            if len(poly) < 3: continue
            cap, lip = [], []
            mx, my = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
            for x, y in poly:
                cap.append(vertex((cx + x, cy + y, crown(cx + x, cy + y, high) - .022 * (.3 + .7 * abs(math.sin(x * 37 + y * 29)))),
                                  (x * 2, y * 2), 0, .65))
                ix, iy = x + (mx - x) * .12, y + (my - y) * .12
                lip.append(vertex((cx + ix, cy + iy, crown(cx + ix, cy + iy, high) + .008),
                                  (ix * 2, iy * 2), 0, .96 if high else .80))
            for k in range(len(cap)):
                j = (k + 1) % len(cap)
                faces.extend([(cap[k], cap[j], lip[j]), (cap[k], lip[j], lip[k])])
            triangulate(lip)
        # Vertical dark fracture between the two crown levels.
        cross = []
        for a, b in zip(ring, ring[1:] + ring[:1]):
            if (a[0] < cut) != (b[0] < cut):
                t = (cut - a[0]) / (b[0] - a[0])
                cross.append((cut, a[1] + (b[1] - a[1]) * t))
        if len(cross) == 2:
            ids = [vertex((cx + x, cy + y, crown(cx + x, cy + y, high)), (x, y), 0, .42)
                   for x, y, high in [(*cross[0], True), (*cross[1], True), (*cross[1], False), (*cross[0], False)]]
            faces.extend([(ids[0], ids[1], ids[2]), (ids[0], ids[2], ids[3])])
        # Ballistic chunks reveal their undersides: close them as solid rock, never hollow splinters.
        if variant == 3:
            bottom = [vertex((cx + x, cy + y, 0), (x, y), 0, .64) for x, y in reversed(ring)]
            triangulate(bottom)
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
