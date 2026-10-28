"""r30 boots (body-armour fixer). Numpy only; a deterministic function of body.npz like the r29 armour parts.

The boot is ONE lofted leather shell over horizontal LEVELS (z rings) from the sole to just under the knee. Each level is
the 2-D convex hull of the leg skin inside a thin z band, pushed out by a clearance, then resampled by arc length from the
heel (+Y ray) counter-clockwise, so every level has the same vertex count and the rings join into a clean grid. Because
every level is the hull of its own slice (not one hull of the whole foot), the ankle stays narrow, the heel counter is
round, the instep rises and the toe box closes over the toes. A separate flat sole slab (z 0..0.008, 2.5 mm proud of the
upper, chamfered top edge) gives the sole line. Straps, the bronze shin shield and the fur ring are evaluated on the
same shell (shell_at), so nothing z-fights the leather.

API (armour_r30 wires it): build_boot(B, R, side, A) / build_fur(B, R, side, A) -> mesh dict {P, F, UV}.
CLI: KCA_SERAPHINE_TEAM=<team> python -I boots_r30.py  -> checks + progress/shots/hero-seraphine/r30-fix/body-armour/boots_r29_vs_r30.png
"""
import numpy as np

CFG = {
    "n": 36,                       # points per level (arc-length resampled)
    "foot_levels": [.0055, .012, .020, .029, .039, .050, .062, .075, .090, .107, .126],
    "shaft_levels": [.150, .195, .245, .295, .340, .380, .430, .487],   # .38 = calf belly
    "fur_levels": [.452, .467, .482, .499],
    "clear_foot": .0030,          # leather clearance over the skin hull (foot)
    "clear_shaft": .0025,         # leather clearance (shaft)
    "sole_proud": .0025,          # sole edge beyond the upper
    "sole_top": .008,
    "straps": [                    # (z_back, z_front, half height) — ankle strap is diagonal (instep -> back of ankle)
        (.132, .100, .0065), (.270, .270, .0065), (.425, .425, .0065)],
    "strap_n": 24, "strap_lift": .0036,  # straps ride OVER the shin shield (they hold it on)
    "shield": {"z0": .175, "z1": .436, "rows": 10, "cols": 11, "half_angle": .62, "taper": .38, "lift": .0022, "boss_z": .345},
    # boot last (toe box + instep line), metres; the skin + clearance always wins where it is higher
    "last": {"toe_top": .047, "nose_c": .010, "nose_len": .036, "ankle_front": .118, "power": 1.5,
             "bottom": .018, "n": 2.6, "samples": 30, "top_clear": .0040},
}


