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

## Round 2 (critic r1 6.17 — tally card)
- [r2 ckpt 1] Tally rebuilt: camp.js hunt→'wrap' (heroes frozen in campPose, no new casts; waits for MAGIC_CAST/END balance + 80 ticks so spell set pieces clear, cap 300) → 'tally' (leftover thieves removed + counted escaped, vfx.clear, popups cleared). Per-player stolenFrom/recovered/meat/net/bonus, 2-column 1P/2P table; outcome headline caught/some/away/held. hud.js: opaque plate + veil, game-time-driven reveal (CSS transitions broke under capture manual clock). Fixed spawnThief pending++ race (hunt could end early during await). Verified 2P probe (progress/tmp/bonus-camp-r2/p4/t31.png SOME GOT AWAY, 0 err).
- Seen once (p3): all 6 thieves stood idle at screen edges the whole camp, no steals (wake by failsafe). Not reproduced in p2/p4.
- [r2 ckpt 2 / session end] 1P camp 2 sheet+clip progress/shots/bonus-camp/r2 (THEY GOT AWAY, 0 err); 2P tally_2p.png; ending re-verified (end probe → ranking, 0 err, e98 camp epilogue clean). Private vite :5171 stopped. Progress → review iter 2.

## Round 3 (critic r2 6.42 — thieves escape before the player can act)
- [r3 ckpt 1] thief.js camp mode (spawn opts.camp = CAMP_RUN from camp.js): sack-carrying thieves panic-RUN round the fire ellipse (ax 3.9, az 1.65) ≥ 204 ticks of motion + one taunt pause (kick window, "NYEH!" pop), escape only counts past |x|>5.6 (lit) on the exit leg; kicks burst the sack (ceil 60% spills, sparkle + splinter debris + shake, "+N SACK BURST!" world pop) and restart a shorter run; knockback capped in camp. camp.js: pot magnet (2.4 m in hunt, all in wrap), failsafe wake from first spawn. Idle-hero probe: runs 323–592 ticks before escape (≥5.4 s). Bot 1P camp2 (pre-knockback cap): 3 stolen / 14 recovered. Probes: scratchpad camp_r3.mjs / camp_idle.mjs, private vite :5171 (scratchpad vite.bonus.config.mjs).
- [r3 ckpt 2 / session end] Knockback capped (kb 3), debris cream '#f0c880'. Verified: 1P camp2 bot 3 stolen / 16 recovered, 0 lit escapes (b1); 2P camp3 bot 5 stolen / 24 recovered (b2); idle-hero 1P: 3 stolen / 0 recovered / 15 escaped, runs 5.4–10 s. Sheet+clip progress/shots/bonus-camp/r3 (0 err). Note: "enter idle @ edge" in snapshots = fresh spawns (age 0), not parking. World pops use setTimeout (real time) so they're short-lived in manual-clock captures. Vite :5171 stopped. Progress → review iter 3.

