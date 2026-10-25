# magic-vfx — Magic spells + VFX (wave B; also carries the vfx-hitfx critic gaps)

Owner: magic/VFX agent. Files: `src/magic/**`, `src/vfx/**`, `src/showcase/kinds/magic.js`, `src/showcase/kinds/vfx.js`,
scenarios `tools/scenarios/trail_face.mjs`, `tools/scenarios/magic.mjs`. Inherits docs/notes/vfx-hitfx.md (library).
Private no-HMR server: `npx vite --config scratchpad/vite.magic.config.mjs` (:5186).

## Step 1 — vfx-hitfx critic gaps (r3)
- (a) fire "ghost" = NOT a victim clone: r2 fire motif fanned 7 fat soft flame tongues RADIALLY all round the
  contact (axial quads, occ .12, peach after tonemap) → read as a smeared duplicate of the victim's limbs.
  Fix: tongues now rise UPWARD in a ±55° fan (thin, w=0.3h, hot root, ragged tips, drift up), + a churning `orb`
  ignition kernel, embers, smoke. Ground rings toned down.
- (b) ShapeFx: new shapes `burst` (angular straight-edged comic impact polygon, random spike lengths, hollows from
  the centre over life → never a white blob) and `orb` (churning fireball/energy sphere). White lift capped
  (hh²·0.3). `coreGlow` core param default 0.4 (was 0.9), weights use pal.hot cores. Motifs:
  light = tight spark fan + slash tick + small glint · heavy = amber angular burst + speed lines + dust ring ·
  knockdown = thick crimson crescent + echo + debris spray · KO = wide flare + gold burst + ring + soul-wisp streak ·
  otg = big glowing ground crack + fountain · earth = rock chips · fire = tongues · storm = forked bolts (toned).
  Evidence: progress/shots/magic-vfx/hits1/sheet_a.png (pre-tune).
- (c) Trails self-mask: capsule radius swells toward the head (0.9→1.6×), wider fade band, crown +0.36L,
  r = max(0.2 m, 0.36L) × style.maskScale (sabre 1.35). Sweep tool: tools/scenarios/trail_face.mjs (saves frames
  where a ribbon is within 70 px of the head + faces.json) → progress/shots/magic-vfx/trail_ser/faces_sheet.png: clean.

## Step 2 — magic (r1 build, 2026-09-24)
Architecture (all src/magic):
- `SpellKit.js` spellKit(ctx, hero, {element,maxTier}) → S: intro() (drama pull-back ∝ tier, darkHold, spell light,
  sigil + converging motes, release beat slow-mo), strike(foe, share, {final}) = damage LEDGER (sum per foe ==
  ctx.damage exactly; final pays remainder + knockdown), finishAll(), cutIn(), outro(), fx.{sigil, gather, release,
  bolt, arcBetween, flameColumn, burn, shock, crackRun, quake, cloud, fireball, pop}. Hits scheduled on the SIM clock
  (g.after / ctx.wait); cosmetics on vfx.delay (render clock). Downed foes reject hits → only finals knock down.
- `meshes.js` rockField(vfx, 'spike'|'column'|'boulder'|'fist') = 1 lit InstancedMesh per kind (vein emissive
  canvas texture), rise/hold/sink or ballistic w/ onLand; energyHammer() additive crackle shader mesh.
- `CutIn.js` T3+ face close-up: small cam renders the victim's head into a 700×200 HalfFloat RT inside
  MagicSystem.render (before the main render, shadow autoUpdate off), shown as a slanted comic panel clip-space quad
  in the main pass (element border, speed lines). No src/render edits needed.
- MagicSystem: spell PointLight (created at boot, intensity 0 → no recompile), darkHold(amount)→release,
  spellLight(hero,color,i), cutIn, Knot Surge (2nd hero cast within 30 ticks → knotSurge.js: braided helix, knot,
  bonus SURGE_DAMAGE 8 per foe).
- VfxSystem pools: shape 400→1000, add +2000 headroom (top tiers).
- Showcase magic: 6 foes spread both sides; &p2=<hero> second caster 0.2 s later (surge). Batch: scratchpad/magic_all.sh <round>.
- r1 captures (progress/shots/magic-vfx/r1/{brann,ser,gor}_sheet.png, gb_sheet.png): all 13 tiers run, 0 page/console
  errors, 164–178 draw calls (+ cut-in inset ≈ one extra small scene pass while shown). Fixes after r1: cut-in
  washed out → in-shader tone curve + contrast, wider framing (dist 2.3 m, fov 19); camera pull-back reduced
  (14+1.15·tier; top tiers ~21 m); drake/phoenix scaled up + phoenix lowered into frame; fire pillars fatter;
  hammer ×1.8; Stone Pillars less crowded / dimmer veins; titan fist arm leans back (reads as a fist), lighter stone.
  One all-black frame in brann_t3 → suspected NaN from the cut-in quad (pow of negative) smeared by bloom:
  CutIn now clamps + NaN-scrubs the inset texel.
- Capture gotcha: capture.mjs keeps only 12 PNGs unless --mp4 (use --every k to spread them); a killed run leaves
  stale frame_00xx.png in the out dir — rm before re-running. 1600×900 frames cost ~4 s each on the shared GPU.
- r2/r3 (progress/shots/magic-vfx/r2/all.png, review3.png): cut-in camera = telephoto along the gameplay view ray
  (near 0.6 m), victim frozen 16 ticks for the close-up, VFX group HIDDEN in the inset render (fire pillars flooded
  it: RT mean lum 1.5 → 0.09 after, std 0.2, 0 NaN — tools probe scratchpad/cutprobe.mjs) + stylised in-shader
  element overlay (fire tongues / storm arcs / earth grit). Inferno Wave = dense 6-lane wall; phoenix framed with
  lookHeight 2.6. Late-arriving foes (spawn entrance at cast start) join the target list (fixed T1 = 0 dmg).
- VERIFIED: moves.mjs canon spell damage PASS for seraphine [4,8,16,24,32,40], brann [4,8,16,24], gorrim [4,8,16]
  (progress/shots/magic-vfx/moves_<hero>/moves.json). In-game stage 1 seraphine T6 + gorrim cast 0.15 s later
  (Knot Surge): max 243 draw calls (incl. inset pass), 681K tris, 0 errors (progress/shots/magic-vfx/ingame/).
  Trail self-mask sweep (tools/scenarios/trail_face.mjs, face-in-mask metric over 330 frames): 0 leaks for brann,
  seraphine, gorrim. Phoenix Sun clip: progress/shots/magic-vfx/r3/phoenix_mp4/clip.mp4.
- (Note: 1 moves.mjs check "events(type, game.tick) includes the next stepped tick" fails — foundation-owned, not magic.)

## Round 2 (critic r1 FAIL 5.3: payoff frame = white smear + soft cut-in)
- NEW `src/magic/emblems.js`: hard-edged, ink-rimmed, toon-banded flame SILHOUETTES (camera-facing quad, canvas-drawn
  2-channel mask: R = sharp coverage/ink rim, G = wide blur → core/hot/mid bands; animated fbm lick + burn-out
  dissolve with ember edge; premultiplied OVER blend, so overlaps never sum to white). Kinds: pillar, phoenix, sun,
  star (angular storm burst; the punched bolt rune read as an eye → removed), drake (dragon head: horns, open jaw, fangs, eye slit). `warmEmblems` + a hammer
  frame are drawn invisibly at spell preload (MagicSystem._warm) → no first-cast shader compile (Thunder Anvil too).
- flameColumn body = pillar emblem (fireDeep palette) + 4 thin additive licks (was 12–18 additive tongues @3.0).
  Phoenix Sun: phoenix emblem IS the bird during flight (feathers dimmed to licks), payoff = sun corona + rising
  phoenix emblem, flash 0.85→0.4, r1 orb/coreGlow removed. Drake: dragon-head emblem leads the body.
- Gorrim Thunder Anvil: storm-star emblem core (pop 2.2→1.0, flash 0.75→0.35); sky bolts = `bolt({bg:true})` dim violet,
  behind (z -3.5); cloud flashes violet 0.45; spell bolts get a complementary gold halo (`accent`).
- CutIn r2: RT 1024×292 MSAA4 + DepthTexture; auto-exposure from the RT mip at the face; depth-masked subject vs a
  flat comic backdrop (speed lines + element motif never over the face); ink = depth-jump silhouette + luminance
  edges; 3-band cel posterise; output capped 0.95 (under bloom threshold → crisp). Camera 3/4 FRONT (view ray blended
  with victim facing), dist 3.3 m → head + shoulders + flung arms read.
- Titan fist: `blender/build_fx_titanfist.py` (SDF sculpt: 4 fingers × 3 phalanges + knuckle bumps, wrapped thumb,
  heel, wrist, forearm + cuffs, fbm stone) → public/assets/models/fx_titan_fist.glb (9k tris); meshes.preloadTitanFist
  swaps it into the fist InstancedMesh (box-projected UVs for the vein map). BUG FIXED: fist motion ran on the render
  clock and arrived AFTER its sim-scheduled impact (read as a tower rising from the spikes) → now sim-tick driven;
  ring-1 spikes removed so nothing hides the fist; knuckle key light; lighter stone.
- Evidence: progress/shots/magic-vfx/r4/{ser_t6c,gor_t3b,bra_t4c}/sheet.png, ser_cut/gor_cut frames (cut-in).

- VERIFIED r2: all 13 tiers (progress/shots/magic-vfx/r4all/) 0 page/console errors, 0 dark frames (mean-lum scan,
  brann_t3 included). In-game stage 1 Seraphine T6 + Gorrim (Knot Surge): surge true, damage [46,39], max 226 draw
  calls (r1 243), 618K tris, 0 errors (r4/ingame/). Phoenix clip: r4/phoenix_mp4/clip.mp4.

## Open / next
- Titan fist reads as fist + forearm now (lit knuckles, curled fingers, thumb) but the forearm still dominates the
  frame at the gameplay camera; next: shorter forearm / arm emerging from a dust portal, or a lower camera at slam.
- Pillar emblems' core band reads a little flat cream at the wide top-tier camera; could add inner ink tongues.
- Marauder face is low-detail, so the cut-in reads as "figure blasted, arms flung" more than a facial expression.
- Titan fist still reads more "stone tower" than fist at gameplay distance: needs a proper sculpted GLB (Blender) or
  a lower camera during the slam. Drake body could use a real head silhouette (horns/jaw shape) instead of orb chain.
- energyHammer compiles its shader on the first Thunder Anvil (possible 1-frame hitch): pre-warm in preload.
- Knot Surge bonus hit lands while many foes are already down (rejected) — schedule it before the spells' finals.
- Cut-in inset draw calls are not in __KCA.info (Renderer resets info after); magic.mjs adds cutIn.lastCalls.

## Round 3 (critic r2 FAIL 7.2: Thunder Anvil hammer read as a flat box/placeholder)
- energyHammer (meshes.js) rebuilt: head = LatheGeometry dwarf war-hammer (flared octagonal-ish striking faces,
  waist, centre collar) + tapered haft + pommel; shader = glassy storm CAGE (dim violet core alpha ~0.1, cel rim
  bands, thin ink outline, bright jagged axial bolt ribs re-jagged at 20 Hz + face rings, spiral haft wrap),
  premultiplied OVER, FrontSide. Gorrim T3: uCol=pal.tail (violet), uHot=pal.hot; + vertical cage bolts flickering
  on a ring around the head while it forms/slams. Evidence: progress/shots/magic-vfx/r5/gor_t3c/sheet.png.
- Private server: scratchpad/vite.magic-r3.config.mjs port 5214 (5193/5197 are taken by others).
- Sweep script: scratchpad/magic_sweep_r5.sh → progress/shots/magic-vfx/r5/sweep/<hero>_t<n>/sheet.png
- Sweep r3 (all 13 tiers, 45 frames @66 ms, sheets progress/shots/magic-vfx/r5/sweep/{A_brann,B_ser,C_ser,D_gor,E_fix}.png):
  0 page/console errors. Other fixes from the sweep: (1) storm 'star' emblem centre read as a flat pale disc → the
  mask now has 8 zig-zag facet spokes + inner ring cut out (ink lines inside the shape via the rim band);
  (2) Seraphine T4 Inferno Wave: whole-screen tan wash + additive white wall → wave CREST = ranks of ink-rimmed
  pillar emblems every 0.1 s (3 lanes/dir), additive tongues 6→4 lanes at intensity 3→0.5, flash 0.25→0.05.
  Note: PostFX.pulse decays on render frameDt, so under capture's manual clock a pulse lingers far longer than in
  play (was the "stuck" wash) — keep spell flashes small. Draw calls ~180.
- Open: Inferno Wave still blooms warm where crest emblems overlap near the caster; brann/gorrim t1–2 fine.

## Wave C1 r4 — earth monolith implementation checkpoint
- `meshes.js` / `_earthStone.js`: granular sandstone/basalt albedo + bump, sediment seams, broken tapered seven-sided
  geometry, sparse narrow rune fissures in muted amber-green. Rock-coloured fill keeps the surface readable under
  spell darkening. Uses existing instanced fields (no extra draws).
- `brann.js`: cosmetic spike/column placement moves behind nearby actors along the current horizontal camera ray;
  actual damage targeting/timing unchanged. Columns hold 0.72 s, tip as they sink, shed chips and low dust.
- CPU screen-box test per instance fades nearer overlapping columns/spikes to 30% for any live fighter, including
  bosses and launched/mounted actors. Rear placement is primary; the fade catches movement after eruption.
- `tools/scenarios/boss_dom.mjs` now includes magic within the combat band and reports `magicOcc`, `magicSeen`,
  `magicFaded`; respects the actual per-instance opacity. Previous stage-only band/depthWrite tests excluded them.
- `tools/scenarios/earth_magic.mjs` captures real stage 1 combat or (EARTH_BOSS=1) stage 2 Captains, T2 cast, 48×66 ms;
  optional EARTH_GUARD=1 deliberately inserts a stone in the boss sightline to validate the fade/probe together.
- First real stage-2 Captains run (`r4/boss-first/earth.json`) peaked at 23 rocks and measured **magicOcc=0 in all
  48 samples**. One naturally overlapping stone faded; deliberate camera-side guard was **0.300000012 opacity**,
  `magicSeen=3`, `magicFaded=1`, `magicOcc=0`. Overall boss visibility also includes other actors (min .29); that is
  separate from magic. No page, console or game errors on RTX 5070.
- Normal stage-1 T2 run (`r4/fight/{hold.png,sheet.png,earth.json}`) viewed at full size: shaded granular brown rock,
  broken summits, thin recessed fissures, front heroes and launched foes visible, and a chip/dust crumble rather
  than a 2+ s black wall. Peak 16 rocks, 0 page/console/game errors. Use --frames 48 --every 4 with the scenario so
  the sheet spans the whole eruption/hold/crumble, not just the first twelve frames.
- Production cast A/B first attempt (interrupted after cast, before report write): stage 2 candidate .83 ms vs
  baseline .85 ms on RTX 5070, **A/B .976 [.949,.992]**, 12/12 clean samples; 135 vs 140 calls; 0 new programs.
  Full persisted cast-only re-run and final boss/ride evidence are in progress; do not use the interrupted output
  as the sole performance artifact.
- FINAL stage-2 validation `r4/boss-final/{hold.png,sheet.png,earth.json,sightline-guard.png}` viewed: two Captains,
  Brann, Seraphine, adds and launched enemies remain in front of the shaded eruption. 48×66 ms samples, peak
  **21 rocks**, **magicOcc=0 throughout**. Forced guard: opacity 0.300000012, magicFaded=1, magicOcc=0. CPU-only
  negative control treating that SAME stone as opaque yields **magicOcc=1 / boss vis=0**, proving the probe no
  longer skips magic. Actual boss visibility can still be low due to heroes/adds (min .16); no magic cover.
- Final boss and normal-fight report: RTX 5070, **0 page/console/game errors**. Main source + new probes: syntax
  and whitespace pass (CRLF sources checked with core.whitespace=cr-at-eol). Production baseline/candidate builds pass.
- FINAL persisted perfbench: `r4/perf-dev-final/summary.md` + `perfbench.json`, stage-2 High cast at 1920×1080,
  **7.95 ms ≈1650 Ti**, 12/12 clean timer samples, **135 calls / 554k triangles**, overdraw **2.14 / p95 4**,
  **0 new programs**, normalized JS max 9 ms. Production A/B first cast had no regression; final dev report is the
  complete persisted verification after the later A/B retry hit shared-browser readiness timeouts.
