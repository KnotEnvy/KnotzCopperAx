# Stage 3 — Eaglespine Skies / r32 reference targets

Status: **approved by Astra orchestrator, 2026-10-28**, for cool sky/dark feather mass/actor separation and feather form. Reduce golden highlight coverage from the paintovers and ignore generated actor/head reprojections. Nonshipping image-generated references created using built-in `image_gen.imagegen` after Stage 5. Scene build awaits its own blueprint/briefs; this approval does not authorize character or camera changes.

## Artifacts and anchors

| Artifact | Exact edit target / source |
| --- | --- |
| [stage3-spine-lane-paintover.png](stage3-spine-lane-paintover.png) | `progress/shots/stage3-env/env-r32-baseline/s3-scr0-2P-brann-seraphine/frame_0000.png` |
| [stage3-boss-depth-paintover.png](stage3-boss-depth-paintover.png) | `progress/shots/stage3-env/env-r32-baseline/s3-scr3-2P-seraphine-gorrim-boss/frame_0027.png`; first paintover supplied as supporting material/light reference only |
| [stage3-feather-material-sheet.png](stage3-feather-material-sheet.png) | The same two fresh captures plus the screen-3 paintover, supplied as anatomy/flow and material references |

All source paths are relative to `/home/knotz2/code/KnotzCopperAx/`. Inputs were viewed before supplying `referenced_image_paths`. Final PNGs are unchanged copies of actual image-generation outputs, with no code-painted or composited substitute. All three outputs are native 1672×941 PNGs (approximately 16:9), anchored to 1600×900 captures. PNG chunk CRC/decompression checks passed; each saved file is SHA-256 identical to its imagegen source.

## Fresh evidence and design rationale

Read all eight capture reports and inspected `frame_0000.png` for screens 0–3 in both player counts. Coverage directories: `s3-scr0-1P-brann`, `s3-scr0-2P-brann-seraphine`, `s3-scr1-1P-gorrim`, `s3-scr1-2P-gorrim-seraphine`, `s3-scr2-1P-seraphine`, `s3-scr2-2P-brann-gorrim`, `s3-scr3-1P-brann-boss`, `s3-scr3-2P-seraphine-gorrim-boss`, all beneath `progress/shots/stage3-env/env-r32-baseline/`. Also inspected the 2P boss-area sheet and frames 0009/0027. Selected screen 3 frame 0027 for a second bank/wing state, distant-spire depth, airborne Gorrim, and crowded fighter silhouettes. The initial frames share much of the same anatomy; these are screen anchors, not distinct new deck layouts.

Reports identify 1600×900 High captures, all `ok: true`, no console/page errors, and no striped/black readbacks. Some contain existing GLTF POSITION min/max warnings. These are baseline runner observations, not performance approval or new runtime verification. The boss-area source shows a knight, a female enemy and skeleton rather than a clear mounted Wyrm Rider; no new rider/mount/boss was invented.

The original beige deck, peach sky and pale fighters occupy similar broad values. The targets use cool blue-grey cloud depth and muted stone spires, dark umber overlapping feather masses, and restrained warm key/rim on existing fighters. A softly lit spine lane remains made of feathers, with no built walkway. Existing bird anatomy, head/neck placement, body footprint and raised/lowered wing states anchor the two paintovers. The detail sheet studies body overlap (top left), wing primaries (top right), spine lane (bottom left), and quill/vane with neck transition (bottom right).

## Recommended implementation targets

Starting hypotheses for builders, **not measurements or approved material settings**. L* ranges describe the final tone-mapped image, not albedo values. Retain existing actor materials; use environment value, hue, grade and light separation.

| Group | Suggested material/light response | Rendered value and hierarchy |
| --- | --- | --- |
| Broad feather body / side masses | Dark umber; roughness 0.75–0.90; quiet directional sheen, no bright outlines on every feather | Main mass L* 20–35; selected overlap ridges 35–45 |
| Spine combat lane | Same dark feather family, soft broad grazing key; roughness 0.70–0.85 | L* 35–48; avoid a cream/gold stripe or a pale replacement albedo |
| Flight feathers | Varied curved vanes/quills and coherent overlap shadows; subtle satin response | Dark coherent silhouette; sparse muted warm edges; readable against cool clouds |
| Sky / cloud banks | Cooler deeper blue-grey atmosphere, soft layered cloud forms, restrained warm key | Broad sky L* 45–65; brighter accents kept sparse, no peach wash |
| Distant stone spires | Cool desaturated stone; contrast/saturation decrease with distance | Muted planes near sky values; atmospheric depth behind the bird |
| Beak / actors | Slate keratin roughness 0.50–0.70; actor albedos unchanged | Selected soft beak highlight; warm actor key/rim remains the focal contrast |

## Limitations / approval notes

