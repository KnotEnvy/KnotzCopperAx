# Stage3 Eaglespine Skies — r32 blueprint

Lead Astra high. First build Sol6.1 xhigh procedural feather forms/materials, Opus5.5 xhigh sky/light and sole release owner. One build -> five-seat board r3 -> one Fable/Astra fix -> final board r4. Only Stage5 and Stage3 in flight.

TARGET READ at1600x900 belt framing,1P/2P: warm readable fighters on a dark umber living eagle, silhouetted against layered cool blue-grey cloud/spire depth. No cream lane, peach wash or wood-shingle read. Preserve the current ~23%-height fighter framing, eagle head at right, wingbeat silhouette, full playable lane and ring-out warning lip.

REFERENCES approved: docs/refs/c2/envs/stage3-env/r32/{stage3-spine-lane-paintover,stage3-boss-depth-paintover,stage3-feather-material-sheet}.png. Reduce golden highlight coverage relative to these pictures; ignore generated fighter/anatomy/camera reprojections. Read docs/notes/stage3-env.md, progress/items/stage3-env.json and Stage1 house reference docs/notes/lookdev-stage1.md. Previous r1 failure small fighters fixed by r2 camera; do not regress it. Remaining r2 gap (5.75) is one beige value band, with slat-like wing coverts and repeated neck rings secondary. Fresh all4screen1P/2P captures confirm beige grouping; actual Wyrm Rider fight missing from baseline windows. Opus closes this before scene edits.

## Value/material/light plan
These are final rendered L* hypotheses, not instructions to brighten albedos.
| Plane | Target / construction |
|---|---|
| Sky/clouds | Cool blue-grey broad L*45–65; sparse brighter warm clouds, deeper zenith. Existing cloud sea/puffs, no extra full-screen passes |
| Far spires/keep | Desaturated cool stone, diminishing contrast with depth; maintain stage landmarks and final keep |
| Eagle midmass/wing | Dark umber L*20–35, selected overlap ridges35–45. Continuous coherent mass through wingbeat, no pale edge on every feather |
| Walkable spine | Same dark feather family softly lit L*30–45, less bright than pale foes. Remove cream FT.edge treatment inside lane; retain true hazard lip cue |
| Fighters | Existing albedos/gear untouched, restrained warm directional key/rim against cool sky/dark deck. No albedo floors or uniform outline |
| Neck/head/beak | Keep donor GLB and anatomy unchanged. Stage-local environment material response may harmonize it; no geometry rebuild or actor/mount edits |

Feathers roughness ~0.75–0.9, broad quiet directional sheen, quills/vane directional texture, asymmetric tips and grouped variation. Turn down thick pale atlas fringes; don't darken by crushing everything to black. No literal planks, fur carpets, glowing feather material or hard painted lane stripe. Preserve sky motion/arch banking/keep finale.

## Parts / construction / budgets
| Piece | Attachment/parent | Method | Tri/draw budget | Low path |
|---|---|---|---|---|
| Body contour feather layers | Existing eagle.group/hull and current feather roots | Deterministic grouped length/width/asymmetry/overlap, cupped cards; keep roots under shell | <=current body triangle count, same merged layer draws | Existing subdivision/card count or lower |
| Wing covert/primary/tail layers | Existing wing roots and deformation attributes | Coherent vanes with varied curved tapered tips; repair repetitive slats through shape/material, no per-barb meshes | <=current totals+10%, same draws | No higher subdivisions; keep shared motion |
| Feather atlas/material | Same8 slots/UV convention/exports | Deterministic procedural canvas atlas, toned fringe, directional barbs and quill | Existing1024x1024 atlas, no new texture/material slots | Same atlas, no added expensive loops |
| Hull/deck collision/head | Existing EAGLE/deckY/groundAt | Retain exactly | Donor unchanged | Existing |
| Clouds/spires | Existing sky group | Grade/hue/roughness and existing density arrangement | <=baseline+2draws, no more than existing translucent layers | Existing reduced clouds/particles |

Stage total Low ceiling <=1.5M triangles,<=400draws, every stage×phase approximate1650Ti<=12ms. High1440p rawRTX5070<=12ms. Baseline Stage3 Low reveal/combat/cast/boss7.66/7.85/6.90/6.70ms; High1.12/1.12/1.07/0.94ms. Allstage Low max8.62ms. No GLB changes planned, so validate/Blender QA applicable only if scope later explicitly expands. Check procedural buffers/normals/UVs/finite attributes and actual runtime errors meaningfully.

## Ownership/interface
Sol owns ONLY scratch copies progress/tmp/env-r32-stage3-feathers/candidate/src/levels/stages/stage3/{feathers,eagle}.js and scratch evidence/HANDOFF.md in that parent. Start from live files and record base hashes; import paths remain intended repo-relative. Never write live JS in this task: Opus must capture untouched baseline boss first. Maintain all exports and signature semantics: FT, featherAtlas, buildFeathers, WING_GLSL, featherMaterial, underMaterial; EAGLE, hullP, deckY, buildEagle and runtime update/look/screech interfaces. Preserve EAGLE shape/walk/head/beat, feather deformation attributes/uniforms, foot ruffle, ringZones and ground height. CONFIG seeded deterministic within module. No Blender or GLB writes. Deliver patch plus candidate files, no apply/promotion.

Opus owns live src/levels/stages/stage3.js, stage3/sky.js, stage3/fx.js (only if needed for colour), docs/notes/stage3-env.md, progress/tmp/env-r32-stage3-scene/**, progress/shots/stage3-env/env-r32-build/**. Stage3 ringout.js read-only. Other files/shared paths forbidden. Opus first captures actual baseline Wyrm Rider1P/2P via debug scenario with current code, then prepares sky/lighting on donor feathers. Does not wait/poll Sol. Later a separate Opus integration task owns applying the two candidate JS files and single final release. No simultaneous writes.

## Gates / promotion
First tasks return independently. Opus closes baseline boss gap before edits. Combined gates only after both handoffs: validate deterministic buffers; all4screen tour+fight1P/2P1600x900 including actual Wyrm Rider, bank and ring-out motion, clips with evenly-spaced full-span strips, half-size actor and eagle silhouette check. Zero page/console/game errors, no missing ground/contact or deformation spikes. Match baseline cameras/timing. Never alter gameplay scripts or encounters for visuals.

Same-session baseline/candidate dist A/B, GLB unchanged verified by SHA7b9235f4d5b7dc4a8c2d89e89e071b1b69ca0870aa298ceb2dd0673010d9aac0. Low allstages×phases gate and HighStage3allphases; report clean samples and any errors, no public/_bench leftovers. No promotion if gate fails. Note file before/after hashes, screenshots/panels, numbers and known gaps. Runner checkpoint commit on environments-r32 only with exact Opus trailer, then boardr3. No pushes/branch switches. Keep:5190 up; captures only capture.mjs.
