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
