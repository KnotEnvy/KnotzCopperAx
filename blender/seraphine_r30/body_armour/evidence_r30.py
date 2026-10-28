"""r29 vs r30 side-by-side at the board's crops (same camera, nearest-neighbour). usage: evidence_r30.py <r30_views_dir> <out_dir>"""
import sys, os
from PIL import Image, ImageDraw
R29 = '/home/knotz2/code/KnotzCopperAx/progress/shots/hero-seraphine/r29-amazon/lead/release_views'
r30, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
CROPS = {  # name: (file, box, scale)
    'bikini_straps_pauldron_yaw35_3x': ('close_35.png', (470, 430, 1010, 880), 2),
    'bikini_straps_pauldron_yaw0_3x': ('close_0.png', (520, 430, 1080, 880), 2),
    'fullbody_yaw0_2x': ('full_0.png', (560, 190, 1060, 710), 2),
    'boots_yaw0_3x': ('full_0.png', (700, 540, 900, 700), 3),
    'belt_brief_yaw0_3x': ('full_0.png', (690, 330, 880, 520), 3),
    'fullbody_yaw90_2x': ('full_90.png', (560, 190, 1060, 710), 2),
    'fullbody_yaw180_2x': ('full_180.png', (560, 190, 1060, 710), 2),
}
for name, (f, box, sc) in CROPS.items():
    tiles = []
    for tag, d in (('r29 (80183bb9)', R29), ('r30', r30)):
        p = os.path.join(d, f)
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGB').crop(box); im = im.resize((im.width * sc, im.height * sc), Image.NEAREST)
        ImageDraw.Draw(im).text((8, 6), f'{tag}  {f}', fill=(255, 255, 255)); tiles.append(im)
    if len(tiles) < 2: continue
    W = sum(t.width for t in tiles) + 8; H = max(t.height for t in tiles)
    pan = Image.new('RGB', (W, H), (0, 0, 0)); x = 0
    for t in tiles: pan.paste(t, (x, 0)); x += t.width + 8
    pan.save(os.path.join(out, name + '_r29_vs_r30.png'))
print('ok', out)
