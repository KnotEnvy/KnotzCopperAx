# vfx-hitfx — VFX: hit feedback + effect library (wave B)

Owner: lead VFX agent. Files: `src/vfx/**`, `src/showcase/kinds/vfx.js`.

## Status log
- iter1 start (2026-09-23 17:55): read ARCHITECTURE/ENGINE_API/EventBus/Combatant/CombatSystem/ParticleSystem.
  Baseline problems: hit_spark 2.6 m additive soft flash + 2.4 m ring (white domes), vfx.light pools (25–55),
  white dust. Existing APIs: target.flash(color,ticks,strength) (Combatant; holds during hitstop),
  post.pulse({ca,flash,flashColor,desat,duration}), cameraRig.shake(trauma)/punch(amount,ticks).
  actor.model.sockets.R/L (socket_hand_*; blade along local +Y), hero def.weapon: greatsword|sabre(+weaponL)|copperax,
  def.magic.element earth|fire|storm.

## Plan
1. New GPU primitives in src/vfx: MeshFx (instanced shaped meshes: ground rings/decals, slashes, star bursts,
   speed lines, bolts, debris shards, flame tongues) + TrailSystem (ribbon trails from sockets).
2. Rewrite hit_spark into per-weight hit feedback; tone down lights (tiny radius/intensity).
3. Movement dust (terrain tint), loot, KO wisp, perfect dodge ripple.
4. ScreenFx calibrated per weight.

## Decisions / notes
- 18:20 BUILT (all in src/vfx): glsl.js (noise + stage-lit term), ParticleSystem (lit alpha pool, glint/ember/puff,
  delay/fadeIn), ShapeFx.js (instanced shaped quads: glow ring star slash line crack bolt flame ripple flare dustring disc;
  billboard/plane/axial; hold = hitstop sync), Debris.js (lit instanced chips), Trails.js (one-mesh ribbons, auto from
  ATTACK_START + run.wins, velocity-faded, freezes in hitstop, swingDir/tipOf/start/stop), palette.js (element palettes,
  hitKind), ScreenFx (HIT_JUICE table), effects: hit_spark (8 weights), dust, land_impact, dodge_dust, time_ripple,
  charge_glint, ko_wisp, pickup_burst, sparkle, combo_flourish, fx_prims (+ fx_<type> aliases), magic_burst (rebuilt).
- Private no-HMR server: scratchpad/vite.vfx.config.mjs on :5197 (shared :5173 reloads mid-capture). Scenario
  tools/scenarios/vfx.mjs + scratchpad/sheet.sh (ffmpeg crop grid) for contact sheets.
- GOTCHAS: three's `#pragma unroll_loop` pastes loop bodies without braces → redeclared locals; use plain loops.
  Victim flash must be scene-relative: emissive 0.48 whites out a body in the night grade → now 0.06–0.3.
  Slash shader must be visible at t=0 (hold during hitstop) — fixed. Ground ring must start thin (no disc = dome).
- 18:45 r1 in-game brawl: no domes, no white puffs, hits read (star/speed lines/sparks). Fixed since: three's
  fog_fragment on ADDITIVE quads adds fog-coloured haze → glsl.FOG_ADDITIVE (recover factor, attenuate only).
  Additive pools now PREMULTIPLIED with occlusion (ShapePool per-instance `occ`, DEF_OCC; particles uOcc 0.3; trails
  0.12) so impacts read over pale bodies. Flame shape axis bug (axial long axis = x). dustRing = radial LIT puff wave
  (+ faint decal band) instead of flat pancake decal. Trails: longer persist, stronger element gradient, transparent
  body + thin hot edge (were opaque white wedges). Ring hot-core mix ×0.25 (was a white "selection ring").
- Capture gotcha: `advance(ms)` renders ONE frame; VfxSystem clamps frameDt to 0.1 s → effects look like they linger.
  Step 33 ms in scenarios (tools/scenarios/vfx.mjs does).
- Numbers: brawl drawCalls 146, tris 582K (vfx = 7 draw calls total: add, alpha, shape, shapeLit, debris, trails, +lights).

## Round 2 (2026-09-24) — critic r1 FAIL: full-body victim flash, no weight/element colour identity
- ROOT CAUSE of "statues": Combatant.flash()/Hero charge flash drive material.emissive on the WHOLE body (Combatant
  receiveHit 0.5/0.8, Hero charge level-up 0.7–1.0). Fix without touching combat/characters: src/vfx/HitFlash.js
  patches every actor flash material (onBeforeCompile chain + cache key '|kcaHitFlash1', same pattern as
  characterLook) so while a hit/charge is active the flash emissive is masked by a falloff sphere around the impact
  point (tracked in the victim's model space; world point → viewMatrix in the shader, no lag). Inert otherwise.
  ScreenFx.onHit → vfx.hitFlash.hit(target, ev.point, {color, strength, radius per weight (HIT_JUICE.fr), gain 1.5}).
  EV.CHARGE → mask follows the weapon-hand socket while chargeLevel>0 (radius 0.3+0.08·lv).
  Verified A/B in live brawl (progress/tmp/hfprobe3/cmp.png: r1 behaviour = peach statue, r2 = local glow at the hand).
- Colour identity: palette.KIND_PALETTES (light white-gold · heavy amber · knockdown crimson · ko gold+blood · throw
  earthen · otg orange) + hitPalette(kind, attacker, element); enemies hitting heroes = enemy red. Element palettes
  re-saturated (earth ochre→jade, fire orange→blood, storm cyan→violet). Magic = element MOTIF in hit_spark
  ELEMENT_FX: fire flame tongues+embers+smoke, storm forked bolts+sky strike+flare, earth 6-ray star+erupting rock
  shards+glowing crack+dust wave. Physical hits with hit.element get a small element accent.
- ShapeFx additive shader: hot zones now brighten IN HUE, only h² core goes white (was: 85% mix to white → every
  motif read as the same white star). Heavy+ stars/slashes/speed lines use mid→tail colours.
- Light hit bigger: X-tick of two crossing blade lines + 1.6 m 4-point glint + mini speed lines. Throw: flattened
  impact star at the hips + double ring + crack + dust wave.
- Trails: element-tinted body from the head on (was near-white = read as blade steel), thin white-hot leading line,
  HDR ×1.45, greatsword span 0.55/persist 0.26, sabre 0.36/0.17, copperax 0.45/0.24.
- Showcase: kinds magic_earth / magic_fire / magic_storm (id=hits cycles 10 kinds).
- Evidence: progress/shots/vfx-hitfx/r2d/sheet_a.png + sheet_b.png (close), r2-game/sheet_a.png (game cam),
  r2-brawl2/hits.png + clip.mp4 (live 2-hero bot brawl, 143 draw calls / 566K tris, 0 errors).
