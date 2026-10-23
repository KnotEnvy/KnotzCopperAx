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

Design (C1 r4 rebuild): an agile serpent-cult spear amazon with her OWN proportions (narrow shoulders and waist,
short torso, long lean legs, long neck) and the heroic-female head (BH.sera_head) with viper make-up (berry lips, long
kohl wings, slit-pupil eyes). Practical cover, nothing sexualised: a thin black sleeveless high-collared suit + leggings,
a scale corset-cuirass from the hip belt to a V edge over the chest, cinched waist sash, bone vertebra hip belt, two
narrow loin tongues, slim scale shin strips, scale vambraces, a serpent-scale shoulder mantle. Silhouette hooks: the
snake hood (scaled cowl + viper-head crest with fangs) with a flared COBRA SHEET behind the head (pale banded front,
spectacle marks on the back) and a long hood tail to the calves on a 3-bone hair_* spring chain.
Weapon: weapon_whip_spear.glb. Tiers: jade, crimson, dusk, captain (Wyrm Rider boss: gold rims, bone spine crest,
both mantles).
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
    # C1 r4 (board r3: "same height / mass / stance as the marauders"): her own proportions -- narrow shoulders
    # (0.166 vs marauder 0.218), short torso + long legs (hip joint 0.965, knee 0.53), smaller head, long neck
    height=1.78, head_h=0.214,
    shoulder_x=0.172, shoulder_z=1.462, clav_in_x=0.02,
    hip_x=0.088, hip_joint_z=0.965, pelvis_z=1.01,
    knee_z=0.53, ankle_z=0.08, foot_len=0.232, stance_x=0.094,
    spine_z=1.115, chest_z=1.27, neck_z=1.49, head_base_z=1.598,
    upperarm=0.29, forearm=0.255, hand=0.178,
    arm_down=40.0, arm_fwd=6.0, elbow_bend=10.0,
)
STYLE = dict(muscle=0.72, defin=0.45, fat=0.0, chest=0.8, lats=0.62, traps=0.46, waist=0.6, delts=0.8, arm=0.66,
             forearm=0.7, neck=0.55, fem=1.0)
LEG_STYLE = dict(STYLE, muscle=0.15, defin=0.35)      # long lean legs (the lib thigh at 0.72 read as baggy trousers)
MATERIALS = ["skin", "eye", "nail", "brow", "suit", "scale", "cloth", "cloth_trim", "leather", "leather_dark", "sole",
             "bone", "trim", "bronze"]
GEAR_MATS = ["scale", "suit", "bone", "trim"]
KINDS = {"suit": "leather", "scale": "leather", "cloth_trim": "cloth", "bone": "nail", "trim": "bronze"}
WRIST_CUT_T = 0.9
HAND_CUT_T = 0.84
GRIP_R = 0.017
BELT_Z = 0.985          # hip-slung vertebra belt
WAIST_Z = 1.1           # cinched natural waist
KILT_CHAIN = 2
LEG_GAP_TOP = 0.86
HEAD_BOX = (V(-0.125, -0.14, 1.555), V(0.125, 0.14, 1.79))
TIERS = {
    "jade": ["hood", "mantle_L"],
    "crimson": ["hood", "mantle_L"],
    "dusk": ["hood", "mantle_L"],
    "captain": ["hood_captain", "mantle_L", "mantle_R"],
}


def forearm_frame(L, side):
    return BM.forearm_frame(L, side)


# ============================================================================ body
def body_sculpt(L):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    info = {"arms": {}, "legs": {}}
    T = anatomy.torso(S, L, STYLE)
    anatomy.E(S, T, (0.12, 0.012, 0.99), (0.074, 0.084, 0.1), k=0.05, sym=True)     # hips (wide vs the waist)
    anatomy.E(S, T, (0.066, -0.078, 1.43), (0.068, 0.056, 0.062), M=rot(0, 0, 10), k=0.045, sym=True)   # bust
    for s in ("L", "R"):
        info["arms"][s] = anatomy.arm(S, L, s, STYLE)
        info["legs"][s] = anatomy.leg(S, L, s, LEG_STYLE)
        anatomy.foot(S, L, s)
    # C1 r4: the stylised heroic-female head (the lib head keeps a male jaw/brow even at fem=1 -> the board's
    # "pale hard-jawed mannequin"); the viper differs from Seraphine by make-up, skin, iris and the hood
    info["head"] = BH.sera_head(S, L)
    H = info["head"]["H"]
    anatomy.torso_details(S, L, STYLE)
    for s, ai in info["arms"].items():
        anatomy.arm_details(S, L, s, STYLE, ai)
    BH.brows_paint(S, H)
    face_paint(S, H, info["head"])
    snap = S.snapshot()
    for s in ("L", "R"):
        el, wr, b, Lf = forearm_frame(L, s)
        c = el + b * Lf * WRIST_CUT_T
        S.sub(Bounded(Inter(HalfSpace(c, -b), Sphere(wr, 0.17)), wr - 0.17, wr + 0.17))
    body_suit(S, snap, L)
    for s in ("L", "R"):
        gear.boot(S, snap, L, s, info["legs"][s], top=0.4, thick=0.0065)
    bodice(S, snap, L)
    snap2 = S.snapshot()
    for s in ("L", "R"):
        vambrace(S, snap2, L, s)
        greave(S, snap2, L, s)
    # cinched waist sash (narrow) + the hip-slung bone vertebra belt below it
    S.add(Bounded(Inter(Offset(snap2, 0.006), Slab(V(0, 0, WAIST_Z - 0.075), V(0, 0, 1), 0.014), k=0.003),
                  V(-0.3, -0.3, WAIST_Z - 0.12), V(0.3, 0.3, WAIST_Z - 0.03)), 0.002, mat="leather_dark")
    gear.belt(S, snap2, L, z=BELT_Z, half=0.02, thick=0.012, buckle=False)
    vertebra_belt(S, L)
    anatomy.separate_legs(S, L, top_z=LEG_GAP_TOP, gap=0.014)
    info["kilt"] = kilt_params(S)
    return S, info


