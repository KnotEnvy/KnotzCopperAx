# C2 wrap — perf QA (independent seat, Claude Fable 5.1) · 2026-10-22/23 · QUIET machine
Machine: WSL2 Ubuntu, RTX 5070; no other agents or Blender; load avg 0.8–1.7, GPU 0–7 % between runs (`chain_conditions.txt`,
`conditions_pass1_before.txt`). Build: working tree at `d5e779da` (perfbench `cand`, production bundle built 22:37, same bytes for
both passes via `--nobuild`). Target = GTX 1650 Ti, 1080p High, 60 fps: read the **≈1650 Ti** column (est × 9.58, PERF.md §0 —
~10 % optimistic; the laptop itself was NOT measured this wave). Commands: `run_chain*.sh` (strictly sequential — no two GPU
measurements overlapped). Tables + raw: `analysis.md` / `analysis.json` / each run's `summary.md` / `perfbench.json`.

## 1. perfbench, 1920×1080 High, drs=0, Brann + Seraphine — TWO full passes (every cell clean 20/20)
GPU ms = quiet-machine estimate (clean p25); ≈1650 Ti = × 9.58. JS = manual-clock per-frame sync JS (sim + render, incl. kit
instrumentation ≈ +10–20 %), p50 / p99 / max, raw ms of this CPU; "laptop" = max × cpu kernel ratio (JS-bound work only).
rt = exclusive realtime bench (/?mode=bench, 1600×900 High, DRS on): worst of the two runs' 1 %-low / worst frame ms.

| stage | phase | GPU 5070 ms p1 / p2 | ≈1650 Ti ms p1 / p2 | Δ % | JS p50 / p99 / max ms | JS max laptop | rt 1 %-low / worst | calls | tris k | passPx | od mean/p95 | alloc KB/f | new prog |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | reveal | 0.78 / 0.79 | **7.47 / 7.57** | 1.3 | 1.3 / 6.1 / 6.4 | 6.4 | - / - | 133 | 576 | 8.94 | 2.55/6 | 206.2 / 205.8 | 0 |
| 1 | combat | 0.84 / 0.84 | **8.04 / 8.04** | 0.0 | 6.5 / 37.3 / 43 | 44.6 | 29.2 / 33 | 141 | 620 | 8.94 | 2.65/6 | 149.2 / 154.8 | 0 |
| 1 | cast | 0.87 / 0.86 | **8.33 / 8.24** | 1.1 | 1.3 / 26.6 / 26.6 | 26.6 | 16.8 / 17 | 155 | 678 | 8.94 | 2.93/7 | 163.4 / 154 | 0 |
| 1 | boss | 0.94 / 0.94 | **9 / 9** | 0.0 | 5.9 / 36.6 / 41.9 | 43.5 | 16.8 / 17 | 151 | 676 | 8.94 | 2.93/6 | 183.8 / 173.1 | 0 |
| 2 | reveal | 0.83 / 0.83 | **7.95 / 7.95** | 0.0 | 1.7 / 16.9 / 18.4 | 18.4 | - / - | 124 | 586 | 8.94 | 2.19/4 | 236.2 / 252.2 | 0 |
| 2 | combat | 0.89 / 0.89 | **8.52 / 8.52** | 0.0 | 8.9 / 32.9 / 114 | 117.2 | 20.9 / 33 | 139 | 617 | 8.94 | 1.9/4 | 248.4 / 266.2 | 0 |
| 2 | cast | 1.15 / 1.15 | **11.01 / 11.01** | 0.0 | 11.4 / 108.8 / 108.8 | 112.8 | 25 / 33 | 157 | 690 | 8.94 | 2.7/6 | 292.4 / 302.7 | 0 |
| 2 | boss | 0.98 / 0.98 | **9.38 / 9.38** | 0.0 | 6.2 / 30.1 / 33.8 | 33.8 | 16.8 / 17 | 151 | 684 | 8.94 | 2.48/5 | 210.2 / 233.2 | 0 |
| 3 | reveal | 0.97 / 0.97 | **9.29 / 9.29** | 0.0 | 1.1 / 11.3 / 15.8 | 15.8 | - / - | 62 | 313 | 7.94 | 2.74/6 | 159.6 / 161.1 | 0 |
| 3 | combat | 0.94 / 0.89 | **9 / 8.52** | 5.5 | 5.2 / 24.2 / 36.2 | 37.5 | 16.8 / 17 | 75 | 367 | 7.94 | 2.65/5 | 172.2 / 197.8 | 0 |
| 3 | cast | 1.04 / 1.01 | **9.96 / 9.67** | 3.0 | 1.1 / 30.2 / 30.2 | 30.2 | 16.8 / 17 | 83 | 435 | 7.94 | 3.18/6 | 184.3 / 157.1 | 0 |
| 3 | boss | 0.79 / 0.9 | **7.57 / 8.62** | 13.0 | 5.6 / 22.2 / 22.5 | 22.5 | 16.8 / 17 | 71 | 367 | 8.94 | 2.46/5 | 142.4 / 160.2 | 0 |
| 4 | reveal | 0.79 / 0.8 | **7.57 / 7.66** | 1.2 | 1.2 / 18.4 / 18.8 | 19.5 | - / - | 104 | 1261 | 8.94 | 2.26/5 | 191.7 / 200.1 | 0 |
| 4 | combat | 0.9 / 0.9 | **8.62 / 8.62** | 0.0 | 8.1 / 44.6 / 55.9 | 55.9 | 16.8 / 17 | 139 | 1400 | 8.94 | 2.25/5 | 837.7 / 867.5 | 0 |
| 4 | cast | 0.89 / 0.89 | **8.52 / 8.52** | 0.0 | 2.1 / 36.9 / 36.9 | 38.3 | 16.8 / 17 | 126 | 1323 | 8.94 | 2.37/5 | 835.3 / 800.3 | 0 |
| 4 | boss | 1 / 1 | **9.58 / 9.58** | 0.0 | 5.7 / 21.1 / 22.7 | 23.5 | 33.4 / 67 | 122 | 1440 | 8.94 | 2.26/5 | 760.8 / 742.5 | 0 |
| 5 | reveal | 0.87 / 0.88 | **8.33 / 8.43** | 1.2 | 1.2 / 5 / 5.4 | 5.6 | - / - | 104 | 789 | 8.94 | 1.64/3 | 203.7 / 199.4 | 0 |
| 5 | combat | 0.94 / 0.94 | **9 / 9** | 0.0 | 5.4 / 31.2 / 35.5 | 35.5 | 18.9 / 33 | 129 | 907 | 9.94 | 1.7/4 | 205.3 / 204 | 0 |
| 5 | cast | 1 / 1.01 | **9.58 / 9.67** | 0.9 | 1.4 / 20.8 / 20.8 | 20.8 | 16.8 / 17 | 140 | 962 | 9.94 | 1.86/4 | 215.5 / 228.3 | 0 |
| 5 | boss | 1.08 / 1.09 | **10.34 / 10.44** | 1.0 | 9.5 / 31.8 / 35.4 | 35.4 | 16.8 / 17 | 133 | 984 | 8.94 | 2.24/5 | 196.8 / 243.6 | 0 |

