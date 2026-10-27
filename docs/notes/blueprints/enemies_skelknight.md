# enemies_skelknight — master blueprint (C2 r22, Skeleton + Hollow Knight team; lead = Claude Opus 5.5)

Item enemies-art-2 (board 6.42, built Sept 2026). Assets: `enemy_skeleton_{white,purple}.glb` (+ alias `enemy_skeleton.glb`
= white), `enemy_knight_{silver,red,gold}.glb` (+ alias `enemy_knight.glb` = silver), `weapon_sword_bone.glb`,
`weapon_halberd.glb`. Tiers are separate GLBs (`tiers.<t>.asset` in src/enemies/types/skeleton.js / knight.js +
src/assets/manifest.js; unchanged this round). Skeleton shield is EMBEDDED (rigid forearm_L).

## Target read (stage camera 1600x900, figures ~190-250 px tall; must also hold at 50 % downscale)
| tier | one sentence |
|---|---|
| skeleton WHITE (basic) | a chunky, big-skulled ivory skeleton: bright bone bars over a BLACK rib void, ember eye pinpoints, brown rag loincloth, round wooden shield and broad bone sword: the brightest figure on screen. |
| skeleton PURPLE (elite) | the same skeleton stained DEEP VIOLET end to end (dark, saturated: a colour mass, never lavender), crowned by a horned dark helm, breastplate scrap and two spiked pauldrons, violet eye glow. |
| knight SILVER (Lt.) | a broad, hollow wall of BLACKENED steel with bright worn edges, an empty black helm with two cold glints, a long pale-blue tabard down the front and a blue crest: dark overall, never pale. |
| knight RED (Col.) | the same dark knight with a deep crimson tabard, red-enamelled pauldrons, brass trim and a tall red crest. |
| knight GOLD (Gen.) | the same dark knight with gilded rims and pauldrons, a royal-purple tabard and the tallest crest (purple plume + gold crown ridge). |

