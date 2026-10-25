# enemies-art-1 — working notes (character artist, wave B)

Scope: Pot Thief (blue/green sack variants) + Ashen Marauder (straw/rust/violet/iron tiers) + club/mace weapons.
Owner files: blender/build_enemy_thief.py, blender/build_enemy_marauder.py, blender/build_weapon_mace.py (club +
3 maces), blender/lib/charkit.py (NEW, additive: shared build helpers copied from build_hero_gorrim.py QA/UV/kilt code),
public/assets/models/enemy_thief*.glb, enemy_marauder*.glb, weapon_club.glb, weapon_mace*.glb,
public/assets/textures/enemy_thief*/enemy_marauder*; visual fields of src/enemies/types/marauder.js; src/enemies/types/thief.js (stub).

## Engine facts (read, not mine)
- AssetLoader.character(def): GLB = /assets/models/<def.asset>.glb; weapon = manifest[def.asset].weapon (GLB) else
  procedural def.weapon. No material-variant / gear-toggle support -> tiers = SEPARATE GLBs, selected by
  `tiers.<t>.asset` in marauder.js (spawnEnemy spreads tier over base def, so `asset` overrides) + one manifest entry
  per tier asset (weapon per tier). One Blender build bakes ONE shared atlas layout; per tier the albedo/prm passes are
  re-baked with the tier palette and only that tier's gear meshes are joined -> 4 GLBs from one sculpt/LO/UV/AO/normal.
- Untiered stage-1 marauders = straw look (enemy_marauder.glb). Showcase: what=enemy&id=marauder&tier=rust.
- Anim profile 'marauder': blade R 0.62 -> weapons top out ~0.6-0.7 m above the grip.

## Checkpoints
- [ckpt 0] session 1 (after usage reset): nothing existed. Read pipeline/rig/anatomy/gorrim build. Plan above.
- [ckpt 1] wrote blender/lib/charkit.py, build_enemy_marauder.py (body + 13 tier gear sculpts, per-tier bake/export),
  build_weapon_mace.py (club/mace/flanged/spiked), build_enemy_thief.py (body+hood+ears, skirt, 2 sack variants).
  JS: marauder.js tiers `asset`, thief.js stub, manifest entries, CHANGELOG_SHARED logged. Running: marauder
  --preview tiers, thief --preview full, weapons (club done 225 s). Logs progress/tmp/{marauder_prev,thief_prev,maces}.log.
  Gear technique: helms/pauldrons/knee cops = separate sculpts rigid to one bone; torso gear (jerkin, cuirass, chains)
  = thin shells (Diff(Offset(snap,t_out),Offset(snap,t_in))) with body weights TRANSFERRED from nearest body LO verts.
  Chains: HI = real torus links, LO = tube on the same path (links live in the normal/AO bake). Thin shells need
  charkit.trace_in (march from outside) for studs/spikes -- ray_hit from inside the body returns the origin.
- [ckpt 2] session 2: marauder --preview tiers finished (2120 s) -> dev/marauder_tiers.png reviewed: 4 tiers read by
  value+hue+silhouette (straw small horns/yellow tabard; rust iron cap+bandolier/orange; violet skull-horn helm+X chains;
  iron big horns+plate cuirass+pauldrons+knee cops). Approved -> starting full build/export.
