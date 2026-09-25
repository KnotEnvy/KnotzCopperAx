"""Build the Pot Thief (loot enemy, Golden Axe thief DNA) with the blender/lib pipeline -- two sack variants.

Usage (headless, from the project root):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_enemy_thief.py -- [options]
Options:
  --preview full|head       clay renders to progress/shots/enemies-art-1/dev/ (no export)
  --fast                    coarser hi-poly + 1024 atlas
  --stage skin              LO + weights + stretch QA only (progress/tmp/thief_skin_test.glb)
  --variants blue,green     export only these sack variants
Default: public/assets/models/enemy_thief_blue.glb (+ copy enemy_thief.glb) and enemy_thief_green.glb,
textures public/assets/textures/enemy_thief_<variant>_*.png, report blender/out/thief_report.json.

Design: a 1.0 m gnome-imp, 4 heads tall. A dark hooded cowl whose floppy point droops to one side, huge pointed
ears poking out through the hood, a long pointy red-tipped nose over a lopsided sly grin, big squinting eyes under
arched brows and a pointy chin. Mustard tunic with a flared skirt (kilt spring chains), rope belt with a pouch,
striped hose on skinny legs, big bare feet in sandals. On his back a HUGE lumpy sack (taller than his torso,
rigid to the chest) roped over both shoulders, tied at the neck with a frilled opening:
  blue  : blue sack (magic pots) -- a glazed pot rim peeks out of the opening
  green : green sack (meat)      -- a roast drumstick bone pokes out
"""
import os
import sys
import time
import math
import json
import shutil
import argparse

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import importlib
import numpy as np
import bpy

from lib import sdf, rig, anatomy, meshutil, preview, gear, hair, pipeline, shaders, skin, charkit
for _m in (sdf, rig, anatomy, meshutil, preview, gear, hair, pipeline, shaders, skin, charkit):
    importlib.reload(_m)
import build_enemy_marauder as BM
importlib.reload(BM)

from lib.sdf import (V, norm, rot, basis, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff,
                     Bounded, Offset, RoundCone, RoundBox, Torus, Slab, Shell, Displace, SymX)
from lib.charkit import ray_hit, trace_in

ROOT = os.path.dirname(HERE)
OUT_MODELS = os.path.join(ROOT, "public", "assets", "models")
OUT_TEX = os.path.join(ROOT, "public", "assets", "textures")
DEV = os.path.join(ROOT, "progress", "shots", "enemies-art-1", "dev")
ASSET = "enemy_thief"

THIEF = dict(
    height=1.0, head_h=0.26,
    shoulder_x=0.118, shoulder_z=0.655, clav_in_x=0.016,
    hip_x=0.058, hip_joint_z=0.385, pelvis_z=0.41,
    knee_z=0.21, ankle_z=0.05, foot_len=0.175, stance_x=0.078,
    spine_z=0.47, chest_z=0.565, neck_z=0.695, head_base_z=0.745,
    upperarm=0.165, forearm=0.15, hand=0.13,
    arm_down=40.0, arm_fwd=8.0, elbow_bend=14.0, back_socket=False,
)
STYLE = dict(brow=0.8, jaw=0.82, scowl=0.35, cheek=1.3, chin=1.35, nose_len=1.15, nose_w=1.1, nose_bump=0.6,
             lip=0.95, mouth_w=1.3, eye=1.2, squint=1.18, skull_w=1.12, skull_h=1.04, ear=1.0, fem=0.1)
MATERIALS = ["skin", "eye", "nail", "brow", "hood", "tunic", "hose", "leather", "leather_dark", "sole", "rope",
             "iron"]
SACK_MATS = ["sack", "sack_patch", "rope", "pot", "meat", "bone"]
KINDS = {"hood": "cloth", "tunic": "cloth", "hose": "cloth", "rope": "cloth", "sack": "cloth",
         "sack_patch": "cloth", "pot": "iron", "meat": "leather", "bone": "nail"}
HAND_CUT_T = 0.8
WRIST_CUT_T = 0.9
BELT_Z = 0.44
KILT_CHAIN = 2
LEG_GAP_TOP = 0.33
HEAD_BOX = (V(-0.23, -0.25, 0.735), V(0.23, 0.2, 1.25))
FACE_DENSITY = 3.0
VARIANTS = {"blue": ["sack_blue"], "green": ["sack_green"]}


# ============================================================================ body
def limb(S, a, b, r0, r1, k=0.02, mat=None):
    S.add(RoundCone(a, b, r0, r1), k, mat=mat)


