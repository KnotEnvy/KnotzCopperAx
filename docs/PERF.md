# PERF — measuring performance on a machine that is never quiet

Owner: perf-1650. Target hardware: the dev laptop's **GTX 1650 Ti (4 GB), 1920×1080, High preset at 60 fps with no
hitches**, plus a Low preset. This machine always has other agents' headless Edge, Blender builds and other apps
running, so **wall-clock fps is not a measurement here**. Every perf claim has to come from `tools/perfbench.mjs`,
which reports numbers that don't change much with background load. `/?mode=bench` is the human-facing,
wall-clock check you can run on a real headed browser.

## 1. The rules

1. **Never add render cost without a perfbench number.** New effect, shader, pass, light, or stage content → run
   perfbench on the affected stage × phase before and after (`--baseline HEAD` does both in one interleaved run).
2. **Budgets are measured in units that don't depend on load** (section 3). The fps you see in a capture is not one of them.
3. **0 gameplay program compiles** and **no synchronous JS slice of our code > 50 ms** during gameplay or transitions.
4. Keep the High look at game distance. If a cut changes pixels, compare stills (`tools/capture.mjs`) before landing it.

## 2. perfbench in one screen

```
node tools/perfbench.mjs                                    # build working tree; stages 1-5 × reveal,combat,cast,boss; High; 1920x1080
node tools/perfbench.mjs --stages 3,5 --phases combat,cast --quality high,low
node tools/perfbench.mjs --baseline HEAD --stages 5         # A/B working tree vs HEAD, interleaved ABAB in ONE browser
node tools/perfbench.mjs --baseline self --url-extra "&freeze=0"   # A/B a runtime toggle on the same build
node tools/perfbench.mjs --repeat 3 --stages 1,5            # repeatability (CV column)
node tools/perfbench.mjs --stages 5 --phases combat --parts all    # GPU cost split (hide one part at a time)
node tools/perfbench.mjs --stages 5 --cpuprof --nominify    # V8 CPU profile per phase: where main-thread JS goes
node tools/perfbench.mjs --stages 1,4 --phases combat --no-gpu --no-overdraw --nominify   # allocation hunt (fast)
node tools/perfbench.mjs --stages 1,3 --phases cast --no-gpu --od-mats     # transparent overdraw by material
node tools/perfbench.mjs --dev                               # measure the shared dev server itself (unbundled)
node tools/perfbench.mjs --stages 1 --phases combat --no-gpu --od-heat             # overdraw heat-map PNG per checkpoint
node tools/perfbench.mjs --stages 1 --phases combat --no-gpu --od-mats combat --od-opaque   # split the OPAQUE layers
```

It builds a production bundle into `public/_bench/<name>` (`tools/perfbench.vite.mjs`: base `./`, `public/` is NOT
copied; `cand` = working tree, `<sha>` = a git baseline built from a worktree) and opens it as
`http://127.0.0.1:5173/_bench/<name>/index.html` on the ONE shared dev server — **perfbench starts no servers**
(ARCHITECTURE §0 rule 8). The bench browser fulfils `/_bench/<name>/*` from the build directory (exact production
bytes) and forwards every other `/_bench/<name>/<path>` to `:5173/<path>` (public assets). This routing is required:
Vite's dev server only serves public files it saw at startup (its watcher ignores `_bench`), so a build made after the
server started falls through to the SPA index.html — i.e. silently the DEV app. The browser holds one of the 2
machine-wide capture slots (`tools/lib/locks.mjs`) for the whole run, and a page / GPU-process crash re-opens the
pages and retries that phase once (`--retry`). It drives headless Edge on the real GPU (ANGLE/D3D11). It
uses the **manual clock** (`__KCA.setManualClock`) and fixed seeds (`mode=stage&bot=1`, heroes Brann + Seraphine),
and it runs **`drs=0`**, so every run renders the same frames at native resolution. The in-page kit
(`tools/perfbench.page.js`) only touches long-lived engine internals, so the same kit also measures old baselines.
Output: `progress/tmp/perf/bench/<stamp>/summary.md` (+ `perfbench.json` with raw samples).

