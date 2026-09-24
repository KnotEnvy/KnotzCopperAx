// VFX palettes + hit classification (shared by effects/*, ScreenFx and Trails).
// Hero element tints are SUBTLE: every impact keeps a white-hot core; the element shows in the mids and tails.
export const PALETTES = {
  earth: { core: '#fff4e0', hot: '#ffdca0', mid: '#ffb458', tail: '#b85a1c', glint: '#ffe6b0', trail: ['#fff0d6', '#e8a050'], mote: '#ffc878' },
  fire: { core: '#fff3d6', hot: '#ffd080', mid: '#ff9838', tail: '#d8421a', glint: '#ffd9a0', trail: ['#fff0c8', '#ff8c34'], mote: '#ffa050' },
  storm: { core: '#f2fcff', hot: '#c4f2ff', mid: '#68d8ff', tail: '#2c78ff', glint: '#d8f6ff', trail: ['#eefcff', '#58c8ff'], mote: '#8fe4ff' },
  enemy: { core: '#fff0e8', hot: '#ffc4a8', mid: '#ff6c4c', tail: '#a41a2c', glint: '#ffd0c0', trail: ['#ffe4d6', '#c85440'], mote: '#ff8a6a' },
  neutral: { core: '#fff6ea', hot: '#ffe0b8', mid: '#ffb070', tail: '#c05a28', glint: '#ffeed0', trail: ['#fff2e0', '#e0a070'], mote: '#ffd0a0' },
  metal: { core: '#ffffff', hot: '#fff4c8', mid: '#ffd070', tail: '#ff8a2a', glint: '#e4f0ff', trail: ['#ffffff', '#c0d8ff'], mote: '#fff0c0' },
};

/** Element key for an actor: hero magic element, else 'enemy' (enemies) / 'neutral'. */
export function elementOf(actor) {
  if (!actor) return 'neutral';
  const el = actor.def && actor.def.magic && actor.def.magic.element;
  if (el && PALETTES[el]) return el;
  if (actor.team === 'enemies') return 'enemy';
  return 'neutral';
}

export function paletteOf(actor, element) {
  return PALETTES[element] || PALETTES[elementOf(actor)] || PALETTES.neutral;
}

/**
 * Hit weight class from a HitEvent-like object:
 *   'block' · 'throw' (thrown body lands) · 'otg' (downed stab) · 'magic' · 'ko' (killing blow) ·
 *   'knockdown' (floors / launches) · 'heavy' · 'light'.  An explicit o.kind wins.
 */
export function hitKind(o = {}) {
  if (o.kind) return o.kind;
  if (o.blocked) return 'block';
  const id = o.moveId || '';
  if (id === 'throw') return 'throw';
  if (o.otg || id.startsWith('death_stab')) return 'otg';
  if (o.level === 'magic') return 'magic';
  if (o.killed) return 'ko';
  if (o.knockdown || o.launch > 0 || o.bounce > 0) return 'knockdown';
  if (o.level === 'heavy' || id.startsWith('heavy') || id === 'throw_impact') return 'heavy';
  return 'light';
}

export const WEIGHT = { light: 0, block: 0, heavy: 1, magic: 1, otg: 1, knockdown: 2, throw: 2, ko: 3 };
