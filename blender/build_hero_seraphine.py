"""Build Seraphine Vey (hero, 'The Ember Blade-Dancer') with the blender/lib pipeline.

Usage (headless, from the project root):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_hero_seraphine.py -- [options]
Options:
  --preview body|full|face|hair   clay renders to progress/shots/hero-seraphine/dev/ (no export)
  --fast                          lower hi-poly resolution + 1024 bake (pipeline smoke test)
  --stage uv                      LO + skin + UV atlas, logs UV fold/overlap counts, no export
  --stage skin                    LO meshes + weights + stretch QA only (writes progress/tmp/seraphine_skin_test.glb)
  --no-weapon                     skip Dawn / Dusk (blender/build_weapon_dawn_dusk.py)
Default: full pipeline -> public/assets/models/hero_seraphine.glb, textures public/assets/textures/seraphine_*.png,
report blender/out/seraphine_report.json.

Design (docs/DESIGN.md 2): 1.76 m lithe blade-dancer. Overlapping scale-leather cuirass (real scale rows in the bake
source: ScaleField), leather neckline + armhole rims, a LEFT pauldron of three teal lames with bronze rims, a cross
strap, a crimson sash with a knot on the left hip and two long trailing tails (kilt_L spring chain), a slung belt,
split tassets, dark leather leggings, knee-high boots with teal greaves + knee cops, bracers, a gold circlet with a
garnet, ember war paint across the eyes. Hair: swept back into a long thick auburn 3-strand braid (hair_1..5 spring
chain) with bronze cuffs, plus loose locks framing the face.
"""
import os
import sys
import time
import math
import json
import argparse

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import importlib
import numpy as np
import bpy

from lib import sdf, rig, anatomy, meshutil, preview, gear, hair, pipeline, shaders, skin
for _m in (sdf, rig, anatomy, meshutil, preview, gear, hair, pipeline, shaders, skin):
    importlib.reload(_m)

from lib.sdf import (V, norm, rot, basis, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff,
                     Bounded, Offset, RoundCone, RoundBox, Torus, Slab, Shell, Displace, SymX, Prim, Func)

ROOT = os.path.dirname(HERE)
OUT_MODELS = os.path.join(ROOT, "public", "assets", "models")
OUT_TEX = os.path.join(ROOT, "public", "assets", "textures")
DEV = os.path.join(ROOT, "progress", "shots", "hero-seraphine", "dev")
ASSET = "hero_seraphine"

SERA = dict(
    height=1.76, head_h=0.222,
    shoulder_x=0.176, shoulder_z=1.438, clav_in_x=0.02,
    hip_x=0.088, hip_joint_z=0.905, pelvis_z=0.95,
    knee_z=0.49, ankle_z=0.080, foot_len=0.235, stance_x=0.096,
    spine_z=1.06, chest_z=1.225, neck_z=1.452, head_base_z=1.552,
    upperarm=0.292, forearm=0.255, hand=0.182,
    arm_down=40.0, arm_fwd=6.0, elbow_bend=10.0,
)
STYLE = dict(muscle=0.78, defin=0.5, fat=0.0, chest=0.85, lats=0.74, traps=0.58, waist=0.8, delts=0.86, arm=0.72,
             forearm=0.76, neck=0.6,
             brow=0.95, jaw=0.94, scowl=0.9, cheek=1.12, chin=1.0, nose_bump=0.4, squint=1.15, nose_len=0.84,
             nose_w=0.92, lip=1.12, mouth_w=1.02, eye=1.06, skull_w=0.97, skull_h=1.0, ear=0.92, fem=1.0)
MATERIALS = ["skin", "eye", "nail", "brow", "hair", "leather", "leather_dark", "scale", "armor", "bronze", "cloth",
             "sole", "gem"]
HAIR_MATS = ["mane", "bronze", "gem", "leather_dark"]
KINDS = {"scale": "leather", "armor": "bronze", "gem": "eye", "mane": "mane_clean"}  # MICRO recipe per material
# r6: no node-side strand ribbing on the hair at all (the r5 8-strand sine set read as swim-cap ribbing + the
# per-vertex lock-u jumps between fused clumps printed dotted noise); the clump valleys are sculpted instead
WRIST_CUT_T = 0.90
HAND_CUT_T = 0.84
HEAD_BOX = (V(-0.135, -0.145, 1.545), V(0.135, 0.15, 1.775))
HAIR_CHAIN = 5
FACE_DENSITY = 3.0
KILT_CHAIN = 3
KILT_P = dict(top_z=0.985, hem_z=0.72, r_top=0.158, r_hem=0.2, squash=0.8)
TAIL_Z = (0.50, 0.58)          # sash tail ends (left hip), kilt_L chain reaches the lower one
LEG_GAP_TOP = 0.84


# ============================================================================ scale armour field
SC = dict(row_h=0.021, n_around=46, tongue=0.5, cy=0.012, amp=0.0022)


def scale_pattern(X, Y, Z, sc=SC):
    """Overlapping downward-hanging scale rows around the vertical body axis. Returns (h 0..1 height, cell id,
    t 0 at the scale's bottom lip .. 1 under the row above, xs -1..1 across the scale)."""
    a = np.arctan2(X, -(Y - sc["cy"]))
    u = (a / (2 * math.pi) + 0.5) * sc["n_around"]
    rh = sc["row_h"]
    r0 = np.floor(Z / rh)
    h = np.zeros_like(Z)
    t_out = np.ones_like(Z)
    xs_out = np.zeros_like(Z)
    cid = np.zeros_like(Z)
    done = np.zeros(Z.shape, bool)
    for dr in (1, 0, -1):             # the row above overlaps the row below
        r = r0 + dr
        off = 0.5 * np.mod(r, 2)
        f = u - off
        col = np.floor(f)
        xs = (f - col) * 2 - 1
        zb = r * rh - sc["tongue"] * rh * np.sqrt(np.clip(1 - xs * xs, 0, 1))
        cov = (~done) & (Z >= zb)
        t = np.clip((Z - zb) / (rh * (1.0 + sc["tongue"])), 0, 1)
        hh = (1 - t) ** 0.7 * (0.72 + 0.28 * (1 - xs * xs))
        h = np.where(cov, hh, h)
        t_out = np.where(cov, t, t_out)
        xs_out = np.where(cov, xs, xs_out)
        cid = np.where(cov, r * 1000 + col, cid)
        done |= cov
    return h, cid, t_out, xs_out


class ScaleField(Prim):
    """Child field with the scale rows displaced outward (real overlapping lips for the normal/AO bake)."""

    def __init__(self, p, amp=SC["amp"]):
        self.p, self.amp = p, float(amp)
        self.lo, self.hi = p.lo - amp, p.hi + amp

    def d(self, X, Y, Z):
        base = self.p.d(X, Y, Z)
        X, Y, Z, base = np.broadcast_arrays(X, Y, Z, base)
        near = np.abs(base) < 0.02
        out = base.copy()
        if near.any():
            h, _, _, _ = scale_pattern(X[near], Y[near], Z[near])
            out[near] = base[near] - self.amp * h
        return out


# ============================================================================ sculpts
def forearm_frame(L, side):
    el, wr = L["elbow_" + side], L["wrist_" + side]
    b = norm(wr - el)
    return el, wr, b, float(np.linalg.norm(wr - el))


def arm_capsule(L, side, r=0.062, ext=0.02):
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    d = norm(el - sh)
    return Capsule(sh - d * ext, el, r)


def body_sculpt(L, gear_on=True, parts=("torso", "arms", "legs", "head")):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    T = anatomy.Frame(L)
    info = {"arms": {}, "legs": {}}
    if "torso" in parts:
        anatomy.torso(S, L, STYLE)
        # female masses: wider pelvis / hips, a modest bust (the cuirass moulds over it)
        anatomy.E(S, T, (0.128, 0.012, 0.99), (0.085, 0.092, 0.11), k=0.05, sym=True)
        anatomy.E(S, T, (0.068, -0.078, 1.43), (0.074, 0.062, 0.07), M=rot(0, 0, 10), k=0.045, sym=True)
    if "arms" in parts:
        for s in ("L", "R"):
            info["arms"][s] = anatomy.arm(S, L, s, STYLE)
    if "legs" in parts:
        for s in ("L", "R"):
            info["legs"][s] = anatomy.leg(S, L, s, STYLE)
            anatomy.foot(S, L, s)
    if "head" in parts:
        info["head"] = sera_head(S, L)
        global CROWN_Z
        CROWN_Z = float(L["head"][2])
    if "torso" in parts and "arms" in parts:
        anatomy.torso_details(S, L, STYLE)
    for s, ai in info["arms"].items():
        anatomy.arm_details(S, L, s, STYLE, ai)
    if "head" in parts:
        H = info["head"]["H"]
        brows_paint(S, H)
        face_paint(S, L, H, info["head"])
    if not gear_on:
        return S, info
    snap = S.snapshot()
    if "arms" in parts:
        for s in ("L", "R"):
            el, wr, b, Lf = forearm_frame(L, s)
            c = el + b * Lf * WRIST_CUT_T
            S.sub(Bounded(Inter(HalfSpace(c, -b), Sphere(wr, 0.17)), wr - 0.17, wr + 0.17))
            gear.bracer(S, snap, L, s, info["arms"][s], t0=0.38, thick=0.0065)
    if "legs" in parts:
        leggings(S, snap, L)
        for s in ("L", "R"):
            gear.boot(S, snap, L, s, info["legs"][s], top=0.445, thick=0.008)
    if "torso" in parts:
        cuirass(S, snap, L)
    snap2 = S.snapshot()
    if "legs" in parts:
        for s in ("L", "R"):
            greave(S, snap2, L, s)
    if "torso" in parts:
        pauldron(S, snap2, L, "L")
        armband(S, snap2, L, "R")
        sash_and_belt(S, snap2, L)
    if "head" in parts:
        H = info["head"]["H"]
        scalp_cap_for(S, snap, H)
    if "legs" in parts:
        anatomy.separate_legs(S, L, top_z=LEG_GAP_TOP, gap=0.014)
    return S, info


