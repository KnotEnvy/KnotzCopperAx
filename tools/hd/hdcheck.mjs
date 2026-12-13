#!/usr/bin/env node
// HD r34: SELF-CHECK of a High-detail GLB before it goes in front of anyone (docs/ART_PIPELINE.md §9 "High-detail tier").
// JSON-only (no decoding, no browser, no Blender): runs in a second.
//
//   node tools/hd/hdcheck.mjs <file.hd.glb> [--low <low.glb>] [--id <assetId>] [--stage N] [--json]
//
// Reports and judges:
//   size        file MB (+ the Low file's), extensionsRequired (KHR_mesh_quantization = FAIL: stage kits applyMatrix4 their
//               geometry, int16 positions break), every texture: container (KTX2 / PNG / JPEG / WEBP), size, mip levels,
//               codec (UASTC / ETC1S), transfer (sRGB / linear) and supercompression, by role (colour / normal / ORM):
//               PNG/JPEG left in an HD file = WARN, a normal map in ETC1S or a colour map without sRGB = WARN,
//               a size that is not a multiple of 4 = WARN, no mips = WARN, larger than 4096 = FAIL.
//   vs Low      (VARIANT: the Low file = --low, else public/assets/models/<id>.glb where <id> = the file name up to the
//               first '.'): every named Low node must exist in the HD file with the same local transform (1e-4), the same
//               mesh-ness, a superset of its vertex attributes (COLOR_0 masks, _custom attributes, UV sets) and of its
//               material names, and of its extras keys. Missing = FAIL (the stage loader reads them by name).
//               No Low file → treated as an HD-only extra (no comparison).
//   &hdtry      prints the switch that loads THIS file in the game on High (the dev server serves the repo root, so a file
//               under progress/tmp/<you>/ is reachable as /progress/tmp/<you>/…) and the capture command that proves it.
// Exit code 1 on any FAIL.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb } from './make_fixture.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MB = (b) => Math.round((b / 1048576) * 100) / 100;
const KTX2_ID = Buffer.from([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a]);
const MODEL = { 163: 'ETC1S', 166: 'UASTC' }, SCHEME = { 0: 'none', 1: 'BasisLZ', 2: 'zstd', 3: 'zlib' };

/** Header facts of one embedded image (KTX2 parsed from its header; PNG/JPEG/WEBP sizes read from theirs). */
export function imageFacts(d, mime) {
  if (d.length >= 80 && d.subarray(0, 12).equals(KTX2_ID)) {
    const w = d.readUInt32LE(20), h = d.readUInt32LE(24), levels = d.readUInt32LE(40), ss = d.readUInt32LE(44);
    const dfd = d.readUInt32LE(48);
    const model = d[dfd + 4 + 8], transfer = d[dfd + 4 + 10];
    return { container: 'KTX2', w, h, levels, codec: MODEL[model] || `model ${model}`, srgb: transfer === 2, scheme: SCHEME[ss] || ss };
  }
  if (d.length > 24 && d.readUInt32BE(0) === 0x89504e47) return { container: 'PNG', w: d.readUInt32BE(16), h: d.readUInt32BE(20), levels: 1 };
  if (d.length > 4 && d[0] === 0xff && d[1] === 0xd8) {
    for (let i = 2; i + 9 < d.length;) { if (d[i] !== 0xff) { i++; continue; } const m = d[i + 1], L = d.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { container: 'JPEG', w: d.readUInt16BE(i + 7), h: d.readUInt16BE(i + 5), levels: 1 }; i += 2 + L; }
    return { container: 'JPEG', w: 0, h: 0, levels: 1 };
  }
  if (d.length > 30 && d.toString('ascii', 0, 4) === 'RIFF' && d.toString('ascii', 8, 12) === 'WEBP') return { container: 'WEBP', w: 0, h: 0, levels: 1 };
  return { container: mime || '?', w: 0, h: 0, levels: 1 };
}

/** Image index → role ('normal' | 'color' | 'orm') from the materials that sample it (first use wins). */
export function imageRoles(json) {
  const role = new Map();
  const src = (ti) => { const t = ti && json.textures && json.textures[ti.index]; if (!t) return undefined; const e = t.extensions || {}; return t.source ?? (e.KHR_texture_basisu && e.KHR_texture_basisu.source) ?? (e.EXT_texture_webp && e.EXT_texture_webp.source); };
  const mark = (ti, r) => { const s = src(ti); if (s !== undefined && !role.has(s)) role.set(s, r); };
  for (const m of json.materials || []) {
    const p = m.pbrMetallicRoughness || {};
    mark(m.normalTexture, 'normal'); mark(p.baseColorTexture, 'color'); mark(m.emissiveTexture, 'color');
    mark(p.metallicRoughnessTexture, 'orm'); mark(m.occlusionTexture, 'orm');
  }
  return role;
}

