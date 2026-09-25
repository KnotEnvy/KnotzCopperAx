// Vocal-ish synth gestures (formant-filtered saw + breath, pitch contours, growl AM) per character:
//   vo_<char>_effort (attack "hup!"), vo_<char>_hurt (short pained grunt), vo_<char>_death (falling scream),
//   vo_<char>_cry (battle cry: magic / throw / big finisher).   chars: brann gorrim seraphine thief marauder enemy
// Plus roar (beast/boss). No words — gestures, so they read as voices at arcade distance without uncanny speech.
import { kit, S } from '../dsp.js';

// f0 = speaking pitch, fs = formant scale (vocal tract length), growl = AM roughness, rough = pitch jitter
export const VOICES = {
  brann: { f0: 118, fs: 1.0, growl: 0.15, rough: 0.2, breath: 0.12 },
  gorrim: { f0: 96, fs: 0.86, growl: 0.35, rough: 0.35, breath: 0.1 },
  seraphine: { f0: 235, fs: 1.2, growl: 0, rough: 0.12, breath: 0.2 },
  thief: { f0: 175, fs: 1.1, growl: 0.1, rough: 0.3, breath: 0.25 },
  marauder: { f0: 88, fs: 0.84, growl: 0.55, rough: 0.5, breath: 0.1 },
  enemy: { f0: 105, fs: 0.92, growl: 0.35, rough: 0.35, breath: 0.12 },
};

const KINDS = {
  effort: { dur: 0.32, make: (k, V) => { const f = V.f0 * k.r(1.05, 1.25), d = k.r(0.14, 0.22); k.formant({ dur: d, a: 0.01, rel: 0.06, contour: [[0, f * 0.95], [d * 0.3, f * 1.1], [d, f * 0.85]], vowels: [[0, 'uh'], [d, k.pick(['a', 'uh', 'ae'])]], g: 0.8, fscale: V.fs, growl: V.growl, rough: V.rough, breath: V.breath + 0.1 }); } },
  hurt: { dur: 0.45, make: (k, V) => { const f = V.f0 * k.r(1.25, 1.5), d = k.r(0.18, 0.3); k.formant({ dur: d, a: 0.005, rel: 0.1, contour: [[0, f * 1.15], [d * 0.25, f], [d, f * 0.7]], vowels: [[0, k.pick(['a', 'uh', 'o'])], [d, 'uh']], g: 0.85, fscale: V.fs, growl: V.growl * 1.2, rough: V.rough + 0.2, breath: V.breath + 0.15 }); } },
  death: { dur: 1.3, make: (k, V) => { const f = V.f0 * k.r(1.8, 2.3), d = k.r(0.7, 1.0); k.formant({ dur: d, a: 0.02, rel: 0.35, contour: [[0, f * 0.9], [0.08, f * 1.1], [d * 0.5, f], [d, f * 0.45]], vowels: [[0, 'a'], [d * 0.6, 'a'], [d, 'o']], g: 0.9, fscale: V.fs * 1.03, growl: V.growl, rough: V.rough + 0.3, breath: V.breath + 0.1 }); } },
  cry: { dur: 1.0, make: (k, V) => { const f = V.f0 * k.r(1.5, 1.75), d = k.r(0.55, 0.7); k.formant({ dur: d, a: 0.03, rel: 0.18, contour: [[0, f * 0.85], [0.1, f * 1.08], [d * 0.7, f * 1.12], [d, f * 0.8]], vowels: [[0, 'uh'], [0.08, 'a'], [d, 'o']], g: 0.95, fscale: V.fs, growl: V.growl * 0.8, rough: V.rough, breath: V.breath }); } },
};

const sounds = {};
for (const [ch, V] of Object.entries(VOICES)) {
  for (const [kind, K] of Object.entries(KINDS)) {
    sounds[`vo_${ch}_${kind}`] = S({ dur: K.dur, bus: 'voice', gain: kind === 'effort' ? 0.55 : 0.7, verb: kind === 'death' ? 0.3 : 0.15, v: 4, max: 2, jit: 0.04 }, (ctx, out, o) => K.make(kit(ctx, out, o), V));
  }
}
// Beast / boss roar: low saw + growl through an "ah→oh" throat, with a noisy rasp and a sub swell.
sounds.roar = S({ dur: 2.8, bus: 'voice', gain: 1, verb: 0.4, v: 2, max: 1 }, (ctx, out, o) => {
  const k = kit(ctx, out, o), f = k.r(62, 78), d = k.r(1.6, 2.1);
  k.formant({ dur: d, a: 0.15, rel: 0.5, contour: [[0, f * 0.8], [0.3, f * 1.25], [d * 0.7, f * 1.1], [d, f * 0.7]], vowels: [[0, 'uh'], [0.3, 'a'], [d, 'o']], g: 1, fscale: 0.7, growl: 0.8, rough: 1.2, breath: 0.4 });
  k.noise({ color: 'pink', a: 0.2, hold: d * 0.5, d: d * 0.4, g: 0.35, filter: { type: 'bandpass', f: 700, q: 1.5 } });
  k.tone({ type: 'sine', f: 42, fTo: 32, a: 0.3, d: d, g: 0.6 });
});

export default { id: 'voice', sounds };
