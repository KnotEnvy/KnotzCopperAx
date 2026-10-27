# Skeleton + Hollow Knight reference sheets, round 1

Generated with the built-in image generation tool; each accepted PNG has an adjacent `.prompt.txt` with the exact prompt. The lineup prompt records its final edit as well as the generation brief. All eight generated candidates were visually inspected. Five sheets accepted, three candidates rejected. Reference only: never ship these images, crop them into textures, or use them as UI. DESIGN.md takes precedence.

| Sheet | What it is FOR | What to IGNORE |
| --- | --- | --- |
| [grave_skeleton_tiers_turnaround.png](grave_skeleton_tiers_turnaround.png) | White front / three-quarter / side / back, then purple front / three-quarter. Chunky ivory bones versus deep violet bones; black ribcage backing; orange versus violet eye pinpoints; bone sword and round shield; elite horned helm, breastplate scrap and two pauldrons. | Small changes in joints, shield orientation and equipment between rotations; exact tooth count, pores and rag tears. Pose is not a rig specification. Keep the purple stain across all bones, never just cloth or trim. |
| [hollow_knight_tiers_turnaround.png](hollow_knight_tiers_turnaround.png) | Left-to-right lieutenant, colonel, general, each front / three-quarter. Dark blackened steel, broad blue / crimson / purple-and-gold rank masses, hollow helm, halberd, captain-family layered armour. | Ornament density, star medallions, exact crest dimensions, long trailing cloth and tiny edge glints. General crest must be taller than lower ranks in the model. Blue/crimson chest panels can resemble enamel here: implement the requested broad cloth tabard over the dark cuirass. Regular troops have no cape or tower shield. |
| [enemy_lineup_game_scale.png](enemy_lineup_game_scale.png) | KEY SHEET: all five small silhouettes from a raised three-quarter camera under warm orange and violet dusk light. Read left to right as ivory skeleton, dark-violet elite, dark steel with blue, dark steel with crimson, dark steel with gold/purple. Prioritise these large colour/value groups at gameplay distance. | Grey studio floor and cast shadows are presentation only. This is an art target, not an engine screenshot or proof that the stage lighting passes. Do not copy exact pixel heights, camera calibration or tiny highlight values. |
| [skeleton_closeups.png](skeleton_closeups.png) | Skull front / three-quarter, ribs over continuous black void, skeletal grip on a broad porous ivory bone sword, battered round timber-and-iron shield face. | The partial violet area on the rib study is a material example, not a half-purple enemy tier. Final elite bones are entirely deep violet. Sword tip and arm are cropped for the grip study; use the turnaround for complete proportions. Ignore microscopic cracks and exact finger topology. |
| [hollow_knight_closeups.png](hollow_knight_closeups.png) | Empty helm front / three-quarter / side, layered pauldron, fully armoured hand gripping wrapped halberd shaft, complete axe/spike/hook halberd head. Black opening contains only tiny cold eye glints. | Gold-toned edge light is not a command to gild lieutenant armour. Rust, rivets, medallions and fine etching are secondary. Side view is slightly turned; do not infer an exact orthographic profile. No face, skull, skin or physical head should be added inside the helm. |

## Readability and implementation limits

The accepted lineup keeps the lieutenant's steel dark rather than white and the elite skeleton deep violet rather than pale lavender. No text, logos, watermarks or knight faces were visible in the accepted sheets. Small warm edge highlights should not become broad bright armour albedo. Preserve big rank colour masses before adding wear.

The existing notes identify stage-1 albedo/F0 floor lifting as a cause of flattened material values. These reference renders do not fix or validate that engine behaviour. Builders should check stage 1 and stage 2 at game distance and reduced size; retain hue separation as well as value separation. These images provide shape and material intent, not topology, animation, socket, scale or shader specifications.

## Rejected candidates

- `_rejected/grave_skeleton_tiers_turnaround_r0.png`: sword blades read as steel rather than bone. Regenerated once.
- `_rejected/enemy_lineup_game_scale_r0.png`: eye-level portrait framing and oversized figures. Regenerated with raised camera.
- `_rejected/enemy_lineup_game_scale_r1.png`: camera improved but figures still too large. Final image generation edit pulled the whole group back to game scale. Two retries total for this sheet.

No source models, gameplay files, existing reference assets or manifest were edited. No commit was made.
