"""Select-screen giant skeletal hand (ui-flow): anatomically sculpted RIGHT hand bones, palm up, fingers rising
behind the hero and curling forward over it (the same pose/skeleton the procedural JS hand used, so the select
set composition is unchanged). The JS side mirrors it for the left hand.

    blender -b --factory-startup --python blender/build_ui_skeletal_hand.py
      -> public/assets/models/ui_skeletal_hand.glb (one mesh 'ui_skeletal_hand', COLOR_0 = grime/age tint)

Anatomy per bone: phalanges = flared base (articular facet) + waisted, dorso-palmar flattened shaft + bicondylar
head (trochlea) ; distal phalanges end in a spade tuft ; metacarpals = squared base + long shaft + round head ;
8 carpals in two rows ; radius (broad distal end + styloid) and ulna (slender, round head + styloid). Joint
spaces are left open (skeleton, not a glove). Surface = fbm pitting. Colour = cavity-dark, ridge-ivory vertex tint.
Coordinates are authored in the JS frame (Y up, +Z toward camera) and converted to Blender (x, -z, y).
"""
import os
import sys
import math
import time
import importlib

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np
import bpy

from lib import sdf, meshutil, pipeline
for _m in (sdf, meshutil, pipeline):
    importlib.reload(_m)
from lib.sdf import V, norm, basis, Sculpt, Sphere, Ellipsoid, RoundCone, Union, Displace

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "public", "assets", "models", "ui_skeletal_hand.glb")
H = float(os.environ.get("HAND_H", "0.011"))
TRIS = int(os.environ.get("HAND_TRIS", "36000"))
LOG = pipeline.LOG


def J(x, y, z):
    """JS frame (Y up, +Z toward camera) -> Blender (Z up, -Y toward camera)."""
    return V(x, -z, y)


def jv(p):
    return J(*p)


LAT = V(1.0, 0.0, 0.0)


def frame(d):
    return basis(d, LAT)  # col0 along bone, col1 lateral, col2 dorso-palmar


JOINTS = []  # (centre, radius) of every joint space: crevice grime in colorize()


def phalanx(a, b, r, kind="mid", gap=0.02):
    """One long bone a->b (Blender coords). kind: 'meta' | 'prox' | 'mid' | 'dist'."""
    a, b = V(a), V(b)
    d = norm(b - a)
    L = float(np.linalg.norm(b - a))
    a2, b2 = a + d * gap, b - d * gap
    JOINTS.append((a, r * 1.5)); JOINTS.append((b, r * 1.5))
    L2 = L - 2 * gap
    M = frame(d)
    lat = M[:, 1]
    parts = []
    # base: flared articular block (wider than deep), concave facet implied by the shaft waist behind it
    bw = 1.14 if kind != "meta" else 1.08
    parts.append(Ellipsoid(a2 + d * (0.13 * L2), (0.12 * L2 + r * 0.2, r * bw, r * 0.86), M))
    # shaft: waisted, slightly flattened dorso-palmar
    s0, s1 = (0.68, 0.56) if kind != "dist" else (0.64, 0.46)
    mid = a2 + d * (0.52 * L2)
    parts.append(RoundCone(a2 + d * (0.14 * L2), mid, r * s0, r * (s0 + s1) * 0.47, squash=(1.0, 0.86), ref=tuple(LAT)))
    end = b2 - d * (r * (0.55 if kind != "dist" else 0.35))
    parts.append(RoundCone(mid, end, r * (s0 + s1) * 0.47, r * s1, squash=(1.0, 0.86), ref=tuple(LAT)))
    if kind == "meta":
        parts.append(Sphere(b2 - d * (r * 0.62), r * 0.72))                    # round metacarpal head
    elif kind == "dist":
        parts.append(Ellipsoid(b2 - d * (r * 0.42), (r * 0.46, r * 0.9, r * 0.44), M))  # spade tuft
    else:
        for sgn in (-1, 1):                                                    # bicondylar trochlea
            parts.append(Sphere(b2 - d * (r * 0.56) + lat * (sgn * r * 0.34), r * 0.5))
    return Union(*parts, k=r * 0.42)


