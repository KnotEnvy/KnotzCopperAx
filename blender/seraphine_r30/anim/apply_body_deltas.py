"""r30: apply vertex-indexed position deltas (npz {idx, dP[, body_sha]}) to a body.npz and refresh the per-corner normals N.

body.npz stores N = plain area-weighted smooth vertex normals per corner (checked on r29 65fdf212: dot 1.0000 at p1 everywhere), so
N is recomputed the same way on the corners of every vertex touching a moved face (identical elsewhere). Each delta must land
on vertices that still sit where its base body had them (--base, default r29 frozen): a delta never overwrites another
fixer's moves; deltas must be disjoint.

usage: ~/kca-assets/venv/bin/python -I apply_body_deltas.py <in body.npz> <out body.npz> <delta.npz> [<delta.npz> ...] [--base <r29 body.npz>]
"""
import sys, json, hashlib, os
import numpy as np

ROOT = "/home/knotz2/code/KnotzCopperAx"


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def vnormals(P, F):
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    acc = np.zeros_like(P)
    for c in range(3):
        np.add.at(acc, F[:, c], fn)
    return acc / np.maximum(np.linalg.norm(acc, axis=1), 1e-12)[:, None]


def main():
    args = sys.argv[1:]
    base = os.path.join(ROOT, "progress/tmp/seraphine_r29/frozen/body/body.npz")
    if "--base" in args:
        i = args.index("--base"); base = args[i + 1]; del args[i:i + 2]
    src, dst, deltas = args[0], args[1], args[2:]
    Z = np.load(src); D = {k: Z[k] for k in Z.files}
    B0 = np.load(base)["P"].astype(np.float64)
    P = D["P"].astype(np.float64); F = D["F"]
    seen = np.zeros(len(P), bool); rep = {"in": src, "in_sha": sha(src), "base_sha": sha(base), "deltas": []}
    for dp in deltas:
        d = np.load(dp); idx = d["idx"].astype(np.int64)
        if seen[idx].any():
            raise SystemExit(f"{dp}: overlaps an earlier delta ({int(seen[idx].sum())} verts)")
        off = np.abs(P[idx] - B0[idx]).max()
        if off > 1e-6:
            raise SystemExit(f"{dp}: {int((np.abs(P[idx] - B0[idx]).max(1) > 1e-6).sum())} of its verts were already moved in {src} (max {off * 1000:.2f} mm)")
        P[idx] += d["dP"].astype(np.float64); seen[idx] = True
        rep["deltas"].append({"file": dp, "sha": sha(dp), "verts": int(len(idx)), "max_mm": round(float(np.linalg.norm(d["dP"], axis=1).max()) * 1000, 2)})
    vn = vnormals(P, F)
    touched_f = np.isin(F, np.nonzero(seen)[0]).any(1)
    tv = np.zeros(len(P), bool); tv[np.unique(F[touched_f])] = True
    N = D["N"].astype(np.float64).copy()
    cm = tv[F]
    N[cm] = vn[F[cm]]
    D["P"] = P.astype(Z["P"].dtype); D["N"] = N.astype(Z["N"].dtype)
    tmp = dst + ".tmp.npz"; np.savez(tmp, **D); os.replace(tmp, dst)
    rep.update({"out": dst, "out_sha": sha(dst), "corners_renormalised": int(cm.sum())})
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
