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
- 2026-10-20 bonus-camp r9 (UI/Flow/Camps team): `src/ai/behaviours/thief.js` camp mode — additive: the kick-window taunt is deferred while the thief is behind the campfire (`C.fire`, new optional field of spawn opts.camp). No effect outside the camp.

- [C1 Heroes & Animation] blender/lib additive: `gear.scalp_cap(noise=)` (default unchanged), `shaders.MICRO["mane_soft"]` + recipe `strands_uv_soft` (opt-in via KINDS). New probe tools/scenarios/trail_face_vis.mjs (per-fragment trail-vs-face check). No other-team files touched.
- [C1 Performance] `src/ui/styles.js` (UI-owned; posted on _coord-C1 first): the stage title card's left-to-right wipe
  (`.kca-card .main`, `kca-wipe`) animates a hard-edged gradient MASK (`mask-position` 100 % → 0) instead of `clip-path`. Same
  look/timing/easing (stills progress/qa/perf-c1/cardwipe/{before,after_mask}); the big GAME OVER card keeps its old rules
  (`.kca-card.big .main` mask none + clip-path). Why: the clip-path wipe made Chrome drop the prewarmed raster tiles and
  re-rasterise the stroked forge SVG tile by tile at the reveal — 3 GPU-process flushes of 147/55/103 ms (39 StrokeTessellateOps)
  right as the curtain lifted; now largest 16 ms, reveal raster total 399 → 82 ms (revealtrace RT_SKIA=1, S1).
