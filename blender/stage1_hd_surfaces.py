"""Original surface studies: height-derived normal/cavity bakes, no reference pixels."""
import os
import math
import random
import bpy
import numpy as np


def noise2(size, cells, seed):
    rng = np.random.default_rng(seed)
    small = rng.random((cells+1, cells+1)).astype(np.float32)
    coords = np.linspace(0, cells, size, dtype=np.float32)
    index = np.minimum(coords.astype(int), cells-1)
    f = coords-index
    f = f*f*(3-2*f)
    rows = small[:, index]*(1-f)+small[:, index+1]*f
    return (rows[index]*(1-f[:, None])+rows[index+1]*f[:, None]).astype(np.float32)


def make_image(name, pixels, folder, noncolor=False):
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, width=w, height=h, alpha=True)
    if noncolor:
        image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(np.ascontiguousarray(pixels, dtype=np.float32).ravel())
    image.filepath_raw = os.path.join(folder, name+'.png')
    image.file_format = 'PNG'
    image.save()
    image.pack()
    return image


def material(name, color, normal, straw=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    n, l = mat.node_tree.nodes, mat.node_tree.links
    bs = n.get('Principled BSDF')
    bs.inputs['Roughness'].default_value = .98
    bs.inputs['Specular IOR Level'].default_value = .08
    tx = n.new('ShaderNodeTexImage')
    tx.image = color
    l.new(tx.outputs['Color'], bs.inputs['Base Color'])
    nt = n.new('ShaderNodeTexImage')
    nt.image = normal
    nm = n.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = .65
    l.new(nt.outputs['Color'], nm.inputs['Color'])
    l.new(nm.outputs[0], bs.inputs['Normal'])
    if straw:
        mat.surface_render_method = 'DITHERED'
        mat.use_transparency_overlap = False
        l.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
    mat.diffuse_color = (.22, .18, .13, 1)
    return mat


def atlas(cfg, out, fast):
    size = cfg['preview_atlas'] if fast else cfg['atlas']
    q = size//2
    yy, xx = np.mgrid[0:q, 0:q].astype(np.float32)
    u, v = xx/(q-1), yy/(q-1)
    color = np.ones((size, size, 4), np.float32)
    normal = np.ones_like(color)
    report = []
    # Sample donor in linear light. Its actual mean and p95 cap every HD tile.
    donor = bpy.data.images.load(cfg['donor_albedo'], check_existing=True)
    dw, dh = donor.size
    dp = np.empty(dw*dh*4, np.float32)
    donor.pixels.foreach_get(dp)
    dp = dp.reshape(dh, dw, 4)
    for tile in range(4):
        coarse = noise2(q, 13+tile*3, 341+tile)
        middle = noise2(q, 83+tile*5, 1201+tile)
        fine = noise2(q, 389, 712+tile)
        if tile == 0:
            # Compressed reed-bed fibres bend in unison, with broken rachis lines.
            x = u*159+np.sin(v*10+coarse*2)*.75+np.sin(v*38)*.11
            fibre = .5+.5*np.cos(x*math.tau)
            cracked = np.maximum(0, np.cos((v*31+middle*1.7)*math.tau))**28
            h = .0030*fibre+.0011*middle-.0012*cracked
            tone = (.55+.22*fibre+.18*middle)*(1-cracked*.19)
            rgb = tone[..., None]*np.array((.25, .208, .146))
        elif tile == 1:
            # Long split bark strips and cross-grain carbon checks; no round noise.
            x = u*23+np.sin(v*6)*.26+coarse*.52
            split = np.exp(-(np.sin(x*math.pi)/.075)**2)
            checks = np.exp(-(np.sin((v*17+coarse*.6)*math.pi)/.07)**2)*np.clip((fine-.44)*5, 0, 1)
            fibre = (.5+.5*np.cos((u*183+middle*.33)*math.tau))
            h = .006*coarse+.002*fibre-.0042*split-.0018*checks
            tone = (.48+.38*middle+.14*fine)*(1-.67*split)*(1-.33*checks)
            rgb = tone[..., None]*np.array((.070, .053, .037))
        elif tile == 2:
            # Earthen daub, scattered chaff impressions and broad crumb relief.
            chaff = (np.maximum(0, np.cos((u*93+v*29+coarse*1.6)*math.tau))**34)*np.clip((fine-.55)*5, 0, 1)
            h = .009*coarse+.003*middle+.0018*fine-.0015*chaff
            rgb = (.53+.31*coarse+.16*fine)[..., None]*np.array((.24, .205, .165))
        else:
            # Broad mineral split study with sparse fine veins, lichen in cavities.
            seam = np.minimum(np.abs(v-.21*u-.14), np.minimum(np.abs(v+.75*u-.48), np.abs(u-.58-.10*np.sin(v*4))))
            cut = np.exp(-(seam/.008)**2)
            h = .010*coarse+.004*middle+.0014*fine-.007*cut
            rgb = (.55+.29*coarse+.16*middle)[..., None]*np.array((.21, .195, .164))
            rgb *= (1-.48*cut[..., None])
        # Surface cavity is baked into pigment. Vertex AO adds structural contact.
        local = (np.roll(h, 2, 0)+np.roll(h, -2, 0)+np.roll(h, 2, 1)+np.roll(h, -2, 1))*.25
        cavity = np.clip(1-(local-h)*60, .54, 1)
        rgb *= cavity[..., None]
        ds = dp[(tile//2)*(dh//2):(tile//2+1)*(dh//2), (tile % 2)*(dw//2):(tile % 2+1)*(dw//2), :3]
        dl = ds @ np.array((.2126, .7152, .0722))
        lum = rgb @ np.array((.2126, .7152, .0722))
        target = float(dl.mean())*cfg['atlas_value_scale']
        factor = min(target/max(float(lum.mean()), 1e-8), float(np.quantile(dl, .95))*.97/max(float(np.quantile(lum, .95)), 1e-8))
        rgb *= factor
        gy, gx = np.gradient(h, 1/q, 1/q)
        nm = np.stack((-gx, -gy, np.ones_like(gx)), axis=-1)
        nm /= np.linalg.norm(nm, axis=-1, keepdims=True)
        sl = (slice(tile//2*q, (tile//2+1)*q), slice(tile % 2*q, (tile % 2+1)*q))
        color[sl][..., :3] = rgb
        normal[sl][..., :3] = nm*.5+.5
        report.append({'tile':tile, 'donor_mean_linear':float(dl.mean()), 'hd_mean_linear':float((rgb @ np.array((.2126, .7152, .0722))).mean()), 'donor_p95_linear':float(np.quantile(dl, .95)), 'hd_p95_linear':float(np.quantile(rgb @ np.array((.2126, .7152, .0722)), .95)), 'bake':'surface-height tangent normal + cavity albedo'})
        print('[HD huts] surface study', tile, report[-1], flush=True)
    albedo = make_image('AshenHD_surface_cavity_4k', color, out)
    normals = make_image('AshenHD_normal_4k', normal, out, True)
    return material('AshenHD_baked_thatch_daub_char_stone', albedo, normals), report


def straw(cfg, out, fast):
    if cfg.get('preserve_donor_reed_study'):
        # The donor's approved fibre highlights are the control, not a reason
        # to brighten a new pigment. Preserve these generated pixels exactly;
        # the HD improvement comes from thick courses and their silhouette.
        directory = os.path.dirname(cfg['donor_straw'])
        images = []
        for source, name, noncolor in [
            (cfg['donor_straw'], 'AshenHD_straw_fringe_RGBA', False),
            (os.path.join(directory, 'Ashen_straw_fringe_normal.png'), 'AshenHD_straw_fringe_normal', True),
        ]:
            original = bpy.data.images.load(source, check_existing=True)
            if noncolor:
                original.colorspace_settings.name = 'Non-Color'
            w, h = original.size
            data = np.empty(w*h*4, np.float32)
            original.pixels.foreach_get(data)
            images.append(make_image(name, data.reshape(h, w, 4), out, noncolor))
        mat = material('AshenHD_alpha_straw', images[0], images[1], True)
        next(n for n in mat.node_tree.nodes if n.type == 'NORMAL_MAP').inputs['Strength'].default_value = .70
        print('[HD huts] approved donor reed study retained, zero albedo change', flush=True)
        return mat
    w, h = cfg['preview_straw'] if fast else cfg['straw']
    rgb = np.zeros((h, w, 3), np.float32)
    rgb[:] = (.10, .08, .052)
    alpha = np.zeros((h, w), np.float32)
    height = np.zeros_like(alpha)
    rng = random.Random(1127)
    y = np.arange(h, dtype=np.float32)[:, None]/(h-1)
    for layer in range(3):
        for i in range(143):
            cx = (i+rng.uniform(-.32, .32))/143*w
            bend, phase = rng.uniform(2, 13)*w/2048, rng.random()*math.tau
            drift = rng.uniform(-13, 13)*w/2048
            centre = cx+np.sin(y*4+phase)*bend+y*y*drift
            width = rng.uniform(2.4, 5.6)*w/2048
            lo = max(0, int(float(centre.min())-width-2))
            hi = min(w, int(float(centre.max())+width+2))
            if lo >= hi:
                continue
            dist = np.abs(np.arange(lo, hi)[None, :]-centre)
            radius = width*(1-.72*y**3)
            length = rng.uniform(.64, .995) if layer == 2 else rng.uniform(.58, .88)
            mask = (dist < radius) & (y < length)
            rib = np.sqrt(np.clip(1-(dist/np.maximum(radius, .1))**2, 0, 1))
            pigment = np.array((.38, .31, .21) if rng.random() < .55 else (.32, .31, .275))*rng.uniform(.68, 1.03)
            light = (.49+.51*rib+.055*np.sin(y*191+phase))*(.42+.58*np.clip(y/.18, 0, 1))
            rgb[:, lo:hi][mask] = (pigment*light[..., None])[mask]
            height[:, lo:hi][mask] = (rib*.65+layer*.20)[mask]
            alpha[:, lo:hi][mask] = 1
    gy, gx = np.gradient(height)
    n = np.stack((-gx*2.3, -gy*2.3, np.ones_like(gx)), axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    donor = bpy.data.images.load(cfg['donor_straw'], check_existing=True)
    dw, dh = donor.size
    dp = np.empty(dw*dh*4, np.float32)
    donor.pixels.foreach_get(dp)
    dp = dp.reshape(dh, dw, 4)
    dl = dp[..., :3][dp[..., 3] > .5] @ np.array((.2126, .7152, .0722))
    hl = rgb[alpha > .5] @ np.array((.2126, .7152, .0722))
    factor = min(float(dl.mean())*.96/max(1e-8, float(hl.mean())), float(np.quantile(dl, .95))*.97/max(1e-8, float(np.quantile(hl, .95))))
    rgb *= factor
    print('[HD huts] straw alpha-weighted value cap', {'donor_mean':float(dl.mean()), 'hd_mean':float(hl.mean())*factor, 'factor':factor}, flush=True)
    a = make_image('AshenHD_straw_fringe_RGBA', np.dstack((rgb[::-1], alpha[::-1])), out)
    n = make_image('AshenHD_straw_fringe_normal', np.dstack((n[::-1]*.5+.5, np.ones_like(alpha))), out, True)
    return material('AshenHD_alpha_straw', a, n, True)
