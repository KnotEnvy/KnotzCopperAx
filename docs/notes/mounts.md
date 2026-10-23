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

## Wave C1 r7 — baseline reproduced (code only)
- Fresh static `mounts_impact.mjs` reproduces faceted translucent peach petals around the standing foe. Evidence: `progress/shots/mounts/r7/before/strip.png` and `imp_00..15.png`.
- Overdraw before/peak: mean 2.38 → 2.45, transparent 0.81 → 0.88, p95 6 → 6; old shell itself mean 0.05 / max 10. RTX 5070, 0 page/console errors.
- Replace displaced sphere with a single draw of soft, alpha-eroded flame billows, chest-centred brief yellow-white flash. No mount gameplay changes.
- Implementation milestone: sphere shell replaced by 9 instanced billboards in one draw (18 triangles), depth-tested, premultiplied over. Soft eroded opacity reaches zero before quad boundaries. Eight expanding billows leave a chest opening; one small yellow-white ignition fades in ~65 ms. Life 0.44 s, smoke placed behind the victim. Centre uses struck chest position rather than halfway to projectile. No gameplay/source outside VFX changed.
- Final refinement: eroded billows use irregular angles/sizes and denser saturated orange (less milky additive overlap). A cosmetic actor lookup from the supplied chest snapshot lets the 0.44 s blast follow the victim's actual `chest` bone through launch/knockdown; fallback follows actor position. No damage, hitbox, launch or mount control data changed.
- Close verification: `r7/chest-final/strip.png` covers flight → yellow-white chest ignition → soft billows wrapping the knockback pose → smoke. `imp_03.png` / `imp_08.png` show ignition and readable victim. `r7/static-final/imp_00.png` core peak RGB **255,255,230**, still limited to a small contact area. No facet silhouette; victim visible through the open middle.
- Final static overdraw: 2.38 → **2.43** mean (T 0.81 → 0.86), p95 stays **6**; old shell peak was 2.45 / T 0.88. Single instanced blast draw = 18 triangles, old shell 3696 triangles; no extra blast draw calls.
- GPU: perfbench kit static impact probe (12 clean timer samples per state, RTX 5070, converted calibration) **5.51 → 5.53 ms ≈1650 Ti**. Evidence `r7/perf-static-final/impact-perf.json` + driver. Production perfbench A/B with forced impact: stage-1 combat **7.95 → 7.95 ms**, ratio 0.991 [0.984,1.028]; boss **8.91 → 8.91 ms**, ratio 1.003 [0.992,1.061], 0 new programs. Full stage-3 candidate combat/boss 9.29/9.67 ms, but baseline/candidate actor census diverged (boss +21 draws / +109k triangles), so its A/B ratio cannot isolate this VFX cost. Driver is copied beside `r7/perf-impact/summary.md`.
- Showcase sheet `r7/showcase-final/sheet.png` uses 36 × 50 ms. Real stage-1 mounted combat `r7/brawl/clip.mp4` and projectile-flight brawl `r7/fireball-brawl/clip.mp4` use 60 × 33 ms; clipcheck both 0 freeze/spike/flash/blank, RTX 5070 and 0 page/console/game errors. The controlled close-up remains the authoritative blast readability view.
- Final bone attachment is translation-only and lives entirely in VFX. The chest close-up (`chest-final`) confirms the blast follows the tilted torso rather than actor-origin height. Production build and syntax/whitespace checks pass; Trails.js was not edited by this team.
- Live-stage impact confirmed in `r7/fireball-contact-brawl/contact.png`: Seraphine fights the crowd beside Brann's Cinderwyrm while the struck marauder remains readable inside the orange blast. Harness keeps one marauder in the firing lane and detaches only Brann's bot so Light fires instead of an AI dash ram; other fighters stay live. Uses the unchanged game input/combat/projectile path.
- Final contact brawl: 60 × 33 ms, actual `beast_fireball` hit recorded, no page/console/game errors, RTX 5070. `clipcheck` **0 freeze / 0 spike / 0 flash / 0 blank**. Best clip `r7/fireball-contact-brawl/clip.mp4`; best gameplay still `contact.png`. Ready for critic round 7.

## Wave C1 r8 — implementation checkpoint
- Fixes the r7 board's missed/dim ignition: core draws LAST in the single instanced blast draw, is pure additive,
  hot for ~92 ms and fades by 150 ms. Front billows sit 0.68 m in front of the chest in view space, rear billows
  0.48 m behind; directional pressure adds 0.48 m along the ball's travel. Quad coverage has radial zero falloff.
- Removed Cinderwyrm-only axial wake/ground/hit flame scraps. Emberdrake breath and shared hit files untouched.
- Reused the capped pooled warm light at the actual chest + 0.6 m toward the camera, instead of below the feet.
- `r8/static-first/strip.png` viewed: first three 33 ms samples have a pale-yellow core, visible warm victim,
  followed by open orange billows. Real contact capture/ride clip and GPU verification in progress.
- New reproducible `tools/scenarios/mounts_contact.mjs` detects the REAL `beast_fireball` hit at 60 Hz, then saves
  offsets **0,33,66,100,133 ms** and a tracking **2× chest crop** for each. It writes the exact observed blast age,
  sim tick, URL and press-to-hit delay into `contact.json`. Do not use the old default 800 ms blind skip.
- Real-contact verification `r8/contact/contact-strip-2x.png`: actual hit at **500 ms after Light** (tick 36 in this
  sandbox). `0/33/66/100/133 ms` means offsets from the FIRST rendered contact frame; the first VFX update is
  already 16.667 ms old (60 Hz quantization), so recorded shader ages are 16.667/49.667/82.667/116.667/149.667 ms.
  Peak contact crop RGB **255,255,252** in the first three samples; ≥245/245/210 pixels (2× crop) 13302/13316/12263,
  dropping to 51 by the last sample. Core plus front/rear billows follow the chest through launch; no flat scraps.
- Exact command: `node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario
  tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r8/contact --warm 0 --sheet --mp4`.
  `contact.json` is authoritative for timing. Use the five named `contact_*ms.png` and `chest_*ms_2x.png` / strip,
  because capture's sheet otherwise defaults to the first 12 frames when --frames is omitted.
