# hero_brann — master blueprint (C2 r19, Brann team pilot; lead = Claude Opus 5.5)

## Last quick fix round r21 — model (Sol)

Target: a scowling, clean-shaven face with shaped upper/full lower lips, visible lids/iris/quiet sclera, continuous cheek-to-ear volume, and a supported raised shoulder in select READY. Snapshot: `progress/tmp/brann_fix2/baseline/hero_brann.glb`, SHA256 `f455df441ff7e789fe3141e9304c3409855d870475eb465995c16307ba02cd49` plus all embedded maps.

Part plan: Tier B adaptive, conforming subdivision of the existing face around eyes/mouth only (face ≤8k tris; original chart boundary stays connected with an explicit welded seam audit). Sculpt lip rolls, lid rims, brow/nose/cheek/chin planes and fill the lateral cheek recess with continuous existing head volume. Repaint the same face tile in support of these forms; scars remain anatomical LEFT brow / RIGHT cheek. Deltoid weights use only chest/clavicle/upperarm anatomical neighbours; pelts use predominantly clavicle with partial upperarm and a chest root. Scalp gets dark black-brown albedo, matte ORM and quiet normals, without geometry edits. Everything else, especially the r20 kilt/flank corrections, rig, sockets, weapon and animation sources, is retained. Budget ≤75k overall. Gates: exact untouched-part audit, unchanged seam topology, validator PASS, qa_model no FAIL, all-mesh skinCheck 0 over 8×24 samples plus victory (and select_ready if present), face cameras 0/20/35/90, actual both-READY select 2× A/B, stage still/scalp, same frozen Low/High perf A/B. One release, promotion only after clear face/shoulder improvement and no regression.

## Quick fix round r20 — model (Sol)

Target: preserve the shipped r19 silhouette and face, remove pale kilt interiors and flank artifact, and calm hair/fur highlights at the 1600×900 stage camera. Donor: `progress/tmp/brann_fix/baseline/hero_brann.glb` (SHA256 `0b96643273b711fc24bde1a3a275c9831a930d0b8dc972afd8366f154e9ec1e0`), with its embedded maps extracted beside it.

Part edit plan: retain every position, triangle, socket and bone; adjust kilt weights toward hips/adjacent existing kilt chains with light same-side thigh influence. Correct diagnosed kilt/flank shading or UV faults locally; use material/texture changes only for the existing mane, shoulder pelts, waistband and boot fur. Budget remains 54,488 tris, hard cap 75,000. Preserve face iter5, gear overlays and the animation agent's files. Risks: thigh penetration after reweighting, a darker body after rim reduction, and fur losing separation from skin. Gates: release validator PASS, qa_model no FAIL, all-mesh skinCheck 0 across 8×24 poses, walk/run side loops and Duel at 30 fps, close head 0/90/180, stage facing both ways, and frozen Low/High performance A/B.

Skill: `.claude/skills/kca-model-builder/` (SKILL.md + all references). Parts interface code: `blender/brann_team.py`
(shared, lead-owned) + `blender/build_hero_brann_team.py` (previews + integration). Briefs: `docs/notes/c2-briefs/team_brann_*.txt`.
The r18 builder (`blender/build_hero_brann.py` + `blender/brann_groom.py`) stays the default rebuild path; nothing here changes it.

**TARGET READ** (stage camera 1600x900, side-on belt scroll): "a huge bronze, clean-shaven barbarian whose heavy-browed
face, thick swept black mane and shaggy grey-brown wolf pelts on both shoulders read at a glance, with a broad dark X
harness and bronze disc on the bare chest, crimson tartan kilt and fur-topped boots."

**IDENTITY KEEPS** (owner; never change): clean-shaven (no beard, moustache, stubble); bronze skin; thick black
swept-back mane past the shoulders; dark leather X harness + central bronze disc; grey-brown wolf-fur shoulders; bronze
bracers; crimson tartan kilt; fur belt and fur boot tops; dark leather boots; 1.99 m, heavy build; Grudgebrand
(weapon unchanged). Scars: one thin pale scar SPLITS HIS LEFT EYEBROW (Brann's left = Blender +X = viewer-RIGHT in a
front view); one crosses HIS RIGHT CHEEK (Blender -X = viewer-LEFT in front view). No other marks. No reference sheet
is authoritative for scar placement (the face sheet has them wrong).

