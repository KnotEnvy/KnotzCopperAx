# hero_seraphine — master blueprint (C2 r24, Seraphine team; lead = Claude Opus 5.5)

Skill: `.claude/skills/kca-model-builder/` (SKILL.md + all references). Interface code (lead-owned): `blender/seraphine_team.py`
(numpy donor, regions, parts/edits I/O, RETARGET, audits; no Blender) + `blender/build_hero_seraphine_team.py` (bpy previews,
integration, promote). Briefs: `docs/notes/c2-briefs/team_seraphine_*.txt`. The r18 builder (`blender/build_hero_seraphine.py`
+ seraphine_basemesh/hair_cards/scalp_flow/mesh_clean/mouth_finish) stays the default rebuild path; nothing here changes it.

**TARGET READ** (stage camera 1600x900, side-on belt scroll): "a lithe, long-legged auburn blade-dancer with an appealing
painted face, a big swept auburn hairdo ending in ONE smooth rounded plait down her back, a teal scale-leather vest, crimson
sash with hanging ends, brown leggings and light wrapped greaves over flat wrapped boots, a gold sabre in one hand and a violet
one in the other."

**IDENTITY KEEPS** (owner + DESIGN.md; never change): 1.76 m class, lithe/agile; auburn hair with ONE long braid; teal-green
scale-leather torso armour; crimson sash; gold circlet with EXACTLY ONE small round sun-disc at the brow (no pointed V);
ochre/rust war-paint stripe across the cheekbones; FLAT wrapped boots (no heels); twin sabres Dawn (gold-bronze, right hand)
and Dusk (dark violet, left hand) — weapons unchanged this round; FIRE magic (VFX untouched).

**DONOR**: shipped r18, `progress/tmp/seraphine_team/donor/hero_seraphine.glb` SHA256 `1921b3a7…f026d02` (= public, commit
83f2fde) + extracted maps `seraphine_{albedo,orm,normal}.webp`, `seraphine_hair_{albedo,orm,normal}.webp`; region table in
`donor/donor.json` (`python3.13 -I blender/seraphine_team.py --probe`). 71,840 tris, 2 meshes / 2 materials, 42 joints.

## References (docs/refs/c2/heroes/, see seraphine_r24_README.md)
| sheet | FOR | IGNORE |
|---|---|---|
| seraphine_r24_fullbody_turnaround.png | LITHE proportions (long legs, slim arms/thighs, narrow waist, head not small), sleeveless scale vest with brown straps, sash + hanging ends, brown leggings, wrapped greaves with a small bronze knee disc, flat wrapped boots, braid placement | strap/buckle/scale-row drift between views, sole seams read as heels, not orthographic |
| seraphine_r24_face_closeup.png | facial construction: larger tilted eyes with dark lid/lash line + catchlight, defined cheekbones, narrow jaw/chin, refined straight nose, shaped full lips, confident look; thin matte broken-edge ochre-red stripe; one round sun-disc | freckles/strands/photographic skin, fine trim |
| seraphine_r24_hair_turnaround.png | big swept overlapping lock groups of varied width, soft hairline, temples covered to the ears, volume off the skull, ONE rounded plait, smooth gold cuff near the nape, tip at mid-back | flyaways, strand grooves (never ribs), braid length drift |
| seraphine_r24_poses.png | idle (sabres low, crossed), run (lean, trailing blades), flying kick, SELECT (hand on hip, S-curve contrapposto), one sabre per hand, wrist/grip intent | perspective as dimensions, blade etching, timing |
| r17 sheets (seraphine_r17_*) | older head identity only | superseded by r24 |
| baseline: progress/qa/model/hero_seraphine_team/0-baseline/ + progress/shots/hero-seraphine/r24-team/baseline/ | the "before" every role must clearly beat | — |

## Previous failures (r17 board 6.67 avg; r18 rebuild NOT boarded) and the baseline QA
- Face (opus seat): small flat-lidded eyes, no lid/lash line, broad flat nose + dark nostril smudge, heavy square jaw / chin
  pad, no cheekbone, thin flat mouth, war paint "pink plaster", uneven face shading (broad dark cheek patch).
- Hair (astra/muse): ribbed "pumpkin helmet", shelf edges, black triangular wedges above/behind the ear, a hard diagonal
  crown→ear edge, faceted block braid below the cuff (r18 made the plait 12-sided: better, still a "rope").
