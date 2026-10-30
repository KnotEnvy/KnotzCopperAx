# Stage 1 "Ashen Wilds" — r34 BASELINE (before the High redesign)

QA runner record, measure-and-capture only. No game, tool or shared file was edited.
Brief: `docs/notes/c2-briefs/hd_r34_stage1_baseline.txt`. Outputs: `progress/shots/hd-stage1/baseline/`.

## Provenance

- HEAD at start: `4034a5b4c64b27efae4c298fa769b1829b22634e` (branch `hd-stages-r34`).
- `git status --short | wc -l`: **7** at the start of this run, **29** when the notes were written (other agents
  editing live). The captures ran against the live tree, so the "before" is the tree as it stood between 18:04 and
  18:25 EDT on 2026-10-30. Anything another agent changed in that window is part of this baseline.
- Dev server: `http://127.0.0.1:5190` (systemd `kca-dev-5190`, active). Never restarted by me.
- GPU: `ANGLE (NVIDIA GeForce RTX 5070, D3D12, OpenGL 4.6)` on every capture and perf run.
- Node: `/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node` (the `fnm env` error line prints on
  every shell call; harmless).

## Commands (exact)

```
# 1. game-camera stills (driver: progress/tmp/hd-stage1-baseline/run-captures.sh A|B|R; scenario still.mjs)
node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann[&p2=gorrim]&screen=K&quality=q&bot=1&pots=0&seed=3" \
  --size 1600x900|2560x1440 --warm 6000 --scenario progress/tmp/hd-stage1-baseline/still.mjs --out <raw>
# 2. melee clip
node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&p2=gorrim&screen=0&quality=high&bot=1&pots=0&seed=3" \
  --size 1600x900 --warm 6000 --frames 60 --step 33 --sheet --mp4 --out <raw>
# 3. close views (scenario close.mjs, rig.manual=true, scenario-only)
node tools/capture.mjs --url "...screen=0&quality=high..." --size 1600x900 --warm 6000 --scenario progress/tmp/hd-stage1-baseline/close.mjs --out <raw>
# 4. inventory (scenario inventory.mjs; High and Low, screens 0-2)
node tools/capture.mjs --url "...screen=K&quality=q..." --size 1600x900 --warm 500 --scenario progress/tmp/hd-stage1-baseline/inventory.mjs --out <raw>
# 5. static GLB inventory (no browser)
node progress/tmp/hd-stage1-baseline/glb-inventory.mjs progress/tmp/hd-stage1-baseline/glb-inventory.json
# 6. perf
node tools/perfbench.mjs --stages 1 --quality low --out progress/shots/hd-stage1/baseline/perf-low
node tools/perfbench.mjs --stages 1 --quality high --size 2560x1440 --out progress/shots/hd-stage1/baseline/perf-high1440
```

Every capture was one at a time per stream (two streams, never more than two capture browsers from this run).
The run's own scripts, logs and raw capture folders are in `progress/tmp/hd-stage1-baseline/` (logs/index.txt has
the timeline).

## Output files

| folder | contents |
|---|---|
| `high-1600/` | `s{0,1,2}-1P-brann`, `s{0,1,2}-2P-brann-gorrim`: `.png`, `.report.json`, `.details.json` (18 files) |
| `high-1440/` | `s{0,1,2}-2P-brann-gorrim` at 2560x1440: `.png`, `.report.json`, `.details.json` (9 files) |
| `low-1600/` | `s{0,1,2}-1P-brann`, `s{0,1,2}-2P-brann-gorrim` (quality=low): `.png`, `.report.json`, `.details.json` (18 files) |
| `melee/` | `sheet.png`, `clip.mp4`, `report.json` (60 frames, 33 ms step, 2P, screen 0, High, 1600x900) |
| `close/` | `hut-burning.png`, `hut-gutted.png`, `watchtower.png`, `palisade.png`, `stones.png`, `cart.png`, `road.png`, `tree.png`, `cameras.json`, `capture.report.json` |
| `inventory/` | `{high,low}-s{0,1,2}.json` (live envGroup walk + info), matching `.report.json` |
| `inventory.json` | consolidated: GLB static parse + live inventories |
| `perf-low/` | `perfbench.json`, `summary.md` (stage 1, Low, 1920x1080 requested) |
| `perf-high1440/` | `perfbench.json`, `summary.md` (stage 1, High, 2560x1440) |