def body_sculpt(L, gear_on=True):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    info = {}
    # pear-shaped little body (hidden by tunic + cowl), pot belly
    S.add(Ellipsoid(V(0, 0.012, 0.59), V(0.1, 0.082, 0.1)), 0.0)
    S.add(Ellipsoid(V(0, -0.022, 0.5), V(0.112, 0.105, 0.1)), 0.05)
    S.add(Ellipsoid(V(0, 0.012, 0.425), V(0.098, 0.08, 0.07)), 0.05)
    S.add(RoundCone(V(0, 0.02, 0.64), V(0, 0.016, 0.78), 0.045, 0.036), 0.03)
    for s in ("L", "R"):
        sh, el, wr = L["shoulder_" + s], L["elbow_" + s], L["wrist_" + s]
        S.add(Sphere(sh, 0.036), 0.03)
        limb(S, sh, el, 0.029, 0.022)
        S.add(Sphere(el, 0.023), 0.012)
        limb(S, el, wr, 0.024, 0.019, k=0.012)
        hp, kn, an = L["hip_" + s], L["knee_" + s], L["ankle_" + s]
        limb(S, hp + V(0, 0, 0.02), kn, 0.05, 0.03, k=0.03)
        S.add(Sphere(kn + V(0, -0.006, 0), 0.032), 0.012)              # knobbly knee
        limb(S, kn, an, 0.029, 0.02, k=0.012)
        S.add(Ellipsoid(kn + (an - kn) * 0.3 + V(0, 0.012, 0), V(0.026, 0.026, 0.05)), 0.02)   # calf
        big_foot(S, L, s)
    info["head"] = anatomy.head(S, L, STYLE)
    imp_face(S, L, info["head"])
    if not gear_on:
        big_ears(S, info["head"]["H"])
        return S, info
    snap = S.snapshot()
    for s in ("L", "R"):
        el, wr, b, Lf = BM.forearm_frame(L, s)
        c = el + b * Lf * WRIST_CUT_T
        S.sub(Bounded(Inter(HalfSpace(c, -b), Sphere(wr, 0.1)), wr - 0.1, wr + 0.1))
        cuff(S, snap, L, s)
        sandal(S, snap, L, s)
    hose(S, snap)
    tunic(S, snap, L)
    info["kilt"] = kilt_params(S)
    hood(S, L, info["head"]["H"])
    big_ears(S, info["head"]["H"])
    snap2 = S.snapshot()
    rope_belt(S, snap2)
    anatomy.separate_legs(S, L, top_z=LEG_GAP_TOP, gap=0.012)
    return S, info


def imp_face(S, L, hi):
    H = hi["H"]
    s = H.s
    dzm = hi["mouth_dz"]
    # long pointy nose with a red bulb tip, hooked a touch downward
    S.add(RoundCone(H(0, -0.098, -0.028), H(0, -0.16, -0.07), 0.0165 * s, 0.0105 * s), 0.012)
    S.add(RoundCone(H(0, -0.16, -0.07), H(0, -0.182, -0.088), 0.0105 * s, 0.0085 * s), 0.006)
    S.add(Sphere(H(0, -0.181, -0.087), 0.0105 * s), 0.005)
    for sx in (1, -1):
        S.sub(Ellipsoid(H(sx * 0.007, -0.172, -0.097), H.r(0.004, 0.006, 0.003)), 0.002)
    S.paint(Union(Sphere(H(0, -0.178, -0.085), 0.024 * s), Sphere(H(0.052, -0.078, -0.052), 0.022 * s),
                  Sphere(H(-0.052, -0.078, -0.052), 0.022 * s)), "blush", soft=0.02, value=1.0)
    # pointy chin + round cheek apples pushed up by the grin
    S.add(Sphere(H(0, -0.094, -0.142), 0.018 * s), 0.014)
    for sx in (1, -1):
        S.add(Ellipsoid(H(sx * 0.047, -0.082, -0.058), H.r(0.02, 0.015, 0.015)), 0.012)
    # lopsided sly grin: wide mouth line carved up into the cheeks (right corner higher)
    pts = [H(-0.038, -0.083, -0.094 + dzm), H(-0.022, -0.096, -0.103 + dzm), H(0, -0.1015, -0.1045 + dzm),
           H(0.022, -0.097, -0.1 + dzm), H(0.04, -0.082, -0.084 + dzm)]
    P = S.project(np.array(pts), offset=0.0)
    S.sub(Chain(list(P), 0.0024 * s), 0.004 * s)
    for sx, dz in ((1, 0.016), (-1, 0.006)):
        S.add(Sphere(H(sx * 0.043, -0.083, -0.09 + dz + dzm), 0.0055 * s), 0.006)     # corner dimples/cheek bulge
    S.paint(Union(Ellipsoid(H(0, -0.099, -0.0995 + dzm), H.r(0.03, 0.009, 0.0045)),
                  Ellipsoid(H(0, -0.097, -0.1078 + dzm), H.r(0.026, 0.009, 0.0055)), k=0.003), "lips", soft=0.003)
    anatomy.eyebrows(S, H, scowl=0.3, thick=1.25)


def big_ears(S, H):
    s = H.s
    for sx in (1, -1):
        pts = [H(sx * 0.088, 0.018, -0.03), H(sx * 0.125, 0.035, -0.008), H(sx * 0.165, 0.055, 0.026),
               H(sx * 0.198, 0.072, 0.062)]
        rr = [0.022 * s, 0.019 * s, 0.011 * s, 0.0032 * s]
        ref = tuple(norm(V(sx * 0.35, -1.0, 0.1)))
        S.add(Chain(pts, rr, squash=(0.32, 1.0), ref=ref), 0.006, mat="skin")
        inner = [p + V(*ref) * 0.006 * s for p in pts[:3]]
        S.sub(Chain(inner, [r * 0.55 for r in rr[:3]], squash=(0.3, 1.0), ref=ref), 0.004)
        S.paint(Chain(pts, [r * 1.3 for r in rr]), "blush", soft=0.01, value=0.7)


def big_foot(S, L, side):
    an, ball, toe = L["ankle_" + side], L["ball_" + side], L["toe_" + side]
    sx = 1 if side == "L" else -1
    S.add(RoundCone(an, an + V(0, 0.028, -0.03), 0.026, 0.026), 0.015)                  # heel
    S.add(RoundCone(an + V(0, 0.01, -0.02), ball + V(0, 0, 0.002), 0.026, 0.03, squash=(1.0, 1.5), ref=(0, 0, 1)),
          0.015)
    for i, (dx, ln, r) in enumerate(((-0.022, 0.046, 0.0135), (-0.004, 0.04, 0.0105), (0.012, 0.036, 0.0095),
                                     (0.026, 0.03, 0.0085))):
        b0 = ball + V(sx * dx, -0.004, -0.004)
        S.add(RoundCone(b0, b0 + V(sx * dx * 0.2, -ln, -0.008), r, r * 0.9), 0.006)
        S.add(Ellipsoid(b0 + V(sx * dx * 0.2, -ln + 0.004, -0.003), V(r * 0.7, r * 0.5, r * 0.3)), 0.002, mat="nail")


