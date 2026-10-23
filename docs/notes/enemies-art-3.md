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

## Wave C1 r2-checkout (Opus, WSL2 / RTX 5070)
- [c1 ckpt 0] validate-glb on committed green/red/silver: everything PASS except "no far-away joints: 25 verts > 0.75 m"
  (thigh_L 12 / thigh_R 13). Dump (progress/shots/enemies-art-3/c1/farv.mjs): 7 inner-knee verts just BELOW the knee still
  thigh-dominant (0.64 thigh / 0.30 shin) + 18 kilt-panel hem corners (0.56 thigh / 0.31 kilt_B_2|kilt_F_2), all 0.75-0.79 m
  from the hip joint (giant 0.82 m thigh). FIX build_enemy_ogre.py `ease_far_weights()` after skinning (body + kilt LO):
  dominance handed to the vertex's own next influence (shin / kilt_*_2) on a smooth ramp 0.64..0.70 m (engine scale), so
  no weight step. Skin test (--stage skin --fast, red): eased body 9 / kilt 62 verts, validate far-joints 0, build stretch
  QA unchanged (all bad 0 except reach 2, same as r2). RELEASE green,red,silver launched -> staging progress/tmp/ogre_c1_rel
  (log blender/out/ogre_c1_rel.log).
- [c1 ckpt 1] RELEASE green/red/silver DONE in ONE run (879 s on the 5070: HI 234 s, bake ~125 s/tier); validate-glb
  **all PASS** for all 3 (far-joints 0; eased body 26 / kilt 62 verts). PROMOTED (models + textures + blender/out/ogre_report.json).
  Viewer c1/m_ogre.png (3/4 colour + grey): all tiers sealed, no shards. Engine scans c1/s_ogre_*/ (50 clips each): identical
  to r2 -- idle/walk/grab/kick/throw/jump 0, light_1 6, heavy 2, worst launched 17 / spiked 16 / mount 14; residual is
  the kilt_F_1<->kilt_R_1 corner seam (the F and R hide panels fuse at the corner on one shell, chains swing apart) +
  taunt spine/clavicle<->upperarm 13. Fix = slit the 4 panels (gap at the corners) -> silhouette change, needs eyes: r3.
  Sheets c1/sh_ogre_{tier}_{walk,atk}/sheet.png, montage c1/m_sheets.png: no tearing. 0 page errors everywhere.
  Viper: unchanged (r2 engine scan 0 on 50 clips x 4 tiers); the only viper notes are hue-only tier separation and
  validate height 1.837 vs 1.78 (hood crown) -- neither cheap/meaningful, left.

## Wave C1 r3 (Opus, agent A: ogres + vipers) — board r2 6.0: no readable ogre head, tiers identical in grey
- [r3 ckpt 0] Backups of the c1 sources in /tmp (build_enemy_ogre.c1.py etc.; git has the GLBs).
  OGRE HEAD: head_h 0.212 -> 0.33 (s 0.865 -> 1.347), height 1.99 -> 2.15 ref (crown ~3.05 m engine, +0.2 m; ogre.js
  height/hurtbox left at 2.75 = gameplay), neck_z 1.68 / head_base_z 1.86, head_dy -0.085 (head-first), traps 1.9 -> 1.45,
  neck 1.75, fur collar 1.5 cm lower. New ogre_face(): high brow shelf (eyes visible from the elevated game camera),
  explicit lid aperture + angry slanted upper lid AFTER all face ops (anatomy lids + brow buried the eyes), eye 1.42,
  bright amber iris (iris_deg 42), underbite jaw + jutting chin shelf + everted lower lip, mouth line, 4 lower teeth,
  thick flared tusks, pointed ears that stand off the skull, warm thin-skin paint. Clay previews c1r3/dev/ogre_heads.png
  (last tile = eye close-up), ogre_full.png.
  TIER SILHOUETTES (gear, rigid): green = black-hair topknot (head) + fang-and-skull trophy necklace (chest), red =
  helm_horned (blackened dome, ridge, cheek guards, massive bull horns), silver = helm_crest (iron war-mask with eye
  holes, serrated crest fin, fur plume) + heavy plate pauldrons both sides (iron dome, extra lame, 5 long spikes).
  VALUES: red dark (oxblood skin ~29 %, blackened iron, near-black hide), green mid, silver light (ash skin ~63 %,
  bleached hide, near-black woad). Skin painter: deep warm cavities, down-plane form shadow, ridge SSS tint, less chalk.
  KILT: panels narrowed (F .155 / B .2 / L,R .15) -> slit at the hip corners; front flap shorter.
  HAMMER (build_weapon_ogre_hammer.py): iron-shod maul -- chamfered granite core, thick bevelled iron striking caps with
  inset faces + studs, riveted middle band, leather grip with crossed rawhide spiral, rope lashing (2600 tris).
  WHIP-SPEAR: shaft r 1.65 -> 2.2 cm, 8 bigger vertebra links with hooked steel barbs on a wider S, bigger snake head +
  fangs, wider kris blade + swept barbs, emerald streamers; same tip/length (anim untouched).
