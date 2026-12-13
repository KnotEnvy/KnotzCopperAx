# KnotzCopperAx: rules agents keep needing

Three.js r186 3D beat-'em-up (Golden Axe successor), plain ES modules, Vite 8, no third-party art or audio (everything is
generated: Blender Python for meshes/textures, code for animation, VFX, audio). Machine: WSL2 Ubuntu, RTX 5070, headed
Chromium on Xvfb. Keep changes minimal, in the existing style; comment headers explain why. Do not reformat files.

## Concurrency and ownership
- Several agents edit one checkout at once. Edit only files you own (docs/ARCHITECTURE.md section 9); ask for changes elsewhere
  via an extension point, or note a shared-file edit in docs/CHANGELOG_SHARED.md. Never leave the build broken.
- Never kill processes you did not start (no `pkill node|blender|chrome`); record PIDs and stop only your own.
  `node tools/doctor.mjs [--cleanup]` checks the toolchain and clears only orphaned tool processes and stale locks.
- Change tools/lib/* in one atomic write while agents run (split edits have crashed live imports).
- Keep docs true. Do not delete information: archive it (docs/notes/archive/).

## Ports and browsers
- `:5190` is the systemd dev server (`kca-dev-5190`, never touch it from a worker). Extra servers `:5191-5193`, one per team
  (`node_modules/.bin/vite --port <P> --strictPort --host 127.0.0.1`). Never Vite's default 5173 (other projects use it).
  At most 4 dev servers; shut yours down at the end. Keep old bench builds out of public/ (each costs ~8.7 GB of Vite memory).
- Browsers only via tools/lib/browser.mjs `launchBrowser()` (never `chromium.launch()`): headed Chromium on the Xvfb display
  `:99` renders on the real GPU; headless falls back to a CPU renderer. Capture/perf browsers are capped at 6
  (`KCA_CAPTURE_SLOTS`; anything else opening a browser must `acquire('capture', {slots: 6})` from tools/lib/locks.mjs).
  `tools/capture.mjs` prints the renderer as `gpu`. Close every browser you start.

## Blender
- Only through `node tools/blender-run.mjs [--log f] [--what "<label>"] [--owner <item>] -- -b --factory-startup -P blender/<script>.py -- <args>`.
  Never call blender directly. Max 3 instances machine-wide (hard cap, owner rule); a build waits for 14 GB usable memory,
  a capture for 4 GB (tools/lib/memgate.mjs). Captures and Blender GPU jobs take turns on the GPU (tools/lib/locks.mjs);
  `KCA_CYCLES_DEVICE=CPU` renders are exempt. `node tools/blender-run.mjs --status` shows the slots and queue.
- Workers that were not given Blender must not start it. `prune-progress --apply` only at the end of a round.

## Performance gates (docs/PERF.md, docs/ARCHITECTURE.md section 8)
- Read the "≈1650 Ti ms" column of tools/perfbench.mjs, never wall-clock fps. Every render change is gated on BOTH tiers:
  **Low** at 1920x1080 <= 12 ms on the ≈1650 Ti column (`--quality low`); **High** at 2560x1440 <= 12 ms on the raw RTX 5070
  column (`--quality high --size 2560x1440`) until a 4080-class calibration exists. Never add render cost without a number.
- Run a perf gate once; with wide margin on the first result, do not add extra arms or re-runs.

## Capture determinism
- `&capture=1` runs the manual stepped clock: gameplay must not depend on wall-clock time or unseeded randomness, and settings
  behave as defaults (shake 1, flash 1, pauseOnBlur off, move list already seen). Every tools/scenarios/* scenario and
  tools/capture.mjs run must keep working. Showcase and test URL modes: docs/ARCHITECTURE.md section 5, hooks `window.__KCA`
  (src/core/testhooks.js) section 6. Run `node tools/clipcheck.mjs <dir>` on clips.

## Git, GitHub, publishing
- Commit at checkpoints (workers never commit: the lead does). `master` keeps everything (captures, notes, board evidence) and
  is NEVER pushed. GitHub `main` (public repo KnotEnvy/KnotzCopperAx) holds the game only (code, shipped assets, tools,
  Blender scripts, build config, core docs) and is built from master by `node tools/publish-github.mjs` (dry run), then
  `--commit --push`, only when the owner asks. Do not commit secrets or .env files. LF line endings.

## Verification and tests
- Minimum: `npx vite build --outDir <scratch>/dist --emptyOutDir` passes (delete the dist), plus targeted checks. `npm test`
  runs tools/test (being added in the catch-up r35 sprint; check `package.json`). Scratch output goes under /tmp, not the repo.
- Item quality: since 2026-12-13 the accept signal is a paired blind before/after preference plus the owner's eye, not an
  absolute 1-10 score (docs/CRITIC_PROTOCOL.md). Max 2 rounds per item per sprint; owner-accepted items are frozen.

## Docs map
- docs/RESUME.md: current state, how to play/run, catch-up status (older points: docs/notes/archive/RESUME-history.md).
- docs/DESIGN.md: design bible and shipping scope. docs/ARCHITECTURE.md: contracts, rig, URL modes, ownership.
  docs/ENGINE_API.md: runtime APIs. docs/ART_PIPELINE.md and docs/ASSET_SOURCES.md: Blender pipeline, assets.
  docs/PERF.md: perfbench, budgets. docs/CRITIC_PROTOCOL.md: review rules. docs/GOLDEN_AXE_NOTES.md: reference notes.
  docs/CHANGELOG_SHARED.md: shared-file edits. docs/notes/: per-area notes and round reports. docs/refs/: concept sheets
  (never shipped). progress/items/*.json: per-item scores and history.
- Skill for Blender model work: .claude/skills/kca-model-builder.
