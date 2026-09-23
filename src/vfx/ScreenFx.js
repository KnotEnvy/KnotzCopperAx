// ScreenFx: the "juice" mapping from gameplay events to camera/post reactions (owned by the VFX agent).
//   hit → trauma shake (∝ window.shake or level), camera punch on heavies/KOs, post pulse (CA) on heavies
//   ko  → brief global slow-mo on the last enemy of a wave (the "final blow" beat)
// Tune here, not in combat code.
import { EV } from '../core/EventBus.js';

export class ScreenFx {
  constructor(game, vfx) {
    this.game = game;
    this.vfx = vfx;
    const bus = vfx.scope;
    bus.on(EV.HIT, (ev) => this.onHit(ev));
    bus.on(EV.KO, (e) => this.onKO(e));
  }

  onHit(ev) {
    const cam = this.game.cameraRig;
    if (!cam) return;
    const heavy = ev.level === 'heavy' || ev.knockdown;
    const shake = ev.hit && ev.hit.shake != null ? ev.hit.shake : heavy ? 0.3 : 0.12;
    cam.shake(ev.blocked ? shake * 0.4 : shake);
    if (heavy) cam.punch(ev.killed ? 0.07 : 0.045, ev.killed ? 12 : 9);
    const post = this.game.renderer && this.game.renderer.post;
    if (post && heavy) post.pulse({ ca: ev.killed ? 0.006 : 0.0035, duration: 0.22 });
  }

  onKO(e) {
    const g = this.game;
    const left = g.world.query({ team: 'enemies' }).filter((a) => a !== e.actor).length;
    if (left === 0 && e.actor && e.actor.team === 'enemies' && e.by && e.by.kind === 'hero') {
      g.slowmo(0.25, 0.35, { out: 0.3 });
      if (g.cameraRig) g.cameraRig.punch(0.09, 16);
    }
  }

  render() {}
}
