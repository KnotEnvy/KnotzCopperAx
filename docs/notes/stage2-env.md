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

## Round 4 (REDIRECTED composition by orchestrator)
- r4 start: belt on the CREST (far slope drops to water 3.5 m behind the belt, near rim curls to water), FEW HUGE
  plates (vertebral 7 m row on the belt, costals behind, marginals at the rim) with bold growth-ring bands, head always
  in frame (long procedural neck tube + GLB head placed per camera x far in the -Z mist, rim-lit, eye glow + blink),
  foreground foreleg sweep at the camera-side rim. Framing lowered (height 4.1 / look 1.5 / dist 15) so the sky strip
  can hold the head.
- r4 m1: shell.js REWRITTEN (crest profile: camber crown, far slope farY(d) to water ~z −5.5, near marginal curl to
  water ~z 3.7; plate lattice plate(x,w) vertebral PV 7 / costal / marginal PM 3.5 with soft-min rounded corners +
  zigzag V/C seam; geometric domes bulge(); material kcaShell4 stepped umber→olive→ochre→tan bands + thin growth
  lines + baked dome shading; ends(x) rounds front/back into the lake). herd.js aSc remapped. village.js: 6 low shacks
  at z −6.1 (wallH 1.75 rise 1.5), bridges between consecutive huts, no boardwalk, lantern poles at z −3.35, no
  ridge flags. tortoise.js REWRITTEN: GLB head S=14 placed along the BASE camera ray at ndc (0.22,0.6)→(0.18,0.56),
  dist 150→86 over focus x 4→64 (keeps it between stage card + P2 HUD, above hut roofs); head material fog=false +
  own haze + rim + tint/sat; eye glow sprite + blink; foreground leg (S 5, period 10.5, lower-right, foot z 5).
  stage2.js: FRAMING 4.1/1.5/15, zBand [-2.4,2.1], seam grass on far slope, foam obs neck_2/leg.
  Private vite :5174 PID 95816 (started r4). Tools: progress/tmp/stage2-dbg4/5.mjs (numeric probes).
- r4 m2: head visible screens 1-3 (warm, glowing eye) — screen 0 was veiled by fog banks at z −40..−150 → banks moved
  behind the head band (z < −150), far head dist 150→128, ndc y 0.65. Huts lowered (wallH 1.55 rise 1.25). Head tint
  1.4/1.05/0.66 sat 1.9 haze 0.1. Leg: no darkening (still reads lumpy/faceted up close — known issue).
  Verification → progress/shots/stage2-env/r4 (scr0-3, grid.png, clip/ 90f low+perf mp4+sheet).
- r4 m3 DONE: head visible on all 4 screens (screen 0: neck + head partly under the P2 HUD top edge). 0 page/console
  errors. dc 104-111, tris ~381-391k. progress → critic iter 4. :5174 (PID 95816) stopped; config kept.
  Open for r5: fore leg reads lumpy/faceted up close (needs a close-range leg in Blender: smooth scales, pale claws);
  screen-0 head could sit ~0.05 ndc lower to clear the HUD; belt plate tops a little uniform tan.

## Round 5
- r5 start: reproduced critic r4 in progress/shots/stage2-env/r5/pre (head = slender pale eel behind a hut roof, thin
  mouth line, no neck-to-shell join, fg leg = lumpy rock) — claims (a)+(b) CONFIRMED.
- r5 m1: Blender tortoise REBUILT (backup progress/tmp/build_env_stage2_tortoise.r4.py): massive near-horizontal neck
  (r 0.66→0.44 model units, deep folds), broad blunt head (cranium 1.24 wide, hooded brow, lidded eye R .15, wide short
  hooked beak, jowls + dewlap), NEW mesh `tortoise_rim` = carapace front (nuchal/marginal scallops, stepped growth-ring
  scute bands umber→olive→ochre→tan→core painted in COLOR_0, moss seams, wet band + barnacles, dark recessed body),
  leg r5 (smoother bigger scales, pale claws). Rig water line = model z −0.15 (WATER_Z). Build: full ~95 s, --fast ~45 s.
  tortoise.js: rig placed by world offsets per focus (far {ox 38, z −102, S 10, yaw −60} → near {ox 37, z −97, S 10.5,
  yaw −58}), root rides the lake (no more camera-ray head targeting); rim material neutral tint; eye glow sprite
  S*0.32, emissive lowered; leg S 2.8, shoulder offset from the foot (T.leg.shoulder = [dx,dy,dz] rel. foot).
  Tools: progress/tmp/stage2-tour5.mjs (KCA_T overrides + ndc probes), stage2-final5.sh. :5174 running (started r5).