def _unit2(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def _dense_cloud(S, per=4):
    """Barycentric samples of the leg surface triangles (S from A.limb_surface)."""
    pts = [S.a, S.a + S.e1, S.a + S.e2]
    for i in range(per + 1):
        for j in range(per + 1 - i):
            if (i, j) in ((0, 0), (per, 0), (0, per)):
                continue
            u, v = i / per, j / per
            pts.append(S.a + S.e1 * u + S.e2 * v)
    return np.concatenate(pts)


def _hull_outline(xy, clear, n, start_dir=(0.0, 1.0)):
    from scipy.spatial import ConvexHull
    h = ConvexHull(xy)
    poly = xy[h.vertices]                         # CCW
    # dense resample then offset along the vertex normals (convex: a clean Minkowski-like offset)
    seg = np.roll(poly, -1, 0) - poly
    L = np.linalg.norm(seg, axis=1)
    s = np.r_[0, np.cumsum(L)]
    tt = np.linspace(0, s[-1], 400, endpoint=False)
    k = np.searchsorted(s, tt, side="right") - 1
    dense = poly[k] + seg[k] * ((tt - s[k]) / np.maximum(L[k], 1e-12))[:, None]
    tang = np.roll(dense, -1, 0) - np.roll(dense, 1, 0)
    nrm = _unit2(np.stack([tang[:, 1], -tang[:, 0]], -1))   # CCW polygon: outward = (ty, -tx)
    dense = dense + nrm * clear
    # light circular smoothing (keeps convexity; removes hull-vertex kinks)
    for _ in range(3):
        dense = .25 * np.roll(dense, 1, 0) + .5 * dense + .25 * np.roll(dense, -1, 0)
    c = dense.mean(0)
    # start at the +Y (heel) ray, CCW, arc-length resample to n points
    d = np.asarray(start_dir, float)
    ang = np.arctan2(dense[:, 1] - c[1], dense[:, 0] - c[0]) - np.arctan2(d[1], d[0])
    i0 = int(np.argmin(np.abs(np.angle(np.exp(1j * ang)))))
    dense = np.roll(dense, -i0, 0)
    seg = np.roll(dense, -1, 0) - dense
    L = np.linalg.norm(seg, axis=1)
    s = np.r_[0, np.cumsum(L)]
    tt = np.linspace(0, s[-1], n, endpoint=False)
    k = np.searchsorted(s, tt, side="right") - 1
    out = dense[k] + seg[k] * ((tt - s[k]) / np.maximum(L[k], 1e-12))[:, None]
    tang = np.roll(out, -1, 0) - np.roll(out, 1, 0)
    nrm = _unit2(np.stack([tang[:, 1], -tang[:, 0]], -1))
    return out, nrm


class Shell:
    """Levels (z_k, ring_k (n,2), normal_k (n,2)) and evaluation at any z with an extra outward lift."""

    def __init__(self, B, R, side, A):
        self.A = A
        S = A.limb_surface(B, R, side, "leg")
        self.S = S
        cloud = _dense_cloud(S)
        self.cloud = cloud[cloud[:, 2] < .56]
        c = CFG
        self.z = np.array(sorted(set(c["foot_levels"] + c["shaft_levels"] + c["fur_levels"])))
        self._last_setup(R, side)
        rings, norms = [], []
        for k, zk in enumerate(self.z):
            # shaft levels take the skin of the whole neighbouring gaps (the calf bulges between rings);
            # foot levels only half gaps so the ankle stays narrow
            span = .5
            lo = zk - span * (zk - self.z[k - 1]) if k else 0.0
            hi = zk + span * (self.z[k + 1] - zk) if k + 1 < len(self.z) else zk + .008
            if zk < .015:
                lo, hi = 0.0, .024      # welt: the upper drops straight onto the sole (no heel tuck)
            elif zk >= .14:
                lo, hi = zk - .004, zk + .004   # shaft: hug the calf at the ring; _fit_gaps fixes the bulge between rings
            band = self.cloud[(self.cloud[:, 2] >= lo) & (self.cloud[:, 2] <= hi)][:, :2]
            clear = c["clear_foot"] if zk < .14 else c["clear_shaft"]
            last = self._last_points(zk, clear)
            if len(last):
                band = np.vstack([band, last])
            ring, nrm = _hull_outline(band, clear, c["n"])
            rings.append(ring); norms.append(nrm)
        self.rings, self.norms = np.array(rings), np.array(norms)
        self._fit_gaps()
        # the lowest level is buried in the sole: pull it in so the sole edge stands proud of the upper
        self.rings[0] -= self.norms[0] * .0010
        # sole outline = hull of the welt rings (z <= .02) + the proud margin, resampled like a level
        welt = self.rings[self.z <= .0205].reshape(-1, 2)
        self.sole, self.sole_n = _hull_outline(welt, CFG["sole_proud"] + .0010, c["n"])

    def _fit_gaps(self, need=.0014, passes=4):
        """Tight shaft: rings are hulls of half-gap bands (hug the calf), then ring points are pushed out ONLY where
        skin between two rings comes closer than `need` to the interpolated shell (the calf belly bulges between rings)."""
        n = CFG["n"]
        for _ in range(passes):
            push = np.zeros((len(self.z), n))
            for k in range(len(self.z) - 1):
                z0, z1 = self.z[k], self.z[k + 1]
                if z0 < .14:
                    continue
                pts = self.cloud[(self.cloud[:, 2] > z0) & (self.cloud[:, 2] < z1)]
                if not len(pts):
                    continue
                t = (pts[:, 2] - z0) / (z1 - z0)
                for p2, tt in zip(pts[:, :2], t):
                    ring = self.rings[k] * (1 - tt) + self.rings[k + 1] * tt
                    d = _poly_signed_dist(ring, p2[None])[0]
                    if d >= need:
                        continue
                    dist = np.linalg.norm(ring - p2, axis=1)
                    j = int(np.argmin(dist))
                    j2 = (j + 1) % n if dist[(j + 1) % n] < dist[(j - 1) % n] else (j - 1) % n
                    deficit = need - d
                    for jj in (j, j2):
                        push[k, jj % n] = max(push[k, jj % n], deficit)
                        push[k + 1, jj % n] = max(push[k + 1, jj % n], deficit)
            if not push.any():
                break
            self.rings = self.rings + self.norms * push[..., None]

    def _last_setup(self, R, side):
        """Foot frame + the boot last's top profile Z(s) and half-width W(s) along the foot axis."""
        L = CFG["last"]
        foot = self.cloud[self.cloud[:, 2] < .035][:, :2]
        c0 = foot.mean(0)
        _, _, vt = np.linalg.svd(foot - c0)
        f = vt[0] * (1 if vt[0] @ (R.joints[f"toe_{side}"][:2] - R.joints[f"foot_{side}"][:2]) > 0 else -1)
        g = np.array([f[1], -f[0]])
        self.f, self.g, self.c0 = f, g, c0
        s_all = (self.cloud[:, :2] - c0) @ f
        ank = R.joints[f"foot_{side}"][:2]
        s_a = float((ank - c0) @ f)
        s_max = float(((foot - c0) @ f).max())
        ss = np.linspace(s_a, s_max - .002, L["samples"])
        sf = (foot - c0) @ f; lf = (foot - c0) @ g
        lo, hi, top = [], [], []
        low = self.cloud[self.cloud[:, 2] < .14]
        sl = (low[:, :2] - c0) @ f
        for s in ss:
            m = np.abs(sf - s) < .009
            if m.sum() < 2:
                m = np.argsort(np.abs(sf - s))[:4]
            lo.append(lf[m].min()); hi.append(lf[m].max())
            mt = np.abs(sl - s) < .008
            top.append(low[mt, 2].max() if mt.any() else .03)
        lo, hi, top = (np.array(x) for x in (lo, hi, top))
        s_n = s_max - L["nose_len"]
        rs = s_max + .003 - s_n
        Z = np.where(ss < s_n, L["toe_top"] + (L["ankle_front"] - L["toe_top"]) * np.clip((s_n - ss) / max(s_n - s_a, 1e-6), 0, 1) ** L["power"],
                     L["nose_c"] + (L["toe_top"] - L["nose_c"]) * np.sqrt(np.clip(1 - ((ss - s_n) / rs) ** 2, 0, 1)))
        Z = np.maximum(Z, top + L["top_clear"])
        self.last = {"s": ss, "lo": lo, "hi": hi, "Z": Z, "s_a": s_a, "s_max": s_max}

    def _last_points(self, z, clear):
        L = CFG["last"]; d = self.last
        pts = []
        for s, lo, hi, Z in zip(d["s"], d["lo"], d["hi"], d["Z"]):
            if Z <= z:
                continue
            q = np.clip((z - L["bottom"]) / max(Z - L["bottom"], 1e-6), 0, 1)
            k = (1 - q ** L["n"]) ** (1 / L["n"])
            mid, half = .5 * (lo + hi), .5 * (hi - lo)
            for side in (-1, 1):
                pts.append(self.c0 + self.f * s + self.g * (mid + side * half * k))
        return np.array(pts) if pts else np.zeros((0, 2))

    def at(self, z, lift=0.0):
        z = float(np.clip(z, self.z[0], self.z[-1]))
        k = int(np.clip(np.searchsorted(self.z, z) - 1, 0, len(self.z) - 2))
        t = (z - self.z[k]) / (self.z[k + 1] - self.z[k])
        r = self.rings[k] * (1 - t) + self.rings[k + 1] * t
        n = _unit2(self.norms[k] * (1 - t) + self.norms[k + 1] * t)
        return r + n * lift, n

    def point_at_angle(self, z, ang, lift=0.0):
        """Ray from the level centre at angle `ang` (0 = -Y front, + toward +X) hits the ring polygon."""
        r, n = self.at(z, lift)
        c = r.mean(0)
        d = np.array([np.sin(ang), -np.cos(ang)])
        a, b = r, np.roll(r, -1, 0)
        e = b - a
        den = d[0] * e[:, 1] - d[1] * e[:, 0]
        q = a - c
        t = (q[:, 0] * e[:, 1] - q[:, 1] * e[:, 0]) / np.where(np.abs(den) < 1e-12, 1e-12, den)
        u = (q[:, 0] * d[1] - q[:, 1] * d[0]) / np.where(np.abs(den) < 1e-12, 1e-12, den)
        ok = (t > 0) & (u >= 0) & (u <= 1)
        i = int(np.argmax(np.where(ok, -t, -np.inf))) if ok.any() else 0   # nearest positive hit
        p = c + d * t[i]
        nn = _unit2(n[i] * (1 - u[i]) + n[(i + 1) % len(n)] * u[i])
        return np.array([p[0], p[1], z]), np.array([nn[0], nn[1], 0.0])


def _ring_grid(A, rows_xy, rows_z, uv_v, patch, outward_xy):
    """rows_xy (m, n, 2) closed rings -> grid with a duplicated seam column."""
    P = np.concatenate([rows_xy, rows_xy[:, :1]], 1)
    Z = np.broadcast_to(np.asarray(rows_z, float)[:, None], P.shape[:2])
    P3 = np.concatenate([P, Z[..., None]], -1)
    O = np.concatenate([outward_xy, outward_xy[:, :1]], 1)
    O3 = np.concatenate([O, np.zeros(O.shape[:2] + (1,))], -1)
    u, v = np.meshgrid(np.linspace(0, 1, P.shape[1]), np.asarray(uv_v, float))
    return A.grid(P3, A.patch_uv(np.stack([u, v], -1), patch), O3)


def _fan(A, ring3, z, up, patch):
    c = ring3.mean(0); c[2] = z
    P = np.vstack([ring3, c]); n = len(ring3); ci = n
    F = [[i, (i + 1) % n, ci] if up else [(i + 1) % n, i, ci] for i in range(n)]
    uv = np.zeros((n + 1, 2)) + .5
    m = A.mesh(P, F, A.patch_uv(uv, patch))
    return m


def build_boot(B, R, side, A):
    c = CFG
    sh = Shell(B, R, side, A)
    top = A.CONFIG["boot"]["top"]
    lv = np.array(sorted(z for z in CFG["foot_levels"] + CFG["shaft_levels"] if z <= top + 1e-6))
    ki = [int(np.where(np.isclose(sh.z, z))[0][0]) for z in lv]
    rings, norms = sh.rings[ki], sh.norms[ki]
    upper = _ring_grid(A, rings, lv, lv / top, "leather", norms)
    parts = [upper]
    # --- sole slab: flat bottom on z=0, chamfered top edge, 2.5 mm proud of the upper
    edge, bn = sh.sole, sh.sole_n
    srows = np.array([edge, edge, edge - bn * .0013])
    sz = [0.0, c["sole_top"] - .0020, c["sole_top"]]
    parts.append(_ring_grid(A, srows, sz, [.02, .05, .08], "leather", np.array([bn, bn, bn])))
    r0 = np.c_[srows[0], np.zeros(len(edge))]; r2 = np.c_[srows[2], np.full(len(edge), c["sole_top"])]
    parts.append(_fan(A, r0, 0.0, False, "leather"))
    parts.append(_fan(A, r2, c["sole_top"], True, "leather"))
    # --- straps: raised bands (flat top, tucked edges) evaluated on the shell; the ankle one runs diagonally.
    # They pass OVER the bronze shin shield (they hold it on) and are pushed out by the chord sag of their coarser sampling.
    ns = c["strap_n"]
    s = c["shield"]
    toe_dir = R.joints[f"toe_{side}"][:2] - R.joints[f"foot_{side}"][:2]
    a0 = float(np.arctan2(toe_dir[0], -toe_dir[1])) * .5         # shield centre angle (follows the foot turn-out a little)
    idx = np.round(np.linspace(0, c["n"], ns, endpoint=False)).astype(int) % c["n"]
    nxt = np.r_[idx[1:], idx[:1] + c["n"]]

    def strap_extra(z, ring):
        """per-ring-point extra lift: chord sag of the strap polygon + the shield plate under it."""
        extra = np.zeros(c["n"])
        for i0, i1 in zip(idx, nxt):
            a_, b_ = ring[i0 % c["n"]], ring[i1 % c["n"]]
            e = b_ - a_; nrm = np.array([e[1], -e[0]]) / max(np.linalg.norm(e), 1e-9)
            mid = [ring[j % c["n"]] for j in range(i0 + 1, i1)]
            sag = max([float((q - a_) @ nrm) for q in mid] + [0.0])
            extra[i0 % c["n"]] = max(extra[i0 % c["n"]], sag); extra[i1 % c["n"]] = max(extra[i1 % c["n"]], sag)
        if s["z0"] - .01 < z < s["z1"] + .01:
            cc = ring.mean(0)
            ang = np.arctan2(ring[:, 0] - cc[0], -(ring[:, 1] - cc[1]))
            k = np.clip((z - s["z0"]) / (s["z1"] - s["z0"]), 0, 1)
            half = s["half_angle"] * (s["taper"] + (1 - s["taper"]) * np.sin(k * np.pi / 2)) + .10
            dang = np.abs(np.angle(np.exp(1j * (ang - a0))))
            w = np.clip((half - dang) / .10, 0, 1)
            return extra, w * (s["lift"] + .0026)
        return extra, np.zeros(c["n"])
    for zb, zf, hh in c["straps"]:
        rows, zs, outs = [], [], []
        for dz, lift in [(-hh - .0012, .0002), (-hh, c["strap_lift"]), (hh, c["strap_lift"]), (hh + .0012, .0002)]:
            # per point z: back (+Y side, u=0) at zb, front (u=.5) at zf
            r_b, _ = sh.at(zb + dz); r_f, _ = sh.at(zf + dz)
            u = np.linspace(0, 1, c["n"], endpoint=False)
            wf = .5 - .5 * np.cos(2 * np.pi * u)                    # 0 at the heel, 1 at the front
            zz = zb + (zf - zb) * wf + dz
            pts, nn = [], []
            for i, z in enumerate(zz):
                ring, rn = sh.at(z)
                sag, plate = strap_extra(z, ring)
                ex = sag[i] + plate[i] * (1.0 if lift > .001 else .62)   # edges tuck onto the plate
                pts.append(ring[i] + rn[i] * (lift + ex)); nn.append(rn[i])
            pts, nn = np.array(pts), np.array(nn)
            rows.append(pts[idx]); zs.append(zz[idx]); outs.append(nn[idx])
        rows, zs, outs = np.array(rows), np.array(zs), np.array(outs)
        P = np.concatenate([rows, rows[:, :1]], 1)
        Z = np.concatenate([zs, zs[:, :1]], 1)
        P3 = np.concatenate([P, Z[..., None]], -1)
        O = np.concatenate([outs, outs[:, :1]], 1)
        O3 = np.concatenate([O, np.zeros(O.shape[:2] + (1,))], -1)
        u, v = np.meshgrid(np.linspace(0, 1, ns + 1), [.15, .35, .65, .85])
        parts.append(A.grid(P3, A.patch_uv(np.stack([u, v], -1), "leather"), O3))
    # --- bronze shin shield (front, tapered to the ankle) + gold side rims + a small sun boss
    s = c["shield"]
    tz = np.linspace(s["z0"], s["z1"], s["rows"])
    taper = s["taper"] + (1 - s["taper"]) * np.sin(np.linspace(0, 1, s["rows"]) * np.pi / 2)
    toe_dir = R.joints[f"toe_{side}"][:2] - R.joints[f"foot_{side}"][:2]
    a0 = float(np.arctan2(toe_dir[0], -toe_dir[1])) * .5         # follow the foot's turn-out a little
    grid_p, grid_n = [], []
    for i, zz in enumerate(tz):
        row_p, row_n = [], []
        for t in np.linspace(-1, 1, s["cols"]):
            lift = s["lift"] + .0012 * (1 - t * t)                   # gently crowned plate
            p, n = sh.point_at_angle(zz, a0 + t * s["half_angle"] * taper[i], lift)
            row_p.append(p); row_n.append(n)
        grid_p.append(row_p); grid_n.append(row_n)
    gp, gn = np.array(grid_p), np.array(grid_n)
    uv = np.stack(np.meshgrid(np.linspace(0, 1, s["cols"]), np.linspace(0, 1, s["rows"])), -1)
    parts.append(A.grid(gp, A.patch_uv(uv, "bronze"), gn))
    for k in (0, -1):
        parts.append(A.tube(gp[:, k] + gn[:, k] * .0006, .0016, "gold", 4))
    pb, nb = sh.point_at_angle(s["boss_z"], a0, s["lift"] + .0016)
    parts.append(A.disk(pb, .0125, nb, "gold", 10, .0025))
    return A.join(*parts)


def build_fur(B, R, side, A):
    sh = Shell(B, R, side, A)
    zs = CFG["fur_levels"]
    lifts = [.0016, .0058, .0062, .0014]
    rows = np.array([sh.at(z, l)[0] for z, l in zip(zs, lifts)])
    outs = np.array([sh.at(z)[1] for z in zs])
    idx = np.round(np.linspace(0, CFG["n"], 40, endpoint=False)).astype(int) % CFG["n"]
    base = _ring_grid(A, rows[:, idx], zs, np.linspace(0, 1, len(zs)), "fur", outs[:, idx])
    tufts = []
    n = CFG["n"]
    for row in range(2):
        for i in range(24):
            u = (i + .5 * row) / 24
            j = u * n
            zt, zb = zs[-1] + .010 - row * .018, zs[-1] - .022 - row * .018
            pts, nrm = [], []
            for z, lift in [(zt, .0030), (zb, .0048)]:
                r, nn = sh.at(z, lift)
                q = []
                for dj in (-.7, 0, .7):
                    jj = (j + dj) % n; k0 = int(np.floor(jj)); f = jj - k0
                    q.append(np.r_[r[k0] * (1 - f) + r[(k0 + 1) % n] * f, z])
                pts.append(q)
                nrm.append([np.r_[nn[int(j) % n], 0]] * 3)
            pts, nrm = np.array(pts), np.array(nrm)
            pts[0, 1, 2] += .010 + (i % 3) * .002                    # pointed tuft tip
            pts[0, 1, :2] += nrm[0, 1, :2] * .004
            m = A.grid(pts, A.patch_uv(np.stack(np.meshgrid([0, .5, 1], [1, 0]), -1), "fur"), nrm)
            tufts.append(m)
    return A.join(base, *tufts)


# ------------------------------------------------------------------------------------------------ checks + render
def _poly_signed_dist(poly, pts):
    """Positive inside a CCW polygon (n,2); pts (m,2)."""
    a = poly[None]; b = np.roll(poly, -1, 0)[None]; p = pts[:, None]
    e = b - a; t = np.clip(((p - a) * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-16), 0, 1)
    d = np.linalg.norm(p - (a + e * t[..., None]), axis=-1).min(1)
    # crossing test
    y = pts[:, 1][:, None]; x = pts[:, 0][:, None]
    ax, ay, bx, by = a[..., 0], a[..., 1], b[..., 0], b[..., 1]
    cond = (ay > y) != (by > y)
    xi = ax + (y - ay) * (bx - ax) / np.where(np.abs(by - ay) < 1e-16, 1e-16, by - ay)
    inside = (cond & (x < xi)).sum(1) % 2 == 1
    return np.where(inside, d, -d)


def check_skin(B, R, side, A):
    sh = Shell(B, R, side, A)
    top = A.CONFIG["boot"]["top"]
    names = [f"thigh_{side}", f"shin_{side}", f"foot_{side}", f"toe_{side}"]
    w = B["W"][:, [B["bones"].index(b) for b in names]].sum(1)
    sel = (w > .25) & (B["P"][:, 2] < top - .002)
    P = B["P"][sel]
    worst, out = np.inf, 0
    res = np.zeros(len(P))
    sole = sh.sole
    for i, p in enumerate(P):
        if p[2] <= CFG["sole_top"]:
            d = _poly_signed_dist(sole, p[None, :2])[0]
        else:
            r, _ = sh.at(p[2])
            d = _poly_signed_dist(r, p[None, :2])[0]
        res[i] = d
    return {"verts": int(len(P)), "worst_clear_mm": round(float(res.min() * 1000), 2),
            "outside": int((res < 0).sum()), "under_1mm": int((res < .001).sum()),
            "p5_mm": round(float(np.percentile(res, 5) * 1000), 2)}


def _render(meshes, view, size=(300, 420), bounds=None):
    """Tiny z-buffer: meshes = [(P, F, rgb)]; view = yaw degrees around Z (0 = from -Y front)."""
    W, H = size
    yaw = np.radians(view)
    Rz = np.array([[np.cos(yaw), -np.sin(yaw), 0], [np.sin(yaw), np.cos(yaw), 0], [0, 0, 1]])
    allp = np.concatenate([m[0] for m in meshes]) @ Rz.T
    if bounds is None:
        lo, hi = allp.min(0), allp.max(0)
    else:
        lo, hi = bounds
    scale = min((W - 20) / max(hi[0] - lo[0], 1e-6), (H - 20) / max(hi[2] - lo[2], 1e-6))
    img = np.full((H, W, 3), 235.0); zb = np.full((H, W), np.inf)
    light = np.array([-.45, -.75, .5]); light /= np.linalg.norm(light)
    for P, F, rgb in meshes:
        Q = P @ Rz.T
        sx = (Q[:, 0] - lo[0]) * scale + 10; sy = H - ((Q[:, 2] - lo[2]) * scale + 10); depth = Q[:, 1]
        tri = Q[F]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        shade = np.abs(n @ light) * .75 + .25
        for f, s in zip(F, shade):
            x = sx[f]; y = sy[f]; d = depth[f]
            x0, x1 = int(max(0, np.floor(x.min()))), int(min(W - 1, np.ceil(x.max())))
            y0, y1 = int(max(0, np.floor(y.min()))), int(min(H - 1, np.ceil(y.max())))
            if x1 < x0 or y1 < y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
            den = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(den) < 1e-9:
                continue
            l0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / den
            l1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / den
            l2 = 1 - l0 - l1
            m = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
            if not m.any():
                continue
            dd = l0 * d[0] + l1 * d[1] + l2 * d[2]
            sub = zb[y0:y1 + 1, x0:x1 + 1]; im = img[y0:y1 + 1, x0:x1 + 1]
            m &= dd < sub
            sub[m] = dd[m]; im[m] = np.array(rgb, float) * s
    return np.uint8(np.clip(img, 0, 255))


def _part_rgb_from_uv(A, UV):
    """Colour each triangle by the gear patch its UVs fall in."""
    cols = {"scale": (170, 122, 65), "bronze": (176, 128, 62), "leather": (78, 50, 36), "cloth": (121, 30, 27),
            "fur": (205, 188, 160), "gold": (214, 170, 80), "teal": (20, 102, 98)}
    c = UV.mean(1)
    out = np.zeros((len(UV), 3)) + cols["leather"]
    for k, (a, b, cc, d) in A.CONFIG["patches"].items():
        m = (c[:, 0] >= a - .01) & (c[:, 0] <= cc + .01) & (c[:, 1] >= b - .01) & (c[:, 1] <= d + .01)
        out[m] = cols[k]
    return out


def _render_parts(A, parts, skin, view, bounds):
    meshes = [(skin["P"], skin["F"], (196, 180, 170))]
    for m in parts:
        cols = _part_rgb_from_uv(A, m["UV"])
        for col in np.unique(cols, axis=0):
            sel = np.all(cols == col, axis=1)
            meshes.append((m["P"], m["F"][sel], tuple(col)))
    return _render(meshes, view, bounds=bounds)


def main():
    import os, sys, json
    from pathlib import Path
    from PIL import Image, ImageDraw
    HERE = Path(__file__).resolve().parent
    sys.path.insert(0, str(HERE))
    import armour_r30 as A
    T = A.T
    B = T.load_body(); R = T.Rig()
    rep = {}
    built = {}
    for side in "LR":
        boot = build_boot(B, R, side, A); fur = build_fur(B, R, side, A)
        built[side] = (boot, fur)
        rep[side] = {"boot_tris": int(len(boot["F"])), "fur_tris": int(len(fur["F"])),
                     "sole_zmin_mm": round(float(boot["P"][:, 2].min() * 1000), 3),
                     "skin": check_skin(B, R, side, A)}
        # sole flatness: verts at z<1mm
        low = boot["P"][boot["P"][:, 2] < .001]
        rep[side]["sole_flat_verts"] = int(len(low)); rep[side]["sole_z_ptp_mm"] = round(float(np.ptp(low[:, 2]) * 1000), 3)
    print(json.dumps(rep, indent=1))
    # render r29 vs r30 (right boot)
    root = HERE.parents[4]
    old = {}
    for nm in ("boot_R", "fur_R"):
        z = np.load(root / "progress/tmp/seraphine_r29/frozen/armour" / (nm + ".npz"))
        old[nm] = {"P": z["P"].astype(float), "F": z["F"], "UV": z["UV"]}
    # leg skin for context
    names = ["thigh_R", "shin_R", "foot_R", "toe_R"]
    w = B["W"][:, [B["bones"].index(b) for b in names]].sum(1)
    fm = (w[B["F"]].mean(1) > .25) & (B["P"][B["F"]][:, :, 2].mean(1) < .60)
    skin = {"P": B["P"], "F": B["F"][fm]}
    views = [(-90, "outer side"), (0, "front"), (-35, "3/4"), (180, "back")]
    tiles = []
    for label, parts in [("r29", [old["boot_R"], old["fur_R"]]), ("r30", list(built["R"]))]:
        row = []
        for v, name in views:
            yaw = np.radians(v); Rz = np.array([[np.cos(yaw), -np.sin(yaw), 0], [np.sin(yaw), np.cos(yaw), 0], [0, 0, 1]])
            allp = np.concatenate([old["boot_R"]["P"], built["R"][0]["P"]]) @ Rz.T
            bounds = (allp.min(0) - np.array([.01, 0, .02]), allp.max(0) + .03)
            im = _render_parts(A, parts, skin, v, bounds)
            im = Image.fromarray(im); ImageDraw.Draw(im).text((8, 6), f"{label} {name}", fill=(0, 0, 0))
            row.append(im)
        tiles.append(row)
    W, H = tiles[0][0].size
    sheet = Image.new("RGB", (W * len(views), H * 2), (255, 255, 255))
    for r, row in enumerate(tiles):
        for c, im in enumerate(row):
            sheet.paste(im, (c * W, r * H))
    out = root / "progress/shots/hero-seraphine/r30-fix/body-armour/boots_r29_vs_r30.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
    # foot close-up (z < .2), 2x tiles
    tiles = []
    for label, parts in [("r29", [old["boot_R"]]), ("r30", [built["R"][0]])]:
        row = []
        for v, name in [(-90, "outer side"), (-35, "3/4 front"), (145, "3/4 back")]:
            yaw = np.radians(v); Rz = np.array([[np.cos(yaw), -np.sin(yaw), 0], [np.sin(yaw), np.cos(yaw), 0], [0, 0, 1]])
            allp = np.concatenate([old["boot_R"]["P"], built["R"][0]["P"]])
            allp = allp[allp[:, 2] < .2] @ Rz.T
            bounds = (allp.min(0) - np.array([.01, 0, .01]), allp.max(0) + np.array([.01, 0, .01]))
            meshes = [(skin["P"], skin["F"], (196, 180, 170))]
            for m in parts:
                cols = _part_rgb_from_uv(A, m["UV"])
                for col in np.unique(cols, axis=0):
                    sel = np.all(cols == col, axis=1); meshes.append((m["P"], m["F"][sel], tuple(col)))
            im = Image.fromarray(_render(meshes, v, size=(420, 300), bounds=bounds))
            ImageDraw.Draw(im).text((8, 6), f"{label} foot {name}", fill=(0, 0, 0)); row.append(im)
        tiles.append(row)
    W, H = tiles[0][0].size
    sheet = Image.new("RGB", (W * 3, H * 2), (255, 255, 255))
    for r, row in enumerate(tiles):
        for c, im in enumerate(row):
            sheet.paste(im, (c * W, r * H))
    sheet.save(out.with_name("boots_foot_r29_vs_r30.png"))
    (HERE.parent / "boots_r30_report.json").write_text(json.dumps(rep, indent=1))
    print(out)


if __name__ == "__main__":
    main()
