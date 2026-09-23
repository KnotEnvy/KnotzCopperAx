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
