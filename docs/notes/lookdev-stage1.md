# lookdev-stage1 — notes / checkpoint

Owner: look-dev + Stage 1 env agent. Owns `src/render/**`, `src/levels/stages/stage1.js`, `src/levels/stages/stage1/**`.

## Round 2 (critic FAIL r1, avg 5.17) — brief
Largest gap: no value separation on the belt. Road + near grass + combatants all mid orange-brown.
Fix: belt ground −25..35% value, shift to cool ash grey-violet; warm saturation only in fire/sky/god rays;
character rim a clear 2–3 px sun-coloured edge at game distance. Verify: 1600x900 brawl still, char-vs-ground
luminance ≥ 3:1, enemy outlines traceable at 50% downscale.
Secondary: road speckle/banding (ground shader noise/pebble/bump, not post); hard-edged puddle/ember slabs;
leopard-print ember blotches on posts/cart; flat flame cards (no smoke/heat layering); flat magenta hills;
burning keep small/late; salmon-pink instead of blood-red; no cool counter-colour; contact shadows blue & wrong.

## Measurement tool
`scratchpad/brawlmeasure.mjs` (session scratchpad; copy kept at `progress/tmp/lookdev-brawlmeasure.mjs`):
`node tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3" --scenario <it> --out progress/shots/lookdev-stage1/r2_x`
→ brawl.png, bg.png (bodies hidden), metrics.json per actor: cMean (mean char vs lower ground ring), cEdge (3px edge band).

## Status log
- r2 start: notes created (r1 left none).
- r2 m1-m3: characterLook rewritten (pixel-width fwidth(N·V) silhouette edge + actor-only key light + ambient;
  preset.character.{edge,width,maxNdv,key,ambient}); Lighting wires setCharacterLook + kKeyDir; ashen-dusk preset
  re-keyed (blood-red sky, sun 2.3 '#ffd6b4', rim light 0.7, env 0.1, split 0.34, sat 1.02); ground shader AA
  (fwidth footprint fades fine/pebble/bump terms, soft puddles w/ wet ring); terrain palette ash grey-violet;
  grass split into verge + dark foreground band; contact shadow fog:false + stretched/offset.
  Metrics m3 f0 (controlled spawn of 3 extra marauders): ground ~0.03 lin; Lc/Lg simple 3.0-5.1, WCAG 1.8-2.6.
  NOTE: capture often dies with "Execution context destroyed" = other agents' HMR reloads; just retry.
- r2 sheet1: value gap FIXED visually (lit gold-rimmed fighters on dark violet road, readable at 40% scale).
  Wood char → thin fissure embers (iso-line cracks). Ground embers soft beds, sparser. Rim width 3.3 base 0.3.
  KNOWN (not mine): white additive "dome" flashes = src/vfx hit/dust effect intersecting ground (vfx.group).
  NEXT: distant.js hills silhouettes + bigger/earlier keep; fire.js smoke/heat layering; final metrics + clip.
- r2 fire.js: 3-layer flames (envelope/tongue/core) + heat-haze column (HEAT_F) + soot plume per flame (opts layers/heat/soot).
  distant.js: ridges get crags + burnt-forest skyline, cool violet crests into blood-red haze; keep moved to
  kx57 kz-212 ky1.5 S0.85 (big, clears HUD, visible from screen 0). Ground embers only behind the belt.
- r2 final metrics (r2_final, VFX hidden, 7 combatants x 2 frames): ground ring L 0.013-0.033 lin (r1: 0.105);
  char/ground simple ratio 4.3-8.6 (r1: 0.6-1.6); WCAG-with-flare 2.0-3.1. Key 1.7, enemy rim strength 1.0, road '#58545f'.
  Low quality: 103 draws / 424k tris, 0 errors. ENGINE_API §12 bullet added (logged in CHANGELOG_SHARED).
  NOT MINE, reported: src/vfx/effects/hit_spark.js L13-15/33 (2.6 m soft flash + 2.4 m ring clip into the ground as
  white domes) and L35 vfx.light 25-55 intensity (blue 0x88aaff when blocked) = the white/blue "blobs" on the road.
- r2 DONE → status critic. Shot r2_clip/frame_0088.png, clip r2_clip/clip.mp4 (90f/33ms). Realtime 1080p: 60 fps,
  122 draws, 558k tris. quality=low 103 draws/424k. 0 page/console errors everywhere.
  Next round ideas: real heat distortion (post refraction from a heat mask), keep closer to the frame centre, far-field grass
  aliasing (maybe MSAA on high), more directional rim (shadow-side base 0.3 still reads a little like an outline).

## Round 3 (critic FAIL r2, avg 6.5) — gap: uniform gold outline on every fighter + warm actor key gilds everyone
- Private no-HMR server: scratchpad/vite.look.config.mjs on :5183 (5188 was taken). Scenarios in progress/tmp/:
  lookdev-brawlmeasure.mjs (now also cP60), lookdev-variants2.mjs (KCA_VARS=[[keyScale,ambScale,shRad,shOp,wrap],..]
  measures several char-look settings on ONE frame), lookdev-rimdiff.mjs (KCA_GREEN=1 → debug), lookdev-perf.mjs
  (realtime GPU timer-query bisect; rAF fps is vsync-quantised 60/30 in headless Edge — use GPU ms p10).
  lookdev-sum.cjs / -crop.cjs / -diffcrop.cjs helpers.
- m1 characterLook: rim now DIRECTIONAL — kcd = smoothstep(.1,.7, N·key) * smoothstep(.25,.85, n2·key2d), no floor
  (base 0). Key dir moved lateral [0.78,0.52,0.36] (old [0.45,0.72,0.75] projected mostly UP on screen, so lying/tilted
  bodies still got rims on nearly every side). Debug: charUniforms.kRimEdge.w=1 → red = lit rim, blue = suppressed.
  New uniform kKeyWrap (preset key.wrap). Preset: rim '#ffdcb0' edge 2.8 width 2.6 fresnel .35; key '#fff3e8' 3.0
  wrap .35; ambient '#a0a6d0' .42 (neutral key → local colour survives; purple/red/teal/olive read at 25%).
- Contrast finding: whole-body mean WCAG saturates ~3 even at 5x key (AgX + dark albedos: rust marauder median .03);
  ground floor ~.02-.026 is mostly post/fog, road albedo −30% only moved Lg .032→.026. r3_m4: mean WCAG 2.1–3.6
  (heroes 2.9–3.3, marauders 2.1–2.6, r2 same metric 1.8–3.1).
- Road: darker ('#4a4751'), + cart-track crowns, long ash drifts, charcoal debris flecks (materials.js ground).
- Foreground grass band thinned (z 3.4–6.4, density 1.5, clumped, height .22–.55), receiveShadow false (+far field).
- Perf (1080p high, contended GPU): GPU p10 base 14.5 ms, noShadow 8.0, noPost 10.4, grass/shafts/fire ~0.
- Perf root cause: the key's shadow PASS itself (~4 ms GPU at 1080p, fixed per-pass cost; casters subset/receive-off
  made no difference; freeze saved 4-5 ms). Fix: Lighting.update adaptive shadow refresh — smoothed frame time >18.5 ms
  → shadow map every 2nd frame, <14 ms → every frame; ?shadowrate=1|2 forces; capture=1 forces 1. Rate 2: GPU median
  16.2 → 13.8 ms (draws 142 → 96 on skipped frames). Post ≈ 4 ms (CA pass + main + SMAA) — next lever.
- r3 final (r3_m5, 1600x900, 7 combatants x 2 frames, VFX hidden): WCAG mean heroes 2.87–3.24, marauders 2.1–3.6;
  rim only on key side (verified via debug red/blue); 0 page/console errors. Clip r3_clip (90f/33ms).
- NOT DONE r3 (next): whole-body WCAG ≥3 for dark-albedo marauders needs albedo lift (enemy art) or a darker ground
  floor (post/fog lift); flames smoke/heat shimmer and far-hill detail untouched this round; CA pass merge for post cost.

## Round 4 (goals: metal blowout, skin clip, WCAG >= 3 every actor)
- r4 s1 (committed in 6a19fa3): characterLook r4 — PBR-aware actor key: metals (smoothstep(.15,.6,metalness)) take
  no diffuse key; energy-normalised Blinn spec key capped (key.specMax); metal "studio" reflection (key.metalAmbient)
  so plate holds mid-tone; dark-albedo KEY lift (key.albedoFloor/albedoLiftMax); max-channel HDR shoulder on
  non-emissive actor light (preset.character.clamp {knee,max}) under the bloom threshold → only emissives bloom.
  Debug kRimEdge.w=2 → metal mask green. Measure: progress/tmp/lookdev-r4measure.mjs (spawns 2 iron+violet+rust).
  r4_f: clip 0% all actors; WCAG 3.0–4.95 except f2 iron marauder 2.82 (partial, Lg .017 near fire).
- r4 s2 (this session): private server :5211 (5203 = stale server from the cut-off session, left alone).
- NOTE: vite with watch:null serves STALE transforms (r4_g–i were identical) — must keep the watcher. The auto-mode
  classifier then blocked (re)starting private servers, so measurements r4_j+ ran on the app's :5190 (retry on HMR).
  Orphan vite on :5211 (pid 77280, my scratchpad config) could not be stopped (denied) — harmless, report it.
- r4 s2 changes: studio reflection now PROCEDURAL in the reflection dir (key-side soft-box + sky band + dark floor,
  roughness blurs to mean, neutral hue) → iron plate reads steel with form, not a flat pale wash; dark-metal F0 floor
  (albedoFloor*1.4, ≤3x, actor-key terms only) → Gorrim's blackened chainmail no longer a hole; default actor HDR
  shoulder max = 0.85 × stage bloom threshold (Lighting passes it) so ANY stage/GLB keeps actors out of bloom.
  ashen-dusk: key 3.25, albedoFloor .3, metalAmbient 2.1, grade lift blue .018→.01, vignette .26/.6→.3/.5.
- r4_n (3 frames, 7–8 actors): WCAG min 3.05 (Gorrim 3.09–3.82, iron 3.05–4.09), clipLuma 0% all, maxCh ≤0.19%.
  Scripts: progress/tmp/lookdev-run.sh <out> (measure + summary), lookdev-texstat2.mjs (albedo/metal stats per hero).
- r4 DONE → critic. Shot r4_final_brawl.png (= r4_n/brawl_0: Brann+Gorrim+2 iron+violet+rust+2 base marauders, magic
  VFX blooming, actors not), clip r4_clip/clip.mp4 (90f/33ms), stages sheet r4_stages2to5.png (0 errors each; metals
  mid-grey everywhere). Next: dark-albedo Gorrim is the tightest (3.09) — art-side albedo lift would add margin.

## Round 4 critic (FAIL, avg 7.0) — fresh, independent
- Fresh captures (0 page/console errors each): r4crit_w4000, r4crit_w9000 stills; r4crit_metrics (iron/violet/rust
  marauder scenario, reused generic lookdev-r4measure.mjs — a neutral WCAG/clip measurer, not a tuned-to-pass
  script); r4crit_clip (60f/33ms brawl + sheet).
