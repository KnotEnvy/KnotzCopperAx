# Resume point (2026-10-31: high-detail stages r34 — Stage 1 FINISHED and MERGED to master; server stopped; WAIT for owner)

- **Round r34** (High-detail tier: a High-only asset version per stage, loaded only on the High preset; Low byte-identical).
  Orchestrator Opus 5.5 xhigh; builders Sol 6.1 max/xhigh, Fable 5.1 xhigh, Opus 5.5 xhigh; five-seat board (Sonnet, Opus,
  Sol, Terra, Haiku). Report docs/notes/hd-r34/FINAL.md, state docs/notes/hd-r34/STATE.md.
  | item | old board | board 1 | final | Low ≈1650 Ti | High 1440p (5070) |
  |---|---|---|---|---|---|
  | Stage 1 Ashen Wilds, High tier (hd-stage1) | 7.58 (Low, 3 seats) | 6.83 (0/5) | **6.83** (0/5) | 9.29 ms (unchanged) | 2.24 ms |
  Every seat prefers High to Low side by side; what is left is frame-level (ground value bands, crushed shadows, mauve haze,
  fighter separation on s0/s2). Start-vs-final panels: progress/shots/hd-stage1/F3/panels/three-way-s{0,1,2}-2P.png.
  Foundation also shipped: tier API + manifestHd, &hdtry/&hdrender, opt-in High AO (off), first-launch slow-GPU check.
- **Git:** hd-stages-r34 fast-forwarded into master and deleted (2026-10-31). Not pushed; GitHub main not republished
  (`node tools/publish-github.mjs --commit --push` when wanted).
- **Dev server stopped** (owner request). `kca-dev-5190` is a transient unit, so it is gone until re-created:
  `systemd-run --user --unit=kca-dev-5190 -p Restart=on-failure -p WorkingDirectory=/home/knotz2/code/KnotzCopperAx
  -p StandardOutput=append:/home/knotz2/code/KnotzCopperAx/progress/devserver.log
  -p StandardError=append:/home/knotz2/code/KnotzCopperAx/progress/devserver.log
  /home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node node_modules/.bin/vite --port 5190 --strictPort --host 0.0.0.0`
- **Red character-select screen (2026-10-31):** Vite's dep cache node_modules/.vite/deps had been deleted under the running
  server → select3d.js failed to import → only the red loading backdrop showed. A server restart rebuilds the cache.
- **Next:** Stage 5 (then 3, 2, 4) only on the owner's go — plan each stage's frame-level look in the blueprint and check it
  before builds. progress/tmp holds 39 GB of ignored scratch (r32/r33/hero rounds + r34); not deleted.

# Resume point (2026-10-30: environments round r33 DONE for Stage 4 + Stage 2 on branch environments-r33; WAIT for owner)

- **Round r33** (same team as r32: Astra high orchestrator; Opus + Sol xhigh builders; Sonnet/Opus/Sol/Terra medium critics —
  Luna 6 failed its seat + one lean retry on BOTH scenes, so both scenes used 4 seats; Fable + Astra xhigh fixers). One round
  per scene. Report docs/notes/env-r33/FINAL.md (scores, hashes, evidence), state docs/notes/env-r33/STATE.md.
  | scene | old board | board 1 | final | Low ≈1650 Ti | High 1440p (5070) |
  |---|---|---|---|---|---|
  | Stage 4 Serpent Keep Gates (stage4-env) | 5.83 | 6.46 (r2) | **6.25** (r3) | 9.67 ms | 1.95 ms |
  | Stage 2 Shellback Crossing (stage2-env) | 6.08 | 6.21 (r9) | **6.42** (r10) | 8.62 ms | 1.88 ms |
  All 5 stages × 4 phases ≤ 12 ms Low (max 9.67 ms, Stage 4 boss).
- **Stage 4:** LEGO terracotta bricks → cold grey mixed-size ashlar with recessed joints, torch-warmed; new structural GLB
  271dbf6f… (donor kit d00e4884… unchanged). The fix round (stone relief, quieter wet highlights) scored 0.21 BELOW board 1:
  critics see manufactured-looking stone, harsh wet-floor highlights, coarse cobra statues/plinths.
