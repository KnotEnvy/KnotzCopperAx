# Hero weapons — Grudgebrand, Dawn & Dusk, the Copper Ax (Blender)

Owner: Heroes & Animation. Builders: `blender/build_weapon_grudgebrand.py`, `blender/build_weapon_dawn_dusk.py`,
`blender/build_weapon_copper_ax.py` → `public/assets/models/weapon_{grudgebrand,dawn,dusk,copperax}.glb` +
`public/assets/textures/{brann_grudgebrand,seraphine_dawn,seraphine_dusk,gorrim_copperax}_*.png`.
Weapon contract: docs/ART_PIPELINE.md §4.2 (grip at the origin, blade +Y glTF, nodes grip_main / grip_offhand /
blade_tip | head_tip + bit_edge). Trails (src/vfx/Trails.js) measure the blade from the mesh bbox along the longest
axis, so blade LENGTHS are kept (tips 1.065 / 0.796 / 0.795 m) and the two-hand grip points are unchanged.

## Wave C2 r1 (new item; iter 1) — stylised chunky rebuild

- WHY: C1 boards (UI r7 "weapons render as thin needles", anim-movesets r5 side finding): realistic blade
  proportions (Grudgebrand 8-9.5 cm, sabres 7.3-7.6 cm, ~1 cm thick) ≈ 8 px slivers at belt scale, and the dark
  matte steel of C1 r4 mirrored the sky. Baseline captured: progress/shots/hero-weapons/c2r1/base-*-game/shot.png.
- REFERENCE used: docs/refs/c2/heroes/hero_weapons.png (all four weapons). Matched at game distance first:
  silhouette (slab blade / flared sabres / double-bit crescent head), value groups (bright flats, dark bevels,
  bright edge line), materials (bronze ram guard, gold vs violet steel, copper + brass + teal runes). Deviations
  per brief/DESIGN: Grudgebrand keeps OUR two-hand grip length (reference grip too short); runes emissive ONLY on
  the Copper Ax and subtle.
- Grudgebrand: blade 15.0 → 15.8 → 15.0 cm wide (was 9 → 7.4; 1.67-2.1×), 2.6 → 1.8 cm thick (2×), bevel plane
  0.28 of the half width (new `bevel` kwarg in lib/weapon.blade_mesh, additive, CHANGELOG_SHARED), deep wide fuller,
  5 real silhouette notches on HI + LO (new lib/weapon.notch_edges / notch_stations), engraved non-emissive runes,
  37 cm bronze crossguard with block ends angled to the grip, ram skull (tapered skull, brow, eye sockets, spiral
  horns with ridges) on both langet faces, 30 cm two-hand grip (grip_offhand -0.14 KEPT), faceted bronze pommel.
  Tip 1.065 unchanged (profiles.js brann R 1.06 still right).
- Dawn & Dusk: blade 8.0 → 11.0 cm at the yelman (was 4.8 → 6.4; 1.67-1.72×), 1.7 → 1.2 cm thick (2×), clip step
  on the back edge at the yelman + one edge nick (LO silhouette too), 0.28 dark bevel, engraved non-emissive runes.
  Dawn = warm gold-bronze steel + big 12-ray sun disc (R 3.1 cm + rays to 4.6 cm) + S-quillons + ray-crown pommel;
  Dusk = light violet steel (C1's 56/66/92 blade read as a dark stick) + 6.6 cm crescent guard with bright horn
  tips + moon-disc boss + crescent pommel. Tip 0.796 unchanged.
- Copper Ax: bits 3.6 cm at the eye → 6 mm at the edge (was 2.0 → 0.28; ~2×), taller crescent horns, 3 cm bright
  steel edge band, each cheek: engraved triquetra-in-ring knot + two knot tails + rune column, verdigris-teal and
  SUBTLY emissive (GLOW 0.16/0.78/0.64 × strength 0.5 — fast1 at 1.0×1.6 was neon and the head read as two glowing
  rectangles at the game camera); beard curves / rims painted darker copper than the bright cheeks (normal-based),
  brass triquetra bosses at the eye, brass double knot-bands on the haft, faceted brass top spike and butt.
  Frame/nodes unchanged (grip_offhand -0.34, head_tip 0.795, bit_edge ±0.285).
- fast1 findings (progress/shots/hero-weapons/c2r1/fast1-*): slab silhouettes read at the game camera for all
  three; Grudgebrand steel too dark at metal 0.62 → flats metal 0.36 / albedo 216; ax runes too bright → see above;
  Grudgebrand 3332 tris (notch stations) → hilt 2000 + 3 stations per notch.
- Pre-existing: `validate-glb --kind weapon` FAILS "blade along +Y" for the Copper Ax (haft reaches -0.497 below
  the grip, +Y 0.797 < 2.5× that) — it failed the same way before C2; the haft below the main hand is the contract
  (grip_offhand at -0.34) so the heuristic doesn't fit an axe. Other three GLBs pass.
- Stage 5 relic (src/levels/stages/stage5/hall.js) re-instances weapon_copperax.glb and sets material.emissive to
  orange × 0.55: with the new emissive map the teal runes get tinted → told Stages in _coord-C2.md.
- RELEASE (1024² bakes, fine sculpt): weapon_grudgebrand 2860 tris, dawn/dusk 2356 each, copperax 2889 — all ≤ 3000;
  validate-glb OK for the sword and sabres, ax only the pre-existing +Y heuristic. Logs blender/out/weapon_*_c2r1_release.log.
- VERIFIED in the running game (release assets), 0 page/console errors in every capture (RTX 5070 GPU browser):
  · select-screen close-up progress/shots/hero-weapons/c2r1/rel-select/shot.png — all three weapons now visible as
    shaped blades/head in the hands (was: Brann needle, Seraphine slivers, Gorrim's axe lost).
  · game-camera pose sheets rel-poses-{brann,seraphine,gorrim}-game/poses.png (idle f0/f40, light_1 f5/9/14,
    heavy f9/15/22, jump_attack f6, victory f30): the slab / flared sabre / double-bit silhouettes read in every
    swing frame at belt scale.
  · real stage 1 with a bot, 75-frame clips rel-stage1-<hero>/clip.mp4 + sheet.png; clipcheck: freeze 0 · flash 0 ·
    blank 0 (3-4 "spike" frames each = hits/knockdowns, inspected on the sheets).
- TRAILS: lengths follow the blades automatically (Trails measures the bbox: len 1.074 vs tip 1.065 for Brann), but
  the trail axis is the SOCKET +Y while attachToSocket rotates the weapon a constant 16° (Brann, Seraphine) / 19°
  (Gorrim) off it → trail tip 0.16-0.30 m off the GLB tip node in idle AND mid-swing (probes
  tools/scenarios/weapon_anchors.mjs, weapon_frame.mjs; data anchors-*/anchors.json, frame-*/frame.json).
  Pre-existing (not from the rebuild; blade lengths unchanged), Trails.js is VFX-owned → posted the one-line fix
  (`ref = src`) on _coord-C2.md with the caveat that death_stab_tip.mjs reads tipOf.
- Not done / next: Dusk is hidden behind Seraphine in idle (her clip, not the weapon); the ram skull reads as a
  bronze mass except in close-up from the flat side; a sheathed/back-carry pose is not part of this item.

## Wave C2 r2 (iter 2) — board r1 6.0 FAIL → copper, contrast, the pair, stands, trail

Board r1 (Opus 5.67 / Sol 6.17 / Muse 6.0): Copper Ax read pale steel-blue in play; Grudgebrand a flat pale-grey bar;
Dawn & Dusk never read as a pair (Dusk behind the body); select stands hid every weapon; trail ~17° off the blade.
References used first: docs/refs/c2/heroes/hero_weapons_in_hand.png (scale/read at the game camera — broad flats,
strong value separation), hero_weapons_closeups.png (ram-skull guard, copper cheeks + teal knot + steel edge band).
BEFORE evidence = the board's own frames: progress/qa/board-c2/hero-weapons-r1/{weapons-stage-2x,weapons-select-2x}.png.

- COPPER AX (build_weapon_copper_ax.py): root cause of the blue read was the material, not the palette: the cheeks were
  metal 0.92 / rough 0.30 copper, i.e. a mirror of the stage-1 purple-blue dusk sky (grazing Fresnel → white/sky), plus
  40 % verdigris patina keyed on noise AND the 3 cm pale steel edge band. Now: cheeks metal 0.55 / rough 0.42 (stylised
  painted copper with a warm sheen), palette copper 236/116/52 (more saturated), patina 0.18 and only in real cavities,
  teal rune paint narrower (3.6 mm, soft 1 mm), edge band ~1.6 cm warm-neutral steel at metal 0.35. Emissive unchanged.
  VERIFIED with tools/hue_region.mjs (new, generic: mean hue of the bright saturated pixels of a region) on fresh native
  stage-1 game-camera frames (fast1-stage1-gorrim/frame_0000 + frame_0030, head region): mean hue 19.5° =
  copper-orange, bins red 92 % / orange 8 % / teal 0 % — the r1 board crop measured 28.6° with 24 % in the teal bin.
- GRUDGEBRAND (build_weapon_grudgebrand.py): value contrast over detail — flats 230/233/238 at metal 0.30, bevel plane
  58/62/76 (was 88/92/104), fuller 38/42/56 and wider (0.30 of the half width, depth 0.6; was 112/116/128 @ 0.28),
  edge line 250/251/253 from |u| 0.94; notches ~2× deeper (1.8-3.2 cm = up to 21 % of the width) on HI and LO; the small
  skull horns replaced by two BIG spiral ram horns rooted on the crossguard arms (centre ±10.8 cm, R 4.2→1.8 cm, 265°
  sweep, tube 1.9→0.45 cm, 5 growth ridges) that stick out past the blade edges (to ±16 cm) and curl up beside the blade
  root; skull 1.35× bigger with 9 mm eye sockets; guard bronze darker/greener (198/136/60, patina 0.45) so it separates
  from the pale blade. fast1 lesson: a 335° sweep read as two rings, 265° reads as horns.
- DAWN & DUSK (build_weapon_dawn_dusk.py): Dawn = saturated gold steel 252/198/96 at metal 0.80 / rough 0.38 (a real
  highlight band in the select torchlight; the C1 r2 "flats must stay ≥ 0.55 rough" note was for the showcase 3.0 key —
  the select key is 1.2 and nothing clips); Dusk = saturated mid-violet 148/118/226 at metal 0.72 / rough 0.42 with a
  silver edge (the r1 lilac went grey-pink beside Dawn); Dusk's crescent guard 6.6 → 7.8 cm.
- POSES (src/anim/clips, mine): Seraphine's guard G_L moved Dusk from trailing behind the left hip (az 165°, hidden by
  her body from the game camera when facing right) to low-forward (WL [0.34,-0.4,-0.3] dir(-26,-22)) — the violet blade
  now pokes out ahead of the front thigh in idle/walk; idle f45 key follows. New `select_stand` clip per hero: the select
  camera sits ~20-33° off each hero's FORWARD axis (probe tools/scenarios/select_camdir.mjs: char-space camera dir
  Brann [0.96,0.17,0.2], Seraphine [0.92,0.19,0.35], Gorrim [0.96,0.18,-0.21]), so the gameplay guards showed edges.
  Brann: one-handed, Grudgebrand upright at arm's length on his right, flat to the camera, left fist on the hip (a
  blade across the chest got pushed vertical over the belly by the blade guard / two-hand lock). Seraphine: Dawn raised
  on the right, Dusk low on the left, both flats to the camera. Gorrim: haft-up one-handed at his right, bits
  left-right so the double-bit crescent faces the camera (victory/idle had the bits forward = edge-on).
- SHARED EDITS (CHANGELOG_SHARED + _coord-C2): src/ui/select3d.js `standClip(h)` (select_stand if the clip set has it,
  else idle; used at creation and in idle(idx)); src/vfx/Trails.js `const ref = src` (weapon space, not socket space)
  + the ribbon tip follows the GLB's blade_tip/head_tip node when present (a curved sabre's point is 9.5 cm off the
  straight axis). tools/scenarios/weapon_anchors.mjs: Brann 3.2 cm, Gorrim 5.0 cm, Dawn 1.6 cm, Dusk 1.6 cm (all < 6;
  r1 was 16-30 cm). death_stab_tip / charge_glint now get the true tip (told Combat + VFX).
