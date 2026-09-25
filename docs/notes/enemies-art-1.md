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
- [ckpt 2] session 2: marauder --preview tiers finished (2120 s) -> dev/marauder_tiers.png reviewed: 4 tiers read by
  value+hue+silhouette (straw small horns/yellow tabard; rust iron cap+bandolier/orange; violet skull-horn helm+X chains;
  iron big horns+plate cuirass+pauldrons+knee cops). Approved -> starting full build/export.
- marauder full build launched: Windows PID 75372, log progress/tmp/marauder_full.log (70264 = someone else's blender)
- private vite: port 5177, Windows PID 49792 (config in scratchpad, hmr false)
- thief: viewer showed rope BELT ring (r=0.3 projected) snapping onto the A-pose hands -> star of rope to the wrists. Fixed ring to start inside waist (0.06x0.05). thief --preview full relaunched PID 93640 (log thief_prev2.log); then full non-fast export needed.
- [ckpt 3] thief preview OK (no rope star). thief full export launched (log thief_full.log); marauder full still running.
- [ckpt 4] thief FULL (non-fast) exported blue/green 11400 tris 2.4 MB (2521 s). Marauder full still baking.
- thief viewer r1/thief_sacks.png OK (belt fixed). validate: only 'hips at pelvis height' 0.35 (gnome legs + tall hood tip, by design).
- [ckpt 5] marauder straw exported 10819 tris, validate OK, in-engine skinCheck 0 stretched (6 clips). thief skinCheck run.
- rust exported 13039 tris (984 s).
- [ckpt 6] marauder ALL 4 tiers exported (6458 s): straw 10819 / rust 13039 / violet 13231 / iron 13793 tris. Next: validate, viewer grey lineup, showcase sheet+skin, stage brawl.
- viewer lineup r1/marauder_tiers_lineup.png (colour+grey) reviewed: tiers separate by value (straw light / rust mid / violet dark+bone skull / iron bright plate) + silhouette. validate: rust/violet/iron only 'height' FAIL = horns (body 1.86 m).
- [ckpt 7] DONE round 1: in-engine showcase skinCheck 0 stretched for all 4 tiers + both thieves (idle/walk/light_1/light_3/hit/knockdown);
  pose sheets r1/sheet_{straw,iron}/poses.png (grip holds, no tearing); stage 1 brawl r1/stage1_brawl/brawl.png with all tiers +
  blue thief spawned, 0 page/console errors. Private vite stopped. Progress -> review.
  Open: thief belly skin gap between tunic and kilt reads as bare midriff (intentional-ish; critic call); violet/iron horns
  push GLB height to 2.06/2.09 m (validator 'height' only).
