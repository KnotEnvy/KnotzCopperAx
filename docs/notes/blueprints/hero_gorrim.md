# hero_gorrim — master blueprint (C2 r25, Gorrim team; lead = Claude Opus 5.5)

Skill: `.claude/skills/kca-model-builder/` (SKILL.md + all references). Interface code (lead-owned, import never edit):
`blender/gorrim_team.py` (donor, regions, part/edit I/O, audits) + `blender/build_hero_gorrim_team.py` (previews,
integration, promote). Briefs: `docs/notes/c2-briefs/team_gorrim_*.txt`. The Sept builder `blender/build_hero_gorrim.py`
stays the default rebuild path and is never edited; the Copper Ax GLB (`weapon_copperax.glb`, item hero-weapons) is not ours.

**TARGET READ** (stage camera 1600x900, side-on belt scroll): "a squat, barrel-chested dwarf as wide as he is tall: horned
iron helm with brass bands and a nose guard, a huge copper-red beard in THREE thick braided plaits with brass knot rings,
a warm visible mouth under a sweeping moustache, a dark leather jerkin over chainmail, massive brass-banded bracers, and
the glowing Copper Ax held low in both fists."

**IDENTITY KEEPS** (owner: "Gorrim is GOOD, keep him, make him read better"): 1.38 m body (1.43 m with horns), squat and
wide; copper-red beard + moustache, three braided plaits with brass rings; ivory horns on an iron helm; chainmail; fur on
the shoulders; massive bracers; wrapped dark boots; blue eyes under heavy brows; big nose; two-hand Copper Ax (unchanged
weapon). STORM magic (VFX, not ours). Nothing in a reference sheet overrides these.

**REFERENCES** (docs/refs/c2/heroes/, README `gorrim_r24_README.md`):
| sheet | FOR | IGNORE |
|---|---|---|
| gorrim_r24_face_beard_closeup.png | mouth (lips visible under the moustache), moustache sweep, brow/nose/eye planes, beard lock groups, 3 plaits + knot rings, brass-banded helm front, nose guard | fine flyaway hair, skin pore detail, pauldron plates |
| gorrim_r24_fullbody_turnaround.png | silhouette, leather jerkin over mail sleeves, cross straps, knotwork belt disc, bracers, leather tassets over the mail skirt, boot wraps + fur boot tops | literal width ratio (DESIGN height wins), rivet counts, back knot disc (optional) |
| gorrim_r24_helm_axe_closeup.png | helm construction: dome, brass brow band + cross bands, rivets, nose guard, horn sockets; bracer fastenings | detached-helm interior, axe details (weapon is not ours) |
| gorrim_r24_poses.png | IDLE low two-hand carry (axe clear of the face), WALK rolling heavy steps, RUN/headbutt head-down, overhead chop anticipation | the occluded far hand in the dash (keep both hands on the haft per grip contract) |
| gorrim_head.png | the established head identity | — |

**PREVIOUS FAILURES** (notes/hero-gorrim.md critics r1-r4, board 6.8; baseline r25):
- "face mouth region: a flat near-black horizontal slot spans between nose base and moustache top" — measured: a separate
  30-tri UV chart painted ~(16,7,5) sRGB at z 1.13-1.17 (now inside region `face`). "beard = lumpy clay blob, no lock flow"
  (SDF voxel beard, 7,040 tris, region `beard`).
- earlier: moustache cleft/orifice (r2), brow+nose fused lump at 3/4 (r3), bug-eyes (r3), mittens (r3; r4 fists 1,150 tris).
- r4 critic secondaries: mail/fur read washed near-white on stage 1; the idle/select axe head covers the face; stiff stance.
- Baseline r25 (progress/shots/hero-gorrim/r25-team/baseline/): select READY reads pale blue-grey and flat; stage-1 crop has a
  pale rim line around the beard; showcase close yaw 0 = the axe blade across the face; no leather jerkin at all (the
  torso is one grey mail mass from neck to knees), bracers read dark green, no buckle disc, plain boots.
- Lessons (character-lessons.md): beards = cards/shell locks, never SDF clumps; lens-section locks, 3:1 widths, roots buried;
  the failed-shell gallery (petals, tubes, equal curtains, exposed cap) applies to beards too.

**DONOR**: shipped Sept GLB `progress/tmp/gorrim_team/donor/hero_gorrim.glb`, SHA256 `5a44850e…a4ee7`, 26,900 tris, one
mesh/one primitive/one material `M_hero_gorrim` (2048 webp ×3, extracted beside it as gorrim_{albedo,orm,normal}.webp;
Sept PNG masters too). 40 bones (incl. kilt_{B,F,L,R}_1..3, beard_1..3, sockets). Baseline QA
`progress/qa/model/hero_gorrim_team/0-baseline/`: no FAIL; 0 floating/debris/degenerate/non-manifold; padding 0; overlap 0;
coverage 45.5 %; UV distortion 135 faces (91 crushed / 22 stretched / 22 folded, 0.5 %); texel density 647 px/m.