- **Stage 2:** bullseye keratin rings → edge-grown bands, varied lashed village, rim foam. The hood/collar geometry failed the
  close-up gate and was withheld (material-only fix shipped). Critics: plain panel-like scutes (shell now reads flat/dull),
  hard water-contact edge, repeated village surfaces, rough head/neck, original collar panel.
- Panels: progress/tmp/env-r33-stage4-fix-integration/evidence/panels/s4-scr2-2P-brann-gorrim-start-final.png and
  progress/shots/stage2-env/env-r33-fix-release/panels/s2-scr0-1P-brann-start-vs-final.png.
- **Dev server:** :5190 now runs as the systemd user service `kca-dev-5190` (`systemctl --user restart kca-dev-5190`); it used
  to die with whichever agent session started it.
- **Next candidates:** bonus camp (6.67) next session; Luna 6 should leave the critic board (failed 3 of 4 scenes).
- **Git:** environments-r33 = master b3d34c84 + 11 commits; not merged, not pushed (GitHub main a13dc9d2 = master b3d34c84).
  To close: `git fetch . environments-r33:master`, `git switch master`, `git branch -d environments-r33`, then
  `node tools/publish-github.mjs --commit --push`.

# Resume point (2026-10-29: environments round r32 DONE for Stage 5 + Stage 3 on branch environments-r32; WAIT for owner)

- **Owner direction (2026-10-28):** environments that underperform, kca-model-builder skill + team approach. Orchestrator GPT-6
  Astra high (delegated; launched its own children). Builders Opus 5.5 xhigh + Sol 6.1 xhigh; critics Sonnet 5.5 / Opus 5.5 /
  Sol 6.1 / Terra 6.1 / Luna 6, all medium; fixers Fable 5.1 xhigh + Astra xhigh. At most ONE round per scene (build → board →
  one fix → final board). Owner then stopped the round after Stage 3.
- **Results:**
  | scene | old board | board 1 | final | Low ≈1650 Ti | High 1440p (5070) |
  |---|---|---|---|---|---|
  | Stage 5 Throne of Coils (stage5-env) | 5.00 | 6.00 (r2) | **6.83** (r3, 5 seats) | 9.19 ms | 1.89 ms |
  | Stage 3 Eaglespine Skies (stage3-env) | 5.75 | 6.38 (r3) | **6.54** (r4, 4 seats) | 8.24 ms | 1.77 ms |
  All-stage Low max 9.19 ms (< 12). Stage 3's boards used 4 seats: Luna 6 medium stopped 4× on r3 and failed its one lean r4
  retry, so it was excluded on both boards (no Astra substitute: not independent). Start-vs-final panels:
  progress/shots/env-r32-summary/stage{5,3}_round_before_after.png. Full report: docs/notes/env-r32/FINAL.md (state, hashes,
  checkpoints in docs/notes/env-r32/STATE.md).
- **What changed:** Stage 5 — neon floor seams → dark grout + rough stone, light moved onto the hall/throne/pillars, carved
  serpent modules (supplement GLB env_stage5_forms_r32.glb b5e9f4c6…; donor env_stage5_kit.glb unchanged), readable crates/urns.
  Stage 3 — cool sky and cloud depth, darker grouped feathers with a lit spine lane, weathered arch, keep with a connected
  foundation (JS only; eagle GLB unchanged).
- **Open gaps (critics):** Stage 5 blocky sculpture/strap-like throne relief, repeated slabs and bays, dark niches, 14 donor
  modules keep inherited QA defects. Stage 3 rigid repeated feather rows (comb-like wing), ringed neck, simple keep/arch forms.
- **Not started (owner stopped after Stage 3):** Stage 4 (5.83), Stage 2 (6.08), bonus camp (6.67).
- **Git:** branch environments-r32 = master 44926e0f + 9 commits (not merged, not pushed). GitHub main 87c7404d = master 44926e0f
  (published by Luna 6 at the round start). At session end: fast-forward master to environments-r32, then
  `node tools/publish-github.mjs --commit --push`. Dev server :5190 up; :5191-5193 down.

