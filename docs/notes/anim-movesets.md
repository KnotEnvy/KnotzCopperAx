# anim-movesets — lead animator notes (wave B)

Owner: src/anim/** . Progress item: anim-movesets.

## Context learned (session 1)
- Animator is created by Combatant.setModel(model.root, {library, rig, character}). Actor reachable lazily via
  model.root.parent.parent.userData.actor (view.userData.actor). Animator.postProcessors run after mixer.update.
- Moves play `def.anim || id` (Combatant.startMove, restart, fade def.animFade ?? 0.05, duration = total/60).
  pommel_1/pommel_2 both request 'pommel'; air_slam_land requests 'land'. Plan: Animator prefers a clip named after
  actor.moveId when the requested name == that move's def.anim (lets me author pommel_1/pommel_2/air_slam_land).
- Hero states: idle, walk, run, jump_up, jump_fall, land (dur .24), dodge_roll / sidestep (22 ticks), clinch → 'grab'
  then 'knee' (cool 11 ticks), throw state plays d.anim||'throw' over d.total, magic_cast, death.
  Charge: Hero.charge sets animator.setSpeed(0.04) at heavy frame `charge.at` (brann 8, gorrim 9, seraphine 7).
- Combatant reactions: hit_high (or hit.reaction), knockdown / death, down_loop, grabbed, knockdown (thrown), getup (.5 s).
- Weapons: attachToSocket(socket_hand_R / _L); SOCKET_CONVENTION: weapon +Y = blade, at rest blade fwd, +Z up.
  Brann GLB greatsword ~1.40 m, 30 cm grip; viewer two-hand IK uses left grip at weapon-local y=-0.14 and the left
  fist = Qw*Ry(180) (socket convention not mirrored). Copperax placeholder: haft y -0.46..0.66, head at 0.56 → off
  hand ≈ -0.36. Sabre 0.74 blade.
- Brann GLB exports kilt_F/B/L/R_1..3 and hair chains. Critic: greatsword one-handed w/ off-hand hanging; walk carry
  blade through face.

## Plan
1. Animator v2: moveId clip preference, `_alt` variants on consecutive restarts, pose layers (override/additive),
   RigPost pipeline: charge overlay, breathing, look-at, hit flinch (poll damageTaken), impact hold/squash,
   two-hand grip IK (+ forearm pronation), blade-vs-head/torso clip guard, foot planting (idle/recovery),
   spring chains (hair/beard/kilt/cape).  Profiles per character in src/anim/profiles.js.
2. Clip sets: humanoid_base (shared + reactions), hero_brann.js, hero_seraphine.js, hero_gorrim.js, enemy_clubber.js.
3. Pose sheet scenario tools/scenarios/anim_poses.mjs (new file) for key-pose review.

## Log
- [ckpt 1] SYSTEMS DONE: ik.js (twoBone, armToSocket w/ pronation), clipBaker v2 (bake-time IK goals wpn/wpnL/handL/handR/
  footL/footR, grip/plant/look meta, alias/mirror of goals; LimbSolver shared with runtime), profiles.js, springs.js
  (hair/beard/kilt/cape/tail, relative damping, colliders auto-calibrated), RigPost.js (charge overlay, breathing,
  flinch, momentum lean, look-at, dip/squash, hitstop shake, foot plant, blade guard, grip lock), Animator v2
  (moveId clip preference, knockdown→thrown/launched/spiked, throw_back, land_heavy, _alt variants, charge freeze,
  meta crossfade blend, overlay sampler, impulse()). tools/scenarios/anim_poses.mjs = key-pose sheet
  (ANIM_POSES="clip:f,f;..." ANIM_CROP=x,y,w,h). rigtest compare = 0 on IK-baked clips. Brann weapon GLB has
  grip_offhand node (y -0.14) → used automatically.
- [ckpt 1] clips/_kit.js (dir, W, torso, feet, gait w/ planted feet) + hero_brann.js batch 1 (idle walk run light_1-3
  heavy heavy_charge launcher) — pose sheet progress/shots/anim-movesets/b1/poses.png looks right. NEXT: rest of
  Brann (pommel_1/2 kick throw(+back) grab knee air_slam air_slam_land jump_up/fall land death_stab jump_attack
  run_attack run_jump_attack back_attack dodge_roll sidestep taunt victory magic_cast mount/ride), then base
  reactions, Seraphine, Gorrim, clubber.
- [session 2 audit] Found on disk (committed 0b5841e): hero_brann.js is actually COMPLETE for all combat/state clips
  (pommel_1/2 kick grab knee throw throw_back jump_up/fall land land_heavy jump_attack run_jump_attack death_stab
  air_slam air_slam_land run_attack back_attack dodge_roll sidestep taunt victory magic_cast); hero_seraphine.js
  complete likewise; humanoid_base.js has the shared reactions (hit_high(+alt) hit_low knockdown launched spiked thrown
  grabbed down_loop getup death) + generic ride_idle/ride_attack/mount/dismount. Pose sheets b2 (brann), s1 (seraphine).
  REMAINING: hero ride clips, `blocked` + `tumble` reactions, hero_gorrim.js, enemy_clubber.js, fallback ledger, verify.
- [session 2 ckpt] WROTE: clips/hero_gorrim.js (full list, C(at,haft,axis) bit-leads-swing helper, backward roll-stab
  back_attack in goalSpace chest), clips/enemy_clubber.js (character ['marauder']: idle walk run swing smash jab taunt),
  clips/_ride.js rideSet() → hero ride_idle/ride_attack/mount/dismount in all 3 hero files, humanoid_base blocked +
  tumble(alias thrown). Animator: opt-in trace globalThis.__KCA_animTrace. tools/scenarios/anim_audit.mjs = coverage
  audit (moves via startMove, FSM clips w/ FSM fallback lists, reactions on hero + marauder, bake check).
  Private server: scratchpad vite.anim.config.mjs on :5188 (hmr false).
- [session 2 ckpt] anim_audit PASS for brann/seraphine/gorrim (0 fallbacks, every move served by hero_<id>, clubber moves
  by enemy_clubber, 53 clips bake per character, 0 page/console errors) → progress/shots/anim-movesets/audit_<hero>/.
  BUG FIXED in tools/scenarios/anim_poses.mjs: Animator.render clamps one render step to 0.25 s, so tiles past f15 were
  frozen at f15 in ALL earlier sheets (b1/b2/s1) — now advances in ≤8-tick chunks. Gorrim sheets g1/g2 reviewed: reads.
- [session 2 DONE r1] Moveset showcases ms-{brann,seraphine,gorrim}-r2 (sheet + clip.mp4, 0 errors) and in-game bot
  brawl brawl-r2 (stage 1, gorrim+seraphine bots vs marauders: clubber clips + shared reactions live, 0 errors).
  NEXT (r2 ideas): per-hero death/hit variants, Brann back_attack → true overhead swirl, grapple victim poses per
  thrower, wire `blocked` when combat adds guard/clank, re-shoot Brann/Seraphine pose sheets with the fixed tool.
- [r2 ckpt 1] Critic r1 FAIL gap = weapon trail flat white wedge occluding Brann's face. Trails.js (VFX-owned, logged in
  CHANGELOG_SHARED) rebuilt: tapered crescent (outer edge = tip path, inner edge = tip + span*(1-u)^taper toward the
  blade; span/taper per weapon style), camera-facing bend when swing plane is edge-on, soft onset at the blade,
  self-occlusion mask (owner hips→head capsule projected to view space per vertex attr `body`, fragment fade).
  Private server: session scratchpad vite.anim.config.mjs on :5188. Brawl captures: --warm 3200 (stage card 2.6 s).
- [r2 ckpt 2] Trail verified in ms-brann-r3 (0 errors): overhead heavy = smooth crescent that arcs over (not through)
  the head, horizontal swings notch around the torso. Added grip-pivot slerp between samples (SUB 5) — fast swings
  were polygonal chords. Alpha ×1.05, slower white→tint ramp.
- [r2 DONE] brawl-r3 (brann+gorrim bots, --warm 3200): no title card in frames, 0 errors. Progress → review iter 2,
  shot ms-brann-r3/trail_arc.png, clip ms-brann-r3/clip.mp4. Not fixed (not my files): stage card duration
  (ui/UI.js card / levels stage1.js), dummy material (enemies/types/dummy.js + placeholder rig), brawl bunching (ai).

## Wave C1 r3 (critic r2 FAIL 7.0: Seraphine sabre trail across her own face)
- Timeline: the critic's r2 capture (09-24 05:28) predates commit 3210898 (09-24 14:13), which added the head-end
  swell (`rr = r * mix(0.9, 1.6, h)`), the wider fade band and `maskScale` 1.35 for sabres -- so the exact failure
  was fixed later the same day but never re-scored.
- New strict probe `tools/scenarios/trail_face_vis.mjs` (owner heroes-anim): replicates the fragment maths
  (crescent alpha profile x capsule fade) at 5 samples ACROSS every ribbon segment and flags any sample with
  effective alpha > 0.08 inside a 0.13 m head disc. The old trail_face.mjs only tested whether the face point sat
  inside the capsule core (geometry, not what is drawn).
- Results on the current build (moveset showcase, 600 frames x 33 ms = the whole move list, 0 page errors):
  seraphine 0 leak frames (nearest visible sample 2.89 head radii away), brann 0 (4 near frames), gorrim 0.
  progress/shots/anim-movesets/c1-vis-{sera-before,brann,gorrim}/vis.json. Re-run for Seraphine after the r5 GLB.
- [C1 r3 ckpt] Re-ran trail_face_vis on the r5 Seraphine GLB (new face/hair geometry, release#9): 600 frames,
  0 near-head frames, 0 leaks (progress/shots/anim-movesets/c1-rel-vis-sera). Pose sheet (walk, light_1-3, heavy,
  launcher, run_attack, back_attack) progress/shots/hero-seraphine/c1/rel/poses/poses.png: no tears, braid tracks.
  Trails.js: no maths change this wave (comment pointing to the probe only); moveset sheet + clip for the board in
  progress/shots/anim-movesets/c1-rel2-ms-seraphine (clipcheck in clipcheck.txt).

## Wave C1 r4 (board r3 FAIL 6.5: blown-out white sabre bars across her face at frame 489; V-kinked trails; stiff bodies)
- ROOT CAUSE of the white blades (progress/shots/anim-movesets/c1r2-blade-diag*/): NOT the trail (hidden: still there),
  NOT bloom (off: still there), NOT the blade PBR (env/metal/emissive toggles: no change) -- a LOCALISED HIT FLASH on
  Seraphine herself (charge/throw/hit; frame 489 = her throw) restored a flat `kHitBase` = (3,3,3) over the whole weapon
  because the sabres carry an emissive map (runes) with KHR emissive strength 3 and the HitFlash patch ignored the map.
  Surgical additive fix in src/vfx/HitFlash.js (`khBase = kHitBase * emissiveColor.rgb` under USE_EMISSIVEMAP), logged in
  CHANGELOG_SHARED + _coord-C1. Frame-489 blade max luma 238 -> 179, 0 pixels > 215 (progress/shots/anim-movesets/
  c1r2-blade-fix/f_base.png). The in-page "rough 0.6 kills it" A/B was a red herring (the recompile dropped the patch).
