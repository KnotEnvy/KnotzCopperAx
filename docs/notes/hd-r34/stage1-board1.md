# Stage 1 HD — critic board round 1 (2026-10-31)

Pack: progress/qa/board-c2/hd-stage1-r1/ (release 979774fb). Five seats, PASS = 3+ seats with every axis ≥ 8 + blind parity.

| seat | verdict | avg | craft | light | read | juice | brief | innov | blind (ours / Trine 5 / Golden Axe) | largest gap |
|---|---|---|---|---|---|---|---|---|---|---|
| sonnet (medium) | FAIL | 6.8 | 7 | 7 | 7 | 7 | 7 | 6 | 7 / 9.5 / 7 | ground: murky brown-purple field, thin pale ridge lines, snow-white patches, no material identity |
| opus (medium) | FAIL | 6.83 | 7 | 7 | 7 | 7 | 7 | 6 | 6 / 9 / 7 | lane: two full-width straight strips at the same height on all 3 screens; ruts read as raised pale berms; ash = flat pale decals |
| sol (medium) | FAIL | 7.5 | 7 | 7.5 | 8 | 7.5 | 8 | 7 | 7 / 9 / 8 | gutted hut (s1) reads as dark construction scaffolding: regular truss grid, thin lattice walls, interiors without mass |
| terra (medium) | FAIL | 6.67 | 6 | 7 | 7 | 7 | 7 | 6 | 6 / 9 / 8 | lane: two near-parallel raised edges, repeated stripe layout at game size |
| haiku (high) | FAIL | 6.0 | 6 | 7 | 7 | 5 | 6 | 5 | 7 / 8 / 6 (mapped by orchestrator; key A = ours) | lane: ruler-straight bands, no trough depth, same layout on s0 and s2 |

Median (board_median): craft 7, lighting 7, readability 7, juice 7, brief 7, innovation 6, **avg 6.83, 0/5 PASS**.
Blind: ours below Trine 5 on every seat; vs Golden Axe: below on 3 seats, equal on sonnet, above on haiku.

Score context for the owner: the Low item lookdev-stage1 last scored 7.58 on the older three-seat board. Every seat this
round says the High tier clearly beats Low side by side (huts, interiors, stones, per-screen dressing, grass; stripes
gone in close-ups), so the lower absolute number reflects the five-seat board (Terra and Haiku score lower) and the
High-tier framing against Trine 5, not a regression. Same-family seats: sonnet 6.8, opus 6.83, sol 7.5.

## Consensus gaps → the one fix round
1. **Lane (4/5 largest gap, 5/5 mention).** At the grazing game camera the rut network reads as two pale, nearly straight
   lines crossing the whole frame at the same screen height on all three screens. Cause (orchestrator check of
   tools/author-stage1-lane-hd.py): the two wheel routes wander only about ±0.5 m in z, which the grazing camera
   compresses to a few pixels; the +4.8 cm proud shoulders and lip dust catch the light as pale berms. Ash patches read
   as flat pale-lilac decals (even "snow"). → Fable lane re-sculpt (F1).
2. **Dark set / fighter contrast / flat haze (sonnet, opus, sol).** Fighters mid-brown on mid-brown ground, no rim
   separation; hut interiors near-black; flat purple haze; no volumetric light compared with Trine 5. → Opus (F3).
3. **Gutted hut hut_5 reads as scaffolding (sol largest; terra/sonnet on huts).** Regular truss grid, thin lattice walls,
   no interior mass. → Fable hut_5 rework (F2).
4. Secondary: watchtower base fire = flat sprite cards (haiku); dark props lose material identity (sonnet, sol); some
   stones blocky (terra, sol); thatch streaky/regular courses (sonnet, terra). Boss-crowd overlap is gameplay (not ours).
   Melee clip spikes at 0.83 s / 1.45 s are hit-stop leads, not verified defects.
