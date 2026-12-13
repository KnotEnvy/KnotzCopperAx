#!/usr/bin/env node
// HD r34 Stage 1 proof fixture (docs/notes/hd-r34/foundation.md "Fixture"). Writes, into progress/tmp/hd-r34-fixture/
// (gitignored, never shipped, regenerable):
//   env_stage1_kit.hd.glb   copy of public/assets/models/env_stage1_kit.glb with a visible, harmless difference: both
//                           materials' baseColorFactor tinted cool/darker (never brighter) and the 2048² textures re-encoded
//                           at 4096² (a realistic HD download + VRAM load). Loaded only with &hdfixture=1 on High.
//   corrupt.hd.glb          valid GLB magic + garbage JSON (parse failure → Low fallback, &hdfixture=corrupt)
//   (missing.hd.glb is deliberately absent: &hdfixture=missing)
// Usage: node tools/hd/make_fixture.mjs [--no-upscale] [--tint 0.72,0.84,1.0]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'progress/tmp/hd-r34-fixture');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : d; };
const tint = String(opt('tint', '0.72,0.84,1.0')).split(',').map(Number);
const upscale = !opt('no-upscale', false);

export function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  const jl = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jl).toString('utf8'));
  const binLen = buf.readUInt32LE(20 + jl);
  const bin = buf.slice(28 + jl, 28 + jl + binLen);
  return { json, bin };
}
export function writeGlb(json, views) {
  // views: Buffer per bufferView (same order); rebuild one BIN with 4-byte alignment
  let off = 0; const parts = [];
  json.bufferViews.forEach((bv, i) => { const d = views[i]; const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } bv.byteOffset = off; bv.byteLength = d.length; parts.push(d); off += d.length; });
  const bin = Buffer.concat(parts); const binPad = (4 - (bin.length % 4)) % 4;
  json.buffers = [{ byteLength: bin.length + binPad }];
  let js = Buffer.from(JSON.stringify(json), 'utf8'); const jsPad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(jsPad, 0x20)]);
  const total = 12 + 8 + js.length + 8 + bin.length + binPad;
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(total, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length + binPad, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, jh, js, bh, bin, Buffer.alloc(binPad)]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT, { recursive: true });
  const src = fs.readFileSync(path.join(ROOT, 'public/assets/models/env_stage1_kit.glb'));
  const { json, bin } = readGlb(src);
  const views = json.bufferViews.map((bv) => bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength));
  for (const m of json.materials || []) {
    const p = m.pbrMetallicRoughness = m.pbrMetallicRoughness || {};
    const f = p.baseColorFactor || [1, 1, 1, 1];
    p.baseColorFactor = [f[0] * tint[0], f[1] * tint[1], f[2] * tint[2], f[3]];
  }
  if (upscale) {
    for (const im of json.images || []) {
      const d = views[im.bufferView]; const meta = await sharp(d).metadata();
      if (Math.max(meta.width, meta.height) < 2048) continue;
      const out = await sharp(d).resize(meta.width * 2, meta.height * 2, { kernel: 'lanczos3' }).png({ compressionLevel: 6 }).toBuffer();
      views[im.bufferView] = out;
      console.log('upscaled', im.name, `${meta.width}x${meta.height} → ${meta.width * 2}x${meta.height * 2}`, (out.length / 1048576).toFixed(1), 'MB');
    }
  }
  json.asset = { ...(json.asset || {}), extras: { ...((json.asset && json.asset.extras) || {}), kcaHdFixture: 'HD r34 Stage 1 proof fixture (tools/hd/make_fixture.mjs) — never ship' } };
  const glb = writeGlb(json, views);
  fs.writeFileSync(path.join(OUT, 'env_stage1_kit.hd.glb'), glb);
  const bad = Buffer.alloc(64, 0x7b); bad.writeUInt32LE(0x46546c67, 0); bad.writeUInt32LE(2, 4); bad.writeUInt32LE(64, 8); bad.writeUInt32LE(44, 12); bad.writeUInt32LE(0x4e4f534a, 16);
  fs.writeFileSync(path.join(OUT, 'corrupt.hd.glb'), bad);
  try { fs.unlinkSync(path.join(OUT, 'missing.hd.glb')); } catch { /* absent */ }
  console.log(JSON.stringify({ out: path.relative(ROOT, OUT), fixture: glb.length, low: src.length, tint, upscale }));
}
