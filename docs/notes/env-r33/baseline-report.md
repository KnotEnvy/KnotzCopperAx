# env-r33 baseline: stage4-env, then stage2-env (step a, fresh baselines only)

Runner: Haiku 5.5 test sub-agent, no subagents started. Repo `/home/knotz2/code/KnotzCopperAx`, branch `environments-r33`, HEAD `b3d34c84d638681e84ef34782ad7052d476b04ef`.
No scene edits, promotion, boards, commits, pushes, branch switches, worktrees, Blender, or `publish-github.mjs`. Dev server `:5190` (`kca-dev-5190`) was up (HTTP 200, `systemctl --user is-active` = active) at start and end; it was never restarted or killed.

Working directory for this step: `progress/tmp/env-r33-baseline/` (scripts, scenario, logs, immutable build, asset snapshot, source snapshot, perf output). Evidence: `progress/shots/stage4-env/env-r33-baseline/` and `progress/shots/stage2-env/env-r33-baseline/`.

## 1. Git state and hashes

Git at start (`git status --short`): only untracked `docs/notes/c2-briefs/env_r33_baseline.txt`, `docs/notes/c2-briefs/env_r33_orchestrator.txt`, `docs/notes/env-r33/`. No tracked file modified. Same state at end.

Stage source sha256 (21 files: `src/levels/stages/stage4.js`, `stage4/*.js` (castle, fx, ground, kit, layout, rain, ringout, setpieces, shading, storm), `src/levels/stages/stage2.js`, `stage2/*.js` (distant, herd, ringout, shell, tortoise, village, water), `src/levels/EnvKit.js`, `src/levels/LevelDirector.js`) are in `progress/tmp/env-r33-baseline/hashes-before.txt`. A byte-for-byte copy of the same 21 files is in `progress/tmp/env-r33-baseline/src-snapshot/`. After all captures and perf runs, every live file was compared with its snapshot copy: 21 compared, 0 differing.

Live environment assets (both verified again after the runs):

| file | sha256 |
|---|---|
| public/assets/models/env_stage4_kit.glb | d00e4884f20282fe182fc311f9802ad96b7994972f67621d3c3044950a1e3eb6 |
| public/assets/models/env_stage2_tortoise.glb | 5e73059ac65895f296b84799585f71918b07a408f7b9bc3d1143d8b89b3512cd |

Asset copies for later A/B: `progress/tmp/env-r33-baseline/assets-snapshot/` (both GLBs + `SHA256SUMS`, verified against the live hashes above).

Limitation: `tools/perfbench.mjs` serves `/assets/...` from the live `:5190` public directory, not from the snapshot. The perf run was therefore measured against the live assets, which were unchanged during the run (hashes above). A later A/B on models is valid only if the snapshot is restored over the live file for that run, or the live file is confirmed unchanged.

## 2. Immutable baseline build

Built with the fixed Node binary and the perfbench config, output to a private directory (no `public/_bench`, no worktree):

```
N=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node
PB_OUT=$PWD/progress/tmp/env-r33-baseline/dist-base $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
```

Output: `progress/tmp/env-r33-baseline/dist-base/` (3.2 MB, exit 0, log `progress/tmp/env-r33-baseline/logs/build-base.log`). `public/_bench` does not exist. Used later with `perfbench.mjs --dist <that dir>`. `--baseline HEAD` was not used.

## 3. Captures (1600x900, seed 1, bot=1, `tools/capture.mjs` only, strictly serial)

Driver: `progress/tmp/env-r33-baseline/scripts/captures.sh`. Scenario: `progress/tmp/env-r33-baseline/scenarios/window.mjs` (run through `--scenario`). It records, per run, `details.json`: camera position, quaternion, fov, near, far, aspect; every hero's position, HP and alive state; enemy count and types; boss-camera state and boss FSM names; `__KCA.info()` (draw calls, triangles, errors); sampled every 6 frames plus start and end. Boss runs also record how many 250 ms advances it took to spawn the boss.

