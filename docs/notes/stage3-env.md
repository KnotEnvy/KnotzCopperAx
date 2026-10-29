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


## r32 single fix — combined release (2026-10-29)

**PROMOTED** at 2026-10-29T05:58:31.850265+00:00. This is the one permitted Stage 3 fix following board r3. Baseline is the exact current checkpoint `c88cac23f64ea4478f63b84627f3c62e97c9e3d7` (source tree `d2ebaf334c8ac9f16f8f92c7d0553ed1c9edb11b`); both frozen arms include final Stage 5 code and supplement `b5e9f4c6…`. Runtime source differs in exactly the four Stage 3 files below. No Git operation, shared/Stage 5/actor/asset edit, or Blender job was performed. Parent owns the checkpoint and fresh final board r4.

The combined fix keeps the prepared oval/tapered vanes, anatomical groups, quieter dark edges, overlap occlusion and restrained normal/roughness detail. Existing sun/fill/hemi provide a higher neutral-warm key (sun intensity 5, fill .45, hemi .65), preserving cool sky and actor contrast. `featherRim:null` remains; there is no second attenuation. Sampled pose-matched lane rectangles gain +0.7 to +6.4 L* at the eight tour frames; these are rectangles containing shadows/FX, not semantic feather masks.

The arch retains its 1,680-triangle topology, gains a closed smooth position/normal seam and local-space weathering/roughness relief. Stone/moss pigments remain bounded by the approved release; new arch weathering multiplies by [.7568,1]. The keep keeps its existing meshes and approach timing. Its existing crag is inverted/scaled to a broad foundation; all five tower feet intersect it. This resolves the detached cylinders exposed by the scene input, with no new geometry/material/draw. The final camera includes all 1,649 architecture vertices.

Atlas literal FAIL is closed without changing the audit. Greater-covert light-barb alpha .09→.08 removes the stochastic maximum overshoot. The lip restores the approved random sequence (6,428 prior RNG draws) and reduces only light-barb alpha .11→.10; fringe and all 92 card buffers remain unchanged. Lip mean is 0.177% darker, maximum unchanged, p95 slightly lower and opaque count remains 87,444. Lip texel identity is **not** claimed. Original audit SHA is unchanged; all eight unrounded mean/max/p95 values are ≤ baseline. Full input/approved/final measurements: `progress/tmp/env-r32-stage3-fix-integration/evidence/atlas-values.md` and `atlas-exact.json`.

| Slot | Approved mean / max / p95 | Promoted mean / max / p95 |
|---|---|---|
| 0 | 0.035079508717 / 0.114901249789 / 0.074626395791 | 0.031508621321 / 0.102835452019 / 0.072791045068 |
| 1 | 0.037149326402 / 0.109037861219 / 0.079945236404 | 0.033499478785 / 0.095307083992 / 0.076066671335 |
| 2 | 0.027508397174 / 0.088108561060 / 0.059159167694 | 0.025384961336 / 0.080694650073 / 0.055837778670 |
| 3 | 0.020111469548 / 0.061333186299 / 0.034452779146 | 0.016985506853 / 0.057804450225 / 0.030902119788 |
| 4 | 0.010353814606 / 0.052124909545 / 0.018987728412 | 0.008778436720 / 0.030902119788 / 0.016293169313 |
| 5 | 0.023211668468 / 0.079303181034 / 0.044711396365 | 0.019325272482 / 0.066948127357 / 0.039497854248 |
| 6 | 0.086803340795 / 0.200348006484 / 0.166363386263 | 0.071124398411 / 0.186995325460 / 0.150161227231 |
| 7 | 0.198164053910 / 0.754273464052 / 0.511430925611 | 0.197813584223 / 0.754273464052 / 0.511029962709 |


**Geometry, runtime and visual gates PASS.** 49,456 procedural triangles, 7 merged draws, one 1024²/8-slot atlas; all 92 lip-card buffers byte-identical. Deterministic finite indexed buffers, unit normals, valid UVs/winding, 48 deformation extremes, 5,150 ground samples and 180-frame motion/API checks pass. Hull/membrane/EAGLE/deckY/groundAt and vertex shader remain identical. Body footprint coverage: belt 99.88% (99.93% baseline), visible top 98.15% (98.61%), full hull 98.28% (98.69%). Sky totals remain High 47,548 / Low 32,984 triangles and 41 draws, zero geometry/draw increase. Hot-path update code is byte-identical; new material work is fragment-only.

38 accepted frozen captures contain 1,270 original uncropped 1600×900 PNGs, all checked with the unchanged black/stripe thresholds: zero failures. Includes all four screens × 1P/2P real fights, actual Wyrm Rider, 95 poses per arm/player mode, wing/bank extremes, Low, ring-out/ruffle, arch/keep and top-tier spell HDR stress. All eight tour end states match; both bosses match95/95 poses plus spawn/moves/events; setpiece camera/flight/actor-position/ground traces match. Ring-out at 3.05 s and 30/30 active foot-ruffle samples match.234 pre-guard HDR samples contain zero NaN/Inf or GL errors; shipped guards remain. Accepted captures have0 page/console/game/GPU errors.

**Performance PASS**, unmodified house estimator/calibration, same-session interleaved A/B.64 phase rows / 92 checkpoints / 1,840 clean GPU samples;20 clean per checkpoint, 0 newly compiled programs. All 32 phase-pair actor/hero/tick fixtures match exactly. Low 1920×1080 viewport uses shipped .8 scale (actual 1536×864); native High uses actual 2560×1440 at every checkpoint via the symmetric scratch-only pixel-budget lift. All shader/post/shadow quality remains High. Numbers are GPU budgets, not wall-clock FPS.

