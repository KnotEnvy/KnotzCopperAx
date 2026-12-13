// Comfort options (catch-up r35): how strong camera shake and full-screen flashes are, from the Options menu
// (game/Settings.js keys `shake` and `flash`, numbers 0..1, default 1). Read live on every use, so a change in Options applies
// at once. Captures (&capture=1) always behave as 1 / 1 so their frames stay deterministic; the QA URL overrides
// &shake=<0..1> / &flash=<0..1> beat both (that is how a capture run shows the reduced settings).
//   shakeScale()  0..1  multiplies the camera's trauma shake and punch-zoom (render/CameraRig.js); 0 = no shake
//   flashScale()  FLASH_FLOOR..1  multiplies full-screen flashes (PostFX.pulse flash, the stage 4 lightning storm): the stored
//                 value IS the strength (Options 'Reduced' = FLASH_REDUCED 0.35 → 35 %), floored at FLASH_FLOOR so even flash 0
//                 keeps a gentle share and a strike or a spell beat still reads but never goes white
import { get } from '../game/Settings.js';
import { params } from '../core/config.js';

export const FLASH_FLOOR = 0.3;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const urlLevel = (k) => {
  const v = params.get ? params.get(k, null) : null;
  if (v == null || v === '' || !Number.isFinite(Number(v))) return null;
  return clamp01(Number(v));
};
const Q_SHAKE = urlLevel('shake'), Q_FLASH = urlLevel('flash');

function level(key, q) {
  if (q != null) return q;
  if (params.capture) return 1;
  try { const v = get()[key]; return typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 1; } catch { return 1; }
}

export function shakeScale() { return level('shake', Q_SHAKE); }
export function flashScale() { return Math.max(FLASH_FLOOR, level('flash', Q_FLASH)); }