Common command shape (serial):
```
env FRAMES=<n> STEP=<ms> BOSS=<0|1> node tools/capture.mjs --url "/?mode=stage&<query>&seed=1&bot=1" --out <dir> --size 1600x900 --warm 8000 --frames <n> --step <ms> --every <k> --sheet --mp4 --scenario <window.mjs>
```

- Warm 8000 ms before the first frame, so the large stage title card has cleared from sampled sheets after the start (see §8.4: frame_0000 still shows the small HUD stage badge and, in some runs, the large card; the boss name banners are expected).
- Non-boss screens: 36 frames x 250 ms (9 s game time), sheet every 3rd frame.
- Boss screens (`BOSS=1`): god mode, non-boss enemies killed every 250 ms until `g._bossCam` starts (same filter as `tools/scenarios/boss_intro_full.mjs`), then 120 frames x 250 ms (30 s), sheet every 10th.
- Tours (no `screen=` param, bot progresses through the stage): 120 frames x 500 ms (60 s), sheet every 10th.

Every run: `ok: true`, `pageErrors: 0`, `consoleErrors: 0`, no `CAPTURE FAILED`, GPU reported as `ANGLE (... NVIDIA GeForce RTX 5070 ...)`, no context-loss events.

### Evidence index (22 runs, all complete)

Each run directory holds `sheet.png`, `clip.mp4`, `frame_NNNN.png` (kept frames), `report.json`, `details.json`. Log per run in `progress/tmp/env-r33-baseline/logs/<run>.log`.

| run | scene | heroes | window | boss spawned (advances) | warnings | evidence dir (under progress/shots/) |
|---|---|---|---|---|---|---|
| s4-scr0-1P-brann | Stage 4 screen 0 moat causeway | Brann | 9 s | n/a | 4 | stage4-env/env-r33-baseline/s4-scr0-1P-brann |
| s4-scr0-2P-brann-seraphine | screen 0 | Brann + Seraphine | 9 s | n/a | 4 | .../s4-scr0-2P-brann-seraphine |
| s4-scr1-1P-gorrim | screen 1 gatehouse | Gorrim | 9 s | n/a | 0 | .../s4-scr1-1P-gorrim |
| s4-scr1-2P-gorrim-seraphine | screen 1 | Gorrim + Seraphine | 9 s | n/a | 0 | .../s4-scr1-2P-gorrim-seraphine |
| s4-scr2-1P-seraphine | screen 2 courtyard | Seraphine | 9 s | n/a | 0 | .../s4-scr2-1P-seraphine |
| s4-scr2-2P-brann-gorrim | screen 2 | Brann + Gorrim | 9 s | n/a | 4 | .../s4-scr2-2P-brann-gorrim |
| s4-scr3-1P-brann | screen 3 grand stair (boulder chase) | Brann | 9 s | n/a | 4 | .../s4-scr3-1P-brann |
| s4-scr3-2P-seraphine-gorrim | screen 3 | Seraphine + Gorrim | 9 s | n/a | 0 | .../s4-scr3-2P-seraphine-gorrim |
| s4-scr4-1P-brann-boss | screen 4 inner gate, Varkhul | Brann | 30 s | yes (229) | 4 | .../s4-scr4-1P-brann-boss |
| s4-scr4-2P-seraphine-gorrim-boss | screen 4, Varkhul | Seraphine + Gorrim | 30 s | yes (167) | 0 | .../s4-scr4-2P-seraphine-gorrim-boss |
| s4-tour-1P-gorrim | bot tour from screen 0 | Gorrim | 60 s | n/a | 0 | .../s4-tour-1P-gorrim |
| s4-tour-2P-brann-seraphine | bot tour | Brann + Seraphine | 60 s | n/a | 4 | .../s4-tour-2P-brann-seraphine |
| s2-scr0-1P-brann | Stage 2 screen 0 shell crossing | Brann | 9 s | n/a | 4 | stage2-env/env-r33-baseline/s2-scr0-1P-brann |
| s2-scr0-2P-brann-seraphine | screen 0 | Brann + Seraphine | 9 s | n/a | 4 | .../s2-scr0-2P-brann-seraphine |
| s2-scr1-1P-gorrim | screen 1 lip fight | Gorrim | 9 s | n/a | 0 | .../s2-scr1-1P-gorrim |
| s2-scr1-2P-gorrim-seraphine | screen 1 | Gorrim + Seraphine | 9 s | n/a | 0 | .../s2-scr1-2P-gorrim-seraphine |
| s2-scr2-1P-seraphine | screen 2 (head reveal) | Seraphine | 9 s | n/a | 0 | .../s2-scr2-1P-seraphine |
| s2-scr2-2P-brann-gorrim | screen 2 | Brann + Gorrim | 9 s | n/a | 4 | .../s2-scr2-2P-brann-gorrim |
| s2-scr3-1P-brann-boss | screen 3, Hollow Knight Captains | Brann | 30 s | yes (176; 2 captains) | 4 | .../s2-scr3-1P-brann-boss |
| s2-scr3-2P-seraphine-gorrim-boss | screen 3, Captains | Seraphine + Gorrim | 30 s | yes (115; 2 captains) | 0 | .../s2-scr3-2P-seraphine-gorrim-boss |
| s2-tour-1P-gorrim | bot tour | Gorrim | 60 s | n/a | 0 | .../s2-tour-1P-gorrim |
| s2-tour-2P-brann-seraphine | bot tour | Brann + Seraphine | 60 s | n/a | 4 | .../s2-tour-2P-brann-seraphine |

