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

## Round 2 (critic r1 FAIL 5.2: torn pauldron/neckline shards)
- Root cause (measured: loose-component count of the polygonized upper torso at LO h=3.6 mm): r1 had 25 islands --
  the armhole rims (Shell(capsule) bands, outer half hovering 10 mm over bare skin, 230 verts each), a floating neck
  rim ring (158 verts) and deltoid slivers (capsule coaxial with the arm grazed the deltoid; the near-horizontal neck
  plane grazed the traps). LO decimation tore those into the shards the critic saw.
- Fix: `neck_cutter` (funnel ∩ above tilted plane) + `arm_cutter` (ball r .165 centred lateral-low of the joint +
  capsule) -> cut surfaces meet the body steeply; rims are one-sided bands on the kept side
  (Inter(Offset(snap,t+e), Diff(Offset(C,w),C))); buckled leather shoulder straps + bronze buckle plates over the
  yoke. Result: 0 floating islands (only 1-cell internal bubbles, d>0 at centre) -> `drop_islands` removes them
  from body_hi and (via new additive `pipeline.lowpoly(clean=)` hook) the raw LO mesh before decimation.
- Also found: belt buckle projection started at y -0.3 and missed -> 174-vert box floating 17 cm in front of the
  pelvis (fixed, start y -0.15). Lib larynx knob on the throat carved out.
- Weapons: broad flared scimitar (4.8 -> 6.4 cm yelman, sag 8.8 cm, spine 8.6 mm) instead of the 3.7 cm foil.
- Face: low brow ridges (0.45 mm) under the paint, claw scars incised 0.3 mm.
- Release#2 launched (--no-weapon) -> progress/tmp/sera_rel2.log; weapons -> progress/tmp/sera_weap2.log.
- Diag script: scratchpad sera_diag.py (component census + clay shoulder views).
- [ckpt r2-1] release#2 DONE 2992 s, 27700 tris, body_hi 1 component (33 bubbles dropped), body_lo 1 component (16 dropped), stretch bad 0 all poses. Weapons rebuilt (2010 tris each).
- [ckpt r2-2] Viewer shots of release#2 (progress/shots/hero-seraphine/r2): geometry sealed (GLB clay render clean),
  BUT shoulder yoke / pauldron top still showed skin-coloured confetti = UV FOLDS: GLB UV-overlap census 2227 faces,
  top clusters all x±0.1 z1.4-1.5. (r1 'pale shards' were largely this too.) Fix: `uv_overlap_faces` +
  `fix_uv_overlaps` (per-region fold detection after region_unwrap -> smart-project those faces +1 ring at the
  region density) + post-pack overlap log. New `--stage uv` QA stage (no HI/bake) -> progress/tmp/sera_uv.log.
  Private server now :5157 (scratchpad vite.sera2.config.mjs); 5183/5186 were taken.
- [ckpt r2-3] (resumed session) fold detection now per UV ISLAND (region-level check flagged smart-project charts
  that overlap only before packing -> refold count grew 4.7k->8k). Now converges: 1671 -> 10 -> 0. Post-pack
  overlap @1024 321 / @2048 87 / @4096 16 = texel-adjacency at the margin, not folds (shoulder cluster gone).
  New `geom_qa()` (components, boundary/non-manifold/flipped edges, degenerate faces, signed volume, validate)
  -> report["geom_qa"] for every LO part + body_hi. Found kilt_lo 12 + hair_lo 3 stray 3-vert tris after
  decimation -> post-LO `drop_islands(min_verts=24)` + validate. Now all LO parts: 0 boundary / 0 non-manifold /
  0 flipped / 0 degenerate, body 1 component. Release#3 -> progress/tmp/sera_rel3.log (started 19:3x).
- [ckpt r2-4] Face appeal (clay preview): eyes were pits with a bead at the bottom + a round 'third eye' pit between
  the brows (nasion sub cut through the brow). Eyes 5 mm forward in a wide shallow almond socket, upper lid lower
  (open_up 4.8 mm), nasion sub removed, brow paint overpainted with fine strokes (lib zebra period 7 mm).
  Release#3 restarted with these (19:5x) -> progress/tmp/sera_rel3.log. NOTE: `taskkill /IM blender.exe` also
  killed a second blender pid 85268 that may have been another agent's job -- never use /IM again, kill by PID.
- release#3 relaunch detached pid 89628 (first run died EXIT 127 at kilt_hi attrs -- external kill?)
- [ckpt r2-5] (resumed 00:40 9/25) rel3 died mid-bake (no process). Release#4 relaunched pid 65372 -> progress/tmp/sera_rel4.log
- [ckpt r2-6] release#4 DONE 2960s 27660 tris, validate OK, stretch bad 0, post-pack overlap 315 (margin adjacency)
- [ckpt r2-7] Shots r2b (private vite :5171, stopped): viewer sheet_viewer.png (face: green iris + lids, no pits; faint
  pale forehead ring remains; hair cap top still lumpy), engine sheet_engine.png walk/light_1 skinCheck stretched 0,
  no page/console errors, in-game stage 1 still. Probe L*: skin 48 / hair 40.5 / leather 39.5 / scale 30.5 / bronze 74.
  Next if re-iterated: smoother hair cap top, remove forehead ring, separate hair vs leather value (both ~40).

## Critic r2 (FAIL 7.3, avg of craft 7 / lighting_render 7 / readability 8 / juice_feel 7 / fidelity 8 / innovation 7)
Fresh captures: progress/shots/critic/hero-seraphine-r2/ (v_34, v_back, v_game, e_walk, e_light_1, ingame). No page/console
errors besides a harmless favicon 404. Geometry is now sealed — huge win over r1 (no torn/floating shards visible front
or back), hands have proper fingers, eyes have iris+lids (no pits), in-game stage-1 shot reads great at distance
(silhouette clear, colour story pops against the dusk/fire backdrop). Blind vs refs/modern/dota2_3d-hero-turntable.jpg +
smite2_3d-stylized-hero-lineup.jpg + ga-art_vallejo-cover-ga3.jpg (progress/compare/hero-seraphine-r2): ours ranked
clearly below all three in polish.
Largest gap: the brow-shadow paint has spread into a solid rose/pink band across the ENTIRE forehead (hairline to
brow), not just the brow ridge — reads like a sunburn stripe/bruise at any zoom (see
progress/shots/critic/hero-seraphine-r2/forehead_crop.png). Narrow it to a soft gradient hugging just the brow bone,
fading to skin tone within ~1cm, no flat-opacity band across the forehead.
Secondary: hair-cap crown still has visible dark crevices between clump strands at the part (not a hole, just reads
busy/lumpy up close); viewer's flat grey studio lighting undersells the model vs the dramatic/rim-lit references —
not a model defect, but consider a rim light in tools/viewer.html for future hero-art comparisons.

## Round 3 (targeted: forehead band + crown crevices)
- Diagnosis: the "rose forehead band" is the ember war-paint `tattoo` band (face_paint.band, half-height 10.5 mm =
  21 mm tall over lid->brow at 0.85 opacity), not the brow paint. No texture-only re-bake path exists (paints are
  HI-mesh attributes) -> full release (~50 min).
- Fix: band -> graded narrow ember mask hugging the lid/lash line: core half 3.6 mm (value .92, soft 1.6 mm) + halo
  half 6 mm (value .4, soft 3.8 mm); winged up to the temples. Crown: p_hair lifts p_mane root-shade/cavity/edge
  darkening on up-facing hair above head_base+0.11 (CROWN_Z global set in body_sculpt).
- [ckpt r3-1] release#5 launched pid 22416 (--no-weapon) -> progress/tmp/sera_rel5.log
- [ckpt r3-2] release#5 finished (see log)
- [ckpt r3-3] release#5 DONE 2783 s, 27660 tris, validate OK, stretch bad 0, geom QA clean. Shots progress/shots/hero-seraphine/r3
  (v_face, v_34, ingame; only favicon 404): forehead band GONE (clean skin brow->hairline); remaining: the narrow
  mask continues as a thin line over the nose bridge (blindfold-string read) -> r3b opens it at |x|<0.42*eye_x.
  Crown clumps: slightly lighter, still geometric lumps (sculpt-level, not texture). Release#6 launched for r3b.