## Round 4 (critic r3 6.33 — wrap/tally leaks spell set pieces)
- Root cause: magic/meshes.js rockField (Mountain's Wrath fist, spike rings = "golem + green-veined crystals") is a
  persistent InstancedMesh driven by a vfx emitter; camp's vfx.clear() dropped the emitter → field froze on screen.
  Plus wrap waited for casts instead of stopping them, and Gorrim could get (back) into 'magic' in wrap.
- [r4 ckpt 1] Added game.magic.lock()/cancelAll() (MagicSystem, logged), rockField reset + vfxReset hook in vfx.clear
  (logged). camp.js: endHunt → lock + cancelAll; freezeHero every wrap/tally tick undoes magic/magicSelect (pots
  refunded), invuln; wrap = magnet + ≥60 ticks; tally removes thieves+pickups, cancelAll again, heroes placed at
  fire ±3.5 x, z fire+1.9 facing in (P1 left/P2 right), camera clearDrama+snap. hud veil = centre-dark, lighter sides.
- Verified (private vite :5171, scratchpad camp_r4.mjs forces max-tier casts at 1.2 s left, 2P = Knot Surge):
  1P camp2 + 2P camp3 tally: tracked 0, emitters 0, no magic_* meshes, dramas 0, timeScale 1, 0 errors; cast during
  wrap (castMagic + button) refused, pots unchanged. Idle-hero escape runs still work (runs ~396 ticks, lit escapes).
  Shots progress/shots/bonus-camp/r4 (sheet/clip 1P, tally_1p/tally_2p). Vite :5171 stopped.

## Round 5 (critic r4 6.33 — hunt unreadable: spell set pieces, specks, pots spent at once)
- [r5 ckpt 1] No magic at camp (GA): camp.js locks game.magic for the whole camp (STAGE_START → finish/dispose) and swaps each
  hero's magicSelect/magic states per instance for a short refusal + "NO MAGIC / NOT AT CAMP" pop (ui_back), restored at
  finish/dispose (late joiners blocked every 30 ticks). heroBot: no magic tap while game.magic.locked (logged).
  Camera: bonus.js FRAMING distance 10.6 / height 3.6 / look 0.95 / lead 0 + camp.js cam.setMode desired = CAMP_VIEW (0, 0.1)
  → pinned on the clearing, view x ≈ ±5.5, thieves measured 15–16% of frame height anywhere in the ring.
  thief.js camp kicks: fan of high arcs (vy 6.8–8.2, delay 40+4i), pot/meat model ×1.4, glint trail while airborne (camp.js),
  burst = glow pop + ground ring + burlap splinters/clods + 26 sparkles + shake 0.16 + punch.
  Probe (shared :5190, scratchpad camp_r5.mjs): 2P camp3 bot: 5 stolen / 14+8 recovered, meat 1+3, 0 MAGIC_CAST, dramas 0,
  locked restored after clear, 0 errors. Tmp shots progress/tmp/bonus-camp-r5/{p1,p2}.
- [r5 ckpt 2 / session end] Post-crash resume: reviewed r5 probe output (no rerun needed). 1P camp2 bot: 3 stolen / 10 recovered / meat 3,
  THIEVES CAUGHT; 2P camp3: 5 stolen / 14+8 recovered. Sheets: no spell set pieces in any tile, thieves + sacks + pot arcs readable,
  no darkening/whiteout; NO MAGIC cue visible. 0 page/console errors (GL sampler-mismatch warnings are from shared render work, not camp).
  Deliverables progress/shots/bonus-camp/r5 (sheet_1p/2p, clip_1p/2p, nomagic_1p, tally_1p/2p). Progress → review iter 5.

## Round 6 (critic r5 6.5 — effects hide fighters, pops overlap, tally ignores pot cap)
- [r6 ckpt 1] Code written: NEW vfx/effects/camp_sack_burst.js (burlap tear/scraps + coin chips + dust, behind thief, overlap
  thinning) replaces thief.js campKick rings/glow/26 sparkles; NEW camp_collect.js; camp.js hooks game.vfx.spawn during camp
  (pickup_burst → camp_collect, sparkle ≥10 dropped), glint trail every 6 ticks ≤ 4, hero addPots wrapper → S.kept (real gain);
  tally 'Pots recovered' shows kept "+N (full)", net = kept − stolen. hud.pop lanes (boxes incl. rise, ≤3 lanes up, taunts
  dropped/bumped by loot words), pop life 0.9 s. Logged CHANGELOG_SHARED. Probe scratchpad camp_r6.mjs → progress/tmp/bonus-camp-r6/{p1,p2}.
- [r6 ckpt 2 / session end] Pops: measured-box lanes (covers [y−1.5H, y+0.15H], ±0.63W incl. overshoot/rise), ≤3 lanes, then a
  loot word replaces what it sits on / taunt dropped; anchor y = min(pos.y,0.35)+max(h·k, 2.1) (over the scrum, not on a
  fighter; hop-kicked thieves no longer throw words to the top). Sack-burst dust smaller. Probe (camp_r6.mjs samples .wp rect
  overlaps every 200 ms of the hunt): 1P camp2 + 2P camp3 maxOv = 0, 0 page/console errors. Tally = HUD: 1P gorrim 4/4
  "+3 (full)" net 0; 2P brann 6/6 "+6 (full)" net +3, gorrim 4/4 "+1 (full)" net +1. Deliverables progress/shots/bonus-camp/r6
  (probe_1p/2p hunt_4/7/10 + tally, clip_1p/2p sheet+mp4). Draws ≤ 88, tris ≤ 0.56M (unchanged range). Progress → review 6.

## Round 7 (critic r6 6.83 — loot words invade the HUD band, 5 words stacked, thin low-contrast serif)
- [r7 ckpt 1] hud.js pops rewritten: loot word = ONE forged line + icon ("+4 POTS" gold w/ pot svg, "+1 MEAT" ivory w/ haunch,
  "-2 POTS" ember) at 40px; taunts 17px italic, dropped if any loot word is live. HUD band (.kca-pp:not(.empty), .kca-combo
  reserved ≥66px, timer) = occupied lane: pops clamp below it (step down instead of up). ≤2 live world words (evict oldest,
  taunts first). Steal/heal flash (.fl) now under the player's HUD corner + lane box (steps below live words); toast reserves
  a lane. Pops game-time driven (hud.update → animPops), life 1.15 s — no more setTimeout. Also FIXED stale CSS: timer/toast/
  tally/quiet targeted `svg` but forge() now returns <img> → timer digits were 1em ("18" tiny); now `.forge`. camp.js exposes hud.
  Probe scratchpad camp_r7.mjs (pop-vs-HUD + pop-vs-pop rect overlap every 100 ms): 1P camp2 + 2P camp3 hudOv 0, popOv 0,
  maxWords 2, 0 errors. Shots progress/tmp/bonus-camp-r7/{p1,p2}.
- [r7 ckpt 2 / session end] Loot word clears live taunts; hud.reserve(el, life) makes foreign UI (the "THIEVES! / CATCH THEM"
  ui.card) an occupied lane (rect refreshed per pop) — "+1 POT" now lands under the card, not on it. Final probes (HUD rects
  incl. .kca-card.in): 1P camp2 + 2P camp3 hudOv 0 / popOv 0 / maxWords 2, 0 page/console errors. Deliverables
  progress/shots/bonus-camp/r7 (probe_1p/2p loot_1..3 + tally, clip_1p/2p sheet+mp4). Tris 0.59M (unchanged, DOM-only work).

## Round 8 (critic r7 6.92 — spilled pots were flat pale-blue programmer art)
- [r8 ckpt 1] Pickups rebuilt (no Blender): src/game/pickups/_kit.js (private helper: painted-atlas + merged-mesh + rig + tick-driven
  animator), pot.js (cobalt-glazed hand-thrown clay flask over a raw clay foot with wavy glaze line + drips, gold-ringed Algiz rune on two
  sides = the only strong glow, gold bands, hemp cord + glowing gem charm, cork, crimson wax seal; ~2.3k tris, 1 mesh + 1 halo sprite),
  food.js (glossy caramel roast haunch, pale scoring, twine, shank ring, cream bone + double knuckle, lies tilted; steam wisp).
  Motion (all in _kit.js createAnimator, driven by Pickup.render → def.animate): pop-in (easeOutBack), ONE flip per arc that lands exactly
  upright (angle = 2π·(1 − timeToGround/T0)), small sway on short hops, landing squash+wobble (onLand hook), yaw spin fast in the air → idle,
  then "ready" hover+bob once collectable and settled, halo breathes, periodic glint (global limiter: ≤ 1 twinkle / 9 ticks machine-wide).
  New vfx/effects/loot_fx.js (glint / steam / pop / land / collect); collect = crisp star + ring at the pickup + motes streaking to the hero's
  chest (pickup_burst still adds the ground ring). camp.js hookFx: loot_fx collect → lite (flash only), pop/land dropped in the camp.
  Shared edits logged (CHANGELOG_SHARED 2026-09-30): Pickup.js `def.animate` + `def.ownFx` hooks.
  Lessons: halo sprite is depth-tested → gradient must be ~0 where the plane dips under the ground (a=(1-r/0.85)^3); cool stage ambient turned
  the cream bone BLUE (warm emissive floor on the ivory cell fixed it); MeshStandardMaterial emissive over the whole body = the old blob —
  emissive lives only in rune / gem / faint shoulder-neck gradient. Atlas cold build ≈ 0.4 s pot + 0.16 s meat on the busy machine (once per
  session, at prefetch). Probes (scratchpad): pickups_close/arc/final2.mjs (stage 1 stills), stage_kick.mjs (thief kicked, blue + green),
  camp_r8.mjs (camp burst frames). Tmp shots progress/tmp/bonus-camp-r8/{a1..a3,c1,c2,k1,f1,f2}.
- [r8 ckpt 2 / session end] Verified (shared :5190, headless Edge): stage 1 stills dist / mid (2x) / close pots+roast / scoop burst frames;
  thief kicked in stage 1 (blue = pots, green = meat) sheet + settled close-up; camp 1P (gorrim camp 2 bot) and 2P (gorrim+brann camp 3 bot)
  hunt clips + sheets + loot stills + tally — 0 page/console errors everywhere (a "toNonIndexed already non-indexed" three warning comes from
  other modules, not the pickups). Camp 2P: 10+8 pots recovered, 1+4 meat, draws ≤ 96 (r7 ≤ 88: +2 per live pot — mesh + halo), tris ≤ 0.57M;
  1P 0.49–0.57M. Stage pots are ×1.15 (cfg.stageScale; the camp keeps its ×1.4 body scale untouched). Deliverables progress/shots/bonus-camp/r8
  {camp_1p, camp_2p (sheet.png + clip.mp4 + loot_1/2 + tally), stage (dist/mid/close_pots/close_food/scoop sheet), kick (blue+green sheet, lands_close)}.
  No perfbench run (pickup-only change: ~2.3k tris + 2 draws per pot, no lights, no shadow casters, no post cost). Not done / ideas: pop-flash for
  camp loot (deliberately skipped — camp_sack_burst covers it), per-instance halo opacity pulse (halo material is shared), pickup SFX untouched.
  Progress → critic iter 8.

## Wave C1 r9 (critic r8 7.0 — fights collapse onto the campfire)
- camp.js: CAMP_RUN loop recentred (z -0.1, az 2.0, ax 4.1) → ≥1.4 m z gap behind the fire (-2.1) and a wide front pass (1.9); thief.js defers the kick-window taunt while the thief is behind the fire. FIRE_KEEP = 1.2 m no-go zone (z-stretched ×1.1) applied every tick in sleep/hunt/wrap to heroes (human + bot), live thieves and grounded loot: eased out radially (≤0.14 m/tick) with the inward velocity removed, so heroes slide round the fire and can walk past it in front, but cannot fight inside it.
- env.js: tripod + cauldron is its own mesh (transparent material); flame/heat/glow billboards get a shared `kFade` uniform (shader patched before first compile). camp.updateSoft projects the flare rect and every fighter's body box to screen; ≥20% of a fighter over the flare ramps env.setSoft(0..1) (flare ×0.4, cauldron ×0.25). Light keeps its intensity, so the camp stays lit.
- Probe tools/scenarios/camp_fire.mjs (1P camp 2 bot): fighters' min distance to the fire 1.09–1.11 (hunt+wrap) vs inside the flames before; soft>0.3 for ~55% of the hunt (fighters like the firelit middle).
- Verified: progress/shots/bonus-camp/r9/hunt1p + hunt2p (60-frame --step 450 sheet + mp4 through theft → hunt → kick-back → tally, clipcheck 0 freeze/spike/flash/blank, 0 page/console errors, RTX 5070), c1p (sleep→theft sheet). Shared edit logged in CHANGELOG_SHARED. No perfbench (1 extra mesh/draw in the camp only).

## Wave C1 r10 (critic r9 FAIL 6.67 — fighters still over the fire on screen; primitive camp geometry)
- **GAP 1 (screen footprint).** tools/scenarios/camp_footprint.mjs (new) projects hero/thief body boxes over a ground grid vs the fire's screen rect: the camera pitch is only ≈14°, so overlap is the same at every depth (47–100% even 2.9 m in front, 100% behind) and is 0 only past |x| ≈ 1.3 — a depth ellipse cannot work. So the fire is a **wall in x**: `FIRE_KEEP` 1.55 (±0.2 with depth: 1.45 front → 1.76 back, perspective shrinks a body behind the fire) for heroes, thieves and loot (camp.js `keepOut`, slides sideways, inward velocity removed). Thieves each run their own small loop on ONE side (CAMP_RUN.sides, centre ±3.1, 1.5×2.0; thief.js: `loopOf`, flee outward, `markSide` so a sneak thief only targets sleepers on its own side — logged in CHANGELOG_SHARED); camp.js spawns on the sides that have a hero (1P: all thieves on the hero's side; 2P: alternating).
- **GAP 2 (authored camp).** New `bonus/tex.js` (1024² canvas atlas, 14 painted cells: bark, end-grain, wool plaid, quilt+stitching, lichen rock, hammered iron, canvas, leather, pine frond/fern alpha, wood, planks, charred bark + height→normal map; `campMaterial` wraps per-vertex tile UVs inside each cell with textureGrad, so no seams/mip bleed). `geo.js` rewritten on it (UVs, welded normals, `rock`, `torus`, `disk`, `split`, `firewood`, `axe`, `conifer`): faceted lichen rocks (stacked back course, hearth stones, pebbles), charred teepee logs with glowing cracks, ridged bark logs with moss/knots/end-grain discs, bedrolls = oilcloth sheet + puffy rolled-edge pad (plaid / stitched quilt) with bound edge, drape folds, turned-back sheet with rolled fold, stitched pillow and a strapped cloak roll; stump with root flares + axe; split firewood pile; cauldron = hammered iron belly + flanged rim + feet + bail on a chain over lashed poles. Conifers = 4 species (spruce / fir / scots pine / sapling) + snag, alpha frond cards with needles, dark inner skirts, 2 LODs, 7 instanced sets. Ferns replace the foreground bush blobs. `bonus/campfire.js` (new): 14 soft flame quads in 4 roles (envelope / tongues / pale core / licks, noise-eroded, shared `kFade`), 46 unlit HDR coals, two ember sizes, glow, the warm lights.
- **Cheap items.** Tally has a "Thieves caught N / M" row (kicked at least once, camp.js `S.caught`). Sleep opening: `campSleep` plays down_loop with fade 0 / startAt .97 — 33 ms capture (open1p) shows the same lying pose in every frame, no props appearing (I could not reproduce a meat prop popping in 45 frames).
- **Verified** (all 0 page/console errors, RTX 5070; evidence progress/shots/bonus-camp/r10): camp_fire probe 1P: hero min |x| 1.8, thief 1.63, **overlap 0% / fade>0.3 0%**, crossings 0; 2P: 1.45/1.45, overlap 0%, fade 0%. Clips (60 frames, --step 450, through theft → hunt → kick-back → tally) hunt1p / hunt2p + open1p: clipcheck freeze 0 spike 0 flash 0 blank 0. Perfbench A/B vs HEAD (stage bonus, combat, High): ≈1650 Ti 6.8 → **8.14 ms** (×1.19 [1.18, 1.21]), 83 draws (was 88), 572k tris (same), 0 new programs, overdraw mean 1.89 (was 2.33).
- **Reproduce.** 1P stills/sheet/mp4: `node tools/capture.mjs --url "/?mode=stage&stage=bonus&p1=gorrim&bot=1&camp=2" --frames 60 --step 450 --every 1 --keep-frames --sheet --mp4 --out <dir>`; 2P: same with `&p2=brann&camp=3`; probe: `… --scenario tools/scenarios/camp_fire.mjs --out <dir>` (writes camp_fire.json: minBand/minGround/overlapPct/softPct/crossings); opening: `--warm 0 --frames 45 --step 33 --mp4`; close-ups: `--scenario tools/scenarios/camp_props.mjs` (free-camera stills of fire, bedrolls, logs, firewood, stump, pines, tent, cauldron; limit with `--eval "window.__PROPS='fire,bed_r'"`); footprint map: `--scenario tools/scenarios/camp_footprint.mjs`; clips: `node tools/clipcheck.mjs <dir>`; perf: `node tools/perfbench.mjs --stages bonus --phases combat --quality high --baseline HEAD`.
- Not done / ideas: the tents are still plain canvas wedges (weave texture only), sleeping heroes' bedroll plaid/quilt barely reads at night, thief sacks untouched (Enemy Art), a human 1P is walled to their side of the fire for the 20 s hunt (by design).
