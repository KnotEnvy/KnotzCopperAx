"""Anatomical humanoid sculpting on top of lib/sdf.py.

All shapes are authored for a reference 1.95 m heroic male (Brann) in Blender space
(Z up, facing -Y, +X = character's left) and remapped through `Frame` to any landmarks set
from lib/rig.landmarks(), so other humanoids (marauders, knights, ogres...) reuse them with
different proportions and a `style` dict:
    muscle     overall muscle mass multiplier (1 = athletic, 1.25 = barbarian)
    defin      definition strength of grooves / separations (0..1.5)
    fat        belly / softness (0..1)
    brow, jaw, scowl   head character controls (1 = default)
Every function appends ops to a Sculpt `S` and returns useful points (eye centres etc.).

Technique notes
- big masses first with generous blends (k 3-5 cm), then muscle slabs (k 1.5-3 cm), then carved
  separations (sub, k ~1 cm) and finally surface-projected details (veins, tendons, clavicles) via
  `surf_chain`, which projects a polyline onto the CURRENT surface so details never float or sink.
"""
import math
import numpy as np

from .sdf import (V, norm, basis, rot, axis_angle, Sphere, Ellipsoid, RoundCone, Capsule, RoundBox,
                  Torus, HalfSpace, Chain, Inter, Union, Diff, SymX, Offset, Shell, Displace)

REF = dict(pelvis_z=1.03, neck_z=1.60, shoulder_x=0.215, height=1.95, head_h=0.245)


class Frame:
    """Maps reference-body coordinates to the target proportions (torso region)."""

    def __init__(self, L):
        p = L["P"]
        self.L = L
        self.kx = p["shoulder_x"] / REF["shoulder_x"]
        self.kd = self.kx * 0.5 + 0.5 * (p["height"] / REF["height"])
        self.z0, self.z1 = p["pelvis_z"], p["neck_z"]
        self.kz = (self.z1 - self.z0) / (REF["neck_z"] - REF["pelvis_z"])

    def __call__(self, x, y, z):
        return V(x * self.kx, y * self.kd, self.z0 + (z - REF["pelvis_z"]) * self.kz)

    def r(self, rx, ry, rz):
        return V(rx * self.kx, ry * self.kd, rz * self.kz)

    def s(self, v):
        return v * (self.kx + self.kz) * 0.5


def E(S, T, c, r, M=None, k=0.02, mat=None, sym=False, sub=False):
    """Ellipsoid in torso-reference coordinates (optionally mirrored to both sides)."""
    prim = Ellipsoid(T(*c), T.r(*r), M)
    if sym:
        prim = SymX(prim)
    (S.sub if sub else S.add)(prim, k, mat)
    return prim