def face_paint(S, H, hi):
    """C1 r4 viper make-up (board r3: "defined painted eyes/lips"): berry lips, a long serpent kohl wing from each
    outer eye corner toward the temple, a lower liner, smoky lid shadow, three scale dots above each wing."""
    s = H.s
    dzm, lp, mw = hi.get("mouth_dz", 0.0), hi.get("lip", 1.0), hi.get("mouth_w", 1.0)
    S.paint(Union(Ellipsoid(H(0, -0.099, -0.0995 + dzm), H.r(0.022 * mw, 0.009, 0.0042 * lp)),
                  Ellipsoid(H(0, -0.097, -0.1078 + dzm), H.r(0.019 * mw, 0.009, 0.0052 * lp)), k=0.003), "lips",
            soft=0.0026)
    for e in hi["eyes"]:
        sx = 1.0 if e[0] > 0 else -1.0
        # lid shadow (above the lash line, below the brow)
        S.paint(Inter(Ellipsoid(e + V(sx * 0.004, -0.012, 0.008) * s, H.r(0.019, 0.02, 0.0075)),
                      HalfSpace(e + V(0, 0, 0.0068) * s, V(0, 0, -1)), k=0.002), "tattoo", soft=0.003, value=0.45)
        for uw, rr in (([(0.0135, 0.0058), (0.02, 0.0084), (0.028, 0.0118), (0.036, 0.0158), (0.043, 0.0196)],
                        [0.003, 0.0027, 0.0021, 0.0014, 0.0007]),
                       ([(-0.006, -0.0078), (0.002, -0.0086), (0.009, -0.0074), (0.0145, -0.0042)],
                        [0.0007, 0.0009, 0.001, 0.0012])):
            raw = np.array([e + V(sx * u, -0.02, w) * s for u, w in uw])
            P = anatomy.surface_hit(S, raw, V(0, 1, 0))
            S.paint(Chain(list(P), [r * s for r in rr]), "tattoo", soft=0.0009, value=0.95)
        raw = np.array([e + V(sx * u, -0.02, w) * s for u, w in ((0.026, 0.02), (0.033, 0.0235), (0.04, 0.027))])
        for p in anatomy.surface_hit(S, raw, V(0, 1, 0)):
            S.paint(Sphere(p, 0.0016 * s), "tattoo", soft=0.0008, value=0.9)


def body_suit(S, snap, L):
    """Thin black leather suit: sleeveless high-collared top up the neck under the cowl + leggings to the boots.
    Thin (4 mm) so the neck -> trapezius -> shoulder transition and the waist read as anatomy, not a jumpsuit."""
    nk = L["neck"]
    reg = Inter(Offset(snap, 0.0035), HalfSpace(V(0, 0, float(nk[2]) + 0.07), V(0, 0, 1)), k=0.004)
    arms = []
    for s_, sx in (("L", 1), ("R", -1)):
        sh_ = L["shoulder_" + s_]
        el, wr, b, Lf = forearm_frame(L, s_)
        c_ = sh_ + V(sx * 0.085, 0.0, -0.03)
        arms.append(Union(Sphere(c_, 0.1), Capsule(c_, el + b * Lf * 0.3, 0.062), k=0.01))
    reg = Diff(reg, Union(*arms), k=0.004)
    S.add(Bounded(Displace(reg, 0.0007, 30.0, 2, seed=5), V(-0.8, -0.4, 0.1), V(0.8, 0.4, float(nk[2]) + 0.1)), 0.0,
          mat="suit")
    # stitched seams down the outer thighs (breaks the leggings' flat black)
    for s_, sx in (("L", 1), ("R", -1)):
        hp, kn = L["hip_" + s_], L["knee_" + s_]
        raw = [hp + V(sx * 0.2, 0, 0.02), (hp + kn) / 2 + V(sx * 0.2, 0, 0), kn + V(sx * 0.2, 0, 0.04)]
        P = gear.project_path(S, raw, step=0.006, offset=0.0)
        S.add(Chain(list(P), 0.002), 0.0012, mat="leather_dark")
    # snake-scale arm bands above the elbow
    for s_ in ("L", "R"):
        sh_, el_ = L["shoulder_" + s_], L["elbow_" + s_]
        a = norm(el_ - sh_)
        c = sh_ + (el_ - sh_) * 0.66
        S.add(Bounded(Inter(Offset(snap, 0.005), Slab(c, a, 0.008), Sphere(c, 0.1), k=0.002), c - 0.12, c + 0.12),
              0.0015, mat="trim")


