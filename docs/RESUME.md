# Resume point (2026-10-20: new machine, tools ported; Wave B24 still mid-pair)

## Machine port (2026-10-20) — DONE and tested
The project moved from the Windows GTX 1650 Ti laptop to **WSL2 Ubuntu 24.04 (RTX 5070 12 GB, 20 threads, 31 GB)**.
`node tools/doctor.mjs` checks the whole toolchain in ~3 s. What changed (details: docs/ARCHITECTURE.md §0, docs/PERF.md §0):
- **Dev server is now :5190** (`npm run dev`; `KCA_PORT`). Port 5173 belongs to another project on this machine.
- **Browsers:** every tool uses `tools/lib/browser.mjs` `launchBrowser()`. WSL2 headless Chromium only gets a CPU renderer,
  so tools run headed Chromium on a shared hidden Xvfb display (:99) → ANGLE/GL → D3D12 → RTX 5070. capture.mjs reports
  the renderer (`gpu`) and flags a CPU fallback as a page error. Real-time pacing: steady 16.7 ms; uncapped S1 ≈ 188 fps.
- **Blender:** Linux Blender 5.2.1 in ~/.local/opt via `tools/blender-run.mjs`, baking on **CUDA** (OptiX fails under WSL2).
  Verified: weapon fast build 7 s, ogre fast build 4 min (3 variants, rig contract PASS except a pre-existing thigh-weight
  warning that the committed ogre also has).
- **perfbench:** RTX 5070 calibrated; new **≈1650 Ti ms** column (×9.58) matches old laptop numbers within ~10 %.
- **Limits loosened (user):** no forced rest every 2 waves (close processes + share tools instead); 6 capture slots,
  2 Blender slots. `node tools/doctor.mjs --cleanup` removes stale locks and orphaned tool processes.
- Verified end to end: smoke scenario, 3 parallel motion captures with sheets + MP4, audio render, blindpair, GLB
  validator, prune, perfbench (S1 all phases, S5 combat/boss), and a **full 1P Chapter 1 playthrough: complete, 0 errors,
  0 softlocks, 60 fps every stage**.

## Team structure (user-approved 2026-10-20; piloted and calibrated)
Teams are split by GAME AREA (ownership per ARCHITECTURE §9), one model type per area. The orchestrator thread runs in
FULL ACCESS (Codex agents are sandboxed otherwise and cannot reach :5190 or the display). Builders work at High effort.

| Area | Model · effort | Delegation |
|---|---|---|
| Heroes & Animation (src/anim, hero/weapon Blender, blender/lib) | Claude Fable 5.1 · high | delegate_task claudeAgent |
| Enemy, Boss & Mount Art (enemy/boss/mount Blender) | Claude Opus 5.5 · high | delegate_task / Agent |
| Stages & World Look (src/levels/stages, src/render, env Blender) | GPT-6 Astra · high | delegate_task codex, runtimeMode full-access |
| Magic, VFX & Hit Feel (src/magic, src/vfx) | GPT-6.1 Sol · high | delegate_task codex, runtimeMode full-access |
| Combat, AI & Bosses gameplay (src/characters, src/combat, src/ai, src/enemies, src/mounts) | Gemini 4 Argon (high) | delegate_task antigravity |
| UI, Flow, Camps & Integration (src/ui, src/game, audio upkeep) | Claude Sonnet 5.5 · high | delegate_task / Agent |
| Performance & Platform (logged fixes anywhere, tools/) | Claude Opus 5.5 · xhigh | delegate_task / Agent |
| QA runners (evidence packs, playthroughs, probes) | Claude Haiku 5.5 · medium | delegate_task |

Clip screening = `node tools/clipcheck.mjs <clip|dir>` (freezes, pops, flashes, blanks); no model can watch video here.
**Critic board:** Opus 5.5 (medium) + GPT-6 Astra (medium) + Gemini 4 Argon (high) all judge the same evidence pack,
blind to the builder; verdict = per-axis median, PASS needs 2 of 3 + blind parity. Gemini sees images ONLY as T3
attachments (prepare_upload, POST to http://127.0.0.1:3773<relativeUrl>, then t3_thread_send_attachments, ≤ 8 per
message) and invents small unreadable text, so its detail claims need crops. Codex reads files itself in full access.
Calibration (same 6 stills, blind): medians mounts 4.67 · bosses 5.0 · stage 2 5.0 (old Opus critic 7.0 / 6.5 / 5.5).
Shared board verdicts to fix first: Varkhul intro banner still on screen at 30 s + boss framed tiny at the edge; stage-2
shell reads as glossy banded discs + white glare/bloom washing out the left lane; mount fights merge into one silhouette.

## Next (user, 2026-10-20)
1. ~~Design the new team structure~~ DONE (above).
2. Then finish B24 and run B25 (below). The old B24 workflow run can't be resumed across machines/sessions; its script is
   in the migration backup (`/mnt/d/Claude projects migration/_claude-home/projects/D--JavaScript-Games-KnotzCopperAx/
   c07f7739-7708-4a40-a0f6-27386bfb21df/workflows/scripts/kca-wave-b24-wf_00a1ee36-b1e.js`) — rebuild the remaining steps
   (perf QA r4, enemies-art-3 critic r2, enemies-art-1 r2 marauder skin re-bake + critic) with Linux paths and :5190.

---

# Previous resume point (2026-09-30, mid-pair: Wave B24 of B24+B25)

## Operating model (user, 2026-09-30)
- Builders run on **Sonnet 5.5 at xHigh** (`model:'sonnet', effort:'xhigh'`). Critics and QA run on **Opus 5.5** at medium effort (no `model` set).
- ~~Run 2 waves, then rest and clean~~ (superseded 2026-10-20: no forced rest; close processes, share tools, prune + commit as needed).
- Up to **6 concurrent agents** (to be revisited with the new team design). Blender only through `tools/blender-run.mjs` (2 slots). Only the **:5190** dev server. 6 capture browser slots.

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
1. Start ONE dev server (the app's `dev` preview on :5190).
2. Finish B24: `Workflow({scriptPath: <session>/workflows/scripts/kca-wave-b24-wf_00a1ee36-b1e.js, resumeFromRunId: "wf_00a1ee36-b1e"})`. Finished agents replay from cache. This re-runs perf QA r4 and the enemies-art-3 critic, then enemies-art-1 r2 (Blender) and its critic.
3. Then run **B25** (the second wave of the pair). Its fixes come from the table above, plus older items: Seraphine face (Blender), stage 2–5 environments, look-dev atmosphere, Brann, anim, magic, UI.
4. After B25: rest, then clean (kill processes, prune, commit).
