# C2 r16 playtest gate — QA summary

Build: working tree on git b0eba41b (+dirty). Dev server http://127.0.0.1:5190 (shared, not started by me). GPU for every capture: ANGLE D3D12 NVIDIA GeForce RTX 5070.
Machine state before perfbench: idle (no capture.mjs running, no `progress/locks/` capture locks, no Blender jobs, load avg ~1.5).

**Verdict: P1 PASS · P2 PASS** (both completed Chapter 1 on the first attempt, so no re-run was needed). 0 softlocks, 0 page/console/game errors in all runs.

## 1. 1P full Chapter 1 (Brann, `PT_P2` unset, extra credits on)

Result: `complete` · sim 2565 s · wall 410 s · 1 extra credit used · highscore entry reached · flow reached ending → ranking → highscore → title. gpuLosses 0, unrequestedPauses 0.

| stage | sim time | deaths | continues | boss | errors | fps (sample) |
|---|---|---|---|---|---|---|
| stage1 | 247.5 s | 2 | 0 | The Brute Brothers | none | 60 |
| bonus1 | 31.5 s | 0 | 0 | — | none | — |
| stage2 | 524.5 s | 5 | 1 | Hollow Knight Captains | none | 60 |
| bonus2 | 36.5 s | 0 | 0 | — | none | — |
| stage3 | 359.5 s | 3 | 1 | The Wyrm Rider | none | 60 |
| bonus3 | 32.5 s | 0 | 0 | — | none | — |
| stage4 | 559.5 s | 4 | 1 | Iron Chancellor Varkhul | none | 60 |
| bonus4 | 12.5 s | 0 | 0 | — | none | — |
| stage5 | 622.5 s | 4 | 1 (+1 QA extra credit) | Morvane Deathcoil | none | 60 |

Stage-cap (900 s) was not hit. Log: `progress/qa/c2-r16-gate/1p.log`; data: `1p/playthrough.json`.

## 2. 2P full Chapter 1 (Brann + Gorrim, `PT_P2=1`)

Result: `complete` · sim 2825 s · wall 423 s · flow reached ending → ranking → highscore → title. gpuLosses 0, unrequestedPauses 0.

| stage | sim time | deaths (P1,P2) | continues | boss | errors | fps (sample) |
|---|---|---|---|---|---|---|
| stage1 | 312.5 s | 2, 2 | 0 | The Brute Brothers | none | 58 |
| bonus1 | 36.5 s | 0, 0 | 0 | — | none | — |
| stage2 | 515.5 s | 3, 2 | 2 | Hollow Knight Captains | none | 60 |
| bonus2 | 34.5 s | 0, 0 | 0 | — | none | — |
| stage3 | 406.5 s | 2, 1 | 0 | The Wyrm Rider | none | 60 |
| bonus3 | 32.5 s | 0, 0 | 0 | — | none | — |
| stage4 | 674.5 s | 5, 3 | 1 | Iron Chancellor Varkhul | none | 60 |
| bonus4 | 12.5 s | 0, 0 | 0 | — | none | — |
| stage5 | 656.5 s | 4, 3 | 2 | Morvane Deathcoil | none | 60 |

Log: `progress/qa/c2-r16-gate/2p.log`; data: `2p/playthrough.json`.

## 3. Strict 1P arcade (`PT_ARCADE=1`) — information only

Result: `gameover` · sim 2006 s. The bot cleared stages 1–4 and bonuses, then lost stage 5 with 0 continues left (2 deaths in stage 5, 149.5 s, no boss reached). Stage table: stage1 242.5 s/2 deaths · stage2 496.5 s/5 · stage3 386.5 s/3 · stage4 566.5 s/5 · stage5 149.5 s/2 (game over). 0 softlocks, 0 errors. Log: `strict1p.log`.

## 4. Perfbench — High, 1920×1080, brann+seraphine, 20×2 GPU samples

Command: `tools/perfbench.mjs --out progress/qa/c2-r16-gate/perf` (exit 0). Full table: `perf/summary.md` and `perf/perfbench.json`. Column shown is "≈1650 Ti ms".

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 7.37 | 9.19 | 9.10 | 8.62 |
| 2 | 8.43 | **11.11** (near-budget) | 10.34 | 10.34 |
| 3 | 9.67 | 10.15 | 9.29 | 8.24 |
| 4 | 8.24 | 9.96 | 10.92 | 10.63 |
| 5 | 8.91 | 9.86 | 10.06 | 10.34 |

- Max: **11.11 ms** (stage 2 combat).
- Above the 12 ms budget (docs/PERF.md): **none**.
- Above 11 ms (near-budget): **stage2/combat 11.11**.
- The table's `ratio (CV)` column reads 5.4–8.0 across all rows. I did not interpret it; see `perf/summary.md`.

## 5. Clipcheck and visual sheets

- **Clipcheck: not run.** None of the runs produced an MP4 (the playthrough writes contact sheets only), so there was nothing to check.
- **Sheets reviewed:** all 9 stage sheets for 1P and all 9 for 2P. Every stage shows its boss appearing, models present, no T-poses, no softlock-style stalls. The darker first tile on several sheets looks like the stage-intro fade, not a black frame.
- **Sheets not reviewed:** the bonus sheets and the strict-run sheets.

## Issues seen

1. **Seraphine braid sticking out along her arm: not checked.** Neither gate run plays Seraphine (1P picks Brann; 2P is Brann + Gorrim), and no frames were captured with her. A normal-play check with Seraphine is still needed.
2. **Near-budget perf:** stage 2 combat 11.11 ms ≈1650 Ti (budget 12 ms). Cast/boss in stages 4–5 sit at 10.3–10.9 ms.
3. **Camp count not verifiable:** the playthrough JSON does not report camps and the logs have no camp lines, so the brief's "4 camps" is not confirmed by this gate.
4. **Strict arcade run ended at stage 5** (before Morvane). Information only, not pass/fail, but it means a no-continue player loses on the final stage in this bot's run.
5. Stage 2 (1P) and stage 4 (1P/2P) are the longest, at 524–674 s sim. They stay under the 900 s cap.
6. Minor: 2P stage 1 fps sample was 58 (avg 60). Not a concern on its own.

## Files
- `1p/`, `2p/`, `strict1p/`: `playthrough.json`, `<stage>/sheet.png`, and `.log` files.
- `perf/`: `perfbench.json`, `summary.md`, `perf.log`.