# Resume point (2026-10-28 evening: Seraphine "Amazon" ACCEPTED by the owner → all hero models good to go; WAIT for owner)

- **Seraphine r29 "Amazon" rebuild + r30 Opus xhigh fix + r31 select-screen animation:** owner after playtesting: "she looks
  amazingly better and is what we are looking for". Live hero_seraphine.glb d5270819 (68,712 tris). New Red Sonja / Tyris Flare
  reference sheets docs/refs/c2/heroes/seraphine_r29_*; build blender/build_hero_seraphine_r29.py + seraphine_r29_*.py (+ r30 scripts
  archived in blender/seraphine_r30/, parts in progress/tmp/seraphine_r29|r30 — keep those folders). Boards (4 seats: Sonnet/Haiku/
  Terra/Sol high): r24 6.13 → r25 6.13 (armour/harness/boots credited; face mouth/chin/neck + striped mane remain the critics' gaps;
  back loincloth notch and bronze ≈ skin value at the game camera are cheap follow-ups). Select screen: select_stand = sheet idle loop,
  select_ready = 1.4 s beat into the raised-Dawn pose, select_hold loop after it (additive hook in src/ui/select3d.js; Brann/Gorrim
  unchanged).
- **Hero/enemy boards now:** Gorrim 7.08, Skeleton + Hollow Knight 7.0, Brann 6.5, Seraphine 6.13 (owner-accepted).
- **NEXT: wait for the owner's instructions** before moving on to scenes and environments (stage envs 5.0-6.08 have old boards).
- Not pushed to GitHub yet (publish at session end: `node tools/publish-github.mjs --commit --push`). Dev server :5190 up.

# Resume point (2026-10-28 11:45: Seraphine r29 "Amazon" rebuild PROMOTED → owner playtest / Opus xhigh face fix round)

- **Seraphine r29 (hero-seraphine, special owner round):** NEW body from the CC0 female base mesh on the r28 armature (parts-only
  interface `blender/seraphine_r29_team.py` + `build_hero_seraphine_r29.py`; roles: body/face, armour, hair, anim, texture; lead =
  review). LIVE: `public/assets/models/hero_seraphine.glb` sha256 **80183bb938fc89cea56c4bf2ae454721c6323d83c473770b346f55f98f0e3a3e**
  (61,746 tris, 42 joints, 2 materials, 2048 sheets; r28 57ddef4e backed up in progress/tmp/seraphine_r29/promote_backup/). All seven
  acceptance gates recorded in docs/notes/blueprints/hero_seraphine_r29.md "Measured"; evidence progress/shots/hero-seraphine/
  r29-amazon/final/ (turnaround/head/4× crops/stage+select r28 vs r29 vs sheet, measure_table.txt, QA sheets, perf). Perf: 2P boss
  Low 8.33 ms ≈1650 Ti, High 1.15 ms raw RTX 5070. Clips: src/anim/clips/hero_seraphine.js (idle/run/run_attack/select/walk heel) +
  springs.js opt-ins (hairHangSpace, <fam>Stiff/Damp/Air) + profile. NOT committed yet (orchestrator commits).
- **Fix round next (Opus xhigh, face first):** eye appeal (upper lid covering 20-25 % of the iris, lash/lip pigment, nose tip, cheek
  plane), sloped shoulders / thin arms read, strap sink at the right clavicle, boot shin strips, loincloth kilt tune for the kick,
  visible face texel density. Skill feedback: progress/shots/hero-seraphine/r29-amazon/SKILL_FEEDBACK.md (costume weights must be
  derived from the FINAL body weights at integration — the r29 build script now does this).

# Previous resume point (2026-10-28: per-model TEAM rounds DONE for the 3D models → owner playtest)

