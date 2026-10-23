"""Select-screen giant skeletal hand, C2 r11: SCULPTED (SDF bones -> hi-poly -> decimated game mesh -> baked maps).

Every earlier hand was either fused clay (smooth-union SDF, C1 r5-r8) or loose numpy parts (C1 r9 - C2 r10: "a ring of
separate pale posts around a pile of loose pebbles", "polished grey marble"). This one is built like the enemy skeletons
(blender/lib sdf + pipeline): each bone is its own anatomical SDF primitive - a waisted, D-sectioned shaft with flared ends,
palmar tubercles at the base and a bicondylar head (metacarpals: one big rounded head) - and the bones are HARD-unioned
where they meet, so every joint is a tight crease (no gap, no smooth blob). Carpals = 8 rounded blocks pressed into one
compact block with a carpal-tunnel groove; radius + ulna run down at a low angle toward the camera into the barrow heap.
Real geometry for the big cracks and chips; fine pores/hairline cracks come from a node-side bump in the normal bake.

Frame = the JS/glTF frame select3d.js expects (hand units, Y up, +Z toward the camera, RIGHT hand, thumb on +X; the hero
stands on the palm at y = TOP around (0, 0.09)). The Blender meshes are built in that frame and exported with
export_yup=False, so no axis conversion happens anywhere.

  Slot-free shape preview (bundled python, no Blender slot):
    <blender>/5.2/python/bin/python3.13 blender/build_ui_hand_sculpt.py --preview [out.glb] [--h 0.01]
    -> vertex-coloured GLB (AO from the SDF) for ?handglb=<url> in the real select screen
  Release (Blender):
    node tools/blender-run.mjs --owner ui-flow --what "ui hand sculpt" -- -b --factory-startup -P blender/build_ui_hand_sculpt.py -- [--fast]
    -> public/assets/models/ui_skeletal_hand.glb (albedo / normal / ORM, <= 35k tris), report blender/out/ui_hand_sculpt_report.json
"""
import os
import sys
import math
import time
import json
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)

import numpy as np

try:
    import bpy  # noqa: F401
    HAVE_BPY = True
except ImportError:
    HAVE_BPY = False

from lib import sdf
from lib.sdf import V, norm, Sculpt, Ellipsoid, RoundBox, RoundCone, Chain, Displace, Prim, Union

OUT_GLB = os.path.join(ROOT, "public", "assets", "models", "ui_skeletal_hand.glb")
OUT_TEX = os.path.join(ROOT, "progress", "tmp", "hands_r11", "tex")
REPORT = os.path.join(HERE, "out", "ui_hand_sculpt_report.json")

TOP = 1.216            # palm top surface under the hero's feet (select3d: PALM_Y / HAND_SCALE - HAND_DROP / HAND_SCALE)
HERO = (-0.035, 0.09)  # hero foot centre (x, z) in hand space (all three hands, within a few cm)
K_JOINT = 0.004        # bone-to-bone union: a tight crease, never a blob
TRIS = 34000

UP = V(0, 1, 0)
JOINTS = []            # (centre, radius) of every articulation: stains / grime in the painter
TIPS = []              # distal tips: soot
BIG = []               # (name, Bone) bones big enough for real cracks / chips


