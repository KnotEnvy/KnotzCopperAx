"""F2 (HD r34 Stage 1 fix round): hut_5, the screen-1 gutted hut, rebuilt.

Only seed 5 uses this module; hut_17 and the five thatched huts keep A2's
builders and their own RNG streams, so their geometry stays identical.
Forms follow rule 5 / the 72 px/m recipe: flat polygonal cross-sections, hard
crease normals, baked crevice/contact darkening, char by value and form, no
albedo lift. No clean_form / island cleanup anywhere (the Mesh class asserts).

Also `--review`: hut_5 only, Low donor | live HD | candidate, under the stage
dusk light and a neutral grey studio light (+0.7 EV). Run ONLY through
tools/blender-run.mjs with KCA_CYCLES_DEVICE=CPU.
"""
import math
import os
import re
import sys
import json
import argparse
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
Z = Vector((0, 0, 1))
CARBON = (.028, .031, .030)
CLAY = (.80, .76, .66)
STRAW = (.88, .75, .57)
ASH = (.36, .35, .33)


def _frame(t):
    side = t.cross(Z)
    if side.length < .05:
        side = t.cross(Vector((0, 1, 0)))
    side.normalize()
    return side, t.cross(side).normalized()


def beam(B, path, r, tone=.80, sides=8, flattened=1.0, char=None, broken=(False, False), cap_heat=(0, 0),
         bark=True, taper=.10, subdiv=.5, block=.19):
    """Polygonal timber along a polyline. char=(t0, t1): that fraction of the length is carbon, its section
    stepping between alligator blocks (hard crease rings). broken=(start, end): jagged fracture caps with
    cap_heat ember on a third of the cap faces. Returns the fracture centres (also kept in B.fractures)."""
    rng = B.rng
    pts = [Vector(p) for p in path]
    seg_len = [(b-a).length for a, b in zip(pts, pts[1:])]
    L = sum(seg_len)
    if L < .02:
        return []
    cum = [0.0]
    for l in seg_len:
        cum.append(cum[-1]+l)

    def at(t):
        d = t*L
        for i in range(len(pts)-1):
            if d <= cum[i+1] or i == len(pts)-2:
                f = (d-cum[i])/max(seg_len[i], 1e-9)
                return pts[i].lerp(pts[i+1], max(0.0, min(1.0, f))), (pts[i+1]-pts[i]).normalized()
    bounds = []
    if char:
        t = char[0]
        while True:
            t += block*rng.uniform(.75, 1.3)/L
            if t >= char[1]-.03:
                break
            bounds.append(t)

    def rf(t):
        if not char or t < char[0]-1e-9:
            return 1.0
        k = sum(1 for b in bounds if t > b)
        return .86 if k % 2 == 0 else .62
    n_sub = max(1, int(round(L/subdiv)))
    ts = {0.0, 1.0} | {c/L for c in cum[1:-1]} | {k/n_sub for k in range(1, n_sub)}
    if char:
        ts |= {max(0.0, char[0]-.003), min(1.0, char[0]+.003)}
        for b in bounds:
            ts |= {b-.002, b+.002}
    ts = sorted(ts)
    phase = rng.random()*math.tau
    rad = [rng.uniform(.86, 1.14) for _ in range(sides)]

    def color(t, i):
        v = tone*(.66+.26*abs(math.sin(i*2.1+phase)))
        sound = (v*.84, v*.88, v*.89)
        if not char:
            return sound
        c0 = char[0]
        if t < c0-.10:
            return sound
        if t < c0:
            f = (t-(c0-.10))/.10
            return tuple(s*(1-f*.72) for s in sound)
        k = .75+.5*abs(math.sin(i*1.7+t*9+phase))
        return tuple(c*k for c in CARBON)
    rings, cols, tans = [], [], []
    side_prev = None
    for t in ts:
        c, tan = at(t)
        side, up = _frame(tan)
        if side_prev is not None:
            s = side_prev-tan*side_prev.dot(tan)
            if s.length > .05:
                side = s.normalized()
                up = tan.cross(side).normalized()
        side_prev = side
        f = rf(t)*(1-taper*t)
        ring = []
        for i in range(sides):
            ang = i*math.tau/sides+phase
            rr = r*rad[i]*f
            p = c+side*(math.cos(ang)*rr)+up*(math.sin(ang)*rr*flattened)
            if t == 1.0 and broken[1]:
                # jagged end: protrudes up to .65 r, recesses at most .12 r (the cap centre sits .19 r in,
                # so no cap triangle can fold through the fan and invert the closed island)
                p += tan*rng.uniform(-r*.12, r*.65)
            elif t == 0.0 and broken[0]:
                p -= tan*rng.uniform(-r*.12, r*.65)
            ring.append(p)
        rings.append(ring)
        cols.append([color(t, i) for i in range(sides)])
        tans.append(tan)
    for j in range(len(rings)-1):
        for i in range(sides):
            k = (i+1) % sides
            u1 = (k or sides)/sides
            B.face((rings[j][i], rings[j][k], rings[j+1][k], rings[j+1][i]), 1,
                   [(i/sides, ts[j]), (u1, ts[j]), (u1, ts[j+1]), (i/sides, ts[j+1])],
                   [cols[j][i], cols[j][k], cols[j+1][k], cols[j+1][i]])
    fractures = []
    for ring, tan, is_broken, heat, start in ((rings[0], tans[0], broken[0], cap_heat[0], True),
                                              (rings[-1], tans[-1], broken[1], cap_heat[1], False)):
        if not is_broken:
            B.face(ring[::-1] if start else ring, 1, color=(tone*.55, tone*.50, tone*.41))
            continue
        centre = sum(ring, Vector())/sides+tan*(r*.19 if start else -r*.19)
        charred = bool(char) and ((start and char[0] <= .001) or (not start and char[1] >= .999))
        for i in range(sides):
            warm = heat if i % 3 == 0 else 0
            if warm:
                c = (.20, .115, .065)
            elif charred:
                c = tuple(x*.9 for x in CARBON)
            else:
                c = (tone*.59, tone*.53, tone*.43)
            B.face((ring[i], ring[(i+1) % sides], centre), 1, [(0, 0), (1, 0), (.48, .96)], c, warm)
        B.fractures.append(tuple(centre))
        fractures.append(tuple(centre))
    if bark and r > .065 and L > .6:
        sound_end = char[0] if char else 1.0
        ja = next((j for j, t in enumerate(ts) if t >= .12), None)
        jb = max((j for j, t in enumerate(ts) if t <= sound_end-.06), default=None)
        if ja is not None and jb is not None and jb > ja:
            for k in range(2 if r < .10 else 3):
                i = (k*2+1) % sides
                c0, c1 = rings[ja][i], rings[jb][i]
                centre_a = sum(rings[ja], Vector())/sides
                normal = (c0-centre_a).normalized()
                cross = tans[ja].cross(normal).normalized()*r*.07
                mid = c0.lerp(c1, .56)-normal*r*.12
                B.face((c0-cross, mid, c1+cross), 1, color=(.16, .17, .17))
    return fractures