- NEW TOOLS: tools/crop2x.mjs (2x nearest crops with labels for board evidence), tools/hue_region.mjs,
  tools/scenarios/weapon_stage_lhh.mjs (stage-1 light-light-heavy 75-frame clip, the board's framing),
  tools/scenarios/select_camdir.mjs.
- RELEASE (1024² bakes, fine sculpt, logs blender/out/weapon_*_c2r2_release.log, 0 tracebacks): weapon_copperax 2900
  tris, grudgebrand 2860, dawn/dusk 2356 each (all ≤ 3000); validate-glb OK for the sword and both sabres, the ax only
  the pre-existing "+Y" heuristic (haft below the main hand is the contract). Frame/nodes unchanged (tips 1.065 /
  0.796 / 0.795, grip_offhand -0.14 / -0.34, bit_edge ±0.285).
- VERIFIED in the running game on the release assets, RTX 5070 GPU browser, 0 pageErrors / 0 consoleErrors in every
  capture (progress/shots/hero-weapons/c2r2/):
  · select screen rel-select2/shot.png + weapons-select-2x.png (rel-select = one iteration earlier, same assets): Brann's slab upright at his side with the dark fuller
    and horned guard, Seraphine's gold Dawn up / violet Dusk low (the pair), Gorrim's copper double-bit beside his helmet
    with the teal knot facing the camera (r1: thin diagonal / one tan blade / edge-on head).
  · game-camera pose sheets rel-poses-{brann,seraphine,gorrim}-game/poses.png (side view yaw 90 = the belt-scroll
    read; idle f0/f40, select_stand, light_1 f5/9/14, heavy f9/15/22, jump_attack f6, victory f30): Dusk now visible
    ahead of Seraphine in idle; the ax head copper in every tile.
  · real stage 1, bot, light-light-heavy 75-frame clips rel-stage1-<hero>/{clip.mp4,sheet.png} (tools/scenarios/
    weapon_stage_lhh.mjs); clipcheck freeze 0 · flash 0 · blank 0 for all three (6-10 "spike" frames = hits /
    knockdowns, inspected on the sheets). 2x crops crop-stage-{brann,seraphine,gorrim}-2x.png: Grudgebrand shows the
    dark fuller line, white edge, outline notches and the horned guard at native size; Dusk is a violet sabre in front
    of Seraphine; the Copper Ax head is copper-orange (hue_region on rel-stage1-gorrim frames 0 / 30: mean hue 19-20°,
    red+orange bins 100 %, teal 0 %).
  · trail anchors rel-anchors-*: Brann 3.2 cm, Dawn/Dusk 1.6 cm, Gorrim 4.8 cm (< 6 cm).
- Machine note: with three stage captures + two Blenders in flight one Gorrim clip lost its WebGL context ("Restoring
  graphics…" frames) — re-captured alone, clean. Not an asset issue.
- Not done / next: Gorrim's select stand — the showcase front view (stand-front-gorrim/poses.png) has the ax clear of
  the body beside his helmet, but in the select set (hero turned 33°, camera on his left) perspective still lays the
  haft over his chest; the IK would not push the right hand further out (z 0.64 → 0.9 changed nothing), so a torso yaw
  toward the camera or a set-side yaw tweak (UI's file) is the next lever. The ram skull's face only reads in close-up (the guard silhouette now carries the ram identity);
  attack mid-swing frames still show edges for 2-3 frames per swing (physically right, trails cover them); a
  sheathed/back-carry pose is still not part of this item; the stage-5 relic emissive tint FYI to Stages stands.

## Wave C2 r3 (iter 3) — board r2 6.0 FAIL (flat) → silhouette + value at the game camera

Board r2 (Sol 6.5 / Opus 5.83 / Muse 5.8). Credited: copper ax, fuller/white edge, trails on the blades, select poses.
Gaps: Grudgebrand's ram horns invisible at the game camera (generic longsword); Dawn a flat orange/olive cut-out; blades
swallowed by the contact flash; Gorrim's select pose edge-on; Gorrim's trail a wide flat ribbon off the haft.
References: docs/refs/c2/heroes/hero_weapons_closeups.png (ram guard), hero_weapons_in_hand.png (scale / value).

- GRUDGEBRAND HORNS (build_weapon_grudgebrand.py): the r2 horns were bronze on bronze, tube 0.45-1.9 cm (< 2 px) and
  centred INSIDE the blade width, so they merged with the guard. Now each horn is a thick KERATIN spiral in its own dark
  'horn' material (umber 50/36/30, pale ridges 172/142/104, matte, dielectric — value contrast against the pale blade and
  the gold guard), centred fully outside the blade edge (HORN_CX 0.198, R 8.0 → 2.6 cm, tube 4.0 → 1.3 cm, 268° sweep,
  8 growth-ridge tori, bronze root collar on the guard arm): ~16 cm across × 20 cm tall per side, bounds ±0.291 m. Fast
  iterations: fast1 (300° sweep, R 6.6) read as closed RINGS at the close camera → fast2 268° open curl → fast3 2×
  bigger. In the release game-camera frames (rel-poses-brann-game, rel-stage1-brann f8/f12/f44) the guard now shows two
  dark curled shapes either side of the blade root, ~14-18 px each, also in the 1600×900 select shot. Tri budget
  unchanged: blade_lo 862 + hilt_lo 2000 = 2862 (hilt_tris 2000 kept; the SDF low-poly keeps the horns at that budget).
- DAWN = PAINTED GOLD (build_weapon_dawn_dusk.py, --only dawn; Dusk's GLB/textures untouched): the r2 metal 0.80 flats
  were a mirror of the dusk stage (purple sky / brown ground → olive-orange), the r1 Copper Ax failure again. Now
  metal 0.45 / rough 0.40 flats (albedo carries the colour), brighter flats 255/212/112, DARKER bevel 96/52/14, a
  PAINTED warm-white highlight stripe (u 0.20-0.60 on the cutting-edge flat, 255/247/214, glossier, +0.25 metal) and a
  faint gold emissive (seraphine_dawn_emissive.png, tint 1.0/0.80/0.46 × strength 0.45) on the stripe and the honed edge so
  the gold stays luminous in dark stages without blooming. Reads as polished gold next to violet Dusk in the select close-up
  (rel-seraphine-close) and in every stage-1 frame (rel-stage1-seraphine f6/f12/f28/f48).
- DARK SILHOUETTE RIM (shared, additive, CHANGELOG_SHARED): render/characterLook.js gets a per-material uniform
  `kEdgeDark` (0 everywhere by default) and, when > 0, multiplies the lit colour by (1 - kEdgeDark) in a pixel-width band
  just inside the silhouette on EVERY side (not key-gated; same near-camera fade as the lit edge, capped at N·V < 0.4).
  anim/retarget.js `attachToSocket` → `markEdgeDark()` sets `material.userData.kcaEdgeDark = 0.85` on the four hero weapon
  GLBs only (name match weapon_grudgebrand|dawn|dusk|copperax); `&edgedark=0` disables it. Same shader text for every
  character material → 0 new programs. perfbench S1 combat A/B (`--baseline self --base-extra "&edgedark=0"`,
  progress/shots/hero-weapons/c2r3/perf-edgedark/summary.md): ≈1650 Ti 9.00 vs 8.91 ms, ratio 1.006 [1.001, 1.015],
  newProg 0 — accepted (+0.09 ms). The contact flash itself is now on the VICTIM (vfx-hitfx r3): in the release contact
  frames (brann f32, gorrim f8, seraphine f48) the blade / ax head stays visible beside the flash core.
- GORRIM SELECT STAND (src/anim/clips/hero_gorrim.js select_stand, grip 1, guard 0): the r2 one-handed haft-up stand asked
  the short arm for 0.9 arm lengths, the IK fell short and laid the haft over the chest. Now the haft is held LEVEL in
  both hands in front of the belt (C([0.44,-0.30,0.20], dir(80,14), SEL_CAM): haft ⟂ the select camera ray
  [0.96,0.18,-0.21], bits up/down, the double-bit's broad face squared to the camera, head clear of the body on his right).
  Probe tools/scenarios/select_pose_probe.mjs: haft char-space [0.17,0.23,0.96], hands 0.35 m apart, stable over 9 s.
  CAPTURE PITFALL found on the way: a single-shot capture of the select screen (capture.mjs without --frames, i.e. the
  board's method) renders the LAST-created hero's first frame mid-crossfade from the spawn idle → he shows his gameplay
  guard, not the stand (every plain select shot this round and, in hindsight, the r2 board's select evidence). Fixed at the
  source with the smallest additive edit in src/ui/select3d.js: `h.play(standClip(h), { fade: 0, restart: true })` at
  creation (CHANGELOG_SHARED + _coord-C2). rel-select2/shot.png is a plain single shot after the fix: all three stands.
- GORRIM TRAIL (src/vfx/Trails.js, additive, CHANGELOG_SHARED): when the weapon GLB has a `bit_edge` node the ribbon runs
  from the haft at head height (base) to the bit's cutting edge (tip) instead of haft 0.6 → spike ×1.06, so the smear comes
  off the bit (rel-stage1-gorrim f8: a narrow streak off the bit, not the wide pale fan). `vfx.trails.tipOf` for Gorrim is
  now the bit edge (charge_glint / death_stab_tip readings move ~0.37 m from the spike). weapon_anchors.mjs accepts
  bit_edge: rel-anchors Brann 3.2 cm, Dawn/Dusk 1.6 cm, Gorrim 3.8 cm (< 6).
- RELEASE (1024² bakes, fine sculpt, logs blender/out/weapon_{grudgebrand,dawn}_c2r3_release.log, 0 tracebacks):
  weapon_grudgebrand 2862 tris, weapon_dawn 2356 (Dusk 2356 / Copper Ax 2900 unchanged from r2); validate-glb OK for both
  (the ax's pre-existing +Y heuristic note stands). Nodes unchanged (tips 1.065 / 0.796, grip_offhand -0.14).
- VERIFIED in the running game, RTX 5070 GPU browser, 0 pageErrors / 0 consoleErrors in every capture listed
  (progress/shots/hero-weapons/c2r3/): rel-select2/shot.png + rel-select2-2x.png (plain single shot); rel-poses-{brann,
  seraphine,gorrim}-game/poses.png (native 700 px tiles) + *-2x.png crops (idle, select_stand, light_1 f3/f9, heavy f9/f22,
  victory); rel-stage1-<hero>/{clip.mp4,sheet.png,frame_0000-0074.png} (light-light-heavy, bot) + rel-stage1-<hero>-2x.png
  (UNFLASHED wind-up / swing / follow-through frames + the contact frame per hero) + *-strip-1.5x.png (16 frames);
  clipcheck: freeze 0 · flash 0 · blank 0 for all three (6-7 "spike" frames = hits / knockdowns, inspected on the strips);
  rel-brann-close / rel-seraphine-close (showcase close camera).
- Machine note: one early stage-1 capture logged a 500 on src/ai/AISystem.js (another team mid-save; retried clean), and the
  capture slots were full for minutes at a time — nothing of ours left running.
- Not done / next: the horns are dark curls at 1600×900 but their ridges only read in close-up; Dawn's emissive is faint by
  design (a brighter sun-glow would fight the hit flash); a sheathed/back-carry pose is still not part of this item; the
  stage-5 relic emissive FYI to Stages stands; the single-shot capture pitfall may affect other teams' select evidence.

## Wave C2 r4 (iter 4) — board r3 5.83 FAIL (flat 6.0 / 6.0 / 5.83) → STRUCTURE: scale-up, Dawn flat-to-camera, trail at contact

Board r3 (Astra 6.42 / Opus 5.83 / Muse 5.0): the select screen reads, but IN PLAY the weapons were too small/thin for
any detail to matter; Dawn turned edge-on to a 1-2 px line; Grudgebrand's horns tan 10 px curls on the wrist + barber-pole
banding; Gorrim's trail a detached blue streak; copper flat salmon. Reference used: docs/refs/c2/heroes/hero_weapons_in_hand.png
(blades ~1/2-2/3 of the hero, broad faces to the camera). BEFORE evidence = my own r3-asset stage probes
(progress/shots/hero-weapons/c2r4/base-probe-*/) + the r3 board frames.

- NEW PROBES (tools/scenarios/): `weapon_read_probe.mjs` = the board's stage-1 light-light-heavy run measured every frame
  (flat-to-camera = |dot(weapon +Z, view)|, projected blade width/length px, hero px, and for the Copper Ax the newest trail
  sample vs the bit_edge node in m/px + the ribbon self-mask visibility); `weapon_facing.mjs` = deterministic version on the
  hero showcase with the GAME camera at yaw 90 (every attack clip tick by tick, per weapon). `tools/weapon_crops.mjs` picks
  unflashed windup/swing, contact and follow-through frames from a probe run and writes native copies + 2x strips.
- 1. SCALE-UP (Blender, visual only; grip/offhand nodes, haft and hit volumes untouched — hits are move-def boxes):
  Grudgebrand blade 1.5x wider (22.5-23.7 cm), 1.2x longer (tip 1.065 → 1.265 m = 65 % of Brann), 1.23x thicker, guard 37 →
  43 cm, langet wider; Dawn & Dusk 1.5x wider (12 → 16.5 cm at the yelman), 1.2x longer (tip 0.796 → 0.936 = 53 % of
  Seraphine), 1.25x thicker, sagitta 11.2 cm, sun disc 1.3x (R 4.0 cm, rays to 6 cm), crescent 7.8 → 9.8 cm, moon boss 1.25x;
  Copper Ax head: bit reach 0.285 → 0.36 (72 cm across = 52 % of Gorrim), beard span 1.2x, taller eye block, knotwork 1.2x.
  src/anim/profiles.js blade R: brann 1.06 → 1.26, seraphine 0.84 → 1.0 (blade-vs-body guard only). Trails measure the
  bbox/nodes so the ribbons follow. Game camera, stage 1 (probe, R hand): Grudgebrand grip→tip 112 → 134 px; sabres
  72 → 87 px long and 16 → 25-27 px wide mid-blade in the swing; ax head 61 → 77 px across.
- 2. DAWN EDGE-ON = the CLIPS (src/anim/clips/hero_seraphine.js, mine): `W(at, blade, flat)`'s third vector was [0, 1, x]
  (flat UP = the edge toward the camera) on every cut, the run carry and the kick. Now [0, 0.3, ±1] (flat to the camera side)
  wherever the blade is not along ±Z; the light_1/light_2 follow-through swings to az ±58 instead of ±84 with a pure side
  flat; the pirouette keys (blades out along chest ±Z while the pelvis turns 360°) use a chest-FORWARD flat so the blade
  that the turn brings into the screen plane shows its face (light_3's own contact frames were a 7-10 px line). Measured:
  stage probe Dawn flat-to-camera over attack frames 0.32 → 0.63 (min width 2.6 → 21 px, edge-on frames 10/16 → 2/16);
  deterministic facing probe (rel-facing-seraphine): Dawn mean 0.955 / Dusk 0.77 over 526 in-plane ticks, edge-on 4 / 3
  ticks (all inside the spins), light_1 0.956, heavy 0.925, run_attack 0.971, run 0.993.
  Dawn material (build_weapon_dawn_dusk.py): INVERTED — dark burnished-gold face (150/94/34, metal 0.38 / rough 0.5),
  BRIGHT saturated-gold bevel planes 0.34 of the half width (242/176/56, glossier), warm-white honed edge, a soft mid-gold
  stripe on the face; the faint emissive moved to bevel + edge (the r3 bright face went cream on select / olive in play).
  fast1 at 255/204/96 + 0.55 bevel emissive went cream again → fast2/release values above. Dusk: scale only.
- 3. GRUDGEBRAND HORNS (build_weapon_grudgebrand.py): NEAR-BLACK keratin (22/16/14, ridges 0.22 mix of 118/90/62, glossier
  so the stage key gives one warm rim), R 9.2 → 10.2 cm, tube 4.6 → 5.6 cm, centred 24.5 cm out and 9.5 cm higher than r3
  so the curl rises beside the blade root instead of sitting on the fist (fast1 at tube 4.6 was still thin). Value structure
  simplified for 15-20 px: ONE narrow dark fuller line (0.20 of the half width, was 0.30), MID-dark bevel (118/124/140, was
  58/62/76) and the white edge line on the 1.5x slab — the five 2-px alternating bands ("barber-pole") are gone
  (rel-brann-strip-2x.png: a bright slab with a single dark spine, two dark curls at the guard).
- 4. GORRIM TRAIL — root cause found with the per-frame probe: the newest ribbon sample sits on the bit_edge node at
  4 px in EVERY emitting frame (so r3's anchoring was right) EXCEPT during hitstop: 0.46 m / 51 px. The heavy's strike key
  is one tick after the windup key (the head moves ~0.8 m in a single tick) and the contact tick starts hitstop BEFORE that
  pose is sampled, so the frozen ribbon was the stale windup arc up behind the helm — Opus's "separate blue laser".
  src/vfx/Trails.js (additive, CHANGELOG_SHARED): on the first frozen frame an emitting ribbon gets one final sample at the
  current tip when it moved > 5 cm (`frozenSampled` latch); the copperax style gets `color: ['#ffd2a0', '#4aa8ff']`
  (copper head → storm tail). After: trail tip vs bit_edge during hitstop 4.3-4.7 px (dist_m_max 0.0435 over 11 emitting
  frames), the ribbon runs from the windup down to the bit at the contact frame (rel-gorrim-strip-2x.png f18).
- 5. COPPER (build_weapon_copper_ax.py p_copper): a value GRADIENT across each cheek — burnished deep copper near the eye
  (108/40/18 at 0.74), polished bright copper toward the honed edge, a painted specular band at 2/3 of the reach, hotter
  ridge highlights, patina 0.18 → 0.34 and darker (40/110/92) in the cavities only, base copper 236/116/52 → 202/90/36
  (fast1/fast2 were still salmon under the stage key). rel-gorrim vs base crops: dark inner / bright outer cheeks instead
  of a flat orange card.
- RELEASE (1024² bakes, fine sculpt; logs blender/out/weapon_{grudgebrand,dawn_dusk,copperax}_c2r4_release.log, 0
  tracebacks): weapon_grudgebrand 2862 tris (blade 862 + hilt 2000), weapon_dawn / weapon_dusk 2356, weapon_copperax 2900
  (all ≤ 3000). validate-glb --kind weapon: sword + both sabres OK; the ax only the pre-existing "+Y" heuristic (haft below
  the main hand is the contract). Nodes: blade_tip 1.265 / 0.936 (x -0.112), bit_edge (0, 0.56, ±0.36) [glTF], grip_offhand
  -0.14 / -0.34 unchanged. Anchors (rel-anchors-*): Brann 3.8 cm, Dawn / Dusk 1.9 cm, Gorrim 4.0 cm (< 6).
- PERF (perfbench --dev, S1 combat, gorrim; perf-before / perf-after summary.md): ≈1650 Ti 8.33 → 7.76 ms (same build
  noise), 160 calls / 893 k tris / passPx 7.69 / 1 new program both — the scale-up adds no GPU cost (same tri counts).
- VERIFIED in the running game, RTX 5070 GPU browser, 0 pageErrors / 0 consoleErrors in every capture listed
  (progress/shots/hero-weapons/c2r4/): rel-select/shot.png (plain single shot: Grudgebrand slab + dark horn curls, gold Dawn
  / violet Dusk, copper ax); rel-{brann,seraphine,gorrim}-close/shot.png; rel-stage1-<hero>/{clip.mp4,sheet.png,
  frame_*.png} (light-light-heavy, bot) clipcheck freeze 0 · flash 0 · blank 0 (6 / 9 / 6 spikes = hits / knockdowns);
  rel-<hero>-{windup,swing,contact,follow}-native.png (1600×900, unflashed swing + contact) + rel-<hero>-strip-2x.png;
  r3-vs-r4-game-camera-2x.png (the r3 board's own crops beside r4 at 2x); probe data rel-probe-<hero>/probe.json,
  rel-facing-seraphine/facing.json (+ worst_<clip>.png), base-probe-*/ (r3 assets, same probe).
- death_stab_tip.mjs (stage=test): Gorrim 8/8; Brann and Seraphine fail only the 'down' (OTG) run — "hit null", Seraphine
  overshoots the lying foe by 2.4 m; the 'stand' runs pass. Not a weapon input (hits are move-def boxes; tipOf is only read
  by charge_glint) → FYI to Combat on _coord-C2.md.
- Machine notes: capture slots were saturated for long stretches; two of my stage captures hung for 30+ min with no
  frames and were killed by PID and re-run clean; the stage-1 'seraphine' run is bot-dependent (one seed had her chaining
  into light_3 and getting hit) — the deterministic facing probe is the number to trust for orientation.
- Not done / next: the ax head's beard tips now reach z 0.82 (above the 0.795 spike; head_tip node unchanged); Dawn is
  gold-tan rather than saturated gold under the warm stage key (a cooler rim or a touch more saturation in the bevel is the
  next lever); the horns read as two dark curls at the game camera but their ridges only in close-up; a sheathed/back-carry
  pose is still not part of this item; the stage-5 relic (re-instances weapon_copperax.glb) now gets the bigger head —
  Stages may want to re-check the altar framing.

## Wave C2 r5 (iter 5) — board r4 6.42 FAIL (Opus 6.5 / Sol 6.42 / Muse 6.0) → MATERIAL: metal that holds at every angle

Board r4 credited the scale-up (weapons read by outline, horns clear the fist, single fuller, no banding, trail on the
bit) and was unanimous on the new gap: nothing reads as METAL — the Copper Ax is copper only when the flat faces the key
(grey-blue / dark brown slab turned or in shadow), Grudgebrand icy blue-white plastic with a stepped edge, Dawn a matte
ochre paddle, Dusk flat lavender, select materials flat. Refs: docs/refs/c2/heroes/hero_weapon_materials.png (NEW: each
weapon in key light AND in shadow — the copper stays orange-copper in shadow, the greatsword is warm-grey not icy, the
gold sabre has a dark gold flat / bright bevel / white-hot edge, the violet sabre a lighter violet bevel),
hero_weapons_closeups.png (copper + steel edge band + teal inlay; ram-skull guard), hero_weapons_in_hand.png.

- ROOT CAUSE (engine, not the bakes): a three.js metal's reflection goes to F90 = WHITE at grazing angles (Schlick), and
  the stage-1 environment is a violet sky + blue fill + blue hemisphere — so every turned / shadow-side metal texel went
  grey-blue, and r2-r4 "fixed" it by lowering metalness (0.3-0.5 flats = dielectric paint = no specular response = "matte
  wooden paddle"). Painting the albedo more orange could never fix an angle problem.
- FIX 1 — HUE-LOCKED METAL (src/render/characterLook.js, additive, CHANGELOG_SHARED): a per-material opt-in uniform
  `kMetalTint` (vec4 strength / shadow floor / highlight desaturation; `material.userData.kcaMetalTint`, 0 = off for every
  other actor material; cache key |kcaChar5, SAME program, 0 new programs). For metal texels (the existing kMet gate) the
  scene-lit, non-emissive colour is re-tinted to the ALBEDO's chroma at its own luminance, that luminance is floored at
  0.5 × the albedo luminance (shadow side = dark red-brown copper / dark gold / dark violet, never grey or a black slab)
  and hot highlights drift toward white (0.5 at lum ≥ 1.1 → a pinkish-white specular edge on copper). The r3 dark rim
  multiplies before it, the teal rune emissive is excluded, the r4 HDR shoulder runs after it. anim/retarget.js
  `markEdgeDark()` sets it on the four hero weapon GLBs next to the dark rim (`&metaltint=0` = off, A/B). Because the lock
  makes the reflection colour safe, the bakes go back to HIGH metalness.
- FIX 2 — BAKES (Blender, visual only; grip/offhand nodes, hafts, hit boxes unchanged):
  · Copper Ax (build_weapon_copper_ax.py): cheeks metal 0.78-0.90 / rough 0.30-0.42 (was 0.5-0.7 / 0.46), the forge-welded
    edge band 1.8 → ~2.6 cm, albedo 250/232/216 warm-white, rough 0.24, metal 0.7 (the "bright bit edge" at 2-3 px), base
    copper 212/96/38, pinkish specular band 255/212/180, haft wood 70/44/28 → 104/66/40 and the leather wrap 44/28/22 →
    112/74/50 (worn 176/128/90) so the haft separates from the ground (Muse). Runes unchanged (teal, subtle emissive).
  · Grudgebrand (build_weapon_grudgebrand.py): WORN STEEL — warm-grey flats 186/180/168 with a low-frequency value
    variation (fbm 2.6, ±16 %) and anisotropic lengthwise scratches (two fbm fields stretched 14x along the blade; bright
    fresh + dark old), mid warm-grey satin bevel 128/120/110, dark warm fuller 48/42/40, a NARROW polished edge bevel
    (|u| 0.935-0.975, 252/248/240, rough 0.2, metal 0.95), no blue temper; flats metal 0.62. Silhouette SMOOTHED: five
    deep notches (up to 21 % of the width) → two gentle wide bites (12 / 10 %, 8.5 / 7.5 cm half-width).
  · Dawn & Dusk (build_weapon_dawn_dusk.py): Dawn METALLIC gold — dark gold face 138/86/22, bright gold bevel 252/192/62,
    white-hot edge 255/248/226, metal 0.82 / rough 0.44 (bevel 0.30, edge 0.2); Dusk violet STEEL — greyer violet face
    112/96/166 (fast1 at 108/80/190 read as lavender plastic), LIGHTER lavender bevel 200/190/232 (the lit plane), deep
    violet fuller, silver edge, metal 0.80 / rough 0.40. SABRE CURVE: sagitta 0.112 → 0.165 m (the blade_tip node follows
    curve_x(tip) = (-0.165, 0, 0.936); the trail / anchors measure the node: Dawn / Dusk anchors 1.9 cm, PASS).
- NOT changed: the few edge-on ticks of Dawn / Dusk. Deterministic facing probe (fast1-facing-seraphine): R 0.955 mean /
  4 edge-on of 526 in-plane ticks, L 0.777 / 3 of 519 — all inside light_3 (pirouette), light_2's first coil tick and the
  jump_attack spin. I tried the "small extra wrist roll" (camera-side flats on light_3 f3 / jump_attack f0 + an explicit
  light_2 f1 Dusk key): the probe stayed at 4 / 3 — the ticks MOVE (t0-1 → t8, t17) because a 360° spin with the blades out
  must sweep the flat through the view axis somewhere. Reverted (hero_seraphine.js identical to HEAD): a neutral change
  is not worth touching Seraphine's files while her head/hair builder works in parallel.
- NEW tool tools/strip2x.mjs: the same crop box from N frames tiled at 2x (turntable strips).
- RELEASE (1024² bakes, fine sculpt; logs blender/out/weapon_{copperax,grudgebrand,dawn_dusk}_c2r5_release.log, 0
  tracebacks): weapon_copperax 2900 tris, weapon_grudgebrand 2542 (blade 542 + hilt 2000; r4 2862 — the two gentle bites
  need fewer LO stations), weapon_dawn / weapon_dusk 2356. Nodes: bit_edge (0, 0.56, ±0.36), blade_tip 1.265 /
  (-0.165, 0, 0.936), grip_offhand -0.14 / -0.34 unchanged. Anchors (rel-anchors-*): Gorrim 4.0 cm, Dawn / Dusk 1.9 cm
  (the curvier blade still measures to the node), Brann 3.8 cm — all < 6.
- PERF (perfbench --dev, S1 combat, gorrim; perf-after/summary.md): ≈1650 Ti 7.76 ms = r4's 7.76 ms, 1 new program (same
  as r4), 162 calls / 829 k tris (other teams' stage work) — the hue lock is a uniform branch in the existing actor program.
- VERIFIED in the running game (RTX 5070 GPU browser, 0 pageErrors / 0 consoleErrors in every capture under
  progress/shots/hero-weapons/c2r5/): rel-probe-<hero>/ (stage 1, bot, light-light-heavy, 75 × 33 ms: frame_*.png +
  probe.json + clip.mp4 / sheet.png via the new tools/frames2clip.mjs; clipcheck freeze 0 · flash 0 · blank 0, spikes =
  hits) → rel-<hero>-{windup,swing,contact,follow}-{native,2x}.png + rel-<hero>-strip-2x.png (unflashed swing + contact
  at native 1600×900 and 2x); rel-gorrim-12-angles-2x.png (12 stage frames incl. 38-46 — the head is orange-copper with a
  bright edge band in EVERY frame, also at flat 0.33-0.35 (f40 / f43, the r4 board's grey-blue frames) and in the dodge
  roll; haft = tan wrap, separates from the ground); rel-gorrim-turn-2x.png (12-frame game-camera turntable, every yaw);
  rel-gorrim-close / rel-seraphine-close / rel-brann-close; rel-select (same materials on the select screen: grey worn
  steel Grudgebrand, gold Dawn, violet Dusk, copper ax — no cream cardboard, no salmon); r4-vs-r5-game-camera-2x.png
  (the r4 crops beside r5, identical frame picks). Probe numbers (unchanged by design — orientation / scale were r4's
  job): Gorrim flat 0.863 mean / 0 edge-on attack frames / head 77 px, trail tip 4.8 px from bit_edge; Brann 0.835 / 77 px;
  Seraphine Dawn 0.629 / Dusk 0.662 (bot run; the deterministic facing probe is the number to trust: 0.955 / 0.777).
- death_stab_tip.mjs (stage=test): Gorrim 8/8, Seraphine 'stand' 4/4 and 'down' FAIL (hit null) exactly as in r4 — the
  OTG run issue already flagged to Combat (_coord-C2.md c2r4); not a weapon input.
- Not done / next: Dusk could take one more step toward steel (it is violet metal now, still the most saturated of the
  four); the edge-on spin ticks (above) need an animation-side solution (blade flats counter-rotating against the
  pelvis through the pirouette) if the board still calls them out; the hue lock is available to every other actor
  material via userData.kcaMetalTint (bosses' plate / chainmail would benefit — told the teams on _coord-C2.md).

## Wave C2 r6 (iter 6) — board r5 6.92 FAIL (Muse 7.17 / Sol 6.92 / Opus 6.67) → VALUE RANGE: polished metal, not painted ceramic

Board r5 credited the hue lock (colour stable at every angle, grey-blue wash gone, Grudgebrand warm steel with a dark
fuller, Dawn gold) and was unanimous on the gap: the metals read as PAINTED CERAMIC — the Copper Ax a uniform pale
salmon head with a wide near-white edge band and pale teal runes (no dark body, no highlight in any of 12 frames), the
select weapons flat matte with no brazier highlight, Dusk flat lavender on select / neon royal blue in play, Dawn broad
colour bands. Refs: hero_weapon_materials.png (copper ax = dark red-brown body, bright pink-orange edge, DARK recesses).

- ROOT CAUSES (measured, not guessed): (1) a polished vertical flat seen from the game camera mirrors the SKY — stage 1's
  sky is a near-uniform violet, so the IBL filled every cheek with the same mid value and the r5 lock (floor 0.5 x albedo)
  then lifted whatever was darker up to that mid: one value. (2) The select set's sky is near-black (env 0.22): a metal
  texel there reflects nothing, the lock floors it at the albedo → flat paint; the braziers sit BEHIND the heroes and
  cannot mirror into a camera-facing flat at all. (3) The r4/r5 bakes carried a PAINTED specular band + bright-copper lift
  + a 2.6 cm warm-white edge band — fixed pale stripes that print the same in every frame. (4) Dusk's lock re-tinted the
  whole lit range to a blue-violet albedo chroma → saturated royal blue at high luminance.
- ENGINE (src/render/characterLook.js, my lock block only; CHANGELOG_SHARED; cache key |kcaChar7 with the VFX team's
  parallel contact-fill edit): per-material VALUE-RANGE controls, 0 / 1 = r5 behaviour for every other actor material:
  · `kMetalEnv` (new per-material uniform, material.userData.kcaMetalEnv, default 1) scales the IBL specular on metal
    texels BEFORE the lock; the energy taken away is handed to a POLISHED KEY STREAK — a soft lobe (exponent 16 → 5 by
    roughness) where the reflection vector meets the actor key, so a turning bit / bevel sweeps a hot streak instead of
    mirroring a structureless sky (0 at kMetalEnv = 1).
  · `kMetalTint.w` = contrast: the lit luminance is expanded about the albedo's own luminance (pow(lit / albedo, 1 + w)),
    so recesses / the shadow side go DARKER than the albedo and the streak hotter, a texel lit to its albedo is unchanged;
    the floor (y) applies after the expansion.
  · anim/retarget.js: per-weapon tables — copperax [0.85, floor 0.22, desat 0.6, contrast 0.7] env 0.4; grudgebrand
    [0.85, 0.3, 0.5, 0.45] env 0.6; dawn [0.85, 0.24, 0.55, 0.6] env 0.45; dusk [0.5, 0.24, 0.8, 0.6] env 0.45 (half the
    neutral scene-lit colour passes + strong highlight desaturation = grey-violet steel, not royal blue). A/B hooks
    `&mtint=s,f,d,c` and `&menv=x`.
- SELECT (src/ui/select3d.js, UI-owned, 3 additive lines: import + `applySelectWeaponEnv(game, heroes)` after the hero
  loop + its dispose; posted on _coord-C2.md, logged in CHANGELOG_SHARED): NEW src/render/weaponEnv.js gives ONLY the
  four hero weapon materials (per-instance clones, AssetLoader.weapon → cloneMats) a small reflection PMREM of the
  barrow set — cool slate vault above, warm brazier glow low on both sides, two warm soft boxes high in front where the
  chosen-hand spot sits, a cool back lamp — rendered once at set build at the set's env resolution (same cube-UV program
  variant as the scene environment → no new program), disposed with the set. No light / camera / hand / floor change.
  `&wenv=0` = off. Probe progress/tmp/c2r6/select_env_probe.mjs: all four materials carry the env, patched, tint set.
- BAKES (Blender, visual only; grip / offhand / blade_tip / bit_edge nodes, hafts, hit boxes unchanged):
  · Copper Ax (build_weapon_copper_ax.py): darker, more saturated mid copper 182/74/26 (r5 212/96/38), copper_deep 98/34/14,
    the painted specular band 0.5 → 0.12 and the bright-copper lift 0.40 → 0.22 (real highlights come from the lights now),
    DARK OXIDISED RECESSES: an 'oxide' paint halo (r +5 mm, soft 5 mm) round every knot ring, knot tail and rune stroke +
    cavity term → 54/20/11 tarnish, rougher, slightly less metallic; cheeks rough 0.20-0.30 (r5 0.30-0.42); the forge-welded
    edge band 2.6 → ~1.3 cm and now a POLISHED pale-copper bevel 246/214/192, metal 0.92, rough ~0.14 (r5: a warm-white
    0.7-metal border); rune teal 36/176/150 → 22/132/112 and the glow 0.16/0.78/0.64 → 0.10/0.52/0.42; bake-post cavity
    tint 0.5/0.36/0.3 → 0.30/0.20/0.16.
  · Dawn & Dusk (build_weapon_dawn_dusk.py): a fuller-to-edge VALUE GRADIENT on every flat (dark at the back / fuller
    side, lighter toward the cutting bevel), the bevel plane RAMPS from a mid tone at its inner line to the bright colour
    next to the honed edge (a bright bevel LINE that holds the hue, not a flat pale band), glossier (rough 0.32-0.34 flats,
    bevel -0.14, edge -0.16), bake-post cavity tint → 0.34/0.26/0.24. Dawn: face 112/64/12, bevel 184/128/36 → 252/196/70,
    fuller 196/134/52. Dusk: face 104/86/130 (fast1's 92/84/128 printed dark NAVY under the stage-1 blue shadow grade),
    bevel 132/112/174 → 218/200/246, fuller 48/32/84, silver edge.
  · Grudgebrand: bake unchanged (board credit); engine floor / contrast / env + the select env only.
- NOT changed: Dawn / Dusk edge-on spin ticks (light_3 / jump_attack pirouettes). The r5 probe already showed a 360° spin
  with the blades out must sweep the flat through the view axis somewhere (the ticks only MOVE with extra wrist roll);
  the Seraphine builder is editing her head / hair in parallel, so hero_seraphine.js is untouched this round.
- NEW TOOL tools/value_range.mjs: per probe frame, pixels in the weapon's hue band inside the grip/tip/bit box →
  luminance p10 / p50 / p90, dark (< 0.22) and bright (> 0.62) fractions, 3-VALUE verdict (p10 < 0.22 AND p90 > 0.62).

### r6 RESUME (2026-10-24, after the 23 Oct overload) — release bakes + evidence pass

The r6 engine work (characterLook kMetalEnv / key streak / contrast, retarget.js tables, weaponEnv.js + the 3 additive
select3d.js lines) and the FAST bakes were in the tree at commit 129f918; the release wrapper had queued 4.5 h behind the
two hung enemy releases and never ran. Resumed on the restarted machine (3-Blender cap, memory gate).

- RELEASE BAKES (one each, sequential, both acquired a slot at once on the fresh machine): Copper Ax 139 s, res 1024, 2900
  tris, UV fill 39.2 %; Dawn 62 s + Dusk 50 s, res 1024, 2356 tris each. Grudgebrand untouched (r5 release GLB). Anchor
  nodes identical to r5: copperax grip_main 0 / grip_offhand z -0.34 / head_tip z 0.795 / bit_edge (0, -0.36, 0.56);
  dawn + dusk grip_main 0 / blade_tip (-0.165, 0, 0.936); blade widths 12.0 / 13.9 / 16.5 / 9.9 cm unchanged. The
  Dawn/Dusk script had one edit after its fast bake (Dusk face 92/84/128 → 104/86/130, the fast1 navy fix) — this release
  is the first bake of that value. No tracebacks. rel-anchors-{gorrim,brann,seraphine} (showcase close cam — the
  predecessor's script pointed the showcase-only scenario at stage=test, fixed): every hand PASS, trail tip 1.9–4.0 cm
  from the node, bboxes unchanged (ax 0.091 × 0.819 × 0.721, Grudgebrand 0.744 × 1.265, Dawn/Dusk 0.27 × 0.936).
- VALUE RANGE (tools/value_range.mjs on the release probes, 12 frames f0..f55 step 5, p10/p50/p90 luminance of the
  weapon's hue band inside the grip/tip/bit box; 3-VALUE = p10 < 0.22 AND p90 > 0.62). r5 numbers from the r5 release
  probes with the same settings:
  · Copper Ax (hue 5–45, sat ≥ 0.3): r5 1/12, p10 .21 / p50 .38 / p90 .62, dark 12 % → r6 3/12, p10 .18 / p50 .30 /
    p90 .58, dark 24 %, bright 11 %. The DARK side landed (p10 and p50 down, a quarter of the head below 0.22 — the oxide
    recesses and shadow cheek); the strict bright test still fails on 9/12 frames because the hot pixels are the pale
    polished bevel (246/214/192) and the desaturated key streak, which the sat ≥ 0.3 filter throws away; at sat ≥ 0.12 the
    p90 is 0.62 on the nose. Visually (rel-gorrim-12-angles-2x.png) every frame shows dark oxide brown, mid copper and a
    bright bevel / cheek streak; the streak travels (f15 upper bit, f25–f30 lower bit, f45 cheek).
  · Dawn (R, hue 25–60): r5 1/12 (p10 .32 — no darks, "broad bands") → r6 6/12 with p10 .22 / p50 .44 / p90 .68 (pad 15),
    9/12 with the default box; dark face + bright bevel line + highlight read in the strip.
  · Grudgebrand (R, hue 0–60, sat ≥ 0.08): r5 2/12 → r6 3/12, p10 .18 / p90 .58 (engine floor/contrast only, bake
    unchanged) — warm steel, dark fuller, lit edge.
  · Dusk (L, hue 200–300, sat ≥ 0.1, --lmin 0.04 (new tool option: the L-hand box of a dark-clothed hero is full of
    near-black texels)): r5 4/12 p50 .42 → r6 1/12 p50 .17, p90 .37. Dusk is now a DEEP INDIGO with a bright edge/bevel
    streak (rel-seraphine-dusk-f25-2x.png): a clear value step DOWN from the mauve ground and a hue-holding bright edge,
    but not the "greyer violet steel" asked for, and dark in most frames. A/Bs that did NOT move it: lock 0.85 for the
    whole vec4 (more saturated blue-violet, 4/75), menv 0.8 (3/75, p50 .17). The saturation is baked (face 104/86/130
    through the stage-1 blue fill), so the fix is bake-side: a lighter, greyer face (~126/118/140) + lighter fuller —
    next round, not a second release this round.
  · Engine A/Bs on the ax (fast bake, URL hooks): menv 0.25 and contrast 1.0 both reproduce 3/12 with p10/p90 within
    0.01 of the shipped values — the knobs are not the limiter; tables unchanged.
- SELECT: rel-select-weapons-2x.png (showcase select) + rel-select-bothready-weapons-2x.png (UI's both-READY scenario,
  Brann / Seraphine / Gorrim on their hands). With the weapon env every blade shows a lit bevel band and a darker fuller /
  face (Grudgebrand lighter left bevel, Dawn bright bevel line, Dusk pale edge, ax darker body + lighter cheek), but it is
  a soft gradient, not a crisp brazier streak. New hook `&wenv=<x>` (weaponEnv.js) scales the env intensity: 2× / 3×
  (progress/tmp/c2r6/select-wenv-1-2-3.png) only lift the ax cheeks paler and barely touch the blades — the hue lock
  re-tints and floors the reflection, so intensity is not the lever; shipped 1.0 kept. Next: a tighter, hotter soft box
  in ENV_FRAG placed where the stand poses' bevels actually mirror (per weapon), or a tiny rim light on the chosen hand.
- CLIPS: rel-probe-{gorrim,seraphine,brann}/clip.mp4 (75 f) — clipcheck 0 freeze / 0 flash / 0 blank; spikes only on the
  hitstop/contact frames (gorrim f18–20, f45–46, f54–55, f65–67; seraphine f70–71; brann f47–48 — hit flashes).
- PERF: perfbench --dev S1 combat gorrim, A/B cand (r6 values) vs base (`&mtint=0.85,0.5,0.5,0&menv=1&wenv=0` = r5
  lock, no streak, no select env): ≈1650 Ti 7.28 vs 7.28 ms, ratio 0.995 [0.993, 1.002], 165 calls, 0 new programs
  (perf-ab/summary.md). Select screen (select_hands_perf.mjs, 1920×1080 high): wenv on 9.07 / off 9.07 ≈1650 Ti ms, 77
  calls, 59 programs both, texVis 297 vs 291 MB (the 256 px PMREM).
- EVIDENCE (progress/shots/hero-weapons/c2r6/): rel-gorrim-12-angles-{1.5x,2x}.png, rel-gorrim-turn-2x.png (12-frame
  game-cam turntable), rel-<hero>-{windup,swing,contact,follow}-{native,2x}.png + rel-<hero>-strip-2x.png (unflashed
  wind-up / swing + contact + follow-through per hero), rel-seraphine-dusk-f{3,25,40}-2x.png, rel-select/shot.png,
  rel-select-weapons-2x.png, rel-select-bothready/both_ready_b.png + rel-select-bothready-weapons-2x.png,
  r5-vs-r6-2x.png, rel-probe-*/clip.mp4 + value_range.json, rel-anchors-*/anchors.json, perf-ab/, perf-select-wenv{0,1}/.
- Machine: one Blender of mine at a time, ≤ 2 captures at a time; every capture / Blender / perfbench I started has
  exited (checked with ps by PID); the two enemies-art-3 lineup captures alive at the end are not mine.

## Wave C2 r7 (iter 7) — round 14, Astra implementation

### Checkpoint A — measured cause and first candidate
- Read r6 board/evidence and material/closeup refs. No subagents, no git mutations, no hero/shared Blender-library edits. Coordinated characterLook/retarget ownership with Seraphine, VFX and UI.
- Baseline production bundle captured before engine edits at public/_bench/hero-weapons-r7-base. Live GPU fragment probe at the stage-1 game camera: polished metal texels (roughness < .26, metal mask > .8), n1135; roughness p10/.50/.90 .156/.219/.254; physical lobe exponent 481/860/1998. Reflection-dot-key p90 .127; old streak p90 3.5e-13. Physical peak34.8 is capped to final HDR1.0 by actor shoulder (knee .65/max1). Actual key direction [.777,.452,.439], colour [1.2,1.076,.968]. Evidence specular-live/specular.json. First specular-before run used an independently imported uniform module for metadata (defaults); superseded by specular-live which reads the actual compiled material uniforms.
- Candidate: uniform opt-in finite soft-box reflection with local blade coordinate and view-space blade-axis phase, bounded independently after the body shoulder. No clock/animation edits, no lights or draws. Select uses the same reflection and lowered environment fill. Fast bakes: Grudgebrand darker face/gradient, brighter bevel; Dusk greyer126/118/140 face and lighter fuller; Copper Ax teal cavity darkening inside the inlay plus the existing outer oxide.
- Extending value_range with pale low-saturation candidate pixels + blade-only depth masks/along-blade centroid. Existing hue statistics retained; unmapped bounding-box pale results explicitly aren't proof of a weapon glint.

### Checkpoint B — candidate review and evidence method
- First glint candidate was visibly too wide/glowy. Narrowed local band .075→.038 blade length, radiance cap2.5→1.35, removed the flat centre, and cubed the roughness eligibility so honed bevels lead the reflection. Final shader retains a zero-strength branch on all non-weapons (including vertex phase math); no additional material variant/light/draw. Dusk hue-lock .85/floor.22/desat.8/contrast.6; release fuller64/58/78 (lighter/greyer than r6's48/32/84), face126/118/140.
- New tools/scenarios/weapon_read_metal.mjs adds depth-tested blade-only masks to the unchanged weapon_read_probe input sequence. Offscreen stage depth + a tiny polygon offset on the measurement-only blade draw avoids equal-depth numerical holes; R encodes local blade length, G across, B/A coverage. Runtime rendering unchanged. tools/value_range.mjs retains hue results and adds pale highlights (luminance≥.78, sat≤.25), local centroid, whole-blade values and `--mask 0` legacy-box comparison. Hitstop excluded from the pale-highlight acceptance count. Masked and legacy numbers are labelled separately.
- Important board-metric correction: weapon_read_probe.flat (r6 Grudgebrand ~.95) is |flat normal·camera|, NOT the fraction of flat shading. A lower value means the sword turns edge-on. No attack/wrist/anchor edits were made to chase that number; luminance range and travelling hotspots are the material criteria.
- One release per weapon script, sequential through blender-run. No scripts in blender/lib or hero meshes changed. Final release evidence pending below.
- Perf checkpoint: full before-bundle A/B finished; Gorrim S1 combat7.37→7.47ms, S5combat8.81→8.81, S5cast10.06→10.15, S5boss9.67→9.96. This is NOT isolated weapon cost: S1 calls165→164/tris1154k→1171k and S5boss118→125 calls reflect concurrent world/VFX changes. Both have0combat/boss runtime programs and1cast program (pre-existing storm program in both). Identical-current-tree A/B is queued, using a private Vite transform that removes ONLY the glint fragment block/vertex varying from the baseline, same assets/settings/code otherwise; Brann+Seraphine two-player workload. Avoids touching or swapping any shared source/assets for performance tests.
- RELEASE completed: Grudgebrand176s, Dawn48s/Dusk34s, Copper Ax153s, no tracebacks. GLB contract compares all named anchor transforms and mesh POSITION bounds/counts against HEAD r6: identical ×4. Validator PASS Grudgebrand/Dawn/Dusk; Copper Ax has the same PRE-EXISTING generic sword-rule failure as r6 (`+Y reach > 2.5× negative pommel reach`: .819 vs .497). Axe grip/node/bounds/triangle/texture checks pass; baseline validation retained, no geometry changed to satisfy a sword-only heuristic. Exported triangles: Copper Ax2890 (script pre-export2900); others in validate-*.json.

### Checkpoint C — final combat results and cross-team verification repair
- Copper Ax final12-frame sample f0,5,…55:9/9 unflashed frames carry≥3 masked pale pixels (30–157 pixels in those poses), local centroid .565→.846 along the head. Masked whole-head unflashed p10/.90=.119/.663, bright14.6%. All60:45/46 unflashed frames have pale pixels; whole-head unflashed p10/.90=.113/.648. Hue-only metrics remain separately reported because they deliberately reject the neutral peak.
- Grudgebrand:44/45 unflashed frames carry pale pixels; unflashed hue-filtered p10/.90=.247/.862. Whole-blade p10/.90=.050/.570, bright8.4%, only12/43 unflashed three-value frames: the fuller/shadow side are now dark and the moving hotspot is clear, but the whole-blade p90 target is NOT universal (windup f2=.515, swing f3=.628, follow f8=.500). Geometric flat stays~.95 by design. No blanket acceptance claim.
- Fixed-scene S5 A/B (same page/frame, uniform switch) initially hit a parallel Earth regression: CutIn.show's new this.update(0) may hide()/null active, then `this.active.snapshot=true` threw. First capture preserved and cast result rejected. Reported on coord, waited; Earth posted FINAL with line still unguarded. Smallest additive repair: `if(this.active)` before snapshot assignment, CRLF retained, CHANGELOG_SHARED+coord updated. No target selection/render change. Retrying once. tools/scenarios/weapon_anchors also accepts a real stage hero now, allowing checks after the metal probe without loading a second page.
- Grudgebrand follow-up from that measurement: use existing material.color=1.35 (linear, idempotent per-weapon assignment) to raise the pale bevel response while retaining the baked black fuller and face gradient. No shader/geometry/bake change, no additional release. Pre-lift evidence retained in rel-brann-prelift; rerunning the canonical Brann strip/clip. This uniform-only polish follows the shader A/B, so no new program path is introduced.
- S5 fixed-frame retry after the null guard: RTX5070,0page/console/game errors,0GPUevents,12clean on/off samples per phase,0newprograms. Glint on/off ≈1650Ti: combat10.780/10.733, cast11.491/11.497, boss10.123/10.099ms. Tiny differences (<.05ms) reported rather than a claim of a GPU win. Earlier full-shader identical-code A/B still has sampled scene differences in cast (154 vs152 calls), so its +.09ms is not isolated shading cost; same-census S5combat10.15/10.15 and boss9.86/9.77 with CI[.990,1.014]. These samples do NOT clear the global worst-case S5 boss peak >12ms reported by Performance/Earth.
- Release Dusk whole-blade mask:23/59 valid three-value frames (one nearly occluded frame of60), bright19.3%; unflashed16/47, bright17.3%, p10/.90=.131/.636. Pale highlight47/48 unflashed frames. Strict violet hue filter still excludes ALL neutral highlights (0/59 three-value); reported separately, not represented as passing that old hue-only test. Visual strip shows neutral violet-steel face, dark fuller and narrow bright reflection; select consistency still being checked.
- Long final-evidence shell session ended143 after writing all three release combat packs and starting/queueing select (no active owned process remained). Resumed only outstanding Brann uniform-lift recapture + select/perf/remaining Gorrim anchor capture in two short jobs. No completed bakes or other combat captures repeated.

### Final release outcomes (canonical evidence under progress/shots/hero-weapons/c2r7)
- Grudgebrand after the colour1.35 follow-up: unflashed whole blade p10/.90=.082/.616, bright9.2%;43/45 unflashed frames carry pale pixels, local centroid .336→.872. Whole-blade three-value is12/43 unflashed, so the bright target is an aggregate and NOT every pose. Strict warm-hue p10 increases because it selects mainly lit bevels; whole-blade mask includes the neutral dark fuller. `rel-brann-prelift` is superseded.
- Dawn:47/48 unflashed pale frames; whole-blade unflashed p10/.90=.139/.692, bright14.3%,33/47 three-value. Dusk numbers above; brighter neutral highlights are reported independently of its violet hue band. Both retain edge-on pirouette ticks (no attack clip edits).
- All live anchor checks PASS: Gorrim3.99cm, Grudgebrand3.79cm, Dawn/Dusk1.87cm. Named node transforms and mesh position bounds/counts match HEAD across all four GLBs; same hit volumes/rig/weapon dimensions.
- Clips `rel-{gorrim,brann,seraphine}/clip.mp4`:0freeze/0flash/0blank. Spikes5/9/7 respectively, ALL on recorded hitstop ticks (Brann includes receiving a knockdown; Seraphine includes hitstun). Inspected before/after sheets motion-spikes-*.png; no independent glint pop flagged. Canonical combat reports: RTX5070,0page/console errors,0GPUevents.
- Select uses existing hook, no select3d change: lower reflection centre for raised Grudgebrand/Dawn (.50/.72 of the stage length) because their old highlight landed above canvas/under title; Grudgebrand strength1.8, Copper Ax body colour.65. Dusk is neutral violet-grey in select and cooler blue-violet in stage; lighting still changes value/hue slightly. UI notified: Grudgebrand tip extends above the canvas in both-ready, unrelated to glint; preserved pose/camera ownership. Rotation test explicitly tilts only weapon meshes ±18° about local Z through the grip, keeping real select lighting/camera; it is diagnostic, not a new animation.
- FINAL both-ready select: `select-final-aim/both_ready_b.png` (1600×900) + `select-weapons-2x.png`; perf at1920×1080 in the same frozen set: glint on9.503/off9.587ms≈1650Ti,12clean each,0newprograms,0page/console errors/GPUevents. No claimed speedup; the material branch is below measurement noise. Grudgebrand's select streak remains softer than the other three; its offscreen tip remains a UI/pose limitation.
- QA correction: first select-turn attempts changed Euler angles on GLB meshes with cached local matrices, so their screenshots did NOT actually tilt. Superseded for rotation proof. tools/scenarios/weapon_select_turn.mjs now explicitly updateMatrix/updateMatrixWorld and writes per-frame rotation.json; final `select-turn-verified` is the canonical diagnostic. No shipping code change from this QA correction.
- FINAL QA correction/outcome: use `select-turn-roots` ONLY. Earlier exact-mesh-name matching found0 because the named weapon nodes are roots; the corrected diagnostic selects all four live hero weapon roots, updates matrices, asserts4 roots and different first/last matrices, and records12 actual tilts. All four move; Grudgebrand's streak is clearly brighter at some angles. Latest UI stand pose (changed concurrently) also places its whole blade inside the canvas, unlike our earlier both-ready capture. No UI/pose code edited here.
- Final blade-mask refinement: exclude Grudgebrand's raised guard horns via encoded local across coordinate `--across .13` (blade max half-width .1185m). Authoritative unflashed whole-blade p10/.90=.112/.623, bright9.6%,13/43 three-value;43/45 unflashed pale frames. Previous .082/.616 included a few horn texels and is superseded. New probe applies this bound at render time; existing final PNG masks are filtered identically by value_range. Warm-hue-only metric excludes the neutral dark fuller and is not the whole-blade result.
- Final pack: `progress/shots/hero-weapons/c2r7/pack.json` (canonical files, images, clips, exact measurements, exclusions, hashes and limitations). Both-ready+1920select A/B `select-final-aim`:9.503/on vs9.587/offms,12clean each,0newprograms. S1 two-player shader A/B8.62/on vs8.71/offms, ratio.993 CI[.982,1.016],same171calls/1.213Mtri; Gorrim full-tree comparison7.47 vs7.37ms includes concurrent world edits. No overall art/budget PASS claimed; independent board next.
- Cleanup: ps capture/blender/chrom/perfbench audit saved; no owned capture, Blender, ffmpeg or perfbench process remains. No server/display started, no git mutations/commit, no subagents. All required work and verification completed; status → critic iter7.

## Wave C2 r8 (iter 8) — round 15, Astra implementation

### Checkpoint A — reflection shape and material previews
- Read round rules, r7 board/evidence and both reference sheets. Coordinated weapon renderer/retarget ownership with Seraphine and UI; no hero clip/mesh or blender/lib edits.
- Replaced the full-width transverse band with a longitudinal Gaussian footprint whose centre/width/intensity use the real actor key/view half-vector, blade curvature and roughness. Added N.L/N.V fade for turned-away/edge-on poses; material uniforms share the actor program. Bounded broad body reflection separately so Copper Ax/Dusk cannot wash to peach/white. All are candidates pending live review/perf.
- Grudgebrand fast painter preview: darker shadow half, smoother reflective flat; removed uniform 1.35 colour lift. Copper fast preview: deeper HI-only ring channels and dark inner walls/lit lip; LO sculpt and anchor nodes retained; deeper red-copper body and reduced teal emission.
- First capture failed during shared :5190 outage (net::ERR_NETWORK_CHANGED). Reported on coord; orchestrator restored server at00:11:59UTC. Retrying canonical previews through capture.mjs; no server started here.
- Added paired same-frame reflection-on/off QA plus reusable depth-tested blade masks for select/play comparisons. Measurement distinguishes the actual hotspot from static pale bevels. Shader syntax/build checks passed; game/GPU checks pending.

- Preview review: Grudgebrand now has an edge-aligned soft hotspot and visibly dark side; no transverse bar in40frames. Both first preview reports RTX5070/0pageErrors/0consoleErrors/0GPUevents. Copper HI grooves exposed a pigment-volume bug: deeper cut fell below the old teal paint volume. Fast2 moves the paint into the new channel and softens the lip. Dusk select median RGB(.322,.302,.373), hue255°, value.373 (play pending).
- QA correction: first paired glint on/off test called game.advance(0), which reruns animator/IK and changed pose between shots. Its delta/mask numeric results are REJECTED. Corrected probe calls renderer.render(0) only, preserving transforms; first Grudge visual sequence remains diagnostic only. Final release capture will use corrected probe.

### Checkpoint B — release contracts and final capture
- ONE release each: Grudgebrand198s/7.6GB peak; Copper Ax167s/6.9GB peak. All named node transforms and mesh POSITION bounds/counts identical to pre-round GLBs ×4. Sword/sabre validation OK; Copper Ax retains the pre-existing generic sword +Y reach-ratio failure (.819 vs .497), all other checks pass. No geometry/anchor/hit-volume or rig change.
- Grudgebrand final60frame probe RTX5070/0errors/0GPUevents, live anchors pass. Whole-blade unflashed p10/.90=.039/.550, bright6.4%;12/52 meet the old p90-based three-value rule (small hotspots intentionally cover less than10% of many poses). Corrected on/off paired transforms invariant; selected12unflashed f12–23 includes absent hotspotf22 and movement along edge. Clip0freeze/flash/blank; hit/knockdown spikes under review.
- UI changed select camera to fov35/lookY1.9 and added hero light grades. Requested weapon exclusion from those skin grades; final select pending. Retuned finite Grudge reflection to mid-blade under new framing (-.18 offset), rather than old offscreen-camera compensation (-.52). Stage shader/measurements unchanged by select aim.
- Transient missing Seraphine in select-preview2 was not reproduced by fresh diagnostic or her builder: all matrices finite, body+blades present. Rejected that preview; no hero/pose repair made here.
- Frozen A/B: one source snapshot, old/new weapon runtime only (characterLook,retarget,weaponEnv),247 common immutable asset files, identical release weapon geometry. Private bundles served via shared5190. Initial queued perf cancelled before measurement to correct perfbench dir- URL prefix; no output reused. Final stage1/5 combat/cast/boss sampling underway.

### Checkpoint C — final reflection and performance
- Copper face-gate correction: local bevel normals can still face the camera while the whole head turns away. Added a vertex scalar for actual flat-to-camera-ray facing (the old QA flat metric uses the central camera direction and misses perspective); final fade .82–.96. Final capture `rel-gorrim-facing` is authoritative; `rel-gorrim`/`rel-gorrim-final` superseded. f32–36 flat-ray .65→.783, hotspot absentf36; selected12unflashedf34–45 also includes absentf41. 0clippedwhite pixels; dark copper remains chromatic, inner teal walls/lip visible. Whole-head unflashed p10/.90=.047/.458, bright4.2%,2/50 old p90-three-value: small hotspots are below10% in most poses, reported without claiming that legacy metric passes. Clip0freeze/flash/blank,6motion spikes under review. No additional bake after the single release.
- Grudge final core median elongation4.98 along/across in blade metres,0clippedwhite pixels. All corrected probes assert identical weapon/camera matrices and tick between reflection-on/off images.
- Frozen main A/B (Brann+Seraphine): S1combat8.14/8.14,cast8.62/8.62,boss8.43/8.33; S5combat11.30/11.20,cast11.30/11.30,boss10.34/10.53ms≈1650Ti. All12rows12clean,0newprograms,CIs include1. S5boss116vs120calls means no isolated speedup claim. Main shader benchmark precedes ONLY the final axe-facing constant .62/.84→.82/.96 (same arithmetic, no effect on these two heroes); explicit Gorrim follow-up on final bytes:7.28/7.18ms,ratio1.004CI[.993,1.011],same158calls/833ktris. Both Gorrim variants show1 common ShaderMaterial(uT/uA/uCol/uHot) transition (storm signature),0weapon program delta. CPUmax remains over budget; no global PASS or GPU win claim.
- Owner created team servers at00:46:44UTC; Heroes remain assigned5190. No server/display started or stopped here. Seraphine's ONErelease queued; final body-dependent evidence waits for atomic promotion.

- Final UI pose exposed Dusk mismatch again (READY raises Dusk; preview idle comparison was insufficient): select V.678 vsplay.416. Select-only fixed colour multiplier tuned separately; final check pending. Grudge frontal key put the Gaussian centre in the rough fuller (localx−.030); select-only reflected-image across scale now places it on the honed bevel, maintaining actual key-angle travel.
- Copper fullface f31 remained peach despite the tighter hotspot. Trial raising the ORM metal floor did NOT solve it; that trial is reverted (GLB/ORM restored from this round’s own release backup, no git restore). Final correction limits broad copper body energy to.75×albedo instead of2.2×, reserving the high peak for the finite hotspot. Source still reproduces the original single release. Prior field notes proposing partial dielectric texels as cause are superseded; no claim that the metal-floor trial fixed the issue.

### Final outcomes — authoritative pack `progress/shots/hero-weapons/c2r8/pack.json`
- Canonical captures: `rel-brann`, `rel-seraphine` (Seraphine release7091e463), `rel-gorrim-body`, `select-identity`. All RTX5070,0page/console/game errors,0GPUevents. Earlier copper/select trials are explicitly excluded in the pack. All15 combat clip spikes lie on recorded hitstop frames (attacks/receiving hits); before/after sheets inspected. All3clips0freeze/flash/blank.
- Every weapon has12CONSECUTIVE unflashed frames at native1x and nearest2x, with a moving/reshaping hotspot AND an absent frame: Grudge f12–23(absent22), Dawn21–32(absent21), Dusk19–30(absent21), Copper40–51(absent40). The longitudinal Gaussian has no transverse full-width band; sword core elongations ~5.0/4.4/3.8 (Grudge/Dawn/Dusk). Copper has a compact bit-face reflection and stays red in the formerly peach f31. Full60frame sequences and depth masks retained, including every contact pose.
- FINAL Dusk READY-vs-play match: HSV-value difference+0.94%, sRGB median-luminance difference+6.39% (both inside±15%), same violet-steel hue family. The earlier scalar-only match passed HSV but missed luminance; final select-only RGB(.12,.105,.16) compensates the warm set without altering stage material. Comparison panel and JSON report both measures.
- FINAL select reflection: Grudge across-image placement puts the key on the bevel instead of the rough fuller; select source-radiance8 is bounded by the same1.5hotspot shoulder and keeps true angle fade. New UI camera includes the entire tip. Both READY labels settled on UI clock; all4roots physically tilted through12poses (rotation matrices asserted changed). Final select9.567/on vs9.539/offms≈1650Ti,12clean each,0newprograms (<9.64). Canonical `select-identity/select.png` +2xweapon/turn crops.
- FINAL copper shader body-energy follow-up uses original single-release GLB/ORM (no metal-floor experiment retained). Frozen exact-final Gorrim A/B: S1combat7.28/7.18ms,ratio1.008CI[.999,1.020],same158calls/833ktris; S5combat8.81/8.81ms,ratio1.002CI[.990,1.011],same111calls/821ktris. S1commonstorm transition1inBOTH, S5zero;0weapon program delta. Earlier main Brann+Seraphine6phase A/B covers unchanged sword/sabre paths: all12rows0newprograms, max11.30ms; S5boss census differs so no isolated speedup claim. CPU-max budget remains open.
- All4weapon node transforms and geometry POSITION bounds/counts unchanged from round start; live hand anchors pass. Grudge/Dawn/Dusk validators OK; Copper retains ONLY the pre-existing generic sword +Y reach ratio failure, baseline validation saved. Geometry, grip/other named nodes, hit volumes, hero rigs/clips and shared blender/lib untouched. ONErelease per changed builder; no subsequent bake. The normal-baked deeper channels are in the source and final copper textures.
- Metric limits remain explicit: small hotspots occupy under10% of many poses, so legacy whole-blade p90 three-value is not universal; all4value-range JSONs are included (including Grudgebrand). No art-board PASS or global CPU/performance PASS claimed. Paired image tests assert no camera/weapon/tick movement; whole-blade masks exclude occluded pixels.
- Final checks: JS syntax, Python compilation, diff whitespace, asset contract, all capture reports, clipcheck, rotation invariants, Dusk HSV+luminance thresholds and select budget passed. Process audit contains other teams' running tools only; no owned capture/Blender/perfbench/browser remains. No server/display started, no git mutations/commit, no subagents. Status → critic iter8.

## Wave C2 r9 (iter 9) — round 16, Claude Sonnet 5.5 (took over from Astra / Fable)

Board r8 7.0 FAIL. Fixes in the brief's order. No Blender bake this round (every change is shader / uniform / material scale; GLBs, anchors, hit volumes, rigs, clips untouched).

### 1. Copper Ax hotspot at the game camera — DIAGNOSED, then fixed
- Method: temporary debug outputs in the characterLook glint block (since removed; tmp scripts in progress/tmp/c2r9/, strips in progress/shots/hero-weapons/c2r9/dbg/) writing each gate to colour at f25-35 of the heavy, plus a numeric replica of the vertex stage (progress/tmp/c2r9/sim: half-vector components, key / view, uniforms per frame).
- ROOT CAUSES (measured, not tuned): (a) the r8 axe footprint was TINY at game scale: Gaussian length 0.033-0.075 m x width 0.025-0.058 m on a 0.72 m head that is ~80 px wide at the stage-1 camera (~1.1 px/cm) = a 4-8 px speck, only on ONE signed edge (z = +0.24 by the sign of the half vector), so `spot` was ~0 over the whole head in every debug frame (select hides this: the camera is ~4x closer and the weaponEnv PMREM mirrors broad soft boxes); (b) the r8 face gate smoothstep(.82,.96) of the vertex flat-to-camera term closed at f31-36 (flat .55-.72 as the head turns through ~50 deg) = "absent" through the second half of the board strip; (c) kwAlign smoothstep(.58,.95) dropped to .35 at f33-35 (N.H .75).
- FIX (src/render/characterLook.js glint block, axe branches only — every term is mix(sword, axe, kWeaponGlint.w), the sword path is arithmetically unchanged; src/anim/retarget.js copperax shape.z 0.72 -> 0.88): BOTH bits carry a streak along their cutting edge (across = |z|, edge at 0.30 m, the key-side bit brighter via sign(z)*half.z); Gaussian length 0.30-0.42 x head span (~13-18 cm) x width 0.050 m; the along-edge centre travels with the real half vector (0.55 + 1.1*half.y, clamped); flat gate smoothstep(.38,.70); align gate smoothstep(.40,.88); amplitude 1.35 (swords 1.5), chroma kept 0.88 so it reads warm copper-orange, not peach. Body-energy clamp (0.75 x albedo) unchanged -> the red copper body stays dark.
- RESULT (same probe, stage 1 Gorrim, 75 frames, depth-masked): board metric (whole blade) three-value 0/75 -> 30/75 (unflashed 26/66), p90 .413 -> .536, bright 1.9 % -> 8.7 % (unflashed 7.1 %); hue-filtered head 0/75 -> 40/75, p10/p50/p90 .109/.261/.555, bright 2.8 % -> 10.3 %. 0 clipped-white pixels; "peach-ish" (L>.7, G>.62, sat<.45) 0.8 % -> 5.0 % (my first, wider/hotter candidate was 8.8 % and visibly pale — rejected). Visual (ax-12-unflashed-2x.png, ax-r8-vs-r9-2x.png): a warm copper hotspot along the key-side bit edge that changes bit and slides along the edge from f25 to f36; dark red body between.
- Extra: Copper Ax normalScale 1.6 (retarget.js, `m.normalScale`) deepens the knotwork channel walls at every distance (brief item 4b: select linework -> lit lip / darker walls; visible in select-weapons-2x.png).

### 2. Grudgebrand trail card — owner: src/vfx/Trails.js (the ribbon), not the weapon
- The tan parallelogram is the greatsword follow-through RIBBON: a flat plateau profile (body = pow(smoothstep), edge cut 0.93-1.0) over a short arc = a card. CLAIMED on _coord-C2.md, additive + flag-gated: TRAIL_STYLES.greatsword gets `soft: 1` (taper 1.25 -> 1.6); soft ribbons add +2 to the along coordinate (all vertices) and the FRAG then feathers both edges and the head, lowers amplitude x0.8, alpha falloff (1-u)^2.4 (others 1.7), and caps the ribbon width at 1.1 x its own arc length (a short follow-through is a sliver, not a square). Every other style is byte-identical in behaviour.
- Result: the f3 swing is a smooth soft crescent (progress/shots/.../t6-0003.png); the f9-f11 follow-through is a small soft wedge that fades by f11 (brann-follow-through-2x.png) instead of a hard tan card. The lit bevel in the follow-through is untouched (hue-filtered blade p90 .55, 11/75 three-value, bright 10 % — same as r8).
- INCIDENT (mine): my first Trails.js edit put a backtick-quoted word inside the GLSL template-literal comment -> SyntaxError in the vfx module for ~15-20 min of shared dev-server time (captures then show [KCA:import:service:vfx]). Fixed (reworded); posted on _coord-C2.md. Lesson: no backticks inside the FRAG/VERT template strings.

### 3. Dusk in play
- retarget.js: Dusk material colour multiplier (1.0, 0.73, 1.0) in play (select re-sets its own colour in weaponEnv.js, so select is unchanged). Whole-blade median (masked, 72 frames): r8 hue 250.6 deg / sat .321 / V .416 -> hue 262.8 deg (+12.2) / sat .463 / V .424 (V +2 %, luminance family intact). dusk-select-vs-play-2x.png: play now reads violet like the select.

### 4. Select
- Brann: the r8 select shape put the finite reflection 0.29 m off a 0.12 m half-width blade (debug maps: spot 0 everywhere; shape[0] .32 was tuned for an older pose). weaponEnv.js: raised-steel shape[0] 0.12 (on the bevel) + select-only Grudgebrand tint [0.85,0.18,0.5,1.05] (lower floor, stronger contrast) -> a dark face with a lit left bevel streak on the greatsword at the READY pose (select-weapons-2x.png). Modest, not a brazier-bright line.
- Copper Ax: unchanged select colour .60 + the new axe glint + normalScale 1.6 -> darker channel walls and a lit lip at select resolution.

### Evidence / checks (progress/shots/hero-weapons/c2r9/)
- ax-12-unflashed-2x.png (f25-36, unflashed, 2x), ax-r8-vs-r9-2x.png (before / after), rel-gorrim2 (canonical final Gorrim: probe.json, value_range.json, frames, masks, clip.mp4 + clipcheck.json: 0 freeze / 0 flash / 0 blank, 4 spikes = the f18-21 contact hitstop), t7-brann (final Brann: swing + follow-through), t6-seraphine (final Seraphine incl. Dusk), select-final/{select,both_ready_a,both_ready_b}.png + select-weapons-2x.png + select-both-ready-weapons-2x.png, dusk-select-vs-play-2x.png, brann-follow-through-2x.png, base-gorrim (r8-equivalent baseline, same probe), perf-ab/summary.md, select-perf/.
- Clips: rel-gorrim2 / t7-brann / t6-seraphine clip.mp4; Brann clip has 14 flagged spike frames (hitstop f4-7, f40-43 and walk f68-74 at 3.1-3.8 x median, the latter beyond the 60 frame r8 clip), Seraphine 7 (hitstop frames 4,5,11,15-18). No freeze / flash / blank.
- PERF (perfbench --dev --baseline self --base-extra "&wglint=0", same session, Gorrim): S1 combat 7.28 vs 7.28 ms (ratio 1.002 [1.000, 1.007]); S5 combat 8.91 vs 8.91 (1.000 [0.996, 1.004]); 0 new programs (S1 shows the same pre-existing common storm ShaderMaterial transition in both). The A/B isolates the glint branch (uniform-gated); the other new terms are constant-folded mixes on the same program. Select perf (select_hands_perf.mjs, 1920x1080 high, same tree, hands included): 9.12 ms ≈1650 Ti (<= 9.64), 77 calls, 61 programs (the +2 vs r8's 59 come from other teams' UI/hands changes in the shared tree, none from the weapon edits — they add no programs).
- Anchors/nodes/hit volumes/GLBs untouched (no bake). Process audit: no owned capture / perfbench / Blender running at the end.
- Not done: Dawn / Dusk edge-on pirouette ticks (unchanged); Grudgebrand select streak is a soft lit bevel, not a crisp brazier line; the ax peak is bounded by the body clamp so f25-29 (head half hidden behind the boot / ground) show the streak on the visible bit only.

## Wave C2 r10 (iter 10) — round 16, Claude Sonnet 5.5 (board r9 7.17: Sol 7.5 / Muse 7.0 / Opus 6.83)

Fixes in the brief's order. ONE Blender release (Grudgebrand, after one fast preview); everything else shader / uniform / trail code. Anchors, nodes, hit volumes, rigs, clips untouched. Evidence: progress/shots/hero-weapons/c2r10/ (evidence/ = the board crops).

### 1. Seraphine's swing trails (src/vfx/Trails.js — `node --check` before every save)
- TRAIL_STYLES.sabre now uses the soft crescent ribbon (`soft: 1`, the r9 Grudgebrand path: feathered both edges and head, alpha falloff (1-u)^2.4, width capped at 1.1x arc length) plus: span .36 -> .30, taper 1.4 -> 1.5, persist .11 -> .085 s (the crescent is gone ~4 frames after the swing), alpha .85.
- Per-hand tint (new optional style field `handColor`, applied in `_create` unless the move/def sets its own colour): right sabre = Dawn gold ['#fff0c4','#ffb83a'], left = Dusk violet ['#e6d8ff','#8a4cff'].
- Result (evidence/seraphine-trails-r9-vs-r10.png, evidence/seraphine-trails-2x.png): the r9 hard salmon/tan cards (f10, f20-22) are now a violet crescent behind Dusk and a thin gold sliver behind Dawn, bright near the blade, fading to nothing. Every other style's code path is unchanged (copperax / club / default untouched; greatsword unchanged from r9). Checked each hero once: Brann clean heavy = soft tan/gold crescent f28-31 (rel-brann-clean), Gorrim copperax trail unchanged.

### 2. Copper Ax at 1x (src/render/characterLook.js glint block, axe branches only: every new term is gated by kwAxe / kWeaponGlint.w, = 0 for swords)
- Rim: the lit silhouette rim (kRimColor*kcd*kRimK*...) x (1 - .7*kWeaponGlint.w): the even peach "cel outline" round the whole bit is gone (the rim was most of it).
- Highlight concentrated on the KEY-side bit: kwSide .55..1 -> .2..1 (the far bit now stays dark), streak centred a little inside the edge (.30 -> .265 m) and wider (.050 -> .070 m), length .40-.55 x head span, amplitude 1.35 -> 1.8, chroma kept so it reads copper-orange.
- Face gradient (hammered copper): each face is multiplied by mix(.4,1.2,smoothstep(.15,1,|z|/.30)) x mix(.72,1.15,keySide) x a +-7 % hammer ripple (axe + metal texels only): dark toward the socket, lighter toward the edge on the lit bit, deep maroon on the far bit.
- Tuning log (visual + masked probe, 75 frames, stage 1): r9 base whole-blade three-value 29/75, p90 .535, bright 8.7 %; first try (pale gradient top 1.35 / amp 2.0) p90 .71 bright 18.9 % but the key bit went salmon-PEACH — rejected; final: three-value 39/75 (unflashed 35/66), p90 .559 (.539 unflashed), bright 10.3 %, hue-filtered head p10/p50/p90 .106/.322/.576, bright 15.2 %. Muse's p90 > .65 target is NOT reached on the whole-head metric (I stopped before peach); the visible gain is value separation: one lit copper bit with a gradient face and a dark far bit at 1x (evidence/ax-12-unflashed-1x.png / -2x.png, ax-r9-vs-r10-2x.png).

### 3. Grudgebrand forged surface (blender/build_weapon_grudgebrand.py p_blade, ONE release)
- Flat faces only (not the bevel / fuller / runes): hammer-mark patches (noise f38, cells ~3 cm; rougher +.17 and ~17 % darker), honed facets between them (f81; glossier -.09, +9 % brighter), a slow forge-scale roughness/value drift (f7). The engine's glint polish gate reads roughness per texel, so the broad reflection breaks into worked-steel patches instead of smooth parallel bands. Fuller and bevel highlight untouched.
- Release 1024 px: GLB nodes + accessor counts/bounds identical to r9 (checked), validate-glb OK (blade +Y 1.265 m, grip at origin, 3 x webp 1024). Select close-up (evidence/select-weapons-2x.png) now reads mottled worn steel.
- Hitstun bevel: swords get a small constant response on honed bevel texels (rough < ~.2; .15 x tint, facing-gated) so the bevel line survives poses where the key streak is gated off (characterLook sword path; the Gaussian glint unchanged).

### 4. Dusk on select (src/render/weaponEnv.js, select only)
- Dusk select colour (.12,.105,.16) -> (.10,.055,.17) and glint chroma share .32 -> .8. Blade-pixel medians (violet-hued pixels): r9 select had NO violet pixels in the blade region (grey-lavender, sat < .1); r10 select hue 257° / sat .39 / V .52 / lum .34 vs play hue 261° / sat .43-.48 / V .42 / lum .26-.31. Hue and richness match; select is still ~20 % brighter in luminance (the select env reflection dominates; further body darkening barely moved it). Panel: evidence/dusk-select-vs-play-2x.png.

### Evidence, checks, perf
- Clean Brann heavy: probe env LHH_CLEAN=1 (new, additive in weapon_read_probe.mjs) kills the foes and waits for the light string to finish, so the heavy swing + follow-through play unhit: rel-brann-clean f22-42 (evidence/brann-clean-12-1x.png, -2x.png, brann-r9-vs-r10.png). Whole-blade (masked, across .13): three-value 35/75, p10/p90 .064/.661, bright 11.5 % (unflashed 30/67, .063/.66, 11.1 %) vs r9 11/75, p90 .55, 10 %.
- Seraphine (rel-seraphine): Dawn whole blade three-value 60/73, p90 .703, bright 21.6 %; Dusk 40/75, p90 .674, bright 15.2 % (strict violet-hue filter 0/65 as in r7/r8: neutral highlights excluded). value_range JSONs for all four blades are in evidence/.
- Anchors all PASS (rel-gorrim / rel-brann-clean / rel-seraphine anchors.json). Clips (rebuilt from the frames with ffmpeg 30 fps) + clipcheck: 0 freeze / 0 flash / 0 blank; spikes: Gorrim 4 (f18-21 contact hitstop), Seraphine 7 (hitstop f4,5,11,15-18), Brann-clean 18 (hitstop f4-6, the foes' KO burst f10-14 from the LHH_CLEAN kill, run_attack f65-74) — none at the clean heavy f22-42.
- PERF (perfbench --dev --baseline self --base-extra "&wglint=0", same session, Gorrim, 1920x1080 high): S1 combat 7.37 vs 7.37 ms ≈1650 Ti (ratio .998 [.993,1.001]), S5 combat 9.00 vs 8.91 (1.004 [.998,1.005]); 0 new programs (S1 shows the same pre-existing common storm ShaderMaterial transition in both). Select perf (select_hands_perf, 1920x1080 high, hands included): 9.21 ms ≈1650 Ti (<= 9.64), 77 calls, 61 programs (same as r9). Round-15 gate S5 combat 11.30 ms is for the full Brann+Seraphine run; weapon changes add arithmetic only inside the uniform-gated weapon branch.
- Incidents: none this round (Trails.js and characterLook.js both passed `node --check` before every save; no backticks in the GLSL template strings). A stray `perfbench --help` started a real run for ~2 min (stopped).
- Not done / limits: Copper Ax whole-head p90 stays ~.56 (Muse's .65 would need the key bit pushed into peach); Dusk select luminance still ~20 % over play; Dawn/Dusk edge-on pirouette ticks unchanged (no attack-clip edits).

## Wave C2 r11 (iter 11) — round 16, Claude Opus 5.5 (board r10 7.25: Sol 7.5 / Opus 7.17 / Muse 7.17)

Fixes in the brief's order. ONE Blender release (Copper Ax, after two fast previews); everything else shader / uniform / trail
code. Anchors, named nodes, hit volumes, rigs, clips untouched. Evidence: progress/shots/hero-weapons/c2r11/evidence/.

### 1. The Copper Ax — cause found by term isolation, then fixed
- NEW TOOL tools/scenarios/weapon_ax_terms.mjs: on chosen probe frames it re-renders the SAME pose (renderer.render(0)) once per
  variant, switching one term off through the per-material uniforms (hotOff = streak ~0, glintOff = whole weapon branch,
  lockOff = + hue lock, rimOff, envOff, postOff = no AgX/grade), reads back LINEAR HDR of the depth-tested ax pixels, and classes
  each pixel by its albedo texel (body / pale band / rune / brass). Also takes candidate uniform sets (AX_CANDS) so several looks
  are compared on identical poses in one capture; AX_HAND / AX_YMIN / AX_BASE=moves make it work for any blade.
- MEASURED CAUSES (r10, f27-38): (a) the axe "streak" was a wash: 7 cm wide x 40-55 % of the head, tint (1, .25, .14) x 1.8 —
  with it off the median ax pixel drops x2.7 (lin lum .093 -> .035); red clips and AgX + the grade turn it pale salmon (a numpy
  model of the exact AgX + grade chain, progress/tmp/c2r11/chain.py, reproduces it: HDR (.67, .44, .30) -> (220, 178, 150));
  (b) under it the body was a dark maroon because the hue-lock ceiling held it at .75 x albedo; (c) the "cel outline" is IN THE
  ALBEDO: p_copper's ridge lift painted every convex edge (beard curves, eye block, knot lips) copper_spec 255/206/172; rim /
  env / fog are not the cause (rimOff / envOff change < 1 %). Panel: evidence/ax-term-isolation-r10-vs-r11.png.
- SHADER (src/render/characterLook.js): the weapon-glint block is now a uniform branch — swords keep their r10 arithmetic, the axe
  gets its own: (1) face VALUE STRUCTURE (dark toward the socket and horn tips, lit toward the cutting edge, the bit away from the
  key x.55-.62; runes = the only non-metal head texels, kept at half value = recessed inlay); (2) a COMPACT ANISOTROPIC hotspot
  (Gaussian width 5 cm, 3.2x longer along the edge) placed by the real key/view half vector — along the haft with half.y, ACROSS
  the face socket -> edge with the bit's half.z (logged per frame: half.z flips sign at f31, so the hot bit switches), orange skirt
  (1, .34, .06) -> warm yellow-white core (1, .80, .30). The axe body ceiling is a knob now. Knobs kWeaponShape = (ceiling 1.3,
  amplitude 2.8, width .05, depth 1) in retarget.js, A/B hook `&axshape=a,b,c,d`. Targets chosen with the inverse of the chain
  model (orange copper on screen needs HDR G/R ~.2 with ~0 blue; the hot core G/R ~.87).
- BAKE (blender/build_weapon_copper_ax.py, 2 fast previews + ONE release 1.6 min): ridge / knot-lip lift -> saturated copper_hi
  at .35 (not pale peach at .6); the cutting band warmer (250/206/128, ridge 255/232/190) and burnished back to copper toward the
  horn tips; palette toward orange (copper 172/68/22, hi 230/120/44, spec 255/204/140); runes recessed verdigris 30/96/80, glow
  halved. GLB contract vs r10: node transforms identical, POSITION 3701 / indices 8670 / bounds identical; validate-glb as r6-r10
  (only the pre-existing generic sword +Y reach-ratio rule fails on the axe).
- RESULT (canonical rel-gorrim, 12 unflashed frames f26-37, depth-tested blade masks, display luminance; evidence/
  ax_strip_f26-37_stats.json vs ax_strip_r10_f27-38_stats.json): p90 mean .664 (8/12 frames >= .65; r10 .664 but from salmon),
  dark third 66 % (r10 55 %), clipped white 0, SALMON share 0 % (r10 14.6 %), body hue 16-23 deg (orange copper). Whole-run
  value_range (75 frames incl. a hitstun this run took at f38): blade three-value 36/75, p90 .568. Strip: evidence/ax-strip-12-
  unflashed-1x-2x.png (r10: ax-strip-r10-12-1x-2x.png). Note: the hot core passes the bloom threshold, so it carries a small
  gleam halo at f32-36.

### 2. Dusk's trail (src/vfx/Trails.js — node --check + GLSL compile check before saving)
- Why the sabres differ: same style, same emitter; the left hand's light_3 path sweeps the blade about its own grip (a fan) and
  through a long arc, so the 30 cm band profile filled a wide area; violet (#8a4cff) additive reads as a solid card where gold
  reads as glow. The pale lavender "card round the hip" at r10 f21 is most likely the Dusk BLADE itself at a grazing angle
  (probe: L flat .55, 49 px) — see the blades-hidden split.
- NEW TOOLS: tools/scenarios/weapon_move_split.mjs (removes the foes and FORCE-PLAYS moves via Combatant.startMove, so light_3
  is deterministic without hits; every frame also re-rendered with trails hidden / blades hidden), weapon_trail_split.mjs.
- FIX: new optional style fields `line` (core-line profile: alpha concentrated just inside the tip path, falling off across the
  width, the head fading in from 0 instead of a 45 % straight cut along the blade chord) and `maskLow` (self-mask capsule pulled
  down over the hips / sash); sabre: line 1, span .30 -> .20, alpha .85 -> .80, maskLow -.3, Dusk tint ['#f2ecff', '#a487f2'].
  Both sabres share it. Persist unchanged (.085 s, gone in ~3 frames). Panels: evidence/seraphine-trails-light3-r10-vs-r11-2x.png
  (identical forced poses; R = Dawn gold, L = Dusk violet; third column trails only), seraphine-trails-canonical-f13-24-2x.png.
  Remaining: when a blade spins about its grip (light_3 #9) the ribbon is still a faint fan — soft-edged now, not a card.

### 3. Grudgebrand follow-through, Dusk dark side, select
- Grudgebrand: term isolation on the forced clean heavy showed the pale wash is r10's constant honed-bevel response — r10's
  re-bake made the flat's honed facets glossy (rough < .2), so the roughness-only gate lifted the whole flat. Gated to the edge
  bevel (outer quarter of the across scale, about the sabre curve). Clean follow-through f29-36: dark third 36 % -> 55 %, p90
  .64, three-value whole run 35/75 (p90 .653). Panel evidence/brann-clean-followthrough-r10-vs-r11-2x.png.
- Dusk play: tint [1, .30, .12, .35] -> [1, .15, .12, .70], colour (1, .73, 1) -> (1.1, .8, 1.1): dark violet-steel body with a lit
  edge (whole-blade three-value 40/75 -> 48/74; strict violet-hue filter stays 0/70 — it rejects neutral highlights, as r7-r10).
- Select (weaponEnv.js): Dusk colour (.10, .055, .17) -> (.075, .04, .13) + select tint [1, .10, .12, 1.0]; violet-pixel p50 .172 ->
  .129 vs play .148 (masked). evidence/dusk-select-vs-play-2x.png, select-weapons-2x.png (both READY).

### Checks / perf / incidents
- Anchors (anchors.json): bit_edge 3.99 cm, Dawn/Dusk 1.89 cm, Grudgebrand 3.80 cm (= r7-r10). Clips rebuilt (frames2clip) +
  clipcheck: 0 freeze / 0 flash / 0 blank; spikes only on hitstop / hit / KO-burst / run_attack frames (Gorrim f18-21, f38;
  Seraphine f16-19; Brann-clean f4-6, f10-14, f65-74 as r10). value_range JSONs for all four blades in evidence/.
- PERF (perfbench --dev --baseline self --base-extra "&wglint=0", same session, 1920x1080 high): Gorrim S1 combat 6.90/6.90 ms
  ≈1650 Ti (1.001 [.998, 1.008]), S5 combat 8.91/8.91 (1.002); Brann+Seraphine S1 combat 9.10/9.10, S1 cast 9.67/9.67, S5 combat
  10.53/10.44 (1.003 [.995, 1.007]), S5 cast 10.92/10.92; 0 new programs every row. Trails change = ALU in the one ribbon draw.
  Select (select_hands_perf): 9.14 ms on / 9.15 off (&wglint=0&wenv=0), 61 programs, <= 9.64.
- INCIDENT (mine): ~16:50Z a mis-targeted replace put an undefined GLSL variable into the SWORD branch of characterLook.js for
  ~2 min (JS parsed fine; every character material would fail to compile on pages loaded then). Posted on _coord-C2.md, fixed.
  NEW TOOL tools/scenarios/glsl_check_look.mjs compiles a candidate copy (src/render/_look_check.js / src/vfx/_trails_check.js,
  GLSL_TRAILS=1) in the live page and fails on any unlinked program; every later save went through it (negative test caught).
