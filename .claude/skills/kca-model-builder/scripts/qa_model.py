"""KCA model QA — run INSIDE Blender, always through the wrapper:

  node tools/blender-run.mjs --what "qa <name>" --owner <item> --mem-mb 6000 -- \
    -b --factory-startup -P .claude/skills/kca-model-builder/scripts/qa_model.py -- \
    --glb public/assets/models/hero_brann.glb --out progress/qa/model/<name> [--max-tris 75000] [--tex 2048]

Writes into --out:
  qa.json            telemetry: tris per object/material, loose parts, floating parts (true surface distance),
                     non-manifold / inconsistent-normal / degenerate counts, inverted closed islands, UV range,
                     texel density per material, UV padding violations, bone list, PASS/WARN/FAIL checks
  sheet_tex.png      textured Workbench views (front / right / back / left / 3-4) — albedo as baked
  sheet_clay.png     clay + cavity views, FLOATING parts painted red — reads form and gaps
  sheet_head.png     head/top close-up (front / 3-4 / profile / back) for characters (top 22 % of the height)
  uv_padding.png     the UV layout, islands coloured, padding violations in red (if any)

Blender is only a first look: the final judgement is always in the game (in-engine lighting, rim, tonemap).
Facing: glTF +Z forward = Blender -Y after import, so "front" looks from -Y toward +Y.
"""
import bpy
import bmesh
import json
import math
import os
import sys
import time
import argparse
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


# ------------------------------------------------------------------------------------------------ args
def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--glb", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-tris", type=int, default=0, help="0 = guess from the file name (hero_/boss_ 75k, weapon_ 3k, else 30k)")
    ap.add_argument("--tex", type=int, default=2048, help="atlas size used for texel density + padding (px)")
    ap.add_argument("--pad-px", type=float, default=4.0, help="min UV gap between islands at --tex resolution")
    ap.add_argument("--float-mm", type=float, default=3.0, help="a loose part farther than this from everything else = floating")
    ap.add_argument("--res", type=int, default=700, help="tile height in px")
    ap.add_argument("--no-render", action="store_true")
    ap.add_argument("--no-uv", action="store_true")
    return ap.parse_args(argv)


# ------------------------------------------------------------------------------------------------ helpers
def mesh_objects():
    # The glTF importer adds an Icosphere custom bone shape in glTF_not_exported.
    # It is an editor helper, not a primitive from the asset (and adds ~1m to bounds).
    return [o for o in bpy.context.scene.objects if o.type == "MESH"
            and not any(c.name.startswith("glTF_not_exported") for c in o.users_collection)]


