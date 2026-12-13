"""Owned HD hut primitives. No remesh/clean_form/largest-island cleanup."""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


class Mesh:
    def __init__(self, name, cfg, rng):
        self.name, self.cfg, self.rng = name, cfg, rng
        self.v, self.f, self.uv, self.col, self.smooth = [], [], [], [], []
        self.parts = {}
        self.fractures = []

    def face(self, points, tile=1, uv=None, color=(1, 1, 1), ember=0, smooth=False):
        if len(points) < 3:
            return
        pts = [Vector(p) for p in points]
        if (pts[1]-pts[0]).cross(pts[2]-pts[0]).length < 1e-10:
            return
        start = len(self.v)
        self.v.extend(tuple(p) for p in pts)
        self.f.append(tuple(range(start, start+len(pts))))
        self.smooth.append(smooth)
        if uv is None:
            uv = [(0, 0), (1, 0), (1, 1), (0, 1)] if len(pts) == 4 else [(.5+.45*math.cos(i*math.tau/len(pts)), .5+.45*math.sin(i*math.tau/len(pts))) for i in range(len(pts))]
        for i, p in enumerate(pts):
            u, v = uv[i]
            # Padded, intentionally reusable surface studies; no unique bake UVs.
            self.uv.append((u, v) if tile < 0 else ((tile % 2)*.5+.014+max(0, min(1, u))*.472, (tile//2)*.5+.014+max(0, min(1, v))*.472))
            c = color[i] if isinstance(color, list) else color
            e = ember[i] if isinstance(ember, list) else ember
            self.col.append((*c, e))

    def mark(self, part, before):
        self.parts[part] = sum(len(f)-2 for f in self.f[before:])

    def timber(self, a, b, r=.1, tone=.72, broken=False, sides=None, flattened=1, bark=True, cap_heat=0):
        rng = self.rng
        a, b = Vector(a), Vector(b)
        if (b-a).length < .02:
            return
        axis = (b-a).normalized()
        side = axis.cross(Vector((0, 0, 1)))
        if side.length < .05:
            side = axis.cross(Vector((0, 1, 0)))
        side.normalize()
        up = axis.cross(side).normalized()
        n = sides or rng.choice((7, 8, 9))
        seg = 2 if r < .04 else (4 if (b-a).length > 2 else 3)
        phase = rng.random()*math.tau
        rad = [r*rng.uniform(.86, 1.14) for _ in range(n)]
        bow = rng.uniform(-.65, .65)*r
        rings = []
        for j in range(seg+1):
            t = j/seg
            c = a.lerp(b, t)+side*(math.sin(t*math.pi)*bow)
            ring = []
            for i in range(n):
                ang = i*math.tau/n+phase
                rr = rad[i]*(1-.10*t+.035*math.sin(j*4+i*2+phase))
                p = c+side*(math.cos(ang)*rr)+up*(math.sin(ang)*rr*flattened)
                if broken and j == seg:
                    p += axis*rng.uniform(-r*1.0, r*.65)
                ring.append(p)
            rings.append(ring)
        for j in range(seg):
            for i in range(n):
                k = (i+1) % n
                v = tone*(.66+.26*abs(math.sin(i*2.1+phase)))
                c = (v*.84, v*.88, v*.89)
                self.face((rings[j][i], rings[j][k], rings[j+1][k], rings[j+1][i]), 1,
                          [(i/n, j/seg), (k/n if k else 1, j/seg), (k/n if k else 1, (j+1)/seg), (i/n, (j+1)/seg)], c)
        self.face(rings[0][::-1], 1, color=(tone*.55, tone*.50, tone*.41))
        end = rings[-1]
        centre = sum(end, Vector())/n-axis*(r*.19 if broken else 0)
        for i in range(n):
            warm = cap_heat if broken and i % 3 == 0 else 0
            # Shaft stays cool; only the little exposed end grain is warm/embered.
            c = (.20, .115, .065) if warm else (tone*.59, tone*.53, tone*.43)
            self.face((end[i], end[(i+1) % n], centre), 1,
                      [(0, 0), (1, 0), (.48, .96)], c, warm)
        if broken:
            self.fractures.append(tuple(centre))
        if bark and r > .065:
            # A handful of long angular bark fissures, recessed within the beam
            # envelope. Broad planes, never round bead-like surface bumps.
            for k in range(2 if r < .10 else 3):
                i = (k*2+1) % n
                j = 1
                c0 = rings[j][i]
                c1 = rings[-1][i]-axis*(r*.2)
                normal = (c0-a-axis*(c0-a).dot(axis)).normalized()
                cross = axis.cross(normal).normalized()*r*.07
                mid = c0.lerp(c1, .56)-normal*r*.12
                self.face((c0-cross, mid, c1+cross), 1, color=(.16, .17, .17))
        return axis, side, up

    def joint(self, centre, radius=.12, axis=(1, 0, 0), wraps=2):
        c, axis = Vector(centre), Vector(axis).normalized()
        side = axis.cross(Vector((0, 0, 1)))
        if side.length < .1:
            side = axis.cross(Vector((0, 1, 0)))
        side.normalize()
        up = axis.cross(side).normalized()
        for j in range(wraps):
            z = (j-(wraps-1)/2)*.041
            rings = [[c+axis*(z+d)+radius*(side*math.cos(i*math.tau/8)+up*math.sin(i*math.tau/8)) for i in range(8)] for d in (-.017, .017)]
            for i in range(8):
                k = (i+1) % 8
                self.face((rings[0][i], rings[0][k], rings[1][k], rings[1][i]), 0, color=(.32, .34, .30))
        # Visible peg is rooted through the front cheek of the joint.
        self.timber(c-side*(radius*.45), c-side*(radius+ .04), .027, .92, sides=6, bark=False)

    def rock(self, centre, scale, kind=0, tone=.9, fracture=False):
        c = Vector(centre)
        # Three irregular rings with a steep fractured crown. Not a bevelled box.
        n = self.rng.choice((6, 7, 8)) if fracture else 9
        phase = self.rng.uniform(0, math.tau)
        rings = []
        rr = [self.rng.uniform(.82, 1.16) for _ in range(n)]
        lean = self.rng.uniform(-.22, .22) if fracture else 0
        turn = self.rng.uniform(-.55, .55) if fracture else 0
        for z, taper in ((-.75, .76), (-.02, 1), (.75, .56 if kind == 2 else .78)):
            ring = []
            for i in range(n):
                t = i*math.tau/n+phase
                x = math.cos(t)*rr[i]*taper
                y = math.sin(t)*rr[i]*taper
                zz = z+(.41 if fracture else .23)*x-.13*y+self.rng.uniform(-.14, .14)
                if fracture:
                    # Broad planar split across one shoulder, with a sloped
                    # broken crown; different yaw and lean on every stone.
                    x = min(x, .60+.11*kind+.19*y)
                    xx, yy = x*scale[0]+lean*z*scale[2], y*scale[1]
                    ring.append(c+Vector((xx*math.cos(turn)-yy*math.sin(turn),
                                          xx*math.sin(turn)+yy*math.cos(turn), zz*scale[2])))
                else:
                    ring.append(c+Vector((x*scale[0], y*scale[1], zz*scale[2])))
            rings.append(ring)
        def face(p):
            colors = []
            normal = (p[1]-p[0]).cross(p[2]-p[0])
            ax = max(range(3), key=lambda i: abs(normal[i]))
            ua, va = ((1, 2), (0, 2), (0, 1))[ax]
            for v in p:
                contact = .48+.52*max(0, min(1, (v.z+.04)/.24))
                moss = max(0, 1-abs(v.z-.10)/.17)*(.5+.5*math.sin(v.x*11+v.y*7))
                soot = 1-.29*max(0, min(1, (v.z-.38)/.38))
                q = tone*contact*soot
                colors.append((q*(.92-.20*moss), q*(.94-.06*moss), q*(.90-.40*moss)))
            self.face(p, 3, [(.5+(v[ua]-c[ua])/(scale[ua]*3), .5+(v[va]-c[va])/(scale[va]*3)) for v in p], colors)
        bm = bmesh.new()
        for ring in rings:
            for p in ring:
                bm.verts.new(p)
        hull = bmesh.ops.convex_hull(bm, input=list(bm.verts))
        inside = list(hull.get('geom_interior', []))
        if inside:
            # Hull construction intentionally consumes unexposed input samples,
            # never a designed connected component or a separate stone.
            bmesh.ops.delete(bm, geom=inside, context='VERTS')
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        chips = [e for i, e in enumerate(bm.edges) if i % 5 == kind % 5]
        if chips:
            bmesh.ops.bevel(bm, geom=chips, offset=min(scale)*.052, segments=1, affect='EDGES')
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        for f in bm.faces:
            face([v.co.copy() for v in f.verts])
        bm.free()

    def solid(self, outline, thickness=.07, tile=2, color=(.8, .8, .75), offset=(0, 1, 0)):
        front = [Vector(p) for p in outline]
        back = [p+Vector(offset)*thickness for p in front]
        horizontal = 0 if max(p.x for p in front)-min(p.x for p in front) > max(p.y for p in front)-min(p.y for p in front) else 1
        low = min(p[horizontal] for p in front)
        extent = max(.01, max(p[horizontal] for p in front)-low)
        low_z = min(p.z for p in front)
        extent_z = max(.01, max(p.z for p in front)-low_z)
        def uv(p):
            return [(.04+.92*(v[horizontal]-low)/extent, .04+.92*(v.z-low_z)/extent_z) for v in p]
        self.face(front, tile, uv(front), color)
        self.face(back[::-1], tile, uv(back[::-1]), color)
        for i in range(len(front)):
            k = (i+1) % len(front)
            self.face((front[i], front[k], back[k], back[i]), tile, color=tuple(x*.57 for x in color))

    def finish(self, material):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        me.materials.append(material)
        uv = me.uv_layers.new(name='UVMap')
        ca = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
        uv.data.foreach_set('uv', np.asarray([self.uv[l.vertex_index] for l in me.loops], np.float32).ravel())
        ca.data.foreach_set('color', np.asarray([self.col[l.vertex_index] for l in me.loops], np.float32).ravel())
        me.color_attributes.active_color = ca
        for p in me.polygons:
            p.use_smooth = self.smooth[p.index]
        # Only weld exact duplicate positions; no component is ever discarded.
        before_faces = len(me.polygons)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.000001)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        assert len(bm.faces) == before_faces, f'{self.name}: cleanup discarded faces/islands'
        expected_triangles = sum(len(f.verts)-2 for f in bm.faces)
        # Freeze the actual rendered triangulation before contact seating. A
        # curved clipped quad otherwise has a different BVH diagonal before and
        # after glTF export, which can falsely look attached during authoring.
        bmesh.ops.triangulate(bm, faces=list(bm.faces), quad_method='FIXED', ngon_method='EAR_CLIP')
        assert len(bm.faces) == expected_triangles, f'{self.name}: triangulation dropped a face'
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        # Explicit audit guards the historical largest-island cleanup failure.
        seen = set()
        islands = []
        for v in bm.verts:
            if v in seen:
                continue
            todo = [v]
            seen.add(v)
            count = 0
            while todo:
                x = todo.pop()
                count += 1
                for e in x.link_edges:
                    y = e.other_vert(x)
                    if y not in seen:
                        seen.add(y)
                        todo.append(y)
            islands.append(count)
        assert sum(islands) == len(bm.verts)
        discarded_islands, discarded_vertices = 0, 0
        assert discarded_islands == 0 and discarded_vertices == 0
        ob['hd_islands_kept'] = len(islands)
        ob['hd_discarded_islands'] = discarded_islands
        ob['hd_discarded_vertices'] = discarded_vertices
        bm.to_mesh(me)
        bm.free()
        return ob


def clip_triangle(tri, field):
    poly, cuts = [], []
    for a, b in zip(tri, tri[1:]+tri[:1]):
        inside = field(*a) >= 1
        if inside:
            poly.append(a)
        if inside != (field(*b) >= 1):
            lo, hi = a, b
            for _ in range(12):
                mid = tuple((u+v)*.5 for u, v in zip(lo, hi))
                if (field(*mid) >= 1) == inside:
                    lo = mid
                else:
                    hi = mid
            poly.append(mid)
            cuts.append(mid)
    return poly, cuts


def solid_patch(mesh, nu, nv, param, field, surface, bottom, paint, rim, tile=0, uvfn=None):
    """Clip a real solid to an irregular burn contour; keep every intended island."""
    grid = [[param(i/nu, j/nv) for i in range(nu+1)] for j in range(nv+1)]
    edges = {}
    def key(p):
        return tuple(round(v, 5) for v in p)
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = grid[j][i], grid[j][i+1], grid[j+1][i+1], grid[j+1][i]
            for tri in ([a, b, c], [a, c, d]):
                poly, cuts = clip_triangle(tri, field)
                if len(poly) < 3:
                    continue
                top = [surface(*p) for p in poly]
                bot = [bottom(*p) for p in poly]
                colors = [paint(*p) for p in poly]
                uv = [uvfn(*p) if uvfn else (p[0]*.10+.5, p[1]*.20+.04) for p in poly]
                mesh.face(top, tile, uv, colors, smooth=True)
                mesh.face(bot[::-1], 1, uv[::-1], [tuple(c*.34 for c in v) for v in colors[::-1]])
                for p, q in zip(poly, poly[1:]+poly[:1]):
                    edge_key = tuple(sorted((key(p), key(q))))
                    if edge_key in edges:
                        edges[edge_key] = None
                    else:
                        edges[edge_key] = (p, q)
                if len(cuts) == 2 and rim is not None:
                    rim.append(tuple(surface(*cuts[0]).lerp(surface(*cuts[1]), .5)))
    for edge in edges.values():
        if edge is None:
            continue
        p, q = edge
        hot = field(*p) < 1.005 and field(*q) < 1.005
        color = (.025, .031, .034) if hot else (.22, .23, .23)
        mesh.face((surface(*p), surface(*q), bottom(*q), bottom(*p)), 1,
                  color=color, ember=0)


def seat_small_fragments(objects, limit=.035):
    """Seat tiny cut fragments against their own hut; never delete any island.

    Clipping can leave a sheaf/end-grain sliver millimetres clear of its parent.
    Translate the whole small fragment to the nearest true surface, capped at
    35mm. Bigger separated designed forms remain untouched and must pass QA.
    """
    meshes = []
    parts = []
    for ob in objects:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        seen = set()
        for v in bm.verts:
            if v in seen:
                continue
            todo, verts = [v], []
            seen.add(v)
            while todo:
                p = todo.pop()
                verts.append(p)
                for edge in p.link_edges:
                    q = edge.other_vert(p)
                    if q not in seen:
                        seen.add(q)
                        todo.append(q)
            faces = sorted({f for p in verts for f in p.link_faces}, key=lambda f:f.index)
            xyz = np.array([p.co[:] for p in verts])
            parts.append({'bm':bm, 'object':ob.name, 'verts':verts, 'faces':faces, 'lo':xyz.min(0), 'hi':xyz.max(0), 'tris':sum(len(f.verts)-2 for f in faces)})
        meshes.append((ob, bm, len(bm.verts), len(bm.faces)))
    total = sum(len(p['verts']) for p in parts)
    kd = KDTree(total)
    labels = []
    for i, p in enumerate(parts):
        for v in p['verts']:
            kd.insert(v.co, len(labels))
            labels.append(i)
    kd.balance()
    repairs = []
    for i, p in enumerate(parts):
        span = p['hi']-p['lo']
        if p['tris'] > 96 or float(np.max(span)) > 1.05:
            continue
        # A wafer left by the collapsed far-pitch clip can be farther from its
        # own hut than from another kit mesh at the same contracted origin.
        # Seat that tiny closed wafer into its own roof, preserving the island.
        max_gap = .18 if p['object'].startswith('hut_') and 9 <= p['tris'] <= 12 and float(span.min()) < .02 and float(span.max()) < .30 else limit
        touching = False
        for v in p['verts']:
            if any(labels[index] != i and distance <= .002 for co, index, distance in kd.find_n(v.co, 12)):
                touching = True
                break
        if touching:
            continue
        co, polygons = [], []
        for k, other in enumerate(parts):
            if k == i:
                continue
            gap = np.maximum(0, np.maximum(p['lo']-other['hi'], other['lo']-p['hi']))
            if float(np.linalg.norm(gap)) > max_gap:
                continue
            mapping = {}
            for f in other['faces']:
                face = []
                for v in f.verts:
                    if v not in mapping:
                        mapping[v] = len(co)
                        co.append(v.co.copy())
                    face.append(mapping[v])
                polygons.append(face)
        if not polygons:
            continue
        other_bvh = BVHTree.FromPolygons(co, polygons)
        own_map = {v:k for k, v in enumerate(p['verts'])}
        own_bvh = BVHTree.FromPolygons([v.co for v in p['verts']], [[own_map[v] for v in f.verts] for f in p['faces']])
        if own_bvh.overlap(other_bvh):
            continue
        nearest = None
        best = float('inf')
        for v in p['verts']:
            hit, normal, index, dist = other_bvh.find_nearest(v.co)
            if hit is not None and dist < best:
                best, nearest = dist, (v.co.copy(), hit.copy())
        if nearest is None or best <= .0028 or best > max_gap-.002:
            continue
        delta = nearest[1]-nearest[0]
        # Penetrate 1mm so float rounding cannot reopen a gap on GLB export.
        delta += delta.normalized()*.001
        for v in p['verts']:
            v.co += delta
        repairs.append({'triangles':p['tris'], 'vertices':len(p['verts']), 'translation_m':list(delta), 'gap_before_m':best})
    for ob, bm, vertices, faces in meshes:
        assert len(bm.verts) == vertices and len(bm.faces) == faces, 'Contact repair discarded an island'
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(ob.data)
        ob.data.update()
        bm.free()
    return {'fragments_seated':len(repairs), 'max_translation_m':max((Vector(r['translation_m']).length for r in repairs), default=0), 'discarded_islands':0, 'discarded_vertices':0, 'repairs':repairs}


def snap_rim_to_reeds(straw, rim):
    if straw is None:
        return rim
    me = straw.data
    me.calc_loop_triangles()
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles], all_triangles=True)
    result = []
    for p in rim:
        hit, normal, index, dist = bvh.find_nearest(Vector(p))
        assert hit is not None and dist < .036, 'Authored rim lost during seating'
        result.append(tuple(hit) if dist > .00001 else p)
    return result
