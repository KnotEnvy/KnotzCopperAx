# HD r34 step 0c — first-launch slow-GPU check

Owner (2026-10-30): "we should probably have a check for slow gpu's - otherwise load on high." The default preset is High
and High now downloads High-detail stage assets, so a first-time player on a weak GPU should start on Low.

## What runs when
| boot | what happens |
|---|---|
| `&capture=1` or any `&quality=` | **Nothing**: same code path and timing as before (`savedQuality` is not even called). Captures stay High. |
| saved `quality` in `kca.settings.v1` (a user choice, an earlier auto result, or a pre-r34 save) | **Nothing**: the saved value wins. |
| nothing saved (first launch) | `core/config.js` `savedQuality()` -> `core/gpuTier.js firstRunQuality()`: throwaway canvas + WebGL2 context, `WEBGL_debug_renderer_info` UNMASKED_RENDERER (falls back to `gl.RENDERER`), `WEBGL_lose_context`, canvas dropped (never in the DOM; probe uses the game's `powerPreference: 'high-performance'` so hybrid laptops report the GPU the game will use). Result merged into the saved settings: `quality`, `qualitySource: 'auto'`, `qualityReason`, `gpuRenderer`. It never re-runs. No WebGL2 -> Low. |
| corrupt settings JSON / storage blocked | High, nothing written (as before). |

Choosing Graphics in Options sets `qualitySource: 'user'` (`DEFAULTS.qualitySource` is `'user'`, so every pre-r34 save reads as a user choice).
Options shows a small `(auto)` after the Graphics value while `qualitySource` is `'auto'` (tooltip = the reason). `params.gpuCheck` (= `__KCA.game.params.gpuCheck`)
is `{ tier, reason, renderer, simulated }` on the page load that ran the check, else `null`.

### QA switches
- `&gpucheck=<renderer string>`: run the check now as if the GPU reported that string (URL-encode it). `&gpucheck=1`: re-run on the real GPU.
  It runs when nothing is saved **or** the saved quality is `qualitySource: 'auto'` (so an auto result can be re-tested); it never overrides a user choice
  or a pre-r34 save. It persists exactly like a real first launch, so use a fresh profile (every `tools/capture.mjs` context is one). Ignored with `&quality=` / capture mode.
- `&slowhint=<seconds>`: the runtime hint below treats the DRS as floored, triggers after that many seconds of gameplay, and ignores / does not set the once-flag.
- Realtime captures only (`tools/capture.mjs --realtime`): without it capture adds `&capture=1`, which skips the check by design.

## Classifier (`src/core/gpuTier.js`, rules in order, first match wins; unknown -> High)
Low: software (SwiftShader, llvmpipe, lavapipe, WARP / Microsoft Basic Render, "Software"); virtual GPUs (virgl, VMware, VirtualBox, Parallels, QEMU);
Intel iGPUs and Arc A3xx / Arc "Graphics" iGPUs (Arc A5xx/A7xx/B-series discrete = High); NVIDIA GTX/GTS/GT/MX/older GeForce, Titan (Pascal and older), Quadro
(non-RTX) / NVS / T400-T1200, RTX 2050 / 3050 / A500 / A1000; AMD RX 4xx/5xx, RX 5300-5600, RX 6300-6550, RX Vega, "Radeon(TM) Graphics", Radeon xxxM iGPUs
(610M-890M), Vega 3-11 iGPUs, HD / R-series / Fury, Radeon Pro 4xx/5xx/WX/5300M-5600M; Mali / Adreno / Immortalis / PowerVR / VideoCore / Tegra / Xclipse; Apple A-series; Apple M1 and M2 (base).
High: everything else, including empty / masked strings ("Mozilla") and Safari's "Apple GPU".

Judgement calls (the brief fixed the NVIDIA/AMD/Intel lists; these are mine):
- **Apple.** M1/M2 base chips are ~2.6-3.6 TFLOPS: the GTX 1650 Ti class (2.9) that Low targets, so Low. M3+ and every Pro/Max/Ultra (5-14+ TFLOPS) are High. Safari reports
  only "Apple GPU" (the model is masked), which can't be classified, so it stays High and the runtime hint is its safety net.
- **Orchestrator review (2026-10-30): GTX 1070/1080 (Ti) and Titan X/Xp -> High** (about 2x the 1650 Ti; High costs ~2 ms on the RTX 5070). GTX 1060/1660 and older stay Low. The bullet below is superseded for those cards; the test table rows were updated.
- **GTX 1060/1080/1660 -> Low** (the brief's "GTX 9xx/10xx/16xx"): High targets 1440p at <= 12 ms on a 4080-class card, so everything Pascal/Turing-16 starts on Low;
  the player can raise it in Options. By the same reasoning RX 5600 (~ GTX 1660 Ti) is Low and RX 5700 / 6600 (~ RTX 2060 Super / 3060 Laptop) are High.
- **RTX 2050 / 3050 (incl. Ti Laptop, 6 GB desktop) -> Low**: the 1650 Ti's direct successors, ~1.3x it. RTX 4050+ and every other RTX is High.
- Strix Halo "Radeon(TM) 8060S" (40 CU, ~4060 Laptop class) is High; the iGPU rule only matches `Radeon xxxM` / `Radeon(TM) Graphics`.
- Hybrid laptops: whatever the browser hands the game (`powerPreference: 'high-performance'` = the dGPU when the OS allows it) is what gets classified.

### Table (rerun: `node tools/hd/gpucheck.test.mjs [--md]`, 64 strings, all pass)
| renderer string | tier | reason |
|---|---|---|
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Ti with Max-Q Design (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Ti (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 1080 Ti (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA GTX 1070/1080 (Ti) or Titan X/Xp (about 2x the 1650 Ti class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GTX 970 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce MX450 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce GT 1030 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce 940MX (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA GTX / GT / MX or older (<= GTX 16xx class) |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA RTX 2050 / 3050 / A500-A1000 (1650 Ti class) |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 2050 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA RTX 2050 / 3050 / A500-A1000 (1650 Ti class) |
| `ANGLE (NVIDIA, NVIDIA Quadro P620 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | NVIDIA Quadro/NVS (Pascal or older) or T400-T1200 |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `ANGLE (NVIDIA, NVIDIA RTX A4000 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | NVIDIA RTX |
| `D3D12 (NVIDIA GeForce RTX 5070)` | **high** | NVIDIA RTX |
| `NVIDIA GeForce RTX 5070/PCIe/SSE2` | **high** | NVIDIA RTX |
| `ANGLE (AMD, AMD Radeon RX 580 Series (polaris10, LLVM 17.0.6, DRM 3.54), OpenGL 4.6)` | **low** | AMD Radeon RX (Low) |
| `ANGLE (AMD, AMD Radeon RX 570 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon RX (Low) |
| `ANGLE (AMD, AMD Radeon RX 5500 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon RX (Low) |
| `ANGLE (AMD, AMD Radeon RX 6400 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon RX (Low) |
| `ANGLE (AMD, AMD Radeon RX 6500 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon RX (Low) |
| `ANGLE (AMD, AMD Radeon RX Vega 56 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Vega (iGPU or Vega 56/64) |
| `ANGLE (AMD, AMD Radeon RX 6600 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | AMD Radeon RX (High) |
| `ANGLE (AMD, AMD Radeon RX 6700 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | AMD Radeon RX (High) |
| `ANGLE (AMD, AMD Radeon RX 7800 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | AMD Radeon RX (High) |
| `ANGLE (AMD, AMD Radeon RX 9070 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | AMD Radeon RX (High) |
| `ANGLE (AMD, AMD Radeon RX 5700 XT (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | AMD Radeon RX (High) |
| `ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon integrated graphics |
| `ANGLE (AMD, AMD Radeon(TM) 780M Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon integrated graphics |
| `ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Vega (iGPU or Vega 56/64) |
| `ANGLE (AMD, AMD Radeon(TM) 8060S Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | unrecognised GPU (default High) |
| `ANGLE (AMD, AMD Radeon Pro 5500M (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | AMD Radeon HD / R-series / Fury / Pro 4xx-5xx (2015-era or older) |
| `ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) HD Graphics 530 (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) Arc(TM) A380 Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | Intel Arc discrete (A5xx/A7xx/B-series) |
| `ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x00001234) Direct3D11 vs_5_0 ps_5_0, D3D11)` | **high** | Intel Arc discrete (A5xx/A7xx/B-series) |
| `ANGLE (Intel, Mesa Intel(R) UHD Graphics 620 (KBL GT2), OpenGL 4.6)` | **low** | Intel integrated / entry GPU |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)` | **low** | Apple M1: base M1/M2 = 1650 Ti class (2.6-3.6 TFLOPS) |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)` | **low** | Apple M2: base M1/M2 = 1650 Ti class (2.6-3.6 TFLOPS) |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)` | **high** | Apple M3: past the 1650 Ti class |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)` | **high** | Apple M1 pro: past the 1650 Ti class |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)` | **high** | Apple M2 max: past the 1650 Ti class |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)` | **high** | Apple M3 pro: past the 1650 Ti class |
| `ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)` | **high** | Apple M4: past the 1650 Ti class |
| `Apple GPU` | **high** | unrecognised GPU (default High) |
| `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` | **low** | software renderer (CPU) |
| `Google SwiftShader` | **low** | software renderer (CPU) |
| `llvmpipe (LLVM 15.0.7, 256 bits)` | **low** | software renderer (CPU) |
| `ANGLE (Mesa, llvmpipe (LLVM 17.0.6, 256 bits), OpenGL 4.5)` | **low** | software renderer (CPU) |
| `ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)` | **low** | software renderer (CPU) |
| `Adreno (TM) 740` | **low** | mobile / embedded GPU |
| `Mali-G78` | **low** | mobile / embedded GPU |
| `ANGLE (Qualcomm, Adreno (TM) X1-85 GPU, OpenGL ES 3.2)` | **low** | mobile / embedded GPU |
| `Mozilla` | **high** | unrecognised GPU (default High) |
| `(empty)` | **high** | renderer string unavailable (default High) |
| `Some Future GPU 9000` | **high** | unrecognised GPU (default High) |
ok    fresh profile, 1650 Ti string -> low
ok      saved quality=low, qualitySource=auto, reason + renderer kept
ok      gpuCheckResult() mirrors it
ok    fresh profile, RTX 5070 string -> high
ok    other saved options survive the first-run write
ok    no WebGL2 -> low


The same test also covers the first-run decision with a fake `localStorage`: fresh + 1650 Ti string -> low/auto/reason saved; fresh + RTX 5070 -> high/auto;
other saved options survive the write; no WebGL2 -> low.

## Runtime backup: "Running slow?" hint (`src/ui/slowHint.js`)
Started by `core/config.js` (a dynamic import, only on High and not in capture mode: Low / captures never fetch it). It waits for `window.__KCA.game`, then polls every 250 ms
and reads only public state: `game.renderer.drs` (`scale`, `min`, `off`), `game.flow.state/paused`, `game.levels.stage/phase`, `game.warming`. It watches the **first stage entered on
this page load**: gameplay frames only (phase fight/go, tab visible, not warming) with the DRS at its floor (`scale <= min`) accumulate; a frame off the floor drains the counter at 2x so a brief
recovery doesn't reset the window. At **20 s** (and no boss intro: a `bossIntro` bus event within 7 s, or a boss actor in `bossIntro` / `bossWait`) it shows one `ui.toast('Running slow? Try Graphics: Low in Options.', 7 s, 'top')`,
sets `Settings.slowHintSeen` (once per install) and stops. It stops without a hint when the stage ends. It never switches graphics or reloads.

## Verification (tools/capture.mjs --realtime, shared Xvfb, RTX 5070 via ANGLE/D3D12, fresh context per run; logs `progress/tmp/hd-r34-gpucheck/*.log`, scenarios `*.mjs` beside them)
| case | result |
|---|---|
| fresh profile, real GPU (RTX 5070) | quality **high**, `gpuCheck.tier=high` (NVIDIA RTX), saved `qualitySource: 'auto'`; 1 canvas in the DOM (probe canvas not leaked); 0 console/page errors |
| reload of that profile | high, `gpuCheck: null` (no re-run) |
| fresh + `&gpucheck=<GTX 1650 Ti string>` | quality **low**, detail low, saved auto + reason; Options shows `Graphics: Low (auto)`, Stage detail `Standard` (panel `progress/shots/hd-r34/gpucheck/probe1/options_auto.png`) |
| saved user choice high + `&gpucheck=<1650 Ti>` | stays **high**, no check |
| pre-r34 save `{quality:'high'}` + `&gpucheck=<1650 Ti>` | stays high, no check |
| pre-r34 save `{quality:'low'}`, no param | stays low, no check |
| saved auto-high + `&gpucheck=<1650 Ti>` | re-run -> low (documented QA override) |
| fresh + `&quality=high` / fresh + `&capture=1` | High, `gpuCheck: null`, **nothing saved** (check skipped) |
| `?mode=stage&stage=1&p1=brann&bot=1&slowhint=4` | toast "Running slow? Try Graphics: Low in Options." in fight phase (panel `progress/shots/hd-r34/gpucheck/hint/slow_hint.png`); settings untouched by the test switch |
The real DRS-floor path is not reachable on the 5070 (it never drops frames), so the 20 s / floor trigger itself is covered by the `&slowhint` override of the same code path; the DRS read is `d.scale <= d.min + 1e-3`.

## Files
`src/core/gpuTier.js` (new), `src/core/config.js` (savedQuality + `params.gpuCheck` + hint import, one write), `src/game/Settings.js` (`qualitySource` default + comment), `src/ui/screens/options.js`
("(auto)", `qualitySource: 'user'` on a Graphics change), `src/ui/slowHint.js` (new), `tools/hd/gpucheck.test.mjs` (new), this note, a CHANGELOG_SHARED line.
Not touched: any render code, `src/ui/UI.js` (the hint installs itself from config.js because UI.js is outside this step's ownership; mounting it from UI.js next to HdLoading would be the alternative).
