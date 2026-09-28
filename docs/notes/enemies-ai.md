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
  progress/shots/enemies-ai/r5/spc_<tag>_<id> (shared :5173 server only). Baseline running.
- R5 S2: WRITTEN distinct-x SLOTS (rings 1/1.43/1.86/2.3, cap 4.4), attackSide queue lane (both flanks busy → queue XSEP behind) + yield (don't cross hero column if an idle ally waits on the free flank: release token), steer x-lane + hero-column (HCOL 0.75) at goal, laneFree strike gate, separate() soft x push (XSEP 0.95, ZVIS 3.4). BASELINE 40 s: crowd pairX08 33/55 heroX06 4/55; coop pairX08 42/115 heroX06 28/115.
- R5 S3: iter results 40 s (pairX08/contacts, heroX06): c crowd 15/57 coop 17/114 · d (per-flank slot.x lanes) crowd 11/47 coop 46/114 (crossing attacker stalled by x push) · e (only circling foes slid) crowd 6/48 coop 73/125 · f (co-op: no flanking cross; queued/busy flank → yield token) crowd 8/41 coop 44/110. Coop = two heroes 4 m apart with rings interleaving → g: slot cost +2.5 between heroes (waiting foes wrap outside) + global 1D goal-x relaxation across both heroes' rings + frontReady cooldown 40.
- R5 S4: g crowd 6/51 coop 37/106; h (+no cross-hero hand-over in co-op balance) crowd 9/46 coop 40/114; i (waiting goals ≥1.6 m from every hero) crowd 8/48 (pairX06 4) coop 25/115 (pairX06 18, heroX06 8). bal a (mostly i code) 40 s: crowd 9/68.1 · knight 6/67.5 [8,4] · coop 12.8/79.3 → threat intact. Viewed spc_h_coop/spc_0001 (views 1): coop mass in centre while a hero is down. NEXT j: front-row hand-over (director.frontFoe + _lastGo; outer attacker walking in past an inner waiting ally releases token, sets ally cooldown 0).
- R5 S5: 80 s A/B (pairX08/contacts): hand-over ON crowd 20/116 (pairX06 12) coop 46/249 (pairX06 33) vs OFF crowd 24/91 coop 60/260 → keep. m80: + reeling-lane hold (director.reeling) + brisk pass speed 1.3.
- R5 S6: m80 crowd 21/103 (pairX06 13) coop 30/235 (pairX06 21) · p80: global lane pass clamps goals to the view (kit's view clamp collapsed outer lanes).
- R5 S7: p80 crowd 23/105 (pairX06 12) coop 49/230 (pairX06 29; noisy). Pooled m80+p80: crowd 21% pairX08 / 12% pairX06, coop 17% / 11% (baseline 60%/37% pairX08; critic pairX06 37%/53%). Converging → final bal b + captures r5/crowd, r5/coop (--warm 8000).
- R5 FINAL: bal b (40 s per hero-min hits/dmg): crowd 12/78.6 · knight 7.5/87 [8,5] · coop 9/52.5 · viper 15/62.4 → threat intact. Captures r5/crowd + r5/coop (warm 9 s, 60f×66ms sheet+mp4, 0 err). Viewed both (views 3): crowd lanes readable; coop tiles 9-12 still show a 3-4 body bunch on the right flank (waiting crowd of 2nd hero). <10% target NOT met (crowd ~21%, coop ~17% pairX08; noisy ±5 pp run-to-run). Progress → critic iter 5. No servers started; all my capture processes exited. Next ideas: per-flank waiting-crowd cap (excess foes wait on the far side / off-lane further out), faster separate() x push for circlers, token priority to innermost lane.

## CRITIC r5 (2026-09-28)
- S1: queued fresh captures on shared :5173 → progress/shots/enemies-ai/critic-r5/{crowd,coop,viper,brawl} (60f×33ms, warm 9 s/6 s/14 s, sheet+mp4), spc_crowd/spc_coop (40 s), bal_crowd/knight/coop (40 s). Two sequential queues (2 capture slots).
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
- S1: queued fresh captures on shared :5173 → progress/shots/enemies-ai/critic-r5b/ (qE: brawl warm 19 s, crowd, coop
  60f×33ms sheet+mp4, wave_s41 60 s; qF: viper, spc_crowd/coop 40 s, bal crowd/knight/coop 40 s). Runners in session scratchpad qE.sh/qF.sh.
- S2: brawl (stage1 bot warm 19 s, 60f×33ms) done: 0 page err; console 2x '[KCA:level.spawn] spawn stalled: marauder' again. Wave only arrives at right edge in last tiles (3 pale marauders). Queued brawl2 (warm 21 s, step 66). Views 2.
- S3: crowd capture 0 page/console err; spc_crowd 40 s: contacts 52, pairX08 8 (15%), pairX06 7, heroX06 2 (4%), minPair 1.16, under1 0, bothSides3 7/9, max 2/swing. Viewed crowd sheet + blind (frame_0030, progress/compare/enemies-ai-r5b) — judged A 9 (bold, clear), B 5 (5-body knot, small washed figures, hero not findable in 1 s), C 7 (GA-clear spacing). Views 4.
- S4: key: ours = B → ours BELOW SoR4 (9) and BELOW GA (7). crop crowd/crop_knot.png: skeleton stands exactly in front of the viper on the same screen column (viper hidden but for green limbs), both on the hero's right; figures flat pale. Views 5.
- S5: all queues done, all 0 page err (brawl/brawl2 console: 2x LevelDirector 'spawn stalled: marauder' each). spc_coop 40 s: contacts 129, pairX08 13 (10%), heroX06 16 (12%), bothSides3 0/2, max 3/swing. wave_s41 60 s: pairS08 16/166 (9.6%, reproduces builder), raw pairX08 44/166, enterX08 9. bal 40 s per hero-min hits/dmg: crowd 10.5/84.6 [knight 5/3/35, skel 4/3/17, maraud 2/1/4.4, viper 0 attacks] · knight 4.5/51 [11 att/3 hits, 8 blocks] · coop 13.5/75.5 [maraud 20/12/80, viper 9/5, skel 1/1].
- S6: brawl2 (warm 21 s, 60f×66ms, views 6): wave-1 marauders now enter in distinct screen lanes (r5 clump FIXED) but loiter ~6 m right of the idle bot hero for ~3 s; right pair touching in tiles 9-12. coop sheet (views 7): three separate knots, left 3-body overlap, all foes pale cream. Pressure probe (scratchpad crit_press.mjs, stage1 seed 41, 60 s → critic-r5b/press_s41/press.json): on-screen→first-attack latency per foe 0.7/4.3/8.3/5.5/12.7/4.3 s, 22% of standing on-screen samples are >4.2 m from a hero and not attacking (entry/column-follow slowdowns 0.3-0.45x suspected), no ≥2 s no-contact gaps.
- FINAL: FAIL avg 6.5 (craft 7, light 6, read 5, juice 7, brief 7, innov 7). Blind: ours below SoR4 and GA. GAP: contact-range screen-column stacking in the crowd (spc_crowd pairX08 15%/pairX06 13%; crop_knot skeleton hides viper). No processes left running.