def sst(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def rot_about(v, axis, ang):
    axis = norm(axis)
    return v * math.cos(ang) + np.cross(axis, v) * math.sin(ang) + axis * float(np.dot(axis, v)) * (1 - math.cos(ang))


# ----------------------------------------------------------------------------------------------------------- bone prim
class Bone(Prim):
    """Long bone from a (proximal joint) to b (distal joint).
    Section: ellipse, lateral half-axis lat(t)*r(t), palmar/dorsal half-axis r(t) (palmar side squashed by `palm` -> D shape).
    r(t): rA at the base, waisted shaft rS, rB at the head, blended over the first fa / last fb of the length.
    capA / capB scale the rounded end caps along the axis (small = flat articular base). bow = dorsal bow (fraction of L).
    pref = palmar reference direction (orthogonalised to the axis)."""

    def __init__(self, a, b, rA, rS, rB, pref=(0, 1, 0), lat=(1.0, 1.0, 1.0), palm=1.0, bow=0.0, fa=0.32, fb=0.32,
                 capA=1.0, capB=1.0, twist=0.0):
        self.a, self.b = V(a), V(b)
        d = self.b - self.a
        self.L = float(np.linalg.norm(d))
        self.e0 = d / self.L
        r = V(pref) - self.e0 * float(np.dot(V(pref), self.e0))
        e1 = norm(r)
        e2 = np.cross(self.e0, e1)
        if twist:
            e1, e2 = rot_about(e1, self.e0, twist), rot_about(e2, self.e0, twist)
        self.e1, self.e2 = e1, e2
        self.rA, self.rS, self.rB = float(rA), float(rS), float(rB)
        self.lat = tuple(float(x) for x in lat)
        self.palm, self.bow, self.fa, self.fb = float(palm), float(bow), float(fa), float(fb)
        self.capA, self.capB = float(capA), float(capB)
        R = max(rA, rS, rB) * max(max(self.lat), 1.0) * max(capA, capB, 1.0) + abs(bow) * self.L + 0.01
        self.lo = np.minimum(self.a, self.b) - R
        self.hi = np.maximum(self.a, self.b) + R
        self.lip = min(min(self.lat), self.palm, capA, capB, 1.0)

    def frame_at(self, t):
        """centre, radius, lateral scale at parameter t (for placing cracks / chips / tubercles on the surface)."""
        wA, wB = 1 - sst(0, self.fa, t), sst(1 - self.fb, 1, t)
        r = self.rS + (self.rA - self.rS) * wA + (self.rB - self.rS) * wB
        la = self.lat[1] + (self.lat[0] - self.lat[1]) * wA + (self.lat[2] - self.lat[1]) * wB
        c = self.a + self.e0 * (t * self.L) - self.e1 * (self.bow * self.L * math.sin(math.pi * t))
        return c, r, la

    def surface(self, t, ang, out=0.0):
        """Point on the (undisplaced) surface at t, angle ang around the axis (0 = palmar, +pi/2 = +lateral)."""
        c, r, la = self.frame_at(t)
        dv = self.palm if math.cos(ang) > 0 else 1.0
        p = c + self.e1 * (math.cos(ang) * r * dv) + self.e2 * (math.sin(ang) * r * la)
        n = norm(self.e1 * (math.cos(ang) / dv) + self.e2 * (math.sin(ang) / la))
        return p + n * out, n

    def d(self, X, Y, Z):
        a, e0, e1, e2 = self.a, self.e0, self.e1, self.e2
        dx, dy, dz = X - a[0], Y - a[1], Z - a[2]
        t = (dx * e0[0] + dy * e0[1] + dz * e0[2]) / self.L
        v = dx * e1[0] + dy * e1[1] + dz * e1[2]
        u = dx * e2[0] + dy * e2[1] + dz * e2[2]
        tc = np.clip(t, 0.0, 1.0)
        wA = 1 - sst(0, self.fa, tc)
        wB = sst(1 - self.fb, 1, tc)
        r = self.rS + (self.rA - self.rS) * wA + (self.rB - self.rS) * wB
        la = self.lat[1] + (self.lat[0] - self.lat[1]) * wA + (self.lat[2] - self.lat[1]) * wB
        if self.bow:
            v = v + self.bow * self.L * np.sin(math.pi * tc)
        dv = np.where(v > 0, self.palm, 1.0)
        al = np.where(t < 0, t * self.L / self.capA, np.where(t > 1, (t - 1) * self.L / self.capB, 0.0))
        q = np.sqrt((u / la) ** 2 + (v / dv) ** 2 + al ** 2)
        return (q - r) * self.lip


def frame_M(e0, e1, e2):
    """sdf.Ellipsoid frame: columns = local x, y, z axes in world (x lateral, y palmar, z along)."""
    return np.stack([e2, e1, e0], axis=1)


def long_bone(name, a, b, rA, rS, rB, kind, pref=(0, 1, 0), lat=(1.2, 1.15, 1.1), palm=0.85, bow=0.03, twist=0.0,
              seed=0, lump=0.0045, big=False):
    """One anatomical bone = shaft (Bone) + end features, smooth-unioned within the bone, low-frequency lumpiness.
    kind: 'mc' (metacarpal: big rounded head + palmar condyle bumps), 'p' (proximal/middle phalanx: bicondylar head,
    flat broad base with palmar tubercles), 'tip' (distal phalanx: spade tuft), 'arm' (forearm shaft)."""
    capA = {"mc": 0.55, "p": 0.5, "tip": 0.5, "arm": 1.0}[kind]
    capB = {"mc": 1.0, "p": 0.75, "tip": 0.9, "arm": 0.8}[kind]
    fb = {"mc": 0.30, "p": 0.30, "tip": 0.45, "arm": 0.25}[kind]
    sh = Bone(a, b, rA, rS, rB, pref=pref, lat=lat, palm=palm, bow=bow, fa=0.30, fb=fb, capA=capA, capB=capB, twist=twist)
    e0, e1, e2 = sh.e0, sh.e1, sh.e2
    M = frame_M(e0, e1, e2)
    parts = [sh]
    B = sh.b
    A = sh.a
    if kind == "mc":
        # rounded head, slightly palmar, with two palmar condyle bumps either side
        parts.append(Ellipsoid(B - e0 * (0.18 * rB) + e1 * (0.05 * rB), (rB * lat[2] * 0.98, rB * 0.96, rB * 1.05), M))
        for s in (-1, 1):
            parts.append(Ellipsoid(B - e0 * (0.35 * rB) + e2 * (s * 0.55 * rB * lat[2]) + e1 * (0.48 * rB),
                                   (0.40 * rB, 0.42 * rB, 0.55 * rB), M))
        # base: dorsal + palmar ridges (the base is a squarish block)
        parts.append(Ellipsoid(A + e0 * (0.08 * sh.L) + e1 * (0.12 * rA), (0.95 * rA * lat[0], 0.62 * rA, 0.7 * rA), M))
    elif kind == "p":
        for s in (-1, 1):
            parts.append(Ellipsoid(B - e0 * (0.22 * rB) + e2 * (s * 0.42 * rB * lat[2]) + e1 * (0.12 * rB),
                                   (0.66 * rB, 0.86 * rB, 0.78 * rB), M))
            parts.append(Ellipsoid(A + e0 * (0.13 * sh.L) + e2 * (s * 0.55 * rA * lat[0]) + e1 * (0.45 * rA),
                                   (0.38 * rA, 0.38 * rA, 0.55 * rA), M))
        # broad flat articular base lip
        parts.append(Ellipsoid(A + e0 * (0.04 * sh.L), (1.02 * rA * lat[0], 0.92 * rA, 0.55 * rA), M))
    elif kind == "tip":
        parts.append(Ellipsoid(A + e0 * (0.04 * sh.L), (1.0 * rA * lat[0], 0.9 * rA, 0.55 * rA), M))
        for s in (-1, 1):
            parts.append(Ellipsoid(A + e0 * (0.14 * sh.L) + e2 * (s * 0.55 * rA * lat[0]) + e1 * (0.42 * rA),
                                   (0.36 * rA, 0.36 * rA, 0.5 * rA), M))
        # spade-shaped ungual tuft, hooked a touch palmar
        parts.append(Ellipsoid(B - e0 * (0.1 * rB) + e1 * (0.25 * rB), (1.45 * rB, 0.78 * rB, 1.15 * rB), M))
    k_in = 0.018 * (rS / 0.06)
    pr = Union(*parts, k=k_in)
    pr = Displace(pr, lump, 7.0, octaves=3, seed=seed)
    pr.bone = sh
    if big:
        BIG.append((name, sh))
    return pr


def carpal(c, half, ang=(0, 0, 0), seed=0, round_=0.72):
    M = sdf.rot(*ang)
    rb = RoundBox(c, half, M, r=min(half) * round_)
    return Displace(rb, 0.004, 9.0, octaves=3, seed=seed)


# ----------------------------------------------------------------------------------------------------------- skeleton
FINGERS = {
    #           base (x, z)     head (x, z)      scale  phi (MCP, PIP, DIP) from vertical, + = outward
    "pinky":  ((-0.300, 0.470), (-0.600, -0.440), 0.82, (0.58, -0.02, -0.80)),
    "ring":   ((-0.100, 0.500), (-0.205, -0.610), 0.96, (0.46, -0.14, -0.90)),
    "middle": ((0.100, 0.500), (0.195, -0.630), 1.00, (0.42, -0.18, -0.94)),
    "index":  ((0.290, 0.480), (0.560, -0.530), 0.93, (0.52, -0.08, -0.86)),
}
PAL_C = V(0.0, 0.0, 0.05)        # palm centre (horizontal): fingers flex in the plane through it


def build_sculpt():
    JOINTS.clear(); TIPS.clear(); BIG.clear()
    S = Sculpt(materials=("bone",), default_mat="bone")
    rng = np.random.default_rng(11)
    bones = {}

    # --- palm floor: the dried fascia between the metacarpals, recessed ~6 cm below their tops (dark seams, not holes)
    S.add(Displace(Ellipsoid((0.0, 1.135, -0.04), (0.50, 0.032, 0.50), sdf.rot(0, -6, 0)), 0.004, 8.0, seed=3), k=0.0)

    # --- metacarpals: broad, flattened palmar side (the hero stands on them), knuckle heads standing proud
    yb = TOP - 0.026
    for i, (nm, (bxz, hxz, s, _)) in enumerate(FINGERS.items()):
        sw = s ** 0.55
        a = (bxz[0], yb - 0.004, bxz[1])
        b = (hxz[0], yb + 0.006, hxz[1])
        pr = long_bone("mc_" + nm, a, b, 0.092 * sw, 0.072 * sw, 0.128 * sw, "mc", pref=(0, 1, 0),
                       lat=(1.22, 1.62, 1.08), palm=0.80, bow=0.022, seed=10 + i, big=True)
        S.add(pr, k=K_JOINT)
        bones["mc_" + nm] = pr.bone
        JOINTS.append((V(a), 0.10 * sw))

    # --- fingers: 3 tapering phalanges each, flexing in the plane through the palm centre (crown of curled fingers)
    for i, (nm, (bxz, hxz, s, phi)) in enumerate(FINGERS.items()):
        sw = s ** 0.6
        mc = bones["mc_" + nm]
        out = V(hxz[0] - PAL_C[0], 0.0, hxz[1] - PAL_C[2])
        out = norm(out)
        side = np.cross(UP, out)
        L = (0.62 * s, 0.42 * s, 0.32 * s)
        R = ((0.124, 0.086, 0.100), (0.100, 0.071, 0.082), (0.082, 0.057, 0.050))
        # joint centre at the metacarpal head
        p = mc.b + mc.e0 * (0.128 * s ** 0.55 * 0.35) + V(0, 0.016, 0)
        JOINTS.append((p.copy(), 0.12 * sw))
        jit = rng.uniform(-0.05, 0.05, 3)
        for k in range(3):
            ph = phi[k] + jit[k]
            dvec = UP * math.cos(ph) + out * math.sin(ph)
            q = p + dvec * L[k]
            rA, rS, rB = (x * sw for x in R[k])
            # palmar side of a flexed finger faces the palm centre (inside of the curl)
            pref = UP * math.cos(ph - math.pi / 2) + out * math.sin(ph - math.pi / 2)
            pref = -pref if float(np.dot(pref, out)) > 0 else pref
            a = p + dvec * (rA * 0.18)
            bq = q - dvec * (rB * 0.10)
            kind = "tip" if k == 2 else "p"
            pr = long_bone(f"{nm}_{k}", a, bq, rA, rS, rB, kind, pref=pref, lat=(1.18, 1.12, 1.16 if k < 2 else 1.2),
                           palm=0.86, bow=0.025 if k < 2 else 0.0, twist=float(np.dot(side, V(1, 0, 0))) * 0.0,
                           seed=30 + i * 5 + k, lump=0.0035, big=(k == 0))
            S.add(pr, k=K_JOINT)
            if k < 2:
                JOINTS.append((q.copy(), 0.085 * sw * (1 - 0.18 * k)))
                # volar plate: fills the pocket on the inside of the flexed joint (it read as a dark socket)
                nxt = UP * math.cos(phi[k + 1] + jit[k + 1]) + out * math.sin(phi[k + 1] + jit[k + 1])
                inside = norm(nxt - dvec) if np.linalg.norm(nxt - dvec) > 1e-3 else -out
                S.add(Ellipsoid(q + inside * (0.35 * rB) - dvec * (0.15 * rB), (0.75 * rB, 0.75 * rB, 0.75 * rB)), k=0.02)
            else:
                TIPS.append(q.copy())
            p = q

    # --- thumb: metacarpal from the trapezium out along the palm edge, two phalanges rising and curling in over the palm
    t0, t1, t2, t3 = V(0.355, 1.128, 0.58), V(0.735, 1.215, 0.17), V(0.935, 1.590, 0.02), V(0.840, 1.890, 0.21)
    tdir = norm(t1 - t0)
    S.add(long_bone("mc_thumb", t0 + tdir * 0.03, t1, 0.108, 0.080, 0.118, "mc", pref=(-0.55, 0.8, 0.1),
                    lat=(1.2, 1.35, 1.05), palm=0.82, bow=0.02, seed=60, big=True), k=K_JOINT)
    JOINTS.append((t1.copy(), 0.11))
    for k, (pa, pb, rr) in enumerate(((t1, t2, (0.116, 0.084, 0.094)), (t2, t3, (0.092, 0.064, 0.054)))):
        dv = norm(pb - pa)
        pref = norm(np.cross(dv, V(0, 0, 1)))
        pref = pref if float(np.dot(pref, V(-1, 0, 0))) > 0 else -pref
        S.add(long_bone(f"thumb_{k}", pa + dv * (rr[0] * 0.18), pb - dv * (rr[2] * 0.1), *rr, "p" if k == 0 else "tip",
                        pref=pref, lat=(1.15, 1.1, 1.15), palm=0.86, bow=0.02 if k == 0 else 0.0, seed=61 + k,
                        lump=0.0035, big=(k == 0)), k=K_JOINT)
        if k == 0:
            JOINTS.append((t2.copy(), 0.09))
        else:
            TIPS.append(t3.copy())

    # --- carpals: 8 rounded blocks pressed into one compact block, a carpal-tunnel groove down the palmar side
    yc = TOP - 0.094
    C = [  # name, centre, half extents (x lateral, y palmar, z along), euler deg, roundness, seed
        ("hamate", (-0.262, yc + 0.012, 0.618), (0.104, 0.086, 0.104), (6, 14, -8), 0.86, 1),        # wedge, ulnar side
        ("capitate", (-0.058, yc - 0.022, 0.660), (0.096, 0.088, 0.140), (-4, -3, 3), 0.80, 2),      # biggest, long head
        ("trapezoid", (0.120, yc - 0.008, 0.612), (0.070, 0.074, 0.082), (8, -12, 5), 0.90, 3),
        ("trapezium", (0.286, yc + 0.016, 0.600), (0.088, 0.088, 0.094), (-6, -30, 12), 0.84, 4),
        ("triquetrum", (-0.258, yc + 0.004, 0.842), (0.090, 0.072, 0.078), (10, 26, -6), 0.92, 5),   # pyramidal
        ("lunate", (-0.074, yc - 0.020, 0.880), (0.086, 0.076, 0.084), (-8, 6, 0), 0.95, 6),          # crescent-ish
        ("scaphoid", (0.150, yc + 0.002, 0.872), (0.140, 0.072, 0.080), (6, -30, -10), 0.95, 7),      # boat, diagonal
    ]
    for nm, c, hf, ang, rd, sd in C:
        S.add(carpal(c, hf, ang, seed=sd, round_=rd), k=K_JOINT)
        JOINTS.append((V(c), 0.06))
    # pisiform (on the palmar face of the triquetrum), hook of hamate, trapezium + scaphoid tubercles: the raised
    # eminences either side of the carpal tunnel
    S.add(Displace(Ellipsoid((-0.300, yc + 0.088, 0.840), (0.058, 0.050, 0.062)), 0.003, 10.0, seed=8), k=K_JOINT)
    S.add(Displace(RoundCone((-0.240, yc + 0.05, 0.62), (-0.215, yc + 0.115, 0.60), 0.040, 0.026), 0.002, 12, seed=9), k=0.01)
    S.add(Displace(Ellipsoid((0.315, yc + 0.082, 0.600), (0.048, 0.042, 0.060)), 0.003, 10.0, seed=12), k=0.01)
    S.add(Displace(Ellipsoid((0.200, yc + 0.072, 0.905), (0.046, 0.036, 0.050)), 0.003, 10.0, seed=13), k=0.01)

    # --- forearm: radius (thumb side, broad distal end + styloid) and ulna (slender, round head + styloid), apart,
    #     running down toward the camera at a low angle into the barrow heap
    ra0, ra1 = V(0.115, 1.098, 1.010), V(0.320, 0.200, 2.200)
    S.add(long_bone("radius", ra0, ra1, 0.122, 0.074, 0.084, "arm", pref=(0, 0.45, 0.89), lat=(1.62, 1.12, 1.1), palm=0.9,
                    bow=-0.012, seed=70, lump=0.006, big=True), k=K_JOINT)
    S.add(Displace(RoundCone((0.260, 1.080, 1.000), (0.330, 1.060, 0.905), 0.050, 0.026), 0.003, 9, seed=71), k=0.02)
    # dorsal (Lister's) tubercle ridge on the radius' distal end
    S.add(Displace(RoundCone((0.10, 0.99, 1.08), (0.16, 0.90, 1.22), 0.030, 0.020), 0.002, 10, seed=72), k=0.02)
    ul0, ul1 = V(-0.245, 1.080, 1.040), V(-0.395, 0.180, 2.230)
    S.add(long_bone("ulna", ul0, ul1, 0.084, 0.058, 0.070, "arm", pref=(0, 0.45, 0.89), lat=(1.12, 1.02, 1.0), palm=0.95,
                    bow=0.010, seed=73, lump=0.006, big=True), k=K_JOINT)
    S.add(Displace(RoundCone((-0.320, 1.060, 1.020), (-0.360, 1.050, 0.930), 0.034, 0.018), 0.002, 9, seed=74), k=0.015)
    JOINTS.append((ra0, 0.14)); JOINTS.append((ul0, 0.10))

    # --- real cracks + chips on the big bones (fine hairline cracks / pores are node-side in the normal bake)
    crng = np.random.default_rng(5)
    for nm, b in BIG:
        n_cr = 2 if nm in ("radius", "ulna") else 1
        for _ in range(n_cr):
            t0_, t1_ = crng.uniform(0.22, 0.45), crng.uniform(0.55, 0.85)
            a0 = crng.uniform(-math.pi, math.pi)
            a1 = a0 + crng.uniform(-1.4, 1.4)
            pts = []
            for j in range(9):
                f = j / 8
                tt = t0_ + (t1_ - t0_) * f
                ang = a0 + (a1 - a0) * f + crng.uniform(-0.18, 0.18)
                pts.append(b.surface(tt, ang, out=0.002)[0])
            w = 0.0075 if nm in ("radius", "ulna") else 0.0062
            S.sub(Chain(pts, [w * (0.4 + 0.6 * math.sin(math.pi * (j / 8)) + 0.2) for j in range(9)]), k=0.002)
        # chips: shallow flat scoops at the end rims (forearm + metacarpals only: on phalanges they read as holes)
        if not nm.startswith(("mc_", "radius", "ulna")):
            continue
        for _ in range(2 if nm in ("radius", "ulna") else 1):
            tt = crng.choice([crng.uniform(0.04, 0.14), crng.uniform(0.86, 0.96)])
            ang = crng.uniform(-math.pi, math.pi)
            p, n = b.surface(tt, ang)
            rc = b.frame_at(tt)[1] * crng.uniform(0.42, 0.6)
            tan = norm(np.cross(n, b.e0))
            M = np.stack([tan, np.cross(n, tan), n], axis=1)
            S.sub(Ellipsoid(p + n * (rc * 0.10), (rc, rc * 0.75, rc * 0.22), M), k=0.003)
    return S


# ----------------------------------------------------------------------------------------------------------- probes
def probe(S):
    """Palm-top height under the hero's feet + bounds sanity (the hero must stand ON the bone)."""
    out = {}
    pts = []
    for dx in (-0.16, -0.08, 0.0, 0.08, 0.16):
        for dz in (-0.14, -0.05, 0.05, 0.14):
            pts.append((HERO[0] + dx, HERO[1] + dz))
    ys = np.linspace(1.4, 0.95, 451)
    tops = []
    for (x, z) in pts:
        P = np.stack([np.full_like(ys, x), ys, np.full_like(ys, z)], 1)
        d = S.dist(P)
        hit = np.nonzero(d < 0)[0]
        tops.append(float(ys[hit[0]]) if len(hit) else None)
    good = [t for t in tops if t is not None]
    out["palm_top_under_feet"] = dict(min=min(good) if good else None, max=max(good) if good else None,
                                      mean=float(np.mean(good)) if good else None, holes=sum(t is None for t in tops),
                                      target=TOP)
    return out


# ----------------------------------------------------------------------------------------------------------- preview path
def sdf_ao(S, P, N):
    occ = np.zeros(len(P))
    wsum = 0.0
    for h, w in ((0.012, 1.0), (0.03, 0.8), (0.06, 0.6), (0.11, 0.45), (0.18, 0.3)):
        d = np.empty(len(P))
        for i in range(0, len(P), 150000):
            d[i:i + 150000] = S.dist(P[i:i + 150000] + N[i:i + 150000] * h)
        occ += w * np.clip(h - d, 0, None) / h
        wsum += w
    return np.clip(1 - 1.2 * occ / wsum, 0, 1)


def mesh_normals(V_, F):
    fn = np.cross(V_[F[:, 1]] - V_[F[:, 0]], V_[F[:, 2]] - V_[F[:, 0]])
    N = np.zeros_like(V_)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def write_glb_vc(path, G, GN, C, idx):
    def pad(b, ch=b"\0"):
        return b + ch * ((-len(b)) % 4)
    pos, nrm, col, ind = G.tobytes(), GN.tobytes(), C.tobytes(), idx.tobytes()
    binb = pad(pos) + pad(nrm) + pad(col) + pad(ind)
    o1 = len(pad(pos)); o2 = o1 + len(pad(nrm)); o3 = o2 + len(pad(col))
    js = {"asset": {"version": "2.0", "generator": "build_ui_hand_sculpt.py --preview"}, "scene": 0,
          "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "ui_skeletal_hand"}],
          "meshes": [{"name": "ui_skeletal_hand", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "COLOR_0": 2}, "indices": 3, "material": 0}]}],
          "materials": [{"name": "bone", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.0, "roughnessFactor": 0.88}}],
          "accessors": [{"bufferView": 0, "componentType": 5126, "count": len(G), "type": "VEC3", "min": G.min(0).tolist(), "max": G.max(0).tolist()},
                        {"bufferView": 1, "componentType": 5126, "count": len(G), "type": "VEC3"},
                        {"bufferView": 2, "componentType": 5126, "count": len(G), "type": "VEC3"},
                        {"bufferView": 3, "componentType": 5125, "count": int(idx.size), "type": "SCALAR"}],
          "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(pos), "target": 34962},
                          {"buffer": 0, "byteOffset": o1, "byteLength": len(nrm), "target": 34962},
                          {"buffer": 0, "byteOffset": o2, "byteLength": len(col), "target": 34962},
                          {"buffer": 0, "byteOffset": o3, "byteLength": len(ind), "target": 34963}],
          "buffers": [{"byteLength": len(binb)}]}
    jb = pad(json.dumps(js, separators=(",", ":")).encode(), b" ")
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(jb) + 8 + len(binb)))
        f.write(struct.pack("<I4s", len(jb), b"JSON")); f.write(jb)
        f.write(struct.pack("<I4s", len(binb), b"BIN\0")); f.write(binb)


