# magic-vfx — Magic spells + VFX (wave B; also carries the vfx-hitfx critic gaps)

Owner: magic/VFX agent. Files: `src/magic/**`, `src/vfx/**`, `src/showcase/kinds/magic.js`, `src/showcase/kinds/vfx.js`,
scenarios `tools/scenarios/trail_face.mjs`, `tools/scenarios/magic.mjs`. Inherits docs/notes/vfx-hitfx.md (library).
Private no-HMR server: `npx vite --config scratchpad/vite.magic.config.mjs` (:5186).

## Step 1 — vfx-hitfx critic gaps (r3)
- (a) fire "ghost" = NOT a victim clone: r2 fire motif fanned 7 fat soft flame tongues RADIALLY all round the
  contact (axial quads, occ .12, peach after tonemap) → read as a smeared duplicate of the victim's limbs.
  Fix: tongues now rise UPWARD in a ±55° fan (thin, w=0.3h, hot root, ragged tips, drift up), + a churning `orb`
  ignition kernel, embers, smoke. Ground rings toned down.
- (b) ShapeFx: new shapes `burst` (angular straight-edged comic impact polygon, random spike lengths, hollows from
  the centre over life → never a white blob) and `orb` (churning fireball/energy sphere). White lift capped
  (hh²·0.3). `coreGlow` core param default 0.4 (was 0.9), weights use pal.hot cores. Motifs:
  light = tight spark fan + slash tick + small glint · heavy = amber angular burst + speed lines + dust ring ·
  knockdown = thick crimson crescent + echo + debris spray · KO = wide flare + gold burst + ring + soul-wisp streak ·
  otg = big glowing ground crack + fountain · earth = rock chips · fire = tongues · storm = forked bolts (toned).
  Evidence: progress/shots/magic-vfx/hits1/sheet_a.png (pre-tune).
- (c) Trails self-mask: capsule radius swells toward the head (0.9→1.6×), wider fade band, crown +0.36L,
  r = max(0.2 m, 0.36L) × style.maskScale (sabre 1.35). Sweep tool: tools/scenarios/trail_face.mjs (saves frames
  where a ribbon is within 70 px of the head + faces.json) → progress/shots/magic-vfx/trail_ser/faces_sheet.png: clean.

## Step 2 — magic (r1 build, 2026-09-24)
Architecture (all src/magic):
- `SpellKit.js` spellKit(ctx, hero, {element,maxTier}) → S: intro() (drama pull-back ∝ tier, darkHold, spell light,
  sigil + converging motes, release beat slow-mo), strike(foe, share, {final}) = damage LEDGER (sum per foe ==
  ctx.damage exactly; final pays remainder + knockdown), finishAll(), cutIn(), outro(), fx.{sigil, gather, release,
  bolt, arcBetween, flameColumn, burn, shock, crackRun, quake, cloud, fireball, pop}. Hits scheduled on the SIM clock
  (g.after / ctx.wait); cosmetics on vfx.delay (render clock). Downed foes reject hits → only finals knock down.
- `meshes.js` rockField(vfx, 'spike'|'column'|'boulder'|'fist') = 1 lit InstancedMesh per kind (vein emissive
  canvas texture), rise/hold/sink or ballistic w/ onLand; energyHammer() additive crackle shader mesh.
- `CutIn.js` T3+ face close-up: small cam renders the victim's head into a 700×200 HalfFloat RT inside
  MagicSystem.render (before the main render, shadow autoUpdate off), shown as a slanted comic panel clip-space quad
  in the main pass (element border, speed lines). No src/render edits needed.
- MagicSystem: spell PointLight (created at boot, intensity 0 → no recompile), darkHold(amount)→release,
  spellLight(hero,color,i), cutIn, Knot Surge (2nd hero cast within 30 ticks → knotSurge.js: braided helix, knot,
  bonus SURGE_DAMAGE 8 per foe).