def bodice(S, snap, L):
    """Scale corset-cuirass from the hip belt to a V top edge over the bust (the black suit covers the collar and
    shoulders), armholes cut low under the arms, a bone vertebra clasp line down the front."""
    t = 0.0075
    z_lo = BELT_Z + 0.005
    cuts = []
    for s_, sx in (("L", 1), ("R", -1)):
        sh_, el_ = L["shoulder_" + s_], L["elbow_" + s_]
        c_ = sh_ + V(sx * 0.07, 0.0, -0.045)
        cuts.append(Union(Sphere(c_, 0.105), Capsule(c_, el_, 0.068)))
    C = Union(*cuts)
    zt = 1.385
    top = Union(HalfSpace(V(0, 0, zt), norm(V(-0.55, 0, 1))), HalfSpace(V(0, 0, zt), norm(V(0.55, 0, 1))))
    lo, hi = V(-0.3, -0.3, z_lo - 0.03), V(0.3, 0.3, zt + 0.12)
    above = HalfSpace(V(0, 0, z_lo), V(0, 0, -1))
    keep = Inter(above, top, k=0.004)
    reg = Diff(Inter(Offset(snap, t), keep, k=0.004), C, k=0.004)
    S.add(Bounded(BH.ScaleField(reg, amp=0.0022), lo, hi), 0.0, mat="scale")
    # rolled dark rims along the top edge, the armholes and the bottom
    edge = Diff(Offset(Union(C, Diff(Sphere(V(0, 0, zt), 2.0), top)), 0.007), Union(C, Diff(Sphere(V(0, 0, zt), 2.0), top)))
    S.add(Bounded(Inter(Offset(snap, t + 0.0035), edge, above, k=0.0015), lo, hi), 0.0015, mat="leather_dark")
    # bone vertebra clasps down the sternum line
    for z in np.linspace(z_lo + 0.06, zt - 0.03, 6):
        p = trace_in(S, V(0, 0.0, float(z)), V(0, -1, 0), r=0.3)
        S.add(Ellipsoid(p, V(0.012, 0.007, 0.008)), 0.003, mat="bone")


def vambrace(S, snap, L, side):
    el, wr, b, Lf = forearm_frame(L, side)
    c = el + b * Lf * 0.58
    reg = Inter(Offset(snap, 0.0055), Slab(c, b, Lf * 0.33), Sphere(c, 0.16), k=0.003)
    S.add(Bounded(BH.ScaleField(reg, amp=0.0018), c - 0.2, c + 0.2), 0.001, mat="scale")
    for tt in (0.26, 0.9):
        cc = el + b * Lf * tt
        S.add(Bounded(Inter(Offset(snap, 0.008), Slab(cc, b, 0.005), Sphere(cc, 0.12), k=0.002), cc - 0.14, cc + 0.14),
              0.001, mat="trim")


def greave(S, snap, L, side):
    """Slim pointed shin plate (one long scale, V top under the knee) on the boot front (board r3: 'bulky leg
    wraps' = the stacked scale rings) + a small flat knee disc."""
    kn, an = L["knee_" + side], L["ankle_" + side]
    ax = norm(an - kn)
    c = kn + (an - kn) * 0.42
    front = HalfSpace(c + V(0, -0.02, 0), V(0, 1, 0))
    top = kn + ax * 0.1
    vtop = Union(HalfSpace(top, norm(V(0.9, 0, 1))), HalfSpace(top, norm(V(-0.9, 0, 1))))
    strip = Slab(V(float(c[0]), 0, 0), V(1, 0, 0), 0.034)
    reg = Inter(Offset(snap, 0.0045), front, vtop, strip, HalfSpace(an + V(0, 0, 0.09), V(0, 0, -1)), k=0.003)
    S.add(Bounded(reg, c - 0.25, c + 0.25), 0.001, mat="scale")
    S.add(Bounded(Inter(Offset(snap, 0.0062), front, vtop, Slab(V(float(c[0]), 0, 0), V(1, 0, 0), 0.004),
                        HalfSpace(an + V(0, 0, 0.11), V(0, 0, -1)), k=0.002), c - 0.25, c + 0.25), 0.001, mat="trim")
    pc = kn + V(0, -0.03, 0.01)
    S.add(Bounded(Inter(Offset(snap, 0.0055), Sphere(pc, 0.03), HalfSpace(kn + V(0, -0.02, 0), V(0, 1, 0)), k=0.003),
                  kn - 0.12, kn + 0.12), 0.002, mat="scale")