# ============================================================================ head (stylised heroic female)
def sera_head(S, L):
    """Seraphine's own head (the lib head, even at fem=1, keeps a male brow bar / jaw / long nose). Stylised
    heroic-female construction in the lib HeadFrame (faces -Y): egg cranium, soft forehead, high cheekbones,
    tapered V jaw to a small defined chin, large almond eyes set into shallow sockets (eyeball + skin lid shell
    with an almond aperture, lids mat='skin'), short straight nose with a slight lift, full bowed lips.
    Returns the same dict as anatomy.head."""
    H = anatomy.HeadFrame(L)
    s = H.s
    # ---- the lib torso's neck + sternocleidomastoids are sized for Brann and flare out past a small jaw:
    # carve them out of the head zone and rebuild a slim, long neck
    T = anatomy.Frame(L)
    # r5: the carve ellipsoid is larger than the whole head so its (smooth-sub) boundary never meets the face
    # masses -- the old 0.11/0.13 one printed a faint ridge outline brow -> nose side -> mouth corner -> chin
    S.sub(Bounded(Inter(Ellipsoid(H(0, 0.0, -0.02), H.r(0.15, 0.17, 0.165)), HalfSpace(H(0, 0, -0.19), V(0, 0.25, -1)),
                        k=0.01), H(0, 0, -0.02) - 0.2, H(0, 0, -0.02) + 0.2), 0.012)
    S.sub(Sphere(L["head"] + V(0, -0.044, -0.035), 0.0135), 0.012)          # lib larynx read as a throat knob
    # r6 (board r5, all three seats: "the neck is two tube-like cords forming a V with deep cavities between them,
    # like a separate melted piece" + "a dark diagonal plane / hard outline on the lower jaw"): a fuller neck core
    # (the 36 mm top radius left the cords standing proud of it) with a wider blend, thinner sternocleidomastoids
    # that start lower, behind the jaw angle, and sit INSIDE the core, and a submandibular fill so the jaw
    # underside -> throat is one soft plane instead of a shelf
    # r7 (board r6 Opus/Muse: "puffy jowly mass, double chin, neck as wide as the jaw"): the r6 core (54/44 mm, k 34)
    # and the 46 x 44 x 24 mm submandibular fill (k 40 reaching the cheek pads) are the regression. Back to the r5
    # column (52/38 mm, k 30, cords embedded: their origin follows the slimmer core radius) and a THIN under-chin
    # pad only (so the jaw underside still meets the throat without a shelf, but no second chin).
    S.add(RoundCone(L["neck"] + V(0, 0.014, -0.03), H(0, 0.03, -0.08), 0.052, 0.038, squash=(0.92, 1.04)), 0.03)
    S.add(Ellipsoid(H(0, -0.012, -0.126), H.r(0.026, 0.028, 0.009)), 0.024)
    for sx in (1, -1):
        # r7: the r6 cord tops sat at jaw-angle height (z -0.098) with a k 30 blend = the jowl bulge each side of the
        # chin (standalone previews r7a: slimming the core/fill alone changed nothing above the jaw). Start them lower,
        # buried in the core, with a tighter blend so they surface only on the lower neck.
        S.add(Capsule(H(sx * 0.030, 0.030, -0.114), T(sx * 0.020, -0.066, 1.592), 0.0055), 0.022)
    # ---- cranium + forehead + face mass (r5, critic r4 "hard jaw facets": fewer, larger masses with wide
    # blends so cheek -> jaw -> chin is one continuous convex surface; a defined zygomatic arch; a single
    # soft cheek pad instead of two small lumps; one smooth tapered V jaw chain)
    S.add(Ellipsoid(H(0, 0.02, 0.004), H.r(0.073, 0.097, 0.091)), 0.0)
    # r5 ROOT CAUSE of the faint ridge outline (brow centre -> nose sides -> mouth corners -> chin) on every build:
    # a k=0 op's evaluation box is prim +-0.012, and the cranium's front box face (y = -0.070) cuts right through
    # the face depth band; later k=0.045 blends see a jump in the accumulated distance across that plane, which
    # prints as a constant-depth contour on the skin. Grow this op's box past every later blend radius.
    S.ops[-1].lo = S.ops[-1].lo - 0.06
    S.ops[-1].hi = S.ops[-1].hi + 0.06
    S.add(Ellipsoid(H(0, 0.058, -0.03), H.r(0.062, 0.056, 0.062)), 0.03)                      # occiput
    S.add(Ellipsoid(H(0, -0.044, 0.028), H.r(0.064, 0.043, 0.056)), 0.045)                    # forehead (r6: 3 mm back)
    S.add(Ellipsoid(H(0, -0.042, -0.042), H.r(0.057, 0.051, 0.054)), 0.045)                   # mid face
    S.add(Ellipsoid(H(0, -0.030, -0.082), H.r(0.038, 0.046, 0.034)), 0.04)                    # lower face
    for sx in (1, -1):
        S.add(Chain([H(sx * 0.061, 0.012, -0.048), H(sx * 0.055, -0.012, -0.080), H(sx * 0.041, -0.040, -0.102),
                     H(sx * 0.025, -0.063, -0.111), H(sx * 0.011, -0.078, -0.115)],
                    [0.0100 * s, 0.0092 * s, 0.0086 * s, 0.0082 * s, 0.0080 * s]), 0.036)
        # cheekbone: zygomatic arch from under the outer eye sweeping back toward the ear
        S.add(Ellipsoid(H(sx * 0.050, -0.053, -0.038), H.r(0.022, 0.017, 0.012), rot(0, 0, sx * 18)), 0.022)
        S.add(RoundCone(H(sx * 0.058, -0.046, -0.036), H(sx * 0.070, -0.008, -0.040), 0.0075 * s, 0.006 * s), 0.02)
        # one soft youthful cheek pad under the arch (no hollow: hollows aged the face in r1)
        S.add(Ellipsoid(H(sx * 0.036, -0.066, -0.062), H.r(0.022, 0.018, 0.022)), 0.032)
    S.add(Ellipsoid(H(0, -0.083, -0.110), H.r(0.021, 0.015, 0.013)), 0.02)                    # chin (r6: +4 mm fwd)
    # ---- soft brow (no bar): a gentle ridge + glabella
    S.add(Ellipsoid(H(0, -0.066, 0.004), H.r(0.058, 0.022, 0.014)), 0.022)
    # ---- eyes
    # r5 (critic r4 "small squinting eyes"): bigger eyeballs, a taller aperture (upper lid 7 mm above centre,
    # lower rim 8 mm below -> ~15 x 35 mm opening instead of 12 x 32) and a larger cornea/iris bulge
    eye_r = 0.0155 * s
    eyes = []
    for sx in (1, -1):
        ec = H(sx * 0.0335, -0.0638, -0.0225)
        # r5: socket carve reaches forward past the mid-face mass front (-0.093): without that a 0.2-0.4 mm skin
        # membrane of the k 0.045 blends survived ~10 mm in front of the eyeball (ray probe c1_face_diag)
        S.sub(Ellipsoid(H(sx * 0.034, -0.086, -0.0215), H.r(0.021, 0.011, 0.013), rot(0, sx * -6.0, 0)), 0.012 * s)
        S.add(Sphere(ec, eye_r), 0.0, mat="eye")
        S.add(Sphere(ec + V(0, -0.0072, 0) * s, 0.0080 * s), 0.0012, mat="eye")
        eyes.append(ec)
    for sx, ec in zip((1, -1), eyes):
        lid_t = 0.0016 * s
        open_up = 0.0070 * s
        open_dn = 0.0080 * s
        nU = rot(-14, sx * -6, 0) @ V(0, 0, -1)
        ap = Ellipsoid(ec + V(0, -eye_r, 0.0006) * s, H.r(0.0175, 0.019, 0.0112), rot(0, sx * -7.0, 0))
        aperture = Inter(ap, HalfSpace(ec + V(0, 0, open_up), -nU))
        S.add(Diff(Sphere(ec, eye_r + lid_t), aperture), 0.0012, mat="skin")
        # upper lid crease fold (tucked under the brow) + lower lid rim
        S.add(Inter(Sphere(ec + V(0, -0.0004, 0.0024) * s, eye_r + 0.003 * s),
                    HalfSpace(ec + V(0, 0, open_up + 0.0046 * s), nU)), 0.0028, mat="skin")
        nD = rot(14, sx * 2.0, 0) @ V(0, 0, 1)
        S.add(Inter(Sphere(ec, eye_r + lid_t + 0.0003 * s), HalfSpace(ec + V(0, 0, -open_dn), nD)), 0.0016,
              mat="skin")
        S.add(Sphere(ec + V(-sx * 0.0144, -0.003, -0.0012) * s, 0.002 * s), 0.002, mat="skin")
        # lash line (dark paint along the upper lid edge, flicked up at the outer corner)
        raw = np.array([ec + V(sx * x, -0.02, z) * s for x, z in ((-0.013, 0.0042), (-0.006, 0.0074), (0.0, 0.0084),
                                                                  (0.0075, 0.0074), (0.0145, 0.0058), (0.0185, 0.0074))])
        P = anatomy.surface_hit(S, raw, V(0, 1, 0))
        S.paint(Chain(list(P), [0.0011 * s, 0.0014 * s, 0.0015 * s, 0.0015 * s, 0.0013 * s, 0.0007 * s]), "lash",
                soft=0.0012)
    # ---- nose: short, straight, slight lift, narrow bridge with a clear nasion
    # (r2: the nasion dent cut through the brow surface -> a round pit/'third eye' between the brows; removed)
    # r6 (board r5 Argon: "profile reads flat, little nose/chin projection"): tip +4 mm, bridge +2 mm forward
    tip = H(0, -0.108, -0.059)
    S.add(RoundCone(H(0, -0.092, -0.03), tip + V(0, 0.004, 0.006) * s, 0.0044 * s, 0.0064 * s), 0.006)
    S.add(Sphere(tip, 0.0072 * s), 0.006)
    for sx in (1, -1):
        S.add(Ellipsoid(H(sx * 0.008, -0.089, -0.044), H.r(0.004, 0.008, 0.012)), 0.009)
        ala = H(sx * 0.0122, -0.0950, -0.0645)
        S.add(Sphere(ala, 0.0054 * s), 0.006)
        S.sub(Ellipsoid(H(sx * 0.0066, -0.0990, -0.0705), H.r(0.0033, 0.0048, 0.0019), rot(-12, 0, sx * 18)), 0.0014)
    # ---- mouth: muzzle, bowed upper lip, full lower lip, soft corners
    # r5 (critic r4 "puffy lips"): thinner, shaped lips -- a crisp bowed upper lip, a modest lower lip
    zm = -0.0855
    S.add(Ellipsoid(H(0, -0.078, zm - 0.004), H.r(0.027, 0.013, 0.019)), 0.022)
    for sx in (1, -1):
        S.add(Ellipsoid(H(sx * 0.0100, -0.0942, zm - 0.0004), H.r(0.0128, 0.0036, 0.0031), rot(0, sx * 12, sx * -8)),
              0.003)
        S.add(Ellipsoid(H(sx * 0.0085, -0.0930, zm - 0.0082), H.r(0.0108, 0.0044, 0.0040), rot(0, sx * -8, sx * 12)),
              0.004)
        S.sub(Sphere(H(sx * 0.0245, -0.0885, zm - 0.0046), 0.0013 * s), 0.0035)
    S.sub(Ellipsoid(H(0, -0.0985, zm + 0.0072), H.r(0.0034, 0.0019, 0.0052)), 0.004)       # philtrum
    S.add(Sphere(H(0, -0.0978, zm - 0.0006), 0.0020 * s), 0.004)                          # tubercle
    uw = 0.0225
    S.sub(Chain([H(-uw + 0.0015, -0.0905, zm - 0.0048), H(-0.011, -0.0982, zm - 0.004), H(0, -0.101, zm - 0.0037),
                 H(0.011, -0.0982, zm - 0.004), H(uw - 0.0015, -0.0905, zm - 0.0048)], 0.0009 * s), 0.001 * s)
    # r5b: shallower mentolabial groove (the 2 mm / k 8 mm dip baked as a dark line under the lower lip = frown)
    S.sub(Chain([H(-0.009, -0.094, zm - 0.0175), H(0, -0.0955, zm - 0.017), H(0.009, -0.094, zm - 0.0175)],
                0.0011 * s), 0.0045 * s)
    # ---- ears (lib construction, a touch smaller)
    es = 0.9
    for sx in (1, -1):
        ear_c = H(sx * 0.076, 0.013, -0.033)
        Mear = rot(-14, 0, sx * -14)
        S.add(Ellipsoid(ear_c, H.r(0.010, 0.019 * es, 0.028 * es), Mear), 0.004)
        S.add(Torus(ear_c + V(sx * 0.003, 0, 0.002) * s, 0.0152 * s * es, 0.0034 * s,
                    basis(V(sx * 1, 0, 0), V(0, 0, 1))[:, [1, 2, 0]]), 0.002)
        S.sub(Ellipsoid(ear_c + V(sx * 0.0085, -0.002, -0.004) * s, H.r(0.005, 0.010, 0.013), Mear), 0.003)
        S.add(Sphere(ear_c + V(sx * 0.0015, -0.0105, -0.012) * s, 0.0044 * s), 0.003)
        S.add(Sphere(ear_c + V(sx * 0.001, -0.002, -0.026) * s, 0.006 * s), 0.004)
    return dict(H=H, eyes=eyes, eye_r=eye_r, eye_fwd=(0.0, -1.0, 0.0), nose_dz=0.0, mouth_dz=0.014, lip=0.9,
                mouth_w=1.0)



def brows_paint(S, H):
    """Painted, arched auburn brows (sculpted brow bars read as dotted slugs at this scale)."""
    for sx in (1, -1):
        raw = np.array([H(sx * x, -0.2, z) for x, z in ((0.009, -0.001), (0.02, 0.005), (0.034, 0.0095),
                                                         (0.047, 0.009), (0.058, 0.004))])
        P = anatomy.surface_hit(S, raw, V(0, 1, 0))
        P, _ = anatomy.resample(P, step=0.002)
        n = len(P)
        rr = np.interp(np.linspace(0, 1, n), [0, 0.25, 0.7, 1], [0.0034, 0.0036, 0.0026, 0.0011]) * H.s
        S.paint(Chain(list(P), list(rr)), "browpaint", soft=0.0014)
        # r2 (critic: brows read as flat paint): a low soft brow ridge under the paint, 0.7 mm proud, so the
        # brow catches the key light (0.45 mm proud; full bars read as slugs -- keep it low)
        Nn = S.grad(P)
        rs = rr * 0.9
        S.add(Chain(list(P - Nn * (rs - 0.00045)[:, None]), list(rs)), 0.003)


