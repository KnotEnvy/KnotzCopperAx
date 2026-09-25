// Ashen Marauder: the grunt (Heninger/Longmoan analogue). Club/mace; colour tiers raise HP + aggression.
// Visuals (enemies-art-1): enemy_marauder.glb = the untiered/straw grunt; each tier has its own GLB (colour AND gear
// escalation) + weapon GLB via src/assets/manifest.js: straw club, rust mace, violet flanged mace, iron spiked mace.
export default {
  id: 'marauder',
  name: 'Ashen Marauder',
  asset: 'enemy_marauder',
  height: 1.86,
  hp: 34,
  speed: 2.5,
  radius: 0.37,
  weight: 1.0,
  weapon: 'club',
  behaviour: 'grunt',
  proportions: { shoulderW: 0.24, chestR: [0.22, 0.16], waistR: [0.18, 0.14], upperArmR: 0.068, foreArmR: 0.058, thighR: 0.095, headR: 0.118 },
  palette: { skin: '#8d6a55', hair: '#2a2420', cloth: '#6f6a3c', leather: '#3b2a1e', boots: '#2b2019', metal: '#6a6660', accent: '#8a6a3a', eyes: '#0e0806', armor: '#5a5236' },
  style: { hair: 'none', helm: 'cap', armor: 'rags', bracers: 'leather', pants: true, pauldron: 'R' },
  ai: { spacing: 2.0, attackRange: 1.3, reaction: 12, aggression: 0.6, cooldown: [34, 80] },
  moves: {
    swing: {
      anim: 'light_1', startup: 11, active: 4, recovery: 22, tracking: 1.4, // homes in depth during the windup
      hits: [{ box: { x: 0.95, y: 0.5, w: 1.4, h: 1.2, d: 0.75 }, damage: 4, hitstun: 20, knockback: 2.2, hitstop: 6, level: 'light', shake: 0.14 }],
      move: [{ from: 8, to: 15, speed: 2.0, ease: 'out' }],
    },
    smash: {
      // Armoured overhead: light hits (< 7 dmg) during the windup don't stop it (read it and dodge, or interrupt with a heavy).
      anim: 'light_3', startup: 18, active: 5, recovery: 28, armor: { from: 3, to: 17, damage: 7 }, tracking: 1.0,
      hits: [{ box: { x: 1.0, y: 0.3, w: 1.6, h: 1.3, d: 0.8 }, damage: 7, hitstun: 24, knockback: 4.2, launch: 4.5, knockdown: true, hitstop: 9, level: 'heavy', shake: 0.3 }],
      move: [{ from: 12, to: 20, speed: 2.8, ease: 'out' }],
    },
  },
  tiers: {
    straw: { asset: 'enemy_marauder_straw', weapon: 'club', hp: 26, palette: { cloth: '#8b7f4a' }, ai: { aggression: 0.4 } },
    rust: { asset: 'enemy_marauder_rust', weapon: 'mace', hp: 40, palette: { cloth: '#8a3f22', armor: '#6b2d18' }, ai: { aggression: 0.65, reaction: 12 } },
    violet: { asset: 'enemy_marauder_violet', weapon: 'mace', hp: 52, speed: 2.8, palette: { cloth: '#553070', armor: '#3a2250' }, ai: { aggression: 0.75, reaction: 10 } },
    iron: { asset: 'enemy_marauder_iron', weapon: 'mace', hp: 70, palette: { cloth: '#50545c', armor: '#3a3e46' }, style: { hair: 'none', helm: 'cap', armor: 'plate', bracers: 'metal', pants: true, pauldron: 'both' }, ai: { aggression: 0.85, reaction: 8 } },
  },
  score: { hit: 10, ko: 200 },
};