def vertebra_belt(S, L):
    for i in range(22):
        a = (i + 0.5) / 22 * 2 * math.pi
        d = norm(V(math.sin(a), -math.cos(a), 0))
        p = trace_in(S, V(0, 0.0, BELT_Z), d, r=0.4)
        S.add(Ellipsoid(p + d * 0.004, V(0.014, 0.014, 0.017)), 0.003, mat="bone")


def kilt_params(S, z=BELT_Z - 0.015):
    c = V(0, 0.01, z)
    xs = ray_hit(S, c, V(1, 0, 0), r_max=0.5)[0]
    yf = ray_hit(S, c, V(0, -1, 0), r_max=0.5)[1]
    yb = ray_hit(S, c, V(0, 1, 0), r_max=0.5)[1]
    rx = float(xs) + 0.01
    ry = (float(yb) - float(yf)) / 2 + 0.01
    return dict(top_z=BELT_Z - 0.01, hem_z=0.6, r_top=rx, r_hem=rx * 1.22, squash=ry / rx, cy=float(yf + yb) / 2,
                yf=float(yf), yb=float(yb))


def war_skirt(kp):
    """C1 r4 (board r3: 'long rectangular hip panels'): two narrow loin tongues only -- front to mid-thigh, back a
    little longer -- tapering to a serpent-tongue point; the hips and both legs stay free and readable."""
    S = Sculpt(materials=MATERIALS, default_mat="cloth")
    top = kp["top_z"] + 0.015
    cone = RoundCone(V(0, kp["cy"], top + 0.02), V(0, kp["cy"], kp["hem_z"] - 0.12), kp["r_top"], kp["r_hem"] + 0.02,
                     squash=(kp["squash"], 1.0))
    sh = Shell(cone, 0.004)
    for side, ang, w, hz, seed in (("F", 0.0, 0.07, 0.7, 13), ("B", math.pi, 0.085, 0.64, 15)):
        d = V(math.sin(ang), -math.cos(ang), 0)
        side_v = V(math.cos(ang), math.sin(ang), 0)
        c0 = V(0, kp["cy"], top)
        pc = V(0, kp["cy"], hz)
        outline = Inter(HalfSpace(V(0, kp["cy"], 0) + d * 0.02, -d),              # this side of the body only
                        HalfSpace(c0 + side_v * w, norm(side_v + V(0, 0, -0.1))),   # tapering edges
                        HalfSpace(c0 - side_v * w, norm(-side_v + V(0, 0, -0.1))),
                        HalfSpace(V(0, 0, top), V(0, 0, 1)),
                        HalfSpace(pc, norm(V(0, 0, -1) + side_v * 0.6)),            # serpent-tongue point
                        HalfSpace(pc, norm(V(0, 0, -1) - side_v * 0.6)), k=0.003)
        panel = Inter(sh, outline, k=0.002)
        lo, hi = V(-0.5, -0.5, hz - 0.08), V(0.5, 0.5, top + 0.04)
        S.add(Bounded(Displace(panel, 0.001, 18.0, 2, seed=seed), lo, hi), 0.0, mat="cloth")
        border = Inter(Offset(sh, 0.0015), Diff(Offset(outline, 0.002), Offset(outline, -0.011)), k=0.002)
        S.add(Bounded(border, lo, hi), 0.001, mat="cloth_trim")
        r = kp["r_top"] * kp["squash"] + 0.018
        p = V(0, kp["cy"], top - 0.05) + d * r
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


# ============================================================================ hood tail (spring chain)
HAIR_CHAIN = 3


def tail_curve(S, H):
    """C1 r4: the hood tail runs from under the cobra sheet down the back to the calves (was to the hips), flaring
    away from the back so it hangs clear of the hips and swings visibly in profile."""
    pts = [H(0, 0.09, -0.2), H(0, 0.14, -0.27)]
    yb = {}
    for z in (1.4, 1.26, 1.1, 0.95):
        yb[z] = float(trace_in(S, V(0, 0.0, z), V(0, 1, 0), r=0.4)[1])
    for z in (1.4, 1.26, 1.1, 0.95):
        pts.append(V(0, yb[z] + 0.06 + 0.16 * (1.4 - z) ** 1.15, z))
    y95 = pts[-1][1]
    for z in (0.78, 0.6, 0.44):
        pts.append(V(0, y95 + 0.3 * (0.95 - z), z))
    P, _ = anatomy.resample(np.array(pts), step=0.01)
    return P