def panel(B, origin, u_dir, n_dir, length, z0, top, thick=.12, base=CLAY, soot=(.8, .8), tone=1.0, tile=2,
          edge='char'):
    """A daub field with an irregular broken top edge: front face, back (interior) face, closed sides.
    top = [(u, z), ...] from u=0 to u=length. soot = (outer, inner) fraction of carbon toward the top."""
    o, U, N = Vector(origin), Vector(u_dir).normalized(), Vector(n_dir).normalized()
    zmax = max(z for _, z in top)
    H = max(.05, zmax-z0)
    outline = [(0.0, float(z0)), (float(length), float(z0))]+[(float(u), float(z)) for u, z in sorted(top, key=lambda p: -p[0])]

    def P(u, z, back=False):
        return o+U*u+Z*z+(N*thick if back else Vector())

    def col(u, z, s_amount, k=1.0):
        h = (z-z0)/H
        s = s_amount*max(0.0, (h-.40)/.60)**1.5
        v = .88+.12*math.sin(u*6.3+z*4.7)
        return tuple(b*tone*k*v*(1-s*.90) for b in base)
    uv = [(u/length, (z-z0)/H) for u, z in outline]
    B.face([P(u, z) for u, z in outline], tile, uv, [col(u, z, soot[0]) for u, z in outline])
    B.face([P(u, z, True) for u, z in outline][::-1], tile, uv[::-1], [col(u, z, soot[1], .82) for u, z in outline[::-1]])
    n = len(outline)
    for i in range(n):
        (ua, za), (ub, zb) = outline[i], outline[(i+1) % n]
        is_top = i >= 2 and i <= n-2
        if is_top and edge == 'char':
            c = (.10, .095, .085)
        elif is_top:
            c = tuple(b*.62 for b in base)
        else:
            c = tuple(b*.55 for b in base)
        B.face((P(ua, za), P(ub, zb), P(ub, zb, True), P(ua, za, True)), tile, color=c)


def wattle(B, origin, u_dir, n_dir, length, z0, z1, stakes=None, stake_r=.030, rod_r=.024, missing=.22,
           break_p=.18, stake_char=.35, rod_tone=.9):
    """Exposed wattle above a daub field: hewn stakes rooted in the daub, woven withies, some rows burnt
    away, some withies snapped and hanging. Everything overlaps its neighbour (no floating islands)."""
    rng = B.rng
    o, U, N = Vector(origin), Vector(u_dir).normalized(), Vector(n_dir).normalized()
    k = stakes or rng.choice((4, 5, 6))
    us = [float(u)+rng.uniform(-.03, .03) for u in np.linspace(.07*length, .93*length, k)]
    tops = []
    for u in us:
        top = z1-rng.uniform(0, .38)
        charred = rng.random() < stake_char
        beam(B, [o+U*u+Z*(z0-.12), o+U*(u+rng.uniform(-.03, .03))+Z*top], stake_r, .84, sides=6,
             char=((.72, 1.0) if charred else None), broken=(False, charred), cap_heat=(0, .12 if charred else 0),
             bark=False, taper=.05, subdiv=.6)
        tops.append(top)
    z = z0+.07+rng.uniform(0, .06)
    row = 0
    while z < z1-.05:
        if rng.random() >= missing:
            reach = [i for i, top in enumerate(tops) if top > z+.02]
            if len(reach) < 2:
                break
            pts = [o+U*us[i]+N*(.030 if (i+row) % 2 else -.030)+Z*(z+rng.uniform(-.012, .012)) for i in reach]
            tone = rod_tone if row % 3 else rod_tone*.76
            if rng.random() < break_p and len(pts) > 2:
                m = rng.randrange(1, len(pts)-1)
                tail = pts[m]+U*rng.uniform(.10, .22)-Z*rng.uniform(.15, .30)+N*.02
                beam(B, pts[:m+1]+[tail], rod_r, tone, sides=5, char=(.75, 1.0), broken=(False, True),
                     cap_heat=(0, .1), bark=False, taper=0, subdiv=.4)
            else:
                beam(B, pts, rod_r, tone, sides=5, bark=False, taper=0, subdiv=.4)
        z += rng.uniform(.125, .16)
        row += 1