Warnings: every warning is `THREE.GLTFLoader: Missing min/max properties for accessor POSITION` (4 per run). They appear only in runs that include Brann and never in Gorrim-only or Seraphine-only runs on the same stage (e.g. s4-scr2-1P-seraphine = 0, s4-scr2-2P-brann-gorrim = 4). The stage kit is loaded in every stage 4 run, so the kit is not the likely source. The source GLB was not identified; this is recorded, not diagnosed.

Boss details (from `details.json`):
- Stage 4 Varkhul, 1P Brann: `boss_varkhul` starts in `bossIntro` at x 90.2, ends `idle` at x 87.2; 2 enemies left; Brann alive.
- Stage 4 Varkhul, 2P Seraphine + Gorrim: starts `bossIntro` at x 90.2, ends `idle` at x 89.4; 2 enemies left; both heroes alive (Seraphine HP 9.6, Gorrim HP 28.4 at the end; god mode was on).
- Stage 2 Captains, 1P Brann: two `boss_captain` entities enter at x 70.0 / 62.4, end in `attack` near x 56–58.
- Stage 2 Captains, 2P: same two captains, end in `attack` near x 56–60.

Camera and framing for matching later panels: `details.json` in each run records the exact camera pose (position, quaternion, fov) and hero positions at start and end. Use `start.cam` and `start.heroes` in a run's `details.json` to rebuild a matched panel.

### Full-resolution crops (1600x900 source frames, ffmpeg crop)

- `progress/shots/stage4-env/env-r33-baseline/crops/s4-scr0-masonry-wall-crop.png`: moat screen wall and flagstones (from s4-scr0-1P-brann frame_0000), crop 700x330 at (0,300). Reviewed.
- `progress/shots/stage4-env/env-r33-baseline/crops/s4-scr2-serpent-statue-crop.png`: courtyard upper wall, banner and torch (from s4-scr2-1P-seraphine frame_0000), crop 560x420 at (1040,0). Reviewed. **It does not contain the cobra statue**: the statues sit outside this crop. A focal-sculpture close crop still needs to be made (see section 6).
- `progress/shots/stage2-env/env-r33-baseline/crops/s2-scr0-village-water-rim-crop.png`: water rim and stilt village (from s2-scr0-1P-brann frame_0000), crop 560x330 at (0,120). **Written, not reviewed.**
- `progress/shots/stage2-env/env-r33-baseline/crops/s2-scr2-shell-neck-bands-crop.png`: neck bands and shell patch (from s2-scr2-1P-seraphine frame_0000), crop 600x420 at (700,0). Reviewed.

