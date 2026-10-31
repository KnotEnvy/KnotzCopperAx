# HD r34 Stage 1 A — huts

Builder A, 2026-10-30. Scope: `blender/build_env_stage1_kit_hd.py`, owned `blender/stage1_hd_*.py` helpers, scratch `progress/tmp/hd-s1-huts/`, panels `progress/shots/hd-stage1/A/`, and this note. No `src/`, `public/`, donor, shared library, branch, index, commit, or server changes.

**PASS 2 READY — canonical handoff: `progress/tmp/hd-s1-huts/release/env_stage1_kit.hd.glb` + `.hd.json`.** 45.583 MB, 263,387 triangles; contract PASS, full house QA WARN with zero geometry failures/debris, final RTX 5070 capture 0 errors. All five fixed-box display-luma medians within ±10% of Low. Original pass 1 is preserved at `release-pass1/`. The pass-1 log below is historical; the appended Pass 2 final section supersedes it. D promotes only the canonical release pair.

## Milestone 1 — blueprint and donor contract

Read the A brief/common rules, Stage 1 HD blueprint, reference REVIEW and all seven hut/game-camera/material images, baseline notes/stills/camera JSON, donor kit and straw builders, kit/hut consumers/HUTS table, r10–r16 lookdev lessons, model-builder skill/build/QA guides, foundation §§1–3 and HD texture recipe.

Target: the existing village silhouettes become hand-built structures: broad split timber planes, visibly woven broken walls, mixed buried fieldstone footings, irregular sagging reed masses and charred openings with structural depth. No repeated tidy shingle rows, round timber tubes, cube foundations, continuous glowing outlines or brightened pigments.

### Construction and attachment table

| Part | Parent / attachment | Method | Target tris per hut |
|---|---|---|---:|
| footing | ground; posts bury into crown | 3+ scales of fractured convex stones; recessed bedding connects foundations; low moss/soot/contact AO | 4–6k |
| frame + joints | buried post roots; plates/rafters intersect posts | irregular 7–9 sided hard timber, bowed axes, split/checked end grain, pegged and wrapped joints | 8–12k |
| wall / door | frame bays; lattice intersects uprights | woven withies with gaps, thick broken daub patches, seed-specific slats/doors | 5–8k |
| roof masses | rafters and backing; overlapping rooted clumps | nonuniform staggered bundles with sagging noses and physical thickness; locally clipped destruction | 10–17k |
| straw fringe | roots intersect clump mass | 2048×1024 alpha reed sheet, curved hanging tips, weathering and discontinuous consumed-edge heat | 4–9k |
| cavity / fallen timber | recessed rafters, wall or ground contact | charred broken batten ends, diagonal inner ribs, fallen/hanging member | 2–4k |

| Hut | Identity preserved | Planned distinct read | Budget including straw |
|---|---|---|---:|
| hut_3 | half-door, wattle, right aperture | sagging tan/grey left mass, split half-door and ragged eave notch | ≤60k |
| hut_5 | gutted frame, open, wattle | exposed pegged trusses, partial woven bays, fallen rafter | ≤60k |
| hut_7 | fallen door, collapsed pitch | deep diagonal loss, hanging rafter, asymmetric rear-pitch loss | ≤60k |
| hut_11 | open, plank, two apertures | separate angular left opening and skewed right opening, broken plank gate | ≤60k |
| hut_13 | open, plank, aperture | offset bracing and grey weathered roof, broken slat field | ≤60k |
| hut_19 | half-door, wattle, aperture | lower door and distinct lattice weave, wider lower sag | ≤60k |
| hut_17 | gutted frame, open, wattle | alternate broken truss, sparse diagonal wattle remnants | ≤60k |

One 4096² opaque colour/normal atlas, one ≤2048×1024 straw colour/normal sheet. Four value groups: carbon, weathered timber, daub/mineral, straw; normalize atlas statistics against donor, never raise mean luminance. Bake surface cavity into albedo and contact occlusion into vertex colour. Two Lambert-compatible materials. Release KTX2 + meshopt without position quantization. All 15 names and RGBA `COLOR_0` retained; alpha = ember weight, opaque heat confined to red fracture pigment.

Baseline contract/bounds/hashes and extracted atlas studies: `progress/tmp/hd-s1-huts/baseline/contract.json`. Branch confirmed `hd-stages-r34`; memory available 43 GB. No clean_form/island-removal operation is permitted: script will assert zero discarded islands and preserve designed disconnected components.

At this checkpoint `&hdtry` is absent from the foundation and loader. Required fallback is matched Blender renders using baseline camera pitch (3.9→1.6 over 13.8 m), hut yaw and a shared dusk light; each centrepiece fills about 60% of height. Integration/whole-stage highgate and lowproof remain D's release duties; no public release by A.

## Milestone 2 — first build and preview correction

First preview completed through the wrapper: 173,925 aggregate triangles, 15 meshes, two materials. Per-hut opaque geometry 12–29k and fringe 1.8–2.8k, comfortably within budget. Original height-derived surface normal/cavity bakes are capped against donor tile mean and p95, both lower than donor. New geometry and anchors export in about five seconds; CPU renders about one minute. Zero designed islands/vertices discarded is asserted before every mesh export.