def thatch_slab(B, origin, along, across, length, width, thick, nu, nv, droop=0.0, droop_from=.8,
                lift=None, soot=None, tone=1.0, root_ao=0.0, edge_jitter=.07):
    """A slumped reed mass as a closed solid: lumpy top, dark underside, ragged cut-end skirt. tile 0."""
    rng = B.rng
    o, A, X = Vector(origin), Vector(along).normalized(), Vector(across).normalized()
    N = X.cross(A).normalized()
    if N.z < 0:
        N = -N
    seed = rng.random()*100
    jit = {}
    for j in range(nv+1):
        for i in range(nu+1):
            edge = i == 0 or i == nu or j == 0 or j == nv
            amp = edge_jitter if edge else .02
            jit[(i, j)] = (rng.uniform(-amp, amp), rng.uniform(-amp, amp))

    def S(i, j, bottom):
        fu, fv = i/nu, j/nv
        u, v = fu*length+jit[(i, j)][0], fv*width+jit[(i, j)][1]
        bump = .018*math.sin(fu*9.3+seed)*math.sin(fv*7.1+seed*.3)+.010*math.sin(fu*21+fv*13+seed)
        h = 0.0 if bottom else thick*(.80+.20*math.sin(fv*math.pi))+bump
        p = o+A*u+X*v+N*h
        d = max(0.0, (fu-droop_from)/(1-droop_from))
        p -= Z*(droop*d*d)
        if lift:
            p += N*lift(fu, fv)
        return p

    def colour(i, j, bottom, skirt=False):
        fu, fv = i/nu, j/nv
        weather = .5+.5*math.sin(fu*5.1+fv*3.3+seed)
        s = np.array(STRAW)*(1-.55*weather)+np.array((.50, .56, .60))*(.55*weather)
        s *= .82+.18*math.sin(fu*17+fv*11+seed*2)
        k = .32 if bottom else (.58 if skirt else 1.0)
        if not bottom and root_ao:
            k *= 1-root_ao*max(0.0, 1-fu/.24)
        sv = min(1.0, soot(fu, fv)) if soot else 0.0
        c = s*k*(1-sv)+np.array(CARBON)*sv
        return tuple(float(x) for x in c*tone)
    top = [[S(i, j, False) for i in range(nu+1)] for j in range(nv+1)]
    bot = [[S(i, j, True) for i in range(nu+1)] for j in range(nv+1)]
    ct = [[colour(i, j, False) for i in range(nu+1)] for j in range(nv+1)]
    cb = [[colour(i, j, True) for i in range(nu+1)] for j in range(nv+1)]

    def uv(i, j):
        return (.04+.92*j/nv, .04+.92*i/nu)
    for j in range(nv):
        for i in range(nu):
            q = [(i, j), (i+1, j), (i+1, j+1), (i, j+1)]
            B.face([top[b][a] for a, b in q], 0, [uv(a, b) for a, b in q], [ct[b][a] for a, b in q])
            B.face([bot[b][a] for a, b in q][::-1], 0, [uv(a, b) for a, b in q][::-1], [cb[b][a] for a, b in q][::-1])
    loop = [(i, 0) for i in range(nu)]+[(nu, j) for j in range(nv)]+[(i, nv) for i in range(nu, 0, -1)]+[(0, j) for j in range(nv, 0, -1)]
    for (a, b), (c, d) in zip(loop, loop[1:]+loop[:1]):
        B.face((top[b][a], top[d][c], bot[d][c], bot[b][a]), 0,
               [(.2, .1), (.3, .1), (.3, .3), (.2, .3)],
               [colour(a, b, False, True), colour(c, d, False, True), cb[d][c], cb[b][a]])


def heap(B, centre, rx, ry, h, tile=0, base=STRAW, soot=.5, rings=3, n=14, bottom=-.04, grey=0.0, roughness=1.0, profile=1.7,
         squareness=None):
    """A domed lumpy mass (fallen thatch, ash bed) closed with a bottom cap."""
    rng = B.rng
    c = Vector(centre)
    seed = rng.random()*10
    apex = c+Z*h
    loops, cols = [], []
    for k in range(1, rings+1):
        f = k/rings
        loop, col = [], []
        for i in range(n):
            a = i*math.tau/n+seed
            rr = 1+roughness*(.16*math.sin(a*3+seed)+.11*math.sin(a*5-seed*2)+.05*math.sin(a*9+k))
            if squareness:
                # superellipse footprint: the floor reaches the room's corners instead of an oval
                rr *= (abs(math.cos(a))**squareness+abs(math.sin(a))**squareness)**(-1/squareness)
            zz = h*(1-f**profile)*(1+roughness*.18*math.sin(a*4+k*2+seed))
            if k == rings:
                zz = bottom
            loop.append(c+Vector((math.cos(a)*rx*f*rr, math.sin(a)*ry*f*rr, zz)))
            sv = soot*max(0.0, min(1.0, .5+.6*math.sin(a*2.3+seed*3+k)))
            s = np.array(base)*(.8+.2*math.sin(a*7+k*3+seed))
            s = s*(1-grey)+np.array((.46, .47, .46))*grey
            col.append(tuple(float(x) for x in s*(1-sv)+np.array(CARBON)*sv))
        loops.append(loop)
        cols.append(col)
    apex_c = tuple(float(x) for x in np.array(base)*(1-soot*.4)+np.array(CARBON)*soot*.4)
    for i in range(n):
        j = (i+1) % n
        B.face((apex, loops[0][i], loops[0][j]), tile, [(.5, .9), (i/n, .1), ((i+1)/n, .1)], [apex_c, cols[0][i], cols[0][j]])
    for k in range(rings-1):
        for i in range(n):
            j = (i+1) % n
            B.face((loops[k][i], loops[k+1][i], loops[k+1][j], loops[k][j]), tile,
                   [(i/n, .9-k*.3), (i/n, .6-k*.3), ((i+1)/n, .6-k*.3), ((i+1)/n, .9-k*.3)],
                   [cols[k][i], cols[k+1][i], cols[k+1][j], cols[k][j]])
    B.face(loops[-1][::-1], tile, color=tuple(x*.3 for x in base))


