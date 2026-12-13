// Settings: player options persisted in localStorage (wrapped; falls back to defaults) and applied to services.
//   settings.get() → { master, music, sfx (0..10), difficulty: easy|normal|hard, quality: high|low, detail: high|low }
//   detail (HD r34): High-detail stage assets on the High preset ('low' = standard assets); applies on reload (core/config.js)
//   settings.set(patch, game) persists + applies        settings.apply(game) at boot
//   Comfort / first-run keys (catch-up r35, shared contract: other modules read them with `?? default` fallbacks):
//     shake (0..1, 1; 0 = no camera shake) · flash (0..1, 1; hit / screen flash strength) · pauseOnBlur (bool, true)
//     seenMoves (bool, false; set true once the first-run move list was shown)
//   Capture mode (&capture=1, not 0/false) is deterministic: get() reports shake 1, flash 1, pauseOnBlur false, seenMoves true
//   whatever is saved (the saved values are untouched), and the saved difficulty is ignored (URL &difficulty or 'normal'),
//   like core/config.js ignores the saved quality / detail. comfort() → { shake, flash, pauseOnBlur } with those overrides.
//   get() normalises what localStorage holds (hand-edited / old saves): volumes are integers 0..10, enums are whitelisted,
//   comfort values are coerced; a bad value falls back to its DEFAULTS entry. Unknown keys (e.g. slowHintSeen) pass through.
const KEY = 'kca.settings.v1';
//   qualitySource (HD r34): 'auto' = chosen by the first-launch slow-GPU check (core/gpuTier.js), 'user' = picked in Options / saved before the check existed
export const DEFAULTS = { master: 8, music: 6, sfx: 9, difficulty: 'normal', quality: 'high', detail: 'high', qualitySource: 'user', shake: 1, flash: 1, pauseOnBlur: true, seenMoves: false };
export const DIFFICULTY = {
  // enemies/players = team damage scale; attackers = how many enemies may commit to one hero at once (attack tokens,
  // DESIGN §4); hold = ticks a token is held before it must be passed on (longer = more sustained pressure).
  easy: { enemies: 0.7, players: 1.15, attackers: 1, hold: 110, label: 'Squire' },
  normal: { enemies: 1, players: 1, attackers: 2, hold: 150, label: 'Warrior' },
  hard: { enemies: 1.35, players: 0.9, attackers: 3, hold: 190, label: 'Legend' },
};
let cur = null;   // normalised saved settings (what set() persists)
let view = null;  // what get() returns: cur, plus the capture-mode overrides

const ENUMS = { difficulty: ['easy', 'normal', 'hard'], quality: ['high', 'low'], detail: ['high', 'low'], qualitySource: ['auto', 'user'] };
const CAPTURE_OVERRIDES = { shake: 1, flash: 1, pauseOnBlur: false, seenMoves: true };

/** &capture=1 on this page (same rule as core/config.js bool('capture')). Cheap; false outside a browser. */
export function isCapture() {
  try {
    if (typeof location === 'undefined') return false;
    const q = new URLSearchParams(location.search);
    return q.has('capture') && q.get('capture') !== '0' && q.get('capture') !== 'false';
  } catch { return false; }
}

function toBool(v, d) {
  if (typeof v === 'boolean') return v;
  if (v === 1 || v === 'true' || v === '1') return true;
  if (v === 0 || v === 'false' || v === '0') return false;
  return d;
}
function toUnit(v, d) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : d;
}
function toVol(v, d) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : d;
}

/** Normalise a raw settings object (anything JSON.parse gave back) key by key against DEFAULTS. */
export function normalize(raw) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { ...s };
  for (const k of ['master', 'music', 'sfx']) out[k] = toVol(s[k], DEFAULTS[k]);
  for (const k in ENUMS) out[k] = ENUMS[k].includes(s[k]) ? s[k] : DEFAULTS[k];
  out.shake = toUnit(s.shake, DEFAULTS.shake);
  out.flash = toUnit(s.flash, DEFAULTS.flash);
  out.pauseOnBlur = toBool(s.pauseOnBlur, DEFAULTS.pauseOnBlur);
  out.seenMoves = toBool(s.seenMoves, DEFAULTS.seenMoves);
  return out;
}

