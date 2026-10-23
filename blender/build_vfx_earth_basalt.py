"""C2 r11: solid Voronoi-fractured basalt, hot INTERNAL faces; no surface crack strokes.
Run through tools/blender-run.mjs. UV1=heat/bounce; UV2/3=chunk pivot/id for rigid collapse.
Preview and release share the same inexpensive topology (no bake required).
"""
import bpy
import math
import os
import random
import shutil
import numpy as np
from mathutils import Vector, Euler
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'progress/tmp/earth-basalt-build')
os.makedirs(OUTDIR, exist_ok=True)


def texture():
    rng = np.random.default_rng(8204)
    n = 512
    yy, xx = np.mgrid[0:n, 0:n] / n * math.tau
    value = np.full((n, n), .58)
    for frequency, amplitude in [(3, .009), (7, .012), (17, .014), (39, .012), (83, .010)]:
        for _ in range(7):
            fx = int(rng.integers(-frequency, frequency + 1)); fy = int(rng.integers(-frequency, frequency + 1))
            value += np.sin(xx * fx + yy * fy + rng.uniform(0, math.tau)) * amplitude
    value += (rng.random((n, n)) - .5) * .19
    value[rng.random((n, n)) > .988] *= .64
    rgba = np.ones((n, n, 4), dtype=np.float32)
    rgba[:, :, :3] = value[:, :, None] * np.array([1., 1., .98])
    image = bpy.data.images.new('earth_basalt_mineral', width=n, height=n, alpha=True)
    image.pixels.foreach_set(rgba.ravel())
    image.filepath_raw = os.path.join(ROOT, 'public/assets/textures/magic_earth_basalt.png')
    image.file_format = 'PNG'; image.save()


def clip(faces, normal, limit):
    """Clip a closed convex polyhedron; the new cap is a genuine internal fracture face."""
    result, cut = [], []
    for poly, internal in faces:
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            da, db = a.dot(normal) - limit, b.dot(normal) - limit
            if da <= 1e-7: out.append(a)
            if (da < 0) != (db < 0):
                p = a.lerp(b, da / (da - db)); out.append(p); cut.append(p)
        # A cut exactly through a vertex can append that point twice; avoid degenerate bevel fans.
        clean=[]
        for p in out:
            if not clean or (p-clean[-1]).length > 1e-6: clean.append(p)
        if len(clean)>1 and (clean[0]-clean[-1]).length < 1e-6: clean.pop()
        if len(clean) >= 3: result.append((clean, internal))
    unique = {tuple(round(v, 6) for v in p): p for p in cut}
    if len(unique) >= 3:
        cap = list(unique.values()); centre = sum(cap, Vector()) / len(cap)
        axis = normal.cross(Vector((0, 0, 1)))
        if axis.length < .001: axis = normal.cross(Vector((0, 1, 0)))
        axis.normalize(); other = normal.normalized().cross(axis)
        cap.sort(key=lambda p: math.atan2((p-centre).dot(other), (p-centre).dot(axis)))
        result.append((cap, True))
    return result