def face_paint(S, L, H, hi):
    """Lips, blush and the ember war paint: a band across the eyes sweeping up to the temples + three claw marks
    down the left cheek ('tattoo' channel of p_skin)."""
    dzm, lp, mw = hi.get("mouth_dz", 0.0), hi.get("lip", 1.0), hi.get("mouth_w", 1.0)
    S.paint(Union(Ellipsoid(H(0, -0.099, -0.0995 + dzm), H.r(0.022 * mw, 0.009, 0.0042 * lp)),
                  Ellipsoid(H(0, -0.097, -0.1078 + dzm), H.r(0.019 * mw, 0.009, 0.0052 * lp)), k=0.003), "lips",
            soft=0.0028)
    S.paint(Union(Sphere(H(0.046, -0.075, -0.045), 0.02 * H.s), Sphere(H(-0.046, -0.075, -0.045), 0.02 * H.s),
                  Sphere(H(0, -0.11, -0.03), 0.01 * H.s), Sphere(H(0.082, 0.012, -0.032), 0.03 * H.s),
                  Sphere(H(-0.082, 0.012, -0.032), 0.03 * H.s)), "blush", soft=0.02, value=0.7)
    eyes = hi["eyes"]
    ez = float(np.mean([e[2] for e in eyes]))
    ey = float(np.mean([e[1] for e in eyes]))
    ex = float(abs(eyes[0][0]))
    s = H.s

    # r4 (critic r3: the r3 mask was a Z-slab centred on the eyeball height -> it painted the lid corners and the
    # bridge flanks = a diagonal red streak across both eyes). Now the paint lives strictly INSIDE each orbital
    # socket: above the lash line (+1.1 mm clearance) and >= 9 mm below the brow, never inward of 4 mm from the
    # inner canthus (nothing on the bridge), plus one crisp graphic wing flicking from the outer corner to the temple.
    lash_u = np.array([-0.012, -0.006, 0.0, 0.007, 0.0135, 0.017])
    lash_w = np.array([0.002, 0.0052, 0.0062, 0.0052, 0.0036, 0.0052])

    def socket_fn(ecx, thick):
        sx = 1.0 if ecx > 0 else -1.0

        def sock(X, Y, Z):
            u = sx * (X - ecx) / s                              # head-local, + = toward the temple
            w = (Z - ez) / s
            lo = np.interp(u, lash_u, lash_w) + 0.0011          # clear of the lid edge / lash line
            hi_ = lo + thick * (1.0 - 0.35 * np.clip((u - 0.004) / 0.011, 0, 1))
            hi_ = np.minimum(hi_, 0.0135 + 0.003 * np.clip(u / 0.015, 0, 1))   # stays well below the brow
            d = np.maximum(np.maximum(lo - w, w - hi_), np.maximum(-0.0092 - u, u - 0.0152)) * s
            dy = Y - (ey + 0.03 * s)                            # front of the face only
            return np.maximum(d, dy)
        return sock
    c = H(0, 0, 0)
    for e in eyes:
        # graded: dense ember along the lid, fading up into the crease
        S.paint(Func(socket_fn(float(e[0]), 0.0034), c - 0.15, c + 0.15), "tattoo", soft=0.0010, value=0.85)
        S.paint(Func(socket_fn(float(e[0]), 0.0068), c - 0.15, c + 0.15), "tattoo", soft=0.0018, value=0.38)
        # crisp outer wing: from the outer lash corner up and out toward the temple (outside the eye, not across it)
        sx = 1.0 if e[0] > 0 else -1.0
        raw = np.array([e + V(sx * uu, -0.02, ww) * s for uu, ww in ((0.0150, 0.0060), (0.0195, 0.0086),
                                                                   (0.0240, 0.0114), (0.0280, 0.0138))])
        P = anatomy.surface_hit(S, raw, V(0, 1, 0))
        S.paint(Chain(list(P), [0.0019 * s, 0.0016 * s, 0.0011 * s, 0.0005 * s]), "tattoo", soft=0.0009, value=0.9)
    # claw marks under the LEFT eye (character left = +X)
    d = V(0, 1, 0)
    for i in range(3):
        x0 = eyes[0][0] if eyes[0][0] > 0 else eyes[1][0]
        raw = [V(x0 - 0.006 * s + i * 0.0065 * s, -0.3, ez - 0.02 * s - i * 0.002 * s),
               V(x0 + 0.002 * s + i * 0.0075 * s, -0.3, ez - 0.043 * s - i * 0.003 * s)]
        P = anatomy.surface_hit(S, np.array(raw), d)
        P, _ = anatomy.resample(P, step=0.002)
        P = anatomy.surface_hit(S, P - d * 0.03, d)
        rr = np.linspace(0.0021, 0.0009, len(P)) * s
        S.paint(Chain(list(P), list(rr)), "tattoo", soft=0.0012)
        # r2: the claw marks are healed scars -- a shallow incised groove (0.3 mm) so they shade, not just tint
        Nn = S.grad(P)
        rg = rr * 0.6
        S.sub(Chain(list(P + Nn * (rg - 0.0003)[:, None]), list(rg)), 0.0012)


def leggings(S, snap, L):
    reg = Inter(Offset(snap, 0.0026), HalfSpace(V(0, 0, 1.005), V(0, 0, 1)), HalfSpace(V(0, 0, 0.30), V(0, 0, -1)),
                k=0.004)
    S.add(Bounded(reg, V(-0.3, -0.25, 0.28), V(0.3, 0.25, 1.03)), 0.0, mat="leather_dark")
    # stitched seams down the outer thighs
    for s, sx in (("L", 1), ("R", -1)):
        hp, kn = L["hip_" + s], L["knee_" + s]
        raw = [hp + V(sx * 0.2, 0, 0.02), (hp + kn) / 2 + V(sx * 0.2, 0, 0), kn + V(sx * 0.2, 0, 0.02)]
        P = gear.project_path(S, raw, step=0.006, offset=0.0)
        S.add(Chain(list(P), 0.0022), 0.0012, mat="leather")


def neck_cutter(L):
    """Region removed at the neckline: inside an upward-widening funnel round the neck AND above the tilted neck plane.
    r2 lesson (critic r1: torn shards at the collar): a single near-horizontal plane grazes the trapezius slope and a
    capsule coaxial with the arm grazes the deltoid -> feathered slivers that the LO decimation tore into islands.
    Here every cut surface meets the body at a steep angle: the funnel wall is near-vertical where it crosses the
    near-horizontal traps, the plane is near-horizontal where it crosses the near-vertical chest / upper back."""
    nk = L["neck"]
    cx, cy = 0.0, float(nk[1]) + 0.008
    z0 = float(nk[2]) - 0.045
    r0, s = 0.074, 0.35
    k = 1.0 / math.sqrt(1.0 + s * s)

    def fn(X, Y, Z):
        r = np.sqrt((X - cx) ** 2 + (Y - cy) ** 2)
        return (r - r0 - (Z - z0) * s) * k
    funnel = Func(fn, V(-0.3, cy - 0.3, z0 - 0.2), V(0.3, cy + 0.3, z0 + 0.3))
    neck_c = nk + V(0, 0.01, -0.045)
    neck_n = norm(V(0, 0.22, 1))
    return Inter(funnel, HalfSpace(neck_c, -neck_n))


def arm_cutter(L, side, r=0.074):
    """Armhole: a big ball centred well lateral of / below the shoulder joint + a capsule down the arm. A ball
    concentric with the deltoid dome grazes it (r1 coaxial capsule, r2 first try -> torn sleeve bits); centred
    lateral-low its surface crosses the shoulder top at ~75 deg and the chest / armpit wall at ~50 deg, and it
    swallows the whole deltoid. The capsule (26 mm clear of the thin lower upper-arm) takes the rest of the arm."""
    sx = 1 if side == "L" else -1
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    c = sh + V(sx * 0.08, 0.0, -0.06)
    return Union(Sphere(c, 0.165), Capsule(c, el, r))


def cuirass_cutter(L):
    return Union(neck_cutter(L), arm_cutter(L, "L"), arm_cutter(L, "R"))


def cuirass(S, snap, L):
    """Scale cuirass: Offset shell of the torso (sleeveless, high neckline), scale rows displaced outward.
    Sealed edges (r2): the shell is a solid round the body cut by steep-angle cutters, and every rolled rim is a
    one-sided band INSIDE the kept region (Diff(Offset(C, w), C)) sitting on the shell -- never a free-floating
    ring over bare skin (r1 rims were Shell(cut) bands whose outer half hovered 10 mm off the skin)."""
    t = 0.0075
    z_lo = 1.0
    C = cuirass_cutter(L)
    lo, hi = V(-0.3, -0.25, z_lo - 0.02), V(0.3, 0.25, L["neck"][2] + 0.05)
    below = HalfSpace(V(0, 0, z_lo), V(0, 0, -1))
    reg = Diff(Inter(Offset(snap, t), below, k=0.004), C, k=0.004)
    S.add(Bounded(ScaleField(reg), lo, hi), 0.0, mat="scale")
    # rolled leather neckline + armhole rims: one band on the kept side of the cut, flush with the cut face
    band = Diff(Offset(C, 0.0062), C)
    rim = Inter(Offset(snap, t + 0.0035), band, below, k=0.0015)
    S.add(Bounded(rim, lo, hi), 0.0015, mat="leather_dark")
    # bottom hem roll (hidden under the sash top edge, catches the transition)
    rim = Inter(Offset(snap, t + 0.003), Slab(V(0, 0, z_lo + 0.006), V(0, 0, 1), 0.006), k=0.002)
    S.add(Bounded(rim, lo, hi), 0.0015, mat="leather_dark")
    # buckled shoulder straps over the scale yoke (the left one carries the pauldron): leather band front-to-back
    # over the top of each shoulder, kept inside the yoke so it always sits on the shell, bronze buckle plate in front
    for side, sx in (("L", 1), ("R", -1)):
        sh = L["shoulder_" + side]
        xc = sx * 0.104
        n = norm(V(1, 0, sx * 0.25))
        c = V(xc, float(sh[1]), float(sh[2]))
        yoke = Diff(Bounded(Slab(c, n, 0.0125), c - 0.2, c + 0.2), Offset(C, 0.002))
        strap = Inter(Offset(snap, t + 0.0042), yoke, HalfSpace(V(0, 0, 1.33), V(0, 0, -1)), k=0.004)   # r6: softer edges
        S.add(Bounded(strap, c - 0.2, c + 0.2), 0.0015, mat="leather_dark")
        bc = V(xc, float(sh[1]) - 0.09, 1.395)
        plate = Inter(Offset(snap, t + 0.0062), Slab(c, n, 0.0105), Slab(bc, V(0, 0, 1), 0.0085),
                      HalfSpace(V(0, float(sh[1]), 0), V(0, 1, 0)), k=0.0012)
        S.add(Bounded(plate, bc - 0.06, bc + 0.06), 0.001, mat="bronze")


def _perp_up(a):
    u = V(0, 0, 1) - a * float(np.dot(a, V(0, 0, 1)))
    return norm(u)


def pauldron(S, snap, L, side):
    """Three overlapping teal lames over the shoulder cap, bronze rims + rivets (upper lame overlaps lower)."""
    sx = 1 if side == "L" else -1
    sh = L["shoulder_" + side]
    a = L["arm_up_" + side]
    u = _perp_up(a)
    lo, hi = sh - 0.2, sh + 0.2
    lames = [(-0.09, 0.045, 0.0165), (0.035, 0.08, 0.0125), (0.07, 0.112, 0.009)]
    for i, (s0, s1, off) in reversed(list(enumerate(lames))):
        keep_up = HalfSpace(sh - u * (0.012 + 0.008 * i), -u)
        # r6: rounder lame edges (k 0.004 -> 0.007) -- the showcase silhouette edge printed the hard top edges as
        # bright white rim lines (board r5)
        reg = Inter(Offset(snap, off), Sphere(sh + V(sx * 0.01, 0, 0.012), 0.125), HalfSpace(sh + a * s1, a),
                    HalfSpace(sh + a * s0, -a), keep_up, k=0.007)
        if i == 0:
            reg = Inter(reg, HalfSpace(sh - V(sx, 0, 0) * 0.085, V(-sx, 0, 0)), k=0.01)   # stop before the neck
        S.add(Bounded(reg, lo, hi), 0.0, mat="armor")
        rim = Inter(Offset(snap, off + 0.0022), Slab(sh + a * (s1 - 0.004), a, 0.0042), keep_up,
                    Sphere(sh + V(sx * 0.01, 0, 0.012), 0.125), k=0.002)
        S.add(Bounded(rim, lo, hi), 0.001, mat="bronze")
    ridge = gear.project_path(S, [sh - a * 0.06 + u * 0.12, sh + a * 0.02 + u * 0.12], step=0.005)
    S.add(Chain(list(ridge), 0.0034), 0.002, mat="bronze")


def armband(S, snap, L, side):
    sh, el = L["shoulder_" + side], L["elbow_" + side]
    a = norm(el - sh)
    c = sh + (el - sh) * 0.58
    S.add(Bounded(Inter(Offset(snap, 0.0045), Slab(c, a, 0.016), Sphere(c, 0.09), k=0.002), c - 0.1, c + 0.1), 0.0,
          mat="leather_dark")
    S.add(Bounded(Inter(Offset(snap, 0.0065), Slab(c, a, 0.0035), Sphere(c, 0.09), k=0.001), c - 0.1, c + 0.1),
          0.001, mat="bronze")


def cross_strap(S, snap, L):
    """Baldric from the pauldron (left shoulder) across the chest to under the right arm, and back."""
    T = anatomy.Frame(L)
    pts = [T(0.13, 0.3, 1.49), T(0.03, 0.3, 1.40), T(-0.07, 0.3, 1.30), T(-0.15, 0.1, 1.24), T(-0.15, -0.1, 1.24),
           T(-0.07, -0.3, 1.30), T(0.03, -0.3, 1.40), T(0.12, -0.3, 1.50), T(0.155, -0.1, 1.60)]
    gear.strap(S, snap, pts, width=0.036, thick=0.0055, mat="leather_dark")
    gear.medallion(S, T(0.035, -0.3, 1.40), r=0.024)
    gear.studs_on(S, [T(-0.07, -0.3, 1.30), T(0.1, -0.3, 1.48), T(-0.07, 0.3, 1.30)], 0.0042, lift=0.006)


