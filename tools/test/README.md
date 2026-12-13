# Regression tests (`npm test`)

Added in the catch-up r35 sprint as the safety net before human playtests.

| command | what | needs | time |
|---|---|---|---|
| `npm test` | build → unit → smoke, every step runs, PASS/FAIL table at the end, non-zero exit on any failure | GPU browser (smoke) | ~3-5 min |
| `npm run test:unit` | `node:test` unit tests, no browser | node only | < 1 s |
| `npm run test:smoke` | deterministic capture scenarios on a private dev server | GPU browser (tools/lib/browser.mjs) | ~2-4 min |

`node tools/test/run.mjs --no-smoke` (build + unit only) and `--no-build` are handy while iterating.

## Unit (`tools/test/unit/*.test.mjs`)

Pure modules imported straight into node. `_env.mjs` stubs `window` (event listeners you can fire),
`location` (`?capture=1`, so `core/config.js` stays deterministic) and an in-memory `localStorage`.

- `input.test.mjs` (src/core/Input.js): one edge per held press, buffered consume, double-tap run, rolling SOCD
  pivots Left→Right / Right→Left do **not** run, no ghost edges while both directions are held, a press during a
  freeze (hitstop / pause: input updates with the same tick) reaches gameplay once, `clearEdges()` drops the START
  that closed a menu, keyboard: quick tap between two samples = one edge, auto-repeat adds no edges, blur releases, P2 keys
  stay on P2.
- `settings.test.mjs` (src/game/Settings.js): defaults, corrupt / non-object saves, set() merge + throwing storage, the
  shared contract keys `shake` / `flash` (0..1) / `pauseOnBlur` / `seenMoves`, clamping of volumes and enums, `&capture=1`
  forces shake 1 / flash 1 / pauseOnBlur false / seenMoves true without touching the save.
- `core.test.mjs`: seeded RNG (golden values for seed 1, bounds, fork, re-seed) and EventBus (on/off/once, throwing
  listener isolation, wildcard, scopes, the recent-event ring the capture scenarios read).
- also runs `tools/hd/gpucheck.test.mjs` (slow-GPU classifier).

Tests named `[fix] …` describe behaviour the catch-up r35 fixes introduced; they fail on 10a11f8f.

## Smoke (`tools/test/smoke.mjs`)

Picks a free port from 5199 up (never 5173 / 5190-5193), starts `vite` there (own process group), runs the cases below
3 at a time through `tools/capture.mjs --host` (manual clock, `&capture=1`), and kills the server at the end, also on
failure or Ctrl-C. A case fails if capture exits non-zero (a scenario check threw, READY failed), if
`report.json` has `pageErrors`, or if the game's own error log (`report.info.errors`) is not empty. Infra flakes (a Vite
module fetch failing because someone saved a file mid-run, context loss) get one retry, marked `*`.

| case | url | scenario |
|---|---|---|
| flow_title_to_camp | `/?mode=title` | `test_flow.mjs`: title → menu → ARCADE → select → map → stage 1 → START pauses (sim frozen) → START resumes and stays resumed 2 s → forced clear → tally → bonus camp starts |
| boss_intro_stage1 | `stage=1&bot=1&screen=2` | `test_boss.mjs` (wraps `boss_stage.mjs`): bossIntro fires, boss on the field |
| smoke_stage1 | `stage=1` | `smoke.mjs`: walk x / depth, light_1, jump + land |
| combo_test | `stage=test` | `combo.mjs`: light string, double-tap run attack, jump attack, Death Stab connect |
| mount_ride | `stage=test` | `test_mount.mjs`: Jump onto a free Cluckhorn, ride, attack from the saddle |
| stage2..5_start | `stage=N` | `test_stage_start.mjs`: hero spawns, sim ticks, hero walks, the wave script spawns enemies |

Run a subset by name: `node tools/test/smoke.mjs flow stage3`. Output (screenshots, `report.json`, `capture.log` per
case, `vite.log`, `summary.json`) goes to `progress/tmp/test-smoke/<timestamp>/` (git-ignored) or `$KCA_TEST_OUT`.
Other env: `KCA_TEST_PORT`, `KCA_TEST_JOBS` (default 3), `KCA_TEST_CASE_TIMEOUT_S` (default 300).

Adding a case: write `tools/scenarios/test_<name>.mjs` that **throws** on a failed check (capture then exits 3) and
add a row to `CASES` in `tools/test/smoke.mjs`. Keep each case under ~60 s of wall time.
