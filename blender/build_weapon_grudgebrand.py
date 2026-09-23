"""Grudgebrand — Brann Stormhewn's two-handed greatsword (original design).

Dark hammered steel blade with a bright polished edge bevel, a fuller carrying ember-glowing grudge runes,
battle nicks; leather-wrapped ricasso with parrying lugs; bronze crossguard with knot-work boss and curled
quillons; long leather grip with bronze rings; heavy bronze wheel pommel with an engraved knot.

Grip point (right hand, just under the guard) at the origin, blade along +Z (Blender) = +Y (glTF).
Run standalone:  blender -b --factory-startup -P blender/build_weapon_grudgebrand.py -- [--fast]
(also called at the end of build_hero_brann.py).
Outputs public/assets/models/weapon_grudgebrand.glb + public/assets/textures/brann_grudgebrand_*.png.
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

# ---------------------------------------------------------------------------- dimensions (metres)
GUARD_Z = 0.066          # crossguard centre
BLADE_Z0 = 0.078         # blade base (inside the guard)
BLADE_LEN = 1.13
RICASSO = 0.10           # leather-wrapped ricasso length above the guard
GRIP_TOP, GRIP_BOT = 0.046, -0.262
POMMEL_Z = -0.300
MATS = ["iron", "bronze", "leather_dark", "leather", "rune"]
# Heroic read at gameplay distance (~180 px tall hero): a broad slab of a blade, not a realistic 7 cm longsword.
WS = 1.55                # blade / ricasso / guard-block width scale
GS = 1.22                # quillon span scale


def width_fn(s):
    """Full blade width along s (0 base .. 1 tip): broad, slight waist, long taper, then the point."""
    w = (0.074 - 0.005 * math.sin(min(s / 0.5, 1.0) * math.pi) - 0.016 * max(0.0, s - 0.35) / 0.53) * WS
    if s > 0.86:
        w *= max(0.0, 1.0 - (s - 0.86) / 0.14) ** 0.7
    return max(w, 0.0005)


def thick_fn(s):
    t = 0.0145 - 0.005 * s
    if s > 0.9:
        t *= max(0.15, 1.0 - (s - 0.9) / 0.1)
    return t


def half_w(s):
    return width_fn(s) * 0.5


def hilt_sculpt():
    S = Sculpt(materials=MATS, default_mat="bronze")
    # ---- crossguard: flattened bar, quillons curling toward the blade with knot terminals
    for sx in (1, -1):
        pts = [V(0, 0, GUARD_Z), V(sx * 0.06 * GS, 0, GUARD_Z - 0.002), V(sx * 0.105 * GS, 0, GUARD_Z + 0.004),
               V(sx * 0.14 * GS, 0, GUARD_Z + 0.02), V(sx * 0.155 * GS, 0, GUARD_Z + 0.042)]
        S.add(Chain(pts, [0.019, 0.016, 0.0135, 0.012, 0.011], squash=(0.72, 1.0), ref=(0, 1, 0)), 0.006, mat="bronze")
        tc = V(sx * 0.150 * GS, 0, GUARD_Z + 0.058)
        S.add(Torus(tc, 0.015, 0.0062, basis(V(0, 1, 0), V(1, 0, 0))[:, [1, 2, 0]]), 0.004, mat="bronze")
        S.add(Sphere(tc + V(-sx * 0.004, 0, 0.002), 0.0085), 0.004, mat="bronze")
        # ridge along the top of each arm
        S.add(Chain([V(sx * 0.03 * GS, 0, GUARD_Z + 0.014), V(sx * 0.1 * GS, 0, GUARD_Z + 0.016),
                     V(sx * 0.138 * GS, 0, GUARD_Z + 0.032)], 0.0048), 0.004, mat="bronze")
    # central block with the knot boss on both faces
    S.add(RoundBox(V(0, 0, GUARD_Z + 0.002), V(0.034 * WS, 0.022, 0.028), r=0.009), 0.008, mat="bronze")
    for sy in (1, -1):
        c = V(0, sy * 0.021, GUARD_Z + 0.004)
        M = basis(V(1, 0, 0), V(0, 0, 1))
        M = np.stack([V(1, 0, 0), V(0, 0, 1), V(0, sy, 0)], axis=1)
        S.add(Ellipsoid(c, V(0.024, 0.024, 0.006), M), 0.004, mat="bronze")
        for i in range(3):   # triquetra-like knot of three interleaved rings
            a = i * 2 * math.pi / 3 + math.pi / 2
            cc = c + (V(math.cos(a), 0, math.sin(a)) * 0.0095) + V(0, sy * 0.004, 0)
            S.add(Torus(cc, 0.0085, 0.0019, M), 0.0012, mat="bronze")
        S.sub(Sphere(c + V(0, sy * 0.008, 0), 0.0035), 0.001)
    # ---- ricasso leather wrap + parrying lugs
    r0 = BLADE_Z0 + 0.012
    S.add(RoundBox(V(0, 0, r0 + RICASSO / 2), V(0.036 * WS, 0.0105, RICASSO / 2), r=0.006), 0.002, mat="leather_dark")
    for k in range(6):   # wrap bands
        z = r0 + 0.008 + k * (RICASSO - 0.012) / 5
        S.add(RoundBox(V(0, 0, z), V(0.0372 * WS, 0.0118, 0.0042), r=0.004), 0.0015, mat="leather_dark")
    for sx in (1, -1):
        base = V(sx * 0.034 * WS, 0, r0 + RICASSO + 0.004)
        S.add(Chain([base, base + V(sx * 0.02, 0, -0.006), base + V(sx * 0.03, 0, -0.022)],
                    [0.0075, 0.005, 0.0022], squash=(0.6, 1.0), ref=(0, 1, 0)), 0.004, mat="bronze")
    S.add(RoundBox(V(0, 0, r0 + RICASSO + 0.004), V(0.0385 * WS, 0.0125, 0.0045), r=0.003), 0.002, mat="bronze")
    # ---- grip: core + spiral leather wrap + bronze rings
    S.add(Capsule(V(0, 0, GRIP_BOT), V(0, 0, GRIP_TOP), 0.0155), 0.0, mat="leather_dark")
    n = 160
    pts, pts2 = [], []
    for i in range(n + 1):
        t = i / n
        z = GRIP_BOT + 0.01 + (GRIP_TOP - GRIP_BOT - 0.02) * t
        a = t * 2 * math.pi * 13
        pts.append(V(math.cos(a) * 0.0155, math.sin(a) * 0.0155, z))
    S.add(Chain(pts, 0.0036, margin=0.02), 0.002, mat="leather_dark")
    for z in (GRIP_TOP, (GRIP_TOP + GRIP_BOT) / 2 - 0.02, GRIP_BOT):
        S.add(Torus(V(0, 0, z), 0.0168, 0.0042), 0.0015, mat="bronze")
    # ---- pommel: heavy wheel with a knot, end button
    pc = V(0, 0, POMMEL_Z)
    Mp = np.stack([V(1, 0, 0), V(0, 0, 1), V(0, 1, 0)], axis=1)       # wheel plane = XZ (faces ±Y)
    S.add(Capsule(V(0, 0, GRIP_BOT - 0.004), pc + V(0, 0, 0.03), 0.0125), 0.006, mat="bronze")
    S.add(Ellipsoid(pc, V(0.043, 0.043, 0.0185), Mp), 0.006, mat="bronze")
    S.add(Torus(pc, 0.037, 0.0085, Mp), 0.004, mat="bronze")
    for sy in (1, -1):
        c = pc + V(0, sy * 0.017, 0)
        for i in range(3):
            a = i * 2 * math.pi / 3 + math.pi / 2
            cc = c + V(math.cos(a), 0, math.sin(a)) * 0.011
            S.sub(Torus(cc, 0.0105, 0.0018, np.stack([V(1, 0, 0), V(0, 0, 1), V(0, sy, 0)], axis=1)), 0.0008)
        S.add(Sphere(c + V(0, sy * 0.003, 0), 0.0075), 0.003, mat="bronze")
    S.add(Sphere(pc + V(0, 0, -0.046), 0.011), 0.006, mat="bronze")
    return S


# ---------------------------------------------------------------------------- painters
def p_blade(c, pal):
    """Dark hammered steel, bright polished edge bevel, darker fuller, faint blue-black temper, runes glow."""
    u = c.attr("blade_u")          # -1..1 across
    rune = c.paint("rune")
    base = shaders.srgb(82, 84, 92)
    n1 = c.noise(14.0, 3, 71)
    n2 = c.noise(160.0, 2, 72)
    rgb = np.tile(base, (c.n, 1)) * (1.0 + 0.12 * n1 + 0.05 * n2)[:, None]
    edge = shaders.smooth01(np.abs(u), 0.80, 0.94)
    rgb = shaders.mix(rgb, shaders.srgb(196, 200, 206), edge)
    fuller = shaders.smooth01(0.2 - np.abs(u), 0.0, 0.08)
    rgb = shaders.mix(rgb, rgb * 0.55, fuller * 0.7)
    rgb = shaders.mix(rgb, shaders.srgb(58, 64, 82), 0.25 * shaders.smooth01(n1, 0.2, 0.7))
    rgb = shaders.mix(rgb, shaders.srgb(70, 30, 18), rune)                      # scorched groove
    rough = 0.36 + 0.1 * n1 - 0.2 * edge + 0.25 * rune
    metal = 1.0 - 0.9 * rune
    emit = rune
    return shaders.out(c.n, rgb, np.clip(rough, 0.1, 0.9), metal, emit)


def build(args):
    T0 = time.time()
    fast = getattr(args, "fast", False)
    res = 512 if fast else 1024
    meshutil.clear_scene()
    device = pipeline.setup_cycles(getattr(args, "device", "AUTO"))
    report = {"asset": "weapon_grudgebrand", "device": device, "res": res}

    # ---------------------------------------------------------------- blade HI / LO (bmesh)
    st_hi = np.concatenate([np.linspace(0, 0.88, 300), np.linspace(0.88, 1.0, 60)[1:]])
    blade_hi, co_hi = weapon.blade_mesh("blade_hi", BLADE_Z0, BLADE_LEN, width_fn, thick_fn, n_half=36,
                                        stations=st_hi, fuller=(0.03, 0.72, 0.24, 0.42))
    strokes = weapon.rune_strokes(seed=11, n=8, s0=0.13, s1=0.62, cell_u=0.13)
    weapon.engrave(blade_hi, co_hi, strokes, BLADE_LEN, half_w, width=0.0024, depth=0.0006)
    weapon.nick_edges(blade_hi, co_hi, seed=5, n=6, depth=0.0035, width=0.011, length=BLADE_LEN)
    meshutil.add_float_attr(blade_hi, "blade_u", co_hi[:, 1])
    st_lo = np.array([0, 0.06, 0.16, 0.28, 0.40, 0.52, 0.64, 0.74, 0.82, 0.88, 0.93, 0.97, 1.0])
    blade_lo, co_lo = weapon.blade_mesh("blade_lo", BLADE_Z0, BLADE_LEN, width_fn, thick_fn, n_half=4,
                                        stations=st_lo, fuller=(0.03, 0.72, 0.24, 0.0))
    # ---------------------------------------------------------------- hilt HI / LO (SDF)
    S = hilt_sculpt()
    lo_b, hi_b = V(-0.23, -0.05, POMMEL_Z - 0.07), V(0.23, 0.05, BLADE_Z0 + RICASSO + 0.06)
    hilt_hi = pipeline.sculpt_mesh(S, "hilt_hi", 0.0009 if fast else 0.00045, lo_b, hi_b)
    hilt_lo = pipeline.lowpoly(S, "hilt_lo", 0.0016, args.weapon_hilt_tris if hasattr(args, "weapon_hilt_tris") else 2300,
                               lo_b, hi_b)
    los, his = [blade_lo, hilt_lo], [blade_hi, hilt_hi]
    report["parts"] = {o.name: meshutil.tri_count(o) for o in los}

    # ---------------------------------------------------------------- UV
    for o, dens in ((blade_lo, 1.0), (hilt_lo, 1.5)):
        allf = np.ones(len(o.data.polygons), bool)
        pipeline.smart_project_faces(o, allf, angle=60.0)
        pipeline.normalize_density(o, allf, dens)
    report["uv_fill"] = pipeline.pack_atlas(los, margin=0.006)

    # ---------------------------------------------------------------- materials, bake
    pal = dict(bronze=shaders.srgb(206, 148, 76), bronze_patina=shaders.srgb(66, 128, 104), bronze_patina_amt=0.7,
               leather_dark=shaders.srgb(58, 36, 26), leather_dark_worn=shaders.srgb(120, 84, 60),
               iron=shaders.srgb(92, 94, 100))
    shaders.assign_bake_materials(hilt_hi, S.materials, prefix="wk_")
    shaders.paint_mesh(hilt_hi, S.materials, {}, pal, {})
    blade_hi.data.materials.clear()
    blade_hi.data.materials.append(shaders.bake_material("wk_blade", "iron"))
    shaders.paint_mesh(blade_hi, ["blade"], {}, pal, {}, painters={"blade": p_blade})
    jobs = [(blade_lo, [blade_hi], 0.004, 0.012), (hilt_lo, [hilt_hi], 0.004, 0.01)]
    B = pipeline.Baker(res, jobs, shaders.set_pass, los, his)
    maps = B.run(passes=[("albedo", "EMIT", 4), ("prm", "EMIT", 2), ("ao", "EMIT", 32 if fast else 64),
                         ("normal", "NORMAL", 8)])
    alb = maps["albedo"]
    cov = alb[..., 3] > 0.5
    ao_s, ao_l = np.clip(maps["ao"][..., 0], 0, 1), np.clip(maps["ao"][..., 1], 0, 1)
    occl = np.clip(1.0 - 0.7 * (1 - ao_s) - 0.35 * (1 - ao_l), 0, 1)[..., None]
    rgb = alb[..., :3] * (np.array([0.5, 0.36, 0.3]) + (1 - np.array([0.5, 0.36, 0.3])) * occl)
    prm = maps["prm"]
    orm = np.stack([np.clip(0.4 + 0.6 * ao_l * ao_s, 0, 1), np.clip(prm[..., 0], 0.05, 1), np.clip(prm[..., 1], 0, 1)], -1)
    emi = np.clip(prm[..., 2:3], 0, 1) * np.array([1.0, 0.42, 0.12])
    rgb, orm, nrm, emi = (pipeline.dilate(x, cov, 12) for x in (rgb, orm, maps["normal"][..., :3], emi))
    tex = dict(
        albedo=pipeline.save_png(rgb, os.path.join(OUT_TEX, "brann_grudgebrand_albedo.png"), "grudge_albedo", "sRGB", True),
        orm=pipeline.save_png(orm, os.path.join(OUT_TEX, "brann_grudgebrand_orm.png"), "grudge_orm", "Non-Color"),
        normal=pipeline.save_png(nrm, os.path.join(OUT_TEX, "brann_grudgebrand_normal.png"), "grudge_normal", "Non-Color"),
        emissive=pipeline.save_png(emi, os.path.join(OUT_TEX, "brann_grudgebrand_emissive.png"), "grudge_emissive", "sRGB", True))

    # ---------------------------------------------------------------- export
    mat = pipeline.final_material("M_weapon_grudgebrand", tex["albedo"], tex["normal"], tex["orm"], tex["emissive"], 4.0)
    for o in los:
        o.data.materials.clear()
        o.data.materials.append(mat)
        pipeline.strip_for_export(o)
    for o in his:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.view_layer.update()
    ob = meshutil.join(los, "weapon_grudgebrand")
    report["tris"] = meshutil.tri_count(ob)
    out = os.path.join(OUT_MODELS, "weapon_grudgebrand.glb")
    pipeline.export_glb(out, [ob], scene_name="weapon_grudgebrand")
    report["glb"] = out
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", "grudgebrand_report.json"), report)
    pipeline.log(f"DONE weapon_grudgebrand in {report['seconds']:.0f}s ({report['tris']} tris)")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--weapon-hilt-tris", type=int, default=2300)
    build(ap.parse_args(argv))