- Reproduce boss evidence: `EARTH_BOSS=1 EARTH_GUARD=1 node tools/capture.mjs --url
  '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs
  --out progress/shots/magic-vfx/r4/boss-final --warm 0 --sheet --frames 48 --every 4`. Normal fight: omit both
  EARTH env vars, use stage=1 and no screen query, same scenario/frames/every. No Blender or boss source edits.

## Wave C1 r5 — earth footprint/fracture checkpoint
- Removed camera-relative rear placement. T2 resolves each moving enemy's current footprint when its wave arrives,
  raises a clustered fractured basalt mass at that location, then launches at the eruption peak; canon damage
  ledger and hit values retained. Replaced the full-screen decorative rank with target-linked ground fissures.
- Three unequal, separated basalt splinters form each column's real geometry. Blue-charcoal granular albedo/bump
  and brighter amber rune/magma seams distinguish it from olive stage scenery. Ground rupture glow/ring, radial
  dust, camera kick and caster light accompany eruption; original actor-overlap 30% fade stays enabled.
- Crumble shrinks/breaks the column in place while textured spinning pieces fall, split on landing into smaller
  chips and settle. New pooled `chip` field (one instanced draw) reuses the earth textures/material.
- Earth probe reports `fadedBelow1`, footprint bases and boss `magicOcc`; `hold.png` now selects the actual maximum
  column-height sample instead of a fixed timestamp that can miss a target-dependent eruption. Fresh captures pending.
- Refinement: fade now applies only within the projected actor protection rectangle; exposed bases/splinters stay
  opaque. This prevents the whole pillar becoming a ghost. `boss_dom.mjs` uses that same local rectangle and still
  counts exposed opaque stone (logged in CHANGELOG_SHARED); it does not skip the entire faded instance.
- FINAL real stage-2 boss evidence `r5/boss-final/{hold.png,sheet.png,sightline-guard.png}` viewed. Peak7 target
  columns; **fadedBelow1=104** across48 ordinary samples, **magicOcc0 in47/48**, one0.11 sample, mean0.00229.
  Forced guard opacity0.300000012: **magicOcc0**, same stone treated as opaque: **magicOcc1**. Both Captains,
  Brann and Seraphine remain legible. No page/console/game errors, RTX5070. No Blender/boss source/shared VFX edits.
- Normal fight `r5/fight-final/{hold.png,sheet.png}` viewed: three masses erupt under the launched foes (no rear
  rank), blue-charcoal splinters and amber seams are visible. **fadedBelow1=35**; no page/console/game errors.
- Exact boss command: `EARTH_BOSS=1 EARTH_GUARD=1 node tools/capture.mjs --url
  '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs
  --out progress/shots/magic-vfx/r5/boss-final --warm 0 --sheet --frames 48 --every 4`.
- Exact normal command: `node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1'
  --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r5/fight-final --warm 0 --sheet
  --frames 48 --every 4`. Targeted T2 timer/overdraw verification running via `tools/scenarios/earth_perf.mjs`.
- FINAL targeted T2 perfbench timer/calibration measurements (`r5/perf-t2/earth-perf.json`, 1600×900 High,
  DRS off): before cast **5.621 ms**, eruption/hold **6.480 ms**, falling fragments **6.190 ms ≈1650 Ti**.
  All three have12 clean samples (12/12/13 attempts), calls129/144/145; overdraw2.73/2.72/2.80, p957/8/8.
  These compare phases of one real fight, not an isolated source A/B. Program counts in this targeted wrapper
  include debug overdraw materials compiled by the official kit; use the ordinary perfbench run for runtime
  new-program checks. `perf-t2/{hold.png,sheet.png}` are also fresh normal-fight evidence with latest stage1 lighting.
- Targeted run records three actual `magic_t2` contacts at ticks292/301/313, **8 damage each**, and43 faded samples.
  The eruption samples' footprint bases and hit coordinates are persisted in `earth.json` (foes move slightly
  between eruption and the6-tick peak hit). No page/console/game errors.
- Exact targeted command: `node tools/capture.mjs --url
  '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_perf.mjs
  --out progress/shots/magic-vfx/r5/perf-t2 --warm 0 --sheet --frames 48 --every 4`.
- FINAL ordinary perfbench (`r5/perf-dev-final/{summary.md,perfbench.json}`): stage2 High cast,1920×1080,
  Brann+Seraphine, **8.04 ms ≈1650 Ti**,12 clean samples,133calls/591ktris, overdraw2.06/p954,
  **0 new runtime programs**, normalized JS max9ms. No exclusive lock used. Build, syntax/whitespace pass;
  all owned browser/capture/perf processes exited. Ready for critic, no further source edits this round.

QA commands (single lines, run from project root; shared server5190 only):
```bash
node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r5/fight-final --warm 0 --sheet --frames 48 --every 4
EARTH_BOSS=1 EARTH_GUARD=1 node tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r5/boss-final --warm 0 --sheet --frames 48 --every 4
node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_perf.mjs --out progress/shots/magic-vfx/r5/perf-t2 --warm 0 --sheet --frames 48 --every 4
node tools/perfbench.mjs --dev --stages 2 --phases cast --quality high --samples 12 --frames 2 --no-alloc --retry 0 --cp-secs 60 --timeout 180000 --out progress/shots/magic-vfx/r5/perf-dev-final
```

### Wave C1 r5 addendum — stage1 storm whiteout
- Reproduced the board's exact seed3/9s-warm melee clip with call-stack tracing: frame45 luma **42.16→153.65**,
  then45.32 on frame46; clipcheck flash2/spike2. `storm-before/storm.json` proves two intentional global exposure
  pulses: co-op `knotSurge.js:35` flash0.4/#fff0e0 at tick618, then Gorrim T2 `chainTempest` flash0.35 at tick635.
  Brann T2 and Gorrim T2 start on adjacent ticks560/561. This is the post-process overlay, not stage1 haze lighting.
- Removed those global flash mixes and the analogous T3 Thunder Anvil flash. Existing local sky/target bolts,
  overhead Knot Surge rings/core, storm-star and optical CA accents preserve the lightning payoff. No extra
  geometry, particles, lights, render passes or shader programs; no renderer/stage source edits.
- FINAL board-matched replay `r5/storm-final/clip.mp4`: **clipcheck freeze0/spike0/flash0/blank0**,60frames×33ms,
  RTX5070,0page/console/game errors. Both T2 casts occur on the same ticks560/561 as the before run; post trace has
  no positive global-flash calls. Frame44/45/46 mean luma now **42.114/41.893/45.401**, largest whole-clip adjacent
  luma change **11.688** (under25), persisted in `luma-summary.json`. `storm_0045.png` viewed: heroes and foes clear,
  local bolts and overhead knot still bright. Before/after final census identical148calls/667692tris/114programs.
- Exact reproduction/verification (scenario records post-pulse call stacks through the same9s warm):
```bash
node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --scenario tools/scenarios/storm_flash.mjs --out progress/shots/magic-vfx/r5/storm-final --warm 0 --sheet --frames 60 --every 5 --mp4 --keep-frames
node tools/clipcheck.mjs progress/shots/magic-vfx/r5/storm-final
```
- T3 + Knot Surge regression `r5/storm-anvil/clip.mp4`:150frames×33ms, actual BrannT2/GorrimT3 casts at tick240,
  no positive global-flash calls, **clipcheck flash0/freeze0/blank0**. Four motion spikes at2/3 and57/59 inspected:
  intro camera pull-back/charge and local anvil/star/cut-in impact. Largest adjacent whole-frame luma change
  **6.760**, below25. Local impact PNGs57/60 viewed; no beige/white overlay. RTX5070,0page/console/game errors.
  All addendum capture processes exited; syntax/whitespace pass. No GPU additions, damage/timing changes or commits.
```bash
STORM_TIER=3 STORM_SURGE=1 node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --scenario tools/scenarios/storm_flash.mjs --out progress/shots/magic-vfx/r5/storm-anvil --warm 0 --sheet --frames 150 --every 13 --mp4 --keep-frames
node tools/clipcheck.mjs progress/shots/magic-vfx/r5/storm-anvil
```


## Wave C1 r6

Earth fix checkpoint (implementation complete, verification in progress): separate per-fighter screen masks replace the r5 union rectangle in the shader. Protected pixels discard stone and emissive together; exposed stone is alpha 1 and writes depth. Seam radiance also scales by the same visibility through the soft edge. The original union metadata remains available for the existing boss probe; actual four masks are recorded in earth.json.

Target-linked columns now rise 1.05 m behind each foe, 1.4 times logical height (minimum 2.8 m), with stronger crown-clearing launch for ordinary foes. Existing boss poise still owns boss launch immunity. Two companion eruptions fill the three-foe opening wave to a five-column row. Broader cleaved summits and alternating fault offsets add real ledges. Neutral warm-grey stone and dimmer/sparser amber fissures replace saturated blue panes.

Crumble uses cleaved five-plane shards instead of subdivided icosahedra: mostly small splinters and one larger shard per upper burst; downward initial velocity, gravity 18, one damped bounce, secondary chips and contact dust. All fragments remain one instanced draw. Redundant toNonIndexed conversions removed from the already non-indexed boulder and storm pommel. No Blender, new passes, mount, enemy, stage or UI source edits.

Final refinement: each target site tries six lateral offsets (±0.24/0.85/1.2 m), 1.05 or 1.55 m behind the target, and minimizes current fighter overlap before spawning. This is target-linked placement, with the wave still resolving the moving target on arrival. The four independent masks now have rounded body envelopes. A front-face depth check avoids cutting holes in stone already behind the actor. Companion columns use the caster's central gaps (x ±1.2 m in the opening wave), so they do not merge with the later moving-target eruptions.

### Final results (RTX 5070; read the calibrated ≈1650 Ti column)

| Check / evidence | Result |
|---|---|
| Boss `boss-final/hold.png`, `sheet.png`, `earth.json` | Maximum summed-height sample **22**, tick **757**: **6** simultaneous columns; **3** completely unmasked, **3** local-mask-only. All exposed stone alpha **1**, no whole-column fade. Boss **magicOcc 0 in all 48 ordinary samples**, including peak. |
| Boss sightline guard | Forced foreground column clears boss: **magicOcc 0**, boss visibility **1**; identical stone treated as opaque in CPU negative control: **magicOcc 1**. Viewed `sightline-guard.png`: captain clear, exposed stone/base and seams remain. |
| Normal `normal-verified/hold.png`, `sheet.png`, `earth.json` | Peak sample **23**, tick **322**: **5/5 unmasked opacity 1**. Three real `magic_t2` contacts at ticks **292/301/313**, **8 damage each**. Target column scale ≥1.4× logical foe height (minimum 2.8 m); boss poise still prevents boss launches. |
| Targeted kit, before cast | **5.801 ms ≈1650 Ti**, 12 clean / 12 attempts, 128 calls, overdraw **2.77 / p95 7**. |
| Targeted kit, full five-column hold | **6.856 ms ≈1650 Ti**, 12 clean / 12 attempts, 143 calls, overdraw **2.77 / p95 8**. This new checkpoint waits for all five columns, unlike the older wrapper's early `heightSum > 4` checkpoint. |
| Targeted kit, falling fragments | **6.268 ms ≈1650 Ti**, 12 clean / 14 attempts, 144 calls, overdraw **2.71 / p95 8**. |
| Pre-edit targeted reference `perf-before/earth-perf.json` | Before / early eruption / falling fragments **5.862 / 6.589 / 6.403 ms**. Different phase density from the final full-five hold; no isolated percentage A/B claim. |
| Ordinary stage2 High cast `perf-final/summary.md` | **8.04 ms ≈1650 Ti**, 12 clean, 133 calls / 591k triangles, OD **2.06 / p95 4**, **0 new runtime programs**. Same 8.04 ms as r5. Existing shared **passPx 9.94** and normalized **JS max 83 ms** remain above their global gates; this is not a claim that every project perf gate passes. |
| Final `cast-final/clip.mp4` | Exactly **60 frames ×33 ms** (1.95 s between first/last timestamps), **330 ms charge pre-roll**. Clipcheck **freeze 0 / spike 0 / flash 0 / blank 0**. Sheet, peak, and crumble viewed. |
| Warnings / errors | Final boss and clip: **0 warnings, 0 page/console/game errors**. All three redundant BufferGeometry conversion warnings gone. Targeted perf-only capture has one **UniformsUtils render-target-clone warning** from the official overdraw kit; no BufferGeometry warnings or errors. |
| Source checks | Four owned JS/MJS files pass `node --check`; production build with `tools/perfbench.vite.mjs` passes. `git -c core.whitespace=cr-at-eol diff --check` passes (existing meshes.js CRLF retained). |

Viewed findings: boss hold now shows heavy dark grey/green stone under the stage-2 lighting, with visible cut faces and amber fissures confined to the stone. Fighters and both captains remain in front and legible. Normal hold has five separated upright masses across the lane, broad sloping crowns and ledges; one marauder is above a crown, with the later targets still rising/falling. Both 2× crops show strata, recessed edges and restrained seams, with no transparent blue panes or floating orange lines. `normal-verified/crumble.png` shows thin angular, mostly small warm-grey shards near the ground and a few larger splinters, in low dust; the final clip sheet shows the sequential rupture rings, rising row, hold and first collapses. Bounce/gravity are implemented in the shared rock-field driver; these static frames alone are not evidence of bounce timing.

The live boss encounter no longer reproduces the old board's exact seven-column population: this run had nine actual T2 contacts and a peak of six overlapping column lifetimes. Report the real **3 unmasked + 3 mask-only** result, not “5/7 unmasked”. The requested alternative (mask-only fade, solid exposed stone) is implemented. Existing boss super-armour/poise owns boss launch immunity; no enemy/boss source was edited. No Blender, mount/fireball, hit-FX, stage, UI, or renderer edits. All owned capture/perf/build processes exited; no git commit.

Reproduction commands (project root; only server 5190; no exclusive lock):

```bash
# Node path used for every command in this round:
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node

# Pre-edit targeted reference (r5-era wrapper; captured before source changes).
$N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_perf.mjs --out progress/shots/magic-vfx/r6/perf-before --warm 0 --sheet --frames 48 --every 4

# Final boss and forced sightline guard.
EARTH_BOSS=1 EARTH_GUARD=1 $N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r6/boss-final --warm 0 --sheet --frames 48 --every 4

# Final normal fight plus official kit at the full five-column hold and falling-fragment phases.
EARTH_PERF=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r6/normal-verified --warm 0 --sheet --frames 48 --every 4

# Final clip: 330 ms unrecorded charge lead-in, then 60 captured steps at 33 ms.
EARTH_CLIP=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r6/cast-final --warm 0 --sheet --frames 60 --step 33 --every 5 --mp4 --keep-frames
$N tools/clipcheck.mjs progress/shots/magic-vfx/r6/cast-final

$N tools/perfbench.mjs --dev --stages 2 --phases cast --quality high --samples 12 --frames 2 --no-alloc --retry 0 --cp-secs 60 --timeout 180000 --out progress/shots/magic-vfx/r6/perf-final
PB_OUT=/tmp/kca-earth-r6-build $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
$N --check src/magic/_earthStone.js
$N --check src/magic/meshes.js
$N --check src/magic/spells/brann.js
$N --check tools/scenarios/earth_magic.mjs

git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/magic/meshes.js src/magic/spells/brann.js

# Exact 2× crops, no retouching.
$N --input-type=module <<'JS'
import fs from 'node:fs';
import sharp from 'sharp';
const root = 'progress/shots/magic-vfx/r6';
fs.mkdirSync(root + '/crops', {recursive:true});
await sharp(root + '/normal-verified/hold.png').extract({left:450,top:285,width:170,height:300}).resize(340,600).png().toFile(root + '/crops/column_2x.png');
await sharp(root + '/boss-final/hold.png').extract({left:1180,top:190,width:230,height:530}).resize(460,1060).png().toFile(root + '/crops/boss_column_2x.png');
JS
```

## Wave C1 r7

Implementation checkpoint: read all three r6 seats and Opus eruption tiles. Pre-edit exact standard stage-2 cast command remains **8.04 ms ≈1650 Ti**, 12 clean/13 attempts, passPx9.94, 0 runtime programs; normalized JS max16ms (raw23.5), so the previous83ms max was not reproduced in this run.

