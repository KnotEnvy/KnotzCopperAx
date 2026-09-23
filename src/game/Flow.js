// Flow (game.flow): the arcade state machine (DESIGN §7)
//   boot → title ⇄ attract (AI demo after idle) → select → stage(1) → bonus → stage(2) → … → stage(5) → ending
//   → highscore → title,   plus gameover (all players out) and duel.
// Each state is { enter(flow, data), exit?(flow), update?(flow, dt) }. Extend/replace states with
// flow.define({ name: {...} }) — the UI agent owns the screens they show, the ending/highscore agent replaces those.
import { EV } from '../core/EventBus.js';
import { registries } from '../core/registries.js';
import { HERO_IDS } from '../core/config.js';
import { startStage, resetStage } from './StageRunner.js';
import { reportError } from '../core/log.js';

/** Arcade order: action stages with a Thieves' Night camp after stages 1–4 (DESIGN §10). */
export const ARCADE_SEQUENCE = ['1', 'bonus', '2', 'bonus', '3', 'bonus', '4', 'bonus', '5'];
/** Seconds of title-screen idle before the attract demo starts, and how long the demo runs. */
export const ATTRACT_IDLE = 25;
export const ATTRACT_LENGTH = 45;

const norm = (s) => String(s).replace(/^stage/, '');

export class Flow {
  constructor(game) {
    this.game = game;
    this.name = 'flow';
    this.order = 55;
    this.state = 'boot';
    this.data = null;
    this.seqIndex = 0;
    this.picks = [];
    this.stateTime = 0;
    this.states = defaultStates();
    this.scope = game.bus.scope();
    this.scope.on(EV.STAGE_CLEAR, () => this.onStageClear());
    this.scope.on(EV.GAME_OVER, () => this.go('gameover'));
  }

  define(states) { Object.assign(this.states, states); }

  /** Switch state (async enter; resolves when entered). */
  async go(name, data = null) {
    const prev = this.state;
    const s = this.states[name];
    if (!s) { reportError('flow', new Error(`unknown flow state '${name}'`)); return; }
    try { if (this.states[prev] && this.states[prev].exit) this.states[prev].exit(this, name); } catch (e) { reportError(`flow:${prev}.exit`, e); }
    this.state = name;
    this.data = data;
    this.stateTime = 0;
    this.game.bus.emit(EV.FLOW_STATE, { from: prev, to: name, data });
    // Tracked so __KCA.advance() (manual clock) waits for async stage loads before stepping.
    const p = (async () => { try { await (s.enter && s.enter(this, data)); } catch (e) { reportError(`flow:${name}.enter`, e); } })();
    await this.game.track(p);
  }

  /** Stage cleared → next entry of the arcade sequence (direct ?mode=stage URLs continue from their stage). */
  onStageClear() {
    if (this.state !== 'stage') return;
    const g = this.game;
    g.after(150, () => {
      if (this.state !== 'stage') return;
      if (this.seqIndex < 0) return; // stage not part of the arcade run (test / duel): stay
      this.seqIndex++;
      if (this.seqIndex >= ARCADE_SEQUENCE.length) this.go('ending');
      else this.go('stage', { stage: ARCADE_SEQUENCE[this.seqIndex], players: this.picks });
    });
  }

  update(dt) {
    this.stateTime += dt;
    const s = this.states[this.state];
    if (s && s.update) s.update(this, dt);
  }

  dispose() { this.scope.dispose(); }
}

/** Title backdrop: stage-1 environment with a slow wide camera drift. */
async function backdrop(g) {
  await g.levels.load('stage1', { script: false });
  g.cameraRig.manual = false;
  g.cameraRig.follow([]);
  g.cameraRig.focus.set(8, 0, 0);
  g.cameraRig.drama({ distance: 24, height: 7.5, fov: 30, lookHeight: 3.2, in: 0.001, hold: null });
  g.cameraRig.snap();
}

