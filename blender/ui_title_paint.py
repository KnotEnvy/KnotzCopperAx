"""Title / menu backdrop (ui-flow r8, throne + ridges + trees repainted in r9): a painted, layered dusk matching the logo's crimson + copper - ember-lit clouds, a low sun
glowing behind the thorned Serpent Throne, receding ridges in atmospheric haze, the burning village and the Keep, a copper axe planted in
the foreground, dead trees. Pure numpy (Blender's bundled python, no Blender slot):

    ~/.local/opt/blender-5.2.1-linux-x64/5.2/python/bin/python3.13 blender/ui_title_paint.py [out.png] [W H]
      -> progress/tmp/title_backdrop.png   (then: node tools/ui-art-encode.mjs <png> public/assets/ui/title_backdrop.webp 80)
The centre column (banner + wordmark + menu) is kept calm: the focal throne/sun sit right of centre, the village left.
"""
import os
import sys
import math
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lib.mapkit import fbm, ridged, smoothstep, mix, blur, save_png, hexc  # noqa: E402

ROOT = os.path.dirname(HERE)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'progress', 'tmp', 'title_backdrop.png')
W = int(sys.argv[2]) if len(sys.argv) > 3 else 1920
H = int(sys.argv[3]) if len(sys.argv) > 3 else 1080
S = W / 1920.0
rs = np.random.RandomState(31)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
X1, Y1 = X / S, Y / S                       # authoring coordinates (1920x1080)
c3 = lambda h: np.array(hexc(h), np.float32)

HOR = 705.0                                  # horizon (glow) line
SUN = (1632.0, 575.0)

# ------------------------------------------------------------------------------------------------ sky
t = np.clip(Y1 / HOR, 0, 1)
sky_top, sky_mid, sky_low, sky_hor = c3('#07030a'), c3('#2a0b18'), c3('#8a2414'), c3('#f08a30')
sky = np.where(t[..., None] < .5, mix(sky_top, sky_mid, np.clip(t / .5, 0, 1)[..., None] ** 1.1),
               np.where(t[..., None] < .82, mix(sky_mid, sky_low, np.clip((t - .5) / .32, 0, 1)[..., None]), mix(sky_low, sky_hor, np.clip((t - .82) / .18, 0, 1)[..., None] ** 1.4)))
# sun glow: wide warm bloom + hard-ish disc
d = np.hypot(X1 - SUN[0], (Y1 - SUN[1]) * 1.15)
glow = np.exp(-(d / 460.0) ** 1.2) * 1.05 + np.exp(-(d / 130.0) ** 1.6) * .7
sky = sky + np.array([1.0, .52, .16], np.float32)[None, None, :] * glow[..., None]
disc = 1 - smoothstep(118, 126, d)
sky = mix(sky, mix(c3('#ffb040'), c3('#ffe6a0'), np.clip(1 - d / 120.0, 0, 1)[..., None] ** 2), (disc * .95)[..., None])
# clouds: long horizontal bands, edge-lit from below by the horizon glow
cn = fbm(X1 / 520 + 3, Y1 / 70, 5, seed=21)
cn2 = fbm(X1 / 260 + 9, Y1 / 44, 4, seed=22)
dens = smoothstep(.46, .74, cn * .75 + cn2 * .35 + (1 - t) * .16 - .08) * smoothstep(.10, .45, t)
under = np.clip(dens - np.roll(dens, -7, axis=0), -1, 1)                    # >0 where the cloud's lower edge faces the glow
under = blur(np.clip(under, 0, 1), 3) * 3.2
warm_near = np.exp(-(np.hypot(X1 - SUN[0], Y1 - SUN[1]) / 900.0) ** 1.3)
cloud_col = mix(c3('#1a0714'), c3('#6a2230'), (t * .9)[..., None]) + np.array([1.0, .5, .18], np.float32)[None, None, :] * (under * (.35 + .9 * warm_near))[..., None]
cloud_col = cloud_col + np.array([1.0, .45, .15], np.float32)[None, None, :] * (dens * warm_near * .22)[..., None]
img = mix(sky, cloud_col, (dens * .82)[..., None])

# ------------------------------------------------------------------------------------------------ ridges (r9: varied crests, no repeated sawtooth)
XS = (np.arange(W, dtype=np.float32) / S)[None, :]


def _n1(x, y, oct, seed):   # smooth 1-D noise along the ridge line
    return fbm(x, np.full_like(x, y), oct, seed=seed)[0]


def _r1(x, y, oct, seed):
    return ridged(x, np.full_like(x, y), oct, seed=seed)[0]


def prof_massif(base, amp, seed):
    """Far range: a few tall irregular summits with jagged flanks only where a low-frequency envelope allows it, saddles between."""
    big = _n1(XS / 700 + seed, 1.3, 3, seed)
    env = smoothstep(.40, .70, _n1(XS / 420 + seed * 2, 4.1, 2, seed + 3))
    jag = _r1(XS / 170 + seed, seed * 1.7, 4, seed + 7)
    h = .70 * big + .62 * env * jag ** 1.4 + .10 * _n1(XS / 55 + seed, .5, 3, seed + 9)
    return base - amp * (h - .20)


def prof_mesa(base, amp, seed):
    """Middle range: broken plateaus and cliffs - terraced steps, not teeth."""
    t = _n1(XS / 430 + seed, 2.2, 3, seed)
    terr = smoothstep(.34, .44, t) * .42 + smoothstep(.50, .60, t) * .33 + smoothstep(.64, .74, t) * .25
    cliff = .08 * _r1(XS / 70 + seed, 1.1, 3, seed + 4)
    return base - amp * (terr + cliff + .16 * (t - .5))


def prof_rolling(base, amp, seed, tilt=0.0, crag=0.0):
    """Near range: low rolling hills, with optional craggy outcrops."""
    h = _n1(XS / 260 + seed, 3.3, 4, seed) * .8 + .35 * _n1(XS / 70 + seed, 6.0, 3, seed + 5)
    if crag:
        h = h + crag * smoothstep(.55, .75, _n1(XS / 300 + seed * 3, 7.7, 2, seed + 8)) * _r1(XS / 110 + seed, 2.9, 2, seed + 2)
    return base - amp * (h - .45) + tilt * (XS[0] - 960) / 960.0