- **Budget ≤ 12 ms ≈1650 Ti: met in all 40 cells, both passes.** Worst S2 cast 11.01 / 11.01, then S5 boss 10.34 / 10.44, S3 cast
  9.96 / 9.67, S4 boss 9.58 / 9.58. Low preset not re-run (C1: 4.6–7.1 ms, unchanged render path).
- **Pass-to-pass variance:** GPU ≈1650 Ti identical to 0.01 ms in 13/20 cells, |Δ| median 0.0 %, ≤ 1.3 % in 17/20, max 13 % (S3 boss
  7.57 → 8.62: the bot fight played out differently — 71 calls both, different boss pose/FX). Deterministic metrics (calls, tris,
  passPx, overdraw, programs) identical in every cell.
- **0 new programs in all 40 cells.** passPx 8.94 everywhere (S3 7.94, S5 combat/cast 9.94) — over the ≤ 8 budget (unchanged since C1).
- **JS:** frames > 50 ms raw only in S2 combat (113 / 114 ms, frame 16 of the window) and S2 cast (109 / 107 ms, frame 18 = spell
  cut-in inset render), plus one 55.9 ms S4 combat frame (pass 2). Same frame index both passes → a fixed draw-heavy frame, not
  contention. `pb_js_s2` (no GPU sampler, V8 profile, 2 reps): max 55–64 ms raw and the busy time is **native GL entry points**
  (uniformMatrix4fv 150–209 ms of ~500 ms busy, uniform3f, bindTexture); our JS ≈ 10 ms → command-buffer backpressure, not a code slice.
- **Realtime bench ×2 (exclusive=true):** every median 16.7 ms; 1 %-low max 29.2 (run 1, S1 combat) / 33.4 (run 2, S4 boss, one 67 ms
  frame); worst frame 33 / 67 ms; DRS 100 % in every stage; spikes ≥ 100 ms: only S3 'between' (the scripted boss-arena entry)
  418 + 444 and 432 + 444 ms — the same stalls as §2's boss-appearance item.