Each T2 column now owns a real target and breaches at its feet on the SAME simulation tick as S.strike; column rise uses simulation age, including hitstop. Removed the two empty early eruptions beside Brann. Canon8 damage remains in SpellKit's ledger. Three authored basalt variants (seven hexagonal joints each, unequal broken crowns, recessed hot surfaces, substantial open fractures) are queued for the two shared Blender slots. Heat is encoded in a second UV channel (also vertex alpha for asset inspection), converted to a separate geometry attribute on load; exposed stone remains solid with the same four independent fighter masks. Eruption energy cools white-hot→amber in the existing lit material; pooled warm light plus baked warm bevels, existing magic.darkHold/spellLight and camera shake/punch. Crumble swaps the whole mass into10 large shaded blocks+18 smaller chunks per column, gravity15, bounce.3 and dust; one instanced fragment draw, no new passes.

Verification pending assets and real-game captures. Final table and exact commands will follow below.

Preview checkpoint: `normal-preview/strike-probe.json` passes **3/3 actual foes** (three grunts in this opening wave): distances0, breach/strike/launch ticks277/281/281, each8 damage, column3.3m versus fighter1.86m (**1.77×**). No cosmetic columns. Viewed hold/peak/crumble/sheet: seven-joint clusters and brighter recessed seams are readable; real chunks occupy the former mass. Preview held seams were too pale, so final shader cools to stronger saturated amber. Normal probe records101 bounces/102 landings by the last sample. Existing magic hooks reach exposure multiplier.4, caster light32; camera trauma peak.975.

Boss preview found a regression that is NOT accepted as final: magicOcc.14 in2/48 frames, even though peak was0. A depth shortcut incorrectly classified a joint projecting in front of the captain; removed the shortcut and now protect every projected body overlap, still as four separate masks with exposed stone fully opaque. Captains are Enemy group members with `poise`, not kind `boss`; fixed that classification in strike telemetry (their launch remains canonically blocked by boss poise). Final boss verification pending. Preview clipcheck: freeze0/flash0/blank0,9 motion spikes at15–23 during the visible camera kick/eruption; final clip will be checked separately.

Reproduction commands (all from project root; one existing server5190, shared slot wrappers; `N=/home/knotz2/.local/share/fnm/aliases/default/bin/node`):

```bash
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node
$N tools/progress.mjs --item magic-vfx --status building --iter 7

# Same standard 1080p High cast command before/after; no new server or exclusive lock.
$N tools/perfbench.mjs --dev --stages 2 --phases cast --quality high --samples 12 --frames 2 --no-alloc --retry 0 --cp-secs 60 --timeout 180000 --out progress/shots/magic-vfx/r7/perf-before
$N tools/perfbench.mjs --dev --stages 2 --phases cast --quality high --samples 12 --frames 2 --no-alloc --retry 0 --cp-secs 60 --timeout 180000 --out progress/shots/magic-vfx/r7/perf-after

# The first queued preview wrapper ended143 before acquiring a slot; retry below completed. One release build.
$N tools/blender-run.mjs --log blender/out/magic_basalt_r7_preview.log --what 'magic basalt preview' --owner magic-vfx -- -b --factory-startup -P blender/build_magic_basalt.py -- --preview
$N tools/blender-run.mjs --log blender/out/magic_basalt_r7_release.log --what 'magic basalt release' --owner magic-vfx -- -b --factory-startup -P blender/build_magic_basalt.py -- --release

# Initial real-game inspection (before final amber cooling / conservative masks).
EARTH_PERF=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/normal-preview --warm 0 --sheet --frames 48 --every 4
EARTH_BOSS=1 EARTH_GUARD=1 $N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/boss-preview --warm 0 --sheet --frames 48 --every 4
EARTH_CLIP=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/cast-preview --warm 0 --sheet --frames 60 --step 33 --every 5 --mp4 --keep-frames
$N tools/clipcheck.mjs progress/shots/magic-vfx/r7/cast-preview

# Final release assets + amber cooling. earth.json and strike-probe.json are produced by every run.
EARTH_PERF=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/normal-verified --warm 0 --sheet --frames 48 --every 4
EARTH_BOSS=1 EARTH_GUARD=1 $N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/boss-verified --warm 0 --sheet --frames 48 --every 4
EARTH_CLIP=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/r7/cast-grain --warm 0 --sheet --frames 60 --step 33 --every 5 --mp4 --keep-frames
$N tools/clipcheck.mjs progress/shots/magic-vfx/r7/cast-grain

PB_OUT=/tmp/kca-earth-r7-build $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
$N --check src/magic/_earthStone.js
$N --check src/magic/meshes.js
$N --check src/magic/spells/brann.js
$N --check tools/scenarios/earth_magic.mjs
python -m py_compile blender/build_magic_basalt.py
git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/magic/meshes.js src/magic/spells/brann.js
```

Rejected evidence checkpoint: the first amber-cooling edit declared GLSL `radiance`, colliding with Three's `lights_fragment_begin` local. `cast-final` and `normal-final` showed invisible columns despite empty ordinary console/game-error counters (Renderer disables `checkShaderErrors` outside debug). Those directories are NOT final evidence. Renamed to `stoneRadiance` and added an explicit LINK_STATUS audit before casting and after evidence capture in earth_magic.mjs. `cast-verified` and `normal-verified` are the replacement runs; boss-final had not acquired a capture slot before this correction. The invisible-column clip was also clipchecked (0freeze/8motion/0flash/0blank), but it is rejected regardless of that result.

Verified shader/mask checkpoint: `boss-final/earth.json` now has **magicOcc0 in48/48** ordinary samples, peak9 target columns with9 local masks (all exposed stone solid), forced guard0 versus opaque negative control1; strike probe9/9 pass including2 canonically unlaunched poise captains. All122 linked programs pass the new link audit. `cast-verified` has116/116 linked programs and3/3 exact tick contacts; clipcheck0freeze/9motion/0flash/0blank, eruption15–17 and shake15–23.

Final surface refinement after viewing the2× crops: periodic sine grain still produced wood-like horizontal alias bands on tall rods. Replaced it with integer-hashed mineral grain and reduced basalt bump. No added texture samples, materials, lights, geometry or passes. `boss-grain` / `cast-grain` are the final recaptures for this texture-only change; `normal-verified` was queued and loads the final source. No further source edits planned.

### Final results (RTX5070; calibrated ≈1650Ti, not realtime fps)

| Check / evidence | Result |
|---|---|
| Final boss `boss-verified/{hold,sheet}.png`, earth.json | **magicOcc0 in48/48**, peak9 target columns (all9 local-mask-only, exposed stone opacity1); forced guard0 versus opaque control1. Strike probe9/9 pass, including2 poise captains with canonical launch immunity.122/122 programs linked;0warnings/page/console/gameerrors. |
| Standard stage2 High1080p cast, exact same command | Before **8.04ms**,12clean/13; after **8.04ms**,12clean/12.133calls/595ktris,passPx**9.94** unchanged,OD2.06/p954,max17,0new runtime programs. |
| Shared JS gate remeasurement | Before normalized max**16ms** (raw23.5), after**8ms** (raw11). The previous83ms normalized max did not recur; this does not establish a global project's worst-case JS pass. Shared passPx9.94 still exceeds8. |
| Targeted T2 kit `normal-verified/earth-perf.json` | Before**5.868ms** (12clean/18), full3-column hold**7.214ms** (12/17), falling fragments**6.391ms** (12/19). Hold149calls/623ktris,OD2.62/p956; fragments142calls/610ktris,OD2.50/p956. The r6 hold6.856ms was5 columns with different roster/geometry; do not call these an isolated same-density A/B. |
| Stage1 `normal-verified/strike-probe.json` + `cast-grain/strike-probe.json` | **3/3 pass**, base distance**0**, strikeTick==breachTick==launchTick**277/281/281**,8damage each.3.3m columns /1.86m fighters =**1.77×**. Exactly3 actual foes, no dummy fillers around the hero. |
| Final clip health | **0freeze /9motion /0flash /0blank**,0warnings/page/console/gameerrors; all9 flagged frames15–23 viewed. |
| Final60-frame stage1 cast | `cast-grain/clip.mp4`:60×33ms,330ms charge pre-roll, eruption in frames**15–17**. Peak3 columns; exposed opacity1,1 fully unmasked +2 with local masks at the latest peak. Frame28 right-hand variant0 is unmasked and used for the2× peak crop. |
| Final radiance crop | `crops/lighting-pixels.json`: frame19 fixed130×190 column-face ROI (x1400,y410):**495 near-white pixels** (R≥245,G≥230,B≥190),**922 hot pixels** (R≥240,G≥170). No ground-ring pixels in this ROI. Viewed eruption and peak crops: warm light on the rock lip and nearby launched foe; amber hold crop keeps dark shaded sides. |
| Crumble |10 broad shaded blocks +18 smaller chunks per column (84 crumbling pieces across3 foes), gravity15,bounce.3,dust. Final clip ends with62 bounces/32 landings; longer targeted run records101/102 including eruption chips. `cast-grain/crumble.png` and normal-verified/crumble.png show real mass spread over the lower half of former columns, with low brown dust. |
| Shader and source checks | Explicit LINK_STATUS: cast-grain116/116 and normal-verified149/149 valid (the latter includes official overdraw clones). JS/MJS syntax checks, Python compilation, production Vite build and CRLF-aware whitespace check pass. |

Final stage1 material evidence is `cast-grain/{hold,peak,crumble,sheet}.png`; the normal-verified browser had already loaded the earlier grain while waiting for its capture, so its timing/physics/performance evidence remains useful but its albedo is superseded. No geometry, lights, samples, materials or passes were added by the last grain-only refinement.

The final texture boss recapture `boss-grain` exited130 after42/48 frames, before writing earth.json/report/sheet. It is partial evidence only; no claim of a completed probe for that directory. Retrying the same48-sample boss scenario as `boss-verified`. The already completed pre-grain boss-final48/48 zero-occlusion result remains recorded above.

Viewed final stage1 findings: bright base rings are centred on the three actual grunts; the grunts leave their bases as the columns rise and are well above the crowns at hold. Exposed stone stays dark and solid; the new grain removes the horizontal sine bands. Crops show bright recesses and warm lips, with one intentionally broad central molten pocket; the held pocket is orange, rather than white. Large planar facets remain visible at2×. The earliest crumble still shows ten heavy blocks spread over the full column height; the longer normal fight's later crumble shows those blocks fallen into a low pile with dust. Local body masks are conspicuous as holes in some dense boss clusters; this preserves readability, not a claim of invisible masking.

Exact crop/motion-strip/lighting-ROI reproduction: `$N progress/shots/magic-vfx/r7/build-evidence.mjs`. The script asserts column variant0 is fully unmasked at frame28 before writing peak_unmasked_column_2x.png (first fully clear frame, strongest remaining energy). Frame25 was still locally masked under the corrected conservative policy and is not the final unmasked crop.

Final clipcheck: `cast-grain`: **freeze0 / spike9 / flash0 / blank0**,60frames/1.95s. All9 flagged transitions15–23 viewed in `crops/kick_frames_15_23.png`: expanding rupture rings, rising columns, launched foes and camera kick; no blank/frozen frames or global flash. Final clip has0warnings,0page/console/gameerrors. Targeted-perf capture alone has the official kit's one UniformsUtils render-target-clone warning.

A final redundant standard benchmark attempt (`--out progress/shots/magic-vfx/r7/perf-verified`, otherwise identical to the recorded command) exited130 after acquiring a slot, before measurements. It is not a result. Retain the complete `perf-before` / `perf-after`8.04ms pair; the subsequent material edits changed colour/noise values and fixed the local GLSL name, with no new GPU work or passes. The final T2 material/physics is independently exercised by LINK_STATUS and the targeted GPU kit; do not claim the interrupted benchmark passed.

Final boss retry completed: `boss-verified`48 ordinary samples +guard,9 simultaneous target columns at peak (tick765), all9 use local masks, **0magicOcc throughout**. Guard remains0 versus opaque negative1.9/9 strike probe passes (7 launched minions,2 canonically armoured captains);122/122 linked programs,0warnings and0page/console/gameerrors. Viewed hold/sheet/guard: captains and heroes stay legible amid tall clusters; the body-shaped windows are visible in the most crowded shot. Collapsing stones produce a substantial shaded pile and brown dust; no claim that the mask cutouts are aesthetically invisible. Final pack: progress/shots/magic-vfx/r7/pack.json. Review HTML previewed with no console messages.

Handoff: ready for blind critique, iter7. All owned capture, perfbench, build and Blender processes exited; no server started and no git commit. No mount/fireball, hit-FX, enemies, stages, renderer, UI or boss-camera edits. Remaining limits: broad planar basalt facets / conspicuous local body cutouts under crowding; shared passPx9.94; final redundant standard bench interrupted as disclosed. No new render passes. The final source still needs the critic board's aesthetic judgment.

## Wave C2 r1

Milestone 1 — read shared brief, architecture/perf/API, r7 notes and all three r7 critic seats; viewed docs/refs/c2/vfx/earth_stone_pillars.png before planning. Reference shape language: broad jagged ascending basalt row, branching magma, incandescent breach, dusty debris and warm light around readable fighters. New approach replaces stacked seven-rod posts with three broad interlocking chipped shards per cluster, adaptive face topology around recessed branching cracks, real surface relief, independent heat UV and mineral albedo. Preview generated through the shared Blender wrapper (7344 triangles/variant); one release build reserved after inspection. Baseline standard stage2 cast: 8.14ms ≈1650Ti,12/12 clean,133calls,601ktri,passPx9.94,OD2.08/p954,0new programs (progress/shots/magic-vfx/c2r1/perf-before). Runtime changes and verification next.

Milestone 2 — viewed game-camera preview hold:10 broad clusters now span the lane and occupy roughly half the frame height, compared to r7's three narrow posts; branching magma reads continuously through hold, actual grunts remain visibly launched (3/3 exact-tick strike probe passes), no errors,116 valid linked programs. The preview used debug boxes for implementation inspection and is NOT final board imagery. Fixed summit heat interpolation (unwanted orange cap spokes), moved mask projection into a late render system after camera movement and before attribute upload, and named metadata honestly: `magicOpacity=1` for exposed stone, `magicProtectedOpacity=.025` within feathered silhouettes, `magicSampleOpacity` implements the same expected dither coverage on CPU. Shared boss probe has additive callback support, logged in CHANGELOG_SHARED. Shared authored fire/smoke API is now READY; earth uses its smoke row for breach/crumble dust with brown mineral tint, in the existing96-instance pool. Target-following warm spill reuses existing point-light slots (no added lights/passes).

Milestone 3 — single release build completed via tools/blender-run.mjs:11304 triangles per basalt variant,732-triangle chipped debris,512² mineral albedo; no concept pixels shipped. L1 uses the same authored shard family, L3 uses its equant cluster, L4's fault spikes/rubble share the set while retaining the canonical titan fist. All owned JS and both touched scenario files pass syntax/whitespace checks; Python compiles. Final normal/targeted GPU, boss guard and standard cast perf are running through shared slots, with all-tier QA queued. Final-mask projection runs after camera render (order88) so its GPU attributes are uploaded for the same frame.

Verification refinement — initial release normal:3/3 strikes correct,10columns,0errors; targeted before/hold/crumble6.40/9.47/8.53ms ≈1650Ti,12clean each; hold OD3.13/p957. Standard stage2 cast8.62ms after vs8.14 before,0runtime programs. Boss CPU coverage now honestly reports0.36 peak /0.46 forced guard (opaque negative1); viewed body silhouettes are visible, but this is a regression against the prior visibility gate and not accepted as final. Refined feather to a broader tapered silhouette, prioritized heroes/captains within the four-mask budget, capped large-target column height4.15m, and draws opaque protected basalt before scenery to reduce hidden-surface shading. Added gain control so crumble chips cool to dim mineral seams instead of keeping full pillar radiance. New captures required for these changes; earlier final-* directories are superseded visual/perf checkpoints.

Shared-file interruption: perf-release measured6.61ms but its console contains `stage:stage2.build TypeError reading geometries` from stage1/huts.js called by stage2/village.js; REJECTED, missing world geometry. Reported to stage owner in coordination board, waiting for compatibility repair and rerunning. Last complete standard measurement remains8.62ms. Early all-tier run confirms canon totals4/16/24 on all recorded targets, no shader/game errors. Final all-tier run additionally measures peak triangles and a real offscreen GPU coverage test versus the CPU silhouette equation, with opaque negative control. L4 uses one shard from the authored cluster (3768tris) for its72-spike fault instead of tripling geometry unnecessarily.

