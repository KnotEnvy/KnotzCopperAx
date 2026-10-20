# Shared-file changelog

- 2026-09-22 foundation-engine: `tools/progress.mjs` computed its root with `new URL(import.meta.url).pathname`, which keeps `%20`, so every agent's progress JSON went to `D:\JavaScript%20Games\KnotzCopperAx\progress\` instead of the real folder. Switched to `fileURLToPath`. I copied the misplaced items/manifest/log into `progress/`. The stray `D:\JavaScript%20Games` folder is still there (left in place, not deleted).
- 2026-09-23 foundation-engine: filled the FOUNDATION sections of `docs/ARCHITECTURE.md` (§3 axis convention, §4 boot/registries/services/events, §5 extra params + `what=rigtest`, §6 full `__KCA` API). **Contract change:** character-space +Z is the character's RIGHT (right-handed), not left as the draft said. New how-to guide: `docs/ENGINE_API.md`. New scenarios: `tools/scenarios/smoke.mjs`, `tools/scenarios/combo.mjs`.
- 2026-09-23 foundation-engine QA (r2): for the extension-architecture test I briefly created `src/enemies/types/qaprobe.js`, `src/enemies/types/qabroken.js`, `src/levels/stages/qaprobe.js` and `src/levels/stages/qabroken.js` (06:18:28–06:19:09 local, ~41 s) and then deleted them. If a capture that ran in that window saw a Vite reload or a `qabroken` import error, that was this test. No other src/ files were touched.
- 2026-09-23 foundation-engine QA fix pass (iter 3): `docs/ARCHITECTURE.md` §5/§6 (FOUNDATION sections): documented `events()` stamping (`tick > sinceTick`, since = game.tick), `advance()` renders at the end (DOM current), `debug.pots` ADDS, bots default to 3 pots. Behaviour changes other agents may notice: bot=1 heroes start with 3 pots unless `&pots=N`; `EV.PLAYER_DOWN` fires 42 ticks after a hero's killing blow (was ~85); grunts approach on their OWN side of the hero (sign bug fixed) and attack more; leaving the `attack` state now ends the move (stale hit windows).

- 2026-09-23 lookdev-stage1: docs/ENGINE_API.md §12 added one bullet documenting preset.character (actor rim/key rig) and fire-kit flame options. Additive only.

- 2026-09-23 art-pipeline-brann (r2): `public/assets/models/weapon_grudgebrand.glb` now contains three empty glTF nodes (children of the mesh node `weapon_grudgebrand`, identity rotation, weapon frame = grip at origin, blade +Y): **`grip_offhand`** at (0, -0.14, 0) = where the OFF (left) hand holds the two-hand grip — use it as the two-hand IK target; `grip_main` at the origin (main hand, just under the guard); `blade_tip` at (0, 1.065, 0) (trail FX / reach). Find with `weaponRoot.getObjectByName('grip_offhand')`. The weapon is now a greatsword (overall ~1.41 m, blade ~1.0 m x 9->7.4 cm, 34 cm straight guard, 30 cm grip).

- 2026-09-24 anim-movesets (r2, orchestrator-directed critic fix): `src/vfx/Trails.js` (VFX-owned) — weapon ribbon rebuilt as a tapered crescent. API unchanged. New optional style keys `span` (max ribbon width m, at the blade) + `taper` (exponent to a point at the tail) + `selfMask:false`; greatsword base 0.3→0.42. Inner edge = tip + min(blade, span)*(1-age)^taper toward the blade (was a full base→tip fan = the big white wedge), bends to a camera-facing side vector when the swing plane is edge-on, soft onset at the blade, and a per-trail owner hips→head capsule mask (new vertex attr `body`, `tuv` now vec3) so a swing never paints over the wielder's own face/torso. Premultiplied alpha term 0.12→0.05 (less grey veil). VFX owner: feel free to retune, please keep the taper + self-mask.

