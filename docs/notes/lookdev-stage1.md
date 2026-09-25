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
  classifier then blocked (re)starting private servers, so measurements r4_j+ ran on the app's :5173 (retry on HMR).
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
