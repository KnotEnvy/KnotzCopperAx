// HUD portraits: render-to-texture of the LIVE hero model (head-and-shoulders, 3/4 view) with the stage's own
// lighting, stage geometry hidden, on a dark ground. Rendered once per hero type per page (cached), converted to a
// data URL, then painted into the HUD medallion via hud.setPortrait(). Linear RT → sRGB + a soft filmic curve by
// hand (the post chain is bypassed). Falls back silently to the heraldic crest.
//   capturePortrait(game, hero) → dataURL | null
import * as THREE from 'three';

const cache = new Map();
const SIZE = 384, OUT = 160;

function findHead(root) {
  let head = null;
  root.traverse((o) => { if (!head && (o.name === 'head' || /(^|[_:.])head$/i.test(o.name))) head = o; });
  return head;
}

export function capturePortrait(game, hero) {
  const id = hero.typeId || (hero.def && hero.def.id);
  if (cache.has(id)) return cache.get(id);
  const R = game.renderer; if (!R || !R.webgl || !hero.view) return null;
  const gl = R.webgl, scene = R.scene;
  const head = findHead(hero.body || hero.view);
  const hp = new THREE.Vector3();
  if (head) head.getWorldPosition(hp); else hp.set(hero.pos.x, (hero.height || 1.8) * 0.9, hero.pos.z);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  const yaw = (hero.visualYaw ?? 0);
  // Camera in front of the face (model forward = +Z rotated by yaw), a little to the side and above.
  const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  // The head bone sits at the skull base: frame ~12 cm above it (face centre), a touch of chin/shoulder below.
  hp.y += 0.1;
  cam.position.copy(hp).addScaledVector(fwd, 1.3).addScaledVector(side, 0.45).add(new THREE.Vector3(0, 0.08, 0));
  cam.lookAt(hp.x, hp.y - 0.06, hp.z);
  // Hide everything except this hero (and lights).
  const hidden = [];
  for (const o of scene.children) { if (o === hero.view || o.isLight || (o.name === 'lighting')) continue; if (o.visible) { hidden.push(o); o.visible = false; } }
  const bg = scene.background, fog = scene.fog;
  scene.background = new THREE.Color('#0a0605'); scene.fog = null;
  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  let url = null;
  try {
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(prev);
    const px = new Float32Array(SIZE * SIZE * 4);
    gl.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px);
    const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
    const g2 = c.getContext('2d'); const img = g2.createImageData(SIZE, SIZE);
    // Flip Y, linear → sRGB with a gentle shoulder (exposure-matched to the in-game AgX look).
    // HDR linear → exposure → Reinhard-style shoulder (luminance-preserving) → sRGB.
    const EXPO = 1.5;
    const tm = (v) => 255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4;
      const r = px[s] * EXPO, g = px[s + 1] * EXPO, b = px[s + 2] * EXPO;
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b, k = 1 / (1 + L * 0.9);
      img.data[d] = tm(r * k); img.data[d + 1] = tm(g * k); img.data[d + 2] = tm(b * k); img.data[d + 3] = 255;
    }
    g2.putImageData(img, 0, 0);
    const o = document.createElement('canvas'); o.width = OUT; o.height = OUT;
    const g3 = o.getContext('2d'); g3.imageSmoothingQuality = 'high';
    g3.filter = 'contrast(1.12) saturate(1.1)';
    g3.drawImage(c, 0, 0, OUT, OUT);
    url = o.toDataURL('image/png');
  } catch { url = null; }
  rt.dispose();
  for (const o of hidden) o.visible = true;
  scene.background = bg; scene.fog = fog;
  if (url) cache.set(id, url);
  return url;
}
