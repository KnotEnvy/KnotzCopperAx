# Stage 4 r33 structural supplement — builder

Entry: `blender/build_env_stage4_r33_structure.py` → `env_stage4_r33_structure.glb` (live copy
`public/assets/models/env_stage4_r33_structure.glb`, loaded by `src/levels/stages/stage4/kit.js` beside the donor kit).

Nine complete replacement modules — `wall, wall_door, tower, tower_spire, gatehouse, wall_lo, tower_lo, tower_spire_lo,
gatehouse_lo` — with mixed short/medium/long coursed ashlar (0.60 / 1.08 / 1.80 m length families, selected taller
bonds and quoins, staggered joints) over one continuous recessed mortar bed. Exact donor module frames and glTF bounds
(max delta 0 m), donor RGBA masks (0 stone, .25 iron, .5 wood, .75 slate), one primitive per module, no materials or
textures. Every other module (serpent statue, gargoyle, sigil, brazier, door leaves, portcullis) still comes from the
donor `env_stage4_kit.glb`, built by `blender/build_env_stage4_kit.py` — both untouched.

## Files

| file | sha256 | role |
|---|---|---|
| `../build_env_stage4_r33_structure.py` | see git | entry: args, guards, hygiene, envelope fit, Low variants, export |
| `kit_fork.py` | `ef716db9…` | fork of the donor builder (`blender/build_env_stage4_kit.py` sha256 `7366cc01ce2bf770cf857eedc4c657be0c99dab9b5ffdcbbb7f37e800a45994f`, CRLF kept) |
| `masonry.py` | `75b2f6ba42097d874aaab55629ef6d8ab924be64160a0c28592f09ed76e791fa` | `CONFIG` (seeds wall 3, wall_door 4, tower 5, tower_spire 6, gatehouse 9; length families; budgets; palette) + ashlar makers |
| `donor-stats.json` | `5daa0301354da6a001a84bed7dba11208fe0880e7685466998cf0b60c17c68c9` | donor per-module glTF bounds (frozen at r33) for the envelope fit |

Read-only dependencies: the shared `blender/lib` (meshutil, pipeline, preview) and, for `--sheets` only, the donor GLB
`public/assets/models/env_stage4_kit.glb` sha256 `d00e4884f20282fe182fc311f9802ad96b7994972f67621d3c3044950a1e3eb6`
(asserted before import).

## Released artifact (r33 first build, Sol 6.1)

- `env_stage4_r33_structure.glb` sha256 `08fe6cb2065061e18bdc88c2e72fb5e5b9d99b12da9f8e244a3771bfd5c89e1b`, 8 238 796 B.
- Triangles: wall 10 738, wall_door 10 948, tower 22 986, tower_spire 26 798, gatehouse 26 656, wall_lo 1 690,
  tower_lo 2 464, tower_spire_lo 3 724, gatehouse_lo 4 446 — 110 450 total vs 121 153 donor for the same nine modules.
- `tools/validate-glb.mjs --kind prop --tris 121153`: ok. Raw `qa_model.py`: WARN, 0 FAIL — 0 floating parts / debris /
  inverted / inconsistent / degenerate; 3 non-manifold edges where the rear backing and walkway boxes meet (wall,
  wall_door, wall_lo; explained, not hidden). No `clean_form` / SDF call (asserted), no discarded face island.
- The release was exported ONCE from Sol's scratch copy of this code
  (`progress/tmp/env-r33-stage4-kit/build_candidate.py`, release command and script hashes in
  `progress/tmp/env-r33-stage4-kit/release/provenance.json`); it is byte-identical to that build's preview 4.
- This folder is the r33 integration's rehome of that code: only paths, output guards and the docstring changed
  (`kit_fork.py`: `HERE`/`OUT` lines; entry: `BLENDER`/`PKG`/`ROOT`, default `--out`, `--publish`, donor hash check).
  `CONFIG` equals the release provenance `seed_config` exactly. No second release export was made for the rehome.

## Released artifact (r33 single board-driven fix, Fable 5.1)

- Current supplement SHA256 `271dbf6f39c1debd7bb33305ffff134276bb990f548f2d1d3ae9b15bd8706694`, 8,815,068 bytes.
- High triangles: wall 10,162; wall_door 10,236; tower 22,022; tower_spire 25,796; gatehouse 25,528.
  Four Low payloads are byte-identical to the first build: 1,690 / 2,464 / 3,724 / 4,446 triangles.
  Total 106,068, below the 121,153 cap; each High module meets 105% of donor, Low stays within donor.
- Final `masonry.py` is the exact accepted Fable recipe: deterministic per-module secondary RNG, shallow broken
  face planes, selected arris/corner loss, darker stone families and joint beds. No new sculpture or retained donor
  payload changes. The close faces remain angular; this is not a claim of smooth natural-stone realism.
- The versioned entry imports only `masonry`, retains its original output guards, and records the current and first
  release hashes plus fix statistics. No scratch path or parity-switch dependency. `kit_fork.py`, `donor-stats.json`,
  the original donor builder, and the donor GLB are unchanged.
- The exact rehomed entry and recipe passed a CPU wrapper **preview-only** reproduction: byte-for-byte release SHA
  `271dbf6f…`. This integration made zero release exports. The one fix release export and its validator/package/nine
  module QA are reused by exact asset hash: package WARN (three inherited rear intersections), no FAIL, no floating
  parts/debris/inverted/inconsistent/degenerate faces, no designed island deletion.
- Full integration provenance and raw evidence: `progress/tmp/env-r33-stage4-fix-integration/release/`;
  `model-qa-provenance.json` records the original QA hashes and reproduction result. Accepted source/render changes
  and performance are documented in `docs/notes/stage4-env.md`.

## Reproduce (CPU, no bake, through the wrapper only)

```sh
N=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node
KCA_CYCLES_DEVICE=CPU "$N" tools/blender-run.mjs --owner <you> --mem-mb 3500 -- -b --factory-startup \
  --python-exit-code 1 -P blender/build_env_stage4_r33_structure.py -- --preview
# → progress/tmp/env_stage4_r33_structure/preview.glb (+ .build.json with sha256); expected sha256 271dbf6f… (the
#   release was byte-identical to its preview). --sheets adds donor/candidate vertex, clay and close Workbench sheets.
"$N" tools/validate-glb.mjs progress/tmp/env_stage4_r33_structure/preview.glb --kind prop --tris 121153 --json
```

Modes: `--preview | --fast | --release` (exactly one); `--only wall,tower,...` limits the modules; `--out <path>` must
stay in the repository; anything under `public/` needs `--publish`; the donor kit path is always refused; `--release`
refuses to overwrite an existing file. A future rebuild for release must still pass validate-glb and raw qa_model.py,
and goes live only through a gated release (backups, matched captures, perf A/B).
