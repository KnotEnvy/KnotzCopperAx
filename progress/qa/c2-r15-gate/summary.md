# C2 r15 — PLAYTEST GATE summary

Build: working tree (perfbench git 135bc0b7); dev server http://127.0.0.1:5190; GPU ANGLE RTX 5070 (D3D12) on every run.
Bot: Brann (1P) / Brann + Gorrim (2P), PT_SKILL 0.85. Stage cap 900 s (playthrough harness).

## Verdict

| Run | Result | Softlocks | Page/console/game errors |
|---|---|---|---|
| 1P full Chapter 1 (`1p/`) | PASS — complete (ending, ranking, title) | 0 | 0 |
| 2P full Chapter 1, attempt 1 (`2p-run1/`) | complete, but 4 softlocks in stage 5 and stage 5 ran 916.5 s (over the 900 s cap) | **4** | 0 |
| 2P full Chapter 1, re-run (`2p/`) | PASS — complete (ending, ranking, title) | 0 | 0 |
| Strict 1P arcade (`strict1p/`) — info only | GAME OVER in stage 5 (reached stage 5 of 5) | 0 | 0 |

Gate call: **P1 PASS, P2 PASS on re-run, but the first 2P attempt failed.** The 2P softlock is intermittent (1 of 2 attempts) and has not been root-caused. Treat 2P as flaky until it is understood.

## Per-run tables

Columns: stage time = sim seconds; deaths per player; continues used; boss; errors; fps sample (realtime sample, 60 in every stage, shared GPU, so this is not a perf measure).

### 1P (`1p/`) — complete, 0 softlocks, 0 errors

| Stage | Time (s) | Deaths | Continues | Boss | Errors | fps |
|---|---|---|---|---|---|---|
| stage1 | 228.5 | 2 | 0 | The Brute Brothers (defeated) | 0 | 60 |
| bonus1 | 35.5 | 0 | 0 | — | 0 | — |
| stage2 | 449.5 | 4 | 1 | Hollow Knight Captains (defeated) | 0 | 60 |
| bonus2 | 36.5 | 0 | 0 | — | 0 | — |
| stage3 | 448.5 | 3 | 1 | The Wyrm Rider (defeated) | 0 | 60 |
| bonus3 | 32.5 | 0 | 0 | — | 0 | — |
| stage4 | 650.5 | 5 | 1 | Iron Chancellor Varkhul (defeated) | 0 | 60 |
| bonus4 | 12.5 | 0 | 0 | — | 0 | — |
| stage5 | 624.5 | 6 | 2 (both QA extra credits) | Morvane Deathcoil (defeated), chapterComplete | 0 | 60 |

Flow after stage 5: ending → ranking → highscore → title. Extra credits used: 2 (allowed by the brief).

### 2P attempt 1 (`2p-run1/`) — complete, **4 softlocks**, stage 5 over cap

| Stage | Time (s) | Deaths (P1,P2) | Continues | Boss | Errors | fps |
|---|---|---|---|---|---|---|
| stage1 | 351.5 | 3,3 | 2 | The Brute Brothers | 0 | 60 |
| bonus1 | 30.5 | 0,0 | 0 | — | 0 | — |
| stage2 | 524.5 | 3,2 | 0 | Hollow Knight Captains | 0 | 60 |
| bonus2 | 32.5 | 0,0 | 0 | — | 0 | — |
| stage3 | 457.5 | 3,1 | 1 | The Wyrm Rider | 0 | 60 |
| bonus3 | 32.5 | 0,0 | 0 | — | 0 | — |
| stage4 | 794.5 | 5,3 | 2 | Iron Chancellor Varkhul | 0 | 60 |
| bonus4 | 12.5 | 0,0 | 0 | — | 0 | — |
| stage5 | **916.5** (over 900 cap) | 4,2 | 1 | Morvane Deathcoil; **4 SOFTLOCKs** | 0 | 60 |

Softlock messages (verbatim, from `playthrough.json` / the capture log):

