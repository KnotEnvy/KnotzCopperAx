"""r30 body (positions only; vertex count/order FROZEN = r29 body 65fdf212...).
Reads the r29 frozen body, adds deltoid caps + upper-arm mass (biceps/triceps) on both arms, optionally applies HEAD's
vertex-indexed face delta (progress/tmp/seraphine_r30/head/head_delta.npz: idx, dP), then writes body.npz into the r30
team folder (parts/body + frozen/body) and re-stamps the anim weights file with the new body sha (same topology).

  ~/kca-assets/venv/bin/python -I body_r30.py [--head-delta PATH] [--no-arms] [--dry]
"""
import argparse, hashlib, json, os, shutil, sys, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
sys.path.insert(0, str(ROOT / "blender"))
R29 = ROOT / "progress/tmp/seraphine_r29/frozen"
TEAM = ROOT / "progress/tmp/seraphine_r30/body-armour/team"
os.environ.setdefault("KCA_SERAPHINE_TEAM", str(TEAM))
import seraphine_r29_team as T  # noqa: E402

CONFIG = {
    # mm, along the upper-arm axis t (0 = shoulder joint, 1 = elbow joint); sides: top = lateral/upper, front = -Y
    "deltoid": {"t": .12, "w": .18, "top": 13.0, "front": 8.5, "back": 8.0},
    "biceps": {"t": .52, "w": .20, "amp": 9.5},
    "triceps": {"t": .40, "w": .22, "amp": 9.0},
    "general": {"t": .50, "w": .32, "amp": 3.0},
    "smooth_passes": 6,
}


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def gauss(t, c, w):
    return np.exp(-((t - c) / w) ** 2)


def adjacency(F, n):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    e = np.unique(e, axis=0)
    return e


def laplace(D, E, n, passes, keep=None):
    for _ in range(passes):
        acc = np.zeros_like(D); cnt = np.zeros(n)
        np.add.at(acc, E[:, 0], D[E[:, 1]]); np.add.at(cnt, E[:, 0], 1)
        avg = acc / np.maximum(cnt, 1)[:, None]
        D = .5 * D + .5 * avg
    return D


