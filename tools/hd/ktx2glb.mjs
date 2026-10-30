#!/usr/bin/env node
// HD r34: swap a GLB's PNG/JPEG/WEBP textures for KTX2 (Basis Universal) + KHR_texture_basisu, for High-detail files only
// (docs/ART_PIPELINE.md §9, docs/notes/hd-r34/foundation.md decision B). Geometry and everything else stay byte-for-byte.
//
//   node tools/hd/ktx2glb.mjs in.glb out.hd.glb [--mode mixed|uastc|etc1s] [--rdo] [--encoder <dir of ktx2-encoder>]
//     mixed (default) = UASTC+zstd for normal maps, ETC1S for colour/data · uastc = UASTC everywhere · etc1s = ETC1S
//   Then meshopt (no quantization): npx gltfpack@1.3.0 -i out.hd.glb -o out.hd.glb -cc -noq -kn -km -ke -kv
//
// Needs ktx2-encoder **0.5.4** (0.6.0 refuses sources above 12 Mpix, i.e. any 4096² texture). It is not a project
// dependency yet: `npm i -D ktx2-encoder@0.5.4`, or install it anywhere (`npm i --prefix <dir> ktx2-encoder@0.5.4`) and
// pass --encoder <dir>/node_modules/ktx2-encoder. Prints one JSON line (per-image sizes, codecs, encode ms).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { readGlb, writeGlb } from './make_fixture.mjs';

const args = process.argv.slice(2);
const val = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const [inp, outp] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--mode', '--encoder'].includes(args[i - 1])));
if (!inp || !outp) { console.error('usage: node tools/hd/ktx2glb.mjs in.glb out.hd.glb [--mode mixed|uastc|etc1s] [--rdo] [--encoder <dir>]'); process.exit(2); }
const mode = val('mode', 'mixed'), rdo = args.includes('--rdo');
let enc;
try {
  const dir = val('encoder', null);
  enc = dir ? await import(pathToFileURL(path.join(path.resolve(dir), 'dist/node/index.js')).href).catch(() => import(pathToFileURL(path.resolve(dir)).href)) : await import('ktx2-encoder');
} catch (e) { console.error('ktx2-encoder not found — npm i -D ktx2-encoder@0.5.4 or pass --encoder <dir> (' + e.message + ')'); process.exit(2); }
const encodeToKTX2 = enc.encodeToKTX2 || (enc.default && enc.default.encodeToKTX2);

const { json, bin } = readGlb(fs.readFileSync(inp));
const views = json.bufferViews.map((bv) => bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength));
const imageDecoder = async (buffer) => { const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const role = new Map();
for (const m of json.materials || []) {
  const pbr = m.pbrMetallicRoughness || {};
  const mark = (ti, r) => { if (ti && json.textures[ti.index] && json.textures[ti.index].source !== undefined && !role.has(json.textures[ti.index].source)) role.set(json.textures[ti.index].source, r); };
  mark(m.normalTexture, 'normal'); mark(pbr.baseColorTexture, 'color'); mark(m.emissiveTexture, 'color'); mark(pbr.metallicRoughnessTexture, 'data'); mark(m.occlusionTexture, 'data');
}
const rep = [];
for (const [i, im] of (json.images || []).entries()) {
  if (im.bufferView === undefined || im.mimeType === 'image/ktx2') continue;
  const src = views[im.bufferView], r = role.get(i) || 'color';
  const uastc = mode === 'uastc' || (mode === 'mixed' && r === 'normal');
  const meta = await sharp(src).metadata();
  if (meta.width % 4 || meta.height % 4) console.warn(`[ktx2glb] ${im.name}: ${meta.width}x${meta.height} is not a multiple of 4 (Basis needs it for clean blocks)`);
  const t0 = Date.now();
  const k = await encodeToKTX2(new Uint8Array(src), {
    isUASTC: uastc, generateMipmap: true, isNormalMap: r === 'normal', isSetKTX2SRGBTransferFunc: r === 'color',
    needSupercompression: true, enableRDO: rdo && uastc, rdoQualityLevel: 1.0, qualityLevel: 230, compressionLevel: 2, imageDecoder,
  });
  views[im.bufferView] = Buffer.from(k);
  rep.push({ name: im.name, role: r, size: `${meta.width}x${meta.height}`, codec: uastc ? 'UASTC+zstd' : 'ETC1S', src: src.length, ktx2: k.length, ms: Date.now() - t0 });
  im.mimeType = 'image/ktx2';
}
for (const t of json.textures || []) { if (t.source === undefined) continue; const s = t.source; delete t.source; t.extensions = { ...(t.extensions || {}), KHR_texture_basisu: { source: s } }; }
json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), 'KHR_texture_basisu'])];
json.extensionsRequired = [...new Set([...(json.extensionsRequired || []), 'KHR_texture_basisu'])];
const glb = writeGlb(json, views);
fs.writeFileSync(outp, glb);
console.log(JSON.stringify({ out: outp, bytes: glb.length, mode, rdo, images: rep }));