- [ckpt r3-4] release#6 (r3b) DONE 1245 s, validate OK, stretch bad 0. Shots progress/shots/hero-seraphine/r3b (v_face, v_34, ingame; no page errors, only favicon 404). Forehead clean; bridge line now fainter but still faintly present (gap 0.42*eye_x too small -- widen to ~0.7 next round if flagged). Private vite :5163 stopped. Status -> critic.
  NOTE: my private vite on :5163 never bound (port already held by another agent's vite.ui.config server, pid 93152 -- NOT mine, left running); captures were served by that server from the same project root (public/ read from disk, so shots show the new GLB). Next time pick a port and check it's free first.

## Round 4 (critic r3 avg 6.3: diagonal red streak across both eyes)
- Root cause: r3 mask was a Z-slab centred at eyeball height (zc = ez + 0.8 mm) -> painted lid corners + bridge flanks.
- Fix: face_paint -> per-eye `socket_fn` mask strictly above lash line (+1.1 mm) and <= 13.5-16.5 mm (well below brow),
  u in [-9.2, 15.2] mm from eye centre (never on the bridge), graded (core .85 / crease .38) + one crisp outer wing
  Chain toward the temple. Claw marks unchanged.
- [ckpt r4-1] release#7 launched pid 90632 (--no-weapon) -> progress/tmp/sera_rel7.log (stdout buffered until exit)
- [ckpt r4-2] release#7 DONE 1882 s, 27660 tris, stretch bad 0 all poses
- [ckpt r4-3] Shots progress/shots/hero-seraphine/r4 (v_face, eye_crop, v_34, ingame, sheet; no page errors, only favicon 404): streak gone, bridge clean, eyeshadow confined to upper lids + outer wing. vite :5147 (mine) stopped. Status -> critic.

## Wave C1 r5 (critic r4 FAIL 5.8: faceted face, small squinting eyes, puffy lips, lumpy noisy hair cap, torn flaps)
- Hair rebuilt as designed clump masses: CAP n 96 -> 36 clumps, width 74-100 mm, thick 19-25 mm, single smooth tube per
  clump in BOTH details (grooves=1, no forked tips), k_mass 0.0075 -> fused crown with soft valleys; a side-part groove
  (`PART`, `_hair_exit()` marches to the outer hair surface, Chain sub r 7.2 mm) from the front hairline over the
  crown toward the tie; side locks = one chunky tapered lock per side (38 x 17 mm) ending at ear-lobe height, sitting
  on the skin (0.45 x thick clearance). Scalp cap noise off (lib `gear.scalp_cap(noise=)`, additive, default
  unchanged). Hair paint: own clean `p_hair` (no fine strand streaks, broad sheen, mild edge/root shade); MICRO
  'mane' -> new lib recipe 'strands_uv_soft' via KINDS (additive `MICRO["mane_soft"]`). Hair palette lifted a touch.
- Face: cranium/mid/lower masses with k 0.045 blends, one tapered V jaw chain (5 pts, k 0.036), zygomatic arch +
  one cheek pad, crisper chin; eyes r 14.5 -> 15.5 mm, aperture 12x32 -> ~15x35 mm (upper lid +7 mm, lower -8 mm),
  bigger cornea bulge, iris_deg 36; lips thinner/shaped (lip 0.9, mouth_w 1.0). LO head: h_lo 3.6 -> 3.0 mm, head
  tris 7000 -> 9000.
- FOUND: the neck-carve ellipsoid (r 0.11/0.13 around the head centre, smooth-sub k 0.012, applied BEFORE the face
  masses) printed a faint ridge outline brow -> nose side -> mouth corner -> chin on every build (visible as pale
  lines on the r4 textured face, and in every clay preview incl. the r2 one in git). r5 enlarges it past the whole
  head (0.15/0.17/0.165) so its boundary never meets the face masses.
- Clay previews: progress/shots/hero-seraphine/c1/p0 (r4 baseline face), p1 (r5 hair + face v1), p2 (face v2).
  NOTE the face clay preview always shows eyes as small beads in sockets (lid shell = skin clay) -- judge eyes on
  the textured GLB only.
- [ckpt r5-1] ROOT CAUSE of the ridge outline found with a standalone numpy ray-march of the head SDF
  (progress/tmp/c1_face_diag.py, runs on Blender's bundled python with a stubbed bpy -- no Blender slot; 33 s per
  view; `skip=a:b` / `grow=i:amt` to bisect ops): NOT the neck carve. sdf.Op evaluates each op only inside
  prim box +-(2k+0.012); the cranium ellipsoid is a k=0 add, so its front box face (world y -0.070) cuts through the
  face depth band and later k=0.045 blends see a jump in the accumulated distance there -> a constant-depth contour
  on the skin (brow centre / nose / lips / chin in front of the plane, cheeks behind). Fix: grow that op's box by
  0.06 (build script, no lib change). Verified: outline gone (progress/tmp/c1_diag_cmpG.png). Lib-wide fix (margin
  aware of later blends) left for a pipeline pass -- it would touch every builder.
- First release attempt killed at UV stage (own pid): body_tris stayed 15600 with head 9000 -> body only 6600 tris.
  Now --body-tris 17600 (head 9000 + body 8600 as before). Release#8 -> progress/tmp/c1_sera_rel2.log

- [ckpt r5-2] Ray probe through the eye aperture found a 0.2-0.4 mm skin membrane ~10 mm in front of the eyeball (mid-face mass front at -0.093 covers the eyes; the socket carve only reached -0.087). Socket carve -> y -0.086, half-depth 11 mm: aperture rays now clean (min d 2.4 mm before the eye). Release#8 killed at UV (own pid), release#9 -> progress/tmp/c1_sera_rel3.log
- [ckpt r5-3] Release#9 DONE 362 s (CUDA bake 122 s), 29660 tris (body 17600 incl. head 9000, hair 6794), validate OK,
  stretch QA bad 0 all poses, geom QA body_lo 1 component / 0 boundary / 0 non-manifold, skinCheck stretched 0 on
  15 clips (idle..air_slam). Shots progress/shots/hero-seraphine/c1/rel (v_face, v_face34, v_profile, v_34, v_back,
  ingame, poses, skincheck; RTX 5070, 0 page/console errors). Face: eyes large + clear (green iris, lids, lash),
  ridge outline gone, no red streak, V jaw; hair: smooth glossy clump masses, part groove, braid root, chunky side
  locks; in-game stage-1 silhouette reads. Remaining at close-up: dark groove under the lower lip (reads as a frown),
  chin a touch narrow/pointed -> r5b: mentolabial groove 2 mm/k 8 -> 1.1 mm/k 4.5, chin r_x 16.5 -> 21 mm and 3 mm
  higher, jaw chain tip wider. Standalone diag OK (progress/tmp/c1_diag_r5b.png). Release#10 -> progress/tmp/c1_sera_rel4.log
  NOTE: the pale rim along hair/jaw silhouettes in the showcase stills is the showcase rim light (present in r4 too).
- [ckpt r5-4 DONE] Release#10 (r5b) DONE 413 s, 29660 tris, validate OK, stretch bad 0, skinCheck stretched 0 on 15
  clips. Final shots progress/shots/hero-seraphine/c1/rel2 (v_face, v_face34, v_profile, v_34 + grey.png, v_back,
  ingame, poses, skincheck; 0 page/console errors, RTX 5070). Close-up: chin wider, no under-lip groove, large clear
  eyes, clean cheek/jaw planes; greyscale: skin > hair > teal armour > dark leather still separate. Moveset clip
  progress/shots/anim-movesets/c1-rel2-ms-seraphine (clipcheck freeze/spike/flash/blank 0). Status -> critic.
  Next if re-iterated: hair front hairline overhang (clump tips form a small wedge over the circlet), side locks
  could be swept back more; showcase rim light outlines hair silhouettes (tools/viewer, not the asset).

## Wave C1 r6 (board r5 FAIL 5.67: glossy rigid helmet hair, thin flaps w/ white edges, V neck cords, flat profile)
- Iteration loop WITHOUT a Blender slot: `progress/tmp/c1r2/diag.py` (Blender's bundled python, stubbed bpy) ray-marches
  head + neck + the real `hair_sculpts()` output from any yaw (`YAW=35 ... diag.py out.png`, ~90 s a view, hair tinted).
  Baseline (r5 design) progress/tmp/c1r2/base_y35.png reproduces every board complaint, so the loop is trustworthy.
- Neck: core RoundCone 0.052/0.036 -> 0.054/0.044 (k 0.03 -> 0.034), sternocleidomastoids r 7.5 -> 5.5 mm, k 0.022 ->
  0.03, origin moved down/in behind the jaw angle (H ±0.040, 0.026, -0.098), plus a submandibular fill ellipsoid
  (H 0,-0.016,-0.118 r 46/44/24 mm, k 0.04) so jaw underside -> throat is one soft plane. Nose tip +4 mm, bridge +2 mm,
  chin +2 mm forward (Argon's flat-profile note).
- Hair: CAP 36 clumps 74-100 x 19-25 mm at a fixed 0.3 clearance -> 56 ROUNDER clumps 56-78 x 22-28 mm at a jittered
  0.06-0.3 clearance (lib `groom_swept(clearance=(lo,hi))`, additive), root_thick 0.72 / root_frac 0.06 (full thickness
  right behind the circlet -- thin roots left a bare band of smooth cap), k_mass 0.008; roots reach lower at the sides
  and nape (el_min -7/-30 deg) and closer round the ear (exclusion 26 deg -> 13 deg half-width). Scalp cap: ear cut-outs
  34 -> 26 mm centred on the ear, hairline/ear blends k 0.006/0.008 -> 0.014/0.012 (lib `scalp_cap(k_edge, k_exclude)`,
  additive) = a rolled hairline instead of a 9 mm cliff above a bald band. The r5 face-framing side locks (the
  "thin flaps") are gone. NEW: 11 strand-group grooves (flow lines hairline -> tie, r 4.5 mm, 3.2 mm lift, k 3 mm)
  carved into the outer hair surface next to the side part, so the mass reads as a dozen combed-back locks.
  Paint: roughness 0.5 -> 0.66 (range 0.5-0.85), sheen band wider/softer, per-clump value jitter 12 -> 10 %;
  MICRO for 'mane' -> new lib recipe 'mane_clean' = none (the 8-strand sine ribbing read as a swim cap and its
  per-vertex lock-u jumps printed the dotted noise).
- Previews: progress/tmp/c1r2/new1_y35.png (30 fat clumps: floating sausages, bare cap -> rejected), new2_y35.png
  (56 clumps, still one smooth shell -> grooves added), new3_* = current design.
- [ckpt r6 DONE] Iterations (standalone previews progress/tmp/c1r2/new*_y35.png): v1 30 fat clumps = floating
  sausages; v2 56 fused = still one shell; v3 grooves = vinyl scratches; v5/v6 = 88 distinct lock tubes 36-52 x
  19-25 mm, k_mass 0.0035, root_thick 0.62 on the k_edge-rolled cap -> reads as swept-back locks with real valleys.
  Release#11 (`--hair-tris 9000`) DONE 474 s: 31860 tris (hair 8994), stretch QA bad 0, geom QA hair/body 1 component
  0 non-manifold. Final shots progress/shots/hero-seraphine/c1/rel3/{face_0,face_35,face_90,full_35,full_180,ingame,
  poses2} + ingame_head_2x.png (RTX 5070, 0 page/console errors). Face 35: one smooth neck column, soft jaw->throat,
  matte rounded locks, hairline rolls into the temple, no white rim lines on hair or pauldron; profile: locks sweep
  over the ear into the tie, nape tucked, no dots. Known: face/neck now read fuller/heavier than r5 (neck ~jaw width);
  profile nose still modest; a soft shelf where the gathered mass ends above the nape; braid root cuff a bit stark.
  Weapon GLBs were also rebuilt by the release (same matte painter as the standalone sabre build).

## Wave C1 r7 (cleanup; board r6 FAIL 5.75: puffy jowly face/neck regression, white cut-paper rims in close-ups)
- Face/neck regression ROOT CAUSE (standalone previews progress/tmp/c1r3/r6_y*.png vs r7a/r7c, numeric skin-width
  profile progress/tmp/c1r3/widths.mjs): NOT the cheeks (r6 never touched them; cheek rows identical) — the r6
  sternocleidomastoid tops sat at jaw-angle height (H ±0.040, 0.026, -0.098) with a k 30 mm blend = a jowl bulge each
  side of the chin, plus the 46 x 44 x 24 mm submandibular fill (k 40) and the 54/44 mm neck core (k 34) = the neck as
  wide as the jaw. r7a (core 52/38 k 30 + fill shrunk to a thin 26 x 28 x 9 mm under-chin pad k 24) only slimmed the
  neck rows; r7c additionally buries the cord tops lower in the core (H ±0.030, 0.030, -0.114, k 22) -> jaw-to-chin
  rows -5..-30 %, neck rows -20..-45 %, cheek rows unchanged. r6 nose/bridge/chin forward and the embedded cords kept.
- White rim/fringe outlines ROOT CAUSE: not alpha/mips (one opaque material, no alpha). It is the actor
  "character look" pixel-width silhouette edge (src/render/characterLook.js `kedge`, 2.5 px wide at ANY distance, +1.2 x
  rim colour with a 35 % shadow-side floor): on the showcase face camera (1.3 m) it outlined every form — hair edges,
  circlet, pauldron and strap borders — on Brann and Gorrim too (rimcheck/brann_before, gorrim_before). Fix at the
  source: the edge now fades with camera distance (new uniform `kRimNear`, preset `character.edgeNear/edgeFar`,
  defaults 1.5 -> 4.0 m; game camera ~13 m and showcase full ~5 m unchanged, cam=close ~35 %). Logged in
  docs/CHANGELOG_SHARED.md. Before/after: progress/shots/hero-seraphine/c1/rel4/rimcheck/{sera_after_r6glb,brann_after,
  gamecam_after_head_3x}.png (game-distance edge still present). CRLF restored on both render files (diff 13 + 2 lines).
- Hair (cheap part only): braid tie moved INSIDE the gathered mass (6 mm off the cap instead of 14) and the braid's body
  clearance ramps in over its first 6 cm -> root + top cuff emerge from the hair instead of a ring on the cap rim
  (preview progress/tmp/c1r3/r7b_y150.png). The side-mass "bright perimeter rim" was the shader edge above. Locks as r6.
- Release#12 (`--hair-tris 9000`, 390 s): 31860 tris, stretch QA bad 0 all 7 poses, geom QA body/hair 1 component /
  0 boundary / 0 non-manifold, skinCheck stretched 0 on 15 clips, 0 page/console errors (RTX 5070). Shots
  progress/shots/hero-seraphine/c1/rel4/{face_0,face_35,face_90,full_35,full_180,ingame,poses,skincheck} +
  ingame_head_2x.png + r5_vs_r7_faces.png (rel2 r5 left, rel4 r7 right). Face 0: tapered jaw, neck narrower than the
  jaw, no sub-chin bulge, no outlines; 35: smooth jaw -> throat; 90: neck a separate column, forward chin/nose.
- KNOWN: validate-glb FAILS the triangle budget (31860 > 30000) — inherited from r6's `--hair-tris 9000` (r5 was 29660
  with 6800); one release build allowed this round, so not rebuilt. Fix = `--hair-tris 7100` (-> 29966) in the next
  build (C2 head/hair pass). Hair in profile still one smooth shell (C2 scope).

## Wave C2 r1 (triangle budget, done by Heroes & Animation in the pre-commit fix round)
- ONE release build via tools/blender-run.mjs: `-P blender/build_hero_seraphine.py -- --hair-tris 7100` (log
  blender/out/seraphine_c2r1_release.log, 5 min on CUDA). `node tools/validate-glb.mjs public/assets/models/hero_seraphine.glb`
  → 29960 tris (max 30000), 3 × 2048 webp, 24244/24244 verts weighted, 42 joints, height 1.790 m: ALL OK. The script also
  re-exported weapon_dawn / weapon_dusk (2010 tris each, geometry unchanged). In-game still at 2.6 m (stage 1,
  progress/shots/anim-movesets/c2r1/rim-drama/face_2.5_on.png + face_2.5_head.png): the hair cap and braid are one
  continuous shell, no holes; the previous GLB is kept at progress/tmp/c2r1/hero_seraphine_r7_backup.glb.

## Wave C2 r1 — head + hair rebuild (iter 8; board r6 FAIL 5.75: moulded-clay face, swim-cap hair, neck cords)
- References used: docs/refs/c2/heroes/seraphine_head.png (face/hair target) and seraphine_full.png (outfit read; its
  heeled boots ignored). Approach chosen (justification): the "moulded clay" read came from the DESIGN of the SDF
  (every form a wide-k ellipsoid blend: no planes, no lid/lip/jaw edges, a pin nose), not from meshing — a hand-coded
  polygon base mesh would reproduce the same forms with worse topology and no artist to retopo it, and the hi->lo
  normal bake keeps 1 mm edges at the 3 mm game mesh. So the head is still an SDF but built as a PLANAR BLOCK-IN
  (`sera_head`, rewritten): cranium with flattened temples, forehead / mid-face / lower-face planes, a tapered jaw
  chain with a tight blend (real chin-to-ear edge), zygomatic arches + a shallow plane change below, firm forward
  chin, a long straight projecting nose (tip 12 mm further forward than r7), big almond eyes (eye_r 16 mm, ~17 x 37
  mm aperture) with a thick upper lid plate + crease and a thin lower rim at k ~1 mm, natural lips with a crisp
  vermilion line, painted brows peaking at two thirds, a slim ONE-column neck (no sternocleidomastoid cords at all,
  no larynx) + a suprasternal fill. War paint = ONE red-ochre stripe across both cheekbones and the nose bridge
  (dry-brushed edges via fbm in a Func paint prim); the C1 eye-socket ember mask and the claw scars are gone.
- Hair (different technique, own file only): the groom_swept fused cap is gone. `hair_design` now places ~23
  DESIGNED lock masses (LOCKS_LOW: 12 entries mirrored, roots on a ring from under the circlet (el 25) round the
  sides to the nape; LOCKS_UP: 4 mirrored big clumps riding 5 mm higher over the crown/sides), each `_lock_path`:
  slerp from its root direction to a low gather (az 180, el -22) riding scalp_radius + a bump that peaks at the
  crown/back (sleek at the hairline), with its own lateral S bow; widths alternate 30-54 mm so neighbours shingle;
  clump_sculpt k_mass 1.5 mm (valleys stay), root_thick 0.55 / root_frac 0.10 (roots dive under the circlet). Two
  ROUND temple tendrils per side (7.8 x 5.2 mm and 6.2 x 4.6 mm, S-curved, skin-hugging) frame the face — round
  tubes, not the r5 flat flaps. Braid chunkier (r 30 -> 16 mm, period 82 mm, lobe amplitude 0.6) rooted in a gather
  sphere (r 27 mm) under the leather wrap. Circlet: flat 2.2 x 4 mm band + an 8-ray sun disc with a dome (no garnet).
  Hair paint `p_hair`: per-lock value AND roughness (0.57-0.67) variation, low-amplitude strand streaks continuous
  along each lock, a narrower Kajiya sheen broken by the streaks, shaded roots / edges / valleys.
- Iteration loop (no Blender slot): progress/tmp/c2r1/diag.py = C1's numpy ray-marcher + paint channels + eye/iris
  colouring (~2-3 min a view, 3-4 views in parallel). Previews: base_y* (r7), h1_y* (head v1, no hair), v2..v5_y*
  (head + hair v2..v5). v2 -> v5 fixed: stripe height, pinched nose root (wider dorsum walls, nasojugal fill), gaunt
  cheek crease (hollow k 30 mm, jaw k 25 mm), pointed chin (21 mm wide, 2 mm forward), muzzle 1.5 mm back, angry
  brows, too much front hair volume (bump peaks at t 0.58), parallel-sausage profile (side/back roots raised, gather
  lowered to el -22 so every lock sweeps DOWN-back), mohawk centre lock (upper layer has no centre lock), string-thin
  tendrils (chunkier + S-wave), lower lid raised (open_dn 7.0 mm) so the iris is not ringed by sclera.
- Budget plan: --head-tris 9900 --body-tris 18500 --hair-tris 6100 (hands 2 x 1150, kilt 3000 -> <= 30000); the
  face cannot be protected from the final whole-mesh decimate (regions decimate first, then the global pass), so the
  head simply gets more of the body budget and the hair (fewer, bigger locks) less.
- [ckpt c2r1-1] fast build #1 queued (both slots held by Enemy Art); r7 GLB + textures backed up in
  progress/tmp/c2r1/backup_r7/. Capture plan: progress/tmp/c2r1/caps.sh (face 0/35/90, close 35, full 35/180,
  stage-1 in-game, select screen) + panel.mjs (reference thirds vs our face crops).
- [ckpt c2r1-2] fast build #1 (148 s, 29836 tris, stretch bad 0, validate ALL OK; shots
  progress/shots/hero-seraphine/c2/fast1/{face_0,face_35,face_90,close_35,full_35,full_180,ingame,select}, 0 errors,
  RTX 5070). The textured game render exposed what the clay loop hid: (1) a ring crease every lock segment — the
  lib clump_sculpt tubes are hard-min Chains (k 0) and my bowed paths bend ~10 deg per joint; (2) round 22-26 mm
  locks in two layers = a sausage pile under the game key light; (3) the circlet floats off the temples (band rides
  the thick side hair); (4) the stripe baked dark brown (128,20,18 on skin), the lips dull; (5) the cheek hollow +
  deep sockets read gaunt under the harsh key; (6) mouth small/pursed, chin pointed again after decimation.
  v6: own `lock_sculpt` (Chain k 4 mm per tube = ring-free; hi detail = 3 fused sub-strands per lock for strand
  grooves in the normal bake, lo = one flat tube), ONE shingled layer of flat wide locks 44-56 x 16-18 mm (+ 4 crown
  locks 4 mm higher), smaller bulge, circlet dips 4 deg over the temples, cheek hollow removed, sockets 1 mm
  shallower, lash thinner, mouth 4 mm wider (lips + paint), chin 24 mm, stripe (176,54,38) dry-brushed (p_skin:
  horizontal thin-paint streaks + worn mask), lips (176,84,76). In-game 3/4 scenario progress/tmp/c2r1/ingame_face.mjs
  (drama cam yaw; first run framed her back — yaw sign flipped, warm 3500 so the stage card is gone).
- [ckpt c2r1-3] fast build #2 (144 s, 29856 tris, bad 0, validate OK; shots progress/shots/hero-seraphine/c2/fast2/*,
  in-game 3/4 ingame_face/{close_cam,close_34,face_34,face_front}). Rings gone, but the hi sub-strand grooves bake
  as ribbed noise, the 4 crown locks still pile at the front, and the pipeline's AO-in-albedo (0.75/0.45) turns every
  concavity into a dark smudge (cheek hollow line, philtrum, nostrils, mouth corners) = gaunt under the game key.
  v7: smooth single-tube locks, k_mass 2 mm (hard shingle creases ARE the strand read), no crown layer, temple hair
  pads under the circlet (the lib cap's hairline plane leaves the temples bare = the floating-band gap), fuller
  convex cheek pad (22 mm) + smaller cheekbone, shallower philtrum / nostrils / corner pits, lips (166,66,62), stripe
  (170,46,30) at 0.78-1.0, warmer auburn, composite AO tint 0.60/0.35.
- [ckpt c2r1-4] fast build #3 (v7; 152 s, 29856 tris, bad 0, validate OK; progress/shots/hero-seraphine/c2/fast3/* +
  ref_vs_ours.png = reference thirds over our face_0/35/90 crops). Hair smoother and the AO smudges lighter, but
  (a) smin chains BULGE k/4 at every joint (polynomial smin of two cones sharing an endpoint = a 0.75 mm ring per
  segment -> the ribbed-croissant read); (b) vs the reference our lower face is ~5 mm too long (mouth far from the
  nose, tall chin), the mouth too narrow (41 vs ~55 mm), brows blocky, the band sits on the brows with no forehead
  showing, hair volume too tight. v8/v9: mouth up 4 mm + chin/jaw ends up 4 mm, mouth 56 mm wide with fuller lips
  (lower lip then trimmed), eye_r 16.6 mm, brows thinner + 2 mm higher, circlet el 32 (mid-forehead) with lock
  roots at el 29-34 behind it + scalp cap front_z 0.078, bulge 9-13 mm peaking at t 0.47, skin warmer tan
  (226,152,112); lock chains back to HARD min with 56 segments (~2 deg per joint, no bulge), centre lock bulge 4 mm
  (no crest over the sun disc).
