# Stage2 r33 — the single board-driven fix

Board r9:6.21 FAIL, four medium seats. Unanimous primary gap is retained soft bullseye shell bands. Neck/collar panel and weak contact foam are secondary. Village variation and fighter separation are retained. This is the ONE Fable/Astra fix; finalr10 follows even if quality target remains unmet.

Target1600×900: a continuous living carapace with broad irregular polygonal scutes, quiet but visibly structured horn centres, interrupted growth packed near seams, restrained directional sheen, and an organically supported neck/hood transition. No rings, paving, blank smooth tiles, brushed timber, noise carpet or bright pigment rescue. Approved r33 camera target is the scale/frequency guide; close sheet texture is an upper limit.

## Ownership and interface

Fable5.1 xhigh: scratch progress/tmp/env-r33-stage2-fable-fix/**. Candidate shell.js and optional new stage-local material helper/texture generator only. Preserve all existing exports, analytic ground/rim functions and shell geometry buffers, default factory options and distant herd behavior. No tortoise.js, stage2.js, water.js or village.js changes.

Astra xhigh: scratch progress/tmp/env-r33-stage2-astra-fix/**. Candidate tortoise.js (procedural hood/collar geometry/material only), optionally water.js and minimal stage2.js water hook. No shell.js, village.js, environment GLB or shared code changes. Preserve head/eyes/beak/neck skin/rig/animation and leg stroke. Later exclusive Astra integration combines both and alone promotes.

Shared contract: shellMaterial(o) keeps current defaults, including small:true donor herd. Fable adds optional worldSc:true for hood use: evaluate the SAME large-shell material field from actual world position projected into the original unrolled shell coordinates, accounting for end squeeze/profile, without per-frame GPU readback or texture creation. Astra calls shellMaterial({worldSc:true}) on the hood; it must not locally duplicate or rewrite the shell material. Fable validates its shader option with a temporary scratch-only harness call, not by modifying Astra's candidate. Astra may preview local geometry on donor material, clearly deferring combined shading. Independent handoffs must document the contract. No hidden skin-colour rectangle in Fable's shader; tissue transition belongs to Astra's physically valid collar/hood overlap.

## Fable: horn material identity

Start from live donor, not either rejected source pair. Read their HANDOFFs and diagnostic images to learn: deleting rings into flat gradients was worse; restoring long uniform directional bands read as brushed wood. Existing kNoise is valid, but the first draft's high phases and masks filtered almost all detail away. Use differentiated medium-scale keratin lamella structure, broken local edge-following ridges, nonuniform worn satin and fine subordinate striation. Centres must retain material identity at native pixels without radial centres, full nested contours or uniform scratches. Vary plate identity coherently, not random colour per pixel.

No larger mean linear albedo or brighter/saturated palette to create contrast. Preserve actor/deck separation and broad shell curvature. Same shell draw and geometry counts; no new postpasses, shadow lights or broad tessellation. If an authored deterministic texture is beneficial, ≤1024² with documented channels/mip filtering and retained seed, no generated-reference pixels. Keep small herd donor response exactly. Existing analytic geometry/API equality audits are reusable.

## Astra: physical collar and contact

The hard rectangle is partly the actual hood skirt and short, flat collar side, not merely UV discontinuity. Repair support, contour and normals where these surfaces meet. A buried skirt alone exposed more green collar panel in the rejected completion. Design a coherent folded dermal/carapace overlap that meets the deck and unchanged skinned neck throughout breath/sway/camera travel. No alpha mask, dark patch, floating trim or unbounded dynamic projection. Do not treat the entire neck/head as editable sculpture.

Budget hood+collar≤4992tris,2draws, same or fewer vertices; shell deck/ground/rim and GLB unchanged. If a local dynamic attachment is essential, guard actual hull footprint and all relevant camera/reveal states, preallocate buffers, bound vertical displacement and CPU work. Prior rejected projection extended to worldY−28.74 outside hull; that approach cannot ship unguarded. Validate real indexed-shell contact and head/rig preservation, not only analytic height samples.

After the join, assess current foam at actual contact in native game and motion. Any adjustment is confined to existing water path and shader budget, with porous broken patches and open gaps. The board's cloudy-water observation does not justify a continuous white/cyan ribbon or the already rejected polygon streaks. Preserve the first-build village and rope fix. If no clear foam improvement, keep it unchanged and spend effort on the primary join.

## Gates and release

Both fixers work in scratch, independently, no waiting/polling or live promotion. Captures only tools/capture.mjs with proven exact build/asset routing; unverified public/_bench may load live SPA. Compare first-build donor to candidate at1600×900, native crops and genuine close stage-light views; reject worse material/form even if numbers improve. Fable shows shell fields and provisional world-coordinate hood material; Astra shows actual collar contact/shape across poses. The integrator performs combined checks, not either isolated preview masquerading as final.

Final combined matrix: all4screens1P/2P, all3heroes, actualCaptains, color/grayscale, shell/neck/village/rim and sampled motion; no new errors or actor/readability/ground/ringout regressions. Same-session Low all5stages×phases≤12msapprox1650Ti, HighStage2 actual2560×1440≤12msraw5070; verify correct frozen assets per arm and native override on BOTH High arms. First-build Stage2Low8.62/High1.88, allstageLow9.19. Keep full before backups and source hashes; one atomic fix promotion, runner commit then finalr10 same four critics. No further fix round.

No Blender expected. If necessary only tools/blender-run.mjs, max3global1own, CPU non-bakes, assert clean_form discarded islands; no directBlender/doctor. No frozen actors/enemies/bosses/mounts/weapons, shared defaults or bonuscamp edits. Keep :5190 systemd kca-dev-5190 up, restart only systemctl --user restart kca-dev-5190; never pattern-kill. No git writes/push/branch switch/main/master/publish. STATE belongs to parent.
