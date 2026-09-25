// Parchment-map interlude (DESIGN §10): an inked map of the realm unrolls; the route already travelled is drawn in
// ink, the next leg animates from the last location to the next with a knot marker, the destination's sigil pulses
// and its name is forged beneath. opts: { from: 0..5 (0 = the road's start), to: 1..5, onDone() }
import { forge } from '../lettering.js';
import { knot } from '../art.js';
import { h, CONFIRM } from '../widgets.js';

export const LOCATIONS = [
  { id: 0, name: 'The Old Road', x: 110, y: 790 },
  { id: 1, name: 'The Ashen Wilds', x: 270, y: 640, icon: 'village' },
  { id: 2, name: 'Shellback Crossing', x: 585, y: 505, icon: 'tortoise' },
  { id: 3, name: 'Eaglespine Skies', x: 880, y: 270, icon: 'peaks' },
  { id: 4, name: 'Serpent Keep Gates', x: 1170, y: 480, icon: 'keep' },
  { id: 5, name: 'Throne of Coils', x: 1400, y: 235, icon: 'throne' },
];
const CAMPS = [[160, 730], [420, 600], [725, 400], [1040, 395], [1280, 360]];
const INK = '#4a2610';
// Label plaques: every location name sits on an opaque swallowtail ribbon drawn ABOVE all map linework (outside the
// ink filter, so letters stay crisp), and each is placed on the side of its icon that no route leg passes through
// (legs arrive from the lower-left and leave to the right, so: Wilds above, Shellback lower-right, Eaglespine right,
// Keep below, Throne above). cx/cy = plaque centre in 1600x900 map units.
const LABEL_AT = { 1: [270, 560], 2: [730, 588], 3: [null, 250], 4: [1170, 522], 5: [1400, 128] };
const PLQ_H = 30;
const estW = (name) => Math.round(name.length * 12.6 + 44);
export function plaquePath(cx, cy, w) {
  const a = cx - w / 2, b = cx + w / 2, t = cy - PLQ_H / 2, u = cy + PLQ_H / 2;
  return `M${a} ${t}H${b}L${b - 9} ${cy}L${b} ${u}H${a}L${a + 9} ${cy}Z`;
}
function labelPos(L) {
  const [cx, cy] = LABEL_AT[L.id];
  return cx == null ? [L.x + 82 + estW(L.name) / 2, cy] : [cx, cy]; // Eaglespine: left edge clear of the peaks
}
let seedv = 1;
const rnd = () => ((seedv = (seedv * 16807) % 2147483647) / 2147483647);