Milestone 4 — final T2 stage1 normal+clip complete:10columns,3/3 same-tick contacts,8damage,115/115 clip programs linked,0warnings/page/console/gameerrors. Targeted normal before/hold/crumble6.43/9.34/8.48ms ≈1650Ti,12clean each; hold137calls/1.112Mtri,crumble140calls/1.292Mtri (under1.5M); OD3.17/p957 (mean slightly above3; shared roof/world baseline2.74). Stable60×33ms clip clipcheck0freeze/4motion/0flash/0blank; viewed16/17/18/20 eruption/camera kick. Viewed hold, frame17 and rubble: dark broad fractured forms, continuous amber recesses, warm ground spill, above-crown foes and dimly cooling rubble. Wide feather removes rectangular cutouts but can noticeably dissolve large portions of a cluster around several nearby fighters; this is a candid aesthetic limit for the board.

The corrected boss-release has0magicOcc in48/48 ordinary samples and forced guard0 versus opaque1; however its stage build hit the shared hut error so the visual is REJECTED. Stage owner restored backward-compatible buildHut at03:48UTC. Clean boss and standard cast benchmark retries are queued. No source changes planned pending test results.

Milestone 5 — real GPU/CPU fade parity passes: core coverage GPU.025284 vs CPU.025; feather.348077 vs.348757; exposed1 vs1; opaque negative1. `tiers-release/dither-gpu.json` proves the shader's dither coverage matches the separately named telemetry. Canon4/16/24 also passes. Peak census caught T3/T4 at1.78M/1.72Mtri, beyond the1.5M budget, despite their standard cast checkpoint staying cheaper. Fixed the excess: boulders now use the732-triangle authored equant fragment rather than the11304-triangle column cluster (retaining basalt relief/cracks/material), and T4 uses one shard per fault site rather than two. Final tier verification now asserts triangle budget as well as damage, links and error-free execution; keeps four distinct impact images per tier in one12-tile sheet.

Tier-budget diagnosis: the first LOD recheck still recorded1.53M T3/1.72M T4. This includes the earth comic inset, which rendered the entire village/other fighters again before the main scene although its depth mask discards that background. Small earth-only fix in owned CutIn.js now hides non-subject meshes during the inset render and restores them in finally; every light remains enabled, so no light-count/program variant change. Fire/storm inset behavior is untouched. This eliminates redundant world geometry rather than cutting the earth showcase. Final tier/dither/budget verification running again; earlier failing census is retained, not relabeled as passed.

### Final verified handoff (iter8)

- **Reference:** docs/refs/c2/vfx/earth_stone_pillars.png viewed first; used for the long broken silhouette, orange branching magma and eruption lighting. No concept image pixels shipped.
- **T2 showcase:** normal-release + cast-release:10clusters across the lane; actual target breaches at distance0, same breach/strike/launch tick,3/3 targets,8damage each. Real magma recesses retain amber energy at hold; short white-orange sword/base flashes, debris, ground spill and new authored smoke; shallow exposure minimum.76 instead of prior.4. Masked cores use stable2.5% dither, opaque survivors, broad feather. All exposed surfaces report opacity1.
- **Clean boss retry:** boss-verified after the stage-owner hut repair:48/48 ordinary samples magicOcc0, peak10columns, boss visibility1 throughout this run. Forced foreground guard magicOcc0 versus opaque negative1.9/9 target strike checks pass, including canonically armoured captain launch immunity.124/124 programs linked;0warnings/page/console/gameerrors. Viewed hold and guard. No missing-world error in this pack.
- **Opacity parity:** tiers-final/dither-gpu.json: core actual.025284 / expected.025, feather.348077/.348757, exposed1/1, opaque negative1. This renders the production stone shader into an offscreen diagnostic target and counts surviving pixels; metadata is no longer a misleading whole-column0.
- **Other tiers final:** tiers-final/all-tiers.json passes canon4/16/24 per recorded target,0game/link errors. Peak T1.827M/117calls, T3.918M/137calls, T4**1.114M/150calls**, including inset submission. The earlier1.5–1.8M failures are superseded by the earth-only subject inset and low-cost shared boulder/shard geometry. Viewed12-tile sheet: earth insets retain their head/chest subject and procedural comic backdrop. Fire/storm inset path unchanged.
- **Standard High1080p cast before/after:** perf-before **8.14ms ≈1650Ti** (12clean/12attempts) → perf-verified **8.14ms** (12/14),134calls/605ktris,OD2.07/p954,0new runtime programs,normalized JS max7ms. These are shared-tree runs, not an isolated statistical A/B; later boulder/inset changes only remove redundant submissions and are covered by the tier census.
- **Targeted T2 High1600×900:** normal-release official GPU kit: before6.43 / full hold**9.34** / fragments8.48ms ≈1650Ti;12clean each. Hold137calls/1.112Mtri; fragments140calls/1.292Mtri. Mean OD**3.17/3.08**,p957; slightly over the mean3 gate (base2.74). Shared standard passPx**9.94** remains over8; no claim that all global perf gates pass. The targeted kit alone has the official render-target clone warning; final clip/boss have0warnings.
- **Clip:** cast-release/clip.mp4 =60×33ms,1.95s first-to-last,330ms pre-roll. clipcheck0freeze/4motion/0flash/0blank; flagged16/17/18/20 viewed as emergence/launch/camera movement. Full-frame hold, breach17, rubble and honest2× basalt/rubble crops viewed. Source syntax, Python compile, production Vite build and CRLF-aware whitespace checks pass.
- **Aesthetic limits for blind critic:** repeated tall planar facets remain at close distance; broad dither can dissolve much of a cluster where several fighters overlap, leaving some crown remnants. The row/lighting/shape now differ substantially from the prior thin post approach, but shipped-game parity is for the external board to judge. Review especially the crowded boss composition and the glow/stone balance. No claim of a critic PASS.

Final reproduction (project root, existing5190 only, shared capture/Blender wrappers):

```bash
N=/home/knotz2/.local/share/fnm/aliases/default/bin/node
EARTH_CLIP=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/c2r1/cast-release --warm 0 --sheet --frames 60 --step 33 --every 5 --mp4 --keep-frames
$N tools/clipcheck.mjs progress/shots/magic-vfx/c2r1/cast-release
EARTH_BOSS=1 EARTH_GUARD=1 $N tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&p2=seraphine&bot=1&seed=1&screen=3' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/c2r1/boss-verified --warm 0 --sheet --frames 48 --every 4
EARTH_PERF=1 $N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/c2r1/normal-release --warm 0 --sheet --frames 48 --every 4
$N tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_tiers.mjs --out progress/shots/magic-vfx/c2r1/tiers-final --warm 0 --sheet --frames 1
$N tools/perfbench.mjs --dev --stages 2 --phases cast --quality high --samples 12 --frames 2 --no-alloc --retry 0 --cp-secs 60 --timeout 180000 --out progress/shots/magic-vfx/c2r1/perf-verified
# ONE release build was run, after preview inspection:
$N tools/blender-run.mjs --log blender/out/vfx_earth_c2_release.log --what 'C2 earth basalt release' --owner magic-vfx -- -b --factory-startup -P blender/build_vfx_earth_basalt.py -- --release
PB_OUT=/tmp/kca-earth-c2-build $N node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
```

Final evidence excludes preview debug boxes, initial over-budget tier checks, and the boss-release/perf-release attempts that loaded during the shared hut compatibility error. All owned capture, Blender, perf and build processes exited; no server started and no commit.

### Wave C2 r1b — pre-board fixes (iter8)

Milestone 1 — reviewed reference + original hold/crop. Replaced cap-centre fans with ear-clipped stepped planar crowns. Face topology now consists of irregular rock platelets with recessed branching cellular fractures, chipped bevels and horizontal/diagonal breaks; heat fades strongly toward the crown. Lowered charcoal albedo and sky/ambient response, retaining warm crack spill and existing lights. Scenic row now alternates shorter leaning foreground shards with deeper, varied-height columns and wider gaps. Damage timing and actual target breach positions unchanged. Static left-front pile is present before the spell; requested stage-owner correction on _coord-C2 rather than silently modifying their geometry. Preview and gameplay verification next.

Verification checkpoint — owned source syntax + Python compile pass; production Vite build passes after a trivial logged shared CrowdDirector comment/newline repair. Preview Blender job queued (2 slots held by enemy art); no extra process/server bypass. Foreground scene wood filter now excludes thin charred splinters around near-camera rock piles, a minimal shared edit recorded in CHANGELOG_SHARED.

Milestone 2 — viewed new topology in real game. Cap fans gone; broken row opens the right-side lane and fighters remain visible; near-pile black wood spikes gone. First charcoal pass was too black and the complete fracture cells read like stained glass. Before release, lifted the matte charcoal slightly (still below old lavender), increased per-plate relief and chipped crown bevels, and interrupted/cool-varied the fracture network so it no longer outlines every cell at equal strength. Preview geometry3984tris/column vs11304 original;776/chip. Initial Blender preview had tessellation API TypeError despite Blender exit0; fixed the5.2 index-return API and inspected the successful export log; initial failed/old-mesh capture excluded from final evidence.

Milestone 3 — final preview4 exported4044tris/column and524tris/solid chip (old11304/732), neutral charcoal mineral grain with isotropic UV scale, stepped bevelled crowns, interrupted root-bright fractures. Final source frozen. One release build queued; same deterministic generator/topology as preview4, hashes saved to verify asset parity for captures. Cast MP4, targeted GPU hold/debris, boss guard queued through shared browser slots. No new server.

Milestone 4 — single r1b release completed via shared wrapper with --python-exit-code1; all owned source, texture and four GLB hashes exactly match preview4 used by the final captures. Final columns4044tris (-64% vs11304), closed chips524 (-28% vs732). Final cast60×33ms:3/3 target breaches at distance0, exact strike/launch tick,8damage each;114/114 linked programs,0warnings/page/console/gameerrors. Targeted High1600×900 official GPU kit: baseline6.57ms, hold**8.67** (previous9.34), debris**8.31** (previous8.48),12clean each. Hold136calls/1.071Mtri; debris138/1.235Mtri; OD3.14/p957 at hold,2.99/p957 at debris. GPU-kit-only render-target-clone warning remains as before; clip has none. Stage/world changed concurrently, so this is shared-tree before/after, not an isolated statistical A/B.

Viewed hold, full12-tile clip sheet, breach17, clipcheck spike contact sheet16/18/19/20, and crumble. Clipcheck:0freeze/5motion/0flash/0blank; all five spikes are the traveling eruption/launch/camera kick, not blank frames or cuts. Viewed honest nearest-neighbour2x top, split-top, face and foreground crops. Comparison `c2r1b/reference-side-by-side.png` = reference left / final hold right; `reference-eruption-side-by-side.png` compares breach17 to the reference's eruption moment. Reference has more organic edge chipping and much denser sustained dust/magma light; ours now has oblique stepped/bevelled caps without radial seams, charcoal faces with diagonal/horizontal branching breaks, root-bright cooling seams and a staggered open lane. The long row is retained at10clusters; the right side no longer forms a continuous hero-height screen. Static foreground stones are separate from spell debris; black wood needles were removed by the logged small stage edit, and stage owner subsequently preserved/refined that fix.

Remaining aesthetic limits to show the board honestly: cell boundaries are still angular and some broad column planes remain stylized; dense actor overlap can expose substantial dither, especially on the tall left column. Reference parity and critic PASS are not asserted. Hold OD3.14 is still above the mean3 gate. Boss/tier/standard cast checks pending.

Milestone 5 — all-tier regression PASS: T1 damage4, peak.734M/114calls; T3 damage16, peak.806M/135calls; T4 damage24, peak.919M/148calls, including inset submission;0game/link errors. Actual GPU dither core.025284 vs expected.025; feather.348077/.348757; exposed1/1; opaque negative1. Standard High1080p stage2 cast perfbench: **8.14ms ≈1650Ti**,12/12clean,132calls/604ktris,passPx**7.69**,OD2.07/p954,0newprograms,normalized JS max7ms. Matches prior8.14ms cast. The shared renderer's pass-pixel improvements are credited to the performance team, not earth. Production Vite build, owned source syntax, Python compile and CRLF-aware whitespace checks pass. Viewed all-tier12-tile sheet. Boss run still pending.

### r1b final verified handoff (iter8, r8b pre-board fixes)

Boss final:48/48 ordinary samples magicOcc0, visibility1, peak11clusters; forced foreground guard0 versus opaque negative1;10/10 target strike checks pass, including canonical captain launch immunity.123/123 linked programs;0warnings/page/console/gameerrors. Viewed hold and sightline guard: captains and both heroes read through the actual stone silhouettes. All owned wrapper/browser/perf/build processes exited; no server started and no commit. Final release assets and owned source hashes still match the preview4 capture hashes. The failed/older preview directories are not final board evidence.

Final board pack: `progress/shots/magic-vfx/c2r1b/pack.json`. Same stage1 cast, stage2 bosses and tier views as r8, plus honest2x angled-top/split-top/face/foreground crops and reference comparisons (reference always LEFT). Main still `cast-release/hold.png`, clip `cast-release/clip.mp4`; compare eruption `earth_0017.png` as well as late hold to the reference. Final progress remains magic-vfx iter8, critic, note `r8b pre-board fixes`. No claim of blind parity/critic PASS. Exposed broad planes and crowding dither remain the main visual limits; mean hold OD3.14 remains above3.

Reproduce with the same commands as r1 above, replacing `c2r1/` outputs with `c2r1b/`; release uses `blender/out/vfx_earth_c2r1b_release.log` and adds `--python-exit-code 1` before `-P`. Only one r1b release build was run after preview inspection; deterministic preview4/release assets are byte-identical. Shared edits this follow-up are the foreground splinter filter in stage1/props.js (stage owner preserved it) and a one-newline parse repair in CrowdDirector.js; both documented in CHANGELOG_SHARED and coordination board.

## Wave C2 r9

Milestone 1 — read shared rules, r8 board verdicts and all specified holds/crops/tier sheet plus earth reference. Removed the screen-space dither/mask shader entirely. New camera-ray placement searches beside/behind the contact before eruption; later foreground conflicts retire the whole instance. Canon contact effects remain at the victim's foot. Warm earth palette replaces green at every tier. Rebuilding basalt as offset stepped masses with sparse deep uneven incandescent cuts, physically chipped silhouettes and wedge fracture debris. Existing smoke API only; fire library untouched. Baseline standard S2 cast:8.24ms≈1650Ti,12clean/13,OD2.07/p954,0newprograms (shared tree).

Milestone 2 — preview1 game captures RTX5070,0page/console/game/link errors. T2 stage1 ten opaque clusters,3/3 exact same-tick strikes/launches,canon8. Boss guard relocates solid instance1.8m rearward,magicOcc0 vs deliberate foreground negative1,0fades. Preview exposed a boss_dom analytic false positive: centre-distance of a tall rear column was used over its entire projected box. Corrected magic-only grid samples to compare ray/box entry depth (no skinned raycasts), retained negative control, and added final-camera retirement after camera drama. Geometry preview1 reduced4044→1664–1688tris/cluster and524→216/chip; preview2 connects irregular fissure paths and widens deepest cores. T1–T4 initial damage4/8/16/24 PASS,peak1.016Mtris/149calls,inset included;no green. Awaiting shared Blender slot for preview2; no bypass/server.

Milestone 3 — preview2 viewed at game camera: jagged ledged masses, wider continuous irregular root fissures, no dither/halos. Generated1648/1648/1680tris per cluster and210/chip; single release queued after inspection. Source/assets frozen in c2r9/frozen-hashes.json. Earth-only cut-in uses continuous face tones/mineral backdrop; titan forearm compressed above wrist with warm rim and knuckle fissures. Broad dust rings removed from fault spikes; boulder smoke trails18Hz use public smoke API. Stage3 cast9.00ms≈1650Ti,12clean,OD2.71/p955,0newprograms. Shared-tree S2 interim8.33ms vsbaseline8.24,12clean; release remeasurement queued. Final cast/boss/tier evidence captures use frozen preview2 bytes, release parity will be checked.

