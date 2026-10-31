"""Pass 2 hut silhouettes, physical reed courses and hand-laid footings.

Owned by A. Donor scripts/images are read only. No island filtering occurs here.
"""
import math
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from stage1_hd_mesh import solid_patch, clip_triangle


def foundation(B, s, cfg):
    seed, w, d, *_ = s
    hx, hz = w/2, d/2
    rng = B.rng
    # Dark recessed earth gives every buried stone physical contact. Its top is
    # below the footing crowns, so it cannot read as a continuous masonry row.
    for side in (-1, 1):
        B.solid([(-hx-.10, side*(hz-.10), -.18), (hx+.10, side*(hz-.10), -.18),
                 (hx+.10, side*(hz-.10), .025), (-hx-.10, side*(hz-.10), .025)],
                .30, 2, (.18, .19, .16), (0, -side, 0))
        x = -hx+.14
        i = 0
        while x < hx-.08:
            kind = (i+seed) % 4
            # Four visibly different silhouettes: upright broken bearing rock,
            # long flat slab, small sunk wedge, broad low shoulder stone.
            shapes = ((.31, .30, .42), (.55, .28, .16), (.19, .24, .23), (.43, .34, .29))
            scale = np.array(shapes[kind])*rng.uniform(.76, 1.24)
            if not (side < 0 and abs(x) < .68):
                z = (.06, -.005, -.04, .045)[kind]+rng.uniform(-.035, .045)
                B.rock((x, side*(hz+rng.uniform(-.07, .16)), z), scale,
                       kind, rng.uniform(.73, .96), fracture=True)
                if (i+seed) % 4 == 0:
                    # A fallen fragment leans into its neighbour rather than
                    # hovering at a separate scatter point.
                    B.rock((x+scale[0]*.72, side*(hz+.26), -.035),
                           (.28, .27, .12), 1, .80, fracture=True)
                if (i+seed) % 5 == 2:
                    B.rock((x-.06, side*(hz-.04), .15), (.18, .22, .22),
                           2, .85, fracture=True)
            x += scale[0]*2+rng.uniform(.13, .40)
            i += 1
    for side in (-1, 1):
        y = -hz+.28+rng.uniform(-.1, .1)
        while y < hz-.1:
            kind = rng.randrange(4)
            B.rock((side*hx, y, rng.uniform(-.04, .08)),
                   (rng.uniform(.24, .36), rng.uniform(.26, .48),
                    .16 if kind == 1 else rng.uniform(.23, .37)),
                   kind, rng.uniform(.75, .94), fracture=True)
            y += rng.uniform(.68, 1.02)
    for index, x in enumerate((-hx, -w/6, w/6, hx)):
        for side in (-1, 1):
            B.rock((x, side*hz, .075+rng.uniform(-.035, .035)),
                   (.33+rng.uniform(-.04, .06), .31, .27+rng.uniform(-.05, .08)),
                   (index+seed+(side > 0)) % 4, .88, fracture=True)


def warp_point(point, s, cfg):
    """Round the roof shoulders and flare the eave without a vertical skirt."""
    seed, w, d, rise, *_ = s
    p = Vector(point)
    slope = math.hypot(rise+.28, d/2+.55)
    t = max(0, (cfg['wall_height']+rise-p.z)/(rise+.28))
    # Ridge ends are inset; eave retains the full donor width and kicks out.
    p.x *= 1-cfg['roof_shoulder_inset']/(w/2+.48)*max(0, 1-min(t, 1))**1.65
    p.z += (.032*math.sin(p.x*3.2+seed)+.019*math.sin(p.x*8.3-seed))*max(0, 1-t/.18)
    edge = max(0, (abs(p.x)-(w/2-.30))/.72)
    p.z -= .11*edge*edge*max(0, 1-t*.55)
    eave = max(0, min(1.5, (t-.55)/.65))
    p.y += (1 if p.y > 0 else -1)*cfg['eave_kick_m']*eave*eave
    p.z -= cfg['eave_droop_m']*eave*eave
    return p