- [r3 ckpt 1] FAST all 3 tiers (591 s, staging progress/tmp/ogre_r3_fast): validate ALL PASS (green 14072 tris, height
  3.19 with topknot); viewer c1r3/v_fast/tiers_{colour,grey,grey_50}.png: dark/mid/light ladder + 3 distinct heads.
  Interim fast GLBs promoted for engine checks. ENGINE scan c1r3/s_green_fast: 50 clips, max 6 (launched; was 17), the
  kilt_F_1<->kilt_R_1 corner seam is GONE. Lineups c1r3/ingame_fast/stage{1,2}/lineup2.png skinCheck 0, 0 page errors.
  Fixes after fast: silver toned down (blew out to white in stage 2), topknot -> 'brow' hair material (tan fur read as a
  horn in profile). RELEASE launched -> progress/tmp/ogre_r3_rel (log c1r3/rel.log).
  VIPER (build_enemy_viper.py, preview only so far): sleeveless suit (bare arms shoulder->vambrace, bone arm bands,
  no quilting seams) + long scaled hood tail on a 3-bone hair_* spring chain (engine springs.js animates hair_*),
  flared off the back with bone chevron bands; --outdir staging added.
- [r3 ckpt 2] RELEASE (one run, 2412 s contended) green 14102 / red 14314 / silver 15814 tris, 2048 atlas. validate: green +
  silver ALL PASS; red FAILED far-joints (34 horn-tip verts 0.78 m from the head joint) -> horns x0.86, red rebuilt alone
  (--tiers red, 551 s) -> ALL PASS; report merged into blender/out/ogre_report.json. All promoted (+enemy_ogre.glb = green).
  ENGINE scans c1r3/s_{green,silver,red}_rel: 45/50 clips 0, worst 4-5 (taunt spine<->upperarm, grab_hit/knee
  hips<->thigh, mount kilt_B_2 self) -- r2 was 29 clips, worst 17; the kilt corner seam is gone.
  VIPER RELEASE (4 tiers, 4228 s incl. one 29-min contended bake call): validate ALL PASS (captain height 1.90 = crest),
  engine scans jade + captain 0/50. Promoted (+enemy_viper.glb = jade, blender/out/viper_report.json). Wyrm Rider boss
  showcase OK (captain tail streams behind on the wyrm). Staging dirs deleted.
  PERF stage 2 combat (dev, High): 0.98 ms est = 9.38 ms ≈1650 Ti, 147 calls, 604k tris, 0 new programs (perf/summary.md).
  My delta is <= +2k tris per ogre / +0.65k per viper on the same single skinned mesh + material (no new calls/programs);
  the calls/tris rise vs the 8.1 ms / 137 calls reported earlier comes from other teams' concurrent work.
