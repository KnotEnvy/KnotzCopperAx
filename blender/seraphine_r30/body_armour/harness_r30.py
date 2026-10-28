"""r30 harness per the r29 detail/turnaround sheets: ring at the pauldron's inner edge, right halter cup->ring, chest strap
ring -> left shoulder strap, left shoulder strap cup -> over the trapezius -> back band, short tab ring -> under the pauldron
with a buckle; leather cup frames (top + bottom edge) and the back band. No neck halter, no strap through the armpit."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
import bands_r30 as BD


def band_weights(bd, body_anim, T, sigma_mm=18.0, extra_allow=None, deny=()):
    """Skin weights at each station's skin point, smoothed along the band, identical across the section (rigid section)."""
    W, bones = T.transfer_weights(bd["base"], body_anim, allow=None)
    if deny:
        W[:, [bones.index(b) for b in deny if b in bones]] = 0
    sig = max(sigma_mm / 1000 / max(bd["length"] / max(bd["ns"] - 1, 1), 1e-4), .5)
    W = gaussian_filter1d(W, sig, axis=0, mode="nearest")
    W = T.top_k(W, 4)
    return W[bd["station"]], bones


def to_mesh(A, bd, patch):
    uv = A.patch_uv(bd["uv_vert"], patch)
    return A.mesh(bd["P"], bd["F"], uv)