def chain_points(C, n=HAIR_CHAIN):
    sl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    ts = np.linspace(0.04, 0.97, n + 1) * sl[-1]
    return [V(np.array([np.interp(t, sl, C[:, a]) for a in range(3)])) for t in ts]


def hood_tail(C):
    """Broad scaled tail (the cobra hood's back continuing as a snake body), tapering to a bone rattle; pale bone
    chevron bands for value contrast while it swings."""
    S = Sculpt(materials=MATERIALS, default_mat="scale")
    n = len(C)
    f = np.linspace(0, 1, n)
    R = 0.078 * np.sin(np.clip(f * 1.4 + 0.3, 0, 1) * math.pi / 2) ** 0.6 * (1 - 0.78 * f) + 0.011
    rib = Chain(list(C), list(R), squash=(0.45, 1.0), ref=(0, 1, 0))
    S.add(BH.ScaleField(rib, amp=0.0016), 0.0, mat="scale")
    for j in range(9):
        k = int(n * (0.14 + 0.085 * j))
        if k >= n - 3:
            break
        tn = norm(C[min(k + 1, n - 1)] - C[k - 1])
        S.paint(Inter(Slab(C[k], tn, 0.011), Sphere(C[k], float(R[k]) * 1.2)), "mark", soft=0.004, value=1.0)
    S.add(Chain(list(C + V(0, 0.007, 0))[2:-3], list(R[2:-3] * 0.16), squash=(0.6, 1.0), ref=(0, 1, 0)), 0.004,
          mat="suit")
    for j in range(3):
        q = C[-1] + norm(C[-1] - C[-3]) * (0.012 + 0.022 * j)
        S.add(Ellipsoid(q, V(0.016 - 0.003 * j, 0.012, 0.014)), 0.004, mat="bone")
    return S


def tail_bounds(C):
    return C.min(axis=0) - 0.1, C.max(axis=0) + 0.1


# ============================================================================ rigid gear
def cobra_sheet(H):
    """The flared cobra hood: a thin spade-shaped sheet behind the head (concave toward the face), widest at the
    temples, tapering into the neck, its top meeting the crown -- frames the face like a rearing cobra from the
    front, thin in profile. Returns (sheet, outline, centre, R, t) for paint masks."""
    s = H.s
    c = H(0, -0.29, -0.05)
    R = 0.35 * s
    t = 0.0055 * s
    # teardrop: narrow at the crown (meets the cowl), flaring widest at jaw level, tapering into the neck
    outline = Union(Ellipsoid(H(0, 0.0, -0.09), H.r(0.235, 1.0, 0.105)),
                    Ellipsoid(H(0, 0.0, 0.0), H.r(0.1, 1.0, 0.105)),
                    Ellipsoid(H(0, 0.0, -0.19), H.r(0.075, 1.0, 0.085)), k=0.045 * s)
    behind = HalfSpace(H(0, -0.01, 0), V(0, -1, 0))
    sheet = Inter(Shell(Sphere(c, R), t), outline, behind, k=0.003)
    return sheet, outline, c, R, t


