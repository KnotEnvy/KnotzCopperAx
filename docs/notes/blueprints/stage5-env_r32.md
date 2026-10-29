# Stage 5 — Throne of Coils, environments r32 blueprint

Lead: Astra high. First build: Opus 5.5 xhigh scene/integration, Sol 6.1 xhigh kit forms. Exactly one build, five-seat board r2, one Fable/Astra fix, final board r3.

Target read at 1600×900, 1P and 2P: warm readable combatants in a monumental cool basalt serpent hall; coiled pillars frame the belt and the throne/captives form the arena's focal hierarchy, while small witchfires punctuate rough dark obsidian underfoot.

## Evidence and approved references

Fresh capture index: docs/notes/env-r32/baseline-report.md. All 3 screens at both player counts, zero page/console/game errors. Boss-screen captures show lieutenants/waves, not Morvane: Opus must capture actual baseline boss fight before any JS edit. Historical progress/items/stage5-env.json score 5.00 and docs/notes/stage5-env.md supply prior failure modes. Current images show much dark grout already; repeated green-white reflection pools and black upper architecture are the dominant failures. Preserve the prior nonnegative floor-mirror fix (NaN regression risk).

Approved after visual inspection: docs/refs/c2/envs/stage5-env/r32/stage5-gallery-paintover.png, stage5-throne-arena-paintover.png, stage5-material-form-sheet.png. Use composition/value/form, not generated fighter contours, decorative bracket inventions, excessive surface noise, or residual reflection streaks. References never ship. Stage1 house reference: docs/notes/lookdev-stage1.md, particularly later stage-local value/light separation work; no actor albedo lift.

## Value, material and light plan

All L* ranges below are hypotheses for rendered image values, not albedo instructions. Judge at half-size with fighters and foes.

| Plane/group | Target | Method |
|---|---|---|
| Sky / distant recess | Near-black indigo, L* 8–18 | Keep indoor sky unobtrusive, retain actual depth |
| Far wall / banners | Slate-violet broad planes L* 18–30, darker recesses | Directional architectural fill and moderate grade; muted purple cloth/brass motifs |
| Mid serpent architecture | Lit broad planes L* 25–42, deep intercoil contact | Cool rake above flames, sparse green underside bounce; clearer hood/coil volume |
| Walkable lane | Rough charcoal L* 18–30, subordinate to fighters | Nonemissive dark grout; suppress analytic mirror gain and specular pools; roughness ~0.68–0.84 |
| Throne / captive supports | Dark structure with selected focal edges L* 45–65 | Warm relic-associated key on throne, secondary cool separation for existing captive/support silhouettes |
| Fighters / foes | Existing material values retained; first-second silhouettes readable | Stage-scoped key/rim/grade only, no accepted model/material edits or albedo-floor trick |
| Witchfire | Small emerald core and contained bounce | Existing flames/analytic lights, reduced bloom/glare; preserve readable gameplay telegraphs |

Stone roughness ~0.72–0.90, dark seams 0.9–1, aged brass 0.5–0.7. Retain intrinsically dark basalt/obsidian vertex colours. No global exposure or albedo lift to substitute for light placement. No new post passes or shadow lights. Keep existing actor key contract; environment material shader must not patch actors.

## Parts, budget and attachment interface

| Part | Parent / attachment | Construction | Triangle cap | Draw/material contract |
|---|---|---|---|---|
| Pillar + carved serpent | Existing hall instanced placements, identical base/pivot and envelope | Deterministic connected broad hood/neck/coils, subdued medium-scale scale relief; roots buried in column | 18k high / 7k low | Existing pillar/pillar_lo names; 1 instanced draw per existing chunk, same COLOR_0 mask |
| Throne | Existing THRONE placement/dais, seat and anchor unchanged | Deliberate hood-back, serpent arms, carved central relief and worn thick edges | 20k high, existing low scene can reuse if perf passes | Existing throne node, no extra materials/draws; no weapon/relic edits |
| All other kit modules | Donor transforms and geometry preserved | Copy unchanged donor payloads; captive meshes, altar, statues, bones, walls remain unchanged | Donor counts unchanged | All KIT_NAMES remain available, including wall_lo |
| Floor / hall code | Existing stage groups, belt footprint unchanged | Material/light treatment and existing instancing | No added floor geometry needed | Existing surface groups; draw count target no greater than baseline +4 |
| Atmosphere / accents | Existing stage-local effects | Retune existing light/fog/mote system | No new high-cost particles | Low retains reduced path; no new fullscreen passes |

