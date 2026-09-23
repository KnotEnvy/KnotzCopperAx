// QA r2: compose a labelled contact sheet from capture PNGs (tiles 640x360; optional crop [x,y,w,h]).
import sharp from 'sharp';
const Q = 'progress/shots/foundation-engine/qa';
const tiles = [
  [`${Q}/flow/go_arrow.png`, 'GO arrow after wave clear'],
  [`${Q}/flow/continue.png`, 'CONTINUE? countdown (HUD crop)', [0, 0, 800, 450]],
  [`${Q}/flow/gameover.png`, 'GAME OVER'],
  [`${Q}/sliceA/string_end_0000.png`, 'range string finisher (knockdown)'],
  [`${Q}/sliceA/runatk_0002.png`, 'dash attack'],
  [`${Q}/sliceA/deathstab_0006.png`, 'Death Stab plunge'],
  [`${Q}/bot/bot_0003.png`, 'bot=1 2P t≈12s'],
  [`${Q}/bot/bot_0007.png`, 'bot=1 2P t≈28s'],
  [`${Q}/bot/bot_0010.png`, 'bot=1 2P t≈40s'],
];
const W = 640, H = 360, cols = 3;
const comps = [];
for (let i = 0; i < tiles.length; i++) {
  const [f, label, crop] = tiles[i];
  let img = sharp(f);
  if (crop) img = img.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
  let buf;
  try { buf = await img.resize(W, H, { fit: 'contain', background: '#111' }).png().toBuffer(); } catch { buf = await sharp({ create: { width: W, height: H, channels: 3, background: '#300' } }).png().toBuffer(); }
  const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 28);
  comps.push({ input: buf, left: x, top: y + 28 });
  comps.push({ input: Buffer.from(`<svg width="${W}" height="28"><rect width="100%" height="100%" fill="#000"/><text x="8" y="20" font-family="Arial" font-size="18" fill="#fff">${i + 1}. ${label}</text></svg>`), left: x, top: y });
}
const rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: W * cols, height: rows * (H + 28), channels: 3, background: '#000' } }).composite(comps).png().toFile(`${Q}/qa_sheet.png`);
console.log('wrote', `${Q}/qa_sheet.png`);
