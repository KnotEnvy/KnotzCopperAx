"""Hand vs sabre at rest (attach frame = SOCKET_CONVENTION at socket_hand_X): hand verts inside the weapon (nearest weapon
vertex + its normal, within 12 mm), min clearance to the handle surface, closure. usage: verify_grip.py <body.npz> [delta.npz]"""
import sys, json, numpy as np, glbio
from scipy.spatial import cKDTree
B = np.load(sys.argv[1]); P = B["P"].astype(float)
if len(sys.argv) > 2:
    d = np.load(sys.argv[2]); P = P.copy(); P[d["idx"]] += d["dP"]
w = np.load("/home/knotz2/code/KnotzCopperAx/progress/tmp/seraphine_r29/parts/anim/weights_body.npz"); W = w["W"]; bones = [str(b) for b in w["bones"]]
out = {}
for side, wpn, sx in (("R", "weapon_dawn", -1), ("L", "weapon_dusk", 1)):
    j, b, _, _ = glbio.load(f"/home/knotz2/code/KnotzCopperAx/public/assets/models/{wpn}.glb")
    V, N = [], []
    for m in j["meshes"]:
        for p in m["primitives"]:
            V.append(glbio.acc(j, b, p["attributes"]["POSITION"])); N.append(glbio.acc(j, b, p["attributes"]["NORMAL"]))
    V = np.vstack(V).astype(float); N = np.vstack(N).astype(float)
    S = np.array([0.6391 * sx, -0.0979, 1.0274])
    toB = lambda q: np.c_[S[0] - q[:, 0], S[1] - q[:, 1], S[2] + q[:, 2]]   # weapon local -> Blender (SOCKET_CONVENTION)
    Vb = toB(V); Nb = np.c_[-N[:, 0], -N[:, 1], N[:, 2]]
    hv = np.nonzero(W[:, bones.index("hand_" + side)] + W[:, bones.index("forearm_" + side)] > 0.3)[0]
    tree = cKDTree(Vb); dist, k = tree.query(P[hv])
    inside = (((P[hv] - Vb[k]) * Nb[k]).sum(1) < 0) & (dist < 0.012)
    # handle-only clearance (weapon y in the grip span)
    hs = (V[:, 1] > -0.105) & (V[:, 1] < -0.005)
    th = cKDTree(Vb[hs]); dh, _ = th.query(P[hv])
    near = dh < 0.03
    depth = -((P[hv] - Vb[k]) * Nb[k]).sum(1)
    out[side] = {"weapon": wpn, "hand_verts": int(len(hv)), "inside_weapon": int(inside.sum()), "max_depth_mm": round(float(depth[inside].max()) * 1000, 1) if inside.any() else 0.0, "inside_over_2mm": int((inside & (depth > 0.002)).sum()),
                 "inside_at_weapon_y_mm": sorted(set(int(round(float(V[kk, 1]) * 1000, -1)) for kk in k[inside]))[:12],
                 "verts_within_3mm_of_handle": int((dh < 0.003).sum()), "verts_within_30mm_of_handle": int(near.sum()),
                 "min_dist_to_handle_mm": round(float(dh.min()) * 1000, 1)}
print(json.dumps(out, indent=1))
