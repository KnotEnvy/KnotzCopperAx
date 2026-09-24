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