def sash_and_belt(S, snap, L):
    """Crimson sash wound round the waist (folds), knot on the left hip; slung belt with a bronze ring buckle."""
    zc, half = 1.03, 0.032
    n = norm(V(0, 0.08, 1))
    lo, hi = V(-0.3, -0.3, zc - 0.1), V(0.3, 0.3, zc + 0.1)
    band = Inter(Offset(snap, 0.011), Slab(V(0, 0, zc), n, half), k=0.005)
    S.add(Bounded(Displace(band, 0.0018, 38.0, 2, seed=21), lo, hi), 0.002, mat="cloth")
    for dz in (-0.012, 0.011):            # wound folds
        S.add(Bounded(Inter(Offset(snap, 0.0145), Slab(V(0, 0, zc + dz), n, 0.0045), k=0.003), lo, hi), 0.003,
              mat="cloth")
    kn = S.project(np.array([V(0.16, -0.12, zc - 0.004)]), offset=0.0)[0]
    nrm = S.grad(kn[None])[0]
    S.add(Ellipsoid(kn + nrm * 0.008, V(0.021, 0.018, 0.019), basis(nrm, V(0, 0, 1))), 0.006, mat="cloth")
    for sgn in (1, -1):                   # the two loops of the knot
        c = kn + nrm * 0.006 + V(0, 0, sgn * 0.018) + V(-0.004 * sgn, 0, 0)
        S.add(Ellipsoid(c, V(0.026, 0.014, 0.011), basis(V(0.2 * sgn, -0.3, 1.0), nrm)), 0.005, mat="cloth")
    # slung belt, lower at the front-left
    zb = 0.975
    nb = norm(V(0.08, 0.14, 1))
    S.add(Bounded(Inter(Offset(snap, 0.0105), Slab(V(0, 0, zb), nb, 0.014), k=0.002), lo - V(0, 0, 0.1), hi), 0.0,
          mat="leather")
    bc = S.project(np.array([V(-0.05, -0.15, zb + 0.006)]), offset=0.0)[0]   # r2: from -0.3 the projection missed -> buckle floated 17 cm out
    bn = S.grad(bc[None])[0]
    M = np.stack([V(1, 0, 0), norm(np.cross(bn, V(1, 0, 0))), bn], axis=1)
    S.add(RoundBox(bc + bn * 0.012, V(0.016, 0.004, 0.013), M, r=0.003), 0.002, mat="bronze")


def greave(S, snap, L, side):
    kn, an = L["knee_" + side], L["ankle_" + side]
    b = norm(an - kn)
    lo, hi = V(an[0] - 0.12, an[1] - 0.14, 0.1), V(an[0] + 0.12, an[1] + 0.12, kn[2] + 0.12)
    front = HalfSpace(V(0, kn[1] + 0.004, 0), V(0, 1, 0))
    reg = Inter(Offset(snap, 0.0045), front, HalfSpace(V(0, 0, 0.44), V(0, 0, 1)), HalfSpace(V(0, 0, 0.17),
                V(0, 0, -1)), k=0.006)
    S.add(Bounded(reg, lo, hi), 0.001, mat="armor")
    ridge = gear.project_path(S, [V(kn[0], kn[1] - 0.2, 0.42), V(an[0], an[1] - 0.2, 0.2)], step=0.005)
    S.add(Chain(list(ridge), 0.0032), 0.0025, mat="armor")
    for z in (0.43, 0.18):
        S.add(Bounded(Inter(Offset(snap, 0.0068), front, Slab(V(0, 0, z), V(0, 0, 1), 0.0035), k=0.002), lo, hi),
              0.001, mat="bronze")
    # knee cop: domed plate with a bronze rim and a boss
    kc = S.project(np.array([kn + V(0, -0.2, 0.0)]), offset=0.0)[0]
    kcn = S.grad(kc[None])[0]
    cop = Inter(Offset(snap, 0.009), Sphere(kc + kcn * 0.0, 0.052), k=0.006)
    S.add(Bounded(cop, kc - 0.08, kc + 0.08), 0.002, mat="armor")
    S.add(Bounded(Inter(Offset(snap, 0.011), Shell(Sphere(kc, 0.049), 0.003), k=0.002), kc - 0.08, kc + 0.08), 0.001,
          mat="bronze")
    S.add(Sphere(kc + kcn * 0.012, 0.009), 0.004, mat="bronze")


def hand_sculpt(L, side):
    S = Sculpt(materials=MATERIALS, default_mat="skin")
    ai = anatomy.arm(S, L, side, STYLE)
    anatomy.hand(S, L, side, "grip", STYLE)
    anatomy.hand_details(S, L, side)
    sc = L["P"]["hand"] / 0.2
    W = L["wrist_" + side]
    h, n = L["hand_h_" + side], L["hand_n_" + side]
    S.paint(Sphere(W + h * 0.1 * sc - n * 0.012, 0.035), "blush", soft=0.02, value=0.6)
    el, wr, b, Lf = forearm_frame(L, side)
    S.inter(HalfSpace(el + b * Lf * HAND_CUT_T, -b))
    return S, ai


def kilt_parts(L):
    k = KILT_P
    S, info = gear.kilt_sculpt(L, MATERIALS, top_z=k["top_z"], hem_z=k["hem_z"], r_top=k["r_top"], r_hem=k["r_hem"],
                               squash=k["squash"], n_strips=10, thick=0.0034, front_flap=False,
                               strip_mats=("scale", "leather"))
    sash_tails(S)
    return S, info


def sash_tails(S):
    """Two long crimson sash tails from the knot on the left hip, hanging outside the tassets (curved shells on a
    wider cone), angled/notched ends, soft folds."""
    k = KILT_P
    top = 1.0
    for j, (a_c, z_end, w) in enumerate(((math.radians(62), TAIL_Z[0], 0.068), (math.radians(84), TAIL_Z[1], 0.058))):
        rt, rh = k["r_top"] + 0.018 + 0.004 * j, k["r_hem"] + 0.05 + 0.006 * j
        z_cone_hem = k["hem_z"] - 0.1
        cone = RoundCone(V(0, 0.012, top + 0.05), V(0, 0.022, z_cone_hem), rt, rh, squash=(k["squash"], 1.0))
        shell = Shell(cone, 0.0028)
        r_mid = (rt + rh) * 0.5
        a_half = (w * 0.5) / r_mid
        d0 = V(math.sin(a_c - a_half), -math.cos(a_c - a_half), 0)
        d1 = V(math.sin(a_c + a_half), -math.cos(a_c + a_half), 0)
        n0 = norm(np.cross(V(0, 0, 1), d0)) * -1.0
        n1 = norm(np.cross(V(0, 0, 1), d1))
        wc = V(0, 0.015, 0)
        mid = V(math.sin(a_c), -math.cos(a_c), 0)
        tang = norm(np.cross(V(0, 0, 1), mid))
        # angled end: lower toward the back
        end_n = norm(V(0, 0, -1) + tang * (0.5 if j == 0 else -0.5))
        pc = wc + mid * r_mid
        end_c = V(pc[0], pc[1], z_end)
        reg = Inter(shell, HalfSpace(wc, n0), HalfSpace(wc, n1), HalfSpace(end_c, end_n),
                    HalfSpace(V(0, 0, top - 0.005), V(0, 0, 1)), k=0.004)
        # sway: the lower part bends slightly outward and back
        lo, hi = V(-0.4, -0.4, z_end - 0.08), V(0.4, 0.4, top + 0.05)
        S.add(Bounded(Displace(reg, 0.0016, 22.0, 2, seed=40 + j), lo, hi), 0.001, mat="cloth")
        # fringe-like weighted hem: a bronze bead at the end
        S.add(Sphere(end_c + mid * 0.004 + V(0, 0, 0.012), 0.0055), 0.002, mat="bronze")


# ============================================================================ hair
# r5 (critic r4 "lumpy melted-clay hair cap, torn dangling flaps"): the cap is ~36 wide designed clump masses
# (one smooth tube each, no sub-strands, no forked tips) that fuse into a sculpted swept crown with soft
# valleys, a readable side part groove, and the braid root at the tie; short chunky side locks instead of
# thin hanging strips.
# r6 (board r5: "glossy rigid helmet / swim cap"): fewer, ROUNDER, THICKER clumps (width:thick ~2 instead of ~4) that
# ride at jittered heights over the scalp cap (clearance range) so they read as overlapping masses with real valleys
CAP = dict(n=88, width=(0.036, 0.052), thick=(0.019, 0.025), clearance=(0.05, 0.26), clear_add=0.002, arc_steps=14,
           fall_steps=5, fall_bend=0.5, wave=0.0, wave_len=0.2)
PART = dict(az=math.radians(9.0), el0=math.radians(42.0), r=0.0085, lift=0.005)
SCALP = dict(thick=0.009, front_z=0.07, noise=0.0, k_edge=0.014, k_exclude=0.012)   # r6: rolled hairline, no cliff


def ear_clear(H):
    """Bare zones around the ears for the scalp cap (r6: 26 mm instead of 34 mm, centred on the ear itself, so the
    cap covers the band above/behind the ear that read as a bald strip under a helmet rim)."""
    return [Sphere(H(sx * 0.080, 0.013, -0.038), 0.026 * H.s) for sx in (1, -1)]


def scalp_cap_for(S, snap, H, ears=None):
    gear.scalp_cap(S, snap, H, exclude=ears if ears is not None else ear_clear(H), **SCALP)
BRAID = dict(length=0.60, r0=0.026, r1=0.0145, period=0.074, clear=0.03)


def _azel(d):
    return math.atan2(d[0], -d[1]), math.asin(max(-1.0, min(1.0, d[2])))


def _dir(az, el):
    return V(math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))