def sandal(S, snap, L, side):
    an, ball = L["ankle_" + side], L["ball_" + side]
    lo, hi = V(an[0] - 0.09, an[1] - 0.2, -0.05), V(an[0] + 0.09, an[1] + 0.1, 0.13)
    sole = Inter(RoundBox(V(an[0], (an[1] + ball[1]) / 2 - 0.02, 0.006), V(0.038, 0.1, 0.007), r=0.006),
                 Offset(snap, 0.02), k=0.002)
    S.add(Bounded(RoundBox(V(an[0], (an[1] + ball[1]) / 2 - 0.022, 0.007), V(0.042, 0.104, 0.007), r=0.006),
                  lo, hi), 0.002, mat="sole")
    for c, n, hw in ((ball + V(0, 0.012, 0.0), norm(V(0, 1, 0.25)), 0.008),
                     (an + V(0, -0.02, 0.0), norm(V(0, 1, -0.6)), 0.007),
                     (an + V(0, 0.0, 0.035), V(0, 0, 1), 0.007)):
        S.add(Bounded(Inter(Offset(snap, 0.004), Slab(c, n, hw), k=0.002), lo, hi), 0.0015, mat="leather")
    S.inter(HalfSpace(V(0, 0, 0.0), V(0, 0, -1)))


def cuff(S, snap, L, side):
    el, wr, b, Lf = BM.forearm_frame(L, side)
    c = el + b * Lf * 0.86
    S.add(Bounded(Inter(Offset(snap, 0.007), Slab(c, b, 0.026), k=0.002), wr - 0.12, wr + 0.12), 0.002, mat="tunic")


def hose(S, snap):
    reg = Inter(Offset(snap, 0.003), HalfSpace(V(0, 0, BELT_Z), V(0, 0, 1)), HalfSpace(V(0, 0, 0.055), V(0, 0, -1)),
                k=0.003)
    S.add(Bounded(reg, V(-0.25, -0.2, 0.03), V(0.25, 0.2, BELT_Z + 0.02)), 0.0, mat="hose")


def tunic(S, snap, L):
    t = 0.008
    nk = L["neck"]
    cuts = [BM.arm_cutter(L, s, t=0.55)[0] for s in ("L", "R")]           # sleeves to mid-upper-arm
    reg = Diff(Inter(Offset(snap, t), HalfSpace(V(0, 0, float(nk[2]) + 0.03), V(0, 0, 1)),
                     HalfSpace(V(0, 0, BELT_Z - 0.03), V(0, 0, -1)), k=0.004), Union(*cuts), k=0.004)
    S.add(Bounded(Displace(reg, 0.0015, 18.0, 2, seed=3), V(-0.4, -0.3, BELT_Z - 0.06), V(0.4, 0.3, 0.82)), 0.0,
          mat="tunic")
    for s in ("L", "R"):
        C, c, a = BM.arm_cutter(L, s, t=0.55)
        band = Inter(Offset(snap, t + 0.003), Slab(c - a * 0.007, a, 0.006), Sphere(c, 0.1), k=0.0015)
        S.add(Bounded(band, c - 0.11, c + 0.11), 0.0015, mat="tunic")


def kilt_params(S, z=BELT_Z - 0.01):
    c = V(0, 0.0, z)
    xs = ray_hit(S, c, V(1, 0, 0))[0]
    yf = ray_hit(S, c, V(0, -1, 0))[1]
    yb = ray_hit(S, c, V(0, 1, 0))[1]
    rx = float(xs) + 0.01
    ry = (float(yb) - float(yf)) / 2 + 0.01
    return dict(top_z=BELT_Z + 0.012, hem_z=0.3, r_top=rx, r_hem=rx * 1.3, squash=ry / rx, cy=float(yf + yb) / 2)


def hood(S, L, H):
    """Cowl + pointed hood: conforming cloth over the head/shoulders, face opening cut with a steep ellipsoid and a
    rolled hem on the kept side, floppy point drooping to the left."""
    s = H.s
    snap = S.snapshot()
    nk = L["neck"]
    face = Ellipsoid(H(0, -0.135, -0.048), H.r(0.084, 0.105, 0.108))
    cowl_keep = Inter(Sphere(V(0, 0.01, float(nk[2]) + 0.03), 0.2),
                      HalfSpace(V(0, 0, float(L["shoulder_L"][2]) - 0.075), V(0, 0.35, -1)), k=0.01)
    arms = Union(*[BM.arm_cutter(L, sd, t=0.32)[0] for sd in ("L", "R")])
    head_keep = Sphere(H(0, 0.01, 0.0), 0.2 * s)
    reg = Union(Inter(Offset(snap, 0.017), head_keep), Diff(Inter(Offset(snap, 0.02), cowl_keep), arms, k=0.004),
                k=0.02)
    tip = [H(0, 0.03, 0.07), H(0, 0.055, 0.15), H(0.025, 0.075, 0.215), H(0.07, 0.08, 0.25), H(0.115, 0.062,
                                                                                                 0.235)]
    reg = Union(reg, Chain(tip, [0.085 * s, 0.056 * s, 0.034 * s, 0.02 * s, 0.01 * s]), k=0.03)
    reg = Diff(reg, face, k=0.006)
    lo, hi = V(-0.36, -0.3, 0.45), V(0.36, 0.3, 1.25)
    S.add(Bounded(Displace(reg, 0.002, 16.0, 3, seed=19), lo, hi), 0.0, mat="hood")
    rim = Inter(Offset(snap, 0.021), Diff(Offset(face, 0.013), face), head_keep, k=0.002)
    S.add(Bounded(rim, lo, hi), 0.002, mat="hood")
    # patch on the hood side (sewn square)
    p = ray_hit(S, H(0, 0.0, 0.03), V(-0.8, 0.4, 0.5))
    n = S.grad(p[None])[0]
    S.add(RoundBox(p, V(0.022, 0.018, 0.003), basis(n)[:, [1, 2, 0]], r=0.003), 0.002, mat="tunic")


