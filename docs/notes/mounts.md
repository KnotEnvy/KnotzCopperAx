# Mounts (Bizarrians) — builder notes (wave B, item `mounts`)

## Plan / design decisions (checkpoint 0)
- RIDER = physics body. While seated, the rider (hero or enemy) keeps its own physics/camera/bounds; the beast copies
  the rider's pos/prevPos/facing every tick (MountSystem.update, order 25, after world). Rider's `body` is offset to the
  beast's `saddle` world point in MountSystem.render (after world render), so clips `ride_idle/ride_attack` sit on it.
- No shared-file edits needed for riding: `src/mounts/riding.js` adopts a rider per INSTANCE (wraps play/startMove/
  fsm.go/attackWith, swaps `stats`/`moves`/`hurt` refs, restores on dismount) and defines states `mountUp`.
- Knock-off rules live in a `combat.preHitHooks` hook (MountSystem): enemy riders fall off on ANY hit; hero riders only on
  big hits (knockdown/launch/heavy/`hit.dismount`/lethal/beast HP 0); small hits are soaked (beast takes `def.soak`).
- Beast attacks are MoveDefs injected into the rider's move table as `beast_<id>`; hitboxes relative to the rider's feet.
- Free beasts: neutral, `hittableByAll`, wander; heavy hit → flee off-screen; leave after `leaveTicks` unridden once lost.
- Beasts removed on STAGE_START/STAGE_CLEAR.

## Status
(see checkpoints below)

## Checkpoint 1 (riding core written)
Files: src/mounts/{Mount,MountSystem,riding,beastRig,proc,drake,breath,hud}.js, types/{cluckhorn,emberdrake,cinderwyrm,tusker}.js,
src/showcase/kinds/mount.js (turntable/attack demo + `scene=ride` sandbox), tools/scenarios/mounts.mjs.
- Private vite: `vite.mounts.config.mjs` port **5139** (5163 belongs to the UI agent!). Restart script: $TEMP/claude_mounts_restart.sh
  (kills only node procs whose cmdline has vite.mounts.config). Registry globs need a restart when a NEW type file appears.
- Showcase: first ~0.5 s the rider clip is still baking (standing pose) — use --warm 1500 for stills.
- Verified: seated ride_idle pose works (hips 0.1 above saddle socket). Procedural fallbacks look toy-like -> Blender GLBs next.

## Checkpoint 2 (gameplay verified in-game) — progress/shots/mounts/r1/ride/{contact.png,clip.mp4,mounts.json}
- scene=ride + tools/scenarios/mounts.mjs: rider knocked off ✔, hero mounts (Jump) ✔, tail whip hits marauder ✔,
  marauder jump_slash knocks mounted hero off (AI rule) ✔, big hit knocks off ✔, 0 page/console errors.
- Events: EV summaries → use e.summary.* in scenarios.
- Next: Blender GLBs (cluckhorn, emberdrake), CHANGELOG_SHARED entry, ENGINE_API §11 update.

## Checkpoint 3 (cluckhorn GLB)
- blender/build_mount_kit.py (shared: armature, SDF body skin w/ overrides, rigid parts, vertex-colour paint, export,
  stretch_check with bone-pair report) + blender/build_mount_cluckhorn.py -> public/assets/models/mount_cluckhorn.glb
  (~26k tris incl. parts; FAST build 7 s). Engine loads it (label shows 'glb'), rider seats on socket_saddle.
- stretch_check extreme test poses still report ~100 edges (thigh 40/-50/60, tail 4x30deg) around rump/flank —
  real anim uses smaller angles; looked clean in-engine walk + whip. Overrides: rump/flank/plume -> hips.
- NEVER sed -i / python-write files I own: the harness echoes the whole file (token burn). Use Edit.

## Checkpoint 4 (all beasts GLB + rules verified)
- GLBs (release H=0.016): mount_cluckhorn 24.9k tris/28 bones, mount_emberdrake 24.8k/45, mount_cinderwyrm 24.8k/45
  (DRAKE=cinderwyrm env on build_mount_emberdrake.py: red palette + forward/nose horns). Tusker = procedural placeholder.
- tools/scenarios/mounts_rules.mjs on emberdrake + cinderwyrm: breath multi-hits 2 foes x4, fireball gate -> bite,
  back_attack routed to beast move, Dodge+Jump dismount, Jump remount, Magic hops off + casts, knight refuses to ride,
  riderless beast flees + removed, stageClear clears beasts, 0 errors. Results: progress/shots/mounts/r2/rules_*/rules.json
- Breath VFX retuned (orange cone, no white beam). Showcase rider only swings for anim 'ride_attack' moves.

## Checkpoint 5 (shipped for review)
- Final captures: progress/shots/mounts/final/{contact.jpg, ride_cluckhorn/{clip.mp4,mounts.json}, ride_emberdrake/...}.
- Private vite stopped. Known gaps: tusker placeholder visual; cluckhorn stretch_check reports ~130 edges in EXTREME
  test poses (rump/flank) — clean in real anim; no beast SFX (reuses whoosh/magic_fire); HUD badge unstyled by UI agent.