- Sabres also rebuilt matte (blender/build_weapon_dawn_dusk.py: flats rough 0.64, honed edge 0.42, darker Dawn steel)
  so the lit blade is an edge line, never a bar, under the showcase's 3.0 key.
- Trails.js: (1) windup->strike reversal (tip velocity dot < -0.35 at swing speed) retires the older samples over
  ~70 ms so the strike draws a fresh arc instead of an acute V fold; (2) self-mask fade band 0.85..1.55 r -> 0.7..1.8 r
  (long feather, no blunt wedge). tools/scenarios/trail_face_vis.mjs now ALSO projects each blade's grip->tip segment
  (bladeFrames = blade inside the head disc in front of the head) and reads every frame back to count HOT pixels
  (luma > 215) inside the head disc (hotFrames, tagged blade/other) -- a sweep catches blade glint, ribbon or spark alike.
- Light attacks: light_1/light_2 impact keys get pitch -13/-14 -> -20/-22 and hips x 0.12-0.14 -> 0.16-0.18 (forward
  lean + weight travel); light_3 (pirouette) unchanged.
- Showcase coverage: src/showcase/kinds/moveset.js sequence now ends with dash->jump->Light (Death Stab) and dash->jump->
  Heavy; URL `/?mode=showcase&what=moveset&id=<hero>` with `--warm 800 --frames 720 --step 33` covers the full list.
