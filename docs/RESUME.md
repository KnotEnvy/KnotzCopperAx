# Resume point (2026-09-30, mid-pair: Wave B24 of B24+B25)

## Operating model (user, 2026-09-30)
- Builders run on **Sonnet 5.5 at xHigh** (`model:'sonnet', effort:'xhigh'`). Critics and QA run on **Opus 5.5** at medium effort (no `model` set).
- Run **2 waves, then rest and clean**: kill processes, run `node tools/prune-progress.mjs --keep-days 3 --apply`, commit.
- Up to **6 concurrent agents**. **ONE Blender** machine-wide, only through `tools/blender-run.mjs`. Only the **:5173** dev server. 3 capture browser slots.

## State
Chapter 1 plays end to end (tag `chapter1-e2e`). By perfbench, the estimated worst-phase GPU time is 9.2–10.8 ms at 1080p High in every stage. Real-time freezes were root-caused and fixed in perf r4: no stall above 183 ms apart from one external 2.6 s gap. That still needs QA confirmation.

## Wave B24 results (stopped after every builder had finished; only two read-only critics were interrupted)
| Item | Latest | Largest gap / status |
|---|---|---|
| perf-1650 | r4 built; QA r4 interrupted | resume re-runs QA r4 |
| enemies-art-3 | r2 built (proper 2048 release exports for ogre red/silver); critic r2 interrupted | resume re-runs the critic |
| enemies-art-1 | r2 not started (Blender marauder skin re-bake) | resume runs it after the art-3 critic |
| mounts | 7.0 | Cinderwyrm blast looks like crumpled translucent paper petals (hard polygon tongues, milky beige interior) |
| bonus-camp | 7.0 | the hunt's fights pile up on the campfire in the centre of the frame |
| enemies-ai | 6.67 | co-op still collapses onto one depth row (the row resolver works solo, not with 2 heroes) |
| bosses | 6.5 | poise works (grounded 0%, was 16–69%); Gorrim's earth-magic monoliths hide the boss for 2 s+ |

Older scores are in the previous table in git history (`git show HEAD~1:docs/RESUME.md`). Passed: foundation-engine, audio.

## How to resume
1. Start ONE dev server (the app's `dev` preview on :5173).
2. Finish B24: `Workflow({scriptPath: <session>/workflows/scripts/kca-wave-b24-wf_00a1ee36-b1e.js, resumeFromRunId: "wf_00a1ee36-b1e"})`. Finished agents replay from cache. This re-runs perf QA r4 and the enemies-art-3 critic, then enemies-art-1 r2 (Blender) and its critic.
3. Then run **B25** (the second wave of the pair). Its fixes come from the table above, plus older items: Seraphine face (Blender), stage 2–5 environments, look-dev atmosphere, Brann, anim, magic, UI.
4. After B25: rest, then clean (kill processes, prune, commit).
