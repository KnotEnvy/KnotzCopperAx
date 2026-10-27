# art-pipeline-brann — working notes

Item: Art pipeline + Hero Brann (Blender), wave A. Owner files: `blender/**`, `public/assets/models/hero_brann*.glb`,
`public/assets/models/weapon_grudgebrand*.glb`, `public/assets/textures/brann_*`, `tools/viewer.*`,
`tools/validate-glb.mjs`, `docs/ART_PIPELINE.md` (the how-to for other art agents; read that first).

## State (round 1, resumed after usage cutoff)
- Pipeline: SDF sculpt (`blender/lib`) -> HI bake meshes + region-budget decimated LO -> per-part skin -> region UV
  charts + face chart (3x density) -> shape-aware atlas pack -> per-vertex painters baked by Cycles (OPTIX) ->
  one 2048 atlas (albedo / normal / ORM) -> skinned GLB (~27k tris).
- Build: `"$B" -b --factory-startup -P blender/build_hero_brann.py [-- --fast | --stage skin | --preview head|full]`.
  Release ~20 min, fast ~7.5 min, skin-stage QA ~2 min, clay previews 20-90 s.
- Weapon: `blender/build_weapon_grudgebrand.py` -> `weapon_grudgebrand.glb` (2.6k tris, grip at origin, blade +Y,
  fuller, crossguard with knot boss, wrapped grip + ricasso, ember runes). Blade widened 1.55x (reads at gameplay
  distance). The viewer `view=weapon` now shows the flat of the blade.

## Fixed this round
1. Skin tearing (~420 stretched tris in every clip): the shipped GLB predated the local wrist mask — a half-space
   through the wrist had grabbed shin/thigh verts for hand_L/R. Now: per-part bone sets, local masks,
   `skin.restrict_adjacent` (anatomical neighbours only), strict leg side filter, `anatomy.separate_legs`
   (the legs were fused at the knees/boot fur), crotch -> hips override, kilt hem blended to the thighs
   (`skin.skirt_weights`), boot fur ring kept on its own leg. Blender-side `skin.stretch_report` QA in every build.
   Engine skinCheck: 420 -> 11 (fast build) -> see final numbers below.
2. Face: new parametric `anatomy.head` (HEAD_STYLE): heavy brow bar, deep sockets, real eyeballs behind lid shells
   with an almond aperture + squint, strong straight nose (nostrils underneath), high cheekbones, square jaw +
   chin, bowed lips, ears; ray-traced scars (split left brow, right cheek). Face chart at 3x texel density.
3. Hair: `hair.groom_swept` + `hair.clump_sculpt`: a watertight SDF mane of 66 sculpted clumps that arc over the
   skull to the nape / behind the ears then fall to the shoulder blades (cannot cover the face), forked tapering
   tips, grooved sub-strands in the HI bake, `p_mane` painter (strand streaks, clump-edge shade, painted sheen).
4. Bulk: shoulder joint 0.215 -> 0.228, muscle 1.22 -> 1.30, new style masses (lats 1.2, traps 1.12, delts 1.22,
   arm 1.12, forearm 1.14, neck 1.2, waist 0.93) = V-taper.

## Known gaps / next
- kilt: in extreme splits (>100 deg between thighs) the centre front strip stretches (soft); needs the engine's
  kilt spring chain (bones `kilt_F/B/L/R_1..3` are exported and weighted) — nothing in `src/anim` drives them yet.
- Mane LO UVs are smart-projected (many small islands); a per-clump unwrap would pack tighter.
- Eyebrows are sculpted bars in the `brow` material; strand-level brows would need a decal pass.

## Round 2 (critic FAILED r1, avg 4.33) — plan + checkpoints
Gap: one tan value head to toe (kilt = tan LEATHER strips, skin tan, mane greys under sheen). Plan:
1. PAL: bronze skin (sat. for AgX), near-black leather, dark oiled boots, crimson tartan kilt (strips -> cloth via
   `gear.kilt_sculpt(strip_mats=...)`, apron flap -> leather_dark), blue-black mane rough 0.65-0.75, darker wolf fur.
   Target greyscale groups ~ skin 43% / kilt 27% / leather 16% / hair 6% (albedo luma).