def hair_design(S_body, L, H, seed=17):
    """Returns (clumps_soft, clumps_braid, tie_points, braid_path). Soft = scalp cap sweep + face locks + tuft
    (smooth-fused), braid = the three plait strands (kept separate for crisp lobes)."""
    hc = H(0, 0.012, 0.0)
    tie_dir = _dir(math.pi, math.radians(-14))
    tie_r = hair.scalp_radius(S_body, hc, tie_dir[None])[0]
    # r7 (board r6: "braid starts from a ring at the cap edge"): the tie sits INSIDE the gathered lock mass (6 mm off
    # the cap instead of 14 = at the mass surface) and the braid's body clearance ramps in over its first 6 cm, so
    # the root + top cuff emerge from the hair instead of standing on its rim
    tie = hc + tie_dir * (tie_r + 0.006)

    def region(d):
        az, el = _azel(d)
        el, azd = math.degrees(el), abs(math.degrees(az))
        # r6: roots reach lower at the sides and nape (-7 / -30 deg instead of -3.5 / -24) and closer round the ear
        el_min = -30.0 + 57.0 * ((1 + math.cos(az)) / 2) ** 1.5      # r6b: front roots just behind the circlet
        if abs(azd - 94) < 13 and el < 4:
            return False
        return el > el_min

    def exit_fn(d):
        az, el = _azel(d)
        sgn = 1.0 if d[0] >= 0 else -1.0
        # converge on the tie, slightly fanned so the gathered hair has width
        return _dir(math.pi - sgn * min(abs(math.pi - abs(az)), 1.0) * 0.12, math.radians(-10) + 0.1 * (el - 0.3))

    def length_fn(d):
        return 0.05
    cap = hair.groom_swept(S_body, hc, region, exit_fn, length_fn, seed=seed, **CAP)
    # ---- temple sideburns (r6; the r5 face-framing locks were "thin single-layer flaps whose cut edges print
    # white lines"): one short, rounded wisp per side from the temple hairline down to the top of the ear, hugging
    # the skin, so the hairline blends into the temple instead of ending at the cap edge
    locks = []
    for sx in (1, -1):
        for (x0, z0, xs, ys, z1, w, th) in ():      # r6b: none -- the narrowed ear cut-out roots real clumps there
            raw = np.array([H(sx * x0, -0.064, z0), H(sx * (x0 + 0.008), -0.060, 0.026), H(sx * xs, -0.054, 0.006),
                            H(sx * (xs + 0.001), ys, -0.010), H(sx * xs, ys + 0.002, z1)])
            P, _ = anatomy.resample(raw, step=0.006)
            for _ in range(4):                      # sit on the skin (0.45 x thickness clearance)
                dd = S_body.dist(P) - th * 0.45
                bad = dd < 0
                if not bad.any():
                    break
                P[bad] -= S_body.grad(P[bad]) * dd[bad][:, None]
            P[0] = S_body.project(P[:1], offset=-0.002)[0]
            nrm = S_body.grad(P[len(P) // 2][None])[0]
            locks.append(dict(path=P, width=w, thick=th, root_dir=norm(P[0] - hc), normal=nrm))
    # ---- braid centre line: from the tie, back/down, then falls along the back with body collision
    P = [tie]
    v = norm(V(0, 0.55, -0.83))
    ds = 0.012
    n_steps = int(BRAID["length"] / ds)
    p = tie.copy()
    for k in range(n_steps):
        v = norm(v * 0.8 + V(0, 0, -1) * 0.2)
        p = p + v * ds
        f = k / n_steps
        cl = BRAID["clear"] * (1 - 0.4 * f) * min(1.0, 0.35 + k / 8.0)
        for _ in range(3):
            dd = S_body.dist(p[None])[0] - cl
            if dd >= 0:
                break
            g = S_body.grad(p[None])[0]
            p = p - g * dd
            v = norm(v - g * min(float(np.dot(v, g)), 0.0))
        P.append(p.copy())
    C = np.array(P)
    C, _ = anatomy.resample(C, step=0.004)
    Tn = np.gradient(C, axis=0)
    Tn /= np.linalg.norm(Tn, axis=1, keepdims=True)
    Nb = S_body.grad(C)                                    # away from the back
    Nb = Nb - Tn * np.sum(Nb * Tn, axis=1, keepdims=True)
    Nb /= np.maximum(np.linalg.norm(Nb, axis=1, keepdims=True), 1e-9)
    Sd = np.cross(Tn, Nb)
    sl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    f = sl / sl[-1]
    R = BRAID["r0"] + (BRAID["r1"] - BRAID["r0"]) * f ** 0.8
    R = R * (0.8 + 0.2 * np.clip(f / 0.06, 0, 1))          # pinched at the tie
    end_f = 0.88                                             # braid ends here, the tuft below
    braid = []
    for i in range(3):
        ph = 2 * math.pi * sl / BRAID["period"] + 2 * math.pi * i / 3
        Q = C + Sd * (R * 0.56 * np.sin(ph))[:, None] + Nb * (R * 0.3 * np.sin(2 * ph))[:, None]
        m = f <= end_f
        braid.append(dict(path=Q[m], width=float(np.mean(R[m]) * 1.18), thick=float(np.mean(R[m]) * 0.78),
                          root_dir=V(0, 1, 0), normal=V(np.mean(Nb[m], axis=0)), R=R[m]))
    # tuft: short flaring clumps below the lower cuff
    j0 = int(np.searchsorted(f, end_f - 0.015))
    base, tb, nb_, sb = C[j0], Tn[j0], Nb[j0], Sd[j0]
    rng = np.random.RandomState(seed + 3)
    tuft = []
    for i in range(7):
        a = i / 7 * 2 * math.pi + rng.uniform(-0.2, 0.2)
        off = (sb * math.cos(a) + nb_ * math.sin(a)) * R[j0] * 0.5
        spread = (sb * math.cos(a) + nb_ * math.sin(a)) * rng.uniform(0.012, 0.024)
        L_t = rng.uniform(0.075, 0.11)
        pts = np.array([base + off + tb * L_t * u + spread * u ** 1.4 + V(0, 0, -0.01) * u ** 2
                        for u in np.linspace(0, 1, 8)])
        tuft.append(dict(path=pts, width=R[j0] * 0.9, thick=R[j0] * 0.55, root_dir=tb, normal=nb_))
    ties = dict(top=(C[2], Tn[2], R[2]), top2=(C[6], Tn[6], R[6] * 0.97), bottom=(C[j0], Tn[j0], R[j0]))
    # side part: directions from the hair centre, front hairline (slightly right of centre) over the crown to
    # just short of the tie; hair_sculpts() cuts a shallow groove along the hair surface there
    d_front = _dir(PART["az"], PART["el0"])
    d_top = _dir(PART["az"] * 0.6, math.radians(84.0))
    d_back = _dir(math.pi - 0.02, math.radians(14.0))
    part_dirs = ([hair._slerp(d_front, d_top, t) for t in np.linspace(0, 1, 9)] +
                 [hair._slerp(d_top, d_back, t) for t in np.linspace(0, 1, 11)[1:]])
    # r6: strand-group grooves -- flow lines from the hairline over the crown to the tie, carved into the outer hair
    # surface in hair_sculpts() so the mass reads as a dozen combed-back locks at gameplay distance (the fused clump
    # valleys alone were too shallow: "one smooth shell")
    grooves = []
    for az_deg in np.linspace(-156.0, 156.0, 13):
        if abs(az_deg) < 24:                 # the side part lives here
            continue
        az = math.radians(az_deg)
        el_root = -30.0 + 53.0 * ((1 + math.cos(az)) / 2) ** 1.5 + 7.0
        d0 = _dir(az, math.radians(el_root))
        d1 = exit_fn(d0)
        grooves.append(np.array([hair._slerp(d0, d1, t) for t in np.linspace(0.0, 0.86, 12)]))
    return cap + locks + tuft, braid, ties, C, dict(c=hc, dirs=np.array(part_dirs), grooves=grooves)


def _torus_frame(t):
    b = basis(t)
    return np.stack([b[:, 1], b[:, 2], b[:, 0]], axis=1)


def _hair_exit(S_hair, S_body, c, dirs, step=0.0015, t_max=0.16):
    """Distance from c along each direction to the OUTER hair surface (march past the scalp, through the
    hair volume, to the first point that is outside both the body and the hair)."""
    rr = hair.scalp_radius(S_body, c, dirs)
    t = rr + 0.001
    out = t.copy()
    done = np.zeros(len(dirs), bool)
    for _ in range(int(t_max / step)):
        Pq = c + dirs * t[:, None]
        inside = np.minimum(S_hair.dist(Pq), S_body.dist(Pq)) < 0
        out = np.where(inside & ~done, t, out)
        done |= ~inside & (t > rr + 0.004)
        if done.all():
            break
        t = t + step
    return out


def hair_sculpts(S_body, L, H, seed=17):
    soft, braid, ties, C, part = hair_design(S_body, L, H, seed)
    out = {}
    ring_cache = {}
    for detail in ("lo", "hi"):
        # r5: cap clumps are single smooth tubes in BOTH details (grooves=1, no forked tips) fused with a wide
        # k_mass -> designed clump masses with soft valleys instead of 96 noisy sub-strands
        Ss, meta_s = hair.clump_sculpt(soft, mat="mane", materials=HAIR_MATS, detail=detail, grooves=1, seed=seed,
                                       split_tips=False, k_clump=0.004, k_mass=0.0035, root_thick=0.62,
                                       tip_frac=0.45, root_frac=0.08)
        Sb, meta_b = hair.clump_sculpt(braid, mat="mane", materials=HAIR_MATS, detail=detail, grooves=3, seed=seed,
                                       split_tips=False, k_clump=0.002, k_mass=0.0022, tip_frac=0.12, root_frac=0.05,
                                       root_thick=0.85)
        for m in meta_b:
            m["id"] += len(meta_s)
        Ss.extend(Sb)
        # readable side part: a shallow groove along the outer hair surface (front hairline -> crown -> tie)
        if ring_cache.get("part") is None:
            te = _hair_exit(Ss, S_body, part["c"], part["dirs"])
            ring_cache["part"] = part["c"] + part["dirs"] * (te + PART["lift"])[:, None]
        pp = ring_cache["part"]
        n_p = len(pp)
        rp = PART["r"] * np.interp(np.arange(n_p), [0, 2, n_p - 4, n_p - 1], [0.35, 1.0, 1.0, 0.3])
        Ss.sub(Chain(list(pp), list(rp)), 0.0025)
        if ring_cache.get("grooves") is None:
            gro = []
            for dirs in part["grooves"]:
                te = _hair_exit(Ss, S_body, part["c"], dirs)
                gro.append(part["c"] + dirs * (te + 0.0032)[:, None])
            ring_cache["grooves"] = gro
        for pts in ring_cache["grooves"][:0]:     # r6c: grooves off (cut into a fused mass they read as vinyl scratches)
            n_g = len(pts)
            rg = 0.0045 * np.interp(np.arange(n_g), [0, 2, n_g - 3, n_g - 1], [0.4, 1.0, 1.0, 0.5])
            Ss.sub(Chain(list(pts), list(rg)), 0.003)
        # bronze cuffs + a leather wrap at the tie, a bronze cuff at the end of the plait
        for key, (c, t, r) in ties.items():
            M = _torus_frame(t)
            if key == "top":
                Ss.add(Capsule(c - t * 0.012, c + t * 0.014, r * 0.9), 0.003, mat="leather_dark")
                Ss.add(Torus(c - t * 0.008, r * 0.92, 0.0042, M), 0.0015, mat="bronze")
            elif key == "top2":
                Ss.add(Torus(c + t * 0.004, r * 0.95, 0.0036, M), 0.0015, mat="bronze")
            else:
                Ss.add(Capsule(c - t * 0.01, c + t * 0.012, r * 0.72), 0.002, mat="bronze")
                Ss.add(Torus(c - t * 0.01, r * 0.78, 0.003, M), 0.001, mat="bronze")
                Ss.add(Torus(c + t * 0.012, r * 0.76, 0.003, M), 0.001, mat="bronze")
        circlet(Ss, S_body, H, ring_cache)
        out[detail] = (Ss, meta_s + meta_b)
    return out["hi"][0], out["lo"][0], out["hi"][1], C, len(soft)


def circlet(S, S_body, H, ring_cache):
    """Gold circlet over the brow and round the hair (on the outside of body + hair), a small point dipping onto
    the forehead with a garnet."""
    hc = H(0, 0.012, 0.0)
    n = 96
    ang = np.linspace(0, 2 * math.pi, n, endpoint=False)
    dirs = []
    for a in ang:
        el = math.radians(26 - 12 * (1 - math.cos(a)) / 2)       # front higher on the brow, lower at the back
        dirs.append(_dir(a, el))
    dirs = np.array(dirs)
    if ring_cache.get("ring") is None:
        # coarse march inward from outside until the body or the hair is hit, then bisect (fast: few evals)
        def inside(t):
            Pq = hc + dirs * t[:, None]
            return np.minimum(S_body.dist(Pq), S.dist(Pq)) <= 0
        hi_t = np.full(n, 0.2)
        lo_t = np.full(n, 0.2)
        found = np.zeros(n, bool)
        for tt in np.arange(0.2, 0.03, -0.005):
            ins = inside(np.full(n, tt))
            newly = ins & ~found
            lo_t[newly] = tt
            hi_t[newly] = tt + 0.005
            found |= ins
            if found.all():
                break
        for _ in range(8):
            mid = (lo_t + hi_t) / 2
            ins = inside(mid)
            lo_t = np.where(ins, mid, lo_t)
            hi_t = np.where(ins, hi_t, mid)
        ring_cache["ring"] = hc + dirs * (lo_t + 0.0016)[:, None]
    ring = ring_cache["ring"]
    ring = np.concatenate([ring, ring[:1]])
    S.add(Chain(list(ring), 0.0026, squash=(1.0, 1.5), ref=(0, 0, 1)), 0.0012, mat="bronze")
    # front point + garnet
    f = ring[0]
    fn = norm(f - hc)
    S.add(Chain([f + V(-0.014, 0, 0.002), f + V(0, 0, -0.016) + fn * 0.001, f + V(0.014, 0, 0.002)], 0.0028), 0.002,
          mat="bronze")
    g = f + V(0, 0, -0.006) + fn * 0.003
    S.add(Ellipsoid(g, V(0.0072, 0.0048, 0.0088), basis(fn, V(0, 0, 1))), 0.001, mat="bronze")
    S.add(Ellipsoid(g + fn * 0.0028, V(0.0052, 0.0034, 0.0066), basis(fn, V(0, 0, 1))), 0.0006, mat="gem")


def hair_attrs(ob, meta, uv=False):
    P = meshutil.get_verts(ob)
    A = hair.path_attrs(P, meta)
    for k in ("along", "lock_id", "lateral"):
        meshutil.add_float_attr(ob, k, A[k].astype(np.float32))
    for i, ax in enumerate("xyz"):
        meshutil.add_float_attr(ob, "flow_" + ax, A["flow"][:, i].astype(np.float32))
    if uv:
        me = ob.data
        lv = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", lv)
        u = (A["lateral"] + 1) * 0.5
        v = A["along"] * 4.0
        uvl = me.uv_layers.new(name="lockuv")
        uvl.data.foreach_set("uv", np.stack([u[lv], v[lv]], axis=1).astype(np.float32).ravel())
    return A


# ============================================================================ palette + painters
# Value / hue ladder (Brann r1 lesson: 4+ separated value groups in the greyscale game view; AgX lifts and
# desaturates, so albedos are pushed). Target albedo luma (sRGB Rec.709):
#   fair warm skin ~52%  >  auburn/copper hair ~30%  >  teal scale armour ~24%  ~  crimson sash ~22% (hue split:
#   cyan-green vs red, and never neighbours except at the sash edge, where a near-black leather rim separates them)
#   >  near-black-brown leather leggings / straps / boots ~10-14%.  Bronze/gold = bright warm metal accents.
PAL = dict(
    skin=shaders.srgb(230, 162, 124), skin_warm=shaders.srgb(222, 112, 92), skin_cool=shaders.srgb(150, 110, 100),
    lips=shaders.srgb(150, 62, 58), scar=shaders.srgb(230, 170, 150), skin_rough=0.58,
    tattoo=shaders.srgb(128, 20, 18),
    iris=shaders.srgb(72, 142, 88), sclera=shaders.srgb(228, 220, 210),
    hair=shaders.srgb(118, 36, 14), hair_tip=shaders.srgb(168, 68, 28), hair_hi=shaders.srgb(226, 134, 74),
    hair_sheen=0.22, hair_rough=0.7, hair_hi_amt=0.1,
    brow=shaders.srgb(86, 30, 16), brow_hi=shaders.srgb(120, 50, 30), brow_hi_amt=0.05, brow_rough=0.85,
    leather=shaders.srgb(62, 38, 24), leather_worn=shaders.srgb(104, 70, 48),
    leather_dark=shaders.srgb(26, 20, 18), leather_dark_worn=shaders.srgb(58, 46, 40),
    scale=shaders.srgb(36, 96, 88), scale_rim=shaders.srgb(196, 150, 80), scale_deep=shaders.srgb(12, 34, 34),
    armor=shaders.srgb(52, 120, 110), armor_patina=shaders.srgb(28, 70, 66), armor_patina_amt=0.35,
    bronze=shaders.srgb(232, 176, 82), bronze_patina=shaders.srgb(70, 136, 112), bronze_patina_amt=0.35,
    cloth=shaders.srgb(150, 16, 28), sole=shaders.srgb(30, 22, 18),
    gem=shaders.srgb(170, 16, 24),
)


def p_scale(c, pal):
    """Scale armour: per-scale value/hue jitter, bright bronze-edged lip, deep shade tucked under the row above."""
    P = c.P
    h, cid, t, xs = scale_pattern(P[:, 0], P[:, 1], P[:, 2])
    rnd = np.sin(cid * 12.9898 + 78.233) * 43758.5453
    rnd = rnd - np.floor(rnd)
    base = pal["scale"]
    rgb = np.tile(base, (c.n, 1)) * (0.82 + 0.34 * rnd)[:, None]
    n1 = c.noise(30.0, 2, 81)
    rgb *= (1.0 + 0.08 * n1)[:, None]
    lip = shaders.smooth01(0.16 - t, 0.0, 0.1)
    rgb = shaders.mix(rgb, pal["scale_rim"], 0.55 * lip)
    rgb = shaders.mix(rgb, pal["scale_deep"], 0.7 * shaders.smooth01(t, 0.55, 1.0))
    rgb = shaders.mix(rgb, np.minimum(base * 1.6, 1), 0.22 * shaders.smooth01(1 - np.abs(xs), 0.6, 1.0) * (1 - t))
    rgb = shaders.mix(rgb, rgb * 0.5, 0.6 * c.cav)
    metal = 0.55 * lip
    rough = 0.46 + 0.1 * rnd - 0.14 * lip + 0.2 * t
    return shaders.out(c.n, rgb, np.clip(rough, 0.2, 0.9), metal)


def p_armor(c, pal):
    rgb, rough, metal, emit = shaders.p_metal(c, pal, "armor")
    metal = metal * 0.55             # enamelled / lacquered, not raw metal (reads teal, not black, in a dark arena)
    return rgb, np.clip(rough + 0.1, 0.2, 0.9), metal, emit


def p_gem(c, pal):
    rgb = np.tile(pal["gem"], (c.n, 1))
    rgb = shaders.mix(rgb, shaders.srgb(255, 120, 90), 0.5 * c.ridge)
    return shaders.out(c.n, rgb, 0.12, 0.0, 0.25)


CROWN_Z = None      # head-base z (L["head"]), set by body_sculpt (crown mask in p_hair)


def p_hair(c, pal):
    """r5 clean stylised hair (critic r4: "noisy dotted texture"): smooth per-clump value, a warm root->tip
    gradient, one broad Kajiya-Kay sheen band, gentle edge/root shading -- no fine strand streaks."""
    along, lid, lat = c.attr("along"), c.attr("lock_id"), c.attr("lateral")
    F = np.stack([c.attr("flow_x"), c.attr("flow_y"), c.attr("flow_z", 1.0)], axis=1)
    F /= np.maximum(np.linalg.norm(F, axis=1, keepdims=True), 1e-9)
    rnd = np.sin(lid * 12.9898 + 78.233) * 43758.5453
    rnd = rnd - np.floor(rnd)
    rgb = shaders.mix(np.tile(pal["hair"], (c.n, 1)), pal["hair_tip"], shaders.smooth01(along, 0.3, 1.0) * 0.5)
    rgb *= (0.95 + 0.10 * rnd)[:, None]
    rgb *= (1.0 + 0.05 * c.noise(6.0, 2, 41))[:, None]           # slow value drift across the mass
    Ld = norm(V(0.30, -0.55, 0.78))
    Hh = norm(Ld + norm(V(0.0, -1.0, 0.25)))
    th = F @ Hh
    kk = np.sqrt(np.clip(1 - th * th, 0, 1)) ** 28
    lit = np.clip(c.N @ Ld + 0.25, 0, 1)
    rgb = shaders.mix(rgb, pal["hair_hi"], np.clip(0.42 * kk * lit, 0, 1))
    rgb *= (1 - 0.14 * shaders.smooth01(np.abs(lat), 0.7, 1.0))[:, None]   # clump edges tuck in a little
    rgb *= (0.8 + 0.2 * shaders.smooth01(along, 0.0, 0.1))[:, None]        # roots slightly shaded
    rgb = shaders.mix(rgb, rgb * 0.7, c.cav * 0.5)
    # r6 (board r5: "wet-plastic shine"): consistent matte-satin roughness; the sheen comes from the painted band
    rough = 0.66 + 0.05 * (rnd - 0.5) + 0.04 * along
    return shaders.out(c.n, np.clip(rgb, 0, 1), np.clip(rough, 0.5, 0.85))


def p_skin(c, pal):
    """lib p_skin + a dark lash line (clear eyes at gameplay distance) and a soft edge on the war paint."""
    rgb, rough, metal, emit = shaders.p_skin(c, pal)
    bp = c.paint("browpaint")
    if bp.any():     # r2: fine hair strokes over the lib's 7 mm zebra stripes
        fine = 0.5 + 0.5 * np.sin(c.P[:, 0] * 5200.0 + 900.0 * c.P[:, 2] + 2.0 * c.noise(400.0, 2, 21))
        rgb = shaders.mix(rgb, pal.get("brow", shaders.srgb(70, 30, 20)), np.clip(bp * (0.8 + 0.15 * fine), 0, 0.95))
    lash = c.paint("lash")
    if lash.any():
        rgb = shaders.mix(rgb, shaders.srgb(22, 12, 10), np.clip(lash * 1.2, 0, 0.95))
    return rgb, rough, metal, emit


PAINTERS = {"skin": p_skin, "scale": p_scale, "armor": p_armor, "gem": p_gem, "mane": p_hair}


# ============================================================================ previews
MAT_COLORS = {"skin": (0.72, 0.5, 0.38), "eye": (0.9, 0.9, 0.88), "nail": (0.75, 0.55, 0.5), "brow": (0.3, 0.1, 0.05),
              "hair": (0.4, 0.12, 0.05), "mane": (0.4, 0.12, 0.05), "leather": (0.3, 0.18, 0.1),
              "leather_dark": (0.1, 0.08, 0.07), "scale": (0.12, 0.35, 0.32), "armor": (0.2, 0.45, 0.4),
              "bronze": (0.85, 0.62, 0.25), "cloth": (0.55, 0.05, 0.08), "sole": (0.1, 0.07, 0.05),
              "gem": (0.7, 0.05, 0.08)}


def assign_clay(ob, mat_of_vertex, materials):
    for mname in materials:
        ob.data.materials.append(preview.clay_material("clay_" + mname, MAT_COLORS.get(mname, (0.5, 0.5, 0.5))))
    me = ob.data
    pv = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_start", pv)
    lv = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", lv)
    me.polygons.foreach_set("material_index", mat_of_vertex[lv[pv]].astype(np.int32))


def mesh_sculpt(S, name, h, lo=None, hi=None, clay=True):
    v, q, t = sdf.polygonize(S, h, lo, hi)
    ob = meshutil.mesh_from_numpy(name, v, q, t)
    if clay:
        d, mat, paints = S.eval_points(v)
        assign_clay(ob, mat, S.materials)
    return ob


def preview_main(args):
    meshutil.clear_scene()
    L = rig.landmarks(SERA)
    t0 = time.time()
    out = args.out or DEV
    os.makedirs(out, exist_ok=True)
    preview.setup_workbench("MATERIAL")
    if args.preview in ("body", "full"):
        S, info = body_sculpt(L, gear_on=(args.preview == "full"))
        mesh_sculpt(S, "body", args.h or 0.004)
        if args.preview == "full":
            for s in ("L", "R"):
                Sh, _ = hand_sculpt(L, s)
                w = L["wrist_" + s]
                mesh_sculpt(Sh, "hand_" + s, 0.0014, w - 0.16, w + 0.16)
            Sk, _ = kilt_parts(L)
            mesh_sculpt(Sk, "kilt", 0.003)
            _, S_lo, _, _, _ = hair_sculpts(S, L, info["head"]["H"])
            mesh_sculpt(S_lo, "hair", 0.0022)
        views = [dict(target=(0, 0, 0.9), ortho=2.0, yaw=y, dist=6) for y in (0, 35, 90, 180)]
        preview.render_views(os.path.join(out, args.preview + ".png"), views, res=(620, 1000))
        if args.preview == "full":
            views = [dict(target=(0, -0.02, 1.45), ortho=0.8, yaw=y, dist=4, pitch=4) for y in (0, 35, 150)]
            preview.render_views(os.path.join(out, "full_upper.png"), views, res=(800, 800))
    elif args.preview in ("face", "hair"):
        S, info = body_sculpt(L, gear_on=False, parts=("torso", "head"))
        H = info["head"]["H"]
        scalp_cap_for(S, S.snapshot(), H)
        if args.preview == "face":
            mesh_sculpt(S, "head", args.h or 0.0008, V(-0.13, -0.15, 1.50), V(0.13, 0.15, 1.78))
            views = [dict(target=(0, -0.02, 1.655), ordo=None, ortho=0.27, yaw=y, dist=3, pitch=2) for y in (0, 30, 90)]
            for v_ in views:
                v_.pop("ordo")
            preview.render_views(os.path.join(out, "face.png"), views, res=(800, 900))
        else:
            mesh_sculpt(S, "head", args.h or 0.0016, V(-0.25, -0.2, 1.0), V(0.25, 0.25, 1.8))
            _, S_lo, _, _, _ = hair_sculpts(S, L, H)
            mesh_sculpt(S_lo, "hair", args.h or 0.0016)
            views = [dict(target=(0, 0.0, 1.45), ortho=0.75, yaw=y, dist=4, pitch=4) for y in (0, 40, 110, 180)]
            preview.render_views(os.path.join(out, "hair.png"), views, res=(640, 800))
    print(f"[seraphine] preview {args.preview} done in {time.time()-t0:.1f}s")


# ============================================================================ rig helpers
def crotch_mask(P):
    ax = np.clip(1.0 - (np.abs(P[:, 0]) - 0.03) / 0.04, 0, 1)
    az = np.clip(1.0 - np.abs(P[:, 2] - (LEG_GAP_TOP + 0.02)) / 0.09, 0, 1)
    return ax * az * (np.abs(P[:, 1]) < 0.2)


def kilt_angular_blend(P, names, W):
    """Share each level's chain weight between the two nearest kilt chains (cosine partition) so neighbouring
    spring chains cannot tear the tassets (Brann r2 lesson). The sash tails sit at ~60-85 deg = the L chain."""
    k = KILT_P
    theta = np.arctan2(P[:, 0], -(P[:, 1] - 0.016) / k["squash"])
    sides = (("F", 0.0), ("L", math.pi / 2), ("B", math.pi), ("R", -math.pi / 2))
    part = np.stack([np.maximum(np.cos(theta - a), 0.0) ** 1.6 for _, a in sides], axis=1)
    part /= np.maximum(part.sum(axis=1, keepdims=True), 1e-6)
    W = W.copy()
    for i in range(1, KILT_CHAIN + 1):
        cols = [names.index(f"kilt_{sd}_{i}") if f"kilt_{sd}_{i}" in names else -1 for sd, _ in sides]
        if min(cols) < 0:
            continue
        level = W[:, cols].sum(axis=1)
        W[:, cols] = level[:, None] * part
    return W


def kilt_chain_points(n=KILT_CHAIN):
    k = KILT_P
    out = {}
    for side, a in (("F", 0.0), ("L", math.pi / 2), ("B", math.pi), ("R", -math.pi / 2)):
        hem = (k["hem_z"] + 0.02) if side != "L" else (TAIL_Z[0] + 0.03)
        pts = []
        for i in range(n + 1):
            f = i / n
            z = (k["top_z"] - 0.03) + (hem - (k["top_z"] - 0.03)) * f
            r = k["r_top"] + (k["r_hem"] - k["r_top"]) * min(f * 0.9, 1.0)
            if side == "L":
                r = k["r_top"] + 0.02 + 0.06 * f
            pts.append(V(math.sin(a) * r, 0.016 - math.cos(a) * r * k["squash"], z))
        out[side] = pts
    return out


def hair_chain_points(C, n=HAIR_CHAIN):
    sl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    ts = np.linspace(0.02, 0.97, n + 1) * sl[-1]
    return [V(np.array([np.interp(t, sl, C[:, a]) for a in range(3)])) for t in ts]


def head_mask(L, H):
    a = H(0, -0.09, -0.142)
    b = H(0, 0.10, -0.085)
    nrm = norm(np.cross(V(1, 0, 0), b - a))
    if nrm[2] < 0:
        nrm = -nrm
    c = (a + b) * 0.5

    def fn(P):
        s = (P - c) @ nrm
        return np.clip((s + 0.004) / 0.02, 0, 1) * (np.linalg.norm(P - H(0, 0, 0), axis=1) < 0.24 * H.s)
    return fn


def wrist_mask(L, side, beyond=0.012, soft=0.02):
    w = L["wrist_" + side]
    h = L["hand_h_" + side]

    def fn(P):
        near = np.linalg.norm(P - w, axis=1) < 0.16
        return np.clip(((P - w) @ h - beyond) / soft + 0.5, 0, 1) * near
    return fn


def uv_regions(arm, names):
    M = np.array(arm.matrix_world)
    cfg = {}
    for i, nm in enumerate(names):
        b = arm.data.bones[nm]
        h = M[:3, :3] @ np.array(b.head_local) + M[:3, 3]
        t = M[:3, :3] @ np.array(b.tail_local) + M[:3, 3]
        sx = 1.0 if nm.endswith("_L") else -1.0
        ref, dens, axis, halves = None, 1.0, (h, t), False
        if nm in ("hips", "spine", "chest", "neck"):
            axis, ref, halves = (V(0, 0, h[2]), V(0, 0, t[2])), V(1, 0, 0), True
        elif nm == "head":
            axis, ref, dens, halves = (V(0, 0.01, h[2]), V(0, 0.01, t[2])), V(1, 0, 0), 1.9, True
        elif nm.startswith(("upperarm", "forearm")):
            a = math.radians(40)
            ref = V(-sx * math.sin(a), 0.15, -math.cos(a))
        elif nm.startswith(("thigh", "shin")):
            ref = V(-sx, 0.35, 0)
        elif nm.startswith(("foot", "toe")):
            ref = V(0, 0, -1)
        cfg[i] = dict(axis=axis, ref=ref, density=dens, halves=halves)
    return cfg


def skin_all(args, arm, L, H, S, body_lo, hands_lo, kilt_lo, hair_lo, n_soft):
    Pb = meshutil.get_verts(body_lo)
    _, vm, _ = S.eval_points(Pb)
    metal_ids = [S.materials.index(m) for m in ("bronze",) if m in S.materials]
    rigid = skin.rigid_components(body_lo, np.isin(vm, metal_ids))
    body_bones = [b.name for b in arm.data.bones if b.use_deform and not b.name.startswith(("kilt_", "hair_"))]
    body_W = skin.skin(body_lo, arm, method=args.skin, S=S, allowed=body_bones,
                       overrides=[(head_mask(L, H), "head"), (crotch_mask, "hips")] +
                                 [(wrist_mask(L, s, beyond=0.03), "hand_" + s) for s in ("L", "R")],
                       rigid=rigid)
    for s in ("L", "R"):
        skin.skin(hands_lo[s], arm, method="sdf", allowed=["forearm_" + s, "hand_" + s],
                  overrides=[(wrist_mask(L, s), "hand_" + s)], smooth=2)
    kilt_bones = ["hips", "thigh_L", "thigh_R"] + [b.name for b in arm.data.bones if b.name.startswith("kilt_")]
    top = KILT_P["top_z"]

    def kilt_post(P, names, W):
        for t in ("thigh_L", "thigh_R"):
            W[:, names.index(t)] = 0.0
        W = kilt_angular_blend(P, names, W)
        W, _ = skin.top_k(W, 4)
        return skin.skirt_weights(P, names, W, top, KILT_P["hem_z"], share=0.5, seam=0.12)
    skin.skin(kilt_lo, arm, method="sdf", allowed=kilt_bones, power=3.0, post=kilt_post,
              overrides=[(lambda P: np.clip((P[:, 2] - (top - 0.06)) / 0.05, 0, 1), "hips")])
    hair_bones = ["head"] + [b.name for b in arm.data.bones if b.name.startswith("hair_")]
    nv = len(hair_lo.data.vertices)
    lid = np.empty(nv, np.float32)
    hair_lo.data.attributes["lock_id"].data.foreach_get("value", lid)
    tie_z = arm.data.bones["hair_1"].head_local[2]
    hb = arm.data.bones["hair_1"]
    tie = np.array(hb.head_local)

    def rigid_head(P, lid=lid):
        soft_cap = (lid < n_soft - 7).astype(float)                 # cap + face locks (not the tuft)
        near_tie = np.clip(1.0 - np.linalg.norm(P - tie, axis=1) / 0.035, 0, 1)
        above = np.clip((P[:, 2] - (tie_z - 0.005)) / 0.02, 0, 1) * (P[:, 1] < tie[1] + 0.01)
        return np.clip(np.maximum(np.maximum(soft_cap, near_tie), above), 0, 1)

    def hair_post(P, names, W):
        # the braid follows the chain only: no stray head weight far down the braid
        return W
    skin.skin(hair_lo, arm, method="sdf", allowed=hair_bones, power=3.0, overrides=[(rigid_head, "head")],
              post=hair_post)
    return body_W


# ============================================================================ build
def uv_overlap_faces(ob, freg=None, res=1024, min_dist=0.03):
    """Faces whose UVs land on the same texel as a face >= min_dist away in 3D (within the same region when freg is
    given -- regions are unpacked and overlap each other before packing). r2: the angle-based unwrap folded the
    shoulder-yoke / pauldron-top charts over the arm & neck skin -> the bake wrote skin into the yoke = the
    'torn shards' look (albedo confetti) the critic saw."""
    me = ob.data
    ls, lt, lv, uv, lf = pipeline.loop_arrays(ob)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    nf = len(ls)
    T = np.stack([ls, ls + 1, ls + 2], 1)
    U = uv[T]
    C = co[lv[T]].mean(1)
    bs = np.array([(a, b, 1 - a - b) for a in np.linspace(0.05, 0.9, 5) for b in np.linspace(0.05, 0.9 - a, 3)])
    groups = [np.arange(nf)] if freg is None else [np.nonzero(freg == r)[0] for r in np.unique(freg)]
    bad = np.zeros(nf, bool)
    for g in groups:
        if len(g) < 2:
            continue
        Ug = U[g]
        lo = Ug.reshape(-1, 2).min(0)
        span = max(float((Ug.reshape(-1, 2).max(0) - lo).max()), 1e-9)
        R = res if freg is None else 512
        px = np.einsum("sk,fkd->fsd", bs, (Ug - lo) / span)
        ij = np.clip((px * R).astype(np.int64), 0, R - 1)
        key = (ij[..., 1] * R + ij[..., 0]).reshape(-1)
        fid = np.repeat(g, len(bs))
        o = np.argsort(key, kind="stable")
        k2, f2 = key[o], fid[o]
        first = np.r_[True, k2[1:] != k2[:-1]]
        f0 = f2[first][np.cumsum(first) - 1]
        far = np.linalg.norm(C[f2] - C[f0], axis=1) > min_dist
        bad[f2[far]] = True
        bad[f0[far]] = True
    return bad


def fix_uv_overlaps(ob, freg, cfg):
    """Re-chart folded faces (+1 ring) of each region with smart project at that region's density."""
    isl, _ = pipeline.uv_islands(ob)
    ls = np.empty(len(ob.data.polygons), np.int32)
    ob.data.polygons.foreach_get("loop_start", ls)
    bad = uv_overlap_faces(ob, isl[ls])      # folds inside one chart (charts overlap each other before packing)
    if not bad.any():
        return 0
    me = ob.data
    ls, lt, lv, uv, lf = pipeline.loop_arrays(ob)
    T = lv[np.stack([ls, ls + 1, ls + 2], 1)]
    vb = np.zeros(len(me.vertices), bool)
    vb[T[bad].reshape(-1)] = True
    ring = vb[T].any(1)
    n = 0
    for r in np.unique(freg[ring]):
        m = ring & (freg == r)
        pipeline.smart_project_faces(ob, m, angle=60.0)
        pipeline.normalize_density(ob, m, cfg.get(int(r), {}).get("density", 1.0))
        n += int(m.sum())
    pipeline.log(f"{ob.name}: re-charted {n} folded faces ({int(bad.sum())} overlapping)")
    return n


def geom_qa(ob):
    """r2 geometry QA (critic r1: torn shards): loose components, boundary edges (holes), non-manifold edges,
    inconsistently wound edges (flipped normals), degenerate faces, signed volume (inverted = negative), and
    whether mesh.validate() had to repair anything."""
    me = ob.data
    ls = np.empty(len(me.polygons), np.int32)
    lt = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_start", ls)
    me.polygons.foreach_get("loop_total", lt)
    lv = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", lv)
    lf = np.repeat(np.arange(len(ls)), lt)
    nxt = np.arange(len(lv)) + 1
    last = np.zeros(len(lv), bool)
    last[ls + lt - 1] = True
    nxt[last] = ls[lf[last]]
    a, b = lv, lv[nxt]
    key = np.minimum(a, b).astype(np.int64) * (1 << 32) + np.maximum(a, b)
    u, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    fwd = np.bincount(inv, weights=(a < b).astype(float), minlength=len(u))
    manifold = cnt == 2
    flipped = int((manifold & ((fwd == 0) | (fwd == 2))).sum())
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    tri, quad = lt == 3, lt == 4          # (HI meshes are quads: fan them)
    T = lv[np.concatenate([np.stack([ls, ls + 1, ls + 2], 1)[tri | quad],
                           np.stack([ls, ls + 2, ls + 3], 1)[quad]])]
    P0, P1, P2 = co[T[:, 0]], co[T[:, 1]], co[T[:, 2]]
    area = 0.5 * np.linalg.norm(np.cross(P1 - P0, P2 - P0), axis=1)
    vol = float(np.einsum("ij,ij->i", P0, np.cross(P1, P2)).sum() / 6.0)
    # components over shared vertices
    E = np.stack([a, b], 1)
    lab = np.arange(len(me.vertices))
    for _ in range(4000):
        m = np.minimum(lab[E[:, 0]], lab[E[:, 1]])
        new = lab.copy()
        np.minimum.at(new, E[:, 0], m)
        np.minimum.at(new, E[:, 1], m)
        new = new[new]
        if np.array_equal(new, lab):
            break
        lab = new
    used = np.unique(lv)
    comps, ccnt = np.unique(lab[used], return_counts=True)
    me2 = me.copy()
    repaired = bool(me2.validate(verbose=False))
    bpy.data.meshes.remove(me2)
    r = dict(components=int(len(comps)), smallest_component_verts=int(ccnt.min()) if len(ccnt) else 0,
             boundary_edges=int((cnt == 1).sum()), nonmanifold_edges=int((cnt > 2).sum()), flipped_edges=flipped,
             degenerate_faces=int((area < 1e-10).sum()), signed_volume_m3=round(vol, 5), validate_repaired=repaired)
    pipeline.log(f"geom QA {ob.name}: " + json.dumps(r))
    return r


def drop_islands(ob, h, min_verts=64):
    """Delete loose mesh islands smaller than min_verts (scaled to the polygonize step h vs 3.6 mm): single-cell
    specks / internal bubbles that smooth-max cut corners leave behind (r2 QA: 'no floating geometry')."""
    import bmesh
    me = ob.data
    nv = len(me.vertices)
    e = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", e)
    E = e.reshape(-1, 2)
    lab = np.arange(nv)
    for _ in range(4000):
        m = np.minimum(lab[E[:, 0]], lab[E[:, 1]])
        new = lab.copy()
        np.minimum.at(new, E[:, 0], m)
        np.minimum.at(new, E[:, 1], m)
        new = new[new]
        if np.array_equal(new, lab):
            break
        lab = new
    u, inv, cnt = np.unique(lab, return_inverse=True, return_counts=True)
    thr = max(8, int(min_verts * (0.0036 / h) ** 2))
    kill = cnt[inv] < thr
    n_isl = int((cnt < thr).sum())
    if n_isl:
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(kill)[0]], context="VERTS")
        bm.to_mesh(me)
        bm.free()
        me.update()
    pipeline.log(f"{ob.name}: dropped {n_isl} islands < {thr} verts ({int(kill.sum())} verts); "
                 f"{len(u) - n_isl} components kept")
    return n_isl


