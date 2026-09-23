# foundation-engine — notes (wave A, round 1)

Owner: foundation engine architect. Owns `src/core/**`, `src/main.js`, `index.html`, `src/game/**`, `src/assets/**` (loader), plus the initial version of every other subsystem, which the wave-B specialists now take over.

## State at the end of round 1
- **Everything is wired.** `main.js` boots `Game`, then lazy-loads every service through `safeImport`. Failures fall back to null services (`core/services.js`). It routes `mode=title|stage|showcase` and resolves `__KCA.ready` after the shader compile and two frames.
- **Verified in real captures with zero page and console errors:** title (plus title → select → stage flow via input hooks), stages 1–5, bonus, duel, test, `quality=low`, `debug=1`, `screen=2`, every showcase kind (hero ×3, enemy, mount, boss stand-in, moveset, magic, stage fly, vfx, ui hud/select, ai, audio, rigtest), `tools/scenarios/smoke.mjs`, `tools/scenarios/combo.mjs`, drop-in (P2 START mid-stage), and CONTINUE countdown → continue.
- **Perf** (1600×900, high): a stage with 2 heroes and 3 enemies runs about 95 draw calls and 140 k triangles; a hero showcase about 35 calls and 34 k triangles.
- **Retarget proof.** `?mode=showcase&what=rigtest`: every clip on the placeholder rig vs. a copy with random bone axes under a rotated, 0.01-scaled armature node gives max joint error 0.

## Decisions (keep these true)
- **Axis convention:** character space +X forward, +Y up, **+Z = character's RIGHT** (right-handed; the ARCHITECTURE draft said left). Euler XYZ in degrees at the joint, FK. ARCHITECTURE §3 and ENGINE_API §6 document it.
- **Canon applied:** hero HP is 48 (3 bars × 16). Defence goes in `stats.defense` → `damageTakenMul` (Gorrim 0.85, Seraphine 1.1). Magic uses pots with uneven thresholds: `def.magic = { pots, tiers: [...] }`. Brann has 6 pots with tiers [1,3,5,6], Seraphine 9 with [1,5,6,7,8,9], Gorrim 4 with [1,2,4]. Tapping Magic spends everything; holding steps the tier down (`magicSelect` state, `EV.MAGIC_SELECT`) and spends that tier's cost. The light string continues only on hit, then branches `cond: 'far'` → light_3 or `cond: 'close'` → pommel_1 → pommel_2 → close_finisher. Also: Death Stab (`death_stab`: run-jump + Light near the apex), back attack (Light+Jump; Gorrim's is an invulnerable backward roll-stab), and perfect dodge (hit arriving within 6 ticks of the dodge start → 0.6 s slow-mo). The HUD shows 3 life blocks with a damage ghost, numbered tier boxes that fill with pot icons, and CONTINUE? 9…0. Drop-in is allowed at any time.
- **Camera framing:** distance 13.2, height 4.5, FOV 32. Heroes are about 26% of screen height and the whole depth band stays in view.
- **NaN guard:** `render/Renderer.js installNanGuard()` patches `ShaderChunk.opaque_fragment` to scrub NaN/Inf and clamp to 16384. Without it, one NaN pixel (the placeholder greatsword had zero-length normals, now fixed too) blacked out the whole frame through the bloom mip chain.
- **PostFX:** the CA pulse pass sits *before* the main pass. pmndrs routes only the last pass to the screen, and disabling a trailing pass made `quality=low` (no SMAA) render black.
- **Flow transitions are `game.track()`ed**, so manual-clock captures wait for async stage loads. UI timers use the sim clock (`game.after`), not `setTimeout`.

## Known issues / hand-offs
- **`public/assets/models/hero_brann.glb` (art agent) has bad skin weights.** The loader auto-picked it up (rig check OK: 40 bones, A-pose 39.9°, hips 1.03 m, no bone scale), but any pose shows huge stretched sheets. `__KCA.debug.skinCheck()` on `?mode=showcase&what=hero&id=brann` finds about 400 stretched triangles (0 on the placeholders) bridging vertices weighted 100% to `hand_L`/`hand_R` with `shin_*`/`thigh_*` vertices, and `hand_L`↔`hand_R`. The hands hang next to the thighs and kilt in the A-pose, and the mesh or weights fuse them. The engine side is proven exact (rigtest error 0, and CPU and GPU skinning agree). Until it's fixed, use `&placeholder=1` for gameplay captures.
- Stage environments are foundation baselines: stage 1 is monochrome red, stage 4 has a torch hot-spot glow on the wall, and stage 5's floor is noisy green. Environment agents replace `build()` and `lighting`.
- Placeholder characters are smooth-primitive skinned rigs, tinted per hero. The art pipeline replaces them with `hero_<id>.glb`, which is picked up automatically when present with the §2 bones.
- Clips `pommel, kick, launcher, death_stab, back_attack, run_jump_attack, sidestep` don't exist yet. Moves fall back to `light_*`/`heavy`/`jump_attack`/`dodge_roll` via `animFallback`. The animation agent should author them.
- Grab/throw, heavy charge levels, dash-clash, blocking/guard, juggle gravity scaling beyond the basics, the Knot Surge team spell, and thief AI are not implemented (data hooks exist: `clash`, `cond`, `preHitHooks`, `fsm.define`).
- The select screen lets both players pick the same hero (a UI agent decision).
- Audio is placeholder synth; there is no music cue yet (the `audio/music/` registry is empty).

## Next steps
1. Wave-B specialists take over their folders (see ARCHITECTURE §9). Start from `docs/ENGINE_API.md`.
2. Foundation/integration: keep `main.js`, `core/**` and `game/**` stable, review cross-subsystem edits, add high scores and options persistence (`game/`), and write a pause screen hook in Flow.
