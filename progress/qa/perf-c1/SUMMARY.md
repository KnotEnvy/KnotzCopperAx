# Wave C1 · Performance & Platform — perf-1650 (QA of r4) + chapter1-integration r3
Machine: WSL2 Ubuntu, RTX 5070, 20 threads, shared with 6 teams (captures + 1–2 Blender builds). Load avg per run is noted;
realtime numbers are contended. GPU ms = perfbench timer-query estimates, "≈1650 Ti" = × calibration ratio (PERF.md §0).
"≈laptop JS" = raw × 13.6 / page cpuCal (JS-bound work only).

## 1. Realtime 5-stage bench, EXCLUSIVE (`exclusive=true`), 1600×900 High, DRS on — median / 1 %-low ms
| stage | combat bench1 → bench2 | top spell bench1 → bench2 | boss bench1 → bench2 | DRS bench1 → bench2 |
|---|---|---|---|---|
| 1 | 16.7/35.5 → 16.7/35.5 | 16.7/33.4 → 16.7/33.4 | 16.7/21.0 → 16.7/16.8 | 100/100 → 100/100 |
| 2 | 16.7/35.4 → 16.7/33.4 | 16.7/50.1 → 16.7/33.4 | 16.7/16.8 → 16.7/25.1 | 100/100 → 100/100 |
| 3 | 16.7/35.5 → 16.7/23.0 | 16.7/41.7 → 16.7/25.0 | 16.7/37.5 → 16.7/16.8 | 100/100 → 100/100 |
| 4 | 16.7/35.4 → 16.7/27.1 | 16.7/41.8 → 16.7/33.4 | 16.7/45.9 → 16.7/16.8 | 100/95 → 100/100 |
| 5 | 16.7/50.0 → 16.7/33.3 | 16.7/41.8 → 16.7/33.3 | 16.7/29.2 → 16.7/16.8 | 85/100 → 100/100 |
bench1 = r4 tree (start of C1); bench2 = final C1 tree. Worst single frame 67 → 50 ms. Frames ≥ 100 ms: bench1 nine (eight
'reveal' 128–184 ms in S2–S5 + one 'between' 102 ms; 0 programs, ~2 ms JS) → bench2 **none**. Cards: bench1/bench_card.png,
bench2/bench_card.png. Old laptop (QA r3): S3 combat 6080 ms, S1 combat 2195 ms single frames.

## 2. perfbench, 1920×1080, all 20 cells clean (20/20) — ≈1650 Ti GPU ms (pb_suite/summary.md)
| q | S1 reveal/combat/cast/boss | S2 | S3 | S4 | S5 |
|---|---|---|---|---|---|
| High (≤ 12) | 6.99 / 7.57 / 8.52 / 8.52 | 7.95 / 10.73 / 10.53 / 9.38 | 9.19 / 9.19 / 8.62 / 7.95 | 7.47 / 8.91 / 9.00 / 9.19 | 8.33 / 8.81 / 9.58 / 9.48 |
| Low (≤ 8) | 4.60 / 5.17 / 5.84 / 5.84 | 5.46 / 7.09 / 7.09 / 6.61 | 6.70 / 6.03 / 6.99 / 5.55 | 5.46 / 6.32 / 6.51 / 6.61 | 5.94 / 6.42 / 6.80 / 6.70 |
New programs: 0 in all 40 cells. JS max > 50 ms (laptop-norm) in 14 cells — every one inside the WebGL draw submission
(renderer draw sub-step / the spell cut-in's scene render), ~0 sim JS. pb_js (same cells, no GPU sampler, V8 profile): ≤ 45 ms
in 11/12; the 12th (S1 High combat, 95) spends 278 of 686 busy ms in native `uniformMatrix4fv` = GL command-buffer
backpressure; our JS in those frames ≈ 10 ms.

## 3. Stage reveal — GPU-process raster at the curtain lift (revealtrace RT_SKIA=1, S1)
| | raster flushes > 40 ms | largest | total raster in window |
|---|---|---|---|
| before (clip-path card wipe) | 3 (160 / 61 / 111 ms; 39 StrokeTessellateOps) | 160 ms | 399 ms |
| card removed (experiment) | 0 | — | — |
| transform wipe (rejected) | 3 (80 / 135 / 81 ms) | 135 ms | — |
| **after (mask wipe)** | **0** | **29 ms** | **114 ms** |
Look check: cardwipe/before/*.png vs cardwipe/after_mask/*.png (same hard-edged left-to-right wipe, same final card;
GAME OVER card unchanged: before_big vs after_mask_big).

## 4. Boss appearance + reveal, realtime arcade entry (bossintro.mjs; ms = worst rAF gap, fps = min over 500 ms)
| stage | reveal 10 s before → after | boss spawn → intro, before → after | intro (−1 s…+3 s) before → after | longtask max, boss window |
|---|---|---|---|---|
| 1 | 217 ms / 16 fps → 117 / 42 | 67–100 → 17 | 50–67 / 46–50 fps → 17 / 60 | 98 (and 183 DRS resize) → 0 |
| 2 | 200 / 30 → 117 / 48 | 17 → 67 | 67 / 54 → 33 / 52 | 0 → 0 |
| 3 | 267 / 14 → 150 / 44 | 67 → 50 | 83 / 34 → 33 / 58 | 60 → 0 |
| 4 | 217 / 28 → 200 / 38 | 100 → 17 | 50 / 50 → 17 / 60 | 0 → 0 |
| 5 | 100 / 48 → 83 / 28 | 133 → 17 | 33 / 58 → 50 / 48 | 0 → 0 |
CAVEAT: before = load avg 18–164, after = load 4–8 (bi_after/conditions.txt) — the realtime columns mix code and machine
state. Code-only evidence: boss spawn JS (GLB clone + materials + encounter) is 1.5–3 ms here (≈ 5–15 ms laptop); fdaudit
--boss --cast: 0 program links / 0 first draws after the boss start in all 5 stages (S5 was 10 / 11 when its prewarm
compile timed out — fixed); the remaining > 50 ms gaps have ≤ 8 ms JS, 0 programs, 0 textures (GPU-process waits). Critic
r2 (laptop, 2026-09-27, before perf r1–r4): boss 1083–2306 ms longtasks, reveal min fps 0–6.

## 5. Machine finding: shader compile on this box
compile_s1/compileprobe.json: 59 programs, link → ready p50 1.9 s / max 34 s, serial in the GPU process (ANGLE → GL → Mesa
d3d12). Prewarm curtain 40–60 s per stage here (89 s with a second page compiling). The laptop's ANGLE/D3D11 path compiles in
parallel; not measured this wave.
