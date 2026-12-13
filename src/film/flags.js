// film/trailer-v1 — the film build's flag namespace. Every hook in the game code reads FILM.on first; without &film=1
// in the URL FILM.on is false, nothing below changes any behaviour, and the build renders exactly what master does.
//
// URL flags (only read when &film=1):
//   &filmseed=N              H4  seeded Math.random (film/seed.js; imported first by main.js)
//   &hud=0|1|card|<list>     H2  clean feed. 0 = no DOM overlay at all; card = only the boss name card; a comma list of
//                                layers to KEEP: hud, join, bosshp, screen, card, stagecard, go, toast, fx, label, hdload
//   &bosscard=0|1            H14 boss name card hidden / shown, independent of &hud (default: follows &hud)
//   &cutin=0                 H14 magic cut-in panels off (the victim still gets the cut-in's hitstop, so the sim matches)
//   &hitstop=<scale>         H5  every hitstop request × scale (0 = none, 1 = shipped); runtime: __KCA.film.hitstop(s)
//   &audiolog=1              H7  every sound / music / vocal trigger logged with tick + game time (__KCA.film.audioLog())
//   &rings=0                 H8  boss telegraph ground rings (eruption rune ring + glow) hidden
//   &ripple=0                H8  the perfect-dodge floor ripple rings hidden (the slow-mo and motes stay)
//   &filmclear=1             H10 opt OUT of "boss defeat stays in gameplay" (default with film=1: no tally / transition)
//   &sparkscale=<k>          E1  hit-spark star (light / heavy / finisher), its contact core and flash ring × k in size
//                                (world size; 1 = shipped). Runtime: __KCA.film.sparkscale(k). Visual only (fxRng).
//   &sparkguard=game         E1  opt OUT of the draw-camera star frame (default with film=1 and a director camera: the
//                                star's bystander guard, screen angles and px scale use the camera the frame is drawn
//                                with). 'game' reproduces the v2 takes' stars exactly.
//   &matte=logo|lockup|line|letters|rgb  E4  matte pass: the logo prop flat white, everything else black, no post / bloom /
//                                tone curve; opaque bodies occlude by depth, transparent effects in front darken it.
//                                Runtime: __KCA.film.matte(mode | null). See film/stagefx.js filmMatte.
//   &phoenix=lit             E5  Phoenix Sun carries two warm point lights (created at boot, intensity 0) that follow the
//                                bird and flash at the sun; &phoenixgain=<k> scales them. Implies &emblemcam=draw.
//   &emblemcam=draw|game     E5  magic emblems (phoenix, sun, drake, pillars) face the director camera (draw) instead of
//                                the gameplay camera (game, shipped). Default: draw with &phoenix=lit, else game.
//   &softstars=0             E2  opt OUT of soft round sky stars (default with film=1: a ~2.5 px soft dot per star
//                                cell; the shipped sky fills the whole cell, which a long lens draws as a grey square)
import { params } from '../core/config.js';

const q = params.raw;
const on = params.bool('film');

function parseHud(v) {
  const all = { hud: true, join: true, bosshp: true, screen: true, card: true, stagecard: true, go: true, toast: true, fx: true, label: true, hdload: true };
  if (v === null || v === undefined || v === '' || v === '1' || v === 'all') return all;
  const none = Object.fromEntries(Object.keys(all).map((k) => [k, false]));
  if (v === '0' || v === 'none') return none;
  for (const k of String(v).split(',').map((s) => s.trim()).filter(Boolean)) if (k in none) none[k] = true;
  return none;
}

const num = (k, d) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);

export const FILM = {
  on,
  hud: parseHud(on ? q.get('hud') : null),
  bosscard: on && q.has('bosscard') ? q.get('bosscard') !== '0' : null,
  cutin: !(on && q.get('cutin') === '0'),
  hitstopScale: on ? num('hitstop', 1) : 1,
  audiolog: on && q.get('audiolog') === '1',
  rings: !(on && q.get('rings') === '0'),
  ripple: !(on && q.get('ripple') === '0'),
  keepClear: on && q.get('filmclear') !== '1',
  sparkscale: on ? Math.max(0, num('sparkscale', 1)) : 1,
  softstars: on && q.get('softstars') !== '0',
  matte: on && q.get('matte') ? q.get('matte') : null,
  phoenix: on && q.get('phoenix') === 'lit' ? 'lit' : null,
  phoenixGain: on ? num('phoenixgain', 1) : 1,
  emblemDraw: on && (q.get('emblemcam') === 'draw' || (q.get('phoenix') === 'lit' && q.get('emblemcam') !== 'game')),
  sparkguard: on ? (q.get('sparkguard') === 'game' ? 'game' : 'draw') : 'game',
  /** H7: cue log (cleared by __KCA.film.audioLog({ clear: true })). */
  audio: [],
  game: null,
};

/** H5: a hitstop request scaled by the film's hitstop scale (identity without &film=1). */
export function filmHitstop(ticks) {
  if (!FILM.on || FILM.hitstopScale === 1) return ticks;
  return Math.max(0, Math.round((ticks || 0) * FILM.hitstopScale));
}

/** H7: log one audio trigger. kind: 'sfx' | 'vocal' | 'music' | 'musicState'. */
export function filmAudio(kind, id, opts, actor) {
  if (!FILM.audiolog) return;
  const g = FILM.game;
  const e = { kind, id, tick: g ? g.tick : null, frozen: g ? (g.frozenTicks || 0) : null, time: g ? +g.time.toFixed(4) : null, real: g ? +g.realTime.toFixed(4) : null };
  if (opts && typeof opts === 'object') {
    const o = {};
    for (const k of ['volume', 'pitch', 'pan', 'bus', 'delay', 'tier', 'verb', 'transpose', 'fade', 'fadeIn', 'restart', 'chance', 'cool']) if (opts[k] !== undefined) o[k] = typeof opts[k] === 'number' ? +opts[k].toFixed(4) : opts[k];
    e.opts = o;
  } else if (opts !== undefined) e.value = opts;
  // the actor: given (vocal), or the one AudioEngine.panFor() was asked about in this same tick (sfx with a pan)
  const a = actor || (FILM._panActor && FILM._panKey === tickKey(g) ? FILM._panActor : null);
  if (a && a.pos) { e.actor = { id: a.id, type: a.typeId, kind: a.kind, x: +a.pos.x.toFixed(3), y: +a.pos.y.toFixed(3), z: +a.pos.z.toFixed(3) }; }
  FILM.audio.push(e);
  if (FILM.audio.length > 20000) FILM.audio.splice(0, 5000);
}

/** H7: tick key (sim tick + frozen ticks) used to tie a pan lookup to the play() that follows it. */
export function tickKey(g = FILM.game) { return g ? g.tick * 100000 + (g.frozenTicks || 0) : 0; }
/** H7: called by AudioEngine.panFor. */
export function filmPanActor(actor) { FILM._panActor = actor; FILM._panKey = tickKey(); }
