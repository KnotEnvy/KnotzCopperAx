# hero-gorrim — working notes (character artist, wave B)

Owner files: blender/build_hero_gorrim.py, blender/build_weapon_copper_ax.py, public/assets/models/hero_gorrim.glb,
weapon_copperax.glb (engine id from manifest/gorrim.js = 'weapon_copperax' -> /assets/models/weapon_copperax.glb),
public/assets/textures/gorrim_*.
Contracts: profiles.js gorrim grip off -0.34, haft y -0.46..0.66, head at +0.56; bits along weapon-local +-Z (edge
goal = local Z), haft +Y. Clips: src/anim/clips/hero_gorrim.js (both hands on haft).

## Checkpoints
- [ckpt 0] session 1 started (no prior work existed). Reading lib.
- [ckpt 1] (session 2 reconstruct) session 1 actually wrote build_hero_gorrim.py (~1300 lines, full pipeline incl.
  preview/skin/build), build_weapon_copper_ax.py; weapon_copperax.glb built (fast? res 512, 2900 tris, 341 s);
  clay preview full.png/full_upper.png rendered 15:57 (299 s). Hero GLB NOT yet built.
- [ckpt 2] critic of session-1 clay (full.png): fur mantle only a strip across the back + floating lumps at the
  armpits; V-shaped see-through gap under the chin between cheek masses and braids; helm band rivets floating at
  the back of the neck; tiny specks near the hips. Fixes r2: fur_mantle rewritten (fur shell over traps/shoulder
  tops/back, tilted hem, 2 rows of tapered tufts, copper brooches); beard gathers blend C->side (closed fan) + extra
  core fill chains; rivets ray-cast in the band plane. fast build #1 (pre-fix code) running -> progress/tmp/gorrim_fast1.log.
- [ckpt 3] fast build #1 (old mantle/beard) passes sculpt/HI(532 s)/LO(317 s)/skin; tris body 14800 hands 2x1150
  kilt 2400 beard 7400 = 26900 (+ax 2900 = 29.8k). GOTCHAS: --out must be ABSOLUTE (Blender cwd); Snapshot has no
  dist/grad -> ray-cast the Sculpt before adding. Private vite: scratchpad/vite.gorrim.config.mjs :5191.
- [ckpt 4] fast#1 was NOT a crash: Seraphine agent's `taskkill /IM blender.exe` killed it (their notes). r2 clay:
  mantle reads (back), beard gap closed; BUT z-cap at neck+3.5 cm sliced fur off the shoulder tops -> r3 neck
  capsule instead (preview r3 at h 5 mm running). Ported Seraphine r2 QA into my build: uv_overlap_faces /
  fix_uv_overlaps / geom_qa + post-LO drop_islands(24)+validate. fast#2 (r2 sculpt, pre-QA code) running.
- [ckpt 5] r3 clay OK: fur mantle now sits on the shoulders/back, bulky dwarf silhouette, beard closed fan + 3 braids.
  fast#3 (r3 + QA) running -> progress/tmp/gorrim_fast3.log.
- [ckpt 6] fast#3 DONE 1427 s, 26900 tris, geom QA all parts 0 boundary/non-manifold/flipped, body 1 comp;
  validate-glb OK (h 1.431 incl horns). Viewer f3: reads well; mail too bright (lightest value) -> mail 134,
  metal .6; beard brighter (160,50,16), fur darker. Mail shell wrapped the chin/mouth (dwarf chin on chest) ->
  hauberk Diff ellipsoid at the jaw. Engine skinCheck total 1762: thigh_L<->upperarm_L / spine<->upperarm on
  barrel FLANKS (z .8, |x| .2: equidistant bones) + clavicle<->head (mantle neck roll inside head_mask). Fix:
  body_post (strip arm wts below armpit |x|<.33, thigh wts above z .70) + head mask excludes fur verts.
  Running: r4 clay preview (prev4.log), fast skin stage (skin1.log -> progress/tmp/gorrim_skin_test.glb).
  Engine walk/light_1 sheets f3/eng_* not yet viewed.
- [ckpt 7] session 3: skin1 test was cut off (session limit) at LO stage; r4 clay OK (silhouette/mantle/beard fan
  read). Skipping separate skin test -> RELEASE build (includes body_post + head mask fixes) -> progress/tmp/gorrim_rel.log.
