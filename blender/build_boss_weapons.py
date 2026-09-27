"""Boss weapons: Morvane's serpent great-axe + Varkhul's flail (haft + spiked ball; the chain is built at runtime).

Usage: "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_boss_weapons.py -- [--fast] [--only axe,flail,ball]
Outputs public/assets/models/boss_morvane_axe.glb, boss_varkhul_flail.glb, boss_varkhul_ball.glb (+ textures
public/assets/textures/boss_*). Baked with build_weapon_sword_bone.bake_weapon (imported, not edited).
Frame (all): main-hand grip at the origin, haft along +Z (Blender) = +Y glTF, edge toward +X, flat facing +-Y.
Sizes are at the 2.0 m reference rig (the game scales the bosses ×1.5 / ×1.3, the weapon rides the hand socket).

Axe (~1.45 m ref → ~2.2 m in game): blackened oak haft wrapped by a bronze serpent whose head bites the socket,
leather grips at both hands (off hand −0.32), a colossal bearded crescent blade (dark green-black steel, bright
honed edge, raised fuller band, verdigris in the cavities), a hooked back-fang, a top spike and a bronze skull pommel.
Flail: iron-shod haft with brass bands, a ring eye at the top (head_tip = chain anchor). Ball: a flanged spiked iron
morning-star head with a ring (ring_tip at +Z = chain end).
"""
import os
import sys
import math
import argparse

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import importlib

import build_weapon_sword_bone as W
importlib.reload(W)
from lib import meshutil, shaders
from lib.sdf import (V, norm, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff, RoundCone,
                     RoundBox, Torus, Slab, Displace)

AXE_Z = 0.98
TOP = 1.3
BUTT = -0.42


def cyl_y(c, r, half=0.1):
    return Capsule(V(c[0], -half, c[2]), V(c[0], half, c[2]), r)


