# enemies-art-2 — working notes (character artist, wave B)

Scope: Grave Skeleton (white / purple) + Hollow Knight (silver=Lt. / red=Col. / gold=Gen.) + their weapons.
Owner files: blender/build_enemy_skeleton.py, blender/build_enemy_knight.py, blender/build_weapon_sword_bone.py,
blender/build_weapon_halberd.py, public/assets/models/enemy_skeleton*.glb, enemy_knight*.glb, weapon_sword_bone.glb,
weapon_halberd.glb, public/assets/textures/enemy_skeleton*/enemy_knight*; visual fields of skeleton.js / knight.js.

## Engine facts (read, not mine)
- Same as enemies-art-1: tiers = separate GLBs via `tiers.<t>.asset` + manifest entry (weapon per asset).
  manifest supports weaponL (socket_hand_L). Skeleton shield = EMBEDDED in the character mesh (rigid forearm_L),
  so tiers can differ and no socket-orientation guesswork.
- Enemy.js crumble ('bones' state) just squashes modelRoot scale + rattles; no separate bone pieces needed.
- knight tiers in knight.js: silver / red / gold (= Lt. / Col. / Gen.). skeleton tiers white / purple.
- knight anim profile = DEFAULT (one-handed, blade R 0.8). Placeholder 'spear' = haft -0.7..+1.0, tip 1.14.
- Emissive: prm.b (p_emissive / out(..., emit)) -> charkit.composite_maps(emit_rgb=...) (added, optional) ->
  final_material(..., emissive_img, strength).

## Checkpoints
- [ckpt 0] session 1: nothing existed. Read pipeline/charkit/thief/marauder. Plan: skeleton = SDF bones (chunky),
  dark 'void' core inside the ribcage (ribs read as bright bars on dark), emissive eye pinpoints, rag loincloth
  (kilt chains F/B), shield rigid forearm_L, pauldron rigid upperarm_L; purple adds horned helm + 2nd pauldron +
  breastplate scrap. Knight = anatomy body under plate shells (transfer weights) + rigid pauldrons/helm, tabard
  kilt chains, gauntlet hands; tiers = plume colour / trim / pauldron size.
- [ckpt 1] build_enemy_skeleton.py written. Clay preview dev/skeleton_full.png OK (chunky skull + ember eyes, 5 ribs
  over void core, shield on L forearm, purple horned helm + breastplate + 2 pauldrons). FIX learned: Torus axis needs
  basis(n)[:, [1,2,0]] (plain basis(n) = ring perpendicular to the disc). skin.skin(sdf) FAILS on a skeleton
  (visibility penalty, 87 bad tris) -> NEW part_weights(): every body SDF op tagged with its bone (Tagger), softmin
  over per-bone part distances -> stretch QA 0 bad (only kilt soft). purple 13205 tris (fast).
  Release build launched (both tiers) log progress/tmp/skel_full.log.
- [ckpt 2] weapon_sword_bone.glb (1400 tris) + weapon_halberd.glb (2600 tris) built (build_weapon_sword_bone.py has the
  shared bake_weapon()). knight.js / skeleton.js tier assets + manifest entries + CHANGELOG_SHARED logged.
  NOTE: glow is NOT composite emissive (emissiveMap would mask the Combatant hit flash) -> separate glow primitive with
  its own emissive material (BS.glow_material). build_enemy_knight.py written; clay preview running (knight_prev.log).
- [ckpt 3] skeleton WHITE r1 exported (11437 tris, validate OK, engine skinCheck('enemies') 0 on 8 clips; scenario
  progress/shots/enemies-art-2/qa/skincheck_enemy.mjs). Viewer r1/v_skel_34: pauldron read as a dark CHROME BALL +
  eyes blown white -> fixed in script (flatter ellipsoid dome, iron patina 0.9 = less metal, glow 2.6/3.2); needs a
  skeleton re-release (the running r1 process 86248 finishes purple first; auto-mode refused Stop-Process on it).
  Knight --stage skin: 0 bad (gold 13173 tris). Knight RELEASE launched (knight_full.log).
  weapon_halberd validate: only 'blade along +Y' FAIL (pommel -0.654 = polearm butt, by design).
  Private vite :5181 (scratchpad/vite.ea2.config.mjs, pid file scratchpad/vite_ea2.pid) RUNNING.