2. Face: nasion dip + shorter bridge, finer tip, fuller wider lips + shorter philtrum, bigger eyes, flat painted
   brows (no sheen), head tris 5200->6400, scars pale raised (no dark groove).
3. Mane: no cross-hatched micro (perforated look), rougher, flatter clumps, lower crown clearance.
4. Grudgebrand: real greatsword (~1.40 m, blade 9->7 cm, fuller, straight big crossguard, 30 cm grip, pommel), bright steel.
5. Viewer: two-hand ready pose, &grey=1, __KCA.viewer.probe() value sampler. ART_PIPELINE.md refresh.
Engine clips (src/anim, animation agent) hold the sword one-handed + walk carry blade through face -> report, not mine.
- [r2 ckpt 1] code edits DONE: PAL (build_hero_brann.py), kilt strip_mats (gear.py), p_cloth tartan / p_mane /
  p_hairmass / p_skin browpaint+scars / strands_uv micro (shaders.py), head nose+mouth+eyes+brows (anatomy.py),
  MANE params, both hands 'grip', head tris 6600, weapon rewrite (build_weapon_grudgebrand.py). Face clay preview ok-ish.
  Release build started -> progress/tmp/brann_r2_build.log. NEXT: viewer IK/grey/probe, captures, ART_PIPELINE.md.
- [r2 ckpt 2] viewer: `&grey=1`, `__KCA.viewer.probe()` (value groups, L*), two-hand IK for pose=ready (both arms,
  roll search, forearm absorbs pronation, LEFT fist uses the grip half-turned: Qw*Ry(180) — the socket convention
  is not mirrored, so a same-frame left hand needs ~170 deg of wrist twist). Test: miss 0, wrist strain R16/L29 deg.
- [r2 ckpt 3] release build #1 DONE (52 min, 27300 tris, stretch QA bad 0 except split 1). weapon 2586 tris. NEXT: captures/probe.
- [r2 ckpt 4] build#1 engine: colour blocking reads (red tartan, dark harness/boots, black mane) + skinCheck 0 (walk/light_1/idle/run/heavy). Fixes for build#2: kilt 0.6x darker (was same grey value as skin), skin more saturated, nose_len .76, lip 1.15, hair roots tapered (root_thick .4), hair rough .8/sheen .15 (engine rim = white cap), pores micro 520->300 & bump /2 (fishnet aliasing), darker fur.
- [r2 ckpt 5, resumed after 2nd cutoff] build#2 had died mid-bake (no GLB). Weapon GLB now carries empty nodes
  `grip_main` (origin), `grip_offhand` (glTF y=-0.14, left-hand two-hand IK target), `blade_tip` (y=1.065), children
  of the mesh node. Weapon rebuilt (2586 tris). Release build#3 (`-- --no-weapon`) launched -> progress/tmp/brann_r2_build3.log.
- [r2 ckpt 6] face clay preview (current code) = troll/bulldog: bug eyes proud of the lids, puffy under-eye +
  cheek pads, jowly lower face as wide as the cheekbones, narrow carrot nose with a ball tip, stacked philtrum
  bumps + tiny mouth. Killed build#3 (would bake that face). Face rework via `--preview face --out <scratch>` first.
  Viewer: reads `grip_offhand` from the weapon GLB (lgrip), un-skinned props stand on the ground.
- [r2 ckpt 7] ROOT CAUSE of goggle eyes: `Sculpt.add(..., mat=None)` keeps the previous material winner, so every
  eyelid point stayed 'eye' (sclera) after the eyeball op -> lids now `mat="skin"` (anatomy.head). Face tweaks:
  narrower/crisper jaw chain + masseter (no jowls), lower face + chin 6 mm shorter, deeper-set eyes (-1.8 mm), smaller
  under-eye pads, broader nose bridge, smaller ball tip/alae, subtle philtrum, softer cleft, softer nasolabials.
  STYLE: brow 1.2 jaw 1.1 scowl 1.05 squint 1.3 nose_len .72 nose_w 1.12 lip 1.3 mouth_w 1.18. Backup of pre-edit
  anatomy: progress/tmp/anatomy_r2_preface.py. Launching release build#4 -> progress/tmp/brann_r2_build4.log.