- Figure (muse + orchestrator): STOCKY: thick upper arms, broad thighs, bulky teal greaves + knee cops, wide shoulders (the
  left 3-lame pauldron adds width), small head, short legs; select face small/flat-lit.
- Motion: braid once lay along her outstretched arm (r18: 0 arm weights + `hairLimit: 18`); the baseline Duel strip still
  shows the plait streaming sideways in the stop frame (duel_strip.png #11).
- **Baseline qa_model (r18, today): FAIL** — 2 floating + inverted closed parts = the `eyes` region (2 × 354-tri spheres at
  x ±17 mm, sitting ~6 cm BEHIND the face inside the skull, 22 mm from any surface: invisible, wasted, a QA FAIL);
  1,272 inconsistent-normal edges, 1 non-manifold edge; body atlas coverage 40 % with hundreds of micro-islands; UV
  distortion 1,983 crushed / 13,191 stretched / 1,201 folded of 71,839 faces; hair sheet overlap/padding = stacked cards
  (expected). Texel density: body ≈ 700 px/m, head region 1,316 px/m (1.9×; target ≥ 3.5× for the face).

## Global
height 1.76-1.80 m incl. hair (donor 1.779 body / 1.788 hair top; validate with `--height 1.78 --height-tol 0.03`) · facing
+Z glTF (-Y Blender) · A-pose · rig = donor armature, 42 joints (root, hips, kilt_{B,F,L,R}_{1..3}, spine, chest,
clavicle/upperarm/forearm/hand/socket_hand_{L,R}, neck, head, hair_1..5, socket_back, thigh/shin/foot/toe_{L,R}). No new or
renamed bones; bone directions/rolls unchanged (the retarget only scales offsets). Clips are code.
Materials: `M_hero_seraphine` (body 2048, opaque) + `M_hero_seraphine_hair` (groom 2048, MASK cutoff .4, kcaRimScale .025,
KHR specular .06, kcaMeta extras) — same contract as r18.

## Parts (budget = exported triangles; donor counts from donor.json)
| part / region | mesh | donor tris | parent bones | attach rule | method | budget | value group | OWNER |
|---|---|---|---|---|---|---|---|---|
| RETARGET (proportions) | all | — | all | same LBS map for mesh, parts and rest joints; feet re-grounded | `parts/body/retarget.json` per-bone len/w/d | 0 | — | BODY (+ANIM verifies) |
| torso (vest, sash/belt, neck, pauldron) | body | 10,043 | hips/spine/chest/neck/clavicle | edits keep topology; replacements watertight at the boundary | edits / replace | ≤ 11k | scales teal L* 38-48; sash crimson L* 30-38 | BODY |
| arm_L / arm_R | body | 2,166 / 1,984 | clavicle/upperarm/forearm | — | retarget slim + optional edits (bracers) | ≤ 2.6k each | skin L* 58-66, bracer leather L* 25-32 | BODY |
| leg_L / leg_R (leggings, greaves, boots) | body | 3,785 / 3,599 | thigh/shin/foot/toe | boots flat on z=0 | retarget + replace greaves with slim wraps | ≤ 4.5k each | leggings brown L* 28-36; wraps L* 40-48 | BODY |
| hand_L / hand_R | body | 1,600 each | forearm/hand | weld-free separate parts (as donor) | donor; replace only if clearly better (fingers round the grip) | ≤ 2.4k each | skin | BODY (opt.) |
| skirt (tasset kilt) | body | 2,800 | hips/thigh/kilt_* | — | DROP if decision D2 = r24 look (else slim) | 0 – 2.8k | leather | BODY |
| sash_tails | body | 764 (2 parts) | kilt_L chain | roots inside the sash knot | keep / replace with r24 hanging ends | ≤ 2k | crimson | BODY |
| head (face, ears, nape, cranium) | body | 7,701 | head/neck | EDITS; head/neck seam pinned; cranium under the groom ≤ 2 mm | vertex reshape + re-UV face into tile "face" + smooth corner normals | ≤ 9.5k | skin | FACE |
| eyes (eyeballs/lids) | body | 708 (hidden, FAIL) | head | buried ≥ 1 mm in the socket, 0 floating | replace: real eyeballs + lid rims, or delete and paint | ≤ 1.5k | sclera L* 75-82, iris dark | FACE |
| scalp_shell + locks + wisps | groom | 7,168 + 14,390 + 224 | head | roots buried ≥ 4 mm in shell; shell on the cranium ≤ 3 mm | layered lens-section lock groups + MASK fringe cards | ≤ 20k | auburn L* 30-40, highlights ≤ 50 | HAIR |
| braid | groom | 11,808 (3 strands) | hair_1..5 (+head at the root) | starts under the cuff, tip at mid-back | 3-strand plait of ROUND smooth lobes (≥ 16 sides) | ≤ 11k | auburn | HAIR |
| metal (circlet, sun-disc, cuffs) | groom | 1,360 | head / hair_1, hair_5 | circlet ON the hair 0-2 mm, cuffs ON the braid | keep donor pieces if they fit the new hair, else rebuild | ≤ 2k | gold L* 60-70 metallic | HAIR |
| braid_tip | body | 140 | hair_5 | — | merged into the new braid | 0-0.3k | auburn | HAIR |
| **total** | | **71,840** | | | | **≤ 72k (cap 75k)** | | |

## Form targets (measured; numbers go in the role's checkpoint lines)
**Proportions** (body; `--retarget-report` + sheet_clay front/side; DONOR → TARGET):
- hip→ankle leg length 0.865 m → 0.89-0.92 (+3-6 %); torso shortened (spine/chest len 0.96-0.99) so height stays 1.76-1.80.
- thigh width at z 0.75: 0.185 m → ≤ 0.165 (−11 %+); calf/greave width at z 0.35: 0.150 → ≤ 0.130 (greaves slim wraps).
- upper arm diameter −10-15 % (upperarm w/d 0.85-0.90), forearm −5-8 %; shoulder span (upperarm heads) 0.314 → 0.285-0.295
  (clavicle len ~0.90); waist (spine w) −4-8 %.
- head +4-7 % uniform (head len = w = d); "head height ratio" (total height / head height) from ~6.95 → ≤ 6.7.
- feet flat (sole z = 0 ± 2 mm), A-pose angle unchanged, sockets follow the hands (no manual moves).
**Face** (face; donor frame, sheet_head + engine close 0/35/90):
- eye opening 26-30 mm wide × 10-13 mm tall, outer corner 3-6° above the inner, dark upper lid/lash line 1.5-2.5 mm, iris
  ≥ 45 % of the opening height, catchlight (painted) ; eyes level (Δ ≤ 1 mm) and symmetric.
- jaw width at the angle ≤ 0.80 × cheekbone width; chin front 18-26 mm wide, no chin pad; cheekbone highlight plane visible
  at yaw 35.
- nose: straight bridge, alar width ≤ inner-canthus distance, NO dark nostril smudge (nostrils ≥ L* 35 at yaw 0).
- lips: shaped upper (cupid's bow) + fuller lower, vermilion 4-6 mm / 6-9 mm, mouth width 44-50 mm, closed.
- war paint: thin matte ochre-red stripe across nose bridge + cheekbones, 14-20 mm tall, broken dry-brush edges, L* 40-50
  (never pink, never > skin value), roughness ≥ .7.
- shading: no broad dark cheek patch at yaw 0/35 (corner normals smooth; p95 dihedral ≤ 12° outside lid/lip creases).
- face texel density ≥ 3.5× body (≥ 2,450 px/m) via the 640×704 face tile.
**Hair** (hair; sheet_head 4 views, owner: "decent"):
- volume off the skull 10-25 mm at the crown, 0-4 mm at the hairline; temples covered down to the ear top; soft feathered
  hairline (MASK fringe, no hard line).
- 10-16 primary lock groups, width ratio ≥ 3:1, lens sections; overlapping, swept back toward the braid root.
- REJECT on sight: ribs (regular parallel grooves of one frequency), shelf edges, black wedges at junctions/above the ear,
  one straight crown→ear edge, cap/helmet read, petals, tubes, exposed shell.
- plait: 3 strands of round lobes (≥ 16 sides, no flat facets at yaw 90/180), lobe pitch 60-80 mm, tapering 30 → 16 mm
  radius; smooth gold cuff at the nape (≥ 32 sides); tip at mid-back (z ≈ 1.05-1.15 m, donor 1.03); no arm/chest weights.
**Outfit** (body + texture): scales read as scales at the stage camera (rows ≥ 2× the r18 size in texels, 2 values);
sash with hanging ends; brown leggings; slim wrapped greaves (no bulky teal greave shells), flat wrapped boots.

## Sockets / springs
Sockets unchanged by name/hierarchy; positions follow the retarget (hands carry the sabres). Springs: hair_1..5 = the braid
(`seraphine.springs: hair 0.68, hairLimit 18, stiff 1.45`; ANIM may tune), kilt_* chains (sash tails; skirt if kept).
Groom weights: head + hair_1..5 ONLY (checked by `--check-part`); braid root ≈ head 1.0 for the first 40 mm.

## Value groups (greyscale at stage distance; ≥ 4 separated)
hair auburn L* 30-40 · leggings/boots/straps brown L* 25-36 · sash crimson L* 30-38 (saturated, hue apart from hair) ·
scale vest teal L* 38-48 · skin L* 58-66 · gold circlet/cuffs/knee discs L* 60-70 metallic. Teal vs skin ≥ 12 L*.

## Risks + checks
| risk | check | owner |
|---|---|---|
| retarget breaks clips (grips, kick reach, feet through the floor, hips height) | clip_contract + skinCheck 8+ clips + Duel strip + flying-kick dash + blade gate on the retargeted preview | ANIM, BODY |
| head scale/move vs face/hair parts | previews with `--retarget on` for face + hair once per iteration | FACE, HAIR |
| face edits move the cranium → hair roots float | audit: cranium ≤ 2 mm; qa floating parts on the integrated GLB | FACE, lead |
| fused pauldron removal leaves a hole/bad bake on the deltoid | watertight boundary + sheet_clay side view + engine yaw 90 | BODY |
| braid along the arm / streams sideways at stops | groom weights audit + Duel stop frames ≥ 30 fps + facing flips | HAIR, ANIM |
| body atlas micro-islands + UV smear | qa UV distortion ≤ 2 % on the body sheet after the texture repack | TEXTURE |
| face seam colour/normal step | head sheet + engine close cam ΔL* ≤ 3 along the seam | FACE, TEXTURE |
| perf (≤ +3k tris; same 2 materials) | Low 1080p + High 1440p frozen A/B, stage-1 2P boss (Brann + Seraphine + Brutes) | lead |
| parallel edits collide | region ownership in seraphine_team.OWNERS; head/neck seam pinned for both edit roles | lead |

## Acceptance gates (all must hold to promote)
1. qa_model.py on the release GLB: no FAIL (budget, floating, inverted — the eyes FAIL must be gone); WARNs explained; body-sheet
   padding/overlap judged strictly; UV distortion < 2 % on the body sheet.
2. `node tools/validate-glb.mjs <glb> --height 1.78 --height-tol 0.03` all PASS; ≤ 75,000 tris; 42 joints, same names/order.
3. skinCheck = 0 stretched over idle, walk, run, light_1, heavy, jump_up, taunt, knockdown + her dash (flying kick) and
   select_stand/select_ready, 24 samples each, on the integrated GLB.
4. Perf, same-session frozen A/B vs r18 on the stage-1 2P boss scene: Low 1080p ≤ 12 ms (≈1650 Ti est.) and High 1440p
   ≤ 12 ms raw RTX 5070.
5. Identity keeps hold (one sun-disc, flat boots, one braid, palette).
6. Clearly better than r18 in sheet_head + sheet_clay AND in the game (stage 1600x900, Duel idle→run→stop, select READY),
   judged by the QA critic and the integration lead side by side. Per-part choice allowed (a part that does not beat r18
   stays donor). Proportions: the retarget ships only if the stage and select crops read lithe and no clip breaks.
7. Animation: braid hangs behind her at rest and after stops/facing flips (≤ 30° from down within 0.5 s), never along an arm;
   sabres in hand, no blade through the floor or legs across idle↔run.

## Parts interface (decision: PART-EDIT on the r18 donor + a body-owned RETARGET; not a fork rebuild)
Why not fork the r18 builder: it is one 2,144-line SDF pipeline with venv post-steps (mesh_clean, mouth_finish) and a
5-min release that writes public/ by default; three specialists cannot fork it in parallel without stepping on the same
functions, and the face/hair/body all live in it. The Brann r19-r21 part-edit pattern kept every untouched triangle exact
and let roles work in parallel. Proportions need the rest pose to change, and r18 already proved a post-sculpt warp of
mesh + joints works (`dancer_points`); here it becomes a data file owned by the body role.
1. Everyone reads the donor with `seraphine_team.Donor()` (numpy, SHA-checked, canonical order). Meshes `body`/`groom`;
   regions per triangle (table above). Blender frame, DONOR rest pose.
2. Roles ship PARTS (`save_part`, meta `mesh` + `replaces`) and/or EDITS (`save_edits`: face → region head; body → torso/
   arms/legs/hands/skirt/sash_tails). The head/neck seam is pinned for both edit roles. The body role also ships
   `parts/body/retarget.json` (per-bone `len`/`w`/`d`, limits .75-1.30).
3. Integration order: donor → edits (audits) → drop replaced regions → parts → RETARGET (one LBS map for every vertex via its
   weights + every rest joint; feet re-grounded; normals by inverse-transpose) → cleanup → texture pack (seraphine_texture.
   pack_sheets) → ONE release → export → patch extras (rim, MASK, specular, kcaMeta) → validate → qa → engine → perf → promote.
4. Previews: `build_hero_seraphine_team.py --preview-role <role> [--retarget on|off]` = donor + that role only.
   `--smoke` = donor round-trip (first run of the bpy half; written without Blender in the plan phase).
5. Tiles (2048 sheets, px, origin bottom-left; texture artist owns the layout): body: surface 0-1360 × 0-2048 (donor charts,
   translation-only repack), face 1392-2032 × 1328-2032 (640×704), outfit 1392-2032 × 400-1296 (640×896), spare
   1392-2032 × 16-368; groom: the whole hair sheet (hair role). `donor_body`/`donor_groom` = keep donor UVs.

## Fix round 2 (r26) — face form (GPT-6.1 Sol, xhigh)
Target: the same painted heroine and eyes, with a readable bridge/tip, shaped lips, forward chin and jaw corner in profile. Start Tier A on the 7,701-triangle welded head; retain donor weights, pinned neck boundary and scalp <=2mm. Shape the nose/lips/chin after broad fairing so it cannot erase relief. Neck-to-jaw target <=.75 at the upper neck; request body coordination if the pinned boundary limits this. No geometry outside the head region.

| part | attach / construction | budget | verification |
|---|---|---|---|
| nose | continuous head surface, straight bridge into separate tip/alar lobes, shallow paired nostrils | existing | tip >=20mm ahead of under-eye cheek plane, rest-pose surface probes |
| lips/chin | post-fairing cupid's bow, upper/lower rolls; chin broad 20-26mm, forward of lip envelope | existing | profile chin-minus-lip projection >0; light above lower roll, shadow below |
| jaw | smooth angular mandibular border behind chin, neck narrowed below gonion without moving seam | existing | front neck/jaw <=.75; profile jaw corner and submental break |
| paint/eyes | preserve accepted almond eyes/lashes; thin crisp saturated red-ochre cheek strokes | no new tris | same-camera close0/35/90 and select5x; preserve even lower-skin lighting |

Tier B fallback: locally denser head <=10k tris, same donor weights by nearest surface and a watertight seam audit. Total cap75k. Face owns parts/face and seraphine_face.py only; release owner packs/promotes once after frozen face readiness. Require check-part, Blender measurement/audit, QA no FAIL, validate PASS on packed release and skinCheck0.

## Fix round (r25) — costume/hair construction targets (GPT-6.1 Sol)
Target read: lithe teal scale-leather blade-dancer with a saturated crimson hip drape and longer moving sash ends, warm leg values, a clean bronze-edged shoulder plate and a visible round-disc circlet. Retarget v1 and face ownership unchanged.

| part | parent / attach | construction | added budget | value |
|---|---|---|---|---|
| vest | donor torso weights | dark scale gaps, curved lit lips and tangent-space height normals in texture compositor | 0 | teal L*35–48 with darker gaps |
| pauldron + shoulder straps | upperarm_L/R / clavicle_L/R; fitted onto edited donor shoulders | relax fused sheet locally, fitted bevelled saddle and continuous bronze rim; clean russet right harness | <=2,000 | deep teal / bronze |
| crimson hip layer + extended tails | short hip layer +long tails existing hips+kilt; roots buried in waist | short flared side/back waist drape with bronze hem; donor tails lengthened toward knee | <=1,000 | saturated crimson / bronze |
| leggings / wraps | unchanged donor skinning and sole geometry | warm brown and ochre wrap values, small bronze knees retained | 0 | leggings L*35–42 / wraps48–55 |
| crown / circlet | head, buried roots; braid unchanged | thinner overlapping lock spines, softened under-layer value; band diameter6mm/disc24mm | <=300 | auburn / gold |

Reject if pauldron looks torn, sash intersects legs, circlet becomes V-shaped, hair has new black wedges, proportions broaden, or QA/skin/perf regress. Total target <=70k (hard75k), two2048 materials; require release validate, house QA sheets, all-clip both-mesh skin0, stage/select/Duel A/B vs shipped r24 and both perf tiers.

## Fix round 2 (r26) — crown and costume targets (GPT-6.1 Sol)
Target: swept auburn clumps flowing into the braid with a covered nape, clean vest edges, long crimson sash ends and warm tan legs visibly separated from brown floors.
- Crown: replace padded broad locks with 52 thin swept, tapered clumps in varied primary groups (head weights, roots buried); directional strand albedo/normal, varied lengths, lower nape hairline; retain the rounded plait and one round disc. Budget <=34k groom.
- Vest/harness: fair ragged donor folds within owned torso/arm vertices, keep pinned neck seam; fit smooth leather edge strips over armpit/side opening, no pale scraps or green flecks. Budget <=31k body.
- Leggings: smooth warm tan leather without inherited grid, darker contrasting wraps; body rim .8 starting target; stage camera leg/floor luminance ratio >=1.6.
- Sash: preserve buried roots and hips/kilt weights, extend r25 ends by ~212mm with saturated crimson; prove all-clip skin0 and blade/drape clearance.
- One packed release after face frozen, validate/QA, all meshes/all clips, stage/select/Duel and frozen GLB-only Low1080/High1440 perf A/B; atomic promotion only on clear improvement.

## Fix round 3 (r27) — head continuity (Sol)
Keep r26 head positions/profile, circlet and braid exactly. Face/neck use one spatial skin field across charts; welded geometric normals regularised across the shared neck ring; soften the nose underside normals without changing projection. Crown: close dark gaps with a fitted warm under-layer, swept tapered edges and finer hairline fringe. Existing head 7,701 tris, groom <=34k, total <=75k. Verify packed preview QA/no FAIL, skin0 and exact release close0/35/90/180 + select5x.

## Fix round 3 (r27) — costume (Sol)
Target stage read: plum scale-leather leggings clearly away from warm skin; pale cross-wraps over dark-brown flat knee boots, bronze cuffs/dark soles; a clean bronze-bound teal vest and folded crimson sash. r27 brief supersedes the earlier tan/brown value target. Retarget, sole silhouette, rig and weapons unchanged.

| part | attach / method | budget | check |
|---|---|---|---|
| leggings / boots | donor topology and weights; plum leggings, leather boots with broad pale crossing straps, bronze cuff and dark sole via deterministic texture | 0 new | stage hue difference >=40deg OR luminance ratio>=1.6; leg/floor >=1.6, Duel value bands |
| vest | fitted vest with rolled bronze neckline; replace poking teal arm saddle with narrow brown shoulder harnesses; transfer from edited surface; donor-frame texture masks remove arm scraps | <=300 new | smooth bevel, no pale flecks/teal arm scraps; full0/90/180 and stage |
| sash | same hips/kilt weights and attached roots, shallow irregular folds with angled hem/tail | existing +<=300 | no flat rectangular tail; all clips skin0 and required drape gate |

Body-owned total <=30k; hero<=75k; one packed release after head parts ready, QA noFAIL/bodyUV<2%, validatePASS, all clips/all meshes skin0, blade/drape/knees gates, Low1080/High1440 frozen model A/B, exact release head verification.

## Fix round 4 (r28) — costume (Sol)
Final construction: regular analytic fitted shell with joined shoulder straps and four exact boundary bindings; covered donor armour/body removed. Smooth upper-chest skin joins the preserved neck to the clothing edge; local-weight upper arms replace fused flesh flaps. Body23,782tris,total65,395;two2048materials,rig/retarget unchanged. Stage floor separation is measured at the visible rim/piping (3.471); broad fill remains1.062 and is reported as a limitation.

Target: fitted saturated mid-dark jewel leather leggings, clean tapered knees into dark flat knee boots with evenly spaced buckled straps; crimson sash strongest warm hip accent. Below-hip donor leg surface fairing with unchanged bone weights; outer bronze piping <=700tris. Replace the covered torso/arm surface instead of layering another vest over it; split the continuous fitted surface at neckline/armholes, leather binding attached along the exact cut and a solid fitted sabre-arm guard (<=1800 added tris). Keep free neck seam pinned, face/head ownership, retarget, soles and sabres. Total <=75k. Leg mean luma < skin; Stage1 and settled Duel leg/floor contrast >=~1.6 using hue/rim/trim, never pastel albedo. Verify close0/35/90 idle/run, select2x, stage/Duel, QA noFAIL, all-mesh all-clip skin0, anim checks, frozen GLB-only Low/High perf A/B and head exact final SHA before atomic promotion.
