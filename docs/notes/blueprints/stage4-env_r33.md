# Stage4 environment — r33 approved blueprint

Target at1600×900: cold rain-soaked masonry in visibly varied structural courses, warm localized torch pools, quiet dark blue lane and readable fighters; a cobra refinement is retained only if its close form improves independently.

Approved2026-10-30 by orchestrator after viewing both preferred PNGs under docs/refs/c2/envs/stage4-env/r33 and baseline courtyard/cobra. Use game-camera target for grouping and sheet for bond/hood structure. Exclude generated actor/HUD changes, incidental floor repaint, blanket grain/pits, exaggerated orange highlights, symmetrical replacement architecture and coarse cobra facets. Images are internal targets, never shipped pixels. Follow reference-handoff.md with these restrictions.

Old5.83: regular toy-block grid, crisp inflated bevels, terracotta appearance, weak mortar/weathering. Baseline confirms this despite builder already having a function called ashlar. Diagnose actual shipped geometry/palette/shader interaction, not function names. Stage1 is house reference. Low baseline8.71ms Stage4/max9.19allstage; nativeHigh1.79ms. Runtime captures: progress/shots/stage4-env/env-r33-baseline; immutable inputs: progress/tmp/env-r33-baseline.

## Structure, ownership and budget

All initial edits are scratch candidates. Sol owns progress/tmp/env-r33-stage4-kit/**. Opus owns progress/tmp/env-r33-scenes/**. No shared source writes. Later exclusive Opus integration task owns promotion after both handoffs; no builder waits on another.

| Part | Parent / attach and construction | Budget and Low path | Owner |
|---|---|---|---|
| wall,wall_door | Preserve8m module bounds/base origin/frontz1.5, doorway and hinges. Deterministic short/medium/long coursed ashlar over recessed connected mortar core; larger quoins, limited taller bonds | Each ≤105% donor tris; same1draw/type. Existing or leaner Low variants | Sol |
| tower,tower_spire,gatehouse + existing4LOD | Preserve dimensions, arch aperture, spire roof/masks and placement APIs. Coherent mixed courses, restrained selected edge wear; no independent random brick scale | Each ≤105% donor; LOD≤donorLOD tris. Combined changed modules≤donor combined tris target | Sol |
| serpent statue (conditional) | Same pedestal/overall bounds/origin; continuous supported coil/neck, hood recessed fields and broad rim, recognizable head/jaw, no zipper pads | ≤min(1.25×donor,18000)tris, same draw; no microgroove geometry | Sol |
| door_L/R,portcullis,brazier,gargoyle,sigil | Unchanged payloads and masks. Gargoyle has gameplay setpiece hook; do not redesign it | Byte-identical retained donor data | Frozen |
| kit shader/weather/light | World/instance-aware runoff, damp lower courses and ledge stains, local torch soot. Broader stone response, existing torch/fog/weather controls | No new postpasses, ≤existing real lights, shader keys explicit. No per-stone materials/draws | Opus |
| layout/variation dressing | Preserve architecture transforms and all hazards. Optional small grouped nonblocking weather debris at wall feet outside belt, sparse bay-scale variation | ≤4draws and10000extra tris total High; ≤2draws/4000Low; optional omit if needless | Opus |

Measure donor module counts before modifying; table ratios are caps, not an excuse to add detail. Provide numeric per-module donor/candidate table. Overall Low draw/triangle budgets remain≤400/1.5M where shipped Low already meets them, but measured≤12ms every stage×phase is hard gate. High native2560×1440 raw5070≤12ms. No extra shadow lights or global render changes.

Value planes: muted storm sky, low-contrast far keep, broad cold-grey mid stone, dark blue lane, existing warm actors/fire. Grey stone stays low-chroma and no brighter in linear albedo than donor distributions; warm comes from torches. Use matched albedo/vertex-color stats and capture colour/grayscale to verify. Dampness darkens and changes roughness; avoid shiny all-wall plastic or moving grime.

Variation planned now: short/medium/long lengths roughly1:1.8:3, selected half/one/one-and-half course bonds, offset joints and edge families; vary bay patterns through deterministic inputs or inexpensive placement-compatible alternatives. Weathering spans groups of stones with gravity/ledge causes; quiet faces, no all-over noise. Floor remains source-authoritative except removing unintended spill from altered kit shading.

## Interfaces and gates

Keep KIT_NAMES names, module frames, mask alpha0stone/.25iron/.5wood/.75slate/1glow and all gameplay handles. Prefer a changed-module supplement with untouched donor retained if whole donor contains inherited QA defects; no republishing unrelated broken modules. New package must pass actual validate-glb and qa_model.py; do not hide FAIL or weaken thresholds. Modular separation is audited per declared module plus package semantics, no fake geometry to trick QA. Sol supplies deterministic builder/config, exact paths/hashes and load interface; Opus integrates after parent review.

Any clean_form call asserts discarded island size/count; no silent intended-piece loss. Blender only tools/blender-run.mjs (max3global,1own), KCA_CYCLES_DEVICE=CPU for non-bakes; never doctor/directBlender. One release export for this first build after previews; later fix is separate allowed step. No live asset writes by builders.

Focal gate: before/after under same stage light/camera and native-size crop + closer stage-light view, donor and candidate. Reject squared/over-faceted face, sausage coils, straps, bead rows or worsened close read even if aggregate improves; retaining donor serpent is authorized. No eye glow/brightness trick. Mandatory fullframe1600×9001P/2P every5screens + actualVarkhul, rain/lightning and calm windows, all3heroes across set, error logs, readable actors and unchanged mechanics. Capture only tools/capture.mjs. Inspect images, not just reports. Before/frame0000 matches samples[f=0], not details.start.

Release owner runs same-session baseline/candidate Low allstage×phase and High Stage4 native1440p, with explicit correct asset hashes per arm; baseline asset routing never leaks into candidate. Keep before backups and promote once atomically only after gates. Commit by runner then boardr2 five medium seats → oneFable/Astra fix → finalr3. Changes must read at1600×900. No second fix.

:5190 is systemd user service kca-dev-5190; keep up, restart only systemctl --user restart kca-dev-5190. No pattern-kills. No frozen actors/weapons/mounts, shared defaults or bonus camp edits. No push/branch switch/main/master/publish. STATE orchestrator-owned.
