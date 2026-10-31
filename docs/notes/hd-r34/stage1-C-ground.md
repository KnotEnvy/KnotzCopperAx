# Stage 1 builder C — road and dead trees

## Checkpoint 1 — brief, references and construction plan

Read the C brief, common rules, stage blueprint, foundation contract §1–3 and texture decision, ART_PIPELINE §9,
the model-builder skill and build/QA guides, the baseline notes/cameras, all five Low ground modules, trees.js,
stage1 placements, and r14–r16 ground history. Branch is `hd-stages-r34`. No commits, pushes, source/public writes,
or subagents. Existing unrelated working-tree changes are left alone.

References inspected: ground close reference, s1 wandering-rut reference, materials board, baseline stones close
(the prohibited cells are visible). Reference pixels will never enter a shipped map.

Target read: physical broken cart troughs in dark clay, raised irregular shoulders, sparse grey ash caught at
obstacles and in trough lows; a quiet packed centre separates the actors. Split, crooked dead timber has broad flat
cross-sections, sharp branch forks, bark fissures and charred feet.

Per-screen road plan:

- s0, x -3..16: a broad old cart pair bends toward the rear verge, then diverges around a disturbed patch; two dim
  pools occupy separate low spots. A narrow single-wheel trail fades in toward the east.
- s1, x 16..36: the rear wheel track merges into a wider diagonal delivery turn, then breaks into churned mud near
  the gutted hut at x17.8; the front wheel takes a different curve. A boot path crosses toward the door; three small pools.
- s2, x 36..56: a narrower pair sweeps forward then back with one shoulder interrupted, while a single-wheel trail
  crosses and fades. Two pools and a different boot trail; no repeated stamp layout.

Mesh plan: one connected open terrain sheet, origin world zero, Blender (x,-z,height) → glTF (x,height,z), exactly
terrainH plus relief; last 0.5 m relief fades to zero. A uniform 3 cm grid across 96×6 m would require 1.28 M triangles,
which conflicts with the 400k cap. Use adaptive sampling: 2–3 cm cross-rut at trough walls, approximately 5–10 cm
along ruts, coarser quiet centre/verges/far ground. Report the actual sampling and counts rather than claiming a
uniform grid. Field maps 8192×2048, 85.33 px/m (2× Low), deterministic authored lines/clods and open cracks (no Voronoi).

Tree plan: four independent placeable near variants, 6.5–9.5 m; two far variants. Trunk/roots/limbs have overlapping
attachments, flat six-to-eight-sided sections, sharp longitudinal creases, torn split caps, sparse twigs; atlas bark
normal and per-vertex char. Each root node stays at its own trunk base. Budget ≤30k per near, ≤8k per far.

All six map channels are authored offline. The final GLB standard PBR embeds base colour (sRGB, cavity AO, no direct
light), tangent normal (linear), and ORM (R cavity AO, G roughness, B metallic=0). Height and ash/wetness masters stay
in scratch with the field audit. Release maps use KTX2 and geometry meshopt without position quantization per §9.

Scratch: `progress/tmp/hd-s1-ground/`. Release candidates will remain there for D to integrate. Evidence panels:
`progress/shots/hd-stage1/C/`. In-engine integration/Low proofs/perf belong to D; C will capture the scratch candidates
through a scenario if the opt-in testing contract is available, without editing source/public.

## Checkpoint 2 — preview build and field audit

Implemented the deterministic field author, displaced-sheet Blender builder, six-tree library builder, and two C-only
helpers. Offline Python dependencies came from the existing uv cache into the owned scratch venv (no installs into the
repository or system). Encoders already exist in foundation scratch and will be reused read-only.

Preview field: 4096×1024 (iteration only), 136,915 triangles, one connected sheet; belt relief **-7.900..+4.900 cm**;
edge vertices have exactly zero added relief. The release field will be 8192×2048 with dense rut strips. All 7 pools
are localized to trough lows (2/3/2 per screen). Top-down and 2× crop previews are in the C panel directory.
First top-down review found overly smooth shoulders; added irregular lip strength and 9,000 disconnected rut-shoulder
clods. No Voronoi, nearest-cell, or tessellated crust generation is used. The quiet centre is intentionally less busy.

Tree preview: `tree_hd_0..3` **3540 / 3540 / 3964 / 4444** tris, far **842 / 978** tris; all six node origins are zero,
all near heights are 8.5 / 7.5 / 9.5 / 6.5m. One atlas set, hard faceted faces, recessed jagged end caps and base-char
COLOR_0. Construction asserts every expected limb/root island survives, with zero discarded islands/vertices.
Inspection images include six-variant and near close views. Preview validate-glb passes on both GLBs.