function blob(cx, cy, rx, ry, n = 60, j = 0.16) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // Bays and headlands (low harmonics) + a fine ragged coast (noise).
    const r = 1 + Math.sin(a * 3 + cx) * j * 0.5 + Math.sin(a * 7 + 1.3) * j * 0.3 + Math.sin(a * 13 + cy) * j * 0.12 + (rnd() - 0.5) * j * 0.22;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  return 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
}
function mountain(x, y, s) { return `<path d="M${x - 26 * s} ${y} L${x - 4 * s} ${y - 40 * s} L${x + 4 * s} ${y - 34 * s} L${x + 24 * s} ${y}" fill="#e8d2a4" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${x - 4 * s} ${y - 40 * s} L${x + 2 * s} ${y - 6 * s} M${x + 6 * s} ${y - 28 * s} L${x + 12 * s} ${y - 4 * s} M${x + 12 * s} ${y - 18 * s} L${x + 18 * s} ${y - 2 * s}" stroke="${INK}" stroke-width="1.2" opacity=".7"/>`; }
function tree(x, y, s) {
  // Cartographer's tree: a bumpy canopy on a short trunk with a shaded side.
  const r = 7 * s;
  return `<path d="M${x} ${y} v${5 * s}" stroke="${INK}" stroke-width="1.4"/><path d="M${x - r} ${y} a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.2} ${-r * 1.1} a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 1.1} ${-r * 0.7} a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.9} ${r * 0.9} a${r * 0.55} ${r * 0.55} 0 0 1 ${-r * 0.2} ${r * 0.9} Z" fill="#cdb67e" stroke="${INK}" stroke-width="1.4"/><path d="M${x + r * 0.2} ${y - r * 0.2} q${r * 0.6} ${-r * 0.3} ${r * 0.5} ${-r * 1.1}" stroke="${INK}" stroke-width=".9" fill="none" opacity=".6"/>`;
}
const ICONS = {
  village: (x, y) => `<g stroke="${INK}" stroke-width="2" fill="#e2c890"><path d="M${x - 30} ${y} v-14 l9 -9 l9 9 v14 z"/><path d="M${x - 8} ${y} v-18 l11 -11 l11 11 v18 z"/><path d="M${x + 18} ${y} v-12 l8 -8 l8 8 v12 z"/></g><path d="M${x - 2} ${y - 36} q6 -12 0 -22 q10 8 6 22 z M${x + 24} ${y - 26} q4 -9 0 -16 q8 6 4 16 z" fill="#c8401a" stroke="#6a1a06" stroke-width="1.3"/>`,
  tortoise: (x, y) => `<ellipse cx="${x}" cy="${y + 4}" rx="70" ry="30" fill="#bcd0c0" fill-opacity=".45" stroke="${INK}" stroke-width="1.6" stroke-dasharray="5 4"/><path d="M${x - 34} ${y + 2} q34 -46 68 0 z" fill="#d8bc84" stroke="${INK}" stroke-width="2.2"/><path d="M${x - 20} ${y} l10 -18 l20 0 l10 18 M${x - 10} ${y - 18} l-6 -8 M${x + 10} ${y - 18} l6 -8" stroke="${INK}" stroke-width="1.4" fill="none"/><path d="M${x + 34} ${y - 2} q14 -6 18 2 q-6 6 -18 4 z" fill="#d8bc84" stroke="${INK}" stroke-width="2"/>`,
  peaks: (x, y) => mountain(x - 34, y + 10, 1.1) + mountain(x + 4, y + 4, 1.5) + mountain(x + 44, y + 12, 1.0) + `<path d="M${x - 18} ${y - 70} q18 -14 36 0 q-18 -6 -36 0 z M${x} ${y - 70} l0 6" stroke="${INK}" stroke-width="2" fill="${INK}"/>`,
  keep: (x, y) => `<g stroke="${INK}" stroke-width="2" fill="#dcc08a"><path d="M${x - 34} ${y} v-34 h10 v-8 h6 v8 h8 v-8 h6 v8 h4 v34 z"/><path d="M${x - 6} ${y} v-52 h8 v-8 h6 v8 h6 v-8 h6 v8 h2 v52 z"/><path d="M${x + 28} ${y} v-30 h8 v-6 h6 v6 h6 v30 z"/></g><path d="M${x + 4} ${y} v-14 a6 6 0 0 1 12 0 v14" fill="${INK}"/><path d="M${x - 44} ${y + 4} h100" stroke="${INK}" stroke-width="2"/>`,
  throne: (x, y) => `<path d="M${x - 16} ${y} L${x - 10} ${y - 64} L${x} ${y - 78} L${x + 10} ${y - 64} L${x + 16} ${y} Z" fill="#b8a080" stroke="${INK}" stroke-width="2.2"/><path d="M${x - 24} ${y - 14} q24 -16 48 0 q-24 12 -48 0 M${x - 22} ${y - 34} q22 -14 44 0 q-22 10 -44 0 M${x - 18} ${y - 52} q18 -10 36 0" stroke="#3a5a2a" stroke-width="3" fill="none"/><circle cx="${x}" cy="${y - 84}" r="4" fill="#5aa040" stroke="${INK}"/>`,
};

function legPath(a, b) {
  const A = LOCATIONS[a], B = LOCATIONS[b], C = CAMPS[a] || [(A.x + B.x) / 2, (A.y + B.y) / 2];
  // Through the camp point with gentle bends (quadratic chain).
  return `M${A.x} ${A.y} Q${(A.x + C[0]) / 2 + 20} ${(A.y + C[1]) / 2 + 26} ${C[0]} ${C[1]} T${B.x} ${B.y}`;
}

