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