Not made: a Stage 4 boss-arena crop, and a Stage 2 Captains crop.

## 4. Fresh visual findings (current scenes at 1600x900; not history, no scores)

Sheets inspected: s4-scr0-1P-brann, s4-scr2-2P-brann-gorrim, s4-scr4-1P-brann-boss, s2-scr0-1P-brann, s2-scr3-1P-brann-boss, s2-tour-2P-brann-seraphine (and the crops above). The other runs were checked through their reports and details files only, not visually.

Stage 4 (Serpent Keep Gates):
- Masonry: the walls read as one repeated brick course with thin, clean mortar lines in the courtyard and the moat wall. Block size looks uniform across the visible wall. The walls are not heavily stained and show little visible rain wetness. The moat screen's lower wall is cool blue-grey and the courtyard's brick is warmer. Torches and braziers give clear warm pools on the flagstones.
- Floor: blue-grey wet flagstones with bright specular streaks from the rain. Strong rain streaks across the whole frame.
- Boss screen: Varkhul (dark gold armour, red cape) reads clearly against the courtyard. The banner, the cobra statues, the wall lamps and the flagstones form the background. Heroes and foes read at this scale.
- Focal sculpture (serpent statues): visible in the courtyard sheets as dark figures on pedestals with a coil shape. The current crops do not show them close up. A close before/after is still needed (see section 6).

Stage 2 (Shellback Crossing):
- Shell: the keratin bands are visible on the neck, as horizontal ribbed bands, and on the shell as concentric ring patches. The neck crop shows a bullseye-style ring on the shell in the lower right; this is the tree-ring read the board flagged.
- Head: a dark, mossy, dome-like head with yellow eyes and a pale mouth. Reads as a creature, but it is blobby at this scale.
- Water: the water rim is visible in screen 0 as a flat cyan band along the bottom of the frame. The rim meets the shell without visible foam in this window.
- Village: stilt houses, lanterns and a rope bridge are present on the shell. They read small at 9 s windows and are partly hidden by fighters.
- Boss screen: the two Hollow Knight Captains (gold and blue armour, white plumes, shields) read clearly on the shell.

Heroes: Brann, Gorrim and Seraphine each appear in at least one 1P or 2P run per stage.

## 5. Performance

Commands (run after all captures finished, serial):
```
N=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node; D=$PWD/progress/tmp/env-r33-baseline/dist-base
$N tools/perfbench.mjs --dist $D --stages 1,2,3,4,5 --phases reveal,combat,cast,boss --quality low --size 1920x1080 --out $PWD/progress/tmp/env-r33-baseline/perf-low
$N tools/perfbench.mjs --dist $D --stages 4,2 --phases reveal,combat,cast,boss --quality high --size 2560x1440 --out $PWD/progress/tmp/env-r33-baseline/perf-high
```
Driver: `progress/tmp/env-r33-baseline/scripts/perf.sh`. Logs: `progress/tmp/env-r33-baseline/logs/perf-low.log`, `perf-high.log`. Output: `perf-low/`, `perf-high/` (`summary.md`, `perfbench.json`). Reference scale: `reference.scale` 9.576 (GTX 1650 Ti reference). Players brann + seraphine. Samples: 20 clean GPU samples per row, 0 new programs, `errors: []` on every run (no errors in `perf-low.log` or `perf-high.log`).

**Effective resolution (verified from `perfbench.json` census.drawingBuffer, not the viewport):**
- Low requested 1920x1080 → actual drawing buffer **1536x864, pixelRatio 0.8** (`renderScale: 0.8` on the low tier, `src/core/config.js:62`).
- High requested 2560x1440 → actual drawing buffer **1967x1106, pixelRatio 0.769** (`pixelBudget: 1920*1080*1.05` on the high tier, `src/core/config.js:61`, caps the buffer to the budget).

So the gates were measured at the game's shipped render budget, not at native 1080p or 1440p. A native-resolution measurement would be higher and was not run (no source change was made).