- [r2 ckpt 8] engine now drives kilt springs (src/anim/springs.js, limit 58): build#1 heavy = 12 stretched
  kilt_B_1<->kilt_R_1. Fix: `kilt_angular_blend` (cosine partition of each level's chain weight between the two
  nearest chains). Fast skin-stage QA ok (kick 2 / split 3 bad in the FAST mesh; engine metric to verify).
  Verify scenario: progress/tmp/brann_verify.mjs (skinCheck over 9 clips + walk/light_1 poses.png).
  Release build#4 relaunched (face + kilt) ~19:05 -> progress/tmp/brann_r2_build4.log.
- [r2 ckpt 9, session 3] build#4 had died (session cutoff killed the child). Face clay preview still had slot-like
  philtrum (0.5 mm capsules -> voxel notches), slot chin cleft, puffy modiolus/nasolabial pads. Fixes (anatomy.head):
  philtrum = one soft sub groove, soft ellipsoid cleft, thinner nasolabials, smaller modiolus/under-eye pads, slimmer
  nose side walls, mandible chain radii -10% + softer blend, mouth slit stops inside the corners; STYLE jaw 1.1->1.04.
  Backup: progress/tmp/anatomy_r2_ckpt7.py. Release build#5 launched DETACHED (Start-Process, pid 82684, --no-weapon)
  ~01:45 -> progress/tmp/brann_r2_build5.log. If a new session finds it dead, relaunch the same way (not a child shell).
- [r2 ckpt 10] build#5 DONE 1814 s, 27300 tris, stretch QA bad kick 2 / split 3. NEXT: validate + viewer sheet + engine skinCheck.
- [r2 ckpt 11] build#5 viewer (progress/shots/art-pipeline-brann/r2b/sheet_viewer.png): probe L* skin 52 / kilt 43 /
  leather-boots 35 / hair 22 -> kilt & boots too close to skin. Eyes fine at crop (iris fills the aperture), forehead
  scar = wide glossy pale stripe. Build#6 changes: leather (38,26,20)/worn (72,52,40), leather_dark (22,17,15), wear
  0.55->0.42, grime now darkens; kilt cloth (112,14,22), tartan base (60,8,14); eyes 1.6 mm deeper, squint 1.6, eye 1.0;
  scar paint_r 3.4->2.2 mm, mix .85->.7, gloss -0.2->-0.06. Build#6 DETACHED pid 76284 -> progress/tmp/brann_r2_build6.log.
  Private no-HMR server: scratchpad vite.brann.config.mjs (plain object export, no `import 'vite'`) on :5177.
  Shots script: HOST=http://127.0.0.1:5177 bash progress/tmp/brann_r2_shots.sh <outdir>.
- [r2 ckpt 12] engine (build#5): skinCheck idle/jump/taunt 0, walk/run 3 + light 2-4 (thigh_L<->thigh_R, inner
  thighs), heavy 13 (8 = kilt_B_1<->kilt_R_1: the springs.js chains diverge >25 cm at the waistband level -> anim
  hand-off). WHITE CREAM CAP on the mane crown in-game = characterLook.js additive rim (kRimK=0 removes it, env off
  does not; progress/shots/art-pipeline-brann/r2b/diag/diag.png) -> lookdev hand-off: scale rim by albedo luma.
- [r2 ckpt 13] build#6 DONE 1731 s 27300 tris (stretch QA same as #5). NEXT: validate, viewer sheet r2c, engine verify.
- [r2 ckpt 14, END of round 2] SHIPPED build#6 hero_brann.glb (27300 tris, validate OK) + weapon (2586 tris, OK).
  Viewer probe L*: skin 52 / kilt 34-40 / boots 27-30, harness near-black / mane 21-24 -> 4 groups in
  r2c/sheet_viewer.png (grey panel). Engine skinCheck: idle/jump/taunt 0, walk/run 3, light 2-4, heavy 13.
  The walk thigh_L<->thigh_R tris = KILT back-centre hem (rest z=-0.26, y=0.60): two hem verts 3 cm apart get
  opposite dominant thighs (0.44 R vs 0.50 L) -> seam blend of skin.skirt_weights not reaching them (the
  kilt_angular_blend runs after it? check order at build_hero_brann.py:~521) — r3 fix: blend thighs->hips/kilt_B at
  |x|<0.06 on the back/front hem, then rebuild. heavy kilt_B_1<->kilt_R_1 = springs.js chains diverging (anim).
  Hand-offs: lookdev (characterLook.js additive rim -> cream cap on the dark mane crown: scale rim by albedo luma);
  anim (heavy kilt spring divergence; one-hand hold -> use weapon node grip_offhand for the left hand).

