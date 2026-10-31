# High-detail stages (r34+) — STATE

Orchestrator: Claude Opus 5.5 xhigh (own top-level T3 thread; the owner talks to it directly).
Brief: docs/notes/c2-briefs/hd_r34_orchestrator.md. Branch: `hd-stages-r34` (from master 0609b503 = GitHub main 8659851b).
Never push, never touch master/main. Commits via the Haiku committer with the hd-stages-r34 OVERRIDE.

## OWNER RULE (2026-10-30): STOP AFTER STAGE 1. Human review between EVERY stage until the owner says otherwise.
Finish Stage 1 through its final board (release → board → one fix → final board), report (score table + start-vs-final
panels), then WAIT. Do not start Stage 5 (or any stage) without the owner's go.

## Program order and status
| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Engine foundation + Options/loading UX | **DONE — exit approved 2026-10-30** | lowproof PASS 5 stages (81 files same bytes, 0 .hd on Low, Low max 9.58 ms); highgate PASS (fixture, native 2560x1440, 1.57 ms); native 1440p adopted (all 20 rows ≤ 1.96 ms); KTX2+meshopt for HD files; reports progress/tmp/hd-r34-foundation/{lowproof,highgate}/ |
| 0b | Terra image-generation check | **PASS** | image_gen__imagegen; text-to-image + input-image paint-over both work; 1672x941, ~40 s/image. Files docs/refs/c2/hd/_check/ |
| 0c | First-launch slow-GPU check (owner asked 2026-10-30) | **DONE — approved** (orchestrator fix: GTX 1070/1080 (Ti) + Titan X/Xp → High; 67/67 tests) | brief hd_r34_gpu_check.txt, Sonnet 5.5 high |
| 1 | Stage 1 pilot (`hd-stage1`, Low item lookdev-stage1 7.58) | **A2/B2/C2 approved; waiting for D1 → then D2 integration + release** | docs/notes/blueprints/stage1_hd.md (A huts=Sol max, B kit=Sol xhigh, C lane+trees=Sol xhigh, D composition/release=Opus xhigh); finalise after Terra refs + foundation §4 B/D |
| 2 | Stage 5 (`hd-stage5`, Low 6.83) | **ON HOLD — owner review after Stage 1** | |
| 3 | Stage 3 (`hd-stage3`, Low 6.54) | queued | |
| 4 | Stage 2 (`hd-stage2`, Low 6.42) | queued | |
| 5 | Stage 4 (`hd-stage4`, Low 6.25) | queued | |
One round per stage: refs → blueprint → build → gates → promote → board → one fix → final board.

## Children (role · model · taskId)
| Role | Model | Brief | taskId | State |
|---|---|---|---|---|
| Checkpoint 1 committer | Haiku 5.5 medium | committer.md + commit_hd_r34_01_start.txt | hd-r34-commit-01 | done 4034a5b4 |
| Terra image-gen check | Terra 6.1 high | hd_r34_terra_imagecheck.txt | hd-r34-terra-check | done PASS |
| Stage 1 baseline (QA) | Haiku 5.5 high | hd_r34_stage1_baseline.txt | hd-r34-stage1-baseline | stills + inventory done; perf runs finishing (auto-resumes, hasPendingChildRuns) |
| Stage 1 reference art | Terra 6.1 high | hd_r34_stage1_refs.txt | hd-r34-stage1-refs | done; APPROVED with notes (docs/refs/c2/hd/stage1/REVIEW.md) |
| Engine foundation | Opus 5.5 xhigh | hd_r34_foundation_engine.txt | hd-r34-foundation-engine | done (approved) |
| Options/loading UX | Sonnet 5.5 high | hd_r34_foundation_ux.txt | hd-r34-foundation-ux | done (src/ui/options.js, hdLoading.js, UI.js, styles.js; notes docs/notes/hd-r34/ux.md; panels progress/shots/hd-r34/ux/) — reviewed OK; verified only with its fake hook (__KCA.debug.fakeHdProgress) → re-check against real engine events at the foundation gate |