def layer(img, prof, col_top, col_bot, haze, haze_col, rim=0.0, seed=0, strata=1.0):
    yy = Y1
    ph = prof[None, :]
    m = smoothstep(-1.1, 1.1, yy - ph)                                       # 1 below the ridge
    kk = max(3, int(70 * S)); pad = np.pad(prof, (kk, kk), mode='edge')
    ph_s = (np.convolve(pad, np.ones(kk) / kk, mode='same')[kk:-kk])[None, :]    # smoothed crest: colour gradient must not follow steep flanks (vertical streaks)
    depth = np.clip((yy - ph_s) / 260.0, 0, 1)
    col = mix(col_top, col_bot, depth[..., None] ** .8)
    # atmospheric haze: lighter and warmer toward the crest, stronger on the distant ranges
    hz = (haze * (1 - depth ** .45))[..., None]
    col = mix(col, haze_col, np.clip(hz, 0, 1))
    # surface texture: broad strata + rock grain, varying per layer
    col = col * (1 - .10 * strata + strata * .20 * fbm(X1 / (36 + 12 * seed), Y1 / (7 + 2 * seed), 3, seed=seed + 40)[..., None])
    if rim > 0:
        k = 3 + 2 * seed
        up = np.clip(m - np.roll(m, k, axis=0), 0, 1)                         # lit crest = upper edge of the mask
        edge = blur(up, 2) * 1.6 + blur(up, 7) * .6
        pg = np.gradient(np.convolve(np.pad(prof, (6, 6), mode='edge'), np.ones(13) / 13, mode='same')[6:-6]) * S   # d(crest y)/dx, per authoring px
        facing = np.clip(np.sign(SUN[0] - XS[0]) * pg * 2.4, 0, 1)                                        # lit only where the slope faces the sun
        edge = edge * (.10 + 1.15 * facing)[None, :]
        patch = .40 + .85 * fbm(X1 / 210 + seed, np.full_like(X1, seed * 1.3), 2, seed=seed + 60)   # the rim light breaks up along the crest
        col = col + np.array([1.0, .5, .16], np.float32)[None, None, :] * (edge * rim * patch * (.20 + warm_x(X1)))[..., None]
    return mix(img, col, m[..., None])


def warm_x(x):
    return np.exp(-(np.abs(x - SUN[0]) / 750.0) ** 1.4) * .9


def treeline(img, prof, col, n, hmin, hmax, seed):
    """Distant conifers / scrub stippled along a ridge crest (they break the clean cutout edge)."""
    r = np.random.RandomState(seed)
    m = np.zeros((H, W), np.float32)
    for _ in range(n):
        x = r.uniform(0, 1920); h = r.uniform(hmin, hmax); w = h * r.uniform(.22, .38)
        yb = float(prof[min(W - 1, int(x * S))]) + 3
        x0, x1, y0, y1 = int(max(0, x - w - 2) * S), int(min(1920, x + w + 2) * S), int(max(0, yb - h - 2) * S), int(min(1080, yb + 4) * S)
        if x1 <= x0 or y1 <= y0:
            continue
        xs_, ys_ = X1[y0:y1, x0:x1], Y1[y0:y1, x0:x1]
        tt = np.clip((yb - ys_) / h, 0, 1.0)
        tier = (1 - tt) * (.55 + .45 * np.abs(np.sin(tt * 9.0 + x)))            # ragged tiers
        mm = (np.abs(xs_ - x) < w * tier) & (ys_ <= yb) & (ys_ >= yb - h)
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], mm.astype(np.float32))
    return mix(img, col, blur(m, max(1, int(S)))[..., None])


p_far = prof_massif(655, 330, 3); p_far2 = prof_massif(705, 210, 9)
p_mid = prof_mesa(790, 150, 7)
p_near = prof_rolling(850, 96, 11, crag=.45)
p_low = prof_rolling(925, 76, 17, tilt=-14, crag=.35)
img = layer(img, p_far, c3('#3c141e'), c3('#24101a'), .46, c3('#cc5c2a'), rim=.30, seed=1, strata=1.0)      # most hazed: lightest, weakest rim
img = treeline(img, p_far, c3('#5a2024'), 90, 5, 11, 101)
img = layer(img, p_far2, c3('#2e111b'), c3('#180b14'), .28, c3('#b44e28'), rim=.34, seed=2, strata=1.1)
mist = smoothstep(.45, .8, fbm(X1 / 380, Y1 / 34, 4, seed=51)) * np.exp(-((Y1 - 752) / 34.0) ** 2)
img = mix(img, c3('#e08a50'), (mist * .26 * (.5 + warm_x(X1)))[..., None])
img = layer(img, p_mid, c3('#22101a'), c3('#0f0710'), .16, c3('#8a3824'), rim=.28, seed=3, strata=1.3)
img = treeline(img, p_mid, c3('#1a0a12'), 70, 9, 20, 102)
# ------------------------------------------------------------------------------------------------ Serpent Keep (small, on the 2nd ridge) + the burning village (left)
def block(img, x0, x1, y0, y1, col, soft=1.0):
    m = ((X1 >= x0) & (X1 <= x1) & (Y1 >= y0) & (Y1 <= y1)).astype(np.float32)
    return mix(img, col, (blur(m, max(1, int(soft * S))))[..., None])


def tri(img, cx, y_base, hw, h, col):
    m = ((Y1 <= y_base) & (Y1 >= y_base - h) & (np.abs(X1 - cx) < hw * (1 - (y_base - Y1) / h))).astype(np.float32)
    return mix(img, col, blur(m, max(1, int(S)))[..., None])


