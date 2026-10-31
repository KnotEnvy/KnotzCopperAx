# Stage 1 HD — fix round notes (board r1 → F1 lane, F2 hut_5, F3 light/release)

Each fixer appends only its own section.

## F1 lane (Fable 5.1) — re-sculpt the rut network and ash

### Checkpoint 1 — read, cause confirmed, plan (2026-10-31 01:30)

Read: brief, common rules 1-13, board1, seat verdicts, frames h1600-s{0,1,2}-2P / closeups/lane-s1, C2 notes (pass 2
contract + reproduce recipe), tools/author-stage1-lane-hd.py, blender/build_env_stage1_hdx_lane.py + ground_common,
hdLane.js / hdMargins.js (read only), refs REVIEW.md + ground.png + game-camera/s1.png, foundation §2.4 (&hdtry).
Backups of the three owned scripts + the live sidecar: progress/tmp/hd-s1-fix/lane/backup/. Live lane =
public/assets/models/env_stage1_hdx_lane.hd.glb, SHA 8208a597… (identical to C2's release candidate, 48,114,328 B).

Camera geometry (baseline high-1600 details: position (cx, 3.9, 13.8), lookAt (cx, 1.6, 0), fov 32, yaw 0): the belt
z ∈ [-2.6, 2.6] projects to screen rows ≈ 557..719 (162 px for 5.2 m → ~31 px per metre of z, ~110 px per metre of x).
C2's two routes stay within ±0.5 m of z -1.2 / +1.4 for the whole lane → two lines at rows ≈ 590 / 670 on every
screen. The +4.8 cm proud shoulders + the `lipmask` ash dust (ash on every lip) are the pale lines; 60 px of screen-y
difference between screens = ~2 m of z difference of the dominant rut at frame centre.

Plan (forms first): replace `route(x)` (x-monotone, one z per x) with per-screen hand-authored PATHS (arc-length
splines with fade-in/out, width, depth and shoulder profiles): s0 = a cart pair that enters at the back, curves to the
front and splits around a stuck-wheel hollow / stone; s1 = a pair that runs diagonally to the gutted-hut apron and ENDS in
churn, plus one single track crossing the lane the other way; s2 = two pairs braiding (an X) with one pair fading
out, plus a short single that ends. Troughs sunken (floor dark + damp, far wall gentle and lit, near wall steep,
cavity AO on floor/near wall), shoulders ≤ +2.5 cm and gated into short broken segments, lip dust removed, ash
warmer/darker-fringed with soot specks and 1-3 cm lee mounds, thinner where wheels ran. Verge soil pigment/stat
channels unchanged so hdLane.js VALUE gains stay valid. Mesh: dense strips along each path (normal offsets), same
contract otherwise. Gate metric script: progress/tmp/hd-s1-fix/lane/scratch/linemetric.py (slope-tolerant pale-line
components in the belt rows).

## F2 hut_5 (Claude Fable 5.1) — the screen-1 gutted hut

Brief: docs/notes/c2-briefs/hd_r34_stage1_F2_hut5_fix.txt. Scratch progress/tmp/hd-s1-fix/huts/ (release pair in release/),
panels progress/shots/hd-stage1/F2/, new code blender/stage1_hd_hut5_fix.py (+ a seed-5-only branch in
blender/build_env_stage1_kit_hd.py). Originals of all A-owned scripts backed up to progress/tmp/hd-s1-fix/huts/backup/.

### Checkpoint 1 — read, diagnosis, plan
- Live HD kit = A2 release byte-for-byte (sha 1ce7e4b1…, json 6db65fce…). hut_5 is 14,933 tris: 8 evenly spaced rafter pairs,
  two purlins per side, 4 posts per side, 9–11 woven rows of r 19 mm withies per bay, no daub, no floor, no back wall, three
  flame anchors on the ground in front of the hut. That is the "scaffolding" read: a regular lattice with no mass or interior.
- Plan (hut_5 only, same rng stream as A2 for every other hut): sagging + snapped ridge, irregular rafter stations with
  per-bay states (intact / charred top / burnt-through gap / fallen / hanging / missing stub), alligator-check char blocks on
  burnt members, broken front plate over the failed stub post, surviving daub panels with burnt broken tops on the back wall,
  front-left bay, left end + a clay collar on the scorched corner post, exposed wattle only above the daub, a slumped thatch
  solid on the front-left pitch and a hanging one on the back-right pitch, an ash bed with a hearth inside the door, charred
  beam debris whose fracture ends are the three flame anchors, a fallen thatch heap, daub chunks, hearth stones. Opaque only
  (no straw_5: the 15-name contract). New sidecar anchors for F3: huts.5.firePit, huts.5.interiorLight[2], huts.5.backWall.

### Checkpoint 2 — path-based author written, fast-mode layout accepted (02:05)

tools/author-stage1-lane-hd.py rewritten (backup in progress/tmp/hd-s1-fix/lane/backup/): `route(x)` replaced by
CONFIG['paths'] (arc-length cubic splines; cart pairs = two wheel tracks at ±0.775 m along the path normal; singles).
s0: pair A front-left → back (centre z +1.4 → -2.0) and pair A2 forks toward the front around a puddle at (8.6,-0.78);
s1: pair C from the front-right diagonally to the gutted-hut apron, ENDING in churn + a stuck-wheel pit at (17.55,-3.05),
single D crossing the other way; s2: fresh pair E front-left → back-right, older pair F back-left → front, braiding (X at
x 44.4) and ending in churn at (48.35, 2.5). Trough = planar cut (floor -7.6..-7.9 cm, gentle far wall .15-.29 m, steep
near wall .07-.10 m), wear drop-outs along the arc, shoulders +1.6/+2.2 cm gated into short segments, 42 % shallower in
the fighters' centre band (|z| < 0.5..1.0). Lip-dust ash removed; ash = warm grey core (.205,.196,.172; mean linear
luma of ash texels .134 vs live .175 → 0.77×) + dirty fringe + soot specks + ripple + clod poke-through + 1-3 cm mound.
Verge soil pigment path unchanged. Mesh: strips of normal offsets along every track (release 5 cm × 3.5 cm), dense discs at
churn/pools; fast build 162k tris, one island.

