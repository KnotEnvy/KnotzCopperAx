"""The Copper Ax - Gorrim Knotbeard's double-bit greataxe (original design).

A heavy double-bit war axe: two flared crescent bits of forged COPPER (thick at the eye, wedge-thinning to a
bright hammered STEEL edge band), rune-etched cheeks with verdigris patina settled in the grooves, a triquetra
knot boss at the eye on both faces, a steel top spike and steel langets riveted down the haft; a long dark-oak
haft with a leather two-hand wrap and brass bands, a brass butt knob.

Weapon frame (docs/ART_PIPELINE.md 4.2): grip point (main / right hand) at the origin, haft along +Z (Blender)
= +Y (glTF). The bits point along Blender +-Y = glTF -+Z (the engine's `edge` goal = weapon-local +Z, see
src/anim/ik.js weaponQuatFromChar), the flats face +-X. Haft runs y -0.49 .. 0.64 (glTF), head centre y 0.56
(matches src/anim/profiles.js gorrim: off hand -0.34, blade R 0.72, pommel 0.46).
Nodes: grip_main (origin), grip_offhand (0,-0.34,0), head_tip (top spike), bit_edge (+Z bit edge centre).
Run: blender -b --factory-startup -P blender/build_weapon_copper_ax.py -- [--fast]
Outputs public/assets/models/weapon_copperax.glb (engine asset id 'weapon_copperax', src/assets/manifest.js) and
public/assets/textures/gorrim_copperax_*.png.
"""
import os
import sys
import math
import time
import argparse
import importlib

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np
import bpy

from lib import sdf, meshutil, pipeline, shaders, weapon
for _m in (sdf, meshutil, pipeline, shaders, weapon):
    importlib.reload(_m)
from lib.sdf import (V, norm, rot, basis, Sculpt, Sphere, Ellipsoid, Capsule, RoundCone, RoundBox, Torus, Chain,
                     HalfSpace, Inter, Union, Diff, Bounded, Offset, Slab)

ROOT = os.path.dirname(HERE)
OUT_MODELS = os.path.join(ROOT, "public", "assets", "models")
OUT_TEX = os.path.join(ROOT, "public", "assets", "textures")
ASSET = "weapon_copperax"

HEAD_Z = 0.56
HAFT_BOT, HAFT_TOP = -0.43, 0.64
GRIP_L_Z = -0.34
HAFT_R = 0.0205
BIT_REACH = 0.285          # bit edge centre |y|
MATS = ["copper", "steel", "wood", "leather_dark", "brass"]


def t_face(a):
    """Half thickness of a bit at distance a (=|y|) from the haft axis: wedge from 20 mm at the eye to 2.8 mm."""
    return 0.02 - 0.0748 * (a - 0.04)


def bit_prim(sy):
    """One flared crescent bit (sy=+1 -> +Y, -1 -> -Y)."""
    c = V(0, sy * 0.06, HEAD_Z)
    body = Ellipsoid(c, V(0.06, 0.225, 0.30))
    parts = [body, HalfSpace(V(0, sy * 0.012, 0), V(0, -sy, 0))]
    for sx in (1, -1):
        parts.append(HalfSpace(V(sx * 0.02, sy * 0.04, HEAD_Z), norm(V(sx, sy * 0.0748, 0))))
    reg = Inter(*parts, k=0.003)
    # concave top / bottom 'beard' curves: cylinders along X centred on the far side of the haft
    for sz in (1, -1):
        cyl = Capsule(V(-0.2, -sy * 0.05, HEAD_Z + sz * 0.394), V(0.2, -sy * 0.05, HEAD_Z + sz * 0.394), 0.3447)
        reg = Diff(reg, cyl, k=0.004)
    return reg, c