- **Owner mandate (2026-10-27):** give every 3D model the team treatment + xhigh fix rounds until no score is under 6.5-7; commit
  as we go; publish to GitHub at the end. Ended 2026-10-28 when the owner chose to playtest (Seraphine plateaued).
- **Final boards (3-seat median: Opus / Spark / Sol, all xhigh):**
  | model | board | history | live GLB |
  |---|---|---|---|
  | Gorrim (hero-gorrim) | **7.08** | 6.8 → 7.08 (r25 team) | r25 dee7af89 + r26 walk/run anim |
  | Skeleton + Hollow Knight (enemies-art-2) | **7.0** | 6.42 → 6.5 (r22 team) → 7.0 (r23 fix) | r23 |
  | Brann (art-pipeline-brann) | **6.5** | 6.17 → 6.27 → 6.5; r21 not boarded | r21 243ac15b |
  | Seraphine (hero-seraphine) | **6.33** | 6.5 (r24 team) → 6.17 → 6.33 → 6.33 → 6.33 | r28 57ddef4e (65,395 tris) |
  | mounts | 7.42 | not reworked (above the bar) | — |
- **Seraphine plateau:** four xhigh fix rounds (r25-r28) each fixed what the critics named (muzzle, profile, neck seam, legs as
  clothing, pastel trousers → amethyst leather, vest bindings, eyes), but the median stayed 6.33; each seat now names a different
  gap: front face (nostril dots, thin slit mouth, nose-jaw crease, wide neck), the shoulder guard is a flat painted patch (tank-top
  read at game distance), the crown is a pieced hard cap. She goes to the owner's one-on-one round. Briefs:
  docs/notes/c2-briefs/fix{,2,3,4}_seraphine_*.txt; verdicts progress/qa/board-c2/hero-seraphine-r20..r23/.
- **Gorrim r26:** the model fixer's release failed its own visual gate (bracer intersections, patchy mantle) → not promoted; its
  blender edits are saved in progress/tmp/gorrim_team/r26_rejected/blender_r26_rejected.patch (reverted in the tree).
- **Lessons:** never brighten a costume albedo to win floor contrast (the r27 pastel trousers): use rim, piping, hue. Let the
  release owner run the anim fixer's newest check script on the exact final SHA. Committers sometimes swap the Co-Authored-By
  trailer: check `git log -1` and amend.
- **Open engine items:** Seraphine stop-whip (Animator/RigPost blend) and ~11 mm idle sole sink; Brann victory arm raise; showcase
  camera framing of the halberd head; Seraphine Duel entry floats the boots for ~0.1 s.
- **Not yet re-scored (old boards):** stage environments 5.0-6.08, anim-movesets 6.08, enemies-ai 6.33, bonus-camp 6.67.

# Previous resume point (2026-10-27: Brann team rounds DONE; next = per-model teams on the lowest-scored models)

- **New method:** `.claude/skills/kca-model-builder/`. Steps: blueprint → parametric script → `scripts/qa_model.py` →
  one release → in-engine checks. Per-model agent team: reference artist (Sol image gen), lead (Opus), face / hair /
  gear Blender specialists (Sol), texture (Sol), rig + anim (Opus), QA critic (Spark). Shared part-edit interface:
  `blender/brann_team.py` + `build_hero_brann_team.py`. Reusable scenarios: `tools/scenarios/team/` (blade_gate, views,
  clip_contract, sheets, select).
- **Brann:** board 6.17 (r17) → 6.27 (r19 team pilot) → **6.5** (r20 quick fix). The r21 fix adds a Tier-B face with
  lips, lids and eyes, a filled ear notch, a dark scalp and a select_ready pose. Not boarded.
  - Build chain: team build (donor + parts in progress/tmp/brann_team) → blender/brann_fix.py (r20) →
    blender/brann_fix2.py (r21). Each step reads its baseline from progress/tmp/brann_fix*/baseline; keep those folders.
  - Lesson: the team + skill wins on geometry, gear, animation safety and face texel density. Hair and fur written as
    code failed 4×. Owner: hair/fur only need to look decent; the rest of the model matters most.
