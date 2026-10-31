# HD r34 — Step 0 engine foundation: the High-detail tier as built

Owner of this step: engine foundation child (Claude Opus 5.5 xhigh). Brief: docs/notes/c2-briefs/hd_r34_foundation_engine.txt.
Branch hd-stages-r34; base for every A/B: 0609b503.

**Contract changes vs the brief's TIER CONTRACT: none.** Two naming notes the UX child does not depend on: the HD
manifest is a separate file `src/assets/manifestHd.js` (not `manifest.hd.js`: a source module whose URL contains `.hd.`
would trip the "Low never fetches `.hd.`" rule in dev), and the progress payload's `stage` is the stage module id
(`'stage1'`).

**Status: DONE (2026-10-30).** Stage 1 loads a High-detail variant on High with Low untouched; Low-unchanged proof PASS
on all five stages; High gate PASS. Reports: `progress/tmp/hd-r34-foundation/lowproof/lowproof.md`,
`progress/tmp/hd-r34-foundation/highgate/highgate.md`; panels: `progress/shots/hd-r34/foundation/`. Checkpoint log at the end.

**Follow-up (2026-10-30, brief hd_r34_foundation_followup.txt):** HD encoders are devDependencies and ONE command exports
an HD file (`tools/hd/ktx2glb.mjs` + self-check `tools/hd/hdcheck.mjs`, docs/ART_PIPELINE.md §9); `&hdtry` loads
candidate HD files from scratch (§2.4); runtime AO is offered as the opt-in `hd.render.ao` (n8ao, High only, off unless a
stage sets it: +0.71-0.85 ms at native 1440p on Stage 1, §3 / §4 D); the ~50-textures-per-stage-cycle growth is recorded
as a pre-existing Low issue (§9). Reports: `progress/tmp/hd-r34-followup/{lowproof,highgate,highgate-ao}/`; AO panels
`progress/shots/hd-r34/ao/`.

---

## 1. The tier

