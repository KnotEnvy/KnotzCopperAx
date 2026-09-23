"""Skin weights for contract rigs.

method='heat'  Blender automatic weights (bone heat), validated (every vertex weighted, no bone further than
               `max_reach` from a vertex it influences); failure -> falls back to 'sdf'.
method='sdf'   Robust and deterministic: distance to bone segments, penalised when the straight path from the
               vertex to the bone leaves the body (tested against the sculpt SDF, so an arm vertex never binds to
               the torso across the armpit gap and inner thighs never bind the other leg), inverse-power
               falloff, Laplacian smoothing over the mesh, top-4 influences.
Then:  overrides  [(mask_fn(P)->0..1, bone)]  force regions to one bone (head above the jaw line, fists)
       rigid      [vertex index arrays]       make accessories move rigidly (group-averaged weights)
Chains (kilt/hair/cape) use method='sdf' with an `allowed` bone subset and no SDF.
"""
import math
import numpy as np
import bpy

from . import meshutil
from .pipeline import edges_of, nb_mean, log


def bone_segments(arm_ob, names=None, deform_only=True):
    M = np.array(arm_ob.matrix_world)
    out = []
    for b in arm_ob.data.bones:
        if deform_only and not b.use_deform:
            continue
        if names is not None and b.name not in names:
            continue
        h = M[:3, :3] @ np.array(b.head_local) + M[:3, 3]
        t = M[:3, :3] @ np.array(b.tail_local) + M[:3, 3]
        out.append((b.name, h, t))
    return out


def seg_dist(P, a, b):
    ab = b - a
    L2 = max(float(ab @ ab), 1e-12)
    t = np.clip(((P - a) @ ab) / L2, 0.0, 1.0)
    C = a + t[:, None] * ab
    return np.linalg.norm(P - C, axis=1), C, t


def top_k(W, k=4, eps=1e-3):
    if W.shape[1] > k:
        idx = np.argsort(-W, axis=1)[:, k:]
        np.put_along_axis(W, idx, 0.0, axis=1)
    W[W < eps] = 0.0
    s = W.sum(axis=1, keepdims=True)
    bad = s[:, 0] <= 0
    s[bad] = 1.0
    return W / s, bad


def weights_sdf(P, segs, S=None, E=None, power=4.0, side_x=0.025, vis_tol=0.012, vis_k=5, penalty=3.5,
                smooth=4, floor=0.004):
    """Returns W (N, B) for bone segments `segs` [(name, head, tail)]."""
    N, B = len(P), len(segs)
    D = np.empty((N, B))
    CP = np.empty((N, B, 3))
    for j, (nm, a, b) in enumerate(segs):
        D[:, j], CP[:, j], _ = seg_dist(P, a, b)
        if nm.endswith("_L"):
            D[P[:, 0] < -side_x, j] = np.inf
        elif nm.endswith("_R"):
            D[P[:, 0] > side_x, j] = np.inf
    if S is not None and B > 1:
        order = np.argsort(D, axis=1)[:, :min(vis_k, B)]
        rows = np.arange(N)
        for kk in range(order.shape[1]):
            j = order[:, kk]
            C = CP[rows, j]
            worst = np.full(N, -1.0)
            for t in (0.25, 0.5, 0.75):
                Q = P + (C - P) * t
                d = np.concatenate([S.dist(Q[i:i + 60000]) for i in range(0, N, 60000)])
                worst = np.maximum(worst, d)
            bad = worst > vis_tol
            D[rows[bad], j[bad]] *= penalty
    W = np.where(np.isfinite(D), 1.0 / np.maximum(D, floor) ** power, 0.0)
    W /= np.maximum(W.sum(axis=1, keepdims=True), 1e-30)
    if E is not None and smooth:
        for _ in range(smooth):
            W = 0.5 * W + 0.5 * nb_mean(E, W, N)
    W, _ = top_k(W, 4)
    return W


def apply_overrides(P, W, names, overrides):
    for fn, bone in overrides:
        if bone not in names:
            continue
        r = np.clip(fn(P), 0, 1)
        j = names.index(bone)
        W *= (1 - r)[:, None]
        W[:, j] += r
    W, _ = top_k(W, 4)
    return W


def make_rigid(W, groups):
    for g in groups:
        g = np.asarray(g)
        if len(g) == 0:
            continue
        avg = W[g].mean(axis=0)
        W[g] = avg
    W, _ = top_k(W, 4)
    return W


def write_groups(ob, names, W):
    for vg in list(ob.vertex_groups):
        ob.vertex_groups.remove(vg)
    for j, nm in enumerate(names):
        w = W[:, j]
        if (w > 0).any():
            meshutil.vertex_group_from_weights(ob, nm, w)