- VfxSystem pools: shape 400→1000, add +2000 headroom (top tiers).
- Showcase magic: 6 foes spread both sides; &p2=<hero> second caster 0.2 s later (surge). Batch: scratchpad/magic_all.sh <round>.
- r1 captures (progress/shots/magic-vfx/r1/{brann,ser,gor}_sheet.png, gb_sheet.png): all 13 tiers run, 0 page/console
  errors, 164–178 draw calls (+ cut-in inset ≈ one extra small scene pass while shown). Fixes after r1: cut-in
  washed out → in-shader tone curve + contrast, wider framing (dist 2.3 m, fov 19); camera pull-back reduced
  (14+1.15·tier; top tiers ~21 m); drake/phoenix scaled up + phoenix lowered into frame; fire pillars fatter;
  hammer ×1.8; Stone Pillars less crowded / dimmer veins; titan fist arm leans back (reads as a fist), lighter stone.
  One all-black frame in brann_t3 → suspected NaN from the cut-in quad (pow of negative) smeared by bloom:
  CutIn now clamps + NaN-scrubs the inset texel.
- Capture gotcha: capture.mjs keeps only 12 PNGs unless --mp4 (use --every k to spread them); a killed run leaves
  stale frame_00xx.png in the out dir — rm before re-running. 1600×900 frames cost ~4 s each on the shared GPU.
- r2/r3 (progress/shots/magic-vfx/r2/all.png, review3.png): cut-in camera = telephoto along the gameplay view ray
  (near 0.6 m), victim frozen 16 ticks for the close-up, VFX group HIDDEN in the inset render (fire pillars flooded
  it: RT mean lum 1.5 → 0.09 after, std 0.2, 0 NaN — tools probe scratchpad/cutprobe.mjs) + stylised in-shader
  element overlay (fire tongues / storm arcs / earth grit). Inferno Wave = dense 6-lane wall; phoenix framed with
  lookHeight 2.6. Late-arriving foes (spawn entrance at cast start) join the target list (fixed T1 = 0 dmg).
- VERIFIED: moves.mjs canon spell damage PASS for seraphine [4,8,16,24,32,40], brann [4,8,16,24], gorrim [4,8,16]
  (progress/shots/magic-vfx/moves_<hero>/moves.json). In-game stage 1 seraphine T6 + gorrim cast 0.15 s later
  (Knot Surge): max 243 draw calls (incl. inset pass), 681K tris, 0 errors (progress/shots/magic-vfx/ingame/).
  Trail self-mask sweep (tools/scenarios/trail_face.mjs, face-in-mask metric over 330 frames): 0 leaks for brann,
  seraphine, gorrim. Phoenix Sun clip: progress/shots/magic-vfx/r3/phoenix_mp4/clip.mp4.
- (Note: 1 moves.mjs check "events(type, game.tick) includes the next stepped tick" fails — foundation-owned, not magic.)

## Round 2 (critic r1 FAIL 5.3: payoff frame = white smear + soft cut-in)
- NEW `src/magic/emblems.js`: hard-edged, ink-rimmed, toon-banded flame SILHOUETTES (camera-facing quad, canvas-drawn
  2-channel mask: R = sharp coverage/ink rim, G = wide blur → core/hot/mid bands; animated fbm lick + burn-out
  dissolve with ember edge; premultiplied OVER blend, so overlaps never sum to white). Kinds: pillar, phoenix, sun,
  star (angular storm burst; the punched bolt rune read as an eye → removed), drake (dragon head: horns, open jaw, fangs, eye slit). `warmEmblems` + a hammer
  frame are drawn invisibly at spell preload (MagicSystem._warm) → no first-cast shader compile (Thunder Anvil too).
- flameColumn body = pillar emblem (fireDeep palette) + 4 thin additive licks (was 12–18 additive tongues @3.0).
  Phoenix Sun: phoenix emblem IS the bird during flight (feathers dimmed to licks), payoff = sun corona + rising
  phoenix emblem, flash 0.85→0.4, r1 orb/coreGlow removed. Drake: dragon-head emblem leads the body.
- Gorrim Thunder Anvil: storm-star emblem core (pop 2.2→1.0, flash 0.75→0.35); sky bolts = `bolt({bg:true})` dim violet,
  behind (z -3.5); cloud flashes violet 0.45; spell bolts get a complementary gold halo (`accent`).
- CutIn r2: RT 1024×292 MSAA4 + DepthTexture; auto-exposure from the RT mip at the face; depth-masked subject vs a
  flat comic backdrop (speed lines + element motif never over the face); ink = depth-jump silhouette + luminance
  edges; 3-band cel posterise; output capped 0.95 (under bloom threshold → crisp). Camera 3/4 FRONT (view ray blended
  with victim facing), dist 3.3 m → head + shoulders + flung arms read.
