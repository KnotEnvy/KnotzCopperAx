# qa_model.py guide

Runs inside Blender on any GLB (import → analyse → render). It takes about 1 minute and ~1 GB for a 50-70k character, uses
Workbench renders (no Cycles), and needs a Blender slot through `tools/blender-run.mjs` (`--mem-mb 6000`).

## Checks (qa.json → checks[])
| check | level | meaning | typical fix |
|---|---|---|---|
| triangle budget | FAIL | total tris vs --max-tris (default from the file name: hero_/boss_ 75k, weapon_ 3k, else 30k) | per-part budgets in CONFIG |
| floating parts | FAIL | a loose part of > 8 tris whose TRUE surface distance (BVH) to all other geometry is > 3 mm (`--float-mm`) | bury roots / move the part onto its parent |
| floating debris | WARN | loose bits of ≤ 8 tris, same test; counted by height fraction | delete strays, or root fringe cards in the surface |
| inverted closed parts | FAIL | a closed (manifold) loose part with negative signed volume = normals inside out | recalc normals outward |
| inconsistent normals | WARN | manifold edges whose two faces wind opposite ways | recalc normals; check joins |
| non-manifold edges | WARN | edges with > 2 faces | clean the join / remove doubles carefully |
| degenerate faces | WARN | zero-area faces | dissolve degenerate |
| UVs inside 0-1 | WARN | faces with UVs outside the tile (fine only for intentionally tiling materials) | repack |
| UV overlap | WARN | pixels covered by two different islands on the SAME texture sheet | mirrored/stacked islands are OK on purpose (hair-card strand sheets); otherwise repack |
| UV distortion | WARN | faces whose texel density is < ¼ or > 4× the median (crushed / over-stretched) or whose UV winding is opposite to their island (folded); ≥ 2 % = WARN. These print as dark SMEARS in the bake and padding/overlap don't see them (skeleton r22: 36 % bad before repair_smear(), 1 % after) | re-unwrap the bad faces at the right density (see repair_smear in build_enemy_skeleton_team.py); hair/fur card sheets with stacked or mirrored cards trip it on purpose |
| UV padding | WARN | island pixels closer than 4 px (@ --tex) to a different island, per sheet | more margin in the pack + bake dilation (halo/speck fix) |

`uv.sheets` splits coverage, overlap and padding per texture sheet (materials sharing one Base Color image share a sheet).
Judge the BODY atlas strictly. Card/strand sheets intentionally stack UVs.
`uv.texel_density_px_per_m` is per material (whole-atlas average; the face chart should be ≥ 1.75× the body).

## Picture sheets
- `sheet_tex.png`: textured Workbench, ortho, yaw 0 / 90 / 180 / 270 / 35° 3-4 (front = from -Y = glTF +Z).
- `sheet_clay.png`: clay + cavity (form, gaps, lumps). Floating parts are separated and painted RED.
- `sheet_head.png`: characters only, top ~24 % of the height: front / 3-4 / profile / back. This is where hair, face,
  beard and pauldron problems show first.
- `uv_padding.png`: UV islands per texture sheet side by side; RED = padding violations, MAGENTA = overlaps.
Workbench is not the game: no AgX, no rim light, no stage grade. Use the sheets for FORM, gaps and texture layout, and
judge the final look in the engine (engine-checks.md).

## Semantics
- The importer's editor helper objects (collection `glTF_not_exported`, e.g. the bone-display Icosphere) are excluded.
- glTF splits vertices at UV/normal seams. The analysis welds coincident vertices (1e-7 m) in its own bmesh, so a seam is
  not a "loose part". The asset is never modified.
- A shared atlas mixes body charts, repeated fur strips and hair lanes, so the aggregate overlap/padding totals mix
  intentional and accidental cases. Read `uv.sheets` and `uv_padding.png`, and judge body charts strictly.
- Exit code: Blender exits 1 when any check FAILs (usable in scripts).

## Baselines (corrected tool, 2026-10-26)
| GLB | tris | loose parts | floating | notes |
|---|---|---|---|---|
| hero_brann (r18, shipped) | 50,934 | 1,449 | 1 part (10 tris) + 970 debris | 2 degenerate; padding 3,341 px; overlap 130k (fur strip + lanes) |
| hero_brann skill-test candidate (scratch) | 50,448 | 210 | 0 / 0 | padding 2,475 px; overlap 44k |
| hero_seraphine (r18) | 71,920 | — | 0 | 56 inconsistent-normal edges; body atlas padding 138 px; hair sheet stacks UVs (expected) |
| boss_brute_gor (r18) | 59,058 | — | 0 | 1 non-manifold edge; padding 12.6k px |
(Seraphine/Brute numbers are from the first tool version; re-run before comparing.)
"EGL Error 0x3009 EGL_BAD_MATCH" lines in the log are harmless (headless GL probing); the sheets still render.
