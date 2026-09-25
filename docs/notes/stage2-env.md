# stage2-env — Shellback Crossing (env + level script) notes / checkpoint

Owner: stage2-env agent. Owns src/levels/stages/stage2.js, src/levels/stages/stage2/**, blender/build_env_stage2*.py,
public/assets/models/env_stage2_*.glb, public/assets/textures/env_stage2_*.

## Design decisions (iter 1)
- Tortoise heads +X; belt runs along its NEAR flank on a flattened marginal shelf (y=0), z band [-2.4, 2.4].
- Near lip z~3.4 drops ~1 m to the lake (water y = -1.0) so water + spray read at the frame bottom.
- Behind the belt the carapace dome rises to a crest (z~-16, y~9 at the back, falling toward the front x>40):
  early screens the crest IS the horizon (village silhouettes); later the crest drops and reveals the lake + head.
- Head/neck/front legs = Blender SDF asset env_stage2_tortoise.glb (authored at 1/10 scale, scaled x10 in JS).
- Ring-outs: marked zones on the near lip (no crate barricade, red warning posts). Knocked/thrown foes near the
  edge in a zone go over (stage-owned takeover: skipPhysics fall + splash, EV.KO {ringout:true}). Downed foes slide
  toward the edge while the shell dips (sway) inside zones.
- Sway: distant world group rolls/bobs (camera stays on the shell); no CameraRig API for roll offsets.
- No props API -> barrels/crates are static decor. Thief behaviour is null -> not used in waves yet.
- Hooks for later: screens[i].graveRise = [{x,z}] skeleton rise markers; bossHook on the last screen.

## Status log
- iter1 start: notes created.
- m1: blender/build_env_stage2_tortoise.py → env_stage2_tortoise.glb (neck 26k tris skinned neck_1..3/head, leg 7k,
  COLOR_0 rgba a=eye glow; full build ~40 s, --fast ~15 s). JS modules written: stage2/{shell,water,village,distant,
  tortoise,ringout}.js + stage2.js (4 screens [-3,15][15,33][33,52][52,74], ring zones x 22-29 / 44.5-48.5 / 56-63).
  Private vite: vite.stage2.config.mjs on :5174 (PID 70916 at start) — stop + delete when done.
- m2 fixes: GLSL fog_vertex needs `mvPosition` (renamed); spray point size was metres*900 bug → white screen wash
  (now aP.z metres, uScale 1500); removed near-water mist cards; height fog density .028; crest 3.4→1.0 by x 60.
  Tortoise tuned via progress/tmp/stage2-tune.mjs (live T params through __KCA.stage2.tortoise.T):
  −pitch = up, +yaw = toward +Z (camera). neck base [72,-2.6,-17] heading 50 → head joint ≈ (86,10,-23) facing +X.
  Tools: progress/tmp/stage2-look.mjs (manual cam views, KCA_VIEWS), stage2-grid.cjs (2x2 grid), stage2-lum.cjs.
- m3 (continuation session): look pass — shell plates warmer horn olive (#564c32/#7a6a46), moss #44682a with more
  coverage (dome .8 / belt .22), growth rings softened (read as sand before); depthGrade start 12/end 48 desat .22,
  grade sat 1.1 vib .14. Head pose re-tuned from the reveal camera (progress/tmp/stage2-headlook.mjs, KCA_SETS):
  turn n1[-6,10] n2[4,12] n3[10,14] head[22,24] → beak profile reads facing +X (old pose read as a rock column);
  eye glow x4.5. progress/tmp/stage2-run.mjs = god+auto-kill fast-forward to KCA_TARGET screen.
  Next: final verification captures → progress/shots/stage2-env/r1, then progress --shot/--clip, stop :5174.
- m4 DONE r1: verification in progress/shots/stage2-env/r1 (warm3000/9000, clip 90f mp4+sheet, reveal s2_*, low, perf,
  grid.png). 0 page/console errors. Draw calls 76-126, tris 243-468k (low: 72 / 202k). Realtime headless fps 6 vs
  stage1 7 on the same contended machine (not stage-specific). :5174 server stopped (config kept for round 2).
  Open: HUD/card says "STAGE 3" (arcadeStageNumber in StageRunner, not ours); thief/skeleton waves pending AI.
