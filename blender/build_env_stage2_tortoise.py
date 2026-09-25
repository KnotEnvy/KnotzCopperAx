"""Stage 2 hero asset: Old Shellfather's head + neck (skinned, 4 bones) and a front leg (rigid), for Shellback Crossing.

Authored at 1/10 scale (1 Blender unit = 10 m in game; the stage scales the GLB x10). Blender coords: Z up, the
tortoise faces -Y (glTF +Z). The neck emerges from the shell at the origin and rises forward to a blunt, heavy-lidded
head with a hooked keratin beak; skin is pebbly scales that grow into big plates on the crown, deep wrinkle folds
bunch at the neck base, a loose dewlap hangs under the throat; moss and pale lichen grow on up-facing surfaces.
The leg is a scaled elephantine column (origin at the shoulder, hanging -Z) with big armour scales on its front.

Vertex colour COLOR_0 (linear): rgb = painted albedo (AO + seams baked in), a = eye glow mask.
Bones (neck mesh): neck_1 -> neck_2 -> neck_3 -> head (the stage sways them).
Run:  blender -b --factory-startup -P blender/build_env_stage2_tortoise.py [-- --fast]
Out:  public/assets/models/env_stage2_tortoise.glb
"""
import os
import sys
import importlib
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import bpy
import numpy as np
from lib import sdf, meshutil, pipeline
for _m in (sdf, meshutil, pipeline):
    importlib.reload(_m)
from lib.sdf import V, Sculpt, Sphere, Ellipsoid, Capsule, RoundCone, Union, Chain, Func, Displace, Bounded

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "public", "assets", "models", "env_stage2_tortoise.glb")
ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
FAST = "--fast" in ARGV
H = 0.02 if FAST else 0.0125


