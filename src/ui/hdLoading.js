// HD stage loading indicator (r34): a thin bronze progress bar + label over the black stage-load curtain, bottom-centre.
//   new HdLoading(game)  — mounted by UI. Listens to game.bus 'assets:progress'
//     { stage, tier:'high', phase:'start'|'progress'|'done'|'error', loaded, total, items:[{id,loaded,total}] } (bytes; total 0 = unknown)
// Shows only after the load has lasted SHOW_AFTER_MS (no flash on a warm cache), fades out on done/error (an error is silent: the engine
// falls back to standard assets). On detail 'low' it does nothing at all: no listener, no DOM, no style. The DOM lives on document.body
// (the UI root is z-index 5, the curtain #kca-warm-curtain 40), created on first show.
//
// Test hook (off by default, inert unless called): __KCA.debug.fakeHdProgress(ms = 6000 | { ms, hold, total, stage }) runs a synthetic
// 0→100 % sequence through the bus (with the black curtain up); `hold: 0.3` parks it at 30 % until fakeHdProgress(false) (→ 'done').
// URL &fakehd=<ms> starts one ~1.2 s after the UI mounts. Both emit exactly what the engine emits, so Low (no listener) shows nothing.
const SHOW_AFTER_MS = 400, FADE_MS = 320, STALE_MS = 90000, MB = 1048576;
const CSS = `
#kca-hdload { position: fixed; left: 50%; bottom: 2.4vh; width: calc(min(560px, 56vw / var(--hdz, 1)) * var(--hdz, 1)); transform: translateX(-50%); z-index: 41; pointer-events: none; opacity: 0; transition: opacity ${FADE_MS}ms ease-out;
  font-family: "EB Garamond", "Constantia", "Palatino Linotype", Palatino, Georgia, serif; color: #f4e6c8; text-align: center; text-shadow: 0 2px 3px #000; }
#kca-hdload.on { opacity: 1; }
/* r35: dark backing plate so the label stays legible when the bar shows over the bright parchment map (not only over the black curtain) */
#kca-hdload::before { content: ""; position: absolute; z-index: -1; inset: calc(-14px * var(--hdz, 1)) calc(-26px * var(--hdz, 1)) calc(-12px * var(--hdz, 1)); border-radius: 6px; border: 1px solid rgba(160,110,60,.45);
  background: linear-gradient(rgba(14,8,4,.9), rgba(8,4,2,.92)); box-shadow: 0 6px 22px rgba(0,0,0,.65), inset 0 0 18px rgba(0,0,0,.6); }
#kca-hdload .row { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; margin-bottom: 9px; font-variant: small-caps; letter-spacing: .24em; }
#kca-hdload .lb { font-size: calc(17px * var(--hdz, 1)); color: #e0c898; } #kca-hdload .mb { font-size: calc(15px * var(--hdz, 1)); color: #cdb48a; font-variant-numeric: tabular-nums; letter-spacing: .14em; }
#kca-hdload .bar { position: relative; height: calc(6px * var(--hdz, 1)); background: #1c120a; border: 1px solid #4a3020; box-shadow: 0 0 0 1px #0a0502, 0 2px 6px #000; overflow: hidden; }
#kca-hdload .fill { position: absolute; inset: 0 auto 0 0; width: 0; background: linear-gradient(#ffe8b0, #e0903a 55%, #8a3a0a); box-shadow: 0 0 10px rgba(255,150,60,.55); transition: width .25s linear; }
#kca-hdload.ind .fill { width: 34%; transition: none; animation: kca-hdind 1.4s ease-in-out infinite; }
@keyframes kca-hdind { from { transform: translateX(-100%); } to { transform: translateX(300%); } }
`;

export class HdLoading {
  constructor(game) {
    this.game = game;
    this.el = null; this.timer = 0; this.stale = 0; this.fade = 0; this.fake = null;
    const detail = game.detail || (game.quality && game.quality.name) || (game.params && game.params.quality) || 'low';
    this.enabled = detail === 'high';
    this._installHook();
    if (!this.enabled) return;
    this.scope = game.bus.scope();
    this.scope.on('assets:progress', (p) => this.onProgress(p));
    this.t0 = 0;
    const fk = game.params && game.params.get ? Number(game.params.get('fakehd', 0)) : 0;
    if (fk > 0) setTimeout(() => this.fakeRun({ ms: fk }), 1200);
  }

