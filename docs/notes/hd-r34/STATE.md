# High-detail stages (r34+) — STATE

Orchestrator: Claude Opus 5.5 xhigh (own top-level T3 thread; the owner talks to it directly).
Brief: docs/notes/c2-briefs/hd_r34_orchestrator.md. Branch: `hd-stages-r34` (from master 0609b503 = GitHub main 8659851b).
Never push, never touch master/main. Commits via the Haiku committer with the hd-stages-r34 OVERRIDE.

## Program order and status
| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Engine foundation (per-tier assets, lazy HD load, High-only render hooks, measurement, Low-unchanged proof) + Options/loading UX | **building** | exit: one stage loads a High variant, Low untouched, proven by A/B |
| 0b | Terra image-generation check | **PASS** | image_gen__imagegen; text-to-image + input-image paint-over both work; 1672x941, ~40 s/image. Files docs/refs/c2/hd/_check/ |
| 0c | First-launch slow-GPU check (owner asked 2026-10-30) | **queued** — launch after the engine + UX children finish (same files) | brief hd_r34_gpu_check.txt, Sonnet 5.5 high |
| 1 | Stage 1 pilot (`hd-stage1`, Low item lookdev-stage1 7.58) | **baseline + refs running; blueprint DRAFT** | docs/notes/blueprints/stage1_hd.md (A huts=Sol max, B kit=Sol xhigh, C lane+trees=Sol xhigh, D composition/release=Opus xhigh); finalise after Terra refs + foundation §4 B/D |
| 2 | Stage 5 (`hd-stage5`, Low 6.83) | queued | |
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
| Engine foundation | Opus 5.5 xhigh | hd_r34_foundation_engine.txt | node:delegated-task:command%3Amcp%3A997d4b99-1209-4fb2-b201-a7b7baed9123%3Adelegate-task%3Ahd-r34-foundation-engine | running |
| Options/loading UX | Sonnet 5.5 high | hd_r34_foundation_ux.txt | hd-r34-foundation-ux | done (src/ui/options.js, hdLoading.js, UI.js, styles.js; notes docs/notes/hd-r34/ux.md; panels progress/shots/hd-r34/ux/) — reviewed OK; verified only with its fake hook (__KCA.debug.fakeHdProgress) → re-check against real engine events at the foundation gate |

## Prepared, waiting for the foundation exit
- Builder briefs: hd_r34_stage1_A_huts.txt (Sol max), _B_kit.txt (Sol xhigh), _C_ground.txt (Sol xhigh),
  _D1_composition.txt (Opus xhigh); shared rules hd_r34_common_rules.txt. D2 (integration + release) launches after A-C deliver.
- Foundation follow-up (hd_r34_foundation_followup.txt): &hdtry candidate switch + n8ao AO (APPROVED, opt-in hd.render.ao,
  High only, off by default, ≤ 1.5 ms at 1440p) + any exit-review fixes ({{REVIEW_FIXES}} placeholder).
- Launch order at foundation exit: commit checkpoint 2 → GPU check (0c) + foundation follow-up + A, B, C, D1 in parallel.

## Decisions
- 2026-10-30: tier contract set by the orchestrator (both foundation briefs): effective `game.detail` = `&detail=` URL
  override, else `quality==='high' && settings.detail!=='low'` → 'high', else 'low'. Low quality forces detail 'low'.
  HD variants are opt-in per asset in the manifest (no probe fetches). Progress via bus event `assets:progress`.
- Foundation and UX run in parallel with disjoint ownership (engine: src/assets, src/core/config.js, src/game/Settings.js,
  src/game/StageRunner.js, src/levels/LevelDirector.js, src/render/** additive, tools/hd/**, perfbench additive;
  UX: src/ui/** only).

## Commits on hd-stages-r34
- 4034a5b4 checkpoint 1: orchestrator brief, STATE, step 0 briefs

- Terra paint-over lessons for real ref briefs: it over-dramatises (set the whole background on fire, added a burning
  castle) and makes puddles glary. Prompts must pin fire to the authored sources, forbid new landmarks, keep mud matte
  with restrained puddles (Stage 4 lost points to wet glare), and keep the value plan of the game frame.

- Stage 1 baseline close views (progress/shots/hd-stage1/baseline/close/) are unusable (cameras inside the hut roof /
  watchtower). Terra paints centrepieces from 2x crops of the game-camera frames instead. For the centrepiece close-up
  GATE, define the close camera as the stage camera moved along its own view ray toward the object (same yaw/pitch),
  framing the object at ~60% of frame height; put that recipe in the Stage 1 QA brief.

## Open problems / owner questions
- RESOLVED (owner 2026-10-30): "we should probably have a check for slow gpu's - otherwise load on high" → step 0c.
