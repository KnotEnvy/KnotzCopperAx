# Resume point (2026-10-24: Wave C2 round 14 DONE — owner playtest stop point)

Round 14 is finished. All 11 builders landed; every item was judged by the 3-seat board (none passed; seven improved, three
held flat, one dropped) and committed in five checkpoints (02ca058, 29249a1, 8f1eae0, 62fac29, 8103fdd) and published to GitHub `main` (bd8172e, game files only). Every item has its
next brief (`c2_tasks.json` → `next_briefs`). Playtest gate PASS: full 1P and 2P Chapter 1 complete, 0 softlocks, 0 errors,
60 fps sampled on every stage (RTX 5070). The Stage-5 Morvane "tan ribbon" bug is FIXED (his cape spring). Owner change used
this round: Fable 5.1 replaced by GPT-6 Astra high (hero builders + Fable's critic seat) — briefs say "Astra while the swap
holds, else Fable". Argon was still out of quota; Opus built combat/AI/bosses. Nothing is running.

## How to play
Dev server: `http://127.0.0.1:5190` (if it is down: `setsid nohup npm run dev > progress/devserver.log 2>&1 &`).
P1 keyboard: WASD move · J light · K heavy · L jump · I magic · U dodge · Enter start.
P2 keyboard: Arrows · Numpad1 light · Numpad2 heavy · Numpad3 jump · Numpad5 magic · Numpad0 dodge · NumpadEnter start.

## What changed in round 14 (worth looking at while playing)
- Stage 5: Morvane's tan ribbon gone; his spark is a small green floor flame; his intro card holds and he rises into view.
- Varkhul turns toward the camera (visor/pauldrons/tabard visible). Boss intros on stages 1-3 no longer stall captures.
- Enemies attack sooner; nearby foes flinch/brace/roar when you floor or throw one of them; bots finish skeleton bone piles.
- Fire: flames stay on a knocked-back enemy, taller campfire, roof smoke. Hits: 3/5 metal sparks, kick finisher burst.
- Earth magic: magma set into the basalt, warm dust on collapse. Stage 1: snow/ash/mud ground with ruts.
- Title/select: painted sun rays (CSS burst gone), new skeletal hands in warm ivory, per-hero rim spotlights.
- Weapons: a moving glint; Viper crest reads as a cobra up close; marauders' flat iron cuirass + scowling faces;
  Seraphine's hair covers the crown/back.

## Round 14 board results (median; PASS needs every axis ≥ 8 + blind parity)
| Item | r14 board | Change | Largest gap → next brief |
|---|---|---|---|
| lookdev-stage1 | 7.5 | flat ×3 | ground = flat colour islands, no continuous ruts → r8_stage1.txt (Astra; change method: authored lane) |
| enemies-art-1 (marauders) | 7.42 | +0.09 | faces vanish at game camera (near-profile) → r10_enemy_marauder.txt (Opus) + Enemy.js cheatYaw (in r4_ai) |
| magic-vfx (earth) | 7.33 | +0.25 | stone surface (tinfoil facets / flat shards), channel stripes, collapse glow, L4 fist → r7_earth.txt (Sol) |
| ui-flow | 7.33 | flat | hands don't cradle (no palm); title cobras/witchfire/relic → r6_ui.txt (Sonnet) + r6_ui_hands.txt (Opus) |
| bosses | 7.33 | flat | retained s1 TDR capture garbage (platform); Varkhul soft materials → r5_bosses.txt + r4_boss_assets.txt |
| hero-weapons | 7.17 | +0.42 | glint = hard full-width stripe; Dusk select≠play; Grudgebrand range → r8_heroes_weapons.txt |
| enemies-art-3 (viper) | 7.08 | +0.25 | crest collapses at 1x (broad hood + value masses) → r8_enemy_viper.txt (Opus) |
| shared-fire-library | 7.0 | +0.5 | separate flame stickers; roof fire volume/smoke → r9_fire_hitfx.txt (Sol) |
| vfx-hitfx | 6.5 | +0.08 | light hit overcorrected (tiny blade smear) → r9_fire_hitfx.txt (Sol) |
| hero-seraphine | 6.25 | flat | hair = glossy wig-cap shading + lumpy braid → r5_heroes_seraphine.txt |
| enemies-ai | 6.17 | -0.16 | co-op flanking (one-sided 77-98 %) → r4_ai.txt (fix at wave entry) |

## Performance (GTX 1650 Ti estimate; budget ≤ 12 ms per stage × phase at High 1080p, docs/PERF.md)
Round-14 gate perfbench: NOTHING over budget — max S5 cast 11.20 ms; S3 cast 10.73, S4 boss 10.34, S5 boss 10.34 (was 12.26),
S2 cast 10.25 (progress/qa/c2-r14-gate/summary.md). Open: JS frame spikes 110-135 ms in stages 1-4 and stage-4 allocations
(822-861 KB/frame) → r14_perf.txt (Opus xhigh, optional). Windows GPU resets (TDR, TdrDelay unset = 2 s) still spoil some
captures; the bosses board counted one. Owner decision pending: raise TdrDelay (10 s, TdrDdiDelay 20; admin + reboot).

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
| Heroes & Animation (src/anim, hero/weapon Blender, blender/lib) | Claude Fable 5.1 · high (GPT-6 Astra high in round 14 by owner choice) |
| Enemy, Boss & Mount Art (enemy/boss/mount Blender) | Claude Opus 5.5 · high |
| Stages & World Look (src/levels/stages, src/render, env Blender) | GPT-6 Astra · high (codex, full-access) |
| Magic, VFX & Hit Feel (src/magic, src/vfx) | GPT-6.1 Sol · high (codex, full-access) |
| Combat, AI & Bosses gameplay (src/characters, combat, ai, enemies, mounts) | Gemini 4 Argon · high — **out of quota until ~25 Oct 03:00 UTC**; Opus 5.5 high meanwhile (it built r12-r14) |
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