def rubble(B, centre, count, spread):
    """Fallen daub chunks: low irregular prisms, clay with soot, lying on the ash bed."""
    rng = B.rng
    for _ in range(count):
        cx, cy = centre[0]+rng.uniform(-spread, spread), centre[1]+rng.uniform(-spread*.6, spread*.6)
        n = rng.choice((5, 6, 7))
        rx, ry = rng.uniform(.09, .20), rng.uniform(.07, .15)
        h = rng.uniform(.05, .10)
        tilt = rng.uniform(-.25, .25)
        phase = rng.random()*math.tau
        top, bot = [], []
        for i in range(n):
            a = i*math.tau/n+phase
            rr = rng.uniform(.75, 1.2)
            x, y = cx+math.cos(a)*rx*rr, cy+math.sin(a)*ry*rr
            top.append(Vector((x, y, .02+h+tilt*(x-cx))))
            bot.append(Vector((x, y, -.03)))
        soot = rng.uniform(.0, .7)
        c = tuple(v*(1-soot*.8)*rng.uniform(.85, 1.0) for v in CLAY)
        B.face(top, 2, [(.1+.3*(p.x-cx)/rx, .1+.3*(p.y-cy)/ry) for p in top], c)
        B.face(bot[::-1], 2, color=tuple(v*.4 for v in c))
        for i in range(n):
            j = (i+1) % n
            B.face((top[i], top[j], bot[j], bot[i]), 2, color=tuple(v*.62 for v in c))