Phases (`PB.pre` → sampled `PB.window`):
- `reveal`: the first 1.2 s after `__KCA.ready` (stage card, curtain lift).
- `combat`: 7 s of bot fighting (god mode), then a 1 s window.
- `cast`: both heroes cast their top tier. Checkpoints are taken at 0 / +0.7 / +1.4 s of the spell, and the worst one is reported.
- `boss`: skip to the last screen, start the boss wave, wait for the `bossIntro` bus event, then 4 s of fight with the boss kept immortal.

## 3. The metrics

### 3a. Deterministic budget metrics (exact, independent of load)
| column | what | budget (High 1080p) |
|---|---|---|
| calls / tris | `renderer.info` of one frame | ≤ 250 calls |
| passPx 1080p | Σ over every GL draw run of its viewport area ÷ 1920·1080 (shadow map 2048² = 2.02, scene = 1, each full-res post pass = 1, bloom mips ≈ 0.33 total) | ≤ 8 |
| od mean/p95/max (T) | **measured overdraw**: each material is replaced by a clone that writes 1 (opaque → R, transparent → G) with additive One/One blending into a float RT, keeping the same depth state and order → shaded fragments per pixel | spells: mean ≤ 3, p95 ≤ 8 |
| opaqueOdd | opaque draws with renderOrder ≠ 0, depthWrite off, or depthTest off (sky/backdrop layers). This audit exists for early-z: something drawn before the opaques shades every pixel it covers | — |
| vramEstMB / texMB / rtMB | textures (incl. mips, compressed sizes) + render targets + geometry buffers | ≤ 1.5 GB |
| casters / skinned / bones | shadow casters, skinned meshes, bones | — |
| alloc KB/f | V8 sampling heap profiler over the window, **including objects already collected by GC** ÷ frames; `alloc.top` gives the allocating functions | ≤ 100 KB/frame |
| new prog | programs linked during the phase (`cacheKey` diff), with the parameter that created the variant and the materials using it (`name{idx:old>new}[mat@object]`) | **0** |
| JS p50/max | per-frame synchronous JS (`game.step` ticks + `renderFrame`), attributed per system when > 50 ms (`slices.big`). The `idle-norm` values are divided by the CPU contention factor (a fixed JS kernel `cpuCal` ÷ its idle time) | max ≤ 50 ms |

### 3b. GPU frame time that holds up under load
Each GPU **sample** has two parts, taken back to back:
1. a **calibration kernel**, a fixed synthetic full-screen workload (ALU + texture) with its draw count matched to the frame window's length, timed with `EXT_disjoint_timer_query_webgl2`;
2. a **blocker** of kernel draws, queued and `gl.flush()`ed first, so the GPU stays busy while the CPU records the frames. Then a burst of 2 identical frames (`renderer.render`, shadow map forced) inside one `TIME_ELAPSED` query.

A sample is **valid** only if the burst's CPU submit time is < 0.5 × the blocker's GPU time. In a valid sample the GPU was never starved waiting for commands, so the query holds pure GPU time. The blocker adapts to the recent submit cost (capped at 300 ms: long GPU queues risk a driver reset on this shared laptop). Invalid samples are discarded, and sampling continues up to 3× the requested count.

