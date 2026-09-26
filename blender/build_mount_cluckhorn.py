"""Cluckhorn (bizarrian mount, GA 'chicken leg' analogue) -> public/assets/models/mount_cluckhorn.glb

    "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b --factory-startup -P blender/build_mount_cluckhorn.py
    env: MOUNT_H (voxel, default 0.016) MOUNT_TRIS (body budget, default 15000) MOUNT_FAST=1 (coarse preview)

Design: plump feathered barrel on long digitigrade chicken legs, S-curved neck with a spiked yellow collar, big
hooked beak, red comb, backswept bone horns, a long tail ending in a bone club studded with iron spikes, and a
red-leather saddle with brass fittings. Value plan (read at game distance): cream belly/breast (light) against a
warm brown back (mid) with dark barred feather tips, saturated yellow-orange legs & beak, ivory horns/club,
near-black iron spikes. Rig = beast_biped (ART_PIPELINE 5.1): joint positions identical to the procedural fallback
in src/mounts/types/cluckhorn.js so the JS pose driver fits both.
"""
import os
import sys
import time
import math

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import numpy as np
import build_mount_kit as K
from lib.sdf import Sculpt, Sphere, Ellipsoid, RoundCone, Chain, Torus, RoundBox, Displace, Union, Inter, Shell, basis, V, norm

J, jv = K.J, K.jv
FAST = os.environ.get("MOUNT_FAST") == "1"
H = float(os.environ.get("MOUNT_H", "0.024" if FAST else "0.016"))
TRIS = int(os.environ.get("MOUNT_TRIS", "14000"))   # + ~11k of rigid parts ≈ 25k (mount budget)
OUT = os.path.join(K.ROOT, "public", "assets", "models", "mount_cluckhorn.glb")

# ---------------------------------------------------------------- joints (JS frame, absolute) — match cluckhorn.js
P = {
    'root': (0, 0, 0), 'hips': (0, 1.05, -0.05), 'spine_1': (0, 1.10, 0.15), 'spine_2': (0, 1.13, 0.35), 'chest': (0, 1.13, 0.57),
    'neck_1': (0, 1.31, 0.77), 'neck_2': (0, 1.57, 0.85), 'neck_3': (0, 1.81, 0.87), 'head': (0, 1.97, 0.93), 'jaw': (0, 1.93, 1.03),
    'tail_1': (0, 1.17, -0.67), 'tail_2': (0, 1.20, -0.93), 'tail_3': (0, 1.20, -1.19), 'tail_4': (0, 1.18, -1.43), 'tail_5': (0, 1.15, -1.65), 'tail_6': (0, 1.13, -1.85),
}
for s, L in ((1, 'L'), (-1, 'R')):
    P[f'thigh_{L}'] = (0.30 * s, 1.03, 0.00)
    P[f'shin_{L}'] = (0.30 * s, 0.66, 0.17)
    P[f'metatarsal_{L}'] = (0.30 * s, 0.40, -0.11)
    P[f'foot_{L}'] = (0.30 * s, 0.07, -0.13)
    P[f'toe_{L}'] = (0.30 * s, 0.05, -0.09)


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


BONES = [('root', P['root'], (0, 0.3, 0), None, False),
         ('hips', P['hips'], P['spine_1'], 'root', True),
         ('spine_1', P['spine_1'], P['spine_2'], 'hips', True),
         ('spine_2', P['spine_2'], P['chest'], 'spine_1', True),
         ('chest', P['chest'], P['neck_1'], 'spine_2', True),
         ('neck_1', P['neck_1'], P['neck_2'], 'chest', True),
         ('neck_2', P['neck_2'], P['neck_3'], 'neck_1', True),
         ('neck_3', P['neck_3'], P['head'], 'neck_2', True),
         ('head', P['head'], (0, 2.02, 1.22), 'neck_3', True),
         ('jaw', P['jaw'], (0, 1.9, 1.22), 'head', True),
         ('socket_saddle', (0, 1.60, 0.33), (0, 1.60, 0.53), 'spine_2', False),
         ('socket_mouth', (0, 1.92, 1.3), (0, 1.92, 1.45), 'head', False)]