def read_groups(ob, names):
    """Current vertex-group weights as (N, B) for `names`."""
    N = len(ob.data.vertices)
    W = np.zeros((N, len(names)))
    gi = {vg.index: names.index(vg.name) for vg in ob.vertex_groups if vg.name in names}
    for v in ob.data.vertices:
        for g in v.groups:
            j = gi.get(g.group)
            if j is not None:
                W[v.index, j] = g.weight
    return W


def bind(ob, arm_ob):
    ob.parent = arm_ob
    ob.matrix_parent_inverse = arm_ob.matrix_world.inverted()
    m = ob.modifiers.get("Armature") or ob.modifiers.new("Armature", "ARMATURE")
    m.object = arm_ob
    m.use_vertex_groups = True
    m.use_deform_preserve_volume = False


def heat_weights(ob, arm_ob, names, max_reach=0.35):
    """Blender bone-heat; returns W or None if it failed validation."""
    meshutil.select_only([ob, arm_ob], arm_ob)
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    except Exception as e:
        log("bone heat failed:", e)
        return None
    W = read_groups(ob, names)
    s = W.sum(axis=1)
    if (s <= 1e-6).mean() > 0.001:
        log(f"bone heat: {(s <= 1e-6).sum()} unweighted verts -> fallback")
        return None
    P = meshutil.get_verts(ob, world=True)
    segs = bone_segments(arm_ob, names)
    for j, (nm, a, b) in enumerate(segs):
        d, _, _ = seg_dist(P, a, b)
        if ((W[:, j] > 0.2) & (d > max_reach)).any():
            log(f"bone heat: {nm} reaches too far -> fallback")
            return None
    W, _ = top_k(W, 4)
    return W


def skin(ob, arm_ob, method="sdf", S=None, allowed=None, overrides=(), rigid=(), power=4.0, smooth=4,
         vis_tol=0.012, penalty=3.5):
    """Weight `ob` to `arm_ob` and add the Armature modifier. Returns (names, W)."""
    segs = bone_segments(arm_ob, allowed)
    names = [s[0] for s in segs]
    P = meshutil.get_verts(ob, world=True)
    E = edges_of(ob)
    W = None
    if method == "heat":
        W = heat_weights(ob, arm_ob, names)
        for m in list(ob.modifiers):
            if m.type == "ARMATURE":
                ob.modifiers.remove(m)
    if W is None:
        W = weights_sdf(P, segs, S=S, E=E, power=power, smooth=smooth, vis_tol=vis_tol, penalty=penalty)
        method = "sdf"
    if overrides:
        W = apply_overrides(P, W, names, overrides)
    if rigid:
        W = make_rigid(W, rigid)
    write_groups(ob, names, W)
    bind(ob, arm_ob)
    log(f"skin {ob.name}: {method}, {len(names)} bones, {len(P)} verts")
    return names, W


def rigid_components(ob, vert_mask):
    """Connected components (over mesh edges) of the vertices in vert_mask -> list of index arrays."""
    E = edges_of(ob)
    m = np.asarray(vert_mask, bool)
    E = E[m[E[:, 0]] & m[E[:, 1]]]
    n = len(m)
    parent = np.arange(n)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in E:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
    roots = np.array([find(i) for i in range(n)])
    out = []
    ids = np.nonzero(m)[0]
    for r in np.unique(roots[ids]):
        g = ids[roots[ids] == r]
        if len(g) >= 3:
            out.append(g)
    return out


# ----------------------------------------------------------------------------- deformation QA
def pose_bones_char(arm_ob, pose):
    """Apply {bone: (x, y, z) degrees} rotations in CHARACTER space (see docs/ART_PIPELINE.md) to pose bones.
    Blender space: char +X forward = -Y, +Y up = +Z, +Z right = -X."""
    from mathutils import Euler, Matrix
    C = Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0)))   # columns: char X,Y,Z axes in Blender coords
    arm_ob.data.pose_position = "POSE"
    for pb in arm_ob.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
    # parents first
    order = []

    def walk(b):
        order.append(b)
        for c in b.children:
            walk(c)

    for b in arm_ob.pose.bones:
        if b.parent is None:
            walk(b)
    rest_world = {b.name: arm_ob.data.bones[b.name].matrix_local.to_3x3() for b in order}
    for pb in order:
        e = pose.get(pb.name)
        if not e:
            continue
        R_char = Euler([math.radians(a) for a in e], "XYZ").to_matrix()
        R = C @ R_char @ C.inverted()
        # local rotation so that (at the joint) the bone's world orientation = R * rest (parent at rest)
        Rb = rest_world[pb.name]
        pb.rotation_quaternion = (Rb.inverted() @ R @ Rb).to_quaternion()
    bpy.context.view_layer.update()