## Wave C2 r17 (iter 3, Terra)
- [checkpoint 1] Started from r2 GLB (SHA256 a681ae83b1d20dfe56ab5b65183424f6ee7fe8b2db5c0cb156df3e8d0237e473), copied to progress/tmp/brann_r17/hero_brann_r2.glb. Baseline notes identify the shared character-look rim as a prior source of the pale mane halo; this must be distinguished from atlas bleed with current captures. Combat timing is out of scope.
- [checkpoint 2] Locomotion now uses a separate angled two-hand carry, preserving combat guard and hit keys; walk weapon moves with both steps and run off-arm vectors were adjusted. Initial old-GLB showcase idle sheet: progress/shots/art-pipeline-brann/r3/idle/sheet.png (blade clear of face). Sculpt edits are preliminary: jaw beard/moustache, shoulder fur, wider strap, thicker fewer mane clumps and paint-only scars. Full clay preview in progress; no release asset yet.
- [checkpoint 3] Full clay preview showed the first beard as a tube and the first mantle too small (preview/full_upper.png), so neither is accepted: changed beard to skin-conforming masses and enlarged shoulder pelts; moderated the large mane clumps to reduce tube-like appearance. These revisions need another preview before a build.
- [checkpoint 4] preview2 corrected the beard tube but showed oversized smooth shoulder pads and a stylised slab-like groom. Replaced the pad edge with staggered, tapered tuft chains. Neither clay preview is a final quality approval, and the r2 GLB remains on disk. Baseline validator: progress/shots/art-pipeline-brann/r3/validate_r2.txt, 27256 tris, OK.
- [checkpoint 5] Current old-GLB showcase sheets idle/walk/run captured with no reported browser errors; sampled skinCheck at 250ms idle/walk/run/light_1/jump_up/taunt=0, heavy=3 thigh_L↔thigh_R (r3/skincheck/skincheck.json). Duel loaded and walk states confirmed, but the enemy grappled during run (r3/duel/states.json), so run is NOT yet verified in Duel. Revised scenario pins the existing enemy away only during locomotion, then releases it for combat.
- [checkpoint 6 — incomplete] preview3/full_upper.png still shows a slab-like mane, smooth beard mass and tusk-like shoulder tufts; these do not meet the approved reference. No fast or release bake was run and the on-disk GLB/textures remain r2. Wider harness lacks the lion relief/ring; halo cause has not been re-isolated. Duel2 captures existing GLB plus changed clips: idle/walk-left/walk-right/run all reported the intended state (states.json); the actual wave enemy was held away for locomotion and released for attacks. No clearance, loop/blend, finish, or completed-wave claim. Same-session perf A/B and new-model deformation/visual evidence remain outstanding. Item remains building, not critic.
- [checkpoint 7] Stage 1 still captured with the unchanged r2 GLB, two enemies present, no reported errors: r3/stage1/shot.png. Validation and sampled skinCheck apply to r2 only. Own Blender/capture jobs have exited (r3/process_audit.txt). `--out` now supports an isolated GLB and texture directory for a future fast build; no candidate build or perf comparison was made.
- [checkpoint 8] R2 engine rim isolation: `halo_r2_on/shot.png` versus `halo_r2/shot.png`; the character-look rim causes the cream silhouette and pale hair highlights. The shared shader already supports per-material `kcaRimScale`, so the Brann exporter adds a 0.16 opt-in in glTF extras. Atlas dilation is 16 pixels; white fragments remain to be verified with the new bake. Beefed up cheeks and brows, shortened and laid down mantle clumps, reduced mane count, and increased torso and carry motion; these are unvalidated draft changes.
- [checkpoint 9] Fast candidate started at isolated `progress/tmp/brann_r17/fast/hero_brann.glb`; R2 stays live. R2 albedo inspection shows tightly packed islands, 16px dilation and isolated pale marks on some charts, so rim is established as the main outline cause but individual bright texels are not conclusively ruled out. R2 S1 combat Brann perf: 6.99ms estimated 1650Ti, 20/20 clean; `r3/perf_r2/summary.md`.
- [checkpoint 10] Fast build completed (validator OK, 27244 exported tris), inspected in engine at true face angles and stage; it is rejected as final: brow too large, beard blunt, mane has pale patchy shading and disconnected-looking locks. `fast_albedo/shot.png` versus `fast_flatnormal/shot.png` isolates much of the pale patching to the baked normal/lighting rather than the albedo; reduced normal strength on Brann material. Changed the release mane to 12 separate tapered closed shell meshes sharing a painted atlas, and reduced the brow from fast. This is a deliberate method change after the single fast build; it needs release validation and visual review. Existing kick/split sculpt QA reports 2/3 bad triangles in fast, so deformation is not yet cleared.
- [checkpoint 11 — one release] Release completed in 228s, promoted GLB and three atlas textures to the game. Validator OK, 25886 exported tris, SHA256 `262c141cb81d1534826b67b5ff1b00f431ca44003cfd633f33ea6adfde32afcb`; Blender warned the joined mesh is not valid and dropped 38 pre-export tris, so this does not establish clean topology. Static extreme-pose stretch QA: kick 2, split 3; other five poses 0. Runtime checks and final visual review follow.
- [checkpoint 12] Exported triangle census `r3/geom_check.json`: 0 zero-area triangles; 47 triangles oppose their averaged smooth vertex normals. This is not a reliable winding/inversion proof on its own, and the exporter invalid-mesh warning remains unresolved. Do not claim the zero-inverted requirement passed.
- [checkpoint 13] R3 skinCheck sampled 8 times per clip: maxima idle 0, walk 3, run 3, light_1 2, heavy 11, jump_up 5, taunt 2. Thigh-to-thigh and kilt-bone edges remain; target 0 is NOT met. Initial run sheet showed the free arm stayed too low, so increased its upper swing and raised the forearm; repeat run/skin/Duel captures are needed after this clip edit. 1650Ti S1 combat R2/R3 both 6.99ms (20 clean samples each, separate sequential runs, not interleaved).
- [checkpoint 14] Release front/back engine views (`release_views/yaw_0.png`, `yaw_180.png`) show separated, dark locks and reduced pale outline, but the mane is sparse, the beard is still a blunt mass without a convincing joined moustache, the eyes/face remain crude, and the mantle still reads as rounded pads. Harness disc lacks lion relief and the requested separate ring. This is a candidate for critic, not a claim of reference fidelity. Stage shot `release_stage/stage.png` has Brann among four enemies; combat sparks obscure part of him.
- [checkpoint 15 — evidence and critic handoff] Release evidence: head/reference panel, turnaround, greyscale, 4x crops, stage still, R2/R3 panel, 12-frame close sheets, before/after arms, Duel recording and even-frame sheet under `progress/shots/art-pipeline-brann/r3/`. Duel states confirmed idle/walk-left/walk-right/run and combat hits, but the enemy was held away until combat and the wave was not completed; no blanket seam/blend/clearance claim. `duel_game_time.mp4` restores 100ms simulated spacing to the capture tool's 30fps output. Final run close sheet shows the off-arm becomes occluded at the shoulder. All final capture reports have zero page/console/GPU errors; a transient network-changed error on the first skin capture cleared on retry. Runtime skinCheck maxima idle 0 / walk 3 / run 3 / light_1 2 / heavy 11 / jump_up 5 / taunt 2. R2/R3 perf separately measured 6.99/6.99ms, 20 clean samples each. The invalid mesh warning, 47 face-vs-normal disagreements, kilt/leg stretching, incomplete reference fidelity, and the unproven weapon clearance remain for critic; not a pass claim.