def resample(pts, r=None, step=0.008):
    """Densify a polyline (Catmull-Rom through the points) so projected chains hug curved surfaces."""
    P = np.array([V(p) for p in pts], float)
    if len(P) < 2:
        return P, r
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    n = max(2, int(math.ceil(seg.sum() / step)) + 1)
    Q = np.concatenate([P[:1] * 2 - P[1:2], P, P[-1:] * 2 - P[-2:-1]])
    out = []
    ts = np.linspace(0, len(P) - 1, n)
    for t in ts:
        i = min(int(t), len(P) - 2)
        u = t - i
        p0, p1, p2, p3 = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u +
                          (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    rr = None
    if r is not None and not np.isscalar(r):
        rr = list(np.interp(ts, np.arange(len(r)), r))
    elif r is not None:
        rr = r
    return np.array(out), rr


def groove(S, pts, r, cut, k=None, taper=1.6):
    """Carve a groove of depth `cut` along a polyline projected onto the current surface.
    Smooth subtraction deepens a cut by up to k/4, so k defaults to ~1.6 x cut."""
    if k is None:
        k = 1.6 * cut
    P, _ = resample(pts)
    P = S.project(P, offset=0.0)
    P, _ = resample(P, step=0.005)
    P = S.project(P, offset=0.0)
    N = S.grad(P)
    t = np.linspace(0.0, 1.0, len(P))
    fade = np.clip(np.sin(np.pi * t) * taper, 0.0, 1.0) if taper > 0 else np.ones_like(t)
    cuts = cut * fade
    P = P + N * (r - cuts + k * 0.2)[:, None]
    S.sub(Chain(list(P), r), k)
    return P


def surf_chain(S, pts, r, depth=0.0, k=0.003, mat=None, sub=False, sym=False):
    """Project a polyline onto the current surface, sink it by `depth`, add (or carve) a tube."""
    P, r = resample(pts, r)
    P = S.project(P, offset=-depth)
    P, r = resample(P, r, step=0.006)
    P = S.project(P, offset=-depth)
    if np.isscalar(r):
        r = [r] * len(P)
    prim = Chain(list(P), r)
    if sym:
        prim = SymX(prim)
    (S.sub if sub else S.add)(prim, k, mat)
    return P


# ============================================================================ TORSO / NECK
def torso(S, L, st):
    T = Frame(L)
    m = st.get("muscle", 1.0)
    df = st.get("defin", 1.0)
    fat = st.get("fat", 0.0)
    q = lambda v: v * (0.8 + 0.2 * m)        # muscle-scaled radius
    # --- core masses -------------------------------------------------------------------------
    E(S, T, (0, 0.012, 1.40), (q(0.172), 0.146, 0.21), k=0.0)                       # rib cage
    E(S, T, (0, 0.05, 1.47), (q(0.165), 0.112, 0.13), k=0.04)                    # upper back
    E(S, T, (0, -0.004, 1.19), (0.136 + 0.02 * fat, 0.108 + 0.03 * fat, 0.15), k=0.05)  # abdomen
    E(S, T, (0, 0.03, 1.12), (0.142, 0.095, 0.11), k=0.05)                          # waist / lower back
    E(S, T, (0, 0.016, 1.003), (0.163, 0.118, 0.108), k=0.05)                       # pelvis
    E(S, T, (0.07, 0.086, 0.958), (0.086, 0.07, 0.100), M=rot(0, -8, 0), k=0.035, sym=True)  # glutes
    E(S, T, (0.10, 0.06, 1.02), (0.06, 0.06, 0.07), k=0.04, sym=True)               # glute medius
    # --- lats (V-taper) + rear armpit ---------------------------------------------------------
    S.add(SymX(RoundCone(T(0.152, 0.048, 1.455), T(0.088, 0.06, 1.165), T.s(q(0.082)), T.s(0.036),
                         squash=(1.2, 0.74))), 0.04)
    S.add(SymX(RoundCone(T(0.135, 0.075, 1.47), T(0.195, 0.04, 1.505), T.s(q(0.044)), T.s(0.04))), 0.03)
    # --- trapezius -----------------------------------------------------------------------------
    S.add(SymX(RoundCone(T(0.034, 0.05, 1.70), T(0.18, 0.026, 1.598), T.s(q(0.052)), T.s(0.044),
                         squash=(1.0, 0.72), ref=(0, 0, 1))), 0.05)
    E(S, T, (0.078, 0.046, 1.648), (q(0.062), 0.046, 0.05), M=rot(0, -18, 0), k=0.04, sym=True)  # upper-trap slope
    E(S, T, (0, 0.096, 1.45), (q(0.11), 0.042, 0.155), k=0.045)                     # mid/lower traps
    # erectors + soft spinal groove
    S.add(SymX(RoundCone(T(0.034, 0.108, 1.30), T(0.038, 0.10, 1.06), T.s(0.032), T.s(0.036))), 0.035)
    # --- pectorals: squarish slabs, top tilted back, outer edge rising to the armpit ------------
    # dome: big ellipsoid whose front cap protrudes, clipped by a rising plane = defined lower border
    pec = Inter(Ellipsoid(T(0.072, -0.052, 1.445), T.r(q(0.098), 0.108, 0.105), rot(0, 0, 12)),
                HalfSpace(T(0, 0, 1.372), V(0.406, 0, -1.0)), k=0.014)
    S.add(SymX(pec, 0.016), 0.03)
    S.add(SymX(RoundCone(T(0.12, -0.098, 1.475), T(0.195, -0.048, 1.515), T.s(q(0.035)), T.s(0.033))), 0.022)
    # --- abdominal wall: one rectus slab, carved into blocks -----------------------------------
    S.add(Ellipsoid(T(0, -0.086, 1.20), T.r(0.082, 0.032, 0.165)), 0.05)
    for i, z in enumerate((1.31, 1.243, 1.176)):
        S.add(SymX(Ellipsoid(T(0.039, -0.112 + 0.002 * i, z), T.r(0.034 - 0.0015 * i, 0.012, 0.03))), 0.02)
    S.add(SymX(Ellipsoid(T(0.035, -0.106, 1.095), T.r(0.034, 0.013, 0.048))), 0.025)
    # --- obliques + iliac crest V ---------------------------------------------------------------
    E(S, T, (0.124, -0.034, 1.14), (0.042, 0.072, 0.085), M=rot(0, 0, 14), k=0.035, sym=True)
    S.add(SymX(RoundCone(T(0.142, -0.03, 1.085), T(0.045, -0.106, 0.975), T.s(0.024), T.s(0.016))), 0.025)
    # --- neck ---------------------------------------------------------------------------------
    nb, hb = L["neck"], L["head"]
    nr = st.get("neck", 1.0)
    S.add(RoundCone(nb + V(0, 0.004, -0.03), hb + V(0, 0.016, 0.012), 0.086 * m ** 0.5 * nr, 0.062 * nr,
                    squash=(0.88, 1.08)), 0.045)
    for sx in (1, -1):   # sternocleidomastoid (soft: reads as mass, not tubes)
        S.add(Capsule(hb + V(sx * 0.05, 0.022, 0.03), T(sx * 0.024, -0.07, 1.592), 0.0135), 0.03)
    S.add(Sphere(hb + V(0, -0.044, -0.035), 0.0095), 0.016)                           # larynx
    # nipples (subtle) + navel
    S.add(SymX(Sphere(T(0.098, -0.141, 1.422), 0.0055)), 0.006)
    S.sub(Ellipsoid(T(0, -0.13, 1.162), (0.0065, 0.01, 0.0095)), 0.007)
    return T


def torso_details(S, L, st):
    """Surface-projected details (call after arms/neck exist)."""
    T = Frame(L)
    df = st.get("defin", 1.0)
    groove(S, [T(0, 0.2, 1.40), T(0, 0.2, 1.25), T(0, 0.2, 1.06)], 0.012, 0.003 * df)             # spine
    groove(S, [T(0, -0.2, 1.52), T(0, -0.2, 1.46), T(0, -0.2, 1.385)], 0.01, 0.0022 * df)         # sternum
    groove(S, [T(0, -0.2, 1.355), T(0, -0.2, 1.2), T(0, -0.2, 1.05)], 0.005, 0.0016 * df)         # linea alba
    for z in (1.277, 1.21, 1.143):
        groove(S, [T(-0.07, -0.2, z + 0.007), T(-0.035, -0.2, z + 0.002), T(0, -0.2, z), T(0.035, -0.2, z + 0.002),
                   T(0.07, -0.2, z + 0.007)], 0.004, 0.0013 * df)
    for sx in (1, -1):
        groove(S, [T(sx * 0.025, -0.2, 1.39), T(sx * 0.09, -0.2, 1.378), T(sx * 0.15, -0.15, 1.405)], 0.007,
               0.0032 * df)                                                         # under-pec line
        groove(S, [T(sx * 0.135, -0.2, 1.06), T(sx * 0.09, -0.2, 1.01), T(sx * 0.05, -0.2, 0.968)], 0.006,
               0.0022 * df)                                                         # iliac V
        for i, z in enumerate((1.40, 1.358, 1.318)):                             # serratus fingers
            c = T(sx * (0.158 - 0.006 * i), -0.07 + 0.004 * i, z)
            surf_chain(S, [c + V(sx * 0.012, 0.012, 0.006), c - V(sx * 0.012, 0.012, 0.006)], 0.0085,
                       depth=0.0068, k=0.006)


# ============================================================================ ARMS
def _limb_frame(a_pt, b_pt, sx):
    a = norm(b_pt - a_pt)
    fwd = V(0, -1, 0)
    f = norm(fwd - a * np.dot(fwd, a))
    up = norm(np.cross(f, a)) * sx
    if up[2] < 0:
        up = -up
    return a, f, up


def arm(S, L, side, st):
    m = st.get("muscle", 1.0)
    df = st.get("defin", 1.0)
    sx = 1 if side == "L" else -1
    sh, el, wr = L["shoulder_" + side], L["elbow_" + side], L["wrist_" + side]
    a, f, up = _limb_frame(sh, el, sx)
    Lu = np.linalg.norm(el - sh)
    at = lambda t, ff=0.0, uu=0.0: sh + a * (t * Lu) + f * ff + up * uu
    M = np.stack([a, f, up], axis=1)
    q = lambda v: v * (0.78 + 0.22 * m)
    # humerus core
    S.add(RoundCone(at(-0.02), el, q(0.056), 0.046), 0.03)
    # deltoid: 3 heads + cap
    S.add(Ellipsoid(at(0.14, 0.0, 0.024), (0.10, q(0.072), q(0.066)), M), 0.03)
    S.add(Ellipsoid(at(0.11, -0.034, 0.012), (0.085, q(0.05), q(0.054)), M), 0.025)
    S.add(Ellipsoid(at(0.13, 0.038, 0.012), (0.085, q(0.05), q(0.054)), M), 0.025)
    S.add(Ellipsoid(at(0.04, 0.0, 0.032), (0.055, q(0.065), 0.05), M), 0.03)
    ins = [at(0.36, -0.09, 0.0), at(0.43, -0.03, 0.06), at(0.40, 0.05, 0.06), at(0.33, 0.09, 0.0)]
    # biceps (front), triceps (back, horseshoe), brachialis (outer, near elbow)
    S.add(Ellipsoid(at(0.56, -q(0.034), -0.004), (0.14, q(0.043), q(0.042)), M), 0.022)
    S.add(Ellipsoid(at(0.42, q(0.036), 0.004), (0.17, q(0.042), q(0.046)), M), 0.025)
    S.add(Ellipsoid(at(0.35, q(0.04), 0.026), (0.11, 0.03, 0.032), M), 0.02)
    S.add(Ellipsoid(at(0.74, -0.004, 0.034), (0.085, 0.03, 0.028), M), 0.02)
    info_grooves = [(ins, 0.008, 0.0022 * df), ([at(0.42, -0.006, 0.08), at(0.62, -0.004, 0.08), at(0.80, 0.0, 0.07)],
                                                0.005, 0.0018 * df)]
    # elbow (olecranon)
    S.add(Sphere(el + f * 0.03 + up * 0.004, 0.024), 0.022)
    # --- forearm (pronated: section wider along thumb axis)
    b, fb, ub = _limb_frame(el, wr, sx)
    Lf = np.linalg.norm(wr - el)
    atf = lambda t, ff=0.0, uu=0.0: el + b * (t * Lf) + fb * ff + ub * uu
    Mf = np.stack([b, fb, ub], axis=1)
    S.add(RoundCone(el, wr, q(0.056), 0.033, squash=(1.18, 0.8)), 0.03)
    S.add(Ellipsoid(atf(0.27, -0.012, 0.018), (0.15, q(0.058), q(0.046)), Mf), 0.03)
    S.add(Ellipsoid(atf(0.30, 0.02, -0.014), (0.16, q(0.05), q(0.044)), Mf), 0.03)
    S.add(Ellipsoid(atf(0.12, -0.03, 0.022), (0.11, 0.034, 0.031), Mf), 0.03)
    return dict(forearm_axis=b, forearm_f=fb, forearm_u=ub, at=at, atf=atf, grooves=info_grooves)


def arm_details(S, L, side, st, info):
    at, atf = info["at"], info["atf"]
    for pts, r, cut in info["grooves"]:
        groove(S, pts, r, cut)
    # veins: meandering, barely raised
    surf_chain(S, [atf(0.98, -0.02, 0.02), atf(0.8, -0.012, 0.03), atf(0.62, -0.022, 0.04),
                   atf(0.42, -0.018, 0.045), atf(0.22, -0.034, 0.04)], 0.0022, depth=0.0013, k=0.0015)
    surf_chain(S, [at(0.95, -0.05, -0.01), at(0.78, -0.07, -0.006), at(0.6, -0.08, 0.0), at(0.42, -0.07, 0.01)],
               0.002, depth=0.0012, k=0.0015)


# ============================================================================ HANDS
FINGERS = {  # b offset along thumb axis, a = knuckle distance from wrist, segment lengths, joint radii
    "index": (0.0292, 0.098, (0.044, 0.026, 0.021), (0.0112, 0.0104, 0.0094, 0.0081)),
    "middle": (0.0096, 0.101, (0.047, 0.029, 0.022), (0.0115, 0.0107, 0.0096, 0.0083)),
    "ring": (-0.0106, 0.098, (0.045, 0.027, 0.021), (0.011, 0.0102, 0.0092, 0.0079)),
    "little": (-0.0292, 0.090, (0.035, 0.021, 0.019), (0.0098, 0.009, 0.0082, 0.0071)),
}
RELAXED = {"index": (18, 32, 16, 3), "middle": (22, 38, 18, 0), "ring": (26, 42, 20, -3), "little": (30, 46, 22, -7)}


def _wrap_joints(mcp, C, Rw, lens):
    """(a,c) plane: first phalanx reaches the wrap circle on its distal side, the rest walk around it."""
    mcp = np.asarray(mcp, float)
    C = np.asarray(C, float)
    l1 = lens[0]
    sol = None
    for deg in np.linspace(-10, 180, 1901):
        th = math.radians(deg)
        p = mcp + l1 * np.array([math.cos(th), math.sin(th)])
        if np.linalg.norm(p - C) <= Rw:
            sol = mcp + l1 * np.array([math.cos(math.radians(deg - 0.1)), math.sin(math.radians(deg - 0.1))])
            break
    if sol is None:   # unreachable: aim at the circle's distal tangent
        sol = C + Rw * norm(mcp - C + np.array([Rw, 0]))
    pts = [mcp, sol]
    ang = math.atan2(sol[1] - C[1], sol[0] - C[0])
    for l in lens[1:]:
        ang += 2 * math.asin(min(0.999, l / (2 * Rw)))
        pts.append(C + Rw * np.array([math.cos(ang), math.sin(ang)]))
    return pts


def hand(S, L, side, pose="relaxed", st=None, grip_r=0.0165):
    """Hand with 4 fingers + thumb. pose: 'relaxed' | 'grip' (power grip around the socket_hand axis)."""
    st = st or {}
    sc = L["P"]["hand"] / 0.20
    W = L["wrist_" + side]
    h, t, n = L["hand_h_" + side], L["hand_t_" + side], L["hand_n_" + side]
    P = lambda a, b, c: W + h * (a * sc) + t * (b * sc) + n * (c * sc)
    M = np.stack([h, t, n], axis=1)
    info = {"nails": [], "fingers": {}}
    # palm, heel, thenar, hypothenar, dorsum
    S.add(RoundBox(P(0.056, 0.0, 0.0015), V(0.046, 0.043, 0.0135) * sc, M, r=0.012 * sc), 0.012)
    S.add(Ellipsoid(P(0.016, 0.0, 0.0), V(0.028, 0.035, 0.017) * sc, M), 0.016)
    S.add(Ellipsoid(P(0.040, 0.027, 0.012), V(0.031, 0.018, 0.016) * sc, basis(h * 0.8 + t * 0.6, n)), 0.012)
    S.add(Ellipsoid(P(0.050, -0.034, 0.010), V(0.037, 0.013, 0.013) * sc, M), 0.012)
    S.add(Ellipsoid(P(0.062, 0.0, -0.007), V(0.046, 0.039, 0.0085) * sc, M), 0.012)
    grip_c = None
    if pose == "grip":
        g = L["grip_" + side]
        grip_c = (float(np.dot(g - W, h)) / sc, float(np.dot(g - W, n)) / sc)
    for nm, (b0, a0, lens, rads) in FINGERS.items():
        mcp_ac = (a0, -0.003)
        if pose == "grip":
            Rw = (grip_r / sc) + rads[1] * 1.02
            pts2 = _wrap_joints(mcp_ac, grip_c, Rw, lens)
            pts = [P(p[0], b0 * (1 - 0.05 * i), p[1]) for i, p in enumerate(pts2)]
        else:
            fm, fp, fd, spread = RELAXED[nm]
            ang = 0.0
            cur = np.array(mcp_ac, float)
            bdir = math.radians(spread)
            pts = [P(cur[0], b0, cur[1])]
            bb = b0
            for l, fl in zip(lens, (fm, fp, fd)):
                ang += math.radians(fl)
                step = np.array([math.cos(ang), math.sin(ang)]) * l
                cur = cur + step * math.cos(bdir)
                bb += l * math.sin(bdir)
                pts.append(P(cur[0], bb, cur[1]))
        r = [x * sc for x in rads]
        S.add(Chain(pts, r), 0.003)
        S.add(Sphere(pts[0] + h * 0.002 * sc - n * 0.0025 * sc, rads[0] * 0.92 * sc), 0.006)   # knuckle
        info["fingers"][nm] = pts
        # fingernail on the distal phalanx (dorsal side)
        dd = norm(pts[3] - pts[2])
        nd = norm(np.cross(t, dd))
        if np.dot(nd, -n) + 0.5 * np.dot(nd, -dd) < 0 and pose != "grip":
            nd = -nd
        if pose == "grip":
            # dorsal side of a curled distal segment = away from the grip centre
            gc = W + h * (grip_c[0] * sc) + n * (grip_c[1] * sc)
            mid = (pts[2] + pts[3]) * 0.5
            outv = mid - gc
            outv = outv - t * np.dot(outv, t)
            nd = norm(outv - dd * np.dot(outv, dd))
        nc = pts[2] + dd * (lens[2] * sc * 0.62) + nd * (rads[3] * sc * 0.80)
        S.add(Ellipsoid(nc, V(0.0088, 0.0066, 0.0021) * sc * (rads[3] / 0.0074), basis(dd, t)), 0.0016, mat="nail")
        info["nails"].append(nc)
    # thumb
    if pose == "grip":
        tj = [P(0.020, 0.027, 0.011), P(0.050, 0.047, 0.033), P(0.064, 0.041, 0.060), P(0.081, 0.031, 0.075)]
    else:
        tj = [P(0.020, 0.029, 0.009), P(0.055, 0.051, 0.021), P(0.083, 0.062, 0.024), P(0.106, 0.065, 0.022)]
    S.add(Chain(tj, [0.0142 * sc, 0.0124 * sc, 0.0112 * sc, 0.0094 * sc]), 0.006)
    S.add(Ellipsoid(tj[0] + (tj[1] - tj[0]) * 0.55 + n * 0.004, V(0.025, 0.015, 0.014) * sc,
                    basis(tj[1] - tj[0], n)), 0.01)
    dd = norm(tj[3] - tj[2])
    if pose == "grip":
        gc = W + h * (grip_c[0] * sc) + n * (grip_c[1] * sc)
        outv = (tj[2] + tj[3]) * 0.5 - gc
        nd = norm(outv - dd * np.dot(outv, dd))
    else:
        nd = norm(-n - dd * np.dot(-n, dd))
    nc = tj[2] + dd * 0.017 * sc + nd * 0.0074 * sc
    S.add(Ellipsoid(nc, V(0.0098, 0.0078, 0.0022) * sc, basis(dd, np.cross(nd, dd))), 0.0016, mat="nail")
    info["nails"].append(nc)
    info["thumb"] = tj
    if pose == "grip":
        g = L["grip_" + side]
        S.sub(Capsule(g - t * 0.09, g + t * 0.09, grip_r * 0.97), 0.0015)
    return info


def hand_details(S, L, side):
    sc = L["P"]["hand"] / 0.20
    W = L["wrist_" + side]
    h, t, n = L["hand_h_" + side], L["hand_t_" + side], L["hand_n_" + side]
    P = lambda a, b, c: W + h * (a * sc) + t * (b * sc) + n * (c * sc)
    for nm in ("index", "middle", "ring", "little"):     # extensor tendons: only near the knuckles
        b0, a0 = FINGERS[nm][0], FINGERS[nm][1]
        surf_chain(S, [P(a0 - 0.045, b0 * 0.8, -0.02), P(a0 - 0.012, b0, -0.02)],
                   0.0018 * sc, depth=0.0016, k=0.0012)


# ============================================================================ LEGS
def leg(S, L, side, st):
    m = st.get("muscle", 1.0)
    df = st.get("defin", 1.0)
    sx = 1 if side == "L" else -1
    hp, kn, an = L["hip_" + side], L["knee_" + side], L["ankle_" + side]
    a = norm(kn - hp)
    fwd = V(0, -1, 0)
    f = norm(fwd - a * np.dot(fwd, a))
    lat = norm(np.cross(a, f))
    if lat[0] * sx < 0:
        lat = -lat
    Lt = np.linalg.norm(kn - hp)
    at = lambda t, ff=0.0, ll=0.0: hp + a * (t * Lt) + f * ff + lat * ll
    M = np.stack([a, f, lat], axis=1)
    q = lambda v: v * (0.78 + 0.22 * m)
    # thigh core + quads + hamstrings + adductors
    S.add(RoundCone(at(-0.06, 0.0, 0.014), kn + a * -0.02, q(0.106), 0.064), 0.05)
    S.add(Ellipsoid(at(0.45, -0.02, q(0.056)), (0.26, q(0.07), q(0.062)), M), 0.035)       # vastus lateralis
    S.add(Ellipsoid(at(0.80, -0.035, -q(0.04)), (0.125, q(0.054), q(0.054)), M), 0.03)       # vastus medialis
    S.add(Ellipsoid(at(0.42, -q(0.052), 0.0), (0.27, q(0.048), q(0.052)), M), 0.035)       # rectus femoris
    S.add(Ellipsoid(at(0.24, 0.012, -q(0.056)), (0.22, 0.062, q(0.055)), M), 0.04)          # adductors
    S.add(Ellipsoid(at(0.52, q(0.055), 0.0), (0.28, q(0.056), q(0.058)), M), 0.04)         # hamstrings
    # knee: patella + condyles
    S.add(Ellipsoid(kn + f * 0.048 + a * -0.012, (0.026, 0.018, 0.031), basis(a, f)), 0.016)
    S.add(Sphere(kn + lat * 0.032 + f * 0.012, 0.036), 0.03)
    S.add(Sphere(kn - lat * 0.032 + f * 0.012, 0.038), 0.03)
    # shin + calf
    b = norm(an - kn)
    fb = norm(fwd - b * np.dot(fwd, b))
    latb = norm(np.cross(b, fb))
    if latb[0] * sx < 0:
        latb = -latb
    Ls = np.linalg.norm(an - kn)
    ats = lambda t, ff=0.0, ll=0.0: kn + b * (t * Ls) + fb * ff + latb * ll
    Ms = np.stack([b, fb, latb], axis=1)
    S.add(RoundCone(kn, an, 0.056, 0.038), 0.03)
    S.add(Ellipsoid(ats(0.30, 0.040, -0.02), (0.14, q(0.048), q(0.04)), Ms), 0.03)          # gastroc medial
    S.add(Ellipsoid(ats(0.27, 0.037, 0.022), (0.13, q(0.042), q(0.036)), Ms), 0.03)         # gastroc lateral
    S.add(Ellipsoid(ats(0.25, -0.028, 0.022), (0.19, 0.026, 0.024), Ms), 0.03)              # tibialis
    groove(S, [at(0.22, 0.2, 0.05), at(0.52, 0.2, 0.05), at(0.84, 0.2, 0.034)], 0.007, 0.0022 * df)
    groove(S, [at(0.35, 0.2, -0.05), at(0.6, 0.2, -0.05), at(0.84, 0.2, -0.04)], 0.006, 0.0018 * df)
    return dict(ats=ats, b=b, fb=fb, latb=latb, Ls=Ls, at=at)


def foot(S, L, side):
    an, ball, toe = L["ankle_" + side], L["ball_" + side], L["toe_" + side]
    S.add(RoundCone(an, an + V(0, 0.035, -0.06), 0.036, 0.032), 0.02)
    S.add(RoundCone(an + V(0, 0.0, -0.045), ball, 0.032, 0.024, squash=(1.0, 1.35), ref=(0, 0, 1)), 0.02)
    S.add(RoundCone(ball, toe, 0.024, 0.018, squash=(1.0, 1.5), ref=(0, 0, 1)), 0.01)


# ============================================================================ HEAD
class HeadFrame:
    def __init__(self, L):
        p = L["P"]
        self.s = p["head_h"] / REF["head_h"]
        self.c = V(0, 0.012, p["height"] - 0.102 * self.s)

    def __call__(self, x, y, z):
        return self.c + V(x, y, z) * self.s

    def r(self, *r):
        return V(*r) * self.s


def head(S, L, st):
    """Characterful heroic male head. Returns dict with eye centres/radius."""
    H = HeadFrame(L)
    s = H.s
    brow = st.get("brow", 1.0)
    jaw = st.get("jaw", 1.0)
    scowl = st.get("scowl", 1.0)
    # cranium (broad, rounded), occiput, forehead plane
    S.add(Ellipsoid(H(0, 0.006, -0.004), H.r(0.080, 0.100, 0.100)), 0.03)
    S.add(Ellipsoid(H(0, 0.012, 0.03), H.r(0.079, 0.092, 0.072)), 0.03)
    S.add(Ellipsoid(H(0, 0.052, -0.035), H.r(0.068, 0.058, 0.07)), 0.03)
    S.add(Ellipsoid(H(0, -0.058, 0.026), H.r(0.066, 0.034, 0.05)), 0.03)
    # midface, lower face, jaw
    S.add(Ellipsoid(H(0, -0.054, -0.052), H.r(0.058, 0.046, 0.062)), 0.028)
    S.add(Ellipsoid(H(0, -0.047, -0.098), H.r(0.043 * jaw, 0.044, 0.042)), 0.03)
    for sx in (1, -1):
        S.add(Chain([H(sx * 0.054 * jaw, 0.004, -0.108), H(sx * 0.043 * jaw, -0.048, -0.125),
                     H(sx * 0.02, -0.081, -0.135)], [0.0125 * s, 0.013 * s, 0.0145 * s]), 0.018)
        S.add(RoundCone(H(sx * 0.062, 0.016, -0.058), H(sx * 0.054 * jaw, 0.004, -0.108), 0.013 * s, 0.0125 * s), 0.02)
        S.add(Ellipsoid(H(sx * 0.052 * jaw, -0.018, -0.086), H.r(0.01, 0.019, 0.026)), 0.02)   # masseter
    S.add(RoundBox(H(0, -0.084, -0.13), H.r(0.022, 0.0125, 0.015), r=0.0115 * s), 0.013)       # square chin
    S.sub(Capsule(H(0, -0.0985, -0.128), H(0, -0.0985, -0.137), 0.0018 * s), 0.004 * s)       # cleft
    # cheekbones + zygomatic arch + soft temple
    for sx in (1, -1):
        S.add(Ellipsoid(H(sx * 0.049, -0.068, -0.027), H.r(0.022, 0.016, 0.0145), rot(0, 0, sx * 25)), 0.016)
        S.add(RoundCone(H(sx * 0.056, -0.058, -0.025), H(sx * 0.07, -0.01, -0.033), 0.008 * s, 0.006 * s), 0.016)
        S.sub(Ellipsoid(H(sx * 0.086, -0.036, 0.016), H.r(0.008, 0.02, 0.02)), 0.02)
    # muzzle
    S.add(Ellipsoid(H(0, -0.08, -0.098), H.r(0.031, 0.021, 0.025)), 0.016)
    # brow ridge (heavy) + glabella
    by = 0.004 * (brow - 1)
    S.add(Chain([H(-0.058, -0.072, 0.003), H(-0.031, -0.092 - by, -0.001), H(0, -0.094 - by, -0.005),
                 H(0.031, -0.092 - by, -0.001), H(0.058, -0.072, 0.003)],
                [0.009 * s, 0.0125 * s * brow, 0.011 * s, 0.0125 * s * brow, 0.009 * s]), 0.013)
    S.add(Sphere(H(0, -0.096, -0.01), 0.0085 * s), 0.01)
    # --- eyes: deep-set under the brow, hooded
    eye_r = 0.0122 * s
    eyes = []
    for sx in (1, -1):
        ec = H(sx * 0.0325, -0.0665, -0.024)
        S.sub(Ellipsoid(H(sx * 0.0325, -0.078, -0.023), H.r(0.0175, 0.014, 0.0125)), 0.009 * s)
        S.add(Sphere(ec, eye_r), 0.0, mat="eye")
        eyes.append(ec)
    for sx, ec in zip((1, -1), eyes):
        tilt = 9.0 * scowl
        nU = rot(-14, sx * -tilt, 0) @ V(0, 0, -1)
        S.add(Inter(Sphere(ec, eye_r + 0.0018 * s), HalfSpace(ec + V(0, 0, -0.0006 * s), nU)), 0.001)
        S.add(Inter(Sphere(ec + V(0, -0.0008, 0.0022) * s, eye_r + 0.0036 * s),
                    HalfSpace(ec + V(0, 0, 0.0048 * s), nU)), 0.0028)
        nD = rot(12, 0, 0) @ V(0, 0, 1)
        S.add(Inter(Sphere(ec, eye_r + 0.0015 * s), HalfSpace(ec + V(0, 0, -0.0052 * s), nD)), 0.001)
        S.add(Ellipsoid(ec + V(0, -0.0065, -0.0125) * s, H.r(0.012, 0.005, 0.0042)), 0.006)
        S.add(Sphere(ec + V(sx * 0.0132, 0.0015, -0.0005) * s, 0.0042 * s), 0.004)
    # --- nose (strong, slightly broken bridge)
    S.add(RoundCone(H(0, -0.090, -0.013), H(0, -0.109, -0.064), 0.0082 * s, 0.0104 * s), 0.009)
    S.add(Sphere(H(0.0015, -0.098, -0.032), 0.0072 * s), 0.008)
    S.add(Sphere(H(0, -0.1085, -0.0715), 0.0124 * s), 0.006)
    for sx in (1, -1):
        S.add(Sphere(H(sx * 0.0152, -0.0965, -0.0772), 0.0098 * s), 0.005)
        S.add(Ellipsoid(H(sx * 0.011, -0.094, -0.05), H.r(0.007, 0.012, 0.018)), 0.008)
    for sx in (1, -1):
        S.sub(Ellipsoid(H(sx * 0.0085, -0.0985, -0.0872), H.r(0.0042, 0.006, 0.0028), rot(-15, 0, sx * 20)), 0.0018)
        S.sub(Capsule(H(sx * 0.0212, -0.1008, -0.071), H(sx * 0.0225, -0.0985, -0.083), 0.001 * s), 0.0022 * s)
    # nasolabial folds: soft mass + gentle crease
    for sx in (1, -1):
        S.add(RoundCone(H(sx * 0.026, -0.092, -0.074), H(sx * 0.031, -0.084, -0.104), 0.0075 * s, 0.0062 * s), 0.013)
    # --- mouth: fuller lips, line, philtrum, sulcus
    S.add(Chain([H(-0.0235, -0.0905, -0.1012), H(-0.012, -0.0988, -0.099), H(0, -0.1012, -0.098),
                 H(0.012, -0.0988, -0.099), H(0.0235, -0.0905, -0.1012)],
                [0.0028 * s, 0.0046 * s, 0.0047 * s, 0.0046 * s, 0.0028 * s]), 0.004)
    S.add(Chain([H(-0.019, -0.0905, -0.1058), H(-0.008, -0.0968, -0.1077), H(0, -0.0982, -0.108),
                 H(0.008, -0.0968, -0.1077), H(0.019, -0.0905, -0.1058)],
                [0.003 * s, 0.0054 * s, 0.0057 * s, 0.0054 * s, 0.003 * s]), 0.004)
    S.sub(Chain([H(-0.0255, -0.0915, -0.1034), H(-0.012, -0.1018, -0.1027), H(0, -0.1048, -0.1025),
                 H(0.012, -0.1018, -0.1027), H(0.0255, -0.0915, -0.1034)], 0.00095 * s), 0.001 * s)
    for sx in (1, -1):
        S.add(Capsule(H(sx * 0.004, -0.1008, -0.0878), H(sx * 0.0045, -0.1018, -0.0962), 0.0016 * s), 0.003)
        S.add(Sphere(H(sx * 0.0265, -0.0895, -0.104), 0.0042 * s), 0.005)
    S.sub(Chain([H(-0.014, -0.0975, -0.1165), H(0, -0.1, -0.1158), H(0.014, -0.0975, -0.1165)], 0.0035 * s), 0.008 * s)
    # --- ears
    for sx in (1, -1):
        ear_c = H(sx * 0.079, 0.013, -0.032)
        Mear = rot(-14, 0, sx * -12)
        S.add(Ellipsoid(ear_c, H.r(0.011, 0.02, 0.031), Mear), 0.004)
        S.add(Torus(ear_c + V(sx * 0.003, 0, 0.002) * s, 0.0165 * s, 0.0036 * s,
                    basis(V(sx * 1, 0, 0), V(0, 0, 1))[:, [1, 2, 0]]), 0.002)
        S.sub(Ellipsoid(ear_c + V(sx * 0.008, -0.002, -0.004) * s, H.r(0.005, 0.011, 0.014), Mear), 0.003)
        S.add(Sphere(ear_c + V(sx * 0.001, -0.002, -0.028) * s, 0.0068 * s), 0.004)
    return dict(H=H, eyes=eyes, eye_r=eye_r)


def eyebrows(S, H, sx_list=(1, -1), scowl=1.0, thick=1.0):
    """Sculpted hair-mass brows on the brow ridge (material 'brow'): thick at the head, tapering."""
    out = []
    for sx in sx_list:
        raw = np.array([H(sx * 0.008, -0.103, -0.006 - 0.002 * scowl), H(sx * 0.02, -0.103, 0.0),
                        H(sx * 0.034, -0.099, 0.006), H(sx * 0.047, -0.091, 0.008), H(sx * 0.059, -0.078, 0.006)])
        pts = S.project(raw, offset=-0.0006)
        rr = np.array([0.0036, 0.0044, 0.0041, 0.0032, 0.0018]) * thick * H.s
        S.add(Chain(list(pts), list(rr), squash=(0.55, 1.0), ref=(0, -1, 0)), 0.0012, mat="brow")
        out.append(pts)
    return out
