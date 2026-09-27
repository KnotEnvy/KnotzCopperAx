"""Build the Viper Maiden (Golden Axe amazon DNA, serpent cult) -- jade / crimson / dusk + the Wyrm Rider captain.

Usage (headless, from the project root):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_enemy_viper.py -- [options]
Options:
  --preview full                     clay renders to progress/shots/enemies-art-3/dev/ (no export)
  --fast                             coarser hi-poly + 1024 atlas
  --stage skin                       LO + weights + stretch QA only (progress/tmp/viper_skin_test.glb)
  --tiers jade,crimson,dusk,captain  export only these tiers
Default: public/assets/models/enemy_viper_<tier>.glb (+ copy jade -> enemy_viper.glb), textures
public/assets/textures/enemy_viper_<tier>_*.png, report blender/out/viper_report.json.

Design: an agile serpent-cult warrior in FULL practical armour (nothing sexualised): a black leather body suit from
wrist to boot, an emerald scale cuirass with a high neckline, scale vambraces + greaves, a long split war-skirt
(emerald panels, black border) to the knee over the leggings, a bone-vertebra belt, a bone pauldron on the left
shoulder. The silhouette hook is the SNAKE-HOOD cowl: a scaled cowl framing the face with a bone rim, a wide cobra
flange behind the head (bone 'spectacle' marks on the back) and a viper-head crest over the brow with two bone fangs.
A black serpent mask is painted across the eyes. Weapon: weapon_whip_spear.glb (segmented bone-and-iron whip-spear).
Tiers: jade (emerald/black/bone), crimson (oxblood scales + crimson skirt), dusk (violet), captain (Wyrm Rider boss:
bright emerald + gold trim, tall bone spine crest on the hood, a second pauldron, black-and-gold skirt).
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
import build_hero_seraphine as BH
importlib.reload(BH)

from lib.sdf import (V, norm, rot, basis, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff,
                     Bounded, Offset, RoundCone, RoundBox, Torus, Slab, Shell, Displace, SymX)
from lib.charkit import ray_hit, trace_in

ROOT = os.path.dirname(HERE)
OUT_MODELS = os.path.join(ROOT, "public", "assets", "models")
OUT_TEX = os.path.join(ROOT, "public", "assets", "textures")
DEV = os.path.join(ROOT, "progress", "shots", "enemies-art-3", "dev")
ASSET = "enemy_viper"

VIPER = dict(
    height=1.8, head_h=0.226,
    shoulder_x=0.182, shoulder_z=1.47, clav_in_x=0.02,
    hip_x=0.09, hip_joint_z=0.925, pelvis_z=0.972,
    knee_z=0.5, ankle_z=0.082, foot_len=0.24, stance_x=0.1,
    spine_z=1.085, chest_z=1.255, neck_z=1.487, head_base_z=1.59,
    upperarm=0.3, forearm=0.262, hand=0.186,
    arm_down=40.0, arm_fwd=6.0, elbow_bend=10.0,
)
STYLE = dict(muscle=0.85, defin=0.5, fat=0.0, chest=0.88, lats=0.8, traps=0.65, waist=0.8, delts=0.9, arm=0.78,
             forearm=0.8, neck=0.65,
             brow=0.75, jaw=0.86, scowl=1.2, cheek=1.25, chin=1.0, nose_bump=0.3, squint=1.3, nose_len=0.8,
             nose_w=0.88, lip=1.0, mouth_w=0.95, eye=1.0, skull_w=0.95, skull_h=1.0, ear=0.9, fem=1.0)
MATERIALS = ["skin", "eye", "nail", "brow", "suit", "scale", "cloth", "cloth_trim", "leather", "leather_dark", "sole",
             "bone", "trim", "bronze"]
GEAR_MATS = ["scale", "suit", "bone", "trim"]
KINDS = {"suit": "leather", "scale": "leather", "cloth_trim": "cloth", "bone": "nail", "trim": "bronze"}
WRIST_CUT_T = 0.9
HAND_CUT_T = 0.84
GRIP_R = 0.017
BELT_Z = 1.0
KILT_CHAIN = 2
LEG_GAP_TOP = 0.83
HEAD_BOX = (V(-0.13, -0.15, 1.56), V(0.13, 0.14, 1.81))
TIERS = {
    "jade": ["hood", "pauldron_L"],
    "crimson": ["hood", "pauldron_L"],
    "dusk": ["hood", "pauldron_L"],
    "captain": ["hood_captain", "pauldron_L", "pauldron_R"],
}


def forearm_frame(L, side):
    return BM.forearm_frame(L, side)


# ============================================================================ body
def body_sculpt(L):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    info = {"arms": {}, "legs": {}}
    T = anatomy.torso(S, L, STYLE)
    anatomy.E(S, T, (0.125, 0.012, 0.99), (0.08, 0.088, 0.105), k=0.05, sym=True)      # hips
    anatomy.E(S, T, (0.066, -0.075, 1.43), (0.066, 0.052, 0.062), M=rot(0, 0, 10), k=0.045, sym=True)
    for s in ("L", "R"):
        info["arms"][s] = anatomy.arm(S, L, s, STYLE)
        info["legs"][s] = anatomy.leg(S, L, s, STYLE)
        anatomy.foot(S, L, s)
    info["head"] = anatomy.head(S, L, STYLE)
    H = info["head"]["H"]
    anatomy.torso_details(S, L, STYLE)
    for s, ai in info["arms"].items():
        anatomy.arm_details(S, L, s, STYLE, ai)
    face_paint(S, H, info["head"])
    snap = S.snapshot()
    for s in ("L", "R"):
        el, wr, b, Lf = forearm_frame(L, s)
        c = el + b * Lf * WRIST_CUT_T
        S.sub(Bounded(Inter(HalfSpace(c, -b), Sphere(wr, 0.17)), wr - 0.17, wr + 0.17))
    body_suit(S, snap, L)
    for s in ("L", "R"):
        gear.boot(S, snap, L, s, info["legs"][s], top=0.46, thick=0.009)
    cuirass(S, snap, L)
    snap2 = S.snapshot()
    for s in ("L", "R"):
        vambrace(S, snap2, L, s)
        greave(S, snap2, L, s)
    gear.belt(S, snap2, L, z=BELT_Z, half=0.03, thick=0.016, buckle=False)
    vertebra_belt(S, L)
    anatomy.separate_legs(S, L, top_z=LEG_GAP_TOP, gap=0.014)
    info["kilt"] = kilt_params(S)
    return S, info


def face_paint(S, H, hi):
    """Black serpent mask across the eyes sweeping back to the temples as two fangs, chin stripes, dark lips."""
    s = H.s
    S.paint(Union(Ellipsoid(H(0, -0.085, -0.02), H.r(0.084, 0.05, 0.017)),
                  Ellipsoid(H(0.066, -0.06, -0.03), H.r(0.022, 0.04, 0.03)),
                  Ellipsoid(H(-0.066, -0.06, -0.03), H.r(0.022, 0.04, 0.03)), k=0.008), "tattoo", soft=0.006, value=1.0)
    for sx in (1, -1):                                          # fang points under the eyes
        S.paint(Capsule(H(sx * 0.036, -0.1, -0.03), H(sx * 0.03, -0.1, -0.058), 0.006 * s), "tattoo", soft=0.004,
                value=1.0)
    S.paint(Capsule(H(0, -0.11, -0.115), H(0, -0.1, -0.145), 0.005 * s), "tattoo", soft=0.004, value=1.0)
    dzm = hi["mouth_dz"]
    S.paint(Union(Ellipsoid(H(0, -0.099, -0.0995 + dzm), H.r(0.022, 0.009, 0.0045)),
                  Ellipsoid(H(0, -0.097, -0.1078 + dzm), H.r(0.02, 0.009, 0.0055)), k=0.003), "lips", soft=0.003)


def body_suit(S, snap, L):
    """Black leather suit wrist -> ankle, up the neck under the cowl (no bare skin below the jaw)."""
    nk = L["neck"]
    reg = Inter(Offset(snap, 0.004), HalfSpace(V(0, 0, float(nk[2]) + 0.075), V(0, 0, 1)), k=0.004)
    S.add(Bounded(Displace(reg, 0.0008, 30.0, 2, seed=5), V(-0.8, -0.4, 0.1), V(0.8, 0.4, float(nk[2]) + 0.1)), 0.0,
          mat="suit")
    # seams / quilting lines down the arms + legs (recessed stitching)
    for s in ("L", "R"):
        for a_, b_ in (("shoulder_", "wrist_"), ("hip_", "ankle_")):
            a, b = L[a_ + s], L[b_ + s]
            ax = norm(b - a)
            for t in np.linspace(0.15, 0.85, 5):
                c = a + (b - a) * t
                S.sub(Bounded(Inter(Slab(c, ax, 0.0014), Offset(snap, 0.006), Sphere(c, 0.1)), c - 0.12, c + 0.12),
                      0.0015)


def cuirass(S, snap, L):
    """Emerald scale cuirass (high neckline, capped armholes), leather rims, bone clasp on the sternum."""
    t = 0.011
    z_lo = BELT_Z - 0.03
    nk = L["neck"]
    NC = BM.neck_cutter(L, r0=0.07)
    cuts = []
    for s_, sx in (("L", 1), ("R", -1)):      # armhole ball lateral-low of the joint (steep cut angles) + arm capsule
        sh_, el_ = L["shoulder_" + s_], L["elbow_" + s_]
        c_ = sh_ + V(sx * 0.095, 0.0, -0.035)
        cuts.append(Union(Sphere(c_, 0.118), Capsule(c_, el_, 0.068)))
    C = Union(NC, *cuts)
    lo, hi = V(-0.35, -0.3, z_lo - 0.03), V(0.35, 0.3, float(nk[2]) + 0.1)
    below = HalfSpace(V(0, 0, z_lo), V(0, 0, -1))
    reg = Diff(Inter(Offset(snap, t), below, k=0.004), C, k=0.004)
    S.add(Bounded(BH.ScaleField(reg, amp=0.0026), lo, hi), 0.0, mat="scale")
    band = Diff(Offset(C, 0.007), C)
    S.add(Bounded(Inter(Offset(snap, t + 0.004), band, below, k=0.0015), lo, hi), 0.0015, mat="leather_dark")
    S.add(Bounded(Inter(Offset(snap, t + 0.0035), Slab(V(0, 0, z_lo + 0.006), V(0, 0, 1), 0.007), k=0.002), lo, hi),
          0.0015, mat="leather_dark")
    # bone clasp + two bone ribs across the chest (serpent vertebrae motif)
    for z in np.linspace(1.12, float(nk[2]) - 0.06, 7):
        p = trace_in(S, V(0, 0.0, float(z)), V(0, -1, 0), r=0.3)
        S.add(Ellipsoid(p, V(0.014, 0.008, 0.009)), 0.003, mat="bone")


def vambrace(S, snap, L, side):
    el, wr, b, Lf = forearm_frame(L, side)
    c = el + b * Lf * 0.55
    reg = Inter(Offset(snap, 0.008), Slab(c, b, Lf * 0.36), Sphere(c, 0.16), k=0.003)
    S.add(Bounded(BH.ScaleField(reg, amp=0.002), c - 0.2, c + 0.2), 0.001, mat="scale")
    for tt in (0.2, 0.9):
        cc = el + b * Lf * tt
        S.add(Bounded(Inter(Offset(snap, 0.011), Slab(cc, b, 0.006), Sphere(cc, 0.12), k=0.002), cc - 0.14, cc + 0.14),
              0.001, mat="trim")


def greave(S, snap, L, side):
    kn, an = L["knee_" + side], L["ankle_" + side]
    ax = norm(an - kn)
    c = kn + (an - kn) * 0.42
    front = HalfSpace(c + V(0, 0.005, 0), V(0, 1, 0))
    reg = Inter(Offset(snap, 0.012), Slab(c, ax, 0.13), front, Sphere(c, 0.2), k=0.004)
    S.add(Bounded(BH.ScaleField(reg, amp=0.002), c - 0.25, c + 0.25), 0.001, mat="scale")
    # bone knee cop
    pc = kn + V(0, -0.05, 0.01)
    S.add(Bounded(Inter(Offset(snap, 0.016), Sphere(pc, 0.045), HalfSpace(kn, V(0, 1, 0)), k=0.004), kn - 0.12, kn + 0.12),
          0.003, mat="bone")


def vertebra_belt(S, L):
    for i in range(22):
        a = (i + 0.5) / 22 * 2 * math.pi
        if abs(math.sin(a)) > 0.9 and math.cos(a) < 0:
            pass
        d = norm(V(math.sin(a), -math.cos(a), 0))
        p = trace_in(S, V(0, 0.0, BELT_Z), d, r=0.4)
        tn = norm(np.cross(V(0, 0, 1), d))
        S.add(Ellipsoid(p + d * 0.004, V(0.016, 0.016, 0.02)), 0.003, mat="bone")
        S.add(Capsule(p + d * 0.004 - V(0, 0, 0.024), p + d * 0.004 + V(0, 0, 0.024), 0.006), 0.004, mat="bone")


def kilt_params(S, z=BELT_Z - 0.015):
    c = V(0, 0.01, z)
    xs = ray_hit(S, c, V(1, 0, 0), r_max=0.5)[0]
    yf = ray_hit(S, c, V(0, -1, 0), r_max=0.5)[1]
    yb = ray_hit(S, c, V(0, 1, 0), r_max=0.5)[1]
    rx = float(xs) + 0.012
    ry = (float(yb) - float(yf)) / 2 + 0.012
    return dict(top_z=BELT_Z - 0.01, hem_z=0.5, r_top=rx, r_hem=rx * 1.28, squash=ry / rx, cy=float(yf + yb) / 2,
                yf=float(yf), yb=float(yb))


def war_skirt(kp):
    """Split war-skirt: long front + back panels to the knee, shorter side panels, black border, bone discs."""
    S = Sculpt(materials=MATERIALS, default_mat="cloth")
    top = kp["top_z"] + 0.02
    cone = RoundCone(V(0, kp["cy"], top + 0.02), V(0, kp["cy"], kp["hem_z"] - 0.12), kp["r_top"], kp["r_hem"] + 0.02,
                     squash=(kp["squash"], 1.0))
    sh = Shell(cone, 0.0045)
    for side, ang, w, hz, seed in (("F", 0.0, 0.1, 0.5, 13), ("B", math.pi, 0.12, 0.48, 15),
                                   ("L", math.pi / 2, 0.09, 0.64, 17), ("R", -math.pi / 2, 0.09, 0.64, 19)):
        d = V(math.sin(ang), -math.cos(ang), 0)
        side_v = V(math.cos(ang), math.sin(ang), 0)
        wedge = Inter(HalfSpace(V(0, kp["cy"], 0) + d * 0.02, -d), Slab(V(0, kp["cy"], 0), side_v, w), k=0.003)
        # pointed serpent-tongue hem: z >= hz + 0.5 |u| across the panel (tip at the centre line)
        pc = V(0, kp["cy"], hz)
        n1 = norm(V(0, 0, -1) + side_v * 0.5)
        n2 = norm(V(0, 0, -1) - side_v * 0.5)
        panel = Inter(sh, wedge, HalfSpace(V(0, 0, top), V(0, 0, 1)), HalfSpace(pc, n1), HalfSpace(pc, n2), k=0.003)
        lo, hi = V(-0.5, -0.5, hz - 0.08), V(0.5, 0.5, top + 0.04)
        S.add(Bounded(Displace(panel, 0.0012, 18.0, 2, seed=seed), lo, hi), 0.0, mat="cloth")
        border = Inter(Offset(sh, 0.0015), wedge, HalfSpace(V(0, 0, top), V(0, 0, 1)), HalfSpace(pc, n1), HalfSpace(pc, n2),
                       Diff(Slab(V(0, kp["cy"], 0), side_v, w + 0.002), Slab(V(0, kp["cy"], 0), side_v, w - 0.016)),
                       k=0.002)
        S.add(Bounded(border, lo, hi), 0.001, mat="cloth_trim")
        r = kp["r_top"] * (kp["squash"] if side in ("F", "B") else 1.0) + 0.02
        p = V(0, kp["cy"], top - 0.06) + d * r
        S.add(Ellipsoid(p, V(0.016, 0.016, 0.016) - np.abs(d) * 0.01), 0.002, mat="bone")
    return S


def hand_sculpt(L, side):
    """Gloved hand (black leather) gripping the whip-spear (R) / open (L), bone knuckle studs."""
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    anatomy.arm(S, L, side, STYLE)
    anatomy.hand(S, L, side, "grip" if side == "R" else "relaxed", STYLE, grip_r=GRIP_R)
    W = L["wrist_" + side]
    snap = S.snapshot()
    S.add(Bounded(Offset(snap, 0.0028), W - 0.17, W + 0.17), 0.0, mat="suit")
    h, t, n = L["hand_h_" + side], L["hand_t_" + side], L["hand_n_" + side]
    sc = L["P"]["hand"] / 0.2
    pts = [W + h * (0.088 * sc) + t * ((0.03 - 0.02 * i) * sc) - n * 0.012 for i in range(4)]
    for p in S.project(np.array(pts), offset=0.002):
        S.add(Sphere(p, 0.0055), 0.002, mat="bone")
    el, wr, b, Lf = forearm_frame(L, side)
    S.inter(HalfSpace(el + b * Lf * HAND_CUT_T, -b))
    return S


# ============================================================================ rigid gear
def hood(snapH, H, captain=False):
    """Snake-hood cowl: scaled cowl framing the face (bone/gold rim), cobra flange behind the head with painted
    spectacle marks, viper-head crest over the brow with bone fangs; captain adds a tall bone spine crest."""
    S = Sculpt(materials=GEAR_MATS, default_mat="scale")
    s = H.s
    face = Union(Ellipsoid(H(0, -0.12, -0.05), H.r(0.066, 0.1, 0.1)),
                 Ellipsoid(H(0, -0.13, -0.14), H.r(0.052, 0.09, 0.06)), k=0.02)
    keep = HalfSpace(H(0, 0, -0.19), V(0, 0, -1))
    shell = Inter(BM.shell(snapH, 0.013, 0.0015), keep, k=0.004)
    cowl = Diff(shell, face, k=0.004)
    lo, hi = H(0, 0, 0) - 0.35, H(0, 0, 0) + 0.35
    S.add(Bounded(BH.ScaleField(cowl, amp=0.0018), lo, hi), 0.0, mat="scale")
    rim = Inter(BM.shell(snapH, 0.017, 0.0), Diff(Offset(face, 0.011), face), keep, k=0.002)
    S.add(Bounded(rim, lo, hi), 0.002, mat="trim")
    # cobra flange: a curved dish behind the head, open to the front, thick rolled rim
    # cobra flange: flat, widest at cheek level, tapering into the neck, never above the crown (no halo disc)
    fc = H(0, 0.05, -0.11)
    outer = Ellipsoid(fc, H.r(0.2, 0.085, 0.16))
    inner = Ellipsoid(fc + V(0, -0.03 * s, 0.0), H.r(0.19, 0.085, 0.15))
    behind = HalfSpace(H(0, 0.015, 0), V(0, -1, 0))
    band = Inter(HalfSpace(H(0, 0, -0.2), V(0, 0, -1)), HalfSpace(H(0, 0, 0.03), V(0, 0, 1)), k=0.01)
    flange = Inter(Diff(outer, inner, k=0.003), behind, band, k=0.004)
    S.add(Bounded(BH.ScaleField(flange, amp=0.0018), lo, hi), 0.006, mat="scale")
    frim = Inter(Diff(outer, Ellipsoid(fc, H.r(0.188, 0.075, 0.148))), Diff(outer, inner), behind, band, k=0.002)
    S.add(Bounded(Offset(frim, 0.002), lo, hi), 0.002, mat="trim")
    for sx in (1, -1):                                          # spectacle marks on the back of the flange
        S.paint(Ellipsoid(H(sx * 0.085, 0.2, -0.06), H.r(0.045, 0.2, 0.06)), "mark", soft=0.008, value=1.0)
        S.paint(Ellipsoid(H(sx * 0.085, 0.2, -0.06), H.r(0.02, 0.2, 0.028)), "mark2", soft=0.005, value=1.0)
    # viper-head crest over the brow + fangs + eyes
    S.add(Ellipsoid(H(0, -0.03, 0.105), H.r(0.05, 0.09, 0.034)), 0.02, mat="scale")
    S.add(Ellipsoid(H(0, -0.105, 0.078), H.r(0.038, 0.05, 0.024)), 0.02, mat="scale")
    S.add(Chain([H(0, -0.14, 0.078), H(0, -0.06, 0.13), H(0, 0.04, 0.13)], [0.008 * s, 0.01 * s, 0.006 * s]), 0.01,
          mat="trim")                                                                         # dorsal ridge
    for sx in (1, -1):
        S.add(RoundCone(H(sx * 0.024, -0.135, 0.06), H(sx * 0.028, -0.142, 0.012), 0.0075 * s, 0.0015), 0.004,
              mat="bone")
        S.add(Sphere(H(sx * 0.04, -0.095, 0.098), 0.0095 * s), 0.003, mat="trim")
    if captain:
        for j in range(6):
            f = j / 5
            p = H(0, -0.04 + 0.22 * f, 0.13 - 0.03 * f)
            d = norm(V(0, 0.35 + 0.5 * f, 1.0))
            S.add(RoundCone(p - d * 0.01, p + d * (0.1 - 0.035 * abs(f - 0.35)) * s, 0.013 * s, 0.002), 0.006,
                  mat="bone")
        for sx in (1, -1):                                      # flange side spurs
            p = H(sx * 0.2, 0.06, -0.04)
            d = norm(V(sx, 0.3, 0.6))
            S.add(RoundCone(p - d * 0.01, p + d * 0.06 * s, 0.011 * s, 0.002), 0.006, mat="bone")
    return S


def pauldron(snapA, L, side, big=False):
    """Bone pauldron: two overlapping carved bone lames (serpent-skull plate) on the shoulder cap."""
    S = Sculpt(materials=GEAR_MATS, default_mat="bone")
    sx = 1 if side == "L" else -1
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    a = norm(el - sh)
    up = norm(V(0, 0, 1) - a * float(np.dot(V(0, 0, 1), a)))
    cap = sh + a * 0.04 + up * 0.02
    R = 0.11 * (1.15 if big else 1.0)
    lo, hi = cap - 0.25, cap + 0.25
    plane = HalfSpace(sh - up * 0.03, -up)
    inner = HalfSpace(V(float(sh[0]) - sx * 0.07, 0, 0), V(-sx, 0, 0))
    for i, (t0, t) in enumerate(((0.0, 0.03), (0.07, 0.022))):
        body = Inter(BM.shell(snapA, t, t - 0.008), Sphere(cap + a * t0, R - 0.015 * i), plane, inner, k=0.004)
        S.add(Bounded(body, lo, hi), 0.0015, mat="bone")
        rim = Inter(BM.shell(snapA, t + 0.003, t - 0.01), Diff(Sphere(cap + a * t0, R - 0.015 * i + 0.002),
                                                             Sphere(cap + a * t0, R - 0.015 * i - 0.01)),
                    plane, inner, k=0.002)
        S.add(Bounded(rim, lo, hi), 0.0015, mat="trim")
    side_v = norm(np.cross(a, up)) * sx
    for j in range(5):                                           # carved grooves across the plate
        ang = -0.8 + j * 0.4
        d = norm(up * math.cos(ang) + side_v * math.sin(ang))
        p = trace_in(S, sh + a * 0.02, d, r=0.3)
        S.sub(Sphere(p, 0.006), 0.003)
    d = norm(up + V(sx * 0.4, 0, 0))
    p = trace_in(S, sh + a * 0.03, d, r=0.3)
    S.add(RoundCone(p - d * 0.006, p + d * (0.07 if big else 0.045) + a * 0.02, 0.012, 0.0018), 0.004, mat="bone")
    return S


def gear_bounds(name, L):
    if name.startswith("hood"):
        return V(-0.32, -0.3, 1.35), V(0.32, 0.35, 2.0)
    sh = L["shoulder_" + name[-1]]
    return sh - 0.25, sh + 0.25


def build_gear(S_body, L, H, names, h=0.0028):
    t = time.time()
    snapA = charkit.GridSDF(S_body, h=h, lo=V(-0.55, -0.35, 1.2), hi=V(0.55, 0.35, 1.9))
    pipeline.log(f"body grid SDF {time.time()-t:.1f}s")
    out = {}
    for nm in sorted(set(names)):
        if nm.startswith("hood"):
            out[nm] = (hood(snapA, H, captain=nm.endswith("captain")), "head")
        else:
            out[nm] = (pauldron(snapA, L, nm[-1], big=(nm[-1] == "R")), "upperarm_" + nm[-1])
    return out


GEAR_TRIS = {"hood": 1700, "hood_captain": 2000, "pauldron": 480}


# ============================================================================ palette + painters
# Value ladder (albedo luma, sRGB): bone ~78% (rims, fangs, belt, pauldron) > skin ~52% (only the face) >
# emerald scale ~34% (saturated, bright bone-ish lips on each scale) > emerald cloth ~26% > black suit ~9%.
# The emerald/black/bone triad is disjoint from Seraphine (tan skin, red/pale hair, teal/bronze).
PAL = dict(
    skin=shaders.srgb(186, 146, 118), skin_warm=shaders.srgb(196, 118, 96), skin_cool=shaders.srgb(128, 116, 110),
    lips=shaders.srgb(70, 40, 44), skin_rough=0.55, tattoo=shaders.srgb(14, 22, 16),
    iris=shaders.srgb(170, 180, 40), sclera=shaders.srgb(216, 208, 190),
    brow=shaders.srgb(18, 16, 14), brow_hi=shaders.srgb(50, 44, 40), brow_hi_amt=0.04, brow_rough=0.85,
    suit=shaders.srgb(26, 28, 28), suit_worn=shaders.srgb(70, 74, 70),
    leather=shaders.srgb(30, 30, 28), leather_worn=shaders.srgb(72, 70, 64),
    leather_dark=shaders.srgb(20, 20, 20), leather_dark_worn=shaders.srgb(62, 62, 58), sole=shaders.srgb(20, 18, 16),
    scale=shaders.srgb(16, 104, 58), scale_rim=shaders.srgb(96, 150, 96), scale_deep=shaders.srgb(4, 26, 14),
    cloth=shaders.srgb(14, 90, 50), cloth_trim=shaders.srgb(18, 18, 18),
    bone=shaders.srgb(228, 214, 178), bone_dark=shaders.srgb(110, 92, 64),
    trim=shaders.srgb(228, 214, 178), trim_bone=True, trim_patina=shaders.srgb(110, 90, 50), trim_patina_amt=0.25,
    bronze=shaders.srgb(178, 140, 70), bronze_patina=shaders.srgb(70, 60, 44), bronze_patina_amt=0.3,
    mark=shaders.srgb(226, 212, 170), mark2=shaders.srgb(14, 18, 14),
)
TIER_PAL = {
    "jade": {},
    "crimson": dict(scale=shaders.srgb(132, 20, 26), scale_rim=shaders.srgb(190, 110, 90), scale_deep=shaders.srgb(36, 4, 8),
                    cloth=shaders.srgb(128, 16, 22), iris=shaders.srgb(220, 120, 30)),
    "dusk": dict(scale=shaders.srgb(74, 42, 118), scale_rim=shaders.srgb(150, 130, 190), scale_deep=shaders.srgb(20, 8, 36),
                 cloth=shaders.srgb(64, 32, 104), iris=shaders.srgb(200, 120, 230)),
    "captain": dict(scale=shaders.srgb(22, 124, 70), scale_rim=shaders.srgb(214, 176, 80),
                    cloth=shaders.srgb(20, 20, 22), cloth_trim=shaders.srgb(214, 168, 64),
                    trim=shaders.srgb(222, 172, 70), trim_bone=False, mark=shaders.srgb(230, 190, 90),
                    iris=shaders.srgb(240, 200, 60)),
}


def p_viper_scale(c, pal):
    rgb, rough, metal, emit = BH.p_scale(c, pal)
    for key in ("mark", "mark2"):
        w = c.paint(key)
        if w.any():
            rgb = shaders.mix(rgb, pal[key], np.clip(w, 0, 1) * 0.92)
    return rgb, rough, metal, emit


def p_trim(c, pal):
    if pal.get("trim_bone"):
        return BM.p_bone(c, dict(pal, bone=pal["trim"]))
    return shaders.p_metal(c, pal, "trim")


PAINTERS = {"scale": p_viper_scale, "suit": lambda c, pal: shaders.p_leather(c, pal, "suit"),
            "bone": BM.p_bone, "trim": p_trim,
            "cloth": lambda c, pal: BM.p_rag(c, pal, "cloth"),
            "cloth_trim": lambda c, pal: BM.p_rag(c, pal, "cloth_trim")}


def tier_pal(tier):
    p = dict(PAL)
    p.update(TIER_PAL[tier])
    return p


# ============================================================================ previews
MAT_COLORS = {"skin": (0.6, 0.42, 0.32), "eye": (0.8, 0.8, 0.7), "nail": (0.5, 0.45, 0.4), "brow": (0.05, 0.04, 0.03),
              "suit": (0.03, 0.035, 0.035), "scale": (0.03, 0.4, 0.18), "cloth": (0.02, 0.28, 0.12),
              "cloth_trim": (0.02, 0.02, 0.02), "leather": (0.04, 0.04, 0.035), "leather_dark": (0.02, 0.02, 0.02),
              "sole": (0.02, 0.02, 0.02), "bone": (0.85, 0.8, 0.66), "trim": (0.85, 0.8, 0.66),
              "bronze": (0.6, 0.45, 0.2)}


def preview_main(args):
    meshutil.clear_scene()
    L = rig.landmarks(VIPER)
    t0 = time.time()
    out = args.out or DEV
    os.makedirs(out, exist_ok=True)
    preview.setup_workbench("MATERIAL")
    BM.HORNS.clear()
    S, info = body_sculpt(L)
    H = info["head"]["H"]
    tiers = ("jade", "captain")
    G = build_gear(S, L, H, [g for t in tiers for g in TIERS[t]])
    base = [charkit.mesh_sculpt(S, "body", args.h or 0.0035, colors=MAT_COLORS),
            charkit.mesh_sculpt(war_skirt(info["kilt"]), "kilt", 0.003, colors=MAT_COLORS)]
    for s in ("L", "R"):
        w = L["wrist_" + s]
        base.append(charkit.mesh_sculpt(hand_sculpt(L, s), "hand_" + s, 0.002, w - 0.17, w + 0.17, colors=MAT_COLORS))
    for i, tier in enumerate(tiers):
        dx = V(i * 1.2, 0, 0)
        for g in TIERS[tier]:
            o = charkit.mesh_sculpt(G[g][0], g + f"_{i}", 0.0025, *gear_bounds(g, L), colors=MAT_COLORS)
            o.location = dx
        if i:
            for b in base:
                o = meshutil.duplicate(b, b.name + f"_{i}")
                o.location = dx
    views = [dict(target=(0.6, 0, 0.95), ortho=2.6, yaw=y, dist=9, pitch=4) for y in (0, 40, 160)]
    preview.render_views(os.path.join(out, "viper_full.png"), views, res=(760, 900))
    print(f"[viper] preview done in {time.time()-t0:.1f}s")


# ============================================================================ build
def crotch_mask(P):
    ax = np.clip(1.0 - (np.abs(P[:, 0]) - 0.03) / 0.04, 0, 1)
    az = np.clip(1.0 - np.abs(P[:, 2] - (LEG_GAP_TOP + 0.03)) / 0.1, 0, 1)
    return ax * az * (np.abs(P[:, 1]) < 0.25)


def build(args):
    T0 = time.time()
    fast = args.fast
    res = 1024 if fast else 2048
    h_body, h_hand, h_kilt, h_gear = ((0.004, 0.0014, 0.003, 0.0018) if fast else (0.0021, 0.0009, 0.0016, 0.001))
    meshutil.clear_scene()
    BM.HORNS.clear()
    device = pipeline.setup_cycles(args.device)
    L = rig.landmarks(VIPER)
    tiers = args.tiers.split(",") if args.tiers else list(TIERS)
    if args.stage == "skin":
        tiers = ["captain"]
    report = {"asset": ASSET, "device": device, "fast": fast, "res": res, "parts": {}, "tiers": {}}

    t = time.time()
    S, info = body_sculpt(L)
    hi_ = info["head"]
    H = hi_["H"]
    KP = info["kilt"]
    report["kilt"] = KP
    Sk = war_skirt(KP)
    Sh = {s: hand_sculpt(L, s) for s in ("L", "R")}
    G = build_gear(S, L, H, [g for t_ in tiers for g in TIERS[t_]])
    pipeline.log(f"sculpts ready {time.time()-t:.1f}s ({len(S.ops)} body ops)")
    L["kilt_chain_pts"] = charkit.kilt_chain_points(KP, KILT_CHAIN)
    arm = rig.build_armature(L, ASSET, hair_chain=0, kilt_chain=KILT_CHAIN)

    t = time.time()
    his = {}
    hb0, hb1 = HEAD_BOX
    if args.stage != "skin":
        his["body"] = [pipeline.sculpt_mesh(S, "body_hi", h_body, drop_box=HEAD_BOX),
                       pipeline.sculpt_mesh(S, "head_hi", h_body * 0.45, hb0, hb1, keep_box=HEAD_BOX)]
        for o in his["body"]:
            charkit.drop_islands(o, h_body)
        for s in ("L", "R"):
            w = L["wrist_" + s]
            his["hand_" + s] = [pipeline.sculpt_mesh(Sh[s], "hand_hi_" + s, h_hand, w - 0.17, w + 0.17)]
        his["kilt"] = [pipeline.sculpt_mesh(Sk, "kilt_hi", h_kilt)]
        for nm, (Sg, _) in G.items():
            o = pipeline.sculpt_mesh(Sg, nm + "_hi", h_gear, *gear_bounds(nm, L))
            charkit.drop_islands(o, h_gear, min_verts=40)
            his[nm] = [o]
    pipeline.log(f"HI meshes {time.time()-t:.1f}s")

    t = time.time()
    h_lo = 0.0034 if not fast else 0.0042

    def in_head(P):
        return np.all((P >= hb0) & (P <= hb1), axis=1)
    los = {}
    los["body"] = pipeline.lowpoly(S, "body_lo", h_lo, args.body_tris, regions=[(in_head, args.head_tris)],
                                   clean=lambda o: report.__setitem__("islands_dropped", charkit.drop_islands(o, h_lo)))
    for s in ("L", "R"):
        w = L["wrist_" + s]
        los["hand_" + s] = pipeline.lowpoly(Sh[s], "hand_lo_" + s, 0.0018, args.hand_tris, w - 0.17, w + 0.17,
                                            symmetry=False)
    los["kilt"] = pipeline.lowpoly(Sk, "kilt_lo", 0.003, args.kilt_tris)
    for nm, (Sg, _) in G.items():
        sym = nm.startswith("hood")
        los[nm] = pipeline.lowpoly(Sg, nm + "_lo", 0.0024, GEAR_TRIS.get(nm, GEAR_TRIS.get(nm.split("_")[0])),
                                   *gear_bounds(nm, L), symmetry=sym,
                                   clean=lambda o: charkit.drop_islands(o, 0.0024, min_verts=30))
    for o in los.values():
        charkit.drop_islands(o, 0.0034, min_verts=24)
        o.data.validate()
    report["geom_qa"] = {k: charkit.geom_qa(o) for k, o in los.items()}
    for k, o in los.items():
        report["parts"][k] = meshutil.tri_count(o)
    pipeline.log(f"LO meshes {time.time()-t:.1f}s tris={report['parts']}")

    t = time.time()
    body_bones = [b.name for b in arm.data.bones if b.use_deform and not b.name.startswith(("kilt_", "hair_"))]
    body_W = skin.skin(los["body"], arm, method=args.skin, S=S, allowed=body_bones,
                       overrides=[(charkit.head_mask(H), "head"), (crotch_mask, "hips")] +
                                 [(charkit.wrist_mask(L, s, beyond=0.03), "hand_" + s) for s in ("L", "R")])
    for s in ("L", "R"):
        skin.skin(los["hand_" + s], arm, method="sdf", allowed=["forearm_" + s, "hand_" + s],
                  overrides=[(charkit.wrist_mask(L, s), "hand_" + s)], smooth=2)
    charkit.skin_kilt(los["kilt"], arm, KP, KILT_CHAIN)
    for nm, (_, bone) in G.items():
        charkit.rigid_bind(los[nm], arm, bone)
    pipeline.log(f"skinning {time.time()-t:.1f}s")
    common = ["body", "hand_L", "hand_R", "kilt"]
    if args.stage == "skin":
        obs = [los[k] for k in common + TIERS["captain"]]
        for o in obs:
            pipeline.strip_for_export(o)
        body = meshutil.join(obs, ASSET + "_mesh")
        qa = skin.stretch_report(body, arm)
        pipeline.log("stretch QA: " + json.dumps(qa))
        pipeline.log(f"tris captain {meshutil.tri_count(body)}")
        pipeline.export_glb(args.out or os.path.join(ROOT, "progress", "tmp", "viper_skin_test.glb"), [arm, body],
                            scene_name=ASSET)
        return

    t = time.time()
    report["uv_refolded"] = charkit.body_unwrap(los["body"], arm, body_W, H, face_density=2.4, head_density=1.2)
    for s in ("L", "R"):
        charkit.smart_uv(los["hand_" + s], 66.0, 1.2)
    charkit.smart_uv(los["kilt"], 70.0, 0.9)
    for nm in G:
        charkit.smart_uv(los[nm], 62.0, 1.3 if nm.startswith("hood") else 1.0)
    pipeline.log(f"UV charts {time.time()-t:.1f}s")

    extra_p = dict(eyes=[tuple(e) for e in hi_["eyes"]], eye_r=hi_["eye_r"], eye_fwd=hi_["eye_fwd"],
                   z_knee=float(VIPER["knee_z"]), z_chest=float(VIPER["chest_z"]))
    sculpt_of = {"body": S, "hand_L": Sh["L"], "hand_R": Sh["R"], "kilt": Sk}
    sculpt_of.update({k: v[0] for k, v in G.items()})
    for k, lst in his.items():
        for o in lst:
            shaders.assign_bake_materials(o, sculpt_of[k].materials, prefix=f"bk_{k}_", kinds=KINDS)
    all_hi = [o for lst in his.values() for o in lst]
    ext = {"body": (0.012, 0.03), "hand_L": (0.006, 0.014), "hand_R": (0.006, 0.014), "kilt": (0.005, 0.012)}
    for tier in tiers:
        tt = time.time()
        pal = tier_pal(tier)
        parts = common + TIERS[tier]
        report["uv_fill_" + tier] = pipeline.pack_atlas_shape([los[k] for k in parts], margin_px=6 if not fast else 4,
                                                             res=res)
        for k in parts:
            for o in his[k]:
                shaders.paint_mesh(o, sculpt_of[k].materials, L, pal, dict(extra_p, part=k), painters=PAINTERS)
        for o in all_hi + list(los.values()):
            pipeline.set_ray_visibility(o, False)
        jobs = [(los[k], his[k]) + ext.get(k, (0.006, 0.016)) for k in parts]
        B = pipeline.Baker(res, jobs, shaders.set_pass, [los[k] for k in parts], [o for k in parts for o in his[k]])
        maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 24 if fast else 48),
                             ("normal", "NORMAL", 4 if fast else 8)])
        prefix = f"{ASSET}_{tier}"
        tex = charkit.composite_maps(maps, OUT_TEX, prefix, tint=(0.4, 0.44, 0.4))
        mat = pipeline.final_material("M_" + prefix, tex["albedo"], tex["normal"], tex["orm"])
        dups = []
        for k in parts:
            o = meshutil.duplicate(los[k], f"{k}_{tier}")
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
        pipeline.log(f"[{tier}] stretch QA: " + ", ".join(f"{k}: bad {q['bad']} soft {q['soft']}" for k, q in qa.items()))
        out = os.path.join(OUT_MODELS, prefix + ".glb")
        pipeline.export_glb(out, [arm, body], scene_name=prefix)
        rep["glb"] = out
        rep["glb_mb"] = os.path.getsize(out) / 1e6
        rep["seconds"] = time.time() - tt
        if tier == "jade":
            shutil.copyfile(out, os.path.join(OUT_MODELS, ASSET + ".glb"))
        bpy.data.objects.remove(body, do_unlink=True)
        report["tiers"][tier] = rep
        pipeline.log(f"[{tier}] DONE {out} ({rep['glb_mb']:.1f} MB, {rep['tris']} tris) {rep['seconds']:.0f}s")
        pipeline.write_json(os.path.join(HERE, "out", "viper_report.json"), report)
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "viper_report.json"), report)
    pipeline.log(f"DONE {ASSET} {tiers} in {report['seconds']:.0f}s")


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", default=None)
    ap.add_argument("--h", type=float, default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--stage", default="all")
    ap.add_argument("--tiers", default=None)
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--skin", default="sdf")
    ap.add_argument("--body-tris", type=int, default=8200)
    ap.add_argument("--head-tris", type=int, default=1800)
    ap.add_argument("--hand-tris", type=int, default=460)
    ap.add_argument("--kilt-tris", type=int, default=1000)
    return ap.parse_args(argv)


if __name__ == "__main__":
    a = parse()
    if a.preview:
        preview_main(a)
    else:
        build(a)