## Stage 1 build (launched 2026-10-30)
| A huts | Sol 6.1 max | hd_r34_stage1_A_huts.txt | hd-r34-s1-A-huts | pass 1 done (contract PASS, 7 huts 18-36k tris, KTX2 47.6 MB), NOT a clear upgrade at review: hut_3 roof lost its pitched/hipped silhouette (vertical straw wall, box read), thatch darker/flatter than Low at game camera, foundations = rounded-loaf rows; hut_5/hut_7 structure good |
| A2 huts rework | Sol 6.1 max | hd_r34_stage1_A2_huts_rework.txt | hd-r34-s1-A2-rework (taskId prefix command%3Amcp%3Acf8222d2-…, new orchestrator session) | done: APPROVED (pitch ±1.5° of Low, eaves ≥ Low, thatch display luma 0.92-1.01 × Low; contract PASS; 45.6 MB) |
| B stones/props/palisade | Sol 6.1 xhigh | hd_r34_stage1_B_kit.txt | hd-r34-s1-B-kit | pass 1 done, REJECTED at close-up review (38k of ~350k tris; stones = wood-grain lumps worse than Low; stakes/rails minimal; crate_a == crate_b; blob sacks; box beams). Watchtower layout + barrel/crate bases kept |
| B2 kit rework | Sol 6.1 xhigh | hd_r34_stage1_B2_kit_rework.txt | hd-r34-s1-B2-rework | done: stones (22.6k), props (68k), watchtower APPROVED; stakes/rails CONDITIONAL (D2 decides in scene vs Low palisade). Verdicts in docs/notes/hd-r34/stage1-review.md |
| C lane + trees | Sol 6.1 xhigh | hd_r34_stage1_C_ground.txt | hd-r34-s1-C-ground | pass 1 done, REJECTED at game-camera review: layout good (wandering per-screen ruts, crossing track, boot prints, 7 puddles; belt relief -7.9..+4.9 cm; 296k tris; 8192 KTX2) but the lane reads as one uniform dark red clay plane: ruts invisible, ash gone; trees ≈ Low |
| C2 lane read rework | Sol 6.1 xhigh | hd_r34_stage1_C2_ground_rework.txt | hd-r34-s1-C2-rework | done: lane APPROVED (ruts 22-28 cm read, ash 17 %, soil 0.93-1.09 × Low, 328k tris, 48 MB); trees keep Low; composition items handed to D2 (stage1-review.md) |
| D2 integration + release | Opus 5.5 xhigh | hd_r34_stage1_D2_release.txt | (launch after checkpoint 4 commit) | queued (brief has value-plan item 1b + D1 addendum) |
| D1 composition | Opus 5.5 xhigh | hd_r34_stage1_D1_composition.txt | hd-r34-s1-D1-compose | DONE: hd*.js layer, 6 Low-literal branch points; lowproof all-5 PASS (S3 9 s non-det re-run PASS); with final files 1.73-2.11 ms @1440p, 310-377 draws, 3.4-3.8 M tris, VRAM 1.05-1.18 GB, HD 145.9 MB (budget 150); AO off. Review: s1 richer; s0 lower frame darker/emptier (verge 31 vs Low 46 luma) → D2 item 1b |
| Checkpoint 4 committer | Haiku 5.5 medium | commit_hd_r34_04_stage1_build.txt | hd-r34-commit-04 | running |
| Foundation follow-up (&hdtry, encoders as devDeps, n8ao AO) | Opus 5.5 xhigh | hd_r34_foundation_followup.txt | hd-r34-foundation-followup | DONE, approved: &hdtry=<id>[:hd|only][+json]=<url>; export `node tools/hd/ktx2glb.mjs in.glb out.hd.glb` + hdcheck; hd.render.ao opt-in (+0.71-0.85 ms @1440p, fighters 35 %, glow skip; OFF in every stage); lowproof PASS vs fa0363c3 (Stage 3 9 s capture moment non-deterministic in base itself); highgate S1 PASS max 1.67 ms |
| Checkpoint 3 committer | Haiku 5.5 medium | commit_hd_r34_03_engine_followup.txt | hd-r34-commit-03 | done 12a689bf |
| 0c slow-GPU check | Sonnet 5.5 high | hd_r34_gpu_check.txt | hd-r34-gpu-check | done (src/core/gpuTier.js, config.js first-run hook, Settings qualitySource, options "(auto)", src/ui/slowHint.js via dynamic import from config.js on High only; notes docs/notes/hd-r34/gpucheck.md). lowproof NOT run by it → the D1/D2 lowproof runs cover it |
| Checkpoint 2 committer | Haiku 5.5 medium | commit_hd_r34_02_foundation.txt | hd-r34-commit-02 | done fa0363c3 |
Progress item progress/items/hd-stage1.json created (status building, iter 0).