Low, 1920x1080 (raw = RTX 5070 estimated GPU ms; ≈1650 Ti = raw x 9.576 scale):

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 0.61 (5.84) | 0.74 (7.09) | 0.72 (6.90) | 0.86 (8.24) |
| 2 | 0.69 (6.61) | 0.86 (8.24) | 0.82 (7.85) | 0.89 (8.52) |
| 3 | 0.85 (8.14) | 0.84 (8.04) | 0.82 (7.85) | 0.73 (6.99) |
| 4 | 0.70 (6.70) | 0.80 (7.66) | 0.90 (8.62) | 0.91 (8.71) |
| 5 | 0.84 (8.04) | 0.91 (8.71) | 0.90 (8.62) | 0.96 (9.19) |

Gate Low ≤12 ms on the ≈1650 Ti column: **pass**, max 9.19 ms (stage 5 boss). Stage 4 max 8.71 (boss); stage 2 max 8.52 (boss).

High, 2560x1440 (stages 4 and 2, all phases; raw = RTX 5070 estimated GPU ms; ≈1650 Ti in brackets):

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 4 | 0.95 (9.10) | 1.13 (10.82) | 1.24 (11.87) | 1.24 (11.87) |
| 2 | 0.99 (9.48) | 1.28 (12.26) | 1.20 (11.49) | 1.24 (11.87) |

[AMENDED, see §8: this High table used the shipped 1967x1106 cap, not 2560x1440. Historical only; it does not certify native 1440p.] Gate High ≤12 ms raw (RTX 5070): **pass** at the capped buffer, max 1.28 ms (stage 2 combat). The ≈1650 Ti column for stage 2 combat is 12.26, above 12; the gate as written is the raw column, so this is reported, not counted as a failure.

Other perf facts from the summaries: render-target passes are 4.13 1080p-equivalents at Low and 7.97 at High (the same for every stage, set by the drawing buffer above); `new prog` 0 everywhere; allocations 155–1,135 KB/frame (highest in stage 4 combat/cast at High); JS p50 1.3–20 ms, with max 131 ms in stage 2 combat at High (one JS slice over 50 ms; the JS column is the 1650-laptop CPU normalised value). A/B columns are blank, since no `--baseline` run was requested.

## 5a. Amendment note

The High pass in §5 is for the capped buffer (1967x1106) and must not be read as a native 1440p pass. Native results are in §8.

## 6. Open gaps and next steps (for the orchestrator, not done here)

1. Stage 4 focal sculpture: the cobra/serpent statues were not captured in a close crop. Before any later fix, make a close before/after crop at the stage camera with `details.json` camera pose.
2. Stage 2 village/water-rim crop is written but not yet inspected.
3. Stage 4 boss-arena crop not made; Stage 2 Captains crop not made.
4. The GLTF accessor warning on Brann runs is not diagnosed. Identify the source GLB before any change to Brann's model.
5. Perf gates are measured at the shipped render budget (1536x864 Low, 1967x1106 High). If the owner wants native-resolution gates, that needs a new measurement and a decision on the cap.
6. Asset dependency: the perf build reads live assets from `:5190`. Any A/B after an asset change needs the snapshot restored first.

## 7. Cleanup and processes

- No `public/_bench` output was created or remains. The perf runs used the immutable `dist-base` directory only.
- No captures or perf processes are still running (checked with `pgrep`, empty).
- `:5190` was not started, stopped or restarted by this run; it returned HTTP 200 at the end.
- No subagents, no Blender, no preview browser tools, no git writes.
- Files created by this run: `progress/tmp/env-r33-baseline/` (scripts, scenarios, logs, dist-base, assets-snapshot, src-snapshot, perf-low, perf-high, hashes), `progress/shots/stage4-env/env-r33-baseline/`, `progress/shots/stage2-env/env-r33-baseline/`, and this report.

## 8. Closure (step a, second pass by Haiku 5.5 closure runner; no source, asset or commit changes)

