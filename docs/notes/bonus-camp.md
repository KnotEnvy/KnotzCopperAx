# bonus-camp (wave C) — Thieves' Night camp + Chapter 1 ending — notes / checkpoints
Owner files: src/levels/stages/bonus.js, src/levels/stages/bonus/**, blender/build_env_bonus_camp.py (env_bonus_*),
public/assets/models/env_bonus_*.glb, src/ui/screens/ending*.js, src/game/ending*.js.
Shared: src/game/Flow.js (owned by chapter1-integration this wave) — minimal hook edits logged in CHANGELOG_SHARED.

## Findings (session 1)
- Flow: stage5 clear → tally → flow.go('ending') (placeholder card) → endRun → ranking → highscore. Flow.define() exists.
- Pots do NOT persist between stages (startStage spawns heroes with p.magic only) → camp needs a carry-over hook.
- thief behaviour: spawn opts { steal: n, sack } → 'ai:steal' {actor,hero,n}, 'ai:escape', 'ai:thiefSpill'. Thief flees to
  camera visibleRange edge+2.5 → stage extents must be wider than the camera lock (old ±8 pinned them).
- Boss: 'boss:defeat', 'boss:relicFree', 'boss:captivesLowered', 'boss:finaleDone' (Boss._Boss.js).

## Checkpoints
- [ckpt 1] camp built: bonus.js + bonus/{geo,env,camp,hud}.js. Probe2 (private vite :5171, scratchpad/vite.bonus.config.mjs): steal→wake→hunt(20s)→tally→stageClear works, 0 errors, ~60-90 draws, 0.34-0.5M tris. Beasts tethered on STAGE_START (MountSystem clears on STAGE_START). Thief assets preloaded + spawns game.track'ed (manual clock). Carry-over = integration agent's snapshotCarry (not mine). NEXT: ending (src/game/ending.js + src/ui/screens/ending.js) + Flow 'ending' hook.
- [ckpt 2] ending written: src/game/ending.js (startEnding; emits 'flow:chapterComplete'), src/ui/screens/ending.js (tick(dt) driven), Flow 'ending' enter/exit hook (logged CHANGELOG_SHARED). Debug: /?mode=title then __KCA.game.flow.go('ending'). NOTE: restart private vite after adding the new screen file (registry glob). Probe scenario: scratchpad/end_probe.mjs.
- [ckpt 3] ending end2 probe: full sequence → ranking, 0 errors, draws ≤ 96, tris ≤ 0.56M. Grunt bat + pots END work. Tweaked END placement (y 1.75+, z 2.4) + star cleanup.
- [ckpt 4 / session end] Deliverables: r1 camp sheet+clip (60f step33, 0 err, 67 draws, 0.47M tris); end2 ending sheet (0 err). Lineup (stage1, enemies-art-3 qa scenario): ogre green/red + viper jade/crimson all resolve & render; skinCheck ogre_red 66 stretched (hand_R, spine<->upperarm_L) = still the pre-fix fast r0 GLB (09-26 12:07; silver 12:22 too) -> enemies-art-3 must re-export red/silver release. Private vite stopped. Not yet visually verified: quiet camp (&camp=4 / &quiet=1), END pots after y/z move.