prev = 'hips'
for i in range(1, 7):
    nxt = P[f'tail_{i + 1}'] if i < 6 else (0, 1.12, -2.12)
    BONES.append((f'tail_{i}', P[f'tail_{i}'], nxt, prev, True)); prev = f'tail_{i}'
for L in ('L', 'R'):
    BONES += [(f'thigh_{L}', P[f'thigh_{L}'], P[f'shin_{L}'], 'hips', True),
              (f'shin_{L}', P[f'shin_{L}'], P[f'metatarsal_{L}'], f'thigh_{L}', True),
              (f'metatarsal_{L}', P[f'metatarsal_{L}'], P[f'foot_{L}'], f'shin_{L}', True),
              (f'foot_{L}', P[f'foot_{L}'], P[f'toe_{L}'], f'metatarsal_{L}', True),
              (f'toe_{L}', P[f'toe_{L}'], add(P[f'toe_{L}'], (0, -0.02, 0.24)), f'foot_{L}', True)]

BODY_BONES = [b[0] for b in BONES if b[4]]


def zaxis(ax):
    """Frame whose local Z = ax (Torus axis)."""
    e2 = norm(ax); e0 = V(1, 0, 0) - e2 * float(np.dot(V(1, 0, 0), e2))
    if np.linalg.norm(e0) < 1e-6:
        e0 = V(0, 1, 0) - e2 * float(np.dot(V(0, 1, 0), e2))
    e0 = norm(e0); e1 = np.cross(e2, e0)
    return np.stack([e0, e1, e2], axis=1)


def E(c, r, M=None):
    return Ellipsoid(jv(c), r, M)


def RC(a, b, ra, rb=None):
    return RoundCone(jv(a), jv(b), ra, rb)


def sym(fn):
    return [fn(1), fn(-1)]