def rope_belt(S, snap):
    ring = []
    for i in range(49):
        a = i / 48 * 2 * math.pi
        ring.append(V(math.sin(a) * 0.3, -math.cos(a) * 0.3, BELT_Z + 0.004 * math.sin(3 * a)))
    P = S.project(np.array(ring), offset=0.004)
    S.add(Chain(list(P), 0.0085, margin=0.02), 0.002, mat="rope")
    # knot + pouch on the right hip
    kp = ray_hit(S, V(0, 0, BELT_Z), V(-0.4, -1, 0))
    S.add(Sphere(kp, 0.014), 0.003, mat="rope")
    pp = ray_hit(S, V(0, 0, BELT_Z - 0.04), V(-1, -0.3, 0))
    nrm = S.grad(pp[None])[0]
    S.add(Ellipsoid(pp + nrm * 0.02 + V(0, 0, -0.01), V(0.03, 0.028, 0.038)), 0.008, mat="leather")
    S.add(Ellipsoid(pp + nrm * 0.024 + V(0, 0, 0.022), V(0.026, 0.024, 0.01)), 0.004, mat="leather_dark")


def hand_sculpt(L, side):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    el, wr = L["elbow_" + side], L["wrist_" + side]
    limb(S, el, wr, 0.024, 0.019, k=0.0)
    anatomy.hand(S, L, side, "relaxed", STYLE)
    anatomy.hand_details(S, L, side)
    el, wr, b, Lf = BM.forearm_frame(L, side)
    S.inter(HalfSpace(el + b * Lf * HAND_CUT_T, -b))
    return S


def skirt(kp):
    """Flared tunic skirt in 6 slit panels (kilt chains) with a scalloped hem."""
    S = Sculpt(materials=MATERIALS, default_mat="tunic")
    cy = kp["cy"]
    n = 6
    for i in range(n):
        a_c = (i + 0.5) / n * 2 * math.pi
        layer = i % 2
        a_half = math.pi / n * (1.06 if layer else 0.97)
        hz = kp["hem_z"] - 0.008 * layer
        cone = RoundCone(V(0, cy, kp["top_z"] + 0.04), V(0, cy + 0.008, hz - 0.05), kp["r_top"] - 0.01 + 0.004 * layer,
                         kp["r_hem"] + 0.02 + 0.006 * layer, squash=(kp["squash"], 1.0))
        sh = Shell(cone, 0.0045)
        d0 = V(math.sin(a_c - a_half), -math.cos(a_c - a_half), 0)
        d1 = V(math.sin(a_c + a_half), -math.cos(a_c + a_half), 0)
        n0 = norm(np.cross(V(0, 0, 1), d0)) * -1.0
        n1 = norm(np.cross(V(0, 0, 1), d1))
        wc = V(0, cy, 0)
        # scalloped hem: a big ellipsoid per panel instead of a flat cut
        scal = Ellipsoid(V(math.sin(a_c) * 0.2, cy - math.cos(a_c) * 0.2 * kp["squash"], hz + 0.1),
                         V(0.5, 0.5, 0.115))
        reg = Inter(sh, HalfSpace(wc, n0), HalfSpace(wc, n1), scal, HalfSpace(V(0, 0, kp["top_z"]), V(0, 0, 1)),
                    k=0.004)
        S.add(Bounded(Displace(reg, 0.0015, 20.0, 2, seed=60 + i), V(-0.3, -0.3, hz - 0.04),
                      V(0.3, 0.3, kp["top_z"] + 0.03)), 0.0, mat="tunic")
    return S