def preview_main(out, h):
    t0 = time.time()
    S = build_sculpt()
    print(f"[hand] sculpt {len(S.ops)} ops", flush=True)
    print("[hand] probe", json.dumps(probe(S)), flush=True)
    v, q, t = sdf.polygonize(S, h, log=lambda m: print(m, flush=True))
    F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]], t], 0) if len(q) else t
    Vv = v.astype(np.float64)
    N = mesh_normals(Vv, F)
    ao = sdf_ao(S, Vv, N)
    # quick look-dev colour (the release bake replaces all of this): ivory-brown, AO-darkened
    base = np.array([0.50, 0.40, 0.27])
    n = sdf.fbm(Vv[:, 0], Vv[:, 1], Vv[:, 2], 3, 6.0, seed=4)
    c = base[None, :] * (0.25 + 0.75 * ao[:, None] ** 1.3) * (0.92 + 0.12 * n)[:, None]
    c = np.clip(c, 0, 1)
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    write_glb_vc(out, v.astype(np.float32), N.astype(np.float32), lin.astype(np.float32), F.astype(np.uint32))
    print(f"[hand] preview {len(F)} tris -> {out} ({os.path.getsize(out)/1e6:.2f} MB) {time.time()-t0:.1f}s; bounds {Vv.min(0).round(3)} {Vv.max(0).round(3)}", flush=True)


