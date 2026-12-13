# Resume point (2026-12-13: catch-up sprint r35 done and merged; next = owner playtest)

Older resume points (r16-r33, round-16 results, playtest gate, known issues, resource and GitHub rules) are archived verbatim in
docs/notes/archive/RESUME-history.md. Stable rules for agents are in the root CLAUDE.md.

## Current state (2026-12-13, after the catch-up sprint r35)

- **Git:** one branch, `master` = baaa4578 (r35 sprint + film/trailer-v1 merged; branches catchup-r35 and film/trailer-v1
  and the KCA_film worktree removed). GitHub `main` = d057aae1, published from baaa4578 on 2026-12-13
  (`node tools/publish-github.mjs`, dry run, then `--commit --push`, only when the owner wants). History was slimmed with
  git filter-repo on 2026-12-13, so every hash before then changed (map: docs/notes/archive/commit-map-2026-12-13.txt; the old
  history is in the D backup bundle). .git is 3.2 GB (was 14 GB).
- **Film / trailer:** the trailer capture hooks are in master and stay dormant without `&film=1` (src/film/*). The v3 final for
  YouTube is in KCA_promo/trailer-v1. The film-only Vite cache is used only when node_modules is a symlink (a film worktree).
- **Round r34** (High-detail tier: a High-only asset version per stage, loaded only on the High preset; Low byte-identical).
  Orchestrator Opus 5.5 xhigh; builders Sol 6.1 max/xhigh, Fable 5.1 xhigh, Opus 5.5 xhigh; five-seat board (Sonnet, Opus,
  Sol, Terra, Haiku). Report docs/notes/hd-r34/FINAL.md, state docs/notes/hd-r34/STATE.md.
  Stage 1 Ashen Wilds High tier: board 1 6.83 (0/5), final 6.83 (0/5); Low 9.29 ms (≈1650 Ti, unchanged); High 1440p 2.24 ms
  (5070). Every seat prefers High to Low side by side; what is left is frame-level (ground value bands, crushed shadows, mauve
  haze, fighter separation on s0/s2). Start-vs-final panels: progress/shots/hd-stage1/F3/panels/three-way-s{0,1,2}-2P.png.
  Foundation also shipped: tier API + manifestHd, &hdtry/&hdrender, opt-in High AO (off), first-launch slow-GPU check.
- **Next (owner's roadmap):** Chapter 1 end-to-end, then polish/juice, then GTX 1650 Ti optimisation, then human playtest.
  HD Stage 5 (then 3, 2, 4) only on the owner's go: plan each stage's frame-level look in the blueprint and check it first.
  progress/tmp holds ~39 GB of ignored scratch (r32/r33/hero rounds + r34); not deleted.
- **Red character-select screen (2026-10-31):** Vite's dep cache node_modules/.vite/deps was deleted under the running
  server, so select3d.js failed to import and only the red loading backdrop showed. A server restart rebuilds the cache.

### Latest scores per item (progress/items/*.json; absolute 1-10 board medians, information only since 2026-12-13)
| item | iter | score | status | | item | iter | score | status |
|---|---|---|---|---|---|---|---|---|
| anim-movesets | 6 | 6.08 | FAIL | | hero-weapons | 11 | 7.5 | FAIL |
| art-pipeline-brann | 8 | 6.5 | FAIL | | lookdev-stage1 | 16 | 7.58 | FAIL |
| audio | 2 | 8.33 | PASS | | magic-vfx | 18 | 7.58 | FAIL |
| bonus-camp | 10 | 6.67 | FAIL | | mounts | 13 | 7.42 | FAIL |
| bosses | 15 | 7.58 | FAIL | | perf-1650 | 7 | 8.0 | FAIL |
| chapter1-integration | 5 | 8.0 | FAIL | | shared-fire-library | 15 | 7.33 | FAIL |
| enemies-ai | 17 | 6.33 | FAIL | | stage2-env | 10 | 6.42 | FAIL |
| enemies-art-1 | 10 | 7.5 | FAIL | | stage3-env | 4 | 6.54 | FAIL |
| enemies-art-2 | 4 | 7.0 | FAIL | | stage4-env | 3 | 6.25 | FAIL |
| enemies-art-3 | 8 | 7.58 | FAIL | | stage5-env | 3 | 6.83 | FAIL |
| foundation-engine | 3 | 7.0 | passed (FAIL verdict) | | ui-flow | 16 | 7.67 | FAIL |
| hd-stage1 | 2 | 6.83 | FAIL | | vfx-hitfx | 17 | 7.58 | FAIL |
| hero-gorrim | 5 | 7.08 | FAIL | | references | 1 | n/a | passed |
| hero-seraphine | 25 | 6.13 | FAIL | | | | | |

## How to play and run
Dev server: `http://127.0.0.1:5190`. `kca-dev-5190` is a transient systemd unit; it was stopped 2026-10-31 and is gone until
re-created (the catch-up sprint may have started it again: check `systemctl --user status kca-dev-5190`):
`systemd-run --user --unit=kca-dev-5190 -p Restart=on-failure -p WorkingDirectory=/home/knotz2/code/KnotzCopperAx
-p StandardOutput=append:/home/knotz2/code/KnotzCopperAx/progress/devserver.log
-p StandardError=append:/home/knotz2/code/KnotzCopperAx/progress/devserver.log
/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node node_modules/.bin/vite --port 5190 --strictPort --host 0.0.0.0`
(plain alternative: `npm run dev`, which serves 127.0.0.1:5190).
P1 keyboard: WASD move · J light · K heavy · L jump · I magic · U dodge · Enter start.
P2 keyboard: Arrows · Numpad1 light · Numpad2 heavy · Numpad3 jump · Numpad5 magic · Numpad0 dodge · NumpadEnter start.
Quality: `&quality=low|high` (Low is the 1650 Ti target; High loads the HD assets). `&capture=1` is the deterministic manual-clock mode.

## Catch-up r35 (2026-12-13): playtest-readiness sprint (merged to master)

- **Why:** a review after a 6-week break found that the game runs end to end but had playtest-blocking bugs, no test
  net, no current backup and an art-score loop that had plateaued. The owner approved this plan: back up, fix, test, then a human playtest.
- **Backup:** `D:\Projects\CopperAx\KnotzCopperAx-full-2026-12-13.bundle` (all branches, verified, sha256 in sha256.txt).
  D is the only backup drive. The project lives on S (WSL vhdx).
- **Commits:** 10a11f8f (LF line endings, untracked junk), then one per area: input/flow 8a116fdb · stage teardown +
  watchdogs af591dae · difficulty/settings 0fe3d367 · boot/loading/comfort c1f1ff9f · HUD portraits, Duel greyed,
  How to play card, comfort options cf634a51 · `npm test` 6d01f5f2 · docs/process 62779858.
- **Verified:** `npm test` PASS (build, 51/51 unit, 9/9 GPU smoke). Bot playthroughs: 1P Brann, 1P Seraphine and 2P
  Brann+Gorrim all complete with 0 softlocks and 0 page errors (about 21 deaths in 1P, as before; 60 fps).
- **Open:** a human playtest of the full Chapter 1 with keyboard and a real gamepad, which is the next step. Portrait skin reads very
  saturated orange (judgement call). The pause-menu cursor lags in captures (wall-clock CSS). playthrough.mjs has a
  guard for a short null stage id under the HD loading curtain (root cause not investigated). Two difficulty tables
  disagree on token hold (130/150/170 vs 110/150/190; live values kept). Not started: camera framing, enemy
  density/stage length, music, HD stages 5/3/2/4 (these need the owner's direction).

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
Older resume points, round-16 results, playtest gate, known issues, resource rules and the GitHub rule are in
docs/notes/archive/RESUME-history.md (verbatim); even older ones are in git history: `git log -p docs/RESUME.md`.
