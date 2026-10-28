"""r30 anim fix: CLOSED SABRE GRIP as a vertex-indexed position delta on body.npz (positions only; topology untouched).

The rig has no finger bones (fingers are rigid on hand_X), so the grip lives in the rest mesh. On r29 (body 65fdf212) the
fingers were curled 75 deg about the body role's own axis and the fist sat ~9 cm toward the guard and ~6 cm outward of the
sabre handle (socket_hand_X rest frame): the hilt ran beside the heel of the hand. Per hand:
  1. swing the whole hand rigidly about the wrist joint (hand weight ramps the wrist band) so the handle axis lies ~2.4 cm
     palm-side of all four knuckles, the fist centred on the handle (weapon y -0.045: index next to the guard, little finger
     above the pommel);
  2. wrap each finger's centreline around the handle axis (polar spiral from the knuckle to radius RHO_F), carrying every
     vertex's offset in the finger's local frame; the first 12 mm blend with the rigid hand (knuckle flesh);
  3. fold the thumb about its base so its tip lies over the index/middle fingers on the outside of the grip.
Left hand = mirror (Blender x -> -x). Output: npz {idx (int32), dP (float32, Blender metres), body_sha} + a report json.

usage: python grip_delta.py <body.npz> <weights_body.npz> <out_delta.npz> [--view out.png]
"""
import sys, json, hashlib, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation as Rot

THUMB_MCP = 0.035   # thumb wrap starts this far (chord) from the thenar base ring
RHO_T = 0.037       # thumb centreline radius (outside the wrapped fingers)
RHO_F = 0.028       # finger centreline radius around the handle axis (handle r ~.016-.018 + finger half-thickness)
T_C = -0.062        # fist centre along the weapon's +Y (blade) axis, metres from the socket (handle y -0.105 .. -0.005)
BLEND = 0.012       # knuckle blend length (m)
KNUCKLE_D = 0.105   # knuckle (MCP) ring distance from the wrist joint (finger webs split at ~.125-.13)
# rest joints (Blender coords, from the r29 GLB: glTF (x, y, z) -> Blender (x, -z, y)); hand_R / socket_hand_R
J_R = np.array([-0.6022, -0.0758, 1.1331])
S_R = np.array([-0.6391, -0.0979, 1.0274])
FA_R = np.array([-0.3922, -0.0056, 1.2782])   # forearm_R rest joint (Blender)
BAND_T0, BAND_T1 = 0.252, 0.300                 # wrist swing ramp along forearm->hand (bracer ends at .249, rigid hand from .300)
AX = np.array([0.0, -1.0, 0.0])      # sabre blade direction at rest (SOCKET_CONVENTION: model +Z glTF = Blender -Y)


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def graph(F, n):
    E = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]
    return E


def sub_graph(E, P, mask):
    idx = np.nonzero(mask)[0]; remap = -np.ones(len(P), int); remap[idx] = np.arange(len(idx))
    e = E[mask[E[:, 0]] & mask[E[:, 1]]]
    w = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1)
    A = coo_matrix((np.r_[w, w], (np.r_[remap[e[:, 0]], remap[e[:, 1]]], np.r_[remap[e[:, 1]], remap[e[:, 0]]])), shape=(len(idx), len(idx))).tocsr()
    return idx, remap, A


