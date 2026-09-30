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
- r3.3 (09-28 resume #2): BOTH releases finished — cluckhorn 07:02 (fast:false, 2048, 25.0k tris, body 1 comp 0 boundary,
  stretch pose1 13 edges), emberdrake 07:42 (23.9k tris, 4.03MB). No Blender running. Next: close stills + ride capture.
- r3.4: ROOT CAUSE of pale-blue flank "discs" on cluckhorn = baked NORMAL map texels with z<0 (Cycles cage hit backs
  of flat HI feathers; 94k texels cluckhorn, 15k emberdrake, 10k cinderwyrm). Not albedo/metal/env/post (all A/B'd).
  New blender/build_mount_fixnormals.py (system python) clamps normals to front-facing, rewrites PNG + patches the
  embedded webp in the GLB; build_mount_bake.py runs it automatically after export. Applied to all 3 GLBs
  (backups in scratchpad). Close shot clean: progress/shots/mounts/r3/cl_close_nfix2/shot.png. Next: emberdrake still, rides.
- r3.5: emberdrake belly read as torn grey paper (hard per-vertex paint_mat edge). Fix: BELLY regions -> soft noisy
  blend in p_scale (belly_w), warm cream belly palette (214,198,146). FAST log blender/out/em_r3b_fast.log, then release
  em_r3b_rel.log. Pre-change GLB+tex (with normal fix) backup: scratchpad em_r3fix/.
- r3.6: FAST b: soft blend OK, but thin plate slabs voxelise to torn edges -> plates thicker (0.022) + sunk + blend 0.026; FAST em_r3c_fast.log
- r3.7: FAST c good (rounded plates, soft blend; shot r3/em_fast_c). Softer belly cavity dark (0.35). RELEASE em_r3c_rel.log
- r3.8 SHIPPED for review: emberdrake release (23.9k tris, 3.95MB, 2759s, soft cream belly + rounded plates, normals fixed).
  Stills: r3/cl_close_nfix2/shot.png, r3/em_final/shot.png, contact r3/contact.jpg. Rides: r3/ride_cluckhorn, r3/ride_emberdrake
  (0 errors, mount/knockoff OK). Cinderwyrm GLB = r2 geometry + normal fix only (rebuild with DRAKE=cinderwyrm to get r3 belly).
  Remaining weakness: cluckhorn neck hackle still reads a bit clay/drippy; club carries cream feathers.

## ROUND 4 (critic r3 6.0: breath = soft orange smear) — CODE ONLY, no Blender
- r4.1 DONE. New effect files (registered, ENGINE_API §8): src/vfx/effects/mount_fire.js (breath / breath_start /
  breath_end / ball / ball_burst / hit-route) + src/vfx/effects/mount_whip.js (sweep / hit-route). breath.js now only
  drives them; chargeTick() = cinderwyrm fireball gather.
- BREATH body = FlameCone mesh (makeFlameCone in mount_fire.js): unit open tube shaped in the vertex shader (jaws r0.07
  → reach r0.72, licking wobble, heat lift), fragment = 2 flow-stretched fbm layers eroding edges/far end into tongues,
  view-facing heat → ramp soot/red/orange/yellow/white, premultiplied 'over' (occ 0.9 cool → 0.3 hot) so it stays
  orange on pale ground. One per beast, added under m.body at create so stage prewarm links it; hides itself after
  first draw (uK=0) and reparents into vfx.group on the first breath; an emitter hides it 2 ticks after the last breath.
  Cone runs mouth → (m.pos.x + f*3.85, y+0.95) = exact hitbox reach. Layers on top: jaw orb + throat glow, 1 billow/tick,
  tongues every other tick, ground fire licks + plane glow, embers/sparks, dark smoke, light pulse; breath_start = scorch
  disc (shapeLit) + burning dustring rim + faint crack; hits route spark 'mount_fire' (hit_spark + flames on the foe).
- LESSONS: shape-pool 'flame'/'orb' quads alone always read as a soft cream blob (additive + AgX); a mesh with
  eroded noise + over-blending was what gave a real silhouette. Keep tongue shapes sparse (they read as cardboard).
- Fireball: warm small core mesh + churning orb + trailing flame tongue + 2 wake puffs/tick + smoke + light; burst =
  comic burst, 4 expanding orbs, 7 radial tongues, ground fire + scorch, ring, sparks, embers, smoke.
- Tail whip: hidden bar on tail_6 (grip at tail_4, tip 0.55 m past club, metre-scaled holder) = proxy actor 'weapon' for
  vfx.trails ribbon (WHIP_TRAIL style); sweep accents (air lines, flecks, ground dust); hit spark 'mount_whip' (big
  comic burst, star, speed lines, dust ring, chips). Anim: club now MID-SWEEP at the first active frame (30 m/s at hit).
- Perf (dev probe during breath): +5 draw calls, ~65 live shapes, ~140 particles, tris +1.2k; overdraw lower than r3's
  96 soft 0.6-1 m particles. Verify: tools/scenarios/mounts_fx.mjs (FX_DX, FX_FRAMES, FX_STEP).
- Shots: progress/shots/mounts/r4/contact_fx.png (breath x2, whip x2, fireball flight + burst — fireball shot is BEFORE
  the wake/core retune), clips r4/clip_{emberdrake,cinderwyrm,cluckhorn}/clip.mp4. Not re-viewed after the fireball
  retune (image budget) — next round: look at clip_cinderwyrm + whip ribbon visibility at 60 Hz.

## ROUND 5 (critic r4 6.25: fireball = flat cream disc + smoke sausage) — CODE ONLY
- r5.1 DONE. FireballMesh (mount_fire.js makeFireballMesh / fireballAttach / fireballTick / fireballHide): cone-style
  tube shaped in the vertex shader as a COMET (closed hemispherical head R 0.38, 2.5 m licking/wobbling tail lifting
  with heat; rings bunched at the head), fragment = FlameCone fbm erosion + f^3 heat ramp (white-hot core → orange →
  dark-red smouldering rim → soot), premultiplied over. uB blends it into the IMPACT: lumpy sphere 0.38 → 1.25 m that
  starts white-hot and erodes/cools into a dark smoke ball in 0.62 s (vfx.emitter, token guards reuse).
  One mesh per Cinderwyrm (m.fireMesh, under m.body for prewarm; one-in-flight rule unchanged); the Fireball actor
  parents it to its view (interpolated) and hands it to ball_burst. Flight extras: thin heat halo, warm floor glow
  plane, sparse tail tongues every 3 ticks, embers, thin dark smoke thread, light. Burst: core flash, 5 orange tongues,
  sparks, embers, dark smoke column, ground fire, scorch + crack + floor glow, cameraRig.shake(0.18). Pale comic
  impactBurst + ground ring removed (fallback only when no mesh). Fireball hit passes point = fireball pos (the hit
  spark used to land halfway between the RIDER and the foe = a stray burst mid-screen).
- mounts_fx.mjs: FX_SKIP env (ms after the press). Shots r5/fx_cw4 (sheet, clip, m.png flight, m2.png impact),
  ride r5/ride_cinderwyrm (0 errors). No perfbench run (cost ≈ 1 draw / ~1k tris, front-face single layer; fewer quads).

## ROUND 6 (critic r5 7.08: fireball IMPACT = opaque posterized sphere hiding the foe) — CODE ONLY
- r6.1 DONE. Impact is now LAYERS (ballBurst in mount_fire.js); the old lumpy sphere (comet uB morph) is gone.
  New private helper src/vfx/effects/_mount_fireball.js (comet + BLAST; mount_fire.js re-exports makeFireballMesh/attach/tick/hide).
  * BLAST = second ShaderMaterial mesh (child of the comet mesh so stage prewarm links both programs; handed to vfx.group on impact,
    parked back under the comet after): 56x34 sphere shell whose vertices are pushed out into sparse TONGUES (vertex noise, reach 0.5 m,
    lifting with heat), DoubleSide, premultiplied over. Fragment = FlameCone-style flow-stretched fbm erosion (tall/narrow, scrolling up),
    SEE-THROUGH MIDDLE (uCentre 0.34 -> 0.18; alpha grows toward the silhouette), erosion front sweeps in with age (breaks into separate
    tongues, tips last), young = evenly white-hot near-additive, ages into streaky orange/red with soot darkening. 0.55 s, r 0.26 -> 0.58 m.
  * COLOUR RAMP: piecewise mix() ramp replaced by a smooth analytic ramp (r = 1-exp(-4.4h), g = h^1.85, b = 0.9 h^4.3: C1, no Mach bands)
    + interleaved-gradient-noise dither on heat (comet + blast). Verified at full-res crop: no contour bands.
  * Comet at impact: flares + collapses in 0.1 s (uK, uLen shrink) instead of morphing; parked back under the beast afterwards
    (also on expiry: fireballHide parks it BEFORE the projectile's view is discarded).
  * Other layers: white-hot core flash 0.085 s (coreGlow), 5 small fire billows thrown outward (orb, occ 0.3), sparks + 16 embers,
    5 thin warm-lit smoke puffs (alpha 0.3, delayed 0.1 s, rise + thin), 5 small ground licks, scorch disc + burning-rim dustring + crack,
    floor glow, warm light at floor level (0.45 s), shake 0.18. The generic hit_spark(fire) comic spikes are skipped for moveId
    'beast_fireball' (hitLicks) - the yellow spikes above the blast were that, not the blast.
  * Blast centre = ball pos lerped 55 % toward the struck foe's chest (Fireball.burst(t) passes `target`; breath.js).
- Overdraw (tools/perfbench.page.js odOnce/odByMat injected by mounts_impact.mjs IM_OD=1, 1600x900, showcase ride): frame mean 2.38 ->
  2.46, transparent 0.81 -> 0.90, p95 6 -> 7; mount_fireblast alone: screen mean 0.03, max 6 layers. +1 draw call (was 1 comet mesh).
- Tools: tools/scenarios/mounts_impact.mjs = cropped strip around the first foe (IM_STATIC=1 spawns ball_burst on a standing foe to
  judge visibility; IM_OD=1 overdraw; IM_KEEP=1 keeps crops; IM_DX/IM_SKIP/IM_STEP/IM_FRAMES/IM_W/IM_H).
- Shots: progress/shots/mounts/r6/{st1 (static, foe stays visible), imp2, imp3, flt3, fx3, ride_cinderwyrm}.
