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

## Environments r32 — scene preparation on the DONOR kit (PROVISIONAL, not released; 2026-10-28)
Opus 5.5 xhigh scene builder / designated release owner. Status: candidate scene code in the working tree on branch
environments-r32; **the live kit is still the donor `env_stage5_kit.glb` (sha256 9744a71b…d9aac0, unchanged)**. Sol's
pillar/throne geometry and the combined integration, gates and promotion come in a later Opus task. Nothing committed.
Handoff with every path and command: `progress/tmp/env-r32-stage5-scene/HANDOFF.md`.
- Actual-boss baseline closed first (before any edit): `progress/shots/stage5-env/env-r32-build/baseline-boss/` (README):
  Morvane (`boss_morvane`) phase 1 → real phase shift → phase 2 with all three pits open, 1P Seraphine and 2P
  Brann+Gorrim, 0 errors. Scratch scenario `progress/tmp/env-r32-stage5-scene/scenarios/s5_boss.mjs` (debug hooks only).
- Diagnosis: the repeated green-white floor pools were the stage's saturated green back light (rim 2.2) mirrored by
  near-mirror slabs (rough 0.06, mirror 0.9), one pool per tilted slab; the green highlight split-tone tinted everything;
  the upper hall had no light at all (wall niches carry ~0.006-0.01 baked vertex albedo vs ~0.06 facade).
- Changes (stage5.js, stage5/{shading,floor,hall}.js only; CRLF kept; no albedo, geometry, layout, gameplay or actor change):
  rim light green #58ff8a 2.2 → slate #7e8aa8 1.1; grade highlight tint neutral-warm, shadow tint indigo, split .28 → .24,
  sat 1.08 → 1.05; bloom 1.1 → .85 (threshold kept: actor clamp); actor point lights 4 → 3.2. New stage-local, opt-in
  per material lights in shading.js (never actors): ARCH rake (cool #8890b0, 2.2, upper front-left, height band, + rough
  F0 specular sheen so dark recesses read as carved stone), LANE sheen (floor only, fades to wall/foreground), THRONE key
  (relic gold from above-behind, confined to the throne by a focus sphere). Floor slabs rough .72-.86 with sparse
  worn-polish patches, mirror ≤ .3 (C1 max(…,0) guard kept), sett spec .1 → .5, grime margin cut .8/.45 → .3/.25. Kit
  obsidian rough .08 → .36-.56 / mirror .85 → ≤ .2; basalt .45-.86 → .6-.88; brass .36-.66 → .5-.7. Witchfire flames
  1.25 → 1.0 m, glow cards 2.6 → 1.8 m / .5 → .3. Chains/captives get a cool separation (archK, captive rim emerald →
  cool). Hardening: clamped mirror weight, inversesqrt(max(d², 1e-4)), guarded half-vector normalize.
- Measured (1600x900, same frame as baseline frame_0000): gallery upper wall L* 1 → 10-11 (recesses), serpent hoods
  3.7 → 18.9, banners .8 → 28, lane 24.9 (green glare) → 25.5 (rough charcoal), flame core 64.6 → 47.1; throne arena
  throne 6.2 → 18.6 (warm edges p90 39), upper wall 8.3 → 15.1, captive 14 → 27, lane 21.8 → 25.1.
- Preview: 6 screen runs (1P/2P, same commands as the baseline) + both actual-boss runs + Low stills: 0 page/console/game
  errors; boss runs reproduce the baseline timeline exactly (intro, phase shift, phase 2, pits 2/2/2). HDR scan with
  &nanguard=0 (pits opening + surge + tier-3 cast, 90 frames): 0 NaN / 0 Inf, 0 frames over the bloom cap. Panels:
  `progress/shots/stage5-env/env-r32-build/panels/`.
- Perf A/B, same session, baseline dist vs candidate dist, same live donor kit: Low 1080p ≈1650 Ti 7.37/8.04/7.95/8.62 ms
  (base 7.18/7.95/7.76/8.33; ratio 1.02-1.03); High 1440p raw RTX 5070 1.08/1.17/1.19/1.23 ms (base 1.05/1.15/1.15/1.19).
  Calls, triangles, programs unchanged. Gates (12 ms) hold with ≥ 3.4 ms Low headroom.