- [r3 FINAL] evidence progress/shots/enemies-art-3/c1r3/final/:
  viewer/tiers_colour.png, tiers_grey.png, tiers_grey_50.png (3/4 rest pose, hammer) · viper/vipers_{colour,grey}.png +
  viper_side/vipers_colour.png (hood tail + bare arms) · weapons.png (hammer + whip-spear solo) ·
  sh_{green,red,silver}_{walk,light_1}/sheet.png + sheets_walk_atk.png · ingame/stage{1,2}/lineup.png (1600x900) +
  ingame/stage2_heads_2x.png, stage1_heads_2x.png, stage2_lineup_grey50.png · boss_wyrm/shot.png · perf/.
  Exact commands (from the project root; PATH must reach node -- else use /home/knotz2/.local/share/fnm/aliases/default/bin/node):
    viewer:   bash progress/shots/enemies-art-3/qa/viewer3.sh <out> /assets/models          (ogre tiers colour/grey/50 %)
              bash progress/shots/enemies-art-3/qa/viewer_viper.sh <out> /assets/models [side]
    sheets:   node tools/capture.mjs --url "/?mode=showcase&what=enemy&id=ogre&tier=<t>&anim=walk&cam=game&nocache" \
                --frames 8 --step 110 --every 1 --sheet --size 900x700 --out <dir>     (anim=light_1: --step 80)
    skin:     bash progress/shots/enemies-art-3/c1/scan.sh ogre <tier> <dir>      (all 50 clips; viper <tier> too)
    validate: node tools/validate-glb.mjs public/assets/models/enemy_ogre_<tier>.glb
    lineup:   KCA_PRE=3600 KCA_SPAWN="ogre:green,ogre:red,ogre:silver,viper:jade,viper:crimson,marauder:straw,marauder:iron" \
              node tools/capture.mjs --url "/?mode=stage&stage=2&p1=brann&nocache" \
                --scenario progress/shots/enemies-art-3/qa/lineup.mjs --out <dir>    (stage=1 likewise; use lineup.png --
                KCA_PRE 3600 clears the stage-title banner; lineup2 is ~1.9 s later when the ogres already attack)
    crops:    node progress/shots/enemies-art-3/qa/crop.cjs <lineup.png> <out.png> 730 250 440 190 2   (stage-2 heads 2x;
              args left top w h scale [grey]); 50 % grey: crop.cjs <in> <out> 0 0 1600 900 0.5 1
  Known: in stage-2 light the silver skin still reads near-white and its iron reads navy (env reflection); green vs red
  value gap is smaller in game than in the viewer (silhouette carries the tier read); silver crest helm is busy at 3/4.
  Ogre crown now ~3.05 m (topknot 3.19, red horns 3.25, silver crest 3.31) while ogre.js height/hurtbox stays 2.75.

## Wave C1 r4 (Opus, Enemy Art) — board r3 6.5: viper = uniformed mannequin, whip-spear validate FAIL, ogre follow-ups
Backups of the r3 sources: /tmp/build_{enemy_viper,enemy_ogre,weapon_whip_spear,weapon_ogre_hammer}.r3.py (git has GLBs).
- [r4 ckpt 0] WHIP-SPEAR (build_weapon_whip_spear.py): butt -0.58 -> -0.15 (rattle 3 beads + short point; lowest point
  -0.246 m), grip wrap -0.09..0.14 kept at the hand-sculpt radius (GRIP_R 1.7 cm: the fist must not clip), everything
  above the grip x1.4 thicker (shaft 3.1 cm, vertebrae, joint rings, snake head 5.8 cm, fangs, kris blade 6.4 cm, barbs),
  emerald cord band mid-shaft; tip 1.52 unchanged. validate ALL PASS (+Y 1.520 / pommel -0.246 / 1.765 m, 2600 tris).
  viper.js anim.blade.pommel 0.6 -> 0.25 (blade guard length), springs {hair 1.3, stiff 0.55} (tail swing).
  HAMMER (build_weapon_ogre_hammer.py): the inset panel on each striking face -> a crowned convex face (9 mm dome,
  fbm wear, 4 peened chips); the two 0.2 m sphere "knapped facets" on each broad cheek (= the concave dents every
  camera sees) -> flat faces with small edge chips. validate ALL PASS.
- [r4 ckpt 1] OGRE (build_enemy_ogre.py): silver skin 160 -> 128 grey (~50 % luma, mottle_hi 196 -> 160, warm/cool
  shifted down); STYLE eye 1.42 -> 1.7 (+20 %) + lid aperture x1.2, tusks r 13.5 -> 16.2 mm and 20 % longer, wider mouth
  slit + near-black mouth-cavity paint (tattoo channel, PAL tattoo 22/10/10) behind bone teeth/tusks, dark socket ring
  framing each bright iris; forms: squared pec slabs + under-pec shadow line, sternum groove, belly front mass + overhang
  crease + navel, deltoid caps + biceps; subtle warty relief layer (Displace fbm 2.8 mm @26/m on torso/limbs below the
  neck, never the face) for the normal bake. Clay c1r4/dev/ogre_full.png, ogre_heads.png.
