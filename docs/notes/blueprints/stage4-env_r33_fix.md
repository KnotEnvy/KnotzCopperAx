# Stage4 r33 — the single board-driven fix

First board r2:6.46 FAIL, four seats. All four identify smooth manufactured wall stone; floor glare is a shared secondary, cobra3/4 and black props2/4. Keep the mixed courses, cold-grey/amber grouping and validated mechanics. References remain the approved r33 sheets, interpreted at actual1600×900. No new reference round or second fix after finalr3.

Target: the dominant walls read as worn mineral stone with irregular broad face planes and meaningful joint shadows; the combat lane has restrained wet highlights; nearby props carry readable construction. Changes must be visible in full gameplay and improve native/close crops without brighter albedo.

## Disjoint ownership

Fable5.1 xhigh owns scratch progress/tmp/env-r33-stage4-fable-fix/**. Candidate destinations: stage4/shading.js, stage4/kit.js, new stage-local stone helper if justified; structural builder copies and optional revised nine-module structural supplement. No ground/castle/stage4.js or sculpture edits. Primary responsibility is wall stone identity and causal wear.

Astra xhigh owns scratch progress/tmp/env-r33-stage4-astra-fix/**. Candidate destinations: stage4.js, stage4/ground.js, stage4/castle.js, optional new stage-local prop helper; optional isolated serpent supplement and its deterministic builder. No shading.js/kit.js/structural builder changes. Responsibility is floor glare/readability, local crate/urn construction, and conditional focal cobra improvement. Existing weather source registration API remains unchanged.

Both return independent scratch handoffs. A subsequent exclusive Astra integration task combines candidates, runs all gates and promotes once. Nobody edits live files or waits for the other fixer. Existing accepted first-build asset/source hashes in progress/tmp/env-r33-first-integration/release/live-sha256.txt are the starting point.

## Fable: primary masonry

Build stone-scale character through shallow broken planes, selected arris loss, directional mineral weathering and spatial roughness tied to real exposed faces/joints. Preserve quiet broad faces; no camouflage noise, sandpaper, painted cracks, black stencil grime or identical perturbation on every block. Existing darken-only drift and runoff were too weak at game scale; increase legibility through shape/roughness/coherent wear rather than pigment lift. Retain tight localized torch warmth and darker wall foot, avoid a universal white bevel outline.

Choose a material/normal route or targeted real face geometry after reading the current builder. If geometry changes, preserve names/AABBs/apertures/hinges/mask semantics and all seven retained donor modules. Combined structural cap121153tris, each module≤105%original pre-r33 donor and each Low module≤original donor Low, same draw types. One fix release export after previews, validate actual GLB and raw package plus module QA; don't repeat unchanged asset QA. No clean_form island deletion. No new shadow lights/postpasses. Existing explained rear intersection WARNs remain documented, not relabeled.

## Astra: floor, props, conditional cobra

Reduce repeated specular peaks in the blue floor and pedestal edges while preserving storm/wetness, hazard/edge cues, hue hierarchy and actor separation. Prefer roughness/reflection breakup at broad irregular scales; no bright pigment, no new global grade or exposure. Do not change collision, heights, stairs, ringouts, waves or light rigs on actors.

Black crate/urn visuals may be repaired only through stage-local instance/material treatment after diagnosing them. Keep exact prop positions, collision, break/loot behavior and counts; do not edit shared EnvKit or global prop definitions. Provide real supported plank/brace/iron or ceramic response, not an ambient-light flood. Existing source includes real arches/gates/plinths; don't rebuild them because they are dark/open in a selected frame. Improve visible recess depth only within current static architecture and handles.

Cobra is optional, not permission to delay primary work indefinitely. If attempted, isolate only donor serpent payload, same pedestal/overall bounds and instance transforms,≤18000tris, no other donor payload changes. Coherent hood/head/jaw/neck and broad overlapping coil; no bead rows, strap relief, over-faceted skull or sausage sections. Must beat first-build donor in native game and genuine close stage-light A/B before inclusion. Retaining donor is authorized if it fails. Never brighten eyes/surface to disguise poor form. Any new GLB needs actual clean QA and one fix release, and integration must prove unchanged unrelated payloads.

## Gates

Blueprint budgets: no additional structural draws, optional prop detail≤4High/2Low draws and≤10000High/4000Low tris; no new postpasses or shadow lights. All Low stages×phases≤12ms approximate1650Ti; HighStage4 actual2560×1440≤12ms raw5070. First-build max9.10Low/1.87High, all-stage9.19. Same-session A/B at integration with correct immutable assets per arm.

Capture only tools/capture.mjs. Exact byte routing required: public/_bench may silently fall back to live. Use proven scratch routing/build helpers and verify loaded hashes/material keys. Each fixer shows representative before/after game and close views of owned work; integrator covers every5screens1P/2P, all3heroes, actualVarkhul, calm/rain/lightning, color/grayscale, actor readability and zero new errors. Close-up rejection overrides aggregate gains. No claim of performance from triangle counts.

Blender only tools/blender-run.mjs, max3global1own; KCA_CYCLES_DEVICE=CPU for non-bakes; assert discarded island size/count. Never directBlender/doctor. :5190 systemd service kca-dev-5190 remains up; only systemctl --user restart kca-dev-5190 if down, never pattern-kill. No actors/enemies/bosses/mounts/weapons/shared defaults or bonuscamp edits. No git writes/push/branch switch/master/main/publish. One fix, finalr3 same four medium critics; no further fix regardless of score.