Rejected the first comparison as evidence: Blender's imported donor material multiplies `COLOR_0` heat alpha into opacity, hiding its straw; simply multiplying RGB again would also bias the comparison. Corrected by rebuilding the donor-only rendering shader from its original colour/normal images with **one** RGB vertex multiply and texture-only alpha. The exported donor files remain untouched. Corrected imported mesh datablock naming so both nodes and mesh names exactly match the Low contract.

First form review: roof masses read too much as scalloped cut shingles. Refined clump length/overlap, drooped the solid toes, extended alpha fibres over almost the entire bundle and beyond its end, and repaired end-wall UV projection. Added a deterministic four-ray hemisphere contact bake into opaque RGB (radius 0.48 m), preserving alpha heat. Second fast preview is running; no release build yet.

## Next checkpoint

Build the first geometry preview; render donor/candidate for huts 3, 5, 7 and 11 before the single release build. Record actual per-mesh triangles, atlas statistics and all gate evidence here.

## Milestone 3 — engine path available; rejected molded roof

Foundation landed `&hdtry` and tier-matched Stage 1 sidecars during this build. Tested `preview4/env_stage1_kit.hd.glb` through the real tier, without any source/public edits. `engine-preview4-hd/report.json`: RTX 5070, **0 page errors, 0 console errors**, kit status **hd**, correct candidate URL, 25.69 MB. Engine Low comparison is `engine-low/`, same camera fixtures and fixed warm time. The four GLTFLoader POSITION-bounds warnings are being compared with the Low control before attribution.

Preview4: 251,032 aggregate tris. True convex fractured/chipped footing stones replaced the simpler ring solids. Transparent reed-sheet mean and p95 capped to donor's alpha-weighted values, rather than leaving the HD reeds artificially dark.

**Rejected preview4's roof**: smooth broad bundle faces read like molded hair in-engine, and the opaque consumed-edge walls made a wide orange line. Corrective preview5 recesses the solid clump masses, retains the donor's better irregular clipped/fibre-card construction (read-only import of `stage1_straw.roof`), and removes all opaque roof-edge heat; only split timber fracture faces and sparse straw tips retain ember alpha. New framework/wall/stone geometry, physical roof thickness and freshly derived contours/anchors remain HD.

First aggregate `qa_model.py` run on preview4 exited via SIGTERM at 2.7 minutes before a result; no QA pass is claimed. The job had ~0.8 GB RSS and was doing geometry analysis. Retry the final equivalent after corrective preview; no preview QA process remains.

Preview5 contract audit **PASS**, saved in `preview5/contract-audit.json`: all 15 mesh/node names, two materials/maps/normals, RGBA, heat restricted to warm timber end grain, exact Low node transforms, opaque bounds within 1e-5 m, retained sidecar identity/keys, flames exactly on new rim samples, smoke above consumed geometry, all triangle limits, zero discarded components, all four donor/script hashes unchanged. Fringe bounds intentionally change with the new sag/tips; their measured deltas are included, and remain inside a 0.75 m silhouette allowance around the exact opaque placement envelope.

The four POSITION warnings occur **identically in the Low engine control**, which also has zero page/console errors and the RTX 5070 renderer. They are pre-existing non-kit warnings. Geometry QA retry is detached through the sanctioned wrapper (tracked PID `qa-preview5.pid`) so the terminal ending cannot interrupt it. Its first pass skips intentionally stacked UV studies; final UV range/stacking is separately audited. A final release-equivalent QA report is still required.

## Milestone 4 — physical reed roots, bounded QA acceleration

Preview5 engine review removed the molded read and broad opaque heat, but exposed some solid toes below the fibres. Preview6 shortens those internal masses to 56% length and seats each reed-card root into the solid bed with a buried alpha root face. Geometry/anchor/frame/immutable-file audit still **PASS**. Preview6 has **249,113 triangles** (exact final totals to be recorded after QA); all huts remain under 60k.

Stopped the now-obsolete preview5 QA wrapper by its recorded PID, verified both wrapper and Blender exited. Aggregate stock floating analysis is quadratic in this kit's intentional components (it reconstructs the full 250k-triangle complement repeatedly). Added owned `blender/stage1_hd_qa.py`: it loads the unchanged house `qa_model.py` functions and prunes complement-BVH candidates only when their bounding-box distance is already >3 mm. This preserves **all overlap/contact/floating decisions**, components, and thresholds; it suppresses no check. Full UV analysis and the standard sheets are enabled again. Optimization statistics are saved beside `qa.json`. No shared QA script was changed.

## Milestone 5 — QA found four millimetre gaps; repair before release

Preview6 full house QA completed in 4.7 minutes. PASS: triangle budget, **zero inverted islands, zero inconsistent edges, zero non-manifold edges, zero degenerate faces, every UV inside 0–1**. FAIL: four tiny cut fragments (12/12/20/9 tris; gaps 4.5–11.9 mm); WARN: 30 tiny card/bark bits, plus the intended stacked-study UV overlap/padding/density warnings. Viewed the clay, texture and UV sheets. Aggregate sheets superimpose the 15 contracted local-origin meshes, so the individual engine/Blender gates judge forms.

Repair preserves every component: `seat_small_fragments` translates only small ≤40-triangle fragments by ≤35 mm into the nearest surface of **their own hut**, with a 1 mm penetration; no deletion or largest-island choice. Reprojects affected rim samples to the actual reed surface before deriving anchors. Added full-height gable/panel UV projection to eliminate the previous upper-gable clamp. Corrective preview7 precedes the ONE release build. No failed preview is being treated as a pass.