- [r4 ckpt 2] VIPER REBUILD (build_enemy_viper.py), clay c1r4/dev/viper_full.png -> fast c1r4/dev/vfast*/m_*.png:
  proportions: height 1.78, shoulders 0.172 (marauder 0.218), hip joint 0.925 -> 0.965, knee 0.5 -> 0.53, pelvis 1.01,
  head 0.226 -> 0.214, slim STYLE (waist 0.6, traps 0.46) + LEG_STYLE muscle 0.35 (long lean legs);
  head = BH.sera_head (the lib head at fem=1 keeps a male jaw = "hard-jawed mannequin") + BH.brows_paint + own make-up:
  berry lips, long kohl wing to the temple, lower liner, lid shadow, three scale dots; olive-bronze skin 172/122/92
  (was a pale 186/146/118); slit-pupil yellow-green iris; skin painter BH.p_skin (lash line).
  costume: thin (3.5 mm) black sleeveless high-collar suit + leggings (neck->shoulder transition reads), scale
  corset-cuirass from the hip belt to a V top edge (no collar/shoulder plates), narrow cinched waist sash, hip-slung bone
  vertebra belt, two narrow tapering loin tongues (F to 0.70, B to 0.64; NO side panels), slim pointed shin strips
  (no scale rings) + small knee discs, thinner boots; serpent-scale shoulder MANTLE (3 thin scale lames, dark rims, one
  short bone fang; captain both sides, gold rims) replaces the white bone pauldron.
  hood: tighter face oval, hem high at the throat, cowl rim dark (gold on captain); COBRA SHEET = a thin teardrop
  sheet behind the head (sphere-shell, concave to the face), narrow at the crown, widest (+-0.235 s) at jaw level,
  tapering into the neck; pale belly-scale bands on its FRONT face, spectacle marks on its BACK face only (paint masks
  hug the sheet -- a bare Sphere mask spilled over the whole cowl in fast r4a = striped towel). Tail: 3-bone hair_*
  chain now to the calves (z 0.44, was 0.82), broader, 9 bone chevron bands.
  Fast jade/captain: validate OK, build stretch QA bad 0 everywhere; interim fast GLBs promoted for engine checks.
  In-game stage 2 (c1r4/dev/ig_fast/s2/lineup.png): vipers visibly slimmer/longer-legged than the marauders, tail to the
  calves, spearhead legible uncropped; skinCheck 0, 0 page errors. Walk side sheet c1r4/dev/walk_side/sheet.png.
- [r4 ckpt 3] RELEASES (staging, then promoted): ogre green/red/silver one run 1367 s (14092 / 14304 / 15808 tris);
  viper 4 tiers 1338 s; then viper r4c (second release, 1356 s) after viewing the release heads: lips baked a muted
  mauve and the lib's glossy lip roughness turned them into a pale specular smear -> own p_viper_skin (BH.p_skin + 85 %
  saturated lips, +0.26 roughness), kohl wing radii x1.4, cobra spectacle marks smaller/softer (full-size bone rings read
  as cartoon eyes from behind), LEG_STYLE muscle 0.15 + slightly smaller hip masses. 13364 tris (captain 14134).
  hammer re-baked twice (crowned faces, then no cheek scoops). Staging dirs deleted after promotion.
