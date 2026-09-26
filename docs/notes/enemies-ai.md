# enemies-ai (wave B) — Enemy AI + encounter design

## Status log (checkpoint after every milestone)
- S1 (2026-09-25): read docs + existing code. Plan below. Nothing built yet.

## Facts learned (don't re-read)
- Enemy.js / spawnEnemy.js / AISystem / AttackTokenDirector / grunt.js are MINE. Combatant (combat agent) owns reaction
  states: hitstun, knockdown, down, getup, dead, grabbed (held while holder fsm is 'throw'|'clinch'), thrown.
- Blocked hits: receiveHit → set ev.blocked=true, ev.damage=0, return true (audio plays hit_block, VFX gets blocked,
  combo/session ignore blocked). Hitstop ×0.6.
- Pickups: game.spawnPickup('pot'|'food', x, z, { vx, vy, vz, delay }). hero.addPots(n), hero.pots, hero.heal(hp).
- hero.mountedOn = mount when riding. Hero states: idle walk run jump fall land dodge charge clinch throw magicSelect magic dead + attack.
- Clip names: humanoid_base has blocked, sidestep, dodge_roll, jump_attack, run_attack, death_stab, taunt, grab, throw,
  light_1..3, heavy, getup, down_loop, death. enemy_clubber (character marauder) has swing, smash, jab, taunt, idle/walk/run.
- Audio plays thief_cackle on EV.SPAWN for typeId thief. HUD trackBoss exists (boss bar) — elites get my own 3D name tag.
- Stage2 exposes screens[i].graveRise = [{x,z}] for skeleton rise points.
- Placeholder weapons: none greatsword sabre copperax club mace spear. Placeholder style: helm horned|circlet|hood|cap,
  armor scale|chain|plate|rags|harness, bracers, pauldron, hair.

## Plan / architecture
- src/ai/CrowdDirector.js (pushed by AISystem): slots per hero (L/R near + far-depth), co-op target split,
  combo-pressure aggression, thrown-ally dodge/brace orders, anti-stunlock, telegraph event `ai:telegraph`.
- src/ai/_kit.js shared brain helpers. Behaviours: grunt (upgraded), thief, skeleton, knight, ogre, viper.
- Enemy.js: guard hook, stun-chain armour, name tag, custom states (rise, crumble, hold/toss, flee).
- Types: thief (behaviour), marauder (moves/ai/elite), skeleton, knight, ogre, viper (placeholder visuals).
- Showcase what=ai ids: thief, marauder, skeleton, knight, ogre, viper, crowd(mixed), tokens, duel.
- Scenario tools/scenarios/ai_balance.mjs: hits per hero-minute, TTK per type, KOs.
- S1 checkpoint A: WRITTEN Enemy.js (guard/block, telegraph, anti-stunlock, bones/reform, rise, clinch+toss, pause,
  name tags, chain/grab/shockwave move hooks), CrowdDirector.js, AISystem.js, AttackTokenDirector capFor, _kit.js
  (meleeBrain), grunt.js, thief.js, marauder moves/tiers, thief type. NOT YET RUN. Next: skeleton/knight/ogre/viper
  types+behaviours, showcase ai.js, then run.
- S1 checkpoint B: ALL types+behaviours written (skeleton knight ogre viper + behaviours), showcase ai.js rewritten
  (ids thief camp marauder skeleton knight ogre viper crowd coop tokens duel), tools/scenarios/ai_balance.mjs written.
  crowd + thief probes run with 0 errors. Private vite: port 5177, config scratchpad/vite.ai.config.mjs (no vite import),
  PID in scratchpad/vite.pid (94032). Helper scratchpad/cap.sh <name> <url> [args] prints logs+errors compactly.
  First probe: crowd (5 foes incl knight) killed a skill-0.85 Brann in ~10 s → needs balance pass.
  TIP: edit files with Edit tool, not sed (sed triggers full-file change dumps).
- Balance r1 (partial, mixed code): marauder x5 = 46 enemy hits & 289 dmg per hero-min (way too lethal). Cause:
  pressure-boosted aggression shrank cooldowns to ~10 ticks. FIX: cooldown factor max(0.5, 1.3-aggr), pressure token
  only on hard, NEW per-hero strike budget director.canStrike (normal 44 ticks between enemy attack starts). Rerun r2.
- Balance r2 (40 s, god bot Brann 0.85, refilled crowds): per hero-min hits/dmg: marauder 28/142, skeleton 30/191,
  knight 12/192, ogre 22/234 (no KOs, no ogre grab), viper 34/166, crowd 28/162, coop 19.5/103. Still too lethal.
  r3 changes: strike budget normal 78 ticks × def.strikeWeight (knight 1.7, ogre 1.8, skel 1.1); dmg trims; ogre
  grab range 1.8; heroBot favours heavies/charges vs guarding foes. Target: crowd ≤ 20 hits, ≤ 90 dmg / hero-min.
- r3: ogre 12/129, crowd 18/148, viper 28/130, marauder 18/104 → strike gap normal 96 (easy 130, hard 60).
- DELIVERABLE CAPTURES DONE: progress/shots/enemies-ai/r1/<id>/{sheet.png,clip.mp4} for skeleton thief camp marauder
  knight ogre viper crowd coop (0 errors each, draw ≤ 79). Viewed skeleton rise (good), camp, marauder (tiers + SGT.
  TARNISH tag), ogre (pair: support hangs back), crowd (distinct silhouettes). Image views used: 6.
