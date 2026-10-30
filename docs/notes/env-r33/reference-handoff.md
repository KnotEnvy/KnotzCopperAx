# Environments r33 — reference target handoff

Reference artist: Sol 6.1, xhigh. Completed 2026-10-30. **Design input for orchestrator review; no reference is approved for building or shipping by this handoff.** The orchestrator owns the final blueprint and approval. No scenes, game assets, builds, promotion, commits, subagents or STATE edits were made.

## Preferred targets

All four deliverables below are actual image-generation outputs, inspected after saving at **1600×900**. Built-in `image_gen__imagegen` was used; no CLI or substitute provider/model. Generated pixels remain internal reference material and must never enter a shipped texture or asset.

| Scene | Preferred game-camera paintover | Preferred material/focal sheet | Selected generation |
|---|---|---|---|
| Stage 4, Serpent Keep Gates | [game-camera-target-1600x900.png](../../refs/c2/envs/stage4-env/r33/game-camera-target-1600x900.png) | [material-focal-sheet-1600x900.png](../../refs/c2/envs/stage4-env/r33/material-focal-sheet-1600x900.png) | camera v3; sheet v2 |
| Stage 2, Shellback Crossing | [game-camera-target-1600x900.png](../../refs/c2/envs/stage2-env/r33/game-camera-target-1600x900.png) | [material-focal-sheet-1600x900.png](../../refs/c2/envs/stage2-env/r33/material-focal-sheet-1600x900.png) | camera v3; sheet v2 |

The generator returned 1672×941 PNGs despite the requested dimensions. Unmodified outputs are retained as the versioned PNGs. Preferred copies use only FFmpeg Lanczos resampling to 1600×900, without cropping, compositing, procedural stand-ins or creative retouching. Prompts are saved verbatim in each scene's `r33/prompts/`; `provenance.json` records input roles, paths, hashes, output dimensions, generation history and selection decisions.

Camera targets retain the source framing, object arrangement, broad actor silhouettes/poses and open belt. Generative repainting introduces small registration, HUD, weapon/actor-surface and prop differences; these are **not authorized changes**. The original captures and their camera/entity records remain authoritative for placement, silhouette, anatomy, materials and gameplay. In particular, do not reproduce the target's incidental floor repaint, small actor drift, HUD changes, added foreground crates, or altered head shading. These are material/composition references, not pixel-exact registered runtime comparisons.

## Evidence read and inspected

Read both r33 briefs, the r32 method and final/board lessons, `kca-model-builder/SKILL.md`, `ART_PIPELINE.md`, architecture contracts, the Stage 1 lookdev history, baseline report, Stage 5 kit review and both progress item histories. Stage 1's useful lesson is authored broad material structure, supported construction and restrained illumination, with the game camera as judge; fine noise and brighter pigment do not solve form or readability.

Direct image-generation inputs, relative to repository root:

- Stage 4 primary edit: `progress/shots/stage4-env/env-r33-baseline/s4-scr2-2P-brann-gorrim/frame_0000.png`.
- Stage 4 focal reference: `progress/shots/stage4-env/env-r33-baseline/s4-scr4-1P-brann-boss/frame_0000.png`.
- Stage 2 primary edit: `progress/shots/stage2-env/env-r33-baseline/s2-scr2-1P-seraphine/frame_0000.png`.
- Stage 2 village/water supporting reference: `progress/shots/stage2-env/env-r33-baseline/s2-scr0-1P-brann/frame_0000.png`.

Also inspected Stage 4's full moat frame `s4-scr0-1P-brann/frame_0000.png` and all four existing baseline crops. Crop names overstate their contents: the Stage 4 statue crop misses the cobra, the Stage 4 wall crop mainly shows moat/actors/floor, and the Stage 2 village/water crop misses the foreground contact. Full frames informed the targets. A correct, unscaled 230×435 cobra crop is saved at [baseline-cobra-native-crop.png](../../refs/c2/envs/stage4-env/r33/evidence/baseline-cobra-native-crop.png), extracted from the boss frame at `(960,112)`. No new capture was needed and runner evidence was not overwritten.

Each capture directory's `details.json` preserves camera/entity state. For a later matched `frame_0000` comparison, consult the `samples` entry with `f:0` as well as `start`: the scenario advances 250ms between its initial state and the sampled frame. Do not substitute a showcase/cinematic camera for the ~72px/m game view.

## Stage 4 — preferred design