- **Owner rules (2026-10-26/27):**
  - Heroes and bosses get up to 75k tris.
  - Perf tiers: Low = GTX 1650 Ti ≤ 12 ms (achieved; now 9.5); High = RTX 4080 class (1440p ≤ 12 ms on the 5070; now 1.4).
  - Fix rounds use xhigh models.
  - Next: work the 3D models one at a time, LOWEST score first. Models ≥ 7.5 wait for a special one-on-one round with the
    owner.
  - Queue: enemies-art-2 Skeleton + Hollow Knight 6.42 → Seraphine 6.67 (r18 rebuild not yet boarded) → Gorrim 6.8 (owner
    says he's good: ask) → mounts 7.42. Stage environments (5.0-6.08) are also low: ask the owner whether to include them.
- **Published:** GitHub main 9d9a464 (master b0488b3).
- **Cleanup 2026-10-27:** prune-progress --keep-days 1 applied (157 GB) and the 14 GB bench archive deleted; disk 18 %.
  Brann's build inputs and the scenario scripts were preserved.

# Previous resume point (2026-10-26: C2 round 18 owner model round DONE)

Owner direction: per-model art work. Owner is the critic this round (no board). Heroes and bosses may now use up to
**75,000 triangles** (tools/validate-glb.mjs, docs/ART_PIPELINE.md). Gorrim is considered good.
- r17 (earlier today): Brann rebuild by GPT-6.1 Terra xhigh, bearded (board 6.17 < 6.3) — REJECTED by the owner
  ("I like the original character more"); kept in commit bba7261, original Brann restored in afdb9c8.
- r18 (GPT-6.1 Sol xhigh ×3, ~1.5 h, wrapped up early by the owner):
  - **Brann**: original clean-shaven Brann + fur pauldrons, card-built mane (white specks gone), 50,934 tris; skinCheck 0
    in 8 clips. Duel blade-clearance audit skipped at wrap-up: watch idle → double-tap run → stop in Duel.
  - **Seraphine**: face refinement (nose, jaw, eyes), smoother hair, braid arm-weights 0 + braid spring limit (opt-in
    `hairLimit` in springs.js), 71,840 tris; proportions about the same.
  - **Brute Brothers**: rebuilt to the ogre reference: readable faces/tusks, green GOR / red MOG skin, harness, fur
    loincloth, stone hammers, head-forward stance; 59-60k tris each, hammers 8k.
  - Perf (est. 1650 Ti): stage-1 2P boss with all new models 11.97 ms vs 12 ms limit (old 10.34) — almost no headroom.
    Brute GLBs are 14-15 MB (lossless atlases).
- Try: Duel `/?mode=stage&stage=duel&p1=brann` (or p1=seraphine); Brutes fight
  `/?mode=stage&stage=1&screen=2&p1=brann&p2=seraphine`; showcase `/?mode=showcase&what=boss&id=brute_brothers`.
- Dev servers: 5191-5193 shut down; only :5190 runs. public/_bench (89 old bench builds, 16 GB) moved to
  ~/code/KCA_bench_archive (it made each dev server use 8.7 GB RAM). prune-progress still awaits the owner.

# Previous resume point (2026-10-25: Wave C2 round 16 DONE)

Round 16 is finished and the build is ready for player testing. Owner direction this round: work only on items under 7.5,
swap the builder when a model stops improving; late in the round the cut-off was lowered to **7.0**, and items still under 7
got ONE final round built on new concept reference images (GPT-6.1 Sol low image generation). Everything is committed on
`master` and published to GitHub `main` (game files only). Playtest gate PASS. Dev servers 5191-5193 were shut down;
only :5190 stays up. Nothing else is running.

## How to play
Dev server: `http://127.0.0.1:5190` (if it is down: `setsid nohup npm run dev > progress/devserver.log 2>&1 &`).
P1 keyboard: WASD move · J light · K heavy · L jump · I magic · U dodge · Enter start.
P2 keyboard: Arrows · Numpad1 light · Numpad2 heavy · Numpad3 jump · Numpad5 magic · Numpad0 dodge · NumpadEnter start.

## What changed in round 16 (worth looking at while playing)
- Fire (every fire in the game): no more pale-peach cut-outs — flames now run from a small hot core through orange to dark
  transparent tips, split into curling tongues with holes, tips that break off; the camp fire wraps round the pot; a fire hit
  starts as a white star and spreads over the body.
- Hit effects (frozen at 7.58): directional, bigger, readable at play size.
- Brann's earth magic: the stone columns are the same slate-blue basalt as the other tiers, with chipped breaks and glowing
  fissures; the level-4 fist is a carved clenched stone fist with a ground-cracking impact.
- Weapons: the Copper Ax is orange polished copper with a gleam that slides across the blade (no more salmon panels); soft
  gold/violet sabre trails; Grudgebrand keeps a dark worked-steel face.
- Seraphine: new swept hair with volume covering the temples, smooth braid cuff, leather leggings, a hand-on-hip select pose.
- Title/select UI (frozen at 7.67).
- Enemies: flankers get their own route round both heroes, every foe swings soon after arriving, and bystanders react with
  distinct poses (recoil, fear, rally roar, brace, circling) when an ally is smashed.

## Round 16 board results (median; PASS needs every axis ≥ 8 + blind parity — no item passed)
| Item | Start | Final | Builders this round | Open notes (next time) |
|---|---|---|---|---|
| ui-flow | 7.33 | 7.67 | Opus (screens), Astra (hands) | frozen at 7.5 |
| vfx-hitfx | 6.25 | 7.58 | Opus | frozen at 7.5 |
| magic-vfx (earth) | 7.08 | 7.58 | Astra → Fable → Opus | cracks read as thin lightning; fist blocky |
| hero-weapons | 7.0 | 7.5 | Sonnet → Opus | ax gleam blooms; Dusk has no dark side; Grudgebrand flat-angle blow-out |
| shared-fire-library | 7.08 | 7.33 | Sol → Astra → Opus | flame bodies still smooth sheets at 1x; campfire small next to the pot |
| hero-seraphine | 6.17 | 6.67 | Opus → Sol (+ refs) | face appeal (eyes, jaw, nose); front hair ribbed; faceted braid; stocky select |
| enemies-ai | 6.42 | 6.33 | Opus → Sol (+ refs) | 2P flanks one-sided 31-43 % (worst in the first seconds); reactions rare at game camera |
| bosses / viper / stage 1 / marauders | 7.58 / 7.58 / 7.58 / 7.5 | — | frozen | — |

Model swaps that worked: Opus on hit fx (+1.33), earth (7.08 → 7.58) and weapons (7.17 → 7.5); fire sat at 6.75 under three
builders mid-round until Opus's procedural-flame method change, then climbed to 7.33. Enemy AI: the final round (6.33) scored slightly under round 16's 6.5; the final code was
kept (new reaction poses, a crash guard, gate passed on it) — the 6.5 version is commit 44d9ea6 if preferred.
Board files: progress/qa/board-c2/<item>-r<N>/; task log docs/notes/c2_tasks.json (round16).

## Playtest gate (progress/qa/c2-r16-gate/summary.md)
1P (Brann) and 2P (Brann + Gorrim) full Chapter 1 PASS on the first attempt: 5 stages, 4 camps, 5 bosses, ending, ranking;
0 softlocks, 0 page/console/game errors. Strict 1P: game over in stage 5. Perfbench on an idle machine (High 1080p,
≈1650 Ti): nothing over the 12 ms budget — max stage 2 combat 11.11 ms; stage 4 cast 10.92, stage 4 boss 10.63.

## Known issues to watch while playing
- Seraphine's braid was seen once sticking out sideways along her outstretched arm in a face-camera frame (it hangs normally
  in other views) — the gate did not play her; check it when you play Seraphine.
- 2P: enemies still often end up on one side of a hero for the first seconds of a fight.
- Concept reference sheets added this round: docs/refs/c2/heroes/seraphine_r17_*.png, docs/refs/c2/ai/*.png (reference
  only, never shipped).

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