## ROUND 2 (critic r1 4.83: drake primitive soup) — checkpoint r2.0
- Plan: GA-faithful BIPED blue dragon (theropod stance, raised clawed arms, webbed head frills, no wings — ref
  ga-art_bizarrians-official.png), full baked pipeline. New blender/build_mount_bake.py (bake_build: SDF hi/lo, SDF skin
  or rigid, smart UV, 2048 atlas, Cycles bake, composite -> public/assets/textures/<asset>_*.png; monkeypatches
  lib/shaders._micro with 'scales'/'plate'/'feather' recipes at runtime — no lib edits).
- drake.js animateDrake needs a biped gait branch when rig.source==='glb' (GLB joints differ from the quad fallback).
- r2.1: build_mount_emberdrake.py rewritten (biped, 12 jobs, ~24k tris). FAST bake 730 s OK (geom QA clean, stretch
  pose1 19 edges). In-engine close still good (frill, teeth, saddle+gold rim, collar). Fixes applied: continuous belly
  strip (paint_mat), flatter plates, spade tail, eyes pushed out of lids, stronger albedo breakup. drake.js: biped gait
  branch (rig.source==='glb'). Release build log: blender/out/em_rel.log. NEXT: cinderwyrm (DRAKE=cinderwyrm), cluckhorn.
- r2.2: cluckhorn rewritten to baked pipeline (layered feather ellipsoids ~300, tail scutes, club plates, bridle, spiked collar). Clay preview OK after fixes; release log blender/out/cl_rel.log.
- r2.3: emberdrake release #1 done (23.9k tris, 4.1MB, 3030 s!). Eye fix (protruding) + wider stirrup leathers -> rebuilding em_rel2.log + cinderwyrm cw_rel.log concurrently with cluckhorn (cl_rel.log; its Snapshot saddle took 1750 s).
- r2.4: in-game ride emberdrake (release #1): progress/shots/mounts/r2/ride_emberdrake (0 errors, rider seated, knockoff/mount/hits OK; stillMountedAfterAttacks=false = AI knocked hero off).
- r2.5: cluckhorn release #1 (24.0k tris, 6478 s) close shot: blanket fragmented over feathers, coin-like feathers. Fixed: tack conforms to BASE snapshot (pre-feather), no feathers under blanket/breast, longer flatter feathers, denser neck ruff, wider lid slit -> cl_rel2.log
- r2.6: emberdrake FINAL (eyes visible, 23.9k tris, 4.05MB). Shots: progress/shots/mounts/r2/em_final/shot.png, em_vs_ref.jpg. Waiting: cw_rel.log, cl_rel2.log.
- r2.7: cinderwyrm rebuilt (23.95k). mounts_rules pass on emberdrake+cinderwyrm (progress/shots/mounts/r2/rules_*).
- r2.8: cluckhorn rel2 good (smooth blanket, layered feathers, ruff). Rump sickle plume = jagged shards -> removed, rebuilding cl_rel3.log. ride_cluckhorn capture OK (0 errors).
- r2.9 SHIPPED for review: contact progress/shots/mounts/r2/contact.jpg; vite 5139 stopped. Known: cluckhorn small jagged feather shards at rear edge of blanket; belly plates read as bold bands; stretch_check extreme poses cluckhorn ~100 edges (long decimated edges under blanket).

## ROUND 3 (critic r2 5.17: cluckhorn plumage = torn cardboard, pinhole eye)
- r3.0: build_mount_bake.py: job key `S_lo` (LO game mesh + skin from a smoother sculpt; HI `S` carries detail -> bake).
  Cluckhorn body: LO = smooth body + THICK feather-group masses (neck mantle, 4 tiers hackle lobes, rump coverts, wing
  coverts); HI = LO + ~500 fine feathers (ray_out on LO) -> normal/albedo only. Hero cards = separate closed rigid jobs
  on hips: `wings` (5 primaries/side + rachis) and `plume` (5 rooster sickles). Eye: open lid slit (old orbit bulge
  covered the eyeball = pinhole), eyeball r=0.046, iris/limbal ring/pupil/catchlight painter, soft red face skin in
  p_feather (distance to eyes). Clay preview: progress/shots/mounts/r3/cluckhorn_clay.png (hackle lobes were drippy ->
  thinner/more lobes). Emberdrake: flatter overlapping belly plates + desaturated pale belly (was mint accordion rings).
- FAST log blender/out/cl_r3_fast.log; r2 GLB backup $TEMP/mount_cluckhorn_r2.glb.
- r3.1: FAST cluckhorn OK: body_lo 1 component, 0 boundary/nonmanifold; stretch pose1 4 edges (was ~100), 25.0k tris;
  eye reads (amber iris/pupil/red face). Bake misses (grey-violet blotches) where HI feathers > cage -> body ext
  (0.045, 0.09); feathers over down region -> mat down (no brown splats on cream); plume bronze-brown not green.
  Shot progress/shots/mounts/r3/cl_fast_close/shot.png. RELEASE running: blender/out/cl_r3_rel.log;
  emberdrake release (belly) blender/out/em_r3_rel.log (r2 GLB backup $TEMP/mount_emberdrake_r2.glb).
- r3.2 (post-crash resume 09-28): the 23:17 cluckhorn GLB was the FAST build (1K atlas, report fast:true) — r3.1 fixes
  (body ext, down mat, bronze plume) were saved 23:19 but release never ran. Release relaunched via
  tools/blender-run.mjs -> blender/out/cl_r3_rel.log (wrapper win-pid 17472, blender 30832). Emberdrake release queued after it
  (blender/out/em_r3_rel.log). ONE build at a time.