Stills: **15** game-camera stills (6 High 1600, 3 High 1440, 6 Low 1600). Close views: **8**. Melee clip: 1.

## Captures: what is in each frame

Verified on every still's `.details.json`: `card.present = false` at the shot, `bosses = []`, `heroes` present (1 or 2),
`pageErrors = 0`, `consoleErrors = 0`, `gpu` = RTX 5070 (on the accepted run of each). Warm 6000 ms was enough for the
stage card to clear, so no 8000 ms warm was needed. The HUD "STAGE 1 / Ashen Wilds" plate stays on screen; it is HUD,
not the card.

Game camera at every still: `position (x, 3.9, 13.8)` looking at `(x, 1.6, 0)` (stage framing), fov 32.

| screen | census at shot (warm 6 s) | in the frame |
|---|---|---|
| 0 | 2–3 marauders, urn ×3, crate ×2, barrel ×1 | burning thatched hut (centre-back) with roof fire and smoke, the second hut's gable at left, a dead-timber fence and palisade behind, dead trees, the wrecked cart at the right edge, urns and crate on the lane, dusk sky with the castle silhouette and sun, lane ruts and ash in the foreground |
| 1 | 2–3 marauders, 1 Cluckhorn mount, urn ×3, crate ×2, barrel ×1 | gutted hut frame (A-frame rafters) at left, burning hut at right, fire glow low in the middle, rubble and a barrel, palisade and dead trees on the far side, dusk sky |
| 2 | 2–3 marauders, urn/crate/barrel | burning thatched hut framed centrally with a bright fire below it, two huts at the edges (one at right), low palisade fences, crate on the right, the castle sky, a large dark wooden plank in the foreground at the lower left |

No boss on screen 2 at 6 s: the Brute Brothers appear only after the screen's grunts die. The screen-2 stills are the
plain screen, as the brief allows. The perf boss phase does reach the bosses (`bosses 2`, it skips to the last screen).

Per-still `drawingBuffer` (the real size, read from the GL context):
- High 1600 stills: **1600x900** (1:1).
- High 1440 stills: **2560x1440** (1:1).
- Low 1600 stills: **1280x720** (0.8 scale). Low draws at 0.8 of the canvas, even at 1600x900.

## Close views

