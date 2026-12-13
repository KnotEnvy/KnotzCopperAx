// film/trailer-v1 — stage-side film hooks (installed by film.js only with &film=1). Contract: capture/RIG.md.
//
//   H13 film.light(name, value, rampTicks = 0, opts) / film.lights()       stage 5 named light groups
//         'relicShaft'  the gold shaft over the altar + its point light + the relic's two glow cards + the analytic relic
//                       light on the floor/throne (S5.s5Relic). 0 = the Ax is a dark shape. Multiplier, default 1.
//         'relicRunes'  the relic's own emission ('#ff9a3a' x 0.55, dim) revealed along its length: value = how far the
//                       lit region has run (0..1); opts.dir 'down' (default: from the top of the hanging Ax, its haft
//                       and pommel spike, down to the head) or 'up' (head first); opts.gain scales it (default 1;
//                       4-10 reads as molten), opts.soft = edge width in m (default 0.18). Options stick until changed.
//         'witchfire'   every brazier (flames, glow cards, heat haze, the analytic pools and the two green point
//                       lights); 'witchfire/3' or opts.index = one brazier, which then overrides the group value (setting
//                       'witchfire' again clears the singles). Multiplier, default 1.
//       Ramps run on simulation ticks (frozen during hitstop, slowed by the step); value applies from the next render.
//   H16 film.ending('camp', opts) → Promise           the ending's own camp vignette (ending.js B2) with no captions or fade
//   E3  film.ending('restore', { startTick, driftTicks, cam, … }) → Promise   ending.js part A (the Ax restored) on the
//       stepped clock; probe events 'film:relicDrift', 'film:relicArrive', 'film:victory'
//       E2  opts.sleep 'all': the three heroes asleep on the camp's bedrolls in the camp's own campSleep state; a thief's
//           'ai:steal' wakes only the robbed hero through the game's getup (opts.wake 'robbed' | 'all' | 'none').
//           opts.logo (url or prop opts) loads the title lockup as prop 'logo'. film.thief(opts) spawns a camp thief.
//   H11 film.prop({ id, url, pos, rot, scale, visible, shadows }) → Promise<{ id, box }>   GLB into the env group
//       film.propSet(id, { pos, rot, scale, visible }) · film.propHeat(id, heat | { logo, line, strike, radius }, opts)
//       film.fx(kind, pos, opts)                      the game's own VFX: 'embers' | 'hitspark' | 'sparks' | any effect id
//   H12 film.cast({ heroes, spots }) → Promise<ids>  scripted heroes (the ending's spawnHeroes)
//       film.walkTo(actor, x, z, opts) · film.pose(actor, clip, fade)   (levels/stages/bonus/camp.js)
//   H15 film.launch(actor, { to, apex, ticks, clip, then, after })   scripted ballistic arc (the kicked thief → the logo)
//   E4  film.matte(mode | null) / &matte=   logo matte pass (logo | lockup | line | letters | rgb)
import * as THREE from 'three';
import { HERO_IDS } from '../core/config.js';
import { createHero } from '../characters/spawnHero.js';
import { installScriptStates, pose, walkTo, CAMP_RUN } from '../levels/stages/bonus/camp.js';
import { CAMP } from '../levels/stages/bonus/env.js';
import { S5, updateFires } from '../levels/stages/stage5/shading.js';
import { prepareLogo, setLogoHeat, heatLight } from './kca_logo_heat.js';
import { reportError } from '../core/log.js';
import { FILM } from './flags.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function installStageFx(game, film) {
  const simT = () => game.tick + (game.alpha || 0);

  // ======================================================================================== H13 stage 5 light groups
  const ramps = new Map(); // key → { from, to, t0, ticks }
  const cur = (key, def = 1) => {
    const r = ramps.get(key); if (!r) return def;
    const u = r.ticks > 0 ? clamp01((simT() - r.t0) / r.ticks) : 1;
    return r.from + (r.to - r.from) * u;
  };
  let S = null; // stage-5 handles, found once per env
  const C_RELIC = new THREE.Color('#ffaa48'), C_GREEN = new THREE.Color('#48ff84');
  const find5 = () => {
    const env = game.levels && game.levels.env;
    const hall = env && env.hall;
    if (!hall || !hall.fires || !hall.relic) return null;
    if (S && S.env === env) return S;
    const relic = hall.relic, root = relic.parent || game.scene;
    const s = { env, hall, relic, root, shaft: null, relicLight: null, green: [], inst: [], relicGlows: [], runeMats: null, set: new WeakMap() };
    root.traverse((o) => {
      if (o.isMesh && o.material && o.material.isShaderMaterial && o.material.uniforms && o.material.uniforms.s5Time && o.geometry && o.geometry.type === 'CylinderGeometry') s.shaft = o;
      if (o.isPointLight) { if (o.color.equals(C_RELIC)) s.relicLight = o; else if (o.color.equals(C_GREEN)) s.green.push(o); }
    });
    // the hall's fire kit (flames / glow cards / heat haze are instanced): map each instance to its brazier or the relic
    const kits = []; root.traverse((o) => { if (o.name === 'fireKit') kits.push(o); });
    const m = new THREE.Matrix4(), p = new THREE.Vector3();
    const rp = relic.position;
    for (const kit of kits) for (const im of kit.children) {
      if (!im.isInstancedMesh) continue;
      const attr = im.geometry.getAttribute(im.name === 'fireGlow' ? 'iG' : 'iSeed');
      if (!attr || !['flames', 'fireGlow', 'fireHeat'].includes(im.name)) continue;
      const glow = im.name === 'fireGlow';
      const map = [];
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m); p.setFromMatrixPosition(m);
        let owner = -2;
        hall.fires.forEach((T, k) => { if (Math.abs(p.x - T.x) < 0.3 && Math.abs(p.z - T.z) < 0.3 && p.y > 0.3 && p.y < 4.5) owner = k; });
        if (owner < 0 && Math.abs(p.x - rp.x) < 0.3 && Math.abs(p.z - rp.z) < 0.6 && Math.abs(p.y - rp.y) < 0.8) owner = -1;
        if (owner === -2) continue;
        const a = attr.array;
        map.push({ i, owner, base: glow ? [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]] : [a[i * 4 + 1]] });
      }
      if (map.length) s.inst.push({ im, attr, glow, map, last: null });
    }
    S = s;
    return s;
  };
  // an intensity the game rewrites every tick (lights, uniforms): scale the game's value, never our own
  const scaled = (obj, key, k) => {
    const st = S.set.get(obj) || {}; const v = obj[key];
    if (st.v === undefined || v !== st.v) st.base = v;  // the game wrote a fresh value since our last write
    obj[key] = st.base * k; st.v = obj[key]; S.set.set(obj, st);
  };
  const patchShaft = (s) => {
    const mat = s.shaft && s.shaft.material;
    if (!mat || mat.uniforms.uFilmK) return;
    mat.uniforms.uFilmK = { value: 1 };
    mat.fragmentShader = mat.fragmentShader.replace('uniform float s5Time;', 'uniform float s5Time; uniform float uFilmK;').replace('* a * 0.22, 1.0)', '* a * 0.22 * uFilmK, 1.0)');
    mat.needsUpdate = true;
  };
  const patchRunes = (s) => {
    if (s.runeMats) return;
    s.runeMats = [];
    const u = { uRuneFront: { value: 1e4 }, uRuneSoft: { value: 0.18 }, uRuneGain: { value: 1 }, uRuneDir: { value: 1 } };
    s.runeU = u;
    s.relic.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!mat.emissive || s.runeMats.includes(mat)) continue;
        const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
        mat.onBeforeCompile = (sh, r) => {
          if (prev) prev.call(mat, sh, r);
          Object.assign(sh.uniforms, u);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFilmWY;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvFilmWY = (modelMatrix * vec4(transformed, 1.0)).y;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFilmWY;\nuniform float uRuneFront, uRuneSoft, uRuneGain, uRuneDir;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uRuneGain * smoothstep(-uRuneSoft, uRuneSoft, uRuneDir * (vFilmWY - uRuneFront));');
        };
        mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) : '') + '|filmRunes';
        mat.needsUpdate = true;
        s.runeMats.push(mat);
      }
    });
    s.runeBox = new THREE.Box3();
  };
  const LIGHTS = ['relicShaft', 'relicRunes', 'witchfire'];
  film.light = (name, value, rampTicks = 0, opts = {}) => {
    const s = find5();
    if (!s) return { ok: false, why: 'film.light: stage 5 env not loaded (H13 is stage 5 only)' };
    let key = String(name), idx = opts.index;
    const mm = /^witchfire[/[](\d+)\]?$/.exec(key); if (mm) idx = Number(mm[1]);
    if (key.startsWith('witchfire')) key = idx !== undefined && idx !== null ? `witchfire/${idx}` : 'witchfire';
    if (!LIGHTS.includes(key) && !key.startsWith('witchfire/')) return { ok: false, why: `unknown light '${name}' (${LIGHTS.join(', ')}, witchfire/<i>)` };
    if (key === 'relicShaft') patchShaft(s);
    if (key === 'relicRunes') {
      patchRunes(s);
      if (opts.gain !== undefined) s.runeU.uRuneGain.value = opts.gain;
      if (opts.soft !== undefined) s.runeU.uRuneSoft.value = opts.soft;
      if (opts.dir !== undefined) s.runeU.uRuneDir.value = opts.dir === 'up' ? -1 : 1;
    }
    if (key === 'witchfire') for (const k of [...ramps.keys()]) if (k.startsWith('witchfire/')) ramps.delete(k); // the group overrides singles
    ramps.set(key, { from: cur(key, 1), to: Number(value), t0: simT(), ticks: Math.max(0, rampTicks | 0) });
    return { ok: true, key, from: ramps.get(key).from, to: Number(value), ticks: rampTicks | 0, fires: s.hall.fires.length };
  };
  film.lights = () => {
    const s = find5();
    return s ? { stage5: true, fires: s.hall.fires.length, values: Object.fromEntries([...ramps.keys()].map((k) => [k, +cur(k).toFixed(4)])), shaft: !!s.shaft, relicLight: !!s.relicLight, green: s.green.length, instances: s.inst.map((x) => [x.im.name, x.map.length]) } : { stage5: false };
  };
  const applyLights = () => {
    if (!ramps.size) return;
    const s = find5(); if (!s) return;
    const shaftK = cur('relicShaft', 1), all = cur('witchfire', 1);
    const fireK = s.hall.fires.map((_, k) => (ramps.has(`witchfire/${k}`) ? cur(`witchfire/${k}`, 1) : all)); // a single brazier overrides the group
    // shaft, relic light, analytic relic light
    if (s.shaft && s.shaft.material.uniforms.uFilmK) { s.shaft.material.uniforms.uFilmK.value = shaftK; s.shaft.visible = shaftK > 1e-4; }
    if (s.relicLight) scaled(s.relicLight, 'intensity', shaftK);
    if (S5.s5Relic && S5.s5Relic.value) scaled(S5.s5Relic.value, 'w', shaftK);
    // runes: the lit region grows from the blade tip (top) down to the haft
    if (s.runeMats && ramps.has('relicRunes')) {
      s.runeBox.setFromObject(s.relic);
      const v = clamp01(cur('relicRunes', 1)), soft = s.runeU.uRuneSoft.value, hi = s.runeBox.max.y + soft, lo = s.runeBox.min.y - soft;
      s.runeU.uRuneFront.value = s.runeU.uRuneDir.value > 0 ? hi + (lo - hi) * v : lo + (hi - lo) * v;
    }
    // braziers: the analytic pools (T.on) re-evaluated now, the instanced flames / glows / haze, the green lights
    s.hall.fires.forEach((T, k) => { T.on = fireK[k]; });
    try { const f = game.cameraRig && game.cameraRig.focus; updateFires(s.hall.fires, S5.s5Time.value, f ? f.x : 0); } catch (e) { /* visual only */ }
    for (const L of s.green) {
      const k = s.hall.fires.findIndex((T) => Math.abs(T.x - L.position.x) < 0.01 && Math.abs(T.z + 0.8 - L.position.z) < 0.01);
      scaled(L, 'intensity', k >= 0 ? fireK[k] : all);
    }
    for (const g of s.inst) {
      const a = g.attr.array; let dirty = false;
      for (const e of g.map) {
        const k = e.owner === -1 ? shaftK : fireK[e.owner];
        if (g.glow) { for (let c = 0; c < 3; c++) { const v = e.base[c] * k; if (a[e.i * 4 + c] !== v) { a[e.i * 4 + c] = v; dirty = true; } } }
        else { const v = e.base[0] * k; if (a[e.i * 4 + 1] !== v) { a[e.i * 4 + 1] = v; dirty = true; } }
      }
      if (dirty) g.attr.needsUpdate = true;
    }
  };

  // ======================================================================================== H11 props + heat + fx
  const props = new Map(); // id → { root, heat, light, url }
  const _v = new THREE.Vector3();
  const place = (o, { pos, rot, scale, visible } = {}) => {
    if (pos) o.position.set(pos[0], pos[1], pos[2]);
    if (rot) o.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    if (scale !== undefined) { if (Array.isArray(scale)) o.scale.set(scale[0], scale[1], scale[2]); else o.scale.setScalar(scale); }
    if (visible !== undefined) o.visible = !!visible;
    o.updateMatrixWorld(true);
  };
  film.prop = (o) => {
    const id = o.id || 'prop';
    const url = o.url || o.glb || (id === 'logo' ? '/film/kca_logo.glb' : null);
    if (!url) return Promise.reject(new Error('film.prop: url'));
    const loader = game.assets && game.assets.loader;
    const p = (async () => {
      const gl = await loader.loadAsync(url);
      const root = gl.scene; root.name = `filmProp_${id}`;
      if (o.shadows) root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      place(root, { pos: o.pos || [0, 0, 0], rot: o.rot, scale: o.scale ?? 1, visible: o.visible ?? true });
      const parent = (game.renderer && game.renderer.envGroup) || game.scene;
      if (props.has(id)) { const old = props.get(id); old.root.removeFromParent(); if (old.light) old.light.removeFromParent(); }
      parent.add(root);
      // the heat light exists from the start (intensity 0), so no program recompiles when the logo first heats up
      const light = new THREE.PointLight(0xffffff, 0, 0, 2); parent.add(light);
      const rec = { root, url, heat: null, light, lightOffset: o.lightOffset || [0, 0, 1.5] };
      props.set(id, rec);
      light.position.copy(root.localToWorld(_v.set(...rec.lightOffset)));
      const box = new THREE.Box3().setFromObject(root);
      return { id, url, box: [box.min.toArray().map((v) => +v.toFixed(3)), box.max.toArray().map((v) => +v.toFixed(3))] };
    })();
    return game.track ? game.track(p) : p;
  };
  film.propSet = (id, o) => {
    const r = props.get(id); if (!r) return false;
    place(r.root, o);
    if (r.light) r.light.position.copy(r.root.localToWorld(_v.set(...r.lightOffset)));
    return true;
  };
  /** heat: number (whole logo) or { logo, line, strike:[x,y,z] (GLB space), radius }; opts.light=false: no point light. */
  film.propHeat = (id, heat, opts = {}) => {
    const r = props.get(id); if (!r) return false;
    if (!r.heat) r.heat = prepareLogo(r.root, THREE, { spread: opts.spread ?? true });
    const h = typeof heat === 'number' ? { logo: heat } : (heat || {});
    setLogoHeat(r.heat, h);
    if (r.light) {
      const k = Math.max(h.logo || 0, (h.line || 0) * 0.6);
      if (opts.light === false || k <= 0) r.light.intensity = 0;
      else { const L = heatLight(k); r.light.color.setRGB(L.color[0], L.color[1], L.color[2]); r.light.intensity = L.intensity * (opts.lightGain ?? 1); }
    }
    return true;
  };
  film.propInfo = () => [...props.entries()].map(([id, r]) => ({ id, url: r.url, visible: r.root.visible, pos: r.root.position.toArray(), heat: !!r.heat }));
  const FX = { embers: 'fx_embers', hitspark: 'hit_spark', sparks: 'hit_spark', shockwave: 'fx_shockwave', smoke: 'fx_smoke', flame: 'fx_flame' };
  /** The game's own effects at a point: film.fx('embers', [x,y,z], { count, radius, rise }), film.fx('hitspark', p, { level, dir }). */
  film.fx = (kind, pos, opts = {}) => {
    const v = game.vfx; if (!v || !v.spawn) return false;
    const P = { x: pos[0], y: pos[1], z: pos[2] };
    const id = FX[kind] || kind;
    const o = id === 'hit_spark' ? { point: P, pos: P, dir: 1, level: kind === 'sparks' ? 'light' : 'heavy', damage: 10, ...opts } : { pos: P, point: P, ...opts };
    v.spawn(id, o);
    return true;
  };

  // ======================================================================================== H12 cast / walkTo / pose
  const actorOf = (q) => {
    if (q && typeof q === 'object' && q.pos) return q;
    const A = game.world.actors;
    if (q === 'p1' || q === 'p2') return A.find((a) => a.kind === 'hero' && a.playerIndex === (q === 'p1' ? 0 : 1)) || null;
    return A.find((a) => a.id === q) || null;
  };
  film.cast = async ({ heroes = HERO_IDS, spots = [] } = {}) => {
    const out = [];
    for (let i = 0; i < heroes.length && i < spots.length; i++) {
      const s = spots[i];
      try {
        const pr = createHero(game, heroes[i], { x: s.x, z: s.z, playerIndex: s.player ?? Math.min(i, 1), facing: s.facing || 1 });
        const h = await (game.track ? game.track(pr) : pr);
        h.boundsMode = 'none'; h.godMode = true; h.hurtable = false;
        game.world.add(h);
        installScriptStates(h);
        if (s.pots !== undefined && h.addPots) h.addPots((s.pots | 0) - (h.pots || 0));
        if (s.sleep) h.fsm.go('campSleep'); // E2: the camp's own sleep (down_loop held at its lying end; getup on _campWake)
        else pose(h, s.clip || 'idle', 0.01);
        out.push(h.id);
      } catch (e) { reportError('film.cast', e); }
    }
    return out;
  };
  film.walkTo = (q, x, z, opts = {}) => { const a = actorOf(q); if (!a) return false; if (a.brain !== undefined && opts.brain !== true) a.brain = null; a.boundsMode = 'none'; walkTo(a, x, z, opts); return true; };
  film.pose = (q, clip, fade = 0.25) => { const a = actorOf(q); if (!a) return false; pose(a, clip, fade); return true; };

  /** E2: a camp thief (the camp script's spawnThief): film.thief({ x, z, side, steal, sack, tier, camp, markSide, facing })
   *  → Promise<id>. camp: true (default) = the camp panic-run loops (CAMP_RUN); steal n = sneak to the hero with the most
   *  pots and pinch them ('ai:steal'). Spawn it in stage() (async; the enemy assets load). */
  film.thief = async (o = {}) => {
    const E = await import('../enemies/spawnEnemy.js');
    const side = o.side ?? (Math.sign(o.x ?? -1) || -1);
    const pr = E.spawnEnemy(game, 'thief', { x: o.x ?? side * 9, z: o.z ?? 0.4, facing: o.facing ?? -side, tier: o.tier || 'blue',
      steal: o.steal ?? 2, sack: o.sack ?? 1, camp: o.camp === false ? undefined : (o.camp && typeof o.camp === 'object' ? o.camp : CAMP_RUN), markSide: o.markSide });
    const e = await (game.track ? game.track(pr) : pr);
    return e ? e.id : null;
  };

  // ======================================================================================== H15 scripted launch
  /** film.launch(actor, { to:[x,y,z], apex (m above the higher end), ticks, clip, spin (turns), then: 'hold'|'hide'|'drop', after:[vx,vy,vz] }) */
  film.launch = (q, o = {}) => {
    const a = actorOf(q); if (!a || !o.to) return false;
    const from = [a.pos.x, a.pos.y, a.pos.z], to = o.to, ticks = Math.max(1, o.ticks || 60);
    const top = Math.max(from[1], to[1]) + (o.apex ?? 2);
    // one parabola (constant 'gravity') through y0 at u=0, its apex `top` at u=us and y1 at u=1: y = top - K (u - us)^2
    const y0 = from[1], y1 = to[1];
    const s0 = Math.sqrt(Math.max(1e-6, top - y0)), s1 = Math.sqrt(Math.max(1e-6, top - y1));
    const us = s0 / (s0 + s1), K = (top - y0) / (us * us);
    const arc = (u) => [from[0] + (to[0] - from[0]) * u, top - K * (u - us) * (u - us), from[2] + (to[2] - from[2]) * u];
    installScriptStates(a);
    const t0 = game.tick;
    a.fsm.define({
      filmLaunch: {
        enter(x) { x.skipPhysics = true; x.boundsMode = 'none'; x.solid = false; x.hurtable = false; x.brain = null; x.grounded = false; x.play(o.clip || 'knockdown', { restart: true, fade: 0.05, fallback: ['knockdown', 'hit_high', 'idle'] }); },
        update(x) {
          const u = Math.min(1, (game.tick - t0 + 1) / ticks); // first scripted tick = 1/ticks; arrives on tick `ticks`
          const p = arc(u); x.pos.set(p[0], p[1], p[2]);
          if (o.spin && x.body) x.body.rotation.x = u * o.spin * Math.PI * 2;
          if (u >= 1) {
            if (o.then === 'hide') { x.view.visible = false; return undefined; }
            if (o.then === 'drop') { x.skipPhysics = false; x.gravityScale = 1; const v = o.after || [0, 0, 0]; x.vel.set(v[0], v[1], v[2]); return 'filmFall'; }
          }
          return undefined;
        },
        exit(x) { if (x.body) x.body.rotation.x = 0; },
      },
      filmFall: {
        update(x) { if (x.landedThisTick || x.grounded) { x.solid = true; x.play('down_loop', { fade: 0.1, fallback: ['knockdown', 'idle'] }); return 'campSleep'; } return undefined; },
      },
    });
    a.fsm.go('filmLaunch');
    return { ok: true, id: a.id, from, to, ticks, apexAt: +us.toFixed(3) };
  };

  // ======================================================================================== H16 the ending's camp vignette
  /** Park the flow in an inert 'film' state and load a stage without its script (ending.js clearScene). */
  const parkAndLoad = async (stageId) => {
    const g = game, cam = g.cameraRig;
    // park the flow in an inert state (title/attract/stage logic stops; the title screen hides through its own exit)
    if (g.flow) { if (!g.flow.states.film) g.flow.define({ film: { enter() {}, update() {} } }); await g.flow.go('film'); }
    if (g.ui && g.ui.hideAll) try { g.ui.hideAll(); } catch (e) { /* */ }
    if (g.bots) g.bots.dispose();
    g.world.clear();
    if (g.vfx) g.vfx.clear();
    if (g.ai && g.ai.reset) g.ai.reset();
    const p = g.levels.load(stageId, { script: false });
    await (g.track ? g.track(p) : p);
    if (cam) { cam.manual = true; cam.clearDrama(); cam.clearLock(); cam.trauma = 0; }
    if (g.ui && g.ui.hud) g.ui.hud.show(false);
    return g.levels.env || {};
  };

  film.ending = async (which = 'camp', opts = {}) => {
    if (which === 'restore') return restoreEnding(opts);
    if (which !== 'camp') throw new Error(`film.ending: 'camp' (B2) or 'restore' (A), not '${which}'`);
    const g = game;
    await parkAndLoad('bonus');
    // B2: two by the fire, one asleep, the restored Ax standing watch with its own warm light
    // E2 sleep 'all': all three on the camp's bedrolls (the camp's setupHeroes placement), asleep; Gorrim is player 1
    // and holds the pots (the thief's mark), the other two are player 2 and stay asleep (campSleep ignores input)
    const heroes = opts.heroes || HERO_IDS;
    const sleepAll = opts.sleep === 'all';
    const P1 = opts.player1 || 'gorrim';
    const BED = { gorrim: 0, brann: 1, seraphine: 2, ...(opts.beds || {}) }; // v2's thief take: p1 Gorrim on bed 0, p2 Brann bed 1
    const bedSpots = heroes.map((id, k) => { const b = CAMP.beds[BED[id] ?? k] || CAMP.beds[0];
      return { x: b.x + (b.facing > 0 ? 0.25 : -0.25), z: b.z, facing: b.facing, sleep: true, player: id === P1 ? 0 : 1, pots: id === P1 ? (opts.pots ?? 3) : 0 }; });
    const spots = opts.spots ? opts.spots.map((s) => (sleepAll ? { sleep: true, ...s } : s)) : sleepAll ? bedSpots
      : [{ x: -1.7, z: 0.35, facing: 1 }, { x: 1.8, z: 0.4, facing: -1 }, { x: 2.8, z: 0.6, facing: -1, clip: 'down_loop' }];
    const ids = await film.cast({ heroes, spots });
    const byHero = Object.fromEntries(heroes.map((h, i) => [h, ids[i] ?? null]));
    if (sleepAll && opts.wake !== 'none') {
      // the camp script's rule (camp.js ai:steal → wake after 26 ticks), narrowed to the robbed hero unless wake 'all'
      const delay = opts.wakeDelay ?? 26;
      game.bus.on('ai:steal', (ev) => {
        if (!ev || !ev.hero || game.flow.state !== 'film') return;
        const who = opts.wake === 'all' ? game.world.query({ kind: 'hero' }) : [ev.hero];
        game.after(delay, () => { for (const h of who) if (h.fsm && h.fsm.is('campSleep')) h._campWake = true; });
      });
    }
    let ax = null;
    try {
      const res = await g.assets.instance('weapon_copperax');
      if (res && res.root && res.source !== 'placeholder') {
        ax = res.root; ax.position.set(-1.25, 0.28, -2.1); ax.rotation.set(0, 0.5, -0.12); ax.scale.setScalar(1.3); g.renderer.envGroup.add(ax);
        const l = new THREE.PointLight('#ffb45a', 5, 5, 2); l.position.set(-1.25, 1.2, -1.6); g.renderer.envGroup.add(l);
        const t0 = g.time;
        g.addSystem({ name: 'film-camp-ax', order: 86, update() { l.intensity = 5 + Math.sin((g.time - t0) * 2) * 1.2; } });
      }
    } catch (e) { reportError('film.ending.ax', e); }
    // the vignette's own first camera (ending.js shot(): from [0.4, 3.0, 11.5] looking at [0, 1.2, -1], fov 32)
    if (opts.cam !== false) film.cam({ pos: [0.4, 3.0, 11.5], look: [0, 1.2, -1], fov: 32, focus: [0, 0, 0] });
    // E2: the title lockup as prop 'logo' (url string, or prop opts; default placement = the v2 end-card anchor)
    let logo = null;
    if (opts.logo) {
      const L = typeof opts.logo === 'string' ? { url: opts.logo } : opts.logo;
      logo = await film.prop({ id: 'logo', pos: [0, 25.5, -28.9], rot: [0.45, 0.21, 0], scale: 1.13, shadows: false, ...L });
      if (L.heat !== false) film.propHeat('logo', 0);
    }
    return { heroes: ids, byHero, ax: !!ax, logo, env: g.levels.info ? g.levels.info() : null };
  };

  // ======================================================================================== E3 the ending's restore (part A)
  // ending.js part A on the stepped clock, without its captions, captives, fade, bars or camera shake: the stage-5 hall
  // with no boss, the witchfire out and the gold shaft on; the three heroes at the ending's spots; the Copper Ax drifts
  // from its altar to [52, 2.9, 1.0] over driftTicks (eased, driven by tick + alpha: smooth in slow motion), the gold
  // light ramps with it, the ending's burst() fires on the arrival tick (fxRng), victory poses start there, staggered.
  const R = { on: false };
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const restoreEnding = async (opts = {}) => {
    const g = game;
    const env = await parkAndLoad('stage5');
    const hall = env.hall || {}, relic = hall.relic || (env.arena && env.arena.relic) || null;
    if (!relic) throw new Error('film.ending(restore): stage 5 hall / relic not found');
    // (1) the boss is gone (no script, no boss) and the witchfire is out; (2) the gold shaft on
    film.light('witchfire', opts.witchfire ?? 0, opts.witchfireTicks ?? 0);
    film.light('relicShaft', opts.shaft ?? 1, 0);
    // no captives: the queen and consort (and their chains) are hidden unless opts.captives === true
    if (opts.captives !== true) {
      for (const c of hall.captives || []) if (c.pivot) c.pivot.visible = false;
      relic.parent.traverse((o) => { if (o.isInstancedMesh && o.geometry && o.geometry.type === 'TorusGeometry') o.visible = false; });
    }
    // (3) the heroes at the ending's spots (ending.js spawnHeroes order: brann, seraphine, gorrim)
    const heroes = opts.heroes || HERO_IDS;
    const spots = opts.spots || [{ x: 49.9, z: 0.7, facing: 1 }, { x: 52, z: 1.2, facing: 1 }, { x: 54.1, z: 0.7, facing: -1 }];
    const ids = await film.cast({ heroes, spots });
    const byHero = Object.fromEntries(heroes.map((h, i) => [h, ids[i] ?? null]));
    // the gold light exists from setup (intensity 0): no program recompiles when it ramps
    const gold = new THREE.PointLight('#ffb55a', 0, 16, 1.8); gold.position.set(relic.position.x, relic.position.y, relic.position.z + 0.8);
    ((g.renderer && g.renderer.envGroup) || g.scene).add(gold);
    // the relic's own light and glow cards follow it (they sit at the altar in the hall)
    const s5 = find5();
    const glows = [];
    if (s5) for (const e of s5.inst) for (const it of e.map) if (it.owner === -1) { const m = new THREE.Matrix4(); e.im.getMatrixAt(it.i, m); glows.push({ im: e.im, i: it.i, m }); }
    const relicLight0 = s5 && s5.relicLight ? s5.relicLight.position.clone() : null;
    const T = Math.max(1, opts.driftTicks ?? 192);
    const start = g.tick + Math.max(0, opts.startTick ?? 60);
    Object.assign(R, { on: true, relic, gold, glows, relicLight0, start, T, p0: null, r0: 0, home: null, arrived: false, ids, byHero,
      p1: new THREE.Vector3(...(opts.to || [52, 2.9, 1.0])), burstK: opts.burst ?? 1.4, stagger: opts.stagger ?? 6, s5 });
    if (opts.cam !== false) film.cam(opts.cam && opts.cam.pos ? opts.cam : { pos: [52, 4.6, 17], look: [52, 3.2, -3], fov: 34, focus: [52, 0, 0] });
    return { heroes: ids, byHero, startTick: start, arriveTick: start + T, driftTicks: T, from: relic.position.toArray().map((v) => +v.toFixed(3)), to: R.p1.toArray() };
  };
  /** ending.js burst(): gold ring + glow + sparks (seeded: fxRng instead of Math.random). */
  const restoreBurst = (x, y, z, big) => {
    const v = game.vfx, r = game.fxRng; if (!v) return;
    try {
      if (v.shape) { v.shape.emit({ shape: 'ring', pos: [x, y, z], size: [2.2 * big, 2.2 * big], life: 0.9, color: ['#fff0c0', '#ff9a30'], intensity: 4, grow: [0.3, 2.2] }); v.shape.emit({ shape: 'glow', pos: [x, y, z], size: [2.4 * big, 2.4 * big], life: 0.7, color: ['#fff6d8', '#ffb050'], intensity: 3 }); }
      if (v.add) for (let i = 0; i < 26 * big; i++) { const a = r.next() * Math.PI * 2, sp = 1.5 + r.next() * 3; v.add.emit({ pos: [x, y, z], vel: [Math.cos(a) * sp, r.next() * 3 + 0.5, Math.sin(a) * sp * 0.5], life: 0.8 + r.next() * 0.6, size: [0.08, 0.01], color: ['#fff0b0', '#ff8a30'], intensity: 5, drag: 0.6, gravity: -2 }); }
    } catch (e) { reportError('film.restore.burst', e); }
  };
  game.addSystem({
    name: 'film-restore', order: 88, freezable: false,
    update() {
      if (!R.on) return;
      const g = game;
      if (!R.p0 && g.tick >= R.start) { R.p0 = R.relic.position.clone(); R.r0 = R.relic.rotation.y; R.home = R.p0.clone(); g.bus.emit('film:relicDrift', { from: R.p0, ticks: R.T }); }
      if (R.p0 && !R.arrived && g.tick - R.start >= R.T) {
        R.arrived = true;
        const p = R.p1;
        restoreBurst(p.x, p.y, p.z, R.burstK);
        if (g.audio && g.audio.play) g.audio.play('magic_fire', { volume: 0.6 });
        g.bus.emit('film:relicArrive', { pos: p, tick: g.tick });
        R.ids.forEach((id, i) => g.after(i * R.stagger, () => {
          const h = g.world.actors.find((a) => a.id === id);
          if (h) { pose(h, 'victory', 0.2); g.bus.emit('film:victory', { actor: h, i }); }
        }));
      }
    },
    render() {
      if (!R.on || !R.p0) return;
      const g = game, t = (g.tick + (g.alpha || 0) - R.start), u = Math.min(1, Math.max(0, t / R.T)), k = easeIO(u), ts = t / 60;
      const rel = R.relic;
      rel.position.lerpVectors(R.p0, R.p1, k); rel.position.y += Math.sin(ts * 2.2) * 0.06 * k;
      rel.rotation.y = R.r0 + ts * 0.5 + (R.T / 60) * (2.0 * k - 0.8 * k * k); // spins up as it tears loose, settles as it lands
      R.gold.position.set(rel.position.x, rel.position.y, rel.position.z + 0.8);
      R.gold.intensity = 6 + 34 * k * (0.9 + 0.1 * Math.sin(ts * 9));
      if (S5.s5Relic && S5.s5Relic.value) { S5.s5Relic.value.x = rel.position.x; S5.s5Relic.value.y = rel.position.y; S5.s5Relic.value.z = rel.position.z + 0.6; }
      const dx = rel.position.x - R.home.x, dy = rel.position.y - R.home.y, dz = rel.position.z - R.home.z;
      if (R.s5 && R.s5.relicLight && R.relicLight0) R.s5.relicLight.position.set(R.relicLight0.x + dx, R.relicLight0.y + dy, R.relicLight0.z + dz);
      const m = new THREE.Matrix4(), seen = new Set();
      for (const gl of R.glows) { m.copy(gl.m); m.elements[12] += dx; m.elements[13] += dy; m.elements[14] += dz; gl.im.setMatrixAt(gl.i, m); seen.add(gl.im); }
      for (const im of seen) im.instanceMatrix.needsUpdate = true;
    },
  });

  // ======================================================================================== E4 logo matte pass
  // The frame is drawn straight to the canvas (no post chain, bloom, AgX or grade; sRGB output): meshes of the logo prop
  // flat white (per mode), every other opaque mesh flat black with its depth (a body in front of the letters cuts the
  // matte), the sky hidden, background black. Transparent effects keep their own shader and draw order but blend as a
  // darkening: additive ones multiply what is behind them by (1 - their colour), alpha-blended ones by (1 - alpha), so
  // a spark or ember crossing the letters is a hole as bright as the spark. Opaque points/lines/sprites are hidden.
  // Modes: logo (the whole prop) · lockup (all but the line beneath) · line (the line beneath only) · letters (the glyph
  // metals: copper_*, gold_*, knot_*, bronze_side) · rgb (R = lockup, G = line, B = letters, in one pass).
  const MATTE = { mode: FILM.matte };
  const matteMat = new Map();
  const flat = (r, g, b) => { const k = `${r}${g}${b}`; if (!matteMat.has(k)) matteMat.set(k, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: false })); return matteMat.get(k); };
  const LETTERS = /^(copper_|gold_|knot_|bronze_side)/;
  const matteColor = (mode, m) => {
    const line = !!(m.userData && m.userData.group === 'line'), letter = LETTERS.test(m.name || '');
    if (mode === 'rgb') return flat(line ? 0 : 1, line ? 1 : 0, letter ? 1 : 0);
    const on = mode === 'logo' || (mode === 'lockup' && !line) || (mode === 'line' && line) || (mode === 'letters' && letter);
    return on ? flat(1, 1, 1) : flat(0, 0, 0);
  };
  film.matte = (m) => { MATTE.mode = m || null; return MATTE.mode; };
  const _cc = new THREE.Color();
  const matteRender = () => {
    if (!MATTE.mode) return false;
    const Rr = game.renderer, W = Rr && Rr.webgl, scene = Rr && Rr.scene, cam = Rr && Rr.camera;
    if (!W || !scene || !cam) return false;
    const logo = props.get('logo'), logoRoot = logo && logo.root;
    const inLogo = new Set(); if (logoRoot) logoRoot.traverse((o) => inLogo.add(o));
    const swapped = [], hidden = [], blends = [], blendSeen = new Set();
    scene.traverseVisible((o) => {
      if (!o.material) return;
      if (o.userData && o.userData.farPlane) { hidden.push(o); return; }                       // the sky dome
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (inLogo.has(o)) { swapped.push([o, o.material]); o.material = Array.isArray(o.material) ? mats.map((m) => matteColor(MATTE.mode, m)) : matteColor(MATTE.mode, mats[0]); return; }
      const m0 = mats[0];
      const fx = m0.transparent || (m0.blending !== THREE.NormalBlending && m0.blending !== THREE.NoBlending);
      if (fx) {
        for (const m of mats) {
          if (blendSeen.has(m)) continue; blendSeen.add(m);
          blends.push([m, m.blending, m.blendEquation, m.blendSrc, m.blendDst, m.blendSrcAlpha, m.blendDstAlpha]);
          const add = m.blending === THREE.AdditiveBlending || (m.blending === THREE.CustomBlending && m.blendDst === THREE.OneFactor);
          m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor;
          m.blendDst = add ? THREE.OneMinusSrcColorFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
        }
        return;
      }
      if (!o.isMesh) { hidden.push(o); return; }                                                  // opaque points / lines / sprites
      if (m0.colorWrite === false) return;                                                       // depth-only proxies keep their depth
      swapped.push([o, o.material]); o.material = Array.isArray(o.material) ? mats.map(() => flat(0, 0, 0)) : flat(0, 0, 0);
    });
    for (const o of hidden) o.visible = false;
    const bg = scene.background; scene.background = null;
    W.getClearColor(_cc); const ca = W.getClearAlpha(); W.setClearColor(0x000000, 1);
    const tm = W.toneMapping; W.toneMapping = THREE.NoToneMapping;
    try { W.setRenderTarget(null); W.render(scene, cam); }
    finally {
      W.toneMapping = tm; W.setClearColor(_cc, ca); scene.background = bg;
      for (const o of hidden) o.visible = true;
      for (const [o, m] of swapped) o.material = m;
      for (const [m, b, e, s1, d1, s2, d2] of blends) { m.blending = b; m.blendEquation = e; m.blendSrc = s1; m.blendDst = d1; m.blendSrcAlpha = s2; m.blendDstAlpha = d2; }
    }
    return true;
  };
  if (game.renderer) game.renderer.filmRender = matteRender;

  // ======================================================================================== E5 the lit phoenix
  // Two warm PointLights (#ffb060, range 40 m, inverse-square) created HERE at boot with intensity 0 (so no lit program ever recompiles
  // mid-take), driven by Phoenix Sun through FILM.phoenixLights: during the form/dive they ride the bird's body(age)
  // (one at the body, one 2.5 m under it and 3 m toward the audience, so the flagstones and the rain catch it) and ramp
  // with its growth; at the sun they jump to the corona and flash, then fade over 1.1 s. Driven by vfx emitters (the
  // bird's own render clock); flicker is a fixed sum of sines (no random draws at all).
  if (FILM.phoenix === 'lit') {
    const L = [0, 1].map((i) => { const l = new THREE.PointLight('#ffb060', 0, 40, 2); l.name = `filmPhoenixLight${i}`; l.castShadow = false; game.scene.add(l); return l; });
    const G = () => FILM.phoenixGain;
    const flick = (t) => 0.9 + 0.06 * Math.sin(t * 23.1) + 0.04 * Math.sin(t * 37.7 + 1.3);
    FILM.phoenixLights = {
      lights: L,
      form(vfx, body, FORM, DIVE) {
        vfx.emitter(FORM + DIVE, (u, dt, age) => {
          const p = body(age), grow = Math.min(1, age / 0.45), dive = age > FORM ? Math.min(1, (age - FORM) / DIVE) : 0;
          L[0].position.set(p.x, p.y, p.z + 0.3); L[1].position.set(p.x, p.y - 2.5, p.z + 3.0);
          const I = 160 * G() * grow * grow * (1 + 0.5 * dive) * flick(age);
          L[0].intensity = I; L[1].intensity = I * 0.55;
        });
      },
      sun(vfx, x, gy) {
        L[0].position.set(x, gy + 2.4, -0.3); L[1].position.set(x, gy + 1.2, 2.2);
        vfx.emitter(1.1, (u, dt, age) => {
          const k = age < 0.06 ? 1.3 : 1.3 * Math.pow(1 - u, 2);
          L[0].intensity = 110 * G() * k * flick(age); L[1].intensity = 45 * G() * k * flick(age);
          if (u >= 1) { L[0].intensity = 0; L[1].intensity = 0; }
        });
      },
    };
  }

  game.addSystem({ name: 'film-stagefx', order: 89, freezable: false, render() { try { applyLights(); } catch (e) { reportError('film.light', e); } } });
}
