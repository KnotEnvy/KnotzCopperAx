# ui-flow (wave B) — UI + game flow screens

Owner: UI/UX agent. Files: src/ui/**, src/game/** (Flow, GameSession, RunStats, HighScores, Settings), src/showcase/kinds/ui.js.
Private server: `npx vite --config scratchpad/vite.ui.config.mjs` (:5186, hmr off).

## Plan / status
- [ ] lettering.js (forged SVG display face) + art.js (knotwork ornaments) + styles rewrite
- [ ] title (logo, backdrop, press start, credits, menu, attract DEMO PLAY banner)
- [ ] select (3D skeletal hands, torches, independent cursors, bios/stats, confirm taunt)
- [ ] cards: stage title, map interlude, boss intro, GO arrow
- [ ] tally, continue, game over, ranking (YOUR STRENGTH / CLASS), initials + top-10
- [ ] pause + options
- [ ] HUD polish

## Decisions
- Duplicate picks: NOT allowed (a hero READY'd by one player is TAKEN for the other; toast + shake). Keeps co-op silhouettes/colours distinct.
- Display face = vector stroke lettering (src/ui/lettering.js `forge()`), no font files; body = system serif stack (Constantia/Palatino/Georgia) small caps.
- Pause = game.freeze (1e9) + ui 'pause'; UI input is edge-detected on raw device state (down && !prev) so it works while the sim tick is frozen.
- Arcade flow: select → map(0→1) → stage1 → tally → bonus → map(1→2) → stage2 … stage5 → tally → ending → ranking → highscore → title. GAME OVER → ranking → highscore.
- Stats (game.stats = RunStats, installed by Flow) feed tally, rating (F…AA/SA) and YOUR STRENGTH (30 + Σ stageNum·killValue / (deaths+1), ring-outs ×2).

## Checkpoint 1 (iter 1)
Written: lettering.js, art.js, widgets.js, styles.js (rewrite), Hud.js (rewrite), UI.js (card/bossCard/demo/GO), screens title/select/pause/options/tally/map/ranking/highscore, select3d.js,
game/Flow.js (rewrite), RunStats.js, HighScores.js, Settings.js, StageRunner card names, showcase kinds/ui.js (ids: hud go card boss gameover demo title select pause options tally map ranking highscore entry type).
Captures: progress/shots/ui-flow/r1, r2 (scratchpad/shots.sh <round> ids…; private server :5163 scratchpad/vite.ui.config.mjs).

## Checkpoint 2
- Real-flow scenario tools/scenarios/ui-flow.mjs: r4 → 17/22 PASS (GAME OVER leg failed only because the camp auto-clears first; scenario now waits for map(1→2) → stage 2 before forcing GAME OVER).
- Portraits: ui/portraits.js renders the live hero head to a FloatType RT (stage lights, env hidden), tone-maps by hand → HUD medallion. r4 framed the chest and clipped highlights → fixed (head +0.1 m, float RT + Reinhard).
- UI animations run on render-frame dt (clamped 0.5 s); captures need many small advance() steps to see them progress (scenario `walk()`).
- Select hands: r3/r4 read as antlers/candelabra from the front → turned 3/4, fingers close + converge (cupping claw).

## Checkpoint 3 (r6)
- tools/scenarios/ui-flow.mjs: 25/25 PASS on the real flow (title→menu→select 2P/dup-block→map→stage1 card/HUD/portraits→pause freeze/resume→tally ratings→camp→map 1→2→stage2→GAME OVER→ranking→initials→scores), 0 page/console errors.
- Foundation tools/scenarios/flow.mjs still 3/3 PASS with the new markup.
- Showcase preview of animated screens: &t=<seconds> (tally, map, ranking) jumps the timeline.

## Status (end of iter 1)
Done: all six task areas. Verify: `/?mode=showcase&what=ui&id=<hud|go|card|boss|gameover|demo|title&menu=1|select|pause|options|tally&t=9|map&to=4&t=4|ranking&perfect=1&t=3|highscore|entry|type>`
and the real flow with tools/scenarios/ui-flow.mjs (25/25 PASS r6). Best shots: progress/shots/ui-flow/r6/flow/*.png, r7/sheet.png, r8.

Known gaps / next:
- Skeletal hands are procedural (tapered bone cylinders merged per hand); a sculpted GLB (art agent) would lift the select set further.
- Graphics option applies via reload (?quality=); difficulty option scales team damage (AI aggression still only from &difficulty at boot).
- Credits counter is cosmetic (free play). HUD arcade stage numbering (1–9) not shown yet.
- Boss card + HUD boss bar trigger on EV.BOSS_INTRO { boss } (boss.def.name / def.title) — boss agents must emit it.
- Map: some labels touch their icons (Eaglespine); fine print.