## Identity keeps (DESIGN.md §4 + "Elite ranks"; never change without the owner)
- Skeleton: horde undead, sword + shield, blocks, rises from the ground, crumbles into bones (Enemy.js squashes modelRoot;
  no bone pieces needed). White = basic; purple = elite (Morvane's summons). Ember (white) / violet (purple) eye pinpoints.
- Knight: HOLLOW (nobody inside: empty helm, black void, two faint cold eye glints; no face, skull or skin), plate armour +
  halberd, guards frontal light attacks, can't run. Ranks silver = Lt. (Verdigris), red = Col. (Patina), gold = Gen. (Oxide).
  Regular troops: NO cape, NO tower shield (those are the Captains' boss look, docs/refs/c2/bosses/hollow_knight_captain.png).
- Rig contract: the shipped 33-bone rig (ARCHITECTURE §2: names, hierarchy, A-pose, +Z facing, kilt_ F/B chains of 2),
  heights 1.8 m (skeleton) / 2.0 m (knight; plume/crest may exceed), socket_hand_R (weapon), sword and halberd grip at origin.

## References (docs/refs/c2/enemies/, see skelknight_r1_README.md: what each is FOR / what to IGNORE)
- `enemy_lineup_game_scale.png` — THE KEY SHEET: the five value/colour masses at game scale under dusk light.
- `grave_skeleton_tiers_turnaround.png` — volumes: thick bones, big skull, black ribcage backing, wrist wraps, belt with ring,
  rag loincloth to mid-thigh, round shield on the left forearm; purple = same body, all violet, helm/breastplate/pauldrons.
- `skeleton_closeups.png` — skull planes (heavy brow, deep sockets, grin), ribs over continuous black void, grip, shield face.
- `hollow_knight_tiers_turnaround.png` — chunky layered plate, broad tabard (front panel to the shins, torn hem), belt,
  segmented pauldrons, tiers by tabard colour + trim; Gen. crest taller. IGNORE star medallions, ornament density, capes.
- `hollow_knight_closeups.png` — empty helm (front / 3-4 / side), pauldron layering, gauntlet on a wrapped haft, halberd head.
- Old in-game evidence: progress/shots/enemies-art-2/r2/lineup_both.png (board r2), this round's baseline (below).

## Previous failures (board r1 5.83 → r2 6.42) and what the baseline shows today
- r1: knight plate chalk-white in game = same value as bone; five tiers merge into one white blob; rank only in small tabard patches.
- r2 (largest gap): on stage 1 the Lt. knight and the PURPLE skeleton both read pale lavender-white; bone vs steel and
  white vs purple collapse. Purple skeleton needs a big violet mass; Lt. needs a dark value mass that survives the stage-1 lift.
- ENGINE CAUSE (enemies-art-2 ckpt 13): stage-1 `character.key` albedoFloor 0.3 / liftMax 4 / metalAmbient 2.1 lifts every
  albedo below 0.3 linear luma toward 0.3 and floors metal F0 → mid-values collapse. Authored-dark + saturated survives
  (×4 cap). See blender/skelknight_palettes.py header.
- r22 BASELINE (this plan): `progress/shots/enemies-art-2/r22-team/baseline/lineup/lineup_combo.png` (+ `_50`): stage 1 =
  white and purple skeleton nearly identical pale bone; knights read mid BLUE steel (silver ≈ blue-grey, ranks only by
  tabard/plume/pauldron trim). Form vs refs (`progress/qa/model/enemies_skelknight/0-baseline/*/sheet_tex.png`): skeleton
  SPINDLY (refs are chunky), purple = dusky mauve; knight = blue-grey plate, narrow tabard strip, small crest, no tabard mass.
- QA baseline (qa_model.py, same tool): all 5 bodies FAIL "floating parts": knight 16-18 plate shells 5-6 mm off the hidden
  anatomy body; skeleton loincloth 6.4 mm off the pelvis. Skeleton atlas coverage only 21 % (knight 42 %). Weapons PASS.

## Global
- Heights: skeleton 1.8 m, knight 2.0 m (crest above). Facing +Z glTF (−Y Blender), A-pose, feet on 0.
- Rig: unchanged 33-bone rig per family (skelknight_team.check_glb compares the bone list with the Sept donor).
- Materials per GLB: body (1 atlas: albedo/normal/ORM) + glow (eyes) = 2 draw calls. No third material without the lead.
- ATLAS: **1024²** per tier (proposal D2: enemies are ~200 px tall on screen and never close up; the Sept 2048 maps used 21-42 %
  coverage). Pack coverage ≥ 55 %, padding ≥ 4 px @1024, bake dilation ≥ 8 px. Skull/helm chart 2× texel density.
- Textures embedded WEBP (pipeline.export_glb). kcaRimScale per material via skelknight_team.patch_extras.

## Budgets (exported tris; horde-aware; caps in skelknight_team.BUDGETS)
Perf baseline (Low, 1920x1080, ≈1650 Ti estimate, Sept models, `progress/shots/enemies-art-2/r22-team/baseline/perf_low/`):
stage 2 combat 6.70 / boss 7.85 · stage 3 7.37 / 7.85 · stage 4 6.70 / **9.48** · stage 5 **8.14** / 7.66 ms (limit 12).
Scene triangles are 0.5-1.7 M (environment-dominated), so +3-4k per enemy × ~10 on screen ≈ +35k tris (≈ 2-3 %) and is
affordable; skinning cost scales with vertex count, so the caps stay near ART_PIPELINE's human-enemy 18k.
| GLB | Sept | cap | note |
|---|---|---|---|
| enemy_skeleton_white | 11,437 | **12,000** | the horde unit (stage 2 has 12 spawns, stage 5 11): stay lean, spend on skull/ribs/silhouette |
| enemy_skeleton_purple | 13,304 | **14,500** | + helm, breastplate, 2 pauldrons |
| enemy_knight_silver | 13,239 | **16,000** | remove the hidden anatomy under the plate (it is HOLLOW) and spend it on plate layering + tabard |
| enemy_knight_red | 13,259 | **16,500** | + pauldron flanges, taller crest |
| enemy_knight_gold | 13,267 | **17,500** | + spikes / crown ridge, tallest crest |
| weapon_sword_bone | 1,400 | **2,000** | broader blade, notches, porous holes in the normal map |
| weapon_halberd | 2,600 | **3,000** | crescent axe + top spike + back hook, wrapped haft |

## Parts — SKELETON (owner role in brackets; method = forked Sept SDF script, see Parts interface)
| part | bone(s) | attach rule | method | tris W/P | material / value |
|---|---|---|---|---|---|
| skull + jaw [skeleton] | head | joined to neck | SDF, heavy brow bar, deep sockets, toothy grin over black mouth void; HEAD chart 2× | 2,300 | bone + void |
| eye pinpoints [skeleton] | head | inside sockets, buried | glow mesh (2nd material) | 120 | glow ember / violet |
| spine + ribcage + void core [skeleton] | spine, chest | ribs joined to sternum + spine; void core fills behind ribs (no see-through gaps) | SDF, 5 ribs of 34–36 mm diameter, continuous rounded black void barrel | 2,400 | bone / void (L* ~5) |
| pelvis + belt [skeleton] | hips | belt ON pelvis, 0 gap | SDF + leather belt with iron ring | 700 | bone / leather |
| arms, forearms (two bones), hands [skeleton] | upperarm/forearm/hand L/R | joints overlap ≥ 5 mm | SDF thick bones (radius 1.45× Sept: humerus 47.85→39.15 mm), knobbly joints; fingers on the grip | 2,600 (hands 2×500) | bone |
| legs, feet [skeleton] | thigh/shin/foot L/R | as arms | SDF thick bones (femur 56.55→46.4 mm; tibia 46.4→34.8 mm), bony feet | 1,800 | bone |
| wrist wraps [skeleton] | forearm L/R | wrapped ON the forearm bones ≤ 2 mm | SDF ring stack / bands | 400 | leather |
| rag loincloth [skeleton] | kilt_F/B chains + hips | top edge ≤ 2 mm from belt (Sept: 6.4 mm FAIL) | SDF slab with torn hem, mid-thigh | 700 | cloth (brown / violet) |
| shield [skeleton] | forearm_L rigid | strap ON forearm, 0 gap | SDF disc, plank grooves, iron rim + boss | 900 | wood + iron |
| horned helm [skeleton, purple] | head rigid | sits ON skull, 0 gap | SDF dome seated with 3 mm offset / 8 mm shell + 2 curved horns | 1,100 | iron + horn |
| breastplate scrap [skeleton, purple] | chest rigid | ON ribs ≤ 2 mm | SDF plate | 700 | iron |
| pauldrons L/R spiked [skeleton, purple] | upperarm/clavicle rigid | ON shoulder, 0 gap | SDF flattened dome + 2-3 spikes (no chrome ball: rust crust) | 2×500 | iron |
| colour masses [texture] | — | — | skelknight_palettes.py SKELETON_* | — | see value table |

## Skeleton repair design (r23, Sol)
Target: ivory and deep-violet skeletons with separated long-bone pairs, lobed joint ends and five-toed feet at the stage camera.
The r23 skeleton brief supersedes the r22 uniform shaft-radius target: keep large epiphyses, narrow the shafts and open the gaps.

| changed part | parent / attachment | construction / budget |
|---|---|---|
| forearms / shins | existing forearm / shin tags, joined at joint ends | bowed separated radius-ulna and tibia-fibula; 25–28 mm authored midshaft gaps |
| humeri / femora / joints | upperarm / thigh tags, condyles overlap shafts | tapered chains with paired condyle lobes, budget within shared body 8,500 incl. skull 2,600 |
| ilia | hips, crest penetrates ilium wing | proud butterfly crests, within body |
| feet | foot / toe tags, metatarsals touch tarsal cluster | heel + talus + navicular, five arched rays and knuckled phalanges, within body |
| hands | hand / forearm only, existing grip positions | skeletal metacarpals and 3 phalanges per finger + thumb, 650 each |
| rag / shield | kilt chains / forearm_L rigid | rag 550; shield 1,450: exposed boss, thicker rim and raised rivets over recessed plank grooves |
| elite gear | unchanged bone parents and attachments | helm 1,000, pauldrons 420 each, plate 550 |
| bone sword | existing grip_main / blade_tip | thicker diamond bevel, true recessed fuller, spiral leather wrap and lobed pommel, 1,980 |

Bone painter adds broad joint staining and age breakup; deep-violet shadows use chromatic AO. UVs separate material regions,
retain repair_smear(), give teeth 5× density and skull 2.6×, pack with 5 px gutters, and fill gutters from nearest covered texel
instead of a global brown mean. Same-camera rim .5/.15/0 tests identify the remaining tan contours as the warm engine rim:
purple body/glow rim extras become 0, white body retains .5 (glow 0). Stage-3 compensation changes skeleton palette entries only. Gates: white ≤12k, purple ≤14.5k,
sword ≤2k, same 33-bone rig, no QA FAIL/floating parts, skinCheck 0, stages 1–4 naming and violet hue, model-only perf A/B.

## Parts — KNIGHT
| part | bone(s) | attach rule | method | tris Lt/Col/Gen | material / value |
|---|---|---|---|---|---|
| helm + crest [knight] | head rigid | gorget meets helm ≤ 2 mm | SDF rounded bell with broad vertical opening + recessed void backing; thin sagittal plume fin + crest holder | 2,200 / 2,200 / 2,200 | steel + void + plume |
| eye glints [knight] | head | deep in the void | glow mesh | 100 | glow cold |
| mail under-suit [knight] | all body bones | the visible "body": every plate touches it ≤ 3 mm | tagged simple mail envelope (no anatomical torso/head); only joints show | 1,200 | skin = dark mail (L* ~15) |
| cuirass + gorget + faulds [knight] | spine/chest/hips | ON the under-suit | SDF shells, medial ridge, rolled rims | 2,600 | steel (blackened) |
| pauldrons L/R [knight] | clavicle/upperarm | ON the shoulder; clear the helm in attacks | SDF layered lames (3-4), rank size 1.1 / 1.3 / 1.45 | 2×950 (incl. flanges/spikes) | steel / enamel (rank) |
| arm plate + gauntlets [knight] | upperarm/forearm/hand | ON under-suit; fingers on the haft | SDF rerebrace, couter, vambrace, gauntlet | 2×1,300 | steel |
| leg plate [knight] | thigh/shin/foot | ON under-suit | SDF cuisses, fan poleyns, greaves, sabatons | 2×1,100 | steel |
| tabard front + back [knight] | chest (top) + kilt_F/B chains | top ON the cuirass ≤ 2 mm; hem torn, front panel to mid-shin, ~0.30-0.36 m wide | continuous 0.34 m shell panels, belt overlap, hem 0.36 m; torn bites only at hem | 1,500 | cloth = RANK COLOUR MASS |
| belt [knight] | hips | ON faulds/tabard | SDF band + buckle | 400 | leather |
| colour masses [texture] | — | — | skelknight_palettes.py KNIGHT_* | — | see value table |

## Parts — WEAPONS (separate GLBs, grip at origin, blade/haft along +Y, nodes grip_main / grip_offhand / blade_tip)
| weapon | owner | target | tris |
|---|---|---|---|
| weapon_sword_bone | skeleton | broad porous ivory BONE blade (not steel), notched edge, knuckle-bone pommel, wrapped grip; blade 0.11 m at root (1.83× Sept), 52 seeded shallow pores | ≤ 2,000 |
| weapon_halberd | knight | crescent axe blade + top spike + back hook, langets, leather-wrapped haft, dark steel head with bright edges | ≤ 3,000 |

## Form targets (measure on sheet_clay / sheet_tex at the QA camera and write the numbers in your notes)
- Skeleton: bone radius (upper arm / thigh / shin) ≥ 1.4× the Sept SKEL radii; skull width ≥ 0.20 m (ref: 1/6.5 of height);
  ribcage: 5 ribs, rib thickness ≥ 22 mm (r22 authored 34–36 mm), gaps between ribs show the black void (no see-through); stance width = shoulder width. R22 measured skull 0.2546 m, ankle stance 0.410 m, rag hem 0.670 m; final sheet measurements recorded in Skeleton checkpoints.
- Knight: shoulder span incl. pauldrons ≥ 0.78 m (silver) / 0.84 / 0.90; tabard front panel width 0.30-0.36 m, hem at
  0.30-0.45 m above the floor; crest height above helm: 0.08 / 0.16 / 0.24 m (Lt / Col / Gen); helm opening = black void
  only (no face/skin) from front, 3-4 and side; plates ≤ 3 mm from the under-suit (qa_model floating = 0).
- Silhouette test (both): a solid-black silhouette of each tier at 200 px height is recognisable as its family, and the five
  silhouettes differ (skeleton thin-limbed + shield disc; knight broad + halberd + crest height ladder).

## Tier value / colour table (screen values at the stage camera; dominant mass; CIE L*, LCh hue°, chroma)
Measured with the lineup scenario (`tools/scenarios/team/enemy_lineup.mjs`, writes s<N>_luma.json for whole-figure stats;
pick the dominant mass by a picker/mask on the 2× crop). Data: `blender/skelknight_palettes.py` TARGETS (texture artist).
Calibration (r22 texture): `progress/shots/enemies-art-2/r22-team/texture/calibration.md` reports foreground-only
per-pixel median L*/h/C; the stock box means include background. IMPORTANT: actual stage1.js/stage2.js override the
named presets to albedoFloor=0, liftMax=1, key intensity=1.2, metalAmbient=.6. The preset's .3 floor is not active in
these stage captures. Targets below remain the acceptance gates; palette/bake measurements are recorded separately.
Phase-A candidate C: palette SHA256 `6f119513000bd508c468c1cb47720f3a1b0a382f932cb2385154ffbe3e6a84a9`,
RIM skeleton=.5 / knight=.25. Graded Sept donors self-name 5/5 at50% on both stages; strict cloth/gold and stage-2
violet value gaps remain. Exact flags/mass medians: `progress/qa/model/enemies_skelknight/texture/phaseA/material_targets.json`.
These are colour-range donor approximations; semantic painter rebakes and the critic's shuffled test are phase-B gates.
Phase-B frozen palette D: SHA256 `fbd5cb2d3fa2195373f7f407b21a5fc808c06f09edb52299bc82a665782d2c82`.
Skeleton palette values and both RIM settings are unchanged from C; only knight colours/material values changed.
Actual-mesh probes: `texture/phaseB_probe/` and `texture/phaseB_D/` under the r22-team shots directory. Final release
acceptance is recorded separately in `progress/qa/model/enemies_skelknight/texture/phaseB/material_targets.json`;
probe medians do not substitute for release gates, and the critic's blind result remains independent.
Phase-B result: ivory/violet meet both-stage colour gates; knights remain below strict cloth/gold value targets,
with Lt. stage2 cloth hue and Gen. stage1 purple chroma gaps. Artist names5/5 at50% on both stages; shuffled input
is complete at `progress/shots/enemies-art-2/r22-team/texture/blind/lineup_combo_50.png` (independent critic pending).
All five body sheets have overlap0/padding0; coverage19–30% remains below55% with the lead's texel-quality exception.
| tier | dominant mass | stage 1 dusk: L* / hue / C | stage 2 mist: L* / hue / C | baseline s1 / s2 (whole-figure, approx.) |
|---|---|---|---|---|
| skeleton white | ivory bone | 68-84 / 55-90 / 10-30 | 70-86 / 60-95 / 8-28 | 40.8 h50 / 42.7 h86 |
| skeleton purple | violet bone | **24-40 / 285-325 / ≥ 25** | 26-42 / 280-320 / ≥ 22 | 34.7 h13 C13 / 36.4 h63 C9 (= not violet) |
| knight silver (Lt.) | dark steel; pale-blue tabard | steel 18-34, C ≤ 12; tabard 45-62 / 230-265 | steel 20-36; tabard 48-66 / 230-265 | 27.3 h311 / 29.7 C1.5 |
| knight red (Col.) | crimson tabard + pauldrons | 28-45 / 10-40 / ≥ 40 | 30-46 / 10-40 / ≥ 38 | 29.4 h11 C16 |
| knight gold (Gen.) | purple tabard + gilded trim | tabard 22-38 / 285-320; gold 60-78 / 65-95 | +2 L* | 27.0 h33 C13 |
Pair rules: white vs purple skeleton ΔL* ≥ 30 AND hue apart; Lt. steel ≥ 35 L* darker than white bone; the purple skeleton
and the Gen. tabard may share hue (family silhouette separates them) but the Gen. must show gold. ≥ 4 greyscale value groups
per figure (ART_PIPELINE §4.1): skeleton = bone / void / leather-cloth / iron-wood; knight = steel / edge highlights / tabard / void.
**50 % test:** stage-1 and stage-2 lineup crops downscaled to 50 % (`lineup_combo_50.png`); the QA critic names all five tiers
in a SHUFFLED order (`SK_ORDER=...`) without the key: 5/5 on both stages.

## Sockets / springs
- Sockets unchanged: socket_hand_R carries the weapon via the manifest (`weapon_sword_bone` / `weapon_halberd`); the
  skeleton shield stays embedded on forearm_L. Weapon GLBs keep grip_main at origin (halberd: butt below origin by design;
  its validate "blade along +Y" FAIL is the known polearm exception).
- Springs: kilt_F/B chains (KILT_CHAIN 2) drive the skeleton loincloth and the knight tabard panels (charkit.skin_kilt).
  Profile entries `skeleton:` / `knight:` in src/anim/profiles.js are ADDITIVE (today both use DEFAULT_PROFILE): kilt gain
  so the long tabard swings but never passes through the greaves (anim role).

## Risks + checks
| risk | check |
|---|---|
| colour targets fail on stage 1 because of the albedo floor | texture artist's engine calibration (recoloured donor GLBs) in the first 20 min; fallback = decision D1 (opt-in per-material floor extra) |
| Sept bake is slow (knight release took ~2 h on the old machine) | each builder times ONE `--fast` tier build in its first 15 min and reports it; release at 1024 (D2); integration runs both families in parallel |
| tabard vs legs in walk / sweep / chop | skinCheck over the knight's moves (heavy, run_attack, light_3, light_1, walk) + side capture |
| shield vs pauldron / ribs, sword vs loincloth | skinCheck skeleton (idle, walk, light_1, light_2, heavy, run_attack, jump_attack, death_stab) + 3-4 showcase |
| removing the knight's hidden anatomy breaks weights | part_weights / transfer from the Sept body as before; stretch QA in the build + engine skinCheck 0 |
| tier gear floats (Sept: 16-18 floating shells) | qa_model floating parts = 0 on every tier |
| purple skeleton reads as Gen. knight's purple | lineup 50 % blind naming; family silhouette test |
| a new third material / 2048 maps in a horde | skelknight_team.check_glb: ≤ 2 materials, caps |
| perf | integration: same-session model-only A/B, Sept vs new GLBs, Low 1080p + High 1440p, stages 2-5 combat + boss |

## Acceptance gates (per GLB; per-tier promotion allowed, but a family's tiers should move together when possible)
1. qa_model.py on the release GLB: no FAIL (budget, floating parts 0, inverted 0); WARNs explained.
2. `node tools/validate-glb.mjs <glb>` PASS (halberd: the known polearm +Y exception only); `skelknight_team.py --check-glb` ok
   (cap, ≤ 2 materials, kcaRimScale, bone list = Sept rig).
3. skinCheck 0 stretched over each family's gameplay clips (skeleton: idle, walk, light_1, light_2, light_3, heavy, run_attack,
   jump_attack, death_stab, guard, blocked, knockdown, getup; knight: idle, walk, light_1, light_3, heavy, run_attack, guard, blocked,
   knockdown, getup), 24 samples each, all tiers.
4. Perf, same-session A/B Sept vs new (only the 7 GLBs differ): Low 1920x1080 every measured stage × phase ≤ 12 ms on the
   ≈1650 Ti estimate (baseline max 9.48) and High 2560x1440 ≤ 12 ms raw RTX 5070; stages 2, 3, 4, 5 combat + boss.
5. Tier value/colour table met on stage 1 AND stage 2 (dominant masses within range) and the 50 % blind naming 5/5.
6. Identity keeps (hollow helm, no cape/tower shield, white/purple, Lt./Col./Gen. colours, sword + shield, halberd).
7. Clearly better than Sept in sheet_tex / sheet_clay AND in the game (lineup stage 1 + 2, showcase 3-4), judged by the QA
   critic and the integration lead side by side. Otherwise keep the Sept GLB for that tier and report.

## Parts interface (decision: REBUILD by forking the Sept SDF builders; not a part-edit of the GLBs)
Why: the gap is whole-body form (spindly skeleton, plate over a hidden body, missing tabard mass) plus colour, the Sept
scripts are already parametric (one function per part, TIERS lists, PAL/TIER_PAL), the GLBs are 11-13k tris with no
geometry worth keeping vertex-for-vertex, and each family has ONE builder, so nobody merges another builder's triangles.
1. FORKS (copies; the Sept scripts and their default public/ outputs stay untouched): `blender/build_enemy_skeleton_team.py`
   + `blender/build_weapon_sword_bone_team.py` (skeleton specialist), `blender/build_enemy_knight_team.py` +
   `blender/build_weapon_halberd_team.py` (knight specialist). Forks write ONLY to `--out` (default
   progress/tmp/skelknight_team/<family>/<role>/...; `skelknight_team.guard_out` refuses public/).
2. ONE BASE + TIER DRESSINGS per family: body sculpt → LO → weights → UV pack happen ONCE; tiers differ only by their
   dressing list (TIERS dict: extra gear parts, packed in atlas boxes reserved for every tier's gear) and their palette.
   Same rig, same base weights, same base triangles in every tier.
3. PALETTES: `blender/skelknight_palettes.py` (texture artist owns) holds BASE + TIERS per family with the Sept painter keys;
   builders call `skelknight_team.tier_pal(family, tier, defaults=<their PAL>)` instead of their local TIER_PAL, so colour
   work runs in parallel with form work. A builder adds keys for NEW parts in its own defaults; the texture artist overrides.
4. Shared helpers `blender/skelknight_team.py` (lead owns; tested `--selftest`): out_dir/guard_out, tier_pal, BUDGETS,
   check_glb, patch_extras (kcaRimScale), write_status (critic loop), promote (lead only, SHA records, alias copies).
5. Merge/integration = run the two forks with `--release --out progress/tmp/skelknight_team/release/` once each (in
   parallel, 2 Blender slots) with the frozen palette → patch_extras → check_glb → validate → qa_model → engine → perf →
   promote per tier.
Donor snapshot (Sept, read-only, for A/B and rig checks): progress/tmp/skelknight_team/lead/donor/ (+ donor.sha256).


## Fix round r23 — knight forged plate (Sol)
Target: the existing five rank masses, with domed articulated shoulder caps, overlapping bevelled plate on the limbs,
a ridged cuirass and flared fauld; the empty great helm has a brow and shaped cheek plates. References remain
`hollow_knight_tiers_turnaround.png` and `hollow_knight_closeups.png`; no face/cape/shield or rig changes.

| changed part | parent / attachment | construction | triangle allocation |
|---|---|---|---|
| cuirass, fauld, cuisses, greaves, couters, poleyns | existing tagged body / ≥5 mm union into mail | shaped SDF plates, stepped overlapping sections, 6–8 mm edge rolls, projected rivets | body 9000 |
| shoulder cap + two lames per side | rigid upperarm / cap penetrates shoulder, successive lames overlap | oriented domed cap and tapered articulated plates; forged bright rolled edges | 1050 silver / 1150 red / 1350 gold each |
| great helm | head / shell and void backing connected, gorget contact | faceted bell, brow ridge, cheek plates and black eye opening; engraved rim rivets | 2300 / 2400 / 2600 |
| hands / tabard | original forearm+hand and kilt chains | existing geometry and weighting; tabard brighter pale blue for stage 4 | 2×520 / 1400 |
| halberd pennants | existing unchanged weapon nodes | one geometry with separate pale blue, crimson, purple-gold baked variants | ≤3000 each |

Caps remain 16000/16500/17500; two final atlas materials including glow, 1024 maps, existing UV distortion repair.
Reject floating parts, skin stretch, tubular shoulder cut ends, yellow diffuse gold, merged ranks, or a clipped weapon head.
Evidence: same-camera r22/model-only baseline, stages 1–4 with shuffled 50% row, showcase 0/45/90 and 4× helm/shoulder/halberd crops.
