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
```

It builds a production bundle (`tools/perfbench.vite.mjs`; `public/` is served straight from the source tree, so
nothing is copied), serves it on a random private port, and drives headless Edge on the real GPU (ANGLE/D3D11). It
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

A sample is **valid** only if the burst's CPU submit time is < 0.5 × the blocker's GPU time. In a valid sample the GPU was never starved waiting for commands, so the query holds pure GPU time. The blocker adapts to the recent submit cost (up to about 700 ms). Invalid samples are discarded, and sampling continues up to 3× the requested count.

Interference from other processes can only *add* time. So perfbench keeps **p10** over the samples, for both the frame and the kernel, and reports
- `ratio = frame_p10 / cal_p10`. Proportional GPU sharing and clock throttling scale both terms, so they cancel.
- `est GPU ms = ratio × calIdle`, where `calIdle` is the kernel's idle ms per draw (`tools/perfbench.calib.json`, **frozen** at 1.379 ms/draw; `--calibrate` re-derives it). This is the estimate of the quiet-machine GPU frame time.

Other defences:
- The bench browser's processes (browser, GPU process, renderers; found by a marker switch on its command line plus
  its descendants) run at **AboveNormal** priority, so other agents' CPU load can't starve the submit or the
  GPU-process decode (`--no-prio` turns this off).
- A/B: `--baseline <git ref | dist dir | self>` opens both builds in the same browser and alternates samples ABAB…,
  so both see the same contention. `cand/base` = ratio of their `ratio`s, with a bootstrap 95 % CI.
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

## 4. Repeatability (the harness proving itself)
Suite run 3× back to back under normal busy conditions (other agents running). Target: CV of the normalised metrics ≤ 5–7 %.
See §6 for the recorded table.

## 5. In-game benchmark (for the human)
`http://127.0.0.1:5173/?mode=bench` (options `&stages=1,2,3,4,5&secs=14&p1=brann&quality=low|high`). A real-time
bot run of each stage with the shipped frame loop, DRS and pacing: 14 s of combat, then a top-tier spell (4 s),
then the boss arena (intro + 8 s). The `&perf` overlay stays on the whole time. It ends on a results card with per-stage
**median / 1 %-low frame time**, the preset, the internal resolution and the DRS scale. Press R or click to run again.
These are wall-clock numbers, so run it on a quiet machine or treat them as indicative.

## 6. Results log
(see below; newest last)