def build(variant):
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
    rng = random.Random(10010 + variant * 193)
    verts, triangles, values, pivots = [], [], [], []
    def warp(p):
        # A common continuous warp bends both sides of a boundary identically, keeping cells closed.
        x, y, z = p
        return Vector((x + .026*math.sin(z*15+y*9), y + .023*math.sin(z*19-x*8),
                       z + .020*math.sin(x*17+y*13) + .013*math.sin(y*26-z*8)))

    def face(poly, internal, pivot, chunk, shade, cracks):
        area=sum((a.cross(b) for a,b in zip(poly,poly[1:]+poly[:1])),Vector()).length
        if area < 1e-8: return  # coplanar clipping sliver, no physical surface
        centre = sum(poly, Vector()) / len(poly)
        # Mid-edge vertices bend long cell borders; bevel and face-centre fans carry a real spill falloff.
        outline = []
        for a, b in zip(poly, poly[1:]+poly[:1]):
            outline += [a, a.lerp(b, .5)]
        lip = [p.lerp(centre, .10) for p in outline]
        seed = chunk*2.399 + variant
        rot = Euler((.045*math.sin(seed*1.7), .055*math.cos(seed), .10*math.sin(seed))).to_matrix()
        offset = Vector((.045*math.cos(seed), .038*math.sin(seed*1.3), .012*math.sin(seed*2)))
        def proximity(p):
            best = 10.
            for a, b in cracks:
                ab = b-a
                t = max(0., min(1., (p-a).dot(ab)/max(1e-8,ab.length_squared)))
                d = p-(a+ab*t)
                best = min(best, Vector((d.x*1.45,d.y*1.45,d.z*3.65)).length)
            return math.exp(-best/.065)
        def add(points, bevel=False):
            start = len(verts)
            for p in points:
                # 8–20cm root openings, unequal per cell; most crown seams pinch almost closed.
                root = max(0., 1-p.z)**1.65
                gap = .003 + (.052 + .024*(.5+.5*math.sin(seed)))*root
                delta = p-pivot
                metric = Vector((delta.x,delta.y,delta.z*2.5))
                if metric.length: metric.normalize()
                q = p-Vector((metric.x*gap,metric.y*gap,metric.z*gap/2.5))
                q = warp(pivot) + rot @ (warp(q)-warp(pivot)) + offset
                verts.append(tuple(q))
                depth = max(0., 1.-math.hypot(p.x,p.y)/.54)
                heat = ((.72+depth*.50) * max(0.,1-p.z)**1.5) if internal else 0.
                # Outer faces receive a baked distance-to-fracture mask, independent of face bevels.
                bounce = proximity(p) * max(.03,1-p.z)**1.25 if not internal else 0.
                values.append((heat*(.12 if bevel else 1),bounce,shade*(.52 if bevel else 1)))
                pivots.append((tuple(warp(pivot)+offset),chunk))
            for k in range(1,len(points)-1): triangles.append((start,start+k,start+k+1))
        # A single centre vertex puts the deepest heat inside each recessed fracture plane.
        for k in range(len(outline)):
            j=(k+1)%len(outline)
            edge0=outline[k].lerp(pivot,.012);edge1=outline[j].lerp(pivot,.012)
            add([edge0,edge1,lip[j],lip[k]],True)
            add([lip[k],lip[j],centre])
    # Convex tapered basalt with unequal crown; subsequent 3D cells split EVERY face.
    sides = 9 if variant != 3 else 7
    ring = []
    for k in range(sides):
        a = k * math.tau / sides + variant * .36
        ring.append((math.cos(a) * rng.uniform(.40, .52), math.sin(a) * rng.uniform(.38, .49)))
    bottom = [Vector((x, y, 0)) for x,y in ring]
    top = [Vector((x * .72 + .045, y * .72 - .025, 1.02 + x*.21-y*.14 + .055*math.sin(x*21+y*17))) for x,y in ring]
    hull = [(list(reversed(bottom)), False), (top, False)]
    hull += [([bottom[k], bottom[(k+1)%sides], top[(k+1)%sides], top[k]], False) for k in range(sides)]
    seeds = []
    for level, n in [(.13, 3), (.40, 3), (.71, 2), (.94, 2)]:
        for k in range(n):
            a = k * math.tau / n + rng.uniform(-.5, .5) + level*4
            seeds.append(Vector((math.cos(a)*rng.uniform(.13,.29), math.sin(a)*rng.uniform(.13,.27), level+rng.uniform(-.07,.07))))
    if variant == 3:
        seeds = [Vector((-.18, -.08, .30)), Vector((.19, .12, .68))]
    first_count = 0
    for j, seed in enumerate(seeds):
        faces = hull
        for k, other in enumerate(seeds):
            if j == k: continue
            # Use metric metres (columns approx 1.7m wide / 3.7m high), avoiding horizontal strata.
            metric = Vector((1, 1, 2.4))
            normal = Vector(((other.x-seed.x)*metric.x, (other.y-seed.y)*metric.y, (other.z-seed.z)*metric.z))
            limit = normal.dot((seed+other)*.5)
            faces = clip(faces, normal, limit)
        points = [p for poly,_ in faces for p in poly]
        if not points: continue
        pivot = sum(points, Vector()) / len(points)
        cracks = [(a,b) for poly,internal in faces if internal for a,b in zip(poly,poly[1:]+poly[:1])]
        shade=rng.uniform(.64,.96)
        for poly, internal in faces:
            face(poly, internal, pivot, j+1, shade, cracks)
        if j == 0: first_count = len(triangles)*3
    # Two shorter interlocking toes break the cylindrical outline into a stepped basalt cluster.
    # They are fractured solids too, rather than overlapping empty face cards.
    if variant != 3:
        for toe, (cx, cy, scale, height) in enumerate([(-.42, .10, .52, .48), (.37, -.18, .46, .63)]):
            toe_ring = [(x*scale+cx, y*scale+cy) for x,y in ring[::2]]
            n = len(toe_ring)
            lo = [Vector((x,y,0)) for x,y in toe_ring]
            hi = [Vector((cx+(x-cx)*.67,cy+(y-cy)*.67,height+(x-cx)*.37-(y-cy)*.22)) for x,y in toe_ring]
            shell = [(list(reversed(lo)),False),(hi,False)]
            shell += [([lo[k],lo[(k+1)%n],hi[(k+1)%n],hi[k]],False) for k in range(n)]
            axis = Vector((.65, -.4 if toe else .5, 1.1))
            limit = axis.dot(Vector((cx,cy,height*.48)))
            for half in range(2):
                fragments = clip(shell, axis if half==0 else -axis, limit if half==0 else -limit)
                points = [v for poly,_ in fragments for v in poly]
                pivot = sum(points,Vector())/len(points)
                cracks=[(a,b) for poly,internal in fragments if internal for a,b in zip(poly,poly[1:]+poly[:1])]
                for poly,internal in fragments:
                    face(poly,internal,pivot,11+toe*2+half,rng.uniform(.62,.90),cracks)
    mesh = bpy.data.meshes.new('earth_voronoi_chunks'); mesh.from_pydata(verts, [], triangles); mesh.update()
    col = mesh.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
    layers = [mesh.uv_layers.new(name=n) for n in ['UVMap','HeatUV','ChunkXY','ChunkZI']]
    for p in mesh.polygons:
        for li in p.loop_indices:
            vi = mesh.loops[li].vertex_index; q = verts[vi]; hot, bounce, shade = values[vi]; pivot, chunk = pivots[vi]
            col.data[li].color = (shade, shade, shade*.99, 1)
            for layer, value in zip(layers, [(q[0]*3+q[1],q[2]*4),(hot,bounce),(pivot[0],pivot[1]),(pivot[2],chunk)]):
                layer.data[li].uv = value
    obj = bpy.data.objects.new('earth_basalt_%d' % variant, mesh); bpy.context.collection.objects.link(obj)
    obj.select_set(True); bpy.context.view_layer.objects.active = obj
    mat = bpy.data.materials.new('earth_basalt'); mat.diffuse_color = (.20,.21,.23,1); mesh.materials.append(mat)
    obj['earthShardIndexCount'] = first_count; obj['earthChunkCount'] = len(seeds)+(4 if variant != 3 else 0)
    out = os.path.join(OUTDIR, 'magic_earth_chip.glb' if variant==3 else 'magic_basalt%d.glb'%variant)
    assert len(triangles) <= 5200, len(triangles)
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_normals=True,
        export_texcoords=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT')
    assert len(triangles) <= 5200, len(triangles)
    print('EARTH_C2_R11',variant,'chunks',len(seeds),'tris',len(triangles),'bytes',os.path.getsize(out),flush=True)

texture()
for variant in range(4): build(variant)
# Publish only a complete successful family. Blender may return exit 0 even after a Python assertion.
for name in ['magic_basalt0.glb','magic_basalt1.glb','magic_basalt2.glb','magic_earth_chip.glb']:
    shutil.copyfile(os.path.join(OUTDIR,name),os.path.join(ROOT,'public/assets/models',name))
print('EARTH_C2_R11_FAMILY_COMPLETE',flush=True)
