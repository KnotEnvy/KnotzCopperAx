"""r30 raised leather bands (straps, cup frames, back band, belt) fitted to the skin. numpy/scipy only.
Every band: centreline projected onto the actual skin (exact closest point on triangles), smoothed along its length so it
bridges hollows (clavicle, sternum, cleavage), pushed out until the INNER face clears the skin by `standoff` everywhere
(edges included), stadium-like cross-section (flat faces, rounded edges) of `width` x `thick`."""
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree


def unit(a):
    a = np.asarray(a, float)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def closest_pt_tri(p, a, b, c):
    ab = b - a; ac = c - a; ap = p - a
    d1 = (ab * ap).sum(-1); d2 = (ac * ap).sum(-1)
    bp = p - b; d3 = (ab * bp).sum(-1); d4 = (ac * bp).sum(-1)
    cp = p - c; d5 = (ab * cp).sum(-1); d6 = (ac * cp).sum(-1)
    va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
    den = 1 / np.where(np.abs(va + vb + vc) < 1e-24, 1e-24, va + vb + vc)
    res = a + ab * (vb * den)[..., None] + ac * (vc * den)[..., None]
    sel = lambda m, q: np.where(m[..., None], q, res)
    t = (d4 - d3) / np.maximum((d4 - d3) + (d5 - d6), 1e-24)
    res = sel((va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0), b + (c - b) * t[..., None])
    t = d2 / np.maximum(d2 - d6, 1e-24); res = sel((vb <= 0) & (d2 >= 0) & (d6 <= 0), a + ac * t[..., None])
    res = sel((d6 >= 0) & (d5 <= d6), c)
    t = d1 / np.maximum(d1 - d3, 1e-24); res = sel((vc <= 0) & (d1 >= 0) & (d3 <= 0), a + ab * t[..., None])
    res = sel((d3 >= 0) & (d4 <= d3), b)
    res = sel((d1 <= 0) & (d2 <= 0), a)
    return res


class Skin:
    def __init__(self, P, F, mask=None):
        P = np.asarray(P, float); F = np.asarray(F)
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        VN = np.zeros_like(P)
        for k in range(3):
            np.add.at(VN, F[:, k], fn)
        self.VN = unit(VN)
        if mask is not None:
            F = F[mask]
        self.P, self.F = P, F
        self.tri = P[F]; self.tree = cKDTree(self.tri.mean(1))

    def closest(self, Q, k=24):
        Q = np.asarray(Q, float); shp = Q.shape; Q = Q.reshape(-1, 3)
        _, ii = self.tree.query(Q, k=k)
        t = self.tri[ii]
        cp = closest_pt_tri(Q[:, None], t[:, :, 0], t[:, :, 1], t[:, :, 2])
        d = np.linalg.norm(cp - Q[:, None], axis=2); j = d.argmin(1); r = np.arange(len(Q))
        best = cp[r, j]; tri = ii[r, j]; a, b, c = (self.P[self.F[tri, m]] for m in range(3))
        v0, v1, v2 = b - a, c - a, best - a
        d00 = (v0 * v0).sum(1); d01 = (v0 * v1).sum(1); d11 = (v1 * v1).sum(1); d20 = (v2 * v0).sum(1); d21 = (v2 * v1).sum(1)
        den = np.maximum(d00 * d11 - d01 * d01, 1e-24); bv = (d11 * d20 - d01 * d21) / den; bw = (d00 * d21 - d01 * d20) / den
        bu = 1 - bv - bw
        n = unit(bu[:, None] * self.VN[self.F[tri, 0]] + bv[:, None] * self.VN[self.F[tri, 1]] + bw[:, None] * self.VN[self.F[tri, 2]])
        sd = d[r, j] * np.sign(((Q - best) * n).sum(1) + 1e-12)
        return best.reshape(shp), sd.reshape(shp[:-1]), n.reshape(shp)


def resample(ctrl, step, closed=False):
    ctrl = np.asarray(ctrl, float)
    if closed:
        ctrl = np.vstack([ctrl, ctrl[:1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ctrl, axis=0), axis=1))]
    cs = CubicSpline(s, ctrl, bc_type="periodic" if closed else "not-a-knot")
    fine = cs(np.linspace(0, s[-1], 400))
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]
    n = max(3, int(round(L[-1] / step)) + 1)
    tt = np.interp(np.linspace(0, L[-1], n), L, np.linspace(0, s[-1], 400))
    out = cs(tt)
    return out[:-1] if closed else out


def section(nsec, e=3.2):
    a = np.linspace(0, 2 * np.pi, nsec, endpoint=False) + np.pi / nsec
    c, s = np.cos(a), np.sin(a)
    return np.sign(c) * np.abs(c) ** (2 / e), np.sign(s) * np.abs(s) ** (2 / e)


def smooth_path(c, sig, closed):
    """Gaussian along the path; open paths use point-reflection padding so the END POINTS stay put (no shortening)."""
    if closed:
        return gaussian_filter1d(c, sig, axis=0, mode="wrap")
    pad = min(int(4 * sig) + 1, len(c) - 1)
    ext = np.vstack([2 * c[0] - c[pad:0:-1], c, 2 * c[-1] - c[-2:-pad - 2:-1]])
    return gaussian_filter1d(ext, sig, axis=0, mode="nearest")[pad:pad + len(c)]