- r5 m2 DONE: verification progress/shots/stage2-env/r5/{tour (scr0-3 + grid.png), clip (90f mp4+sheet, screen 0),
  low, perf}. 0 page/console errors. dc 104-105 (low 71), tris ~344k, realtime headless fps 4 (contended machine).
  Every screen: carapace front (bold growth-ring scutes) top-right + massive neck from under the rim + broad head with
  lidded amber eye, hooked beak. Screen 0 also: clawed foreleg rakes the near water lower-right (5 pale claws), splash
  bursts toned down (1.2/1.3). :5174 stopped; config kept. progress → review iter 5.
  Open for r6: head ~1 hut in size (2 huts won't fit above the roofs in the default framing); on screen 0 the beak is
  behind the hut roof; the leg covers the lower-right lane ~60% of its 9 s cycle; head + rim a bit low-contrast
  against the pale sky (maybe a darker hide or a stronger rim light).

## CRITIC checkpoint — round 5 (iter 5)
Verdict: FAIL, avg 5.5 (craft 6, lighting_render 5, readability 5, juice_feel 6, fidelity_to_brief 5, innovation 6).
Captures: progress/shots/stage2-env/critic-r5/{tour/scr0-3 + grid.png + crops.png, clip (60f step33 sheet+mp4), low, perf}
(p1=brann p2=seraphine bot=1, private vite :5189, stopped). 0 pageErrors/consoleErrors on all runs. perf realtime headless
fps 8, dc 112 high / 75 low, tris 407-467k high / 273k low.
Blind progress/compare/stage2-env-r5 (A=Towerborne, B=GA Turtle Village, C=ours scr1): A 9 > C 6 > B 6(period) —
ours below the modern reference.
Gap: head/neck reads as a separate grey animal in the lake behind a hut (no in-frame join to the deck, half under P2 HUD);
belt plates read as terraced paddy mounds; screen-0 foreleg occludes lower-right lane for the whole clip.
Secondary: heavy bloom/sun-glint glare on the far-left water and hazy desaturated grade flatten depth; screen-3 splash
is a cluster of soft round white puffs over the lane (cotton-ball VFX); dark seam edges on plates show stair-step aliasing.

## Wave C1 r6
- Start: read shared brief/coord/design/contracts/perf; progress building iter 6. Baseline captured on :5190 RTX 5070, no page/console errors. Perf-before High combat 8.24 / boss 8.71 ≈1650 Ti ms (12 clean samples each), 134/136 calls, 510k/545k tris, zero new programs. Existing passPx 9.94/8.94 and CPU max 83/55 ms exceed PERF.md stricter limits; no claim of whole-stage perf completion.
- Milestone 1: broad stepped scute bands removed in favour of interrupted thin growth lines, worn muted horn, chipped seams, spreading moss/lichen and satin roughness. Plate relief reduced, far carapace widened to receive the neck. Stage-scoped water roughness/env reflection, sky sun energy, bloom, shafts and spray/splash sizes reduced. Foreleg moved to far water below shell height. Close neck composition under inspection; all work remains in stage-owned files.
- Milestone 2: same-material nuchal hood overlaps the widened costal deck and covers the close neck root; detached GLB rim hidden, huts shifted to frame edges. CPU probe of actual GLB foreleg geometry at the stroke apex: bounds y max -0.793, z max -10.009 versus playable z min -2.4 (7.61 m behind the lane), so the entire lower stroke is below the playfield. Probe progress/tmp/stage2-r6/leg-bounds.mjs. Capture tour queued behind Performance exclusive; visual acceptance pending.
- Milestone 3: inspected all three draft-tour PNGs. Glare and near-leg obstruction removed, neck/deck join visible; first close head was too large/back-facing. Runtime pose sweep (poses/head--55.png vs head-55.png) established the correct neck-local head yaw; reduced scale 5→3.8, turned head toward camera and lifted it to expose beak, reduced eye emissive. Sharpened narrow scute cracks and weathered edges; reduced high-frequency bump noise. Final tour/fight/perf now queued/running.
- Verification: final tour and 60-frame step-33 mid-stage bot fight run on RTX 5070 with zero pageErrors/consoleErrors. Greyscale fight still inspected: light skin/metal silhouettes and contact shadows separate from the quieter mid-value shell, including the formerly washed-out left lane. Filmstrip and decoded frames 53–56 inspected: clipcheck's two spikes (1.78/1.85 s) are impact camera shake/CA during the combo; zero freezes, flashes or blanks. Fight evidence: r6/fight/{fight-still.png,fight-greyscale.png,sheet.png,clip.mp4,clipcheck.json}. No Blender rebuild or shared renderer/VFX edits were needed; existing sculpt reused with stage-owned staging/material changes.
- Perf-after High 1080p: combat 8.33 / boss 9.19 ≈1650 Ti ms, 12 clean samples each, versus 8.24/8.71 before. 137/138 calls, 508k/542k tris, zero new programs; below ARCHITECTURE §8 calls/tris and PERF GPU budget. Separate before/after runs share the working tree with other teams, so this is not an isolated A/B attribution. Existing passPx 9.94/8.94 unchanged; CPU max 58/84 ms (normalized) remains Performance-owned. Reports under r6/perf-{before,after}/summary.md.
- Capture note: boss-only scenario's many 75 ms steps incurred Game.flushPending's 8+2 s waits while the tracked boss intro was awaiting sim ticks. Stopped that owned capture (PID 520375) and switched the private scenario to one 9000 ms advance plus 4500 ms wall-clock wait for the DOM banner. No shared timing code changed.
- DONE r6: inspected final boss/boss-arena.png after banner fade (normal gameplay, two bot heroes and both Captains). Final review set: tour/opening.png; fight/fight-still.png; boss/boss-arena.png; fight/fight-greyscale.png; fight/sheet.png and fight/clip.mp4. All 1600×900 stills, RTX 5070, zero page/console errors. Syntax checks and whitespace check (CRLF-aware) pass. Progress → critic iter 6. No commits; all owned capture/perf processes exited. Remaining caveats: same camera-relative head/hood composition across scrolling screens; existing coarse eye sculpt is unchanged. GPU budgets pass, while existing pass-pixel/CPU maxima remain with Performance.

## Wave C1 r7
- Start: read C1 shared rules/coord/contracts and all three r6 verdicts; viewed opening, fight, shell crop and boss arena. Progress building iter 7. Fresh before perf on RTX 5070: ≈1650 Ti combat 8.24 / boss 9.29 ms, 12 clean samples each, 0 new programs, 137/138 calls. Existing passPx 9.94/8.94 remains above the stricter PERF budget.
- Milestone 1: replaced soft rounded plate lattice with large straight-sided hexagonal scutes and a flat crown/narrow bevel profile; warm ochre/umber horn, spaced incised growth grooves, seam-only moss/lichen. Raised the shoreline's marginal cross-section into a thick shell edge. Added nine bevelled collar scutes and a recessed open sleeve around the neck; old hood remains as the overlapping skirt. Removed cross-lane warning pennant strings and broken rail stubs; shifted warning posts inward and far lanterns back. Reduced fine shader detail (noise texture already had linear filtering/mips). First visual verification pending.
- Milestone 2: first opening PNG inspected (draft-opening/shot.png), no page/console errors. Hexagonal plate boundaries, growth lines and a warm deck now read distinctly from the cooler village; shoreline has a raised marginal row. Found an exposed back edge of the dark collar sleeve and replaced it with a fitted arch return. Added metre-scale horn mottling, sparse branching cracks and derivative-filtered fibres; every moss/lichen term is restricted to the seams. Opening ground-height probe, 60-frame fight and the required boss_stage scenario running.
- Milestone 3: inspected the refined opening, fight sheet and boss_stage intro_6 still. Collar sleeve protrusion fixed; no pennant/plank obscures the boss fight. Initial fight clipcheck: no freezes/flashes/blanks; flagged impacts visible as hero jumps/combo shake. Final adjustment lowers plate relief and marginal ridge bulk, adds broad umber weathering and finer jagged splits. Re-capturing all three views plus a fresh perf-after; capture queue currently shared with other teams. The ground probe in draft-opening2 sampled 320 lane positions: 95% within 1.98 cm of analytic height, max 5.68 cm at a scute groove; rerunning for the final lower relief.
- Final visual verification: opening/opening.png, fight/fight-still.png + fight-greyscale.png, boss-arena/intro_6.png (tools/scenarios/boss_stage.mjs, BOSS_AFTER=6), and crops/{deck,rim,collar}.png inspected at native resolution. All captures: RTX 5070, zero page/console/game errors. The large horn scutes and growth grooves survive greyscale; hut roofs and neck sit below the warm deck's value, while fighter silhouettes/contact shadows remain legible. Collar opening is fitted around the neck without the exposed sleeve. Main deck is flatter; near edge has a separate bevelled marginal row. Foreleg/glare fixes retained. No Blender rebuild needed.
- Final fight: 60 frames at 33 ms, sheet + MP4. Clipcheck: freeze 0 / flash 0 / blank 0, eight motion spikes (frames 26–28, 38, 53–54, 56–57). Inspected surrounding frames in fight/impact-inspection.png: jump/contact camera motion, hit sparks and chromatic shake; no shell/collar pop. Ground probe: 320 points, max 4.31 cm / p95 2.30 cm analytic-vs-mesh difference at narrow grooves. JS syntax and CRLF-aware diff checks pass.
- Perf-after DONE (High 1080p): ≈1650 Ti combat 8.04 / boss 9.19 ms versus before 8.24 / 9.29; 12 clean samples each; 0 new programs; 137/138 calls unchanged; 548k/580k tris (before 508k/542k). CPU normalized max 46/49 ms. Existing passPx 9.94/8.94 remains over PERF's ≤8 budget. These separate runs share other teams' concurrent code, so small timing differences are not an isolated attribution. First after run stalled in openPage before sampling; stopped only owned PID 570370, ran doctor --cleanup, then a bounded retry completed normally (68 s load). Reports: r7/perf-{before,after}/summary.md.
- DONE r7: progress → critic, final review set under progress/shots/stage2-env/r7. No commits, no Blender invocation, no shared renderer/magic/gameplay edits. Remaining limits: regular procedural scute lattice and existing camera-relative head/hood placement/coarse eye sculpt; geometric ground-height approximation at narrow grooves (max 4.3 cm in probe); unchanged pass-pixel budget excess. Next: blind greyscale shell-recognition/modern-reference board review. All owned capture/perf processes exited.

## Wave C1 r8
- Start: read C1 rules, coordination tail, r6/r7 checkpoints, contracts and r7 board pack; viewed board fight/opening PNGs. Progress building iter 8. Ownership unchanged; no Blender needed for the runtime shell/collar material and geometry changes.
- Milestone 1: analytically shaded amber/olive radial growth bands replace engraved polygon contours; offset areola and narrow irregular seams, substantially flatter fused relief. Front rim now has a thin angular overhang and scalloped teeth. Segmented collar replaced by a continuous leathery fold; hut lashings/coiled fishing rope reuse merged geometry. Foreground warning lantern posts shortened to lip markers. Opening verification queued in foreground behind all six occupied slots; acceptance pending.
- Milestone 2: inspected draft-opening/shot.png (RTX 5070; no page/console errors). Darker keratin centres/borders and thin serrated front edge visible; found oversized collar flange and overly soft ring transitions. Reduced collar to the hood/neck envelope, sharpened analytic growth-band transitions and weather staining, reduced satin intensity, and cooled distant fog/grade. Final opening + analytic ground-height probe and board-matched 60-frame fight started in foreground.
- Milestone 3: opening2/fight showed overly graphic broad bands, so final shader reduces band contrast and adds derivative-filtered fine growth layers plus mip-filtered wear grain. Final opening inspected: thin fused shell, amber-to-olive scutes, continuous low collar fold, sharp overhanging teeth. Final evidence is under r8/final (earlier r8/opening and r8/fight are iteration evidence). Ground probe 320 points: max 2.52 cm / p95 0.86 cm, improved from r7 4.31/2.30 cm. Final fight/boss/perf running; no new runtime processes outside repository wrappers.
- Final verification: inspected r8/final/opening/opening.png, fight/fight-still.png and fight-greyscale.png, boss-arena/intro_6.png, and enlarged collar/rim/deck crops. Required board URLs/timings/crop rectangles are recorded in r8/final/pack.json. All captures used RTX 5070 and have empty pageErrors/consoleErrors/game errors. 60-frame step33 clip: freeze 0 / flash 0 / blank 0 / two spikes at frames54,56. Inspected frames53-57 in impact-inspection.png: combo impacts/camera shake/CA, no environment pop.
- Measured greyscale separation (fixed ROIs, no brightness-selection masks; coordinates + complete statistics in r8/final/fight/luminance.json): near-hero deck mean84.07/255 vs Brann skin150.43 (44.11% darker), Seraphine tunic121.34 (30.71% darker). Near-tan-enemy deck49.35 vs skin199.40 / tunic194.96 (75.25% / 74.69% darker). Linearized mean luminance separations70.19%,53.57%,94.29%,93.96%. Honest exception: Brann's dark red kilt71.32 is darker than near-hero deck84.07, so the 15% deck-darker test does NOT pass for every costume panel; black trousers/boots are not claimed to pass. Their silhouette/skin/trim still separates visually. No hero material changes made.
- Perf-after High1080p: ≈1650 Ti combat8.14 / boss8.81ms (r7 reference8.04/9.19), 12/12 clean samples each, 0 new gameplay programs, 135/140 calls,585k/635k tris, normalized CPU max35/40ms. Existing stage passPx9.94 is above PERF's≤8 criterion. Shared-tree changes from other teams mean this is not an isolated A/B attribution. Reports r8/perf-after/{summary.md,perfbench.json}. No added textures, render passes, lights or Blender rebuild; shader uses existing256² trilinear/mipped/aniso4 noise solely for wear, growth bands are fragment-analytic.
- DONE r8: syntax checks and CRLF-aware diff check pass; all owned capture/perf processes exited. Progress→critic. No commits. Runtime files changed this round: stage2.js,stage2/{shell,tortoise,village}.js. Remaining limits: regular underlying lattice, coarse existing head/eye sculpt and camera-relative placement; near-lip underside remains strongly shadowed; dark kilt exception and unchanged stage pass-pixel excess as above. Next is the final blind critic review, not a self-awarded PASS.

## Wave C1 actor exposure
- Targeted follow-up only; C1 status/iter stays closed at iter8. Read round5 stage1 actor fix and Enemy Art A/B. Baseline lineups/perf started before source edits, using repository capture launcher on :5190. Existing `charUniforms.kSceneGrade` can attenuate actor scene light without affecting shell/village/water, new programs or material/asset edits; stage build/dispose will own its lifetime. Runtime sweep pending.
- Sweep milestone: frozen current assets reproduce S2 baseline torso63.1/54.2/46.8/63.7% against S1 34.2/23.4/18.3/32.9%. Scene×.15 + key1.2 from stage1 direction gives36.1/23.5/18.3/32.5%; reduced left-facing key alone does not match the ladder. Implemented in stage2.js only: scene grade lifetime at successful build/dispose, stage1 key direction/intensity/wrap/studio/shoulder with stage2 ambient hue and rim hue retained. Final source, ogre, co-op still, environment A/B, unload and GPU checks pending.

- Final-source verification: `stage2-after/verification.json` confirms scene grade(.15,.15,.15,0),121 compiled programs/0 unlinked; explicit dispose then real `levels.load('stage1')` restores(1,1,1,0) and the original stage1 key,0 game errors. Scene lights/sky/fog/grade/shell/village/water are byte-unchanged in the task-local source diff. No actor assets/materials, renderer, VFX, magic, UI or other-stage source changed.
- Measurements use Enemy Art's unchanged `derive.mjs`: silhouette-mask neck-to-hips area mean (arm included), encoded greyscale divided by2.55. The area mean is the same value statistic used for their50%greyscale evidence. Different stage camera/pose/film-grain produce small differences from Enemy Art's original numbers. Delta is percentage points, not relative percent. Current PNGs/masks/boxes and full/half greyscales retained.

| Torso tier | Stage1 | Stage2 before | Stage2 after | After−Stage1 |
|---|---:|---:|---:|---:|
| marauder:straw | 34.2% | 63.1% | 36.4% | +2.2 pp |
| marauder:rust | 23.4% | 54.2% | 23.4% | +0.0 pp |
| marauder:violet | 18.3% | 46.8% | 18.5% | +0.2 pp |
| marauder:iron | 32.9% | 63.7% | 32.6% | -0.3 pp |
| thief:blue | 15.8% | 55.0% | 17.2% | +1.4 pp |
| thief:green | 18.5% | 62.7% | 22.2% | +3.7 pp |

All six torso bands pass ±8pp; four marauders max2.2pp, including dark violet18.5% and iron32.6%. Thief full figures (their original metric): S1 blue19.0/green21.7%, S2 before49.3/56.8%, after20.4/25.0%. These are stage-specific exposure measurements, not a claim that every viewing direction has identical lighting.

- Silver-ogre natural lineup: inspected native before/after +2×crop and800×450 greyscale. Neck skin fixed ROI[1059,326,32,20] mean202.89→105.61/255 (79.56→41.42%),p95 227.95→150.87,max230.03→211.01; no all-RGB≥240 pixels either side. This corrects the near-white appearance; baseline was compressed, not literally255-clipped. Iron retains a cool blue cast from its existing material/lake context but now has dark recesses and separate highlights. Stage1 natural ogre lineup is included for reference.
- Environment A/B: same final-source page, frozen pose/time, original actor settings restored in-page for BEFORE, all modelRoot actors hidden in both images. Film grain disabled only for this paired pixel test (the grade advances grain even on0ms renders). Final production grain remains unchanged. Rec.709 encoded mean, no brightness-selected masks:

| Environment crop [x,y,w,h] | Before /255 | After /255 | Relative change |
|---|---:|---:|---:|
| shell [140, 630, 400, 60] | 44.52 | 44.52 | 0.00% |
| village [50, 220, 355, 170] | 59.50 | 59.50 | 0.00% |
| water [440, 350, 110, 60] | 147.73 | 147.73 | 0.00% |

All three pass±5%; crop PNGs and raw stats in `measurements.json`. `stage2-after/matched-{before,after}.png` also shows the same pose with actors visible.

| High1920×1080 stage2 combat | Before | After |
|---|---:|---:|
| GPU ≈1650 Ti ms |9.19|9.29|
| Clean samples |12|12|
| Draw calls / triangles |147 /604k|147 /604k|
| New gameplay programs |0|0|
| Pass pixels1080p |8.94|8.94|
| Overdraw mean/p95 |2.32/5|2.32/5|
| JS max, laptop-normalized ms |107|121|

Separate non-exclusive shared-machine runs; +.10ms is not an isolated statistically significant GPU regression. Both below12ms target. Existing passPx8.94>8 and contended CPU maxima remain; not a whole-performance PASS. No new shader source, light, pass, material or per-frame traversal was introduced.

Commands (project root; `N=/home/knotz2/.local/share/fnm/aliases/default/bin/node`, `R=progress/shots/stage2-env/c1-actors`):
```sh
# Before source edit; first run stage1, then stage2 sweep (includes untouched baseline)
$N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=1' --warm 0 --scenario progress/shots/enemies-art-1/c1r4/lineup.mjs --out "$R/stage1"
$N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&seed=1' --warm 0 --scenario "$R/sweep.mjs" --out "$R/stage2-before"
$N tools/perfbench.mjs --dev --stages 2 --phases combat --samples 12 --out "$R/perf-before"
# Repeat this natural Enemy Art scenario before/after; stage=1 with ogres-stage1 for reference
KCA_PRE=3600 KCA_SPAWN='ogre:green,ogre:red,ogre:silver,viper:jade,viper:crimson,marauder:straw,marauder:iron' $N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&seed=1&nocache' --scenario progress/shots/enemies-art-3/qa/lineup.mjs --out "$R/ogres-after"
# Final source verification, actor/environment A/B and transition cleanup
$N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&seed=1' --warm 0 --scenario "$R/verify.mjs" --out "$R/stage2-after"
$N tools/perfbench.mjs --dev --stages 2 --phases combat --samples 12 --out "$R/perf-after"
$N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=1&pots=0' --warm 0 --scenario "$R/fight.mjs" --out "$R/fight-combat"
for D in stage1 stage2-before stage2-after; do $N progress/shots/enemies-art-1/c1r4/derive.mjs "$R/$D"; done
$N "$R/measure.mjs"
PB_OUT="$PWD/public/_bench/stage2-c1-actors" $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
$N --check src/levels/stages/stage2.js
```

- Final co-op contact still: `fight-combat/fight-0.png` (native1600×900), plusfight-1/fight-3 inspected. Both Brann's dark boots/bracers and Seraphine's dark trousers/teal armour retain edges and shaded form against the shell; their bodies briefly overlap from gameplay depth positions. `fight.json`:11 real hit events,0magic casts, both heroes attacking; no fabricated pose/material changes. Earlier `fight/` captured the approach before async spawns closed in and is not the mid-fight evidence. The final scenario advances30×100ms after the initial7s to permit wave spawning and contact. No MP4 was required/produced.
- DONE targeted fix: production build in isolated `public/_bench/stage2-c1-actors`, JS syntax and scoped whitespace checks pass. Eight capture reports RTX5070,0page/console/game errors and0warnings. Owned stage2 source/actor-asset hashes unchanged throughout final verification. All owned capture/perf/build processes exited. C1 stage2-env status=`critic`,iter=8 left unchanged; progress note only. No Blender, new server, shared source edits or commits. Evidence index=`c1-actors/pack.json`; interactive matched comparison=`c1-actors/review.html`. Remaining limits are the existing cool silver-ogre iron hue and shared pass-pixel/CPU budget excesses; environment art limitations remain as documented in r8.

- Final handoff audit caught concurrent shared-renderer edits after the above captures: characterLook adds a1.5→4m close-camera rim fade and program key4c→4d; Lighting comment updated. Those files were not edited here. At stage camera distances the fade is1, but a fresh final lineup/lifecycle and GPU run are being checked under `shared-final` / `perf-shared-final`; original isolated evidence remains intact.

- Shared-renderer follow-up: GPU remains9.29ms≈1650Ti,12clean,0new gameplay programs. The first supplemental `shared-final` diagnostic imported the unversioned characterLook URL while Vite had timestamped the live module, so it measured/mutated a second unused uniform singleton (key0,scene1); its environment A/B and cleanup probe are INVALID/superseded. Production stage2 import is correct. Fixed only the private `verify.mjs` to import the actual resource URL already loaded by the page; rerun=`shared-final-verified`. The original `stage2-after` probe had key1.2/scene.15 and was valid. Enemy Art's unchanged lineup script still logs the unversioned module; use the wrapper's `verification.json.setup` for the authoritative runtime uniforms.

- Shared-renderer final VERIFIED: `shared-final-verified` uses the actual timestamped uniform singleton. Scene(.15,.15,.15,0),121programs/0unlinked; dispose and real stage1 transition restore(1,1,1,0),0errors. New torso values straw35.6/rust23.7/violet18.6/iron32.5/blue17.4/green21.8% (vs same S1 reference; max3.3pp). All three environment crops are byte-identical,0.0% mean change (`environment-crops.json`); no claim of full-page byte identity including UI/outside-ROI content. Fresh `perf-shared-final`:9.29ms≈1650Ti,12clean,0newprograms,147calls/604k,8.94passPx; JSmax113ms. Fresh isolated build passes. Shared-final source hashes unchanged at completion; all owned processes exited. The original measurement table remains the isolated before/after, with this supplemental run showing compatibility with Heroes' concurrent close-camera rim change. Exact recheck commands are the final verification/perf commands above with output directories `shared-final-verified` and `perf-shared-final`.

## env-r33 first-build release (2026-10-30, integration Opus 5.5) — promoted (village + corrected water; donor shell)
- Village (`stage2/village.js`): four supported, lashed hut families at the rear/side (drying frame, thatched lean-to, plank
  awning deck, net rack), spreader feet + lashings on every stilt/post; duplicate rope draw removed. +17.3 k tris / +2 draws
  High, +9.2 k / +2 Low.
- Water (`stage2/water.js`, `stage2.js`): the first build's foam was rejected (angular white sheets: broad saturated births +
  a per-vertex crest term thresholded across 2.4 m triangles). One bounded correction: porous, domain-warped cellular foam
  that hugs the real scalloped lip only in active surge stretches, thin fragmented strands that die within ~1.5 m, ≤ 0.8 mix,
  no crest term, never emissive.