def build_hut5(B, s, cfg, build_foundation):
    """The whole hut_5 body (foundation reused from A2). Returns pit fracture points (flame anchors, pre-fit)
    and the extra F3 anchors (pre-fit, Blender Z-up)."""
    seed, w, d, rise, collapse, hu, gutted, yaw = s
    hx, hz, wall = w/2, d/2, cfg['wall_height']
    H = wall+rise
    rng = B.rng
    before = len(B.f)
    build_foundation(B, s)
    B.mark('foundation', before)
    before = len(B.f)
    # ---- posts: every one different (sound / scorched / stub / leaning)
    post_specs = {
        (-hx, -hz): dict(top=wall+.02, lean=(.02, -.03), char=(.60, 1.0), r=.125),
        (-w/6, -hz): dict(top=wall+.03, lean=(.03, 0), char=None, r=.118),
        (w/6, -hz): dict(top=.95, lean=(.05, -.04), char=(.35, 1.0), r=.125, broken=True, heat=.3),
        (hx, -hz): dict(top=wall+.01, lean=(.07, -.06), char=(.46, 1.0), r=.12),
        (-hx, hz): dict(top=wall+.02, lean=(-.02, .02), char=None, r=.13),
        (-w/6, hz): dict(top=wall+.03, lean=(0, .03), char=(.70, 1.0), r=.115),
        (w/6, hz): dict(top=wall+.02, lean=(.02, -.01), char=None, r=.135),
        (hx, hz): dict(top=wall+.01, lean=(.06, .04), char=None, r=.12),
    }
    for (x, y), p in post_specs.items():
        beam(B, [(x, y, .16), (x+p['lean'][0], y+p['lean'][1], p['top'])], p['r'], .92, sides=8, char=p['char'],
             broken=(False, p.get('broken', False)), cap_heat=(0, p.get('heat', 0)), taper=.08)
    for x, y in ((-w/6, -hz), (-hx, hz), (w/6, hz)):
        B.joint((x, y, wall-.055), .13, (0, 0, 1), 2 if x < 0 else 3)
    # ---- sills and tie beams
    beam(B, [(-hx, hz, .27), (hx, hz, .27)], .085, .63, taper=.03)
    beam(B, [(-hx, -hz, .27), (-.72, -hz, .27)], .085, .63, taper=.03)
    beam(B, [(.72, -hz, .27), (hx, -hz, .27)], .085, .63, taper=.03)
    for x in (-hx, hx):
        beam(B, [(x, -hz, .26), (x, hz, .26)], .08, .65, taper=.03)
    # ---- wall plates: the back one sags, the front one snapped over the failed stub post
    beam(B, [(-hx-.20, hz, wall), (-.2, hz, wall-.06), (hx+.20, hz, wall-.03)], .13, .88, taper=.04)
    beam(B, [(-hx-.20, -hz, wall), (-.9, -hz, wall-.01), (.45, -hz, wall-.24)], .13, .86, char=(.70, 1.0),
         broken=(False, True), cap_heat=(0, .2), taper=.04)
    beam(B, [(hx+.20, -hz, wall-.02), (1.45, -hz, wall-.09)], .12, .80, char=(.50, 1.0), broken=(False, True),
         cap_heat=(0, .22), taper=.04)
    beam(B, [(-hx, -hz-.2, wall), (-hx, hz+.2, wall-.02)], .11, .84, taper=.04)
    beam(B, [(hx, hz+.2, wall), (hx, -.3, wall-.05)], .11, .78, char=(.60, 1.0), broken=(False, True),
         cap_heat=(0, .18), taper=.04)
    # ---- gable trusses: the left one whole, the right one burnt open
    beam(B, [(-hx, -hz-.1, wall), (-hx, 0, H)], .115, .90)
    beam(B, [(-hx, 0, H), (-hx, hz+.1, wall)], .11, .82)
    beam(B, [(-hx, -hz*.63, wall+1.05), (-hx, hz*.63, wall+1.05)], .08, .78)
    B.joint((-hx, 0, H-.04), .135, (1, 0, 0), 2)
    beam(B, [(hx, hz+.1, wall), (hx, 0, H)], .115, .86, char=(.82, 1.0))
    eave, apex = Vector((hx, -hz-.1, wall)), Vector((hx, 0, H))
    beam(B, [eave, eave.lerp(apex, .52)], .11, .74, char=(.55, 1.0), broken=(False, True), cap_heat=(0, .3))
    beam(B, [apex, apex.lerp(eave, .22)], .10, .6, char=(.0, 1.0), broken=(False, True), cap_heat=(0, .25))
    collar_a = Vector((hx, hz*.64, wall+1.0))
    beam(B, [collar_a, collar_a+Vector((0, -hz*.50, -.15))], .08, .66, char=(.40, 1.0), broken=(False, True),
         cap_heat=(0, .2))
    # ---- ridge: sagging, snapped at x≈1.1; the right piece dropped on its hinge at the right gable
    ridge_a = [(-hx-.38, 0, H), (-1.6, 0, H-.07), (-.3, 0, H-.20), (1.15, 0, H-.14)]
    ridge_b = [(1.0, 0, H-.42), (hx+.38, 0, H-.03)]
    beam(B, ridge_a, .145, .92, char=(.90, 1.0), broken=(False, True), cap_heat=(0, .2), taper=.04)
    beam(B, ridge_b, .14, .80, char=(.0, .16), broken=(True, False), cap_heat=(.22, 0), taper=.03)

    def ridge_z(x):
        poly = ridge_a if x < 1.05 else ridge_b
        for (xa, _, za), (xb, _, zb) in zip(poly, poly[1:]):
            if xa <= x <= xb:
                return za+(zb-za)*(x-xa)/(xb-xa)
        return poly[-1][2]
    # ---- common rafters: irregular stations, no two bays alike
    slope = {}
    for side in (-1, 1):
        delta = Vector((0, side*(hz+.46), (wall-.17)-(H-.08)))
        D = delta.normalized()
        N = Vector((0, side*abs(D.z), abs(D.y)))
        slope[side] = (D, N, delta.length)

    def rafter_pt(x, side, t):
        top = Vector((x, 0, ridge_z(x)-.08))
        return top+slope[side][0]*(t*slope[side][2])
    front = [(-2.25, 'intact', .11), (-1.55, 'intact', .09), (-.95, 'through', .105), (-.2, 'fallen', .105),
             (.55, 'stub', .10), (1.15, 'hanging', .10), (1.75, 'through_top', .095), (2.25, 'char_top', .10)]
    back = [(-2.2, 'intact', .105), (-1.45, 'intact', .12), (-.7, 'char_top', .095), (.1, 'intact', .11),
            (.9, 'through', .10), (1.65, 'stub', .10), (2.3, 'char_top', .105)]
    for side, stations in ((-1, front), (1, back)):
        for x, state, r in stations:
            x += rng.uniform(-.03, .03)
            top = rafter_pt(x, side, 0)
            bottom = rafter_pt(x+rng.uniform(-.04, .04), side, 1)
            if state == 'intact':
                beam(B, [top, bottom], r, .77)
            elif state == 'char_top':
                beam(B, [bottom, top], r, .70, char=(rng.uniform(.52, .62), 1.0))
            elif state == 'through':
                beam(B, [top, top.lerp(bottom, rng.uniform(.34, .42))], r, .58, char=(.45, 1.0), broken=(False, True), cap_heat=(0, .34))
                beam(B, [bottom, bottom.lerp(top, rng.uniform(.26, .33))], r*.95, .52, char=(.55, 1.0), broken=(False, True), cap_heat=(0, .28))
            elif state == 'through_top':
                beam(B, [bottom, bottom.lerp(top, rng.uniform(.50, .58))], r, .60, char=(.62, 1.0), broken=(False, True), cap_heat=(0, .3))
                beam(B, [top, top.lerp(bottom, .11)], r*.9, .5, char=(.0, 1.0), broken=(False, True), cap_heat=(0, .2))
            elif state == 'stub':
                beam(B, [top, top.lerp(bottom, rng.uniform(.12, .17))], r, .5, char=(.0, 1.0), broken=(False, True), cap_heat=(0, .26))
            elif state == 'fallen':
                # Slid off the ridge: pivots on the front plate, its charred head lies on the floor inside.
                beam(B, [(x, -hz-.38, wall+.05), (x+.6, .95, .14)], r, .70, char=(.55, 1.0), broken=(False, True), cap_heat=(0, .22))
            elif state == 'hanging':
                beam(B, [top, (x+.5, side*1.25, wall-.55)], r, .62, char=(.45, 1.0), broken=(False, True), cap_heat=(0, .25))
    # ---- purlins: the back ones follow the sag; the front ones survive only on the left half
    for t in (.30, .64):
        pts = [rafter_pt(x, 1, t)+slope[1][1]*.09 for x in (-hx-.05, -2.2, -1.45, -.7, .1, .9, 1.65, 2.3, hx+.05)]
        beam(B, pts, .085, .73, taper=.03)
        pts = [rafter_pt(x, -1, t)+slope[-1][1]*.09 for x in (-hx-.05, -2.25, -1.55, -.95)]
        pts.append(rafter_pt(-.45, -1, t)+slope[-1][1]*.09+Vector((0, 0, -.05)))
        beam(B, pts, .08, .70, char=(.72, 1.0), broken=(False, True), cap_heat=(0, .2), taper=.03)
    for t in (.32, .50, .70):
        pts = [rafter_pt(x, -1, t)+slope[-1][1]*.09 for x in (-hx-.02, -2.25, -1.55)]
        beam(B, pts, .035, .8, flattened=.5, sides=5, bark=False, taper=0, subdiv=.4)
    B.mark('timber', before)
    before = len(B.f)
    # ---- walls: surviving daub with burnt broken tops; exposed wattle only above it
    y_out = {-1: -(hz-.03), 1: hz-.03}

    def top_profile(length, lo, hi, n=7, scorch_right=False):
        pts = []
        for i in range(n+1):
            u = length*i/n
            z = rng.uniform(lo, hi)
            if scorch_right:
                z -= (i/n)**2*(hi-lo)*.9
            pts.append((u+(0 if i in (0, n) else rng.uniform(-.05, .05)), z))
        return pts
    bays = [(-hx, -w/6), (-w/6, w/6), (w/6, hx)]
    # back wall (+y): all three bays keep clay, consumed differently
    for bay, (x0, x1) in enumerate(bays):
        length = x1-x0
        lo, hi = ((1.42, 1.72), (1.02, 1.34), (1.58, 1.86))[bay]
        # 2 cm inside the bay so neighbouring fields never share an edge (the posts cover the seam)
        origin = (x0+.02, y_out[1], 0)
        panel(B, origin, (1, 0, 0), (0, -1, 0), length-.04, .20, top_profile(length-.04, lo, hi, 6+bay), .12,
              soot=(.55, .80), tone=(1.0, .94, 1.04)[bay])
        wattle(B, (x0, hz-.03-.06, 0), (1, 0, 0), (0, -1, 0), length, lo-.05, wall-.14, stakes=(5, 6, 5)[bay],
               missing=(.18, .42, .22)[bay], break_p=(.15, .3, .12)[bay], stake_char=(.3, .6, .25)[bay])
    # front wall (-y): left bay keeps clay, the door bay is open, the right bay burnt to a low remnant
    x0, x1 = bays[0]
    panel(B, (x0, y_out[-1], 0), (1, 0, 0), (0, 1, 0), x1-x0, .20, top_profile(x1-x0, 1.18, 1.46, 7, True), .12,
          soot=(.85, .7))
    wattle(B, (x0, -(hz-.03)+.06, 0), (1, 0, 0), (0, 1, 0), x1-x0, 1.10, wall-.14, stakes=5, missing=.35, break_p=.3, stake_char=.55)
    x0, x1 = bays[2]
    panel(B, (x0, y_out[-1], 0), (1, 0, 0), (0, 1, 0), x1-x0, .20, top_profile(x1-x0, .48, .78, 6), .12,
          soot=(1.0, 1.0), tone=.9)
    for i in range(5):
        u = x0+.18+(x1-x0-.36)*i/4+rng.uniform(-.05, .05)
        beam(B, [(u, -(hz-.03)+.06, .50), (u+rng.uniform(-.04, .04), -(hz-.03)+.06, .78+rng.uniform(.15, .55))], .026,
             .5, sides=6, char=(.0, 1.0), broken=(False, True), cap_heat=(0, .1), bark=False, taper=.05)
    # end walls: the far (left) one keeps a field, the near (right) one is a charred remnant
    panel(B, (-hx+.03, -hz, 0), (0, 1, 0), (1, 0, 0), d, .20, top_profile(d, 1.50, 1.82, 7), .12, soot=(.6, .9))
    wattle(B, (-hx+.03+.06, -hz, 0), (0, 1, 0), (1, 0, 0), d, 1.42, wall-.14, stakes=5, missing=.3, break_p=.2, stake_char=.4)
    panel(B, (hx-.03, -hz+.1, 0), (0, 1, 0), (-1, 0, 0), d-.2, .20, top_profile(d-.2, .36, .92, 7, True), .12,
          soot=(1.0, 1.0), tone=.88)
    for i in range(5):
        v = -hz+.32+(d-.64)*i/4+rng.uniform(-.06, .06)
        beam(B, [(hx-.09, v, .40), (hx-.09+rng.uniform(-.03, .03), v+rng.uniform(-.04, .04), .70+rng.uniform(.10, .60))], .028,
             .5, sides=6, char=(.0, 1.0), broken=(False, True), cap_heat=(0, .1), bark=False, taper=.05)
    # scorched corner post with its clay collar still on
    panel(B, (-hx-.14, -hz-.11, 0), (1, 0, 0), (0, 1, 0), .46, .18, [(0, .88), (.14, 1.02), (.30, .80), (.46, .72)], .13,
          soot=(.9, .9), tone=.95)
    panel(B, (-hx-.11, -hz-.14, 0), (0, 1, 0), (1, 0, 0), .44, .18, [(0, .74), (.16, .95), (.33, .86), (.44, .62)], .13,
          soot=(.9, .9), tone=.95)
    B.mark('walls', before)
    before = len(B.f)
    # ---- thatch that survived: a slumped mass hanging off the front-left pitch, a sagging one at the back right
    # Layered courses, each tucked under the one above (root shadow), weathered grey-tan, sooted on the
    # hearth side; the lowest front course slumps past the eave and hangs off its rafter.
    D, N, sl = slope[-1]
    courses = [(.30, .68, 1.22, 0.0, .14), (.56, .92, 1.16, 0.0, .12), (.82, 1.03, 1.10, .28, .10)]
    for k, (t0, t1, width, droop, lift_n) in enumerate(courses):
        origin = rafter_pt(-2.62+k*.04-.02, -1, t0)+N*lift_n
        thatch_slab(B, origin, D, (1, 0, 0), sl*(t1-t0), width, .11, 6, 5, droop=droop, droop_from=.62,
                    tone=.74, root_ao=.0 if k == 0 else .5, edge_jitter=.10,
                    soot=lambda fu, fv, k=k: .92*max(0.0, (fv-.62)/.38)**1.1+(.85*max(0.0, (fu-.78)/.22) if k == 2 else 0)
                    +.22*max(0.0, math.sin(fu*7+fv*5+k)))
    D, N, sl = slope[1]
    for k, (t0, t1, width, droop, lift_n) in enumerate([(.52, .80, 1.02, 0.0, .16), (.72, .98, 1.06, .16, .10)]):
        origin = rafter_pt(1.40+k*.03, 1, t0)+N*lift_n
        thatch_slab(B, origin, D, (1, 0, 0), sl*(t1-t0), width, .11, 5, 5, droop=droop, droop_from=.70,
                    tone=.72, root_ao=.0 if k == 0 else .5, edge_jitter=.10,
                    lift=lambda fu, fv: -.22*math.sin(min(1.0, max(0.0, (.62-fv)/.62))*math.pi)*(.4+.6*fu),
                    soot=lambda fu, fv: .95*max(0.0, (.36-fv)/.36)**1.1+.2*max(0.0, math.sin(fu*9+fv*4)))
    B.mark('thatch_mass', before)
    before = len(B.f)
    # ---- interior: ash bed with the hearth inside the door, charred debris, fallen thatch, daub chunks
    heap(B, (0.0, -.15, 0), 2.42, 1.80, .09, tile=2, base=ASH, soot=.35, rings=5, n=40, bottom=-.02, roughness=.25, profile=2.2,
         squareness=4)
    pit = Vector((.6, -.95, 0))
    heap(B, pit, .70, .58, .06, tile=2, base=(.14, .14, .135), soot=.6, rings=3, n=16, bottom=-.03)
    pit_fractures = []
    for a, b in ((( -.9, -.25, .10), (.25, -.80, .13)), ((1.9, -1.75, .05), (.95, -1.20, .12)), ((.3, .55, .10), (.6, -.50, .15))):
        pit_fractures += beam(B, [a, b], .075, .6, char=(.38, 1.0), broken=(False, True), cap_heat=(0, .36), taper=.06)
    for i in range(7):
        a = i*math.tau/7+.4
        B.rock((pit.x+math.cos(a)*.64, pit.y+math.sin(a)*.52, .04), np.array((.15, .13, .12))*rng.uniform(.8, 1.25),
               i % 4, .62, fracture=True)
    heap(B, (1.45, .85, 0), .78, .58, .44, soot=.45, rings=3, n=16, bottom=-.03)
    heap(B, (-1.7, -1.15, 0), .55, .42, .30, soot=.8, rings=3, n=12, bottom=-.03)
    beam(B, [(-1.9, .3, .08), (-.4, -.6, .10)], .05, .5, char=(.2, 1.0), broken=(True, True), cap_heat=(.1, .12), taper=0)
    beam(B, [(1.0, -.30, .04), (2.0, .30, .05)], .045, .55, char=(.0, .7), broken=(True, True), cap_heat=(.12, 0), taper=0, flattened=.6)
    # a scorched bench against the back wall and its toppled twin: someone lived here
    for x in (-1.95, -1.05):
        beam(B, [(x, 1.15, .02), (x+.02, 1.15, .40)], .055, .7, sides=6, flattened=.7, char=(.55, 1.0), bark=False, taper=.03)
    beam(B, [(-2.15, 1.15, .40), (-.85, 1.17, .41)], .06, .72, sides=6, flattened=.45, char=(.62, 1.0), broken=(False, True), cap_heat=(0, .12), taper=.02)
    beam(B, [(1.25, -.05, .06), (2.05, .55, .07)], .058, .62, sides=6, flattened=.45, char=(.0, .5), broken=(True, False), cap_heat=(.1, 0), taper=.02)
    # a batten still lashed to the back purlin, dangling into the room
    hang = rafter_pt(.5, 1, .64)+slope[1][1]*.09
    beam(B, [hang, hang+Vector((.18, -.55, -1.05))], .035, .55, flattened=.55, sides=5, char=(.3, 1.0), broken=(False, True),
         cap_heat=(0, .1), bark=False, taper=0)
    for centre in ((-2.1, 1.35), (-1.3, 1.5), (.2, 1.45), (1.0, 1.4), (2.1, 1.2), (-2.2, -1.55), (-1.25, -1.6), (2.0, -1.45), (-2.0, .2), (2.0, -.4)):
        rubble(B, centre, rng.randrange(2, 4), .22)
    beam(B, [(-1.9, .6, .05), (-.9, 1.2, .05)], .06, .55, char=(.0, .55), broken=(True, False), cap_heat=(.14, 0), taper=0)
    for x0, ya, k in ((-2.25, hz-.30, .32), (-.55, hz-.26, .45)):
        chunk = [(x0, ya, .0), (x0+.46, ya, .0), (x0+.41, ya-.40*.52, .52), (x0+.08, ya-.40*.60, .60)]
        B.solid(chunk, .12, 2, (.55, .52, .45), (0, -1, 0))
    # grounded charred lengths outside the front, incl. one across the threshold
    beam(B, [(-2.2, -1.75, .02), (-1.4, -3.25, -.03)], .07, .6, char=(.5, 1.0), broken=(False, True), cap_heat=(0, .12), taper=.04)
    beam(B, [(2.0, -1.70, .03), (2.6, -3.1, -.02)], .06, .62, char=(.0, .5), broken=(True, False), cap_heat=(.1, 0), taper=.04)
    beam(B, [(-.3, -1.70, .05), (.9, -3.3, -.02)], .065, .58, char=(.55, 1.0), broken=(False, True), cap_heat=(0, .15), taper=.04)
    B.mark('interior', before)
    anchors = {
        'firePit': (pit.x, pit.y, .14),
        'interiorLight': [(pit.x, pit.y, 1.0), (-.3, .55, 1.35)],
        'backWall': (0.0, hz-.15, 1.0),
    }
    return {'pit_fractures': pit_fractures, 'anchors': anchors}


