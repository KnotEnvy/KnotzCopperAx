# Resume point (2026-10-21: Wave C1 stop point — all builders done, boards done, wrap-up not started)

The user asked to stop after this round and take a break. Every Wave C1 builder has finished and every last round has
been judged by the critic board; no agents are running. **Nothing from Wave C1 is committed yet** (ask the user before
committing). Wave C1 coordination lives in `docs/notes/_wave-C1.md` (brief + hard resource rules),
`docs/notes/_board-C1.md` (board protocol + pack lessons), `docs/notes/_coord-C1.md` (cross-team board), and the
orchestrator's task log `docs/notes/c1_tasks.json` (every result, C2 plans, pre-commit fixes). Board evidence and seat
verdicts: `progress/qa/board-c1/<item>-r<N>/` (seat-*.json, board.json).

## Wave C1 results (latest board median per item; PASS = 2 of 3 seats + blind parity; no item passed)
| Item | Latest board | Next (C2 or after the break) |
|---|---|---|
| ui-flow | r9 7.5 (r7 got C1's only PASS vote) | map at blind parity; title Serpent Throne is flat clip-art (paint a textured throne); hands overcorrected — bone segments float apart (make them touch, age the surface, lower the forearms); heroes spawn stacked at stage entry |
| mounts | r12 7.42 (+ r13 cleanup verified) | dragon fire from a new shared authored fire/smoke flipbook library |
| bosses | r9 7.17 (+ r10 pulse fix) | per-boss idle/weapon-carry clips (silhouettes alike); Cinderwyrm/Wyrm Rider asset pass; key-lit capes |
| lookdev-stage1 | r8 7.08 | Blender burnt roofs, fire-library flames, sculpted stones, floor dressing, softer shafts |
| enemies-art-1 | r5 6.67 | straw ash arms read as a white long-sleeve shirt (all 3 seats); vinyl skin; deltoid ball cap; thief cloak |
| enemies-art-3 | r4 6.67 | viper = hooded jumpsuit from the game cam (hood flare, uniform buttons/belt), doll face, hue-only tiers |
| bonus-camp | r10 6.67 | tents, bedrolls, debris chips, tally column |
| enemies-ai | r10 6.58 | co-op bodies merge / attackers on top of heroes; **stage-mode** frame-edge attacks fail (verify in stage mode, not only the showcase); 10 s idle foe; solo flank bias |
| anim-movesets | r5 6.08 | **Death Stab connects 1–1.3 m short** (all 3 heroes, all 3 seats) — tighten hit volume + forward dive (first fix after the break); close cam loses head at apex; hip drive |
| stage2-env | r8 6.08 | polygon growth lines, rim foam, village density |
| hero-seraphine | r6 5.75 (+ r7 face/rim cleanup) | new approach for hero heads/hair (reference-driven sculpt or base mesh, alpha hair cards) |
| magic-vfx (earth) | r7 5.75 | art-directed rebuild: sculpted basalt, real emitted light, dithered fade, breach flash |
| vfx-hitfx | r5 4.83 | authored flipbook hit shapes (shared fire library) |
| perf-1650, chapter1-integration | not boarded | judged in wrap-up (below) |

Also fixed this wave (orchestrator-verified): renderer black frames — NaN pixels smeared by bloom; sources fixed in
HitFlash (pow base), ShapeFx (normalize) and the stage-5 floor (`floor.js:97`, negative mirror weight); post flash now
after tonemap; WebGL context-loss pause/restore; boss PostFX pulses clamped; Brann's black HUD portrait (programGuard
layer-30 hide during the one-shot portrait render — keep `HIDE_MASK` in sync with `src/ui/portraits.js`); tools/capture.mjs
no longer holds a slot when `browser.close()` hangs.

## After the break, in order
1. **Pre-commit fixes:** rebuild `hero_seraphine.glb` with `--hair-tris 7100` (31860 > 30000 tris budget); rim fade
   (`kRimNear`, < 4 m) vs close drama cameras; ogre hurtbox 2.75 m vs visual 3.05 m; Death Stab hit volume (above).
2. **Wrap-up:** quiet-machine exclusive 5-stage perfbench ×2 by an independent Fable QA seat (verdict for perf-1650 +
   chapter1-integration; check NaN-guard cost, the 83 ms JS max, passPx, stage-1 cast overdraw, stage-4 lightning,
   context-loss restore, font-timeout captures, select-screen hand 50k tris); 1P + 2P Chapter 1 playthroughs (Haiku);
   `node tools/prune-progress.mjs` (dry run, then `--apply`); commit with attribution; progress page; this file; memory.
3. **User decisions still open:** stage numbering (HUD 1–5 vs map/tally 1–9; DESIGN §10 says 1–9 incl. camps — proposal:
   1–5 everywhere and update DESIGN); camp 1P hero walled to their side of the fire for the 20 s hunt (keeping the wall
   unless the user objects).
4. **Wave C2** themes: shared authored fire/smoke flipbook library; hero heads/hair + stylised hero weapons (Blender);
   earth spell rebuild; boss silhouettes; stage-1 roofs/stones; enemy-art and AI gaps from the table.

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
| Combat, AI & Bosses gameplay (src/characters, src/combat, src/ai, src/enemies, src/mounts) | Claude Opus 5.5 · high (Gemini Argon out of quota since C1) | delegate_task claudeAgent |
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

**Board seats in practice (Wave C1):** Gemini Argon ran out of quota, so the third family is **Muse Spark 1.3**
(`providerInstanceId: muse`, reasoningEffort high; reads images from disk; calibrated on ui-flow r5 at the median).
GPT-6 Astra hit "model at capacity" late in C1, so **GPT-6.1 Sol** took the OpenAI seat on items Sol didn't build.
Rule: no model judges its own team's item. Seat prompts: `node tools/board/critic_prompt.mjs <item> <round> <seat>
<extra.txt>` (round context files: docs/notes/board-c1-extras/); median: `node tools/board/board_median.mjs <board dir>`.


---
Older resume points (B24/B25, the machine port plan) are in git history: `git log -p docs/RESUME.md`.