Total kit cap 180k triangles including LODs (candidate must report donor and changed-part counts). Runtime Low target <=1.5M visible triangles and <=400 draws, ultimately every phase <=12ms approximate1650Ti. Baseline Stage5 Low reveal/combat/cast/boss 7.18/7.85/7.66/8.33ms; High raw 1.05/1.15/1.15/1.17ms. All-stage Low maximum8.62ms. Optimize low path before promoting if over gate. Geometry budget is a ceiling, not a target.

## Ownership and handoff

Sol exclusively owns blender/build_env_stage5_r32.py, optional blender/env_stage5_r32_forms.py, and progress/tmp/env-r32-stage5-kit/** plus progress/qa/model/stage5-env-r32/**. Preserve donor GLB modules except pillar, pillar_lo, throne; report mesh-level audit. Existing build_env_stage5_kit.py is read-only. Candidate output is scratch, never public. CONFIG + seed, per-part functions, preview/fast/release/out/base-glb options. One final release export for this build step.

Opus exclusively owns src/levels/stages/stage5.js and stage5/**, docs/notes/stage5-env.md, progress/tmp/env-r32-stage5-scene/** and progress/shots/stage5-env/env-r32-build/**. Opus is the sole integration/release owner. First task prepares scene changes on the donor kit; after both builders finish, a separate Opus integration task performs combined gates and sole promotion. No other scene/shared paths allowed. Do not edit the Sol scratch candidate or builder script. Public env_stage5_kit.glb becomes Opus-owned only during the integration step.

Preserve kit names/transforms/COLOR_0 RGBA mask: 0 basalt, .25 metal, .5 matte, .75 obsidian,1 glow. Retain existing camera FRAMING, zBand, screens/waves, door/statue wake events, ring-outs, cracks, arena/relic/captive/boss anchors. Existing source CRLF should be preserved where present. Generated geometry must fit existing placements; no lane obstructions.

## Gates and rejection conditions

Before scene edits: actual Morvane fight baseline 1P/2P via tools/capture.mjs, including phase2 if practicable; record snapshot paths. Then preview stage-code change with donor kit. Builders return candidates; no commit or promotion in initial tasks.

Integration: validate changed GLB with environment-appropriate options and qa_model.py on final candidate, inspect textured/clay sheets, no genuine geometry FAIL, explain every warning. For a multi-module kit document independent-module semantics; never silently weaken QA or hide a failure. Run every-screen tour/fight 1600×900 at1P/2P, actual boss phase capture, heroes/foes at half-size, zero console/page/game errors, finite shader outputs, preserved hazards.

Same-session A/B via immutable baseline dist and a candidate dist; make old/candidate asset routing unambiguous (baseline dist alone otherwise fetches LIVE public GLBs). No temporary live swaps while owner plays: place donor/candidate asset payloads in respective scratch dist /assets/models paths and prove requests resolve there, or use an opt-in scratch route with exact hashes. Do not change tools/shared files without orchestrator ownership assignment. Low every stage×phase<=12ms; High Stage5 1440p raw<=12ms. Delete owned public/_bench outputs.

Reject loss of actor read, black upper-wall void, broad white-green mirror pools, neon grout, generic redesign, broken floor NaN guard, changed gameplay footprint, or perf breach. Atomically promote only after combined evidence passes, retaining donor backup and before/after SHA256. Notes include measurements, panels, exact commands, known gaps. Then runner commits with required Opus trailer; board r2 follows. No push/branch changes.