- [ckpt r4 DONE] Probe sweeps (600 x 33 ms, pixel readback on): seraphine 0 leak / 0 hot (50 blade-over-head frames,
  all < 10 hot px), brann 0 / 0 (10), gorrim 0 / 0 (23) -> progress/shots/anim-movesets/c1r2-vis-{seraphine,brann,gorrim}/
  vis.json. Frame 489 re-captured with the final assets: blade max luma 179, eyes/mouth readable
  (progress/shots/anim-movesets/c1r2-frame489/f489.png + f489_head_2x.png). Full move list clip (720 frames, incl.
  Death Stab + run-jump slam) progress/shots/anim-movesets/c1r2-ms-seraphine/clip.mp4 + sheet.png; clipcheck freeze 0
  flash 0 blank 0, 2 spikes = the first slash (f10) and the sequence's reset teleport (f518).
  FOUND: the board's "V-shaped trail fold" is NOT Trails.js -- at frame 10 vfx_trails draws 0 verts; the red crescents
  are Magic & VFX's ShapeFx slash shapes (vfx_shape). Posted to _coord-C1. My reversal-retire + wider feather stay
  (probe-verified 0 leaks) but are not what the board was looking at. Attack pose sheet (light_1/2/3, heavy,
  run_attack, back_attack): progress/shots/hero-seraphine/c1/rel3/poses2/poses.png -- no tears, braid tracks.
  Sequence tick map (60 Hz, from showcase start): light x3 @30/40/50, light,light,heavy @150/160/170, heavy @290,
  charge @430, jump+light @650/666, jump+heavy @786/802, close string+throw @962-1004, light+jump (back attack)
  @1094, dodge @1139, run attack @1179-1223, Death Stab @1293-1343, run-jump slam @1413-1463 (capture frame =
  (tick/60 - 0.8) / 0.033).

