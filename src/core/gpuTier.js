// First-launch slow-GPU check (HD r34, docs/notes/hd-r34/gpucheck.md).
//   classifyGpu(rendererString) → { tier: 'low' | 'high', reason }     pure, no DOM (tools/hd/gpucheck.test.mjs)
//   probeRenderer()             → { webgl2, renderer }                  throwaway canvas + WebGL2 context, released at once
//   firstRunQuality(gpucheck)   → 'low' | 'high'                        called by core/config.js only when NOTHING is saved
//   gpuCheckResult()            → what the last check decided (params.gpuCheck), or null when none ran
//
// Policy (owner, 2026-10-30): "check for slow gpu's - otherwise load on high." Low = the GTX 1650 Ti laptop class and
// anything slower (software rendering, integrated GPUs, Maxwell/Pascal/Turing-16 NVIDIA, Polaris/RDNA1/low-end RDNA2 AMD,
// phone-class GPUs, base M1/M2). Everything else, and every string we don't recognise, is High.
const KEY = 'kca.settings.v1';
let last = null;

/** Rules in order; the first match wins. [pattern on the lowercased string, tier, reason]. */
const RULES = [
  // ---- no GPU at all
  [/swiftshader|llvmpipe|softpipe|lavapipe|microsoft basic render|basic render driver|\bwarp\b|gdi generic|mesa offscreen|\bsoftware\b/, 'low', 'software renderer (CPU)'],
  [/virgl|virtio|vmware|svga3d|virtualbox|vboxsvga|parallels|qemu|bochs|cirrus/, 'low', 'virtualised GPU'],
  // ---- Apple: Safari masks the model as "Apple GPU" (unknown, High); Chrome names the chip. Base M1/M2 are ~2.6-3.6 TFLOPS,
  // i.e. the GTX 1650 Ti class (2.9) that Low targets; M3+ and every Pro/Max/Ultra are clearly past it. A-series = phones/tablets.
  [(s) => { const m = /apple m(\d+)(?:\s+(pro|max|ultra))?/.exec(s); return m ? (m[2] || Number(m[1]) >= 3 ? 'high' : 'low') : null; }, null, 'Apple silicon'],
  [/apple a\d+/, 'low', 'Apple A-series (phone/tablet class)'],
  // ---- Intel: iGPUs (HD/UHD/Iris/Xe/"Intel(R) Graphics") and the weakest Arc parts are Low; Arc A5xx/A7xx/B-series are discrete and fine
  [/intel.*\barc\b.*\b(?:a[5-9]\d\d|b\d\d\d)\b|\barc\b.*\bpro\s+(?:a[5-9]\d|b\d\d)\b/, 'high', 'Intel Arc discrete (A5xx/A7xx/B-series)'],
  [/data center gpu|\bflex\s?\d|max series/, 'high', 'Intel data-centre GPU'],
  [/intel/, 'low', 'Intel integrated / entry GPU'],
  // ---- NVIDIA
  [/titan\s+(?:rtx|v)\b/, 'high', 'NVIDIA Titan RTX/V'],
  // Orchestrator review (2026-10-30): GTX 1070/1080 (Ti) and Titan X/Xp are ~2x the 1650 Ti; High costs ~2 ms on the 5070 -> High.
  [/\bgtx\s*10[78]0\b|\btitan\s+xp?\b/, 'high', 'NVIDIA GTX 1070/1080 (Ti) or Titan X/Xp (about 2x the 1650 Ti class)'],
  [/\btitan\b/, 'low', 'NVIDIA Titan (Kepler/Maxwell/Pascal)'],
  [/\bgtx\b|\bgts\b|\bgt\s?\d|\bmx\s?\d{2,3}\b|geforce\s+(?:go\s+)?\d{2,4}/, 'low', 'NVIDIA GTX / GT / MX or older (<= GTX 16xx class)'],
  [/\brtx\s*(?:2050|3050)\b|\brtx\s*a(?:500|1000)\b/, 'low', 'NVIDIA RTX 2050 / 3050 / A500-A1000 (1650 Ti class)'],
  [/quadro\s+rtx/, 'high', 'NVIDIA Quadro RTX'],
  [/quadro\s+(?:fx|nvs|[kmp]?\d)|\bnvs\b|nvidia\s+t(?:400|500|550|600|1000|1200)\b/, 'low', 'NVIDIA Quadro/NVS (Pascal or older) or T400-T1200'],
  [/\brtx\b/, 'high', 'NVIDIA RTX'],
  // ---- AMD discrete: RX 4xx/5xx (Polaris), Vega, RX 5300-5600 (RDNA1 low/mid), RX 6300-6550 are Low; RX 5700+, 6600+, 7000+, 9000 High
  [(s) => {
    const m = /\brx\s*(\d{3,4})(?:\s*(?:xt|xtx|gre|m|s))?\b/.exec(s); if (!m) return null; const n = Number(m[1]);
    return n < 600 || (n >= 5000 && n < 5700) || (n >= 6000 && n < 6600) ? 'low' : 'high';
  }, null, 'AMD Radeon RX'],
  [/radeon\s+vii\b/, 'high', 'AMD Radeon VII'],
  [/\brx\s*vega\b|radeon.*\bvega\b|\bvega\s*\d+\b/, 'low', 'AMD Vega (iGPU or Vega 56/64)'],
  // AMD iGPUs: "Radeon(TM) Graphics" (Ryzen 3000-9000), "Radeon 610M/680M/780M/890M". Strix Halo "8060S" is not matched: it is a 40-CU part.
  [/radeon\s*(?:\(tm\)|™)?\s*(?:graphics\b|\d{3,4}m\b)/, 'low', 'AMD Radeon integrated graphics'],
  [/radeon\s+pro\s+(?:wx|5[0-6]\d\d|4\d\d|5\d\d)|radeon\s+(?:hd|r[2-9]\b|r9|fury|nano)|radeon\s*\(tm\)\s*r[2-9]|\bati\b/, 'low', 'AMD Radeon HD / R-series / Fury / Pro 4xx-5xx (2015-era or older)'],
  // ---- phones, tablets, ARM SoCs, embedded
  [/\bmali\b|mali-|adreno|immortalis|powervr|videocore|vivante|tegra|xclipse|qualcomm|broadcom|mediatek|\bv3d\b/, 'low', 'mobile / embedded GPU'],
];

