"""Select-screen giant skeletal hand, C2 r11: SCULPTED (SDF bones -> hi-poly -> decimated game mesh -> baked maps).

Every earlier hand was either fused clay (smooth-union SDF, C1 r5-r8) or loose numpy parts (C1 r9 - C2 r10: "a ring of
separate pale posts around a pile of loose pebbles", "polished grey marble"). This one is built like the enemy skeletons
(blender/lib sdf + pipeline): each bone is its own anatomical SDF primitive - a waisted, D-sectioned shaft with flared ends,
palmar tubercles at the base and a bicondylar head (metacarpals: one big rounded head) - and the bones are HARD-unioned
where they meet, so every joint is a tight crease (no gap, no smooth blob). Carpals = 8 rounded blocks pressed into one
compact block with a carpal-tunnel groove; radius + ulna run down at a low angle toward the camera into the barrow heap.
Real geometry for the big cracks and chips; fine pores/hairline cracks come from a node-side bump in the normal bake.

C2 r12 (board r11: "soft clay tubing - fused finger roots, swollen joints, pebble carpals; fingers straight posts; radius/ulna
splay like spider legs; terracotta"): ARTICULATED. Every bone = narrow waisted shaft + flared ends (seg_bone); each joint is a
convex head (Head) nested in a shallow cupped base with a uniform G_JOINT gap (dark joint line at any flexion) and a hidden
cartilage core on the joint axis (groove, never see-through). Fingers curl progressively from the MCP and converge on the
middle finger (cupped crown); opposed thumb swings forward-out and hooks in across the palm front; carpals = flat-sided,
dome-topped blocks in staggered rows (box n ellipsoid); radius + ulna run together, heavier, leaning into the heap.
Desaturated grey-ivory albedo, neutral occlusion tint.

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
from lib.sdf import V, norm, Sculpt, Ellipsoid, RoundBox, RoundCone, Chain, Displace, Prim, Union, Diff, Offset, Inter

OUT_GLB = os.path.join(ROOT, "public", "assets", "models", "ui_skeletal_hand.glb")
OUT_TEX = os.path.join(ROOT, "progress", "tmp", "hands_r12", "tex")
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


G_JOINT = 0.014        # articular gap (hand units): ~2.7 px dark joint line at the 1600x900 select camera


def frame_M(e0, e1, e2):
    """sdf.Ellipsoid frame: columns = local x, y, z axes in world (x lateral, y palmar, z along)."""
    return np.stack([e2, e1, e0], axis=1)


def bone_frame(d, pref):
    e0 = norm(d)
    r = V(pref) - e0 * float(np.dot(V(pref), e0))
    e1 = norm(r)
    return e0, e1, np.cross(e0, e1)


class Head:
    """Articular head of a bone: an ellipsoid envelope at the joint centre. The NEXT bone's base is cupped around it
    (envelope inflated by the joint gap), so the joint reads as a convex head nested in a concave base with a uniform dark
    line all round, at any flexion (the bones rotate about this centre)."""

    def __init__(self, c, radii, M):
        self.c, self.r, self.M = V(c), V(radii), M

    def cup(self, gap):
        return Ellipsoid(self.c, self.r + gap, self.M)


def seg_bone(name, J0, J1, rA, rS, rh, kind, pref, prev=None, lat=(1.18, 1.05, 1.15), palm=0.86, bow=0.02, seed=0,
             lump=0.0025, big=False, gap=G_JOINT, tip_len=0.0):
    """One articulated bone from joint centre J0 (centre of the previous head) to J1 (centre of its own head).
    Narrow waisted D-section shaft, flared base (cupped around `prev` with an articular gap), sculpted head at J1:
      kind 'mc'  : one big round knuckle head + palmar epicondyles + a squarish carpal base
      kind 'p'   : bicondylar head (trochlear groove), broad base with palmar tubercles
      kind 'tip' : tapering distal phalanx ending in a spade tuft with a short hooked point (no head)
    Returns (prim, head) - head = Head for the next bone's cup (None for tips)."""
    J0, J1 = V(J0), V(J1)
    e0, e1, e2 = bone_frame(J1 - J0, pref)
    M = frame_M(e0, e1, e2)
    L = float(np.linalg.norm(J1 - J0))
    pr_r = float(prev.r[2]) if prev is not None else 0.0
    # shaft from just behind the cup (the base cap is carved by the cup) to the head centre
    # shallow articular dish (no razor lip): the base cap only dips 0.14 rA into the inflated head envelope
    a = J0 + e0 * (pr_r + gap + 0.48 * rA) if prev is not None else J0
    b = J1 if kind != "tip" else J1 - e0 * (0.2 * rh)
    rB = rh * (0.70 if kind != "tip" else 1.0)
    sh = Bone(a, b, rA, rS, rB, pref=pref, lat=lat, palm=palm, bow=bow, fa=0.24, fb=0.26 if kind != "tip" else 0.40,
              capA=0.62, capB=0.6)
    parts = [sh]
    A = sh.a
    la, lh = lat[0], lat[2]
    head = None
    if kind == "mc":
        hr = (rh * lh, rh * 1.0, rh * 0.98)
        parts.append(Ellipsoid(J1, hr, M))
        for s in (-1, 1):   # palmar condyles under the knuckle head
            parts.append(Ellipsoid(J1 - e0 * (0.30 * rh) + e2 * (s * 0.42 * rh * lh) + e1 * (0.42 * rh),
                                   (0.40 * rh, 0.44 * rh, 0.56 * rh), M))
        # squarish carpal base: a flatter block, broad laterally
        parts.append(RoundBox(A + e0 * (0.05 * L), (0.95 * rA * la, 0.78 * rA, 0.62 * rA), M, r=0.32 * rA))
        head = Head(J1, hr, M)
    elif kind == "p":
        hr = (rh * lh, rh * 0.86, rh * 0.82)
        hd = Ellipsoid(J1, hr, M)
        # trochlear groove across the distal-palmar face -> two crisp condyles
        groove = RoundCone(J1 + e0 * (0.95 * rh) - e1 * (0.6 * rh), J1 + e0 * (0.55 * rh) + e1 * (1.0 * rh),
                           0.16 * rh, 0.20 * rh)
        parts.append(Diff(hd, groove, k=0.004))
        head = Head(J1, hr, M)
    elif kind == "tip":
        # spade tuft + a short hooked point (claw-like, curling palmar)
        tc = J1 - e0 * (0.2 * rh)
        parts.append(Ellipsoid(tc, (1.30 * rh, 0.70 * rh, 1.05 * rh), M))
        pt = tc + e0 * (rh * (0.9 + tip_len)) + e1 * (0.45 * rh)
        parts.append(RoundCone(tc + e0 * (0.3 * rh), pt, 0.62 * rh, 0.12 * rh, squash=(1.0, 1.0), ref=tuple(e1)))
    k_in = 0.007 * (rS / 0.06) ** 0.5
    pr = Union(*parts, k=k_in)
    if lump:
        pr = Displace(pr, lump, 7.5, octaves=3, seed=seed)
    if prev is not None:
        pr = Diff(pr, prev.cup(gap), k=0.003)
        # cartilage core bridging the joint on its axis: the gap is a deep shadowed groove all round, never see-through
        rc = 0.42 * min(float(prev.r[0]), float(prev.r[1]))
        pr = Union(pr, RoundCone(J0 + e0 * (0.5 * pr_r), J0 + e0 * (pr_r + gap + 0.6 * rA), rc, rc * 1.05), k=0.0)
    pr.bone = sh
    if big:
        BIG.append((name, sh))
    return pr, head