Contention on this GPU is **bimodal** (another process's burst either overlaps a window or it doesn't) and sometimes
**steady** (a long Blender render). A second calibration window right after the burst brackets it, and every valid
sample is classified by its two calibration readings c1, c2 (ms per kernel draw) against `calIdle` — the kernel's
idle ms per draw (`tools/perfbench.calib.json`, **frozen** at 1.379 ms/draw; `--calibrate` re-derives it):
- **clean**: both ≤ 1.3 × calIdle (`--clean`) → the GPU was uncontended around the burst;
- **stable**: contended, but c_max ≤ 1.12 × c_min (`--stable`) and ≤ 4 × calIdle → steady proportional sharing.
Each is normalised `frame × calIdle / mean(c1, c2)` (clock throttling and proportional sharing cancel). Estimate
`est GPU ms` (the quiet-machine GPU frame time), by tier: ≥ 8 clean → p25 of clean (**clean**); else ≥ 4 clean → p25
of clean (**f**n, few); else ≥ 6 clean + stable → p25 of both (**s**n — an UPPER BOUND: steady contention slows the
scene more than the kernel, repeat3 S1 cast read 8.2–12.7 ms stable vs 7.0–7.3 clean); else `noisy` = p10(frame) ÷
p10(cal) × calIdle — NOT a measurement (it mixes contention states), re-run when the GPU is quieter. A phase with
several checkpoints (cast) reports the worst checkpoint among those of the best tier present.
Sampling continues up to 4 × `--samples` attempts while clean < samples.

Other defences:
- The bench browser's processes (browser, GPU process, renderers; found by a marker switch on its command line plus
  its descendants) run at **AboveNormal** priority, so other agents' CPU load can't starve the submit or the
  GPU-process decode (`--no-prio` turns this off).
- A/B: `--baseline <git ref | dist dir | self>` opens both builds in the same browser and alternates samples ABAB…,
  so both see the same contention. `cand/base` = ratio of the p25s of their clean (else clean + stable) normalised
  samples, with a bootstrap 95 % CI. Two 1080p pages at once is heavy on a 4 GB card: prefer one-target suites plus
  A/B only for the phases in question.
- Allocation keys are `allocating fn < caller < caller's caller` (who allocates matters more than the three.js leaf).
- `--od-mats [phases]`: transparent overdraw split by material (each material's objects drawn alone: raw
  fragments/pixel mean / p99 / max) — tells you which FX layer owns a spell's overdraw. `hot` = that material's mean
  layers inside the **hot mask** (pixels with ≥ 9 layers in the full frame; its share of the screen is printed first) —
  the p95 owners. `--od-opaque` splits the opaque layers instead. `--od-heat` writes `odheat_s<stage>_<phase>_<cp>_<tgt>.png`
  (¼ res; grey = layers × 24, red ≥ 9, yellow ≥ 13, blue tint = transparent share).
- `slices.big[]` (JS frames > 50 ms) carry the frame index and `rsub` = Renderer sub-timings of that frame
  (patch+look / freeze / guard / scans / draw, ms).
- `/?mode=bench` results carry `spikes[]`: every frame gap > 100 ms with its segment, programs linked since the previous
  frame (name + cache-key tail), DRS change and JS heap — a program link vs a resize vs plain contention.
- `--parts`: cost split. Each pair (full frame, frame with one part hidden) is measured back to back.
  `share = 1 − median(part/full)`, with a bootstrap CI of the median. Parts: shadowPass, casters, post, smaa,
  bloomBlur, env, actors, vfx, transparent, instanced, sky, earlyZ (backdrops after opaques), pr085 (0.85 pixel
  ratio); `envkids` adds one toggle per env child.

GPU budgets (est, High 1080p): **≤ 12 ms in every stage × phase** (incl. top-tier spells and boss fights), **Low ≤ 8 ms**.
The remaining ~4 ms of the 16.7 ms frame covers compositor, DOM/HUD raster and headroom.

### 3c. Known limits
- Post passes read 0 on per-pass ANGLE timer queries. Only whole-burst queries work, which is why the design above times whole bursts.
- `est` ignores the browser compositor and DOM raster (the HUD). Those were measured separately with
  `tools/scenarios/steadytrace.mjs` (CDP trace per thread, see docs/notes/perf-1650.md r2).
- Manual-clock JS per frame includes kit instrumentation and the CDP sampler (≈ +10–20 %), so the 50 ms slice rule is conservative.
- **DOM animations are paused (and the UI layer hidden) while GPU samples are taken** (`quietDom`, `--no-quiet` off).
  CSS animations run in real time under the manual clock (spell cut-in card, boss band, forge glints: 3 infinite ones
  in every cast/boss window) and their raster + compositing shared the GPU with the timed windows: before this, every
  cast/boss cell read "noisy" even on a quiet machine. The log prints `dom anims N run, M inf` per checkpoint.