**Player read:** a cold rain-soaked stone keep with varied structural courses, amber torch pools and a dark blue combat lane. Masonry is the first priority; sculpture work is conditional.

The camera v3 is preferred because its broad grey faces and varied bond are quieter than v2's rejected squiggly surface. Use sheet v2 for short/long stones, selected taller bonds, recessed mortar, damp lower courses and the optional cobra's broad hood/jaw/coil structure. Sheet context is explanatory and does not authorize its wider/symmetrical arch composition or lighting intensity. The material close-ups show strong torch illumination; that warmth must come from light, not orange pigment.

### Value planes

These are **design bands for displayed neutral surface regions, on a 0–255 luma scale**, not measurements, global exposure targets, albedo prescriptions or certified contrast gates. Fire, tiny wet glints, shadows and actor gear legitimately fall outside them.

| Plane | Intended grouping |
|---|---|
| Sky | Muted storm blue-grey, roughly 45–85; visible in moat views, absent from the selected courtyard crop. Preserve weather and skyline. |
| Far | Castle silhouettes / moat roughly 20–55 with reduced detail and contrast; arch recess roughly 8–25. |
| Mid | Broad unlit cold-grey wall roughly 35–80, damp feet toward the lower end; warmer/lighter only near existing torches. Banners remain subdued red. |
| Lane | Predominantly dark blue-grey, roughly 20–60 between reflections; broken localized reflections, no broad pale wash or white tile-edge grid. |
| Fighters | Preserve existing authored value tiers and current lights; skin/cloth/metal remain modeled. Keep local background quiet behind their silhouettes. Dark gear relies on existing edge/specular separation, not a new global actor lift. |

### Material groups and variation recipe

- **Structural ashlar:** low-chroma slate/grey mineral stone; broad faced planes, restrained recessed mortar. A useful starting vocabulary is short/medium/long lengths around 1:1.8:3 and selected half/one/one-and-a-half course heights, adjusted to real module bounds. Stagger joints; use larger stones at corners/arch feet. The ratios express a visible bond vocabulary, not random scale jitter or a fixed repeating sequence.
- **Edges and depth:** selective softened arrises, a few chipped corners and shallow face breaks. Recess mortar enough to read in silhouette/shading without thick black outlines. Avoid identical inflated bevels, floating blocks or uniformly eroded rubble. Use silhouette/mesh depth where visible; baked normal/cavity for subordinate face relief.
- **Causal weathering:** wall-height runoff beneath ledges/joints; two or three darker damp lower courses; a few broad mineral changes across adjacent stones; local soot above torch fixings and sparse moss in persistently wet recesses. Do not assign independent bright/dark noise to every brick or blanket the wall in mottled grunge.
- **Wet flagstone:** preserve the present cold dark lane and warm localized reflections. The target's extra tile roughness is incidental; do not rebuild the floor as part of the wall fix. Wetness should change roughness/darkening coherently, not produce bright uniform outlines.
- **Focal carved stone:** dark cool mineral body with broad planar highlights, recessed hood fields behind proud boundary rims, continuous small head/brow/jaw into a supported neck and broad overlapping coil. Three broad back plates are an upper bound on a readable motif, not a license to add a repeating row. Sheet v2 is a direction, not a production mesh specification.

Variation must operate at wall scale (damp/runoff groups), stone scale (bond/edge families) and surface scale (sparse local wear). At 72px/m, a 1–3cm feature is only about 0.7–2.2px: it belongs in filtered relief, or should be omitted. Spend visible geometry on bond depth, selected edge loss and the cobra's silhouette/planes rather than micro-chipping every stone.

### Focal-form rejection criteria

Preserve the current cobra if a candidate fails any of these. Require a matched game-camera crop **and** a real close before/after, under the same stage lighting, before retaining new geometry. The generated sheet does not satisfy that future gate.

- Reject a round ball/squared-block head, unclear jaw join, disconnected hood, unsupported neck, intersecting or sausage-like coil, or altered statue bounds/pedestal placement.
- Reject rounded bead/zipper necks, repetitive transverse pads, tiny ridges that alias, thick strap relief or a brighter/glossier surface used to hide weak planes. Sheet v1 is explicitly rejected for its small repeated neck/back protrusions.
- Reject over-faceted skull/coil cross-sections that look worse up close, even if the broad silhouette improves. Sheet v2's visible facets are a limit to soften selectively, not a target to exaggerate. Preserve continuous anatomy while using broad hard-normal planes and recessed fields.
- At native size, hood plane separation, mouth shadow and coil overlap must read without eye glow, miniature grooves or a new camera. Otherwise keep the donor and focus on masonry.

