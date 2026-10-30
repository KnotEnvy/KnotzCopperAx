# Environments r33 — final handback

Both scenes completed the authorized baseline → build → board → one fix → final board cycle. Both releases are live and pass the GPU gates. Neither reached the visual PASS bar. No further fix was started; bonus camp and frozen actor/weapon assets remained out of scope. No owner decision is required to close this round.

| Scene | Old board | Board 1 | Final board | Final votes |
|---|---:|---:|---:|---|
| Stage 4 — Serpent Keep Gates | 5.83 | 6.46 FAIL (r2) | **6.25 FAIL (r3)** | 0/4 PASS |
| Stage 2 — Shellback Crossing | 6.08 | 6.21 FAIL (r9) | **6.42 FAIL (r10)** | 0/4 PASS |

Scores are the mean of six per-axis medians, independently checked against board_median.mjs. Both boards use Sonnet5.5, Opus5.5, Sol6.1 and Terra6.1 at medium. Luna failed its initial task and one lean retry separately on each scene; the brief therefore required those same four seats for each final board. No Astra critic substituted. PASS required3/4 seats, each satisfying every-axis>=8 and the modern blind-reference condition. Raw seat votes were not rewritten. Detailed results: [Stage4 final board](stage4-final-board.md), [Stage2 final board](stage2-final-board.md).

## What shipped and what remains

**Stage4:** mixed coursed ashlar and recessed joints, cold architectural lighting with local torch warmth, irregular stone face planes/depths, darken-only tone groups and weathering; reduced floor/pedestal glare and local lighting for existing crate/urn materials. A local moat-water roughness correction resolved the measured HDR instability. Critics still unanimously see manufactured stone, competing hard wet-floor highlights and coarse retained cobra/plinth forms. The final board is0.21 below Board1 despite technical gains; keep that result visible. Comparative parent close checks did not guarantee the independent visual bar.

**Stage2:** a more varied lashed village, rope deduplication, broken rim foam/wake, and edge-grown keratin bands replacing the large bullseyes. The shared world field joins deck and original hood material. The proposed hood/collar geometry failed the close-up gate and was withheld; only the material fix shipped on original geometry. Critics still see plain panel-like scutes, a hard water-contact edge, repeated village surfaces and rough head/neck forms. The original collar panel is unresolved.

No albedo lift was used to win contrast. Geometry and shader variation were planned and checked at1600x900. Rejected candidates and historical failures remain in local evidence; no additional fix follows these boards.

## Matched start versus final panels

These integration panels use the same scene shot/camera and matched capture state. The fresh board comparison panels have timing differences and are not substitutes for these.

Stage4, courtyard screen2, Brann/Gorrim2P:

![Stage4 start versus final](../../../progress/tmp/env-r33-stage4-fix-integration/evidence/panels/s4-scr2-2P-brann-gorrim-start-final.png)

Path: `progress/tmp/env-r33-stage4-fix-integration/evidence/panels/s4-scr2-2P-brann-gorrim-start-final.png`.

Stage2, screen0, Brann1P:

![Stage2 start versus final](../../../progress/shots/stage2-env/env-r33-fix-release/panels/s2-scr0-1P-brann-start-vs-final.png)

Path: `progress/shots/stage2-env/env-r33-fix-release/panels/s2-scr0-1P-brann-start-vs-final.png`. Alternate: `s2-scr2-1P-seraphine-start-vs-final.png` in the same folder. Local panels and raw packs are intentionally not committed. [Inline report source](report.html) contains the score chart and both panels for the workspace viewer.

## Performance and validation

| Final scene | Low, approx1650Ti | High, raw RTX5070 native2560×1440 |
|---|---:|---:|
| Stage4 | 9.67ms | 1.95ms |
| Stage2 | 8.62ms | 1.88ms |

The final **combined-scenes** Low run covers all5stages × reveal/combat/cast/boss: all20rows pass<=12ms, maximum9.67ms atStage4boss,20cleanGPU samples per row, zero new programs during measurement. Both final source sets and served assets were frozen and checked before/after. Low uses the shipped1536×864 drawing buffer in a1920×1080 viewport; this is a5070-derived1650Ti estimate, not native1080p or physical1650Ti hardware. The closure is single-target, with raw samples and per-row spread, not A/B confidence intervals. High numbers are the separately gated, same-session A/B integration runs with actual2560×1440 asserted on both arms; High's gate is raw5070, not the1650Ti column.