Fixed two routine preview issues before release: numpy 2.5 removed 2D `np.cross` (use an explicit determinant), and
factory-empty Blender has no world (create it for inspection renders). Blender's exit code is now enforced with
`--python-exit-code 1`. Forced the named BarkTint vertex channel so glTF includes char data as COLOR_0.

No `hdtry` hook exists in foundation/source at this checkpoint. A scratch capture fixture registers the two candidate
URLs in the live page's HD loader only, clips the Low terrain in that page beneath the candidate, and substitutes the
tree geometries using the original instance transforms. This provides real HD-loader/lighting evidence without any
source/public mutation. D must implement the permanent terrain meeting and run the full release gates.

## Checkpoint 3 — full-resolution field and release candidates

Full field generated at **8192×2048 / 85.333 texels/m** (exactly 2× Low). The adaptive release mesh is **295,965 tris /
148,818 vertices**: 3 cm along the visible primary rut strips, 2.5 cm across them; 24×23 cm quiet centre sampling and
coarser far rows. The numeric field and mesh belt ranges are **-7.900..+4.900 cm**; outer-edge delta is **0.000 m**.
The port of `terrainH`/`fbm2` was compared against 401 points evaluated from the actual JS source: max error **0.0 m**.
Audit files: `field/field-audit.json` and `terrain-port-audit.json` in scratch.

Preview QA: lane PASS (including zero overlap/distortion/padding warnings); trees no FAIL, zero floating parts,
inverted parts, inconsistent edges, non-manifold edges, or degenerate faces. Bark charts deliberately share a single
procedural atlas, so overlap/padding warnings are expected. Refined UVs before release so narrow branches consume
narrower atlas strips and the circumference seam no longer wraps/folds through a random U offset.

Started the **one release build per asset** into `release-png/`, with 2048² bark maps and full lane maps. KTX2 uses
UASTC+zstd for all three maps per asset, retaining detail-critical clay colour rather than risking ETC1S blur. Final
geometry will be meshopt compressed with `-cc -noq -kn -km -ke -kv`. Only final candidates in `release/` go to D.

First engine fixture run: RTX 5070, zero page/console errors, both scratch asset statuses `hd`. Its very first view
was visibly a late-program hole and is rejected as visual evidence; later views still lacked the final close framing.
The fixture now explicitly compiles new materials and renders four zero-time settling frames. It teleports actors
with their previous positions and foot locks reset, and moves the close camera toward a foreground rut patch along
that off-axis camera ray while retaining the stage yaw/pitch/FOV/light. Clean final Low/HD paired evidence is pending.

## Checkpoint 4 — release QA and compression, testing contract update

Both PNG release exports pass validate-glb and qa_model.py (lane 295,965 tris; all trees together 17,308 tris). Lane QA
passes every check, including 0 UV overlap/distortion/padding. Trees have **0 geometry warnings/failures** and three
documented UV warnings: shared bark-strip overlap/padding is deliberate; 2,974 small radial cap/taper triangles are
below quarter median density, with **0 stretched / 0 folded**. These dark torn caps sample the same bark atlas and do
not depend on a painted unique patch. Every chart remains in 0..1. Each near/far variant remains under its own budget.

While C was running, the foundation added the real `&hdtry=id:only=/progress/tmp/...hd.glb;...` switch and upgraded
`tools/hd/ktx2glb.mjs` to include the prescribed meshopt step and hdcheck. Use this real URL contract in final evidence;
the fixture now preserves those registered entries instead of replacing them. The final KTX2 tool already runs
`gltfpack -cc -noq -kn -km -ke -kv`, so do not compress its output a second time.

Tree final (KTX2 + meshopt) is **10,630,416 bytes**; hdcheck PASS, three 2048² UASTC+zstd maps, mipmaps, float32 POSITION,
all 6 names retained. Blender does not support importing KTX2; `decode-for-qa.mjs` materializes the exact final meshopt
geometry and substitutes the PNG masters by material role for validate/Blender QA. This is geometry QA of the final
payload, with compressed-texture quality judged separately in the real engine. The decoded final tree QA also passes.

An additional PNG engine probe reproduced the initial hidden lane despite compileAsync: the program guard compiles
for the actual HDR post target and can hide a newly injected material. Final fixture follows prewarmStage's own method:
temporarily disable that guard for this visual-only page, compile in the HDR target, draw settling frames, assert the
lane is visible on the camera layer. No performance result is inferred from this fixture. Earlier two HD capture runs
are rejected, even though their reports had 0 errors and `hd` statuses. Removed the fixture's duplicate Three import.

## Checkpoint 5 — final compressed contract

Final candidates (not promoted):

- `progress/tmp/hd-s1-ground/release/env_stage1_hdx_lane.hd.glb`: **39,056,844 bytes**, SHA256
  `27b21676fc4b61f65a1ec66c6cce4f72d7e2d9eaf6c3b61555eaaab078769f73`.