export function get() {
  if (view) return view;
  if (!cur) {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
    cur = normalize(s);
  }
  view = isCapture() ? { ...cur, ...CAPTURE_OVERRIDES } : cur;
  return view;
}

/** Comfort options for camera shake / flashes / blur pause, capture overrides applied: { shake 0..1, flash 0..1, pauseOnBlur }. */
export function comfort() {
  const s = get();
  return { shake: s.shake ?? 1, flash: s.flash ?? 1, pauseOnBlur: s.pauseOnBlur ?? true };
}

/** Effective difficulty: a valid URL &difficulty= wins; else 'normal' in capture mode; else the saved option. */
export function effectiveDifficulty(params) {
  let pd = null;
  try { pd = params && (typeof params.get === 'function' ? params.get('difficulty', null) : params.difficulty); } catch { pd = null; }
  if (DIFFICULTY[pd]) return pd;
  if (isCapture()) return 'normal';
  const d = get().difficulty;
  return DIFFICULTY[d] ? d : 'normal';
}

export function set(patch, game) {
  get();
  cur = normalize({ ...cur, ...patch });
  view = null;
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* ignore */ }
  if (game) apply(game);
  return get();
}

export function apply(game) {
  const s = get();
  const a = game.audio;
  if (a && a.volume) {
    a.volume.master = s.master / 10 * 0.9; a.volume.music = s.music / 10; a.volume.sfx = s.sfx / 10;
    try {
      if (a.buses) for (const b of ['master', 'music', 'sfx']) if (a.buses[b]) a.buses[b].gain.value = a.volume[b];
    } catch { /* not unlocked yet: values are picked up on unlock */ }
  }
  const d = effectiveDifficulty(game.params);
  const D = DIFFICULTY[d] || DIFFICULTY.normal;
  // Enemy damage = difficulty × stage tuning (stage.tuning.enemyDamage) × mercy (falls with each hero KO this stage).
  if (game.combat && game.combat.damageScale) { game.combat.damageScale.enemies = D.enemies * (game.stageDamageMul ?? 1) * (game.mercyMul ?? 1); game.combat.damageScale.players = D.players; }
  // AI aggression: retune the live attack-token director so the option changes enemy pressure immediately.
  const tk = game.ai && game.ai.tokens;
  if (tk && typeof tk.maxPerTarget === 'number') { tk.maxPerTarget = D.attackers; tk.holdTicks = D.hold; }
  // r35: the crowd director's full cfg (reaction, aggro, strike gap, caps, damage budget) follows too — it used to keep the
  // boot-time URL difficulty while only damage and tokens changed (AISystem.setDifficulty rebuilds director.cfg).
  if (game.ai) { if (typeof game.ai.setDifficulty === 'function') game.ai.setDifficulty(d); else game.ai.difficulty = d; }
}

// ------------------------------------------------------------------ stage tuning + mercy
// Arcade "rank" in reverse: every hero KO in a stage eases enemy damage by MERCY_STEP (floor MERCY_FLOOR), so a
// struggling player gets a fair second wind while a player who never dies faces the authored curve. Resets per stage.
export const MERCY_STEP = 0.8, MERCY_FLOOR = 0.45;
let mercyInstalled = false;
/** Call at stage start with the stage module: sets the stage multiplier, resets mercy and re-applies. */
export function applyStageTuning(game, mod) {
  game.stageDamageMul = (mod && mod.tuning && mod.tuning.enemyDamage) || 1;
  game.mercyMul = 1;
  if (!mercyInstalled && game.bus) {
    mercyInstalled = true;
    game.bus.on('playerDown', () => { game.mercyMul = Math.max(MERCY_FLOOR, (game.mercyMul ?? 1) * MERCY_STEP); apply(game); });
  }
  apply(game);
}
