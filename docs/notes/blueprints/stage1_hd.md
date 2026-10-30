# Stage 1 "Ashen Wilds" — HIGH-detail tier blueprint (hd-r34 pilot)

Status: **DRAFT** (orchestrator, 2026-10-30). Final after (1) review of Terra's refs in docs/refs/c2/hd/stage1/ and
(2) the foundation's texture-format decision (docs/notes/hd-r34/foundation.md §4 B) and AO decision (§4 D).

## Target read (stage camera, High, 1600x900 and native 2560x1440)
"The same dusk village, but every surface is a finished object: thatch made of real sagging clumps with charred holes
you can see INTO, chipped field stones in 3+ sizes, split and burnt timber, and a road with real wheel-rut troughs that
wander differently on each screen, ash drifted against obstacles, all without stealing the fighters' read."
Low is not touched: same files, same code path, same pixels (tools/hd/lowproof.mjs must PASS on all 5 stages).

## Baseline (progress/shots/hd-stage1/baseline/, notes docs/notes/hd-r34/stage1-baseline.md)
- High screen 0 today: 123 draws, 715k triangles on screen (889k in the env; grass 572k of it), 169 textures, 142 programs.
- Kit `env_stage1_kit.glb` (20 MB): 7 huts `hut_3/5/7/11/13/17/19` (7-11.6k tris each, one 2048 baked atlas,
  Lambert + normal, COLOR_0 RGBA with ember weight in alpha), 5 straw-card meshes `straw_3/7/11/13/19` (4.6-8.8k,
  alpha-tested 1024x512 straw map), 3 stones `stone_0/1/2` (~130 tris). Sidecar `env_stage1_kit.json`: per hut
  flames/smoke anchors, door/walls/damage tags, stone bake info.
- Procedural (JS): terrain 55k tris + lane maps (2 × 4096x1024 PNG via TextureLoader, roadDetail.js), palisade +
  watchtower 21.5k (palisade.js), dead trees 16k + far trees 36k (trees.js), rocks/gravel 62k instanced
  (props.js scatterRocks, using the 3 kit stones), wood props 11k (props.js buildWoodProps: crates, barrels, cart,
  fences, planks), broken pots, foreground, grass 572k (render/foliage.js createGrass, shared), distant ridge + keep,
  fire (shared FirePool library), shafts, embers/ash, crows.
- Perf: Low ≈1650 Ti and High native 1440p numbers in the baseline notes (High was ~1.9 ms raw 5070 in r33).

## Open gaps this tier must close (Low board 7.58, lookdev-stage1 history r11-r16)
1. Lane = ruler-straight parallel stripes, the SAME layout on all 3 screens; ruts are flat paint, not troughs.
2. Ash in flat bands; mud shows a hexagonal cobble-cell pattern up close.
3. Stones faceted/boxy, toy-like, too few shapes.
4. Thatch courses regular; hole interiors flat; huts share doors/lattices.
5. Crates/barrels/cart read as dark plain boxes; debris = flat cards; grass sparse on the verges.

## Value plan (keep; never lift albedo to win contrast)
dusk sky brightest → hazy violet far set (ridges, keep) → darker mid village (huts, palisade, trees; fire is the only
saturated warm accent) → the lane a mid value with readable relief (ruts read by shading and AO, not by paint) → the
fighters, separated by the existing rim light. Puddles: few, small, dim, matte surround; no mirror glare.

