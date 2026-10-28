"""No-slot numpy z-buffer render of the team parts (body + armour [+ hair]) for quick form checks."""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, '/home/knotz2/code/KnotzCopperAx/blender')
import seraphine_r29_team as T
COL = {'body': (200, 150, 115), 'top': (190, 140, 70), 'brief': (190, 140, 70), 'pauldron': (205, 160, 80), 'strap': (95, 60, 40),
       'top_frame': (80, 50, 35), 'belt': (80, 50, 35), 'buckles': (220, 190, 90), 'medallion': (220, 180, 80),
       'loincloth_F': (170, 40, 35), 'loincloth_B': (170, 40, 35)}
def load(team, roles=('body', 'armour')):
    out = []
    for role in roles:
        d = os.path.join(team, 'parts', role)
        for nm in T.list_parts(d):
            if role == 'body' and nm != 'body': continue
            p = T.load_part(d, nm); out.append((nm, p['P'], p['F'], COL.get(nm, (120, 80, 55) if 'boot' in nm else (190, 145, 80))))
    return out
def render(parts, yaw, centre, half, res=700):
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
    img = np.full((res, res, 3), 40, np.uint8); zb = np.full((res, res), np.inf)
    L = np.array([.35, -.8, .5]); L /= np.linalg.norm(L)
    for nm, P, F, col in parts:
        # view: camera on -Y looking +Y, rotated by yaw about Z (yaw>0 = camera moves toward +X... her left)
        X = P[:, 0] * c + P[:, 1] * s; Yd = -P[:, 0] * s + P[:, 1] * c; Z = P[:, 2]
        px = (X - centre[0]) / (2 * half) * res + res / 2; py = (centre[1] - Z) / (2 * half) * res + res / 2
        tri = F
        Pv = np.stack([X, Yd, Z], 1)
        n = np.cross(Pv[tri[:, 1]] - Pv[tri[:, 0]], Pv[tri[:, 2]] - Pv[tri[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        Lv = np.array([L[0] * c + L[1] * s, -L[0] * s + L[1] * c, L[2]])
        shade = np.clip(np.abs(n @ Lv), 0, 1) * .75 + .25
        for k, f in enumerate(tri):
            x = px[f]; y = py[f]; z = Yd[f]
            x0, x1 = int(max(np.floor(x.min()), 0)), int(min(np.ceil(x.max()), res - 1)); y0, y1 = int(max(np.floor(y.min()), 0)), int(min(np.ceil(y.max()), res - 1))
            if x0 > x1 or y0 > y1: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
            d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
            if abs(d) < 1e-12: continue
            w1 = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / d
            w2 = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / d
            w0 = 1 - w1 - w2; m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not m.any(): continue
            zz = w0 * z[0] + w1 * z[1] + w2 * z[2]
            sub = zb[y0:y1 + 1, x0:x1 + 1]; upd = m & (zz < sub)
            sub[upd] = zz[upd]; img[y0:y1 + 1, x0:x1 + 1][upd] = (np.array(col) * shade[k]).astype(np.uint8)
    return img
if __name__ == '__main__':
    team, out = sys.argv[1], sys.argv[2]
    views = json.loads(sys.argv[3]) if len(sys.argv) > 3 else [[0, [0, 1.36], .2], [35, [0, 1.36], .2], [90, [0, 1.36], .2]]
    parts = load(team)
    tiles = [render(parts, yaw, ctr, half) for yaw, ctr, half in views]
    Image.fromarray(np.concatenate(tiles, 1)).save(out); print(out)
