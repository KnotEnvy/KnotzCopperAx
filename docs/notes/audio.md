# audio (wave B) — SFX bank + mixer + procedural music

Owner: audio agent. Files: src/audio/** (AudioEngine, mixer, dsp, banks/*, music/*), src/showcase/kinds/audio.js, tools/audio-render.mjs.

## Context found (session 1)
- Pre-existing stub: AudioEngine.js (100 lines) + banks/core.js (swing/hit_light/hit_heavy/thud/pickup_pot/pickup_food/magic_rise/ui_move/ui_confirm).
- External callers to keep working: ui/widgets.js sfx() → 'ui_move' (back = ui_move pitch 0.7), 'ui_confirm'; tally.js 'hit_heavy' bus ui;
  stage2/ringout.js 'bodyfall'; Flow.pause → audio.duck(0.6,0.2). game/Settings.apply writes audio.volume.{master,music,sfx} and
  audio.buses.{master,music,sfx}.gain.value → keep those names (ducking lives on a separate node).
- Heroes: brann greatsword/earth, gorrim copperax/storm (dwarf), seraphine sabre/fire (female). Enemies: thief, marauder, dummy.
- capture.mjs launches with --autoplay-policy=no-user-gesture-required.

## Plan
- [x] dsp.js + mixer.js (buses sfx/voice/ui/music, duck node, glue comp + limiter + soft-clip ceiling −1.5 dBFS, reverbs)
- [x] banks: core(combat), move, magic, ui, voice (variants pre-rendered via OfflineAudioContext, live fallback)
- [x] levels.js: per-sound target peak; engine.calibrate() measures raw peak → meta.norm (auto gain staging)
- [x] engine rewrite: event wiring, pan, loudness by weight, voice limit, debug hooks (__KCA.audio.stats())
- [x] music: _seq (sequencer+notation), _inst, _theme (motif), cues title/stage1/stage2/camp/gameover/clear; MusicDirector
- [x] showcase what=audio workbench + render API; tools/audio-render.mjs → WAV + analysis.json + sheet_sfx/sheet_music.png
- [x] verify renders (r2 sfx, r3 music) + in-game event reaction via __KCA.audio.stats()

## Checkpoint 1
- Private server: scratchpad vite.audio.config.mjs (plain object, NO `import 'vite'` — it can't resolve from scratchpad) on :5191, run via Bash run_in_background.
- r1 SFX render OK (progress/audio/r1): no overs; raw peaks were up to +8.8 dB → added levels.js normalisation.
- Offline render in headless is ~1× realtime (convolvers) — full tool run takes several minutes.

## Checkpoint 2
- r3 music: stage1 was −14.8 LUFS (too hot) → stage1 gain 0.8, camp 1.25, MUSIC_TRIM 0.38 in _seq.js, music-bus EQ (HPF 32, low shelf −5 dB @110, −2.5 dB @2.8k) so hits own the sub + crack.
- In-game (scratchpad audio_ingame.mjs via capture --scenario): stage1 brann bot → 73 voices over ~12 s (steps, whooshes, hits, slash, KO, voices, grab/throw), music stage1 L2; stage2 gorrim → step_stone, stage2 cue. 0 page/console errors.
- Flow (audio_flow.mjs): title cue on title; UI menu → ui_move/ui_confirm; master 0 → ctx suspended; back → running.
- Prerender batches all variants of a sound into one OfflineAudioContext pass, hottest sounds first.
- r4 = final full render (sfx+music) → progress/audio/r4/sheet_*.png

## Status (end of iter 1) — shipped, status critic
- r4 (progress/audio/r4): every render peaks ≤ −1.6 dBFS, 0 samples over −1 dBFS. Music −17…−19 LUFS-I (camp −22), combat mix (stage1 boss + brawl SFX) −14.3 LUFS. Pre-mixer SFX peaks ≤ −0.5 dB after calibration.
- Re-run: start private vite (:5191, scratchpad config), `node tools/audio-render.mjs --host http://127.0.0.1:5191 --out progress/audio/rN` (~12 min, run in background).
- Known gaps / next: beast/mount roars only generic `roar`; per-stage surfaceAt hooks (stage audio.surfaceAt) not yet provided by stage owners (defaults: stage1 dirt, stage2 stone); no boss-specific cue (boss stems layer on the stage cue); formant voices are gestures, not words; prerender takes ~10–20 s after unlock under load (live-synth fallback meanwhile).

## Round 2 (critic FAIL r1: heavy hits lack sustained 40-90 Hz sub) — checkpoint A
- core.js: new subThump() layer (pitch-enveloped sine fStart→f in glide, flat hold, own setTargetAtTime tail, soft-sat + LP170, brown-noise air push) on hit_heavy (56 Hz, ~220 ms), hit_ko (46 Hz, ~350 ms), hit_block (72 Hz, ~160 ms); old long thumps shortened to 'knock' layers.
- audio-render.mjs: --jobs filter; hits reel → zoom_hits_sub.png (20 Hz–2 kHz) + analysis.subBand (40–90 Hz dBFS per 50 ms after each heavy hit).
- Quick check: `node tools/audio-render.mjs --host http://127.0.0.1:5191 --jobs sfx_hits --out progress/audio/r5`
- r5 (hits only) VERIFIED: 40–90 Hz band dBFS per 50 ms — hit_heavy −14.6 −8.4 −6.8 −9.1 −12.9 −16.5 −21.6; hit_ko sustains ≥ −12 to 350 ms; hit_block −10.6 at 50–100 ms → −27 by 200 ms. Peak −1.61, 0 overs. zoom_hits_sub.png shows a separate sustained sub band under each crack.
- Private server now :5188 (vite.audio2.config.mjs); :5191 is held by some other process — don't touch.
## Checkpoint B (round 2 music)
- _theme.js: SHELL_68 "Shellback Hymn" (E Dorian, stage 2's own tune, prog SHELL_PROG) + BOSS_44/BOSS_68 "The Warlord" villain leitmotif (Phrygian b2 + tritone) + BOSS_SHRIEK string answer.
- stage2: bars 0–7 now the hymn (strings L0, harp L1, horn L2); motif stays in bars 8–15. Both stages' boss stems: bossBrass/bossHorn = leitmotif melody, bossPedal bass, bossShriek strings.
- audio-render: new job music_stage2_boss. Full render r5 launched (log progress/audio/r5/render.log).
## Checkpoint C (round 2 creatures)
- voice.js: roar_cluckhorn / roar_emberdrake / roar_cinderwyrm / roar_tusker / roar_stormroc (levels.js targets); showcase voices reel includes roar_*.
- AudioEngine: creatureRoar(actor) → roar_<typeId> or 'roar'; wired EV.SPAWN (kind mount), EV.MOUNT, EV.DISMOUNT (knocked, pitch 1.18), BOSS_INTRO uses e.boss typeId.
- r5 full run was launched BEFORE checkpoint C → re-render sfx_voices after (r5v).
## Status (end of round 2) — shipped
- r5 full render: 0 overs everywhere, peaks ≤ −1.61 dBFS. Music −16.5…−18.4 LUFS-I (camp −22); stage1 boss+brawl combat mix now −12.7 LUFS-I (was −14.3: sub-thumps add weight). New music_stage2_boss −16.5.
- r5v voices reel: 5 creature roars render, distinct spectra. In-game stage1 bot (progress/audio/ingame3): hit_heavy etc. played, 0 page/console errors.
- Not yet verified live: mount-event roars (EV.MOUNT/DISMOUNT/SPAWN mount) — only code path + reel render.
- Next ideas: per-boss unique leitmotif variants (currently one shared Warlord motif), words/lyrics-free barks per boss, stage 3+ cues.
