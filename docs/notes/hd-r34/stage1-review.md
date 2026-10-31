# Stage 1 HD — orchestrator verdicts per deliverable (read by D2, the integrator)

Rule for every item: it ships on High only if it beats Low at the game camera AND in the close-up; otherwise the Low
version stays (the placement layer's built-in fallback). D2 makes the final in-scene call against this list and records it.

| Deliverable | File(s) | Verdict | Notes |
|---|---|---|---|
| B2 stones + chips | progress/tmp/hd-s1-kit/release/env_stage1_hdx_stones.hd.glb (sha 7464066e…) | **APPROVED** (2026-10-30) | 8 plane-cut fractured stones 2.7k each + 4 chips; speckled mineral albedo, strata on two. Cool grey reads bluish under the dusk light: add soot/moss/earth tint toward the ground and in crevices (vertex colour or material), never an albedo lift. Pass 1 (wood-grain lumps) is rejected for good. |
| B2 props | env_stage1_hdx_props.hd.glb (sha 7d700443…) | **APPROVED** | cart (side boards, wheel off), barrels (seam fixed), 3 distinct crates, tied/split sacks, charred beams, tools, pot shards. Keep them off the walkable lane centre; never stand a tool upright in the lane. |
| B2 watchtower | inside env_stage1_hdx_palisade.hd.glb | **APPROVED** | 23k tris, deck, railings, ladder, broken truss; fx_flame_* anchors. |
| B2 stakes + rails + breach | inside env_stage1_hdx_palisade.hd.glb (sha c2498691…) | **CONDITIONAL** | Builder self-rejected (smooth/regular under dusk light). The palisade is mostly a backlit silhouette: D2 places the HD stakes densely with height ±25 %, lean ±6°, gaps and a breach, then compares with the Low procedural palisade at the game camera on all 3 screens. Ship whichever reads better; the HD watchtower ships either way. |
| C lane pass 1 | progress/tmp/hd-s1-ground/release-pass1/ | **REJECTED** | uniform dark red clay plane at the game camera; C2 rework running. |
| C2 lane + trees | progress/tmp/hd-s1-ground/release/ (after C2 reports) | pending | |
| A huts pass 1 | progress/tmp/hd-s1-huts/release-pass1/ | **NOT ACCEPTED as a whole** | hut_3 roof silhouette regressed; thatch darker/flatter than Low; loaf-row foundations. A2 rework running. |
| A2 huts | progress/tmp/hd-s1-huts/release/ (after A2 reports) | pending | |
