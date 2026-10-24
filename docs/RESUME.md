# Resume point (2026-10-24: Wave C2 round 14 RUNNING — 11 builders launched 13:20 UTC)

Round 14 = every next brief below, launched after the owner's playtest ("looking better and better"). Owner change for this
round: Fable 5.1 is replaced by GPT-6 Astra high (hero builders + Fable's critic seat). Task ids: c2_tasks.json → round14.
Shared rules: docs/notes/c2-briefs/r14_common.txt.

## Round 13 (previous stop point)

Round 13 (the resume after the 23 Oct overload) is finished. Every builder landed, nine items were judged by the 3-seat
board (none passed), every item has its next brief written, and the playtest gate passed: full 1P and 2P Chapter 1
playthroughs complete with 0 softlocks and 0 errors, 60 fps sampled on every stage (RTX 5070). Committed (b47598f) and
published to GitHub `main` (66efe4d, game files only). The owner is playtesting; the next build session launches the
briefs in `c2_tasks.json` → `next_briefs` after their feedback. Nothing is running: the Performance &
Platform resume finished (tools only) and the bosses r13 board is in (7.33; a tan-ribbon bug in the S5 Morvane fight).

## How to play
Dev server: `http://127.0.0.1:5190` (if it is down: `setsid nohup npm run dev > progress/devserver.log 2>&1 &`).
P1 keyboard: WASD move · J light · K heavy · L jump · I magic · U dodge · Enter start.
P2 keyboard: Arrows · Numpad1 light · Numpad2 heavy · Numpad3 jump · Numpad5 magic · Numpad0 dodge · NumpadEnter start.

## Round 13 board results (median; PASS needs every axis ≥ 8 + blind parity)
| Item | r13 board | Change | Largest gap → next brief |
|---|---|---|---|
| lookdev-stage1 | 7.5 | flat | flat brown-violet ground over half the frame; cavity lit pink → r7_stage1.txt (Astra) |
| ui-flow | 7.33 | -0.17 | hand fingers = bead rings; stamped title scales + neon witchfire → r5_ui.txt (Sonnet) + r5_ui_hands.txt (Opus) |
| enemies-art-1 (marauders) | 7.33 | flat | iron breastplate chest domes; faces unreadable at game cam → r9_enemy_marauder.txt (Opus) |
| magic-vfx (earth) | 7.08 | +0.41 | neon channels, flat faces, dark collapse smoke → r6_earth.txt (Sol) |
| enemies-art-3 (viper) | 6.83 | flat | crown serpent not a cobra at 1x (3rd round) → r7_enemy_viper.txt (Opus) |
| hero-weapons | 6.75 | -0.17 | no travelling glint; flat Grudgebrand; Dusk inconsistent → r7_heroes_weapons.txt (Fable) |
| shared-fire-library | 6.5 | -0.42 | identical frozen flame stamps that float after knockback → r8_fire_hitfx.txt (Sol) |
| vfx-hitfx | 6.42 | +0.17 | light flare overshoots onto bystanders; kick finisher has no effect → r8_fire_hitfx.txt (Sol) |
| enemies-ai | 6.33 | flat | first attacks up to 10 s; same-side flanking → r3_ai.txt (Argon if quota back, else Opus) |
| hero-seraphine | 6.25 | +0.25 | hair cards read as plates on a shell → r4_heroes_seraphine.txt (Fable) |
| bosses | 7.33 | +0.16 | BUG: tan ribbon from Morvane across the S5 fight; GPU resets in intros; Morvane card short → r4_bosses.txt |

## Performance (GTX 1650 Ti estimate; budget ≤ 12 ms per stage × phase at High 1080p, docs/PERF.md)
Playtest-gate perfbench (busy machine): every cell ≤ 11.40 ms, i.e. within budget, but the headroom shrank — the last perf
round had every cell ≤ 9.3 ms; now S5 cast 11.40, S4 boss 10.73, S3 combat / S4 cast 10.06 (progress/qa/c2-r13-gate/summary.md).
The Performance resume measured on a quieter machine (production build): S4 boss 11.11 (in budget), S5 combat 10.25 (plus a
162 ms CPU spike), S5 boss 12.26 (slightly OVER) — driven by the boss actors (Varkhul + captains ~+2 ms), the S5 instanced
scenery and the post/HDR fill. Next perf round: S5 boss + the S5 combat CPU slice, then confirm on the real laptop.
Root cause of the capture context losses / striped frames / SwiftShader browsers found: Windows GPU resets (TDR, TdrDelay
unset = 2 s). Owner decision pending: raise TdrDelay (e.g. 10 s, TdrDdiDelay 20; admin + reboot). Tools now detect resets.

## Resource rules (owner, 2026-10-24)
- Never more than **3 Blenders** (tools/blender-run.mjs hard cap). A new build waits until **14 GB** is free
  (`KCA_BLENDER_MIN_FREE_MB`); a capture waits for **3 GB** (`KCA_CAPTURE_MIN_FREE_MB`). 6 capture slots.
- Close every instance you start (browsers, Blender, monitors). Share the one dev server **:5190** and the Xvfb display.
- `node tools/doctor.mjs [--cleanup]` checks the toolchain / clears orphans. `prune-progress --apply` only at the END of a
  round (it deletes progress/tmp outputs that builders still need; dry run = ~32 GB of old captures).

## GitHub (owner rule 2026-10-24)
`origin` = github.com/KnotEnvy/KnotzCopperAx, branch **`main`** = the game only: code, shipped assets, tools, Blender
pipeline scripts, build config, core docs. No captures, clips, board evidence, reference screenshots/concept sheets,
notes or logs. Local `master` keeps everything and is never pushed. Publish committed work with
`node tools/publish-github.mjs` (dry run) → `--commit --push` (builds `main` from master with a private index; safe
while builders run). The first publish went up in 5 chunks (`--chunks`).

## Team structure (owner-approved; reaffirmed 2026-10-24)
| Area | Model · effort |
|---|---|
| Heroes & Animation (src/anim, hero/weapon Blender, blender/lib) | Claude Fable 5.1 · high |
| Enemy, Boss & Mount Art (enemy/boss/mount Blender) | Claude Opus 5.5 · high |
| Stages & World Look (src/levels/stages, src/render, env Blender) | GPT-6 Astra · high (codex, full-access) |
| Magic, VFX & Hit Feel (src/magic, src/vfx) | GPT-6.1 Sol · high (codex, full-access) |
| Combat, AI & Bosses gameplay (src/characters, combat, ai, enemies, mounts) | Gemini 4 Argon · high — **out of quota until ~25 Oct 03:00 UTC**; Opus 5.5 high meanwhile (it built the current r12/r13 work) |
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