- Independently confirmed the r4 build claim: 21/21 actor samples WCAG>=3.05 (min 3.08 iron#5 f2), clipLuma 0%
  everywhere, clipMaxCh max 0.169%. Metal (sword/axe/plate) reads as steel with form under zoom crop, no blowout;
  skin has no blown highlights. r3's gap is genuinely fixed.
- Blind pair (progress/compare/lookdev-stage1-r4crit, refs trine5_dusk-fires.jpg + sor4_rain-dusk-atmosphere.jpg +
  ga-arc_s1_boss-bad-brothers.png): blind read matched key — ours ranked below both modern refs, above the
  deliberately-lo-fi GA original. Reason: no volumetric depth/haze; scene reads as 3 flat stacked layers
  (characters / burning hut / hill silhouette) vs the refs' continuous atmospheric depth.
- Verdict FAIL avg 7.0 (up from r3's 6.4 — justified: contrast/clip axis now solid, only readability hit 8).
  Gap filed: depth-based fog gradient + midground/hill DOF falloff so the burning hut's glow visibly scatters
  into the air, tying the layers together (see progress/items/lookdev-stage1.json for full text).
  Secondary: faint road micro-tile noise under zoom; hit-spark white/blue VFX blob still visible in clip
  (not mine — src/vfx/effects/hit_spark.js, already reported in r2 notes); hill silhouette band a bit flat/uniform.

## Wave C1 r5 — actor value structure + atmospheric depth
- Baseline perf (live dev, 1920x1080 high, combat, 12 clean samples): 7.47 ms ≈1650 Ti, 161 calls, 710k tris, 8.94 passPx, 0 new programs. `progress/shots/lookdev-stage1/r5/perf-before/summary.md`.
- Diagnostic first pass: actor rig OFF restores material values; scene lights OFF or fog OFF leaves the near-white lift. Actor key's .3-linear albedo floor ×4, 3.25 intensity + .35 wrap + .5 ambient feeds most mids into the .65→1 HDR shoulder. Removing floor + weaker/narrower key gives visibly shaded skin, dark trousers/hammer. No source changed yet. First probe had harmless removed-prop idle-state errors and the first swatches frame was not rendered; superseded by corrected `before-clean` capture. Probe/measurement scripts preserved under r5.
- Clean diagnostic (`before-clean`, RTX5070, 0 page/console errors): known 10/20/30/43/65% sRGB grey actor patches render at 37.21/61.08/77.35/78.36/82.13% display luma. Scene lights off: 36.08/60.34/76.79/77.42/81.26%; fog off essentially unchanged. Key floor .12 alone leaves 20/30% at 59.03/60.35%; key ×.6 leaves 30/43% at 68.75/70.35%. Candidate (no floor, key1.2/wrap.12/ambient.12/studio.6): 7.65/18.86/31.74/45.97/62.80%. This explains why partial A/Bs looked weak: the floor + shoulder still collapsed mid-values. Stage2 control swatches: 20.22/36.03/51.50/67.35/85.16% (same camera/patches).
- Implementation stays entirely in stage1.js + stage1/distant.js: stage-scoped character override removes albedo lift, key3.25→1.2, wrap.35→.12, ambient.5→.12, studio2.1→.6, rim edge2.8→1.3/width2.6→1.8/Fresnel.35→.12. Kept the shoulder and scene lights/grade unchanged. Existing height haze gains density/falloff beyond22m, lower far-plane chroma/contrast, seven faint13m hut-scatter halos in the existing instanced glow draw. No shared shader/pass/light additions. Actual DOF remains deferred; this pass improves atmospheric contrast falloff, not optical blur.
- Final source capture `after` (1600x900, warm4000 + frozen lineup setup; 0 errors): swatch luma 7.65/18.92/31.79/46.00/62.91%; 30→43% albedo separation grows from1.01 to14.21 display percentage points. PNGs viewed in colour and 800x450 greyscale; dark trousers/hammer stay dark, flesh and armour regain modelling, tiers retain silhouette/rim. Full before/after + greyscale + half-grey saved; `lineup-before-after[-grey].png` crops and `value-transfer.json` summarize it. The first freeze caught Brann mid-pose, so a settled idle lineup is also queued (same lighting A/B).
- After perf: 7.57 ms ≈1650 Ti vs7.47 before (+0.10ms/+1.3%, separate clean runs), 12/12 clean, 161calls, 710k tris, 8.94passPx, 0new programs; measured overdraw mean2.65/p95=8/transparent mean1.18. `perf-after/summary.md`. Contended CPU norm max154→164ms is not improved by this GPU/look-only change.
- First60f/33ms clip `fight-after`: RTX5070,0page/console errors; clipcheck0freeze/0blank,2spike/2flash at45/46 = visible one-frame lightning spell flash (inspected contact sheet and frame45), not an actor-light instability. A no-pots natural melee clip is queued to check non-spell motion separately.
- Final melee verification DONE: `melee/` warm9000 (bots, pots set0),60frames×33ms,0page/console errors,RTX5070; clipcheck0freeze/0spike/0flash/0blank. Six combat events include a real marauder→Gorrim hit at tick610. Viewed full fight still, frame45 and sheet: actors keep authored shadows/colours during movement and contact. Use `melee/frame_0045.png` for the fight still and `melee/clip.mp4` for motion; `fight.png` is the initial warm frame before enemies close.
- `neutral/` is an additional fixed-pose actor-only A/B under the SAME final atmosphere: lineup.png=new rig, lineup-old-rig.png=old rig, swatches.png=new known-albedo probe.0errors. Some frozen animation poses remain from warm-up despite requesting idle; these are diagnostic poses, not gameplay defects. The original `before-clean`/`after` pair remains the exact whole-scene before/after.
- Scope: only src/levels/stages/stage1.js and stage1/distant.js changed; no src/render or stages2–5 changes, so no shared-code regression captures required. Stage2 reference lineup captured clean. Syntax checks and CRLF-aware git diff --check passed. No Blender, no server starts, no commits. All owned capture/perf processes exited.
- Ready for critic. Remaining gap: true midground/hill DOF and continuous volumetric scattering are not implemented; improved existing depth haze/halo and ridge contrast only. The urgent actor albedo flattening is fixed and numerically verified.

## Wave C1 r6 — firelit road + receding keep
- Start: progress building/iter6. Read shared brief/coordination, round5 notes and board pack; viewed board melee50 PNG. Preserve r5 no-floor actor key. Baseline GPU bench launched before edits (non-exclusive, foreground,12samples).
- First implementation: stage1-only1024×256 mipmapped irradiance/ash bake sampled in existing opaque terrain material (no extra draw/pass); warm hut/near-verge pools, filtered sparse ember fissures, scorched islands, ash drifts; ground bump0.28. Broader existing two point lights (23/21m,55/42 peak) + slightly warmer narrow actor rim; grass lower/wider/fewer blades. No shared renderer edits.
- Distance: shorter damaged keep cones now shear above a fixed eave ring seated on the towers (old scale+rotate translated by unscaled height left sky gaps); lighter dusk keep, dimmer distant windows/flames, progressive ridge palette, stronger height haze with less depth darkening. Thatch scorch masks broadened. First real-game warm9000/60×33ms capture in progress; no pass claims yet.
- Baseline complete:7.57ms≈1650Ti,12/12clean,161calls,710ktris,8.94passPx,OD2.65/p958/T1.18,0newprograms. First capture clean/RTX5070; clipcheck0freeze/spike/flash/blank. V1 floor was too pale (frame0 mean87.83/std19.66; board-match frame50 mean59.72/std22.86), so narrowing pools and lowering cool ash fill. Tuning A/B in one frozen frame; first narrow settings too dark (mean19–22). Additional bake-gain tuning underway. Added near-verge charred rafter fragments merged into existing woodProps draw, outside combat band.
- New lineup scenario advances after warm9000, stops/restarts mixers in idle, settles30renders, logs all8actors' idle states/clips. First lineup clean but hero clamped into straw marauder; harness fixed with boundsMode=none/separation=false and manual camera. This is diagnostic harness only, no gameplay changes.
- Narrow-pool tuning complete: bake gain1.8/2.2/2.6 at identical board-like frame50 measured mean32.12/35.12/37.91 and std23.09/25.18/27.07. Selected2.6 warm gain,0.12 cool ash,0.3 ember-seam gain (tune2/f.png). This preserves dark inter-pool scorch while passing both floor targets even during the world-dimming spell. No environment compensation for magic; it dims normally.
- Perf-after (before last grass-width polish, identical shader):7.76ms≈1650Ti vs7.57 (+0.19),12clean,159calls/652ktris,8.94passPx unchanged,OD2.62/p958/T1.17,0new programs. Grass shortened/fewer blades saves58ktris; final widened blades (.14mid/.22near, before per-instance scaling) to reduce subpixel black strips. Final combat+cast bench queued. Existing8.94passPx exceeds8 budget; this work adds no pass and does not change it.
- Last cheap grass fix verified by viewed PNG: the old full world-space wind displacement pushed shortened blades through the terrain, exposing jagged horizontal strips. Stage1 grass now uses wind0.28mid/0.12near; shot `grass-wind-check/shot.png` shows intact bent burnt stalks. No shared foliage edit, no extra draw/program. Final evidence is being recaptured under `r6/final/` so board gets this final polish, not earlier tuning screenshots.

### Exact final capture / measurement commands
Run from `/home/knotz2/code/KnotzCopperAx`, using the existing `http://127.0.0.1:5190` server. Foreground processes; no exclusive lock, no additional server or Blender. `--keep-frames` preserves the fixed board still at frame0050.
```sh
S1_NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --warm 9000 --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/r6/final/melee
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --warm 4000 --out progress/shots/lookdev-stage1/r6/final/opening
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3' --warm 9000 --scenario progress/shots/lookdev-stage1/r6/lineup.mjs --out progress/shots/lookdev-stage1/r6/final/lineup
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3&pots=0' --warm 9000 --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/r6/final/melee-no-pots
"$S1_NODE" progress/shots/lookdev-stage1/r6/measure.mjs progress/shots/lookdev-stage1/r6/final
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/r6/final/melee
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/r6/final/melee-no-pots
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/r6/final/perf
```
Baseline used the same perf command with `--phases combat --out progress/shots/lookdev-stage1/r6/perf-before`. Interim captures/benches outside `final/` are tuning evidence, superseded for review. Final measurement uses exactly the board's `sharp.greyscale()` conversion and all1600pixels across rows650–899; full/half greyscale, floor crop,3×keep crop generated from unedited captures. Distance patch coordinates and per-patch mean/std are stored in luminance.json (keep, near ridge, palisade, on final lineup).
- FINAL matched-board still (`final/melee/frame_0050.png`) floor mean37.462/std27.324, versus board-r5mean8.844/std10.814; both requested≥35/≥20 thresholds pass. `final/lineup` floor36.588/std21.636. Viewed colour/greyscale/800×450 fight and lineup: dark boots/trousers read against warm pools, skin retains shadows; the darker unlit gaps remain intentional. Final lineup has8actors/7enemies, every logged state+clip=idle, after the intro/title. No residual diagnostic walk-in freeze.
- Distance samples from final lineup: keep131.49 (std1.36), near ridge118.11 (1.42), palisade104.92 (6.40); these are small unobstructed patches, not whole-object masks. Viewed3×keep crop confirms both shortened roof eaves are seated (sheared tips, no floating cones), windows are muted with the distance. Haze/palette contrast recession is implemented; no optical DOF/fullscreen pass.
- FINAL bench (`final/perf/summary.md`): High1920×1080,12clean each,combat7.85/cast8.33ms≈1650Ti (combat before7.57, +0.28ms/+3.7%, separate busy-machine runs).159/155calls,652k/645ktris,0newprograms;passPx8.94unchanged. CombatOD2.64/p958/T1.16 vsbaseline2.65/8/T1.18; castOD3.18/p958/T1.60. ExistingpassPx8.94>8 andcastmean3.18>3 remain Performance/VFX follow-ups; do not call every perf gate passed. ContendedCPU normcombatmax125ms,castmax4ms; no claim to fix sharedCPUpressure. GPU budgets12ms are met.
- Final board clip60×33ms: RTX5070,0page/console errors,clipcheck0freeze/0spike/0flash/0blank. All final sources parse; CRLF-aware scoped git diff --check clean. No shared render/foliage files, no gameplay, no stages2–5, no Blender/server/commit changes.
- Final ordinary melee (`final/melee-no-pots/frame_0050.png`) viewed: floor mean56.112/std22.615; opening53.486/std21.755. Both60frame final clips pass clipcheck with0freeze/spike/flash/blank. All4final capture reports are RTX5070/ok,0page/console errors. Reviewed colour fight, opening, idle lineup, full/half greyscales, floor/keep crops, contact sheet. `final/pack.json` indexes eight images, two clips, measurements and perf.
- READY → critic/iter6. All owned capture/perf processes exited. Source ownership stayed within stage1.js + stage1/**. Remaining review concerns: existing shared pass-pixel/cast-overdraw budgets above; distance is haze/palette falloff rather than optical DOF; roof fire still uses the existing fire kit (added scorch/bounce, no fire-system rewrite).


## Wave C1 r7 — textured ash road and bounded village fire

READY for critic, iter7. Read shared brief/coordination, r6 notes and all three r6 seats (Sol7.42, Opus6.67, Muse6.67). Round-specific source diff against the starting r6 files: `progress/shots/lookdev-stage1/r7/stage1-r7.patch`; source hashes: `r7/final/source-sha256.json`. Detailed intermediate measurements and commands are retained in `r7/iteration-log.md`. **Only `r7/final/` is the final review pack.**

### Changes and viewed results
- Added a packed seamless512² eight-metre road tile containing earth grain, ash, varied pebbles, elongated charcoal flakes and heel/toe scuffs. Height drives derivative normal relief; a rotated19.7m second sample and existing world-space variation break up repeats. Pigment/relief now modulates the baked firelight instead of disappearing under its broad wash. One extra mipmapped texture in the existing opaque terrain draw; no extra ground geometry or transparent layers.
- Broadened the fallen-rafter bounce into the foreground, then placed its centres atz6 with a2.6–4m verge gate to keep the fighting belt controlled. Ground gain1.8. This covers both the idle camera and the current earth-cast camera, whose bottom band maps approximately toworldz4.35–6.05 (logged projection atframe50). Cooler orange fissures have sparse hotter sections that cross the dusk bloom threshold1.2. Same-pose bloom-on/off crop visibly confirms localized glints/glow.
- Removed the foreground stump cylinder at(-2,4.6). Nearby existing low rocks and collapsed rafters remain. Narrower stubble has broader height variation, amber tip lighting and reaches farther toward the lane; fewer blades offset the additional near tufts. More broken/uneven palisade tops, gentler tree bends, lighter keep palette and a closer existing crow flock add variation with the existing draws.
- Replaced each hut emitter's three overlapping flame cards with one card containing three animated tongues; removed its redundant heat/soot cards while retaining the main roof smoke. Bounded cores/soft alpha, lower roof ember strength and smaller/dimmer glows preserve the burnt thatch. The stage-local finish also applies to the existing village/palisade flame draw; far-keep fire kit is unchanged.
- Viewed final opening, idle lineup, action frame50, the2× floor and roof crops, and bloom comparison crops. At native1600×900, the floor reads as granular earth with char fragments rather than a smooth gradient. Coarsest flakes remain angular, footprint scuffs are subtle, tufts share a procedural mesh and flame clusters retain a stylised three-tongue rhythm. At2×, thatch courses/rafters remain visible between and through flame edges. Crows are small background silhouettes, not a focal feature.

### Results
Luma uses `sharp.greyscale()` as in the board,8-bit values. Rectangles are explicitly recorded in `final/band-luma.json`; they are image regions, not semantic masks excluding actors/sparks. The visible combat-foot belt is at different screen heights in the idle and gameplay cameras.

| Measure | Starting r6 / r7 baseline | Final r7 |
|---|---:|---:|
| Lineup bottom [0,775,1600,125], mean / std |23.683 / 5.469|**37.524 / 28.902**|
| Mid-fight frame50 bottom, same rect, mean / std |27.137 / 22.672|**36.627 / 30.951**|
| Opening bottom, same rect, mean / std |39.367 / 12.836|53.438 / 25.012|
| Visible fighting belt mean: lineup[0,525,1600,75] / fight[0,575,1600,75] |not sampled|**53.133 / 43.060**|
| Opening fighting belt[0,575,1600,75] mean |not sampled|55.474|
| Legacy full floor[0,650,1600,250] mean: lineup / fight |36.588 / 37.462|56.670 / **32.713**|
| Near foreground[0,650,1600,125] mean: lineup / fight |49.492 / 47.787|75.816 / 28.798|
| Roof[730,150,370,200], fraction with luma≥250 |4.6527%|0.0149%|
| Keep / near ridge / palisade patch means |131.494 / 118.110 / 104.917|156.232 / 120.225 / 105.806|
| GPU combat / cast, ≈1650Ti ms, High1920×1080 |7.76 / 8.24|**8.52 / 8.52**|
| Clean GPU samples combat / cast |12 / 12|12 / 12|
| Overdraw combat mean / p95 |2.64 / 8|**2.42 / 6**|
| Overdraw cast mean / p95 |3.18 / 8|**2.97 / 7**|
| Pass pixels,1080p equivalents |8.94|8.94|
| New gameplay programs combat / cast |0 / 0|0 / 0|
| Draws combat / cast |159 / 155|160 / 153|
| Triangles combat / cast |651924 / 645306|645724 / 635824|

The requested bottom targets≥35/≥15 pass in lineup and mid-fight, and visible fighting-belt means stay35–60. **Not every floor rectangle passes35:** the full legacy650–899 cast probe is32.713, and the dimmed shelf immediately in front of the actors is28.798. Conversely the lit foreground shelf in the idle lineup averages75.816. Both are disclosed above; no claim of uniform floor brightness or every actor-vs-ground contrast passing. The current earth-r7 launch/camera/darkening differs from the r6 reference. No≥250luma pixels occur in the full-floor/bottom rectangles; tiny bright pixels in the fighting/roof rectangles include sparks.

`final/bloom-probe.json`: with only BloomEffect.intensity1.05→0 toggled in the same frozen lineup, left crack-bedROI[0,735,560,140] has mean luma delta3.442, max97,38.24%pixelsΔ≥3. This ROI includes other bloom contributions; it is not a pure ground-emission mask. The viewed paired2× crops show hot sections along the orange fissures.

Final melee clip is60frames at33ms,1.95s,15 real damage contacts during ticks540–645 (mostly magic in this deterministic replay). Clipcheck: **0freeze / 0spike / 0flash / 0blank**, medianchange11.25. All three final capture reports: RTX5070,0page/console/game errors. Lineup poses show8 actors settled in idle after the intro. `final/pack.json` indexes the evidence.

GPU change is+0.76mscombat/+0.28mscast vs baseline; both remain below12ms. Cast overdraw is now≤3/p95≤8 and pass pixels did not increase. **Shared passPx8.94>8 and CPU-normalised maxima151/118ms>50 remain open.** Before/after are separate runs on the busy shared machine during concurrent actor/VFX changes, not isolated interleaved attribution. No all-perf-gates-pass claim.

### Exact commands
Run from `/home/knotz2/code/KnotzCopperAx`; existing server `http://127.0.0.1:5190`, default1600×900 captures. `combat.mjs` preserves60×33ms and logs hit events plus frame50 ground projection. `final-lineup.mjs` calls the r6 settled-idle setup and adds bloom-only diagnostic stills; its primary `lineup.png` is captured before any bloom override.

```sh
S1_NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node
"$S1_NODE" tools/progress.mjs --item lookdev-stage1 --status building --iter 7
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/r7/perf-before
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --warm 9000 --scenario progress/shots/lookdev-stage1/r7/combat.mjs --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/r7/final/melee
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3' --warm 9000 --scenario progress/shots/lookdev-stage1/r7/final-lineup.mjs --out progress/shots/lookdev-stage1/r7/final/lineup
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&seed=3' --warm 4000 --out progress/shots/lookdev-stage1/r7/final/opening
"$S1_NODE" progress/shots/lookdev-stage1/r7/measure.mjs progress/shots/lookdev-stage1/r7/final
"$S1_NODE" progress/shots/lookdev-stage1/r7/bloom-probe.mjs
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/r7/final/melee
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/r7/final/perf
PB_OUT=/home/knotz2/code/KnotzCopperAx/public/_bench/stage1-r7 "$S1_NODE" node_modules/vite/bin/vite.js build --config tools/perfbench.vite.mjs
"$S1_NODE" --check src/levels/stages/stage1.js
# Also ran node --check on every src/levels/stages/stage1/*.js helper.
git -C /home/knotz2/code/KnotzCopperAx -c core.whitespace=cr-at-eol diff --check -- src/levels/stages/stage1.js src/levels/stages/stage1 docs/notes/lookdev-stage1.md
```

Build, all stage1 syntax checks, scoped whitespace check and final source-hash check pass. The build config is silent; output exists at `public/_bench/stage1-r7/index.html`. One intermediate capture batch overlapped the magic team's basalt export and logged a preload404/GLTF parse error; those reports remain in `transient-basalt/` and were replaced by clean fresh pages after all3GLBs servedHTTP200. Earlier lighting variants and the superseded no-pots clip are diagnostic only. Browser queues reached several minutes; no extra server or browser pool was started.

All owned capture/perf/build processes exited (cancelled only our superseded pending captures821246/821247; no other team's process touched). Implementation stayed in stage1.js +stage1/**. No actors, shared renderer, VFX, magic, UI, other stages, Blender or commit edits. Ready for blind r7 board review; shared pass-pixel/CPU follow-up remains with Performance.

## Wave C1 r8 — damaged roofs and clustered scorched debris

READY for critic, iter8. Baseline captured before source edits: `r8/perf-before` combat **8.24ms**, cast **8.43ms** approx1650Ti, both12clean samples; OD2.42/6 and2.97/7; passPx8.94;0newprograms. Baseline lineup plus flames-hidden diagnostic in `r8/before/` inspected at2×. The old damaged opening has square stair-step cut cells; the flame roots share a straight line. Source snapshot in `r8/source-before/`.

First implementation: continuous clipped roof contour reaching the eave, interpolated ember/spill mask, filtered straw fibres, varied rounded flame roots on fewer existing cards, welded stone normals and taller crowns, varied splinter piles in the existing opaque wood draw, fewer/lighter tile flakes, interrupted fissures. No Blender, new lights, transparent layers or extra draw categories. Final measured evidence and commands follow after inspection.

Iteration check: first lineup/clip rejected, despite capture `ok` and empty page/console errors: WebGL warnings showed invalid programs and the roof was invisible. Cause was the new emissive hook referencing albedo-block locals; corrected to the material's existing global `ktS`. Final capture scenario now audits every live GL program link status. No rejected images count as evidence. First floor sample passed bottom36.09/std24.41; no-magic fight belt61.56 slightly above60, so any further balance is checked after the roof renders correctly.

Texture refinement: replaced the analytic fibre trial (too coarse at2×) with one1024×512 mipmapped/8×anisotropic straw map and5mm relief. Final mapping retains individually readable bundles; roof surface normals are welded while cut faces stay creased. Added small split reed ends around the opening in the existing wood mesh. The final source is frozen for `lineup/`, `melee/`, and `perf-after/`; `intermediate-*` folders are iteration records, not the review pack. Fine-straw shader presence and GL link status are recorded by both capture scenarios.

### Final implementation

- Roof cut geometry now clips triangles to a continuous irregular contour, with a break reaching the eave, creased cut faces, split reed ends and exposed charred rafters. Char, ember emission and surrounding straw spill use the existing roof vertex mask and material. The rear slope remains visible through the opening.
- Reused the hut flame cards, reducing roof emitters from8 to6 on fully burning huts. Each card has seed-dependent tongue widths/heights/counts and timing, an irregular rounded root, zero alpha on all four boundaries, and negligible-alpha discard. Normal blending preserves an opaque hot core with a translucent fringe; one pass/card, no new transparent layer. Bases are positioned on the actual cut rim. Main roof smoke remains.
- One1024×512 mipmapped straw map, linear filtering and8×anisotropy replaces magnified coarse noise in the roof fibre shading. Small relief and welded surface normals avoid the rejected faceted/aliased pattern; cut faces remain hard. About2.67MiB including mips, shared by the huts and disposed with the material; replaces two old fibre fetches with one packed fetch.
- Welded stone vertices before recomputing normals, raised the crowns and retained buried edges. Added restrained foreground bounce. Scattered dark discs now have rounded shaded volume. Split/tapered charred boards cluster beside rocks and huts in the existing wood mesh; tile flakes are less frequent, lighter and irregular, with additional small clusters. The legacy shader's random black flecks are reduced.
- Ember fissures are narrower and gated into separated hot sections. The existing warm pools continue beneath the fighting belt, with a12% reduction at their hottest belt centres to keep the no-magic measurement near35–60; foreground brightness is retained. Magic/world-darken code is untouched.

### Exact final commands

Run from `/home/knotz2/code/KnotzCopperAx`, using only the existing5190 server. `combat.mjs` captures the opening at4s, advances5s, then captures60frames at33ms with an extra still atframe30. Both heroes start with zero pots. `lineup.mjs` reuses the settled r7 lineup and audits GL link status. Capture scenarios record whether the new straw shader is present.

```sh
S1_NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node
"$S1_NODE" tools/progress.mjs --item lookdev-stage1 --status building --iter 8
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/r8/perf-before
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3' --warm 9000 --scenario progress/shots/lookdev-stage1/r8/lineup.mjs --out progress/shots/lookdev-stage1/r8/lineup
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&pots=0&seed=3' --warm 4000 --scenario progress/shots/lookdev-stage1/r8/combat.mjs --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/r8/melee
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/r8/melee
"$S1_NODE" progress/shots/lookdev-stage1/r8/measure.mjs
"$S1_NODE" progress/shots/lookdev-stage1/r8/crop-fight-roof.mjs
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/r8/perf-after
"$S1_NODE" progress/shots/lookdev-stage1/r8/geometry-check.mjs
"$S1_NODE" progress/shots/lookdev-stage1/r8/audit.mjs
"$S1_NODE" node_modules/vite/bin/vite.js build --outDir /tmp/kca-stage1-r8-build > progress/shots/lookdev-stage1/r8/build.log 2>&1
```

Every edited source also passed `"$S1_NODE" --check <file>`; CRLF-aware whitespace check in `r8/whitespace-check.json`. No commits, Blender jobs, new servers or out-of-scope source edits.

### Final results and viewed evidence

Final review index: `progress/shots/lookdev-stage1/r8/pack.json`. Viewed opening, settled lineup, no-magic fight still, clip sheet, frame33 hit/shake transition, and2×roof/foreground/fighting-lane crops. The flame-card rectangles and straight shared bases are no longer visible in these crops. The opening is a torn, ember-lit roof with exposed rafters; fire shapes vary, though they remain stylised thin tongues. Straw is softer and finer than r7; broad roof areas still read smooth at native scale and the rear slope retains regular courses. Rounded foreground stones are clearly raised above the soil instead of black discs. Nearby split boards are grouped, the fine floor still has some procedural fleck repetition, and hot fissures read as short glints rather than continuous lava lines. No claim of photorealistic thatch or a completed critic pass.

Luma is `sharp.greyscale()`8-bit. All rectangles include whatever actors/particles occupy them; they are not semantic floor masks. Bottom band is[0,775,1600,125], lineup belt[0,525,1600,75], fight/opening belt[0,575,1600,75]. The final no-magic fight is frame30, not the magic-dimmed r7 frame50.

| Measure | Before r8 | Final r8 |
|---|---:|---:|
| Lineup bottom mean/std |r7 final37.52/28.90|**36.09/24.41**|
| No-magic fight bottom mean/std |not captured before|**56.29/26.25**|
| Opening bottom mean/std |not captured before|54.85/23.80|
| Fighting belt mean: lineup / no-magic fight |r7 lineup53.13 / no matched fight|**53.08/59.10**|
| Opening fighting belt mean |not captured before|54.98|
| Full floor[0,650,1600,250]: lineup/fight |not matched|54.88/52.58|
| GPU combat / cast, approx1650Ti ms, High1920×1080 |8.24 /8.43|**8.14 /8.52**|
| Clean GPU samples, combat / cast |12 /12|12 /12|
| Combat overdraw mean/p95 (transparent mean) |2.42/6(.96)|**2.41/6(.93)**|
| Cast overdraw mean/p95 (transparent mean) |2.97/7(1.42)|**2.97/7(1.40)**|
| Pass pixels, combat / cast |8.94 /8.94|8.94 /9.94|
| Draw calls, combat / cast |160 /154|161 /156|
| Triangles, combat / cast |645724 /636202|679447 /697280|
| New gameplay programs, combat / cast |0 /0|0 /0|
| JS max, laptop-normalised, combat / cast |89 /72ms|152 /34ms|

Both required bottom-band targets and both fighting-belt targets pass. GPU remains below12ms; no overdraw increase. **Shared pass pixels remain above8, and combat CPU maximum remains above50ms.** Cast passPx rose by one fullscreen equivalent during concurrent VFX changes; this stage edit adds no fullscreen pass. These are separate runs on a busy shared machine with other teams changing actors/VFX, so the timing/draw/pass changes are not isolated attribution.

Final clip:60frames×33ms,1.95s, ticks540–658;4attack starts,2recorded damage contacts. All60samples have magic inactive and zero magic events are recorded. Clipcheck: **0freeze /1spike /0flash /0blank**, medianchange2.34. The single frame33 spike (7.92,3.39×median) is the viewed melee contact/camera-shake transition, not a blank or a stage-object pop. Both capture reports use RTX5070, with0page/console/game errors and0warnings; lineup115/115 and fight118/118GLprograms link, including the new roof-map shaders. Build, all six source syntax checks, finite-geometry validation and CRLF-aware whitespace checks pass. Source hashes and the r7→r8patch are recorded. All owned capture/build/perf processes exited.

Final progress command:
```sh
"$S1_NODE" tools/progress.mjs --item lookdev-stage1 --status critic --iter 8 --note 'R8 roof tears, soft varied rooted flames, filtered straw, rounded stones and clustered char; luma gates pass; GPU 8.14/8.52ms, overdraw flat.' --shot progress/shots/lookdev-stage1/r8/lineup/lineup.png --shot progress/shots/lookdev-stage1/r8/melee/mid-fight.png --clip progress/shots/lookdev-stage1/r8/melee/clip.mp4
```
Final evidence index checks all19listed paths exist and all six source SHA256 hashes still match; coordination board appended.

## Wave C2 r1

Milestone 1 — read task/shared brief, DESIGN, architecture contracts/resource rules, engine API, PERF, prior notes and all three r8 seats. Viewed both concept references at full size. Main correction is new Blender geometry: layered clumped thatch with thickness, torn char/ember edges, pitch-following exposed rafters, stone foundations and sculpted rocks. Preserve the actor/lane value rig and use existing fire pending shared API. Baseline combat/cast perf launched before source edits; shared server5190 healthy. No new server or direct browser/Blender invocation.

Milestone 2 — Blender preview kit exported and loads in stage mode (RTX5070,0 game/console errors). First topology was excessive (~61–68k tris/full hut); reduced reed cylinders and clump grid to16.8–18.7k/full hut, gutted7.2k, stones650 preview. True Cycles CUDA albedo/normal atlas bake. Preview UV boundary issue corrected before release. Initial close-camera scenario failed from spreading a large typed array into Math.max (capture-only stack limit); changed to reduction and will recapture. Baseline: combat16.47/cast9.10ms approx1650Ti,172/175draws,751k/755ktris,OD2.94/6 +3.07/7,passPx8.94,0newprograms. Shared-fire API received and integrated for near-village flames.

Milestone 3 — viewed native game-camera and close-hut previews. Smoothed clump surfaces, narrowed ember band, made larger scorch margins and finer tapered fringe strips. Fixed a Blender weld issue by retaining colour/emission on face corners (point colours blended cut-face emission into the thick edge). Added off-centre chimneys and authored verge rock/rubble clusters, plus fallen cart wheels at two piles. Stage now uses shared FirePool for near flames; roof attachment floor fade removes their straight bases. Reported atlas dark contour to its owner. Removed obsolete runtime roof generation/material allocations. Preview GPU8.71/9.00ms combat/cast,146/148draws,901ktris,0newprograms; cast OD3.06/7 still slightly high. Reducing roof smoke7puffs and maxsize5.4 to address that without new layers.

Compatibility correction: stage2/village imports buildHut from stage1. Removing the old function broke its build; Magic reported the cross-stage failure. Restored original procedural path verbatim with opt-in o.kit branch; only stage1 uses Blender. Stage2 regression capture required before completion. No stage2 files edited.

Milestone 4 — ONE release Blender build completed. GLB14,785,168bytes,10meshes,1material,2embedded1024²baked textures (albedo/normal); full huts17,264–21,642tris, gutted7,180/7,276tris,3sculpted stone variants950tris each. Finite geometry and <30ktris/module validation pass. Production Vite build passes. Final stage1 game-camera+close, all3screens,60frame melee clip and combat/cast perf queued through shared browser slots. Stage2 baseline helper restored; separate regression capture queued. Source+shared fire hashes saved for this evidence run.

Milestone 5 — first release QA passes: all3screens + game/close + melee + Stage2 regression RTX5070,0page/console/game errors/warnings; linked-program audits clear. GPU8.71/9.19ms,146/148draws,983ktris,OD2.89/6 and2.99/6,0newprograms. passPx8.94>8 and CPUmax82/96ms remain shared gaps. Clip60f/1.95s has0freeze/flash/blank;5spikes atframes5–9 coincide with visible shared knockdown FX + camera shake from four actual damage contacts (ticks551/556). Viewed frame5/8 plus sheet; no stage geometry pop. Shared fire atlas changed after these loads (owner addressed root/dark-rim feedback); refreshing primary evidence under final/atlas-views,atlas-melee,atlas-perf. The final/screens set remains valid for screen composition/geometry, but its flame atlas predates this last shared art update.

### C2 implementation and reproduction

Owned source changes: stage1.js, stage1/huts.js, stage1/props.js, new stage1/kit.js; new blender/build_env_stage1_kit.py and env_stage1_kit.glb/json. No shared renderer, gameplay, Stage2 source, or fire-library source edited. The shared fire dependency (`src/vfx/fireLib.js` + authored atlas) is owned by Magic & VFX and must ship with this stage change. No concept-reference pixels are shipped. Stage2's legacy hut construction is unchanged after the compatibility fix (automatically compared against HEAD after newline normalization).

References viewed: `docs/refs/c2/world/burnt_hut.png`, `docs/refs/c2/world/ashen_wilds.png`. Five staggered clump courses per roof slope, 20cm physical thickness, tapered reed fringes, clipped irregular hole/notch, corner-colour char and thin emissive cut lip, rafters/battens following the slope, broken door/wattle/sooted daub, sculpted rubble foundations and three chimneys. Seven seed-specific modules include two gutted houses. Sculpted rock variants and grouped smaller fragments replace the round procedural rocks, with collapsed wood and fallen cart wheels concentrated on the verges. Light shafts are broader, less intense and fade more with distance. All near flames are in one shared FirePool; existing smoke/glow/sparks and distant keep fire remain.

All commands run from project root with `S1_NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node`, existing server5190. The release build was run ONCE after fast previews:

```sh
"$S1_NODE" tools/blender-run.mjs --log progress/shots/lookdev-stage1/c2r1/blender-release.log --what 'stage1 ONE release atlas bake' --owner lookdev-stage1 -- -b --factory-startup -P blender/build_env_stage1_kit.py
python3 progress/shots/lookdev-stage1/c2r1/glb-check.py
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&seed=3' --warm 9000 --scenario progress/shots/lookdev-stage1/c2r1/views.mjs --out progress/shots/lookdev-stage1/c2r1/final/atlas-views
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&pots=0&seed=3' --warm 4000 --scenario progress/shots/lookdev-stage1/r8/combat.mjs --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/c2r1/final/atlas-melee
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&pots=0&seed=3' --warm 5000 --scenario progress/shots/lookdev-stage1/c2r1/all-screens.mjs --out progress/shots/lookdev-stage1/c2r1/final/screens
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/c2r1/final/atlas-perf
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/c2r1/final/atlas-melee
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=2&p1=brann&seed=3' --warm 4000 --out progress/shots/lookdev-stage1/c2r1/stage2-regression
"$S1_NODE" node_modules/vite/bin/vite.js build --outDir /tmp/kca-stage1-c2r1-build
```

All13 stage1 JS files passed node syntax checks; scoped CRLF-aware git diff --check passed. Build was successful. `glb-validation.json` checks finite positions, all10modules, per-module<30ktris, single material, embedded texture count and release metadata. `final/source-sha256.json` includes the shared fire source/atlas; `source-before-atlas-update.json` preserves the first release evidence version.

Validation interruption: updated-atlas game/close capture completed clean and was viewed. The simultaneously launched refreshed melee and perf tools exited130 without an error report before producing results; cause unknown, server remains200. One retry launched under atlas-melee-retry and atlas-perf-retry; no duplicate active processes. Prior completed clip/perf are retained and clearly identified as pre-atlas-update.

### C2 final measurements (latest shared atlas)

Updated-atlas retries completed clean. `final/atlas-perf-retry/summary.md` is the final performance evidence, replacing `final/perf/`:

| Measure | Before C2 | Final C2 |
|---|---:|---:|
| Combat / cast GPU, approximately1650Ti ms |16.47 /9.10|8.71 /9.00|
| Clean samples combat / cast |12 /12|12 /12|
| Draw calls combat / cast |172 /175|146 /148|
| Triangles combat / cast |750894 /754538|982602 /982996|
| Combat overdraw mean/p95 |2.94 /6|2.89 /6|
| Cast overdraw mean/p95 |3.07 /7|2.99 /6|
| Pass pixels |8.94|8.94|
| New gameplay programs |0 /0|0 /0|
| CPU max, laptop-normalized |120 /66ms|97 /74ms|

GPU<12ms, calls<250, tris<1.5M, castODmean≤3/p95≤8 and0gameplay compiles pass. **Shared passPx8.94>8 and CPUmax97/74>50ms remain open.** Separate runs on the busy shared machine during concurrent actor/VFX/renderer changes cannot isolate the timing or triangle delta to this stage edit; no claim that all performance gates pass.

Latest melee is `final/atlas-melee-retry/`:60frames×33ms,1.95s, RTX5070,0page/console/game errors. Clipcheck0freeze/0flash/0blank,4spikes atframes5–8 (viewed sheet; visible knockdown/hit effects and camera shake, matching the previously inspected contact sequence). All samples magic inactive. Main no-magic fight frame30 bottom luma53.16/std25.71; fighting belt61.34 (slightly above the prior35–60 target), full floor52.55. All-screen fight-belt means56.35/59.24/50.83, bottom means57.21/82.41/65.82. These are image rectangles including actors/effects, not semantic ground masks; no every-actor contrast claim.

Art limits for critic: the new thick fringed courses, rubble/chimneys and shared flames are a structural replacement, but the course rhythm and chimney blocks remain more regular/geometric than the concept at close range. Fine grass still uses the existing procedural tufts. Far-keep fire remains the existing kit; only near-village flames moved to the shared library. Blind parity with shipped games is unproven and belongs to the board. No new refs requested.

Milestone 6 — pre-board feedback from Earth identified static near-verge wood/rock piles as a dark blob with black spikes in cast framing. Stage1 correction: authored near-centre rocks30%smaller, fewer short flat fractured planks with lighter ash-char and gaps replace long tapered four-sided splinters. Existing wood draw and stone instances reused; no Blender rebuild. Final review evidence is now ONLY final/dressing-views, dressing-melee, dressing-screens and dressing-perf; prior atlas-* folders remain diagnostic iterations. Refresh in progress.

Dressing verification first attempt rejected: AISystem dynamic import500 during concurrent CrowdDirector edit; screens scenario correctly stopped, and perf logged the same error. These dressing-views/screens/perf results are not final evidence. Earth fixed the shared parse error; AISystem now200 and syntax-valid. Combining all screen/main/close views in one capture to reduce shared load; fresh perf queued. No AI edits by this task.

Concurrent pile refinement observed at04:00UTC: another writer also changed the pile filter to keep near-verge rocks mineral (no loose boards among z>3.8 rocks); preserved that edit alongside my short flat boards near huts/lane edge. It predates the clean dressing-melee and verified-view/perf loads. Recorded updated source hash; no further stage source edits planned.

### Final handoff superseding the intermediate measurements above

The **final** evidence set is `final/verified-views-retry/` (game camera, all3screens, close), `final/dressing-melee/` (motion), and `final/verified-perf/` (GPU); `final/pack.json` indexes it. Earlier `dressing-views/screens/perf` caught the now-fixed shared AI parse failure and are rejected; `atlas-*` predates the final foreground correction. One combined-view retry also exited130 before output; the last capture uses a tracked detached process to avoid terminal hangup, and is checked/cleaned before handoff.

Clean final perf after dressing, AI fix and concurrent Performance team's prepass work: **8.62ms combat /9.10ms cast**,12clean samples each;146/148calls,971082/971476tris,**7.94passPx**,OD**2.89/6 combat,2.99/6 cast**,0newgameplay programs. GPU,draws,tris,pass-pixel and cast-overdraw gates pass. **CPU maxima97/61ms remain over50ms on the busy shared machine.** The pass-pixel reduction is the Performance team's shared change, not attributed to this stage. No isolated speedup claim.

Final melee clipcheck:60frames/1.95s,0freeze/0flash/0blank,4spikes at5–8 from the viewed actual hit/knockdown effect and shake. The art and draw budgets remain stable after removing the long black pile splinters. The concurrent Earth pile-filter edit is preserved (logged by its owner in CHANGELOG_SHARED), leaving the nearest stone clusters free of those boards.

DONE / critic iter9. Final combined capture completed: RTX5070,0page/console/game errors/warnings,all3screen indices0/1/2 verified,0unlinked programs. Viewed final main camera, screens2/3, close hut, melee still and sheet. Main bottom57.57/std25.28; melee bottom53.45/std25.81; melee belt61.35 remains slightly above the prior60 ceiling. The smaller separated foreground rocks and absence of long black splinters are visible in screens2/3.

Final build `/tmp/kca-stage1-c2r1-final-build` passes (2.94s), all owned syntax/whitespace and asset checks pass. Stage2 regression remains clean and its procedural hut branch is unchanged. `final/pack.json` validates14review paths,3capture reports,3screen indices and owned-source hashes. Shared VFX began another C2r1b revision during final validation: `src/vfx/fireLib.js` and its atlas differ from the launch snapshot; that drift is explicitly recorded in the pack/source audit. Stage source and Blender assets match, captures have0errors, and the shared VFX owner is independently validating its later changes. Do not treat these timings as an isolated benchmark of those later shared revisions.

All owned capture/perf/Blender/build processes exited, including tracked detached capture PID527853. No server started, no commit made. READY/DONE posted to coordination; blind critic board pending.

## Wave C2 r1b — 9b pre-board fixes

Milestone 1 — reread both briefs/shared rules/prior notes and inspected both concept references plus the rejected close-up. Flat course geometry and uniform roof values need structural replacement. Build rounded sagging bundles with fewer irregular courses, soft thick eaves, directional fibres, broad char-to-scorch transitions and separated ember patches; retain lane dressing and the shared fire library. Prior accepted baseline8.62/9.10ms,castOD2.99. Fresh current-source baseline follows before replacing the asset.

Milestone 2 — fresh pre-rebuild baseline completed clean:8.71/9.00ms approximately1650Ti,145/147calls,971ktris,passPx7.69,castOD2.98/6,0new programs. CPUmax56/68ms remains above50. Current Blender preview queued through the two-slot wrapper. Roof source now uses four loose courses with variable widths/offsets/drop, barrel cross-sections and rolled noses, varied surface-rooted reed tufts, baked wandering fibres, broad carbon/scorch/soot and discontinuous ember pockets. Chimney blocks vary size/offset/height. No other team's files edited.

Milestone 3 — preview acquired a shared Blender slot after~15min and exported successfully (Cycles CUDA). Asset validation passes:10meshes,1material,2baked textures; full huts22.8–27.7ktris, no nonfinite positions. Sparse heat occupies494vertices on hut3 versus800before; charcoal vertex counts are not area-normalized (the rebuild removes duplicated underside faces), so image review is authoritative. Game/all-screen/close preview is running before the single release build.

### C2 r1b reproduction

Use only existing5190. `S1_NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node`. Preview/release use the shared Blender wrapper; captures use the shared browser launcher. Final paths below are populated and audited before handoff.

```sh
"$S1_NODE" tools/blender-run.mjs --log progress/shots/lookdev-stage1/c2r1b/blender-release.log --what 'stage1 r1b ONE release' --owner lookdev-stage1 -- -b --factory-startup -P blender/build_env_stage1_kit.py
python3 progress/shots/lookdev-stage1/c2r1b/validate.py
python3 progress/shots/lookdev-stage1/c2r1b/version.py source-final.json
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&pots=0&seed=3' --warm 5000 --scenario progress/shots/lookdev-stage1/c2r1b/views.mjs --out progress/shots/lookdev-stage1/c2r1b/final/views
"$S1_NODE" tools/capture.mjs --url '/?mode=stage&stage=1&p1=brann&p2=gorrim&bot=1&pots=0&seed=3' --warm 4000 --scenario progress/shots/lookdev-stage1/r8/combat.mjs --frames 60 --step 33 --every 10 --sheet --mp4 --keep-frames --out progress/shots/lookdev-stage1/c2r1b/final/melee
"$S1_NODE" tools/clipcheck.mjs progress/shots/lookdev-stage1/c2r1b/final/melee
"$S1_NODE" tools/perfbench.mjs --dev --stages 1 --phases combat,cast --samples 12 --no-alloc --out progress/shots/lookdev-stage1/c2r1b/final/perf
"$S1_NODE" progress/shots/lookdev-stage1/c2r1b/measure.mjs
"$S1_NODE" progress/shots/lookdev-stage1/c2r1b/compare.mjs
```

Milestone 4 — viewed first game/close preview: roof now has deep rounded irregular bundles and directional fibres, with darker weathered values. RTX5070,0page/console/game errors,7opaque vertex-coloured hut meshes. Rejected its large glowing triangular patches: interpolated surface heat spread over the top mesh. Removed top-surface emission, narrowed the varying cut-edge band, reduced heat weights and shifted the stage-owned ember shader toward orange. Second fast preview exported, awaiting visual check. This touches stage1/kit.js only; shared fire code remains unchanged.

Milestone 5 — second preview clean and viewed: large glowing triangles removed; the cut has short separated warm patches. Further correction is runtime-only: porous char attenuates dielectric specular with the baked char tint, and near-hut smoke is raised/backshifted,6puffs/.43opacity/5.1maxsize (previous7/.60/5.4); roof-centre glow .12 (previous.22). This exposes the dark edge and reduces transparent coverage without touching actor lighting or the lane. Stage2 procedural path is untouched. ONE release bake launched after the two fast geometry previews. Shared Fire team advanced to r2 during preview2; current hash31d685fec281 for atlas,01b8da08d657 for runtime, so the earlier r1b freeze no longer describes this run.

Milestone 6 — third preview viewed/accepted for final verification: matte carbon holds black on the right cut and brown-black on the lit left transition; raised thinner smoke exposes rafters and the cut. Thick rounded eaves/fibres and separated ember segments remain. Preview3 RTX5070,0page/console/game errors/warnings. Production build passes2.41s. Geometry/runtime frozen; release wrapper still queued. Art is visibly more bundled than r1, but individual clumps remain broader/simpler than the concept's dense straw and chimney silhouette is still stylised.

Stage2 regression completed clean onRTX5070:100draws/423163tris,0page/console/game errors/warnings. Final release still queued; later wrappers repeatedly acquire the freed slots. No slot cap bypass or other process interruption.

Milestone 7 — ONE release completed after~12minqueue. Version2 / C2-r1b-rounded-thatch-char,fast=false;14,864,684bytes,10meshes,1material,2embedded1024²textures; full huts22,752–27,695tris, gutted7,180/7,276, stones950each. Finite geometry, per-module<30k and char/heat attributes pass. Final combined views,60frame melee and12clean-sample combat/cast perf launched at04:48UTC. `source-final.json` records the release and shared fire versions at launch; any later shared drift is audited separately.

Milestone 8 — final perf clean,12/12 samples each and0errors/new programs. Approximately1650Ti combat8.81ms/cast9.19ms,145/147calls,~1.004/1.005Mtris,passPx7.69,OD2.85/6combat and2.99/6cast. CPUmax32/20ms in this run. All measured gates pass (alloc not sampled); prior CPU spikes and concurrently edited shared actors/VFX mean this is not an isolated speedup claim. Fresh pre-rebuild baseline8.71/9.00ms,145/147calls,~971ktris,passPx7.69,OD2.88/6and2.98/6. Final capture jobs still running.

### Final C2 r1b evidence and reference comparison

Final pack: [final/pack.json](../../progress/shots/lookdev-stage1/c2r1b/final/pack.json). Only `c2r1b/final/` is the review set for9b; `preview*` is diagnostic. Main/game camera, all3screen indices and close-up were viewed, plus the no-magic melee sheet and all12flagged change-spike frames. All3capture reports (views/melee/Stage2) showRTX5070 and0page/console/game errors/warnings; all linked-program audits pass. The material audit confirms7opaque vertex-coloured huts with the ember shader.

![Reference vs ours — C2 r1b](../../progress/shots/lookdev-stage1/c2r1b/final/reference-vs-ours.png)

[Standalone comparison panel](../../progress/shots/lookdev-stage1/c2r1b/final/reference-vs-ours.html). The concept has denser, finer straw and more complex masonry; ours uses coarse rounded bundles to keep the game-camera silhouette and budget. The panel compares concept lighting with actual stage lighting, not matched studio renders. Neither reference image is shipped or sampled into the asset.

| Measure | Fresh before9b | Final9b |
|---|---:|---:|
| GPU combat / cast, approximately1650Ti ms |8.71 /9.00|8.81 /9.19|
| Clean samples combat / cast |12 /12|12 /12|
| Calls combat / cast |145 /147|145 /147|
| Triangles combat / cast |970827 /971221|1004459 /1004831|
| Pass pixels |7.69|7.69|
| Overdraw combat mean / p95 |2.88 /6|2.85 /6|
| Overdraw cast mean / p95 |2.98 /6|2.99 /6|
| New gameplay programs |0 /0|0 /0|
| CPU maximum, laptop-normalised |56 /68ms|32 /20ms|

All measured performance gates pass in this run; allocation was not sampled. Concurrent actor/VFX/render changes and machine load prevent isolated timing attribution. Roof geometry adds~33ktris in the measured view without adding calls or passes.

Clip:60frames/1.95s,6actual hits,5attack starts,0magic-active frames. Clipcheck:0freeze/0flash/0blank,12change spikes. [Spike review](../../progress/shots/lookdev-stage1/c2r1b/final/melee/spike-review.png) shows hit effects and camera shake at frames2–4,6–7,17–19,47–48,55–56; recorded hit ticks543/552/574/634/636/649 align with those groups. No stage-geometry pop observed.

Lane rectangles (8-bit greyscale, include actors/effects): main bottom57.61/std25.27, melee bottom54.17/std25.88, melee belt61.31. The melee belt remains slightly above the earlier60ceiling (prior final61.35), so no claim that every historical luma target passes. All-screen belt means56.47/59.21/50.87. Actor/floor lighting and lane geometry were retained; this is not a new per-actor WCAG audit.

Shared fire used for final stage1 evidence: r2 revised flame-root atlas SHA256 `9f79618900d96cdc3868b54c6c6d0986a10525083c337d6410e50edacda06efe`; `src/vfx/fireLib.js` SHA256 `01b8da08d657744d3c70c5a3e36d90ee0572035238857fad90c586af2986020c`. Full source/author/asset hashes are in `source-final.json`; no tracked source/atlas drift occurred across final captures/perf. Stage2 is an earlier compatibility-only capture. The shared flame owner addressed the pale-root feedback during this task; no shared VFX file was edited here.

Remaining art limits: bundle grouping and chimney silhouette remain coarser/more regular than the concept; the shared billboard flames still have bright roots at close range. Far-keep fire and existing grass were outside this follow-up. Blind parity and the critic score remain for the board. No new references requested.

Owned follow-up changes: Blender stage1 kit script/GLB/metadata, stage1/kit.js (matte char and ember hue), stage1/huts.js (baked-path smoke/glow only), notes/evidence/progress. Stage2's legacy implementation compares byte-equivalent toHEAD after newline normalization and removing the existing opt-in line. Production build, syntax, whitespace, release geometry/material checks, captures and perf all pass. No commit or server was started; all owned build/capture/perf/Blender processes exited.

## Wave C2 r10

Milestone 1 — read shared rules, C2 notes, all three r9 verdicts and viewed all screens, close/crops, blind panel and both concepts. Priority: composed worn track / ash-char drifts / dense varied verge clumps, grounded debris, darker foreground bounce; then smaller torn straw bundles, rooted shared flames and varied masonry. Baseline perf queued on existing5190; no server or shared VFX edits.

Milestone 2 — fresh baseline8.71/9.10ms,145/143calls,1.004/.979Mtris,OD2.85/2.97,0newprograms; CPU109/90ms on busy machine. First fast kit exports10meshes/1material/2textures; full huts26.9–29.5ktris. Six narrow thin overlapping courses with longer torn reeds replace padded four-course lobes; masonry blocks replace disc chimneys. Runtime: packed track/ash/char/clump field, denser varied foreground grass, physical drift gravel with baked contact AO, fallen thatch and edge props, darker near-bank bounce. Roof FirePool rooted:true, warm tint/core.27, opaque surface glow per anchor and smaller lower smoke plume. Roof-centre glow removed; spark count reduced. Kit and terrain marked prepassSafe (no vertex motion or discard). Preview views and perf queued; no visual acceptance claimed yet.

Milestone 3 — first game/all-screen/close capture viewed: RTX5070,0errors/warnings. Fine roof/fray and rooted fire improve; surface glow too broad/bright and chimney too block-regular, so reduce opaque glow and bevel/chip masonry. Sparse foreground upgraded to clumps; first preview belt55.17/58.27/51.87,main56.93 (<60). Preview perf8.43/8.71ms,152/153calls,1.440/1.432Mtris,OD2.54/2.66,0newprograms; CPU54/56ms still slightly over50. Trim grass blades/density and avoid boards spawning around newly added gravel. Add narrow cool ash reflection and small softly baked foreground wheel/stake silhouettes (stage-owned CanvasTextures, no fullscreen DOF), reduce distracting large ambient ember discs. Second fast kit queued; production JS build passes.

Milestone 4 — runtime preview2/Stage2/prepass A-B all clean onRTX5070 (0errors/warnings). Prepass on/off frozen frame exactly identical (max/meanAbs0). Stage2 legacy hut source unchanged after newline normalization. Foreground props projected outside the narrower near-camera frustum; moved to correct near-plane corner positions. Second fast kit now complete/valid after4minsharedqueue;25.8–29.45ktris/fullhut, bevelled chipped chimney. Preview2 used first geometry; preview3 verifies final candidate before the ONE release.

Milestone 5 — preview3 all screens and close viewed/accepted for release: small softly blurred props now land at x79/x1546,y828 in opening frame, below combat. Root glow reduced, smoke attached, masonry chipped. Candidate perf8.33/8.71ms,153/155calls,1.408Mtris,OD2.52/2.59,p955,passPx7.69,CPU45/47ms,0newprograms,12cleansamples each. Release stones capped750tris (preview650) to retain margin below1.5M including prepass; full huts unchanged. ONE release follows. Concurrent orchestrator commit96d37ae2 captured some in-progress source/preview assets; notified coordinator, no commit by this agent.

Milestone 6 — ONE release exported/validated: fast:false,C2-r10-torn-fine-thatch,10meshes/1material/2embeddedtextures,fullhuts25.8–29.45ktris,stones750tris. Production build passes1.97s;owned syntax/whitespace checks pass. Final all-screen/close,60frame melee,and12sample combat/cast perf launched with source-final.json hashes. No further source changes planned.

Milestone 7 — release views/melee clean and viewed,0errors/warnings,all3screens;belt54.86/57.85/51.69,melee57.06. Clip0freeze/flash/blank,12spikes;all12plusadjacent frames viewed and align with7hits (ticks543/598/613/647 groups) and shake. Release perf8.43/9.00ms,OD2.52/2.73 but tris1.487/1.506M: cast exceeds1.5M! CPU165/89ms also exceeds50. Do not treat this interim as final. Fix tiny gravel using80-triangle chips instead of750-triangle boulders (same material, no shadow casting) then recapture/rebenchmark; no second release bake.

Milestone 8 — gravel LOD fixed triangle gate:1.209/1.210M,8.24/8.52ms,159/161calls,OD2.52/2.59,0newprograms,12clean each;cast CPU70ms remains. Refreshed views/melee0errors;clip same12hit/shake spikes,0freeze/flash/blank. Final image review caught new chip UV sampling the char quadrant: glTF flips Blender V. Corrected to runtime stone quadrant V.25; final verified-* captures/perf supersede gravel-* evidence. Concurrent AI parse error resolved by owner; production build1.44s passes.

### r10 final handoff — supersedes all intermediate evidence above

**Review only** `progress/shots/lookdev-stage1/c2r10/final/verified-views`, `verified-melee`, and `verified-perf`; [pack.json](../../progress/shots/lookdev-stage1/c2r10/final/pack.json) indexes fourteen paths and four clean capture reports. Earlier `final/views`, `melee`, `perf`, and `gravel-*` folders are diagnostic iterations (triangle overrun, then the corrected gravel UV). One release bake only; metadata is `fast:false`, revision `C2-r10-torn-fine-thatch`.

#### Board gap → fixed implementation panel

![Board gaps to r10 implementation](../../progress/shots/lookdev-stage1/c2r10/final/board-gap-to-fixed.png)

[Standalone comparison](../../progress/shots/lookdev-stage1/c2r10/final/board-gap-to-fixed-standalone.html). This is implementation evidence, not a claimed board PASS.

| r9 board gap | r10 change and verification |
|---|---|
| Empty bright foreground; one dirt material | A common spatial field composes packed ruts, cool ash drifts, scorched islands and dense grass clumps with varied height/tint. Smaller warm pools near huts remain; near-verge wash reduced. All three game-camera screens inspected. |
| Sparse identical tufts / pale flat pebble decals | Fewer pale texture stamps; physical clustered gravel with baked contact occlusion, fallen straw and char fragments. Sub-18cm stones use 80-triangle chips; larger stones retain the 750-triangle sculpt. Grass has five blades per tuft and varied 22–72cm authored heights. |
| Missing foreground framing | Six small world-space wheel/stake silhouettes, composed as one or two near the bottom corners per screen. Softness is baked in stage-owned CanvasTextures; no fullscreen DOF and no reference pixels shipped. |
| Oversized rounded roof pads | Six courses of 24–48cm irregular thin overlapping sheaves, skewed fibre direction, broken extended reed tips and fragmented carbon transitions. Full huts 25,800–29,449 triangles, one shared opaque material. |
| Pale detached roof flames / glow discs | Public `FirePool.emit({rooted:true})`, warmer tint/core .27 and centres lowered .08m. Small opaque surface-emission weights around actual burnt-edge anchors, a smaller smoke plume rooted at each hole, roof-centre glow removed; fewer/smaller ambient ember discs. Shared VFX files untouched. |
| Repeated foundation stones / disc chimney / hoop | Foundation size/height/offset and ash/crown tint vary; chimney courses use chipped bevelled blocks. Isolated tipped barrel/hoop removed from screen2. |
| GPU/triangle headroom | Only immutable, non-discarding kit/terrain materials opt into the existing depth pre-pass. Frozen on/off comparison: mean/max pixel difference0,16eligible/12drawn in the checked frame. Tiny-gravel LOD fixes the interim1.506M overrun. |

Final measurements, High1920×1080, twelve clean GPU samples per phase:

| Measure | Combat | Cast |
|---|---:|---:|
| GPU estimate, approximately1650Ti |8.24ms|9.00ms|
| Draw calls |159|161|
| Triangles |1,209,315|1,209,681|
| Pass pixels |7.69|7.69|
| Overdraw mean / p95 |2.52 /5|2.59 /5|
| New gameplay programs |0|0|
| Estimated VRAM |345MB|347MB|
| CPU maximum, laptop-normalized |41.0ms|67.6ms|

GPU, draws, triangles, pass-pixel, mean/p95 overdraw and gameplay-program gates pass. **Cast CPU67.6ms remains above50ms; allocation was not sampled.** Concurrent actor, AI, UI and render work prevents isolated speedup attribution. The initial fresh baseline was8.71/9.10ms with1.004/.979Mtris; the pre-pass counts additional depth geometry, while reducing shaded overdraw. No overall performance PASS claim.

Final1600×900 belt rectangle means: screen1 **54.87**, screen2 **57.85**, screen3 **51.69**, main **56.43**, melee **57.03**, all below60. Bottom125px means31.62/39.03/30.60; full lower250px means37.15/43.12/36.04. These image rectangles include characters/effects; this is not a new per-actor WCAG audit or a semantic ground mask.

Final verified melee:60frames×33ms,1.95s,7hits,6attack starts,0magic-active frames. Clipcheck **0freeze/0flash/0blank**,12change spikes at1,29–31,37–40,54–57. All flagged frames plus adjacent context were viewed in `verified-melee/spike-review.png`; hit ticks543,598,613,647 and the associated camera shake align with those groups. No stage-geometry pop observed.

All-screen, close, melee, Stage2 regression and prepass A/B captures useRTX5070 and report0page/console/game errors/warnings. All3screen indices verified; linked-program audits clean. Stage2's legacy hut branch is unchanged after newline normalization. Final production build, owned syntax/whitespace, finite geometry/material/ember checks and pack validation pass. A concurrent CrowdDirector parse error briefly blocked a build and was fixed by its owner; no AI files were edited here.

`source-final-verified.json` hashes owned source/assets and shared render/fire dependencies; **zero drift** across the final verified captures/perf. The orchestrator acknowledged that commit96d37ae2 captured some in-progress r10 files; this final release/pack supersedes that intermediate state. This agent made **no commits**, started no server, and all owned capture/perf/Blender/build processes exited (`activeOwnedTools:[]` in the pack).

Remaining visual limits: roofs/foundations are still stylised and coarser than the concept at close range; the small defocused foreground silhouettes are an inexpensive local approximation; modern-reference parity is unproven and awaits the independent board. References used: `docs/refs/c2/world/ashen_wilds.png`, `docs/refs/c2/world/burnt_hut.png`, and `refs/modern/trine5_dusk-fires.jpg`. No new references requested. **DONE → critic iter10.**

## Wave C2 r11

Milestone 1 — read rules, r9/r10 notes/verdicts and new burnt_thatch_closeup reference; inspected all three board screens and roof/stone/foreground crops. Board pack hut path is stale: actual close is stage1/hut-close.png. Replacing roof technique with eight alpha-tested straw-card courses over dark cut core, baked fractured/mossy fieldstones, distinct tuft variants and lane-edge gravel. Shared VFX r4 owns emitter refinement; coordinated additive straw attachment. Progress building11; existing5190 is healthy; no server started.

Milestone 2 — fast preview exported15meshes/2materials/4textures,190419totaltris; per-mesh finite/colour/ember checks and prop validator pass. First all-screen+close capture RTX5070,0page/console/warnings. Layered alpha straw reads at game camera, frayed eave visible; refining too-continuous ember outline and too-dense stone fracture network. Three optional distinct grass forms, mineral gravel tint and sparse screen2/3lane chips added. Preview perf pending. No shared VFX library edits.

Milestone 3 — preview3 topology reduces alpha meshes from9–10ktris to3.7–4.0ktris/hut. Viewed all screens and close: layers/fringe retained, fractured stones rounded and rotated. Material audit:5straw meshes,alphaTest.45,transparent:false,depthWrite:true,normalMap present,prepassSafe:false. Direct per-asset validator passes. Preview2 belt55.35/57.44/51.31 remains below60. First perf9.86/9.96ms,OD2.59/2.66,1.36/1.32Mtris; shared VFX reported9.58msS1 on their simultaneous snapshot too, so no isolated attribution. ONE release bake now; final perf pending.

Milestone 4 — ONE release done fast:false,141528triangles across15meshes (5straw meshes3.7–4.0ktris,7hutcores,3stones750tris),2materials/4embeddedtextures. Straw GLB explicitly MASK.45;63.07%texel coverage,36.93%zero alpha;normal map present. Release per-mesh/prop/texture validation and production build pass. Final initial views/melee/Stage2 all RTX5070,0page/console/warnings; hashes show0source drift. Final perf9.86/9.86ms,182/192calls,1.338/1.283Mtris,OD2.59/2.67,p955/6,passPx7.69,0newprograms,12clean samples each. GPU under global12ms but ABOVE brief8.24/9.00 reference; CPU94/71ms exceeds50,allocation not sampled. No overallPASS. Melee60x33ms:one heavy Gorrim back_attack KO tick483,0magicframes;clipcheck0freeze/flash/blank,6spikes frames1–6 reviewed with adjacent0/7,correspond to that heavyhit/CA/shake;no roofgeometry pop seen. Final all-screen evidence pose cleanup capture pending, then pack/critic.

### r11 final handoff

Review **progress/shots/lookdev-stage1/c2r11/final/pack.json**: all three game screens in `verified-views`, matching hut close, exact-framing nearest-neighbour2x roof/stone/foreground crops, new reference beside r10/r11 in `board-gap-to-fixed.png` and standalone HTML, and60frame melee clip/sheet. Initial `final/views` is superseded only for evidence framing/pose reset. No source changes between final captures; all11tracked source/asset hashes unchanged.

- Eight overlapping alpha straw courses on each pitch, individual curved stalk RGBA/normal authored in numpy inside Blender, weathered grey/tan fibres, frayed tips; opaque recessed core. Runtime and GLB use MASK.45, depth-write, no blend. Straw is excluded from opaque generic prepass; casts alpha-tested shadows. Existing non-discarding core material remains prepass-safe.
- Cut-contour charcoal, thin fragmented ember ribbon and sparse curled singed stems; exposed rafters/purlins darkened. Shared rooted emitter and r4 clustered fire/smoke integration preserved. Small warm surface weights follow the same local edge anchors. No sharedVFX source edits.
- Blender-baked fracture network/recess moss and normals, smooth fieldstone normals, rotated varied shapes, lower contact darkening/top soot; gravel gets five mineral tints and sparse later-screen lane chips. Ground contact occlusion still derives from actual stone placements. Three opt-in grass forms (fan/upright/bent); other stages retain their existing forms.
- Release141528totalkittris/15meshes/2materials/4textures,10.25MB. One release bake, three fast previews. Production build, syntax, owned diff whitespace, per-mesh finite/ember/colour, prop GLB and texture-alpha checks pass. An initial generic GLB validation mistakenly used the tool's default character schema; the correct prop validation and kit-specific checks supersede that inapplicable result.
- FinalHigh1080p: combat/cast9.86/9.86ms≈1650Ti,182/192calls,1337773/1283259triangles,OD2.59/2.67,p955/6,passPx7.69,0newprograms,12clean samples. **Above brief8.24/9.00timing; CPU94/70.9ms exceeds50; allocation unmeasured.** Global12ms,1.5Mtriangles,meanOD3 gates met; no overall performancePASS or isolated improvement claim.
- Verified all-screen/close,melee,Stage2 reports RTX5070 and0page/console/game errors/warnings. Straw audit5meshes withnormalMaps/MASK/depthWrite/prepassSafe:false; linked shaders clean. Belt rectangular means53.01/52.21/50.40 below60 (includes actors/effects, not semantic ground mask).
- Clip60×33ms/1.95s:0freeze/flash/blank;6spikes frames1–6 correspond to Gorrim heavy back_attack KO tick483 and CA/shake, viewed with0/7adjacent. Zero magic-active frames. Real bots, no posed animation changes in melee.

Remaining limits: regular course rhythm in places; some ember contour segments visibly straight at2x; moss hue subdued by warm fog; visual parity awaits board. Hero screen2/3 poses still appear airborne despite idle/Y0 even after action reset; routed to Heroes/Animation, untouched here. Game views use screen selection/god/repositioned heroes; hut framing exactly matches r10. All owned tools exited; no server/commit. **Ready → critic iter11.**

## Wave C2 r12

Milestone 1 — read r12/shared brief, design/API/perf/ownership, r10/r11 notes, all three r11 verdicts and inspected reference + full game/close/crops. Preserve alpha straw. Fix physical carbon/ember band and charred inner structure, replace rounded footing with split fieldstone, disrupt ground rut/stamp repetition. Fresh perf-before running on5190, no server started. Exact rim anchors will replace interpolation across holes; shared fire remains owned by VFX.

Milestone 2 — fresh before9.67/9.86ms,182/192calls,1.338/1.283Mtris,CPU105/47ms. First preview split wedge/slab/block stones140tris each and lower roof/foundation mesh cost; alpha courses retained, burnt rafter gaps/inner braces added. First viewed ember bed too flat/bright: reduced continuous emission and added charcoal-separated stalk pockets; stone face-axis UVs fix top-plane stretching. Second fast build queued. Shadow A/B9.77/9.77ms,ratio.997CI[.983,1.022], so duplicate alpha shadows are NOT the main regression;3draws/38ktris saved but no timing claim (minor ground edits occurred during dev loads). Private production snapshot cost-split + CPU profile running.

Milestone 3 — stable private-build split identifies terrain22.7%GPU vs eachhut1–3%,grass1–3%,shadowpass2.8%. CPU no-GPU profile111msmax is native GL upload/submission dominated (uniform3f244ms,uniformMatrix4fv220ms/1186msbusy), not stage update. Routed to Performance. Testing stage-only diffuse soil with identical procedural pigment/relief/firelight and same-frame PBR control; first capture0errors. Soil AB aborted after base GPU identity returnednull on heavily memory-pressured machine; no timing accepted. Owned benchmark887336 and its descendants stopped; doctor reportsRTX5070/timershealthy,0orphans. SecondfastBlender queued>10min behind two other teams, no slot bypass.

Milestone 4 — preview2 viewed at all3screens + r11 hut close,RTX5070/0errors. Wide dim combustion bed now has individual hot stalk pockets/curled tips and charred broken rafters;3splitstone profiles with corrected face UVs; ground bands broken/angular gravel. Reduced stage-owned broad roof halo(.18→.045) and removed rooftop glow discs so black carbon is not veiled by brown wash; warm spill remains on material. Flame roots now use exact baked band points and atlas-root vertical alignment;1narrow shared smoke column/roof. ONE release launched after2fast previews.

Milestone 5 — ONE release134126kittris/15meshes/2materials/4textures,fast:false;prop/finite/char/alpha/build/CRLF-aware diff checks pass. Opaque cores retain shadows;alpha straw no redundant shadow pass. Stage-local diffuse lighting retains baked normals for porous village/soil;local ground-noise trilinear clone and soil map anisotropy1 recover filtering cost. FinalprivatebuildHigh1080p16clean samples: **9.00combat/8.91cast ms≈1650Ti** (freshbefore9.67/9.86),179/189calls,1.226/1.067Mtris,OD2.50/2.57,p955/6,passPx7.69,0newprograms. Target≤9met on this snapshot;CPU103/27ms still combat>50,allocationunsampled. No isolated whole-change speedup claim: sharedfire/actors changed concurrently. Dynamic material-swap soil control invalid (missing texture draw); rejected. Fresh-loadPBRcontrol clean/viewed, diffuse path preserves dry-earth read; no pixel-equivalence claim. SharedfireLib.js drift detected;ownedsource unchanged since final hash. Finalmotion/Stage2/latest-filter stills pending.


### r12 final handoff

Canonical evidence: **progress/shots/lookdev-stage1/c2r12/final/pack.json**. Use `release-views` (all3screens + r11-matched hut close), exact-coordinate2x roof/stone/ground crops, `board-gap-to-fixed.png`/self-containedHTML, `verified-melee`, and `verified-perf`. Earlier preview/final views and the invalid dynamic PBR-swap control are superseded.

- Preserved eight alpha-tested straw courses. The cut has a wide physical charcoal bed with smaller ember stalk pockets, curled singed ends and actual vertex-char on adjacent cards. Weathered grey courses and soot streaks vary across the roof. Broken black rafters have separate glowing end-grain; recessed diagonal structure adds depth inside. Reduced the broad brown air-glow and removed roof glow discs; material spill remains.
- Blender footing now uses three genuinely different angular forms (wedge, bedding slab, upright block),140tris each; uneven sunk sizes, bridging slabs, chips/gaps, hard split-face normals, face-axis UVs, mineral bake and low moss/contact/upward soot vertex bake. The old painted crack network and rounded-loaf source are gone. Ground ruts are interrupted, pebble stamps angular/varied, and five later-screen margin clusters vary scale, burial and mineral colour; centre remains clear.
- Six exact ember-band emitter points/intact roof, three/gutted; removed cross-hole anchor interpolation, matched atlas root offset, one narrower smoke column per roof through FirePool. Shared VFX files untouched by this agent.
- Performance: baseline9.67/9.86→final **9.00/8.91ms≈1650Ti** combat/cast,High1080p,16clean samples each.179/189calls,1,226,153/1,066,815tris,OD2.50/2.57,p955/6,passPx7.69,0newprograms. Target≤9 met on measured snapshot. Alpha-shadow removal saved3draws but A/B timing≈1.0; terrain was22.7%GPU. Stage-local diffuse porous materials and trilinear soil/noise filtering recover cost while preserving normal maps/relief/firelight. **CPUcombat102.9ms still>50;cast26.6ms;allocationunsampled. No overall performancePASS.** Native GL uniform/submission dominates CPU profile; findings routed to Performance. Shared actors/fire changed during work, so total before/after is not isolated attribution.
- ONErelease134126kittris/15meshes/2materials/4embeddedtextures,fast:false. Production builds, finite/char/ember/prop GLB, MASK.45/depthWrite/normalMap audit, syntax and CRLF-aware whitespace checks pass. Stage2 legacy hut branch byte-identical after newline normalization; Stage2 capture clean. All three canonical reportsRTX5070/0page/console/game errors/warnings. Belt luma rectangles remain below60; see final/luma.json (includes actors/effects, not semantic floor mask).
- Final60×33ms melee: five hits at423/435/447/462/532; clipcheck0freeze/0flash/0blank,10change spikes. All flagged/adjacent19frames viewed in spike-review.png; changes align with hit effects/camera shake, no observed environment pop. Real bots/pots0; no pose manipulation in motion evidence.

Limits: thick ember edge remains stylised/faceted at close range; moss is subtle in dusk; independent board verdict pending. Existing hero idle/Y0 pose anomaly persists in screen-selection stills (r11 routed to Heroes/Animation). SharedfireLib.js drift is recorded separately in source hashes; owned source/assets have0drift after source-verified.json. Two stalled owned browser trees were stopped during shared-memory pressure; all final owned capture/perf/Blender processes exited, no server started, no commit by this agent. **Ready → critic iter12.**

## Wave C2 r13

Milestone 1 — read r13/shared brief, design/API/perf/ownership, r11/r12 notes, all three r12 verdicts and reference + release close/crops (board images are absent in its directory). Fresh private-build baseline running on5190. Removing all separate edge strips/spikes; the straw cards own the burn, frayed breaks and hot tips. Taller seated split footing, distinct roof loss and clustered foreground follow. No server or shared VFX edits.

Milestone 2 — baseline High1080p12clean:8.91combat/8.81castms,179/189calls,0programs; CPU140/64ms remains shared-load limitation. Preview1 all3screens/close RTX5070/0errors; border removed, straw retains hue, tall seated stones and varied damage read. Refining overly dotted ember pockets to thin reed fissures, darkening broad rear-pitch bounce; preview2 includes actual selected-to-active carved-stone normal/AO bake. Kit106k vs134k prior; no separate rim/spike geometry.

Milestone 3 — previews3/4 all-screen + close:RTX5070/0errors, material fissures replace dotted glow; subpixel crack filtering, darker rear rafters, pigment-modulated interior bounce. Mixed tall footings now have carved normal/cavity AO, seated posts and ground AO at post stations; repeated oval road stamps removed; bottom-corner plank/reed/ceramic clusters. Preview3combat8.91ms12clean/181calls/1.162Mtris/OD2.49p955/0programs,CPU84ms remains. Prop validator106321tris/15meshes/2materials/4textures passes. ONE release next; higher2k atlas and32sample AO.

Milestone 4 — ONE release complete:106321tris,18.08MB,2k surface/normal atlases +1k×512straw maps; carved stone selected-to-active normal and32sample cavityAO. Release/finite/alpha/prop/build checks pass. Final image review traced remaining self-lit red rods to legacy brace ember weights; decoder now only permits opaque incandescence on warm fracture pigment, preserving all straw heat. Initial final/views loaded the preceding JS and moved to pre-fracture-views; fresh verified capture checks0coolGlowingVertices. Stage2legacycode byte-identical and captureRTX5070/0errors. Final16sampleperf/melee queued.

### r13 final handoff

Canonical evidence: **progress/shots/lookdev-stage1/c2r13/final/pack.json**. Use `final/views` (all three screens and the exact r12 hut close), `crop-game-roof-2x.png`, matched roof/stone/ground2x crops, `board-gap-to-fixed.png` and its self-contained HTML, `final/melee`, and `final/perf`. `pre-fracture-views` is superseded: it loaded JS before the final opaque-emission filter.

- Deleted the complete separate carbon/ember edge strip and spike/beam construction from the straw generator. Each card clips to a locally perturbed burn boundary; a few alpha-card sheaves droop into the hole. No replacement tube, ribbon, cap or outline mesh. Card pigment burns through a noise-broken 2–3-course char region; proximity in COLOR_0 alpha drives separated hot tips/fissures in the straw shader. Shared time uniform supplies cheap flicker; derivative filtering averages subpixel cracks.
- Charred rafters have irregular fractured ends and small incandescent end-grain faces. Opaque ember decoding rejects the legacy cool-pigment brace glow (verified **0 coolGlowingVertices**); shafts receive light rather than self-emitting as red sticks. Recessed rear pitch, inner ribs, pigment-modulated warm bounce and per-aperture FirePool smoke supply depth. Roof/village incident fire saturation is bounded locally; actor lights and shared VFX source unchanged.
- Seed7 has a fallen/sagging pitch, missing rear roof mass and exposed frame; seed11 has two separated apertures and two smoke columns; other apertures differ in scale/shape/eave loss; existing fully gutted frames retained. All seven hut metadata entries describe their damage type and smoke anchors.
- Foundation stones include taller-than-wide blocks, split planes, lighter break faces, spaced slabs and sunk footing under every post. Selected-to-active carved relief bakes normal and Cycles cavity AO into the stone quadrant (release2048² shared atlases,1024px stone quadrant,32AO samples). Low moss/top soot and baked vertex contact remain; ground contact follows the actual post stations. Post bottoms penetrate the footing tops.
- Removed all broad heel/toe oval road stamps; fine soil UVs warp through a nonrepeating world field, broad contrast is quieter, ash and broken compacted tracks retained. Added six low near-corner wreckage clusters of flat boards, reed fans and thick curved pot shards; wood uses the existing merged draw, ceramics one additional merged draw. Combat lane remains clear.

ONE release bake, **106321 kit triangles** (r12:134126),15meshes,2materials,4textures,18.08MB; straw remains strict MASK.45/depthWrite,normal-mapped,not transparent. No extra shadow pass for straw. Release/finite/colour/texture/prop validation, production build, JS/Python syntax and owned whitespace checks pass. Stage2 legacy hut branch byte-identical; its capture is clean.

High1920×1080 perfbench: **before8.91combat/8.81cast → final8.52/8.71ms≈1650Ti**,16clean samples per final phase. Final181/191calls,1010826/1003964triangles,OD2.45/2.55,p955/6,passPx7.69,0newprograms. **Combat≤9ms brief gate met. CPUmax115/91ms remains above50; allocation unsampled; no overallperfPASS.** Other teams changed actor assets during the round, so these are measured snapshots, not an isolated total-speedup claim. One aborted final perf attempt exited130 before measurements and was retried; only final/perf is used.

All three final reports (views,melee,Stage2) RTX5070/0page errors/0console errors/0warnings. Frame/camera audit confirms screens0,1,2 and linked programs; roof geometry/material audit checks finite attributes and no glowing cool shafts. Lane rectangle means49.06/48.50/43.78 (below60; includes actors, not a semantic mask).

Melee60×33ms/1.95s:7hits,0magic events; clipcheck0freeze/0flash/0blank,10spikes. All10plus22adjacent/context frames viewed in spike-review.png; hits at433,451,452,465,472,477,489 and associated CA/shake account for the changes; no stage geometry pop seen. Final tracked owned source/asset hashes and sharedfireLib hash show0drift.

Remaining limits: inner-roof bounce and low moss are subdued under dusk/fog; coarse course rhythm and framing remain stylised. The pre-existing hero idle/Y0 pose anomaly in screen-selection stills remains outside stage ownership; real-bot motion is unaffected by evidence posing. Independent quality verdict pending. Reference used: docs/refs/c2/world/burnt_thatch_closeup.png; no new refs requested.

All owned build/Blender/capture/perf processes exited. No server started, no commit made. **Ready → critic iter13.**

## Wave C2 r14

Milestone 1 — read complete r14/shared rules, r12/r13 notes and board verdicts. Viewed reference and r13 hole/ground/stone evidence. Targeting physical cavity depth and fire bounce, narrow non-pink char, non-stretched multi-scale ground, varied walls/doors and stone surfaces. Fresh before perf on5190; no shared fire library edits.

Milestone 2 — fresh baseline High1080p 12clean samples:7.37combat/8.91castms approximately1650Ti,167/170calls,0newprograms; CPUmax65/91ms. Ground uses fixed metric UVs, two oriented fine soil layers, stage-wide ash/scuff masks and quieter fire bounce; old shared stretched albedo replaced locally. Cavity bounce no longer attenuated by black char mask; larger charred timbers and textured rear underside, tight physical cut-card thickness, varied doors/plank walls and stone UVs authored. Fast Blender waiting through shared two-slot queue; preliminary capture running.

Milestone 3 — first rebuilt kit163088tris/15meshes; all-screen/closeRTX5070/0errors. Saw overlarge stripes in newly exposed rear-pitch atlas and corrected to real fine reed packing over dark wood backing; second fast preview running. Thicker broken rafters, open/plank versus half-door/wattle huts and denser verge are visible. Previewground/material combat7.18ms12clean/168calls/0programs; CPU81ms. Generic prop default30ktriangle cap is inappropriate for the aggregate15mesh kit; explicit180kaggregate/per-hut30k/alpha12k validation passes. Old opaque-char vertex-count assertion replaced by straw-char coverage because carbon is on cards, not featureless timber. No release yet.

Milestone 4 — second fast bake complete168447tris; shader/material preview3 has corrected belt means48.11/49.88/42.28 (<60),RTX5070/0errors. It loaded the preceding GLB while the second bake landed, so its cavity evidence is invalid (straw-count audit exposed old mesh/new metadata). Added strict mesh/metadata count matching; fresh nocache capture4 now reviews the actual second bake. No source edits during that capture.

Milestone 5 — actual second fast mesh verified in preview4:168447tris,0mixedasset mismatch,all3screens+closeRTX5070/0errors. Rear underside now uses real fine straw rather than the coarse striped trim; near fractured timbers separate from rear lattice and pitch. Final bounce adjusted toward amber to counter dusk-magenta. Ground belt remains controlled and varied plank/open versus wattle/half-door huts visible. Launching the ONE release bake; final fresh views/perf/melee follow.

Milestone 6 — release168447tris/23.51MB,15meshes,2materials/4maps,allasset/buildchecks pass. Initial releaseviews clean, belt47.60/49.67/42.00. Initialreleaseperf7.47combat/9.10castms16clean,169/172calls,1.193/1.236Mtris,OD2.01/2.93p954/7,0programs,CPU65.6/71.4ms. Reviewing full2x cavity still showed dusk-pink uniform rear fill; final shader-only adjustment raises amber green and gives the rear pitch a localized falloff around the aperture centre. No geometry/bake changes; refreshed views and final perf follow.


### r14 final handoff

Canonical evidence: **progress/shots/lookdev-stage1/c2r14/final/pack.json**. `final/views` is the clean, fully benchmarked release capture, with all3screens, matched hut close, native/2x ground crops, game-camera hole2x, roof/stone/verge crops and board-gap-to-fixed PNG/HTML. Later lighting experiments and failed verification attempts are explicitly excluded from the shipped stills.

- Cavity: larger6-sided fractured rafters/purlins, char/wood grain retained under vertex bounce; rear-pitch fine alpha reed packing above its dark backing, localized shared-pool interior haze, value separation between foreground timber and far structure. Narrowed straw char zone; each cut card has a2.5–4.3cm alpha-tested cross section. Sparse hot pockets use a higher spatial threshold and lower emission ceiling; hanging fragments do not self-light into a beaded ring. No separate rim tube/ribbon.
- Ground: stage-local replacement of the stretched shared albedo; fixed metric4.1m/3.17m rotated fine-grit layers,1024px packed relief/cracks/pebbles, unique2048x512stage mask for ash/char/scuffs, broken cart tracks and restrained fire pools. Denser/wider rooted verge tufts, additional lane chips, thicker planks, rough clay map and actual pottery shadow. Final belt rectangle means47.60/49.67/42.00 (<60); includes actors/effects, not a semantic ground mask or new WCAG audit.
- Hut variation: half/open/fallen doors, wattle versus plank walls, shifted stone-kind sequence, irregular courses. Stones have wider two-segment bevels and per-stone rotated/offset padded atlas UVs; contact darkening reduced. Stage2legacy hut function unchanged after newline normalization.
- TWO fast previews and ONE release.168447aggregate kit triangles,15meshes,2materials,4embedded maps,23.51MB;2048surface/normal atlas,1024x512straw. Per-hut<30k/per-straw<12k; aggregate prop validation180k passes, all finite/alpha/build/syntax checks pass. The generic30k whole-file prop default is inapplicable to this15-mesh library and its failed first invocation was superseded by explicit aggregate/per-mesh checks.
- High1080p16clean perf: before7.37combat/8.91cast -> release7.47/9.10ms approximately1650Ti.169/172draws,1.193/1.236Mtris,OD2.01/2.93,p954/7,passPx7.69,0gameplayprogramcompiles. Combat<=9ms meets brief. CPU65.6/71.4ms remains>50; allocationunsampled; no overall performancePASS. Source was edited back to these measured release lighting values after later colour-only trials could not be fully reverified.
- Main release views and Stage2 reports: RTX5070,0page/console/game errors/warnings. Clean melee60x33ms/1.95s:2hit events,0magic,clipcheck0freeze/0flash/0blank,2spikes18/19. Contact sheet and frames18/30 reviewed; Gorrim heavy back_attack impact/shake accounts for spikes; no observed environment geometry pop. **Motion disclosure:** this clip uses the brighter amber-bounce experiment, with the same release geometry/ground/cuts/emitters. It is a geometry/motion check, not an exact final-lighting match.
- The shared machine saturated8GBswap and queued/stalled tools for a prolonged period. Final-refresh perf timed out240s; still retry timed out300s with invalid-program warnings; those runs are rejected. Stopped only owned superseded benchmark and queued motion processes. Sanctioned doctor cleanup touched no live tools; no server started, no commits or forbidden git operations. No active owned capture/perf/Blender process remains in the handoff audit.

Remaining: cavity still inherits dusk pink/red and course regularity; modern-reference parity and complete board-gap closure are unproven. Motion lighting mismatch and CPU limit are explicit above. Before/after snapshots include concurrent actor/fire/render changes. References used: burnt_thatch_closeup.png, ashen_wilds.png, burnt_hut.png (all reference-only). Ready for independent critic iter14; not a PASS claim.

## Wave C2 r15

Milestone 1 — read round/common/item rules, r13/r14 notes, all three r14 verdicts and all required board images + three world references. Baseline source/assets and private production build saved under c2r15 before edits. Main issue: broad fire-bounce term overwhelms the ground pigment mask, while cavity rear-pitch bounce is nearly uniform. Targeting joined material/illumination variation with readable rut shoulders, irregular recessed reed remnants and hut-specific collapse outlines. Shared fire library and other stages untouched.

Milestone 2 — before High1080p 12 clean samples: combat7.47/cast9.00ms approximately1650Ti,169/172calls,0newprograms; raw CPUmax92.9/71.5ms (normalized62/54ms). Fast kit rebuilt with uneven rectangular/triangular roof loss, sagged courses, discrete recessed reed remnants, warm stone pigment and varied fractured timber faces. Ground now carries distinct dry/mud/ash/char islands through both pigment and bounce, wider ruts with raised shaded shoulders; boards thickened in existing merged shadow draw. Fast mesh/alpha/finite/variation validation passes; awaiting first visual capture.

Milestone 3 — preview1 caught a mesh/metadata mismatch (old GLB loaded while bake completed); rejected as cavity evidence. Preview2 is clean RTX5070/0errors and verifies the new mesh. Visual review found over-dark cavities and excessive course gaps; second fast revision restores overlap and restrained variegated interior bounce. Sharpened the soil zone boundaries with decimetre clod data; no extra texture samples. Initial ground histogram spread improved but some patches looked airbrushed, hence this refinement. Matching the board's 4s settling + hero separation on later screens for final comparisons. Independent fire/hero changes are visible and will be disclosed.

Milestone 4 — preview3 RTX5070/0page-console errors: real second fast kit verified; course overlap restored, dark cavity contains distinct timber/reed planes, warm mineral stones, rougher char/ash islands and continuous rutted lane. Preview A/B12clean: combat7.57vs7.47ms (1.007,95%CI1.000–1.028),cast9.38vs9.10 (1.045,1.040–1.050);0newprograms. Shared fire/earth/hero changes affect totals (cast triangles1.36Mvs1.23M); CPUrawmax111.5/30.4 vs59.8/470.7 shows contention, no CPU pass claimed. Final same-code stage-only A/B will isolate shader/content cost from concurrent shared changes. One release next.

Milestone 5 — ONE release completed:169403kit triangles (+956vsr14, +0.57%),15meshes,2materials,4embeddedtextures,24.70MB;2048surface/normal atlases and1024x512straw. All finite/colour/alpha/per-mesh checks and explicit180kaggregate prop validation pass. (The earlier triangle reduction referred to first fast mesh168332; overlapping-course refinement produces final169403.) Owned source hashes unchanged. Final stills and isolated four-phase A/B queued; controls use identical shared source plus pinned r14 kit bytes, no shared source swap or git operation.

Milestone 6 — final/views verified exact release metadata/mesh counts and all three screens+hut close on RTX5070:0page/console errors,0warnings,0GPUevents,0striped/black readbacks. Lane y500–750 display-luma sigma r14→r15:23.88→29.14 /21.47→26.85 /20.58→27.12 (+22.0/+25.0/+31.7%); P95–P05:83.23→88.27 /74.05→85.62 /69.09→80.09. Sixteen sampled200x200 patches/screen:minimum pairwiseRMSE21.99/22.84/26.01, no duplicates. Fixed cavity/exterior boxes:linear-luma ratio2.704→.412; display-luma ratio1.686→.531. Approximate30–40%linear target nearly met; display brightness is higher, smoke/directfire included. Report uses fixed rectangles, not semantic surface masks or exhaustive every-patch proof. Final motion/perf pending.

Milestone 7 — isolated High1080p A/B16clean samples/phase, exact same shared source snapshot: reveal7.57vs7.57ms,combat8.04vs8.04,cast7.76vs7.76,boss8.43vs8.43 approximately1650Ti. Ratios reveal1.005[.993,1.007],combat1.003[.999,1.015],cast1.003[.990,1.012],boss1.001[.996,1.013]. All0newprograms; passPx7.69; candidatecalls143/146/156/151;ODmean2.25/2.35/2.41/2.57,p955/5/5/6. The four-phase sequence differs from earlier combat/cast-only snapshots; do not equate absolute numbers across sequences. Candidate rawCPUmax25.1/66.9/19.0/49.2ms vscontrol133.1/60.8/219.2/41.2; normalized24.2/52.0/16.6/39.4 vs124.2/53.2/186.0/36.1. Combat normalizedmaxdidnotgrow, but rawcombat+6.1ms and boss+8.0ms: strict raw-max/no-hitch gate is NOT claimed. CPU>50 remains; allocations unsampled. All introduced work is stage-load/static material/geometry (no new per-frame JS). Other public actor/effect assets are shared between targets; source-controlled A/B details in isolated-ab.json.

Motion verification caught two bot magic casts in the first recording (valid release geometry/shaders, no game/console errors). Rejected that sequence as melee evidence; retained at rejected-magic-motion. Retrying with the established botmagic=0&pots=0 switches so spells cannot hide the lane. No source or asset edits.

### r15 final handoff

Canonical evidence: **progress/shots/lookdev-stage1/c2r15/final/pack.json**. All three game screens, fixed hut close, exact requested cavity/game-hole/native-ground/crop-sheet views, r14-vs-r15 ground panel+histogram JSON, meleeMP4+clipcheck+review and isolated four-phase perf are present. Final stills and motion use the same release geometry and owned source; source hash audit shows no drift. Initial stale-mesh preview and spell-contaminated motion are excluded.

Ground: unique stage-space dry/mud/ash/char masks affect both pigment and reflected fire; decimetre clods break patch borders, two wandering ruts have shaded raised shoulders, hut-position scorch fields and irregular inward verge clumps. Existing merged planks now have12–14cm thickness and cast/receive their existing contact shadows. Two metric fine textures remain filtered; removed two redundant shader lookups, no extra terrain draw/pass/material.

Cavity: rear continuous bright reed lattice replaced by discrete recessed remnants and dark graded wood; per-bay reed values/depth vary, floor-fire bounce falls with height and across bays. Existing fractured six-sided rafters use varied charred faces. No new lights or effects; fire anchors still derive from actual cut edges and use the shared FirePool API. Roof cuts differ per hut (angular collapse, skewed slit, open side/pitch loss); overlapping courses vary height, length, offset and sag without the preview's course gaps. Stones now have warm mineral albedo, stronger coarse breakup and narrower bevels for sharper edge planes. Stage2's procedural hut/shared helpers untouched.

TWO fast bakes, ONE release;169403tris,15meshes,2materials,4maps,24.70MB. JS/Python syntax, production builds, whitespace (CRLF-aware), finite/alpha/per-mesh/aggregate prop checks pass. GPU combat8.04ms≤9 and all testedS1phases≤8.43ms≤12;0newgameplayprograms; isolatedA/B ratios1.001–1.005. CPU and allocation caveats remain as above: no overall performancePASS or strict raw-max non-growth claim.

Final melee60×33ms/1.95s:1heavy hit,0magic. RTX5070/0page-console errors/0warnings/0GPUevents/0striped-blackframes. Clipcheck0freeze/3spike/0flash/0blank; reviewed frames38–43 plus whole contact sheet. Spikes40–42 coincide with Brann back_attack at tick500,hitstop7 and camera shake; no environment pop observed. Review at melee/review.json and spike-review.png.

Remaining limits: cavity41.2%linear/53.1%display at fixed sample versus requested~30–40%; smoke/directfire make a strict universal brightness ratio impossible to establish from these rectangles. Some char islands reach near black and stone planes remain stylized. Histogram and16patch/screen uniqueness are image probes, not semantic ground masks or exhaustive proof for all rectangles. Independent modern-reference parity verdict pending. Concurrent shared fire/hero changes appear in r14-vs-r15 imagery; isolated perf holds shared SOURCE constant and pins the old kit, while other public assets are common. References used: ashen_wilds.png,burnt_hut.png,burnt_thatch_closeup.png; no new refs needed.

All owned Blender/capture/perf/doctor processes exited; final ps audit recorded. No server started, no commit or destructive git operation. **Ready → critic iter15.**

## Wave C2 r16

Milestone 1 — read round15 rules, iter16 brief, prior notes/verdicts and all listed evidence/reference images. Saved owned baseline source and kit bytes under c2r16/before. Replacing the disconnected shader zones with an offline authored metric lane bake: paired sculpted ruts, compacted centre, ash caught at raised lips and object bases, directional foot traffic. Then chipped foundation stones, broken wattle and irregular straw lengths; shared fire API unchanged.

Milestone 2 — offline metric lane maps replace per-load mask generation and 3 shader samples with 2. First preview RTX5070/0page-console errors/0GPUevents; shows end-to-end paired ruts and ash grain, but too much pale background and clamped-map streaking beyond the bake. Corrected: narrower physical windrows, lee deposits around named props, neutral outside-bake soil. Fast kit108437triangles (vs169403r15), selective chipped edges/sloped crowns, bowed beams/broken wattle, varied thicker straw and dark char. Browser warning: Windows reset-query failed; WebGL/readback checks clean. Followup preview queued.

Milestone 3 — preview2 (RTX5070,0page/console errors,0GPUevents/striped/black) verifies distant texture clamping fixed and ash confined to windrows/object bases. All three screens have both shaded ruts from edge to edge. Native +2x review found smooth mud centres: authoring shallow angular clay peds/seams into the existing two maps (no shader cost). Static barrel shells are separate curved3cm staves, split crate lids/braces in the existing wood draw. ONE final Blender release started after the single fast build; geometry unchanged from verified preview.

Milestone 4 — ONE release completed108437triangles/20.09MB/15meshes/2materials/4maps; all finite/alpha/material/metadata checks and180k prop validator PASS. Lane maps13.5MB disk (2×4096×1024,42.67texels/m); dry peds now encoded in both pigment and height-derived normals. Preview A/B12clean: combat8.14vs8.62ms (ratio.946,CI.842–.961); cast8.24vs9.10 (.902,.879–.908),0newprograms. Preview rawCPUmax130.1/56.7vs129.1/208.8ms; CPU gate remains open. Frozen final shared-source A/B and release views queued; current release hashes saved. No per-frame JS or new shader samples/draws from the lane.

Milestone 5 — final/views exact release verified (metadatafast=false,15mesh counts match,allshaderlinks valid); six1600×900 views on RTX5070:0page/console errors,0warnings,0GPUevents,0striped/blackframes. End-to-end tracks, separate ash grain/soil clods, split barrel rims/lids and sloped chipped stone crowns verified. Added foundation/prop close cameras. Comparison and native/2x crops at final/crops and r15-vs-r16-ground.png. Close-up stones remain strongly faceted/coarse; independent quality verdict pending. Still-only heroes receive invulnerability to avoid enemy hits moving their poses after the standard350ms settle; camera/framing otherwise matches r15. Shared fire-library atlas is being edited by its team, so fire shape differs between captures; no fire API edits by me.

Milestone 6 — isolated final High1080p A/B16clean eachphase: reveal7.18vs7.57 /combat8.04vs8.52 /cast8.14vs8.52 /boss8.81vs9.10ms≈1650Ti. Ratios .947[.940,.955],.946[.938,.951],.956[.947,.959],.959[.956,.964];0newprograms allphases; same142/176/171/157calls;7.69passPx. Triangles decrease269150/287285/287285/265910. RawCPUmax13.6/161.8/47.7/67.1ms vs60.3/150.6/244.2/69.4; normalizedmax10/103/35/48 vs41/98/190/50. Combatraw+11.2 andhistorical66.9 exceeded: strictCPU gate FAIL, not explained away by a GPU improvement. Trace big slices predominantly shared renderer/post and magic.render,level.update~0; request posted to Performance. No per-frameJS added by this implementation. Final melee verification pending.

Evidence correction — final screen2/3 visual review caught both heroes with legs held behind their teleported positions, despite grounded/idle state. The inherited capture scenario advances4s in ONE render after teleporting between screens; RigPost foot locks only approach the new position per render (35%), so the old world-space locks remained metres behind. Resetting only the capture fixture foot locks after teleports (no game/animation source change) and recapturing. First final/views moved to rejected-stale-foot-lock-views and excluded; perf/source/assets unchanged.

### r16 final handoff

Canonical evidence: **progress/shots/lookdev-stage1/c2r16/final/pack.json**. Three clean game screens, hut close, foundation/prop close cameras, native and 2x ground crops for every screen, roof/wall/stone crops, the native r15-vs-r16 ground panel, melee MP4 with clipcheck/review, and isolated four-phase perf are indexed. Corrected still fixture clears foot locks after screen teleports; the first set with stale IK targets is explicitly excluded. Final views and melee: RTX5070, zero page/console errors, warnings, GPU events, striped or black readbacks. Release source/asset hashes show no drift.

The method changed: `tools/author-stage1-lane.py` authors a unique 96x24m height/pigment field, baked at 42.67 texels/metre into two 4096x1024 maps (13.54MiB disk). Continuous 2.36m-gauge wheel ruts have 7.3cm heightfield depressions, shaded walls, wet sheen, raised ash lips and AO. Clay crust has angular clods/seams; boot heels and soles break ash to mud. Ash collects in narrow windrows and around named hut/stump/barrel/timber stations. Grain, soot and reed fragments are baked in metric space; no live colour-island masks. The terrain sheet and collision y=0 are unchanged; relief uses baked world normals/AO. Two local map lookups replace three, and per-load million-pixel soil-mask generation is removed. No new draw/material/light or per-frame JS.

The single fast kit and ONE release give 108437triangles (r15 169403; -36%), 20.09MB, 15meshes, 2materials, 4embeddedmaps. Selectively chipped/sloped stone crowns, narrowed fractured silhouettes and darker weathered tops replace blanket bevels; soot/moss vertex pigment remains. Thick curved staves with broken rims, split crate lids and diagonal braces share the existing static wood draw. Beams bow, wattle has missing/slanted pieces, thatch sheaves vary in alignment/length/thickness, and hole edges darken before lit reeds. Shared FirePool API remains unchanged; live flames are another team's atlas. Gameplay breakable art is outside ownership and requested on the coordination board.

Verification: JS/Python syntax, frozen production builds, GLB finite/alpha/material/mesh audit, aggregate prop contract and texture-space paired-rut continuity all pass. Final A/B16clean: reveal7.18/combat8.04/cast8.14/boss8.81ms approximately1650Ti, versus7.57/8.52/8.52/9.10 control. All0newprograms; same calls;7.69passPx; candidate VRAM estimate361–483MB. GPU requirements pass and no cast cost was added. **CPU requirement FAILS:** raw maxima13.6/161.8/47.7/67.1ms versus60.3/150.6/244.2/69.4; combat+11.2ms and above the prior-round66.9ms. No strict CPU non-growth/no-hitch claim. Evidence and trace attribution sent to Performance; allocations not sampled.

Melee90frames/2.94s:7hits,0magic, clipcheck0freeze/2spike/0flash/0blank. Reviewed frames40–44 and81–85: spikes42/83 correspond to Brann's two-target heavy finisher (tick473) and Gorrim's back attack/urn smash (tick554), both hitstop9 with camera shake. No environment pop observed. Final stills also visually verify proper actor foot placement after the fixture correction.

Remaining: strongly faceted stones and coarse close-range wood/stone detail; ground crust remains stylized and paired ash strips conspicuous. Independent board decides the quality gap. GPU improvement does not close the CPU gate. All owned capture/Blender/perf processes exited, process audit saved; no server started or git mutation. **Ready for critic iter16 with CPU limitation explicit.**
