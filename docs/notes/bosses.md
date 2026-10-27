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

## Wave C2 r12
Board C2 r11 = 6.75 FAIL (Sol 7.33 / Fable 6.83 / Muse 6.5). Credited: the five silhouettes are distinct. List: Morvane
reveal, name banners over the bosses, witchfire smear, flat capes, Brute Brothers overlap + hand, Varkhul/Morvane same
body volume; wire the Captain's tower shield when Enemy Art lands it (landed this round).

New probe: `tools/scenarios/boss_intro_full.mjs` — clip from the boss-wave spawn through the WHOLE intro (the board's
intro-only.mjs starts at the reveal event) + per-tick `intro_probe.json` / `intro_summary.json`: card band rect + opacity,
`cover` = card∩boss-box / boss-box area, heroes cut by the frame edge, max camera step per tick, boss yaw toward the
camera (0 = profile). `tmp/bosses12/tl.mjs` prints the timeline.

**Checkpoint A (s5 reveal, card, Brutes, proportions, capes — in progress).**
- Baseline s5 (`progress/shots/bosses/c2r12/before/intro_s5`): card over 53 % of Morvane's box on average (max 83 %),
  heroes cut in 77 of the 85 card ticks, **5.4 m one-tick camera jump** at the reveal = `cameraRig.punch(0.6, 10)`
  (distance × 0.4 for a frame), yaw toward camera 18° throughout (the fight's cheatYaw), heroes walk into his body.
- Morvane reveal (`_morvane.js`): `revealCam(b)` = a priority-4 drama whose focus/distance follow the boss AND every hero
  each tick (all inside 90 % of the width, centre biased 40 % toward him), 24° lens from further back (a hero 3 m nearer
  the lens read 1.6× his size on the old 30° shot), orbit 12° toward the heroes' side, blends in 0.75 s / out 0.6 s.
  He turns from 18° to 38° toward the camera (cheatYaw 0.32 → 0.66 rad) while he rises (t96-140), eases back after the
  intro. New clips (anim/clips/boss_morvane_stance.js): `intro_rise` (deep crouch out of the pile, claw dragging) and
  `intro_reveal` (t138: helm and chest come up, witchfire claw thrust out at head height on the camera side, axe lifted
  off the shoulder so the crescent stands clear; roar tremor). Witchfire burns from t112 of the intro (was off for the
  whole intro). Punch 0.6 → 0.045. Reveal stand-off: heroes stop ≥ 3.4 m short of him and ease into his depth lane
  (±0.8 m) during the intro. `&bossreveal=0` = old camera/turn.
  v3: cover mean 0.11 (max 0.30, his feet), heroes cut 0 ticks, camera step max 0.54 m (the blend), yaw 38° on the card.
- Name card (UI-owned `src/ui/styles.js`, CSS values only; CHANGELOG_SHARED + coord): lower third (top 75 %, band 108 px,
  fades out by 82 % of the width, name 54 px).
- Brute Brothers (`brute_brothers.js`): GOR front lane (z 0.75) 0.9 m left of the mark, MOG back lane (z −0.7) 1.6 m right
  (2.5 m apart; was 1.5 m with MOG behind-left), `enterFrom.fixed` so the director's entry lanes can't re-stack them.
- Proportions (`_Boss.js def.bodyScale` [width, depth] in model space after the height fit; `&bodyscale=0`): Varkhul
  height 3.0 → 3.15, bodyScale [0.88, 0.9] (tall narrow column); Morvane [1.13, 1.08] (broad, heavy). Morvane's finale
  squash now keeps its own y scale (it used scale.x).
- Capes (`_fx.js cape()`): uneven second fold harmonic + deeper pleats (0.03 → 0.044 H); a fold normal map (`foldNormal()`:
  vertical drapery folds that fan/deepen to the hem, collar gathers, crumpled hem; replaces the fBm noise that read as
  felt) — same material/normalMap slot → same program; the 7 px full-length gold side borders (the "one hard highlight
  stripe" edge-on) → a thin dark welt with sparse bronze stitches; a weighted hem band with a lozenge border.
- Witchfire (`_morvane.js witchHand`): rebuilt on the shared fire library (VfxSystem `vfx.fire` FirePool, one existing
  instanced draw): 3 looping green-tinted 'flame' flipbook tongues (additive, hot-core 1.6) re-rooted on the claw every
  tick and leaning against its motion, + a small palm glow and rising sparks. Tongues sit ~0.4 m toward the lens (the
  pool's 0.2 m soft-depth fade against the armour ate them). Removed from the pool whenever he attacks/reacts/dies.
- Captain shield (Enemy Art `boss_captain_shield_<tier>.glb`): `types/boss_captain.js create()` attaches it to
  socket_hand_L (not as weaponL — Trails would ribbon it), rotation Y 120° (tuned: `tools/scenarios/captain_shield.mjs`,
  `progress/shots/bosses/c2r12/shield/r2`). Shield-forward guard (anim/clips/boss_captain.js): shield fist forward/out
  at chest height, halberd couched one-handed over the rim (crescent flat to the camera), march with the shield up,
  run = shield charge with the halberd levelled. `&captainshield=0` = no shield + the old sentinel.

## Wave C2 r12 (Enemy Art C: Cinderwyrm + shield)
Board C2 r11 6.75 FAIL — two seats' largest gap = the Cinderwyrm ("smooth red plastic toy dragon: unbroken hide, flat solid
wing planes, blunt head with no jaw/teeth, rod-like forelimbs, abrupt head-to-neck join"); it was the Emberdrake build
recoloured (DRAKE=cinderwyrm). Refs used: docs/refs/c2/bosses/cinderwyrm_sheet.png, wyrm_rider.png, hollow_knight_captain.png.
Asset side only (Enemy Art C); progress status untouched (bosses code builder owns it).

**Cinderwyrm — own build `blender/build_mount_cinderwyrm.py`** (Emberdrake build untouched; reuses build_mount_kit /
build_mount_bake / lib unmodified):
- Anatomy after the sheet: thick neck (r 0.25 → 0.185) bridged into the skull by jowls / nape / throat masses; head 1.15×
  (all head parts scale about (0, 1.86, 0.80)) with domed cranium, heavy horned brow, deep snout + hooked muzzle + nose
  horn, a separate deep LOWER JAW hung 8° open at rest (interlocking teeth, two big upper fangs, lower fangs, tongue);
  big swept-back horns with growth rings, cheek spikes, PLEATED swept-back fins (rays as ridges, folded membrane valleys,
  scalloped edge); short muscular articulated forelimbs (shoulder ball, biceps/triceps, elbow spur, forearm plates, wrist,
  four curled clawed fingers); massive digitigrade hind legs with scuted metatarsals, knuckle scutes, dew claw and big
  claws; dorsal keeled scutes + paired overlapping side plates (geometry) along neck/back/tail, neck + tail spikes; a
  thick tail ending in a SPIKED CLUB (knob skinned, spike crown rigid on tail_6); folded wings on the upper flanks (wrist
  claw, 4 finger bones, pleated veined membranes, scalloped trailing edge) rigid on wing_1_<side>, placed from a measured
  flank profile so they clear the swinging thigh and sit behind the rider's legs (rider knees z 0.2–0.4 m).
- Surface: big shingled hide scales node-side (~7 cm Voronoi cells, deep seam albedo + per-cell value jitter + normal),
  fine scales on head/hands/feet, hex amber ventral plates; EMBER CRACKS node-side (Voronoi plate walls × noise breaks ×
  a painted throat→belly region weight, hotter toward the head) → new emissive map + charred halo/orange line in the
  albedo. Tack: tooled leather blanket with bronze studs + side medallions, seat/cantle/pommel, girth, stirrups hung
  where the rider's feet are, breast collar with a sun medallion, bridle (noseband, cheek medallion, bit rings).
- Bake: copy of build_mount_bake.bake_build + emissive output (KHR emissive strength 1.25) + back-facing normal clamp
  in Blender (build_mount_fixnormals.py needs Pillow on the system python, missing on this machine → it would have
  silently skipped). Node-side ember lines via a bake_material wrapper; painters use `cn()` (c.noise is centred on 0,
  ~-0.7..0.35 — thresholds written for 0..1 never fired: first FAST bake had no cracks at all).
- Contract kept: 45 bones, same names/hierarchy (drake.js animateDrake), socket_saddle 1.60 m on spine_2 (sculpted
  "saddle dip": the back line runs lower than the bones so the thicker torso doesn't lift the rider), socket_mouth
  (0, 1.814, 1.364) (+10 cm forward, bigger head), feet on Y=0, height 2.34 m, def/hurtbox untouched.
  Crotch skin override → hips (fast2 ride check: 2 thigh_L↔thigh_R triangles stretched 8.6 → 37 cm in the fireball
  rear-back; 0 after).
- Hide grade (post-bake, `blender/grade_cinderwyrm_albedo.mjs`, Node + sharp; the build runs it): stage 3's warm sunset key
  read the baked orange-red hide as CORAL; saturated hues −20..16° are pulled toward ~2° and deepened (v^1.1 × 0.82);
  amber belly / ember lines (≥ 18°), bone, leather, bronze untouched; patches the PNG and the GLB's embedded webp (tagged
  `asset.extras.kcaGrade`). Stage-3 crops before/after the grade: `final/stance_s3/` vs `final/stance_s3_graded/`.
- Boss look: 1-line additive edit in `_wyrmLook.js lookMaterials` (CHANGELOG_SHARED): the authored cinderwyrm material
  (has an emissiveMap) skips the hue remap (its "red hide" rule turned the amber belly + membranes crimson); rider look
  and the albedo floor unchanged. Probe `scen/wyrm_probe.mjs`.

**Release** (ONE Blender release, 1757 s; FAST iterations 208–275 s; clay previews ~45 s, slot-free numpy smoke tests
via the bundled python with a stubbed bpy): 26,998 tris (body 14.6k, crest 1.85k, jaw 1.7k, teeth 1.1k, saddle 2.5k,
wings 2×0.94k, club 0.37k, claws, collar, bridle, eyes), 2048² albedo/ORM/normal/emissive, 4.4 MB; body 1 component,
0 boundary / non-manifold edges. validate-glb `--kind prop` ALL OK; `--kind character` (humanoid contract, n/a for a
beast) weight checks all pass except "far-away joints": 265 wing-tip verts > 0.75 m from their RIGID wing_1 bone (by
design, 1 m rigid wing). Blender stretch_check extreme poses (thigh 30/-30/30 + arm 30) 0–6 edges; REAL clips: engine
skin scan of the beast (same test as debug.skinCheck — which returns null for mounts: no modelRoot) over idle / walk /
fireball ×2 / ram / jump = **0 stretched** in 35 samples (`final/ride/cw_ride.json`).
**In game** (all RTX 5070, 0 page/console errors): showcase turntable `final/graded_mount_{full_70,close_35,close_110}/`;
stage-1 ride + fireball lob (mounts_contact, press→contact 483 ms) `final/ride_fireball_s1_graded/flight-strip.png`;
stage-3 Wyrm Rider mounted `final/stance_s3_graded/stance_crops.png`, knock-off/dismounted `final/knock_s3_graded/k*_*.png`
(rider vis ≥ 60 % in 100 % of 48 dismounted samples, box in frame 99.2 %); fight clip `final/clip_s3/clip.mp4` (clipcheck
freeze 0 / spike 0 / flash 0 / blank 0); lineup `final/lineup_col_graded/lineup_sheet.png`.
**Perf**: stage-3 boss spawn links **0 new programs** (111 → 111, `final/progs_s3`; the warm wyrm in the S3 prewarm links the
emissive skinned program). perfbench S3 boss A/B (`final/perf_s3`) is NOT attributable: the baseline's old GLB URL under
public/_bench/ is not served by the dev server (index.html → procedural placeholder, 363 calls) and the runs diverged in
gameplay. Same-scene A/B instead (`scen/cw_perf_ab.mjs`, stage-1 ride scene at boss scale, old GLB fulfilled by a page
route, interleaved 15/14 clean samples): new/old **1.020 [1.003, 1.035]**, ≈1650 Ti **5.46 vs 5.35 ms (+0.11 ms)**,
draw calls 101 vs 102, +2k tris. Candidate S3 boss phase in perfbench: newProg 0.

**Captain TOWER SHIELD** (`blender/build_boss_captain_shield.py`, baked with build_weapon_sword_bone.bake_weapon):
`boss_captain_shield_patina.glb` (crimson chipped enamel, rusted iron rim) / `_oxide.glb` (black-violet field, gilded rim),
1.55 × 0.80 m at the captains' native 3 m scale, curved face, riveted rim + two riveted bands, raised bronze trident,
dents + rim notch, plank core, handle bar + battens + arm strap on the back; 3,400 / 3,376 tris, 1024² maps, validate OK.
Attach: GLB origin = `grip_shield` (handle centre, handle along +Y), emblem face +X → socket_hand_L (posted in
_coord-C2.md; the bosses builder already wired it, Y 120°, see their r12 section above). Stills
`final/shield_sheet.png`, fit `shield_fit1/`, `final/shield_fit_patina/`.
Known: hide still reads bright red (not the ref's near-maroon) under stage 3's very warm key; ember cracks are subtle at
game distance on the stage-3 boss (belly mostly faces the floor); the wing tips' membrane is rigid (no fold animation;
drake.js only rolls wing_1); `_wyrmLook` 'wyrm' REMAP could be retired by its owner; extreme-pose Blender stretch 6 edges
(real clips 0). Wing/bridle/crest scale with the head pivot (HSCALE 1.15) — keep HB() for any new head sockets.
Commands:
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c2r12/final
$N tools/blender-run.mjs --log blender/out/cw_r12_rel.log --what "cinderwyrm r12 RELEASE" --owner bosses -- -b --factory-startup -P blender/build_mount_cinderwyrm.py   # [-- --fast | --preview]
$N blender/grade_cinderwyrm_albedo.mjs --force          # (the build runs it; idempotent tag)
$N tools/blender-run.mjs --log blender/out/shield_r12_rel.log --what "captain shield" --owner bosses -- -b --factory-startup -P blender/build_boss_captain_shield.py
$N tools/capture.mjs --url "/?mode=showcase&what=mount&id=cinderwyrm&scene=ride&hero=brann" --scenario progress/shots/bosses/c2r12/scen/cw_ride.mjs --out $O/ride --warm 0
$N tools/capture.mjs --url "/?mode=showcase&what=mount&id=cinderwyrm&scene=ride&hero=brann" --scenario progress/shots/bosses/c2r12/scen/cw_perf_ab.mjs --out $O/perf_ab --warm 0
N=4 $N tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_stance_stage.mjs --out $O/stance_s3_graded --warm 0
MAX=40 CYC=2 STOP_CYCLES=2 $N tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_wyrm_knock.mjs --out $O/knock_s3_graded --warm 0
$N tools/capture.mjs --url "/?mode=stage&stage=3&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_newprograms.mjs --out $O/progs_s3 --warm 0
MC_STAGE=1 MC_VARIANT=0 $N tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&seed=3&pots=0" --scenario tools/scenarios/mounts_contact.mjs --out $O/ride_fireball_s1_graded --warm 0 --sheet
TIER=patina ROTS="0,180,0" $N tools/capture.mjs --url "/?mode=showcase&what=boss&scene=lineup&only=captains" --scenario progress/shots/bosses/c2r12/scen/shield_fit.mjs --out $O/shield_fit_patina --warm 300
```

**Checkpoint B (verification + follow-ups).**
- `_camera.js revealCam(b, {yaw, fov 24, fill, bias 0.4, lift})` + `introStandoff(b, t, gap)` are now shared: Morvane
  (`yaw 12`, stand-off 3.4 m) and Varkhul (`yaw 8, fill 0.46, lift 0.1` — crest + flail spin rise over his height,
  stand-off 3.2 m; his old fixed shot put his feet under the card and ignored the heroes). Group intros (`_group.js
  intro`, Brutes / Captains / Wyrm Rider): `frameAll` — the drama focus/distance also follow the heroes (≤ 1.45× the
  authored distance), damped. `&bossreveal=0` = all old cameras.
- Boss intros take `game.magic.lock()` (`_group.js introLock`, counted, released at intro end / boss removal;
  `&introlock=0`): Gorrim's bot lightning no longer blankets the stage-1 reveal; the boss is invulnerable then anyway.
  (First version wrote the `locked` getter → TypeError in the intro; fixed before the v5 runs.)
- Witchfire v6: narrow tall tongues (0.21/0.16/0.14 × 0.56/0.44/0.38 m) — the authored flame bed is wide and read as a
  sideways streak; tint [0.14, 1.85, 0.7] (the authored red tongue edges stayed orange-red at r 0.3).
  `progress/shots/bosses/c2r12/v6/close/close_sheet.png` (hand 2× crops at 6 yaws + bodies).
- Results (v5/v6, all RTX 5070, pageErrors 0, consoleErrors 0):
  | intro | card∩boss mean / max | hero cut ticks (during card) | max cam step | clipcheck |
  |---|---|---|---|---|
  | s5 before | 0.53 / 0.83 | 221 (77) | 5.40 m | — |
  | s5 v5 | 0.10 / 0.30 | 0 (0) | 0.57 m | freeze 0 · spike 3 (heroes charging after the intro) · flash 0 · blank 0 |
  | s4 v6 | 0.15 / 0.28 | 0 (0) | 0.54 m | 2 flash+spike = the stage-4 storm.strike() lightning (Stages) |
  | s2 v5 | 0.16 / 0.17 | 0 (0) | 0.57 m | 0 · 0 · 0 · 0 |
  Yaw toward the camera on the s5 card 38° (was 18°, plus the 12° orbit).
- Program links at the captains' spawn with the shields: s2 125 → 125, **0 new** (`v6/progs_s2`).
- Stage 1 captures: the browser's WebGL context was LOST mid-intro in two runs (v3 striped garbage frames 144+; v5
  "graphics device was reset" from frame 58, CONTEXT_LOST_WEBGL in warnings) — see below.
  Stage 1 is the only stage that loses it (s2/s4/s5 runs in the same batches are clean); the BEFORE run from the start of
  this round (no r12 code) logged the same CONTEXT_LOST_WEBGL, and so did a run with my toggles off
  (`&bossreveal=0&introlock=0`) → pre-existing/environmental, reported to Performance on the coord board. The pre-loss
  frames show the Brutes' new staggered entrance (`final/s1_entrance_sheet.png`); the card/intro code is shared with
  s2 (clean). The loss happens BEFORE the intro's ground-pound VFX (frame 40-58 vs the pound at ~66), so it is not
  the pound either. (A `&brutepound=0` bisect toggle I added broke brute_brothers.js for ~20 min — a trailing comment
  swallowed the loop body; removed, file restored, apology on the coord board.)

**Checkpoint C (final).**
- Perf (`v6/perf_self`, perfbench --baseline self --base-extra "&captainshield=0&witchhand=0", boss phase, 14 GPU
  samples): S2 cand/base **1.007 [0.95, 1.074]** (170 vs 166 calls, 785k vs 771k tris — the two shields); S5
  **1.003 [0.95, 1.072]** (139 vs 136 calls — the witchfire tongues in the shared fire pool draw); 0 new programs both.
  ≈1650 Ti 11.4 / 11.8 ms in BOTH arms (shared tree state, not this round's cost).
- Evidence (`progress/shots/bosses/c2r12/final/`): s5_reveal_sheet.png (v5 frames 70-130: rise → 3/4 turn → card,
  heroes in frame), s4_intro_sheet.png, s2_intro_sheet.png (shields), s1_entrance_sheet.png, lineup_col.png,
  lineup_sil.png, sil_compare.png (top = board r11, bottom = r12), morvane_close.png (witchfire 2× crops at 6 yaws + body),
  s5_stance_crops.png (in-fight), captain_shield_walk.png. Clips: v5/intro_s5/clip.mp4, v6/intro_s4/clip.mp4,
  v5/intro_s2/clip.mp4 (+ intro_probe.json / intro_summary.json / clipcheck.json each).
- Not done / known: the Brute "fingerless stub" hand — the lineup 2× crop of GOR's hands shows modelled fingers on the
  free hand; the pale knob in the board frame is most likely the maul's pommel in the dragging fist (GLB) — not
  re-verified in stage (stage-1 context loss); the Cinderwyrm REMAP retirement (_wyrmLook.js) waits for Enemy Art's
  asset to settle; captains' attack clips are the generic knight set (the shield rides the left hand through them);
  Morvane's GLB left hand is a closed fist (the "claw" is the pose, not the mesh).
Commands:
```
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node; O=progress/shots/bosses/c2r12
MS=6000 $N tools/capture.mjs --url "/?mode=stage&stage=5&p1=brann&p2=gorrim&bot=1&screen=2" --scenario tools/scenarios/boss_intro_full.mjs --out $O/v5/intro_s5 --warm 0 --mp4 --keep-frames
$N tools/clipcheck.mjs $O/v5/intro_s5 ; $N tmp/bosses12/tl.mjs $O/v5/intro_s5/intro_probe.json 12
$N tools/capture.mjs --url "/?mode=showcase&what=boss&id=morvane&yaw=0" --scenario tools/scenarios/morvane_close.mjs --out $O/v6/close --warm 1500
ROTS="0,120,0" $N tools/capture.mjs --url "/?mode=showcase&what=boss&scene=lineup&only=captains" --scenario tools/scenarios/captain_shield.mjs --out $O/shield/x --warm 1200
$N tools/capture.mjs --url "/?mode=stage&stage=2&p1=brann&p2=gorrim&bot=1&screen=3" --scenario tools/scenarios/boss_newprograms.mjs --out $O/v6/progs_s2 --warm 0
$N tools/perfbench.mjs --baseline self --base-extra "&captainshield=0&witchhand=0" --stages 2,5 --phases boss --samples 14 --no-alloc --no-overdraw --out $O/v6/perf_self
```

## Wave C2 r13
Board C2 r12 = 7.17 FAIL (Sol 7.42 / Fable 7.17 / Muse 6.67). Credited: Cinderwyrm, tower shield, Morvane reveal, lower-third
card. Gaps (in brief order): Varkhul carry/presence (+ Enemy Art C rebuilding his GLB in parallel), stage-4 intro (8-tick
card, pop on the lightning frame), witchfire glint, captains idle under the card, stage-3 eagle head dwarfs the rider,
stage-1 card covers 27-30 % of the Brutes. r12 copies of every file I touched: tmp/bosses13/*.r12.js.

**Checkpoint A (code in; verification running).**
- Varkhul (anim/clips/boss_varkhul.js; `&varkhulcarry=0` = r12): planted wide stance (feet ±0.17/0.2 hip units, hips −0.075),
  shoulders forward (pitch −9, chin down), flail fist ahead of the hip on the camera side, haft forward-down; free fist low and
  clenched; heavy forward-leaning stalk (lean −8, width 0.11). Probe (`tmp/bosses13/carry_probe.mjs`, lineup only=varkhul):
  BEFORE — facing +X the flail hand is on the camera side (z +0.52) but the slack chain let the ball roll back UNDER him
  (ball x 7.55 vs haft tip 8.09, body 7.4). `_varkhul.js carry()`: in idle/walk/run/pause/puppet/intro the ball is softly
  driven (k 3.2 idle / 6 moving, chain physics kept) to ~1.0 m ahead of the body / 0.22 m past the tip, 0.42 m toward the
  lens, on the floor; a stride swing; the intro flail spin whirls it round him at chest height.
- New-asset auto-fit (Enemy Art's contract on the coord board): GLB mesh named *cape* → no runtime cape; head_tip < 0.4 m →
  chain 0.52 H; either → bodyScale back to 1:1, radius 0.8, hurt.w 1.6 (`&varkhulfit=0` off); ball floor clamp from the ball
  GLB bbox (the new ball hangs below its ring).
- Stage-4 intro (`_varkhul.js intro`, `&varkhulintro=0` = r12): storm.quiet(4.5 s) (random strikes held), he is SHADED out of
  the gate's darkness t1→54 (`_look.js bossShade(handle, d)`: scene grade ×0.06, key + rim ×0, and — found in the first run —
  the actor ambient + hue-locked metal floor, which are added after the grade, now follow `handle.shade`; values only),
  ONE softer strike (power 0.62) at t14, card at t46 mid-stride, flail spin on arrival, taunt + shake 0.22 at spin+58, intro
  ends ≥ card+150 ticks. v1 (before the shade fix): clipcheck 0/0/0/0 (was spike 2 / flash 2), card 140 ticks (was 8).
- Witchfire (`_morvane.js`, `&witchfire=r12` = old): body tongue 0.40×1.02 m + 2 side licks in the pool's NORMAL blend (a
  silhouetted flame — additive-only read as a glint), additive hot core, detached licks every 9 ticks, palm core glow 1.5,
  flickering green point light = the LAST VfxSystem pop-light slot re-armed every tick (scene point-light count unchanged).
- Captains (`captains.js plantBeat`, clip `shield_plant` in anim/clips/boss_captain.js, `&captainbeat=0` = r12 taunt): card at
  t52; Patina t54 / Oxide t66: stride (root 1.5 m/s f4-22, trailing foot planted), tower shield slammed at f26 → dust +
  land_impact puffs at the shield's lower rim + shake 0.2 + land_heavy, plume toss f44; intro 172 ticks.
- Card clearance (`_camera.js cardClear`, used by `_group.js` intros and `revealCam`, `&cardclear=0`): drops the intro
  camera (height + look, same pitch) until every boss's feet sit above the skewed band's top edge AT ITS SCREEN X, capped so
  heads stay below 10 %. Probe `boss_intro_full.mjs` now also reports `bandCover*` (true skewed-band overlap; the old `cover`
  uses the band's bounding box, ~120 px taller on the right), `cardFullTicks`, `cardFirstTick`.
- Stage 3 (`wyrm_rider.js` camOpts + `_camera.js bossCam({span, viewMaxX})` + `_group.js` intro limit, `&bossframe=0`): span
  0.6 (dolly in), frame right edge ≤ x 4.2 at her depth (eagle head base x 4.85), spawn x ≤ 0.9.

**Checkpoint B (resume after the 23 Oct overload — verification of everything but the new Varkhul body).** The v2 batch
had died in the overload (lineup frames = "Restoring graphics…", s4 READY timeout). Fresh batch `progress/shots/bosses/c2r13/v3/`
(RTX 5070, 0 page/console errors in every run; probe `boss_intro_full.mjs`, MS 6000 STEP 100):
| intro | card ticks / full-opacity | first card tick | bandCover mean / max | clipcheck freeze/spike/flash/blank |
|---|---|---|---|---|
| s1 Brutes | 144 / 114 | 126 | 0.007 / 0.023 (r12: 0.27–0.30) | 0/0/0/0 |
| s2 Captains | 138 / 108 | 107 | 0 / 0 | 0/0/0/0 |
| s3 Wyrm Rider | 138 / 108 | 144 | 0.154 / 0.175 (the mounted probe box is saddle + rider tall → no head room to drop the camera) | 0/0/0/0 |
| s4 Varkhul | 144 / 114 (r12: 8) | 48 | 0 / 0 | 0/0/0/0 (r12: spike 2 / flash 2) |
| s5 Morvane | 84 / 54 | 153 | 0.01 / 0.10 | 0/0/0/0 |
camStepMax 0.8–1.6 m per 6 ticks = the drama release blends after the intros (probe samples every rendered frame = 6 ticks).
- Carry probe artifact found: the flail chain is simulated in `render()` (per rendered frame), and `carry_probe.mjs` advanced
  600/1200 ms per render → the ball was caught mid-swing at y 1.8–1.9. Probe now steps at 60 Hz (`adv()`): idle/walk ball
  rests on the floor clamp ahead of him (x 8.35–8.72 vs body 7.4; r12 7.55–7.71 under him), toward the lens (z +0.42–0.53).
  NOTE for clips: STEP 100 captures step the chain once per 100 ms (dt clamped 1/30) — the ball looks slow-mo there; STEP 33
  and real 60 fps are right.
- Witchfire stills (`v3/witch`, `v3/witch2`): shaped tongues + licks + core read; body tint red 0.28 → 0.08 (the flame
  atlas' red tips read orange-brown at 2x) → green tips (`v3/witch2_crop5.png`).
- Captains (`v3/s2_plant_crops.png`): stride → shield planted → plume toss under the card, card 0 cover.
- Stage 3: span 0.6 + viewMaxX 4.2 makes her bigger but the eagle head (Stages' `eagleNeck`, x 4.85, nearer the lens) still
  reads big; viewMaxX 3.4 / span 0.66 (`v3/stance_s3_b`, `&s3vmx= &s3span=` A/B params) barely changed it. NEW
  `wyrm_rider.js eagleDuck()`: while the fight lives the neck's scale eases ×0.78 (0.82 → 0.64, pivot at its base on the
  deck) over 1.5 s and back after; scale only (eagle.js keeps animating rotation), `&eagleduck=1` off; FYI on the coord board.
  Probe `tmp/bosses13/duck_probe.mjs`: 0.80 → 0.64 in 1.5 s.
- Stage-3 follow-ups (after Checkpoint B): the s3 intro card still covered 15–19 % of the probe box. Cause: the mount's
  `saddleY` is already world-scale (`scaleBeast` multiplies it) but `cardClear`, the fight camera's `top()` (since C1) and the
  probe all multiplied it by `modelScale` again → the Wyrm Rider was framed ~1 m taller than she is (smaller in frame, "no
  head room" for the card drop). Fixed in all three (`&saddlefix=0` = old fight framing). With her real height the intro
  `viewMaxX` clamp then cut the wyrm's tail when she advanced → both clamps (`_group.js` intro + `bossCam`) now yield to
  the members' own reach (mounted 3.0 m, foot 1.4 m). Result (`v4/intro_s3`): whole wyrm + rider in frame, the card only
  over the wyrm's legs (bandCover 0.17 = legs; head/torso/rider clear), clipcheck 0/0/0/0.
- Morvane witchfire body tint r 0.28 → 0.08.

**Checkpoint C (Varkhul RELEASE body, 22:52 — Enemy Art C: 23.2k tris, own cape mesh, kcaMetal extras).**
`progress/shots/bosses/c2r13/v4/` (RTX 5070, 0 page/console errors in every run):
- Fit (`carry_gorrim/carry.json`, probe `tmp/bosses13/carry_probe2.mjs`): r13Asset fires → runtime cape skipped (meshes =
  boss_varkhul_cape + body + flail), bodyScale dropped → uniform 1.514, radius 0.8, hurt 1.6 × 2.99 × 0.45 m, chain 0.52 H,
  ball floor clamp 0.79 (ring height with the ball resting). Height kept at 3.15 m: ≈ 2.2× Gorrim in the lineup
  (`&hero=gorrim`, new lineup option in `src/showcase/kinds/boss.js`; `carry_gorrim/idle1.8.png`). Carry: ball rests on the
  floor ~1 m ahead of him (x 8.35–8.72 vs body 7.4) toward the lens in idle + walk.
- Ball fix: the new ball (metallic blackened iron, no extras) rendered PITCH BLACK in the dark stage-4 hall (it was loaded
  raw outside the character look; the showcase env hid it). `_varkhul.js` now grades it with the body's own `bossGrade`
  handle (look + grade + intro shade; `&ballgrade=0` raw). Floor-clamp bbox now measured in the ball group's frame.
- Stage-4 intro on the release body (`intro_s4b`, STEP 33, 182 frames): card 140 ticks / 111 full, first at tick 50,
  bandCover 0, heroes never cut; clipcheck 0 freeze / 0 spike / 0 blank / 1 flash = the stage's own storm strike at 4.9 s,
  ~1.6 s AFTER the intro ended (the intro holds strikes 4.5 s) — not on the reveal or the card. (`intro_s4` same run in a
  2-capture batch: frames 29+ striped readback garbage — the known capture glitch, sim probe normal.) Sheet
  `s4_release_sheet.png`.
- In-fight stance crops `stance_s4/stance_crops.png`; colour + silhouette lineups `lineup_col3/`, `lineup_sil3/`
  (boss_lineup.mjs now steps at 60 Hz + 2 frames per slot; the lineup pins actors to their slots — at a true 60 Hz the
  puppets drifted). 0 new programs at the stage-4 boss spawn (127 → 127, `progs_s4`).
- perfbench same-build A/B (r13 toggles on vs off, boss phase, ≈1650 Ti): s2 11.68 ms (0.997), s3 9.19 (1.024; 95 vs 84
  calls — tighter framing shows more deck), s4 12.07 (1.018), s5 12.16 (0.997); 0 new programs (`v3/perf_ab`). Re-run on s3/s4
  after the saddle/ball changes (`v4/perf_ab`): s3 9.77 ms (0.897 — the true-height framing is tighter, 92 vs 99 calls), s4
  11.87 (0.994), 0 new programs.
- Softlock gate (`boss_stage_fight.mjs`, god bots, 2P, `v4/fight_s1..s5`): all five fights reach finaleDone + stageClear,
  0 page/console errors — TTK s1 115.9 s, s2 83.2, s3 65.7, s4 103.9, s5 105.7.
- Board panel: `v4/gap_panel.png` (6 rows: Varkhul, s4 intro, s1 card, captains, witchfire, s3 framing).
- Known: the stage-3 eagle head is still a large foreground mass (scale ×0.78 is modest; a lower/turned boss-fight head pose
  is a Stages call — offered on the coord board); Varkhul's plate reads near-black at a distance with gold trim carrying the
  read (asset's blackened steel); the s5 card holds 54 full ticks (unchanged this round).

## Wave C2 r13 — assets (Enemy Art C)
Board C2 r12 7.17 FAIL; Sol + Fable largest gap = Varkhul "slim figure ~1.3x Gorrim, flat teal disc helm, one stiff tan cape
slab, flail behind the body — an elite Hollow Knight recolour". Ref: docs/refs/c2/bosses/varkhul.png. Asset side only;
progress status untouched (bosses code builder owns it). Contract posted on _coord-C2.md (same 33-joint rig + names, 2.0 m
reference, knight hip landmarks → the hipHeight fit is unchanged; flail grip_main/head_tip, ball ring_tip/centre).

**Checkpoint A (new build, clay iterations — slot-free).**
- NEW `blender/build_boss_varkhul.py` (old build_boss_armor.py untouched; knight kit imported + re-parameterised in-process,
  never edited): bulked frame (shoulder_x .262, STYLE muscle 1.5 / chest 1.5 / traps 1.75 / delts 1.6 / arm 1.42), heavier
  fused plate (cuirass +4.4 cm, raised plastron with a gold rim, sternum cross, 4 flared faulds, 3-lame gorget, flared
  vambraces, big couters, HEAVY greaves with a front ridge + gold rim, big poleyns with a gold DIAMOND knee plate, broad
  sabatons), gilt serpent medallions + chain on the chest; HUGE layered pauldrons (rigid upperarm): domed cop r .215 +
  three stepped lames, raised haute-piece, gold rims/rivets, a gilt SERPENT coiled over the dome striking forward, two
  gold-capped spikes; FUR MANTLE collar over the shoulders (torus + shoulder masses + tufts, sdf-skinned chest/neck/spine);
  crested GREAT-HELM (tall bucket, raised face plate, gold keel, T-visor with an emissive glow bar in the slit, flared
  cheek plates, gold comb crest with a forward point, swept gold crown fins, red horsehair plume falling down the back);
  cream TABARD front (painted crowned serpent, crimson border, gold edge line, gold cross, torn hem) + two torn crimson
  side rags; long TORN crimson CAPE (upper part shoulders → belt in the mantle, lower part belt → ankles on the kilt chains,
  same cone family so it reads as one cape; gathered band at the belt; heavy vertical folds; ragged tongues + slit tears;
  gold border; gold crowned serpent painted on the back). Painters: blackened steel (46/44/48, warm 200/188/168 worn
  edges, rust-brown oil drift), gold 222/166/64 metal, mail at the joints (KINDS skin→mail micro), fur, linen.
- Materials get glTF extras `kcaMetalTint [.85,.3,.45,.5]` / `kcaMetalEnv .5` (patched into the GLB JSON after export;
  GLTFLoader → material.userData → characterLook hue-locked metal) — no code change needed.
- Flail/ball (`build_boss_weapons.py` flail_sculpt/ball_sculpt rewritten): short blackened-iron grip (grip_main origin,
  head_tip +0.24 m, was 0.60) — the chain leaves the fist like the ref; ball r .17 (+22 four-sided spikes on gold collars to
  r ≈ .30, riveted gold bands), ring_tip at origin, centre −0.27 (was −0.17), 2600 tris.
- Slot-free clay preview `tmp/vk13/vk_preview.py` (Blender's bundled python + stubbed bpy, OpenVDB polygonize, vectorized
  point-splat z-buffer, ~100 s for 4 views on an idle-ish machine): clay_v1 → v3 fixed the fur being carved away, a
  floating chest swag, swiss-cheese cape holes, scalloped tabard folds, the cape "shelf" at the belt.
- MACHINE: both Blender slots held 5 h+ by enemies-art-1 marauder/thief releases (12 + 9 GB RSS, swap 100 % full, load
  65–98, 7 wrappers queued incl. my flail+ball bake since 09:43) — posted on the coord board.

**Checkpoint B (RESUME after the 23 Oct overload, 2026-10-24) — baked, fixed, RELEASED.**
- Flail + ball baked (one job, 3 min): flail 1400 tris grip_main 0 / head_tip +0.24; ball 2600 tris ring_tip 0 / centre
  −0.27, sphere r .17, spike tips r ≈ .27 (bbox ±0.27, bottom −0.54). 0 boundary/non-manifold edges. validate-glb weapon
  "blade along +Y" fails exactly like the r12 files (a sword heuristic; n/a for a short grip and a hanging ball).
- Body fast build → in-game check (lineup + plinth turntable) found: (1) the cape was JOINED into the body mesh — the
  code's runtime-cape skip needs a mesh named *cape* → the cape is now its own skinned mesh `boss_varkhul_cape` (same
  atlas material, same skin); (2) plate read CHROME (edge wear `ridge*1.45` + a scratch layer lightened most plate texels)
  → wear = smooth01(ridge, .22, .7), scratch .32 → .16: now dark blackened steel with bright rims + gold (ref); (3) cape
  = narrow upper piece swallowed by the bulked back + a lampshade flare from a belt "shelf" (hourglass) → upper cape r .38
  → .50 drapes OUTSIDE the back pauldron-to-pauldron, a sloped yoke tucks its top under the fur (side view no longer a
  board standing off the shoulders), its hem overlaps the lower cape's top (+1 cm step, gathered belt band removed),
  both on the SAME 9 fold angles (one fold line shoulders → hem), lower flare r_hem+.3 → +.2, hem .11 → .13; (4) plume
  fell in 3 strands to mid-back (red on red) → one mass to the upper back; (5) the greave "front ridge" (S.project
  points slid onto the foot) was a floating zig-zag wire down to the sabaton → traced from the shin axis; (6) cape
  border tan rag colour → gilt-thread painter (semi-metal), 2 cm; tabard w .125 → .14 and both serpents bolder.
- Weights (all numbers from skin.stretch_report + my numpy LBS re-check `tmp/vk13/stretch_np.py` on the GLB): fast build
  body reach 21 / overhead 18 bad (torso flank at chest height bound to upperarm), cape kick/split bad (thigh share .55).
  Fixes: `armpit_post` (upperarm weight → chest when > .05–.18 m below/inside the upper-arm axis, ramp calibrated in numpy
  `tmp/vk13/armsim.py`), `mantle_post` (fur + upper cape weighted by HEIGHT hips → spine → chest; sdf + smoothing had
  leaked neck weight to the belt → twist tore it), `skin_kilt_vk` (thigh share .3, centre seam .2 tabard / .35 cape).
  Release 1 still had reach 13 / overhead 13 / twist 14 → release 2 = **0 bad in all 7 poses, body and cape**.
- Release (2 release bakes, ~18 min each — the first one's QA wasn't 0, so a second was needed): 23194 tris (body 9956,
  helm 2992, mantle 2588, cape 2000, pauldrons 2×1500, tabard/rags 1300, hands 1198), 4.4 MB, 2048 atlas. Height 2.27 m
  at the rig to the plume top (helm + crest front 2.16), hips y 1.04 (same landmarks → hipHeight fit unchanged), pauldron
  span 1.68 m (±0.84), depth −0.34..+0.56. validate-glb: ALL PASS except "far-away joints": 191 cape-hem verts 0.75–0.91 m
  from kilt_*_2. That can't be avoided for an ankle-length cape on the 2-joint kilt chain (no new joints allowed by the
  contract); the Captains' cape fails it the same way. Body far-joints 0 (fast build had 166).
- Promoted to public/assets/models/boss_varkhul.glb (r12 GLBs kept in tmp/vk13/r12/); release posted on _coord-C2.md.
- Perf: S4 boss phase `perfbench --dev --stages 4 --phases boss` = 1.32 ms est (RTX 5070) ≈ **12.6 ms ≈1650 Ti**, 142
  calls, 1.59 M tris, 0 new programs; `--parts actors` (boss + 2 heroes) = 36 % ≈ 0.45 ms. NO A/B possible for an asset
  (baseline builds load the same public GLB); the delta is +7k tris and +1 skinned mesh (+1 draw, +1 shadow draw). The
  PERF.md S4 boss row (9.65) is from an older calibration/tree, not comparable — flagged to Performance on the board.
- Evidence (progress/shots/bosses/c2r13/assets/): final_lineup_col/lineup_sheet.png, final_lineup_sil/lineup_sheet.png,
  r12_vs_r13_colour.png, r12_vs_r13_sil.png, final_turn/sheet.png (8 yaws: front / 3-4 / side / back),
  final_s4_fight/sheet.png + frame_0003.png (stage-4 game camera, next to Gorrim: >2× his height).
- Known / next: the cape reads salmon-red under the stage-4 key (the ref crimson is deeper: try cloth 118/14/20 →
  ~96/10/16 or a lower roughness); a mild waist pinch in the back view (upper cape r .50 → lower top .39); the cape's
  normal map shows fine corduroy-like ripples close up (Displace freq 11 on the cape shells) — invisible at game camera;
  in-game height is the code builder's def.height (board asked ~2× Gorrim — the fight frame already shows more).

## Wave C2 r14
Builder: Claude Opus 5.5 high (Argon out of quota). Board C2 r13 = 7.33 FAIL. Evidence dir progress/shots/bosses/c2r14/.

**Checkpoint A (code in, verification running).**
- 1. TAN RIBBON = MORVANE'S OWN RUNTIME CAPE (`_fx.js cape()`), not the spark. Probe `tmp/bosses14/rope_probe.mjs` (meshes
  under the boss view + fx objs, world extents): `boss_cape` 70.6 × 3.1 × 16.6 m at the first spark (rope0). Cause: both cape
  springs stepped ONCE per rendered frame with the frame dt; the swing spring (k 120, damping 5) is unstable above dt ≈ 0.3 s.
  Captures advance 500 ms per render (Game.advance → renderFrame(ms/1000)) → the swing grew ×1.3 per frame into a sheared
  70 m strip (pleat lines = the "strands"; the gold collar band + key light = the tan). Real play clamps dt at 0.1 s (stable)
  but any long frame fed it too. Fix: frame dt capped at 0.1 s and integrated in fixed 1/60 s substeps, state bounded
  (swing ≤ 1.2, lag ≤ 0.6/0.7, NaN-safe); `&capespring=r13` = old. rope1: cape 1.5–1.8 m in every frame. Also Varkhul's
  runtime cape uses the same code (skipped with the r13 GLB).
- Spark (`_fx.js stepSpark`, `&witchspark=r13` = old white orb): 3 fire-pool flame items per spark (2 silhouetted tongues in
  the hand's green body tint + an additive hot core), rooted on the floor, leaning back along the crawl, grow-in over 10 ticks;
  floor hot-spot orb 0.3 m green (was 0.55 m core-white, intensity 7 → blew out white); green crackle; scorch glow; ONE
  flickering green light for the lead spark = pooled pop-light slot 1 (hand keeps the last slot; light count unchanged → 0
  new programs). Flames/light dropped on pop and fx.dispose.
- 3. Morvane intro holds until t 290 (was 215): the card (announce at t 150) is dismissed at intro exit → ~140 ticks
  (`&morvaneintro=r13` = old).
- 5. Witchfire hand vs braziers (`&witchhand=r13` = old): deeper emerald body tint [0.04,1.2,0.3] around a hotter core
  [1.5,3.2,1.9] (value contrast inside the flame; braziers are pale mint), tongues ×1.14, core ×1.23, core gain 2.3, light 5.2.
- 4. Varkhul (`&varkhulturn=0` = r13): cheatYaw 0.78 rad (front 3/4) standing/stalking/posturing, 0.46 in attacks, 0.9 in
  the intro after the stride (eased 0.02 rad/tick); cape kicks via RigPost springs on the stride stop, every 12 ticks of the
  spin, and the taunt; looser kilt/cape chains (def.anim.springs.stiff 0.62).
- 2. GPU resets: shared additive edit Renderer._onContextRestored stagger 1.5–6 s (CHANGELOG_SHARED, `&ctxstagger=0`).

**Checkpoint B (verification, 10:10).** All captures RTX 5070, 0 page/console errors unless noted.
- Cape (acceptance 1): `spark_a` (Brann+Gorrim, 1st spark, 120 frames × 33 ms after 500 ms advances = the board cadence) cape max
  extent 2.04 m; `spark_b` (Seraphine+Brann, 3rd spark) 1.98 m; `spark_look*` both facings (−1/+1) ≤ 1.99 m (r13: 70 m).
  Sheets show no tan geometry. Spark: first look (0.26×0.62 tongues) read as a 16 px glint (`spark_crop24.png`) → tongues
  0.38×0.92 / 0.27×0.66 / core 0.18×0.5, emerald tint, and moved 0.36 m toward the lens + 0.04 m up (the fire pool soft-fades
  against depth within 0.2 m — on the floor it ate the tongues, same reason the hand sits 0.4 m forward).
- Morvane intro (`intro_s5`, STEP 50): card 141 ticks / 111 full (r13 85/55), first tick 153, bandCover 0, heroes never
  cut; he rises, turns 3/4 and holds the reveal with the card. clipcheck spike 6 = the 0.6 s camera hand-back after the
  intro → revealCam `out` option, Morvane 1.1 s. Swarm formation: green glow pool + spiralling motes added under it.
- Varkhul intro ×3 (`intros/s4_r1..3`): card 141/111, 0 GPU events, readback clean; clipcheck 0/2/2/0, 0/0/0/0, 0/1/0/0 —
  the flashes are the intro's own back-light strike (t 14) and the stage's storm after the 4.5 s quiet. Sheet: front 3/4 —
  T-visor, pauldrons and tabard visible through the card and into the fight.
- GPU resets: Windows nvlddmkm 153 at 09:49:54/59 and 09:53:09/11 (4 perfbench runs + ~6 captures on the GPU, load 16)
  broke `s3_r3` (context lost frame 53) and `s1_r2` (ended "NO WEBGL2"). Platform-side; posted on the coord board; re-runs queued.

**Checkpoint C (11:20) — root cause for the stage 1–3 intro losses found (my bug).** Capture wall-time per 120-frame intro:
s1 900–1000 s, s2 1250–1290, s3 1100–1210 vs s4 156–208, s5 111–134. Probe `tmp/bosses14/pending_probe.mjs` (wraps game.track,
lists pending promises + stacks, times advance): in the s1 intro every advance(50) took 8.0–10.0 s; ONE pending promise, 60 s old,
from `brute_brothers.js begin()` → `game.track(G.intro(...))`. Game.advance() first awaits pending promises (8 s cap), then ticks,
then awaits again (2 s) — but the group intro is a tick-driven script (game.wait per tick), so it can only progress when ticks
advance: a deadlock that times out every frame. Captains and the Wyrm Rider do the same (s4/s5 are Boss-class, untracked →
fast). Real rAF play never awaits pending promises → players unaffected; every scripted capture of the stage 1–3 boss intros
since C1 ran at ~1/8 speed with the page idle 10 s between frames — and these are exactly the stages with context losses that
had no Windows reset logged (r13 s1 ×2; today s1_r5 at 10:54, no nvlddmkm event). Fix: `_group.js G.run(p)` runs the intro
untracked (errors reported), used by brute_brothers / captains (×2) / wyrm_rider; `&introtrack=1` = old. Pre-fix runs: s1 r1/r3/r4
clean, r2 (09:49 Windows reset) and r5 (no reset logged) lost the context; s2 r1/r2 clean; s3 r3 lost (09:49 reset), r4 clean.
Post-fix batch s1 r6–r8, s2 r4–r6, s3 r5–r7 running.

**Checkpoint D (11:45) — intros ×3 acceptance.** Post-fix stage 1–3 captures run 112–150 s (was 900–1300 s). Table
`progress/shots/bosses/c2r14/intros/summary.json` (tool `tmp/bosses14/intro_table.mjs`), STEP 50, MS 6000:
| intro | runs | GPU events / readback garbage | clipcheck freeze/spike/flash/blank | card ticks / full / first | bandCover max |
|---|---|---|---|---|---|
| s1 Brutes | r6 r7 r8 | 0 / 0 | 0/0/0/0 ×3 | 144 / 114 / 126 | 0.048 |
| s2 Captains | r4 r5 r6 | 0 / 0 | 0/0/0/0 ×3 | 141 / 111 / 107 | 0.002 |
| s3 Wyrm Rider | r7 r8 r9 | 0 / 0 | 0/0/0/0 ×3 | 141–144 / 111–114 / 142–144 | 0.20 (wyrm legs, as r13) |
| s4 Varkhul | r1 r2 r3 | 0 / 0 | 0/2/2/0, 0/0/0/0, 0/1/0/0 (own t14 back-light strike + storm after the quiet) | 141 / 111 / 49–50 | 0 |
| s5 Morvane | r1 r2 r3 | 0 / 0 | 0/1/0/0 ×3 | 141 / 111 / 153 (r13 85/55) | 0 |
s3 r5/r6 (`intros/noboss/`) never reached the boss: the screen's last regular enemy survived 2 min of bot attacks (the probe
skips vipers) — flagged to Enemies & AI / Stages; r8/r9 used a probe copy that also clears vipers (`tmp/bosses14/boss_intro_full_kv.mjs`).

**Checkpoint E (12:00) — DONE → critic.**
- Softlock gate (`fights/s1..s5`, boss_stage_fight, god bots 2P, 0 page/console errors, 0 GPU events): all five reach
  finaleDone + stageClear — TTK s1 97.9 s, s2 35.6, s3 92.1, s4 101.2, s5 89.4. s5 carried a 120-frame × 33 ms clip from
  the first spark after the scenario's 500 ms advances (Morvane facing +X this time): no tan geometry (`fights/s5/sheet.png`).
- Perf A/B (`perf_ab/`, perfbench --baseline self, boss phase, base = all r14 toggles off): S4 11.87 ms ≈1650 Ti, ratio
  0.997 [0.994, 1.001]; S5 12.74 vs base 13.12 ms, ratio 0.967 [0.961, 0.970] (cheaper — smaller orb / no runaway cape);
  0 new programs. Absolute S5 is above the r13 12.26 because of today's machine noise; the same-browser ratio is the measure.
- Spark final (`spark_look5`, crops `spark_r14_2x_a/b.png`): mint-white core + emerald tongues on the floor, glow pool,
  green crackle; lead spark lights the floor (light 2.6–3.7). Core 0.26×0.62, orb 0.5 m.
- Varkhul stance (`stance_s4/stance_crops.png`): front 3/4 in idle/walk — visor, pauldrons, mantle, tabard read.
- Known: cape salmon / plume / medallions = Enemy Art C asks (coord board); the spark is still modest at game distance
  (by design "small"); s3 regular-wave stall flagged to Enemies & AI; Windows TDR resets remain a platform risk
  (TdrDelay owner action, perf-1650 notes); the s1 card covers ≤ 4.8 % of the Brutes' box (was 0.1 % in the deadlocked runs).

## Wave C2 r15
Builder: Claude Opus 5.5 high (Argon out of quota). Board C2 r14 = 7.33 FAIL. Evidence dir progress/shots/bosses/c2r15/.

**Checkpoint A (20:40, code in, verification running).**
- 1. RELIABILITY. The board's `intro-s1-run1-readback-garbage` (frames written 11:51:09 → 11:52:12 at ≈0.34 s/frame, first striped
  frame 156 ≈ 11:52:03) coincides with a LOGGED Windows reset: nvlddmkm 153 at 11:51:59 + 11:52:02 (powershell Get-WinEvent).
  At that minute the GPU also carried the marauder RELEASE bake (Cycles CUDA, progress/tmp/marauder_c2r9_rel written 11:51–11:53)
  and ~5 other capture browsers (enemies-ai gate s3boss_1..4 + full2p). My r14 losses match resets too: s3_r3 (frame 53,
  09:49:54), s1_r2 (frame 74, 09:49:54/59 or 09:53:09), s1_r5 (frame 16, 10:51:24 — r14's "no reset logged" was wrong; the
  event was there). Every corruption in the r14 record lines up with a logged TDR on a busy GPU; none with boss content.
  Shared additive edit `tools/capture.mjs` (CHANGELOG_SHARED): every report now has startedAt, frameWall (wall s per frame),
  windowsResets (nvlddmkm events during the run) and gpuResetXref (first bad frame vs nearest reset); corruption with NO
  reset within 30 s → pageError "GPU CORRUPTION WITHOUT A LOGGED WINDOWS RESET". (First version mis-read "no events" as a
  failed query — powershell exits 1 on an empty result; fixed with a KCA_OK marker; runs started before 20:40 lack the field.)
- 2. MORVANE HAND (`&witchhand=r14` = old): every 'flame' atlas frame is a cluster of 3 sharp tongues → the 4 fanned quads
  stacked ~12 spikes. Now 2 silhouetted emerald fireBurst lobes + 1 additive core, scrubbed back/forth through the living
  frames 0–3 (item age set per tick; erosion 0), licks = tiny dying fireBursts, and a soft dark halo just BEHIND the claw
  (lit alpha pool, black albedo, depth-tested → only the hall behind darkens). Braziers are stage-owned (fire.js billboards,
  stage5/hall.js) — not dimmed from boss code; the halo is the local-contrast lever.
- 2b. SPARK (`&witchspark=r14` = old): same soft fireBurst body (0.50×0.62 + lobe + core), always-on floor hot-spot 0.95 m and
  an emerald glow TRAIL (floor plane every 2 ticks, 0.9 s).
- 3. IDLE LIFE (`&bossidle=r14` = old): new private `src/anim/clips/_bossIdle.js twoBeat()` rebuilds the five boss idles
  (brute, captain, morvane_stance, varkhul, wyrm rider ride_idle 1.5 → 3 s) as 8 keys: one-sine weight shift (hips side
  3–4 cm + counter roll + yaw), raised-cosine breath (chest pitch 3.5–6°, hips rise, weapon/free-hand lift), head scan
  leading the sway by 60°. Old idles were one breath of ~2° / < 1 cm.

**Checkpoint B (20:55) — reliability evidence + first visual checks.**
- Board-mode intros (boss_intro_full, MS 6000, STEP 33, --warm 0 --mp4 --sheet, :5190), table `tmp/bosses15/intro_table.py`,
  runs in `progress/shots/bosses/c2r15/intros/`: 15 runs (s1..s5 ×3 in a row, 3 lanes): **14 clean** (RTX 5070, 0 events,
  0/182 striped, 0 page/console errors, card 141–143 ticks / 111–113 full). The one bad run, s1_r3, has 58 striped frames
  from clip_0059 at t 207.76 s → gpuResetXref: Windows reset logged at 20:21:56.8, **Δ −0.5 s**. Magic-VFX's
  `magic-vfx/c2r14/preview6-2p` went bad at the 20:19:16 reset (Δ −0.4 s). Resets at 20:19:15, 20:21:55 and 20:37:32 also
  hit s3_r2, s3_r3, s5_r3, s2_r3 and s4_r3, which stayed CLEAN: a reset corrupts some browsers, never boss-specific.
  Redo s1 ×3 (`redo_s1_r1..3`) running.
- Audit of all 550 capture reports written 24 Oct (`tmp/bosses15/corruption_audit.py`): 9 corrupted; 7 have a logged reset
  inside their run window (with in-flight counts 3–13 captures per reset); 2 context losses without one (ui-flow title page
  09:51:56, enemies-ai stage-1 probe 11:11:44 — neither a boss scene). Every boss corruption = a logged reset.
- Blender overlap (`tmp/bosses15/blender_xref.py`): 8 of 9 resets today fell inside a running Blender job (7 of them marauder
  builds — Cycles CUDA bakes; the 11:51:59 one = marauder RELEASE), the 9th (20:19:15) with 13 captures in flight.
  → For Performance / the owner: CUDA bakes + many WebGL browsers on the one GPU is the TDR pattern.
- Brute Brothers reveal bisect (`s1_gpu_rt`, realtime capture + game GPU timer on every frame, probe tmp/bosses15/boss_intro_gpu.mjs):
  4734 timed frames, programs 123 → 123 through the intro (0 shader compiles at the reveal), GPU p50 0.53 ms / p99 18 ms;
  outliers 35–98 ms during the intro and one 385 ms at the run's end, at random moments with normal draw counts (106–151) =
  other processes' GPU work (TIME_ELAPSED includes preemption). Nothing near the 2 s TDR threshold; nothing at the reveal.
- clipcheck spikes in the intros: s2 frame 37 = a hero hit flash on Brann (bots attack the gold captain), s3 frame 142/149
  (Wyrm Rider), s4 frame 17 (Varkhul's own back-light strike, as r14), s5 frame 174 (camera hand-back, as r14).
- Hand/spark look (`look/s5_b`, crops `hand_spark_2x_f40/f48.png`): soft green flame masses with licking tips and a mint core,
  no spikes; at 1x the hand separates from the pale-mint brazier. Fixes after s5_a: fireBurst made the r14 CORE tint read
  YELLOW → CORE_SOFT [0.3,2.4,1.4]; lobes taller; the spark's old floor ORB (half sunk into the floor → clipped into a hard
  white block, also in r14) removed in the soft mode; old every-4-tick glow dropped (trail replaces it), hot-spot 0.72 m.
- Idle (`lineup2`, metric `tmp/bosses15/lineup_diff.mjs` = % pixels |Δ|>24 between the 0.6 s and 1.8 s rows): r14 board
  brutes 5.4 / captains 3.7 / wyrm 7.7 / varkhul 5.3 / morvane 5.4 % → r15 6.7 / 6.3 / 8.8 / 11.2 / 7.6 % (amplitudes ×1.4
  after the first pass). Pairs `/tmp`-checked: brute head drops + shoulders turn + hammer shifts; Varkhul leans/twists, flail moves.

## Wave C2 r15 — assets (Enemy Art C)
Board C2 r14 bosses 7.33 FAIL; asset gap named by all three seats = Varkhul's soft materials ("salmon cape slab, lumpy pink
plume, white popcorn mantle", "cape-dominated bell"). Asset side only: blender/build_boss_varkhul.py + boss_varkhul GLB.
Rig / 33 joints / hip landmarks / flail + ball / cape mesh name unchanged. Progress status untouched (bosses builder owns it).

**Checkpoint A (slot-free clay + 3 fast builds + in-game).**
- WHY SALMON (measured, `tmp/vk15/redstat.mjs` = median of red-hued px): r14 cape in stage 4 = rgb 184/95/89, G/R .52, value
  .72. Three causes stacked: (1) albedo 118/14/20 + BM.p_rag's additive `rgb*1.25+0.03` fade (a +0.03 on G/B = pink);
  (2) the shared actor key (characterLook kKeyTone: floor 0.3, lift ≤ ×4) — any non-metal albedo below 0.075 lin lum is
  scaled ×4, anything between 0.075 and 0.3 is flattened to the SAME 0.3 (that also made the fur's root→tip range one pale
  value = the "white popcorn"); (3) boss_varkhul.js grade `desat: 0.3` desaturates the albedo BEFORE that lift, so even a
  pure red lands pink when key-lit. Plate/gold are metal → no diffuse key, unaffected.
- Fixes: soft albedos all < 0.075 lin lum (cloth 64/5/9, ridges 104/10/14, plume 72/6/10 → tips 116/16/18, fur 15/11/9 →
  40/33/27 → 76/64/51, tabard border 70/6/10, ink 38/24/18) and own painters (p_cloth_vk: no additive lift; p_plume_vk;
  p_fur_vk). All soft parts (cape, upper cape, plume, fur mantle, tabard + rags) are now ONE mesh `boss_varkhul_cape` with
  its own material `M_boss_varkhul_cloth` (same 3 textures — duplicate glTF texture entries deduped in patch_glb_extras —
  same program) carrying extras `kcaGradeDesat: 0.08`; additive shared edit in src/enemies/bosses/_look.js bossGrade()
  honours it (own grade uniform, in h.grades for bossShade; `&clothdesat=0` = old; CHANGELOG_SHARED; asked the bosses builder
  first on _coord-C2.md, no reply). Result (fast3, stage 4 stance crops): cape rgb 87/23/28 – 107/39/50, G/R .26–.36,
  value .34–.42 (r14 .52 / .72); programs 127 = 127 without the extra.
- CAPE geometry: new `FoldShell` SDF prim — the shell radius carries the folds (fold_profile: broad round ridges, narrow
  troughs, 6–7 folds across, shallow under the fur → 3.4 cm deep and splitting at the hem, same phase on the upper and lower
  cape so one fold line runs shoulders → hem; flat selvage over the last ~12° so the gilt border is a clean 2.4 cm strip).
  Folds graded in the painter by the same function (dark AO troughs, lit ridges). r13's piping-tube "folds" and the
  thickness-modulating Displace (corduroy / swiss-cheese holes) removed. Panel = ±72° round the back (r14 a full half cone =
  two side slabs + the bell), hem flare .2 → .06, upper cape r .50 → .46 and its top 4 cm further back (the narrower cape
  was carved by the back plate = holes). Hem thickness .65 → .95 cm. Bug found + fixed: FoldShell's angular gradient term
  blew up on the cone axis → a sliver of "cloth" along the axis (painted gold by the border band) — ρ clamped at 8 cm.
- PLUME: 13 flattened tapering strand clumps round a thin core, fanning sideways (∝ q^1.8) and in depth toward the tips,
  own lengths, 6 mm blend = dark partings; root → tip grading + 700/1900 m⁻¹ strand streaks. Own sculpt, rigid on head.
- FUR: base pelt only gently lumpy (Displace .014 @ 20 ×3 oct → .006 @ 8, shrunk 8 mm) + 96 shingled clumps (5 rows × 28,
  trace_in onto the pelt, flow = down + outward, flattened along the normal, tips settle onto the next row; none hanging over
  the chest); streaks along z, near-black grooves (cavity).
- MEDALLIONS: r .05 → .068 discs 7.5 cm lower (the fur covered them), recessed DARK steel field, one bold S-serpent r .011.
  TABARD: serpent width .021 → .032, 2.6 → 1.7 turns, gold outline ring, crown .056 → .07, near-black ink.
- Tris (fast): body 9200 (was ~9956), helm 2578 + plume 1000, pauldrons 1400 ×2, mantle 2188, upper cape 1200, cape 2624,
  skirt 1300, hands 1198 → 24 248 total (r14 23 194). Stretch QA bad 0 in all 7 poses, body + cape mesh.
- Slot-free clay preview `tmp/vk15/vk_preview.py` (r13 tool) for every geometry step; probes tmp/vk15/{matprobe,clear}.py.

**Checkpoint C (21:50) — DONE → critic.** All captures RTX 5070; evidence `progress/shots/bosses/c2r15/` (tools copied to `tools/`).
- 1. Reliability (`intros/summary.txt`, `reset_audit.txt`, `reset_blender_overlap.txt`):
  | intro | board-mode runs | clean | note |
  |---|---|---|---|
  | s1 Brutes | s1_r1–r3, redo_s1_r1–r3 | 5/6 (redo 3/3 in a row) | s1_r3 striped from frame 59, Windows reset 0.5 s before |
  | s2 Captains | r1–r3 | 3/3 | survived the 20:37:32 reset (r3) |
  | s3 Wyrm Rider | r1–r3 | 3/3 | survived 20:19:15 + 20:21:55 |
  | s4 Varkhul | r1–r3 | 3/3 | survived 20:37:32 |
  | s5 Morvane | r1–r3 | 3/3 | survived 20:19:15 + 20:21:55 |
  Intro-to-fight per stage (`fights/` + `fights2/s1`, boss_stage_fight 200 × 50 ms from spawn, `intro_fight_sheet.png` built from
  the MP4 — the capture's own sheet shows only the first 12 frames): all five reach finaleDone + stageClear (TTK s1 70.2 / 104.7,
  s2 48.7, s3 77.1, s4 102.5, s5 124.6 s), 0 page/console errors; fights/s1 striped from frame 132 at the 20:58:39 reset
  (Δ −4.4 s) → fights2/s1 clean. Also hit by a reset: my r14-toggle look run (21:40:50, Δ −0.3 s). 12 resets on 24 Oct, 11 of
  them during a Blender Cycles CUDA job (marauder, Varkhul fast/release, hands, Seraphine); 773 capture reports: 11 corrupted,
  9 with a logged reset in their window (first bad frame 0.3–4.4 s after it), 2 non-boss context losses without one.
  Reveal bisect: 0 shader compiles, no GPU outlier at the reveal (realtime GPU timer, `s1_gpu_rt`). No bisect/fix needed in boss
  code: no corruption without a logged reset. Owner lever = TdrDelay / not baking on CUDA while browsers capture.
- 2. Cast cue: `look/hand_spark_r14_vs_r15_2x.png` (old spike fan vs soft fireBurst masses), `look/s5_d/hand_spark_2x_r15.png`
  (hand + crawling spark with trail at 2x), `look/s5_b/hand_spark_2x_f48.png`.
- 3. Idle: `lineup2/lineup_sheet.png` (rows idle 0.6 / 1.8 s); Δ-pixel metric above.
- Perf (`perf_ab*`, perfbench --baseline self, base = `&witchhand=r14&witchspark=r14&bossidle=r14`, :5193): S4 boss 12.07 vs
  12.26 ms ≈1650 Ti (0.986); S5 boss --repeat 3: **12.74 vs 12.83 ms, A/B 1.002 / 0.984 / 1.000**, JS p50 8.6 vs 8.5, 0 new
  programs, same calls/tris. Single runs scattered 0.95–1.05 GPU and ±10 ms JS (null A/B 8.0/8.5; JS p50 follows GL-call
  contention: cpuprof busy totals flipped between runs) — the repeat run is the measure.
- Known: S5 boss is still at the 12 ms edge (as r14); braziers not dimmed (stage-owned); spark readability depends on catching
  it mid-crawl (sparks often hit within 0.3 s); s5 TTK 125 s vs r14 89 s (bot RNG; finale reached).

**Checkpoint B (ONE release, promoted).**
- Release `blender/out/varkhul_c2r15_release.log` (q med, 2048 atlas): 1211 s in Blender (queued ~40 min for memory/slot),
  peak RSS ~10.5 GB in the fast runs. 24 416 tris (body 9200, helm 2578, plume 1000, pauldrons 1400 ×2, mantle 2188, upper
  cape 1200, cape 2792, skirt 1300, hands 1198 + glow), 4.45 MB, 3 webp 2048 images shared by both lit materials.
  Stretch QA bad 0 in all 7 poses (body + cloth mesh). Extent unchanged (±0.841 x, height 2.235, hips y 1.04).
  validate-glb: ALL PASS except the known "far-away joints" (236 cape-hem verts on kilt_B_2 / 9 kilt_R_2 / 5 thigh_R, r13:
  191) — an ankle-length cape on the 2-joint kilt chain without new joints (contract), same as r13/r14.
- Promoted to public/assets/models/boss_varkhul.glb (sha256 971e75ab…; r14 release kept in tmp/vk15/r14/).
- Evidence (progress/shots/bosses/c2r15/assets/, all RTX 5070, 0 page/console errors, 0 GPU events, programs 127 = fast3
  without the desat extra): final_stance/stance_crops.png (board's boss_stance_stage scenario, stage 4),
  varkhul_s4_2x_a.png / _b.png (2x nearest game-camera crops), r14_vs_r15_stance_s4.png, final_lineup_sil/lineup_sheet.png,
  r14_vs_r15_silhouette.png. Cape in stage 4: median rgb 89/17/30, G/R .19, value .35 (r14 184/95/89, .52, .72).
- Silhouette: the hem bell is gone (narrower panel, less flare) and the plume reads as strands; in the lineup's near-profile
  view the hanging arms + the cape behind them still make a column, so the pauldrons don't break out as much as the board
  wants. A narrower UPPER cape wedge (±55°) would open the arm/torso gap — next round (one release per round).
- Colour lineup: final_lineup_col/lineup_sheet.png + r14_vs_r15_colour.png (mantle a dark brown pelt, not white; plume strands).
- PERF A/B (perf_ab/summary.md): two IDENTICAL production builds of the current tree (public/_bench, deleted after) with one
  bench-only loader patch so boss_varkhul.glb comes from each dist dir — the only differing file is the GLB (r14 vs r15).
  S4 boss, same browser, 16 clean samples each: ratio cand/base **1.003 [0.996, 1.008]** (no measurable change), calls 151 =
  151, tris 1.596 M vs 1.594 M, 0 new programs. ABSOLUTE ≈1650 Ti: cand 12.45 / base 12.35 ms — BOTH above the 11.1 target
  (r14 reported 10.34 for S4/S5 boss), so the overshoot is the current tree / busy machine, not this asset → flagged to
  Performance on _coord-C2.md.
- Known: silhouette column in the near-profile lineup view (see Checkpoint B); upper cape top stands ~4 cm off the back (only
  visible from behind); a fine vertical weave line pattern on the cape close up; validate-glb far-joint rule (by design).
- Next: narrower upper-cape wedge to open the arm/torso gap; pauldron medallions on the pauldrons themselves (ref) if the
  board still can't read the chest ones; consider letting the fur collar overlap the cape top at the back.

## Wave C2 r18 (owner round, Sol) — Brute Brothers

- Checkpoint A: read r18_common + r18_brutes and ogre_brutes reference. Saved four old GLBs/atlases + stance for same-session A/B. Existing 40° chest hunch hides face; full belly/forearm/foot wraps flatten colour. Plan: boss-only exposed skin/crossed harness, open-faced helms, thicker fingers, fur/torn hide, stone hammers; preserve rest rig and attack timing. Port5193, no server/Git mutation.
- Checkpoint B: first fast build finished in 304s: GOR 51,107 / MOG 52,055 tris (body33,942; hands3,600 each; kilt4,766). Seven Blender pose probes have 0 bad edges for each brother. Fast validation exposed inherited thigh-dominant knee vertices (>0.75m from joint; old GLB also fails this check) plus oversize new helm horns/crest. Release will ease far knee weights using existing ogre helper and shorten horns/crest; no rig changes. Expanded open-hand bounds to preserve distal fingers. Final paint projection, broad nose and large warts are queued for release.
- Rig audit: all 33 joint names/hierarchy preserved. Core rig + grip sockets use the original landmarks. Kilt spring rest points follow the wider new pelt (same F/B/L/R chain names and hierarchy); inverse binds therefore differ for those chains. This is an intentional costume fit, not an attack/retarget change.
- Checkpoint C: in-game fast1 fixes face visibility but exposes a lean body/tall neck and ribbed fur. Fast2 adds belly/forearm mass, drops sculpted head by 10.5cm reference, irregular flat pelt clumps, and tests both stone hammers. Discovered imported regular-ogre rig had changed since B17: neck/head joints are 3.5/8cm higher than shipped boss. Release explicitly restores boss-owned B17 landmarks (neck1.645, head1.78, head_dy-.07, crown1.94), keeping original attack/socket rig while fitting the larger face to it.
- Checkpoint D: fast2 in-engine 20/20 readbacks clean, both brothers idle skinCheck 0 stretched; distinct olive/red/paint + gear, face/underbite/tusks clear. Both stone hammers validator PASS (7,998/8,000 tris). ONE release queued (release_boss_brutes_r18.py): original B17 core rig, conservative belly depth, larger hands (.48 local sculpt scale; sockets unchanged), expanded meshing bounds, 10k-tri irregular pelt, 4px atlas gutter at 2048. Fast2 was 52,991/53,973 tris; final expected ~57k. Old Gor reload probe had ERR_NETWORK_CHANGED; retained and labelled, canonical comparison will use captured old geometry with caveat if needed; no GPU garbage.
- Checkpoint E: release bodies baked once at 2048, atlas fills GOR44.6% / MOG37.3% (exact report retained). Final Gor56,179 / Mog57,162 tris, both validate-glb PASS. Removed60 collapsed body triangles and two detached projected wart components (84 tris total) per brother after export, preserving remaining attribute bytes and all baked maps; future source has guards. All four geometry censuses currently zero collapsed/duplicate/invalid-index/nonfinite-UV/outside-atlas entries. Release seven-pose QA bad0 both. Final hammer1024 bakes finishing, then game capture/skin/perf.
- Checkpoint F — hand correction: close-ups caught a reversed hand HalfSpace in my helper (kept forearm and removed fingers). Corrected sign to -b, exported proper 5k L /4,999 R hands with a CPU-only geometry job (7pose bad0), and merged into SAME mesh/material/2048 atlas using per-vertex skin/nail colour plus a reserved16px white/flat-normal atlas cell (body vertex colours white). No second GPU release. Final Gor58,978 /Mog59,961; all4 validators PASS, topology/UV census clean. Maps embedded lossless WEBP (VRAM dimensions unchanged; GLBs13.9/15.4MB), original pre-fix evidence archived under pre-hand-fix, fresh final captures now running. Fine fur remains stylised clumps at close view.
- Checkpoint G: live skin checks found small shoulder/pelvis/pelt stretches that static7pose QA missed. Boss-only export polish now smooths core blends and keeps each pelt panel rigid on its OWN existing kilt_*_2 chain (parent+child springs still drive it; no angular cross-panel blends). Integrated polish into the builder. Fresh160 samples per brother over10 clips: ZERO stretched triangles, grip error0,20clean readbacks/0errors. Final footage re-shoot has sustained walk brain commands (the old one-shot moveTo was reset each tick); old capture correctly recorded pound+clinch+toss but its walk was idle. Preliminary frozen AB old heroes11.59ms vs10.34ms,20clean each,184calls equal,0newprograms. Final repeat now includes promoted r18 Seraphine (Brann still r2) in BOTH arms.
- FINAL: four GLBs validate PASS; Gor58,978, Mog59,961, hammers7,998/8,000. One mesh/material per brother;2048 body/1024 weapon maps. All33 joint names/hierarchy/sockets retained; core joint positions within0.000001m of B17, hand socket exact, kilt rest points fit wider pelt; head rest-axis quaternion differs0.0022 from B17. New stance -16° idle/-17° walk/-23° run, durations/events/attack timing unchanged. Heights/hurtboxes unchanged and cover measured idle tops (Gor3.19/Mog3.10).
- VALIDATION: CPU7pose bad0; LIVE160 samples x2brothers over10 full clips maxstretch0 and grip error0. Real stage1 boss60frames: walk40/pound26/grab12/throw2 pose samples across two bosses, grabbed hero12samples, maxstretch0. Final view20 +fight65 +skin20 readbacks clean; no final page/console/GPU errors. MP4 `stage1/fight-game-time.mp4`=60frames/6s at10fps; original capture tool clip is3x speed. Sheet is12 evenly spaced frames.
- PERF final frozen same-source/stance/heroes (Brannr2+Seraphiner18 in BOTH arms), ONLY4BruteGLBs differ: S1boss high1080p10.63→11.78ms≈1650Ti, ratio1.115[1.113,1.121],20clean each/0rejected,184calls both,0newprograms, VRAM686→693MB. Normalized JS max41.8→56ms: GPU<12 gate passes; no CPU/global gate claim. Brann still iterating; last finisher must run combined four-r18-model A/B; frozen all-old baseline and asset SHAs retained outside public in perf/baseline-whole-b17.
- EVIDENCE/limits: `progress/shots/bosses/r18-brutes/pack.json` points to old/new front3-4sideback, 2x heads,4x face/grip/pelt/stone-head crops, stage still/card, actual walk/pound/grab/toss video+sheet, QA and A/B. Remaining art limits: chunky fur/hide and close-up baked highlight edges. Lossless maps improve hand/normal fidelity at the cost of13.9/15.4MB GLBs (same GPU texture dimensions). Old Gor reload baseline had module network-changed warnings; final captures clean. No other boss/regular-ogre/encounter/card/renderer/shared-lib files changed; no commit.
- HANDOFF: progress bosses→critic with best stage still + six-second60-frame MP4; iter15/score7.58 unchanged. All owned jobs exited, process-audit.txt retained. No own public/_bench build folders were created (all frozen builds live under progress/shots/bosses/r18-brutes/perf).
