# chapter1-integration (wave C) — notes / checkpoints
Owner files this wave: src/levels/LevelDirector.js, src/levels/props/**, src/game/** (not ending*.js), encounter
sections (screens:) of src/levels/stages/stage1..5.js, tools/scenarios/playthrough.mjs, vite.ch1.config.mjs (:5151).

## Checkpoints
- iter1 start: notes created, private vite config vite.ch1.config.mjs (:5151).
- private vite PID 17760 on :5151 (mine; stop at end; restarted after props folder)
- r1 playthrough (BEFORE encounter pass, 1P brann bot 0.85): flow OK title→select→map→S1→tally→camp→map→S2→camp→S3; GAME OVER in S3
  (12 lives: S1 3 deaths/168s, S2 4/205s, S3 5/233s). 0 softlocks, 0 page/console errors. perf (headless realtime,
  min/avg fps): S1 16/30 fps 111dc 515k tri; S2 14/23 103dc 387k; S3 14/15 76dc 299k.
- DONE: tools/scenarios/playthrough.mjs (harness; env PT_P2, PT_SKILL, PT_MAX_MIN, PT_PERF, PT_SHOTS).
- DONE: src/levels/props/{_breakable,crate,urn,barrel}.js (BreakableProp actor: players-only hits, loot spill).
- DONE: LevelDirector: SpawnDef {prop}, {rise:true}, coop/solo flags, elite passthrough, stage.props placed at start().
- DONE: carry-over (StageRunner.snapshotCarry/applyCarry, session.players[i].carry {pots,hp}; Flow snapshots at clear).
- DONE: encounter scripts stage1..5 rewritten (thieves every stage, beasts: S1 cluckhorn, S2/S3/S5 emberdrake,
  S4 cinderwyrm; rising skeletons S2/S5; knights from S2; vipers from S2; ogres S4 green, S5 red; coop extras; props).
- GOTCHA: python on Windows writes CRLF — normalise line endings vs HEAD after scripted edits.
- r2 (1P, skill .85, new encounters): S1 330s 3 deaths + SOFTLOCK (blue thief pinned at world xMin, minHp 1 → wave never
  cleared); S2 383s 7 deaths (carry hp floor 16 → died to single grunts); S3 SOFTLOCK (climb thief pinned at rump) then
  GAME OVER. FIXES: LevelDirector — def.passive (thieves) never block wave clear + strandCheck removes pinned/off-camera
  thieves ('level:thiefEscaped'); CARRY_MIN_HP 16→32.
- r3 running: 1P skill 1.0 (r3/1p) + 2P skill .85 (r3/2p) in parallel (perf numbers contended).
- r3 aborted: new SOFTLOCK — wave with {mount} stayed pendingSpawns=1 forever (mount GLB 4.7MB first fetched mid-wave
  never resolved under the busy capture). FIX: LevelDirector.load preloads mount types + GLBs (30 s cap) and a spawn
  watchdog (600 ticks) settles any stalled spawn. Verified cluckhorn raider spawns in S1 screen 1 (dbg/mount/m.png).
- r4 (1P skill 1.0): 0 softlocks. S1 200s/3 deaths, S2 357s/6, S3 176s/3 → GAME OVER (bot trades poorly; deaths spread
  over grunts). perf realtime min/avg: S1 35/39 fps 130dc 576k tri; S2 36/38 112dc 406k; S3 17/20 65dc 245k (!).
- FIX: select3d late puppets added into stage 1 as extra heroes (2P run showed 4 heroes) — guarded (UI file, logged).
- harness: QA extra credits (logged, PT_ARCADE=1 = strict), hero-count bug check. r5 = 1P skill1 then 2P, sequential.
- r5 1P (skill 1.0, QA credits): COMPLETE title→S1→camp→S2→camp→S3→camp→S4→camp→S5 (Morvane fought, sheet r5/1p/stage5)
  →tally→ending→ranking→highscore→title. 0 softlocks, 2198 s sim / 830 s wall. S1 216s/4 deaths, S2 323/4, S3 357/7,
  S4 559/13, S5 579/12; 11 QA extra credits (strict arcade = GAME OVER in S3). perf min/avg fps: S1 56/59 130dc 578k;
  S2 35/37 126dc 413k; S3 48/55 71dc 278k; S4 50/54 90dc 694k; S5 41/48 98dc 547k.
  Errors: Combatant.js:332 thrownHit null (guarded, logged); ending.js null ui.show('ending') (camp agent; my server
  predates src/ui/screens/ending*.js → restart vite before next run).
- harness now counts events in-page (bus listeners) — the __KCA.events ring buffer lost bossIntro/KO in long stages.
- r5 2P (brann+gorrim, skill .85): COMPLETE end-to-end, 0 softlocks, 0 hero-count bugs, 2074 s sim / 770 s wall.
  S1 205s deaths 3/2; S2 345 5/4; S3 350 6/5; S4 512 9/7 (Varkhul); S5 491 7/7 (Morvane); 14 QA extra credits.
  perf min/avg: S1 26/37 145dc 659k; S2 58/60 129dc 472k; S3 21/41 79dc 363k; S4 25/32 101dc 753k; S5 35/43 89dc 529k.
- r6 = final 1P verification on restarted vite (ending screen now registered) + reliable event counters.
- r6 FINAL 1P (skill 1.0): COMPLETE, 0 softlocks, 0 runtime errors, all bosses in order (The Brute Brothers, Hollow Knight
  Captains, The Wyrm Rider, Iron Chancellor Varkhul, Morvane Deathcoil) + chapterComplete + ending→ranking→highscore→title.
  S1 197s/3 deaths, S2 385/6, S3 400/8, S4 523/11, S5 563/14; 12 QA extra credits; 2306 s sim / 791 s wall.
  KOs 20/37/33/45/40, ring-outs 0/3/1/4/5, beasts mounted every stage, thieves escaped 1/stage.
  perf min/avg fps: S1 41/44 130dc 578k; S2 39/46 125dc 434k; S3 41/45 78dc 303k; S4 48/55 90dc 664k; S5 60/60 85dc 469k.
## Open items / next
- Bot dies a lot (bot is not a good player: no blocking, no pickups/props); strict-arcade bot = GAME OVER in S3. Human
  playtest must judge difficulty; S4/S5 are the densest. heroBot (ai agent) could learn pickups/props/mounting.
- ending.js null-guard (camp agent); Combatant thrownHit root cause (combat agent).
- Perf headless numbers are noisy (other agents' GPU work); S3 occasionally dips to ~17-20 fps at only 65-80 draw calls.

# ROUND 2 (wave D) — checkpoints
- GOTCHA: always `export PYTHONUTF8=1` before python edits (cp1252 default mangled UTF-8 + truncated a file on encode error).
- DONE #1 stage numbering: StageRunner.arcadeStageNumber = action stage id (1–5), camps null (tally uses it too).
- DONE #4 LevelDirector.stageClear → after 45 ticks sweepEnemies() removes live enemy-team actors + unremoved bosses
  (emits 'level:swept'). Harness logs 'BUG enemies lingering after clear' if any remain at tally.
- DONE #5 harness: camps recorded as bonus1..4 (own dirs/sheets).
- r2: private vite PID 25696 on :5151 (mine; stop at end). tools/scenarios/warmperf.mjs = realtime first-use hitch probe.
- r2 baseline hitch probe (wp_before, NO prewarm): S1 start10s minFps 1 (1334 ms stall), cast1 883 ms, castTop 1067 ms;
  S2 start p50 8 fps/2183 ms stall; S3 start p50 5 fps/2600 ms; boss phases 2.5–3.5 s stalls.
- BUILT src/assets/prewarm.js (prefetchStage in Flow.map, prewarmStage in startStage behind black curtain; &prewarm=0 A/B).
  LevelDirector.placeProps now returns a promise, called by startStage before prewarm.
- DIFFICULTY: stage.tuning.enemyDamage S1 .75 S2 .65 S3 .6 S4 .55 S5 .55 (Settings.applyStageTuning) + MERCY
  (×0.85 per hero KO in the stage, floor 0.6, resets per stage). S4/S5 solo density thinned (extras → coop), +food.
- PREWARM findings (probe tools/scenarios/warmperf.mjs now enters via flow title→map→stage, WP_STAGE=n, reports
  newPrograms/longtasks): uncovered programs were (a) compileAsync with null target = sRGB variants (fixed: compile into
  post inputBuffer), (b) HitFlash patch (warm actors pushed into world.actors for hf.scan, THEN applyCharacterLook — order
  matters), (c) HUD portraits (captured in prewarm), (d) CA pulse pass, (e) CutIn: panel attach + vfx-group-hidden light
  variant (compile scene into cutIn.rt with vfx hidden) + real ci.show/update once, (f) brann rock fields.
  After: S1 start/cast1/boss newPrograms = []; castTop only unpatched-new-foe variant (mitigated).
- DOM stage card (ui.card, forged SVG lettering: feSpecularLighting + SMIL glint + clip-path wipe + CSS drop-shadows)
  measured ~30→6 fps while shown (noisy env). UI-owned: report, not fixed.
- r7 = playthrough 1P skill 1.0 with tuning+prewarm.
- r7 1P (tuning v1 .75..55, mercy .85/.6): COMPLETE, deaths 2/4/5/6/6=23, 5 QA credits, 0 softlock/err/linger. perf min S1 50 S2 54 S3 35 S4 52 S5 56.
- tuning v2: enemyDamage .6/.5/.45/.42/.42, mercy .8 floor .5, CARRY_MIN_HP 40, score EXTENDS 20k/45k/80k/120k (+1 life, toast, 'playerExtend').
- r8 1P (v2): COMPLETE deaths 2/2/3/5/6=18 (5 on bosses S4/S5), 16 lives avail → ~2 short. v3: S4/S5 enemyDamage .38 + bossDamage .75/.7 + soloBossHp .85/.8 (LevelDirector.tuneBosses), EXTENDS 15k/35k/60k/90k/125k.
- r9 1P (v3): COMPLETE on standard credits (0 QA credits, 3 continues used): deaths 1/3/3/3/5=15; perf min/avg S1 43/46 S2 36/42 S3 1/27(!) S4 58/60 S5 52/56. harness QA credits now counted only when consumed.
- r9 2P: COMPLETE, 0 QA credits, deaths P1/P2 0,0/2,2/3,2/3,3/5,3; BUT 2 softlocks: S1 = boss_brute type unknown (stale server; bosses WIP) ; S2 = thief (passive, hp1) pinned at xMin, not in waveActors (reset per wave) → FIX strandCheck all passive foes in world every 8 ticks. BOSS_WARM brute_brothers → boss_brute (+ogre fallback). vite restarted PID 16424.
- r10 2P (strand fix): COMPLETE, 0 softlocks, 0 errors, 0 QA credits; deaths P1/P2: 0,0 / 3,3 / 3,3 / 4,3 / 4,2 (14/11); continues used 5; perf min/avg very low this run (2/16 S1, 12/15, 1/14, 15/19, 25/37) = machine contention (r9 1P same build 43-58).
- A/B S1 low load (on vs off, 2 repeats): cast1 min 52/46 vs 2/20 fps; castTop worst 50 ms vs 7.6 s/650 ms longtask; start10s: on = one 1.2–1.6 s GPU-side stall at reveal (no longtask/program), off = 1.4 s + 0.8 s longtasks. Curtain opacity → 0.985 (opaque layer lets compositor occlusion-cull canvas; nocurtain ~0.4 s). Noise huge when other agents render.
- r11 = final 1P confirm (strand fix + curtain .985).
- r11 1P (strand fix): COMPLETE deaths 2/3/4/4/5=18, 1 QA credit consumed in S5 (variance vs r9 15). v4: S3 .42, S5 .34 + bossDamage .6, mercy floor .45. r12 = 1P confirm.
- r12 1P (v4): COMPLETE on standard credits, deaths 1/3/2/3/5=14, 3 continues, 0 QA credits, 0 err/softlock/linger; perf min/avg S1 60/60 S2 35/37 S3 50/57 S4 58/60 S5 45/49. vite 16424 stopped. DONE r2.

# Wave C1 r3 (Performance & Platform, Opus 5.5) — boss appearance + stage reveal stalls
Critic r2 numbers (S1 boss 1083/2306 ms longtask, S3 1966/1636, reveal min fps 0–6) were taken on the GTX 1650 Ti laptop
on 2026-09-27, before perf r1–r4. Re-measured here (WSL2 RTX 5070, heavily shared machine) with the arcade entry
(title → map → stage: prefetch + prewarm) — tools/scenarios/bossintro.mjs (rAF gaps, longtasks, V8 profile of the reveal
and boss windows, ≈laptop = raw × 13.6 / cpuCal), revealtrace.mjs (RT_SKIA=1: Skia ops inside each GPU raster flush),
compileprobe.mjs (prewarm shader compile timeline), fdaudit --boss --cast. Evidence progress/qa/perf-c1/.
- BEFORE, boss (S1–S5): NO main-thread longtask ≥ 100 ms in the spawn → intro window (max 98 ms S1, 60 ms S3; the
  profile attributes them to waiting on the GPU process, ~10 ms JS); intro window (bossIntro −1 s … +3 s) min fps
  46–58 (S3 34), worst frame 33–83 ms. Remaining: S5 Morvane's intro builds bosses/_fx.js scaleMat (2 canvas textures
  on the main thread + upload) → 133 ms frame; an S1 DRS resize (183 ms longtask, setSize 55 ms JS) in the boss window.
- BEFORE, reveal: two GPU-process raster flushes right as the curtain lifts (S1 160 + 61 + 111 ms; trace: 39
  StrokeTessellateOps) = the stage card's clip-path wipe re-rasterising the stroked forge SVG tile by tile (card off → 0).
- FIXES: styles.js stage card wipe = mask-position (UI team informed); prewarm warms boss FX materials (BOSS_WARM fx) and
  waits for slow compiles without a fixed cap; DRS ignores misses while the GPU is idle.
- AFTER (bi_after, load 4–8 — before runs were at load 18–164, so realtime deltas mix code + machine): boss spawn worst frame
  17–67 ms, intro window min fps 48–60, 0 longtasks in every boss window; reveal min fps 28–48, curtain-lift gaps ≤ 67 ms
  (were 167–200 ms); one intermittent 117–200 ms GPU-process gap at +1.7–3.7 s in S1/S3/S4 (≤ 4 ms JS, 0 programs/textures;
  not reproduced in an S4 trace). Exclusive bench2: 0 frames ≥ 100 ms in all 5 stages. fdaudit S5 after: 0 late links.
  Tables: progress/qa/perf-c1/SUMMARY.md. OPEN: laptop re-measure (critic r2's numbers were laptop); 40–60 s prewarm curtain
  on this box = its serial Mesa d3d12 shader compile.

## Wave C2 r1 (Opus 5.5 xhigh, Performance & Platform — rides along with perf-1650 iter 6)
Evidence: progress/shots/chapter1-integration/c2r1/. Tree = everyone's in-progress C2 r1 work (busy machine).
- **Strict-arcade 1P** (the run QA had no credits left for; `PT_ARCADE=1 … playthrough.mjs`, Brann bot skill 0.85):
  title → select → S1 → camp → S2 → camp → S3 → camp → S4 → camp → S5 → **GAME OVER in S5** → ranking. 0 page errors,
  0 console errors, **no light-budget warning** (the C2 wrap runs logged it at the select screen — fixed, perf-1650 notes).
  `[stage, sim s, deaths, continues, softlocks, fps]`: S1 225.5 [2] 0 0 · S2 764.5 [4] 1 **1** · S3 389.5 [3] 1 0 ·
  S4 691.5 [4] 1 **2** · S5 492.5 [4] 0 0 (no credits left) — sim 2741 s, wall 583 s.
- **3 SOFTLOCKs (new since the C2 wrap QA, 0 in 2 runs there)**, same pattern: the wave's last foe parked at the RIGHT edge of
  the screen lock (S2 #111 x 52.2 / lock 52; S4 #294 x 98.7 and #298 x 98.6 / lock 99) with the hero bot ~2 m away for 100 sim-s,
  no hit landing. Routed to Combat, AI & Bosses on the coord board (their in-progress CrowdDirector / _kit frame-edge spacing).
  The breaker's lost time is part of why the strict credits ran out.
- S3 boss entrance in the realtime arcade entry: see perf-1650 'Wave C2 r1' §1 (2 × ~435 ms GPU stalls → worst 33 ms).
- **Full 1P with QA credits** (`full-1p/`): title → … → S5 → **ending → ranking: complete**. `[stage, sim s, deaths, conts, softlocks, fps]`
  S1 238.5 [2] 0 0 54 · S2 593.5 [4] 1 **1** 43 · S3 425.5 [3] 1 0 54 · S4 589.5 [4] 1 0 60 · S5 890.5 [5] 1 **1** 52 — sim 3015 s,
  wall 587 s; 0 page errors; no light-budget warning. 2 more softlocks of the same last-foe-at-the-lock-edge kind (S2, S5).
  One console error: the dev server returned 500 for `src/ui/select3d.js` while the UI team's shader edit there was briefly
  unparsable (devserver.log 12:39–12:40, their lines 125–129) → that run's select screen had no 3D set; transient, file fine now.