1. `SOFTLOCK {"stage":"stage5","at":903,"diag":{"stage":{"id":"stage5","screen":1,"wave":2,"phase":"fight","screens":3},"pending":0,"waveActors":[{"id":414,"type":"enemy","alive":true,"removed":false,"x":20.8,"z":-1,"hp":8.8…},{"id":415,"type":"enemy","alive":false,"removed":true,…}],"enemies":[{"id":414,"x":20.8,"z":-1,"hurtable":true,"hp":8.8…}],"heroes":[{"id":381,"hero":"brann","hp":46,"maxHp":48,"x":22.24,"z":-0.92,"state":"walk",…},{"id":382,"hero":"gorrim","hp":48,"maxHp":48,"x":26.66,"z":-0.91,"state":"walk",…}],"cam":{"lock":{"xMin":20,"xMax":41},"fx":27.6}}}`
2. `SOFTLOCK {"stage":"stage5","at":911,"diag":{"stage":{"id":"stage5","screen":2,"wave":0,"phase":"fight","screens":3},"pending":0,"waveActors":[{"id":418,…"hp":288},{"id":420,…"hp":74},{"id":421,…"hp":74},{"id":422,…"hp":86}],…"heroes":[{"id":381,"hero":"brann","hp":44,"state":"down",…},{"id":382,"hero":"gorrim","hp":46,"state":"getup",…}],…}}`
3. `SOFTLOCK {"stage":"stage5","at":914,"diag":{"stage":{"id":"stage5","screen":2,"wave":1,"phase":"fight","screens":3},"pending":0,"waveActors":[{"id":423,"type":"boss","alive":true,"removed":false,"x":52,"z":-2.3,"hp":636},…],"enemies":[{"id":423,…"hurtable":false,"hp":636}],"heroes":[{"id":381,"state":"idle",…},{"id":382,"state":"idle",…}],"cam":{"lock":{"xMin":41,"xMax":64},…}}}`
4. `SOFTLOCK {"stage":"stage5","at":916,"diag":{"stage":{"id":"stage5","screen":2,"wave":2,"phase":"clear","screens":3},"pending":0,"waveActors":[{"id":423,"type":"boss","alive":false,"removed":true,…},…],"enemies":[],"heroes":[{"id":381,"state":"idle",…},{"id":382,"state":"idle",…}],…}}`

Reading of the diagnostics: the first softlock fired at sim 903 s with one hurtable enemy (hp 8.8) alive at x≈20.8, while both heroes were in `walk` state; the breaker then cleared the wave. Sheet 2P-run1/stage5 shows the same frozen HUD and no change across the last several frames. The harness cleared the wave each time, so the run continued and reached the boss and ending. No page or console error was logged.

### 2P re-run (`2p/`) — complete, 0 softlocks, 0 errors (this is the PASS result)

| Stage | Time (s) | Deaths (P1,P2) | Continues | Boss | Errors | fps |
|---|---|---|---|---|---|---|
| stage1 | 355.5 | 3,2 | 1 | The Brute Brothers | 0 | 60 |
| bonus1 | 30.5 | 0,0 | 0 | — | 0 | — |
| stage2 | 517.5 | 3,3 | 1 | Hollow Knight Captains | 0 | 60 |
| bonus2 | 32.5 | 0,0 | 0 | — | 0 | — |
| stage3 | 472.5 | 2,1 | 0 | The Wyrm Rider | 0 | 60 |
| bonus3 | 32.5 | 0,0 | 0 | — | 0 | — |
| stage4 | **863.5** (close to 900 cap) | 6,5 | 3 | Iron Chancellor Varkhul | 0 | 60 |
| bonus4 | 12.5 | 0,0 | 0 | — | 0 | — |
| stage5 | 816.5 | 4,3 | 2 | Morvane Deathcoil, chapterComplete | 0 | 60 |

Flow after stage 5: ending → ranking → title. Stage 4 time varied 794.5 s (attempt 1) to 863.5 s (re-run), so it is close to the cap.

### Strict 1P arcade (`strict1p/`) — info only

| Stage | Time (s) | Deaths | Continues | Boss | Result |
|---|---|---|---|---|---|
| stage1 | 245.5 | 2 | 0 | The Brute Brothers | cleared |
| bonus1 | 33.5 | 0 | 0 | — | cleared |
| stage2 | 444.5 | 4 | 1 | Hollow Knight Captains | cleared |
| bonus2 | 32.5 | 0 | 0 | — | cleared |
| stage3 | 412.5 | 3 | 1 | The Wyrm Rider | cleared |
| bonus3 | 32.5 | 0 | 0 | — | cleared |
| stage4 | 516.5 | 5 | 1 | Iron Chancellor Varkhul | cleared |
| bonus4 | 12.5 | 0 | 0 | — | cleared |
| stage5 | 415.5 | 3 | 0 | none reached | **GAME OVER** |