# ----------------------------------------------------------------------------------------------------------- Blender path
def p_handbone(c, pal):
    """Aged ivory-brown bone, matte. P is in the JS frame (Y up). Value kept LOW: the heroes must out-shine the bones."""
    from lib import shaders as SH
    P, N = c.P, c.N
    X, Y, Z = P[:, 0], P[:, 1], P[:, 2]
    n1 = c.noise(3.2, 3, 201)
    n2 = c.noise(9.0, 3, 202)
    n3 = c.noise(26.0, 2, 203)
    base, hi, grime = pal["base"], pal["hi"], pal["grime"]
    rgb = SH.mix(base, pal["base2"], SH.smooth01(n1, -0.35, 0.45))
    rgb = rgb * (0.90 + 0.10 * n2 + 0.05 * n3)[:, None]
    # joints: brown marrow / grave-dust staining soaking out of every articulation
    jd = np.full(c.n, 9.0)
    for (jc, jr) in JOINTS:
        jd = np.minimum(jd, np.linalg.norm(P - jc[None, :], axis=1) / jr)
    joint = 1 - SH.smooth01(jd, 0.75, 1.9)
    rgb = SH.mix(rgb, pal["stain"], np.clip(joint * (0.55 + 0.35 * SH.smooth01(n2, -0.3, 0.5)), 0, 0.85))
    # broad patina patches
    rgb = SH.mix(rgb, pal["stain"] * 1.15, 0.45 * SH.smooth01(c.noise(5.0, 3, 204), 0.15, 0.55))
    # cavities: packed grime; worn convex highs: paler ivory
    rgb = SH.mix(rgb, grime, np.clip(SH.smooth01(c.cav, 0.03, 0.45) * 0.95, 0, 0.95))
    rgb = SH.mix(rgb, hi, np.clip(0.55 * c.ridge * (0.6 + 0.4 * SH.smooth01(n2, -0.2, 0.4)), 0, 0.6))
    # hairline crack network in patches (dark lines), fine pits
    cr = np.exp(-(c.noise(17.0, 2, 205) / 0.045) ** 2) * SH.smooth01(c.noise(2.5, 2, 206), 0.0, 0.35)
    rgb = SH.mix(rgb, grime * 0.7, np.clip(cr * 0.85, 0, 0.85))
    pit = SH.smooth01(c.noise(70.0, 1, 207), 0.55, 0.75)
    rgb = SH.mix(rgb, grime, 0.5 * pit)
    # moss: in hollows and on up-facing surfaces, low on the hand + clumps at the joints; lichen flecks on top faces
    up = np.clip(N[:, 1], 0, 1)
    mz = SH.smooth01(c.noise(6.5, 3, 208), 0.05, 0.42)
    moss = np.clip(mz * (0.75 * SH.smooth01(c.cav, 0.0, 0.3) + 0.6 * up ** 2 * (0.4 + 0.6 * joint) + 0.35 * (Y < 0.95)), 0, 0.85)
    rgb = SH.mix(rgb, SH.mix(pal["moss"], pal["moss2"], SH.smooth01(n3, -0.3, 0.6)), moss)
    lich = SH.smooth01(c.noise(14.0, 2, 209), 0.52, 0.66) * up ** 1.5 * (1 - moss)
    rgb = SH.mix(rgb, pal["lichen"], 0.55 * lich)
    # soot: fingertips (the braziers stand between the hands), the lateral faces, ash + earth low on the forearm
    td = np.full(c.n, 9.0)
    for tp in TIPS:
        td = np.minimum(td, np.linalg.norm(P - tp[None, :], axis=1))
    soot = 0.65 * (1 - SH.smooth01(td, 0.05, 0.30)) + 0.30 * np.clip(np.abs(N[:, 0]) - 0.45, 0, 1) * SH.smooth01(n2, -0.1, 0.5)
    soot = soot + 0.55 * (1 - SH.smooth01(Y, 0.30, 0.85)) * (Z > 1.0)
    rgb = SH.mix(rgb, pal["soot"], np.clip(soot, 0, 0.8))
    rough = np.clip(0.84 - 0.16 * c.ridge + 0.08 * moss + 0.04 * n2, 0.55, 0.97)
    return SH.out(c.n, np.clip(rgb, 0, 1), rough)


