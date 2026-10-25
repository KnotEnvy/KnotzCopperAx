# Resume point (2026-10-25: Wave C2 round 15 DONE — owner playtest stop point)

Round 15 is finished. All 12 builders landed (11 items; bosses had a gameplay and an asset builder), every item was judged by
the 3-seat board (none passed; six improved, one held flat, four slipped) and committed in nine checkpoints (9b0ded4,
abd8190, 77c24dc, 6ea55b5, 7087c17, 49585c0, 840cb4b, 396c699, 135bc0b) plus the close 37388ea, and published to GitHub `main` (2f4273a, game files only). The Viper got the round's first PASS seat (Muse, 8.0 on
every axis). Playtest gate PASS: full 1P and 2P Chapter 1 complete, 0 page/console/game errors; perf all ≤ 12 ms. Owner changes
this round: the Fable→Astra swap stayed; up to 4 dev servers (5191-5193 were shut down at round end); captures now WAIT while
Blender uses the GPU (instead of raising TdrDelay). Argon was still out of quota at launch; Opus built AI/bosses. Nothing is running.

## How to play
Dev server: `http://127.0.0.1:5190` (if it is down: `setsid nohup npm run dev > progress/devserver.log 2>&1 &`).
P1 keyboard: WASD move · J light · K heavy · L jump · I magic · U dodge · Enter start.
P2 keyboard: Arrows · Numpad1 light · Numpad2 heavy · Numpad3 jump · Numpad5 magic · Numpad0 dodge · NumpadEnter start.

## What changed in round 15 (worth looking at while playing)
- Stage 1: an authored lane with continuous paired cart ruts, ash crust, footprints; chipped stones, damaged props.
- Title/select: brighter cobras with real scales and lit eyes, calmer witchfire, the relic as the focal point; each hero has
  its own select light; the skeletal hands now hold the heroes on a bone palm.
- Hits: a solid burst across the body that holds 2 frames, bigger metal sparks. Fire: one connected mantle cooling to embers,
  roof ember beds, campfire variation. Earth magic: rebuilt columns (the board liked them less — reworked next round).
- Weapons: soft glints that travel along the edges; darker Grudgebrand; red copper Copper Ax.
- Seraphine: matte hair and a woven braid with a gold cuff. Viper: a broad cobra hood readable from the side.
- Marauders: faces you can read in play (scowl, brow, mouth); gunmetal mace. Bosses: Varkhul's crimson cape, plume and fur;
  Morvane's soft green hand flame; two-beat boss idles.
- Enemies: in co-op, foes now arrive on both sides of each hero; faster first attacks; bigger reactions.

## Round 15 board results (median; PASS needs every axis ≥ 8 + blind parity)
| Item | r15 board | Change | Largest gap → next brief |
|---|---|---|---|
| bosses | 7.58 | +0.25 (best) | Varkhul's idle/walk silhouette a column; Morvane floor spark never captured → r6_bosses.txt + r5_boss_assets.txt |
| enemies-art-3 (viper) | 7.58 | +0.5 (best; 1 PASS seat) | hood reads as helmet + snake stalk; hood too bright in game → r9_enemy_viper.txt |
| lookdev-stage1 | 7.58 | +0.08 | ruts = straight parallel stripes, same layout on all screens → r9_stage1.txt |
| enemies-art-1 (marauders) | 7.5 | +0.08 (best) | faces = one painted mask; identical rank silhouettes → r11_enemy_marauder.txt |
| ui-flow | 7.33 | flat | hand palm not visible at the select camera; cobra scales shaggy; braziers outshine heroes → r7_ui.txt + r7_ui_hands.txt |
| shared-fire-library | 7.08 | +0.08 | roof fire thin ribbons; hit mantle a white blob that pops out → r10_fire_hitfx.txt |
| magic-vfx (earth) | 7.08 | -0.25 | new columns read as stacked square blocks with woodgrain → r8_earth.txt |
| hero-weapons | 7.0 | -0.17 | Copper Ax shows no glint in play (fine on select) → r9_heroes_weapons.txt |
| enemies-ai | 6.42 | +0.25 | co-op flanks collapse after entry; first-attack tail; co-op pace → r5_ai.txt |
| vfx-hitfx | 6.25 | -0.25 | bursts too small at play size → r10_fire_hitfx.txt |
| hero-seraphine | 6.17 | -0.08 | face: flat pasted lips, skewed jaw (hair credited) → r6_heroes_seraphine.txt |