def head_sculpt():
    S = Sculpt(materials=MATS, default_mat="copper")
    lo_all, hi_all = V(-0.08, -0.34, HEAD_Z - 0.36), V(0.08, 0.34, HEAD_Z + 0.36)
    for sy in (1, -1):
        reg, c = bit_prim(sy)
        S.add(Bounded(reg, lo_all, hi_all), 0.004, mat="copper")
        # bright hammered steel edge band (forge-welded onto the copper)
        inner = Ellipsoid(c + V(0, -sy * 0.004, 0), V(0.08, 0.206, 0.282))
        band = Diff(Offset(reg, 0.0004), inner, k=0.002)
        S.add(Bounded(band, lo_all, hi_all), 0.0006, mat="steel")
        # raised rim bead along the inner edge of the steel band (reads at distance as a bright crescent line)
        # rune column on both cheeks (engraved, verdigris-filled by the painter)
        segs = weapon.rune_strokes(seed=21 if sy > 0 else 34, n=4, s0=0.1, s1=0.64, cell_u=0.22)
        for (s_a, u_a), (s_b, u_b) in segs:
            for sx in (1, -1):
                pa = []
                for (s_, u_) in ((s_a, u_a), (s_b, u_b)):
                    yy = sy * (0.155 + u_ * 0.05)
                    zz = HEAD_Z + (s_ - 0.37) / 0.27 * 0.085
                    pa.append(V(sx * (t_face(abs(yy)) + 0.0006), yy, zz))
                S.sub(Capsule(pa[0], pa[1], 0.0019), 0.0006)
                S.paint(Capsule(pa[0], pa[1], 0.0034), "rune", soft=0.002)
        # triquetra knot boss near the eye (raised rings on a low dome), both faces
        for sx in (1, -1):
            bc = V(sx * (t_face(0.075) - 0.001), sy * 0.078, HEAD_Z)
            M = np.stack([V(0, 1, 0), V(0, 0, 1), V(sx, 0, 0)], axis=1)
            S.add(Ellipsoid(bc, V(0.03, 0.03, 0.0055), M), 0.004, mat="copper")
            for i in range(3):
                a = i * 2 * math.pi / 3 + math.pi / 2
                cc = bc + V(0, math.cos(a), math.sin(a)) * 0.0105 + V(sx * 0.004, 0, 0)
                S.add(Torus(cc, 0.0098, 0.0022, M), 0.0012, mat="brass")
            S.add(Sphere(bc + V(sx * 0.005, 0, 0), 0.0055), 0.002, mat="brass")
    # eye socket block (copper) with steel collars top + bottom
    S.add(RoundBox(V(0, 0, HEAD_Z), V(0.03, 0.04, 0.085), r=0.012), 0.008, mat="copper")
    for dz in (0.088, -0.088):
        S.add(Torus(V(0, 0, HEAD_Z + dz), 0.03, 0.0065, None, squash=1.0), 0.003, mat="steel")
    # top spike (steel), four-sided feel via a squashed cone
    S.add(RoundCone(V(0, 0, HEAD_Z + 0.09), V(0, 0, HEAD_Z + 0.235), 0.022, 0.0025), 0.006, mat="steel")
    # steel langets riveted down the haft (both flats)
    for sx in (1, -1):
        S.add(RoundBox(V(sx * (HAFT_R + 0.001), 0, HEAD_Z - 0.16), V(0.003, 0.0105, 0.085), r=0.002), 0.002,
              mat="steel")
        for z in (HEAD_Z - 0.11, HEAD_Z - 0.21):
            S.add(Sphere(V(sx * (HAFT_R + 0.0045), 0, z), 0.0042), 0.001, mat="brass")
    return S


def haft_sculpt(S):
    # dark oak haft, slight swell toward the head
    S.add(RoundCone(V(0, 0, HAFT_BOT + 0.01), V(0, 0, HAFT_TOP), HAFT_R * 0.98, HAFT_R * 1.06), 0.0, mat="wood")
    # leather two-hand wrap: spiral over both grip zones
    z0, z1 = -0.40, 0.075
    n = 260
    pts = []
    for i in range(n + 1):
        t = i / n
        z = z0 + (z1 - z0) * t
        a = t * 2 * math.pi * 19
        pts.append(V(math.cos(a) * HAFT_R, math.sin(a) * HAFT_R, z))
    S.add(Capsule(V(0, 0, z0), V(0, 0, z1), HAFT_R + 0.0012), 0.001, mat="leather_dark")
    S.add(Chain(pts, 0.0036, margin=0.02), 0.0018, mat="leather_dark")
    # brass bands: above the wrap, between the hands, below the wrap, under the head
    for z in (z1 + 0.012, -0.17, z0 - 0.012, HEAD_Z - 0.26):
        S.add(Torus(V(0, 0, z), HAFT_R + 0.002, 0.0052), 0.0015, mat="brass")
    # butt knob (brass) with a ring
    S.add(Ellipsoid(V(0, 0, HAFT_BOT - 0.012), V(0.029, 0.029, 0.032)), 0.008, mat="brass")
    S.add(Torus(V(0, 0, HAFT_BOT + 0.012), 0.024, 0.0045), 0.002, mat="brass")
    S.add(Sphere(V(0, 0, HAFT_BOT - 0.046), 0.011), 0.006, mat="brass")