- `progress/tmp/hd-s1-ground/release/env_stage1_hdx_trees.hd.glb`: **10,630,416 bytes**, SHA256
  `c975066081ea4b000321238fc5db3af899afecc97e407877437053b9a20d62c4`.
- Matching `.hd.json` sidecars beside them. Combined GLBs: **49.687260 MB decimal / 47.39 MiB**.

`final-contract-audit.json` decodes the exact shipped meshopt payload, hashes every triangle by position, and proves
all surfaces are unchanged from the PNG release, all node names/origins/scales survive, each triangle budget holds,
and the final float32 belt range remains -7.900..+4.900 cm. `validate-*-final-decoded.json` passes both assets.
Final decoded-tree qa_model has no FAIL and the same explained UV warnings. Final decoded-lane QA is queued.

**Explicit format exception:** the newly added generic hdcheck hardcodes a maximum dimension of 4096. It therefore
reports three size FAILs on the lane's 8192×2048 maps, despite this C brief explicitly authorizing that size and requiring
2× Low texel density. No other format check fails. `hdcheck-lane-brief-exception.json` records this existing authorization,
verifies all maps are exactly 8192×2048 with UASTC/zstd, correct transfer, and 14 mip levels, and confirms zero remaining
failures. Do not downsample to 4096: that would break the authored-field density requirement. D should register the
lane with `maxTexture:8192` (compressed maps already skip runtime downscaling). Trees use 2048² / 12 mip levels.

All nine C-owned read-only Low donor files/maps were SHA256-compared to HEAD and are byte-identical
(`low-owned-inputs-audit.json`). This is not the full stage×phase Low proof: D remains the sole integration/release owner.
`hdtry` final capture and corrected paired Low capture are running; both use the real GPU and no production file edits.

## Checkpoint 6 — visual gate correction in progress (lane hash above will be superseded)

The first accepted compressed capture now draws the lane correctly on all six camera views: laneVisible=true,
camera/lane layers=1, identity world matrix, guardPending=0, 148,818 vertices / 887,895 indices; both real hdtry statuses
are `hd`, RTX5070, 0 page/console errors and 0 bad readbacks. However, the native paired rut crop exposes too little
centimetre clay relief. It is kept as a material diagnostic, not accepted as the final close-up gate.

Correcting **textures only**: the normal had filtered away micro clods larger than two texels even where coarse centre
triangles could not represent them. Retain 4–15cm clods in the tangent normal, redistribute the *same average pigment
value* toward fine grit, and strengthen baked clod cavity. Do not brighten the palette. The terrain height and mesh
masters are snapshotted and will be asserted byte-identical after rerunning the deterministic author. No second Blender
release build: the validated exported geometry is retained and only its three PNG texture views are swapped before
the final KTX2 conversion. The trees are final and unchanged; the lane's current SHA is pending this correction.

Texture correction audit: field-height master and every mesh array are byte-identical. Mean linear albedo luminance
went **0.046528 → 0.046231** (slightly darker), confirming no palette/value lift. `material-refinement-audit.json`
records this. `puddle-audit.json` finds exactly seven connected wet patches, **2 / 3 / 2** by screen, 0.124–0.185m²
each; minimum surrounding roughness **0.910**, puddle minimum **0.710**, metallic remains zero.

## Reproduction / D integration

Use the scratch venv Python (numpy/Pillow/scipy from the offline cache). Generate the field with
`tools/author-stage1-lane-hd.py --release --out progress/tmp/hd-s1-ground/field`, and bark with
`blender/stage1_hd_ground_atlas.py --out progress/tmp/hd-s1-ground/field`. Both Blender builders accept
`--release --field progress/tmp/hd-s1-ground/field --out <owned scratch directory>`; use `KCA_CYCLES_DEVICE=CPU`
and `node tools/blender-run.mjs -- ... --python-exit-code 1 -P <builder> -- <args>`. `--fast`/`--preview` are available.
Then `tools/hd/ktx2glb.mjs <png.glb> <id>.hd.glb --mode uastc` performs KTX2 and meshopt (no quantization).

Permanent placement: lane node `lane_hd` is world-aligned at **(0,0,0), identity scale/rotation**. It includes the
whole [-20,76]×[-16,8] window. Remove/clip the covered part of Low terrain on High, including terrain underneath
negative trough relief. An overlay will fill the troughs. Keep exterior Low terrain. The last 0.5m has feathered
relief and outer vertices are exactly terrainH. D can use the scratch fixture's half-plane clip as a reference.

