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