- [r4 FINAL] QA (exact commands, from the project root; N=/home/knotz2/.local/share/fnm/aliases/default/bin/node):
    validate: $N tools/validate-glb.mjs public/assets/models/<glb>   -> ALL OK: enemy_viper_{jade,crimson,dusk,captain},
              enemy_ogre_{green,red,silver}, weapon_whip_spear (PASS blade along +Y: +1.520 / -0.246 m), weapon_ogre_hammer.
              Outputs c1r4/validate_*.txt.
    skin:     PATH=$(dirname $N):$PATH bash progress/shots/enemies-art-3/c1/scan.sh <viper|ogre> <tier> <dir>  (50 clips)
              -> c1r4/skin_summary.txt: viper jade/crimson/dusk/captain 0/50 clips, 0 tris. Ogre (all 3 tiers identical):
              7 clips, sum 18, max 4 (r3: 5 clips, sum 19, max 5): mount kilt_B_2 self 4, taunt spine 4, grab_hit/knee
              hips<->thigh_R 2, launched spine<->upperarm_R 2, pommel hips<->kilt_L_1 2. NOT driven to 0 (budget went to the
              viper); in-game lineups skinCheck 0.
    viewer:   bash progress/shots/enemies-art-3/qa/viewer_viper4.sh <out> /assets/models   (3/4 colour+grey, side, face, back)
              -> c1r4/viper/vipers_colour.png, vipers_grey.png, vipers_side_back.png, viper_heads_2x.png (face crops);
              ogre: PATH=... bash progress/shots/enemies-art-3/qa/viewer3.sh c1r4/ogre /assets/models -> tiers_colour/grey/grey_50.
              (viewer view=face is framed for human height and clips the ogres -> ogre heads from in-game crops instead.)
    weapons:  $N tools/capture.mjs --url "/tools/viewer.html?model=/assets/models/weapon_<w>.glb&view=<front|three-quarter>"
              -> c1r4/weapons/weapons.png
    lineups:  KCA_GAP=1.12 KCA_PRE=4600 KCA_SPAWN="viper:jade,marauder:straw,ogre:silver,viper:crimson,marauder:iron,ogre:green,viper:dusk,ogre:red" \
              $N tools/capture.mjs --url "/?mode=stage&stage=<1|2>&p1=brann&nocache" --scenario progress/shots/enemies-art-3/qa/lineup.mjs --out c1r4/ingame/stage<N>
              -> skinCheck 0, 0 page errors, RTX 5070 both stages. Crops (crop.cjs): stage{1,2}_lineup_grey.png,
              stage{1,2}_lineup_grey50.png, stage2_vipers_2x.png, stage2_ogre_heads_1x.png / _2x.png.
              Greyscale stage 2: vipers separate from marauders by shape alone (narrow shoulders/waist, long legs, tail line).
              Silver ogre reads mid blue-grey under the new stage-2 actor lighting (no blow-out).
    walk:     $N tools/capture.mjs --url "/?mode=showcase&what=enemy&id=viper&tier=jade&anim=walk&yaw=70&nocache" --frames 12 \
                --step 60 --every 1 --sheet --size 600x800 --out c1r4/walk_jade   (tail angle changes frame to frame; modest swing)
    boss:     $N tools/capture.mjs --url "/?mode=showcase&what=boss&id=wyrm_rider&scene=fight&nocache" --out c1r4/boss_wyrm
              (+ --frames 12 --step 400 --sheet -> c1r4/boss_wyrm_sheet): captain seated on the wyrm in most frames, crest +
              gold mantle + long banded tail streaming; the single still caught an attack pose (standing). No boss code touched.
    perf:     $N tools/perfbench.mjs --dev --stages 2 --phases combat --samples 12 --out c1r4/perf -> High 1080p combat
              0.88 ms est = 8.43 ms ≈1650 Ti (12/13 clean), 130 calls, 601k tris, passPx 8.94, 0 new programs (r3: 9.38 ms,
              shared tree changed since -- not an isolated A/B). Viper LO tris 12.3k -> 13.4k on the same single mesh/material.
  Known: viper lip paint edge is boxy at 2x; face reads a little flat in the normal map (sera_head is subtle at LO);
  leggings still slightly heavy at the thigh in 3/4; tail swing in an in-place walk is modest (springs hair 1.3/stiff 0.55);
  forward-leaning predatory idle/walk not done (needs clips -- anim team); ogre residual stretch 7 clips max 4; silver
  ogre's war-mask hides most of his face at 1x.