const REASON_APPLE = (s) => { const m = /apple m(\d+)(?:\s+(pro|max|ultra))?/.exec(s); return `Apple M${m[1]}${m[2] ? ' ' + m[2] : ''}: ${m[2] || Number(m[1]) >= 3 ? 'past the 1650 Ti class' : 'base M1/M2 = 1650 Ti class (2.6-3.6 TFLOPS)'}`; };

/** Classify a WebGL renderer string (UNMASKED_RENDERER_WEBGL). Unknown / empty strings are 'high' (owner: "otherwise load on high"). */
export function classifyGpu(rendererString) {
  const raw = String(rendererString == null ? '' : rendererString);
  const s = raw.toLowerCase();
  if (!s.trim()) return { tier: 'high', reason: 'renderer string unavailable (default High)' };
  for (const [pat, tier, why] of RULES) {
    if (typeof pat === 'function') {
      const r = pat(s);
      if (r) return { tier: r, reason: why === 'Apple silicon' ? REASON_APPLE(s) : `${why} (${r === 'low' ? 'Low' : 'High'})` };
    } else if (pat.test(s)) return { tier, reason: why };
  }
  return { tier: 'high', reason: 'unrecognised GPU (default High)' };
}

/** Throwaway WebGL2 context -> renderer string; always released (WEBGL_lose_context) and never attached to the DOM. */
export function probeRenderer() {
  let canvas = null, gl = null;
  try {
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    // same powerPreference as the game's renderer (render/Renderer.js), so a hybrid laptop reports the GPU the game will use
    gl = canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: false, depth: false, stencil: false, alpha: false });
    if (!gl) return { webgl2: false, renderer: '' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return { webgl2: true, renderer: String(r || '') };
  } catch {
    return { webgl2: false, renderer: '' };
  } finally {
    try { if (gl) { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } } catch { /* ignore */ }
    if (canvas) { canvas.width = canvas.height = 0; canvas = null; }
    gl = null;
  }
}

/**
 * Decide the quality for a boot with no saved choice (or a forced re-run) and remember it: the result is merged into the
 * saved settings as quality + qualitySource 'auto' + qualityReason + gpuRenderer, so later boots read it like any saved
 * quality and the check never runs again (unless the probe got no WebGL2 context: that result is not saved). `gpucheck` = null (real GPU), '1' (force a re-run on the real GPU) or a
 * renderer string to simulate (QA). `saved` = the parsed settings object (or null).
 */
export function firstRunQuality(gpucheck, saved) {
  const sim = gpucheck && gpucheck !== '1' ? String(gpucheck) : null;
  const probe = sim != null ? { webgl2: true, renderer: sim } : probeRenderer();
  const res = probe.webgl2 ? classifyGpu(probe.renderer) : { tier: 'low', reason: 'no WebGL2 context' };
  last = { tier: res.tier, reason: res.reason, renderer: probe.renderer, simulated: sim != null };
  // catch-up r35: a failed probe is often transient (GPU process restarting, context limit, a driver hiccup at launch).
  // Saving its 'low' would pin Graphics: Low for good, so it is used for this boot only and the check runs again next boot.
  if (!probe.webgl2) { last.persisted = false; return res.tier; }
  try {
    const base = saved && typeof saved === 'object' ? saved : {};
    localStorage.setItem(KEY, JSON.stringify({ ...base, quality: res.tier, qualitySource: 'auto', qualityReason: res.reason, gpuRenderer: probe.renderer.slice(0, 160) }));
  } catch { /* storage unavailable: the check just runs again next boot */ }
  return res.tier;
}

export function gpuCheckResult() { return last; }