def carpal(c, half, ang=(0, 0, 0), seed=0, round_=0.30):
    """Carpal = a bevelled block with FLAT contact planes (pressed against its neighbours -> straight crease lines)."""
    M = sdf.rot(*ang)
    h = V(half)
    rb = RoundBox(c, h, M, r=min(half) * 0.42)
    dome = Ellipsoid(c, h * V(1.30, 1.22, 1.30), M)
    return Displace(Inter(rb, dome, k=0.012), 0.0022, 9.0, octaves=2, seed=seed)


# ----------------------------------------------------------------------------------------------------------- skeleton
FINGERS = {
    #           base (x, z)     head (x, z)      scale  phi (MCP, PIP, DIP) from vertical (+ = outward)   converge
    "pinky":  ((-0.300, 0.470), (-0.585, -0.430), 0.82, (0.86, 0.08, -0.70), 0.34),
    "ring":   ((-0.100, 0.500), (-0.205, -0.600), 0.96, (0.74, 0.04, -0.66), 0.18),
    "middle": ((0.100, 0.500), (0.185, -0.625), 1.00, (0.70, 0.06, -0.62), 0.0),
    "index":  ((0.290, 0.480), (0.545, -0.525), 0.93, (0.76, 0.14, -0.54), 0.30),
}
PAL_C = V(0.0, 0.0, 0.05)        # palm centre (horizontal): fingers flex in planes through it
LEN = (0.60, 0.40, 0.30)         # proximal / middle / distal phalanx (joint centre to joint centre), x finger scale
#        base   shaft  head
R_PH = ((0.112, 0.076, 0.090),   # proximal phalanx
        (0.091, 0.062, 0.073),   # middle phalanx
        (0.075, 0.050, 0.054))   # distal phalanx (head = tuft)