## Wave C1 r5 (board r4 FAIL 6.08/6.5/6.0: "Death Stab never happens", slam lands short, arm-led lights, Gorrim trail near the helm, tiny hero in a void)
- ROOT CAUSE, Death Stab (NOT a gameplay bug): two showcase faults + a wrong tick map. (a) `tools/scenarios/moveset_trace.mjs`
  (new: logs state / clip / move id / y / vy per tick) showed the r4 "Death Stab window" (ticks 1293-1343) was actually
  the DODGE step (t1304 dodge_roll) and the "run-jump slam window" (1413-1463) was the RUN ATTACK (t1432): the r4 tick
  map was hand-arithmetic and ~165 ticks early, and the 720-frame capture (ends at tick 1474) never reached the aerials
  at all. (b) The showcase pressed Light 12 ticks after the jump: vel.y = 4.4 > 3.2, outside Hero.js' apex window, so the
  game correctly started run_jump_attack. (c) The `back` teleport to x = -6 was clamped by the belt-camera screen
  bounds (boundsMode 'screen'), so the late run-ins started wherever the previous move ended (the flying kick landed
  3 m short). Gameplay proof, real input path (virtual device = keyboard/gamepad path), `tools/scenarios/death_stab_input.mjs`
  on `/?mode=stage&stage=test&p1=<hero>`: double-tap → run 16 ticks → Jump → Light 22 ticks later:
  | hero | move started (vel.y at press) | origin apex / feet at apex vs body height | contact → knockdown | control: Light at +10 ticks |
  | seraphine | death_stab (1.12) | 2.01 m / 2.51 m vs 1.76 | hit t98 dmg 13, knockdown t98 | run_jump_attack (vy 5.5) |
  | brann | death_stab (0.41) | 1.73 m / 2.24 m vs 1.95 | hit t99 dmg 16, knockdown t99 | run_jump_attack (vy 4.8) |
  | gorrim | death_stab (-0.36) | 1.42 m / 1.77 m vs 1.38 | hit t100 dmg 18, knockdown t100 | run_jump_attack (vy 4.0) |
  (progress/shots/anim-movesets/c1r5/ds-input-<hero>/death_stab.json + apex_press/plunge/contact/landed stills; Brann's
  ORIGIN apex is 0.89 body heights because the run jump is 0.92 × jumpApex 2.1 m by design, his tucked feet are 1.15 body
  heights up). No Hero.js / frame-data change was needed for the Death Stab.
