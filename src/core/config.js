// Global constants + URL parameter parsing. Everything else reads `params` / `QUALITY` from here.
//
// URL modes (docs/ARCHITECTURE.md §5):
//   ?mode=title (default) | ?mode=stage&stage=1&p1=brann[&p2=gorrim][&bot=1][&seed=N][&screen=K]
//   ?mode=showcase&what=<kind>&id=<id>[&anim=<clip>][&cam=<preset>][&tier=N]
//   &capture=1 (manual clock, hidden cursor) · &quality=low|high · &detail=high|low · &debug=1 (hitbox overlay + error toasts)
//   &gpucheck=<renderer string> | 1 (HD r34 QA): run the first-launch slow-GPU check now, pretending the GPU is <string> (1 = the real
//     one); it overrides an AUTO-chosen quality but never a saved user choice. &slowhint=<s> shortens the slow-GPU hint's 20 s trigger.

import { firstRunQuality, gpuCheckResult } from './gpuTier.js';

/** Simulation tick rate. Combat frame data is authored in these ticks. */
export const TICK_HZ = 60;
export const DT = 1 / TICK_HZ;
/** Gravity in m/s² (snappy arcade arc: Brann's 2.1 m apex takes ~0.44 s to reach). */
export const GRAVITY = 22;
/** Classic belt-scroller depth tolerance for melee (|Δz| ≤ this). */
export const DEPTH_TOL = 0.45;

/** Graphics quality saved by the Options menu (game/Settings.js, localStorage 'kca.settings.v1'). HD r34: with nothing saved
 *  (a first launch) the slow-GPU check decides once and saves it (qualitySource 'auto', core/gpuTier.js); a saved choice always
 *  wins. Only reached without &quality and outside capture mode, so those stay deterministic and never run the check. */
function savedQuality(gpucheck) {
  try {
    const s = JSON.parse(localStorage.getItem('kca.settings.v1') || 'null');
    const saved = s && (s.quality === 'low' || s.quality === 'high') ? s.quality : null;
    if (saved && !(gpucheck && s.qualitySource === 'auto')) return saved;
    return firstRunQuality(gpucheck, s);
  } catch { return 'high'; }
}

/** HD r34: stage detail saved by the Options menu ('high' | 'low'; Settings.detail), else 'high'. */
function savedDetail() {
  try { const s = JSON.parse(localStorage.getItem('kca.settings.v1') || 'null'); return s && s.detail === 'low' ? 'low' : 'high'; } catch { return 'high'; }
}

function parseParams(search) {
  const q = new URLSearchParams(search);
  const get = (k, d) => (q.has(k) ? q.get(k) : d);
  const num = (k, d) => (q.has(k) && q.get(k) !== '' && !isNaN(Number(q.get(k))) ? Number(q.get(k)) : d);
  const bool = (k) => q.has(k) && q.get(k) !== '0' && q.get(k) !== 'false';
  const capture = bool('capture');
  // &quality wins; otherwise the Options menu choice saved by game/Settings.js (captures ignore it: deterministic)
  const gc = q.has('gpucheck') && q.get('gpucheck') !== '' && q.get('gpucheck') !== '0' ? q.get('gpucheck') : null;
  const quality = (q.has('quality') ? q.get('quality') : capture ? 'high' : savedQuality(gc)) === 'low' ? 'low' : 'high';
  // HD r34 tier contract (docs/notes/hd-r34/foundation.md): quality=low ALWAYS gives 'low' (Low never loads HD); else
  // &detail=high|low wins; else the saved Settings.detail (captures ignore it, like quality) → 'high' unless it is 'low'.
  const dq = get('detail', null);
  const detail = quality === 'low' ? 'low' : (dq === 'high' || dq === 'low') ? dq : (capture || savedDetail() !== 'low') ? 'high' : 'low';
  return {
    raw: q,
    mode: get('mode', 'title'),
    stage: get('stage', '1'),
    p1: get('p1', null),
    p2: get('p2', null),
    bot: bool('bot'),
    /** bot=1 drives every player; bot=2 drives only P2 (handy for co-op tests). */
    botMask: q.get('bot') === '2' ? [false, true] : (bool('bot') ? [true, true] : [false, false]),
    seed: num('seed', capture ? 1 : (Date.now() % 100000)),
    screen: num('screen', 0),
    what: get('what', 'hero'),
    id: get('id', null),
    anim: get('anim', null),
    cam: get('cam', null),
    tier: num('tier', 1),
    capture,
    quality,
    /** HD r34: what the first-launch slow-GPU check decided on THIS page load ({ tier, reason, renderer, simulated }), else null. */
    gpuCheck: gpuCheckResult(),
    /** HD r34: effective stage-detail tier ('high' | 'low'), fixed for the page (game.detail mirrors it). */
    detail,
    debug: bool('debug'),
    /** Free-form getter for subsystem-specific params (e.g. params.get('spin')). */
    get: (k, d = null) => get(k, d),
    num,
    bool,
  };
}

export const params = parseParams(typeof location !== 'undefined' ? location.search : '');

// HD r34: on High, outside captures, a small watcher offers a one-time "try Graphics: Low" hint if the dynamic resolution
// stays at its floor (ui/slowHint.js). Never imported on Low or in capture mode.
if (typeof window !== 'undefined' && params.quality === 'high' && !params.capture) {
  import('../ui/slowHint.js').then((m) => m.installSlowHint()).catch(() => {});
}

/** Quality presets. Render/VFX read these; `quality=low` halves particles and shadow resolution. */
export const QUALITY = {
  // perf-1650: renderScale = internal resolution × (canvas upscaled by the compositor); drsMin = floor of the dynamic
  // resolution safety net (render/Renderer.js, only engages when frames miss 60 Hz); pixelBudget caps the drawing
  // buffer (DPR included) at ~1080p worth of pixels so a 1440p/4K or 150 %-scaled screen doesn't render 2–4× 1080p.
  // HD r34 (decision A, docs/notes/hd-r34/foundation.md): High's budget covers native 2560x1440 (was ~1080p: a 1440p
  // window drew 1967x1106); screens up to 1080p physical are unchanged, DRS stays the safety net. Low is unchanged.
  high: { name: 'high', pixelRatio: Math.min(typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1, 1.5), pixelBudget: 2560 * 1440 * 1.05, renderScale: 1, drsMin: 0.72, shadowMapSize: 2048, smaa: true, bloom: true, bloomResolution: 0.5, particleScale: 1, maxParticles: 6000, envResolution: 256 },
  low: { name: 'low', pixelRatio: 1, pixelBudget: 1920 * 1080 * 1.05, renderScale: 0.8, drsMin: 0.75, shadowMapSize: 1024, smaa: true, smaaPreset: 'low', bloom: true, bloomResolution: 0.35, particleScale: 0.5, maxParticles: 2500, envResolution: 128 },
}[params.quality];

/** Heroes known to the game (also discoverable via registries.heroes). */
export const HERO_IDS = ['brann', 'seraphine', 'gorrim'];