## Playtest gate (progress/qa/c2-r15-gate/summary.md)
1P full Chapter 1 PASS; 2P PASS on the re-run. The first 2P attempt logged 4 "softlocks" at stage-5 903-916 s: that is the
harness's 900 s stage-cap rule (tools/scenarios/playthrough.mjs line 162 logs a softlock when a stage exceeds the cap), not a
stuck game — but it shows co-op stages got slower (stage 4 794-864 s vs r14 761 s; stage 5 816-917 s); folded into r5_ai.txt.
Strict 1P: game over in stage 5. 0 page/console/game errors in every run.

## Performance (GTX 1650 Ti estimate; budget ≤ 12 ms per stage × phase at High 1080p, docs/PERF.md)
Gate perfbench on a mostly idle machine: NOTHING over budget — max S5 combat 11.30 ms; S4 boss 10.73, S3/S5 cast 10.63, S5 boss
10.63. The 12.4-12.8 ms boss numbers builders saw mid-round were machine load (12 agents). One shader compiles during play
(stage-3 boss, vfx_debris fade — a first-use hitch) → r10_fire_hitfx.txt. CPU slices up to ~130 ms in S4/S5 combat → optional
r14_perf.txt (Opus xhigh). GPU resets: captures now wait while Blender uses the GPU (tools/lib/locks.mjs); no corrupted capture
was counted by any board this round.

## Resource rules (owner, 2026-10-24/25)
- Never more than **3 Blenders** (tools/blender-run.mjs hard cap). A new build waits until **14 GB** is free
  (`KCA_BLENDER_MIN_FREE_MB`); a capture waits for **4 GB** (`KCA_CAPTURE_MIN_FREE_MB`). 6 capture slots.
- **Captures and Blender GPU jobs take turns on the GPU** (2026-10-25, tools/lib/locks.mjs): no capture while a Blender GPU job
  runs, no Blender GPU job while captures run; arrival order; CPU renders (`KCA_CYCLES_DEVICE=CPU`) exempt.
- Up to **4 dev servers** (:5190 + :5191-:5193, one per team via `KCA_PORT`), started by the orchestrator, shut down at round end.
- Close every instance you start (browsers, Blender, monitors). Share the dev servers and the Xvfb display.
- `node tools/doctor.mjs [--cleanup]` checks the toolchain / clears orphans. `prune-progress --apply` only at the END of a
  round (it deletes progress/tmp outputs that builders still need).

## GitHub (owner rule 2026-10-24)
`origin` = github.com/KnotEnvy/KnotzCopperAx, branch **`main`** = the game only: code, shipped assets, tools, Blender
pipeline scripts, build config, core docs. No captures, clips, board evidence, reference screenshots/concept sheets,
notes or logs. Local `master` keeps everything and is never pushed. Publish committed work with
`node tools/publish-github.mjs` (dry run) → `--commit --push` (builds `main` from master with a private index; safe
while builders run). The first publish went up in 5 chunks (`--chunks`).

## Team structure (owner-approved; reaffirmed 2026-10-24)
| Area | Model · effort |
|---|---|
| Heroes & Animation (src/anim, hero/weapon Blender, blender/lib) | Claude Fable 5.1 · high (GPT-6 Astra high in rounds 14-15 by owner choice) |
| Enemy, Boss & Mount Art (enemy/boss/mount Blender) | Claude Opus 5.5 · high |
| Stages & World Look (src/levels/stages, src/render, env Blender) | GPT-6 Astra · high (codex, full-access) |
| Magic, VFX & Hit Feel (src/magic, src/vfx) | GPT-6.1 Sol · high (codex, full-access) |
| Combat, AI & Bosses gameplay (src/characters, combat, ai, enemies, mounts) | Gemini 4 Argon · high — was out of quota until ~25 Oct 03:00 UTC (check before launching); Opus 5.5 high built r12-r15 |
| UI, Flow, Camps & Integration (src/ui, src/game, audio) | Claude Sonnet 5.5 · high |
| Performance & Platform (tools/, logged fixes anywhere) | Claude Opus 5.5 · xhigh |
| QA runners (packs, playthroughs, probes) | Claude Haiku 5.5 · medium |
| Clip screening | `node tools/clipcheck.mjs` (Gemini 3.8 Flash dropped; no model here can watch video) |

**Critic board:** Opus 5.5 medium (Fable 5.1 when Opus's team built the item) + GPT-6 Astra medium (GPT-6.1 Sol when
Astra built it or Astra is at capacity) + Gemini 4 Argon high (Muse Spark 1.3 high while Argon is out of quota). Median
per axis; no model judges its own team's item. Seat prompts: `node tools/board/critic_prompt.mjs <item> <round> <seat>
<extra.txt>`; median: `node tools/board/board_median.mjs <board dir>`. Gemini sees images only as T3 attachments.

---
Older resume points (C1 stop point, B24/B25, the machine port) are in git history: `git log -p docs/RESUME.md`.