def axe_sculpt():
    S = Sculpt(materials=W.MATS, default_mat="wood")
    S.add(RoundCone(V(0, 0, BUTT + 0.05), V(0, 0, AXE_Z - 0.02), 0.024, 0.021), 0.0, mat="wood")
    # skull-ish pommel (bronze) + butt spike
    S.add(Ellipsoid(V(0, 0, BUTT + 0.02), V(0.036, 0.034, 0.042)), 0.006, mat="bronze")
    S.add(RoundCone(V(0, 0, BUTT - 0.01), V(0, 0, BUTT - 0.09), 0.02, 0.003), 0.004, mat="iron")
    for sy in (1, -1):
        S.sub(Sphere(V(0.03, sy * 0.013, BUTT + 0.03), 0.009), 0.003, mat="bronze")          # eye sockets
    # grips
    for zc in (0.0, -0.32):
        S.add(RoundCone(V(0, 0, zc - 0.08), V(0, 0, zc + 0.08), 0.0255, 0.0255), 0.003, mat="leather")
        for dz in (-0.085, 0.085):
            S.add(Torus(V(0, 0, zc + dz), 0.025, 0.006), 0.002, mat="bronze")
    # bronze serpent coiling up the haft between the grips and the head
    pts = []
    for i in range(22):
        t = i / 21
        a = t * math.pi * 5.0
        pts.append(V(math.cos(a) * 0.03, math.sin(a) * 0.03, 0.12 + t * (AXE_Z - 0.3)))
    S.add(Displace(Chain(pts, [0.009 + 0.004 * math.sin(math.pi * i / 21) for i in range(22)]), 0.0008, 120.0, 1, seed=3),
          0.004, mat="bronze")
    hc = V(0.034, 0, AXE_Z - 0.15)
    S.add(Ellipsoid(hc, V(0.028, 0.02, 0.022)), 0.005, mat="bronze")                          # serpent head
    S.add(RoundCone(hc, hc + V(0.02, 0, 0.03), 0.016, 0.006), 0.004, mat="bronze")
    # socket + langets
    S.add(RoundCone(V(0, 0, AXE_Z - 0.16), V(0, 0, AXE_Z + 0.2), 0.032, 0.028), 0.004, mat="iron")
    for z in (AXE_Z - 0.15, AXE_Z + 0.19):
        S.add(Torus(V(0, 0, z), 0.033, 0.007), 0.002, mat="bronze")
    # colossal bearded crescent blade in the XZ plane (lens thickness toward the edge)
    shape = Inter(cyl_y(V(-0.1, 0, AXE_Z), 0.42), HalfSpace(V(0.016, 0, 0), V(-1, 0, 0)), k=0.004)
    shape = Diff(shape, Union(cyl_y(V(0.12, 0, AXE_Z + 0.5), 0.28), cyl_y(V(0.16, 0, AXE_Z - 0.52), 0.27)), k=0.008)
    thick = Inter(HalfSpace(V(0.31, 0.0, 0), norm(V(0.06, 1, 0))), HalfSpace(V(0.31, 0.0, 0), norm(V(0.06, -1, 0))))
    blade = Inter(shape, Union(thick, Slab(V(0, 0, 0), V(0, 1, 0), 0.0035), k=0.002), Slab(V(0, 0, 0), V(0, 1, 0), 0.016))
    S.add(blade, 0.004, mat="steel")
    for sy in (1, -1):
        S.add(Inter(Diff(cyl_y(V(-0.1, 0, AXE_Z), 0.34), cyl_y(V(-0.1, 0, AXE_Z), 0.32)), shape,
                    Slab(V(0, sy * 0.008, 0), V(0, 1, 0), 0.005), k=0.002), 0.003, mat="steel")
        S.add(Inter(Diff(cyl_y(V(-0.1, 0, AXE_Z), 0.25), cyl_y(V(-0.1, 0, AXE_Z), 0.2)), shape,
                    Slab(V(0, sy * 0.009, 0), V(0, 1, 0), 0.004), k=0.002), 0.003, mat="bronze")   # etched gold band
        for dz in (-0.1, 0.0, 0.1):
            S.add(Sphere(V(0.06, sy * 0.013, AXE_Z + dz), 0.009), 0.002, mat="bronze")
        S.sub(Inter(Sphere(V(0.2, 0, AXE_Z + 0.02), 0.03), Slab(V(0, sy * 0.012, 0), V(0, 1, 0), 0.006)), 0.003,
              mat="steel")                                                                         # serpent-eye piercing
    # hooked back fang
    pts = [V(-0.03, 0, AXE_Z + 0.02), V(-0.12, 0, AXE_Z + 0.0), V(-0.2, 0, AXE_Z - 0.05), V(-0.24, 0, AXE_Z - 0.13)]
    S.add(Chain(pts, [0.026, 0.02, 0.012, 0.004], squash=(0.45, 1.0), ref=(0, 1, 0)), 0.006, mat="steel")
    z0 = AXE_Z + 0.19
    S.add(RoundCone(V(0, 0, z0), V(0, 0, TOP), 0.03, 0.003, squash=(0.42, 1.0), ref=(0, 1, 0)), 0.006, mat="steel")
    S.add(Ellipsoid(V(0, 0, z0 + 0.01), V(0.04, 0.026, 0.028)), 0.006, mat="bronze")
    return S


def flail_sculpt():
    S = Sculpt(materials=W.MATS, default_mat="wood")
    S.add(RoundCone(V(0, 0, -0.2), V(0, 0, 0.5), 0.024, 0.022), 0.0, mat="wood")
    S.add(RoundCone(V(0, 0, -0.26), V(0, 0, -0.18), 0.03, 0.026), 0.004, mat="iron")
    S.add(Ellipsoid(V(0, 0, -0.28), V(0.032, 0.032, 0.026)), 0.004, mat="bronze")
    S.add(RoundCone(V(0, 0, -0.1), V(0, 0, 0.1), 0.026, 0.026), 0.003, mat="leather")
    for z in (-0.11, 0.11, 0.3, 0.46):
        S.add(Torus(V(0, 0, z), 0.026, 0.0065), 0.002, mat="bronze")
    for a in range(4):                                                                      # iron langets
        d = V(math.cos(a * math.pi / 2), math.sin(a * math.pi / 2), 0)
        S.add(RoundBox(d * 0.022 + V(0, 0, 0.36), V(0.006, 0.006, 0.12), r=0.003), 0.003, mat="iron")
    S.add(RoundCone(V(0, 0, 0.48), V(0, 0, 0.55), 0.03, 0.02), 0.004, mat="iron")
    S.add(Torus(V(0, 0, 0.585), 0.024, 0.008, M=SWAP_XZ), 0.003, mat="iron")
    return S