Low ≈1650 Ti milliseconds:

| Stage | Reveal | Combat | Cast | Boss |
|---|---:|---:|---:|---:|
| 1 | 5.84 | 7.18 | 6.90 | 8.24 |
| 2 | 6.61 | 8.24 | 7.85 | 8.52 |
| 3 | 8.24 | 8.04 | 7.85 | 6.90 |
| 4 | 6.70 | 7.66 | 8.71 | 8.71 |
| 5 | 8.04 | 8.71 | 8.62 | 9.19 |

Native High and supplemental Stage 3 phases, milliseconds:

| Phase | Stage 3 Low ≈1650 Ti | Stage 3 native High RTX5070 | Stage 5 native High RTX5070 |
|---|---:|---:|---:|
| reveal | 8.24 | 1.77 | 1.70 |
| combat | 8.04 | 1.71 | 1.82 |
| cast | 7.85 | 1.61 | 1.86 |
| boss | 6.90 | 1.44 | 1.89 |
| arch | 7.57 | 1.67 | — |
| keep | 8.24 | 1.68 | — |


Worst Low 9.19 ms; native High Stage 3 1.77 ms, Stage 5 1.89 ms, all ≤12 ms. Stage 3 Low reveal has a real +7.0% shader cost (95%CI1.065–1.077) with equal 70 calls and 184 fewer triangles; boss 79→107 calls includes the newly visible keep. Low supplemental arch/keep use a fresh Stage 3 fixture; native High supplements follow the standard boss phase. Every actual census and bootstrap 95% CI is retained in `evidence/perf-*/perfbench.json`. No valid timing was repeated. Earlier Stage 5 High raw census was 1967×1106; this run closes its native 1440p validation, with unchanged final Stage 5 assets/code in both arms.

**Evidence and incidents.** `progress/shots/stage3-env/env-r32-fix-release/README.md` indexes 57 panels, original captures, CPU/shader/atlas proof, raw timings and hashes. Key panels: `panels/screens_1P_before_after.png`, `screens_2P_before_after.png`, `s2-2P-arch-full.png`, `s3-2P-keep-full.png`, `keep-foundation-refinement.png`, material crops, half-size grayscale and full-span strips. The foundation panel explicitly compares the independent scene input to the integrated candidate; main A/B panels use c88cac23.

Two Chromium `ERR_NETWORK_CHANGED` captures were invalid and retained/retried; completed clean sub-runs were preserved. Scratch transport now fetches the same normal public HTTP URLs and hashes their actual response bodies. The first Low report retains four QA observer diagnostics (two Chrome inspector-cache body evictions per Stage 1 arm); these are not page/console/game/GPU errors and the valid timings were retained. Later observer collection hashes the HTTP body before inspector eviction. No estimator, calibration or production tool changed. `evidence/capture-provenance.json` maps retained sub-runs to their original aggregate reports.

**Promotion and remaining gaps.** Original four live files and notes were backed up; the four gated files were installed by atomic temporary-file rename with CRLF retained. Three fresh default-path live captures pass: Stage 3 1P/2P confirms 49,456-triangle identity, sun 5, 915 arch UV vertices, the crag transform, a 1024 atlas and unchanged head GLB; Stage 5 confirms exact final supplement/donor hashes. Protected runtime/tools/public hashes show only the four authorized Stage 3 changes. Port 5190 remains PID 1031119/HTTP 200; no extra server or owned GPU process remains, no public/_bench output was created.

Grazing wing layers/deck repetition, the existing ringed neck, and simple keep/stone forms remain visible. The prepared feather fix's maximum body ruffle is .3866m versus~.25m, with no collapse/spikes and unchanged physical ground. Full-span strips sample the intervals rather than every 60 Hz instant. Final artistic score remains the parent's fresh r4 board; no second fix is authorized.

| Runtime source | Before SHA-256 | Promoted SHA-256 |
|---|---|---|
| `src/levels/stages/stage3.js` | `2326b4b720ad316475fc53010d80be154c7dc12bbcd8fc43688117ff0645d029` | `4e1226018c0f8eba93e83600c26db4c19b72bba77980a067510a107c74babb87` |
| `src/levels/stages/stage3/sky.js` | `c5e9b148828697e5b9b826b5185d88b3116b2fd27e6022df5f4254247b507a07` | `1289da7b57be6e539d4c528fd7aa9053ca8df0e09117d813ccfe30a56719e926` |
| `src/levels/stages/stage3/feathers.js` | `1fc63e22f8981ca609bb7eb490e6fcd6650a3549f6fd764f760fe9e32378fcaa` | `28c052e3c0f23105e456151b6328f6bfbfe93bc7db04106ce2ed211f09250a1c` |
| `src/levels/stages/stage3/eagle.js` | `456d3850ce82796f2c85a4e1e93a7385c5ef679b71c348b750ef35bb43e19e28` | `1ad8fa06b20023527af0a32cc495553ea27f73806803bfb1aad902cf96e252cd` |

- `public/assets/models/env_stage3_eagle.glb`: `7b9235f4d5b7dc4a8c2d89e89e071b1b69ca0870aa298ceb2dd0673010d9aac0` (unchanged).
- `public/assets/models/env_stage5_forms_r32.glb`: `b5e9f4c612b3a4a712f6c22a4a07321687f518b661f0bdc314465275638d5496` (unchanged).
- `public/assets/models/env_stage5_kit.glb`: `9744a71bf38fc9ff85b34442ee71a33c9f1dc91dd200b7a07c599623ef9d944b` (unchanged).