- [ckpt c2r1-5] fast builds #4 (v8/v9) and #5 (v10): #4's wide flat locks with an early bulge baked as a smooth cap
  with two front "horns" (progress/shots/hero-seraphine/c2/fast4/ref_vs_ours.png); #5 went back to #1's ROUND clump
  geometry (40-46 x 23-26 mm, 12 mirrored lower locks + a 3-pair crown layer 8 mm up) with every fix since: dense
  hard-min chains (no rings), roots buried behind the raised circlet, alternating +6 mm lifts (shingle steps), bulge
  peaking at the back -- fast5/ref_vs_ours.png: distinct shingled clumps in all three views, circlet seated over the
  hair, braid chunky; face proportions now match the reference (short upper lip, 56 mm mouth, forehead showing).
  Remaining at close-up: baked AO still darkens the upper lip / jaw line a little. v11 (release): lip paint covers the
  whole upper lip, composite AO tint 0.50/0.30, jaw blend 30 mm, cheek pad 21 x 14 x 23 mm, stripe (178,50,34) at
  0.85-1.0. ONE release build: `--no-weapon --head-tris 9900 --body-tris 18500 --hair-tris 6100`
  (blender/out/seraphine_c2r1_release.log).
- [ckpt c2r1-6 DONE] RELEASE build (799 s on CUDA, both slots contended): 29840 tris (body 18500 incl. head 9900,
  hands 2 x 1150, kilt 2966, hair 6074), 3 x 2048 webp, stretch QA bad 0 on all 7 poses, atlas coverage 40.6 %,
  `node tools/validate-glb.mjs public/assets/models/hero_seraphine.glb` ALL OK (height 1.790 m). Evidence (RTX 5070,
  0 page/console errors on all 12 captures): progress/shots/hero-seraphine/c2/rel/{face_0,face_35,face_90,close_35,
  full_35,full_180,ingame,select}/shot.png, in-game 3/4 close-ups rel/ingame_face/{close_cam,close_34,face_34,
  face_front}.png (+ *_head.png crops), reference panel rel/ref_vs_ours.png (reference thirds over our crops; for
  these notes -- the board does not see the reference unless the orchestrator adds it).
- What the release shows vs r7: hair = ~27 distinct shingled clump masses sweeping diagonally into a low gather
  and a chunky 3-strand braid (no shell, no rings, no white rims), two round tendrils per temple, a sun-disc circlet
  seated mid-forehead over the hair; face = planar block-in with a real jaw edge, projecting straight nose, big
  lidded eyes, 56 mm mouth with a crisp lip line, slim one-column neck, cheekbone stripe; in-game (stage 1 game cam
  and the 9.2 m close cam) she reads as a copper-haired blade-dancer with a readable braid.
- KNOWN (close-up only): the baked AO still darkens the upper lip / philtrum into a faint "moustache" shadow and the
  brows + lash paint give a stern read at yaw 0; the lock roots behind the circlet still show as a row of rounded
  ends in face_0; the band spans a small gap at the temples; hair colour bakes a touch pink-brown under the game
  grade (palette already pushed to 130/40/10). Not in scope this round: alpha hair cards (the game has no
  alpha-tested skinned material yet; sculpted round tendrils were used instead), the full-body outfit pass
  (seraphine_full.png: bodice shape, sash tails, wrapped flat boots -- unchanged from r7).
- Next if re-iterated: bake the lips/philtrum with their own AO mask (or paint the upper lip 1 mm higher and
  lighten the lip-line AO), soften the brow paint 15 %, bury the front lock roots under a thin swept "fringe" band
  behind the circlet, outfit pass against seraphine_full.png, and hair cards once the runtime has an alpha-test
  character material.

## Wave C2 r2 (base-mesh head) — iter 9; orchestrator r8 review: bead eyes, moustache AO, blocky jaw, turban of sausage clumps
- Decision (orchestrator): six rounds of SDF-primitive faces hit their ceiling -> the head now starts from a professional
  CC0 base mesh. Source: Blender Foundation **Human Base Meshes bundle v1.4.1** (CC0 1.0), downloaded from
  https://www.blender.org/download/demo-files/ (direct file
  https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip, 50 643 039 bytes)
  into ~/kca-assets/human-base-meshes/ (NOT in the repo; see docs/ASSET_SOURCES.md). The .blend is only ever opened
  with --factory-startup, auto-run of scripts disabled, and ONLY the mesh datablock `GEO-body_female_realistic` is
  appended (no objects / materials / node groups / text).