keepc = c3('#190a12')
kx = 1190
base_y = float(p_mid[int(kx * S)]) + 10.0
img = block(img, kx - 120, kx + 120, base_y + 4, base_y + 70, keepc, 18)
img = block(img, kx - 70, kx + 70, base_y - 44, base_y + 8, keepc)
for tx in (-70, -35, 0, 35, 70):
    img = block(img, kx + tx - 9, kx + tx + 9, base_y - 74 + (tx == 0) * -26, base_y - 40, keepc)
    img = tri(img, kx + tx, base_y - 74 + (tx == 0) * -26, 13, 20, keepc)
for tx in range(-66, 70, 14):
    img = block(img, kx + tx, kx + tx + 7, base_y - 52, base_y - 44, keepc)
# lit windows
for wx, wy in [(-45, 28), (-10, 28), (22, 28), (50, 28), (0, 60)]:
    img = block(img, kx + wx, kx + wx + 3, base_y - wy, base_y - wy + 6, c3('#ffb04a'), .6)

# burning village on ridge 3 (left of centre, away from the wordmark)
vx0 = 120
vcol = c3('#120709')
VB = float(p_mid[int((vx0 + 150) * S)]) + 8.0
img = block(img, vx0 - 110, vx0 + 400, VB - 4, VB + 70, vcol, 20)
for k, (dx, w, h, ry) in enumerate([(0, 58, 36, 0), (74, 48, 30, 0), (136, 66, 42, 0), (214, 44, 28, 0), (268, 56, 34, 0), (-62, 36, 26, 0)]):
    bx = vx0 + dx
    by = VB + 3 * math.sin(k * 2.1)
    img = block(img, bx, bx + w, by - h, by + 6, vcol)
    img = tri(img, bx + w / 2, by - h, w * .62, 24 + (k % 3) * 6, vcol)
    # ragged burnt roofline: bites out of the roof
    for j in range(3):
        img = block(img, bx + w * (.2 + .3 * j), bx + w * (.2 + .3 * j) + 8, by - h - 12, by - h - 2, mix(vcol, c3('#2b1420'), .5), .5)
    if k in (0, 2, 4):
        fx_, fy_ = bx + w * .5 + (k - 2) * 4, by - h - 10
        flame = np.exp(-(np.hypot((X1 - fx_) / 14.0, (Y1 - fy_ + 12) / 30.0)) ** 1.8)
        flame2 = np.exp(-(np.hypot((X1 - fx_) / 6.0, (Y1 - fy_ + 6) / 16.0)) ** 1.8)
        glow2 = np.exp(-(np.hypot(X1 - fx_, Y1 - fy_) / 70.0)) * .35
        img = img + np.array([1.0, .45, .1], np.float32)[None, None, :] * (flame * 1.1 + glow2)[..., None] + np.array([1.0, .85, .35], np.float32)[None, None, :] * (flame2 * .9)[..., None]
        # rising smoke
        sm = smoothstep(.5, .8, fbm((X1 - fx_) / 26 + 7, (Y1 - fy_) / 40, 3, seed=61 + k)) * np.exp(-((X1 - fx_ - (fy_ - Y1) * .25) / np.maximum(22 + (fy_ - Y1) * .1, 8)) ** 2) * (Y1 < fy_) * np.exp(-(fy_ - Y1) / 170.0)
        img = mix(img, c3('#2a1620'), (sm * .55)[..., None])

img = layer(img, p_near, c3('#1a0c14'), c3('#0b060d'), .06, c3('#7a2c1e'), rim=.34, seed=5, strata=1.2)
img = treeline(img, p_near, c3('#100710'), 60, 12, 26, 103)
# ------------------------------------------------------------------------------------------------ trees: rim-lit, hazed, varied (r9)
def tree(img, x, y, h, lean, depth=0.0, kind='dead', seed=0):
    """depth 0 = near (crisp, dark, strong rim) .. 1 = far (hazed toward the ridge colour, soft). Twigs thin out; limbs taper."""
    r = np.random.RandomState(seed)
    segs = []

    def grow(px, py, ang, ln, wd, d):
        qx, qy = px + math.cos(ang) * ln, py - math.sin(ang) * ln
        segs.append((px, py, qx, qy, wd))
        if d <= 0 or ln < 4:
            return
        for k in range(r.randint(2, 4)):
            grow(qx, qy, ang + r.uniform(-.9, .9) + lean * .15, ln * r.uniform(.55, .80), wd * .64, d - 1)
    if kind == 'pine':
        trunk = h; segs.append((x, y, x + lean * 8, y - trunk, h * .02))
        for k in range(7):
            yy_ = y - trunk * (.24 + .105 * k); wd = h * (.30 - .036 * k) * r.uniform(.85, 1.1)
            for sg in (-1, 1):
                segs.append((x + lean * 8 * (k / 7), yy_, x + sg * wd, yy_ + wd * .5, h * .012))
    else:
        grow(x, y, math.pi / 2 + lean, h * .40, h * .062, 6 if depth < .6 else 5)
        # a few long low limbs
        for _ in range(2):
            grow(x, y - h * r.uniform(.12, .22), math.pi / 2 + r.choice([-1, 1]) * r.uniform(.8, 1.2), h * .26, h * .022, 3)
    m = np.zeros((H, W), np.float32)
    for (ax, ay, bx, by, wd) in segs:
        x0, x1 = int(max(0, min(ax, bx) - wd - 3) * S), int(min(1920, max(ax, bx) + wd + 3) * S)
        y0, y1 = int(max(0, min(ay, by) - wd - 3) * S), int(min(1080, max(ay, by) + wd + 3) * S)
        if x1 <= x0 or y1 <= y0:
            continue
        xs, ys = X1[y0:y1, x0:x1], Y1[y0:y1, x0:x1]
        dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy + 1e-6
        tt = np.clip(((xs - ax) * dx + (ys - ay) * dy) / l2, 0, 1)
        dd = np.hypot(xs - (ax + dx * tt), ys - (ay + dy * tt))
        w_ = np.maximum(wd * (1 - .50 * tt) * .6, .85)
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], 1 - smoothstep(w_, w_ + 1.3, dd))
    b = max(0, int(depth * 1.2 * S))
    mb = blur(m, b) if b else m
    # colour: near = almost black; far = pulled toward the haze colour of the ridge behind
    near_c, far_c = c3('#0a0409'), c3('#2a0f18')
    col = mix(near_c, far_c, depth * .75)
    # warm rim on the side facing the sun: mask minus its shifted copy
    sh = int(max(1, 2.5 * S)) * (1 if x < SUN[0] else -1)
    mt = (blur(m, 1) > .75).astype(np.float32)            # only limbs thick enough to hold a highlight (twigs stay pure silhouette)
    rim = np.clip(mt - np.roll(mt, sh, axis=1), 0, 1)
    out = mix(img, col, (np.clip(mb * 1.25, 0, 1) * (1 - .10 * depth))[..., None])
    out = out + np.array([1.0, .5, .16], np.float32)[None, None, :] * (blur(rim, 1) * (.50 - .3 * depth) * (.35 + warm_x(np.float32(x))))[..., None]
    return out



