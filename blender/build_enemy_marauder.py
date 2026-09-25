"""Build the Ashen Marauder (grunt enemy, Heninger/Longmoan analogue) in 4 colour/gear TIERS with the blender/lib
pipeline.

Usage (headless, from the project root):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_enemy_marauder.py -- [options]
Options:
  --preview tiers|heads     clay renders to progress/shots/enemies-art-1/dev/ (no export)
  --fast                    coarser hi-poly + 1024 atlas
  --stage skin              LO meshes + weights + stretch QA only (progress/tmp/marauder_skin_test.glb, iron gear)
  --tiers straw,rust        export only these tiers (default all four)
Default: public/assets/models/enemy_marauder_<tier>.glb (+ enemy_marauder.glb = straw, the untiered stage grunt),
textures public/assets/textures/enemy_marauder_<tier>_*.png, report blender/out/marauder_report.json.

Design: a burly 1.86 m raider, shaved ash-smeared head, soot war-paint mask across the eyes, heavy scowling brow and a
broken nose; bare heavy arms in leather wraps, a sleeveless ragged tunic, a studded belt, a loincloth (front/back
cloth panels + leather tassets on the kilt spring chains), dark leather trousers, fur-cuffed wrapped boots.
One shared body/UV layout; every tier adds rigid/conforming gear and re-bakes the albedo with its palette:
  straw  : pale straw rags, stitched leather cap with stub horns                        (+ weapon_club)
  rust   : rust-red rags, horned iron half-helm, studded leather jerkin, leather L pauldron   (+ weapon_mace)
  violet : violet-dyed cloth, beast-skull helm with long horns, crossed chains, iron R pauldron (+ weapon_mace_flanged)
  iron   : slate cloth, horned great-helm w/ cheek plates, steel cuirass, spiked steel pauldrons both
           sides, knee cops                                                                  (+ weapon_mace_spiked)
Read at game distance: straw = bright/yellow + small head; rust = orange-red + one shoulder; violet = dark purple +
bone-white skull and the widest horns; iron = silver plate + both shoulders (widest silhouette).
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

from lib.sdf import (V, norm, rot, basis, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff,
                     Bounded, Offset, RoundCone, RoundBox, Torus, Slab, Shell, Displace, SymX, Func)
from lib.charkit import ray_hit, trace_in

ROOT = os.path.dirname(HERE)
OUT_MODELS = os.path.join(ROOT, "public", "assets", "models")
OUT_TEX = os.path.join(ROOT, "public", "assets", "textures")
DEV = os.path.join(ROOT, "progress", "shots", "enemies-art-1", "dev")
ASSET = "enemy_marauder"

# Proportions (Blender, metres); height matches src/enemies/types/marauder.js (1.86).
MARAUDER = dict(
    height=1.86, head_h=0.236,
    shoulder_x=0.218, shoulder_z=1.50, clav_in_x=0.025,
    hip_x=0.1, hip_joint_z=0.92, pelvis_z=0.97,
    knee_z=0.50, ankle_z=0.085, foot_len=0.27, stance_x=0.115,
    spine_z=1.08, chest_z=1.26, neck_z=1.515, head_base_z=1.625,
    upperarm=0.31, forearm=0.275, hand=0.195,
    arm_down=40.0, arm_fwd=7.0, elbow_bend=12.0,
)
STYLE = dict(muscle=1.22, defin=0.6, fat=0.55, chest=1.16, lats=1.1, traps=1.38, waist=1.16, delts=1.2, arm=1.16,
             forearm=1.32, neck=1.32,
             brow=1.6, jaw=1.34, scowl=1.35, cheek=1.12, chin=1.2, nose_len=1.0, nose_w=1.45, nose_bump=1.9,
             lip=1.02, mouth_w=1.06, eye=0.92, squint=1.3, skull_w=1.05, skull_h=0.97, ear=1.04, fem=0.0)
MATERIALS = ["skin", "eye", "nail", "brow", "cloth", "cloth_trim", "pants", "leather", "leather_dark", "fur",
             "bronze", "iron", "sole"]
GEAR_MATS = ["tleather", "leather_dark", "iron", "steel", "bone", "horn", "cloth", "fur", "bronze"]
KINDS = {"cloth_trim": "cloth", "pants": "cloth", "tleather": "leather", "steel": "iron", "bone": "nail",
         "horn": "nail"}
WRIST_CUT_T = 0.90
HAND_CUT_T = 0.84
GRIP_R = 0.021
BELT_Z = 1.0
KILT_CHAIN = 2
LEG_GAP_TOP = 0.80
HEAD_BOX = (V(-0.15, -0.17, 1.585), V(0.15, 0.155, 1.9))
FACE_DENSITY = 2.6

TIERS = {
    "straw": ["helm_straw"],
    "rust": ["helm_rust", "jerkin", "pauldron_leather_L"],
    "violet": ["helm_skull", "chains", "pauldron_iron_R"],
    "iron": ["helm_iron", "cuirass", "pauldron_steel_L", "pauldron_steel_R", "kneecop_L", "kneecop_R"],
}
HORNS = []          # (base, tip) of every horn (painter gradient)


# ============================================================================ helpers
def forearm_frame(L, side):
    el, wr = L["elbow_" + side], L["wrist_" + side]
    b = norm(wr - el)
    return el, wr, b, float(np.linalg.norm(wr - el))


def neck_cutter(L, r0=0.078, s=0.35):
    nk = L["neck"]
    c = V(0.0, float(nk[1]) - 0.004, float(nk[2]) - 0.05)
    return Inter(charkit.funnel_cutter(c, r0, s), HalfSpace(nk + V(0, 0.01, -0.06), -norm(V(0, 0.2, 1))))


def arm_cutter(L, side, t=0.02, pad=0.0):
    """Everything on the arm beyond a plane perpendicular to the upper arm near the shoulder joint (armhole)."""
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    a = norm(el - sh)
    c = sh + (el - sh) * t - a * pad
    return Inter(HalfSpace(c, -a), Sphere(el, 0.42)), c, a


def shell(snap, t_out, t_in):
    """Thin conforming shell between two offsets of the body (gear plates: never a solid lump inside the body)."""
    return Diff(Offset(snap, t_out), Offset(snap, t_in))


def horn(S, b0, rel, r0, s=1.0, mat="horn", rings=True, collar=None):
    pts = [b0] + [b0 + V(*p) * s for p in rel]
    P, _ = anatomy.resample(np.array(pts), step=0.007)
    f = np.linspace(0, 1, len(P))
    R = (r0 * (1 - f) ** 0.85 + 0.003) * s
    S.add(Chain(list(P), list(R)), 0.005, mat=mat)
    if rings:
        for j in range(3, int(len(P) * 0.65), 3):
            tn = norm(P[min(j + 1, len(P) - 1)] - P[j - 1])
            S.sub(Torus(P[j], R[j] + 0.0008, 0.0016, basis(tn)[:, [1, 2, 0]]), 0.0014)
    if collar:
        tn = norm(P[2] - P[0])
        S.add(Torus(P[1], R[1] + 0.0015, 0.0055, basis(tn)[:, [1, 2, 0]]), 0.002, mat=collar)
    HORNS.append((P[0], P[-1]))
    return P


# ============================================================================ body
def body_sculpt(L, gear_on=True):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    T = anatomy.Frame(L)
    info = {"arms": {}, "legs": {}}
    anatomy.torso(S, L, STYLE)
    anatomy.E(S, T, (0, -0.035, 1.17), (0.148, 0.14, 0.14), k=0.07)       # raider's gut
    anatomy.E(S, T, (0, 0.06, 1.47), (0.16, 0.1, 0.12), k=0.06)           # heavy upper back / traps
    for s in ("L", "R"):
        info["arms"][s] = anatomy.arm(S, L, s, STYLE)
        info["legs"][s] = anatomy.leg(S, L, s, STYLE)
        anatomy.foot(S, L, s)
    info["head"] = anatomy.head(S, L, STYLE)
    brute_face(S, L, info["head"])
    for s, ai in info["arms"].items():
        anatomy.arm_details(S, L, s, STYLE, ai)
    if not gear_on:
        return S, info
    snap = S.snapshot()
    trousers(S, snap)
    info["kilt"] = kilt_params(S)
    for s in ("L", "R"):
        wrapped_boot(S, snap, L, s)
        el, wr, b, Lf = forearm_frame(L, s)
        c = el + b * Lf * WRIST_CUT_T
        S.sub(Bounded(Inter(HalfSpace(c, -b), Sphere(wr, 0.17)), wr - 0.17, wr + 0.17))
        gear.bracer(S, snap, L, s, info["arms"][s], t0=0.34, t1=0.975, thick=0.010, plate=False)
    tunic(S, snap, L)
    snap2 = S.snapshot()
    baldric(S, snap2, L)
    gear.belt(S, snap2, L, z=BELT_Z, half=0.046, thick=0.024, buckle=True)
    anatomy.separate_legs(S, L, top_z=LEG_GAP_TOP, gap=0.014)
    return S, info


def brute_face(S, L, hi):
    """Ashen raider face: heavy brows, shaved stubbled scalp + jaw, soot war-paint mask across the eyes."""
    H = hi["H"]
    s = H.s
    anatomy.eyebrows(S, H, scowl=1.35, thick=1.35)
    S.paint(Union(Ellipsoid(H(0, -0.045, -0.105), H.r(0.074, 0.07, 0.045)),
                  Ellipsoid(H(0, -0.06, -0.075), H.r(0.06, 0.05, 0.02)), k=0.01), "stubble", soft=0.012, value=0.85)
    S.paint(Ellipsoid(H(0, 0.02, 0.035), H.r(0.1, 0.125, 0.085)), "stubble", soft=0.02, value=0.55)
    # soot mask: a smeared band across the eyes and the bridge of the nose (reads as a dark eye-mask at distance)
    S.paint(Union(Ellipsoid(H(0, -0.085, -0.022), H.r(0.082, 0.045, 0.019)),
                  Ellipsoid(H(0.04, -0.08, -0.045), H.r(0.02, 0.03, 0.022)),
                  Ellipsoid(H(-0.04, -0.08, -0.045), H.r(0.02, 0.03, 0.022)), k=0.008), "tattoo", soft=0.01,
            value=0.95)
    S.paint(Union(Sphere(H(0, -0.105, -0.07), 0.018 * s), Sphere(H(0.05, -0.075, -0.05), 0.02 * s),
                  Sphere(H(-0.05, -0.075, -0.05), 0.02 * s)), "blush", soft=0.02, value=0.5)
    dzm = hi["mouth_dz"]
    S.paint(Union(Ellipsoid(H(0, -0.099, -0.0995 + dzm), H.r(0.024, 0.009, 0.0045)),
                  Ellipsoid(H(0, -0.097, -0.1078 + dzm), H.r(0.021, 0.009, 0.0055)), k=0.003), "lips", soft=0.003)


def trousers(S, snap):
    reg = Inter(Offset(snap, 0.005), HalfSpace(V(0, 0, BELT_Z + 0.02), V(0, 0, 1)),
                HalfSpace(V(0, 0, 0.28), V(0, 0, -1)), k=0.004)
    S.add(Bounded(Displace(reg, 0.0012, 22.0, 2, seed=5), V(-0.4, -0.3, 0.25), V(0.4, 0.3, BELT_Z + 0.05)), 0.0,
          mat="pants")


def kilt_params(S, z=BELT_Z - 0.012):
    """Loincloth frustum fitted to the actual waist cross-section (under the belt)."""
    c = V(0, 0.01, z)
    xs = ray_hit(S, c, V(1, 0, 0))[0]
    yf = ray_hit(S, c, V(0, -1, 0))[1]
    yb = ray_hit(S, c, V(0, 1, 0))[1]
    cy = (yf + yb) / 2
    rx = float(xs) + 0.012
    ry = (float(yb) - float(yf)) / 2 + 0.012
    return dict(top_z=BELT_Z + 0.015, hem_z=0.58, r_top=rx, r_hem=rx * 1.18, squash=ry / rx, cy=float(cy))


def wrapped_boot(S, snap, L, side, top=0.36):
    """Leather-wrapped boot: shaft hull, 3 tilted wrap straps, thick sole; fur cuff round the calf."""
    an, ball = L["ankle_" + side], L["ball_" + side]
    lo, hi = V(an[0] - 0.17, an[1] - 0.3, -0.05), V(an[0] + 0.17, an[1] + 0.17, top + 0.12)
    hull = RoundCone(an + V(0, 0.004, -0.01), V(an[0], an[1] + 0.012, top + 0.02), 0.058, 0.066, squash=(1.1, 0.95))
    foot_hull = RoundCone(an + V(0, 0.01, -0.04), ball + V(0, 0, 0.004), 0.054, 0.046, squash=(1.0, 1.3),
                          ref=(0, 0, 1))
    body = Union(Offset(snap, 0.009), hull, foot_hull, k=0.03)
    S.add(Bounded(Inter(body, HalfSpace(V(0, 0, top), V(0, 0, 1)), k=0.004), lo, hi), 0.0, mat="leather")
    for z, tilt in ((0.12, 0.25), (0.2, -0.2), (0.28, 0.22)):
        n = norm(V(0.1 if side == "L" else -0.1, tilt, 1))
        S.add(Bounded(Inter(Offset(body, 0.004), Slab(V(an[0], an[1], z), n, 0.013), k=0.002), lo, hi), 0.0015,
              mat="leather_dark")
    sole = Inter(Offset(body, 0.006), HalfSpace(V(0, 0, 0.03), V(0, 0, 1)), k=0.003)
    S.add(Bounded(sole, lo, hi), 0.002, mat="sole")
    S.inter(HalfSpace(V(0, 0, 0.0), V(0, 0, -1)))
    ring = charkit.surface_ring(S, V(an[0], an[1] + 0.01, 0), top - 0.005, 0.1, n=48)
    gear.fur_band(S, ring, n=15, rows=2, length=(0.05, 0.075), width=(0.021, 0.028), droop=0.8,
                  seed=11 if side == "L" else 12, mat="fur", k=0.006, roll=0.018)


def tunic(S, snap, L):
    """Sleeveless ragged tunic from the neckline to under the belt; rolled trim on the kept side of every cut."""
    t = 0.008
    nk = L["neck"]
    lo, hi = V(-0.6, -0.4, BELT_Z - 0.12), V(0.6, 0.4, float(nk[2]) + 0.14)
    NC = neck_cutter(L)
    cuts = [NC]
    rims = []
    for s in ("L", "R"):
        C, c, a = arm_cutter(L, s, t=0.05)
        cuts.append(C)
        rims.append((c, a))
    C = Union(*cuts)
    below = HalfSpace(V(0, 0, float(nk[2]) + 0.1), V(0, 0, 1))
    bottom = HalfSpace(V(0, 0, BELT_Z - 0.09), V(0, 0, -1))
    reg = Diff(Inter(Offset(snap, t), below, bottom, k=0.004), C, k=0.004)
    S.add(Bounded(Displace(reg, 0.0022, 14.0, 3, seed=31), lo, hi), 0.0, mat="cloth")
    for c, a in rims:
        band = Inter(Offset(snap, t + 0.003), Slab(c - a * 0.009, a, 0.0075), Sphere(c, 0.2), k=0.0015)
        S.add(Bounded(band, c - 0.21, c + 0.21), 0.0015, mat="cloth_trim")
    band = Diff(Offset(NC, 0.009), NC)
    S.add(Bounded(Inter(Offset(snap, t + 0.0035), band, below, k=0.0015), lo, hi), 0.0015, mat="cloth_trim")


def baldric(S, snap, L):
    """Diagonal studded leather baldric: left shoulder -> right hip, front and back."""
    pts_f = [V(0.13, -0.02, 1.52), V(0.07, -0.16, 1.4), V(-0.03, -0.18, 1.25), V(-0.12, -0.15, 1.1),
             V(-0.17, -0.08, 1.02)]
    pts_b = [V(0.13, 0.02, 1.52), V(0.07, 0.17, 1.4), V(-0.04, 0.18, 1.25), V(-0.13, 0.14, 1.1),
             V(-0.17, 0.08, 1.02)]
    for pts in (pts_f, pts_b):
        P = gear.strap(S, snap, pts, width=0.056, thick=0.012, mat="leather")
        gear.studs_on(S, list(P[3:-3:5]), r=0.0055, mat="iron", lift=0.012)


def hand_sculpt(L, side):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    anatomy.arm(S, L, side, STYLE)
    anatomy.hand(S, L, side, "grip" if side == "R" else "relaxed", STYLE, grip_r=GRIP_R)
    anatomy.hand_details(S, L, side)
    sc = L["P"]["hand"] / 0.2
    W = L["wrist_" + side]
    h, n = L["hand_h_" + side], L["hand_n_" + side]
    S.paint(Sphere(W + h * 0.1 * sc - n * 0.012, 0.035), "blush", soft=0.02, value=0.6)
    el, wr, b, Lf = forearm_frame(L, side)
    S.inter(HalfSpace(el + b * Lf * HAND_CUT_T, -b))
    return S


def loincloth(kp):
    """Front + back cloth panels (ragged torn hems) and 4 leather tassets on an elliptic frustum."""
    S = Sculpt(materials=MATERIALS, default_mat="cloth")
    rng = np.random.RandomState(7)
    cy = kp["cy"]
    panels = [(0.0, 0.5, "cloth", kp["hem_z"], 0), (math.pi, 0.6, "cloth", kp["hem_z"] + 0.03, 0),
              (1.15, 0.27, "leather", 0.74, 1), (-1.15, 0.27, "leather", 0.74, 1),
              (1.95, 0.27, "leather", 0.75, 1), (-1.95, 0.27, "leather", 0.75, 1)]
    for a_c, a_half, mat, hz, layer in panels:
        rt = kp["r_top"] + 0.004 * layer
        rh = kp["r_hem"] + 0.008 * layer
        cone = RoundCone(V(0, cy, kp["top_z"] + 0.05), V(0, cy + 0.012, hz - 0.08), rt - 0.012, rh + 0.03,
                         squash=(kp["squash"], 1.0))
        th = 0.0055 if mat == "cloth" else 0.0065
        sh = Shell(cone, th)
        d0 = V(math.sin(a_c - a_half), -math.cos(a_c - a_half), 0)
        d1 = V(math.sin(a_c + a_half), -math.cos(a_c + a_half), 0)
        n0 = norm(np.cross(V(0, 0, 1), d0)) * -1.0
        n1 = norm(np.cross(V(0, 0, 1), d1))
        wc = V(0, cy, 0)
        reg = Inter(sh, HalfSpace(wc, n0), HalfSpace(wc, n1), HalfSpace(V(0, 0, hz), V(0, 0, -1)),
                    HalfSpace(V(0, 0, kp["top_z"]), V(0, 0, 1)), k=0.005)
        lo, hi = V(-0.45, -0.45, hz - 0.06), V(0.45, 0.45, kp["top_z"] + 0.04)
        amp = 0.0035 if mat == "cloth" else 0.0012
        S.add(Bounded(Displace(reg, amp, 16.0, 3, seed=40 + int(a_c * 10)), lo, hi), 0.0, mat=mat)
        if mat == "cloth":         # torn hem notches (wide, soft: no sub-voxel slivers)
            for i in range(5):
                a = a_c + (i - 2) / 2.2 * a_half * 0.9 + rng.uniform(-0.08, 0.08)
                r = rh + 0.03
                p = V(math.sin(a) * r, cy - math.cos(a) * r * kp["squash"], hz + rng.uniform(-0.01, 0.005))
                S.sub(Ellipsoid(p, V(0.024, 0.024, rng.uniform(0.03, 0.055)), rot(0, 0, math.degrees(-a))), 0.006)
        else:                      # iron studs down the tasset
            for zz in np.linspace(kp["top_z"] - 0.05, hz + 0.03, 4):
                f = (kp["top_z"] - zz) / (kp["top_z"] - hz)
                r = rt + (rh - rt) * f + th + 0.001
                S.add(Sphere(V(math.sin(a_c) * r, cy - math.cos(a_c) * r * kp["squash"], zz), 0.0065), 0.001,
                      mat="iron")
    return S


# ============================================================================ tier gear
def head_dome(S, snapH, H, t, c1, c2, mat, exclude_ears=True, disp=0.0):
    nrm = norm(np.cross(V(1, 0, 0), c2 - c1))
    if nrm[2] < 0:
        nrm = -nrm
    ears = [Sphere(H(sx * 0.081, 0.013, -0.036), 0.038 * H.s) for sx in (1, -1)]
    dome = Union(Offset(snapH, t), Ellipsoid(H(0, 0.008, 0.016), H.r(0.1 + t, 0.121 + t, 0.108 + t)), k=0.02)
    keep = Sphere(H(0, 0.01, 0.0), 0.17 * H.s)
    reg = Inter(dome, HalfSpace(c1, -nrm), keep, k=0.004)
    if exclude_ears:
        for e in ears:
            reg = Diff(reg, e, k=0.006)
    if disp:
        reg = Displace(reg, disp, 40.0, 2, seed=23)
    lo, hi_ = H(-0.22, -0.22, -0.14), H(0.22, 0.22, 0.2)
    S.add(Bounded(reg, lo, hi_), 0.0, mat=mat)
    return dome, nrm, keep, ears, (lo, hi_)


def rivet_ring(S, H, dome, c1, nrm, n=20, off=0.011, r=0.0045, mat="iron", skip=0.93):
    hc = H(0, 0.01, 0.02)
    cb = c1 + nrm * off
    hcp = hc - nrm * float(np.dot(hc - cb, nrm))
    for i in range(n):
        a = (i + 0.5) / n * 2 * math.pi
        if abs(math.sin(a)) > skip:
            continue
        d = V(math.sin(a), -math.cos(a), 0)
        d = norm(d - nrm * float(np.dot(d, nrm)))
        p = ray_hit(S, hcp, d, r_max=0.3)
        S.add(Sphere(p, r), 0.001, mat=mat)


def helm_straw(snapH, H):
    """Stitched leather skull-cap, rolled brim, two stubby cow horns."""
    S = Sculpt(materials=GEAR_MATS, default_mat="tleather")
    s = H.s
    c1, c2 = H(0, -0.1, 0.048), H(0, 0.112, -0.03)
    dome, nrm, keep, ears, (lo, hi_) = head_dome(S, snapH, H, 0.007, c1, c2, "tleather", disp=0.0008)
    band = Inter(Offset(dome, 0.004), Slab(c1 + nrm * 0.009, nrm, 0.009), keep, k=0.002)
    for e in ears:
        band = Diff(band, e, k=0.004)
    S.add(Bounded(band, lo, hi_), 0.0015, mat="leather_dark")
    top = H(0, 0.008, 0.125)
    for az in (0, 90, 180, 270):             # stitched seams (soft grooves)
        a = math.radians(az)
        d = V(math.sin(a), -math.cos(a), 0)
        pts = np.array([H(0, 0.008, 0.02) + d * 0.13 * s + (top - H(0, 0.008, 0.02) - d * 0.13 * s) * f
                        for f in np.linspace(0.05, 0.95, 10)])
        P = S.project(pts, offset=0.0)
        S.sub(Chain(list(P), 0.0028), 0.004)
    for sx in (1, -1):
        b0 = S.project(np.array([H(sx * 0.075, -0.035, 0.07)]), offset=-0.004)[0]
        horn(S, b0, [(sx * 0.03, -0.004, 0.008), (sx * 0.055, -0.014, 0.03), (sx * 0.064, -0.028, 0.058)], 0.019,
             s=s, collar="leather_dark")
    return S


def helm_rust(snapH, H):
    """Horned iron half-helm: dome, riveted brow band, 2 ribs, forward-curving bull horns in iron collars."""
    S = Sculpt(materials=GEAR_MATS, default_mat="iron")
    s = H.s
    c1, c2 = H(0, -0.103, 0.03), H(0, 0.112, -0.035)
    dome, nrm, keep, ears, (lo, hi_) = head_dome(S, snapH, H, 0.009, c1, c2, "iron", disp=0.0009)
    band = Inter(Offset(dome, 0.0045), Slab(c1 + nrm * 0.012, nrm, 0.012), keep, k=0.002)
    for e in ears:
        band = Diff(band, e, k=0.004)
    S.add(Bounded(band, lo, hi_), 0.0015, mat="iron")
    rivet_ring(S, H, dome, c1, nrm, n=20, off=0.012)
    hc = H(0, 0.01, 0.02)
    top = H(0, 0.008, 0.125)
    for az in (0, 180):
        a = math.radians(az)
        d = V(math.sin(a), -math.cos(a), 0)
        base = hc + d * 0.2
        base = base - nrm * float(np.dot(base - (c1 + nrm * 0.024), nrm))
        P = S.project(np.array([base + (top - base) * f for f in np.linspace(0, 1, 9)]), offset=0.0)
        S.add(Chain(list(P[:-1]), 0.0065, squash=(1.8, 1.0), ref=(0, 0, 1)), 0.002, mat="iron")
    for (x, y, z, r) in ((0.05, -0.06, 0.09, 0.017), (-0.07, 0.05, 0.07, 0.014)):   # dents
        p = S.project(np.array([H(x, y, z)]), offset=0.0)[0]
        S.sub(Sphere(p + norm(p - hc) * r * 0.85, r), 0.005)
    for sx in (1, -1):
        b0 = S.project(np.array([H(sx * 0.098, -0.01, 0.05)]), offset=-0.004)[0]
        horn(S, b0, [(sx * 0.04, -0.01, 0.006), (sx * 0.085, -0.035, 0.018), (sx * 0.112, -0.07, 0.045),
                     (sx * 0.114, -0.105, 0.085), (sx * 0.1, -0.125, 0.112)], 0.026, s=s, collar="iron")
    return S


def helm_skull(snapH, H):
    """Beast-skull helm: a bleached bull cranium worn over the scalp (frontal plate with brow ridges and dark eye
    sockets above the wearer's brows, a broken snout stub), long horns sweeping out and up; violet cloth wrap at
    the back."""
    S = Sculpt(materials=GEAR_MATS, default_mat="bone")
    s = H.s
    c1, c2 = H(0, -0.1, 0.042), H(0, 0.11, -0.05)
    dome, nrm, keep, ears, (lo, hi_) = head_dome(S, snapH, H, 0.012, c1, c2, "bone", disp=0.0012)
    S.add(Ellipsoid(H(0, -0.098, 0.072), H.r(0.074, 0.034, 0.05)), 0.02, mat="bone")         # frontal plate
    S.add(RoundCone(H(0, -0.112, 0.07), H(0, -0.168, 0.048), 0.03 * s, 0.021 * s, squash=(1.35, 1.0),
                    ref=(0, 0, 1)), 0.014, mat="bone")                                        # snout stub
    S.sub(Inter(HalfSpace(H(0, -0.166, 0.0), -norm(V(0, -1, -0.25))), Sphere(H(0, -0.175, 0.045), 0.05 * s)),
          0.004)                                                                              # broken-off end
    for sx in (1, -1):
        S.add(Chain([H(sx * 0.02, -0.126, 0.083), H(sx * 0.045, -0.122, 0.09), H(sx * 0.068, -0.108, 0.082)],
                    0.011 * s), 0.008, mat="bone")                                             # brow ridges
        S.sub(Ellipsoid(H(sx * 0.044, -0.132, 0.071), H.r(0.017, 0.02, 0.014)), 0.006)       # eye sockets
        S.sub(Ellipsoid(H(sx * 0.011, -0.176, 0.046), H.r(0.006, 0.01, 0.007)), 0.003)       # nostril pits
        b0 = S.project(np.array([H(sx * 0.085, -0.05, 0.075)]), offset=-0.006)[0]
        horn(S, b0, [(sx * 0.05, -0.004, 0.004), (sx * 0.12, -0.02, 0.028), (sx * 0.185, -0.05, 0.085),
                     (sx * 0.205, -0.085, 0.155), (sx * 0.19, -0.115, 0.205), (sx * 0.165, -0.13, 0.235)],
             0.034, s=s, mat="bone")
    # cracks
    for (a, b) in ((H(0.03, -0.12, 0.1), H(0.05, -0.08, 0.12)), (H(-0.05, -0.02, 0.12), H(-0.02, 0.03, 0.125))):
        P = S.project(np.array([a, (a + b) / 2, b]), offset=0.0)
        S.sub(Chain(list(P), 0.0022), 0.002)
    # violet cloth wrap knotted at the back of the skull
    back = Inter(Offset(dome, 0.004), Slab(c2 + nrm * 0.018, nrm, 0.017), HalfSpace(H(0, 0.02, 0), V(0, -1, 0)),
                 keep, k=0.004)
    for e in ears:
        back = Diff(back, e, k=0.004)
    S.add(Bounded(Displace(back, 0.0015, 30.0, 2, seed=8), lo, hi_), 0.003, mat="cloth")
    kn = ray_hit(S, H(0, 0.0, -0.01), V(0, 1, -0.2))
    S.add(Ellipsoid(kn + V(0, 0.008, 0), H.r(0.022, 0.016, 0.018)), 0.005, mat="cloth")
    for sx in (1, -1):
        S.add(Chain([kn + V(sx * 0.008, 0.01, -0.01), kn + V(sx * 0.02, 0.03, -0.06), kn + V(sx * 0.024, 0.036,
                                                                                            -0.1)],
                    [0.012, 0.01, 0.007], squash=(0.45, 1.0), ref=(0, 1, 0)), 0.004, mat="cloth")
    return S


def helm_iron(snapH, H):
    """Horned great half-helm in bright steel: dome with a raised crest, riveted brow band, hinged cheek plates,
    huge dark horns in steel collars."""
    S = Sculpt(materials=GEAR_MATS, default_mat="steel")
    s = H.s
    c1, c2 = H(0, -0.104, 0.018), H(0, 0.112, -0.05)
    dome, nrm, keep, ears, (lo, hi_) = head_dome(S, snapH, H, 0.011, c1, c2, "steel", disp=0.0006)
    band = Inter(Offset(dome, 0.005), Slab(c1 + nrm * 0.013, nrm, 0.013), keep, k=0.002)
    for e in ears:
        band = Diff(band, e, k=0.004)
    S.add(Bounded(band, lo, hi_), 0.0015, mat="steel")
    rivet_ring(S, H, dome, c1, nrm, n=22, off=0.013, r=0.0048, mat="iron")
    crest = S.project(np.array([H(0, -0.1 + 0.21 * f, 0.03 + 0.1 * math.sin(math.pi * (0.2 + 0.7 * f)))
                                for f in np.linspace(0, 1, 16)]), offset=0.0)
    S.add(Chain(list(crest), 0.008, squash=(0.55, 1.0), ref=(1, 0, 0)), 0.004, mat="steel")
    for sx in (1, -1):
        c = H(sx * 0.094, -0.05, -0.052)
        S.add(RoundBox(c, H.r(0.0055, 0.03, 0.05), rot(0, sx * 7, sx * -10), r=0.004 * s), 0.008, mat="steel")
        for dz in (0.03, -0.035):
            S.add(Sphere(c + V(sx * 0.006, -0.012, dz) * s, 0.0045), 0.001, mat="iron")
        b0 = S.project(np.array([H(sx * 0.1, 0.0, 0.05)]), offset=-0.004)[0]
        horn(S, b0, [(sx * 0.05, 0.0, 0.01), (sx * 0.13, -0.01, 0.05), (sx * 0.18, -0.02, 0.13),
                     (sx * 0.19, -0.04, 0.22), (sx * 0.17, -0.07, 0.285)], 0.036, s=s, collar="steel")
    return S


def pauldron(snapF, L, side, kind):
    """Shoulder plate on the deltoid (rigid to upperarm): a thin shell at a standoff, cut by a sphere round the cap
    and a plane through the arm (no armpit lump); lames below; studs / spikes ray-cast onto the piece."""
    mats = GEAR_MATS
    S = Sculpt(materials=mats, default_mat="iron")
    sx = 1 if side == "L" else -1
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    a = norm(el - sh)
    up = norm(V(0, 0, 1) - a * float(np.dot(V(0, 0, 1), a)))
    cap = sh + a * 0.05 + up * 0.02
    if kind == "leather":
        mat, t, R = "tleather", 0.018, 0.13
    elif kind == "iron":
        mat, t, R = "iron", 0.02, 0.135
    else:
        mat, t, R = "steel", 0.022, 0.15
    lo, hi = cap - 0.24, cap + 0.24
    plane = HalfSpace(sh - up * 0.035, -up)         # keep above a plane through the arm, below the cap
    inner = HalfSpace(V(float(sh[0]) - sx * 0.07, 0, 0), V(-sx, 0, 0))   # clear of the neck
    body = Inter(shell(snapF, t, t - 0.009), Sphere(cap, R), plane, inner, k=0.004)
    S.add(Bounded(Displace(body, 0.0008, 30.0, 2, seed=3), lo, hi), 0.0, mat=mat)
    n_lames = 2 if kind != "leather" else 3
    for i in range(n_lames):                         # overlapping lames down the upper arm
        c = sh + a * (0.1 + 0.045 * i)
        lame = Inter(shell(snapF, t + 0.004 + 0.002 * i, t - 0.004 + 0.002 * i), Slab(c, a, 0.024),
                     Sphere(cap, R + 0.03), plane, k=0.003)
        S.add(Bounded(lame, lo, hi), 0.0015, mat=mat)
    # rim roll along the lower lame + studs / spikes on the crown
    hitc = sh - a * 0.02 + up * 0.0
    if kind == "steel":
        for j, (da, du) in enumerate(((0.03, 0.9), (0.09, 0.7), (-0.03, 0.75))):
            d = norm(up * du + a * da + V(sx * 0.35, 0, 0))
            p = trace_in(S, sh + a * 0.04, d)
            S.add(RoundCone(p - d * 0.006, p + d * (0.075 - 0.015 * j), 0.017, 0.0022), 0.004, mat="steel")
    else:
        for j in range(7):
            ang = -1.0 + j * (2.0 / 6)
            side_v = norm(np.cross(a, up)) * sx
            d = norm(up * math.cos(ang) * 0.9 + side_v * math.sin(ang) * 0.9 + a * 0.15)
            p = trace_in(S, sh + a * 0.05, d)
            S.add(Sphere(p, 0.0068), 0.001, mat="iron" if kind == "leather" else "bronze")
    if kind == "iron":           # chain hanging off the pauldron edge
        for j in range(3):                       # riveted edge
            d = norm(up * 0.3 + V(sx * 0.9, 0, 0) + V(0, (j - 1) * 0.6, 0))
            S.add(Sphere(trace_in(S, sh + a * 0.12, d), 0.007), 0.001, mat="bronze")
    return S


def links(S, pts, link_len=0.04, wire=0.0072, mat="iron"):
    """Chunky interlocking chain: alternating torus links along a polyline (HI bake source; the LO is a tube)."""
    P, _ = anatomy.resample(np.array(pts), step=0.004)
    seg = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    sp = link_len * 0.55
    n = max(2, int(seg[-1] / sp))
    for i in range(n):
        t = (i + 0.5) / n * seg[-1]
        c = V(*[np.interp(t, seg, P[:, k]) for k in range(3)])
        j = min(int(np.searchsorted(seg, t)), len(P) - 1)
        tn = norm(P[min(j + 1, len(P) - 1)] - P[max(j - 1, 0)])
        M0 = basis(tn)
        M = M0 if i % 2 == 0 else np.stack([M0[:, 0], M0[:, 2], -M0[:, 1]], axis=1)
        S.add(Torus(c, link_len * 0.36, wire, M), 0.0015, mat=mat)
    return link_len * 0.36 + wire


def chains(snapF, L):
    """Two heavy chains crossed over the chest (front + back) through a big iron ring on the sternum. Returns
    (HI sculpt with real links, LO sculpt = smooth tubes on the same paths; the bake carries the links)."""
    S = Sculpt(materials=GEAR_MATS, default_mat="iron")
    Slo = Sculpt(materials=GEAR_MATS, default_mat="iron")
    ring_c = S_proj(snapF, V(0, -0.1, 1.32), V(0, -1, 0)) + V(0, -0.024, 0)
    ring = Torus(ring_c, 0.036, 0.0085, basis(V(0, -1, 0))[:, [1, 2, 0]])
    S.add(ring, 0.0, mat="iron")
    Slo.add(ring, 0.0, mat="iron")
    for sx in (1, -1):
        raw_f = [V(sx * 0.14, -0.03, 1.53), V(sx * 0.1, -0.15, 1.44), V(sx * 0.03, -0.2, 1.345),
                 V(-sx * 0.1, -0.16, 1.18), V(-sx * 0.16, -0.1, 1.07)]
        raw_b = [V(sx * 0.14, 0.03, 1.53), V(sx * 0.07, 0.17, 1.38), V(-sx * 0.07, 0.17, 1.2),
                 V(-sx * 0.16, 0.1, 1.07)]
        for raw in (raw_f, raw_b):
            P = snap_path(snapF, raw, 0.02)
            R = links(S, list(P), 0.04, 0.0072)
            Slo.add(Chain(list(P), R * 0.92), 0.004, mat="iron")
    return S, Slo


def S_proj(snap, c, d):
    """Surface point of a snapshot along direction d from an interior point c (bisection on the sign)."""
    d = norm(V(d))
    a, b = 0.0, 0.5
    for _ in range(40):
        m = (a + b) / 2
        if snap.d(*(c + d * m)[:, None]) [0] < 0:
            a = m
        else:
            b = m
    return c + d * a


def snap_path(snap, raw, lift):
    """Project raw points radially (from the body axis at their height) onto the snapshot surface + lift."""
    out = []
    for p in raw:
        c = V(0, 0.01, p[2])
        d = norm(V(p[0], p[1] - 0.01, 0))
        out.append(S_proj(snap, c, d) + d * lift)
    P, _ = anatomy.resample(np.array(out), step=0.02)
    res = []
    for p in P:
        c = V(0, 0.01, p[2])
        d = norm(V(p[0], p[1] - 0.01, 0))
        res.append(S_proj(snap, c, d) + d * lift)
    return np.array(res)


def jerkin(snapF, L):
    """Studded leather jerkin (rust): thin shell from the belt to the neck, armholes, studs in rows, lacing."""
    S = Sculpt(materials=GEAR_MATS, default_mat="tleather")
    nk = L["neck"]
    NC = neck_cutter(L, r0=0.086)
    cuts = [NC] + [arm_cutter(L, s, t=0.0, pad=0.012)[0] for s in ("L", "R")]
    reg = Diff(Inter(shell(snapF, 0.022, 0.011), HalfSpace(V(0, 0, float(nk[2]) + 0.1), V(0, 0, 1)),
                     HalfSpace(V(0, 0, BELT_Z + 0.03), V(0, 0, -1)), k=0.004), Union(*cuts), k=0.004)
    lo, hi = V(-0.6, -0.4, BELT_Z), V(0.6, 0.4, float(nk[2]) + 0.14)
    S.add(Bounded(Displace(reg, 0.0012, 18.0, 2, seed=17), lo, hi), 0.0, mat="tleather")
    band = Diff(Offset(NC, 0.012), NC)
    S.add(Bounded(Inter(Offset(snapF, 0.027), band, HalfSpace(V(0, 0, float(nk[2]) + 0.1), V(0, 0, 1)), k=0.002),
                  lo, hi), 0.002, mat="leather_dark")
    # studs: rows on the chest and back (ray-cast onto the jerkin surface)
    c0 = V(0, 0.01, 0)
    for z in np.arange(BELT_Z + 0.08, float(nk[2]) - 0.06, 0.055):
        for az in np.linspace(-1.0, 1.0, 7):
            for back in (0, 1):
                a = az + (math.pi if back else 0.0)
                d = V(math.sin(a), -math.cos(a), 0)
                p = trace_in(S, V(c0[0], c0[1], z), d)
                if np.linalg.norm(p - V(0, 0.01, z)) > 0.36 or np.linalg.norm(p - V(0, 0.01, z)) < 0.05:
                    continue
                S.add(Sphere(p, 0.0062), 0.001, mat="iron")
    return S


def cuirass(snapF, L):
    """Steel cuirass (iron tier): front + back plates at a standoff, raised medial ridge, riveted edges; faulds."""
    S = Sculpt(materials=GEAR_MATS, default_mat="steel")
    nk = L["neck"]
    NC = neck_cutter(L, r0=0.09)
    cuts = [NC] + [arm_cutter(L, s, t=0.0, pad=0.02)[0] for s in ("L", "R")]
    top = HalfSpace(V(0, 0, float(nk[2]) + 0.06), V(0, 0, 1))
    reg = Diff(Inter(shell(snapF, 0.03, 0.017), top, HalfSpace(V(0, 0, BELT_Z + 0.06), V(0, 0, -1)), k=0.004),
               Union(*cuts), k=0.004)
    lo, hi = V(-0.6, -0.45, BELT_Z - 0.05), V(0.6, 0.45, float(nk[2]) + 0.14)
    S.add(Bounded(reg, lo, hi), 0.0, mat="steel")
    ridge = [V(0, -0.2, z) for z in np.linspace(BELT_Z + 0.09, float(nk[2]) - 0.08, 8)]
    P = np.array([S_proj(snapF, V(0, 0.0, p[2]), V(0, -1, 0)) + V(0, -0.028, 0) for p in ridge])
    S.add(Chain(list(P), 0.009, squash=(0.6, 1.0), ref=(1, 0, 0)), 0.01, mat="steel")
    band = Diff(Offset(NC, 0.012), NC)
    S.add(Bounded(Inter(shell(snapF, 0.034, 0.02), band, top, k=0.002), lo, hi), 0.002, mat="steel")
    for z in (BELT_Z + 0.075,):
        for az in np.linspace(-2.6, 2.6, 13):
            d = V(math.sin(az), -math.cos(az), 0)
            p = trace_in(S, V(0, 0.01, z), d)
            S.add(Sphere(p, 0.0055), 0.001, mat="iron")
    return S


def kneecop(snapF, L, side):
    S = Sculpt(materials=GEAR_MATS, default_mat="steel")
    kn = L["knee_" + side]
    c = kn + V(0, -0.06, -0.02)
    reg = Inter(shell(snapF, 0.02, 0.011), Sphere(c, 0.075), HalfSpace(V(0, float(kn[1]) - 0.01, 0), V(0, 1, 0)),
                HalfSpace(V(0, 0, float(kn[2]) + 0.045), V(0, 0, 1)), k=0.004)
    S.add(Bounded(reg, c - 0.12, c + 0.12), 0.0, mat="steel")
    p = trace_in(S, kn + V(0, 0, -0.01), V(0, -1, 0), r=0.2)
    S.add(RoundCone(p - V(0, -0.006, 0), p + V(0, -0.04, 0.01), 0.013, 0.002), 0.003, mat="steel")
    return S


GEAR = {  # name -> (builder(snapF, snapH, L, H), bone or None = transfer body weights, tris)
    "helm_straw": (lambda F, Hs, L, H: helm_straw(Hs, H), "head", 700),
    "helm_rust": (lambda F, Hs, L, H: helm_rust(Hs, H), "head", 1100),
    "helm_skull": (lambda F, Hs, L, H: helm_skull(Hs, H), "head", 1400),
    "helm_iron": (lambda F, Hs, L, H: helm_iron(Hs, H), "head", 1300),
    "jerkin": (lambda F, Hs, L, H: jerkin(F, L), None, 1300),
    "cuirass": (lambda F, Hs, L, H: cuirass(F, L), None, 900),
    "chains": (lambda F, Hs, L, H: chains(F, L), None, 1100),
    "pauldron_leather_L": (lambda F, Hs, L, H: pauldron(F, L, "L", "leather"), "upperarm_L", 520),
    "pauldron_iron_R": (lambda F, Hs, L, H: pauldron(F, L, "R", "iron"), "upperarm_R", 620),
    "pauldron_steel_L": (lambda F, Hs, L, H: pauldron(F, L, "L", "steel"), "upperarm_L", 560),
    "pauldron_steel_R": (lambda F, Hs, L, H: pauldron(F, L, "R", "steel"), "upperarm_R", 560),
    "kneecop_L": (lambda F, Hs, L, H: kneecop(F, L, "L"), "shin_L", 180),
    "kneecop_R": (lambda F, Hs, L, H: kneecop(F, L, "R"), "shin_R", 180),
}


def gear_bounds(name, L):
    if name.startswith("helm"):
        return V(-0.36, -0.4, 1.5), V(0.36, 0.3, 2.2)
    if name.startswith("pauldron"):
        sh = L["shoulder_" + name[-1]]
        return sh - 0.25, sh + 0.25
    if name.startswith("kneecop"):
        kn = L["knee_" + name[-1]]
        return kn - 0.14, kn + 0.14
    return V(-0.55, -0.45, BELT_Z - 0.1), V(0.55, 0.45, 1.75)


def build_gear(S_body, L, H, names, h=0.0035):
    t = time.time()
    snapF = charkit.GridSDF(S_body, h=h, lo=V(-0.7, -0.45, 0.2), hi=V(0.7, 0.45, 1.95))
    pipeline.log(f"body grid SDF {time.time()-t:.1f}s")
    out = {}
    for nm in names:
        fn, bone, tris = GEAR[nm]
        t = time.time()
        r = fn(snapF, snapF, L, H)
        out[nm] = r if isinstance(r, tuple) else (r, r)
        pipeline.log(f"gear {nm}: {len(out[nm][0].ops)} ops {time.time()-t:.1f}s")
    return out


# ============================================================================ palette + painters
# Value / hue ladder (albedo luma, sRGB) -- 4+ groups at game distance, tiers separated by the BIG shapes:
#   ashen skin ~46% (cool pale tan, soot mask ~12% across the eyes)  >  tier cloth: straw ~62% / rust ~30% /
#   violet ~18% (saturated) / slate ~24%  >  fur cuffs ~22%  >  dark trousers ~10%, leather wraps/belt ~12-16%.
#   Gear: bone skull ~72% (violet: brightest shape on the darkest tier), steel plate ~62% (iron tier), dark rusty
#   iron ~22% (rust tier helm), tier leather (straw tan ~34%, rust red-brown ~20%).
PAL = dict(
    skin=shaders.srgb(186, 152, 128), skin_warm=shaders.srgb(190, 110, 92), skin_cool=shaders.srgb(120, 116, 118),
    lips=shaders.srgb(128, 82, 76), skin_rough=0.66, tattoo=shaders.srgb(34, 30, 32),
    iris=shaders.srgb(120, 96, 50), sclera=shaders.srgb(214, 204, 188),
    brow=shaders.srgb(26, 22, 20), brow_hi=shaders.srgb(70, 60, 54), brow_hi_amt=0.04, brow_rough=0.85,
    hair=shaders.srgb(26, 22, 20),
    leather=shaders.srgb(70, 46, 30), leather_worn=shaders.srgb(128, 94, 66),
    leather_dark=shaders.srgb(34, 24, 18), leather_dark_worn=shaders.srgb(80, 60, 44),
    pants=shaders.srgb(40, 34, 30), sole=shaders.srgb(26, 20, 16),
    fur=shaders.srgb(74, 64, 54), fur_root=shaders.srgb(30, 24, 20), fur_tip=shaders.srgb(150, 136, 118),
    bronze=shaders.srgb(170, 128, 66), bronze_patina=shaders.srgb(70, 60, 44), bronze_patina_amt=0.5,
    iron=shaders.srgb(70, 70, 74), iron_patina=shaders.srgb(104, 56, 32), iron_patina_amt=0.55,
    steel=shaders.srgb(196, 200, 208),
    bone=shaders.srgb(226, 214, 186), bone_dark=shaders.srgb(96, 80, 60),
    horn=shaders.srgb(62, 50, 40), horn_tip=shaders.srgb(212, 196, 160),
    cloth=shaders.srgb(200, 170, 92), cloth_trim=shaders.srgb(128, 100, 54),
    tleather=shaders.srgb(128, 90, 56), tleather_worn=shaders.srgb(176, 136, 92),
)
TIER_PAL = {
    "straw": dict(cloth=shaders.srgb(204, 176, 96), cloth_trim=shaders.srgb(132, 104, 56),
                  tleather=shaders.srgb(132, 92, 56), tleather_worn=shaders.srgb(180, 140, 96),
                  horn=shaders.srgb(206, 190, 150), horn_tip=shaders.srgb(80, 64, 48)),
    "rust": dict(cloth=shaders.srgb(170, 58, 22), cloth_trim=shaders.srgb(96, 34, 16),
                 tleather=shaders.srgb(92, 44, 24), tleather_worn=shaders.srgb(150, 86, 52),
                 iron_patina_amt=0.8),
    "violet": dict(cloth=shaders.srgb(96, 36, 142), cloth_trim=shaders.srgb(52, 20, 80),
                   tleather=shaders.srgb(44, 26, 50), tleather_worn=shaders.srgb(90, 62, 96),
                   iron=shaders.srgb(58, 56, 64), iron_patina=shaders.srgb(60, 40, 70), iron_patina_amt=0.35,
                   bronze=shaders.srgb(120, 118, 128)),
    "iron": dict(cloth=shaders.srgb(56, 68, 92), cloth_trim=shaders.srgb(30, 36, 50),
                 tleather=shaders.srgb(40, 32, 28), iron=shaders.srgb(84, 86, 94), iron_patina_amt=0.25,
                 bronze=shaders.srgb(150, 152, 160), bronze_patina_amt=0.2,
                 horn=shaders.srgb(40, 32, 28), horn_tip=shaders.srgb(170, 160, 140)),
}


def keyed(fn, key, src):
    return lambda c, pal: fn(c, dict(pal, **{src: pal[key], src + "_worn": pal.get(key + "_worn",
                                                                                   pal.get(src + "_worn"))}))


def p_rag(c, pal, key="cloth"):
    """Rough-spun rag cloth: tier dye, darker dirty hems and folds, faded patches."""
    rgb, rough, metal, emit = shaders.p_cloth(c, dict(pal, cloth=pal[key]))
    n1 = c.noise(5.0, 3, 71)
    n2 = c.noise(26.0, 2, 72)
    fade = shaders.smooth01(n1, 0.2, 0.7) * 0.22
    rgb = shaders.mix(rgb, np.minimum(rgb * 1.25 + 0.03, 1), fade)
    grime = shaders.smooth01(-c.P[:, 2], -1.25, -0.6) * 0.35 + 0.15 * shaders.smooth01(n2, 0.4, 0.9)
    rgb = shaders.mix(rgb, rgb * np.array([0.55, 0.5, 0.45]), np.clip(grime, 0, 0.5))
    return rgb, rough, metal, emit


def p_steel(c, pal):
    n1 = c.noise(40.0, 2, 93)
    n2 = c.noise(8.0, 3, 97)
    rgb = np.tile(pal["steel"], (c.n, 1)) * (1.0 + 0.06 * n1 + 0.05 * n2)[:, None]
    rgb = shaders.mix(rgb, shaders.srgb(240, 242, 246), 0.5 * c.ridge)
    rust = shaders.smooth01(c.cav, 0.1, 0.6) * 0.5
    rgb = shaders.mix(rgb, shaders.srgb(96, 62, 42), rust * 0.6)
    rgb = shaders.mix(rgb, rgb * 0.5, 0.5 * c.cav)
    return shaders.out(c.n, rgb, np.clip(0.3 + 0.08 * n1 + 0.3 * rust, 0.12, 0.8), 0.72 * (1 - rust))


def p_bone(c, pal):
    n1 = c.noise(12.0, 3, 81)
    n2 = c.noise(60.0, 2, 82)
    rgb = np.tile(pal["bone"], (c.n, 1)) * (0.94 + 0.08 * n1 + 0.04 * n2)[:, None]
    rgb = shaders.mix(rgb, pal["bone_dark"], np.clip(shaders.smooth01(c.cav, 0.05, 0.45) * 0.9, 0, 0.9))
    rgb = shaders.mix(rgb, shaders.srgb(170, 150, 110), 0.25 * shaders.smooth01(n1, 0.3, 0.8))
    along = _horn_along(c)
    rgb = shaders.mix(rgb, pal["bone_dark"] * 0.8, shaders.smooth01(along, 0.75, 1.0) * 0.6)
    return shaders.out(c.n, rgb, np.clip(0.55 + 0.1 * n1, 0.3, 0.85), 0.0)


def _horn_along(c):
    P = c.P
    along = np.zeros(c.n)
    for b0, tip in HORNS:
        d0 = np.linalg.norm(P - b0, axis=1)
        dt = np.linalg.norm(P - tip, axis=1)
        a = d0 / np.maximum(d0 + dt, 1e-6)
        near = d0 < np.linalg.norm(tip - b0) * 1.15
        along = np.where(near & (a > along), a, along)
    return along


def p_horn(c, pal):
    along = _horn_along(c)
    n1 = c.noise(60.0, 2, 103)
    rgb = shaders.mix(np.tile(pal["horn"], (c.n, 1)), pal["horn_tip"], shaders.smooth01(along, 0.45, 1.0) * 0.9)
    rgb *= (0.94 + 0.08 * n1)[:, None]
    rgb = shaders.mix(rgb, rgb * 0.55, 0.7 * c.cav)
    return shaders.out(c.n, rgb, np.clip(0.42 + 0.1 * n1, 0.2, 0.8), 0.0)


PAINTERS = {"cloth": p_rag, "cloth_trim": lambda c, pal: p_rag(c, pal, "cloth_trim"),
            "pants": keyed(shaders.p_cloth, "pants", "cloth"),
            "tleather": lambda c, pal: shaders.p_leather(c, pal, "tleather"),
            "steel": p_steel, "bone": p_bone, "horn": p_horn,
            "iron": lambda c, pal: shaders.p_metal(c, pal, "iron")}


def tier_pal(tier):
    p = dict(PAL)
    p.update(TIER_PAL[tier])
    return p


# ============================================================================ previews
MAT_COLORS = {"skin": (0.55, 0.45, 0.4), "eye": (0.9, 0.9, 0.88), "nail": (0.6, 0.5, 0.45), "brow": (0.05, 0.04, 0.04),
              "cloth": (0.6, 0.5, 0.25), "cloth_trim": (0.35, 0.27, 0.12), "pants": (0.08, 0.07, 0.06),
              "leather": (0.2, 0.13, 0.08), "leather_dark": (0.07, 0.05, 0.04), "fur": (0.25, 0.21, 0.17),
              "bronze": (0.6, 0.45, 0.2), "iron": (0.2, 0.2, 0.22), "sole": (0.05, 0.04, 0.03),
              "tleather": (0.35, 0.22, 0.12), "steel": (0.75, 0.76, 0.8), "bone": (0.9, 0.85, 0.72),
              "horn": (0.35, 0.28, 0.22)}
TIER_CLOTH = {"straw": (0.66, 0.55, 0.26), "rust": (0.5, 0.15, 0.05), "violet": (0.25, 0.08, 0.4),
              "iron": (0.15, 0.2, 0.3)}


def preview_main(args):
    meshutil.clear_scene()
    L = rig.landmarks(MARAUDER)
    t0 = time.time()
    out = args.out or DEV
    os.makedirs(out, exist_ok=True)
    preview.setup_workbench("MATERIAL")
    S, info = body_sculpt(L)
    H = info["head"]["H"]
    tiers = args.tiers.split(",") if args.tiers else list(TIERS)
    names = sorted({g for t in tiers for g in TIERS[t]})
    G = build_gear(S, L, H, names)
    hb = args.h or 0.0045
    if args.preview == "heads":
        lo, hi = V(-0.3, -0.32, 1.35), V(0.3, 0.3, 2.2)
    else:
        lo, hi = None, None
    base = [charkit.mesh_sculpt(S, "body", hb, lo, hi, colors=MAT_COLORS)]
    if args.preview != "heads":
        base.append(charkit.mesh_sculpt(loincloth(info["kilt"]), "kilt", 0.003, colors=MAT_COLORS))
        for s in ("L", "R"):
            w = L["wrist_" + s]
            base.append(charkit.mesh_sculpt(hand_sculpt(L, s), "hand_" + s, 0.002, w - 0.16, w + 0.16,
                                            colors=MAT_COLORS))
    gmesh = {}
    for nm, (Sg, _) in G.items():
        lo_g, hi_g = gear_bounds(nm, L)
        gmesh[nm] = charkit.mesh_sculpt(Sg, nm, 0.0022, lo_g, hi_g, colors=MAT_COLORS)
    step = 1.0 if args.preview != "heads" else 0.55
    for i, t in enumerate(tiers):
        dx = V(i * step, 0, 0)
        for b in base:
            o = b if i == 0 else meshutil.duplicate(b, f"{b.name}_{t}")
            o.location = dx
            _tint_cloth(o, t)
        for nm in TIERS[t]:
            o = gmesh[nm] if gmesh[nm].get("used") is None else meshutil.duplicate(gmesh[nm], f"{nm}_{t}")
            gmesh[nm]["used"] = 1
            o.location = dx
    n = len(tiers)
    if args.preview == "heads":
        views = [dict(target=(step * (n - 1) / 2, -0.02, 1.8), ortho=step * n + 0.1, yaw=y, dist=6, pitch=4)
                 for y in (0, 30)]
        preview.render_views(os.path.join(out, "marauder_heads.png"), views, res=(1500, 420))
    else:
        views = [dict(target=(step * (n - 1) / 2, 0, 1.02), ortho=step * n + 0.5, yaw=y, dist=8, pitch=3)
                 for y in (0, 30)]
        preview.render_views(os.path.join(out, "marauder_tiers.png"), views, res=(1400, 760))
        views = [dict(target=(step * (n - 1) / 2, 0, 1.02), ortho=step * n + 0.5, yaw=180, dist=8, pitch=3)]
        preview.render_views(os.path.join(out, "marauder_tiers_back.png"), views, res=(1400, 760))
    print(f"[marauder] preview {args.preview} done in {time.time()-t0:.1f}s")


def _tint_cloth(ob, tier):
    """Clay preview: per-tier cloth colour (own material copies)."""
    for i, m in enumerate(ob.data.materials):
        if m is None:
            continue
        if m.name.startswith("clay_cloth") and not m.name.startswith("clay_cloth_trim"):
            m2 = preview.clay_material(f"clay_cloth_{tier}", TIER_CLOTH[tier])
            ob.data.materials[i] = m2


# ============================================================================ rig helpers
def crotch_mask(P):
    ax = np.clip(1.0 - (np.abs(P[:, 0]) - 0.03) / 0.04, 0, 1)
    az = np.clip(1.0 - np.abs(P[:, 2] - (LEG_GAP_TOP + 0.03)) / 0.1, 0, 1)
    return ax * az * (np.abs(P[:, 1]) < 0.25)


def skin_body(args, arm, L, H, S, body_lo, hands_lo):
    Pb = meshutil.get_verts(body_lo)
    _, vm, _ = S.eval_points(Pb)
    metal_ids = [S.materials.index(m) for m in ("bronze", "iron") if m in S.materials]
    rigid = skin.rigid_components(body_lo, np.isin(vm, metal_ids))
    body_bones = [b.name for b in arm.data.bones if b.use_deform and not b.name.startswith(("kilt_", "hair_"))]
    body_W = skin.skin(body_lo, arm, method=args.skin, S=S, allowed=body_bones,
                       overrides=[(charkit.head_mask(H), "head"), (crotch_mask, "hips")] +
                                 [(charkit.wrist_mask(L, s, beyond=0.03), "hand_" + s) for s in ("L", "R")],
                       rigid=rigid)
    for s in ("L", "R"):
        skin.skin(hands_lo[s], arm, method="sdf", allowed=["forearm_" + s, "hand_" + s],
                  overrides=[(charkit.wrist_mask(L, s), "hand_" + s)], smooth=2)
    return body_W


def transfer_weights(dst, src, body_W, arm, k=8, smooth=True):
    """Conforming torso gear takes the body's own weights (nearest body verts, inverse-distance) so it deforms
    exactly like the skin under it (no poke-through at the spine/shoulders)."""
    from mathutils import kdtree
    names, W = body_W
    Ps = meshutil.get_verts(src, world=True)
    kd = kdtree.KDTree(len(Ps))
    for i, p in enumerate(Ps):
        kd.insert(p, i)
    kd.balance()
    P = meshutil.get_verts(dst, world=True)
    out = np.zeros((len(P), W.shape[1]))
    for i, p in enumerate(P):
        res = kd.find_n(p, k)
        ws = np.array([1.0 / (d + 0.004) ** 2 for (_, _, d) in res])
        idx = [j for (_, j, _) in res]
        out[i] = (W[idx] * ws[:, None]).sum(0) / ws.sum()
    out, _ = skin.top_k(out, 4)
    skin.write_groups(dst, names, out)
    skin.bind(dst, arm)


# ============================================================================ build
def build(args):
    T0 = time.time()
    fast = args.fast
    res = 1024 if fast else 2048
    h_body, h_head, h_hand, h_kilt, h_gear = ((0.004, 0.0016, 0.0013, 0.003, 0.0018) if fast else
                                              (0.0022, 0.001, 0.0008, 0.0016, 0.0011))
    meshutil.clear_scene()
    device = pipeline.setup_cycles(args.device)
    L = rig.landmarks(MARAUDER)
    tiers = args.tiers.split(",") if args.tiers else list(TIERS)
    if args.stage == "skin":
        tiers = ["iron"]
    report = {"asset": ASSET, "device": device, "fast": fast, "res": res, "parts": {}, "tiers": {}}
    HORNS.clear()

    t = time.time()
    S, info = body_sculpt(L)
    H = info["head"]["H"]
    KP = info["kilt"]
    report["kilt"] = KP
    Sk = loincloth(KP)
    Sh = {s: hand_sculpt(L, s) for s in ("L", "R")}
    gnames = [g for g in GEAR if any(g in TIERS[tt] for tt in tiers)]
    G = build_gear(S, L, H, gnames)
    pipeline.log(f"sculpts ready {time.time()-t:.1f}s ({len(S.ops)} body ops)")

    L["kilt_chain_pts"] = charkit.kilt_chain_points(KP, KILT_CHAIN)
    arm = rig.build_armature(L, ASSET, hair_chain=0, kilt_chain=KILT_CHAIN)

    t = time.time()
    his = {}
    if args.stage != "skin":
        body_hi = pipeline.sculpt_mesh(S, "body_hi", h_body, drop_box=HEAD_BOX)
        charkit.drop_islands(body_hi, h_body)
        head_hi = pipeline.sculpt_mesh(S, "head_hi", h_head, HEAD_BOX[0] - 0.012, HEAD_BOX[1] + 0.012,
                                       keep_box=HEAD_BOX)
        his["body"] = [body_hi, head_hi]
        for s in ("L", "R"):
            w = L["wrist_" + s]
            his["hand_" + s] = [pipeline.sculpt_mesh(Sh[s], "hand_hi_" + s, h_hand, w - 0.17, w + 0.17)]
        his["kilt"] = [pipeline.sculpt_mesh(Sk, "kilt_hi", h_kilt)]
        for nm, (Sg, _) in G.items():
            lo_g, hi_g = gear_bounds(nm, L)
            o = pipeline.sculpt_mesh(Sg, nm + "_hi", h_gear, lo_g, hi_g)
            charkit.drop_islands(o, h_gear, min_verts=40)
            his[nm] = [o]
    pipeline.log(f"HI meshes {time.time()-t:.1f}s")

    t = time.time()
    hb0, hb1 = HEAD_BOX

    def in_head(P):
        return np.all((P >= hb0) & (P <= hb1), axis=1)
    h_lo = 0.0036 if not fast else 0.0045
    los = {}
    los["body"] = pipeline.lowpoly(S, "body_lo", h_lo, args.body_tris, regions=[(in_head, args.head_tris)],
                                   clean=lambda o: report.__setitem__("islands_dropped", charkit.drop_islands(o, h_lo)))
    for s in ("L", "R"):
        w = L["wrist_" + s]
        los["hand_" + s] = pipeline.lowpoly(Sh[s], "hand_lo_" + s, 0.0018, args.hand_tris, w - 0.17, w + 0.17,
                                            symmetry=False)
    los["kilt"] = pipeline.lowpoly(Sk, "kilt_lo", 0.003, args.kilt_tris)
    for nm, (_, Sg) in G.items():
        lo_g, hi_g = gear_bounds(nm, L)
        sym = not nm.endswith(("_L", "_R"))
        los[nm] = pipeline.lowpoly(Sg, nm + "_lo", 0.0026, GEAR[nm][2], lo_g, hi_g, symmetry=sym,
                                   clean=lambda o: charkit.drop_islands(o, 0.0026, min_verts=30))
    for o in los.values():
        charkit.drop_islands(o, 0.0036, min_verts=24)
        o.data.validate()
    report["geom_qa"] = {k: charkit.geom_qa(o) for k, o in los.items()}
    for k, o in los.items():
        report["parts"][k] = meshutil.tri_count(o)
    pipeline.log(f"LO meshes {time.time()-t:.1f}s tris={report['parts']}")

    t = time.time()
    body_W = skin_body(args, arm, L, H, S, los["body"], {"L": los["hand_L"], "R": los["hand_R"]})
    charkit.skin_kilt(los["kilt"], arm, KP, KILT_CHAIN)
    for nm in G:
        bone = GEAR[nm][1]
        if bone:
            charkit.rigid_bind(los[nm], arm, bone)
        else:
            transfer_weights(los[nm], los["body"], body_W, arm)
    pipeline.log(f"skinning {time.time()-t:.1f}s")
    common = ["body", "hand_L", "hand_R", "kilt"]
    if args.stage == "skin":
        obs = [los[k] for k in common] + [los[g] for g in TIERS["iron"]]
        for o in obs:
            pipeline.strip_for_export(o)
        body = meshutil.join(obs, ASSET + "_mesh")
        qa = skin.stretch_report(body, arm)
        pipeline.log("stretch QA: " + json.dumps(qa))
        pipeline.export_glb(args.out or os.path.join(ROOT, "progress", "tmp", "marauder_skin_test.glb"), [arm, body],
                            scene_name=ASSET)
        return

    # ---------------------------------------------------------------- UV atlas (shared by every tier)
    t = time.time()
    report["uv_refolded"] = charkit.body_unwrap(los["body"], arm, body_W, H, face_density=FACE_DENSITY)
    for s in ("L", "R"):
        charkit.smart_uv(los["hand_" + s], 66.0, 1.25)
    charkit.smart_uv(los["kilt"], 70.0, 0.9)
    for nm in G:
        charkit.smart_uv(los[nm], 62.0, 1.0 if not nm.startswith("helm") else 1.3)
    order = common + list(G)
    fill = pipeline.pack_atlas_shape([los[k] for k in order], margin_px=6 if not fast else 4, res=res)
    report["uv_fill"] = fill
    pipeline.log(f"UV atlas {time.time()-t:.1f}s")

    # ---------------------------------------------------------------- per-tier paint + bake + export
    extra_p = dict(eyes=info["head"]["eyes"], eye_r=info["head"]["eye_r"], z_knee=L["knee_L"][2],
                   z_chest=L["chest"][2])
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
        for k in parts:
            for o in his[k]:
                shaders.paint_mesh(o, sculpt_of[k].materials, L, pal, extra_p, painters=PAINTERS)
        for o in all_hi + list(los.values()):
            pipeline.set_ray_visibility(o, False)
        tier_hi = [o for k in parts for o in his[k]]
        jobs = [(los[k], his[k]) + ext.get(k, (0.006, 0.016)) for k in parts]
        B = pipeline.Baker(res, jobs, shaders.set_pass, [los[k] for k in parts], tier_hi)
        spp = dict(albedo=4, prm=2, ao=24 if fast else 48, normal=4 if fast else 8)
        maps = B.run(passes=[("albedo", "EMIT", spp["albedo"]), ("prm", "EMIT", spp["prm"]),
                             ("ao", "EMIT", spp["ao"]), ("normal", "NORMAL", spp["normal"])])
        prefix = f"{ASSET}_{tier}"
        tex = charkit.composite_maps(maps, OUT_TEX, prefix)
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
        rep["stretch_qa"] = {k: dict(bad=v["bad"], soft=v["soft"], pairs=v["pairs"]) for k, v in qa.items()}
        pipeline.log(f"[{tier}] stretch QA: " + ", ".join(f"{k}: bad {v['bad']} soft {v['soft']}"
                                                          for k, v in qa.items()))
        out = os.path.join(OUT_MODELS, prefix + ".glb")
        pipeline.export_glb(out, [arm, body], scene_name=prefix)
        rep["glb"] = out
        rep["glb_mb"] = os.path.getsize(out) / 1e6
        rep["seconds"] = time.time() - tt
        if tier == "straw":
            shutil.copyfile(out, os.path.join(OUT_MODELS, ASSET + ".glb"))
        bpy.data.objects.remove(body, do_unlink=True)
        report["tiers"][tier] = rep
        pipeline.log(f"[{tier}] DONE {out} ({rep['glb_mb']:.1f} MB, {rep['tris']} tris) {rep['seconds']:.0f}s")
        pipeline.write_json(os.path.join(HERE, "out", "marauder_report.json"), report)
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "marauder_report.json"), report)
    pipeline.log(f"DONE {ASSET} tiers {tiers} in {report['seconds']:.0f}s")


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
    ap.add_argument("--body-tris", type=int, default=7600)
    ap.add_argument("--head-tris", type=int, default=2800)
    ap.add_argument("--hand-tris", type=int, default=760)
    ap.add_argument("--kilt-tris", type=int, default=1000)
    return ap.parse_args(argv)


if __name__ == "__main__":
    a = parse()
    if a.preview:
        preview_main(a)
    else:
        build(a)