def build():
    S = Sculpt(materials=("bone",), default_mat="bone")
    bones = []
    j = lambda i, k: math.sin(0 * 12.9 + i * 3.1 + k * 1.7) * 0.04

    # --- forearm: radius (thumb side, +x for a right hand here) broad distally, ulna slender with round head
    ra, rb = jv((0.38, -0.7, 1.78)), jv((0.24, 0.98, 0.72))
    bones.append(Union(RoundCone(ra, rb, 0.10, 0.12, squash=(1.0, 0.8), ref=tuple(LAT)),
                       Ellipsoid(rb + norm(rb - ra) * 0.02, (0.1, 0.2, 0.1), frame(norm(rb - ra))),
                       Sphere(rb + V(0.14, 0.0, -0.02), 0.06),                   # radial styloid
                       k=0.06))
    ua, ub = jv((-0.34, -0.7, 1.92)), jv((-0.22, 0.98, 0.76))
    bones.append(Union(RoundCone(ua, ub, 0.13, 0.085, squash=(1.0, 0.85), ref=tuple(LAT)),
                       Sphere(ub, 0.1), Sphere(ub + V(-0.08, 0.02, -0.04), 0.045),  # ulnar head + styloid
                       k=0.05))
    # interosseous waist: the two forearm bones never touch mid-shaft (the gap sells "skeleton")

    # --- carpals: proximal row (4) + distal row (4), irregular pebbles with small joint gaps
    rng = np.random.default_rng(7)
    rows = [(1.07, 0.60, [-0.3, -0.1, 0.1, 0.3], 0.085), (1.08, 0.43, [-0.34, -0.12, 0.1, 0.33], 0.09)]
    for y, z, xs, r in rows:
        for x in xs:
            c = jv((x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.015, 0.015), z + rng.uniform(-0.02, 0.02)))
            M = frame(norm(V(rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), 1.0)))
            bones.append(Ellipsoid(c, (r * 1.05, r * rng.uniform(0.8, 1.0), r * 0.78), M))

    # --- metacarpals + fingers (same skeleton the JS hand used; tips converge in a cupping cradle)
    fx = [-0.56, -0.19, 0.18, 0.54]
    for i, x in enumerate(fx):
        s = [0.82, 1.0, 0.96, 0.78][i]
        side = math.copysign(0.06 + abs(x) * 0.1, x)
        base = (x * 0.5, 1.06, 0.34)
        k = (x * 1.08, 1.06, -0.5)
        p1 = (x * 1.14 + side * 0.4 + j(i, 1), 1.12 + 0.56 * s, -0.98 + j(i, 2))
        p2 = (x * 1.16 + side * 0.9 + j(i, 3), 1.62 + 0.72 * s, -0.86)
        p3 = (x * 0.98 + side * 0.4, 1.98 + 0.6 * s, -0.36 + j(i, 4))
        p4 = (x * 0.8, 1.8 + 0.42 * s, 0.08)
        rr = 0.105 * (0.9 + 0.1 * s)
        bones.append(phalanx(jv(base), jv(k), rr * 1.05, "meta"))
        bones.append(phalanx(jv(k), jv(p1), rr * 0.95, "prox"))
        bones.append(phalanx(jv(p1), jv(p2), rr * 0.86, "prox"))
        bones.append(phalanx(jv(p2), jv(p3), rr * 0.74, "mid"))
        bones.append(phalanx(jv(p3), jv(p4), rr * 0.62, "dist"))
    # --- thumb: metacarpal + proximal + distal, splayed to the side, curling in front of the hero
    t0, t1, t2, t3 = (0.4, 1.05, 0.44), (0.98, 1.22, 0.3), (1.3, 1.66, 0.34), (1.22, 2.0, 0.6)
    bones.append(phalanx(jv(t0), jv(t1), 0.12, "meta"))
    bones.append(phalanx(jv(t1), jv(t2), 0.105, "prox"))
    bones.append(phalanx(jv(t2), jv(t3), 0.085, "dist"))

    for b in bones:
        S.add(Displace(b, 0.0045, 38.0, octaves=3, seed=3), 0.0, "bone")  # hard union keeps joint gaps open
    return S


def colorize(ob):
    """Vertex tint: ivory ridges, umber cavities/joint crevices, a little mottled staining."""
    c_small, c_big = pipeline.curvature(ob, smooth_iters=(2, 10), scale=(30.0, 18.0))
    P = meshutil.get_verts(ob)
    stain = sdf.fbm(P[:, 0] * 1.0, P[:, 1] * 1.0, P[:, 2] * 1.0, 4, 3.5, seed=11)
    jd = np.ones(len(P))
    for c, r in JOINTS:  # 0 at a joint space -> 1 away from it
        q = np.linalg.norm(P - c[None, :], axis=1) / r
        jd = np.minimum(jd, np.clip(q, 0.0, 1.0))
    jg = jd * jd * (3 - 2 * jd)
    # fingertips / high up read lighter (torch-lit, less soil), wrist & forearm roots darker (earth-stained)
    zb = np.clip((P[:, 2] - 0.2) / 2.0, 0.0, 1.0)
    t = np.clip(0.22 + 0.95 * c_small + 0.3 * c_big + 0.28 * stain + 0.32 * jg + 0.15 * zb, 0.0, 1.0)
    dark = np.array([0.13, 0.10, 0.07]); mid = np.array([0.52, 0.48, 0.38]); hi = np.array([0.90, 0.87, 0.77])
    t = t[:, None]
    col = np.where(t < 0.5, dark + (mid - dark) * (t / 0.5), mid + (hi - mid) * ((t - 0.5) / 0.5))
    # vertex colours are exported linear
    col = pipeline.srgb2lin(np.clip(col, 0, 1)).astype(np.float32)
    meshutil.add_color_attr(ob, "Col", col)


def main():
    t0 = time.time()
    meshutil.clear_scene()
    S = build()
    ob = pipeline.lowpoly(S, "ui_skeletal_hand", H, TRIS, symmetry=False, smooth=1)
    for p in ob.data.polygons:
        p.use_smooth = True
    colorize(ob)
    mat = bpy.data.materials.new("bone")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.62
    ob.data.materials.append(mat)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    meshutil.select_only([ob], ob)
    kw = dict(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
              export_texcoords=False, export_normals=True, export_materials="EXPORT", export_animations=False,
              export_vertex_color="ACTIVE", export_all_vertex_colors=False)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError as e:
        LOG("gltf kw fallback:", e)
        for k in ("export_vertex_color", "export_all_vertex_colors"):
            kw.pop(k, None)
        kw["export_colors"] = True
        bpy.ops.export_scene.gltf(**kw)
    LOG(f"[hand] {meshutil.tri_count(ob)} tris -> {OUT} ({os.path.getsize(OUT)/1e6:.2f} MB) in {time.time()-t0:.0f}s")


main()
