# Environments r33 — orchestration state

## Scope and rules
- Branch: environments-r33. Initial tree clean except the untracked r33 orchestrator brief; include that brief in the first runner commit. No push, branch switch, main/master operation or publishing.
- Stage4-env: old 5.83, boards r2/r3. Stage2-env: old 6.08, boards r9/r10. Bonus camp excluded.
- Each scene: baseline → approved references and blueprint → first build → board 1 → one fix → final board. No second fix.
- Team: Opus/Sol xhigh builders; Sonnet/Opus/Sol/Terra/Luna medium critics; Fable/Astra xhigh fixers; Haiku or Luna medium runners. Luna lean verdict early, one retry maximum then same four seats for both boards. Never Astra critic.
- :5190 systemd user service kca-dev-5190 must remain up; restart only with systemctl --user restart kca-dev-5190. Never pattern-kill Vite/Node.
- Captures only capture.mjs; Blender only blender-run.mjs, max3 globally, CPU for non-bakes; assert discarded clean_form islands. No frozen actor/weapon edits or brighter albedo for contrast. Close-up focal-form improvement is a promotion gate; variation planned from blueprint; fixes visible at 1600×900.
- Low every stage×phase ≤12ms approximate1650Ti; High native2560×1440 ≤12ms raw5070. Preserve same-session baseline for A/B.

## Current step
2026-10-30: Read r33/r32 briefs, r32 final and board notes, focal-kit review, model-builder skill/references, art pipeline and architecture. Verified branch and initial status. Provider capabilities checked once; all required targets available.
Both scenes freshly captured (22 runs, zero errors); step(a) validation closure pending. Low shipped scale valid, all-stage max9.19ms; Stage4 max8.71, Stage2 max8.52. High1967×1106 is capped and NOT native1440p approval. Original runner omitted required native check and some image inspections; new bounded closure task assigned. No owner decision required. No build/promotion/boards yet. Sol reference targets may proceed from existing valid frames alongside closure; no implementation before approved blueprint/refs.
Orchestrator inspected Stage4 courtyard2P, Stage2 screen2Seraphine and screen0Brann full frames: confirms regular crisp blocks, bullseye scutes and rectangular neck-side patch. Cobra visible in courtyard; closure runner will crop correct region. Scene camera positions differ correctly by screen; similar Stage2 focal framing is not evidence of ignored screen selection.

## Ownership and children
- Orchestrator: STATE.md, blueprints, task briefs, decisions and FINAL.md.
- Baseline runner: Haiku5.5 medium, COMPLETED; both scene baseline evidence, immutable baseline build/assets, baseline-report.md; no source edits or commits.
  TaskId: node:delegated-task:command%3Amcp%3A553dde30-0ae3-4b98-aea5-63cdb6ef78bf%3Adelegate-task%3Ac7e43185-2f50-4002-ad6c-948a585a9703
  Link: <t3-thread://v2/dd9d199e-852d-44e3-a2d3-62d31f3a5af2/thread:delegated-task:command%3Amcp%3A553dde30-0ae3-4b98-aea5-63cdb6ef78bf%3Adelegate-task%3Ac7e43185-2f50-4002-ad6c-948a585a9703>
  Result: docs/notes/env-r33/baseline-report.md; gaps sent to separate closure task. Original task complete, not replaced while running.
- Baseline closure: Haiku5.5 medium COMPLETED including automatic continuation; nativeHigh, missing visual review/crops, baseline asset routing and metadata corrections delivered.
  TaskId: node:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A4759f8be-9daa-47e7-946b-67e86e80395d
  Link: <t3-thread://v2/dd9d199e-852d-44e3-a2d3-62d31f3a5af2/thread:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A4759f8be-9daa-47e7-946b-67e86e80395d>
- Reference artist: Sol6.1 xhigh RUNNING; both scene game-camera/material imagegen targets, owned docs/refs/c2/envs/{stage4-env,stage2-env}/r33 and reference-handoff.md.
  TaskId: node:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A13b20d20-25ba-44c4-acc2-6eb2d444468e
  Link: <t3-thread://v2/dd9d199e-852d-44e3-a2d3-62d31f3a5af2/thread:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A13b20d20-25ba-44c4-acc2-6eb2d444468e>
Both completions wake orchestrator; end turn without polling.
2026-10-30 closure interim notification: first runner turn ended while native benchmark continued; thread read shows automatic continuation ordinal2 already RUNNING. Do not launch duplicate or replace. Native perf JSON/summary now exist; runner owns validation/report finalization. All22 sheets reported viewed (16 previously unviewed, correcting initial14 estimate). New cobra/neck-patch/rim crops and crop indices saved. Tours remain screen0 only; individual per-screen captures provide stage coverage. Screenshot frame0000 matches post-advance samplef0/tick495, not details.start/tick480. Await actual closure handoff before gate approval. Sol reference task still outstanding.
- No auxiliary servers started.
- Baseline docs committer: Haiku5.5 medium RUNNING, exact8docs only, Sol reference files excluded.
  TaskId: node:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A4bff3b37-a8b2-4375-a6e9-1f227ff57126
  Link: <t3-thread://v2/dd9d199e-852d-44e3-a2d3-62d31f3a5af2/thread:delegated-task:command%3Amcp%3A7bbbea4d-4a37-4acf-8d72-4bfecfdc4462%3Adelegate-task%3A4bff3b37-a8b2-4375-a6e9-1f227ff57126>
  Resume: verify git log -1 exact trailer and record SHA; reference approval still pending Sol result.

## Scores, releases, commits
| Scene | Old | Board 1 | Final | Release |
|---|---:|---|---|---|
| stage4-env | 5.83 | pending r2 | pending r3 | none |
| stage2-env | 6.08 | pending r9 | pending r10 | none |
No r33 commits or promoted SHAs yet. No owner decision pending. Start asset hashes: Stage4 d00e4884f20282fe182fc311f9802ad96b7994972f67621d3c3044950a1e3eb6; Stage2 5e73059ac65895f296b84799585f71918b07a408f7b9bc3d1143d8b89b3512cd. Snapshot/build progress/tmp/env-r33-baseline (live sources unchanged). Initial HEAD b3d34c84d638681e84ef34782ad7052d476b04ef.

## Next
Baseline accepted: Low allstage9.19ms max, Stage4 Low8.71/nativeHigh1.79ms; Stage2 Low8.52/nativeHigh1.86ms. High actual2560×1440,8rows20clean samples,0errors. Corrected runner's false High≈1650Ti gap: only raw5070 High counts. Parent inspected corrected cobra and neck patch crops. Optional boss crops not blocking (fullframes/sheets present). JS spikes117/137ms disclosed for later comparison. Scratch snapshot routing applies globally per invocation; separate baseline/candidate invocations with correct snapshots, nativeHigh override on both, repeat same-session baseline at release.
Step(a) CLOSED, step(b) reference generation running. First docs checkpoint through Haiku runner pending launch; include r33 orchestrator brief and baseline/state/task docs, exclude reference artist work in progress. Then review Sol references, write blueprints and disjoint builder briefs; no builds before refs approved. Final report must contain score table and same-shot start/final panels for both scenes.