def build_harness(B, R, A, T, body_anim):
    skin = BD.Skin(B["P"], B["F"])
    cfg = A.CONFIG["harness"]
    W_, TH, S0 = cfg["width"], cfg["thick"], cfg["standoff"]
    rep = {}
    cent = B["P"][B["F"]].mean(1)
    S = A.Surface(B, (np.abs(cent[:, 0]) < .30) & (cent[:, 2] > 1.0) & (cent[:, 2] < 1.62))
    def front(x, z):
        return S.cast(np.array([[x, -.4, z]]), np.array([[0, 1., 0]]), 0)[0]
    # --- ring on the right upper chest, just medial of the pauldron's inner edge
    rc_skin = front(*cfg["ring_xz"]); _, _, rn = skin.closest(rc_skin[None]); rn = rn[0]
    ring_c = rc_skin + rn * (S0 + TH + .0012)
    Rr, rr = cfg["ring_R"], cfg["ring_r"]
    ring = BD.torus(ring_c, rn, Rr, rr, 18, 6)
    up = BD.unit(np.array([0, 0, 1.]) - rn * rn[2]); side = BD.unit(np.cross(up, rn))   # side ~ +X or -X on the chest
    if side[0] < 0: side = -side
    def on_ring(direction):   # a point on the ring's perimeter (strap loops over the ring)
        d = BD.unit(direction - rn * (direction @ rn)); return rc_skin + d * (Rr - .003)   # loops under the ring tube
    parts = {}
    # --- right halter: right cup apex -> ring bottom
    apex_R, _ = A.torso_ring(S, np.array([-.65]), np.array([A.CONFIG["top"]["peak"] - .006]), 0)
    halter_R = BD.band(skin, [apex_R[0], (apex_R[0] + on_ring(-up)) / 2, on_ring(-up)], W_, TH, S0 + .0005, step=.009)
    # --- chest strap: ring medial side -> left shoulder strap (front, under the left clavicle)
    lx, lz = cfg["left_front_xz"]
    chest_pts = [on_ring(side), front(-.06, cfg["chest_z"][0]), front(0, cfg["chest_z"][1]), front(.06, cfg["chest_z"][2]),
                 front(lx, lz), front(lx + .014, lz + .004)]          # runs ~14 mm into/under the left shoulder strap
    chest = BD.band(skin, chest_pts, W_, TH, S0, step=.010, smooth=.016)
    # --- pauldron tab: ring lateral side -> under the pauldron's inner rim; buckle on it
    tab_end = front(*cfg["tab_end_xz"])
    tab = BD.band(skin, [on_ring(-side), (on_ring(-side) + tab_end) / 2, tab_end], W_ * .9, TH, S0, step=.008)
    # --- left shoulder strap: left cup apex -> front -> over the trapezius -> back -> back band
    apex_L, _ = A.torso_ring(S, np.array([.65]), np.array([A.CONFIG["top"]["peak"] - .006]), 0)
    top_pt = S.cast(np.array([[cfg["shoulder_x"], .02, 1.8]]), np.array([[0, 0, -1.]]), 0)[0]
    back_hi = S.cast(np.array([[cfg["shoulder_x"] - .005, .4, 1.44]]), np.array([[0, -1., 0]]), 0)[0]
    back_mid = S.cast(np.array([[cfg["shoulder_x"] - .012, .4, 1.34]]), np.array([[0, -1., 0]]), 0)[0]
    back_lo = S.cast(np.array([[cfg["shoulder_x"] - .018, .4, cfg["back_z"] + .004]]), np.array([[0, -1., 0]]), 0)[0]
    lf = front(lx, lz); lf_hi = front(lx + .008, lz + .03)
    shoulder_L = BD.band(skin, [apex_L[0], front(.095, 1.40), lf, lf_hi, top_pt, back_hi, back_mid, back_lo], W_, TH, S0,
                         step=.010, smooth=.014)
    # --- cup frames (top edge across the cleavage gore, bottom edge) + back band, over the 2 mm cup shell
    ct = A.CONFIG["top"]; th = np.linspace(-cfg["frame_side"], cfg["frame_side"], 60)   # r30: ends before the armpit (idle arm)
    zt = np.interp(np.abs(th), [0, .65, 1.15, 1.66], [ct["middle"], ct["peak"], 1.334, ct["side"]]) - .002
    pt, _ = A.torso_ring(S, th, zt, 0)
    frame_top = BD.band(skin, pt, cfg["frame_w"], cfg["frame_th"], cfg["frame_standoff"], step=.010, smooth=.008, nsec=8)
    zb = ct["bottom"] + .023 * np.sin(th) ** 2 + .002
    pb, _ = A.torso_ring(S, th, zb, 0)
    frame_bot = BD.band(skin, pb, cfg["frame_w"] * 1.2, cfg["frame_th"], cfg["frame_standoff"], step=.010, smooth=.008, nsec=8)
    thb = np.linspace(cfg["frame_side"] - .06, 2 * np.pi - cfg["frame_side"] + .06, 40)   # overlaps the cup frames by ~6 mm
    pbk, _ = A.torso_ring(S, thb, np.full(len(thb), cfg["back_z"]), 0)
    back = BD.band(skin, pbk, cfg["back_w"], TH, S0, step=.012, smooth=.012, nsec=8)
    # --- buckle frame on the tab (gold), sitting on the tab's outer face
    k = tab["ns"] // 2; bc = tab["centre"][k] + tab["n"][k] * (TH / 2 + .0012)
    bw, bh = cfg["buckle"]; bt, bb = tab["t"][k], tab["b"][k]
    corners = [bc + bt * sx * bh / 2 + bb * sy * bw / 2 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]
    loop = np.vstack([np.linspace(corners[i], corners[i + 1], 4)[:-1] for i in range(4)] + [corners[:1]])
    buckle = A.tube(loop, .0016, "gold", sides=6, cap=False)
    bands = {"halter_R": halter_R, "chest": chest, "tab": tab, "shoulder_L": shoulder_L,
             "frame_top": frame_top, "frame_bot": frame_bot, "back": back}
    rep = {k2: {"len_mm": round(v["length"] * 1000), "inner_clear_min_mm": round(v["clear_min_mm"], 2), "tris": int(len(v["F"]))}
           for k2, v in bands.items()}
    # weights
    meshes = {"strap": [], "top_frame": []}
    for name, bd in bands.items():
        W, bones = band_weights(bd, body_anim, T)
        meshes["top_frame" if name in ("frame_top", "frame_bot", "back") else "strap"].append((to_mesh(A, bd, "leather"), W))
    # ring + buckle: rigid on the weights at the ring centre / tab middle
    Wr, bones = T.transfer_weights(rc_skin[None], body_anim, allow=None)
    ring_m = A.mesh(ring["P"], ring["F"], A.patch_uv(ring["uv_vert"], "gold"))
    meshes["strap"].append((ring_m, np.repeat(Wr, len(ring["P"]), 0)))
    Wbk, _ = T.transfer_weights(tab["base"][k:k + 1], body_anim, allow=None)
    meshes["strap"].append((buckle, np.repeat(Wbk, len(buckle["P"]), 0)))
    out = {}
    for part, items in meshes.items():
        m = A.join(*[x[0] for x in items]); W = np.vstack([x[1] for x in items])
        out[part] = (m, (W, bones))
    rep["ring_centre"] = [round(float(x), 4) for x in ring_c]
    return out, rep