function defaultStates() {
  return {
    boot: { enter() {} },
    title: {
      async enter(flow) {
        const g = flow.game;
        resetStage(g);
        g.session.reset();
        await backdrop(g);
        await g.ui.show('title', { onSelect: (mode, player) => flow.go(mode === 'duel' ? 'duel' : mode === 'options' ? 'title' : 'select', { player }) });
      },
      update(flow, dt) {
        const g = flow.game, r = g.cameraRig;
        r.focus.x += dt * 0.6; r.prevFocus.x = r.focus.x;
        if (g.input.players.some((p) => ['start', 'light', 'jump', 'up', 'down'].some((a) => p.pressed(a)))) flow.stateTime = 0;
        if (flow.stateTime > ATTRACT_IDLE && !g.params.capture) flow.go('attract');
      },
      exit(flow) { flow.game.ui.hide('title'); flow.game.cameraRig.clearDrama(); },
    },
    /** Attract mode: AI demo play (two bots) until START or timeout. */
    attract: {
      async enter(flow) {
        const g = flow.game;
        g.session.reset();
        g.session.autoContinue = true;
        // Demo heroes start with a magic stock so the attract loop shows spells too (the full DESIGN §3 moveset).
        const players = [{ player: 0, heroId: 'brann', bot: true, magic: 3 }, { player: 1, heroId: 'gorrim', bot: true, magic: 2 }];
        for (const p of players) g.session.join(p.player, p.heroId, { bot: true });
        await startStage(g, { stage: '1', players, card: false });
        g.ui.toast('DEMO PLAY — PRESS START', ATTRACT_LENGTH);
      },
      update(flow) {
        const g = flow.game;
        if (flow.stateTime > ATTRACT_LENGTH || g.input.players.some((p) => p.pressed('start'))) flow.go('title');
      },
      exit(flow) { flow.game.session.autoContinue = false; },
    },
    select: {
      async enter(flow) {
        const g = flow.game;
        const heroes = (await Promise.all(HERO_IDS.map((id) => registries.heroes.load(id)))).filter(Boolean);
        await g.ui.show('select', {
          heroes,
          onConfirm: (picks) => {
            flow.picks = picks.map((p) => ({ player: p.player, heroId: p.heroId, bot: false }));
            g.session.reset();
            for (const p of flow.picks) g.session.join(p.player, p.heroId);
            flow.seqIndex = 0;
            flow.go('stage', { stage: ARCADE_SEQUENCE[0], players: flow.picks });
          },
        });
      },
      exit(flow) { flow.game.ui.hide('select'); },
    },
    stage: {
      async enter(flow, data) {
        const g = flow.game;
        flow.picks = data.players;
        if (data.direct) flow.seqIndex = ARCADE_SEQUENCE.indexOf(norm(data.stage)); // -1 = not in the arcade run
        // Beasts are lost between stages and fresh credits keep their score (session persists).
        await startStage(g, { stage: data.stage, players: data.players, screen: data.screen || 0 });
      },
    },
    duel: {
      async enter(flow) {
        const g = flow.game;
        flow.picks = [{ player: 0, heroId: 'brann', bot: false }];
        flow.seqIndex = -1;
        g.session.reset();
        g.session.join(0, 'brann');
        await startStage(g, { stage: 'duel', players: flow.picks });
      },
    },
    ending: {
      async enter(flow) {
        const g = flow.game;
        g.ui.card('THE COPPER AX IS RESTORED', 'THE END', 6);
        g.after(60 * 7, () => flow.go('highscore'));
      },
    },
    highscore: {
      async enter(flow) { resetStage(flow.game); await backdrop(flow.game); flow.game.ui.card('HALL OF LEGENDS', 'HIGH SCORES', 4); flow.game.after(60 * 5, () => flow.go('title')); },
    },
    gameover: {
      async enter(flow) { flow.game.ui.go(false); flow.game.ui.card('YOUR LEGEND ENDS HERE', 'GAME OVER', 5.5, { big: true }); flow.game.after(60 * 6, () => flow.go('title')); },
    },
  };
}