def add_micro(m):
    """Node-side micro detail on the HI bake material: pores + a sparse hairline crack network -> bump in the normal pass,
    matching darkening in the albedo pass (object coords, hand units)."""
    nt = m.node_tree
    N = nt.nodes
    tc = N.new("ShaderNodeTexCoord")
    vor = N.new("ShaderNodeTexVoronoi"); vor.feature = "DISTANCE_TO_EDGE"; vor.inputs["Scale"].default_value = 11.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    wn = N.new("ShaderNodeTexNoise"); wn.inputs["Scale"].default_value = 4.0; wn.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], wn.inputs["Vector"])
    # warp the voronoi lookup a little so cracks wander
    mix = N.new("ShaderNodeVectorMath"); mix.operation = "MULTIPLY_ADD"
    nt.links.new(wn.outputs["Color"], mix.inputs[0]); mix.inputs[1].default_value = (0.06, 0.06, 0.06)
    nt.links.new(tc.outputs["Object"], mix.inputs[2])
    nt.links.new(mix.outputs[0], vor.inputs["Vector"])
    crk = N.new("ShaderNodeMapRange"); crk.inputs["From Min"].default_value = 0.0; crk.inputs["From Max"].default_value = 0.018
    crk.inputs["To Min"].default_value = 0.0; crk.inputs["To Max"].default_value = 1.0
    nt.links.new(vor.outputs["Distance"], crk.inputs["Value"])          # 0 in the crack, 1 off it
    gate = N.new("ShaderNodeTexNoise"); gate.inputs["Scale"].default_value = 2.2
    nt.links.new(tc.outputs["Object"], gate.inputs["Vector"])
    gmr = N.new("ShaderNodeMapRange"); gmr.inputs["From Min"].default_value = 0.48; gmr.inputs["From Max"].default_value = 0.62
    nt.links.new(gate.outputs["Fac"], gmr.inputs["Value"])              # crack patches
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.0
    nt.links.new(crk.outputs["Result"], inv.inputs[1])
    cm = N.new("ShaderNodeMath"); cm.operation = "MULTIPLY"
    nt.links.new(inv.outputs[0], cm.inputs[0]); nt.links.new(gmr.outputs["Result"], cm.inputs[1])   # crack mask 0..1
    pore = N.new("ShaderNodeTexNoise"); pore.inputs["Scale"].default_value = 140.0; pore.inputs["Detail"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], pore.inputs["Vector"])
    grain = N.new("ShaderNodeTexNoise"); grain.inputs["Scale"].default_value = 38.0; grain.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], grain.inputs["Vector"])
    hgt = N.new("ShaderNodeMath"); hgt.operation = "MULTIPLY_ADD"
    nt.links.new(pore.outputs["Fac"], hgt.inputs[0]); hgt.inputs[1].default_value = 0.35
    nt.links.new(grain.outputs["Fac"], hgt.inputs[2])
    h2 = N.new("ShaderNodeMath"); h2.operation = "MULTIPLY_ADD"
    nt.links.new(cm.outputs[0], h2.inputs[0]); h2.inputs[1].default_value = -1.2
    nt.links.new(hgt.outputs[0], h2.inputs[2])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.9; bump.inputs["Distance"].default_value = 0.0035
    nt.links.new(h2.outputs[0], bump.inputs["Height"])
    for nm in ("P_normal", "P_look"):
        bs = N.get(nm)
        if bs is not None:
            nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
    # albedo: darken in the cracks
    ea = N.get("P_albedo")
    src = ea.inputs["Color"].links[0].from_socket
    mm = N.new("ShaderNodeMix"); mm.data_type = "RGBA"; mm.blend_type = "MULTIPLY"
    nt.links.new(cm.outputs[0], mm.inputs["Factor"])
    nt.links.new(src, mm.inputs[6]); mm.inputs[7].default_value = (0.32, 0.26, 0.2, 1.0)
    nt.links.new(mm.outputs[2], ea.inputs["Color"])


