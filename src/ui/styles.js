// UI stylesheet (injected once). Painted-myth palette: bronze/copper frames, parchment text, ember accents.
// The UI specialist owns and elevates this (custom fonts via /public/assets/fonts, textures, animation).
const CSS = `
.kca-ui { position: fixed; inset: 0; pointer-events: none; font-family: "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif; color: #f1e3c8; user-select: none; z-index: 5; }
.kca-layer { position: absolute; inset: 0; }
.kca-screen { position: absolute; inset: 0; pointer-events: auto; }
/* ---------- HUD */
.kca-hud { position: absolute; top: 18px; left: 22px; right: 22px; display: flex; justify-content: space-between; align-items: flex-start; opacity: 0; transition: opacity .3s; }
.kca-hud.on { opacity: 1; }
.kca-pp { display: flex; gap: 12px; align-items: center; min-width: 360px; filter: drop-shadow(0 3px 6px rgba(0,0,0,.6)); }
.kca-pp.p2 { flex-direction: row-reverse; text-align: right; }
.kca-pp.empty { opacity: .55; }
.kca-portrait { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; font-size: 30px; font-weight: 700;
  background: radial-gradient(circle at 35% 30%, #5b4230, #1c130d 70%); border: 3px solid var(--pc, #c8874a);
  box-shadow: inset 0 0 12px rgba(0,0,0,.8), 0 0 0 2px #1a110b, 0 0 14px color-mix(in srgb, var(--pc, #c8874a) 45%, transparent); color: var(--pc, #c8874a); text-shadow: 0 2px 2px #000; }
.kca-pinfo { display: flex; flex-direction: column; gap: 4px; }
.kca-name { font-size: 15px; letter-spacing: .18em; text-transform: uppercase; color: #f4dcb0; text-shadow: 0 2px 2px #000; }
.kca-name b { color: var(--pc, #c8874a); font-weight: 700; margin-right: 6px; }
.kca-life { display: flex; gap: 4px; }
.kca-pp.p2 .kca-life { flex-direction: row-reverse; }
.kca-block { position: relative; width: 86px; height: 17px; background: linear-gradient(#140b07, #26170f); border: 2px solid #8a6034; border-radius: 3px;
  box-shadow: inset 0 2px 4px rgba(0,0,0,.85), 0 0 0 1px #1a0f08; overflow: hidden; }
.kca-block i { position: absolute; inset: 0; transform-origin: left; }
.kca-pp.p2 .kca-block i { transform-origin: right; }
.kca-block .ghost { background: linear-gradient(#fff4dc, #e8c89a); }
.kca-block .fill { background: linear-gradient(#ffe08a, #f09a3a 50%, #b4481c); box-shadow: inset 0 1px 0 rgba(255,255,255,.45); }
.kca-block.empty { border-color: #4a3420; }
.kca-life.low .fill { background: linear-gradient(#ff9a7a, #d8341c 55%, #801000); animation: kca-pulse .45s infinite alternate; }
@keyframes kca-pulse { from { filter: brightness(1); } to { filter: brightness(1.6); } }
.kca-row { display: flex; gap: 12px; align-items: center; }
.kca-pp.p2 .kca-row { flex-direction: row-reverse; }
.kca-tiers { display: flex; gap: 4px; }
.kca-tier { position: relative; display: flex; gap: 2px; align-items: center; padding: 2px 3px 2px 13px; border: 1.5px solid #4a3a5a; border-radius: 3px; background: rgba(12,8,18,.7); }
.kca-tier em { position: absolute; left: 3px; top: 1px; font-style: normal; font-size: 10px; font-weight: 700; color: #8a7aa0; }
.kca-tier.ready { border-color: #7fb4ff; box-shadow: 0 0 8px rgba(80,150,255,.45); }
.kca-tier.ready em { color: #d8ecff; }
.kca-tier.sel { border-color: #ffd070; box-shadow: 0 0 12px rgba(255,200,90,.8); }
.kca-pot { width: 10px; height: 14px; border-radius: 40% 40% 45% 45%; border: 1.5px solid #5a4a7a; background: #120d1a; box-shadow: inset 0 -3px 4px rgba(0,0,0,.7); }
.kca-pot.full { background: radial-gradient(circle at 40% 30%, #cfeeff, #2f7cff 55%, #13307a); border-color: #9fd0ff; box-shadow: 0 0 7px #3a8cff, inset 0 -3px 4px rgba(0,0,40,.6); }
.kca-lives { font-size: 14px; color: #f4dcb0; letter-spacing: .1em; }
.kca-score { font-size: 14px; letter-spacing: .12em; color: #ffd48a; font-variant-numeric: tabular-nums; }
.kca-continue { position: absolute; top: 76px; display: none; align-items: baseline; gap: 10px; font-weight: 700; letter-spacing: .25em; color: #ffe0a0; text-shadow: 0 3px 4px #000; }
.kca-pp.p1 .kca-continue { left: 80px; } .kca-pp.p2 .kca-continue { right: 80px; }
.kca-continue.on { display: flex; animation: kca-blink 1s infinite; }
.kca-continue b { font-size: 34px; color: #ffcf60; }
.kca-pp { position: relative; }
.kca-combo { position: absolute; top: 108px; font-weight: 700; opacity: 0; transition: opacity .25s; text-shadow: 0 3px 4px #000, 0 0 14px rgba(255,120,40,.5); }
.kca-combo.on { opacity: 1; }
.kca-combo .n { font-size: 44px; color: #fff1d0; }
.kca-combo .l { font-size: 14px; letter-spacing: .3em; margin-left: 6px; color: #ffb060; }
.kca-combo .r { font-size: 30px; margin-left: 10px; color: #ff7a30; }
/* ---------- GO arrow, cards, toasts */
.kca-go { position: absolute; right: 60px; top: 42%; font-size: 64px; font-weight: 700; letter-spacing: .1em; color: #ffd070; opacity: 0; text-shadow: 0 4px 6px #000, 0 0 24px rgba(255,160,60,.8); display: flex; align-items: center; gap: 10px; }
.kca-go.on { animation: kca-go 0.9s steps(1) infinite; }
.kca-go i { width: 0; height: 0; border-top: 26px solid transparent; border-bottom: 26px solid transparent; border-left: 42px solid #ffd070; filter: drop-shadow(0 4px 4px #000); }
@keyframes kca-go { 0% { opacity: 1; } 50% { opacity: 0; } }
.kca-card { position: absolute; left: 50%; top: 38%; transform: translate(-50%, -50%); text-align: center; opacity: 0; }
.kca-card-title { font-size: 26px; letter-spacing: .6em; color: #e8c890; text-shadow: 0 3px 4px #000; }
.kca-card-sub { font-size: 58px; letter-spacing: .12em; color: #fff0d6; text-shadow: 0 4px 8px #000, 0 0 30px rgba(255,140,60,.45); margin: 6px 0 10px; }
.kca-card.big { top: 42%; }
.kca-card.big .kca-card-title { white-space: nowrap; font-size: 30px; letter-spacing: .55em; color: #f3d9a4; }
.kca-card.big .kca-card-sub { font-size: 132px; font-weight: 700; white-space: nowrap; letter-spacing: .06em; line-height: 1.05; margin: 10px 0 16px; background: linear-gradient(180deg, #fff6d2 0%, #ffd866 34%, #e09a34 58%, #8a4a16 86%, #5a2c0c 100%); -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none; filter: drop-shadow(0 3px 0 #3a1a06) drop-shadow(0 8px 10px rgba(0,0,0,.85)) drop-shadow(0 0 34px rgba(255,150,50,.5)); }
.kca-card.big .kca-card-rule { width: 820px; height: 3px; background: linear-gradient(90deg, transparent, #f0b860, #fff0c0, #f0b860, transparent); }
.kca-veil { position: absolute; inset: 0; opacity: 0; transition: opacity .8s ease; background: radial-gradient(ellipse at 50% 42%, rgba(30,10,4,.25) 0%, rgba(12,4,2,.72) 60%, rgba(4,1,0,.92) 100%); }
.kca-veil.on { opacity: 1; }
.kca-card-rule { height: 2px; width: 520px; margin: 0 auto; background: linear-gradient(90deg, transparent, #c8874a, transparent); }
.kca-toast { position: absolute; bottom: 60px; left: 50%; transform: translateX(-50%); padding: 8px 18px; background: rgba(20,12,8,.8); border: 1px solid #7a5530; border-radius: 4px; font-size: 16px; letter-spacing: .1em; }
/* ---------- screens */
.kca-title { display: flex; flex-direction: column; align-items: center; justify-content: center; background: radial-gradient(ellipse at 50% 60%, transparent 30%, rgba(8,4,2,.75) 100%); }
.kca-logo { font-size: 96px; font-weight: 700; letter-spacing: .06em; line-height: 1; background: linear-gradient(#fff2cf 10%, #f0b060 45%, #b85a22 60%, #ffcf80 85%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 6px 4px rgba(0,0,0,.85)) drop-shadow(0 0 30px rgba(255,120,40,.35)); }
.kca-logo small { display: block; font-size: 22px; letter-spacing: .8em; text-align: center; margin-top: 14px; color: #e0c090; -webkit-text-fill-color: #e0c090; }
.kca-press { margin-top: 70px; font-size: 22px; letter-spacing: .5em; color: #ffe0a8; animation: kca-blink 1.2s infinite; text-shadow: 0 2px 4px #000; }
@keyframes kca-blink { 50% { opacity: .25; } }
.kca-menu { margin-top: 40px; display: flex; flex-direction: column; gap: 10px; align-items: center; font-size: 22px; letter-spacing: .3em; }
.kca-menu div { opacity: .6; } .kca-menu div.sel { opacity: 1; color: #ffcf80; text-shadow: 0 0 12px rgba(255,150,60,.8); }
.kca-menu div.sel::before { content: '\\25B8  '; }
.kca-copy { position: absolute; bottom: 22px; font-size: 13px; letter-spacing: .3em; opacity: .6; }
.kca-select { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 60px; background: linear-gradient(transparent 55%, rgba(8,4,2,.8)); }
.kca-select h1 { position: absolute; top: 40px; width: 100%; text-align: center; font-size: 34px; letter-spacing: .5em; color: #f0d4a0; text-shadow: 0 3px 6px #000; margin: 0; }
.kca-cards { display: flex; gap: 26px; }
.kca-hcard { width: 250px; padding: 14px 16px; background: linear-gradient(rgba(30,18,10,.85), rgba(14,8,5,.92)); border: 2px solid #5a4028; border-radius: 6px; transition: transform .15s, border-color .15s; }
.kca-hcard.p1 { border-color: #ffb060; transform: translateY(-10px); box-shadow: 0 0 24px rgba(255,150,60,.35); }
.kca-hcard.p2 { border-color: #6fb0ff; }
.kca-hcard.p1.p2 { border-image: linear-gradient(90deg, #ffb060, #6fb0ff) 1; }
.kca-hcard h2 { margin: 0; font-size: 20px; letter-spacing: .12em; color: var(--pc); }
.kca-hcard h3 { margin: 2px 0 8px; font-size: 12px; letter-spacing: .25em; font-weight: 400; opacity: .7; text-transform: uppercase; }
.kca-hcard p { margin: 0; font-size: 13.5px; line-height: 1.45; opacity: .9; }
.kca-hcard .tags { margin-top: 8px; font-size: 11px; letter-spacing: .2em; color: #ffcf80; }
.kca-hcard .who { float: right; font-size: 12px; letter-spacing: .2em; }
.kca-hint { margin-top: 16px; font-size: 13px; letter-spacing: .3em; opacity: .7; }
`;

let injected = false;
export function injectStyles() {
  if (injected) return;
  injected = true;
  const s = document.createElement('style');
  s.id = 'kca-ui-styles';
  s.textContent = CSS;
  document.head.appendChild(s);
}
