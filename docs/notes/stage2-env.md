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
- r2 m1 (round 2, critic avg 4.5 — "doesn't read as tortoise"): shell.js material rewritten → warped HEX scutes
  (kScHex, SCUTE 5 m; dome plates x1/0.62 bigger via aSc attribute + DOME_K), dark umber rims → horn → ochre areola,
  growth-annuli ridges (fwidth-faded), deep seams w/ moss, marginal scutes on the lip (one per 4.3 m scallop), sparse
  barnacle clusters on the wet lip. Dome geometry bulges = flat-topped hex plates (domeEdge). Grass tufts only in seams
  (scuteEdge in stage2.js). Blender head r2: leaner neck, big blunt head, hooked beak, eye with lids/iris/pupil/
  catchlight (COLOR_0.a 0.5 iris glow / 1.0 catchlight), deep transverse neck wrinkles, grey-tan hide ≠ shell,
  5 claws (mat 'claw'); `--preview` renders a workbench sheet to progress/tmp/stage2_tortoise_preview.png.
  Pose: neck heading -60 (arches over the belt end toward camera), turn n1[-10,13] n2[2,16] n3[8,16] head[12,18].
  Tried a hind leg for screen 0 — camera sees only a thin water strip, removed. Tools: progress/tmp/stage2-tour.mjs
  (all screens), stage2-headsearch.mjs (numeric head-facing search at the reveal). :5174 server running.
  NOTE: other agent's AudioEngine imports missing MusicDirector.js (500 on audio import) — not ours.
- r2 m2 DONE: verification in progress/shots/stage2-env/r2 (tour scr0/1/2_0/2_1/3 + grid.png, reveal_clip 90f mp4,
  clip 90f mp4 screen 0, low, perf). 0 page/console errors. dc 104-136, tris 412-486k (low 75 / 207k). :5174 stopped.
  Reveal now reads as a tortoise (hooked beak, lidded eye, wrinkled neck). Open for r3: dome behind the belt still
  reads as brown hills with green seam lines (plates too pillowy/uniform) — try flatter plates + stronger rim/core
  contrast + rings on the dome; eye iris reads cream at distance (lower glow/boost amber); head not visible on
  screens 0-1 (geometry: head x~74-86 vs camera x<=26) — would need a background cue (e.g. far herd tortoise).