- Diagnostic contact clip clipcheck: freeze/flash/blank 0; 4 motion spikes at frames 29–32 coincide with contact,
  bloom, hit reaction and shake (the five viewed contact stills). The dedicated stage ride clip uses uniform 33 ms.
- FINAL static GPU probe `r8/perf-final/impact-perf.json`: **5.462 → 5.478 ms ≈1650 Ti** (12 clean samples per
  state), sampled at **66 ms** while the near-white core is active. Overdraw 2.37→2.43; transparent .81→.87;
  p95 **6→6**. Blast alone mean .03 / max 5. Still one instanced draw, 18 triangles. Corrected the copied driver's
  stale `impact_132ms` label to the actual 66 ms (IM_ODAT=1, step33); numeric measurements unchanged.
- FINAL real co-op ride evidence `r8/ride/{contact.png,sheet.png,clip.mp4}` viewed: Brann rides, Seraphine fights,
  fireball contacts a live marauder in the crowd with a clear white-yellow core. **45 contiguous ×33 ms frames**
  recovered from the requested --sheet --mp4 run after screenshot 45 timed out under shared GPU/context pressure.
  Original failed `report.json` retained; `recovery.json` explains the completed frame range. Re-encoded only valid
  completed frames; **clipcheck 0 freeze / 0 spike / 0 flash / 0 blank**. No console/game errors were reported.
- A separate exact-contact diagnostic clip is complete (`r8/contact/clip.mp4`): 0 freeze/flash/blank, four motion
  spikes at contact (viewed above); it uses 60 Hz hit detection followed by requested offsets, so the uniform
  33 ms in-game ride clip is the authoritative motion example. No mount gameplay, Trails or hit_* files edited.

## Wave C1 r9 — projectile/contact and breakup checkpoint
- Removed the deliberate 100 ms surviving comet handoff. `fireballExplode` calls `fireballHide` immediately and
  zeros comet opacity, retiring head + tail before contact renders. No projectile collision/gameplay changes.
- Blast stays one instanced draw / 18 triangles: irregular radial lobes accelerate outward along the incoming
  direction, turn and rise, erode at different rates, and cool into soot. Turbulence uses render age so combat
  hitstop cannot freeze the flame texture. Smaller additive chest ignition preserves the white-hot contact.
- `mounts_contact.mjs` now records **0..264 ms every 33 ms**, shell visibility/live/opacity on every sample, and
  asserts all three stay false/false/zero. Its viewed first strip confirms the projectile has vanished and lobes
  move outward; final colour refinement/captures/perf pending. First capture RTX5070, no errors.
