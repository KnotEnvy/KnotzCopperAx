# KnotzCopperAx — Architecture & Contracts

Stack: **Three.js r186 + pmndrs `postprocessing`**, vanilla ES modules (JSDoc types welcome, no TypeScript), bundled by **Vite 8**. The game uses no third-party art or audio. Everything is generated: Blender Python scripts for meshes and textures (`blender/` → `public/assets/models/*.glb`), code for animation, VFX, and audio.

Sections marked **(FOUNDATION fills in)** get concrete API signatures from the foundation agent. Keep this document true.

## 0. Rules for concurrent agents (read first)
Many agents work in this same folder at once, against one shared dev server at `http://127.0.0.1:5173` (already running; do NOT start another on 5173).
1. **Edit only files you own** (see §9 ownership). If you need a change in someone else's file, prefer an extension point: registries, hooks, or events. If you must touch a shared file, make the smallest additive edit and note it in `docs/CHANGELOG_SHARED.md`.
2. **Never leave the build broken.** Each write must leave working code. Vite hot-reloads other agents' pages when you save.
3. **Isolate failures.** Subsystems load through `safeImport()` or registries, so a broken level or enemy file must not take down unrelated showcase modes.
4. If a capture shows an error from a file you don't own, wait ~30–60 s and retry. The owner is probably mid-change. Only fix it yourself if it is trivially broken and blocking you, and log it in `docs/CHANGELOG_SHARED.md`.
5. **Blender runs headless.** Use `"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup -P blender/<script>.py -- <args>`. Never open the UI.
6. Keep `docs/` accurate for the subsystem you own. The next agent reads it cold.

## 1. World conventions
- **Units:** 1 unit = 1 metre. **Y up.**
- **Belt plane:** X is the scroll axis (the stage progresses toward +X). Z is the depth lane (+Z is toward the camera). Each stage defines its walkable Z band `[zMin, zMax]` (typically ~6 m deep) and X extents per screen.
- **Facing:** actors face ±X (`facing = +1 | -1`). Their models are yawed accordingly. Depth-plane "near-far" hit tolerance for melee is `|Δz| ≤ depthTol` (default 0.45 m), which is the classic belt-scroller rule.
- **Camera:** perspective, FOV ≈ 32°, sitting ~15–18 m in front (+Z) and ~5–7 m up, looking at the action centroid at ~1.2 m height. The camera rig handles smoothing, screen locks, drama zooms (magic, boss intros, finishing blows), shake (trauma model), and subtle banking on the eagle stage.
- **Time:** fixed-step simulation at **60 Hz** (`dt = 1/60`) with an accumulator. Rendering happens on rAF. There is a global `timeScale` (slow-mo), a global **hitstop** (freeze N sim ticks), and per-actor hitstop.

## 2. Rig contract (all humanoids: heroes, human enemies, skeleton, knights, ogres, bosses)
glTF node or bone names are EXACTLY:
```
root
 └ hips
    ├ spine └ chest ├ neck └ head [└ jaw]
    │               ├ clavicle_L └ upperarm_L └ forearm_L └ hand_L └ socket_hand_L
    │               └ clavicle_R └ upperarm_R └ forearm_R └ hand_R └ socket_hand_R
    ├ thigh_L └ shin_L └ foot_L └ toe_L
    └ thigh_R └ shin_R └ foot_R └ toe_R
optional chains (secondary motion): hair_1..N (child of head), beard_1..N (child of jaw/head), cape_1..N (child of chest), kilt_F/B/L/R_1..N (child of hips), tail_1..N (creatures), socket_back (chest)
```
- **Underscores only.** No dots, because Three.js `PropertyBinding` breaks on "." in names.
- **Rest pose = A-pose.** Arms ~40° down from horizontal, legs straight, palms down, model **facing +Z in glTF** (which is -Y in Blender). Feet on Y=0. The `root` bone sits at the origin on the ground, and `hips` is at pelvis height.
- `socket_hand_R` is the main weapon grip. The weapon mesh is a separate GLB or node, attached at runtime. Its grip point is at the local origin and the blade points along the socket's local +Y.
- Creature rigs (mounts, dragons, eagle, tortoise) define their own bone sets in `docs/ART_PIPELINE.md`.

