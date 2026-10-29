# Stage3 r32 single-fix blueprint

Board r3:6.38FAIL, four completed medium critics by owner exception, all four primary gaps identify repeated rigid feather shingles/slabs. This is the ONE permitted fix, Fable5.1xhigh + Astraxhigh, followed by one exclusive Astra integration and final boardr4. No second fix. Round ends after Stage3.

Target at actual1600x900 belt camera: a continuous living eagle with curved tapering feather groups, overlapping vanes and a softly lit walkable spine; warm fighters remain distinct from dark umber plumage and cool layered sky. Shape and surface response must improve at full framing, not only in2x crops. Preserve existing camera, all playable space, ground contact, ringout warning lip, beat/bank/flutter/ruffle and boss staging. The previous warm beige wash and cream lane must not return.

References: approved docs/refs/c2/envs/stage3-env/r32/ sheets, with restrained golden coverage; ignore generated actor/anatomy reprojections. Critic evidence progress/qa/board-c2/stage3-env-r3/ (fullframes, material crops and before/after). See stage3-board1.md for consensus and factual corrections. Head/neck rings are secondary; do not rebuild head GLB in this fix.

## Parts, methods and budgets

| Part | Parent/attachment | Fix method | Budget/contract |
|---|---|---|---|
| Body contour/scapular groups | existing hull surface roots | shorter overlapping coverts transitioning to longer flank/scapular vanes; tapered curved asymmetric tips, correlated flow and varied overlap instead of straight tile rows | existing merged draws; visual shell must maintain walkable contact and coverage |
| Far/near wing coverts/secondaries | existing wing frame/roots | coherent anatomical groups, shallow cup/twist and taper, staggered row boundaries; remove continuous horizontal slab silhouette, no detached cards/gaps | total procedural eagle <=54,604tris (49,640baseline+10%),7draws unchanged |
| Primary/tail feathers | existing roots and deformation | preserve fan/wing silhouettes, curved tapered vanes and gentle overlap; no jagged noise or fur carpet | same motion attributes/uniform contracts, no per-barb meshes |
| Feather surface | existing8slot1024atlas/material | readable shaft/vane direction, restrained normal/roughness/sheen response, overlap shadow/contact occlusion and darkening-only pigment variation | one existing atlas, no new material slots/renderpasses, stable mip/alpha edges; no bright albedo/white outlines |
| Walkable spine/readability | existing scene light and stage-local parameters | broad quiet lighting on central back, warm-neutral actor separation, avoid same brown band | no actor materials, no new shadow/postpass; no cream stripe/albedo lift |
| Arch stone | existing sky.arch.mesh, existing trajectory/callback | smoother major rock form plus selective stratified facets/normal/roughness response; layered stone at camera instead of giant flat tan triangles | same topology count preferred, sky totaltris<=baseline+5%,draws<=baseline+2 |
| Keep finale | existing keepGroup visual backdrop | diagnose projection/haze/size; readable architectural destination by staged visual placement/scale and lighting/haze separation | preserve progress timing/triggers and camera/gameplay; existing meshes/draws preferred |
| Neck/head | existing unchanged environmentGLB | only stage-local cloned/opt-in response if needed to harmonize roughness/light; no asset rebuild or fake painted feathers over eye/beak | GLB remains7b9235f4..., no actor/mount/material edits |

Dark pigment family is already established. Do not solve low contrast by brighter atlas/RGB/vertex colours; compare new pigment values to current approved release. Shape/normal/occlusion/light/hue changes provide relief; any hue variation keeps luminance <= baseline pigment. Preserve true92warninglipcards and their roots/cue, groundAt/deckY/EAGLE hull, ringZones, lifecycle, all actor encounters.

## Ownership and interface

Both fixers work SCRATCH-ONLY to avoid partial release. Base code is checkpoint a1914bae466c9ad005176a79aa1be481dc16c123 (sources identical to Stage3release2d7c4dd1). Freeze before work; concurrent Stage5 integration must not leak into candidate claims.

Fable owns progress/tmp/env-r32-stage3-fix-feathers/** with candidate/src/levels/stages/stage3/{feathers,eagle}.js. No live JS, headGLB, sky, stage3.js or notes edits. Own feather geometry + atlas + shader together to avoid split material ownership. Preserve exports FT,featherAtlas,buildFeathers,WING_GLSL,featherMaterial,underMaterial,EAGLE,hullP,deckY,buildEagle and semantics. Existing uniforms/userData/update/look/screech and material tagging remain compatible; document any additive stage-local knobs. Return independently.

Astra owns progress/tmp/env-r32-stage3-fix-scene/** with candidate/src/levels/stages/stage3.js and stage3/sky.js. No live writes, feather/eagle edits, shared code or GLB writes. Own arch/keep/sky and scene lighting; prepare on approved existing feathers without waiting/applying Fable. Preserve toneEagle material interface; do not double-dim replacement feather response. Return independently.

After both handoffs a NEW exclusive Astra task owns combined Stage3fourJS+notes and gatedpromotion. No overlapping owners, waiting/polling partner or separate releases. Fable does not alter scripts/source of Stage5.

## Evidence and gates

Each prep task uses immutable same-source before/after builds routed in scratch through capture.mjs only; never live source swaps. Use fixed Node v24.21.0. No Blender needed (proceduralJS, unchangedGLB), no full doctor.mjs. Preview representative screen0/3 1P/2P, material/default-camera crops, halfsize grayscale, extreme wing poses, actualWyrmRider framing and Low; scene seat additionally arch/keep full-span evidence. Meaningful CPU checks: deterministic finite indexed geometry/unit normals/UVs, intentional topology changes, no missingcoverage/deformedspikes, EAGLE/deckY/groundAt and same motion/gameplay/92lip cue. Existing integration harness may be copied/adapted in owned scratch; do not claim identical geometry if changed.

Each seat measures Stage3-only same-session Low1080p and High1440p preview costs; finalcombinedallstagegate belongs to integrator. Never rerun valid results merely to improve numbers. Preserve failedattempts/reasons and document all visual risks.

Final integration: all4screens1P/2P realfight, actualWyrmRider1P/2P, archbank/keep/ringout/ruffle/Low/HDRfinite as applicable,0errors/GPUinvalidreadbacks, fullspan strips/halfsize actorread. Same-session interleaved Lowallstages1–5×4phases<=12ms approximate1650Ti; HighStage3allphases<=12ms rawRTX5070. Botharms include same latest VERIFIED promoted Stage5 release, frozen and actualassets hashchecked. If Stage5fix still running, freeze committed first release and explicitly record scope; parent final combined gate must cover both eventual releases. No albedo brightening.

Promote only combinedPASS and visible improvement; record before/after hashes, panels and limitations. Runnercheckpoint on environments-r32 exactOpustrailer, finalboardr4. For r4 Luna gets ONE lean attempt; if incomplete use same fourmediumseats, PASS3of4. No Astra critic. Other scene queues stay stopped.