- Shell/neck: donor `shell.js` / `tortoise.js` retained (both Sol pairs rejected). Bullseye rings and the rectangular
  neck-side patch REMAIN — known gap for board r9 / the single fix.
- Numbers: 10/10 matched windows identical to baseline (every sample + end, both Captains windows with default boss fade),
  0 errors. Low ≈1650 Ti max 8.62 ms (base 8.52); native High max 1.88 ms raw (base 1.86). The first build's late 1P Captains
  difference is a timing-selected bistable end state (an unmodified build flips to it under a different harness); see
  `progress/tmp/env-r33-first-integration/Stage2-release.md` §3.
- Evidence: `progress/shots/stage2-env/env-r33-build-release/INDEX.md` (panels, crops, foam strips START|FIRST BUILD|FINAL).


## r33 single fix integration — material fallback, Astra geometry withheld
- Selected the exact Fable shell material and retained the original hood/collar geometry. The only tortoise source change is `shellMaterial({ worldSc: true })` on the hood. Same-time native/true-close A/B/C comparison rejects Astra's combined hood: projecting flap/blanket, angular green neck join and uneven upper silhouette remain with final material. Its technical pass does not override that rejection. No broad correction or additional fix round.
- The common world field removes the bullseye/chart discontinuity; broad centres remain plain and the original straight skirt/green collar panel remains unresolved. First-build water/village/stage2 hooks and frozen GLB are unchanged; foam is not claimed improved. No actor/head/neck-skin/leg/rig/animation/shared-render/Stage4 edits.
- Preserved 2,650 hood+collar vertices / 4,992 triangles / 2 draws and all original buffers. Repeated 702-pose selected preservation gives zero bone/geometry delta; the withheld combined mesh separately passes 702 poses and 18 actual indexed contact tests. Shell analytic audit: 495,950 evaluations, zero delta; shell buffers and small-herd shader/uniforms identical. Projection near-rim teeth/under-curl remain outside the world-field contract.
- Engine update diagnostic, 702 poses: p50 0.000, p95 0.100, max 0.100 ms (0.1 ms browser timer resolution; baseline p95 0.100). Warm engine construction 18.0–29.2 ms; original update path retained. Allocation, constructor/disposal, shader-cache, finite/bounds, real ring-out/splash and hero-safety checks in runtime-audit.json. No new dynamic fitting cost ships.
- Same-session frozen A/B: all-stage Low max 9.19 ms approximate1650Ti; Stage2 8.62 ms. High Stage2 max 1.88 ms raw5070 at verified 2560×1440 BOTH arms. 1,200 Low +240 High clean samples; no measurement rejections. Low viewport1920×1080 uses preset buffer1536×864. Zero Stage2 new programs/errors; one unchanged Stage3 magic-chip fade variant disclosed. Shared render/magic JS spikes remain (Low all-stage max candidate195/base329.8 ms; High candidate176.4/base212.6); GPU pass is not CPU smooth-frame certification. BOTH arms freeze first-build Stage4; parent must close final combined-scenes Low after Stage4 release.
- Nine matched baseline/selected windows: all4screens 1P/2P, all3heroes, both actualCaptains, Low, color/gray and sampled neck/water/boss motion; no new page/console/game/GPU errors. Brann POSITION accessor min/max warnings inherited. Fresh mixed display-ROI means span -8.29…+11.74/255; these include actors/props and are not contrast certification. Reused exact-source dry albedo probe is explicitly labeled; do not repeat Fable's incorrect ±2 claim.
- Evidence: `progress/tmp/env-r33-stage2-fix-integration/HANDOFF.md`, `evidence/gates.json`, `live-SHA-manifest.json`; captures/index: `progress/shots/stage2-env/env-r33-fix-release/INDEX.md`. First/final native panels: `panels/material-scr2-1P-seraphine-native.png`; start/final: `panels/s2-scr2-1P-seraphine-start-vs-final.png` and `panels/s2-scr0-1P-brann-start-vs-final.png`; three-arm close gate: `panels/selection-close-three-arms.png`. Single source-pair promotion followed by default-live 1P/2P smoke and exact byte/key/GLB verification. Final r10 belongs to parent; no second fix.