GLOBAL: height 1.434 m (horn tips), body 1.38 · facing +Z glTF (−Y Blender) · A-pose · rig = ARCHITECTURE §2 + kilt_* + beard_1..3
(NO new bones this round) · BUDGET: hard cap 75,000; team cap 68,000; PLAN ≈ 62,000 (perf headroom: Low 1650 Ti is at 9.5 ms).
Sheets: body 2048 (`M_hero_gorrim`) + gear 2048 (`M_hero_gorrim_gear`) + groom 2048 MASK (`M_hero_gorrim_groom`) — decision D1.

## Fix round r26 targets (model / release owner: Sol)

Retain r25 identity, rig, sockets and all unrelated parts. Snapshot r25 before edits. Work within existing part/tile interfaces;
one integrated release after scratch review, restore donor export attributes before the kilt weight patch, then atomic promotion.

| part | attachment / method | budget | r26 visible target |
|---|---|---|---|
| bracers | forearm/hand; closed tapered fitted shell, brass bands, panel seams/rivets | 2,400 | wrist closely fitted; no dark barrel cavity; proximal armour stays substantial |
| coif + mantle trim | head/neck/chest/clavicle; reduced mail drape plus BVH-rooted directional tapered tufts and fitted shoulder iron | 3,000 | broken fur edge at yaw90/180, matte roots/tips, shoulder steel tucked under fur |
| moustache / lips | head; overlapping varied flattened guide locks rooted over upper lip | beard14,000 / lips1,200 | visible warm lip rolls, no central cleft or smooth paired cones |
| face / values | welded smooth face normals, clean skin pigment; world-space directional mantle repaint and oiled mail | existing triangles | no skin weave/pale nose slivers; dark steel skirt with fold AO; root-to-tip copper variation |

Gates: total ≤68k, validate PASS, qa_model no FAIL, all-mesh skinCheck0, axe_gate PASS, matched stage/select/Duel/close views,
same-session r25/r26 model-only perf A/B at both tiers. Evidence: progress/shots/hero-gorrim/r26-fix/.

Selected r26 construction:55 outward-facing feathered fur cards share the existing armour tile; the gear sheet now uses MASK
(body opaque, groom MASK; still3materials). Cuff wrist/elbow radius0.553, opening34mm. Retain authored eye/lid normals;
soften cheek shading only. All40-clip testing additionally repairs one inherited left-pelt seam position's weights in death_stab.

R26 release VISUAL HOLD (unpromoted): tighter cuffs expose donor bulges/panel intersections; fur cards remain broad patches;
portrait face/eye shading regresses at35°. Keep r25 public. The current r26 source/parts are an unapproved scratch candidate.

## Parts interface (decision: PART-EDIT on the Sept donor, Brann r19 pattern)
Why not a fork rebuild (skeleton/knight pattern): the owner likes Gorrim; the Sept SDF builder takes 30-66 min per release
and its weaknesses are LOCAL (beard, face, helm, missing jerkin/bracers/belt detail), while the body, rig, weights, kilt
and skinning are clean (stretch 0, QA no FAIL). Part-edit keeps every untouched triangle, weight and normal bit-exact.
- Donor regions (per triangle, frozen in `donor/regions.npz`, debug splat `donor/regions.png`; `gorrim_team.Donor()`):
  body 11,273 · mantle 2,151 (fur, inside body) · helm 966 (dome, band, ribs, rivets, horns) · face 314 (face chart + the
  black mouth-slot chart) · head_other 96 (ears / temples under the rim) · hand_L/R 1,150 each · kilt 2,400 (mail skirt) ·
  beard 7,040 (beard + moustache + braids + rings) · brows 360.
- A role ships PARTS (`save_part` → `parts/<role>/<name>.npz/.json` + `tiles/<tile>_{albedo,orm,normal}.png`) and, face
  only, EDITS (`save_edits`). Overlays have `replaces: []` and sit ON the donor surface (≤ 2 mm, never inside).
- Replacement rules: `face` (Tier B face_mesh) → exact welded seam (`audit_seam`, new_open_edges 0); `helm` → cover audit
  (every hole-rim vertex inside the new helm or ≤ 4 mm from it: `audit_cover`); `beard`, `brows`, `hand_L/R` are separate
  loose components → free replacement (roots buried ≥ 3 mm in the face/chin/donor surface).
- Check: `$PY -I blender/gorrim_team.py --check-part progress/tmp/gorrim_team/parts/<role>` (format, ownership, tiles,
  budget, bones, + edits/seam/cover audits). Preview: `build_hero_gorrim_team.py --preview-role <role>`.