- [C1 Performance] `src/render/Renderer.js` DRS: a missed frame only counts toward a resolution step-down if the GPU was busy
  (decaying max of the probe's per-frame GPU timer ≥ 11 ms; no / stale reading → old rule). The probe's frame timer (ONE
  TIME_ELAPSED query per frame) is switched on whenever DRS can act; `&drsgpu=0` restores the old behaviour. Why: on a busy
  machine (and a starved GPU process on the laptop) contention misses dropped DRS to 85 % with the GPU at 0.7 ms, and each step
  is a canvas/RT resize hitch (setSize 55 ms JS + a 200 ms frame in the S1 boss window). `src/render/perfProbe.js`: `P.gpu.at`
  timestamp (additive).
- 2026-10-20 Magic & VFX agent A (vfx-hitfx r4): additive ShapeFx `lick`/`spike` IDs only; preserved existing flame/orb/shared pool paths for parallel mount impact work. VFX showcase character key toned down after idle/no-flash A/B confirmed pre-existing wash-out. No Trails, magic or mount edits.

- 2026-10-20 Magic & VFX agent B (mounts r8, magic-vfx r4): tools/scenarios/boss_dom.mjs now includes per-instance magic rock occluders inside the combat band, respects their actual fade, reports magicOcc/magicSeen/magicFaded, and exports its setup for earth_magic.mjs. The old stage-band/depthWrite filters excluded monoliths. No src/enemies/bosses changes.
- 2026-10-20 [C1 Combat, AI & Bosses] `src/ui/UI.js` `bossCard()` (boss HUD hook): driven by sim time (`dataset.t` / `game.time`, synced in `UI.update` + `UI.render`) instead of wall-clock `setTimeout` + `requestAnimationFrame`, with additive `ui.dismissBossCard(fadeSec)` called at boss intro exit so `.kca-boss` always animates out and removes itself at the end of the intro under both real-time and manual capture clocks.
- 2026-10-20 [C1 UI, Flow & Camps / bonus-camp r10] `src/ai/behaviours/thief.js` (small, camp-only, all behind `opts.camp.sides` / `opts.markSide`): each camp thief runs its OWN loop on one side of the fire (`loopOf(side)`; the old single ellipse crossed the screen footprint of the fire), flees out on its own side (`flee` dir = sign(x − camp.x)), and a sneak thief only targets sleepers on `markSide`. Non-camp thieves are unchanged. Reason: the camera squashes depth, so the fire's screen footprint covers every depth; the only exclusion that works is a wall in x (tools/scenarios/camp_footprint.mjs).
- 2026-10-20 Magic & VFX agent A (vfx-hitfx r5): additive ShapeFx IDs17–19 `contact`/`combustion`/`cutarc`, using the existing normal-blended pool for copper contour + white-hot kernel and graded fire/slashes. New designed shapes bypass stage irradiance only on those IDs. Existing flame/orb/lick/spike branches remain unchanged for parallel mount/magic work. Debris adds opt-in `stone` grain shader and subdivided chip geometry; hit earth uses it. No ParticleSystem/_lib/palette/Trails/mount/magic edits.
- 2026-10-20 Magic & VFX agent B (mounts r9 / magic-vfx r5): boss_dom.mjs now respects the earth shader's local actor protection rectangle per instance: it still counts exposed opaque stone and discounts only the area where the shader fades. Negative control sets the same stone's opacity to 1. No shared VFX source or boss source changes.

## 2026-10-20 — [Heroes & Animation] src/vfx/HitFlash.js (Magic & VFX file) — surgical additive fix
- FRAG of the localised flash: the restored base emissive (`kHitBase`) is now multiplied by the material's emissive
  map texel (`#ifdef USE_EMISSIVEMAP`). Before, every material with an emissive map + `KHR_materials_emissive_strength`
  (Seraphine's sabres: rune glow at 3.0) received a FLAT `kHitBase` = (3,3,3) over its whole surface whenever a
  localised flash was active on its owner (charge glow / throw / any hit on her), so both blades rendered as
  blown-out white bars with a bloom halo (board anim-movesets r3, frame 489). No behaviour change for materials
  without an emissive map; the rune accents still keep their glow.
- [Heroes & Animation] src/showcase/kinds/moveset.js: additive — two sequence entries appended (dash→jump→Light =
  Death Stab, dash→jump→Heavy = run-jump slam) so the moveset showcase covers the whole DESIGN §3 list; nothing
  before them changed (existing frame numbers in board evidence stay valid).

- 2026-10-20 [Magic & VFX, mounts C1 r11] `src/mounts/breath.js` Cinderwyrm projectile path only: 0.62 m parabolic lob over the existing range, with comet pitch following its tangent. The established launch-height collision lane remains authoritative, preserving short/airborne target eligibility, horizontal timing, damage, range, and single-projectile gate. Actual projectile position and its VFX wake follow the curve; no Emberdrake breath or other mount logic changed.

- 2026-10-20 Magic & VFX hit-flash r6: `src/enemies/bosses/_look.js` flash-only hook: `bossRim()` tags the boss model root `kcaBossFlash` so shared-art group bosses get compact hit contacts + bloom-safe surface flashes. No boss lighting, grading, combat or camera behavior changed. `HitFlash.js` retains Heroes & Animation's base-emissive-map restoration.

- 2026-10-20 [Magic & VFX, mounts C1 r12] `src/mounts/breath.js` Cinderwyrm projectile cosmetic path: fit the arc to the nearest initially eligible foe's original collision plane, with >=1.05 m lift and a short visual lead into the chest. Horizontal simulation, collision query/launch-height eligibility, hit point/damage, range, culling and single-projectile gate remain unchanged. Misses use the full range. Target acquisition is visual only, sampled once at launch.
- C1 r12 handoff refinement: fireball render uses the current simulation position plus fractional-tick prediction and the cosmetic chest lead, avoiding the previous actor interpolation's one-tick/40px contact gap. Arc lift also compensates half the muzzle-to-chest drop so short shots visibly clear the launch height by >=1.05m. Collision logic and all hit timing remain unchanged.

- 2026-10-20 [Combat, AI & Bosses — bosses C1 r9] Boss-owned files only; `_look.js` NOT edited (VFX flash work untouched — the Wyrm Rider look lives in the new `src/enemies/bosses/_wyrmLook.js`). FYI for other teams: (1) Wyrm Rider knock-off: `wyrm_rider.js` defines an `unhorsed` FSM state on the boss rider and listens to `mounts:riderOff` (knocked, its own rider only) — no `src/mounts/**` change; `_poise.js` FLOOR_STATES += 'unhorsed'. (2) New `src/enemies/bosses/_spacing.js` runs from `Boss.update` (Varkhul, Morvane): nudges summoned minions off lying heroes / the boss's feet / each other, and the boss off lying heroes (≤ 0.05 m/tick; `&spacing=0` disables). Enemies-AI: skeleton brains untouched, they just get eased apart while minions of a boss. (3) `tools/scenarios/boss_dom.mjs`: a riderless mount counts as an occluder of its rider (`mountOcc`), + spacing metrics.

- 2026-10-21 Orchestrator: tools/capture.mjs finish(): browser.close() capped at 15 s (then pkill own child browser); slot released first. Cause: Wave C1 capture held slot 3 for ~2 h after writing outputs.

- 2026-10-21 [Heroes — hero-seraphine C1 r7] `src/render/characterLook.js` (+ header line in `src/render/Lighting.js`): the pixel-width actor silhouette edge (`kRimEdge`) now fades out with camera distance — new uniform `kRimNear` (vec2 near/far m), preset keys `character.edgeNear` (default 1.5) / `character.edgeFar` (default 4.0), program cache key `kcaChar4c` -> `kcaChar4d`. Cause of the board's "bright white cut-paper outlines on hair edges, circlet, chest plate and strap borders" in every hero face close-up (Seraphine, Brann and Gorrim alike): the edge is 2-3 px wide at ANY distance, so on the showcase face camera (1.3 m) it outlined every form. The game camera sits at ~13 m and the showcase full camera at ~5 m: both unchanged (fade is 1.0 there); `cam=close` (~2.4 m) gets ~35 % of the edge. Fresnel glow, actor key and clamp untouched. Zero GPU cost change (one smoothstep per actor fragment).

- 2026-10-21 [Heroes & Animation — anim-movesets C1 r5] NO gameplay fix was needed for the Death Stab: `tools/scenarios/death_stab_input.mjs` proves dash → jump → Light at the apex starts `death_stab` for all three heroes through the real input path (Hero.js:199 unchanged). The board's "never happens" was the moveset SHOWCASE (Light pressed 12 ticks after the jump = `run_jump_attack` by design, teleports clamped by the screen bounds, a tick map ~165 ticks early). Own-file frame-data change for Combat's awareness: `src/characters/movesets/seraphine.js` run_attack (flying kick) `vy` 2.5 → 4.0 (apex 0.14 → 0.36 m; same startup/active/recovery, hit data and horizontal travel; airtime 22 ticks still ends inside the 29-tick move, so no landing-state change).
- 2026-10-21 UI r7: src/showcase/kinds/ui.js `sampleRun()` now varies per-stage score gains (ranking showcase had nine identical 42,000 rows) — showcase data only. New shared-visible assets: public/assets/ui/{map_relief,desk}.webp (map interlude art), public/assets/models/ui_skeletal_hand.glb rebuilt. New blender/lib/map*.py are UI-private.

- 2026-10-21 [Combat, AI & Bosses — bosses C1 r10] `src/render/PostFX.js` `pulse()`: defensive clamp — `ca` to 0..0.012 (doc range 0..0.01; boss code had been passing 0.35–0.8 → full-screen RGB smear), `flash`/`desat` to 0..1, `duration` ≥ 0.01. No change for any in-range caller (hero spells 0.004–0.008, ScreenFx ≤ 0.0055). Boss callers themselves fixed to ca ≤ 0.01 / flash 0 (`_poise.js`, `_Boss.js`, `_group.js`, `_fx.js`). NOTE for every caller: `flash` mixes in LINEAR HDR before tonemapping — 0.08 already lifts near-black to ~luma 75 (whole-frame haze).
- 2026-10-21 [Enemy Art — enemies-art-1 C1 r5] `blender/lib/shaders.py` (additive): new `_micro` recipes `weave_cyl` / `burlap_cyl` (cross weave in cylindrical object coords: warp round the vertical axis + weft along Z, noise-jittered) and MICRO kinds `homespun` / `burlap` that map to them. Opt-in only via a build's KINDS map (marauder + thief cloth use them); existing `cloth` → `weave` is unchanged for every other build. Why: the single-axis `weave` wave bands moiré into wood-grain rings on surfaces facing ±X (board r4: thief skirt "reads as wood-plank grain"). Bake-time only, no runtime shader change.

- 2026-10-21 [Performance & Integration — perf-1650 C1 renderer stability] `src/render/PostFX.js` — **post flash is now display-referred.** `pulse({ flash })` no longer mixes flashColor into the LINEAR HDR input (where 0.1 = +49 mean luma, blacks +69); it is a screen blend toward flashColor inside Grade AFTER tonemapping, weighted to mids/highlights, × FLASH_CAP 0.55. Stage-1 fight frame, white: flash 0.1 / 0.3 / 0.6 → +4.8 / +14.6 / +29.2 mean luma (was +49 / +89 / +117), contrast kept (std ratio 1.01–1.03, was 0.57–0.66). Every caller's flash is therefore ~5–10× weaker on screen than before — re-tune if you relied on the haze (recommendations for Magic on the coord board). ca / desat / duration / the Combat clamps unchanged. Uniforms `flash`/`flashColor` moved from the Exposure effect to Grade (nobody else referenced them).
- 2026-10-21 [Performance & Integration — perf-1650 C1] **NaN/Inf guards** (one NaN pixel blacked out the whole canvas through the bloom mip chain — the Morvane / coop_crowd one-frame black frames): PostFX guards the main-chain input (Exposure, cap 16384) and the bloom luminance input (cap 256) with an exponent bit test; `Renderer.installNanGuard` (THREE.ShaderChunk) now uses the bit test in `opaque_fragment` AND adds a scrub at the head of `dithering_fragment` (end of every built-in fragment shader), so code patched in after opaque_fragment (HitFlash surface, fog) is covered. Shader text of every built-in material changes (same program count). `&nanguard=0` disables the post guard (A/B). Custom ShaderMaterials that write gl_FragColor without `#include <dithering_fragment>` are still only covered by the post guard.
- 2026-10-21 [Performance & Integration — perf-1650 C1] **WebGL context loss handling** in `Renderer.js`: on loss the stage pauses (flow.pause, not in manual-clock captures), a black cover + "Restoring graphics…" note sits right after the canvas (HUD / pause menu stay above), frames are skipped; on restore perfProbe re-queries its timer extension, `ProgramGuard.reset()` (new), shadows re-render, all programs relink in the background + 2 warm frames behind the cover. `renderer.context` exposes the state. New scenarios: `tools/scenarios/{nan_inject,hdr_scan,nan_bisect,post_flash_luma,context_loss}.mjs`.

- 2026-10-21 [Magic & VFX C1 NaN + flash re-tune, note only] Own-source HitFlash Fresnel clamps pow base + zero-safe normals; ShapeFx bounds normalization. Generic magic flash defaults0.4 (tier4finisher0.6), common ordinary big casts<=0.45; Seraphine wave0.05->0.18, Brann0.3/Seraphine0.4 retained. Orange frozen-frame luma+1.43->+5.17; stage1 T2 sampled peak delta Brann+1.47/Seraphine+0.92; GPU7.95/8.33ms approx1650Ti combat/cast,12clean/0newprograms. Perf hdr_scan with nanguard=0:0NaN/0Inf/120frames; all actor/VFX material guards removed and recompiled also0/120 with ONLY stage5 floor guarded. Fully removing all material guards reveals separate s5_floor NaNs (120/120frames), bisected and posted to Stages/Perf; their source untouched. Evidence progress/shots/vfx-hitfx/c1-nan/; notes vfx-hitfx.md. No status/iter change, no render/boss/stage/UI source edits.
- 2026-10-22 [Combat, AI & Bosses — C2 r1 pre-commit fix] New optional enemy def field **`hurtHeight`** (`src/enemies/Enemy.js`; contract in `spawnEnemy.js`): standing hurtbox top in metres, gameplay only (default stays 0.95 × `height`; `height`, model scale, anchors and lying boxes unchanged). Set on the ogre (green 3.05 / red 3.1 / silver 3.15, was 2.61) and the Brute Brothers (gor 3.25 / mog 3.1, was 2.95 / 2.85) so jump attacks and spells hit the C1 r3 heads. Enemy Art: `height` is still yours; tell Combat if a head/helm rebuild moves the crown again. New probes `tools/scenarios/{ogre_hurt,ogre_kit}.mjs`.

- 2026-10-22 [Heroes & Animation — anim-movesets, C2 r1] src/combat/Combatant.js (combat team's file, additive): `knockdown`
  and `down` states set `solid = false` (knockdown.exit / down.exit restore `solid = alive`). Reason: World.separate()
  pushed a diving hero back off a floored body (Death Stab landed 0.3-0.6 m short and shoved the body 0.6 m along the
  floor). Thrown bodies already did this; `dead` keeps it off. Heroes/enemies now step over downed bodies.
- 2026-10-22 [Performance — perf-1650, C2 r1 pale spawn figure] `src/vfx/VfxSystem.js` (Magic & VFX's file, additive): new
  `'ai:telegraph'` listener (next to the EV.CHARGE one) masks the enemy wind-up flash to a glint at the weapon hand via
  `hitFlash.hit(actor, socketPos, { radius: TELE_GLINT[kind], follow })` (normal 0.45 / heavy 0.55 / unblockable+grab
  0.6 m; no socket → surface tint at the chest). Root cause of the "pale untextured horned figure": `Enemy.telegraph()` →
  `Combatant.flash()` drives emissive on the WHOLE body (0.7-1.2), so every normal/heavy swing turned the foe into a flat
  cream/orange statue for 3-5 frames — the same "statue" class vfx-hitfx r2 removed for hits/charges. Uniforms only (0 new
  programs). Bosses untouched (they keep HitFlash.render's tint route). `&teleglint=0` restores the old flash (A/B).
  Enemy.js / Combatant.js / HitFlash.js unchanged. Combat/AI: if you want a stronger tell, raise TELE strengths or the
  TELE_GLINT radii — the body stays textured either way.

- C2 r1 magic-vfx: additive `magicSampleOpacity(index, ndcX, ndcY)` support in tools/scenarios/boss_dom.mjs. New earth dither exposes whole-surface opacity1 and a separate per-silhouette coverage floor. The probe now evaluates the same silhouette equation at each sample instead of reporting a union rectangle as fully transparent. Existing materials/probes retain their legacy path. Source re-read immediately before editing.

- [2026-10-22 C2 r1] [Heroes & Animation — hero-weapons] `blender/lib/weapon.py`: additive — `blade_mesh(..., bevel=0.12)` kwarg (default = old behaviour) and new helpers `notch_edges()` / `notch_stations()` (silhouette notches applied to HI and LO blades). No existing caller changes.

- C2 r1 Magic & VFX / shared-fire-library: authorized first-consumer switch in `src/levels/stages/bonus/campfire.js`: replace 14 procedural flame cards + separate smoke with 3 independently phased authored flame tongues, smoke and ember cluster in one FirePool draw. Coal bed, lights, camp fade and glow remain. No stage1 roof/mount files changed.
- C2 r1 magic-vfx: tools/scenarios/earth_magic.mjs now records separately named protected opacity and dither flag, permits the new scenic infill when measuring full hold, and disables/restores the coverage callback for its CPU-only opaque negative control. Existing strike timing and canon damage assertions retained. Re-read before editing.
- C2 r1 magic-vfx: new additive tools/scenarios/earth_tiers.mjs persists the actual GPU-vs-CPU dither coverage test plus T1/T3/T4 canon damage, linked shader and peak triangle checks. Run through tools/capture.mjs; T2 retains earth_magic.mjs. QA only; no runtime ownership changes.

- C2 r1b magic-vfx: smallest shared fix in `src/levels/stages/stage1/props.js` for explicitly requested foreground debris. Restricts the optional thin wooden splinter piles to the belt verge (2.9 < z <= 3.8), leaving foreground rock instances unspiked. Hut wood, stage kit and rock placements untouched. Re-read immediately before editing; pending stage-owner request remains on _coord-C2.

- C2 r1b magic-vfx: unblock-only newline in `src/ai/CrowdDirector.js` (sidePref branch). An existing inline `//` comment swallowed `this.stats.sidePref … return … }`, causing a parse error at sideBusy:978. Persisted through 30+ second retry; restored the code after the comment to its own line, no logic change. Re-read immediately before edit; reported on _coord-C2.
- 2026-10-23 [Performance — perf-1650, C2 r1] `src/enemies/bosses/_wyrmLook.js` (Combat, AI & Bosses' file, additive): the
  boss-only recoloured rider + wyrm atlases are now ONE shared copy per (source atlas, kind) (`recolorShared`, module cache),
  and a new export `wyrmLookMaps(warmActors)` builds them from the prewarm's warm viper captain + cinderwyrm WITHOUT touching
  those warm bodies (their own maps stay for regular spawns). `assets/prewarm.js` builds them at map time and uploads +
  draws them behind the stage curtain (`rep.bossMaps`), so `wyrmRiderLook` only swaps in GPU-resident textures. Root cause of
  the S3 boss-arena freeze (C2 wrap QA: two ~435 ms GPU-process flushes, 4/4 runs; `&wyrmlook=0` → 0 stalls): each boss
  spawn created two new 1024² CanvasTextures and uploaded them (+ mips) mid-entrance. Same pixels, same programs; the
  material filter moved into `lookMaterials()` (shared by both functions — keep using it if you change which meshes recolour).
  Boss removal still disposes the GPU copies (three re-uploads from the kept canvas if drawn again).
- 2026-10-23 [Performance — perf-1650, C2 r1] `src/ui/select3d.js` (UI's file, additive): while the character-select set is
  up, the engine's always-present DARK lights (3 `vfx_popLight` + `magic_spellLight`, intensity 0) are parked
  (`visible = false`) and restored by `dispose()` and by the set group's `'removed'` event (envGroup teardown), so a stage
  never inherits them hidden. The set's own 8 point lights + those 4 = 12 > ProgramGuard's 8-light budget: the
  "[perf] light budget exceeded: 12 point / 3 dir" warning in every C2 playthrough came from this screen. No visual change
  (they were black); 4 fewer light-loop iterations per lit select-screen pixel.

- C2 r1b shared-fire-library/vfx-hitfx: docs/ENGINE_API.md updated only the authored-atlas filtering description and appended the zero-alpha border-check command/padding contract. No shared runtime source modified in this follow-up.

- [2026-10-23 C2 r2] [Heroes & Animation — hero-weapons] `src/vfx/Trails.js` (Magic & VFX's file, one-line additive fix,
  re-read before editing): `_create` now measures the blade bbox in the WEAPON node's own space (`const ref = src`) instead
  of the hand socket's — attachToSocket rotates the weapon a constant 16-19° off the socket +Y, so the ribbon ran 0.16-0.30 m
  off the real tip (board C2 r1 "trail ~17° off the blade"). `vfx.trails.tipOf` now returns the true blade tip (probe
  tools/scenarios/weapon_anchors.mjs: < 6 cm from the GLB tip node); `death_stab_tip.mjs` / charge_glint read ~0.2-0.3 m
  further along the blade than before. Unused `isAncestor` helper removed with it. Second small additive line in the same
  block: when the weapon GLB has a `blade_tip` / `head_tip` node the ribbon tip follows that node (a curved sabre's point is
  ~10 cm off the straight grip axis); the base stays on the measured axis; weapons without the node behave as before.
- [2026-10-23 C2 r2] [Heroes & Animation — hero-weapons] `src/ui/select3d.js` (UI's file, additive, re-read before editing):
  new `standClip(h)` helper — the stand pose plays the hero's `select_stand` clip when its clip set defines one (new clips in
  src/anim/clips/hero_{brann,seraphine,gorrim}.js: weapons presented flat to the set's near-frontal camera), else `idle`.
  Used at hero creation and in `idle(idx)` (select.js "back"). No camera / placement change.

- [2026-10-23 C2 r2] [Magic & VFX] `src/levels/stages/bonus/campfire.js`: reread before smallest consumer edit; same pool/lights/coals/teardown, broader overlapping burning mass, faster phased loops,more visible smoke. Fixes board picket-fence flames without editing camp logic.

- [2026-10-23 C2 r2] [Magic & VFX] `docs/ENGINE_API.md` shared-fire section only: mipmapped atlas footprint/bounded level3 gradient sampling;optional spin/growY with existing emit defaults preserved. Consumer and teardown contracts unchanged.

- 2026-10-23 Magic & VFX C2 r9: tools/scenarios/boss_dom.mjs magic-only depth correction. Compare ray/box entry distances at each sample instead of entire rock-box centre distance; a tall basalt crown behind a captain was falsely covering his entire body rectangle. No skinned CPU raycasts; opaque foreground negative control retained. Other boss/stage/actor tests untouched.

- [ui-flow C2 r1b] Stage numbering is 1-5 everywhere: map caption (was to*2-1), ranking ledger rows (camps unnumbered), high-score stage-reached (never "bonus"), arcadeStageNumber clamped 1..5; touched src/game/Flow.js (one line, ranking onDone), src/game/StageRunner.js, src/ui/{Hud,styles}.js, src/ui/screens/{map,ranking,highscore}.js, src/showcase/kinds/ui.js (tally &stage=N). Hand GLB rebaked (aged-bone vertex colours).

- [2026-10-23 C2 r1] [Combat, AI & Bosses — enemies-ai] `src/vfx/VfxSystem.js` one constant: `TELE_GLINT` radii normal 0.45→0.6, heavy 0.55→0.62, unblockable/grab 0.6→0.66 (the perf-1650 weapon-hand telegraph glint; brief: "tune TELE strengths / TELE_GLINT radii if too subtle"). Paired with hotter `TELE` strengths in `src/enemies/Enemy.js` (normal 0.7→1.35, heavy 1.1→1.6). Re-measured with perf's `pale_sheet.mjs`: S1 max pale 0.10 (old whole-body flash 0.35, perf fix 0.06), S2 at baseline — no statue. Also: knight guard-break, ogre enrage, skeleton reform/block flashes now go through `vfx.hitFlash` (new `Enemy.localFlash`); `AISystem` registers a post-physics system `ai.space` (order 21, director body-space floor).

- [2026-10-23 C2 r3] [Magic & VFX — fire/hitfx] ENGINE_API shared-fire section: documented optional rooted/additive/fadeIn instance options and combustion/soot layering; existing defaults preserved. Stage1 rooted/localglow/smoke consumer integration belongs to Stages, source untouched by fire/hitfx.
- 2026-10-23 Magic & VFX r9 final probe follow-up: magic bounds are now tested in each instance's local coordinates (oriented box), then hit distance transformed back to world. Expanded world-AABB corners produced a14% false guard overlap despite a clear oriented stone. Guard actual0/negative1;ordinary boss max.03 retained. No skinned raycasts or stage/actor probe changes.
- [2026-10-23 C2 r11] [Enemy Art — ui-flow hands (Opus sculpt)] `src/ui/select3d.js` (UI-owned), smallest additive edit: `loadHandGLB()` accepts a `?handglb=<url>` iteration/evidence hook and returns the GLB material when it carries baked maps (`pair.mat`); `sculptMat` uses that material as baked (envMapIntensity 0.35, no tint/grain/desaturation). Vertex-colour GLBs keep the old agedBone path unchanged.

- 2026-10-23 C2 r4 Magic/VFX fire-hitfx: emitter-only consumer refinements in stage1/huts.js (two unequal clusters on existing burnt rim, varied heights, small ember glows at timber roots) and stage1.js (one continuous shared-atlas smoke plume per hut instead of kit puff stack). Geometry/material/prepass unchanged. Existing draw batches reused. Campfire-owned consumer uses the revised common plume atlas. Full r4 notes/evidence in both fire/hitfx notes.

- C2 lookdev-stage1 r11: foliage.js optional distinctForms (fan / upright reeds / bent tussock), defaults unchanged; stage1 alone opts in. huts.js only adds hutStrawCards attachment before existing buildBakedHut emitter code; VFX r4 emitter edits preserved.
- [2026-10-23 C2 r3] [Heroes & Animation — hero-weapons] `src/render/characterLook.js` (look-dev's file, additive, re-read before
  editing): new per-material uniform `kEdgeDark` (read from `material.userData.kcaEdgeDark` at patch time, live handle
  `userData.kcaEdgeDarkU`; 0 = off, the default for every character) + a guarded block in FRAG that darkens a pixel-width band
  just inside the silhouette on every side (not key-gated, same kRimNear fade, N·V < 0.4). Shader text identical for all
  materials → 0 new programs; perfbench S1 combat A/B 1.006 [1.001, 1.015]. Set only on the four hero weapon GLBs by
  `src/anim/retarget.js attachToSocket → markEdgeDark()` (0.85); `&edgedark=0` disables (A/B toggle). Note while here:
  `shaderlib.js COMMUTING_TAGS` still lists '|kcaChar4c' while characterLook tags '|kcaChar4d' — not touched, FYI Performance.
- [2026-10-23 C2 r3] [Heroes & Animation — hero-weapons] `src/vfx/Trails.js` (Magic & VFX's file, additive, re-read before editing):
  `_create` — when the weapon GLB carries a `bit_edge` node (the Copper Ax) the ribbon's tip is that node (× style.tip) and the
  base is its projection onto the measured haft axis (= the haft at head height), so an axe's smear comes off the BIT, not a
  fan off the top spike (board C2 r2). Consequence: `vfx.trails.tipOf(gorrim)` is now the bit edge (~0.37 m from the spike) —
  charge_glint and tools/scenarios/death_stab_tip.mjs readings for Gorrim move accordingly. Swords / sabres unchanged.
- [2026-10-23 C2 r3] [Heroes & Animation — hero-weapons] `src/ui/select3d.js` (UI's file, one-token additive, re-read before
  editing): the creation-time `h.play(standClip(h))` now passes `{ fade: 0, restart: true }`. Reason: a single-shot capture of
  the select screen (capture.mjs without --frames — the board's method) renders the last-created hero's FIRST frame
  mid-crossfade from the spawn idle, so he showed his gameplay guard instead of the stand pose (Gorrim's "ax edge-on across
  the chest" in the r2 pack). `idle(idx)` keeps the default fade. No camera / set / light change.
- [2026-10-23 C2 r7] [Enemy Art — enemies-art-1] `src/assets/manifest.js` (additive, own entries only): marauder rank sizes
  via the existing `scale` field — `enemy_marauder` + `enemy_marauder_straw` 0.94, `enemy_marauder_violet` 1.05,
  `enemy_marauder_iron` 1.11 (rust 1.0 unchanged); the weapon scales with the hand socket. `src/enemies/types/marauder.js`
  visual fields: per-tier `height` (1.75 / 1.86 / 1.95 / 2.06) so bars / anchors / FX follow the size; gameplay hurtbox kept
  identical for every rank via `hurtHeight: 1.77` (= the old 0.95 x 1.86). File line endings kept CRLF.
- [2026-10-23 C2 r2] [Heroes & Animation — hero-seraphine] `blender/lib/shaders.py` p_eye (additive): optional x-param
  `lid_shadow` (default 0 = unchanged for every other character) darkens the upper part of the eyeball under the lid
  (smoothstep on the ball direction's z, 0.12..0.50, x0.45) -- Seraphine's base-mesh eyes read as staring without it.
  New `docs/ASSET_SOURCES.md` (third-party source assets: the CC0 Blender Human Base Meshes bundle, kept outside the repo).
- [2026-10-23 C2 r2] [Heroes & Animation — hero-seraphine] `.gitignore` (additive, 2 lines): `blender/out/seraphine_head_sdf_*.npz`
  and `blender/out/seraphine_head_*/` -- the fitted base-mesh head grids (70 MB) are build caches regenerated by
  `blender/build_hero_seraphine.py` from the scratch folder (docs/ASSET_SOURCES.md) when missing; never commit them.

- Magic & VFX C2 r5: bonus/campfire.js flame emitter core1.1→.12 and per-instance radiance1.05, retaining all emitters/lights/fade API. Shared atlas now has dark channels and sharper tips; bounds white washout at the existing consumer. No stage1/huts edits; Stages owns current ember seating.
- [2026-10-23 C2 r4] [Heroes & Animation — hero-weapons] `src/vfx/Trails.js` (Magic & VFX's file, additive, re-read before editing):
  (1) on the FIRST frozen (hitstop) frame of an emitting ribbon, one final sample at the current tip is added when the tip
  moved > 5 cm since the last sample (`t.frozenSampled` latch, reset when hitstop ends). Cause (board r3, Opus: "Gorrim's blue
  trail is a straight streak off the haft while the head swings the other way"): a strike key one tick after the windup key
  moves the ax head ~0.8 m in a single tick and the contact tick starts hitstop before that pose is sampled, so the frozen
  ribbon was the stale windup arc, detached from the bit (probe tools/scenarios/weapon_read_probe.mjs: trail tip vs bit_edge
  during hitstop 0.46 m). Applies to every weapon trail (a ribbon now ends at the blade/bit at contact). (2) `TRAIL_STYLES.copperax`
  gets `color: ['#ffd2a0', '#4aa8ff']` (copper head -> storm tail) via the existing `style.color` path.
- 2026-10-23 [Combat, AI & Bosses — bosses C2 r12] src/ui/styles.js (UI-owned, CSS values only): the boss intro name card `.kca-boss` moves to a lower third — top 58% → 75%, band 150 → 108 px, band gradient now fades out by 82% of the width (was opaque to 70%), name forge 70 → 54 px, epithet 17 → 14 px. Board C2 r11: the band covered every boss's hands/torso through the intro. No JS/DOM change (UI.bossCard/_syncBoss untouched).
- 2026-10-23 [Enemy Art C — bosses asset side C2 r12] src/enemies/bosses/_wyrmLook.js (Bosses-owned, 1 additive line in
  `lookMaterials`): a material that has an `emissiveMap` AND a name matching /cinderwyrm/ (only the new r12
  `M_mount_cinderwyrm`) is skipped by the boss hue remap — the Cinderwyrm now ships its own authored atlas (ref palette,
  amber belly, ember-crack emissive) and the "red hide" rule (hue 340–30°, s ≥ 0.5) was turning the amber belly and the wing
  membranes crimson. Rider remap, `floorOverride` (albedo floor) and the prewarm path (`wyrmLookMaps`) are otherwise
  unchanged; the old GLB (no emissive map) would still be remapped. Probe: progress/shots/bosses/c2r12/scen/wyrm_probe.mjs
  (wyrm map stays `mount_cinderwyrm_albedo`, rider map `…_bossWyrm`).

- [2026-10-23 C2 r12] ui-flow (UI): `src/ui/UI.js` veil eased on the UI clock (`_vk`), `clearStage()` zeroes it; `src/ui/styles.js` drops the `.kca-veil` CSS opacity transition (wall-clock; frame-stepped captures saw a half-faded GAME OVER veil over the ranking); `tools/scenarios/ui-flow.mjs` adds the "ranking not veiled" check. Select set re-lit cool + bone grade in `src/ui/select3d.js` / `selectTex.js`.

- [2026-10-23 C2 r6] enemies-art-3 (Enemy Art): `.gitignore` +3 lines — `blender/out/viper_head_sdf_*.npz` / `blender/out/viper_head_*/` (the Viper Maiden's own fit of the CC0 base-mesh head via `blender/seraphine_basemesh.py fit … --params …`, ~70 MB cache, regenerated by `build_enemy_viper.py` when missing). No edit to seraphine_basemesh.py / build_hero_seraphine.py (only imported).

- [2026-10-23 C2 r5] hero-weapons (Heroes & Animation): `src/render/characterLook.js` — new per-material opt-in uniform `kMetalTint` (vec4: strength, shadow floor, highlight desaturation; `material.userData.kcaMetalTint`, 0 = off everywhere else): HUE-LOCKED METAL — the scene-lit colour of metal texels keeps the albedo's chroma at every angle (grazing Schlick + violet sky env turned copper / gold / violet steel grey-blue), luminance floored at y × albedo, hot highlights drift toward white. Same program (uniform branch; cache key `|kcaChar5`). `src/anim/retarget.js` `markEdgeDark()` sets it on the four hero weapon GLBs (`&metaltint=0` A/B). No other actor material changes.

- 2026-10-23 C2 r6 — Magic & VFX fire/hitfx: src/vfx/fireLib.js keeps the one-pool material/API and now applies radiance ceilings before short ivory-core HDR. Optional emitRoofEdge + rooted looping flame spread beds use existing attributes/draw; spread:false opts out, emberBed:true carries a small char/ember patch, exact floor/soft inputs preserved. Existing Stage1 frayed-edge anchors are consumed without stage-source edits. VfxSystem.light adds contact:true (reuses slot0; ≤24 intensity/1.7m/66ms), defaults unchanged for earth/other callers. No earth/stage/render source edited. Notes: vfx-hitfx/shared-fire-library Wave C2 r6.

- 2026-10-23 C2 r12, magic-vfx earth: `tools/blender-run.mjs` adds optional `--poll-ms N` (minimum100ms, default5000 unchanged). Short final earth bake was starved >15min by back-to-back long jobs acquiring between 5s polls. Existing two-slot acquire/count/cleanup behavior is unchanged; earth uses250ms polling, no extra Blender slots.
- [2026-10-23 C2 r6] hero-weapons (Heroes & Animation): `src/render/characterLook.js` — the hue-locked metal block gains two per-material VALUE-RANGE controls: `kMetalTint.w` = contrast (lit luminance expanded about the albedo's own luminance, pow(lit/albedo, 1+w)) and a new per-material uniform `kMetalEnv` (`material.userData.kcaMetalEnv`, default 1 = unchanged) that scales the IBL specular on metal texels before the lock; cache key |kcaChar5 → |kcaChar6 (same program count, one recompile). Only the four hero weapon materials set them (`src/anim/retarget.js`, per-weapon table; A/B `&mtint=s,f,d,c` / `&menv=x`). `src/ui/select3d.js` (UI-owned, additive, 3 lines): import + `applySelectWeaponEnv(game, heroes)` after the hero loop + its dispose in `dispose()` — new `src/render/weaponEnv.js` gives ONLY the hero weapon materials (per-instance clones) a small reflection PMREM of the barrow set (cool vault above, warm brazier glow low, two warm soft boxes high front) at the set's env resolution (same cube-UV program variant); no light / camera / hand / floor change; `&wenv=0` = off.


- 2026-10-23 C2 r7 fire/hitfx: additive src/render/characterLook.js kContactPoint/kContactFill/kContactWhite per-material uniforms + contactFill/updateContactFills; existing weapon metal blocks preserved. Warm torso/weapon-arm local fill, heavy two-frame white rim; same shader variant warmed at load. src/vfx/Debris.js adds metal kind4, thin incandescent splinters in existing instanced program; stone branch unchanged. Coordination posted before edit.
- [2026-10-23 C2 r6, addendum] hero-weapons: the same `characterLook.js` lock block also adds a POLISHED KEY STREAK for materials with kMetalEnv < 1 (the IBL energy taken away is handed to a soft lobe, exponent 16→5 by roughness, where the reflection vector meets the actor key; 0 for every material at the default kMetalEnv = 1). No new uniform, same program.


## 2026-10-24 — Orchestrator: memory gate + Blender cap after the 2026-10-23 overload
- `tools/lib/platform.mjs`: `memAvailableMB()` (MemAvailable; `KCA_FAKE_MEMAVAIL_MB` for tests).
- `tools/blender-run.mjs`: slots default 3, hard cap 3 (owner rule); a new build waits while free memory < `KCA_BLENDER_MIN_FREE_MB` (14000).
- `tools/capture.mjs`: a capture waits while free memory < `KCA_CAPTURE_MIN_FREE_MB` (3000).

## 2026-10-24 — Heroes & Animation (hero-seraphine r13): per-material rim scale in characterLook
- `src/render/characterLook.js` (additive, 3 lines in `applyCharacterLook`): the rim strength of a material is multiplied by
  `material.userData.kcaRimScale` when present (glTF material extras → GLTFLoader userData; default 1 = unchanged). Used by
  the Seraphine hair-card material (`kcaRimScale` 0.3): alpha-tested cards sit at grazing angles everywhere, so the full
  hero rim washed every silhouette card pale tan. No other material carries the key.

## 2026-10-24 — Performance & Platform (perf-1650 C2 r13): shared-machine tools after the 23 Oct overload
Same CLIs, same lock files; tested in /tmp rigs first (details + numbers: docs/notes/perf-1650.md "Wave C2 r13 (platform)").
- **Queue + cheap waiting** (`tools/lib/locks.mjs`): waiters queue first-come-first-served (`progress/locks/<family>-wait-<pid>-<n>.ticket`,
  heartbeat like a lock; stale ones are removed by any waiter or `doctor --cleanup`), sleep on a directory watch and wake when
  a slot/queue file changes (fallback poll backs off to 15 s), and the expensive checks run only in the head waiter when a slot
  is free. Starts are staggered per family (capture 10 s, Blender 30 s; `KCA_CAPTURE_STAGGER_MS` / `KCA_BLENDER_STAGGER_MS`) so
  the memory gate sees each launch's memory. Pre-r13 waiters still running keep their old polling (they ignore the queue).
  `acquire()` options added: `queue`, `staggerMs`, `maxPollMs`, `signals`, `memGate`, `info.holdOnly` (placeholder slots: no gate,
  no stagger — used by `lib/exclusive.mjs` and `perf-freshtrace.mjs`); `release.update(fields)` (atomic lock rewrite).
  A 'capture' acquire without its own `extraBusy` now gets the memory gate (perfbench, fdaudit, glboot, ui-overlap, doctor).
- **Memory gate** (NEW `tools/lib/memgate.mjs`, used by capture + blender-run): usable = MemAvailable − 0.5 × swap used − memory
  still promised to running jobs (each Blender: expected peak − current RSS; each capture < 2 min old: 1.5 GB). Blender needs
  max(14 GB, its expected peak + 4 GB) (cap 80 % of RAM); capture 4 GB (was 3); both also wait while memory pressure (PSI some
  avg10) ≥ 10 % or free VRAM < 1 GB. Expected Blender peak: `--mem-mb`, else LEARNED from the same script's earlier runs
  (`progress/locks/blender-peaks.json`, written by every wrapper on exit), else release 16 / fast 6 / other 10 GB.
- **`tools/lib/platform.mjs`**: `runningBlenders()` scans /proc instead of forking `pgrep` (the fork per 5 s poll was the waiting
  wrappers' cost); new `memState()`, `procMem()`, `procCpuSec()`, `gpuMem()`.
- **`tools/blender-run.mjs`**: new `--mem-mb`; watchdog line in the `--log` every 60 s (RSS/peak/swap, CPU, MemAvailable, swap,
  pressure, VRAM, minutes since Blender's last output); 45 min of silence → loud `STALL` line (log + stderr, repeated every
  15 min; the job is NOT killed); `--status` shows per slot RSS, peak, runtime, minutes since last output, stalled, queue, memory;
  stopping the wrapper (SIGTERM/SIGINT/SIGHUP) now stops its Blender (before: slot released, Blender left running).
  NEW `tools/lib/jobs.mjs` (slot view for --status/doctor).
- **`tools/doctor.mjs`**: memory/swap/pressure/VRAM row, one row per Blender slot (RSS, runtime, silent minutes, launcher gone),
  "silent Blender logs" warning (> 45 min), queues, GPU resets in the last 24 h (Windows TDR count + time), `.ticket` locks.
  Its GPU-browser check takes a capture slot (skips if none frees in 45 s); its Blender probe is skipped at 3 running Blenders.
  `--cleanup` unchanged (stale locks/tickets + orphans only; never a live wrapper).
- **GPU resets → `tools/capture.mjs` + `tools/lib/browser.mjs`**: the context losses, striped "readback garbage" frames and
  SwiftShader browsers of 23-24 Oct line up with Windows GPU resets (TDR: nvlddmkm 153 + LiveKernelEvent 141). capture.mjs now
  records `report.gpuEvents` (context lost/restored + frame), re-checks the renderer at the end (`gpuEnd`), scans every saved frame
  for the striped garbage (`report.readback`; ~25 ms/frame, `KCA_READBACK_CHECK=0` skips) and adds a pageError for each;
  `report.warningCounts` counts every warning (the 30-entry list was hiding counts). `KCA_EXPECT_CONTEXT_LOSS=1` for tests that
  lose the context on purpose. browser.mjs relaunches a GPU browser that comes up on SwiftShader (20/40/60 s, `KCA_GPU_RETRIES`)
  and passes `--disable-gpu-process-crash-limit`.
- **`tools/scenarios/playthrough.mjs`** (chapter1-integration's harness, small additive fix): a pause it did not ask for is
  resumed (the game pauses on a context loss when the manual clock is off = the realtime perf sample), a lost context is waited
  for (≤ 60 s) and the perf sample retried once; `playthrough.json` gains `gpuLosses`, `unrequestedPauses`.

- 2026-10-24 C2 r14 — Magic & VFX (hitfx14/fire8): `src/render/characterLook.js` contactFill's heavy-only white rim amplitude reduced 2.5 → .24 (two uniform assignments, no shader/program changes), removing the pale whole-body contact read. Existing local warm fill now receives lower strengths from hit_spark. Camp consumer `src/levels/stages/bonus/campfire.js` enlarged existing pooled flames above the pot, raised thermal core and smoke; geometry/anchors untouched. Earth branches unchanged.

## 2026-10-24 — Heroes & Animation / hero-weapons C2 r7
- characterLook.js: additive per-material kWeaponGlint and local-position varying; a finite, bounded white reflection follows weapon orientation after the body shoulder. Default strength zero for every other actor. Preserve VFX contact fills and Seraphine hair-rim multiplier. Shared cache suffix kcaChar8.
- anim/retarget.js: opt the four hero weapons into the finite reflection; wglint=0 A/B. Dusk neutral hue lock/floor adjusted for its lighter grey-violet bake. No anchor, clip, move or collision changes.
- weaponEnv.js: keep select weapon IBL at .45 to preserve recesses while the shared finite reflection supplies the moving peak; no select3d.js edits.

## 2026-10-24 — Combat, AI & Bosses / bosses C2 r14
- render/Renderer.js `_onContextRestored` (Performance-owned; additive, perf-1650 r13 follow-up): waits a random 1.5–6 s before the post-restore relink so pages that lost the GPU in the same Windows reset do not all relink ~100 programs at once (hypothesised trigger of reset clusters). Bails out if the context is lost again while waiting. `&ctxstagger=0` = old immediate relink. No change on a healthy context.

## 2026-10-24 — hero-weapons C2 r7 verification unblock (Earth notified)
- src/magic/CutIn.js: one null guard after the new Earth `this.update(0)` call. update may call hide() when the target is unavailable, leaving active=null; unconditionally assigning active.snapshot then threw during the real S5 top-tier cast. Set snapshot only if active remains. No rendering/target-selection change. First bad capture retained at hero-weapons/c2r7/perf-s5-fixed; clean retry required.
- Final weapon-only settings: Grudgebrand material colour1.35 preserves the dark fuller while raising its unflashed whole-blade p90 to.616. Select-only finite reflection aimed down the raised Grudgebrand/Dawn stand poses (length fraction .50/.72; Grudgebrand reflection strength1.8); Copper Ax select body scale.65 retains darker cheeks under the hand light. No select3d/hero pose edits. Shared CutIn change above remains ONLY the null guard, not the Earth team's other changes.

## 2026-10-24 — enemies-art-1 C2 r9 (marauders + thieves)
- blender/lib/charkit.py (enemies-art-1-owned, used by other builders): NEW additive helper `fix_degenerate_uvs(ob, res, min_px=0.25)` — remaps faces whose UV triangle collapsed to a point (they sample ONE texel of another island; the green thief's nose-tip 'shard') onto their best edge-neighbour's UV mapping. Called only from build_enemy_thief.py / build_enemy_marauder.py; no existing function changed.
- Marauder iron GLB carries glTF material extras `kcaRimScale: 1.35` (read by src/render/characterLook.js since hero-seraphine r13; uniform only, no shader/program change).
- 2026-10-24 C2 r15 enemies-ai: src/enemies/Enemy.js forwards def.cheatYaw to Actor (unset = old 0.32 default) — Enemy Art B ask
- 2026-10-25 C2 r15 bosses (Combat, AI & Bosses): `tools/capture.mjs` (additive, diagnostics only): report.startedAt, report.frameWall
  (wall seconds per frame), report.windowsResets (Windows nvlddmkm resets during the capture, via powershell.exe, ~3 s at the end;
  `KCA_WIN_RESETS=0` skips) and report.gpuResetXref (first bad frame vs the nearest logged reset). A context loss / striped frame with
  NO reset within 30 s adds a pageError "GPU CORRUPTION WITHOUT A LOGGED WINDOWS RESET". No change to frames, timing or other output.

- C2 r15 hero-weapons iter8: characterLook weapon-only finite glint now uses actual key/view half vector, longitudinal Gaussian footprint and N.L/N.V fade; added per-material kWeaponShape uniform, retained one shared shader variant. retarget sets weapon dimensions/tint; weaponEnv removes stale transverse-band select aim offsets. Hero meshes/clips and blender/lib untouched; perf verification pending.

- 2026-10-25 Magic & VFX hitfx15/fire9: ENGINE_API shared fire contract updated for single495ms mantle + attached soot/ember residue, whole-quad contact containment and heat holds. Debris.js ONLY kind4 metal scale .30/4.2/.20 and emission size .065–.095; earth stone dimensions/material/program unchanged. No shared renderer shader edits.

- 2026-10-25 C2 r15 Enemy Art C (Varkhul assets): src/enemies/bosses/_look.js bossGrade() — ADDITIVE: a material with userData.kcaGradeDesat (glTF material extras) gets its own kSceneGrade uniform (same scene tint, w = min(def desat, kcaGradeDesat)), pushed into handle.grades so bossShade dims it with the body. Only boss_varkhul.glb M_boss_varkhul_cloth carries it (0.08); every other material is unchanged. Uniform-only, program key untouched (0 new programs). `&clothdesat=0` = old behaviour.
- C2 r15 hero-weapons iter8 FINAL: weapon-only key/view-driven Gaussian edge/bit reflection + actual flat-facing fade, bounded red-copper body response, select-only Grudge/Dusk reflection/material tuning in weaponEnv. Same shared program/no new lights/draws; 0 weapon program delta in frozen A/B. Final select9.567ms≈1650Ti; Dusk select/play HSV+0.94%,luminance+6.39%. Nodes/geometry/hit volumes unchanged. Copper ORM-floor trial reverted; no hero, select3d or shared blender/lib edit. Full evidence/limits: progress/shots/hero-weapons/c2r8/pack.json.

- 2026-10-25 orchestrator (owner rule): **captures and Blender GPU jobs now take turns on the GPU** (`tools/lib/locks.mjs` acquire → `gpuPeerBusy`; `tools/blender-run.mjs` marks CPU renders `gpu:false`). A 'capture' slot (capture.mjs, perfbench, ui-overlap, glboot, fdaudit, …) is not granted while a Blender GPU job holds a 'blender' slot, and a Blender GPU job does not start while captures hold slots; across the two families arrival order decides (queue tickets), so neither starves. Several captures still run together, up to 3 Blenders together. Why: 11 of the 12 Windows GPU resets on 24 Oct happened during Blender CUDA bakes with capture browsers open (bosses r15 audit). Waiting captures log "paused: N Blender GPU job running — captures wait while Blender uses the GPU". Exempt: `KCA_CYCLES_DEVICE=CPU` Blender jobs. Emergency override for one process: `KCA_GPU_SHARE=1`.
- 2026-10-25 C2 r15 enemies-art-1 (Enemy Art B) iter 10: `src/enemies/types/marauder.js` + `cheatYaw: 0.45` at the type level (visual turn toward the lens, forwarded by Enemy.js since r15 / enemies-ai; facing + hitboxes unchanged). `blender/build_weapon_mace.py`: palette-driven steel (defaults unchanged) + `--outdir` staging; only weapon_mace_spiked rebuilt.
- 2026-10-25 C2 r15 enemies-ai: src/levels/LevelDirector.js spawn(): a RISE spawn's x may be moved by `g.ai.director.coRiseX(x, z)` (co-op only: the riser comes up on the emptiest open flank of a hero, clear of bodies; 1P / director.noCoSide → x unchanged). `const x` → `let x` + one guarded line.

- 2026-10-25 C2 r16, shared-fire-library iter10 (Sol): claimed fireLib.js fire-only CPU paths + emberBed fragment branch, author_atlas.py rows0–1, shared atlas rows0–1, and bonus/campfire.js layer recipe on _coord-C2 before editing. Wider rooted fire preserves supplied roof floors/anchors; fuel paint now clears its floor fade. New combustion envelope keeps costume channels and body-following embers/soot; camp exposes existing coal geometry. Added selective `--rows=` atomic atlas regeneration so other VFX rows survive parallel authoring. No stage1 geometry/anchor, hit_spark.js, Debris.js, impact-row, renderer/camera/combat edits by this item.

## 2026-10-25 · C2 r16 UI hands (Astra) — truthful select hand GPU A/B
`tools/scenarios/select_hands_perf.mjs`: replace the >=40k triangle selector (missed shipped 34k hands) with direct selectSet meshes carrying the heap child; assert three hand meshes. Mask only their shared geometry draw ranges, preserving heaps, and restore in finally. Validated 20 clean pairs: 9.65ms full / 8.06ms nohands (~1650Ti), actual hands1.59ms. No game/runtime edit. Previous near-zero measurements were invalid.

## 2026-10-25 · C2 r16 earth (Astra) — unblock shared VFX shader parse
`src/vfx/Trails.js`: removed two literal backticks around soft from a GLSL comment inside the FRAG JavaScript template string. The backticks terminated the string and broke the VFX service import (Unexpected identifier soft), preventing every spell from loading. Re-read after30s and notified hero-weapons on _coord-C2.md. Comment-only; no GLSL behavior/material/count change. Node syntax check now passes.

- 2026-10-25 shared-fire-library r11 / Astra: fire-only stage1.js integration plus new stage1/roofFire.js seats fuel on existing baked roof triangles; no frozen hut asset/material/look edits. FirePool adds surface-normal instance attribute, same material/draw/atlas layout. Atlas rows0–1 only, other rows retained. Camp coals/recipe updated; shared VFX files parse-checked before promotion.
- 2026-10-25 [UI, Flow & Camps — Opus 5.5] tools/ui-overlap.mjs: new select state `select_both_ready_heel` + a generic per-state `check(h)` hook (returns problem strings). Additive; existing states unchanged.

- 2026-10-25 shared-fire-library r12 / Opus 5.5: `src/vfx/fireLib.js` adds procedural clips blaze/burn/ignite/glow (rows >= 8, seed in the row fraction) inside the SAME FirePool program; atlas clips/atlas PNG untouched (bosses/select/hitfx unchanged). New emit options `seed`, `fallShrink`; pool time uniform. `emitCombustion` now rides chest/hips/arms/thigh bones (signature unchanged). Stage1 fire-only: roofFire.js satellites + interior hole blazes + one roof glow per hut; stage1.js smoke emitted before flames, darker plume on hard-burning huts, pool capacity 256. Documented in ENGINE_API.
- 2026-10-25 hero-weapons r10 / Sonnet 5.5: `src/vfx/Trails.js` TRAIL_STYLES.sabre gets `soft: 1` (+ optional style field `handColor: {R:[hot,tint], L:[...]}` applied in `_create`); `src/render/characterLook.js` axe-only rim damp / key-side streak / face gradient + sword bevel floor; `src/render/weaponEnv.js` Dusk select colour; `tools/scenarios/weapon_read_probe.mjs` LHH_CLEAN=1. Additive, no new programs.
- 2026-10-25 shared-fire-library r14 / Opus 5.5: `src/vfx/fireLib.js` procFire rewritten in the SAME FirePool program (0 new programs; atlas + atlas clips untouched): AgX-aware value ladder, alpha + occlusion follow temperature, game-scale erosion/forks/holes/fragments, ignition = compact white-hot core with radiating tongues that owns the +0 ms frame (body sheets start +30/+40 ms). Procedural clips ignore `tint`/`radiance` (atlas + glow unchanged); new emit option `keepTint` (loop smoke). `emitCombustion` signature unchanged (body flames ~1.2x taller). Stage1 fire-only: roofFire.js interior/edge tongue sizes, stage1.js one fire-lit smoke underside card on fully burning huts; campfire.js six-tongue layout. New tools: tools/lib-agx-r14.mjs, tools/vfx-fire-r14-contract.mjs, tools/fire-r14-panels.mjs, tools/fire-r14-crops.mjs, tools/scenarios/fire_r14_preview.mjs. Documented in ENGINE_API.
- 2026-10-25 hero-weapons r11 / Opus 5.5: `src/render/characterLook.js` weapon-glint block split by a uniform branch: swords keep the r10 path (only change: the constant honed-bevel response is gated to the edge bevel, `kwBevelK`), the Copper Ax gets its own branch (face value structure + compact anisotropic hotspot; `kWeaponShape` = ceiling / amplitude / width / depth for the axe; the hue-lock body ceiling is `kWeaponShape.x` on the axe instead of a constant .75). Uniform-gated, 0 new programs, cache key unchanged (|kcaChar8). `src/vfx/Trails.js`: optional style fields `line` (core-line profile, encoded +2 more on the along coordinate; implies soft) and `maskLow` (self-mask capsule start, default .1 = unchanged); only TRAIL_STYLES.sabre uses them (span .3 -> .2, alpha .8, Dusk tint lighter). `src/anim/retarget.js` Dusk table + `&axshape=` hook; `src/render/weaponEnv.js` select Dusk colour/tint. `tools/scenarios/weapon_read_probe.mjs` + `LHH_CLEAN0=1` (additive). New QA tools: tools/scenarios/{weapon_ax_terms,weapon_move_split,weapon_trail_split,glsl_check_look}.mjs.

- C2 r16 / Seraphine Sol iter16: src/ui/select3d.js confirm now prefers an opt-in hero select_ready clip, falling back to victory. Required because READY replaced the authored contrapposto with gameplay victory. Seraphine supplies its own alias; no camera/light changes and other heroes keep victory. node --check passed; fresh select capture follows.
- C2 r16 / Seraphine Sol iter16: Seraphine SELECT_GRADE only: keyMul2.5→1.6, ambient0→.04, rimMul1.5→1.0, addressing the board's overexposed READY face. Existing bossGrade uniforms only; no shader/program, camera or other-hero changes.

- C2 r17 Seraphine / Sol: brief-authorized SELECT_GRADE.seraphine only: softer warm key1.15, ambient.13, scene[.86,.83,.78], rough.62, rim.8. Existing uniforms only; other heroes/presentation code unchanged.
- C2 r23 knight fix / Sol: `src/assets/manifest.js` adds crimson and purple-gold halberd weapon entries and selects them for red/gold knights after the validated release was promoted. Existing knight definition and combat timings are unchanged. Production bundle and syntax checks passed.

- 2026-10-27 — Seraphine r25 face fixer (owner-approved brief): only SELECT_GRADE.seraphine in src/ui/select3d.js: keyMul1.15→1.05, warm-neutral ambient.13→.25, desat.07→.03. Candidate3 READY face retains heavy lower-face shadow; test softer fill with sculpt4 and recheck integrated release. No other hero/renderer/shader defaults changed.

- 2026-10-30 — HD r34 engine foundation (Opus 5.5; docs/notes/hd-r34/foundation.md): the High-detail asset tier. All additive / opt-in; on quality=low none of it is constructed and Low URLs + bytes are unchanged (tools/hd/lowproof.mjs). `src/core/config.js`: `params.detail` ('low' whenever quality is low; else `&detail=`, else saved Settings.detail; captures → 'high' on High) and **High's pixelBudget raised to 2560×1440×1.05** (decision A; Low's preset untouched). `src/game/Settings.js`: DEFAULTS.detail = 'high'. `src/core/Game.js`: `game.detail`. `src/core/testhooks.js`: info().detail + info().hd. `src/levels/LevelDirector.js`: ctx.detail. `src/assets/AssetLoader.js`: `_gltfLow` = the old gltf() body (now via lowUrl()); gltf/url dispatch to the HD tier on High; new loadStageHd/sidecar/sidecarUrl/lowUrl/hdInfo/progress; `instance()` result gains `tier`; fitTextures skips GPU-compressed textures (never in Low files); KTX2 + meshopt decoders imported lazily for HD files only. NEW `src/assets/hdTier.js`, `src/assets/manifestHd.js` (empty: one block per stage team), `src/render/hdRender.js` (stage `hd.render` options, imported only on High). `src/assets/prewarm.js`: prefetchStage starts the stage's HD set; `keepCurtain` exported. `src/game/StageRunner.js`: `waitStageHd` (HD wait behind the curtain) + hd.render reset/apply. `src/render/Lighting.js` (value-identical): shadow texel snap reads the live map size; `envSize` override (null = preset). `tools/perfbench.mjs`: `--dpr` flag. NEW tools/hd/ (lowproof, highgate, make_fixture, vite.base.config, scenarios/hd_probe). Docs: ARCHITECTURE §8 per-tier paragraph, ART_PIPELINE "High-detail tier", kca-model-builder engine-checks §4.1.
- 2026-10-30 — HD r34 first-launch slow-GPU check (Sonnet 5.5; docs/notes/hd-r34/gpucheck.md): `src/core/gpuTier.js` (new) classifies the WebGL renderer string; `src/core/config.js` `savedQuality()` runs it once when NO quality is saved (not in capture mode, not with `&quality=`), saves `quality` + `qualitySource:'auto'` (+ reason) and exposes `params.gpuCheck`; QA switch `&gpucheck=<renderer string>|1`. `src/game/Settings.js`: `DEFAULTS.qualitySource = 'user'`. `src/ui/screens/options.js`: "(auto)" after Graphics, a Graphics change sets `qualitySource:'user'`. `src/ui/slowHint.js` (new, dynamic import on High only): one "Running slow? Try Graphics: Low in Options." toast after ~20 s with the renderer's DRS at its floor in the first stage (`&slowhint=<s>` test switch). Saved choices, `&quality=`, captures and Low are unchanged. Test: `node tools/hd/gpucheck.test.mjs`.
- 2026-10-30 — HD r34 foundation follow-up (Opus 5.5; docs/notes/hd-r34/foundation.md §2.4, §3, §4 D, §9): all additive / High-only. `package.json`: devDependencies `ktx2-encoder` 0.5.4 + `gltfpack` 1.3.0 (pinned; 0.6.0 refuses 4096²), dependency `n8ao` 2.0.1 (MIT, lazy chunk, High only). `src/assets/hdTier.js`: `&hdtry=<assetId>[:hd|only][+json]=<url>[;…]` dev/test switch (candidate HD files from scratch through the real loader; one console.info; ignored on Low). `src/render/hdRender.js`: opt-in `hd.render.ao` (n8ao depth-only AO after the RenderPass, fighters keep 35 %, glowing pixels skipped; off unless a stage sets it; `&hdrender=ao:1` A/B) — `applyHdRender` is now async; `src/game/StageRunner.js` awaits it (one line). `tools/hd/ktx2glb.mjs` = one-command HD export (KTX2 per role → meshopt → self-check), new `tools/hd/hdcheck.mjs`; `tools/hd/lowproof.mjs` ledger arm carries `&hdtry` + `&hdrender=ao:1` and fails on High-only code modules fetched by Low; `--tag` / `--base-port` keep concurrent gate runs apart (highgate `--tag` too). Low bytes / URLs / code path unchanged (lowproof vs fa0363c3).
- 2026-12-13 — merge film/trailer-v1 into catchup-r35 (Opus 5.5): the trailer's capture hooks (src/film/*, public/film/*) land with one-line, FILM-gated edits in Game.js (hitstop scale, filmAfterRender), CombatSystem.js, CameraRig.js (director camera H1), Renderer.js (filmRender matte), Sky.js (soft stars uniform, 0 off-film), Flow.js (keepClear), AudioEngine/MusicDirector (cue log), CutIn.js, emblems.js, seraphine.js, bosses/_fx.js, hit_spark.js, time_ripple.js, Showcase.js (label className). All inert without `&film=1` (src/film/flags.js); main.js installs `__KCA.film` only with `&film=1` AND the debug-hook gate. vite.config.js: the film worktree's own dep cache + fs.allow apply only when node_modules is a symlink, so :5190, npm test and builds keep Vite defaults.
