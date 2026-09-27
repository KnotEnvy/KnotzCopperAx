"""Boss weapons: Morvane's serpent great-axe + Varkhul's flail (haft + spiked ball; the chain is built at runtime).

Usage: "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P blender/build_boss_weapons.py -- [--fast] [--only axe,flail,ball,hammer_gor,hammer_mog]
Brute Brothers hammers (boss_brute_hammer_gor/mog.glb) are at FULL game scale (see their section).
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
from lib.sdf import (V, norm, basis, Sculpt, Sphere, Ellipsoid, Capsule, Chain, HalfSpace, Inter, Union, Diff, RoundCone,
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


# ============================================================================ Brute Brothers hammers (FULL game scale)
# The brute GLBs are exported natively (x1.60 / x1.55 applied), so these are at game scale like weapon_ogre_hammer:
# grip at the origin, haft +Z, striking faces +-X. Haft radius 5.7 cm = GRIP_R 0.036 x 1.58.
HB_HEAD = 1.1
HB_BUTT = -0.4
HB_TOP = 1.46


def _haft(S, top_z, r0=0.06, r1=0.053, seed=5):
    S.add(Displace(RoundCone(V(0, 0, HB_BUTT + 0.06), V(0, 0, top_z), r0, r1), 0.0035, 8.0, 2, seed=seed), 0.0,
          mat="wood")
    for z, sx in ((0.34, 1), (0.6, -1)):
        S.add(Ellipsoid(V(sx * 0.05, 0.01, z), V(0.024, 0.022, 0.034)), 0.02, mat="wood")
    S.add(RoundCone(V(0, 0, -0.23), V(0, 0, 0.23), 0.062, 0.062), 0.004, mat="leather")          # rawhide grip
    for i in range(7):
        S.add(Torus(V(0, 0, -0.21 + i * 0.07), 0.063, 0.0065), 0.003, mat="cloth")
    S.add(Ellipsoid(V(0, 0, HB_BUTT + 0.07), V(0.085, 0.085, 0.08)), 0.012, mat="iron")          # pommel knob
    S.add(Torus(V(0, 0, HB_BUTT + 0.12), 0.066, 0.011), 0.004, mat="iron")
    for a in range(6):
        t = a / 6 * 2 * math.pi
        S.add(RoundCone(V(0.07 * math.cos(t), 0.07 * math.sin(t), HB_BUTT + 0.06),
                        V(0.1 * math.cos(t), 0.1 * math.sin(t), HB_BUTT + 0.03), 0.014, 0.003), 0.004, mat="iron")


def hammer_gor_sculpt():
    """GOR 'Anvil-Maul': a forged iron block head with bevelled edges, thick striking plates with a raised rim on both
    faces, two riveted bands, iron langets riveted down the haft, a four-sided top spike; dark oak haft."""
    S = Sculpt(materials=W.MATS, default_mat="wood")
    HX, HY, HZ = 0.3, 0.19, 0.21
    _haft(S, HB_HEAD, seed=7)
    blk = RoundBox(V(0, 0, HB_HEAD), V(HX - 0.04, HY, HZ), r=0.04)
    S.add(Displace(blk, 0.004, 12.0, 2, seed=17), 0.0, mat="steel")
    for sx in (1, -1):                                                            # striking plates + rim
        S.add(RoundBox(V(sx * (HX - 0.03), 0, HB_HEAD), V(0.035, HY + 0.02, HZ + 0.02), r=0.03), 0.006, mat="steel")
        S.sub(RoundBox(V(sx * (HX + 0.012), 0, HB_HEAD), V(0.02, HY - 0.03, HZ - 0.03), r=0.02), 0.006)
        S.add(Displace(RoundBox(V(sx * (HX - 0.005), 0, HB_HEAD), V(0.012, HY - 0.03, HZ - 0.03), r=0.01), 0.003,
                       20.0, 2, seed=19 + sx), 0.004, mat="steel")                   # battered face
    for x in (-0.13, 0.13):                                                        # riveted bands
        S.add(Inter(RoundBox(V(x, 0, HB_HEAD), V(0.03, HY + 0.018, HZ + 0.018), r=0.012),
                    Diff(Slab(V(0, 0, 0), V(0, 0, 1), 9.0), RoundBox(V(x, 0, HB_HEAD), V(0.1, HY - 0.01, HZ - 0.01)))),
              0.004, mat="iron")
        for y in (HY + 0.02, -HY - 0.02):
            for z in (HB_HEAD - 0.12, HB_HEAD, HB_HEAD + 0.12):
                S.add(Sphere(V(x, y, z), 0.012), 0.002, mat="iron")
    for sy in (1, -1):                                                             # langets down the haft
        S.add(RoundBox(V(0, sy * 0.058, HB_HEAD - HZ - 0.17), V(0.022, 0.008, 0.19), r=0.006), 0.004, mat="iron")
        for z in (HB_HEAD - HZ - 0.08, HB_HEAD - HZ - 0.3):
            S.add(Sphere(V(0, sy * 0.066, z), 0.011), 0.002, mat="iron")
    S.add(RoundCone(V(0, 0, HB_HEAD - HZ - 0.02), V(0, 0, HB_HEAD - HZ - 0.06), 0.085, 0.066), 0.006, mat="iron")
    S.add(RoundBox(V(0, 0, HB_HEAD + HZ + 0.03), V(0.07, 0.07, 0.03), r=0.012), 0.008, mat="iron")
    S.add(RoundCone(V(0, 0, HB_HEAD + HZ + 0.05), V(0, 0, HB_TOP), 0.055, 0.004), 0.008, mat="steel")
    return S, (HX + 0.03, HY + 0.05)


def hammer_mog_sculpt():
    """MOG 'Butcher Log': a knotted oak log head bound by two riveted iron hoops, iron end caps, iron spikes
    driven through the top and both flats, an iron collar where the haft passes through."""
    S = Sculpt(materials=W.MATS, default_mat="wood")
    R, HX = 0.2, 0.3
    _haft(S, HB_HEAD + R + 0.02, seed=9)
    log = Capsule(V(-HX + 0.05, 0, HB_HEAD), V(HX - 0.05, 0, HB_HEAD), R)
    S.add(Displace(Inter(log, Slab(V(0, 0, 0), V(1, 0, 0), HX)), 0.007, 9.0, 3, seed=29), 0.0, mat="wood")
    for sx in (1, -1):                                                             # knots + iron end caps
        S.add(Ellipsoid(V(sx * 0.1, -R + 0.02, HB_HEAD + 0.06), V(0.03, 0.03, 0.028)), 0.02, mat="wood")
        cap = Inter(Capsule(V(-HX, 0, HB_HEAD), V(HX, 0, HB_HEAD), R + 0.012),
                    Slab(V(sx * (HX - 0.02), 0, 0), V(1, 0, 0), 0.028))
        S.add(cap, 0.004, mat="steel")
        for a in range(8):
            t = a / 8 * 2 * math.pi
            S.add(Sphere(V(sx * (HX + 0.008), (R - 0.04) * math.cos(t), HB_HEAD + (R - 0.04) * math.sin(t)), 0.013),
                  0.002, mat="iron")
    for x in (-0.12, 0.12):                                                        # hoops
        S.add(Inter(Capsule(V(-HX, 0, HB_HEAD), V(HX, 0, HB_HEAD), R + 0.016), Slab(V(x, 0, 0), V(1, 0, 0), 0.026)),
              0.003, mat="iron")
        for a in range(10):
            t = a / 10 * 2 * math.pi
            S.add(Sphere(V(x, (R + 0.018) * math.cos(t), HB_HEAD + (R + 0.018) * math.sin(t)), 0.01), 0.002,
                  mat="iron")
    for x, ang in ((-0.06, 90), (0.06, 90), (0.0, 30), (0.0, 150), (0.0, 210), (0.0, 330), (-0.21, 60), (0.21, 120),
                   (-0.21, 240), (0.21, 300)):                                    # driven spikes
        t = math.radians(ang)
        d = V(0, math.cos(t), math.sin(t))
        p = V(x, 0, HB_HEAD) + d * (R - 0.01)
        S.add(RoundCone(p, p + d * 0.1, 0.024, 0.003), 0.006, mat="steel")
        S.add(Torus(p + d * 0.012, 0.028, 0.006, basis(d)[:, [1, 2, 0]]), 0.002, mat="iron")
    S.add(RoundCone(V(0, 0, HB_HEAD - R - 0.08), V(0, 0, HB_HEAD - R + 0.02), 0.07, 0.082), 0.006, mat="iron")
    S.add(Torus(V(0, 0, HB_HEAD - R - 0.06), 0.07, 0.011), 0.003, mat="iron")
    return S, (HX + 0.03, R + 0.12)


PAL_BRUTE = dict(W.PAL, steel=shaders.srgb(112, 112, 116), steel_rust=shaders.srgb(96, 56, 32), rust_amt=0.5,
                 iron=shaders.srgb(80, 80, 82), iron_patina=shaders.srgb(96, 54, 30), iron_patina_amt=0.45,
                 wood=shaders.srgb(66, 44, 28), leather=shaders.srgb(70, 48, 32), leather_worn=shaders.srgb(120, 90, 60),
                 cloth=shaders.srgb(110, 90, 60))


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
    for b in ("gor", "mog"):
        if "hammer_" + b in only:
            import build_enemy_skeleton as BS
            meshutil.clear_scene()
            S, (ex, ey) = (hammer_gor_sculpt if b == "gor" else hammer_mog_sculpt)()
            W.bake_weapon(S, "boss_brute_hammer_" + b, V(-ex, -ey, HB_BUTT - 0.06), V(ex, ey, HB_TOP + 0.02), 3000,
                          PAL_BRUTE, {"grip_main": V(0, 0, 0), "head_tip": V(ex - 0.02, 0, HB_HEAD),
                                      "blade_tip": V(0, 0, HB_TOP if b == "gor" else HB_HEAD + 0.32)},
                          fast=a.fast, painters={"iron": BS.p_iron}, h_hi=0.0016 if a.fast else 0.001, h_lo=0.003,
                          density=1.0)
    if "ball" in only:
        meshutil.clear_scene()
        W.bake_weapon(ball_sculpt(), "boss_varkhul_ball", V(-0.24, -0.24, -0.4), V(0.24, 0.24, 0.02), 1800,
                      PAL_FLAIL, {"ring_tip": V(0, 0, 0.0), "centre": V(0, 0, -0.17)}, fast=a.fast, h_hi=hh,
                      density=1.0)


if __name__ == "__main__":
    main()