export function mapSVG(from, to) {
  seedv = 7;
  const land = blob(760, 470, 720, 380, 160, 0.2);
  const island = blob(1480, 720, 90, 60, 30, 0.3);
  const lake = blob(585, 520, 110, 58, 40, 0.22);
  let deco = '';
  for (let i = 0; i < 26; i++) { const x = 60 + rnd() * 1480, y = 40 + rnd() * 820; const inLand = ((x - 760) / 720) ** 2 + ((y - 470) / 380) ** 2 < 0.85; if (!inLand) deco += `<path d="M${x} ${y} q8 -6 16 0 q8 6 16 0" stroke="${INK}" stroke-width="1.3" fill="none" opacity=".55"/>`; }
  for (let i = 0; i < 14; i++) deco += mountain(760 + (rnd() - 0.2) * 360, 200 + rnd() * 120, 0.6 + rnd() * 0.5);
  for (let i = 0; i < 34; i++) { const x = 300 + rnd() * 900, y = 560 + rnd() * 220; if (((x - 585) / 150) ** 2 + ((y - 520) / 80) ** 2 > 1) deco += tree(x, y, 0.7 + rnd() * 0.5); }
  for (let i = 0; i < 16; i++) deco += tree(1060 + rnd() * 380, 560 + rnd() * 160, 0.6 + rnd() * 0.4);
  const legs = [];
  for (let i = 0; i < 5; i++) legs.push(legPath(i, i + 1));
  const done = legs.slice(0, from).map((d) => `<path d="${d}" stroke="${INK}" stroke-width="3.2" stroke-dasharray="10 8" fill="none" stroke-linecap="round"/>`).join('');
  const future = legs.slice(to).map((d) => `<path d="${d}" stroke="${INK}" stroke-width="2" stroke-dasharray="2 9" fill="none" stroke-linecap="round" opacity=".45"/>`).join('');
  const locs = LOCATIONS.slice(1).map((L) => `<g class="loc${L.id === to ? ' next' : ''}${L.id <= from ? ' seen' : ''}" data-id="${L.id}">${ICONS[L.icon](L.x, L.y)}
    ${L.id <= from ? `<path d="M${L.x - 14} ${L.y - 8} l28 16 M${L.x + 14} ${L.y - 8} l-28 16" stroke="#8a1a08" stroke-width="3.5" opacity=".75"/>` : ''}</g>`).join('');
  const labels = LOCATIONS.slice(1).map((L) => {
    const [cx, cy] = labelPos(L), w = estW(L.name), nx = L.id === to;
    return `<g class="lbl${nx ? ' next' : ''}" data-id="${L.id}" data-cx="${cx}" data-cy="${cy}">
      <path class="plq" d="${plaquePath(cx, cy + 2.5, w)}" fill="${INK}" opacity=".35"/>
      <path class="plq" d="${plaquePath(cx, cy, w)}" fill="${nx ? '#f4e6c0' : '#ecdcb4'}" stroke="${nx ? '#8a1a08' : INK}" stroke-width="${nx ? 2.4 : 1.8}" stroke-linejoin="round"/>
      <path class="plq in" d="${plaquePath(cx, cy, w - 14)}" transform="translate(${cx} ${cy}) scale(1 .72) translate(${-cx} ${-cy})" fill="none" stroke="${INK}" stroke-width=".8" opacity=".55"/>
      <text x="${cx}" y="${cy + 6.5}" text-anchor="middle" font-family="Palatino Linotype, Book Antiqua, Georgia, serif" font-size="19" font-variant="small-caps" letter-spacing="3" fill="${nx ? '#6a1406' : INK}">${L.name}</text></g>`;
  }).join('');
  const camps = CAMPS.slice(0, 4).map(([x, y], i) => (i > 0 ? `<path d="M${x - 10} ${y + 6} l10 -16 l10 16 z M${x} ${y - 10} v16" fill="#e4cc98" stroke="${INK}" stroke-width="1.6" opacity=".8"/>` : '')).join('');
  const star = (cx, cy, r) => { let d = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, rr = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.55 : r * 0.28; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`; } return `<path d="${d}Z" fill="#e8d2a4" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r * 0.12}" fill="${INK}"/><text x="${cx}" y="${cy - r - 8}" text-anchor="middle" font-family="Georgia, serif" font-size="18" fill="${INK}">N</text>`; };
  return `<svg class="mapsvg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="mapInk"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
    <mask id="legMask"><path class="legmask" d="${legs[Math.max(0, to - 1)]}" stroke="#fff" stroke-width="14" fill="none"/></mask></defs>
  <g filter="url(#mapInk)">
    <path d="${land}" fill="#e6cf9c" fill-opacity=".55" stroke="${INK}" stroke-width="3"/>
    <path d="${land}" fill="none" stroke="${INK}" stroke-width="1.2" transform="translate(760 470) scale(1.03) translate(-760 -470)" opacity=".5"/>
    <path d="${land}" fill="none" stroke="${INK}" stroke-width="1" transform="translate(760 470) scale(1.065) translate(-760 -470)" opacity=".3"/>
    <path d="${land}" fill="none" stroke="${INK}" stroke-width=".8" stroke-dasharray="6 7" transform="translate(760 470) scale(1.11) translate(-760 -470)" opacity=".22"/>
    <path d="${island}" fill="#e6cf9c" fill-opacity=".55" stroke="${INK}" stroke-width="2.4"/>
    <path d="${lake}" fill="#b8c8b0" fill-opacity=".5" stroke="${INK}" stroke-width="2"/>
    ${deco}${camps}${done}${future}
    <path class="leg" d="${legs[Math.max(0, to - 1)]}" stroke="#8a1a08" stroke-width="4.2" stroke-dasharray="12 8" fill="none" stroke-linecap="round" mask="url(#legMask)"/>
    ${locs}${star(150, 170, 58)}
    <path d="M1180 780 q60 -30 120 0 q60 30 120 0" stroke="${INK}" stroke-width="2" fill="none"/><path d="M1300 760 q24 -40 60 -30 q-10 20 -30 24" stroke="${INK}" stroke-width="2" fill="#d8c08a"/>
  </g>
  <g class="labels">${labels}</g></svg>`;
}