# ---------------------------------------------------------------- body sculpt (smooth-skinned)
def body_sculpt():
    S = Sculpt(materials=("hide",), default_mat="hide")
    # barrel: back, breast, belly, rump (Blender radii order: x, y(depth=-Z_js), z(up))
    S.add(E((0, 1.16, 0.06), (0.47, 0.64, 0.45)), 0.0)
    S.add(E((0, 1.08, 0.46), (0.37, 0.34, 0.41)), 0.14)
    S.add(E((0, 0.94, 0.16), (0.39, 0.44, 0.3)), 0.12)
    S.add(E((0, 1.24, -0.42), (0.36, 0.34, 0.33)), 0.14)
    # folded wing stubs on the flanks
    for s in (1, -1):
        S.add(E((0.44 * s, 1.26, -0.02), (0.42, 0.12, 0.22), basis(V(0, -1, -0.3), V(s * 1.0, 0, 0))), 0.05)
        S.add(E((0.47 * s, 1.14, -0.3), (0.2, 0.08, 0.14), basis(V(0, -1, -0.6), V(s * 1.0, 0, 0))), 0.03)  # primaries
    # neck (thick S-curve, ruffed) + big head
    S.add(Chain([jv(P['chest']), jv((0, 1.36, 0.72)), jv((0, 1.6, 0.83)), jv((0, 1.82, 0.87)), jv((0, 1.96, 0.93))], [0.28, 0.23, 0.19, 0.17, 0.16], k=0.05), 0.1)
    S.add(E((0, 1.42, 0.74), (0.29, 0.22, 0.2)), 0.08)                      # neck ruff above the collar
    S.add(E((0, 2.01, 0.96), (0.18, 0.22, 0.18)), 0.06)                     # skull
    for s in (1, -1):
        S.add(E((0.12 * s, 1.93, 0.92), (0.07, 0.1, 0.09)), 0.04)          # cheek puffs
    S.add(E((0, 1.94, 1.03), (0.12, 0.13, 0.09)), 0.05)                     # cheeks / jaw root
    for s in (1, -1):
        S.add(E((0.1 * s, 2.07, 1.0), (0.05, 0.08, 0.035)), 0.03)          # brow ridges
    # tail
    tp = [P['tail_1'], P['tail_2'], P['tail_3'], P['tail_4'], P['tail_5'], P['tail_6'], (0, 1.12, -2.02)]
    S.add(Chain([jv((0, 1.2, -0.5))] + [jv(p) for p in tp], [0.24, 0.2, 0.17, 0.14, 0.12, 0.1, 0.085, 0.075], k=0.03), 0.1)
    # legs: feathered drumstick thigh blended into the body, then bare scaly shank (digitigrade)
    for s, L in ((1, 'L'), (-1, 'R')):
        S.add(E((0.3 * s, 0.93, 0.07), (0.19, 0.24, 0.27)), 0.1)
        S.add(Chain([jv((0.3 * s, 0.8, 0.12)), jv(P[f'shin_{L}'])], [0.14, 0.095], k=0.02), 0.05)
        S.add(Chain([jv(P[f'shin_{L}']), jv(P[f'metatarsal_{L}']), jv(P[f'foot_{L}'])], [0.085, 0.06, 0.05], k=0.02), 0.03)
        S.add(Sphere(jv(P[f'metatarsal_{L}']), 0.07), 0.03)                  # hock
        f = P[f'foot_{L}']
        for a in (-0.55, 0.0, 0.55):                                          # three forward toes + one back
            tip = (f[0] + math.sin(a) * 0.26 * (1 if s > 0 else 1), 0.03, f[2] + math.cos(a) * 0.26)
            S.add(RC((f[0], 0.05, f[2]), tip, 0.042, 0.025), 0.02)
        S.add(RC((f[0], 0.05, f[2]), (f[0], 0.03, f[2] - 0.13), 0.035, 0.022), 0.02)
    # feather tufts on the rump/flanks: overlapping blades (silhouette breakup)
    rng = np.random.default_rng(5)
    for i in range(22):
        s = 1 if i % 2 else -1
        k = (i // 2) / 10.0
        base = (s * (0.38 - 0.1 * k), 1.26 + 0.1 * math.sin(k * 3), 0.25 - 0.8 * k)
        tip = add(base, (s * 0.12, 0.08 - 0.12 * k, -0.34 - 0.1 * k))
        S.add(RC(base, tip, 0.06, 0.015), 0.035)
    for i in range(3):                                                       # rump plume: 3 broad sickle feathers
        a = (i - 1) * 0.42
        c = (math.sin(a) * 0.12, 1.5, -0.66)
        S.add(E(c, (0.07, 0.26, 0.05), basis(V(math.sin(a) * 0.5, 0.75, 0.55), V(1, 0, 0))), 0.05)
    return S


def body_color(Pj, Nj):
    chest_ = np.array([0.50, 0.30, 0.15]); flank = np.array([0.66, 0.45, 0.24]); dark = np.array([0.22, 0.13, 0.07])
    cream = np.array([0.93, 0.83, 0.64]); leg = np.array([0.95, 0.62, 0.16]); face = np.array([0.72, 0.52, 0.30])
    x, y, z = Pj[:, 0], Pj[:, 1], Pj[:, 2]
    up = Nj[:, 1]
    # back (dark chestnut) -> flank (tawny) by normal
    t = np.clip(up * 1.4, 0, 1)[:, None]
    col = flank * (1 - t) + chest_ * t
    # belly / breast / throat cream
    belly = np.clip((0.15 - up) * 1.8, 0, 1) * np.clip((1.3 - y) * 2.2, 0, 1) * (np.abs(x) < 0.44)
    breast = np.clip((z - 0.3) * 3.0, 0, 1) * np.clip((1.75 - y) * 3, 0, 1) * np.clip(Nj[:, 2] * 1.6 + 0.2, 0, 1)
    cr = np.clip(np.maximum(belly, breast), 0, 1)[:, None]
    col = col * (1 - cr) + cream * cr
    # scalloped feather rows on the back/flanks (dark crescent edges)
    sc = np.sin(z * 20.0 + np.abs(x) * 9.0 + np.sin(y * 13.0) * 1.2)
    rows = np.clip((sc - 0.55) * 4, 0, 1) * (y > 1.0) * (1 - cr[:, 0]) * (z < 0.55)
    col = col * (1 - 0.45 * rows[:, None])
    # wings, primaries, tufts and plume tips: near-black barred brown (value accent)
    wing = np.clip((np.abs(x) - 0.4) * 8, 0, 1) * (y > 1.02) * (y < 1.4) * (z < 0.35)
    plume = np.clip((y - 1.45) * 6, 0, 1) * (z < -0.5) * (z > -1.0)
    wt = np.clip(wing + plume, 0, 1)[:, None]
    wbar = (np.sin(z * 26.0) > 0.2)[:, None]
    col = col * (1 - wt) + np.where(wbar, dark, dark * 1.8) * wt
    # tail: banded dark / tawny rings
    tail = np.clip((-z - 0.85) * 1.5, 0, 1)
    band = (np.sin(z * 8.0) > 0.2) * tail
    col = col * (1 - 0.5 * band[:, None])
    # head: warm lighter face with a darker crown
    head = np.clip((y - 1.84) * 6, 0, 1)
    crown = np.clip((y - 2.08) * 10, 0, 1) * np.clip(up, 0, 1)
    col = col * (1 - head[:, None]) + face * head[:, None]
    col = col * (1 - 0.4 * crown[:, None])
    # scaly yellow legs below the drumstick
    lg = np.clip((0.74 - y) * 6, 0, 1) * (np.abs(x) > 0.12)
    scale = 0.9 + 0.1 * np.sign(np.sin(y * 70.0))
    col = col * (1 - lg[:, None]) + (leg * scale[:, None]) * lg[:, None]
    return col


def solid(hexc, var=0.0):
    c = np.array([int(hexc[i:i + 2], 16) / 255.0 for i in (1, 3, 5)])
    return lambda Pj, Nj: np.tile(c, (len(Pj), 1)) * (1.0 + var * np.clip(Nj[:, 1:2], -1, 1))


# ---------------------------------------------------------------- rigid parts
def S1(mat="x"):
    return Sculpt(materials=(mat,), default_mat=mat)


def parts(arm, M_org, M_met):
    out = []
    # beak: upper (head) with a hooked tip, lower (jaw)
    s = S1(); s.add(RoundCone(jv((0, 2.0, 1.08)), jv((0, 1.96, 1.4)), 0.1, 0.035, squash=(1.0, 0.8)), 0.0)
    s.add(RoundCone(jv((0, 1.96, 1.38)), jv((0, 1.86, 1.45)), 0.036, 0.012), 0.02)
    out.append(K.part(s, "beak_up", H * 0.55, 900, arm, "head", solid('#e8a838', 0.15), M_org))
    s = S1(); s.add(RoundCone(jv((0, 1.9, 1.07)), jv((0, 1.88, 1.28)), 0.06, 0.02, squash=(1.0, 0.7)), 0.0)
    out.append(K.part(s, "beak_lo", H * 0.55, 500, arm, "jaw", solid('#c88a2a', 0.1), M_org))
    # comb (red) + wattle
    s = S1()
    for i in range(4):
        s.add(Ellipsoid(jv((0, 2.16 - i * 0.015, 1.0 - i * 0.07)), (0.022, 0.035, 0.05 - i * 0.005)), 0.02)
    s.add(Ellipsoid(jv((0, 1.83, 1.08)), (0.03, 0.03, 0.05)), 0.02)
    out.append(K.part(s, "comb", H * 0.5, 700, arm, "head", solid('#b8322a', 0.2), M_org))
    # eyes: dark glossy + catchlight
    s = S1()
    for sgn in (1, -1):
        s.add(Sphere(jv((0.12 * sgn, 2.03, 1.03)), 0.032), 0.0)
    out.append(K.part(s, "eyes", H * 0.35, 300, arm, "head", solid('#120a06'), M_met))
    s = S1()
    for sgn in (1, -1):
        s.add(Sphere(jv((0.145 * sgn, 2.045, 1.045)), 0.011), 0.0)
    out.append(K.part(s, "glint", H * 0.25, 120, arm, "head", solid('#fff4dc'), M_org))
    # backswept bone horns (two segments) + small brow spurs
    s = S1()
    for sgn in (1, -1):
        a, b, c = (0.09 * sgn, 2.09, 0.93), (0.16 * sgn, 2.2, 0.76), (0.2 * sgn, 2.22, 0.6)
        s.add(RoundCone(jv(a), jv(b), 0.045, 0.028), 0.0); s.add(RoundCone(jv(b), jv(c), 0.028, 0.006), 0.015)
    out.append(K.part(s, "horns", H * 0.45, 800, arm, "head", solid('#efe2c2', 0.1), M_org))
    # spiked yellow collar at the neck base (neck_1)
    s = S1(); c = jv((0, 1.36, 0.76))
    ax = norm(jv((0, 1.62, 0.85)) - c)
    s.add(Torus(c, 0.215, 0.045, zaxis(ax)), 0.0)
    out.append(K.part(s, "collar", H * 0.5, 900, arm, "neck_1", solid('#e0b02e', 0.15), M_met))
    s = S1(); Mx = zaxis(ax)
    for i in range(10):
        a = i / 10 * math.tau
        d = Mx[:, 0] * math.cos(a) + Mx[:, 1] * math.sin(a)
        p0 = c + d * 0.24
        s.add(RoundCone(p0, p0 + d * 0.11, 0.028, 0.004), 0.0)
    out.append(K.part(s, "collar_spikes", H * 0.4, 800, arm, "neck_1", solid('#2e2c32', 0.2), M_met))
    # saddle: blanket, seat, cantle, pommel, girth straps, stirrup rings (spine_2)
    s = S1()
    # draped: a thin shell of the barrel, cut to a saddle-cloth patch over the back (hangs down the flanks)
    drape = Inter(Shell(E((0, 1.16, 0.06), (0.5, 0.67, 0.485)), 0.016), RoundBox(jv((0, 1.4, 0.3)), (0.6, 0.3, 0.26), None, 0.04), k=0.01)
    s.add(drape, 0.0)
    out.append(K.part(s, "blanket", H * 0.5, 900, arm, "spine_2", lambda Pj, Nj: np.tile([0.52, 0.16, 0.12], (len(Pj), 1)) * (1 - 0.25 * (np.abs(np.sin(Pj[:, 2] * 30)) > 0.8)[:, None]), M_org))
    s = S1()
    s.add(Ellipsoid(jv((0, 1.54, 0.32)), (0.27, 0.3, 0.07)), 0.0)
    s.add(Ellipsoid(jv((0, 1.62, 0.06)), (0.24, 0.07, 0.11)), 0.05)
    for sgn in (1, -1):
        s.add(RoundCone(jv((0.4 * sgn, 1.48, 0.34)), jv((0.44 * sgn, 1.02, 0.36)), 0.022, 0.02), 0.0)
    out.append(K.part(s, "seat", H * 0.45, 1300, arm, "spine_2", solid('#6a2c1a', 0.2), M_org))
    s = S1()
    s.add(Sphere(jv((0, 1.64, 0.56)), 0.05), 0.0)
    for sgn in (1, -1):
        s.add(Torus(jv((0.46 * sgn, 0.98, 0.36)), 0.055, 0.013, zaxis(V(1, 0, 0))), 0.0)
        s.add(Sphere(jv((0.41 * sgn, 1.52, 0.34)), 0.03), 0.0)
    out.append(K.part(s, "brass", H * 0.35, 700, arm, "spine_2", solid('#c8964a', 0.1), M_met))
    # tail club (bone) + iron spikes (tail_6)
    s = S1(); cc = (0, 1.12, -2.1)
    s.add(Ellipsoid(jv(cc), (0.2, 0.25, 0.18)), 0.0)
    s.add(Displace(Ellipsoid(jv(cc), (0.21, 0.26, 0.19)), 0.012, 14.0, 2, 4), 0.02)
    out.append(K.part(s, "club", H * 0.45, 1200, arm, "tail_6", solid('#e6d7b4', 0.12), M_org))
    s = S1()
    for i in range(12):
        a = i / 12 * math.tau
        zz = cc[2] + (0.06 if i % 2 else -0.08)
        d = V(math.cos(a), 0, math.sin(a))
        p0 = jv(cc) + V(0, jv((0, 0, zz))[1] - jv(cc)[1], 0) + d * 0.17
        s.add(RoundCone(p0, p0 + d * 0.16, 0.035, 0.004), 0.0)
    tipb = jv((0, 1.12, -2.3))
    s.add(RoundCone(tipb, jv((0, 1.12, -2.48)), 0.04, 0.004), 0.0)
    out.append(K.part(s, "club_spikes", H * 0.4, 1000, arm, "tail_6", solid('#2c2a30', 0.2), M_met))
    # toe claws + spurs (toe/metatarsal)
    for sgn, L in ((1, 'L'), (-1, 'R')):
        f = P[f'foot_{L}']
        s = S1()
        for a in (-0.55, 0.0, 0.55):
            tip = (f[0] + math.sin(a) * 0.26, 0.03, f[2] + math.cos(a) * 0.26)
            d = norm(jv(tip) - jv((f[0], 0.05, f[2])))
            s.add(RoundCone(jv(tip), jv(tip) + d * 0.07 + V(0, 0, -0.02), 0.022, 0.003), 0.0)
        out.append(K.part(s, f"claws_{L}", H * 0.35, 300, arm, f"toe_{L}", solid('#e8dcc0'), M_org))
        s = S1(); m = P[f'metatarsal_{L}']
        s.add(RoundCone(jv((m[0], 0.28, m[2] - 0.02)), jv((m[0], 0.26, m[2] - 0.14)), 0.02, 0.003), 0.0)
        out.append(K.part(s, f"spur_{L}", H * 0.35, 120, arm, f"metatarsal_{L}", solid('#e8dcc0'), M_org))
    return out


def main():
    t0 = time.time()
    K.meshutil.clear_scene()
    arm = K.make_armature("mount_cluckhorn", BONES)
    M_org = K.material("cluck_organic", rough=0.72)
    M_met = K.material("cluck_metal", rough=0.38, metal=0.75)
    S = body_sculpt()
    body = K.body_mesh(S, "mount_cluckhorn_body", H, TRIS, smooth=1)
    K.paint(body, body_color, cavity=0.6, ridge=0.2, mottle=0.14)
    body.data.materials.append(M_org)
    # thin feather blades on the flanks / rump plume follow the hips rigidly (both faces of a 1.5 cm blade must
    # share weights, or thigh/tail swings shear them apart)
    rp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    flank = lambda Pb: np.maximum(rp(Pb[:, 2], 1.17, 1.25) * rp(np.abs(Pb[:, 0]), 0.2, 0.28), rp(Pb[:, 2], 1.08, 1.16) * rp(np.abs(Pb[:, 0]), 0.36, 0.42)) * ((Pb[:, 1] > -0.35) & (Pb[:, 1] < 0.9))
    plume = lambda Pb: rp(Pb[:, 2], 1.36, 1.44) * ((Pb[:, 1] > 0.45) & (Pb[:, 1] < 0.95)) * (np.abs(Pb[:, 0]) < 0.36)
    # rump (behind the hips pivot, in front of the tail root) belongs to the hips, fading into tail_1
    rump = lambda Pb: rp(Pb[:, 1], 0.2, 0.35) * (1 - rp(Pb[:, 1], 0.62, 0.78)) * rp(Pb[:, 2], 0.9, 1.0) * (np.abs(Pb[:, 0]) < 0.5)
    K.skin_body(body, arm, S, BODY_BONES, overrides=[(rump, 'hips'), (flank, 'hips'), (plume, 'hips')])
    obs = [body] + parts(arm, M_org, M_met)
    out = K.finish("mount_cluckhorn", arm, obs, OUT)
    bad = K.stretch_check(out, arm, [
        {'neck_1': (25, 0, 0), 'neck_2': (-20, 0, 0), 'head': (20, 0, 0)},
        {'thigh_L': (40, 0, 0), 'shin_L': (-50, 0, 0), 'metatarsal_L': (60, 0, 0), 'thigh_R': (-30, 0, 0)},
        {'tail_1': (0, 0, 30), 'tail_2': (0, 0, 30), 'tail_3': (0, 0, 30), 'tail_4': (0, 0, 25)},
    ])
    K.LOG(f"[cluckhorn] stretch worst={bad}  total {time.time() - t0:.0f}s")


main()