def build(args):
    T0 = time.time()
    fast = args.fast
    res = 1024 if fast else 2048
    h_body, h_head, h_hand, h_kilt = (0.004, 0.0016, 0.0012, 0.003) if fast else (0.0021, 0.0009, 0.0007, 0.0016)
    h_hair = 0.0018 if fast else 0.001
    meshutil.clear_scene()
    device = pipeline.setup_cycles(args.device)
    L = rig.landmarks(SERA)
    report = {"asset": ASSET, "device": device, "fast": fast, "res": res, "parts": {}}

    t = time.time()
    S, info = body_sculpt(L)
    H = info["head"]["H"]
    Sk, kinfo = kilt_parts(L)
    Sh = {s: hand_sculpt(L, s)[0] for s in ("L", "R")}
    Sm_hi, Sm_lo, hair_meta, braid_C, n_soft = hair_sculpts(S, L, H)
    pipeline.log(f"sculpts ready {time.time()-t:.1f}s ({len(S.ops)} body ops)")

    L["hair_chain_pts"] = hair_chain_points(braid_C)
    L["kilt_chain_pts"] = kilt_chain_points()
    arm = rig.build_armature(L, ASSET, hair_chain=HAIR_CHAIN, kilt_chain=KILT_CHAIN)

    t = time.time()
    if args.stage in ("skin", "uv"):
        body_hi = head_hi = kilt_hi = hair_hi = None
        hands_hi = {"L": None, "R": None}
    else:
        body_hi = pipeline.sculpt_mesh(S, "body_hi", h_body, drop_box=HEAD_BOX)
        drop_islands(body_hi, h_body)
        head_hi = pipeline.sculpt_mesh(S, "head_hi", h_head, HEAD_BOX[0] - 0.012, HEAD_BOX[1] + 0.012, keep_box=HEAD_BOX)
        hands_hi = {}
        for s in ("L", "R"):
            w = L["wrist_" + s]
            hands_hi[s] = pipeline.sculpt_mesh(Sh[s], "hand_hi_" + s, h_hand, w - 0.17, w + 0.17)
        kilt_hi = pipeline.sculpt_mesh(Sk, "kilt_hi", h_kilt)
        hair_hi = pipeline.sculpt_mesh(Sm_hi, "hair_hi", h_hair)
        hair_attrs(hair_hi, hair_meta, uv=True)
    pipeline.log(f"HI meshes {time.time()-t:.1f}s")

    t = time.time()
    hb0, hb1 = HEAD_BOX

    def in_head(P):
        return np.all((P >= hb0) & (P <= hb1), axis=1)
    h_lo = 0.0030 if not fast else 0.0045          # r5: 3.6 -> 3.0 mm (eye/lip edges on the game mesh)
    body_lo = pipeline.lowpoly(S, "body_lo", h_lo, args.body_tris, regions=[(in_head, args.head_tris)],
                               clean=lambda o: report.__setitem__("islands_dropped", drop_islands(o, h_lo)))
    hands_lo = {}
    for s in ("L", "R"):
        w = L["wrist_" + s]
        hands_lo[s] = pipeline.lowpoly(Sh[s], "hand_lo_" + s, 0.0017, args.hand_tris, w - 0.17, w + 0.17,
                                       symmetry=False)
    kilt_lo = pipeline.lowpoly(Sk, "kilt_lo", 0.0026, args.kilt_tris, symmetry=False)
    hair_lo = pipeline.lowpoly(Sm_lo, "hair_lo", 0.0024, args.hair_tris)
    hair_attrs(hair_lo, hair_meta)
    los = [body_lo, hands_lo["L"], hands_lo["R"], kilt_lo, hair_lo]
    his = [body_hi, head_hi, hands_hi["L"], hands_hi["R"], kilt_hi, hair_hi]
    for o in los:
        drop_islands(o, 0.0036, min_verts=24)     # post-decimation specks (kilt/hair had 3-vert stray tris)
        o.data.validate(verbose=False)
        report["parts"][o.name] = meshutil.tri_count(o)
    report["geom_qa"] = {o.name: geom_qa(o) for o in los + ([body_hi] if body_hi is not None else [])}
    report["tris_total"] = int(sum(report["parts"].values()))
    pipeline.log(f"LO meshes {time.time()-t:.1f}s tris={report['parts']} total={report['tris_total']}")

    t = time.time()
    body_W = skin_all(args, arm, L, H, S, body_lo, hands_lo, kilt_lo, hair_lo, n_soft)
    pipeline.log(f"skinning {time.time()-t:.1f}s")
    if args.stage == "skin":
        for o in los:
            pipeline.strip_for_export(o)
        body = meshutil.join(los, ASSET + "_mesh")
        skin.debug_dominant(body)
        qa = skin.stretch_report(body, arm)
        pipeline.log("stretch QA: " + json.dumps(qa))
        pipeline.export_glb(args.out or os.path.join(ROOT, "progress", "tmp", "seraphine_skin_test.glb"), [arm, body],
                            scene_name=ASSET)
        return

    # ---------------------------------------------------------------- UV atlas
    t = time.time()
    names, W = body_W
    vdom = np.argmax(W, axis=1)
    me = body_lo.data
    ls = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_start", ls)
    lv = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", lv)
    fl = np.stack([vdom[lv[ls + k]] for k in range(3)], axis=1)
    freg = np.where(fl[:, 1] == fl[:, 2], fl[:, 1], fl[:, 0])
    freg = pipeline.clean_labels(freg, pipeline.face_adjacency(body_lo), iters=3)
    cfg = uv_regions(arm, names)
    hid = names.index("head")
    Cf = pipeline.face_centers(body_lo)
    face_id = len(names)
    freg = np.where((freg == hid) & (Cf[:, 1] < H(0, -0.012, 0)[1]) & (Cf[:, 2] > H(0, 0, -0.16)[2]), face_id, freg)
    freg = pipeline.clean_labels(freg, pipeline.face_adjacency(body_lo), iters=2)
    cfg[face_id] = dict(axis=None, ref=None, density=FACE_DENSITY)
    cfg[hid].update(density=1.0, ref=V(0, 1, 0), halves=False)
    pipeline.region_unwrap(body_lo, freg, cfg)
    report["uv_refolded"] = sum(fix_uv_overlaps(body_lo, freg, cfg) for _ in range(3))
    for s in ("L", "R"):
        o = hands_lo[s]
        allf = np.ones(len(o.data.polygons), bool)
        pipeline.smart_project_faces(o, allf, angle=66.0)
        pipeline.normalize_density(o, allf, 1.3)
    allf = np.ones(len(kilt_lo.data.polygons), bool)
    pipeline.smart_project_faces(kilt_lo, allf, angle=70.0)
    pipeline.normalize_density(kilt_lo, allf, 0.9)
    allf = np.ones(len(hair_lo.data.polygons), bool)
    pipeline.smart_project_faces(hair_lo, allf, angle=78.0)
    pipeline.normalize_density(hair_lo, allf, 0.85)
    fill = pipeline.pack_atlas_shape(los, margin_px=6 if not fast else 4, res=res)
    report["uv_fill"] = fill
    report["uv_overlap_after_pack"] = int(uv_overlap_faces(body_lo).sum())
    pipeline.log(f"UV overlap after pack (body_lo faces): {report['uv_overlap_after_pack']}")
    if report["uv_overlap_after_pack"]:
        bad = uv_overlap_faces(body_lo)
        cc = np.round(pipeline.face_centers(body_lo)[bad] / 0.05).astype(int)
        u, c = np.unique(cc, axis=0, return_counts=True)
        pipeline.log("  overlap clusters: " + ", ".join(f"{(u[i] * 0.05).round(2).tolist()}x{c[i]}"
                                                         for i in np.argsort(-c)[:10]))
    if args.stage == "uv":
        isl, _ = pipeline.uv_islands(body_lo)
        ls_ = np.empty(len(body_lo.data.polygons), np.int32)
        body_lo.data.polygons.foreach_get("loop_start", ls_)
        pipeline.log(f"  post-pack intra-island folds: {int(uv_overlap_faces(body_lo, isl[ls_]).sum())}; "
                     f"global @2048: {int(uv_overlap_faces(body_lo, res=2048).sum())}; "
                     f"@4096: {int(uv_overlap_faces(body_lo, res=4096).sum())}")
    if args.stage == "uv":          # r2 QA stage: LO + skin + UV atlas only (no HI / bake / export)
        return
    pipeline.log(f"UV atlas {time.time()-t:.1f}s")

    # ---------------------------------------------------------------- paint
    t = time.time()
    extra = dict(eyes=info["head"]["eyes"], eye_r=info["head"]["eye_r"], z_knee=L["knee_L"][2],
                 z_chest=L["chest"][2], hair_band_z=H(0, 0, 0.07)[2], iris_deg=36.0, pupil_deg=13.0)
    for o, Sx in ((body_hi, S), (head_hi, S), (hands_hi["L"], Sh["L"]), (hands_hi["R"], Sh["R"]), (kilt_hi, Sk)):
        shaders.assign_bake_materials(o, Sx.materials, kinds=KINDS)
        shaders.paint_mesh(o, Sx.materials, L, PAL, extra, painters=PAINTERS)
    shaders.assign_bake_materials(hair_hi, HAIR_MATS, kinds=KINDS)
    shaders.paint_mesh(hair_hi, HAIR_MATS, L, PAL, extra, painters=PAINTERS)
    pipeline.log(f"painting {time.time()-t:.1f}s")

    t = time.time()
    jobs = [(body_lo, [body_hi, head_hi], 0.012, 0.03),
            (hands_lo["L"], [hands_hi["L"]], 0.006, 0.014),
            (hands_lo["R"], [hands_hi["R"]], 0.006, 0.014),
            (kilt_lo, [kilt_hi], 0.005, 0.012),
            (hair_lo, [hair_hi], 0.006, 0.016)]
    B = pipeline.Baker(res, jobs, shaders.set_pass, los, his)
    spp = dict(albedo=4, prm=2, ao=32 if fast else 64, normal=4 if fast else 8)
    maps = B.run(passes=[("albedo", "EMIT", spp["albedo"]), ("prm", "EMIT", spp["prm"]),
                         ("ao", "EMIT", spp["ao"]), ("normal", "NORMAL", spp["normal"])])
    pipeline.log(f"bake total {time.time()-t:.1f}s")
    tex = composite_maps(maps, res)
    report["textures"] = {k: [res, res] for k in tex}

    mat = pipeline.final_material("M_" + ASSET, tex["albedo"], tex["normal"], tex["orm"])
    for o in los:
        o.data.materials.clear()
        o.data.materials.append(mat)
        pipeline.strip_for_export(o)
    for o in his:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.view_layer.update()
    body = meshutil.join(los, ASSET + "_mesh")
    body.data.polygons.foreach_set("material_index", np.zeros(len(body.data.polygons), np.int32))
    meshutil.select_only([body])
    report["tris_total"] = meshutil.tri_count(body)
    qa = skin.stretch_report(body, arm)
    report["stretch_qa"] = qa
    pipeline.log("stretch QA: " + ", ".join(f"{k}: bad {v['bad']} soft {v['soft']}" for k, v in qa.items()))
    out = os.path.join(OUT_MODELS, ASSET + ".glb")
    pipeline.export_glb(out, [arm, body], scene_name=ASSET)
    report["glb"] = out
    report["glb_mb"] = os.path.getsize(out) / 1e6
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "seraphine_report.json"), report)
    pipeline.log(f"DONE {ASSET} in {report['seconds']:.0f}s -> {out} ({report['glb_mb']:.1f} MB, "
                 f"{report['tris_total']} tris)")
    if not args.no_weapon:
        import build_weapon_dawn_dusk
        importlib.reload(build_weapon_dawn_dusk)
        build_weapon_dawn_dusk.build(args)