## Prepared (history)
- Builder briefs: hd_r34_stage1_A_huts.txt (Sol max), _B_kit.txt (Sol xhigh), _C_ground.txt (Sol xhigh),
  _D1_composition.txt (Opus xhigh); shared rules hd_r34_common_rules.txt. D2 (integration + release) launches after A-C deliver.
- Foundation follow-up (hd_r34_foundation_followup.txt): &hdtry candidate switch + n8ao AO (APPROVED, opt-in hd.render.ao,
  High only, off by default, ≤ 1.5 ms at 1440p) + any exit-review fixes ({{REVIEW_FIXES}} placeholder).
- Launch order at foundation exit: commit checkpoint 2 → GPU check (0c) + foundation follow-up + A, B, C, D1 in parallel.

## Decisions
- 2026-10-30: A pass 1 sent back for one rework (roof silhouette ≥ donor envelope/pitch, thatch luma within ±10 % of Low,
  varied foundations; a hut not clearly better ships as donor). All three Stage 1 Blender builders are now in a rework pass.
- 2026-10-30: C pass 1 rejected before integration (same build-phase rework rule): ruts 18-28 cm visible at 1600x900,
  ash 15-25 % in natural drifts, soil luma within ±10 % of Low, puddles visible; trees rebuilt or kept Low.
- 2026-10-30: B pass 1 rejected before integration (a build-phase rework, NOT the stage's one fix round). Rule 12 added to
  hd_r34_common_rules.txt: budgets are targets for visible detail; neutral-light sheets required.
- 2026-10-30: tier contract set by the orchestrator (both foundation briefs): effective `game.detail` = `&detail=` URL
  override, else `quality==='high' && settings.detail!=='low'` → 'high', else 'low'. Low quality forces detail 'low'.
  HD variants are opt-in per asset in the manifest (no probe fetches). Progress via bus event `assets:progress`.
- Foundation and UX run in parallel with disjoint ownership (engine: src/assets, src/core/config.js, src/game/Settings.js,
  src/game/StageRunner.js, src/levels/LevelDirector.js, src/render/** additive, tools/hd/**, perfbench additive;
  UX: src/ui/** only).

## Commits on hd-stages-r34
- 4034a5b4 checkpoint 1: orchestrator brief, STATE, step 0 briefs
- fa0363c3 checkpoint 2: foundation + UX + Stage 1 baseline notes, refs, blueprint, briefs (progress/items/hd-stage1.json goes in the next commit)
- 12a689bf checkpoint 3: engine follow-up (&hdtry, encoders, opt-in AO), slow-GPU check, Stage 1 reviews + rework briefs, B kit scripts

- Terra paint-over lessons for real ref briefs: it over-dramatises (set the whole background on fire, added a burning
  castle) and makes puddles glary. Prompts must pin fire to the authored sources, forbid new landmarks, keep mud matte
  with restrained puddles (Stage 4 lost points to wet glare), and keep the value plan of the game frame.

- Stage 1 baseline close views (progress/shots/hd-stage1/baseline/close/) are unusable (cameras inside the hut roof /
  watchtower). Terra paints centrepieces from 2x crops of the game-camera frames instead. For the centrepiece close-up
  GATE, define the close camera as the stage camera moved along its own view ray toward the object (same yaw/pitch),
  framing the object at ~60% of frame height; put that recipe in the Stage 1 QA brief.

- Pre-existing (not HD): each stage cycle adds ~50 GPU textures on Low assets too (renderer.clearEnv likely does not
  dispose textures). Low path is frozen this program: report to the owner as a future perf item, do not fix here.
- `dashboard/` (untracked, created 18:03) is not from this program: never stage it.

## Open problems / owner questions
- RESOLVED (owner 2026-10-30): "we should probably have a check for slow gpu's - otherwise load on high" → step 0c.