def fix_inverted(ob):
    """Safety net after the last normal recalculation: flip any closed island whose signed volume is negative.
    Returns the number of islands flipped (expected 0; logged by the builder)."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    seen = set()
    flipped = 0
    for start in bm.faces:
        if start in seen:
            continue
        island, todo = [], [start]
        seen.add(start)
        while todo:
            f = todo.pop()
            island.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen:
                        seen.add(g)
                        todo.append(g)
        if any(len(e.link_faces) != 2 for f in island for e in f.edges):
            continue
        volume = 0.0
        for f in island:
            vs = [v.co for v in f.verts]
            for i in range(1, len(vs)-1):
                volume += vs[0].dot(vs[i].cross(vs[i+1]))/6
        if volume < -1e-9:
            bmesh.ops.reverse_faces(bm, faces=island)
            flipped += 1
    if flipped:
        bm.to_mesh(ob.data)
        ob.data.update()
    bm.free()
    return flipped


# ---------------------------------------------------------------------------------------------- review renders
def review(args):
    import bpy
    sys.path.insert(0, HERE)
    from build_env_stage1_kit_hd import CONFIG, donor_render_materials, set_vertex_render_material
    os.makedirs(args.out, exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    arms = [('low', CONFIG['donor']), ('live', args.live), ('f2', args.candidate)]
    groups = {}
    for label, file in arms:
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(file))
        obs = [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']
        for o in obs:
            o.name = re.sub(r'\.\d+$', '', o.name)+'__'+label
            o.hide_render = True
        donor_render_materials(obs)
        for m in {m for o in obs for m in o.data.materials if m}:
            set_vertex_render_material(m)
        groups[label] = obs
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = args.size
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get('Background')
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.06))
    ground = bpy.context.object
    gm = bpy.data.materials.new('review_ground')
    gm.use_nodes = True
    gbs = gm.node_tree.nodes.get('Principled BSDF')
    gbs.inputs['Roughness'].default_value = 1
    ground.data.materials.append(gm)
    data = bpy.data.cameras.new('stage_pitch')
    cam = bpy.data.objects.new('stage_pitch', data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    data.type, data.sensor_fit, data.sensor_height = 'PERSP', 'VERTICAL', 32
    data.lens = 32/(2*math.tan(math.radians(32)/2))
    ray = Vector((0, -13.8, 2.3)).normalized()
    close_target, close_dist = Vector((0, 0, 2.2)), 4.93/(.60*2*math.tan(math.radians(32)/2))
    lights = []

    def clear_lights():
        for o in lights:
            bpy.data.objects.remove(o, do_unlink=True)
        lights.clear()

    def add_light(name, kind, energy, color, pos, size=None, angle=None, direction=None):
        ld = bpy.data.lights.new(name, kind)
        ld.energy, ld.color = energy, color
        if kind == 'AREA':
            ld.shape, ld.size = 'DISK', size
        if kind == 'SUN':
            ld.angle = angle
        o = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = ((Vector((0, 0, 2.4))-o.location) if direction is None else Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
        lights.append(o)

    def setup(light):
        clear_lights()
        if light == 'dusk':
            bg.inputs[0].default_value = (.23, .18, .27, 1)
            bg.inputs[1].default_value = .45
            scene.view_settings.exposure = 0
            gbs.inputs['Base Color'].default_value = (.085, .071, .073, 1)
            add_light('stage_key', 'SUN', 2.3, (1, .78, .62), (0, 0, 10), angle=.09, direction=-Vector((.64, -.30, .66)))
            add_light('dusk_key', 'AREA', 900, (1, .69, .45), (-6, -7, 10), 5)
            add_light('dusk_fill', 'AREA', 450, (.53, .60, 1), (5, -3, 7), 7)
            add_light('dusk_rim', 'AREA', 1000, (1, .45, .23), (2, 5, 8), 4)
        else:
            bg.inputs[0].default_value = (.18, .18, .18, 1)
            bg.inputs[1].default_value = .7
            scene.view_settings.exposure = .7
            gbs.inputs['Base Color'].default_value = (.18, .18, .18, 1)
            add_light('studio_key', 'AREA', 1200, (1, 1, 1), (-5, -7, 9), 6)
            add_light('studio_fill', 'AREA', 800, (1, 1, 1), (6, -3, 7), 7)
            add_light('studio_back', 'AREA', 1100, (1, 1, 1), (2, 5, 8), 5)
    yaw = next(sp for sp in CONFIG['specs'] if sp[0] == 5)[7]
    records = []
    for light in args.lights:
        setup(light)
        for view in args.views:
            if view == 'game':
                # the stage camera: look point 8.4 m in front of the hut, camera 13.8 m behind it and 2.3 m up
                cam.location = Vector((0, -22.2, 3.9))
                look = Vector((0, -8.4, 1.6))
                cam.rotation_euler = (look-cam.location).to_track_quat('-Z', 'Y').to_euler()
            else:
                cam.location = close_target+ray*close_dist
                cam.rotation_euler = (close_target-cam.location).to_track_quat('-Z', 'Y').to_euler()
            for label, obs in groups.items():
                active = [o for o in obs if o.name in ('hut_5__'+label, 'straw_5__'+label)]
                for o in active:
                    o.hide_render = False
                    o.rotation_euler.z = yaw
                scene.render.filepath = os.path.join(args.out, f'hut_5-{label}-{light}-{view}.png')
                bpy.ops.render.render(write_still=True)
                for o in active:
                    o.hide_render = True
                    o.rotation_euler.z = 0
                print('[F2 review]', label, light, view, flush=True)
            records.append({'light': light, 'view': view, 'camera': list(cam.location), 'yaw': yaw})
    with open(os.path.join(args.out, 'cameras.json'), 'w') as f:
        json.dump(records, f, indent=2)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--review', action='store_true')
    ap.add_argument('--candidate')
    ap.add_argument('--live', default=os.path.join(ROOT, 'progress/tmp/hd-s1-huts/release/env_stage1_kit.png.glb'))
    ap.add_argument('--out')
    ap.add_argument('--samples', type=int, default=16)
    ap.add_argument('--size', type=int, nargs=2, default=(1200, 675))
    ap.add_argument('--lights', nargs='+', default=('dusk', 'studio'))
    ap.add_argument('--views', nargs='+', default=('close',))
    a = ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if a.review:
        review(a)