def sack(variant, L, S_body=None):
    """HUGE lumpy sack (rigid to chest): pot bulges, sewn patch, gathered neck tied with rope, frilled opening,
    rope straps over both shoulders; blue = a glazed pot rim peeks out, green = a roast drumstick."""
    S = Sculpt(materials=SACK_MATS, default_mat="sack")
    rng = np.random.RandomState(5 if variant == "blue" else 6)
    c = V(0, 0.27, 0.64)
    body = Ellipsoid(c, V(0.25, 0.19, 0.29))
    S.add(Displace(body, 0.006, 7.0, 3, seed=2), 0.0, mat="sack")
    for i in range(7):                                 # pots/meat pressing through the cloth
        a = rng.uniform(-2.4, 2.4)
        z = rng.uniform(0.45, 0.82)
        d = norm(V(math.sin(a), -math.cos(a) * 0.4 + 0.9, (z - 0.64) * 1.2))
        p = c + V(d[0] * 0.19, d[1] * 0.13, (z - 0.64))
        S.add(Sphere(p, rng.uniform(0.07, 0.1)), 0.05, mat="sack")
    S.add(Ellipsoid(c + V(0, 0.01, -0.2), V(0.21, 0.16, 0.12)), 0.06, mat="sack")      # sagging bottom
    # gathered neck + rope tie + frill
    top = V(0, 0.29, 0.93)
    S.add(RoundCone(top - V(0, 0, 0.04), top + V(0, 0.01, 0.06), 0.085, 0.05), 0.04, mat="sack")
    for j in range(10):                                # gathers (vertical folds, raised -- never carved holes)
        a = j / 10 * 2 * math.pi
        S.add(Capsule(top + V(math.cos(a) * 0.078, math.sin(a) * 0.078, -0.05),
                      top + V(math.cos(a) * 0.05, math.sin(a) * 0.05, 0.05), 0.009), 0.012, mat="sack")
    S.add(Torus(top + V(0, 0.004, 0.035), 0.056, 0.011), 0.004, mat="rope")
    S.add(Sphere(top + V(0.05, -0.03, 0.03), 0.017), 0.004, mat="rope")
    S.add(Chain([top + V(0.055, -0.04, 0.02), top + V(0.07, -0.06, -0.04), top + V(0.075, -0.065, -0.1)], 0.008),
          0.003, mat="rope")
    frill = Diff(Torus(top + V(0, 0.01, 0.1), 0.07, 0.03, squash=0.6), Sphere(top + V(0, 0.01, 0.14), 0.07), k=0.01)
    S.add(Displace(frill, 0.006, 30.0, 2, seed=9), 0.02, mat="sack")
    if variant == "blue":                              # glazed pot rim + neck in the opening
        pc = top + V(0, 0.01, 0.13)
        S.add(RoundCone(pc - V(0, 0, 0.03), pc + V(0, 0, 0.02), 0.045, 0.034), 0.006, mat="pot")
        S.add(Torus(pc + V(0, 0, 0.024), 0.04, 0.009), 0.004, mat="pot")
        S.sub(Sphere(pc + V(0, 0, 0.052), 0.033), 0.004)
    else:                                              # drumstick: meat mass + bone with knob
        mc = top + V(-0.01, 0.0, 0.12)
        S.add(Ellipsoid(mc, V(0.05, 0.045, 0.04)), 0.01, mat="meat")
        b0, b1 = mc + V(0.02, -0.01, 0.03), mc + V(0.07, -0.05, 0.12)
        S.add(Capsule(b0, b1, 0.012), 0.004, mat="bone")
        for sx in (1, -1):
            S.add(Sphere(b1 + V(sx * 0.012, 0.004, 0.006), 0.016), 0.004, mat="bone")
    # sewn patch on the right side
    pp = ray_hit(S, c, V(-0.9, 0.2, 0.2), r_max=0.5)
    n = S.grad(pp[None])[0]
    S.add(RoundBox(pp, V(0.055, 0.05, 0.004), basis(n, V(0, 0, 1))[:, [1, 2, 0]], r=0.005), 0.004, mat="sack_patch")
    # rope straps over the shoulders (front), from the sack top round under the armpits back to the sack
    for sx in (1, -1):                   # backpack-style loops: sack top -> over the shoulder -> down the chest ->
        mid = [V(sx * 0.075, 0.03, 0.73), V(sx * 0.08, -0.07, 0.68), V(sx * 0.085, -0.1, 0.6),
               V(sx * 0.1, -0.075, 0.53), V(sx * 0.115, 0.0, 0.52)]           # under the armpit -> back into the sack
        if S_body is not None:
            mid = list(S_body.project(np.array(mid), offset=0.009))
        pts = [V(sx * 0.06, 0.16, 0.8)] + mid + [V(sx * 0.13, 0.14, 0.53)]
        P, _ = anatomy.resample(np.array(pts), step=0.01)
        if S_body is not None:
            P[1:-1] = S_body.project(P[1:-1], offset=0.009)
        S.add(Chain(list(P), 0.0095, margin=0.02), 0.004, mat="rope")
    return S, top


# ============================================================================ palette + painters
# Value ladder: face/ears/hands (warm pink-tan skin ~56%, red nose/ears) under a near-black umber hood (~11%) = the
# face pops out of the dark cowl; mustard tunic ~44%; sack = the big saturated shape: blue ~30% / green ~38% luma,
# brightest chroma on screen; striped hose cream/umber; sandals mid leather. Rope pale straw ~55%.
PAL = dict(
    skin=shaders.srgb(222, 162, 128), skin_warm=shaders.srgb(226, 96, 84), skin_cool=shaders.srgb(150, 110, 104),
    lips=shaders.srgb(150, 70, 66), skin_rough=0.6,
    iris=shaders.srgb(120, 170, 60), sclera=shaders.srgb(230, 222, 200),
    brow=shaders.srgb(40, 30, 26), brow_hi=shaders.srgb(90, 70, 60), brow_hi_amt=0.04, brow_rough=0.85,
    hair=shaders.srgb(40, 30, 26),
    hood=shaders.srgb(46, 36, 32), tunic=shaders.srgb(178, 132, 50), hose_a=shaders.srgb(206, 188, 150),
    hose_b=shaders.srgb(70, 44, 36),
    leather=shaders.srgb(116, 78, 48), leather_worn=shaders.srgb(170, 124, 84),
    leather_dark=shaders.srgb(52, 36, 26), leather_dark_worn=shaders.srgb(100, 72, 52),
    sole=shaders.srgb(70, 48, 32), rope=shaders.srgb(190, 164, 110), iron=shaders.srgb(90, 90, 96),
    iron_patina=shaders.srgb(96, 58, 40), iron_patina_amt=0.5,
    sack=shaders.srgb(50, 96, 206), sack_patch=shaders.srgb(160, 130, 80),
    pot=shaders.srgb(40, 140, 240), meat=shaders.srgb(150, 70, 36), bone=shaders.srgb(232, 220, 196),
    bone_dark=shaders.srgb(120, 100, 76),
)
VAR_PAL = {"blue": dict(sack=shaders.srgb(48, 92, 210), sack_patch=shaders.srgb(170, 136, 80)),
           "green": dict(sack=shaders.srgb(62, 150, 52), sack_patch=shaders.srgb(150, 110, 70))}