- These are anchored paintovers, not pixel-locked edits. Generation introduces small re-projections in actor contours, eagle head details, and spire arrangement. Do not transplant those changes into accepted character assets or the camera.
- Sky cloud density, eroded spire detail and enlarged feather detail are aspirational appearance references. They do not mandate new geometry or a higher draw/triangle budget.
- Some warm highlights are stronger than the intended restrained in-engine key. Preserve dark broad feather masses, reduce golden highlight coverage where it competes with fighters, and never brighten albedos to gain contrast.
- The detail sheet's barbs and feather tips are close-up guidance. Favor medium-scale group variation and baked vane detail over geometry for every barb; retain a continuous usable lane and current ring-out footprint.
- The small orange ring/sparks on screen 3 are existing transient gameplay FX, not glowing feather material or an environment effect proposal.
- No runtime, animation, performance, gameplay, or approval gate is established by these images. Builders await orchestrator reference approval.

## Exact generation prompts

<details>
<summary>Representative 2P stage-camera paintover prompt</summary>

```text
Use case: precise-object-edit.
Asset type: nonshipping Stage 3 Eaglespine Skies representative 2P stage-camera environment paintover, single 16:9 landscape.
Input image 1 is the EDIT TARGET: fresh actual 1600x900 screen-0 gameplay capture with Brann, Seraphine and enemies standing on a colossal flying eagle. Keep the real fixed belt-scroller camera, perspective, crop, giant bird scale, wing angle, body outline, head/neck location, and unobstructed combat lane footprint exactly as in this image. This should be recognizably the same gameplay frame, not a cinematic bird painting.
LOCK ALL combat actors: black-haired warrior Brann left of center, red-haired Seraphine center, orange-clothed enemy far left, pale-clothed club enemy right of center. Preserve exact identities, faces, hair, proportions, silhouettes, clothes, weapons, poses, screen positions and scales. Do not redesign fighters or change their albedos. Keep eagle anatomy, characteristic sculpted head/beak/eye shape, neck curvature and silhouette. Remove HUD overlays only and reserve the upper 125px for future UI.
Change environment materials, feather form readability, sky/atmosphere and stage light. Replace the peach/beige sky wash with cooler deeper blue-grey air, soft layered slate-blue cloud banks and a restrained warm sun key from the original upper-left direction. Existing stone spires keep their positions and silhouettes but become muted cool grey stone with progressively softer, lighter, less saturated distant planes and cloud bands between them. Avoid a storm, dark night, or heavy fog obscuring the game.
The eagle back must read as living overlapping FEATHERS, dark umber/chestnut masses separated from blue-grey sky at thumbnail size. Replace evenly repeated beige shingles with broad organic feather groups following the existing wing and body flow: variable lengths and asymmetric curved tapered tips, softly raised central quills, coherent overlap shadows, alternating large/small groups with subtle directional barbs. Preserve the platform's original shape and playable footprint. The left rising wing retains broad primary-feather silhouette, now rich dark umber with restrained warm edge highlights and cool shaded planes. Foreground/body contour feathers are a darker unified mass with selected layered edges, never a high-frequency carpet.
Keep a gently lit warm-neutral spine lane exactly beneath the existing fighters, achieved by a broad soft grazing key over intrinsically dark feathers, not a pale albedo stripe or a bare walkway. Actor lighting gets restrained warm key/rim so skin and metal read instantly; no blown-out faces or orange whole-scene wash. Eagle head remains structurally identical and gets modest warm rim with deeper umber neck feathers; beak remains dark slate keratin.
Style: polished game-environment production paintover over an actual 3D capture, stylized realism, strong three-plane value planning: cool atmospheric sky, dark organic feather body, warm readable fighters. Rich but restrained materials, not photographic replacement of the characters.
Avoid: planks, wooden deck, fur, literal shingles, scales, pale cream back, uniformly bright albedos, actor replacement, camera change, altered eagle proportions, extra props/rails/obstacles, snowy eagle, orange sky wash, black-crushed feathers, excessive fog, labels, border, watermark.
```

</details>

<details>
<summary>Screen-3 depth/silhouette paintover prompt</summary>

