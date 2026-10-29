# env-r32 baseline: stage5-env (step a), then stage3-env

Runner: Haiku 5.5 medium, replacement baseline runner. Repo HEAD `44926e0ffa41f49c6cc2ff491ae78b796928a97d`, branch `environments-r32`. Read-only with respect to git (no commit, switch, worktree or publish). No Blender, no builds for promotion, no edits to stage sources, assets, tools or STATE.md. Dev server `:5190` was used as is (responded 200 at start, never stopped or restarted).

## 1. Source and asset hashes

Recorded in `progress/tmp/env-r32-baseline/hashes-before.txt` (sources + live assets before captures) and `hashes-after.txt` (live assets after perf; unchanged).

| file | sha256 |
|---|---|
| public/assets/models/env_stage3_eagle.glb | 7b9235f4d5b7dc4a8c2d89e89e071b1b69ca0870aa298ceb2dd0673010d9aac0 |
| public/assets/models/env_stage5_kit.glb | 9744a71bf38fc9ff85b34442ee71a33c9f1dc91dd200b7a07c599623ef9d944b |

Stage source sha256s (stage5.js, stage3.js, stage5/*.js, stage3/*.js, EnvKit.js, LevelDirector.js) are in `progress/tmp/env-r32-baseline/hashes-before.txt`. Source copies are in `progress/tmp/env-r32-baseline/src-snapshot/`.

Asset snapshot (for later same-session A/B): `progress/tmp/env-r32-baseline/assets-snapshot/` (both GLBs + `SHA256SUMS`, copies verified against the live hashes above).

Limitation for the release owner: the perf build serves `/assets/...` from the live `:5190` public directory, not from the snapshot. A later A/B is only valid for models if the live assets are not promoted in between, or if the snapshot is copied over the live assets for that run.

## 2. Immutable baseline build

Built with the fixed Node binary and `tools/perfbench.vite.mjs` (`PB_OUT` set, no worktree, no `public/_bench` output):

```
N=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node
PB_OUT=$PWD/progress/tmp/env-r32-baseline/dist-base $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
```

Output: `progress/tmp/env-r32-baseline/dist-base/` (3.1 MB). Measured with `perfbench.mjs --dist <that dir>`, so no `public/_bench` output was made. `ls public/_bench` returns nothing.

Accident, now fixed: my first build attempt ran without `PB_OUT`, which wrote `public/_bench/cand` (3.1 MB, 17:33:06). I verified it was mine by timestamp and removed it along with the empty `public/_bench`.

## 3. Captures (1600x900, seed 1, `tools/capture.mjs` only, serial)

Command pattern (scripted in `progress/tmp/env-r32-baseline/scripts/captures.sh`):
```
node tools/capture.mjs --url "/?mode=stage&<stage/heroes/screen>&seed=1&bot=1" --out <dir> --size 1600x900 --warm 6000 --frames 36 --step 250 --sheet --mp4 --every 3
```
Each run keeps 36 frames at 250 ms game-time steps (9 s). Sheets show 12 evenly spaced tiles; MP4 clips contain all 36 frames. Every run returned `ok: true`, with 0 pageErrors, 0 consoleErrors and 6 files in report.json.

"Tour" note: there is no single continuous tour script. Each screen was captured as its own run, with `screen=N` (0 to 2 for stage 5, 0 to 3 for stage 3), so every screen is covered at 1P and 2P.

| run | stage 5 / stage 3 | heroes | screen | evidence dir |
|---|---|---|---|---|
| s5-scr0-1P-brann | 5 | Brann | 0 gallery | progress/shots/stage5-env/env-r32-baseline/s5-scr0-1P-brann/ |
| s5-scr0-2P-brann-seraphine | 5 | Brann + Seraphine | 0 | .../s5-scr0-2P-brann-seraphine/ |
| s5-scr1-1P-gorrim | 5 | Gorrim | 1 statues | .../s5-scr1-1P-gorrim/ |
| s5-scr1-2P-gorrim-seraphine | 5 | Gorrim + Seraphine | 1 | .../s5-scr1-2P-gorrim-seraphine/ |
| s5-scr2-1P-seraphine-boss | 5 | Seraphine | 2 throne | .../s5-scr2-1P-seraphine-boss/ |
| s5-scr2-2P-brann-gorrim-boss | 5 | Brann + Gorrim | 2 | .../s5-scr2-2P-brann-gorrim-boss/ |
| s3-scr0-1P-brann | 3 | Brann | 0 | progress/shots/stage3-env/env-r32-baseline/s3-scr0-1P-brann/ |
| s3-scr0-2P-brann-seraphine | 3 | Brann + Seraphine | 0 | .../s3-scr0-2P-brann-seraphine/ |
| s3-scr1-1P-gorrim | 3 | Gorrim | 1 | .../s3-scr1-1P-gorrim/ |
| s3-scr1-2P-gorrim-seraphine | 3 | Gorrim + Seraphine | 1 | .../s3-scr1-2P-gorrim-seraphine/ |
| s3-scr2-1P-seraphine | 3 | Seraphine | 2 | .../s3-scr2-1P-seraphine/ |
| s3-scr2-2P-brann-gorrim | 3 | Brann + Gorrim | 2 | .../s3-scr2-2P-brann-gorrim/ |
| s3-scr3-1P-brann-boss | 3 | Brann | 3 Wyrm Rider screen | .../s3-scr3-1P-brann-boss/ |
| s3-scr3-2P-seraphine-gorrim-boss | 3 | Seraphine + Gorrim | 3 | .../s3-scr3-2P-seraphine-gorrim-boss/ |

Per-run files: `sheet.png`, `clip.mp4`, `frame_NNNN.png` (every 3rd frame kept), `report.json`, and a `<run>.log` next to each directory.

Material crops (1600x900 source frames, ffmpeg crop):
- `progress/shots/stage5-env/env-r32-baseline/crops/s5-floor-neon-grid-crop.png`
- `progress/shots/stage5-env/env-r32-baseline/crops/s5-upper-walls-backhall-crop.png`
- `progress/shots/stage5-env/env-r32-baseline/crops/s5-boss-arena-throne-crop.png`
- Stage 3: `progress/shots/stage3-env/env-r32-baseline/crops/s3-feather-deck-value-crop.png` and `.../s3-sky-fog-crop.png`

Note: `s5-boss-arena-throne-crop.png` was cropped from `frame_0009` of `s5-scr2-2P`; it was written but I did not inspect it. The stage 5 boss crop is therefore unreviewed.

## 4. Fresh visual findings (this capture set, not board history)

Stage 5, screens 0 to 2 (`sheet.png` of each run, plus the floor crop):
- Floor: the emissive green neon sett seams are still present and read as the brightest, busiest plane (confirmed in `s5-floor-neon-grid-crop.png`).
- Upper walls and back hall: near-black with green rim light; the architecture only partly reads.
- Light: the throne is visible but dark. Braziers and the green ring pattern on the floor carry most of the light, not the throne or pillars.
- Heroes and foes read well in the belt framing (Brann, Gorrim, Seraphine, skeletons, marauders, knights).
- **Boss not seen:** in the 9 s windows of `s5-scr2-*` (frame_0027 of the 2P run is representative), Morvane is not visible. Foes are skeletons, a knight and "Lt. Verdigris". One 2P tile shows a boss-intro style banner, but Morvane is not identifiable. The boss screen capture window is too short to judge the throne fight; a longer capture is needed.

Stage 3, screens 0 to 3 (`sheet.png` of each run):
- Still one beige-tan value band: cream/tan feather deck, peach/pink fog sky, and the foes and fighters sit in the same value range.
- The stage 3 boss-screen 2P sheet shows the eagle, foes and fog, but the Wyrm Rider is not visible in the 9 s window. Same caveat as stage 5.
- Board-history gaps (cooler deeper sky, darker umber deck, warm key rim on fighters) are still present in the fresh frames. Crops: `s3-feather-deck-value-crop.png`, `s3-sky-fog-crop.png`.

Reference artist paintovers: not made in this step. The fresh frames above and the crops are the inputs for that.

## 5. Errors

- Captures: 14 of 14 runs, 0 pageErrors, 0 consoleErrors (checked in every `report.json`).
- Perf Low: 0 errors in `perf-low.log`.
- Perf High, first run: one checkpoint (stage 5 reveal) logged `ERR_NETWORK_CHANGED` and `TypeError: Failed to fetch` for `enemy_viper_dusk` from `/_bench/dir-dist-base/...`. The asset fetch from the live `:5190` server failed during that window.
  - Rerun of stage 5 reveal (High, same build): `perf-high-rerun-s5reveal/`, 0 errors, est GPU 1.05 ms raw (same as first run). The first run's stage 5 reveal row is replaced by the clean rerun.

## 6. Baseline performance

Command, Low (every stage 1 to 5, reveal/combat/cast/boss, 1920x1080):
```
node tools/perfbench.mjs --dist <abs>/progress/tmp/env-r32-baseline/dist-base --stages 1,2,3,4,5 --phases reveal,combat,cast,boss --quality low --size 1920x1080 --out <abs>/progress/tmp/env-r32-baseline/perf-low
```
Output: `progress/tmp/env-r32-baseline/perf-low/summary.md` and `perfbench.json`.

Command, High (stages 5 and 3, all phases, 2560x1440):
```
node tools/perfbench.mjs --dist <abs>/progress/tmp/env-r32-baseline/dist-base --stages 5,3 --phases reveal,combat,cast,boss --quality high --size 2560x1440 --out <abs>/progress/tmp/env-r32-baseline/perf-high
```
Output: `progress/tmp/env-r32-baseline/perf-high/summary.md`, plus the rerun in `perf-high-rerun-s5reveal/`.

Low, 1920x1080, ≈1650 Ti estimate (brann+seraphine, 20 clean GPU samples per row, drs=0):

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 5.94 | 7.09 | 6.90 | 8.24 |
| 2 | 6.61 | 8.24 | 7.85 | 8.52 |
| 3 | 7.66 | 7.85 | 6.90 | 6.70 |
| 4 | 6.70 | 7.66 | 8.62 | 8.62 |
| 5 | 7.18 | 7.85 | 7.66 | 8.33 |

Gate ≤ 12 ms (≈1650 Ti): **pass**, max 8.62 ms. Raw RTX 5070 values are in the summary (est GPU ms column). All 20 rows have 20 clean samples and 0 new programs.

High, 2560x1440, raw RTX 5070 (est GPU ms; ≈1650 Ti in brackets):

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 5 | 1.05 (10.06) | 1.15 (11.01) | 1.15 (11.01) | 1.17 (11.20) |
| 3 | 1.12 (10.73) | 1.12 (10.73) | 1.07 (10.25) | 0.94 (9.00) |

Gate ≤ 12 ms raw RTX 5070: **pass**, max 1.17 ms. All rows have 20 clean samples and 0 new programs.

Caveats:
- No `--baseline` A/B run was done, because this step is the baseline only. The ratio column is blank.
- Stage 5 reveal High row is from the rerun (see §5).

## 7. Cleanup and processes

- No `public/_bench` outputs remain. The one accidental `cand` build was removed (§2).
- Captures and perfbench runs were serial. The last capture/perf process exited cleanly; `ps` shows no leftover capture or perfbench chromium processes.
- `:5190` remains up. I did not start or stop any server.
- No Blender use. No children started.
- The untracked `docs/refs/c2/envs/` and `docs/notes/c2-briefs/env_r32_stage5-env_refs.txt` in `git status` are not mine; I did not touch them.

## 8. Open blockers and gaps

1. Boss windows: neither Morvane (stage 5) nor the Wyrm Rider (stage 3) is visible in the 9 s captures. The boss screens need a longer capture (for example `--frames 120 --step 250` or a scenario that waits for the boss intro, like `tools/scenarios/boss_intro_full.mjs`) before the boss view can be judged.
2. Live-asset dependency (see §1): the perf build reads live assets from `:5190`. Any A/B after an asset promotion has to copy the snapshot in place first, or the comparison is invalid.
3. Paintovers: the reference artist paintover of the scene is not done (out of scope here; the crops and frames are the inputs).
4. The stage 5 boss-arena crop is written but not inspected.
