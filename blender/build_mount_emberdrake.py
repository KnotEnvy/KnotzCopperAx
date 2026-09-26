"""Emberdrake (blue riding dragon) / Cinderwyrm (red) -> public/assets/models/mount_emberdrake.glb | mount_cinderwyrm.glb

    "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b --factory-startup -P blender/build_mount_emberdrake.py
    env: DRAKE=emberdrake|cinderwyrm (palette + horn style)  MOUNT_H (voxel, 0.016)  MOUNT_TRIS (body, 15000)  MOUNT_FAST=1

Design: a compact, heavy-shouldered little dragon built to be ridden. Big blunt head with a long snout, heavy brow,
swept horns (emberdrake) or forward rhino horns (cinderwyrm), glowing eyes, a jaw full of ivory teeth; a thick
S-neck; barrel torso with pale ventral plates; stubby folded wings; strong digitigrade hind legs and planted fore
legs with dark claws; a long tapering tail with a spade fin; dark dorsal spines from brow to tail. Value plan:
pale belly plates (light) / mid-blue flanks / deep navy back and spines (dark), amber eyes as the hot accent.
Rig = beast_quad + wings (ART_PIPELINE 5.1); joint positions identical to src/mounts/drake.js (procedural fallback).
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
from lib.sdf import Sculpt, Sphere, Ellipsoid, RoundCone, Chain, Torus, RoundBox, Displace, Inter, Shell, basis, V, norm

J, jv = K.J, K.jv
KIND = os.environ.get("DRAKE", "emberdrake")
FAST = os.environ.get("MOUNT_FAST") == "1"
H = float(os.environ.get("MOUNT_H", "0.024" if FAST else "0.016"))
TRIS = int(os.environ.get("MOUNT_TRIS", "12500"))   # + ~12k of rigid parts ≈ 24.5k (mount budget 25k)
OUT = os.path.join(K.ROOT, "public", "assets", "models", f"mount_{KIND}.glb")

PAL = {
    'emberdrake': dict(back=(0.10, 0.17, 0.40), flank=(0.20, 0.40, 0.72), belly=(0.74, 0.82, 0.88), spine=(0.06, 0.08, 0.18), horn=(0.92, 0.87, 0.74),
                       claw=(0.12, 0.12, 0.14), eye=(1.0, 0.62, 0.12), mouth=(0.35, 0.08, 0.1), leather=(0.34, 0.16, 0.09), cloth=(0.72, 0.56, 0.2), brass=(0.78, 0.6, 0.3), fin=(0.26, 0.5, 0.8)),
    'cinderwyrm': dict(back=(0.34, 0.06, 0.04), flank=(0.72, 0.2, 0.1), belly=(0.92, 0.74, 0.46), spine=(0.12, 0.08, 0.07), horn=(0.16, 0.13, 0.12),
                       claw=(0.1, 0.09, 0.09), eye=(1.0, 0.92, 0.4), mouth=(0.25, 0.04, 0.03), leather=(0.22, 0.14, 0.09), cloth=(0.18, 0.24, 0.38), brass=(0.72, 0.56, 0.26), fin=(0.8, 0.32, 0.14)),
}[KIND]

# ---------------------------------------------------------------- joints (JS frame, absolute) — match drake.js
P = {'root': (0, 0, 0), 'hips': (0, 0.92, -0.42), 'spine_1': (0, 0.95, -0.18), 'spine_2': (0, 0.97, 0.06), 'spine_3': (0, 0.97, 0.28),
     'chest': (0, 0.95, 0.48), 'neck_1': (0, 1.07, 0.68), 'neck_2': (0, 1.23, 0.82), 'neck_3': (0, 1.37, 0.94), 'head': (0, 1.47, 1.04),
     'jaw': (0, 1.40, 1.06), 'tail_1': (0, 0.97, -0.78), 'tail_2': (0, 0.94, -1.06), 'tail_3': (0, 0.90, -1.34), 'tail_4': (0, 0.86, -1.60),
     'tail_5': (0, 0.83, -1.84), 'tail_6': (0, 0.81, -2.06)}
for s, L in ((1, 'L'), (-1, 'R')):
    P[f'thigh_{L}'] = (0.27 * s, 0.86, -0.40); P[f'shin_{L}'] = (0.27 * s, 0.52, -0.26); P[f'metatarsal_{L}'] = (0.27 * s, 0.29, -0.48)
    P[f'foot_{L}'] = (0.27 * s, 0.05, -0.50); P[f'toe_{L}'] = (0.27 * s, 0.03, -0.42)
    P[f'clavicle_{L}'] = (0.20 * s, 0.87, 0.54); P[f'upperarm_{L}'] = (0.24 * s, 0.81, 0.54); P[f'forearm_{L}'] = (0.24 * s, 0.53, 0.45)
    P[f'hand_{L}'] = (0.24 * s, 0.09, 0.50); P[f'finger_{L}'] = (0.24 * s, 0.07, 0.57)
    P[f'wing_1_{L}'] = (0.28 * s, 1.21, 0.28); P[f'wing_2_{L}'] = (0.42 * s, 1.42, 0.05); P[f'wing_3_{L}'] = (0.46 * s, 1.30, -0.45)


def tri_plate(a, b, c, half=0.012):
    """Thin triangular plate a-b-c (Blender coords): slab ∩ three edge half-spaces, bounded."""
    from lib.sdf import HalfSpace, Slab, Bounded
    a, b, c = V(a), V(b), V(c)
    n = norm(np.cross(b - a, c - a))
    hs = []
    for p, q, r in ((a, b, c), (b, c, a), (c, a, b)):
        m = norm(np.cross(q - p, n))
        if float(np.dot(r - p, m)) > 0:
            m = -m
        hs.append(HalfSpace(p, m))
    lo = np.minimum(np.minimum(a, b), c) - 0.05
    hi = np.maximum(np.maximum(a, b), c) + 0.05
    return Bounded(Inter(Slab(a, n, half), *hs), lo, hi)


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


BONES = [('root', P['root'], (0, 0.3, 0), None, False), ('hips', P['hips'], P['spine_1'], 'root', True),
         ('spine_1', P['spine_1'], P['spine_2'], 'hips', True), ('spine_2', P['spine_2'], P['spine_3'], 'spine_1', True),
         ('spine_3', P['spine_3'], P['chest'], 'spine_2', True), ('chest', P['chest'], P['neck_1'], 'spine_3', True),
         ('neck_1', P['neck_1'], P['neck_2'], 'chest', True), ('neck_2', P['neck_2'], P['neck_3'], 'neck_1', True),
         ('neck_3', P['neck_3'], P['head'], 'neck_2', True), ('head', P['head'], (0, 1.45, 1.5), 'neck_3', True),
         ('jaw', P['jaw'], (0, 1.36, 1.46), 'head', True),
         ('socket_saddle', (0, 1.41, 0.06), (0, 1.41, 0.26), 'spine_2', False),
         ('socket_mouth', (0, 1.43, 1.5), (0, 1.43, 1.65), 'head', False)]
prev = 'hips'
for i in range(1, 7):
    nxt = P[f'tail_{i + 1}'] if i < 6 else (0, 0.8, -2.28)
    BONES.append((f'tail_{i}', P[f'tail_{i}'], nxt, prev, True)); prev = f'tail_{i}'
for L in ('L', 'R'):
    BONES += [(f'thigh_{L}', P[f'thigh_{L}'], P[f'shin_{L}'], 'hips', True), (f'shin_{L}', P[f'shin_{L}'], P[f'metatarsal_{L}'], f'thigh_{L}', True),
              (f'metatarsal_{L}', P[f'metatarsal_{L}'], P[f'foot_{L}'], f'shin_{L}', True), (f'foot_{L}', P[f'foot_{L}'], P[f'toe_{L}'], f'metatarsal_{L}', True),
              (f'toe_{L}', P[f'toe_{L}'], add(P[f'toe_{L}'], (0, -0.01, 0.16)), f'foot_{L}', True),
              (f'clavicle_{L}', P[f'clavicle_{L}'], P[f'upperarm_{L}'], 'chest', True), (f'upperarm_{L}', P[f'upperarm_{L}'], P[f'forearm_{L}'], f'clavicle_{L}', True),
              (f'forearm_{L}', P[f'forearm_{L}'], P[f'hand_{L}'], f'upperarm_{L}', True), (f'hand_{L}', P[f'hand_{L}'], P[f'finger_{L}'], f'forearm_{L}', True),
              (f'finger_{L}', P[f'finger_{L}'], add(P[f'finger_{L}'], (0, -0.01, 0.12)), f'hand_{L}', True),
              (f'wing_1_{L}', P[f'wing_1_{L}'], P[f'wing_2_{L}'], 'spine_3', True), (f'wing_2_{L}', P[f'wing_2_{L}'], P[f'wing_3_{L}'], f'wing_1_{L}', True),
              (f'wing_3_{L}', P[f'wing_3_{L}'], add(P[f'wing_3_{L}'], (0, -0.1, -0.3)), f'wing_2_{L}', True)]
BODY_BONES = [b[0] for b in BONES if b[4] and not b[0].startswith('wing')]


def E(c, r, M=None):
    return Ellipsoid(jv(c), r, M)


def RC(a, b, ra, rb=None):
    return RoundCone(jv(a), jv(b), ra, rb)


def body_sculpt():
    S = Sculpt(materials=("scale",), default_mat="scale")
    # torso: barrel (Blender radii x, depth(y), up(z)), deep chest, haunches
    S.add(E((0, 0.97, 0.02), (0.36, 0.62, 0.34)), 0.0)
    S.add(E((0, 0.93, 0.42), (0.34, 0.26, 0.36)), 0.12)
    S.add(E((0, 0.94, -0.4), (0.33, 0.3, 0.31)), 0.12)
    # neck + head
    S.add(Chain([jv((0, 1.0, 0.55)), jv(P['neck_1']), jv(P['neck_2']), jv(P['neck_3']), jv(P['head'])], [0.26, 0.21, 0.18, 0.16, 0.15], k=0.04), 0.1)
    S.add(E((0, 1.5, 1.06), (0.17, 0.18, 0.15)), 0.05)                      # skull
    S.add(RoundCone(jv((0, 1.47, 1.14)), jv((0, 1.44, 1.47)), 0.12, 0.075, squash=(1.0, 0.72)), 0.06)   # snout
    for s in (1, -1):
        S.add(E((0.05 * s, 1.49, 1.44), (0.035, 0.05, 0.03)), 0.025)       # nostril bosses
    for s in (1, -1):
        S.add(E((0.1 * s, 1.58, 1.12), (0.06, 0.13, 0.045), basis(V(0, -1, 0.25), V(1, 0, 0))), 0.03)   # heavy brow
        S.add(E((0.14 * s, 1.45, 1.0), (0.05, 0.08, 0.07)), 0.03)          # cheek / jaw hinge
        S.add(RC((0.13 * s, 1.47, 0.98), (0.2 * s, 1.44, 0.84), 0.035, 0.012), 0.015)   # cheek frill spike
    # tail
    tp = [P[f'tail_{i}'] for i in range(1, 7)] + [(0, 0.8, -2.3)]
    S.add(Chain([jv((0, 0.97, -0.6))] + [jv(p) for p in tp], [0.25, 0.21, 0.18, 0.15, 0.12, 0.095, 0.075, 0.05], k=0.03), 0.1)
    # hind legs (thick thigh, digitigrade)
    for s, L in ((1, 'L'), (-1, 'R')):
        S.add(E((0.26 * s, 0.78, -0.36), (0.14, 0.24, 0.24)), 0.08)
        S.add(Chain([jv((0.27 * s, 0.7, -0.32)), jv(P[f'shin_{L}']), jv(P[f'metatarsal_{L}']), jv(P[f'foot_{L}'])], [0.14, 0.1, 0.075, 0.06], k=0.02), 0.04)
        f = P[f'foot_{L}']
        S.add(E((f[0], 0.05, f[2] + 0.06), (0.08, 0.12, 0.05)), 0.03)
        for a in (-0.45, 0.0, 0.45):
            S.add(RC((f[0], 0.05, f[2] + 0.06), (f[0] + math.sin(a) * 0.17, 0.035, f[2] + 0.06 + math.cos(a) * 0.17), 0.04, 0.028), 0.02)
        # fore legs (planted, thick forearm)
        S.add(E((0.23 * s, 0.76, 0.52), (0.12, 0.16, 0.18)), 0.07)
        S.add(Chain([jv(P[f'upperarm_{L}']), jv(P[f'forearm_{L}']), jv(P[f'hand_{L}'])], [0.11, 0.085, 0.06], k=0.02), 0.04)
        hnd = P[f'hand_{L}']
        S.add(E((hnd[0], 0.05, hnd[2] + 0.04), (0.075, 0.1, 0.05)), 0.03)
        for a in (-0.4, 0.0, 0.4):
            S.add(RC((hnd[0], 0.05, hnd[2] + 0.04), (hnd[0] + math.sin(a) * 0.13, 0.035, hnd[2] + 0.04 + math.cos(a) * 0.13), 0.034, 0.024), 0.02)
    return S


def body_color(Pj, Nj):
    back, flank, belly = np.array(PAL['back']), np.array(PAL['flank']), np.array(PAL['belly'])
    x, y, z = Pj[:, 0], Pj[:, 1], Pj[:, 2]
    up = Nj[:, 1]
    t = np.clip(up * 1.3 + 0.1, 0, 1)[:, None]
    col = flank * (1 - t) + back * t
    # ventral plates: underside of torso/neck/tail/jaw, banded
    ven = np.clip((-up - 0.05) * 2.2, 0, 1) * (np.abs(x) < 0.3)
    throat = np.clip(Nj[:, 2] * 1.2 - 0.2, 0, 1) * np.clip((1.45 - y) * 4, 0, 1) * np.clip((z - 0.45) * 4, 0, 1) * (np.abs(x) < 0.2)
    v = np.clip(np.maximum(ven, throat), 0, 1)
    plates = 0.82 + 0.18 * (np.sin((z + y * 0.5) * 34.0) > -0.6)
    col = col * (1 - v[:, None]) + (belly * plates[:, None]) * v[:, None]
    # scale rows: fine darker diagonal crosshatch on the flanks/back
    sc = (np.sin(z * 30 + y * 18) + np.sin(z * 30 - y * 18)) * 0.5
    col = col * (1 - 0.14 * np.clip(sc, 0, 1)[:, None] * (1 - v[:, None]))
    # darker lower legs/paws, lighter muzzle tip
    low = np.clip((0.35 - y) * 3, 0, 1) * (1 - v)
    col = col * (1 - 0.35 * low[:, None])
    muzzle = np.clip((z - 1.3) * 5, 0, 1) * np.clip(up + 0.3, 0, 1)
    col = col * (1 - 0.3 * muzzle[:, None])
    return np.clip(col, 0, 1)


def solid(c, var=0.0):
    c = np.array(c)
    return lambda Pj, Nj: np.tile(c, (len(Pj), 1)) * (1.0 + var * np.clip(Nj[:, 1:2], -1, 1))


def S1():
    return Sculpt(materials=("x",), default_mat="x")


def parts(arm, M_org, M_met, M_eye, M_wing):
    out = []
    h = H * 0.5
    # horns
    s = S1()
    for sg in (1, -1):
        if KIND == 'emberdrake':
            a, b, c = (0.09 * sg, 1.6, 1.02), (0.16 * sg, 1.7, 0.84), (0.2 * sg, 1.74, 0.64)
            s.add(RoundCone(jv(a), jv(b), 0.05, 0.03), 0.0); s.add(RoundCone(jv(b), jv(c), 0.03, 0.006), 0.012)
            s.add(RoundCone(jv((0.13 * sg, 1.52, 0.98)), jv((0.24 * sg, 1.52, 0.86)), 0.028, 0.004), 0.0)
        else:
            s.add(RoundCone(jv((0.08 * sg, 1.6, 1.06)), jv((0.12 * sg, 1.8, 0.98)), 0.05, 0.006), 0.0)
    if KIND != 'emberdrake':
        s.add(RoundCone(jv((0, 1.52, 1.38)), jv((0, 1.66, 1.43)), 0.045, 0.004), 0.0)   # nose horn
    out.append(K.part(s, "horns", h, 900, arm, "head", solid(PAL['horn'], 0.1), M_org))
    # eyes (glow)
    s = S1()
    for sg in (1, -1):
        s.add(Ellipsoid(jv((0.125 * sg, 1.55, 1.18)), (0.03, 0.04, 0.022)), 0.0)
    out.append(K.part(s, "eyes", H * 0.3, 300, arm, "head", solid(PAL['eye']), M_eye))
    # teeth: upper row (head) + lower row (jaw)
    s = S1()
    for sg in (1, -1):
        for i in range(5):
            zz = 1.2 + i * 0.06
            p0 = (0.085 * sg * (1 - i * 0.07), 1.39, zz)
            s.add(RC(p0, add(p0, (0, -0.05, 0.005)), 0.014, 0.002), 0.0)
    out.append(K.part(s, "teeth_up", H * 0.28, 500, arm, "head", solid((0.94, 0.9, 0.8)), M_org))
    s = S1()
    s.add(RoundCone(jv((0, 1.37, 1.1)), jv((0, 1.37, 1.42)), 0.085, 0.05, squash=(1.0, 0.5)), 0.0)
    out.append(K.part(s, "jaw", H * 0.45, 700, arm, "jaw", solid(PAL['belly'], 0.1), M_org))
    # dorsal spines: brow -> neck -> back -> tail (each rigid to its segment)
    spine_pts = [('neck_1', (0, 1.28, 0.7), 0.1), ('neck_2', (0, 1.42, 0.82), 0.1), ('neck_3', (0, 1.54, 0.94), 0.09), ('chest', (0, 1.2, 0.46), 0.1),
                 ('spine_3', (0, 1.28, 0.22), 0.06), ('spine_1', (0, 1.29, -0.22), 0.1), ('hips', (0, 1.25, -0.44), 0.13), ('hips', (0, 1.2, -0.62), 0.12)]
    for i in range(1, 7):
        pt = P[f'tail_{i}']
        spine_pts.append((f'tail_{i}', (0, pt[1] + 0.22 - i * 0.022, pt[2] - 0.05), 0.11 - i * 0.012))
    for bone, p, ht in spine_pts:
        s = S1(); s.add(RoundCone(jv(p), jv(add(p, (0, ht, -ht * 0.6))), 0.035 + ht * 0.2, 0.004), 0.0)
        out.append(K.part(s, f"spike_{bone}_{p[2]:.2f}", H * 0.3, 160, arm, bone, solid(PAL['spine']), M_org, cavity=0.2))
    # tail spade fin
    s = S1()
    s.add(Inter(Ellipsoid(jv((0, 0.8, -2.35)), (0.02, 0.2, 0.16)), RoundBox(jv((0, 0.8, -2.35)), (0.05, 0.3, 0.3), None, 0.0)), 0.0)
    out.append(K.part(s, "fin", H * 0.35, 500, arm, "tail_6", solid(PAL['fin'], 0.1), M_wing))
    # claws
    for sg, L in ((1, 'L'), (-1, 'R')):
        f, hnd = P[f'foot_{L}'], P[f'hand_{L}']
        s = S1()
        for a in (-0.45, 0.0, 0.45):
            tip = (f[0] + math.sin(a) * 0.17, 0.035, f[2] + 0.06 + math.cos(a) * 0.17)
            s.add(RC(tip, add(tip, (math.sin(a) * 0.05, -0.02, math.cos(a) * 0.06)), 0.024, 0.003), 0.0)
        out.append(K.part(s, f"claw_h_{L}", H * 0.3, 240, arm, f"toe_{L}", solid(PAL['claw']), M_org))
        s = S1()
        for a in (-0.4, 0.0, 0.4):
            tip = (hnd[0] + math.sin(a) * 0.13, 0.035, hnd[2] + 0.04 + math.cos(a) * 0.13)
            s.add(RC(tip, add(tip, (math.sin(a) * 0.04, -0.02, math.cos(a) * 0.05)), 0.02, 0.003), 0.0)
        out.append(K.part(s, f"claw_f_{L}", H * 0.3, 240, arm, f"finger_{L}", solid(PAL['claw']), M_org))
        # wings: arm bone (wing_1), finger spars + membrane (wing_2)
        a1, a2, a3 = P[f'wing_1_{L}'], P[f'wing_2_{L}'], P[f'wing_3_{L}']
        s = S1(); s.add(RC(a1, a2, 0.055, 0.04), 0.0); s.add(Sphere(jv(a2), 0.05), 0.02)
        out.append(K.part(s, f"wingarm_{L}", H * 0.4, 400, arm, f"wing_1_{L}", solid(PAL['back']), M_org))
        tips = [a3, add(a2, (0.02 * sg, -0.3, -0.45)), add(a2, (-0.01 * sg, -0.36, -0.22)), add(a2, (-0.03 * sg, -0.3, 0.0))]
        s = S1()
        for t in tips:
            s.add(RC(a2, t, 0.028, 0.012), 0.0)
        s.add(RC(a2, add(a2, (0.05 * sg, 0.1, 0.06)), 0.03, 0.004), 0.0)   # thumb claw
        out.append(K.part(s, f"wingspar_{L}", H * 0.3, 500, arm, f"wing_2_{L}", solid(PAL['back']), M_org))
        # membrane: thin plate spanning the spars (fan), plane through a2 and the tips
        s = S1()
        anchor = add(a2, (-0.08 * sg, -0.2, 0.2))
        fan = tips + [anchor]
        for i in range(len(fan) - 1):
            s.add(tri_plate(jv(a2), jv(fan[i]), jv(fan[i + 1]), 0.011), 0.0)
        for i in range(len(tips) - 1):                     # scalloped trailing edge between the finger tips
            mid = (jv(tips[i]) + jv(tips[i + 1])) * 0.5
            s.sub(Sphere(mid + (mid - jv(a2)) * 0.12, 0.09), 0.01)
        out.append(K.part(s, f"membrane_{L}", H * 0.25, 900, arm, f"wing_2_{L}", solid(tuple(np.array(PAL['back']) * 1.3), 0.05), M_wing, cavity=0.2))
    # saddle: draped cloth + leather seat + brass
    s = S1()
    s.add(Inter(Shell(E((0, 0.97, 0.02), (0.385, 0.645, 0.365)), 0.015), RoundBox(jv((0, 1.2, 0.06)), (0.5, 0.26, 0.2), None, 0.04), k=0.01), 0.0)
    out.append(K.part(s, "cloth", H * 0.45, 900, arm, "spine_2", solid(PAL['cloth'], 0.1), M_org))
    s = S1()
    s.add(Ellipsoid(jv((0, 1.34, 0.06)), (0.24, 0.26, 0.07)), 0.0)
    s.add(Ellipsoid(jv((0, 1.42, -0.18)), (0.22, 0.06, 0.1)), 0.04)
    for sg in (1, -1):
        s.add(RoundCone(jv((0.35 * sg, 1.28, 0.08)), jv((0.4 * sg, 0.86, 0.1)), 0.02, 0.018), 0.0)
    out.append(K.part(s, "seat", H * 0.45, 1100, arm, "spine_2", solid(PAL['leather'], 0.15), M_org))
    s = S1()
    s.add(Sphere(jv((0, 1.43, 0.3)), 0.045), 0.0)
    for sg in (1, -1):
        s.add(Torus(jv((0.42 * sg, 0.82, 0.1)), 0.05, 0.012, np.stack([V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)], axis=1)), 0.0)
    out.append(K.part(s, "brass", H * 0.3, 600, arm, "spine_2", solid(PAL['brass'], 0.1), M_met))
    return out


def main():
    t0 = time.time()
    K.meshutil.clear_scene()
    arm = K.make_armature(f"mount_{KIND}", BONES)
    M_org = K.material(f"{KIND}_organic", rough=0.55)
    M_met = K.material(f"{KIND}_metal", rough=0.38, metal=0.8)
    M_eye = K.material(f"{KIND}_eye", rough=0.3, emit=PAL['eye'], emit_strength=3.0)
    M_wing = K.material(f"{KIND}_membrane", rough=0.8)
    S = body_sculpt()
    body = K.body_mesh(S, f"mount_{KIND}_body", H, TRIS, smooth=1)
    K.paint(body, body_color, cavity=0.55, ridge=0.2, mottle=0.1)
    body.data.materials.append(M_org)
    K.skin_body(body, arm, S, BODY_BONES)
    obs = [body] + parts(arm, M_org, M_met, M_eye, M_wing)
    out = K.finish(f"mount_{KIND}", arm, obs, OUT)
    bad = K.stretch_check(out, arm, [
        {'neck_1': (20, 0, 0), 'neck_2': (-15, 0, 0), 'head': (15, 0, 0), 'jaw': (25, 0, 0)},
        {'thigh_L': (30, 0, 0), 'shin_L': (-30, 0, 0), 'upperarm_R': (30, 0, 0), 'forearm_R': (-30, 0, 0)},
        {'tail_1': (0, 0, 20), 'tail_2': (0, 0, 20), 'tail_3': (0, 0, 20), 'tail_4': (0, 0, 20)},
    ])
    K.LOG(f"[{KIND}] stretch worst={bad}  total {time.time() - t0:.0f}s")


main()