const localTRS = (n) => (n.matrix ? { m: n.matrix } : { t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] });
const close = (a, b, eps = 1e-4) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= eps * Math.max(1, Math.abs(v)));
function sameTRS(a, b) {
  if (a.m || b.m) return !!(a.m && b.m && close(a.m, b.m));
  const q = close(a.r, b.r) || close(a.r, b.r.map((v) => -v)); // q and -q are the same rotation
  return close(a.t, b.t) && q && close(a.s, b.s);
}
function nodeIndex(json) {
  const out = new Map();
  for (const n of json.nodes || []) {
    if (!n.name) continue;
    const mesh = n.mesh !== undefined ? json.meshes[n.mesh] : null;
    const attrs = new Set(), mats = new Set();
    if (mesh) for (const p of mesh.primitives || []) { for (const a of Object.keys(p.attributes || {})) attrs.add(a); if (p.material !== undefined && json.materials[p.material]) mats.add(json.materials[p.material].name || `#${p.material}`); }
    out.set(n.name, { trs: localTRS(n), mesh: !!mesh, attrs, mats, extras: n.extras ? Object.keys(n.extras) : [] });
  }
  return out;
}

export function checkHd(file, { low = null, id = null, stage = null } = {}) {
  const buf = fs.readFileSync(file);
  const { json, bin } = readGlb(buf);
  const fails = [], warns = [];
  const base = path.basename(file);
  if (!/\.hd\./i.test(base)) fails.push(`file name "${base}" has no ".hd." infix (every HD file must: the Low-unchanged proof greps for it)`);
  const assetId = id || base.split('.')[0];
  const req = json.extensionsRequired || [];
  if (req.includes('KHR_mesh_quantization')) fails.push('KHR_mesh_quantization required: positions are quantized (use gltfpack -noq; stage kits applyMatrix4 their geometry)');
  // ---- textures
  const roles = imageRoles(json), tex = [];
  for (const [i, im] of (json.images || []).entries()) {
    if (im.bufferView === undefined) { warns.push(`image ${i} (${im.name || ''}) is external (${im.uri}) — embed it`); continue; }
    const bv = json.bufferViews[im.bufferView];
    const d = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const f = imageFacts(d, im.mimeType), role = roles.get(i) || 'color';
    const row = { i, name: im.name || '', role, ...f, mb: MB(bv.byteLength) };
    tex.push(row);
    const tag = `texture ${row.name || i} (${role}, ${f.w}x${f.h})`;
    if (f.container !== 'KTX2') warns.push(`${tag} is ${f.container}: HD files ship KTX2 (tools/hd/ktx2glb.mjs)`);
    else {
      if (role === 'normal' && f.codec !== 'UASTC') warns.push(`${tag} is ${f.codec}: normal maps should be UASTC`);
      if (role === 'color' && !f.srgb) warns.push(`${tag} has a linear transfer function: colour maps should be sRGB`);
      if (role !== 'color' && f.srgb) warns.push(`${tag} is tagged sRGB: ${role} data should be linear`);
      if (f.levels <= 1) warns.push(`${tag} has no mipmaps (shimmer at distance)`);
    }
    if (f.w && (f.w % 4 || f.h % 4)) warns.push(`${tag} is not a multiple of 4`);
    if (Math.max(f.w, f.h) > 4096) fails.push(`${tag} is larger than 4096 (the HD cap)`);
  }
  // ---- vs Low
  const lowFile = low || path.join(ROOT, 'public/assets/models', `${assetId}.glb`);
  let cmp = null;
  if (fs.existsSync(lowFile)) {
    const L = readGlb(fs.readFileSync(lowFile)).json;
    const a = nodeIndex(L), b = nodeIndex(json);
    cmp = { low: path.relative(ROOT, lowFile), lowMB: MB(fs.statSync(lowFile).size), lowNodes: a.size, hdNodes: b.size, missing: [], moved: [], attrs: [], mats: [], extras: [], extraNodes: 0 };
    for (const [name, x] of a) {
      const y = b.get(name);
      if (!y) { cmp.missing.push(name); continue; }
      if (!sameTRS(x.trs, y.trs)) cmp.moved.push(name);
      if (x.mesh && !y.mesh) cmp.attrs.push(`${name}: no mesh`);
      const lostA = [...x.attrs].filter((k) => !y.attrs.has(k)); if (lostA.length) cmp.attrs.push(`${name}: ${lostA.join(',')}`);
      const lostM = [...x.mats].filter((k) => !y.mats.has(k)); if (lostM.length) cmp.mats.push(`${name}: ${lostM.join(',')}`);
      const lostE = x.extras.filter((k) => !y.extras.includes(k)); if (lostE.length) cmp.extras.push(`${name}: ${lostE.join(',')}`);
    }
    cmp.extraNodes = [...b.keys()].filter((k) => !a.has(k)).length;
    const few = (l) => l.slice(0, 8).join(' · ') + (l.length > 8 ? ` … (+${l.length - 8})` : '');
    if (cmp.missing.length) fails.push(`${cmp.missing.length} named Low node(s) missing in the HD file: ${few(cmp.missing)}`);
    if (cmp.moved.length) fails.push(`${cmp.moved.length} node(s) with a different local transform than the Low file: ${few(cmp.moved)}`);
    if (cmp.attrs.length) fails.push(`vertex attributes lost vs Low: ${few(cmp.attrs)}`);
    if (cmp.mats.length) warns.push(`material names lost vs Low (fine if the stage code does not look them up): ${few(cmp.mats)}`);
    if (cmp.extras.length) warns.push(`node extras keys lost vs Low: ${few(cmp.extras)}`);
  }
  // ---- &hdtry
  const abs = path.resolve(file), inRepo = abs.startsWith(ROOT + path.sep) && !path.relative(ROOT, abs).startsWith('public' + path.sep + '_bench');
  const url = inRepo ? '/' + path.relative(ROOT, abs).split(path.sep).join('/') : null;
  const st = String(stage || (assetId.match(/stage(\d)/) || [])[1] || '1');
  const kind = cmp ? '' : ':only';
  const hdtry = url ? `&hdtry=${assetId}${kind}=${url}` : null;
  const page = hdtry ? `/?mode=stage&stage=${st}&p1=brann&p2=seraphine&bot=1&quality=high${hdtry}` : null;
  const totalTexMB = tex.reduce((s, t) => s + t.mb, 0);
  return { file: path.relative(ROOT, abs) || abs, id: assetId, kind: cmp ? 'variant' : 'only (no Low file)', mb: MB(buf.length), texMB: Math.round(totalTexMB * 100) / 100,
    extensionsRequired: req, textures: tex, vsLow: cmp, fails, warns, pass: !fails.length, hdtry, page,
    capture: page ? `node tools/capture.mjs --url "${page}" --size 2560x1440 --warm 0 --scenario tools/hd/scenarios/hd_probe.mjs --out progress/tmp/<you>/hdtry-${assetId}` : null };
}

