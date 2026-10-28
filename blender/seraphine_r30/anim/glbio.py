"""Minimal GLB reader (numpy): json, buffer, accessors, node world matrices."""
import json, struct, numpy as np
CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32, 5122: np.int16, 5120: np.int8}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
def load(path):
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    off = 20 + jl
    bl = struct.unpack("<I", b[off:off + 4])[0]
    bin_ = b[off + 8: off + 8 + bl]
    return j, bin_, b, off + 8
def acc(j, bin_, i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
    dt = CT[a["componentType"]]; n = NC[a["type"]]
    o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", 0)
    item = np.dtype(dt).itemsize * n
    if stride and stride != item:
        raw = np.frombuffer(bin_, np.uint8, count=stride * a["count"], offset=o).reshape(a["count"], stride)[:, :item]
        return np.frombuffer(raw.tobytes(), dt).reshape(a["count"], n)
    return np.frombuffer(bin_, dt, count=a["count"] * n, offset=o).reshape(a["count"], n).copy()
def q2m(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def local(n):
    if "matrix" in n: return np.array(n["matrix"]).reshape(4, 4).T
    M = np.eye(4); s = np.array(n.get("scale", [1, 1, 1]))
    M[:3, :3] = q2m(n.get("rotation", [0, 0, 0, 1])) * s[None]
    M[:3, 3] = n.get("translation", [0, 0, 0]); return M
def world(j):
    par = {}
    for i, n in enumerate(j["nodes"]):
        for c in n.get("children", []): par[c] = i
    W = {}
    def g(i):
        if i in W: return W[i]
        M = local(j["nodes"][i]); W[i] = (g(par[i]) @ M) if i in par else M; return W[i]
    for i in range(len(j["nodes"])): g(i)
    return {j["nodes"][i].get("name", str(i)): W[i] for i in W}