Tree file is a **library**: all six nodes overlap at their respective base origins. Clone `tree_hd_0..3` onto the
original near `tv/mid` variant lists and `tree_far_hd_0..1` onto `farTv/far`; preserve original transforms and burial.
Do not add the whole overlapping library scene. The fixture proves substitution using existing InstancedMesh matrices.
One shared bark material / atlas across all variants. Far tree shadows remain off as on Low.

Material channels: baseColor = sRGB pigment with cavity (no light); tangent normal = OpenGL RGB linear; ORM **R=AO,
G=roughness, B=metallic 0**. Albedo cavity and ORM indirect AO deliberately agree. Trees multiply COLOR_0 (linear
BarkTint char gradient) into bark. Lane ash/wetness and float32 height are authoring masters in `field/`; RGB ash/wetness
master uses R=ash, G=wet, B=unused; they are not extra runtime samples. Puddles are baked into pigment and ORM only.

Material refinement PNG probe reviewed: the rut shoulders now show disconnected angular clods and the central mud
shows smaller surface relief; the cellular crust and pale continuous ribbons from Low are absent. Keep the quiet
centre; no additional value lift. Report: `capture-material-refine/report.json` (RTX5070, 0 page/console errors, 0 bad
readbacks). Final compressed re-capture remains the last visual check. The four POSITION min/max warnings are present
in both donor and candidate runs, and are unrelated to C's accessors, which include bounds.

`rut-profile-audit.json`: 18 profiles (both wheels at nine x stations) have real low-to-lip separation **7.68–11.42 cm**;
this is not a paint-only rut. All absolute heights still stay inside the ± belt contract. No full-stage performance
claim: use D's permanent integration to run highgate/lowproof; this fixture disables the program guard only for reliable
after-load visual inspection.

## Checkpoint 7 — final material accepted, compressed candidate refresh

The material-only PNG probe is accepted as an improvement over the first C material: the shoulders retain small
angular clods at game size and up close, without the Low hex/cobble pattern or pale ribbons. No geometry change and no
second Blender release/export. Final KTX2 conversion is complete: **lane 43,545,380 bytes**, trees unchanged at
10,630,416 bytes; combined **54,175,796 bytes / 54.18 MB decimal**. The earlier lane SHA/size in checkpoint 5 are
superseded. Final SHA and evidence index will be recorded after the compressed recapture. Format checks still have
only the three explicitly authorized 8192×2048 size exceptions in the generic checker.

Final decoded payload was refreshed from the new compressed file; validate-glb passes. qa_model is rerunning solely
so its texture sheets match this final material. The final `hdtry` capture uses the new exact compressed files and all
three screen cameras, with the unchanged paired Low reference capture. This is the last C job before handoff.

## Checkpoint 8 — concurrent D integration discovered; exclude duplicate-fixture capture

D has now wired `stage1Hd(ctx)` in the shared live stage. With `hdtry` present at initial load, it already places C's
lane/trees. The earlier fixture then added a second lane, which explains the black dashes at coplanar rut edges in the
latest material panels. **`capture-final-material2` is excluded** even though loader/error/readback checks pass. This
is a capture-fixture issue, not a GLB surface defect: final geometry hashes and Blender QA remain valid.

Fixture now detects D's existing `laneHd` mesh and immediately uses the real integrated stage, with no duplicate
geometry and no Low-terrain clipping/substitution from C. Final capture is `capture-final-integrated/`. The report's
setup must say `D stage1Hd already placed the candidate; no duplicate fixture geometry`. Panels will be rebuilt from
that run. Low paired images remain unchanged; note that the integrated High view now also contains D's High grass and
dressing, so this final A/B is a stage-context visual comparison, not an isolated C-only pixel experiment.

## Final handoff — C complete, ready for D release

**Canonical evidence:** `progress/shots/hd-stage1/C/pack.json`. Final frames come from
`progress/tmp/hd-s1-ground/capture-final-integrated/`, using D's actual `stage1Hd` placement (fixture explicitly confirms
no duplicate geometry). Seven accepted engine frames: three game cameras, three ray-translated close cameras, one tree
close. RTX5070; **0 page errors / 0 console errors / 0 GPU events / 0 striped or black readbacks**. Both final asset
statuses are **hd**. Lane identity matrix, 148,818 vertices, 887,895 indices, visible on the camera layer in all six lane
views. The four existing POSITION-bounds warnings match Low; C's accessors have their own bounds.

Final reviewed panels: `lane-s{0,1,2}-game-before-after.png`, `lane-s{0,1,2}-close-before-after.png`,
`lane-s{0,1,2}-game-ruts-before-after-2x.png`, `tree-before-after.png`. Field top-down and source 2× crops are also in
the C folder. Ground crop uses the same pixel box before/after, away from D's foreground fence. Tree High placement
uses D's intentional normalization to the Low tree height; the asset remains 8.5/7.5/9.5/6.5m at its base origin.
The close-up removes the hex/cobble crust and continuous pale ash ribbons, retains trough/lip relief, and adds open
cracks, angular clods and local drift/print details. It remains a deliberately quiet, dark fighting surface; final
whole-stage composition/material parity against the painted references belongs to D's review.