- marauder full build launched: Windows PID 75372, log progress/tmp/marauder_full.log (70264 = someone else's blender)
- private vite: port 5177, Windows PID 49792 (config in scratchpad, hmr false)
- thief: viewer showed rope BELT ring (r=0.3 projected) snapping onto the A-pose hands -> star of rope to the wrists. Fixed ring to start inside waist (0.06x0.05). thief --preview full relaunched PID 93640 (log thief_prev2.log); then full non-fast export needed.
- [ckpt 3] thief preview OK (no rope star). thief full export launched (log thief_full.log); marauder full still running.
- [ckpt 4] thief FULL (non-fast) exported blue/green 11400 tris 2.4 MB (2521 s). Marauder full still baking.
- thief viewer r1/thief_sacks.png OK (belt fixed). validate: only 'hips at pelvis height' 0.35 (gnome legs + tall hood tip, by design).
- [ckpt 5] marauder straw exported 10819 tris, validate OK, in-engine skinCheck 0 stretched (6 clips). thief skinCheck run.
- rust exported 13039 tris (984 s).
- [ckpt 6] marauder ALL 4 tiers exported (6458 s): straw 10819 / rust 13039 / violet 13231 / iron 13793 tris. Next: validate, viewer grey lineup, showcase sheet+skin, stage brawl.
- viewer lineup r1/marauder_tiers_lineup.png (colour+grey) reviewed: tiers separate by value (straw light / rust mid / violet dark+bone skull / iron bright plate) + silhouette. validate: rust/violet/iron only 'height' FAIL = horns (body 1.86 m).
- [ckpt 7] DONE round 1: in-engine showcase skinCheck 0 stretched for all 4 tiers + both thieves (idle/walk/light_1/light_3/hit/knockdown);
  pose sheets r1/sheet_{straw,iron}/poses.png (grip holds, no tearing); stage 1 brawl r1/stage1_brawl/brawl.png with all tiers +
  blue thief spawned, 0 page/console errors. Private vite stopped. Progress -> review.
  Open: thief belly skin gap between tunic and kilt reads as bare midriff (intentional-ish; critic call); violet/iron horns
  push GLB height to 2.06/2.09 m (validator 'height' only).

## Wave C1 r3 (Opus, WSL2 / RTX 5070) — marauder skin + torso coverage
- [c1 ckpt 0] ROOT CAUSE of "bare mannequin" side view: tunic/jerkin/cuirass armholes were `arm_cutter` = a plane
  perpendicular to the A-pose upper arm through the shoulder, which slices the whole flank away below the armpit (clay
  progress/shots/enemies-art-1/c1/dev0). NEW `armhole_cutter` (upright ellipse round the shoulder + everything outboard of
  the arm root): every tier now wears a FULL torso garment (c1/dev1: straw vest, rust studded jerkin, violet vest + chains,
  iron full cuirass). Trim band = Diff(Offset(C), C) round the new hole.
- NEW painter `p_raider_skin` (+ `war_paint`, `_limb`): base skin (150,98,74) ~43% luma (was 186,152,128 ~62%), olive /
  ruddy temperature patches, sun-burn on up-facing skin, forearms/hands darker+browner, top-down value gradient, ash
  grime, cavity x(0.58,0.40,0.34) up to 88%, dark stubble scalp/jaw (40,34,32); per-tier marks on the upper arms
  (straw ash smears, rust red-ochre claw stripes, violet woad bands + deltoid spiral, iron pale crossing scars).
  composite tint (0.42,0.27,0.23) (deeper AO). Palette: rust leather (150,62,28) brighter rust, violet cloth darker
  (78,26,120), iron steel blued mid-tone (140,146,156). Gear tris jerkin 1600 / cuirass 1200. New CLI --outdir (staging).
- Fast build (4 tiers) -> progress/tmp/marauder_c1_fast (log blender/out/marauder_c1_fast.log).
- [c1 ckpt 1] FAST 4 tiers OK (731 s; build stretch QA bad 0 on every pose, iron 14099 tris). Viewer c1/fast/m_fast.png:
  tiers now separate by a big torso colour mass; skin reads ruddy tan with form. Fixes before release: claw/ash marks sat
  on TOP of the arm (camera never sees) -> rewritten as diagonal wraps / noise ash patches over front+outer arm; rust
  leather read salmon-clay -> (118,46,22); iron steel still chrome in the viewer -> rough 0.44 / metal 0.6.
  RELEASE 4 tiers -> staging progress/tmp/marauder_c1_rel (log blender/out/marauder_c1_rel.log).
- THIEF: the "bare midriff" is real skin: the tunic's sleeve cutter (BM.arm_cutter t=0.55, sphere r 0.42 round the elbow)
  also sliced the lower pot belly. Fix: cut intersected with |x| > 0.125 (outboard of torso). Also r3 palette: skin
  (204,140,108) less pale, rope belt/straps darker (128,100,64), sacks less toy-plastic (blue 44,80,172 / green 56,126,46)
  + burlap weave, dusty patches, dirt toward the bottom, deeper fold cavities. Re-release log blender/out/thief_c1_rel2.log.
- [c1 ckpt 2] RELEASE 4 tiers DONE (2676 s incl. contention; 2048 atlas): straw 10819 / rust 13339 / violet 13231 /
  iron 14099 tris; build stretch QA bad 0 on every pose for every tier; validate-glb ALL PASS (incl. height now).
  PROMOTED (models + textures + blender/out/marauder_report.json). Staging progress/tmp/marauder_c1_rel.
  THIEF: blue released with the belly fix (c1/v_thief_blue2: no midriff crescent); the harness stopped my queued
  wrapper after blue, green re-run alone (--variants green, log thief_c1_rel3.log). validate: only the by-design
  'hips at pelvis height 0.35' (gnome legs + tall hood).
- [c1 FINAL] Evidence: viewer c1/rel/m_viewer.png (4 tiers colour + grey: straw light vest / rust mid leather + red-ochre
  claw slashes / violet dark + woad bands / iron plate; >= 4 value groups each), stage 2 lineup c1/ingame/s2/lineup2.png
  (tiers + both thieves; ruddy skin with form, tiers separate by colour AND value), stage 1 c1/ingame/s1/lineup2.png,
  50%-grey check c1/ingame/half_grey.png. Engine scans c1/scan/: thieves 0 stretched on all 50 clips; marauders 48/53 clips
  0, residual = loincloth panel corners (kilt_F_1<->kilt_R_1/L_1: land 20, swing 6, sidestep 4, launched 2; geometry
  unchanged this round). In-game lineups skinCheck 0 (s2) / 4 (s1, kilt). 0 page errors.
  OPEN (not mine): stage-1 'ashen-dusk' lifts all actor albedo toward white (marauders, Brann, ogre hammer) -> tiers only
  weakly separate by value in S1 greyscale. In-page A/B: albedoFloor 0.3->0.12 and actor key x0.6 both ~no change ->
  scene lights/grade on actors. Posted to _coord-C1 for Stages & World.
  r4 candidates: slit the loincloth panels at the corners (kilt seam stretch); straw ash patches read a little blotchy
  close-up; iron steel still bright in the studio viewer.

## Wave C1 r4 (Opus, agent B: marauders + thieves) — surface craft + value ladder
Board r3 FAIL 6.17: 'smooth vinyl figurines' (single-tone cloth/leather, flat grey iron, pale grime blotches, arms as
cylinders, dark smear over the eyes), tiers compress at 50% grey, rust jerkin clips at strap/collar, violet flank slab,
thief sacks = smooth balloons with identical grey values.
- [r4 ckpt 0] MEASURED first (new scenario progress/shots/enemies-art-1/c1r4/lineup.mjs: frozen 4 tiers + 2 thieves,
  stage enemies parked off-screen, bone-projected boxes; derive.mjs = grey / 50% grey / per-tier luma / 2x torso + 4x
  face crops). 50%-grey torso luma BEFORE: S1 straw/rust/violet/iron 46/22/9/13 % (ladder OK except iron dark);
  S2 70/60/55/50 % (everything pale). S2 actor key = 2.7 / wrap .35 / ambient .45; in-page A/B at S1 levels only gets
  S2 to 54/46/42/40 -> most of the S2 lift is the stage's scene lights. Posted to _coord-C1 for Stages (their file).
- ROOT CAUSE 'rust leather clips at strap/collar': the jerkin (and iron cuirass) shells were draped over the shared
  body INCLUDING the baldric + belt -> copied the baldric ridge and the buckle boss, baldric studs poked through the
  decimated LO shell (white specks, before/v_rust_zoom). FIX: baldric left the shared body -> straw-tier gear
  (baldric_gear, gradient-projected strap shell + studs); all torso gear is built over a GridSDF of the tunic-level body
  (build_gear n_ops = info['n_ops_tunic']); jerkin shell 0.019/0.008 tucks under the belt (bottom = BELT_Z).
- Painters (marauder-only; BM.p_rag untouched because knight/viper/skeleton/thief/sword import it):
  p_tunic (slub weave + 5 mm hatch, drape folds + belt bunching, dirty armhole/neck/loincloth hems, sweat armpits,
  dark side/shoulder seams + pale stitch dashes, stitched patch on the left flank = the side the camera sees),
  p_tleather (pebble grain, mottling, scuffed edges + scratches; rust jerkin panel seams + saddle stitching),
  p_steel rewrite (brushed bright steel 172/178/188, near-white worn bevels, near-black seams/rivets + rust bleed,
  painted lame seams over 2 real 4 mm cuirass grooves, metal 0.42 faces so plate keeps its value under the actor key).
  Skin: grime = multiply (always darker), straw arm marks = dark soot finger-smears (were pale ash), iron = dark tattoo
  bands; face paint = 2 cheek stripes per side + forehead stripe in tier colour (eyes/brow/nose stay skin), face cavity
  capped; painted arm planes (top-light on delt/biceps, delt-insertion V, lateral biceps line, elbow crease + knob);
  flank shadow under the armpit; vest armhole rz 0.135 -> 0.12. Palette: rust leather 132/52/26, violet cloth 64/20/102.
- Thief: sack = slumped heavy pear (narrow top, wide sagging base, flattened against the back, squashed bottom),
  low angular content lumps, 7 creases from the gathered neck, sag crease, raised side seams; coarse 7 mm burlap weave +
  slubs + stitched side seams; blue = dark indigo (36,56,130), green = bleached olive-lime (116,150,56). New --outdir.
- Pre-Blender checks (no slot): painter_smoke.py (all painters/tiers finite) + sdf_preview.py (numpy ray-march of the
  real sculpts: sdfprev/gear.png, baldric.png, sacks.png).
- Fast staging builds: progress/tmp/marauder_c1r4_fast, progress/tmp/thief_c1r4_fast (logs blender/out/*_c1r4_fast.log).
- [r4 ckpt 1] FAST staging OK (876 s, stretch QA bad 0 every pose/tier; thief 248 s). Viewer + in-game (staging GLBs
  loaded in-page via KCA_ASSETDIR, no shared files touched): faces legible with stripes, soot smears + delt lines on
  arms, rust jerkin smooth + tucked (no buckle boss / baldric ridge), iron = bright plate w/ dark lame seams, violet
  flank covered when the arm lifts; sacks = slumped pears w/ seam + sag crease, blue/green separate by value.
  Tuned for release: rust leather wear down (was salmon), stronger tunic drape/bunch + grime, skin 142/92/68 + stronger
  arm planes, steel smudges, sack weave via anisotropic noise (sin hatch moired into rings), longer neck creases.
  Silhouette-mask luminance (lineup.mjs mask_* re-renders, derive.mjs MASK lines) S1 fast build torso band:
  straw/rust/violet/iron 35.6/25.5/19.0/33.1 %.

### QA runner: exact capture commands (r4)
All from the project root; N=/home/knotz2/.local/share/fnm/aliases/default/bin/node. Lineup = frozen 4 tiers + 2 thieves
(stage wave enemies parked off-screen), shots lineup/lineup2 + mask_* re-renders, boxes.json, skinCheck in the log.
  $N tools/capture.mjs --url "/?mode=stage&stage=2&p1=brann&capture=1" --scenario progress/shots/enemies-art-1/c1r4/lineup.mjs --out <dir>/s2 --warm 0
  $N tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&capture=1" --scenario progress/shots/enemies-art-1/c1r4/lineup.mjs --out <dir>/s1 --warm 0
  $N progress/shots/enemies-art-1/c1r4/derive.mjs <dir>/s2     # -> lineup2_grey/_grey_50pct/_luminance.json (MASK torso band %)/_torso_arm_2x/_faces_4x
  (natural, walking lineup: prefix KCA_FREEZE=0 KCA_MASK=0 — same as the r3 board scenario)
  bash progress/shots/enemies-art-1/c1r4/viewer.sh /assets/models <dir>/viewer     # 3/4 colour + grey, torso zoom, face, violet arms-up side, thieves 3/4 + back
- [r4 ckpt 2] RELEASE: straw/rust/violet from progress/tmp/marauder_c1r4_rel (the harness stopped my 2 h background
  chain mid-iron -- mostly queue wait), iron re-run alone (progress/tmp/marauder_c1r4_rel_iron), thief
  progress/tmp/thief_c1r4_rel (595 s). Stretch QA bad 0 on every pose for every tier. validate-glb: 4 marauders OK
  (straw 11375 / rust 13329 / violet 13227 / iron 14093 tris, 2048 webp); thieves only the by-design 'hips at pelvis
  height' (0.35/0.34). PROMOTED with progress/shots/enemies-art-1/c1r4/promote.sh (+ blender/out reports).
  No GPU-cost change: same material/texture count + resolution, tris within +-560 per tier, no shader edits.
- Mask luminance BEFORE (r3, same scenario) torso band S2 straw/rust/violet/iron 67.6/52.8/48.9/56.9, thieves (full
  figure) blue/green 52.2/54.7; S1 39.6/22.5/18.8/27.7, thieves 20.6/20.3.
- [r4 FINAL] Evidence (promoted assets, RTX 5070, 0 page/console errors) in progress/shots/enemies-art-1/c1r4/final/:
  s2/ + s1/ frozen lineups (lineup2.png, _grey, _grey_50pct, _torso_arm_2x, _faces_4x, _maskcheck, _luminance.json),
  s2_natural/ + s1_natural/ walking lineups (+ grey/50% grey), tiers_four_three_quarter_colour.png + _grey.png,
  thieves_viewer.png, viewer/ (torso zooms, faces, violet arms-up side, rust side), skin_*/skinscan.json.
  MASK torso-band luma (50% grey area mean) AFTER vs BEFORE:
    S2 straw/rust/violet/iron 63.2/54.0/45.6/63.8 (before 67.6/52.8/48.9/56.9); thieves full figure blue/green
       49.4/56.4 (before 52.2/54.7)
    S1 34.3/22.5/18.1/32.4 (before 39.6/22.5/18.8/27.7); thieves 19.0/21.7 (before 20.6/20.3)
  -> iron is now the bright-metal tier (+7 S2 / +5 S1), violet the darkest, straw > rust > violet holds in both stages;
  blue vs green sacks now differ (S2 7 pts). S2 still compresses everything into ~45-65 % because of the stage's
  actor/scene lighting (posted to Stages with the A/B), so the S1 numbers are the true authored ladder.
  skinCheck: lineups 0 stretched (S1 + S2); showcase sweep 0 stretched on all 53 marauder / 50 thief clips (3 samples
  each) -- r3's scan had kilt-corner stretch on 'land'; my sampling did not hit it (geometry unchanged, still a candidate).
  OPEN / next: S2 actor lighting (Stages); arms still read fairly smooth under S2's flat key (painted planes help most in
  S1); thief hood/tunic still use the shared BM.p_rag (rings in the hood weave at close range); kilt corner slits.

## Wave C1 r5 (Opus, Enemy Art) — sculpted arms, value ladder, folds, worn iron, thief cloth
Board r4 FAIL 6.33 (Astra 6.67 / Muse 6.33 / Fable 6.0). Targets: arms = smooth tubes with painted rings; S1 tier
steps < 10 pts (thieves < 8); fold-free tunics; chrome iron; grime over eyes; thief sack channels/ledge, rigid hood
tube, skirt wood-grain; residual sheen.
- [r5 ckpt 0] ROOT CAUSES. (a) the 'rubber band' rings = anatomy.arm_details' deltoid-insertion GROOVE (a 1.3 mm line
  wrapping the outer arm) + the r4 painted separations (delt-insertion stroke, biceps line, elbow crease) + every
  tier's arm war paint (straw smears / rust slashes / violet bands / iron tattoo bands). (b) the arm 'tube': the shared
  anatomy.arm core is ~as thick at the elbow as mid-arm (STYLE arm 1.16) and its 'biceps' ellipsoid sits at -f
  (behind; f = front). (c) thief skirt 'wood grain' = shared MICRO 'weave' (single-axis object-space wave bands) ->
  vertical stripes on the front, moire rings on the sides; plus 6 butt-jointed panels = barrel staves.
