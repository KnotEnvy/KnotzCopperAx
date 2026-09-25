# enemies-art-1 — working notes (character artist, wave B)

Scope: Pot Thief (blue/green sack variants) + Ashen Marauder (straw/rust/violet/iron tiers) + club/mace weapons.
Owner files: blender/build_enemy_thief.py, blender/build_enemy_marauder.py, blender/build_weapon_mace.py (club +
3 maces), blender/lib/charkit.py (NEW, additive: shared build helpers copied from build_hero_gorrim.py QA/UV/kilt code),
public/assets/models/enemy_thief*.glb, enemy_marauder*.glb, weapon_club.glb, weapon_mace*.glb,
public/assets/textures/enemy_thief*/enemy_marauder*; visual fields of src/enemies/types/marauder.js; src/enemies/types/thief.js (stub).

## Engine facts (read, not mine)
- AssetLoader.character(def): GLB = /assets/models/<def.asset>.glb; weapon = manifest[def.asset].weapon (GLB) else
  procedural def.weapon. No material-variant / gear-toggle support -> tiers = SEPARATE GLBs, selected by
  `tiers.<t>.asset` in marauder.js (spawnEnemy spreads tier over base def, so `asset` overrides) + one manifest entry
  per tier asset (weapon per tier). One Blender build bakes ONE shared atlas layout; per tier the albedo/prm passes are
  re-baked with the tier palette and only that tier's gear meshes are joined -> 4 GLBs from one sculpt/LO/UV/AO/normal.
- Untiered stage-1 marauders = straw look (enemy_marauder.glb). Showcase: what=enemy&id=marauder&tier=rust.
- Anim profile 'marauder': blade R 0.62 -> weapons top out ~0.6-0.7 m above the grip.

## Checkpoints
- [ckpt 0] session 1 (after usage reset): nothing existed. Read pipeline/rig/anatomy/gorrim build. Plan above.
- [ckpt 1] wrote blender/lib/charkit.py, build_enemy_marauder.py (body + 13 tier gear sculpts, per-tier bake/export),
  build_weapon_mace.py (club/mace/flanged/spiked), build_enemy_thief.py (body+hood+ears, skirt, 2 sack variants).
  JS: marauder.js tiers `asset`, thief.js stub, manifest entries, CHANGELOG_SHARED logged. Running: marauder
  --preview tiers, thief --preview full, weapons (club done 225 s). Logs progress/tmp/{marauder_prev,thief_prev,maces}.log.
  Gear technique: helms/pauldrons/knee cops = separate sculpts rigid to one bone; torso gear (jerkin, cuirass, chains)
  = thin shells (Diff(Offset(snap,t_out),Offset(snap,t_in))) with body weights TRANSFERRED from nearest body LO verts.
  Chains: HI = real torus links, LO = tube on the same path (links live in the normal/AO bake). Thin shells need
  charkit.trace_in (march from outside) for studs/spikes -- ray_hit from inside the body returns the origin.