## Parts, owners, budgets (High only; every part also keeps its Low path untouched)
| # | part | ships as | method | budget (High) | owner |
|---|---|---|---|---|---|
| A | 7 huts + straw (centrepiece) | VARIANT `env_stage1_kit.hd.glb` + sidecar `env_stage1_kit.hd.json` (same node names `hut_N`, `straw_N`, `stone_0..2`, same frames, COLOR_0 RGBA ember-in-alpha, sidecar flames/smoke anchors re-derived for the new geometry) | sculpted timber frames with split/charred ends, wattle-and-daub with exposed laths, fractured-stone foundations (3+ sizes), thatch as layered sagging clumps + denser fringe cards with irregular courses, holes with charred batten/rafter interiors; baked AO/cavity | ≤ 60k tris per hut incl. straw (≤ 420k total); hut atlas 4096 (albedo + normal; ORM if the material moves to Standard); straw sheet 2048x1024; file ≤ 60 MB | Sol 6.1 **max** |
| B | stones, wood props, palisade + watchtower | HD-ONLY extras `env_stage1_hdx_stones.hd.glb`, `env_stage1_hdx_props.hd.glb`, `env_stage1_hdx_palisade.hd.glb` | stones: 8 fractured field-stone variants (split faces, soot/moss low); props: cart, 3 barrels, 3 crates, fence rails, planks, sacks, tools, broken pots with staves/lids; palisade: 6 stake variants (split tops, char, lashings) + rails + the half-collapsed watchtower | stones ≤ 3k each; props ≤ 150k total; palisade stakes ≤ 1.5k each (instanced), tower ≤ 40k; one 4096 atlas per file | Sol 6.1 xhigh (kit) |
| C | lane + dead trees | HD-ONLY extras `env_stage1_hdx_lane.hd.glb` (dense displaced lane mesh WITH its maps inside, so it loads/evicts/counts through the loader), `env_stage1_hdx_trees.hd.glb` | lane: a NEW authored field (successor of tools/author-stage1-lane.py): rut pairs that wander, merge and fade differently per screen, troughs with raised lips (geometry ≤ 8 cm so feet stay on groundAt), ash drifts in lee of objects, clay crust without cell patterns, 2-3 dim puddles in rut lows; trees: 4 near + 2 far gnarled dead trees with bark | lane mesh ≤ 400k tris (2-3 cm spacing on the belt, coarser at the verges), maps ≤ 8192x2048 each; trees ≤ 30k near / 8k far | Sol 6.1 xhigh (ground) |
| D | composition, materials, lighting, integration, release | stage1.js + stage1/** High branches (`ctx.detail === 'high'`), src/assets/manifestHd.js stage1 block | load A-C, place B/C at the procedural pieces' positions on High (procedural versions are not built on High), per-screen UNIQUE set dressing (different debris/prop groupings per screen), denser/more varied grass on High (stage-local createGrass params), `hd.render` (shadow 4096 fitted to the belt, anisotropy 16, env 512), AO if approved, fire anchors from the HD sidecar | whole stage on High ≤ 6 ms raw 5070 at native 1440p (gate ≤ 12), ≤ 400 draws, ≤ 4 M tris on screen, VRAM ≤ 1.5 GB, HD download ≤ 150 MB, cold load ≤ 10 s local | Opus 5.5 xhigh (single release owner) |

Gameplay breakable props (src/levels/props/: urn, crate, barrel) are NOT in scope for the pilot (shared gameplay art).
Fire library (src/vfx/fireLib.js, render/fire.js), shared shaders and render/foliage.js are read-only.

## Variation (planned from the start; repetition was marked down everywhere)
Per screen: different rut paths and widths, different ash drift shapes, different prop groupings (no repeated
crate-barrel-cart cluster), different stone sizes and burial. Huts already vary by seed: keep and strengthen it (door
type, wall type, damage type differ per hut in the sidecar). Stakes: 6 variants × random yaw/height/lean.

## Interfaces
- A ↔ D: kit.js keeps working unchanged on the variant (names, frames, COLOR_0, sidecar keys). If A needs a new
  attribute or a Standard material, D adds a High branch in kit.js; A documents it.
- B/C ↔ D: each HD-only GLB has one root per placeable type, named nodes, origin at ground contact, +Y up, metres,
  facing +Z; a `<id>.hd.json` sidecar is optional (placement hints). D places them; B/C never edit src/.
- All: textures per the foundation's HD format decision (docs/ART_PIPELINE.md "High-detail tier").

## Failure modes to reject at the gates
- Centrepiece close-up reads worse than Low at the stage camera (lesson: blocky, zipper bumps, sausage tubes).
- Mirror puddles / wet glare; brightened or saturated albedo; fire spread beyond the authored sources.
- Repetition across screens; identical clusters; ruler-straight ruts.
- Actors lose their read (check every screen 1P/2P, all three heroes).
- Any Low change (lowproof FAIL), console errors, a silent HD fallback (`__KCA.info().hd` status 'low').
- clean_form silently dropping a designed island (assert discarded island size).

## Gates (QA runner, Haiku 5.5 high)
validate-glb + qa_model.py on every HD GLB; 0 console errors; 1P/2P captures every screen on BOTH presets at
1600x900 + a 2560x1440 High set; close-up before/after of every centrepiece at the stage camera (camera moved along its
own view ray, same yaw/pitch, object ≈ 60 % of frame height); highgate.mjs (load, perf, VRAM, MB) and lowproof.mjs
(all 4 checks, 5 stages); start-vs-final panels at the same shots as the baseline.
