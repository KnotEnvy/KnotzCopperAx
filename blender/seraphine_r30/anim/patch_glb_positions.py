"""Preview only: add a body.npz position delta (Blender metres, vertex-indexed) to a GLB's body primitive (rest-position match
< 0.2 mm, every split GLB vertex of a body vertex), recompute smooth normals on the touched triangles (position-welded across UV
splits), update the POSITION min/max, write a new GLB. Joints/weights/UV/tangents untouched.
usage: patch_glb_positions.py <in.glb> <body.npz> <delta.npz> <out.glb>"""
import sys, json, struct, numpy as np, glbio
from scipy.spatial import cKDTree
gi, bp, dp, go = sys.argv[1:5]
j, binb, raw, binoff = glbio.load(gi)
binb = bytearray(binb)
B = np.load(bp); Pb = B["P"].astype(np.float64); D = np.load(dp)
G = np.c_[Pb[:, 0], Pb[:, 2], -Pb[:, 1]]
dG = np.zeros_like(G); d = D["dP"].astype(np.float64); dG[D["idx"]] = np.c_[d[:, 0], d[:, 2], -d[:, 1]]
mesh = [m for m in j["meshes"] if m["name"] == "hero_seraphine_mesh"][0]
prim = mesh["primitives"][0]
ia, na = prim["attributes"]["POSITION"], prim["attributes"]["NORMAL"]
P = glbio.acc(j, binb, ia).astype(np.float64); Nn = glbio.acc(j, binb, na).astype(np.float64)
I = glbio.acc(j, binb, prim["indices"]).reshape(-1, 3).astype(np.int64)
dist, k = cKDTree(G).query(P)
m = (dist < 2e-4) & np.isin(k, D["idx"])
P2 = P.copy(); P2[m] += dG[k[m]]
touched = np.isin(I, np.nonzero(m)[0]).any(1)
# welded smooth normals on the touched region
key = np.round(P2 * 1e5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel()
fn = np.cross(P2[I[:, 1]] - P2[I[:, 0]], P2[I[:, 2]] - P2[I[:, 0]])
acc = np.zeros((wid.max() + 1, 3))
for c in range(3): np.add.at(acc, wid[I[:, c]], fn)
vt = np.zeros(len(P2), bool); vt[np.unique(I[touched])] = True
nn = acc[wid[vt]]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-12)[:, None]
N2 = Nn.copy(); N2[vt] = nn
def put(ai, arr):
    a = j["accessors"][ai]; bv = j["bufferViews"][a["bufferView"]]
    o = bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride", 0) or 12
    for i in range(a["count"]):
        binb[o + i * st: o + i * st + 12] = np.asarray(arr[i], np.float32).tobytes()
put(ia, P2); put(na, N2)
j["accessors"][ia]["min"] = P2.min(0).astype(np.float32).tolist(); j["accessors"][ia]["max"] = P2.max(0).astype(np.float32).tolist()
js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * ((4 - len(js) % 4) % 4)
bb = bytes(binb); bb += b"\0" * ((4 - len(bb) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(bb)
out = struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bb), 0x004E4942) + bb
open(go, "wb").write(out)
print(json.dumps({"glb_verts_moved": int(m.sum()), "body_verts_in_delta": int(len(D["idx"])), "normals_recomputed": int(vt.sum()), "out": go}))