## Wave C2 r1 (Opus, Enemy Art agent A) — board C1 r4 6.67: viper = hooded jumpsuit + doll face, tiers hue-only, silver ogre chalk-white + masked
Refs used (looked at first): docs/refs/c2/enemies/viper_maiden_v2.png (PRIMARY), viper_maiden.png + viper_tiers.png (crest
shape + tier value/gear ladder only), bosses/wyrm_rider.png (captain), enemies/ogre_brutes.png (silver-paint brother).
Backups of the C1 r4 sources: /tmp/build_{enemy_viper,enemy_ogre,weapon_whip_spear,weapon_ogre_hammer}.c1r4.py; release
silver GLB /tmp/enemy_ogre_silver.c1r4.glb (git has all GLBs).
- [c2r1 ckpt 0] OGRE SILVER (build_enemy_ogre.py helm_crest + TIER_PAL silver): war-mask REMOVED -> open riveted skullcap
  (front edge raised 0.05 -> 0.058) + a short nasal bar, crest fin + fur plume kept (tier silhouette); skin 128 grey (~50 %)
  -> warm stone-grey 104/94/86 (~37 %), near-black woad -> silver-white war stripes (warA layout, 206/210/214 — the ref's
  silver-painted brother), iron patina warm rust (was blue = read navy). Fast silver (staging progress/tmp/ogre_c2_fast,
  222 s) promoted for checks: stage-1 lineup c2r1/dev/ogre_s1/lineup.png + silver_head_3x.png -> mid grey under the fire
  (no chalk), eyes/nose/tusks visible, skinCheck 0, 0 page errors, RTX 5070.
- [c2r1 ckpt 1] VIPER REBUILT to the v2 ref (build_enemy_viper.py rewritten; rig/pipeline/export flow kept): NO hood, NO
  suit. Rigid cobra CREST behind the head (sphere-shell sheet, +-0.205 s wide = wider than the skull both sides, ~9 cm
  above the crown, notch for the ponytail, trim rim, pale belly bands on the inner face); slicked hair cap + HIGH PONYTAIL
  over the crest (3-bone hair_* chain on the hanging part, the arc over the crest rides the head); sleeveless scale
  cuirass with a stand collar + bronze serpent clasp (no placket/buttons); bare arms + coiled bronze armlets + laced
  leather bracers + fingerless gloves; wide belt + bronze buckle + 9 bone FANGS (no bead/pom-pom belt); tabards = scale
  centre panels F/B (pointed, trimmed) over 6 light torn side layers (ragged hems + slits) on the kilt chain; dark
  leggings; wrapped shins (light wraps + crossing leather bands); bronze knee cops; flat strap sandals on bare feet.
  Face: sera_head + heavier upper lid over the iris top with a cat-eye tilt, raised lower lid, lid crease roll; fierce
  brows; lips painted on the sculpted lip shapes (no box); thick kohl liner + wing, lower liner, scale marks under the
  left eye; slit-pupil eye painter with stronger convergence (wall-eye fix), iris_deg 36 -> 30.
  Tier gear: crimson + captain bronze/gold bracer PLATES (rigid on forearm), dusk dark torn half-cape, captain red
  short cape + spiked gold crest + both mantles. Value ladder in TIER_PAL (jade light / crimson mid / dusk dark).
  Clay preview c2r1/dev/viper_full.png + viper_head.png (r1a: puffy cap sleeves + short collar + hose ponytail -> fixed).