def roof(B, C, s, cfg, rim, roof_functions):
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    if gutted:
        return
    hx = w/2
    rng = B.rng
    courses = cfg['roof_courses']
    for side in (-1, 1):
        slope, D, N, point, hole, paint = roof_functions(s, side)
        shape = lambda u, v: warp_point(point(u, max(0, v)), s, cfg)
        # The backing lies behind the visible raised courses and is consumed
        # farther at the holes. Battens and rafters remain visible in depth.
        solid_patch(B, 26, 18, lambda u, t: (-hx-.38+u*(w+.76), t*(slope-.01)),
                    lambda u, v: hole(u, v)-.13,
                    lambda u, v: shape(u, v)-N*.12,
                    lambda u, v: shape(u, v)-N*.23,
                    lambda u, v: tuple(c*.44 for c in paint(u, v)), None, 0)
        for row in range(courses):
            x = -hx-.45
            while x < hx+.42:
                width = min(rng.uniform(.39, .81), hx+.51-x)
                if width < .08:
                    break
                phase = rng.random()*math.tau
                start = row*slope/courses-.075+.105*math.sin(x*1.9+row*2.2+seed)+rng.uniform(-.05, .05)
                length = slope/courses+rng.uniform(.36, .59)
                course_lift = cfg['course_lift_m']+(courses-1-row)*.019
                def params(u, t):
                    return (x+width*u+.04*math.sin(t*3+phase)*t,
                            start+t*length+.095*math.sin(u*4+phase)*t)
                def surface(u, v):
                    t = max(0, min(1.4, (v-start)/length))
                    across = max(0, min(1, (u-x)/width))
                    belly = .035*math.sin(across*math.pi)
                    p = shape(u, v)+N*(course_lift+belly+cfg['course_toe_lift_m']*t*t)
                    p.z -= .075*t*t*t
                    return p
                def field(u, v):
                    return hole(u, v)+.035*math.sin(u*47+phase)+.035*math.sin(u*23-v*13+phase)
                def reed_paint(u, v):
                    t=max(0, min(1, (v-start)/length))
                    # Baked contact at the tucked root beneath the preceding
                    # course. The donor's fibre highlights stay unchanged.
                    root=min(1, t/.16)
                    ao=1 if row==0 else cfg['course_root_ao']+(1-cfg['course_root_ao'])*root
                    return tuple(c*ao for c in paint(u,v))
                # Thick sheaves stop inside the alpha fringe. Top/bottom and
                # broken cross sections create true course shadows, not painted
                # dark bands that depress the entire roof value.
                def mass_params(u, t):
                    return params(u, t*.63)
                def mass_top(u, v):
                    t = max(0, (v-start)/length)
                    root = min(1, t/.20)
                    return surface(u, v)-N*(.04+.11*(1-root))
                def mass_bottom(u, v):
                    return shape(u, v)-N*.205
                uvfn = lambda u, v: (.04+.92*max(0, min(1, (u-x)/width)),
                                      .04+.92*max(0, min(1, (v-start)/length)))
                solid_patch(B, 4, 4, mass_params, lambda u, v: field(u, v)-.035,
                            mass_top, mass_bottom, reed_paint, None, 0, uvfn)
                near = side < 0 and min(hole(*params(u, t)) for u in (0, .5, 1) for t in (0, .5, 1)) < 1.65
                nu, nv = (8, 8) if near else (4, 5)
                grid = [[params(i/nu, j/nv) for i in range(nu+1)] for j in range(nv+1)]
                for j in range(nv):
                    for i in range(nu):
                        for tri in ([grid[j][i], grid[j][i+1], grid[j+1][i+1]],
                                    [grid[j][i], grid[j+1][i+1], grid[j+1][i]]):
                            poly, cuts = clip_triangle(tri, field)
                            if len(poly) < 3:
                                continue
                            uv = [(max(0, min(1, (u-x)/width)),
                                   1-max(0, min(1, (v-start)/length))) for u, v in poly]
                            C.face([surface(*p) for p in poly], -1, uv,
                                   [reed_paint(*p) for p in poly],
                                   [max(0, min(1, (1.24-hole(*p))/.24)) for p in poly], True)
                            if len(cuts) == 2:
                                a, b = [surface(*p) for p in cuts]
                                rim.append(tuple((a+b)*.5)) if side < 0 else None
                                # Charred fracture has real depth and sparse
                                # heat. No continuous luminous outline.
                                C.face((a, b, b-N*.035, a-N*.035), -1,
                                       [(0, .45), (1, .45), (1, .55), (0, .55)],
                                       (.035, .039, .036), 0)
                # Root tabs cross the surface bed so alpha is structurally
                # attached even after triangulation and meshopt decoding.
                a, b = surface(*params(0, 0)), surface(*params(1, 0))
                if field(*params(0, 0)) >= 1 and field(*params(1, 0)) >= 1:
                    C.face((a, b, b-N*.52, a-N*.52), -1,
                           [(0, .99), (1, .99), (1, .92), (0, .92)], paint(*params(.5, 0)), 0)
                x += width*rng.uniform(.94, .99)


