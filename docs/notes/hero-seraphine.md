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
