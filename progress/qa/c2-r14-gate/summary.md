# C2 r14 playtest gate — 2026-10-24

Build: working tree on git 8103fdd3 (perfbench header). Dev server http://127.0.0.1:5190 (shared, not started by this run). GPU: RTX 5070 via ANGLE D3D12 in every run. No pageErrors, no consoleErrors, no game `errors`, no softlocks, no unrequested pauses, no GPU context losses in any run.

## Run results

### Run 1 — 1P full Chapter 1 (`1p/playthrough.json`) — **PASS**
Result: `complete` (ending, ranking, high-score, title). Wall 397 s, sim 2373 s, 0 softlocks.
Note: stage 5 consumed a logged QA extra credit (`P1 QA extra credit #1 consumed`), as the default run allows.

| stage | time (s) | deaths | continues | boss | fps (sample) | draw calls |
|---|---|---|---|---|---|---|
| stage1 | 249.5 | 2 | 0 | The Brute Brothers | 60 | 141 |
| bonus1 | 30.5 | 0 | 0 | — | — | — |
| stage2 | 482.5 | 5 | 1 | Hollow Knight Captains | 60 | 135 |
| bonus2 | 36.5 | 0 | 0 | — | — | — |
| stage3 | 341.5 | 2 | 1 | The Wyrm Rider | 60 | 73 |
| bonus3 | 32.5 | 0 | 0 | — | — | — |
| stage4 | 498.5 | 4 | 1 | Iron Chancellor Varkhul | 60 | 108 |
| bonus4 | 12.5 | 0 | 0 | — | — | — |
| stage5 | 550.5 | 5 | 1 | Morvane Deathcoil (chapterComplete) | 60 | 120 |

Camps/bosses: 4 camps, 5 bosses (one per stage), ending reached.

### Run 2 — 2P full Chapter 1 (`2p/playthrough.json`, PT_P2=1) — **PASS**
Result: `complete`. Wall 407 s, sim 3033 s, 0 softlocks.

| stage | time (s) | deaths (P1,P2) | continues | boss | fps (sample) | draw calls |
|---|---|---|---|---|---|---|
| stage1 | 299.5 | 3,2 | 1 | The Brute Brothers | 60 | 140 |
| bonus1 | 30.5 | 0,0 | 0 | — | — | — |
| stage2 | 497.5 | 4,2 | 1 | Hollow Knight Captains | 60 | 131 |
| bonus2 | 32.5 | 0,0 | 0 | — | — | — |
| stage3 | 449.5 | 2,1 | 1 | The Wyrm Rider | 60 | 76 |
| bonus3 | 37.5 | 0,0 | 0 | — | — | — |
| stage4 | 761.5 | 6,3 | 1 | Iron Chancellor Varkhul | 60 | 119 |
| bonus4 | 12.5 | 0,0 | 0 | — | — | — |
| stage5 | 767.5 | 5,4 | 4 | Morvane Deathcoil (chapterComplete) | 60 | 123 |

Stage 4 took 761.5 s against the 900 s stage cap. The cap was not hit, so no re-run was needed. Stage 5 used all four continues and still completed.

### Run 3 — strict 1P arcade (`strict1p/playthrough.json`, PT_ARCADE=1) — information only
Result: `gameover` in stage 4 at 588.5 s (Iron Chancellor Varkhul fight; bossIntro and bossPhase fired, no boss defeat). Stages 1–3 and bonuses 1–3 cleared; stage 4 used its one continue before game over. Wall 307 s, 0 softlocks.

## Perfbench (`perf/summary.md`, perfbench.json; High, 1920×1080, brann+seraphine, 1 rep × 20 GPU samples)

≈1650 Ti ms = est × 9.576 (calibration kernels per docs/PERF.md §0).

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 7.57 | 8.43 | 8.43 | 8.43 |
| 2 | 8.33 | 9.77 | 10.25 | 9.77 |
| 3 | 9.67 | 9.77 | 10.73 | 9.77 |
| 4 | 8.14 | 8.91 | 9.77 | 10.34 |
| 5 | 8.81 | 9.86 | **11.20** | 10.34 |

- Max: **11.20 ms** (stage 5 / cast). Over the 12 ms budget: none. **Above 11 ms (near-budget): stage 5 / cast only.**
- Other 10–11 ms cells (under the near-budget line): stage 2 cast 10.25, stage 3 cast 10.73, stage 4 boss 10.34, stage 5 boss 10.34.
- Draw-call and triangle counts are stable across stages; stage 4 has the highest triangle count (1,373k at cast, 1,466k at boss). All phases show 0 new programs.
- Caveat: the machine is shared, so this is a single rep. The GPU timer column is the one to trust; realtime fps is not.

## Clips and stills
- No MP4s were produced by any run, so clipcheck had nothing to check.
- Stage sheets viewed for 1P and 2P stages 1–5 (thumbnail scale). Models are present in every stage, with no T-poses, black frames or blank frames seen. All five bosses appear in both full runs. Bonus sheets were not reviewed individually.
- Stage 2 1P opens on a dark fade-in frame. This is expected, not a defect.

## Issues seen (not gate failures)
1. **Stage 5 cast perfbench 11.20 ms** is above the 11 ms near-budget line (under the 12 ms budget). Watch the cast phase in the final-stage Morvane fight.
2. **JS max spikes in perfbench:** combat/cast phases show JS max of 110–135 ms in stages 1–4 (stage 1 combat 117 ms, stage 2 combat 119 ms, stage 3 combat 135 ms, stage 4 combat 114 ms). p50 is 5.7–11.3 ms. The spikes may be GC or first-frame hitches on a busy machine, but they were not checked further.
3. **Stage 4 allocations:** alloc is 822–861 KB/frame in stage 4 combat/cast/boss, against 147–294 KB/frame in stages 1–3 and 213–276 KB/frame in stage 5. This is a likely GC-pressure source to look at.
4. **Strict arcade run ended in stage 4** (Varkhul). Information only, but it is the weakest point under strict credits.
5. **2P stage 4 is 761.5 s**, with about 138 s of headroom under the 900 s cap.
6. perfbench wrote its build to `public/_bench` (as the brief directs; no tracked public/ files were changed by this gate).

## Result
- Run 1 (1P): PASS. Run 2 (2P): PASS. Neither run failed, so no re-runs were needed.
- Softlocks: 0. Errors: none reported by any run.
- Perf max 11.20 ms ≈1650 Ti (stage 5 cast); nothing over 12 ms.