Targeted hold first measurement:7.67ms≈1650Ti (faster than r8's8.67),butOD3.34 FAIL vs3. Identified redundant per-infill ground cards and the shared earth release dust ring. Removed scenic ground glow, narrowed scenic fissure decals/rings, reduced initial smoke cards, retained stronger real spell light/target pools; earth intro omits its old generic flat dust ring (individual spells provide smoke). Re-measuring;3.34 run retained as failing evidence,not called passed. Geometry release bytes unchanged.

Milestone 4 — single release exported; four GLBs + texture byte-identical to viewed preview2. Final-tier canon4/8/16/24 pass and GPU opaque coverage1.0/transparentfalse. First long perf+clip run hit screenshot30s timeout under contention (retained stage1-cast/report.json, not final). Second run stage1-final clean,hold7.68ms butOD3.06/debris3.24; reduced redundant low smoke and infill pool area again before stage1-verified. Boss guard uncovered a narrow missed body edge (14% box sample) in sparse runtime placement rays; expanded runtime grid11×15 and redoing boss-final, keeping foreground negative1. No mask/fade restored. A standard remeasurement hung >10min under contention and was stopped by ownPID662747; doctor cleanup only for orphan browser. Earlier clean standard8.33ms remains interim evidence;targeted verified run follows.

### Board gap → fixed (r9 evidence)

| r8 board gap | Implementation / verification |
|---|---|
| Grainy pale screen-door halos | Dither/mask shader deleted. Fully opaque side/depth placement; final-camera retirement. GPU test deliberately supplies old2.5% fade attribute and still measures100% opaque coverage. |
| Flat slabs / even cell web |1648–1680tri stepped offset basalt masses,chipped multi-level crowns,sparse physically recessed unequal emissive cuts;210tri irregular wedge chunks. Honest top/face/debris2× crops in c2r9/crops. |
| Almost no spell light | Stronger existing spell point light,no added light-count variant;root-bright emissive/bloom,short sword flash,local target ground pools,warm fighter highlights. |
| Cube debris / flat dust smear | Unequal wedge shard scales and gravity/bounce;authored billowing smoke via public FirePool API. Reduced redundant infill cards/landing puffs to protect overdraw. Infill spacing1.25→1.6m retains full lane span with wider gaps. |
| Green L1/L3 / dark L4 / flat cut-in | Warm stone/amber palette;shortened titan forearm,warm rim+emissive knuckles;earth inset keeps continuous face values on dark mineral backdrop. L1–L4 sheet includes L2 and no stage banner. |

![r8 board gap → r9 fixed comparison](../../progress/shots/magic-vfx/c2r9/board-gap-fixed.png)

Remaining art limitations: stylized planar basalt facets and stratified silhouettes remain; comparison is not a claim of reference parity or critic PASS. Whole-column retirement is intentionally abrupt if a fighter later crosses a foreground mass; review the cast strips for that safety catch. Captains retain canonical launch immunity. Shared tree/background art changed during this run,so timing comparisons are not isolated A/Bs.

### Final verified handoff — iter9

- **Final evidence only:** `progress/shots/magic-vfx/c2r9/{stage1-verified,boss-verified,tiers-final}`. Both stage/boss include60×33ms clips and annotated33ms eruption strips at1600×900 game camera. `board-gap-fixed.png` compares the board's r8 holds to r9; honest2× top/face/debris/opaque-boss crops in `crops/`. Reference viewed/used: `docs/refs/c2/vfx/earth_stone_pillars.png`; no reference pixels shipped.
- **Stage1 final:**9 fully opaque clusters at peak,0faded/dithered instances.3/3 target contacts at distance0,exact same strike/breach/launch tick,8damage.143/143 programs linked,0page/console/game errors. Viewed hold1×,eruption strip and debris crop. Stage/hero art changed concurrently; foreground grass/huts and triangle baseline differ from r8/interim runs.
- **Targeted High1600×900 GPU kit,12clean samples each:** baseline6.85ms≈1650Ti;full hold**7.46ms**,OD**2.61/p955**,147calls/1.401Mtris;fragments**7.35ms**,OD**2.58/p955**,145calls/1.418Mtris. Final measured gates pass. Prior3.34/3.48 and3.06/3.24 runs are retained as superseded failures. The kit creates counting-material programs;144-ish kit program counts are not runtime program compiles. Official kit-only render-target clone warning retained; ordinary boss/tier captures clean.
- **Boss final:**10/10 exact strike checks pass,including canonical captain launch immunity;60ordinary33ms samples,max analytic magic overlap**.03**,0fades,no stipple. Captains/heroes visible in the1× hold. Guard relocates a fully opaque foreground column;actualguard magicOcc0 / vis1 versus deliberate foreground negative magicOcc1 / vis0.123/123 programs linked,0page/console/game errors. Earlier guard failures were an oriented-box versus world-AABB mismatch: probe now transforms rays into each instance's local bounds. Sparse-grid expansion alone did not fix that false positive; the failed runs are retained honestly. Stage/actor occlusion logic unchanged.
- **Tiers:** L1/L2/L3/L4 exact4/8/16/24 per recorded target;peak.831/.860/.910/1.009Mtris in final-tier census,0game/link errors. GPU opacity probe coverage**1.0**,transparentfalse even when the old2.5% fade attribute is supplied. Sheet includes L2 and starts after the stage banner. Subsequent final T2 changes only reduce card density/widen infill spacing;final boss/hold cover the denser sightline grid.
- **Standard GPU checks:** baselineS2cast8.24ms→cleaninterim8.33ms≈1650Ti,12clean,OD2.07/p954,0newprograms,normalizedJSmax9ms. S3cast9.00ms,12clean,OD2.71/p955,0newprograms. A fresh standard rerun hung>10min and was canceled by its ownPID662747;do not label it passed or claim an isolated A/B. Final T2 hold/debris are measured separately above.
- **Motion:** stage1clipcheck0freeze/5motion spikes/0flash/0blank;five flagged frames16–20 viewed in33ms strip and are staggered eruption/launch/camera kick. Bossclipcheck0freeze/0spike/0flash/0blank. Local sword/base breach flashes remain short;clipcheck's full-frame flash count0 is expected.
- **Build/release:** syntax checks,Python compile,CRLF-aware whitespace and production Vite build pass. ONE release run after preview2 inspection;fourGLBs+texture byte-identical to preview2. `final-hashes.json` records final source/assets;`frozen-hashes.json` retains pre-density-refinement checkpoint. All owned processes exited (one hung perf canceled);no server started,no commit. Fire library files untouched.

Art limits for the board: basalt still has stylized broad planar faces/strata;cracks may read as bright linear channels in close crops. Dust is deliberately sparser to meet overdraw. Whole-instance retirement can pop a column if a fighter later crosses it. Boss analytic overlap peaks.03;do not claim universal zero occlusion. No critic PASS or reference parity asserted.

Reproduce using the r1 commands above, with `c2r9/stage1-verified` and both `EARTH_CLIP=1 EARTH_PERF=1` for the final stage run;boss uses `EARTH_BOSS=1 EARTH_CLIP=1 EARTH_GUARD=1` and `boss-verified`;tiers use `tiers-final --keep-frames`. Geometry release log:`blender/out/vfx_earth_c2r9_release.log`.

## Wave C2 r10

Milestone 1 — read r3_earth complete brief, C2 rules/architecture/API/perf/design, r8/r9 notes, all three r9 seats and viewed all seven requested reference/evidence images. Replaced the etched surface-channel generator with closed 3D Voronoi cells clipped from tapered basalt. Ten irregular solid chunks per column, contracted slightly for physically open root-weighted seams; only internal fracture planes carry magma heat. Exterior faces have chipped bevel lips and charcoal mineral material. UVs carry independent heat/bounce and rigid chunk pivot/id; the same one-draw instanced columns now rotate their actual solid chunks under gravity during collapse, cooling orange→red→dark. Preview wrapper completed; release reserved after visual review. Standard BEFORE stage2 cast8.24ms≈1650Ti,12clean,OD2.04/p954,132calls/604ktri,0newprograms (perf-before). Source contact correction/boss spacing/tier peak scenario in progress. No server/commit/shared fire source edits.

Milestone 2 — first full60×33ms preview:3/3 real columns have actual columnBaseToTarget0 (not the former contact-only metric), all strike/breach/launch ticks identical,8damage,0errors/119linkedprograms. Visual review caught UV.y export inversion making the bounce mask cover whole faces; corrected heat/bounce/pivot/id decoding. Second48-frame preview clean, dark exterior faces with exposed internal orange→white root planes and red→dark solid-cell collapse; no flat hanging cards. Added two shorter fractured basal toes (four cells) to break the single-post silhouette: final preview geometry1556–1576tri,216tri chips. Shared FirePool smoke remains the public API; no library source edits. Contact columns begin breaking at rider descent so an intact crown cannot cover the falling foe. Preview3 queued; one release remains reserved.

Milestone 3 — viewed preview3 hold and real boss hold at1600×900: root-bright open fracture junctions, dark stepped exterior, launched foes over their actual columns; Captains fully visible with low sparse stones instead of the former dark fence. ONE release wrapper completed; all four GLBs + mineral texture byte-identical to viewed preview3 (release-hashes.json). Columns1556/1563/1576tri,14solid cells including4basal-toe cells; chip216tri. Boss/peak-tier captures in progress; final stage33ms+targeted GPU kit and standardS2cast queued. Preview1 orange-mask export fault and preview2 simpler silhouette are superseded, retained as development evidence. No PASS claimed before final verification.

Verification checkpoint — standardS2cast before/after both8.24ms≈1650Ti,12clean,OD2.04→2.03,0newprograms. First targeted GPU run returned all-zero query timings and NaN OD after a valid baseline; rejected, not an over-budget result. Fresh diagnostic retry valid: before6.65/hold7.67/falling7.31ms,12clean each;holdOD2.39/p955,fall2.42/p955;1.138Mtri/162calls max. No lost context/GL error/unlinked program; official counting-kit clone warning only. Tiercanon4/8/16/24 and opaqueGPUcoverage1 pass;L4 peak visible,peaktier1.248Mtri. First boss probes caught6 then2 omitted contact columns; corrected initial-contact test to current breach crown with narrow sub-ground fallback, retaining real-time opaque retirement. Boss-final10/10contact checks pass,0gameerrors but analytic overlap peaked.21 at captain side/legs. Inspected frame33 and found guard compared against the near face of a padded actor box, allowing stones before the torso behind that face; changed guard to protect through the full box depth. Final view/perf/boss refresh follows; previous boss-final is superseded for occlusion gate.

### Final verified handoff — iter10

- **Canonical pack:** `progress/shots/magic-vfx/c2r10/pack.json`; machine-checked results + source/release hashes in `verification.json`. Final game captures are **stage1-release**, **boss-release**, and **tiers-peak**. Prior `boss-final` still had.21 analytic overlap and is superseded; do not use it as the visibility gate. `stage1-cast` returned invalid zero timings/NaN OD and is rejected. `perf-targeted` was a valid interim7.67ms/2.39 run, superseded by the stricter final guard run.
- **Different crack construction:** Blender half-space Voronoi split creates10main +4basal-toe CLOSED solid cells/column; contracted cells expose real tapered internal planes and chipped lips. Heat varies with interior depth/height; outer faces stay dark basalt with no painted fissure texture. Three silhouettes1556/1563/1576tri, chip216tri. One instanced draw/variant; no added render pass or light-count variant. Existing pooled warm point lights + magma bloom/nearby warm bevels persist. ONE release, byte-identical to visually inspected preview3;512² mineral texture unchanged in git. GLB UV.y inversion corrected for bounce and rigid-cell pivots/IDs.
- **Actual cause/effect:** target columns stay at the actual strike foot, crown follows the sim-driven ascent, and rigid cells release as the rider descends. The stricter probe now checks `columnBaseToTarget` and rejects omitted launched columns. Final stage3/3 contacts, boss10/10contacts/timing checks pass; every launched column actual base distance0. Canonical captain launch immunity preserved; its1.35m stone is safely placed beside/behind. No change to the damage ledger: stage8 per target; tier4/8/16/24 exact.
- **Boss visibility:** infill excluded within3.5m of bosses, near-boss target height capped2.4m, immune-target stones1.35m. Real boss final60×33ms samples: max analytic magic occlusion**0**, no alpha/dither/fade. Opaque foreground guard relocates: magicOcc0 versus deliberate opaque negative.99 (vis.01). Boss overall visibility min.60 includes heroes/adds; don't call that universally unobstructed. Fixed guard depth comparison to cover the actor's full padded body depth, including low side/leg intersections. Crowded columns may retire as a whole for safety.
- **Collapse:** the SAME14solid cells rotate independently under gravity, preserve their hot interior planes, cool orange→red→dark, and fall to ground; small instanced grit + shared `FirePool.emit({clip:'smoke',...})` dust burst. No fireLib/source edits. Viewed final frame43 +2× crop: thick rotating bodies, red interior faces and grounded dust, rather than unlit flat cards. Conservative body protection also runs during collapse.
- **Final targeted High1600×900 GPU kit:** before**6.63ms**, full hold**7.46ms** (12clean/13attempts), falling**7.27ms** (12/12), ≈1650Ti. Hold**OD2.40/p955**,162calls/1.178Mtris; falling**OD2.43/p955**,161calls/1.174Mtris. No lost context, GL error or unlinked program. Official counting-material kit adds diagnostic programs and its known render-target clone warning; these are not runtime first-cast links. Ordinary boss/tier captures have0page/console/gameerrors.
- **Standard High1080pS2cast:** before8.24ms/12clean/OD2.04 → after8.24ms/12clean/OD2.03,0newprograms, passPx7.69, after133calls/604ktri, normalizedJSmax9ms. Shared stage/actor source and HEAD changed during this work; this is not an isolated statistical A/B.
- **Tier peaks:** scenario samples33ms throughout each cast and selects a visible peak, with L4 weighted toward ground impact. `L1-L4_peak_2x2.png` visibly includes the titan fist; individual peak JSON records exact tick/frame. Rounded irregular icosahedral L3 rocks replace boxy column fragments; no green vein/ring dot. All tier canon checks pass; census max1.024/1.062/1.114/**1.248Mtri**,0badprogram/gameerrors. Opaque GPU coverage**1.0**,transparentfalse even with legacy2.5%fade attribute supplied. Tier pack predates only the final stricter sightline guard, which retires more opaque instances; final stage/boss/perf exercise that guard.
- **Motion/evidence:** both final60×33ms clips checked: stage0freeze/10motion-spikes/0full-frame-flash/0blank; boss0/0/0/0. Stage flags are charge release, staggered breaches/launches and camera kick; inspect33ms strip + full frames1/23. Local1–2frame breach flashes visibly survive33ms sampling even though full-frame flash count is0. Both stages include annotated33msbreach strips;2× seam/crown/collapse crops and `board-gap-fixed.png` use actual game pixels. Reference used/viewed: `docs/refs/c2/vfx/earth_stone_pillars.png`; no reference pixels shipped.
- **Checks/cleanup:** ownedJS syntax, Python compile, CRLF-aware whitespace and final production Vite build pass. All owned capture/perf/Blender/build processes exited; no server started, no commit. Final progress→critic. No external critic PASS or reference parity claimed.

Art limits: broad planar facets / straight segments of the Voronoi seams remain stylized at2×; warm rim strength depends on the existing pooled point lights. Crowded contact eruptions may be narrowed or retired to keep other fighters clear. Earth comic cut-in remains flat (optional redesign deferred); the titan forearm/cuff still dominates its silhouette. Dust is kept modest for overdraw. Shared stage/hero art changed during captures, so backdrop and baseline triangles differ from r9.

Reproduce (existing5190 only): `EARTH_CLIP=1 EARTH_PERF=1 node tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&seed=1&drs=0' --scenario tools/scenarios/earth_magic.mjs --out progress/shots/magic-vfx/c2r10/stage1-release --warm 0 --sheet --frames 60 --step 33 --every 5 --mp4 --keep-frames`. Boss uses `EARTH_BOSS=1 EARTH_CLIP=1 EARTH_GUARD=1`, stage2/screen3 and boss-release. Tiers: same capture tool, stage1/p1brann only, `--scenario tools/scenarios/earth_tiers.mjs --warm 0 --keep-frames`. Pack compositor: `node scratchpad/earth_r10_pack.mjs stage1-release boss-release`. Release log: `blender/out/vfx_earth_c2r10_release.log`.

## Wave C2 r11

Milestone 1 — read r4_earth brief, shared C2 rules/design/architecture/API/perf, r9/r10 notes and all r10 seats; viewed reference and all seven specified board frames/crops. Basalt generator now bends shared cell edges, opens unequal root fractures (8–20cm target) that taper at crown, offsets/rotates each solid mass, and makes jagged crown vertices. Bevel/intermediate face rings bake distance-to-fracture warm bounce into outer faces; interior emission retains texture/facet shading and a root-to-crown heat gradient. Material clamps basalt direct diffuse under boss gold key. Runtime L3 rocks chunkier; L4 uses charcoal fractured stone with physical recesses and cuff erosion, stronger sustained quake/world darken. Collapse adds compact high-alpha authored smoke lobes and small grit among big cells. Blender preview queued through the two shared slots; one release reserved after viewing. Standard pre-change S2 cast production build frozen under /tmp/kca-earth-r11-before; measurement in progress. No shared fire source edits/server/commit.

Milestone 2 — preview1 rejected: exporter Python assertion after first6030tri mesh (Blender exit0), partial family and coincident non-half edge points; production publisher now waits for all four complete. Preview2 family3618–3684tri/column,504chip; offline manifold checker caught repeated points from half-space cuts exactly through vertices (degenerate bevel fans). Cleaning those cut polygons before preview3, no bypass. Initial runtime tier preview exact4/8/16/24 and fully opaqueGPU1 pass, but fist too hot/red: reduced seam width/energy/bounce and smoothly eroded cuffs; larger clustered boulders added. Preview1 capture had all104programs invalid (PMREM+all unrelated stage/actor shaders, null logs) consistent with shared context failure; rejected rather than used as art/perf evidence. Fresh preview queued. Before standardS2cast8.24ms/12clean/OD2.03/0newprograms,CPUmax106ms under load remains open.

Milestone 3 — viewed preview2 at native1600×900: actual wide irregular black recesses and broken crowns now clear, but bounce made too much outer face orange and mineral texture read woody. Preview5 corrects that with6.5cm bounce decay/half gain, brighter shaded root interiors/darker lips, isotropic fine mineral grain. All four closed-cell manifold checks pass (14/14/14/2 cells,3612/3672/3672/504tri). Tiny clipping slivers removed; exporter publishes only complete families. New tier peak capture records actual trauma/exposure as well as visible fist frames. Earth inset now preserves continuous face lighting and depth recession (no earth cel banding), other elements unchanged. Early56-frame fist test only covered charge/rumble and is not claimed as fist evidence; full150-frame tier sweep follows.

Milestone 4 — ONE release completed; four GLBs+512² mineral texture byte-identical to viewed preview5 (release-hashes.json). Boss candidate10/10actualcontact/timing checks,60×33ms maxmagicOcc0,opaqueguard0 versus blockingnegative.99;0errors. First targetedGPU baseline5.83/hold6.79/falling6.70ms≈1650Ti,12clean each,OD2.19/2.33/2.37,peak1.047Mtris. StandardS2cast before/after8.24ms,12clean,0newprograms. Tiercandidateallcanon4/8/16/24,opacity1,peak1.169Mtri,L4trauma1/exposure.52/62visiblefistframes. Tightened heat curve so higher interior faces cool to dull red/dark instead of tan; raised dense smoke centres above floor and increased compact lobes. Those final shader/dust refinements supersede candidate art/perf: final2P+1P+boss,tiers-verified and standardperf-verified running. No additional Blender release/source edits planned.

Final grade correction — boss view still showed a tan sheen despite diffuse clamp: rough dielectric specular was left uncapped under the strong boss/caster keys. Basalt now roughness1 and clamps direct/indirect specular to12%/8% of its pigment, preserving only fracture emission. Final source frozen again; canonical directories are stage1-2p-verified, stage1-1p-verified, boss-verified, tiers-release, perf-release. Earlier *-final/tiers-verified/perf-verified predate this last material correction and are superseded. No geometry changes or additional Blender release.

### Final verified handoff — iter11

Canonical pack: `progress/shots/magic-vfx/c2r11/pack.json`; machine checks/source hashes/release parity in `verification.json`. Final captures ONLY: **stage1-2p-verified**, **stage1-1p-verified**, **boss-verified**, **tiers-release**, **perf-release**. Previous preview/*-final/tiers-verified/perf-verified directories are development evidence, superseded by the final basalt specular clamp. ONE Blender release (`blender/out/vfx_earth_c2r11_release.log`), byte-identical to inspected preview5. No geometry changes after that release.

- **Fractures:**3612/3672/3672tri columns,504tri chip.14/14/14/2 closed solid cells pass offline welded-edge manifold/finite-attribute checks. Root contraction varies by cell and narrows upward; chunks translate/rotate independently, shared bent borders and chipped bevel fans interrupt straight lines, warped crowns break clean tops. Genuine recessed internal faces retain mineral/facet shading; root white→orange→dull red/dark heat curve, cool lips. Outer seam-proximity mask falls off over6.5cm. Roughness1 plus diffuse AND specular clamps preserve charcoal basalt under the real boss key (viewed final hold; former pale tan response removed). No new lights/passes, no dither/fade/alpha holes.
- **Contacts/canon:**2P3/3,1P2/2,boss10/10 real base/strike/breach/launch checks pass (captain canonical launch immunity retained). All tiers exact4/8/16/24. OpaqueGPUcoverage1.0. Boss60×33ms maxmagicOcc0; opaque guard0 vs deliberately blocking negative.99. Other actors can still overlap one another; this is not universal total visibility. Whole-column safety retirement remains in crowded sightlines.
- **Collapse:**same closed cells tumble under gravity with shaded cooling interiors;9medium+9small grit per cluster. Dense local smoke uses publicFirePool API (10compact target lobes/4scenic, raised above floor,alpha.86) without editing fireLib. Smoke remains low/compact in the late game-camera view; broad faces cool very dark by late collapse. View the complete33ms cast strip, not only the late dark still.
- **Tiers:**chunkier three-mass L3 boulders; earth-only inset retains continuous face lighting and depth recession. L4 material now charcoal fractured stone with recessed seams, smoother cuff erosion, stronger sustained aftershocks/world darkening. FinalT4trauma1,minexposure.52,62visiblefistframes. Largest tier census1,175,823tri/170calls. Fist still has visible cuff bands and reads very dark; no claim of sculpt/reference parity. The inset remains a stylized comic panel.
- **Final targeted High1600×900:**before5.83ms≈1650Ti;hold**6.79ms**,OD**2.33/p955**,158calls/1.028Mtri;falling**6.70ms**,OD**2.38/p955**,1.047Mtri.12clean samples each,0lostcontext/GLerrors/unlinkedprograms. Counting kit's diagnostic programs are not runtime first-cast compiles. Official counting-material render-target clone warning retained only in that diagnostic capture.
- **Standard High1080pS2cast:**before**8.24ms**→final**8.24ms**≈1650Ti,12clean,OD2.03/p954,passPx7.69,**0newprograms**;final125calls/560ktri,normalizedJSmax9ms. Shared world/hero/fire assets changed during the session, so this is NOT an isolated A/B; baselineCPUmax106ms was not a CPU pass. No laptop hardware test was performed.
- **Motion/artifacts:**both finalMP4s clipchecked: stage0freeze/**12motion-spikes**/0full-frame-flash/0blank;boss0/0/0/0. Stage flags1 and12–23 are charge release, staggered breaches/launches and camera kick; full60-frame33ms sheets preserve every tick sample alongside enlarged breach/collapse strips and native frames.2×seam/crown/collapse/boss crops and `board-gap-fixed.png` contain actual game pixels. Reference viewed/used:`docs/refs/c2/vfx/earth_stone_pillars.png`; no reference pixels shipped.
- **Validation:**ownedJS syntax/Python compile/whitespace checks, production build, all contact/tier/opacity/manifold/source-drift/release-parity/GPU checks pass. Source frozen in `frozen-source-hashes.json`. Tooling hardens GPU sampling against zero timings/non-finite OD. No server started, no commit, shared fire source untouched. Progress→critic; independent board verdict pending.

Reproduce final captures with the r10 commands above, output `c2r11/stage1-2p-verified`; use1P URL for `stage1-1p-verified` withoutEARTH_PERF/MP4. Boss usesEARTH_BOSS=1 EARTH_CLIP=1 EARTH_GUARD=1 andstage2/screen3. Tiers use`tools/scenarios/earth_tiers.mjs`. Pack:`node scratchpad/earth_r11_pack.mjs`; checks:`node scratchpad/earth_r11_validate.mjs && node scratchpad/earth_r11_verify.mjs`. All owned processes exited after verification; no shared processes killed.

## Wave C2 r12

Milestone 1 — read r5_earth/shared rules/design/architecture/API/perf, r10/r11 notes, all r11 verdicts and requested evidence. Viewed earth_stone_pillars and the new earth_basalt_fracture_closeup as it arrived before the first Blender run. Replaced the whole-shaft Voronoi construction with 28 stacked/offset thick joint masses in each of three hero columns, zigzag recessed full-height channels and unequal chipped crowns. Separate displaced subdivision sculpts baked tangent normals and AO/cavity onto a shared 1024 atlas. Added sculpted angular boulder and an articulated stone fist (four knuckle blocks, curled phalanges, wrapping thumb; short irregular wrist instead of cuffs). Runtime uses baked normal/AO, cooling ember fracture faces and denser rising authored fireLib smoke. New assets in preview; real-game inspection pending. Standard S2cast BEFORE8.33ms≈1650Ti/12clean,OD2.05/p954,132calls/604ktri,0newprograms. No server/commit/shared-fire edits; release reserved.

Milestone 2 — first real 1P preview: correct contact/strike checks and 0errors/RTX5070, but rejected for art: smooth joint masses read melted, excessive warm spill. Preview3/4 adds hard chipped facets, stronger geometric offsets, uneven jagged fault paths, reduced broad-face spill; all channel bottoms now closed solids (6832tri/column). Offline manifold checks pass all six assets (28/28/28/1/3/19 chunks; chip80tri, boulder1296tri, fist8208tri). Corrected custom atlas texture orientation and replaced DataTexture placeholders with CanvasTexture so loaded PNG normal/AO data uploads correctly. First fist peak proves articulated fingers/thumb but wrist too tall; preview4 compresses wrist. All tier canon/opacity/census tests passed the early preview, but final art/quake views remain pending. No release yet.

Milestone 3 — preview4 targeted GPU hold6.91ms≈1650Ti/OD2.42,fall6.64/2.46,12clean each,under1Mtris. Boss preview10/10contact timing checks,60×33msmagicOcc0,guard0 vs opaque-negative1; sparse clear left-flank glowing pillar fixed the hidden/no-magma boss read. Art audit found normal/AO PNGs neutral despite successful bake logs: rejected as valid texture evidence, fixing image colour-space initialization before baking and adding non-neutral pixel assertions. Preview5 also chips/rounds fist anatomy and replaces wrist blocks with irregular masses. Dense collapse smoke moved forward of rock bases (previous billboards depth-hidden), higher albedo and preserved opacity. Final evidence will supersede all previews; release still reserved.

Milestone 4 — real bake root cause fixed: changing the Blender image colour space AFTER baking discarded its generated pixels. Colour spaces now set BEFORE baking; saved 1024² normal has non-neutral R std2429/65535 and AO std9714/65535; assertion rejects blanks. Viewed real normal/AO game surface and a properly redrawn no-emission silhouette (old no-redraw image superseded). Final2P hold6.958ms/12clean/OD2.42/978825tri/160calls;collapse6.759/12clean/OD2.58/984937tri/159calls. StandardS2cast8.33before→8.43final,12clean,OD2.05,0newprograms (shared tree/art changed; not isolatedAB). Final2P3/3,1P2/2,boss10/10contact/timing checks;all8damage/0errors/RTX5070,bossmagicOcc0. Peak smoke56(2P)/59(1P)/39(boss), dense front plumes visible. Clips:stage0freeze/11breach-camera-motion spikes/0flash/0blank,all11flaggedframesviewed;boss0all. Tier job terminated while still queued (no browser/evidence); one retry running. ONErelease still reserved until final fist view.

Milestone 5 — full tier sweep passes canon4/8/16/24,peak949255tri,T4trauma1/exposure.52/62visiblefistframes. Viewed all four peaks: new fist has fingers/thumb but isolated hot spots; refining ONLY fist channel geometry before release (denser palm grid + climbing/branching notches). Pre-refinement tier evidence retained as tiers-pre-fist. Also fixed observed blank earth inset after a KO: capture the actual face to its existing RT at show(), then retain that image during the hold; earth only, fire/storm behavior unchanged. Added front-of-fist ground dust to seat the slam (previous burst could be behind the large hand). Columns/chips/boulders and their atlas tiles will be checked unchanged, so the verified T2 holds/contacts/boss/clips remain authoritative. Final new-tier capture and one release follow when shared Blender slots free.

Milestone 6 — fist preview6 completed after prolonged two-slot starvation. Small additive shared-tool option tools/blender-run.mjs --poll-ms250 (default5000 preserved; still2slots), logged CHANGELOG_SHARED; tracked detached wrapper then acquired normally. Fist9168tri, new climbing/branching palm notches; other5GLBs byte-identical and preview6 atlas changes confined to fist tile. ONErelease completed (vfx_earth_c2r12_release.log): all6GLBs+albedo+AO byte-identical (8/9assets); normalPNG SHA differs. Final release changes outside fist tile = ONE normal texel by ONE8-bit unit, AO outside0; recorded in fist-only-atlas-parity.json. Final-release tier/quake capture running rather than claiming nine-asset byte parity. Optional cut-in snapshot experiment did NOT fix the existing empty L4 inset; REVERTED all CutIn.js edits and strike ordering, retained evidence under tiers-snapshot-experiment, not canonical. L3 inset remains stylized; L4 empty inset candid known issue. Final L4 front dust and fist channels retained. Production build and final standard GPU rerun pending verification; source now frozen.

### Final verified handoff — iter12

Canonical evidence: **progress/shots/magic-vfx/c2r12/pack.json**; verification.json PASS / sourceDrift[]; final directories **stage1-2p-release**, **stage1-1p-verified**, **boss-release**, **tiers-release**, **perf-complete**. All preview/tiers-pre-fist/tiers-before-cutin-fix/tiers-snapshot-experiment folders are development evidence, superseded. New world/hero assets landed during the work: this is a shared-tree comparison, not an isolated statistical A/B.

- Construction CHANGED: three6832tri hero columns,28 independently collapsing rigid chunk groups each, stacked offset thick joint masses and chipped shoulders; no whole-shaft Voronoi slabs. Jagged full-height recessed channel bottoms are CLOSED volumes, with hot interior cores and seam-proximity bounce on both lips. Normal+AO/cavity baked from displaced subdivision sculpts into a shared1024² atlas; colour-space initialization fixed and non-neutral bake assertion enforced. All6asset manifold/finite-attribute checks pass, hot channel vertices present in all8shaft height bins. Cold silhouette proof removes emission in a real redraw at the same tick (earth_0024 control); chipped stone remains legible. No reference image pixels shipped.
- Tiers: chip320tri, chunky angular boulder1296tri, articulated stone fist9168tri/19groups (four knuckle striking blocks, curled phalanges, opposed thumb, short irregular wrist); new climbing/branching palm notches, front ground dust. Exact canon4/8/16/24; maximum final tier submission**1,238,079tri**, below1.5M. T4trauma1/minexposure.52/62visiblefistframes, ground impact and quake preserved in150×33ms clip plus impact strip. **Optional inset experiment rejected/reverted**: CutIn.js has NO final diff; existing L3 comic flatness and intermittent empty L4 inset remain known issues. No claim that the inset gap is fixed.
- T2 contacts:2P3/3,1P2/2,boss10/10 actual base/breach/strike/launch timing checks,8damage each. Captain launch immunity preserved. Final boss60×33ms maxmagicOcc**0**, opaque guard0 versus deliberately blocking negative**1**; at least one tall glowing flank pillar clearly survives the boss key and silhouette. Existing whole-column safety retirement remains; no alpha/dither holes.
- Collapse: thick rigid rock/channel volumes tumble under gravity, orange→red→dark over~.6s; small heated grit mixed in. Dense fireLib smoke positioned in front of bases, instead of depth-hidden inside stone: peak56/59/39smoke instances in2P/1P/boss. Viewed collapse shows front dust and cooling red fracture sides. Shared fireLib source untouched; its painted curl motif remains noticeable at2×.
- Perf High1600×900 official targeted kit: baseline5.86ms≈1650Ti → hold**6.96ms**,**OD2.42/p955**,160calls/978825tri; falling**6.76ms**,**OD2.58/p955**,159calls/984937tri.12clean samples each;0lostcontext/GLerrors/unlinked programs. Targeted counting kit alone has its known render-target clone warning; ordinary1P/boss/tier reports0warnings/errors.
- Standard High1080pS2cast: **8.33before→8.43finalms≈1650Ti**,12clean each,OD2.05,p955after,passPx7.69,135calls/604ktri,**0new runtime programs**, final normalizedJSmax12.6ms. No real1650Ti hardware run; calibrated5070 estimates. Baseline and final shared stage/hero art differ, so don't attribute the1.2% change solely to earth.
- ONErelease completed: blender/out/vfx_earth_c2r12_release.log, complete-family marker and no Python error. All6GLBs+albedo+AO byte-identical to viewedpreview6 (**8/9files**). NormalPNG hash differs; final release changes outside fist tile are exactly ONE texel by ONE8-bit unit. Recorded release-hashes.json and fist-only-atlas-parity.json; final tier capture uses the actual RELEASE assets. Do NOT claim nine-file byte equality.
- Motion: T2stage60×33ms clip0freeze/11motion spikes/0flash/0blank;boss0all;T4quake150×33ms clip0freeze/5motion spikes/0flash/0blank. Every flagged frame viewed: stage charge/breaches/launches/camera kick, T4camera entry/ground impact. Full33ms cast strips, breach/collapse strips,2×shaft/crown/collapse/boss/fist crops,0.5×thumbnail, no-glow silhouette and r11-board→r12 panel all generated from real game pixels.
- Validation/cleanup: final production build / JS syntax / Python compile / CRLF-aware whitespace / released-asset geometry and pixel checks pass. Final4capture reportsRTX5070/0page/console/game errors. Foreground jobs interrupted by signals were superseded by tracked detached retries; no failed pack promoted. Shared wrapper gained only optional --poll-msN (min100/default5000), logged CHANGELOG_SHARED; same2slots. Final processes checked exited; no server started, no commit, no forbidden git, no shared fire/hero/stage source edits.

Art limits for blind board: stack rhythm remains stylized at2×, fist still angular, strong hot cores can dominate small scenic columns, painted smoke curls, whole-column safety retirement, existing inset gaps. Independent critic PASS is NOT claimed.
Refs used (viewed): docs/refs/c2/vfx/earth_stone_pillars.png and docs/refs/c2/vfx/earth_basalt_fracture_closeup.png. Refs wanted: frontal/three-quarter anatomical stone fist at grounded impact, emphasizing curled finger/thumb silhouette and jagged magma channels at game distance.

## Wave C2 r13

Milestone 1 — read r14 rules/r6 earth/shared rules, design/architecture/API/perf, r12 notes/verdicts and viewed every requested board image plus both refs. Coordination reserves earth-only files; shared src/vfx untouched. Baseline real 2P targeted hold7.337ms/fall7.490, before6.250 (12clean each, RTX5070/0errors; current stage/hero tree differs from r12). New preview family: genuine three aperture pinch regions, deeper concave nine-point channel basin, dark cold cavity walls, signed heat metadata for freshly exposed fracture gradients, stronger low mesh relief/unequal crown heights, spherical broken L3 forms and clearer segmented fingers/short wrist. Shader caps white to tiny hot pockets; top heat falls38%. Dust HDR warm tint + varied .22-.40 alpha/.42-.68s life. Earth inset now captures visible posed subject at impact before T4 damage/blink/removal, held in existing RT; T4 reveal holds silhouette at2.8m before slam. Preview-only Blender completed family marker,14280tri/column,960tri/boulder,9168tri/fist. Real-game art/perf/tier checks pending, ONErelease reserved.

Milestone 2 — first preview real2P hold7.532/fall7.609ms (12clean),0errors/unlinked/GL,canon4/8/16/24 passes,peak1.282Mtri,T4trauma1/exposure.52/80visibleframes. Viewed hold: red/dimmer top pockets and rougher chipped shoulders; crumble now exposed hot orange cross-sections + translucent pale warm dust; L3 rounded shaded rock, but inset subject is misframed and L4 blank. Root cause extension: earth camera head-height sanity filter rejects an actual low/sideways head after knockdown (tier sweep resets fsm before pose renders). Earth now always aims at actual head bone. Preview2 lowers hidden channel back geometry to a closed fan and uses rounded segmented knuckles (no cubes), reduces relief amplitude slightly,shortens horizontal impact flare. Vertex shader skips all rotation/size work for intact instances. No release yet.

Milestone 3 — preview2 all closed: three8512tri columns/28chunks,7488tri rounded segmented fist/19chunks,960tri L3rock; bake normal/AO non-neutral. Viewed exact same-tick bloom-on/off2× channel crop: visible dark walls, orange shoulder/red crust gradient, separated pockets; crown seven thick unequal wedges. Fresh 2Pclip contacts3/3,max8opaque columns,0errors,0GPUevents. Targeted hold7.477/fall7.667 (12clean; clip timing differs from baseline). Tier2view proves actual centered L3 face and L4 face in full-open card; its blank PEAK was the .12s wipe masking center until after impact, so earth now opens immediately on impact (other elements unchanged). Intact transform fastpath + no shadow submission for tiny grit/no received shaft shadows added. Standard paired perf A/B uses immutable shared-code snapshot, with ONLY four earth modules+9earth assets different; staging builds in public/_bench, no server. ONErelease queued at memory gate (19.5GB expected), no bypass.

Milestone 4 — fresh RELEASE lethal T4 test passes: firstimpacttick363 card fullyopen/snapshottrue, actual RTcentral8989distinctcolors (not an empty backdrop),both targets24damage,firsttargetkilled,0errors/0GPUevents. Viewed finalimpact/reveal; four curled segmented fingers/opposedthumb, .2s heldsilhouette at2.8m before slam,face visible on SAME impact frame. Final1P2/2,2P3/3,boss9/9 (all actual contact/strike timing checks pass); bossmaxmagicOcc0withnegative1. Art/canon tiers2allpass≤1.279Mtri. Release8/9byteparity (normalSHA differs); assets-release.json allfinite/manifold/nonneutral. S2immutableAB cast1.010[.992,1.018],boss.979[.964,.996],0newprograms. S5 rows and finaltargetperf pending.

### Final verified handoff — iter13

Canonical pack: **progress/shots/magic-vfx/c2r13/pack.json**. verification.json: functionalPass true / sourceDrift[] / **budgetPass false**. Current implementation is ready for independent critic review; a performance PASS is not claimed.

- Recesses: nine-point concave basins, dark intact side walls, three aperture pinch regions, base-to-crown heat .99→.64–.67. Same-tick bloom on/off, 1600×900 → nearest 2× crop proves orange shoulders/red crust and dark walls without bloom. Basalt has stronger geometric chips/normal/AO relief, seven unequal thick crown chunks, 28 closed rigid groups per shaft. Main faces retain a stylized angular read; crowns still have pointed facets. Three8512tri columns; chip320tri; shaded rounded L3boulder960tri; articulated rounded L4fist7488tri/19groups. All6assets finite/manifold, normal/AO non-neutral. No reference pixels shipped.
- Collapse: signed fracture metadata lights newly exposed cap/inner faces with an orange→red gradient cooling over~.5s. Warm HDR dust tint, varied .22–.40alpha/.42–.68slife, translucent forward billows. Actual +100/+200/+300ms triplet (maxFall .100/.200/.300) exists for both1P/2P plus final targeted release capture. Residual angular shards/palm planes are candid art limits.
- Contact/readability: final1P2/2,2P3/3,boss9/9,repeat-release2P3/3 actual contact/strike/launch checks; all8damage. Boss60×33ms magicOcc0, positive opaque-negative1, all columns fully opaque (no dither/fade). At least one tall glowing flank column remains readable; the farther left edge is partially cropped by the boss framing.
- Tiers/inset: all4tiers canonical4/8/16/24, maximum1,278,522submittedtri in full sweep. Final lethal T4 separate test both24damage / firstfoeKO / RTcentral8989distinctcolors. Face fullyopen on exact impacttick363, remains captured through blink/removal; actual head bone used even for a bent/down pose. Four finger segments/opposedthumb,2.8m silhouette held~.2s before slam; full trauma1/exposure.52. Earth card opens immediately so its face is visible at impact; fire/storm paths retain their prior behavior. Final peak sheet uses tiers2L1–L3 + final lethal-releaseL4.
- Perf targetedHigh1600×900 finalrelease: before6.379ms,hold**7.445ms** (12clean/12attempts,147calls/1,012,697tri,OD2.48/p955),fall7.580ms (12clean,164calls/1,288,286tri,OD2.83/p957). Initial current-tree baseline before6.250/hold7.337/fall7.490. Shared stage/hero/fire assets changed during these runs; this comparison is not isolated. **≤7ms hold is still unmet.** Intact vertices skip collapse rotations/scale arithmetic; tiny grit no longer submits shadow draws; protected shafts use baked AO without received actor shadows.
- Isolated standard A/B: paired production builds from one immutable shared-code snapshot, only four earth runtime modules + nine earth assets differ. S2cast8.62/8.52ms,ratio1.010[.992,1.018];S2boss9.29/9.48,ratio.979[.964,.996];S5cast9.29/9.29,ratio1.001[1,1.009]. Initial sequential S5boss12.45/11.97 had mismatched actor/draw counts and wideCI; fresh boss-only rerun has IDENTICAL151calls/1.059Mtri/OD2.56,13.69/14.84ms,ratio.918[.688,1.09]. **Both S5boss arms exceed12ms; no GPU-budget PASS or precise timing improvement is claimed.** All10A/Brows0errors/0newruntimeprograms; no extra submitted work in fresh S5boss. PERF remains calibrated5070 estimates, not a real1650Ti run.
- ONErelease complete: blender/out/vfx_earth_c2r13_release.log / EARTH_C2_R13_FAMILY_COMPLETE. All6GLBs+albedo+AO byte-identical to viewedpreview2 (8/9files); normalSHA differs, so exact9file parity is not claimed. Fresh target-perf-release and fist-release evidence uses release. Shader/sourcehashes recorded, no own source drift at wrap. Production paired builds, JSsyntax, Pythoncompile, CRLF-aware whitespace and released geometry/bake checks pass.
- Motion: final1P/2P/boss/fist clips all0freeze/flash/blank. Motion spikes1P5/2P1/boss0/fist14; every flagged frame viewed in clip-flags-reviewed panels: breach/launch camera kick, card opening/impact and camera return. No GPUreset/stripedframe in any canonical capture. Normal captures0warnings; targeted counting kit has the existing render-target uniform-clone warning. No forced context-loss tests.

No server, commit, or forbidden git mutation. Shared src/vfx files untouched. All owned processes checked exited at wrap. Refs used: docs/refs/c2/vfx/earth_basalt_fracture_closeup.png; docs/refs/c2/vfx/earth_stone_pillars.png. Refs wanted: frontal/three-quarter stone fist at impact with curled finger anatomy and recessed molten fractures, plus thick broken basalt crown cross-sections without thin spear plates.


## Wave C2 r14

Milestone 1 — read r15 common/item r7/shared rules; architecture/design/API/perf and r13 notes, all three verdicts, every requested image and both earth refs. Reserved only earth files on coordination. Preserved initial earth source + nine assets privately for immutable paired A/B. Shared :5190 absent (ss no listener; capture READY failed net::ERR_NETWORK_CHANGED); posted restoration request, no server started. Offline prism preview: large mostly-planar warm-grey faces, thick bevels/crowns, 3 interrupted pockets with fork/termination geometry, bake micrograin + AO/roughness. Collapse face HDR clamped and dust given directional velocity. New fist has four separate curled fingers, opposed thumb and substantial forearm; only joint caps emit. Removed square inset confetti and retained existing null guard. First preview failed before publication on disabled detail0 subdivision; corrected then completed. Preview3 all six GLBs finite/manifold, columns2712tri/18rigidchunks (r13 8512/28), fist2052tri/19chunks (r13 7488); reducing channel grid further before live review. ONE release reserved; no runtime/perf pass claimed yet.

Milestone 2 — shared server restored by orchestrator. Preview4 RTX5070/0errors targeted2P hold6.921ms12clean/fall7.007; art showed too-narrow gap interpolation + orange face interpolation on fist. Preview6 corrected pockets/face-constant joint metadata, columns2340tri (3.64x fewer than8512)/18chunks, fist3384tri (2.21x fewer than7488)/18chunks, allfinite/manifold. Hold6.972ms12clean/fall7.055 (not isolated); 2P clip rejected for6stripedframes beginning earth_0044, Windows reset00:19:16.881Z within.4s. Fist150frames all0readback/errors, lethal24damage/card snapshot passes. Further art refinement: subtler warm bevel bounce (.48→.18), finer .012-scale sculpt/.003m displacement, 1024 mineral grain (sine bands removed), irregular joint heights, more rounded finger shoulders, a heptagonal tapering forearm, heat only on joint bevels instead of red flat cap squares. Preview8 queued; ONErelease still reserved. Baseline A/B frozen source+world from one snapshot; private-only URL rebasing added so absolute hero/fire/world URLs also use frozen assets.

Milestone 3 — preview8 tier sweep RTX5070/0page-console-game-errors/0GPUevents or readback issues: canon4/8/16/24 allPASS, full-scene peak below1.5M, opaqueGPUcoverage1.0. Viewed L2: broad grey/brown prismatic faces with fine sculpt grain, separate tapered orange pockets and cold bridges; L4: four separate curled fingers, clear opposedthumb, long tapering heptagonal forearm, bevel-only joint heat, actual fist+impact in clip. Raised only fist's uniform stone fill .24→.72 to preserve the stone planes in its dark impact grade. ONErelease queued at memory gate (no bypass), with slightly deeper branch recess for visible core. Frozen baseline2P targetedhold7.170ms12clean/fall7.256; before6.168,0errors. Both baseline and candidate preview show two existing program-count increases during T2; standard perfbench will establish runtime link status (not asserting0yet). Final release visual/paired budgets pending.

Milestone 4 — ONErelease complete and frozen paired builds verified:4runtime modules+9earthassets differ, common world/source equal, no public source/asset swaps for benchmarking. Final2P RTX5070/0errors/0GPUevents/readbackissues; targetedhold6.925ms12clean12attempts (<7 target), before6.153/fall7.075,163calls/.946Mtri/OD2.48/p955. Three targets allactualcontact/strike/launch same tick,8fullyopaque columns,no fade. Viewed 2x crowns/faces bloomon-off + unlit, collapse+100/+200/+300: chunky shapes survive with orange fracture edges and directional warm translucent dust. Lethalreleasefist both24damage, firstimpacttick363 fullyopencard/snapshottrue,9054distinctcentralRTcolours;0game/GL/readbackerrors. Clipcheck:2P0freeze/9spikes/0flash/0blank;fist1near-staticframe64 in intended2.8m revealhold (tick351→353 advances),17spikes on camera entry/impact/card/aftershock/return; allflags+neighbours viewed (clip-review.json). Final1P+fulltier sweep and S2boss guard pending, pairedS2/S5cast/boss perf started.

Milestone 5 — final1P + release4tier sweep allPASS (canon4/8/16/24,opaque1.0,max958940tri),0errors/readbackissues; clip0freeze/8spikes/0flash/0blank, allflags viewed. Frozen matching targetedhold7.1698→6.9303ms12clean each (beforecast6.168→6.139, identical129calls/679519tri),hold163calls,1002498→946388tri; fall7.256→7.063. Sequential target probes, not an interleaved precision claim. Interleaved productionS2cast/boss8.62/9.77,S5cast/boss9.38/10.92,all8rows0newprograms/0errors; A/B .999[.991,1.001]/1.003[.991,1.010]/1.005[.996,1.014]/.999[.973,1.051]. CPU gate OPEN (S2boss132.8raw/109.4norm). First S2boss capture exited130 atframe54/no report, rejected; queuedretry cancelled only while queued when owner moved Magic to5191. Boss-final5191 completes10contacts/60frames magicOcc0 and positive opaque counterfactual1. Reviewing tail identified new tallerforearm could retire while stillaboveground atold3.12m sinkdepth: corrected only L4sinkdepth to8.84m, added actual transformedtopY retirement probe to earth_fist.mjs. Finalfist replay + S5cast/boss paired follow-up queued; original paired builds remain immutable. No more asset builds/changes.


### Final verified handoff — iter14

Canonical pack: **progress/shots/magic-vfx/c2r14/pack.json**. verification.json: **functionalPass true / gpuBudgetPass true / cpuBudgetPass false**. Ready for independent critic review; a global CPU-budget pass is not claimed.

- ONErelease: three2340tri basalt variants/18rigidchunks each (r13 8512tri/28),3528tri fist/18chunks (r13 7488),320tri chip/960tri L3rock. All6finite/manifold; baked normal/AO nonneutral,1024 mineral grain plus roughness in AO.G. Broad mostly-planar prism faces, thick bevels, unequal solid crowns; reduced cool sky contribution and warm-grey pigment. Fine sculpt relief stays in the bake. Three interrupted/tapered pockets per channel, cold bridges and recessed Ybranches; branch depth widened in release. No reference pixels shipped.
- Collapse: freshly exposed cap HDR capped1.15 (was5),stone fill restrained,translucent warm dust less dense and directional; actual+100/+200/+300ms preserve chunk edges/silhouette. Ground debris varies~6x in size with unequal aspect; earth crack decals use subdued brown/.8HDR/.85s instead of7HDR/1.7s gold stars. No shared src/vfx edits.
- Canon/contact: final1P2/2,2P3/3,S2boss10/10 actualcontact/strike/launch checks; all4tiers exact4/8/16/24, max958940submittedtri,opaqueGPUcoverage1.0. Boss60framesmagicOcc0; guard relocation0 and deliberate opaque-negative1. Boss remains clear while tall flank basalt stays visible.
- Fist: separated curled fingers/opposedthumb, tapering heptagonal forearm; stone faces with magma limited to joint bevels, uniform stone fill. Final lethal clip: both24damage,firstimpacttick363 cardfullyopen/snapshottrue,9029centralRTcolours. White square card confetti replaced by small tapered stone flecks. Late tall-forearm cleanup regression fixed: sink8.84m (old3.12),lasttransformedtopY **−0.595m** before retirement,explicit probe PASS. This tail-only scalar edit is recorded in pair-final.json; original paired builds retained.
- Targeted1600x900 High: live final2Phold**6.925ms**,12clean/12attempts,163calls/.946Mtri,OD2.48/p955. Frozen matching scene beforecast6.168→6.139;hold**7.170→6.930ms**,12clean each,163calls both,1.002M→.946Mtri;fall7.256→7.063. Sequential targeted samples, not interleaved/statistical precision. Hold≤7 gate met.
- Interleaved1920x1080 High: frozen common source/world,4earthruntime+9earthassets differ. S2cast8.62/8.62ms,AB.999[.991,1.001];S2boss9.77/9.77,1.003[.991,1.010]. Final post-cleanup S5cast9.29/9.38,.997[.990,1.004];S5boss11.01/10.82,1.014[.996,1.052]. All measured phases≤11.01;all8final rows≥12clean,0runtimeprograms/0errors. CIs span1: no precise GPU improvement or measurable extra cost claimed. First full S5 pair9.38/9.38cast and10.92/10.92boss also retained. Overdraw instrumentation creates its own counting variants (PB.measureKeys); these are not runtime links. CPU max gate remains OPEN, S2boss132.8raw/109.4normalized; GPU values are calibrated5070 estimates, not a real1650Ti run.
- All6canonical reports RTX5070/0page-console-game-errors/0GPUevents/0striped-black readback. Release1Pclip0freeze/8spikes/0flash/0blank;2P0/9/0/0;boss0/0/0/0;finalfist1near-staticrevealframe63 (sim349→351 advances)/17camera-impact-returnspikes/0flash/0blank. Every flagged frame+neighbours viewed; corrected sink tail inspected/probed. Preview6reset matched within.4s; rejected and rerun clean. Firstboss exited130/no report, rejected; queuedretry cancelled for ownerportmigration; boss-final5191 is canonical.
- Remaining art limits: broad prism planes retain some longitudinal bake mottling; fist still strongly segmented/stylized. Its anatomical silhouette and joint-only heat are improved, not a claim of board approval. CPU budget and real-laptop confirmation remain with the final integration/perf pass.

Static JSsyntax,Pythoncompile,CRLF-aware whitespace,releasegeometry,bothproductionA/Bbuilds pass. Final source/9asset hashes show no drift; cleanup.json confirms no owned capture/Blender/perf/browser process remains. Followed ownerportchange to5191 for finalboss/fist/perf; no server/display started or stopped. No git mutation/commit. Refs used: docs/refs/c2/vfx/earth_basalt_fracture_closeup.png; docs/refs/c2/vfx/earth_stone_pillars.png.

## Wave C2 r15

Astra takeover, platform round16. Read common/item/shared rules, r13/r14 notes and all six board verdicts; viewed requested r14 evidence and both basalt references. Reserved earth-only files; fire/hitfx split acknowledged (Debris prewarm belongs to Opus). Frozen all starting source/assets in progress/tmp/earth-r15-ab/snapshot. Initial live baseline hold7.092ms (12clean), before6.233/fall7.065, RTX5070/0errors; it is not the final immutable paired comparison.

Milestone1: replacing sector wedges with four independently crowned hexagonal prisms, each three staggered solid compact chunks (12rigid groups total), actual recessed channels. UV/sculpt/bake now uses representative physical1.4×3.65m column dimensions before normalizing export; square atlas tile aspect, procedural3D basalt pigment and gutter dilation replace white-noise-only albedo. Reduced normal gain. Brann78-intensity orange key changed to18 neutral-warm; L4 camera pullback/height reduced to investigate stage near-edge black foreground (no cut-in letterbox exists). Preview1 queued behind shared GPU gate; ONErelease reserved. No performance/art PASS claimed.

Milestone2: preview1 real2P hold6.859ms12clean/fall6.938,163calls/.943Mtri,0page-console-game/GL errors. Viewed clustered varied crowns and nondirectional mineral surface; Brann body no longer salmon-flat. All six assets manifold/finite/outward; columns1920tri12chunks, physical chunk aspect≤2.56 (compact instead of thin wedges). Fist preview1 still too assembled; preview2 replaces three-part digits with continuous curled eight-sided fingers, shortens forearm and adds partial Y-fissures in AO.B (existing texture fetch). Atlas2K, padding.003 (was.025), cage.006/.012m (was.018/.045m), geometric Y branches on two prisms. Camera lookHeight2.7 to keep foreground/crown in frame; impact adds16 large tumbling stone chunks while reducing generic grit40→24. Preview2 queued normally. No release yet.

UV root-cause proof (uv-metric.json): original UV islands had only14.24–15.11 area-weighted median pixels/m at representative1.4×3.65m gameplay scale; median anisotropy1.74 and p90~3.9. New metric unwrap+padding+2K atlas gives95.06–97.90pixels/m, median anisotropy1.046–1.066,p90≤1.318. This numerically establishes the old stretched/low-density bake rather than relying on a texture-style judgment. Preview2 heat atlas checks: columnB=0, loose-rock/fistB max225/255 with narrow spatial coverage; no extra map or texture fetch. Preview2 all six meshes outward/manifold/finite,columns2000tri12chunks,fist1432tri10chunks.

Milestone3: preview2 L1/L2/L3 canonpass; T4 exact24damage+trauma1+77visibleframes, but aggregate tier test rejected minExposure.65 against existing≤.6 guard. Restored finaldark.40 (exposure.6), retaining brighter thanr14.48. Fist lethal test passes/0errors, firstimpact actualface. Raycast diagnosis confirms y650/750/850 all hit stage terrain (z.52/4.32/7.96), NOT letterbox/cut-in; higherlook2.7 reduces blackforeground from~20%to~8%. Viewed continuous fingers + defined knuckles/opposedthumb + fine Yfractures, L3 connected cracks. Final tune: angular instead of sine-shaped microfaults, unequal finger lengths/girth, stronger geometric fault bends, remove accidental extra.2ambientfill on basalt. ONErelease next; fresh release validation follows.

Milestone4 RELEASE: complete family marker/30s build/3.1GBpeak; sixassets pass finite/manifold/outward checks, runtime/source pair hashes exact. Fresh2P targethold6.95594ms12clean12attempts (≤7), before6.25895/fall7.02031;163calls943934tri,OD2.48/p955. Actualcontacts3/3,8fullyopaquecolumns,0errors/GPU/readbackissues. Viewed releasehold, no-heatstone, +200ms compact tumbling chunks, and finalfistimpact. Firstreleasefist tail corrupted:11striped/7black startingframe132, Windowsreset11:44:30.626Z within0.1s of firstbadframe; viewed actualstriping, rejectedpack retained as fist-rejected1 and rerunONCE. No forcedcontextloss or gatebypass. 2Pclipcheck0freeze/10motion spikes/0flash/0blank; flagpanels pending.

Milestone5: fresh1P + all-tier release sweep PASS exact4/8/16/24, peak914174submittedtri; all stages of the test0errors/linkedprograms. 1P2/2contacts,9fullyopaque columns. Canonical1P/2P/fist reports all0GPUevents/0striped/blackreadbacks. Fist ONCErerun clean150frames;24damage both targets,firstfoeKO,9061distinctRTcentralcolours,full-open snapshot on impact; lasttopY−1.235before retirement. Clipchecks1P0freeze/7spikes/0flash/0blank;2P0/10/0/0;fist0/2/0/0. All flagged frames+neighbours viewed; charge/breach/launch/camera and L4impact, no accidental pop. Realnearest2× crown/face crops bloomon/off+nomagma, collapseoffsettriplet, r13/r14/r15 panel and fulltiersheet generated/viewed. Pixelcomparison darkforeground20.11%→7.44%, confirmed terrain by raycasts. Bossguard and frozenS2/S5combat/cast/boss AB queued. No additional asset build or change.

Milestone6: boss release8/8contacts,magicOcc0 across60frames,positiveopaquecontrol.96,allcolumnsopaque/no dither; canonicalbossreport0errors/GPU/readback and clip0allflags. Frozen productionA/B proved247publicassets identical except9earthfiles; common snapshot source except2changed earth modules (4overrides include unchangedmeshes/CutIn). S2combat10.15vs9.38,cast10.92vs9.96,boss10.34vs10.06ms; real measured increases (AB1.079/1.102/1.026), counts/overdraw differ with choreography/framing, not a material-only timing claim. S5combat10.25vs10.34,AB.991[.980,.996];cast10.06=10.06,.998[.988,1.001];boss10.44=10.44,1.003[.999,1.011]. All12rows12clean,0errors/0newruntimeprograms,max10.92<12. Candidate sampledCPUmax≤36.6msnormalized; no globalchapterclaim. Because S2 rose, verifying remaining1/3/4combat+cast before closing.

Late pixel review: impact0/100/200/300 strip revealed16largechunks were born inside the fist and hidden during the earlyburst. Same16instances/material/count now start at handperimeter(radius2.35m/frontbias1.15m); no new draw/program/asset. This corrects visibleburst rather than raisingcounts. Refreshingfistclip and finalS5pairedcost; previous immutable pair retained. No secondrelease.

Milestone7 expandedGPUcheck: all1/3/4combat+cast pairs0runtimeprograms/0errors,12cleanperrow; maxcandidate10.15ms,largesttrianglecensusS4cast1.463M (<1.5M). S1cast9.38vs8.24(+1.14ms),S3cast9.58vs9.48,S4cast10.15vs9.86; allunder12 but NOT a freeGPUchangeon every stage. S1combatCPUspike122.7raw/110.8normalized (121.8ms in renderer post submission,0newprograms),sharedCPUgate remainsopen. The2K mapsadd48MiB (S5casttex318vs270MB,estimatedtotalVRAM447vs400MB). Finalperimeter-onlyburstfix hasits own immutablebuild/pairedS5rerun; originalpairsretained.

Milestone8 finalS5perimeter AB: combat10.25vs10.34ms,.994[.986,1.003];cast10.15both,.997[.986,1.003];boss10.53vs10.44,1.004[.999,1.010]. All6rows12clean/0errors/0programs; no measurable addedS5combat/castcost. S5CPUmax55.2normalized, globalCPUgate stillopen. Liveperimeterfistcapture hit transient sharedVFX SyntaxError Unexpected identifier soft atboot, rejectedas fist-rejected-shared-syntax; currentVFXsyntaxchecks clean, retryingonceeditssettle. Originalrelease sourcehashes retained, finalhashmanifest updates onlybrannperimeterplacement;assetsallunchanged.

### Final verified handoff — iter15 (Astra, platform round16)

Canonical pack: **progress/shots/magic-vfx/c2r15/pack.json**. verification.json: functionalPass / holdBudgetPass / gpuBudgetPass / runtimeProgramPass **true**; measuredCpuBudgetPass **false**. Ready for independent critique; no ≥7.5 board score claimed.

- Four unequal hexagonal shafts per pillar, separate chamfered crowns,12 thick closed chunks,2000tri/variant (r14 2340). Metric unwrap/bake and smaller gutters give released96.19–97.20px/m vs14.24–15.11; p90anisotropy≤1.309 vs~3.9. Original procedural3D mineral albedo, sculpted normal/AO, per-face values and recessed faults. 2K atlas adds48MiB; no new texture count/fetch. No reference pixels shipped.
- Fist: four continuous curled unequal digits/opposedthumb/shorter forearm,1432tri/10groups (r14 3528/18), angular tapering Y-fractures in existing AO.B; L3 uses the same language instead of dots.16large ejecta now start at the hand perimeter, generic grit40→24. Main full-stage A/B precedes this position-only correction; finalS5pair and finalfistclip include it. No second Blender release.
- Compact collapse chunks (physical aspect≤2.56), thicker chips, cooling caps and translucent dust. Actual+100/+200/+300ms strips and nearest2× crops bloom on/off/magma disabled. Brannkey78orange→18neutralwarm restores shading. L4blackbottom is terrain by raycast; higher camera aim reduces darkrows181→67 (20.11%→7.44%). Stage source untouched.
- Function: 1P2/2,2P3/3,boss8recordedbreaches pass strike/launch timing; canonical4/8/16/24damage. BossmagicOcc0/60frames, positiveobstruction.96; fullyopaque/no dither. Boss has2lateledger damage events beyond8recordedbreaches; active2P combat differs from old board setup. FinallethalT4both24damage/firstfoeKO/fullyopen capturedface; lasttopY−1.235 before retirement. Fulltier≤.915Mtri; largestbenchS4cast1.463M (<1.5M).
- Perf: High1600×900 L2hold **6.95594ms**,12clean,163calls/.944Mtri,OD2.48/p955;fall7.020ms. Frozen common source+247assets, only2earthruntime modules+9assets differ.30recordedA/Brows across all5stagescombat/cast +S2/S5boss +finalS5followup:12clean each,0runtimeprograms/0errors,maxcandidate **10.92ms**≈1650Ti. FinalS5combat10.25vs10.34,.994[.986,1.003];cast10.15both,.997[.986,1.003];boss10.53vs10.44,1.004[.999,1.010]. No measurable addedS5combat/castcost. Tradeoff: S1/S2cast+1.14/.96ms, smallerS3/S4increases; no all-stage neutrality claim. CPUgate OPEN: S1render/post122.7raw/110.8norm; finalS5combat55.2norm. Calibrated5070 estimates, not real1650Ti hardware.
- Final4canonicalreports RTX5070/0page-console-gameerrors/0GPUevents/0striped-blackreadback. Clips1P0freeze/7spikes/0flash/0blank;2P0/10/0/0;boss0all;finalfist0/2/0/0. Everyflag+neighbours viewed: breach/launch/camera/impact. FirstfistTDR tail rejected (Windowsreset within.1s), cleanONCErerun. Later live capture hit unrelated Trails.js shader-comment backticks: removed ONLY two characters after30s/re-read, coordinated/logged CHANGELOG_SHARED; fresh final150frames pass. All42VFX/earthJS syntax checks,Pythoncompile,whitespace,geometry and productionbuilds pass.

Art limits: secondary branches can hide behind adjacent prisms; three-section shafts remain stylized; fist forearm is a simple large mass. Inset styling inherited. Comparisons span other teams' fire/AI edits; performance uses frozen common source/assets. Finaltier sheet uses L1–L3 sweep + latestL4impact. Earthsource/9asset hashes show no drift; cleanup.json shows no owned jobs. No server/display started or stopped, no commit or forbidden git command. Refs used: earth_basalt_fracture_closeup.png; earth_stone_pillars.png.
