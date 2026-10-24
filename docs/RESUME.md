# Resume point (2026-10-24: Wave C2 round 13 — resume briefs ready, not launched)

On 2026-10-23 the machine ran out of memory mid-round: two enemy release bakes (12 + 9 GB) plus capture browsers filled
swap, load reached ~90, one texture bake took 4 h, and most builder agents lost their API connection. The machine was
restarted. A new orchestrator thread (2026-10-24) audited every item, committed all partial work (**129f918**, clean tree),
added a memory gate to the wrappers, and wrote one resume brief per unfinished item. **Nothing is running.** The owner
asked to push/merge/clean up first and then wait for instructions before building.

Coordination: `docs/notes/_wave-C2.md` (shared builder brief + resource rules), `_board-C2.md` (board procedure + pack
lessons), `_coord-C2.md` (cross-team messages), `c2_tasks.json` (every result; `resume_round` = the launch list),
briefs in `docs/notes/c2-briefs/` (`resume_r13_common.txt` + `r13_resume_*.txt`, `r13_perf_platform.txt`, packs).

## Resource rules (owner, 2026-10-24)
- Never more than **3 Blenders** (tools/blender-run.mjs hard cap). A new build waits until **14 GB** is free
  (`KCA_BLENDER_MIN_FREE_MB`); a capture waits for **3 GB** (`KCA_CAPTURE_MIN_FREE_MB`). 6 capture slots.
- Close every instance you start (browsers, Blender, monitors). Share the one dev server **:5190** and the Xvfb display.
- `node tools/doctor.mjs [--cleanup]` checks the toolchain / clears orphans. `prune-progress --apply` only at the END of a
  round (it deletes progress/tmp outputs that builders still need; dry run = ~32 GB of old captures).

## Item status (latest board median; PASS = 2 of 3 seats + blind parity; nothing has passed in C1/C2)
| Item | Last board | State now | Next step |
|---|---|---|---|
| lookdev-stage1 | r13 7.5 | r14 DONE (real hole cavities, multi-scale ground, varied huts) | pack r14 → board |
| magic-vfx (earth) | r11 6.67 | r12 DONE (sculpted basalt, full-shaft magma, fist) | pack r12 (restart) → board |
| ui-flow | r12 7.5 | hands r13 DONE; Sonnet r13 partial (throne, ranking, select light) | resume UI r13 |
| vfx-hitfx + shared-fire-library | r12 6.25 / r6 6.92 | r13 / r7 code done; S5 perf + direction capture missing | resume Sol (verify + handoff) |
| enemies-art-1 (marauders/thieves) | r7 7.33 | r8 release builds finished but NOT promoted | resume: pick final outputs, promote, evidence |
| enemies-art-3 (viper) | r5 6.83 | r6 source done; release never ran (game ships r1 GLBs) | resume: ONE release + evidence |
| bosses | r12 7.17 | r13 code checkpoint A; Varkhul rebuild clay-only (no bake yet) | resume Varkhul assets + bosses code |
| enemies-ai | r11 6.33 | r12 checkpoint 3 (strong probe numbers); final batch + gate lost | resume: final batch, clips, softlock gate |
| hero-seraphine | r9 6.0 | r10 hair cards; specular fix unverified; no release | resume: fast check + ONE release |
| hero-weapons | r5 6.92 | r6 engine + select env + fast bakes | resume: release bakes + evidence |
| mounts 7.42 · bonus-camp 6.67 · anim-movesets 6.08 · stage2 6.08 · stage3 5.75 · stage4 5.83 | C1 | not in C2 yet | later rounds |

## Launch order when the owner says go
1. Start the dev server detached: `setsid nohup npm run dev > progress/devserver.log 2>&1 &` (check :5190 first).
2. Launch the 12 tasks in `c2_tasks.json` → `resume_round.tasks` (models/effort listed there; Codex with runtimeMode
   full-access; each prompt = "read docs/notes/c2-briefs/<file> and follow it").
3. As each item returns: orchestrator look vs refs → pack (Haiku 5.5 medium) → 3-seat board → commit (Haiku committer,
   `docs/notes/c2-briefs/committer.md`).
4. Stop point for the owner's playtest: 1P + 2P full Chapter 1 playthroughs (0 softlocks / errors), perfbench, commit.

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