def hood(snapH, H, captain=False):
    """Snake hood: scaled cowl over the skull (face opening wide, hem high at the throat so the neck shows), the
    cobra sheet behind the head (pale banded front, bone spectacle marks on the BACK only), viper-head crest over
    the brow with bone fangs; captain: gold rims + tall bone spine crest + sheet spurs."""
    S = Sculpt(materials=GEAR_MATS, default_mat="scale")
    s = H.s
    rim_mat = "trim" if captain else "suit"
    face = Union(Ellipsoid(H(0, -0.125, -0.06), H.r(0.064, 0.1, 0.098)),       # r4b: tighter oval framing
                 Ellipsoid(H(0, -0.13, -0.15), H.r(0.054, 0.09, 0.07)), k=0.02)
    hem = HalfSpace(H(0, 0, -0.17), norm(V(0, 0.55, -1)))          # high at the throat, lower at the nape
    shell = Inter(BM.shell(snapH, 0.011, 0.0012), hem, k=0.004)
    cowl = Diff(shell, face, k=0.004)
    lo, hi = H(0, 0, 0) - 0.35, H(0, 0, 0) + 0.35
    S.add(Bounded(BH.ScaleField(cowl, amp=0.0016), lo, hi), 0.0, mat="scale")
    rim = Inter(BM.shell(snapH, 0.0145, 0.0), Diff(Offset(face, 0.008), face), hem, k=0.002)
    S.add(Bounded(rim, lo, hi), 0.002, mat=rim_mat)
    sheet, outline, c, R, t = cobra_sheet(H)
    S.add(Bounded(BH.ScaleField(sheet, amp=0.0016), lo, hi), 0.008 * s, mat="scale")
    frim = Inter(Shell(Sphere(c, R), t + 0.0018), Diff(outline, Offset(outline, -0.009)),
                 HalfSpace(H(0, -0.01, 0), V(0, -1, 0)), k=0.002)
    S.add(Bounded(frim, lo, hi), 0.002, mat=rim_mat)
    # paint: pale banded belly scales on the FRONT face of the sheet, spectacle marks on the BACK face only
    # masks hug the sheet's two faces only (a plain Sphere(c, R) also contains the whole cowl -> r4a striped towel)
    front = Inter(Diff(Sphere(c, R - t * 0.3), Sphere(c, R - t * 3.0)), outline)
    back = Inter(Diff(Sphere(c, R + t * 3.0), Sphere(c, R + t * 0.3)), outline)
    S.paint(Bounded(front, lo, hi), "belly", soft=0.002, value=1.0)
    for j in range(5):
        z = -0.18 + 0.045 * j
        S.paint(Bounded(Inter(front, Slab(H(0, 0, z), V(0, 0, 1), 0.006 * s)), lo, hi), "mark2", soft=0.003, value=0.8)
    for sx in (1, -1):
        # r4c: smaller, softer spectacle marks (full-size bone rings read as cartoon eyes from behind)
        S.paint(Bounded(Inter(back, Ellipsoid(H(sx * 0.155, 0.1, -0.1), H.r(0.034, 0.3, 0.036))), lo, hi), "mark",
                soft=0.004, value=0.7)
        S.paint(Bounded(Inter(back, Ellipsoid(H(sx * 0.155, 0.1, -0.1), H.r(0.016, 0.3, 0.017))), lo, hi), "mark2",
                soft=0.003, value=1.0)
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
        for sx in (1, -1):                                      # sheet side spurs
            p = H(sx * 0.18, 0.015, -0.09)
            d = norm(V(sx, 0.3, 0.6))
            S.add(RoundCone(p - d * 0.01, p + d * 0.06 * s, 0.011 * s, 0.002), 0.006, mat="bone")
    return S


def mantle(snapA, L, side, big=False):
    """C1 r4 (board r3: 'marshmallow white pauldron'): a serpent-scale shoulder mantle -- three thin overlapping
    scale lames in the tier colour stepping down the deltoid, dark rolled rims, one short bone fang at the top."""
    S = Sculpt(materials=GEAR_MATS, default_mat="scale")
    sx = 1 if side == "L" else -1
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    a = norm(el - sh)
    up = norm(V(0, 0, 1) - a * float(np.dot(V(0, 0, 1), a)))
    cap = sh + a * 0.03 + up * 0.02
    R = 0.098 * (1.1 if big else 1.0)
    lo, hi = cap - 0.25, cap + 0.25
    plane = HalfSpace(sh - up * 0.035, -up)
    inner = HalfSpace(V(float(sh[0]) - sx * 0.06, 0, 0), V(-sx, 0, 0))
    rim_mat = "trim" if big else "suit"
    for i, (t0, t) in enumerate(((0.0, 0.016), (0.045, 0.0125), (0.088, 0.009))):
        rr = R - 0.016 * i
        body = Inter(BM.shell(snapA, t, t - 0.006), Sphere(cap + a * t0, rr), plane, inner, k=0.004)
        S.add(Bounded(BH.ScaleField(body, amp=0.0016), lo, hi), 0.0015, mat="scale")
        rim = Inter(BM.shell(snapA, t + 0.0015, t - 0.005), Diff(Sphere(cap + a * t0, rr + 0.001),
                                                               Sphere(cap + a * t0, rr - 0.0045)),
                    plane, inner, k=0.002)
        S.add(Bounded(rim, lo, hi), 0.0015, mat=rim_mat)
    d = norm(up + V(sx * 0.35, 0, 0))
    p = trace_in(S, sh + a * 0.02, d, r=0.3)
    S.add(RoundCone(p - d * 0.006, p + d * (0.05 if big else 0.032) + a * 0.012, 0.009, 0.0016), 0.004, mat="bone")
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
            out[nm] = (mantle(snapA, L, nm[-1], big=(nm[-1] == "R")), "upperarm_" + nm[-1])
    return out


GEAR_TRIS = {"hood": 2100, "hood_captain": 2400, "mantle": 520}