export function printCheck(r) {
  const L = [];
  L.push(`[hdcheck] ${r.file} — ${r.kind} · ${r.mb} MB (textures ${r.texMB} MB)${r.vsLow ? ` · Low ${r.vsLow.low} ${r.vsLow.lowMB} MB` : ''}`);
  if (r.extensionsRequired.length) L.push(`  extensionsRequired: ${r.extensionsRequired.join(', ')}`);
  for (const t of r.textures) L.push(`  tex ${String(t.i).padStart(2)} ${t.role.padEnd(6)} ${`${t.w}x${t.h}`.padEnd(9)} ${t.container}${t.codec ? ' ' + t.codec : ''}${t.container === 'KTX2' ? ` ${t.srgb ? 'sRGB' : 'linear'} ${t.scheme} mips ${t.levels}` : ''} · ${t.mb} MB  ${t.name}`);
  if (r.vsLow) L.push(`  vs Low: ${r.vsLow.lowNodes} named Low nodes, ${r.vsLow.missing.length} missing, ${r.vsLow.moved.length} moved, ${r.vsLow.attrs.length} with lost attributes · ${r.vsLow.extraNodes} new HD nodes`);
  for (const w of r.warns) L.push(`  WARN ${w}`);
  for (const f of r.fails) L.push(`  FAIL ${f}`);
  L.push(`  → ${r.pass ? 'PASS' : 'FAIL'}`);
  if (r.hdtry) {
    L.push(`  load it on High (dev server, Low untouched):  ${r.hdtry}`);
    L.push(`    http://127.0.0.1:5190${r.page}`);
    L.push(`  prove it:  ${r.capture}`);
    L.push(`    → hd_probe.json: hd.current.items[] for ${r.id} must read status "hd"; report.json: 0 page/console errors; ONE console.info "[KCA] hdtry …"`);
  } else L.push('  (outside the repo: copy it under progress/tmp/<you>/ to load it with &hdtry)');
  return L.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : null; };
  const file = a.find((x, i) => !x.startsWith('--') && !(i > 0 && ['--low', '--id', '--stage'].includes(a[i - 1])));
  if (!file) { console.error('usage: node tools/hd/hdcheck.mjs <file.hd.glb> [--low <low.glb>] [--id <assetId>] [--stage N] [--json]'); process.exit(2); }
  const r = checkHd(file, { low: val('low'), id: val('id'), stage: val('stage') });
  console.log(a.includes('--json') ? JSON.stringify(r) : printCheck(r));
  process.exit(r.pass ? 0 : 1);
}