for (tx, th_, ln, dp, kd, sd) in [(60, 300, .12, .12, 'dead', 1), (330, 190, -.10, .25, 'dead', 2), (470, 150, .0, .38, 'pine', 3), (600, 118, .08, .5, 'dead', 5),
                                  (1130, 108, -.12, .55, 'dead', 6), (1290, 92, .0, .62, 'pine', 8), (1052, 66, .1, .72, 'pine', 10), (225, 150, .1, .3, 'dead', 7)]:
    img = tree(img, tx, float(p_near[int(tx * S)]) + 6, th_, ln, dp, kd, sd)
# ------------------------------------------------------------------------------------------------ the Throne of Coils (r9)
# A real throne: three-step crag dais, obsidian seat with armrests + a tall ogive back (thorned, runed), wrapped by a heavy
# banded serpent (2.6 turns round the dais, plinth and back) whose hooded head - spectacled hood of pale throat plates,
# glowing green eyes, fangs, a flicked tongue - rears up on the left. All painted in throne-local units (K px each).
XC, YB, K = 1622.0, 893.0, 0.92
UH = -150.0                                    # head / hood axis (local u)


def throne(img):
    rx0, rx1 = int((XC - 340) * S), min(W, int((XC + 340) * S))
    ry0, ry1 = int(440 * S), min(H, int(965 * S))
    xs, ys = X1[ry0:ry1, rx0:rx1], Y1[ry0:ry1, rx0:rx1]
    U, Vv = (xs - XC) / K, (YB - ys) / K
    aa = 1.0 / (S * K)
    R = img[ry0:ry1, rx0:rx1].copy()
    NZ = lambda a, b, o, sd: fbm(a, b, o, seed=sd)
    cov = lambda f: np.clip(0.5 - f / aa, 0, 1)
    paint = lambda c, col: np.copyto(R, mix(R, col, c[..., None]))
    warm = np.array([1.0, .52, .18], np.float32)[None, None, :]
    green = np.array([.25, 1.0, .5], np.float32)[None, None, :]
    sun_u, sun_v = (SUN[0] - XC) / K, (YB - SUN[1]) / K

    def sunf(u, v, k=420.0):                     # how strongly the setting sun (behind the throne) lights an edge here
        return np.exp(-np.hypot(u - sun_u, v - sun_v) / k) * .9 + .12

    def lerp_hw(v, v0, v1, a, b):
        return a + (b - a) * np.clip((v - v0) / (v1 - v0), 0, 1)

    def tube(pts, rad, base, rimk=0.9, bands=False, scales=True, glow=0.0, tail=None):
        """Paint a tapered shaded tube along pts (local u,v). Returns coverage."""
        pts = np.asarray(pts, np.float32); rad = np.asarray(rad, np.float32)
        n = len(pts)
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        cum = np.concatenate([[0], np.cumsum(seg)])
        best = np.full(U.shape, 9.0, np.float32); tt = np.zeros(U.shape, np.float32); ss = np.zeros(U.shape, np.float32); rr = np.ones(U.shape, np.float32)
        nu_ = np.zeros(U.shape, np.float32); nv_ = np.zeros(U.shape, np.float32)
        for i in range(n - 1):
            a, b = pts[i], pts[i + 1]; rm = float(max(rad[i], rad[i + 1])) + 2
            ux0 = min(a[0], b[0]) - rm; ux1 = max(a[0], b[0]) + rm; vy0 = min(a[1], b[1]) - rm; vy1 = max(a[1], b[1]) + rm
            px0 = int(max(0, (XC + ux0 * K) * S - rx0)); px1 = int(min(U.shape[1], (XC + ux1 * K) * S - rx0 + 1))
            py0 = int(max(0, (YB - vy1 * K) * S - ry0)); py1 = int(min(U.shape[0], (YB - vy0 * K) * S - ry0 + 1))
            if px1 <= px0 or py1 <= py0:
                continue
            u_, v_ = U[py0:py1, px0:px1], Vv[py0:py1, px0:px1]
            ab = b - a; l2 = float(ab @ ab) + 1e-9
            t = np.clip(((u_ - a[0]) * ab[0] + (v_ - a[1]) * ab[1]) / l2, 0, 1)
            du, dv = u_ - (a[0] + ab[0] * t), v_ - (a[1] + ab[1] * t)
            d = np.hypot(du, dv); r = rad[i] + (rad[i + 1] - rad[i]) * t
            nd = d / np.maximum(r, .3)
            upd = nd <= best[py0:py1, px0:px1]
            sgn = np.sign((u_ - a[0]) * ab[1] - (v_ - a[1]) * ab[0])
            best[py0:py1, px0:px1] = np.where(upd, nd, best[py0:py1, px0:px1])
            tt[py0:py1, px0:px1] = np.where(upd, cum[i] + t * np.sqrt(l2), tt[py0:py1, px0:px1])
            ss[py0:py1, px0:px1] = np.where(upd, sgn * np.minimum(nd, 1.0), ss[py0:py1, px0:px1])
            rr[py0:py1, px0:px1] = np.where(upd, r, rr[py0:py1, px0:px1])
            nu_[py0:py1, px0:px1] = np.where(upd, du / np.maximum(d, 1e-4), nu_[py0:py1, px0:px1])
            nv_[py0:py1, px0:px1] = np.where(upd, dv / np.maximum(d, 1e-4), nv_[py0:py1, px0:px1])
        c = np.clip((1.0 - best) * rr / aa * .5 + .5, 0, 1)
        s = np.clip(ss, -1, 1); nz = np.sqrt(np.clip(1 - s * s, 0, 1))
        L = np.array([-.40, .55, .60], np.float32); L = L / np.linalg.norm(L)
        ndl = np.clip(nu_ * np.abs(s) * L[0] + nv_ * np.abs(s) * L[1] + nz * L[2], 0, 1)
        lat = tt                                  # arc length
        lane = s * rr
        # scale lattice (offset rows) -> dark seams + a lit lower lip on every scale
        sc = 12.5
        rowf = lane / (sc * .85); row = np.floor(rowf)
        cu = (lat / sc + .5 * (row % 2)) % 1.0
        edge = np.maximum(np.abs(cu - .5) * 1.5, np.abs((rowf % 1.0) - .5) * 1.5)
        seam = smoothstep(.62, .92, edge) if scales else np.zeros_like(edge)
        lip = smoothstep(.5, .1, (rowf % 1.0)) * smoothstep(.2, .6, edge) * .5 if scales else np.zeros_like(edge)
        col = base[None, None, :] * (.22 + .95 * ndl)[..., None]
        # diamond markings (bronze with a green core) down the back, and wide pale bands
        dia = np.abs(((lat / 52.0) % 1.0) - .5) * 2.0
        dm = smoothstep(.62 - .35 * np.abs(s), .30 - .35 * np.abs(s), dia) * (np.abs(s) < .62)
        col = mix(col, np.array([.34, .20, .09], np.float32)[None, None, :] * (.35 + .8 * ndl)[..., None], (dm * .62)[..., None])
        col = col * (1 - .55 * seam)[..., None] + np.array([.55, .40, .22], np.float32)[None, None, :] * (lip * ndl)[..., None] * .35
        # sunset rim (backlit) + a little sky light on the upper-left
        sdu, sdv = sun_u - U, sun_v - Vv; sdn = np.hypot(sdu, sdv) + 1e-6
        facing = np.clip((nu_ * sdu + nv_ * sdv) / sdn, 0, 1) ** .8                    # only the edges that face the setting sun catch it
        rim = smoothstep(.62, 1.0, np.abs(s)) ** 1.4 * (.12 + facing)
        col = col + warm * (rim * sunf(U, Vv) * rimk * .62)[..., None]
        if glow:
            col = col + green * (np.exp(-np.hypot(U - UH, Vv - 372) / 70.0) * glow)[..., None]
        paint(c, col)
        return c

    def sdbox(cx, cy, hx, hy, r=0.0):
        qx, qy = np.abs(U - cx) - hx + r, np.abs(Vv - cy) - hy + r
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

    # ---- crag dais: three rough steps, sunk into the ridge ----
    jit = (NZ(U / 22 + 3, Vv / 22, 3, 71) - .5) * 9
    stone_dark, stone_lit = c3('#150810'), c3('#4a2326')
    for (v0, v1, hw0, hw1, tone) in [(-40, 46, 268, 238, 0), (46, 76, 214, 196, 1), (76, 100, 166, 154, 2)]:
        f = np.maximum(np.abs(U) - lerp_hw(Vv, v0, v1, hw0, hw1), np.maximum(v0 - Vv, Vv - v1)) + jit
        cv = cov(f)
        tex = NZ(U / 15, Vv / 8, 4, 80 + tone)
        face = mix(stone_dark, c3('#2c1118'), (tex * .9)[..., None])
        top = smoothstep(v1 - 7, v1 - 1, Vv)                                   # lit top face
        col = mix(face, stone_lit * (.55 + .7 * tex[..., None]), (top * .8)[..., None])
        col = col + warm * (sunf(U, Vv, 520.0) * np.exp(np.minimum(f, 0) / 5.0) * .5)[..., None]    # rim light along the broken edge
        # hairline cracks seeping green light near the centre
        crk = (ridged(U / 26 + 5 + tone, Vv / 26, 3, seed=90 + tone) > .90) & (cv > .5)
        col = col + green * (blur(crk.astype(np.float32), 1) * .55 * np.exp(-np.abs(U) / 160.0))[..., None]
        paint(cv, col)

    # ---- helix of the serpent: three loops (dais, plinth, back) joined by steep climbs on the flanks ----
    KF = np.array([  # turns, v, R, r
        [0.00, 46, 240, 7], [0.10, 52, 238, 24], [0.50, 58, 234, 31], [0.75, 62, 231, 32], [1.00, 70, 226, 32], [1.25, 84, 216, 32],
        [1.50, 106, 178, 29], [1.75, 114, 154, 26], [2.00, 118, 152, 26], [2.25, 124, 150, 26], [2.50, 152, 142, 25], [2.75, 190, 120, 23],
        [3.00, 228, 106, 22], [3.25, 234, 102, 21], [3.50, 240, 104, 21]], np.float32)
    tn = np.linspace(0, 3.5, 700)
    ki = np.clip(np.searchsorted(KF[:, 0], tn, side='right') - 1, 0, len(KF) - 2)
    ft = (tn - KF[ki, 0]) / (KF[ki + 1, 0] - KF[ki, 0]); ft = (1 - np.cos(np.pi * ft)) / 2
    Q = lambda c: KF[ki, c] + (KF[ki + 1, c] - KF[ki, c]) * ft
    th = 2 * np.pi * tn
    Rr, vc, rad = Q(2), Q(1), Q(3)
    ry_ = Rr * .165
    hx = Rr * np.cos(th)
    hv = vc - ry_ * np.sin(th)
    depth = np.sin(th)
    rad = rad * (1 + .05 * depth)
    hpts = np.stack([hx, hv], 1)
    uu = tn / 3.5
    runs, cur, cs = [], [0], depth[0] >= 0
    for i in range(1, len(uu)):
        s_ = depth[i] >= 0
        if s_ != cs:
            runs.append((cs, cur + [i])); cur = [i]; cs = s_
        else:
            cur.append(i)
    runs.append((cs, cur))
    body = c3('#0a1a16')
    for front, idx in runs:
        if not front and len(idx) > 1:
            tube(hpts[idx], rad[idx], body, rimk=.7)

    # ---- obsidian throne ----
    obs, obs2 = c3('#140a1a'), c3('#33203f')

    def hb(v):                                                  # half-width of the stepped back (tiers, then a spire)
        v = np.asarray(v, np.float32)
        w = np.where(v < 300, 92.0 + 3.0 * np.sin(v / 38.0), 0.0)
        w = np.where((v >= 300) & (v < 336), 76.0, w)
        w = np.where((v >= 336) & (v < 364), 56.0, w)
        w = np.where((v >= 364) & (v < 386), 34.0, w)
        w = np.where((v >= 386) & (v < 424), 13.0 * np.clip((424 - v) / 38.0, 0, 1), w)
        return np.where(v >= 424, -4.0, w)

    def solid(f, base, tone=0, top=None):
        cv = cov(f)
        facet = .5 + .5 * np.sin(U * .30 + NZ(U / 40, Vv / 60, 2, 130 + tone) * 5.0)
        col = mix(base, obs2, (facet * .55 * (1 - np.exp(np.minimum(f, 0) / 14.0)))[..., None])
        gu, gv = np.gradient(f, axis=1), -np.gradient(f, axis=0)
        gn = np.hypot(gu, gv) + 1e-6
        sdu, sdv = sun_u - U, sun_v - Vv; sdn = np.hypot(sdu, sdv) + 1e-6
        facing = np.clip((gu * sdu + gv * sdv) / (gn * sdn), 0, 1) ** .7
        e = np.exp(np.minimum(f, 0) / 3.0) * (f < 0.8)
        col = col + warm * (e * sunf(U, Vv, 330.0) * (.18 + 1.0 * facing) * .85)[..., None]   # backlit sunset rim on the sun-facing edges
        if top is not None:                                                                       # lit top face (sky light)
            tf = smoothstep(top - 8, top - 1, Vv) * cv
            col = col + np.array([.22, .13, .26], np.float32)[None, None, :] * tf[..., None]
        paint(cv, col)
        return cv

    back = np.maximum(np.abs(U) - hb(Vv), 150 - Vv)
    back = np.minimum(back, np.maximum(np.abs(U) - 6.0 * np.clip((398 - Vv) / 24.0, 0, 1), np.maximum(Vv - 398, 366 - Vv)))   # apex spire
    # thorns up both flanks of the back (alternating, swept upward)
    for k in range(8):
        vk = 172 + k * 27.0; sg = -1 if k % 2 else 1
        x0_ = sg * hb(np.float32(vk)); ln = 20 + 8 * (k % 3)
        du = sg * (U - x0_); dv = Vv - vk
        t_ = np.maximum(-dv + 7 * np.clip(1 - du / ln, 0, 1) * 1.0 - 7, np.maximum(dv - 7 - du * .45, -du))
        tri = np.maximum(np.maximum(du - ln, -du), np.abs(dv - du * .42) - 7.5 * np.clip(1 - du / ln, 0, 1))
        back = np.minimum(back, tri)
    for sg in (-1, 1):                                       # curved horns sweeping out from the shoulders of the crown
        hp_ = np.array([[sg * 70, 312], [sg * 92, 330], [sg * 112, 356], [sg * 124, 392]], np.float32)
        hcv = np.full(U.shape, 9.0, np.float32)
        for i in range(3):
            a_, b_ = hp_[i], hp_[i + 1]; ab = b_ - a_; l2 = float(ab @ ab)
            tt_ = np.clip(((U - a_[0]) * ab[0] + (Vv - a_[1]) * ab[1]) / l2, 0, 1)
            dd_ = np.hypot(U - (a_[0] + ab[0] * tt_), Vv - (a_[1] + ab[1] * tt_))
            rr_h = 11.0 - 3.0 * (i + tt_) * 1.0
            hcv = np.minimum(hcv, dd_ - np.maximum(rr_h, .6))
        back = np.minimum(back, hcv)
    cb = solid(back, obs, 5, top=None)
    # recessed panel with glowing rune seams
    pan = np.maximum(np.abs(U) - (np.minimum(hb(Vv), 92) - 26).clip(0), np.maximum(190 - Vv, Vv - 380))
    pn = cov(pan) * cb
    paint(pn * .55, c3('#06030a'))
    rr_ = np.random.RandomState(7)
    runes = np.zeros(U.shape, np.float32)
    for row in range(6):
        vr = 200 + row * 27
        for g in range(3):
            gu = (g - 1) * 34 + rr_.uniform(-4, 4)
            a_ = rr_.uniform(0, np.pi)                       # a little glyph: an arc stroke + a crossing stroke + a dot
            for q, (ln, off, ang) in enumerate([(14, 0, a_), (9, 3, a_ + 1.2 + rr_.uniform(-.3, .3)), (2, 7, a_ + .4)]):
                du, dv = U - gu, Vv - vr - off * .5
                along = du * np.cos(ang) + dv * np.sin(ang); perp = -du * np.sin(ang) + dv * np.cos(ang)
                runes = np.maximum(runes, (np.abs(along) < ln * .5) * np.exp(-(perp / 0.9) ** 2) * (.55 + .45 * (q == 0)))
    runes = runes * pn * (np.minimum(hb(Vv), 92) - 34 > np.abs(U)) * .75
    crack = ((ridged(U / 40 + 2, Vv / 55, 3, seed=140) > .93) & (pn > .5)).astype(np.float32)
    rg = blur(runes + crack, 1)
    R += green * (rg * .70)[..., None] + green * (blur(rg, 5) * .22)[..., None]

    plinth = np.maximum(sdbox(0, 112, 118, 12, 3), 0 - 1e9)
    solid(plinth, obs, 1, top=124)
    seat = sdbox(0, 143, 96, 19, 5); solid(seat, obs, 2, top=162)
    cush = sdbox(0, 166, 80, 8, 7)                                              # crimson velvet cushion, gold piping
    cc = cov(cush); cg = np.clip((Vv - 158) / 16.0, 0, 1)
    paint(cc, mix(c3('#3a0d16'), c3('#8a2a2a'), (cg * .8 * (.6 + .4 * NZ(U / 25, Vv / 25, 2, 160)))[..., None]))
    paint(cov(np.abs(cush + 1.4) - .9) * cc * .8, c3('#b8903a'))
    for sg in (-1, 1):
        arm = sdbox(sg * 112, 168, 20, 40, 7); solid(arm, obs, 3, top=208)
        ball = np.hypot(U - sg * 112, Vv - 222) - 17                                 # round finial + a short spike on top
        solid(ball, obs, 4, top=239)
        tri = np.maximum(np.abs(U - sg * 112) - 8 * np.clip((262 - Vv) / 26.0, 0, 1), np.maximum(Vv - 262, 232 - Vv))
        solid(tri, obs, 4)
    # ---- front half-turns of the serpent over the throne ----
    for front, idx in runs:
        if front and len(idx) > 1:
            tube(hpts[idx], rad[idx], body, rimk=1.0)

    # ---- neck, hood, head (designed at 1x, drawn through a 1.18x transform, lowered so the crown stays clear of the title slab) ----
    HS, HDV = 1.18, 18.0
    Uh = UH + (U - UH) / HS
    Vh = 290.0 + (Vv - 290.0 + HDV) / HS
    mp = lambda p: [UH + (p[0] - UH) * HS, 290.0 + (p[1] - 290.0) * HS - HDV]
    aa_h = aa * HS
    covh = lambda f: np.clip(0.5 - f / (aa_h), 0, 1)
    neck = np.array([[-104, 240], [-118, 248], [-134, 256], [-148, 266], [-152, 280]], np.float32)
    tube(neck, [21, 21, 21, 21, 22], body, rimk=.9)
    # hood: flared spectacle of pale throat plates
    vh = np.linspace(280, 400, 240)
    hw_ = np.where(vh < 374, 20 + 50 * np.sin(np.clip((vh - 282) / 92.0, 0, 1) * np.pi / 2) ** 1.25, 70)
    HW = np.interp(Vh.ravel(), vh, hw_).reshape(Vh.shape).astype(np.float32)
    top = 376 + 15 * np.sqrt(np.clip(1 - ((Uh - UH) / 70.0) ** 2, 0, 1))
    fh = np.maximum(np.abs(Uh - UH) - HW, np.maximum(282 - Vh, Vh - top))
    ch = covh(fh)
    s_h = np.clip((Uh - UH) / np.maximum(HW, 1), -1, 1); nzh = np.sqrt(np.clip(1 - s_h ** 2, 0, 1))
    plate_f = ((Vh - 282) / 9.4) % 1.0
    plate = smoothstep(0, .16, plate_f) * (1 - smoothstep(.72, 1.0, plate_f))
    ivory = c3('#b08a52'); teal = c3('#071c16')
    marg = smoothstep(.60, .88, np.abs(s_h))
    hcol = mix(ivory[None, None, :] * (.22 + .58 * nzh[..., None]) * (.18 + .82 * plate[..., None]), teal[None, None, :] * (.5 + .7 * nzh[..., None]), marg[..., None])
    hcol = hcol + green * (np.exp(-np.hypot(Uh - UH, Vh - 408) / 50.0) * .09)[..., None]
    hcol = hcol + warm * (smoothstep(.78, 1.0, np.abs(s_h)) * sunf(U, Vv) * .8)[..., None]
    paint(ch, hcol)
    # head (frontal wedge) over the hood
    vs_ = np.array([380, 386, 396, 407, 418, 426, 432, 438], np.float32); hs_ = np.array([9, 14, 22, 29, 30, 25, 15, 3], np.float32)
    HH = np.interp(Vh.ravel(), vs_, hs_).reshape(Vh.shape).astype(np.float32)
    fhd = np.maximum(np.abs(Uh - UH) - HH, np.maximum(380 - Vh, Vh - 438))
    cd = covh(fhd)
    s_d = np.clip((Uh - UH) / np.maximum(HH, 1), -1, 1); nzd = np.sqrt(np.clip(1 - s_d ** 2, 0, 1))
    dcol = c3('#06161a')[None, None, :] * (.20 + .62 * nzd[..., None]) * (1 - .30 * smoothstep(428, 438, Vh))[..., None]
    scl = smoothstep(.5, .9, np.abs(((Uh - UH) / 5.2 + .5 * (np.floor(Vh / 5.0) % 2)) % 1.0 - .5) * 2) * .35
    dcol = dcol * (1 - scl)[..., None]
    dcol = mix(dcol, c3('#04100c')[None, None, :], (smoothstep(.55, .95, np.abs(s_d)) * .7)[..., None])
    brow = np.exp(-((Vh - 419) / 2.2) ** 2) * (np.abs(Uh - UH) < 27)
    dcol = dcol * (1 - .65 * brow)[..., None]
    mouth = np.exp(-((Vh - 392 + .009 * (Uh - UH) ** 2) / 1.3) ** 2) * (np.abs(Uh - UH) < 21)
    dcol = dcol * (1 - .85 * mouth)[..., None]
    dcol = dcol + warm * (smoothstep(.78, 1.0, np.abs(s_d)) * sunf(U, Vv) * .9)[..., None]
    paint(cd, dcol)
    # fangs + forked tongue (over the hood), glowing slit eyes
    for sg in (-1, 1):
        fp = [mp([UH + sg * 11, 397]), mp([UH + sg * 13.5, 382]), mp([UH + sg * 11, 367]), mp([UH + sg * 8.5, 355])]
        tube(fp, [4.8 * HS, 4.0 * HS, 2.5 * HS, .7 * HS], c3('#f1e3bd'), rimk=.3, scales=False)
    tube([mp([UH, 386]), mp([UH + 1, 372]), mp([UH, 362])], [1.8 * HS, 1.5 * HS, 1.3 * HS], c3('#c8402a'), rimk=0, scales=False)
    for sg in (-1, 1):
        tube([mp([UH + sg * 1, 362]), mp([UH + sg * 6, 350]), mp([UH + sg * 11, 342])], [1.3 * HS, 1.0 * HS, .35 * HS], c3('#c8402a'), rimk=0, scales=False)
    for sg in (-1, 1):
        ex, ev = UH + sg * 14.5, 414
        slit = np.exp(-(((Uh - ex) / 5.8) ** 2 + ((Vh - ev - sg * (Uh - ex) * .35) / 2.3) ** 2))
        R += green * (slit * 1.7)[..., None] + np.array([.8, 1, .85], np.float32)[None, None, :] * (np.exp(-(((Uh - ex) / 2.2) ** 2 + ((Vh - ev) / 1.1) ** 2)) * 1.2)[..., None]
        R += green * (np.exp(-np.hypot(Uh - ex, Vh - ev) / 17.0) * .26)[..., None]
    for sg in (-1, 1):
        nx, nv = UH + sg * 4.5, 388.5
        paint(np.clip(1 - np.hypot(Uh - nx, Vh - nv) / 1.6, 0, 1) * .8, c3('#020403'))
    # soft green aura around the head + warm ground mist at the dais foot
    R += green * (np.exp(-np.hypot((U - UH) * .9, Vv - 372) / 80.0) * .05)[..., None]
    fog = np.exp(-np.clip(Vv + 20, 0, 400) / 38.0) * smoothstep(-80, 20, Vv) * (.5 + .5 * NZ(U / 70 + 2, Vv / 20, 3, 150))
    R[:] = mix(R, c3('#a8442a'), (fog * .30)[..., None])
    img[ry0:ry1, rx0:rx1] = R
    return img


