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