- Arms (build_enemy_marauder.py only, shared anatomy untouched): core built with arm=ARM_CORE 0.9 (slimmer joints /
  elbow) + raider_arm(): surface-relative muscle masses (_bulge: protrude N mm beyond the current surface along a
  direction from the limb axis) -- deltoid lateral cap + anterior/posterior heads, peaked biceps in FRONT, brachialis,
  triceps lateral + long heads, olecranon point, soft elbow crease, brachioradialis/flexor on the forearm; veins kept.
  No insertion groove. Painter: separations + all arm war paint removed; top-light planes + cavity remain.
- Clay previews (numpy ray-march of the real sculpt, no Blender slot): c1r5/armprev/{before2,v3}.png (front34 / lateral
  / front / back / back34), torsoprev/{straw2,iron2}.png, thiefprev/{new2,new4,hood_old_vs_new}.png. Scripts
  c1r5/{clay,arm_preview,torso_preview,thief_preview}.py (+ RAIDER_OLD=1 / THIEF_OLD=1 for the r4 geometry).
- Value ladder: one shared skin can't span >= 10-pt steps under the S1 key (the profile torso band is ~half bare arm),
  so a per-tier BODY WASH (arms/shoulders/chest, ragged daubed edge, fades out up the neck + under the bracers; faces
  stay natural): straw = ash-whitened (204,198,184 @0.66, the 'Ashen' marauder), violet = dark woad (40,38,78 @0.8);
  straw tunic 220/198/124, violet cloth 50/16/82. Thieves: blue sack 26/40/104 + umber-ochre tunic 140/98/40, green
  sack 156/192/78 + pale straw tunic 206/172/96.
- Garments: tunic_folds() (after the torso-gear snapshot, so jerkin/cuirass/baldric shells never copy them): broad
  tapered drape folds chest->belt, armpit wrinkles, back folds, broken bunching rolls above the belt; painted drape
  0.42 -> 0.2. Cuirass: 11 battle dents (3.5-6 cm, 2-3.5 mm deep in the 13 mm plate). p_steel rewrite: oxide mottling,
  downward grime runs, 2 scratch families + dark gouges, dent-hollow darkening, chipped edge wear; metal 0.42 -> 0.34,
  rough 0.38 -> 0.5 base (matte worn metal, not chrome); steel base 172 -> 182 to hold the iron step.
- Faces: ash grime off the head; eye zone (2.8 eye radii) pulled back to clean skin + stubble kept off it.
- Thief: sack = wide upper/lower blend (no ledge), bigger/tighter content lumps, RAISED curved folds from the gathered
  neck to each lump's crown + short gather folds (all carved channels + the horizontal sag crease removed). Hood =
  low-frequency cloth undulation, wavy/asymmetric face opening, rolled hem only across the top, side/crown/chin
  V-folds + cowl folds. Skirt = overlapping panels with radial flutes (Warp of the cone, 0 at the belt -> 9 mm at the
  hem, 17 irregular pleats).
- Shared (additive, logged): shaders MICRO 'homespun'/'burlap' -> cross weave in cylindrical coords; marauder cloth +
  thief hood/tunic/sack opt in via KINDS. Roughness: tunic 0.93 base, leather/leather_dark (bracers, belt) floored
  0.82/0.80, tier leather 0.74 base.
- Builds queued 02:2x UTC behind enemies-art-3's two release builds: FAST staging progress/tmp/{marauder,thief}_c1r5_fast.
- [r5 ckpt 1] FAST staging #1 (marauder 797 s, thief 276 s; stretch QA bad 0 every pose): S1 band straw/rust/violet/
  iron 43.5/21.0/14.1/33.3 (rust-violet 6.9 FAIL), thieves 12.9/23.9. Viewer: the wash stopped at shoulder height (the
  'never on the head' z-cut also caught the delt tops -> a sleeve edge), violet woad only ~(96,64,80) because the
  wash mixes in LINEAR space. Fix: neck/head fade limited to the neck column (radial), violet 30/30/64 @0.97, straw
  ash mottled 0.4 (skin shows through: daubed, not a sleeve), rust ochre 0.25, iron oxide/runs stronger. FAST #2:
  45.1/21.7/10.2/35.3 (straw-iron 9.8) -> ash greyer 194/186/172, straw tunic 228/206/132, iron steel 186, iron chains
  matte (p_metal +0.18 rough, floor 0.45).
- [r5 ckpt 2] RELEASE (2048): progress/tmp/marauder_c1r5_rel (1941 s), thief progress/tmp/thief_c1r5_rel (718 s), then
  iron alone progress/tmp/marauder_c1r5_rel_iron (711 s, steel 186 -> 176 for margin: one S1 run had straw-iron 9.9).
  Stretch QA bad 0 on every pose/tier/variant. validate-glb: marauders OK (straw 11379 / rust 13333 / violet 13229 /
  iron 14099 tris); thieves 11400, only the by-design 'hips at pelvis height'. Promoted with c1r5/promote.sh.
  Perf: no GPU-cost change -- same single material + 2048 albedo/normal/ORM per GLB, tris within +6 of r4, no runtime
  shader/program edits (bake-time micro only), so no perfbench run. GLB downloads grew (iron 2.3 -> 2.8 MB: sharper
  webp detail).

### r5 QA: exact commands (project root; N=/home/knotz2/.local/share/fnm/aliases/default/bin/node)
  # clay previews (no Blender): PY=~/.local/opt/blender-5.2.1-linux-x64/5.2/python/bin/python3.13
  $PY progress/shots/enemies-art-1/c1r5/arm_preview.py progress/shots/enemies-art-1/c1r5/armprev v3   (RAIDER_OLD=1 -> before2)
  $PY progress/shots/enemies-art-1/c1r5/torso_preview.py progress/shots/enemies-art-1/c1r5/torsoprev iron2 cuirass
  $PY progress/shots/enemies-art-1/c1r5/thief_preview.py progress/shots/enemies-art-1/c1r5/thiefprev new4 blue  (THIEF_OLD=1 -> old)
  $PY progress/shots/enemies-art-1/c1r5/painter_smoke.py --thief ; $PY progress/shots/enemies-art-1/c1r5/wash_probe.py
  # builds
  $N tools/blender-run.mjs --log blender/out/marauder_c1r5_rel.log --owner enemies-art-1 -- -b --factory-startup -P blender/build_enemy_marauder.py -- --outdir progress/tmp/marauder_c1r5_rel
  $N tools/blender-run.mjs --log blender/out/marauder_c1r5_rel_iron.log --owner enemies-art-1 -- -b --factory-startup -P blender/build_enemy_marauder.py -- --tiers iron --outdir progress/tmp/marauder_c1r5_rel_iron
  $N tools/blender-run.mjs --log blender/out/thief_c1r5_rel.log --owner enemies-art-1 -- -b --factory-startup -P blender/build_enemy_thief.py -- --outdir progress/tmp/thief_c1r5_rel
  bash progress/shots/enemies-art-1/c1r5/promote.sh
  # in-game (promoted assets): frozen lineup + masks + derive, natural lineup, skin sweep (r4 scenario scripts)
  bash progress/shots/enemies-art-1/c1r5/final_game.sh        # = c1r4/lineup.mjs + derive.mjs + skinscan.mjs into c1r5/final
  (staging GLBs in-page: prefix KCA_ASSETDIR=/progress/tmp/<x>/models KCA_THIEFDIR=/progress/tmp/<y>/models)
  bash progress/shots/enemies-art-1/c1r5/viewer.sh /assets/models progress/shots/enemies-art-1/c1r5/final/viewer