def export_glb(path, ob):
    from lib import meshutil
    meshutil.select_only([ob], ob)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_yup=False, export_apply=False,
              export_animations=False, export_texcoords=True, export_normals=True, export_tangents=False,
              export_materials="EXPORT", export_image_format="WEBP", export_image_quality=88, export_extras=False,
              export_vertex_color="NONE", export_skins=False)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError:
        for k in ("export_vertex_color", "export_image_quality"):
            kw.pop(k, None)
        bpy.ops.export_scene.gltf(**kw)


def blender_main(args):
    from lib import pipeline, meshutil, shaders, charkit
    import importlib
    for m_ in (sdf, pipeline, meshutil, shaders, charkit):
        importlib.reload(m_)
    T0 = time.time()
    fast = "--fast" in args
    out = OUT_GLB
    if "--out" in args:
        out = args[args.index("--out") + 1]
    res = 1024 if fast else 2048
    h_hi, h_lo = (0.007, 0.010) if fast else (0.0036, 0.0075)
    meshutil.clear_scene()
    dev = pipeline.setup_cycles("AUTO")
    S = build_sculpt()
    rep = {"device": dev, "fast": fast, "res": res, "ops": len(S.ops), "probe": probe(S)}
    pipeline.log("probe " + json.dumps(rep["probe"]))
    t = time.time()
    hi = pipeline.sculpt_mesh(S, "hand_hi", h_hi)
    charkit.drop_islands(hi, h_hi)
    rep["hi_tris"] = meshutil.tri_count(hi)
    pipeline.log(f"HI {rep['hi_tris']} tris {time.time()-t:.0f}s")
    t = time.time()
    lo = pipeline.lowpoly(S, "hand_lo", h_lo, TRIS, symmetry=False, clean=lambda o: charkit.drop_islands(o, h_lo))
    lo.data.validate()
    rep["lo_tris"] = meshutil.tri_count(lo)
    rep["geom_qa"] = charkit.geom_qa(lo)
    pipeline.log(f"LO {rep['lo_tris']} tris {time.time()-t:.0f}s")
    t = time.time()
    charkit.smart_uv(lo, 66.0, 1.0)
    rep["uv_fill"] = pipeline.pack_atlas_shape([lo], margin_px=6 if not fast else 4, res=res)
    pipeline.log(f"UV {time.time()-t:.0f}s")
    shaders.assign_bake_materials(hi, S.materials, prefix="bk_hand_", kinds={"bone": "nail"})
    for m in hi.data.materials:
        add_micro(m)
    srgb = shaders.srgb
    pal = dict(base=srgb(104, 84, 58), base2=srgb(90, 70, 47), hi=srgb(142, 122, 88), grime=srgb(34, 25, 17),
               stain=srgb(80, 52, 29), moss=srgb(52, 62, 26), moss2=srgb(78, 84, 38), lichen=srgb(120, 118, 84),
               soot=srgb(26, 22, 20))
    shaders.paint_mesh(hi, S.materials, {}, pal, {}, painters={"bone": p_handbone})
    for o in (hi, lo):
        pipeline.set_ray_visibility(o, False)
    B = pipeline.Baker(res, [(lo, [hi], 0.02, 0.05)], shaders.set_pass, [lo], [hi])
    t = time.time()
    maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 24 if fast else 64),
                         ("normal", "NORMAL", 4 if fast else 8)])
    pipeline.log(f"bakes {time.time()-t:.0f}s")
    tex = charkit.composite_maps(maps, OUT_TEX, "ui_skeletal_hand", tint=(0.30, 0.22, 0.15))
    mat = pipeline.final_material("M_ui_skeletal_hand", tex["albedo"], tex["normal"], tex["orm"])
    lo.data.materials.clear()
    lo.data.materials.append(mat)
    pipeline.strip_for_export(lo)
    lo.name = "ui_skeletal_hand"
    lo.data.name = "ui_skeletal_hand"
    for p_ in lo.data.polygons:
        p_.use_smooth = True
    bpy.data.objects.remove(hi, do_unlink=True)
    export_glb(out, lo)
    rep["glb"] = out
    rep["glb_mb"] = os.path.getsize(out) / 1e6
    rep["seconds"] = time.time() - T0
    pipeline.write_json(REPORT, rep)
    pipeline.log(f"DONE {out} {rep['glb_mb']:.2f} MB {rep['lo_tris']} tris {rep['seconds']:.0f}s")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    if not HAVE_BPY or "--preview" in argv:
        pos = [a for a in argv if not a.startswith("--")]
        h = float(argv[argv.index("--h") + 1]) if "--h" in argv else 0.01
        pos = [a for a in pos if a != str(h) and not a.replace(".", "").isdigit()]
        preview_main(pos[0] if pos else os.path.join(ROOT, "progress", "tmp", "hands_r11", "wip.glb"), h)
    else:
        blender_main(argv)