- r4 batch running: crowd coop marauder skeleton knight ogre viper + camp probe + stage1 attract regression → bal_r4.log
- r4 (strike gap 96) per hero-min hits/dmg: crowd 16.5/116 (8 KOs/40s), coop 22.5/120, marauder 13.5/101 (6 KOs),
  skeleton 22.5/130 (crumble 8 / reassemble 7), knight 16.5/264 (too high → cooldown [120,190], slimmer boxes),
  ogre 12/126, viper 27/122. Camp probe: ai:steal + ai:escape fire. Stage-1 attract (2 bots, 40 s): enemy pressure
  PASS 6.8 hits / 35 dmg per hero-min (real stage waves are fair); moveset check lacked dodge/string at 40 s → rerun 70 s.
- FINAL S1: knight r5 13.5/216 (tank by design: 16 dmg/hit canon; bot never sidesteps). Marauder base cooldown
  [30,72]. Stage-1 attract 70 s: pressure PASS 7.7 hits / 32 dmg per hero-min; moveset check lacks only pommel_2 (bot
  close-string coverage, not AI). Progress set to critic (iter 1) with crowd sheet + clip. Private vite 5177 STOPPED.
  Next ideas: dedicated backflip/rise/crumble clips (enemy_*.js) once art lands; stage-2 skeleton graveRise wiring (level
  agent: spawn { type:'skeleton', opts:{rise:true} } at screens[i].graveRise); bonus stage: spawn thief { steal: 2 }.

## CRITIC r1 (2026-09-26)
- Fresh captures (private vite 5188, restarted stale server first): crowd, thief, marauder, skeleton, knight,
  ogre, viper, coop, camp (0 errors each) + stage1 brawl (brann/gorrim bots, 0 errors). Blind compares: crowd vs
  sor4_crowd-brawl + roda_tavern-brawl (ours ranked below both, weak craft/lighting/juice from the flat-void
  showcase backdrop, small silhouettes, no hit VFX layering); thief vs ga-arc_bonus-camp-night-thief (flee+drop
  behavior correct but zero comedy staging/environment); skeleton vs 2 GA refs (same: behavior plausible, no
  environment/spectacle, expected since visuals placeholder).
- Ran ai_balance.mjs myself on crowd (40s, solo hero, AI_GOD=1): 24 hits/184.1 dmg per hero-min -- over 2x builder's
  stated <=90 dmg target and above their r4 number (116). Real stage-1 brawl footage looks and reads much better
  (full art, telegraph rings, "D hits 2" combo feedback, flanking) -- gap is the mixed-elite showcase crowd
  composition/balance, not the core AI systems.
- Verdict: FAIL, avg 6.3. Gap: mixed-elite crowd lethality (see progress note). Score axes: craft 6, lighting 5,
  readability 7, juice 6, fidelity 7, innovation 7.
- Private vite 5188 STOPPED.

## ROUND 2 (fix mixed-elite crowd lethality)
- R2 S1: WRITTEN shared pressure cap in CrowdDirector: def.threat (knight/ogre 2.5, skel/viper 1.5, grunt 1, elite +0.5),
  cfg.threatCap (e/n/h 2/3/4.5) + cfg.eliteCap (1/1/2) via tokens.canGrant veto AND canStrike(t,punish,e) (specials
  obey it); damage-rate governor heat (τ 10 s vs cfg.dmgPerMin 55/80/130) stretches strike gap up to ×3.
  Knight anti-charge thrust now obeys canStrike. ai_balance.json gains `director` stats. Private vite 5179
  (scratchpad/vite.ai2.config.mjs). NEXT: run crowd balance, then coop/marauder/stage1 regressions.
- R2 S2: leaks closed (retreat-mode swing + knight counter now obey canStrike; enemy chains skip when heat > 1.0);
  hard heat ceiling HEAT_CEIL (no new strikes while heat ≥ 1.2). dmgPerMin e/n/h 42/60/100. Crowd 40 s runs:
  pre-fix 22.5/116 → 22.5/105 → 16.5/90.1 (ceil 1.35) → ceiling 1.2 run next. Out: progress/shots/enemies-ai/r2/bal_crowd.
- R2 S3 RESULTS (test void, 40 s, per hero-min hits/dmg): crowd 15/87 & 12/69 (was 24/184 critic, 22.5/116 pre-fix);
  coop 15.8/81.7, marauder 16.5/93.7, knight 6/96 (was 216), ogre 7.5/87. Stage-1 attract 70 s PASS 9.4/37 (still
  threatens; moveset FAIL = bot dodge only, not AI). 0 page errors. Logs scratchpad/r2_regress.out.
- R2 S3: showcase ai.js now sits in real stages (camp/thief→bonus, skeleton→stage2 @x30, rest→stage1 @x22;
  &stage=test for the void). NEXT: capture crowd sheet+clip on stage1 + rebalance check there, then progress.
- R2 S4: captures r2/crowd (stage1 burning village, 0 err, 142 draws — looks great, rings visible) and r2/skeleton
  (stage2, 0 err, 137 draws) DONE; camp + bal_crowd_stage1 running via scratchpad/r2_caps.sh → r2_caps.out. Views used 2.
- R2 FINAL: camp/thief moved to stage1 (bonus extents ±8 pinned the fleeing thief on-screen; stage1 escape works).
  Crowd on stage1 40 s: 18 hits / 76.4 dmg per hero-min (heatPeak 1.49). Camp r2 sheet 0 err. Progress → critic iter 2
  (shot r2/crowd/sheet.png, clip r2/crowd/clip.mp4). Private vite 5179 STOPPED. Views used 4.
  Next ideas: ogre grab/toss distinct beat once art lands; stage2 skeleton at x30 has foreground tortoise/splash
  occlusion (consider STAGE_AT stage2 → ~40 after checking).