- [ckpt 4] skeleton r1 both tiers exported (purple 13304 tris). r2 release (pauldron/iron/glow fixes) relaunched -> progress/tmp/skel_full2.log. Knight release still baking.
- [ckpt 5] skel r2 white viewer: pauldron STILL dark chrome (p_metal patina only in cavities; smooth dome = bare metal). NEW p_iron (rust crust majority, bare metal only on ridges) -> r3 release launched (skel_full3.log) in parallel with r2 purple (r3 finishes later, overwrites).
- [ckpt 6] skel r3 white exported; engine showcase r3/e_skel_white/sheet.png OK (shield on forearm, sword in grip, 0 errors).
- [ckpt 7] knight SILVER exported 13239 tris, build stretch 0 bad, engine skinCheck 0 (8 clips), showcase r1/e_knight_silver/sheet.png OK (halberd grip, plate mid-tone steel). Waiting red/gold + skel r3 purple; then stage lineup via qa/stage_lineup.mjs.
- [ckpt 8] (session 2) skel r3 PURPLE verified: viewer r3/v_skel_purple_34 + showcase r3/e_skel_purple/sheet.png, 0 page errors (horned helm, 2 spiked pauldrons, breastplate, violet eyes, purple rag). Knight red/gold still baking (pid 86404, knight_full.log).
- [ckpt 9] knight RED exported 13259 tris (stretch 0 bad). Gold baking.
- [ckpt 10] knight GOLD exported 13267 tris. validate OK (red 2.19 m, gold 2.23 m incl. plume). Showcase r3/e_knight_red + e_knight_gold 0 errors.
  In-game Stage 1 lineup (qa/stage_lineup.mjs, now skinChecks EACH enemy by id) r3/ingame_lineup/lineup2.png: all 5 tiers 0 stretched, 0 page errors.
  ROUND 1 DELIVERED -> progress status review. r2 candidates: knight plate too bright/near-white in-game (lower albedo value / more roughness, darker 'hollow' steel), bone sword blade thin at game distance (widen, add notches), tabard colour reads small on silver.
  Private vite :5181 stopped at end of session 2.
- [ckpt 11] (session 3, ROUND 2) critic r1 5.83: plate chalk-white in-game = same value as bone. Script changes:
  knight PAL steel -> blued/blackened (78,84,98) metal .85 rough ~.46, bright edge wear (steel_edge) on ridges, dark
  cavities; NEW rank enamel mass (enamel_mask(): pauldron parts + body cuirass/upper faulds z .935..neck-.035 minus
  arms; Gen. also helm) -- silver-blue metal / crimson dielectric chipped to steel / gilded. paint_mesh extra now has
  part=k. Skeleton bone -> ochre-ivory (206,180,128) + grave soil rising from feet + packed crevice grime; purple
  dusky mauve. Painter unit test in Blender OK (scratch paint_test.py). RELEASE builds launched in parallel
  (blender pids 15912/89144): progress/tmp/knight_r2.log (~3-4.5 h), progress/tmp/skel_r2.log (~1.5 h).
  Next: when done -> validate-glb, private vite :5181, qa/stage_lineup.mjs on stage 1 + stage 2, 50% downscale check.
- [ckpt 12] skel r2 (warm bone) BOTH tiers exported + validate OK (skel_r2.log). Private vite :5181 via scratchpad/vite.ea2.config.mjs (plain object, no vite import). Knight r2 release still baking.
- [ckpt 13] knight silver r2 exported (796 s/tier, bakes fast when alone). Early stage-1 still r2/early_s1/lineup2.png:
  knight now pale BLUE steel, skeleton still reads near-white. ROOT CAUSE (engine, not mine): stage-1 preset
  character.key albedoFloor 0.3 (LINEAR luma) + liftMax 4 + key 3.25 + metalAmbient 2.1 (src/render/lightingPresets.js
  l.35, characterLook.js l.52-76): every dielectric albedo with lin luma 0.075..0.3 is lifted to the same 0.3 -> value
  separation from albedo is erased; metals get F0 floored to 0.42 luma (x3 max). Only HUE + metal-vs-dielectric survive.
  => separation must be hue/saturation-led on stage 1; report to orchestrator (lighting owner).
- [ckpt 14] look-dev probe qa/tint_test.mjs (material.color multiplier per spawned enemy): stage 2 (daylight) r2 steel reads DARK BLUED already (x0.42 = too dark navy); stage 1 stays pale until ~x0.3 (floor lift). Skeleton r2 reads warm ochre-cream on both. Decision: keep r2 steel value; ranks carried by enamel; flag preset.
- [ckpt 15] ROUND 2 DELIVERED. Knight r2 release all tiers (7106 s alone; validate OK; stretch 0 bad), skeleton r2 both
  tiers. In-game lineups r2/lineup_s1 + r2/lineup_s2 (0 page/console errors, skinCheck 0 all 5 tiers); composites
  r2/lineup_s1_crop.png, r2/lineup_both.png (+ _50). Stage 2: dark blued steel / gilded Gen. / crimson Col. / ochre
  bone separate clearly. Stage 1: Gen. gold + Col. crimson masses read; Lt. silver still pale cool-blue (preset lift),
  separated from warm bone by hue. Private vite stopped. r3 candidates: bone sword blade width/notches; if lighting
  owner lowers stage-1 albedoFloor, re-check Lt. value.