Scope: only the gaps listed in `env_r33_baseline_close.txt`. Original captures, frames and the immutable build were not overwritten.

### 8.1 Native High 2560x1440 (stages 4 and 2, all phases)

Command (scratch copy of `tools/perfbench.mjs`, identical measurement code; only the buffer override and asset routing added):
```
N=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node; B=progress/tmp/env-r33-baseline
$N $B/scratch-perf/perfbench-native.mjs --dist $B/dist-base --stages 4,2 --phases reveal,combat,cast,boss --quality high --size 2560x1440 --native --asset-snapshot $B/assets-snapshot --out $B/perf-high-native
```
Override (the r32 pattern, applied to the page after `setManualClock`): `R.quality = {...R.quality, pixelRatio:1, pixelBudget:2560*1440, renderScale:1}; R.resize();` then an assert that `drawingBufferWidth x drawingBufferHeight` is exactly 2560x1440. The assert passed on every page; `census.drawingBuffer` = `[2560,1440]` in all 8 rows. Low was not rerun. The shipped config, `src/core/config.js`, is unchanged.

Results (`perf-high-native/summary.md`, `perfbench.json`; 20 clean GPU samples per row, 0 new programs, 0 errors, 0 page or console errors):

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 4, raw RTX 5070 est ms | 1.32 | 1.59 | 1.79 | 1.73 |
| 4, ≈1650 Ti ms | 12.64 | 15.23 | 17.14 | 16.57 |
| 2, raw RTX 5070 est ms | 1.41 | 1.86 | 1.74 | 1.72 |
| 2, ≈1650 Ti ms | 13.50 | 17.81 | 16.66 | 16.47 |

- **Native High raw maximum: 1.86 ms (stage 2, combat).** This passes the raw ≤12 ms gate.
- **Native High ≈1650 Ti maximum: 17.81 ms (stage 2, combat).** Informational only: this is not a gate or an open gap. The ≈1650 Ti limit applies to Low. Native High passes its required raw RTX5070 gate; Low separately passes every stage×phase at the shipped Low scale.
- Measured JS p50 and max (1650-laptop CPU normalised) include a 117 ms slice in stage 4 combat and 137 ms in stage 2 combat. Those are noted, not diagnosed.
- Asset routing: the stage 4 kit was served from the snapshot with SHA256 `d00e4884…` (10,985,388 B) and the stage 2 GLB with `5e73059a…` (1,928,892 B). Both match `assets-snapshot/SHA256SUMS`. Live `public/assets/models/*.glb` hashes were rechecked after the run and are unchanged. The route is a per-context Playwright fulfil, so the live files were never served to the baseline arm.
- Each run's `assetRoutes` record is in `progress/tmp/env-r33-baseline/logs/perf-high-native.log`.

**Historical only:** the 1967x1106 High table in §5 is the shipped-cap measurement and is not a native 1440p result.

### 8.2 Sheets and crops

- All 22 baseline `sheet.png` files have now been viewed. The original runner inspected 6 of them. I count 16 newly viewed, not 14 as the brief states.
- Stage 4 cobra crops, `progress/shots/stage4-env/env-r33-baseline/crops/`:
  - `s4-scr2-cobra-left-pedestal-crop.png` (240×330 at x740 y240) and a 3× version. The hood is a smooth ellipsoid. The coil is stacked rounded lumps and reads as zipper-like rings. The pedestal is a plain box with a bevel.
  - `s4-scr2-cobra-right-pedestal-crop.png` (230×330 at x1280 y240). Mostly occluded by rain and a specular glint.
  - Source: `s4-scr2-2P-brann-gorrim/frame_0000.png`.
- Stage 2 crops, `progress/shots/stage2-env/env-r33-baseline/crops/`:
  - `s2-scr2-neck-rectangular-patch-crop.png` (420×210 at x1080 y270). A flat olive panel with a hard straight edge against the neck bands.
  - `s2-scr0-waterline-rim-left-crop.png` and `-right-crop.png` (800×180 each at y720). No continuous white foam band at the shell waterline. The mottled whitish water is distant water texture. The brown shapes at the waterline are not identified.