def build_sculpt():
    JOINTS.clear(); TIPS.clear(); BIG.clear()
    S = Sculpt(materials=("bone",), default_mat="bone")
    rng = np.random.default_rng(11)
    heads = {}

    # --- palm floor: the dried fascia between the metacarpals, recessed ~7 cm below their tops (dark seams, not holes)
    S.add(Displace(Ellipsoid((0.0, 1.128, -0.04), (0.50, 0.030, 0.50), sdf.rot(0, -6, 0)), 0.004, 8.0, seed=3), k=0.0)

    # --- metacarpals: waisted shafts, flattened palmar side (the hero stands on them), round knuckle heads
    yb = TOP - 0.030
    mids = {}
    for i, (nm, (bxz, hxz, s, _, _)) in enumerate(FINGERS.items()):
        sw = s ** 0.55
        a = V(bxz[0], yb - 0.006, bxz[1])
        J1 = V(hxz[0], yb + 0.010, hxz[1])
        pr, hd = seg_bone("mc_" + nm, a, J1, 0.088 * sw, 0.064 * sw, 0.104 * sw, "mc", pref=(0, 1, 0),
                          lat=(1.30, 1.70, 1.12), palm=0.78, bow=0.022, seed=10 + i, big=True)
        S.add(pr, k=0.0)
        heads[nm] = hd
        mids[nm] = J1
        JOINTS.append((a, 0.08 * sw))

    # --- fingers: 3 articulated phalanges, curling progressively from the knuckle (MCP 40-50 deg, PIP 35, DIP 40)
    #     and converging toward the middle finger so the crown reads as a cupped claw, not a ring of posts
    mid_out = norm(V(FINGERS["middle"][1][0] - PAL_C[0], 0, FINGERS["middle"][1][1] - PAL_C[2]))
    for i, (nm, (bxz, hxz, s, phi, conv)) in enumerate(FINGERS.items()):
        sw = s ** 0.6
        out0 = norm(V(hxz[0] - PAL_C[0], 0.0, hxz[1] - PAL_C[2]))
        J = mids[nm].copy()
        prev = heads[nm]
        JOINTS.append((J.copy(), 0.11 * sw))
        jit = rng.uniform(-0.04, 0.04, 3)
        for k in range(3):
            f = conv * (k + 0.5) / 3.0
            out = norm(out0 * (1 - f) + mid_out * f)
            ph = phi[k] + jit[k]
            dvec = UP * math.cos(ph) + out * math.sin(ph)
            Jn = J + dvec * (LEN[k] * s)
            rA, rS, rh = (x * sw for x in R_PH[k])
            # palmar side of a flexed phalanx faces the inside of the curl
            pref = UP * math.cos(ph - math.pi / 2) + out * math.sin(ph - math.pi / 2)
            pref = -pref if float(np.dot(pref, out)) > 0 else pref
            kind = "tip" if k == 2 else "p"
            pr, hd = seg_bone(f"{nm}_{k}", J, Jn, rA, rS, rh, kind, pref=pref, prev=prev,
                              lat=(1.16, 1.08, 1.14), palm=0.84, bow=0.02 if k < 2 else 0.0, seed=30 + i * 5 + k,
                              big=(k == 0), tip_len=0.35)
            S.add(pr, k=0.0)
            if k < 2:
                JOINTS.append((Jn.copy(), 0.075 * sw * (1 - 0.18 * k)))
            else:
                TIPS.append(Jn.copy())
            J, prev = Jn, hd

    # --- thumb: OPPOSED. The metacarpal leaves the trapezium forward-up and out (palmar abduction), rotated so its pad
    #     faces the fingers; the two phalanges rise and hook in across the front of the palm toward the index tip.
    t0, t1, t2, t3 = V(0.335, 1.145, 0.600), V(0.690, 1.335, 0.470), V(0.810, 1.615, 0.270), V(0.665, 1.800, 0.105)
    opp = V(-0.75, 0.10, -0.62)     # thumb pad direction: toward the palm centre / fingers
    pr, hd = seg_bone("mc_thumb", t0, t1, 0.098, 0.070, 0.102, "mc", pref=tuple(opp), lat=(1.25, 1.25, 1.08),
                      palm=0.82, bow=0.02, seed=60, big=True)
    S.add(pr, k=0.0)
    JOINTS.append((t1.copy(), 0.10))
    pr, hd = seg_bone("thumb_0", t1, t2, 0.106, 0.074, 0.086, "p", pref=tuple(opp), prev=hd, lat=(1.16, 1.06, 1.12),
                      palm=0.84, bow=0.02, seed=61, big=True)
    S.add(pr, k=0.0)
    JOINTS.append((t2.copy(), 0.08))
    pr, _ = seg_bone("thumb_1", t2, t3, 0.088, 0.058, 0.062, "tip", pref=tuple(opp), prev=hd, lat=(1.14, 1.06, 1.2),
                     palm=0.84, bow=0.0, seed=62, tip_len=0.45)
    S.add(pr, k=0.0)
    TIPS.append(t3.copy())

    # --- carpals: 7 bevelled blocks with flat contact planes, pressed into one interlocking block (straight crease
    #     lines), the capitate's head locked up between scaphoid and lunate; carpal-tunnel groove + the 4 eminences
    yc = TOP - 0.100
    C = [  # name, centre, half extents (x lateral, y palmar, z along), euler deg, seed
        # distal row (seams at x -0.17 / 0.025 / 0.17) and proximal row (seams at -0.21 / -0.03) are STAGGERED, sizes,
        # heights and yaws differ -> an interlocking block, not a tiled grid
        ("hamate",     (-0.268, yc + 0.010, 0.630), (0.100, 0.078, 0.110), (4, 12, -6), 1),
        ("capitate",   (-0.072, yc - 0.012, 0.650), (0.098, 0.084, 0.124), (-3, -4, 2), 2),
        ("trapezoid",  (0.098, yc - 0.002, 0.612), (0.074, 0.070, 0.090), (8, -10, 5), 3),
        ("trapezium",  (0.262, yc + 0.016, 0.590), (0.094, 0.082, 0.100), (-5, -26, 9), 4),
        ("triquetrum", (-0.292, yc + 0.004, 0.838), (0.082, 0.066, 0.094), (10, 18, -5), 5),
        ("lunate",     (-0.122, yc - 0.016, 0.862), (0.092, 0.072, 0.100), (-7, 6, 0), 6),
        ("scaphoid",   (0.092, yc + 0.004, 0.850), (0.126, 0.068, 0.098), (5, -26, -8), 7),
    ]
    for nm, c, hf, ang, sd in C:
        S.add(carpal(c, hf, ang, seed=sd), k=0.0)
        JOINTS.append((V(c), 0.05))
    # capitate head locked up into the proximal row
    S.add(Displace(Ellipsoid((-0.030, yc - 0.004, 0.756), (0.070, 0.066, 0.060)), 0.002, 9.0, seed=14), k=0.0)
    # pisiform (on the triquetrum), hook of hamate, trapezium + scaphoid tubercles: the eminences beside the tunnel
    S.add(Displace(Ellipsoid((-0.320, yc + 0.060, 0.842), (0.056, 0.034, 0.062)), 0.002, 10.0, seed=8), k=0.018)
    S.add(Displace(RoundCone((-0.250, yc + 0.05, 0.640), (-0.225, yc + 0.088, 0.618), 0.034, 0.024), 0.0015, 12, seed=9), k=0.018)
    S.add(Displace(Ellipsoid((0.290, yc + 0.068, 0.594), (0.050, 0.032, 0.060)), 0.002, 10.0, seed=12), k=0.018)
    S.add(Displace(Ellipsoid((0.150, yc + 0.054, 0.884), (0.048, 0.028, 0.052)), 0.002, 10.0, seed=13), k=0.018)
    # carpal tunnel: a shallow groove down the middle of the palmar face (between the eminences)
    S.sub(RoundCone((-0.03, yc + 0.11, 0.56), (-0.03, yc + 0.10, 0.92), 0.050, 0.050, squash=(0.55, 1.0)), k=0.012)
    # proximal-row envelope: the forearm bones' articular ends are cupped around it with a joint gap
    wrist_env = RoundBox((-0.055, yc - 0.004, 0.850), (0.330, 0.080, 0.104), sdf.rot(0, -4, 0), r=0.06)

    # --- forearm: radius (thumb side, broad distal end + styloid) and ulna (pinky side, round head + styloid) side by side,
    #     nearly parallel with a narrow interosseous gap, dropping steeply into the barrow heap (no splayed "spider legs")
    ra0, ra1 = V(0.060, 1.080, 0.985), V(-0.090, 0.260, 1.880)
    pr = Union(Bone(ra0, ra1, 0.112, 0.080, 0.086, pref=(0, 0.6, 0.8), lat=(1.45, 1.16, 1.10), palm=0.88, bow=-0.010,
                    fa=0.26, fb=0.25, capA=0.5, capB=0.8),
               RoundCone((0.230, 1.070, 0.975), (0.285, 1.055, 0.905), 0.044, 0.022),          # radial styloid
               RoundCone((0.05, 0.99, 1.07), (0.08, 0.90, 1.20), 0.026, 0.018), k=0.010)       # Lister's ridge
    BIG.append(("radius", pr.prims[0] if hasattr(pr, "prims") else None))
    pr = Diff(Displace(pr, 0.004, 6.0, octaves=3, seed=70), Offset(wrist_env, G_JOINT), k=0.003)
    S.add(pr, k=0.0)
    ul0, ul1 = V(-0.200, 1.062, 1.012), V(-0.245, 0.230, 1.900)
    pr = Union(Bone(ul0, ul1, 0.080, 0.066, 0.094, pref=(0, 0.6, 0.8), lat=(1.10, 1.06, 1.08), palm=0.94, bow=0.010,
                    fa=0.22, fb=0.30, capA=0.8, capB=0.8),
               RoundCone((-0.268, 1.050, 0.995), (-0.286, 1.044, 0.952), 0.030, 0.020), k=0.014)  # ulnar styloid
    BIG.append(("ulna", pr.prims[0] if hasattr(pr, "prims") else None))
    pr = Diff(Displace(pr, 0.004, 6.0, octaves=3, seed=73), Offset(wrist_env, G_JOINT), k=0.003)
    S.add(pr, k=0.0)
    JOINTS.append((ra0, 0.12)); JOINTS.append((ul0, 0.09))
    BIG[:] = [(n, b) for (n, b) in BIG if b is not None]

    # --- real cracks + chips on the big bones (fine hairline cracks / pores are node-side in the normal bake)
    crng = np.random.default_rng(5)
    for nm, b in BIG:
        n_cr = 2 if nm in ("radius", "ulna") else 1
        for _ in range(n_cr):
            t0_, t1_ = crng.uniform(0.28, 0.45), crng.uniform(0.55, 0.78)
            a0 = crng.uniform(-math.pi, math.pi)
            a1 = a0 + crng.uniform(-1.2, 1.2)
            pts = []
            for j in range(9):
                f = j / 8
                tt = t0_ + (t1_ - t0_) * f
                ang = a0 + (a1 - a0) * f + crng.uniform(-0.18, 0.18)
                pts.append(b.surface(tt, ang, out=0.002)[0])
            w = 0.0070 if nm in ("radius", "ulna") else 0.0055
            S.sub(Chain(pts, [w * (0.4 + 0.6 * math.sin(math.pi * (j / 8)) + 0.2) for j in range(9)]), k=0.002)
        if not nm.startswith(("mc_", "radius", "ulna")):
            continue
        for _ in range(2 if nm in ("radius", "ulna") else 1):
            tt = crng.uniform(0.30, 0.70)
            ang = crng.uniform(-math.pi, math.pi)
            p, n = b.surface(tt, ang)
            rc = b.frame_at(tt)[1] * crng.uniform(0.40, 0.55)
            tan = norm(np.cross(n, b.e0))
            M = np.stack([tan, np.cross(n, tan), n], axis=1)
            S.sub(Ellipsoid(p + n * (rc * 0.10), (rc, rc * 0.75, rc * 0.20), M), k=0.003)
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
    pal = dict(base=srgb(96, 90, 76), base2=srgb(82, 78, 66), hi=srgb(138, 133, 116), grime=srgb(26, 24, 21),
               stain=srgb(70, 60, 46), moss=srgb(50, 60, 34), moss2=srgb(70, 78, 44), lichen=srgb(116, 118, 98),
               soot=srgb(23, 22, 21))
    shaders.paint_mesh(hi, S.materials, {}, pal, {}, painters={"bone": p_handbone})
    for o in (hi, lo):
        pipeline.set_ray_visibility(o, False)
    B = pipeline.Baker(res, [(lo, [hi], 0.02, 0.05)], shaders.set_pass, [lo], [hi])
    t = time.time()
    maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 24 if fast else 64),
                         ("normal", "NORMAL", 4 if fast else 8)])
    pipeline.log(f"bakes {time.time()-t:.0f}s")
    tex = charkit.composite_maps(maps, OUT_TEX, "ui_skeletal_hand", tint=(0.20, 0.19, 0.17))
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
        preview_main(pos[0] if pos else os.path.join(ROOT, "progress", "tmp", "hands_r12", "wip.glb"), h)
    else:
        blender_main(argv)
