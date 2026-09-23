"""Hair / fur as sculpted clump meshes (no alpha cards -> no sorting problems).

sweep_lock() builds one tapered lock with a lens-shaped cross-section and a per-lock UV ("lockuv":
u across the lock, v root->tip) that the bake shaders use for strand grooves.
drape_locks() integrates many locks at once from roots on the scalp, following a flow field + gravity
and colliding with the body SDF (so hair lies on the traps/shoulders instead of passing through).
"""
import math
import numpy as np

from .sdf import V, norm


def _frames(P, nrm_hint):
    T = np.gradient(P, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
    N = nrm_hint - T * np.sum(nrm_hint * T, axis=1, keepdims=True)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    B = np.cross(T, N)
    return T, N, B


def sweep_lock(P, width, thick, nrm_hint, n_around=6, lens=0.75, twist=0.0):
    """P (n,3) path; width/thick (n,); nrm_hint (n,3). Returns verts (m,3), faces list, loop uvs list."""
    P = np.asarray(P, float)
    n = len(P)
    T, N, B = _frames(P, np.asarray(nrm_hint, float))
    verts, faces, uvs = [], [], []
    ring_idx = []
    for i in range(n - 1):
        ang0 = twist * i / max(1, n - 1)
        ids = []
        for j in range(n_around):
            a = 2 * math.pi * j / n_around + ang0
            ca, sa = math.cos(a), math.sin(a)
            # lens profile: flatter on top, sharper edges
            x = ca * width[i] * 0.5
            y = math.copysign(abs(sa) ** lens, sa) * thick[i] * 0.5
            ids.append(len(verts))
            verts.append(P[i] + B[i] * x + N[i] * y)
        ring_idx.append(ids)
    tip = len(verts)
    verts.append(P[-1])
    for i in range(n - 2):
        v0 = i / (n - 1)
        v1 = (i + 1) / (n - 1)
        for j in range(n_around):
            j1 = (j + 1) % n_around
            a, b, c, d = ring_idx[i][j], ring_idx[i][j1], ring_idx[i + 1][j1], ring_idx[i + 1][j]
            faces.append((a, b, c, d))
            u0, u1 = j / n_around, (j + 1) / n_around
            uvs.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    last = ring_idx[-1]
    vl = (n - 2) / (n - 1)
    for j in range(n_around):
        j1 = (j + 1) % n_around
        faces.append((last[j], last[j1], tip))
        uvs.append([(j / n_around, vl), ((j + 1) / n_around, vl), ((j + 0.5) / n_around, 1.0)])
    # root cap (fan, buried in the scalp)
    first = ring_idx[0]
    faces.append(tuple(reversed(first)))
    uvs.append([((k + 0.5) / n_around, 0.0) for k in reversed(range(n_around))])
    return np.array(verts), faces, uvs


def resample_path(P, n):
    P = np.asarray(P, float)
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, P[:, k]) for k in range(3)], axis=1)


def drape_locks(sculpt, roots, dirs, lengths, steps=24, clearance=0.012, gravity=0.55, stiff=0.82,
                flow=None, seed=1, curl=0.0, outward=None, gravity_ramp=None, clear_ramp=None, hug=0.0):
    """Vectorised lock integration. roots/dirs (m,3), lengths (m,). Returns list of (steps+1,3) paths.
    gravity_ramp(dist_m) -> 0..1 scales gravity by distance travelled (hair hugs the scalp first, then falls);
    clear_ramp(dist_m) -> extra clearance by distance travelled."""
    rng = np.random.RandomState(seed)
    m = len(roots)
    P = np.array(roots, float)
    v = np.array([norm(d) for d in dirs])
    ds = np.asarray(lengths, float) / steps
    clear0 = np.broadcast_to(np.asarray(clearance, float), (m,)).copy()
    clear = clear0.copy()
    paths = [P.copy()]
    g = V(0, 0, -1)
    for s in range(steps):
        t = (s + 1) / steps
        dist = ds * (s + 1)
        f = flow(P, t) if flow is not None else 0.0
        gw = gravity * (gravity_ramp(dist) if gravity_ramp is not None else 1.0)
        if np.ndim(gw):
            gw = np.asarray(gw)[:, None]
        if clear_ramp is not None:
            clear = clear0 + clear_ramp(dist)
        v = norm_rows(v * stiff + (1 - stiff) * (g * gw + f))
        if curl:
            side = np.cross(v, V(0, 0, 1))
            v = norm_rows(v + side * curl * math.sin(t * 6.0) * 0.2)
        P_prev = P.copy()
        P = P + v * ds[:, None]
        if hug > 0:
            # hug phase: attract onto the offset surface (a straight tangent would leave a curved skull)
            hg = dist < hug
            if hg.any():
                Q = P[hg]
                for _ in range(2):
                    dq = sculpt.dist(Q) - clear[hg]
                    Q = Q - sculpt.grad(Q) * dq[:, None]
                P[hg] = Q
                vn = P[hg] - P_prev[hg]
                v[hg] = norm_rows(vn)
        # collide: push outside body + clearance
        for _ in range(2):
            d = sculpt.dist(P) - clear
            bad = d < 0
            if bad.any():
                gr = sculpt.grad(P[bad])
                P[bad] -= gr * d[bad][:, None]
                # remove velocity component into the body
                vb = v[bad]
                into = np.sum(vb * gr, axis=1)
                vb = vb - gr * np.minimum(into, 0)[:, None]
                v[bad] = norm_rows(vb)
        paths.append(P.copy())
    return [np.array([p[i] for p in paths]) for i in range(m)]


