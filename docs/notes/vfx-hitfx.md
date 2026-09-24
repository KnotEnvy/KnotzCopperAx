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
