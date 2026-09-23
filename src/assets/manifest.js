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
};
