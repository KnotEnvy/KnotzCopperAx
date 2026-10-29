# Stage 5 — Throne of Coils / r32 reference targets

Status: **approved by Astra orchestrator, 2026-10-28**, for composition, value hierarchy and environment forms. Keep dark intrinsic albedos, reduce residual reflection streaks, ignore generated actor/detail reprojections. Nonshipping image-generated references created with built-in `image_gen.imagegen`; Stage 5 completed before Stage 3. Implementation contract: docs/notes/blueprints/stage5-env_r32.md.

## Artifacts and anchors

| Artifact | Exact edit target / source |
| --- | --- |
| [stage5-gallery-paintover.png](stage5-gallery-paintover.png) | `progress/shots/stage5-env/env-r32-baseline/s5-scr0-2P-brann-seraphine/frame_0000.png` |
| [stage5-throne-arena-paintover.png](stage5-throne-arena-paintover.png) | `progress/shots/stage5-env/env-r32-baseline/s5-scr2-2P-brann-gorrim-boss/frame_0027.png`; gallery paintover supplied as supporting material/light reference |
| [stage5-material-form-sheet.png](stage5-material-form-sheet.png) | The same two fresh captures plus the throne paintover, supplied as identity/form and material references |

All source paths are relative to `/home/knotz2/code/KnotzCopperAx/`. Inputs were viewed before supplying `referenced_image_paths`. Generated PNGs are copied unchanged from the tool output; no programmatic painting or compositing. All three outputs are native 1672×941 PNGs (approximately 16:9), anchored to 1600×900 captures. PNG chunk CRC/decompression checks passed; each saved file is SHA-256 identical to its imagegen source.

## Fresh evidence and design rationale

Read all six capture reports and inspected `frame_0000.png` for screens 0, 1, and 2 in both 1P and 2P. Coverage directories: `s5-scr0-1P-brann`, `s5-scr0-2P-brann-seraphine`, `s5-scr1-1P-gorrim`, `s5-scr1-2P-gorrim-seraphine`, `s5-scr2-1P-seraphine-boss`, and `s5-scr2-2P-brann-gorrim-boss`, beneath `progress/shots/stage5-env/env-r32-baseline/`. Also inspected the 2P arena contact sheet and frames 0009/0027. Selected 0027 because throne, captives, lane, heroes and lieutenant are visible without the large magic covering frame 0018. Reports identify 1600×900 High captures, all `ok: true`, no console/page errors; some report existing GLTF POSITION min/max warnings. These are runner baseline observations, not new validation or a performance signoff.

Current grout is mostly dark; repeated green-white specular pools and the near-black upper hall are the dominant failures. The targets redistribute light onto broad cool architecture and serpent hoods/coils, retain small contained green flames, and reduce floor glare. Violet banners and aged brass supply hierarchy. The throne gets shaped warm contour/relief lighting; captive chains and supports get secondary cool separation. Existing combatant identities, relative placements and gameplay footprint remain the framing anchors.

## Recommended implementation targets

These are starting targets for builders, **not measurements or approved shader settings**. Rendered L* ranges refer to the final tone-mapped frame; never raise albedo globally to reach them.

| Group | Suggested roughness / response | Rendered value and hierarchy |
| --- | --- | --- |
| Basalt walls / serpent statues | 0.72–0.90; broad form before microdetail; nonemissive | Upper wall planes L* 18–30, lit hood/coil planes 25–42; retain darker recesses |
| Worn obsidian lane | 0.68–0.84; irregular subdued highlights; nonemissive | Broad lane L* 18–30; only small local reflections near sources, no foreground glare pools |
| Grout / cracks | 0.90–1.00; recessed; emission 0 | Darker than neighboring slabs; no green grid |
| Aged brass / throne edges | 0.50–0.70; metal response, limited exposed area | Selected warm focal edges L* 45–65; throne structure remains legible in shadow |
| Violet banners / support hardware | Cloth 0.85–0.95; hardware 0.55–0.75 | Muted violet secondary planes; cool grazing light separates chains and silhouettes |
| Witchfire / relic | Emission confined to existing flame cores and small relic accent | Small bright accents; limited bloom and bounce, no full-floor wash |

## Limitations / approval notes

