# Character lessons (what 18 rounds taught us)

Read before planning hair, fur, faces, skin weights or materials. Sources: docs/notes/art-pipeline-brann.md,
hero-seraphine.md, hero-gorrim.md, bosses.md, critic boards in progress/qa/board-c2/*.

## Hair, fur, beards
- **SDF voxel clumps make wax.** Brann's mane read as "a slab of dripping black wax" from Wave A to r17 (two builders).
  Terra's r17 beard was a black slab and the SDF fur mantle "popcorn / pellets on dark pads". At game scale the voxel sculpt
  can't make tapered locks or soft fur edges.
- **What worked: separate card / shell meshes** (Seraphine r15-r18: `seraphine_hair_cards.py`, `seraphine_scalp_flow.py`;
  Brann r18: `brann_groom.py`): a scalp shell plus 8-12 big locks of DIFFERENT widths, overlapping like feathers, with
  tapered tips, real gaps and shadow between locks, strand-group texture per lock, and roots buried in the shell.
- r18's card mane (and the iter-5 skill-test candidate) is an INTERMEDIATE step, not a visual success. The method
  family (cards/shells) is right; the forms still failed. **Failed-shell gallery** (reject on sight in sheet_head.png):
  rounded **petals** at the roots; **tubes/tentacles** (round-section locks); **hollow crown arches** with dark
  under-volume showing; an **exposed scalp cap** under thin locks; **equal straight curtains / ribbons** of the same
  width hanging parallel; big rear gaps showing the under-shell. Good locks are lens-shaped in section (thin edges,
  thicker spine), vary in width ~3:1 and in length, root wide and buried, layer short-over-long, and cover the scalp
  completely from every view.
- Team pilot r19 (2026-10-26): a 4th procedural attempt (12 analytic shell locks + alpha fringe, 15.5k tris, measurable
  targets met: width ratio 4.8, crown lift 21-29 mm) STILL failed the visual gate: cap/headband base, tusk-like front locks,
  slab back, exposed support. Meeting numbers does not make good hair. Next method to try: guide CURVES along the
  reference's flow (Blender hair curves / bezier guides from the brann_r19_mane_turnaround silhouette, clumped and
  interpolated), meshed into flat strand CARDS (tapered ribbons, several per lock, layered) with an alpha strand texture on
  the groom sheet, i.e. the standard game hair-card workflow. Not more analytic shells.
- Texture budget for hair: 12 lanes in a 14 %-wide strip of a 2048 atlas leaves ~24 texels per lock, too few for strand
  detail. Use a shared high-resolution strand strip (or a separate card sheet) and vary roughness per lock another way
  (vertex colour or a per-lock ORM offset).
- Hair must stand OFF the skull at the crown (a skin-tight dome reads as a cap). Avoid one straight diagonal edge from the
  crown to the ear (Seraphine's "cap pushed back"), "pumpkin" ribs (regular parallel grooves), shelf edges, and black
  wedges at junctions (soften the under-layer and AO).
- Matte-to-satin roughness variation between locks. A uniform gloss reads as plastic/wax, and the in-game rim adds a
  white cap on dark hair (use `kcaRimScale`).
- Fur: a continuous pelt volume first, then layered, tapered, directional tufts lying DOWN and back with irregular
  feathered edges and shaded roots. No spikes, no rows of identical pellets, no gaps showing skin. Check it in SIDE view:
  the belt-scroll camera sees characters side-on most of the time.
- Braids: enough segments to be round, a smooth cuff sitting ON the braid, no arm weights on hair, and spring limits per
  character (`springs: { hairLimit }` in profiles.js). Seraphine's braid once followed her arm.

## Faces
- Judge faces at three distances: stage camera (big shapes), select/intro (mid), and the 2× head sheet.
- Heroic male (Brann/Gorrim): heavy brow, deep-set shadowed eyes (not bulging), strong straight nose, square jaw, full
  (not gaunt) cheeks, solid painted brows. Heroine (Seraphine): larger slightly tilted eyes with a lid/lash line and a
  catchlight, defined cheekbone, narrower jaw/chin, refined nose with no dark nostril smudge, shaped lips.
- Faces get ≥ 1.75-3× texel density (face chart). Scars and war paint are painted with soft, slightly broken edges, not
  dark grooves or flat plaster stripes.
- Bugs we hit: `Sculpt.add(..., mat=None)` keeps the previous material winner (goggle eyes: lids rendered as sclera →
  pass `mat="skin"`). A k=0 SDF op's bounding box edge prints a constant-depth crease under later smooth blends (grow
  the op box; see memory note "SDF op-box pitfall"). Voxel-thin features (0.5 mm capsules) print as notches.

## Body, gear, silhouette
- Big readable shapes first: belt-scroll sprites live on silhouette and value. Ogre Brutes were a "headless heap of brown
  leather" because a deep hunch sank the head below the shoulders and gear covered the skin. The fix was head forward,
  lots of bare skin, gear as accents.
- ≥ 4 greyscale value groups (ART_PIPELINE §4.1). Brann r1 failed as "one tan value".
- No carved slit shading (lats/ribs), no stretched tartan, and no skin showing through gaps when walking.
- Hands with real fingers on the grip (the Brutes' "fingerless stubs" were a standing note).
- Owner identity rules win over references. The owner rejected a bearded Brann although the concept sheet had a beard.

## Skinning and deformation
- Per-part bone sets with local masks, anatomical neighbours only (`skin.restrict_adjacent`), legs separated at the
  knees, crotch → hips, kilt hem blended to the thighs, kilt chains blended across neighbours (`kilt_angular_blend`).
  `__KCA.debug.skinCheck()` must be 0 stretched triangles over the gameplay clips (ART_PIPELINE §6).
- New volumes (pauldrons, manes, bellies) must clear the arms through idle/walk/run/attacks: check the sword carry and the run.

## Rendering in the game vs Blender
- Blender sheets are a first look. The game uses AgX tonemapping (desaturates, compresses highlights), a directional rim
  light (characterLook.js; pale fringes on dark edges), a stage grade and fog. Always confirm in the engine at the stage
  camera, select screen and Duel.
- Pale silhouette fringe / white specks = rim light and/or UV padding and mip bleed. Scale the rim per material
  (`kcaRimScale`) and dilate the bake.

## Process
- One release bake per round. Iterate with previews and fast builds. Don't spend a session on clay previews without
  shipping (Terra r17 session 1 shipped nothing).
- If two builders fail the same way, change the METHOD, not just the parameters (SDF → cards).
- Spend the 75k budget where it shows. More triangles cost skinning and shadow time (Brutes at 60k each moved the
  stage-1 2P boss from 10.6 to 11.8 ms on the 1650 Ti estimate).