**DONOR**: shipped r18, `progress/tmp/brann_team/donor/hero_brann.glb` SHA256 `2ab804c3…cefbac` + master maps
`brann_{albedo,normal,orm}.png` (copied 2026-10-26, hashes in `donor/donor.json`). 50,934 tris, one material, 40 joints.

## References (docs/refs/c2/heroes/, see brann_r19_README.md)
| sheet | FOR | IGNORE |
|---|---|---|
| brann_r19_fullbody_turnaround.png | identity anchor, proportions, costume, harness width, boots/kilt/bracers | scars, medallion motifs, rivets, extra belt plates; not orthographic |
| brann_r19_mane_turnaround.png | mane VOLUME: raised crown, swept roots, layered flattened locks, long tapered ends, back coverage | scars, painted strand marks, warm edge highlights (lighting; hair is black) |
| brann_r19_face_closeup.png | facial PLANES only: full cheeks, heavy brow, deep-set eyes, straight nose, square jaw, smooth skin | ALL scar placement (wrong side), chin shading (not stubble), extra marks |
| brann_r19_pauldrons_closeup.png | continuous pelt over the deltoid, overlapping tapered tufts lying down/back, harness ring attachment, SIDE silhouette | buckles/medallions, microtufts, edge highlights as spikes |
| brann_r19_poses.png | idle diagonal two-hand carry, walk counter-rotation, run one-hand trailing carry + off-arm pump, guard | scars, finger detail, ram-guard variants |
| (r18) progress/qa/model/hero_brann_skilltest/0-baseline/sheet_head.png | the starting point we must clearly beat | — |

## Previous failures (boards 4.3 → 6.3 → 6.17; r18 not yet boarded)
- Mane: "carved black wax / slab", "ribbon/tentacle locks", "skullcap/headband", rear gaps showing the under-shell
  (r17 board; r18 = straight equal curtains; skill test = petals at the roots, thick side arches, rear gaps).
- Fur: "popcorn / cauliflower pellets on dark pads", bare deltoid gaps, white blotch on skin (all 3 seats, r17); r18 =
  regular fish-scale tufts, dark grey value.
- Face: "faceted cheek/jaw", "googly misaligned eyes", "blobby nose", scars invisible. **Measured cause (this plan):
  the r18 face chart is only 1.05x the body texel density (409 vs 391 px/m, ≈110x110 px on the 2048 atlas)**, the
  face gets 5,136 tris while 5,977 go to the hidden scalp, and the lips protrude open.
- Animation: idle/walk lock both arms in the carry (upper body glides); idle↔run blade whips through vertical, tip below
  the floor and across the front leg in 100-150 ms (r17 Opus seat); run off-arm pump hidden behind the shoulder.
- Rim halo / pale fringes on dark edges (rim light + atlas bleed); r18 put kcaRimScale .14 on the WHOLE body.

## Global
height 1.99 m · facing +Z glTF (-Y Blender) · A-pose · rig = donor armature unchanged (40 joints: root, hips,
kilt_{B,F,L,R}_{1..3}, spine, chest, clavicle/upperarm/forearm/hand_{L,R}, socket_hand_{L,R}, neck, head, hair_1..3,
socket_back, thigh/shin/foot/toe_{L,R}). No new bones. Clips are code.
**Materials (plan, decision D1):** `M_hero_brann` (body atlas 2048, opaque) + `M_hero_brann_groom` (groom sheet 2048:
mane + pelts + fur trims; MASK alpha on card fringes only, cutoff .45, kcaRimScale ≈ .14). Seraphine already ships this
two-material pattern. Fallback if D1 is refused: everything in one 2048 atlas (tile boxes shrink ~40 %).

