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
- r3 m1 (round 3, critic avg 5.2 — "deck = flat dirt field, no creature cue in the belt frame"): the fight belt is now
  real geometry: camber() (crown behind the lane, rolls ~0.5 m down to the near lip) + beltBulge() per-scute domes
  (0.27 m, groove −0.08, tapered at the belt edges); groundAt = shellH everywhere (mesh-exact, dx 0.3, belt rows 0.22).
  Lip profile lowered to meet the camber (−0.5 → −0.86 → wall), scallop amp 0.36. SPECKLE ROOT CAUSE: per-plate hash
  idh used the float cell centre (per-pixel rounding → sin*43758 noise) — now snapped; that speckle was the "dirt" read.
  Wider seams/moss, stronger stepped growth rings, keratin sheen roughness 0.4–0.64 varying, amber crown. Shell no longer
  casts shadows. Legs: T.legs[] (hind x4.5, fore x58.5, shoulders under the lip, wading stroke lo/hi out angles); a leg
  above the lip reads as a grey boulder occluding the lane → kept low (hi 89: churns at the surface) + foam follows feet.
  herd.js: 5 small procedural tortoises in the lake mist (world group). Sway 0.9°/0.6°/0.32 m. Village near rail posts
  follow shellH. Tools: progress/tmp/stage2-legtune.mjs, stage2-legsearch.mjs, stage2-speck.mjs, stage2-tour3.mjs.
  Other agent's CrowdDirector.js had `g is not defined` console errors during r3 (not ours). :5174 server running.
- r3 m2 DONE: foreground legs dropped (read as a grey boulder occluding the near lane even when half-submerged); single
  fore leg back at [76.5,-2.6,-0.5] with the r2 stroke (`legacy`). Verification in progress/shots/stage2-env/r3 (tour
  scr0-3 + grid.png, clip 90f mp4 + sheet screen 0, low, perf). 0 page errors, 0 own console errors (CrowdDirector
  errors belong to the AI agent). dc 109-142, tris 320-505k (low 87 / 248k), realtime headless fps 5 (contended).
  :5174 stopped. Open for r4: screens 0-2 still have no animal (head/leg) in the belt frame — the frame top is village,
  so the herd only shows where sky opens; ideas: a leg authored for close range (scaled hide, claws, wet sheen) or a
  submerged dark mass + churn under the near water strip; lower lookHeight to show more water.

## CRITIC checkpoint — round 3 (iter 3)
Verdict: FAIL, avg 4.8 (craft 5, lighting_render 5, readability 5, juice_feel 6, fidelity_to_brief 3, innovation 5).
Fresh captures: progress/shots/stage2-env/critic-r3/{scr0..scr3}.png (stills, default belt framing via KCA_PLAN
fast-forward) + clip/ (60f @ step33, sheet.png, clip.mp4, quality=low+perf=1). 0 pageErrors/consoleErrors both runs.
Blind comparison progress/compare/stage2-env-r3 (A=GA turtle-village map, B=ours, C=Towerborne coast): blind
ranking C > A > B — ours ranked below BOTH references in polish (flat/muddy grade, no depth colour separation vs C;
less instantly legible about setting than the simple 16-bit map A).
Largest gap: across all 4 default gameplay screens the belt/dome still reads as generic quilted mud-and-moss hills
(rice-paddy/dune read), not a tortoise's shell — the "fighting on a living colossal tortoise" premise does not land
within 2s on any screen. The one place head/neck geometry is visible (screen 3, far background right) renders as an
unlit black wrinkled silhouette with no readable eye/beak/scale cue, easily mistaken for a rock outcrop — it needs
rim/key light and a stronger beak/eye read, or a closer/lower camera moment where it's unmistakable.
Secondary: lighting is flat and monochrome-brown throughout, no atmospheric depth grading between the belt
(foreground) and dome (background) the way the modern reference separates warm sand / dark rock / vivid sea;
ring-out marker posts (red/white) are a good, readable touch — keep them.
No src/ or blender/ files touched. Private vite :5174 stopped after use (config kept).