### r5 RESULTS (promoted assets, RTX 5070, 0 page errors in every viewer/game capture)
MASK torso-band luma (% of white, 50 % grey area mean; derive.mjs on lineup2):
| run | straw | iron | rust | violet | steps (s-i / i-r / r-v) | thief blue | green | step |
| r4 final S1 | 34.3 | 32.4 | 22.5 | 18.1 | 1.9 / 9.9 / 4.4 | 19.0* | 21.7* | 2.7 |
| r5 S1 (final/s1)  | 44.4 | 33.3 | 21.0 | 10.5 | 11.1 / 12.3 / 10.5 | 12.9 | 23.4 | 10.5 |
| r5 S1 (final/s1b) | 45.2 | 33.3 | 21.3 | 10.5 | 11.9 / 12.0 / 10.8 | 13.2 | 23.9 | 10.7 |
| r5 S2 (final/s2, after the Stages 01:34 exposure fix) | 46.5 | 33.6 | 21.9 | 11.0 | 12.9 / 11.7 / 10.9 | 14.0 | 27.8 | 13.8 |
| r4 assets S2 re-measured after the fix (c1r5/before/s2) | 35.5 | 32.5 | 23.5 | 19.8 | 3.0 / 9.0 / 3.7 | 17.4 | 22.6 | 5.2 |
(*r4 thief numbers were full-figure; torso band r4 S1 15.7/18.5.) Every S1/S2 step >= 10 (marauders), >= 8 (thieves).
Skin: lineups S1/S2 frozen + natural 0 stretched; showcase sweep 0 stretched on 53 clips x 4 marauder tiers and
50 clips x 2 thieves; Blender stretch QA bad 0 on every pose.
Evidence (progress/shots/enemies-art-1/c1r5/): final/s1, final/s1b, final/s2 (lineup2.png, _grey, _grey_50pct,
_luminance.json, _torso_arm_2x = 2x arm crops per tier, _faces_4x, _maskcheck), final/s{1,2}_natural, final/viewer/
{tiers_34_colour, tiers_34_grey, tiers_bust, tiers_arm (ready pose), tiers_face, thieves_sheet, thieves_detail}.png +
arm_crops_straw_iron.png, final/skin_*/ ; clay previews armprev/ torsoprev/ thiefprev/.
Viewed honestly: arms read as sculpted (delt cap, biceps peak, triceps, elbow point, forearm swell) in the bust /
ready / S2 2x crops, no ring stripes; faces: eyes clear on all tiers; thief skirt = pleated cloth (no plank grain),
sack sags over lumpy contents with raised folds, hood opening irregular with drape folds.
OPEN / caveats: straw's ash-washed arms are very pale -- at viewer distance they can still read a little like pale
sleeves (mottled, form visible); iron plate is still the brightest shape on screen (worn/dented/scratched now, but a
bright plate by design of the ladder); violet chains still dark/semi-gloss; thief hood still frames the face more than
a real cowl would (opening is irregular, rim only on top) and a small dark notch at the left cheek edge in the face
close-up; the shared anatomy.arm puts its 'biceps' ellipsoid behind the arm (f is the front) -- FYI Heroes, not edited.

## Wave C2 r1 (Opus, Enemy Art agent B) — paint not sleeves, flowing deltoid, real thief cloak
Board C1 r5 FAIL 6.67 (Fable 6.33 / Sol 6.67 / Muse 7.33). Targets: straw's ash wash = 'white long-sleeve shirt'
(hard neckline + cuff); skin flat vinyl on every tier; deltoid = ball cap pinching into the arm; grime over the eyes
(straw/iron); thief has no cloak (hood = balaclava), lumpy face / pinched mouth.
Refs used: docs/refs/c2/enemies/marauder.png (stripes + handprint on bare skin), marauder_tiers.png (value + gear
ladder, dark iron plate), pot_thief.png (ragged hooded cloak, big ears, cackling grin, barefoot + wraps).
- [c2r1 ckpt 0] ROOT CAUSES. (a) shirt read = TIER_PAL straw wash 0.85 over arms/shoulders/chest with a radial neck
  fade (neckline) and a t 0.58-0.66 fade above the bracer (cuff). (b) ball deltoid = the shared anatomy.arm core's 4
  deltoid ellipsoids at delts 1.2 (radius ~9 cm on a ~5 cm humerus core) + raider_arm's lateral cap bulge. (c) eye
  grime = the scalp-stubble paint ellipsoid (value 0.55) reaching the brow ridge + nose bridge, plus the dark forehead
  stripe running down to the glabella; dark (36,30,28)/(24,26,34) cheek stripes on straw/iron read as soot.
- Marauder (build_enemy_marauder.py only; shared anatomy untouched): DELT_CORE 0.72 on the core + three flat TEARDROP
  sheets (_sheet = squashed RoundCone on the surface: lateral/anterior/posterior heads, broad at the shoulder,
  tapering to one insertion V at 47 % of the upper arm). Tunic: arm capsules added to the cut set + neck-hem band
  limited to the neck (no cloth islets on the lowered shoulder). Clay: c2r1/armprev/d8.png + d8top.png (vs r5top).
- Paint: straw wash removed -> body_paint(): finger-dragged streaks running DOWN the outer arms (bristle texture,
  dry-brush breakup, taper; never round the arm), a HANDPRINT clamped over the left deltoid (palm, 4 splayed fingers
  up over the shoulder, thumb, slid smear below), dry ash dust on forearms/neck; straw ash (178,176,172), rust
  red-ochre (124,34,20), iron soot (70,72,82) forearm drags; violet keeps its woad wash with a dry-brushed ragged end.
  Paint is chalky (+0.22 rough). Face: forehead stripe gone, stubble kept behind the hairline, cheek stripes = two
  thin swipes raked back toward the ear; straw/iron face paint pale ash; warpaint dry-brushed.
- Skin 'not vinyl' (all tiers): red SSS fringe round every crease, ruddy/cool mid-scale blotches, sun spots, blue
  inner-forearm veins; roughness map: oily T-zone (-0.16), sweat sheen patches on shoulders/chest (-0.14), dry
  forearms (+0.1), cavities +0.12, pore noise, chalky paint.
- Iron steel 176 -> 160 (ref dark plate; straw lost its wash so the ladder needs iron lower).
- Thief: cloak() = separate capelet mesh (bell + wide ragged sleeves past the elbow, tattered sawtooth hem, front V
  opening showing tunic + rope belt, drape flutes, 3 patches), sdf-skinned to spine/chest/neck/clavicles/upper arms;
  skirt = cloak's tattered lower half to the knee (4 back/side panels in cloak cloth with V-notch rags, 2 front
  panels = shorter tunic skirt); hood looser (offset 25 mm) with a thicker brow rim; p_cloak darkens the hood interior
  round the face; per-variant cloak dye (blue slate-indigo 50/56/92, green moss 98/108/50). Face: softer cheek apples,
  smile folds, no dimple lumps, OPEN lopsided grin with crooked teeth (new 'teeth' material). Barefoot: sandals ->
  three rag ankle wraps; trousers end mid-shin, plain umber (no stripes). Sack straps projected onto the cloak solid.
  Clay: c2r1/thiefprev/c2.png. Painted previews (no Blender): c2r1/paintprev/p2_straw.png.
