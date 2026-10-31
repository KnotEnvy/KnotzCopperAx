# Stage 1 HD — D1 composition + High-tier scene code (Opus 5.5 xhigh)

Brief: docs/notes/c2-briefs/hd_r34_stage1_D1_composition.txt (+ hd_r34_common_rules.txt). Branch hd-stages-r34.
Base for the Low-unchanged proof: **fa0363c3**. Scratch: progress/tmp/hd-s1-compose/. Panels: progress/shots/hd-stage1/D/.
Ownership: src/levels/stages/stage1.js, src/levels/stages/stage1/** (High branches + new hd*.js).

## Checkpoint log

- **19:15 C1 — read-in + plan.** Read the brief, rules, blueprint, A/B/C briefs, foundation §1-§8, refs REVIEW + images,
  baseline notes/stills, all of stage1.js + stage1/**, lookdev r16. `&hdtry` does not exist yet (the foundation follow-up
  child is adding it now: package.json already modified). Builders: only C has started (notes + venv); no deliverables.
  - Measured: Low kit stones `stone_0..2` are ~2.2 m wide, origin at the CENTRE (y -1..+1); the Low placement puts the
    centre 0.16·s below ground and ~57 % of each stone is buried. B's stones have origin at ground contact → a size
    normalisation is needed (see "Stones" below).
  - Camera per screen (baseline details.json): x = 4.13 / 23.13 / 43.13, y 3.9, z 13.8, look (x, 1.6, 0), fov 32.
  - Grass budget (createGrass: 6 tris per blade): main field ~130k, foreground band ~190k, far field behind the
    palisade ~185k tris (mostly fogged) → the far field is where budget moves to the verges.
  - Stand-ins written: `node progress/tmp/hd-s1-compose/make_standins.mjs` → progress/tmp/hd-s1-compose/standins/
    (B stones 8+4, props 18 colour-coded types, palisade 6 stakes + 2 rails + breach + watchtower with 4 `fx_flame_*`
    empties, C trees = the Low procedural trees exported (placement-equivalence check), C lane = a feathered 184k-tri
    test sheet at terrainH with -6 cm wandering ruts). Pieces are laid out side by side in the file (the placement
    code must strip each root's layout translation).
- **20:30 C2 — High layer wired + first proof.** New High-only modules (stage1.js imports `stage1/hd.js` DYNAMICALLY
  only when `ctx.detail === 'high'`): `hdKit.js` (load extras that the active HD set lists, named-node → piece with the
  root's layout translation stripped, InstancedMesh per piece part), `hdPlace.js` (stones, trees, palisade + tower,
  wood props at the Low stations), `hdLane.js` (C's lane + Low terrain sunk 0.45 m inside its footprint − 1.5 m, hut
  heat bounce on the lane material), `hdDressing.js` (per-screen clusters; procedural fallback pieces), `hdGrass.js`
  (6 layers). kit.js: High reads `assets.sidecar()`; Standard material only when an HD kit ships ORM maps.
  stage1.js diff = 6 branch points, the Low statements unchanged (`if (!(hd && hd.X(...))) <Low statement>`).
  - `&hdtry` landed (foundation follow-up): stand-ins load through it; High + all stand-ins: every part 'hd', 214 draws,
    0 page/console errors (s0). High fallback (no HD files): 154 draws, 0 errors.
  - **Mid-way lowproof (stage 1, ledger + captures) PASS**: progress/tmp/hd-s1-compose/lowproof-mid/lowproof.md
    (ledger same, 0 `.hd.` fetches, 0 High-only modules on Low; captures within the base-vs-base floor).
  - Shadow frustum measured (progress/tmp/hd-s1-compose/frustum.mjs, every screen identical ±0.5 m because the
    shadow camera follows the focus): receivers out to z -16 (hut rows) need light-space [l -7.3, r 21.0, t 20.8,
    b -4.6] (28.3 × 25.4 m); the Low default [-17, 17, 15, -11] wastes 10 m on the left and misses the far-right hut
    roofs. To z -12: [-7.3, 16.5, 18.2, -4.6].
- **20:00 C3 — C's real lane/trees integrated; render options measured.**
  - C's release candidates (progress/tmp/hd-s1-ground/release/, lane 43.5 MB KTX2 8192×2048 maps + 296k tris, trees
    10.6 MB) load through `&hdtry` into my code path unchanged: lane node `lane_hd` world-aligned, Low terrain sunk
    under it (no seam visible at the game camera), trees placed from the Low `mid`/`far` lists by variant index with
    the Low bbox tops matched. 0 page/console errors. The ground now reads as dark clay with wandering troughs + lips
    (no stripes, no hex cells). Region values (sRGB luma, s0 2P): belt 39.4 → 30.2, near verge 46 → 29.5 — C's albedo
    is darker by design (no pale ash carpet). Lane hut-bounce now has a reflectance floor of .28 (Low's mud got
    ≈ .25-.4 from its paler pigment) → belt 32.4, back verge 38.5: the warm pools in front of the huts are back.
  - Dressing rule (after s1 review): the near verge (z > 2.9) gets only LOW pieces (beams, planks, shards, tools laid
    flat, small stones); fences/crates/barrels/sacks go to the back verge or the hut fronts. B's tools are upright
    1.56 m pieces (root at the tine contact) → laid flat with Rx(-π/2) + half thickness.
  - B contract applied (docs/notes/hd-r34/stage1-B-kit.md placement table): stones match the 2·s footprint, keep B's
    proportions within ×0.85-1.15 of the Low crown, buried 10-22 % of height; stakes height-normalised per variant,
    root buried .10-.25 m; cart yaw +π/2; tower at the Low spot, yaw 0, fire from its fx_flame_N empties.
  - Grass (budget script progress/tmp/hd-s1-compose/grass_budget.mjs): verges were Low-sparse because fbm2 is narrow;
    clump mask (≈ 43 % cover) × density 28 → ≈ 3.3 tufts/m² average on the verges with bare mud between; field 7.5;
    hut stubble rings 9/m² (0.12-0.36 m, ash-grey tips); far field 0.9 → 0.6.
  - **hd.render A/B (perfbench --baseline self, Stage 1 High 2560x1440, combat/boss, 12 samples, raw RTX 5070 ms):**
    shadow 4096 default frustum 1.50→1.55 / 1.62→1.67; shadow 4096 + fitted [-8, 21.5, 21, -5.2] 1.50→1.55 /
    1.61→1.70; anisotropy 16 ±0.01; envResolution 512 ±0.00. Visual: fitted 4096 = crisper actor/prop shadows, no acne.
  - AO (`hd.render.ao`, landed by the follow-up): defaults (r1 i3) darken the dusk foreground (near verge 30→24,
    frame bottom 24→17) and dim the fighters; gentle (r0.5 i1.5) deepens rut troughs and grounds props but still drops
    the foreground 3 points. Decision pending B's pieces + perf.
- **20:10 C4 — full HD chain verified with the builders' files.** `&hdtry` with A preview6 (kit variant + `.hd.json`),
  B pass-1 release (stones/props/palisade — B is rebuilding as pass 2 after rule 12; same node contract), C final
  (lane + trees): all six items `hd`, module `hd.render` applied (game.hdRender: shadow 4096 + fitted frustum,
  anisotropy 16 on 18 textures, env 512), 0 page/console errors, 212-225 draws, 1.7-1.8 M tris on screen (s0-s2 2P).
  Verified against B's real bounds: every B node has its bottom at y = 0 (ground-contact origin; fixed the fallen
  breach rails that floated 9 cm), the cart's +Z shafts turn to +X with yaw π/2 (spans x 11.7-16.5, z -7.1..-3.7),
  the tower's six `fx_flame_N` sit at y 5.0-5.25 (platform 5.2) → six flames + the Low glow/smoke/sparks/light spot.
  Near-verge stones keep the Low crown (a tall B variant there hid feet). AO measured: +0.74-0.86 ms at 1440p
  (combat 1.50→2.36, boss 1.61→2.35) → **not adopted** for Stage 1 (see C3; candidate r0.5 i1.5 if the board finds the
  HD stage flat). `hd: { render }` written into stage1.js (shadow 4096 + [-8, 21.5, 21, -5.2], anisotropy 16, env 512).
- **20:50 C6 — builders' pass 2 integrated; lane fixes; final Low proof started.**
  - C pass 2 (progress/tmp/hd-s1-ground/release/, notes "Pass 2 final handoff"): **trees stay Low** (C rejected its
    own HD trees; `TREES-KEEP-LOW.txt`) → `env_stage1_hdx_trees` leaves the set; my code already falls back to the
    procedural Low trees (verified: `used` has no `trees`). Lane pass 2: 48.1 MB, 328,624 tris, MeshPhysical
    (KHR_materials_specular .36), TANGENT, ORM; darker clay (C matched Low soil luminance: Y ×0.93-1.09) with pale
    ash tongues. Region values s0 2P (sRGB luma): belt 36.1 (Low 39.4), near verge 31.2 (Low 46.1).
  - C's two integration requests: (1) **polygonOffset removed** (with the depth prepass it printed thin straight
    dashes on rut crowns); instead the Low terrain is sunk under the WHOLE footprint (8 cm at the edge → 0.45 m from
    1 m inward), so the coplanar feather strip never fights. (2) Lane **castShadow tried and left off**: casting vs
    not is pixel-identical at 1:1 at the game camera (8 cm troughs vs the PCF footprint) — not worth 329k shadow tris.
    Diagnosis on the way (progress/tmp/hd-s1-compose/lanediag*.mjs, uniforms only so the program guard never hides
    the lane): forcing metalness 0 or normalScale 0 changes nothing → the material is as authored; the fighters'
    contact shadows are present (lower contrast on the darker clay). Note for anyone testing: changing a lane
    material define (needsUpdate) makes the program guard hide it until it recompiles → the sunk Low terrain shows.
  - B pass 2 (progress/tmp/hd-s1-kit/release/, B marks it partial pending approval) and A release
    (progress/tmp/hd-s1-huts/release/env_stage1_kit.hd.glb + .hd.json) load and place with no code change (same
    names/origins): s0 2P all 5 items `hd`, 221 draws, 2.67 M tris, 0 errors. Palisade 37 meshes after 48 m chunking.
  - The 20:10-20:40 final capture set's `hd/` frames partly fell back (status `low` + one warning, 0 errors) because
    builders were rewriting/deleting their scratch files mid-run (trees deleted, props/palisade rewritten): those
    `hd/` frames are superseded by the re-capture after the proof (`fallback/` frames are valid).
  - Final lowproof (all 5 stages, 4 checks, base fa0363c3, port 5193, --tag d1) running → lowproof-final/.
- **21:20 C7 — final Low-unchanged proof (base fa0363c3 vs the working tree incl. 12a689bf + D1), all 5 stages.**
  progress/tmp/hd-s1-compose/lowproof-final/lowproof.md: (a) ledger **PASS** 10 stage×players runs, same paths +
  bytes, 0 `.hd.` fetches, 0 High-only code modules on Low (arm with &detail=high&hdfixture&hdtry&hdrender=ao:1);
  (b) static **PASS** 81/81 files; (d) Low perf **PASS** 20 rows, max 9.29 ms ≈1650 Ti; (c) captures 19/20 in limits,
  Stage 1 all 4 moments well inside its floor (e.g. 2P 4.5 s 0.0059 vs limit 0.0255). The one miss = **Stage 3 2P at
  9 s** (0.63 share: the bot cast a spell in the cand run, scores 130/150 vs 26/91 — gameplay timing, same lighting),
  the same non-deterministic moment the foundation follow-up hit and documented (foundation.md 21:50: base runs
  themselves diverge there; nothing in the tree touches Stage 3). Re-run of Stage 3 captures
  (progress/tmp/hd-s1-compose/lowproof-s3/) **PASS**: cand max share 0.044 vs floor 0.119. → Low unchanged on all 5.
- **22:05 C8 — final High gate with the builders' final candidates (A release, B pass 2, C pass-2 lane; trees Low).**
  First run: 4.18-4.56 M tris/frame (> the 4 M budget) because instanced sets spanning all three screens are never
  culled and mixed rock sets sent every boulder through the shadow pass. Fixes (no visible change): wood props +
  dressing x-chunked per 24 m (per screen); far boulders (z < -18, outside the fitted shadow frustum) and small stones
  (s < .3) no longer cast; palisade chunks 32 m; far grass field x -40..104 at density .45. Final run
  (progress/tmp/hd-s1-compose/highgate-real/highgate.md), native 2560x1440, raw RTX 5070:

  | phase | HD ms | Low-assets ms | HD/Low | calls | tris k | VRAM MB |
  |---|---|---|---|---|---|---|
  | reveal | 1.73 | 1.22 | 1.42 | 310 | 3404 | 1034 |
  | combat | 2.00 | 1.50 | 1.34 | 334 | 3501 | 1051 |
  | cast | 1.98 | 1.43 | 1.40 | 377 | 3810 | 1052 |
  | boss | 2.11 | 1.57 | 1.34 | 321 | 3745 | 1184 |

  load PASS: HD job 2.0 s (local), curtain waited, HD download **145.9 MB** (budget 150), 0 errors. All blueprint
  budgets met (≤ 6 ms, ≤ 400 draws, ≤ 4 M tris, ≤ 1.5 GB). Earlier runs kept for the record: highgate-real-mixed
  (B rewrote files mid-run), -final1 (4.2-4.6 M tris), -final2 (3.7-4.1 M).
  - Captures (progress/shots/hd-stage1/D/): high-1600/{fallback,hd}/s0-s2 1P+2P, high-1440/{fallback,hd}/s0-s2 2P,
    heroes/s0-s2 Seraphine 1P (hd); compare/ panels (baseline vs fallback vs HD per screen, 1:1 lane crops, per-screen
    dressing, hd.render shadow/AO, lane diagnosis, the Stage 3 lowproof moment). Every frame: RTX 5070, 0 page/console
    errors; every hd frame: all 5 items `hd`. The fallback frames predate C8's far-grass trim (fog-only difference).

### Known issues / for D2 and the board
- HD download 145.9 MB is 4 MB under the 150 MB budget (lane 48 MB, A kit 47.6 MB, B 59 MB): any growth in a rework
  pass needs a format decision (ETC1S for B's roughness/metal, 2048 maps for mid-ground pieces).
- C's pass-2 lane is darker than Low on the near verge (31 vs 46 luma) by C's choice; fighters read on every screen
  (1P/2P, Brann/Gorrim/Seraphine) — the board should judge the value plan; D adds no albedo lift (rule 7).
- AO (`hd.render.ao`) is off for Stage 1 (+0.8 ms, darkens the dusk foreground). Gentle r0.5 i1.5 is the candidate if
  the board calls the HD stage flat.
- Procedural Low trees are still built on High (then disposed) when HD trees exist — only matters if a tree file ships.
- The title backdrop on High builds the HD layer when the Stage 1 set is active (after a Stage 1 run); otherwise
  fallback + High grass/dressing. Lane edges (x -20/76) are outside every stage camera but not checked from the title
  camera.
- Changing a lane material define at runtime (needsUpdate) makes the program guard hide it until it recompiles: test
  with uniforms only (lanediag2.mjs).
- The Stage 3 9 s Low capture moment is non-deterministic in the base itself (foundation follow-up + C7): re-run
  Stage 3 if lowproof flags only that row.

---

## Hand-off to D2 (integration, gates, promote)

### What is wired (all High only; Low runs none of it)
`stage1.js` → `ctx.detail === 'high' ? await import('./stage1/hd.js').then((m) => m.stage1Hd(ctx)) : null` (dynamic:
Low never fetches/evaluates a stage1/hd*.js module — the lowproof ledger asserts "High-only code modules on Low: 0").
Six branch points, each `if (!(hd && hd.X(...))) <the unchanged Low statement>`:

| part | High code | consumes | when the file is missing / lacks pieces |
|---|---|---|---|
| kit variant (A) | kit.js: `game.detail === 'high' ? assets.sidecar('env_stage1_kit','json') : <Low fetch>`; Standard material only if the HD kit has roughness/metalness/AO maps (A ships Lambert-compatible → Lambert, unchanged hooks) | `env_stage1_kit` VARIANT + `.hd.json` (same 15 mesh names, COLOR_0 RGBA, sidecar keys) | the loader falls back to the Low kit + Low .json (one warning) |
| palisade + tower (B) | hdPlace.buildPalisadeHd: Low layout (x -46..112, segments 7-16 m, gaps 2.5-7 m) with rngFrom(3107); stakes `stake_N` height-normalised to 2.8-4.6 m, width ×0.6-1.6, lean ±(2-7)°, random yaw, buried .10-.25 m; rails `rail_a/b` tiled along PALISADE_Z−0.28 at 1.0/2.5 m; breaches: `breach_debris` ×1-2 (+35 % smoke / 30 % flame at its top) + 1-2 fallen rails; `watchtower` at (31, ·, PALISADE_Z(31)+0.9) yaw 0, flames at its `fx_flame_N` empties + the Low glow/smoke/sparks/light spot at the platform height they imply. No shadow casting (like Low). | `env_stage1_hdx_palisade` | Low buildPalisade (needs ≥1 `stake_N` + `watchtower`) |
| dead trees (C) — **C pass 2: trees stay Low, not in the set** | hdPlace.placeTreesHd (kept for a future tree file): the Low `mid`/`far` placement lists (main rng, unchanged); variant = `tree_hd_{v}` / `tree_far_hd_{v}`; scale = Low s × (Low bbox top / HD bbox top) so silhouettes keep the Low composition; far trees no shadow | `env_stage1_hdx_trees` | Low plantTrees (procedural tv/farTv are still built on High, then disposed when HD trees exist) |
| lane (C) | hdLane.addLaneHd: adds the world-placed `lane_hd` (identity); this build's Low terrain vertices inside the lane footprint sink 8 cm at the edge → 0.45 m from 1 m inward; lane material = clone (no polygon offset) + the hut heat bounce (same sources/falloff as firelight.js, own 512×128 bake, reflectance floor .28); receives, does not cast | `env_stage1_hdx_lane` | Low terrain + lane maps |
| stones (B) | hdPlace.placeStonesHd: every Low rock (same list), variant from rngFrom(7019) (`chip_hd_N` for s < .18); footprint 2·s, height ×0.85-1.15 of B's (near verge: down to the Low crown), buried 10-22 % of height; 6 neutral-to-warm tints ≤ 1 | `env_stage1_hdx_stones` | Low scatterRocks (kit stones) |
| wood props (B) | hdPlace.buildWoodPropsHd: B pieces at the Low stations (fence runs as `fence_rail_a/b/c` spans with gaps, cart yaw π/2, barrels/crates at the Low spots, rafters at the verge firelight stations as scaled `beam_fallen_*`, `planks_pile` at the verge stone piles + hut fronts, `pot_shards` at the 6 wreckage corners); stumps (+smoke) and fallen reed straws stay procedural in one wood draw | `env_stage1_hdx_props` | Low buildWoodProps (needs `cart`, `barrel_a`, `crate_a`, `fence_rail_a`) |
| per-screen dressing | hdDressing.buildDressingHd: authored clusters per screen (CLUSTERS s0/s1/s2), rngFrom(4441) jitter; near verge = low pieces only; tools laid flat; with B: instanced B pieces + B stones; without B: procedural beams/planks/fence ends/shards + Low kit stones (sacks/tools/crates/barrels skipped) | B props + stones | procedural subset |
| grass | hdGrass.buildGrassHd (6 createGrass layers, rngFrom(6151)) | — | (always) |
| render | `hd: { render: { shadow: { mapSize: 4096, frustum: [-8, 21.5, 21, -5.2] }, anisotropy: 16, envResolution: 512 } }` | — | — |

Report at runtime: `__KCA.game.hdStage1` = `{ files: {stones,props,palisade,lane,trees: 'hd' | 'procedural (…)'}, used: {…} }`.

### Manifest block for promote (src/assets/manifestHd.js — D2's edit, not D1's)
```js
stage1: {
  env_stage1_kit:        { hd: true, sidecars: ['json'] },       // A: env_stage1_kit.hd.glb + .hd.json
  env_stage1_hdx_stones: { only: true },                          // B
  env_stage1_hdx_props:  { only: true },                          // B
  env_stage1_hdx_palisade: { only: true },                        // B
  env_stage1_hdx_lane:   { only: true, maxTexture: 8192 },        // C: 8192×2048 KTX2 maps (compressed: never resized)
  // env_stage1_hdx_trees: NOT promoted (C pass 2 keeps the Low trees)
},
```
(+ optional `bytes:` hints for the progress bar.) The hdx `.hd.json` sidecars are informational; the stage code does not
read them (do not declare `sidecars` for the extras: they would become all-or-nothing downloads).

### Integration checklist (D2)
1. Copy the final release files to `public/assets/models/<id>.hd.glb` (+ `env_stage1_kit.hd.json`), add the block above.
2. Without `&hdtry`: High capture s0-s2 → `__KCA.info().hd.current.items[*].status` all `hd`, `game.hdStage1.files` all
   `hd`, 0 page/console errors. Then `&hdfixture=missing`-style failure: delete one file in a scratch copy → that part
   procedural, ONE warning, 0 errors.
3. Re-check B pass 2 against the B placement table (names/origins unchanged → no code change expected; if B renames or
   adds variants, `names(/^stone_hd_\d+$/)` etc. pick them up automatically). Re-check A final: kit.js needs no change
   unless A adds ORM maps (then the Standard branch engages automatically — look at the huts once).
4. highgate `--stages 1 --checks load,perf,fallback,evict` with the manifest (expect ≈ C8's numbers); lowproof all 5
   stages, all 4 checks (use `--tag`, `--base-port 5193` and an own `--wt` when another child may be running gates).
5. Centrepiece/close-up gates are the builders' (A huts, B tower/cart/stones, C lane); D2 re-runs them in context.
- **20:27 C5 — highgate (Stage 1, load + perf, native 2560x1440, raw RTX 5070 ms, HD arm vs `&detail=low` arm of the
  same build).** Reports: progress/tmp/hd-s1-compose/highgate-{fallback,real,real-chunk32}/highgate.md.

  | run | reveal | combat | cast | boss | calls | tris (M) | VRAM est MB | HD MB | errors |
  |---|---|---|---|---|---|---|---|---|---|
  | Low assets on High (reference) | 1.21 | 1.50 | 1.43 | 1.56 | 179-225 | 1.0-1.3 | 640-790 | 0 | 0 |
  | **D1 fallback** (my layer only: grass, dressing, hd.render) | 1.30 | 1.57 | 1.52 | 1.67 | 179-225 | 1.0-1.3 | 736-886 | 0 | 0 |
  | + A preview6 / B pass-1 / C final, stones+palisade chunked 48/32 m | 1.57 | 1.85 | 1.82 | 1.93 | 329-397 | 2.4-2.8 | 940-1090 | 119 | 0 |
  | same, stones unchunked + palisade 48 m (B pass 2 landing mid-run) | 1.75 | 1.94 | 1.95 | 2.04 | 276-335 | 3.0-3.3 | 1319-1469 | 113 | 0 |

  → my layer costs **+0.07-0.11 ms** (×1.05-1.08); the whole HD stage so far +0.35-0.47 ms: far inside the 6 ms
  target and the 12 ms gate. Draw calls: the x-chunked stones multiplied (shadow) draws → stones unchunked, palisade
  chunked per 48 m: 276-335 calls (≤ 400). Watch VRAM: with B pass 2 the perf census reads 1.32-1.47 GB (budget
  1.5 GB) — if the final files push past it, B's roughness/metal maps are the first candidates for ETC1S / 2048.
  Load: HD job 1.98 s (local), curtain waited, cold load 102 s vs 94 s (WSL shader compiles dominate).
