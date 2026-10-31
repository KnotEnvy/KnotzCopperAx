# Stage 1 builder B — stones, dressing, palisade and tower

**Current hand-off: Pass 2 technical/evidence package; visual gate PARTIAL.**
The pass-1 acceptance statements below are historical. See [Pass 2](#pass-2):
wood focal forms are not certified for promotion under the required dusk light.
The placement table is updated to Pass 2; no src/ or public/ changes by B.

## Checkpoint 1 — brief, references and blueprint

2026-10-30. Read builder B brief, common rules, stage1 blueprint, foundation §§1–4,
ART_PIPELINE (including HD export), model-builder skill + build/QA/engine references,
procedural props/palisade/rock placement and lookdev criticism. Viewed cart-props,
palisade, hut-gutted, materials board, game-camera s0–s2 and baseline High s0–s2.
No reference pixels are used in the assets. No src/, public/, shared library, git
mutation, server or subagent work is authorized or performed by this builder.

Target: dark, aged, broken village dressing with thick split faces, deep joints,
fractured mineral silhouettes, readable spokes and stave gaps. Keep lane centre quiet.
Never lift albedo for visibility. Hard creases separate broad planes; micrograin is
in the atlas/normal, not rows of rounded geometry bumps.

| part | attachment / origin | method | triangle cap |
|---|---|---|---:|
| 8 stones | own ground-contact centre | deformed mineral body, plane-cut fractures, bedding face, small selective bevels | 3,000 each |
| 4 chips | own ground-contact centre | low convex shards / wedges | 300 each |
| cart | ground under bed; +Z shafts | thick splintered planks, axle, polygon felloe/spokes, detached wheel resting on ground | 20,000 |
| barrels | ground centre | individual closed curved staves, hoop strips, recessed partial lids; broken side barrel | 8,000 each |
| crates | ground centre | distinct planks and corner battens, proud diagonal brace, open/split lid | 5,000 each |
| fences | ground at span centre | split posts, irregular rails, one burnt short run | 4,000 each |
| loose dressing | ground centre | thick planks, sacks with folded neck, rake/spade, curved thick ceramic shards, charred beams | 30,000 together |
| 6 stakes | ground centre | polygon bark cross-section, split or sharpened tops, lash/nails; gradient char | 1,500 each |
| rails / breach | ground centre | long split rails, grounded fallen stakes and stump | 8,000 together |
| watchtower | ground at leg footprint centre | tapered square-hewn legs, cross braces, missing platform boards, broken railing, collapsed roof members, ladder | 40,000 |

One shared atlas set per file (4096² colour + normal on release), procedural grain,
char, end-grain, stone fissures, iron, cloth and clay. Height-field cavity is baked
into atlas colour; contact occlusion and low soot/moss pigment multiply via COLOR_0.
All placeable meshes keep independent origins at zero, in metres, glTF +Y up, front
+Z. Geometry islands are retained: assert zero discarded vertices/faces and record
island counts; no clean_form or largest-island cleanup.

Tower donor envelope: legs ±1.4 m, platform 5.2 m, primary posts 7.4 m, highest roof
frame 8.8 m. Keep new envelope within 10%. Flame empties only at actual platform fuel.

No hdtry switch exists yet (foundation follow-up queued in STATE.md). Re-check before
engine gate. Final integration/performance/Low proof belongs to builder D; builder B
will validate its staging files and document any unavailable integration gate.

## Placement contract

All dimensions are **glTF X × Y(height) × Z in metres**, measured from the authored mesh. All roots have identity transforms at (0,0,0); exported positions are local. +Y up; front +Z. Origin is ground contact under the assembly / centre of the bedding face.

| node | size X × Y × Z (m) | tris | suggested placement / variation |
|---|---:|---:|---|
| `stone_hd_0` | 1.000 × 0.603 × 0.861 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_1` | 1.000 × 0.673 × 0.828 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_2` | 1.000 × 0.411 × 0.947 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_3` | 1.000 × 0.699 × 0.879 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_4` | 1.000 × 0.494 × 0.739 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_5` | 1.000 × 0.481 × 0.913 | 2,700 | Fractured field stone; nominal 1 m width. Large cut faces + chipped bedding. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_6` | 1.000 × 0.718 × 1.005 | 2,700 | Fractured field stone; nominal 1 m width. Weathered back, smooth crown with hard fractures. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `stone_hd_7` | 1.000 × 0.527 × 0.894 | 2,700 | Fractured field stone; nominal 1 m width. Weathered back, smooth crown with hard fractures. Use existing rock s as a starting scale; old stone units differ, match footprint rather than height. Yaw freely, tilt ≤.15 rad, burial 8–22% height; margins only. |
| `chip_hd_0` | 1.000 × 0.341 × 0.682 | 250 | Nominal 1 m shard for instancing at .035–.17 scale. Vary X/Z .65–1.3, yaw freely; low margin gravel. |
| `chip_hd_1` | 1.000 × 0.388 × 0.873 | 250 | Nominal 1 m shard for instancing at .035–.17 scale. Vary X/Z .65–1.3, yaw freely; low margin gravel. |
| `chip_hd_2` | 1.000 × 0.395 × 0.877 | 250 | Nominal 1 m shard for instancing at .035–.17 scale. Vary X/Z .65–1.3, yaw freely; low margin gravel. |
| `chip_hd_3` | 1.000 × 0.330 × 0.724 | 250 | Nominal 1 m shard for instancing at .035–.17 scale. Vary X/Z .65–1.3, yaw freely; low margin gravel. |
| `cart` | 3.567 × 1.453 × 4.658 | 14,688 | Wrecked bed, near-side snapped board + attached wheel and grounded off wheel on camera-facing left. Front +Z (shafts); yaw +π/2 maps it to old +X cart at (13.2,-4.9). Keep off wheel; do not detach islands. |
| `barrel_a` | 0.791 × 0.940 × 0.768 | 4,064 | Old upright, deeply recessed split lid; at (10.6,-4.3), muted set dressing. |
| `barrel_b` | 0.787 × 1.060 × 0.764 | 3,844 | Taller upright with missing lid board; at (45.5,-4.4); vary yaw 0–2π, scale .85–1.1. |
| `barrel_broken` | 0.990 × 0.975 × 0.974 | 2,808 | On side, sprung staves and missing sector; near cart at (11.3,-3.9); vary yaw, scale .9–1.1. |
| `crate_a` | 0.937 × 0.814 × 0.911 | 8,240 | Old slatted crate, split lid and proud brace; near (7.8,-5.9). |
| `crate_b` | 1.171 × 0.669 × 0.821 | 7,388 | Lower wide crate; vertical boards, missing front/lid boards; near (46.3,-4.0); vary yaw and burial up to .025 m. |
| `crate_c` | 0.937 × 0.664 × 0.911 | 7,004 | Lower open crate, broken rim; unique later-screen dressing outside fight band. |
| `fence_rail_a` | 2.665 × 1.224 × 0.204 | 1,384 | 2.5 m complete two-rail span, long axis X; irregular leaning posts. Place behind lane z≈-3.7. |
| `fence_rail_b` | 2.304 × 1.224 × 0.202 | 1,384 | 2.15 m span with snapped upper rail; combine with deliberate gaps; yaw ±.08. |
| `fence_rail_c` | 1.754 × 0.776 × 0.199 | 796 | 1.6 m short burnt span; single low rail; no automatic fire. |
| `planks_pile` | 1.675 × 0.173 × 1.526 | 2,492 | Nine thick overlapping planks; verge only. Scale .6–1.0, yaw freely; avoid repeated pile silhouette. |
| `sack_a` | 0.681 × 0.760 × 0.583 | 3,358 | Tied coarse sack, deep folds + continuous neck binding, upright. Cart or hut shoulder; no gameplay semantics. |
| `sack_b` | 0.852 × 0.640 × 0.851 | 3,726 | Squatter folded sack, dark torn seam + grounded grain/ash spill; group off-axis with one barrel or crate. |
| `tool_rake` | 0.720 × 1.561 × 0.115 | 1,768 | Nine iron tines with wooden handle; lean slightly against fence or cart. Root is at tine contact. |
| `tool_spade` | 0.358 × 1.572 × 0.071 | 544 | Thick iron spade blade and wood handle; lean at hut wall; matte, no gameplay role. |
| `pot_shards` | 0.976 × 0.342 × 0.900 | 744 | Six thick curved ceramic fragments, each grounded. Verge only; no whole gameplay urn. |
| `beam_fallen_a` | 2.392 × 0.307 × 0.352 | 1,992 | Charred checked beam, X long axis, split ends + coal crust; vary yaw and .7–1.2 scale. |
| `beam_fallen_b` | 2.372 × 0.308 × 0.359 | 1,992 | Second checked coal-crusted beam with different end breaks; avoid parallel repeats. |
| `stake_0` | 0.364 × 3.500 × 0.379 | 1,458 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `stake_1` | 0.322 × 3.850 × 0.323 | 1,216 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `stake_2` | 0.403 × 3.010 × 0.393 | 1,498 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `stake_3` | 0.374 × 3.595 × 0.375 | 1,340 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `stake_4` | 0.438 × 2.120 × 0.441 | 1,216 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `stake_5` | 0.372 × 3.620 × 0.374 | 1,458 | Barked split/pointed/broken stake. Height varies by variant; normalize scaleY to desired h (h/native height), width .8–1.2, lean ±6°, yaw; bury root .10–.25 m. Fire only at authored breached/burnt sources. |
| `rail_a` | 4.261 × 0.287 × 0.277 | 584 | 4.2 m split rail, X long axis; scale X to run, place lower face at target rail height minus half thickness. |
| `rail_b` | 4.264 × 0.276 × 0.285 | 584 | Alternative split rail / end cuts; vary yaw and X length instead of repeating full spans. |
| `breach_debris` | 2.667 × 0.747 × 0.535 | 1,208 | Rooted stump + three intersecting fallen stakes; use at palisade breaches; scale .8–1.2 and yaw. |
| `watchtower` | 3.163 × 8.854 × 3.163 | 22,876 | Half-collapsed tower: place at (31, terrainH(31,PALISADE_Z(31)+.9), PALISADE_Z(31)+.9), yaw 0. Platform 5.2 m. Retain six child fx_flame_N empties; no built-in fire. |

Atlas sets: one material + colour/normal atlas pair per file. UVs intentionally share material strips; do not bake per-node maps onto these overlapping UVs. COLOR_0 RGB is multiplicative pigment/contact AO, alpha is always 1 (not an ember mask). Use the exported Standard material or a matte Lambert adapter that preserves map, normalMap and vertexColors. Never route these meshes through the hut ember-alpha shader.

Use geometry instancing / screen-local merging for repeated stakes, stones and chips; naive per-object draws will exceed the stage draw budget. Clone geometry before baking placement transforms. Do not cache disposable HD geometry or materials across stages.

Breach pieces and the cart wheel are intentionally separate retained islands. The kit files contain overlapping independent library pieces at the origin; extract named roots rather than adding the entire GLB scene to the world.
## Checkpoint 2 — first fast geometry

Fast export succeeded: 6,722 stone/chip triangles, 23,012 prop triangles, 8,566
palisade/tower triangles. All requested roots exist and zero islands were discarded.
The first export revealed Blender's MATERIAL vertex-colour inference omits COLOR_0
through its multiply node; corrected export to explicitly name COLOR_0. Corrected
wall-plank cross-section orientation so crates/cart/fences show upright broad plank
faces while bed/lid/floor boards remain horizontal. No release build yet.

## Checkpoint 3 — QA fixes and first engine look

Preview engine fixture loads all three staging GLBs through the game's HD GLTFLoader
without touching src/public. RTX 5070, 0 page errors, 0 console errors; six Low/HD
shots in `progress/shots/hd-stage1/B/engine-preview/`. First framing is superseded:
cart edges cropped, tower occluded by a hut, and Low stone was not footprint matched.
Corrected fixture freezes the stage yaw/pitch, solves the projected bounding-box fit,
hides the same hut occluders in both tower arms, and normalizes the Low stone footprint.

QA caught an inverted fence post, coincident spoke-root caps and touching sack-binding
edges. Corrected per-island outward normals and removed the coincident attachment
coordinates while retaining every designed part. Props now PASS all geometry checks,
including strict 3 mm floating test. Stones PASS geometry except 4 tiny bevel slivers
(WARN, being investigated); all 12 separate mineral bodies retained. Palisade's first
strict QA identifies six floating tower joints; fixing actual attachment positions.
UV overlap/density/padding warnings are expected for repeated palette/strip atlas UVs:
all regions have a padded perimeter and sample the same continuous material inside a
tile. There is no unique UV AO bake to smear; height cavity is in colour, contact AO
is COLOR_0. Final warning counts will be recorded after release QA.

## Checkpoint 4 — preview gate and release start

Strict palisade QA now has 0 floating, inverted, non-manifold, inconsistent-normal or
degenerate parts. Fixed the tower collar fit to its hewn square posts and put nails
on the actual tapered surface; breach logs now overlap the rooted stump. Inspected
QA textured/clay sheets for stones, props and palisade. All geometry gates have no
FAIL. One extremely small stone triangulation sliver remains a WARN; no loose geometry
or missing mineral body. It is below 1e-10 m² and does not affect the silhouette.

The foundation's `hdtry` switch appeared during this work. Final capture will use
three `:only` entries and require each real HD loader record to say `hd`.
Preview2 camera/actor occlusions are superseded by the final fixture (hide hutBaked /
hutStrawCards and actors equally in both close arms). Stage camera quaternion is fixed;
only its position changes, with projected bounds fit around 60% of frame height.
The ONE release build follows, at 4096², with all 40 front/three-quarter piece views.

## Checkpoint 5 — release QA and atlas download hygiene

ONE geometry/atlas release complete. All three release authoring GLBs pass
validate-glb (4096 textures) and qa_model.py with no FAIL. Reviewed all 80 front/three-quarter views in the three complete dusk contact sheets,
opened selected individual views, and inspected QA clay/texture sheets.
Render-only reframing repaired the three crate close views; no geometry rebake.

First all-UASTC encode exposed wasted download bytes: unsampled atlas regions still
contained random grain. Packaging now clears only unused 1024² tiles (stones use
0–7; props 0,1,3,4,5,6; palisade 0,1,3,4), retaining 4096² resolution. A raw-pixel
assert proves zero changed channels in every sampled tile. Source geometry is
unchanged. The builder CONFIG/helpers now reproduce the cleared unused tiles on a
future run. This is texture packaging cleanup, not a second release build. Kept
UASTC colour and normals to preserve detail; no albedo lift or extra runtime maps.

The release PNG engine fixture also passed through **hdtry** (High, all three actual
loader records `status: hd`, 0 fallback, RTX 5070, 0 page/console errors).
`progress/shots/hd-stage1/B/engine-png/` is the source-format comparison. Actor bodies
are hidden equally in both arms; tower hut meshes are hidden equally to expose its
lower braces. Existing fire/light is retained, so other huts' flame cards can be
visible without the occluding hut shell in this diagnostic view. This does not add
fire to the assets. Cart: thicker wheel/spokes and split sideboards; tower: missing
platform boards, ladder and bracing; stones: finer bedding/creases versus the coarse
Low wedges. No albedo lift was used. Final compressed fixture supersedes PNG evidence.


## Release QA warning interpretation

All three authoring files: strict 3 mm floating test passes, 0 inverted shells,
0 non-manifold edges, 0 inconsistent-normal edges, 0 loose vertices, 0 UVs outside
the atlas. `qa_model.py` reports WARN overall, not FAIL.

| file | triangles | intentional UV overlap px @1024 | density: crushed / stretched / folded | padding probe px (@4096 threshold) |
|---|---:|---:|---|---:|
| stones | 6,660 | 201801 | 145 crushed / 0 stretched / 365 folded | 28145 |
| props | 23,012 | 288211 | 1814 crushed / 1486 stretched / 641 folded | 13381 |
| palisade | 8,566 | 166965 | 1016 crushed / 580 stretched / 31 folded | 1854 |

- Overlap: reused wood/bark/iron/stone/cloth/clay material tiles, deliberately shared
  by all corresponding pieces and many faces. These are sampled material atlases,
  not unique lightmaps. No contact AO or cavity is baked across overlapping objects.
- Density/distortion: nails, long rails, thick end caps and flat fractures deliberately
  allocate different texel density within the same material strip. Projected cap UVs
  can reverse winding. They sample continuous procedural texture; there is no unique
  baked image feature that folds/smears. Inspected piece views at 640² and game closeups.
- Padding: the QA probe counts repeated islands inside the same continuous tile. Each
  material region's true edge padding is 25 px at 4096, exceeding the 8 px bake margin.
  Atlas clearing preserves every sampled tile exactly; raw-pixel delta is 0 and every
  UV is asserted to be in a retained region.
- Stones only: one sub-1e-10 m² bevel triangulation sliver remains. It produces no loose
  part or inverted/non-manifold surface and is below visible scale. Original designed
  mineral bodies remain intact (12/12); no island cleanup selected a largest component.

Builder B does not run the whole-stage High gate / five-stage Low proof, because those
create release/integration outputs owned by D and may write public/_bench. No such
output, server, public asset, runtime source, shared library, commit or push was made
by B. Those integration gates are required before D's promotion.

## Checkpoint 6 — compressed shipping bytes

Final three GLBs total **42.02 MiB** after clearing unused atlas tiles, keeping all
six maps at 4096² in UASTC+zstd with mips, sRGB colour / linear normal. Meshopt has
float32 positions (`-noq`); all node names, frames, material names, vertex attributes
and extras are retained. `release/package-report.json` contains final hashes/counts.

`release/verification.json`: meshopt-decoded triangle multisets match the authored
geometry per node at 1 µm position precision (excluding the known zero-area sliver).
HD self-check PASS, zero warnings, on all three compressed files, including their KTX2
headers/transfer/mips and named-node contract against authoring. Extracted KTX2 masters
are in `release/textures/` for review; GLBs embed them, so D ships only the GLBs.

`qa_model.py` and legacy `validate-glb.mjs` cannot read KTX2/meshopt containers. Their
final checks therefore use `release/validation/`: **decoded actual shipping geometry**
plus the original PNG equivalents of the maps. This is generated from the shipping
bytes, not a separately rebuilt model. Actual compressed containers additionally pass
hdcheck and the real engine loader. Shipping QA sheets / JSON: `qa-shipping/{stones,
props,palisade}/`. No geometry, texture dimensions or sampled colour is loosened by
this validation representation.


## Final hand-off — builder B complete

40 independent named placeables + 6 tower flame empties, **38,238 triangles total**,
**42.0185 MiB** for the three embedded-texture compressed GLBs. One release build.
Ready for D's promotion; B has not published anything to public or registered assets.

| shipping GLB (under `progress/tmp/hd-s1-kit/release/`) | triangles | MiB | SHA-256 |
|---|---:|---:|---|
| `env_stage1_hdx_stones.hd.glb` | 6,660 | 18.6257 | `c824efbb38e1a48b87e0af970008998b970b78ea4023002754eca75bb48e2b80` |
| `env_stage1_hdx_props.hd.glb` | 23,012 | 14.1206 | `4deec418a29d4b6c15f47c5f3ea6dbd34dff020db7bede6693bef80675ef2938` |
| `env_stage1_hdx_palisade.hd.glb` | 8,566 | 9.2722 | `168513b6aa0811f4a1b1251aecaccdbe9d449b4c43f03526add2166efb36f9ab` |

Evidence and metadata:

- `progress/tmp/hd-s1-kit/release/handoff.json`: final immutable-file hashes, capture
  loader records and evidence index. `.hd.json` sidecars contain node sizes/counts
  and the tower flame anchors (optional integration metadata).
- `progress/shots/hd-stage1/B/{cart,watchtower,stones}-closeup.png`: accepted matched
  Low/HD panels from the **shipping compressed bytes**, same stage-camera quaternion
  and lighting. Only camera position changes along the view ray; common occluder
  hiding is described above. Inspected all three; HD forms accepted for this hand-off.
- `progress/shots/hd-stage1/B/engine-release/stage-high-s0.png`: actual High game-camera
  look with D's current staging integration and all B files active via hdtry.
- `progress/shots/hd-stage1/B/engine-release/report.json`: RTX 5070, 0 page errors,
  0 console errors, all three `hd.current.items[*].status == hd`, no fallbacks.
  Loader times 1.15–1.32 s for B's set in this run; this is not a whole-stage cold-load
  or performance certification. Four non-error GLTFLoader POSITION min/max warnings
  remain in the scene. Every B POSITION accessor has min/max, both authoring and
  shipping; the source of those scene warnings was not isolated by this builder.
- `progress/tmp/hd-s1-kit/qa-shipping/{stones,props,palisade}`: final decoded-shipping
  QA sheets reviewed, no FAIL; legacy validator PASS; actual compressed hdcheck PASS
  with 0 warnings. Stones retain one invisible tiny sliver; atlas UV WARNs are
  deliberate and explained above. The shipping stones padding probe is 18,292 px
  (the other final UV counts equal the source QA table).
- `progress/shots/hd-stage1/B/release/{stones,props,palisade}-contact.png`: every piece,
  front + three-quarter, with node names and per-node triangles, under dusk lighting.
- `release/verification.json`: all named geometry matches precompression and all
  frames, attrs/extras survive. `atlas-unused-proof.json`: no sampled pixel changed.

Rebuild / review commands (from repository root, Node v24):

```
KCA_CYCLES_DEVICE=CPU node tools/blender-run.mjs --owner hd-stage1-B --mem-mb 6000 -- -b --factory-startup -t 8 -P blender/build_env_stage1_hdx_kit.py -- --fast
# --preview all for low-res dusk pieces; --release --sheets for a fresh full build.
node progress/tmp/hd-s1-kit/package.mjs
node progress/tmp/hd-s1-kit/verify-package.mjs
bash progress/tmp/hd-s1-kit/shipping-qa.sh
```

The package script uses the project's installed encoders (0.5.4 KTX2 / 1.3.0 gltfpack).
For a fresh bake into this same path, remove/replace only B's old `release/authoring/`
source copies first, so packaging takes that new export. Do not run another release
for this round. The existing release is frozen at the hashes above.

Refs used: approved cart-props (staves/hoops/spokes/planks), palisade (split tops,
bark/joints), hut-gutted (fractured mineral/wood), materials board (cavity/char/value),
game-camera s0–s2 (quiet lane, margin hierarchy), baseline High s0–s2 and procedural
source (scale/placement/envelope). Refs wanted: none for this kit; composition parity
and final performance judgement remain D's stage-wide gates.

All B Blender, encoder and capture processes are closed. No server was started or
stopped; `kca-dev-5190` remains active. No B public/_bench output exists. No subagents,
commits, pushes, runtime-source edits, public-asset edits or shared-library edits.

## Pass 2

### Milestone 1 — rejection audit and preserved baseline

Read the B2 brief, common rules, original B brief, blueprint, engine/HD contracts,
model-builder instructions and references; inspected the first-pass sheets and
mineral/timber/cart/palisade targets. Pass 1 is rejected: its acceptance language
above is historical and superseded by the orchestrator's review.

Preserved the complete first release in `progress/tmp/hd-s1-kit/release-pass1/`
and its three builder scripts in `progress/tmp/hd-s1-kit/B2/`. Pass 2 keeps all
40 node names, ground-contact origins, +Y-up/+Z-front convention, six tower fire
anchors and tower envelope. No src/, public/, shared libraries or Low builders
are edited. No subagents, git writes or server changes.

Construction target: 2–3k fractured mineral stones with crisp cut faces, arris
chips, two bedded variants and two weathered backs; 1.2–1.5k visibly distinct
stakes; irregular split rails; folded/tied and split-spilling sacks; checked
charred beams; an 8–15k cart; a 15–30k tower with deck gaps, broken railing,
lashed joints and collapsed roof truss. Surface texture is mineral fBm/grit and
lichen on stone, bark/longitudinal checks on timber, with dark ground contact
and burn gradients. Never use a brightness increase for detail.

Attachments are closed retained shells touching their assembly. No largest-
island cleanup is permitted: before/after vertex/face counts and all component
sizes are asserted. Fast neutral-light review precedes the single release.

### Milestone 2 — fast construction and neutral-light audit

Fast geometry is now approximately 14.5k cart / 22.9k tower / 1.2–1.5k per stake,
584 per long rail and 1,992 per checked fallen beam. Crate B is a low wide box
with vertical boards, a missing front board and missing lid boards; A retains
horizontal boards + diagonal brace. Sacks have deep radial/neck folds, continuous
bindings and rooted knot tails; B has a dark split seam and grounded grain/ash.

Six fast contact renders (all 40 nodes, two views, dusk + neutral at +1 EV)
exposed a cap UV clamp on one tall stone: fixed by centring tangent projection
and asserting every stone corner stays inside the guarded material tile. The
mineral atlas is now isotropic multi-scale grit/pores, grey-blue/brown mineral
pigment, mottled lichen and cavity. Its linear albedo ceiling is .145; base values
are lower than pass 1, never lifted. More varied oblique plane cuts replace the
repeated trapezoid outline. Densely displaced mineral backs are simplified to a
2.7k target without removing components; chips target 250. Removed the wide
barrel wrap gap that exposed a conspicuous grey background line. Sacks now use
continuous smooth normals over their physical folds.

Fast props QA: no FAIL; 0 floating parts >8 tris, 0 inverted, inconsistent,
non-manifold or degenerate geometry. Three <=8-triangle debris warnings are the
separate, intentionally grounded grains in sack B's spill. The actual shipping
format and per-node retention will be checked again after the one release build.

### Milestone 3 — isolated attachment audit and engine preview

Per-node audit (each placeable alone, so another overlapped kit node cannot hide a
gap) caught two floating crate A lid boards, one crate B lid board, a stake nail
and an internal shattered prong. Lowered the lids onto the rim, placed the nail on
the tapered/leaned core and extended the prong through the fractured crown.
All designed components remain retained; the tower passed this isolated audit.
Added real horizontal recesses through both cut and rounded surfaces on the two
bedded stones, plus a matte roughness/rust atlas (no albedo increase). Every file
still uses one material and one atlas set. Sack silhouette is revised to taper
continuously into the tied neck, retaining physical vertical folds.

The fast actual-engine comparisons have all three B loader records `hd`, RTX 5070,
zero page/console errors, with camera quaternion fixed and framing solved from the
three-arm bounds. The fixture hides actors/hut occluders equally in diagnostic
closeups; the palisade test additionally hides the tree crossing the test stretch.
The untouched game-camera still is captured before any diagnostic modifications.
At original dusk light the cart and rear palisade are very dark, so the required
neutral sheets remain essential for surface review. No light or albedo was raised
to conceal that integration limitation. Final compressed-byte captures supersede
these previews.

Mineral preflight refinement: rejected unintended repeating lateral ridges in the
neutral clay review. Replaced the directional sculpt sine with isotropic 3D
pitting; only the two deliberate bedding variants retain strata. Retained the bedding grooves on the sculpted backs while keeping fracture caps
planar. The extra cap-ring method was rejected after its topology assertion found
a sliver. Welded coincident construction vertices before decimation and reduced
bedding depth; all 12 mineral bodies then pass the one-component assertion. Added a hard **one connected mineral body** assertion,
in addition to the existing zero-discarded-island assertion. No triangle/island
cleanup silently removes these defects. All stone UV distortion checks now pass
(0 crushed, stretched or folded faces); overlapping material sampling is deliberate.

Final framing correction: the cart's off wheel was on its far side and hidden
from the stage view. Moved it to the camera-facing side, gave the near upper
sideboard a broad snapped gap and individually grounded the loose wheel/board
to the shaft contact plane. This changes the cart's local X/Z envelope; the final
placement table below supersedes the pass-1 dimensions. Crate lids have real
inner support cleats rather than hovering above the side walls.

### Milestone 4 — pre-release gates passed

All per-placeable attachment audits pass: zero ungrounded disconnected shells or
inverted components in every prop and every palisade piece. Grounded detached
pottery/grain/wheel/board parts are retained and identified explicitly. Mineral
assertions pass for all eight 2,700-triangle bodies and all four 250-triangle chips.
The cart is 14,688 triangles with its off wheel visible at the stage-camera yaw.
The tower is 22,876 triangles, within the original envelope. Stakes stay within
1,216–1,498 triangles; six broad axe-cut planes on pointed crowns, two shattered
tops and a short coal-black broken stake. No release build has yet been repeated.

Verified the three pass-1 backup hashes against their original package report,
then cleared only B's release staging directory. Started the ONE 4096² release
build. It includes albedo, tangent normal and matte roughness/rust ORM per kit,
all procedurally authored. The same UASTC+zstd + meshopt/no-quantization recipe
will package these bytes. No src/, public/, Low asset, shared library or server
changes by this builder.


### Milestone 5 — one release authored; packaging and evidence

The single release build succeeded: **124,254 triangles** (stones 22,600; props
68,216; palisade/tower 33,438). All mineral bodies pass the hard component-count
assertion. Every designed mesh's vertex and face counts survive object creation,
with all island sizes recorded and no discarded part. Tower envelope remains
3.163 × 8.854 × 3.163 m (within 10% of the donor), six unchanged fire-anchor names.

Updated the placement-contract table above to final sizes/counts, including the
cart's camera-facing grounded off wheel. Origins and names stay the same. Export
uses a single atlas/material per kit with colour, normal and roughness/metal maps;
stone remains .87–.99 roughness, timber .84–.99, rusted iron .79–.97. No surface
is given wet glare. Rendering six final contact sheets and encoding all nine maps
in UASTC+zstd, followed by meshopt without position quantization.


### Milestone 6 — compressed shipping verification and QA

All three containers pass hdcheck with **zero format warnings**. Nine 4096² maps
are UASTC+zstd, 13 mip levels, sRGB albedo / linear normal and ORM. All positions
remain float32. All 40 names and six flame empties, transforms, attributes and
extras survive. `release/verification.json` decodes the actual meshopt bytes and
compares per-node triangle multisets against the single authoring export at 1 μm;
all match. No compression rebuild or additional release bake was performed.

Legacy validate-glb passes all three decoded shipping representations. Full
qa_model.py on those representations has **no FAIL**: 0 floating parts >8 tris,
0 inverted shells, 0 non-manifold or inconsistent edges, 0 loose vertices and
0 out-of-range UVs. Stones and props have 0 degenerate faces. Palisade has six
sub-1e-10 m² triangles after the QA weld, at the collinear six-facet axe caps;
the geometric multiset check records ten pre-weld tiny triangles across stake
0/1/5. None forms a detached island or alters a visible silhouette. They are
retained explicitly and explained, never silently cleaned away.

UV overlap/padding warnings are shared sampling of continuous material tiles,
not unique lightmaps. Guard borders are 4.5% of each 1024² tile (46 px on release);
all stone corner UVs have an explicit no-clamp assertion. Stone distortion is
PASS (0 crushed, 1 stretched, 0 folded of 22,600 triangles). Props/palisade
distortion warnings are longitudinal timber/bark strips, narrow caps and
small lashings/nails with intentionally different density; reviewed under both
lights and at 1200² focal views. Nine tiny debris warnings are intentionally
grounded separate grain/ash from sack B (confirmed by per-node surface audits).

Final isolated per-placeable audits in `release/attachments-*.json` all pass:
no ungrounded disconnected part, no inverted part. Stones are 12/12 single
connected bodies. All authored islands and their vertex sizes are retained.

| B2 file | triangles | MiB | SHA-256 |
|---|---:|---:|---|
| `env_stage1_hdx_stones.hd.glb` | 22,600 | 19.8706 | `7464066e04eac0ac4e6fbf6ed89ae545bcc514942db990c8c96ce2c35c8dacb4` |
| `env_stage1_hdx_props.hd.glb` | 68,216 | 21.1076 | `7d700443a0bf777504549acd5cdd23635d476343016902759f172a352e424341` |
| `env_stage1_hdx_palisade.hd.glb` | 33,438 | 15.1793 | `c24986911782664c65e9e9449d2c81c3c06edc6cd0c79708fac06258ba2e5f08` |

The three GLBs total **56.1576 MiB**. No new shaders or runtime code are shipped
by B; all extra roughness/metal variation is in the existing atlas material.
The integrated stage's cold-load/download/performance/VRAM gate and five-stage
Low proof remain D's required release gates. B writes no public/_bench output.


### Milestone 7 — game evidence and self-review

Captured actual compressed shipping bytes through **hdtry**, High, 1600×900,
on the RTX 5070. Screen 0 and screen 1 both load all three B records as `hd`,
with **0 page errors / 0 console errors**, no fallback. Screen 1's probe confirms
the actual 1600×900 drawing buffer. No test prop was placed upright in the lane
centre: stage integration's tools are laid flat and dressing stays on the verges.

The six matched 3-way dusk panels compare Low / rejected pass 1 / pass 2, with
fixed stage yaw/pitch and cameras translated along their view rays. Footprints
are matched; the flat bedded stone uses the Low slab (`stone_1`), the other two
use Low `stone_0`. Actor/hut occluders are hidden equally in all diagnostic arms.
The cart's horizontal extent limits the full-assembly framing before its height
reaches 60%; the tower uses the 60% projected-height fit. The palisade comparison
is moved from the x≈11 breach to an intact x≈0 stretch: Low uses the actual full
procedural wall at that location, the HD arms use the same six-variant test bay;
only HD bay bounds determine that camera. The intervening tree is hidden equally.

Supplementary `neutral-*-closeup.png` panels use the same cameras with neutral
existing key/fill/rim/hemi lights set identically in all three arms. They are
explicitly labelled **diagnostic**, not a pass of the stage dusk gate. No image
exposure processing, material brightening or albedo lift is applied to those
captures. Blender neutral sheets use the separately requested +1 EV studio setup.

**Self-review / status: PARTIAL, not approved for promotion.** Stones have a
clearer mineral/fracture read than pass 1, including bedded and weathered forms,
without the former UV smear. The cart's fallen wheel/broad damage and tower's
construction are improved in the neutral views. However, under the mandated
stage dusk light the wood focal surfaces (cart, tower and palisade stretch) do
not establish a clear enough improvement over both prior arms. The intact-wall comparison also shows that Low still has a richer bark read than
the kit: the HD timbers remain too smooth/regular, even in the neutral diagnostic.
This needs an art/material correction, not simply an exposure increase. Following
rule 5, this builder does **not** certify that visual gate. Neutral evidence and higher
triangle counts are not substituted for it. The orchestrator should review the
material/light integration or schedule another art pass before promotion.

All requested construction, backup, export, technical QA and evidence files are
provided for that review. This is a usable **candidate** package, with pass 1
preserved intact. Whole-stage High performance/VRAM/load and Low-unchanged proof
remain D's integration gates. No source/public change, commit, push, server
restart, subagent or message to another service was made by B.


### Final evidence index / cleanup

- Complete all-40-piece sheets: `progress/shots/hd-stage1/B2/release/`
  `{stones,props,palisade}-{dusk,neutral}-contact.png` (front + three-quarter).
- Nine 1200² focal details: `progress/shots/hd-stage1/B2/release/details/`.
- Matched shipping-byte gates: `progress/shots/hd-stage1/B2/`
  `{stones,stone-2,stone-6,cart,watchtower,palisade}-closeup.png`.
  Supplementary neutral counterparts have the `neutral-` prefix.
- Screen 0: `progress/shots/hd-stage1/B2/engine-release/stage-high-s0.png`;
  screen 1: `progress/shots/hd-stage1/B2/game-s1/shot_00000.png`.
- Actual loader/camera proofs: `B2/engine-release/{fixture,report}.json`,
  `B2/game-s1/{hd_probe,report}.json`, and the final intact-palisade reframe's
  `B2/palisade-final/{fixture,report}.json`. All are clean RTX 5070 captures.
- Four scene GLTFLoader POSITION min/max warnings remain, as in pass 1; every
  B accessor has valid min/max and all B hdchecks have zero warnings. They are
  recorded, not treated as console errors or hidden.
- Technical data: `release/{build-report,package-report,verification,qa-summary}.json`,
  `release/attachments-*.json`, decoded actual shipping QA in
  `progress/tmp/hd-s1-kit/B2/qa-shipping/{stones,props,palisade}/`.
- `release/builder-result.json` and `release/handoff.json` record **partial**;
  this candidate must not be mistaken for an approved promotion.

Reviewed the final six sheets, QA clay/texture sheets, focal details, both game
stills and the final comparison panels. All started encoder, Blender and capture
processes have exited; browser cleanup is handled by capture.mjs. No owned process
is left. The shared dev server and other agents' processes were not touched.
