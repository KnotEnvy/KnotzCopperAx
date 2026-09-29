# Resume point (2026-09-28)

## State
Chapter 1 plays end to end (git tag `chapter1-e2e`). A full run goes title → select → 5 stages + 4 Thieves' Night camps → all 5 bosses → ending → ranking → high score, in 1P and 2P. Duel mode is deferred.

To play or check it: `npm run dev` (or the app's `dev` preview), then open http://127.0.0.1:5173/. `?mode=bench` shows the benchmark card, and `&perf=1` shows the frame-time overlay.

Performance (validated contention-robust harness `tools/perfbench.mjs`; see `docs/PERF.md`):
- Estimated worst-phase GPU time at 1080p High is 9.2–10.8 ms in every stage. Low is ≤ 8 ms.
- **Open issue:** the real-time `?mode=bench` run freezes for 2–6 s mid-fight (S3 combat 6 s, S1 2.2 s) with no shader links. Perf r4 was tracing this when we stopped. Its notes are in `docs/notes/perf-1650.md`.

## Wave B23 results (latest critic verdicts; gaps to fix next)
| Item | Score | Largest gap |
|---|---|---|
| perf-1650 | r4 build interrupted | real-time mid-fight freezes (trace them); resume the r4 builder, then QA |
| enemies-ai | r7 built, critic interrupted | re-run critic r7 (wave-entry fix: staggered arrival, first attack within 1 s) |
| mounts | 7.08 | Cinderwyrm fireball *impact* is an opaque posterized sphere that hides the foe |
| bonus-camp | 6.92 | spilled loot pots are flat pale-blue programmer art (src/game/pickups/pot.js) |
| bosses | 6.5 | bosses have no poise: the lead boss spends too much time knocked down (needs super-armour / knockdown limits) |
| enemies-art-1 | 6.0 | marauder bare skin reads as flat peach clay in stage light (all tiers look alike) → needs Blender re-bake |
| hero-seraphine | 5.8 | face faceted / low detail at full res (jaw and chin facets, puffy lips) → needs Blender |
| enemies-art-3 | 3.83 | enemy_ogre_red.glb and enemy_ogre_silver.glb are broken fast-r0 exports with torn geometry → re-export the release builds (Blender) |

Older scores (not re-judged recently): magic 7.2, anim 7.0, look-dev S1 7.0, Gorrim 6.8, UI 6.7, enemies-art-2 6.42, Brann 6.3, S4 5.83, S3 5.75, S2 5.5, S5 5.33. Passed: foundation-engine, audio.

## How to resume
1. Start ONE dev server (the app's `dev` preview on :5173). Nothing else.
2. Relaunch Wave B23 with `Workflow({scriptPath: <session>/workflows/scripts/kca-wave-b23-wf_b07441ed-894.js, resumeFromRunId: "wf_b07441ed-894"})`. Finished agents replay from cache, and only perf r4 (+ QA) and the AI r7 critic re-run. Alternatively, plan wave B24 straight from the table above.
3. Resource rules (`docs/ARCHITECTURE.md` §0, rules 5/7/8):
   - ONE Blender machine-wide, only via `node tools/blender-run.mjs -- …`
   - only the :5173 server; perf A/B builds go in `public/_bench/`
   - at most 2 capture browsers (`tools/lib/locks.mjs` slots)
   - every agent kills what it starts
   - Opus only (no Sonnet); medium effort for most agents
4. Plan waves so at most ONE chain needs Blender. The Blender-needing fixes queued now: ogre red/silver re-export, marauder skin re-bake, Seraphine face.
