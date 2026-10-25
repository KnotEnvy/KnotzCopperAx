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

## ROUND 3 (tank threat: "knight never lands a hit")
- R3 S1: private vite 5186 (scratchpad/vite.ai3.config.mjs, PID 89788). Runner scratchpad/bal3.sh <tag> <ids..> →
  progress/shots/enemies-ai/r3/bal_<tag>_<id>. BASELINE 40 s (per hero-min hits/dmg; type [attacks,hits,dmg,kos]):
  knight(2 knights) 6/96 knight[8,4,64,2] · crowd 13.5/93 knight[4,2] skel[3,3] maraud[3,1] viper[3,3] ·
  marauder 15/87.5 [13,10] · skeleton 13.5/64.9 [14,9] crumble 8/reas 6 · ogre 9/99 [8,6] · viper 18/70 [27,12].
  => critic's "knight 3 attacks / 0 hits" does NOT reproduce as 0 hits (2/4 in crowd), but the real gap is the
  same: knights attack far too rarely (4/40 s in crowd, 8/40 s for two knights solo) — starved by eliteCap/threatCap
  and cooldown [120,190]. Plan: tank token priority (starved tank pre-empts a grunt holder + reserves the strike),
  knight cooldown/tracking/depth boxes up; keep crowd ≤ 90 dmg.
- R3 S2 WRITTEN: CrowdDirector tank priority (isTank threat≥2.5 / def.tank; STARVE 80 → preempt non-swinging
  lower holder via new tokens.preempt hook (AISystem wires it), bypass threatCap, RESERVE 110-tick strike reserve;
  stats.tankPriority). Knight: ai cooldown [66,118] aggr 0.55 depthTol 0.55 spacing 2.6; sweep/thrust startup armour
  (<9 dmg), tracking 1.6/1.8/1.4, deeper boxes (sweep d1.35, thrust d0.75, chop d1.05); sweep/thrust/counter dmg 14,
  chop 16. ai_balance: per-type `grabs`. Results 60 s: crowd 8/70.9 knight[6,2] maraud[5,3] viper[5,1] skel[4,2];
  knight 5/72 [14,5]; ogre 8/90 [12,8, grabs 2]. Knight probe (scratchpad/knight_probe.mjs): misses = hero dodge or
  heavy-interrupted chop (fair). Frequency limiter now = heat governor (dmgPerMin), by design.
- R3 S3 RESULTS (60 s): crowd 11/73.1 knight[6,2] maraud[4,4] viper[6,2] skel[5,3] (2nd run, consistent) · coop
  15.5/74.4 · camp: steal 1 + escape 1 · thief: spills 3, escapes 2 (loot flow OK). 0 page/console errors.
  CAPTURE r3/crowd sheet+clip DONE (stage1 burning village, 0 err, 150 draws, looked good). GPU is shared → 240-frame
  capture ≈ 19 min! Use short event-triggered clips: scratchpad/event_clip.mjs (EV_TYPE/EV_ACTOR/EV_N/EV_MAX).
  r3/ogre 240-frame capture was left running (orphan). Views used 1.
- R3 FINAL: sanity clips — r3/skeleton (crumble event clip; probe scratchpad/skel_probe.mjs: crumble→reform in 151
  ticks, max 2 reforms then dead ✔), r3/ogre_grab (grab→overhead lift→toss ✔; ogres look pale/washed — art-owned),
  thief loot flow ✔ (spills 3 / escapes 2; camp steal+escape). Progress → critic iter 3 (shot r3/crowd/sheet.png,
  clip r3/crowd/clip.mp4). Private vite 5186 STOPPED. Views used 3. Orphan r3/ogre 240-frame capture (no mp4).