- src/showcase/kinds/moveset.js rewritten: Light at +22 ticks after the run jump (apex for all three); hero boundsMode
  'none' + camera snap on every teleport; run-ins start from hero-speed-derived x (`runIns` exposed) so run attack,
  run-jump cut, Death Stab and run-jump slam all COME DOWN ON the front dummy; dummies reset (pos, hurtable, invuln)
  before every block (the r4 list swung half its moves at a dummy that light_3 had knocked 3 m away); the light,light,
  heavy block now actually launches; `stage=1` runs the list on the stage-1 slice (no waves), `cam=close` tightens the
  belt camera (distance 13.2 → 8.8: hero ≈ 36 % of frame height instead of ≈ 26 %).
  FINAL TICK MAP (from moveset_trace, identical for the three heroes because every delay is step-to-step):
  light string 32/43/54 · light,light,launcher 176/187/198 · heavy 340 · charge 472 → heavy_c3 556 · jump attack 641 ·
  air slam 780 → land 799 · close string 912/923/934/945 → throw 955 · back attack 1126 · dodge 1197 · run attack 1295 ·
  run-jump cut 1420 · DEATH STAB 1577 (jump ≈ 1555, contact 1583, land 1603) · run-jump slam 1725 → land 1742 · loop 1867.
  Capture frame for tick T at `--warm 800 --step 33`: (T/60 − 0.8)/0.033. One pass = 1835 ticks → `--frames 930`.
- Clips (src/anim/clips): Seraphine light_1/light_2 re-keyed hip-to-shoulder: f2 coils pelvis AND shoulders away with the
  weight on the rear foot (pelvis -44 / yaw -24), f3 the pelvis has turned while the shoulders lag (pelvis -6 / yaw -10),
  f4 the shoulders whip past the hips (pelvis 10 / yaw 18, pitch -24, hips x 0.2 y -0.16, front foot planted 0.38
  forward, rear heel lifted), f7 overshoot (pelvis 20 / yaw 30); light_3 loads the pirouette from a crouch (hips -0.24)
  and lands compressed (-0.18). dodge_roll (all three heroes): inverted-phase hips lifted from -0.5/-0.55 m to -0.3/-0.26
  (Seraphine) and -0.32/-0.28 (Brann, Gorrim) with a tighter chin tuck — the head was below the floor line at f4-f12.
  run_attack (Seraphine flying kick): move vy 2.5 → 4.0 (apex 0.14 → 0.36 m, airtime 22 ticks) in
  src/characters/movesets/seraphine.js, clip reposed (torso nearer upright, heel driven forward at hip height, left shin
  tucked back, blades back-and-up) with an absorbed landing crouch (hips -0.32, pitch -30) that drives both blades
  down-forward before the guard recovers (f17-f22). Key-pose sheets: progress/shots/anim-movesets/c1r5/poses-<hero>/poses.png,
  roll-<hero>/poses.png.
- Showcase string driver: the close string now presses Light the tick each move opens its Light cancel (fixed 10-tick
  presses expired inside Gorrim's slower windows, so his list never reached pommel_2 / the throw) and the charge hold is
  read from the hero's own `charge.levels[2]` (84 ticks only reached Gorrim's level 2). All three heroes now: light_1 →
  light_2 → pommel_1 → pommel_2 → THROW (Seraphine 913/924/935/945/955, Brann 913/927/940/952/964, Gorrim
  913/932/950/964/978) and heavy_c3. Every tick-map claim above re-verified by moveset_trace on the final file
  (progress/shots/anim-movesets/c1r5/trace-<hero>*/trace.json).