- Every crop's source frame, rectangle and matched sample is recorded in `crops/crops-index.json` in each folder.
- Not made: a Stage 4 boss-arena crop and a Stage 2 Captains crop. Both need a new frame from an existing run, and I did not take one.

### 8.3 Visual findings from the newly viewed sheets (current scenes, no scores)

- Stage 4: the masonry is a uniform course with clean, thin mortar in the moat and courtyard walls. The cobra statues sit on dark pedestals with rounded coils. Torch pools are warm; the flagstones are cool and wet.
- Stage 2: the bullseye rings repeat across the shell in every tile. Stilt houses, lanterns and barrels sit on the shell. The village is small and partly hidden by fighters in the 9 s windows. The waterline has no visible foam.
- The boss runs show Varkhul and the two Hollow Knight Captains reading clearly against the background.

### 8.4 Metadata corrections

- `details.start` is recorded before the first 250 ms advance (tick 480). Frame `frame_0000.png` is captured after the advance, so it matches `details.samples[f=0]` (tick 495). `start.cam` is not the exact pose of any frame. Use `samples[0]` for `frame_0000`.
- The title card claim in §3 is amended. The large stage card has cleared from the sampled frames after the start. `frame_0000` still shows the small HUD stage badge, and in some runs the large card. The boss name banners are expected.
- Tour coverage: the tours stay on screen 0. Stage 4 camera x is about 4–9, and stage 2 is about 1–7. Screens 1–3 were captured individually, and the boss screens separately. The tours do not show the whole stage, and this report does not claim they do. Stage extents against the layout were not verified.

### 8.5 Later A/B harness

- Scratch harness: `progress/tmp/env-r33-baseline/scratch-perf/perfbench-native.mjs` (with its calibration copy). It imports the shared tools by absolute path and writes no shared files.
- Options: `--native` (High buffer = size) and `--asset-snapshot <dir>` (serve the two GLBs from the snapshot, verified by SHA256 on each response; a mismatch throws). Both are baseline-arm only and default off.
- Validated on this run. The `candidate` target here is the baseline build, so the served hashes are the baseline hashes.
- Limitation: a candidate arm must not use these options unless the candidate assets are also snapshotted. A candidate asset run needs its own snapshot directory.

### 8.6 Cleanup and processes

- :5190 returned HTTP 200 after the run. `kca-dev-5190` is active. It was not restarted, killed or pattern-killed.
- `pgrep` shows no running perfbench, capture or Blender processes.
- `public/_bench` does not exist.
- No git writes. Only untracked files were created, under `progress/tmp/env-r33-baseline/`, `progress/shots/*/env-r33-baseline/crops/` and this report.
- No subagents, no Blender, no preview browser tools.

### 8.7 Report

Report path: `docs/notes/env-r33/baseline-report.md` (§8 is the closure).

**Exact native High maximum (raw RTX 5070): 1.86 ms (stage 2, combat), PASS.** Low all-stage maximum9.19ms approximate1650Ti, PASS. Stage4 nativeHigh max1.79ms. No tier-performance decision required.

### 8.8 Orchestrator acceptance and A/B caveat

Baseline accepted for reference/blueprint planning. Parent inspected courtyard fullframe, Stage2 screen0/screen2 fullframes, corrected cobra crop and neck patch crop. The missing optional boss crops are not a blocker: boss fullframes/sheets exist. Tours cover screen0; use individual screen evidence for full stage coverage. Select unobstructed sampled frames for boards rather than claiming every early frame has no large card. Brann accessor warnings remain recorded and frozen actor assets remain untouched.

The scratch harness option `--asset-snapshot` routes globally for that invocation, despite its baseline-only comment. For release A/B, run separate invocations with the appropriate baseline or candidate snapshot, or explicitly scope routing per arm. Never pass baseline assets to the candidate arm. `--native` must apply equally to BOTH High arms. Re-measure baseline and candidate in the same release session. Existing JS spikes remain disclosed for comparison.
