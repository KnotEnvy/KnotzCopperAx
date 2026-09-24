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