- These are reference paintovers, not pixel-locked engine edits. Generation can reproject small details, edges and actor contours; preserve the actual shipped actors and original capture camera during implementation.
- The arena input names the visible lieutenant LT. VERDIGRIS; no new Morvane model or encounter design is proposed.
- The source circular floor telegraph remains a subdued gameplay cue; do not treat it as permission for emissive grout.
- The detail sheet exaggerates stone chips, scale density and support hardware for study. Use large form and baked detail at game distance; do not copy its bracket as a mandated new prop or its close-up specular strength across the floor.
- A few thin residual reflections remain in the generated targets. Builder target is shorter, broken patches local to lights, with no repeat glare pools.
- Lighting appearance does not establish albedo, geometry budgets, animation, gameplay safety, or performance. No Blender, capture, perf, server, scene implementation, commit, or approval was performed by this reference task.

## Exact generation prompts

<details>
<summary>Gallery paintover prompt</summary>

```text
Use case: precise-object-edit.
Asset type: nonshipping game-environment reference paintover, Stage 5 Throne of Coils, gallery, landscape 16:9.
Input image 1 is the EDIT TARGET: the supplied fresh 1600x900 gameplay capture, screen 0, 2P Brann and Seraphine. Use its exact real belt-scroller camera, crop, floor perspective and existing composition. This must visibly remain the SAME screenshot with the ENVIRONMENT improved; not a new establishing shot.
LOCK all existing combat actors, their faces, silhouettes, proportions, gear, poses, positions, scale and identities: black-haired sword warrior Brann left of center, red-haired Seraphine running center, small blue-robed figure at far left, partial enemy at far right. Preserve all pots and gameplay lane footprint. Do not redesign any actor or weapon. Remove HUD text and overlays, reconstruct quiet architecture behind the top 125px, and reserve that space for future HUD.
Change only environment surface/form readability and stage lighting. Ancient basalt and obsidian serpent hall: retain three colossal pillar-wrapped serpents in the exact original positions. Give the hood, neck and rounded overlapping coils convincing weight and broad sculptural planes; preserve the coiled-pillar identity, with subtle chipped edges and large restrained carved scale bands. Use broad soft desaturated indigo-blue light across the upper wall ashlar and serpent hoods so their complete bodies can be read above the braziers. Show architectural depth and layered shadow rather than a black void. Dark basalt remains intrinsically dark; win visibility through light placement, not pale albedo. Keep the original banners but let their muted violet fabric and aged brass serpent emblems be subdued hierarchy accents.
Reduce the green witchfire to small contained emerald cores in the existing bowls, with limited bloom and falloff. Shape green edge/bounce light on the underside of coils and brazier bowls only. Floor is worn rough charcoal obsidian slabs in the original footprint and perspective, dark recessed nonemissive grout. Remove the repeated large green-white specular pools completely. Allow only a few short broken dim reflections directly near existing braziers, never spanning the foreground. Keep a softly readable neutral-cool combat lane, darker than the warm-lit existing fighters. Use broad readable midtones in architecture; retain contrast and sombre drama.
Style: polished production environment paintover over the actual 3D game capture, solid physically plausible materials, clear large forms, restrained detail at gameplay distance.
Avoid: new props or obstacles in the lane, relocated characters, actor restyling, gothic cathedral replacement, new windows, emissive seams or grid, wet mirror floor, giant green glare pools, near-black upper half, excessive fog, uniformly bright materials, orange wash, dramatic camera changes, labels, border or watermark. Output a single full-frame 16:9 paintover.
```

</details>

<details>
<summary>Throne-arena paintover prompt</summary>