def p_hose(c, pal):
    """Striped hose: bands around the leg (world Z), rolled wrinkles darker."""
    z = c.P[:, 2]
    band = 0.5 + 0.5 * np.sin(z * 2 * math.pi / 0.034)
    m = shaders.smooth01(band, 0.42, 0.58)
    rgb = shaders.mix(np.tile(pal["hose_b"], (c.n, 1)), pal["hose_a"], m)
    n1 = c.noise(20.0, 2, 77)
    rgb *= (0.92 + 0.1 * n1)[:, None]
    rgb = shaders.mix(rgb, rgb * 0.5, 0.7 * c.cav)
    return shaders.out(c.n, rgb, 0.85)


def p_sack(c, pal, key="sack"):
    """Coarse burlap: dyed, weave noise, darker folds/gathers, dusty light ridges, stitched seam lines."""
    n1 = c.noise(6.0, 3, 88)
    n2 = c.noise(140.0, 1, 89)
    rgb = np.tile(pal[key], (c.n, 1)) * (0.9 + 0.14 * n1 + 0.06 * n2)[:, None]
    rgb = shaders.mix(rgb, rgb * 0.42, np.clip(c.cav * 1.1, 0, 1))
    rgb = shaders.mix(rgb, np.minimum(pal[key] * 1.35 + 0.05, 1), 0.35 * c.ridge)
    return shaders.out(c.n, rgb, np.clip(0.86 + 0.06 * n1, 0.5, 0.95))


def p_pot(c, pal):
    rgb = np.tile(pal["pot"], (c.n, 1))
    rgb = shaders.mix(rgb, shaders.srgb(210, 240, 255), 0.5 * c.ridge)
    rgb = shaders.mix(rgb, rgb * 0.4, 0.6 * c.cav)
    return shaders.out(c.n, rgb, 0.18, 0.0)


def p_meat(c, pal):
    n1 = c.noise(30.0, 3, 90)
    rgb = np.tile(pal["meat"], (c.n, 1)) * (0.85 + 0.25 * n1)[:, None]
    rgb = shaders.mix(rgb, shaders.srgb(70, 30, 16), 0.6 * c.cav)
    rgb = shaders.mix(rgb, shaders.srgb(200, 120, 60), 0.4 * c.ridge)
    return shaders.out(c.n, rgb, 0.45, 0.0)


def p_bone(c, pal):
    n1 = c.noise(20.0, 3, 81)
    rgb = np.tile(pal["bone"], (c.n, 1)) * (0.94 + 0.08 * n1)[:, None]
    rgb = shaders.mix(rgb, pal["bone_dark"], shaders.smooth01(c.cav, 0.05, 0.45) * 0.8)
    return shaders.out(c.n, rgb, 0.55, 0.0)


def p_rope(c, pal):
    P = c.P
    tw = 0.5 + 0.5 * np.sin((P[:, 0] + P[:, 1] + P[:, 2]) * 700.0)
    rgb = np.tile(pal["rope"], (c.n, 1)) * (0.75 + 0.3 * tw)[:, None]
    rgb = shaders.mix(rgb, rgb * 0.5, 0.6 * c.cav)
    return shaders.out(c.n, rgb, 0.9)


PAINTERS = {"hood": lambda c, pal: BM.p_rag(c, pal, "hood"), "tunic": lambda c, pal: BM.p_rag(c, pal, "tunic"),
            "hose": p_hose, "rope": p_rope, "sack": p_sack, "sack_patch": lambda c, pal: p_sack(c, pal, "sack_patch"),
            "pot": p_pot, "meat": p_meat, "bone": p_bone, "iron": lambda c, pal: shaders.p_metal(c, pal, "iron")}


def var_pal(v):
    p = dict(PAL)
    p.update(VAR_PAL[v])
    return p


# ============================================================================ previews
MAT_COLORS = {"skin": (0.75, 0.5, 0.4), "eye": (0.9, 0.9, 0.88), "nail": (0.8, 0.6, 0.55), "brow": (0.1, 0.08, 0.07),
              "hood": (0.12, 0.09, 0.08), "tunic": (0.6, 0.42, 0.12), "hose": (0.6, 0.55, 0.45),
              "leather": (0.35, 0.22, 0.12), "leather_dark": (0.12, 0.08, 0.06), "sole": (0.2, 0.13, 0.08),
              "rope": (0.65, 0.55, 0.35), "iron": (0.3, 0.3, 0.32), "sack": (0.1, 0.25, 0.7),
              "sack_patch": (0.5, 0.4, 0.25), "pot": (0.1, 0.5, 0.95), "meat": (0.5, 0.2, 0.08),
              "bone": (0.9, 0.85, 0.75)}


def preview_main(args):
    meshutil.clear_scene()
    L = rig.landmarks(THIEF)
    t0 = time.time()
    out = args.out or DEV
    os.makedirs(out, exist_ok=True)
    preview.setup_workbench("MATERIAL")
    S, info = body_sculpt(L)
    if args.preview == "head":
        charkit.mesh_sculpt(S, "head", args.h or 0.0012, V(-0.25, -0.26, 0.6), V(0.25, 0.22, 1.26), colors=MAT_COLORS)
        views = [dict(target=(0, -0.03, 0.9), ortho=0.5, yaw=y, dist=3, pitch=3) for y in (0, 35, 90)]
        preview.render_views(os.path.join(out, "thief_head.png"), views, res=(700, 700))
    else:
        base = [charkit.mesh_sculpt(S, "body", args.h or 0.0025, colors=MAT_COLORS),
                charkit.mesh_sculpt(skirt(info["kilt"]), "skirt", 0.002, colors=MAT_COLORS)]
        for s in ("L", "R"):
            w = L["wrist_" + s]
            base.append(charkit.mesh_sculpt(hand_sculpt(L, s), "hand_" + s, 0.0012, w - 0.1, w + 0.1,
                                            colors=MAT_COLORS))
        for i, v in enumerate(("blue", "green")):
            Ss, _ = sack(v, L, S)
            sm = charkit.mesh_sculpt(Ss, "sack_" + v, 0.0025, colors=MAT_COLORS)
            if v == "green":
                for m_i, m in enumerate(sm.data.materials):
                    if m.name.startswith("clay_sack") and "patch" not in m.name:
                        sm.data.materials[m_i] = preview.clay_material("clay_sack_g", (0.15, 0.5, 0.1))
            dx = V(i * 0.75, 0, 0)
            sm.location = dx
            if i:
                for b in base:
                    o = meshutil.duplicate(b, b.name + "_2")
                    o.location = dx
        views = [dict(target=(0.375, 0, 0.62), ortho=1.9, yaw=y, dist=6, pitch=4) for y in (0, 40, 120)]
        preview.render_views(os.path.join(out, "thief_full.png"), views, res=(760, 700))
    print(f"[thief] preview {args.preview} done in {time.time()-t0:.1f}s")


