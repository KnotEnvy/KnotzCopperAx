// Core synthesized SFX (placeholder quality; the audio specialist layers these up).
// Each sound: (ctx, out, opts) schedules nodes starting at ctx.currentTime into `out`.
function noiseBuffer(ctx, seconds = 0.5) {
  if (!ctx._kcaNoise) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx._kcaNoise = b;
  }
  return ctx._kcaNoise;
}

function noise(ctx, out, { t = 0, dur = 0.2, type = 'bandpass', f0 = 1200, f1 = 400, q = 1, gain = 0.8, attack = 0.005 }) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  const g = ctx.createGain();
  const now = ctx.currentTime + t;
  f.frequency.setValueAtTime(f0, now); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(gain, now + attack); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  s.connect(f); f.connect(g); g.connect(out);
  s.start(now, Math.random() * 0.4); s.stop(now + dur + 0.05);
}

function tone(ctx, out, { t = 0, dur = 0.2, type = 'sine', f0 = 120, f1 = 50, gain = 0.8, attack = 0.003 }) {
  const o = ctx.createOscillator(); o.type = type;
  const g = ctx.createGain();
  const now = ctx.currentTime + t;
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(gain, now + attack); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g); g.connect(out);
  o.start(now); o.stop(now + dur + 0.05);
}

export default {
  id: 'core',
  sounds: {
    swing(ctx, out, { pitch = 1 }) { noise(ctx, out, { dur: 0.16, type: 'bandpass', f0: 2600 * pitch, f1: 500 * pitch, q: 1.4, gain: 0.5, attack: 0.03 }); },
    hit_light(ctx, out, { pitch = 1 }) {
      tone(ctx, out, { dur: 0.12, f0: 180 * pitch, f1: 60, gain: 0.9 });
      noise(ctx, out, { dur: 0.08, type: 'highpass', f0: 3000, f1: 1800, gain: 0.5 });
      noise(ctx, out, { dur: 0.14, type: 'lowpass', f0: 1400, f1: 300, gain: 0.6 });
    },
    hit_heavy(ctx, out, { pitch = 1 }) {
      tone(ctx, out, { dur: 0.3, f0: 140 * pitch, f1: 38, gain: 1.0 });
      tone(ctx, out, { dur: 0.18, type: 'triangle', f0: 420 * pitch, f1: 90, gain: 0.35 });
      noise(ctx, out, { dur: 0.25, type: 'lowpass', f0: 2400, f1: 200, gain: 0.8 });
      noise(ctx, out, { t: 0.01, dur: 0.1, type: 'highpass', f0: 4200, f1: 2500, gain: 0.35 });
    },
    thud(ctx, out) { tone(ctx, out, { dur: 0.22, f0: 90, f1: 35, gain: 0.8 }); noise(ctx, out, { dur: 0.2, type: 'lowpass', f0: 600, f1: 120, gain: 0.5 }); },
    pickup_pot(ctx, out) { for (let i = 0; i < 3; i++) tone(ctx, out, { t: i * 0.06, dur: 0.25, type: 'triangle', f0: 880 * Math.pow(1.26, i), f1: 880 * Math.pow(1.26, i), gain: 0.25 }); },
    pickup_food(ctx, out) { tone(ctx, out, { dur: 0.15, type: 'square', f0: 330, f1: 520, gain: 0.18 }); tone(ctx, out, { t: 0.1, dur: 0.2, type: 'square', f0: 520, f1: 660, gain: 0.15 }); },
    magic_rise(ctx, out) { noise(ctx, out, { dur: 1.2, type: 'bandpass', f0: 200, f1: 3000, q: 3, gain: 0.35, attack: 0.6 }); tone(ctx, out, { dur: 1.4, type: 'sawtooth', f0: 60, f1: 180, gain: 0.12, attack: 0.5 }); },
    ui_move(ctx, out) { tone(ctx, out, { dur: 0.06, type: 'triangle', f0: 660, f1: 660, gain: 0.2 }); },
    ui_confirm(ctx, out) { tone(ctx, out, { dur: 0.12, type: 'triangle', f0: 520, f1: 1040, gain: 0.25 }); },
  },
};
