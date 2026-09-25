// The heroic main-theme motif ("Copper Ax theme") and its variants, reused across every cue so the score has one identity.
// Home key D minor (Aeolian with a raised-7th A major dominant for the arcade "hero" lift).
import { mel } from './_seq.js';

// 4/4, 16 steps per bar. Statement (bars 1–4) + answer (5–8).
export const MOTIF_44 = mel(`
  D4:6 A4:2 G4:2 A4:2 C5:4
  D5:6 C5:2 Bb4:4 A4:4
  G4:6 A4:2 Bb4:4 A4:2 G4:2
  A4:12 -:4
  D4:6 A4:2 G4:2 A4:2 C5:4
  F5:6 E5:2 D5:4 C5:4
  Bb4:4 A4:4 G4:4 E4:4
  D4:12 -:4`);
export const PROG_44 = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', ['Gm', 'A'], 'Dm'];

// Same melody reshaped to 6/8 (12 steps per bar = six 8ths as 2-step units), in E minor for stage 2's mist.
export const MOTIF_68 = mel(`
  E4:4 B4:2 A4:2 B4:2 D5:2
  E5:6 D5:2 C5:4
  A4:6 B4:2 C5:2 B4:2
  B4:12
  E4:4 B4:2 A4:2 B4:2 D5:2
  G5:6 F#5:2 E5:4
  C5:4 B4:2 A4:4 F#4:2
  E4:12`);
export const PROG_68 = ['Em', 'C', 'Am', 'B', 'Em', 'G', ['Am', 'B'], 'Em'];

// Fragment (first bar) — used as brass calls, stingers and the camp lute's half-remembered tune.
export const HEAD_44 = mel('D4:6 A4:2 G4:2 A4:2 C5:4 D5:16');
