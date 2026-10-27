# Build-script rules (Blender 5.2.1, `-b --factory-startup`)

## Structure
- One script per asset: `blender/build_<kind>_<id>.py` (+ `blender/<id>_<part>.py` helpers if it grows). Existing builders
  (build_hero_brann.py, build_hero_seraphine.py + seraphine_hair_cards.py / seraphine_scalp_flow.py, build_boss_brutes.py
  + build_boss_brute_forms.py) are the patterns to follow. Continue in the previous builder's layout.
- A single `CONFIG` (or the existing `STYLE`/`PAL`/`MANE` dicts) at the top holds every tuneable: proportions, part sizes,
  colours (linear RGB + target L*), roughness, per-part triangle budgets, seeds. QA fixes are CONFIG diffs.
- One function per part: `def build_<part>(cfg, parent_or_body) -> bpy.types.Object` (or a bmesh/numpy mesh). It
  doesn't touch other parts. Join or skin at the end in one place.
- Modes: `--preview <view>` (clay/Workbench, seconds), `--fast` (low-res bake, minutes), `--release` (full bake, once),
  `--out <dir>` (write somewhere other than public/ while iterating), `--no-weapon` etc. Print a
  `[<asset>] stage X done in Ns` line per stage so blender-run's watchdog sees progress.
- Deterministic: seed every random (`random.Random(cfg["seed"])`, `np.random.default_rng(seed)`). The same args give the same GLB.
- Write a report JSON (`blender/out/<asset>_report.json`): tris per part, UV fill, stretch QA, timings.

## Geometry hygiene
- Units metres; Blender Z-up while building; the glTF exporter converts to Y-up. Characters face -Y in Blender (= +Z
  in glTF). Feet on Z=0, root bone at the origin.
- Apply rotation/scale before export (`transform_apply(location=False, rotation=True, scale=True)`); the validator
  checks the A-pose, origin and feet.
- Normals: recalc outward (`bmesh.ops.recalc_face_normals`). qa_model.py reports inconsistent edges and inverted
  closed parts. Smooth by angle (`bpy.ops.object.shade_smooth_by_angle(angle=…)` exists in 4.1+; mesh auto-smooth is
  gone) or set face smooth flags + custom normals. Hard-surface: BEVEL (`miter_outer='MITER_ARC'`, `harden_normals=True`,
  limit by angle) + WEIGHTED_NORMAL(keep_sharp).
- Select geometry semantically, never by index: face normal dot (`f.normal.dot(axis) > .9`), centre position
  (`f.calc_center_median()`), dihedral angle (`e.calc_face_angle()`), or a mask function over vertex positions (our
  `pipeline.lowpoly(regions=[(mask_fn, tris)])` pattern).
- Attachments: every child part touches or penetrates its parent (≥ 5 mm for buried roots); 0 floating bits.
- Triangle budget per part (blueprint), spent where the camera sees it: silhouette edges, face, hands, hair/fur tips,
  joints that deform. Flat inner areas stay cheap.

## Materials, UVs, bake
- Principled BSDF socket names (4.x/5.x): "Base Color", "Metallic", "Roughness", "Normal", "Alpha", "Emission Color",
  "Emission Strength", "Coat Weight", "Specular IOR Level".
- One 2048² atlas set (albedo / normal / ORM) per character + optionally ONE card sheet for hair/fur cards (cards may
  stack UVs on a strand texture). Pack islands with ≥ 4 px padding at 2048 and DILATE the bake (margin ≥ 8 px):
  bleed under mipmaps caused the white halos and specks on Brann.
- Colour/value blocking: ART_PIPELINE §4.1 (≥ 4 greyscale value groups; AgX desaturates, so author saturated).
- Per-material engine hints go in glTF material extras (exporter: `export_extras=True`, custom props on the material):
  `kcaRimScale` (0-1, scales the in-game rim light for that material; Brann's mane needed ~0.16).
- Cycles bake device comes from `KCA_CYCLES_DEVICE` (the wrapper sets CUDA on WSL2). CPU renders
  (`KCA_CYCLES_DEVICE=CPU`) are exempt from the GPU lock.

## Export
- `bpy.ops.export_scene.gltf(filepath=…, export_format='GLB', export_yup=True, export_apply=True, export_extras=True,
  export_animations=False)` (clips live in code). Textures: WebP (the validator accepts webp/png, power of two, ≤ 2048
  unless the brief allows more). No Draco (the game has no Draco decoder).
- Weapons: separate GLB, grip at origin, blade along +Y, empties `grip_main`, `grip_offhand`, `blade_tip` as children of
  the mesh node.
- Then `node tools/validate-glb.mjs <glb>` and qa_model.py on the exported file.

## bpy snippets
```python
import bpy, bmesh, math
from mathutils import Vector

def faces_facing(bm, axis=(0, 0, 1), thresh=0.9):
    a = Vector(axis).normalized()
    return [f for f in bm.faces if f.normal.dot(a) >= thresh]

def bevel_hard_surface(ob, width=0.01, segments=3, angle_deg=30):
    b = ob.modifiers.new("Bevel", "BEVEL")
    b.width, b.segments, b.limit_method = width, segments, "ANGLE"
    b.angle_limit = math.radians(angle_deg)
    b.miter_outer, b.harden_normals, b.use_clamp_overlap = "MITER_ARC", True, True
    w = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    w.keep_sharp = True

def set_rim_scale(mat, scale):
    mat["kcaRimScale"] = float(scale)      # exported via export_extras=True
```