```text
Use case: precise-object-edit.
Asset type: nonshipping Stage 3 Eaglespine Skies SECOND SCREEN depth/silhouette environment paintover, boss-area screen 3, single 16:9 landscape image.
Input image 1 is the EDIT TARGET: actual fresh 1600x900 screen-3 2P boss-area frame_0027 with the eagle wing lowered and combatants gathered toward the right. Input image 2 is a supporting STYLE/MATERIAL reference only: generated screen-0 paintover showing cooler blue-grey clouds and dark umber organic feathers. Do not adopt image 2's actor layout or wing angle.
Preserve image 1's EXACT belt-scroller camera, current bird bank/wing position, body shape, head and neck silhouette at right, floor perspective, entire usable gameplay footprint and all actor screen positions/scales. Preserve combatant identities, poses, hair, body proportions, gear and weapons without redesign: purple skeleton left of center, red-haired Seraphine near center holding her swords up, dark-armoured mace knight center-right, other red-haired female enemy right of him, orange-bearded armoured dwarf Gorrim airborne at the right in the existing hit pose. Keep transient small sparks and the small orange magic ring in place as existing gameplay effects, not material emission. Remove all HUD, hit counts and overlays; reserve quiet top UI space.
Change environment materials, feather layering and environmental light only. Keep the same giant-eagle-back scene, not a new bird or mount. Organize three large value planes: cool blue-grey sky/cloud layers and muted air-perspective stone spires; dark warm-umber wing/body feather mass; warm readable original fighters on a soft mid-value spine lane. Existing stone spires retain their placements and silhouettes and become cool desaturated distant stone, progressively softer and lighter with distance. Cloud banks layer behind the body and between spires, never veil actor silhouettes. Cooler deeper slate-blue atmosphere; subtle warm sun direction from upper left. Not a thunderstorm or orange sunset wash.
Replace the repetitive beige deck shingle read with overlapping broad chestnut and dark umber bird feathers following existing anatomy: varied widths and lengths, curved asymmetric tapered tips, legible central quills, coherent grouped overlap shadows, restrained directional barbs. Keep the lowered left wing's exact shape and grouping; its dark broad silhouette must separate from the cool cloud banks even at thumbnail size. Keep body and foreground a unified dark mass with selected softly lit feather edges; avoid bright outlining every feather. Preserve the sculpted eagle head anatomy and dark slate beak; improve the neck feather transitions without changing proportions.
Use a gentle soft warm-neutral grazing light on the existing combat lane and restrained rim/key on fighters, without changing character albedo or making the back pale. Relative to reference image 2, reduce the saturation and coverage of golden highlights: broad feather mass stays dark umber, only selected upper ridges catch muted warm light. No radiant yellow stripe, no globally brightened materials. Existing fighters retain exact source silhouettes, costumes and faces, lit to separate from both bird and sky.
Style: production environment paintover tightly anchored to actual 3D gameplay, clear broad form and sky depth, same palette family as input 2, practical stage-camera readability.
Avoid: camera zoom, head replacement, raised wing from second reference, actor restyling or repositioning, new fight props, rails, planks, fur, wood grain, shingle rows, beige one-value scene, crushed blacks, dense fog, giant sunbeams, labels, border or watermark.
```

</details>

<details>
<summary>Feather/material detail-sheet prompt</summary>

```text
Use case: stylized-concept.
Asset type: nonshipping Stage 3 Eaglespine Skies feather/material DETAIL SHEET for a 3D game environment builder; 16:9 landscape.
Input image 1 is the actual fresh screen-0 2P eagle-back capture, the anatomy, footprint and feather-flow identity reference. Input image 2 is the actual fresh screen-3 frame_0027 capture, the lowered-wing and body-depth reference. Input image 3 is the generated screen-3 paintover, a supporting palette, material and light reference. Create a new close-up reference sheet, not another panorama. No combat character designs or weapon studies.
The existing scene is a gigantic eagle carrying a combat lane on its back. Preserve bird anatomy and direction of feather growth. Improve evenly repeated beige shingles into organic FEATHER GROUPS, never planks, scales or fur.
Layout: four large close-up studies on a quiet charcoal-blue background, small understated bottom material sample strip, disciplined practical production-art presentation.
1. "BODY OVERLAP": tactile close-up of dark umber/chestnut body contour feathers overlapping along a curved back. Varied lengths and widths, asymmetric curved tapered vanes, subtly curved raised central quills, selected worn/split tips, clear layered shadow pockets. Arrange in natural staggered groups, not identical parallel rows. Broad legible forms, no fuzzy fur and no dense noise.
2. "WING PRIMARIES": a close-up fan fragment from the original wing, long dark umber flight feathers with broad coherent vanes, muted warm leading-edge light and cool shadow. Show primary/secondary size change and coherent attachment as a single organic wing mass, avoid long bare sticks. Do not change wing silhouette or anatomy.
3. "SPINE LANE": close crop of the broad existing walkable back surface, organic overlaps continuing uninterrupted under a soft neutral-warm grazing light. It is intrinsically dark feather material made readable by soft light, no bare strip, path, planks, fur or raised obstacles. Keep lane mid-value and restrained, reduce yellow-gold highlight coverage relative to image 3. Feather groups remain below actor contrast. Show how dark side masses meet this soft readable lane without a painted stripe.
4. "QUILL / VANE": one natural asymmetric chestnut feather and a small cluster at the neck/body transition, readable central rachis, fine restrained directional barbs, soft satin response rather than metallic highlights, no woodgrain, no criss-cross scratches. Preserve feather identity without rendering every barb as a hair.
Bottom sample strip labeled exactly: "COOL SKY", "DARK UMBER", "LIT SPINE", "SLATE KERATIN". Samples are restrained blue-grey atmosphere, dark brown feather vane, softly warmed brown lit feather, and dark slate beak keratin. These are appearance/material cues, not brighter replacement albedos. No additional text or numbers.
Lighting/style: physically plausible stylized 3D material closeups, broad soft cool fill and restrained warm sun rake, clear overlap depth, low saturation, production reference quality. Avoid beige shingle repetition, broad golden glare, furry carpets, plank grain, white-tipped bald-eagle redesign, pale uniform albedo, high-frequency noise, logos or watermark.
```

</details>

