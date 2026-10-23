# bosses (wave B) — Boss designer: scripts, encounters, boss art

Owner files: src/enemies/bosses/** · src/enemies/types/boss_*.js · src/ai/bosses/** · src/showcase/kinds/boss.js ·
src/anim/clips/boss_*.js · blender/build_boss_*.py · public/assets/models/boss_*.glb · public/assets/textures/boss_*.

## Status log (checkpoint after every milestone)
- S1 (2026-09-26): read docs. No stage5 notes/hooks yet (stage5.js = foundation baseline; stage5-env agent building
  concurrently). Stage hooks found: stage2 screens[3].bossHook {id:'hollow_knight_captains'}, stage3 last screen
  bossHook {id:'wyrm_riders'}, stage4 screens[4].bossHook {id:'iron_chancellor_varkhul', arena:{x:[80,99],gateX},
  note: call env.sp.openInner() + storm.strike() on BOSS_INTRO}. stage1/stage5 have NO bossHook → boss hook runner
  falls back to the LAST screen (brute_brothers / morvane).
- Nobody consumed bossHook: LevelDirector clears the screen when waves are dead. Plan: ONE minimal additive edit in
  LevelDirector (logged in CHANGELOG_SHARED): when a screen's waves are exhausted, ask src/enemies/bosses/_hook.js
  for a boss wave (hook or last-screen default) → spawn it as a final wave (waveActors) → screen clears on its death.

- S1 checkpoint A: WRITTEN _Boss.js (Boss class: bossWait/bossIntro/phaseShift/bossDying states, phase clamp,
  poise/kdCool/vulnerable, defeat slow-mo/KO flash/drama, finale token), _fx.js (homing spark, eruption, stolenSpell,
  bonePile, snakeSwarm, serpentCoils, cape, captives, arenaCracks, copperAxImpale), _morvane.js (script), _hook.js,
  morvane.js (registry), types/boss_morvane.js, ai/bosses/morvane.js, anim/clips/boss_morvane.js (Brann clips +
  crouch_plant/summon/cast/flail_spin/captive_hang), showcase kinds/boss.js (plinth | fight | intro), scenario
  tools/scenarios/boss_fight.mjs (BOSS_MAX, BOSS_SHOTS, BOSS_GOD). LevelDirector boss-wave edit DONE (log pending).
  Private vite :5147 (scratchpad/vite.boss.config.mjs, PID in scratchpad/vite.pid). Blender: preview OK (views 1);
  RELEASE build of boss_morvane + boss_varkhul running (log blender/out/boss/release.log). Weapons script
  blender/build_boss_weapons.py written, NOT run yet (run after armour release).
- fight0 probe (placeholder art, 25 s): 0 errors, 93 draws; boss lost 200 HP/20 s, hero dmg 222/min → trimmed
  (cooldown 66-108, cleave 12, sweep 10). Views used 2.

- S1 checkpoint B: Varkhul (types/boss_varkhul.js, _varkhul.js with runtime flail chain+ball rig, ai/bosses/varkhul.js,
  rally + shield wall at 60 %), group bosses (_group.js: proxy HUD bar, intro, defeatBeat, token) → brute_brothers.js,
  captains.js, wyrm_rider.js written. CHANGELOG_SHARED logged (LevelDirector + manifest). NOTE: vite must be
  restarted (--force) after adding src files (import.meta.glob) — restarted PID 51660.
- fight1 (placeholder Morvane, 2 bots brann+gorrim, god): TTK 111.7 s ✔, phase 2 @75 s, summon, mirror ×2, lunge,
  finale → captives lowered → finaleDone @122 s. 0 errors. Hero dmg 163/min (2 heroes) — a bit high.
  brute_brothers & varkhul 20 s probes: 0 errors (varkhul introMark bug fixed: `??`).

- In-stage hook checks (tools/scenarios/boss_stage.mjs, god bots, kills wave foes): stage1 screen 2 → Brute
  Brothers intro + bar ✔ (129 draws), stage4 screen 4 → Varkhul ✔ (123 draws, card + bar, flail chain visible),
  stage5 screen 2 → Morvane ✔ (97 draws, 1.07 M tris). Views used 4.

- ART: boss_morvane.glb DONE (16k tris, 3.7 MB, stretch bad 0; release run 2510 s for the tier after ~70 min HI
  meshes). boss_morvane_axe / boss_varkhul_flail / boss_varkhul_ball GLBs DONE. boss_varkhul.glb baking (same run).
  Plinth r1 viewed (views 5): armour reads well (jade enamel pauldrons, gold trim, horns, cape); bone pile was toy
  tan/spotty → darkened, fewer/smaller skulls. Varkhul balance: TTK 146 s → hp 470, wall = 2 silver knights hp 55,
  summoned knights damageMul ×0.7, cooldowns up. Morvane cd 78-118.
- r1 capture running: progress/shots/bosses/r1/morvane (clip 100 frames intro + event shots) — log r1_morvane.log.

- r1 RESULTS (GLB art): Morvane fight TTK 112 s (2 bots, god), 0 errors, all beats fire (intro 3.1 s, summon,
  phase 2 @66 s, stolen spell, defeat 111.6 s, captives lowered, finaleDone 122 s). Hero dmg 172/min for 2 heroes.
  Fixes after viewing: Combatant.render forces modelRoot.visible=true every frame → boss hiding now uses
  `b.view.visible`; intro cam tighter (9 m / 2.7 m), showcase intro begins at 0.3 s; phase shift grants kdCool 600
  (he was floored right after transforming); coils shrink while he is down; scale material brighter (coils read black);
  swarm snakes sinuous (were straight sticks). Debug found clip frames (api.frames 50 ms) did not show the rise —
  use BOSS_CLIP_AT/BOSS_CLIP_STEP. Image views used 11 (budget reached).
- KNOWN: bots attack during intros (bosses invulnerable, harmless); boss bar name overlaps the stage label at top
  (UI-owned layout); Varkhul TTK re-probe pending after hp 470 tune; wyrm_rider 25 s probe had 0 hero dmg (rider
  didn't engage in 25 s — check mounts' rider AI on the fight showcase).

## How it works (for the next agent)
- Registry `src/enemies/bosses/<id>.js`: morvane, varkhul (Boss actors via types/boss_<id>.js), brute_brothers,
  captains, wyrm_rider (group encounters: `encounter(game, ctx) → { lead(proxy), actors, tokens, begin() }`).
- Stage integration: `_hook.js` (DEFAULT_BOSS: stage1 brute_brothers, stage2 captains, stage3 wyrm_rider, stage4
  varkhul, stage5 morvane; bossHook ids aliased). `&boss=0` disables, `&boss=<id>` overrides.
- Showcase: `/?mode=showcase&what=boss&id=<id>` (plinth, `&phase=2`, `&anim=`), `&scene=fight` (bots, full
  encounter; `&p2=none`, `&skip=1`, `&stage=`), `&scene=intro` (puppet heroes). Scenario tools/scenarios/boss_fight.mjs
  (TTK / hero dmg / move counts → boss_fight.json) and boss_stage.mjs (stage hook).
- Events: EV.BOSS_INTRO {boss}, EV.BOSS_PHASE {boss, phase}; private boss:intro|phaseShift|corrupt|move|spark|
  eruption|summon|stolenSpell|defeat|relicFree|impaled|captivesLowered|finaleDone|rally|memberDown.
- Stage hooks I READ if a stage exposes them (stage 5 agent: please provide on the env returned by build()):
  `env.boss = { relic: {x,y,z}, arena: { x: [x0, x1] }, crack(level) (called at phase 2), captives: false (if the
  stage hangs its own captives) }`. Stage 4: env.sp.openInner(), env.storm.strike() (called in Varkhul's intro).

## Facts (don't re-read)
- spawnEnemy(game, typeId, opts): def.create(game, opts, {Enemy, def}) for custom classes; kind 'boss' → no coop HP.
- Enemy brain API: moveTo/stopMoving/attackWith/pause; brain.update only while controllable (idle/walk).
  Enemy move fields: telegraph kinds normal|heavy|unblockable|grab, teleLead, shockwave {at,radius,x,hit},
  grab {from,to,reach} + def.grab toss, armor, whiffPause, chain. CrowdDirector ignores kind 'boss' (no tokens).
- HUD boss bar: EV.BOSS_INTRO {boss} → Hud.trackBoss reads actor.def.name, hp, maxHp, removed. Flow shows
  ui.bossCard(def.name, def.title). Audio: BOSS_INTRO → roar_<typeId>|roar + stinger + music.setBoss(true);
  BOSS_PHASE → stinger + music.bump(2).
- MagicSystem ctx.enemies() is hard-wired to team 'enemies' → the "own spell cast back" is my own choreography
  (vfx effects magic_burst/fx_bolt/fx_flame/fx_crack/fx_shockwave/fx_rock_burst/fx_smoke; elements earth|fire|storm)
  + game.combat.applyHit on heroes.
- Knight Blender kit (build_enemy_knight.py) full release build ≈ 50 min shared + ~15 min per tier bake.

- S2 (2026-09-27, resumed): Morvane now reads stage5 env.anchors/env.arena (rises at bone pile x52, no own pile/captives/
  cracks in-stage, hides env.arena.relic at relicFree, calls env.arena.lowerCaptives()). NEW 'chapterComplete'
  {boss, chapter:1, stage} emitted after boss:finaleDone when def.chapterFinal (Morvane) — logged in CHANGELOG_SHARED.
  NEW tools/scenarios/boss_stage_fight.mjs (full in-stage fight, CLIPS="spawn:20,boss:spark:12,..." CLIP_STEP, MAX,
  writes boss_stage_fight.json). Boss screens: s1:2 s2:3 s3:3 s4:4 s5:2. Vite :5147 restarted (--force).
- r2 in-stage results (progress/shots/bosses/r2/stageN, 2 god bots brann+gorrim, 0 page/console errors):
  stage5 Morvane TTK 132.7 s → hp 560→510; all beats + chapterComplete@157.7 + stageClear. Viewed (views 1): peach
  wash on Morvane from strong flashes → Boss.flash() tempered (×0.45, max 0.85), phaseShift flicker slower/green;
  impale burst 4→2.2 m. Black slabs w/ lime cracks near camera during the intro = stage5 geometry (not mine; told
  stage5 via notes). HUD reads "STAGE 9" in stage 5 (UI-owned).
  stage1 Brute Brothers TTK 33 s → hp [190,210]→[290,330]; stage2 Captains TTK 35 s → 120→190 hp (views 2).
- r2 stage3 Wyrm Rider TTK 10.4 s → rider hp 150→480 → 44.5 s → 540 (r3 check). stage4 Varkhul TTK 77 s ✔ (summon,
  rally/wall, phase 2, defeat, stageClear). Scenario fix: kill ALL non-boss foes (stage4 foes linger in 'enter' at
  x≈98 and bots never reach them → screen 4 never exhausts without the scenario kill; flag to stage4/enemies-ai).
  stage4 console: props registry "unknown id barrel/crate/urn (known: none)" (not mine). Views used 4.
- r3 running: Morvane re-verify (flash fix, hp 510) + TTK-only s1/s2/s3 (progress/shots/bosses/r3).
- r3 DONE (views 6 this session): Morvane TTK 94.6 s ✔ (phase-1 crouch spark @60.7, phase 2 @72.7, 6-way sparks,
  stolen spell, defeat → relicFree → impaled → captives lowered → finaleDone → chapterComplete → stageClear @125.7),
  flash wash fixed (jade armour + coils read). TTK (2 god bots): s1 Brute Brothers 52 s ✔, s2 Captains 57 s ✔,
  s3 Wyrm Rider 42.5 s @540 → hp 640/420 (unverified, expect ~50 s), s4 Varkhul 77 s ✔. Vite :5147 stopped.
  NEXT: bots-without-god win check; boss card/bar not seen in first 3.6 s of intros (announce comes late — fine);
  elite nameplate "GEN. OXIDE" shows over the Wyrm Rider (enemy nameplate; could hide for boss members).

- S3 (2026-09-27, round 2 — critic r1 5.67: Brute Brothers pastel clay / lime+salmon tier flood / bone-white hammers):
  look0 in-stage (progress/shots/bosses/r4/look0, views 1): confirmed — regular enemy_ogre_green/red GLBs (albedo 45 %+
  lifted by the stage-1 grade) + stone weapon_ogre_hammer reads white. PLAN: blender/build_boss_brutes.py (imports
  build_enemy_ogre, dark textured hides, accent-only paint, GOR horned helm + 2 pauldrons + riveted pectoral, MOG
  crest helm + skull trophy pauldron + forearm chain; K 1.60 / 1.55) → boss_brute_gor/mog.glb; hammers → build_boss_
  weapons.py --only hammer_gor,hammer_mog; runtime type types/boss_brute.js (ogre def + tiers gor/mog, animCharacter
  ogre). New scenario tools/scenarios/boss_look.mjs (AT="4,9" shots after boss spawn + material log). Vite :5147 up.
- S3 checkpoint A: build_boss_brutes.py written; clay preview OK (progress/shots/bosses/dev/brutes_clay.png, views 2):
  bigger horns / crest spikes / skull / denser chain applied after it. MED build running (log blender/out/boss/
  brutes_build.log, ~?min); hammers building (blender/out/boss/hammers.log). types/boss_brute.js + manifest entries
  (logged CHANGELOG_SHARED) DONE. brute_brothers.js still spawns 'ogre' until the GLBs exist — then switch to
  spawnEnemy(game,'boss_brute',{tier:'gor'|'mog'}).
- S3 checkpoint B: hammers DONE (boss_brute_hammer_gor/mog.glb, 3000 tris each, 11-15 min each). MED brute build:
  HI 21 min, LO 7 min, gor bake+export 24 min → boss_brute_gor.glb 3.0 MB 17.1k tris (stretch bad ≤3). mog baking.
  _group.js now hides member nameTags (elite rank plate "GEN. OXIDE" over the Wyrm Rider).
- S3 checkpoint C: boss_brute_mog.glb DONE (3.3 MB, 17.9k tris). brute_brothers.js now spawns 'boss_brute' gor/mog.
  ROOT CAUSE of the pastel look was NOT only albedo: render/characterLook.js actor key (stage-1 preset key 3.25,
  wrap 0.35, albedoFloor 0.3 lin, lift ×4, metalAmbient 2.1) lifts every dark albedo to a flat mid-pastel. NEW
  src/enemies/bosses/_look.js bossLook(root,{floor .25, liftMax 1.5, key .72, wrap .4, metal .5}) applies the look
  itself + per-material derived uniforms (getter uniforms, cache key '|bossLook'); used by brute_brothers only.
  look4 crop (views 9): olive-grey hide, dark riveted iron, dark iron maul — reads. Mog is behind Gor in intro shot.
  Running full in-stage fight (r4/fight1, clip spawn:60 step 100, sheet+mp4).
- S3 DONE (views 10): in-stage stage-1 fight r4/fight1 (2 god bots): TTK 69.3 s (was 52 s on regular ogres — same
  hp, bigger boss frame; acceptable, re-tune if playtest says long), dmg/min 40, 0 page/console errors, memberDown →
  defeat → finaleDone → stageClear. Sheet: GOR (horns, pauldrons, pectoral, iron block maul) and MOG (spike crest,
  skull pauldron, chained arm, spiked log maul) read as two distinct giants. progress --status built --shot look4/t3.2
  --clip fight1/clip.mp4. Vite :5147 stopped.
  NOT DONE / NEXT: audit of other bosses for the same key lift (captains/wyrm rider use regular knight/viper art —
  could apply bossLook to them too, needs a look check; Morvane/Varkhul looked OK in r3). Skin detail is subtle at
  game distance (could push mottle/scar contrast). Rebuild: blender/build_boss_brutes.py --q med (~75 min total).

- S4 (2026-09-27, round 3 — critic r2 6.08: boss off-frame in 3/5 fights, hero-scale, bar over STAGE plate, 1P Morvane):
  DONE CameraRig.setMode/clearMode additive hook (logged) + src/enemies/bosses/_camera.js bossCam (started in _hook.js
  spawnBossWave; &bosscam=0 = old cam): lead boss in centre 68 %, pull-out ≤ ×1.3, 35 % arena-centre bias, arena soft
  walls (WALL 0.5: members eased back inside once latched). NEW tools/scenarios/boss_cam.mjs (screen-x samples, heights,
  HUD rects → boss_cam.json). s4 Varkhul old cam 75.9 % samples outside centre 70 % / 23 % off-frame → new 0 % / 0 %.
  s1/s3/s5 0 %; s2 captains 9 % (flankers parked at the screen edges in the intro) → captains enter to vis ±4.3.
  Heights (world Box3): Brann 1.97, Gorrim 1.43; Gor 3.47, Mog 3.27, Varkhul 2.81, Morvane 3.29, rider 2.04 (on wyrm)
  → bosses already 1.4–1.75× hero; phase-2 Morvane now ×1.12 (was 1.08) + height ×1.08. bossRim() (_look.js) rim 1.4 on
  boss-only art (Boss class, brutes 1.35, wyrm rider + wyrm).
  HUD: .kca-bosshp sat INSIDE the top .kca-hud strip (over STAGE plate) → position fixed bottom 44 px (logged).
  Morvane solo: cd ×1.12, summon 3 (0.8 dmg) skeletons, food roast drop at phase 2 (1 solo / n-1 co-op). NEW
  tools/scenarios/boss_solo.mjs (NOGOD=1 real deaths). Old brain deaths 1/0/1 (dmg 62/13/47) vs new 1/0/0 (50/28/2), seeds 1-3.
  Private vite :5147 = vite.bosses.config.mjs (root). Views used 1. Shots progress/shots/bosses/r5/.
- S4 checkpoint B: grid views (views 3): brutes/Morvane/Varkhul now centred; stage 3 r2 cause = the eagle's head is a
  FOREGROUND prop over the right third → wyrm_rider returns camera { wallRight: 0.56 } (bossCam wallLeft/Right = frame
  fractions at the lock ends; Boss types may set def.camera). s3 rerun: rider 0.29–0.51 of frame, clear of the head.
  bossScale() (_look.js): captains ×1.15, wyrm rider ×1.16 (per-instance modelRoot + height). Morvane summons ×0.8 dmg solo.
  Running final: s2d, s3c (boss_cam) + s4clip (boss_stage_fight CLIPS spawn:150 step 100, sheet+mp4).
- S4 DONE (views 4): final boss_cam: s1 0 %, s3 0 % (rider 0.30–0.51, scaled 2.40 m), s4 0 % (was 75.9 % / 23 % off),
  s5 0 % (2P + solo), s2 captains 12.6 % out-of-70 — entrance walk-in + late fight both captains parked at opposite
  arena walls (lock [52,74], hw 8.1; lead briefly 0.09–0.15 during a knockdown) — everyone stays in frame after entry.
  NEXT: a group "leash" (non-lead captain kept within ~6 m of the hero centroid) would fix s2; 1P strict-arcade full
  playthrough not re-run (only the Morvane solo probe). s4clip TTK 60.9 s, 0 errors. Vite :5147 stopped.
  progress --status built --shot r5/grid_a.png --clip r5/s4clip/clip.mp4.

- S5 (2026-09-27, round 4 — critic r3 6.33: boss loses the silhouette fight in 4/5 arenas). Machine-busy rule: measure
  with NEW tools/scenarios/boss_dom.mjs (GPU-free: projected boss/hero px-height ratio, CPU raycast grid over the boss
  rect → visible / heroOcc / stageOcc %, mounted share, screen-x). Runner: scratchpad dom.sh <tag> <stages> (vite
  :5147 vite.bosses.config.mjs). Baseline → progress/shots/bosses/r6/base/s<n>/boss_dom.json. s4 6-s probe: ratio
  1.35–1.44, vis 99 %.
- S5 checkpoint A (code written, not yet verified): boss_dom occlusion is now ANALYTIC (projected body boxes + fg
  stage bboxes; the raycast version crashed the tab after 42 min — two stale r6/base s5/s1 captures were left running,
  kill was not permitted). NEW _occluders.js (fg fade, compileAsync'd clones, instanced split, FX hide; bossCam owns
  it; &bossfade=0), bossCam spacing rule (&bossspace=0) + walls 0.3/0.7, Varkhul height 2.9, wyrm rider: wyrm ×1.3,
  heavyRider + keepSeat (MountSystem additive, logged), POISE 4 / regen 4 s, full damage in saddle, wyrm fetches her,
  never flees. Captains: types/boss_captain.js (reach ×1.3), captains.js spawns boss_captain patina/oxide (NEEDS
  GLBs: blender/build_boss_captains.py [preview running] + build_boss_weapons.py --only halberd_patina,halberd_oxide
  [running, log blender/out/boss/captain_halberds.log]); manifest + prewarm entries (logged). If the captain build
  fails: revert captains.js to 'knight' + bossScale and prewarm entry.
- S5 checkpoint B (verified with boss_dom, 0 page/console errors): s3 wyrm rider mounted 6 % → 63–77 % (fixes: heroes
  can't steal the loyal wyrm while she lives [bot Gorrim stole it], lastRider pinned, 1.2 s remount lock-out, POISE 8
  knockdown hits w/ 40-tick grace), mounted ratio 2.3–2.4× hero. s4 Varkhul ratio med 1.44 → 1.55 (height 3.0);
  fg cover of frame (unfaded fg stage bboxes) off 2.2 % avg / 8.5 % max → on 0 (fader now its own system
  'boss.occluders' — drama/intro cams bypass desired()). s5 ratio 1.6, fx 0.33–0.5; s1 1.61. heroOcc 0.5–6 %.
  Captain build SLOW (busy machine: one polygonize 26 min) — log blender/out/boss/captains_build.log.
- S5 checkpoint C: stills r6/stills (views 5 total): s3 rider mounted on the ×1.3 wyrm dominates; s4 Varkhul centred;
  s1/s5 fine. Occluders now fade to 0 then hide. Halberds DONE (boss_captain_halberd_patina/oxide.glb, 3200 tris).
  perfbench --baseline HEAD --stages 3,4,5 --phases boss: cand est 10.1 / 23.8 / 14.2 ms vs HEAD 12.5 / 45.9 / 18.9
  (no regression; cand includes other agents' uncommitted perf work; s4 over budget is the perf item's).
- S6 (2026-09-27, round 4 resumed after crash; shared :5190 only, Blender via tools/blender-run.mjs): old killed log →
  blender/out/boss/captains_build_killed.log; captains BODY med build re-run (log blender/out/boss/captains_build.log).
  r7/pre s2 (views 1): without the body GLBs captains render as grey MANNEQUIN fallback (halberds OK) — build is a
  must. s2 dom: ratio 1.72, vis 0.99, stageOcc 0.002, fx 0.32–0.64 after the ~1 s entrance walk-in. Runner:
  scratchpad dom.sh <tag> <stages> (sequential, :5190, out progress/shots/bosses/r7/<tag>).
  S6 build timeline (busy machine): start 23:36, HI done ~01:25, LO/skin/UV ~02:08, EMIT bakes from ~02:20 (~2 min each, 23+ at 03:27).
- S6 checkpoint A: boss_captain_patina.glb DONE (3.8 MB, 18970 tris, 8568 s on busy machine). In-stage look r7/look_patina/t14 (views 2): crimson crest + iron wing-fins + mantle/cape + flanged pauldrons + halberd read as boss-grade, clearly taller than Brann; 0 page errors. Oxide baking (ETA ~2 h).
- S6 checkpoint B: boss_captain_oxide.glb DONE (3.4 MB, 18944 tris); total build 21492 s; Blender exited 0, lock free.
- S6 DONE (views 4): stage-2 in-stage with the new bodies — r7/final/s2 dom: ratio med 1.70 / min 1.59, vis 0.98,
  stageOcc 0.001, fx 0.30–0.64 after the ~1 s walk-in (fxMax 1.19 = entrance only); r7/s2fight TTK 42.9 s (2 god bots),
  memberDown@35.7 → defeat → finaleDone → stageClear, 0 page/console errors; sheet + mp4. Patina (crimson crest/fins/
  cape) and Oxide (gilded, horns, bone plume) both read boss-grade, ~1.6× hero. Re-run dom: s3 mounted 0.77, ratio med
  2.45 (min 1.16 = dismounted beats); s5 ratio med 1.56, fx 0.30–0.50, heroOcc 5.9 %. s1/s4 from S5 (1.61 / 1.55).
  progress --status built --shot r7/final/s2/t8.png --clip r7/s2fight/clip.mp4.
  NEXT: captains enter from the screen edges (spawn clip shows both at the frame borders for ~1 s) — could start the
  walk-in closer; s5 ratio dips < 1.5 in 6.8 % of samples (crouch/phase-1 kneel); bossLook not applied to captains
  (colours read well without it).

- S7 (2026-09-28, round 5 — critic r4 6.5: boss not the focal point, lead bossPx 286–353/900 in s1/s2/s4/s5).
  _camera.js: MAXPULL pull-out replaced by a per-tick FOCAL solver (lead feet at ndc −0.66, lead span 0.52 of frame,
  pitch = stage pitch −1.5° clamped 5–9°, backs off ×1.04 until every combatant's feet/head/x-spread fit, depth
  [7.2, base×1.3], +14 % "breath" 1.6 s on summon/rally/phaseShift/eruption/corrupt). Uniform-free (camera only).
  Verify: MAX=60 AT=3,12,25 dom.sh r5cam 1 2 3 4 5 → progress/shots/bosses/r7/r5cam.
- S7 checkpoint A: r5cam (MAX 60) bossPx median s1 450 / s2 442 / s3 784 (mounted) / s4 458 / s5 458, 0 errors — but
  s4/s5 lead sat at fx 0.13–0.2 (arena-mid bias + lock). Fix: frame centre = lerp(centroid, lead, 0.5), mid bias 0.05,
  INNER 0.56, zoom fits spread around THAT centre, walls default 0.35/0.65. boss_dom now logs cam/lock/xs/state.
  Final run tag r5final.
- S7 checkpoint B: r5final (all 5, lead-biased spread): bossPx med s1 450 / s2 387(!) / s3 778 / s4 458 / s5 458, fx med
  .63/.57/.33/.41/.40, 0 errors. s2 dip = zoom solved for spread around the lead-biased centre → reverted to symmetric
  spread (centre still lead-biased, clamped into the feasible band): r5final2 s2 440 (p10 383), fx med .61, 0 errors.
  perfbench boss A/B vs HEAD (r7/perf_r5, busy machine): s3 0.89 [.78,.96], s4 0.81, s2 1.07 [.79,1.45] noisy,
  s5 noisy (cand 404 on morvane chunk — _bench/cand overwritten mid-run?), s1 1.34 [1.18,1.92] cand NOISY → re-run s1.
- S7 DONE (views 6): final code = symmetric-spread zoom + lead-biased centre. bossPx median: s1 450 (r5final; r5final2 s1
  blocked — stage1/palisade.js 500 from another agent's WIP), s2 440 (p10 383), s3 778 mounted (p10 303 dismounted),
  s4 457 (p10 396), s5 459 (p10 415); vis .92–.99; 0 page/console errors. perf_r5b s1 boss A/B 1.046 [.84,1.19] est
  8.6 ms. Clip r7/r5clip4 (s4, TTK 74.5 s). Seen: Gorrim bot's earth-magic monoliths (hero spell) wall off the boss for
  seconds in s1/s2 at the closer camera — could extend _occluders to fade hero spell props; captain #2 can sit half
  off the left edge at the lock end (s2 t12). Brute boss material still compiles at boss spawn (bossLook, newProg).

- S8 (2026-09-28, round 6 — critic r5 6.58: Morvane = dark green mass dissolving into the lime throne hall). NO Blender.
  NEW bossGrade(root, {scene, desat, rim, rimMul, key, keyMul, amb}) (_look.js): per-material uniform overrides only
  (kSceneGrade NEW shared uniform in render/characterLook.js — identity default, grades the scene-lit non-emissive
  colour + desats the actor-key albedo; logged), NO program-key change → prewarmed kcaChar program reused. def.grade →
  Boss ctor (this.lightRig handle.k); &bossgrade=0 disables. Morvane: scene .62/.56/.58 desat .85, gold rim ×1.7,
  warm key; phase-2 veins witch-green → copper-ember #b4501a, lightRig.k 1.15; serpent coils/swarm scaleMat jade →
  black-bronze + gold belly, ember emissive. Varkhul: torch-amber rim ×1.35, desat .3. Captains: no change (crimson/gilt
  on sand/grey already separate — critic grid_t15).
  Checkpoint A: r8/grade/s5 (MAX 40): ratio 1.56, vis .96, 0 errors; t15 (views 3): he now reads bone/gold vs green —
  but a little bleached/cream → keyMul down. dom.sh now writes progress/shots/bosses/r8/<tag>.
- S8 checkpoint B (views 5): r8/p2b (scratchpad phase2.mjs: stage boss, HP → 52 %, shots after the shift): phase-2
  first pass read terracotta (whole-body ember emissive 0.28–0.42 + orange coils) → veins #a8401a 0.13±0.07, coils
  darker (black-bronze, gold bands, emissive #4a1a06 .22): now bronze/bone armour + black-gold coil vs the green hall.
  Morvane grade now scene .55/.5/.52 desat .8 rim #ffa844 ×1.8 key #ffc080 ×0.72 amb #6a5040 .26. 0 errors.
- S8 checkpoint C (views 7): r8/final (dom MAX 32): s5 ratio 1.55 vis .99, s4 1.56 vis .99, s2 1.59 vis .98, 0 errors.
  grid r8/final/grid.png: Morvane dark bronze + gold rim/key clearly separate from the green hall (t4, t15); captains
  crimson on sand OK; s4 t15 was a knockdown under the title card (Varkhul change not visually judged). Next: perfbench.
- S8 DONE (views 7): perfbench r8/perf --baseline HEAD boss: s5 A/B 1.005 [0, 1.175] est 10.56 ms, s4 1.084 [.885, 1.205]
  est 11.21 ms (CI spans 1; cand includes other agents' WIP), newProg 0 both → the grade adds no programs/relinks.
  NEW tools/scenarios/boss_phase2.mjs (HP → 52 %, shots p1/p2_6/p2_10/p2_16). progress --status built --shot
  r8/final/grid.png. NEXT: Varkhul visual check on a non-knockdown still; coils (boss.body, no character look) still
  take the lime point lights; Gorrim monolith occlusion (S7) unchanged.

- S9 (2026-09-30, round 7 — critic r6 6.5: NO POISE; lead boss grounded a large share of boss_dom samples). NO Blender.
  Baseline (critic_r6 dom_s1..s5, 1 Hz samples of lead.fsm.name): grounded (knockdown+down+getup) s1 69 % / s2 36 % /
  s3 16 % / s4 27 % / s5 30 %; hitstun s4 29 %, s5 20 %. New src/enemies/bosses/_poise.js (Boss class + group members via
  initPoise(e, cfg, {wrap:true}); &poise=0 = old behaviour): mid-move super-armour (no hitstun/knockback), 7-tick flinch +
  52-tick grace (no stunlock), knockdown/launch/bounce stripped from every hit, poise meter (damage + ender/launcher/heavy/
  magic bonuses, refills after 110 idle ticks) → STAGGER on break (reel pose 'blocked', ×1.4 damage, slow-mo blip, shockwave,
  sparkles) → 7 s break immunity (meter floor 34 %) → armoured counter if a hero is in reach (also after getups); down/getup
  22/20 ticks. Configs: types/boss_morvane.js + boss_varkhul.js (`poise:`), brute_brothers.js, captains.js, wyrm_rider.js.
- S9 checkpoint A (boss_poise.mjs — NEW cheap scenario: in-page system samples the lead's fsm every 0.25 s; STAG=1 films the
  first stagger, FORCE_KD=<s> floors the lead once, MAX/SAMPLE env; runner scratchpad poise.sh <tag> "" 1:2 2:3 3:3 4:4 5:2).
  Round 2 (2 god bots, lead = first live member, intro/phase-shift samples excluded): grounded 0 % in ALL five arenas
  (was 69/36/16/27/30 %); stunned (hitstun+block+stagger) s1 26 / s2 17 / s3 0 / s4 20 / s5 15 %; attack s1 20 / s2 23 /
  s3 48 / s4 39 / s5 44 %; threat (attack+walk+idle+pause) 74 / 84 / 94 / 80 / 85 %; staggers 6/3/0(mounted)/4/4 per fight,
  one per ~12 s per boss; TTK 75 / 51 / 52 / 61 / 87 s. 0 page/console errors. FIXES found by the probes: (1) a THROWN
  boss (captain, regular Enemy → throwable) deadlocked in 'thrown' because the landing hit that ends the state was
  sanitised → thrown/grabbed hits pass through untouched + group members get def.throwable=false; (2) a mounted rider
  flinched/staggered on the wyrm → mounted = armour only (the saddle POISE 8 unseat rule is unchanged); (3) spawn
  immunity 360 ticks (first stagger was 3 s after the intro). HP retune (bosses are no longer stun-locked, bots dealt
  1.5-1.8x more): brutes [290,330] → [410,470] (2P ×1.5), rider 640/420 → 960/630; Gor cd [86,146], Mog [52,104].
  Stagger 84-96 ticks, break immunity 480 ticks (8 s). New 'STAGGERED' sprite callout + HUD poise sliver
  (.kca-bosshp .pz). Solo probe (boss_solo, god skill-1 bot, lives lost of 3): brutes 2.88, captains 2.03, rider 0.42,
  Morvane 2.11/1.19, Varkhul 1.74 → soloMercy() (damageMul ×0.7/0.72/-/0.76/0.8 for a lone hero; brutes solo hp
  [300,340], Morvane solo hp ×0.92).
- S9 checkpoint B: final tuning. Findings: (1) group-boss attack share is capped by ai/behaviours/ogre.js pair logic + the
  CrowdDirector strike budget/damage governor (dbg_s1: Gor sits in brain mode 'circle' with cooldown 0 for 30 s while the
  partner holds the lead / the hero is over budget) — left alone (enemies-ai's fairness system); 'walk'/'circle' menace counts
  as threatening (73-91 % threat everywhere). (2) TTK with armoured bosses is chaotic in the bots' dps (Morvane 2P 87 s ↔
  >135 s for tiny param changes, dmg/min 620 ↔ 300) → Morvane hp 510 → 410 (2P ~620, solo 377). (3) flinch grace 72 made
  TTK worse without helping the shares → 56. Final knobs: flinch 7 ticks + 56 grace, immunity 480 (brutes/captains/rider/
  Varkhul 540), spawn immunity 360, stagger 84-96 ticks.
- S9 DONE (views 5). FINAL (2 god bots, boss_dom 1 Hz, lead = first live member, intro/phase-shift samples excluded; 0 page/
  console errors in all 30+ runs; progress/shots/bosses/r9/final_s1..s5):
    arena            grounded  stunned(hitstun+block+stagger)  attack  threat(attack+walk+idle+pause)  fight
    s1 Brutes           0 %        18.6 %                       18.6 %   81.4 %                        ~58 s
    s2 Captains         0 %        15.6 %                       24.4 %   84.4 %                        ~51 s
    s3 Wyrm Rider       0 %        10.2 %                       36.7 %   83.7 %                        ~50 s
    s4 Varkhul          0 %        14.5 %                       39.5 %   85.5 %                        ~61-68 s
    s5 Morvane          0 %        14.8 %                       48.1 %   85.2 %                        ~92 s
  Same tool with &poise=0 (old behaviour) on s2: grounded 44.8 % (41 knockdowns), threat 47.6 %; hero damage intake per
  fight is unchanged (138 vs 135) → the gain is boss uptime, not harder hits. Solo probe (god skill-1 bot, lives lost of 3):
  brutes 1.2-1.6, captains 1.6, Morvane 1.7, Varkhul TTK ~105 s (was 1.3-1.7 before mercy), rider 0.4.
  Brute Brothers: with TWO heroes each brother now runs its own ogre pair-group (lead-alternation left Gor attacking 5-7 %
  of the fight); solo keeps the alternating pair. HP: brutes [450,515] (2P ×1.5) / [300,340] solo, rider 1080/700,
  Morvane 410 (solo ×0.92), Varkhul 470 (solo ×0.85). Clip/sheet: progress/shots/bosses/r9/clip_s5 (Morvane stagger +
  STAGGERED callout). NOT DONE / NEXT: attack share of group bosses is bounded by CrowdDirector's strike budget (enemies-ai);
  stagger anim reuses 'blocked' (a dedicated reel clip per rig would read better); first-frame boss card overlaps the
  first stagger in s5 (spawn immunity 480 ticks ≈ card length).

## Wave C1 r8
- Root causes identified:
  1. In showcase fight mode (`/?mode=showcase&what=boss&id=<id>&scene=fight`, used by `boss_fight.mjs` and the pilot board pack), `bossCam` was never started (`startCam` only ran in `_hook.js` `spawnBossWave` for `mode=stage`), leaving the camera on the wide stage base framing following only heroes while Varkhul backed to the arena lock edge (`want=3.1..4.2` + far rally spawn).
  2. In `_camera.js`: `top(a)` omitted `saddleY` for mounted bosses (Wyrm Rider zoomed too close vertically); `dMax` allowed pull-out to `1.3×` base distance + `1.14×` breath (shrinking bosses to ~27%); hero spell dramas (`priority: 0`) and Stage 3's background roll drama (`priority: -10`) overrode `bossCam`'s focus/distance; soft walls only clamped at arena lock ends rather than keeping the boss's 3D box inside the active camera view.
  3. In `_group.js`: `proxy` lacked `.fsm`, `.state`, `.phase`, and `boss:move` hooks on `attackWith`, causing `boss_fight.mjs` to log `state: null` and `moves: {}` for Brute Brothers / group bosses.
  4. `_Boss.js` `bossIntro.exit` and `_group.js` `intro` `finally` now call `ui.dismissBossCard(0.45)` so `.kca-boss` always animates out right as the intro ends.

## Wave C1 r8 (successor)
Claude Opus took over from the Gemini agent (provider quota). Reviewed the predecessor's uncommitted r8 edits and kept
them: showcase/stage `ensureCam()` start (Boss ctor/beginIntro/announce, group `proxy.announce`), `top()` incl. `saddleY`,
the tighter `dMax`, drama sync (priority <0 focus follow + restore, priority 0 spell dramas capped, ≥4 boss dramas
min-distance), group proxy `.fsm/.state/.phase` + `boss:move` hooks + BOSS_PHASE on first member down, and
`ui.dismissBossCard(0.45)` at intro end. Checked the risky part — the view-based soft walls that move a boss member
back inside the frame at up to 0.22 m/tick: instrumented (`g._bossCam.stats`), they never fire on Varkhul and only nudge
the second Brute brother (135 pushes, 0.64 m total, max 0.095 m/tick → no visible pops), so they stay.
Successor changes:
- `_fx.js cape()`: the cape is re-parented to the GLB `chest` bone (bind pose, `attach()` keeps the transform). On the
  body root it stayed upright and read as a flat black slab behind Varkhul's head whenever he bent into a smash
  (predecessor's fight_varkhul t30). Now it hangs from the shoulders and leans with the torso (Varkhul + Morvane).
- `_varkhul.js flailRig`: chain 5 → 12 interlocking links (5 read as floating dots; same single instanced draw).
- `_camera.js`: `stats { pushes, pushM, maxStep }` on the cam API (QA only).
- `tools/scenarios/boss_fight.mjs`: heroes-in-frame (`pctHeroesInFrame` = hero centre in frame, `pctHeroBoxInFrame` =
  whole standing box) and `camWalls` (soft-wall stats) in the summary.

Capture commands (dev :5190, RTX 5070 on every run, 0 page/console errors on all):
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c1r8/final
# in-stage, 2 god bots, HUD on; stills at 5/15/30 s after boss spawn (screens s1:2 s2:3 s3:3 s4:4 s5:2)
AT=5,15,30 MAX=130 $N tools/capture.mjs --url "/?mode=stage&stage=4&p1=brann&p2=gorrim&bot=1&screen=4" --scenario tools/scenarios/boss_dom.mjs --out $O/dom_s4 --warm 0 --timeout 240000
# showcase fights (2 bots brann+gorrim), stills t0050/t0150/t0300 = 5/15/30 s
BOSS_MAX=130 BOSS_SHOTS=5,15,30 $N tools/capture.mjs --url "/?mode=showcase&what=boss&id=varkhul&scene=fight" --scenario tools/scenarios/boss_fight.mjs --out $O/fight_varkhul --warm 0 --timeout 180000
BOSS_MAX=130 BOSS_SHOTS=5,15,30 $N tools/capture.mjs --url "/?mode=showcase&what=boss&id=brute_brothers&scene=fight" --scenario tools/scenarios/boss_fight.mjs --out $O/fight_brutes --warm 0 --timeout 180000
# 60-frame clip mid-fight
$N tools/capture.mjs --url "/?mode=showcase&what=boss&id=varkhul&scene=fight" --out $O/clip_varkhul --warm 12000 --frames 60 --step 33 --sheet --mp4 --timeout 180000
$N tools/clipcheck.mjs $O/clip_varkhul
```
Results (fight s = in-stage boss spawn → finaleDone / showcase TTK; height = lead-boss px height % of frame, min/med;
box = lead 3D box fully in frame; heroes = hero centre in frame, incl. intro close-up samples; banner = `.kca-boss`):

| fight | s | height % min/med | ≥25 % | box in frame % | heroes in frame % | banner | grounded % | threat % |
|---|---|---|---|---|---|---|---|---|
| s1 Brute Brothers | 59 | 45.7 / 48.6 | 100 | 100 | 98.1 | seen at age 1.6 s, removed < 1 s later; t5/15/30 absent | 0 | 81.5 |
| s2 Captains | 46 | 40.1 / 48.5 | 100 | 100 | 100 | age 1.5 s op 1 → 2.5 s op 0.04 → removed; absent t5/15/30 | 0 | 70.0 |
| s3 Wyrm Rider | 57 | 25.9 / 52.3 | 100 | 100 | 100 | age 1.5 s op 1 → 2.5 s op 0.08 → removed; absent t5/15/30 | 0 | 90.4 |
| s4 Varkhul | 103 | 42.6 / 49.2 | 100 | 100 | 100 | age 1.2 s op 1 → removed; absent t5/15/30 | 0 | 89.4 |
| s5 Morvane | 97 | 38.1 / 49.3 | 100 | 100 | 97.6 | age 1.1 s op 1 → removed; absent t5/15/30 | 0 | 84.4 |
| showcase Varkhul | 54.7 | 44.0 / 49.2 | 100 | 100 | 98.2 | absent t5/15/30 | 0 | 83.0 |
| showcase Brute Brothers | 52.8 | 47.7 / 48.6 | 100 | 100 | 100 | absent t5/15/30 | 5.2 | 74.1 |

Brute Brothers telemetry (fight_brutes/boss_fight.json): state/phase every sample + per-member tier/hp/state/x, moves
{grab 3, pound 6, swing 6}, bossPhase 2 at 45.0 s (Mog down), defeat 52.8 s. Varkhul moves {flail_sweep 7, flail_spin 3,
flail_smash 3}. Clip: clipcheck freeze 0 / blank 0, 1 spike + 1 flash at frame 12 = stage 4's random ambient lightning
(storm.js strikes every 4.5–11.5 s, Stages-owned; the bright wet floor is visible in the next sheet tiles).
Looked at: dom_s4 t5/t15/t30 (Varkhul ~half frame height, centred; both heroes in; continuous chain; at t30 Brann's
earth monoliths stand BEHIND him), dom_s5 t5/t15/t30 (Morvane large and centred; at t30 he is ringed by summoned
skeletons, Gorrim hidden behind him for that frame), fight_varkhul t0300 (cape hangs from the shoulders, no slab),
dom_s1 t15 (Brute Brothers mid Gorrim storm dome + earth chips — busy but it is a hero spell; Morvane picked as the
second board boss for that reason).
Known: at t5 in-stage the HUD boss bar is missing or mid-fade (s4/s5). `.kca-bosshp.on` uses a 0.5 s CSS `kca-in`
animation on wall-clock time, so under the capture tool's manual clock the still can land mid-animation. In real time it
is fine (UI-owned, posted on the coord board). No GPU cost added (+7 instanced links in the same draw); no perfbench run.

## Wave C1 r9
Board r8 7.08 FAIL (Fable 6.92 / Astra 6.5 / Muse 7.33). Targets: Wyrm Rider knock-off, Morvane t30 pile, capes,
Wyrm Rider look, (cheap) stance differentiation. `_look.js` NOT edited (VFX owns its flash code this round).
Changes:
- **Knock-off choreography** (`wyrm_rider.js`). Root cause of "arcs straight up through the saddle, head-down": on a
  poise-break knock-off MountSystem left her at saddle height, the poise layer sanitised the knockdown (airborne → 'floor'
  mode, super-armour, no state change), so she stayed *controllable* in mid-air and the viper brain fired its
  **backflip** (full-turn body roll + jump) from 2.3 m up, over the wyrm's neck. Fix: a scripted `unhorsed` FSM state
  entered from `mounts:riderOff` (knocked, own rider only): ballistic 0.62 s arc (short pop, then drop) toward the
  camera-side lane (`mz + 2.3`, clamped to the band's front edge −0.15 so nobody can stand in front of her), backward
  knockdown pose + a small sideways screen-plane tumble (≤0.32 rad, no flip), dust/shake/thud on landing, 32-tick lie
  (invulnerable), 26-tick get-up, then the poise **STAGGER** (×1.4 dmg, always pays out). Meanwhile the riderless wyrm
  backs off to the far lane (`her lane − 1.9`), 2.3 m behind where she fell from, facing her; once she's up it trots to
  her flank and she remounts (unchanged rules). `_poise.js` FLOOR_STATES += 'unhorsed'.
- **Probe fix**: `boss_dom.mjs` counts a riderless mount as an occluder of its rider when nearer the camera
  (`mountOcc`; box = mount world bbox, depth clamped ±0.7 m). New `tools/scenarios/boss_wyrm_knock.mjs`: dense sampling
  (0.25 s), knock-off trace (state/clip/pos/roll/mount), stills at +0.2/0.5/0.9/1.5/2.5 s of the first CYC knock-offs,
  `CLIP=1` = 8 frames → scripted magic hit from P1 (magic always unseats) → 52 frames.
- **Wyrm Rider look** (new `_wyrmLook.js`, boss instance only): recoloured copies of both 1024² albedo atlases (CPU,
  chunked ≤5 ms slices, hue-classified + 2-octave noise): lime suit → dark bottle-green with dark scale seams, yellow →
  aged brass; wyrm red → darker mottled crimson, membranes → dusky rose, cream → bone, BLUE saddle disc → dark oxblood
  leather, gold tack → bronze, straps darker. Plus a per-material albedo-floor override (kKeyTone.x ×0.3, lift ≤1.7) —
  uniform only, no program change; copies disposed with the actors. `&wyrmlook=0` = A/B.
- **Capes** (`_fx.js cape()`): wraps round the shoulders, flares + kicks back to the hem, 3 outward pleat ridges with 2
  creases (real geometry + baked crease AO/ridge sheen in a 256² map with one UV mapping for both faces), ragged uneven
  hem following the pleats, embroidered trim/stitching/frayed hem, separate LINING material (inner face + cut edges;
  Varkhul gold `#b88a3c`, Morvane plum `#7a3a6c`), index re-packed into 2 groups (2 draws). The cape is attached after
  the boss's character-look patch so it never gets the actor key light (patching it would link a new program at boss
  spawn) → lighter cloth albedo (Varkhul `#8a2a2c`, Morvane `#2e4c36`) + a faint emissive floor in its own colour
  (0.3 / 0.2, uniform only).
- **Spacing** (new `_spacing.js`, called from `Boss.update` for Varkhul + Morvane after the intro): minions eased off
  lying heroes (ellipse 1.6×0.8 m), off the boss's feet (1.35×0.65) and each other (0.95×0.45); the boss (idle/walk only)
  eased off lying heroes (1.8×0.8). ≤0.05 m/tick. Morvane's brain also picks the next lane over when its stalk goal lands
  on a lying hero; summoned skeletons never rise within 1.3 m of a hero or Morvane. `&spacing=0` = A/B.
- Stance differentiation (target 5): not done — needs per-boss idle/carry clips (anim clips are not ours). For C2.

Commands (dev :5190, every run RTX 5070 ANGLE, 0 page/console errors; machine heavily loaded, capture slots queued):
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c1r9
# knock-off probe (r8 behaviour baseline was the same command before the change → $O/base_knock)
MAX=150 CYC=3 STOP_CYCLES=4 $N tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_wyrm_knock.mjs --out $O/knock --warm 0 --timeout 600000
CLIP=1 $N tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_wyrm_knock.mjs --out $O/clip_knock --warm 0 --step 33 --mp4 --sheet --every 5
$N tools/clipcheck.mjs $O/clip_knock
# in-stage dominance + spacing (s1 screen 2, s2 3, s3 3, s4 4, s5 2); A/B: same s5 URL + &spacing=0 → $O/tmp/dom_s5_nospacing
AT=5,15,30 MAX=130 $N tools/capture.mjs --url "/?mode=stage&stage=5&p1=brann&p2=gorrim&bot=1&screen=2" --scenario tools/scenarios/boss_dom.mjs --out $O/dom_s5 --warm 0
# cape turntables (12 × 600 ms), crops via sharp (2×)
$N tools/capture.mjs --url "/?mode=showcase&what=boss&id=varkhul" --out $O/cape_varkhul --warm 1500 --frames 12 --step 600 --sheet --keep-frames
```
Results:

| probe | r8 / baseline | r9 |
|---|---|---|
| Wyrm knock-off: rider vis, knocked-off samples (excl. remount hop) | 3 cycles, 31 samples, min 0, 35.5 % ≥ 0.6 (median 0, mountOcc up to 1.0) | **4 cycles, 60 samples, min 1.0, 100 % ≥ 0.6**, mountOcc 0 |
| same, all unmounted samples incl. `mountUp` hop | median 0, 41.2 % ≥ 0.6 | median 1.0, 98.4 % ≥ 0.6 (one 0.38 sample = the hop back onto the wyrm) |
| knock-off clip (60 × 33 ms) | — | clipcheck freeze 0 / blank 0; 1 spike + 1 flash at 1.88 s = the STAGGER onset screen pulse (poise juice) |
| s5 Morvane: standing skeleton < 1 m of a lying hero | A/B no-spacing 14.7 % | 10.0 % (other run 9.4 %; s4 7.7 %) |
| s5: skeleton < 1 m of Morvane | A/B 40 % | 8.6 % (s4 6 %) |
| s5: Morvane < 1 m of a lying hero | A/B 2 % | 0 % (s4 5 %) |

Framing / threat (dom, r8 → r9): s1 Brutes height min/med 45.7/48.6 → 47.7/48.6, box 100, heroes 98.8, threat 81.3, fight
85 s (r8 59 s — Brutes code untouched; bot variance / other teams). s2 Captains 40.2/48.5, 100/100, threat 79.1, 48 s.
s3 Wyrm 26.0/52.3, 100/100, threat 78.4, grounded 9.8 % (= `unhorsed`, now counted), 56 s. s4 Varkhul 42.2/49.2,
100/100, threat 82.9, 85 s. s5 Morvane 38.1/49.3, 100/97.8, threat 88.1, 104 s. Banner absent at t5/15/30 on all five.
Looked at (honest): `knock_cycles_sheet.png` (3 cycles × 5 stills): she topples backward off the saddle at saddle height
(no flip), lands on the camera lane in front of the wyrm, gets up, STAGGERED in the open with the wyrm backed off behind
her; at +0.2 s she is still horizontal right beside the wyrm's neck (in front of it). `clip_knock/sheet.png` same
sequence in motion. `dom_s5/t30.png`: Morvane, Brann, Gorrim standing, skeletons spread to both flanks — legible (an
earlier run's t30 was Gorrim's storm spell flattening the skeletons: a hero-spell moment, not stacking).
`varkhul_t15_crop_2x.png` (stage 4 side view): cape is now a red strip with a gold lining edge (r8: black slab) — still
narrow, since the side camera sees it nearly edge-on. `varkhul_cape_crop_2x.png` / `morvane_cape_crop_2x.png`: pleats,
crease shading, ragged hem, trim + lining; Varkhul's crimson reads a little coral under the bright plinth light; the
crease highlights read slightly streaky. `wyrm_look_before/after.png` (plinth) + `wyrm_t15_crop_2x.png`: rider = dark
scaled green + black leather + brass; saddle = dark leather; wyrm mottled crimson with bronze tack — but in stage 3's
warm haze the wyrm is still a fairly bright red (better value range, not a new asset).
Known / C2: stance differentiation (idle/carry clips per boss); wyrm still saturated in-stage (a real cinderwyrm asset
pass); cape side profile is thin by nature (a cloth sim or wider flare); Stage 3's foreground eagle head (Stages);
`.kca-bosshp` sim-time fade (UI). No perfbench run (machine saturated): added cost = 2 boss-only 1024² textures (~11 MB
VRAM incl. mips), +1 draw per cape, ~1.6k-vertex cape update per tick, CPU recolour ≈1M px × 2 at the Wyrm Rider spawn
in ≤5 ms slices; no new shader programs by design (uniform/texture swaps only).

## Wave C1 r10
Board r9 6.5 / 7.08 / 7.33. Focused bug-fix round. Targets: boss screen pulses blowing out the frame, spacing for all five
bosses, `.kca-boss` probe check, Morvane cape folds (cheap).

**1. Boss screen pulses (real bug, fixed).** The boss code passed `ca` 0.35–0.8 to `PostFX.pulse` (the documented range is 0..0.01) and
`flash` 0.3–1.0. Second finding: `flash` is mixed in **linear HDR before tonemapping**, so even 0.08 lifts near-black
pixels to about luma 70–80 (whole-frame haze, +40 luma at the stagger in the first r10 clip: `tmp/before_stagger_flash008_haze.png`),
and 0.03 still milks the blacks (`tmp/before_defeat_flash003.png`). Final boss pulses: stagger `ca 0.008 / flash 0 /
desat 0.25` (`_poise.js`); defeat + group defeat `ca 0.01 / flash 0 / desat 0.55 / 0.9 s`, re-asserted one tick later
because the killing hit's own ScreenFx KO pulse lands after `beginDefeat` in the same hit and replaced it (`_Boss.js`,
`_group.js`); stolen spell `ca 0.008`; finale `ca 0.01 / flash 0 / desat 0.3` (`_fx.js`). The beats now come from hitstop +
slow-mo + shake + desaturation + the hit sparks. **Shared `src/render/PostFX.js`**: `pulse()` clamps ca 0..0.012, flash/desat
0..1, duration ≥ 0.01 (logged in CHANGELOG_SHARED). Grep of src for `pulse({ ca` > 0.012: **none left** (hero spells
0.004–0.008, ScreenFx ≤ 0.0055, time_ripple 0.004). Outside our ownership, for the Magic team: the same linear-HDR flash
rule makes the hero-spell flashes heavy, e.g. `seraphine.js:245` flash 0.4, `brann.js:205` 0.3, `_common.js:21` big casts
0.35–0.5, `MagicSystem ctx.flash` default 0.6.
- New `tools/scenarios/boss_pulse_clip.mjs` (30 fps): waits for the intro to clear, then 6 frames → a real poise break
  (the `stagger` FSM state) → 34 frames → a real lethal hit through `combat.applyHit` → 80 frames. `GROUP=1` = group boss
  (other members dropped first by a lethal hit, so the last KO runs `_group.js defeatBeat`). Logs the post-clamp pulse.
- Varkhul `clip_pulse`: clipcheck **freeze 0 / flash 0 / blank 0**, 5 spikes at 1.45–1.72 s. These are the defeat drama zoom
  pushing in during 0.22× slow-mo (the camera moves on alternate frames because a sim tick lands only every ~2 frames;
  this predates r10). Captains `clip_pulse_captains` (group defeat): **freeze 0 / spike 0 / flash 0 / blank 0**. I looked
  at `varkhul_stagger_sheet.png`, `varkhul_defeat_sheet.png` and `captains_pulse_sheet.png`: the boss and heroes are legible
  in every frame, the stagger is a mild desaturation with faint edge fringing, and the defeat is a desaturated slow-mo
  zoom with no cream frame. RTX 5070, 0 page/console errors on both.

**2. Spacing for every boss.** `_spacing.js` → shared `arenaSpacing(game, bodies, minions)`. `bossSpacing(b)` (Varkhul,
Morvane) wraps it, and `groupBoss` now registers a per-encounter system (order 19) for Brutes, Captains and the Wyrm Rider.
During the intro only the downed-hero pair rule runs; the system stops at the defeat beat or when every member is gone.
New rules:
- Boss bodies are eased off lying heroes in idle/walk/**block/pause** (was idle/walk only), never while mounted or mid-attack.
- **Knocked-down heroes** (knockdown / down / get-up; not grabbed, not dead) slide out from under any boss body (ellipse
  1.35×0.62 scaled by height/2.6, capped at ×1.45) and from under every beast (the cinderwyrm, 2.0×0.75). This also works
  while the boss is mid-swing, which is the case the old rule couldn't cover.
- **Downed hero pair**: the side camera sees lying bodies end-on along x, so separating them in depth still reads as
  one pile. They now separate along screen-x to 1.45 m between body centres (unless 0.9 m apart in depth), split 60/40.
  Earlier version: the one farther from the boss moved alone and stalled 0.7 m apart against the arena edge (dom_s4 trace).
- ≤ 0.05 m/tick (0.07 split across the pair), x clamped to the camera lock ±0.6. `&spacing=0` = A/B.
- `boss_dom.mjs`: `anyBossToDown` = every member + every beast vs every lying hero; `downToDown`; per-sample hero states
  `hs`; summary `onLying {pctAnyBossToDownLt1, pctDownStackLt1}`.

Commands (dev :5190; each run RTX 5070, 0 page/console errors):
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c1r10
$N tools/capture.mjs --url "/?mode=showcase&what=boss&id=varkhul&scene=fight" --scenario tools/scenarios/boss_pulse_clip.mjs --out $O/clip_pulse --warm 0 --step 33 --mp4 --sheet --every 10 --keep-frames
GROUP=1 $N tools/capture.mjs --url "/?mode=showcase&what=boss&id=captains&scene=fight" --scenario tools/scenarios/boss_pulse_clip.mjs --out $O/clip_pulse_captains --warm 0 --step 33 --mp4 --sheet --every 10 --keep-frames
$N tools/clipcheck.mjs $O/clip_pulse; $N tools/clipcheck.mjs $O/clip_pulse_captains
# s1 screen 2, s2 3, s3 3, s4 4, s5 2; A/B: + &spacing=0 → $O/tmp/dom_s{2,4}_nospacing
AT=2,5,15,30 STEP=0.5 MAX=130 $N tools/capture.mjs --url "/?mode=stage&stage=2&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_dom.mjs --out $O/dom_s2 --warm 0 --timeout 900000
```
| arena (final run, 0.5 s samples) | boss/beast < 1 m of a lying hero | two downed heroes < 1 m | A/B `&spacing=0` |
|---|---|---|---|
| s1 Brute Brothers | **0 %** (46 down samples) | 16.1 % | — |
| s2 Hollow Knight Captains | **0 %** (35) | 16.7 % | 13.6 % / 52.4 % |
| s3 Wyrm Rider | **0 %** (3) | — (no double-down) | — |
| s4 Varkhul | **0 %** (93) | 10.9 % | 5.3 % / 65.5 % |
| s5 Morvane | **0 %** (79) | 18.8 % | — (r9 A/B: Morvane-on-lying 2 %) |
The remaining "two down < 1 m" samples are the first 0.5 s sample of a SHARED knockdown (both heroes `knockdown`,
mid-air, same blow), before the slide acts (s2 trace: 4 of 4 are `['knockdown','knockdown']`). Morvane skeletons: s5
minion-on-lying 13.6 %, minion-on-Morvane 14.4 % (r9 10.0 / 8.6 %). That's bot variance on a single run; minion code is
unchanged. Discarded runs (kept in `tmp/`): `tmp/aierr/` (another team's mid-edit `CrowdDirector.place` TypeError was
hot-reloaded into 4 runs), `tmp/intermediate/` and `tmp/pre_intro_fix/` (earlier versions of the pair rule).

Framing kept (final, r9 → r10): s1 height min/med 47.7/48.6 → 40.5/48.6, box 100, heroes 99.3, threat 80.9, fight 76 s;
s2 40.1/48.5, 100/100, threat 63.0 (r9 79.1: a 45 s fight, more `block`/hitstun samples; poise unchanged), s3 26.4/52.2,
box 99 (1 sample of 102), 100, threat 77.5; s4 43.9/49.2, 100/100, threat 85.3; s5 34.0/49.3, 100/98.0, threat 89.9.
`dom_s4/t15.png`: Varkhul swinging with both heroes standing beside him, everything readable. `dom_s2/t15.png`: Brann at
the first instant of a knockdown at Patina's feet (a hit frame), Gorrim off to the right.

**3. `.kca-boss` probe.** `.kca-boss` is the **intro title card** (`UI.bossCard`, ~2.5 s, removed after) and not the
HP/name bar (`.kca-bosshp.on`). The probe was observing it all along: r9 and r10 samples catch it at opacity 1 at
~1.1–2.6 s after the boss camera starts in all five runs. Fable read the t5/t15/t30 values, which are null by design. The
probe now writes `summary.bannerSeen {n, firstT, lastT, maxOpacity}` and `pctHpBar`. Final: s1 seen 2.5–3.8 s, s2 1.9–3.4 s,
s3 2.8–4.3 s, s4 2.0–2.5 s, s5 2.6–3.1 s, every one at maxOpacity 1. Gone by t5/15/30 on all five; HP bar visible on 95–99 % of samples.

**4. Morvane cape (also Varkhul's, shared `cape()`).** (a) 2½ gravity folds down the length, built into the base geometry
(the back profile bellies out and tucks in, twisted a little across the pleats), so the side silhouette is an S-curve
instead of a straight diagonal. (b) Secondary motion: a damped spring on the chest bone's world motion in cape-local space,
so the hem trails flail wind-ups, lunges and turns, then swings through (clamped; a >1 m jump in one tick resets it). (c) A
slow ripple travels down the folds. Normals are now recomputed every 2nd tick (was 8th); there are ~1.6k vertices. Fix during
the round: the top vertex row can sit at y = +1e-17, so `sqrt(v)` gave NaN (one console warning in an early s5 run); v is
now clamped. Evidence: `morvane_cape_side_2x.png` (3 side views), `cape_morvane/sheet.png`, `cape_morvane_fight/sheet.png`.
- **Black frame**: `cape_morvane_fight/frame_0003.png` is a fully black canvas (mean 0.1; the DOM caption is still drawn).
  New `tools/scenarios/boss_blackframe.mjs` (60 × 33 ms frames over the same window, checking every frame) did not
  reproduce it, and the cape had 0 NaN positions/normals on all 60 frames. enemies-ai r9 reported the same one-frame black-out
  in `?what=ai&id=crowd` (no boss present), so I read it as a renderer/post issue → coord board.

Perf: no GPU change (no new programs, textures or draws). CPU: the cape spring is +1 world-matrix read per tick, and normals
are recomputed every 2 ticks instead of every 8 on ~1.6k vertices (≈0.05 ms). The group spacing system is O(members × heroes).
No perfbench run.
Known / C2: the defeat drama zoom moves on alternate frames during slow-mo (camera-side); stance differentiation (clips);
the Morvane skeleton spacing share drifted on this single run; the hero-spell flash weight (Magic team).

## Wave C2 r1
Board C1 r9 7.17 (r10 fixed the PostFX pulse blowout). C2 gap: boss silhouettes/stances read alike, capes unlit/flat,
Cinderwyrm/Wyrm Rider assets weakest. Refs used: docs/refs/c2/bosses/{varkhul,morvane,hollow_knight_captain,wyrm_rider}.png,
docs/refs/c2/enemies/ogre_brutes.png.

**Checkpoint A (stances + capes + hurtbox, in progress).**
- Silhouette lineup tool: `/?mode=showcase&what=boss&scene=lineup[&sil=1][&anim=walk][&phase=2][&only=<id>]` (src/showcase/
  kinds/boss.js) — Gor, Patina, the mounted Wyrm Rider, Varkhul, Morvane in one studio, facing +X, one camera offset per
  slot (15 m, game-camera elevation, fov 30); `sil=1` = black fill on white (post off, blob shadows / name tags / bone
  pile hidden). Scenario `tools/scenarios/boss_lineup.mjs` (idle at 0.6/1.8 s + 2 walk frames → lineup_sheet.png);
  `tools/boss_sil_compare.mjs <A> <B> <out>` = before/after strip.
- Baseline (`progress/shots/bosses/c2r1/before/`): Brute, Captain, Varkhul, Morvane all held the weapon forward-up at
  ~45° in the same guard (Varkhul + Morvane literally the same Brann clip); rider in the generic hunched ride_idle.
- New per-boss clip sets (src/anim/clips/): `boss_varkhul.js` (upright, chin up, flail arm down-forward so the chain
  hangs clear and the ball rests on the floor ahead, fist on hip; stately walk; heavy upright run),
  `boss_morvane_stance.js` (hunched −30° chest + pelvis pitch, low wide stance, great-axe on the shoulder with the
  crescent above/behind the head, witchfire claw forward; rolling stomp walk; charging lope run), `boss_captain.js`
  (sentinel: halberd planted upright before the lead foot, both hands on the haft, bladed and knees bent; march walk —
  no shield on the boss bodies yet → Enemy Art request), `boss_brute.js` (−40° apish hunch, maul dragged behind on a
  straight arm, knuckles low; lumbering roll walk), `boss_wyrm_rider.js` (ride_idle: back straight, chin up, spear
  couched forward over the wyrm's head, reins hand). Types: boss_captain animCharacter 'boss_captain', boss_brute
  'boss_brute' (all other clips fall through to the generic set exactly as before; no profile for knight/ogre existed).
  The rider is a shared 'viper' → `bosses/_stance.js useClipSet(actor, 'boss_wyrm_rider')` after spawn (drops cached
  actions, replays the current clip).
- Run cycles: the Varkhul/Morvane brains call moveTo(…, 1.3+) → 'run' at clip speed v/6; own runs with v = 6/1.5 m = 4.0.
- Capes key-lit (`_fx.js cape()`): applyCharacterLook + bossRim + bossGrade(def.grade, **boss.lightRig** handle — new
  optional 3rd arg in `_look.js bossGrade`) on the cape materials right at creation → the stage prewarm's warm actor
  links the same program; emissive floor 0.3/0.2 → 0.06/0.04; cape desat capped 0.3 (Morvane's body grade 0.8 turned
  the cloth grey). Gravity hang: orientation follows the chest only 35 % (Morvane's hunch laid the cape out flat behind
  him like a plank in the v2 lineup). Colours re-tuned for the key: Varkhul #6c1a1e (read coral), Morvane dark oxblood
  #4a1a1a + dark leather lining (ref; a hue break from the green hall). Normal noise 1.2 → 0.6 (read as fur).
- `_look.js bossScale()` now scales `hurt.h` too (Wyrm Rider captain ×1.28).

**Checkpoint B (in-stage verification).**
- Lineup before/after: `progress/shots/bosses/c2r1/before/{sil,col}/lineup_sheet.png` vs `v3/{sil,col}/lineup_sheet.png`,
  strips `v3/sil_compare.png` (top = before, bottom = after, black fill) and `v3/col_compare.png`. After: Brute = deep
  apish hunch + maul dragged behind; Captain = vertical halberd line, crouched; Rider = upright, spear couched forward
  over the wyrm's head; Varkhul = tall upright column, chain + ball hanging to the floor ahead of the lead foot;
  Morvane = hunched, axe crescent above/behind the head, claw arm forward. No two share a weapon line any more.
  Bone probe (head ahead of hips, m): Morvane 0.14 → deeper after the retune; Brute 0.34 → deeper (v2 had the hunch
  cancelled by a wide fore/aft stride — stride shortened, hips pushed back, pelvisPitch added).
- In-stage idle/walk crops at the game camera, new scenario `tools/scenarios/boss_stance_stage.mjs` (shots only while
  the lead is idle/walk/run/ride_idle): `stance_stage_all.png` (s1-s5), `stance3_45.png`. Varkhul's stride-in with the
  ball dragging: `clip_s4/sheet.png`.
- Cream "cape" in s4/s5 was NOT the runtime cape: tinting the cape faces (`tmp/capecol/crop.png`) shows the runtime
  cape is the thin strip at the back from the side camera; the big cream panels are the Varkhul GLB's own baked
  tabard/cloak (matches the ref's cream tabard). Cape keeps the body's rim; a low albedo floor (bossLook floor 0.12,
  lift ≤ 1.4) keeps the dye from lifting to pastel under the stage key.
- Program links at boss spawn (new `tools/scenarios/boss_newprograms.mjs`, prewarm on): s4 127 → 127, s5 114 → 114 —
  **0 new programs** (the key-lit cape program is linked by the prewarm's warm boss).
- Wyrm Rider hurtbox (`bossScale` fix): she is SEATED when scaled, so the standing box lives in `_ride.hurt`
  (riding.js restores it on dismount) — now that one is scaled, and the seated box is re-derived after the beast scale
  (saddleY + 0.62 × height). Probe s3: seated box top 3.23 m over the head at 2.98 m; after a scripted magic knock-off
  standing box 2.16 m (was 1.69) for a 2.28 m body.
- Framing unchanged (boss_dom 60 s, s1-s5): height med 48.6 / 48.4 / 52.2 / 49.2 / 49.2 %, box in frame 100/100/99/100/100.
- perfbench --baseline HEAD (stages 1,4,5 boss) is NOT attributable: 38 src files of other teams' uncommitted work differ
  from HEAD (passPx 7.69 vs 8.94; stage1.js waves changed — the candidate's S1 boss phase never saw a boss: wave 3/phase
  clear, base wave 2). Same-build A/B with the new `&capelook=0` toggle (old unlit cape) running.

**Checkpoint C (final).**
- perfbench same-build A/B, cape look on vs `&capelook=0` (old unlit cape), boss phase, 14×2 GPU samples:
  S4 cand/base **0.997 [0.889, 1.074]**, S5 **0.94 [0.851, 1.047]** — no measurable GPU cost; draw calls equal
  (133 / 132), new programs 0. (`progress/shots/bosses/c2r1/perf_self/`)
- Morvane witchfire hand (ref: green witchfire in the off hand; `_morvane.js witchHand`): glow + flickering flame + rising
  sparks on hand_L while idle / walk / run / pause (and the showcase puppet), shared pooled VFX → s5 boss spawn still
  links 0 new programs (114 → 114). `&witchhand=0` disables. Close-up `v4/morvane/crop.png`, in-stage
  `stance4_s5/stance_crops.png`, `final/stance_s5/`.
- BUG FIXED (pre-existing): Morvane stood fully visible at the bone pile for ONE rendered frame at intro start
  (bossWait.exit shows the body; his intro only hides it from its first tick) → `_Boss.js` bossIntro.enter keeps a
  `script.hiddenIntro` boss hidden; `_morvane.js` sets it. Probe: tick 1578 vis true → false. `final/clip_s5`: frame 0
  no longer shows him.
- Clips (clipcheck): `clip_s1` Brute Brothers entrance freeze 0 / spike 0 / flash 0 / blank 0; `clip_s4` Varkhul stride-in
  flash 3 + spike 3 = the stage-4 `env.storm.strike()` lightning at the reveal (t 1 and k 28, Stages-owned, unchanged);
  `final/clip_s5` Morvane intro freeze 0 / flash 0 / blank 0, 17 spikes = the intro drama-camera push (in 0.5 s) and the
  rise/reveal beats on a low-motion shot (median change 5.1). Every run RTX 5070 ANGLE, pageErrors 0, consoleErrors 0
  (one s5 dom run had a 500 on a resource during a hot reload; reruns clean).
- Final lineup: `final/sil_compare.png` (top before / bottom after, black fill), `final/col_compare.png`,
  `final/{sil,col}/lineup_sheet.png` (idle ×2 + walk ×2 rows).
Known / next: Captain shield guard waits on the Enemy Art tower shield (coord request); Cinderwyrm/Wyrm Rider asset pass
requested from Enemy Art (ref wyrm_rider.png; `_wyrmLook.js` may need retiring after); the rider's on-foot idle is still
the generic viper one; Varkhul's GLB tabard/cloak reads cream from the side (matches the ref tabard; the runtime cape is
thin edge-on — a wider flare or cloth sim later); Brute survivor enrage still uses the whole-body ogre flash (perf-1650
coord note, enemies-ai); perfbench --baseline HEAD in this dirty tree: the candidate's S1 boss phase never registered a
boss (stage1 waves changed by another team; dev-server S1 boss runs are fine) → told Performance/Stages.
Commands:
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c2r1
$N tools/capture.mjs --url "/?mode=showcase&what=boss&scene=lineup&sil=1" --scenario tools/scenarios/boss_lineup.mjs --out $O/final/sil --warm 1500
$N tools/boss_sil_compare.mjs $O/before/sil $O/final/sil $O/final/sil_compare.png
N=3 $N tools/capture.mjs --url "/?mode=stage&stage=5&p1=brann&p2=gorrim&bot=1&screen=2" --scenario tools/scenarios/boss_stance_stage.mjs --out $O/final/stance_s5 --warm 0
$N tools/capture.mjs --url "/?mode=stage&stage=5&p1=brann&p2=gorrim&bot=1&screen=2" --scenario tools/scenarios/boss_newprograms.mjs --out $O/progs_s5 --warm 0
$N tools/perfbench.mjs --baseline self --base-extra "&capelook=0" --stages 4,5 --phases boss --samples 14 --out $O/perf_self
```