## Wave C2 r18 (owner round, Sol)
- [checkpoint 1] Preserved the restored clean-shaven r2 GLB/textures and clips in `progress/tmp/brann_r18/baseline/`; baseline full/head engine views under `r4/baseline/`. Identity, dimensions, rig and combat hit keys retained. New explicit closed-shell groom/pelts share the original 2048 atlas. Removed the old stubble paint and serratus cuts; increased face/joint/hand allocation. Raised run carry stays near the idle carry rather than flipping between opposite blade headings. Validation and clearance pending.
- [checkpoint 2] Clip-contract check: 40 clips total, only idle/walk/run differ, all 37 others byte-equivalent as parsed definitions. Run's raised outside carry replaces the opposite-heading trailing carry. Face and non-face receive separate mesh allocations, preventing the later body decimator from consuming the head budget. Fast candidate remains isolated outside public; shared FIFO/GPU locks are respected.
- [checkpoint 3] Fast bake completed; standard validator passes, but a deeper geometry audit found the mixed sculpt/shell export contained invalid duplicate corner indices (1051 triangles dropped; duplicate faces; later localized mainly to the kilt), so it is NOT a release candidate. Added a character-local explicit triangle/UV/weight assembly, retaining atlas and rig. Reworked stitching placement to use the original strap path, avoiding floating projected fragments. CPU-only diagnostic after that fix: all seven parts have bad=0 in all seven extreme poses; `progress/tmp/brann_r18/skin-parts.json`. Second complete fast bake queued to verify the final assembly. Original r2 remains live.
- [checkpoint 4] Canonical assembly fast3: 64,962 exported triangles exactly match its report, 0 zero-area triangles, valid normalized weights, all seven static poses bad0. Pre-assembly audit localized 1050 duplicate/tiny triangles to the low-poly SDF kilt and 12 to the body (not to the analytic groom). Explicit assembly filters these; no invalid-mesh warning remains. Visual fast1 rejected: straight cord-like locks and bare deltoid gaps. Revised groom uses flatter, broader, unequal swept locks, tapered roots, a surface-fitted continuous pelt base, and broader overlapping down/back tufts. Corrected fast4 queues alongside other builders, original r2 remains live. Fast1 skin capture had transient ERR_NETWORK_CHANGED and is diagnostic only, not final evidence.
- [checkpoint 5] Fast4 refinements while queued: fitted continuous pelt 12mm above the actual shoulder surface; overlapping tapered tufts sit 20mm out, with shaded roots. Crown/temple locks are flatter and wider, have unequal swept paths and tapered roots instead of squared caps. Stitching is now a baked paint/roughness mask on the thick leather (no detached geometry/UV-island explosion). This keeps the original 2048 atlas and frees useful face/tartan texels. Perf harness will freeze both asset sets and rewrite absolute model URLs in benchmark-only bundle copies; simply copying GLBs beside a build would otherwise load the live models for both A/B targets.
- [checkpoint 6] Fast3 visuals confirmed that the atlas pack, rather than just exported topology, was wasting useful texels: only ~11% true UV coverage with hundreds of padded tuft islands. Fast5 now reserves repeated longitudinal hair/fur strips in the same atlas and packs only body/hands/kilt into the remaining 80% width. Broader fitted pelt/unequal flattened locks retained. Kilt hem widened 3cm and lateral thigh-follow increased with a smooth central blend to cover the stride; static/runtime recheck pending before ONE release.
- [checkpoint 7] Fast5 runtime: all eight requested clips really played; 24 samples each, maxima idle/walk/run/light_1/heavy/jump_up/taunt/knockdown all0; zero console/page/GPU errors. Close visual review still rejected the misprojected harness and scale-like smooth fur. CPU harness diagnostic confirmed gradient projection sent the second front strap onto the back. Replaced it with front/back/top ray casts against the bare torso; studs and medallions placed from those same stable surface hits. Fur now uses 80 narrower overlapping tufts per side (rather than 48 broad scales), clamped pelt projection to avoid long underarm sheets, and full-resolution procedural fibre/roughness/normal strips (vertex-colour samples alone cannot resolve fibres). Pre-clean triangle target 73,192 remains below 75k. Fast6 queued before ONE release.
- [checkpoint 8] Fast6 accepted for the release pass: 71,909 actual triangles, validator OK, 0 zero-area/nonfinite/bad-weight vertices, seven static poses bad0; 24 runtime samples in each of eight real clips all0, zero console/page/GPU errors. Harness now follows the bare-torso ray hits; shoulder pelt is continuous in profile, smaller longer tufts carry fine fibre maps, mane retains separate swept tapered locks with no cream cap. Initial preflight URL adapter corrupted existing relative VFX URLs and that run is invalid; corrected to rewrite only absolute model URLs and reran. Corrected S1 2P combat/boss ~9.4/10.3ms estimated1650Ti,12clean each,0new programs; S2 pending. ONE 2048 release queued with no weapon build; release GLB and final evidence/perf still required.
- [checkpoint 9] ONE release completed315s/CUDA/8.3GB peak: actual71,908tris, three2048 maps, one opaque material, validatorOK, zero-area/nonfinite/bad-weight0, all7staticposes bad0. Exported parts body33997/hands2400each/kilt3919/mane10216/pelts9488each. Owner/orchestrator clarified fresh S1boss gate (Brutes11.78 with oldBrann+newSera), so boss-after-combat numbers are not substituted. Fresh isolated 20clean A/B: fast6Brann11.97 vsR2Brann11.68,184calls,0newprograms; shader/texture release must be checked exactly. Exact release four-model combined AB running against archived old heroes+Brutes+hammers. First final capture's navigation wait timed out at30s (no GPU corruption); increased scenario navigation/ready waits and reran. No second texture bake.