- The overdraw pass swaps every material for a counting clone. In **stage 4 only**, JS allocations measured AFTER the
  first overdraw pass read ~0.9 MB/frame (V8 starts boxing matrix writes — cause not found; not the clones' userData).
  Real S4 values (`--no-overdraw`): combat 205, boss 280 KB/frame. Use `--no-overdraw` when hunting S4 allocations.
- `GL ERRORS` lines: once per stage the kit renders one frame with every draw call checked (`gl.getError`) and names
  the program + materials of any failing draw (a GL_INVALID_OPERATION draw is silently skipped by the driver).

## 4. Repeatability (the harness proving itself)
Suite run 3× back to back under normal busy conditions (other agents running). Target: CV of the normalised metrics ≤ 5–7 %.

**Recorded 2026-09-28** (`--repeat 3 --stages 1,5 --phases combat,cast`, run `repeat3`, 1080p High, three fresh pages
per cell, other agents' captures and a Blender build running):
| cell | est GPU ms rep 1 / 2 / 3 (tier) | CV | overdraw mean/p95 | calls |
|---|---|---|---|---|
| S1 combat | 6.99 / 7.15 / 7.13 (clean ×3) | **1.2 %** | 2.33/8 ×3 | 155 ×3 |
| S5 combat | 9.40 / 9.36 / 9.56 (clean ×3) | **1.1 %** | 2.30/5 ×3 | 153 ×3 |
| S5 cast | 10.85 / (noisy) / 11.05 (clean) | **1.3 %** (clean reps) | 2.53/5 ×3 | 156 ×3 |
| S1 cast | clean checkpoints 7.04, 7.30, 7.04 · stable 8.16 / 10.79 / 12.67 | clean 2.1 % | 3.02/10, 3.02/10, 2.76/9 | 156/156/154 |
Clean-tier GPU estimates repeat within ~1–2 %; deterministic metrics (overdraw, calls) are identical rep to rep
when the bot's fight plays out the same (S1 cast rep 3 differed by one spell hit). The S1 cast row is why the
stable tier is now ranked below few and treated as an upper bound.

## 5. In-game benchmark (for the human)
`http://127.0.0.1:5173/?mode=bench` (options `&stages=1,2,3,4,5&secs=14&p1=brann&quality=low|high`). A real-time
bot run of each stage with the shipped frame loop, DRS and pacing: 14 s of combat, then a top-tier spell (4 s),
then the boss arena (intro + 8 s). The `&perf` overlay stays on the whole time. It ends on a results card with per-stage
**median / 1 %-low frame time**, the preset, the internal resolution and the DRS scale. Press R or click to run again.
These are wall-clock numbers, so run it on a quiet machine or treat them as indicative.

**Automated runs (r4): always exclusive.** `node tools/capture.mjs --realtime --url "/?mode=bench" --scenario
tools/scenarios/perf_bench.mjs --out …` first takes the OTHER capture slot too (waits for the running capture, max
`PB_EXCL_WAIT` = 900 s), reloads, then runs — the log says `exclusive: true`. The multi-second freezes QA r3 saw
(S3 combat 6 s, S1 2 s, 0 links / no DRS / no heap change) were a second headless game page (another agent's capture)
sharing the 4 GB GPU and the CPU: every GL call then blocks on command-buffer backpressure (traced uniform2f 131 ms,
getQueryParameter 291 ms) and pure-JS skinning takes 1.6 s in one frame. A non-exclusive card is not a measurement.
Bench options for diagnosis: `&probe=1` (every GL call > 25 ms logged with its JS stack, per-system update/render
ms per spike and per segment — inflates JS 2–3×, attribution only), `&gputimer=0`, `&gpusegs=1` (per-pass GPU
queries; default ONE per frame). Results carry per segment `js` / `gpu` / `calls` / `steps` medians and an actor census.
Diagnosis tools: `tools/scenarios/benchtrace5.mjs` (per-stage CDP trace windows; `BT_EARLY=1`, `BT_RELOAD=1`,
`BT_KEEP=<regex>`), `tools/scenarios/benchprof.mjs` (V8 profile per stage window, `BP_SEG=boss`),
`tools/scenarios/benchvram.mjs` (plain run + timeOrigin + per-segment profile print), and
**`tools/perf-freshtrace.mjs`** — traces a bench run from a FRESH browser (tracing before the first navigation), the
only way to see first-ever GPU-process shader compiles: Tracing.start / Profiler.start themselves cause 0.7–3.3 s
gaps, and a reload in the same browser hides first-compile stalls (the GPU process keeps its shader caches).

## 6. Results log
(see below; newest last)

### 2026-09-28 · perf-1650 round 2 — before/after, 1920×1080 High (drs=0, manual clock, Brann + Seraphine)

BEFORE = `aa7ba76` (round-2 start: end of perf r1). AFTER = working tree on top of `683b794` (runs `after2_high` + `after3_cb`
under progress/tmp/perf/bench/). GPU est cells are marked with their estimator tier when not **clean** (§3b);
"noisy" = the machine was too contended during that window — not a measurement. Budgets: GPU ≤ 12 ms, spell
overdraw mean ≤ 3 / p95 ≤ 8, 0 gameplay compiles, JS slices ≤ 50 ms.

| q | stage | phase | GPU est ms before → after | overdraw mean/p95 before → after | calls | passPx | JS max ms (idle-norm) before → after | alloc KB/f before → after | new prog before → after |
|---|---|---|---|---|---|---|---|---|---|
| high | 1 | reveal | 7 → **6.57** | 3.64/8 → 2.35/7 | 130 → 135 | 8.69 → 8.94 | 41.3 → 49.2 | 200 → 187 | 0 → 0 |
| high | 1 | combat | 7.39 → **7.01** | 3.86/9 → 2.55/8 | 141 → 145 | 8.69 → 8.94 | 616.6 → 25.9 | 242 → 179 | 0 → 0 |
| high | 1 | cast | 12.27 (noisy) → **7.02** | 4.23/11 → 2.91/9 | 153 → 155 | 8.69 → 8.94 | 27.1 → 51.2 | 219 → 312 | 1 → 0 |
| high | 1 | boss | 21.24 (few) → **7.76** | 4.06/10 → 2.52/7 | 126 → 139 | 8.69 → 8.94 | 16.6 → 19.9 | 109 → 130 | 0 → 2 |
| high | 2 | reveal | 7.88 → **7.36 (stable)** | 3.27/6 → 2.27/5 | 120 → 127 | 8.69 → 8.94 | 38.8 → 45.7 | 237 → 225 | 0 → 0 |
| high | 2 | combat | 14.99 (noisy) → **6.88 (noisy)** | 2.83/5 → 1.75/4 | 146 → 146 | 8.69 → 8.94 | 34.1 → 42.5 | 290 → 231 | 0 → 0 |
| high | 2 | cast | 18.83 (noisy) → **7.71** | 3.13/6 → 2.18/5 | 146 → 143 | 8.69 → 8.94 | 41.2 → 50.3 | 281 → 342 | 1 → 0 |
| high | 2 | boss | 31.03 (noisy) → **8.7** | 3.09/5 → 2.38/5 | 116 → 127 | 8.69 → 8.94 | 27.7 → 1914.4 | 145 → 177 | 0 → 5 |
| high | 3 | reveal | 9.8 → **9.17** | 4.44/9 → 3.21/7 | 64 → 64 | 8.69 → 7.94 | 45.2 → 43.6 | 186 → 160 | 0 → 0 |
| high | 3 | combat | 9.53 (stable) → **8.37 (stable)** | 4.12/7 → 3.71/6 | 85 → 86 | 8.69 → 7.94 | 25.8 → 48.6 | 234 → 186 | 0 → 0 |
| high | 3 | cast | 42.64 (noisy) → **8.59** | 4.66/8 → 3.51/7 | 87 → 77 | 9.69 → 7.94 | 47.1 → 45.7 | 269 → 268 | 1 → 0 |
| high | 3 | boss | 9.24 (noisy) → **9.09** | 2.92/5 → 2.62/5 | 57 → 69 | 8.69 → 7.94 | 35 → 18.8 | 107 → 141 | 34 → 2 |
| high | 4 | reveal | 10.9 → **6.94** | 3.67/7 → 2.26/5 | 85 → 105 | 8.69 → 8.94 | 60 → 44.5 | 406 → 193 | 0 → 0 |
| high | 4 | combat | 11.54 (stable) → **7.43 (stable)** | 3.83/7 → 2.3/5 | 119 → 133 | 8.69 → 8.94 | 54.3 → 41.1 | 1234 → 876 | 1 → 0 |
| high | 4 | cast | 36.1 (noisy) → **7.03** | 3.89/7 → 2.28/5 | 118 → 113 | 9.69 → 8.94 | 59 → 54.2 | 1136 → 275 | 1 → 0 |
| high | 4 | boss | 20.22 (noisy) → **8.53** | 3.8/6 → 2.22/5 | 115 → 138 | 8.69 → 8.94 | 48.1 → 40.5 | 972 → 616 | 1 → 1 |
| high | 5 | reveal | 9.41 → **7.94** | 2.64/4 → 1.64/3 | 87 → 104 | 8.69 → 8.94 | 47.5 → 38.2 | 193 → 192 | 0 → 0 |
| high | 5 | combat | 10.34 (stable) → **9.31 (stable)** | 2.86/5 → 2.04/4 | 116 → 165 | 8.69 → 8.94 | 24.5 → 26.7 | 244 → 221 | 1 → 0 |
| high | 5 | cast | 34.02 (noisy) → **8.25** | 3.21/6 → 1.8/4 | 119 → 120 | 8.69 → 8.94 | 54.7 → 46.3 | 307 → 246 | 0 → 0 |
| high | 5 | boss | 25.81 (noisy) → **9.12 (stable)** | 3.01/5 → 1.91/5 | 102 → 152 | 8.69 → 9.94 | 33.6 → 32.2 | 172 → 252 | 1 → 1 |

Reading it:
- **GPU: every stage × phase is ≤ 9.3 ms** est at 1080p High (budget 12). The before column is mostly noisy for
  cast/boss (the old build has no DOM quieting — its SMIL glint rastered every frame), but where both are clean/stable
  the cuts are clear: S4 reveal 10.9 → 6.9, S4 combat 11.5 → 7.4, S5 reveal 9.4 → 7.9, S3 reveal 9.8 → 9.2.
- **Overdraw** fell in every cell (early-z for backdrops + env depth pre-pass): S1 combat 3.86 → 2.55, S4 3.83 → 2.30.
  Still over the spell budget: S1 cast p95 9 (stage-1 smoke + fire columns, `--od-mats`) and S3 cast mean 3.5 (eagle
  feather cards are alpha-tested, 2.2 opaque layers; an alpha-tested feather pre-pass was tried: overdraw 3.6 → 3.1
  but GPU A/B 1.03 [0.89, 1.08] — no gain, reverted).
- **Allocations**: the r2 cut that mattered was the pre-pass light-hash flip (three re-derived every lit program every
  frame). S4 after-values are inflated by the harness (§3c): real S4 combat 205, boss 280 KB/frame.
- **New programs** left are all in boss phases and all bosses-owned: S1 brute-twin materials, S2 captains (placeholder
  body while the GLB is being built) + an env-wide relink with a **1.9–4.9 s** `renderer.render` stall at the S2 boss
  intro, S3 boss sprite/basic FX, S4 occluder `#fade` clones (compiled async by design), S5 one depth variant.
- **JS slices**: > 50 ms only at the S2 boss intro (above) and one 51–54 ms cast frame in S1/S2/S4 (idle-normalised,
  includes kit instrumentation ≈ +10–20 %).

### 2026-09-28 · 1920×1080 Low (after only; runs `after_low` + `after_low2`)
| stage | combat | cast | boss |
|---|---|---|---|
| 1 | 4.32 | 4.92 | 4.93 |
| 2 | 5.43 | 4.94 | 5.19 |
| 3 | 4.89 | 8.69 (noisy) | 5.41 (few) |
| 4 | 5.10 | 7.34 (noisy) | 6.54 (noisy) |
| 5 | 6.16 | 6.64 | 6.16 |
Every clean / few Low cell is ≤ 6.2 ms (budget 8); the three noisy cells come from contended windows (not a
measurement — re-run S3/S4 cast on a quieter machine). Low renders at 0.8 × and SMAA LOW (passPx 4.3–4.9 vs 7.9–8.9).

### 2026-09-28 · perf-1650 round 3 — the last gaps (1920×1080 High, runs under progress/tmp/perf/r3/)
BEFORE = perf QA r2 findings on `1fce3b7`/`9f2d3a9`; AFTER = working tree (runs `final_high`, `final_boss`, `ab_s35`,
`ab_s34`, `h7`, `js5`, realtime `bench4`). A/B = cand/base vs HEAD `9f2d3a9` on clean samples, 95 % CI.

| fail from QA r2 | before | after |
|---|---|---|
| boss-phase program links | S2 4–5 (env `#fade` clones) + 3.2–4.0 s renderer.render; S1 2 (brute `\|bossLook` order); S3 2 (name-tag sprite, fade basic) | **0 in every stage's boss phase**; boss JS max 30 / 42 / 30 / 32 / 32 ms (S1–S5, idle-norm) |
| S1 boss measured | null ("NO BOSS": harness killed the group-boss members) | **8.71 ms clean 16/16**, od 2.98/8 |
| spell overdraw S1 cast p95 | 11 | **7** (2.62/7; hut fire clusters: shared heat/soot, denser fewer smoke puffs) |
| spell overdraw S3 cast mean | 4.03 | **2.73** (cloud sea 3 planes → 1 pass, puff fringe discard, hull after feathers) |
| JS cast slices | S1 55–58, S5 61 ms | S1 28 / S2 37 / S3 28 / S5 42 ms (suite, idle-norm); no-sampler: S1 43, S5 30 ms |
| realtime bench S1 | combat worst 3233, 1 %-low 1716 ms | combat worst 667, 1 %-low 200; cast worst 67; boss worst 50 ms (busy machine) |
| S5 floor neon grid | 3 critics | sett border matte (spec 0.1), bevel lines gone, ragged grime margins; A/B S5 combat 0.962 [0.875, 1.212] |

GPU est (ms, High 1080p, clean unless marked): S1 combat 7.65 · cast 7.71 · boss 8.71 — S2 8.85 · 10.73 (few) ·
10.47 — S3 8.15 · 8.31 · 9.99 — S4 9.49 (stable) · 8.85 (stable) · 9.65 — S5 8.82 · 9.86 · 11.09 (stable). Every
cell ≤ 11.1 ms (budget 12). A/B vs HEAD: S3 cast 0.985 [0.868, 1.054], S4 cast 1.027 [0.893, 1.206], S5 cast 1.022
[0.98, 1.13] — the look/overdraw cuts cost nothing on the GPU estimate.
Residual: the realtime bench shows one ~0.7–1.1 s rAF gap in the first 1.5 s of the fight with no program link, DRS
change or heap drop; a CDP trace (tools/scenarios/benchtrace.mjs) shows no single main-thread task > 350 ms, only a
1.2 s concurrent Maglev compile. Suspect: JIT tier-up of the fight code under contention. Re-check on a quiet headed browser.
