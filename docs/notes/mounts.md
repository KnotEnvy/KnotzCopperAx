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