Scenario `close.mjs`: `rig.manual = true` (scenario-only), camera set directly, then one 50 ms advance. Camera height
3.9 m for all views (the stage camera's height). The pitch is aimed at each piece's own centre, not the stage's 9.5°,
because at 5 m a ground piece would fall out of frame at the stage pitch. `road` uses an explicit 35° pitch.

| view | target (x, z) | camera | look at | pitch | notes |
|---|---|---|---|---|---|
| hut-burning | 4.8, -10.4 (HUTS[1]) | 4.8, 4.39, -5.4 | 4.8, 3.09, -10.4 | 14.6° | camera is inside the roof-fire/plank volume: poor framing (see below) |
| hut-gutted | 17.8, -8.4 (HUTS[2]) | 17.8, 4.26, -3.4 | 17.8, 2.36, -8.4 | 20.8° | |
| watchtower | 31, -19.34 (palisade.js) | 31, 5.06, -14.34 | 31, 4.86, -19.34 | 2.3° | the tower is at x 31, outside screen 0's x-range; it is still "present" and captured |
| palisade | 12, -20.28 | 12, 5.04, -15.28 | 12, 3.34, -20.28 | 18.8° | |
| stones | 9, -5.7 (rubble cluster) | 9, 3.99, -0.7 | 9, 0.49, -5.7 | 35.0° | camera sits on the fight belt; bots can walk into frame |
| cart | 13.2, -4.9 | 13.2, 3.95, 0.1 | 13.2, 0.85, -4.9 | 31.8° | same belt-side camera |
| road | -1.5, -15 (lane) | -1.5, 4.06, -10 | -1.5, 0.56, -15 | 35.0° | a large dark mass fills the centre; the lane ruts read poorly |
| tree | 9.95, -16.17 (nearest dead tree to 12, -9; 7 m off) | 9.95, 4.54, -11.17 | 9.95, 3.64, -16.17 | 10.2° | |

Visual check of the close views: `watchtower` reads well (legs, bracing, the burning platform). `hut-burning` is not a
usable before/after centrepiece: the frame is the roof-fire volume and planking, with no roof hole visible. Also
`road` is dominated by an unidentified dark mass (probably a shadowed prop or the lane's dark patch; not identified
here). Both are worth a second framing before the centrepiece is taken. I did not re-frame them, since the brief
asks for these views as-is.

## Parts inventory

### a. GLB: `public/assets/models/env_stage1_kit.glb` (static parse)

- File: **20,092,788 bytes** (20.09 MB; 19.16 MiB). BIN chunk 20,076,564 bytes. Image payload 11,480,769 bytes.
- **15 meshes**, **108,437 triangles** total, 15 nodes, 2 materials, 4 textures, 4 images.
- Textures (pixel sizes): `Ashen_normal_bake` 2048x2048 (6.41 MB PNG), `Ashen_surface_bake` 2048x2048 (4.18 MB),
  `Ashen_straw_fringe_normal` 1024x512 (0.44 MB), `Ashen_straw_fringe_RGBA` 1024x512 (0.45 MB).
- Materials: `Ashen_baked_thatch_daub_char_stone` (OPAQUE, base + normal), `Ashen_alpha_straw` (MASK, base + normal).

| GLB mesh | tris | material |
|---|---|---|
| hut_3, hut_5, hut_7, hut_11, hut_13, hut_17, hut_19 | 11321, 8036, 11193, 9910, 11569, 7118, 10446 (sum 69,593) | baked thatch/daub/char/stone |
| stone_0, stone_1, stone_2 | 132, 138, 132 (sum 402) | baked thatch/daub/char/stone |
| straw_3, straw_7, straw_11, straw_13, straw_19 | 8782, 4648, 8646, 8507, 7859 (sum 38,442) | alpha straw |

Sidecar `env_stage1_kit.json` (5,897 bytes): top-level keys `version` (2), `revision` ("C2-r16-split-stone-broken-sheaves"),
`fast` (false), `stoneBake` (normal/ao/atlasSize), `huts` (keys 3, 5, 7, 11, 13, 17, 19; per-hut metadata: smoke,
damage, etc.), `triangles` (per-mesh counts). It describes the GLB's baked huts/stones/straw and their damage and smoke
anchors.

### b. Live scene (envGroup), screen 0

Every envGroup mesh is visible, so draws = meshes. Triangles are instanced count × per-instance (static sum, no culling).

| top-level | source | meshes | draws | tris | material(s) |
|---|---|---|---|---|---|
| hut | **GLB** (7 hutBaked + 5 hutStrawCards; tris match the GLB exactly: 108,035 = 69,593 + 38,442) | 12 | 12 | 108,035 | renamed `s1BakedVillage`, `s1AlphaStraw` (Lambert); maps 2048² + 1024x512 |
| rocks | **GLB** `stone_0..2` geometry (132/138-tri instances, 136 instances) | 3 | 3 | 18,246 | `s1BakedVillage`; maps 2048² |
| gravel | **GLB** `stone_0..2` geometry (324 instances) | 3 | 3 | 43,446 | `s1BakedVillage`; maps 2048² |
| terrain | procedural | 1 | 1 | 55,200 | Lambert |
| grass (grassChunk) | procedural | 72 (instanced) | 72 | 290,820 (Low) / 572,094 (High) | Standard |
| palisade | procedural | 1 | 1 | 21,504 | Standard |
| farTrees | procedural | 2 (instanced) | 2 | 35,892 | Standard |
| deadTrees | procedural | 4 (instanced) | 4 | 15,988 | Standard |
| woodProps | procedural | 1 | 1 | 11,041 | Standard |
| distant | procedural | 5 | 5 | 4,684 | Basic |
| brokenPotClusters | procedural | 1 | 1 | 1,344 | Lambert; map 128x128 |
| softForegroundProp | procedural | 6 | 6 | 12 | Basic; map 192x192 |
| fireKit | procedural | 6 (High) / 5 (Low) | 6 / 5 | 1,026 / 986 | Shader; noise 256² |
| s1RoofFuel | procedural | 1 | 1 | 854 | Shader; flipbook atlas 2048² |
| s1AuthoredFire | procedural | 1 | 1 | 2 | Shader; flipbook atlas 2048² |
| lightShafts | procedural | 1 | 1 | 22 / 26 | Shader |
| crows | procedural | 1 | 1 | 18 | Shader |

Per-screen `__KCA.info()` (from the inventory runs, warm 500 ms; `info` is per rendered frame):

| preset | screen | draw calls | triangles (info) | textures | programs | geometries | envGroup meshes | envGroup tris (static sum) |
|---|---|---|---|---|---|---|---|---|
| High | 0 | 123 | 715,053 | 169 | 142 | 132 | 121 | 889,408 |
| High | 1 | 128 | 711,518 | 169 | 142 | 132 | 121 | 889,408 |
| High | 2 | 134 | 793,448 | 169 | 142 | 132 | 121 | 889,408 |
| Low | 0 | 123 | 659,919 | 169 | 141 | 130 | 120 | 608,098 |
| Low | 1 | 127 | 639,974 | 169 | 141 | 130 | 120 | 608,098 |
| Low | 2 | 134 | 697,970 | 169 | 141 | 130 | 120 | 608,098 |

Still-frame info at warm 6 s (1P/2P, for comparison): Low s0 1P: 114 draw calls, 537,759 tris.

Notes: the envGroup is stage-wide, so the mesh list is the same on screens 0-2 (only the wave/prop state changes);
the static tri sum is an upper bound, since nothing is culled. Textures and programs are the same on the three screens.

## Perf (perfbench, stage 1, 20 GPU samples per phase, 20/20 clean every phase)

Raw RTX 5070 column = "est GPU ms"; the ≈1650 Ti column = est × 9.576 (calibration kernels 1.379 / 0.144 ms/draw).

**Low** (`--quality low`, requested 1920x1080, **drawing buffer 1536x864**):

| phase | est GPU ms (RTX 5070) | ≈1650 Ti ms | calls | tris (k) | JS p50/max ms | new programs |
|---|---|---|---|---|---|---|
| reveal | 0.62 | 5.94 | 148 | 882 | 2.1 / 22 | 0 |
| combat | 0.74 | 7.09 | 176 | 1004 | 18.4 / 43 | 0 |
| cast | 0.72 | 6.90 | 192 | 1078 | 3.2 / 25 | 0 |
| boss | 0.86 | **8.24** (max) | 160 | 1153 | 10.7 / 37 | 0 |

Budget (Low, ≈1650 Ti ≤ 12 ms): **pass**, max 8.24 ms.

**High** (`--quality high --size 2560x1440`, **actual drawing buffer 2560x1440**; the earlier 1967x1106 issue did not
happen this run, the `drawingBuffer` in perfbench.json reads 2560x1440):

| phase | est GPU ms (RTX 5070) | ≈1650 Ti ms (not a budget) | calls | tris (k) | JS p50/max ms | new programs |
|---|---|---|---|---|---|---|
| reveal | 1.21 | 11.59 | 151 | 961 | 2.4 / 35 | 0 |
| combat | 1.57 | 15.03 | 178 | 1115 | 14.7 / 66 | 0 |
| cast | 1.53 | 14.65 | 197 | 1184 | 2.5 / 43 | 0 |
| boss | 1.64 | 15.71 | 159 | 1240 | 10.0 / 43 | 0 |

Budget (High at 2560x1440, raw RTX 5070 ≤ 12 ms): **pass**, max 1.64 ms.

Perf observations:
- All phases: 0 new programs during play, passPx 4.13 (Low) and 12.1 (High, 1080p-equivalents).
- JS slices: combat max 43 ms (Low) and 66 ms (High). Both are under the 50 ms rule except High combat at 66 ms.
  The "JS max" column is the per-frame synchronous max, so the High combat frame above 50 ms should be looked at
  before this baseline is used for JS budgets.
- The CV column (ratio 4–12) is the calibration-kernel ratio; it looks large because the ratio is raw frame ÷
  calibration, but every sample was classed clean.
- The brief's perf rule was met on both presets; only the measurement's own noise is the caveat.

## What I looked at (the frames, cold)

- **s0 (2P)**: a thatched hut burning at centre-back, flames through the roof; Brann and Gorrim on the lane with
  a marauder ahead; cart at the right edge, urns and crate on the lane; dead trees and fence line behind; dusk sky.
- **s1 (2P)**: gutted hut skeleton (A-frame rafters) at left, a burning hut at right, a barrel on the lane, the
  palisade and dead trees far back, fire glow low in the middle.
- **s2 (2P)**: centre burning hut with bright fire below, huts at both edges, low palisade, crate at right,
  a wooden plank in the lower-left foreground, castle silhouette in the sky.

## Odd things, retries, and what I did about them

1. **My accidental runs (cleaned up).** I ran `tools/capture.mjs --help` and `tools/perfbench.mjs --help`. Neither
   accepts `--help`, so both ran for real: a default title capture (wrote `progress/tmp/capture/shot.png` and
   `report.json`, both deleted) and a perfbench (stopped by TaskStop; its `public/_bench/cand` build deleted, and its
   `progress/tmp/perf/bench/2026-10-30T21-58-29` output deleted). Nothing of theirs was touched.
2. **Dev-server refusal and a mid-edit 500 (retried).**
   - `high-1600/s2-1P-brann` (first attempt): 8 console errors: `ERR_CONNECTION_REFUSED` ×3 and dynamic-import
     failures on `enemies/boss_brute`, `enemies/ogre`, `spells/brann`. Retried after 60 s; the second run is clean
     (0/0, RTX 5070). The original is replaced.
   - `low-1600/s1-2P-brann-gorrim` (first attempt): HTTP 500 on `src/game/Flow.js` and `StageRunner.js`, so 0 heroes
     and an empty mode. This was another agent's file mid-edit. Retried after 60 s; the second run is clean
     (0/0, 2 heroes). The original is replaced.
3. **Close-view scenario bugs (fixed and re-run).** Two runs failed with `ReferenceError` from my own scenario: first
   `DIST`, then `CAM_H`, both module constants used inside `page.evaluate`. Fixed by passing them through the view
   objects. The final run is rc=0 with 0 page errors and 0 console errors.
4. **Real GPU/ERR checks:** no WebGL context loss, no `gpuEvents`, no readback garbage, no GPU resets in any report.
5. **Hut-burning and road framing** (see Close views): two of the eight views need a second framing before they serve
   as before/after centrepieces. I did not change the camera plan.
6. **No boss on screen 2** at the 6 s still (the grunts are still alive), so the screen-2 stills show the plain screen.
7. Dev server stayed `active` the whole run; I did not restart it.

## Clean-up

- `public/_bench/cand` (mine, from the perf run) deleted. `public/_bench/hd-cand` and `public/_bench/hd-base-0609b503`
  belong to another agent and were left alone.
- Stray: a perfbench (`--quality high --size 2560x1440`, another agent's) and an extra chrome were running when I
  checked; not mine, left alone.
- No processes I started remain (`run-captures.sh` and `run-perf.sh` finished).