- Known gaps: donor throne relief/hood forms and pillar serpents are still the old geometry (Sol's scope); upper-wall
  niches stay deliberately darker than the facade (L* ~10); bottom-of-frame foreground is darker than the lane by design.

## Environments r32 — combined integration + RELEASE (PROMOTED 2026-10-28 20:01; first build, before board r2)
Opus 5.5 xhigh, sole Stage 5 integration/release owner. Brief `docs/notes/c2-briefs/env_r32_stage5-env_integrate.txt`;
full evidence/commands in `progress/tmp/env-r32-stage5-integration/HANDOFF.md`. Nothing committed (runner checkpoint next).
- **What shipped:** the scene pass above + Sol's clean r32 `pillar`, `pillar_lo` and `throne` forms as a NEW supplemental
  GLB `public/assets/models/env_stage5_forms_r32.glb` (sha256 `e4d8b5645cf33d94d202c27b29f560ee5a3f415c3aeeac334edced67d6cda286`,
  1,254,080 B, 35,942 tris; byte-exact subset of the r32 release, `blender/package_env_stage5_r32.py`). The donor kit
  `env_stage5_kit.glb` is **unchanged** (`9744a71bf38fc9ff85b34442ee71a33c9f1dc91dd200b7a07c599623ef9d944b`); its other 14
  modules keep their documented inherited QA defects (not certified clean). The rejected full replacement kit was not used.
- **Loader (`stage5/kit.js`):** loads the donor once and the supplement once (AssetLoader convention id → /assets/models/id.glb,
  no manifest entry), then replaces the three geometries BY NAME with the same node-transform bake; all three or none
  (a missing/invalid supplement keeps the donor modules). Only the replaced temporary donor clones are disposed; cached
  GLTFs are never touched; the supplement root is never added to the scene. `kit.source` records donor/forms status, URL,
  replaced modules and tris. Opt-in `&s5forms=<same-origin …/assets/models/env_stage5_forms_r32.glb>` (validated; written
  to a per-game copy of the manifest) routes frozen builds / A/B; `&s5forms=0` = donor only. Shared AssetLoader, manifest
  and tools unchanged.
- **Integration tuning (`stage5/shading.js`, stage-local, kit material only):** on the new smooth hood-back the scene
  pass's soft throne key (wrap .85/.15) lit the whole throne an even clay brown. New `s5KeyShape` (1, 0, exp 2, edge
  Blinn .75; was .85/.15/1/.14), key 3.4 → 4.4, and `s5KeyArch` .45 (cool rake kept inside the throne focus sphere).
  Result: dark carved throne mass with warm gold only on the hood rim, head and coil relief (ref), clear separation from
  the lit apse. Throne L* 18.3 → 14.6, edge p90 40 → 46; walls, lane, banners, captives and actors unchanged (Brann 27.0,
  Seraphine 37.6). No albedo, geometry, layout, camera, wave, hazard or actor change.
- **Gates (all PASS):** package QA reused by exact bytes (combined + 3 modules qa_model PASS 0 WARN 0 FAIL, validate-glb PASS).
  27 frozen-candidate captures 1600x900 (every screen 1P/2P tour+fight 36 frames, actual Morvane 1P/2P phase 1 → real
  phase shift → phase 2 + pits, Low stills, HDR scans, geometry-only A/B stills): 0 page/console/game errors, 0 GPU events;
  every candidate run hard-checked donor `9744a71b…` + supplement `e4d8b564…` network bodies and 17 donor modules / 3
  replaced. Morvane timeline identical to baseline (1P 7.85/20.65/23.57 s, 2P 8.25/18.37/21.28 s, pits 2/2/2). HDR with
  &nanguard=0: 0 NaN / 0 Inf (arena crackAll + surge + tier-3 cast max 36.06; gallery tier-2 max 12.66). Draw calls equal to
  baseline per run; tris −1.2k…−7.5k. Renderer geometries/textures/programs identical to donor-only (117/175/119 Low).
- **Perf A/B (same session, interleaved; frozen HEAD+Stage 5 dist vs immutable dist-base, byte-identical to a HEAD build):**
  Low 1080p ≈1650 Ti, all 20 stage×phase rows ≤ 8.81 ms (Stage 5 7.47/8.14/8.04/8.62 vs 7.18/7.85/7.66/8.43, ratio
  1.023-1.041). High 1440p raw RTX 5070 Stage 5 1.09/1.19/1.20/1.23 ms (ratio 1.030-1.038). 48 rows × 20 clean samples,
  0 errors. Stages 1-4 are HEAD code in both arms (concurrent Stage 3 work excluded): Stage 3 integration must repeat the
  combined all-stage gate.
- **Memory:** +1,254,080 B transfer; drawn kit geometry +329,466 B (float32 colour + uint32 index in the r32 payload);
  ArrayBuffer storage +2.84 MB after GC (AssetLoader keeps the parsed supplement + its BIN for the session; disposal does
  not remove that cache).
- **Evidence:** `progress/shots/stage5-env/env-r32-release/` (README.md): panels/before-after (24 screen + 6 Morvane, half
  size), panels/forms (donor vs r32 forms under the same final code + 2x crops), panels/halfsize-gray, live-smoke/.
- **Known gaps for board r2:** new forms are smooth at game distance (scale relief barely reads); throne hood top is a
  broad warm band; wall niches stay darker than the facade (L* ~10); the breakable crate/urn props render near-black
  (pre-existing, prop code, not Stage 5); donor ledge/banner/wall/captive QA defects remain.
