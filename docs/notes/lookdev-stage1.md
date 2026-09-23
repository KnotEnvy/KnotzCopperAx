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
