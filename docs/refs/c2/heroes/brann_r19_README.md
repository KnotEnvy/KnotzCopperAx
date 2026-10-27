# Brann Stormhewn — r19 builder references

Generated with the built-in image generation tool and visually reviewed on 2026-10-26. Reference only: never ship these images or use them as textures, decals or UI. DESIGN.md and the owner-approved brief take precedence. Each PNG has a sibling `.prompt.txt` containing the exact generation/edit prompt.

## Non-negotiable identity

Brann is a 1.95 m bronze-skinned, heavily built barbarian swordsman in his mid-30s, with a completely clean-shaven face, a thick black swept-back mane, dark leather X-harness with central bronze disc, grey-brown wolf-fur shoulders, bronze bracers, crimson tartan kilt, fur belt and boot tops, and dark leather boots. No beard, moustache or stubble.

Scar placement is anatomical: one thin pale scar splits his LEFT eyebrow (viewer-right in a front view); one crosses his RIGHT cheek (viewer-left in a front view). The generator repeatedly misplaced the eyebrow scar. **No sheet is authoritative for scar placement.** Apply the written placement above, remove extra scratches, and keep healed scars thin and pale.

| Sheet | For | Ignore / builder guidance |
|---|---|---|
| [brann_r19_fullbody_turnaround.png](brann_r19_fullbody_turnaround.png) | Front, three-quarter, side and back costume/proportion reference in relaxed A stance; primary identity anchor. | Ignore scar positions, ornamental medallion motifs, extra belt plates and tiny rivet details. Bronze disc and broad X straps are the required forms. Perspective makes this a proportion reference rather than an orthographic tracing template. |
| [brann_r19_mane_turnaround.png](brann_r19_mane_turnaround.png) | Front, three-quarter, profile and back mane volume, raised crown, swept roots, flattened layered locks and long tapered ends. | Ignore scar placement and fine painted hair marks. Consolidate secondary subdivisions into 8–12 primary lock groups of varied width and length. Warm brown/gold edge highlights are lighting; the hair material stays black, matte-to-satin. Do not turn curled edge silhouettes into hollow root arches or petal clumps. |
| [brann_r19_face_closeup.png](brann_r19_face_closeup.png) | Front, three-quarter and profile facial planes: full cheeks, heavy brow, deep-set eyes, straight nose, square chin/jaw, smooth clean-shaven skin. | LIMITED APPROVAL: facial form only. The final edit still leaves the eyebrow scar on the wrong side and faint unwanted marks; discard ALL image scar placement and follow the written anatomy above. Two retries exhausted. Do not interpret chin shading or painted skin texture as facial hair. |
| [brann_r19_pauldrons_closeup.png](brann_r19_pauldrons_closeup.png) | Front, large side and back views of continuous shoulder-pelt volume, deltoid coverage, overlapping tapered tufts and harness attachment. Side silhouette is the priority for the game camera. | Ignore scar placement, decorative buckles/medallions and individual painted microtufts. Build connected wolf pelt with varied sculpted tuft groups lying down/back; do not copy edge highlights as spikes or turn overlapping tufts into feathers, scales or identical repeated pellets. |
| [brann_r19_poses.png](brann_r19_poses.png) | Left to right: idle two-handed diagonal carry, walk mid-stride, run one-handed trailing carry with off-arm pump, planted two-handed guard. Use for readable arms/elbows, sword weight and body intent. | Ignore facial scar placement, tiny finger details and decorative ram-guard variations. Walk counter-rotation is subtle: preserve opposing shoulder/hip rotation in the rig. Keep Grudgebrand's broad steel blade, fuller, bronze ram crossguard and long leather grip consistent across animations. These are key-pose guides, not a complete animation cycle. |

## Generation provenance and review

- Fullbody used `progress/shots/art-pipeline-brann/r4/comparison.png` (original rows for identity) and `brann_head.png` (face planes/mane volume only; beard explicitly excluded).
- Mane and pauldrons used those two inputs plus the approved r19 fullbody sheet. Poses used only the approved r19 fullbody sheet.
- Face attempt 1 used the original two references plus r19 fullbody; rejected for stubble and wrong scars. Face attempt 2 used only r19 fullbody; rejected for wrong scars. Both PNGs and exact prompts are in `_rejected/brann_r19_face_closeup_attempt{1,2}.*`.
- Final face used attempt 2 as its edit input, targeting scar correction. Skin is clean-shaven, but scar laterality remains incorrect; retained at the requested filename with the explicit facial-form-only restriction above. This is a known unresolved limitation, not an approved scar design.
- All five final sheets were visually inspected. No text, logos or watermarks observed. Two discarded attempts; no more than two retries for any sheet. No commits made.