| where | what |
|---|---|
| `src/core/config.js` | `params.detail` = **'low' when quality is low (always)**; else `&detail=high|low` from the URL; else the saved `Settings.detail` (captures ignore saved settings, like quality) → 'high' unless it is 'low'. Computed once per page. |
| `src/game/Settings.js` | `DEFAULTS.detail = 'high'` ('high' \| 'low'). Applies on reload (the UX child's Options row reloads with `&detail=`). |
| `src/core/Game.js` | `game.detail` ('high' only when `params.detail === 'high'` and the preset is High). |
| `src/levels/LevelDirector.js` | `ctx.detail` in every stage `build(ctx)`. |
| `src/core/testhooks.js` | `__KCA.info().detail` and `__KCA.info().hd` (= `assets.hdInfo()`: active stage, per-asset status, timing, evictions). |

On detail 'low' nothing below is constructed: `AssetLoader.hd` is null, `render/hdRender.js` is never imported, no
progress event is ever emitted, and every Low URL, fetch option and byte is what it was at 0609b503 (proven by
`tools/hd/lowproof.mjs`, §5).

## 2. HD assets: manifest, naming, loader API

### 2.1 `src/assets/manifestHd.js` — one block per stage (each stage team edits only its own block)
```js
export default {
  stage1: {
    env_stage1_kit:  { hd: true, sidecars: ['json'] },  // VARIANT: /assets/models/env_stage1_kit.hd.glb (+ .hd.json)
    env_stage1_hdx_carts: { only: true },               // HD-ONLY extra: /assets/models/env_stage1_hdx_carts.hd.glb
  },
};
```
- **Naming:** every HD file is `<assetId>.hd.<ext>` in `public/assets/models/` (`hd: '<url>'` / `only: '<url>'` override
  the path, same origin). The `.hd.` infix is what the Low-unchanged proof greps for — keep it in every HD file name.
- **Variant** (`hd`): an HD version of an existing Low asset id. On High, for the stage being played,
  `assets.gltf(id)`, `assets.instance(id)` and `assets.url(id)` resolve to the HD file. Same node/mesh names and frames
  as the Low file, so the stage's loader code does not change.
- **Sidecars** (`sidecars: ['json']`): tier-matched extra files (`<id>.hd.json` beside `<id>.hd.glb`). A variant and its
  sidecars are **all-or-nothing**: they download together, and if any of them fails the Low GLB + Low sidecar are used.
- **HD-only extra** (`only`): set dressing that exists only on High. On Low, or when it fails, `assets.gltf(id)`
  resolves **null without any fetch** and `instance(id)` returns an empty placeholder group.
- Optional per entry: `maxTexture` (texture cap for that HD file; default = the Low rule, 4096 for `env_*`), `bytes`
  (size hint so the progress bar knows the total before the response headers arrive).

### 2.2 Loader API (src/assets/AssetLoader.js + src/assets/hdTier.js)
| call | returns |
|---|---|
| `assets.detail` | 'high' \| 'low' |
| `assets.loadStageHd(stage, { evict = true })` | `Promise<summary>` or `null` (Low / stage without HD files). Activates the stage's set, **evicts other stages' HD files** when `evict`, downloads + parses every HD file of the set. Idempotent. |
| `assets.gltf(id)` / `instance(id)` / `url(id)` | HD for ids of the active stage's set, else the Low path. `instance()` results carry `tier: 'hd' \| 'low'`. |
| `assets.lowUrl(id)` | the Low URL (what `url(id)` returned before r34). |
| `await assets.sidecar(id, ext = 'json')` | tier-matched sidecar contents (parsed JSON for `*json`, else ArrayBuffer). Waits for the GLB's tier decision, so it is always consistent with the GLB that was drawn. |
| `assets.sidecarUrl(id, ext)` | tier-matched URL (valid once `gltf(id)` has settled). |
| `assets.progress` | `{ active, stage, loaded, total, items: [{ id, loaded, total }] }` (bytes; total 0 = unknown). Never changes on Low. |
| `assets.hdInfo()` | `{ active, stages, current: { items: [{ id, kind, url, status: 'hd'|'low'|'loading'|'idle', bytes, ms, err }] }, timing: { stage, t0, at, ms }, loaded, evicted, stallMs }` (also `__KCA.info().hd`) |

**Stage code pattern** (Stage 1's kit fetches its JSON by URL today; when its HD variant ships a sidecar, switch to):
```js
const [asset, metadata] = await Promise.all([
  game.assets.instance('env_stage1_kit', { cloneMaterials: false }),
  game.assets.sidecar('env_stage1_kit', 'json'),   // HD r34: .hd.json on High when the HD kit loaded, else the Low .json
]);
```
HD-only dressing: `if (ctx.detail === 'high') { const r = await game.assets.instance('env_stage1_hdx_carts'); if (r.source === 'glb') group.add(r.root); }`.
**Rule for stage modules:** never cache HD materials/textures/geometry at module level across loads — the next stage
evicts (disposes) them and closes their ImageBitmaps.

### 2.3 Loading, progress, curtain, failure
- **When:** `prefetchStage` (map interlude, `src/assets/prewarm.js`) calls `assets.loadStageHd(stage)` first, so the
  download hides behind the map. It evicts the previous stage's HD files only when that stage's env is already gone
  (map: yes; the tally over a cleared stage, which prefetches the camp: no). `startStage` (`src/game/StageRunner.js`
  `waitStageHd`) activates the set again with `evict: true` and **waits for it behind the black curtain** before the
  stage module builds; while bytes arrive it re-arms the curtain's 60 s failsafe (`keepCurtain`, now exported).
  Direct `?mode=stage` URLs (captures, perfbench) load at stage start, behind the curtain.
- **Only for the stage being played:** the title backdrop (`levels.load('stage1', { script: false })`) and showcases
  never activate a set, so they use Low files. `startStage(..., { script: false })` does not activate HD either.
- **Progress:** streamed fetch (`fetchCounted`, Content-Length when present). `game.bus` event **`assets:progress`**
  `{ stage, tier: 'high', phase: 'start'|'progress'|'done'|'error', loaded, total, items: [{ id, loaded, total }] }`:
  'start' when a set with at least one not-yet-loaded file begins, byte progress throttled to ≤ 10/s, then 'done' (all
  HD) or 'error' (at least one file fell back to Low — the stage still starts). A set that is already in memory
  (restart of the same stage) emits nothing. Never emitted on Low.
- **Failure → Low, never a hang:** an HD file that is missing (HTTP error or the dev server's SPA html), stalls (no byte
  for `stallMs`, default 15 000 ms, `&hdstall=<ms>` for tests) or fails to parse falls back to the Low file with **ONE
  `console.warn`** per asset ("[KCA] high-detail variant … unavailable (…) — using the standard asset"), never a
  console error. HD-only extras resolve null.
- **Eviction (memory):** when a stage starts, every HD file of other stages is fully freed: geometry + materials +
  textures disposed, their ImageBitmaps closed, cache entries and sidecar bytes dropped (`hdTier.evictExcept`). The
  Low cache and `releaseGpu()` (perf-1650) are unchanged; HD entries live outside `loader.loaded`, so `releaseGpu` on
  High behaves as before for Low-tier assets.

### 2.4 Testing candidates — `&hdtry` (dev/test switch, High only)
Load CANDIDATE HD files from scratch (`progress/tmp/<you>/…`; the dev server serves the repo root) without touching
`public/` or `manifestHd.js`. They register for the page's `&stage=` (default 1) **on top of** that stage's manifest block
and go through the same loader / progress events / curtain / fallback / eviction path as shipped files.
```
&hdtry=<assetId>[:<kind>][+<ext>…]=<same-origin url of a .hd.glb>[;<next entry>…]
   kind  hd (default) = VARIANT of a Low asset · only = HD-only extra (<stage>_hdx_<name>)
   +json the variant brings a sidecar at <url without .glb>.json (all-or-nothing with the GLB); without +ext a variant
         inherits its manifestHd entry's sidecars (none when the id is not registered yet). A '+' typed in the URL arrives
         as a space — both spellings work.
```
Examples (Stage 1):
- variant: `/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&quality=high&hdtry=env_stage1_kit=/progress/tmp/hd-s1-kit/env_stage1_kit.hd.glb`
- variant + sidecar: `…&hdtry=env_stage1_kit:hd+json=/progress/tmp/hd-s1-kit/env_stage1_kit.hd.glb` (needs `env_stage1_kit.hd.json` beside it)
- HD-only extra: `…&hdtry=env_stage1_hdx_carts:only=/progress/tmp/hd-s1-props/env_stage1_hdx_carts.hd.glb` (drawn only where
  the stage code asks for that id on High)
- several: `…&hdtry=env_stage1_kit=/p/a/env_stage1_kit.hd.glb;env_stage1_hdx_carts:only=/p/b/env_stage1_hdx_carts.hd.glb`
- with the gates: `highgate.mjs --stages 1 --extra "&hdtry=env_stage1_kit=/progress/tmp/…/env_stage1_kit.hd.glb"`.

What it prints: ONE `console.info` per page when the set settles — `[KCA] hdtry stage1: env_stage1_kit (variant) ← <url>:
loaded, 13.7 MB in 357 ms` (or `low (<reason>)` after the loader's usual ONE "high-detail … unavailable" warning). State:
`__KCA.info().hd.try` (id, kind, url, sidecars, status) and `hd.current.items[]`. A malformed entry (cross-origin url, no
`.hd.` in the file name, bad kind) is ignored with ONE `[KCA] hdtry: ignored …` warning. On Low the tier is never
constructed: nothing is parsed or fetched (the lowproof ledger's "Low ignores" arm carries an `&hdtry` entry). Verified:
variant, variant+json and `:only` all `hd`, missing file → `low` + one warning, 0 console errors
(`progress/tmp/hd-r34-followup/hdtry{-kit,3}/`, `infocheck.mjs`). Code: `parseHdTry` / `hdSets` in `src/assets/hdTier.js`.

## 3. High-only render options (`hd.render`, opt-in per stage module)
```js
export default { /* stage module */ lighting: { ... },
  hd: { render: {
    shadow: { mapSize: 4096, frustum: [l, r, t, b], radius, bias, normalBias },  // sun shadow (High default 2048)
    anisotropy: 16,       // every env texture (renderer.envGroup) → min(n, GPU max)
    envResolution: 512,   // PMREM environment size (High default 256; max 1024)
    ao: true,             // screen-space AO with the defaults below, or an object (any subset):
    // ao: { radius: 1, intensity: 3, distanceFalloff: 1, halfRes: true, color: 0x000000, quality: 'Medium',
    //       actors: 0.35,   // share of the AO the fighters keep (1 = full AO on them)
    //       glow: true },   // pixels brighter than 0.9 × the stage's bloom threshold fade out of the AO (number = own start)
  } },
};
```
`src/render/hdRender.js`, imported by `startStage` **only on detail 'high'**: `resetHdRender` before the stage's
lighting (undoes the previous stage's options), `applyHdRender` after `build()` and before the prewarm (new shadow-map
size, env and texture uploads happen behind the curtain). Every option is off unless the stage sets it; the report is
`game.hdRender`. Lighting.js got two value-identical hooks: the shadow texel snap reads the live map size
(= `quality.shadowMapSize` unless a stage resized it), and `lighting.envSize` (null = `quality.envResolution`).
Measure every option with the High gate (§5) before keeping it. Test switch (High only, merges over the stage's own
options): `&hdrender=shadow.mapSize:4096,anisotropy:16,envResolution:512,shadow.frustum:-20|20|16|-12` — e.g.
`highgate.mjs --extra "&hdrender=shadow.mapSize:4096"` A/Bs an option before it is written into the stage module.
AO keys: `ao:1` (defaults), `ao.radius:1.5,ao.intensity:3,ao.halfRes:0,ao.quality:2` (0-4 = Performance…Ultra),
`ao.actors:1` (no fighter cap), `ao.glow:0` (no glow skip), `ao:0` (turn a stage's AO off). `applyHdRender` is async now
(the n8ao module is imported lazily the first time a stage uses AO) and `startStage` awaits it, so the pass and its
programs exist before the prewarm.

**Ambient occlusion (`ao`) — how it works:** n8ao's `N8AOPostPass` (npm `n8ao` 2.0.1, MIT) is inserted right after the
RenderPass; postprocessing then gives the composer a depth texture (and blits the scene depth into a stable copy each
frame). It reads the depth the real colour pass wrote and rebuilds normals from it, so **alpha-tested cutouts and
vertex-animated foliage occlude exactly as drawn** (Stage 1's straw / grass blades show as blade shapes in the AO buffer,
panel `stage1_ao_buffer_view.png`) — no override material, no second scene render, no per-material program. Its
transparency mode is OFF (it would draw every transparent object twice and link a new compositor variant the first time a
VFX appears). Two KCA additions patched into its compositor once, before the prewarm: **fighters** (hero / enemy / boss /
mount actors: vertical capsules from 8 cm above the feet to above the head, refreshed every frame, ≤ 16) keep only
`actors` (35 %) of the AO — the contact shading on the ground at their feet stays — because full AO dulled skin and cloth
("mud", panel `stage1_ao_fighters_2x.png`, r2/i4 uncapped); and **glowing pixels** (fire, sparks, magic: above 0.9 × the
stage's bloom threshold, gone at 1.8 ×) skip the AO, since the AO pass runs after the transparent VFX were drawn into the
same HDR buffer. Fog fades it like the scene (n8ao reads `scene.fog`). Removed (pass disposed, composer depth texture
deleted, depth renderbuffer back) by `resetHdRender` at the next `startStage`. **Bake AO / cavity into the HD textures
anyway**: the runtime AO is contact / gap shading at ~1 m scale, not a replacement for baked crevice darkening.

## 4. Decisions (with numbers)

### A. Native resolution on High — ADOPTED: High's pixelBudget now covers native 2560x1440
`QUALITY.high.pixelBudget` 1920×1080×1.05 → **2560×1440×1.05** (src/core/config.js). DPR cap (1.5), renderScale (1), DRS
(floor 0.72, the safety net) unchanged; **Low's preset is byte-identical**. Effect by screen (drawing buffer, High):

| window (CSS px × DPR) | before | after |
|---|---|---|
| 1920x1080 × 1 | 1920x1080 | 1920x1080 (unchanged) |
| 1536x864 × 1.25 (1080p laptop at 125 %) | 1920x1080 | 1920x1080 (unchanged) |
| 1920x1080 × 1.25 | 1967x1106 | 2400x1350 (measured) |
| 1920x1080 × 1.5 | 1967x1106 | 2623x1475 (measured) |
| 2560x1440 × 1 | 1967x1106 | **2560x1440** |
| 2560x1440 × 1.5 (4K at 150 %) | 1967x1106 | 2621x1474 |

Only screens with more than ~2.2 Mpx of physical pixels change; every 1080p-physical screen (the 1650 Ti laptop class)
renders exactly as before. Measured (perfbench, production builds, interleaved A/B in one browser, 10 clean samples
each, `progress/tmp/hd-r34-foundation/decA-1440/summary.md`): High at 2560x1440, base 0609b503 (1967x1106) vs this
build (asserted 2560x1440), raw RTX 5070 GPU ms:

| stage | reveal | combat | cast | boss |
|---|---|---|---|---|
| 1 | 0.87 → 1.23 | 1.06 → 1.49 | 1.03 → 1.45 | 1.16 → 1.57 |
| 2 | 1.00 → 1.43 | 1.29 → 1.88 | 1.22 → 1.77 | 1.19 → 1.74 |
| 3 | 1.21 → 1.77 | 1.19 → 1.71 | 1.15 → 1.61 | 1.01 → 1.44 |
| 4 | 1.03 → 1.44 | 1.19 → 1.72 | 1.32 → 1.92 | 1.36 → 1.96 |
| 5 | 1.17 → 1.70 | 1.27 → 1.82 | 1.31 → 1.94 | 1.32 → 1.96 |

×1.36–1.49 GPU time for ×1.69 the pixels (shadow pass and fixed costs don't scale), **worst 1.96 ms ≤ 12 ms**, 0 new
programs, passPx 7.97 → 12.1 (1080p equivalents), VRAM estimate +60 MB (bigger render targets). The 12 ms High
budget at native 1440p now leaves ~10 ms for the HD stages.

1920x1080 window with DPR 1.25 / 1.5 (`perfbench --size 1920x1080 --dpr <n>`, stages 1 + 5, combat + boss,
`progress/tmp/hd-r34-foundation/decA-dpr*/`), base → this build, raw RTX 5070 ms:

| DPR | drawing buffer | S1 combat | S1 boss | S5 combat | S5 boss |
|---|---|---|---|---|---|
| 1.25 | 1967x1106 → 2400x1350 | 1.05 → 1.35 | 1.17 → 1.46 | 1.34 → 1.78 | 1.27 → 1.69 |
| 1.5 | 1967x1106 → 2623x1475 | 1.05 → 1.55 | 1.17 → 1.64 | 1.32 → 1.98 | 1.24 → 1.89 |

A weak GPU on a high-DPI screen pays this too (it is on High): that is what DRS (floor 0.72 per axis ≈ half the pixels)
and the first-run GPU check (decision C; a separate 0c child is building it) are for.

### B. Texture / geometry compression for HD files — ADOPTED for HD files (KTX2 Basis + meshopt, no quantization)
Works end to end through the real HD path; Low files are untouched (they stay PNG/WEBP, never compressed).
- **Encoders, offline:** `ktx2-encoder` (npm, wasm Basis Universal) and `gltfpack` 1.3.0 (npm, wasm). **ktx2-encoder 0.6.0
  refuses any source above 12 Mpix (a 4096² texture) → use 0.5.4**, which encodes 4096² fine. Installed only in scratch
  (`progress/tmp/hd-r34-foundation/enc*`); package.json is unchanged — `npm i -D ktx2-encoder@0.5.4 gltfpack@1.3.0` when the
  orchestrator approves the dev dependencies. Repo script: `tools/hd/ktx2glb.mjs` (PNG/JPEG → KTX2 + KHR_texture_basisu,
  `--mode mixed|uastc|etc1s`, `--encoder <dir>`).
- **Decoders:** three's KTX2Loader (+ its basis transcoder, bundled by Vite as a lazy chunk) and MeshoptDecoder, imported
  by `AssetLoader._hdGltfLoader` only when an HD file declares the extensions — never on Low. On desktop GPUs both UASTC
  and ETC1S transcode to **BC7 = 1 byte/texel** (+⅓ mips).
- **fitTextures:** GPU-compressed textures are skipped (one-line guard; Low files never contain them) — KTX2 textures ship
  at their final size. Verified: 0 warnings, 0 errors.
- **Numbers, Stage 1 kit fixture (2 × 4096² + 2 × 1024×512, through the real HD path, High 2560x1440, highgate load):**

| variant | HD download | HD job ms (local) | census texture MB | VRAM est MB | 0 errors |
|---|---|---|---|---|---|
| PNG (4K) | 60.0 MB | 467 | 560 | 768 | yes |
| meshopt only (-cc -noq) | 56.3 MB | 452 | 560 | 768 | yes |
| KTX2 all UASTC+zstd | 40.2 MB | 721 | 428 | 636 | yes |
| KTX2 mixed (UASTC normals, ETC1S colour) | 28.3 MB | 711 | 428 | 636 | yes |
| mixed + meshopt | **24.5 MB** | 658 | 428 | 636 | yes |
| (Low assets on High: today's 2K PNG kit) | 0 (Low kit 19 MB) | – | 432 | 640 | yes |

  The two 4096² textures drop from ~179 MB (RGBA8 + mips) to ~45 MB (BC7): a 4K KTX2 kit costs **less** VRAM than today's
  2K PNG kit. Transcoding adds ~0.25 s per stage (first use also loads the 0.5 MB transcoder). Encode time: ~75 s per
  4096² UASTC texture, ~20 s ETC1S. On the 2K Low kit, meshopt shrinks the geometry 8.6 → 4.5 MB.
- **Quality (2560x1440, same frame, `progress/tmp/hd-r34-foundation/codecq/`):** vs the PNG version, all-UASTC differs by
  mean |Δ| 0.23 (inside run-to-run noise), mixed by 0.50; a 1:1 crop of the hut is indistinguishable for all three. Caveat:
  the fixture's 4K maps are upscaled 2K maps (no new fine detail) — real HD maps must pass the close-up gate per codec.
- **Recommendation for builders:** UASTC+zstd for normal maps and detail-critical colour; ETC1S only for low-frequency
  colour / ORM / masks after a close-up check; then gltfpack `-cc -noq -kn -km -ke -kv` (**no quantization**: stage kits
  call `applyMatrix4` on geometry, which breaks int16-quantized positions). Texture sizes: 2048² for kit atlases and
  mid-ground pieces, 4096² only where a surface fills a large share of a 1440p screen. Details: docs/ART_PIPELINE.md §9.

### C. Default quality is 'high' (not changed) — options for the owner
A first-time player on a weak GPU gets High, native resolution up to 1440p, and (once stages ship HD files) the HD
downloads. Options, cheapest first:
1. **First-run GPU check (recommended):** with no saved settings, read the WebGL renderer string and run a ~0.3 s
   micro-benchmark (perfbench's calibration kernel); on an integrated / MX / GTX 9xx-16xx-class result, save
   `quality: 'low'` and show a one-line "switched to Low for your GPU — change in Options" note.
2. **Runtime nudge:** if DRS sits at its floor for ~10 s in the first stage, show a toast suggesting Low (no auto-switch).
3. **Data-aware detail:** `navigator.connection.saveData` (or a slow `effectiveType`) → default `detail: 'low'` (High
   graphics, standard assets, no big downloads).
4. Ship `detail: 'low'` as the default and let players opt in to HD (cheapest, but most players would never see HD).

### D. Ambient occlusion — OFFERED as the opt-in `hd.render.ao` (follow-up; off unless a stage sets it)
**Follow-up result (n8ao 2.0.1, Stage 1, `&hdrender=ao:1` = the defaults, half-res):** perfbench on one production build
at native 2560x1440, interleaved A/B where the arms differ ONLY by AO (both `&detail=high&hdfixture=1`, both with D1's
in-progress Stage 1 `hd.render` + HD dressing from the shared tree), raw RTX 5070 ms (`progress/tmp/hd-r34-followup/aoab/`):

| phase | no AO | AO | Δ ms | ratio [95 % CI] | new programs |
|---|---|---|---|---|---|
| reveal | 1.30 | 2.01 | +0.71 | 1.543 [1.540, 1.549] | 0 |
| combat | 1.59 | 2.38 | +0.79 | 1.504 [1.500, 1.517] | 0 |
| cast | 1.52 | 2.37 | +0.85 | 1.567 [1.556, 1.578] | 0 |
| boss | 1.67 | 2.41 | +0.74 | 1.446 [1.443, 1.455] | 0 |

(An earlier High gate run, AO arm vs `&detail=low`, `progress/tmp/hd-r34-followup/highgate-ao/`, gave +0.71 / +0.82 /
+0.86 / +0.75 ms — the same.) **≤ 0.85 ms (cap 1.5 ms)**, 0 programs linked during play (its 7 programs link in the prewarm's post-chain frames), render
targets +137 MB (census RT 180 → 317 MB: the composer's three float depth textures + n8ao's half-res AO / denoise /
accumulation targets and a full-res output target). Production build: n8ao is its own 158 KB lazy chunk, referenced only by
the High-only `hdRender` chunk. Look (1600x900 same-frame variants, `progress/shots/hd-r34/ao/`): radius 0.5 / intensity 2
was barely visible (mean |Δ| 2.6); **radius 1 / intensity 3** grounds props, hut bases, fence posts and the fighters' feet
and deepens the gaps under the thatch without touching the fire; radius 2 / intensity 4 starts to dirty the walls. Fighters
with the 35 % cap read the same as AO-off at every setting. Stage modules decide (Stage 1 D1/D2: `hd: { render: { ao: true } }`
after their own A/B at the stage camera).

Dev server: `n8ao` is imported by PATH (`../../node_modules/n8ao/dist/N8AO.js`), not as the bare id: a bare id the running
:5190 has not pre-bundled makes Vite re-optimise and FULL-RELOAD every open page — and since `npm i` changed
package-lock.json, ANY future re-optimisation on the running server reloads open pages once (Vite compares the lockfile
hash on every re-run; checked in vite 8.3.0 `runOptimizer`). By path, nothing is re-optimised (the deps metadata stayed
untouched since the server started) and its own `three` / `postprocessing` imports resolve to the app's single pre-bundled
copies. The next restart of :5190 re-optimises once (lockfile changed) — expected.

The step-0 evaluation that led here:
- **postprocessing's SSAOEffect** (already a dependency) needs a NormalPass: a second full scene render with
  MeshNormalMaterial as an override material. That doubles the opaque draw calls (stage scenes are 150-400 calls), and
  the override ignores our custom vertex shaders (wind on foliage, the stages' patched materials) and alphaTest cutouts
  (Stage 1's straw / grass cards would write solid quads into the normal buffer → dark halos), and every override
  variant (skinned / instanced / morph) is a new program the prewarm would have to link. It does not fit the chain.
- **N8AO-style depth-only AO** (normals reconstructed from the depth buffer, half-res mode, a postprocessing pass) fits
  better: it reads the depth the real render wrote, so cutouts and vertex animation are correct, and it is one extra
  pass. It is a new runtime dependency (`n8ao`, MIT) — package.json is not this step's to change, so it needs an
  orchestrator/owner OK. If wanted, it slots in as `hd.render.ao: { radius, intensity, halfRes: true }` in
  render/hdRender.js (constructed only on High) and must be measured with the High gate.
- **Recommended for the HD stages now:** bake AO / cavity into the HD textures (the pipeline already bakes AO into
  the kits, e.g. Stage 1's `Ashen_surface_bake`), which costs nothing at runtime on either tier.

## 5. Tools (tools/hd/)
All use the shared GPU browser (`tools/lib/browser.mjs`) and capture slots; captures go through `tools/capture.mjs`.

**T1 — Low-unchanged proof** (run for every HD release, all five stages):
```
node tools/hd/lowproof.mjs --base <base sha> [--stages 1,2,3,4,5] --out <dir> [--checks ledger,static,captures,perf]
     [--players 1,2] [--perf-samples 12] [--wt <existing worktree of the base>] [--keep]
```
- Creates (or reuses) a git worktree of the base under `progress/tmp/hd/wt-<sha>` and serves it on a second dev
  server **:5191** (`tools/hd/vite.base.config.mjs`: own cacheDir, no HMR, no watching) so base pages get the base's own
  `public/` bytes; stops that server (by PID) when done unless `--keep`.
- (a) **ledger**: every response under `/assets/` (and any asset URL containing `.hd.`) with the sha256 of the bytes
  served, stage × 1P/2P, `quality=low&capture=1&bot=1`, after ready + 4 s. Arms: base (:5191), cand (:5190), and cand
  with every High-detail switch (`&detail=high&hdfixture=1&hdtry=env_stage1_kit=…&hdrender=ao:1`: Low must ignore them
  all). PASS = same path set, same bytes, zero `.hd.` fetches, no High-only code module requested by a Low page
  (`hdRender.js`, `n8ao`, the KTX2 / meshopt decoders), `info().detail === 'low'`. `--base-port <n>` / `--tag <name>`
  (bench dirs `hd-base-<sha>-<name>`, `hd-cand-<name>`) keep two agents' runs apart; highgate has `--tag` too.
- (b) **static**: every file of the base ledger, `git rev-parse <base>:public/<path>` == `git hash-object` of the
  working-tree file.
- (c) **captures**: 1600x900 Low, 1P + 2P, shots at 4.5 s (screen 0 after the card) and 9 s (bot combat); base vs base
  first (the noise floor), then base vs cand. Pixel counted when its max channel |Δ| > 8; PASS = changed share ≤
  max(2 × floor, 0.0005) and mean |Δ| ≤ max(2 × floor, 0.05).
- (d) **perf**: production builds of base and cand (`public/_bench/hd-base-<sha>`, `public/_bench/hd-cand`, deleted at the
  end), `perfbench --quality low --baseline <base build>` interleaved A/B; PASS = every cand stage × phase ≤ 12 ms
  ≈1650 Ti and no A/B whose 95 % CI lower bound is above 1.05.
- Output: `<dir>/lowproof.json` + `lowproof.md` (PASS/FAIL per check + tables).

**T2 — High gate:**
```
node tools/hd/highgate.mjs [--stages 1] [--out <dir>] [--extra "&hdfixture=1"] [--size 2560x1440]
     [--checks load,perf,fallback,evict] [--arms hd,low] [--samples 12] [--phases reveal,combat,cast,boss] [--keep]
```
- **load** (dev server, 2560x1440, quality=high): arm `hd` (`&detail=high` + `--extra`) and arm `low` (`&detail=low`,
  the Low assets on High): cold load (navigation → `__KCA.ready`), HD job ms, whether the HD job finished before the
  prewarm started (= the curtain waited), MB under `/assets/` + MB of `.hd.` files, **asserted drawing buffer**, VRAM
  estimate (perfbench census: textures incl. compressed mips + render targets + geometry), `renderer.info.memory`, JS
  heap after GC, console errors.
- **perf**: production build, `perfbench --quality high --size 2560x1440 --baseline self --url-extra "&detail=high…"
  --base-extra "&detail=low"` (HD vs Low assets in one interleaved run). PASS = HD ≤ 12 ms on the **raw RTX 5070**
  column (`estIdleMs`) in every stage × phase, census drawing buffer == 2560x1440.
- **fallback** (Stage 1 fixture): `&hdfixture=missing`, `&hdfixture=corrupt`, and a stalled response (Playwright holds
  the `.hd.glb` request open, `&hdstall=4000`): Low kit drawn, status 'low', exactly ONE "high-detail" warning, 0 errors.
- **evict**: one page, stage 1 (HD fixture) → 2 → 1 → 2 through `flow.go('stage')`; after each: HD files held, HD
  texture MB, evicted counters, gl texture/geometry counts, JS heap after GC, and whether every HD ImageBitmap seen so far
  is closed. PASS = no HD textures and no live HD bitmaps on non-HD stages, HD back on stage 1, no growth across visits.
- Output: `<dir>/highgate.json` + `highgate.md`.

Other tools: `tools/hd/ktx2glb.mjs` (ONE command: Blender GLB → KTX2 per texture role → gltfpack meshopt `-noq` → self-check;
docs/ART_PIPELINE.md §9), `tools/hd/hdcheck.mjs` (HD file self-check: size, texture codecs / sRGB / mips, named Low nodes +
transforms + vertex attributes present, the `&hdtry` line to load it), `tools/hd/make_fixture.mjs` (the Stage 1 fixture, §6), `tools/hd/scenarios/hd_probe.mjs` (capture
scenario: shots at `HDP_SHOTS` game-ms + hd_probe.json with the tier state, progress events, drawing buffer, kit tint),
`tools/perfbench.mjs --dpr <n>` (new additive flag: page deviceScaleFactor).

## 6. The Stage 1 fixture (test only — never in the live manifest)
- `node tools/hd/make_fixture.mjs` writes `progress/tmp/hd-r34-fixture/env_stage1_kit.hd.glb` (63 MB: the Stage 1 kit
  with both materials' baseColorFactor tinted cool/darker ×(0.72, 0.84, 1.0) and the two 2048² textures re-encoded at
  4096²) and `corrupt.hd.glb` (GLB magic + garbage JSON). `missing.hd.glb` is deliberately absent. The folder is
  gitignored (regenerate it after a `prune-progress`). Codec variants from the decision-B evaluation sit beside it
  (`env_stage1_kit.<key>.hd.glb`: `mixed`, `uastc`, `meshopt`, `mixedmo`).
- **Switch:** `&hdfixture=1 | missing | corrupt | <variant key>` on a High page adds
  `stage1: { env_stage1_kit: { hd: <fixture url> } }` to the HD sets (`src/assets/hdTier.js` `FIXTURE` / `fixtureUrl`).
  It is a no-op on Low (the HD tier is not constructed) and without the files (→ the normal fallback + one warning).
  The live `src/assets/manifestHd.js` stays empty, so players see nothing.
- **To remove it:** delete `FIXTURE`, `fixtureUrl` and the 3-line `hdfixture` block at the top of `hdSets()` in
  `src/assets/hdTier.js`, plus `tools/hd/make_fixture.mjs` and the `fallback`/`evict` defaults in
  `tools/hd/highgate.mjs` that use it (or point them at a real HD stage).

## 7. Stage 1 proof (exit check) — all PASS
| # | claim | evidence |
|---|---|---|
| 1 | High + `&hdfixture=1`: the HD file is fetched and drawn, `info().detail === 'high'`, progress events fire, the curtain waits | 60 MB `env_stage1_kit.hd.glb` fetched (HD job 0.47 s), kit material tint (0.72, 0.84, 1.0) = the fixture's; events start → progress (2) → done; the HD job finished at 1.2 s, the prewarm (behind the curtain) started at 3.4 s; 0 errors. Panels `progress/shots/hd-r34/foundation/stage1_low_vs_hdfixture_{full,crop2x}.png` |
| 2 | High + HD missing / corrupt / stalled → Low file + one warning, 0 console errors | highgate fallback: status 'low', Low kit drawn, exactly 1 "high-detail … unavailable" warning, 0 errors in all three |
| 3 | Low (with and without `&detail=high&hdfixture=1`): zero `.hd.` fetches; T1 in full | lowproof (a)-(d) PASS on all 5 stages: 10 stage×players ledgers identical to 0609b503 (81 files), 0 `.hd.` fetches, 81 files byte-identical, captures within the base-vs-base spread, Low perf max 9.58 ms ≈1650 Ti (A/B 0.97-1.03) |
| 4 | High gate on Stage 1 at native 2560x1440 ≤ 12 ms | drawing buffer asserted 2560x1440; HD 1.21 / 1.49 / 1.42 / 1.57 ms (reveal/combat/cast/boss) raw RTX 5070, HD/Low-assets 0.99-1.00; HD download 60 MB vs Low kit 19 MB; VRAM est 768 vs 640 MB; heap 49 MB |
| 5 | Eviction: HD memory does not accumulate | stage 1 → 2 → 1 → 2: on stage 2 the tier holds 0 HD textures, all HD ImageBitmaps closed (0/4, 0/8), 184 MB freed per visit; GL texture / heap growth identical to the same run on Low assets (+50 textures, +2.6 MB) |

**Pre-existing finding (not HD):** GPU texture growth per stage cycle on Low assets — see §9.

## 8. Known limits
- The tier is fixed per page: changing Graphics or Stage detail applies on reload (as the brief specifies).
- HD sets are keyed by stage module id; an asset used by two stages needs an entry in both blocks (it is then loaded
  once per stage visit — eviction is per stage, not reference-counted).
- After a run ends on stage N, that stage's HD files stay in memory on the title screen until the next stage starts
  (eviction happens at stage start). The title backdrop always uses Low files unless the active set is stage 1.
- Showcases and `startStage(..., { script: false })` use Low files (no curtain/progress there).
- Variants must keep the Low file's node/mesh names, frames and custom vertex attributes (stage loaders read them by
  name); KTX2 textures are never downscaled by the texture cap (author them at their final size).
- A stage module must not keep HD materials/textures/geometry in module-level caches across loads (eviction disposes
  them and closes their ImageBitmaps).
- `&hdfixture`, `&hdtry` and `&hdrender` are dev/test switches (High only); the Stage 1 fixture files are gitignored.
- `hd.render` options (AO included) of the last stage stay active on the title screen until the next `startStage` resets
  them (the title backdrop does not go through `startStage`); High only, never on Low.
- AO: at most 16 fighters get the cap (the rest receive full AO); a knocked-down fighter is only partly inside its vertical
  capsule. Transparent surfaces that do not write depth (smoke, dust) are shaded by the AO of what is behind them.
- Load timings on this dev box are dominated by WSL2 shader compiles (60-90 s per stage page); the HD download itself
  is ~0.5 s for 60 MB from the local server. Real-network players see the bar for longer; the map interlude hides most
  of it in arcade play.

## 9. Known issues (pre-existing — not HD, not fixed here: the Low path is frozen this program)
- **~50 GPU textures added per stage cycle (Low assets too).** One page, stage 1 → 2 → 1 → 2 through `flow.go('stage')`:
  three's `renderer.info.memory.textures` grows by ~50 per cycle (213 → 263 between the two stage-2 visits in the step-0
  High gate, +50 on the HD arm AND +50 on the `&detail=low` arm; JS heap +2.6 MB); the follow-up High gate repeats the
  measurement: again 168 → 213 → 218 → 263 GL textures over s1 → s2 → s1 → s2 on BOTH arms (HD fixture and
  `&detail=low`), heap +2.9 / +2.7 MB (`progress/tmp/hd-r34-followup/highgate/highgate.md`). It is identical with and without HD, so it is not the HD tier (whose evicted
  textures are disposed and their ImageBitmaps closed: 0 HD textures and 0/8 live HD bitmaps on stage 2). Likely cause:
  per-build procedural / canvas / data textures (ground masks, decals, sky gradients, fire atlases) that
  `Renderer.clearEnv()` never disposes — it disposes geometry and materials, not the textures they reference. Effect:
  a long arcade session slowly grows VRAM (≈ +50 textures per stage visit). Orchestrator decision (2026-10-30): record,
  do not fix in this program; a perf-owner item for later (dispose env textures in `clearEnv`, guarded by
  `userData.sharedTexture` for textures that are cached across builds).

---

## Checkpoint log
- 2026-10-30 18:00 read brief + engine files.
- 18:25 tier plumbing live (config, Settings, Game, LevelDirector ctx, testhooks); HD manifest + hdTier + AssetLoader
  dispatch (`_gltfLow` = the old path); prefetchStage → loadStageHd; StageRunner.waitStageHd + hd.render hooks;
  render/hdRender.js; Lighting value-identical hooks. Fixture tools/hd/make_fixture.mjs → progress/tmp/hd-r34-fixture/.
  Smoke: High + &hdfixture=1 → HD kit drawn (tint 0.72/0.84/1), events start→progress→done, 0 errors; High plain → 0 errors.
- 18:40 base worktree progress/tmp/hd-r34-foundation/wt-0609b503 + base dev server :5191 (PID in
  progress/tmp/hd-r34-foundation/vite5191.pid — stop by PID when done).
- 19:05 manifest renamed manifestHd.js (ledger false positive on the module URL); KTX2 + meshopt decoding added to the HD
  parse path (lazy, High only); ktx2-encoder 0.6.0 refuses 4096² (12 Mpix limit) → 0.5.4 works. Ledger stage 1: SAME.
- 20:10 lowproof (a) ledger + (b) static **PASS** on all 5 stages × 1P/2P (progress/tmp/hd-r34-foundation/lowproof-ledger2/).
  highgate stage 1 + fixture: load (db 2560x1440, curtain waited, 0 errors) + fallback missing/corrupt/stall PASS;
  evict check rewritten to compare against a detail=low run (gl texture growth per stage visit is pre-existing).
  `&hdrender=` switch added + smoke PASS. Decision-A perfbench running (progress/tmp/hd-r34-foundation/decA-1440/).
  Lowproof (c) captures running. Next: (d) Low perf after decision A frees public/_bench, then highgate perf.
- 21:00 decision A A/B (20 rows, worst 1.96 ms native 1440p) + DPR 1.25/1.5 runs; decision B: KTX2/meshopt variants loaded
  in-game (24.5-40 MB vs 60 MB, VRAM 636 vs 768 MB, 0 errors), quality crops; tools/hd/ktx2glb.mjs. Lowproof (c) threshold
  made per-stage + nearer-base-run (a Stage 3 moment diverges between two base runs) → PASS; (d) PASS. Highgate merged
  report PASS (load, perf, fallback, evict). Cleanup: :5191 stopped, base worktree removed, public/_bench empty.
- Note for whoever edits src/core/config.js next (the 0c GPU-check child): this step's edits there are final
  (`savedDetail`, the `quality`/`detail` consts in parseParams, High pixelBudget); build on top of them.

## Follow-up checkpoint log (brief hd_r34_foundation_followup.txt, Claude Opus 5.5 xhigh)
- 19:20 (a) DONE: `npm i -D --save-exact ktx2-encoder@0.5.4 gltfpack@1.3.0` + `npm i --save-exact n8ao@2.0.1` (package.json pinned,
  lockfile +43 lines, no other package changed). tools/hd/ktx2glb.mjs = ONE command (KTX2 per role → gltfpack meshopt
  -noq → self-check), new tools/hd/hdcheck.mjs; docs/ART_PIPELINE.md §9 rewritten (copy-paste command, self-check, &hdtry).
  Stage 1 Low kit → 13.7 MB HD file in 47 s, hdcheck PASS. Scratch: progress/tmp/hd-r34-followup/.
- 19:30 &hdtry live (src/assets/hdTier.js parseHdTry + hdSets merge + one console.info + info().hd.try); capture of the kit
  candidate: status hd, 14.4 MB in 362 ms, 0 errors. lowproof ledger arm now carries &hdtry + &hdrender=ao:1 and fails on
  High-only code modules fetched by a Low page.
- 19:35 AO: src/render/hdRender.js `hd.render.ao` (n8ao imported by path → no Vite re-optimise / reload; dep metadata
  untouched), StageRunner awaits applyHdRender. Next: A/B captures + highgate perf.
- 20:40 hdtry `+` fix (a '+' typed in a URL query arrives as a space; parseHdTry accepts both); variant+json and :only
  both 'hd', missing → low + 1 warning + 1 info, Low ignores (infocheck.mjs). AO A/B: radius 0.5/i2 barely visible →
  defaults radius 1 / intensity 3; full AO dulled the fighters → compositor patch (fighters keep 35 %, glow skip).
  highgate-ao perf PASS: +0.71/+0.82/+0.86/+0.75 ms (reveal/combat/cast/boss) at native 1440p, 0 new programs, RT +137 MB.
  Panels progress/shots/hd-r34/ao/. Docs: foundation §2.4/§3/§4 D/§9, ART_PIPELINE §9, engine-checks §4.1, CHANGELOG_SHARED.
- 21:00 final gates running: lowproof (base fa0363c3, :5192, --tag fu) → progress/tmp/hd-r34-followup/lowproof/;
  highgate load/fallback/evict PASS (progress/tmp/hd-r34-followup/highgate/), its perf runs after lowproof's perf.
  Cleanup due at the end: `git worktree remove progress/tmp/hd/wt-fa0363c3`, public/_bench/*-fu gone, :5192 stopped.
- 21:50 FINAL. lowproof vs fa0363c3 (progress/tmp/hd-r34-followup/lowproof/): (a) ledger PASS 10 runs, 81 files same
  bytes, 0 `.hd.` fetches, 0 High-only modules on Low (arm with &hdfixture + &hdtry + &hdrender=ao:1); (b) static PASS
  81/81; (d) Low perf PASS max 9.38 ms ≈1650 Ti over 20 rows. (c) captures: 18/20 pairs in limits; the 2 misses were both
  Stage 3 at 9 s (1P 0.0989 vs limit 0.0988; 2P 0.28 share: the giant eagle's head and the cloud layer in a different
  animation phase, same lighting) — nothing in the working tree touches Stage 3; re-run of Stage 3
  (lowproof-s3/) PASS, and there the two BASE runs themselves diverged at 9 s (0.89 / 0.63 share): a non-deterministic
  moment in the base. highgate Stage 1 + fixture (highgate/): load / perf / fallback / evict PASS, HD max 1.67 ms raw 5070
  at 2560x1440 (now includes D1's in-progress Stage 1 hd.render + dressing: HD/Low 1.05-1.07, VRAM 864-1014 MB), 0 new
  programs; evict +50 GL textures on both arms (§9). Clean AO A/B (aoab/): +0.71-0.85 ms. Cleanup done: worktree
  progress/tmp/hd/wt-fa0363c3 removed, :5192 stopped, public/_bench has no -fu dirs, no browsers left.
- Dev-server observations (brief item c): no Vite re-optimise and no dep-change reload happened (deps metadata 18:15
  untouched); each of my saves to an engine module (hdTier.js ×2, hdRender.js ×2, StageRunner.js ×1) caused Vite's normal
  HMR full reload in open pages that do not stub HMR (the owner's tab), as any engine edit does; captures stub HMR.
