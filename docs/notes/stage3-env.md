# stage3-env — Eaglespine Skies (env + level script) notes / checkpoint

Owner: stage3-env agent. Owns src/levels/stages/stage3.js, src/levels/stages/stage3/**, blender/build_env_stage3*.py,
public/assets/models/env_stage3_*.glb, public/assets/textures/env_stage3_*.

## Design decisions (iter 1) — learned from stage 2 (creature must read in EVERY default frame)
- The eagle is the ARENA: a fixed-camera fight (all screens share the same x range, camera focus ~const) so the whole
  bird is always framed: tail fan left edge, broad feathered back = belt, neck + head + hooked beak at the right edge,
  far wing rising behind the belt, near wing sweeping under the lower frame. Motion comes from the WORLD streaming past
  (clouds below, spires, wind streaks) toward -X; the eagle flies +X.
- Eagle geometry = JS-procedural merged feather geometry (one draw per layer) in eagle-local space with vertex-shader
  deformation (wingbeat bend, wind flutter, foot ruffle). Head + neck = Blender GLB env_stage3_eagle.glb (fallback proc).
- Ring-outs: near edge (zMax) outside the near wing root (tail side + shoulder side) — pale edge feathers + wind streaks.
- Arrivals: foes drop onto the back from above (opts.s3drop) or climb in from the tail/neck (enterFrom).
- Screens: onEnter of the middle screen = bank through a stone arch (camera roll drama + world roll); last = Serpent Keep.

## Status log
- iter1 start: notes created.
- m1: files written: stage3.js, stage3/{feathers,eagle,sky,ringout,fx}.js, blender/build_env_stage3_eagle.py →
  env_stage3_eagle.glb (neck/head/jaw, full build ~3 min, --fast ~1 min, --preview → progress/tmp/stage3_eagle_preview.png).
  Private vite :5186 (config in session scratchpad vite.s3.config.mjs, no vite import). Scenario progress/tmp/stage3-look.mjs
  (KCA_TARGET screen fast-forward, KCA_SHOTS, KCA_CLIP). First captures i1a/i1b: 0 errors, dc 79, tris 347k; eagle reads
  (far wing upstroke + splayed primaries, head at right). Fixed atlas V offset (rows were swapped → rectangles).
  Tuning: deck feathers smaller/darker, wing rows jittered/toned, far amp .19, cloud sea = 3 shell layers, spire strata.
- m2: thief escape: fleeing thieves pass the walls and leap off the eagle (removed after 1.6 s) — otherwise the wall clamp
  pinned them and waves never cleared. Ring-out verified (progress/tmp/stage3-ring.mjs: foe knocked at the near rump lip →
  _s3ringout takeover, dead, falls). Spires pushed back (z ≤ −70), wisp layer disabled (read as horizontal smears).
- r1 DONE: progress/shots/stage3-env/r1/{clip (s0_0 3 s, s0_1 9 s stills + 90f step33 mp4 + sheet), low, perf};
  i1e_grid.png = screens 2 (arch bank) + 3. 0 page/console errors everywhere. High dc 80 / 355k tris, low dc 56 / 265k,
  realtime headless fps 9 (contended machine). :5186 server stopped.
  Open for r2: far-wing covert rows still read as stepped slats at grazing angles (try continuous covert "blanket" under-
  layer painted with feather pattern + fewer, bigger coverts); neck feather rows read as rings; Serpent Keep barely visible
  until the finale; magic dramas (other systems) shift the fixed framing — fine; HUD shows "STAGE 5" (arcade number, not ours).
- r2 start: framing fov32/d13.2/h4.3/look1.45, FOCUS_X 0.6, WALK_X0 -5.9, neck wall 2.7..3.6; pale 'down' lane (FT.edge cool tint) along spine + darker mantle; rim 0.62. vite :5186 running.
- r2 m1: framing final fov32/d13.4/h4.3/look1.6, FOCUS_X 0.9, WALK_X0 -5.6; head pose scale .82 yaw -52 lean +0.3 (EAGLE.head.lean, reared + turned to camera → beak in frame). Stills r2/d OK (heroes ~23% frame, pale lane reads). Probe progress/tmp/stage3-head.mjs. Next: clip + 50% thumb check.
- r2 DONE: progress/shots/stage3-env/r2/clip (s0_0/s0_1 stills, s0_1_half thumb, 90f mp4 + sheet), 0 errors, dc 80 / 356k tris. :5186 stopped. Open: neck ring rows, far-wing stepped slats, WALK_X0 fights hug the left frame edge; cream-tunic marauders have less contrast on the pale lane.

## env-r32 first build — scene / sky / light (Opus 5.5 xhigh, 2026-10-28) — PROVISIONAL, DONOR FEATHER CODE STILL LIVE
> **Superseded by the release section below** ("env-r32 combined integration + release"). Kept as history. Two items in
> this provisional pass were changed at integration: (1) the spire **+20 % albedo lift was REJECTED** (it broke the owner
> rule "never brighten an albedo for contrast"; the parent review caught it) and replaced by hue-only bands at ≤ donor
> luminance; (2) the sun/hemi/env/actor-key values and the `toneEagle` feather-rim factor were retuned for Sol's dark
> feather pigments. The released values are in the release section.
Status: scene candidate in the live tree (`stage3.js`, `stage3/sky.js` only). Not promoted, not boarded, no commit.
`stage3/feathers.js` and `stage3/eagle.js` are still the **donor (r2) feather code**: the pale cream spine lane (FT.edge
"down" feathers placed in eagle.js), the gold atlas fringes and the slat-like wing coverts are unchanged here. Sol's
feather/eagle candidate is separate (progress/tmp/env-r32-stage3-feathers/) and gets applied later in a separate
integration task by the release owner. Handoff: progress/tmp/env-r32-stage3-scene/HANDOFF.md.

Actual Wyrm Rider baseline (gap from the round baseline closed BEFORE any edit): progress/tmp/env-r32-stage3-scene/
scenarios/s3_boss.mjs (god bots, debug-kills the screen-3 wave foes until the boss wave spawns, 3 s intro + 16 s fight
at 200 ms, per-frame rider/mount state log in boss_frames.json; a stage-id guard rejects runs where the boss import
failed and the flow moved on to stage 4). Baseline: progress/shots/stage3-env/env-r32-build/baseline-boss/
{s3-boss-1P-brann, s3-boss-2P-seraphine-gorrim} — rider seated on the Cinderwyrm, fireball arcs in flight, bite,
wyrm leap, knock-off arc (2P f59-62). The 1P run is deterministic (same move timings before/after → pose-matched frames).

What changed (value plan: cool air → muted cool stone → dark warm-umber eagle → softly lit spine → warm-keyed fighters):
- Sky: the sun sits just inside the top-left corner, so the whole visible horizon is `horizonSun` and `sunGlow` washed
  the frame peach — both cool/low now (horizonSun #a0aaba, glow 0.4); horizon/top/zenith/bottom and sky clouds blue-grey.
- Cloud sea / puffs / haze (COLORS): blue-grey lit crowns + slate troughs + blue-grey haze; the sky shaders' sun forward
  scatter colour dimmed (#b8a084) so warm cloud rims stay sparse; under-eagle puff banks alpha 0.8 (soft mid plane
  behind the fighters, fewer fragments). Sun flare 0.85/0.4 → 0.45/0.18. Wind streaks cool; ring-out lip streaks unchanged.
- Spires / arch: cool grey stone (old sandstone bands desaturated to 22 %, cooled, spires +20 % so the near ones stay
  lighter than the eagle — **REJECTED at integration, never shipped**: that +20 % was a contrast-driven albedo lift,
  15–17 % above the donor sandstone luminance; see the release section's albedo audit), muted moss caps; spires get their own view-distance haze in the material (1 − e^(−d/350) × 0.6
  toward the haze colour) because scene fog must stay far for the keep finale. Fog: blue-grey, near 50 / far 1200,
  depthGrade cool desaturation (no dimming).
- Scene light: sun lower and dimmer (2.2, dir [-0.62, 0.42, 0.66], grazing the deck, fronting the fighters), warm-neutral
  hemi/fill/rim (blue ones greyed the umber feathers), env 0.26. Grade: warm darks / neutral lights split (the umber eagle
  sits in the shadow band and keeps chroma; the unlit sky stays cool), saturation 1.12, contrast 1.12.
- Fighters: actor-only key 3.9 warm (#ffe2c0), wrap 0.3 (more directional), ambient 0.44, rim #ffd8a8 0.7. No albedo
  floor added (key.albedoFloor stays 0); actor albedos/materials untouched.
- Stage-local eagle light response (`toneEagle`, stage3.js): the feathers' built-in tip rim (uS3Rim, gold Fresnel × albedo)
  × 0.3 and neutralised (#f0d6b4); head/neck rim (uHRim) × 0.5. Uniform-only, applied to whatever the eagle exposes, so it
  also works with new feather code — re-check the factor at integration (Sol's atlas may change how much rim is needed).
Unchanged: framing/camera/head pose, sky motion, arch bank, keep finale, waves/hazards/ring-outs, GLB
(7b9235f4…9aac0), feathers/eagle/fx/ringout JS, no new lights/passes/shadow casters.

Numbers (L*, pose-matched 1P boss frame 26, before → after): sky 74.5 → 66.2 (b* +25.6 → −8.3), far wing p50 39.9 →
31.4 (still umber, b* 17.8), deck 63.4 → 50.1, spires 64.1 → 56.4 (b* +24.5 → −5.1), Wyrm Rider 56.4 → 56.8 (actor value
held). Screen 0 2P: sky 72 → ~62-69, cloud sea 74 → ~62, lane 66 → ~51 (donor albedo), front mass 31 → ~20.
Perf (same-session A/B vs progress/tmp/env-r32-baseline/dist-base, Stage 3 only, GLB identical): Low 1080p ≈1650 Ti
reveal/combat/cast/boss 7.66/7.85/7.18/6.70 ms (base 7.66/6.99/7.66/7.28), A/B 1.00/1.12/0.93/0.93, 20/20 clean, 0 new
programs, calls ≤ base; the combat 1.12 was frame-content noise (repeat ×2: 0.971 / 1.019, cand 7.66 ms). High 1440p raw
RTX 5070 1.12/1.10/1.05/1.00 ms (base 1.12/1.11/1.05/1.04), A/B 0.995/0.992/1.015/0.962. Gates (Low ≤ 12 ms ≈1650 Ti, High
≤ 12 ms raw) pass for Stage 3; combined all-stage gates come later. ERR_NETWORK_CHANGED blips (host network churn) broke
a few runs/asset fetches; every affected run was rerun clean (logs in progress/tmp/env-r32-stage3-scene/rejected/).
Set pieces: arch sweep + bank intact (candidate-setpieces/arch_sweep_strip.png; the near arch reads warm-lit grey-brown
stone); keep finale pull-back plays; the keep stays a faint far silhouette — fog 50/1200 vs 60/1500 measured identical in
the keep zone, so the fog change is not the limit.
Panels: progress/shots/stage3-env/env-r32-build/panels/{screens_1P,screens_2P,wyrm_rider,value_bands}_before_after.png.
Known gaps: (1) the donor pale lane is now the only beige band and dominates the boss camera's lower half (Sol's feather
work; my lighting took it from L* ~66 to ~50, target 30-45); (2) gold atlas fringes still outline every feather in the
foreground mass; (3) front body mass is dark (L* ~20, bottom of the 20-35 target; hemi/env lifts barely moved it);
(4) neck ring rows unchanged (GLB, out of scope).

## env-r32 combined integration + release (Opus 5.5 xhigh, 2026-10-28) — DEFINITIVE, PROMOTED
Status: **PROMOTED 2026-10-28 21:47:56** (4 Stage 3 sources installed by hash-checked temp + rename, CRLF kept). No GLB
written, no commit, no board. Brief: docs/notes/c2-briefs/env_r32_stage3-env_integrate.txt. Scratch + reproduction:
progress/tmp/env-r32-stage3-integration/ (HANDOFF.md). Evidence: progress/shots/stage3-env/env-r32-release/ (README.md).
This section supersedes the provisional scene-pass section above.

Hashes (sha256). Pre-round donor = d58a7801 = 44926e0f for Stage 3; pre-integration live = scene pass + donor feathers.
| file | pre-round donor | pre-integration live | released (live = frozen final) |
|---|---|---|---|
| src/levels/stages/stage3.js | af608749…8b3a | b4d2f7b8…7c50 | 2326b4b720ad316475fc53010d80be154c7dc12bbcd8fc43688117ff0645d029 |
| src/levels/stages/stage3/sky.js | dfd635d0…17f8 | 344f09be…ab45 | c5e9b148828697e5b9b826b5185d88b3116b2fd27e6022df5f4254247b507a07 |
| src/levels/stages/stage3/feathers.js | 08d7770d…a310 | 08d7770d…a310 | 1fc63e22f8981ca609bb7eb490e6fcd6650a3549f6fd764f760fe9e32378fcaa (Sol candidate, byte-identical) |
| src/levels/stages/stage3/eagle.js | 8253b098…9f66 | 8253b098…9f66 | 456d3850ce82796f2c85a4e1e93a7385c5ef679b71c348b750ef35bb43e19e28 (Sol candidate, byte-identical) |
| public/assets/models/env_stage3_eagle.glb | 7b9235f4d5b7dc4a8c2d89e89e071b1b69ca0870aa298ceb2dd0673010d9aac0 | same | UNCHANGED |
Stage 3 fx.js 601fc04b… and ringout.js abdc0b43… unchanged. Stage 5 files/GLBs untouched by this task (see HANDOFF for
the concurrent Stage 5 fix-round edits made by another owner).

What the release is: Sol's r32 feathers.js/eagle.js (dark umber pigments, 334 cream spine-lane cards → normal contour,
92 real hazard-lip cards kept, quiet pigment-bound satin, grouped covert variation; 49,640 procedural tris / 7 draws
unchanged) + the scene pass's cool sky / cloud / haze / fog / grade + these integration changes:
1. **Spire albedo boost REMOVED (mandatory review correction).** The scene pass had lifted the spire bands +15–17 % above
   the donor sandstone luminance ("+20 % so near spires stay lighter than the eagle"): a contrast-driven albedo lift,
   against the owner rule. Final bands keep only the cool, desaturated HUE: each band's linear RGB is the scene-pass
   colour scaled to 0.96–0.966 × the donor band's linear luminance (channels rounded down). The spire moss blend weight
   goes back to the donor 0.8 (the scene pass's 0.6 let bright bands show through and lifted moss pixels up to 1.24×
   donor); its greyer moss colour stays (Y 0.220 ≤ 0.236). Separation from the eagle comes from light, the outgoingLight
   distance haze and fog depthGrade, never from diffuseColor. Audit (linear Y = .2126R + .7152G + .0722B):
   | group | donor | Y | rejected scene pass | Y | ratio | final | Y | ratio |
   |---|---|---|---|---|---|---|---|---|
   | spire band 0 | #8a5a3a | 0.1302 | #736a6b | 0.1501 | 1.153 | #6a6162 | 0.1250 | 0.960 |
   | spire band 1 | #b0805a | 0.2541 | #9a9293 | 0.2953 | 1.162 | #8d8687 | 0.2446 | 0.963 |
   | spire band 2 | #6a4a36 | 0.0823 | #5c5557 | 0.0946 | 1.150 | #544e50 | 0.0791 | 0.962 |
   | spire band 3 | #c89a6a | 0.3643 | #b3adad | 0.4249 | 1.166 | #a49f9f | 0.3519 | 0.966 |
   | spire band 4 | #7a5842 | 0.1151 | #6b6467 | 0.1322 | 1.148 | #625c5f | 0.1108 | 0.962 |
   | arch band 0–3 | #9a6440 #c08a5c #7a5038 #d8a878 | .1635 .3016 .1016 .4396 | (kept) | | 0.951–0.958 | #7c6a66 #a08f88 #625552 #b9aba4 | .1555 .2890 .0970 .4212 | 0.951–0.958 |
   | spire crown vertex | (.32,.36,.16) | 0.3371 | (.28,.31,.26) | 0.3000 | 0.890 | (kept) | 0.3000 | 0.890 |
   | spire moss (shader) | (.2,.26,.1) w .8 | 0.2357 | (.2,.23,.18) w .6 | 0.2200 | worst px 1.243 | (.2,.23,.18) w .8 | 0.2200 | worst px 0.966 |
   CPU proof on the real module geometry (evidence/qa/sky-stage3-qa.json): spire ×3 + arch positions/normals/index
   byte-identical to donor, 0 vertices above donor luminance (max ratio 0.966 spires, 0.958 arch), every moss-blended
   pixel ≤ donor over all bands × strata/lit multipliers (0.348–1.288) × moss weights. Live probe: spire max vertex
   luminance 0.3518 (donor 0.3643).
2. **Rim reconciliation (no double dimming).** `toneEagle` no longer touches the feather rim (`featherRim: null`): Sol's
   material already carries rim .13 / sheen .08 bound by pigment, so the scene pass's ×0.3 + #f0d6b4 (tuned on the old
   gold .55 rim) would have dimmed it twice (and #f0d6b4 would have brightened Sol's sheen colour). Frozen-pose lookdev:
   built vs double-dim vs ×0.6 differ by < 0.1 L* (panels/lookdev/rim_variants_*). Sol's satin direction
   (-0.42, 0.3, -0.9) is the visible sun / rim-light side (rim light dir (-0.3, 0.45, -1)), so it stays.
3. **Deck light for the dark pigments (light only).** Combined as-built, the spine lane sat at L* p50 ~20 and the front
   body ~12 (the scene pass's dim, low sun was tuned to darken the old pale atlas). Released: sun back to the r2 high
   elevation dir (-0.5, 0.66, 0.56) at 3.2 (was 2.2 at (-0.62, 0.42, 0.66)), hemi 0.45 → 0.55, env 0.26 → 0.32, actor key
   3.9 → 3.4 so the fighters hold their value (lane p50 20 → 27, body 12 → 21, fighters ±1 L*). Fill/bounce lifts were
   tested and moved nothing (< 1 L*). panels/lookdev/deck_light_built_vs_final.png.
4. **Head/body transition (no GLB/geometry change).** `EAGLE_LOOK.headTint` #dcc8b4 multiplies the head material colour
   (every channel < 1 → it can only darken the pale donor vertex colours; guarded in code): the golden nape sits ~5 L*
   closer to the umber body. Head rim stays neutral × 0.5. Env-reflection change measured nothing and was dropped.

Gates (all PASS; numbers in HANDOFF):
- G1 (CPU): node --check ×4; Sol's harness re-run on the frozen arms (evidence/qa/procedural-qa.json: finite/unit-normal/
  UV/index/winding, deterministic, EAGLE/hull/membrane/deckY/groundAt (5,150 samples) and 180-frame motion identical,
  exports/API/uniforms identical, 49,640 tris / 7 draws, 1024 atlas, 92 lip cards, 48-pose deformation envelope);
  sky/stage3 scope QA above (stage3.js: only comments, COLORS, EAGLE_LOOK/toneEagle, lighting values, motes colour).
- G2 (captures): 32 runs + 2 ring-out v2 runs, BEFORE (frozen d58a7801) vs AFTER (frozen final), every screen 1P/2P
  tour+fight, actual Wyrm Rider 1P (Brann: intro fireballs, fireball f26 in flight, bite f76) and 2P (Seraphine+Gorrim:
  fireball f20, wyrm_leap f18, knock-off airborne f56), arch sweep + bank from t0, keep finale, ring-out at the
  camera-side rump lip + foot ruffle (30/30 frames with active uFeet), Low stills. All 0 page / 0 console / 0 game
  errors, 0 GPU events, 0 bad readbacks; identical draws/tris/programs per pair; boss move/event timelines identical in
  both arms (pose-matched). Live 1P/2P smoke on :5190 after promotion clean and ≤ 0.05 mean pixel diff from frozen.
- G3 (perf, same session, interleaved; base = dist of git archive d58a7801, cand = same + 4 files; BOTH arms load the
  promoted Stage 5 forms e4d8b564… + donor kit 9744a71b… + eagle 7b9235f4… on the normal public path — probes hash
  the actual responses): Low all stages × phases ≤ 8.71 ms ≈1650 Ti (max = Stage 4, identical code); Stage 3 Low
  7.66/7.85/7.18/6.90; High 1440p Stage 3 raw 1.11/1.14/1.08/0.97 ms. 20/20 clean samples on every row, 0 new
  candidate programs. Stage 3 Low boss read 1.074 in the first pass with mismatched content; the repeat with matched
  content (heat-maps) reads 1.021 [1.017, 1.024] with the base frame carrying MORE dust-FX overdraw → reported as a real
  ~+0.2 ms (≈1650 Ti) cost at the deck-filled boss camera, most likely the r32 feather satin terms. The scene pass's
  earlier 12 % Low combat A/B (scene-only, repeats 0.971/1.019) stays documented in its HANDOFF; here Low combat
  reads 1.013 then 1.001.

L* (CIELAB) on matched frames, BEFORE → AFTER: screen 0 2P f18 lane p50 53 → 30, flank 32 → 20, far wing 33 → 24, head
66 → 51, sky 71 (b* +20) → 62 (b* −8); boss 1P f26 lane 62 → 29, sky 77 → 66 (b* +24 → −8); screen 3 typical
frames (f0/f9/f27) flank ~28 → 19, lane ~55 → 31. Value-band shares: the > 80 band falls from 5–22 % (screens 0–2, boss; 0.3 % at screen 3) to ≤ 0.2 % of the frame
(panels/value_band_shares.txt). The blueprint's three planes now read in grayscale at half size
(panels/halfsize_color_gray.png).

Known gaps (for board r3): far-wing covert rows/slats still read in grazing views (construction limit, no redesign
this round); neck ring rows are the donor GLB; the head tint also warms the beak (reads dark brown-grey rather than
blue-grey); screen-3 frames during some wing/roll moments put the near flank at L* < 10 (f18 in both arms); the warning
lip and ring-outs sit at the left frame edge at the fixed stage camera (unchanged design: 92 pale lip cards + lip
streaks kept); keep stays a faint far silhouette; near arch reads warm-lit grey-brown (its bands are ≤ donor); deck lane
p50 ~27–31 is at the low end of the 30–45 target; Stage 3 Low boss +~2 % GPU.
