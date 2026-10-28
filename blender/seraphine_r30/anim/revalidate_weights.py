"""r30 anim: re-validate the r29 body weights (vertex-indexed, parts/anim/weights_body.npz 5db7f6e6...) on a NEW body.npz with
the SAME topology (fixers move positions only), then re-issue them stamped with the new body sha (the integration refuses a
body_sha mismatch). No weight values change.

Checks: vertex count + face array identical to the reference body (r29 frozen 65fdf212...), position deltas (max / count / where),
the r29 numpy LBS bend test (engine skinCheck rule: edge > .25 m and > 4x rest = stretched; soft: > 3 cm and > 2x) on BOTH
bodies with the same weights + wrist/grip poses: stretched must stay 0 and soft must not grow beyond +10 % (+ 5 edges).

usage: ~/kca-assets/venv/bin/python -I revalidate_weights.py --body <new body.npz> [--ref-body r29] [--weights r29]
       [--out progress/tmp/seraphine_r30/anim/weights_body.npz] [--report <json>]
Exit 1 on any failure (nothing written)."""
import argparse, hashlib, json, os, sys
import numpy as np

ROOT = "/home/knotz2/code/KnotzCopperAx"
sys.path.insert(0, os.path.join(ROOT, "progress/tmp/seraphine_r29/anim"))
sys.path.insert(0, os.path.join(ROOT, "blender"))
os.environ.pop("KCA_SERAPHINE_TEAM", None)       # the r29 rig joints (unchanged in r30: no retarget edit)
import build_weights_body as BW  # noqa: E402
import seraphine_r29_team as T  # noqa: E402


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--body", required=True)
    ap.add_argument("--ref-body", default=os.path.join(ROOT, "progress/tmp/seraphine_r29/frozen/body/body.npz"))
    ap.add_argument("--weights", default=os.path.join(ROOT, "progress/tmp/seraphine_r29/parts/anim/weights_body.npz"))
    ap.add_argument("--out", default=os.path.join(ROOT, "progress/tmp/seraphine_r30/anim/weights_body.npz"))
    ap.add_argument("--report", default=None)
    a = ap.parse_args()
    B, R0 = np.load(a.body), np.load(a.ref_body)
    Wz = np.load(a.weights)
    W, bones = Wz["W"].astype(np.float64), [str(b) for b in Wz["bones"]]
    rep = {"body": a.body, "body_sha": sha(a.body), "ref_body_sha": sha(a.ref_body), "weights": a.weights, "weights_sha": sha(a.weights),
           "weights_body_sha": str(Wz["body_sha"])}
    fail = []
    if rep["weights_body_sha"] != rep["ref_body_sha"]:
        fail.append("weights were not made for the reference body")
    if len(B["P"]) != len(R0["P"]) or len(W) != len(B["P"]):
        fail.append(f"vertex count {len(B['P'])} vs ref {len(R0['P'])} / weights {len(W)}")
    if B["F"].shape != R0["F"].shape or not np.array_equal(B["F"], R0["F"]):
        fail.append("face array differs (topology / vertex order changed)")
    if bones != BW.DEFORM:
        fail.append("weights bone list differs from the builder's DEFORM list")
    if fail:
        rep["fail"] = fail; print(json.dumps(rep, indent=1)); sys.exit(1)
    P, P0 = B["P"].astype(np.float64), R0["P"].astype(np.float64)
    dP = np.linalg.norm(P - P0, axis=1)
    moved = dP > 1e-7
    dom = np.array(bones)[W.argmax(1)]
    rep["moved_verts"] = int(moved.sum()); rep["max_move_mm"] = round(float(dP.max()) * 1000, 2)
    rep["moved_by_dominant_bone"] = {b: int(((dom == b) & moved).sum()) for b in sorted(set(dom[moved]))}
    Rg = T.Rig(); J, parent = Rg.joints, Rg.parent
    poses = {
        "hip_flex_L_90": {"thigh_L": ([1, 0, 0], -90)}, "hip_flex_R_90": {"thigh_R": ([1, 0, 0], -90)},
        "hip_abduct_L_45": {"thigh_L": ([0, 1, 0], -45)}, "knee_L_120": {"shin_L": ([1, 0, 0], 120)},
        "knee_R_120": {"shin_R": ([1, 0, 0], 120)}, "kick_R": {"thigh_R": ([1, 0, 0], -110), "shin_R": ([1, 0, 0], 20)},
        "shoulder_L_up_90": {"upperarm_L": ([0, 1, 0], -90)}, "shoulder_R_up_90": {"upperarm_R": ([0, 1, 0], 90)},
        "shoulder_L_fwd_90": {"upperarm_L": ([0, 0, 1], -90)}, "shoulder_R_fwd_90": {"upperarm_R": ([0, 0, 1], 90)},
        "shoulder_L_down_60": {"upperarm_L": ([0, 1, 0], 60)},
        "elbow_L_120": {"forearm_L": ([0, 0, 1], -120)}, "elbow_R_120": {"forearm_R": ([0, 0, 1], 120)},
        "wrist_L_60": {"hand_L": ([0, 1, 0], 60)}, "wrist_R_60": {"hand_R": ([0, 1, 0], -60)},
        "wrist_R_flex_60": {"hand_R": ([1, 0, 0], 60)}, "wrist_L_flex_60": {"hand_L": ([1, 0, 0], 60)},
        "wrist_R_twist_70": {"hand_R": ([0, 0, 1], 70)},
        "neck_40": {"neck": ([1, 0, 0], 40)}, "head_yaw_60": {"head": ([0, 0, 1], 60)},
        "spine_twist_45": {"spine": ([0, 0, 1], 45)}, "chest_bend_40": {"chest": ([1, 0, 0], -40)},
        "hips_roll_20": {"hips": ([0, 1, 0], 20)}, "ankle_L_40": {"foot_L": ([1, 0, 0], 40)},
    }
    bt_new = BW.bend_test(P, B["F"], W, J, parent, poses)
    bt_ref = BW.bend_test(P0, R0["F"], W, J, parent, poses)
    rows = {}
    for k in poses:
        n, r = bt_new[k], bt_ref[k]
        ok = n["stretched"] == 0 and n["soft"] <= int(r["soft"] * 1.10) + 5
        rows[k] = {"new": n, "ref": r, "ok": ok}
        if not ok:
            fail.append(f"{k}: stretched {n['stretched']} soft {n['soft']} (ref {r['soft']})")
    rep["bend_test"] = rows
    rep["stretched_max"] = max(v["new"]["stretched"] for v in rows.values())
    if fail:
        rep["fail"] = fail
    else:
        os.makedirs(os.path.dirname(a.out), exist_ok=True)
        tmp = a.out + ".tmp.npz"
        np.savez_compressed(tmp, W=Wz["W"].astype(np.float32), bones=np.array(bones), body_sha=np.array(rep["body_sha"]))
        os.replace(tmp, a.out)
        rep["out"] = a.out; rep["out_sha"] = sha(a.out)
        assert np.array_equal(np.load(a.out)["W"], Wz["W"]), "weights changed on re-issue"
    rp = a.report or a.out.replace(".npz", "_revalidate.json")
    json.dump(rep, open(rp, "w"), indent=1)
    print(json.dumps({k: rep.get(k) for k in ("body_sha", "moved_verts", "max_move_mm", "moved_by_dominant_bone", "stretched_max", "out", "out_sha", "fail")}, indent=1))
    for k, v in rows.items():
        print(f"  {k:20s} stretched {v['new']['stretched']:3d}  soft {v['new']['soft']:4d} (ref {v['ref']['soft']:4d})  {'ok' if v['ok'] else 'FAIL'}")
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