Combined evidence: `progress/tmp/env-r33-stage2-pack-r10/combined-low.json` and `perf-low/bench/perfbench.json`; raw SHA256 `c9c5bac6024ce304826915977e570b957661eaa98746fcad00757633ebc2f937`. Frozen source tree `797f0bdbf4bef4f9d4e3102a167a37e490749dbd` at fix commit8e4620cb. Seven combat JS slices exceeded50ms, maximum135.2ms(Stage2); the GPU pass is not a CPU-smoothness certification.

Fresh final packs contain18Stage4 and13Stage2 captures, full-size gameplay/boss frames, native/close crops, Lowgrey, sampled motion and independent blind sources. No new page/GPU errors reported. Inherited Brann POSITION min/max warnings remain, without a proven source-asset identification. Motion reviews are sampled, with some short extracted strips; continuous motion was not certified. Stage4 long boss windows are time-lapse, and before/after board frames are not fully timing matched.

Stage4 raw modelQA is WARN for3inherited rear intersections; an untouched donor's historical FAIL remains disclosed. Corrected moat scan had0/8overcap,peak313.75,extendedmax413.75; historical5/8overcap/peak7036evidence remains. Stage2 technical pose audits passed, but geometry was rejected visually anyway. The material-only selection preserves original geometry/rig and2draws/4992hood-collar triangles.

## Live hashes

| File | SHA256 |
|---|---|
| Stage4 new structural GLB | `271dbf6f39c1debd7bb33305ffff134276bb990f548f2d1d3ae9b15bd8706694` |
| Stage4 original donor kit, unchanged | `d00e4884f20282fe182fc311f9802ad96b7994972f67621d3c3044950a1e3eb6` |
| Stage2 environment GLB, unchanged | `5e73059ac65895f296b84799585f71918b07a408f7b9bc3d1143d8b89b3512cd` |
| Stage2 shell.js | `dea1b6b37c035a237f76839e4a913c03f04f641252aacbac621031e52ce5186e` |
| Stage2 tortoise.js | `70b33274548a04d16a67d6c0c5d0e74d0b5b5f8f2cb54cde5f775c72f3e48ba8` |

Parent independently rechecked13Stage4 and7Stage2 live manifest entries after all critics finished. Full manifests: `progress/tmp/env-r33-stage4-fix-integration/release/live-sha256.txt` and `progress/tmp/env-r33-stage2-fix-integration/live-SHA-manifest.json`.

## Checkpoints on environments-r33

| Checkpoint | Commit |
|---|---|
| Fresh baseline/docs, including r33 orchestrator brief | `31c2725d9e301e536f66dc2c1560d2bec1b97575` |
| Stage4 first build | `5ad7f4f0076612ce7f4e05e7d72fe925afdf3719` |
| Stage2 first build | `240ac1e6bed987c79610d84549957879c7cb69d3` |
| Stage4 Board1 | `f0ed09383c46e9056a2e06d23e43f636f5895a90` |
| Stage2 Board1 | `7487fc22e196b57609c039f1fad13563726677f1` |
| Stage4 single fix | `e1b2dd3dcfec89d192f99bd4cf1e9a295c045abc` |
| Stage2 single fix | `8e4620cbff39bfbf19cf5e02c1e0b57401df055a` |
| Stage4 final board | `ed4e344bb2b63d9b9592323aa118e5b11b1053a3` |
| Stage2 final board | `964d83507797551351f56dc2488cf240fca7503d` |

All checkpoints use the exact trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The report commit that contains this file is recorded in the closure handoff rather than self-referenced here. No push, branch switch, main/master change or publishing occurred.

## Closure

Final verified status: both scenes are complete, with no further work in this round. Stage 4 closed at 6.25 FAIL and Stage 2 at 6.42 FAIL, with 0/4 PASS votes on both final boards. The closing runner verified the Stage 2 board checkpoint, the live Stage 4 release hashes and the 7 Stage 2 live manifest entries against disk, the matched final panels, and report.html. It also confirmed that `kca-dev-5190` is active with HTTP 200, that no 5191–5193 listeners or capture/perf/Blender jobs remain, and that `public/_bench` is absent. Shared Xvfb and the user's 5190 service were left running. Intentional local board packs remain untracked, not deleted or force-added. No owner decision is pending; remaining visual gaps belong to a future authorized round.