## Parts (owner role per part; budget = exported triangles)
| part | donor region(s) | parent bones | attach rule | method | tris | material / tile | owner |
|---|---|---|---|---|---|---|---|
| body (torso, arms, legs, boots, neck) | body | all body | — | donor, untouched (positions, weights, normals) | 10,029 | body / surface | lead (keep) |
| scalp + head seams/ears | scalp, head_other | head, neck | — | donor; face role may move ≤ 2 mm (scalp) | 6,834 | body / surface | face (edits) |
| face | face (5,136) | head, neck | edits keep topology (Tier A); Tier B replacement must be watertight with the donor seam | Tier A: vertex displacement + smooth normals + re-UV into face tile. Tier B: new face mesh, same boundary | 5,136 (A) / ≤ 8,000 (B) | body / face (576²) | FACE |
| eyes / lids / brow mass (optional) | — (new) | head | buried ≥ 2 mm in the socket, no gap | small closed meshes | ≤ 1,000 | body / face | FACE |
| mane | mane (10,216 replaced) | head, hair_1..3 | roots buried ≥ 5 mm in the scalp; covers scalp in all 4 views | layered lens-section shells + MASK fringe cards on outer tips | ≤ 16,000 | groom / mane | HAIR |
| pelt L / R | pelt_L, pelt_R (5,000 each replaced) | clavicle_X, upperarm_X (+chest at medial root) | base pelt sits ON the deltoid (0 gap, ≤ 3 mm), tufts root inside the base | continuous fitted base + 3-4 rows of overlapping tapered tufts + MASK fringes | ≤ 6,000 each | groom / pelt (shared, stacked) | GEAR |
| harness straps + disc + shoulder rings | none (overlay on body) | chest, spine, clavicle | straps 4-6 mm thick, ON the skin (≤ 2 mm gap), follow the donor torso | swept rectangle-section straps along surface hits, bevelled; disc = lathe + relief normal | ≤ 3,000 | body / gear | GEAR |
| bracers | none (overlay) | forearm_X | shell ON the forearm, covers the hand/forearm seam | lathe shell, bevelled rim, bronze | ≤ 1,200 | body / gear | GEAR |
| fur belt / boot tops (optional) | none (overlay) | hips / shin_X | tufts root in the donor surface | tuft cards | ≤ 800 | groom / furtrim | GEAR |
| hands L/R | hand_L/R | hand_X, forearm_X | keep donor unless clearly better | donor (replace only if time) | 4,800 (≤ 6,000) | body / surface | GEAR (opt.) |
| kilt | kilt | hips, thighs, kilt_* | keep donor | donor | 3,919 | body / surface | lead (keep) |
| **total** | | | | | **≈ 63.7k (Tier A) – 69k; cap 75k** | | |