- EVIDENCE (progress/shots/anim-movesets/c1r5/, all on `stage=1&cam=close`, 0 page / console errors, RTX 5070):
  · ms-<hero>/clip.mp4 + sheet.png: full list, `--warm 800 --frames 930 --step 33 --every 78 --sheet --mp4`.
    clipcheck (`node tools/clipcheck.mjs <dir>`): seraphine freeze 0 / spike 221 / flash 0 / blank 0, brann 0/213/0/0,
    gorrim 0/212/0/0. The spikes are the hit flashes + camera shakes on every connected hit and the 11 camera cuts of
    the run-in teleports (the list now snaps the camera at each `place()` instead of whip-panning 5-8 m); the r4 clip had
    2 spikes only because it was shot from 13 m on the void with most moves missing. Viewed: no pops, no blanks.
  · win-<hero>-death_stab/window.png: 30 × 33 ms, ticks 1548-1605, 2× crops centred on the hero, labelled tick / state /
    move#frame / y / dummy state. Seraphine: run → jump (y 0.3 … 1.96) → death_stab#0 at y 1.99 with both sabres flipped
    point-down → contact at t1583 (hit spark, dummy knockdown) → 11-tick hitstop hang → plunge (y 1.53 → 0.03) → land.
    Brann (apex 1.73, contact 1584) and Gorrim (apex 1.42, axe spike-down, contact 1585) identical beats.
  · win-<hero>-slam/window.png: ticks 1700-1757: run → jump → air_slam at the apex (1.66 / 1.53 / 1.38 m), weapons
    reversed beneath the body, contact spark + knockdown on the way down (t1731-1733), landing shockwave ring at
    air_slam_land t1743 that also knocks the two back dummies down.
  · win-<hero>-run_attack/window.png (1280-1325): Seraphine's kick now leaves the ground (y 0.33), connects at t1299
    (knockdown) and lands in the absorbed crouch with the blades driven down (t1317-1325).
  · win-<hero>-lights/window.png (28-73) and win-<hero>-dodge (1194-1219); poses-seraphine/poses.png (light_1/2/3,
    run_attack, dodge_roll, death_stab key frames at hero scale), roll-<hero>/poses.png (lifted rolls: shoulders touch
    the floor, the head clears it).
  · Honest reads: the hip-to-shoulder drive on the lights is visible but subtle from the 3/4 belt camera (the side-view
    pose sheet shows it clearly); the Death Stab's 11-13-tick hitstop reads as the hero hanging mid-air over the foe at
    contact (the game's design, not a freeze); during the 'at:' teleports the camera cuts.
- trail_face_vis (960 × 33 ms = the whole list incl. the late aerials, pixel readback on, `TRAIL_FRAMES=960 --warm 800`,
  progress/shots/anim-movesets/c1r5/vis-<hero>/vis.json): seraphine 0 near / 0 leak / 0 hot (60 blade-over-head
  frames); brann 0 / 0 / 0 (15); gorrim 4 near / 0 leak / 2 hot-other. Gorrim's 4 near frames are 2.21-2.48 head
  radii (threshold 2.5) at the end of the first air slam (t~798-800, axe coming down past the helm into the crouch),
  the end of the headbutt charge (t~1321, axe trailing) and the Death Stab landing tail (t~1604); his 2 "hot" frames
  (12 px, threshold 10) are the HIT SPARK of the headbutt run attack, which now connects at the dummy's head height
  (t~1303-1305) — a VFX spark, not a blade or ribbon. NOT reached: Muse's "0 near-head frames" for Gorrim. The metric is
  sampling-phase sensitive (the same moves read 2.25-3.1 radii on different 33 ms grids: near-gorrim-*/vis.json) and
  the r4 offender (a tall ribbon hugging the helm at 2.05 radii, closest_f393) is gone: closest now 2.21 and it is the
  slam tail below the helm. Gorrim's heavy f15 pass-through key and the air_slam hang/dive keys were moved 0.16-0.2 m
  to his right (poses-gorrim-overhead/poses.png) so no overhead path crosses the helm centreline any more.
  trail_face_vis itself: `atk` now logs the move id (was always '?'), `TRAIL_NEAR=<radii>` saves near frames.
- SIDE FINDING (orchestrator, UI board r7: "weapons render as thin needles"): weapon GLB geometry is byte-identical to
  git HEAD (bbox + per-20-cm blade cross-sections: Grudgebrand blade 8.0-9.5 cm wide × 1.0-1.2 cm thick, Dawn/Dusk
  7.3-7.6 cm × 0.7-0.8 cm; the r4 rebuild changed materials only). Cause of the select-screen needle: the victory
  clip held the blade with its FLAT facing the character's right while the select set cheats the hero ~60° toward the
  camera, so the camera saw the 1 cm edge (progress/shots/anim-movesets/c1r5/blade-yaw-sheet.png: yaw 0 = needle,
  ±60 = full blade). Fixed in my clips: victory (Brann, Seraphine) and Seraphine's taunt raise the blade with the flat
  at 45° (`edge [0.7,0,0.7]`), full width + crossguard from the select yaw and still wide from the belt camera
  (blade-fix-sheet.png: before / yaw 0 / yaw 90 / Seraphine). Gorrim's axe head already faces the camera. The in-game
  "thin blue sticks" are the realistic blade proportions (8 cm on a 1.95 m hero ≈ 8 px at belt scale) plus the r4 darker
  matte steel picking up the sky: a Blender rebuild with stylised chunkier blades (≥ 1.6× width, 2× thickness, lighter
  flats) is the C2 fix (not done this round: no Blender in this brief).
- Progress page: --note/--shot/--clip below. All my capture processes exited (every capture ran synchronously to exit).

## Wave C2 r1 (pre-commit fixes: Death Stab hit volume + dive, rim fade vs drama cams, Seraphine tri budget)
- DEATH STAB ROOT CAUSE (board r5, all three seats: "connects 1-1.3 m short with the hero still ~1.76 m up"): the hit
  box bottom sat 0.6-0.7 m BELOW the feet (`y: -0.7, h: 1.3`), so the first active frame (startup 6/7/8) already
  overlapped a standing foe while the blade was still raised over the head — the hero then hung in hitstop 1.1-1.8 m up
  with nothing under the point. New probe `tools/scenarios/death_stab_tip.mjs` (stage mode, real input path, measures the
  WEAPON TIP via vfx.trails.tipOf against the foe's hurt box at the contact tick, standing AND lying foe):
  BEFORE (c2r1/ds-before-<hero>): tip-to-body at contact seraphine 0.58 m (sabres at y 2.30 over a 1.71 m foe, hero at
  1.76), brann 0.05 / gorrim 0 (point beside the head, hero at 1.45 / 1.08); landing 0.56-0.68 m short of the foe; on a
  LYING foe brann's tip was 0.9 m above the body when the box fired.
- FIX (src/characters/movesets/*.js, src/anim/clips/hero_seraphine.js): the hit volume is the blade tip, measured in
  the plunge pose (hero-relative, forward / above feet): brann 0.55 / 0.31, gorrim 0.55 / 0.17, seraphine 0.45-0.55 /
  0.56 → boxes `x 0.5-0.55, w 0.4-0.45, y = tip - 0.15, h 0.4`, active only once the blade has flipped point-down
  (from mf 9 / 10 / 8 instead of the startup frame). Seraphine's sabres were too short to reach a lying body (tips 0.56 m
  up, body 0.4 m): death_stab f7/f51 re-keyed — grips driven from -0.3 to -0.72 arm-lengths with a -32/-34 lean → tips
  at 0.30 m. Plunge = forward DIVE: root speed 2.2/2.4/1.8 → 5.6/6.0/5.0 m/s, vy -13/-14 → -11; the stab PINS the body
  (knockback 2.5/3 → 0.4/0.5, launch 3 → 1.2) instead of swatting it 2.5 m out from under the hero.
- SHARED FIX (src/combat/Combatant.js, combat team's file, additive, CHANGELOG_SHARED + _coord-C2): `knockdown` and
  `down` set `solid = false` (restored on exit). World.separate() was shoving the diving hero back off the floored body
  (x advanced 0.03 m/tick at vx 5.6 while the body slid 0.6 m) — thrown bodies already did this.
- AFTER, stage mode (`DS_RUNS=stand|down node tools/capture.mjs --url "/?mode=stage&stage=test&p1=<hero>" --scenario
  tools/scenarios/death_stab_tip.mjs`, progress/shots/anim-movesets/c2r1/ds-<hero>-{stand,down}/death_stab_tip.json +
  stand_contact / down_contact / *_landed stills; 24/24 checks pass, 0 page / console errors, RTX 5070):
  | hero | standing foe: tip→body at contact (hero y) | lands Δ from where the foe stood | lying foe: tip→body (hero y, tip y) | lands Δ |
  | brann | 0 m (1.09) | +0.21 m | 0.09 m (0.22, tip 0.49 over a 0.40 body) | +0.29 m |
  | seraphine | 0.01 m (1.40) | +0.46 m | 0 m (0.06, tip 0.40) | +0.46 m |
  | gorrim | 0 m (0.73) | -0.06 m | 0.02 m (0.31, tip 0.42) | +0.22 m |
  (a lying body spans foe.x -0.5 … +1.2, so +0.2…+0.5 is ON the body; a standing foe is stabbed through the head/
  shoulders with the hero 0.7-1.4 m up, then he comes down on it.) Probe notes: the two cases run as separate page
  loads (a second run in one page starts from a different run-up), and the probe disables the test stage's clear-sweep
  (the hero running off the stage end flipped it to 'clear', which removed the next dummy 45 ticks later).
- Showcase (src/showcase/kinds/moveset.js): run-in `X_DEATH_STAB = dummy - 0.55 - 0.565 v` (measured: 20 ticks of run +
  the leap to the Light press = 0.565 v for all three; the old formula over-estimated by ~1 m so the apex sat 1.5 m
  before the dummy). Tick map unchanged (jump 1555, death_stab 1577, contact 1585-1587, land 1605). `cam=close`
  reframed 8.8 m / look 1.0 / fov 30 → 9.2 m / look 1.45 / fov 31: top of frame 3.36 m → 4.0 m, so the hero's head
  stays in frame at the leap apex (origin 2.0 m + 1.95 m head).
- EVIDENCE (showcase `stage=1&cam=close`, 0 errors): win-<hero>-death_stab/window.png (30 × 33 ms, ticks 1548-1606, 2×
  crops): brann apex x 6.65 vs dummy 7.2 → blade reversed f0-f6 → contact t1587 at y 1.09 with the point in the dummy's
  head (spark at its shoulders) → 12-tick hang → lands t1605 at x 7.60 ON the floored body (x 7.6); seraphine contact
  t1585 at y 1.40, lands 7.92 on the body (7.56, 'down'); gorrim spike contact t1587 at y 0.73, lands 7.31 (body 7.57).
  ds-<hero>/clip.mp4 + sheet.png (`--warm 25500 --frames 66 --step 33 --every 6`): clipcheck brann 0 freeze / 0 spike /
  0 flash / 0 blank, seraphine 0/0/0/0, gorrim 0/0/0/0. Viewed all three sheets: no pops, no blanks.
- RIM FADE vs CLOSE DRAMA CAMERAS (characterLook.js `kRimNear` 1.5 → 4 m fades only the pixel-width EDGE term; the
  Fresnel rim and key light are never faded). Probe `tools/scenarios/rim_drama.mjs` (stage 1, Seraphine; each camera
  rendered twice on the SAME sim frame, fade on vs off, mean |on-off| over the hero's screen box; film grain re-rolls per
  frame so pixels > 40 isolate the edge): game 13.7 m → 4 px differ, Death-Stab close cam 9.5 m → 15 px, boss intro
  9.7 m → 7, boss defeat 10.3 m → 6, magic intro t1 15.9 m → 1, control face cam 2.6 m → 274 px (the only camera inside
  the fade). Every drama camera in the game sits at 9-24 m (bosses/_group 9.5, _Boss defeat 10, _varkhul 11-12,
  _morvane 9-12, SpellKit intro 14-19, _common 19+), so the fade never touches them — no shader change needed.
  Stills: progress/shots/anim-movesets/c2r1/rim-drama/<cam>_on.png / _off.png and <cam>_head.png (3× head crop, ON | OFF
  side by side, identical at every drama cam; the 2.6 m pair shows the outline the fade removes).
- Heavy-charge face wash (if-cheap item, src/characters/Hero.js): the level-up flash was 9 ticks at strength 0.7-1.0 on
  the hero's ONE material (face included) → now 6 ticks at 0.38-0.54, pulse 0.11-0.19 → 0.11-0.19·0.6. Measured on the
  charge-level-3 beat (charge-{before,after}-brann/window.png, 100 × 170 px face+torso luma): before 88 → 109 at t553
  and still +11 at t557-559; after 87 → 101 and back to 86 by t557. The glint star + ground ring + camera tick carry the
  level read.
- Seraphine triangle budget: see hero-seraphine.md "Wave C2 r1" (29960 tris, validate-glb ALL OK, no hair holes in-game).
- Side observations (not mine): on stage 1 a pale blank-white humanoid can stand at the right frame edge for a moment
  after the hero spawns (rim-drama/face_2.5_on.png right edge) — looks like an enemy still fading in / a flash; Enemy Art
  or Stages may want to look. The Death Stab hitstop hang (11-13 ticks) is by design.
- All capture processes exited (synchronous runs); the one Blender build exited 0; no locks held.
