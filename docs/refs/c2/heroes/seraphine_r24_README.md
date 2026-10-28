# Seraphine Vey — r24 reference sheets

AI-generated with the built-in image generation tool. Reference only: never ship these PNGs, use them as textures, or paste them into UI. DESIGN.md remains authoritative: Seraphine is 1.76 m, lithe, an agile blade-dancer, and uses FIRE magic. No manifest or production files were changed.

## Use each sheet for its intended subject

| Sheet | FOR | IGNORE |
| --- | --- | --- |
| `seraphine_r24_fullbody_turnaround.png` | Front / three-quarter / side / back; lithe dancer silhouette, long legs, slim limbs, normal head size, fitted teal-green scale-leather armour, brown leggings, crimson sash, light wrapped greaves, flat wrapped boots and rear braid placement. | Small discrepancies in straps, scale rows, buckles, sash folds and sole thickness between views. Do not turn a dark sole seam into an elevated heel. |
| `seraphine_r24_face_closeup.png` | Front / three-quarter / profile facial construction: expressive tilted eyes with dark lids and catchlights, cheekbones, refined straight nose, narrow jaw/chin, shaped full lips, confident expression; warm ochre-red paint with broken edges; one small round brow sun-disc. | Individual hair strands, photographic skin detail, fine trim and upper-arm crop. Paint is a thin matte pigment, never thick pink plaster. Use the hair sheet for hair construction. |
| `seraphine_r24_hair_turnaround.png` | Front / three-quarter / profile / back; raised swept overlapping lock groups, varied widths, soft hairline, covered temples, rounded single plait, smooth gold cuff near nape, complete braid tip above waist. | Fine flyaways and strand grooves: build broad flowing volumes. Do not copy repeated surface strokes as parallel pumpkin ribs, hard shelves, black wedges or faceted braid blocks. Braid length varies slightly by view; use full-body side/back placement and keep its tip at mid-back. |
| `seraphine_r24_poses.png` | Left to right idle with low crossed sabres, forward-leaning run with trailing blades, high airborne kick, confident select contrapposto with hand at hip. Use clear limb silhouettes, wrist/grip intent and curved sabre directions; Dawn is gold-bronze, Dusk dark violet steel, one per hand. | Perspective as an orthographic dimension source, decorative blade etching, sash/braid length drift during motion, exact contact or timing. These are animation key-pose ideas, not a motion sequence or final rig limits. |

## Shared invariants

- Appealing athletic adult heroine with slim arms/thighs, narrow waist, long legs and a head that remains readable at game-camera distance.
- Auburn hair uses big rounded sculpted lock groups and one smoothly rounded braid; no helmet cap, ribbed grooves or angular plait blocks.
- Thin simple gold circlet with exactly one small round sun-disc at the brow; no pointed V.
- Boots are soft wrapped and flat, with a thin continuous sole. No raised heels or heel blocks.
- Teal-green scale-leather torso, mid-brown leggings, crimson sash; readable painted material/value groups matching Brann r19's game-render family.
- FIRE remains her magic identity; absent effects here keep construction and grip references readable.

## Generation and review

Read `docs/refs/README.md`, the hero table in `docs/DESIGN.md`, existing Seraphine sheets (including r17 head/profile/select), and Brann r19 style sheets. Used Seraphine r17 head identity and Brann r19 body/face rendering as initial image references, then r24 outputs for continuity.

Every generated result was visually reviewed. Eight images were generated; four superseded outputs were rejected: initial turnaround (heel blocks and overly long braid), first turnaround revision (residual heel blocks), initial hair turnaround (cropped rear braid), and initial pose sheet (both select-pose sabres bundled in one hand). No sheet exceeded two retries. Final turnaround uses its second retry; hair and poses each use their first retry; face uses its first result.

Each PNG has an adjacent `.prompt.txt` containing the exact prompt used for that final output. For revised sheets, that prompt describes the last edit applied to the preceding generated image. Intermediate outputs remain in the generator's output directory and are not approved references. Final PNGs are stored here in the repository. No commits were made.