### Likely implementation split (for orchestrator assignment)

**Sol geometry/material:** deterministic ashlar bond/edge families within existing kit/module bounds; stone normal/cavity/roughness variation; optional isolated cobra hood/head/jaw/coil refinement only if close-up gates improve. Preserve unaffected donor payloads; inherited kit defects must not be relabeled clean.

**Opus scene/shader/lighting:** integrate those families without changing architecture/gameplay; vary bonds between bays; stage-local coordinate-consistent runoff/damp/soot; existing torch warmth, dark lane and moat/boss consistency; integration, LOD and same-session runtime/performance gates. Prefer existing draws/lighting and avoid a new postprocess or blanket material substitution. Orchestrator sets actual budgets and ownership.

## Stage 2 — preferred design

**Player read:** one living dark keratin carapace carrying a practical lashed village, with quiet scute centres and intermittent water-contact wakes. The combat belt stays open and the tortoise's current identity/anatomy stays fixed. This tortoise is an environment; combat-mount assets are outside scope.

Camera v3 is preferred: rings and the neck rectangle are removed, centres are quieter than v1/v2, background lashings/platforms make the village feel occupied, and four broken foreground foam clusters meet the real rim. Sheet v2 corrects the source bullseyes that leaked into v1's small insets. Use the close sheet for directional horn growth and supported attachments, and camera v3 for restrained game-scale texture frequency. Do not copy every close-up scratch or regular neck fold.

### Value planes

Same display-luma interpretation and limitations as Stage 4; these are planning bands, not measured proof.

| Plane | Intended grouping |
|---|---|
| Sky | Muted pale sage-grey, roughly 140–175; no extra saturation or sun shaft. |
| Far | Blue-green trunks/ridges roughly 90–130, softened contrast; water remains cooler than the shell. |
| Mid | Weathered timber/thatch, platforms and creature body roughly 40–100; attachments group into dark masses. Lanterns are small existing warm exceptions. |
| Lane | Dark umber/olive horn, roughly 45–85 over broad fields; gentle plate changes, no large pale amber bullseyes. Keep the existing actor/floor separation. |
| Fighters | Preserve present Seraphine/Brann/Gorrim and enemy materials/lighting, pose and silhouette. Skin and controlled metal highlights remain above the local dark lane; dark gear keeps its present modeling. No actor albedo, light-rig or anatomy edits are implied by repainting. |

### Material groups and variation recipe

- **Keratin fields:** broad irregular polygonal scutes on one continuous curved shell. Smooth darker centres; a few broken directional striations turning with the actual plate edges, with weak compressed layering near portions of the perimeter. Do not calculate radial distance to each scute centre or draw complete inset contours: both recreate tree rings even when the contour is polygonal.
- **Seams/rim:** thin irregular recessed joins with restrained darkening, tiny seam moss and selective edge wear. Keep current broad curvature, scalloped rim and overhang. No puffed isolated pavers, hex quilting, dirt clods, extra black trenches or grass centres.
- **Neck/flank transition:** continuous organic coordinates across flank/collar, no rectangular mask or UV boundary. Preserve head/beak/eye/jaw and neck silhouette; reduce manufactured pale-rib repetition through material contrast/flow rather than a new anatomical sculpt. Existing fold geometry may remain, with broken low-contrast skin variation.
- **Village:** quiet grey-brown timber, weathered thatch/reeds, dark nets and ropes. Vary one existing hut group at a time: roof pitch/height/partial wear, rear lean-to, attached small platform, different supported awning. Lash posts/braces to broad spreader feet; every roof/platform/net has an intelligible attachment. Put bundles/nets to the back or side. Preserve the current rail/lane boundary and head-to-shell connection; avoid a continuous new row of duplicated huts.
- **Water contact:** darker wet keratin at contact, then irregular off-white foam islands with large blue-green water gaps and short trailing wakes. Camera v3 demonstrates several local contact patches instead of an all-rim outline. Animate formation/decay later; do not turn the static patch positions into a repeating stamped sequence. No cyan emission, bright ribbon, foam on the deck, or distant stripe used instead of true rim contact.