# ----------------------------------------------------------------------------- cellular (scale/plate) pattern
def cells(X, Y, Z, s, seed=0):
    """Jittered-grid voronoi: returns (edge distance F2-F1 in units, cell id hash). s = cell size."""
    px, py, pz = X / s, Y / s, Z / s
    ix, iy, iz = np.floor(px), np.floor(py), np.floor(pz)
    f1 = np.full(X.shape, 1e9)
    f2 = np.full(X.shape, 1e9)
    cid = np.zeros(X.shape)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cx, cy, cz = ix + dx, iy + dy, iz + dz
                h = sdf._hash(cx.astype(np.int64), cy.astype(np.int64), cz.astype(np.int64), seed)
                h2 = sdf._hash(cx.astype(np.int64), cy.astype(np.int64), cz.astype(np.int64), seed + 17)
                h3 = sdf._hash(cx.astype(np.int64), cy.astype(np.int64), cz.astype(np.int64), seed + 31)
                qx, qy, qz = cx + 0.15 + 0.7 * h, cy + 0.15 + 0.7 * h2, cz + 0.15 + 0.7 * h3
                d = np.sqrt((px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2)
                nearer = d < f1
                f2 = np.where(nearer, f1, np.minimum(f2, d))
                cid = np.where(nearer, h, cid)
                f1 = np.where(nearer, d, f1)
    return (f2 - f1) * s * 0.5, cid


def smooth01(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


# neck spine (Blender coords). Joint positions double as bone heads.
NECK = [V(0, 0.42, -0.12), V(0, 0.0, 0.04), V(0, -0.55, 0.30), V(0, -1.05, 0.60), V(0, -1.45, 0.82), V(0, -1.78, 0.93)]
NECK_R = [0.56, 0.54, 0.47, 0.41, 0.365, 0.34]
HEAD_C = V(0, -2.02, 1.02)


def neck_param(X, Y, Z):
    """Arc-length parameter along the neck polyline (+ head extension) and the distance to it."""
    pts = NECK + [V(0, -2.2, 1.0), V(0, -2.6, 0.9)]
    P = np.stack([X, Y, Z], -1)
    best = np.full(X.shape, 1e9)
    s = np.zeros(X.shape)
    acc = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ab = b - a
        L = float(np.linalg.norm(ab))
        t = np.clip(((P - a) @ ab) / (L * L), 0, 1)
        q = a + t[..., None] * ab
        d = np.linalg.norm(P - q, axis=-1)
        m = d < best
        best = np.where(m, d, best)
        s = np.where(m, acc + t * L, s)
        acc += L
    return s, best


def skin_field(base, seam_amp, scale_fn, seed):
    """Wrap `base` with a scale/plate relief: grooves along voronoi seams (+d = pushed in) and a slight dome per scale."""
    def fn(X, Y, Z):
        X, Y, Z = np.broadcast_arrays(X, Y, Z)
        d = base.d(X, Y, Z)
        near = np.abs(d) < 0.06
        if not np.any(near):
            return d
        x, y, z = X[near], Y[near], Z[near]
        sz = scale_fn(x, y, z)
        e, _ = cells(x, y, z, sz, seed)
        groove = 1.0 - smooth01(0.0, 0.16 * sz, e)
        dome = smooth01(0.1 * sz, 0.45 * sz, e)
        out = d.copy()
        out[near] = d[near] + seam_amp * sz * (groove * 0.9 - dome * 0.25)
        return out
    return Bounded(Func(fn, base.lo - 0.05, base.hi + 0.05), base.lo - 0.05, base.hi + 0.05)


def neck_scale(x, y, z):
    s, _ = neck_param(x, y, z)
    crown = smooth01(0.0, 0.25, z - HEAD_C[2] - 0.05) * smooth01(1.9, 2.3, s)
    return 0.032 + 0.05 * crown + 0.012 * smooth01(1.0, 0.0, s)


def build_head():
    S = Sculpt(materials=("skin", "beak", "eye"), default_mat="skin")
    parts = []
    parts.append(Chain(NECK, NECK_R, squash=(0.92, 1.0), ref=(0, 0, 1), k=0.04))
    parts.append(Ellipsoid(V(0, -0.85, 0.2), V(0.34, 0.55, 0.3)))                      # dewlap mass under the throat
    parts.append(Ellipsoid(V(0, -1.35, 0.6), V(0.25, 0.35, 0.24)))
    # cranium + snout (blunt, wedge-ish), cheeks, jaw
    parts.append(Ellipsoid(HEAD_C, V(0.37, 0.5, 0.31)))
    parts.append(Ellipsoid(V(0, -2.36, 0.96), V(0.28, 0.27, 0.24)))
    parts.append(Ellipsoid(V(0.19, -2.12, 0.9), V(0.17, 0.26, 0.2)))
    parts.append(Ellipsoid(V(-0.19, -2.12, 0.9), V(0.17, 0.26, 0.2)))
    parts.append(Ellipsoid(V(0, -2.2, 0.74), V(0.27, 0.38, 0.14)))                     # lower jaw
    body = Union(*parts, k=0.09)

    # wrinkle folds: rings around the neck, deepest at the base where the skin bunches out of the shell
    def folds(X, Y, Z):
        X, Y, Z = np.broadcast_arrays(X, Y, Z)
        d = body.d(X, Y, Z)
        near = np.abs(d) < 0.08
        if not np.any(near):
            return d
        s, _ = neck_param(X[near], Y[near], Z[near])
        w = smooth01(1.75, 1.2, s) * (0.35 + 0.65 * smooth01(0.9, 0.05, s))
        ph = s * 38.0 + 1.3 * np.sin(X[near] * 9.0 + s * 3.0)
        out = d.copy()
        out[near] = d[near] + 0.018 * w * (np.abs(np.sin(ph)) - 0.5)
        return out
    folded = Bounded(Func(folds, body.lo - 0.05, body.hi + 0.05), body.lo - 0.05, body.hi + 0.05)
    skin = skin_field(folded, 0.22, neck_scale, 5)
    S.add(Displace(skin, 0.006, 11.0, octaves=2, seed=3), 0.0, "skin")

    # beak: keratin sheath with a hooked tip, cutting mouth line, nostrils
    beak_u = Union(Ellipsoid(V(0, -2.47, 0.86), V(0.235, 0.2, 0.12)), RoundCone(V(0, -2.5, 0.86), V(0, -2.66, 0.73), 0.11, 0.035), k=0.05)
    S.add(beak_u, 0.04, "beak")
    S.add(Ellipsoid(V(0, -2.38, 0.7), V(0.24, 0.24, 0.085)), 0.04, "beak")               # lower beak
    S.sub(Ellipsoid(V(0, -2.3, 0.785), V(0.3, 0.44, 0.012)), 0.012)                      # mouth line
    for sx in (-1, 1):
        S.sub(Sphere(V(sx * 0.05, -2.6, 0.99), 0.022), 0.01)                              # nostrils
        # eye: socket, ball, heavy brow ridge + lids
        E = V(sx * 0.265, -2.24, 1.1)
        S.sub(Sphere(E, 0.09), 0.02)
        S.add(Sphere(E + V(-sx * 0.012, 0.0, 0.0), 0.068), 0.0, "eye")
        S.add(Capsule(E + V(-sx * 0.1, 0.1, 0.12), E + V(sx * 0.03, -0.1, 0.07), 0.055), 0.05, "skin")      # brow
        S.add(Capsule(E + V(-sx * 0.02, 0.07, 0.035), E + V(-sx * 0.0, -0.07, 0.03), 0.04), 0.02, "skin")   # upper lid (heavy)
        S.add(Capsule(E + V(-sx * 0.01, 0.06, -0.05), E + V(-sx * 0.0, -0.06, -0.045), 0.03), 0.02, "skin") # lower lid
    S.paint_mat(Union(Ellipsoid(V(0, -2.47, 0.86), V(0.25, 0.22, 0.135)), RoundCone(V(0, -2.5, 0.86), V(0, -2.66, 0.73), 0.125, 0.045), Ellipsoid(V(0, -2.38, 0.69), V(0.25, 0.25, 0.1)), k=0.03), "beak")
    for sx in (-1, 1):
        S.paint_mat(Sphere(V(sx * 0.253, -2.24, 1.1), 0.074), "eye")
    return S


def build_leg():
    S = Sculpt(materials=("skin",), default_mat="skin")
    col = Chain([V(0, 0.05, 0.1), V(0, 0, -0.35), V(0, -0.08, -0.8), V(0, -0.12, -1.15)], [0.3, 0.27, 0.24, 0.25], squash=(0.8, 1.0), ref=(0, -1, 0), k=0.05)
    foot = Ellipsoid(V(0, -0.2, -1.22), V(0.27, 0.3, 0.1))
    claws = [RoundCone(V(x, -0.36, -1.2), V(x * 1.2, -0.5, -1.25), 0.05, 0.02) for x in (-0.16, -0.06, 0.05, 0.15)]
    body = Union(col, foot, *claws, k=0.04)

    def leg_scale(x, y, z):
        front = smooth01(0.0, -0.2, y)             # big armour scales on the front (-Y) face
        return 0.03 + 0.05 * front
    S.add(Displace(skin_field(body, 0.3, leg_scale, 9), 0.005, 12.0, octaves=2, seed=4), 0.0, "skin")
    return S


# ----------------------------------------------------------------------------- vertex paint
def srgb(h):
    h = h.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def paint(ob, S, kind):
    me = ob.data
    P = meshutil.get_verts(ob)
    N = pipeline.vertex_normals(ob)
    n = len(P)
    # AO from the field (3 probes along the normal)
    occ = np.zeros(n)
    for dk, wk in ((0.015, 0.5), (0.04, 0.3), (0.09, 0.2)):
        f = S.dist(P + N * dk)
        occ += wk * np.clip((dk - f) / dk, 0, 1)
    ao = np.clip(1.0 - occ * 1.3, 0.25, 1.0)
    X, Y, Z = P[:, 0], P[:, 1], P[:, 2]
    if kind == "head":
        s, _ = neck_param(X, Y, Z)
        sz = neck_scale(X, Y, Z)
    else:
        s = np.zeros(n)
        sz = 0.03 + 0.05 * smooth01(0.0, -0.2, Y)
    e, cid = cells(X, Y, Z, sz, 5 if kind == "head" else 9)
    seam = 1.0 - smooth01(0.0, 0.2 * sz, e)
    nz = N[:, 2]
    noise = sdf.fbm(X, Y, Z, 3, 6.0, seed=11)
    base = srgb("#5d5c4a") * (0.8 + 0.4 * cid)[:, None]
    base = base * (0.85 + 0.3 * noise)[:, None]
    throat = smooth01(-0.1, -0.6, nz)[:, None]
    base = base * (1 - throat) + srgb("#8e7f5c") * throat
    lighttop = smooth01(0.2, 0.9, nz)[:, None] * 0.25
    base = base * (1 - lighttop) + srgb("#8a8a74") * lighttop
    col = base * (1 - 0.6 * seam)[:, None]
    # moss + lichen on up-facing surfaces (heavier on the neck base, and the crown)
    mossn = sdf.fbm(X, Y, Z, 4, 4.0, seed=23)
    moss = smooth01(0.35, 0.85, nz) * smooth01(0.45, 0.62, mossn + 0.12 * seam)
    if kind == "head":
        moss *= 0.6 + 0.4 * smooth01(1.2, 0.2, s)
    else:
        moss *= smooth01(-0.7, -0.1, Z)
    col = col * (1 - moss[:, None]) + srgb("#48662a") * moss[:, None] * (0.8 + 0.4 * noise[:, None])
    lich = smooth01(0.66, 0.74, sdf.fbm(X, Y, Z, 3, 9.0, seed=41)) * (1 - moss) * smooth01(-0.2, 0.5, nz)
    col = col * (1 - 0.7 * lich[:, None]) + srgb("#a9b39a") * 0.7 * lich[:, None]
    # wet waterline darkening on the leg / neck base
    if kind == "leg":
        wet = smooth01(-0.55, -0.8, Z)
        col = col * (1 - 0.45 * wet[:, None])
    glow = np.zeros(n)
    if "mat_id" in me.attributes:
        mid = np.zeros(n, np.float32)
        me.attributes["mat_id"].data.foreach_get("value", mid)
        beak = (np.abs(mid - 1) < 0.5)
        eye = (np.abs(mid - 2) < 0.5)
        bk = srgb("#2c2824") * (0.8 + 0.5 * noise)[:, None]
        edge = smooth01(0.6, 0.9, sdf.fbm(X, Y, Z, 2, 20.0, seed=5))[:, None]
        bk = bk * (1 - edge * 0.5) + srgb("#5e5446") * edge * 0.5
        col[beak] = bk[beak]
        # amber iris with a dark slit pupil, lit wet highlight comes from the renderer
        E = np.stack([np.sign(X) * 0.265, np.full(n, -2.24), np.full(n, 1.1)], -1)
        r = np.linalg.norm(P - E, axis=1)
        out = (P - E) / np.maximum(r[:, None], 1e-6)
        pupil = smooth01(0.28, 0.18, np.abs(out[:, 1] + 0.0)) * smooth01(0.1, 0.35, np.abs(out[:, 0]))
        iris = srgb("#d49a34") * (1 - pupil)[:, None] + srgb("#120d08") * pupil[:, None]
        col[eye] = iris[eye]
        glow[eye] = (1 - pupil[eye]) * 0.8
    col = col * ao[:, None]
    meshutil.add_color_attr(ob, "Col", np.concatenate([col, glow[:, None]], axis=1).astype(np.float32))


# ----------------------------------------------------------------------------- rig
BONES = [("neck_1", 1, 2), ("neck_2", 2, 3), ("neck_3", 3, 4), ("head", 5, None)]


def rig_neck(ob):
    arm_data = bpy.data.armatures.new("tortoise_rig")
    arm = bpy.data.objects.new("tortoise_rig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    prev = None
    for name, a, b in BONES:
        eb = arm_data.edit_bones.new(name)
        eb.head = tuple(NECK[a])
        eb.tail = tuple(NECK[b]) if b is not None else (0.0, -2.35, 1.02)
        if prev:
            eb.parent = prev
            eb.use_connect = False
        prev = eb
    bpy.ops.object.mode_set(mode="OBJECT")
    # weights by arc length along the spine: joints at the bone heads, 0.18 unit blends
    P = meshutil.get_verts(ob)
    s, _ = neck_param(P[:, 0], P[:, 1], P[:, 2])
    cum = [0.0]
    pts = NECK + [V(0, -2.2, 1.0), V(0, -2.6, 0.9)]
    for i in range(len(pts) - 1):
        cum.append(cum[-1] + float(np.linalg.norm(pts[i + 1] - pts[i])))
    joints = [cum[2], cum[3], cum[5]]           # neck_1|neck_2, neck_2|neck_3, neck_3|head
    bw = 0.18
    t = [smooth01(j - bw, j + bw, s) for j in joints]
    W = [1 - t[0], t[0] * (1 - t[1]), t[1] * (1 - t[2]), t[2]]
    for (name, _, _), w in zip(BONES, W):
        meshutil.vertex_group_from_weights(ob, name, w)
    mod = ob.modifiers.new("arm", "ARMATURE")
    mod.object = arm
    ob.parent = arm
    return arm


def mesh_from(S, name, target, lo=None, hi=None):
    t0 = time.time()
    ob = pipeline.sculpt_mesh(S, name, H, lo, hi, attrs=True, face_mats=False)
    meshutil.decimate(ob, target, symmetry=True)
    meshutil.triangulate(ob)
    print(name, "tris", meshutil.tri_count(ob), f"{time.time() - t0:.1f}s", flush=True)
    return ob


def main():
    meshutil.clear_scene()
    Sh = build_head()
    neck = mesh_from(Sh, "tortoise_neck", 16000 if FAST else 26000)
    paint(neck, Sh, "head")
    Sl = build_leg()
    leg = mesh_from(Sl, "tortoise_leg", 4000 if FAST else 7000)
    paint(leg, Sl, "leg")
    for ob in (neck, leg):
        me = ob.data
        for a in list(me.attributes):
            if a.name.startswith("p_") or a.name == "mat_id":
                me.attributes.remove(a)
        for p in me.polygons:
            p.use_smooth = True
    arm = rig_neck(neck)
    leg.location = (2.0, 0, 0)      # side by side in the file; the stage places each node itself
    meshutil.select_only([arm, neck, leg], arm)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    kw = dict(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
              export_skins=True, export_animations=False, export_texcoords=False, export_normals=True,
              export_materials="NONE", export_def_bones=False, export_rest_position_armature=True,
              export_influence_nb=4)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color="ACTIVE")
    except TypeError:
        bpy.ops.export_scene.gltf(**kw, export_colors=True)
    print("WROTE", OUT, os.path.getsize(OUT), flush=True)


main()