Result: reached stage 5 of 5 and lost there with no continues. Morvane was not reached. Softlocks 0, errors 0.

## Perfbench (`perf/`) — High, 1920x1080, brann+seraphine, 20 GPU samples per phase

Machine state at start: no Blender job running, `progress/locks/` held only `blender-peaks.json` (no capture lock), load average about 2. One foreign headless Chromium session (not ours) was still running and was left alone. The run was therefore mostly idle, though not fully quiet.

≈1650 Ti ms = est GPU ms × 9.576 (calibration kernels).

| Stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 7.18 | 7.76 | 7.57 | 8.62 |
| 2 | 8.33 | 9.67 | 9.67 | 9.86 |
| 3 | 9.67 | 9.48 | 10.63 | 9.77 |
| 4 | 8.14 | 9.48 | 9.10 | 10.73 |
| 5 | 8.91 | **11.30** | 10.63 | 10.63 |

- Max: **11.30 ms** (stage 5 / combat).
- Over the 12 ms budget (docs/PERF.md): **none**.
- Near-budget (above 11 ms): **stage 5 / combat (11.30)**.
- Above 10 ms (watch list): stage 3 cast 10.63, stage 4 boss 10.73, stage 5 cast 10.63, stage 5 boss 10.63.
- Overdraw mean 1.7–3.4 (max p95 6); px 7.69 (1080p-equivalent passes) everywhere; new programs compiled during play: **1**, stage 3 boss phase (`vfxStoneMetalSurface3`, MeshStandardMaterial@vfx_debris#fade). First-use shader compile, so a likely hitch on first play.
- JS slices (CPU, 1650 laptop normalized): max over 50 ms in stage 1 reveal (93 ms), stage 4 combat (129.6 ms), stage 5 combat (132.8 ms). Not GPU, but they are visible hitches if they recur in play.

Full table: `perf/summary.md` and `perf/perfbench.json`.

## Clips and sheets

- No MP4s were produced by any run (the playthrough runs do not record MP4), so clipcheck had nothing to check.
- Stage sheets reviewed: `1p/stage1–5`, `2p/stage1–5`, `2p-run1/stage5`. Models present, bosses in frame on stages 1–5, no T-poses or black frames other than the fade-ins at stage start. Stage 2 and stage 3 wide-angle sheets show full crowds.
- Not visually reviewed: bonus sheets and the strict run sheets (the numeric logs for those are above).
- 2P-run1/stage5 sheet: the same frozen HUD across several frames (the softlock above).

## Issues seen

1. **2P softlock, stage 5 (attempt 1 only).** 4 SOFTLOCK events in about 13 sim s near 903–916 s, with one enemy hp 8.8 at x≈20.8 and both heroes walking, then four enemies and a boss with heroes down/getup/idle. The harness breaker cleared each wave. The re-run did not reproduce it. Needs a root-cause investigation, most likely around screen transitions (cam lock) and the last enemy of a wave, with a repro attempt before ship.
2. **Stage 5 2P run exceeded the 900 s stage cap** (916.5 s, attempt 1), and stage 4 2P is close to the cap (794.5 s and 863.5 s). Per the brief, the stage time is recorded here and the run was re-run once.
3. **Strict arcade (info): GAME OVER in stage 5** after 3 deaths and no continues. Morvane not reached.
4. **Perf near-budget:** stage 5 combat 11.30 ms ≈1650 Ti (budget 12 ms). Several other phases sit at 10.6–10.7.
5. **First-use shader compile during play:** stage 3 boss phase compiled `vfxStoneMetalSurface3` (vfx_debris fade material) during play. Worth a pre-warm.
6. **JS slices over 50 ms:** stage 4 combat (129.6 ms), stage 5 combat (132.8 ms), stage 1 reveal (93 ms).
7. Clipcheck not run (no MP4s produced).

No page, console, or game errors were logged in any run. The `errors` arrays in all playthrough runs are empty.
