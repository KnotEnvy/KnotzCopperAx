// LevelDirector (game.levels): loads a stage module, builds its environment, and runs its screen/wave script:
// camera lock per screen → waves of spawns → all dead → next wave → screen clear → "GO →" → walk right to
// the next screen → … → stage clear (EV.STAGE_CLEAR).
//
// Stage module (src/levels/stages/<id>.js, default export):
//   { id, name, subtitle, number, zBand: [zMin, zMax], extents: [xMin, xMax], lighting: {...Lighting preset},
//     playerStart: { x, z }, music?: 'cue', ambience?: {...},
//     build(ctx) → Promise<{ update?(dt, t), dispose?(), groundAt?(x,z) }>   ctx: { game, THREE, group, kit, rng, quality, stage, params }
//     screens: [ { x: [x0, x1], lock: true, trigger?: m, waves: [ { spawns: [SpawnDef], delay?: ticks } ], onEnter?(ctx), onClear?(ctx) } ],
//     autoClear?: seconds (stages without screens, e.g. the bonus camp, clear after this long), next?: 'bonus' }
//   SpawnDef: { type: 'marauder', side: 'right'|'left', x?: absolute, z: 0, delay: ticks, tier?, enter: true, hp?, opts? }
//             { mount: 'cluckhorn', ... } spawns a beast; { pickup: 'pot', x, z } drops an item.
import * as THREE from 'three';
import { registries } from '../core/registries.js';
import { EV } from '../core/EventBus.js';
import { reportError } from '../core/log.js';
import { safeImport } from '../core/safeImport.js';
import * as kit from './EnvKit.js';

// Enemies are imported lazily so a broken enemies/** file only breaks spawns, not stage environments.
let enemiesMod = null;
const enemies = async () => enemiesMod || (enemiesMod = await safeImport(() => import('../enemies/spawnEnemy.js'), 'enemies/spawnEnemy'));

export function stageModuleId(s) {
  const v = String(s ?? '1');
  return /^\d+$/.test(v) ? `stage${v}` : v;
}

export class LevelDirector {
  constructor(game) {
    this.game = game;
    this.name = 'level';
    this.order = 40;
    this.stage = null;
    this.env = null;
    this.phase = 'none';   // none | fight | go | clear | idle
    this.screenIndex = -1;
    this.waveIndex = -1;
    this.pendingSpawns = 0;
    this.waveActors = new Set();
    this.t = 0;
    this.scriptEnabled = true;
  }

  get screens() { return (this.stage && this.stage.screens) || []; }

  async load(stageId, { script = true } = {}) {
    const g = this.game;
    this.dispose();
    const id = stageModuleId(stageId);
    let mod = await registries.stages.load(id);
    if (!mod) { reportError('level', new Error(`stage '${id}' failed to load, using 'test'`)); mod = await registries.stages.load('test'); }
    if (!mod) throw new Error('no stage available');
    this.stage = mod;
    this.scriptEnabled = script;
    const [zMin, zMax] = mod.zBand || [-2.8, 2.8];
    g.world.band = { zMin, zMax };
    g.world.extents = { xMin: (mod.extents && mod.extents[0]) ?? -3, xMax: (mod.extents && mod.extents[1]) ?? (this.screens.length ? this.screens[this.screens.length - 1].x[1] : 40) };
    g.world.groundAt = () => 0;
    if (g.cameraRig) { g.cameraRig.zMid = (zMin + zMax) / 2; g.cameraRig.setLimits(g.world.extents.xMin, g.world.extents.xMax); g.cameraRig.clearLock(); }
    g.renderer.lighting.apply(mod.lighting || {});
    const ctx = { game: g, THREE, group: g.renderer.envGroup, kit, rng: g.rng.fork(), quality: g.quality, stage: mod, params: g.params };
    try { this.env = (await mod.build(ctx)) || {}; } catch (e) { reportError(`stage:${id}.build`, e); this.env = {}; }
    if (this.env.groundAt) g.world.groundAt = this.env.groundAt;
    // Preload every enemy type the script references so spawns are synchronous-ish and deterministic.
    const types = new Set();
    for (const s of this.screens) for (const w of s.waves || []) for (const sp of w.spawns || []) if (sp.type) types.add(sp.type);
    const E = await enemies();
    if (E) await Promise.all([...types].map((t) => E.preloadEnemy(g, t)));
    // Boss hooks (bosses agent, src/enemies/bosses/_hook.js): a boss screen gets one extra boss wave after its waves.
    this.bossKit = await safeImport(() => import('../enemies/bosses/_hook.js'), 'bosses/_hook');
    this.bossSpawned = new Set();
    this.phase = 'idle';
    return mod;
  }

  start(screen = 0) {
    if (!this.stage) return;
    this.game.bus.emit(EV.STAGE_START, { stageId: this.stage.id });
    if (this.scriptEnabled && !this.screens.length && this.stage.autoClear) {
      const stage = this.stage;
      this.game.after(this.game.ticks(stage.autoClear), () => { if (this.stage === stage && this.phase === 'idle') this.stageClear(); });
    }
    if (!this.scriptEnabled || !this.screens.length) { this.phase = 'idle'; return; }
    this.enterScreen(Math.min(screen, this.screens.length - 1));
  }

