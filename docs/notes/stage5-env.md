# stage5-env — Throne of Coils (env + level script) notes / checkpoint

Owner: stage5-env agent. Owns src/levels/stages/stage5.js, src/levels/stages/stage5/**, blender/build_env_stage5*.py,
public/assets/models/env_stage5_*.glb, public/assets/textures/env_stage5_*.

## Design (iter 1)
- Template: stage 4 architecture (patched MeshStandardMaterial shading with analytic light pools, InstancedMesh kit).
- FRONTAL staging (camera looks -Z): hall back wall parallel to the belt at z≈-8; coiled-serpent pillars in a
  colonnade in front of it (z≈-5.5); braziers of GREEN witchfire between pillars (analytic pools, ≤2 real lights).
- Screens: 0 [-3,20] gallery entrance; 1 [20,40] statue gallery (statues come alive + side door bursts, near-edge
  collapsed floor = ring-out abyss); 2 [40,64] throne arena (throne dais, relic altar behind, chained Queen+consort
  above, crack zones for phase 2) — bossHook morvane_deathcoil.
- Kit env_stage5_kit.glb (blender/build_env_stage5_kit.py).

## Status log
- iter1 start: notes created.
- m1: blender/build_env_stage5_kit.py (helpers copied from stage4 kit) built --fast in 15 s → env_stage5_kit.glb
  (wall 11k, wall_door 10k, pillar 12k, throne 13k, statue 6k, bones 5k, banner 9k, captives 5k each, ledge 3k).
  Masks: a=0 basalt, .25 metal, .5 matte (bone/cloth/skin/wood), .75 polished obsidian, 1 glow. Preview
  progress/tmp/stage5_kit_preview.png: pillar serpent too thin (TODO thicken), throne hood tombstone-ish.
- Layout plan: walls z=-10 (front -8.5), arena apse walls z=-13 x40..64; pillars at seams x=4+8k z=-6.4 (arena: 42,62);
  braziers in front of pillars z=-4.6; statues flank door at x=32 (22.4,25.6,30.4,33.6 z=-5.6); doors x=16, 32;
  throne (52,-5.8), altar (52,-9.8), relic (52,5.6,-9.8); captives x=47/57 z=-3.8 wrists y 6.6; bones (52,-3.3);
  gallery abyss z>3.1 for x 18..41 (ledge modules); crack zones (45,1.2),(52,-1.4),(59,1.0).
  FRAMING {fov 34, dist 14, h 3.2, look 1.9}.
- m2: JS written: stage5.js + stage5/{layout,shading,kit,floor,hall,fx,motes,ringout,setpieces}.js. Private vite :5186
  (config progress/tmp/vite.s5.config.mjs, hmr off, log progress/tmp/stage5-vite.log, pid in progress/tmp/stage5-vite.pid).
  Scenario progress/tmp/stage5-look.mjs (copy of stage4-look: KCA_TARGET/KCA_SHOTS/KCA_CLIP). i1 s0: 0 errors, dc 51,
  tris 810k; reads as a hall. Fixes applied: too neon-green (fire pools weaker, setts darker), serpent heads were
  above frame (lowered to ~4.8 m), soot off, banners brighter violet w/ gold emblem. USE Edit tool (shell edits → huge notices).
- m3: mechanics verified (progress/tmp/stage5-mech.mjs): statues wake (state 1) + crumble on statue spawns, door0
  burst + arrivals, gallery edge ring-out fires EV.KO {ringout:true}, crackAll → pits open to state 2, 0 errors.
  Visual fixes: captives lit (captiveMat key+rim) + lowered to wrists y 6.05, relic 2.6 m at y 6.1 (visible over
  throne; hood shrunk), pit walls strata+glow, ledge substructure ruined, abyss haze sheets, niche inlay removed,
  sett border de-glossed (was a bright green grid). Next: full kit build + final verification (stage5-final.sh).

## Boss arena hook (for the bosses agent — Morvane Deathcoil)
- stage5.js screens[2].bossHook = { id: 'morvane', name, arena: ARENA_ANCHORS, note }. ARENA_ANCHORS (also exported
  from stage5.js and on env.anchors): arena x [41,64] centre (52, 0.2); throne seat (52, 1.65, -5.6); relic
  (52, 6.1, -9.9); swarm = bone pile (52, 0.2, -2.8); captives [{id:'queen', x 46.8}, {id:'consort', x 57.2}] wrists at
  y 6.05, z -3.9, lowered wrists y 2.45; cracks [(45.2,1.2,r1.7), (52,-0.9,r1.9), (58.8,1.0,r1.7)].
- Runtime: window.__KCA.stage5 (or game.levels.env).arena → crack(i, 1|2), crackAll() (phase-2 sequence ~4.5 s),
  lowerCaptives(), surge(k, s), pitAt(x, z) → index|-1, relic (THREE.Group; move/animate it for the finale).
  Auto: EV.BOSS_INTRO → surge; EV.BOSS_PHASE {phase: 2} → surge + crackAll. Open pits ring-out knocked enemies and
  keep walkers on the rim; kind 'boss' actors are never pushed.
- r1 DONE (progress/shots/stage5-env/r1: tour s0-s2, clip, statueclip, crackclip, low, perf): 0 page/console errors.
  Full kit tris ~1.1-1.38M in frame → r2: full-build targets lowered (pillar snake 12k, throne 16k, bones 6k) +
  instanced placement chunked per 16 m for culling. Realtime headless fps 15 (contended), dc 62-116.
  statueclip r1 started too early (knights load late) → r2 starts at 2300 ms.
- r2 DONE (progress/shots/stage5-env/r2): 0 page/console errors in all 8 captures; dc 80-119, tris 0.55-0.76M,
  realtime fps 42. statueclip shows knights stepping out of crumbling statues (dust + green flare). :5186 stopped.
  Open for r3: sett-border seams still read as a faint green grid; banners cloth dark in gallery; throne hood a bit
  blobby; captives only partly in frame at some camera x; abyss haze subtle; boss 'morvane' consumes bossHook.

## Wave C1 — stage-5 floor NaN source fix (2026-10-20)
- Root: `floor.js:97` (formerly 96) let `0.9 - dust*0.7 - chip*0.6` become negative. The mirror weight then drove the fire/relic reflection exponents in `shading.js:74,82` below zero: `pow(0, negative)` is undefined and contaminated HDR/bloom. Floor-only `max(..., 0.0)` restores the intended nonnegative polish weight; nonnegative inputs are unchanged. Shared shading/renderer/guards untouched; CRLF preserved.
- Exact Magic all-guards-off diagnostic + Perf `hdr_scan.mjs`, warm5000, 120x50ms, floor NOT exempted: before **3972 NaN channels / 120 bad frames / 0 Inf**; after **0 NaN / 0 Inf / 0 bad frames**. All46 materials re-keyed,29 linked programs inspected,0 guard snippets. Max finite14584->699.5; frames above bloom cap120->0. Evidence `progress/shots/stage5-env/c1-nan/{hdr-before,hdr-after}/{guards,hdr_scan,report}.json`.
- Viewed frozen tick300/camera-matched guarded stills `c1-nan/matched-verified/{before,after}.png`: slab/seam/inlay detail and green reflections retain the authored look. Both floor programs ready, floor visible/layer1; PNGs are not bit-identical (mean absolute RGB delta2.162/255, including removal of pathological highlights and their bloom). `matched/` is superseded: it caught an async compilation hide, not the finished floor.
- Same Magic `tools/perfbench.mjs --dev`, High1920x1080, stage5 combat/cast,12 clean samples each: RTX5070 GPU **0.94->0.93 / 1.01->1.00ms**, **approx1650 Ti 9.00->8.91 / 9.67->9.58ms** (PERF calibration1.379/0.144, estimate rather than laptop measurement). No GPU regression; calls128/140, triangles911k/984k and0 new programs unchanged. Shared-machine load16.62->15.32; existing passPx8.94/9.94 and after combat CPU max77ms remain shared-budget caveats, not a GPU regression claim. `c1-nan/perf-{before,after}/summary.md`.
- Commands, source snapshots/hashes and matched-shot metadata in `progress/shots/stage5-env/c1-nan/`. Syntax + CRLF-aware diff checks pass; captures have0 page/console/game errors. All owned capture/perf processes exited, only :5190 used; no server/Blender/commit.