def band(skin, ctrl, width, thick, standoff, step=.008, smooth=.010, nsec=10, closed=False, project=True, lift=None):
    """-> dict(P (ns*nsec[+2],3), F, sec (ns, nsec) vertex ids, base (ns,3) skin points, centre, n, b, t, clear_min)."""
    pts = resample(ctrl, step, closed)
    base, _, n = skin.closest(pts) if project else (pts, None, skin.closest(pts)[2])
    mode = "wrap" if closed else "nearest"
    sig = max(smooth / step, .5)
    n = unit(gaussian_filter1d(n, sig, axis=0, mode=mode))
    half = thick / 2
    centre = base + n * (standoff + half + (0 if lift is None else np.asarray(lift)[:, None]))
    centre = smooth_path(centre, sig, closed)
    xs, ys = section(nsec)
    for _ in range(5):
        t = unit(np.gradient(centre, axis=0)) if not closed else unit(np.roll(centre, -1, 0) - np.roll(centre, 1, 0))
        nn = unit(n - t * (n * t).sum(1, keepdims=True)); b = unit(np.cross(t, nn))
        ring = centre[:, None] + b[:, None] * (xs * width / 2)[None, :, None] + nn[:, None] * (ys * half)[None, :, None]
        _, sd, _ = skin.closest(ring)
        need = np.where(ys[None] < 0, standoff, standoff + half * (1 + ys[None]))   # inner face: standoff, outer: more
        deficit = np.maximum(need - sd, 0).max(1)
        if deficit.max() < 2e-4:
            break
        push = gaussian_filter1d(np.maximum.accumulate(np.zeros_like(deficit)) + deficit, 1.0, mode=mode)
        centre = centre + nn * np.maximum(push, deficit)[:, None] * 1.05
    t = unit(np.gradient(centre, axis=0)) if not closed else unit(np.roll(centre, -1, 0) - np.roll(centre, 1, 0))
    nn = unit(n - t * (n * t).sum(1, keepdims=True)); b = unit(np.cross(t, nn))
    ring = centre[:, None] + b[:, None] * (xs * width / 2)[None, :, None] + nn[:, None] * (ys * half)[None, :, None]
    _, sd, _ = skin.closest(ring)
    ns = len(centre); P = ring.reshape(-1, 3); sec = np.arange(ns * nsec).reshape(ns, nsec); F = []
    rows = range(ns) if closed else range(ns - 1)
    for i in rows:
        j = (i + 1) % ns
        for k in range(nsec):
            a, bb, c, d = sec[i, k], sec[i, (k + 1) % nsec], sec[j, k], sec[j, (k + 1) % nsec]
            F += [(a, c, bb), (bb, c, d)]
    if not closed:
        for end, sgn in ((0, -1), (ns - 1, 1)):
            cid = len(P); P = np.vstack([P, centre[end]])
            for k in range(nsec):
                a, bb = sec[end, k], sec[end, (k + 1) % nsec]
                F.append((a, bb, cid) if sgn < 0 else (bb, a, cid))
    F = np.array(F, np.int32)
    # outward winding check on the first quad
    tri = P[F[0]]; nf = np.cross(tri[1] - tri[0], tri[2] - tri[0])
    if nf @ (tri.mean(0) - centre[0]) < 0:
        F = F[:, ::-1]
    station = np.concatenate([np.repeat(np.arange(ns), nsec), np.array([0, ns - 1][:len(P) - ns * nsec], int)]).astype(int)
    u = np.r_[np.tile(np.linspace(0, 1, nsec), ns), [.5] * (len(P) - ns * nsec)]
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(centre, axis=0), axis=1))]
    v = (L / max(L[-1], 1e-9))[station]
    return {"P": P, "F": F, "station": station, "uv_vert": np.stack([u, v], 1), "base": base, "centre": centre,
            "n": nn, "b": b, "t": t, "clear_min_mm": float(sd[:, ys < 0].min() * 1000), "length": float(L[-1]), "ns": ns}


def torus(centre, normal, R, r, nu=16, nv=6):
    normal = unit(normal); ref = np.array([0, 0, 1.]) if abs(normal[2]) < .9 else np.array([1., 0, 0])
    A = unit(np.cross(normal, ref)); Bv = np.cross(normal, A)
    u = np.linspace(0, 2 * np.pi, nu, endpoint=False); v = np.linspace(0, 2 * np.pi, nv, endpoint=False)
    uu, vv = np.meshgrid(u, v, indexing="ij")
    rad = (R + r * np.cos(vv))[..., None]
    P = centre + rad * (np.cos(uu)[..., None] * A + np.sin(uu)[..., None] * Bv) + (r * np.sin(vv))[..., None] * normal
    P = P.reshape(-1, 3); F = []
    for i in range(nu):
        for j in range(nv):
            a = i * nv + j; b = i * nv + (j + 1) % nv; c = ((i + 1) % nu) * nv + j; d = ((i + 1) % nu) * nv + (j + 1) % nv
            F += [(a, c, b), (b, c, d)]
    F = np.array(F, np.int32)
    tri = P[F[0]]; nf = np.cross(tri[1] - tri[0], tri[2] - tri[0])
    ctr_tube = centre + R * A
    if nf @ (tri.mean(0) - ctr_tube) < 0:
        F = F[:, ::-1]
    uv = np.stack([np.repeat(u / (2 * np.pi), nv), np.tile(v / (2 * np.pi), nu)], 1)
    return {"P": P, "F": F, "uv_vert": uv}
