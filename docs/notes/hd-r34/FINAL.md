# High-detail stages (r34) — FINAL notes per stage

## Stage 1 "Ashen Wilds" (pilot) — finished 2026-10-31, awaiting the owner's review

**Outcome:** the High-detail tier is live on the High preset (branch hd-stages-r34, commits 979774fb release + 2c016f73
fix). The board did not pass it: 0/5 in both rounds, median 6.83 → 6.83. Every seat says it clearly beats Low side by
side, and the specific fixes were confirmed; the seats moved on to the next weakest things (below). Low is unchanged.

| item | board | median avg | PASS seats | per seat (sonnet / opus / sol / terra / haiku) |
|---|---|---|---|---|
| Low tier (lookdev-stage1) | older three-seat board | 7.58 | FAIL | — |
| High tier, board 1 (release 979774fb) | five seats | 6.83 | 0/5 | 6.8 / 6.83 / 7.5 / 6.67 / 6.0 |
| High tier, final board 2 (fix 2c016f73) | five seats | 6.83 | 0/5 | 6.8 / 6.83 / 7.33 / 7.0 / 6.0 |

Blind (ours / Trine 5): below on every seat, both rounds. Versus Golden Axe, round 2: above (sonnet), equal (terra),
below (opus, sol, haiku). The 7.58 → 6.83 change is not a regression: different board (five seats; Terra and Haiku score
lower) and a High-tier framing against Trine 5.

**Panels (start vs final, same URL/warm):** progress/shots/hd-stage1/F3/panels/three-way-s{0,1,2}-2P.png (baseline |
board 1 | final), 2560x1440 finals progress/shots/hd-stage1/F3/panels/high1440/, close-ups (Low | board 1 | final)
progress/shots/hd-stage1/F3/panels/closeups/. Board records: docs/notes/hd-r34/stage1-board1.md, stage1-board2.md.

### What ships on High (public/assets/models/, src/assets/manifestHd.js stage1 block)
| file | MB | sha256 (prefix) | from |
|---|---|---|---|
| env_stage1_kit.hd.glb + .json | 45.8 + 0.4 | 9cd73b9d / ebba12fc | A2 huts (Sol max) + F2 hut_5 rebuild (Fable) |
| env_stage1_hdx_stones.hd.glb | 20.8 | 7464066e | B2 (Sol xhigh) |
| env_stage1_hdx_props.hd.glb | 22.1 | 7d700443 | B2 |
| env_stage1_hdx_palisade.hd.glb | 15.9 | c2498691 | B2 (ships for the watchtower only; the Low stake wall reads better) |
| env_stage1_hdx_lane.hd.glb + .json | 46.2 + 0.0 | 12a74183 / 59dba3ec | C2 (Sol xhigh) + F1 per-screen rut re-sculpt (Fable) |
Code (High only): src/levels/stages/stage1/hd*.js incl. hdLook.js (F3 lighting), hdMargins.js (D2). Kept Low on High:
dead trees, palisade stake wall. AO off. HD download 144.3 MiB (budget 150).

### Gates (final)
- High: native 2560x1440 raw RTX 5070 max 2.24 ms (reveal 1.82, combat 2.10, cast 2.11, boss 2.24), VRAM ≤ 1205 MB,
  eviction frees 358 MB per stage change, fallback OK (the tool's stall arm expects 1 warning; the live set warns once
  per HD file = 5; 0 errors). Cold load on this WSL box ~110 s vs 78 s Low-assets (shader compiles; the HD job is ~2 s).
- Low unchanged: lowproof all 5 stages vs 979774fb ledger 10/10, static 81/81, captures PASS; live ledger/static PASS;
  Low perf max 9.29 ≈1650 Ti (last run at the D1 step; no code Low loads changed since). 0 page/console errors throughout.

### What the final board says is left
1. Ground value/colour: one low-contrast brown lane band at the same screen height on all three screens; flat ash.
2. Shadow floor: near-black environment shadows hide wood/stone/cart construction.
3. Grade/haze: the mid-ground mauve veil reads cold violet, not blood-red dusk.
4. Fighter separation on s0/s2 (Gorrim's grey-brown armour on brown ground).
Items 2-3 are frame-level light/grade work; a fire-lit haze was not built because the fog is one shared shader patch
(three.js caches compiled programs), so it needs an engine-level opt-in first.

### Lessons for the next stages
- Fixing the named gaps did not move the score: the seats re-anchor on the next weakest thing. Plan the frame-level read
  (value structure, grade/haze colour, shadow floor, fighter separation, per-screen ground layout) in the blueprint and
  gate it before the asset builds, not after the board.
- All three Blender builders needed a build-phase rework (rule 12: budgets are targets for visible detail; neutral-light
  sheets). The close-up gate at the stage camera caught every regression.
- Run each perf gate once (owner rule 13): High costs ~2.2 ms of 12 at 1440p, so heavier lighting is affordable.
- Board packs: the runner's own crops mislabelled objects in round 1; close-up triples from the release step are the
  reliable close-up evidence.

### Open items (not Stage 1 blockers)
- Tooling: highgate's stall arm should expect one warning per HD file; lowproof leaves its base worktree registered;
  lowproof (d) cannot build bases ≥ 12a689bf (hdRender imports n8ao by relative path; the worktree has no node_modules).
- Pre-existing on Low (not HD): each stage cycle adds ~50 GPU textures (likely renderer.clearEnv not disposing
  textures) — a future perf item; Low is frozen in this program.