Large field asymmetry and roof/support silhouettes must carry the change at 1600×900. A restrained material recipe varies centre tone/sheens between neighboring plates, growth direction along local edges, edge wear in a few stretches and seam age across groups. Fine growth is subordinate. Sheet v2 still has more grain than desirable at game scale; camera v3 is the frequency limit. Roof variants should differ in silhouette/support/wear, not merely hue. Keep nets coarse enough to filter cleanly and use inexpensive rear dressing rather than filling the combat band.

### Focal/material rejection criteria

- Reject any complete nested oval/circle/polygon growth contours, obvious radial centre, topo-map read, pale bullseye or rectangular texture patch at native game size. Check every screen and flank, not only one close crop.
- Reject gravel/stone paving, swollen clay cushions, uniformly shiny plates, procedural sandpaper or all-over scratches as a substitute for horn structure. No new head sculpt, different eye/beak/jaw, serpentine neck or obstructed anatomical connection.
- Reject detached roof/platforms, hanging unsupported loads, posts piercing the living shell without attachment logic, duplicated roof rows, bright hanging clutter behind fighters or any intrusion into the open belt.
- Reject continuous luminous rim lines, identical foam stamps, foam floating away from contact, or wakes that obscure the rim/actors. The sheet demonstrates contact morphology; its larger foam coverage is not a global coverage target.
- Match original capture cameras for shell/neck, village, water and 1P/2P actor checks. Retain both grey and color reads; a material-only gain must not undo the already fixed fighter separation.

### Likely implementation split (for orchestrator assignment)

**Sol geometry/material:** edge-directed keratin normal/roughness/pigment recipe and seam-safe flank mapping; supported village modules/roof variants/rope attachment geometry as needed, within the existing scene's scale. Preserve tortoise head anatomy, shell/rim/collision silhouette and frozen combat assets. Use broad silhouette geometry and filtered baked relief; no global dense scute tessellation.

**Opus scene/shader/lighting:** integrate continuous scute coordinates and restrained horn response, suppress the neck rectangle/material rib repetition, place varied background village clusters safely, implement localized intermittent shell-contact foam/wake using the existing water path, and preserve actor read/atmosphere/lantern light. Integration/low path/performance and all-screen checks belong to one assigned release owner. Orchestrator chooses the final interface/budgets; this handoff is not that blueprint.

## Selection history and remaining limits

| Scene/output | Kept / rejected details |
|---|---|
| Stage 4 camera v1 | Useful cold-grey/torch direction; too much face grain and fairly regular courses. Superseded. |
| Stage 4 camera v2 | **Rejected**: grew curly/squiggly surface noise, including floor noise; do not use. |
| Stage 4 camera v3 | Preferred broader quiet faces and varied bond, returned to original capture as edit source. Cobra/floor remain source-authoritative; incidental paintover differences are not work items. |
| Stage 4 sheet v1 → v2 | v1 rejected rounded repeated cobra pads; v2 replaces them with broad planes/rims and sparse back plates. v2's coarse carving and strong close-up torch light remain upper limits, not proof of a better runtime sculpture. |
| Stage 2 camera v1/v2 | Rings removed and village improved, but noisy centres and missing foreground contact foam. Superseded. |
| Stage 2 camera v3 | Preferred smoother broad horn fields and visible disconnected foam at the actual foreground lip. Preserve original actor/head pixels in implementation; don't reconstruct them from a reference. |
| Stage 2 sheet v1 → v2 | v1 rejected residual bullseyes in inset/village panels; v2 corrects all of them and breaks the larger foam network. Close-up grain remains denser than the preferred camera target. |

No runtime quality/performance claims are made for generated art. The valid fresh baseline was sufficient for references; native-High closure is the runner's separate task. No Blender, captures, servers or other persistent processes were started. All files written by this task are inside the two assigned `r33/` reference directories and this handoff. Git stayed read-only; live source/assets and STATE were not edited. The next action is orchestrator review/approval and its final blueprint, not automatic promotion of these pixels or a new builder round by this artist.

Final verification: all 21 live stage/shared source files compare byte-for-byte with the runner's baseline snapshot; both environment GLB SHA256 values match the baseline report. All handoff links, provenance JSON, recorded image/input/prompt hashes and four preferred 1600×900 PNG dimensions validate. `kca-dev-5190` is active and returns HTTP 200, without restart. Final git status also shows a concurrent modification to `STATE.md`; this task did not write or revert it.