Preview7 reduced the QA failures to one tiny 12-triangle far-pitch wafer and six 2-triangle tips. Preview9 freezes all rendered triangles before contact seating, with an assert that triangle count is unchanged, to keep authoring/QA triangulation consistent. The remaining wafer was in the collapsed far-pitch loss and about 12 cm from its own roof's nearest vertex; the 11.9 mm aggregate QA distance was to another kit hut superimposed at its local origin. Tiny closed wafer fragments now have a bounded **18 cm** seating allowance; normal chips remain capped at 35 mm, and actual translations are logged. One orchestration mistake briefly overlapped the superseded preview8 CPU QA with preview9. Attempted to stop **only owned wrapper PID 1704963**; it had already exited, and the process audit confirmed only preview9 remained. No machine-wide cap was exceeded. Subsequent jobs wait for confirmed completion.

## Milestone 6 — ONE release started

Final release build started only after preview9 QA exited. It uses the corrected wafer allowance, frozen triangles, full-height panel UVs and all preserved islands. Release atlas 4096² + straw 2048×1024, all original procedural height/cavity studies. Final raw/decoded QA, UASTC+zstd + unquantized meshopt encoding, and release engine/gate panels follow. No earlier fast output is the handoff.

ONE release build completed in 125 s, peak 2.4 GB RSS. `fast:false`; 249,113 total triangles, including 402 unchanged scatter-rock triangles. The last hut7 wafer was seated **119.69 mm** into its own roof; all other ordinary chip/tip translations stay around ≤25.3 mm, no islands/vertices removed. Raw release contract and legacy prop validator **PASS** (15 nodes/meshes, two materials, four power-of-two images, finite RGBA and correct anchors). Authoring PNG GLB is 78.45 MB; this is **not** the shipping file. Shipping KTX2/meshopt encoding is in progress.

Final atlas mean / donor mean, by study (same sampled encoding): straw bed 0.2867 / 0.2987; timber 0.1167 / 0.1269; daub 0.4144 / 0.4387; stone 0.3386 / 0.3535. Every HD p95 is also below donor. Original alpha straw's masked mean/p95 cap is applied separately. No albedo was lifted above the donor to win contrast.

Viewed release Blender gates: seed3 has a more layered cavity and continuous fractured footing; seed5 gains pegged split/hewn structure, bearing/fallen members and woven panels; seed7 retains the pronounced diagonal pitch loss with visible trusses; seed11 retains two separated openings and its broken plank gate. Fixed-light stage-pitch Low/HD panels: `progress/shots/hd-stage1/A/blender-panels/hut_{3,5,7,11}-low-vs-hd.png`. All four retained as improvements; no whole hut uses the donor fallback. The donor's original procedural fibre-card construction remains intentionally reused read-only, over the new opaque masses and new surface sheets.

## Milestone 7 — shipping codec and final checks

Shipping GLB is now **47,605,956 bytes (47.61 MB / 45.40 MiB)**, below 60 MB. Four embedded KTX2 studies, all **UASTC+zstd** with mips: two 4096² + two 2048×1024. Surface colour is sRGB, normals linear. Geometry is meshopt `-cc -noq -kn -km -ke -kv`; every POSITION is FLOAT, every COLOR_0 is RGBA, all 15 mesh and node names preserved. Foundation updated `ktx2glb.mjs` during the session to perform meshopt + hdcheck automatically; no second meshopt pass was applied. An owned JSON-only pass restores mesh names (gltfpack retains node names but drops mesh labels) and extracts the same embedded KTX2 files for review.

`hdcheck` on the actual shipping file **PASS**. Its material-name WARN is intentional: the two HD materials have new names, while Stage 1 chooses by `hut_/straw_` node prefix and never looks materials up by name. No moved/missing nodes or lost attributes. Legacy `validate-glb` assumes PNG and uncompressed buffers, so it is run on the **losslessly engine-decoded shipping geometry** with source PNG studies restored for Blender, plus raw-source validation. No geometry simplification, quantization or part filtering occurs in that companion. KTX2 optical quality is assessed on the actual compressed file in-engine.

