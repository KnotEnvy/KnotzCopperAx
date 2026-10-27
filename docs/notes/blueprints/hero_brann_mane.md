# hero_brann mane — blueprint (skill test iter 5, GPT-6.1 Sol)

TARGET READ (stage camera 1600×900): a thick swept-back black mane with a raised, broken crown silhouette and layered, tapering locks behind the ears, distinct from the cream shoulder pelts.

IDENTITY KEEPS: clean-shaven bronze face, scar, long black hair, crimson tartan kilt, leather harness, dimensions, face/body/pauldron geometry, rig and sockets. Remove only verified floating debris and degenerate triangles outside the mane.

REFERENCES: `docs/refs/c2/heroes/brann_head.png` for crown VOLUME, sweeping flow and unequal overlapping lock shapes ONLY; ignore beard, face, costume, lighting and proportions. Baseline `progress/qa/model/hero_brann/` and owner r18 notes document the thin straight ribbon failure.

GLOBAL: existing approximately 2 m hero; +Z glTF facing; existing A-pose and bone hierarchy. Deterministic seed 518. Preserve all non-mane vertex positions/weights and atlas colours. Use a targeted existing-GLB build mode so a face/body remesh cannot drift.

BUDGET: total ≤75k; mane ≤16k (target 10–13k); existing three 2048 maps, one opaque material. Preview/fast/release target scratch output, then promote only after game checks.

| part | parent | attachment | method | tris budget | material/value | notes |
|---|---|---|---|---:|---|---|
| scalp under-shell | head | original scalp retained, new roots penetrate ≥5mm | existing scalp + overlapping root shells | existing | black near L*20 | no new skin-tight outer cap |
| crown fan | head, hair_1 below occiput | roots buried in original scalp; fan overlaps from central crest outward | 5 asymmetric closed elliptical shells, 25–48mm half-width, 13–24mm thickness | 5,600 | dark blue-black, rough .78–.91 | crown 35–60mm above old crest; stagger apex and sweep laterally/back |
| temple sweeps | head → hair_1..3 | roots behind brow/ear, buried in adjacent crown/root surfaces | 4 shorter shells, unequal widths/lengths, sweep around exposed ears | 3,500 | matte-to-satin rough .76–.90 | keep face and shoulder front clear |
| nape underlocks | head → hair_1..3 | root inside crown overlaps, layered underneath | 3 offset closed shells, broad/medium/narrow, curved outward then inward | 2,400 | darkest roots, rough .84–.93 | staggered pointed tips and shadow gaps; no straight curtain |
| body/kilt cleanup | original bones | retain all surviving geometry | delete true isolated debris ≤8 tris, dissolve zero-area faces | subtract only | original | audit before/after counts; no body rebuild |
| atlas seam repair | existing atlas | original UV charts | shrink each non-hair chart into its own dilated colour gutter, preserving texture samples | 0 | original maps | ≥4px separation at 2048; bake/transfer dilation ≥8px |

LOCK OVERLAP: central crown is tallest, next two fan sideways; outer crown starts lower and sweeps back; paired temple layers cross in depth, and nape underlocks fill the back without matching lengths. Tips taper over the final 35–50% with gentle S curves. Each lock starts narrow inside the scalp; no exposed blunt root caps. No SDF hair and no alpha cards.

MATERIAL: preserve bronze/black leather/crimson/cream value groups. Procedural strand-group detail follows longitudinal flow, irregular broad groups plus fine fibres, low normal strength. Assign distinct longitudinal texture lanes to locks for roughness variation. `kcaRimScale` .14 remains the existing one-material value; no shared shader changes.

SPRINGS: keep all existing hair_1..3 bones/positions and profile; roots rigid to head, smooth transition down nape to existing hair chain. No arm/clavicle weights on the mane. No rig or animation edits.

RISKS + CHECKS: root attachment → automated true-distance QA and four head views; thick shell/pelt intersections → side clay and close game views; sword carry → Duel idle/run/stop strip at 30fps; deformation → skinCheck 24 samples each in idle/walk/run/light_1/heavy/jump_up/taunt/knockdown; stage readability → stage1 1600×900; performance → same-session frozen old/new stage1 2P boss A/B, Low1080p ≈1650Ti ≤12ms and High1440p raw5070 ≤12ms.

PROMOTION: compare corrected same-tool baseline/new head+clay and engine panels. No FAIL; every WARN explained. If visual or perf gates fail, retain r18 public GLB and keep candidate in scratch. One release export/texture bake only after fast QA.


## Implemented allocation and review

The layered candidate uses a 960-triangle crown under-volume, five 840-triangle short crown locks (4,200), four 840-triangle temple locks (3,360), and three 840-triangle nape locks (2,520): **11,040 mane triangles**, within the 16k cap. The nape allocation is 120 above the initial 2,400 estimate, reallocated from the crown headroom. The under-volume stays rigid to head; visible lower locks blend only through existing hair_1..3. Retained non-mane geometry is 39,408 triangles, with 1,310 debris/degenerate triangles removed from the 40,718 source non-mane triangles.

The one release is **not promoted**: the raised crown and staggered tips improve individual objectives, but petal-shaped frontal roots, thick arching side locks and oversized rear gaps do not clearly beat r18 in-game. Padding is reduced, not fully cleared. Candidate remains in `progress/tmp/brann_skilltest/release/`; public r18 stays intact. See `progress/shots/art-pipeline-brann/r5-skilltest/SKILL_FEEDBACK.md` for the method limitations and concrete skill edits.