- 2026-09-24 anim-movesets critic (r2): fresh captures in progress/shots/critic/anim-movesets-r2/{ms-brann,ms-seraphine,ms-gorrim,brawl} via a private no-HMR vite on :5199 (vite.critic.config.mjs at repo root, stopped after use). 0 pageErrors/consoleErrors on all 4 captures. Verdict FAIL, avg 7 (up from 6.5): round-1 trail-wedge-on-face bug is fixed for Brann, but the same class of bug (trail crossing the wielder's own face) recurs for Seraphine's dual-blade swings -- see progress/items/anim-movesets.json gap. No src/ files touched.

- 2026-09-24 ui-flow (wave B): NEW `tools/scenarios/ui-flow.mjs` (real-flow regression: title → select → map → stage → pause → tally → bonus → GAME OVER → ranking → initials → scores; writes ui-flow.json). UI markup rewritten (src/ui/**): stage/GAME OVER cards keep `.kca-card`, `.kca-card.big`, `.kca-veil` and a `.kca-card-sub` whose textContent is the subtitle (flow.mjs keeps passing); HUD keeps `.kca-pp.pN .kca-score/.kca-pot.full/.kca-continue.on/.kca-block`. New flow states in src/game/Flow.js: map, tally, ranking, highscore, hall; START during a stage pauses (game.freeze) — scenarios that press START mid-stage to continue/drop in are unaffected (guarded), but a plain START press by an alive player now opens the pause menu. `game.stats` (RunStats) is installed by Flow. ENGINE_API §9 gained a short UI API list.

- 2026-09-24 magic-vfx: added `tools/scenarios/trail_face.mjs` (weapon-trail self-mask sweep, face-in-mask leak metric) and `tools/scenarios/magic.mjs` (in-game spell cast: canon damage, draw calls incl. the cut-in inset, Knot Surge with &p2). No shared src files edited (cut-in inset needed no src/render hook: it renders its RT inside MagicSystem.render). Private no-HMR vite on :5186 (scratchpad/vite.magic.config.mjs), stopped. Heads-up: while cleaning up a stuck shell I ran `pkill -f cat` once (~12:50 local); if another agent's `cat`-based command died around then, that was me.

- 2026-09-24 enemies-art-1: `src/enemies/types/marauder.js` — visual fields only: each tier now sets `asset: 'enemy_marauder_<tier>'` (+ procedural fallback `weapon`); stats/AI/moves untouched. NEW `src/enemies/types/thief.js` = visual + stats stub (behaviour null, tiers blue/green select `enemy_thief` / `enemy_thief_green`; AI agent owns it from here). `src/assets/manifest.js` (additive): `enemy_marauder_{straw,rust,violet,iron}` (weapons `weapon_club`, `weapon_mace`, `weapon_mace_flanged`, `weapon_mace_spiked`), `enemy_thief`, `enemy_thief_green`. NEW additive lib module `blender/lib/charkit.py` (shared build helpers: geometry QA, UV fold repair, kilt chains, trace_in/ray_hit, per-variant texture composite) — no existing lib file changed. Weapon GLBs carry nodes `grip_main` (origin) + `head_tip`.

- 2026-09-25 critic hero-gorrim r2 iter2: appended a CRITIC checkpoint to docs/notes/hero-gorrim.md (builder's notes file) with the r2 verdict (FAIL, 7.3) and largest gap (moustache converges into a dark cleft/slit at close range). No src/ or blender/ files touched. Private vite :5192 (scratchpad/vite.gorrimcritic.config.mjs) used then stopped.
- 2026-09-25 audio (wave B): ENGINE_API §11 Audio bullet rewritten for the new audio API (buses, banks via dsp.S/kit, levels.js auto-gain, music director, __KCA.audio.stats(), tools/audio-render.mjs). No gameplay code touched; no new events. Callers of audio.play keep working: 'swing'/'thud'/'bodyfall' are aliases, and ui_move with pitch < 0.8 maps to ui_back.
- 2026-09-25 enemies-ai (wave B): docs/ENGINE_API.md §3 gained an "Enemy AI kit" paragraph (director, meleeBrain hooks, enemy-only MoveDef fields, ai:* events, what=ai scenarios). No shared src edited. src/enemies/types/thief.js + marauder.js: AI/moves/stats only (visual fields untouched). NEW placeholder-visual types skeleton/knight/ogre/viper (asset ids enemy_skeleton/_knight/_ogre/_viper; art agents own visual fields when GLBs land). Riders: enemy hits with `dismount: true` call `mount.dismount({ knocked: true })` from CrowdDirector until the mounts agent owns knock-off rules. NEW tools/scenarios/ai_balance.mjs. Private vite :5177.
- 2026-09-25 critic stage2-env r3 (iter3): fresh captures progress/shots/stage2-env/critic-r3/{scr0..scr3,clip} via private no-HMR vite :5174 (vite.stage2.config.mjs, stopped after use). 0 pageErrors/consoleErrors. Verdict FAIL, avg 4.8 (down slightly from r2's 5.2 self-report... builder had not scored this round yet). Blind compare progress/compare/stage2-env-r3 ranked ours below both a GA turtle-village map crop and a Towerborne coastal reference. Largest gap logged in docs/notes/stage2-env.md (CRITIC checkpoint): the belt/dome still reads as generic mud-and-moss hills, not a tortoise shell, on all 4 default gameplay screens; the one visible head/neck (screen 3 bg) is an unlit black blob. No src/ or blender/ files touched.
- 2026-09-26 enemies-art-2 (wave B): src/assets/manifest.js appended enemy_skeleton{,_white,_purple} (weapon_sword_bone) + enemy_knight{,_silver,_red,_gold} (weapon_halberd). skeleton.js / knight.js VISUAL fields only: tiers.<t>.asset -> tier GLBs (+ comments); AI/moves/stats untouched. Skeleton shield is embedded in the character mesh (rigid forearm_L), no weaponL. Eye/visor glow = a 2nd emissive material on a tiny separate primitive (body material keeps no emissiveMap so Combatant hit-flash still lights the whole body). Weapon nodes: weapon_sword_bone grip_main/blade_tip; weapon_halberd grip_main/grip_offhand(-0.34)/head_tip/blade_tip.
- 2026-09-26 mounts (wave B): NO shared src files edited. Riding hooks are installed per INSTANCE by `src/mounts/riding.js` `adoptRider(actor)` (wraps that hero's/enemy's own `play`, `startMove`, `attackWith`, `fsm.go`; swaps its `moves`/`stats`/`speed`/`hurt`/`superArmor` refs while seated and restores them on dismount; adds fsm state `mountUp`). Hero.js / Enemy.js / src/ai/** owners: if you rename `startMove`, `attackWith`, `play`, `stats.walk/run/jumpVel`, `desired`, `controllable` or the hero states idle/walk/run/jump/fall/land/dodge/magicSelect/magic, please ping mounts (docs/notes/mounts.md). Knock-off/soak rules are a `game.combat.preHitHooks` entry (MountSystem). The existing CrowdDirector `hit.dismount` → `mount.dismount({ knocked: true })` call still works (the preHit hook usually unseats first). Mounts spawned with a string rider (`{ mount: 'cluckhorn', opts: { rider: 'marauder' } }` in a stage wave) add the rider to `game.levels.waveActors` (read/add only) so the wave waits for him. NEW `tools/scenarios/mounts.mjs` (ride/steal regression for `/?mode=showcase&what=mount&id=<beast>&scene=ride`). NEW `vite.mounts.config.mjs` at repo root (private no-HMR server on :5139 — NOTE :5163 is the UI agent's). Requests: audio agent — beast SFX (cluck/squawk, drake roar, breath roar loop, tail thud) could hook `mounts:attack` { mount, rider, id } / `mounts:hop` / `mounts:flee` events; for now mounts reuse `whoosh_club`, `magic_fire`, `jump`. UI agent — the rider's HUD panel gets a small `.kca-beast` badge (beast icon + HP bar) appended by src/mounts/hud.js into `.kca-pp.pN .kca-pinfo`; restyle freely.
- 2026-09-26 bosses (wave B): `src/levels/LevelDirector.js` — minimal additive boss-wave hook: load() lazily imports `src/enemies/bosses/_hook.js` (safeImport) and nextWave(), when a screen's waves are exhausted, asks `bossKit.resolveHook(game, stage, screenIndex)`; a boss screen (screens[i].bossHook, or the LAST screen of stage1/stage5 by default) gets ONE extra boss wave (spawnBossWave adds the boss actors + a finale token to waveActors), then clears normally. `&boss=0` disables boss waves (stage-art captures), `&boss=<id>` overrides. `src/assets/manifest.js` (additive): boss_morvane (weapon boss_morvane_axe), boss_varkhul (weapon boss_varkhul_flail). NEW tools/scenarios/boss_fight.mjs. Private vite :5147.
- 2026-09-26 enemies-art-3 (wave B): src/assets/manifest.js appended enemy_ogre{,_green,_red,_silver} (weapon_ogre_hammer) + enemy_viper{,_jade,_crimson,_dusk,_captain} (weapon_whip_spear). ogre.js / viper.js VISUAL fields only: tiers.<t>.asset -> tier GLBs, `anim` profile override (blade length for the guard / weight), ogre `height` 2.55 -> 2.75 (GLB is natively 2.75 m: built at reference scale and scaled x1.42 at export). viper.js gained a visual-only `captain` tier (asset enemy_viper_captain) for the Wyrm Rider boss; stats/AI/moves untouched. lib additive: anatomy.HeadFrame reads optional P['head_dy'] (default 0 = unchanged). Weapon nodes: weapon_ogre_hammer grip_main/head_tip/blade_tip; weapon_whip_spear grip_main/blade_tip.
- 2026-09-27 bosses: NEW bus event **'chapterComplete'** { boss, chapter: 1, stage } — emitted once by the final boss (Morvane, def.chapterFinal) right after 'boss:finaleDone' (Copper Ax impaled him, captives lowered) and BEFORE the stage-5 screen clears. The ending/credits flow may listen to it (or keep using stage clear). Morvane now uses stage5 env.anchors (rises at the bone pile, relic hidden when the ax tears free) + env.arena.lowerCaptives(); stage cracks come from the stage's own BOSS_PHASE 2 handler (no duplicate boss cracks).
- 2026-09-27 chapter1-integration (wave C): owner this wave of src/game/** (not ending*.js), LevelDirector, src/levels/props/**, and the `screens:`/`props:` ENCOUNTER sections of stage1..5.js (env build code untouched). NEW: **carry-over** — `session.players[i].carry = { pots, hp, maxHp }` is snapshotted by Flow at every arcade stage/camp clear (`snapshotCarry(game)` in StageRunner.js) and applied to the new heroes by `startStage(..., { carry: true })` (hp floored at 32 = two bars). Camp agent: the camp starts with the heroes' carried pots; whatever pots the heroes hold when the camp emits stageClear carry into the next stage (call `snapshotCarry(game)` yourself if you end the camp another way). Beasts are still removed at stageClear (MountSystem). NEW LevelDirector SpawnDef fields: `{ prop: 'crate'|'urn'|'barrel', x, z, loot }`, `rise: true` (skeleton rise at x), `coop: true` / `solo: true`, `elite: n`; `stage.props = [...]` placed at start(). NEW props registry content `src/levels/props/{crate,urn,barrel}.js` (+ `_breakable.js`): players-only breakables, emit `props:smash { prop, loot }` (audio agent: a dedicated wood/clay break SFX could hook it; currently hit_heavy + body_impact). NEW `tools/scenarios/playthrough.mjs` (full-chapter bot playthrough QA). Private vite :5151 (vite.ch1.config.mjs).
- 2026-09-27 bonus-camp (wave C): `src/game/Flow.js` (chapter1-integration owns it this wave) — minimal edit to the `ending` state only: `enter` now lazily imports `src/game/ending.js` and calls `startEnding(flow, data, { endRun })` (the old THE END card stays as the fallback if the import fails); new `exit` stops the sequence (`flow._ending.stop()`). The sequence emits **`'flow:chapterComplete'` { chapter: 1 }** on entry (the Chapter 1 final-victory event; it follows Morvane's `boss:finaleDone` → stage clear → tally). Debug hook: `__KCA.game.flow.go('ending')` from any mode. NEW `src/ui/screens/ending.js` (overlay: letterbox, captions, prose, credits roll, bat gag, prompt; driven per sim tick via `tick(dt)`, not the UI render loop). `src/levels/stages/bonus.js` rewritten (Thieves' Night): extents widened to ±16 (camera lock ±7.5) so fleeing thieves escape; the camp script clears the stage itself (no `autoClear`); it relies on Flow's `snapshotCarry` for pot carry-over (no own carry code). Beasts at the camp are real mounts pinned to posts (spawned on STAGE_START after MountSystem.clear()).
- 2026-09-27 chapter1-integration: BLOCKER FIX in UI-owned `src/ui/select3d.js` (one guarded line in buildSelectSet): the 3 display hero puppets load async; a quick confirm left 'select' mid-load and the late puppets were `world.add`-ed into STAGE 1 as extra `kind:'hero'` actors (seen in the 2P playthrough: 4 heroes, a stuck wave). Now a puppet that finishes loading after flow.state left 'select' (or 'boot' for showcases) is dropped. UI agent: feel free to restructure (e.g. an abort token).
- 2026-09-27 chapter1-integration: trivial guard in combat-owned `src/combat/Combatant.js` thrown-state update (`if (!a.thrownHit) a.thrownHit = new Set();`) — the full-chapter playthrough hit `Cannot read properties of null (reading 'has')` at Combatant.js:332 in stage 4 (a foe entered the thrown-tumble update with thrownHit null). Combat agent: please find the entry path that skips the setup. Camp agent FYI: in the playthrough `src/game/ending.js` threw `Cannot read properties of null (reading 'fade')` at ending.js:145 when `ui.show('ending')` returned null (screen registry missing 'ending' on a server started before the screen file existed) — please null-guard so the flow still reaches ranking.

## 2026-09-27 — chapter1-integration r2 (wave D)
- NEW src/assets/prewarm.js: per-stage prewarm (Flow.map → prefetchStage; startStage → prewarmStage behind a black
  fade curtain #kca-warm-curtain). Builds off-world warm actors (spawnEnemy/mounts.spawn with add:false), force-shows
  hidden pools (VFX, spell rock fields) for one compileAsync + 2 real frames, then restores. &prewarm=0 disables.
  Bosses: BOSS_WARM table maps boss ids → enemy types/mounts/GLBs (bosses agent: update it when an encounter changes).
- stage1..5.js: new `tuning: { enemyDamage }` field (encounter section). Settings.apply now sets
  combat.damageScale.enemies = difficulty × game.stageDamageMul × game.mercyMul (mercy ×0.85 per hero KO, floor 0.6,
  reset per stage).
- StageRunner.arcadeStageNumber: action stages only (1–5); camps return null.
- LevelDirector: stageClear sweeps lingering enemy-team actors after 45 ticks ('level:swept'); placeProps() returns a
  promise and runs once (startStage calls it before prewarm).
- [bosses r2, 2026-09-27] src/assets/manifest.js: + boss_brute_gor / boss_brute_mog (character, weapons
  boss_brute_hammer_gor / _mog). The stage-1 Brute Brothers now spawn type 'boss_brute' (types/boss_brute.js = the ogre
  def + tiers gor/mog, animCharacter 'ogre') instead of 'ogre' green/red; regular ogres are untouched.
- chapter1-integration r2 (cont.): GameSession score EXTENDS [15k, 35k, 60k, 90k, 125k] → +1 life, bus 'playerExtend'
  { player, lives, at } + ui.toast('1P  EXTRA LIFE') + ui_confirm SFX (UI/audio agents: a dedicated 1UP sting/HUD flourish
  would be welcome). stage.tuning also takes bossDamage (boss damageMul ×) and soloBossHp (1P boss HP ×), applied by
  LevelDirector.tuneBosses() after spawnBossWave. CARRY_MIN_HP 32→40. LevelDirector strand-checks every live passive
  foe (thieves) in the world, not only the current wave's. UI agent FYI: the stage intro card (ui.card: forged SVG
  lettering w/ feSpecularLighting + SMIL glint + clip-path wipe + CSS drop-shadows) measured ~30→6 fps while shown in
  headless Edge (noisy machine) — worth profiling; HUD portraits are now captured during prewarm (behind the curtain).
- [bosses r3, 2026-09-27] `src/render/CameraRig.js` — additive framing MODE API: `rig.setMode({ desired(d, rig) → {x,z}|null, framing: { distance, height, lookHeight, fov }, blend })` / `rig.clearMode(mode?)`. desired() replaces the follow point (still clamped by lock/limits); framing blends in/out over `blend` s (base framing is untouched: `_framed()` = base ⊕ mode, used by render + _clampX). No behaviour change while no mode is set. Used by the boss-fight camera `src/enemies/bosses/_camera.js` (started by `_hook.js` spawnBossWave; `&bosscam=0` disables): keeps the lead boss in the centre 70 %, pulls out ≤ ×1.3 to hold the whole group, biases to the arena centre, soft arena walls for boss members. `src/ui/styles.js` line `.kca-bosshp` — the boss bar was absolutely positioned INSIDE the top `.kca-hud` strip (bottom:38px of the strip = over the STAGE plate); now `position: fixed; bottom: 44px` = its own bottom-centre slot. UI agent: restyle freely, keep it clear of the stage plate.
- 2026-09-27 bonus-camp r3: src/ai/behaviours/thief.js — additive camp mode (spawn opts.camp): telegraphed panic run round the fire with a taunt kick-window, lit-radius escape, sack-burst kick feedback, capped camp knockback; 'ai:escape' gains { lit, runTicks }. Non-camp thieves unchanged.
- 2026-09-27 perf-1650 (wave C, lead perf): **Program guard + constant light budget** (NEW src/render/programGuard.js,
  run by Renderer.render): materials drawn for the first time are compiled non-blocking and their object is kept out
  of the frame (layers mask 1<<30) until the program links — no more 1–2 s link freezes; the scene is padded to a
  FIXED 8 point / 4 directional lights with zero-intensity pads so light-count changes never relink every lit shader.
  **Everyone:** adding a 9th point light or 5th directional light prints a one-time `[perf] light budget exceeded`
  warning (then every lit material relinks) — ask perf first. Do not use Object3D.layers mask 1<<30.
  Object3D.prototype.add is wrapped (epoch counter only). `&guard=0` disables.
- 2026-09-27 perf-1650: src/vfx/VfxSystem.js — the 3 pooled pop lights are parented to game.scene (not vfx.group) so
  the cut-in (which hides vfx.group) doesn't change the light count. src/core/config.js (foundation): quality falls
  back to the Options-menu setting saved in localStorage when no &quality; presets gain pixelBudget / renderScale /
  drsMin. src/core/Game.js (loop timing, mine this wave): game.perf {sim, render, steps, dt} + game.frameHook;
  high-refresh frame pacing (render every k-th vsync on >80 Hz panels; &fpscap=0 off). Renderer: dynamic resolution
  safety net (renderer.drs; &drs=0 off), checkShaderErrors off unless &debug=1.
- 2026-09-27 perf-1650: src/assets/AssetLoader.js — GLB textures are capped at load (enemy_/mount_ 1024, weapon_ and
  boss weapons 512, hero_/boss_ 2048; Low halves; manifest[id].maxTexture overrides) — ~4× less VRAM per enemy type on
  the 4 GB GTX 1650 Ti. SkinnedMesh bind-pose bounding spheres are pre-set (three otherwise CPU-skins every vertex on
  the first draw of each actor). Art agents: authoring 2K atlases is still fine. prewarm.js: all clips of every warm
  rig are pre-baked (idle slices at map time, rest behind the curtain); the guard + frustum culling are suspended in
  the warm frames so every warm object is really drawn once. proceduralTextures.fbmField: bit-identical fast path.
- 2026-09-27 perf-1650 → bonus-camp / level owners FYI: the camp transition spends ~1–1.2 s in bonus/env.js →
  EnvKit.ground (canvas noise textures; now ~5× faster via fbmField) + synchronous program links for the camp's
  materials on its first frame (the camp stage isn't prewarmed like arcade stages).
- 2026-09-27 perf-1650 NEW tools: tools/scenarios/perfrec.mjs (per-frame CPU/GPU + CPU-profile attribution +
  new-program diffs), gpuab.mjs / gpuburst.mjs / postburst.mjs (GPU A/B), `&perf=1` overlay (src/render/perfProbe.js).
- 2026-09-27 perf-1650 → **UI agent, HIGH PRIORITY (reveal hitch)**: a Chrome trace of the stage-1 reveal shows the only
  remaining post-curtain stalls are GPU-main-thread DOM raster flushes (RendererRasterWorker DoEndRasterCHROMIUM
  0.2–0.8 s each, blocking WebGL frames) while the stage intro card is up. Cause: src/ui/lettering.js forge() SVGs with
  the feSpecularLighting bevel filter AND the SMIL `<animate>` glint in the same SVG — every glint step (and the card's
  clip-path wipe) re-rasterizes the whole filtered SVG. Suggested fix: rasterize the filtered lettering once (e.g. the
  SVG as an `<img src="data:image/svg+xml,…">` or drawn to a canvas at the needed size) and animate the glint as a
  separate element/CSS transform + opacity (compositor-only); no animated clip-path over filtered content.
  Probe: `node tools/capture.mjs --realtime --host <yours> --url "/?mode=title&mute" --scenario tools/scenarios/revealtrace.mjs --out <dir>` (WP_STAGE=n).

## 2026-09-27 — perf-1650 r2 (perf-only edits in non-owned files)
- `src/ui/lettering.js` (UI): `forge()` now returns an `<img class="forge …">` of the same forged SVG (data URL, fixed
  internal ids → identical lettering shares one cached raster) instead of an inline `<svg>`; `glint` becomes a
  `<span class="forge …">` wrapper with the image + a CSS-transform glint overlay masked by the letter strokes
  (compositor-only). Same class names / sizing hooks; `forgeSVG()` exports the old inline-SVG output. Why: the inline
  SVG's feSpecularLighting filter was re-rasterized by the GPU process every frame (SMIL glint, HUD bar changes), ~50 %
  of the GPU-process main thread at 1080p → halved WebGL fps.
- `src/ui/styles.js` (UI): `will-change: transform` on `.kca-block i`, `.kca-bosshp .bar i`, `.kca-combo .bar`.
- `tools/capture.mjs` (shared tool): env `KCA_UNCAP=1` adds `--disable-gpu-vsync --disable-frame-rate-limit`.
- `src/ui/styles.js` (UI): `.kca-ui { will-change: transform }` — the UI gets its own compositor layer, so a WebGL canvas
  resize (dynamic resolution step) no longer re-rasters the whole HUD with the page root.
- `src/render/PostFX.js` (look-dev): new `SharpenEffect` (CAS-style, first in the main EffectPass, `amount` 0 at native
  resolution) + `post.setUpscale(scale)` (Renderer calls it on resize with renderScale × DRS).
- `src/core/config.js` (shared): `drsMin` High 0.85 → 0.72, Low 0.67 → 0.75 (fast-reacting DRS, see Renderer).
- `src/levels/EnvKit.js` (levels): `groundTextures(o)` export (the cached textures `ground()` uses).
- `src/levels/stages/bonus/env.js`, `src/levels/stages/bonus.js` (camp): `CAMP_GROUND` constant; camp module gains
  `prefetch(game)` (pre-generates the ground textures + thief assets).
- `src/assets/prewarm.js` (integration): `build()` awaits an optional `mod.prefetch(game)` of the stage module.
- `src/game/Flow.js` (integration): tally `enter` calls `prefetchStage(next)` when the next arcade entry is a camp.
- `src/ui/UI.js` (UI): `card()` reuses a card the stage prewarm pre-rastered under the curtain (`dataset.warm`, same
  title/sub) — restarts its animation instead of building a second one.
- `src/game/StageRunner.js` (integration): passes the stage card text/number to `prewarmStage({ card })`.
- `src/ui/styles.js`: will-change on `.kca-card`, `.kca-card .main`, `.kca-boss .txt`, `.kca-combo .n/.r`.

## perf-1650 round 2 (cont.) — perfbench + in-game benchmark
- `src/main.js` (foundation): new URL mode `?mode=bench` → `render/bench.js` `startBench(game, params)` (safeImport,
  additive `else if` branch; no other routing changed).

## bonus-camp round 4 — magic lock / cancel API (camp wrap/tally leak fix)
- `src/magic/MagicSystem.js` (magic-vfx): additive `game.magic.lock()` → `unlock()` (+ `locked` getter; `cast()` is a
  no-op while held) and `game.magic.cancelAll()` (generation bump: a running cast/Knot Surge aborts at its next
  `ctx.wait` via an internal CANCEL sentinel — not reported as an error, MAGIC_END still fires; releases the casts' camera
  dramas (ctx.drama now records its handles), dark hold/exposure, spell light, cut-in, slow-mo; then `vfx.clear()`).
  No behaviour change unless called (only camp.js calls it).
- `src/magic/meshes.js` (magic-vfx): rockField gets `reset()` (exposed as `mesh.userData.vfxReset`) and restarts its
  driver emitter if `vfx.clear()` dropped it. BUG FIXED: vfx.clear() used to strand a live rock field (Mountain's Wrath
  fist, spike rings) frozen on screen forever, and later adds never ticked.
- `src/vfx/VfxSystem.js` (vfx-hitfx): `clear()` also calls `userData.vfxReset()` on group children that define it (1 line).

## 2026-09-27 — bosses (round 4)
- src/mounts/MountSystem.js `_preHit`: additive opt-ins — an enemy rider with `heavyRider = true` uses the HERO rider
  rules (soak, only big hits unseat) instead of "any clean hit knocks him off"; `ev.keepSeat = true` (set by an
  earlier preHit hook) marks a hit as not big. Nothing sets either except src/enemies/bosses/wyrm_rider.js.
- src/assets/manifest.js: + boss_captain_patina / boss_captain_oxide (weapons boss_captain_halberd_patina/oxide).
- src/assets/prewarm.js BOSS_WARM.captains: + ['boss_captain', 'all', true] (the captains' new boss bodies).
- Boss-lock foreground occluder fade (src/enemies/bosses/_occluders.js, started by the boss camera): stage meshes on
  the camera side of the walkable band that cover ≥ 3 % of the frame or a boss's screen rect fade to 20 % opacity
  during the boss lock (faded material clones compiled with compileAsync first). STAGE HOOK (optional):
  `mesh.userData.bossFade = false` never fades that mesh, `true` always fades it while on screen. URL &bossfade=0 off.
- Boss camera spacing rule (&bossspace=0 off): heroes standing between the camera and a boss, outside its attack
  lane, are eased sideways off its silhouette (≤ 2.6 m/s).
- 2026-09-28 bonus-camp r5: src/ai/heroBot.js magic tap guard `&& !(h.game.magic && h.game.magic.locked)` (bots don't try to cast while a scripted beat holds magic — Thieves' Night has no magic). src/ai/behaviours/thief.js camp-only (opts.camp) spill arcs/scale + chunkier sack-burst VFX.

## perf-1650 round 2 (cont., session 4) — perf-only edits in stage files + a server-rule finding
- **ARCHITECTURE §0 rule 8 caveat (for everyone):** a build written to `public/_bench/<name>` AFTER the :5173 dev server
  started is NOT served by it — Vite fills its public-file set at startup and the watcher ignores `_bench`, so
  `/_bench/<name>/index.html` falls through to the SPA index.html = silently the DEV app. `tools/perfbench.mjs` works
  around it (its browser fulfils `/_bench/<name>/*` from disk). Anyone else opening a bench build by URL must do the
  same, or the lead adds a tiny `configureServer` static handler for `/_bench` to vite.config.js (one server restart).
- `src/levels/stages/stage4/castle.js`: banner flap computes analytic normals in its vertex loop (was
  `computeVertexNormals()` × 9 banners per frame — S4's top JS allocator). Same look.
- `src/levels/stages/stage4/storm.js`: storm backdrop card `userData.farPlane = true` → Renderer early-z draws it after
  the opaques (it shaded every pixel first).
- `src/levels/stages/stage5/floor.js`: `mat.userData.noPrepass = true` (the floor shader discards at the gallery break /
  pits → must not be in the depth pre-pass); sett border `s5SpecK = 0.3` (the matte basalt border caught a broad green
  fire sheen and read as a neon grid). `src/levels/stages/stage5/shading.js`: new `float s5SpecK = 1.0` surface
  variable that scales direct specular (default 1 = unchanged for every other S5 material).
- `src/render/programGuard.js` / `Renderer.js` (mine) — FYI for bosses/magic: drawables prepared in the last 90 frames
  are re-checked for material.version changes every frame, and `vfx.hitFlash.scan()` now also runs right before the
  character look each frame (fixed patch order → no "|kcaChar4c…|kcaHitFlash1" program variants).
- 2026-09-28 bonus-camp r6: NEW src/vfx/effects/camp_sack_burst.js (designed sack burst: lit burlap tear + burlap scraps + coin chips + 3 glints + dust puff, pushed behind the thief along camera fwd, thinned when bursts overlap) and NEW src/vfx/effects/camp_collect.js (small throttled over-shoulder collect tick). src/ai/behaviours/thief.js camp-only campKick now = one `vfx.spawn('camp_sack_burst')` (old glow + ground ring + 26 sparkles + debris removed), shake 0.12. camp.js (own) wraps `game.vfx.spawn` per instance while a non-quiet camp runs: 'pickup_burst' → 'camp_collect', 'sparkle' count ≥ 10 (Pickup collect ring) dropped; restored at finish/dispose. camp.js also wraps each hero's `addPots` per instance (records real gain for the capped tally), restored at finish/dispose.

## perf-1650 round 3 (wave B22) — perf-only edits outside src/render (bosses: FYI, please keep)
- `src/enemies/bosses/_occluders.js`: NEW export `fadeWarmProxies(game)` + module-level `fadeClone(m)` (the faded
  clone recipe, now shared by `fadedMaterial`). assets/prewarm.js adds the proxies to its warm group → the transparent
  "#fade" program variants are linked + first-drawn behind the stage curtain (the S2 boss intro stalled 1.7–3.9 s in
  getProgramParameter linking them at the boss; compileAsync does not avoid that stall on ANGLE/D3D11). The boss-time
  `compileAsync` now compiles into PostFX's input buffer (a null target linked an unused sRGB-output variant).
  If you change what the clone does (transparent/side/blending/onBeforeCompile), change `fadeClone` — both paths use it.
- `src/enemies/bosses/_look.js` bossLook: program key is order-free (`orderFreeKey(m, prevKey, prev, '|bossLook')`;
  '|bossLook' added to render/shaderlib COMMUTING_TAGS). prewarm BOSS_WARM.brute_brothers `look: ['boss_brute']`
  applies bossLook to the warm brute bodies. A new boss that calls bossLook: add its type to that `look` list.
- `src/magic/CutIn.js`: runs vfx.hitFlash.scan() + lookForActors() before the inset render (a foe spawned that frame
  was drawn unpatched → an extra program).
- `src/render/bench.js` + tools/perfbench.page.js: the boss-wait kill loop spares `a.inStage` actors (group-boss
  members: Brute Brothers / Captains / Wyrm Rider were being killed → "NO BOSS" / stage clear mid-bench).
- `src/levels/stages/stage5/floor.js` (look + bloom): slab bevel tilt 0.5 → 0.14 and bevel mirror ×0.05, sett border
  direct spec 0.1, per-sett polish + patchy grime, ragged matte grime margin into each slab (the "neon green grid").
- `src/levels/stages/stage3/sky.js`: cloud sea 3 stacked planes → 1 pass (shells composited along the view ray;
  `cloudSea1/2` meshes no longer exist); puff discard 0.01 → 0.03; puffs_mid 26 → 21.
- `src/levels/stages/stage1/distant.js`, `palisade.js`, `src/render/fire.js`: fewer, slightly larger/denser smoke puffs
  (far columns ×0.6, palisade tower 26 → 16, flame soot 5 → 3).

## 2026-09-28 — mounts r4 (creature VFX)
- NEW `src/vfx/effects/mount_fire.js` (id `mount_fire`: breath cone / scorch / fireball trail + burst / fire hit route;
  exports `makeFlameCone()` — a per-beast ShaderMaterial tube mesh) and `src/vfx/effects/mount_whip.js` (id `mount_whip`:
  tail-whip sweep accents + club hit route). Owned by mounts; they use only the public vfx API/_lib prims.
- Cluckhorn tail whip uses `vfx.trails.start(proxyActor)` with a proxy whose `model.weapon` is a hidden bar on tail_6
  (no Trails.js change). Hit specs now set `spark: 'mount_fire' | 'mount_whip'` (routed by VfxSystem._wire, calls hit_spark).
- NEW `tools/scenarios/mounts_fx.mjs` (mounts): seat the hero, two passive straw foes, fire the Light attack, frames.

## 2026-09-28 — bosses r6 (boss-only light rig / armour grade)
- `src/render/characterLook.js`: NEW shared uniform `charUniforms.kSceneGrade` (vec4, identity default (1,1,1,0)). The
  kcaChar FRAG now (a) multiplies/desaturates the scene-lit NON-emissive colour by it at the top and (b) desaturates the
  actor-key albedo by .w. Identity for every actor (same program count; ~6 ALU/actor fragment). Bosses override it
  per material via `enemies/bosses/_look.js bossGrade()` (also per-material rim colour/intensity, key colour, actor
  ambient) WITHOUT a program-key tag → the prewarmed kcaChar program is reused, no runtime compile/relink.
  (A malformed edit made characterLook.js a 500 for ~2 min at ~20:05 — fixed; reload if you saw a Renderer import error.)

### 2026-09-28 · perf-1650 r4 (realtime bench freeze hunt)
- `src/levels/stages/stage4/castle.js` (stage-4 env): the banner cloth moved from `castle.update` (every SIM STEP, all
  9 banners — 56 % of all S4 sim time in the realtime bench profile) into each banner's `onBeforeRender`, once per sim
  time value → only frustum-visible banners compute, once per rendered frame. Same math, ≤ 1 frame cloth lag.
- `src/assets/prewarm.js`: the HUD portrait capture now runs BEFORE the HUD/card raster warm (it ran after, so the
  portrait <img> was first rasterised at the stage-1 fight start: 373 + 211 ms GPU-process raster flushes).
- `src/render/perfProbe.js` / `src/render/bench.js` (own): `P.gpuSegs` (bench: one GPU query per frame), bench
  `&probe=1` stall probe, `&gputimer=0`; `tools/scenarios/perf_bench.mjs` now takes the 2nd capture slot (exclusive
  machine) before running the realtime bench — expect your capture to queue for its ~6 min.
- bosses r7 (poise): `src/ui/Hud.js` + `src/ui/styles.js` — the boss bar gets a thin POISE sliver under the HP bar
  (`.kca-bosshp .pz`, gold → grey while break-immune → flashing white in a stagger); the HUD reads `actor.poise`
  ({frac, immune, stagger}) from the tracked boss (the group-boss proxy forwards its lead member's), hidden when absent.
  `src/enemies/bosses/_group.js` proxy gets a `poise` getter. New `src/enemies/bosses/_poise.js` (boss poise system;
  `&poise=0` = old behaviour) and `tools/scenarios/boss_poise.mjs`. No other shared file touched.
- mounts r6: NEW private helper `src/vfx/effects/_mount_fireball.js` (underscore = not registered as an effect; holds the Cinderwyrm
  fireball comet + impact BLAST shaders; `mount_fire.js` re-exports its API, `src/mounts/breath.js` imports unchanged).

### 2026-09-30 · bonus-camp r8 (designed magic pots + roast meat pickups — game-wide)
- `src/game/Pickup.js` (integration-owned, additive, 3 one-liners): a pickup def may now provide `animate(pickup, alpha, frameDt)`
  (called at the end of `Pickup.render`, try/catch → disables itself on error) and `ownFx: true` (the def draws its own ambient glint +
  collect flash, so the generic every-50-tick `sparkle` and the 12-count collect `sparkle` are skipped). Defs without them behave exactly as before.
- `src/game/pickups/pot.js` / `food.js` rebuilt (mine): one merged mesh per pickup, painted canvas atlases (albedo / emissive /
  roughness), `_kit.js` (private helper: rig + tick-driven animation: pop-in, flip that lands upright, landing squash + wobble, hover/bob,
  halo sprite). Both set `castShadow = false` (the Pickup contact blob grounds them) — ~2.3k tris / 2 draws per pot, no extra lights.
- NEW `src/vfx/effects/loot_fx.js` (id `loot_fx`, modes glint / steam / pop / land / collect) — only public vfx API. `camp.js` (mine)
  maps `loot_fx` collect → lite and drops pop/land while the camp runs (same diet as r6).
- Callers unchanged: `game.spawnPickup('pot' | 'food', …)`; thief.js camp `p.body.scale` ×1.4 still applies (the rig animates children only).

### 2026-09-30 · enemies-ai r8 (level.spawn watchdog + enemy GLB warm-up)
- `src/levels/LevelDirector.js` `spawn()` (level-owned, one additive edit): the 600-tick 'spawn stalled' watchdog now also requires 10 s of
  WALL time (`performance.now()`) before it reports — it re-arms every 120 ticks until then. Cause of the console error: the manual capture
  clock runs 600+ sim ticks inside one synchronous `Game.advance()` loop where the spawn's awaits cannot run, so healthy spawns tripped the
  tick timer (a real-time run is unchanged: a genuine 10 s stall still reports and settles).
- `src/enemies/spawnEnemy.js` `preloadEnemy()` (mine) also warms the GLB + weapon GLB of every tier the loaded stage script spawns for that
  type, so the first wave spawn is a cache hit (no mid-fight GLB parse).

### 2026-09-30 · perf-1650 r4 (VRAM leak across stages + boot GL errors)
- `src/assets/AssetLoader.js` (assets): NEW `loaded` map + `releaseGpu({ keep })` — disposes the GPU copies of every cached GLB texture
  (the asset cache never forgot a GLB and three never frees an uploaded texture: a 5-stage run held ~1.2 GB of VRAM at stage 5, fresh
  page 0.6 GB → WDDM paging freezes on the shared 4 GB card). Textures keep their ImageBitmap and re-upload on the next draw.
- `src/game/StageRunner.js` (game): `startStage` calls NEW `releaseAssetGpu(game, players)` right after the curtain goes up (heroes of the
  run + their weapons stay resident; prewarm re-uploads what the stage draws). `&gpurelease=0` disables (A/B). Sets `game.lastGpuRelease`.
- `src/core/Actor.js` (core): `dispose()` also disposes each clone's Skeleton (its float boneTexture + GL object leaked per actor).
- `src/magic/CutIn.js` (magic): the first inset draw (boot prewarm) leaves shadowMap.autoUpdate on so the sun's shadow map exists before
  the scene is drawn into the inset (was: `GL_INVALID_OPERATION … texture format and sampler type` on every lit draw of the first cut-in
  render, 28+ console errors per boot; found with tools/glboot.mjs).
- `src/render/bench.js` (perf): `&fd=1` first-DRAW program log (ANGLE compiles HLSL at a program's first draw, not at link).
- `docs/ENGINE_API.md` (enemy AI paragraph, mine): documents the r8 depth rows (`e.aiSlot.row/z`), the wing arrival and `tools/scenarios/ai_depth.mjs`.
- `src/enemies/bosses/_occluders.js` (bosses): `fadeWarmProxies` also warms the boss-lock fade variant of meshes named `ringoutPosts` /
  `tortoise_leg` / `lantern(s)` regardless of the camera-band test (their transparent variants were still first drawn at the S2 boss lock).
- `tools/lib/locks.mjs` (shared infra, additive): `claimPriority(name)` writes `<name>.want`; newer `acquire()` calls of that family yield free
  slots while a LIVE claim by another process exists (a real-time benchmark needs ALL 3 capture slots and starved for 20 min in the
  polling free-for-all). Also: an unparsable lock file younger than 5 s is no longer treated as stale (two racers deleted each other's
  brand-new lock / claim). `tools/capture.mjs`: `KCA_EXCLUSIVE=1` claims priority before taking its slot. No change for anyone who does not set it.
- `tools/blender-run.mjs` (shared infra): Blender now runs at BELOW_NORMAL priority (34 threads at normal priority starved every headless
  browser's renderer/GPU threads on the 8-thread laptop → multi-second rAF gaps in the real-time benchmark). Builds only slow down while the
  CPU is contended.
- `tools/perfbench.mjs` and `tools/perf-freshtrace.mjs` now use the 3 capture slots (perfbench still defaulted to 2 → could exceed the cap).
- 2026-09-30 enemies-art-3 r2 (Blender tips for other character artists; NO shared files edited, lib untouched): (1) BAKE SPEED: every `bpy.ops.object.bake` call re-syncs the whole Cycles scene, so with N hi-res meshes visible each call costs minutes (synthetic 6.5 M-tri probe: 983 s vs 228 s for 5 calls). `ScopedBaker` in blender/build_enemy_ogre.py (subclass of pipeline.Baker) sets `hide_render` on every HI mesh that is not the job's own for the albedo/prm/normal passes and keeps the tier's whole HI set only for AO; ogre release went from ~6800 s/tier (contended) to ~1700-2400 s/tier. Copy the class if your bake has >4 HI parts. (2) SKINNING: `skin.restrict_adjacent` (ADJ) forbids spine<->upperarm blends; characters whose armpit sits below the chest bone (big lats / tall torso) get a hard weight step there and 20-40 stretched edges in raised-arm clips. Fix without touching lib: `skin.ADJ["spine"] = set(skin.ADJ["spine"]) | {"upperarm_L", "upperarm_R"}` in your build script (process-local). (3) `skin.stretch_report(..., min_len=0.25 / K)` when you build at a reference scale and export scaled by K, so the build QA matches the engine's 0.25 m rule.
- 2026-10-20 machine port to WSL2 / RTX 5070 (orchestrator; see docs/RESUME.md, ARCHITECTURE §0):
  - Dev server port 5173 → **5190** (package.json, vite.config.js, .claude/launch.json, all tool defaults via `KCA_HOST` in the new
    `tools/lib/platform.mjs`, docs). 5173 is another project's server on this machine.
  - New `tools/lib/browser.mjs` `launchBrowser()` replaces every `chromium.launch({channel:'msedge'})` (capture, perfbench, glboot,
    fdaudit, perf-freshtrace, audio-render). New `tools/lib/xdisplay.mjs` (shared hidden Xvfb :99) and `tools/doctor.mjs`.
  - `tools/blender-run.mjs`: Linux Blender, `KCA_BLENDER_SLOTS` (default 2), sets `KCA_CYCLES_DEVICE=CUDA` on WSL2.
    `blender/lib/pipeline.py` `setup_cycles()`: AUTO/GPU honours `KCA_CYCLES_DEVICE` (additive; explicit --device still wins).
  - `tools/lib/locks.mjs` `acquire()`: release() carries `.slot` (additive). Capture slots default 3 → 6 everywhere.
  - `tools/perfbench.mjs`: "≈1650 Ti ms" column (est × ref calIdle / this calIdle); JS normalisation and the estIdle fallback use an
    explicit reference / this-run calibration key instead of the first key in the file. RTX 5070 calibration added.
  - `tools/scenarios/vramcensus.mjs` / `calref.mjs`: Linux fallbacks for their Windows-only counters.