- Pipeline (new file blender/seraphine_basemesh.py; blender/lib/npview.py = a tiny numpy mesh viewer):
  `export` (inside Blender) appends the female realistic body, evaluates Catmull-Clark level 2 (61 k head+neck verts
  after the cut) and writes ~/kca-assets/human-base-meshes/export/GEO-body_female_realistic.npz with the sculpt face
  sets; `fit` (numpy + scipy, scratch venv ~/kca-assets/venv, NO Blender slot, ~1 s) keeps the head + neck (z > 1.335
  in base coords), scales it 0.92 into Seraphine's head frame (eye centres on the old SDF head's eye line), finds
  landmarks from the face sets (eye-socket spheres, ears, nose tip, chin, lip line, mouth width) and deforms it with
  smooth proportional moves toward docs/refs/c2/heroes/seraphine_head.png: eyes + lids scaled 1.24 about their centres,
  outer canthi up 2 mm, zygomatics out 5 mm, chin forward / down 2.5 mm, gonial angles in 3 mm, alae 0.93, lips fuller,
  neck xy 0.90 below the chin, brow ridge back 1 mm. Then a signed-distance GRID (cKDTree nearest surface samples +
  exact point-triangle distance in a narrow band, sign from the interpolated vertex normal, inside / outside labels
  cleaned by connected components -> the base mesh's inner mouth bag is filled) is written to
  blender/out/seraphine_head_sdf_<mm>.npz (1.2 mm 21 MB / 0.8 mm 70 MB; the build regenerates it when missing).
  `GridPrim` in build_hero_seraphine.py samples it trilinearly as an ordinary SDF primitive (outside the box the value
  grows with the distance to the box), cut by a half-space at NECK_CUT z 1.525 and unioned (k 10 mm) into the SDF body:
  the base neck is hidden inside the slim one-column SDF neck below the weld, the SDF neck is hidden inside the base
  neck above it -> no seam. Eyeballs = separate sclera spheres (r from the fitted socket) + cornea bulge, material
  'eye' (p_eye: white sclera, amber-brown iris (150,94,38) -- the r8 green is gone -- dark pupil, roughness 0.07 =
  catch-light from the game key; NEW additive `lid_shadow` x-param in lib shaders.p_eye, default 0, darkens the upper
  part of the ball under the lid). Lash / brow / lip / blush / stripe paints are placed from the fitted landmarks.
  The rest of the body, hands, kilt, rig, weights and animations are the r1 ones (same budget flags).
- Hair (own file, different design): r1's 27 round clumps converging on one nape point = the "turban". r2: ten wide
  lock masses per side (LOCKS) + three crown locks that SWEEP BACK from the hairline: front locks over the crown,
  side / nape locks diagonally down-back, every lock ending tucked under a FRENCH PLAIT that runs down the centre-back
  of the scalp (seraphine_hair_back.png) and continues as the thick free three-strand braid; strand grooves in the hi
  bake source come from `StrandChain` (shallow 0.45 mm grooves along each lock, period 5 mm) instead of r1's fused
  sub-strands; dense hard-min chains (no joint rings); two round temple tendrils per side; sun-disc circlet on the hair.
- [ckpt c2r2-1] fast build #1 (previous agent, 130 s, 29850 tris, stretch bad 0, validate ALL OK; shots
  progress/shots/hero-seraphine/c2/r2fast1/*, ref_vs_ours.png, in-game ingame_face/*): the FACE is a real human
  face next to the reference (lidded almond eyes, straight nose, natural lips, firm chin, slim neck, no moustache
  shadow, no blocky jaw) -- the base-mesh approach works. Remaining: (1) iris still green (palette), eyes a touch
  small and lashless / staring; (2) brows arched + high; (3) a black line along the mouth closure (the base mesh's
  deep lip slit bakes as cavity AO); (4) hair = a mushroom helmet (22 mm locks + 12 mm bulge + 9 mm cap = 45 mm of
  hair over the skull) with the side locks running horizontally to the plait = pumpkin rings in profile, the plait
  buried between them; (5) temple pads read as striped discs stuck on the temples; (6) the tendrils hung across the
  eye in profile.
- v3 (this agent): eye_scale 1.24 (+6 %), amber iris, heavier upper lash, lid_shadow 0.55; brows flatter / thinner /
  3 mm lower; lip slit filled by a morphological closing (grey dilation - r, only the shortfall beyond the lattice
  error, only in a box round the mouth: 12 k cells, max 1.1 mm at 0.8 mm) -> fast builds now use the 0.8 mm grid too;
  cheek_out 5 mm, jaw_in 3 mm, chin down 2.5 mm (narrower lower face); hair: cap 6 mm, locks 14-17 mm thick, bulge
  halved, lift 6 mm, shingle steps 3 mm, k_mass 1.0 mm (sharper valleys), root_thick 0.45, side / nape lock targets
  10-16 deg lower on the plait line (diagonal sweep), plait starts at el 55 behind the crown riding 0.45 r, temple pads
  smaller and 10 mm higher / 14 mm further back, tendrils 25 mm further back (beside the cheekbone / in front of the
  ear). numpy previews progress/tmp/c2r2/diag/v4_*.png (hair volume now hugs the skull, plait reads on the back).
- [ckpt c2r2-2] fast build #2 (v3; 111 s, 29792 tris, stretch bad 0, validate ALL OK, 0 page / console errors, RTX
  5070 on all 10 captures; progress/shots/hero-seraphine/c2/r2fast2/* + ref_vs_ours.png): amber lidded eyes, flatter
  brows, no moustache, the hair hugs the skull. Still: a dark line along the mouth closure (the 1.6 mm fill was too
  shallow), a ribbed band of bare scalp cap between the side locks and the ear in profile (lock roots too high), the
  plait a thin rope on a smooth ball from behind, tendrils thin. v4 (release): lip_close 2.4 mm (18 k cells, max 1.9
  mm), side / nape lock roots 5-6 deg lower (cover the cap to the ear line), French plait r 26 mm / period 75 mm (the
  dominant form on the back), tendrils 9.0 x 6.2 mm; HEAD_MM 0.8 for every build + preview. numpy check
  progress/tmp/c2r2/diag/v5_y35.png / v5_y90.png.
- [ckpt c2r2-3 RELEASE] ONE release build (v4; `--no-weapon --head-tris 9900 --body-tris 18500 --hair-tris 6100`,
  blender/out/seraphine_c2r2_release.log, 368 s on CUDA after a ~10 min slot wait): 29816 tris (body 18462 incl. head
  9900, hands 2 x 1150, kilt 2966, hair 6088), 3 x 2048 textures, atlas coverage 41.2 %, stretch QA bad 0 on all 7
  poses, `node tools/validate-glb.mjs public/assets/models/hero_seraphine.glb` ALL OK (height 1.771 m -- the fitted
  crown sits 19 mm lower than the r1 SDF cranium; DESIGN says 1.76). Rig, weights, sockets and every animation clip
  are untouched (same lib skinning). The fast-build-#2 GLB is kept at progress/tmp/c2r2/hero_seraphine_fast2_backup.glb,
  the r1 release at progress/tmp/c2r1/backup_r7/ (r7) -- r1's own release GLB was overwritten by the previous agent's
  fast build #1 and is only in git (HEAD).
- Release read (progress/shots/hero-seraphine/c2/r2rel/ref_vs_ours.png = reference thirds over our face_0/35/90
  crops): next to the reference the face is finally a FACE -- big lidded almond eyes with white sclera / amber iris /
  dark pupil, a flat natural brow, straight nose with modelled alae, natural lips without the upper-lip shadow or the
  black closure line, defined cheekbones, firm chin, slim neck; the hair is a compact swept-back mass of wide locks
  with a readable French plait on the crown / back and the thick braid, circlet seated on the hair, two tendrils beside
  each cheek. KNOWN (close-up): a thin bare band of the scalp cap (hair material on the body) still shows above the ear
  in strict profile; the StrandChain grooves bake as fine horizontal ribbing on the locks at 2.6 m; the lower face is a
  touch wide / soft compared with the reference's longer jaw; tendrils are thin dark tubes under the game key.
- Next if re-iterated: lower the az 90-122 lock roots another 5 deg or paint the cap under them as a smooth dark base
  (no strand streaks); groove amplitude 0.45 -> 0.25 mm; jaw_in 4 mm + chin_down 4 mm in the fit; alpha-tested hair
  cards for the tendrils once characterLook has an alphaTest path; the outfit pass against seraphine_full.png.
- Evidence (all 10 release captures on the RTX 5070, 0 page / console errors; progress/tmp/c2r2/caps.sh r2rel):
  progress/shots/hero-seraphine/c2/r2rel/{face_0,face_35,face_90,face_180,close_35,full_35,full_180,ingame,select}/
  shot.png, in-game 3/4 close-ups r2rel/ingame_face/{close_cam,close_34,face_34,face_front}.png (+ *_head.png crops),
  reference panel r2rel/ref_vs_ours.png. Scratch (ignored): progress/tmp/c2r2/ (fit / diag / patch scripts, fast-build
  backups, numpy previews). All own processes exited (Blender + capture chains); no server started; no commit.

## Wave C2 r3 (iter 10) — hair CARDS over a dark under-mass; sun-disc circlet; face appeal (board r9 FAIL 6.0: segmented shell hair)
- Board C2 r9 (Sol 6.5 / Muse 6.17 / Opus 5.5): the base-mesh face is credited by every seat; the unanimous gap is the
  sculpted-solid hair (slab seams, dark gaps, low-res stripe bump, flat ribbon tendrils, swim-cap profile), the circlet
  (a wire + bead), the parted mouth / exposed irises and the throat crease. Refs used: seraphine_head.png,
  seraphine_hair_back.png, seraphine_face_expression.png and the NEW seraphine_hair_circlet.png (tapered locks with a
  wispy hairline, plait + braid, rayed sun-disc circlet).
- APPROACH CHANGE (hair): alpha-tested HAIR CARDS. New file blender/seraphine_hair_cards.py:
  * `make_atlas` (pure numpy, no Blender slot, 3 s): a 1024 x 1024 strand atlas of 8 strips (4 dense lock strips with
    a solid body to ~62 % and tapered split tips, 2 medium strips with ragged edges, 2 wispy strips of 11 thick
    strands) -> public/assets/textures/seraphine_hair_{albedo (RGBA: alpha = strand coverage), normal (from the
    strand height field), orm}.png; per-strand value variation, roots in shadow, a painted sheen band a third of
    the way down, warmer tips, colour dilated under zero alpha (mip bleed). Strand widths 1.8-4.8 px so the
    strips survive alpha test (cutoff 0.4) + mips at the game camera.
  * `design_cards` (numpy, rides the body + under-mass field): layer A = one dense card per designed lock (same roots /
    flow as the under-mass locks, 1.05 x lock width, 1.6 mm above the under-mass), layer B = a half-offset shingle of
    narrower medium cards 3.6-4.6 mm up, 62-82 % length (tapered tips end mid-crown), 26 hairline wisps from a
    hairline ring 5 deg below the old lock roots (roots on the forehead / temple skin, flowing back over the band),
    4 temple tendrils = thin wispy cards resting 1.6 mm ON the cheek skin (projected on the body field), 10 nape
    cards behind the ears down to the gather. `card_mesh`: 3 verts across (1.2 mm cup), UVs into the atlas strips
    (root at v = 1), SCALP normals (the under-mass gradient) as custom normals so the cards shade as one volume.
  * `build_card_object` (bpy): a SECOND skinned mesh `hero_seraphine_hair` (100 % head), `card_material`: Principled
    with albedo alpha -> Math GREATER_THAN 0.4 -> Alpha (the 5.2 glTF exporter writes alphaMode MASK / alphaCutoff
    0.4 from that pattern), double sided; `patch_glb` forces the same in the GLB JSON after export (safety net).
    The game: GLTFLoader -> MeshStandardMaterial alphaTest 0.4, characterLook patches it like any lit material;
    Renderer leaves alpha-tested casters to three's per-material depth clone (alpha-tested shadows); the depth
    pre-pass skips it. No runtime file touched.
  * Under-mass: the designed locks stay but 0.8 x thickness, 0.6 x bulge, k_mass 6 mm (no hard valleys), no
    StrandChain grooves, painted dark + matte in p_hair (ids < n_lock via extra n_lock: rgb x 0.52, rough + 0.12), so
    every gap between cards reads as shadow. The sculpted tube tendrils are gone (cards). Braid / French plait
    unchanged and still vivid.
- Sun-disc circlet: 15 mm disc + 12 tapering rays to 21.5 / 26.5 mm + a 9 mm dome on the band centre, gold beads on
  the band at +-7 ring samples (reference seraphine_hair_circlet.png).
- Face (seraphine_basemesh.py PARAMS; the 0.8 mm grid was refitted -> blender/out/seraphine_head_sdf_0.8.npz, r2 grid
  kept at progress/tmp/c2r3/head_sdf_0.8_r2_backup.npz): eye_scale 1.24 -> 1.20, NEW lid_drop 2.0 mm (upper lid
  margin moved down over the iris, front of the eye only), NEW sulcus_fill 1.0 mm (the crease under the lower lip
  that baked as a dark slit), lip_close 2.4 -> 3.4 mm (lips together), jaw_in 3 -> 4 mm, chin_down 2.5 -> 3 mm,
  brow_soft 1 -> 2 mm; iris_deg 38 -> 41, lid_shadow 0.55 -> 0.72. Neck: weld k 10 -> 16 mm, suprasternal fill
  40 x 22 x 34 mm at k 40 mm (throat crease / collarbone dip).
- Perf baseline BEFORE (r9 GLB; progress/tmp/c2r3/perf_before/summary.md): S1 combat seraphine ≈1650 Ti 6.03 ms
  (est 0.63 ms, 131 calls, 706 k tris).
- Slot-free iteration: progress/tmp/c2r3/diag.py = the r2 numpy ray-marcher + the cards rasterised with the ATLAS
  alpha / albedo (depth-tested against the march) -> progress/tmp/c2r3/diag/v1_* (flat card colours: wreath-like
  hairline, crossing layer-B flows, cards too wide) and v2_* (regularised shingle, hairline lowered, nape ring):
  reads as swept strand hair with a visible plait from the back.
- [ckpt c2r3-1] fast build #1 (242 s, 29710 tris incl. 2512 card tris / 86 cards, validate ALL OK, 6 webp textures,
  0 page / console errors on every capture incl. stage 1 and the two-mesh GLB): the card material exported as MASK
  0.4 double-sided and alpha-tests in the game; BUT the under-mass baked as a bald pink dome: the card mesh was in
  the scene during the bake and the hair_lo bake rays hit the cards' default material. Fixed: the card object is
  created AFTER the bake. Also: card albedo too pale under the game grade (card base 156/56/16 -> 126/40/9), dense
  strip lateral fade 10 -> 16 px, lid_drop 1.3 -> 2.0 mm (lids barely moved), neck weld softened.
- [ckpt c2r3-2] fast build #2 (173 s, 29990 tris: under-mass 3494 + 97 cards 2792; validate OK, 0 errors on all 10
  captures; progress/shots/hero-seraphine/c2/r3fast2/* + crops/hair_r9_vs_r10.png, face_r9_vs_r10_front.png): the
  under-mass bakes dark now, the mouth is closed (no slit), the jaw/throat softer. BUT the cards rendered as PALE
  WHITE-BLUE "paper flakes" and the sun disc was hidden under the hairline wisps. Diagnosed in the LIVE renderer with
  a material-override scenario (progress/tmp/c2r3/matvar.mjs, panels progress/tmp/c2r3/matvar/panel*.png): the
  embedded webp albedo matches the source (dark copper), black albedo / no rim / metalness 0 / normalScale 0 /
  envMapIntensity 0 all keep the white flakes, roughness 10 removes them -> it is SPECULAR: the thin cards sit at
  grazing angles everywhere and Schlick Fresnel turns a glossy (ORM G ~0.58) dielectric into a mirror of the cool
  fill. Fixes: atlas roughness 0.90-0.98 (the sheen is painted), KHR_materials_specular specularFactor 0.12 written
  by patch_glb (three -> MeshPhysicalMaterial.specularIntensity = F90 cap; verified live: isMeshPhysicalMaterial,
  specularIntensity 0.3 on the test patch, 0 errors), sheen band 0.42 -> 0.26, torn lateral strip edges (24 px +
  row noise), an interleaved A' shingle (narrower cards between the A roots, 0.62-0.74 x width; A 0.92 x), hairline
  wisps at |az| < 26 deg start above the band (el >= 44) so the medallion shows, lid_drop 2.0 -> 2.8 mm (+ 1.7 mm
  forward so the lid stays off the ball), iris 43 deg, lid_shadow 0.80, --hair-tris 3300 for budget margin.
  Side finding (not shipped-relevant): removing a texture map from the card material at runtime (needsUpdate) makes
  the card mesh disappear in the showcase; needsUpdate alone, colour / roughness / metalness / normalScale uniforms
  are fine; no console warning. The game never changes the maps (hit flash = emissive uniform).

## Wave C2 r3 (iter 10) — r13 RESUME after the 23 Oct overload: specular verified, medallion as geometry, under-mass sheen
- Resumed from commit 129f918 (fast build #2 GLB in the tree, the written-but-unbuilt fixes, the release that never ran:
  its wrapper timed out after 21 400 s waiting behind the two hung enemy releases). Machine restarted; captures now run
  two at a time (progress/tmp/c2r3/caps_pairs.sh), one Blender at a time.
- [ckpt c2r3-3] fast build #3 (211 s; the queued fixes: atlas roughness 0.90-0.98, KHR_materials_specular 0.12, torn
  edges, A' shingle, wisps above the band, lid_drop 2.8 mm; progress/shots/hero-seraphine/c2/r3fast3): the mass of
  white flakes is GONE, lips closed, 0 errors on 6 captures — but (a) 30622 tris (A' = +26 cards) > budget, (b) the sun
  disc was STILL a bead, (c) a few smooth pale-LAVENDER patches stayed at the crown silhouette, (d) card roots on the
  forehead skin read as cut paper.
- Live probes on #3 (progress/tmp/c2r3/matvar3/panel_a..e.png; VAR=specI0 / rough10 / env0 / norim / single / bodyrough /
  bodyhide): the lavender survives specularIntensity 0, roughness 1 and envMapIntensity 0 on the CARD material, vanishes
  with roughness 1 on the BODY material and is absent with the body hidden -> it was the UNDER-MASS (M_hero_seraphine,
  p_hair rough ~0.74): a broad cool grazing-angle Fresnel sheen on the smooth dome. The predecessor's "roughness 10
  removes them" probe touched only the card material, so #2's white flakes (cards) and this (under-mass) were two
  different things. Fix: p_hair under-mass rough -> 0.96, value 0.52 -> 0.42 (gaps read as shadow). The rim-0 probe
  showed a second contributor on the far-side cards: the hero look's rim (kcaRimK) on cards that are edge-on everywhere
  -> pale tan backs. Fix: per-material rim scale (below).
- SUN DISC as GEOMETRY: the SDF disc (15 mm, 3 mm proud) + 12 rays (0.6-2.2 mm) + dome never survived the 2.4 mm
  polygonisation + 3300-tri decimation of hair_lo (only the 9 mm dome did = "a bead"). circlet() now only stores the
  medallion frame (ring_cache["medallion"]); seraphine_hair_cards.medallion_geom builds it in the CARD mesh: a slightly
  convex hammered disc (r 13 mm, centre +1.7 mm) + 16 alternating 17 / 12 mm pointed rays (base 4 mm), every vertex
  ray-cast from the head centre against body + under-mass (band included) and lifted by elevation: 3.0 mm over the
  forehead skin, 0.8 mm resting ON the band, 6.0 mm above the hair cards over the under-mass (smooth blends). 97 verts,
  80 tris. Gold = a metallic patch in the card atlas (bottom 12.5 % of the two wispy strips: albedo 236/190/98 with 26
  hammered dents, ORM occ 1 / rough 0.34 / METAL 1; KHR specular F90 = 1 for metal, so the 0.12 cap does not dull it);
  wispy strands end by 0.84 and the wispy card UVs stop at v 0.835 (fast build #5 leaked gold flecks onto the tendril /
  wisp tips). Reference: docs/refs/c2/heroes/seraphine_hair_circlet.png (flat hammered disc, ~16 rays, mostly on skin).
- Hairline: wispy strands grow in from nothing over the first 16 % (root taper) and the dense / medium backing + strands
  fade in over ~5 % with a ragged edge; hairline cards use wispy strips only (a medium strip's solid backing on skin was
  the cut edge). Sample counts trimmed for the budget: A 10 -> 8, A' 9 -> 8, B 8 -> 7, hairline / nape 7 -> 6.
- Rim: src/render/characterLook.js (ADDITIVE, 3 lines, logged in docs/CHANGELOG_SHARED.md): material.userData
  .kcaRimScale (from glTF material extras via GLTFLoader) scales that material's rim; patch_glb writes extras
  {kcaRimScale: 0.3} on M_hero_seraphine_hair. No other material carries the key.
- Pitfall (fast build #4): shaders.mix(array, scalar, t) broadcasts to an n x n matrix (58 GiB) -> write a + (b - a) * t.
- [ckpt c2r3-4] fast build #5 (241 s, 29726 tris = 26602 + 3124 cards incl. medallion; validate OK): lavender gone,
  rays visible, gold flecks on tendrils (fixed). fast build #6 (224 s, same counts; progress/shots/hero-seraphine/c2/
  r3fast6 + crops/fast5_vs_fast6.png): clean — rayed gold sun on the band at face / close cams, no pale flakes, closed
  lips, hairline soft, 0 errors on 6 captures. Build args for the release: --head-tris 9900 --body-tris 18200
  --hair-tris 3200 (budget margin 274 tris).
- [ckpt c2r3-5] ONE RELEASE (398 s, 22:37; blender/out/seraphine_c2r3_release.log): public/assets/models/hero_seraphine.glb
  4.2 MB, 29750 tris (body 18162 / hands 2 x 1150 / kilt 2966 / under-mass 3198 / cards + medallion 3124), validate ALL
  OK, stretch bad 0, card material MASK 0.4 double-sided + KHR specular 0.12 + extras kcaRimScale 0.3. Captures (two at a
  time, all RTX 5070, 0 page / console errors): progress/shots/hero-seraphine/c2/r3rel/{face_0,face_35,face_90,
  face_180,close_35,full_35,full_180,ingame,select,ingame_face,stage_idle,stage_attack,spin_face} + crops/
  {review_heads,review_game,face34_head_2x,front_head_2x,profile_head_2x,select_seraphine_2x,hair_r9_vs_r10,
  face_r9_vs_r10_front}.png. Clips: stage_idle (bot) freeze 0 / flash 0 / blank 0, 2 spikes = the bot's own attack
  frames; stage_attack (L-L-H) 7 spikes = hits + shake; spin_face (face cam, 60 frames, head turning) spike 0 / flash 0
  / blank 0, 1 duplicated frame — the hair cards do not pop or flicker.
- PERF (S1 combat, seraphine, 12 x 2 GPU samples): the r9 baseline in these notes (6.03 ms ≈1650 Ti) was measured before
  the stage-1 r14 / enemy / VFX releases, so the raw after (0.75 ms est = 7.18 ms ≈1650 Ti, 143 calls, 984 k tris) is not
  attributable. Like-for-like under today's world (progress/tmp/c2r3/perf_r9now vs perf_r10now, r9 GLB swapped in for
  one run and restored, back to back): r9 0.72 ms est (6.89 ms ≈1650 Ti, 141 calls) vs r10 0.74 ms est (7.09 ms, 143
  calls, od 2.34 both, 0 new programs) -> the second skinned mesh + its alpha-tested shadow clone cost ~0.02 ms est
  (≈0.2 ms on the 1650 Ti, 2 draw calls). Within noise; cheap.
- Remaining / next: a few flat pale card plates still show at the top-back silhouette in profile (back faces at
  grazing angles); the hairline on the far temple can still show one or two card roots; the medallion is flat gold
  (no painted highlight) at the select camera. Ideas: per-card backface darkening (vertex colour -> kEdgeDark), a 2nd
  wisp pass at the temples, a brighter kcaMetalTint on the card material for the gold patch.

## Wave C2 r4 (iter 11) — outer-surface hair fit, true-angle evidence (Astra, standing in for Fable)
- Read round14/common, item brief, shared rules, three r10 seats and refs. Actual yaw90/yaw180 evidence confirms a more serious coverage problem than the mislabeled r10 pack: most crown/back is exposed cap.
- [checkpoint 1] Root causes in source: scalp_ray traced OUT from the head centre and stopped at the first air gap before disconnected outer locks; card_mesh only fitted centre points and left card edges in tangent planes; the cap on the BODY uses material `hair`, so the earlier `mane` under-mass darkening never touched it. Fix: inward outermost ray, all-vertex radial fitting, longer/full-length interleaved cards with tapered widths, lower/broader painted sheen, local dark matte scalp painter. Explicit 6 mm wide / 2 mm thick band joins enlarged sun disc in the same hair mesh/material (no new draw).
- Budget plan: fewer secondary short cards, 17800 body / 9900 face region / 2600 under-mass; verify exported total before release. Fast1 queued via wrapper, no resource bypass. No shared blender/lib or render edit. Baseline S1 combat 12 clean samples: 7.09 ms ≈1650 Ti, 143 calls, 984k tris, 0 new programs (progress/tmp/c2r4/seraphine/perf_initial).
- [checkpoint 2] Fast1 (351 s, 29996 tris, validate ALL OK, 0 bad stretch tris) confirms diagnosis: true yaw90/180 now have continuous strand coverage across the previously bald cap. Remaining pale patches at roots / between locks are exposed support facets; fast2 recesses only the hidden LO support 3 mm after bake, overlaps A' roots 6 deg further forward, gives roots/tips more clearance. The card projection and gold geometry ray queries are now batched (same geometry, less Python overhead). First band obscured the sun-disc centre: disc now sits above its actual 8 mm outer surface. Gold opts into existing kcaMetalTint / kcaMetalEnv; no shader edit.
- Fast1 head/select reports: RTX5070, no errors/GPU events/striped frames; tools/scenarios/seraphine_head_views.mjs records actual body yaw and matrix for 0/35/90/180 plus 2x crops. Captures progress/shots/hero-seraphine/c2/r4fast1. Updated final crop box includes crown after the raised idle. Select pose now clears the face by leaning Dawn outward; idle has a 2 s weight shift, narrower feet, raised hips, bent arms (attack guard/timing unchanged).
- Face fast2 uses refitted cached 0.8 mm head SDF: alar-rim smoothing 1.2 mm, lower lip projection -0.2 mm / upper +1.2 mm, chin forward 3.5 mm, sulcus fill 1.8 mm; softer lower lash and narrower brows; war-paint soft edge 1→3.2 mm / strength .9→.78. Head cache now checks authored params so old NPZ cannot silently override future fits. Fast1 used the prior cached face (refit finished while it was building).
- [checkpoint 3] Fast2 (222 s after batched ray queries; 29698 tris) + true-angle captures still shows several pale wedges at the temple/top-back and a strong nasal rim under studio light. Not calling those solved: running a live material isolation (body hidden / cards hidden / body normals off / card specular and rim off) to distinguish remaining support exposure from shading. Stage face read improved and sun-disc centre is now visible; release not started yet.
- [checkpoint 4] Material probe (progress/tmp/c2r4/seraphine/probe, yaw0/90/180): the temple wedge remains when BODY is hidden, does not change with hair specular0, darkens with card rim0 → card normal/rim discontinuity, not support alone. The upper-back seam opens when body hidden → real coverage gap. Body normalScale0 removes the nose-ring and oversized lip shading → baked normal relief. Final fast3: smooth radial scalp normals on projected cards, rim .30→.08, four continuous upper/back bridge cards, explicit bevel + true surface normals on gold disc; landmark/UV-rasterised normal strength only around nose (35%) and lips (60%). Body budget 17400 preserves face region9900 and pays for cards/bevel. No shared shader/material-count change. All probe reports RTX5070/0 errors.
- [checkpoint 5] Fast3 195 s / 29706 tris, validate ALL OK; nose outline reduced and crown seam covered. Actual gold bevel now shades as metal. Final temple wedge isolated to topology: GLB audit found 15 triangles with geometric normals opposed to their vertex normals (one exactly at temple x=-.0822,y=1.6655,z=-.0213); curved concave quads had been oriented BEFORE exporter triangulation. Builder now triangulates before orientation, with unchanged triangle count; direct index correction of fast3 gives a cheap live preview. ONE release started to private output (17400 body incl.9900 head / 2500 support; now also parser defaults). Remaining close-up limitation: coarse original braid surface and some visible lock overlaps; no claim of board PASS.
- Winding preview verified in-game at true yaw90 (r4fast3/winding90/shot.png): temple wedge gone; corrected GLB audit 0 inward triangles. build_card_object now asserts this after triangle orientation and records inward_triangles in the build report. Release remains queued at the memory gate (no STALL, not bypassed). Budget-safe defaults and explicit --out now reproduce the submitted recipe.
- Final bake recipe also gives the hidden BODY scalp cap the existing mane_clean micro-normal recipe; its default `hair` recipe still printed a ribbed nape band despite matte colour. No shared lib change. Memory gate still waiting while Viper finishes its release tiers.
- [checkpoint 6] ONE RELEASE completed 450 s (peak6.6GB, no swap/stall), promoted after validation: 29688 tris = body17322 + hands2300 + kilt2966 + support/braid2500 + cards/gold4600; 116 cards/geometry groups, 0 inward triangles in report AND independent GLB index audit, all seven stretch poses bad0. 4.19MB, 2048 body atlas +1024 hair atlas, same2meshes/6textures/rig. SHA256 e0d0a67ce40b5270798ca62b94adc2f3ec8e86e7b5902407e6ff57610a946f1e. Release validation/report copied into progress/shots/hero-seraphine/c2/r4rel. No Blender left running.
- Final perf fixture: public/_bench/seraphine-r10-ab vs seraphine-r11-ab, identical production JS and world/weapon/VFX asset snapshot (459 files, SHA manifest saved in r4rel/perf_manifest.json); only root seraphine.glb differs. Assets rebased by PRIVATE Vite transform and served through perfbench's existing disk route on5190. No shared source edits or public old/new swaps. S1/S5 combat/boss, 2P Brann+Seraphine,12 GPU samples, allocation sampling omitted (asset/idle work).
- [checkpoint 7] Final evidence complete: r4rel/heads (all4true yaws+2x+matrix proof), select/seraphine_2x.png, ingame still, ingame_face, stage_attack, turn, crops/r10_vs_r11.png. All7 canonical reports RTX5070/0page+console errors/0GPUevents/0striped or black frames. The 2K bake removes the preview's tiny mouth-corner speck. Quiet idle in stage_idle_verified has BOTH body+hair checked at4phases (8checks, all0stretched); the engine's built-in probe only checks its first mesh (hair here), so the dedicated scenario selects each mesh synchronously and restores flags before rendering. Initial stage_idle is diagnostic only (hair-only check, incoming wave).
- Clips: quiet idle72frames = freeze0/spike0/flash0/blank0; real game bot fight90frames = freeze0/spike12/flash0/blank0 (reviewed attacks/hit-camera motion; four-hit exchange); true 0→180 turn61frames = freeze0/spike5/flash0/blank0 (reviewed Dawn crossing the close camera at frames3,4,7,8,9, not hair pops). Decoded spike frames/panels + review.json in r4rel/clip_review. No observed card flicker; the foreground sword partially occludes the face during the early turn, so fixed true-angle shots remain the primary coverage evidence.
- Perf first snapshot hit an OLD shared CutIn.show null snapshot error in BOTH S5boss variants; invalid for final performance. hero-weapons had already fixed the live source with an active guard; no magic edit from me. Refreshed BOTH private production+world snapshots; manifest still459 identical files except Seraphine GLB. Current-source16sample run has no errors, all GPU cells<12ms, but a common S1boss vfx_debris#fade program transition in both (FYI posted to owners); S5 uncertainty broad → focused24sample repeat2 running before final handoff. No overall CPU/allocation/program gate PASS claimed.
- [FINAL — critic11] Canonical pack: progress/shots/hero-seraphine/c2/r4rel/pack.json. Release hash unchanged after all captures. Refreshed16sample A/B: S1combat8.04→8.04ms≈1650Ti (ratio1.004[.995,1.011]), S1boss8.71→8.81 (1.006[1,1.011]); calls169/155 unchanged, -124scene tris (62fewer hero tris × scene/shadow), common1new VFX debris program in BOTH S1boss variants. S5 initially noisy; focused24sample ×2repeat: combat aggregate11.01→11.01 (ratios .999/.996); boss10.25→10.34 (ratios1.010/.999, latter CI[.995,1.006]), calls153/118 unchanged and0newprograms. All GPU cells<12ms; no consistent S5 increase or speedup claimed. CPU maxima remain>50ms in combat (shared-machine load; no overall CPU gate), allocation not sampled. Full raw samples/CIs in perf_final and perf_s5_repeat; old errored perf remains diagnostic only.
- Remaining craft limits, visible rather than hidden in the pack: the original sculpted French/free braid is smoother/coarser than the card locks and catches pale grazing highlights; broad lock overlaps still show at the closest2x views. No board PASS/score claimed. Next if iterated: braid surface/material continuity and smaller remaining lock-edge transitions, then expression/paint refinement against the same refs. Existing references were sufficient; no new ref request.
- Ownership: only Seraphine builder/head/card scripts, her bodyGLB/textures, idle/select keys in hero_seraphine.js, dedicated evidence scenarios, notes/progress. No shared renderer/lib/weapon/source edits, no new server, no git mutation by this builder. ONE completed release; every own Blender and capture finished. Final process audit follows.
- Final process audit: required ps/grep listing saved to progress/tmp/c2r4/seraphine/process_audit.txt; no owned capture/Blender/perf process remains. Progress set critic11 with release yaw35 + verified turn clip.

## Wave C2 r5 (iter 12)
- Read round15/common, item brief, shared rules, latest r11 notes/verdicts and all requested reference/evidence images. r11 failure reproduced in evidence: common radial normal field unifies locks into a cap; sculpted braid uses body material and has pale grazing edges; rectangular card roots and temple fragments remain. Snapshot of r11 GLB/source/textures in progress/tmp/c2r5/seraphine/before.
- Plan: explicit strand-UV braid/tie geometry sharing the existing hair mesh/material; per-lock cupped normals, stable strand-scaled texture/roughness and shifted sheen; remove short crown shingles and sparse temple wisps; fit bevelled band to hair. Retain triangulate-before-orient assertion, rig and 2mesh budget. No shared shader/lib changes planned.
- [checkpoint 1] Fast1 completed its bake/geometry QA (149s, peak2.5GB): body stretch bad0; 9348 hair triangles, 0 inward. New explicit braid was oversampled and total31054 correctly hit the new hard30000 assertion BEFORE export; no over-budget asset promoted. Fast2 resamples the braid at12mm arc length (8-sided sweeps), retaining the body head9900 region. Also more precise tapered vermilion paint + cheek curvature-tint suppression and slightly slimmer upper-arm/delt sculpt. Shared server restored by orchestrator; fresh r11 true-yaw comparison captured on current renderer.
- [checkpoint 2] Fast2 exports29758tris/2.73MB: validator ALL OK, independent GLB audit0 inward hair triangles, seven body poses bad0 and seven hair poses bad0. Same2meshes/6textures/42joints. Preview in public solely for visual checks. Select-only contrapposto keys coordinated with UI/weapons; W/WL goals, idle/combat keys and rigs unchanged. Captures queued via shared wrappers; no resource bypass.
- [checkpoint 3] Fast2 true-angle panel confirms visible braid weave and removal of pale braid seams, but angular turns, exposed support near temples, and partially buried band remain. Face isolation (progress/tmp/c2r5/seraphine/face_probe/panel.png) proves cheek blotch is the BODY NORMAL map: disabling actor/hair shadows or AO does not remove it; body normalScale0 does. Fast3 adds localized cheek/jaw normal relief90%, splits broad support lanes into smaller consistent locks with wider buried roots, increases braid axial samples, fits bevelled circlet against ACTUAL groom triangles including braid. Budget trades hidden support700/body14900 while retaining9900 head tris. Fast2 select capture clean; source select_stand contrapposto retained, no lighting/weapon edits.
- [checkpoint 4] Fast3 exports29452tris, validator ALL OK, body/hair bad0 and0inward triangles. Live views show cheek normal correction working and smoother braid turns, but the exposed BODY scalp still catches a pale rim between locks. A strand-material foundation is needed, not further dark body paint. Fast4 replaces the hidden decimated head-support component with opaque-UV strand underlays in the existing hair mesh (tail retained), keeping the budget. Circlet fit also excludes the sun disc (fast3 wrongly arched the band OVER its centre); a small clearance/max-neighbour envelope prevents band intersections. Gold-only atlas darkening + incised border is now in the authored recipe, previously verified with a diagnostic texture refresh of fast3.
- Select disappearance raised by parallel weapons builder did not reproduce in his follow-up or my independent title→select probe: all3heroes present, ready+stand+250/500ms all world matrices and boneMatrices finite, all Seraphine meshes/blades visible;0errors/GPUevents. No pose fix applied; source/cause of that one transient capture remains unproven. UI subsequently announced camera/grade changes, so final select evidence must use fresh bounds.
- [checkpoint 5] Fast4 passes29784tris, body+hair bad0, independent inward0; two meshes/6textures/42joints and ALL rest joint transforms exactly match r11. Four-angle preview now covers the pale scalp gaps with matte strand material; French/free braid has clear interlace and no pale seams; fitted band no longer crosses sun-disc centre. Visible close-up limit remains broad lock overlap transitions. Existing-uniform gold comparison picked env.85/tint[.8,.12,.12,.15] for a darker graded disc. ONE release started via wrapper to private output; no further geometry edits planned. Required final stills/clips and immutable performance A/B follow.
- ONErelease began after normal FIFO queue (~5min); default learned peak7.2GB, no bypass. Prepared A/B was not yet measured; refreshed both source/world snapshot now to include latest shared renderer/spell fixes before freezing the final targets. No source/asset swaps during measurements will be used.
- [checkpoint 6] ONErelease complete459s/peak6.5GB, atomically promoted after validation:29770tris/4.01MB = body14828 +hands2300 +kilt2966 +tail152 +groom9524. Six embedded textures (2048body/1024hair),2meshes/42joints; ALL joint rest transforms exactly r11, validatorALL OK, seven body and seven hair pose checks bad0, independent hair winding0. SHA2567091e463214773b2a4cb061a663b170d4e8ba4f0e1dc5804616963116d44ca07. Readiness posted to weapons/UI immediately. Blender exited; final capture/perf jobs only from here.
- [checkpoint 7 — release face repair] 2K head review found bright triangular mouth-slit flecks (worse than1K). GLB audit:68mouth faces, no degenerate mouth triangles, albedo has0bright-neutral texels; body normal map has reverse-facing tangent Z down to9/255. CPU repair reflects Z only on132mouth texels, and builder face_normal_relief now enforces the same outward-hemisphere guard before export. NO second Blender bake. Proof: only bufferView18 (seraphine_normal) differs; every geometry/index/weight/UV buffer and all scene/rig/material/accessor metadata identical. Revalidated ALL OK/0inward. New SHA236ea43c4b3a1b0baae140c1f12355bb83486c97bde8e9941d34a175881fb444. First head/idle captures moved to release_before_normal_repair; interrupted first perf (exit143) retained as diagnostic, never mutated its frozen targets. New immutable candidate seraphine-r12-final-normals shares463files with r11 baseline; final exact-asset perf restarted. Final visual verification pending.
- Repair review correction: reflecting132reverse-Z texels did NOT remove the visible mouth flecks; this candidate is diagnostic, not accepted. It also expands the lossless body-normal image (GLB8.25MB vs4.01). Stopped its incomplete perf run (no final performance claim), retaining target/outputs. Isolating baked normals vs the actor Fresnel rim and low-mesh mouth geometry before the next repair. No second Blender bake.
- [checkpoint 8 — mouth root cause] The 132-normal-texel repair and CPU projection onto r11's stronger lip-closing field both failed visual review; neither is accepted. Raycasts at the flecks prove the mouth is open to deep inner-head skin (some rays hit~8cm behind lips), while front lip normals average against opposing cavity-wall normals. Pixel material is skin (not hair/gold, not collapsed UVs). Added local post-export finisher: split/smooth35outer lip triangles independently of reverse walls, blend matte relief in mouth UVs, darken29inner triangles, and add a48triangle rigid-head oral backstop inside the SAME body mesh/material. First comparison removes white flecks but had a hard relief boundary; second variant uses spatially feathered normal/roughness masks. It validates29818tris/3.886MB; all original vertex positions and weights retained,131cloned/new vertices. Final visual check is waiting on the standard capture memory gate. No second Blender bake and no renderer/shader/lib changes.
- Checkpoint8 correction: isolated outer-lip normal splitting removes flecks but produces visible polygon shading seams, so BOTH split-normal variants are rejected. Current public remains the original7091release. Private comparison queued under the new capture/Blender GPU gate: (a)48tri backstop only, (b)backstop+matte interior with original normals, (c)continuous vertex-normal correction across UV duplicates (no split-face boundaries). Rejected normal-map evidence moved out of r5rel into progress/tmp/c2r5/seraphine/rejected_normal_evidence. No own Blender running; no bypass or killed waiting capture.
- [checkpoint 9 — accepted final mouth finish] Split-normal, dark interior-triangle grading and continuous-normal+dark-grade variants rejected on rendered front/35° views (polygon seams / black corner cuts). Accepted the conservative continuous field + feathered normal relief/roughness and48tri backstop, preserving original albedo. Tiny corner flecks are REDUCED, NOT solved; the lower lip topology still needs a future sculpt/retopology pass. `blender/seraphine_mouth_finish.py` is called by the main builder after GLB export, same material/mesh/texture count.92local normals/tangents changed; all original positions/UVs/weights/indices exact;26new vertices rigid-head. Independent proof in r5rel/mouth_finish_proof.json, source reproduces inspected bytes exactly. New triangles inward0, groom inward0, validatorALL OK, rig rest transforms EXACT r11. ONE Blender release remains the459s run; all mouth experiments CPU only.
- Final accepted GLB SHA2568aad77f6781a9fbc2d9847f9f1f04c54dc83c29541ca245a4234073257f9c630,29818tris/3.922MB. Verified0/35/90/180 +61frame turn in r5rel/heads, identity recorded before route; builder-generated bytes atomically promoted after capture. r11_vs_r12 panel shows clear interlaced braid, gold tie, covered scalp and softer cheek; remaining wide overlap/cut edges on crown/side locks, neck/clavicle normal faceting, tiny mouth-corner flecks are explicit close-up limitations. No claim of boardPASS.
- Final A/B rebuilt from a FRESH source/world snapshot after concurrent art changes, new immutable directories seraphine-r11-final-world / seraphine-r12-final-mouth. Earlier interrupted isolated/normal-repair runs are diagnostics only; never overwrote measured targets. Main runtime/assets identical except root seraphine.glb; S1/S5 combat/cast/boss,16GPU samples,2PBrann+Seraphine, no allocation sampling for this asset-only change.
- [checkpoint 10 — final evidence / validation] r5rel/pack.json complete: verifiedtrue0/35/90/1802x +r11comparison,61frame turn; stage1face/drama views and72frame quiet idle;90frame actual bot combat (light1/2/3 +death_stab); real title→select stand and bothREADY with dynamic2x crops. All4reports RTX5070,0page/console/GPUerrors,235readbacks0striped/black. Both body+hair pass8runtime skin checks,stretched0. Select body/blades matrices+boneMatrices finite, sourceglb, currentUI35°FOV. AllMP4clipchecked: heads0freeze/5spikes/0flash/0blank (Dawn crosses close lens, reviewedflagpanel); idle all0; attack0freeze/11spikes/0flash/0blank (EVERYflag has actorHitstop>0, reviewedlight-chain/death-stab impacts). No deformation pop observed.
- FINAL PERF (463identical frozen runtime/world files, only GLBdiff; 12rows×16clean samples; all0errors/0newprograms): ≈1650Ti candidate/base S1combat8.71/8.62,cast8.14/8.24,boss8.24/8.24; S5combat10.34/10.34,cast10.06/10.06,boss10.44/10.44ms. All6ratio95%CIs include1 (S1combat1.006[.995,1.008]; S5cast1.002[.998,1.011]); no significant GPU regression, max10.44<12ms. S1 world baseline is now8.62, not the older8.04historical value. Candidate CPUmax57.1raw/53.3norm exceeds50; baseline normmax363.8. No globalCPU/perfPASS claim. Fresh source/world snapshot and all926paired frozen-file hashes verified after run.
- Final limitation/next board focus: broad crown/side lock overlap boundaries still read as cut shapes close up; neck/clavicle normals still facet; tiny lip-corner flecks remain despite conservative finish. A subsequent targeted lip topology rebuild and lock boundary refinement are preferable to more isolated normal splitting. French/free braid and gold tie now match strand colour/roughness without the r11 pale slits; golden disc keeps shaded metal response. No new reference request; used all3provided Seraphine refs.
- All owned captures/perf/Blender exited; mandatory process audit saved r5rel/process_audit.txt and no Seraphine job remains. No server/display/git mutation; no subagents. Source/asset SHA manifest checked with0drift. Hand-off to critic12.

## Wave C2 r6 (iter 13) — Claude Opus 5.5 (takes over from GPT-6 Astra / Fable)
Board r12 6.17 FAIL; brief order: lower face → hair lock edges → circlet → neck/clavicle. Snapshot of the r12 sources + GLB
+ head grid in progress/tmp/c2r6/seraphine/before/. Scratch/evidence tools in progress/tmp/c2r6/seraphine/.
- [checkpoint 1 — root cause of the face] The shipped r12 face was ~270 triangles (head box 648; audit_r12.png). The
  builder decimated the head region to 9900 but then ran ONE whole-mesh decimate 759k -> 14.9k tris, which cut the
  head again by ~15x. Every board complaint about the lower face (wedge jaw, skewed chin, "flat pale band" mouth,
  corner flecks) follows from that plus an asymmetric polygonize lattice (mirror error 4 mm mean, 11 mm p95).
  Fix in build_hero_seraphine.py: per-region budgets that survive (rest / neck+clavicles / scalp / non-face catch-all
  / face LAST, closing decimate ~no-op), x-symmetric polygonize box. Face 268 -> 2899 tris, mirror error 0.002 mm.
  Paid by hands 1150->1000, kilt 3000->2600, body rest ~11.9k->9.7k (body_lo 15600 total; GLB 29819 <= 30000).
  Fast builds now also mesh at 3.0 mm (the face is what fast previews are for).
- Head fit (seraphine_basemesh.py, numpy only): symmetric SDF lattice + field mirror average (sym), chin projection
  (pog_fwd 5.8 mm: chin was 8.4 mm behind the lower lip, now ~4.8), fuller lower lip, upper vermilion border ridge,
  mouth 5% narrower, jaw_in 4 -> 2.5 mm. mouth_seal: the CC0 head has a deep oral bag behind the lips; the r12
  lip-closing sealed it with a ~1.6 mm membrane that the 3 mm game mesh re-opened (fast1: inward cavity triangles
  3-14 mm behind the lip front = the corner flecks). The enclosed bag (360k cells) is now solid; fast2 audit: every
  lip-line ray hits the front, no cavity triangles. The r12 mouth patch (seraphine_mouth_finish.py) is now opt-in
  (--mouth-finish), not needed.
- Lip paint fitted to the sculpt: the r12 vermilion was 53 mm wide vs a 43 mm crease (5 mm past each corner = the
  pasted band); now MOUTH_HALF_W 21.5 mm, tapered corners, cupid's bow, + a thin "mouthline" channel; lips satin
  (+0.10 roughness), muted rose. face_normal_relief scaled per feature (nose .5 / lips .25 / cheeks+jaw 1.0).
- Neck (fix 4) via a numpy SDF probe (sdf_probe.py / sdf_slice.py, bpy stubbed, no Blender slot): the slim column
  leans back, so the throat sat ~70 mm behind the chest top between two Brann-sized SCM tubes (13.5 mm) ending on
  the upper chest = "pinched sternum crease / deep pits". Front neck volume (NECK_FRONT), SCM 8.5 mm, lib larynx
  removed, soft clavicle ridges (CLAVICLE). Slices show a smooth chin->throat->chest profile.
- Circlet (fix 3): band_geom fitted each ray to the OUTERMOST groom hit + 1.4/3.0 mm lift + rolling max; audit of
  fast2 (band_audit.py) showed the band 2-5 mm above the hair. Now one radius per ring station = 70th percentile of
  its groom hits, median clamp + smoothing, lift 0.5/1.9 mm.
- Hair atlas (fix 2): root/edge occlusion and root albedo shade that drew dark lines wherever locks overlap are much
  lighter; finer, lower-contrast backing streaks and shallower strand normals (wood grain); lock bodies end along a
  gentler line with a longer strand fade (sawtooth shelves).
- [checkpoint 2 — fast builds] fast1 (decimation + symmetry): face 2257 tris, mirror 0.002 mm, but cavity triangles at
  the lip corners -> mouth_seal. fast2: clean closed mouth, chin; lips colourless, 35-degree cheek blotch back (relief
  0.35 too low), band still 2-5 mm proud. fast3: neck fix, lip colour, per-feature relief, band refit: neck tubes/pit
  gone, cheeks clean, band seated. fast4 tried buccal cheek hollows (2 mm) -> dark cheek blotches in-game; reverted
  (cheek_hollow 0), kept jaw_in 3.2 mm. Nose relief back to 1.0 (0.5 printed a pale streak), ears added (0.7).
- [checkpoint 3 — release] ONE release (no weapon rebuild): 286 s, peak 6.0 GB. Post-export seraphine_mesh_clean.py
  (new, called by the builder; numpy, index buffer only) drops 5 mirror-plane "fin" triangles left by the symmetric
  decimate (10 open edges -> 0) and two sealed ear-canal bubbles inside the head (200 tris). Final GLB
  29616 tris / 4.01 MB, SHA256 49cf5afaff04c532795392a8fcb6ed45706e9b290a4d3a871d025dbfc72931c5, promoted to
  public/assets/models/hero_seraphine.glb. validate-glb ALL PASS (42 joints, 6 textures, weights OK); hair winding 0
  inward; body flipped_edges 0; stretch QA bad 0 in all 7 poses. Face 2680 tris (r12: 268), symmetric to 0.01 mm.
- Evidence (progress/shots/hero-seraphine/c2/r6rel): heads/ (verified true yaw 0/35/90/180, 2x), crops/head_views_2x.png,
  crops/r12_vs_r13.png, crops/mouth_chin_4x.png, crops/ingame_face_views.png, turn/ (61 frames, clipcheck spike 6 =
  sword crossing the lens, as r12), ingame/shot.png, stage_idle/ (clip 0 flags), stage_attack/ (spike 11 = hit
  impacts, same as r12 release), select/select_both_ready_2x.png. All captures RTX 5070, 0 page/console errors.
- Known limits / next: hair lock ends still show ragged alpha-cut edges at 90/180 (lighter than r12, no black slits);
  the band reads slightly proud at yaw 90 where side locks bulge; a faint rim-light line on the nose silhouette at yaw
  0 (renderer rim, present in r12); leggings flat (fix 5 not attempted); select pose unchanged (UI coordination).
- [checkpoint 4 — perf A/B, same session] perfbench --dist public/_bench/seraphine-r13-cand (hard-linked copy of the
  frozen r12 bench target, ONLY seraphine.glb swapped) vs public/_bench/seraphine-r12-final-mouth; stages 1,5 x
  combat/cast/boss, brann+seraphine, 16 GPU samples. cand/base ratio [95% CI]: S1 combat 0.992 [0.986,0.998], cast
  0.993 [0.986,1.002], boss 0.993 [0.988,0.998]; S5 combat 1.004 [0.992,1.013], cast 1.002 [0.999,1.009], boss 0.997
  [0.941,1.065]. ≈1650 Ti max 11.01 ms (S5 boss); S1 combat 8.62 (r12 base 8.71); draw calls identical; 0 new programs.
  Report: progress/shots/hero-seraphine/c2/r6rel/perf. Asset-only change -> no renderer/shader/VFX edits.
- Files: blender/build_hero_seraphine.py, blender/seraphine_basemesh.py, blender/seraphine_hair_cards.py,
  blender/seraphine_mesh_clean.py (new), public/assets/models/hero_seraphine.glb (+ the builder's texture PNGs in
  public/assets/textures). seraphine_mouth_finish.py unchanged (now opt-in). No shared lib/tool edits. Hand-off to critic.

## Wave C2 r7 (iter 14) — Claude Opus 5.5 (continues iter 13)
Board r13 6.67 FAIL; brief order: hair lock junctions -> mouth finish -> neck/shoulders -> leggings + select pose -> circlet/nose.
Snapshot of r13 sources/GLB/atlas in progress/tmp/c2r7/seraphine/before/; tools/scratch in progress/tmp/c2r7/seraphine/.
- [checkpoint 1 — hair diagnosis, no Blender] 3200x1800 true-yaw views + live debug textures swapped into the hair
  material (diag_heads.mjs: flat colour / UV-coded / zone-coded atlas, alpha kept) showed three causes: (a) the cards'
  1.2 mm "cup" bulge exceeded the 0.35-0.75 mm gaps between card layers, so lower cards (mostly the opaque underlays)
  poked through upper ones in polygon-shaped patches = "stacked strips / dark slots / sawtooth"; (b) the dense strip
  ended its solid body along a noisy line (+-4 % at a ~10 px period = rows of triangular teeth) and wavy strands crossed
  its side edges; (c) lock tips dipped to 45 % of their layer height where all locks converge on the plait, crossing the
  middles of neighbours (lower back rows at yaw 180).
- New preview loop without Blender: cardtest.py (numpy card layout, bpy stubbed) + splice_hair.py (replaces the hair
  primitive + hair atlas of an existing GLB; skin weights copied from the nearest old hair vertex; median 0.1 mm) +
  crosscheck.py (ray-casts the card mesh from the head centre; counts card pairs whose depth order swaps between
  neighbouring rays = intersections, by layer). 6 splice iterations took ~2 min each instead of a bake.
- Hair fixes (seraphine_hair_cards.py): `_strip_clumps` dense strips = 4-6 tapered strand GROUPS with smooth outlines
  (full width to 58-76 %, clean pointed taper, strands parallel to the group edges, a few fine strays), per-strand 1 px
  root fade (3 px comb blocks printed a "skyline" where side/back roots lie over other hair); strict layers
  LAYER underlay 1.5 / split 2.8, 4.1 / top 5.5 / bridge 6.9 mm, cup 1.2 -> 0.4 mm (0 on underlays), a 0.3 mm shingle
  step per card inside its layer (same-layer neighbours had cut through each other), no tip dip, nape cards 0.7 mm and
  on the clump strip; underlays + braid sample only the always-opaque rows (OPAQUE_V); roll .72 -> .45 (lower lock
  edges turned away from the key = dark trenches); every card rides ONE shared smoothed base radius r(az, el)
  (`_base_radius`, numpy blur, Blender has no scipy). Side lock re-seated: wispy strand group, root under the hairline
  locks, soft S path (TENDRILS). Scalp paint = the cards' backing colour. Crossing audit 5598 -> ~3.4k flips, the rest
  under the French plait / tie (hidden). Same 111 cards / 9528 tris / 0 inward.
- Circlet (fix 5): audit (bandaudit.py) showed the band 8-10 mm off the forehead skin at az 0-15 (fitted to the 80th
  percentile of the front locks whose roots start at the band line). Fit percentile now 5 at the front -> 80 from az 50.
- [checkpoint 2 — mouth / neck / legs, numpy SDF previews] sdf_probe.py renders the real body SDF incl. a private head
  refit (KCA_FIT) in ~80 s. r13 profile: lip line 3 mm behind the lower lip and 5 mm behind the upper (the upper
  vermilion faced down = the "dark smear"), sulcus 7.6 mm deep (the "shelf"). seraphine_basemesh.py new params:
  line_fwd 2.5 mm (junction forward), upper_evert 1.0 mm at mid-vermilion, Cupid's bow (bow 1.1 mm peaks + philtral
  columns + central dip), lower_full 1.8 -> 1.0 mm and narrower, sulcus fill 4 mm over 12 mm, pog_fwd 5.8 -> 8 mm,
  modiolus mounds + SDF corner smoothing (corner_soft). Lip paint .55 -> .62, mouthline .75 -> .65.
- Neck: neck_slim .90 -> .86, column 50/35 mm squash 1.05 -> 46/33 .96, front volume 44/40 -> 41/36 mm squash .88,
  clavicles 1.1 mm proud / softer blend; 94 -> 88 mm wide under the jaw. Warm albedo lift on the down-facing skin
  under the jaw (soft form shadow instead of a dark band).
- Leggings: thigh_wraps (two opposite helices of mid-brown leather straps per thigh, knee cop -> mid-thigh) and
  p_leather_dark override for z 0.47-0.98 only (quilted oxblood-brown leather with diamond stitch lines, lifted off the
  ground value); straps/cuffs elsewhere unchanged.
- Select pose: own select_stand clip only (src/anim/clips/hero_seraphine.js; coordination line posted): contrapposto,
  weight on the right leg, left knee relaxed forward/in on a raised heel, pelvisRoll -9 / roll 7, head tipped; blade
  goals/flats unchanged. No UI file touched.
- [checkpoint 3 — builds] fast1 136 s, fast2 165 s, ONE release 319 s (peak ~5.7 GB, no stall). Release
  29832 tris (body 15595 incl. face 2882 / neck 2667, hands 2000, kilt 2568, tail ~150, groom 9528) <= 30000;
  validate-glb OK (42 joints, weights OK); 0 inward hair triangles; stretch QA bad 0 in all 7 poses; mesh_clean 5 fins,
  0 bubbles. SHA256 e5acd6057310d07bd2e5b715b70ac81ecf995a0ad9151a6ce0ce1608be51e91c, promoted to
  public/assets/models/hero_seraphine.glb (4.0 MB).
- Evidence progress/shots/hero-seraphine/c2/r7rel: heads/ (verified true yaw 0/35/90/180), crops/head_views_2x.png,
  crops/mouth_chin_4x.png, crops/hair_junction_yaw90_4x.png + _yaw180_4x.png, crops/ingame_face_views.png,
  crops/r13_vs_r14.png + r13_vs_r14_mouth.png, turn/ (61 f, spike 5 = sword crossing the lens), ingame/shot.png,
  stage_idle/ (72 f, 0 flags) + mp4_sheet.png, stage_attack/ (90 f, spike 12 = hit impacts as r12/r13) + mp4_sheet.png,
  select/select_both_ready_2x.png. All captures RTX 5070, 0 page/console errors.
- [checkpoint 4 — perf A/B, same session] perfbench --dist public/_bench/seraphine-r14-cand (hard-linked copy of the
  frozen r13 target, ONLY root seraphine.glb swapped) vs public/_bench/seraphine-r13-cand; stages 1,5 x combat/cast/boss,
  brann+seraphine, 16 GPU samples. ≈1650 Ti cand/base: S1 combat 8.71/8.71 (1.001 [0.995,1.009]), cast 8.24/8.14
  (1.003 [0.987,1.017]), boss 8.14/8.24 (0.998); S5 combat 10.34/10.34 (1.001 [0.993,1.010]), cast 10.15/10.06
  (1.002 [0.994,1.008]), boss 10.53/10.44 (1.007 [1.002,1.013]). Max 10.53 < 12 ms; draw calls and scene tris
  identical; 0 new programs. Report progress/shots/hero-seraphine/c2/r7rel/perf. Asset + own clip only, no renderer edits.
- Known limits: a few stepped edges remain at the lower edge of the side hair above the ear and at the temple hairline
  (wisps over lock roots); the chin pad still reads as a distinct rounded form under a cast lip shadow at yaw 0; the faint
  renderer rim line on the nose at yaw 0 is unchanged (engine rim, not the asset); war-paint stripe unchanged.
- Files: blender/build_hero_seraphine.py, blender/seraphine_basemesh.py, blender/seraphine_hair_cards.py,
  src/anim/clips/hero_seraphine.js (select_stand only), public/assets/models/hero_seraphine.glb + the builder's
  texture PNGs, public/_bench/seraphine-r14-cand (perf target). No shared lib/tool/renderer edits, no git mutation.

## Wave C2 r8 (iter 15) — GPT-6.1 Sol high
- Read r16 rules, r14 verdicts and reference head/back/circlet. The broad band steps are structural: horizontal card tiers terminate above the ear and at the plait. Approach: one joined scalp surface with longitudinal UV/relief following a hairline-to-plait fan, sparse edge wisps, existing explicit braid/cuff. R14 source/GLB backed up in progress/tmp/c2r8/seraphine/before. UI untouched; own select clip coordinated.
- [checkpoint 1] New blender/seraphine_scalp_flow.py: two joined swept hemisphere patches (root boundary over hairline/ear/nape → centre plait), root-to-tip UVs into two opaque atlas regions, nine flow-aligned clump groups, fine longitudinal normal/albedo fibres. Existing braid/cuffs and hair material retained. Circlet now fits the outermost shell instead of percentile-clamping through it. CPU splice1 groom 9372 tris vs r14 9528 (before sparse edge wisps). First fast queued after lower-face CPU trials; no release yet.
- [checkpoint 2] First engine splice: stepped card seams gone but the scalp was too smooth; increased continuous clump relief/strand contrast and reduced fibre frequency for mip readability. The dark above-ear wedge was the BODY cap below the shell, not a card intersection: cap back hairline shortened and old temple pads removed. Original r14 spring-chain rest points independently recovered from its builder and frozen so this envelope change cannot move rig anchors. Final groom estimate 9520 tris (r14 9528). Lower face uses a broad smooth depth blend (lip/mentolabial/chin profile within ~0.3 mm, no isolated pad); rejected projected and sparse fairing trials. Lighter tan quilted leggings, tapered brush stripe, stronger select-only counter-tilt. Fast Blender remains queued behind an existing perf run; no gate bypass.
- [checkpoint 3] Fast1 finished in104s,29818tris (groom9520/body20298, face2870), 2.6MB. Validator all checks pass; independent proof:42-joint rig node transforms AND inverse bind matrices byte-exact to r14, weights normalized, groom0 inward/0 zero-area triangles. Seven baked poses body+groom bad0 (groom soft0 throughout). Body-vs-smooth-normal census76 and near-zero4 are identical to r14, not new flips (mesh QA flipped_edges0); source cleanup removes5 mirror fins. Showcase+stage-light visual review queued.
- [checkpoint 4] Root cause of smooth/no-fibre scalp found: hemisphere mapped into128x800px selected mip2-3 across U. New nearly-square115x118px flow patch preserves the fibres; verified square_preview true0/35/90/180 with0errors. Flow targets lowered into the braid, clump relief2.5mm, sparse edge wisps7 thicker strands. Final texture contrast eased20% from that diagnostic. Body-cap mismatch gone; circlet continuous at90/180. ONE release queued via wrapper; stage close-up still running (the earlier reload trial only advanced600ms and caught the intro; final scenario now settles it).
- [checkpoint 5 — ONE release / final asset]264s CUDA,5.8GB peak,29818tris /3.928MB; SHA2560e0ea541ed162c5704197b1a9f303bfb8edcb54c7eb8e5c75bd83391fb4e4ee4. Public GLB atomically promoted. Body20298 +groom9520; face2870 (r14 2882), mirror mean/p95/max0mm over538 front-face vertices.42-joint rest transforms AND inverse-bind matrices exact r14; validator all checks pass; groom0inward/0zero-area. Seven build poses body+groom bad0.6 embedded textures /same two materials/program definitions. No renderer/shader/VFX edits, no weapon build. All clip content outside select_stand exact to r14.
- [checkpoint 6 — final visual evidence] Canonical pack:progress/shots/hero-seraphine/c2/r8rel/pack.json. Verified true0/35/90/1802x,4x hair junctions90/180,4x mouth/chin in showcase AND stage light, in-game face views, S1 still, both-READY2x, r14_vs_r15 +mouth panels. R15 showcase mouth crop is aligned to its mouth at(710,470)-(830,580); r14 original crop retained. Stage portrait now stops level phase as well as script, removes all foes and proves enemies0; this fixes the old scenario spawning the next wave after its remove call. Initial private reload timeout/intro-contaminated trials are diagnostic only, excluded from final pack.
- Final six capture reports:RTX5070,0page/console/GPUerrors,236readbacks0striped/black. Eight runtime body/hair checks stretched0. Select posed matrices/bone matrices finite, sourceGLB. Decoded evenly spaced MP4 sheets:61-frame turn,72-frame idle,90-frame real bot attacks (death_stab/air_slam/air_slam_land/back_attack). clipcheck:turn freeze0/spike6/flash0/blank0 (all six =Dawn across foreground, flagged panel reviewed); idle all0; attack freeze0/spike11/flash0/blank0 (impact/hitstop;68/81 immediately follow hitstop1, flagged panel reviewed). No observed hair pop/flicker; clip_review.json records limits and exact frames.
- [checkpoint 7 — same-session frozen perf]463identical runtime/world files in fresh immutable r14-same-world /r15-cand targets, ONLY root seraphine.glb differs; hashes rechecked after run. S1/S5 xcombat/cast/boss,2PBrann+Seraphine,16clean samples per row,0errors/0newprograms. Approx1650Ti cand/base:S1combat8.52/8.52 ratio.999[.997,1.004],cast9.10/9.10 1.000[.998,1.006]; S5combat10.53/10.53 .999[.994,1.006],cast10.73/10.82 1.000[.991,1.002],boss10.34/10.44 .995[.989,.998]. Max candidate10.73<12ms. S1boss8.71/8.62 +1.5% BUT152vs157draws, unmatched state, not attributable to the asset; S5cast143vs149draws too, no speedup claim. S1/S5combat draw counts match. Busy-machine normalized JS maxima62/53ms in candidate combat exceed50; no globalCPU/perfPASS claim. No allocation sampling for this asset +select-only clip change.
- Final limitations for board: flow grooves remain regular/stylised up close, temple wisps sparse; faint renderer nose rim and inherited neck/clavicle shading remain. No board/qualityPASS claimed. This is a different scalp construction, not another tiered-card edge polish. Board r15 should judge the swept convergence, lip/chin plane, stronger select load, and lower-body value ladder first. Refs used:seraphine_head.png /seraphine_hair_back.png /seraphine_hair_circlet.png; no new refs requested.
- All owned Blender/capture/perf/ffmpeg jobs exited; required process audit saved in r8rel/process_audit.txt. Source +asset identity13files unchanged after captures; no git mutation, server/display changes or subagents. DONE ->critic15.

## Wave C2 r9 (iter 16) — GPT-6.1 Sol high
- Read round rules, item brief, r15 seats and all requested evidence/reference images. R15 baseline backed up in progress/tmp/c2r9/seraphine/before. Main problem is high diagonal root boundary plus regular UV corrugation. Plan: lower front/temples around ear, alpha-feathered roots and integrated wisps, irregular broad clumps + a few overlapping tapered locks into plait; retain face/rig/anchors. Own select clip only; retarget/shared renderer untouched.
- [checkpoint 1] CPU splice1 engine head views verified true0/35/90/180, RTX5070,0 errors. Lower boundary closes most temple slab; removed independent tendril decal. Ten tapered shell-sampled clumps replace regular corrugation (varied widths/depth + finer, restrained fibre map); geometry9376 groom tris vs9520 baseline. Preview exposed remaining above-ear coverage and shell-normal flattening on overlay locks; fast1 adds lower ear roots, denser root sampling, true rounded-lock normals. Upper cuff now rigid to head to avoid spring-weight scalloping. Select-only clip counter-rotates shoulders, shifts hip over right support and raises offhand to bend elbow; no retarget edits.
- [checkpoint 2] Fast1 (108s,2.5GB peak):29674tris, validator all pass,42-joint transforms/inverse binds exact r15; all body vertex positions AND canonical triangle topology exact r15 (export order differs). Both seven-pose build checks bad0. New yaw90 covers ear top, but overlay normals exposed a dark overlap seam; refined to smoothly buried cosine-rounded clumps with55% shell-normal blend, more hairline angular samples and32-sided rigid upper cuff. CPU groom9560tris -> expected29858 total. Select offhand test1 bent elbow but blade guard tipped Dusk up beside face; testing three farther-out hand/low-blade goals in a single capture.
- [checkpoint 3] Final CPU-splice2 verified true0/35/90/180,0errors. Clump overlap softened; root/ear band closed, no isolated temple streak.32-sided top cuff + denser scalp sampling bring groom9560tris, expected total29858. ONE release queued. Select chosen from6goals: hand at[.16,-.16,-.40], blade[-90,-38], elbow FK hint[35,0,-10]. The culprit for the upright Dusk was RigPost blade guard; select-only guard0 leaves the static low/outside blade clear of the body and elbow visibly bent. All gameplay clips unchanged.
- [checkpoint 4 — ONE release]271s CUDA,5.9GB peak,29858tris /3.92MB. SHA2566bf50de02b14d0e0a46f2487fa5e46db9c607ffeef3296ead2cc8862adefda96. Public GLB atomically promoted after validator/all contract checks and independent audit: body20298 +groom9560; body positions/canonical topology exact r15;42-joint transforms AND inverse binds exact. Groom0 inward/0 near-zero triangles. Seven body+groom poses bad0, groom soft0. Body-vs-smooth-normal76 and near-zero4 are inherited r15 census, not new flips; geometry QA flipped_edges0.6 embedded textures; same2 material/program definitions. Canonical captures now running.
- [checkpoint 5 — READY root cause] Final select_stand is correctly bent/loaded, but both-READY still looked upright: select3d.confirm unconditionally played gameplay victory. Added opt-in select_ready preference in the shared confirm call (one line, coordinated + CHANGELOG_SHARED); Seraphine aliases both select clips to one SELECT_PRESENTATION constant. Gameplay victory unchanged. This corrects the earlier assumption that all READY stance problems were caused by own select_stand. No UI camera/light changes. Fresh select evidence required; previous select archived. Frozen stage A/B remains valid because this UI-only hook is not active in stage mode.
- [checkpoint 6 — final source/evidence] READY hook now proven: select_proof.json shows select_stand on hover and select_ready after both confirmations. Shared change is limited to that opt-in confirm line plus Seraphine SELECT_GRADE keyMul2.5→1.6, amb0→.04, rim1.5→1 (existing uniforms only; no shader/camera/other-hero changes). Lower key modestly reduces skin-masked median screenshot luma .595→.570; p90 effectively unchanged, so no clipping-removal claim. Face remains small/high contrast. Before-grade/previous-victory captures archived outside pack.39 gameplay clip definitions, including victory, independently evaluated EXACT to r15; own hover/READY clips share one object.
- Canonical six reports: RTX5070,0page/console/GPUerrors,236readbacks0striped/black. True0/35/90/1802x;4x temple35/90 and braid junction90/180; showcase/stage mouth crops; actual in-game face cameras; stage still; both-READY2x; r15/r16 head, mouth and select panels. Turn61frames, idle72, attack90 decoded MP4 sheets use12evenly spaced frames each. Clipcheck turn freeze0/spike5/flash0/blank0 (Dawn crossing foreground), idle all0 +8runtime body/hair stretched0 checks, attack freeze0/spike11/flash0/blank0 (impact/hitstop;68/81 immediately follow actorHitstop1). Flagged frames and sheets reviewed; no observed hair pop/flicker.
- [checkpoint 7 — frozen same-session perf]463identical runtime/world files; only root seraphine.glb differs, all hashes verified after run.16clean samples per each S1/S5×combat/cast/boss row,0errors,0newprograms. Approx1650Ti cand/base: S1combat9.00/9.10 ratio.997[.992,1.004],cast9.58/9.67 .995[.988,1.002],boss8.62/8.71 .990[.983,.994]; S5combat10.53=10.53 1.001[.947,1.067],cast11.40/11.59 1.053[.948,1.068],boss10.34=10.34 1.004[.968,1.073]. Maxcand11.40<12ms. S5cast143vs149draws +wideCI: no precise isolated delta/speedup claim; S5combat calls match129. Busy normalizedCPUmax S1combat73/S5combat70>50ms; no globalCPUgate claim, no allocation/overdraw sampling. Stage snapshot precedes later select-only hook/grade; stage behavior unchanged.
- Remaining for fresh board: hair is still stylised, with close-up faceting/sparse roots and faint overlap edges; nose/clavicle shading inherited. Select face is still small and contrasty despite the grade. No7.0/PASS claim before board. Body topology/lip-chin fix, braid, circlet,rig/binds and39gameplay clips retained. No weapon/retarget, frozen art, renderer/shader/VFX edits. ONE release,1fast; no git mutation or server/display changes. Pack:progress/shots/hero-seraphine/c2/r9rel/pack.json.
- All owned Blender/capture/perf/ffmpeg processes exited. Required ps audit saved in r9rel/process_audit.txt; owned_processes.json confirms none running. Final source/asset hashes and463frozen files reverified by pack builder. DONE→critic16.

## Wave C2 r10 (iter 17) — GPT-6.1 Sol high
- Read final brief, r16 board and requested evidence; studied all three new r17 reference images. Baseline source/GLB backed up in progress/tmp/c2r10/seraphine/before. Replacing the scalp silhouette with fuller unequal swept locks, lower temple/sideburn coverage and a braid cuff fitted around the braid envelope. Face topology, rest rig and gameplay clips retained. Select-only S-curve and grade follow after head verification.
- [checkpoint 1] First CPU-splice review at verified true0/35/90/180: temple wedge covered, but broad shell still dominated and sun-disc partly buried. Revised backing to a thin support, fourteen unequal 16-28mm swept crests (seven per side), curved sideburn groups and groom-fitted sun-disc. Top cuff fitted to full braid envelope,48segments. Select sword now low, clearer S-curve, hand at hip; Seraphine-only grade softer key/fill, shared change logged. One fast build launched for real skinning/material verification.
- [checkpoint 2] Fast1 finished138s/2.5GBpeak,29970tris; validator passes, rig transforms/inverse binds and body vertices/canonical topology exact r16. Seven body+groom poses bad0. Independent groom census inward0, nearzero2 at clipped hemisphere seam: exporter now trims those collapsed triangles before export. Bounded temple ray to head envelope after detecting shoulder intersections in CPU geometry. Visual capture queued behind shared QA, no bypass.39gameplay clips independently compared exact; select_ready aliases select_stand.
- [checkpoint 3] Final CPU preview verified true0/35/90/180,0errors: sideburn covers temple/ear front, full separated scalp crests, softer lower normals; more scalp sampling paid by modest braid longitudinal resampling. Removed four low-root wisps that made ear shards. Sun-disc was buried under larger hair; rebuilt as one smaller convex sun mounted to actual band (no V front); final profile mount reviewed. Final groom9592 rawtris, expected29888 after collapsed-edge trim. One release launched.
- [checkpoint 4 — ONE release]296s CUDA/5.9GBpeak,29888tris /3.9MB, SHA2569c40a48368cecf7ea24d2d35d6a4ace7389a1bf5468c1677bf92321bcf6658c8. Atomic promotion after validator and independent proof: body20298 exact r16 positions/canonical topology; groom9590,inward0/nearzero0. Rig transforms/inverse binds exact; seven body+groom poses bad0;39gameplay clips exact. Two materials/six images retained. Final reference/gameplay/select evidence and immutable perf pair now running.
- References used (superseding older hair/head refs): docs/refs/c2/heroes/seraphine_r17_head_turnaround.png; seraphine_r17_profile_hair_closeup.png; seraphine_r17_select_pose.png. Kept one small sun-disc (ignored profile V) and original flat wrapped boots (ignored reference heels). Per-lock copper crest/recess atlas detail replaces periodic backing corrugation. Scale lip contrast strengthened in the existing bake; lower-face painted cavity/corner shading eased without mesh edits. Material contract independently exact to r16:2materials/6embeddedimages/42joints.
- [checkpoint 5] Final captures: true-yaw heads, stage still, in-game face and idle clean. READY proof retains select_ready, GLB source, finite posed matrices. Scales clearly read in stage close-up but select still flattens them: refining Seraphine-only roughness floor .78→.62 so baked scale ORM/normal can read (leather maps remain rougher). Previous select archived in task/select_before_roughness; fresh select follows. Frozen stage A/B excludes this inactive-in-stage preset refinement.
- [checkpoint 6 — final evidence] Canonical pack progress/shots/hero-seraphine/c2/r10rel/pack.json:34evidence files,236readbacks,6clean RTX5070 reports,0page/console/GPUerrors or striped/black frames. Verified true0/35/90/1802x beside r17 turnaround;4x profile/ear beside mirrored reference;4x full cuff90/180;game face views;both-READY2x beside pose reference;R16/R17 panels. Crops reviewed and expanded so temple/front edge and full cuff remain in frame. MP4 sheets decoded at12evenly spaced frames:turn61,idle72,attack90. Clipcheck freeze/flash/blank0 all;turn4spikes=Dawn foreground;attack11spikes=logged impact/hitstop (68/81 follow actorHitstop1), flagged panels reviewed, no observed hair pop. Eight runtime body/hair checks stretched0.
- Final select-only roughness refinement .78→.62 preserves more baked material response; same61programs/77draws/422761scene tris before/after. Face is still small and scales very fine at select size; no complete select-face/scales fidelity claim. In-game scales clearly read. Updated shared preset only; previous select archived outside pack.
- [checkpoint 7 — same-session frozen perf]464identical runtime/world files,ONLY root seraphine.glb differs; hashes reverified after run. S1/S5×combat/cast/boss,2PBrann+Seraphine,16clean samples each,0errors/0newprograms; matching draw counts in every A/B row. Approx1650Ti cand/base: S1combat9.00/9.00 ratio.999[.990,1.005],cast9.38/9.38 1.001[.997,1.011],boss8.43/8.43 1.005[1.001,1.008]; S5combat10.82/10.92 .994[.989,1.003],cast10.25/10.25 1.000[.992,1.009],boss10.44/10.34 1.006[1.003,1.013]. Maxcand10.82<12ms. Combat/casts match within noise; small +0.5–0.6% boss ratios, no speedup claim. Frozen stage snapshot precedes the later select-only roughness tweak, inactive in stage mode. Busy CPUmax>50ms; no globalCPU/perfPASS claim, allocation/overdraw not sampled.
- Remaining for board: stylised broad lock edges and dark lower recesses at close range; small select face/fine scales; inherited nose/clavicle shading and mouth-corner shadow. No score/PASS claim. ONE release +1fast; body/face topology,42-joint binds,39gameplay clips preserved; no weapon/retarget/frozen art/renderer changes. All own Blender/capture/perf/ffmpeg jobs exited; process_audit.txt +owned_processes.json saved,source/asset hashes reverified. No git/server/display mutations. DONE→critic17.

## Wave C2 r18 (owner round, Sol)
- START: read r18_common + Seraphine brief; baseline scripts/GLB/textures saved in progress/tmp/seraphine-r18/before. Port5192 confirmed. Owner is critic; 75k cap. Priorities: appealing face, shallow flowing scalp locks, smooth plait, bounded spring response and lithe silhouette. No git/server mutations.
- [checkpoint 1] Source prepared: face/ears budget9k, body30k, hands1.6k each, kilt3.6k; explicit groom uses64×28 scalp grids,18 shallow curved lock sweeps,12-sided braid at4.8mm longitudinal spacing. Head fit: larger tilted apertures, narrower jaw/chin/alae, shaped lips. Local facial/collar curvature and baked AO eased. Fitted surface+rest-joint map: legs+40mm, shoulders−5.5%, thighs/greaves−12%, head+4%; flat feet and socket names/hierarchy retained. Found spring gain1.25 extrapolates constrained result; own profile now gain.68/stiff1.45. Baseline independent weight audit proves0hair vertices with arm/hand/clavicle weights. Hair atlas1k→2k within2048 cap (+36MiB RGBA8 storage / +48MiB with full mip chains) for clearer fibres. One fast build queued; no bypass.
- [checkpoint 2] Fast1 complete172s/CUDA/3.2GBpeak:73134tris, body36886+groom36248. Contract validatorOK (temporary file renamed hero_* so the75k character rule applies),42joints/order/hierarchy retained, all own clips byte-identical. Independent geometry audit0nonfinite/0zeroarea in both primitives;0arm/hand/clavicle groom influences. Seven deformation poses bad0 body+hair after fitted rest joints; soft body edges remain (max15), no hair soft edges. Fast1 geometry/material captures queued on sanctioned GPU browser; release waits for visual review. Hair+body retain2materials/6maps, all≤2048.
- Fast head capture rejected before actor load: browser net::ERR_NETWORK_CHANGED caused dynamic module fetch failures (ClipLibrary/Flow/Showcase), no hero loaded. Original report/failed frame retained in progress/tmp/seraphine-r18/fast1_heads; fresh retry queued. Not a model/skin or GPU-readback failure.
- [checkpoint 3] Fast full-body capture reviewed: narrower shoulders/limbs and longer leg line; rounded braid clearly improves the former block shapes. Kept further groom work local: replace mirror-paired front ribs with3unequal diagonal crown sweeps, lower side relief and add14fine root wisps. CPU-only groom preview first caught a5-vs8normal-array slice after shortening wisps; corrected locally, no asset promotion. Fast full capture has transient Windows network-change console errors and is preview-only; final evidence will require clean reports.
- [checkpoint 4] CPU crown preview reviewed: diagonal front gathers replace the repeated front ribs; full groom34928rawtris. Fast1 close-ups confirmed further face work needed: narrowed lower-face contour continuously, retained high cheek width, softened/reduced the eye opening into an almond, filled narrow nostril slots locally (no outward blanket inflation), raised paint opacity toward rust and retained broken brush edges. Fast2 now building; temple tip also tucks inside the ear-side backing to remove the isolated profile point. Repeated Windows ERR_NETWORK_CHANGED affected preview module requests, so final capture helper now boots a tiny local page and fulfils resources through capture's Node HTTP transport, preserving source bytes and clean diagnostics.
- Fast2 complete181s/CUDA/3.3GBpeak,71840tris/4.7MB. ValidatorOK; independent per-primitive audit0zero-area/nonfinite and0arm/hand/clavicle groom influences. CPU form preview reviewed; shipped GLB still r17 until the ONE release is validated. Capture-only HTTP fulfilment helper is ready so browser network-change notifications cannot abort the many dev-module imports; all source/asset bytes are preserved and target URLs/hashes are written beside evidence.
- [checkpoint 5] Fast2 real GPU heads +180-frame Duel clean (no page/console/GPU/readback errors); captures now use the robust HTTP fulfilment helper. Duel covers idle/walk/run/light attack and hit reactions;181readbacks clean. Settled braid angle~8° from down; run response27–74°, hit reaction up to99° (body flinch included), no arm-weight binding. Added a close-follow QA camera and sustained invulnerability for final Duel so attacks and the braid remain visible. Term isolation: broad cheek patch persists with normal/AO/received shadows removed; independent unlit-atlas CPU render shows clean even albedo, and welded normal audit has0seam disagreements/all face samples rigid head. Testing a local authored face-normal wrap (no engine edits) to soften the sculpt's dark side plane and down-facing nose base before release.
- [checkpoint 6 — release frozen] The authored normal-wrap splice is visibly better at true0/35: no broad cheek cutoff and much lighter nose base. Added equivalent Blender face/collar custom normals after fitted geometry, restricted to skin (eyes retained). Source geometry/rig/UV/material count unchanged, no shader cost. ONE release queued to a temporary hero_* GLB; final promotion follows validator and independent audit. Final before/after READY/stage captures queued with exact baseline GLB routing. Shared engine and weapons remain untouched.
- [checkpoint 7 — ONE release promoted]313s/CUDA/6.0GBpeak;71840tris/6.04MB, SHA2561921b3a7d5e007959f8a7a0295225a2d8bc89641fb640d1497409bf57f026d02. Final mesh36890 +groom34950; groom detail: scalp7168, side sweeps7678, crown2400, temples1024, roots224, plait15096, cuffs480, circlet880. Contract validatorOK;42-joint names/order/hierarchy preserved;unit-normal error<1.2e−7,0nonfinite/zero-area in both primitives,0arm/hand/clavicle groom weights. Seven body+groom poses bad0. Six embedded2048² maps,2materials; hair atlas increase costs~48MiB with mips and will be measured against the1.5GBVRAM gate. Independent audit before atomic promotion; no second release bake.
- [checkpoint 8 — runtime braid limit] Final face-camera evidence reproduced sideways plait streaming after a facing flip despite gain.68: independent weights remained0arm influences. Root cause is accumulated bend along5spring bones (default70° per node). Added one opt-in family limit read in springs.js (`<family>Limit`, defaults exactly unchanged) and Seraphine `hairLimit:18` degrees. At gain.68 the five-node sum is bounded to~54° plus the animated body angle; this prevents the standing plait from lying along the arm while retaining secondary motion. No geometry rebake/material/shader change. Full matrix A/B already underway uses the previous wider limit; final S1combat/boss A/B and affected captures will be refreshed under the delivered limit. Shared engine change is this optional constructor value only.
- [checkpoint 9 — perf matrix / refresh] Initial same-session18-row matrix (S1/S2/S5×combat/cast/boss,2PBrann+Seraphine) has16clean samples/row, matching draws,0new programs/errors. GPU ≈1650Ti max10.63ms, VRAM max649MiB<1536. Model cost +~1–2%; S1combat9.29vs9.19 ratio1.020[1.010,1.024], S5combat10.63vs10.44 ratio1.018[1.016,1.024]. This matrix precedes the18° spring limit. A delivered-runtime S1combat/boss frozen pair is queued, and all final new captures are being refreshed with explicit runtime limit proof. Twenty constructor assertions verify all five family's default limits and the Seraphine-only override. Brann ONE release now running; I claimed the final combined4-character+2hammer S1boss AB after promotion to avoid duplicate last-finisher work.

- **OWNER WRAP — delivered**: r18 hero_seraphine.glb is validated and live:71,840tris (body36,890/groom34,950),6.04MB,SHA1921b3a7d5e007959f8a7a0295225a2d8bc89641fb640d1497409bf57f026d02. ONE release313s/CUDA/6GBpeak, no modelling/bakes after wrap. Refined face/paint/normal wrap, diagonal crown sweeps and finer roots, rounded12-sided plait, slimmer/longer dancer fit; one sun-disc and flat wrapped boots retained.
- **Validation / skin**: public validatorOK;42-joint names/order/hierarchy and original animation source preserved. Independent audit0nonfinite/zero-area,unit normals,0arm/hand/clavicle groom weights; seven static body+groom poses severe0. Final runtime skinCheck59clips×3times×2meshes=354samples,stretched0 (the existing full check completed during wrap). Final Duel360frames covers idle/walk/run/light/heavy/jump/airattack/land; braid max54.04° from down, final30frames≤8.37°. Facing-flip face camera now keeps the plait behind her. Shared engine delta is one optional family-limit lookup; only Seraphine sets18°/gain.68/stiff1.45. Twenty default/opt-in assertions pass.
- **Essential evidence**: progress/shots/hero-seraphine/r18/pack.json; panels/heads_old_new.png and full_old_new.png; new/select/select_both_ready_2x.png; new/stage/stage_1600x900.png. Additional face/hair/braid crops and even12-frame Duel sheet retained. Ten final old/new captures,451clean readbacks,0page/console/GPU errors or corrupt frames. New captures record delivered13.5–18° limits. Preview network failures/pre-limit evidence remain outside the final pack.
- **Performance**: delivered-runtime S1combat2PBrann+Seraphine9.29vs9.10ms≈1650Ti,ratio1.018[1.013,1.032],16clean samples,167draws equal,0new programs. Fresh combined S1boss(four rebuilt characters+both Brute hammers vs round-start models),20clean each:11.97vs10.34ms,184draws equal,ratio1.159[1.111,1.221],0new programs/errors,maxVRAM695MiB<1536. This passes the12ms point-estimate cap with only0.03ms headroom and a broad CI. IMPORTANT SCOPE: combined_manifest.json measured Brann71,908; Brann subsequently changed to50,934/SHA2ab804c32cb6dc2a. The other five model hashes still match. His newer hash is outside this measurement and his builder owns its fresh gate. The earlier18-row S1/S2/S5 matrix(max10.63ms) is labelled pre-limit/boss-after-combat, not substituted for the fresh boss gate. CPU spikes>50ms; no global CPU/allocation/overdraw PASS claim.
- **Remaining / cleanup**: some lower layered hair edges show at extreme close range; native select face/glints remain small. Owner is critic; no new score/quality PASS claimed. All own Blender/capture/perf/browser jobs exited (process_audit.txt,owned_processes.json). No owned public/_bench outputs were created; all immutable builds live outside public. No Git/server/display changes. Owner playtest: select Seraphine→READY; Stage1 and Duel, watching the plait through facing changes/run/attacks; showcase cam=face for close inspection.
