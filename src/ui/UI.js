// UI (game.ui): HTML overlay above the canvas. Owns the HUD, the screen stack (src/ui/screens/<id>.js),
// stage title cards, the GO arrow and toasts.
//
//   await ui.show('title', opts) → screen instance      ui.hide('title') / ui.hideAll()
//   ui.hud.show(true)   ui.card('STAGE 1', 'Ashen Wilds', 2.5)   ui.go(true)   ui.toast('text')
// Screen module: { id, create(ui, opts) → { el, update?(dt), dispose?(), onAction?(player, action) } }
import { registries } from '../core/registries.js';
import { reportError } from '../core/log.js';
import { Hud } from './Hud.js';
import { injectStyles } from './styles.js';

export class UI {
  constructor(game, container) {
    this.game = game;
    this.name = 'ui';
    this.order = 90;
    this.freezable = false;
    injectStyles();
    this.root = document.createElement('div');
    this.root.id = 'ui';
    this.root.className = 'kca-ui';
    container.appendChild(this.root);
    this.layer = (cls) => { const d = document.createElement('div'); d.className = cls; this.root.appendChild(d); return d; };
    this.hudLayer = this.layer('kca-layer kca-hud-layer');
    this.screenLayer = this.layer('kca-layer kca-screen-layer');
    this.fxLayer = this.layer('kca-layer kca-fx-layer');
    this.hud = new Hud(this, this.hudLayer);
    this.screens = new Map();
    this._card = null;
    this._go = document.createElement('div');
    this._go.className = 'kca-go';
    this._go.innerHTML = '<span>GO</span><i></i>';
    this.fxLayer.appendChild(this._go);
    this._scope = game.bus.scope();
  }

  async show(id, opts = {}) {
    this.hide(id);
    const mod = await registries.screens.load(id);
    if (!mod) return null;
    let inst = null;
    try { inst = mod.create(this, opts) || {}; } catch (e) { reportError(`ui:${id}`, e); return null; }
    if (inst.el) { inst.el.classList.add('kca-screen', `kca-screen-${id}`); this.screenLayer.appendChild(inst.el); }
    this.screens.set(id, inst);
    return inst;
  }

  hide(id) {
    const s = this.screens.get(id);
    if (!s) return;
    try { if (s.dispose) s.dispose(); } catch (e) { reportError(`ui:${id}.dispose`, e); }
    if (s.el && s.el.parentNode) s.el.parentNode.removeChild(s.el);
    this.screens.delete(id);
  }

  hideAll() { for (const id of [...this.screens.keys()]) this.hide(id); }

  /** Stage title card. opts.big = the GAME OVER treatment (huge gold lettering over a dark veil; hides GO ▶). */
  card(title, subtitle = '', seconds = 2.6, opts = {}) {
    if (this._card) this._card.remove();
    const el = document.createElement('div');
    el.className = 'kca-card' + (opts.big ? ' big' : '');
    if (opts.big) {
      this.go(false);
      if (!this._veil) { this._veil = document.createElement('div'); this._veil.className = 'kca-veil'; this.fxLayer.insertBefore(this._veil, this.fxLayer.firstChild); }
      this._veil.classList.add('on');
    }
    el.innerHTML = `<div class="kca-card-rule"></div><div class="kca-card-title">${title}</div><div class="kca-card-sub">${subtitle}</div><div class="kca-card-rule"></div>`;
    this.fxLayer.appendChild(el);
    this._card = el;
    el.dataset.life = String(seconds);
    el.dataset.t = '0';
  }

  go(on) { this._go.classList.toggle('on', !!on); }

  toast(text, seconds = 2) {
    const el = document.createElement('div');
    el.className = 'kca-toast';
    el.textContent = text;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), seconds * 1000);
  }

  /** Route an input action to the top-most screen that wants it. */
  dispatch(player, action) {
    for (const s of [...this.screens.values()].reverse()) if (s.onAction && s.onAction(player, action) !== false) return true;
    return false;
  }

  update() {
    // Feed screens with press edges from both players (same PlayerInput path as gameplay).
    const ins = this.game.input.players;
    for (let i = 0; i < ins.length; i++) {
      for (const a of ['left', 'right', 'up', 'down', 'light', 'heavy', 'jump', 'magic', 'dodge', 'start']) if (ins[i].pressed(a)) this.dispatch(i, a);
    }
  }

  render(alpha, frameDt) {
    this.hud.render(frameDt);
    for (const [id, s] of this.screens) { if (s.update) { try { s.update(frameDt); } catch (e) { reportError(`ui:${id}.update`, e); } } }
    if (this._card) {
      const t = Number(this._card.dataset.t) + frameDt, life = Number(this._card.dataset.life);
      this._card.dataset.t = String(t);
      const k = t < 0.35 ? t / 0.35 : t > life - 0.5 ? Math.max(0, (life - t) / 0.5) : 1;
      this._card.style.opacity = String(k);
      this._card.style.transform = `translate(-50%, -50%) scale(${0.96 + 0.04 * k})`;
      if (t > life) { this._card.remove(); this._card = null; if (this._veil) this._veil.classList.remove('on'); }
    }
  }

  clearStage() { this.go(false); if (this._card) { this._card.remove(); this._card = null; } if (this._veil) this._veil.classList.remove("on"); }
}
