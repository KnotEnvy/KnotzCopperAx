"""Dawn & Dusk - Seraphine Vey's twin curved sabres (original designs).

Dawn (right hand): pale bright steel, gently curved single-sweep blade with a short false edge, a warm gold-bronze
S-guard with a sun-disc boss, dark leather wrap, sun-ray pommel; faint ember sun-runes along the fuller.
Dusk (left hand): dark blued steel with a bright honed edge, crescent-moon guard in blackened steel, crimson cord
wrap, crescent pommel; crimson runes.

Both: ~0.93 m overall, blade 0.76 m (4.8 cm flaring to 6.4 cm yelman, sagitta ~9 cm toward the back), one-hand grip 13 cm.
Grip point at the origin, blade along +Z (Blender) = +Y (glTF), flat facing +-Y, cutting edge +X (convex side).
Nodes: grip_main (origin), blade_tip. Outputs public/assets/models/weapon_dawn.glb, weapon_dusk.glb and
public/assets/textures/seraphine_{dawn,dusk}_*.png.
Run:  blender -b --factory-startup -P blender/build_weapon_dawn_dusk.py -- [--fast] [--only dawn|dusk]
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

GUARD_Z = 0.03
BLADE_Z0 = 0.036
BLADE_LEN = 0.76
SAG = 0.088                # curvature (x offset of the tip toward -X, the back of the blade)
GRIP_TOP, GRIP_BOT = 0.018, -0.112
POMMEL_Z = -0.128
MATS = ["iron", "bronze", "leather_dark", "cloth", "rune"]


def width_fn(s):
    """r2 (critic: 'thin fencing foil / needle-line at game distance'): a broad scimitar blade that FLARES toward
    the tip (yelman, 4.8 -> 6.4 cm at 72 %) before a fast clipped point -- a heavy brute-blade silhouette that
    reads at the game camera, true to Golden Axe."""
    if s < 0.72:
        w = 0.048 + 0.016 * (s / 0.72) ** 1.3
    else:
        w = 0.064 * max(0.0, 1.0 - (s - 0.72) / 0.28) ** 0.72
    return max(w, 0.0005)


def thick_fn(s):
    t = 0.0086 - 0.0030 * s
    if s > 0.9:
        t *= max(0.2, 1.0 - (s - 0.9) / 0.1)
    return t


def half_w(s):
    return width_fn(s) * 0.5


def curve_x(z):
    s = np.clip((np.asarray(z) - BLADE_Z0) / BLADE_LEN, 0, 1)
    return -SAG * s ** 2


def _set_verts(ob, P):
    ob.data.vertices.foreach_set("co", P.astype(np.float32).ravel())
    ob.data.update()


def hilt_sculpt(kind):
    S = Sculpt(materials=MATS, default_mat="bronze")
    gm = "bronze" if kind == "dawn" else "iron"
    wrap = "leather_dark" if kind == "dawn" else "cloth"
    # grip core + spiral wrap + ferrules
    S.add(Capsule(V(0, 0, GRIP_BOT), V(0, 0, GRIP_TOP), 0.0128), 0.0, mat=wrap)
    n = 120
    pts = []
    for i in range(n + 1):
        t = i / n
        z = GRIP_BOT + 0.006 + (GRIP_TOP - GRIP_BOT - 0.012) * t
        a = t * 2 * math.pi * 9
        pts.append(V(math.cos(a) * 0.0128, math.sin(a) * 0.0128, z))
    S.add(Chain(pts, 0.0032, margin=0.02), 0.0018, mat=wrap)
    for z in (GRIP_TOP - 0.002, GRIP_BOT + 0.002):
        S.add(Torus(V(0, 0, z), 0.0138, 0.0036), 0.0015, mat=gm)
    if kind == "dawn":
        # S-guard: one quillon curls toward the blade on the edge side, the other down toward the pommel
        S.add(Chain([V(0, 0, GUARD_Z), V(0.03, 0, GUARD_Z + 0.004), V(0.052, 0, GUARD_Z + 0.02),
                     V(0.056, 0, GUARD_Z + 0.04)], [0.0075, 0.0062, 0.0052, 0.0045], squash=(0.8, 1.0), ref=(0, 1, 0)),
              0.004, mat="bronze")
        S.add(Sphere(V(0.056, 0, GUARD_Z + 0.043), 0.0068), 0.003, mat="bronze")
        S.add(Chain([V(0, 0, GUARD_Z), V(-0.03, 0, GUARD_Z - 0.004), V(-0.05, 0, GUARD_Z - 0.022),
                     V(-0.052, 0, GUARD_Z - 0.044)], [0.0075, 0.0062, 0.0052, 0.0045], squash=(0.8, 1.0),
                    ref=(0, 1, 0)), 0.004, mat="bronze")
        S.add(Sphere(V(-0.052, 0, GUARD_Z - 0.047), 0.0068), 0.003, mat="bronze")
        # sun-disc boss on both faces with rays
        for sy in (1, -1):
            M = np.stack([V(1, 0, 0), V(0, 0, 1), V(0, sy, 0)], axis=1)
            c = V(0, sy * 0.009, GUARD_Z + 0.002)
            S.add(Ellipsoid(c, V(0.021, 0.021, 0.0055), M), 0.003, mat="bronze")
            S.add(Torus(c + V(0, sy * 0.004, 0), 0.0165, 0.0022, M), 0.0012, mat="bronze")
            S.add(Sphere(c + V(0, sy * 0.004, 0), 0.0068), 0.002, mat="rune")
            for i in range(12):
                a = i / 12 * 2 * math.pi
                d = V(math.cos(a), 0, math.sin(a))
                S.add(Chain([c + d * 0.02, c + d * 0.03], [0.0032, 0.0008]), 0.0015, mat="bronze")
        # pommel: sun sphere with a ray crown
        pc = V(0, 0, POMMEL_Z)
        S.add(Capsule(V(0, 0, GRIP_BOT), pc, 0.009), 0.004, mat="bronze")
        S.add(Sphere(pc, 0.0165), 0.004, mat="bronze")
        for i in range(8):
            a = i / 8 * 2 * math.pi
            d = norm(V(math.cos(a), math.sin(a), -0.6))
            S.add(Chain([pc + d * 0.013, pc + d * 0.024], [0.0042, 0.001]), 0.002, mat="bronze")
        S.add(Sphere(pc + V(0, 0, -0.018), 0.006), 0.003, mat="bronze")
    else:
        # crescent-moon guard (horns sweep toward the blade), blackened steel
        pts, rr = [], []
        for i in range(17):
            u = -1 + 2 * i / 16
            a = u * math.radians(80)
            pts.append(V(math.sin(a) * 0.05, 0, 0))
            rr.append(0.0075 * (1 - 0.72 * abs(u) ** 1.5))
        pts = [V(p[0], 0, GUARD_Z + 0.003 + (0.05 - math.sqrt(max(0, 0.05 ** 2 - p[0] ** 2))) * 0.9) for p in pts]
        S.add(Chain(pts, rr, squash=(0.75, 1.0), ref=(0, 1, 0)), 0.004, mat="iron")
        S.add(RoundBox(V(0, 0, GUARD_Z + 0.003), V(0.014, 0.011, 0.012), r=0.004), 0.004, mat="iron")
        for sy in (1, -1):
            c = V(0, sy * 0.011, GUARD_Z + 0.003)
            S.add(Sphere(c, 0.0062), 0.002, mat="rune")
            M = np.stack([V(1, 0, 0), V(0, 0, 1), V(0, sy, 0)], axis=1)
            S.add(Torus(c, 0.0085, 0.0018, M), 0.001, mat="bronze")
        # crescent pommel
        pc = V(0, 0, POMMEL_Z)
        S.add(Capsule(V(0, 0, GRIP_BOT), pc, 0.009), 0.004, mat="iron")
        cp = []
        for i in range(13):
            u = -1 + 2 * i / 12
            a = u * math.radians(95)
            cp.append(pc + V(math.sin(a) * 0.022, 0, -math.cos(a) * 0.022 + 0.006))
        S.add(Chain(cp, [0.0075 * (1 - 0.7 * abs(-1 + 2 * i / 12) ** 1.6) for i in range(13)], squash=(0.7, 1.0),
                    ref=(0, 1, 0)), 0.004, mat="iron")
        S.add(Sphere(pc, 0.0105), 0.004, mat="iron")
    return S


def blade_painter(kind):
    if kind == "dawn":
        # C1 r2 (board anim-movesets r3: both sabres rendered as blown-out white bars across her face): darker, more
        # matte steel -- the flat of a 0.16-0.3 roughness blade under the 3.0 key light saturated to the actor clamp
        base, edge, fuller, temper = (150, 156, 166), (214, 220, 228), (112, 118, 128), (190, 166, 122)
        metal0 = 0.6
    else:
        base, edge, fuller, temper = (56, 66, 92), (170, 182, 206), (36, 42, 62), (86, 60, 120)
        metal0 = 0.5

    def p_blade(c, pal):
        u = c.attr("blade_u")
        rune = c.paint("rune")
        n1 = c.noise(14.0, 3, 71)
        n2 = c.noise(160.0, 2, 72)
        rgb = np.tile(shaders.srgb(*base), (c.n, 1)) * (1.0 + 0.08 * n1 + 0.04 * n2)[:, None]
        e = shaders.smooth01(u, 0.72, 0.9) + 0.6 * shaders.smooth01(-u, 0.84, 0.95)   # honed edge (+X) bright
        rgb = shaders.mix(rgb, shaders.srgb(*edge), np.clip(e, 0, 1))
        fu = shaders.smooth01(0.22 - np.abs(u + 0.25), 0.0, 0.05)
        rgb = shaders.mix(rgb, shaders.srgb(*fuller), fu * 0.8)
        rgb = shaders.mix(rgb, shaders.srgb(*temper), 0.14 * shaders.smooth01(n1, 0.3, 0.8))
        rgb = shaders.mix(rgb, shaders.srgb(60, 24, 16), rune)
        # C1 r2: brushed flats (rough ~0.52) with a crisper honed edge (~0.36) -- the highlight is an edge line, not
        # a saturated bar (verified: at roughness 0.6 the blade max luma fell 239 -> 180 in the frame-489 repro)
        # (second pass: 0.52 flats still saturated under the showcase 3.0 key -- the in-page A/B only went clean at a
        # uniform 0.6, so the flats sit at ~0.64 and only the honed edge line stays glossy)
        rough = 0.64 + 0.05 * n1 - 0.22 * e + 0.04 * fu + 0.25 * rune
        metal = (metal0 + 0.1 + 0.2 * np.clip(e, 0, 1)) * (1.0 - 0.9 * rune)
        return shaders.out(c.n, rgb, np.clip(rough, 0.3, 0.9), np.clip(metal, 0, 1), rune)
    return p_blade


def p_blued(c, pal):
    rgb, rough, metal, emit = shaders.p_metal(c, pal, "iron")
    return rgb, rough, metal * 0.6, emit


def build_one(kind, args):
    T0 = time.time()
    fast = getattr(args, "fast", False)
    res = 512 if fast else 1024
    meshutil.clear_scene()
    device = pipeline.setup_cycles(getattr(args, "device", "AUTO"))
    name = "weapon_" + kind
    report = {"asset": name, "device": device, "res": res}
    st_hi = np.concatenate([np.linspace(0, 0.86, 260), np.linspace(0.86, 1.0, 60)[1:]])
    blade_hi, co_hi = weapon.blade_mesh("blade_hi", BLADE_Z0, BLADE_LEN, width_fn, thick_fn, n_half=30,
                                        stations=st_hi, fuller=(0.04, 0.7, 0.2, 0.4))
    strokes = weapon.rune_strokes(seed=21 if kind == "dawn" else 33, n=6, s0=0.08, s1=0.42, cell_u=0.1)
    weapon.engrave(blade_hi, co_hi, strokes, BLADE_LEN, half_w, width=0.0016, depth=0.0004)
    meshutil.add_float_attr(blade_hi, "blade_u", co_hi[:, 1])
    st_lo = np.array([0, 0.07, 0.16, 0.26, 0.36, 0.46, 0.56, 0.66, 0.75, 0.83, 0.9, 0.95, 0.98, 1.0])
    blade_lo, co_lo = weapon.blade_mesh("blade_lo", BLADE_Z0, BLADE_LEN, width_fn, thick_fn, n_half=4,
                                        stations=st_lo, fuller=(0.04, 0.7, 0.2, 0.0))
    for o in (blade_hi, blade_lo):
        P = meshutil.get_verts(o)
        P[:, 0] += curve_x(P[:, 2])
        _set_verts(o, P)
    S = hilt_sculpt(kind)
    lo_b, hi_b = V(-0.075, -0.035, POMMEL_Z - 0.04), V(0.075, 0.035, GUARD_Z + 0.06)
    hilt_hi = pipeline.sculpt_mesh(S, "hilt_hi", 0.0008 if fast else 0.0004, lo_b, hi_b)
    hilt_lo = pipeline.lowpoly(S, "hilt_lo", 0.0012, 1700, lo_b, hi_b)
    los, his = [blade_lo, hilt_lo], [blade_hi, hilt_hi]
    report["parts"] = {o.name: meshutil.tri_count(o) for o in los}
    for o, dens in ((blade_lo, 1.0), (hilt_lo, 1.6)):
        allf = np.ones(len(o.data.polygons), bool)
        pipeline.smart_project_faces(o, allf, angle=60.0)
        pipeline.normalize_density(o, allf, dens)
    report["uv_fill"] = pipeline.pack_atlas(los, margin=0.006)
    if kind == "dawn":
        pal = dict(bronze=shaders.srgb(236, 178, 84), bronze_patina=shaders.srgb(120, 90, 50), bronze_patina_amt=0.3,
                   leather_dark=shaders.srgb(62, 38, 26), leather_dark_worn=shaders.srgb(120, 84, 60),
                   iron=shaders.srgb(120, 122, 130), rune=shaders.srgb(255, 170, 70), cloth=shaders.srgb(150, 16, 28))
        glow = np.array([1.0, 0.62, 0.22])
    else:
        pal = dict(bronze=shaders.srgb(200, 150, 90), bronze_patina=shaders.srgb(70, 60, 50), bronze_patina_amt=0.3,
                   leather_dark=shaders.srgb(40, 26, 22), iron=shaders.srgb(62, 70, 92),
                   iron_patina=shaders.srgb(30, 30, 44), iron_patina_amt=0.4, rune=shaders.srgb(255, 60, 40),
                   cloth=shaders.srgb(160, 18, 30))
        glow = np.array([1.0, 0.18, 0.1])
    shaders.assign_bake_materials(hilt_hi, S.materials, prefix="wk_" + kind + "_",
                                  kinds={"rune": "rune", "cloth": "cloth"})
    shaders.paint_mesh(hilt_hi, S.materials, {}, pal, {}, painters={"iron": p_blued} if kind == "dusk" else None)
    blade_hi.data.materials.clear()
    blade_hi.data.materials.append(shaders.bake_material("wk_" + kind + "_blade", "iron"))
    shaders.paint_mesh(blade_hi, ["blade"], {}, pal, {}, painters={"blade": blade_painter(kind)})
    jobs = [(blade_lo, [blade_hi], 0.003, 0.01), (hilt_lo, [hilt_hi], 0.003, 0.008)]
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
    emi = np.clip(prm[..., 2:3], 0, 1) * glow
    rgb, orm, nrm, emi = (pipeline.dilate(x, cov, 12) for x in (rgb, orm, maps["normal"][..., :3], emi))
    pre = "seraphine_" + kind
    tex = dict(
        albedo=pipeline.save_png(rgb, os.path.join(OUT_TEX, pre + "_albedo.png"), pre + "_albedo", "sRGB", True),
        orm=pipeline.save_png(orm, os.path.join(OUT_TEX, pre + "_orm.png"), pre + "_orm", "Non-Color"),
        normal=pipeline.save_png(nrm, os.path.join(OUT_TEX, pre + "_normal.png"), pre + "_normal", "Non-Color"),
        emissive=pipeline.save_png(emi, os.path.join(OUT_TEX, pre + "_emissive.png"), pre + "_emissive", "sRGB", True))
    mat = pipeline.final_material("M_" + name, tex["albedo"], tex["normal"], tex["orm"], tex["emissive"], 3.0)
    for o in los:
        o.data.materials.clear()
        o.data.materials.append(mat)
        pipeline.strip_for_export(o)
    for o in his:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.view_layer.update()
    ob = meshutil.join(los, name)
    report["tris"] = meshutil.tri_count(ob)
    tip_z = BLADE_Z0 + BLADE_LEN
    empties = []
    for nm, loc in (("grip_main", (0.0, 0.0, 0.0)), ("blade_tip", (float(curve_x(tip_z)), 0.0, tip_z))):
        e = bpy.data.objects.new(nm, None)
        e.empty_display_type = "PLAIN_AXES"
        e.empty_display_size = 0.03
        bpy.context.scene.collection.objects.link(e)
        e.location = loc
        e.parent = ob
        empties.append(e)
    report["nodes"] = {e.name: list(e.location) for e in empties}
    bpy.context.view_layer.update()
    out = os.path.join(OUT_MODELS, name + ".glb")
    pipeline.export_glb(out, [ob] + empties, scene_name=name)
    report["glb"] = out
    report["seconds"] = time.time() - T0
    pipeline.write_json(os.path.join(HERE, "out", name + "_report.json"), report)
    pipeline.log(f"DONE {name} in {report['seconds']:.0f}s ({report['tris']} tris)")


def build(args):
    only = getattr(args, "only", None)
    for kind in ("dawn", "dusk"):
        if only and only != kind:
            continue
        build_one(kind, args)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fast", action="store_true")
    ap.add_argument("--device", default="AUTO")
    ap.add_argument("--only", default=None)
    build(ap.parse_args(argv))