## CRITIC r3 (2026-09-26)
- Fresh 60f captures (served by the already-running vite on 5193 = another agent's vite.gorrim config, same project tree; my own vite failed strictPort and never ran; nothing killed) → progress/shots/enemies-ai/critic-r3/<id> for brawl crowd knight ogre
  skeleton thief camp marauder viper coop tokens duel: 0 page/console errors each. Balance 40 s per hero-min hits/dmg:
  crowd 10.5/88.1 (heatPeak 2.51, knight[4,2]) · knight 4.5/66 [10,3,44,3] · ogre 7.5/82.5 [8,5] grabs 1 · skeleton
  13.5/64.9 crum 8/reas 6 · marauder 9/55 · viper 18/70 · coop 15/65 · thief spill 4/esc 2 · camp steal 1/esc 1.
- Knight gap FIXED (knight sheet: halberd knockdown, pincer from both sides, waits on downed hero = fair).
- Blind vs sor4_crowd-brawl + ga-arc_s1_forest-2p: ours below SoR4, ~equal/below GA. FAIL avg 6.67.
- GAP: contact spacing — attackers stack on one point/side (viper tiles 3-6, coop/crowd tiles 9-12).
  Secondary: ogre knocked flat by light string (no tank feel), support ogre parked half off-screen; camp hero stands
  in combat stance in burning village (no sleeping/campfire night staging); skeleton showcase fight hidden behind hut.
- R4 S1: WRITTEN director separate()/steer()/attackSide()/sideBusy(), 2nd holder forced opposite side, offscreen slot penalty, circler depth drift+view clamp, flankBusy gates (viper/grunt/skel specials). New scenario tools/scenarios/ai_spacing.mjs; runner scratchpad/spc4.sh (vite 5188, scratchpad/vite.ai4.config.mjs). crowd: minPair 1.02, under1 0/42, bothSides 17/19, max 2 per swing.
- R4 S2: coop minPair 1.06 under1 0; crowd minPair 1.04, bothSides 13/14, max 2/swing. coop one-sided frames only in opening (crowd arrives from one side, flanker crossing). Tuned cross penalty 2.2, bal 1.3, crossing depth 1.3 + brisk run. Next: bal4.sh balance check, then captures.
- R4 S3 bal (40s, per hero-min hits/dmg): crowd 12/118 (knight 4/5 hits) · knight 7.5/108 [6,5] · ogre 9/87 · viper 10.5/39 (leaps suppressed by sideBusy 3.2) · coop 12.8/65. Fix: sideBusy radius 2.0, elite back-strike gap x1.35. Rerun bal b knight viper crowd.
- R4 S4: knight dmg 14→12, 16→13. bal c: knight 6/75 [9,4,50,2] · crowd 12/67.7 · viper(b) 15/63.6 · ogre(a) 9/87 · coop(a) 12.8/65 → r3 threat numbers intact. Next: caps4.sh (r4 crowd/viper/coop sheet+mp4), then spacing rerun final + progress critic.
- R4 S5: viewed r4 viper/coop sheets (views 2): a viper parked at left frame edge (retreat 6.2 m unclamped), coop left group overlapping in depth. Fix: retreat x clamped ≤4.8 m & in view, waiting ring ≤3.6 m, view margin 2.0, separation depth weight DZW 1.25. Re-run spacing + recapture viper/coop.
- R4 S6: DZW fixed to 0.85 (1.25 was inverted). spacing f: crowd minPair 0.99 under1 1/37 bothSides 16/17 · coop under1 1/95 (knockback into anchored attacker, tick 200) bothSides 9/18 · viper minPair 1.25 0/31. deep-overlap fix 0.9. Next: recapture viper+coop+crowd (caps4.sh) + final bal check.
- R4 S7: recaptured r4 crowd/viper/coop (0 err). bal d: crowd 12/79 · viper 15/61 · knight 9/109 (6/6 pincer hits) → knight strikeWeight 2.1, dmg 11/12. Views used 3.
- R4 FINAL: bal f: knight 9/100.5 [8,6,67] (pincer hits land — above r3 66; known issue) · crowd 10.5/73.7 (r3 10.5/88). Progress → critic iter 4 (shot r4/crowd/sheet.png, clip r4/crowd/clip.mp4). Private vite 5188 STOPPED. Views 3. Note: 60f×33ms captures show only the first ~2 s (opening arrival from one side); critic should warm longer (--warm 8000) to judge spacing.

## ROUND 5 (screen-x stacking: depth-lane foes share the hero's / each other's screen column)
- R5 S1: progress building iter 5. ai_spacing.mjs gains screen-x metrics (pairX08 = contact frames with 2 near foes
  < 0.8 m apart in x, heroX06 = foe < 0.6 m x of hero, minPairX, worstX). Runner scratchpad/spc5.sh <tag> <ids..> →
  progress/shots/enemies-ai/r5/spc_<tag>_<id> (shared :5190 server only). Baseline running.
- R5 S2: WRITTEN distinct-x SLOTS (rings 1/1.43/1.86/2.3, cap 4.4), attackSide queue lane (both flanks busy → queue XSEP behind) + yield (don't cross hero column if an idle ally waits on the free flank: release token), steer x-lane + hero-column (HCOL 0.75) at goal, laneFree strike gate, separate() soft x push (XSEP 0.95, ZVIS 3.4). BASELINE 40 s: crowd pairX08 33/55 heroX06 4/55; coop pairX08 42/115 heroX06 28/115.
- R5 S3: iter results 40 s (pairX08/contacts, heroX06): c crowd 15/57 coop 17/114 · d (per-flank slot.x lanes) crowd 11/47 coop 46/114 (crossing attacker stalled by x push) · e (only circling foes slid) crowd 6/48 coop 73/125 · f (co-op: no flanking cross; queued/busy flank → yield token) crowd 8/41 coop 44/110. Coop = two heroes 4 m apart with rings interleaving → g: slot cost +2.5 between heroes (waiting foes wrap outside) + global 1D goal-x relaxation across both heroes' rings + frontReady cooldown 40.
- R5 S4: g crowd 6/51 coop 37/106; h (+no cross-hero hand-over in co-op balance) crowd 9/46 coop 40/114; i (waiting goals ≥1.6 m from every hero) crowd 8/48 (pairX06 4) coop 25/115 (pairX06 18, heroX06 8). bal a (mostly i code) 40 s: crowd 9/68.1 · knight 6/67.5 [8,4] · coop 12.8/79.3 → threat intact. Viewed spc_h_coop/spc_0001 (views 1): coop mass in centre while a hero is down. NEXT j: front-row hand-over (director.frontFoe + _lastGo; outer attacker walking in past an inner waiting ally releases token, sets ally cooldown 0).
- R5 S5: 80 s A/B (pairX08/contacts): hand-over ON crowd 20/116 (pairX06 12) coop 46/249 (pairX06 33) vs OFF crowd 24/91 coop 60/260 → keep. m80: + reeling-lane hold (director.reeling) + brisk pass speed 1.3.
- R5 S6: m80 crowd 21/103 (pairX06 13) coop 30/235 (pairX06 21) · p80: global lane pass clamps goals to the view (kit's view clamp collapsed outer lanes).
- R5 S7: p80 crowd 23/105 (pairX06 12) coop 49/230 (pairX06 29; noisy). Pooled m80+p80: crowd 21% pairX08 / 12% pairX06, coop 17% / 11% (baseline 60%/37% pairX08; critic pairX06 37%/53%). Converging → final bal b + captures r5/crowd, r5/coop (--warm 8000).
- R5 FINAL: bal b (40 s per hero-min hits/dmg): crowd 12/78.6 · knight 7.5/87 [8,5] · coop 9/52.5 · viper 15/62.4 → threat intact. Captures r5/crowd + r5/coop (warm 9 s, 60f×66ms sheet+mp4, 0 err). Viewed both (views 3): crowd lanes readable; coop tiles 9-12 still show a 3-4 body bunch on the right flank (waiting crowd of 2nd hero). <10% target NOT met (crowd ~21%, coop ~17% pairX08; noisy ±5 pp run-to-run). Progress → critic iter 5. No servers started; all my capture processes exited. Next ideas: per-flank waiting-crowd cap (excess foes wait on the far side / off-lane further out), faster separate() x push for circlers, token priority to innermost lane.

## CRITIC r5 (2026-09-28)
- S1: queued fresh captures on shared :5190 → progress/shots/enemies-ai/critic-r5/{crowd,coop,viper,brawl} (60f×33ms, warm 9 s/6 s/14 s, sheet+mp4), spc_crowd/spc_coop (40 s), bal_crowd/knight/coop (40 s). Two sequential queues (2 capture slots).
- S2: crowd capture done (1005 s, 0 page/console err, 156 draws). Viewed crowd sheet + blind (views 2). Blind (progress/compare/enemies-ai-r5, frame_0025): A 6 (small figures, skeleton+viper stacked on hero column, bg brighter than fighters), B 6, C 9 → ours below SoR4, ~= GA.
- S3: viper capture READY FAILED (300 s timeout, stuck in boot, 0 actors) under load (perfbench + crowd holding slots) → retry after queues.
- S4: coop capture 0 err. Viewed (views 4): tiles 1-2 = 5-body clump + overlapping VFX rings at centre (unreadable); tiles 9-12 last marauder sandwiched between both heroes (3 bodies within ~1 m x); under fire grade knight/marauder/skeleton all read pale cream (type identity weak). crop_hero (crowd f25): skeleton on hero column with viper directly behind it (stacked).
- S5: spc_crowd 40 s (0 err): contacts 49, pairX08 9 (18%), pairX06 5 (10%), heroX06 7 (14%), minPairX 0.02, minPair 1.04, bothSides3 8/8, max 2/swing. brawl (stage1 bot) READY FAILED 300 s but info shows flow stage/phase fight → retry.
- S6: spc_coop READY FAILED (300 s; machine loaded: Blender + 15 msedge). Retrying viper/brawl/spc_coop with --timeout 900000 (qC, qD).
- S7: bal 40 s (0 err) per hero-min hits/dmg: crowd 7.5/75.6 [knight 5 att/4 hits/46 dmg = 91% of dmg; marauder 2/1/4.4; viper 4/0/0; skeleton 0 attacks] · knight 7.5/87 [8,5,58] · coop 9.75/47.9 [maraud 16/8, viper 8/3, skel 2/2]. Crowd: only 11 attack starts in 40 s by ~6 foes.
- S8: viper retry 0 err (sheet: leap telegraph rings read well; vipers pair up on one side). brawl (stage1 bot, warm 14 s) consoleErrors: 2x '[KCA:level.spawn] spawn stalled: marauder' (LevelDirector watchdog, manual clock under load). brawl sheet + crop_wave.png: stage-1 marauder wave arrives as ONE fused 3-4 body clump (bodies interpenetrate) and holds ~2 s off to the right while hero fights thief alone. Views 7.
- S9: spc_coop 40 s (0 err): contacts 116, pairX08 24 (21%), pairX06 18 (16%), heroX06 20 (17%), bothSides3 2/4. FINAL: FAIL avg 6.5 (craft 7, light 6, read 5, juice 7, brief 7, innov 7). GAP: in-game stage-1 marauder wave arrives as one interpenetrating clump (brawl/crop_wave.png). All my capture processes exited.

## ROUND 5b (resumed after limits; r5 build + critic r5 already done above — now fixing critic r5 GAP: stage-1 wave
## enters as one fused clump — all same-side spawns share offX and walk in the same screen column)
- S1: progress building iter 5. Plan: director.entryLane() (distinct entry x ≥1.1 m from other entrants/foes/heroes,
  stagger start further off-screen per recent same-side entrant) + file-following in Enemy 'enter' (hold behind an
  entrant in its column) + include 'enter' foes in the separate() x-lane slide.
- S2: WRITTEN director.entryLane(e,t) (only generic off-screen walk-ins; ENTRY_GAP 1.1 from other bodies/entry x,
  1.2 from heroes, stagger +1.3 m/entrant off-screen) + entryHold (0.3x speed behind an entrant in its column) wired in
  Enemy 'enter' state; A/B flag director.noEntryLanes. New scenario tools/scenarios/ai_wave.mjs (real stage + bot,
  samples every 6 ticks: pairX08 among standing on-screen foes incl. arrivals). Runner scratchpad/wave5.sh <tag>
  (AI_NOENTRY=1 = baseline) → progress/shots/enemies-ai/r5/wave_<tag>. Running base + a → scratchpad/wave5a.out.
- S3: wave probe stage1 40 s (deterministic seed; frames w/ ≥2 on-screen foes → pairX08): BASE 9/61 (14.8%, 7 of 9 =
  two entering marauders fused) · a (entry lanes) 23/86 enterX08 0 but thief'keep'+marauder'retreat' share a column ·
  c (+retreat goal via steer, SLIDE_MODES circle/retreat/keep, thief keep goal via steer) 12/100 · d (+director
  .columnAhead: keep/retreat walkers slow to 0.35-0.4x behind a foe in their column) 6/108 = 5.6%, pairX05 2, 0 err.
  NEXT: 80 s stage1 + coop wave run, spc5 crowd/coop regression, bal check, capture r5/wave sheet.
- S4: wave probe excludes mounts/riders now. stage1 80 s: BASE 19/135 (14.1%; enterX08 11) → d 9/158 (5.7%, enterX08 3,
  pairX05 3). Co-op (p2=seraphine) 60 s: BASE 33/203 (16.3%) → d 12/192 (6.3%). Contact-frame spc5 w (40 s): crowd
  pairX08 0/60 (minPairX 0.86!), coop 14/124 (11%) (was 18%/21% critic r5). 0 page/console err. NEXT bal + captures.
- S5: bal c (40 s per hero-min hits/dmg): crowd 13.5/67.5 · knight 6/69 [8,4,46] · coop 12.8/68.9 → threat intact.
  Capture r5/wave (stage1 bot, warm 19 s, 60f×66ms; 2x 'spawn stalled: marauder' = LevelDirector watchdog under the
  manual clock → 5 marauders arrive at once). Viewed (views 1): no blob — distinct x lanes, but a same-depth conga
  line. Added depth lane to entryLane (entrants with a neighbour < 0.9 m z within 2.6 m x fan out across the band).
  e80/coope probes identical to d (depth rule only fires on burst arrivals). Recapturing r5/wave.
- S6: BUG found via dump (scratchpad/wavedump.mjs): entryLane ran in fsm enter() BEFORE world.add (spawnEnemy awaits
  the brain) → a wave spawned together never saw its mates. Moved to the first 'enter' update tick (t._laned).
  Seeds (stage1 60 s pairX08/frames2): s7 base 24/147 → f 2/86 · s23 32/170 → 12/111 · default 80 s f 18/152.
  Coop is noisy: default base 33/203 → f 19/131; s7 base 7/139 → f 18/131 (contact-phase pairs, not entries).
  r5/wave recapture (views 3): arrival formation staggered in depth, but group still bunches walking in (tiles 7-8).
  g: director.columnAhead tail rule for approach (far) + circle walkers (0.45-0.5x speed behind an ally in column).
- S7: g pooled 3 seeds × 60 s (s7/s23/s41) wave pairX08: SOLO base 71/379 (18.7%) → g 37/420 (8.8%), pairX05 6.9→4.5%;
  COOP base 29/440 (6.6%, incl. 15 entry-fused frames s23) → g 28/433 (6.5%, enterX08 0). Contact spc g: crowd 8/57
  (14%) coop 13/120 (11%) (critic r5 18%/21%). bal g: crowd 7.5/61.5 · knight 7.5/84 [8,5,56] · coop 11.3/62.2 → intact.
  NEXT: final r5/wave capture + progress.
- S8: r5/wave capture after g identical in tiles 7-8 (views 4): arrivals still overlap at the right frame edge because
  the camera is PERSPECTIVE (cam z 13.8, fov 32): at 6 m off-centre a body 2 m deeper sits 0.76 m nearer centre on
  screen. h: director.sx(x,z) = perspective-true screen x (m on z=0 plane) used by separate() x-lane, steer x-lane +
  hero column, laneFree, reeling, entryLane, entryHold, columnAhead. ai_wave adds pairS08/pairS05 (projected).
  Running 3 seeds h/base/coop → tasks b5mkp1r96.output.
- S9: h (perspective lanes) hurt: entrants on fixed enter lines walked through engaged foes' columns (pairS08 pooled
  17%). i: generic walk-ins (entryLane sets t.lane) hand over to the lane-aware brain once 1.3 m inside the frame.
  i solo pairS08 (projected!) s7 7/75 · s23 5/176 · s41 16/166 = 6.7% pooled (AI_NOENTRY base ~22%). Next coop+bal+capture.
- R5b FINAL: i coop pairS08 s7 9/116 · s23 2/76 · s41 0/111 = 3.6% pooled; solo 6.7% pooled (projected screen x, all
  on-screen standing foes, every 6 ticks). bal i: crowd 12/75.5 · knight(60 s) 6/69 [15,6] · coop 13.5/78.6 → intact.
  Capture r5/wave (stage1 bot warm 19 s, 60f×66ms sheet+mp4, 0 page err; console = 2x LevelDirector 'spawn stalled'
  watchdog under the manual clock, not mine): the burst of 4 marauders fans out into a staggered depth formation with
  own screen lanes (views 5); residual: 2 bodies touch at the right edge in tiles 9-12 while the bot hero idles left.
  Progress → building done, shot r5/wave/sheet.png clip r5/wave/clip.mp4. No servers started; all probes exited.

## CRITIC r5b (2026-09-28)
- S1: queued fresh captures on shared :5190 → progress/shots/enemies-ai/critic-r5b/ (qE: brawl warm 19 s, crowd, coop
  60f×33ms sheet+mp4, wave_s41 60 s; qF: viper, spc_crowd/coop 40 s, bal crowd/knight/coop 40 s). Runners in session scratchpad qE.sh/qF.sh.
- S2: brawl (stage1 bot warm 19 s, 60f×33ms) done: 0 page err; console 2x '[KCA:level.spawn] spawn stalled: marauder' again. Wave only arrives at right edge in last tiles (3 pale marauders). Queued brawl2 (warm 21 s, step 66). Views 2.
- S3: crowd capture 0 page/console err; spc_crowd 40 s: contacts 52, pairX08 8 (15%), pairX06 7, heroX06 2 (4%), minPair 1.16, under1 0, bothSides3 7/9, max 2/swing. Viewed crowd sheet + blind (frame_0030, progress/compare/enemies-ai-r5b) — judged A 9 (bold, clear), B 5 (5-body knot, small washed figures, hero not findable in 1 s), C 7 (GA-clear spacing). Views 4.
- S4: key: ours = B → ours BELOW SoR4 (9) and BELOW GA (7). crop crowd/crop_knot.png: skeleton stands exactly in front of the viper on the same screen column (viper hidden but for green limbs), both on the hero's right; figures flat pale. Views 5.
- S5: all queues done, all 0 page err (brawl/brawl2 console: 2x LevelDirector 'spawn stalled: marauder' each). spc_coop 40 s: contacts 129, pairX08 13 (10%), heroX06 16 (12%), bothSides3 0/2, max 3/swing. wave_s41 60 s: pairS08 16/166 (9.6%, reproduces builder), raw pairX08 44/166, enterX08 9. bal 40 s per hero-min hits/dmg: crowd 10.5/84.6 [knight 5/3/35, skel 4/3/17, maraud 2/1/4.4, viper 0 attacks] · knight 4.5/51 [11 att/3 hits, 8 blocks] · coop 13.5/75.5 [maraud 20/12/80, viper 9/5, skel 1/1].
- S6: brawl2 (warm 21 s, 60f×66ms, views 6): wave-1 marauders now enter in distinct screen lanes (r5 clump FIXED) but loiter ~6 m right of the idle bot hero for ~3 s; right pair touching in tiles 9-12. coop sheet (views 7): three separate knots, left 3-body overlap, all foes pale cream. Pressure probe (scratchpad crit_press.mjs, stage1 seed 41, 60 s → critic-r5b/press_s41/press.json): on-screen→first-attack latency per foe 0.7/4.3/8.3/5.5/12.7/4.3 s, 22% of standing on-screen samples are >4.2 m from a hero and not attacking (entry/column-follow slowdowns 0.3-0.45x suspected), no ≥2 s no-contact gaps.
- FINAL: FAIL avg 6.5 (craft 7, light 6, read 5, juice 7, brief 7, innov 7). Blind: ours below SoR4 and GA. GAP: contact-range screen-column stacking in the crowd (spc_crowd pairX08 15%/pairX06 13%; crop_knot skeleton hides viper). No processes left running.

## ROUND 6 (critic r5b GAP: contact-range screen-column stacking in crowd; spc_crowd pairX08 15%/pairX06 13%)
- R6 S1: progress building iter 6. Target: projected pairS08 < 5% in spc_crowd + spc_coop; no overlapping bodies in
  crowd sheet + stage-1 wave-entry sheet; keep bal numbers.
- R6 S2: ai_spacing.mjs gains pairS08/pairS06/minPairS/sCause/worstS (director.sx projected). Runner scratchpad/spc6.sh
  <tag> <ids> → progress/shots/enemies-ai/r6/spc_<tag>_<id>; wave6.sh → r6/wave_<tag>. BASE 40 s: crowd pairS08 3/51
  (6%) · coop 31/123 (25%; causes walk/attackT vs hitstun or another attackT at other depth = attackers' approach runs).
  a: director.pathBlocker(e,gx,gz) + kit clear-path gate (no token while run crosses a body's screen column; blocker
  waiting ally gets cooldown 6; give up gate after 150 ticks) + token walker holds when blocked (release after 50).
- R6 S3: 80 s runs (scratchpad/ab.sh <tag> [secs] runs crowd+coop in parallel; AI_R6OFF=1 = r5b behaviour).
  base80 crowd 19/106 (18%) coop 49/242 (20%). b (+WAITX 2.0: waiting goals ≥2 m sx from every hero, steer(…,waiting))
  crowd 18%. c (global lane pass rewritten in sx space: waiting goals relaxed vs each other, vs FIXED busy bodies
  (token holders/reeling/swingers) and heroes; director.unsx inverse) crowd 17.7% coop 10.7%. d (+order-preserving
  hand-out: k-th waiter from the left on screen takes k-th goal; may switch aiTarget in co-op) crowd 5/99 (5.1%)
  coop 36/253 (14.2%; hitstun/circle + walk/circle, walk/circle pairs). Scenario frames now try/catch (screenshot
  timeouts under load killed runs).
- R6 S4: e (1D packing in sx: merged forbidden bands round heroes (WAITX) + busy bodies (GAP), fwd/bwd pass) crowd
  5.8% coop 15.8% (backward pass snapped waiters ACROSS a hero band → 6 m wrap trips). f (hero bands never jumped;
  VIEWPAD 1.5 instead of 2.0 in kit+director) crowd 3.0% coop 12.5% (packing infeasible 76/232 in co-op). g (+overflow
  pass: full screen → outer waiters stand 0.6 m past the frame edge; kit clamp now vr±0.6) crowd 1/107 (0.9%!) coop
  28/200 (14%; now mostly hitstun pairs: knocked-back foes into attackers'/waiters' columns). h: separate() lets a
  walking token holder slide too when its partner is reeling, 0.06 m/tick.
- R6 S5: h80 crowd 10.2% coop 8.9% (noise ±5 pp even at 80 s). i (+circle walkers hold while their walk to a new
  waiting spot crosses a fighting body's column and the current spot is clean) i80 crowd 2/107 coop 11/219 · i80b crowd
  7/105 coop 14/232 → POOLED crowd 4.2% coop 5.5% pairS08. bal i (40 s per hero-min hits/dmg): crowd 10.5/68.6 ·
  knight 7.5/82.5 [10 att,5 hits] · coop 12.8/71.1 → intact. Runner bal6.sh <tag> <ids> → r6/bal_<tag>_<id>.
- R6 S6: wave probes (stage1 60 s, pairS08/frames2) i: s7 6/177 · s41 2/126 · s23 2/171 = 2.1% pooled (r5b 6.7%);
  coop s41 2/54. Captures r6/crowd (warm 9 s 60f×66ms, 0 err) + r6/wave (stage1 bot warm 19 s, 0 page err; console =
  LevelDirector 'spawn stalled' watchdog, not mine). Viewed both (views 2): crowd tiles 2-8 clean distinct lanes;
  tiles 10-12 3-4 bodies bunch at the right; wave entry staggered/readable, but 2 marauders fused at right in tiles 9-12
  (wave causeS = two token holders on the same flank at two depths). j: director.columnMate(e,t) (other-depth body in
  my screen column nearer the hero) → no token request + token walker gives the turn back.
- R6 S7: j80 crowd 17/116 (14.7%; burst of waiters whose goals sit across the hero) coop 8/210 · j80b crowd 2/109
  coop 13/194. k (waiter cross cost 2.2→5) k80 crowd 11/97 coop 14/210 · k80b crowd 9/109 coop 30/185 (packing
  infeasible 78/185) → REVERTED (director.crossCost A/B hook left, default 2.2). Run-to-run noise ±6 pp at 80 s.
- R6 S8: l (permutation vetoed when it sends more waiters across a hero than own goals) l80 crowd 20/100 coop 23/215 ·
  l80b 5/112 · 31/240 (worse?). FOUND noise source: scenario respawns used Math.random → now seeded (AI_SEED, default
  12345): two parallel runs identical. AI_FLAGS='{json}' env sets director A/B hooks (permAlways, noOrder,
  crossCost, waitX, noPathGate). scratchpad/ms.sh <tag> = 3 seeds (11/22/33) × crowd+coop × 60 s pooled pairS08.
- R6 S9: seeded 3-seed × 60 s: l crowd 6/240 (2.5%) coop 33/487 (6.8%) · j (permAlways) crowd 4.3% coop 10.2% → keep l.
  m (retreat steer waiting=true) crowd 11.6% coop 9.7% → reverted. mw (waitX 2.4) crowd 6.8% coop 5.7%. NB the sim is
  chaotic: per-seed spread 1/86..14/89, so ±3 pp config differences are not significant. Final = l. Running 3 more
  seeds (44/55/66) of l for the final pooled number.
- R6 S10: l on seeds 44/55/66: crowd 12/230 coop 39/513 → l 6-seed pooled crowd 18/470 (3.8%) coop 72/1000 (7.2%);
  coop causes nearly all include a WALKING waiter (walk/circle + walk/circle|attack|hitstun). n: pathBlocker looks
  ahead 0.4 s on the other body's velocity (director.pathLook) + circle walkers hold for ANY body in their path incl.
  other waiters (director.holdAll=false to A/B) → seeds 11/22/33 crowd 14/206 (6.8%) coop 13/496 (2.6%).
- R6 S11: n seeds 44/55/66 crowd 5/250 coop 8/454 → n 6-seed POOLED crowd 19/456 (4.2%) coop 21/950 (2.2%) pairS08
  (projected, contact frames) = TARGET MET (critic r5b 15%/10% world-x; r6 base80 18%/20%). bal n (40 s per
  hero-min hits/dmg): crowd 12/79.1 · knight 6/67.5 · coop 13.5/63.9 → intact. Next: wave probes + captures + progress.
- R6 S12: wave probes n (stage1 60 s pairS08/frames2): s7 15/158 · s41 10/174 · s23 9/121 = 7.5% (i was 2.1%!) ·
  coop s41 10/144. Regression → A/B via ai_wave AI_FLAGS + scratchpad/wv.sh <tag> (3 seeds solo): noOrder vs
  holdAll:false+pathLook:0.
- R6 S13: wave A/B (3 seeds): noOrder 12.4% · holdAll:false+pathLook:0 3.3% · holdAll:false 8.5% · pathLook:0 7.3%
  (chaotic; single seeds 2/76..24/127). o: a waiter holding its spot (e.aiHold) counts as a FIXED body in the lane
  pass (others pack round it; director.noHoldFix A/B). Running wv o + ms o.
- R6 S14: o wave 47/421 (11.2%) but contacts crowd 8/222 (3.6%) coop 15/433 (3.5%). Stage bot keeps walking → waiters
  held forever on stale spots. p: waiter hold capped (director.holdMax 45 ticks, then 60 ticks free walk).
- R6 S15: p wave identical to o on s7/s41 (hold not the wave cause); p coop s33 78/177 → hold cap REVERTED (holdMax
  default Infinity). Current = o. Checking wave o vs nh on new seeds 5/13/29 (scratchpad/wv2.sh, SA/SB/SC env).
- R6 S16: wave seeds 5/13/29: o 27/267 (10.1%, s5 capture missing) · nh 41/492 (8.3%) · i-equivalent flags
  (permAlways+noColMate+noHoldFix+holdAll:false+pathLook:0) 47/447 (10.5%) → the all-foe stage metric is ~8-10% for
  every r6 variant; i's 2.1% on 7/41/23 was seed luck. Not a regression. FINAL CONFIG = o. Captures next.
- R6 S17: final captures o: r6/crowd, r6/coop, r6/wave (0 page err). Views 5: crowd lanes distinct in most tiles; wave
  sheet unchanged vs before (entrants still in 'enter'). Dump (scratchpad/wdump6.mjs → r6/wdump): wave-1 marauders
  enter at one x (15.3-15.9, 4 depths → sx 1 m apart) and 2 waiters HOLD ('H') ~11 m from the idle bot hero because
  another walker blocks their path (holdAll) = critic loiter. q: waiters only hold within ring+1.6 m of their hero
  (director.holdNear). Running ms q + wv2 q.
- R6 S18: q (hold only near) ms crowd 9.7% coop 16.7% wave 8.1% → reverted: far holds are what keep respawns/arrivals
  from walking through columns. r: far-from-fight holds (adx > ring+1.6) capped at director.holdFar 90 ticks, then
  60 free ticks; near holds unlimited.
- R6 S19: r (far-hold cap 90) crowd 5.7% coop 6.8% wave 9.6% → default holdFar = Infinity (= config o). bal o (40 s
  per hero-min hits/dmg): crowd 9/71.6 · knight 7.5/82.5 [9 att, 5 hits] · coop 12/55.4 → intact. Viewed r6/coop sheet
  (views 6): tiles 5-12 distinct screen lanes, no multi-body knot.
- R6 FINAL (config o): projected contact pairS08 crowd 4.2% / coop 2.2% (n, 6 seeds × 60 s; o recheck 3 seeds 3.6% /
  3.5%) — TARGET <5% MET (critic r5b world-x 15%/10%, r6 base80 18%/20%). Stage-1 all-foe wave metric ~8-10% for every
  r6 variant incl. i-equivalent on fresh seeds (seed-luck earlier 2.1%). Residual: wave-1 marauders still enter at one
  world x at 4 depths (sx ~1 m apart, weapons touch) + far waiters hold (loiter) while a walker blocks their path.
  Progress → critic iter 6 (shots r6/crowd|coop|wave sheet + clips). All my processes exited; no servers started.

## CRITIC r6 (2026-09-28)
- S1: queued fresh captures on shared :5190 → progress/shots/enemies-ai/critic-r6/ (qA: brawl stage1 bot warm 19 s, crowd warm 9 s, coop warm 6 s, 60f×33ms sheet+mp4; qB: spc_crowd/spc_coop 40 s, bal crowd/knight/coop 40 s). Runners in critic session scratchpad qA.sh/qB.sh.
- S2: brawl (0 page err; console 2x LevelDirector 'spawn stalled: marauder' again), crowd 0 err. spc_crowd 40 s: contacts 50, pairS08 2 (4%), pairS06 0, minPairS 0.66, pairX08 13 (26% world-x), bothSides3 5/6. spc_coop: contacts 91, pairS08 1 (1.1%), minPairS 0.44. bal 40 s per hero-min hits/dmg: crowd 12/95.6 [knight 6 att/4 hits/45, viper 4/3/11, maraud 3/1/7.7, skel 1/0/0 — only 14 attack starts by the crowd in 40 s] · knight 6/66 [9 att, 11 blocks] · coop 11.3/56.8 [maraud 16/9, viper 9/5, skel 4/1]. All 0 err.
- S3: viewed crowd sheet (views 1): foes spread across screen lanes in most tiles, but the crowd stands as ONE single-file line on one depth band (no surround depth); hero knocked down tiles 5-10; 2 marauders overlap centre tiles 9-12. Blind (progress/compare/enemies-ai-r6, crowd frame_0050) written BEFORE key: A 9 (huge bold figures + VFX, instant focal point), B 7 (big clean sprites, 3 well-spaced bodies), C 5.5 (rich lit 3D village, but 8 small pale figures in a single-file conga line, hero not findable in 1 s, 2 orange bodies overlapping centre). Views 2.
- S4: key → ours = C, BELOW SoR4 (9) and BELOW GA (7). brawl sheet (warm 19 s, 60f×33ms, views 3): hero walks left chasing the thief to the frame's left edge while wave-1 marauders appear at the far right edge (tiles 9-12); tile 12 two pale marauders at the right edge overlap. Queued brawl2 (warm 21.5 s, 60f×66ms) for the brawl itself.
- S5: brawl2 (warm 21.5 s, 60f×66ms ≈ 4 s, 0 page err; console 6x LevelDirector 'spawn stalled: marauder'; views 4): wave-1 marauders (4-5) walk in from the right edge as a lockstep pack, same pose/speed; crop brawl2/crop_wave.png: orange marauder fully in front of a yellow one (fused), while the bot hero stands ~9 m away at the left edge — NO engagement across the whole 4 s. coop sheet (views 6): centre fights in clean lanes; left 3-body overlap round the purple hero tiles 9-12; foes pale cream under fire grade.
- FINAL: FAIL avg 6.67 (craft 7, light 6, read 6, juice 7, brief 7, innov 7). read +1 vs r5b: crowd sheet lanes now distinct (no 5-body knot), spc pairS08 4%/1.1%. Blind below SoR4 and GA. GAP: stage-1 wave-1 enters as a lockstep pack at the right edge (2 marauders fused in brawl2/crop_wave.png) and does not engage the hero for ~4 s (hero ~9 m away). No processes left running.

## R7 (2026-09-28) — wave arrivals (critic r6 gap: lockstep pack at the edge, no engagement for 4 s)
- S1: cause (probe tools/scenarios/ai_entry.mjs, new: per-foe on-screen tick → own first attack; per-wave first
  fighter on screen → first attack by that wave; AI_WIN timeline): under the manual clock the asset loader releases
  spawns of one wave on the SAME tick (level delays 40/90 ticks lost) → pair walks in side by side at the same speed/
  phase; then circles and HOLDS ('H') ~10 m out while the hero fights the thief → baseline e0 wave lat 1.43/5.92 s.
- S1 build: director.entryLane r7 = (a) VANGUARD: first meleeBrain arrival while nobody is on its hero
  (director.engagedOn(t)) → e.vanguard, runs in (spMul 1.45, run clip), hands to the brain at 0.5 m inside the frame;
  if the hero stands at the far end (far > 8 m and near < far/2) it enters from the hero's side (stats.entryFlip,
  director.noFlip A/B); brain: token at once, no pathShut/columnMate/yield/queue/frontFoe/hold/reeling/feint gates,
  moveTo 1.85 (run) until the first swing (or 4 s). director.noVanguard A/B. (b) per-side arrival QUEUE: others
  wait off-screen (t.delay) 34–56 ticks after the previous arrival, own speed ×0.86–1.10 (+animator speed), fresh gait
  phase. (c) Enemy.js: phase(e) startAt on idle/walk/run/enter plays; walk cadence ±6 % per actor; 45 % of
  non-vanguard arrivals plant + taunt (26–44 ticks) before joining the ring; enter exit resets animator speed.
- S1 probe e2 (60 s): wave lats 0.58 / 0.08 / 3.1 / 2.62 / 0.32 s (the 3.1/2.6 are reinforcements arriving while a
  foe is already on the hero = no vanguard by design). First entrant 0.58 s (target ≤ 1.5). 0 page errors.
- S2: ms r7a (3 seeds × 60 s) crowd 7/222 (3.2%) coop 4/413 (1.0%) pairS08; bal r7a crowd 6/56.1 · knight 6/66 ·
  coop 14.3/60.9 → intact. Captures r7/brawl2 (warm 21.5 s) + r7/wave2: tiles 7-12 vanguard walks in and swings (tile
  11), right-side waiters 3 distinct bodies, different gait phases (views 3; r7/brawl2/crop_r.png).
- S3 fixes: (a) queued entrants stay OUTSIDE the frame while they wait (camera scroll had left a 'statue' at the
  edge that the next entrant walked through); (b) vanguard promotion: if a laned fighter is already walking in on
  this side it becomes the vanguard instead of a newcomer behind it; (c) engagedOn counts fighters only (a thief near
  the hero blocked the vanguard); (d) fresh arrivals (< 4 s since enter, adx > ring+1.6) skip the far clear-path hold
  (walk to their ring instead of parking at the edge; director.noFreshWalk A/B). ai_entry timeline shows V (vanguard)
  and [delay0, delay, spMul]. Probes e6/e7 (brann+gorrim 60 s): FIRST wave lat 0.58–0.62 s every run; later waves
  0.25–0.6 s when the hero is free, 2–4 s only when the hero is mid-magic / runs off after another foe.
- R7 FINAL: ms r7b (3 seeds × 60 s) crowd 6/212 (2.8%) coop 15/417 (3.6%) pairS08 (<5% kept); stage-1 wave metric
  wv r7b 29/427 (6.8%, r6 8-10%); bal r7b crowd 10.5/78 · coop 14.3/71.8 (knight r7a 6/66) → intact. First-entrant
  on-screen→attack 0.58–0.62 s (ai_entry, 4 runs; target ≤1.5). Final capture r7/brawl2 (warm 21.5 s, 60f×66ms,
  0 page err; console = level 'spawn stalled' watchdog, level-owned): tiles 7-12 no fused bodies, attack start tile
  11, right waiters 3 distinct bodies with different gait phases. Progress → critic iter 7. Views 4. No processes left.

## CRITIC r7 (2026-09-28)
- S1: queued fresh captures on shared :5190 → progress/shots/enemies-ai/critic-r7/ (qA: brawl stage1 bot warm 21.5 s 60f×33ms, brawl2 60f×66ms, crowd warm 9 s, coop warm 6 s, sheet+mp4; qB: ai_entry 60 s, spc_crowd/spc_coop 40 s, bal crowd/knight/coop 40 s). Runners in critic session scratchpad qA.sh/qB.sh.
- S2: all queues done, 0 page err everywhere (brawl/brawl2 console: LevelDirector 'spawn stalled: marauder', level-owned). ai_entry 60 s: wave lats 0.58/0.58/2.37/0.25 s (first 0.58) but SECOND foe of each wave 4.3/9.4/4.6 s. spc_crowd 40 s: pairS08 2/50 (4%), minPairS 0.66, pairX08 13; spc_coop pairS08 1/85, minPairS 0.76. bal per hero-min hits/dmg: crowd 6/50.6 (crowd made only 12 attack starts in 40 s: maraud 3, knight 4, skel 4, viper 1) · knight 7.5/82.5 · coop 14.3/71.
- S3: viewed brawl2 sheet (views 1): vanguard marauder runs in and swings at the hero by tiles 9-12 (r6 gap addressed), but the other 4 wave foes stand as a single horizontal line on the SAME depth band at right, spectating. crowd sheet (views 2): again a single-file line across one depth band; two orange marauders overlap centre tiles 11-12. Blind (progress/compare/enemies-ai-r7, crowd frame_0050) written BEFORE key: A 7 (GA: few big figures, clear focal pair), B 9 (SoR4: bold figures, huge VFX, instant focal point), C 5.5 (lit burning village, but 9 small figures in a one-depth conga line, hero not findable in 1 s, 2 orange bodies touching centre).

## CRITIC r7 re-run (2026-09-30) — FAIL 6.25
- Fresh captures progress/shots/enemies-ai/critic-r7b/ (entry warm .5 s, brawl warm 21.5 s, crowd, coop: 60f×33ms sheet+mp4; ai_entry 60 s; spc_crowd/spc_coop/bal_crowd/bal_coop 40 s). 0 page errors; brawl console 2× LevelDirector 'spawn stalled: marauder'.
- ai_entry: first-entrant lat 0.58 s; wave lats 0.58/0.58/2.37/0.25; SECOND foe of each wave 4.32/9.40/4.60 s (spectates). spc_crowd pairS08 2/50 minPairS .66 pairX08 13; spc_coop pairS08 4/99 minPair .71. bal crowd 7.5 hits/44.6 dmg per hero-min (16 attack starts in 40 s), coop 15.8/76 per hero-min.
- Blind progress/compare/enemies-ai-r7b (crowd frame_0030): ours (B) 5.5 ranked below GA 6.5, SoR4 9, TMNT 8.5.
- GAP: crowd/coop collapse onto one depth band (single screen row) → conga line, same-colour fusing, hero not findable in 1 s. Spread ring slots across walkable depth.

## ROUND 8 (critic r7b GAP: crowd/coop collapse onto ONE screen row; secondary: 2nd foe of a wave spectates, threat low, level.spawn stalled)
- R8 S1: progress building iter 8. Models: builder Sonnet 5.5 xHigh (critic Opus). New scenario tools/scenarios/ai_depth.mjs
  (projects foe FEET to screen px, reports spreadPx mean/p10, distinct rows, oneRow = all foes within 60 px, spread150,
  heroRow = foes in the hero's row, fused). Runner scratchpad dep8.sh <tag> <ids> → progress/shots/enemies-ai/r8/dep_<tag>_<id>.
  BASELINE 40 s (r7 code): crowd spreadPx mean 63 (p10 44) oneRow 44% spread150 0% rows 1.1 heroRow 4.4 fused 20% ·
  coop spreadPx 44, oneRow 93%. Old SLOTS dz were ±0.4..1.2 m → the whole crowd within ~2 m of depth.
- R8 S1 build: (a) CrowdDirector SLOTS now carry row 'm' (hero row: strike slots) / 'a' / 'b' (waiting rows) and rows(h)
  resolves them per hero: ROW_GAP 2.3 m toward/away from the camera (both sides when the band has room, both on the roomy
  side at a band edge, slewed 0.4 m per assign) → e.aiSlot.dz is now the resolved offset. assign(): rowBal 1.7 per waiter
  already on a row (+1.2 for waiting on 'm') spreads waiters over the rows; the order-preserving lane hand-out runs PER ROW.
  (b) kit circle drift 0.55→0.3, orbit 0.35→0.2 (foes keep to their row). (c) entryLane depth lane: neighbours within 4.5 m
  x / 1.9 m z fan out over the rows (was 2.6 / 0.9). (d) attackSide yield window |dz| < 3.0 (was 2.2).
  (e) instrumentation e.aiWhy (kit) + ai_entry timeline column: why a foe that wants to attack isn't yet.
- R8 wave probe base (ent_base, 14 s, stage1 bot): 2nd marauder: enters 6.03 s (queue delay 53 ticks), plants+taunts
  (pause), circle with cooldown 'cd', token at 7.75 s, walks ~3 m, knocked down by its own thrown partner at 9.0 s → attack 10.35 s.
- R8 S2 (rows tuned, probes at --size 800x450: 5 min instead of 8+): px/m of depth is only ~31 px (900 px viewport) → whole band
  (4.7 m) ≈ 150 px max. rows(h) now = ABSOLUTE band-edge rows (a = zMax-0.25 front, b = zMin+0.25 back; hero-hugging-edge
  layouts put both rows on the roomy side, hysteresis, slew 0.4 m/assign); slot stores dz + absolute z (kit reads slot.z);
  ZVIS 3.4→2.5 (bodies on other rows are separate silhouettes; far waiters were holding behind fighters 3 m away in depth);
  row stickiness 1.8 (each row change = a 2–4 m walk), rowMid 2.5, rowBal 1.7. WING (director.entryLane): 2nd arrival
  while the vanguard fights and a token is free → also a vanguard-style rush (token now, run, no taunt) from the OPPOSITE
  edge when the hero is < 12 m from it (stats.wings / wingFlip). LevelDirector watchdog wall-clock fix + preloadEnemy
  GLB warm (see CHANGELOG_SHARED). ai_depth results (feet-row spread px / oneRow / rows): crowd base 63/44%/1.1 → e 109/16%/1.7
  (spread150 10%) · coop base 44/93% → e 84/9%. Series shows 140–160 px (= the whole band) while 5–7 foes are engaged.
- R8 S3: ELITE 1.5→1.8 (skeleton / viper / elite marauders no longer share ONE elite slot: crowd skeleton 2 attacks → 3-5, viper
  1 → 5-7); normal strikeGap 96→84, dmgPerMin 60→52 (threatCap 3.5 measured hot → back to 3); twin cost 2.2 (two foes of the
  same type+tier avoid the same side|row cell); vanguard/wing swing on the halved strike gap and stay committed while the hero
  is down (they close in, stand over him, swing when he can act; kit c.heroBusy hold). WING generalised: any arrival while
  someone fights the hero and a token is free (not only right after the vanguard).
  RESULTS (40 s, 800x450): ai_depth crowd base 63 px/44% oneRow → g 105/10% (seed 777: 85/22%) · coop base 44/93% → g 100/4%.
  Second foe of a wave on-screen→attack: base 4.3 / 9.4 / 4.6 s → 2.2 / 2.33 s (ent_f; hero-down waits are fair). First
  entrant 0.23-0.72 s. spc b: crowd pairS08 2/51 (3.9%) coop 2/113 (1.8%) (spacing kept). bal (per hero-min hits/dmg):
  crowd 12/55-83 (13-16 attack starts), coop 13.5/62-79 (30 starts) — noise ±12 dmg run to run.
  Viewed r8/crowd sheet (views 3): foes in 3 depth bands (skeletons front-left, viper front-right, knight/marauders mid, a foe
  far back), no conga line; hero still not obvious (art).
- R8 blind re-test (progress/compare/enemies-ai-r8, crowd frame_0030 vs GA forest-2p / SoR4 crowd / TMNT 6p), verdict written BEFORE the key:
  A 9 (bold figures + huge VFX, instant focal point), B 8.5 (busy but the hero is found), C 6.5-7 (clear 2v2), D(ours) 6 — foes now
  stagger over 2-3 depth bands (skeletons front-left, knight/orange mid, viper front-right) instead of one line, but the figures
  are small, the group is compact and the hero is still not findable in 1 s (art/scale, not AI). Views used 5.
- R8 FINAL (config: rows + wing + ELITE 1.8 + twin 2.2 + normal gap 88 / dmgPerMin 46, co-op gap ×1.2): 
  ai_depth (feet-row spread px @900 px tall, oneRow = all foes within 60 px): crowd base 63 / 44% / rows 1.1 → 101-105 / 8-10% / 1.85
  (seed 777: 85 / 22%) · coop base 44 / 93% → 83-100 / 4-25% (chaotic ±15). spc c (contact frames): crowd pairS08 2/51 (3.9%),
  coop 2/100 (2.0%), under1 0, maxSwing 2-3 → r6/r7 spacing kept. ai_entry (stage 1 bot 60 s): first entrant 0.17-0.62 s,
  SECOND foe of a wave 2.20 / 2.33 / 2.33 s (was 4.32 / 9.40 / 4.60), one 4.57 s case (hero busy). bal 40 s per hero-min: crowd
  (3 runs) 9/48.6 · 12/51.6 · 12/64.5 → 11 hits / 55 dmg (critic r7b 7.5/44.6), 14-16 attack starts (skeletons 1-4, vipers 4-9);
  coop (3 runs) 8.3/51 · 10.5/63 · 12.8/68 → 10.5 / 61 (critic 15.8/76); knight 6/66 (c). Smoke: every ai showcase id 0 errors.
  capture r8/wave (stage1 bot warm 21.5 s): consoleErrors [] (no 'spawn stalled' — LevelDirector watchdog is wall-clock aware now),
  second marauder closes in from the opposite edge and joins the brawl. Progress → critic iter 8 (shot r8/crowd/sheet.png,
  clip r8/crowd/clip.mp4; also r8/coop, r8/wave). Views used 7. Remaining gap (art / camera, not AI): figures are small, hero still not
  findable in 1 s in the crowd showcase; same-colour marauders now avoid the same side|row cell (twin cost) but tier palettes are pale.

## CRITIC r8 (2026-09-30) — FAIL 6.67
- Fresh captures progress/shots/enemies-ai/critic-r8/ (entry, brawl, crowd, coop 60f×33ms sheet+mp4; entry_probe 60 s; spc/bal/dep crowd+coop 40 s). 0 page/console errors everywhere (no 'spawn stalled').
- ai_entry: first entrant 0.17-0.62 s; SECOND foe 2.20/2.33/2.33 s (r7b 4.3/9.4/4.6) — fixed. spc_crowd pairS08 1/52 minPairS .63; spc_coop pairS08 6/87, pairS06 2, minPairS 0.11 (worse). ai_depth crowd 119 px/oneRow 9.6%/rows 2.19 (good); coop 78 px/oneRow 26.8%/rows 1.54 (still one band). bal crowd 10.5 hits/57 dmg per hero-min but only 12 attack starts (knight 1, skeleton 1); coop 10.5/65 (marauder 18 of 26 starts).
- Blind progress/compare/enemies-ai-r8c (crowd frame_0030 vs SoR4 night-bridge, Towerborne spin, RoDA tavern): ours (C) 6 below SoR4 9, Towerborne 8, RoDA 7.
- GAP: co-op depth collapse (see progress page).

## Wave C1 r9 (2026-10-20, Claude Opus successor; Gemini agent hit quota before any change)
Gap (critic r8): co-op collapses onto one depth band (dep coop 78 px / oneRow 27 % / rows 1.54), waiters parked at the frame edge.
### What changed (src/ai/CrowdDirector.js, src/ai/_kit.js; every piece has an A/B flag on game.ai.director)
- SHARED FREE ROWS `freeRows()` (flag `rowsV8` restores r8): the two waiting rows are the depths farthest from EVERY hero row
  (max-min over the band, 0.1 m grid); if nothing clears all hero rows by 1.6 m (co-op heroes spanning the band) both rows go to the
  band edges (an edge row never bridges two bands); hysteresis keeps current rows while they clear the heroes within 0.6 m of the new
  picks (`noRowKeep`); slew 0.4 m/assign. Instrumented: in co-op 91–97 % of samples had a waiting row < 1.5 m from the OTHER hero's row.
- Row balance counts waiters of BOTH heroes near a row's depth (`noGlobalRows`); a waiter's depth walk in the slot cost ×0.6 (was ×1.3,
  `rowZW`) so the free row 4 m away is reachable.
- DEPTH-AWARE LANE PACKING (`noDepthPack`): one screen-x packing per depth group (rows ≥ ZVIS apart); the full-screen fallback pad is
  +1.0 m INSIDE the frame (was −0.6 m = off-screen), final clamp 1.0 m inside; a waiter whose own side of a hero band has no room in the
  frame waits on the other side (hero near the frame edge — critic's "waiters parked at the left frame edge").
- Kit (`v8Kit`, finer `v8Walk` / `v8Clamp` / `noOutWalk` / `noRowRush` / `noHoldZ` / `outDelay` / `outSpeed`): waiting goal clamped 1.0 m
  inside the frame; a waiter off-frame never holds on the clear-path gate (it walks in at 1.35); held waiters still step in depth onto
  their row; off-row waiters walk 1.0; steer() keeps waiters on their row (z push ×0.35, `v8Steer`).
- tools/scenarios/ai_depth.mjs: + waiters (screen x of every standing waiter incl. off-screen; out / edge / parkedOut / why), perHero,
  onScreen composition, rowAdh (row discipline, rowHeroGap), snaps every 100 ticks.
### Commands
- depth / spacing / balance (800x450 probes; py normalised to 900):
  `AI_SECONDS=40 AI_SEED=<s> AI_NOSHOT=1 AI_FLAGS='<json>' node tools/capture.mjs --url "/?mode=showcase&what=ai&id=<coop|crowd>" --size 800x450 --scenario tools/scenarios/ai_<depth|spacing|balance>.mjs --out progress/shots/enemies-ai/c1r9/<scen>_<tag>_<seed>_<id>`
  r8 control = `AI_FLAGS='{"rowsV8":true,"noDepthPack":true,"noGlobalRows":true,"v8Kit":true}'` (runs at the same time as the new code:
  other teams' anim/magic/stage edits moved the baseline during the wave — r8 code at 17:55 measured crowd 119/9.6 %/2.19, the same
  flags 1 h later 94.5/13.9 %/1.59).
- entry: `AI_SECONDS=60 node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&bot=1" --size 800x450 --scenario tools/scenarios/ai_entry.mjs --out progress/shots/enemies-ai/c1r9/entry_<new|r8>`
- evidence (1600x900): `node tools/capture.mjs --url "/?mode=showcase&what=ai&id=coop" --warm 8000 --frames 60 --step 33 --sheet --mp4 --keep-frames --out progress/shots/enemies-ai/c1r9/coop`
  (+ `tools/clipcheck.mjs` → freeze/spike/flash/blank 0); `--url "/?mode=showcase&what=ai&id=crowd&p2=seraphine"` same flags → c1r9/coop_crowd;
  `... id=crowd&p2=seraphine --warm 5000 --frames 12 --step 100 --sheet --keep-frames` → c1r9/coop_still; `... id=crowd --warm 9000` → c1r9/crowd_still/shot.png.
### Results
| probe | r8 (same-time control) | C1 r9 final |
|---|---|---|
| depth coop spread / oneRow / rows | 88.0 px / 22.2 % / 1.65 (3 seeds) | 107 px / 9.4 % / 1.76 (2 seeds: 95/16.8 %/1.64, 119.5/2.0 %/1.88); pre-edge-flip 3 seeds 112/4 %/1.80, 80 s 3 seeds 107/2.1 %/1.70 |
| co-op waiters off-frame (all / parked) | 36 % / most held off-screen (hold 110 of 179 off samples) | 9–13 % / **0** (all walking back in after knockbacks) |
| depth crowd (solo) | 94.5 px / 13.9 % / 1.59 | 116 px / 4.4 % / 1.89 (seed 12345) |
| spacing coop pairS08 | 22/290 contact frames (7.6 %) | 28/206 (13.6 %) — WORSE (see below) |
| spacing crowd pairS08 | 0/117 | 8/85 (pre-edge-flip) — WORSE |
| balance crowd hits/dmg per hero-min | 12 / 51 | 12 / 61.5 (fair: target 6–16 / 20–70) |
| balance coop per hero-min | 9 / 45 | 11.3 / 52.7 (fair) |
| entry first entrant / wave lats | 0.62 s / .62 .33 3.18 never | 0.62 s / .62 4.45 .53 (4.45: bot's earth spell knocked both arrivals down 0.9 s after entry; partner thrown) |
- Spacing bisect (coop pairS08, 3 seeds each): all-new 34/320 · kit reverted (waiters may park off-screen) 5/260 · no depth packing 59/316 ·
  r8 rows 29/340 · v8Walk 8/306 BUT 27–32 % of waiter samples parked off-frame and coop oneRow 33–49 %. The r8 spacing number partly
  comes from keeping a third of the waiters off-screen (an off-screen body can't overlap anyone); depth packing itself helps spacing a lot.
- rows target ≥ 2.2 not met: in co-op the two bot heroes usually stand 1.5–3 m apart in depth on a ~4.7 m band, so a third band ≥ 1.5 m
  from both hero rows rarely exists; row discipline is ~45–60 % (waiters within 0.5 m of their row; the rest walking after knockbacks).
### Looked at (views)
- coop/sheet + frame_0045 (first build): two bands, hero 2 near the left edge with outer foes half cut off → edge-side flip added.
- coop/sheet (final): fewer edge-clipped bodies; later tiles 4–5 foes mostly mid-band; hero 2's column shared by the iron marauder (frame 8).
- crowd_still/shot.png: 5 foes in frame on two bands (knight/violet/skeleton/viper back, rust marauder striking front); hero findable.
- coop_crowd + coop_still: ≤ 5 foes on screen at once (2P camera frames two far-apart heroes; foes get knocked out / killed) — the
  "≥ 6 foes on screen" still was NOT obtained. coop_crowd frame_0050: renderer glitch, left 84 % of the frame black for one frame
  (clipcheck flash at 1.65 s) → reported on the coord board (not AI).

## Wave C1 r10 (2026-10-20/21, Claude Opus — Combat, AI & Bosses)
Board r9 (Muse 6.5 / Astra 6.67 / Fable 6.17): foes fuse on co-op contact frames although no two stand < 1 m apart in the world
(they line up along the camera's view ray); co-op hero pinned at the frame edge with its fight piled on the outer, clipped side;
waiters half-clipped on the frame border; one marauder idle 12.9 s in view; thief interactions unproven.
### Diagnosis (new probe fields, see below)
- r9 waiters walked across their hero ~600–750 times per 60 s co-op run (hero walks past a waiter → it walked back through him).
- r9's depth-grouped packing shrank a hero's keep-out band to 1.2 m for waiters on far rows → waiter goals at 1.2–1.7 m, exactly where
  struck foes reel (1.0–2.2 m). Held waiters ("path blocked") stood wherever they were, incl. inside another hero's strike column.
- rig.visibleRange() is a flat estimate ~1 m too wide on the back rows: the AI thought waiters were in frame while their feet were
  off-screen. The co-op camera frames both bots (6–9 m apart in a 14.3 m frame), so each hero is often ~1 m from an edge.
- The contact probe counts every foe within ±4 m x / ±2 m depth of the hero: near a fight depth separation counts for nothing;
  away from it (and for the depth probe's |dy| < 55 px test) ≥ ~2 m of depth does separate two bodies.
### What changed (all r10 code has A/B flags on game.ai.director; r9 behaviour = `{"v9Pack":true,"v9Hold":true,"v9Cross":true,"v9Side":true,"v9View":true,"waitX":2.0}`)
- src/ai/CrowdDirector.js
  - SCREEN SLOT RESERVATION `place()` (replaces the waiting-lane packing; `v9Pack`): in perspective-true screen x, heroes reserve
    ±waitX, busy bodies (attackers, swingers, reeling foes where they will slide in 0.35 s / knocked-down foes 0.9 s, lying foes
    +0.8 m) reserve ±0.9 m. A reservation blocks a waiter if it is within DZ_SEP 2.2 m of depth of the waiter (now or at its row)
    OR both share one hero's contact box (BOX 4.3 × 2.1 m). Waiters (inner first) take the point of a free gap nearest their slot
    goal inside the frame (feet ≥ EDGE_IN 1.0 m inside), on their own side of every hero, with a cost for walking past bodies;
    if their row has no room, the other waiting row ("pick another row"). Runs every 5 ticks (heroes keep moving), not 15.
  - `freeSpot()` + kit: a waiter walks toward its goal only inside the gap between its nearest screen neighbours (bodies over the
    depth span it walks through; heroes as a soft band), steps clear sideways first when a neighbour closes in; the r6 "hold"
    is off (`v9Hold`).
  - No-cross: crossCost 2.2 → 9 in co-op; a passed waiter adopts the side it stands on (kit); going round = depth first, 2.5 m off
    the hero's row (`v9Cross`). Solo (`round()`, one hero): side changes allowed at crossCost 3.5 as a depth detour so the crowd
    splits over both flanks (waiters on the minority side 10 % → 34 %).
  - attackSide (`v9Side`): a foe the hero is hitting (reeling/blocking next to him) owns that flank; a hero whose outer strike spot
    is < 1 m inside the frame is fought from the inner flank (attacker goes round), else the attacker waits.
  - WAITX 2.0 → 3.2 (co-op), WAITX_SOLO 2.4 (A/B co-op contact pairs: 2.0/2.6/3.2/3.6 → 6.9/6.2/5.0/8.4 %).
- src/ai/_kit.js: viewRange() from the real camera projection of the floor at depth z (cached per tick; `v9View`); free walk,
  no-cross flip, depth-first detours. thief.js untouched (camp guard intact).
- tools/scenarios: ai_spacing (+pCat fused-pair categories, onset attribution "who moved into whom", pDet, geo, dstats),
  ai_depth (+fusedUp = standing foes only, fDet), ai_balance (+AI_FLAGS, AI_NOSHOT, AI_THIEF='10,30' drops a thief next to hero 1).
### Commands (800x450 probes, 60 s; dirs progress/shots/enemies-ai/c1r10/probe/)
- `AI_SECONDS=60 AI_SEED=<s> AI_NOSHOT=1 AI_FLAGS='<json|empty>' node tools/capture.mjs --url "/?mode=showcase&what=ai&id=<coop|crowd>" --size 800x450 --scenario tools/scenarios/ai_<spacing|depth>.mjs --out .../probe/<scen>_<tag>_<id>_<seed>`
  seeds 12345 7 99 2024 (+1 2 3 4 for the 8-seed spacing sets `spacing_s8_<tag>_coop_*`). Tags: r10d = final code, r10c = final
  co-op code (solo before the 2.4 m / round change), r9c = r9 behaviour via the flags above, same harness and time.
- balance: `AI_SECONDS=60 AI_NOSHOT=1 AI_THIEF=10,30 node tools/capture.mjs --url "/?mode=showcase&what=ai&id=<crowd|coop>" --size 800x450 --scenario tools/scenarios/ai_balance.mjs --out .../probe/balance_r10d_<id>`
- entry: `AI_SECONDS=60 node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&bot=1" --size 800x450 --scenario tools/scenarios/ai_entry.mjs --out .../probe/entry_r10d`
- evidence 1600x900: `--url "/?mode=showcase&what=ai&id=coop" --warm 8000 --frames 60 --step 33 --sheet --mp4 --keep-frames --out progress/shots/enemies-ai/c1r10/coop`
  (+ `id=crowd&p2=seraphine` same → c1r10/coop_crowd; `id=crowd&p2=seraphine --warm 5000 --frames 12 --step 100 --sheet --keep-frames` → c1r10/coop_still;
  `id=crowd --warm 9000` same → c1r10/crowd_still); `node tools/clipcheck.mjs` on coop + coop_crowd: freeze/spike/flash/blank 0/0/0/0 both.
  All captures: RTX 5070, pageErrors 0, consoleErrors 0.
- NOISE: the probes are not deterministic run to run (same code + seed: co-op pairS08 4.0 % vs 10.8 % on seed 12345). Single-seed
  numbers swing ±4 points; pooled numbers below are what to trust.
### Results
| probe (60 s) | r9 behaviour, same harness (r9c) | C1 r10 final |
|---|---|---|
| co-op contact pairs pairS08 | 8.3 % (113/1368, 8 seeds) | 6.8 % pooled (154/2251, 16 runs); seed 12345: 4.0 % (r10d) / 10.8 % (r10c run); seed 7: 3.8 / 2.9 / 3.8 % |
| co-op minPairS | 0.01 | 0.04–0.35 per run (min over all runs 0.04) — target 0.6 NOT met |
| co-op depth fused (all / standing only) | 25.7 % / 12.6 % | 18.4 / 11.7 % (r10d), 14.6 / 7.7 % (r10c); seed 12345 25 %, seed 7 16.3 % |
| co-op rows / per-hero rows / spread | 1.76 / 1.56 / 101 px | 1.62–1.78 / 1.61–1.68 / 97–106 px (per-hero target 2 NOT met) |
| co-op waiters off-frame / parkedOut / edge | 6.0 % / 0 / 10.1 % | 4.6–6.4 % / ≤ 1.1 % (walking) / 9–12 % |
| solo contact pairs / minPairS | (r9 board 40 s: n/a) | 2.3 % (6/262) / 0.47 (seeds 12345 1.5 %, 7 2.9 %) |
| solo depth fused (all / standing) | 28.2 % / 19.9 % | 15.0 % / 8.2 %; rows 1.69 → 1.85, spread 98 → 110 px, edge 5.1 → 3.5 %, off 1.5 % |
| balance per hero-min (hits / dmg) | board r9: 13.5 / 61.5 solo, 10.5 / 43 co-op | 11 / 64.5 solo, 10.5 / 51.9 co-op (target 6–16 / 20–70) |
| entry (stage 1 bot) first entrant / waves / worst visible idle before 1st swing | 0.62 s / .62 4.45 .53 / 12.9 s | 0.62 s / .62 .32 .63 (r10c: .62 .32 .17 .23) / 2.7 s |
| thief | 0 spills | co-op 6 spills (thief dropped next to the bots at 10 s / 30 s; frames balance_r10d_coop/thief*.png); solo 0 spills, 3 escapes |
- Bisect / A/B (co-op, 8 seeds unless noted): stand-off 2.0/2.6/3.2/3.6 → 6.9/6.2/5.0/8.4 %; lying-body pad 0.4/0.8/1.2 → 5.1/4.8/8.2 %
  with co-op fused 19.1/16.1/17.6 %; freeR 1.0 + laneGap 1.1 → 7.5 % (worse); solo going-round off / crossCost 2.6 / 3.5 → fused
  20.9 / 23.2 / 14.6 %, pairs 10.1 / 1.3 / 2.2 %.
- Remaining co-op fused contact pairs (r10d, 8 seeds): struck foe + moving waiter 26, waiter + waiter 18, attacker + struck foe 13 —
  transient (knockbacks into a waiter, waiters stepping clear), not parked overlaps.
### Looked at (views)
- coop/sheet + frame_0025: 9 bodies in distinct columns across the screen, fight in the middle; the first 3 tiles (spawn crush at
  t≈8 s) still show 4 bodies tight round Seraphine on the left.
- look1 (mid-round, before the frame-room rule): hero 2 pinned at the left edge with 3 foes on her clipped outer side, empty middle
  → frame-room attackSide added.
- crowd_still/frame_0007: hero right, viper striking, waiters on three depth bands (knight front, skeleton mid, 2 marauders back),
  all readable — but all on the hero's left; a skeleton/rust marauder pair partly overlaps in depth.
- coop_still (deterministic, same as r9 pack): Seraphine + her striking marauder share a column (hero–attacker, by design);
  right group skeleton / Brann / marauder separated. coop_crowd: 2–4 foes left on screen (KOs), separated, lying bodies.

## Wave C2 r1 (pre-commit fix, 2026-10-22, Claude Opus — Combat, AI & Bosses): ogre hurtbox vs the C1 r3 head
Problem: the standing hurtbox is `height × 0.95` (Actor.js). Ogre `height` 2.75 → hurtbox top 2.61 m, but since the C1 r3
head rebuild the crown sits at ~3.05 m+ — jump attacks / magic visibly crossed the head without a hit. The Brute Brothers
had the same gap (gor 2.95 vs ~3.3, mog 2.85 vs ~3.12).
How `height` is used (why it was NOT just raised): GLBs are never scaled from it (AssetLoader only applies manifest
`scale`; `height` sizes the placeholder rig only; `_Boss.js` scales true bosses, not these). But it also drives the lying
hurtbox length/offset, roll pivot, hit-spark/chest/head spell anchors (0.6/0.9 × H), telegraph sparkle, elite name tag,
rise-from-ground offset, boss camera/occluder tops, showcase framing, thrown-body bowling — and it is an art-owned field.
Fix (minimal, gameplay-only):
- `src/enemies/Enemy.js`: new optional def field **`hurtHeight`** → `this.hurt.h` (standing hurtbox only; lying/bones
  boxes, anchors and visuals unchanged). Documented in the `spawnEnemy.js` type contract.
- `src/enemies/types/ogre.js`: `hurtHeight` 3.05 (base/green), red 3.1, silver 3.15. `height` stays 2.75.
- `src/enemies/types/boss_brute.js` (spreads ogre, so needs its own): 3.25 (base + gor), mog 3.1.
Verified in stage mode (RTX 5070, pageErrors 0, consoleErrors 0, game errors []) — new probe `tools/scenarios/ogre_hurt.mjs`
(hurtbox top vs. skinned-mesh top measured from the posed vertices, + a head-height jump attack: Brann dropped from 3.6 m in
front of the frozen foe presses light; logs his hitbox bottom at the first registered hit):
| body | hurt top before → after | idle mesh top | head bone | 1st jump-attack hit, hitbox bottom before → after |
|---|---|---|---|---|
| ogre green | 2.613 → 3.05 | 3.057 | 2.50 | 2.608 → 3.030 |
| ogre red | 2.613 → 3.10 | 3.106 | 2.50 | 2.608 → 3.079 |
| ogre silver | 2.613 → 3.15 | 3.184 | 2.52 | 2.608 → 3.122 |
| brute gor | 2.945 → 3.25 | 3.325 (3.278 walking, in the boss fight) | 2.70 | 2.914 → 3.158 (drop-limited) |
| brute mog | 2.850 → 3.10 | 3.123 | 2.61 | 2.847 → 3.079 |
(before = the same probe on the unchanged code; hits only registered once the hitbox had sunk below the shoulders.)
Regression, `tools/scenarios/ogre_kit.mjs` (bot hero, god mode): showcase `what=ai&id=ogre` 60 s — grab 2 (hero grabbed +
thrown), pound 1 + shockwave 1, swing 3, both ogres KO'd; stage 1 `screen=2` Brute Brothers 90 s — grab 3 (thrown 3), pound
1 + shockwave 1, swing 1, fight progressing (gor 271 / mog 226 HP left). In-stage boss probe (`OGRE_MODE=boss`): both
brothers measured live, head jump hit lands. 0 errors everywhere.
Evidence `progress/shots/enemies-ai/c2r1/`: `before/` + `after/` (hurt_<type>_<tier>.png with the hurtbox overlay,
ogre_hurt.json), `boss/` (brothers.png, ogre_hurt.json), `kit_showcase/`, `kit_brothers/` (kit_*s.png, ogre_kit.json).
Commands: `node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&nocache" --scenario tools/scenarios/ogre_hurt.mjs --out <dir>`;
boss: `OGRE_MODE=boss` + `&screen=2&bot=1`; kit: `--url "/?mode=showcase&what=ai&id=ogre" --scenario tools/scenarios/ogre_kit.mjs`.
Known / follow-ups: idle tops are below the rest-pose tops (topknot 3.19 / horns 3.25 / crest 3.31) — horn and crest tips
above the box are thin ornaments, left unhittable on purpose. `bossScale()` (`bosses/_look.js`, wyrm-rider captain ×1.28)
scales `height` but not `hurt.h` (its comment says it should) — separate, not touched here. Elite name tags anchor at
`height + 0.38` (would sit in an ogre's crown) — no elite ogres are spawned anywhere, left. Progress status unchanged.

## Wave C2 r1 — iter 11 (2026-10-22/23, Claude Opus — Combat, AI & Bosses): board C1 r10 gaps in REAL STAGE MODE
(Note: a first draft of this section was appended during the round and was later found reverted — the file matched HEAD
after an orchestrator commit. This is the complete rewrite.)
Gap (board C1 r10, 6.58): co-op standing bodies merge (also walking/circling); attackers on top of their hero; pinned hero
attacked from the outer, half-clipped side in stage mode; a foe visible ~10 s before attacking; solo flank bias.
Plateau → change of approach: instead of more goal-picking heuristics, a HARD per-tick screen-space floor between bodies
(post-physics) + an engine-level strike veto + an idle cap; with the floor on, the r5–r6 column gates are switched off.
### New probe `tools/scenarios/ai_stage.mjs` (camera projection + fsm states only — reads no director/brain field)
ee08/ee05 = % frames with a foe–foe pair < 0.8/0.5 m apart on screen whose silhouettes overlap ≥ 50 % in height (stricter
than the board's depth probe; ee08Row = same pair < 1.3 m in depth = the board's "fused"); eh06 / ehRow06 = a foe < 0.6 m from
a hero (clinch/grab/throw excluded; Row = on his own row); atk = gap at every attack start, outerPinned (hero within 15 % of a
frame edge, attacker on that side) and outerClipped (…attacker centre < 1 m inside the frame); offAtkPct = attack ticks with
the attacker's centre < 0.4 m inside the frame; idle latFirst (first visible → first swing), strict (longest visible
in-control stretch without an attack start), act (…without any action: swing or a pause showing a non-idle clip / sliding);
flank one3 = % samples with ≥ 3 waiters all on one side; heroDmgPerMin (pressure check: AI can't "win" by going passive).
Runner `progress/shots/enemies-ai/c2r1/probe/aiprobe.sh <tag> <url> [secs]` (800x450, 120 s stage / 60 s showcase, god mode).
`tools/scenarios/ai_tele.mjs`: telegraph frames at game distance (+ screen boxes for crops).
### What changed (every piece has a director A/B flag)
- `src/ai/CrowdDirector.js`
  - BODY SPACE `space()` (`noSpace`): new post-physics system `ai.space` (order 21, AISystem). Every pair of standing bodies
    whose silhouettes overlap ≥ 42 % in screen height (feet→head projected — at this camera bodies 4.5 m apart in depth still
    cover half of each other, so a depth test missed most fused pairs) keeps a screen-x floor: foe–foe 0.92 m (0.84 when
    ≥ 1.5 m apart in depth); foe–hero 0.82 m on the hero's row (< 1.2 m depth; waiters also a band off), 0.78 m while the hero
    walks / lunges / runs into the foe (contact, not a shove; clinch ≤ 1.0 m, close strings ≤ 0.95 m still work). Heroes never
    move; swingers barely (w 0.2), reeling 0.55, token walkers 0.45, waiters 1.0; ≤ 0.08 m/tick (more when a running hero
    ploughs in), 10 relaxation passes, never out of the frame; velocity into the neighbour cancelled; e.aiPush for the kit.
    Foes in hitstun are exempt from the hero floor (the hero's combo owns that spacing).
  - `sx()` on the real camera projection of the chest (`flatSx` = old floor-plane model that ignored pitch, ~0.2 m off at the
    frame edges); `_lin(z)` cache, `sk(z)` screen metres per metre.
  - IDLE CAP `idleTrack()` (`noIdleCap`): visible + in control without an attack start for 230 ticks → aiOverdue →
    `starved()` (was tanks only): token pre-emption, bypasses gates, reserves the hero's next strike only when within 4 m
    (a far one walking in held everyone's swing: solo crowd 4.7 vs 7.3 hits/hero-min); no action for 110 + (id·37 mod 50)
    ticks → `menaceDue` (kit: forward menace step / taunt / hop-back).
  - PINNED HERO (`noVeto`): `attackVeto(e, t)` (from `Enemy.attackWith`, every non-boss brain move) refuses a start with the
    attacker's centre < 0.6 m inside the frame, or from the outer side of a hero within 12 % of an edge; `attackSide` sends
    attackers to the inner flank (hard 15 %, soft preference 20 % while the inner flank is free). Exempt: overdue foes and foes
    whose detour round the hero failed for 2 s (kit `aiRoundFail`) — without it stage 2 deadlocked (see below).
  - Vanguard / wing entries no longer flip in on the hero's near edge when he stands within 32 % of it (the r7 flip was the
    main source of outer-side attacks in stage mode).
  - SOLO FLANK in `place()` (`noFlankBal`): +2.0 per waiter a side holds beyond the other, cross-hero gaps judged against the
    mirrored, frame-clamped goal, and the hero's cramped frame-edge side shrinks its band to ≥ 1.75 m so one waiter fits.
- `src/ai/_kit.js`: with the floor on, the r5–r6 screen-column gates (front row first, clear path, column mates, hand-overs,
  reeling holds, single-file tails) are OFF (`oldGates` restores) — they kept foes visible-idle 10–30 s (control: showcase crowd
  worst idle 28–38 s, 'circle/pathShut' + 'circle/front' the top reasons). Strike at > 0.7 m (was 0.55). MENACE. GIVE-UP: a
  token holder that hasn't reached a strike spot in 150 ticks hands the token on (with a hop / taunt). ROUND-FAIL (above).
- `src/ai/heroBot.js`: co-op bots prefer a foe the partner isn't on (+3 cost) and the higher-id bot steps apart in depth when
  the two heroes stand inside each other (they did in every 2P bot capture).
- `src/enemies/Enemy.js`: `localFlash()` (vfx.hitFlash tint round a point; `&teleglint=0` = old flash) for the block clank,
  skeleton reform, knight guard-break (`behaviours/knight.js`), ogre enrage (`behaviours/ogre.js`); `attackWith` asks
  `director.attackVeto`; TELE strengths normal 0.7→1.35, heavy 1.1→1.6, unblockable 1.15→1.7, grab 1.2→1.6, normal sparks
  3→5. `src/vfx/VfxSystem.js` TELE_GLINT normal 0.45→0.6 etc. (CHANGELOG_SHARED). Ogre `hurtHeight` untouched.
### Results (same harness; "base" = unchanged C1 r10 code at the start of the round, "ctl" = all new flags off, same time)
| run | ee08 / Row | eh06 / Row06 | outer/pinned · clipped | offAtk % | latFirst / strict / act (s) | flank one3 | atk/min |
|---|---|---|---|---|---|---|---|
| S1 1P base → final | 0 → 0.12 / 0.12 | 1.2 → 2.1 / 0.4 | 10/15* → 0/5 · 0 | 0 → 0 | 7.1/4.7/4.7 → 8.1/6.1/4.6 | – | 18.4 → 16.9 |
| S1 2P base → final | 0 → 0 / 0 | 10.3 → 8.9 / 1.4 | 12/16* → 0/2 · 0 | 4.4 → 0 | 8.6/6.8/6.4 → 12.3/6.4/3.9 | – | 16.8 → 13.8 |
| S2 1P base → final | 4.2 → 0 / 0 | 5.6 → 1.6 / 0.2 | 8/13* → 1/7 · 1 | 0 → 0 | 9.0/8.5/6.1 → 8.0/14.3/5.1 | 0 → 0 | 24.0 → 22.3 |
| S2 2P base → final | 0.2 → 0 / 0 | 9.4 → 7.2 / 0.6 | 19/26* → 7/8 · 5 | 2.5 → 0 | 5.4/5.0/5.0 → 7.0/4.1/3.7 | – | 28.8 → 17.3 |
| showcase coop ctl → final | 21.2 / 5.4 → 0.35 / 0.3 | 27.0 / 13.2 → 7.5 / 1.8 | 1/4 → 0/2 | 10.8 → 0 | 7.3/14.6/8.9 → 6.2/8.1/4.0 | 14 → 22 | 24.6 → 20.3 |
| showcase crowd (3 seeds) ctl → final (2 seeds) | 26.4 / 2.9 → 2.0 / 1.0 | 5.5 / 1.9 → 9.1 / 0.3 | 0 | 4.9 → 0.2 | 25/32/15.6 → 26/24/5.8 | 19 → 65 | 18.6 → 15.3 |
| showcase crowd+2P (2 seeds) final | 2.3–4.4 / 0.6–3.3 | 6.9–16 / 2.8–3.5 | 0/7 | 0 | 8–13 / 16 / 3.7–4.9 | 30–57 | 14–24 |
(* base probe used an 18 % pinned band; final 15 %.) Pressure: hero damage stays on the budget (stage 1P 24–31/min, coop
55/min for 2 heroes); ai_balance solo crowd 3 seeds 8.7 hits / 54 dmg per hero-min (target 6–16 / 20–70), coop 8.5 / 51; thief
spills 3–7 per run, escapes 3. Single showcase runs are chaotic (same code ±0.01 m/tick → 1 % vs 12 % overlap) — pool seeds.
### Known / not fixed
- Solo showcase crowd flank balance got WORSE (one3 ~19 % → 60–69 %): the arena camera clamps the hero at 60–90 % of the frame,
  and with distinct silhouettes his outer side only fits one body (old code packed several fused bodies there: 26 % overlap).
- Co-op camera pins both heroes at the frame edges (10–20 % / 80–90 % bins dominate in 2P); after a failed detour a foe takes the
  outer side with its body in frame but near the edge (S2 2P: 5 of 34 attack starts with the centre 0.6–1.0 m inside).
- Stage 1 screen 0: the world wall sits at the frame edge, so a foe knocked against it is half cut (knockback, not AI).
- In big showcase crowds strict idle stays 16–26 s (damage-budget governor: 7 foes share ~15 swings/min); act ≤ ~6 s.
- Normal (non-heavy) telegraph is deliberately milder than the heavy one; reads as a hand glint + head sparkle.
### Telegraph + flashes
`ai_tele.mjs` stage 1 (1600x900): heavy smash glows on club + head clearly; normal swing shows a hand/club glint (tele3/pair_3).
Perf's `pale_sheet.mjs` after the hotter glint: S1 max pale 0.10 with flash (old whole-body flash 0.35), S2 at baseline, 0 errors.
### Evidence (1600x900, RTX 5070, pageErrors 0, consoleErrors 0; clipcheck freeze/flash/blank 0 all; spikes only at hit impacts —
frames checked) `progress/shots/enemies-ai/c2r1/`: `s1_1p`, `s1_2p` (warm 14 s), `s2_1p`, `s2_2p` (warm 20 s), `coop`, `coop_crowd`
(showcase, warm 8 s) — each sheet.png + clip.mp4 + frames; `tele3/` (telegraph crops), `pale_s1|s2/`, `probe/` (all runs).
Commands: `node tools/capture.mjs --url "<url>" --warm <ms> --frames 90 --step 33 --sheet --mp4 --keep-frames --out <dir>` then
`node tools/clipcheck.mjs <dir>`; probes via `probe/aiprobe.sh`.
### No GPU cost added (uniform-only glint changes); `space()` is ~24 projections + ≤ 10×66 pair checks per tick.

## Wave C2 r2 (iter 12) (2026-10-23, Claude Opus — Combat, AI & Bosses): board C2 r11 6.33 gaps — edge collapse, skeleton outer attacks, co-op hero stacking, first-attack latency
(checkpoints 1–3 below; FINAL = "Checkpoint 4" at the end, 2026-10-24 r13 resume) Probe extended (tools/scenarios/ai_stage.mjs: anyFoeClipped / clipStates / clipShots, hh hero–hero overlap,
first = time-to-first-attack per foe, atk.outerByType, ehWhy, AI_WAVE=k direct wave start; runner progress/shots/enemies-ai/c2r2/probe/aiprobe.sh).
Baseline (unchanged r11 code, same seeds — the stage probes ARE deterministic per seed: S1 2P reproduces the board's numbers exactly):
anyFoeClipped S1 2P 64.1 % / S2 2P 64.3 % / S2 skeleton wave 67.5 %; hero–hero hh08 28.6 / 35.5 / 53.5 %.
Root cause of the edge collapse: screen locks put the lock wall on the frame edge (stage 1 screen 0 lock x[-3,16]); foes enter
from that edge, the bots walked out to meet them and pinned themselves at x≈13.9 (hero clamp 15.7), and ENEMIES HAVE NO SCREEN
CLAMP (boundsMode 'band' = world extents only) — knockbacks carried struck foes past the lock edge, off-frame (clipShots: foes at
x 893–965 px on an 800 px frame). Skeleton outer attacks: chain continuations (slash → slash_2, Enemy.onAttackTick) bypassed
attackVeto, and the veto's 12 % band + overdue / failed-detour exemptions let slash/thrust starts through in the probe's 15 % band.
### Checkpoint 2 (changes so far — every piece has an A/B switch)
- `src/enemies/Enemy.js`: chain continuations (def.chain, onAttackTick) ask `director.attackVeto(e, t, chain=true)` (rng draw order kept).
  Also `localFlash`'s `&teleglint=0` read `game.params.get` (doesn't exist: params are config, URLSearchParams in `.raw`) — fixed.
- `src/ai/CrowdDirector.js`:
  - FRAME FLOOR in `space()` (`noFrameFloor`): standing / reeling foes keep their centre EDGE_FOE 1.0 m inside the frame (slid in
    ≤ 0.075 m/tick, swingers 0.03); the pair floor's bounds are that line too. `frameWall()`: knockdown / throw flights meet a wall at
    EDGE_WALL 1.15 m (bounce ×0.25), bodies on the floor / skeleton bones eased in 0.02 m/tick. SQUEEZE (`noSqueeze`): a foe held
    between the floor and a hero on his row steps off the row in depth (0.05 m/tick) and the hero floor releases it.
  - HERO SPACE `heroSpace()` (`noHeroSpace`): two standing heroes (idle/walk/run/block, grounded) whose silhouettes overlap keep
    SP_HH 0.85 m of screen x, soft 0.025 m/tick each (never pushes moves / jumps / grabs).
  - attackVeto: STRIKE_IN 0.6 → 0.95 m, pinned band PIN 0.12 → PIN_VETO 0.17 (probe 0.15); `pinExempt()`: no exemption against a
    bot-driven hero (hero.aiBot), against a human only overdue / failed detour AND ≥ 1.4 m inside. attackSide hard band PIN_SIDE 0.2,
    soft 0.24. `v11Veto` = r11 veto/side behaviour.
  - FIRST_DUE 180 ticks (`noFirstDue`): a foe that has never attacked becomes overdue 3 s after it first stands in frame, whatever
    it did meanwhile; an overdue first-timer only waits out a 45-tick strike gap (heat ceiling still holds).
  - AGGRO (`noAggro`): a foe struck by a hero retargets that hero (releases a token held on the other); the co-op balance pass
    leaves it 1.5 s (trace: a skeleton beaten by Brann kept its token on Gorrim 9 m away, 25 s without a swing).
  - OFF-ROW FLOOR (`noEhFar`): foes a band off a hero's row (non-crossing) keep SP_EH_FAR 0.68 m of screen x from him.
  - `mateCol` (partner-column flank refusal) — tried, measured worse (detours ×3, foe-on-hero 9.6 → 20.5 %), off.
- `src/ai/heroBot.js` (`&botedge=0` = r11 bot): hero.aiBot; EDGE_BAND 0.25 — the bot never walks further out to reach a foe (holds,
  lets the crowd come), pinned with its foe on the outer side it steps inward (hysteresis to 0.29); foe choice penalises foes near /
  past the edge and next to the partner; a thief already at the edge is ignored; partner spacing MATE_GAP 1.9 m (`&botgap=`) in x
  (toward the middle) or depth; no jump attack onto the partner's spot; band relaxes after 5 s without a landed hit (2.5 s vs a
  wave's last foe — the C2 softlock pattern was a last foe at the lock edge).
- tools: `ai_stage.mjs` (+ first.ctl/hit, atkSides), `ai_trace.mjs` (per-foe trace, AI_WAVE).
### Checkpoint 3 — late changes + measurements so far
- Late: foe–foe SQUEEZE (two foes pressed together against the frame floor: the one at the floor steps off the other's row in
  depth) — g19 runs showed occasional W+W / A+W foe pairs pinned at the floor (ee08 6–10 % in 3 of 14 runs, r11 ~0).
- OFF-ROW FLOOR (SP_EH_FAR 0.68) kept on: S1 2P seed 12345 eh06 6.0 → 1.55 %, skeleton wave 4.0 → 7.0 % (2 runs; inconclusive —
  the AI runs are chaotic: the same code re-run after a 0.01 m/tick change diverges completely within seconds).
- MACHINE (23 Oct afternoon): load 60–100 on 20 threads, MemAvailable ~3 GB; `node -e 1` took 97 s (27 s sys) — every capture
  queued > 1 h for one of the 6 slots. Numbers are deterministic per seed (manual clock), only wall time suffered.
Probe sets (2P, 120 s stage / 60 s skeleton wave; progress/shots/enemies-ai/c2r2/probe/<tag>_<scen>_<seed>/ai_stage.json):
| set (seeds) | anyFoeClipped | hero–hero hh08 | outer/pinned atk | eh06 (row) | first-attack p90 / max | ee08 |
|---|---|---|---|---|---|---|
| base = r11 code (default seed) S1 / S2 / skel | 64.1 / 64.3 / 67.5 | 28.6 / 35.5 / 53.5 | 0 / 7 (all skeleton) / 4 (skeleton) | 8.85 / 7.21 / 5.28 | 10.3/12.3 · 7.0/7.0 · 3.8 | 0 / 0 / 0 |
| g19 S1 (4 seeds) | 0.8–1.5 | 3.9–9.2 | 0 / 176 | 3.2–6.0 | 3.9–7.1 / 4.6–13.8 | 0.5–6.3 |
| g19 S2 (4 seeds) | 1.3–2.1 | 2.5–9.3 | 0 / 201 | 7.0–12.5 | 6.8–9.6 / 9.2–16.5 | 0.5–7.6 |
| g19 skeleton wave (4 seeds) | 1.9–4.7 | 2.3–8.4 | 0 / 115 | 1.1–5.9 | 5.1–11.3 | 0–0.8 |
(g19 = all changes but the off-row floor and the foe–foe squeeze; partner gap 1.9 m — the same set at 1.15 m: hh08 6.0–13.3, avg 8.2 vs 6.3.)
Remaining clip frames are mostly the stage-2 GRAVE RISE (skeletons scripted to rise at x 11 while the camera sits on the lock's
left end: 52 frames per skeleton-wave run) and knockdown flights reaching the wall — a stage-data spot, not AI (posted on coord).
### Checkpoint 4 — FINAL (2026-10-24, round-13 resume after the 23 Oct overload; Claude Opus 5.5)
Final configuration (defaults set; nothing removed — every piece keeps its A/B switch):
- OFF-ROW FLOOR stays ON (`noEhFar` = off). Foe–foe SQUEEZE is now OFF by default (`director.ffSqueeze = true` turns it on;
  `noFfSqueeze` gone, the hero squeeze keeps `noSqueeze`). Decided on a 3-way A/B, same seeds 12345 + 7, 2P, S1/S2/skeleton
  wave (progress/shots/enemies-ai/c2r2/probe/r13on_* / r13nf_* / r13nq_*):
  | variant (S1+S2, 2 seeds) | eh06 | hh08 | ee08 | first-attack ctlMax (in control) / runs over 6 s |
  |---|---|---|---|---|
  | all on (off-row floor + foe–foe squeeze) | 1.1–5.4 | 2.5–4.7 | 0.5–5.7 | 8.2 / 9.7 / 12.3 / 14.6 — 4 of 4 over 6 s |
  | no off-row floor | 3.7–7.9 | 1.8–10.3 | 0.1–4.5 | 4.1–6.9 — 1 of 4 |
  | no foe–foe squeeze (CHOSEN) | 2.1–5.6 | 3.8–7.0 | 0.7–5.7 | 5.4–5.6 — 0 of 4 |
  The squeeze stepped walkers off their row in depth and parked them: a foe in control 8–15 s before its first swing, with
  ee08 no better. The off-row floor halves foe-on-hero contact (S1 eh06 4.5 → 2.2). (Probes are deterministic per seed: the
  default-code re-run of the chosen variant reproduced r13nq exactly.)
- NEW — SOFTLOCK GATE FIX (`src/ai/heroBot.js`, `&botthief=0` = old rule): the first gate run on the chosen config FAILED —
  full 2P: stage 1 stuck 800 s at screen 1 wave 2 (5 softlocks incl. the stage-cap cascade); strict 1P: 1 softlock in stage 4.
  Both = a LONE LOOT THIEF at the left lock wall (x 16 / x 40, z −2.4) in the 'go' phase: thieves never hold a wave, so the
  stage showed GO, but the bot still targeted the thief (hurtable), walked into its camera clamp at the frame edge and never
  walked on. Now a thief (def.passive) is dropped from the bot's targets once the stage can advance or while it is within
  THIEF_EDGE 0.15 of a frame edge (the level's strand check removes it). Same class as the r9 2P thief softlock.
### Final probe batch (default code incl. the bot fix; 2P, 4 seeds 12345/7/2024/99; 120 s stage / 60 s skeleton wave; 800x450;
RTX 5070 all 12, pageErrors 0, consoleErrors 0) — progress/shots/enemies-ai/c2r2/probe/r13g_<scen>_2p_<seed>/ai_stage.json
| set | anyFoeClipped | hero–hero hh08 | outer/pinned atk | eh06 (row) | first-attack p90 · ctlMax (runs > 6 s) | ee08 | strict idle | atk/min · hero dmg/min |
|---|---|---|---|---|---|---|---|---|
| r11 base (board) S1 / S2 / skel | 64.1 / 64.3 / 67.5 | 28.6 / 35.5 / 53.5 | 0/2 · 7/8 · 4/5 | 8.85 / 7.21 / 5.28 | 10.3 · 7.0 · 3.8 (latency incl. being hit) | 0 / 0 / 0 | 6.4 / 4.1 / 3.6 | 14–21 · 19–48 |
| FINAL S1 (4 seeds) | 1.13 [0.5–2.0] | 5.25 [3.1–6.4] | 0 / 2 | 2.23 [0.3–4.4] (0.55) | 5.7 · 4.6 [3.1–7.9] (1/4) | 2.79 [1.0–5.4] | 6.3 | 24.0 · 35.9 |
| FINAL S2 (4 seeds) | 1.80 [1.0–3.0] | 3.50 [2.5–4.6] | 0 / 5 | 3.67 [1.3–7.1] (1.18) | 9.8 · 5.8 [3.9–7.6] (2/4) | 1.29 [0.2–3.4] | 6.8 | 25.4 · 39.9 |
| FINAL skeleton wave (4 seeds) | 4.05 [2.4–6.0] | 4.27 [1.1–11.0] | 0 / 2 | 4.38 [2.3–6.1] (2.20) | 8.7 · 5.4 [2.6–8.3] (1/4) | 0.91 [0.4–1.5] | 7.2 | 24.6 · 28.6 |
Board gap → fixed: (1) EDGE COLLAPSE anyFoeClipped 64–67 % → 1.1 / 1.8 / 4.1 %; every struck foe inside the frame in all 4
clips (min inset 166–217 px at 1600). (2) SKELETON OUTER ATTACKS 7 + 4 → 0 outer-side attacks in 12 runs (0 of 9 pinned starts).
(3) CO-OP HERO STACKING hh08 28.6–53.5 % → 3.5–5.3 % mean. (4) FIRST ATTACK: in-control latency ≤ 6 s in 8 of 12 runs, worst 8.3 s
(p90 incl. time spent being comboed 5.7–9.8 s); waiters split both flanks. (5) foe–hero < 0.6 m: S1 8.85 → 2.2 %, S2 7.21 → 3.7 %
(target < 3 %: met on S1, close on S2), on-row 0.6–1.2 %. Pressure kept: 24–25 attacks/min, 29–40 hero dmg/min (2 heroes).
### Clips (1600x900 game camera, 2P stage mode, 60 frames @ 33 ms, --sheet --mp4, ai_clip.mjs; RTX 5070, page/console errors 0)
progress/shots/enemies-ai/c2r2/clips/: r13_s1_2p (warm 14 s), r13_s2_2p (warm 20 s), r13_sk_2p (skeleton wave, warm 4 s — bots
mostly magic), r13_sk_2p_b (skeleton wave, seed 7, warm 1.2 s — skeletons reform and walk in, best AI read). clip_foes.json:
struck foes inside 90 px: 8/8, 27/27, 6/6 (none struck in _b). clipcheck: freeze 0 / flash 0 / blank 0 on all; spikes = magic
casts (sk frame 7, sk_b frames 4–7 = end of a lightning cast; frames checked). sk: the only near-edge body is a knocked-down
loot thief (frameWall exempts thieves by design — they flee off-screen).
### THE GATE (tools/scenarios/playthrough.mjs from the title, real flow, no god mode; progress/shots/enemies-ai/c2r2/gate/)
| run | result | softlocks | errors (page / console / game) | notes |
|---|---|---|---|---|
| r13_arcade1p (strict, PT_ARCADE=1) | GAME OVER in stage 5 (all 4 earlier stages cleared) | 0 | 0 / 0 / 0 | before the bot fix: 1 (stage-4 thief) |
| r13_full1p | complete (ending → ranking) | 0 | 0 / 0 / 0 | 1 QA extra credit |
| r13_full2p | complete | 0 | 0 / 0 / 0 | before the bot fix: 5 (stage 1 961 s → now 291 s) |
Pre-fix runs kept in gate/r13a_failed/. One full-1P re-run was NOT an AI softlock and is kept in gate/r13b_paused/: stage 4
loaded to a blank white canvas (WebGL context lost under machine load), and Renderer._onContextLost opened the PAUSE menu during
the harness's realtime perf sample (manual clock off) — the harness never resumes, so every later check counted as a softlock.
Posted to Performance (coord). Re-ran: clean.
### Known / not fixed
- First-attack tail: 4 of 12 runs have 1–2 foes 7.6–8.3 s in control before its first swing (mostly late waves, heat ceiling
  with 4–6 foes up); FIRST_DUE (3 s) makes it overdue but the global heat/strike gap still queues it.
- ee08 2.8 / 1.3 / 0.9 % (r11: 0): almost all W+W (two walkers crossing); still pairs ≤ 0.4 %. The foe–foe squeeze that targeted
  them cost first-attack latency (above).
- Skeleton wave anyFoeClipped 2.4–6 %: the stage-2 grave rise at x 11 (stage data, posted to Stages) + knocked-down thieves.
- Bots lean on magic in the skeleton wave (heroBot cast rules, unchanged): good for pressure, hides crowd AI in short clips.
### Perf: no GPU cost (no render/material change). CPU: the foe–foe squeeze now off (less work); the bot thief filter runs only
while a thief is alive (≤ 2 viewRange calls per bot tick).

## Wave C2 r3 (iter 13) (2026-10-24, round 14, Claude Opus 5.5 high — Combat, AI & Bosses; Argon out of quota)
Board C2 r12 = 6.33 FAIL. Gaps in order: (1) first-attack latency (max 8.6 / 9.1 / 8.8 / 10.1 s), (2) co-op flanking (flank.one2
69 / 93 / 100 %), (3) no crowd reactions (reacts 0), (4) keep r12 gains + entry half-cut at the left edge. Runner + aggregator:
progress/shots/enemies-ai/c2r3/probe/batch.sh (tag|scen s1/s2/sk/s1p|seed|flags|extra-url) + agg.cjs; traces c2r3/trace/tr.sh +
an.cjs (per-foe timeline); per-tick debug progress/tmp/ai_r3/dbg_one.mjs. Baseline (unchanged r12 code, seed 12345) reproduces the
board's probes exactly for 2P (s1p differs slightly: other teams' changes since).
### Checkpoint 1 — diagnosis (traces of the four slowest first attacks)
- S1 1P marauder 28 (10.07 s, 9.3 s in control): token holder 'walking' 6 s without moving — pinned by the body-space PAIR floor
  against a fleeing loot THIEF that the FRAME floor held at the frame edge (the floor zeroes the walker's velocity every tick).
- S1 2P / S2 2P (8.6 / 9.1 s): the bots hover at 25 % / 75 % of the frame and dance (EDGE_BAND 0.25 step-in, hysteresis 0.29);
  an attacker walking in on a bot's outer side chases it for 2+ s, then the hero hits it first. A first-timer that was beaten
  up also did the hurt-retreat, then a detour round the hero (sideRoom band 0.2 / soft 0.24) — 5 s more.
- Co-op one-sidedness is structural: waiters never cross their hero in co-op (place(): walls; attackSide: a 2nd engager on the
  same side yields), the outer side of a bot at 25 % has ~2.7 m of frame (WAITX 3.2 does not fit), and waves enter from one edge.
### Checkpoint 2 — changes so far (every piece has an A/B switch on game.ai.director unless noted)
- FIRST RUSH (`_kit.js`, `noFirstRush`): an overdue foe that has never swung has no cooldown, runs in (×1.45), never gives its token
  up on a long walk (give-up ×3), may strike from a short lunge (reach +0.2 m, depth tol ×1.5), never feints, never hurt-retreats.
  FIRST_DUE 180 → 120 ticks; its strike gap is FIRST_GAP 12 ticks (was 45; never two starts on one frame); a non-tank's reserved
  strike no longer holds it (`canStrike`). An overdue first-timer whose flank is busy queues one lane back on its own side
  instead of a detour / yield (`noFirstQueue`).
- LANE STICKINESS (`attackSide` wrapper, `noLaneStick`): a foe going round its hero keeps that side 120 ticks (traces: the side
  flipped every tick as it passed behind the hero; detours took 3–5 s). PIN_SIDE 0.2 → 0.18 (just above the 0.17 veto).
- THIEVES out of the body-space floor (`thiefSpace` = old): a fleeing thief held at the frame edge pinned a token holder 6 s.
- AGGRO across the partner (`noAcross`): a hit (spell) from the far hero no longer turns a foe on him through the partner;
  assign() retargets a foe whose hero is now across the partner.
- CO-OP FLANK: `flankPass` (`noFlankPass`) — when all of a hero's standing foes are on one side and his other side is open
  (`openFlank`: frame room for a 1.7 m spot, not within PIN_SIDE, partner not on it), ONE waiter goes round behind / in front of
  his fight to stand FLANK_X 2.3 m out there; a token on the way keeps the role (attackSide sends it round), 8 s cap, ends
  when the flank is shut 0.75 s; the co-op balance never hands a flanker over. Outer-side waiting band shrinks in co-op too
  (a hero near the frame edge kept no waiting room on his outer side). `coBal` (A/B, off): the solo flank balance in place()
  per hero (a waiter may go round its OWN hero only, to an open flank).
- PINCER ENTRY (`noPincer`): co-op generic walk-ins enter from the edge with fewer foes on that half (rarely fires: stage waves
  are 3 foes, the vanguard + wing already split edges).
- ALLY-DOWN REACTIONS (`allyDown`, `noAllyReact`): on EV.KNOCKDOWN / EV.THROW of a foe by a hero, up to 2 nearby allies in
  control react (flinch / brace / step back / rally), then re-engage with a short cooldown; never token holders or overdue
  first-timers; 4 s per-foe cooldown; 'ai:react' { actor, order, from, by, why }.
- ENTRY: entryHold never slows a walk-in whose body straddles the frame edge (`noEdgeWalk`).
- BOT (`heroBot.js`): steps back in from the edge only inside PIN_BAND 0.18 (hysteresis 0.22; was 0.25 → 0.29), also for ANY
  close foe on its outer side (`&botouter=0` = target only); magic only into a crowd (3+, or 2+ with a strong spell when the
  stock is full / the hero is hurt; `&botmagic=r12` = old rule: it opened every wave with a spell), `&botmagic=0` melee-only.
- Probe diagnostics (tools/scenarios/ai_stage.mjs): flank.bins / flank.shots (diagnostics only, the counts are unchanged).
### Probe history (seed 12345 single runs are chaotic — any change reshuffles the whole run; decisions use 4 seeds)
| set (4 seeds 12345/7/2024/99) | first max S1 / S2 / skel / S1 1P | flank one2 S1 / S2 / skel | n2 | eh06 S1/S2/skel | apm |
|---|---|---|---|---|---|
| r12 final (c2r2 r13g) | 8.3 / 9.8 / 8.7 / – | 63.5 / 65.7 / 97.5 | 43 / 43 / 38 | 2.2 / 3.7 / 4.4 | 24–25 |
| v3m (first rush, bot band 0.18, flankPass v1) | 6.6 / 8.6 / 4.2 / 7.4 | 78.6 / 86.3 / 89.6 | 60 / 48 / 19 | 6.8 / 5.9 / 10.3 | 22–25 |
v3m diagnosis: remaining slow first attacks = token holders on detours round the hero (bot pinned at the edge while chasing a
foe on its inner side; solo 2nd-attacker side flip-flopping); one-sided co-op samples = both waiters on the hero's OUTER side,
flanker still on its way; eh06 spikes = detours stalled inside the hero's screen column.
### Checkpoint 3 — A/B results (4 seeds unless noted; probe c2r3/probe/<tag>_<scen>_<seed>)
| set | first max S1 / S2 / skel / 1P | flank one2 S1 / S2 / skel | eh06 S1 / S2 / skel |
|---|---|---|---|
| v4 (+ lane stickiness, first-timer queue, bot outer-foe step, flank hysteresis) | 8.5 / 8.6 / 6.2 / 7.3 | 87.6 / 76.4 / 77.8 | 9.7 / 7.5 / 8.8 |
| v4b (coBal placement balance instead of flankPass) | 8.5 / 7.4 / 3.6 / – | 90.8 / 85.1 / 96.7 | 7.4 / 5.9 / 7.9 |
| v5a (2 seeds: no flankPass, no lane stickiness) | 7.5 / 8.2 / 2.9 | 81.3 / 75.2 / 90.0 | 4.6 / 3.7 / 14.4 |
Findings: (1) probe `preWhy` (new diagnostic: what a foe did while in control before its first swing): ~60 % token holder
walking to its strike spot after a moving hero, ~20 % token holder on a detour round the hero, ~10 % cooldown. (2) eh06 is
dominated by token holders on detours (W/attack/X: r12 434 frames / 12 runs → v4 1640): the SOFT inner-flank band (0.22, applies
whenever nobody is on the hero yet) sent most first attackers round a bot standing at 18–25 % of the frame. (3) flankPass: 1 of 6
flankers arrived; lane stickiness made detours longer → both OFF by default (A/B flags flankPass / laneStick). (4) The co-op
outer-side waiting room I added for flankers let each hero's waiters park one per depth row on his OUTER side — the one-sided
samples were "both waiters outer, nobody in the middle" → v6 caps a cramped outer side at ONE waiter (rest overflow to the middle).
### Checkpoint 4 — v6–v8 (4 seeds × S1 2P / S2 2P / skeleton wave 2P / S1 1P)
- v6: flankPass + lane stickiness OFF by default; soft inner-flank band OFF (`softPin` restores); co-op cramped outer side holds
  ONE waiter (`noCramp`); bot outer-foe step; reactions widened (≤ 3 reactors within 6 m, 3 s per-foe cooldown, a token holder
  still > 2.2 m out gets a short flinch / brace). v7: + co-op SPREAD-IN entry (`noSpreadIn`; rarely fires — 3-foe waves, the
  vanguard + wing are exempt), every never-swung token holder runs in, approach LEAD (aim 0.3 s ahead of a moving hero, `noLead`).
  v8: bot step-in band back to 0.25 (a 0.18 band put co-op bots within 20 % of an edge 22–24 % of the time vs r12 12–17 % and
  sent their foes round), but outside the hard 0.18 band a foe already upon it (< 1.8 m) on its outer side is fought.
| set | first max (p90) S1 / S2 / skel / 1P | ctlMax S1/S2/skel/1P | flank one2 S1/S2/skel/1P | eh06 S1/S2/skel | reacts / run |
|---|---|---|---|---|---|
| r12 (c2r2 r13g) | 8.3 (5.7) / 9.8 (9.8) / 8.7 (8.7) / board 10.1 | 4.6/5.8/5.4/9.3 | 63.5/65.7/97.5/board 52 | 2.2/3.7/4.4 | 0–1 |
| v6 | 7.1 (5.0) / 9.6 (9.5) / 4.5 / 5.7 | 5.0/5.7/3.1/4.3 | 76/84/60/10 | 4.9/5.5/3.7 | 3–12 |
| v7 | 5.8 (4.4) / 8.6 (7.9) / 4.5 / 5.3 | 3.3/4.8/2.9/3.5 | 69/90/55/17 | 4.0/8.9/7.2 | 2–10 |
| v8 | 7.6 (4.7) / 7.4 (6.5) / 5.7 / 4.9 | 4.3/2.9/3.4/3.4 | 86/70/89/13 | 5.8/4.9/7.0 | 2–11 |
Remaining > 6 s first attacks are mostly foes beaten up for 4–6.5 s of the window (probe `hit`), in-control time ≤ 3–4 s.
### Checkpoint 5 — FINAL (v8 = shipped defaults)
A/B to close (4 seeds, S1/S2 2P): v8 vs `noCramp` vs `softPin` — co-op flank one2 70–93 % in every variant (seed ranges 29–97),
first-attack / eh06 differences inside the seed noise → v8 kept. Co-op flanking is NOT fixed (see Known).
Final 4-seed probe table (v8, progress/shots/enemies-ai/c2r3/probe/v8_<scen>_<seed>/ai_stage.json; RTX 5070, page/console errors 0):
| scenario | first p90 / max (mean of seeds) [max range] | ctlMax | flank one2 (n2) | reacts/run | anyFoeClipped | hh08 | eh06 | outer/pinned | atk/min |
|---|---|---|---|---|---|---|---|---|---|
| S1 2P | 4.7 / 7.6 [5.4–12.4] (r12 5.7 / 8.3) | 4.3 | 86 (56) (r12 64) | 11 | 1.3 | 4.6 | 5.8 (r12 2.2) | 0/2 | 24.9 |
| S2 2P | 6.5 / 7.4 [6.0–9.6] (r12 9.8 / 9.8) | 2.9 | 70 (64) (r12 66) | 10 | 2.8 | 4.8 | 4.9 (r12 3.7) | 0/3 | 32.0 |
| skeleton wave 2P | 5.7 / 5.7 [4.5–8.3] (r12 8.7) | 3.4 | 89 (34) (r12 98) | 2 | 1.4 | 6.0 | 7.0 (r12 4.4) | 0/5 | 24.8 |
| S1 1P | 4.1 / 4.9 [4.0–5.3] (board 10.1) | 3.4 | 13 (106) (board 52) | 9 | 1.0 | – | 0.1 | 0/4 | 20.7 |
PINNED-HERO probe (tools/scenarios/ai_pinned.mjs, hero held at the frame edge, skeleton wave 1P, melee-only bot, seed 7, 40 s;
progress/shots/enemies-ai/c2r3/pinned/): left pin (frac mean 0.12) 17 attack starts on him, 0 outer, 3 chain continuations (all
inner); right pin (frac mean 0.87) 14 starts, 0 outer, 2 chains, the director routed foes round to his open side 50× (sideRoom),
the swing veto never had to fire.
Clips (1600x900, melee-only bots &botmagic=0, 120 frames @ 33 ms, --sheet --mp4, clipcheck; progress/shots/enemies-ai/c2r3/clips/):
c_s1_2p (AI_FIND=sandwich: Seraphine with a marauder on each side, one swinging, a third on Brann — frame_0009), c_s2_2p (the
remaining co-op gap: all three foes on one side of both heroes), c_sk_2p (skeleton wave, foes both sides of the pair), c_s1_1p_b
(Brann sandwiched, one foe thrown), c_react (AI_FIND=react: two marauders recoil when Brann floors their ally; first try had 41
GPU-striped frames → kept as c_react_try1_striped, re-run clean), c_pinned (hero pinned at the right edge, foes come round). All
RTX 5070, page/console errors 0, freeze 0 / flash 0 / blank 0 (spikes = hit impacts / throws).
### Known / not fixed
- CO-OP FLANKING: one2 70–89 % (r12 64–98 %). Measured causes: each wave walks in from the edge nearest its hero and stays between
  him and that edge; making foes go round afterwards (flankPass, coBal, lane stickiness, the soft inner band) was slow (detours
  in the hero's silhouette: eh06 up to ×3) and never beat the seed noise; spread-in at entry rarely applies (3-foe waves, vanguard
  + wing exempt). Next: give the WING (2nd arrival) the spread-in path in co-op, or have the stage spawn data feed both edges.
- First-attack max still > 6 s in 2P on some seeds: those foes spent 4–6.5 s of the window being comboed (probe `hit`); their
  in-control time is ≤ 3–4 s. eh06 is above r12 (4.9–7.0 vs 2.2–4.4): token holders still detour round heroes pinned within
  18 % of an edge (sideRoom).
- n2 (samples with ≥ 2 waiters on a hero) < 50 in the skeleton wave: foes there now attack promptly (fewer waiters).
### Perf: no render / material / shader change → no GPU cost. CPU: allyDown runs per knockdown event (≤ 3 reactors), place()'s
cramp check is one find per gap, entryLane spread-in per arrival; flankPass / laneStick / coBal off.
### Stage-3 stall (orchestrator / bosses r14 report) — FOUND + FIXED (src/ai/heroBot.js, `&botbones=0` = old rule)
The "last enemy the bots couldn't finish" at stage 3 screen 3 was a SKELETON BONE PILE (bosses' boss_intro_full.mjs kills every
regular foe but vipers each 250 ms; debug.kill only crumbles a skeleton). A pile stays down only to an OTG hit (jump attack /
air slam) or magic; the bot had no pile rule (bones ≠ 'down'), and with both bots on the pile the "no jump onto the partner's spot"
rule blocked the jump attack forever; my r14 magic rule had removed the accidental fix (a full-stock spell on a lone foe). Now a pile
in reach always gets the jump attack (partner rule only while the partner is airborne) and air strikes slam piles.
Evidence: boss_intro_full.mjs stage 3 screen 3, 2P bots god: 4/4 reach the Wyrm Rider (c2r3/gate/s3boss_1..4, RTX 5070, 0 errors);
kill-all-but-vipers repro 5/5 (progress/tmp/ai_r3/vs3_a..e).
### THE GATE (tools/scenarios/playthrough.mjs from the title, real flow, no god mode; progress/shots/enemies-ai/c2r3/gate/)
| run | result | softlocks | errors page/console/game | stage sim s (1/2/3/4/5) |
|---|---|---|---|---|
| strict1p (PT_ARCADE=1) | GAME OVER in stage 5 (stages 1–4 cleared, incl. the stage-3 boss) | 0 | 0/0/0 | 259/490/456/607/381 |
| full1p | complete (ending → ranking), 1 QA extra credit | 0 | 0/0/0 | 235/538/373/549/487 |
| full2p | complete | 0 | 0/0/0 | 329/513/366/663/691 |
First full-2P attempt (before the bone-pile fix; kept as gate/full2p_try1_stagecap): complete but stage 4 ran 907 s > the harness's
900 s stage cap during the Varkhul fight (boss 224 HP) → 2 logged softlocks. r13's 2P stage 4 was already 841 s; 2P stages ran
~10 % slower this round (more foe pressure, bots casting less). The re-run cleared stage 4 in 663 s. 1P runs before the fix:
gate/*_prebones (both clean).

## Wave C2 r4 (iter 14) (2026-10-25, round 15, Claude Opus 5.5 high — Combat, AI & Bosses; Argon out of quota)
Board C2 r13 = 6.17 FAIL; unanimous gap = CO-OP FLANKING (one2 98 / 89 / 77 %). Brief: fix it at the SOURCE (wave entry), keep the
pinned-hero veto; then co-op first attack, body crowding, readable reactions, 2P boss pacing, def.cheatYaw forwarding.
Probe runner + aggregator: progress/shots/enemies-ai/c2r4/probe/batch.sh (KCA_PORT=5193; TL=1 adds the co-op timeline) + agg.cjs.
### Checkpoint 1 (in progress)
- DONE item 6: src/enemies/Enemy.js forwards `cheatYaw: def.cheatYaw` (unset = Actor default 0.32); CHANGELOG_SHARED + coord line.
- CO-OP FLANK PLAN (`director.noCoSide` = r14 behaviour): every co-op foe gets a sticky (hero, side) slot — the 4 flanks filled in
  balance (heroes first, then the emptier side) — set while it is still off-screen (coPick in entryLane): natural walk-in, an
  unseen edge swap, or a depth lane (>= 1.9 m off every hero row it passes) into the gap between the heroes. Risers (stage data
  puts them at fixed x) rise on the emptiest open flank (coRiseX, one-line hook in LevelDirector.spawn, CHANGELOG_SHARED);
  scripted / in-frame entrants pick the hero whose flank they fill (coLate). Slots: assign() cost + place() never park a planned
  waiter on the other flank (going round its OWN hero allowed, depth first), lanes() goal side = plan side, kit 'keep' rule off
  for planned waiters, attackSide sends a planned token holder round to its flank (not an overdue first-timer). coRebal re-plans
  one foe when a hero's foes all hold one flank and the other is open. Pinned veto untouched (openFlank refuses PIN_SIDE flanks).
- FOUND: r13's `flankPass` A/B gate tested `this.flankPass` = the method (always truthy) → it RAN all through r14 (notes said
  off). Now explicit: off with the plan (`director.flankOn` = on), noCoSide keeps r14 (on).
- FOUND (diagnostics: ai_stage.mjs `tl` timeline with AI_TL=1, `openShots`, `coEv` plan events, `hGap` hero-gap histogram):
  (1) foes spawned on one tick counted each other's pre-plan positions → whole wave on one flank (fixed); (2) bots stand within
  3.3 m of each other ~60 % of S1 (no gap to flank from: their foes can only flank the PAIR); (3) foes flip heroes several times
  a second when the heroes jostle (across-the-partner re-target) → plan lost each flip (margin 1.2 m for planned foes now);
  (4) my sticky hero overrode the r12 aggro rule (fixed: aggro wins). Probe: new `one2e` (hero outside the 18 % pin bands) and
  `one2o` (both flanks open: not pinned, partner not within 3.3 m on either side) next to raw one2.
- BOT (heroBot.js, `&botspread=0` off): co-op bots prefer the foes the director put on them and stay out of the partner's fight.
- REACTIONS (`director.v14React` = r14 poses): two beats from existing clips, slowed — recoil step back → held guard; rally = look
  at the floored ally → roar.
### Checkpoint 2 — the go-round (diagnosis by per-foe trace, AI_TRACE_IDS + new fields: goal, vel, slot, push, plan)
Classifier progress/shots/enemies-ai/c2r4/probe/cat.cjs over `openShots` (one-sided samples with BOTH flanks open): ~80 % were a foe
whose plan was RIGHT but who was in transit round its hero ('X'), often for 5–14 s. Three stalls, all fixed:
1. its depth lane was occupied by a waiting comrade → the body-space floor froze it in the hero's column (vel set, pos unchanged
   1+ s). Now `crossPref`: a planned detour takes the depth side (behind / in front) with fewer bodies in its path, sticky, flips
   once if it makes no progress near the hero's row for 0.5 s; foe–foe floor skips a planned crosser a band (>= 1 m) off;
   waiters yield to it (space weight 0.3).
2. the kit's ally-avoidance `steer()` pushed every goal out of a hero's screen column within ZVIS 2.5 m of depth — the detour lane
   1.5–2.5 m behind him was forbidden, the foe was pushed back to its own side every tick. A planned crosser on a lane >= 1.2 m
   off the hero's row is exempt (`director.noCoPass` = old). After this a detour takes ~1.2 s (trace: seed 7 foe 25).
3. a TOKEN HOLDER going round is the bot's target → the bot matches its depth, it never gets off his row (14 s in s2 seed 7).
   Now a token holder not round in 1.5 s attacks from where it is and adopts that flank (`noCoGive`); any planned foe still on
   the wrong side after 4 s adopts its side.
| set (4 seeds) | one2 S1 / S2 / skel | one2o (both flanks open) | first max S1/S2/skel | eh06 S1/S2/skel |
|---|---|---|---|---|
| r14 v8 (shipped) | 86 / 70 / 89 | – | 7.6 / 7.4 / 5.7 | 5.8 / 4.9 / 7.0 |
| v4 (plan + bot spread, before the go-round fixes) | 80 / 84 / 64 | 82 / 82 / 62 | 7.4 / 6.8 / 3.6 | 4.0 / 3.9 / 6.0 |
| v5 (+ crossPref, steer / floor exemptions) | 61 [31–92] / 61 [38–94] / 67 [14–100]* | 61 / 61 / 67 | 6.5 / 6.9 / 4.1 | 3.4 / 4.8 / 4.7 |
(* skeleton seeds 2024/7/99 re-run after a shared-tool crash `GPU_PEER is not defined` — logs kept in probe/failed/; they ran with
the give-up rule already in the tree.)
### Checkpoint 3 — rebalance A/B, entry re-route, final candidate (v9 = shipped defaults)
- v6 (+ give-up), v7 (+ bot: a foe circling the bot on a depth lane costs +3 as a target and is not depth-matched) — within seed
  noise of v5 (one2 S1 67/82, S2 70/63, skel –/66). Foe–foe overlap rose with the 1.0 m pass exemption (S1 ee08 11.7 %) → the
  floor exemption now needs the usual SP_DZ 1.5 m depth gap (`coPassDz`).
- A/B `noCoRebal` (plans from entry only): S1 81 / S2 94 % one-sided, 95 % of them "both planned on the same side" (waves arrive
  while the bots still stand together: no open gap at plan time) — but first attacks faster. So the mid-fight rebalance is what
  makes the sandwich; its cost is the visible detour.
- v9: the rebalance first picks a foe STILL WALKING IN and re-routes its entry (coReroute: straight, or along a depth row >= 1.9 m
  off every hero it passes; an off-screen walker changes row unseen) — no detour in the fight. Only if none is entering does a
  standing waiter go round.
Per-seed probe table (v9; progress/shots/enemies-ai/c2r4/probe/v9_<scen>_<seed>/ai_stage.json; RTX 5070 via :5193, errors 0;
one2 = raw board metric, one2o = samples with BOTH flanks open: hero outside the 18 % pin bands and partner not within 3.3 m):
| scen / seed | one2 (n2) | one2o (n2o) | first p90 / max (ctlMax) | eh06 | ee08 | outer pinned |
|---|---|---|---|---|---|---|
| S1 2P 12345 | 18.4 (38) | 11.4 | 5.27 / 10.40 (8.88) | 5.42 | 6.32 | 0 |
| S1 2P 7 | 25.0 (32) | 8.0 | 3.47 / 5.85 (3.03) | 5.44 | 3.25 | 0 |
| S1 2P 2024 | 39.6 (53) | 47.6 | 3.98 / 5.58 (3.63) | 0.16 | 2.53 | 0 |
| S1 2P 99 | 66.7 (87) | 54.6 | 5.08 / 6.88 (3.90) | 1.23 | 5.75 | 0 |
| S2 2P 12345 | 87.5 (56) | 85.1 | 7.87 / 7.87 (3.33) | 5.54 | 3.12 | 0 |
| S2 2P 7 | 21.9 (73) | 22.1 | 4.53 / 4.53 (4.10) | 3.83 | 0.27 | 0 |
| S2 2P 2024 | 19.4 (62) | 20.3 | 4.87 / 4.87 (2.45) | 1.41 | 0.00 | 0 |
| S2 2P 99 | 78.6 (103) | 73.8 | 2.40 / 2.40 (2.40) | 3.54 | 3.46 | 0 |
| skel 2P 12345 | 0 (4) | 0 | 4.30 / 4.30 (1.32) | 7.92 | 0 | 0 |
| skel 2P 7 | 23.1 (26) | 13.0 | 7.80 / 7.80 (2.27) | 2.37 | 3.61 | 0 |
| skel 2P 2024 | 62.5 (24) | 35.7 | 4.28 / 4.28 (2.85) | 3.41 | 5.44 | 0 |
| skel 2P 99 | 100 (47) | 100 | 7.48 / 7.48 (1.82) | 3.45 | 5.86 | 0 |
| MEAN S1 / S2 / skel | 37.4 / 51.9 / 46.4 | 30.4 / 50.3 / 37.2 | p90 4.5 / 4.9 / 6.0 | 3.1 / 3.6 / 4.3 | 4.5 / 1.7 / 3.7 | 0 |
r14 shipped (same probe, 4 seeds): one2 86 / 70 / 89, eh06 5.8 / 4.9 / 7.0; board r13 single seed 98 / 89 / 77.
Remaining one-sided samples (cat.cjs, v9: 76 open samples): 55 % a foe in transit round its hero, 22 % both planned on one
side, 22 % plan right but the foe not (yet) moving (mostly token holders mid-approach).
### Evidence (v9 = shipped; all RTX 5070 via :5193, page / console errors 0)
- 1P regression (S1 1P, 4 seeds, plan inactive in 1P): one2 11.0 [4.3–14.7] (r14 13), eh06 0.3, outer pinned 0/2, first p90 5.7 /
  max 6.4 [4.8–7.4] ctlMax 4.7 (r14 4.1 / 4.9) — slower first swings are token holders walking after a moving hero (preWhy
  'attack/-/T'); A/B with the r14 reaction poses below.
- PINNED HERO (tools/scenarios/ai_pinned.mjs, skeleton wave 1P, melee-only bot, seed 7, 40 s; c2r4/pinned/): left pin (frac mean
  0.11) 15 starts, 15 inner, 0 outer, 2 chains (inner); right pin (0.86) 17 starts, 17 inner, 0 outer, 4 chains (inner). Veto kept.
- GATE (playthrough.mjs from the title, no god mode; c2r4/gate/, first try each): strict1p GAME OVER in stage 5 (1–4 cleared),
  full1p complete, full2p complete — softlocks 0, errors 0 in all three. Stage sim s: strict 243/481/416/478/282; full1p
  245/507/348/508/545; full2p 316/556/495/772/628.
- 2P PACING (item 5; bosses' boss_stage_fight.mjs, stage 4 screen 4, god bots, c2r4/boss/): Varkhul TTK 1P 119.6 s, 2P 79.4 s →
  the 2P boss is not the problem; 2P stage-4 time = regular screens (co-op foe HP +0.6) + deaths/continues. Posted to bosses.
- CLIPS (melee-only bots &botmagic=0, 1600x900, 120 frames @ 33 ms, --sheet --mp4, clipcheck; c2r4/clips/): c_s1_2p (sandwich
  finder: Brann with a marauder each side, Seraphine on her own front; clean), c_s2_2p (Gorrim sandwiched the whole 4 s, Brann on
  his own foe — r13's clip had every foe on Gorrim's left; 2 spikes = Brann knocked down), c_react (finder: 'back' + guard by the
  floored ally; clean), c_pinned (right-edge pin, 0 outer; 1 spike = hit). c_sk_2p try 1 (seed 7) found NO sandwich in 60 s
  (kept as c_sk_2p_try1_nofind) → re-shot on seed 2024 with a 90 s search (below).
- c_sk_2p (seed 2024, 90 s search): Brann sandwiched (skeleton left, marauder right) the whole 4 s, Gorrim on the viper; 4 spikes =
  hits / knockdown. Best still for the board: c2r4/clips/c_s2_2p/frame_0006.png.
- REACTION A/B (1P, 4 seeds): r14 poses (`v14React`) first p90 4.3 / max 4.8 vs the new two-beat poses 5.7 / 6.4 — a foe that had not
  swung yet lost ~1.5 s in the long pose. FIX (shipped, `reactFirstFull` = old): a foe that has not attacked gets the short 0.4 s
  guard; the full step-back + held guard / look + roar is for foes already in the fight. Re-check v10: 1P p90 5.1 / max 6.1
  (seed 7's slow foe is identical in v9 and v10: a token holder chasing a moving hero), one2 1P 14.8; S2 2P seeds 7 / 2024 one2
  21.9 / 13.3, first max 4.5 / 2.3. The gate / clips / v9 table above ran BEFORE this one-line change (it only shortens a pose).
### Status vs the brief
1. Co-op flanking: one2 S1 37 / S2 52 / skel 46 % (4 seeds; r14 86 / 70 / 89, board r13 98 / 89 / 77). < 20 % on 5 of 12 seed
   runs (+ both S2 re-checks), NOT on all seeds — open item. Sustained sandwiches in all three melee-only clips, nobody hidden.
2. Co-op first attack: S2 2P p90 4.9 (mean of seeds; seeds 2.4–7.9), max 7.9 (r13 board 11.97); ctlMax <= 4.1. S1 2P max 10.4 on
   one seed (8.9 s in control: a detour + token give-up) — open.
3. Body crowding eh06: 3.1 / 3.6 / 4.3 % (target < 4.5; r13 4.9–7.7).
4. Reactions: two-beat poses (step back + held guard; look at the floored ally + roar), short guard for not-yet-swung foes.
5. 2P pacing: the Varkhul fight is shorter in 2P (79 vs 120 s TTK); stage-4 2P time is regular waves + deaths. Posted to bosses.
6. def.cheatYaw forwarding landed (Enemy.js), marauder builder told.
### Known / next
- one2 varies 0–100 % by seed: the metric needs >= 2 waiters on one hero, ~40–100 samples per 120 s run = a handful of episodes.
  Remaining one-sided samples: 55 % a foe in transit round its hero (~1.2 s now), 22 % both planned on one flank (wave planned while
  the bots stood together), 22 % plan right but the foe still mid-approach. Next: plan waves against the heroes' positions a beat
  later (the bots spread right after a screen lock), and prefer token holders already on their plan flank.
- Bot behaviour changed in co-op (own fronts, partner gap 4.5 m, no depth-chasing of a circling foe): `&botspread=0` = r14 bots.
### Checkpoint 2 — v2/v3 findings
- v2 S1 one2o 10.5 / 8.8 / 19.4 / 13.3 (all < 20 %), BUT the heroes stood within 3.3 m of each other 33–91 % of the time (b0
  18–39 %): the v2 bot condition ("never drift away from its own target") switched the co-op drift off most of the time, which
  HIDES flank samples (a pair standing together has no open inner flank) instead of fixing them. Narrowed in v3 to the actual
  pace bug (drift only with 2+ fighters left and not stuck); still checking hero spacing per run (close% column) from now on.
- v3 S1 runs are INVALID (6 console errors: another team's vfx service had a syntax error mid-edit while they loaded — spells
  failed). S2 / skeleton runs clean. Crossing log (v3 S2+skel): 24 sent, 8 arrived (1.0–5.3 s), 9 lost (re-targeted, mostly
  knocked down / hit by the PARTNER — r12 aggro rule), 7 failed.
- v4: AGGRO KEEP (co-op, `v15Bal` = old): a foe within 4 m of its own hero keeps him when the partner strikes it (the gap foe is hit
  by both heroes; r12's rule was for a foe 9 m off). Arrival at 0.7 m past the hero (was 1.0). Fail reasons logged (xFT timeout /
  xFS flank shut). REACTIONS (p3, `v15React` = r15): every reaction now starts with a recoil lean-back + squash (Animator.impulse
  'hit', RigPost's flinch spring) and a head turn to the floored ally (RigPost look-at target held 0.4–0.55 s); the rally roar
  puffs up (impulse 'jump') facing the hero. No time added (first attacks unaffected), no new clips, no render cost.
### Checkpoint 3 — v4–v6 (probe tools: tab.cjs, close.cjs = % of time the heroes stand < 3.3 m apart, xing.cjs = crossing
outcomes, ep.cjs = one-sided episodes from the timeline with their onset cause)
- Bot A/B (v4 vs v4b `&botspread=r15`): even the narrowed r16 bot rule bunched the heroes (close 32–65 % vs 17–33 %). v5+: the
  drift is only switched off when ONE fighter is left (the gate's actual pace bug) — and both bots then converge on that last foe.
- Aggro keep cut 'lost' crossings 19 → 2–3. Crossing timeout 5 s → 2.5 s (a stuck crosser held the hero one-sided for 5 s),
  failed foes barred 3 s (was 6: sometimes no candidate was left), side-aware headcount hand-over (keeps the giver two-sided,
  gives the taker a new flank). v6: the crosser is no longer paused mid-run by crowd reactions / menace steps / retreat-when-hurt.
- ep.cjs: ~90 % of one-sided episodes START the same way — a hero has one foe waiting on a side and a second one comes back into
  waiting (after its swing, a hit, its entry) on the SAME side; median episode 1 s, p90 1.5 s (= the run round).
- v6 vs b0 (one2o by seed 12345 / 2024 / 7 / 99): S1 26.3 / 35.3 / 62.2 / 34.0 (b0 37.5 / 40.8 / 8.0 / 45.1), S2 23.4 / 26.3 /
  14.0 / 47.1 (b0 85.1 / 14.3 / 22.1 / 73.8), skel 13.3 / 50 / 100 / 100 (n2o 30 / 6 / 15 / 7). Minor-side attack share S1
  0.29–0.43, S2 0.31–0.45 (b0 0.24–0.31 / 0.29–0.39). A/B v6f (crosser ×2.1 on a 1.7 m arc): worse — dropped.
- skel seeds 7 / 99: the hero (bot) keeps stepping inward from the frame edge (its pin rule) — the crosser chases a moving hero
  and times out. v7: ONE SWINGS WHILE ONE CIRCLES (`noCoProd`): when a crosser is sent, the nearest other foe on the busy side
  gets its turn now (cooldown cut) and a ready foe is less likely to be the crosser; the crosser runs ×2.05 (was 1.75) only while
  its hero walks the same way.
### Checkpoint 4 — v7 candidate: evidence so far, 2P pace
- v7 (800x450) one2o S1 26.3 / 32.4 / 35.3 / 1.6, S2 22.4 / 22.4 / 14.3 / 38.5, skel 13.3 / 50 (n 6) / 100 (n 15) / 42.1;
  first p90 ≤ 5.5 s in every run (S2 2.3–3.4); ctlMax ≤ 4.3. At the board's 1600x900 (h7: NOT identical to 800x450 — the run
  diverges, so it acts as 4 more seeds) S1 21.7 / 12.5 / 57.1 / 1.9.
- 2P PLAYTHROUGHS on v7 (c2r5/gate/full2p_a, _b; playthrough.mjs from the title, no god mode): both complete, 0 softlocks, 0
  errors; stage s 312/552/390/752/815 and 341/483/426/689/821; totals 3071 / 3011 (r14 build 3024, r15 gate 3276 / 3298). Stage 4
  ≤ 770 ✓ both. Stage 5 ~818 both (9 deaths each, purple skeletons in nearly every death log; r15 gate 817 / 917).
- Probe damage: v7 hero dmg/min S1 33.7 (b0 28.8), S2 41.6 (42.4), skel 45.6 (37.1) — surrounded heroes take more back hits.
  v8 PACE GUARD: the 'one swings while one circles' prod only fires while the hero is under 0.8 of his damage budget
  (`coProdHeat`), and in co-op every strike from BEHIND the hero waits ×1.2 of the strike gap (`coBack`; elites keep ×1.35).
  New probe scenario s5 (stage 5 2P, 120 s) to read stage-5 damage directly.
### Checkpoint 5 — v8 / v9, a name collision, v10 A/B
- v8 (pace guard): one2o mean S1 20.9 / S2 23.0 (b0 32.9 / 48.8); hero dmg/min S2 36.3 (b0 42.4), S1 34.5 (b0 28.8). New stage-5
  2P probe: s5 12345 40 %, s5 7 92 % one-sided.
- v9: the crosser's goal is at least 2.2 m out on its new side (`coXRing`; the waiting-spot packer sometimes gave it the hero's x).
- FOUND (my bug, since v1): my new method was named `coBal`, which shadows the r3 A/B FLAG `director.coBal` (place()'s co-op flank
  balance + a kit crossing rule, off by default) — so that old rule silently ran in v1–v9. Renamed the balancer to coFlank; v10
  (flag off, as intended) vs v10c (AI_FLAGS {"coBal":true} = v1–v9 behaviour) decides whether to keep the old rule on explicitly.
- v10 also: SIDE TURNS alternate after ONE strike from a side (`turnRun`, v9 = 2 in a row: it fired 0–1× per run), turn window 1.25 s.
- Attack-side imbalance diagnosis (atkL): most strikes land while a hero stands in the 18–30 % / 70–82 % frame zones, from his
  OUTER side — the co-op camera spreads the two bots toward the edges and new foes walk in from those edges.
- v10 result (4 seeds, one2o mean S1 / S2 / s5): v10 (flag off, turn after 1) 40.7 / 29.7 / 39.6; v10c (flag on, turn after 1)
  37.2 / 32.3 / 58.4; v9 (flag on, turn after 2) 29.3 / 23.5 / 46.1. → SHIPPED = v9 behaviour: `turnRun` 2, turn window 1.5 s,
  `director.coBal = true` set explicitly in the constructor (f9 = the final tag; f9_s1_12345 is the identity check vs v9).
### Checkpoint 6 — gates, the stage-5 softlock (FOUND + FIXED)
- 2P playthroughs on v9-final (c2r5/gate): full2p_c complete but 1 SOFTLOCK (stage 5 screen 1 wave 2, at 495 s: last foe hp 78 at
  x 21.1 by the left lock edge 20, Brann at 22.04/-0.84 and Gorrim at 22.1/+1.68 both idle); full2p_d complete, 0 softlocks
  (stage s 312/487/424/683/674, total 2837). The r15 gate's first 2P softlock was the same spot (stage 5 screen 1 wave 2, x 20.8).
- CAUSE: the foe stood on the OUTER side of both heroes (both pinned near the lock edge → the pinned veto forbids its swing), so
  it tried to go round — but the two heroes stood on both depth lanes around it; and the bot's r15 rule "never chase a foe that is
  circling round me in depth" kept both bots from stepping in to hit it. FIX (heroBot, `&botspread=r15` = old): that rule is off
  for a wave's last foe and once the bot is 'stuck' (2.5 s / 5 s without landing a hit).
- 1P regression (f9 s1p, 4 seeds; r15 shipped = c2r4 v10 s1p): one2o 12.8 / 17.3 / 10.4 / 29.1 (r15 11.9 / 16.7 / 4.3 / 31.8),
  minor share 0.39–0.50, first p90 4.5 / 7.4 / 3.9 / 4.8 (r15 4.5 / 7.2 / 3.7 / 4.8); one foe 6.2 s in control (seed 2024: a
  token holder chasing a moving hero, 'attack/-'; r15 3.7) — chaos-level, traced below.
### THE GATE (final code; tools/scenarios/playthrough.mjs from the title, real flow, no god mode; c2r5/gate/, RTX 5070 via :5193)
| run | result | softlocks | errors | stage sim s (1 / 2 / 3 / 4 / 5) | total |
|---|---|---|---|---|---|
| strict1p | GAME OVER in stage 5 (1–4 cleared; as r14 / r15) | 0 | 0 | 235 / 492 / 451 / 524 / 225 | 2089 |
| full1p | complete | 0 | 0 | 245 / 520 / 376 / 540 / 641 | 2574 |
| full2p_e | complete | 0 | 0 | 300 / 566 / 431 / 686 / 713 | 2950 |
| full2p_f | complete | 0 | 0 | 319 / 520 / 489 / 740 / 645 | 2965 |
| full2p_g | complete | 0 | 0 | 342 / 501 / 392 / 688 / 732 | 2907 |
2P PACE vs the brief (r14 S4 761; r15 gate S4 794–864, S5 816–917, totals 3276 / 3298): S4 686 / 740 / 688 (≤ 770 ✓ all), S5 713 /
645 / 732, totals 2907–2965 (below r14's 3024). Earlier runs on pre-final code (v7: full2p_a / _b, v9: _c / _d) are kept for the
record; _c is the softlock that led to the bot fix above.
- Final A/B on the bot fix: 'last foe only' (f10) vs 'last foe or stuck' (f9): 2P stage 4 797 / 763 / 854 s (full2p_h/i/j, all
  complete, 0 softlocks) vs 686 / 740 / 688; skeleton-wave one2o mean 54 vs 63 % (n2o 9–34 per run). SHIPPED = f9 ('stuck'
  kept — the pace item and the gate). Identity check: id9 sk 12345 reproduces f9 exactly (94.12 % of 34).
### Final probe table (SHIPPED = f9; one2o % (n2o) by seed 12345 / 2024 / 7 / 99; progress/shots/enemies-ai/c2r5/probe/f9_* at
800x450, h9_* at the board's 1600x900 — identical on 11 of 16 runs; RTX 5070 via :5193, page / console errors 0 in every run)
| scen | b0 = r15 shipped | f9 800x450 | h9 1600x900 | minor-side share f9 (per hero, min) | first p90 f9 | ctlMax f9 |
|---|---|---|---|---|---|---|
| S1 2P | 37.5 / 40.8 / 8.0 / 45.1 (mean 32.9) | 30.3 / 47.3 / 22.5 / 1.6 (25.4) | 30.3 / 57.5 / 52.4 / 1.6 | 0.40 / 0.35 / 0.33 / 0.21 (0.16–0.36) | 5.5 / 4.7 / 4.5 / 3.4 | ≤ 4.3 |
| S2 2P | 85.1 / 14.3 / 22.1 / 73.8 (48.8) | 18.9 / 22.2 / 8.0 / 28.6 (19.4) | 18.9 / 15.7 / 8.0 / 28.6 (17.8) | 0.42 / 0.44 / 0.40 / 0.36 (0.30–0.48) | 6.6 / 3.8 / 3.5 / 4.2 | ≤ 4.3 |
| skel 2P | 0 / 35.7 / 13.0 / 100 (37.2) | 94.1 / 100 / 55.6 / 3.5 (63.3; n2o 34 / 24 / 9 / 29) | same | 0.42 / 0.38 / 0.15 / 0.28 | 6.8 / 8.8 / 2.8 / 3.7 | ≤ 3.7 |
| S5 2P (new) | – | 6.7 / 24.6 / 92.8 / 40.0 (41.0) | same | 0.33 / 0.29 / 0.34 / 0.45 | 9.3 / 4.8 / 4.9 / 6.6 | 6.4 (1 foe) |
| S1 1P | r15 11.9 / 4.3 / 16.7 / 31.8 | 12.8 / 10.4 / 17.3 / 29.1 | – | 0.50 / 0.47 / 0.39 / 0.47 | 4.5 / 3.9 / 7.4 / 4.8 | 6.2 (seed 2024) |
Crowding (mean of 4 seeds, b0 → f9): S1 ee08 5.0 → 2.2, eh06 4.1 → 3.6, clip 0.8 → 1.7; S2 ee08 1.7 → 4.0, eh06 3.8 → 4.3, clip
2.4 → 2.8; skel ee08 3.7 → 5.5, eh06 4.5 → 4.6, clip 2.7 → 4.2. Outer attacks on a pinned hero 0 in every run. Hero dmg/min
S1 28.8 → 30.9, S2 42.4 → 41.1, skel 37.1 → 52.8.
### Evidence (final code; RTX 5070 via :5193; page / console errors 0)
- PINNED (tools/scenarios/ai_pinned.mjs, skeleton wave 1P, melee-only, seed 7, 40 s; c2r5/pinned/pin_±1/, + clip + fullsheet):
  left pin (frac mean 0.13) 19 starts, 19 inner, 0 outer, 4 chains (inner); right pin (0.88) 14 starts, 14 inner, 0 outer, 3 chains.
- CLIPS (1600x900, melee-only `&botmagic=0`, 120 frames @ 33 ms, --sheet --mp4; FULL-DURATION sheets built from the MP4 =
  fullsheet.png, 12 frames evenly over the 4 s with time stamps; c2r5/clips/): c_s1_2p (sandwich, s1 12345), c_s2_2p (sandwich, s2
  12345), c_cross_s2 / c_cross_s1 (NEW AI_FIND=cross: starts as the balancer sends a foe round its hero = flank recovery after the
  hero moved), c_down (NEW AI_FIND=down: a hero floored with foes near), c_react (s1 7), c_sk_2p (skeleton wave, seed 7, sandwich).
  clipcheck: freeze 0 / flash 0 / blank 0 in all; spikes = hit impacts / knockdowns.
- GATE: see the table above (strict 1P to stage 5, full 1P + 3× full 2P complete, 0 softlocks, 0 errors).
- PERF: no renderer / shader / material change. Reactions drive RigPost's existing procedural layers (flinch spring + look-at,
  already evaluated every frame) through the public Animator.impulse API — no new GPU or CPU cost worth measuring; no perf A/B run.
### Status vs the brief
1. Flanks after entry: S2 one2o 48.8 → 19.4 % mean (3 of 4 seeds < 20 % at 1600x900, 2 of 4 at 800x450), S1 32.9 → 25.4 (1 of 4
   < 20 %), S5 41 %; minor-side attack share S1 0.33–0.40, S2 0.36–0.44 (b0 0.24–0.39). NOT met: < 20 % in EVERY run (S1 2024 / 7,
   S2 99, S5 7 / 99) and the skeleton wave is worse (two seeds 100 %, 9–34 samples). Pinned veto kept (0 outer).
2. First-attack tail: ctlMax ≤ 4.3 s in every 2P stage run (no foe > 6 s in control without a swing; one S5 foe 6.4, one 1P foe 6.2);
   p90 < 5 s in 10 of 16 2P runs — the slow ones are foes beaten for 3–6 s by the heroes before their first chance (list: ctl / hit).
3. Gank pile: downed / rising hero → no foe stays within his body (1.9 m); token holders wait 2.1 m out (`noDownGap`).
4. Reactions: recoil lean-back + squash and a head turn to the floored ally on every reaction; the roar puffs up (`v15React`).
5. Crowding: S1 ee08 down (5.0 → 2.2); S2 / skel ee08 and clipping up (crossers run past waiters).
6. 2P pace: S4 686 / 740 / 688 s (≤ 770 ✓), S5 645–732 (r15 816–917), totals 2907–2965 (r14 3024); stage-5 softlock found + fixed.
### Known / next
- The skeleton wave: the crosser often makes almost no progress into the gap next to the PARTNER hero (f10 sk 2024: 0.9 m in 2.5 s
  at dz -1.1..-1.5 while the partner stands 4.4 m on at dz -1.2) — likely the foe–hero body floor of the partner on the depth lane;
  next: route the crosser's lane clear of the partner's row too (CO_DZ from both heroes), and only send crossers into a gap the
  partner leaves ≥ 4.5 m wide.
- 90 % of one-sided episodes start when a second foe returns to waiting on the busy side (after its swing / a hit); the run round
  takes ~1–1.5 s. The 'one swings while one circles' prod hides some of it; more needs a post-attack recovery that steps the
  attacker out on the empty side (it stands 1 m from the hero), not a waiter's full run.
- Hero damage on skeleton waves +40 % (more back hits); the co-op back-strike gap ×1.2 + heat-gated prod keep 2P pace in target.
- A/B switches (game.ai.director): v15Bal (r15 rebalance), noSideTurn / turnRun, noCoProd / coProdHeat, coBack, coXT / coXRing /
  coXSpeed / coXDz / coXArr, noCoSwap, noDownGap, v15React, coBal (r3 flank balance, now explicitly on); heroBot &botspread=r15.
## Wave C2 r16 — iter 16 (2026-10-25, GPT-6.1 Sol high, takeover from Opus)
Building from the shared working tree; frozen bosses/art untouched, port 5193. Prior board/evidence and r13–15 notes read.
Baseline at 1600x900: S1 seed12345 one2o50.72%(69), S2 seed12345 18.87%(53), skeleton seed7 55.56%(9),
first p90 5.48/6.6/2.77s. Baseline files preserved in progress/shots/enemies-ai/c2r16/{CrowdDirector,kit}.r15.txt.
Checkpoint 1: dedicated coRoute owns a crossing path clear of BOTH hero rows and passing waiters, independent of slot packing;
arrival requires 1.55m (was0.7), disruptions retain its route, active-control timeout4s; recently recovered attackers preferred
for the empty flank. Downed/reeling foes no longer count as standing flank cover. Never-swung foes regain control with cooldown0.
Checkpoint 2: v1/v2 routes arrived but target hand-overs and entry-plan returns still lost flanks; failures retained.
Checkpoint 3 (v3): S1 seeds12345/7 one2o19.51/4.55%, per-hero minority>=.30, p90 3.38/3.25s; S2 seed12345
29.27%, skeleton seeds12345/7 83.33/41.38% (6/29 eligible) remain FAIL. 1P seed7 p90 9.22s / control6.22s:
trace shows a foe blown ~10m away by magic, then chasing at3.6m/s and re-entering a busy flank.
Checkpoint 4: v4 full 4-seed matrix is running. Both-row geometry contract passes (caught a missed partner row in the first
implementation), active attack/root-motion/chain windows cannot start the recovery step, recovery duration unchanged.
Headcount swaps now preserve the arrived flank4s and coSwap rebuilds the slot roster in the same pass. Side turns apply
while a token is already held (the prior rule only vetoed NEW tokens, and overdue ordinary foes bypassed it).
V4 adds an inactive-recovery depth step, but route completions alone have NOT met sustained flank targets; known gaps remain.
No renderer/shader/VFX or boss/frozen-art source changes; no GPU A/B required for these CPU/animation decisions.
Checkpoint 5: v5 opening approach (never-swung long chase at2.05x, real melee reach +.45, no opening feint) cuts 1P seed7
p90 from9.22 to1.68s. Persistent-adopt plans (v5/v6) worsened sustained flanks/clumping and were dropped; all runs retained.
V6 regression test: one standing foe plus a downed ally is NOT a lone foe; don't circle onto the downed ally's flank.
Checkpoint 6: v7 trajectory test exposed a path cutting toward the hero while switching to the other depth lane (min radius
1.076m before correction). Corrected aligned-lane arc has min radius1.666–1.681m, arrivals71–102ticks in three opposite-row
cases, no body-floor rescue. Captures queued under a Blender GPU job until the correction was in place; v7 results clean.
V7 seed12345 S1/S2 one2o27.27/28.57%; skeleton7 33.33%, per-hero shares.50/.455, p903.82s. 1P7 p902.07/max3.2s.
Still not the <20% target. V8 prepares the empty flank while a same-side ally is still recovering (unit verifies both the
same-side and opposite-side downed-ally cases), checks flanks every5ticks, and stops assigning a riser to a hero >5.5m away
when a hero >2m nearer is available; headcount hand-overs cannot send it straight back to a remote hero or interrupt a swing.
V8 smoke: S2 seed12345 one2o9.38%(32), minority.44/.50,p902.58s; skeleton12345/7 one2o16.67%(36)/14.63%(41),
minority.429/.357 and.333/.429,p903.57/2.02s. S1 still35.9–52.17%; first-wave trace shows the balancer's earlier route
return overruling a never-swung foe's wake-up priority for11.25s. Fixed: overdue first-timer releases its route and attacks
from its current side, leaving the missing-flank job to an already-engaged comrade. Added wake-up and interrupted-route tests.
Final f16 four-seed matrix running; all initial variants and failures retained. Source snapshot CrowdDirector.f16.txt/kit.f16.txt.
NOTE FOR NEXT BUILDER: stage2 screen0 wave1 contains ONLY two skeletons plus a passive thief (stage2.js:219), so strict per-hero
headcount balancing naturally produces two duels there. The 60s AI_WAVE=1 probe also includes the following mixed 3-foe wave;
report eligible n with every percentage and inspect the long clip before calling the two-skeleton segment a crowd bracket.
Checkpoint 7 — shared pressure (f17/f18): two already-fighting foes may focus one hero for8s, then change to the reachable
partner. Both first swings come first; boss encounters bypass it. Unit caught a cost bias renewing the same hero forever;
fixed explicit partner hand-off. Near-target/across retargeting cannot erase the active lease; it survives interrupted returns.
Partner depth-lane influence is hard only on the actual crossing corridor (arrival capped>=1.45m from the partner); this
cuts static trajectory arrivals102->56ticks in the long reverse-lane cases, min hero radius still>=1.666m.
F18 final-matrix attempt: S1 mean one2o29.20%, S2 38.99%, skeleton29.73%, 1P10.19%; NOT acceptance. All16 runs RTX5070/0errors,
0 outer/pinned starts, every1P p90<5s (1.85/4.27/2.47/2.12 by12345/7/2024/99), no never-swung foe>6s control. S2 two p90 failures,
skel seed99 p908.93s; minority sides miss. Important regression/open item: S2 coverage is WORSE than r15's4-seed mean17.8%.
F18 two completed8.91s melee clips (S2 + mixed skeleton segment) + their full-duration MP4 sheets viewed; archived in
clips-f18-before-service-guard/, not canonical final evidence. Remaining queued f17 probes were stopped before loading
because the fairness-unit failure made them obsolete; their queue logs remain.
Checkpoint 8 — SERVICE guard (current/final candidate f19): the per-route4s clock reset on arrival, so a foe could repeatedly
circle without a swing (f18 skeleton29 strict11.47s,110samples circle/coRoute). A foe owed a swing is not sent on another
run; after4s accumulated control its current run releases, and after3s it approaches briskly, gets the normal short lunge,
and skips feints. Heat/strike budgets, pinned veto, downed-hero protection and boss behavior remain intact. Added a regression
unit for cumulative control across multiple routes. All4 contract suites pass. Current snapshots CrowdDirector.f19.txt /
kit.f19.txt; SHA db374eff4a68b75785c352051043c2b87a92d3997d57508eed6e0f9d951bd2de / 8909bdec394000690a6c1853c2b756c221e2453a8a53cfc19fa749da02eb30b5.
F19 fresh16-run four-seed matrix COMPLETE: all RTX5070, 0page/console/game errors, 0 outer starts. **Still FAILS acceptance**
(coverage/minority/p90/control misses remain). Some successful individual runs are not a four-seed pass. No board score claimed.
The field `control first/between swings` distinguishes control accrued before the first swing from all control accrued between
attack starts (the latter may span several interruptions). The service guard prevents route chains, not heat-budget bypasses.
Shared working-tree/boot/camera changes can diverge runs even on the same seed; use the whole table, not one identity run.

### Final f19 four-seed probes — 1600x900, seeds12345/7/2024/99
|run|one-sided % (n)|minority per hero|first p90/max|control first/between swings|ee08 %|outer/pinned|errors|
|---|---|---|---|---|---|---|---|
|f19_s1_12345|13.04 (46)|1:0.417 (10/14), 2:0.286 (10/4)|2.02/3.42|1.15/4.58|1.8|0/0|0|
|f19_s1_2024|58.18 (55)|1:0.407 (16/11), 2:0.467 (7/8)|3.82/10.73|6.05/6.05|8.73|0/0|0|
|f19_s1_7|39.06 (64)|1:0.476 (11/10), 2:0.429 (6/8)|3.68/4.33|2.72/5.05|5.75|0/0|0|
|f19_s1_99|10.26 (39)|1:0.435 (10/13), 2:0.4 (8/12)|3.82/4.13|1.93/5.32|0.7|0/0|0|
|f19_s1p_12345|7.43 (148)|1:0.447 (17/21)|3.7/7.37|4.95/6.53|0.22|0/1|0|
|f19_s1p_2024|20.19 (104)|1:0.395 (26/17)|2.35/2.9|2.35/6.67|0|0/0|0|
|f19_s1p_7|1.64 (61)|1:0.359 (14/25)|1.83/2.07|2.07/5.03|0.86|0/0|0|
|f19_s1p_99|6.72 (119)|1:0.405 (17/25)|4.23/4.57|2.73/5.28|0.15|0/0|0|
|f19_s2_12345|25.3 (83)|1:0.467 (14/16), 2:0.333 (7/14)|3.8/4.13|3.9/7|2.93|0/1|0|
|f19_s2_2024|40.3 (67)|1:0.429 (12/9), 2:0.36 (9/16)|2.5/6.83|2.48/4.93|4.37|0/0|0|
|f19_s2_7|36.36 (66)|1:0.32 (8/17), 2:0.471 (9/8)|7.48/7.48|2.62/5.88|7.05|0/0|0|
|f19_s2_99|15.15 (66)|1:0.474 (10/9), 2:0.4 (12/8)|5.23/5.23|3.7/5.37|2.27|0/0|0|
|f19_sk_12345|45.45 (11)|1:0.273 (8/3), 2:0.25 (3/1)|4.08/4.08|1.82/5.53|4.3|0/1|0|
|f19_sk_2024|26.67 (15)|1:0.467 (7/8), 2:0.5 (5/5)|0.98/0.98|0.98/4.6|4.57|0/0|0|
|f19_sk_7|35.29 (17)|1:0.357 (9/5), 2:0.5 (3/3)|5.55/5.55|1.47/5.18|6.55|0/0|0|
|f19_sk_99|84.62 (13)|1:0.3 (3/7), 2:0.25 (3/9)|8.93/8.93|5.53/6.17|11.33|0/0|0|

### Required flow gate — complete on final f19 source
From the title, real flow, no god mode, PT_PERF=0. All3 captures RTX5070,0page/console/game errors; boss files/heroBot unchanged.
Strict1P reached stage5 and exhausted normal credits; full1P+2P reached ending/ranking with1logged QA extra credit each.
|run|result|softlocks|game/final errors|QA extra credits|stage sim s (1/2/3/4/5)|
|---|---|---|---|---|---|
| strict1p | gameover | 0 | 0/0 | 0 | 261.5 / 494.5 / 441.5 / 600.5 / 201.5 |
| full1p | complete | 0 | 0/0 | 1 | 225.5 / 534.5 / 395.5 / 511.5 / 688.5 |
| full2p | complete | 0 | 0/0 | 1 | 310.5 / 583.5 / 424.5 / 782.5 / 742.5 |
2P stage4 **782.5s** is above the brief's approximate770s target; keep this as an OPEN pacing limitation, not a pass claim.
F19 mean one2o S1/S2/sk=30.14/29.28/48.01%; S2 remains worse than r15's17.8% at1600. All1P p90<5s (3.7/1.83/2.35/4.23
by12345/7/2024/99). S1 seed2024 first control6.05s still misses the6s bound; max between-swing control S1/S2/sk/1P=
6.05/7.00/6.17/6.67s (F18 had11.47s on S2). No foe left permanently without an attack accrued>6s control, but the S1 seed2024 foe needed6.05s before finally swinging; minority-side shares still miss on some heroes.

### Canonical clips / pinned — final results
Seven ~8.9s melee-only clips at1600x900, with12evenly-spaced MP4 frames including first+last for each fullsheet. S1/S2 and
the later mixed skeleton segment use AI_FIND=bracket (observed two-sided poses; no actor staging). Initial skeleton pair uses
a fixed1200ms warmup with no finder. Cross/down/react finders retained.
S1 long sheet VIEWED/clean. Skeleton long sheet VIEWED/clean,0freeze/flash/blank,18spikes in5impact clusters. flagsheet.png
shows their hit FX at0.231/1.089/2.706/5.577/7.425s (camera trauma, not teleports); keep the flags, do not rerun for zero spikes.
S2 first attempt REJECTED:270readbacks,110striped+88black fromframe72; Windows resets18:01:14.084Z and18:01:15.884Z, first
bad136.39s is0.7s after the latter. gpuEvents[] did NOT catch the retained-context corruption. Preserved as c_s2_2p-rejected1;
rerun ONCE queued after the current3captures finish, alongside the2pinned probes (own cap3).
Evidence honesty: the bracket finder reached the later MIXED wave in c_sk_2p (find=viper31/skeleton32+marauder30). An additional
UNSELECTED initial two-skeleton wave clip c_sk_pair_2p (AI_WAVE=1,AI_WARM=1200,no finder) is required and queued; do not label
the mixed-wave clip as proof of the initial pair. It is the canonical skeleton-wave window, even if the bracket does not hold.
The seven canonical clips include both segments. Pinned2 + PAR=1 retry/initial-pair runner keep own concurrent captures<=3. Reaction scenario additionally
keeps full1600x900 stills at clip frames4/12/24 without extra time advance; its MP4 remains the motion evidence.
F18-before-service-guard clips remain archived separately and are not final evidence. Final validation/index/progress/cleanup pending. No acceptance/board PASS claimed. No new GPU assets,
shaders, render passes or VFX; CPU behavior/queries are bounded but no CPU cost claim is made. All queue/resource rules kept.



Checkpoint 9 — final cross/react/down full-duration sheets and reaction stills4/12/24 viewed. All3 clean RTX5070/0errors,
0striped/black readbacks,0freeze/flash/blank; cross4spikes in3clusters, reaction15in6, down26in6. All before/peak/after
flagsheets viewed: weapon contacts, impact FX and camera trauma account for the flags; keep them. Reaction recoil is a
large silhouette change, but subsequent held posture remains subtle at game distance and some reactions are interrupted by hits.
Cross sheet shows an active crossing/duels rather than a sustained bracket; do not use a finder trigger as a success claim.

Checkpoint 10 — pinned left/right COMPLETE: left18/18 inner starts,3chains, right19/19 inner starts,5chains;
outer=0 and outerChain=0 both. Both RTX5070/0page-console-game errors,150/150 clean readbacks. Fullsheets and all spike
clusters viewed (left13spikes/4clusters; right4/2); all hits/impact/camera trauma,0freeze/flash/blank. No own pinned processes remain.

Checkpoint 11 — S2 retry clean:270/270 readbacks,RTX5070,0errors/context events,8.88s MP4,0freeze/flash/blank,
33spikes in9clusters. Fullsheet+all9before/peak/after flag clusters viewed: contacts, knockdowns, impacts/camera trauma.
S2 begins with a bracket around Gorrim, then separates into duels and repeatedly bunches near the right hero; this clip does
not prove sustained coverage. First corrupt S2 attempt remains rejected; exactly one rerun used. Initial-pair clip running.

Reference check: viewed refs/modern/sor4_crowd-brawl.jpg and refs/modern/ddg_combo-chain-hits.jpg (r15 board references).
Their strongly differentiated attack/recoil silhouettes and grouped pressure still read more forcefully than our small,
separated duels. No blind ranking or new board score is claimed from this builder check; refs_wanted=[].

Checkpoint 12 — initial-pair attempt REJECTED:48striped/270readbacks beginningframe180, no context event; pageError correctly
flags retained-context TDR corruption. Archived c_sk_pair_2p-rejected1; its freeze/spike checks are NOT game-behavior evidence.
One retry for this separate clip now running (S2 already used its own one retry and passed). No acceptance claims from it.

Handoff interpretation: four-seed **S2 coverage regressed** versus r15 despite the lower mean ee08(~4.16% versus8.45%).
S1 and skeleton coverage are not stable across seeds. Keep the failed runs and the explicit acceptance booleans in
validation.json; do not promote an individual successful probe or finder-selected frame into a pass. The next board must
judge this exact source and the unselected skeleton pair, with the owed-swing/coverage tradeoff still open. No more source
changes after the f19 matrix/gates; a later fix requires fresh corresponding evidence.

### FINAL handoff — critic iter16
Initial-pair retry clean:270/270 readbacks,RTX5070,0errors/GPUevents,8.88s,0freeze/flash/blank,11spikes in4hit clusters.
Its fullsheet and4before/peak/after clusters viewed; the unselected initial two-skeleton wave remains mostly separated duels,
with risers/reforms and brief crossing. It is NOT sustained-bracket proof. Exactly one retry per corrupted clip was used.
Final validation: **16probes +7long canonical clips +2pinned +3flow gates =28 valid RTX5070 captures**, all page/console/game
errors0, clean readbacks/context events; source hashes match f19 snapshots. Four contract suites and own3JS syntax checks pass.
`evidenceComplete=true`, `acceptanceMet=false`: pinned and>=8s melee pass; coverage/minority/firstP90/control/2Pstage4pace do not.
Pack/index: progress/shots/enemies-ai/c2r16/{pack.json,validation.json}; complete4-seed table in probe/f19-table.txt above.
No fresh board score, no7.5claim. Strict1P stage5 gameover/0extras; full1P+2P complete/1logged QAextra each;0softlocks all.
Source and capture claims RELEASED. Process audit saved process-audit.txt: no own capture/Blender/perf/browser jobs remaining;
shared teammates' jobs/servers untouched. No git mutations, no server/display started or stopped. Port5193 throughout.
Next: fresh board review, then recover S2 flanks/pace while addressing S1 seed2024 and skeleton seed99 target-handover/service
traces; keep pinned/downed-hero/heat safeguards. CPU decision cost remains unprofiled; no GPU assets/render/VFX changes.

## Wave C2 r17 — final pre-player-test round (GPT-6.1 Sol high)
Read r16 rules, f16–f19 notes/evidence, board seats, and both NEW reference images. Baseline source preserved in c2r17.
Diagnosis: r16 coFlank adopts current sides on every pass, arrival ends at x-only crossing with a timed4s home; attackSide independently gives up at90ticks; the service guard clears the plan, and target/pair handovers reset it. r15 allowed reeling silhouettes to count as cover and picked fewer near-strike/recovery crossers; r16 exclusions + repeated lone-side changes can undo S2 brackets. Implement an explicit flank obligation released by an actual threatening attack, with safe service preemption retaining the obligation; authored reactions instead of identical blocked/hit_high poses.

Checkpoint1: persistent side-duty through real swing, clear service preemption WITHOUT adopting the current side, no lone-foe side churn; pending duty survives get-up/target phases. New auto-discovered enemy_crowd_reactions.js: recoil40f, fear45f, rally45f, brace40f, circling gait; only explicit AI calls use it, no combat/art clips overridden. Added compact living-marauder/skeleton tumble (same physics) for the horizontal-body/torch illusion. V1 smoke S1 13.64%(44), S2 47.44%(78), sk7 46.15%(13): S2 still unacceptable. V2 traces queued behind shared GPU work; no queue bypass. Contracts: new duty/service/pinned + legacy route geometry/trajectory/first swing/pair focus.

Checkpoint2: V2/V3 explicitly failed (S2 34.44%(90) /76.39%(72), S1 seed7 53.09%(81)/43.4%(53)); archived, no selected-pass claim. Traces identified two counter-crossers exchanging sides on neighboring depth lanes and pinning each other at the belt edge for~3s. V4 serialises ALL crossing approaches (including token holders and ordinary waiting-slot returns), lets the non-crosser threaten from the attack row without erasing his obligation, and suspends/restores an outer duty through pinned episodes instead of clearing/reassigning it. V3 downed-hero arc has>=2.1m exit and>=1.9m depth clearance; heat/pinned/first service intact. Own5contract suites pass; V4 smoke running.

Checkpoint3: V5 smoke S2 seed12345 one2o14.75%(61), minority .478/.474, firstp905.95s/control1.75s; S1 seed7 33.87%(62), minority .444/.409; sk12345 4%(25) but minority .214/.077 FAIL. Entrants now actually reroute before contact, preferring a walking-in ally over one already floored. Final adds a bounded side turn to an actual isolated duel after two completed same-side swings (never a standing foe with a floored/reforming comrade). This addresses minority shares without borrowing a partner from an existing bracket. Full frozen-source matrix is pending pose inspection; no broad pass claimed.

Source/evidence boundary: the final batch began before the last lone-duel turn correction (the shell had already read its driver). Its first3captures were completed on the earlier source and are retained under probe/before-duel-turn; they are NOT canonical. The remaining13load the frozen final source; the first3will be rerun after the pipeline. No active work duplicated or unrelated processes stopped.

Checkpoint4: the four-seed sweep exposed regression: final(pre-v6) S2 seed7 74.42%(86), despite V5 seed12345 success. Root cause: every original/fulfilled flank remained a permanent job; requiring ALL allies to have fulfilled before allowing actual-side adoption triggered counter-crosses after hero movement. V6 restores r15 actual-side adoption for ordinary/completed roles and protects ONLY unfulfilled opposite-side jobs. The first matrix is pre-v6 evidence, not canonical. Stopped only own final-evidence coordinator before gates; its active probes allowed to finish normally. Fresh smoke+matrix/gates/clips will follow exact frozen V6 source.

Checkpoint5 — selected final V6 (frozen): S1 seed7 14.89%(47), minority .364/.462; S2 seed12345 28.21%(78), minority .387/.273; S2 seed7 41.82%(110), minority .25/.5. This is materially better than V5 failed-seed regression but is NOT acceptance. Promised job persists to a threatening swing; ordinary/fulfilled positions adopt reality like r15. All6authored poses viewed at1600x900: recoil/fear/rally/brace/circle are distinct. First controlled inspection had the stage card still onscreen and was archived poses-banner-preview; the diagnostic now waits for the real card to clear. Final full16-seed matrix +3gates +6longclips +2pinned +clean6pose panel running via validated-run.sh. No renderer/shader/VFX changes, no GPU assets added; CPU decision cost not profiled.

Final contract audit caught one boundary: an inherited pending duty already on the correct side of a NEW target was being treated as an ordinary occupied flank. Kept the inherited pending flag until coThreat fires, and added the explicit target-handover regression assertion. First3matrix jobs were already loading, so those3will be archived/rechecked after the pipeline; subsequent13probes/gates/clips load this final source. No gameplay edits after this correction.

Final flow gates COMPLETE on frozen guarded V6: strict1P stage5 GAMEOVER on normal credits,0QAextras; full1P/full2P COMPLETE with1logged QAextra each.0softlocks,0page/console/game errors, RTX5070,0GPUevents. Stage sim seconds (1–5): strict249.5/571.5/449.5/519.5/191.5; full1P266.5/550.5/389.5/504.5/510.5; full2P298.5/602.5/424.5/712.5/783.5. S4 2P712.5<=~780 target (r16 782.5); no boss/art source edits. Long clips now capturing; final first3probe+controlled-pose provenance rechecks remain pending.

CORRECTION to the preceding gate entry: strict1P/full1P were error-free; full2P actually logged14repeated coBracket null-plan exceptions, despite completing/0softlocks. coKeep clears aiCo while one partner is dead/out, retaining aiCoDuty; restored2P adopted a completed duty via e.aiCo.side while aiCo was null. Added explicit reconstruction from the retained duty plus ordinary/pending partner-reset regression assertions. The failed full2P gate will be archived and rerun. This null-only guard is unreachable in fixed-roster god-mode probes/clips and 1P gates; their behavior is unchanged. First3target-handover provenance rechecks remain required. No other gameplay change.

Capture audit: S1/S2 melee clips and cross clip clean270/270readbacks. Initial skeleton pair rejected8striped+8black/270 fromframe254; reaction rejected90striped+61black/273 fromframe119 (its short3.99s encode is corrupt-capture fallout, NOT game evidence). Both gpuEvents[]empty, retained-context GPU corruption. Each will be archived and rerunONCE separately under the round rule; no forced-context tests or queue bypass. Natural reaction early clean frame12 shows a deep crouched brace next to Brann; complete motion proof awaits the clean retry. S1/S2 fullsheets and all4S2impact spike clusters viewed: normal contacts/knockdowns/trauma, no freeze/flash/blank.

### FINAL handoff — critic iter17
Evidence COMPLETE; acceptance NOT met.28valid captures =16probes +6long melee clips +2pinned +3flow gates +1controlled six-pose inspection. All canonical captures RTX5070,0page/console/game errors,0GPUevents; all saved readbacks clean. Six source hashes match final snapshots. All edited JS/MJS pass node--check with Node24.21.0;5contract suites pass, including inherited-duty handover, missing-plan partner reset, pinned suspension, actual-threat completion, first-swing service, safe downed-hero arc, serial crossings and fulfilled-role adoption. Static route trajectories44–57ticks, minimum radius1.718m (no body-floor rescue); this is NOT a claim of1.5s recovery in every moving fight.

Final gates: strict1P reachesStage5 and GAMEOVER with0QAextras; full1P COMPLETE/1QAextra; corrected full2P COMPLETE/2QAextras.0softlocks and0errors in all3. Corrected full2P stage times350.5/522.5/416.5/727.5/748.5s; S4 pace727.5<=~780. Earlier full2P with14null-plan errors is retained as gate/full2p-null-plan-rejected, NOT canonical; its712.5s S4 is superseded by727.5s. Null-only guard is validated by the fresh full2P and regression unit; it is unreachable in1P and fixed-roster god-mode probes/clips (pack.provenance documents the reuse). The first3probes that predated the earlier target-handover correction were separately archived and rerun on the final source.

Final unweighted four-seed means: S1 37.41% (total eligible185), S2 34.76% (306), skeleton-start35.44% (235),1P10.37% (434). S1/S2 regress against archived f19 means30.14/29.28%; the r15 S2 advantage is NOT recovered. Skeleton-start probes now120s rather than r16's60s and include following mixed waves: do NOT compare the mean as a like-duration initial-pair A/B. Coverage<=25% every run, minority>=.35, sustained bins<=40%, p90<5s and control<=6s all still fail somewhere. Pinned, pace, natural reaction,>=8s melee and flow gates pass. No new board score or7.5claim.

Manual review: all6canonical full-duration sheets (12evenly spaced MP4 frames incl first/last), both pinned sheets, all spike clusters, full-resolution reaction stills and all4reference panels viewed. All canonical MP4s freeze0/flash0/blank0. Retained impact spikes: S1 0; S2 9/4clusters; cross29/8; down0; skeleton11/5; reaction34/7; pinned-left8/3 and right3/1. They are weapon contacts, knockdowns, camera trauma and hit FX; the empty end tile in the left pinned flagsheet is montage padding, not a blank game frame. Reaction witness holds the new deep brace for19captured frames (~0.63s). Other reaction outlines are proved in the labelled CONTROLLED panel, not all claimed from this one natural event. The unselected initial skeleton clip still shows mostly two duels and reforms; neither it nor a finder-selected bracket proves sustained coverage. Compact living-foe tumble improves the flat airborne-body silhouette, but physics is unchanged and projected overlaps with background props / hero clusters can still occur.

Rejected captures retained: skeleton8striped+8black fromframe254; reaction90striped+61black fromframe119, both gpuEvents[]empty. Each rerun ONCE, now270/270 and273/273clean respectively, both8.88s. No forced context tests or queue bypass. Captures only through capture.mjs, port5193, max3own at once. No Blender/server/display/Git mutations; frozen bosses, Viper, marauder art, stage1 art, renderer/shaders/VFX untouched. CPU crowd-decision cost unprofiled; no global performance-pass claim.

Refs used (reference only, never shipped): docs/refs/c2/ai/crowd_bracket_2p.png and docs/refs/c2/ai/crowd_reaction_poses.png. refs_wanted=[]. Pack: progress/shots/enemies-ai/c2r17/{pack.json,validation.json}; table: probe/final-table.txt. Source/capture claims RELEASED. Process audit: no own capture/Blender/Chromium/perf jobs left; shared jobs/servers untouched. Next: independent board review of this exact pack; keep the failed seeds and acceptance booleans visible.

### Final four-seed and engagement-bin tables
|run|one-sided % (n)|minority per hero|first p90/max|control first/between swings|ee08 % (n)|outer/pinned|errors|
|---|---|---|---|---|---|---|---|
|final_s1_12345|53.85 (39)|1:0.455 (12/10), 2:0.3 (6/14)|6.2/6.3|1.65/5.12|6.56 (1630)|0/0|0|
|final_s1_2024|27.78 (36)|1:0.5 (11/11), 2:0.238 (5/16)|2.23/2.67|2.28/4.12|2.05 (1559)|0/0|0|
|final_s1_7|48.44 (64)|1:0.32 (8/17), 2:0.474 (9/10)|3.73/3.9|3.07/6.2|13.8 (2442)|0/0|0|
|final_s1_99|19.57 (46)|1:0.417 (10/14), 2:0.368 (7/12)|3.87/6.25|3.08/3.92|4.27 (1825)|0/0|0|
|final_s1p_12345|0 (62)|1:0.378 (14/23)|3.63/4.2|2.43/5.25|0 (1092)|0/1|0|
|final_s1p_2024|5.83 (103)|1:0.462 (21/18)|2.45/7.5|7.27/7.27|0 (1789)|0/0|0|
|final_s1p_7|14.18 (134)|1:0.25 (10/30)|5.07/13.27|8/8|0 (2089)|0/0|0|
|final_s1p_99|21.48 (135)|1:0.442 (24/19)|2.72/2.78|2.78/6.92|0 (2381)|0/1|0|
|final_s2_12345|30.95 (42)|1:0.261 (17/6), 2:0.368 (12/7)|3.02/3.02|1.35/6.08|2.47 (1051)|0/0|0|
|final_s2_2024|24.72 (89)|1:0.435 (10/13), 2:0.296 (8/19)|3.35/3.35|3.13/5.05|4.75 (2612)|0/1|0|
|final_s2_7|41.82 (110)|1:0.25 (21/7), 2:0.5 (12/12)|5.57/5.57|1.68/5.95|9.07 (2591)|0/0|0|
|final_s2_99|41.54 (65)|1:0.409 (13/9), 2:0.28 (7/18)|7.8/7.8|2.33/6.17|7.94 (2140)|0/0|0|
|final_sk_12345|30.43 (69)|1:0.231 (20/6), 2:0.478 (11/12)|2.6/4.23|1.85/6.7|2.43 (1977)|0/0|0|
|final_sk_2024|35.14 (37)|1:0.364 (14/8), 2:0.316 (13/6)|4.32/4.32|1.93/6.43|4.65 (1442)|0/0|0|
|final_sk_7|35.29 (85)|1:0.273 (16/6), 2:0.5 (6/6)|7.68/7.68|3.82/6.43|4.84 (2064)|0/1|0|
|final_sk_99|40.91 (44)|1:0.286 (15/6), 2:0.231 (6/20)|13.67/13.67|6.58/6.58|9.27 (2115)|0/1|0|

|run|0–1s % (n)|1–3s % (n)|3–5s % (n)|5–7s % (n)|7s+ % (n)|
|---|---|---|---|---|---|
|final_s1_12345|50.0 (6)|100.0 (6)|87.5 (8)|62.5 (8)|0.0 (11)|
|final_s1_2024|26.3 (19)|0.0 (8)|60.0 (5)|50.0 (4)|— (0)|
|final_s1_7|47.1 (17)|41.7 (12)|66.7 (15)|50.0 (12)|25.0 (8)|
|final_s1_99|31.8 (22)|20.0 (5)|0.0 (7)|0.0 (8)|25.0 (4)|
|final_s1p_12345|0.0 (4)|0.0 (20)|0.0 (21)|0.0 (10)|0.0 (7)|
|final_s1p_2024|0.0 (6)|0.0 (17)|0.0 (13)|14.3 (21)|6.5 (46)|
|final_s1p_7|35.7 (14)|33.3 (18)|0.0 (29)|17.6 (17)|8.9 (56)|
|final_s1p_99|0.0 (10)|0.0 (26)|15.8 (19)|27.8 (18)|33.9 (62)|
|final_s2_12345|22.2 (9)|12.5 (16)|50.0 (4)|100.0 (7)|0.0 (6)|
|final_s2_2024|28.6 (14)|0.0 (11)|40.0 (5)|10.0 (10)|30.6 (49)|
|final_s2_7|63.6 (11)|23.3 (30)|77.8 (18)|37.5 (24)|33.3 (27)|
|final_s2_99|50.0 (18)|30.0 (10)|16.7 (6)|0.0 (4)|51.9 (27)|
|final_sk_12345|50.0 (4)|35.7 (14)|0.0 (16)|7.7 (13)|59.1 (22)|
|final_sk_2024|23.5 (17)|87.5 (8)|— (0)|28.6 (7)|0.0 (5)|
|final_sk_7|50.0 (12)|16.7 (30)|29.2 (24)|0.0 (3)|75.0 (16)|
|final_sk_99|0.0 (7)|27.3 (11)|69.2 (13)|41.7 (12)|100.0 (1)|