Final full house QA is running on `release/env_stage1_kit.qa.glb` (decoded directly from the shipping file by the engine's MeshoptDecoder). Contract audit and legacy prop validator on that decoded release both PASS. Final engine capture loads `release/env_stage1_kit.hd.glb` + `.hd.json` through `&hdtry` with the real tier. Every remaining gate/report is recorded below when complete.

## FINAL — canonical result and handoff

**DONE for A's scope. No `src/` or `public/` writes; no commit/push/branch change; server untouched. D promotes the two release files and runs the combined-stage highgate/lowproof.**

| Hut | Opaque triangles | Straw triangles | Combined | Final method / identity |
|---|---:|---:|---:|---|
| hut_3 | 35,554 | 8,531 | 44,085 | irregular solid reed roots + torn fibres; right aperture; split half-door; pegged timber; fractured footings |
| hut_5 | 19,141 | 0 | 19,141 | gutted hewn frame, woven bays, broken/hanging members, fallen bearing rafter |
| hut_7 | 32,707 | 5,462 | 38,169 | diagonal front collapse and far-pitch loss; open truss depth; fallen door |
| hut_11 | 33,176 | 9,353 | 42,529 | two separate holes, broken plank gate and distinct low/right notch |
| hut_13 | 36,464 | 9,491 | 45,955 | weathered aperture roof, broken plank field and offset bracing |
| hut_19 | 31,690 | 8,927 | 40,617 | distinct lower half-door / weave / eave lengths and broad ragged aperture |
| hut_17 | 18,215 | 0 | 18,215 | alternate gutted-post loss, sparse woven remnants and opposite fallen-member arrangement |
| stone_0 / 1 / 2 | 132 / 138 / 132 | — | 402 | donor scatter geometry retained in the common atlas, same bounds/frame |

Huts incl. straw **248,711**; kit **249,113**. Every hut ≤60k, stones ≤1.5k, total huts ≤420k. Every designed island retained. No whole-hut donor fallback.

### Final gate evidence

- Shipping container: `release/hdcheck.json` **PASS**; 15 Low nodes present, zero moved, zero lost attributes, FLOAT positions, RGBA COLOR_0, KTX2 UASTC+zstd/mips at 4096² / 2048×1024, correct colour transfers, two materials. `release/contract-audit-final.json` joins the actual-file container check with decoded numeric frame/bounds/anchor/immutable-file checks and shipping hashes.
- House QA: `progress/tmp/hd-s1-huts/qa-release/qa.json`, **WARN, no FAIL**, 343.4 s. **0 floating parts >8 tris; 0 inverted islands; 0 inconsistent normals; 0 non-manifold edges; 0 degenerate faces; 0 out-of-range UV faces.** Viewed `sheet_tex.png`, `sheet_clay.png`, `sheet_head.png`, `uv_padding.png`.
- `validate-glb --kind prop --tris 424500 --tex 4096`: **PASS** on the engine-decoded shipping geometry (`release/validate-release-decoded.json`); original PNG export passes too. `release/codec-audit.json` records the exact decoding provenance. Blender/legacy validator do not natively consume this meshopt/KTX2 container; actual KTX2 optical quality was checked in the game.
- Final real-engine capture: `progress/shots/hd-stage1/A/engine-release-hd/report.json`, `ok:true`, **RTX 5070**, **0 page errors / 0 console errors / 0 game errors**, 7 checked views, zero striped/black readbacks. Every `views.json` entry proves **status hd**, correct `release/env_stage1_kit.hd.glb` URL. Three stage cameras match baseline camera JSON; four close-ups keep the stage pitch/yaw and target about 60% height.
- Centrepiece panels inspected and retained: `progress/shots/hd-stage1/A/panels/hut_{3,5,7,11}-close-low-vs-hd.png`. Stage comparisons: `panels/s{0,1,2}-low-vs-hd.png`. Isolated fixed-light equivalents: `blender-panels/hut_{3,5,7,11}-low-vs-hd.png`. Live environment work can drift outside this owned kit; the fixed-light panels isolate its forms.

### Every warning / known limit

1. **Six floating debris WARNs:** six **2-triangle** straw cut-thickness / torn-end faces on straw_11 and straw_13, 3.3–19.9 mm from another surface. They are small consumed-edge skin fragments from the clipped fibre method, preserved rather than silently deleted. No structural/large floating part remains. This is a retained minor attachment limit, not claimed as a clean debris PASS; see the exact boxes/gaps in `qa.json`.
2. **UV overlap (1,989,476 px @1024):** deliberate reuse of four surface studies and one layered alpha sheet across every log/stone/sheaf/hut. They are not a unique packed character bake. The pink UV image is expected for this design.
3. **UV density / mirrored projection (19.92% face-count outliers; 3,530 folded/mirrored triangles):** tiny caps, rope bands, projected mineral faces and fibre cards intentionally use different density/orientation from broad wall fields. Surface studies are authored before reuse. Full-height gable projection was repaired; close-ups were inspected for smears. This remains the generic mixed-study density WARN, not a claim of uniform texel density.
4. **UV padding (94,402 px @1024):** generic inter-island padding measures the overlapping reused charts. The actual four atlas quadrants have 0.014 normalized inset (about **57 px at 4K**) and alpha cards share the same strand image, so these are not unpadded unique bake charts. No white fringe halos observed in the engine.
5. **hdcheck material-name WARN:** HD material names differ; Stage 1 uses mesh/node prefixes and map/normalMap, so no lookup contract is lost. Lambert-compatible, no ORM or Standard branch required.
6. **Four engine POSITION warnings:** identical in the Low control and release; pre-existing non-kit assets. Zero page/console errors on both. Headless QA's EGL_BAD_MATCH probe messages are the benign case documented by the house QA guide; sheets rendered successfully.

Timber/roof dark values intentionally stay below donor; some fine bark/lashing detail is subdued in dusk. Independent art-board judgement and the combined native-1440p performance gate belong to D. No claim that this isolated asset capture proves whole-stage performance or all-stage Low pixel parity.

### Durable reproduction

Owned source files: `blender/build_env_stage1_kit_hd.py`, `stage1_hd_mesh.py`, `stage1_hd_surfaces.py`, `stage1_hd_audit.py`, `stage1_hd_qa.py`, `stage1_hd_codec.py`. The builder now regenerates missing donor baseline studies/contract under its scratch folder and `--release` runs KTX2/meshopt + name restoration automatically. `--fast` writes a PNG candidate at the `.hd.glb` test name; `--no-codec` is available for authoring-only release diagnostics. Export/bootstrap wiring was added after the single bake without altering geometry; durable finish/decode helpers were tested **byte-identical** to the validated shipping GLB/JSON and QA companion. No second release bake or texture encode was run.

```sh
S1_NODE=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node
# A new build round: ONE release through the wrapper; all output remains scratch.
KCA_CYCLES_DEVICE=CPU "$S1_NODE" tools/blender-run.mjs --what 'HD huts release' --owner hd-r34-A --mem-mb 8500 -- -b --factory-startup --python-exit-code 1 -t 10 -P blender/build_env_stage1_kit_hd.py -- --release
python3 blender/stage1_hd_codec.py --decode progress/tmp/hd-s1-huts/release/env_stage1_kit.hd.glb --png-source progress/tmp/hd-s1-huts/release/env_stage1_kit.png.glb --out progress/tmp/hd-s1-huts/release/env_stage1_kit.qa.glb
KCA_CYCLES_DEVICE=CPU "$S1_NODE" tools/blender-run.mjs --what 'HD huts QA' --owner hd-r34-A --mem-mb 6500 -- -b --factory-startup --python-exit-code 1 -t 8 -P blender/stage1_hd_qa.py -- --glb progress/tmp/hd-s1-huts/release/env_stage1_kit.qa.glb --meta progress/tmp/hd-s1-huts/release/env_stage1_kit.hd.json --out progress/tmp/hd-s1-huts/qa-release --max-tris 424500 --tex 4096 --res 600
"$S1_NODE" tools/validate-glb.mjs progress/tmp/hd-s1-huts/release/env_stage1_kit.qa.glb --kind prop --tris 424500 --tex 4096
"$S1_NODE" tools/hd/hdcheck.mjs progress/tmp/hd-s1-huts/release/env_stage1_kit.hd.glb --low public/assets/models/env_stage1_kit.glb --id env_stage1_kit --stage 1
```

Game test switch: `&hdtry=env_stage1_kit%2Bjson%3D%2Fprogress%2Ftmp%2Fhd-s1-huts%2Frelease%2Fenv_stage1_kit.hd.glb` on High. Canonical A capture scenario is `progress/tmp/hd-s1-huts/views.mjs`; it includes all three baseline cameras and four close-up rays. Exported GLB is self-contained: D promotes **only** `env_stage1_kit.hd.glb` and `env_stage1_kit.hd.json`; PNG/QA GLBs, blend and standalone KTX2 copies are authoring/evidence artifacts.

**Integration note:** an ongoing D composition capture was observed using `preview6/` while this handoff finished. It was left untouched. That preview is superseded; combined release captures must use the canonical `release/` file and its matching sidecar.

### Checksums / hygiene

- GLB SHA256: `97408644ae3dd5cd00ad132c3906c8a5640ea601d02f4cc0bbf83e0de2fe6efd`.
- JSON SHA256: `4baa04f21dfe136b4964ea416a2f6df587f0b386886ccc4de72fde4cb0854ef2`.
- Low GLB/JSON and both donor build scripts still match the initial hashes; actual snapshot assertions are in the final contract audit. No public/_bench output was created.
- `release/process-audit.json`: **zero A-owned processes**. Other builders' captures referencing these paths are identified separately and were not stopped. All A Blender/capture/codec sessions have completed; no server started, no subagent started, no git mutation.
- References used: all seven approved hut/game-camera/material images listed by REVIEW; no reference pixels shipped, no additional refs wanted. Machine-readable handoff: `release/handoff.json`.

Final reproducibility smoke: the sanctioned Blender wrapper regenerated a missing baseline into `bootstrap-selftest/` and matched the original contract/study extraction exactly. Durable codec finalization reproduced the validated GLB and JSON byte-for-byte; durable decoding reproduced the house-QA input byte-for-byte. Source syntax/whitespace, shipping hashes, four immutable donor hashes, and zero A-owned processes rechecked after all helper work. Final stage-camera panels s0/s1/s2 also inspected; no asset fallback or kit placement fault observed.

## Pass 2 — checkpoint 1: review, preserved pass 1, construction plan

Rework brief `hd_r34_stage1_A2_huts_rework.txt` supersedes pass 1's visual acceptance. Pass 1 is preserved in `progress/tmp/hd-s1-huts/release-pass1/`, including its source scripts. New panels go only to `progress/shots/hd-stage1/A2/`. No src/public/donor/shared edits or subagents.

Reviewed the close-up rejection and three game panels, the fixed-light hut3 comparison, approved burning/gutted/alternate hut and material references. Target: tapered rounded roof shoulders opening into a flared, drooping eave; thick uneven reed courses behind the donor's approved fibre-card study. Keep the donor reed pixels/normal and pigment ladder unchanged rather than flattening their highlight distribution. Physical course undercuts create shadows. Retain hole depth, split/pegged timbers, wattle, door/damage identity and rederive all heat anchors. Foundations change to four size/shape classes, planar fractured shoulders, low slabs, buried wedges, loose leaning pieces and irregular spacing.

`stage1_hd_huts_rework.py` holds only the new roof/foundation forms. Huts remain ≤60k including straw, two Lambert-compatible materials, same 15 names/frames/RGBA and sidecar keys. Measure actual geometry pitch/eave extent after the placement fit, overlay stage-camera roof outlines, and measure same-pixel unburnt thatch boxes in-engine. All seven huts require Low/pass1/pass2 close-ups and neutral higher-exposure studio sheets; three game-camera Low/pass2 screens. Donor fallback remains mandatory for any hut that fails the visual gate. Initial memory available: 30 GB.

### Pass 2 checkpoint 2 — first fast export and rejected QA

Fast1: 263,618 tris, all 15 names/frames/colour/anchor checks PASS; max combined hut 50,452. Reused donor fibre albedo/normal study exactly (1024×512, within the permitted maximum); all opaque studies remain below donor mean/p95. Actual RTX 5070 capture loaded candidate as `hd`, no page/console/game errors. First game-camera hut3 fixed boxes gave display-luma ratios 0.981 and 1.004 vs donor; close-up probes 0.937 and 1.042. These are exploratory boxes; final per-roof boxes/report follow.

Fresh Low-geometry control loads an unchanged scratch copy of the donor through `hdtry` on **High**, keeping scene composition, stage lighting, shadow resolution and time identical to pass1/pass2. Both all-seven close-ups and the three baseline screens are captured. This isolates hut changes from other builders' HD additions. Actual Low-detail screens will also be recorded separately.

Fast1 house QA: zero inverted islands, inconsistent/non-manifold edges, degenerates, out-of-range UVs or floating debris. Rejected three >8-triangle detached parts: hut13 fallen ground timber (28.5 mm); straw13 small cut piece (3.5 mm); straw19 cut piece (8.2 mm). Fast2 roots ground debris into the hidden earth bedding, repeats contact seating in the final fitted frame, and retains every island. Also narrows the exposed ridge ends on thatched huts, recesses the solid clump toes farther behind the fringe and adds subtle ridge irregularity. Fast1 is not the release.

### Pass 2 checkpoint 3 — measured silhouette and further QA correction

Fast2 neutral studio comparisons rendered for all seven huts at the unchanged stage yaw/pitch, 60% target height, neutral grey illumination and +0.7 EV. Actual reed-plane fits recover Low's roof pitch (e.g. hut3 Low 48.88°, pass1 46.52° with 0.232m plane RMS, pass2 50.94° with 0.118m RMS); median front-eave overhang increases from 0.952m Low to 1.095m HD. Alpha-tested actual-mesh canopy overlays expose the restored flare. Full per-hut measurements are in `A2/studio-fast2/roof-measurements.json`. Gutted huts report exposed rafter rise/run and zero thatch overhang.

Fast2 contact QA still rejects three very small alpha fragments (9/18/9 tris, 4.5–21.5mm); the ground timber gap is fixed. No other geometry hygiene failures. Adding explicit narrow reed-root tabs from small clipped fringe islands into their own opaque roof, rather than relying on neighbouring alpha cards or discarding fragments. Final fixed-box luma review also identified an invalid hut11 probe crossing a flame/burnt aperture; final probes must lie in unburnt reed fields in both arms. Hut7/13 remain under value review; no visual gate is claimed yet.

### Pass 2 checkpoint 4 — explicit roots and accepted probe locations

Fast3 adds explicit narrow charred reed tabs from small clipped islands into the opaque sheaf bed, preserving all original islands/faces, and slightly increases the physical toe lift for stronger course undercuts. 263,383 total triangles before shipping codec; largest combined hut 50,408. Ground bedding roots all fallen ground debris. Fast3 contact QA and engine capture are running before the single release bake.

After viewing the annotated probe panels, fixed final probe coordinates were frozen in `a2-luma.mjs`: hut3's left unburnt field, hut7's intact right pitch (the former lower-left box crossed its consumed edge), hut11's intact upper/lower right pitch (the former upper-left box included fire), hut13/19's left unburnt fields. No brightness-threshold rejection or pixel substitution. Fast2 with these valid boxes gives median ratios: hut3 0.962; hut7 0.964; hut11 0.990; hut13 0.904; hut19 1.030. Mean ratios stay ~0.97–1.04. Initial invalid/diagnostic boxes are retained in `metrics-fast2/`, not passed off as final evidence. Actual Low-tier (detail=low) stills are being captured separately from the strict same-light donor control.

### Pass 2 checkpoint 5 — preview accepted; single release begins

Final geometry preview fast5 passes contact/hygiene QA: **zero floating parts, zero floating debris, zero inverted islands, zero inconsistent or non-manifold edges, zero degenerates**. Root tabs use boundary edges (the earlier shared-edge construction was rejected for 25 non-manifold edges). All islands retained. Kit 263,387 tris; huts stay below 60k. The baked tucked-root occlusion strengthens course separation without changing the donor's fibre images or exposed highlight pigment.

Final-preview fixed unburnt boxes: display Rec709 median / Low = hut3 0.930, hut7 0.973, hut11 0.985, hut13 0.926, hut19 1.020; mean / Low = 0.937, 0.963, 0.987, 0.996, 1.032. All pass the ±10% display-luma gate. P90–P10 contrast / Low = 1.016, 1.237, 1.033, 0.901, 1.078. Hut13's absolute pooled contrast remains ~10% below Low, although the added root undercuts improve it over the unoccluded HD preview; no universal contrast superiority is claimed. Linear-light statistics are also retained in the report (hut3/13 ~0.88–0.89 median); the explicit PNG luma gate is in encoded/display Rec709, with no filtering of dark pixels.

Builder visual gate: retain all seven. Hut3 now has a tapered pitched canopy and flared, layered eaves around a deeper structural opening; hut7 keeps its diagonal loss; hut11 keeps two separated angular holes and strengthened exposed courses; hut13/19 gain shoulder/eave curvature, more layered internal roof depths and distinct broken footings; gutted5/17 keep split/pegged frames and woven walls with fallen/buried stones/slabs. This is builder acceptance, not an independent board verdict or a claim of reference parity. No donor fallback selected. Preview evidence is diagnostic only; shipping-container recaptures and final neutral sheets follow.

ONE Pass 2 release bake/encode will overwrite `release/`; preserved pass 1 remains in `release-pass1/`. D still owns public promotion and the combined-stage lowproof/highgate.

### Pass 2 checkpoint 6 — compressed-container value gate rejected

ONE release bake/encode completed: 45,178,488 bytes, 263,387 tris, all KTX2 UASTC+zstd/mips, FLOAT positions, two Lambert materials. Raw/decoded prop validation and shipping hdcheck PASS. Full shipping-geometry QA WARN with **zero geometry failures or debris**; only intentional shared-study UV overlap/density/padding WARNs. Neutral final studio sheets use the losslessly decoded shipping geometry with source PNG studies.

**Handoff held:** actual KTX2 engine luma differs from the accepted PNG preview: fixed-box medians vs Low are 0.841/0.932/0.865/0.812/0.917. The container loads as hd and captures have zero errors, but three roofs fail the optical gate. A capture-only texture isolation probe finds the straw **colour** KTX2 causes the difference (hut3 median 0.1435 KTX2 vs 0.1592 with source PNG colour; PNG normal alone 0.1432). Geometry, normal map and pigments remain unchanged. Investigating colour orientation/mips/transfer rather than lifting albedo. The failed first shipping capture is retained as diagnostic evidence; it is not accepted final evidence.

### Pass 2 checkpoint 7 — mip repair accepted without changing the bake

Colour isolation and no-mip probes confirmed the failure is the generated alpha-colour mip chain, not geometry, normals, orientation or base pigment. The original UASTC base level decodes within ~0.54 byte MAE of the source RGBA and remains **byte-identical** in the repaired KTX2. New lower levels use linear-light 2×2 box averages (the uncompressed PNG/GPU control's filter), separately UASTC+zstd encoded. No gain multiplier, albedo lift, base texture edit, geometry edit or second Blender release bake. Owned helper `stage1_hd_hut_mips.py`; builder/codec expose an opt-in flag so the release recipe reproduces the fix without changing shared tools.

Candidate `a2-codec-mipfix` passes all five frozen display-luma probes (~0.924/0.971/0.971/0.920/1.013). Canonical release now includes this repair. Its newly decoded QA companion is **byte-identical** to the file that completed full house QA, SHA256 `b923c217ca15fe7cb38df9c23149aad8937a49c2656b68d2818d2c0a31b1a6be`; therefore every geometry/normal/UV/RGBA/source-PNG byte and all QA decisions are unchanged. Proof: `release/mip-qa-equivalence.json`, `thatch-mip-audit.json`. First rejected encoded file is preserved in `a2-codec-rejected/`; rejected engine frames moved to `A2/rejected-codec-camera/`. A fresh canonical-path engine capture is running.

### Pass 2 FINAL — canonical result and measured handoff

Shipping GLB **45,582,764 bytes / 45.583 MB**, 263,387 triangles (262,985 huts plus 402 unchanged scatter triangles), version 4 / `HD-r34-A2-pitched-thatch-fieldstone`. Two 4096² opaque studies plus two 1024×512 donor-fibre studies, all embedded UASTC+zstd/mips, unquantized meshopt. Alpha colour mips use the repaired linear-light box chain; original encoded base level SHA unchanged. No second Blender release bake.

| Hut | Opaque tris | Straw tris | Combined | Pitch Low → HD | Front overhang Low → HD |
|---|---:|---:|---:|---:|---:|
| hut_3 | 38,134 | 12,274 | 50,408 | 48.88° → 50.45° | 0.952m → 1.127m |
| hut_5 | 14,933 | 0 | 14,933 | 52.05° → 51.07° | 0.517m → 0.528m |
| hut_7 | 32,788 | 7,596 | 40,384 | 50.64° → 50.13° | 0.872m → 1.052m |
| hut_11 | 35,864 | 12,222 | 48,086 | 49.35° → 48.42° | 0.969m → 1.101m |
| hut_13 | 37,824 | 11,790 | 49,614 | 48.62° → 49.28° | 0.955m → 1.164m |
| hut_19 | 34,408 | 11,367 | 45,775 | 47.56° → 47.32° | 0.963m → 1.157m |
| hut_17 | 13,785 | 0 | 13,785 | 52.05° → 51.20° | 0.517m → 0.527m |

Pitch is the actual unburnt mid-pitch least-squares reed plane, in the final frame; overhang is the median eave-tip projection across 16 width bins. Gutted5/17 use exposed end-rafter rise/run and the 99th-percentile rafter-tip projection (there is no thatch). Full sample counts/RMS and pass1 values: `A2/studio/roof-measurements.json`. Outer scanline envelopes from actual alpha-tested triangles are in `A2/panels-release/outlines/`; inner fibre/hole edges omitted for clarity.

| Thatched hut | Display median / Low | Display mean / Low | P90–P10 contrast / Low | Linear median / Low |
|---|---:|---:|---:|---:|
| hut_3 | 0.9243 | 0.9336 | 1.0058 | 0.8714 |
| hut_7 | 0.9709 | 0.9615 | 1.2318 | 0.9427 |
| hut_11 | 0.9709 | 0.9777 | 1.0243 | 0.9057 |
| hut_13 | 0.9203 | 0.9898 | 0.8903 | 0.8756 |
| hut_19 | 1.0128 | 1.0253 | 1.0656 | 1.0182 |

**Luma basis and limit:** all pixels in frozen identical unburnt boxes on 1600×900 real-engine game cameras; Rec709 coefficients on encoded/display PNG values. No dark-pixel rejection, exposure/albedo gain or sampling-box changes after the final optical test. Linear-light values are reported separately: hut3/13 are about 12–13% below Low in linear median, despite passing the explicitly documented display-luma gate. Hut13's pooled contrast is ~11% below Low; its root undercuts improve over the unoccluded HD preview. No universal local contrast or independent art-board pass is claimed. Builder visual acceptance retains all seven for the pitched/flared canopy, deeper structural openings, split/pegged timber/wattle and varied fractured/buried/slab footings; no whole-hut donor fallback.

Final evidence index: `progress/shots/hd-stage1/A2/evidence.json`.
- Every hut: `panels-release/hut_{3,5,7,11,13,19,17}-low-pass1-pass2.png`, same stage view ray/yaw/pitch, ≈60% height; corresponding `-game-low-pass2.png` at true game distance.
- Screens0/1/2: `panels-release/s{0,1,2}-low-pass2.png` uses the unchanged donor geometry on High for identical scene/light/shadows/time. `s{0,1,2}-lowtier-pass2.png` additionally compares the actual Low detail branch with High. All references/fighters/lane/other pieces remain outside A's ownership.
- Neutral +0.7 EV studio sheets for all seven: `panels-release/hut_N-studio-low-pass1-pass2.png`. Reviewed all sheets, all stage panels, the matched close-ups and roof overlays. Blender uses losslessly decoded shipping geometry and source PNG studies; actual KTX2 appearance is verified in-engine.
- Four clean engine arms (`release`, `low-control`, `pass1`, `low-tier`): 17 views each, RTX5070, zero page/console/game errors, zero GPU events/striped/black readbacks. Every release view proves status `hd` and the canonical release URL. Four identical POSITION-bounds warnings also occur in the Low control (pre-existing non-kit assets). Source hashes held constant through final comparisons (`sourceDrift: []` in evidence/contract).

Final checks: `release/contract-audit-final.json` PASS joins actual-container hdcheck with numeric node/frame/bounds/RGBA/anchor checks, immutable donor hashes and the post-mip byte-equivalence proof. Raw and engine-decoded prop validators PASS. `a2-qa-release/qa.json` WARN, 284.9s: **0 floating parts, 0 floating debris, 0 inverted islands, 0 inconsistent edges, 0 non-manifold edges, 0 degenerates, 0 out-of-range UV faces.** House texture/clay/head/UV sheets inspected. Every designed island/vertex retained, with explicit assertions at mesh construction, triangulation, fragment seating and physical root insertion.

Every remaining WARN: shared-study UV overlap (1,886,052 px @1024); density/projection outliers (18,045 crushed / 29,895 stretched / 1,184 mirrored/folded faces of263,387); overlap-based padding (94,562 px). Deliberate reuse of four surface studies plus one alpha sheet across many components; actual atlas quadrants have0.014 inset ≈57px at4K. New tiny root tabs/caps account for some density variation; no out-of-range charts or observed white halos. hdcheck's material-name warning is unchanged and safe: the stage selects the two Lambert-compatible materials by hut/straw prefixes, with no material-name lookup. No ORM/Standard integration needed.

Low GLB/JSON and both donor scripts match the initial immutable hashes. No src/public/shared-library edits, public bench outputs, server changes, subagents, commits, pushes or branch changes. `release/process-audit.json` PASS: zero owned Blender/capture/codec processes. All requested approved references were used for forms, with no reference pixels shipped; no additional references needed. D owns public promotion, combined-stage native1440p highgate and all-stage lowproof. This asset-only validation does not claim combined-stage performance.

Durable A2 sources add `stage1_hd_huts_rework.py`, `stage1_hd_huts_review.py`, `stage1_hd_hut_mips.py` to the pass-1 owned files. Fresh release recipe is still `build_env_stage1_kit_hd.py --release --no-render` through `tools/blender-run.mjs` with `KCA_CYCLES_DEVICE=CPU`; the builder now runs the opt-in alpha-mip repair automatically after shared encoding. No shared tool was modified. `a2-views.mjs`, `a2-panels.mjs`, `a2-outlines.mjs`, `a2-luma.mjs`, `a2-finalize.mjs` reproduce the evidence and final audit in scratch.

- GLB SHA256: `1ce7e4b1c56b0a40ca6f2479e5271fde82e4f1ee0f569d8cc1a79f9a96a9f70b`.
- JSON SHA256: `6db65fceb80a14645d2ef2b4123065e81c53fbce8e1bfcb434f22cc7c9278baf`.

Machine-readable canonical handoff: `progress/tmp/hd-s1-huts/release/handoff.json`. Use only this release pair; preview and rejected-codec outputs are not promotion candidates.