- [ckpt 8] release running (PID 65372 or 70264 - verify), at HI meshes ~01:32
- [ckpt 9] RELEASE hero DONE 3992 s, 26899 tris, 4.3 MB, validate OK, stretch bad 0 all poses.
- [ckpt 10] session 3 verification (shots progress/shots/hero-gorrim/rel/): validate hero OK; weapon validate FAILS
  heuristic 'blade along +Y' (pommel -0.487 vs reach 0.796; contract haft -0.46..0.66 two-hand axe -> by design,
  tools/validate-glb.mjs is sword-tuned). Engine skinCheck (skin_g.mjs): walk max 3, light_1 max 21 -- ALL kilt
  chain seams (kilt_B_1<->kilt_R_1 etc.), body tears 1762 -> 0. In-game stage1 loads GLB, no page errors.
  R2 LIST: (1) mouth reads as a grey mail hole under the nose -> dark lip/mouth cavity or moustache cover;
  (2) left eye hidden by cheek/beard mass (face appeal); (3) fur albedo reads camo (large blotches) -> finer
  strand-direction clumps, darker; (4) horn tips faceted -> more ring segments near tip; (5) mail/kilt too bright
  in stage lighting (reads white) -> mail albedo ~100; (6) kilt seam stretch: soften cos^1.6 partition (->1.0) +
  weight Laplacian on kilt_lo, or ask anim to clamp kilt spring divergence. Private vite 5191 stopped.
- [r2 ckpt 0] session 4 (round 2) started. Critic 6.0: face (left eye swallowed, mouth = dark hole). progress building iter 2.
- [r2 ckpt 1] edits: cheek apples lower, beard mirror-symmetric + hairline lower + flatter upper roots, walrus moustache (core+strands), lower-lip pout + chin fill, horn tip r, mail albedo 104, local p_fur streaks. face preview -> dev/r5 (prev5.log)
- [r2 ckpt 2] r5 clay: both eyes read, no mouth pit, moustache lobes read; BUT tall side-lock slabs at eye level + L/R asymmetric (rng). Fix: hairline az72/96 -> -20/-12, per-mirror-pair rng, slimmer side locks; kilt partition cos^1.0. preview r6 running
- [r2 ckpt 3] r6 clay: symmetric, both eyes clear, walrus moustache + lip, but beard too narrow (bare jaw). r7: side hairline -15/-6
- [r2 ckpt 4] r7 clay approved (beard to cheeks, both eyes clear, walrus moustache + lower lip). RELEASE r2 (--no-weapon) running -> progress/tmp/gorrim_rel2.log (bash pid 30920), ~66 min
- [CRITIC r2, iter 2, score 7.3, FAIL] (separate critic agent, did not build) release r2 GLB (04:44, 4.3MB, 26898 tris)
  verified in real running engine (private vite :5192, no errors, skinCheck clean per builder notes). Face IS much
  improved from r1: both eyes read clearly, symmetric beard/hairline, walrus moustache present, no torn/floating
  geometry. Blind comparison (progress/compare/hero-gorrim-r2critic, refs dota2 turntable / smite2 lineup / GA
  Vallejo cover) ranked ours 6/10 vs modern refs 7-9/10 -> below bar, auto-FAIL condition. In-game stage1 and
  engine showcase(walk) shots read well at distance (good silhouette, dynamic lighting, no errors). LARGEST GAP:
  at close range (front.png face crop / mouth crop) the two moustache strand-clusters converge below the nose
  into a dark vertical cleft that reads as an orifice-like slit, plus a near-black horizontal shadow line spans
  the full face width right above it (between nose base and moustache top) -- reads uncanny on select-portrait /
  cutscene-distance shots. Fix: merge the converging moustache strands into one continuous mass with a subtle
  centre part (kill the negative-space gap), and warm-shade/close the skin sliver between mouth and moustache
  instead of leaving it near-black. Shots: progress/shots/hero-gorrim/r2critic/. Progress updated iter 2.