def hand(P, F, W, bones, side):
    sx = 1.0 if side == "R" else -1.0
    M = np.array([sx, 1, 1])
    J, S = J_R * M, S_R * M
    h = W[:, bones.index("hand_" + side)]
    E = graph(F, len(P))
    rigid = h > 0.99
    d = np.linalg.norm(P - J, axis=1)
    rep = {"side": side}
    # ---- segmentation: 4 fingers (+ thumb) = components of the rigid hand beyond 13 cm / 10 cm from the wrist joint
    def comps(t):
        m = rigid & (d > t); idx, remap, A = sub_graph(E, P, m)
        nc, lab = connected_components(A, directed=False)
        return idx, lab, nc
    idx10, lab10, nc10 = comps(0.10)
    sz = np.bincount(lab10); thumb_tip = idx10[lab10 == np.argsort(sz)[0]] if nc10 >= 2 else np.array([], int)
    idx13, lab13, nc13 = comps(0.13)
    groups = [idx13[lab13 == k] for k in range(nc13)]
    groups = [g for g in groups if not np.isin(g, thumb_tip).any()]
    groups = sorted(groups, key=len, reverse=True)[:4]
    if len(groups) != 4:
        raise RuntimeError(f"{side}: expected 4 finger tips beyond 13 cm, got {len(groups)}")
    # order along the handle: index = most toward the blade (AX)
    groups.sort(key=lambda g: -(P[g].mean(0) @ AX))
    # grow each finger down to 8.5 cm from the wrist (multi-source geodesic nearest), the thumb down to 5.5 cm
    zone = rigid & (d > 0.085)
    idx, remap, A = sub_graph(E, P, zone)
    src = [remap[g] for g in groups]
    Dm = np.stack([dijkstra(A, indices=s_, directed=False, min_only=True) for s_ in src])
    own = np.argmin(Dm, 0); ok = np.isfinite(Dm.min(0))
    # thumb: vertices geodesically nearer the thumb tip than any finger tip (within the rigid hand beyond 5.5 cm)
    tz = rigid & (d > 0.055); tidx, tremap, TA = sub_graph(E, P, tz)
    Dt = dijkstra(TA, indices=tremap[thumb_tip], directed=False, min_only=True) if len(thumb_tip) else np.full(len(tidx), np.inf)
    Df = np.stack([dijkstra(TA, indices=tremap[g], directed=False, min_only=True) for g in groups]).min(0)
    thumb = tidx[(Dt < Df) & np.isfinite(Dt)]
    fingers = []
    for k in range(4):
        f = idx[(own == k) & ok]
        f = f[~np.isin(f, thumb)]
        fingers.append(f)
    rep["finger_verts"] = [int(len(f)) for f in fingers]; rep["thumb_verts"] = int(len(thumb))
    # ---- per finger: base ring (knuckle), chord-binned centreline, arc length s (before the rotation)
    fin = []
    for f in fingers:
        f = f[d[f] > KNUCKLE_D]
        K = P[f[d[f] < KNUCKLE_D + 0.006]].mean(0)
        q = np.linalg.norm(P[f] - K, axis=1)
        nb = max(6, int(q.max() / 0.006)); edges = np.linspace(0, q.max() + 1e-6, nb + 1)
        bi = np.clip(np.digitize(q, edges) - 1, 0, nb - 1)
        C = [K]; ch = [0.0]
        for b in range(1, nb):
            m = bi == b
            if m.sum() >= 3: C.append(P[f[m]].mean(0)); ch.append(float(np.linalg.norm(C[-1] - K)))
        C = np.array(C); ch = np.array(ch)
        for _ in range(2):
            C[1:-1] = 0.25 * C[:-2] + 0.5 * C[1:-1] + 0.25 * C[2:]
        ch = np.maximum.accumulate(np.linalg.norm(C - K, axis=1)) + np.arange(len(C)) * 1e-6
        sc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        s = np.interp(q, ch, sc)
        fin.append({"v": f, "s": s, "L": float(sc[-1] + max(0.0, q.max() - ch[-1])), "C": C, "sc": sc, "base": K})
    # finger row direction (index -> little, unit) and palm normal (toward the curl)
    row = fin[3]["base"] - fin[0]["base"]; row /= np.linalg.norm(row)
    Mc = np.mean([f["base"] for f in fin], 0)
    U = Mc - J; U -= (U @ row) * row; U /= np.linalg.norm(U)
    N = np.cross(row, U)
    tipc = np.mean([f["C"][-1] for f in fin], 0)
    if (tipc - Mc) @ N < 0: N = -N
    # handle-side anchor of each finger: RHO_F palm-side of its base
    Q = np.array([f["C"][0] + RHO_F * N for f in fin])
    rep["L_wrist_knuckles_m"] = round(float(np.linalg.norm(Mc - J)), 4)
    rep["finger_len_m"] = [round(f["L"], 4) for f in fin]
    # ---- 1. rigid swing about the wrist: anchors on the handle axis, fist centred at T_C, row along -AX (index to the blade)
    S0 = S + AX * T_C
    def cost(rv):
        R = Rot.from_rotvec(rv).as_matrix()
        q = (Q - J) @ R.T + J
        v = q - S0; ax = v @ AX
        perp = v - np.outer(ax, AX)
        c = (perp ** 2).sum() * 40 + (ax.mean()) ** 2 * 80
        r = R @ row
        c += 0.002 * (1 + r @ AX)        # index toward the blade (row = index->little points to -AX)
        c += 1e-4 * (rv @ rv)
        return c
    best = None
    for g in [np.zeros(3)] + [np.random.default_rng(i).normal(0, 0.6, 3) for i in range(12)]:
        r_ = minimize(cost, g, method="BFGS")
        if best is None or r_.fun < best.fun: best = r_
    R = Rot.from_rotvec(best.x).as_matrix()
    ang = float(np.degrees(np.linalg.norm(best.x)))
    qq = (Q - J) @ R.T + J; v = qq - S0; ax = v @ AX
    rep["swing_deg"] = round(ang, 1)
    rep["anchor_off_axis_mm"] = [round(float(np.linalg.norm(x - (x @ AX) * AX)) * 1000, 1) for x in v]
    rep["anchor_axial_mm"] = [round(float(a) * 1000, 1) for a in ax]
    # apply: rigid part fully, the wrist band by its hand weight (slerp of the swing)
    # wrist band: the swing ramps in only PAST the bracer's end (bracer_X ends 16 mm before the wrist joint, at t .249 m along the
    # forearm; r30 g1 preview: weighting the swing by the hand weight moved skin under the bracer -> it showed through).
    FA = FA_R * M; fax = (J - FA) / np.linalg.norm(J - FA)
    t_ = (P - FA) @ fax
    ramp = smooth((t_ - BAND_T0) / (BAND_T1 - BAND_T0))
    out = P.copy()
    band = np.nonzero(h > 0)[0]
    for i in band:
        wi = 1.0 if h[i] >= 0.99 else float(ramp[i])
        if wi <= 0: continue
        Ri = R if wi >= 0.999 else Rot.from_rotvec(best.x * wi).as_matrix()
        out[i] = (P[i] - J) @ Ri.T + J
    rep["band_moved"] = int(((h > 0) & (h < 0.99) & (ramp > 0)).sum())
    row2, U2, N2 = R @ row, R @ U, R @ N
    # ---- 2. finger wrap around the handle axis
    wrapped = {}
    for k, f in enumerate(fin):
        C = (f["C"] - J) @ R.T + J
        sc = f["sc"]
        T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
        Nc = np.cross(row2, T); Nc *= np.sign((Nc * N2).sum(1))[:, None]
        Nc /= np.linalg.norm(Nc, axis=1)[:, None]
        # spiral: polar coords about the handle axis in the plane of this finger (axial position of its base)
        c0 = C[0]; a0 = (c0 - S) @ AX; X = S + a0 * AX
        e1 = c0 - X; e1 -= (e1 @ AX) * AX; r0 = np.linalg.norm(e1); e1 /= r0
        # curl direction: the palm side of the finger at its base
        e2 = np.cross(AX, e1)
        if e2 @ T[0] < 0: e2 = -e2      # go round the axis in the direction the finger already points
        sig = float(np.sign(np.cross(e1, e2) @ AX))
        Ls = f["L"]
        ss = np.linspace(0, Ls, 64)
        rho = r0 + (RHO_F - r0) * smooth(ss / 0.02)
        phi = np.r_[0, np.cumsum(np.diff(ss) / (0.5 * (rho[1:] + rho[:-1])))]
        Cn = X + rho[:, None] * (np.cos(phi)[:, None] * e1 + np.sin(phi)[:, None] * e2) + 0 * AX
        Tn = np.gradient(Cn, axis=0); Tn /= np.linalg.norm(Tn, axis=1)[:, None]
        Nn = X - Cn; Nn -= np.outer(Nn @ AX, AX); Nn /= np.linalg.norm(Nn, axis=1)[:, None]
        An = np.cross(Tn, Nn)
        A0 = np.cross(T, Nc)
        vi = f["v"]; s = f["s"]
        p = (P[vi] - J) @ R.T + J
        A00 = A0[0] / np.linalg.norm(A0[0])
        hand_ok = float(An[0] @ A00)
        for j, i in enumerate(vi):
            b = int(np.clip(np.searchsorted(sc, s[j]), 1, len(sc) - 1)); t_ = np.clip((s[j] - sc[b - 1]) / max(sc[b] - sc[b - 1], 1e-6), 0, 1)
            c = C[b - 1] * (1 - t_) + C[b] * t_; tt = T[b - 1] * (1 - t_) + T[b] * t_; nn = Nc[b - 1] * (1 - t_) + Nc[b] * t_; aa = A0[b - 1] * (1 - t_) + A0[b] * t_
            o = p[j] - c
            oT, oN, oA = o @ tt, o @ nn, o @ aa
            q = int(np.clip(np.searchsorted(ss, s[j]), 0, len(ss) - 1))
            # knuckle: the local frame turns from the old one (s = 0, identity) to the wrap frame over BLEND (MCP flexion)
            w_ = smooth(s[j] / BLEND)
            Ro = np.stack([T[0], Nc[0], np.cross(T[0], Nc[0])], 1); Rn = np.stack([Tn[q], Nn[q], An[q]], 1)
            rv = Rot.from_matrix(Rn @ np.linalg.inv(Ro)).as_rotvec()
            Rb = Rot.from_rotvec(rv * w_).as_matrix()
            fT, fN, fA = Rb @ T[0], Rb @ Nc[0], Rb @ np.cross(T[0], Nc[0])
            # position along the new curve, but the old offsets expressed relative to the old frame at s (curl kept)
            Rl = np.stack([tt, nn, aa], 1); loc = np.array([oT, oN, oA])
            out[i] = Cn[q] + loc[0] * fT + loc[1] * fN + loc[2] * fA if w_ < 1 else Cn[q] + oT * Tn[q] + oN * Nn[q] + oA * An[q]
        tipd = np.linalg.norm((Cn[-1] - X) - ((Cn[-1] - X) @ AX) * AX)
        fin[k]["Cn"] = (ss, Cn, X); fin[k]["sig"] = sig
        wrapped[k] = {"handed": round(hand_ok, 2), "r0_mm": round(r0 * 1000, 1), "wrap_deg": round(float(np.degrees(phi[-1])), 1), "axial_mm": round(float((X - S) @ AX) * 1000, 1)}
    rep["fingers"] = wrapped
    # ---- 3. thumb: wrap round the handle OPPOSITE to the fingers, outside them (RHO_T), tip behind the guard over the fingertips
    if len(thumb):
        mT = np.zeros(len(P), bool); mT[thumb] = True
        ti0 = np.nonzero(mT)[0]
        dt0 = np.linalg.norm(P[ti0] - J, axis=1)
        K0 = out[ti0[dt0 < dt0.min() + 0.012]].mean(0)
        sel = np.linalg.norm(out[ti0] - K0, axis=1) > THUMB_MCP       # the thenar below the thumb MCP stays with the palm
        ti = ti0[sel]; dt = dt0[sel]
        base = ti[np.linalg.norm(out[ti] - K0, axis=1) < THUMB_MCP + 0.008]
        K = out[base].mean(0)
        p = out[ti]
        q = np.linalg.norm(p - K, axis=1)
        nb = max(6, int(q.max() / 0.006)); edges = np.linspace(0, q.max() + 1e-6, nb + 1)
        bi = np.clip(np.digitize(q, edges) - 1, 0, nb - 1)
        C = [K]
        for bb in range(1, nb):
            m = bi == bb
            if m.sum() >= 3: C.append(p[m].mean(0))
        C = np.array(C)
        for _ in range(2): C[1:-1] = 0.25 * C[:-2] + 0.5 * C[1:-1] + 0.25 * C[2:]
        ch = np.maximum.accumulate(np.linalg.norm(C - K, axis=1)) + np.arange(len(C)) * 1e-6
        sc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        s = np.interp(q, ch, sc); Lt = float(sc[-1])
        T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
        tow = (S + np.outer((C - S) @ AX, AX)) - C
        Nc = tow - (tow * T).sum(1)[:, None] * T; Nc /= np.linalg.norm(Nc, axis=1)[:, None]
        A0 = np.cross(T, Nc)
        ax0 = float((K - S) @ AX); X = S + ax0 * AX
        e1 = K - X; e1 -= (e1 @ AX) * AX; r0 = np.linalg.norm(e1); e1 /= r0
        sig_f = fin[0]["sig"]
        e2 = -sig_f * np.cross(AX, e1)
        ss = np.linspace(0, Lt, 64)
        rho = r0 + (RHO_T - r0) * smooth(ss / 0.025)
        phi = np.r_[0, np.cumsum(np.diff(ss) / (0.5 * (rho[1:] + rho[:-1])))]
        ax_tip = min(ax0, -0.012)
        axs = ax0 + (ax_tip - ax0) * smooth(ss / max(Lt, 1e-6))
        Cn = S + np.outer(axs, AX) + rho[:, None] * (np.cos(phi)[:, None] * e1 + np.sin(phi)[:, None] * e2)
        Tn = np.gradient(Cn, axis=0); Tn /= np.linalg.norm(Tn, axis=1)[:, None]
        tw = (S + np.outer((Cn - S) @ AX, AX)) - Cn
        Nn = tw - (tw * Tn).sum(1)[:, None] * Tn; Nn /= np.linalg.norm(Nn, axis=1)[:, None]
        An = np.cross(Tn, Nn)
        Ro = np.stack([T[0], Nc[0], A0[0]], 1)
        for j, i in enumerate(ti):
            bb = int(np.clip(np.searchsorted(sc, s[j]), 1, len(sc) - 1)); t_ = np.clip((s[j] - sc[bb - 1]) / max(sc[bb] - sc[bb - 1], 1e-6), 0, 1)
            c = C[bb - 1] * (1 - t_) + C[bb] * t_; tt = T[bb - 1] * (1 - t_) + T[bb] * t_; nn = Nc[bb - 1] * (1 - t_) + Nc[bb] * t_; aa = A0[bb - 1] * (1 - t_) + A0[bb] * t_
            o = p[j] - c; loc = np.array([o @ tt, o @ nn, o @ aa])
            qq = int(np.clip(np.searchsorted(ss, s[j]), 0, len(ss) - 1))
            w_ = smooth(s[j] / 0.02)
            Rn = np.stack([Tn[qq], Nn[qq], An[qq]], 1)
            Rb = Rot.from_rotvec(Rot.from_matrix(Rn @ Ro.T).as_rotvec() * w_).as_matrix()
            fr = Rb @ Ro
            newp = (c * (1 - w_) + Cn[qq] * w_) + fr @ loc
            out[i] = newp
        v_ = out[ti] - S; axv = v_ @ AX; rv_ = np.linalg.norm(v_ - np.outer(axv, AX), axis=1)
        far = s > 0.5 * Lt
        rep["thumb_len_m"] = round(Lt, 4); rep["thumb_r0_mm"] = round(r0 * 1000, 1); rep["thumb_wrap_deg"] = round(float(np.degrees(phi[-1])), 1)
        rep["thumb_distal_r_mm"] = [round(float(rv_[far].min()) * 1000, 1), round(float(np.median(rv_[far])) * 1000, 1)]
        rep["thumb_distal_axial_mm"] = [round(float(x) * 1000, 1) for x in np.percentile(axv[far], [0, 50, 100])]
    # ---- handle clearance: hand vertices inside the handle cylinder (r .018) over the grip span
    hv = np.nonzero(h > 0.5)[0]
    v = out[hv] - S; ax_ = v @ AX; r_ = np.linalg.norm(v - np.outer(ax_, AX), axis=1)
    span = (ax_ > -0.105) & (ax_ < -0.005)
    rep["verts_inside_handle_r18mm"] = int(((r_ < 0.018) & span).sum())
    rep["min_r_over_grip_mm"] = round(float(r_[span].min()) * 1000, 1) if span.any() else None
    # coverage: angular sectors (30 deg) around the handle with a hand vertex within 32 mm, over the grip span
    ang_ = np.degrees(np.arctan2(v @ np.cross(AX, U2), v @ U2))
    m = span & (r_ < 0.032)
    rep["sectors_closed_of_12"] = int(len(np.unique(((ang_[m] + 180) // 30).astype(int))))
    return out, rep


def main():
    bp, wp, op = sys.argv[1:4]
    B = np.load(bp); P = B["P"].astype(np.float64); F = B["F"]
    Wz = np.load(wp); W = Wz["W"]; bones = [str(b) for b in Wz["bones"]]
    if len(W) != len(P):
        raise SystemExit("weights/body vertex count mismatch")
    out = P.copy(); reps = []
    for side in ("R", "L"):
        o, rep = hand(out, F, W, bones, side)
        out = o; reps.append(rep)
    dP = out - P
    idx = np.nonzero(np.abs(dP).max(1) > 1e-7)[0].astype(np.int32)
    np.savez(op, idx=idx, dP=dP[idx].astype(np.float32), body_sha=sha(bp))
    rep = {"body": bp, "body_sha": sha(bp), "moved_verts": int(len(idx)), "max_move_mm": round(float(np.abs(dP).max()) * 1000, 1), "hands": reps,
           "delta_sha": sha(op)}
    json.dump(rep, open(op.replace(".npz", "_report.json"), "w"), indent=1)
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