- Weights: `gorrim_team.transfer_weights(P, D, regions=..., bones=[allow-list])` then smoothing; no new bones.

| role (model) | owns regions / parts | tiles (sheet) |
|---|---|---|
| FACE & BEARD (Sol high) | edits face/head_other · parts face_mesh (opt. Tier B, replaces face), face_extra (eyes/lids/lips/teeth), beard (replaces beard), brows (replaces brows), rings | face (body) · beard, brows, rings (groom) |
| HELM & ARMOUR (Sol high) | parts helm (replaces helm), coif, bracers, jerkin (overlays) | helm, armour, jerkin (gear) |
| BODY (Sol high) | parts hands (replaces hand_L/R), belt, boots, tassets (overlays) | hands (body) · lower (gear) |
| TEXTURE (Sol medium, integration) | `blender/gorrim_texture.py` pack_sheets: donor charts → surface, all tiles → 3 sheets, rims, the ONE release | surface, spare |
| RIG & ANIM (Opus high) | `src/anim/clips/hero_gorrim.js` (idle, walk, run, select_stand, + new transition data), `gorrim:` in profiles.js | — |

## Parts, budgets, methods
| part | parent bone(s) | attach rule | method | tris | value group |
|---|---|---|---|---|---|
| body retained (donor) | all | — | donor, untouched | ~13,600 (body+mantle+head_other+kilt) | mail L* 35-45 (texture) |
| face (Tier A edits or Tier B face_mesh) | head | Tier A: same topology; Tier B: exact seam | reshape + re-UV to 576 px face tile; Tier B adaptive subdivision around mouth/eyes | ≤ 6,000 | skin warm ruddy L* 50-58 |
| face_extra | head | buried ≥ 2 mm in sockets / lip line | eyeballs, lid rims, upper+lower lip rolls, dark mouth line (thin, warm, never a slot) | ≤ 1,200 | iris blue, lips L* 40-46 red-brown |
| beard (incl. moustache + 3 plaits) | head, beard_1..3 | roots buried ≥ 3 mm in the chin/cheek/upper-lip surface | card/shell LOCK GROUPS (lens section) over a hidden under-volume; plaits = segmented braid (3-strand twist, ≥ 8 sides) | ≤ 14,000 | copper-red L* 38-48, darker roots, saturated |
| rings | beard_2/3 | sit ON the plaits (0 gap) | 3 knot rings (bevelled band + knot relief in normal) | in beard budget (≤ 600) | brass L* 60-70 metal |
| brows | head | buried 2 mm | tapered tuft cards, flowing outward/up | ≤ 800 | copper-red, darker than beard |
| helm | head | covers the donor hole rim (audit_cover) | hard-surface: dome + brass brow band + cross bands + rivets + NOSE GUARD + horn sockets; horns = tapered rings (≥ 12 sides at tip) | ≤ 7,000 | iron L* 30-40 · brass L* 60-70 · horn ivory L* 72-80 |
| coif | head, neck, chest | ON the neck/shoulders below the rim; under the beard | mail drape shell with thickness, tiling ring normal | ≤ 3,000 | mail dark steel |
| jerkin | chest, spine, clavicle_* | ON the donor torso ≤ 2 mm (ray-fitted like Brann's harness) | leather vest panels front/back + cross straps + studs + shoulder fur trim; open at the mail sleeves | ≤ 5,500 | dark brown leather L* 22-30 |
| bracers | forearm_L/R | ON the forearm, covers the hand seam | banded cylinders, brass knot panel, edge bevels | ≤ 2,400 (both) | leather + brass |
| hands | hand_*, forearm_* | replace donor fists; fingers wrap a 21.5 mm haft at socket_hand_* | 4 fingers + thumb curled on the grip, knuckles | ≤ 5,000 (both) | skin |
| belt | hips, spine | ON the waist (z ≈ 0.705) | wide belt + round KNOTWORK disc buckle Ø 110-130 mm + studs | ≤ 1,500 | leather + brass |
| boots | shin_*, foot_* | ON the donor boots | cross wraps + fur boot tops + brass disc | ≤ 3,000 | dark leather, fur L* 40-50 |
| tassets | hips, kilt_*_1 | ON the mail skirt, weighted to the kilt chains | 3-5 leather panels front/sides with brass edge studs | ≤ 1,500 | leather |
Plan sum ≈ 13.6 + 6 + 1.2 + 14 + 0.8 + 7 + 3 + 5.5 + 2.4 + 5 + 1.5 + 3 + 1.5 = 64.5k max → expect ≈ 58-62k shipped.

## Form targets (measure on sheet_head / sheet_clay / engine close cam; write numbers in notes)
- MOUTH: lips visible front + 3/4 at the 2x head sheet and the select 2x crop: upper lip roll under the moustache, lower lip
  darker red-brown, a mouth line ≤ 3 mm dark core (no region darker than L* 18 wider than 4 mm between nose base and beard;
  the Sept slot is ~25 mm × 6 mm at L* ≈ 3). Moustache: two sweeping lobes from under the nose out and down past the mouth
  corners, ends merging into the beard; no cleft/orifice in the middle.
- BEARD: 10-16 visible lock groups, widths vary ≥ 3:1, lens section, layered short-over-long, strand groove texture along
  each lock; continuous from cheeks (no bare jaw) to the plait roots; three plaits (centre longest, ends ~0.79 m and ~0.86 m
  above the floor like Sept), each ≥ 6 visible braid crossings, a brass ring 2/3 down, a tuft below. Rejection: clay blob,
  equal curtains, tubes, petals, see-through gaps to the mail.
- EYES: both eyes legible at yaw 0/35/90 under the helm brim (brim ≥ 15 mm above the brow top); iris blue, catchlight.
- HELM: nose guard 18-25 mm wide reaching the nose bridge (stops ≥ 5 mm above the nostrils, never hides the eyes); brow band
  30-40 mm with ≥ 14 rivets; cross band front-back + side; horns curve out-up-forward like Sept (keep the silhouette).
- BODY: as wide as tall stays (A-pose span 1.42 vs height 1.43); jerkin makes chest/back a dark leather mass with mail
  only on sleeves/skirt/coif (value groups below); bracers ≥ 1.5× forearm radius.

## Value groups (greyscale, stage camera; ≥ 4 separated)
1 skin + lips L* 50-58 (warm) · 2 beard copper-red L* 38-48 (saturated, the brightest colour mass) · 3 leather jerkin/belt/boots
L* 20-30 · 4 mail L* 35-45 desaturated steel (NOT the near-white of Sept on stage 1) · 5 brass/horn accents L* 60-80 (small).
The texture artist calibrates in the engine (stage 1 + select) — Blender values are only a first guess.

## Sockets / springs
Sockets unchanged (socket_hand_L/R at grip, socket_back). Springs: profiles.js `gorrim.springs: { beard: 0.8, stiff: 1.2 }` —
the anim role re-tunes for the heavier plaits (beard chain beard_1..3; add a beard limit like Seraphine's `hairLimit` only if the
plaits pass through the jerkin/axe; additive opt-in).

## Risks + checks
| risk | check |
|---|---|
| new beard volume vs the two-hand haft and the chest in idle/walk/run/heavy | skinCheck + Duel strips; anim keeps the haft ≥ 30 mm off the plaits; beard weights head + beard chain only |
| helm brim / nose guard hides the eyes | close cam yaw 0/35/90 + select 2x |
| jerkin/tassets vs arms and legs in run/kick/heavy | skinCheck 10 clips × 24 samples, Duel side strip |
| bracers vs the haft / hands | Duel idle + light_1..3 close |
| Tier B face seam cracks | audit_seam + qa_model inconsistent normals near the head |
| 3 materials rejected by the validator/engine | QA critic validates the first multi-material preview at once (BLOCKER line) |
| perf (26.9k → ~60k tris, +2 draw calls) | lead's frozen A/B: Low 1080p ≤ 12 ms (≈1650 Ti), High 1440p ≤ 12 ms (RTX 5070) on stage-1 2P boss |
| washed-out stage look / pale rim on the beard | kcaRimScale per sheet + albedo calibration on stage 1 |

## Acceptance gates (promotion = ALL + clearly better than Sept in the game)
1. `node tools/validate-glb.mjs` PASS on the release; ≤ 68,000 tris (cap 75k).
2. qa_model.py on the release: no FAIL; 0 floating parts/debris; UV distortion ≤ 2 % on the body + gear sheets; padding ≤ 200 px
   @1024 on body/gear sheets; groom sheet stacking expected.
3. skinCheck 0 stretched over idle, walk, run, light_1, light_3, heavy, run_attack (headbutt dash), kick, jump_up, taunt,
   victory, select_stand (24 samples each).
4. Clip contract: all 36 Gorrim clips parse; only the anim role's declared clips changed (tools/scenarios/team/clip_contract.mjs pattern).
5. Mouth + beard form targets met (critic-verified at close cam and select 2x); no failed-shell gallery hit.
6. Engine side-by-side Sept vs r25 (same cameras, `tools/scenarios/team/hero_views.mjs`): better at close 0/35/90, select READY 2x,
   stage-1 2x crop, Duel strip; no pale halo; ≥ 4 value groups in the stage-crop greyscale.
7. Perf A/B frozen: Low ≤ 12 ms every stage × phase where Gorrim appears (stage-1 2P boss is the gate), High 1440p ≤ 12 ms.
Per-part choice allowed at integration (Brann addendum rule): each new part must beat the donor at stage AND close camera.
