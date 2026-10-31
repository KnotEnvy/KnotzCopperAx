# High-detail stages (r34+) — STATE

Orchestrator: Claude Opus 5.5 xhigh (own top-level T3 thread; the owner talks to it directly).
Brief: docs/notes/c2-briefs/hd_r34_orchestrator.md. Branch: `hd-stages-r34` (from master 0609b503 = GitHub main 8659851b).
Never push, never touch master/main. Commits via the Haiku committer with the hd-stages-r34 OVERRIDE.

## OWNER RULE (2026-10-30): STOP AFTER STAGE 1. Human review between EVERY stage until the owner says otherwise.
Finish Stage 1 through its final board (release → board → one fix → final board), report (score table + start-vs-final
panels), then WAIT. Do not start Stage 5 (or any stage) without the owner's go.

## OWNER RULE (2026-10-31): NO NEEDLESS PERF TESTS. "We do not need a bunch of needless performance tests if the first
couple look good." One highgate (load/perf/fallback/evict) + lowproof ledger/static/captures per release; when perf has a
wide margin (D2: 2.09 ms vs 12 ms), no extra perf arms (AO cost arms, perf re-runs, repeat A/Bs). Low perf A/B only when
shared/engine code changed since the last passing Low perf run. Every brief says so. (D2 was steered at 04:21 UTC to skip
the lowproof perf re-run and go straight to promote; its AO arm had already finished: 2.78 ms, AO stays off.)