Fast-mode camera preview (new `camera_preview`: rays from the real game camera, key (-.55,.9,.55)): three different
layouts; centre-column deepest rut rows s0 571 / s1 680 / s2 673 (gate ≥ 60 px between two screens ✓). Metrics scripts
in progress/tmp/hd-s1-fix/lane/scratch/: linemetric.py (thin pale ridges) and bandmetric.py (pale band coherence ±4 rows,
40 px gap bridging). Live board frames: ridge 18.5/17.5/14.9 %, band 71/71/50 % (the band sits at the belt's back edge:
C2's ash tongues all lie at z ≈ ±2.3 → the same rows on every screen). Fixed by re-laying the tongues per screen at
varied z (-3.0..-1.9 back, 1.75..3.0 front) and sizes. Blender builder: panels → progress/shots/hd-stage1/F1, sidecar
revision hd-r34-F1-lane-resculpt + additive `fix` block (schema otherwise unchanged). Release author run 1 (8192×2048)
started; captures via scratch/cap.sh + still_f1.mjs (2P still + actors-hidden frame for the metric).

### Checkpoint 3 — build 1 exported, gates defined (02:40)

Release-resolution field (8192×2048): 321,908 tris / 161,743 vertices, one island (asserted, 0 discarded), belt relief
-7.90..+4.90 cm, edge delta 0. Blender export (blender-run, CPU, `--renders`): progress/tmp/hd-s1-fix/lane/release-png/
env_stage1_hdx_lane.hd.glb 47.2 MB PNG; validate-glb PASS (prop kind, 400k/8192 limits). Neutral-studio Cycles sheets
and workbench game-camera renders in progress/shots/hd-stage1/F1/ (workbench prints EGL errors headless; the engine
captures are the evidence). Field stats vs the live C2 field (same masks, visible x -4.5..52): verge soil means 0.99 /
0.99 × (near/back: D2's VALUE gains stay valid), ash texel luma 0.71 × (mean) / 0.75 × (p95), belt ash coverage
(>0.45) 4.8 % vs 16.8 % (the tongues now vary in z and partly lie on the verges), near-verge ash 10.4 % vs 8.0 %.
Centre-column deepest rut rows (field, camera model): s0 571 / s1 676 / s2 673 → s0 vs s1 105 px, s0 vs s2 102 px.
Trough profiles (66 stations): half-depth width median 32 cm (8.5-56.5), floor-to-crest depth median 4.9 cm (3.1-8.9;
C2's lips were +4.9 cm proud, mine ≤ +2.2 and broken, so the crest sits lower by design).

Gate metrics (scratch/): linemetric.py = thin pale ridges (lit lips) joined slope-tolerantly; bandmetric.py = pale band
coherence (top-hat vs a (10,2) blur, ±4 rows, 40 px gap bridging) — both over the belt rows 556..722 (z ±2.6), on the
actors-hidden frame of the same capture. Live s0 (my capture, 0 errors, RTX 5070): ridge 18.5 %, band 53.6 % at row 696.
KTX2/meshopt encode of build 1 running → release/; live s1/s2 stills and live close-ups (D2 recipe + fork/churn/braid
targets) running.

### Checkpoint 2 — fast1/fast2 built, forms judged, other huts proven identical
- `blender/stage1_hd_hut5_fix.py` (new): `beam()` polygonal timber along a polyline with alligator-check char blocks
  (stepped hard-crease rings), jagged fracture caps with ember alpha only on warm cap faces; `panel()` daub fields with
  irregular burnt tops (closed solids, interior face sooted separately); `wattle()` stakes rooted in the daub + woven rods,
  rows burnt away, snapped rods hanging; `thatch_slab()` closed reed-course solids with root shadow; `heap()` domes
  (ash bed with a superellipse footprint, fallen thatch, hearth); `rubble()` daub chunks; `--review` renders.
  `build_env_stage1_kit_hd.py`: seed 5 → `build_hut5()`; flames = hearth-debris fracture ends; sidecar extras
  `firePit`, `interiorLight`, `backWall`; revision `HD-r34-F2-hut5-gutted-rework` v5.
- fast1 (19,720 tris) / fast2 (21,097): contract audit PASS; in-engine `&hdtry` close-ups status hd, 0 errors
  (progress/shots/hd-stage1/F2/fast{1,2}-game-close.png; Blender dusk/studio panels fast{1,2}-blender-*.png).
  fast1's single thatch pillow read as a hanging hide → fast2 uses three tucked courses + a two-course sag at the back.
- Other huts: progress/tmp/hd-s1-fix/huts/meshcmp.mjs — every mesh except hut_5 (positions, normals, UVs, COLOR_0,
  indices) byte-identical between A2's authoring GLB and fast2; hut_17 included.
- Next: fast3 (greyer/sootier courses, charred bench, rectangular ash bed so corner debris is seated), house QA, ONE release.

### Checkpoint 4 — build 1 in the engine (03:20)

Build 1 compressed: progress/tmp/hd-s1-fix/lane/release/env_stage1_hdx_lane.hd.glb 46,153,824 B (44.02 MiB; live is
48,114,328), SHA 5f5b92f5…, 321,908 tris; hdcheck: only the three authorised 8192×2048 size FAILs, no warnings;
decoded shipping geometry validate-glb PASS. &hdtry (`env_stage1_hdx_lane:only+json=/progress/tmp/hd-s1-fix/lane/release/…`)
on all three screens, 2P, warm 6000, RTX 5070: status `hd`, 321,908 tris in the scene, 0 page / 0 console errors.
Read at the game camera (actors hidden, belt rows 556-722): band metric live 53.6 / 53.3 / 92.8 % → build 1 35.9 /
37.6 / 41.2 %; thin pale ridges live 18.5 / 17.5 / 14.9 % → 4.1 / 5.5 / 3.7 %; pale share of the belt 14.7 / 14.1 /
13.3 % → 4.5 / 4.9 / 4.2 %. Visually: the two straight pale lines are gone on every screen; s0 shows the curving pair +
fork, s1 the diagonal pair ending at the hut churn + the crossing single, s2 the X braid; ruts read as dark sunken
grooves with a slightly lit far wall (subtle at this light; F3 is re-lighting). The remaining 36-41 % bands are the
long edge ash tongues (1.9-2.6 m) plus the verge edge bridging into one band, not rut lips.
Build 2 (field only, same mesh recipe): edge tongues shortened to ≤ 1.3 m lobes with stronger slopes and offset z per
screen, 18 small in-belt drifts (0.55-0.9 m, varied z) for ash body, far wall .12-.25 m, floor darker (albedo ×(1-.36·trough),
AO 1-.46·trough). Build-1 files archived in scratch/ (build1.hd.glb/.json, field-audit-build1.json).

### Checkpoint 3 — fast2 QA, fast3 accepted, release started
- fast2 house QA (progress/tmp/hd-s1-fix/huts/qa-fast2/qa.json): **0 floating parts, 0 floating debris, 0 inverted, 0 degenerate,
  0 inconsistent normals**; WARN 2 non-manifold edges (neighbouring back-wall daub fields shared a bottom corner edge at
  x = ±0.9 → fields inset 2 cm; fast3 = 0 such edges, checked with progress/tmp/hd-s1-fix/huts/nonmanifold.py) + the known
  shared-study UV overlap/distortion/padding WARNs (same design as A2: reused tiles, no unique charts).
- fast3 (hut_5 21,401 tris; foundation 3,890 / timber 9,524 / walls 2,930 / thatch 772 / interior 4,285): greyer, sootier
  courses; charred bench + toppled plank; superellipse ash bed so corner rubble is seated. Builder visual acceptance at the
  close-up (progress/shots/hd-stage1/F2/fast3-game-close.png, fast3-blender-studio-close.png) and at game distance
  (fast2-blender-dusk-game.png): the lattice read is gone; a sagging + snapped ridge, per-bay rafter states, daub mass with
  burnt tops, exposed wattle only above the clay, interior floor/back wall/hearth/debris. Judged on forms (F3 owns light).
- ONE release build running: `build_env_stage1_kit_hd.py --release --no-render --out progress/tmp/hd-s1-fix/huts/release`
  (A2's recipe incl. the alpha-mip repair). Then: decode companion, validate-glb, hdcheck, house QA on the decoded shipping
  geometry, per-mesh identity vs the live .hd.glb, release close-up + s0/s1/s2 2P game-camera captures, studio sheet.

### Checkpoint 5 — build 2 measured, build 3 (lobe spacing) running (04:15)

Build 2: 46,201,792 B (44.06 MiB), SHA 18b7d2d1…, 322,252 tris, one island; decoded geometry validate-glb PASS;
hdcheck 3 authorised size FAILs, 0 warnings. &hdtry s0-s2 2P: status hd, 0 page / 0 console errors, RTX 5070.
Field vs live C2 (same masks): verge soil means 0.99 / 0.98 ×, ash texel luma 0.70 × mean / 0.75 × p95 (never above),
belt ash coverage 6.2 % (C2 16.8 %), near-verge ash 7.9 % (C2 8.0 %). Read metrics (actors hidden, belt rows 556-722):
thin pale ridges 4.3 / 5.8 / 3.7 % (live 18.5 / 17.5 / 14.9); band coherence 40.9 / 30.5 / 39.8 % (live 53.6 / 53.3 /
92.8). The s0/s2 band (rows 561-567) is the belt's back boundary: the back verge is brighter (hdLane VALUE back gain,
Low-matched) and two adjacent back-edge ash lobes bridge into it; it is a one-sided zone edge, not a lip (the two-sided
ridge metric does not see it). Build 3 = build 2 with those lobes spread apart / moved onto the verge (s0 x 5.4 & 9.8,
s1 x 20.6, s2 x 36.3 & 40.2); nothing else changes. Build-2 files archived in scratch/ (build2.hd.glb/.json,
build2-release-png/, field-audit-build2.json). Centre-column deepest rut rows unchanged: 571 / 676 / 673.
Close-up gate (D2's view-ray recipe, actors hidden, live vs candidate, same frame): lane-s0/s1/s2 + fork-s0, churn-s1,
braid-s2: the candidate reads as cut mud ruts with clod shoulders, a pool and churn instead of two straight troughs
under a pale ash blanket; not worse on any screen (braid-s2 is largely behind High grass in both arms).
Note for F3: the remaining horizontal boundary at rows ~557-567 on every screen is the back-verge gain step
(wK ramps -3.35..-2.55); a longer/varied ramp along x would soften it. Not changed here (hdLane.js is F3's).

## F3 light / materials / composition + fix release (Claude Opus 5.5)

Scratch progress/tmp/hd-s1-fix/f3/ (cap.sh, look.mjs, fcontrast.mjs, tables.mjs, closeup.mjs), panels
progress/shots/hd-stage1/F3/. Backups of the four live files I edit: progress/tmp/hd-s1-fix/f3/backup-live/ (sha256.txt).

### F3 checkpoint 1 — reference, measurement, first look (part A)
- Live reference set before any edit (979774fb state; same URL/warm as baseline/high-1600): raw/ref-live-* and Low tier
  raw/ref-low-* (quality=high&detail=low), s0-s2 1P/2P + the boss screen, 14 captures, 0 errors.
- Fighter contrast tool fcontrast.mjs: look.mjs renders two extra frames at the same instant (fighters only on black =
  silhouette mask; scene with the fighters hidden = what is directly behind them). Live: Brann edge-merge 13-25 %,
  Gorrim 25-34 % (share of silhouette-edge pixels within ±12 luma of the background behind them).
- Code (High only, test switch `&s1hdLook=live|f3`, default 'live' while tuning): new stage1/hdLook.js; hd.js builds it
  in dressing() + update(); hdLane.js heat gain → uniform s1HdHeatK (board-1 values when live); hdPlace.js watchtower
  extras (f3 only); stage1.js one High-branch line `if (hd) hd.update(dt, t, fxX)` in update().
- Runtime tuning results: actor rim (light-rig uniforms) = the big lever (Gorrim dEdge 33 → 46, edge-merge 31 → 21 %);
  a strong high back light lifted the whole ground (frame-bottom 1.28-1.48 × Low, pools lost contrast) → near-horizontal
  back light 1.1; a cooler far haze turned doorways grey → dropped; ProgramGuard light budget 8 point (Stage 1 already
  holds 6) → 2 real hearth lights + a hut-material hearth bounce term over the 4 nearest; the HD hut material keeps
  28 % of incident chroma (kit.js), which greyed firelit interiors → 0.55 on High (F3 look).

### Checkpoint 4 — first release rejected by QA (one inverted island), rebuilt
- Release 1 (45,778,160 B): contract audit PASS, validate-glb PASS (decoded + PNG source), hdcheck PASS (A2's material-name
  WARN only), meshcmp vs the live .hd.glb: 14/14 other meshes identical, in-engine close-up + s0 2P status hd / 0 errors.
  House QA on the decoded shipping geometry: **FAIL — 1 inverted closed part** (158 tris: the charred floor batten by the
  bench; its jagged fracture cap folded through its recessed centre, so the normal recalculation oriented the island inward).
  0 floating / 0 debris / 0 non-manifold / 0 degenerate otherwise. Release 1 is NOT the candidate.
- Fix: `beam()` jag now protrudes ≤ .65 r and recesses ≤ .12 r (the cap centre sits .19 r in, nothing can fold); plus a
  hut_5-only safety net `fix_inverted()` after the last seating pass (flips a closed island with negative signed volume;
  expected and logged as 0). fast4 → QA → release 2 → the full gate set again.

### Checkpoint 5 — release 2 (the candidate)
- `progress/tmp/hd-s1-fix/huts/release/env_stage1_kit.hd.glb` 45,778,616 B (live 45,582,764 B → +195,852 B), sha256
  `9cd73b9d41913c168daf7408cee108a06db6cb67acc88f866073a1ce4e7ab120`; `env_stage1_kit.hd.json` 425,462 B, sha256
  `ebba12fc3dd767b86661b8a6427dfd820097a06899b4bf9e2beac13bf9d4900a`. Kit 269,855 tris; hut_5 21,401 (was 14,933);
  version 5 `HD-r34-F2-hut5-gutted-rework`; A2's codec (UASTC+zstd mips, meshopt -cc -noq, alpha-mip repair) unchanged.
- Gates so far: contract audit PASS (`release/contract-audit.json`); validate-glb PASS on the engine-decoded shipping
  geometry and on the PNG source (`release/validate-*.json`); hdcheck PASS (`release/hdcheck.json`, only A2's documented
  material-name WARN); `release/meshcmp-vs-live.json`: hut_3/7/11/13/17/19, straw_3/7/11/13/19, stone_0/1/2 byte-identical
  (positions, normals, UVs, COLOR_0, indices) to the live .hd.glb — only hut_5 differs; builder log: inverted islands
  flipped 0. House QA on `release/env_stage1_kit.qa.glb` and the final captures are running.
- Sidecar anchors for F3 (Y-up, hut-local before the stage yaw, same frame as `flames`): `huts.5.firePit` (hearth centre on
  the ash bed, just inside the door, right of centre), `huts.5.interiorLight[0]` (0.85 m above the hearth),
  `huts.5.interiorLight[1]` (room centre-left, 1.3 m up, for the back wall), `huts.5.backWall` (inner face centre of the
  back daub). `flames` (3) are the fracture ends of the charred hearth beams; `smoke` above them.

### F1 final handoff — candidate = build 3 (02:35, real clock; earlier checkpoint times above were estimates ~2 h fast:
build 1 export 01:48, build 2 02:00, build 3 02:14)

**Candidate (for F3 to integrate):**
- `progress/tmp/hd-s1-fix/lane/release/env_stage1_hdx_lane.hd.glb` — **46,185,532 B (44.05 MiB; 1.93 MB smaller than the
  live 48,114,328) / 322,208 tris / 161,893 vertices**, SHA256 `12a74183ebe81445b410ca63e9cb360e9ed0e9c953c4fe2615d7d421deb64d24`.
- `progress/tmp/hd-s1-fix/lane/release/env_stage1_hdx_lane.hd.json` — SHA256 `59dba3ecc947f279a507a47917f9b4b29b69dc73c3082c35413c2ec385bf7ba1`
  (same schema/keys as the live sidecar: node lane_hd, origin 0, window [-20,76]×[-16,8], maps/uv/beltReliefCm/
  edgeFeatherMetres/terrainIntegration/material + additive `fix`, `shipping`, `rework` blocks). `field-audit.json` copied beside it.
- Contract unchanged: node name, world origin/units, material channel layout (albedo sRGB+cavity / OpenGL normal /
  ORM R=AO G=rough B=0), MeshStandard PBR, KTX2 UASTC+zstd ×3 at 8192×2048 (the three authorised hdcheck size
  exceptions, 0 warnings), meshopt without quantization, relief -7.90..+4.90 cm in the belt, 0 edge delta, one island
  (asserted, 0 discarded). manifestHd `bytes` for env_stage1_hdx_lane must become 46185532 (F3 owns the manifest).
  Verge soil pigment path unchanged (near/back verge soil means 0.99 / 0.98 × C2's) → hdLane.js VALUE gains still valid.

**Gates:**
- Game camera 1600×900 High 2P (baseline URLs, warm 6000, seed 3), `&hdtry=env_stage1_hdx_lane:only+json=…`: status hd,
  322,208 tris in the scene, 0 page / 0 console errors, RTX 5070, on s0 / s1 / s2. Panels: progress/shots/hd-stage1/F1/
  lane-s{0,1,2}-game-before-after.png (+ -noactors- variants), masks/lane-s{k}-lipmask-before-after.png (pale-band
  pixels) and masks/lane-s{k}-ridgemask-before-after.png (thin pale ridges), crops/.
- Pale-line metrics on the actors-hidden frames (scratch/linemetric.py, bandmetric.py; JSON in F1/read_metrics-cand3.json
  and read_metrics-interior.json):
  | metric (longest unbroken, % of 1600 px) | live s0 / s1 / s2 | F1 s0 / s1 / s2 |
  |---|---|---|
  | thin pale ridge (lit lip), belt z ±2.6 | 18.5 / 17.5 / 14.9 | **3.5 / 5.7 / 3.6** |
  | pale band coherence, belt interior z ±2.3 (rows 566-712) | 53.6 / 53.3 / 45.6 | **18.7 / 29.6 / 33.8** |
  | pale band coherence, whole belt z ±2.6 (rows 556-722) | 53.6 / 53.3 / 92.8 | 27.2 / 30.5 / **50.8** |
  The whole-belt s2 value (and build 2's s0/s2 at 41/40) is the belt's BACK BOUNDARY rows 557-567: the burnt-grass
  verge tufts and the brighter back-verge soil (hdLane VALUE back gain 2.03 on s2) read as a one-sided tonal step there;
  the 2× crop crops/lane-s2-backedge-2x-live-b2-b3.png shows it is grass/verge, identical in builds 2 and 3, not a lip.
  Inside the walkable belt every screen is under 35 %, and no thin pale line exceeds 6 %.
- Dominant rut screen-y at frame centre (field + camera model, deepest trough): s0 571 / s1 676 / s2 673 px →
  s0-s1 105 px, s0-s2 102 px (gate ≥ 60 between two screens ✓). Troughs at the centre column: s0 z -2.0 (-7.0 cm) &
  -0.34 (-4.4); s1 z 1.55 (-7.8) & -0.34 (-3.1, the crossing single); s2 z -1.67 (-4.9), 0.0 (-5.3), 1.47 (-6.4).
- Close-ups (D2 view-ray recipe, actors hidden, same frame live vs candidate): closeups/lane-s0.png, lane-s1.png,
  lane-s2.png, fork-s0.png, churn-s1.png, braid-s2.png — cut ruts with clod shoulders, pools and churn instead of two
  straight troughs under an ash blanket; not worse on any screen (braid-s2 mostly behind High grass in both arms).
- Neutral grey studio +1 EV Cycles sheet (rule 12): lane-neutral-studio-sheet.png (+ per-screen PNGs). Top-down
  shaded field panels lane-s{k}-top.png, 2× rut crops, numpy game-camera previews lane-s{k}-camera-preview.png.
- Ash luma vs live: 0.69 × (mean of ash texels), 0.75 × (p95), 0.78 × (max) — never above. Belt ash coverage 5.7 %
  (C2 16.8 %), near-verge 7.9 % (C2 8.0 %). Trough profiles at 66 stations: half-depth width median 30.5 cm
  (8.5-54.5), floor-to-crest median 4.9 cm (3.1-8.9; low broken shoulders instead of C2's +4.9 cm berms).
- No perf run (rule 13; F3 runs the single High gate). Low files untouched; no src/public/git writes.

**Self-rejected:** build 1 (46,153,824 B, SHA 5f5b92f5…: long 1.9-2.6 m edge ash tongues → whole-belt band 36/38/41 %);
build 2 (46,201,792 B, SHA 18b7d2d1…: whole-belt band 41/31/40 %; kept in scratch/build2.* as the alternative — it differs
from build 3 only in four back-edge ash lobe positions). Fast-mode drafts (camera yaw bug, ash too pale).

**Reproduce:** `progress/tmp/hd-s1-ground/venv/bin/python -I tools/author-stage1-lane-hd.py --release --out <field>`
(8192×2048, ~5 min) → `KCA_CYCLES_DEVICE=CPU node tools/blender-run.mjs -- -b --factory-startup --python-exit-code 1
-P blender/build_env_stage1_hdx_lane.py -- --field <field> --out <png dir> [--renders]` → `node tools/hd/ktx2glb.mjs
<png>/env_stage1_hdx_lane.hd.glb <release>/env_stage1_hdx_lane.hd.glb --mode uastc --id env_stage1_hdx_lane --stage 1`
→ `python3 -I progress/tmp/hd-s1-fix/lane/scratch/finish_sidecar.py <release>/env_stage1_hdx_lane.hd.glb`. Capture
helpers: scratch/cap.sh, capclose.sh, metrics_report.py, make_panels.sh, pipeline_build3.sh.

**Notes for F3:** (1) the one remaining same-height boundary on all screens is the back-verge gain step (wK ramps
-3.35..-2.55 in hdLane.js) under the burnt-grass verge; a longer ramp or an x-varied back gain would soften it;
(2) the ruts now read as dark sunken grooves with a lit far wall (key (-.55,.9,.55) is on the camera side), so a
slightly stronger key/rim on the ground will make the cut read pop — forms were judged under the current light;
(3) lane castShadow stays as D2 left it; (4) pools are 2/3/2 at (1.0,-0.74) (8.6,-0.78) | (20.3,-2.21) (26.9,-1.43)
(27.1,2.57) | (39.4,0.93) (47.4,2.76) — hdDressing/hdMargins that seat on `ground()` follow the new relief automatically.
Refs used: centrepieces/ground.png, game-camera/s1.png (wandering ruts), REVIEW.md; refs wanted: none.
All F1 processes exited (Blender, encoders, captures); scratch under progress/tmp/hd-s1-fix/lane/.

### FINAL — delivered: `progress/tmp/hd-s1-fix/huts/release/env_stage1_kit.hd.glb` + `.hd.json`
- GLB 45,778,616 B (+195,852 B vs live, allowance ~2 MB) sha256 `9cd73b9d41913c168daf7408cee108a06db6cb67acc88f866073a1ce4e7ab120`;
  JSON sha256 `ebba12fc3dd767b86661b8a6427dfd820097a06899b4bf9e2beac13bf9d4900a`. Machine-readable: `release/handoff.json`.
  Test switch: `&detail=high&hdtry=env_stage1_kit:hd+json=/progress/tmp/hd-s1-fix/huts/release/env_stage1_kit.hd.glb`.
- hut_5 21,401 tris (≤ 60k; was 14,933), no straw_5 (15-name contract kept), same node frames, opaque bounds within 1e-5 m
  of Low (the fit), two Lambert-compatible materials, KTX2 UASTC+zstd + meshopt -noq exactly as A2.
- Gates: contract audit PASS · house QA on the decoded shipping geometry **WARN, no FAIL** (0 floating parts, 0 debris,
  0 inverted, 0 non-manifold, 0 degenerate, 0 inconsistent; UV overlap/distortion/padding WARNs = A2's shared-study
  design, padding 94,653 px vs A2 94,562) · validate-glb PASS (decoded + PNG source) · hdcheck PASS (material-name WARN as
  A2) · island assert in Mesh.finish() + builder log "inverted islands flipped 0" · other huts: 14/14 meshes byte-identical
  to the live .hd.glb (`release/meshcmp-vs-live.json`) · real-game captures with the candidate: close-up + s0/s1/s2 2P, all
  0 page / 0 console errors on the RTX 5070, every item status `hd`, URL = this file.
- Panels (progress/shots/hd-stage1/F2/): `final-closeup-low-live-f2.png` (rule-5 close-up, Low | live | F2),
  `final-s{0,1,2}-2P-live-vs-f2.png` (board URLs, warm 6000), `final-s1-2P-hut5-crop.png` (1:1 crop), neutral studio
  `final-studio-sheet-low-live-f2.png` + `final-studio-game-low-live-f2.png`, fixed dusk `final-blender-dusk-low-live-f2.png`.
  s0/s2 differ from live only by fire/ember/smoke motion (hut_5 is off those screens; the kit file is the same otherwise).
- Builder verdict (forms only; F3 owns light): at the close-up and at the game camera the regular lattice is gone — sagging
  and snapped ridge, per-bay rafter states, charred alligator stubs, broken front plate over the failed stub post, daub
  mass with burnt tops on the back wall / front-left bay / left end + corner collar, wattle only where the clay fell,
  layered thatch slump on the front-left pitch and a sagging one at the back right, ash-bed floor with the hearth inside
  the door, charred beams (flame roots), fallen thatch heap, rubble, a scorched bench. Not rejected.
- Known limits: the interior is still dark under the current stage light (F3's interior fire light should use
  `huts.5.interiorLight` / `firePit`); the ash bed is a mid-grey clay-study field (no albedo lift; ash reads by value);
  release 1 was rejected by QA (1 inverted island) and rebuilt, so two release bakes ran (no perf runs at all).
- Processes: none left (Blender lock empty; the only running captures are F3's under progress/tmp/hd-s1-fix/f3/).
  refs_used: centrepieces/hut-gutted.png (timber/joint/stone/wattle language), hut-burning.png (interior battens, glowing
  ends, depth); refs_wanted: none.

### F3 checkpoint 2 — tuned look (part A), b2 set measured
- Tuning sets (raw/v1-*, a1-a5, c1, b1, b2): actor rim at 2.4 / two-sided .35 outlined every strap and crease on the
  Brute Brothers at 1:1 (cut paper) → warmer, mostly key-side rim (edge 2.1, width 2.0, base .25, '#ff9a5a'); Gorrim's
  edge-merge 33.9 → 22-24 % on s1 (r1 at 1.9 / .15 fell back to 30.7 %).
- Hearth: 2 pooled point lights at the floor fires (18 cd, 6.5 m) + the hut-material bounce over the 4 nearest hearths
  (gain .45, full hue) + hut chroma .55: hut_3's doorway shows a firelit interior instead of dark purple; a hearth at
  1.1 m height lit the back walls as flat panels → floor-fire height (gradient).
- Smoke bellies (additive, drawn over the smoke) read as smoke lit from below (hut_5 campfire column, roof plumes).
- `&s1hdLook=live` after the edits vs the pre-edit reference: 0.82 % of pixels > 4 luma (run-to-run noise 0.73 %).
- b2 values: near verge 0.93-0.97 × Low, lower 40 % 0.99-1.06, frame bottom 1.08 (s0, s2) / 1.21 (s1; live 1.13) →
  back light flattened to y .03 (the ground wash) for b3.

### F3 checkpoint 3 — part A look final (b5 set + k3 close-ups)
- b3 lesson: a brighter belt LOWERED fighter contrast (the fighters are lighter than the ground; dLow fell) → belt heat
  mild (1.2 / .9); rim middle strength (2.25 / base .3 / width 2.0 / '#ffa870'); hearth 12 cd + hut bounce .55.
- Props sky sheen: three.js uses scene.environmentIntensity (0.1) unless a material has its own envMap → B2's props atlas
  gets envMap = scene.environment (re-synced per frame; hdRender rebuilds the env after the build) at 0.5: plank tops,
  wheel spokes, crate edges read (raw/e-s0-2P). A back light at 2.2 lifted the frame bottom 15 % (backlit grass) → stays 1.1.
- Close-up recipe (closeup.mjs): a hidden hut takes its own fire with it (authored-fire instances, roof-fuel patches,
  fire-kit glows, F3 halos inside its footprint). The board's "watchtower base fire = flat cards" were hut_7's roof-fuel
  patches left floating when D2 hid hut_7 (fuel 4627 vertices hidden here).
- Low sanity (not the gate): Low tier s1 2P after the edits vs the pre-edit reference = 0.65 % pixels > 4 luma (noise).
- `&s1hdLook` default stays 'live' during part A (F1/F2 judge their forms against the board-1 light); flip at part B.

### F3 PART A — result (light, materials, composition on the live assets; High only)
Files (High-only; Low path unchanged: stage1.js gets one `if (hd)` line; every other edit lives in modules only High
imports): src/levels/stages/stage1/hdLook.js (new), stage1/hd.js, stage1/hdLane.js, stage1/hdPlace.js, stage1.js. No
shared code (src/render/** untouched; the light-rig values are set at build time like a stage's `lighting` block and
reset by the next lighting.apply()). Test switch `&s1hdLook=live|f3`; **default still 'live'** (flip at part B).
- Fighter separation: actor rim 2.25 / width 2.0 / 30 % two-sided / '#ffa870' (stage: 1.45 / 1.8 / 0 / '#ffc38b'), back
  light '#ff7a3a' 1.1 near-horizontal [.3, .03, -1] (stage '#ff6a2a' .7). Every fighter's silhouette edge vs what is
  directly behind it improves or holds (tables below; Gorrim s1 edge-merge 33.9 → 25.1 %, dEdge 34.9 → 40.1).
- Fire light: 2 pooled hearth lights at the floor fires (12 cd, 6.5 m) + hut-material bounce (4 nearest, gain .55) + hut
  chroma .55; lane fire bounce on the belt / forecourts 1.2 (board-1 .90), near verge / bottom unchanged; smoke bellies
  (.22) over every hut plume; haze halos above / behind the burning roofs (.16, mostly hidden by roofs and the HUD).
- Watchtower: +2 tongues per deck anchor (own rng), a deck glow, a faster ember stream, a hearth spot. The board's "card"
  read was hut_7's roof fuel floating in D2's close-up: closeup.mjs now hides a hidden hut's fire with it.
- Material identity: props atlas sky sheen (envMap = scene env, 0.5) + hut chroma; cart close-up gains plank / spoke edges.
- Values (tables.md): near verge 0.89-0.95 × Low, lower 40 % 0.95-1.02, frame bottom 1.07 (s0, s2) / 1.19 (s1; board-1
  1.13) / 1.10 (boss). Gates seen in every part-A capture: 0 page / 0 console errors (two ERR_NETWORK_CHANGED blips on the
  box re-run), status 'hd' ×5, no '[perf] light budget' warning.
- Evidence: raw progress/tmp/hd-s1-fix/f3/raw/{ref-live,ref-low}-* (pre-edit) and b5-f3-* (final); close-ups k1-{low,live}-*,
  k3-f3-*; panels progress/shots/hd-stage1/F3/A/ (+ closeups/, tables.md/json). No perf runs (rule 13).
### Value plan — D2 boxes, sRGB luma, 1600x900 High: Low tier / live (board-1) / **F3** (F3 ÷ Low)

| shot | near verge | frame bottom | lower 40 % | back verge | belt | village |
|---|---|---|---|---|---|---|
| s0-1P | 46.1 / 42.1 / **43.7** (0.95) | 22.9 / 22.7 / **24.4** (1.07) | 40.2 / 36 / **38.4** (0.96) | 37.3 / 31.2 / **34.2** (0.92) | 39.7 / 35.7 / **39.2** (0.99) | 56.7 / 56 / **57.2** (1.01) |
| s0-2P | 46.1 / 42.1 / **43.7** (0.95) | 22.9 / 22.7 / **24.4** (1.07) | 40.2 / 36 / **38.5** (0.96) | 37.8 / 31.5 / **34.4** (0.91) | 39.4 / 35.6 / **39.1** (0.99) | 56.7 / 56 / **57.2** (1.01) |
| s1-1P | 42.9 / 39.1 / **40.5** (0.94) | 22.3 / 25.1 / **26.6** (1.19) | 39.1 / 36.7 / **39** (1.00) | 48.4 / 46.1 / **49.7** (1.03) | 41.5 / 37.2 / **40.7** (0.98) | 53 / 48.5 / **50.6** (0.95) |
| s1-2P | 42.9 / 39.1 / **40.5** (0.94) | 22.3 / 25.1 / **26.6** (1.19) | 39.1 / 36.6 / **39.1** (1.00) | 48.5 / 45.6 / **49.4** (1.02) | 41.3 / 37 / **40.8** (0.99) | 53 / 48.5 / **50.6** (0.95) |
| s2-1P | 46.1 / 40.5 / **42.6** (0.92) | 21.7 / 21.5 / **23.2** (1.07) | 38.5 / 34.2 / **36.4** (0.95) | 36.5 / 31.3 / **33.9** (0.93) | 38.9 / 33.6 / **36.2** (0.93) | 53.3 / 52.1 / **53.3** (1.00) |
| s2-2P | 46.1 / 40.5 / **42.6** (0.92) | 21.7 / 21.5 / **23.2** (1.07) | 38.3 / 34.1 / **36.3** (0.95) | 36.7 / 32.3 / **34.8** (0.95) | 38.4 / 33.3 / **36** (0.94) | 53.3 / 52.1 / **53.3** (1.00) |
| boss | 45.6 / 37.8 / **40.8** (0.89) | 32.7 / 34.6 / **36.1** (1.10) | 41.6 / 38.9 / **42.5** (1.02) | 44.9 / 36.5 / **41.7** (0.93) | 43.7 / 42.2 / **47.3** (1.08) | 56.7 / 56.5 / **58.6** (1.03) |

### Fighter vs the pixels directly behind it — Low tier / live / **F3**: dEdge = mean |Δluma| on the silhouette edge, edge-merge = % of edge pixels within ±12 luma, dLow = legs/feet

| shot | fighter | dEdge | edge-merge % | dAll | dLow |
|---|---|---|---|---|---|
| s0-1P | brann | 38.1 / 42.2 / **43** | 21.1 / 15.9 / **14.8** | 47.2 / 51.4 / **50.1** | 37.3 / 32.6 / **32.9** |
| s0-2P | brann | 40.3 / 42.9 / **44.6** | 23.2 / 19.5 / **18.3** | 52.2 / 56.9 / **55.7** | 37.4 / 37.1 / **36.5** |
| s0-2P | gorrim | 37.7 / 32.5 / **34.2** | 23 / 24.7 / **22.4** | 40.6 / 38.3 / **36.8** | 43 / 36.6 / **36.1** |
| s1-1P | brann | 41.4 / 44.4 / **45.9** | 20.4 / 24.8 / **23.2** | 50.4 / 57.6 / **57.6** | 37 / 36 / **36.1** |
| s1-2P | brann | 44.2 / 51.5 / **52.7** | 19.6 / 12.8 / **13** | 56.4 / 61.6 / **62.4** | 38.1 / 39.2 / **41.2** |
| s1-2P | gorrim | 36.9 / 34.9 / **40.1** | 27.6 / 33.9 / **25.1** | 42.2 / 46.8 / **47.6** | 41.3 / 41.5 / **43** |
| s2-1P | brann | 44.4 / 41.8 / **43.2** | 18.2 / 17.6 / **16.8** | 50.5 / 51.1 / **50.3** | 39.4 / 31.1 / **31.5** |
| s2-2P | brann | 42.2 / 50.3 / **51** | 19.7 / 13.7 / **14.9** | 52.2 / 62.8 / **62.5** | 36.4 / 37.7 / **37.5** |
| s2-2P | gorrim | 36.8 / 33 / **35.5** | 22.3 / 28 / **23.4** | 40.2 / 41.4 / **40.3** | 41.7 / 40.1 / **39.7** |
| boss | brann | 51.8 / 51 / **56** | 16.4 / 17.8 / **16.6** | 64.3 / 64.5 / **65.4** | 54.9 / 54.9 / **56.7** |
| boss | gorrim | 41 / 38.8 / **47.1** | 18.4 / 23 / **16.3** | 39.3 / 40.3 / **43.8** | 38.4 / 37.8 / **38.2** |
| boss | marauder (x 46.15) | 45.2 / 48.2 / **59.8** | 20.4 / 21.4 / **16.5** | 56.6 / 59.4 / **63.9** | 53.3 / 56.2 / **63.3** |
| boss | marauder (x 44.14) | 47.2 / 46.3 / **57.9** | 17.2 / 18.5 / **12.9** | 51.9 / 50.2 / **54.2** | 40.9 / 41.4 / **46** |
| boss | marauder (x 47.84) | 53.1 / 53.5 / **62.2** | 17.4 / 18 / **14.8** | 55.3 / 54.5 / **57.3** | 36 / 32.3 / **35.6** |
| boss | boss_brute (x 44.45) | 45.3 / 44 / **54.3** | 17.6 / 20.2 / **14.9** | 53.2 / 53.1 / **56** | 45.3 / 44.3 / **47.4** |
| boss | boss_brute (x 46.62) | 46.3 / 47.7 / **57.9** | 20 / 20.8 / **16.8** | 51.5 / 52.8 / **56.7** | 50.3 / 50.6 / **56.3** |
| boss | marauder (x 41.99) | 51.4 / 55.3 / **63.7** | 15.9 / 13.5 / **10.4** | 61.7 / 78.8 / **77.5** | 45.7 / 51.9 / **51.7** |

### F3 checkpoint 4 — part B integration (before the gates)
- Lowproof base = HEAD at part-B start **979774fb** (read from .git/refs, no git command). Frozen candidate copies
  progress/tmp/hd-s1-fix/f3/cand/ (cand-sha256.txt = the accepted shas: lane 12a74183…, lane json 59dba3ec…, kit
  9cd73b9d…, kit json ebba12fc…).
- Default flipped: `LOOK_DEFAULT = 'f3'` (switch kept: `&s1hdLook=live` = board-1 look). hut_5's sidecar anchors wired:
  hearth at firePit + .45 m, interiorLight[1] as a bounce-only spot (interiorLight[0] sits over the pit).
- F1 lane value plan: soil pigment equals C2's (±5 %); what went is the pale ash (ash pigment median .120 vs .183, cover
  3 % vs 6.7 %). Ash lift (hdLane `s1HdAsh`, F1 geometry + F3 look only): × up to 1.45 on L > .08-.11, capped at board-1's
  ash p99 .229 (never above). D2's verge solver re-run on F1's albedo (vergegainF1.mjs): the shipped near gains already
  meet the Low near-verge albedo mean → no soil gain raised. The rendered deficit is the lost pale coverage → carried by
  fire light: belt pools 1.5 and the smouldering-rafter pools re-baked where hdPlace lays the rafters (z 4.4 / rz 1.5
  instead of z 6.0 / rz 3.1, F3 look only; near-verge heat gain alone mostly lifted the frame bottom, s1 1.43 × Low).
- Back-verge step (F1's s2 caveat): wK edge wanders ±.45 m along x and is .45 m wider (F3 look only).
- Fire-lit haze in hdRender.js: NOT built (timebox). The fog is one global ShaderChunk patch (fog.js), so a High-only term
  means mutating a shared chunk at runtime while three caches programs by key, not by chunk text (stale programs across
  stages / the title); a screen-space pass would duplicate the halo layer. Shipped: halos (.24, raised from .16: a faint
  lit-smoke glow at the roof edges, no glare) + smoke bellies.
- validate-glb (--kind prop): compressed files fail only "texture sizes" (KTX2 read as 0x0); decoded twins PASS all
  (lane release-png 8192, kit qa 4096); hdcheck kit PASS, lane = the 3 authorised 8192×2048 FAILs (checks/).

### F3 checkpoint 5 — part B gate captures done, highgate running
- Gate set (code frozen: progress/tmp/hd-s1-fix/f3/code-sha256-gates.txt; candidates via &hdtry from cand/): High fix +
  Low tier 1600 1P/2P s0-s2, 2560x1440 fix 2P s0-s2, boss fix, melee sheet fix s0 2P, close-ups fix (11 targets) →
  20 captures, 0 page / 0 console errors, every High frame 5/5 'hd', no '[perf] light budget' warning. Low-tier gate frames
  reproduce the pre-edit Low values exactly (near verge 46.1 / 42.9 / 46.1 …).
- Rule 5 close-ups (Low | board-1 | fix, progress/shots/hd-stage1/F3/panels/closeups/): hut_5 reads as a ruined hut (slumped
  wall panel, broken rafters, firelit pit) instead of scaffolding; lane s0-s2 recessed churned ruts, no pale berm lines →
  BOTH candidates ship.
- highgate (one run, --extra &hdtry): load PASS (HD 144.3 MB, 0 errors, cold 110.4 s vs Low assets 77.0 s); fallback
  missing / corrupt ok; stall: 5 assets stalled → 5 warnings (one per asset, the contract), status low, 0 errors — the tool
  expects exactly 1 (its stall route holds every .hd.glb; since the board-1 promotion the live set has 5 files; D2 ran it
  pre-promote with 1). Evict: 358 MB freed per visit, 0 live HD bitmaps.
- highgate done (progress/tmp/hd-s1-fix/f3/highgate/highgate.md): perf PASS — raw 5070 at native 2560x1440 reveal 1.82 ·
  combat 2.10 · cast 2.11 · boss **2.24 ms** (board 1: 2.09; Low assets 1.21-1.57), 266-335 calls, 2.75-3.10 M tris, VRAM
  1055-1205 MB; evict PASS (growth HD +50 tex / +2.8 MB = Low +50 / +2.7); tool verdict FAIL only on the stall-arm warning
  count above. public/_bench/hd-cand-f3 removed by the tool. Lowproof (all 5, ledger/static/captures vs 979774fb) started.
### F3 FIX RELEASE — hand-off for the final board

**Status: RELEASED** (see "What shipped"). Lowproof base 979774fb (HEAD at part-B start). Code hashes at the gates:
progress/tmp/hd-s1-fix/f3/code-sha256-gates.txt. Every gate ran once (rule 13).

#### What shipped (public/assets/models/, sha256 in progress/tmp/hd-s1-fix/live-sha256.txt)
| file | bytes | sha256 | role |
|---|---|---|---|
| env_stage1_kit.hd.glb | 45,778,616 | 9cd73b9d41913c168daf7408cee108a06db6cb67acc88f866073a1ce4e7ab120 | A2 huts + F2 hut_5 rework (other 14 meshes byte-identical) |
| env_stage1_kit.hd.json | 425,462 | ebba12fc3dd767b86661b8a6427dfd820097a06899b4bf9e2beac13bf9d4900a | its sidecar (+ huts.5.firePit / interiorLight / backWall) |
| env_stage1_hdx_lane.hd.glb | 46,185,532 | 12a74183ebe81445b410ca63e9cb360e9ed0e9c953c4fe2615d7d421deb64d24 | F1 lane build 3 (per-screen rut paths, no proud berms) |
| env_stage1_hdx_lane.hd.json | 5,723 | 59dba3ecc947f279a507a47917f9b4b29b69dc73c3082c35413c2ec385bf7ba1 | its informational sidecar (never fetched) |
Unchanged from board 1: env_stage1_hdx_stones / _props / _palisade.hd.glb (D2's shas). HD download 144.3 MiB (151.3 MB) of
the 150 MiB budget (board 1: 145.9 MiB). Manifest stage1 block: one write, bytes hints updated (kit = glb + json).

#### What stayed, and why
- Nothing kept live: both candidates beat the board-1 files at the game camera and close up under the fix light (rule 5;
  panels/closeups/hut_5.png, lane-s0/s1/s2.png). Stones, props, palisade (watchtower) files unchanged. Trees stay Low.
- Fire-lit haze in hdRender.js: not built (timeboxed; reason in checkpoint 4). Halos + smoke bellies ship instead.

#### Code (High only; Low path unchanged — stage1.js gains one `if (hd)` line; everything else is in modules Low never loads)
src/levels/stages/stage1/hdLook.js (new), stage1/hd.js, stage1/hdLane.js, stage1/hdPlace.js, stage1.js. No shared code
touched (src/render/** unchanged; the light-rig values are set at build time like a stage's `lighting` block and reset by
the next stage's lighting.apply()). Test switch `&s1hdLook=live` renders the board-1 look (light, lane heat, ash lift,
back-verge feather and tower extras all off).
- Actor rim 2.25 / width 2.0 / 30 % two-sided / '#ffa870' / fresnel .28 (stage: 1.45 / 1.8 / 0 / '#ffc38b' / .16); back light
  '#ff7a3a' 1.1 at [.3, .03, -1] (stage '#ff6a2a' .7 [.35, .06, -1]).
- Hearth: 2 pooled point lights (12 cd, 6.5 m) at the floor fires / hut_5's firePit (Stage 1 holds 6 point lights, the
  ProgramGuard budget is 8); hut-material bounce over the 4 nearest hearths (gain .55, '#ff9a50', + hut_5 interiorLight[1]);
  HD hut material keeps 55 % of incident chroma (kit.js: 28 %).
- Lane: fire bounce belt / forecourts 1.5 (board-1 .90), near verge / bottom .90; smouldering-rafter pools baked at z 4.4 /
  rz 1.5 (board-1 z 6.0 / rz 3.1); F1-lane ash lift × ≤ 1.45 on ash texels, capped at board-1's ash p99 (.229 linear);
  back-verge step ±.45 m wandering + .45 m wider.
- Haze: halos above / behind the burning roofs (.24), smoke bellies (.22) over every plume. Props atlas sky sheen 0.5.
- Watchtower: +2 shorter tongues per deck anchor, deck glow, a second ember stream, a hearth spot (hdPlace.js).

#### hd.render (unchanged from D2)
`{ shadow: { mapSize: 4096, frustum: [-8, 21.5, 21, -5.2] }, anisotropy: 16, envResolution: 512 }` — AO OFF.

#### Value plan — D2 boxes, sRGB luma, 1600x900 High: Low tier / board-1 / **fix** (fix ÷ Low) — gate set
| screen | near verge | frame bottom | lower 40 % | back verge | belt |
|---|---|---|---|---|---|
| s0 (1P = 2P) | 46.1 / 42.1 / **43.2** (0.94) | 22.9 / 22.7 / **24.1** (1.05) | 40.2 / 36.0 / **36.3** (0.90-0.91) | 37.9 / 31.5 / **35.9** (0.95) | 39.4 / 35.6 / **34.8** (0.88) |
| s1 | 42.9 / 39.1 / **41.9** (0.98) | 22.3 / 25.1 / **23.8** (1.07) | 39.1 / 36.6 / **36.1** (0.92) | 48.3 / 45.6 / **49.7** (1.03) | 41.3 / 37.0 / **36.1** (0.87) |
| s2 | 46.1 / 40.5 / **39.5** (0.86) | 21.7 / 21.5 / **22.4** (1.03) | 38.3 / 34.1 / **32.6** (0.85) | 36.7 / 32.3 / **35.7** (0.97) | 38.5 / 33.3 / **30.6** (0.79) |
| boss | 45.6 / 37.8 / **35.3** (0.77) | 32.7 / 34.6 / **37.0** (1.13) | 41.6 / 38.9 / **39.0** (0.94) | 44.9 / 36.5 / **42.5** (0.95) | 43.7 / 42.2 / **42.1** (0.96) |
Full tables (1P rows, fighters): progress/shots/hd-stage1/F3/panels/tables.md.

#### Fighter vs the pixels directly behind it (fcontrast.mjs) — Low / board-1 / **fix**: edge |Δluma| · edge-merge %
s0 2P Brann 39.8 / 42.9 / **44.2** · 22.9 / 19.5 / **17.9** — Gorrim 37.7 / 32.5 / **34.0** · 22.8 / 24.7 / **21.6**;
s1 2P Brann 44.6 / 51.5 / **52.2** · 19.1 / 12.8 / **11.6** — Gorrim 38.0 / 34.9 / **40.6** · 26.7 / 33.9 / **22.8**;
s2 2P Brann 41.5 / 50.3 / **51.3** · 19.8 / 13.7 / **12.9** — Gorrim 36.4 / 33.0 / **33.6** · 22.3 / 28.0 / **25.6**;
boss: Brute Brothers 45.3 / 44.0 / **55.0** and 46.3 / 47.7 / **57.2** · edge-merge 17.6 / 20.2 / **14.6**, 20.0 / 20.8 / **17.8**;
Gorrim 41.0 / 38.8 / **47.4** · 18.4 / 23.0 / **16.4**.

#### Gates (each run once)
| gate | result | evidence |
|---|---|---|
| validate-glb (--kind prop) | compressed files: only "texture sizes" FAIL (the tool reads KTX2 as 0x0); decoded twins PASS all (lane release-png 8192², kit qa 4096²) | progress/tmp/hd-s1-fix/f3/checks/ |
| hdcheck | kit PASS; lane = the 3 authorised 8192×2048 size FAILs (manifest maxTexture 8192, as board 1) | checks/hdcheck-*.txt |
| captures (gate set, &hdtry = the shipped bytes) | 20 captures, 0 page / 0 console errors, RTX 5070, every High frame 5/5 'hd', no light-budget warning: High + Low tier 1600 1P/2P s0-s2, 2560x1440 2P s0-s2, boss, melee sheet, close-ups ×11 | progress/tmp/hd-s1-fix/f3/raw/g-* |
| close-ups (rule 5) | Low / board-1 / fix: hut_3, hut_5, hut_7, hut_11, watchtower, cart, stones-near, stones-back, lane-s0/s1/s2 | progress/shots/hd-stage1/F3/panels/closeups/ |
| highgate S1 (load, perf, fallback, evict) | load PASS (HD 144.3 MB, cold 110.4 s vs 77.0 s Low assets, HD job 2.0 s, 0 errors); perf PASS raw 5070 at native 2560x1440: reveal 1.82 · combat 2.10 · cast 2.11 · boss **2.24 ms** (board 1 2.09; Low assets 1.21-1.57), 266-335 calls, 2.75-3.10 M tris, VRAM 1055-1205 MB; evict PASS (358 MB freed per visit, 0 live HD bitmaps); fallback missing / corrupt ok, **stall: tool FAIL on its warning count** — its route stalls every .hd.glb and the live set has 5 files since the board-1 promotion → 5 warnings (one per asset, the contract), status low, kit intact, 0 errors | progress/tmp/hd-s1-fix/f3/highgate/highgate.md |
| lowproof all 5 vs 979774fb | (a) ledger PASS 10/10, 81 files, 0 `.hd.` fetches, 0 High-only modules on Low · (b) static PASS 81/81 · (c) captures PASS (cand max share .0865 vs floor .0870, 0 errors) · (d) perf not run (no code Low loads changed) | progress/tmp/hd-s1-fix/f3/lowproof/lowproof.md |
| lowproof on the LIVE state (ledger, static) | static PASS 81/81; ledger 9/10 SAME + s1 1P DIFF on the BASE arm only (ERR_NETWORK_CHANGED on this box: the base page failed to fetch 2 ogre GLBs, 38 vs 40 files; the cand 40 = the base 40 of the full gate run) → stage 1 re-run (ledger + static, not a perf gate): PASS 2/2, 0 `.hd.` fetches, 0 High-only modules | progress/tmp/hd-s1-fix/f3/lowproof-live/lowproof.md, lowproof-live-s1/lowproof.md |
| LIVE (after promote, no &hdtry) | s0-s2 2P: 5/5 'hd' from /assets/models/, F3 look by default, 0 page / 0 console errors, only the 4 pre-existing GLTFLoader warnings; frames = the gate frames within noise (0.9-1.5 % px > 4 luma) | raw/v-fix-s{0,1,2}-2P |

#### Panels (owner + final board): progress/shots/hd-stage1/F3/panels/
- three-way-s{0,1,2}-2P.png — baseline (baseline/high-1600) | board-1 release (979774fb) | fix release (live, no &hdtry), same URL/warm
- board1-vs-fix-s{0,1,2}-2P.png, boss-board1-vs-fix.png (full size)
- high1440/fix-1440-s{0,1,2}-2P.png — one native 2560x1440 per screen
- closeups/*.png — Low | board-1 | fix for hut_3, hut_5, hut_7, hut_11, watchtower, cart, stones-near, stones-back, lane-s0/s1/s2
- melee-fix-s0-2P-sheet.png · tables.md / tables.json (value plan + fighter contrast) · part A: progress/shots/hd-stage1/F3/A/

#### Known issues the board may see
- s2 lower frame at the edge of the value band (near verge 0.86, lower 40 % 0.85 × Low): F1's lane removed the big pale
  ash patches; ash is restored only up to board-1's pigment (never above) and fire pools carry the rest. The boss screen's
  near-verge box is 0.77 × Low (board 1: 0.83): the crowd and its shadows stand over it on the darker ground; lower 40 % 0.94.
- Hut doorways that face the camera head-on (hut_7, hut_11) show their firelit back wall as a pale warm-pink panel (the
  mid-ground depth grade cools / desaturates the hearth light there).
- Fire-lit haze is halos + smoke bellies, not a volumetric fog term (timeboxed, reason above).
- The actor rim is stronger than board 1 (30 % two-sided): at 1:1 on the bosses some interior straps carry a thin warm edge.
- highgate's stall-arm warning count (tool criterion, see Gates). Cold load on this WSL box ~110 s (shader compiles; HD job 2 s).
- lowproof leaves its base worktree progress/tmp/hd/wt-979774fb registered (the tool adds it with `git worktree add`; I may
  not run git): the orchestrator should `git worktree remove --force progress/tmp/hd/wt-979774fb` and prune.