# ============================================================================ palette + painters
# Value ladder (albedo luma, sRGB): bone ~78% (rims, fangs, belt, pauldron) > skin ~52% (only the face) >
# emerald scale ~34% (saturated, bright bone-ish lips on each scale) > emerald cloth ~26% > black suit ~9%.
# The emerald/black/bone triad is disjoint from Seraphine (tan skin, red/pale hair, teal/bronze).
PAL = dict(
    # C1 r4: warm olive-bronze skin (was a pale 62 % peach = "mannequin"), berry lips, near-black green kohl
    skin=shaders.srgb(172, 122, 92), skin_warm=shaders.srgb(186, 100, 80), skin_cool=shaders.srgb(116, 102, 96),
    lips=shaders.srgb(104, 22, 42), skin_rough=0.6, tattoo=shaders.srgb(12, 22, 16),
    iris=shaders.srgb(196, 210, 40), sclera=shaders.srgb(222, 214, 196),
    brow=shaders.srgb(18, 16, 14), brow_hi=shaders.srgb(50, 44, 40), brow_hi_amt=0.04, brow_rough=0.85,
    suit=shaders.srgb(26, 28, 28), suit_worn=shaders.srgb(70, 74, 70),
    leather=shaders.srgb(30, 30, 28), leather_worn=shaders.srgb(72, 70, 64),
    leather_dark=shaders.srgb(20, 20, 20), leather_dark_worn=shaders.srgb(62, 62, 58), sole=shaders.srgb(20, 18, 16),
    scale=shaders.srgb(16, 104, 58), scale_rim=shaders.srgb(96, 150, 96), scale_deep=shaders.srgb(4, 26, 14),
    cloth=shaders.srgb(14, 90, 50), cloth_trim=shaders.srgb(18, 18, 18),
    bone=shaders.srgb(228, 214, 178), bone_dark=shaders.srgb(110, 92, 64),
    trim=shaders.srgb(228, 214, 178), trim_bone=True, trim_patina=shaders.srgb(110, 90, 50), trim_patina_amt=0.25,
    bronze=shaders.srgb(178, 140, 70), bronze_patina=shaders.srgb(70, 60, 44), bronze_patina_amt=0.3,
    mark=shaders.srgb(226, 212, 170), mark2=shaders.srgb(14, 18, 14), belly=shaders.srgb(150, 176, 112),
)
TIER_PAL = {
    "jade": {},
    "crimson": dict(scale=shaders.srgb(132, 20, 26), scale_rim=shaders.srgb(190, 110, 90), scale_deep=shaders.srgb(36, 4, 8),
                    cloth=shaders.srgb(128, 16, 22), iris=shaders.srgb(230, 130, 30), belly=shaders.srgb(206, 150, 110),
                    lips=shaders.srgb(70, 18, 26), tattoo=shaders.srgb(30, 6, 8)),
    "dusk": dict(scale=shaders.srgb(74, 42, 118), scale_rim=shaders.srgb(150, 130, 190), scale_deep=shaders.srgb(20, 8, 36),
                 cloth=shaders.srgb(64, 32, 104), iris=shaders.srgb(210, 130, 240), belly=shaders.srgb(176, 150, 196),
                 lips=shaders.srgb(84, 30, 76), tattoo=shaders.srgb(20, 10, 34)),
    "captain": dict(scale=shaders.srgb(22, 124, 70), scale_rim=shaders.srgb(214, 176, 80),
                    cloth=shaders.srgb(20, 20, 22), cloth_trim=shaders.srgb(214, 168, 64),
                    trim=shaders.srgb(222, 172, 70), trim_bone=False, mark=shaders.srgb(230, 190, 90),
                    iris=shaders.srgb(240, 200, 60), belly=shaders.srgb(214, 186, 110)),
}


def p_viper_scale(c, pal):
    rgb, rough, metal, emit = BH.p_scale(c, pal)
    w = c.paint("belly")              # C1 r4: pale belly scales on the cobra sheet front (keeps the scale shading)
    if w.any():
        rgb = shaders.mix(rgb, rgb / np.maximum(pal["scale"], 1e-3) * pal["belly"] * 0.8 + pal["belly"] * 0.2,
                          np.clip(w, 0, 1) * 0.85)
    for key in ("mark", "mark2"):
        w = c.paint(key)
        if w.any():
            rgb = shaders.mix(rgb, pal[key], np.clip(w, 0, 1) * 0.92)
    return rgb, rough, metal, emit


def p_trim(c, pal):
    if pal.get("trim_bone"):
        return BM.p_bone(c, dict(pal, bone=pal["trim"]))
    return shaders.p_metal(c, pal, "trim")


