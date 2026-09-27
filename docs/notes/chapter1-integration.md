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