- [c2r1 ckpt 2] FAST all 4 tiers (r1a, staging progress/tmp/viper_c2_fast, 685 s): validate ALL OK, stretch QA bad 0, 13.5-15.7k
  tris; viewer c2r1/dev/vfast/tiers_colour_grey.png = the GREYSCALE LADDER WORKS (jade light / crimson mid / dusk dark /
  captain black+gold); engine skin scan jade 0/50. In game (c2r1/dev/ig_fast/s{1,2}) the costume reads (bare-armed
  warrior women, light tabards, wrapped shins, sandals; nothing like the marauders) BUT the enemies face sideways at the
  beat-'em-up camera, so the flat crest was EDGE-ON = invisible.
  Crest iterations (each a fast build + viewer + in-game check): r1b elliptic cone shell around the back of the head
  -> visible in profile but flat-topped = a mitre/box hat; r1c egg shell cut by a back-leaning plane -> reads as a
  round sun-bonnet in 3/4 and a HELMET/HOOD from the game camera (dead end -- the board's r4 complaint). r1d (current):
  spade hood sheet behind the head (front/3/4 frame) + a scaled SERPENT body rising up its back and arching over the
  crown into a flat cobra head with fangs above the brow (profile read, sky between it and the skull); ponytail tie
  moved to the back of the head, threaded through a trim ring in the hood. Fangs moved to their own rigid-hips piece
  (they were dropped as < 24-vert islands, and split across kilt chains). Face: raised lower lid + under-eye scale
  dots removed (read as bags/blemishes), brows thinner + higher, upper lid a touch more open. No cuirass centre seam.
  Silver ogre RELEASE (staging progress/tmp/ogre_c2_rel, 898 s contended): 15782 tris, validate ALL OK, promoted
  (GLB + textures); engine scan = r4 residual (7 clips, max 4: mount kilt_B_2, taunt spine, ...), unchanged.
- [c2r1 ckpt 3] VIPER RELEASE (one run, staging progress/tmp/viper_c2_rel, 2229 s contended): jade 13921 / crimson 14441 /
  dusk 14053 / captain 16111 tris, 2048 atlas, build stretch QA bad 0 every pose; validate ALL OK (4 tiers); promoted
  (GLBs + enemy_viper.glb = jade + textures + blender/out/viper_report.json). r1d additions in the release: dark bands
  along the serpent + a small flared hood behind its head + bronze eyes (the pale arc read as a plume at game distance),
  painted face creases damped 55 % on the head (fast read 'older/harsh').
- [c2r1 FINAL] evidence progress/shots/enemies-art-3/c2r1/final/ (exact commands, from the project root,
  N=/home/knotz2/.local/share/fnm/aliases/default/bin/node):
    viewer:  bash progress/shots/enemies-art-3/qa/viewer_viper4.sh <out> /assets/models  -> viper/vipers_colour_grey.png
             (3/4 colour + GREYSCALE row: jade light / crimson mid / dusk dark / captain black+gold), vipers_side_back.png,
             viper_faces.png (montage: node progress/shots/enemies-art-3/qa/mont.cjs out cols w h imgs...)
    skin:    PATH=$(dirname $N):$PATH bash progress/shots/enemies-art-3/c1/scan.sh viper <tier> <dir> -> jade/crimson/dusk/
             captain 0/50 clips (c2r1/skin/); ogre silver = r4 residual (7 clips, max 4)
    lineups: KCA_GAP=1.12 KCA_PRE=4600 KCA_SPAWN="viper:jade,marauder:straw,ogre:silver,viper:crimson,marauder:iron,ogre:green,viper:dusk,ogre:red" \
             $N tools/capture.mjs --url "/?mode=stage&stage=<1|2>&p1=brann&nocache" --scenario progress/shots/enemies-art-3/qa/lineup.mjs --out ingame/stage<N>
             -> RTX 5070, 0 page/console errors. Crops (crop.cjs): stage2_vipers_2x.png, stage{1,2}_lineup_grey50.png,
             stage1_silver_head_3x.png, stage1_vipers_2x.png. NEW qa/lineup_all.mjs = skinCheck on EVERY enemy
             (skinCheck('enemies') only checks the first one = a stage spawn): the 2-6 stretched kilt-seam tris in these
             lineups are ALL on the marauders (another builder's GLBs, changed this wave) -- vipers + ogres 0 (coord note).
    boss:    $N tools/capture.mjs --url "/?mode=showcase&what=boss&id=wyrm_rider&scene=fight&nocache" --frames 12 --step 400 --sheet
             -> boss_wyrm_sheet/sheet.png (captain on the wyrm, 0 errors; no boss code touched)
    walk:    ...&id=viper&tier=jade&anim=walk&yaw=70 --frames 12 --step 60 --every 1 --sheet --size 600x800 -> walk_jade/sheet.png
    perf:    $N tools/perfbench.mjs --dev --stages 2 --phases combat --samples 12 --out perf -> High 1080p combat 1.03 ms est =
             9.86 ms ≈1650 Ti (12/12 clean), 146 calls, 670k tris, 0 new programs. NOT an isolated A/B (shared tree moved:
             r4 8.43 ms / 601k tris); my delta = same single skinned mesh + material per enemy, viper +0.5k tris (captain +2k).
  viper.js: springs hair 1.4 / stiff 0.7 (ponytail). Stiff viper walk -> request posted to Heroes & Animation (coord).
  Known: one hair-cap groove runs onto the forehead (reads like a scar) and the crest's inner bands show as small dark
  bars above the head at 2x -- both need a re-bake (one release per family this wave) -> next round; face still a bit
  hard/older at 2x (sera_head creases in the bake); dusk half-cape / captain cape are body-skinned (no spring) and read as
  flat back panels; crest serpent reads 'crest' more than 'cobra' at 1x; ogre residual stretch 7 clips max 4.