export default {
  id: 'map',
  create(ui, opts = {}) {
    const to = Math.max(1, Math.min(5, Number(opts.to) || 1));
    const from = Math.max(0, Math.min(to - 1, opts.from != null ? Number(opts.from) : to - 1));
    const L = LOCATIONS[to];
    const el = h(`<div class="kca-map"><div class="sheet kca-parch">${mapSVG(from, to)}
      <div class="title">${forge('THE ROAD TO THE SERPENT THRONE', { metal: 'bronze', track: 12 })}</div>
      <div class="marker" style="position:absolute;left:0;top:0;width:54px;height:56px;transform:translate(-100px,-100px)">${knot({ size: 54, band: 8, metal: 'copper', ring: false })}</div>
      <div class="cap"><div class="k">Stage ${to * 2 - 1}</div>${forge(L.name, { metal: 'copper', track: 12, glint: 2.4 })}</div></div></div>`);
    const sheet = el.querySelector('.sheet');
    const mask = el.querySelector('.legmask'), marker = el.querySelector('.marker'), cap = el.querySelector('.cap');
    const svg = el.querySelector('svg.mapsvg');
    let len = 0; try { len = mask.getTotalLength(); } catch { len = 800; }
    mask.style.strokeDasharray = `${len} ${len}`; mask.style.strokeDashoffset = String(len);
    cap.style.opacity = '0';
    // Refit each plaque to its measured text (the estimate only has to be close enough for the first frame).
    let fitted = false;
    const fit = () => {
      if (fitted) return;
      for (const g of el.querySelectorAll('g.lbl')) {
        const tx = g.querySelector('text'); let tw = 0; try { tw = tx.getComputedTextLength(); } catch { return; }
        if (!tw) return;
        let cx = Number(g.dataset.cx); const cy = Number(g.dataset.cy), w = Math.ceil(tw + 46);
        const L = LOCATIONS[Number(g.dataset.id)];
        if (LABEL_AT[L.id][0] == null) cx = L.x + 82 + w / 2; // keep the Eaglespine plaque's left edge fixed
        tx.setAttribute('x', cx);
        const ps = g.querySelectorAll('path.plq');
        ps[0].setAttribute('d', plaquePath(cx, cy + 2.5, w)); ps[1].setAttribute('d', plaquePath(cx, cy, w));
        ps[2].setAttribute('d', plaquePath(cx, cy, w - 14)); ps[2].setAttribute('transform', `translate(${cx} ${cy}) scale(1 .72) translate(${-cx} ${-cy})`);
      }
      fitted = true;
    };
    let t = 0, finished = false;
    const T0 = 1.0, T1 = 3.6, END = 6.2;
    if (opts.t0) t = Math.min(opts.t0, END - 0.5); // showcase: preview a later moment
    const done = () => { if (finished) return; finished = true; if (opts.onDone) opts.onDone(); };
    const step = () => {
      fit();
      const k = Math.max(0, Math.min(1, (t - T0) / (T1 - T0)));
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      mask.style.strokeDashoffset = String(len * (1 - e));
      try {
        const pt = mask.getPointAtLength(len * e);
        const r = svg.getBoundingClientRect(), sr = sheet.getBoundingClientRect();
        const sc = Math.max(r.width / 1600, r.height / 900), ox = (r.width - 1600 * sc) / 2, oy = (r.height - 900 * sc) / 2;
        const uz = ui.zoom || 1; // rects are visual px; the marker lives inside the zoomed layer
        marker.style.transform = `translate(${(r.left - sr.left + ox + pt.x * sc) / uz - 27}px, ${(r.top - sr.top + oy + pt.y * sc) / uz - 60}px)`;
      } catch { /* not laid out yet */ }
      cap.style.opacity = String(Math.max(0, Math.min(1, (t - T1 + 0.3) / 0.5)));
      cap.style.transform = `translateY(${(1 - Math.min(1, Math.max(0, (t - T1 + 0.3) / 0.5))) * 16}px)`;
    };
    requestAnimationFrame(step);
    return {
      el,
      update(dt) { if (finished) return; t += Math.min(dt, 0.5); step(); if (t > END) done(); },
      onAction(player, action) { if (CONFIRM.includes(action)) { if (t < T1) t = T1; else done(); } return true; },
    };
  },
};
