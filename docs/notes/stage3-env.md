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