## 2. Watch list (one line each)
- **renderer NaN-guard cost** — post guards A/B (&nanguard=0, 6 cells S1/S2/S4 combat+cast) cand/base 0.996–1.005, every 95% CI includes 1.0; per-material guard (no flag: materials recompiled with the original opaque/dithering chunks, same frame) 7.81 vs 7.74 ms ≈1650 Ti = +0.08 ms (1%) → **PASS — ≤ 0.1 ms ≈1650 Ti total**
- **83 ms JS max frame from C1** — C1 S4 combat 83.6 ms raw → now 45.6 / 55.9 ms raw (0–1 frame > 50). The > 50 ms frames moved to S2: combat frame 16 = 113/114 ms, cast frame 18 (spell cut-in inset render) = 109/107 ms, identical in both passes; without the GPU sampler 55–64 ms raw and the profile is 75% native GL entry points (uniformMatrix4fv 150–209 ms of ~500 busy, uniform3f, bindTexture), our JS ≈ 10 ms → **PASS (not a code slice) — GL command-buffer backpressure at a fixed draw-heavy frame; rule 3 (no own-JS slice > 50 ms) holds**
- **passPx (post pass pixel cost)** — 8.94 1080p-equivalents in every cell (S3 7.94; S5 combat/cast 9.94 = one extra full-res pass during the S5 fight) vs budget ≤ 8; unchanged since C1 → **MISS — 0.9–1.9 passes over budget (pre-existing)**
- **stage-1 cast overdraw** — od mean 2.92–2.93 / p95 7 (budget 3 / 8) in all three S1 cast checkpoints; hot mask 1.0–1.1% of the screen, owners smoke ×2 (hot 1.9–2.3), fireGlow ×2 (1.75–2.1), spell vfx_shape (0.5–2.8), flames → **PASS (marginal on mean)**
- **stage-4 lightning** — same sim frame, flash held at 0.83 of peak: on 8.12 / off 7.95 / on again 8.11 ms ≈1650 Ti → +0.16 ms + 1 bolt draw; strike frame JS 2.7 ms (≈14 ms laptop-norm, bolt geometry build), envelope max 2.9 ms; mean luma 47 → 85, white pixels 0.35%; 0 new programs → **PASS — no white-out, < 0.2 ms GPU, no compile**
- **WebGL context-loss restore** — forced loss in a S1 fight: lost frame black (mean luma 0.18) with the 'Restoring graphics…' note, restore 10.1 s (serial shader relink on this box; 50 of 115 programs relinked, rest lazy), 30 frames after restore all normal (mean 63.9, 0 blank, max 9 ms to advance), only the 4 expected log lines, 0 errors → **PASS — restores, no stuck frame**
- **font-timeout captures** — at __KCA.ready document.fonts.status = loaded, EB Garamond 400/500/700 loaded (italic never requested), fonts.ready already resolved (0.1 ms wait); the 4 woff2 served 200 from :5190; no capture tool or test hook waits on fonts (grep: only ranking.js re-fits text on fonts.ready) → **PASS — no capture waits on a webfont timeout**
- **select-screen skeletal hands** — 3 hands × 50,128 tris (unnamed Mesh, MeshStandardMaterial, shadow casters) in a 66-call / 521k-tri select frame: 9.17 ms ≈1650 Ti with hands, 7.55 without → hands 1.62 ms (18%); BUT one program (kca-prepass no-UV variant) links ~0.8 s after the set appears → a 158–182 ms frame on the select screen, second pass max 9.4 ms → **PASS on GPU cost / MISS (minor) — un-warmed pre-pass variant compiles on the select screen**
- **boss-appearance hitch** — realtime arcade entry (title → map → stage): worst frame at boss spawn S1 17 / S2 33 / S4 67 / S5 17 ms, intro window worst 17–50 ms, longtasks 0 in all five stages (C1 critic: 1083–2306 ms). S3: two GPU-process stalls of 417–447 ms at +0.7 s and +1.2 s after the boss wave starts (3 ms JS, 0 programs first-drawn, 0 drawn late links, right after the name-tag 512×96 + two 1024² texture uploads), reproducible 4/4 runs (both realtime benches 'between' 418/444 and 432/444 ms, bossintro, fd bench); GPU-process trace (bi/s3_trace): each stall is ONE WebGL CommandBuffer::Flush executing 433–436 ms on CrGpuMain (put_offset 18047 then 20857, no finer ANGLE events), i.e. a single synchronous driver operation per stall — a texture (re)upload with mip generation or a Mesa-d3d12 pipeline-state build for a new state combination; no GL program first-draw → **PASS S1/S2/S4/S5 — MISS S3 (≈0.85 s of frozen frames at the Cinderwyrm's entrance)**

## 3. Verdicts
**perf-1650: 8/10.** Every one of the 40 stage × phase cells in both quiet passes is ≤ 11.01 ms ≈1650 Ti against the 12 ms GPU budget with 0 gameplay compiles and pass-to-pass drift ≤ 1.3% in 17/20 cells, but the stage-3 boss entrance still freezes ~0.85 s in the GPU process, passPx sits 0.9–1.9 passes over its budget everywhere, and the laptop itself was not measured this wave (conversion is ~10% optimistic, so S2 cast could read ~12 ms there).
Misses:
- S3 boss-arena entry: 2 × 417–447 ms GPU-process stalls (+0.7 / +1.2 s after the boss wave start), 4/4 runs
- passPx 8.94 (S5 combat/cast 9.94) > 8 budget in every stage
- S3 cast overdraw mean 3.18 > 3 (p95 6 ok)
- select screen: kca-prepass no-UV variant links on screen → 158–182 ms frame
- S2 combat/cast: 55–64 ms raw GL-submission frames (113 ms under the sampler) — backpressure, not our JS, but visible on a 4-core laptop
- no laptop measurement: ≈1650 Ti column is a ×9.58 conversion (≈10% optimistic per PERF.md §0)
Top 3 fixes:
1. S3 boss entry: two single GL flushes of ~435 ms in the GPU process at the Cinderwyrm's first frames (trace bi/s3_trace), right after its 2 × 1024² first-draw texture uploads and with 0 program first-draws → keep the boss textures GPU-resident through startStage or re-upload + draw them behind the curtain in the prewarm (mountUnpatched-style warm draw with the real textures), then re-trace; confirm on the laptop (D3D11) whether the stall exists there
2. passPx ≤ 8: fold one full-resolution post pass (sharpen into grade, or SMAA + main merged) and find the extra 1080p pass that appears in S5 fights (9.94)
3. warm the kca-prepass no-UV variant in the select set / UI prewarm (and the S3 cast cloud/feather overdraw back to ≤ 3 mean)

**chapter1-integration: 8/10.** Both full Chapter-1 playthroughs (pt-1p Brann, pt-2p Brann+Gorrim) completed title → ending → ranking → title with 0 softlocks, 0 page errors, 0 console errors on the RTX 5070 (sim 2515 / 2558 s, wall 514 / 519 s; continues used 1p: 0–1 per stage, 2p: up to 3 in S5); every exclusive realtime cell holds a 16.7 ms median with 1%-low ≤ 33.4 ms and DRS at 100%, boss appearances are longtask-free in all five stages and hitch-free in four — the one integration gap left is the S3 boss entrance (two ~430 ms GPU-process stalls, reproducible), plus a '[perf] light budget exceeded: 12 point / 3 dir (budget 8/4) — lit shaders will relink' warning logged in both playthroughs that should be traced to its stage (0 new programs in any perfbench cell).
Playthrough facts (progress/qa/c2-wrap/pt-1p, pt-2p; `[stage, sim s, deaths, continues, softlocks, fps, draws]`):
1p: stage1 260 s [2] · stage2 460 s [4] 1 cont · stage3 414 s [3] 1 · stage4 526 s [4] 1 · stage5 616 s [5] 1 — result complete, 0 softlocks.
2p: stage1 220 s [2,1] · stage2 495 s [3,3] 2 · stage3 352 s [2,2] · stage4 571 s [5,4] 2 · stage5 677 s [4,3] 3 — result complete, 0 softlocks.

## 4. Files
Scenarios written for this QA (measurement only, no source edits): `tools/scenarios/select_hands_perf.mjs`,
`tools/scenarios/s4_flash_perf.mjs`, `tools/scenarios/nanguard_mat_ab.mjs`. Invalid first attempts kept for the record:
`select_hands/` (hand filter matched nothing → use `select_hands2/`), `s4_flash/` (not same-frame → `s4_flash2/`),
`nanguard_mat/` (chunk substitution before #include expansion failed → `nanguard_mat2/`). All processes started here have exited
(chain scripts, browsers); `progress/locks/` is empty. Machine-readable result: `final.json`.