**Final files and SHA256 (authoritative; supersedes checkpoint 5):**

- `progress/tmp/hd-s1-ground/release/env_stage1_hdx_lane.hd.glb` — **43,545,380 bytes / 295,965 tris**;
  `5c98839172d41433ba3a756668ec9e383f2ba44fc6b6b1cc3fff74e85c8d6417`.
- `progress/tmp/hd-s1-ground/release/env_stage1_hdx_trees.hd.glb` — **10,630,416 bytes / 17,308 tris**;
  `c975066081ea4b000321238fc5db3af899afecc97e407877437053b9a20d62c4`.
- Matching `.hd.json` sidecars include final hashes/bytes, material channels and placement instructions.
- Combined GLBs **54.175796 MB decimal**. All six embedded maps are KTX2 UASTC+zstd with full mip chains;
  positions stay float32, geometry meshopt, names/materials/extras/attributes kept.

Final validate-glb passes on decoded exact shipping geometry for both files. Final qa_model lane passes **all** checks;
trees have **no FAIL and no geometry warnings**, with the 3 documented shared-bark/cap UV WARNs. Inspection sheets were
reviewed; no floating/inverted/degenerate parts. The generic lane 4096 cap exception remains explicitly authorized by
this brief's 8192×2048 requirement and recorded in `hdcheck-lane-brief-exception.json`; all other format checks pass.

Field/mesh relief **-7.900..+4.900 cm**; outer-edge added relief **0.000 m**; exact terrainH port audit 401/401; seven
dim puddles **2/3/2**; surrounding roughness >=0.910; no cell construction or pattern in the 2× evidence. Original Low
donors/maps remain byte-identical to HEAD. No src/public write, shared library change, commit, push, branch switch,
server start/restart, or subagent from C. All owned Blender/encoder/capture jobs have exited; process audit retained.

Refs used: approved `centrepieces/ground.png`, `game-camera/s0.png`, `s1.png`, `s2.png`, `materials/board.png`, plus
baseline game stills and the prohibited-cell `close/stones.png`. No reference pixels were used in a map. Refs wanted:
none. D owns promotion/manifest maxTexture=8192, integrated seam decisions, final full-stage 1P/2P capture matrix,
highgate and all-stage lowproof. **C candidate implementation and its required asset/field/close-view gates are done.**

## Pass 2 — checkpoint 1: rejected read, backup and rework plan

The orchestrator rejected pass 1 at the 1600×900 game-camera gate: the technically valid layout collapses into dark
red-brown soil, with invisible ruts and essentially no ash. Pass-1 acceptance language above is superseded by this
rework. Exact release files and sidecars are preserved under `release-pass1/` (lane SHA256
`5c98839172d41433ba3a756668ec9e383f2ba44fc6b6b1cc3fff74e85c8d6417`, trees
`c975066081ea4b000321238fc5db3af899afecc97e407877437053b9a20d62c4`). Field and owned scripts are also backed up.

Plan: retain independent routes and boot crossings; sculpt 18–28cm troughs with steeper walls and +3–5cm lips,
bake deeper cavity and damp floor material, add genuinely pale lee pockets and broken verge tongues with 15–25%
belt coverage, and neutralize the soil pigment against same-pixel Low measurements. Group clods, stones and reed/char
fragments around the margins. Seven dim pools remain 2/3/2. Exact belt bounds and half-metre feather remain mandatory.
New evidence uses 1P, the baseline cameras and D's actual `addLaneHd` through `hdtry`, with no fixture geometry or
lighting changes. Trees are second priority; pass-1 trees will not be recommended unless clearly rebuilt beyond Low.

### Pass 2 checkpoint 2 — first preview

First rework preview exported successfully (160,183 tris). Full-depth troughs now have ~24–28cm half-depth widths,
steep cut walls and proud shoulders. The first ash pass reached 11.9/13.4/12.8% of the belt by a material-weight >.45
threshold; widening the independently tapered drift tongues is being tested to reach 15–25%. Added physically sampled
marginal clod peaks, angular pebbles and clustered short char/reed fragments; single crossing tracks now receive mesh
samples too. Seven pools widen locally rather than being clipped to a narrow trough mask.

Initial `c2-low/` and `c2-pass1/` captures had zero errors and real GPU but an uncleared title card, so they are excluded
from final evidence. Recapturing after 6 seconds; all accepted frames will share that simulation time and the same
camera/actor setup. Soil-only mask projection and luminance measurement script is ready; no value claim until the
accepted frames are measured. No source/public writes.