### Final owner wrap-up
- SHIPPED `public/assets/models/hero_brann.glb`: **50,934 triangles**, one opaque material, albedo/normal/ORM all2048². SHA256 `2ab804c32cb6dc2a27a8a185dc54c8337a60e895315d8c1fff03846f24cefbac`. Clean-shaven r2 identity, bronze skin, black mane, crimson tartan, dark leather harness and wolf boot tops retained. No weapon or shared engine/library edits.
- Parts: body21,999; hands2,400each; mane10,216; kilt3,919; shoulder pelts5,000each. The exact71,908-triangle release measured **12.07ms** in the fresh combined boss scene, so the owner's budget instruction triggered a **CPU-only** torso/fur triangle reduction after the ONE315s GPU bake. Face/head, hands and mane allocations retained; atlas/rig/animation timing unchanged. `brann_groom.game_budget` reproduces this post-bake reduction in the builder. No second texture bake.
- Validation: validate-glb **OK**; zero-area/nonfinite/bad-weight0. All seven static extreme poses bad0. Actual final runtime skinCheck: **24 samples each**, idle/walk/run/light_1/heavy/jump_up/taunt/knockdown all **0 stretched triangles**. All37 non-locomotion clip definitions unchanged. Only idle/walk/run, and the Brann-only breathing/spring profile, changed. The geometry audit's face-versus-averaged-normal count is diagnostic; no zero-inversion claim is made.
- Final same-session **fresh S1 boss, 2P Brann+Seraphine, new Brutes,1920×1080High** combined A/B: archived old heroes/Brutes/hammers **10.34ms → all new11.97ms** estimated1650Ti, **20/20 clean each,0new programs,184calls**, GPU headroom **0.03ms**. Frozen model hashes and identical runtime bundles in `r4/perf-assets.json` / `combined-baseline-assets.json`; report `r4/perf-combined/summary.md`. CPU spikes above50ms remain; this is a GPU-budget result, not a global CPU pass.
- Essential evidence: `progress/shots/art-pipeline-brann/r4/comparison.png` (old/new turnaround + front/3-4/profile/back head); `r4/final-stage/stage.png` (real stage1,1600×900; god mode, foes spaced after the stage card clears); `r4/skincheck.md`; `r4/validate.txt`; `r4/pack.json`. Final capture reports:0page/console/GPU errors,20clean readbacks across the two runs. Earlier failed/over-budget diagnostics retained separately.
- Owner wrap-up scope: no further modelling, Duel MP4/transition strip, final select capture, or expanded performance suite. Idle/run carry is redesigned into a consistent raised carry, but no frame-by-frame blade-clearance certification is claimed. Hair/fur still read as stylized solid locks/tufts close up; owner visual playtest remains the acceptance step.
- All own Blender/capture/perf processes exited; process audit `r4/process-audit.json`. All own frozen benchmark builds are outside public under `progress/tmp/brann_r18`; **no own public/_bench outputs** to remove. No server lifecycle changes or Git mutations. Reload the game, choose Brann; inspect idle→double-tap run→stop in `/?mode=stage&stage=duel&p1=brann`, then stage1 2P with Seraphine.