Triangles go where the stage camera and close-ups see them: face (Tier B), mane silhouette, pelt side silhouette. The
hidden scalp keeps its 5,977 tris (it is the mane's root surface; do not remesh it this round).

## Form targets (measured on sheet_head / sheet_clay at the same QA camera as r18, and in engine)
**Face** (face role):
- deep-set eyes: eyeball front ≥ 4 mm behind the brow-ridge front in profile; upper lid in shadow; eye opening
  ≤ 9 mm tall × 28-32 mm wide; eyes level and symmetric (left/right pupil height Δ ≤ 1 mm). Iris dark brown, sclera
  L* ≈ 70-78 (not white), tiny catchlight optional.
- heavy brow: ridge projects ≥ 6 mm past the upper lid; solid painted brows 6-9 mm thick (not hatch strokes).
- straight strong nose (no bulb), no dark nostril holes; mouth closed, firm, thin upper lip, width ≈ pupil distance
  (the r18 lips protrude open: fix).
- square jaw: width at the jaw angle ≥ 0.85 × cheekbone width; flat chin front 30-40 mm; full cheeks (no hollow > 3 mm).
- no facets: corner normals smooth across cheek/jaw/forehead; the face audit reports the 95th percentile dihedral
  between adjacent face triangles (target ≤ 12°, creases at lids/lips/nostrils excepted).
- texel density ≥ 3.5× body (≥ 1,370 px/m; the 576² tile at ~65 % fill gives ≈ 1,700 px/m ≈ 4.2×).
- scars per IDENTITY KEEPS: left-brow split ≈ 25 mm vertical, right-cheek ≈ 40 mm diagonal, 2-3 mm wide, pale
  (L* +10-15 over the skin), soft broken edges, no groove geometry. Skin colour matches the donor at the face seam
  (ΔL* ≤ 3 along the boundary). Clean-shaven: jaw albedo within ΔL* ≤ 4 of the cheek.
**Mane** (hair role):
- crown lift 15-30 mm off the skull at the crown, 0-4 mm at the hairline; hairline swept back from the forehead.
- 10-14 primary lock groups; width ratio widest:narrowest ≥ 3:1; lengths vary; layered short-over-long; lens-shaped
  sections (edge ≤ 2 mm, spine 6-14 mm); back locks reach z ≈ 1.36-1.42 (mid-scapula); 2 front locks frame the face to
  the collarbone and clear the pelts by ≥ 15 mm at rest.
- no visible scalp or under-shell in front / 3-4 / profile / back; tips tapered and broken (MASK fringe cards on
  the OUTER layer only; cores opaque).
- strand texture ≥ 64 px across per lane; roughness .55-.90 varied per lock (matte-to-satin, never uniform gloss).
- rejection test (character-lessons failed-shell gallery): reject on sight if petals at the roots, tubes/tentacles,
  hollow crown arches, scalp cap, equal straight curtains/ribbons, rear gaps, black wedges at junctions.
**Pelts** (gear role):
- continuous pelt caps each shoulder and drapes down the OUTER deltoid to ≥ 0.10 m below the acromion (≈ 1/3 down
  the upper arm) in SIDE view; adds 40-60 mm above the shoulder line; no skin gaps or white texels on the deltoid.
- 3-4 overlapping rows, 18-30 visible tufts per side, sizes varied ≥ 1.5:1, tips pointing down/back (within 35° of
  the down-back vector), irregular feathered tips (MASK fringe), shaded roots. No pellets, scales, spikes, rows of
  identical tufts. Value: grey-brown L* 55-68 (reference), clearly lighter than the black mane and dark leather.
- harness rings sit on the front of the pelt edge as in the pauldrons sheet; the pelt never intersects the mane (≥ 10 mm
  at rest).
**Harness / bracers**: straps 45-55 mm wide (r19 sheet is broad), 4-6 mm thick, bevelled edges, dark leather; disc
≈ 110-130 mm with a raised rim ring + lion relief (normal/relief, not geometry spikes); bronze bracers with rim bands.

## Sockets / springs
Sockets unchanged (socket_hand_L/R, socket_back; weapon grip nodes in weapon_grudgebrand.glb). Springs: hair_1..3
(profile `brann.springs.hair` .55, stiff 1.55; anim may add `hairLimit`), kilt chains unchanged. Pelts: no springs
(skinned clavicle → upperarm blend, as r18 `brann_groom.bind_pelts`). Mane weights: head + hair_1..3 only (no arm or
chest weights; Seraphine's braid followed her arm once).

## Value groups (greyscale at game distance; ≥ 4 separated)
mane black L* 12-20 · leather/boots L* 22-30 · tartan crimson L* 32-40 (saturated) · skin bronze L* 48-56 ·
bronze metal L* 50-60 (metallic) · fur grey-brown L* 55-68. Fur and skin must separate by ≥ 8 L*.

## Risks + checks
| risk | check | owner |
|---|---|---|
| face seam colour/normal mismatch | head sheet front/3-4 + engine close cam; ΔL* along the boundary | face, QA |
| mane roots float after face edits | audit_edits scalp ≤ 2 mm; qa_model floating parts | face, hair |
| bigger pelts clip the arms in run/attacks, mane hits pelts | skinCheck 8 clips; Duel side strip at 30 fps; run off-arm pump visible | gear, anim, QA |
| MASK cards sparkle/alias or halo | engine stage + close at 1600x900; kcaRimScale per material | hair, gear, texture |
| two materials not accepted by validator/engine | validate-glb + showcase on the FIRST preview | QA (loop 1) |
| atlas repack loses the donor bake | translation-only repack + transfer; uv_padding.png body sheet strict | texture |
| perf (≈ +13-18k tris, +1 draw) | Low 1080p + High 1440p A/B, stage-1 2P boss, frozen bundles | lead |
| idle↔run blade below the floor / through legs | blade-tip probe per frame across transitions (≥ 30 fps) | anim |
| parallel edits collide | region ownership enforced by build_hero_brann_team.role_inputs + audits | lead |

## Acceptance gates (all must hold to promote to public/)
1. qa_model.py on the release GLB: no FAIL (budget, floating parts, inverted parts); WARNs explained; body-atlas padding
   judged strictly per sheet; 0 floating debris from the new parts.
2. `node tools/validate-glb.mjs` all PASS; ≤ 75,000 tris.
3. `__KCA.debug.skinCheck()` = 0 stretched over idle, walk, run, light_1, heavy, jump_up, taunt, knockdown (24 samples each).
4. Perf, same-session frozen A/B vs r18 on the stage-1 2P boss scene (Brann + Seraphine + 2 Brutes): Low 1080p
   ≤ 12 ms (≈1650 Ti estimate; now 9.0) and High 1440p ≤ 12 ms raw RTX 5070 (now 1.35).
5. Identity keeps all hold (clean-shaven, scars on the correct sides, palette).
6. Clearly better than r18 in sheet_head + sheet_clay AND in the game (stage 1600x900, Duel idle→run→stop, select
   READY), judged by the QA critic and the integration lead side by side with r18. If not clearly better: keep r18 live,
   report, keep the candidate in scratch (the skill-test rule).
7. Animation: idle/walk arms visibly alive; blade tip never below the floor or through the legs across idle↔run↔idle.

## Parts interface (summary; details in blender/brann_team.py docstrings)
1. Everyone reads the donor through `brann_team.Donor()` (numpy GLB reader, canonical order, SHA-checked). Regions per
   triangle: body, face, scalp, head_other, hand_L, hand_R, kilt, mane, pelt_L, pelt_R (r18 export order, verified).
2. A role ships PARTS (`save_part`: P/F/per-corner UV in its LOCAL tile/normals/named weights + tile PNGs) that replace
   whole regions it owns, and the face role may ship EDITS (`save_edits`: moved donor vertices, re-UV'd face triangles;
   same topology and weights). Outputs live in `progress/tmp/brann_team/parts/<role>/` only.
3. Ownership: face → edits on face/head_other/scalp (scalp ≤ 2 mm), Tier-B replace of `face` (seam audit); hair →
   replaces `mane`; gear → replaces `pelt_L/R` (+ `hand_L/R`, `kilt` optional) + overlays (replace nothing).
4. Each role previews with `build_hero_brann_team.py --preview-role <role>` (donor + only its outputs, per-tile preview
   materials) and QA's that GLB; the critic loads it in the engine through a page.route override.
5. Merge order (integration): donor → face edits (audit) → drop replaced regions → face Tier-B mesh (seam audit) →
   mane → pelts → overlays → (hands, kilt) → cleanup (degenerate/duplicate/debris) → texture pack + transfer + ONE
   release bake → export → patch extras (kcaRimScale, MASK) → validate → qa_model → engine → perf → promote or not.
6. Atlas tiles (px on 2048 sheets, `brann_team.CONFIG['tiles']`): body: surface 0-1424 × 0-2048 (donor charts,
   translation-only repack), face 1456-2032 × 1456-2032, gear 1456-2032 × 432-1424, spare 1456-2032 × 16-400;
   groom: mane 0-1264 × 0-2048, pelt 1296-2048 × 704-2048, furtrim 1296-2048 × 0-672.