  enterScreen(i) {
    const g = this.game, s = this.screens[i];
    this.screenIndex = i;
    this.waveIndex = -1;
    if (g.ui) g.ui.go(false);
    if (s.lock !== false && g.cameraRig) g.cameraRig.setLock(s.x[0], s.x[1]);
    g.bus.emit(EV.SCREEN_LOCK, { index: i, xMin: s.x[0], xMax: s.x[1] });
    if (s.onEnter) try { s.onEnter({ game: g, director: this }); } catch (e) { reportError('screen.onEnter', e); }
    this.phase = 'fight';
    this.nextWave();
  }

  nextWave() {
    const s = this.screens[this.screenIndex];
    this.waveIndex++;
    const waves = s.waves || [];
    if (this.waveIndex >= waves.length) {
      const hook = this.bossKit && this.bossSpawned && !this.bossSpawned.has(this.screenIndex) && this.bossKit.resolveHook(this.game, this.stage, this.screenIndex);
      if (hook) {
        this.bossSpawned.add(this.screenIndex);
        this.waveActors.clear();
        this.pendingSpawns++;
        this.game.bus.emit(EV.WAVE_START, { screen: this.screenIndex, wave: this.waveIndex, boss: hook.id });
        this.game.track(this.bossKit.spawnBossWave(this.game, this, hook).finally(() => { this.pendingSpawns--; }));
        return;
      }
      this.screenClear(); return;
    }
    const w = waves[this.waveIndex];
    this.waveActors.clear();
    this.game.bus.emit(EV.WAVE_START, { screen: this.screenIndex, wave: this.waveIndex });
    const base = w.delay || 0;
    for (const sp of w.spawns || []) {
      this.pendingSpawns++;
      this.game.after(base + (sp.delay || 0), () => this.spawn(sp));
    }
    if (!(w.spawns || []).length) this.game.after(base + 1, () => this.nextWave());
  }

  async spawn(sp) {
    const g = this.game;
    try {
      const cam = g.cameraRig;
      const vis = cam ? cam.visibleRange(sp.z ?? 0) : { xMin: -8, xMax: 8 };
      const side = sp.side || 'right';
      const offX = side === 'left' ? vis.xMin - 1.6 : vis.xMax + 1.6;
      const z = sp.z ?? g.rng.range(g.world.band.zMin * 0.8, g.world.band.zMax * 0.8);
      if (sp.pickup) { g.spawnPickup && g.spawnPickup(sp.pickup, sp.x ?? (vis.xMin + vis.xMax) / 2, z, sp.opts); return; }
      if (sp.mount) { if (g.mounts) await g.mounts.spawn(sp.mount, { x: sp.x ?? offX, z, ...(sp.opts || {}) }); return; }
      const inX = side === 'left' ? vis.xMin + g.rng.range(1.5, 3.5) : vis.xMax - g.rng.range(1.5, 3.5);
      const enter = sp.enter !== false && sp.x === undefined;
      const x = sp.x ?? offX;
      const E = await enemies();
      if (!E) return;
      const p = E.spawnEnemy(g, sp.type, { x, z, facing: side === 'left' ? 1 : -1, tier: sp.tier, hp: sp.hp, enterFrom: enter ? { x: inX, z } : null, ...(sp.opts || {}) });
      g.track(p);
      const e = await p;
      if (e) { e.tags.add('wave'); this.waveActors.add(e); }
    } catch (e) { reportError('level.spawn', e); } finally { this.pendingSpawns--; }
  }

  screenClear() {
    const g = this.game, i = this.screenIndex, s = this.screens[i];
    g.bus.emit(EV.SCREEN_CLEAR, { index: i });
    if (s && s.onClear) try { s.onClear({ game: g, director: this }); } catch (e) { reportError('screen.onClear', e); }
    if (i >= this.screens.length - 1) { this.stageClear(); return; }
    const next = this.screens[i + 1];
    if (g.cameraRig) g.cameraRig.setLock(s.x[0], next.x[1]);
    this.phase = 'go';
    if (g.ui) g.ui.go(true);
    g.bus.emit(EV.GO, { index: i, dir: 1 });
  }

  stageClear() {
    this.phase = 'clear';
    if (this.game.ui) this.game.ui.go(false);
    this.game.bus.emit(EV.STAGE_CLEAR, { stageId: this.stage.id });
  }

  canAdvance() { return this.phase === 'go'; }

  update(dt) {
    this.t += dt;
    if (this.env && this.env.update) { try { this.env.update(dt, this.t); } catch (e) { reportError('stage.update', e); this.env.update = null; } }
    if (this.phase === 'fight') {
      if (this.pendingSpawns > 0) return;
      let alive = 0;
      for (const a of this.waveActors) if (a.alive && !a.removed) alive++;
      if (alive === 0) this.nextWave();
    } else if (this.phase === 'go') {
      const heroes = this.game.world.query({ kind: 'hero' });
      const next = this.screens[this.screenIndex + 1];
      if (next && heroes.some((h) => h.pos.x > next.x[0] + (next.trigger ?? 4))) this.enterScreen(this.screenIndex + 1);
    }
  }

  info() {
    return this.stage ? { id: this.stage.id, screen: this.screenIndex, wave: this.waveIndex, phase: this.phase, screens: this.screens.length } : null;
  }

  dispose() {
    if (this.env && this.env.dispose) { try { this.env.dispose(); } catch (e) { reportError('stage.dispose', e); } }
    this.env = null;
    this.stage = null;
    this.phase = 'none';
    this.waveActors.clear();
    this.pendingSpawns = 0;
    if (this.game.renderer) this.game.renderer.clearEnv();
  }
}