img = throne(img)

img = tree(img, 150, float(p_low[int(150 * S)]) + 10, 330, .10, 0.0, 'dead', 21)
img = tree(img, 1215, float(p_low[int(1215 * S)]) + 6, 150, -.14, .1, 'dead', 22)
img = layer(img, p_low, c3('#170a12'), c3('#09040a'), .05, c3('#6a2a1e'), rim=.20, seed=4, strata=1.2)

# ------------------------------------------------------------------------------------------------ foreground: crags + a copper axe planted in the earth
yy = Y1
fg = 950 + 35 * (fbm(np.arange(W, dtype=np.float32)[None, :] / S / 90, np.full((1, W), 4.5, np.float32), 4, seed=77)[0] - .5) * 2
fgm = smoothstep(-1.5, 1.5, yy - fg[None, :])
fgc = mix(c3('#120810'), c3('#050205'), np.clip((yy - 950) / 130, 0, 1)[..., None])
fgc = fgc * (.85 + .3 * fbm(X1 / 18, Y1 / 7, 3, seed=78)[..., None])
rimfg = np.exp(-np.clip(yy - fg[None, :], 0, 30) / 3.0) * (yy >= fg[None, :])
fgc = fgc + np.array([1.0, .5, .16], np.float32)[None, None, :] * (rimfg * .3 * (.3 + warm_x(X1)))[..., None]
img = mix(img, fgc, fgm[..., None])
img = layer(img, np.full(W, 1100, np.float32), c3('#050205'), c3('#050205'), 0, c3('#000000'))      # no-op guard (keeps the bottom black)

