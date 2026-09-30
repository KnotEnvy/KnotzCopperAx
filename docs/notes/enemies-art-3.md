# enemies-art-3 — working notes (character artist, wave B)

Scope: Ogre Brute (Brute Brothers: green / red + silver tier) + Viper Maiden (jade / crimson / dusk + captain for the
Wyrm Rider boss) + weapon_ogre_hammer + weapon_whip_spear.
Owner files: blender/build_enemy_ogre.py, blender/build_enemy_viper.py, blender/build_weapon_ogre_hammer.py,
blender/build_weapon_whip_spear.py, public/assets/models/enemy_ogre*.glb, enemy_viper*.glb, weapon_ogre_hammer.glb,
weapon_whip_spear.glb, textures enemy_ogre*/enemy_viper*/weapon_*; visual fields of ogre.js / viper.js.

## Engine facts (read, not mine)
- Tiers = separate GLBs via tiers.<t>.asset + manifest entry each (weapon per asset). ogre.js tiers green/silver/red;
  viper.js tiers jade/crimson/dusk. def.anim = {blade:{R,pommel}, weight} overrides the anim profile (profiles.js).
- Ogre SCALE: built at reference scale (1.94 m, knight-like proportions work) and the armature + mesh are scaled by
  K=1.42 at export (applied transforms) -> native 2.75 m GLB. Weapon built at full scale (haft r = GRIP_R*K).
- lib additive: anatomy.HeadFrame reads optional P['head_dy'] (default 0) -> head pushed forward (hunch).

## Checkpoints
- [ckpt 0] session 1: nothing existed. Read pipeline/knight/marauder/seraphine. Plan above.
- [ckpt 1] build_enemy_ogre.py written (ref 1.99 m x K 1.42; head_dy -0.07; hand 0.4 = huge fists). Clay previews
  dev/ogre_full.png OK (tusked tiny head between traps, fur collar fringe, hide belly wrap + iron hoops, L pauldron,
  4-panel skirt, wrapped boots; red = horned iron cap, silver = 2 pauldrons). --fast --stage skin: 13.9k tris (red),
  stretch bad 1 (reach/overhead, L armpit (0.28,-0.07,1.29)), rest 0. Fast full build launched -> progress/tmp/ogre_fast.log.
  weapon_ogre_hammer.glb DONE (2600 tris, 457 s): build_weapon_ogre_hammer.py, nodes grip_main/head_tip(+0.29,0.96)/blade_tip(1.28).