def norm_rows(a):
    return a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)


class LockSet:
    """Accumulates locks into one mesh (with lockuv + per-vertex 'along' parameter + lock id)."""

    def __init__(self):
        self.verts, self.faces, self.uvs, self.along, self.lock_id = [], [], [], [], []
        self.dims = []          # per lock (mean perimeter, length) in metres -> UV texel density
        self.n = 0

    def add(self, P, width, thick, nrm_hint, n_around=6, lens=0.75, twist=0.0):
        P = np.asarray(P, float)
        length = float(np.linalg.norm(np.diff(P, axis=0), axis=1).sum())
        w, t = np.asarray(width, float), np.asarray(thick, float)
        perim = float(np.mean(math.pi * np.sqrt((w * w + t * t) / 2.0)))     # ellipse perimeter approx
        self.dims.append((max(perim, 1e-4), max(length, 1e-4)))
        v, f, uv = sweep_lock(P, width, thick, nrm_hint, n_around, lens, twist)
        base = sum(len(x) for x in self.verts)
        self.verts.append(v)
        self.faces.extend([tuple(i + base for i in face) for face in f])
        self.uvs.extend(uv)
        n = len(P)
        al = np.repeat(np.arange(n - 1) / (n - 1), n_around)
        self.along.append(np.concatenate([al, [1.0]]))
        self.lock_id.append(np.full(len(v), self.n))
        self.n += 1

    def to_object(self, name, collection=None):
        import bpy
        V_ = np.concatenate(self.verts).astype(np.float32)
        me = bpy.data.meshes.new(name)
        me.from_pydata(V_.tolist(), [], self.faces)
        me.update()
        uvl = me.uv_layers.new(name="lockuv")
        flat = [c for face in self.uvs for uv in face for c in uv]
        uvl.data.foreach_set("uv", np.array(flat, np.float32))
        me.shade_smooth()
        a = me.attributes.new("along", "FLOAT", "POINT")
        a.data.foreach_set("value", np.concatenate(self.along).astype(np.float32))
        b = me.attributes.new("lock_id", "FLOAT", "POINT")
        b.data.foreach_set("value", np.concatenate(self.lock_id).astype(np.float32))
        ob = bpy.data.objects.new(name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        return ob


def taper_profile(n, w0, w_mid, tip_frac=0.45, root_frac=0.12):
    t = np.linspace(0, 1, n)
    w = np.full(n, w_mid)
    r = t < root_frac
    w[r] = w0 + (w_mid - w0) * (t[r] / root_frac)
    tt = np.clip((t - (1 - tip_frac)) / tip_frac, 0, 1)
    w = w * (1 - tt ** 1.6 * 0.94)
    return w


def tuft_ring(sculpt, centers, normals, down, length=(0.04, 0.07), width=(0.018, 0.03), thick=0.006,
              seed=3, n_seg=5, n_around=5, droop=0.7):
    """Short fur clumps rooted at points with outward normals, pointing mostly `down`."""
    rng = np.random.RandomState(seed)
    out = []
    for c, nrm in zip(centers, normals):
        L = rng.uniform(*length)
        w = rng.uniform(*width)
        d0 = norm(nrm * (1 - droop) + V(down) * droop + rng.normal(0, 0.18, 3))
        pts = [c - nrm * 0.004]
        p = pts[0].copy()
        v = d0
        for i in range(n_seg):
            v = norm(v + V(down) * 0.25 + nrm * 0.05)
            p = p + v * (L / n_seg)
            pts.append(p.copy())
        P = np.array(pts)
        wid = taper_profile(len(P), w * 0.8, w, tip_frac=0.6, root_frac=0.15)
        th = taper_profile(len(P), thick, thick, tip_frac=0.6, root_frac=0.15)
        out.append((P, wid, th, np.tile(nrm, (len(P), 1))))
    return out


def groom(sculpt, head_c, roots_dir, region_fn, n=110, seed=11, flow_fn=None, length_fn=None, width=(0.05, 0.072),
          thick=(0.012, 0.018), steps=26, gravity=0.75, stiff=0.86, hug=0.12, clearance=0.006, clear_add=0.016,
          wave=0.012, wave_len=0.19):
    """Stylised clump groom (heroes' manes, beards, horse tails...).
    Roots: golden-spiral directions from head_c filtered by region_fn(dir) and projected onto the sculpt.
    flow_fn(root, normal) -> initial tangent direction; length_fn(root_dir) -> lock length (m).
    Clumps hug the surface for `hug` metres (gravity ramps in afterwards), keep `clearance` from the body
    (growing by `clear_add` further along), and get a gentle lateral S-wave.
    Returns list of dict(path (k,3), width, thick, root_dir)."""
    rng = np.random.RandomState(seed)
    golden = math.pi * (3 - math.sqrt(5))
    cand = []
    N = n * 6
    for i in range(N):
        z = 1 - 2 * (i + 0.5) / N
        r = math.sqrt(max(0, 1 - z * z))
        a = i * golden
        d = V(math.cos(a) * r, math.sin(a) * r, z)
        if region_fn(d):
            cand.append(d)
    cand = np.array(cand)
    if len(cand) > n:
        cand = cand[np.linspace(0, len(cand) - 1, n).astype(int)]
    P0 = sculpt.project(head_c + cand * 0.2, offset=0.0)
    Ng = sculpt.grad(P0)
    roots, dirs, lens, clear = [], [], [], []
    for p, g, d in zip(P0, Ng, cand):
        f = flow_fn(p, g) if flow_fn else V(0, 1, -0.3)
        f = f - g * np.dot(f, g)
        f = norm(f) if np.linalg.norm(f) > 1e-6 else norm(np.cross(g, V(1, 0, 0)))
        roots.append(p - g * 0.003)
        dirs.append(norm(f + g * 0.06))
        lens.append((length_fn(d) if length_fn else 0.4) * rng.uniform(0.9, 1.08))
        clear.append(clearance * rng.uniform(0.8, 1.4))

    def flow(Pp, t):
        return np.zeros_like(Pp)
    paths = drape_locks(sculpt, np.array(roots), np.array(dirs), np.array(lens), steps=steps,
                        clearance=np.array(clear), gravity=gravity, stiff=stiff, flow=flow,
                        gravity_ramp=lambda dist: np.clip((dist - hug) / 0.08, 0.0, 1.0),
                        clear_ramp=lambda dist: clear_add * np.clip((dist - hug) / 0.15, 0.0, 1.0), hug=hug)
    out = []
    for i, path in enumerate(paths):
        path = np.array(path)
        if wave > 0:   # lateral S-wave in the plane perpendicular to the lock and the scalp normal
            T = np.gradient(path, axis=0)
            T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
            side = np.cross(T, np.tile(Ng[i], (len(path), 1)))
            side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
            sl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
            ph = rng.uniform(0, 2 * math.pi)
            amp = wave * np.clip(sl / 0.12, 0, 1)
            path = path + side * (amp * np.sin(sl / wave_len * 2 * math.pi + ph))[:, None]
        out.append(dict(path=path, width=rng.uniform(*width), thick=rng.uniform(*thick), root_dir=cand[i],
                        normal=Ng[i]))
    return out