### Pass 2 checkpoint 3 — isolate the material and integration limits

The clean preview shows identifiable troughs and drift shapes at game size; it is still too smooth up close. A16
filtering alone did not fix the rounded clay read, so the sculpt now uses broken trapezoidal shoulders, hard planar
normals on steep faces, and cavity rings around clods (rather than darkening their peaks). Full-resolution sampling
will be judged before the release export. A neutral-grey +1EV PBR studio contact pass is added to the owned builder.

D currently sets lane `castShadow=false` and leaves anisotropy at its default 1. An A16 opt-in diagnostic uses the
existing `hdrender` switch without changing any source or light; this is documented separately from the default view.
Lane geometry supplies the broad shading; baked albedo/ORM cavity supplies trough shadow under the current placement.
D can enable lane self-shadow and A16 at integration if desired, but C does not change scene code.

Same-pixel soil masks (source Low ash AND candidate ash excluded, planar belt projection) show an important distinction:
the apparently brighter Low lane contains large pale ash bands; its exposed mud is substantially darker than its whole
lane average. The initial neutral pigment preview overshoots that exposed-mud median. A controlled set of material
pigment swatches is calibrating the actual soil-only target, without emissive or lighting edits.

### Pass 2 checkpoint 4 — full-resolution preview gates

8192×2048 field, 165,155 mesh vertices / 328,624 tris, one retained connected sheet. Preview validate-glb and qa_model
PASS every check, including zero floating parts/debris, degenerates, inconsistent/non-manifold edges, UV overlap,
distortion or padding. Neutral grey PBR studio views at +1EV are in C2/lane-s{0,1,2}-neutral-studio.png.
Field and mesh belt relief -7.900..+4.900cm; outer edge delta exactly 0; unchanged terrainH port rechecked against all
401 JS samples with maximum error 0m. Ash coverage 16.13/17.94/17.13% using the quantized master and >.45 material
weight threshold. Seven pools measured 0.68–0.74m long, 2/3/2 by screen. Dry crown median roughness .937; damp trough
floors ~.62–.70; dim pool minimum .569; metallic exactly zero.

Clean full preview via D/hdtry (1P, all baseline cameras, no render-option overrides) has 0 page/console errors, real
RTX5070 and status hd. Same-pixel soil linear-luminance ratios to Low are **1.078 / 1.053 / .953**, all within ±10%.
The source pigment is neutral clay, not a red-brown lift; exact values and hue table await final KTX2 captures.
PNG preview masters are capped by the loader at 4096; final KTX2 retains the required 8192×2048. Thus those PNG close
views are pre-release diagnostics, not final detail claims. One final field adjustment narrows the widest measured
rut profile from 29cm to <=28cm. Geometry footprint, route plans, puddle counts and belt bounds are unchanged.

Trees: **KEEP LOW**. The 3.5–4.4k-triangle pass-1 near trees do not demonstrate the required win; they are not promoted
as a midway solution. Their files remain preserved in release-pass1 and are excluded from this pass's accepted release
list and all C2 lane comparisons. No new tree asset is claimed.

### Pass 2 checkpoint 5 — integration artifact isolated

The thin straight black dashes in the crown are **D's whole-sheet polygon offset**, not authored cracks, duplicate
geometry, UV seams, or missing triangles. `c2-diag/diagnostic-no-offset.png` removes them by setting only the live lane
material's `polygonOffset=false`; the unmodified paired view is `c2-diag/lane-s1-close-diag.png`. Further no-shadow,
no-normal and unlit diagnostics are retained only for diagnosis, not accepted evidence. No source/public edits.

**D integration action:** remove the unconditional whole-sheet `polygonOffset` in `hdLane.js`, or restrict seam bias
to the feather ring. The Low terrain is already sunk under the interior, so the interior needs no polygon offset.
C's final canonical screenshots will retain D's actual current settings and disclose this residual artifact; the
asset must not be deformed to hide a depth-state problem. Existing optional A16 filtering is also recommended to D.

### Pass 2 checkpoint 6 — release export and format

The single final Blender release export is complete under `c2-release-png/`, using `c2-field-final/`; no geometry is
lost or cleaned. Final measured rut half-depth widths at 18 profiles are **22.2–27.8cm**, lips +4.90cm, seven dim
pools retained (2/3/2). Neutral studio renders were refreshed from this final export. KTX2 UASTC+zstd for all maps,
14 mips, followed by meshopt without quantization, is running into the original release filename. Generic hdcheck's
three >4096 size failures will be explicitly audited against the unchanged 8192×2048 brief exception, as in pass 1.
A decoded copy of the exact shipping geometry will run final validate-glb and qa_model; master PNGs substitute only
for Blender's inability to import KTX2. Final compressed maps will be judged in the actual D/hdtry scene.

