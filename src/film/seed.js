// film/trailer-v1 H4 — seeded Math.random for the film build. Imported FIRST by main.js (before any other module body
// runs), so every later Math.random call (VFX debris, fire, boss FX, eagle, rain, RigPost breath phases…) draws from one
// mulberry32 stream. Active only with BOTH &film=1 and &filmseed=N in the URL; otherwise this module does nothing and
// the build is the shipped one. Dependency-free on purpose (it must not import anything that calls Math.random).
//
//   window.__KCA_FILMSEED = { seed, calls, reseed(n) }   reseed(n) restarts the stream (the rig calls it at the start of
//   a take, after the async boot, so the take's stream never depends on asset-load order).
(function installFilmSeed() {
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  const film = q.has('film') && q.get('film') !== '0' && q.get('film') !== 'false';
  if (!film || !q.has('filmseed')) return;
  const n = Number(q.get('filmseed'));
  if (!Number.isFinite(n)) return;
  const native = Math.random;
  let s = n >>> 0;
  const state = { seed: n >>> 0, calls: 0, native };
  const next = () => {
    state.calls++;
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  state.reseed = (m = state.seed) => { s = (Number(m) >>> 0); state.seed = s; state.calls = 0; return s; };
  state.reseed(n);
  Math.random = next;
  window.__KCA_FILMSEED = state;
})();
