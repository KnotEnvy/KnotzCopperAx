# Stage2 environment — r33 approved blueprint

Target1600×900: one living dark keratin shell with quiet irregular scute fields, continuous neck connection, a varied lashed village at the rear and intermittent foam/wake touching the rim; open combat lane and current actor contrast preserved.

Approved2026-10-30 after parent viewed preferred camera/material PNGs in docs/refs/c2/envs/stage2-env/r33 and baseline fullframes/neck crop. Adopt camera's broad quiet centres and supported roof/platform silhouettes; sheet shows attachment/flow only. Reject its excess scratch/pit grain, glowing edge outlines, generated actor/head shading changes and new props in combat lane. No generated pixels ship. Reference-handoff.md supplies intent, this blueprint controls implementation.

Old6.08r8: bullseye growth, rectangular neck-side patch, weak rim contact/village density. Earlier actor contrast and shell continuity must survive. Source inspection confirms shell.js computes radius/annual sine rings and tortoise.js hood uses disconnected aSc coordinates: diagnose these first; a GLB rebuild is not required. Baseline Stage2 Low8.52ms, nativeHigh1.86ms; allstageLow9.19ms. Evidence/snapshot paths as baseline-report.md.

## Ownership and part budgets

Sol owns scratch progress/tmp/env-r33-stage2-shell/** and candidate copies of shell.js/tortoise.js ONLY. Opus owns scratch progress/tmp/env-r33-scenes/** and stage2.js/village.js/water.js ONLY. Live source untouched until separate exclusive Opus integration task. Shared exports retain behavior.

| Part | Parent / attach / method | Budget and Low | Owner |
|---|---|---|---|
| shell fields/rim | Existing analytic continuous hull; replace centre-radial pigment/bump with quiet broad horn fields, short broken edge-directed growth and restrained satin response | Same geometry/index buffers/ground functions; same draws, same textures or smaller, no extra render pass | Sol |
| nuchal hood/collar | Preserve rooted neck, head/leg rig and broad bounds; continuous surface mapping and restrained local material transition. Repair hard rectangle at its cause | ≤donor combined procedural tris, same draws. No anatomy sculpt/new GLB | Sol |
| village variants | Existing groups, supports on shell with lashings/spreader feet.3–4 distinct roof/support/lean-to/net arrangements seeded by group, rear/side only | ≤24000extraHigh tris across stage,≤10000Low;≤8extraHigh draws,≤4Low, merge/instance per material. One texture atlas≤1024 if needed | Opus |
| foam/wake | Shell rimZ/WATER_Y-derived actual contact; short irregular patches with gaps, decay/advection; existing water path preferred | Existing shader or≤2extraHigh draws/4000tris;≤1Low/2000tris; reduce density Low; no extra postpass | Opus |
| stage lighting/atmosphere | Existing sky/far/lanterns, environment-only adjustments as necessary | No real lights/postpasses added. Actor setup unchanged | Opus |
| environment tortoise GLB, distant/herd/ringout and all actors | Preserve existing data/behavior | Byte-identical | Frozen |

Value planes: pale muted sage sky, softened cool trunks/water, dark brown/grey village and creature, quieter dark umber/olive lane, current modeled actors. No albedo brightening to win contrast. Avoid simply crushing shell to black; horn shape must remain readable. Quantify baseline/candidate shader colour sample distributions and matching grayscale captures. Preserve already fixed actor separation and current deck geometry; no changed collision/groundAt, dangerlip/warning buffers, ringouts, actor lights or camera.

Variation: per-scute broad tone and directional broken streaks, smooth darker centres, no complete inset contours even polygonal; moss in narrow seams only. Village silhouette/support/wear varies, not merely hue. Limit fine net strands/noise that alias. Foam covers disconnected stretches, never continuous cyan/white rim, no equally spaced stamps, stationary blob necklace or deck foam. Preserve visible tortoise-head-to-shell connection through huts.

## Gates and release

Sol must preserve shell.js exports/analytic functions and geometry unless a minimal hood seam repair requires local vertex/attribute changes; audit counts and finite normals/UVs/coordinates. Prove head/rig/body asset untouched. If neck folds need improvement, do it through local material flow, not changing anatomy. Engine visual rejection: no bullseyes/topomap/radial centre/rectangle on any screen or close crop, no pavers/gravel/sandpaper, no shell brightening. Compare fullframes and crops, not generated target to runtime.

Opus prototypes village/water independently with original shell, returns candidate without waiting for Sol. Integrated promotion comes later. Every new prop has physical attachment; audit finite geometry/normals, support and lane clearance. No Blender expected; if needed only wrapper max3global1own, CPU for non-bakes, discarded clean_form islands asserted. No directBlender/doctor. New GLBs require validator and qa_model.py clean, one release per first build, no inherited failures relabeled.

Combined gate: capture ONLY tools/capture.mjs,1600×900 every4screens1P/2P, all3heroes across captures, actualCaptain bosses, colour/grayscale, matching shell/neck/village/rim crops and sampled foam motion. Frame0000 matches samplef0, not details.start. Tours currently only screen0; per-screen captures supply coverage. No new errors and mechanics preserved. Focal before/after close gate applies to hood repair too: reject if worse close-up regardless of other improvements.

Same-session Low allstage×phase≤12ms approx1650Ti and High native2560×1440≤12ms raw5070. Baseline harness --asset-snapshot applies globally per invocation: use correct separate baseline/candidate snapshots; native override BOTH High arms. Record actual buffers/hashes/JS spikes. Delete owned public/_bench outputs. Backups and atomic single promotion by exclusive Opus integrator after review; runner commit → boardr9 five medium critics → oneFable/Astrafix → finalr10. No second fix, visible1600×900 gains required.

:5190 systemd kca-dev-5190 stays up; restart only systemctl --user restart kca-dev-5190, never pattern-kill. No frozen actors/enemies/bosses/mounts/weapons edits (environment tortoise remains environment), no shared defaults, bonus camp, git mutation or STATE edits by builders.
