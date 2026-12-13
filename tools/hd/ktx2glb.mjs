#!/usr/bin/env node
// HD r34: ONE COMMAND from a Blender GLB (PNG/JPEG/WEBP textures) to a shippable High-detail GLB
// (docs/ART_PIPELINE.md §9 "High-detail tier", docs/notes/hd-r34/foundation.md decision B):
//   1. every texture → KTX2 (Basis Universal, mipmapped) + KHR_texture_basisu, codec chosen PER ROLE
//   2. meshopt geometry compression WITHOUT quantization (gltfpack -cc -noq -kn -km -ke -kv: keeps node names,
//      materials, extras and every vertex attribute; stage kits applyMatrix4 their geometry, int16 positions break that)
//   3. self-check (tools/hd/hdcheck.mjs): size, texture formats, names / transforms / attributes vs the Low file, and the
//      &hdtry switch + capture command that load the result in the game on High.
//
//   node tools/hd/ktx2glb.mjs <in.glb> <out>.hd.glb [--color uastc|etc1s] [--normal uastc|etc1s] [--orm uastc|etc1s]
//        [--mode uastc|mixed|etc1s] [--rdo] [--no-meshopt] [--no-check] [--low <low.glb>] [--id <assetId>] [--stage N]
//        [--encoder <dir of ktx2-encoder>]
//
//   Roles come from the materials: normal = normalTexture · color = baseColor + emissive (sRGB) · orm = metallicRoughness
//   + occlusion (linear). DEFAULT = UASTC + zstd for every role (best quality; download ≈ PNG, VRAM ÷4).
//   --color etc1s / --orm etc1s: ETC1S for low-frequency colour / ORM / masks ONLY after the close-up gate passes
//   (download ÷6-8, visible blockiness on fine detail). Normal maps stay UASTC. --mode presets set all three roles
//   (mixed = UASTC normals + ETC1S colour and ORM: the decision-B fixture variant). --rdo: UASTC rate-distortion
//   optimisation (smaller zstd downloads, slight loss; check close-up).
//   Encoders are project devDependencies (ktx2-encoder 0.5.4 — 0.6.0 refuses any source above 12 Mpix = 4096²;
//   gltfpack 1.3.0, wasm). Encode time on the dev box: ~75 s per 4096² UASTC texture, ~20 s ETC1S, ~5-20 s per 2048².
// Prints a readable summary + one JSON line ({ out, bytes, images: [...], meshopt, check }). Exit 1 when the check FAILS.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { readGlb, writeGlb } from './make_fixture.mjs';
import { imageRoles, checkHd, printCheck } from './hdcheck.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const VALUED = ['--mode', '--encoder', '--color', '--normal', '--orm', '--low', '--id', '--stage'];
const val = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const [inp, outp] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUED.includes(args[i - 1])));
if (!inp || !outp) { console.error('usage: node tools/hd/ktx2glb.mjs <in.glb> <out>.hd.glb [--color uastc|etc1s] [--normal uastc|etc1s] [--orm uastc|etc1s] [--mode uastc|mixed|etc1s] [--rdo] [--no-meshopt] [--no-check] [--low <low.glb>]'); process.exit(2); }
const MODES = { uastc: { normal: 'uastc', color: 'uastc', orm: 'uastc' }, mixed: { normal: 'uastc', color: 'etc1s', orm: 'etc1s' }, etc1s: { normal: 'etc1s', color: 'etc1s', orm: 'etc1s' } };
const mode = val('mode', 'uastc');
if (!MODES[mode]) { console.error(`--mode ${mode}: use uastc | mixed | etc1s`); process.exit(2); }
const codec = { ...MODES[mode] };
for (const r of ['normal', 'color', 'orm']) { const v = val(r, null); if (v) { if (!['uastc', 'etc1s'].includes(v)) { console.error(`--${r} ${v}: use uastc | etc1s`); process.exit(2); } codec[r] = v; } }
const rdo = args.includes('--rdo'), meshopt = !args.includes('--no-meshopt'), check = !args.includes('--no-check');
if (!/\.hd\.glb$/i.test(outp)) console.warn(`[ktx2glb] WARNING: "${path.basename(outp)}" does not end in .hd.glb — HD files are <assetId>.hd.glb`);

let enc;
try {
  const dir = val('encoder', null);
  enc = dir ? await import(pathToFileURL(path.join(path.resolve(dir), 'dist/node/index.js')).href).catch(() => import(pathToFileURL(path.resolve(dir)).href)) : await import('ktx2-encoder');
} catch (e) { console.error('ktx2-encoder not found — run `npm install` in the repo (devDependency ktx2-encoder@0.5.4) (' + e.message + ')'); process.exit(2); }
const encodeToKTX2 = enc.encodeToKTX2 || (enc.default && enc.default.encodeToKTX2);

