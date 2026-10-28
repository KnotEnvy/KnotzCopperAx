# Seraphine Vey — r29 Amazon rebuild references

Created 2026-10-28 for `hero-seraphine`, following `docs/notes/c2-briefs/amazon_seraphine_refs.txt`. Four wide PNG sheets generated with the built-in image generation tool and individually inspected. Each PNG has a same-stem `.prompt.txt` containing its generation prompt and any correction prompts. No model or game files were changed.

The owner direction is a beautiful, strong, curvy-athletic adult Amazon in the Tyris Flare / Red Sonja lineage: full bust, narrow waist, rounded hips and glutes, long strong legs, athletic shoulders and toned arms. Nominal height is 1.76 m; target approximately eight heads tall. Use the body master to establish one consistent sculpt, rather than averaging the perspective distortions of the action sheet.

## Sheet purposes and exclusions

### `seraphine_r29_fullbody_turnaround.png`

**FOR:** The body and costume master. Left to right: front, three-quarter, true right-facing profile, back. Establish the feminine athletic mass, head/body balance, waist/hip relationship, bust and glute projection, thigh/calf shapes, flat-foot stance and costume silhouette. Hands are empty. Use the side view to judge depth and the front/back views to judge width. The single pauldron is on her anatomical right; the single braid falls over her anatomical left shoulder.

**IGNORE:** Tiny differences in engraving, scale count, hair curls, hand angles and cloth folds across views. This is a generated visual guide, not a calibrated orthographic CAD drawing; align landmarks and enforce symmetry on the underlying body in the sculpt. Do not copy painted highlights into geometry. The loincloth and hair obscure some attachment details; use the detail sheet to understand those pieces. Keep opaque armour coverage underneath the sash, including the seat.

### `seraphine_r29_face_closeup.png`

**FOR:** Facial identity and sculpting planes, in front / three-quarter / profile order. Match almond eyes, lash line and catchlights, arched brows, high cheekbones, refined straight nose with defined tip and nostril wings, shaped lips, feminine jaw/chin and slim neck. Use the feathered ochre cheek swipes, single brow sun-disc and voluminous hair framing as identity anchors.

**IGNORE:** The cropped torso as a body-proportion reference, individual flyaway strands, pore-scale rendering, and slight changes in circlet relief or specular highlights. Use major sculpted locks for game hair. Do not enlarge the brow disc merely because it occupies more pixels in this close-up.

### `seraphine_r29_hair_costume_details.png`

**FOR:** Builder studies. Top row: three-quarter hair/face, back hair volume, scale-mail top on a neutral display form. Bottom row: front/back armoured brief with belt and crimson panels, isolated right pauldron and bracer, fur-topped boot. Read scale overlap, opaque leather cup backing, sun medallion, strap paths, tiny teal belt accents, engraved bronze plates and the boot's flat continuous sole. The corrected isolated boot is the sole-construction reference.

**IGNORE:** Grey display forms and panel dividers as character elements; the display forms are not anatomy references. Hair cropped at the panel edge does not authorize a longer hairstyle: the turnaround sets the mid-back loose-hair endpoint. The braid routes forward over the left shoulder and is largely hidden from the rear; do not invent a second rear braid. Simplify small engraving, fur strands, cloth fraying and scale count for the game camera. Keep the master's overall coverage and silhouettes where close-up details vary.

### `seraphine_r29_poses.png`

**FOR:** Animator reference, left to right: ready idle with sabres low, forward-leaning run, high airborne flying kick, confident select pose with Dawn raised. Preserve body mass and the same costume while studying weight shift, counterbalance, limb separation and hair/sash follow-through. Dawn is the warm gold-bronze curved sabre in the right hand; Dusk is the dark violet-steel curved sabre in the left hand. Fire glints communicate Seraphine's fire identity.

**IGNORE:** Foreshortening as a reason to change limb lengths or thigh mass; solve those from the turnaround. These are key-pose ideas, not a timed animation cycle, collision specification or exact weapon-length drawing. Do not bake painted sword glow, embers or floor shadows into character textures. Preserve the flat continuous sole from the boot detail when pose perspective or shading makes the outsole ambiguous. Hair and cloth silhouettes may move, but retain exactly one braid and complete armour coverage during animation.

## Shared construction rules

- Auburn-red loose voluminous hair in large sculpted lock groups, plus one thick left-shoulder braid; no tight cap.
- Warm tanned skin, antique gold/bronze scale armour, dark leather, crimson cloth; teal only in small enamel accents.
- One small brow sun-disc on a gold circlet and soft red-ochre cheekbone war paint.
- Fitted fully covering scale-mail top and armoured brief; opaque backing and seat coverage remain under moving cloth.
- One right pauldron with securing strap, paired bronze bracers, knee-high fur-topped leather boots with flat continuous soles and no raised heels.
- Bold shapes and value groups for a small game camera; painted-myth stylized PBR rather than individual photoreal strands or excessive surface noise.

## Generation and inspection record

The classic references were inspected locally: `refs/golden-axe/ga-arc_intro-hero-bios.png` (middle Tyris panel), `ga-arc_s3_tyris-magic-eruption.jpg`, and `ga-arc_s1_amazon-chickenleg.jpg`. The owner brief takes precedence over the older design table's word "lithe" for this reference round.

Eight images generated, four accepted, **four rejected intermediate images**. Turnaround: one correction for rear armour coverage, back-view pauldron consistency and sole construction. Face: first result accepted. Details: one correction removing a heel block. Poses: two corrections removing extra braids and heel blocks. No sheet exceeded three retries. All final sheets were visually inspected for body proportions, face, hair, armour coverage, flat footwear, view/pose completeness and absence of text. Rejected images remain outside the project in the generator's original output directory and are not production references.

The accepted turnaround was supplied as the identity reference for the face, detail and pose sheets. Prompt sidecars preserve each generation/edit sequence. No commits were made.