def root_cut_fragments(body, straw):
    """Give small clipped reed islands a narrow physical root into their roof.

    A nearby alpha tip is not a reliable structural parent. Root into the opaque
    sheaf bed instead, preserving every original triangle and every island.
    """
    if straw is None:
        return {'tabs':0, 'islands_discarded':0, 'vertices_discarded':0}
    me=body.data;me.calc_loop_triangles()
    roof=BVHTree.FromPolygons([v.co for v in me.vertices],
                             [tuple(t.vertices) for t in me.loop_triangles], all_triangles=True)
    bm=bmesh.new();bm.from_mesh(straw.data)
    original_faces=len(bm.faces);original_verts=len(bm.verts)
    uv=bm.loops.layers.uv.active;color=bm.loops.layers.float_color.active
    seen=set();parts=[]
    for vertex in list(bm.verts):
        if vertex in seen:continue
        stack=[vertex];seen.add(vertex);verts=[]
        while stack:
            v=stack.pop();verts.append(v)
            for edge in v.link_edges:
                other=edge.other_vert(v)
                if other not in seen:seen.add(other);stack.append(other)
        faces={f for v in verts for f in v.link_faces}
        if len(faces)>110:continue
        span=np.ptp(np.array([v.co[:] for v in verts]),axis=0)
        if float(span.max())>1.10:continue
        parts.append((verts,faces))
    tabs=[]
    for verts,faces in parts:
        boundary={v for f in faces for edge in f.edges if len(edge.link_faces)==1 for v in edge.verts}
        if not boundary:continue
        nearest=[]
        for v in boundary:
            hit,normal,index,dist=roof.find_nearest(v.co)
            if hit is not None:nearest.append((dist,v,hit,normal))
        if not nearest:continue
        dist,v,hit,normal=min(nearest,key=lambda p:p[0])
        if dist<.0015 or dist>.48:continue
        # Prefer an existing edge, and share its two source vertices. A face
        # can't detach when a second card near the cut gets seated elsewhere.
        edge=min((e for e in v.link_edges if len(e.link_faces)==1),
                 key=lambda e:(e.other_vert(v).co-v.co).length)
        other=edge.other_vert(v)
        delta=hit-v.co-normal*.004
        p=bm.verts.new(v.co+delta);q=bm.verts.new(other.co+delta)
        face=bm.faces.new((v,other,q,p));face.smooth=False
        source=next(iter(v.link_loops))
        tint=source[color][:] if color else (.08,.08,.08,0)
        for i,loop in enumerate(face.loops):
            loop[uv].uv=((.20 if i in(0,3)else .29),(.45 if i<2 else .65))
            if color:loop[color]=(tint[0]*.75,tint[1]*.75,tint[2]*.75,0)
        tabs.append({'triangles_in_fragment':len(faces),'root_gap_m':dist,'root_length_m':delta.length})
    assert len(bm.faces)==original_faces+len(tabs)
    assert len(bm.verts)==original_verts+len(tabs)*2
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3],quad_method='FIXED')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(straw.data);straw.data.update();bm.free()
    return {'tabs':len(tabs),'details':tabs,'islands_discarded':0,'vertices_discarded':0}