def p_viper_skin(c, pal):
    """BH.p_skin (lash line, brow strokes) + r4c: saturated MATTE berry lips (the lib's glossy, 75 % lips baked a muted
    mauve that the studio key turned into a pale specular smear)."""
    rgb, rough, metal, emit = BH.p_skin(c, pal)
    lips = np.clip(c.paint("lips") * 1.15, 0, 1)
    if lips.any():
        rgb = shaders.mix(rgb, pal["lips"], 0.85 * lips)
        rough = rough + 0.26 * lips
    return rgb, np.clip(rough, 0.3, 0.9), metal, emit


PAINTERS = {"skin": p_viper_skin, "scale": p_viper_scale, "suit": lambda c, pal: shaders.p_leather(c, pal, "suit"),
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
    TC = tail_curve(S, H)
    base = [charkit.mesh_sculpt(S, "body", args.h or 0.0035, colors=MAT_COLORS),
            charkit.mesh_sculpt(war_skirt(info["kilt"]), "kilt", 0.003, colors=MAT_COLORS),
            charkit.mesh_sculpt(hood_tail(TC), "tail", 0.003, *tail_bounds(TC), colors=MAT_COLORS)]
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
    views = [dict(target=(0.6, 0, 0.95), ortho=2.6, yaw=y, dist=9, pitch=4) for y in (0, 40, 160, 90)]
    preview.render_views(os.path.join(out, "viper_full.png"), views, res=(760, 900))
    print(f"[viper] preview done in {time.time()-t0:.1f}s")


# ============================================================================ build
def crotch_mask(P):
    ax = np.clip(1.0 - (np.abs(P[:, 0]) - 0.03) / 0.04, 0, 1)
    az = np.clip(1.0 - np.abs(P[:, 2] - (LEG_GAP_TOP + 0.03)) / 0.1, 0, 1)
    return ax * az * (np.abs(P[:, 1]) < 0.25)


def build(args):
    global OUT_MODELS, OUT_TEX
    T0 = time.time()
    if args.outdir:                       # staging build (promote by hand)
        od = os.path.abspath(args.outdir)
        OUT_MODELS = os.path.join(od, "models")
        OUT_TEX = os.path.join(od, "textures")
        os.makedirs(OUT_MODELS, exist_ok=True)
        os.makedirs(OUT_TEX, exist_ok=True)
    report_path = (os.path.join(os.path.abspath(args.outdir), "viper_report.json") if args.outdir
                   else os.path.join(HERE, "out", "viper_report.json"))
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
    TC = tail_curve(S, H)
    St = hood_tail(TC)
    pipeline.log(f"sculpts ready {time.time()-t:.1f}s ({len(S.ops)} body ops)")
    L["kilt_chain_pts"] = charkit.kilt_chain_points(KP, KILT_CHAIN)
    L["hair_chain_pts"] = chain_points(TC)
    arm = rig.build_armature(L, ASSET, hair_chain=HAIR_CHAIN, kilt_chain=KILT_CHAIN)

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
        his["tail"] = [pipeline.sculpt_mesh(St, "tail_hi", h_kilt, *tail_bounds(TC))]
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
    los["tail"] = pipeline.lowpoly(St, "tail_lo", 0.003, 640, *tail_bounds(TC), symmetry=True)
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
    root = np.array(arm.data.bones["hair_1"].head_local)

    def tail_root(P):                     # tail root under the flange rides the head rigidly
        return np.clip(1.0 - (np.linalg.norm(P - root, axis=1) - 0.02) / 0.03, 0, 1) * (P[:, 2] > root[2] - 0.02)
    skin.skin(los["tail"], arm, method="sdf", allowed=["head"] + [f"hair_{i+1}" for i in range(HAIR_CHAIN)],
              power=3.0, overrides=[(tail_root, "head")])
    for nm, (_, bone) in G.items():
        charkit.rigid_bind(los[nm], arm, bone)
    pipeline.log(f"skinning {time.time()-t:.1f}s")
    common = ["body", "hand_L", "hand_R", "kilt", "tail"]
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
    charkit.smart_uv(los["tail"], 70.0, 1.0)
    for nm in G:
        charkit.smart_uv(los[nm], 62.0, 1.3 if nm.startswith("hood") else 1.0)
    pipeline.log(f"UV charts {time.time()-t:.1f}s")

    extra_p = dict(eyes=[tuple(e) for e in hi_["eyes"]], eye_r=hi_["eye_r"], eye_fwd=hi_["eye_fwd"],
                   z_knee=float(VIPER["knee_z"]), z_chest=float(VIPER["chest_z"]), iris_deg=36.0, pupil_deg=13.0)
    sculpt_of = {"body": S, "hand_L": Sh["L"], "hand_R": Sh["R"], "kilt": Sk, "tail": St}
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
        pipeline.write_json(report_path, report)
    report["seconds"] = time.time() - T0
    pipeline.write_json(report_path, report)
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
    ap.add_argument("--outdir", default=None)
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