- [c2r1 ckpt 1] FAST staging builds launched: progress/tmp/{marauder,thief}_c2r1_fast (logs blender/out/*_c2r1_fast.log).
- [c2r1 ckpt 2] FAST results (thief 383 s, marauder 832 s; stretch QA bad 0 every pose/tier/variant; thief 13128 tris,
  marauders 11379/13333/13227/14099). In-game S1/S2 frozen lineup (staging GLBs in-page), torso band %:
  S1 straw 41.2 / iron 32.7 / rust 22.1 / violet 12.0, thieves blue 11.2 / green 21.7; S2 42.6 / 32.7 / 22.0 / 12.1,
  thieves 12.7 / 27.6; SKIN stretched 0. Viewer: straw arms = bare skin + pale streaks (no sleeve), but strokes read
  thin in the bust -> streaks widened to ~22 mm + a 4th front streak, straw paint 0.94; iron steel 160 -> 150 (still
  the brightest torso shape in game). Thief fast viewer: hooded cloak w/ sleeves, toothy grin, wraps + bare feet OK;
  hood rim around the face darkened (p_cloak 'rim'). Evidence c2r1/fast/{viewer,s1,s2}.
- RELEASE builds: thief progress/tmp/thief_c2r1_rel (launched), marauder progress/tmp/marauder_c2r1_rel (queued).
- [c2r1 ckpt 3] RELEASE + PROMOTED. thief 991 s (13128 tris both, stretch QA bad 0; validate: only the by-design 'hips
  at pelvis height'), marauder 2547 s (straw 11379 / rust 13333 / violet 13227 / iron 14099; validate ALL OK; stretch
  QA bad 0). Promoted by hand (models + textures + reports) = the c1r5/promote.sh pattern with c2r1 dirs.
  Final in-game (promoted, c2r1/final via c2r1/final_game.sh), torso band %:
  | stage | straw | iron | rust | violet | steps s-i / i-r / r-v | thief blue | green |
  | S2 | 43.4 | 31.8 | 21.4 | 12.0 | 11.6 / 10.4 / 9.4 | 13.1 | 27.8 |
  | S1 | 41.2 | 30.1 | 21.3 | 11.4 | 11.1 / 8.8 / 9.9 | 11.1 | 20.9 |
  SKIN stretched 0 (frozen + natural S1/S2), showcase skin sweep 0 stretched: 53 clips x 4 tiers, 50 x 2 thieves.
  0 page errors in every viewer/game capture (RTX 5070). Perf: no shader/program/material change (1 material, same
  2048 maps per GLB); thief +1.7k tris (cloak part, merged into the one skinned mesh) -> no perfbench run.
  Evidence c2r1/final/: viewer/{tiers_34_colour,tiers_34_grey,tiers_bust,tiers_arm,tiers_face,thieves_sheet,
  thieves_detail}.png, s1|s2/{lineup2,_grey_50pct,_torso_arm_2x,_faces_4x}.png, s*_natural, skin_*.
  OPEN / caveats: iron plate is still the brightest torso shape in the stage key (steel 176 -> 150, but lowering it
  further collapses the iron-rust step; a value-ladder trade-off); straw paint at game distance = 2-3 pale streaks
  on the arm (reads as paint, not a sleeve, but small); violet keeps its woad wash (ragged end, not flagged by the
  board); thief hood-rim darkening is subtle; kilt tatter tips drop as islands (36 tiny fragments removed).

## Wave C2 r7 (Opus, Enemy Art agent B) — dark gunmetal iron, broken straw paint, ranks by silhouette, thief face
Board C2 r6 FAIL 7.17 (Muse 7.17 / Sol 7.17 / Fable 6.83). Targets: (1) iron = chalky white-painted cloth, brighter than
rust/violet; (2) straw ash streaks merge into a white cover over upper arm + forearm, grey smudge on the right
cheek/temple; (3) the four ranks are palette swaps of one silhouette; (4) thief face = black blob in the hood at the game
camera. Refs: docs/refs/c2/enemies/marauder_iron_dusk.png (rank lineup: iron biggest + darkest, gunmetal with crisp
specular), pot_thief_face.png (eyes + grin inside the hood), marauder.png, marauder_tiers.png.
(This round was resumed after an API rate-limit interruption; the first agent's work is kept and finished.)
- IRON (build_enemy_marauder.py): `steel` = blackened gunmetal albedo (58,61,70), metal ~0.86, rough ~0.3 -> value from
  sharp reflections; per-panel value steps (lames below each cuirass seam darker, collar + pauldron crowns lighter,
  alternating rerebrace/pauldron lames), cool oxide + brown grime runs, thin bright scratches, near-white chipped
  bevels (`steel_edge` 206,210,218) on every ridge + seam bevel, near-black cavity AO at the collar, armholes, seams,
  rust bleed from rivets. Cloth / leather / horn darkened to match.
- RE-LADDER: rust + violet step UP (rust jerkin 198,86,38; violet dye 86,42,128 + lighter woad 66,60,116) so iron can
  be the darkest torso.
- STRAW PAINT: three NARROW (11-13.5 mm half-width) finger drags on the UPPER arm only (T 0.27-0.45), dry skips
  breaking each drag into dashes as the paint runs out; no paint past T 0.46 (continuous skin round the elbow +
  forearm), forearm dust only from T 0.66 at 0.25. Straw face war paint off (WARPAINT_AMT straw 0) -> no grey
  cheek/temple smudge; iron's face stripes soot-dark.
- RANKS BY SILHOUETTE: manifest root scale straw 0.94 / rust 1.0 / violet 1.05 / iron 1.11 (tier `height` follows;
  gameplay hurtbox kept by `hurtHeight: 1.77`). Iron: much bigger steel pauldrons (R 0.15 -> 0.188, 30 mm thick, 3
  lames, rolled crest), NEW rerebraces (steel band under the pauldron down to above the elbow, rims + rivets), NEW
  standing gorget (14 mm conical collar 4.5 cm proud of the body all round + rolled rim; the first agent's tube ring
  floated off the traps — replaced), bigger spiked mace head (R 72 -> 88 mm, longer spikes, gunmetal; released
  directly, weapon_mace_spiked.glb). Violet: NEW dark fur collar-mantle (one ring round the neck base, hump behind the
  neck, stops short of the right iron pauldron). Straw stays the lean bare-armed grunt.
- THIEF (build_enemy_thief.py): hood face opening ~skull-wide with its side edge ~4 cm behind the eye, brim at the
  hairline (eyes / nose / grin stand forward of the cloth in profile); hood interior = warm lighter lining, not a dark
  pit; face painters lifted (+18 % + warm under-plane bounce) and the face mask (prm EMIT) lifts the baked AO off the
  face; brighter sclera (246,242,230), iris (176,196,60), teeth (240,230,196), teeth 15 % longer/wider; eyes 1.3.
- [c2r7 ckpt 1] thief FAST (progress/tmp/thief_c2r7_fast, 329 s, stretch QA bad 0). Viewer c2r7/fast/viewer/
  t_*: face open + readable, bright eyes, toothy grin. Clay previews (numpy, no Blender): c2r7/torsoprev/iron7.png
  (gorget), violet4.png (mantle), rr.png (rerebrace). Marauder FAST launched (progress/tmp/marauder_c2r7_fast).
- [c2r7 ckpt 2] marauder FAST (790 s, stretch QA bad 0 all tiers; tris straw 11379 / rust 13333 / violet 14039 / iron
  15215). In-game frozen lineup torso band % (staged GLBs, c2r7/fast): S2 straw 41.0 / rust 28.5 / violet 17.4 / iron
  18.1; S1 39.6 / 26.1 / 17.1 / 19.6 (r6 iron was ~31). Iron reads as dark gunmetal with crisp highlights in game, but
  in the viewer the plate looked like spotty chrome: the steel edge-wear mask used the FINE curvature, which on the
  displaced/dented plate is speckle noise -> white 'dalmatian' over whole plates. Fix: edges from the broad curvature
  (+ only strong fine ridges), fewer/fainter scratches, rough 0.3 -> 0.34. FAST2 (iron + violet: steel 58 -> 44,
  softer panel steps, violet a touch lighter): S2 41.8 / 27.5 / 18.1 / 16.0, S1 39.9 / 27.7 / 18.3 / 17.7 (c2r7/fast2)
  -> iron darkest, but only by 1-2 points. Why so small: src/render/characterLook.js floors dark-metal reflectance
  for the actor key (kF0 x up to 3 toward the albedo floor) and the grazing Fresnel of the stage env, so lowering the
  steel albedo below ~45 sRGB buys little; the bright edge wear is the main lever. Release values: steel 34,36,43,
  edge 200 at 0.7 on a narrower mask, collar 1.04, lames 0.76/0.94; violet woad 84,74,128 @ 0.85.
- Straw: paint (166,160,152) @ 0.86 (was 180,178,174 @ 0.94), handprint x0.78 -> no white patch on the deltoid.
- Thief RELEASE (1183 s, 13128 tris both, stretch QA bad 0, validate = only the by-design 'hips at pelvis height')
  PROMOTED (models + textures + blender/out/thief_report.json). Game-camera face crop: c2r7/thiefface_fast/heads_4x.png
  (staged) — face skin, nose and eye area read inside the hood (r6: black blob).
- Marauder RELEASE launched: progress/tmp/marauder_c2r7_rel (log blender/out/marauder_c2r7_rel.log).
- [c2r7 ckpt 3] marauder RELEASE (3437 s under a load ~50 machine; straw 11379 / rust 13333 / violet 14121 / iron
  15215 tris; stretch QA bad 0 every pose/tier; validate-glb ALL OK x4) PROMOTED (models incl. untiered
  enemy_marauder.glb = straw, textures, blender/out/marauder_report.json). Staging dirs deleted (rel dirs kept).
### r7 RESULTS (promoted assets, RTX 5070, 0 page errors in every viewer/game capture)
  | stage | straw | rust | violet | iron | steps s-r / r-v / v-i | thief blue | green |
  | S2 | 40.2 | 27.5 | 18.8 | 12.4 | 12.7 / 8.7 / 6.4 | 12.8 | 27.4 |
  | S1 | 38.9 | 26.8 | 19.5 | 13.8 | 12.1 / 7.3 / 5.7 | 11.4 | 23.1 |
  Iron is the DARKEST torso on both stages (r6: ~31, the 2nd brightest). SKIN stretched 0 (frozen + natural S1/S2);
  showcase skin sweeps 0 stretched (53 clips x 4 tiers, 50 x 2 thieves). Fight clip c2r7/final/fight_s1/clip.mp4
  (4 ranks + thief vs 2 bots, live brains): clipcheck freeze 0 / flash 0 / blank 0, 3 'spikes' = knockdowns/big hits.
  Perf: same single material + 2048 maps per GLB, no shader/program change; +1.1k tris on iron, +0.9k violet (fur
  collar) -> no perfbench run (well inside the 1.5 M on-screen budget).
  Evidence c2r7/final/: s1|s2/{lineup2,lineup2_grey_50pct,lineup2_torso_arm_2x (= game-camera crop per tier incl.
  the straw arm),lineup2_faces_4x}.png, s*_natural, skin_*, fight_s1/{clip.mp4,sheet.png}, viewer/{tiers_34_colour,
  tiers_34_grey,tiers_bust,tiers_arm,tiers_face,thieves_sheet,thieves_detail}.png, thiefface/{thieves,heads_3x,
  head_near_6x}.png (thief face at the game camera; scenario c2r7/thief_face.mjs). Clay previews c2r7/torsoprev/.
  Scripts: c2r7/game.sh (lineups, optional staging dirs), final_game.sh, fight.mjs, thief_face.mjs.
  OPEN / caveats: violet->iron step 5.7-6.4 and rust->violet 7.3 on S1 are under the 8-point target (the actor key in
  characterLook.js floors dark-metal reflectance, so iron can't go much lower through albedo; violet lifted only a
  little so it stays a dark rank — it now reads lavender-purple in the neutral viewer). The spiked mace head still
  reads bright chrome in the viewer (gunmetal albedo, but metal + low roughness reflect the viewer env; reads fine in
  game). Rerebraces sit mostly under the much bigger pauldrons (a steel band shows above the elbow). Violet fur collar
  front edge is a little boxy. Thief eyes are ~2 px at the game camera: the face reads as a lit face with nose/cheeks,
  not individual eyes/teeth.

## Wave C2 r8 (Opus, Enemy Art agent B) — smooth gunmetal iron, lit faces, thief teeth rows, fur mantle, rust harness
Board C2 r7 FAIL 7.33 (Sol 7.5 / Fable 7.33 / Muse 6.5). Gaps: (1) iron = crumpled chrome foil (mottle, bright seam
outlines, texel blocks); (2) marauder faces dark smudges under the brow; (3) thief hood socket band + fused grey gum-tooth
grin + striped brows; (4) violet fur mantle = flat grey noise slab; (5) straw vs rust merge in greyscale; (6) per-tier idle
(Animation's domain -> request posted on _coord-C2.md). Refs: marauder_iron_dusk.png, marauder_tiers.png, pot_thief_face.png.
- [c2r8 ckpt 0] ROOT CAUSES (iron): texture study c2r8/tex/ (albedo/orm/normal crops). (a) steel used KINDS 'iron' ->
  MICRO 'hammered' = 1 cm voronoi bump in the NORMAL map + roughness noise: on rough-0.34 metal = sparkle; (b) the
  edge-wear mask used the BROAD curvature, which is high over every small curved piece (helmet dome, pauldrons) -> whole
  pieces painted near-white, broken by value-noise contours that are grid-aligned -> the 'square texel blocks';
  (c) sculpt Displace on helm / pauldron / rerebrace + 11 cuirass dents broke the specular into blotches.
- Fixes (build_enemy_marauder.py): KINDS steel -> 'plate' (no MICRO = no bump), no Displace on steel pieces, dents 11 -> 3
  broad shallow (back/flanks); new p_steel: smooth base steel (40,42,50) +-5 % very-low-freq, metal ~0.97, rough ~0.45;
  flat panel steps (breastplate halves 1.0/0.9, upper lame 0.74, lower 0.88, gorget 1.16, pauldron crown 1.12, lames
  0.78/0.96, rerebrace 0.86) + soft top-light gradient; rim wear only from FINE curvature (rims/ridges/rivets on the now
  smooth plate) in chipped lengths at 0.6 x steel_edge (150,154,164, was near-white 200); 2-3 PLACED scratches per panel
  (deterministic 2D segments per projection, SCRATCHES); seams near-black with only a faint lip; cavity AO between panels.
  UV density: helm_iron 1.75 (was 1.3), cuirass / steel pauldrons 1.25, rerebraces 1.15.
- Faces (all tiers): STYLE brow 1.6 -> 1.45, squint 1.3 -> 1.15, eye 0.92 -> 1.0, eyebrows scowl/thick 1.35 -> 1.25/1.2;
  sclera (238,230,214), iris lighter amber; _face_lit wrapper on skin/eye/brow (+14 % face, +30 % in the eye sockets,
  warm under-plane bounce) + face mask in prm EMIT -> build() lifts the baked AO off the face (thief r7 pattern); iron
  helm brim +1.2 cm higher and 1 mm thinner; iron face soot stripes 0.7 -> 0.45.
- Rust accent: NEW gear 'harness' = crossed near-black leather straps front + back over the orange jerkin, rusted iron
  ring at each crossing, studs (clay c2r8/torsoprev/harness.png).
- Violet: mantle rebuilt = smooth padded roll + 7 shingled rows of ~200 tapering fur clumps lying DOWN the surface
  (bottom row longest -> tufted lower edge), 'furtip' paint -> new p_pelt root/mid/tip ramp, no high-freq noise
  (clay c2r8/torsoprev/mantle2.png); dark brown-black pelt with pale tips; woad wash shaded by form (wash_form 0.32).
- Thief (build_enemy_thief.py): teeth = 3 upper incisors (one long snaggle) rooted by marching to the real cavity roof
  + 3 lowers between them rooted in the floor, 5-7 mm dark mouth gap (clay c2r8/torsoprev/thief_face6.png); carved mouth
  painted dark warm red ('mouth' channel); teeth painter clean ivory; brows = KINDS 'mane_clean' + flat p_brow_clean, skin
  browpaint flattened (no 900/m strand stripes); hood lining (158,122,88) @0.66, wider, and in the EMIT mask (AO lift).
- [c2r8 ckpt 1] thief FAST (old teeth; 467 s, stretch QA bad 0): viewer c2r8/thieffast: brows clean, mouth dark, lining
  lighter. A black facet under the nose tip appeared (sculpt probe: nose = plain skin -> bake projection picking up the
  newly dark mouth behind the coarse LO tip); mouth colour softened to (78,30,30). Thief RELEASE queued
  (progress/tmp/thief_c2r8_rel); marauder FAST running (progress/tmp/marauder_c2r8_fast).
- [c2r8 ckpt 2 — RESUME r13, after the 23 Oct overload + restart] No rebuild of stale work was needed except one green
  rebake. Provenance from the predecessor's session log (UTC): last marauder edit 12:56:11 (face lift 0.2/0.45), release
  killed + relaunched 12:56:23 -> its straw (09:17 local) is FINAL; rust/violet/iron from the `--tiers rust,violet,iron`
  rerun (16:25) FINAL. Last thief edit 13:07:59 (report line only; teeth module 13:05:42); thief_c2r8_rel (08:56-09:01
  local, 187 body ops / 13128 tris) = OLD teeth -> NOT promoted; release2 (launched 13:07:59) blue + release3 green
  (`--variants green`) = FINAL (181 ops / 13428 tris).
  Green showed a black shard on the far side of the nose tip (viewer face). channel=albedo/normal: one LO triangle at the
  nose tip baked HOOD texels (olive albedo + wrong normal) — a projection miss tied to green's atlas layout (thief UVs
  are packed per variant with its sack). Green-only rebake (progress/tmp/thief_c2r8_rel4, 712 s) reproduces it exactly
  (deterministic) -> shipped rel4 green with this known issue (≈2 px at the game camera, invisible in heads_3x).
  validate-glb: marauder ALL OK x5 (incl. untiered); thieves only the by-design 'hips at pelvis height'. Stretch QA bad 0
  every pose/tier/variant. PROMOTED via c2r8/promote.sh (GREEN_DIR=progress/tmp/thief_c2r8_rel4): models + textures,
  merged blender/out/marauder_report.json (4 tiers) + thief_report.json (2 variants).
### r8 RESULTS (promoted assets, RTX 5070, 0 page errors in every capture)
  | stage | straw | rust | violet | iron | steps s-r / r-v / v-i | thief blue | green |
  | S2 | 39.5 | 25.7 | 19.0 | 9.8 | 13.8 / 6.7 / 9.2 | 12.7 | 27.9 |
  | S1 | 39.7 | 25.8 | 18.6 | 9.8 | 13.9 / 7.2 / 8.8 | 12.0 | 23.6 |
  (r7: iron 12.4 / 13.8, v-i 6.4 / 5.7.) Iron = darkest by ~9 points; straw vs rust 14 points apart in greyscale.
  Skin: frozen S1/S2 + natural 0 stretched; showcase sweeps 0 (53 clips x 4 tiers, 50 x 2 thieves). Fight clip
  final/fight_s1/clip.mp4: clipcheck freeze 0 / flash 0 / blank 0, 3 spikes = big hits / knockdowns.
  Perf (perfbench --dev, high, combat, ≈1650 Ti ms) before (r7 assets) -> after: S1 7.47 -> 7.47, S2 8.33 -> 8.43
  (same calls 169/139, tris, 0 new programs; S2 +1 % = noise). before13/ + after13/ in c2r8/perf/.
  Viewer (staged GLBs = promoted bytes): iron = smooth gunmetal, broad specular, rim wear only, no mottle/texel blocks
  (r7 = chrome foil); amber eyes read under the iron brim; rust's dark crossed harness + ring; violet mantle = tufted
  clumps; thieves: separate upper/lower teeth with a dark mouth gap, clean brows, lit hood lining.
  Evidence: c2r8/final/board_gaps_r7_vs_r8.png (r7 vs r8 per board gap), s1|s2/{lineup2, lineup2_grey(_50pct),
  lineup2_torso_arm_2x (in-game iron close-up), lineup2_faces_4x}.png, s*_natural, skin_*, fight_s1/{clip.mp4,sheet.png},
  thiefface/{thieves,heads_3x,heads_6x}.png; viewer c2r8/rel/viewer/{tiers_*,thieves_*}.png + per-shot dirs;
  rel4/ch_{albedo,normal} (green shard diagnosis). Scripts: c2r8/promote.sh, final_game.sh, panel.mjs, diag/.
  OPEN: (a) green thief nose-tip shard (fix: in build_enemy_thief.py exclude hood_hi from the head projection or raise
  the nose-tip LO density / cage for that island, then rebake both variants); (b) rust->violet step 6.7-7.2 still under
  8; (c) violet mantle reads light grey-tan + finger-like in the neutral viewer (notes intended a dark pelt with pale
  tips) — darker root/mid ramp and wider, flatter clumps; (d) iron cuirass still sculpts two rounded pec domes, and a
  few dark grime blotches sit on the pauldron crowns; (e) marauder faces at the game camera are lighter than r7 but still
  small/dim in profile; (f) per-tier idle request to Animation still open on the coord board.

## Wave C2 r9 (Opus 5.5, Enemy Art agent B) — faceted iron cuirass, game-camera faces, tier ladder, kilt + nose fixes
Board C2 r8 FAIL 7.33 (Sol 7.5 / Muse 7.33 / Fable 7.25). Fixes in brief order (round 14 rules, r14_common.txt):
- [1] IRON CUIRASS (build_enemy_marauder.py): the shell used to be an offset of the sculpted body, so it copied the
  pec domes + cleavage (probe: 1.3 cm cleavage at z 1.37). Now `cuirass_form()` = body smooth-unioned with a FACETED
  WEDGE (`CUIRASS_FORM`, `cuirass_planes()`): a medial keel (each half falls back 0.24 m/m from the centre line = a
  shallow V in plan), an upper pectoral plane tilted to the sky, a lower belly plane tilted down (crease at z 1.30,
  rounded k 3 cm), a steep collar plane up to the throat and a side bevel into the flanks; the wedge is capped at
  |x| 0.165 / y -0.06 (an uncapped bevel left a vertical sliver at each flank). Shell, seam grooves, raised keel
  ridge (Chain on the form) and gorget band all follow the form. p_steel: the two keel planes a clear value step
  apart (0.84 / 1.0). Clay previews c2r9/torsoprev/cuirass{1..5}.png (cuirass_r8.png = before); viewer three-quarter
  colour + grey: no dome pair, one broad plate + keel.
- [2] FACES (all tiers): STYLE brow 1.45 -> 1.35, eye 1.0 -> 1.16, squint 1.15 -> 0.92, mouth_w 1.12; NEW
  `open_eyes()` = an almond cut through the lids in front of each eyeball (EYE_OPEN w 16.4 / h 7.1 mm, shifted 2.8 mm
  to the outer corner so it reads in the near-profile game view) + the ball re-added, and the cut lid walls painted
  sclera ('eyewhite' channel; the game mesh coarsens the lids and the r8 sclera was a 2 mm slit); brows thick 1.2 -> 1.8
  as ONE flat dark bar (KINDS brow 'mane_clean' + p_brow_flat; skin browpaint strands removed); a dark MOUTH LINE
  ('mouth' channel, 7-point chain bowed down at the corners, no lip sheen over it) with the stubble cleared round the
  lips; sclera 248,244,234, iris lighter amber; face lift 0.2/0.45 -> 0.28/0.6; rust/violet cheek stripes moved down
  and back (one swipe at the jaw, they merged with the eyes into one dark bar); iron cheek plates 1.4 cm further back
  and 1 cm shorter, soot face stripes 0.45 -> 0.3. (Optional request to Combat/AI on _coord-C2: Enemy.js doesn't
  forward def.cheatYaw — the default 0.32 rad shows every face near-profile at the game camera.)
- [3] TIER VALUES: iron can't go much below ~9 % in game (the actor key floors dark-metal reflectance), so the ladder
  is spread at the TOP: straw paler ash-dusted skin (188,140,112) + lighter vest; rust lighter jerkin (230,132,74) +
  cloth, dark-brown (not black) harness, lighter claw paint; violet cloth / woad a touch lighter but the MANTLE dark
  (pelt mid 40,33,30, root 11,9,9, tips only at the very end: tipm^1.5 x 0.5) so it no longer inverts against the
  cloth; iron: soot wash on the bare skin down to the bracers (44,39,38 @ 0.72), forearm drags dark, a cool lighter
  steel where the plates turn into the side-view silhouette (|N.x| small: chest front, back, shoulder tops) and
  glTF extras kcaRimScale 1.35 on the iron material (characterLook per-material rim; uniform only) -> iron keeps an
  edge against dark crates.
- [4] SMALLER: straw vest = value shapes 5-25 cm (deeper drape valleys, broad stains, dirty hem band, bleached tops);
  handprints off (a smear at game distance); per-rank TROUSERS (straw tan 98,76,50 / rust oxblood 86,34,22 / violet
  46,30,60 / iron steel-blue 30,33,42; iron keeps its knee cops); KILT: the loincloth is 6 separate pieces but
  charkit.skin_kilt shares each vertex between the two nearest chains -> `kilt_pieces_one_chain()` puts every piece
  on ONE chain (front F, back B, tassets L/R by centroid), hips/thigh blend kept. THIEF nose shard: NOT a projection
  miss (hood-free head bake + long rays left it identical) — two nose-tip LO triangles had all three UVs on ONE texel
  (zero UV area) of the sack island (c2r9/nose_uv.mjs). NEW additive charkit.fix_degenerate_uvs() (after packing)
  maps such faces onto their best edge-neighbour's UV triangle (thief 29 body faces, marauder 26). The thief build
  also bakes the face's skin faces from a hood-free copy of the head HI (nose-tip faces with long rays) as the brief
  asked — harmless, kept.
- Builds (one Blender job at a time): marauder fast x3 (967 / 834 / 786 s), thief fast x3 (415 / 378 / 372 s), marauder
  RELEASE (2060 s) + an iron-only release with crisper cuirass facets (k_ul 0.012 / k_side 0.01 / k_co 0.015, 778 s:
  the first release's rounded facet blends still caught the studio light as two soft lobes in the frontal bust),
  thief RELEASE (904 s). Promoted via c2r9/promote.sh; blender/out/marauder_report.json (all4 + iron rerun merged),
  thief_report.json. Tris unchanged (straw 11379 / rust 14227 / violet 14121 / iron 15215; thieves 13428).
### r9 RESULTS (promoted assets, RTX 5070, 0 page errors in every capture)
  | stage | straw | rust | violet | iron | steps s-r / r-v / v-i |
  | S2 | 45.6 | 34.5 | 21.6 | 9.0 | 11.1 / 12.9 / 12.6 |
  | S1 | 46.1 | 32.2 | 21.5 | 10.2 | 13.9 / 10.7 / 11.3 |
  (r8: S2 39.5 / 25.7 / 19.0 / 9.8 = 13.8 / 6.7 / 9.2; S1 13.9 / 7.2 / 8.8.) Run-to-run noise ~±1 point (the staged
  release run gave S2 12.8 / 12.7 / 12.4, S1 11.8 / 11.6 / 11.0): every step is now 11-14, rust->violet no longer a
  hue-only step; two steps sit ~1 point under the 12 target on one stage each.
  validate-glb: marauders ALL OK x5; thieves only the by-design 'hips at pelvis height'. Stretch QA bad 0 every
  pose/tier/variant. Skin: frozen S1/S2 0; showcase sweeps 0 (53 clips x 4 tiers, 50 x 2 thieves). KILT: kiltcheck.mjs
  (8 live marauders, stage 2, skinCheck on every enemy x 40 samples): r8 GLBs 417 stretched (worst 19 / marauder,
  kilt_B_1<->kilt_L_1 / kilt_F_1<->kilt_R_1) -> r9 0. Fight clip final/fight_s1/clip.mp4: clipcheck freeze 0 /
  flash 0 / blank 0, 6 spikes = knockdowns / combo hits. Perf (perfbench --dev, high, combat, ≈1650 Ti ms, same
  session) before (r8 assets) -> after (r9): S1 8.91 -> 8.91, S2 9.48 -> 9.48 (same 176 / 144 calls, tris, 0 new
  programs). The absolute numbers are above r8's 7.47 / 8.43 because the scene changed since (other teams), not us.
  Evidence c2r9/: final/board_gaps_r8_vs_r9.png (r8 vs r9 per board gap), final/faces_gamecam_r8_vs_r9_6x.png (GAME
  CAMERA front-row face strip, S1 + S2, 6x nearest; r9 row = the first release, iron before the facet rerun) +
  final/faces_gamecam_r9_final_6x.png, final/tiers_34_colour.png (colour + grey per tier), final/tiers_face.png,
  final/thieves.png, final/iron_cuirass34_colour_grey_fast3.png, rel_iron/{cuirass_front,34,34_grey}, final/s1|s2/
  {lineup2, lineup2_grey(_50pct), lineup2_luminance.json, lineup2_torso_arm_2x, lineup2_faces_4x}, final/s*_natural,
  final/skin_*, final/fight_s1/{clip.mp4,sheet.png}, final/kilt_s2, kilt/{r8,fast}, perf/{before,after}, torsoprev/,
  headprev/. Scripts: game.sh, final_game.sh, viewer.sh, faces.sh/faces.mjs/facestrip.mjs, kiltcheck.mjs,
  nose_uv.mjs, glb_extras.py, paint_smoke.py, torso_preview.py, head_preview2.py, panel.mjs, montage.mjs, promote.sh.
  OPEN: (a) faces at the game camera are clearly better (separate dark brow bar, white eye almonds, dark mouth line)
  but heads are ~20-25 px and near-profile (Actor cheatYaw 0.32) — optional Enemy.js `cheatYaw: def.cheatYaw` request
  on _coord-C2; iron's face is still the darkest under its brim; (b) ladder steps 10.7-11.1 on one stage each (target
  12) — more needs either a lighter straw body or a lower iron floor (characterLook key); (c) rust jerkin reads
  peach-orange in the neutral viewer (it was lifted for the ladder; reads orange in game); (d) the bright spiked
  mace head is unchanged (weapon_mace_spiked.glb); (e) per-tier idle request to Animation still open.

## Wave C2 r10 (Opus 5.5, Enemy Art agent B) — big two-value faces, head turn, gunmetal mace, rust/violet saturation, tapered mantle
Board C2 r9 FAIL 7.42 (Sol 7.5 / Astra 7.42 / Muse 7.0), unanimous gap: faces vanish at the game camera. Round 15 rules
(r15_common.txt). Brief r10_enemy_marauder.txt, fixes in order:
- [1] HEAD TURN: Combat/AI (r4_ai item 6) landed `cheatYaw: def.cheatYaw` in Enemy.js this round; I set
  `cheatYaw: 0.45` at the marauder type level in src/enemies/types/marauder.js (all tiers, visual only; Actor default 0.32).
  Thieves unchanged (default).
- [2] FACES = THREE BIG SHAPES (build_enemy_marauder.py brute_face + p_raider_skin): the cheek war-paint swipes are gone;
  NEW paint channels 'faceplane' (cheeks / nose / chin + a forehead strip, soft 2.8 cm edge; tier `face_pale` +
  `face_pale_amt` 0.5 straw / 0.6 rust+violet / 0.64 iron; jaw stubble suppressed on it) and 'eyeband' (ONE soot band per
  eye wrapping to the temple, joined by a thinner bridge, outer ends raised 11 deg = scowl; `EYE_BAND`; tier-tinted
  `eyeband`: straw charcoal / rust dried blood / violet dark woad / iron black; the white eye almonds stay inside it; no
  face-lift / socket fill over it in _face_lit). MOUTH BAR: `MOUTH_BAR` r x2.0, w x1.22, corners 5 mm lower, colour 34,14,12.
  IRON helm: brim front z 0.03 -> 0.046 (`IRON_BRIM_Z`), cheek plates REMOVED (they were the black rectangle on the cheek in
  the r9 face strip); RUST helm brim 0.03 -> 0.04. Iterated slot-free with c2r10/facepaint.py (ray-marched head + helm, the
  build's real painters, a 30 px game-scale copy; ~30 s/tier): fp_r9.png (before) -> fp_v1..v3.png.
- [3] MATERIALS: spiked mace (build_weapon_mace.py) = worn gunmetal via new palette keys (steel_edge 132,136,146 @0.45,
  roughness 0.5 + 0.18 hammered variation, metal 0.75; club/mace/flanged keep the old defaults, not rebuilt) + NEW --outdir
  staging flag. Rust: same luminance (Y 0.34), saturation 0.76 -> 0.97 (cloth 250,120,40 / jerkin 252,120,40, worn 248,160,90);
  harness lighter (96,68,48) because the 0.45 turn shows more chest strap (S1 rust torso 33.7 at cheat 0.32 vs 29.8 at 0.45
  on the same fast GLBs). Violet: same luminance, cloth 100,56,150 (sat 0.44), woad 110,86,174 (sat 0.23 -> 0.37). Mantle:
  `MANTLE_CLUMP` root r x0.78, tip r 9.5 -> 5 mm, blend k 0.012 -> 0.008, length x1.15, count x1.2, + 'furroot' paint
  (dark root on every clump). Straw a step lighter (vest 250,236,178, skin 200,152,122).
- [4] posture: shared body (one sculpt for all tiers) -> no per-rank proportions this round; renewed the per-tier idle /
  posture request to Animation on _coord-C2 (straw slouch ... iron upright/heavy).
- Builds (one Blender job at a time): marauder fast x2 (1171 / 1153 s), RELEASE all 4 tiers (2009 s,
  progress/tmp/marauder_c2r10_rel), spiked mace fast (30 s) + release (34 s, progress/tmp/mace_c2r10_rel). Thieves: no
  source change -> not rebuilt. Promoted via c2r10/promote.sh. Tris unchanged (straw 11379 / rust 14227 / violet 15795 /
  iron 15215; mace 2400). NB the r9 notes' violet 14121 was a typo: r9 shipped 15825 (mantle LO 2600 -> 2570 now).
### r10 RESULTS (release, RTX 5070, :5192, 0 page errors / 0 GPU events in every capture)
  Torso ladder (straw / rust / violet / iron, %; steps):
  | S1 r9 (cheat .32) | 44.5 / 34.3 / 21.5 / 9.9 | 10.2 / 12.8 / 11.6 |
  | S1 r10            | 43.6 / 30.4 / 19.8 / 7.5 | 13.2 / 10.6 / 12.3 |
  | S2 r9 (cheat .32) | 45.8 / 35.0 / 21.4 / 9.0 | 10.8 / 13.6 / 12.4 |
  | S2 r10            | 45.2 / 33.3 / 19.3 / 7.9 | 11.9 / 14.0 / 11.4 |
  One step (S1 rust->violet 10.6) stays under 11: the 0.45 turn reads more of rust's chest straps (control capture
  fast1_c032). r9 had two sub-11 steps on the same fresh baseline. Iron is now the darkest by 2 more points.
  validate-glb: ALL OK x6 (4 tiers + untiered + spiked mace). Stretch QA bad 0 every pose / tier; showcase skin sweeps
  53 clips x 4 tiers with-stretch 0; frozen lineups skinCheck 0. Fight clip final/fight_s1/clip.mp4: freeze 0 / flash 0 /
  blank 0, 9 spikes = combo hits / knockdowns. Perf (perfbench --dev, high, combat, ≈1650 Ti ms, same session) before
  (r9 assets) -> after (r10): S1 8.62 -> 8.71 (est 0.90 -> 0.91 ms, noise), S2 9.38 -> 9.38; calls 176 / 139 same, tris
  flat, 0 new programs.
  Evidence c2r10/final/: faces_gamecam_r9_vs_r10_6x.png (game-camera face strip S1+S2, 6x nearest), faces_gamecam_r10_4x.png,
  faces_gamecam_r9_vs_r10_1x.png, s1|s2_lineup_r9_vs_r10_1x(_grey).png (unscaled 1600x900 crops), materials_r9_vs_r10.png
  (mace / violet mantle / rust), viewer_colour_grey.png, viewer_faces.png, fight_s1/{clip.mp4,sheet.png}, skin_marauder_*;
  full captures cap/{r9,fast1,fast1_c032,fast2,rel}/{faces_s*,s*} (lineup2, grey, luminance json); perf/{before,after}.
  Scripts: facepaint.py (slot-free painted head preview), cap.sh, faces.mjs / lineup.mjs (KCA_CHEAT, KCA_WEAPONDIR),
  facestrip(_s).mjs, viewer.sh, perf.sh, promote.sh.
  OPEN: (a) the S1 rust->violet step is 10.6, under the 11 target; (b) in the neutral viewer rust is still a light
  orange: at the luminance the ladder needs (Y 0.34) it can't get deeper, so only saturation moved; (c) front-on in the viewer the
  pale face plane reads as a stylised mask. It is tuned for the 20-25 px game view. (d) per-rank posture is with Animation.