```text
Use case: precise-object-edit.
Asset type: nonshipping Stage 5 Throne of Coils throne-arena environment reference paintover, single landscape 16:9 frame.
Input image 1 is the EDIT TARGET: the fresh 1600x900 screen-2 2P gameplay capture, frame_0027. Input image 2 is supporting MATERIAL/LIGHTING reference only: the approved-for-exploration gallery paintover with readable indigo basalt serpent forms and contained green witchfire; it is not a composition source.
Preserve image 1's exact fixed belt camera, perspective, framing and arena geometry footprint. The throne and steps stay at their existing right-of-center position. Preserve the upper left and right hanging captives in their exact locations, chains/supports, garments and proportions as non-graphic stage dressing. Preserve all combat actors absolutely: the black-haired sword warrior Brann at left-center, orange-bearded dwarf Gorrim at right-center fighting the tall purple-crested armoured lieutenant, the two purple skeletons and female fighter on the left. Keep every actor's exact pose, placement, size, silhouette, facial identity, gear, weapon and costume unchanged. No extra combatants, no boss redesign. Preserve gameplay pickups, pots and floor footprint. Remove HUD, floating names and hit-count overlays; reserve a quiet top strip for HUD.
Environment treatment only: massive ancient basalt/obsidian hall of serpents, retaining existing columns, serpent statues, banners, braziers and dais layout. Replace the almost black upper hall with layered broad low-saturation slate-indigo shadow planes under soft cool architectural fill. Shape readable cool light across full serpent hoods, necks and coils above the braziers; little green bounce below. Match the second reference's heavy stone, visible coiled forms, restrained surface wear and desaturated violet/brass banners. Do not replace the hall with gothic architecture.
Make the throne a deliberate focal set piece: preserve its rounded obsidian back and serpent-arm supports; rake a controlled warm brass key across its upper contour, relief carving and step noses. Keep the stolen Copper Ax relic above it a small amber accent, not a giant bloom. Let warm brass light define throne structure while low violet-blue grazing light separates captive chains, clothing silhouettes and their stone supports from the deep background. Captive set-dressing is clearly visible, secondary to the throne and combatants. Do not move or sensationalize captives.
Floor: original slab perspective and usable combat lane, dark worn rough charcoal obsidian, dark recessed nonemissive grout. Remove repeated green-white glare pools and foreground mirror sheen. Allow only small fragmented subdued green reflections immediately below existing flames. Keep the broad existing circular gameplay marking in its original position, a thin low-intensity readable green telegraph, distinct from nonemissive stone seams. No additional floor ornament or light grid. A soft cool neutral plane supports the original warm-lit actors without albedo brightening.
Style: polished production paintover retaining the real 3D game framing; designed broad sculptural surfaces, physically plausible roughness, readable in a small thumbnail.
Avoid: changed actors/poses, new obstructions, camera shift/zoom, overly bright stone albedo, black upper void, excessive fog, glossy floor, neon seams, oversaturated green wash, generic gothic throne, labels, borders, watermark.
```

</details>

<details>
<summary>Material/form detail-sheet prompt</summary>

```text
Use case: stylized-concept.
Asset type: nonshipping Stage 5 Throne of Coils environment material and sculptural-form DETAIL SHEET for a game environment builder, 16:9 landscape.
Input image 1 is a fresh actual gameplay capture of the serpent gallery, the GEOMETRY/IDENTITY source. Input image 2 is the fresh actual throne-arena capture, the THRONE/CAPTIVE SUPPORT source. Input image 3 is a generated environment paintover, the target lighting/material style reference. Create a new close-up reference sheet derived from these exact existing set pieces; do not invent a different scene.
Compose a clean cohesive production-art sheet on a quiet slate-charcoal background with four large framed closeup studies and a small bottom material-swatch strip. The sheet is about environment materials and forms, contains NO combat characters or weapon redesigns.
Study 1: three-quarter close-up of the existing heavy stone cobra hood, neck and several overlapping rounded coils embracing a basalt column. Make coil volume and hood silhouette visible under a broad cool indigo rake above a small green upward bounce. Preserve original pillar-coiled serpent design. Chipped dense basalt, broad legible scales, no fine noise overload; snake is a carved statue.
Study 2: closeup of thick worn charcoal obsidian floor slabs, original broad rectangular shape language, uneven restrained edge wear, slightly rough top surfaces, deep DARK NONEMISSIVE recessed grout. One tiny fragmented subdued emerald reflection confined to the edge nearest a cropped brazier. No luminous seam grid, no mirror finish. Show slab thickness and tactile roughness.
Study 3: the actual rounded-back obsidian throne and serpent-shaped arm supports from image 2, large readable silhouette and carved relief under shaped warm brass highlights and cool shadow. Beside it, muted violet hanging banner fragment and aged brass trim. Preserve the shrine identity, no generic gothic spikes, no skull throne.
Study 4: existing captive suspension support hardware ONLY: aged chain, stone pier and brass anchoring bracket, shown with soft violet-blue separation against the hall wall; frame as environment set dressing, no captive body closeup or costume concept.
Bottom strip: restrained samples of dark basalt, rough obsidian, aged brass, muted violet cloth, and a small emerald witchfire color accent. Lighting is visible separately from intrinsically dark albedo: broad cool read, small warm focal edge, small green emission. Use readable simple uppercase labels exactly: "COIL FORM", "FLOOR / DARK GROUT", "THRONE / BRASS", "SUPPORT / CHAIN", "BASALT", "OBSIDIAN", "BRASS", "VIOLET", "WITCHFIRE". No numerical values or extra text.
Style: polished sculptural 3D environment concept sheet, physically plausible stone and metal, clear material transitions, medium-frequency detail that survives the gameplay camera. Avoid brightening albedos, black void surfaces, excessive fog, overgrown decoration, glowing floors, glossy wet glare, actor redesign, new lane obstacles, logos or watermark.
```

</details>