# ------------------------------------------------------------------------------------------------ embers + grade
sp = np.zeros((H, W), np.float32)
for _ in range(220):
    ex, ey = rs.uniform(0, 1920), rs.uniform(300, 1060) if rs.rand() < .8 else rs.uniform(0, 300)
    r_ = rs.uniform(.8, 2.6); a_ = rs.uniform(.35, 1.0) * (1 - abs(ey - 760) / 760 * .6)
    x0, x1, y0, y1 = int(max(0, ex - 8) * S), int(min(1920, ex + 8) * S), int(max(0, ey - 8) * S), int(min(1080, ey + 8) * S)
    if x1 <= x0 or y1 <= y0:
        continue
    sp[y0:y1, x0:x1] += a_ * np.exp(-(np.hypot(X1[y0:y1, x0:x1] - ex, Y1[y0:y1, x0:x1] - ey) / r_) ** 2)
img = img + np.array([1.0, .58, .2], np.float32)[None, None, :] * (np.clip(sp, 0, 1.2) * .9)[..., None]
# painterly breakup + grain + vignette; keep the centre column calmer (it sits under the banner / wordmark / menu)
paint = fbm(X1 / 6, Y1 / 6, 3, seed=88) - .5
img = img * (1 + .05 * paint[..., None])
grain = (np.random.RandomState(9).rand(H, W).astype(np.float32) - .5) * .035
img = img + grain[..., None]
vig = 1 - .42 * np.clip(np.hypot((X1 - 960) / 1180.0, (Y1 - 520) / 760.0), 0, 1.2) ** 2.2
img = img * vig[..., None]
centre = np.exp(-((X1 - 960) / 330.0) ** 2) * np.exp(-((Y1 - 330) / 330.0) ** 2) * .22      # darken a soft pocket behind the wordmark
img = img * (1 - centre)[..., None]
print("nan", int(np.isnan(img).sum()))
img = np.nan_to_num(img)
img = np.clip(img, 0, 1.6)
img = 1 - np.exp(-img * 1.25)                                                                  # soft filmic shoulder
img = np.clip(img, 0, 1)
save_png(OUT, (img * 255 + .5).astype(np.uint8))
print('wrote', OUT, W, H)
