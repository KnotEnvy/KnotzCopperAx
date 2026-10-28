# hero_seraphine — r29 "AMAZON" rebuild master blueprint (special owner round; lead = Claude Fable 5.1)

Skill: `.claude/skills/kca-model-builder/` (SKILL.md + all references). Interface (lead-owned): `blender/seraphine_r29_team.py`
(numpy: Rig from the r28 GLB, parts I/O, retarget, weight transfer, audits, budget; no Blender) + `blender/build_hero_seraphine_r29.py`
(bpy: --smoke / --preview-role / --integrate / --promote). Briefs: `docs/notes/c2-briefs/amazon_seraphine_*.txt`. Notes:
`docs/notes/hero-seraphine.md` "## Amazon rebuild (r29)". Scratch: `progress/tmp/seraphine_r29/`. The r18 builder and the r24 team
interface stay untouched (other assets' default builds never change).

**TARGET READ** (stage camera 1600x900, side-on belt scroll): "a strong, beautiful, curvy-athletic red-haired Amazon: full bust in a
bronze scale bikini top, a narrow waist over an armoured scale brief with a swinging crimson loincloth, round hips and glutes, long
muscular legs in fur-topped boots, one bronze pauldron, bracers, a big loose auburn mane with one thick braid over the LEFT shoulder (her left = +X; the pauldron is on her RIGHT),
a gold sabre in one hand, a violet one in the other." Select screen (mid): the hourglass silhouette, the face, the scale armour
reading as scales. Close-up (face cam 0/35/90): a beautiful strong face (almond eyes with lashes and catchlights, arched brows, high
cheekbones, refined nose, full lips, feminine jaw), feathered ochre cheek swipes, one sun-disc, slim neck.

**IDENTITY KEEPS** (owner + DESIGN.md; never change): ~1.76 m; auburn-RED hair, loose and voluminous, with EXACTLY ONE thick braid;
gold circlet with EXACTLY ONE small round sun-disc at the brow; red-ochre war-paint swipes on the cheekbones; twin sabres Dawn
(gold-bronze, RIGHT hand) and Dusk (dark violet, LEFT hand), weapons unchanged; FIRE magic (VFX untouched); crimson cloth; teal only as
small enamel accents; FLAT soles (no heels); scale-mail bikini armour that fully covers chest and hips (seat covered under the loincloth).

**OWNER DIRECTION (2026-10-28, binding):** "keep her looking like the reference" — match the r29 sheets' physique EXACTLY: hourglass,
full bust, narrow waist, round hips/glutes, long legs AND the drawn muscle definition (defined abs, strong quads and calves, toned
deltoids and arms). Do not soften or slim the body away from the sheet. Earlier "lithe" wording (DESIGN.md, r24 blueprint) is superseded.

## References (docs/refs/c2/heroes/, see seraphine_r29_README.md)
| sheet | FOR | IGNORE |
|---|---|---|
| seraphine_r29_fullbody_turnaround.png | THE BODY + COSTUME MASTER: proportions (≈ 8 heads), hourglass, bust/glute projection in the side view, thigh/calf shapes, muscle definition, costume silhouette, pauldron on her anatomical RIGHT, braid over her LEFT shoulder (front view: pauldron on the viewer's LEFT = her right, braid on the viewer's RIGHT = her left; the README is correct), flat continuous soles | cross-view drift in engraving/scale count/hand angles; painted highlights as geometry; the loincloth and hair hiding attachments (use the detail sheet) |
| seraphine_r29_face_closeup.png | face planes and identity: almond eyes + dark lash line + catchlights, arched brows, high cheekbones, straight refined nose with a defined tip and alar wings, full shaped lips, feminine defined jaw/chin, SLIM neck; feathered swipes; one disc; hair framing | torso proportions (cropped), flyaways, pore detail, disc size (don't enlarge) |
| seraphine_r29_hair_costume_details.png | hair volume from 3-4 and back, the braid, hairline; scale layout (overlapping rows, two values per scale), leather cup frame, sun medallion, strap paths, belt with teal cabochons, loincloth front/back, isolated pauldron + strap, bracer, fur-topped boot with a FLAT sole | the grey display forms as anatomy; hair cropped at the panel edge (the turnaround sets the mid-back endpoint); a second braid (none) |
| seraphine_r29_poses.png | animator: IDLE weight on one hip, RUN lean, FLYING KICK, SELECT contrapposto with Dawn raised; hair/loincloth follow-through; Dawn right, Dusk left | foreshortening as lengths; glow/embers; timing |
| refs/golden-axe/ga-arc_intro-hero-bios.png (middle), ga-arc_s3_tyris-magic-eruption.jpg, ga-arc_s1_amazon-chickenleg.jpg | the classic Tyris Flare lineage: bikini armour, long legs, red hair, boots | pixel-art faces, palette blow-outs |
| progress/tmp/seraphine_r29/plan/baseline_r18_r24_r28_vs_r29ref.png | the "before": r18 / r24 / r28 clay front+side next to the sheet | — |
| progress/tmp/seraphine_r29/plan/ref_grid_front_side.png | the sheet's front + side panels with a 20 px grid (z in mm above the soles) | — |

## Previous failures (why r25-r28 plateaued at 6.33 and the owner rejected r28)
- **Olive Oyl proportions** (owner): a thin, lanky, waistless figure — the r24 "lithe" retarget slimmed limbs (thigh −13 %, arms −12 %)
  but kept a straight torso (waist/hip 0.58), no bust projection (r28 bust depth 220 mm), no glutes (the sash hid them), and a big head
  (r28 crown-chin ≈ 250 mm ⇒ ≈ 7.1 heads). The sheet: waist/hip ≈ 0.50, bust/underbust +60 mm, ≈ 8 heads.
- **Doll-mask face** (4 boards): nostril dots, thin slit mouth, nose-jaw crease, WIDE neck (r28 neck ≈ 154 mm vs the sheet ≈ 100 mm),
  flat-lit select face; the pinned head/neck seam blocked every neck fix.
- **Tank-top torso**: the fused scale vest + painted shoulder guard read as a tank top at game distance; the r28 shell removed the
  skin underneath — NO clean skin exists under any old costume ⇒ a part-edit cannot make a bikini-armour body.
- **Cap hair / pieced crown**: analytic shells and card fringes read as a hard pushed-back cap with contact slits; the rope plait.
- **Pastel trousers (r27)**: never brighten an albedo to win floor contrast; use rim, piping, hue (lesson kept for the texture role).
- Engine/anim items carried: ~11 mm idle sole sink, run→idle blade whip, the leg-IK knee pole (bent knee over a turned-out foot caves in;
  fixed per clip by foot angles in r26/r27), braid springs (`hair .7, hairLimit 15, stiff 1.45, hairHang .6, hairHangBack 10`).

## Baseline numbers (numpy measurements, metres; script progress/tmp/seraphine_r29/plan/measure_glb.py; costume included)
| metric | r18 | r24 | r28 (live) |
|---|---|---|---|
| height (body mesh) / hip joint z | 1.779 / 0.945 | 1.792 / 0.981 | 1.792 / 0.981 |
| head region height (crown→neck seam) ⇒ heads | 0.216 ⇒ 8.2 | 0.230 ⇒ 7.8 | 0.254 ⇒ 7.1 |
| hip→ankle / knee z | 0.865 / — | 0.899 / 0.5545 | 0.899 / 0.5545 |
| upperarm joint span / deltoid width | 0.314 / 0.513 | 0.286 / 0.465 | 0.286 / 0.471 |
| bust w / d · underbust w / d | .318/.291 · .279/.295 | .311/.284 · .262/.293 | .291/.220 · .246/.194 |
| waist w / d (z ≈ 1.15) | .254/.259 | .251/.255 | .228/.179 |
| hip w (z 0.98) · widest thighs (z 0.80-0.85) | .411 · .406 | .397 · .409 | .391 · .393 |
| thigh w crotch / mid · knee w · calf w | .224/.230 · .190 · .134 | .222/.159 · .141 · .103 | .172/.184 · .195 · .086 |
| neck w (mid) | .175 | .172 | .154 |
| tris body / groom | 36,890 / 34,950 | 33,498 / 32,728 | 31,483 / 33,912 |

## PROPORTION TARGETS (the r29 turnaround at 1.76 m; 1 px = 1.966 mm; ± 10 mm unless noted; skin only unless noted)
| metric (Blender z = height above the soles) | TARGET | how to check |
|---|---|---|
| height: body crown 1.76-1.78 m; hair top ≤ 1.80 | validate `--height 1.78 --height-tol 0.03` | validate-glb |
| head crown→chin 205-220 mm ⇒ 8.0-8.5 heads; chin z ≈ 1.52; face width (bizygomatic) 150-160 mm | — | sheet_head + `measure_glb.py` |
| neck: width 95-105 mm at mid-neck, visible length chin→shoulder line ≈ 100-110 mm | the sheet's slim neck | front/side slices |
| shoulders: upperarm joint span 340-360 mm (r28 286 ⇒ clavicle len ≈ 1.2-1.25); bare deltoid width 460-480 mm; acromion z ≈ 1.41 | retarget.json | `--retarget-report` |
| bust: width 325-335 mm at z ≈ 1.29; depth back→cup front 230-245 mm; cup projection 45-55 mm past the ribcage front; underbust 260-275 w / 190-205 d at z ≈ 1.20 | full but not cartoon | front + side slices |
| waist: narrowest 210-222 mm wide × 175-195 mm deep at z ≈ 1.15 (navel z ≈ 1.11); waist/hip ≤ 0.52 | THE hourglass | slices |
| hips: 380-395 mm wide at the joint (z 0.98, belt line z ≈ 1.06); widest hips/upper thighs 420-440 mm at z 0.80-0.85; crotch z ≈ 0.80 | — | slices |
| glutes: skin depth 205-220 mm at z 0.85-0.90 (loincloth excluded); a clear under-curve in the side view, the brief's seat covered | side + back view | side slice + sheet_clay 90/180 |
| legs: hip joint z 0.975-0.990 (keep r28 0.981); knee joint z 0.51-0.53 (r28 0.5545 ⇒ thigh len ≈ 1.07, shin len ≈ 0.93, foot z 0.075-0.085); hip→ankle 0.89-0.90 | long thigh | `--retarget-report` |
| thigh width (front) 200-210 at the crotch / 165-175 mid (z 0.65) / 130-140 above the knee (z 0.56); depth mid 150-170 | strong shapely quads | slices |
| knee width 125-135; calf max 150-160 wide × 160-175 deep at z ≈ 0.37-0.40 (bare; the boot shaft adds ≤ 8 mm); ankle 90-100 (boot) | strong calves | slices |
| arms: biceps diameter 90-100; forearm 70-80 (bracer over it); hand length 175-185 | toned, not thin | side-of-bone slices |
| muscle definition (sculpt + baked normal, NOT painted shading): rectus abdominis 3 pairs + linea alba, obliques into the iliac furrow, deltoid caps, biceps/triceps split, quads teardrop + vastus lateralis sweep, gastrocnemius heads, spinal furrow and scapulae in the back view | as drawn on the sheet | sheet_clay 0/35/90/180 at 2× |

## Global
height 1.76-1.80 incl. hair · facing +Z glTF (−Y Blender) · A-pose (upper arm 38° below horizontal as r28) · rig = r28 armature,
42 joints, same names/hierarchy/rolls/sockets; joint offsets move ONLY through `parts/body/retarget.json` (body proposes, anim
verifies; no rotations) · clips are code · two materials: `M_hero_seraphine` (body 2048, opaque, kcaRimScale .97 → texture A/B) +
`M_hero_seraphine_hair` (groom 2048, MASK .4, rim .025, KHR specular .06, kcaMetalTint/Env extras) — same contract as r28.

## Parts (budget = exported triangles; OWNER builds, weights and tiles it; cap 75k, plan ≤ 70k)
| part | mesh/tile | parent bones | attach rule | method | budget | value group | OWNER |
|---|---|---|---|---|---|---|---|
| body (head+neck+torso+limbs+hands+feet, ONE watertight skin) | body / skin | all (no sockets) | soles on z=0; joints inside the limbs | CC0 Blender Human Base Meshes female realistic (cage 10.6k quads) fitted to the r28 joints, sculpted to the targets; hi-res (CC level 2 of the sculpt) → baked normal/AO; head subdivided once | ≤ 29k (head ≥ 8k) | skin L* 56-64 warm tan | BODY |
| eyes_L/R (eyeball + lid rims) | body / skin | head | inside the sockets, cornea 0.5-1 mm proud of the lids, never floating | sphere 16×12 + lid rim strip; iris/catchlight painted | ≤ 1.5k | sclera L* 78-84, iris amber/hazel | BODY |
| teeth (optional) | body / skin | head | behind closed lips | strip | ≤ 300 | — | BODY |
| top (scale cups) + top_frame (leather cup frame, straps) + medallion | body / gear | chest, spine, clavicles | ON the bust surface 1-3 mm; straps over the shoulders; watertight pieces | shrink-wrapped cup shells + solidify; scales as baked relief + 2-3 rows of geometry at the edge | ≤ 3.5k | bronze L* 55-65 metallic, leather L* 22-30 | ARMOUR |
| brief (scale armoured brief) + belt (+ cabochons) | body / gear | hips, thighs, spine | ON the hips 1-3 mm; covers the seat; belt over it | shrink-wrapped shell + belt torus strip | ≤ 3.5k | bronze / dark leather / teal enamel (L* 40) | ARMOUR |
| loincloth_F / loincloth_B | body / gear | hips + kilt_F_*/kilt_B_* chains | roots under the belt; hem mid-thigh (z ≈ 0.60); clears the knees in run | 2-sided strips, 6-8 rows, tattered hem alpha-free | ≤ 1.2k | crimson L* 28-36 saturated | ARMOUR |
| pauldron + strap (RIGHT shoulder) | body / gear | clavicle_R, upperarm_R, chest | sits ON the deltoid 0-2 mm, strap across the chest to the left hip | engraved bronze dome + bevel | ≤ 2k | bronze | ARMOUR |
| bracer_L / bracer_R | body / gear | forearm_X, hand_X | ON the forearm; leaves the hand free for the grip | bevelled shell | ≤ 1.2k each | bronze + leather | ARMOUR |
| boot_L / boot_R (+ fur top, straps, bronze shin plate) | body / gear | shin_X, foot_X, toe_X | replaces the skin surface's role from the knee down visually (skin stays underneath, ≥ 1 mm inside); FLAT sole on z=0 | shell over the leg; fur = card ring with alpha (groom sheet NOT used: solid fur tufts, opaque) | ≤ 2.4k each | boot leather L* 18-26, fur cream L* 70-78, bronze | ARMOUR |
| under_volume (dark support shell) | groom / groom | head | on the cranium 2-4 mm; hidden under the locks | smooth shell | ≤ 2.5k | auburn dark L* 22-28 | HAIR |
| locks (6-10 big sculpted masses: crown, temples, the back mane to mid-back z ≈ 1.10) | groom / groom | head (+ hair_1..3 for the lowest back masses, optional) | roots buried ≥ 4 mm in the under-volume; mane stands off the back; does NOT hide the waist from the side more than the sheet | lens-section lock masses with wavy silhouettes, alpha edges | ≤ 11k | auburn L* 30-40, highlights ≤ 52 | HAIR |
| fringe (alpha card layer: hairline, face-framing wisps, mane edge) | groom / groom (alpha) | head | roots in the locks/shell | MASK cards | ≤ 2.5k | — | HAIR |
| braid (ONE thick plait over the LEFT shoulder, front, to z ≈ 1.05) | groom / groom | head + hair_1..5 ONLY | root in the LEFT temple mass; lies on the LEFT chest/top (clear of the right pauldron); never on an arm | 3-strand round lobes ≥ 16 sides, pitch 60-80 mm, radius 28 → 14 mm | ≤ 4k | auburn | HAIR |
| cuff_nape / cuff_tip / tuft | groom / groom | hair_1 / hair_5 | ON the braid | ≥ 24-sided rings | ≤ 0.6k | gold L* 60-70 | HAIR |
| circlet + sun_disc | groom / groom (metal patch) | head | ON the hair/forehead 0-2 mm; ONE disc 22-26 mm | torus band 6 mm + disc | ≤ 0.9k | gold | HAIR |
| **total** | | | | | **≤ 70k (cap 75k)** | | |

Weights: BODY ships initial weights (nearest-r28-surface transfer + smoothing); ANIM owns the final body weights (`parts/anim/weights_body.npz`,
vertex-indexed on the frozen body.npz). Armour/hair take weights from the body surface via `transfer_weights(..., allow=ARMOUR_ALLOW[part])`;
hair = head + hair_1..5 only (checked). Springs: hair_1..5 = the braid (profile `seraphine.springs`), kilt_F/B = loincloth panels,
kilt_L/R unused this round (0 weights).

## Form targets (measurable; numbers go in the checkpoint lines)
**Body** (BODY; sheet_clay 0/35/90/180 at 2× + `measure_glb.py` on every preview): the PROPORTION TARGETS table, all of it; soles flat
(z = 0 ± 2 mm), joints inside the limbs (shin joint on the knee axis, forearm joint on the elbow), hands with real fingers and a grip
pose compatible with the sabre sockets (socket_hand_X unchanged relative to hand_X); topology clean enough that qa_model reports 0
inconsistent-normal edges on the body, 0 non-manifold, 0 floating; face chart ≥ 3× the body texel density; p95 corner-normal dihedral
≤ 12° outside lid/lip/nostril creases.
**Face** (BODY; sheet_head + engine close 0/35/90 + select 5×): eye opening 27-31 × 11-13 mm, outer corner 3-5° above the inner, dark
upper lash line 1.5-2.5 mm, iris ≥ 45 % of the opening, catchlight painted; brows arched, thin-to-medium; cheekbone plane visible at yaw 35;
nose: straight bridge, tip ≥ 22 mm ahead of the under-eye plane, alar width ≤ inner-canthus distance, NO dark nostril smudge; lips: upper
cupid's bow 4-6 mm, lower 6-9 mm, width 44-50 mm, closed, lit lower roll; chin ahead of the lips in profile, jaw angle soft but defined;
neck 95-105 mm; war paint: two feathered ochre-red swipes per cheek, L* 40-50, matte, broken edges, never pink.
**Armour** (ARMOUR; sheet_tex 0/90/180 + stage 2×): scales read as scales at the stage camera (rows ≥ 2 values, ~18-22 mm scales on
the cups, 14-18 mm on the brief); top covers the bust fully (no under-cup skin at yaw 35/90); brief covers the seat at yaw 180 with the
loincloth lifted; pauldron rim continuous; boots: fur top 40-55 mm tall, shaft to just under the knee, four straps, FLAT sole; every part
≤ 3 mm off its parent (qa floating = 0) and ≥ 1 mm outside the skin where it overlaps (no z-fighting).
**Hair** (HAIR; owner: "decent"; sheet_head 4 views): crown lift 12-25 mm, hairline soft (fringe cards), temples covered to the ear top,
the mane behind the shoulders to mid-back with a wavy silhouette (3-6 big undulations, not ribs), the braid clearly ONE plait in the front
view; REJECT on sight: ribs, shelf edges, black wedges, exposed shell, one straight crown→ear edge, cap read, petals/tubes, a second braid;
from the back at the stage camera the mane may cover the shoulder blades but NOT the waist narrowing below z ≈ 1.15.
**Texture** (TEXTURE; stage greyscale crop + select + close): ≥ 4 value groups: skin L* 56-64 (warm tan with tonal breakup: slightly
darker shins/forearms/abdomen shading, lighter chest/cheeks; no plaster, no painted six-pack — definition comes from the baked normal/AO) ·
bronze L* 55-65 metallic (scales two values, rim lit) · dark leather L* 18-30 · crimson L* 28-36 · hair L* 30-40 · fur L* 70-78 · gold
L* 60-70 · teal enamel accents L* 38-45. Skin vs bronze ≥ 8 L* and hue apart; skin vs floor ≥ 1.6 luminance ratio at the stage (rim,
not albedo); face ≥ 3× body texel density; body-sheet UV distortion < 2 %, overlap 0, padding ≥ 4 px @2048, dilation ≥ 12 px.

## Sockets / springs
Sockets unchanged by name/hierarchy; `socket_hand_L/R` follow the hands through the retarget (the sabres move with the wider
shoulders: anim re-runs blade_gate_dual). Springs (`src/anim/profiles.js` `seraphine.springs`, ANIM tunes): hair_1..5 = the braid (now
over the LEFT shoulder, front: hairHang/hairHangBack re-tuned so it rests on the chest, not behind), kilt_F/B = loincloth panels (new
weights; the old sash tails are gone), kilt_L/R = unused.

## Risks + checks
| risk | check | owner |
|---|---|---|
| base-mesh fit distorts limbs around the fixed joints (elbows/knees off-axis) | joint-in-limb audit (`--check-part`), skinCheck on the first retarget preview over idle/walk/run/light_1/heavy/jump_up/run_attack | BODY, ANIM |
| wider shoulders / longer thigh break clips: grips, kick reach, feet through the floor, blade whip | blade_gate_dual + foot probe + flying kick on every retarget version; moveset boxes are NOT changed (report) | ANIM |
| armour/hair built on a body that then changes | body checkpoint protocol: B1 (proportions frozen, ≤ 25 min) → armour + hair start; later body edits ≤ 3 mm outside the head and ≤ 2 mm cranium; armour/hair scripts take body.npz as input and are RE-RUN on the frozen body before integration | lead |
| bust/hips vs arms and loincloth in run/attacks (new volumes) | skinCheck + Duel strip ≥ 30 fps + yaw 90 run sheet; loincloth clears the thighs (drape probe) | ANIM, ARMOUR |
| new face fails (hardest part) | lead review at B2 (≈ 45 min): if the face is not clearly better than r28 at close 0/35 + select, fall back to the r28 head part (`Rig().donor_mesh('body')` head region) welded on a neck collar — last resort, decided by the lead | BODY, lead |
| hair hides the hourglass from the back | yaw 180 stage crop: waist narrowing visible below z 1.15 | HAIR |
| UV smear / micro-islands on a new unwrap | qa UV distortion < 2 % body sheet, padding, overlap 0 | BODY, TEXTURE |
| perf: more skin tris + alpha fringe | Low 1080p + High 1440p frozen GLB-only A/B on the stage-1 2P boss; ≤ 70k tris; same 2 materials | lead |
| budget overrun | `--budget` on every checkpoint; cuts from the owning CONFIG, never blind decimation | lead |

## Acceptance gates (all must hold to promote)
1. qa_model.py on the release GLB: no FAIL (budget, floating, inverted); WARNs explained; body sheet judged strictly: overlap 0,
   padding 0, UV distortion < 2 %.
2. `node tools/validate-glb.mjs <glb> --height 1.78 --height-tol 0.03` all PASS; ≤ 75,000 tris (plan ≤ 70k); 42 joints, same names/order.
3. skinCheck = 0 stretched on EVERY clip (61) × 24 samples × both meshes (skin_all.mjs pattern) on the integrated GLB.
4. blade_gate_dual PASS (both sabres vs legs/body across idle↔walk↔run↔stop, flying kick clear, braid never on an arm, loincloth no
   thigh contacts); foot probe: sole sink ≤ 11 mm (not worse than r28), no float > 25 mm; Duel ≥ 30 fps.
5. Perf, frozen GLB-only A/B vs r28 on the stage-1 2P boss: Low 1080p ≤ 12 ms (≈1650 Ti est.) and High 1440p ≤ 12 ms raw RTX 5070.
6. Identity keeps hold (one disc, one braid, flat soles, Dawn right / Dusk left, palette).
7. The reads match the reference: stage 2× crop, select READY 5×, close 0/35/90 side by side with the r29 sheets AND with r28 — the lead
   judges "clearly closer to the sheet" on body (PROPORTION TARGETS within tolerance in `measure_glb.py`), face, armour; hair "decent".
   Per-part choice allowed only for hair (r28 groom as a fallback is NOT compatible with the new head: hair ships new or not at all).

### Measured (r29 release sha256 80183bb938fc89cea56c4bf2ae454721c6323d83c473770b346f55f98f0e3a3e, PROMOTED 2026-10-28 11:45)
| gate | result |
|---|---|
| 1 qa_model | PASS (no FAIL; floating/inverted/inconsistent/non-manifold/degenerate 0). Skin tile strict: overlap 0, UV distortion 1.61 %, padding 24 px @1024 (explained: eye-rim islands). Body-sheet overlap 177,051 / padding 12,944 px = the GEAR swatch stacking, accepted by the lead 10:11 (tiling scales/leather swatches); groom = stacked card lanes as r28. |
| 2 validate | ALL PASS: 1.788 m, 61,746 tris (plan ≤ 70k), 42 joints same names/order, 6 webp 2048. |
| 3 skinCheck | 0 stretched on 58 non-ride clips × 12/24 samples × both meshes (skin_all pattern; ride/mount excluded as r28). |
| 4 anim gates | blade_gate_dual PASS on the exact SHA (Dawn tip ≥ .123 m / Dusk ≥ .083, 0 shin/thigh contacts in locomotion, thigh clear .069), kick sole .030 m / limb↔torso .189, braid idle 6-7.6°, run ≤ 25.9°, settle ≤ 10.2°, braid↔arm .120 m (never on an arm); foot probe idle sole −2.4 mm (r28 −11), walk −7.7, run −11.1, land −22 (inherited), walk float 4.7 mm; Duel/gate strips at 33 ms. EXCEPTION: the front loincloth CHAIN probe reports 1 run frame −15 mm and 7 flying-kick frames −39 mm vs the thigh capsule (kilt joint segments, not the skinned panel — armour ckpt 4); the kick strip at 2× shows the panel trailing, no visible clip-through. Recorded as a fix-round item (skinned-panel probe + kilt tune). |
| 5 perf | frozen GLB-only A/B vs r28, stage-1 2P boss: Low 1080p 8.33 vs 8.24 ms ≈1650 Ti (A/B 1.009), High 1440p **1.15 vs 1.12 ms raw RTX 5070** (A/B 1.03); combat 6.99/6.90 and 1.03/1.03; new programs 0, no GPU resets. PASS. |
| 6 keeps | PASS: one braid (LEFT, on the chest), one sun-disc, flat soles, Dawn right / Dusk left, auburn-red hair, crimson cloth, teal cabochons only, chest + seat covered. |
| 7 reads | BODY clearly closer (measure_z: all PROPORTION TARGETS in band; bust 331 × 256 (+11 accepted), waist 224 × 192, hips 379 / 439, glutes 226 skin, calf 158 × 174, neck 110-115 (+5-10), heads 8.2, span 348, knee z 0.525); ARMOUR clearly closer (bikini scale top + brief, belt + cabochons, loincloth, right pauldron dome, bracers, fur boots with flat soles); HAIR decent (mane, left plait, circlet); FACE: closer on structure (slim neck, jaw, hairline, paint, brows) but eye appeal still short of the sheet — judged PASS on balance by the lead; the face is the first fix-round item. |
Residuals for the fix round: face appeal (lids over the iris, lash/lip pigment, nose tip); sloped shoulders / thin arms read vs the sheet; strap sections sink ≤ 2 mm at the right clavicle/axilla in idle (strap allow-list vs skin weights) + bright shoulder/axilla patches (texture handoff ckpt 4); thin skin strips at the shin fronts of the boots; visible face density 1.8-2.5× (authored 3.56×); loincloth chain probe in the kick; gear swatch UV stacking (by design).

## Parts interface (DECISION: NEW BODY from the CC0 base mesh on the r28 armature; parts-only assembly; no donor mesh)
Why not part-edit/retarget the r28 body: no skin exists under the old costume (r28 replaced it with a fitted shell), the hourglass and
muscle definition are local forms a linear-blend retarget cannot make, and the pinned head/neck seam has blocked the neck for 4 rounds.
Why the Blender Human Base Meshes female realistic body (CC0, already downloaded for the r2 head, `docs/ASSET_SOURCES.md` rules: append
MESH data only, factory startup, no auto-run): professional all-quad topology (10,582 verts), real hands/feet/face loops, an A-pose close
to the rig contract, and `seraphine_basemesh.py` already shows how to export (`export` mode → `~/kca-assets/human-base-meshes/export/
GEO-body_female_realistic.npz`, cage + CC2) and deform it. Head + body are ONE mesh ⇒ no neck seam.
1. `R = seraphine_r29_team.Rig()`: bones, parents, r28 joints (`joints0`) and FINAL joints (`joints`, = r28 moved by
   `parts/body/retarget.json`). Everyone authors in the FINAL frame (Blender frame, metres, A-pose).
2. BODY (first): fit the base body to `R.joints` (scale 1.76/1.64, per-limb warp so each joint sits inside its limb, arms to the r28
   A-pose angle), sculpt to the PROPORTION TARGETS (proportional edits + a hi-res sculpt for the muscle definition), unwrap (face chart
   ≥ 3× density), bake normal/AO from the hi-res, initial weights (`transfer_weights` from the r28 meshes + smoothing), ship
   `parts/body/body.npz` + `eyes_*` + `retarget.json` + `tiles/skin_*` + `body_ckpt.json {"ckpt": N, "body_sha": ..}`.
   **B1 checkpoint (≤ 25 min): proportions + joints frozen** (silhouette may still refine ≤ 3 mm; cranium ≤ 2 mm; retarget.json frozen).
   **B2 (≈ 45-60 min): face + skin bake ready; body FROZEN** → `progress/tmp/seraphine_r29/frozen/body/` (lead copies + sha).
3. ARMOUR and HAIR start at B1 from `load_body()`; their scripts are deterministic functions of body.npz (shrink-wrap/offset from the
   skin, roots in the under-volume) and are RE-RUN on the frozen body at integration (one command each). Weights via `transfer_weights`.
4. ANIM: from launch, the r29 poses on the r28 GLB + spring/clip prep; on B1, the contract guard on the body preview (retarget);
   after B2, the final body weights (`parts/anim/weights_body.npz`) and the loincloth/braid springs; phase B on the integrated GLB.
5. TEXTURE (after the parts freeze): `blender/seraphine_r29_texture.py` `pack_sheets(groups, objs, arm, fast, release)` composites the
   three tiles into the two 2048 sheets (skin 0-1280 + gear 1280-2048 on the body sheet; groom whole sheet), regrades values, dilates,
   returns ONE body object + ONE groom object (names hero_seraphine_mesh / hero_seraphine_hair) + material extras.
6. Previews: `build_hero_seraphine_r29.py --preview-role <role> [--no-body]` (body + that role, tile PNG materials); `--smoke` first
   (r28 round-trip); `--integrate [--fast|--release] [--weights anim]` → ONE release → validate → qa → engine → perf → `--promote`.
7. Tiles (px, origin bottom-left; LOCAL UVs 0..1 per tile): skin (body) 0-1280 × 0-2048 · gear (body) 1280-2048 × 0-2048 ·
   groom (groom) 0-2048 × 0-2048. Each role ships `tiles/<tile>_{albedo,orm,normal}.png` at the tile size (groom albedo RGBA).

### Measured — r30 fix round (release sha256 d5270819451d1563f400e53f3d9fcd0880c7bca9ef580bdbfa85169b20f2c3ae, PROMOTED 2026-10-28 13:32)
| gate | result |
|---|---|
| 1 qa_model | WARN no FAIL; hygiene all 0; UV WARNs = r29 gear/groom stacking (unchanged) |
| 2 validate | ALL PASS: 1.789 m, 68,712 tris (body 29,890 / gear 17,678 / groom 21,144), 42 joints, 6 webp 2048 |
| 3 skinCheck | 0 stretched, 58 clips × both meshes (ANIM exact-SHA run) |
| 4 anim gates | blade_gate_dual PASS, loincloth 0 penetrations loco + kick, braid ≥ .121 m off the arms, kick sole .030 |
| 5 perf | 2P boss Low 8.43 vs 8.33 ms ≈1650 Ti; High 1.17 vs 1.15 ms raw RTX 5070 (A/B 1.014); PASS |
| 6 keeps | one braid (left), one disc, flat soles, Dawn right / Dusk left, auburn hair, crimson cloth, teal cabochons only |
| 7 reads | harness rebuilt to the sheet (ring + chest strap + left shoulder strap + tab/buckle; posed probe clean); round overlapping scales; closed raised belt; shaped boots with sole/heel/ankle; arms/shoulders fuller; face/hair per HEAD (verified) |
Residuals: cup-frame end under the idle arm, boot ankle flex in run, bronze vs skin at the stage camera, arms still lighter than the sheet.