def composite_maps(maps, res):
    alb = maps["albedo"]
    cov = alb[..., 3] > 0.5
    ao = maps["ao"]
    ao_s = np.clip(ao[..., 0], 0, 1)
    ao_l = np.clip(ao[..., 1], 0, 1)
    prm = maps["prm"]
    nrm = maps["normal"]
    rgb = alb[..., :3].copy()
    occl = np.clip(1.0 - 0.75 * (1 - ao_s) - 0.45 * (1 - ao_l), 0, 1)[..., None]
    tint = np.array([0.52, 0.30, 0.26])
    rgb = rgb * (tint + (1 - tint) * occl)
    orm = np.stack([np.clip(0.35 + 0.65 * ao_l * (0.5 + 0.5 * ao_s), 0, 1), np.clip(prm[..., 0], 0.04, 1),
                    np.clip(prm[..., 1], 0, 1)], axis=-1)
    n3 = nrm[..., :3]
    rgb = pipeline.dilate(rgb, cov, 16)
    orm = pipeline.dilate(orm, cov, 16)
    n3 = pipeline.dilate(n3, cov, 16)
    tex = {}
    tex["albedo"] = pipeline.save_png(rgb, os.path.join(OUT_TEX, "seraphine_albedo.png"), "seraphine_albedo", "sRGB",
                                      linear_to_srgb=True)
    tex["orm"] = pipeline.save_png(orm, os.path.join(OUT_TEX, "seraphine_orm.png"), "seraphine_orm", "Non-Color")
    tex["normal"] = pipeline.save_png(n3, os.path.join(OUT_TEX, "seraphine_normal.png"), "seraphine_normal",
                                      "Non-Color")
    return tex


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", default=None)
    ap.add_argument("--h", type=float, default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--no-weapon", action="store_true")
    ap.add_argument("--stage", default="all")
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--skin", default="sdf")
    ap.add_argument("--body-tris", type=int, default=17600)     # r5: +2000 with the head region (9000 incl.)
    ap.add_argument("--head-tris", type=int, default=9000)
    ap.add_argument("--hand-tris", type=int, default=1150)
    ap.add_argument("--kilt-tris", type=int, default=3000)
    ap.add_argument("--hair-tris", type=int, default=6800)
    ap.add_argument("--save-blend", action="store_true")
    return ap.parse_args(argv)


if __name__ == "__main__":
    a = parse()
    if a.preview:
        preview_main(a)
    else:
        build(a)
