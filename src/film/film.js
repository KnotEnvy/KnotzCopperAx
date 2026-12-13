// film/trailer-v1 — the capture-only film API, window.__KCA.film (installed by main.js only with &film=1).
// Contract for the capture rig and the operators: /home/knotz2/code/KCA_promo/trailer-v1/capture/RIG.md.
//
//   film.cam({ pos:[x,y,z], look:[x,y,z], fov, roll, near, focus:[x,y,z] }) | film.cam(null)     H1 director camera
//   film.shadowFrustum([l, r, t, b] | null, { mapSize })                                         H1 sun shadow box
//   film.hud(mask | '0' | 'card' | 'hud,join' …)                                                H2 clean feed (CSS visibility)
//   film.hitstop(scale)                                                                          H5
//   await film.grab.arm(wsUrl) / await film.grab.flush(frameNo) / await film.grab.drain() / film.grab.disarm()   H6 readback
//   film.audioLog({ clear = true })                                                              H7 cue log since last call
//   film.probe({ bones = true })                                                                 H9 per-frame truth
//   film.reseed(n)                                                                               H4 restart Math.random
//   film.light(name, value, rampTicks) / film.lights()                                           H13 (film/stagefx.js)
//   film.ending('camp', opts)                                                                    H16 (film/stagefx.js)
//   film.prop({...}) / film.propHeat(id, v) / film.fx(kind, pos, opts)                           H11 (film/stagefx.js)
//   film.cast({...}) / film.walkTo(actor, x, z, opts) / film.launch(actor, {...})                H12 / H15 (film/stagefx.js)
//   film.sparkscale(k) / film.sparkguard('draw'|'game')                                          E1 hit-spark star size + frame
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

  // ------------------------------------------------------------------------------------------ E1 hit-spark star
  film.sparkscale = (k) => { if (k !== undefined) FILM.sparkscale = Math.max(0, Number(k) || 0); return FILM.sparkscale; };
  film.sparkguard = (m) => { if (m !== undefined) FILM.sparkguard = m === 'game' ? 'game' : 'draw'; return FILM.sparkguard; };
  // every star the frame drew (hit_spark's starProbe hook), reported in the next probe as `stars` (px in the star
  // frame's 1600x900 reference: multiply by canvas width / 1600)
  const starLog = [];
  if (game.vfx && !game.vfx.starProbe) {
    game.vfx.starProbe = (s) => {
      const len = (s.spikes || []).reduce((m, k) => Math.max(m, k.len || 0), 0);
      starLog.push({ tick: game.tick, kind: s.kind, moveId: s.moveId || null, centre: s.centre.map((v) => Math.round(v)), origin: s.origin, R: Math.round(s.R * 10) / 10,
        maxLen: len, spikes: (s.spikes || []).length, guards: (s.guards || []).length, draw: FILM.sparkguard === 'draw' && !!(rig && rig.filmCam), k: FILM.sparkscale });
      if (starLog.length > 200) starLog.splice(0, 100);
    };
  }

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
  /** The camera the last frame was drawn with (the director camera when one is set; the gameplay one otherwise). */
  const drawCam = () => (rig && rig.filmCam && rig.filmCamera) || game.camera;
  const project = (x, y, z) => {
    const cam = drawCam(), R = game.renderer;
    _v.set(x, y, z).project(cam);
    const W = R ? R.width : innerWidth, H = R ? R.height : innerHeight;
    return [Math.round((_v.x * 0.5 + 0.5) * W * 10) / 10, Math.round((-_v.y * 0.5 + 0.5) * H * 10) / 10, _v.z < 1 ? 1 : 0];
  };
  film.project = (p) => project(p[0], p[1], p[2]);
  film.probe = ({ bones = true, events = true } = {}) => {
    const cam = drawCam();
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
    if (events) { out.events = evLog.splice(0); if (starLog.length) out.stars = starLog.splice(0); }
    return out;
  };

  // ------------------------------------------------------------------------------------------ H6 readback
  // Reads the canvas (WebGL default framebuffer, RGBA, bottom-up rows) in the same task as the draw (Game.renderFrame →
  // filmAfterRender), then flush() sends it to the rig's local frame server as one binary WebSocket message: 16-byte
  // header (u32 'KCAF', frameNo, w, h) + the pixels. send() copies the bytes, so the next readPixels may reuse the
  // buffer; up to `inflight` frames are in transit before flush() waits for the server's 'ok <f>' acks (flow control).
  // Canvas only = the DOM HUD is never in it; use the rig's page mode for a shot that needs DOM (the boss card).
  // (fetch POST ran at ~10 MB/s in this Chrome: 845 ms per 1080p frame; the WebSocket path is ~10x faster.)
  const G = { url: null, armed: false, ready: false, frame: null, buf: null, w: 0, h: 0, tick: -1, ms: 0, ws: null, inflight: 0, max: 3, waiters: [], acked: -1, err: null };
  game.filmAfterRender = () => {
    try { if (G.armed) readFrame(); } finally { if (rig && rig.restoreGameCam) rig.restoreGameCam(); } // H1: sim sees the gameplay camera
  };
  const readFrame = () => {
    const R = game.renderer; const W = R && R.webgl; if (!W) return;
    const t0 = performance.now();
    const gl = W.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (!G.buf || G.w !== w || G.h !== h) { G.frame = new Uint8Array(16 + w * h * 4); G.buf = G.frame.subarray(16); }
    W.setRenderTarget(null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, G.buf);
    G.w = w; G.h = h; G.ready = true; G.tick = game.tick; G.ms = performance.now() - t0;
  };
  const wake = () => { while (G.waiters.length && G.inflight < G.max) G.waiters.shift()(); };
  film.grab = {
    /** url: ws://127.0.0.1:<port> (the rig's frame server). opts.inflight: frames in transit before flush waits. */
    arm(url, opts = {}) {
      G.url = url; G.armed = true; G.ready = false; G.inflight = 0; G.err = null; G.acked = -1; G.max = opts.inflight || 3;
      return new Promise((res, rej) => {
        const ws = new WebSocket(url); ws.binaryType = 'arraybuffer';
        ws.onopen = () => { G.ws = ws; res(true); };
        ws.onerror = () => { G.err = 'websocket error'; rej(new Error('film.grab: cannot open ' + url)); };
        ws.onclose = () => { G.ws = null; G.inflight = 0; wake(); };
        ws.onmessage = (e) => {
          const m = String(e.data);
          if (m.startsWith('err')) G.err = m;
          else G.acked = Math.max(G.acked, Number(m.slice(3)));
          G.inflight = Math.max(0, G.inflight - 1); wake();
        };
      });
    },
    disarm() { G.armed = false; G.ready = false; if (G.ws) { try { G.ws.close(); } catch (e) { /* */ } } G.ws = null; return true; },
    /** Send the last read frame as output frame `frameNo`; resolves { ok, w, h, readMs, sendMs, inflight } once sent. */
    async flush(frameNo) {
      if (G.err) return { ok: false, why: G.err };
      if (!G.ready) return { ok: false, why: 'no frame read since the last flush' };
      if (!G.ws) return { ok: false, why: 'not armed / socket closed' };
      const t0 = performance.now();
      while (G.inflight >= G.max) await new Promise((r) => G.waiters.push(r)); // eslint-disable-line no-await-in-loop
      const hdr = new Uint32Array(G.frame.buffer, 0, 4);
      hdr[0] = 0x4641434b; hdr[1] = frameNo; hdr[2] = G.w; hdr[3] = G.h;
      G.ws.send(G.frame); G.inflight++; G.ready = false;
      return { ok: true, w: G.w, h: G.h, readMs: Math.round(G.ms * 10) / 10, sendMs: Math.round((performance.now() - t0) * 10) / 10, inflight: G.inflight };
    },
    /** Wait until every sent frame is acknowledged; resolves { acked, err }. */
    async drain(timeoutMs = 60000) {
      const t0 = performance.now();
      while (G.inflight > 0 && G.ws && performance.now() - t0 < timeoutMs) await new Promise((r) => setTimeout(r, 20)); // eslint-disable-line no-await-in-loop
      return { acked: G.acked, inflight: G.inflight, err: G.err };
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
    keepClear: FILM.keepClear, sparkscale: FILM.sparkscale, sparkguard: FILM.sparkguard, seed: window.__KCA_FILMSEED ? { seed: window.__KCA_FILMSEED.seed, calls: window.__KCA_FILMSEED.calls } : null,
    cam: rig && rig.filmCam ? rig.filmCam : null, grab: { armed: G.armed, url: G.url, w: G.w, h: G.h },
    canvas: game.renderer ? { w: game.renderer.webgl.getContext().drawingBufferWidth, h: game.renderer.webgl.getContext().drawingBufferHeight } : null,
  });

  api.register('film', film);
  return null;
}