# ---------------------------------------------------------------------------- painters
def p_copper(c, pal):
    """Forged copper: warm red-orange metal, hammer-mottled; verdigris (teal-green) patina settled in the rune
    grooves, the knot recesses, the cavities and in patches; polished bright on the ridges."""
    base = pal["copper"]
    n1 = c.noise(16.0, 3, 91)
    n2 = c.noise(70.0, 2, 92)
    rgb = np.tile(base, (c.n, 1)) * (1.0 + 0.12 * n1 + 0.05 * n2)[:, None]
    rune = np.clip(c.paint("rune") * 1.3, 0, 1)
    pat = np.clip(0.9 * shaders.smooth01(c.cav, 0.04, 0.4) + 0.45 * shaders.smooth01(n1, 0.3, 0.75) + rune, 0, 1)
    pat *= pal.get("copper_patina_amt", 0.75)
    pat = np.maximum(pat, rune * 0.95)
    rgb = shaders.mix(rgb, pal["copper_patina"], pat)
    rgb = shaders.mix(rgb, pal["copper_hi"], 0.55 * c.ridge * (1 - pat))
    metal = 0.9 * (1 - 0.9 * pat)
    rough = 0.3 + 0.1 * n1 - 0.12 * c.ridge + 0.45 * pat
    return shaders.out(c.n, rgb, np.clip(rough, 0.12, 0.9), metal)


def p_steel(c, pal):
    n1 = c.noise(40.0, 2, 93)
    rgb = np.tile(pal["steel"], (c.n, 1)) * (1.0 + 0.06 * n1)[:, None]
    rgb = shaders.mix(rgb, shaders.srgb(236, 238, 242), 0.5 * c.ridge)
    rgb = shaders.mix(rgb, rgb * 0.55, 0.6 * c.cav)
    return shaders.out(c.n, rgb, np.clip(0.26 + 0.08 * n1, 0.1, 0.6), 0.78)


def p_wood(c, pal):
    P = c.P
    grain = 0.5 + 0.5 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 7.0 + c.noise(3.0, 2, 94) * 9.0 + P[:, 2] * 3.0)
    n1 = c.noise(30.0, 3, 95)
    rgb = np.tile(pal["wood"], (c.n, 1)) * (0.8 + 0.25 * grain + 0.1 * n1)[:, None]
    rgb = shaders.mix(rgb, rgb * 0.5, 0.6 * c.cav)
    return shaders.out(c.n, rgb, np.clip(0.62 + 0.1 * n1, 0.3, 0.9), 0.0)


def p_brass(c, pal):
    return shaders.p_metal(c, pal, "brass")


PAINTERS = {"copper": p_copper, "steel": p_steel, "wood": p_wood, "brass": p_brass}
KINDS = {"copper": "bronze", "steel": "iron", "wood": "leather", "brass": "bronze"}
PAL = dict(copper=shaders.srgb(206, 104, 58), copper_hi=shaders.srgb(246, 170, 116),
           copper_patina=shaders.srgb(64, 158, 128), copper_patina_amt=0.72,
           steel=shaders.srgb(190, 194, 200), wood=shaders.srgb(74, 46, 30),
           brass=shaders.srgb(226, 178, 86), brass_patina=shaders.srgb(70, 136, 112), brass_patina_amt=0.3,
           leather_dark=shaders.srgb(40, 26, 20), leather_dark_worn=shaders.srgb(96, 66, 48))


