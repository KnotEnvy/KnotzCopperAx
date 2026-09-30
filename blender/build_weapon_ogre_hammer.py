"""Ogre Brute weapon: a giant stone-and-iron maul (weapon_ogre_hammer.glb), baked with build_weapon_sword_bone.bake_weapon.

Usage: "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_weapon_ogre_hammer.py -- [--fast]
Frame (FULL game scale, the ogre GLB is exported x1.42): grip at the origin, haft along +Z (Blender) = +Y glTF, striking
faces toward +-X (edge direction), flat +-Y. Haft radius 5.1 cm = the ogre fist (GRIP_R 0.036 x 1.42).
Nodes: grip_main (origin), head_tip (+X striking face centre), blade_tip (top spike point). Overall ~1.6 m:
butt -0.36 .. spike +1.28.
Design: a rough-hewn granite block (chipped corners, fbm-knapped faces) lashed to a gnarled oak haft by two broad
riveted iron straps, iron face-plates bolted on both striking faces, an iron socket collar + stubby top spike,
rawhide grip wrap with a rope binding, heavy iron butt knob with a ring.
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
                     RoundBox, Torus, Slab, Displace, Offset, Shell)

HEAD_Z = 0.96
BUTT = -0.36
TOP = 1.28
HX, HY, HZ = 0.27, 0.17, 0.19          # stone half extents
MATS = W.MATS + ["stone"]


def hammer_sculpt():
    S = Sculpt(materials=MATS, default_mat="wood")
    # gnarled haft (slight taper, knots)
    S.add(Displace(RoundCone(V(0, 0, BUTT + 0.05), V(0, 0, HEAD_Z), 0.054, 0.047), 0.003, 9.0, 2, seed=3), 0.0,
          mat="wood")
    for z, sx in ((0.3, 1), (0.52, -1), (0.7, 1)):
        S.add(Ellipsoid(V(sx * 0.04, 0.01, z), V(0.022, 0.02, 0.03)), 0.02, mat="wood")
    # rawhide grip + rope binding + butt knob
    S.add(RoundCone(V(0, 0, -0.2), V(0, 0, 0.2), 0.056, 0.056), 0.004, mat="leather")
    for i in range(6):
        z = -0.18 + i * 0.072
        S.add(Torus(V(0, 0, z), 0.057, 0.006), 0.003, mat="cloth")
    S.add(Ellipsoid(V(0, 0, BUTT + 0.06), V(0.075, 0.075, 0.07)), 0.01, mat="iron")
    S.add(Torus(V(0, 0, BUTT + 0.1), 0.06, 0.01), 0.004, mat="iron")
    S.add(Torus(V(0, 0, BUTT - 0.0), 0.035, 0.009, np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)), 0.004,
          mat="iron")
    # stone head: knapped block with chipped corners
    blk = RoundBox(V(0, 0, HEAD_Z), V(HX, HY, HZ), r=0.035)
    chips = Union(*[Sphere(V(sx * HX, sy * HY, HEAD_Z + sz * HZ), 0.075) for sx, sy, sz in
                    ((1, 1, 1), (-1, -1, 1), (1, -1, -1), (-1, 1, -1), (-1, 1, 1))], k=0.02)
    stone = Diff(Displace(blk, 0.012, 7.0, 3, seed=11), chips, k=0.02)
    S.add(stone, 0.0, mat="stone")
    for sx in (1, -1):                                          # knapped facets on the striking faces
        for dz, dy in ((0.07, 0.06), (-0.08, -0.05)):
            S.sub(Sphere(V(sx * (HX + 0.16), dy, HEAD_Z + dz), 0.19), 0.01, mat="stone")
    # iron straps round the block (perpendicular to X) with rivets
    for x in (-0.12, 0.12):
        band = Inter(Diff(Offset(blk, 0.016), Offset(blk, -0.01)), Slab(V(x, 0, 0), V(1, 0, 0), 0.032), k=0.003)
        S.add(band, 0.003, mat="iron")
        for (y, z) in ((HY + 0.014, HEAD_Z + 0.1), (HY + 0.014, HEAD_Z - 0.1), (-HY - 0.014, HEAD_Z + 0.1),
                       (-HY - 0.014, HEAD_Z - 0.1)):
            S.add(Sphere(V(x, y, z), 0.011), 0.002, mat="iron")
    # iron face plates on both striking faces (rim frame + bolts)
    for sx in (1, -1):
        fx = sx * (HX - 0.01)
        frame = Inter(Slab(V(fx, 0, 0), V(1, 0, 0), 0.02), RoundBox(V(fx, 0, HEAD_Z), V(0.05, HY - 0.015, HZ - 0.015), r=0.02),
                      k=0.003)
        S.add(Diff(frame, RoundBox(V(fx, 0, HEAD_Z), V(0.06, HY - 0.05, HZ - 0.05), r=0.015), k=0.003), 0.004, mat="iron")
        for y in (-HY + 0.04, HY - 0.04):
            for z in (HEAD_Z - HZ + 0.04, HEAD_Z + HZ - 0.04):
                S.add(Sphere(V(fx + sx * 0.02, y, z), 0.014), 0.002, mat="iron")
    # socket collar under / over the head, stubby top spike
    S.add(RoundCone(V(0, 0, HEAD_Z - HZ - 0.12), V(0, 0, HEAD_Z - HZ + 0.02), 0.062, 0.07), 0.006, mat="iron")
    S.add(Torus(V(0, 0, HEAD_Z - HZ - 0.1), 0.062, 0.011), 0.003, mat="iron")
    S.add(RoundCone(V(0, 0, HEAD_Z + HZ - 0.02), V(0, 0, HEAD_Z + HZ + 0.05), 0.07, 0.05), 0.006, mat="iron")
    S.add(RoundCone(V(0, 0, HEAD_Z + HZ + 0.04), V(0, 0, TOP), 0.04, 0.004), 0.006, mat="iron")
    return S


def p_stone(c, pal):
    """Weathered granite: speckled mid-grey with warm lichen/dirt blotches, pale chipped ridges, dark cracks."""
    n1 = c.noise(6.0, 3, 601)
    n2 = c.noise(120.0, 1, 602)
    n3 = c.noise(18.0, 2, 603)
    rgb = np.tile(pal["stone"], (c.n, 1)) * (0.9 + 0.14 * n1)[:, None]
    rgb = shaders.mix(rgb, pal["stone_dark"], 0.35 * shaders.smooth01(n2, 0.3, 0.7))
    rgb = shaders.mix(rgb, np.minimum(pal["stone"] * 1.3, 1), 0.3 * shaders.smooth01(n2, -0.7, -0.4))
    rgb = shaders.mix(rgb, pal["stone_moss"], 0.35 * shaders.smooth01(n3, 0.35, 0.8))
    rgb = shaders.mix(rgb, np.minimum(pal["stone"] * 1.3 + 0.03, 1), 0.3 * c.ridge)
    rgb = shaders.mix(rgb, pal["stone_dark"] * 0.5, 0.8 * c.cav)
    rgb = shaders.mix(rgb, shaders.srgb(70, 30, 22), 0.25 * shaders.smooth01(c.noise(9.0, 2, 604), 0.55, 0.85))  # old blood
    return shaders.out(c.n, rgb, np.clip(0.78 + 0.1 * n1 - 0.15 * c.ridge, 0.4, 0.95), 0.0)


PAL = dict(W.PAL, wood=shaders.srgb(92, 62, 40), leather=shaders.srgb(120, 88, 56), leather_worn=shaders.srgb(170, 132, 90),
           cloth=shaders.srgb(150, 126, 84), iron=shaders.srgb(112, 110, 108), iron_patina=shaders.srgb(118, 70, 40),
           iron_patina_amt=0.6, stone=shaders.srgb(82, 78, 72), stone_dark=shaders.srgb(40, 38, 36),
           stone_moss=shaders.srgb(96, 104, 64))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    a = ap.parse_args(argv)
    import build_enemy_skeleton as BS
    meshutil.clear_scene()
    S = hammer_sculpt()
    W.bake_weapon(S, "weapon_ogre_hammer", V(-0.36, -0.26, BUTT - 0.06), V(0.36, 0.26, TOP + 0.02), 2600, PAL,
                  {"grip_main": V(0, 0, 0), "head_tip": V(HX + 0.02, 0, HEAD_Z), "blade_tip": V(0, 0, TOP)},
                  fast=a.fast, painters={"stone": p_stone, "iron": BS.p_iron},
                  h_hi=0.0018 if a.fast else 0.0011, h_lo=0.003, density=1.0)


if __name__ == "__main__":
    main()
