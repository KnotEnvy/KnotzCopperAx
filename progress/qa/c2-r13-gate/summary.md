# C2 r13 playtest gate — QA summary

Build: working tree at perfbench time, git b47598ff (perfbench header). Dev server :5190 only. GPU: RTX 5070 (ANGLE D3D12) in every capture.
Brief: docs/notes/c2-briefs/qa_playtest_gate_r13.txt. Times are sim seconds from the playthrough harness (wall time in brackets).

## Verdict

| run | result | softlocks | page / console / game errors | camps (bonus1–4) | bosses (5) | ending + ranking |
|---|---|---|---|---|---|---|
| 1P (`1p/`) | **PASS** — complete | 0 | 0 / 0 / 0 | 4/4 stageClear | 5/5 | reached, then title |
| 2P (`2p/`, PT_P2=1) | **PASS** — complete | 0 | 0 / 0 / 0 | 4/4 stageClear | 5/5 | reached, then title |
| strict 1P (`strict1p/`, PT_ARCADE=1) | info — game over in stage 5 | 0 | 0 / 0 / 0 | — | 4/5 (Morvane not reached) | not reached |

Both PASS runs used the harness's QA extra credits (1P: 1, 2P: 2) so the ending is reachable, as the brief allows. No run failed, so no re-runs were needed.

## Run 1 — 1P full Chapter 1 (`1p/playthrough.json`)

| stage | time (s) [wall] | deaths (P1) | continues | boss | errors | fps sample |
|---|---|---|---|---|---|---|
| stage1 | 244.5 [100.5] | 2 | 0 | The Brute Brothers | 0 | 60 |
| bonus1 (camp) | 36.5 | 0 | 0 | — | 0 | — |
| stage2 | 485.5 [114.6] | 4 | 1 | Hollow Knight Captains | 0 | 60 |
| bonus2 (camp) | 36.5 | 0 | 0 | — | 0 | — |
| stage3 | 399.5 [100.6] | 3 | 1 | The Wyrm Rider | 0 | 60 |
| bonus3 (camp) | 37.5 | 0 | 0 | — | 0 | — |
| stage4 | 437.5 [50.7] | 4 | 1 | Iron Chancellor Varkhul | 0 | 60 |
| bonus4 (camp) | 12.5 | 0 | 0 | — | 0 | — |
| stage5 | 517.5 [47.0] | 4 | 1 (+1 QA extra credit) | Morvane Deathcoil | 0 | 60 |

Total: 2345 sim s, 533 wall s, extra credits 1.

## Run 2 — 2P full Chapter 1 (`2p/playthrough.json`)

Deaths are listed per player (P1,P2).

| stage | time (s) [wall] | deaths (P1,P2) | continues | boss | errors | fps sample |
|---|---|---|---|---|---|---|
| stage1 | 318.5 | 3,2 | 1 | The Brute Brothers | 0 | 60 |
| bonus1 (camp) | 36.5 | 0,0 | 0 | — | 0 | — |
| stage2 | 529.5 | 3,3 | 1 | Hollow Knight Captains | 0 | 60 |
| bonus2 (camp) | 36.5 | 0,0 | 0 | — | 0 | — |
| stage3 | 451.5 | 2,1 | 1 | The Wyrm Rider | 0 | 60 |
| bonus3 (camp) | 37.5 | 0,0 | 0 | — | 0 | — |
| stage4 | 667.5 | 6,3 | 2 | Iron Chancellor Varkhul | 0 | 60 |
| bonus4 (camp) | 12.5 | 0,0 | 0 | — | 0 | — |
| stage5 | 693.5 | 5,3 | 3 (+2 QA extra credits used by P1) | Morvane Deathcoil | 0 | 60 |

Total: 2927 sim s, 553 wall s. stage4 logged 7 ringouts and stage5 3 (ringout counter, not an error).

## Strict 1P arcade run (`strict1p/playthrough.json`) — information only

| stage | time (s) | deaths | continues | boss |
|---|---|---|---|---|
| stage1 | 243.5 | 2 | 0 | The Brute Brothers (beaten) |
| stage2 | 491.5 | 5 | 1 | Hollow Knight Captains (beaten) |
| stage3 | 400.5 | 3 | 1 | The Wyrm Rider (beaten) |
| stage4 | 490.5 | 4 | 1 | Iron Chancellor Varkhul (beaten) |
| stage5 | 287.5 | 3 | 0 | — (GAME OVER before Morvane) |

**Result: reached stage 5 and game over there, after beating four bosses.** Continues used before that: one each in stages 2–4. Stage 5 ended at its 3rd death with no continue taken.

## perfbench — ≈1650 Ti ms (High, 1920x1080, brann+seraphine, 20×2 GPU samples)

Source: `perf/summary.md`. Budget flag: anything above 9.3 ms. **Over budget: 10 of 20 stage/phase cells.** Worst case 11.40 ms.

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 7.47 | 7.95 | 7.95 | 8.14 |
| 2 | 8.24 | **9.48** | **9.96** | **9.48** |
| 3 | **9.67** | **10.06** | 8.71 | 8.71 |
| 4 | 8.04 | **9.48** | **10.06** | **10.73** |
| 5 | 8.71 | 9.29 | **11.40** | **9.86** |

Over 9.3 ms: stage2/combat 9.48, stage2/cast 9.96, stage2/boss 9.48, stage3/reveal 9.67, stage3/combat 10.06, stage4/combat 9.48, stage4/cast 10.06, stage4/boss 10.73, stage5/cast 11.40, stage5/boss 9.86.

Note: this perfbench run has only candidate rows (the A/B base column is empty), so there is no base-vs-cand comparison in this gate.

## Clips and visuals

- **clipcheck:** not run. No run produced an MP4 (`find` returned 0 for the gate directory).
- **Stage sheets reviewed:** all five stage sheets for 1P and all five for 2P. The strict run's and the bonus sheets were not reviewed.
- Across the reviewed sheets all five bosses appear in the frames (Brute Brothers, Hollow Knight Captains, Wyrm Rider, Varkhul, Morvane), and I saw no T-poses, black frames or missing models at contact-sheet size. The strict-run stages and the 1P/2P bonus sheets were not reviewed.

## Issues seen

1. **Perf over budget** in stages 2–5 (10 cells over 9.3 ms; stage5/cast 11.40 ms and stage4/boss 10.73 ms are the largest). Stage 3 reveal is at 9.67 ms. Relevant to the GTX 1650 Ti target.
2. **Strict arcade 1P ended in stage 5** before Morvane (information only, not a gate failure). The run was not continued past its 3rd death in stage 5.
3. **Ending only reached with QA extra credits.** Both PASS runs needed extra credits (1P: 1, 2P: 2) to see the ending. That matches the brief; the strict run did not reach it.
4. **2P stage 4 ringouts (7)** and stage 3 (2) are high for a co-op stage. Logged as a counter, not an error; worth a look if ringouts are supposed to be rare.
5. **Not verified:** the realtime fps sample is 60 in every stage of every run, but the machine is busy this wave, so it adds little signal. Per the wave rules, the GPU timer numbers are what counts.

No console, page or game errors were recorded in any run (the three grep hits per log were the empty `"errors": []` fields).
