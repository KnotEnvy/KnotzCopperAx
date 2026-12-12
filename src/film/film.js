// film/trailer-v1 — the capture-only film API, window.__KCA.film (installed by main.js only with &film=1).
// Contract for the capture rig and the operators: /home/knotz2/code/KCA_promo/trailer-v1/capture/RIG.md.
//
//   film.cam({ pos:[x,y,z], look:[x,y,z], fov, roll, near, focus:[x,y,z] }) | film.cam(null)     H1 director camera
//   film.shadowFrustum([l, r, t, b] | null, { mapSize })                                         H1 sun shadow box
//   film.hud(mask | '0' | 'card' | 'hud,join' …)                                                H2 clean feed (CSS visibility)
//   film.hitstop(scale)                                                                          H5
//   film.grab.arm(url) / film.grab.disarm() / await film.grab.flush(frameNo)                      H6 canvas readback
//   film.audioLog({ clear = true })                                                              H7 cue log since last call
//   film.probe({ bones = true })                                                                 H9 per-frame truth
//   film.reseed(n)                                                                               H4 restart Math.random
//   film.light(name, value, rampTicks) / film.lights()                                           H13 (film/stagefx.js)
//   film.ending('camp', opts)                                                                    H16 (film/stagefx.js)
//   film.prop({...}) / film.propHeat(id, v) / film.fx(kind, pos, opts)                           H11 (film/stagefx.js)
//   film.cast({...}) / film.walkTo(actor, x, z, opts) / film.launch(actor, {...})                H12 / H15 (film/stagefx.js)
//   film.info()                                                                                  flags + state
import * as THREE from 'three';
import { FILM } from './flags.js';
import { reportError } from '../core/log.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
const v3 = (v) => [r3(v.x), r3(v.y), r3(v.z)];