  onProgress(p) {
    if (!p || (p.tier && p.tier !== 'high')) return;
    if (p.phase === 'done' || p.phase === 'error') { this.finish(); return; }
    if (!this.active) { this.active = true; this.t0 = performance.now(); }
    this.last = p;
    clearTimeout(this.stale); this.stale = setTimeout(() => this.finish(), STALE_MS);
    if (this.el && this.shown) this.paint(p);
    else if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; if (this.active) this.reveal(); }, Math.max(0, SHOW_AFTER_MS - (performance.now() - this.t0)));
  }

  reveal() {
    if (!this.el) this.mount();
    clearTimeout(this.fade);
    this.shown = true; this.paint(this.last);
    void this.el.offsetWidth; this.el.classList.add('on');
  }

  mount() {
    const st = document.createElement('style'); st.id = 'kca-hdload-style'; st.textContent = CSS; document.head.appendChild(st);
    this.style = st;
    const el = document.createElement('div'); el.id = 'kca-hdload'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="row"><span class="lb">Loading high-detail stage</span><span class="mb"></span></div><div class="bar"><i class="fill"></i></div>';
    document.body.appendChild(el);
    this.el = el; this.fill = el.querySelector('.fill'); this.mb = el.querySelector('.mb');
    const zoom = () => { el.style.setProperty('--hdz', String(Math.max(1, Math.min(innerWidth / 1600, innerHeight / 900)).toFixed(3))); };
    zoom(); this._zoom = zoom; addEventListener('resize', zoom);
  }

  paint(p) {
    if (!p) return;
    const total = Number(p.total) || 0, loaded = Math.max(0, Number(p.loaded) || 0);
    if (total > 0) {
      const k = Math.max(0, Math.min(1, loaded / total));
      this.el.classList.remove('ind'); this.fill.style.width = `${(k * 100).toFixed(1)}%`;
      this.mb.textContent = `${Math.round(loaded / MB)} / ${Math.round(total / MB)} MB`;
    } else {
      this.el.classList.add('ind'); this.fill.style.width = '';
      this.mb.textContent = loaded > 0 ? `${Math.round(loaded / MB)} MB` : '';
    }
  }

  finish() {
    this.active = false; this.last = null;
    clearTimeout(this.timer); this.timer = 0; clearTimeout(this.stale);
    if (!this.el || !this.shown) return;
    this.shown = false; this.el.classList.remove('on');
    clearTimeout(this.fade);
    this.fade = setTimeout(() => this.unmount(), FADE_MS + 60);
  }

  unmount() {
    if (this.shown || !this.el) return;
    removeEventListener('resize', this._zoom);
    this.el.remove(); this.style.remove(); this.el = this.style = this.fill = this.mb = null;
  }

  // ---- test hook
  _installHook() {
    const api = typeof window !== 'undefined' && window.__KCA;
    if (!api || !api.register) return;
    api.register('debug', { fakeHdProgress: (o = 6000) => this.fakeRun(o) });
  }

  async fakeRun(o) {
    const g = this.game, opt = typeof o === 'number' ? { ms: o } : (o || {});
    if (this.fake) { clearInterval(this.fake); this.fake = null; }
    let curtain = null;
    try { curtain = await import('../assets/prewarm.js'); } catch { /* showcase without prewarm: the bar draws over the scene */ }
    const ms = opt.ms || 6000, total = opt.total === 0 ? 0 : (opt.total || 118 * MB), stage = opt.stage || 1, hold = opt.hold;
    const emit = (phase, loaded) => g.bus.emit('assets:progress', { stage, tier: 'high', phase, loaded, total,
      items: [{ id: 'env_stage1_kit', loaded: Math.min(loaded, total * 0.8), total: total * 0.8 }, { id: 'env_stage1_set', loaded: Math.max(0, loaded - total * 0.8), total: total * 0.2 }] });
    if (o === false) { emit('done', total); if (curtain) curtain.warmCurtain(g, false, 200); return false; }
    if (curtain) curtain.warmCurtain(g, true);
    emit('start', 0);
    const t0 = performance.now();
    this.fake = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms), f = hold != null ? Math.min(hold, k) : k;
      emit('progress', total * f);
      if (hold != null ? f >= hold : k >= 1) {
        clearInterval(this.fake); this.fake = null;
        if (hold == null) { emit('done', total); if (curtain) curtain.warmCurtain(g, false, 200); }
      }
    }, 100);
    return true;
  }

  dispose() { if (this.scope) this.scope.dispose(); this.finish(); clearTimeout(this.stale); this.unmount(); }
}