- Titan fist: `blender/build_fx_titanfist.py` (SDF sculpt: 4 fingers × 3 phalanges + knuckle bumps, wrapped thumb,
  heel, wrist, forearm + cuffs, fbm stone) → public/assets/models/fx_titan_fist.glb (9k tris); meshes.preloadTitanFist
  swaps it into the fist InstancedMesh (box-projected UVs for the vein map). BUG FIXED: fist motion ran on the render
  clock and arrived AFTER its sim-scheduled impact (read as a tower rising from the spikes) → now sim-tick driven;
  ring-1 spikes removed so nothing hides the fist; knuckle key light; lighter stone.
- Evidence: progress/shots/magic-vfx/r4/{ser_t6c,gor_t3b,bra_t4c}/sheet.png, ser_cut/gor_cut frames (cut-in).

- VERIFIED r2: all 13 tiers (progress/shots/magic-vfx/r4all/) 0 page/console errors, 0 dark frames (mean-lum scan,
  brann_t3 included). In-game stage 1 Seraphine T6 + Gorrim (Knot Surge): surge true, damage [46,39], max 226 draw
  calls (r1 243), 618K tris, 0 errors (r4/ingame/). Phoenix clip: r4/phoenix_mp4/clip.mp4.

## Open / next
- Titan fist reads as fist + forearm now (lit knuckles, curled fingers, thumb) but the forearm still dominates the
  frame at the gameplay camera; next: shorter forearm / arm emerging from a dust portal, or a lower camera at slam.
- Pillar emblems' core band reads a little flat cream at the wide top-tier camera; could add inner ink tongues.
- Marauder face is low-detail, so the cut-in reads as "figure blasted, arms flung" more than a facial expression.
- Titan fist still reads more "stone tower" than fist at gameplay distance: needs a proper sculpted GLB (Blender) or
  a lower camera during the slam. Drake body could use a real head silhouette (horns/jaw shape) instead of orb chain.
- energyHammer compiles its shader on the first Thunder Anvil (possible 1-frame hitch): pre-warm in preload.
- Knot Surge bonus hit lands while many foes are already down (rejected) — schedule it before the spells' finals.
- Cut-in inset draw calls are not in __KCA.info (Renderer resets info after); magic.mjs adds cutIn.lastCalls.

## Round 3 (critic r2 FAIL 7.2: Thunder Anvil hammer read as a flat box/placeholder)
- energyHammer (meshes.js) rebuilt: head = LatheGeometry dwarf war-hammer (flared octagonal-ish striking faces,
  waist, centre collar) + tapered haft + pommel; shader = glassy storm CAGE (dim violet core alpha ~0.1, cel rim
  bands, thin ink outline, bright jagged axial bolt ribs re-jagged at 20 Hz + face rings, spiral haft wrap),
  premultiplied OVER, FrontSide. Gorrim T3: uCol=pal.tail (violet), uHot=pal.hot; + vertical cage bolts flickering
  on a ring around the head while it forms/slams. Evidence: progress/shots/magic-vfx/r5/gor_t3c/sheet.png.
- Private server: scratchpad/vite.magic-r3.config.mjs port 5214 (5193/5197 are taken by others).
- Sweep script: scratchpad/magic_sweep_r5.sh → progress/shots/magic-vfx/r5/sweep/<hero>_t<n>/sheet.png
- Sweep r3 (all 13 tiers, 45 frames @66 ms, sheets progress/shots/magic-vfx/r5/sweep/{A_brann,B_ser,C_ser,D_gor,E_fix}.png):
  0 page/console errors. Other fixes from the sweep: (1) storm 'star' emblem centre read as a flat pale disc → the
  mask now has 8 zig-zag facet spokes + inner ring cut out (ink lines inside the shape via the rim band);
  (2) Seraphine T4 Inferno Wave: whole-screen tan wash + additive white wall → wave CREST = ranks of ink-rimmed
  pillar emblems every 0.1 s (3 lanes/dir), additive tongues 6→4 lanes at intensity 3→0.5, flash 0.25→0.05.
  Note: PostFX.pulse decays on render frameDt, so under capture's manual clock a pulse lingers far longer than in
  play (was the "stuck" wash) — keep spell flashes small. Draw calls ~180.
- Open: Inferno Wave still blooms warm where crest emblems overlap near the caster; brann/gorrim t1–2 fine.
