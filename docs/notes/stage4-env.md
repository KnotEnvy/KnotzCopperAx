# stage4-env — Serpent Keep Gates (env + level script) notes / checkpoint

Owner: stage4-env agent. Owns src/levels/stages/stage4.js, src/levels/stages/stage4/**, blender/build_env_stage4*.py,
public/assets/models/env_stage4_*.glb, public/assets/textures/env_stage4_*.

## Design (iter 1) — lessons from stage 2/3 critics: setting must read in the DEFAULT belt framing from second 1,
## fighters 20-25% of frame height (keep BASE framing fov32/dist13.2/h4.5 → 7.6 m visible height), value-separated ground.
- Staging is FRONTAL (camera looks -Z): the fortress face runs PARALLEL to the belt behind it (z≈-7..-9), so walls,
  towers, gates, doors, gargoyles, banners all read face-on. Lightning silhouettes the great keep towers far behind.
- Screens (x): 0 [-3,18] moat causeway: wet flagstone berm, moat in the near foreground (ring-out), curtain wall rising
  from the back moat; 1 [18,38] the lowered DRAWBRIDGE (timber deck, chains up to the gatehouse winches), moat both
  sides, near edge ring-out; clear → PORTCULLIS rises in the gatehouse (set piece) + foes pour out; foreground gate-arch
  pillar passes the camera at x≈40 ("through the gate"); 2 [40,60] torch-lit courtyard (braziers, serpent statues, doors
  in the back wall that foes BURST through, a gargoyle that comes alive = hook); 3 [60,80] BOULDER CHASE: carved stone
  balls roll out of the upper gate TOWARD THE CAMERA across the belt (telegraph rumble/shadow, crush anyone);
  4 [80,98] inner gate / boss arena (bossHook 'iron_chancellor_varkhul').
- Blender kit env_stage4_kit.glb (blender/build_env_stage4_kit.py): wall, tower, gatehouse, portcullis, sigil, serpent
  statue, gargoyle, brazier, door. COLOR_0 rgb = albedo (AO), a = mask 0 stone, .25 iron, .5 wood, .75 slate, 1 glow.
- JS: rain streaks + splashes + moat ripples, lightning (own DirectionalLight + bolts + post pulse), torch pools baked
  analytically into the stone/ground shaders (≤2 real flicker lights, re-seated on the torches nearest the camera).

## Status log
- iter1 start: notes created, plan above.
- m1: blender/build_env_stage4_kit.py written + built (--fast 9 s; GLB 9 MB, ~135k tris total: wall 12k, tower 26k,
  gatehouse 28k, serpent 9k, gargoyle 6k, sigil 5k). Preview progress/tmp/stage4_kit_preview.png reads OK.
  FRAMING finding: BASE camera (h4.5 look1.2) frame top at a z=-8 wall is only y≈5 m → castle walls cropped. Use own
  FRAMING {fov 34, dist 14, h 3.4, look 1.7} (fighters ~22%); wall modules sunk (base y≈-4 in the moat) so battlements
  sit at the frame top; screen 0 = wide moat with the keep across the water (sky + lightning silhouette visible).
- m2: JS written: stage4.js + stage4/{layout,shading,kit,ground,rain,storm,castle,fx,ringout,setpieces}.js. Private vite
  :5174 (scratchpad vite.s4.config.mjs, hmr off; log progress/tmp/stage4-vite.log). Scenario progress/tmp/stage4-look.mjs
  (KCA_TARGET screen fast-forward, KCA_SHOTS, KCA_CLIP). i1b: screen 0 keep-across-the-water silhouette READS; i1c: gate
  drama reads (sigil, banners, gargoyles, bartizans). 0 page/console errors. dc 62-75, tris ~1.0M (far keep modules at
  full res — TODO low-LOD kit variants). Fixed: env sun disc/horizonSun glare on wet ground, sun 0.8, splash opacity,
  braziers off the gate axis, fire in the gate passages (portcullis silhouettes), kit stone de-violet + weathering.
  NOTE: edit files with the Edit tool (shell sed/python edits trigger huge file-change notices).
- m3: full kit build (27 s, 11 MB, + _lo LOD variants for the far keep). Mechanics verified (progress/tmp/stage4-mech.mjs,
  stage4-dbg.mjs): moat ring-out fires (stage4:ringout), boulder rolls down the stair across the belt and crushes the
  hero (hp 48→34), env.update never disabled. Final verification script: progress/tmp/stage4-final.sh <round>.
- r1 DONE: progress/shots/stage4-env/r1/{tour/s0..s4 (warm 3000/9000 stills), clip (screen 0, 90f step33 mp4+sheet),
  gateclip (screen 1 set piece 90f), low, perf}. 0 page/console errors everywhere. dc 80-105, tris 730-950k (high),
  low same tris (kit not reduced on low), realtime headless fps 13 (contended). :5174 stopped (config in scratchpad).
  Open for r2: drawbridge deck + portcullis barely read in the gate set piece (dark iron on dark arch — add warm rim /
  brighter passage fire, lighter deck timber); tri count (per-region InstancedMesh splits for culling, lower-res near
  towers); upper stair gate out of frame so boulders appear from the frame top (fine, but a telegraph marker would
  help); moon-key specular still bright on wet flagstones in places; gargoyle SDF reads a bit like a lump at distance;
  boss 'iron_chancellor_varkhul' does not exist yet (bossHook on screen 4, env.sp.openInner()).

## env-r33 first-build release (2026-10-30, integration Opus 5.5) — promoted
- Masonry: `public/assets/models/env_stage4_r33_structure.glb` (08fe6cb2…, Sol 6.1) overlays the nine structural modules
  (wall, wall_door, tower, tower_spire, gatehouse + `_lo`) on the unchanged donor kit (d00e4884…) in `stage4/kit.js`
  (parallel load, all-or-nothing name/mask check, only replaced runtime clones disposed). Mixed 0.60/1.08/1.80 m coursed
  ashlar, recessed mortar, tight arrises; 110 450 tris vs 121 153. Builder: `blender/build_env_stage4_r33_structure.py` +
  `blender/env_stage4_r33/` (README = reproduction; donor builder untouched).
- Shading (`stage4/shading.js`, `castle.js`): cold grey stone, tight amber torch pools, cold sky fill, static causal
  weathering (damp courses, runoff under re-measured drip edges + gargoyle spouts, soot over fixtures, grimy ledges);
  integration added matte up-facing architecture stone (killed a dashed white course-top glint from the moon/rim lights) and
  a darken-only stone-group mineral variation. Floor, lane, statues, props, lights, grade, actors unchanged.
- Numbers: walls 32–44 luma r/b 2.2–2.9 (terracotta) → 51–58 luma r/b ≈1.0–1.3; lane identical. 12/12 matched windows
  identical to baseline (every sample + end), 0 errors; draws equal, −47…−94 k tris. Low ≈1650 Ti max 9.10 ms (base 8.62),
  all-stage max 9.19; native 2560×1440 High max 1.87 ms raw (base 1.77).
- Evidence: `progress/shots/stage4-env/env-r33-build-release/INDEX.md` (start|final panels colour+gray, native crops,
  lightning). Release record: `progress/tmp/env-r33-first-integration/Stage4-release.md`.
- Known gaps for board r2: smooth stone faces up close (no fine relief), donor cobra (zipper coil, ellipsoid hood),
  stepped tower/wall junction at the courtyard entrance, Brann GLTF accessor warnings.


## env-r33 single-fix Stage4 integration (2026-10-30, Astra) — promoted once
- Combined the accepted Fable masonry asset/shader and Astra floor, pedestal and crate/urn materials. Broken face
  planes, selected arris loss and darker joint beds replace the first build's flat panels. The floor/plinth specular
  grid is quieter, and stage-local light response reveals existing crate/urn construction. No brighter albedo, global
  grade or actor-light change. Cobra geometry remains the donor; close masonry faces remain visibly angular.
- Exact supplement `271dbf6f39c1debd7bb33305ffff134276bb990f548f2d1d3ae9b15bd8706694`: 106,068/121,153 triangles,
  nine module caps/frames/bounds/masks preserved; four Low payloads byte-identical to first build. Donor `d00e4884…`,
  kit/manifest, original donor builder, kit_fork and donor-stats unchanged. Existing exact-asset validator and nine-module
  QA reused: package WARN, three inherited rear intersections, no FAIL. Rehomed recipe reproduces the exact SHA in one
  CPU wrapper preview; zero additional release exports and no scratch/parity dependencies in the versioned builder.
- Inherited moat HDR raw FAIL reproduced in the combined input: 5/8 samples, 1–3 over-cap pixels, peak 7036, no NaN/Inf.
  Material isolation identifies `s4:water`. Local moat roughness 0.03→0.12 (same distance term) resolves subpixel GGX
  spikes without changing light/exposure, pigment, animated normals, or analytic reflection. Identical-time eight-sample
  final scan: 0 over-cap, peak 313.75, no NaN/Inf. Original failures remain archived; extended final matrix peak 413.75,
  zero over-cap/non-finite samples. No global HDR clamp.
- Runtime: 11 final windows: five screens ×1P/2P, all heroes, actual Varkhul 1P/2P, plus Low courtyard. All ten High
  windows match start-of-round and first-build camera, frame-zero timing and sampled gameplay states. Calm means the
  normal non-flash storm state with authored rain retained; explicit lightning and sampled motion included. Zero new
  page/console errors. Gate/door/bridge, boulder, ground/ringout, real crate/urn smash/loot, material-cache disposal and
  Stage4 reload contracts pass. Scene geometry/placements and actor/shared source contracts preserved.
- Immutable same-session A/B, correct per-arm source and all 251 asset bytes: Low all stages ×4 phases max
  9.67 ms ≈1650 Ti (first-build Stage4 9.10, all-stage baseline 9.19); native High
  2560×1440 max 1.95 ms raw RTX5070 (1.96 ms calibrated idle; base raw 1.85). Both ≤12 ms.
  At least 20 clean GPU samples/checkpoint, zero new programs/errors. Stage4 boss A/B cost +5.8% Low, +4.8% High;
  fewer triangles do not imply faster rendering. CPU >50 ms slices remain in both arms (raw records retained).
- Evidence: `progress/tmp/env-r33-stage4-fix-integration/HANDOFF.md`, `release/gates.json`, `release/release-verdict.json`, `release/live-sha256.txt`;
  captures `progress/shots/stage4-env/env-r33-fix-release/INDEX.md`. Start/final and first/final panels:
  `progress/tmp/env-r33-stage4-fix-integration/evidence/panels/s4-scr2-2P-brann-gorrim-start-final.png` and `…-first-final.png` (colour/grayscale), with
  native crops and matched close wall/floor/crate/urn/pedestal comparisons.
- Known limits: angular masonry faces, unchanged coarse donor cobra, some wet puddle/torch highlights, stepped wall/tower
  junction, inherited Brann accessor warnings, historical unused donor gatehouse QA FAIL. Motion is sampled, not certified
  continuous. Board of record: old 5.83 → first 6.46 FAIL → final r3 pending parent runner/four critics. No second fix after
  that board. Stage2 untouched; no git writes in this integration task.