def world_bmesh(ob):
    """Triangulated bmesh of the object in world space at REST (armature modifiers ignored)."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.transform(ob.matrix_world)
    # glTF splits vertices at UV/normal seams. Analyse geometric connectivity,
    # preserving the source mesh and its UV corners, rather than calling seams debris.
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    return bm


def face_islands(bm):
    """Connected components over shared vertices -> list of face-index lists."""
    parent = list(range(len(bm.verts)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for f in bm.faces:
        vs = [v.index for v in f.verts]
        r0 = find(vs[0])
        for vi in vs[1:]:
            r = find(vi)
            if r != r0:
                parent[r] = r0
    groups = {}
    for f in bm.faces:
        groups.setdefault(find(f.verts[0].index), []).append(f.index)
    return list(groups.values())


def bvh_from_faces(bm, face_ids):
    vmap, verts, polys = {}, [], []
    for fi in face_ids:
        f = bm.faces[fi]
        poly = []
        for v in f.verts:
            if v.index not in vmap:
                vmap[v.index] = len(verts)
                verts.append(v.co.copy())
            poly.append(vmap[v.index])
        polys.append(poly)
    return BVHTree.FromPolygons(verts, polys, all_triangles=True) if polys else None


def complement_bvh(parts, skip):
    """One BVH over every part except `skip` (world space)."""
    verts, polys = [], []
    for k, (ob, bm, fids) in enumerate(parts):
        if k == skip:
            continue
        vmap = {}
        for fi in fids:
            poly = []
            for v in bm.faces[fi].verts:
                key = v.index
                if key not in vmap:
                    vmap[key] = len(verts)
                    verts.append(v.co.copy())
                poly.append(vmap[key])
            polys.append(poly)
    return BVHTree.FromPolygons(verts, polys, all_triangles=True) if polys else None


def signed_volume(bm, face_ids):
    vol = 0.0
    for fi in face_ids:
        a, b, c = (v.co for v in bm.faces[fi].verts)
        vol += a.dot(b.cross(c)) / 6.0
    return vol


# ------------------------------------------------------------------------------------------------ geometry checks
def geometry_report(obs, float_m):
    """Loose parts across ALL mesh objects (world space). A part is floating if the nearest OTHER geometry is > float_m."""
    parts = []          # (object, bm, face_ids)
    bms = {}
    hygiene = {"non_manifold_edges": 0, "inconsistent_normal_edges": 0, "degenerate_faces": 0, "loose_verts": 0}
    for ob in obs:
        bm = world_bmesh(ob)
        bms[ob.name] = bm
        for e in bm.edges:
            if not e.is_manifold and not e.is_boundary:
                hygiene["non_manifold_edges"] += 1
            elif e.is_manifold and not e.is_contiguous:
                hygiene["inconsistent_normal_edges"] += 1
        hygiene["degenerate_faces"] += sum(1 for f in bm.faces if f.calc_area() < 1e-10)
        hygiene["loose_verts"] += sum(1 for v in bm.verts if not v.link_faces)
        for fids in face_islands(bm):
            parts.append((ob, bm, fids))

    # per-part data + a KD-tree of every vertex labelled by part
    info, all_co, all_lab = [], [], []
    for pi, (ob, bm, fids) in enumerate(parts):
        vids = sorted({v.index for fi in fids for v in bm.faces[fi].verts})
        co = [bm.verts[i].co.copy() for i in vids]
        lo = Vector((min(c.x for c in co), min(c.y for c in co), min(c.z for c in co)))
        hi = Vector((max(c.x for c in co), max(c.y for c in co), max(c.z for c in co)))
        closed = all(e.is_manifold for fi in fids for e in bm.faces[fi].edges)
        vol = signed_volume(bm, fids) if closed else None
        info.append({"part": pi, "object": ob.name, "tris": len(fids), "verts": len(vids),
                     "bbox_min": [round(x, 4) for x in lo], "bbox_max": [round(x, 4) for x in hi],
                     "closed": closed, "volume_m3": round(vol, 6) if vol is not None else None})
        step = max(1, len(co) // 400)          # subsample big parts for the coarse pass
        for c in co[::step]:
            all_co.append(c)
            all_lab.append(pi)
    floating = []
    if len(parts) > 1:
        kd = KDTree(len(all_co))
        for i, c in enumerate(all_co):
            kd.insert(c, i)
        kd.balance()
        for pi, (ob, bm, fids) in enumerate(parts):
            vids = sorted({v.index for fi in fids for v in bm.faces[fi].verts})
            step = max(1, len(vids) // 200)
            best = math.inf
            for vi in vids[::step]:
                for (_, idx, d) in kd.find_n(bm.verts[vi].co, 24):
                    if all_lab[idx] != pi:
                        best = min(best, d)
                        break
            info[pi]["coarse_gap_m"] = round(best, 4) if best < math.inf else None
            if best > float_m:            # candidate: refine with TRUE surface distance to everything else
                own = bvh_from_faces(bm, fids)
                other = complement_bvh(parts, pi)
                gap = math.inf
                if own is not None and other is not None:
                    if own.overlap(other):
                        gap = 0.0
                    else:
                        for vi in vids:
                            hit = other.find_nearest(bm.verts[vi].co)
                            if hit[0] is not None:
                                gap = min(gap, hit[3])
                info[pi]["gap_m"] = round(gap, 4) if gap < math.inf else None
                if gap > float_m:
                    floating.append(info[pi])
    inverted = [p for p in info if p["closed"] and p["volume_m3"] is not None and p["volume_m3"] < -1e-9]
    return parts, info, floating, inverted, hygiene, bms


# ------------------------------------------------------------------------------------------------ UV checks
def uv_report(obs, tex, pad_px, out_png):
    """Texel density per material + UV islands too close together (padding) at the given atlas size."""
    res = 1024
    scale = res / tex
    rpad = max(1, int(round(pad_px * scale)))
    sheets = {}          # texture sheet -> (island_map, overlap counter); materials sharing one image share a sheet
    distort = []         # (texel density ratio sqrt(uv/3d), uv winding sign, island, 3d area) per face (UV distortion check)
    def sheet_of(mat):
        if mat is None:
            return "(none)"
        if mat.use_nodes:
            for n in mat.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image is not None:
                    for l in n.outputs[0].links:
                        if l.to_socket.name == "Base Color":
                            return n.image.name
        return mat.name
    dens = {}
    out_of_range = 0
    gid = 0
    for ob in obs:
        me = ob.data
        if not me.uv_layers:
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.transform(ob.matrix_world)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        uvl = bm.loops.layers.uv.active
        # UV islands: faces joined across edges whose two loops share UVs on both sides
        parent = list(range(len(bm.faces)))

        def find(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a

        bm.faces.ensure_lookup_table()
        for e in bm.edges:
            lf = e.link_faces
            if len(lf) != 2:
                continue
            f0, f1 = lf
            def uv_at(f, v):
                for l in f.loops:
                    if l.vert == v:
                        return l[uvl].uv
            ok = all((uv_at(f0, v) - uv_at(f1, v)).length < 1e-5 for v in e.verts)
            if ok:
                a, b = find(f0.index), find(f1.index)
                if a != b:
                    parent[b] = a
        ids = {}
        for f in bm.faces:
            r = find(f.index)
            if r not in ids:
                ids[r] = gid
                gid += 1
            isl = ids[r]
            uvs = [l[uvl].uv.copy() for l in f.loops]
            if any(u.x < -1e-4 or u.x > 1.0001 or u.y < -1e-4 or u.y > 1.0001 for u in uvs):
                out_of_range += 1
            a3 = f.calc_area()
            cr = (uvs[1] - uvs[0]).cross(uvs[2] - uvs[0])
            a2 = abs(cr) * 0.5
            if a3 > 1e-10:
                distort.append((math.sqrt(a2 / a3), 1 if cr > 0 else (-1 if cr < 0 else 0), isl, a3))
            mat = me.materials[f.material_index] if me.materials and f.material_index < len(me.materials) else None
            mname = mat.name if mat else "(none)"
            skey = sheet_of(mat)
            if skey not in sheets:
                sheets[skey] = (np.full((res, res), -1, np.int32), np.zeros((res, res), np.int32))
            island_map, over = sheets[skey]
            d = dens.setdefault(mname, [0.0, 0.0])
            d[0] += a3
            d[1] += a2
            # rasterize the triangle
            P = np.array([[u.x * res, (1 - u.y) * res] for u in uvs])
            x0, y0 = np.floor(P.min(0)).astype(int)
            x1, y1 = np.ceil(P.max(0)).astype(int)
            x0, y0 = max(x0, 0), max(y0, 0)
            x1, y1 = min(x1, res - 1), min(y1, res - 1)
            if x1 < x0 or y1 < y0:
                continue
            xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = P
            den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(den) < 1e-12:
                continue
            w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / den
            w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / den
            m = (w0 >= -0.01) & (w1 >= -0.01) & (1 - w0 - w1 >= -0.01)
            sub = island_map[y0:y1 + 1, x0:x1 + 1]
            o = over[y0:y1 + 1, x0:x1 + 1]
            clash = m & (sub >= 0) & (sub != isl)
            o[clash] += 1
            sub[m] = isl
        bm.free()
    # padding: a covered pixel with a DIFFERENT island within rpad px (per texture sheet)
    rng = np.random.default_rng(7)
    pal = rng.uniform(0.25, 0.9, (max(gid, 1), 3))
    tiles, per_sheet, cov_all, viol_all, over_all = [], {}, [], 0, 0
    for skey, (island_map, over) in sheets.items():
        viol = np.zeros((res, res), bool)
        cov = island_map >= 0
        for dy in range(-rpad, rpad + 1):
            for dx in range(-rpad, rpad + 1):
                if dx == 0 and dy == 0:
                    continue
                sh = np.roll(np.roll(island_map, dy, 0), dx, 1)
                viol |= cov & (sh >= 0) & (sh != island_map)
        per_sheet[skey] = {"coverage": round(float(cov.mean()), 3), "overlap_px_1024": int((over > 0).sum()),
                           "padding_violation_px_1024": int(viol.sum())}
        viol_all += int(viol.sum())
        over_all += int((over > 0).sum())
        cov_all.append(float(cov.mean()))
        img = np.zeros((res, res, 4), np.float32)
        img[..., 3] = 1
        img[cov, :3] = pal[island_map[cov]]
        img[viol, :3] = (1, 0, 0)
        img[over > 0, :3] = (1, 0, 1)
        tiles.append(img)
    density = {k: round(math.sqrt(v[1] / v[0]) * tex, 1) if v[0] > 0 else None for k, v in dens.items()}
    if tiles:
        img = np.concatenate(tiles, axis=1)
        im = bpy.data.images.new("uvq", img.shape[1], img.shape[0], alpha=True)
        im.pixels.foreach_set(np.flipud(img).ravel())
        im.filepath_raw = out_png
        im.file_format = "PNG"
        im.save()
        bpy.data.images.remove(im)
    # UV DISTORTION: crushed / over-stretched faces (density far from the median) and folded faces (UV winding opposite to
    # the majority of their island). These print as dark smears in the bake (skeleton r22) and padding/overlap miss them.
    crushed = stretched = folded = 0
    if distort:
        dens_all = np.array([x[0] for x in distort])
        med = float(np.median(dens_all[dens_all > 0])) if (dens_all > 0).any() else 0.0
        if med > 0:
            crushed = int((dens_all < 0.25 * med).sum())
            stretched = int((dens_all > 4.0 * med).sum())
        maj = {}
        for _, sg, isl, ar in distort:
            maj[isl] = maj.get(isl, 0.0) + sg * ar
        folded = sum(1 for _, sg, isl, ar in distort if sg != 0 and maj.get(isl, 0) != 0 and (sg > 0) != (maj[isl] > 0))
    uv_distortion = {"faces": len(distort), "crushed_lt_quarter_median": crushed, "stretched_gt_4x_median": stretched,
                     "folded": folded, "bad_fraction": round((crushed + stretched + folded) / max(1, len(distort)), 4)}
    return {"uv_islands": gid, "faces_out_of_0_1": out_of_range, "sheets": per_sheet, "uv_distortion": uv_distortion,
            "overlap_px_1024": over_all, "padding_violation_px_1024": viol_all,
            "padding_rule_px": pad_px, "texel_density_px_per_m": density}


# ------------------------------------------------------------------------------------------------ renders
def setup_workbench(color_type):
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = color_type
    sh.single_color = (0.62, 0.55, 0.5)
    sh.show_cavity = True
    sh.cavity_type = "BOTH"
    sh.show_shadows = True
    sh.shadow_intensity = 0.35
    sh.show_specular_highlight = True
    sc.render.film_transparent = False
    try:
        sc.view_settings.view_transform = "Standard"
    except Exception:
        pass
    if not sc.world:
        sc.world = bpy.data.worlds.new("w")


def render_sheet(out_png, center, size, views, res_h, aspect=0.75):
    sc = bpy.context.scene
    W, H = int(res_h * aspect), res_h
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    sc.render.image_settings.file_format = "PNG"
    cd = bpy.data.cameras.new("qa_cam")
    cam = bpy.data.objects.new("qa_cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cd.type = "ORTHO"
    cd.ortho_scale = size * 1.05
    cd.clip_start, cd.clip_end = 0.01, 1000
    tiles = []
    for i, (yaw, pitch) in enumerate(views):
        y, p = math.radians(yaw), math.radians(pitch)
        d = Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))
        cam.location = center + d * (size * 4)
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        tmp = os.path.join(os.path.dirname(out_png), f"_t{i}.png")
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(tmp)
        tiles.append(np.array(im.pixels[:], np.float32).reshape(H, W, 4))
        bpy.data.images.remove(im)
        os.remove(tmp)
    sheet = np.concatenate(tiles, axis=1)
    im = bpy.data.images.new("sheet", sheet.shape[1], sheet.shape[0], alpha=True)
    im.pixels.foreach_set(sheet.ravel())
    im.filepath_raw = out_png
    im.file_format = "PNG"
    im.save()
    bpy.data.images.remove(im)
    bpy.data.objects.remove(cam, do_unlink=True)


def paint_floating_red(parts, floating):
    """Separate floating parts into their own red objects for the clay sheet."""
    if not floating:
        return
    red = bpy.data.materials.new("QA_FLOATING")
    red.diffuse_color = (1, 0.05, 0.05, 1)
    for fp in floating:
        ob, bm, fids = parts[fp["part"]]
        verts, polys, vmap = [], [], {}
        for fi in fids:
            poly = []
            for v in bm.faces[fi].verts:
                if v.index not in vmap:
                    vmap[v.index] = len(verts)
                    verts.append(v.co.copy())
                poly.append(vmap[v.index])
            polys.append(poly)
        c = sum(verts, Vector()) / len(verts)
        verts = [c + (v - c) * 1.004 for v in verts]          # sit just outside the original faces
        me = bpy.data.meshes.new("float_%d" % fp["part"])
        me.from_pydata(verts, [], polys)
        me.materials.append(red)
        o = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.color = (1, 0.05, 0.05, 1)


# ------------------------------------------------------------------------------------------------ main
def main():
    a = parse_args()
    t0 = time.time()
    os.makedirs(a.out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(a.glb))
    base = os.path.basename(a.glb)
    max_tris = a.max_tris or (75000 if base.startswith(("hero_", "boss_")) else 3000 if base.startswith("weapon_") else 30000)
    obs = mesh_objects()
    deps = bpy.context.evaluated_depsgraph_get()

    per_obj, per_mat, total = [], {}, 0
    for ob in obs:
        me = ob.data
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        total += n
        for lt in me.loop_triangles:
            m = me.materials[lt.material_index].name if me.materials and lt.material_index < len(me.materials) and me.materials[lt.material_index] else "(none)"
            per_mat[m] = per_mat.get(m, 0) + 1
        per_obj.append({"name": ob.name, "tris": n, "materials": [m.name for m in me.materials if m],
                        "skinned": any(md.type == "ARMATURE" for md in ob.modifiers),
                        "uv_layers": len(me.uv_layers)})

    parts, info, floating, inverted, hygiene, bms = geometry_report(obs, a.float_mm / 1000.0)

    lo = Vector((min(p["bbox_min"][0] for p in info), min(p["bbox_min"][1] for p in info), min(p["bbox_min"][2] for p in info)))
    hi = Vector((max(p["bbox_max"][0] for p in info), max(p["bbox_max"][1] for p in info), max(p["bbox_max"][2] for p in info)))
    dims = hi - lo
    arm = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    bones = [b.name for b in arm[0].data.bones] if arm else []

    uv = {} if a.no_uv else uv_report(obs, a.tex, a.pad_px, os.path.join(a.out, "uv_padding.png"))

    checks = []
    def chk(name, level, ok, detail):
        checks.append({"check": name, "result": "PASS" if ok else level, "detail": detail})
    chk("triangle budget", "FAIL", total <= max_tris, f"{total} tris (max {max_tris})")
    big = [f for f in floating if f["tris"] > 8]
    debris = [f for f in floating if f["tris"] <= 8]
    chk("floating parts", "FAIL", not big, f"{len(big)} loose part(s) of > 8 tris more than {a.float_mm} mm from everything else")
    bands = {}
    for f in debris:
        z = (f["bbox_min"][2] + f["bbox_max"][2]) / 2
        b = round(z / max(dims.z, 1e-6) * 10) / 10       # height band as a fraction of the model height
        bands[b] = bands.get(b, 0) + 1
    chk("floating debris", "WARN", not debris, f"{len(debris)} stray bit(s) of <= 8 tris; by height fraction {dict(sorted(bands.items()))}")
    chk("inverted closed parts", "FAIL", not inverted, f"{len(inverted)} closed part(s) with negative volume")
    chk("inconsistent normals", "WARN", hygiene["inconsistent_normal_edges"] == 0, f"{hygiene['inconsistent_normal_edges']} edges")
    chk("non-manifold edges", "WARN", hygiene["non_manifold_edges"] == 0, f"{hygiene['non_manifold_edges']} edges (>2 faces)")
    chk("degenerate faces", "WARN", hygiene["degenerate_faces"] == 0, f"{hygiene['degenerate_faces']}")
    if uv:
        chk("UVs inside 0-1", "WARN", uv["faces_out_of_0_1"] == 0, f"{uv['faces_out_of_0_1']} faces outside")
        chk("UV overlap", "WARN", uv["overlap_px_1024"] < 50, f"{uv['overlap_px_1024']} px @1024 (mirrored/stacked islands are OK if intended)")
        ud = uv.get("uv_distortion", {})
        chk("UV distortion", "WARN", ud.get("bad_fraction", 0) < 0.02,
            f"{ud.get('crushed_lt_quarter_median',0)} crushed / {ud.get('stretched_gt_4x_median',0)} stretched / {ud.get('folded',0)} folded of {ud.get('faces',0)} faces (smears in the bake; hair-card sheets can be intentional)")
        chk("UV padding", "WARN", uv["padding_violation_px_1024"] < 200,
            f"{uv['padding_violation_px_1024']} px @1024 closer than {a.pad_px}px @{a.tex} (mip bleed → halos)")

    if not a.no_render:
        has_tex = any(n.type == "TEX_IMAGE" for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes)
        center = (lo + hi) * 0.5
        size = max(dims.z, dims.x, dims.y)
        views = [(0, 0), (90, 0), (180, 0), (270, 0), (35, 12)]
        setup_workbench("TEXTURE" if has_tex else "MATERIAL")
        render_sheet(os.path.join(a.out, "sheet_tex.png"), center, size, views, a.res)
        paint_floating_red(parts, floating)
        setup_workbench("OBJECT" if floating else "SINGLE")
        if floating:
            for ob in obs:
                ob.color = (0.62, 0.55, 0.5, 1)
        render_sheet(os.path.join(a.out, "sheet_clay.png"), center, size, views, a.res)
        if dims.z > 1.0:      # characters: head close-up
            hc = Vector((center.x, center.y, hi.z - dims.z * 0.11))
            setup_workbench("TEXTURE" if has_tex else "MATERIAL")
            render_sheet(os.path.join(a.out, "sheet_head.png"), hc, dims.z * 0.24, [(0, 0), (35, 5), (90, 0), (180, 0)], a.res, aspect=0.9)

    worst = "FAIL" if any(c["result"] == "FAIL" for c in checks) else "WARN" if any(c["result"] == "WARN" for c in checks) else "PASS"
    report = {
        "glb": a.glb, "result": worst, "seconds": round(time.time() - t0, 1),
        "total_tris": total, "max_tris": max_tris, "dimensions_m": [round(x, 3) for x in dims],
        "height_m": round(dims.z, 3), "objects": per_obj, "tris_per_material": dict(sorted(per_mat.items(), key=lambda kv: -kv[1])),
        "loose_parts": len(info), "floating_parts": [f for f in floating if f["tris"] > 8], "floating_debris_count": sum(1 for f in floating if f["tris"] <= 8), "floating_debris_sample": [f for f in floating if f["tris"] <= 8][:20], "inverted_closed_parts": inverted, "hygiene": hygiene,
        "uv": uv, "bones": bones, "checks": checks,
        "largest_parts": sorted(info, key=lambda p: -p["tris"])[:12],
    }
    with open(os.path.join(a.out, "qa.json"), "w") as f:
        json.dump(report, f, indent=1)
    print("[kca-qa] %s  %s  tris %d/%d  parts %d  floating %d  inverted %d  -> %s" % (
        worst, base, total, max_tris, len(info), len(floating), len(inverted), a.out))
    for c in checks:
        print("[kca-qa]   %-5s %-22s %s" % (c["result"], c["check"], c["detail"]))
    return worst


sys.exit(1 if main() == "FAIL" else 0)