The soil-mask measurement now conservatively excludes a 3px ring around either arm's ash and pool boundaries, to
account for projecting source masks against centimetre relief. The same coordinates and masks apply to every arm.

### Pass 2 checkpoint 7 — final-camera material correction, no second Blender release

First compressed C2 capture: ruts and ash now identifiable, 0 errors, 8192×2048 maps really loaded, exact shipping
qa_model PASS all checks. Conservative 3px-margin soil ratios **1.0548 / 1.0176 / .9077**; saturation ~.53–.56 vs
Low ~.74–.76. However, the dim pools still disappear into the troughs at the locked cameras. Do not claim that gate
from those frames. They are archived as `c2-final-game-r1/` and `c2-final-filtered-r1/`.

Texture-only correction: keep the validated geometry and old basin sculpt byte-identical; place water within existing
rut floors at stations visible in the three locked cameras (2/3/2). Flatten residual fine normals in water and use a
clearer dim sky-grey pigment with the same >=.57 roughness, matte surrounds and zero metal/emissive. A 1% neutral soil
pigment calibration leaves more margin around the soil-only parity gate; ash pigment and coverage are unchanged.
The deterministic author separates static relief basins from wet-material stations. Height and every mesh array will
be asserted identical before swapping only three PNG image views in the single release export. KTX2/meshopt and the
final evidence are refreshed afterward. No second Blender release, geometry deformation or lighting change.

### Pass 2 checkpoint 8 — puddle occlusion found; corrective full-resolution preview required

The material-only water correction is rejected: the grazing baseline camera cannot see a 25cm-wide floor behind a
12cm floor-to-lip rise. Clearer pigment alone cannot fix that geometry occlusion. The earlier “geometry untouched”
audit applies only to that rejected material diagnostic, not the accepted final candidate.

Corrective sculpt opens genuine ~60cm-wide, flat -5.6cm basins and tapers rut lips around seven visible-camera water
stations (2/3/2). The rest of the routes and all mesh topology/UVs remain the same. This requires a full-resolution
preview export after the earlier release-mode export; the premature release remains archived and is not promoted.
No second bake or release-mode build is needed: once the corrected full-resolution preview passes its camera/QA gates,
that exact validated file will feed the final compression recipe. Record this correction plainly instead of claiming
that the first export passed. Belt bounds, connected sheet, triangle budget and feather stay mandatory.

### Pass 2 checkpoint 9 — real basin preview

Corrected geometry keeps the same **328,624 triangles**, UVs and horizontal coordinates. Only **6,467 vertex heights**
change locally around seven pools; the maximum local correction is 10.5cm (a +4.9cm lip becomes a -5.6cm basin).
Absolute belt relief remains -7.9..+4.9cm, with an exact zero edge delta and one connected sheet. Pool bodies now
measure **0.68–0.75m × 0.54–0.57m**, with no tiny disconnected wet fragments. Material roughness/metal limits are
unchanged; water normals are flat and the surrounding mud stays matte. Basins retain smooth elliptical bank feathering,
not rectangular stamp edges. `c2-basin-correction-audit.json` records the localized change. Full-resolution preview
validation passes; fresh geometry QA and all three camera views are running. A clean deterministic re-author verifies
that the final source reproduces the corrected height, mesh and material masters before handoff.

### Pass 2 checkpoint 10 — corrected basin preview accepted

All three native game-camera frames now visibly show **2 / 3 / 2 dim sky-grey pools** in open rut lows. No zoom or
lighting change is needed. The widened basins taper the lips away locally; the wandering cart pair and crossing tracks
continue around them. The fresh full-resolution preview passes every qa_model check (no FAIL or WARN), validate-glb
passes, and the real D/hdtry capture is clean on RTX5070 with one visible lane and status hd.

`c2-reproduction-audit.json`: a fresh run of the final author is byte-identical for height, albedo, normal, ORM and
ash/wetness PNG masters, and array-identical for all mesh vertices/triangles/UV/relief. The corrective preview is now the
accepted exact uncompressed source in `c2-release-png/`; its final KTX2/meshopt conversion is running. The earlier
material-only compressed versions and their measurements are superseded. Do not promote them. Nominal wheel trough
widths are measured outside the seven intentionally wider puddle openings.

## Pass 2 final handoff — authoritative accepted candidate

Final lane: `progress/tmp/hd-s1-ground/release/env_stage1_hdx_lane.hd.glb` — **48,114,328 bytes / 48.114328 MB / 328,624 tris**; SHA256 `8208a59719341f6f744abebe29d97c5c0f37fa033792b33ed6ea3e8a49532006`. Matching sidecar includes material channels, pool stations, relief and placement. The rejected trees stay Low and their HD library is excluded from release. All earlier pass-2 lane hashes are superseded.

