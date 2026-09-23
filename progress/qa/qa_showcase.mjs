// QA r2 (foundation-engine) — showcase.* contract per kind (ARCHITECTURE §6), exercised once each.
import fs from 'node:fs';
import path from 'node:path';

const WANT = { hero: ['play', 'setYaw', 'clips', 'actor'], enemy: ['play', 'setYaw', 'clips', 'actor'], boss: ['play', 'setYaw', 'clips', 'actor'], moveset: ['actor', 'dummies'], magic: ['cast'], vfx: ['fire', 'effects'], ai: ['tokens'], audio: ['play', 'sounds'], rigtest: ['compare', 'play', 'clips'] };

export default async (api) => {
  const r = await api.evalGame(async (WANT) => {
    const k = window.__KCA; const what = new URLSearchParams(location.search).get('what'); const sc = k.showcase || {};
    const want = WANT[what] || []; const missing = want.filter((m) => !(m in sc));
    const out = { what, missing, keys: Object.keys(sc) };
    try {
      if (what === 'rigtest' && sc.compare) { const c = await sc.compare(); out.compare = typeof c === 'object' ? JSON.parse(JSON.stringify(c, (key, v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v))) : c; }
      if (what === 'vfx' && sc.fire) { await sc.fire(); out.effects = sc.effects && sc.effects().length; }
      if (what === 'audio' && sc.sounds) { const s = sc.sounds(); out.sounds = Array.isArray(s) ? s.length : Object.keys(s || {}).length; }
      if (what === 'ai' && sc.tokens) { out.tokens = JSON.parse(JSON.stringify(sc.tokens())); }
      if ((what === 'hero' || what === 'enemy') && sc.clips) { const cl = sc.clips(); out.clips = Array.isArray(cl) ? cl.length : Object.keys(cl || {}).length; if (sc.play) await sc.play(Array.isArray(cl) ? cl[0] : Object.keys(cl)[0]); if (sc.setYaw) sc.setYaw(90); }
    } catch (e) { out.error = String(e && e.stack || e); }
    await k.advance(500);
    out.errors = k.info().errors;
    return out;
  }, WANT);
  const pass = !r.missing.length && !r.error && !r.errors.length;
  api.log(`${pass ? 'PASS' : 'FAIL'} showcase.${r.what} contract ${JSON.stringify(r).slice(0, 900)}`);
  fs.writeFileSync(path.join(api.outDir, 'showcase.json'), JSON.stringify({ pass, ...r }, null, 1));
  await api.shot('after');
};