- [ckpt 2] build_enemy_viper.py written (clay preview dev/viper_full.png reviewed -> fixed V-cut cuirass (own armhole
  cutter), halo-disc hood flange (now flat, cheek-level, below crown), bulky greaves / ball knee cops, floating sternum
  clasps (trace_in)). build_weapon_whip_spear.py written. manifest + ogre.js/viper.js visual fields + CHANGELOG_SHARED
  DONE (ogre height 2.75, anim overrides, tiers.asset, viper visual 'captain' tier). ogre green fast GLB exported
  (12772 tris). Running: ogre --fast (red/silver), viper --fast (all 4), whip-spear release. Logs progress/tmp/*.log.
- [ckpt 3] BUG found via engine skinCheck (thousands stretched) + validate-glb (verts > 0.75 m from joint, upperarm x
  0.605 = K^2): rescale() scaled connected edit bones in place -> compounding. FIXED (read all head/tails first).
  ogre fast r0 GLBs (green/red, silver in flight from pid 68156) are BROKEN -> must be replaced by the release build.
  Palette: hide darker (88,60,36), hammer stone darker (104,100,92) (viewer: stone head read white).
  Private vite :5158 (pid file scratchpad/vite_ea3.pid, cmd pid 59576) RUNNING.
- [ckpt 4] ogre skin-test after fix: validate OK (upperarm x 0.426, only 6 thigh verts > 0.75 m = giant limb). OGRE
  RELEASE launched (progress/tmp/ogre_rel.log) + hammer rebuild (hammer2.log). whip-spear DONE 2400 tris.
  viper jade fast: 12296 tris, build stretch 0 bad, ENGINE skinCheck 0 on 11 clips (r1/e_viper_jade_skin), viewer
  r1/v_viper_jade (emerald too minty -> darkened scale/cloth/rims for release).
- [ckpt 5] viper fast all 4 tiers exported (12296 / captain ~13.5k). VIPER RELEASE launched (progress/tmp/viper_rel.log, darker emerald). Ogre release HI took 2659 s (3 of my blenders in parallel). Lineup scenario qa/stage_lineup.mjs ready (ogre green/red, viper jade/crimson, marauder straw/rust).
- [ckpt 6] OGRE GREEN RELEASE exported 12804 tris 2.8 m (6787 s w/ contention); validate only 25 thigh verts > 0.75 m (giant limb, by design); ENGINE skinCheck r1/e_ogre_green_skin: 0 on idle/walk/light_1/light_3/grab, run 2, heavy 7 (1 frame), run_attack 8 (1 frame), hit_high 2, getup 8, knockdown 16-24 (spine<->upperarm armpit under the lat mass) -> r2 candidate (armpit weights / crotch-style bridge). Red + silver + viper release still baking.

## Round 2 (critic r1 3.83: red/silver GLBs torn = pre-fix fast r0 exports)
- [r2 ckpt 0] Backups of the r1 GLBs: progress/tmp/ogre_backup/. ROOT CAUSE of the residual armpit stretch (green knockdown 25 / launched 37 / taunt 28
  / magic 27): skin.restrict_adjacent forbids spine<->upperarm, but the ogre's armpit (giant lats) sits BELOW the chest bone, so the lat skin is
  spine-dominant and its upperarm blend was zeroed = hard weight step. FIX in build_enemy_ogre.py: `skin.ADJ["spine"] |= {upperarm_L/R}` (process-local).
  Skin test A (--stage skin, 25 min): build QA arms_down spine<->upperarm 17 -> 3; ENGINE scan (r2/s_skin_a, red slot) launched 37->17, knockdown 25->11,
  taunt 28->13, magic_cast 27-><7; left = kilt_F_1<->kilt_R_1 corner seam (5-10 edges, same as green r1, accepted). Stretch QA now uses engine scale
  (min_len 0.25/K). New CLI: --outdir <dir> (staging: models/ textures/ report there). Timing log per tier bake.
- Plan: (1) FAST build red,silver,green -> progress/tmp/ogre_fast (log blender/out/ogre_fast_r2.log) - end-to-end check + timing + interim
  non-broken red/silver into public/assets; (2) RELEASE red,silver,green in ONE run -> progress/tmp/ogre_rel (staging), validate, promote.
  QA scripts: progress/shots/enemies-art-3/qa/{scan.sh,skin_scan.mjs,stage_lineup.mjs}.
- [r2 ckpt 1] FAST red exported end-to-end (progress/tmp/ogre_fast/models/enemy_ogre_red.glb, 13852 tris, bake 1267 s contended; build QA reach bad 2, split 1).
  Killed the rest of the fast run (my PID). BAKE COST INSIGHT: every bake call re-syncs the WHOLE Cycles scene (all hi meshes): synthetic 6.5 M-tri
  probe = 983 s for 5 calls with everything visible vs 228 s with only the job's hi visible (4.3x). NEW `ScopedBaker` in build_enemy_ogre.py:
  albedo/prm/normal calls render only the job's own HI (hide_render on the rest); AO keeps the tier's whole HI set (occluders). `--no-scope` = old path.
  RELEASE launched: red,silver,green -> progress/tmp/ogre_rel (log blender/out/ogre_rel_r2.log). Each tier's GLB is written as it completes.
- [r2 ckpt 2] Interim: fast red (1024 tex) promoted to public/assets/models/enemy_ogre_red.glb (validate: only height 2.88 (horned cap) + 18 giant-thigh verts;
  engine scan r2/s_red_fast: 27 clips w/ stretch, max 19, all left = kilt_F_1<->kilt_R_1 corner seam 5-10 edges + launched hips<->kilt; arms clean; idle/walk 0);
  in-game lineup r2/ingame_fast/lineup2.png: green+red ogres sealed and distinct under stage-1 light, vipers OK, 0 page errors. silver still the broken r0 until release.
  Hammer head still reads pale in stage-1 light -> optional darker stone albedo (weapon build ~8 min Blender) AFTER the release frees the lock.
- [r2 ckpt 3] VIPER checks (no rebuild needed): critic engine scan = skinCheck 0 on all 50 clips x 4 tiers; validate-glb passes everything except height
  1.837 vs def 1.78 (hood crown, +5 cm, engine does not rescale models - cosmetic); viewer 3/4 + greyscale r2/m_viper.png: sealed, 4 tiers distinct by HUE
  (jade/crimson/dusk share one grey value; captain separates by gold pauldrons + spiked hood). Tier-by-value split would need a 4-tier bake (~3 h) - not cheap, left.
- [r2 ckpt 4] RELEASE RED DONE (13884 tris, 2048 tex; tier 2372 s of which bake 1684 s with ScopedBaker; prelude sculpt 432 + HI 3871 + LO 894 s).
  Build QA reach bad 1 / overhead 1 / split 1 (engine scale). validate: only giant-thigh 25 verts (same as green, by design) + height 2.88 (cap/horns).
  PROMOTED to public/assets/models + textures. Silver + green still baking (staging progress/tmp/ogre_rel).
- [r2 ckpt 5] RELEASE SILVER DONE (13704 tris, tier 2268 s) validated + PROMOTED. Green baking (last tier).
- [r2 ckpt 6] silver scan == red scan (29 clips w/ stretch, max 17, arms clean, idle/walk 0). Hammer palette stone (104,100,92)->(82,78,72) (pale in stage-1 light); rebuild queued behind green (log blender/out/weapon_ogre_hammer_r2.log; backup progress/tmp/ogre_backup/weapon_ogre_hammer.glb).
- [r2 ckpt 7] RELEASE GREEN DONE (12804 tris, tier 1732 s; whole run 11648 s = 3.2 h for 3 tiers) validated + PROMOTED (+enemy_ogre.glb). Engine scan green/silver/red r2 identical: idle/walk/run/light/heavy ~0, max 17 (launched), arm clips 10-13 (was 25-37), residual = kilt_F_1<->kilt_R_1 corner seam (r3 candidate: widen kilt cosine partition / weld). Hammer rebuild running.
- [r2 FINAL] All 3 ogre tiers released + promoted (green 12804 / red 13884 / silver 13704 tris, 2048 atlas), hammer stone darker (promoted; still reads pale-cream under
  stage-1 warm light -> r3: pure albedo is not the lever, try lower specular/roughness up on the stone). Final evidence: r2/m_ogre.png (viewer 3/4 + grey, all tiers
  sealed), r2/m_viper.png, r2/ingame/lineup2.png (stage 1: 3 ogres + 2 vipers, 0 page errors, skinCheck 0 idle), r2/sh_ogre_*_{walk,atk}/sheet.png, scans r2/s_*_rel/scan.log
  (50 clips: idle/walk/run/light/heavy 0; worst launched 17, arm clips 10-13). Staging/backup dirs deleted (git has the r1 GLBs).
  r3 candidates: kilt_F_1<->kilt_R_1 corner seam (5-10 edges in ~25 clips; widen kilt_angular_blend / weld panel corners); soot chest bars on red are faint;
  viper tiers share one grey value (hue-only separation); validate-glb flags 25 giant-thigh verts (>0.75 m) by design.