Canonical evidence is `progress/shots/hd-stage1/C2/pack.json`: Low vs pass 1 vs pass 2 at 1600×900, 1P, all three baseline cameras and matching close rays. Every accepted capture uses real D placement via hdtry, one visible lane, identity world transform, RTX5070, status hd and zero page/console/GPU/readback errors. No image exposure changes or retouching.

| Screen | Low soil Y | Pass 1 soil Y | Pass 2 soil Y | Pass 2 / Low | Low hue / sat | Pass 1 hue / sat | Pass 2 hue / sat |
|---|---:|---:|---:|---:|---|---|---|
| 0 | 0.011071 | 0.017138 | 0.012019 | 1.0856 | 8.1° / 0.755 | 4.7° / 0.633 | 355.0° / 0.522 |
| 1 | 0.011424 | 0.016372 | 0.011986 | 1.0492 | 10.0° / 0.735 | 4.9° / 0.638 | 357.5° / 0.522 |
| 2 | 0.009780 | 0.013580 | 0.009098 | 0.9303 | 7.1° / 0.739 | 3.4° / 0.648 | 349.1° / 0.564 |

Y is median linear-light Rec.709 luminance. The same pixel coordinates apply to all arms; source-material Low/HD ash and water are excluded with a conservative 3px boundary margin. Boxes, masks, sample counts, hue, saturation, median RGB and red/blue ratio are in C2/soil-luminance-hue.json and the luma-s*-same-pixel-mask.png overlays. Source pigment is neutral brown-grey; dusk grade remains unchanged.

Ash belt coverage (>0.45 material weight): **16.13% / 17.94% / 17.16%**, overall 17.09%. Field/final mesh relief **-7.9..+4.9cm**, zero outer-edge delta, half-metre feather, 22.2–27.8cm nominal wheel trough widths outside pool openings. Water bodies **0.68–0.75 × 0.54–0.57m**, seven at **-5.6cm**, 2/3/2; dry crown roughness median .937, damp troughs ~.62–.70, pools >=.569, metal=0. Grouped clods/pebbles/reed and char fragments concentrate in verges and shoulders; centre stays quiet.

Per-screen player read:

- **s0:** two broad, dark troughs bend and diverge below the burning hut; pale ash forms broken near-verge tongues and lip dust, with separate dim pools at x1.1 and x8.4.
- **s1:** rear delivery track branches toward the gutted hut, a single track cuts across, and boot prints cross the ash; three open pools at x18.8/24.7/28.3 are visible, with separate pale pockets behind the hut and along the front verge.
- **s2:** wheel pair sweeps back and forward with an interrupted shoulder, crossing single track and different footprint trail; two pools at x39.2/47.3 and separate front/back ash tongues read against darker clay.

Close and native-rut 2× comparisons and the refreshed neutral-grey +1EV PBR contact sheet are in C2. No Voronoi/cell construction or visible hex/cobble pattern; open terminating cracks, angular clods and physically cut walls.

Final exact shipping geometry: validate-glb PASS and qa_model **all checks PASS, no WARN/FAIL**. KTX2 UASTC+zstd / 14 mip levels / correct transfer by role; meshopt without position quantization. Generic hdcheck has only the three explicitly authorized 8192×2048 exceptions; `c2-hdcheck-brief-exception.json` records zero remaining failures. All 401 terrain-port points match JS exactly; final source reproducibility audit passes byte/array equality. All nine C read-only Low inputs/maps remain byte-identical to HEAD.

**D integration actions remain explicit:** whole-sheet polygonOffset produces thin straight crown dashes; the no-offset diagnostic removes them. Remove interior offset or confine bias to the feather ring. D currently disables lane castShadow; enable it for actual key-light self-shadow to meet the self-shadow requirement. A16 filtering is recommended. Canonical final frames preserve D current placement/material state and lights; filtered/no-offset frames are labelled diagnostics. D owns promotion, complete lowproof and native-1440p highgate. No C source/public write, commit, push, branch switch, server changes or subagents. All owned jobs have exited.

Reproduce: author final field with `tools/author-stage1-lane-hd.py --release --out progress/tmp/hd-s1-ground/c2-field-visible-pools`; full-resolution builder preview/release reads that field. The accepted uncompressed source is c2-release-png/env_stage1_hdx_lane.hd.glb, promoted from the validated corrective full-resolution preview after the premature release candidate failed pool visibility. Compress using the unchanged tools/hd/ktx2glb.mjs --mode uastc recipe. Field and mesh topology stay within the original contract.