def build(args):
    T0 = time.time()
    fast = getattr(args, "fast", False)
    res = 512 if fast else 1024
    meshutil.clear_scene()
    device = pipeline.setup_cycles(getattr(args, "device", "AUTO"))
    report = {"asset": ASSET, "device": device, "res": res}
    S = head_sculpt()
    haft_sculpt(S)
    lo_b, hi_b = V(-0.06, -0.33, HAFT_BOT - 0.07), V(0.06, 0.33, HEAD_Z + 0.25)
    hi = pipeline.sculpt_mesh(S, "ax_hi", 0.0011 if fast else 0.0006, lo_b, hi_b)
    lo = pipeline.lowpoly(S, "ax_lo", 0.0022, getattr(args, "weapon_tris", 2900), lo_b, hi_b)
    report["tris_lo"] = meshutil.tri_count(lo)
    allf = np.ones(len(lo.data.polygons), bool)
    pipeline.smart_project_faces(lo, allf, angle=60.0)
    pipeline.normalize_density(lo, allf, 1.0)
    report["uv_fill"] = pipeline.pack_atlas([lo], margin=0.006)
    shaders.assign_bake_materials(hi, S.materials, prefix="ax_", kinds=KINDS)
    shaders.paint_mesh(hi, S.materials, {}, PAL, {}, painters=PAINTERS)
    B = pipeline.Baker(res, [(lo, [hi], 0.004, 0.012)], shaders.set_pass, [lo], [hi])
    maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 32 if fast else 64),
                         ("normal", "NORMAL", 8)])
    alb = maps["albedo"]
    cov = alb[..., 3] > 0.5
    ao_s, ao_l = np.clip(maps["ao"][..., 0], 0, 1), np.clip(maps["ao"][..., 1], 0, 1)
    occl = np.clip(1.0 - 0.7 * (1 - ao_s) - 0.35 * (1 - ao_l), 0, 1)[..., None]
    tint = np.array([0.5, 0.36, 0.3])
    rgb = alb[..., :3] * (tint + (1 - tint) * occl)
    prm = maps["prm"]
    orm = np.stack([np.clip(0.4 + 0.6 * ao_l * ao_s, 0, 1), np.clip(prm[..., 0], 0.05, 1), np.clip(prm[..., 1], 0, 1)], -1)
    rgb, orm, nrm = (pipeline.dilate(x, cov, 12) for x in (rgb, orm, maps["normal"][..., :3]))
    tex = dict(
        albedo=pipeline.save_png(rgb, os.path.join(OUT_TEX, "gorrim_copperax_albedo.png"), "cax_albedo", "sRGB", True),
        orm=pipeline.save_png(orm, os.path.join(OUT_TEX, "gorrim_copperax_orm.png"), "cax_orm", "Non-Color"),
        normal=pipeline.save_png(nrm, os.path.join(OUT_TEX, "gorrim_copperax_normal.png"), "cax_normal", "Non-Color"))
    mat = pipeline.final_material("M_" + ASSET, tex["albedo"], tex["normal"], tex["orm"])
    lo.data.materials.clear()
    lo.data.materials.append(mat)
    pipeline.strip_for_export(lo)
    bpy.data.objects.remove(hi, do_unlink=True)
    bpy.context.view_layer.update()
    ob = meshutil.join([lo], ASSET)
    report["tris"] = meshutil.tri_count(ob)
    # attachment empties (children of the mesh node, identity rotation = weapon frame); Blender (x, y, z) ->
    # glTF (x, z, -y): bit_edge at Blender -Y = glTF +Z (the engine's edge direction)
    empties = []
    for name, loc in (("grip_main", (0.0, 0.0, 0.0)), ("grip_offhand", (0.0, 0.0, GRIP_L_Z)),
                      ("head_tip", (0.0, 0.0, HEAD_Z + 0.235)), ("bit_edge", (0.0, -BIT_REACH, HEAD_Z))):
        e = bpy.data.objects.new(name, None)
        e.empty_display_type = "PLAIN_AXES"
        e.empty_display_size = 0.03
        bpy.context.scene.collection.objects.link(e)
        e.location = loc
        e.parent = ob
        empties.append(e)
    report["nodes"] = {e.name: list(e.location) for e in empties}
    bpy.context.view_layer.update()
    out = os.path.join(OUT_MODELS, ASSET + ".glb")
    pipeline.export_glb(out, [ob] + empties, scene_name=ASSET)
    report["glb"] = out
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "copperax_report.json"), report)
    pipeline.log(f"DONE {ASSET} in {report['seconds']:.0f}s ({report['tris']} tris)")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--weapon-tris", type=int, default=2900)
    build(ap.parse_args(argv))
