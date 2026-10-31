# In-engine checks (the judgement that counts)

Dev server: the port your brief gives (`KCA_PORT=<port>`), default http://127.0.0.1:5190. Never start/stop servers.
Node: `/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node` (a harmless fnm error line may print).

## 1. Contract
- `node tools/validate-glb.mjs public/assets/models/<file>.glb` → all PASS (bones/hierarchy, A-pose, facing, feet,
  height, tris, textures, weights). Weapons: `--kind weapon [--tris N]`.

## 2. Showcase + skin
- `/?mode=showcase&what=hero&id=<id>&anim=<clip>&nocache` (heroes; `&cam=close&spin=0` for a close camera),
  `/?mode=showcase&what=boss&id=<id>` (`&scene=fight`, `&anim=`), `/?mode=showcase&what=enemy&id=<id>`.
- `__KCA.debug.skinCheck()` after posing → `stretched` = 0, over at least idle, walk, run, light_1, heavy, jump_up,
  taunt, knockdown (more for bosses: their attacks). Sample several times per clip, not one frame.
- Sheets: `node tools/capture.mjs --url "<url>" --frames 24 --step 50 --sheet --mp4 --out <dir>`. Clip sheets from
  `--scenario` captures show only frames 0-11, so build sheets from evenly spaced MP4 frames.

## 3. Real game
- Heroes in DUEL: `/?mode=stage&stage=duel&p1=<id>`: idle ~3 s → walk L/R → run (real double-tap) → stop → attacks.
  Check arms, sword carry, hair/fur/braid motion, and no clipping through body, kilt, pauldrons or the floor on the
  idle↔run changes (use a ≥ 30 fps strip there).
- Stage camera 1600x900 among foes: `/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1`. Boss fight stage 1:
  `&screen=2`. The select screen (both READY) for heroes; the boss intro card for bosses.
- Stage and Duel open with title cards: wait until they clear before the frames you judge. For transitions (idle→run→
  stop) pick evenly spaced frames ACROSS the transition or explicit indices, not the capture's first-12-frame sheet.
- Model-only A/B: record the donor and candidate GLB hashes and keep every other asset identical between arms.
- Measured headroom (2026-10-26, stage-1 2P boss, all r18 models): Low 1080p ≈ 9.0 ms on the ≈1650 Ti estimate; High
  1440p ≈ 1.35 ms on the RTX 5070. High has a lot of room for richer models and VFX.
- GPU resets (striped frames, gpuEvents in report.json): re-run once, note it.

## 4. Perf tiers (owner, 2026-10-26)
- **Low = GTX 1650 Ti** (`quality=low`, 1920x1080): every stage × phase ≤ 12 ms on the ≈1650 Ti estimate. Achieved;
  must stay true. New model detail needs an LOD / low path if it pushes Low over.
- **High = RTX 4080-class baseline** (`quality=high`). (There is no retail "4080 Ti"; we read the owner's "4080 Ti" as
  the RTX 4080 / 4080 SUPER class.) The dev box is an RTX 5070 (roughly 70-75 % of a 4080 in raster), so until a 4080
  calibration exists: High at 2560x1440 must hold ≤ 12 ms GPU on the RTX 5070 itself (≈ ≤ 16.6 ms / 60 fps on the
  target with margin), measured with perfbench (`--quality high --size 2560x1440`; read the raw RTX 5070 column, not
  the 1650 conversion).
- Always a same-session A/B (`--baseline HEAD`, or old vs new GLB on the same build) on the scenes where the model
  appears; the stage-1 2P boss (2 heroes + 2 Brutes) is the heaviest character scene. Delete your public/_bench outputs
  afterwards (they bloat every dev server's memory).

## 4.1 High-detail tier gates (HD r34; docs/notes/hd-r34/foundation.md)
HD files load only on `quality=high` with detail 'high' (captures default to it; `&detail=low` = the Low assets on
High), only for the stage being played. Name every HD file `<assetId>.hd.glb` (+ `.hd.json` sidecars) and register it
in your stage's block of `src/assets/manifestHd.js`.
- Look: `/?mode=stage&stage=N&p1=brann&p2=seraphine&bot=1&quality=high` (HD) vs `…&detail=low` (Low assets on High) vs
  `…&quality=low`, at 1600x900 AND `--size 2560x1440`. `__KCA.info().hd.current.items[*].status` must read `hd` (a silent
  fallback reads `low` and prints ONE "high-detail … unavailable" console warning).
  `tools/hd/scenarios/hd_probe.mjs` (`HDP_SHOTS=4500,9000`) writes shots + a hd_probe.json of the tier state.
- **Low-unchanged proof (every release):** `node tools/hd/lowproof.mjs --base <last released sha> --out <dir>` → asset
  ledger (same Low files + bytes, zero `.hd.` fetches on Low), static bytes, Low captures vs base, Low perfbench A/B.
  All four must PASS.
- **High gate:** `node tools/hd/highgate.mjs --stages N --checks load,perf --out <dir>` → drawing buffer asserted at
  2560x1440, HD stage × phase ≤ 12 ms on the RAW RTX 5070 column, HD MB vs Low, cold load, VRAM estimate, JS heap.
  `--checks fallback,evict` (Stage 1 fixture) re-proves the fallback and eviction paths after loader changes.
- Texture/geometry format for HD files: see docs/ART_PIPELINE.md "High-detail tier". ONE command does the export:
  `node tools/hd/ktx2glb.mjs <in>.glb progress/tmp/<you>/<assetId>.hd.glb` (KTX2 per texture role → meshopt without
  quantization → self-check); the self-check alone: `node tools/hd/hdcheck.mjs <file>.hd.glb` (size, texture codecs /
  sRGB / mips, every named Low node + transform + vertex attribute present; exit 1 on FAIL).
- **Candidates before release (`&hdtry`, High only — Low ignores it and fetches nothing):** load a scratch HD file through
  the real loader without touching `public/` or the manifest:
  `/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&quality=high&hdtry=env_stage1_kit=/progress/tmp/<you>/env_stage1_kit.hd.glb`
  (`:only` for an HD-only extra, `+json` for a variant that brings `<file>.hd.json`; several entries joined by `;`). It
  registers for the page's `&stage=` and goes through the same progress / fallback / eviction path. Pass = hd_probe.json
  `hd.current.items[]` status `hd` for your id (also `__KCA.info().hd.try`), 0 errors, ONE `[KCA] hdtry …` console.info.
  Works with the gates too: `highgate.mjs --extra "&hdtry=…"`.
- **Runtime AO (`hd.render.ao`, High only, off unless the stage sets it):** A/B it with `&hdrender=ao:1` (defaults) or
  `ao.radius:1.5,ao.intensity:3,ao.actors:1,ao.glow:0`; `ao:0` turns a stage's AO off. Fighters keep 35 % of the AO
  (`ao.actors`), glowing pixels skip it. Bake AO / cavity into HD textures regardless (foundation.md §3, §4 D).

## 5. Evidence panels (for the owner/board)
old vs new: full-body turnaround (0/90/180/270), head front/3-4/profile/back at 2×, the QA sheets, 4× crops of the parts
you changed, stage still, Duel/boss clip + sheet, skinCheck table, validate output, tris per part, perf A/B.
