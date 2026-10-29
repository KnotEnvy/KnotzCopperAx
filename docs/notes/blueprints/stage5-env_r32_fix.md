# Stage5 r32 — single allowed fix blueprint

Board r2 is checkpointed fc7e49a65ca7efd48980369127bc19329714aba2: score6.00, 0/5PASS. Read docs/notes/env-r32/stage5-board1.md and raw five votes. This is step(e), the ONE fix before finalboardr3. No additional fix after finalboard regardless of score.

Target at1600x900 belt framing: the serpent monuments read as intentionally carved dark stone with articulated heads, hood plates and broad scale relief; floor/walls carry restrained wear and material structure; crates and urns visibly read as breakable objects. Keep the improved dark grout, controlled reflections, warm fighters, throne focal light and hazard clarity. Existing approved refs under docs/refs/c2/envs/stage5-env/r32 guide forms/materials; do not recreate AI actor changes.

Primary3seat consensus: Sonnet/Sol/Terra identify weak surface/form craft, specifically smooth inflated pillars/throne. Secondary supported by3+seats: floor/wall flatness and black crate/urns. Do not follow Luna's contradicted bright-seam diagnosis; current seams are dark. Don't brighten any albedo to increase contrast.

## Fable geometry ownership

Own NEW blender/fix_env_stage5_r32.py and optional blender/env_stage5_r32_fix_forms.py, progress/tmp/env-r32-stage5-fix-forms/**, progress/qa/model/stage5-env-r32/fix/**. No other writes. Existing builder/helpers may be read/reused without modifying them. Input is clean LIVE supplemental public/assets/models/env_stage5_forms_r32.glb SHAe4d8b5645cf33d94d202c27b29f560ee5a3f415c3aeeac334edced67d6cda286, not rejected whole kit. Snapshot first.

Preserve exactly3nodes pillar,pillar_lo,throne, existing pivots/envelopes/placement transforms and categorical COLOR_0 alpha0/.25/.5/.75/1. No new textures/materials/runtime contract. Preserve column shaft/base/capital, throne seat/dais, anchor positions and overall identity; change only visible serpent sculpture and relief, no relic/weapon/captive/actor edits.

| Part | Method / required game-camera read | Budget |
|---|---|---|
| High pillar | Hood plate plane changes and recessed divisions; articulated brow/jaw/muzzle, flatter carved belly plates; sparse coherent scales at camera-readable size; selected chisel chips rooted into existing volume | <=18k triangles |
| Low pillar | Same silhouette/major hood/jaw/belly shapes, lower relief density | <=7k |
| Throne | More deliberate head/arm sculpture and carved double-coil panel, broken selected edges; retain dark body and warm focal contours, avoid ribbon/blob relief | <=20k |
| Combined supplemental | Exactly3meshes/3primitives, no extra instances/materials/textures | <=45k |

Budgets are ceilings; stay near current35942 total if possible. Prefer large designed facet/relief planes over thousands of repetitive tiny scales, noisy erosion or inflated SDF tubes. Features must survive default camera and half-size crop, not only closeup. Stone albedo range must not increase; darken crevices only as needed, light comes from scene. Connected roots/attachments; normal continuity deliberate.

Use CONFIG,seed,perpartfunctions,preview/fast/release/out/baseGLB modes. Preview iterations within this onefix allowed; ONE final release export only after preview geometry and in-engine appearance are defensible. QA combined and each module with unmodified house checks, validateprop, zero genuineFAIL and explainedWARNs. Use wrappers only. Final scratch GLB not public; Fable returns independent HANDOFF. Astra later sole promotion.

## Astra scene/material ownership

Own src/levels/stages/stage5.js and stage5/**, docs/notes/stage5-env.md, progress/tmp/env-r32-stage5-fix-scene/**, progress/shots/stage5-env/env-r32-fix-preview/**. No shared render/assets/anim/props/tools changes, no other scenes or publicGLB in this preparation task. Diagnose black crate/urn render cause from actual objects; original crate/urn code has maps/multipart geometry, so do not assume missing asset based solely on silhouette.

Repair through Stage5-local material clones/opt-in shader response for props only, preserving shared cached source materials, hitboxes/HP/loot/smash behavior. Stage-scoped lifecycle must handle initial and newly spawned props without per-frame rebuild/leak. No global actor material changes or brightened albedo/texture. If local route impossible, document specific needed shared opt-in change and return rather than silently widening ownership.

Floor/wall: broad worn/chipped seams, restrained stone roughness and bump structure, varied slab response, contact grime. No camouflage blotches, noisy pore carpet, bright edge grid, glossy neon pools, whole-scene light wash or new expensive post pass. Surface detail should read at defaultcamera. Keep floor nonnegative-mirror and shader finite guards. Coordinate visuals with Fable's hard geometry through existing masks; no geometry source writes.

Astra first returns independent scene candidate on CURRENT approved supplemental bytes. Fable artifacts may be inspected when complete but never polled/waited for; later exclusive Astra integration task combines both, gates and promotes once. This step does not promote or commit.

## Shared gates / handoff

Both fixers work alone, no subagents, git mutations, branch switching, pushes or publish. Captures only tools/capture.mjs; Blender only tools/blender-run.mjs, max3global/1own/explicitmemory; no full doctor. Keep :5190 up, no new servers. Frozen scratch routing prevents live asset swaps and isolates Stage3 concurrent work.

Combined release later: final GLB QA and actual runtime module hash/count checks, all3screens1P/2P/actualMorvane phases/pits, prop readability and breakability, Low visuals, finite HDR under spell/surge, full-span motion/half-size actor read. Same-session Lowallstage×phase<=12msapprox1650Ti, HighStage5allphase1440p<=12msraw5070, preserving whichever other scenes are promoted by then. Current baseline Stage5Lowmax8.62ms. No albedo lifts; audit altered values. One sole Astra promotion with backups/hashes, runnercommit, finalfive-seatboardr3, move on.