SWAP_XZ = [[0, 0, 1], [0, 1, 0], [1, 0, 0]]


def ball_sculpt():
    S = Sculpt(materials=W.MATS, default_mat="iron")
    c = V(0, 0, -0.17)
    S.add(Sphere(c, 0.12), 0.0, mat="iron")
    for sy in (1, -1):                                                                      # welded flange bands
        S.add(Inter(Sphere(c, 0.128), Slab(c, V(0, 1, 0.3 * sy), 0.01)), 0.004, mat="bronze")
    phi = (1 + 5 ** 0.5) / 2
    dirs = []
    for i in range(18):
        z = 1 - 2 * (i + 0.5) / 18
        r = math.sqrt(1 - z * z)
        a = 2 * math.pi * i / phi
        dirs.append(norm(V(math.cos(a) * r, math.sin(a) * r, z)))
    for d in dirs:
        if d[2] > 0.85:
            continue
        S.add(RoundCone(c + d * 0.1, c + d * 0.2, 0.03, 0.003), 0.006, mat="steel")
    S.add(RoundCone(c + V(0, 0, 0.1), V(0, 0, -0.03), 0.028, 0.02), 0.004, mat="iron")
    S.add(Torus(V(0, 0, -0.01), 0.022, 0.008, M=SWAP_XZ), 0.003, mat="iron")
    return S


PAL_AXE = dict(W.PAL, steel=shaders.srgb(96, 108, 102), steel_rust=shaders.srgb(56, 108, 78), rust_amt=0.4,
               wood=shaders.srgb(38, 30, 26), leather=shaders.srgb(56, 40, 30), bronze=shaders.srgb(182, 140, 64),
               bronze_patina=shaders.srgb(60, 96, 70), iron=shaders.srgb(72, 76, 74))
PAL_FLAIL = dict(W.PAL, steel=shaders.srgb(170, 172, 178), steel_rust=shaders.srgb(110, 66, 36), rust_amt=0.45,
                 wood=shaders.srgb(62, 42, 30), bronze=shaders.srgb(196, 150, 70), iron=shaders.srgb(92, 92, 96))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--only", default="axe,flail,ball")
    a = ap.parse_args(argv)
    only = a.only.split(",")
    hh = 0.0009 if a.fast else 0.0006
    if "axe" in only:
        meshutil.clear_scene()
        W.bake_weapon(axe_sculpt(), "boss_morvane_axe", V(-0.32, -0.05, BUTT - 0.12), V(0.36, 0.05, TOP + 0.02), 3600,
                      PAL_AXE, {"grip_main": V(0, 0, 0), "grip_offhand": V(0, 0, -0.32), "head_tip": V(0.3, 0, AXE_Z),
                                "blade_tip": V(0, 0, TOP)}, fast=a.fast, h_hi=hh, density=1.0)
    if "flail" in only:
        meshutil.clear_scene()
        W.bake_weapon(flail_sculpt(), "boss_varkhul_flail", V(-0.06, -0.06, -0.32), V(0.06, 0.06, 0.63), 1400,
                      PAL_FLAIL, {"grip_main": V(0, 0, 0), "head_tip": V(0, 0, 0.6)}, fast=a.fast, h_hi=hh, density=1.0)
    if "ball" in only:
        meshutil.clear_scene()
        W.bake_weapon(ball_sculpt(), "boss_varkhul_ball", V(-0.24, -0.24, -0.4), V(0.24, 0.24, 0.02), 1800,
                      PAL_FLAIL, {"ring_tip": V(0, 0, 0.0), "centre": V(0, 0, -0.17)}, fast=a.fast, h_hi=hh,
                      density=1.0)


if __name__ == "__main__":
    main()
