# Seraphine r30 fix-round scripts (archive copy)

These scripts produced the r30 release (`public/assets/models/hero_seraphine.glb` sha256 d5270819…, 2026-10-28). They ran from
`progress/tmp/seraphine_r30/{body-armour/scripts,anim}/` against the r29 parts in `progress/tmp/seraphine_r29/` and the team folder
`progress/tmp/seraphine_r30/body-armour/team/` (selected with `KCA_SERAPHINE_TEAM`); they are copied here so the source survives a
progress/tmp prune. Paths inside them still point at progress/tmp. The release itself is built by `blender/build_hero_seraphine_r29.py
--integrate --weights anim --release` with `KCA_SERAPHINE_TEXTURE_PROFILE=r30` (face finish in `blender/seraphine_r30_head.py`).
- body_armour/: arms/shoulder edit + head_delta/grip_delta merge (body_r30.py), harness/bands/belt (harness_r30.py, bands_r30.py,
  armour_r30.py), boots (boots_r30.py), measuring/evidence helpers. release_gates.sh = the release gate run.
- anim/: grip_delta.py (closed fist as a vertex-position delta; the rig has no finger bones), apply_body_deltas.py, weight
  re-validation, cap_r30.sh = the anim gate run (blade/skin/knees/select/arms/drape/hands).
Notes: docs/notes/hero-seraphine.md "## Amazon fix round (r30)".