- Emberdrake ground/edge axial cards replaced by small rolling soft billows; cone silhouette now fades by facing.
- Optional upright→snap victim reaction belongs to actor hitstop/animation (7-tick mount hitstop), not FX timing;
  posted to Combat. Cluckhorn club-head contact arc requested through coordination (outside this round's files).
- FINAL contact evidence: `progress/shots/mounts/r9/contact-final/contact-strip-2x.png` viewed at 2×. Nine samples
  from 0..264 ms, every 33 ms: shell **visible=false / live=false / opacity=0 in all nine**, including 0/33/66.
  Contact occurs 500 ms after Light; shader age at first rendered contact = 16.667 ms. Compact white core lights
  the victim, lobes rush outward, erode at different rates and darken by 198–264 ms. No rectangular quad boundary.
- Diagnostic MP4: 70 frames, clipcheck **0 freeze / 0 flash / 0 blank**; four contact-motion spikes at frames29–32
  are the viewed explosion/hit/shake sequence. This diagnostic records hit search at 60 Hz then 33 ms offsets.
- Official perfbench timer/calibration kit, static chest impact at 66 ms: **5.584 → 5.547 ms ≈1650 Ti**, 12 clean
  samples each (12/13 attempts). Overdraw **2.97→3.01**, transparent1.41→1.44, p95 **8→8**. Current stage-1 fire/
  fog layers dominate baseline overdraw (the prior wave had a different stage tree); impact draw remains18tris.
- Exact final capture: `node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride'
  --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r9/contact-final --warm 0 --sheet
  --frames 72 --every 6 --mp4`; then `node tools/clipcheck.mjs progress/shots/mounts/r9/contact-final`.
- Exact impact perf: `IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 node tools/capture.mjs --url
  '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs
  --out progress/shots/mounts/r9/perf-static --warm 0 --sheet`.
- FINAL Emberdrake secondary (`r9/emberdrake-final/{breath.png,sheet.png}` viewed): removed axial ground AND
  victim-hit cards, replaced with rolling billows, widened cone alpha/edge erosion. Two live foes take breath
  hits; no errors. Perfbench kit: **5.584→5.748 ms ≈1650 Ti**,12 clean each, calls112→121, overdraw2.97→3.23,
  p958→9 (before→active attack; not a source A/B). No MP4 generated for this still/sheet-only run.
- Final source syntax/whitespace and production build pass. Every owned capture/perf process has exited.
  Remaining secondary: Cluckhorn club-head flash/arc outside this round's file ownership; posted to coordination.

QA commands (single lines, run from project root; shared server5190 only):
```bash
node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r9/contact-final --warm 0 --sheet --frames 72 --every 6 --mp4
node tools/clipcheck.mjs progress/shots/mounts/r9/contact-final
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r9/perf-static --warm 0 --sheet
FX_FRAMES=18 node tools/capture.mjs --url '/?mode=showcase&what=mount&id=emberdrake&scene=ride' --scenario tools/scenarios/mounts_breath_perf.mjs --out progress/shots/mounts/r9/emberdrake-final --warm 0 --sheet --frames 18 --every 2
```

## Wave C1 r10 — directional combustion, final evidence

Read both r9 seats and viewed `progress/qa/board-c1/mounts-r9/seat-opus/native_1.5x_0_66_132_198.png`. The salmon lobes were nearly uniform and made a flower around a persistent round glow. Immediate projectile retirement remains intact.

Changes:
- One instanced blast draw / nine quads / 18 triangles retained. Eight unequal jets favour the incoming direction and rise; all combustion is behind the torso. Only the first sharp flash is on the near side.
- Flame masks have advected S-curves, coarse/fine breakup, forks and internal holes. Local heat spans additive white-yellow roots, orange fronts and occluding deep-red skins. Render age continues turbulence/cooling through hitstop.
- Ignition is an unequal six-ray flash: full until24 ms, gone by34 ms. The next33 ms strip sample has flames with no round core sprite.
- Cooling begins around62 ms, completes around158 ms (small per-jet lifetime variation). Dark grey-brown billows replace the tongues and rise above the foe. Five pooled trailing soot puffs begin65–137 ms;54 pooled sparks/embers replace28. No new textures or materials, and no added blast draws.
- `mounts_contact.mjs` exports the nine samples0..264 ms /33 ms, a 768×7202× crop per sample, `contact-strip-2x.png`, `peak_contact.png`, `chest-2x.png`, and exactly72 diagnostic video frames. `MC_PROBE=1` compares normal renders with only the private blast hidden at33/66/132/198 ms. `MC_STAGE=1` captures the actual stage, waits3.6 s for the native3.2 s title to expire, stages the mounted hero/one target, then fires through native input/collision; other stage actors remain active and HUD is retained.

Viewed honestly: the first draft was too ribbon-like. Final `contact-v2/contact-strip-2x.png`, `chest_066ms_2x.png` and peak still show broader curling tongues with broken interiors, white-yellow roots, orange fronts and dark-red edges. The torso and arm pose remain visible; smoke dominates132 ms and is clearly dark above the recoiling foe165–264 ms. The smoke is deliberately dense, and the brightest roots merge locally through bloom at peak. `contact-spikes.png` was viewed: frames28–33 show approach, sharp flash, flames and cooling; no surviving second projectile. The video is a mixed-step diagnostic:60Hz contact search followed by33 ms contact/recovery frames, encoded at33 ms/frame.

Results (RTX5070; no software renderer, no page/console errors):

| Check | Before / control | Final | Evidence / qualification |
|---|---:|---:|---|
| Static impact66 ms, ≈1650Ti GPU | 5.787 ms | 5.730 ms | 12 clean samples each; no-impact controls5.824→5.822 ms |
| Static impact calls / triangles | 120 /567538 | 121 /567592 | Whole scene; blast stays1 draw/18tris |
| Impact overdraw mean /p95 | 3.01 /8 | 3.03 /8 | Transparent mean1.43→1.45 |
| Official stage1combat1080p High | — | 7.85 ms ≈1650Ti | 12 clean/13attempts;159calls,652 ktris,0 new programs |
| Official shared scene limits | — | passPx8.94; CPUmax133 ms | Existing shared renderer/content concerns; no exclusive bench |
| Projectile visible /live /opacity | r9 fixed | false /false /0 | All nine samples in showcase and stage |
| Flame-area luma33 ms, min→max | — | 12.37→253.70 /255 | Normal-vs-hidden private-blast difference mask, including bloom |
| Flame-area luma66 ms, min→max | — | 12.16→254.13 /255 | 2671 near-white pixels,7245 darkening pixels |
| Smoke-area mean /ground132 ms | — | 51.05 /77.83 | 98.9% of affected pixels darken background |
| Smoke-area mean /ground198 ms | — | 47.20 /73.60 | **35.9% below ground**;98.7% darkening;0 near-white pixels |
| Showcase contact MP4 | — | 72 frames;0 freeze/0 flash/0 blank | Four hit/shake spikes29–32 viewed in contact-spikes.png |
| Native stage ride MP4 | — | 72 frames; 0 freeze/0 flash/0 blank | Three hit-motion spikes29–31 viewed; mount/retirement checks pass all 9 samples |
| Syntax /production build /whitespace | — | PASS | Build309modules,2.17 s; output/tmp/kca-mounts-r10-build |

Exact commands used from project root (absolute Node avoids fnm shell-hook failures):

```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status building --iter 10
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r10/perf-before --warm 0 --sheet
MC_PROBE=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r10/contact-v2 --warm 0 --sheet --frames 72 --every 6 --mp4
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r10/contact-v2
ffmpeg -y -loglevel error -i progress/shots/mounts/r10/contact-v2/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r10/contact-v2/contact-spikes.png
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r10/perf-after --warm 0 --sheet
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/perfbench.mjs --dev --stages 1 --phases combat --quality high --samples 12 --no-alloc --no-prio --out progress/shots/mounts/r10/perfbench
MC_STAGE=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r10/ride-stage --warm 0 --sheet --frames 72 --every 6 --mp4
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r10/ride-stage
ffmpeg -y -loglevel error -i progress/shots/mounts/r10/ride-stage/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r10/ride-stage/contact-spikes.png
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/_mount_fireball.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/mount_fire.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check tools/scenarios/mounts_contact.mjs
/home/knotz2/.local/share/fnm/aliases/default/bin/node node_modules/vite/bin/vite.js build --outDir /tmp/kca-mounts-r10-build
git -C /home/knotz2/code/KnotzCopperAx diff --check -- src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js tools/scenarios/mounts_contact.mjs docs/notes/mounts.md
```

Interim captures: `contact-v1` was superseded visually; `ride-stage-v2` had a fading stage title (72 frames, clipcheck0 freeze/0 flash/0 blank,3 hit-motion spikes). Final board paths are `contact-v2/` and `ride-stage/`. Baseline source snapshots under `r10/baseline/` preserve the exact r9 working tree before edits. No magic/earth, mount gameplay, hit sparks/Debris, stage, UI, or Blender edits; no commits.

Final native-stage `ride-stage/peak_contact.png` and contact-spikes montage viewed: the title is gone, Brann remains mounted with HUD visible, a live stage marauder receives the directional hit, and another foe stays active beside him. No staging overlay or hidden HUD. Both final clips are 72 frames with no freezes, flashes or blank frames; native stage has three inspected hit/shake spikes. All owned capture/perf/build processes exited. Ready for blind board review; optional post-hitstop victim reaction snap still belongs to Combat/Animation.

Final progress command:
```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status critic --iter 10 --note 'C1 r10: directional curling white/orange/red combustion, sharp 34ms flash, dark rising soot/54 embers; 198ms soot36% below ground. Native stage+72f clips checked. Impact5.73ms, stage1High7.85ms ≈1650Ti; one blast draw/18tris.' --shot progress/shots/mounts/r10/contact-v2/contact-strip-2x.png --shot progress/shots/mounts/r10/contact-v2/peak_contact.png --shot progress/shots/mounts/r10/contact-v2/chest-2x.png --shot progress/shots/mounts/r10/ride-stage/peak_contact.png --clip progress/shots/mounts/r10/contact-v2/clip.mp4 --clip progress/shots/mounts/r10/ride-stage/clip.mp4
```

## Wave C1 r11 — lit, separate soot curls; torso-rooted fire and lob

Read the shared rules, latest coordination entries, r10 notes, and all three r10 seats (Astra 7.33 / Opus 6.92 / Muse 7.67). The shared largest gap was synchronized, oversized opaque soot; Muse also flagged smooth ribbons, the sparkle ignition, and detachment from the torso.

Implemented in the private mount fireball shader and `mount_fire.js`:
- Five separately curling, rising, expanding grey-brown puffs, with three-lobe advected density, translucent holes, orange underside/rim emission, and staggered 225–293 ms end times. Each puff's peak alpha is capped at 0.66 before its density/fade/fog. Smoke is emitted from a fixed world origin; shrinking flames remain attached to the moving torso through their 180–208 ms lifetime. Removed the five redundant 0.7–1.1 s pooled soot puffs.
- Eight rooted, unequal forward/up tongues with advected coarse/fine alpha erosion, internal heat variation and forks. Four-sided UV fades end before the quad boundaries, including the former horizontal clipping edge. The original normalized follow threshold `.18 * 440 ms` stopped at 79 ms; tracking now lasts 215.6 ms, covering the entire combustion phase.
- A filled white-yellow pressure core with a rounded orange shoulder and three irregular short tears replaces the regular thin six-point star. It fades at 22–34 ms; no persistent round core. Hot roots, sparks/embers, victim lighting and immediate projectile retirement remain.
- One instanced blast draw now has 14 quads / 28 triangles (five smoke, eight flames, one ignition), versus nine / 18 in r10. No new material, texture, light or render pass. Removing redundant pooled soot reduces the measured whole-scene impact by one draw.

Secondary path change: `src/mounts/breath.js` adds a 0.62 m parabolic visual lob over the unchanged horizontal flight/range, with comet pitch following the tangent and the wake following world position. The old launch-height collision lane remains authoritative, preserving short/airborne target eligibility, damage, range, camera culling, and the one-projectile gate. This is a cosmetic arc, not new ballistic aiming. Logged in `docs/CHANGELOG_SHARED.md`; no other mount logic edited.

Evidence is `progress/shots/mounts/r11/contact-final/` and `ride-stage/`: eleven full frames and labelled 2× chest crops at 0..330 ms every 33 ms; `contact-strip-2x.png`, `peak_contact.png`, `chest-2x.png`, extended `contact.json`, 72-frame MP4 and `clipcheck.json`. Viewed both strips, full peak stills, showcase +0/+33/+99/+132/+198/+330 crops, and both contact-frame montages. The ignition reads as a filled hot core; its white centre intentionally clips through bloom. Flames remain rooted at the torso and show finer breakup, although the hottest roots still merge locally. Orange tongues shrink inside/below the smoke base at +99/+132 ms. Several separated orange-lit curls turn to thin grey fragments; head and raised arm stay readable. No horizontal quad edge at +99 ms, no surviving second projectile, and no broad dark stain at +264/+330 ms. Native stage retains HUD and its current stage plaque; another live foe advances beside the victim.

The normal-vs-hidden private-blast probe uses the same explicit zero-time renderer call on both sides. It includes bloom fringe and a small repeated-render difference floor (e.g. 219 darkening pixels at stage +330 ms, even though all private smoke has ended). Counts below are raw, without subtracting that floor. Orange = R>130, G>55, R>1.12G, G>1.25B; non-darkening = luma at least hidden luma minus 8. The mask requires a channel difference >=12/255. `MC_ASSERT=1` requires >=100 orange non-darkening pixels at +132, darkening +198 < half +132, and changed +330 <10% of +132.

| Check | Before / control | Final | Evidence / qualification |
|---|---:|---:|---|
| Showcase +132 orange non-darkening / brightening / near-white px | r10 near-white 3 | 5634 / 10225 / 193 | `contact-final/contact.json`; fire and lit undersides remain |
| Showcase darkening +132 → +198 px | r10 23590 → 21231 | 5156 → 1661; ratio **0.322** | Pass <0.5 |
| Native-stage +132 orange non-darkening / brightening / near-white px | — | 6753 / 18164 / 220 | `ride-stage/contact.json` |
| Native-stage darkening +132 → +198 px | — | 1086 → 540; ratio **0.49724** | Pass, close to threshold; most puffs brighten this darker backdrop |
| Changed +330 / +132 area | — | showcase **3.58%**, stage **2.48%** | Both pass <10%; visually dispersed |
| Projectile visible / live / opacity, both scenes | r10 fixed | false / false / 0 | All 11 samples; mounted=true in all 22 samples |
| Native input press-to-contact | 500 ms | 500 ms | Both final scenes; hit timing retained |
| Arc endpoint / quarter / apex / quarter / endpoint Y | launch Y 1.20 m | 1.20 / 1.665 / 1.82 / 1.665 / 1.20 m | Actual Fireball integrator, both directions, range 22 m |
| Short foe at visual apex, both directions | — | HP 26→18 | Actual combat route: 8 damage; launch-height hit lane retained |
| Static impact +66 ms, ≈1650 Ti GPU | **5.819 ms** | **5.793 ms** | 12 clean /13 attempts each; no-impact control 5.807→5.787 ms; effectively unchanged |
| Static impact calls / triangles | 121 / 553086 | **120 / 553094** | Same no-impact census 116 /552950 in both runs |
| Static impact overdraw mean / p95 | 2.84 /7 | **2.83 /7** | Blast remains one draw; no new texture/pass |
| Official stage1 combat High, 1920×1080 | r10 7.85 ms | **7.85 ms ≈1650 Ti**, 12 clean /12 | 160 calls, 646k triangles, OD2.42/p95 6, **0 new programs** |
| Shared official limits | existing concerns | passPx **8.94**, CPU norm max **101 ms** | Remain shared renderer/content follow-ups; not claimed fixed |
| Showcase MP4 / native-stage MP4 | — | each 72 frames, **0 freeze /0 flash /0 blank** | Four hit/shake spikes 29–32 each viewed in `contact-spikes.png` |
| Syntax / production build / whitespace | — | PASS | Five JS modules checked; 311 modules, 2.48 s, `/tmp/kca-mounts-r11-build`; CRLF-aware diff check |

All captures/probes/perf used RTX 5070 (ANGLE D3D12); zero page or console errors. Browser slots were busy and runs queued normally; load average ranged approximately 10.8–31 while observed. GPU results use clean timer samples, not realtime FPS. Source/evidence summaries and SHA256 hashes are in `r11/pack.json`. `r11/review.html` was previewed with T3's HTML preview (728×571, no console errors; two eleven-sample scenes) and published inline.

Exact commands from project root (absolute Node avoids fnm failures):

```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status building --iter 11
mkdir -p progress/shots/mounts/r11/baseline
cp src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js src/mounts/breath.js tools/scenarios/mounts_contact.mjs progress/shots/mounts/r11/baseline/
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r11/perf-before --warm 0 --sheet
MC_PROBE=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r11/contact-v1 --warm 0 --sheet --frames 72 --every 6 --mp4
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r11/contact-v1
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_arc.mjs --out progress/shots/mounts/r11/arc --warm 0
MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r11/contact-final --warm 0 --sheet --frames 72 --every 6 --mp4
MC_STAGE=1 MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r11/ride-stage --warm 0 --sheet --frames 72 --every 6 --mp4
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r11/contact-final
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r11/ride-stage
ffmpeg -y -loglevel error -i progress/shots/mounts/r11/contact-final/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r11/contact-final/contact-spikes.png
ffmpeg -y -loglevel error -i progress/shots/mounts/r11/ride-stage/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r11/ride-stage/contact-spikes.png
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r11/perf-after --warm 0 --sheet
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/perfbench.mjs --dev --stages 1 --phases combat --quality high --samples 12 --no-alloc --no-prio --out progress/shots/mounts/r11/perfbench
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/_mount_fireball.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/mount_fire.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/mounts/breath.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check tools/scenarios/mounts_contact.mjs
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check tools/scenarios/mounts_arc.mjs
/home/knotz2/.local/share/fnm/aliases/default/bin/node node_modules/vite/bin/vite.js build --outDir /tmp/kca-mounts-r11-build
git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js src/mounts/breath.js tools/scenarios/mounts_contact.mjs tools/scenarios/mounts_arc.mjs docs/notes/mounts.md
/home/knotz2/.local/share/fnm/aliases/default/bin/node progress/shots/mounts/r11/make-review.mjs
```

Interim `contact-v1/` was viewed, clipped checked (0 freeze/flash/blank), and superseded: its +198/+132 darkening ratio was .544, so smoke fades were shortened for the final captures. Baseline source snapshots preserve the exact r10 tree. The raw initial diff check flags inherited CRLF as trailing whitespace in `breath.js`; the CRLF-aware check above passes without reformatting the file. No magic/earth, hit sparks/Debris, stage/UI, Cluckhorn/Emberdrake models or Blender edits; no commit. All owned capture, perf and build processes exited. Ready for blind board review; remaining hot-root bloom and the narrow native-stage raw ratio are explicitly disclosed.

Final progress command:
```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status critic --iter 11 --note 'C1 r11: five independent lit soot curls, rooted eroded flames, filled 34ms ignition; visual lob preserves hit lane/damage/range. Smoke gates pass: orange132=5634/6753; dark198/132=.322/.497. Both clips clean; impact5.793ms and S1High7.85ms approx1650Ti; blast1draw/28tris.' --shot progress/shots/mounts/r11/contact-final/contact-strip-2x.png --shot progress/shots/mounts/r11/contact-final/chest_000ms_2x.png --shot progress/shots/mounts/r11/contact-final/chest-2x.png --shot progress/shots/mounts/r11/contact-final/chest_132ms_2x.png --shot progress/shots/mounts/r11/ride-stage/contact-strip-2x.png --shot progress/shots/mounts/r11/ride-stage/peak_contact.png --clip progress/shots/mounts/r11/contact-final/clip.mp4 --clip progress/shots/mounts/r11/ride-stage/clip.mp4
```

## Wave C1 r12 — compact lob, textured combustion, body-following smoulder

Implementation checkpoint (final measurements/evidence below when complete): read shared C1 rules, latest coordination, r11 notes and all three r11 seats; viewed Opus ride/show flight sheets and the +33ms 2× chest crop. Private fireball body shrunk from 2.5m to 0.78m (radius .38→.27), wake relocated onto its short tail. Cinderwyrm-only visual arc now fits the first initially eligible foe's collision plane, lifting >=1.05m; original horizontal hit timing/range, launch-height eligibility and damage remain authoritative. Shared path edits logged in CHANGELOG_SHARED. Impact replaces tapered ribbons with 5..8 seed-varied domain-warped round lobes with full-edge noise erosion, interior hot/dark holes, asymmetric filled ignition, five nearby soft neutral smoke filaments and five ~300ms coal pockets following the falling chest. One draw /19 quads (38 tris), no new texture/material/pass/light.

First visual iteration `contact-v1` was viewed at +0/+33/+66/+132/+231 plus flight strip: compact projectile clearly rises/falls; textured lobes have no hard straight sides or sliver tips; initial smoulder too faint, subsequently increased. Its gate FAILED (.741 dark198/132, .266 residual330/132), recorded without hiding the failure. Investigation found `PostFX.js GradeEffect.update` increments grain by dt||.016, so even paired render(0) pictures have different grain. The scenario now holds ONLY the grain clock during each normal/hidden probe pair, restoring the method before animation resumes; native still/clip grain and production renderer are unchanged. Final gate results will use identical grain, raw counts, no noise-floor subtraction. First contact detection now samples at 60Hz so +0 is the first hit frame, rather than a possible 33ms overshoot; the flight strip records every other tick (33.333ms) plus actual contact.

Second milestone: original-r12 stage gate `.42857` and variant11 `.43750` both PASS; final stage after the handoff fix `.28125` PASS. The denominator in the first two stage ratios is small (28/48 dark pixels) because the stage background and ember undersides are bright; raw counts retained. Native final `ride-final` was viewed: flight +167ms has a **0.589px** projected head-to-chest separation (from 41.37px before interpolation fix), and +183ms is the ignition on that chest, with no blank flight/contact frame. Actual short-shot arc parameter is1.41885m, compensating the lower chest; sampled projectile rises >1m above muzzle. At +33/+66 textured round/scalloped lobes replace the antler fan; interior holes and uneven hot patches are clear in the 2× crop. At +99 the fire is shrinking around the torso; smoke is a subtle grey veil near it, not a distinct rock-like up-left cluster. Coal/ember pockets remain visible on the falling chest at +198/+231 and faintly +264, gone by +297. +0 ignition is clearly aspherical/forward-lobed, but its brightest centre still clips white under bloom. Viewed full native peak and contact-shake montage; foe silhouette/arm/head remain legible. Four clipcheck spikes correspond to contact and camera shake; no freeze/flash/blank.

The initial arc probe failed because its harness left the beast on the enemy team (so the new foes were allies). Corrected the scenario to mount the hero first, matching gameplay; production code unchanged for this harness repair. `arc-final/arc.json` PASS:6m target distance→5.2m collision plane, launch1.2m→apex2.28m→chest1.26m, both facings; actual combat short+airborne probes all26→18HP; misses keep22m range.

Final results (all GPU probes RTX5070/ANGLE D3D12; zero page/console/game errors in accepted captures):

| Check | Before / target | r12 final / evidence |
|---|---|---|
| Compact body | length2.5m / radius.38m | **.78m / .27m**, short wake; detached after first launch frame; both final flight strips viewed |
| Visible short-shot lob | old +.62m across22m | final gameplay arc parameter**1.41776/1.41885m**, lower chest compensated; launch≈1.90m, sampled apex>2.9m; numeric6m probe apex**2.28m** from1.2m, both directions |
| Flight→chest last pre-contact projected gap | r12 preliminary41.37/41.61px | showcase**.581px**, native stage**.589px**; first blast next16.67ms tick, no missing/blank frame |
| Press→contact / projectile retirement |500ms / hidden at hit | **500ms**, visible=false/live=false/opacity0 at all22final contact samples; mounted22/22 |
| Final showcase orange132 / dark132→198 / residual330 | >=100 / ratio<.5 / area<10% | **4609 /201→9 (.04478) /0%**, `handoff-final/contact.json` |
| Stage smoke gate run1 (variant0) | ratio<.5 | **PASS .42857** (28→12dark px), orange132**4232**, residual330**0%**, `ride-stage/contact.json` |
| Stage smoke gate run2 (variant11) | ratio<.5 | **PASS .43750** (**48→21**dark px), orange132**4272**, residual330**0%**, `gate-stage-2/contact.json` |
| Stage smoke gate run3 (variant23) | ratio<.5 | **PASS .24324** (74→18dark px), orange132**4237**, residual330**0%**, `gate-stage-3/contact.json` |
| Extra final-stage handoff recapture | same blast implementation | **PASS .28125** (32→9dark px), orange132**4225**, residual330**0%**, `ride-final/contact.json` |
| Static impact+66ms ≈1650Ti GPU | prior round5.793ms | current A/B **5.41185→5.79854ms**,12clean/17attempts→12clean/13; `perf.json` retains samples |
| No-impact control ≈1650Ti GPU | currentbefore | **5.80337→5.83254ms**,12clean each; baseline impact below its control indicates run variability, not a plausible speedup. Final effectively matches r11; no significance claim |
| Impact draw/tri /overdraw |120/553094,2.83/p957 | **120/553104,2.82/p957**; private blast1draw/19quads/38tris (+10tris), no texture/material/pass/light added |
| Official stage1 combat High1920×1080 ≈1650Ti GPU | budget12ms | **8.04ms**,12clean/12,160calls/645724tris, OD2.42/p956, **0newprograms**; `perfbench/perfbench.json` copied into `perf.json` |
| Shared official concerns | not this task's scope | passPx**8.94**, CPU normmax**70.3ms** (raw108ms); retained, not claimed fixed |
| Final showcase/native MP4 |72frames each | **0freeze/0flash/0blank**,4contact+shake spikes each, montage viewed; each `clipcheck.json` |
| Syntax/build/whitespace |required | PASS five modules; final build312modules/**1.28s**, CRLF-aware owned diff check |

Gate1 was before the visual interpolation/lift refinement; gate2 had the interpolation fix, gate3 and `ride-final` have both final path refinements. **Impact shader/lifetime/attachment code is identical in all four.** The standalone gate JSON intentionally preserves all three designated runs rather than selecting the best. Variant11/23 advance only the cosmetic RNG before launch to exercise different impact lobe seeds; no damage or spawn changes. Stage dark counts are small and the ratios should be read with those raw counts; the worst of three is .4375, .0625 below the .5 threshold, improved from r11's .508/.489. The extra final run provides another independently captured pass. Grain matching is a probe correctness repair, not an art change; `contact-v1`'s failed old-probe numbers remain above.

Both final scenes (`handoff-final/`, `ride-final/`) contain11 full contact stills0..330ms, labelled2× chest crops at every33ms, contact-strip-2x.png, +0/+33/+66 crops, full peak_contact.png, seven-frame launch→contact flight-strip.png (every33.333ms + actual183.333ms contact),72-frameMP4, clipcheck and contact-spike montage. Viewed final showcase +0/+33/+66/+132 crops/flight/spikes and native +0/+33/+66/+99/+198/+264/full peak/flight/spikes. Contact strips were also viewed. Body-following ember pattern is visible through198–231ms, faint by264, absent297/330; it is a short smoulder, not another standing flame. Smoke is intentionally subtle in the bright native environment. Brightest asymmetric ignition still clips white locally; the next33ms frame resolves textured lobes. No claims of fully resolved ignition interior detail or dramatic volumetric smoke. Aim is selected once at launch, so a foe changing lanes mid-flight can still change the cosmetic handoff; original hit contract stays authoritative.

`perf.json`, `gate-runs.json`, `pack.json` (source SHA256 hashes, final scene metadata, arc/hit checks and clipcheck), `review.html`, and reproducible `make-pack.mjs` are in r12 root. Preliminary `contact-v1`, `contact-final`, `ride-stage` preserve progression; use **handoff-final + ride-final** for final visual judging. Failed initial `arc/` is superseded by `arc-final/` (harness team setup repaired).

Exact commands from project root (Node absolute path throughout):

```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status building --iter 12
mkdir -p progress/shots/mounts/r12/baseline
cp src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js src/mounts/breath.js tools/scenarios/mounts_contact.mjs progress/shots/mounts/r12/baseline/
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r12/perf-before --warm 0 --sheet
MC_PROBE=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/contact-v1 --warm 0 --sheet --frames 72 --every 6 --mp4
MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/contact-final --warm 0 --sheet --frames 72 --every 6 --mp4
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_arc.mjs --out progress/shots/mounts/r12/arc --warm 0
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_arc.mjs --out progress/shots/mounts/r12/arc-final --warm 0
MC_STAGE=1 MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/ride-stage --warm 0 --sheet --frames 72 --every 6 --mp4
MC_STAGE=1 MC_VARIANT=11 MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/gate-stage-2 --warm 0 --sheet
MC_STAGE=1 MC_VARIANT=23 MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/gate-stage-3 --warm 0 --sheet
MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/handoff-final --warm 0 --sheet --frames 72 --every 6 --mp4
MC_STAGE=1 MC_PROBE=1 MC_ASSERT=1 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r12/ride-final --warm 0 --sheet --frames 72 --every 6 --mp4
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 /home/knotz2/.local/share/fnm/aliases/default/bin/node tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r12/perf-after --warm 0 --sheet
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/perfbench.mjs --dev --stages 1 --phases combat --quality high --samples 12 --no-alloc --no-prio --out progress/shots/mounts/r12/perfbench
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r12/contact-v1
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r12/contact-final
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r12/ride-stage
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r12/handoff-final
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/clipcheck.mjs progress/shots/mounts/r12/ride-final
ffmpeg -y -loglevel error -i progress/shots/mounts/r12/handoff-final/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r12/handoff-final/contact-spikes.png
ffmpeg -y -loglevel error -i progress/shots/mounts/r12/ride-final/clip.mp4 -vf "select='between(n,28,33)',scale=640:360,tile=3x2" -frames:v 1 progress/shots/mounts/r12/ride-final/contact-spikes.png
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/_mount_fireball.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/vfx/effects/mount_fire.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check src/mounts/breath.js
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check tools/scenarios/mounts_contact.mjs
/home/knotz2/.local/share/fnm/aliases/default/bin/node --check tools/scenarios/mounts_arc.mjs
/home/knotz2/.local/share/fnm/aliases/default/bin/node node_modules/vite/bin/vite.js build --outDir /tmp/kca-mounts-r12-final-build > /tmp/kca-mounts-r12-final-build.log 2>&1
git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js src/mounts/breath.js tools/scenarios/mounts_contact.mjs tools/scenarios/mounts_arc.mjs docs/notes/mounts.md
/home/knotz2/.local/share/fnm/aliases/default/bin/node progress/shots/mounts/r12/make-pack.mjs
```

No Blender, extra server, magic/earth/hit-flash/hit-art/hit-sparks/Debris/stage/UI edits or commit. All owned capture/perf/build processes exited. Shared-machine load43/39/41 was observed during final measurements; timer-calibrated GPU estimates above remain clean.

Final progress command:
```bash
/home/knotz2/.local/share/fnm/aliases/default/bin/node tools/progress.mjs --item mounts --status critic --iter 12 --note 'C1 r12: compact detached .78m fireball; >1m short-shot lift; chest handoff gap .58px/.59px. Irregular textured 5..8 lobes, aspherical ignition, near-body wisps, ~300ms chest embers. Stage gates3/3: .429/.438/.243; extra final .281. Impact5.412→5.799ms, S1High8.04ms approx1650Ti. Native/show clips clean; perf.json+pack.json.' --shot progress/shots/mounts/r12/ride-final/peak_contact.png --shot progress/shots/mounts/r12/ride-final/flight-strip.png --shot progress/shots/mounts/r12/handoff-final/flight-strip.png --shot progress/shots/mounts/r12/ride-final/contact-strip-2x.png --shot progress/shots/mounts/r12/handoff-final/contact-strip-2x.png --shot progress/shots/mounts/r12/ride-final/chest_000ms_2x.png --shot progress/shots/mounts/r12/ride-final/chest_033ms_2x.png --shot progress/shots/mounts/r12/ride-final/chest_066ms_2x.png --clip progress/shots/mounts/r12/handoff-final/clip.mp4 --clip progress/shots/mounts/r12/ride-final/clip.mp4
```
HTML review first exceeded the25MiB embed limit with full2×PNGs; generated JPEG presentation thumbnails only, leaving every original evidence PNG unchanged. Final728×782 preview has22contact frames/two flight strips and no console errors; rendered inline. Ready for blind critic, statuscritic iter12; no commit.


## Wave C1 r13 (cleanup)

Removed all five smoulder/coal cards; the existing independent embers now supply the linger. No horizontal lattice or glowing spill onto the pot. Smoke rises from the original chest contact rather than following the falling chest: five softer neutral dark-grey wisps, contracting independently with a short faint tail. Removed the ground dustring, emissive crack glyph and glow; three overlapping matte char lobes give an uneven filled stain. +0 ignition has short edge nibs and reduced edge radiance, but the centre still blooms white. No new fire library/feature work. Projectile shaders, textured flame vertex/fragment branches and chest attachment are byte-identical to the start-of-r13 snapshot (`preservation.json`); ground cleanup consumes the original cosmetic RNG count so later shots keep their seed stream. Flight/gameplay source untouched.

Viewed final native `ride-verified/contact-strip-2x.png` (0..330ms), individual +0/+132/+198/+231/+264 2× crops. The head and torso remain readable; lattice, rectangles, pot spill, glowing ground ring and rune are gone. Soft cool-grey smoke is obvious around/past the head at99–165ms, detached above the falling body at198; by231 it is thinner, by264 only small faint traces remain (not a dramatic lingering plume). +0 edge is uneven but bloom partly hides the nibs; white centre remains a C2 issue. Early `contact-v1` was rejected visually despite passing its gate (late smoke invisible); `ride-final`/`gate-2` are intermediate, superseded by the three **final** directories below. No MP4 claimed; verification uses native still sequences.

| Final stage run | Dark132→198 pixels | Ratio (<.5) | Dark231 /264 | Orange132 | Residual330 |
|---|---:|---:|---:|---:|---:|
| ride-verified, variant0 |2357→846|.358931|203 /29|1102|0%|
| gate-final-2, variant11 |2046→628|.306940|101 /31|1353|0%|
| gate-final-3, variant23 |2020→852|.421782|159 /22|1193|0%|

**3/3 PASS**, worst margin .078218 below .5; raw counts retained, no probe/gate changes. All33 contact samples: projectile hidden/livefalse/opacity0; press→contact500ms; last pre-contact gaps .482/.464/.828px. All accepted captures RTX5070/D3D12, zero page/console/game errors.

Exact-final-source impact+66ms: **5.811196ms ≈1650Ti**,12clean/13attempts;119calls/580300tris, OD2.76/p956. This is **.011196ms above the requested5.80 ceiling**, so no strict absolute perf PASS claim. Matched r12 source on current shared models/rendering: **5.847328ms**,12clean/13,120calls/580312tris, OD2.77/p956. No-impact controls **5.889041/5.888972ms** respectively; both impacts measuring below their controls warns against claiming significant timing savings. Deterministically one fewer draw/12 fewer tris. Earlier intermediate timing5.815756 and5.817925 retained; no cherry-picking. Current shared scene has~27k more tris than r12's archived553104; matched baseline substituted only blast/scorch source through browser routes (no working source swap). Final build314modules/0.768s, syntax/preservation/owned whitespace checks PASS.

Evidence: `progress/shots/mounts/r13/` → final three stage directories, `perf-verified/`, `perf-r12-matched/`, `gate-runs.json`, `preservation.json`, source hashes/raw samples in `pack.json`, `review.html` (previewed/rendered) and reproducible `make-pack.mjs`. Shared-source edits limited to the two owned mount-fire modules. No Blender/server/commit; all owned processes exited.

Commands (project root; shared server5190):
```bash
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node
"$N" tools/progress.mjs --item mounts --status building --iter 13
# Final stage runs; same command with variant11/out gate-final-2 and variant23/out gate-final-3:
MC_STAGE=1 MC_VARIANT=0 MC_PROBE=1 MC_ASSERT=1 "$N" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3&pots=0' --scenario tools/scenarios/mounts_contact.mjs --out progress/shots/mounts/r13/ride-verified --warm 0 --sheet
IM_STATIC=1 IM_OD=1 IM_ODAT=1 IM_KEEP=1 IM_STEP=33 "$N" tools/capture.mjs --url '/?mode=showcase&what=mount&id=cinderwyrm&scene=ride' --scenario progress/shots/mounts/r9/perf-static/driver.mjs --out progress/shots/mounts/r13/perf-verified --warm 0 --sheet
# Matched baseline: same IM_* command, scenario progress/shots/mounts/r13/perf-r12-current-assets.mjs, out progress/shots/mounts/r13/perf-r12-matched
"$N" progress/shots/mounts/r13/audit.mjs
"$N" progress/shots/mounts/r13/make-pack.mjs
"$N" --check src/vfx/effects/_mount_fireball.js
"$N" --check src/vfx/effects/mount_fire.js
"$N" node_modules/vite/bin/vite.js build --outDir /tmp/kca-mounts-r13-build
git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/vfx/effects/_mount_fireball.js src/vfx/effects/mount_fire.js docs/notes/mounts.md
"$N" tools/progress.mjs --item mounts --status critic --iter 13 --note 'C1 r13 cleanup: scratch smoulder removed; ember-only linger, soft rising grey smoke, matte char/no glyph. Gates3/3 .359/.307/.422; raw dark132 2020–2357. Impact5.811ms vs matched r12 5.847ms; strict5.80 ceiling missed by .011ms. Flight/flame/chest code preserved; viewed stage strip +132/+198/+231 crops. Late264 wisps faint; ignition centre still blooms.' --shot progress/shots/mounts/r13/ride-verified/contact-strip-2x.png --shot progress/shots/mounts/r13/ride-verified/chest_132ms_2x.png --shot progress/shots/mounts/r13/ride-verified/chest_198ms_2x.png --shot progress/shots/mounts/r13/ride-verified/chest_231ms_2x.png
```

## Wave C2 r12 — Cinderwyrm has its own build (Enemy Art C, for the Wyrm Rider boss)
`blender/build_mount_cinderwyrm.py` (+ post-bake `blender/grade_cinderwyrm_albedo.mjs`) now builds
`mount_cinderwyrm.glb` — no longer `build_mount_emberdrake.py DRAKE=cinderwyrm` (Emberdrake untouched). Same 45-bone rig
and names (drake.js), socket_saddle 1.60 m, socket_mouth (0, 1.814, 1.364) (+10 cm forward), NEW emissive map (ember
cracks; the S3/S4 prewarm's warm wyrm links its program). Ride/fireball/ram/jump skin scan 0. Details, evidence and
commands: docs/notes/bosses.md "Wave C2 r12 (Enemy Art C: Cinderwyrm + shield)".