## Program order and status
| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Engine foundation + Options/loading UX | **DONE — exit approved 2026-10-30** | lowproof PASS 5 stages (81 files same bytes, 0 .hd on Low, Low max 9.58 ms); highgate PASS (fixture, native 2560x1440, 1.57 ms); native 1440p adopted (all 20 rows ≤ 1.96 ms); KTX2+meshopt for HD files; reports progress/tmp/hd-r34-foundation/{lowproof,highgate}/ |
| 0b | Terra image-generation check | **PASS** | image_gen__imagegen; text-to-image + input-image paint-over both work; 1672x941, ~40 s/image. Files docs/refs/c2/hd/_check/ |
| 0c | First-launch slow-GPU check (owner asked 2026-10-30) | **DONE — approved** (orchestrator fix: GTX 1070/1080 (Ti) + Titan X/Xp → High; 67/67 tests) | brief hd_r34_gpu_check.txt, Sonnet 5.5 high |
| 1 | Stage 1 pilot (`hd-stage1`, Low item lookdev-stage1 7.58) | **FINISHED 2026-10-31 — final board r2 FAIL 0/5, median 6.83 (r1 6.83). MERGED to master on the owner's request (2026-10-31)** (docs/notes/hd-r34/FINAL.md, stage1-board2.md) | live on High: 979774fb + fix 2c016f73 |
| 2 | Stage 5 (`hd-stage5`, Low 6.83) | **ON HOLD — needs the owner's explicit go** | |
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
| D2 integration + release | Opus 5.5 xhigh | hd_r34_stage1_D2_release.txt | hd-r34-s1-D2-release (prefix command%3Amcp%3A5c70569e-…) | DONE 2026-10-31, release ACCEPTED by orchestrator: shipped kit(A2)+json, stones/props/watchtower (B2), lane (C2)+json (sha list progress/tmp/hd-s1-release/live-sha256.txt, 145.9 MB); kept Low: trees, palisade stake wall (Low reads better; palisade glb ships for the tower only, ~13 MB saveable with a tower-only export); AO off (gentle +0.67-0.80 ms, darkens); lane castShadow off. Value plan fixed by verge albedo → Low mean: near verge 0.88-0.91 × Low (D1 0.67-0.74), frame bottom 0.99-1.13, lower 40 % 0.89-0.94. 34 rut-margin groups, clay-crust detail, stone soot/moss tint. highgate PASS 2.09 ms max @1440p, 264-333 draws, VRAM ≤ 1184 MB, cold load 111 s on WSL (shader compiles; HD job 2.1 s); lowproof ledger/static/captures PASS all 5 + live ledger/static PASS; Low perf skipped (owner rule; D1 lowproof-final 9.29 ms). Tooling issue: lowproof (d) cannot build bases ≥ 12a689bf (worktree lacks node_modules; hdRender imports n8ao by relative path). Panels progress/shots/hd-stage1/D2/panels/. Review: s1 clearly richer; s0/s2 crisper huts, ruts no longer stripes; risks for the board: cooler mauve-grey verge, quieter ground, ruts still mostly along x |
| D1 composition | Opus 5.5 xhigh | hd_r34_stage1_D1_composition.txt | hd-r34-s1-D1-compose | DONE: hd*.js layer, 6 Low-literal branch points; lowproof all-5 PASS (S3 9 s non-det re-run PASS); with final files 1.73-2.11 ms @1440p, 310-377 draws, 3.4-3.8 M tris, VRAM 1.05-1.18 GB, HD 145.9 MB (budget 150); AO off. Review: s1 richer; s0 lower frame darker/emptier (verge 31 vs Low 46 luma) → D2 item 1b |
| Checkpoint 4 committer | Haiku 5.5 medium | commit_hd_r34_04_stage1_build.txt | hd-r34-commit-04 | done 0f0f8375 |
| Checkpoint 5 committer (release) | Haiku 5.5 medium | commit_hd_r34_05_stage1_release.txt | prefix command%3Amcp%3A1517cc42-…%3Ad0508d3d | done 979774fb |
| Board pack r1 runner | Haiku 5.5 medium | hd_r34_stage1_pack_r1.txt | prefix command%3Amcp%3A1517cc42-…%3A5b9bdc3d | done (identity PASS, 8 images, 2 clips, 4 reused probes). Orchestrator fixes: image 06 rebuilt from D2 close-up pairs (runner's crop sheet had swapped s1 hut labels, a sky-only watchtower crop; kept as extra with caveats); D1-probe headline corrected (its captures FAIL = the known Stage 3 9 s moment, re-run PASS) |
| Board r1 seats | sonnet/opus medium, sol/terra medium (codex), haiku high | hd_r34_hd-stage1_r1_<seat>.txt | prefixes …%3A4de42c8b (sonnet), …%3A74a4097e (opus), …%3A81bda8aa (sol), …%3Ad7fd3d28 (terra), …%3A43a0a806 (haiku) | done: all FAIL (sonnet 6.8, opus 6.83, sol 7.5, terra 6.67, haiku 6.0; Haiku blind mapped A=ours 7 vs Trine 8 / GA 6) |
| F1 lane re-sculpt | Fable 5.1 xhigh | hd_r34_stage1_F1_lane_fix.txt | prefix …%3A1c660e17 | DELIVERED build 3 (glb sha 12a74183…, json 59dba3ec…, 46.19 MB, 322k tris): per-screen paths (s0 fork, s1 diagonal + churn, s2 braid), longest pale line 53-93 % → 27-51 %, ruts 105 px apart s0/s1. Orchestrator review: stripes FIXED; risk = ground darker/more uniform (ash coverage 17 → 5.7 %, ash luma 0.69 × live) → F3 part B must re-measure the value plan and may restore ash brightness up to (not above) the live value |
| F2 gutted hut hut_5 | Fable 5.1 xhigh | hd_r34_stage1_F2_hut5_fix.txt | prefix …%3Af294426e | DELIVERED release 2 (glb sha 9cd73b9d…, json ebba12fc…, 45.78 MB, +0.2 MB; hut_5 21.4k tris; other 14 meshes byte-identical; release 1 rejected by QA for one inverted island, fixed). Orchestrator review: ACCEPTED — sagging snapped truss, daub walls, thatch slump, interior hearth; still dark inside → F3 lights it at huts.5.interiorLight/firePit anchors |
| F3 light/materials + fix release | Opus 5.5 xhigh | hd_r34_stage1_F3_light_release.txt | prefix …%3A29b9b933 | PART A done + ACCEPTED (src/levels/stages/stage1/hdLook.js new; actor rim 2.25/2.0 warm, back light, 2 hearth points, hut material keeps 55 % light colour + hearth bounce, lane fire bounce 1.2, smoke-belly glows, watchtower deck fire, props sky sheen; edge-merge down every screen; near verge .89-.95, lower40 .95-1.02 × Low). PART B GO sent 2026-10-31 (taskId prefix command%3Amcp%3Ab3c24f04-…%3Athread-send%3A2059a86a): default look on, F1+F2 integrate, ash lift ≤ live allowed, feather s2 back-verge step, fire-lit haze as opt-in hdRender feature (timeboxed), gates once, promote, panels → PART B DONE: fix released (kit 9cd73b9d…, lane 12a74183…; HD 144.3 MiB; highgate 2.24 ms max, stall arm = tool expects 1 warning vs 5 files; lowproof ledger/static/captures PASS vs 979774fb + live; fire-lit fog NOT built (shared fog shader cache risk); value plan near verge .86-.98, lower40 .85-.92 × Low). Orchestrator review: ACCEPTED for the final board; risk = darker, quieter ground |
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

## Final board (Stage 1 round 2)
- Checkpoint 6 committed 2c016f73 (commit_hd_r34_06_stage1_fix.txt). Pack r2 done (identity PASS, 8 images incl. 03 start/board1/final + 05 Low|board1|fix close-ups; boss clip re-run after a GPU TDR). Board r2 done: sonnet 6.8, opus 6.83, sol 7.33, terra 7.0, haiku 6.0 (blind mapped: A=ours 5 / GA 6 / Trine 9) → 0/5, median 6.83. FINAL.md written. Owner report sent; WAITING.
- Critic extra: docs/notes/c2-briefs/hd_r34_hd-stage1_r2_critic_extra.txt. Seats: PREV_LINE='Round 1 of this item scored 6.83 (FAIL, 0/5)…' node progress/tmp/hd-r34-orch/make_seats.mjs hd-stage1 2 <extra> lookdev-stage1 7.58 x
- Tooling follow-ups (not for this program's stages): highgate stall arm should expect one warning per HD file; lowproof leaves its base worktree registered; lowproof (d) cannot build bases ≥ 12a689bf (relative n8ao import, no node_modules in worktree).

## Board prep (Stage 1 round 1)
- Pack brief: docs/notes/c2-briefs/hd_r34_stage1_pack_r1.txt (Haiku 5.5 medium runner; launch after D2 promotes). Updated 2026-10-31: Low comparison = quality=high&detail=low; probes reused (no perf by the runner).
- Critic extra: docs/notes/c2-briefs/hd_r34_hd-stage1_r1_critic_extra.txt ({{KEY_RULE}}: Haiku seat never opens key.json).
- Seat prompts: `node progress/tmp/hd-r34-orch/make_seats.mjs hd-stage1 1 docs/notes/c2-briefs/hd_r34_hd-stage1_r1_critic_extra.txt lookdev-stage1 7.58 "<gap>"`
  → docs/notes/c2-briefs/hd_r34_hd-stage1_r1_<seat>.txt (run after pack.json exists). Seats: sonnet/opus medium (claudeAgent),
  sol/terra medium (codex), haiku HIGH (claudeAgent). PASS = 3+ seats (count yourself; board_median says ≥ 2).

## Decisions
- 2026-10-31: board r1 FAIL 0/5 (median 6.83). Fix round = F1 lane (consensus 4/5), F2 hut_5 (sol largest), F3 light/fighter contrast/fire/volumetric + watchtower fire + release. Low 7.58 (old 3-seat board) vs High 6.83 (5-seat board): every seat says High > Low side by side; explain to owner.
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
- 0f0f8375 checkpoint 4: Stage 1 D1 layer (src/levels/stages/stage1/hd*.js), builders' scripts + notes, review verdicts, D2 brief
- 979774fb checkpoint 5: Stage 1 HIGH-detail release (7 HD files 145.9 MB, manifestHd stage1 block, D2 code incl. hdMargins.js, notes, board prep briefs, rule 13)
- 2c016f73 checkpoint 6: Stage 1 fix release (F1 lane, F2 hut_5, F3 lighting hdLook.js), board 1 records + seat JSONs, fix briefs
- 49ee07ef checkpoint 7: Stage 1 final board r2 records, stage1-board2.md, FINAL.md (Stage 1 finished; waiting for owner)
- checkpoint 8: close-out (this STATE update), then hd-stages-r34 fast-forwarded into master and deleted (owner 2026-10-31)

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

## Close-out (2026-10-31, owner: "Stage select screen is all red … stop the server and any left over process, merge and clean up")
- Red select screen: NOT a game bug. Vite's dependency cache `node_modules/.vite/deps` was deleted at 18:38 by something
  outside the running :5190 server (no log line; none of this program's tools touch it). The server kept serving imports
  of the old cache → 504 "Outdated Optimize Dep" → `src/ui/select3d.js` failed to import → the character select showed
  only its red loading backdrop. `systemctl --user restart kca-dev-5190` rebuilt the cache; the select set, heroes and
  braziers render again, 0 console errors (progress/tmp/red-select/{broken,fixed2}/). Fix if it recurs: restart the server.
- hd-stages-r34 fast-forwarded into master (merge base 0609b503); branch deleted. Not pushed / not published to GitHub.
- :5190 stopped (transient unit, so it is gone until re-created; command in docs/RESUME.md), capture Xvfb stopped.
  progress/tmp (39 GB of ignored scratch, mostly r32/r33/hero rounds) left in place.

## Open problems / owner questions
- RESOLVED (owner 2026-10-30): "we should probably have a check for slow gpu's - otherwise load on high" → step 0c.