def arm_field(P, R, Wa, bones, side):
    c = CONFIG
    a = R.joints[f"upperarm_{side}"]; b = R.joints[f"forearm_{side}"]
    L = np.linalg.norm(b - a); ax = (b - a) / L
    def perp(v):
        v = np.asarray(v, float) - ax * (np.asarray(v, float) @ ax); return v / np.linalg.norm(v)
    front = perp([0, -1, 0]); below = perp([0, 0, -1]); top = -below
    t = (P - a) @ ax / L
    rad = P - a - np.outer(t * L, ax)
    rh = rad / np.maximum(np.linalg.norm(rad, axis=1, keepdims=True), 1e-9)
    f = rh @ front; u = rh @ top
    fr, bk, tp = np.maximum(f, 0), np.maximum(-f, 0), np.maximum(u, 0)
    under = np.maximum(-u, 0)                      # medial/underside: faces the torso -> no push
    w_ua = Wa[:, bones.index(f"upperarm_{side}")]; w_cl = Wa[:, bones.index(f"clavicle_{side}")]
    d = c["deltoid"]; dt = gauss(t, d["t"], d["w"])
    # deltoid cap: also on the clavicle-weighted acromion skin lateral of the joint (squarer shoulder line)
    dmask = np.clip((w_ua + w_cl * np.clip((t + .10) / .12, 0, 1) - .10) / .45, 0, 1)
    dmask = dmask * dmask * (3 - 2 * dmask)
    deltoid = dt * (d["top"] * tp + d["front"] * fr ** 1.2 + d["back"] * bk ** 1.2) * (1 - under) ** 2 * dmask
    amp = 0 * t
    amp += gauss(t, c["biceps"]["t"], c["biceps"]["w"]) * c["biceps"]["amp"] * fr ** 1.5
    amp += gauss(t, c["triceps"]["t"], c["triceps"]["w"]) * c["triceps"]["amp"] * bk ** 1.5
    amp += gauss(t, c["general"]["t"], c["general"]["w"]) * c["general"]["amp"]
    amp *= (1 - under) ** 2
    mask = np.clip((w_ua - .10) / .45, 0, 1); mask = mask * mask * (3 - 2 * mask)
    amp = amp * mask + deltoid
    amp *= (t > -.25) & (t < 1.05)
    return rh * (amp / 1000.0)[:, None]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--head-delta", default=None)
    ap.add_argument("--grip-delta", default=None, help="ANIM's vertex-indexed hand/grip delta (idx, dP)")
    ap.add_argument("--no-arms", action="store_true")
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    base = T.load_part(str(R29 / "body"), "body")
    ck = json.load(open(R29 / "body/body_ckpt.json"))
    assert sha(R29 / "body/body.npz") == "65fdf2121e28f469a3895ab9c24a0a62a3a30caf11e506c0ae8ebe1a56202e79"
    P0 = base["P"].copy(); F = base["F"]; n = len(P0)
    zw = np.load(R29 / "weights_body.npz"); Wa = zw["W"]; wb = [str(x) for x in zw["bones"]]
    R = T.Rig()
    E = adjacency(F, n)
    D = np.zeros_like(P0)
    rep = {"ts": time.strftime("%Y-%m-%d %H:%M"), "base_sha": ck["body_sha"]}
    if not a.no_arms:
        for side in "LR":
            D += arm_field(P0, R, Wa, wb, side)
        D = laplace(D, E, n, CONFIG["smooth_passes"])
        mag = np.linalg.norm(D, axis=1)
        rep["arms"] = {"moved_verts": int((mag > 1e-4).sum()), "max_mm": round(float(mag.max() * 1000), 2),
                       "head_region_max_mm": round(float(mag[P0[:, 2] > 1.52].max() * 1000), 3)}
    P = P0 + D
    if a.head_delta:
        h = np.load(a.head_delta); idx = h["idx"].astype(int); dP = h["dP"].astype(float)
        assert idx.max() < n and len(idx) == len(dP)
        overlap = np.linalg.norm(D[idx], axis=1).max() if len(idx) else 0
        P[idx] += dP
        rep["head_delta"] = {"path": str(a.head_delta), "sha": sha(a.head_delta), "verts": int(len(idx)),
                             "max_mm": round(float(np.linalg.norm(dP, axis=1).max() * 1000), 2),
                             "overlap_with_arm_edit_mm": round(float(overlap * 1000), 3)}
    if a.grip_delta:
        g = np.load(a.grip_delta); gi = g["idx"].astype(int); gd = g["dP"].astype(float)
        assert gi.max() < n and len(gi) == len(gd)
        ov_arm = np.linalg.norm(D[gi], axis=1).max() if len(gi) else 0
        ov_head = len(np.intersect1d(gi, idx)) if a.head_delta else 0
        P[gi] += gd
        rep["grip_delta"] = {"path": str(a.grip_delta), "sha": sha(a.grip_delta), "verts": int(len(gi)),
                             "body_sha": str(g["body_sha"]) if "body_sha" in g.files else None,
                             "max_mm": round(float(np.linalg.norm(gd, axis=1).max() * 1000), 2),
                             "overlap_with_arm_edit_mm": round(float(ov_arm * 1000), 3), "overlap_with_head_verts": int(ov_head)}
    # corner normals: keep the r29 split structure, rotate onto the new smooth normals where verts moved
    N0s = T.normals_smooth(P0, F); N1s = T.normals_smooth(P, F)
    N = base["N"] + (N1s - N0s)
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-12)
    moved = np.linalg.norm(P - P0, axis=1) > 1e-6
    N = np.where(moved[F][..., None], N, base["N"])
    rep["moved_total"] = int(moved.sum())
    if a.dry:
        print(json.dumps(rep, indent=2)); np.save(HERE / "dry_P.npy", P); return
    for d in (TEAM / "parts/body", TEAM / "frozen/body"):
        d.mkdir(parents=True, exist_ok=True)
        meta = dict(base["meta"]); meta["notes"] = (meta.get("notes", "") + " | r30 body-armour: deltoid caps + upper-arm mass"
                                                    + (" + HEAD face delta" if a.head_delta else "") + " (positions only)")
        T.save_part(str(d), "body", P=P, F=F, UV=base["UV"], N=N, W=base["W"], bones=base["bones"], tile="skin",
                    meta={k: v for k, v in meta.items() if k not in ("format", "name", "tile", "tris", "verts", "rig_sha", "frame")})
    new_sha = sha(TEAM / "parts/body/body.npz")
    assert new_sha == sha(TEAM / "frozen/body/body.npz")
    ck2 = dict(ck, body_sha=new_sha, r30={"base_sha": ck["body_sha"], **rep})
    for d in (TEAM / "parts/body", TEAM / "frozen/body"):
        json.dump(ck2, open(d / "body_ckpt.json", "w"), indent=2)
    # anim weights: same topology -> same rows; re-stamp the body sha (ANIM re-validates on the release)
    src = ROOT / "progress/tmp/seraphine_r30/anim/weights_body.npz"
    src = src if src.exists() else R29 / "weights_body.npz"
    z = np.load(src); assert z["W"].shape[0] == n
    np.savez_compressed(TEAM / "parts/anim/weights_body.npz", W=z["W"], bones=z["bones"], body_sha=np.array(new_sha))
    rep.update(body_sha=new_sha, weights_src=str(src.relative_to(ROOT)), weights_src_sha=sha(src))
    json.dump(rep, open(HERE.parent / "body_r30_report.json", "w"), indent=2)
    print(json.dumps(rep, indent=2))


if __name__ == "__main__":
    main()