# ============================================================================ build
def crotch_mask(P):
    ax = np.clip(1.0 - (np.abs(P[:, 0]) - 0.02) / 0.03, 0, 1)
    az = np.clip(1.0 - np.abs(P[:, 2] - (LEG_GAP_TOP + 0.03)) / 0.06, 0, 1)
    return ax * az * (np.abs(P[:, 1]) < 0.15)


def build(args):
    T0 = time.time()
    fast = args.fast
    res = 1024 if fast else 2048
    h_body, h_head, h_hand, h_kilt, h_sack = ((0.003, 0.0012, 0.0009, 0.002, 0.002) if fast else
                                              (0.0016, 0.0008, 0.0006, 0.0012, 0.0012))
    meshutil.clear_scene()
    device = pipeline.setup_cycles(args.device)
    L = rig.landmarks(THIEF)
    variants = args.variants.split(",") if args.variants else list(VARIANTS)
    report = {"asset": ASSET, "device": device, "fast": fast, "res": res, "parts": {}, "variants": {}}

    t = time.time()
    S, info = body_sculpt(L)
    H = info["head"]["H"]
    KP = info["kilt"]
    report["kilt"] = KP
    Sk = skirt(KP)
    Sh = {s: hand_sculpt(L, s) for s in ("L", "R")}
    G = {"sack_" + v: sack(v, L, S)[0] for v in variants}
    pipeline.log(f"sculpts ready {time.time()-t:.1f}s ({len(S.ops)} body ops)")
    L["kilt_chain_pts"] = charkit.kilt_chain_points(KP, KILT_CHAIN)
    arm = rig.build_armature(L, ASSET, hair_chain=0, kilt_chain=KILT_CHAIN)

    t = time.time()
    his = {}
    if args.stage != "skin":
        body_hi = pipeline.sculpt_mesh(S, "body_hi", h_body, drop_box=HEAD_BOX)
        charkit.drop_islands(body_hi, h_body)
        head_hi = pipeline.sculpt_mesh(S, "head_hi", h_head, HEAD_BOX[0] - 0.01, HEAD_BOX[1] + 0.01, keep_box=HEAD_BOX)
        his["body"] = [body_hi, head_hi]
        for s in ("L", "R"):
            w = L["wrist_" + s]
            his["hand_" + s] = [pipeline.sculpt_mesh(Sh[s], "hand_hi_" + s, h_hand, w - 0.1, w + 0.1)]
        his["kilt"] = [pipeline.sculpt_mesh(Sk, "kilt_hi", h_kilt)]
        for nm, Sg in G.items():
            his[nm] = [pipeline.sculpt_mesh(Sg, nm + "_hi", h_sack)]
    pipeline.log(f"HI meshes {time.time()-t:.1f}s")

    t = time.time()
    hb0, hb1 = HEAD_BOX

    def in_head(P):
        return np.all((P >= hb0) & (P <= hb1), axis=1)
    h_lo = 0.0026 if not fast else 0.0032
    los = {}
    los["body"] = pipeline.lowpoly(S, "body_lo", h_lo, args.body_tris, regions=[(in_head, args.head_tris)],
                                   symmetry=False,
                                   clean=lambda o: report.__setitem__("islands_dropped", charkit.drop_islands(o, h_lo)))
    for s in ("L", "R"):
        w = L["wrist_" + s]
        los["hand_" + s] = pipeline.lowpoly(Sh[s], "hand_lo_" + s, 0.0013, args.hand_tris, w - 0.1, w + 0.1,
                                            symmetry=False)
    los["kilt"] = pipeline.lowpoly(Sk, "kilt_lo", 0.0022, args.kilt_tris)
    for nm, Sg in G.items():
        los[nm] = pipeline.lowpoly(Sg, nm + "_lo", 0.003, args.sack_tris, symmetry=False,
                                   clean=lambda o: charkit.drop_islands(o, 0.003, min_verts=30))
    for o in los.values():
        charkit.drop_islands(o, 0.0036, min_verts=24)
        o.data.validate()
    report["geom_qa"] = {k: charkit.geom_qa(o) for k, o in los.items()}
    for k, o in los.items():
        report["parts"][k] = meshutil.tri_count(o)
    pipeline.log(f"LO meshes {time.time()-t:.1f}s tris={report['parts']}")

    t = time.time()
    body_lo = los["body"]
    Pb = meshutil.get_verts(body_lo)
    body_bones = [b.name for b in arm.data.bones if b.use_deform and not b.name.startswith(("kilt_", "hair_"))]
    body_W = skin.skin(body_lo, arm, method=args.skin, S=S, allowed=body_bones,
                       overrides=[(charkit.head_mask(H, reach=0.3), "head"), (crotch_mask, "hips")] +
                                 [(charkit.wrist_mask(L, s, beyond=0.02, reach=0.1), "hand_" + s)
                                  for s in ("L", "R")])
    for s in ("L", "R"):
        skin.skin(los["hand_" + s], arm, method="sdf", allowed=["forearm_" + s, "hand_" + s],
                  overrides=[(charkit.wrist_mask(L, s, reach=0.1), "hand_" + s)], smooth=2)
    charkit.skin_kilt(los["kilt"], arm, KP, KILT_CHAIN)
    for nm in G:
        charkit.rigid_bind(los[nm], arm, "chest")
    pipeline.log(f"skinning {time.time()-t:.1f}s")
    common = ["body", "hand_L", "hand_R", "kilt"]
    if args.stage == "skin":
        obs = [los[k] for k in common] + [los[list(G)[0]]]
        for o in obs:
            pipeline.strip_for_export(o)
        body = meshutil.join(obs, ASSET + "_mesh")
        qa = skin.stretch_report(body, arm)
        pipeline.log("stretch QA: " + json.dumps(qa))
        pipeline.export_glb(args.out or os.path.join(ROOT, "progress", "tmp", "thief_skin_test.glb"), [arm, body],
                            scene_name=ASSET)
        return

    t = time.time()
    report["uv_refolded"] = charkit.body_unwrap(body_lo, arm, body_W, H, face_density=FACE_DENSITY,
                                                face_box=(-0.03, -0.17, 0.05))
    for s in ("L", "R"):
        charkit.smart_uv(los["hand_" + s], 66.0, 1.3)
    charkit.smart_uv(los["kilt"], 70.0, 0.9)
    for nm in G:
        charkit.smart_uv(los[nm], 62.0, 0.8)
    order = common + list(G)
    report["uv_fill"] = pipeline.pack_atlas_shape([los[k] for k in order], margin_px=6 if not fast else 4, res=res)
    pipeline.log(f"UV atlas {time.time()-t:.1f}s")

    extra_p = dict(eyes=info["head"]["eyes"], eye_r=info["head"]["eye_r"], z_knee=L["knee_L"][2],
                   z_chest=L["chest"][2])
    sculpt_of = {"body": S, "hand_L": Sh["L"], "hand_R": Sh["R"], "kilt": Sk}
    sculpt_of.update(G)
    for k, lst in his.items():
        for o in lst:
            shaders.assign_bake_materials(o, sculpt_of[k].materials, prefix=f"bk_{k}_", kinds=KINDS)
    all_hi = [o for lst in his.values() for o in lst]
    ext = {"body": (0.008, 0.02), "hand_L": (0.004, 0.01), "hand_R": (0.004, 0.01), "kilt": (0.004, 0.01)}
    for v in variants:
        tt = time.time()
        pal = var_pal(v)
        parts = common + VARIANTS[v]
        for k in parts:
            for o in his[k]:
                shaders.paint_mesh(o, sculpt_of[k].materials, L, pal, extra_p, painters=PAINTERS)
        for o in all_hi + list(los.values()):
            pipeline.set_ray_visibility(o, False)
        jobs = [(los[k], his[k]) + ext.get(k, (0.006, 0.016)) for k in parts]
        B = pipeline.Baker(res, jobs, shaders.set_pass, [los[k] for k in parts], [o for k in parts for o in his[k]])
        maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 24 if fast else 48),
                             ("normal", "NORMAL", 4 if fast else 8)])
        prefix = f"{ASSET}_{v}"
        tex = charkit.composite_maps(maps, OUT_TEX, prefix)
        mat = pipeline.final_material("M_" + prefix, tex["albedo"], tex["normal"], tex["orm"])
        dups = []
        for k in parts:
            o = meshutil.duplicate(los[k], f"{k}_{v}")
            o.data.materials.clear()
            o.data.materials.append(mat)
            pipeline.strip_for_export(o)
            dups.append(o)
        bpy.context.view_layer.update()
        body = meshutil.join(dups, prefix + "_mesh")
        body.data.polygons.foreach_set("material_index", np.zeros(len(body.data.polygons), np.int32))
        rep = {"tris": meshutil.tri_count(body)}
        qa = skin.stretch_report(body, arm)
        rep["stretch_qa"] = {k: dict(bad=q["bad"], soft=q["soft"], pairs=q["pairs"]) for k, q in qa.items()}
        pipeline.log(f"[{v}] stretch QA: " + ", ".join(f"{k}: bad {q['bad']} soft {q['soft']}" for k, q in qa.items()))
        out = os.path.join(OUT_MODELS, prefix + ".glb")
        pipeline.export_glb(out, [arm, body], scene_name=prefix)
        rep["glb"] = out
        rep["glb_mb"] = os.path.getsize(out) / 1e6
        rep["seconds"] = time.time() - tt
        if v == "blue":
            shutil.copyfile(out, os.path.join(OUT_MODELS, ASSET + ".glb"))
        bpy.data.objects.remove(body, do_unlink=True)
        report["variants"][v] = rep
        pipeline.log(f"[{v}] DONE {out} ({rep['glb_mb']:.1f} MB, {rep['tris']} tris) {rep['seconds']:.0f}s")
        pipeline.write_json(os.path.join(HERE, "out", "thief_report.json"), report)
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "thief_report.json"), report)
    pipeline.log(f"DONE {ASSET} {variants} in {report['seconds']:.0f}s")


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", default=None)
    ap.add_argument("--h", type=float, default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--stage", default="all")
    ap.add_argument("--variants", default=None)
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--skin", default="sdf")
    ap.add_argument("--body-tris", type=int, default=7200)
    ap.add_argument("--head-tris", type=int, default=3600)
    ap.add_argument("--hand-tris", type=int, default=600)
    ap.add_argument("--kilt-tris", type=int, default=800)
    ap.add_argument("--sack-tris", type=int, default=2200)
    return ap.parse_args(argv)


if __name__ == "__main__":
    a = parse()
    if a.preview:
        preview_main(a)
    else:
        build(a)
