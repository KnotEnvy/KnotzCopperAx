#!/usr/bin/env node
// HD r34 step 0c — first-launch slow-GPU check: classifier table + first-run decision logic.
//   node tools/hd/gpucheck.test.mjs            run the assertions (exit 1 on any failure)
//   node tools/hd/gpucheck.test.mjs --md       also print the table as markdown (docs/notes/hd-r34/gpucheck.md)
import { classifyGpu, firstRunQuality, gpuCheckResult } from '../../src/core/gpuTier.js';

const ANGLE = (vendor, name, api = 'D3D11') => `ANGLE (${vendor}, ${name} (0x00001234) Direct3D11 vs_5_0 ps_5_0, ${api})`;
// [renderer string as the browser reports it, expected tier]
const TABLE = [
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1650 Ti with Max-Q Design'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1650'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1660 Ti'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1060 6GB'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1080 Ti'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1070'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA TITAN Xp'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GTX 970'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce MX450'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce GT 1030'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce 940MX'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 3050 Ti Laptop GPU'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 2050'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA Quadro P620'), 'low'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 5070'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 4060 Laptop GPU'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 3060'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 2060'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA GeForce RTX 4090'), 'high'],
  [ANGLE('NVIDIA', 'NVIDIA RTX A4000'), 'high'],
  ['D3D12 (NVIDIA GeForce RTX 5070)', 'high'],
  ['NVIDIA GeForce RTX 5070/PCIe/SSE2', 'high'],
  ['ANGLE (AMD, AMD Radeon RX 580 Series (polaris10, LLVM 17.0.6, DRM 3.54), OpenGL 4.6)', 'low'],
  [ANGLE('AMD', 'AMD Radeon RX 570'), 'low'],
  [ANGLE('AMD', 'AMD Radeon RX 5500 XT'), 'low'],
  [ANGLE('AMD', 'AMD Radeon RX 6400'), 'low'],
  [ANGLE('AMD', 'AMD Radeon RX 6500 XT'), 'low'],
  [ANGLE('AMD', 'AMD Radeon RX Vega 56'), 'low'],
  [ANGLE('AMD', 'AMD Radeon RX 6600'), 'high'],
  [ANGLE('AMD', 'AMD Radeon RX 6700 XT'), 'high'],
  [ANGLE('AMD', 'AMD Radeon RX 7800 XT'), 'high'],
  [ANGLE('AMD', 'AMD Radeon RX 9070 XT'), 'high'],
  [ANGLE('AMD', 'AMD Radeon RX 5700 XT'), 'high'],
  [ANGLE('AMD', 'AMD Radeon(TM) Graphics'), 'low'],
  [ANGLE('AMD', 'AMD Radeon(TM) 780M Graphics'), 'low'],
  [ANGLE('AMD', 'AMD Radeon(TM) Vega 8 Graphics'), 'low'],
  [ANGLE('AMD', 'AMD Radeon(TM) 8060S Graphics'), 'high'],
  [ANGLE('AMD', 'AMD Radeon Pro 5500M'), 'low'],
  [ANGLE('Intel', 'Intel(R) UHD Graphics 620'), 'low'],
  [ANGLE('Intel', 'Intel(R) HD Graphics 530'), 'low'],
  [ANGLE('Intel', 'Intel(R) Iris(R) Xe Graphics'), 'low'],
  [ANGLE('Intel', 'Intel(R) Iris(R) Plus Graphics'), 'low'],
  [ANGLE('Intel', 'Intel(R) Arc(TM) Graphics'), 'low'],
  [ANGLE('Intel', 'Intel(R) Arc(TM) A380 Graphics'), 'low'],
  [ANGLE('Intel', 'Intel(R) Arc(TM) A770 Graphics'), 'high'],
  [ANGLE('Intel', 'Intel(R) Arc(TM) B580 Graphics'), 'high'],
  ['ANGLE (Intel, Mesa Intel(R) UHD Graphics 620 (KBL GT2), OpenGL 4.6)', 'low'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'low'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'low'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)', 'high'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)', 'high'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)', 'high'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)', 'high'],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)', 'high'],
  ['Apple GPU', 'high'],
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'low'],
  ['Google SwiftShader', 'low'],
  ['llvmpipe (LLVM 15.0.7, 256 bits)', 'low'],
  ['ANGLE (Mesa, llvmpipe (LLVM 17.0.6, 256 bits), OpenGL 4.5)', 'low'],
  ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', 'low'],
  ['Adreno (TM) 740', 'low'],
  ['Mali-G78', 'low'],
  ['ANGLE (Qualcomm, Adreno (TM) X1-85 GPU, OpenGL ES 3.2)', 'low'],
  ['Mozilla', 'high'],
  ['', 'high'],
  ['Some Future GPU 9000', 'high'],
];

let fail = 0;
const rows = [];
for (const [str, want] of TABLE) {
  const r = classifyGpu(str);
  const ok = r.tier === want;
  if (!ok) { fail++; console.error(`FAIL  want ${want}  got ${r.tier} (${r.reason})  <- ${JSON.stringify(str)}`); }
  rows.push({ str, tier: r.tier, reason: r.reason, ok });
}
console.log(`classifier: ${rows.length - fail}/${rows.length} rows OK`);
if (process.argv.includes('--md')) {
  console.log('\n| renderer string | tier | reason |\n|---|---|---|');
  for (const r of rows) console.log(`| \`${r.str.replace(/\|/g, '\\|') || '(empty)'}\` | **${r.tier}** | ${r.reason} |`);
}

// ---- first-run decision (config.js savedQuality): fake localStorage, simulated renderer strings only
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); } };
const KEY = 'kca.settings.v1';
const check = (name, cond) => { if (!cond) { fail++; console.error('FAIL  ' + name); } else console.log('ok    ' + name); };

store.clear();
check('fresh profile, 1650 Ti string -> low', firstRunQuality(ANGLE('NVIDIA', 'NVIDIA GeForce GTX 1650 Ti with Max-Q Design'), null) === 'low');
let saved = JSON.parse(store.get(KEY));
check('  saved quality=low, qualitySource=auto, reason + renderer kept', saved.quality === 'low' && saved.qualitySource === 'auto' && /1650 Ti|GTX/.test(saved.qualityReason) && /1650 Ti/.test(saved.gpuRenderer));
check('  gpuCheckResult() mirrors it', gpuCheckResult().tier === 'low' && gpuCheckResult().simulated === true);

store.clear();
check('fresh profile, RTX 5070 string -> high', firstRunQuality('NVIDIA GeForce RTX 5070', null) === 'high' && JSON.parse(store.get(KEY)).qualitySource === 'auto');

store.clear();
store.set(KEY, JSON.stringify({ master: 3, difficulty: 'hard' }));
firstRunQuality('Intel(R) UHD Graphics 620', JSON.parse(store.get(KEY)));
saved = JSON.parse(store.get(KEY));
check('other saved options survive the first-run write', saved.master === 3 && saved.difficulty === 'hard' && saved.quality === 'low');

// the real probe has no DOM in node: no WebGL2 -> low, NOT saved (catch-up r35: a failed probe may be a transient context
// loss, so the next launch probes again); the reason is still reported through gpuCheckResult()
store.clear();
globalThis.document = { createElement: () => ({ getContext: () => null, width: 0, height: 0 }) };
check('no WebGL2 -> low, not persisted', firstRunQuality(null, null) === 'low' && store.get(KEY) === undefined
  && /WebGL2/.test(gpuCheckResult().reason) && gpuCheckResult().persisted === false);
delete globalThis.document;

console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
