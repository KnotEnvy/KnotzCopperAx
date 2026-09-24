// Settings: player options persisted in localStorage (wrapped; falls back to defaults) and applied to services.
//   settings.get() → { master, music, sfx (0..10), difficulty: easy|normal|hard, quality: high|low }
//   settings.set(patch, game) persists + applies        settings.apply(game) at boot
const KEY = 'kca.settings.v1';
export const DEFAULTS = { master: 8, music: 6, sfx: 9, difficulty: 'normal', quality: 'high' };
export const DIFFICULTY = {
  // enemies/players = team damage scale; attackers = how many enemies may commit to one hero at once (attack tokens,
  // DESIGN §4); hold = ticks a token is held before it must be passed on (longer = more sustained pressure).
  easy: { enemies: 0.7, players: 1.15, attackers: 1, hold: 110, label: 'Squire' },
  normal: { enemies: 1, players: 1, attackers: 2, hold: 150, label: 'Warrior' },
  hard: { enemies: 1.35, players: 0.9, attackers: 3, hold: 190, label: 'Legend' },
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
  // AI aggression: retune the live attack-token director so the option changes enemy pressure immediately.
  const tk = game.ai && game.ai.tokens;
  if (tk && typeof tk.maxPerTarget === 'number') { tk.maxPerTarget = D.attackers; tk.holdTicks = D.hold; }
  if (game.ai) game.ai.difficulty = d;
}