const t0 = Date.now();
const { json, bin } = readGlb(fs.readFileSync(inp));
const views = json.bufferViews.map((bv) => bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength));
const imageDecoder = async (buffer) => { const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const roles = imageRoles(json);
const rep = [];
for (const [i, im] of (json.images || []).entries()) {
  if (im.bufferView === undefined || im.mimeType === 'image/ktx2') continue;
  const src = views[im.bufferView], r = roles.get(i) || 'color';
  const uastc = codec[r] === 'uastc';
  const meta = await sharp(src).metadata();
  if (meta.width % 4 || meta.height % 4) console.warn(`[ktx2glb] ${im.name}: ${meta.width}x${meta.height} is not a multiple of 4 (Basis needs it for clean blocks)`);
  const t1 = Date.now();
  const k = await encodeToKTX2(new Uint8Array(src), {
    isUASTC: uastc, generateMipmap: true, isNormalMap: r === 'normal', isSetKTX2SRGBTransferFunc: r === 'color', isPerceptual: r === 'color',
    needSupercompression: true, enableRDO: rdo && uastc, rdoQualityLevel: 1.0, qualityLevel: 230, compressionLevel: 2, imageDecoder,
  });
  views[im.bufferView] = Buffer.from(k);
  rep.push({ name: im.name, role: r, size: `${meta.width}x${meta.height}`, codec: uastc ? 'UASTC+zstd' : 'ETC1S', src: src.length, ktx2: k.length, ms: Date.now() - t1 });
  console.log(`[ktx2glb] ${String(im.name || i).padEnd(28)} ${r.padEnd(6)} ${`${meta.width}x${meta.height}`.padEnd(9)} ${uastc ? 'UASTC+zstd' : 'ETC1S     '} ${(src.length / 1048576).toFixed(2)} → ${(k.length / 1048576).toFixed(2)} MB (${((Date.now() - t1) / 1000).toFixed(1)} s)`);
  im.mimeType = 'image/ktx2';
}
for (const t of json.textures || []) {
  const e = t.extensions || {};
  const s = t.source ?? (e.EXT_texture_webp && e.EXT_texture_webp.source);
  if (s === undefined || !json.images[s] || json.images[s].mimeType !== 'image/ktx2') continue;
  delete t.source; delete e.EXT_texture_webp;
  t.extensions = { ...e, KHR_texture_basisu: { source: s } };
}
const stillWebp = (json.textures || []).some((t) => t.extensions && t.extensions.EXT_texture_webp);
const ext = (l) => [...new Set([...(l || []).filter((x) => stillWebp || x !== 'EXT_texture_webp'), 'KHR_texture_basisu'])];
json.extensionsUsed = ext(json.extensionsUsed);
json.extensionsRequired = ext(json.extensionsRequired);
const glb = writeGlb(json, views);
fs.mkdirSync(path.dirname(path.resolve(outp)), { recursive: true });
const tmp = meshopt ? outp.replace(/\.glb$/i, '') + '.ktx2-tmp.glb' : outp;
fs.writeFileSync(tmp, glb);
let packed = null;
if (meshopt) {
  const cli = path.join(ROOT, 'node_modules/gltfpack/cli.js');
  if (!fs.existsSync(cli)) { console.error('gltfpack not found — run `npm install` in the repo (devDependency gltfpack@1.3.0)'); process.exit(2); }
  const g = spawnSync(process.execPath, [cli, '-i', tmp, '-o', outp, '-cc', '-noq', '-kn', '-km', '-ke', '-kv'], { encoding: 'utf8', maxBuffer: 16 << 20 });
  if (g.status !== 0 || !fs.existsSync(outp)) { console.error('[ktx2glb] gltfpack failed:\n' + (g.stderr || g.stdout)); process.exit(1); }
  fs.unlinkSync(tmp);
  packed = { before: glb.length, after: fs.statSync(outp).size };
  console.log(`[ktx2glb] meshopt (gltfpack -cc -noq -kn -km -ke -kv): ${(glb.length / 1048576).toFixed(2)} → ${(packed.after / 1048576).toFixed(2)} MB`);
}
const bytes = fs.statSync(outp).size;
console.log(`[ktx2glb] ${path.basename(inp)} ${(fs.statSync(inp).size / 1048576).toFixed(2)} MB → ${outp} ${(bytes / 1048576).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(0)} s (colour ${codec.color}, normal ${codec.normal}, ORM ${codec.orm}${rdo ? ', RDO' : ''})`);
let res = null;
if (check) { res = checkHd(outp, { low: val('low', null), id: val('id', null), stage: val('stage', null) }); console.log(printCheck(res)); }
console.log(JSON.stringify({ out: outp, bytes, codec, rdo, images: rep, meshopt: packed, check: res ? { pass: res.pass, fails: res.fails, warns: res.warns, hdtry: res.hdtry } : null }));
process.exit(res && !res.pass ? 1 : 0);
