"""Viper Maiden weapon: a segmented whip-spear (weapon_whip_spear.glb), baked with build_weapon_sword_bone.bake_weapon.

Usage: "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_weapon_whip_spear.py -- [--fast]
Frame: grip at the origin, shaft along +Z (Blender) = +Y glTF, blade flat facing +-Y, edges +-X.
Nodes: grip_main (origin), blade_tip (+1.52). Overall ~2.1 m: rattle butt -0.58 .. blade tip +1.52.
Design: black-lacquered shaft with emerald cord wraps and bone rings, a snake-tail rattle butt of stacked bone
beads; above the shaft a SEGMENTED whip section -- seven bone vertebra links on iron ring joints in a gentle S (it
reads as the flexible whip-spear, rigid in-game) -- and a wavy serpent (kris) blade in bright steel with a dark
mid-rib, rising out of a bone snake-head socket with two down-curved fangs.
"""
import os
import sys
import math
import argparse

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import importlib
import numpy as np

import build_weapon_sword_bone as W
importlib.reload(W)
from lib import meshutil, shaders
from lib.sdf import (V, norm, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff, RoundCone,
                     RoundBox, Torus, Slab, Displace)

BUTT = -0.58
SHAFT_TOP = 0.74
SEG_TOP = 1.12
TIP = 1.52
MATS = W.MATS + ["bone", "lacquer"]


def spear_sculpt():
    S = Sculpt(materials=MATS, default_mat="lacquer")
    S.add(RoundCone(V(0, 0, BUTT + 0.06), V(0, 0, SHAFT_TOP), 0.0165, 0.015), 0.0, mat="lacquer")
    # grip: emerald cord wrap between two bone rings
    S.add(RoundCone(V(0, 0, -0.12), V(0, 0, 0.14), 0.018, 0.018), 0.002, mat="cloth")
    for i in range(12):
        S.add(Torus(V(0, 0, -0.11 + i * 0.021), 0.0182, 0.0032), 0.0015, mat="cloth")
    for z in (-0.14, 0.16, 0.5, SHAFT_TOP - 0.02):
        S.add(Torus(V(0, 0, z), 0.0175, 0.005), 0.002, mat="bone")
    # rattle butt: stacked bone beads tapering to a point
    for j in range(5):
        z = BUTT + 0.07 - j * 0.028
        S.add(Ellipsoid(V(0, 0, z), V(0.024 - 0.003 * j, 0.02 - 0.0025 * j, 0.016)), 0.004, mat="bone")
    S.add(RoundCone(V(0, 0, BUTT - 0.06), V(0, 0, BUTT - 0.1), 0.01, 0.002), 0.004, mat="bone")
    # segmented whip section: vertebra links on iron joints along a gentle S curve in the XZ plane
    n = 7
    pts = [V(0.022 * math.sin(i / n * 2 * math.pi), 0, SHAFT_TOP + (SEG_TOP - SHAFT_TOP) * i / n) for i in range(n + 1)]
    for i in range(n):
        a, b = pts[i], pts[i + 1]
        m = (a + b) / 2
        d = norm(b - a)
        S.add(RoundCone(a + d * 0.012, b - d * 0.012, 0.02, 0.017), 0.004, mat="bone")               # vertebra body
        side = norm(np.cross(d, V(0, 1, 0)))
        for sx in (1, -1):                                                                        # lateral spurs
            S.add(RoundCone(m, m + side * sx * 0.032 - d * 0.01, 0.009, 0.003), 0.004, mat="bone")
        S.sub(Torus(m, 0.021, 0.0028), 0.002)                                                     # carved groove
        S.add(Torus(a, 0.017, 0.0055), 0.003, mat="iron")                                         # joint ring
    S.add(Torus(pts[-1], 0.018, 0.006), 0.003, mat="iron")
    # snake-head socket + fangs
    h0 = pts[-1] + V(0, 0, 0.035)
    S.add(Ellipsoid(h0, V(0.036, 0.026, 0.045)), 0.01, mat="bone")
    S.add(Ellipsoid(h0 + V(0, 0, 0.04), V(0.026, 0.02, 0.03)), 0.01, mat="bone")
    for sx in (1, -1):
        S.add(Chain([h0 + V(sx * 0.026, 0, 0.03), h0 + V(sx * 0.05, 0, 0.0), h0 + V(sx * 0.052, 0, -0.045)],
                    [0.008, 0.006, 0.0015]), 0.004, mat="bone")
        S.add(Sphere(h0 + V(sx * 0.022, -0.02, 0.02), 0.006), 0.002, mat="iron")                  # eye rivets
    # wavy kris blade (flat in XZ): a Chain of lens sections along a sine centreline, fuller groove
    z0 = h0[2] + 0.05
    L = TIP - z0
    bp = []
    br = []
    for i in range(13):
        f = i / 12
        bp.append(V(0.018 * math.sin(f * 3 * math.pi) * (1 - f), 0, z0 + L * f))
        br.append(0.032 * (1 - f) ** 0.8 + 0.002)
    S.add(Chain(bp, br, squash=(0.16, 1.0), ref=(0, 1, 0)), 0.004, mat="steel")
    S.add(Chain(bp[:9], [r * 0.3 for r in br[:9]], squash=(0.5, 1.0), ref=(0, 1, 0)), 0.003, mat="iron")  # dark mid-rib
    return S


PAL = dict(W.PAL, steel=shaders.srgb(196, 200, 204), rust_amt=0.15, cloth=shaders.srgb(20, 118, 66),
           iron=shaders.srgb(96, 96, 100), bone=shaders.srgb(228, 214, 178), bone_dark=shaders.srgb(110, 92, 64),
           lacquer=shaders.srgb(20, 22, 22))


def p_lacquer(c, pal):
    n1 = c.noise(30.0, 2, 701)
    rgb = np.tile(pal["lacquer"], (c.n, 1)) * (0.9 + 0.2 * n1)[:, None]
    rgb = shaders.mix(rgb, shaders.srgb(80, 84, 80), 0.35 * c.ridge)
    return shaders.out(c.n, rgb, np.clip(0.3 + 0.1 * n1, 0.2, 0.6), 0.0)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    a = ap.parse_args(argv)
    import build_enemy_marauder as BM
    meshutil.clear_scene()
    S = spear_sculpt()
    W.bake_weapon(S, "weapon_whip_spear", V(-0.09, -0.05, BUTT - 0.12), V(0.09, 0.05, TIP + 0.02), 2400, PAL,
                  {"grip_main": V(0, 0, 0), "blade_tip": V(0, 0, TIP)}, fast=a.fast,
                  painters={"bone": BM.p_bone, "lacquer": p_lacquer}, h_hi=0.0008 if a.fast else 0.0005,
                  h_lo=0.0014, density=1.2)


if __name__ == "__main__":
    main()
