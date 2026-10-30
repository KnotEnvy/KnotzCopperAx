# High-detail stages (r34+) — STATE

Orchestrator: Claude Opus 5.5 xhigh (own top-level T3 thread; the owner talks to it directly).
Brief: docs/notes/c2-briefs/hd_r34_orchestrator.md. Branch: `hd-stages-r34` (from master 0609b503 = GitHub main 8659851b).
Never push, never touch master/main. Commits via the Haiku committer with the hd-stages-r34 OVERRIDE.

## Program order and status
| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Engine foundation (per-tier assets, lazy HD load, High-only render hooks, measurement, Low-unchanged proof) + Options/loading UX | **building** | exit: one stage loads a High variant, Low untouched, proven by A/B |
| 0b | Terra image-generation check | **running** | decides whether Terra can do the reference art |
| 1 | Stage 1 pilot (`hd-stage1`, Low item lookdev-stage1 7.58) | queued | refs + blueprint may start during step 0 if Terra passes |
| 2 | Stage 5 (`hd-stage5`, Low 6.83) | queued | |
| 3 | Stage 3 (`hd-stage3`, Low 6.54) | queued | |
| 4 | Stage 2 (`hd-stage2`, Low 6.42) | queued | |
| 5 | Stage 4 (`hd-stage4`, Low 6.25) | queued | |
One round per stage: refs → blueprint → build → gates → promote → board → one fix → final board.

## Children (role · model · taskId)
| Role | Model | Brief | taskId | State |
|---|---|---|---|---|
| Checkpoint 1 committer | Haiku 5.5 medium | committer.md + commit_hd_r34_01_start.txt | (pending) | |
| Terra image-gen check | Terra 6.1 high | hd_r34_terra_imagecheck.txt | (pending) | |
| Engine foundation | Opus 5.5 xhigh | hd_r34_foundation_engine.txt | (pending) | |
| Options/loading UX | Sonnet 5.5 high | hd_r34_foundation_ux.txt | (pending) | |

## Decisions
- 2026-10-30: tier contract set by the orchestrator (both foundation briefs): effective `game.detail` = `&detail=` URL
  override, else `quality==='high' && settings.detail!=='low'` → 'high', else 'low'. Low quality forces detail 'low'.
  HD variants are opt-in per asset in the manifest (no probe fetches). Progress via bus event `assets:progress`.
- Foundation and UX run in parallel with disjoint ownership (engine: src/assets, src/core/config.js, src/game/Settings.js,
  src/game/StageRunner.js, src/levels/LevelDirector.js, src/render/** additive, tools/hd/**, perfbench additive;
  UX: src/ui/** only).

## Commits on hd-stages-r34
(none yet)

## Open problems / owner questions
- Default quality is `high`, so a weak-GPU first-time player gets High (and, once they exist, HD downloads). Ask the
  owner whether first launch should auto-pick Low on weak GPUs.
