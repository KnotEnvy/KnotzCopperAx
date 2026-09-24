# hero-seraphine — working notes (character artist, wave B)

Owner files: blender/build_hero_seraphine.py, blender/build_weapon_dawn_dusk.py, public/assets/models/hero_seraphine.glb,
weapon_dawn.glb, weapon_dusk.glb, public/assets/textures/seraphine_*.
Engine ids: manifest hero_seraphine -> weapon 'weapon_dawn' (R), weaponL 'weapon_dusk' (L). Validator: hair_N (one
chain), kilt_[FBLR]_N only -> braid = hair_1..5, sash tails live on the kilt_L chain (longer than F/B/R).

## Plan (r1)
- Body: parametric lib body, STYLE lithe (muscle .9, waist .84), fem=1 head; extra hip/bust masses before the gear snapshot.
- Gear: scale cuirass (custom ScaleField displacement on Offset(snap) -> real overlapping scale rows in the HI bake, painter
  p_scale per-scale jitter + bronze rim), leather neckline, LEFT pauldron (3 teal lames, bronze rims), cross strap,
  crimson sash band + knot (left hip), slung belt, dark leather leggings, knee-high boots + teal greaves + knee cops,
  bracers, gold circlet with a garnet. Tassets (kilt_sculpt, 10 strips, no front flap) + 2 crimson sash tails on kilt_L.
- Hair: scalp cap + swept clumps converging to a tie at the occiput, 3-strand plait (clump_sculpt strands on a
  figure-8 braid parametrisation, low k_mass so lobes stay separate), bronze cuffs, tuft; 2 face-framing locks/side.
- Value ladder (albedo luma): skin ~50% > auburn hair ~33% > teal scale ~26% / crimson sash ~24% (hue split) >
  dark leather ~12%; bronze/gold bright accents.

## Checkpoints
- [ckpt 1] build_hero_seraphine.py written (own `sera_head` — lib anatomy.head at fem=1 was a male troll: brow bar,
  long nose, jowls; the lib torso neck + SCMs flare past a small jaw -> carved out of the head zone and rebuilt slim).
  Clay full preview reads well (braid, scale rows, sash + tails, pauldron, greaves). Removed: cross strap (broken
  projection), belt studs/pauldron rivets (floated). Slimmer STYLE (muscle .78, arm .72).
- [ckpt 2] build_weapon_dawn_dusk.py -> weapon_dawn.glb / weapon_dusk.glb (validate OK, ~0.95 m, curved, grip at
  origin, nodes grip_main + blade_tip). Fast hero build launched detached -> progress/tmp/sera_fast1.log (stdout is
  buffered until exit when redirected by Start-Process).
- [ckpt 3] fast build#1 (2952 s: sculpts 840 s — circlet ring march now cached+bisected; UV 574 s) 27.7k tris, validate OK,
  stretch QA bad 0 in all poses. Engine (fast GLB): GLB loads, Dawn R / Dusk L attach, braid springs swing;
  skinCheck 0 in idle/walk/run/light_1-3/heavy/jump_up/knockdown/getup/magic_cast. Shots: progress/shots/hero-seraphine/r1.
  Viewer issues fixed for release#1: eyes read as dark holes (LO h 5.5 mm lost the recessed eyeball -> eyes 3.7 mm less
  recessed, LO h 3.6 mm, head tris 7000), stringy face locks (-> one wide lock/side to the jaw), cap gaps (96 wider
  clumps, scalp cap 9 mm), heavy floating circlet (thinner, hugs hair), puffy lips, hair darker / skin lighter (probe
  hair 44 vs skin 48 L*). Release#1 detached pid 79948 -> progress/tmp/sera_rel1.log (09:35).
  Private server: scratchpad vite.sera.config.mjs :5183 (restart it after a NEW glb file appears: vite caches the public
  file list when watch=null). Shots: HOST=http://127.0.0.1:5183 bash progress/tmp/sera_shots.sh <outdir>.