## 3. Animation contract
- Clips are **authored in code** (`src/anim/clips/*.js`) as keyframes of **character-space rotation offsets from rest** (degrees, XYZ order, character space: +X = forward (facing dir), +Y = up, +Z = character's left, **(FOUNDATION confirms the exact axis convention)**), plus hips translation offsets in metres. A retarget helper converts these to bone-local quaternions using each bone's rest world orientation. The same clip then works on the JS placeholder rig and on every Blender GLB whose rest pose follows §2, regardless of per-bone local axes.
- The runtime supports crossfades, additive layers (breathing, hit-react flinch, look-at), procedural secondary chains (hair, beard, cape, kilt springs), foot IK/planting for idle, animation events (`footstep`, `swingStart`, `hitFrame`), and per-actor time scale for hitstop.
- **Combat timing is authoritative in move data** (`src/characters/movesets/*.js`) in ticks. Clips are authored to match those ticks, and the Animator can time-warp a clip to a move's duration.
- Required clip names per humanoid (extend freely): `idle, walk, run, jump_up, jump_fall, land, light_1, light_2, light_3, light_4, heavy, heavy_charge, launcher, air_light, air_heavy_slam, jump_attack, run_attack, run_jump_attack, back_attack, grab, grab_hit, throw, dodge_roll, sidestep, hit_high, hit_low, knockdown, down_loop, getup, launched, death, magic_cast, taunt, victory, mount, dismount, ride_idle, ride_attack`.

## 4. Runtime architecture (FOUNDATION fills in the precise APIs)
```
src/main.js                 boot: parse URL mode, create Game, route to screen/showcase
src/core/                   Game loop, clock (fixed step, timeScale, hitstop, manual clock), Input (kb+gamepad, buffers,
                            double-tap), events bus, World (actors, spatial queries), Actor base, state machine, rng, safeImport, testhooks
src/render/                 Renderer (WebGL2, AgX/ACES tonemap, shadows), PostFX (bloom, grade/LUT, vignette, CA pulse, lens),
                            CameraRig, lighting presets, sky/env, shared shader chunks & materials library, quality presets
src/assets/                 AssetLoader (GLB via GLTFLoader, cache, clone skinned via SkeletonUtils), procedural textures, placeholder rigs
src/anim/                   retarget helper, Animator, clip library (clips/*.js per archetype), secondary motion, IK
src/characters/             Hero actor + controller, movesets/<hero>.js (frame data), hero definitions
src/combat/                 hitboxes/hurtboxes, CombatSystem (overlap → HitEvent), damage, knockback/juggle, grabs/throws, combo & style
src/magic/                  spell runner + spells/<hero>.js (per-tier choreography), cinematic magic camera
src/vfx/                    GPU particle system, weapon trails, impact sparks, dust, decals, screen FX (flash/shake/zoom), text popups
src/enemies/                enemy definitions (stats, visuals), per-type behaviour
src/ai/                     AI director (attack tokens, spacing, flanking), behaviour trees/FSMs, boss scripts
src/mounts/                 beast actors, riding/stealing logic, beast attacks
src/levels/                 LevelDirector (screens, locks, waves, GO arrow, triggers), stages/<id>.js (env build + script), props
src/ui/                     HUD, title, attract, character select, pause, options, continue, results/tally, high scores, stage cards
src/audio/                  WebAudio engine, synthesized SFX bank, procedural music sequencer, mixer/ducking
src/game/                   GameSession (players, lives, continues, score), flow state machine (screens), save/high scores
```

## 5. URL modes (every subsystem must be showcase-able in isolation)
- `/?mode=title` is the full game from the title screen (the default when no mode is given).
- `/?mode=stage&stage=<1-5|bonus|duel>&p1=<brann|seraphine|gorrim>[&p2=...][&bot=1][&seed=N][&screen=K]` jumps straight into gameplay. `bot=1` makes AI drive the players (for captures and attract mode).
- `/?mode=showcase&what=<kind>&id=<id>[&anim=<clip>][&cam=<preset>][&tier=N]` shows isolated turntables and tests.
  - `what=hero|enemy|mount|boss&id=...&anim=...` shows the model on a lit plinth, playing a clip.
  - `what=moveset&id=<hero>` shows the hero performing the move list vs dummies.
  - `what=magic&id=<hero>&tier=N` casts a spell vs a group of dummies.
  - `what=stage&id=<stageId>&cam=<preset>` does an environment flythrough or a fixed camera.
  - `what=vfx&id=<effect>`, `what=ui&id=<screen>`, `what=ai&id=<scenario>`, `what=audio`.
- `&capture=1` is appended by the capture tool, which enables the manual clock and hides the cursor. `&quality=low|high`.

## 6. Test hooks: `window.__KCA` (src/core/testhooks.js)
`ready: Promise` resolves when the requested mode has fully loaded (assets and shaders compiled). `setManualClock(bool)` · `advance(ms): Promise` (steps the sim by fixed ticks, then renders exactly one frame) · `input.press(player, action, ms)` / `input.hold(player, action, down)` with actions `left right up down light heavy jump magic dodge start` · `info()` returns `{fps, drawCalls, triangles, geometries, textures, actors, errors[]}` · `game` (the live Game) · plus mode-specific helpers registered by subsystems (e.g. `__KCA.showcase.play(clip)`, `__KCA.debug.spawn(type, x, z)`, `__KCA.debug.setHP`). **(FOUNDATION fills in)**

## 7. Capture, compare & progress tooling
- `node tools/capture.mjs --url "<mode url>" --out progress/shots/<item>/r<N> [--frames 60 --step 33 --sheet --mp4] [--scenario tools/scenarios/<x>.mjs] [--size 1600x900]` runs headless **Edge on the real GPU** and prints JSON with files, page errors, and perf info. **Always read the printed pageErrors and consoleErrors.** View PNGs with the Read tool.
- `node tools/blindpair.mjs --ours <png> --ref <refs/...> [--ref ...] --out progress/compare/<item>-r<N>` writes `blind.png` (A/B/C tiles in random order) and `key.json`. Critics judge `blind.png` FIRST, write their verdict, and only then open `key.json`.
- `node tools/progress.mjs --item <id> --title "<title>" --wave <W> --status <queued|building|critic|passed|failed|blocked> --iter N [--score X --verdict PASS|FAIL --gap "..."] [--note "..."] --shot <png> [--clip <mp4>]` updates the live progress page at `http://127.0.0.1:5173/progress/`.
- `refs/` holds reference images (Golden Axe series and modern quality-bar games). See `refs/REFERENCES.md` for the index. **Reference images are for internal comparison only. Never ship or publish them.**

## 8. Performance budget (GTX 1650 Ti, 1080p, "High")
≤ 400 draw calls, ≤ 1.5 M triangles on screen, ≤ 1 shadow-casting directional light (plus fake shadows or blobs for extras), and a post chain ≤ 4 ms. Use instancing for foliage, debris, and particles. Merge static environment geometry per screen. Texture budget ≤ 2K per hero atlas. The `quality=low` preset disables SSAO-like effects, reduces the shadow map, and halves particles.

## 9. File ownership (edit only what you own; the orchestrator assigns owners per wave)
| Path | Owner |
|---|---|
| `src/core/**`, `src/main.js`, `index.html`, `src/game/**` | foundation / integration agent |
| `src/render/**` | look-dev agent |
| `src/assets/**` | foundation (loader), art agents may add to `src/assets/manifest.js` (additive) |
| `src/anim/**` | animation agent |
| `src/characters/**`, `src/combat/**` | combat agent |
| `src/magic/**`, `src/vfx/**` | magic/VFX agent |
| `src/enemies/**`, `src/ai/**` | AI/enemies agent |
| `src/mounts/**` | mounts agent |
| `src/levels/LevelDirector.js`, `src/levels/props/**` | level-systems agent |
| `src/levels/stages/<id>.js` + `src/levels/stages/<id>/**` | that stage's environment agent |
| `src/ui/**` | UI agent |
| `src/audio/**` | audio agent |
| `blender/<asset>.py`, `public/assets/models/<asset>*.glb` | that asset's art agent; `blender/lib/**` is owned by the pipeline agent (others add, never break) |
| `docs/DESIGN.md`, `docs/ARCHITECTURE.md` | orchestrator (agents may fill in FOUNDATION sections and their own subsystem notes) |
