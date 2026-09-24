// Settings: player options persisted in localStorage (wrapped; falls back to defaults) and applied to services.
//   settings.get() → { master, music, sfx (0..10), difficulty: easy|normal|hard, quality: high|low }
//   settings.set(patch, game) persists + applies        settings.apply(game) at boot
const KEY = 'kca.settings.v1';
export const DEFAULTS = { master: 8, music: 6, sfx: 9, difficulty: 'normal', quality: 'high' };
export const DIFFICULTY = {
  easy: { enemies: 0.7, players: 1.15, label: 'Squire' },
  normal: { enemies: 1, players: 1, label: 'Warrior' },
  hard: { enemies: 1.35, players: 0.9, label: 'Legend' },
};
let cur = null;

export function get() {
  if (cur) return cur;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  cur = { ...DEFAULTS, ...(s && typeof s === 'object' ? s : {}) };
  return cur;
}

export function set(patch, game) {
  cur = { ...get(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* ignore */ }
  if (game) apply(game);
  return cur;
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
  const pd = game.params && (typeof game.params.get === 'function' ? game.params.get('difficulty', null) : game.params.difficulty);
  const d = DIFFICULTY[pd] ? pd : s.difficulty;
  const D = DIFFICULTY[d] || DIFFICULTY.normal;
  if (game.combat && game.combat.damageScale) { game.combat.damageScale.enemies = D.enemies; game.combat.damageScale.players = D.players; }
}