- [r3 ckpt 0] session 5 (round 3) started: fix moustache cleft + dark sliver. progress building iter 3.
- [r3 ckpt 1] edits: centre drape strands + bridge/drape/nose-tuck moustache cores; upper-lip paint lips->blush. face preview r8 (prev8.log)
- [r3 ckpt 2] r8 clay approved (moustache one mass tucked to nose, no cleft/pocket). RELEASE r3 (--no-weapon) -> progress/tmp/gorrim_rel3.log ~66 min
- [r3 ckpt 3] session 6: RELEASE r3 DONE 1736 s, 26898 tris, 4.3 MB, stretch bad 0. Next: validate + face crops + in-game.
- [r3 ckpt 4] r3 release face crops (shots r3/face_*): cleft GONE (one moustache mass) BUT grey mail band nose->moustache = hauberk shell poking out round upper lip |x|>3cm (probe: grey texels z1.170-1.174). Fix: 2nd hauberk Diff ellipsoid H(0,-.08,-.095) r(.095,.07,.05). RELEASE r3b -> progress/tmp/gorrim_rel3b.log (~30 min). vite :5193 running (pid in scratchpad/vite3.pid).
- [r3 ckpt 5] RELEASE r3b DONE 2848 s, 26898 tris, stretch bad 0. Next: validate + face crops.
- [CRITIC r3, iter 3, score 5.7, FAIL] (separate critic agent, did not build) release r3b GLB verified in real
  running engine (private vite :5197, zero pageErrors/consoleErrors across viewer front/three-quarter/back/game,
  showcase walk+light_1, in-game stage1 duel). validate-glb.mjs: OK (26898 tris, 24 bones, weights clean, feet
  grounded). Moustache cleft from r2 IS fixed -- one continuous mass, no orifice-like gap, no hauberk-shell
  poking the lip. Back view (fur mantle, chainmail kilt, boots) reads as good AAA-indie craft. Blind comparison
  (progress/compare/hero-gorrim-r3critic, refs SMITE2 hero lineup / Dota2 turntable / GA sprite roster) ranked
  ours clearly below both modern 3D refs, and even below the 16-bit sprite roster on appeal -- auto-FAIL
  condition. LARGEST GAP: in three-quarter view (crop_face_tq.png) the brow, nose bridge and near eye fuse into
  one undifferentiated pink-red lump with no socket/bridge definition -- the near eye nearly vanishes into the
  mass and the face reads as melted/monstrous rather than heroic dwarf; front view also shows eyebrows fused
  into the nose as one arched blob with small bug-eyes. Fix: sculpt a real brow ridge with a supraorbital groove
  separating it from a distinct nose volume (bridge + separate ala/wings), so both eyes stay legible from 3/4
  and profile, not just head-on. SECONDARY: hands are still fingerless closed-loop mitten blobs (crop_hands_
  front.png) -- needs 4-finger+thumb geometry, an old tell that predates this round but is now the 2nd-worst
  issue since the face gap is fixed elsewhere. Also front-view eyes read too small/bulging (bug-eyed) even where
  visible. Shots: progress/shots/hero-gorrim/r3critic/. Progress updated iter 3.
- [r4 ckpt 0] session 7 (round 4) started: reproduce 3/4 brow/nose lump claim. progress building iter 4.
- [r4 ckpt 1] REPRODUCED (r4/base_pair.png): brows = one flat shelf, bridge bump+brow bar one lump, beady eyes, uniform pink. edits: STYLE brow1.3 nose_bump1.15 eye1.12 squint1.08; dorsum RoundCone, alar crease, nasofacial + medial canthus + supraorbital grooves; 2 separate tufty brows; blush split; 'cool' paint + p_skin_gorrim (skin_shadow). face preview r9 (prev9.log)
- [r4 ckpt 2] r9 clay approved (2 brows, bare glabella, dorsum ridge, sockets, crease; nasofacial groove softened). RELEASE r4 (--no-weapon) -> progress/tmp/gorrim_rel4.log; r3b GLB backup progress/tmp/hero_gorrim_r3b_backup.glb. vite :5198 (scratchpad/vite.gorrim4.pid)
- [r4 ckpt 3] RELEASE r4 DONE 3808 s, 26900 tris, 4.31 MB, stretch bad 0. Next: validate + crops.
- [r4 ckpt 4] validate OK; crops r4/face_trio.png (3/4 L, front, 3/4 R): both eyes legible at 3/4 both sides, 2 brows, distinct bridge. in-game stage1 no errors. REMAINING: dark grey slot between nose and beard (mouth line, pre-existing r3), brows read as smooth sausages (need strand breakup), hands still mittens, mail bright in stage. vite 5198 stopped. progress -> critic iter 4.
- [CRITIC r4, iter 4, score 6.8, FAIL] (separate critic agent) release r4 GLB verified on private vite :5199; 0 pageErrors
  (viewer console only a 404 resource), validate-glb OK, skinCheck walk/light_1/light_2/jump 0 stretched, heavy 11 (kilt_F<->kilt_R).
  IMPROVED vs r3: two separate brows, blue eyes legible at 3/4 both sides, hands now closed fists with knuckles/fingers (nw_hand).
  Blind (progress/compare/hero-gorrim-r4critic: dota2 turntable, torchlight3 heroes, GA roster) ours 7 vs modern 8-9 -> below bar.
  LARGEST GAP: near-black horizontal slot/plate across the face between nose and moustache (nw_face-front) + clay-blob beard with no lock flow.
  SECONDARY: in-game stage1 Gorrim reads washed near-white (mail/fur blown out vs Brann); viewer 'ready' pose axe head covers the face front/3-4;
  showcase stance stiff/upright. Shots: progress/shots/hero-gorrim/r4critic/.
