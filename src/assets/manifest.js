// Asset manifest (ADDITIVE EDITS ONLY — art agents append entries; never remove others').
// Convention: an asset id X with no entry here loads /assets/models/X.glb. Entries override the URL or
// add metadata. If the GLB is missing or invalid, AssetLoader falls back to the procedural placeholder.
//
//   id: { url?, kind?: 'character'|'weapon'|'prop'|'mount'|'env', scale?, yaw? (deg, extra model yaw),
//         weapon?: '<asset id of weapon GLB>' | null, weaponL?: '<asset id>', notes? }
export default {
  hero_brann: { kind: 'character', weapon: 'weapon_grudgebrand' },
  hero_seraphine: { kind: 'character', weapon: 'weapon_dawn', weaponL: 'weapon_dusk' },
  hero_gorrim: { kind: 'character', weapon: 'weapon_copperax' },
  enemy_marauder: { kind: 'character', weapon: 'weapon_club' },
  enemy_dummy: { kind: 'character', weapon: null },
  // enemies-art-1: marauder tier GLBs (gear + palette per tier) and the Pot Thief sack variants
  enemy_marauder_straw: { kind: 'character', weapon: 'weapon_club' },
  enemy_marauder_rust: { kind: 'character', weapon: 'weapon_mace' },
  enemy_marauder_violet: { kind: 'character', weapon: 'weapon_mace_flanged' },
  enemy_marauder_iron: { kind: 'character', weapon: 'weapon_mace_spiked' },
  enemy_thief: { kind: 'character', weapon: null, notes: 'blue sack (magic pots)' },
  enemy_thief_green: { kind: 'character', weapon: null, notes: 'green sack (meat)' },
  // enemies-art-2: Grave Skeleton tiers (shield embedded in the mesh) + Hollow Knight ranks
  enemy_skeleton: { kind: 'character', weapon: 'weapon_sword_bone', notes: 'white' },
  enemy_skeleton_white: { kind: 'character', weapon: 'weapon_sword_bone' },
  enemy_skeleton_purple: { kind: 'character', weapon: 'weapon_sword_bone', notes: 'elite' },
  enemy_knight: { kind: 'character', weapon: 'weapon_halberd', notes: 'silver / Lt.' },
  enemy_knight_silver: { kind: 'character', weapon: 'weapon_halberd', notes: 'Lt.' },
  enemy_knight_red: { kind: 'character', weapon: 'weapon_halberd', notes: 'Col.' },
  enemy_knight_gold: { kind: 'character', weapon: 'weapon_halberd', notes: 'Gen.' },
};