export async function installFilm(game) {
  FILM.game = game;
  const api = window.__KCA;
  const rig = game.cameraRig;
  const film = {};

  // ------------------------------------------------------------------------------------------ H1 director camera
  film.cam = (o) => {
    if (!rig) return false;
    if (!o) { rig.clearFilmCam(); return null; }
    rig.filmCam = { pos: [...o.pos], look: [...o.look], fov: o.fov, roll: o.roll || 0, near: o.near, focus: o.focus ? [...o.focus] : null };
    return true;
  };
  let shadow0 = null;
  film.shadowFrustum = (fr, o = {}) => {
    const L = game.renderer && game.renderer.lighting; const sun = L && L.sun;
    if (!sun) return false;
    const c = sun.shadow.camera;
    if (!shadow0) shadow0 = { f: [c.left, c.right, c.top, c.bottom], map: sun.shadow.mapSize.x };
    const f = fr || shadow0.f;
    [c.left, c.right, c.top, c.bottom] = f; c.updateProjectionMatrix();
    const want = o.mapSize || (fr ? null : shadow0.map);
    if (want && want !== sun.shadow.mapSize.x) { sun.shadow.mapSize.set(want, want); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    sun.shadow.needsUpdate = true;
    if (!fr) shadow0 = null;
    return { frustum: [c.left, c.right, c.top, c.bottom], mapSize: sun.shadow.mapSize.x };
  };

  // ------------------------------------------------------------------------------------------ H2 HUD mask
  const style = document.createElement('style'); style.id = 'kca-film-hud'; document.head.appendChild(style);
  const PARENTS = { hud: '.kca-ui .kca-hud-layer', screen: '.kca-ui .kca-screen-layer', fx: '.kca-ui .kca-fx-layer' };
  const CHILDREN = { join: ['hud', '.kca-ui .kca-join'], bosshp: ['hud', '.kca-ui .kca-bosshp'], card: ['fx', '.kca-ui .kca-boss'], stagecard: ['fx', '.kca-ui .kca-card'], go: ['fx', '.kca-ui .kca-go'], toast: ['fx', '.kca-ui .kca-toast'] };
  const OTHERS = { label: '.kca-showcase-label', hdload: '#kca-hdload' };
  const rule = (sel, vis) => `${sel}, ${sel} * { visibility: ${vis ? 'visible' : 'hidden'} !important; }\n`;
  let mask = { ...FILM.hud };
  const applyHud = () => {
    const m = { ...mask };
    if (FILM.bosscard !== null && FILM.bosscard !== undefined && mask._card === undefined) m.card = FILM.bosscard;
    let css = '';
    for (const [k, sel] of Object.entries(PARENTS)) if (!m[k]) css += rule(sel, false);
    for (const [k, [par, sel]] of Object.entries(CHILDREN)) { if (!m[k]) css += rule(sel, false); else if (!m[par]) css += rule(sel, true); }
    for (const [k, sel] of Object.entries(OTHERS)) if (!m[k]) css += rule(sel, false);
    style.textContent = css;
    return m;
  };
  film.hud = (o) => {
    if (typeof o === 'string' || typeof o === 'number') {
      const v = String(o), all = v === '1' || v === 'all';
      const keys = Object.keys(FILM.hud);
      const list = v === '0' || v === 'none' ? [] : v.split(',').map((s) => s.trim());
      mask = Object.fromEntries(keys.map((k) => [k, all || list.includes(k)]));
      if (!all && list.includes('card')) mask._card = true;
    } else if (o && typeof o === 'object') { mask = { ...mask, ...o }; if ('card' in o) mask._card = true; }
    return applyHud();
  };
  applyHud();

  // ------------------------------------------------------------------------------------------ H5 hitstop
  film.hitstop = (s) => { FILM.hitstopScale = Math.max(0, Number(s) || 0); return FILM.hitstopScale; };

  // ------------------------------------------------------------------------------------------ H4 reseed
  film.reseed = (n) => { const S = window.__KCA_FILMSEED; return S ? S.reseed(n ?? S.seed) : null; };

  // ------------------------------------------------------------------------------------------ H7 audio log
  film.audioLog = ({ clear = true } = {}) => { const out = FILM.audio.slice(); if (clear) FILM.audio.length = 0; return out; };

  // ------------------------------------------------------------------------------------------ H9 probe
  // Bus events (all types, compact) since the last probe() call, stamped with the tick they were emitted in.
  const evLog = [];
  const SKIP = new Set(['footstep']);
  const sum = (p) => {
    if (!p || typeof p !== 'object') return p;
    const o = {};
    for (const k in p) {
      const v = p[k];
      if (v && typeof v === 'object' && 'id' in v && 'kind' in v) o[k] = `${v.kind}:${v.typeId || ''}#${v.id}`;
      else if (typeof v === 'number') o[k] = r3(v);
      else if (typeof v === 'string' || typeof v === 'boolean') o[k] = v;
      else if (v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number') o[k] = [r3(v.x), r3(v.y || 0), r3(v.z)];
    }
    return o;
  };
  game.bus.on('*', (type, payload) => {
    if (SKIP.has(type)) return;
    evLog.push({ type, tick: game.tick, frozen: game.frozenTicks || 0, ...sum(payload) });
    if (evLog.length > 4000) evLog.splice(0, 1000);
  });
  const tipCache = new WeakMap();
  const tipNode = (w) => {
    if (!w) return null;
    if (tipCache.has(w)) return tipCache.get(w);
    const n = w.getObjectByName('bit_edge') || w.getObjectByName('blade_tip') || w.getObjectByName('head_tip') || null;
    tipCache.set(w, n);
    return n;
  };
  const _v = new THREE.Vector3();
  const project = (x, y, z) => {
    const cam = game.camera, R = game.renderer;
    _v.set(x, y, z).project(cam);
    const W = R ? R.width : innerWidth, H = R ? R.height : innerHeight;
    return [Math.round((_v.x * 0.5 + 0.5) * W * 10) / 10, Math.round((-_v.y * 0.5 + 0.5) * H * 10) / 10, _v.z < 1 ? 1 : 0];
  };
  film.project = (p) => project(p[0], p[1], p[2]);
  film.probe = ({ bones = true, events = true } = {}) => {
    const cam = game.camera;
    if (cam) { cam.updateMatrixWorld(true); }
    const out = {
      tick: game.tick, frozen: game.frozenTicks || 0, time: r3(game.time), real: r3(game.realTime), timeScale: game.timeScale, freeze: game.freeze,
      flow: game.flow ? game.flow.state : null, phase: game.levels ? game.levels.phase : null,
      cam: cam ? { pos: v3(cam.position), quat: [r3(cam.quaternion.x), r3(cam.quaternion.y), r3(cam.quaternion.z), r3(cam.quaternion.w)], fov: r3(cam.fov), near: r3(cam.near), film: !!(rig && rig.filmCam) } : null,
      actors: [],
    };
    for (const a of game.world.actors) {
      if (a.removed) continue;
      // sim position (x, y above ground, gy ground height, z) and the RENDERED position r (the interpolated view: what
      // the frame shows in slow motion); the box, head and tip are measured on the rendered pose
      // (Actor.render's own lerp with the frame's alpha; drawn=false: added after the last render, not in the frame)
      const gy = a.groundY || 0, h = a.height || 1.8, r = a.radius || 0.35, al = game.alpha ?? 1;
      const pp = a.prevPos || a.pos;
      const x = pp.x + (a.pos.x - pp.x) * al, y = gy + pp.y + (a.pos.y - pp.y) * al, z = pp.z + (a.pos.z - pp.z) * al;
      const vp = a.view ? a.view.position : null;
      const drawn = !vp || Math.abs(vp.x - x) + Math.abs(vp.y - y) + Math.abs(vp.z - z) < 0.01;
      const e = { id: a.id, kind: a.kind, type: a.typeId, team: a.team, x: r3(a.pos.x), y: r3(a.pos.y), gy: r3(gy), z: r3(a.pos.z), r: [r3(x), r3(y), r3(z)], h: r3(h), f: a.facing,
        hp: Math.round((a.hp || 0) * 10) / 10, alive: a.alive !== false, vis: a.view ? a.view.visible !== false : true,
        st: a.fsm ? a.fsm.name : null, clip: a.animator ? a.animator.name : null, hs: a.hitstop || 0 };
      if (!drawn) e.drawn = false;
      if (a.playerIndex != null && a.kind === 'hero') e.player = a.playerIndex + 1;
      // projected screen box of the body cylinder (8 corners), px; on = any corner in front of the camera
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, front = 0;
      for (let i = 0; i < 8; i++) {
        const p = project(x + (i & 1 ? r : -r), y + (i & 2 ? h : 0), z + (i & 4 ? r : -r));
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); front |= p[2];
      }
      e.box = front ? [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)] : null;
      if (bones && a.model) {
        try {
          const hb = a.model.rigInfo && a.model.rigInfo.bones && a.model.rigInfo.bones.get('head');
          if (hb && hb.node) { hb.node.getWorldPosition(_v); e.head = v3(_v); e.headPx = project(_v.x, _v.y, _v.z).slice(0, 2); }
          const w = a.model.weapon; const tn = tipNode(w);
          const src = tn || (w && w.isObject3D ? w : null);
          if (src) { src.getWorldPosition(_v); e.tip = v3(_v); e.tipPx = project(_v.x, _v.y, _v.z).slice(0, 2); }
        } catch (err) { /* probe is best-effort per actor */ }
      }
      out.actors.push(e);
    }
    if (events) { out.events = evLog.splice(0); }
    return out;
  };

  // ------------------------------------------------------------------------------------------ H6 readback
  // Reads the canvas (WebGL default framebuffer, RGBA, bottom-up rows) in the same task as the draw (Game.renderFrame →
  // filmAfterRender), then flush() POSTs the bytes to the rig's local frame server. Canvas only = the DOM HUD is never in
  // it; use the rig's page mode for a shot that needs DOM (the boss card).
  const G = { url: null, armed: false, ready: false, buf: null, w: 0, h: 0, tick: -1, ms: 0 };
  game.filmAfterRender = () => {
    if (!G.armed) return;
    const R = game.renderer; const W = R && R.webgl; if (!W) return;
    const t0 = performance.now();
    const gl = W.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (!G.buf || G.buf.length !== w * h * 4) G.buf = new Uint8Array(w * h * 4);
    W.setRenderTarget(null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, G.buf);
    G.w = w; G.h = h; G.ready = true; G.tick = game.tick; G.ms = performance.now() - t0;
  };
  film.grab = {
    arm(url) { G.url = url; G.armed = true; G.ready = false; return true; },
    disarm() { G.armed = false; G.ready = false; return true; },
    /** POST the last read frame to `${url}/${frameNo}`; resolves { ok, w, h, readMs, postMs }. */
    async flush(frameNo) {
      if (!G.ready) return { ok: false, why: 'no frame read since the last flush' };
      const t0 = performance.now();
      const res = await fetch(`${G.url}/${frameNo}?w=${G.w}&h=${G.h}`, { method: 'POST', body: G.buf });
      G.ready = false;
      return { ok: res.ok, w: G.w, h: G.h, readMs: Math.round(G.ms * 10) / 10, postMs: Math.round((performance.now() - t0) * 10) / 10 };
    },
    /** Base64 of the last frame (fallback transport when no frame server is reachable). */
    base64() {
      if (!G.ready) return null;
      let s = ''; const b = G.buf, CH = 0x8000;
      for (let i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, i + CH));
      G.ready = false;
      return { w: G.w, h: G.h, data: btoa(s) };
    },
  };

  // ------------------------------------------------------------------------------------------ H3 DOM anims on the stepped clock
  // Every CSS animation / transition / WAAPI animation the UI starts is paused and driven by the render-frame dt (the
  // manual clock's step), like the UI's own clockAnims(). Animations UI.clockAnims already drives are left alone.
  const animT = new WeakMap();
  game.addSystem({
    name: 'film-anims', order: 91, freezable: false,
    render(alpha, frameDt) {
      let list;
      try { list = document.getAnimations(); } catch (e) { return; }
      const owned = game.ui && game.ui._anims;
      const dms = Math.max(0, frameDt) * 1000;
      for (const a of list) {
        if (owned && owned.has(a)) continue;
        let t = animT.get(a);
        if (t === undefined) { t = 0; try { a.pause(); } catch (e) { continue; } } else t += dms;
        animT.set(a, t);
        try {
          let end = Infinity;
          try { const ct = a.effect && a.effect.getComputedTiming(); if (ct && Number.isFinite(ct.endTime)) end = ct.endTime; } catch (e) { /* */ }
          a.currentTime = Math.min(t, end);
        } catch (e) { /* idle / cancelled */ }
      }
    },
  });

  // ------------------------------------------------------------------------------------------ stage-side hooks (H11-H16)
  try {
    const S = await import('./stagefx.js');
    S.installStageFx(game, film);
  } catch (e) { reportError('film.stagefx', e); }

  film.info = () => ({
    on: FILM.on, hud: applyHud(), cutin: FILM.cutin, hitstop: FILM.hitstopScale, audiolog: FILM.audiolog, rings: FILM.rings, ripple: FILM.ripple,
    keepClear: FILM.keepClear, seed: window.__KCA_FILMSEED ? { seed: window.__KCA_FILMSEED.seed, calls: window.__KCA_FILMSEED.calls } : null,
    cam: rig && rig.filmCam ? rig.filmCam : null, grab: { armed: G.armed, url: G.url, w: G.w, h: G.h },
    canvas: game.renderer ? { w: game.renderer.webgl.getContext().drawingBufferWidth, h: game.renderer.webgl.getContext().drawingBufferHeight } : null,
  });

  api.register('film', film);
  return null;
}
