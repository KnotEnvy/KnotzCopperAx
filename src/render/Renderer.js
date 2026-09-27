// Renderer: WebGL2 + sRGB output + soft PCF shadows + post chain (AgX tonemapping inside PostFX).
// Owns the THREE.Scene, the Lighting rig and resize handling. Frame stats (all passes incl. shadow and post)
// are exposed as renderer.frameInfo = { calls, triangles } for __KCA.info().
import * as THREE from 'three';
import { PostFX } from './PostFX.js';
import { Lighting } from './Lighting.js';
import { installFog } from './fog.js';
import { shared, noiseTexture } from './shaderlib.js';
import { lookForActors } from './characterLook.js';
import { installPerfProbe } from './perfProbe.js';
import { ProgramGuard } from './programGuard.js';

/**
 * NaN/Inf guard for every built-in material: a single NaN pixel (degenerate normal, 0/0 in a light falloff)
 * gets smeared across the whole frame by the bloom mip chain and the screen flashes black. Clamp + scrub the
 * lit colour before it is written. Custom ShaderMaterials (sky, particles) must guard themselves.
 */
let nanGuardInstalled = false;
export function installNanGuard() {
  if (nanGuardInstalled) return;
  nanGuardInstalled = true;
  THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace(
    'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
    'outgoingLight = ( any( isnan( outgoingLight ) ) || any( isinf( outgoingLight ) ) ) ? vec3( 0.0 ) : min( outgoingLight, vec3( 16384.0 ) );\n' +
    'gl_FragColor = vec4( outgoingLight, clamp( diffuseColor.a, 0.0, 1.0 ) );',
  );
}

/**
 * Dark-light skip (perf-1650): three shades EVERY point/directional light for every lit fragment, even at intensity 0
 * or far outside a point light's cutoff distance. The game keeps many lights parked at 0 (vfx pop pool, the spell
 * light, stage fire lights between flickers, the program guard's light-budget pads) and its point lights are small
 * (≤ 2.6–14 m), so most of that work adds exactly 0. Skip a point light when its colour is black or the fragment is
 * beyond its cutoff (three's attenuation is exactly 0 there), and a directional light when its colour is black.
 * Output is identical; measured −2.2 ms GPU at 1080p in stage 1 for the pads alone. &lightskip=0 disables (A/B).
 */
let lightSkipInstalled = false;
export function installLightSkip() {
  if (lightSkipInstalled) return;
  lightSkipInstalled = true;
  let src = THREE.ShaderChunk.lights_fragment_begin;
  const cut = (hdr) => { const a = src.indexOf(hdr); const b = src.indexOf('#pragma unroll_loop_end', a); return a < 0 || b < 0 ? null : [a, b]; };
  const wrap = (hdr, head, cond) => {
    const r = cut(hdr); if (!r) return false;
    let sec = src.slice(r[0], r[1]);
    const h = sec.indexOf(head); const e = sec.lastIndexOf('RE_Direct(');
    if (h < 0 || e < 0) return false;
    const eEnd = sec.indexOf(';', e) + 1;
    sec = sec.slice(0, h) + `if ( ${cond} ) {\n\t\t` + sec.slice(h, eEnd) + '\n\t\t}' + sec.slice(eEnd);
    src = src.slice(0, r[0]) + sec + src.slice(r[1]);
    return true;
  };
  const okP = wrap('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', 'getPointLightInfo(',
    'dot( pointLight.color, vec3( 1.0 ) ) > 0.0 && ( pointLight.distance <= 0.0 || length( pointLight.position - geometryPosition ) < pointLight.distance )');
  const okD = wrap('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', 'getDirectionalLightInfo(', 'dot( directionalLight.color, vec3( 1.0 ) ) > 0.0');
  if (okP || okD) THREE.ShaderChunk.lights_fragment_begin = src;
  if (!okP || !okD) console.warn('[perf] light-skip patch: chunk layout changed (point ' + okP + ', dir ' + okD + ')');
}

export class Renderer {
  constructor(game, container) {
    installNanGuard();
    if (!(game.params && game.params.get && game.params.get('lightskip') === '0')) installLightSkip();
    installFog();
    noiseTexture();
    this.game = game;
    this.container = container;
    this.quality = game.quality;
    const webgl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: false });
    webgl.setPixelRatio(1); // real ratio set by resize() (pixel budget × render scale × DRS)
    webgl.outputColorSpace = THREE.SRGBColorSpace;
    webgl.toneMapping = THREE.NoToneMapping; // AgX is applied in PostFX (HDR half-float chain)
    webgl.shadowMap.enabled = true;
    webgl.shadowMap.type = THREE.PCFShadowMap;
    webgl.info.autoReset = false;
    // perf-1650: three's shader-error check does 3–4 synchronous GL round trips (getProgramInfoLog…) on the first use
    // of every program, each one draining the GPU process queue on the main thread. Keep it for &debug=1 only.
    webgl.debug.checkShaderErrors = !!(game.params && game.params.debug);
    webgl.domElement.id = 'game-canvas';
    container.appendChild(webgl.domElement);
    this.webgl = webgl;

    this.scene = new THREE.Scene();
    this.scene.name = 'world';
    /** Environment/stage geometry lives here so a stage can be torn down in one call. */
    this.envGroup = new THREE.Group(); this.envGroup.name = 'env';
    this.scene.add(this.envGroup);

    this.camera = null; // set by setCamera (CameraRig)
    this.lighting = new Lighting(webgl, this.scene, this.quality);
    this.post = null;
    this.postEnabled = !game.params.raw.has('nopost');
    this.frameInfo = { calls: 0, triangles: 0 };
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    try { this.perf = installPerfProbe(game, this); } catch (e) { this.perf = null; }
    // Dynamic resolution safety net (High: ≥ 0.85, Low: ≥ 0.67). Engages only on SUSTAINED missed-60 Hz frames
    // (> 20 % of the last ~1.5 s of gameplay over 20.5 ms; hitches, loads and menus are ignored), steps 0.075, and
    // recovers once < 4 % of ~5 s of frames miss.
    // Off in manual-clock captures and with &drs=0. renderer.drs.scale is readable (__KCA.game.renderer.drs).
    this.drs = { scale: 1, min: this.quality.drsMin ?? 1, win: [], lastChange: 0, changes: 0, off: !!(game.params.capture || (game.params.get && game.params.get('drs') === '0')) };
    /** Late shader programs link in the background instead of freezing the frame (render/programGuard.js). */
    this.guard = game.params.get && game.params.get('guard') === '0' ? null : new ProgramGuard(this);
  }

  setCamera(camera) {
    this.camera = camera;
    if (!this.post) {
      this.post = new PostFX(this.webgl, this.scene, camera, this.quality);
      this.lighting.post = this.post;
      this.post.applyLook(this.lighting.look || {});
      if (this.perf) this.perf.wrapPasses();
    } else this.post.setCamera(camera);
    this.resize();
  }

  get exposure() { return this.post ? this.post.exposure : 1; }
  set exposure(v) { if (this.post) this.post.exposure = v; }

  /** Drawing-buffer pixel ratio: DPR (capped by the preset) → ≤ quality.pixelBudget pixels → × renderScale × DRS. */
  pixelRatioFor(w, h) {
    const q = this.quality;
    let pr = q.pixelRatio || 1;
    if (q.pixelBudget && w * h * pr * pr > q.pixelBudget) pr = Math.sqrt(q.pixelBudget / (w * h));
    return pr * (q.renderScale || 1) * (this.drs ? this.drs.scale : 1);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth, h = this.container.clientHeight || window.innerHeight;
    const pr = this.pixelRatioFor(w, h);
    if (Math.abs(this.webgl.getPixelRatio() - pr) > 1e-4) this.webgl.setPixelRatio(pr);
    this.webgl.setSize(w, h, false);
    this.webgl.domElement.style.width = '100%';
    this.webgl.domElement.style.height = '100%';
    if (this.post) this.post.setSize(w, h);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    this.width = w; this.height = h;
  }

  /** Remove and dispose everything in envGroup (stage teardown). */
  clearEnv() {
    const g = this.envGroup;
    for (const c of [...g.children]) {
      g.remove(c);
      c.traverse((o) => {
        if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
        if (o.material && !o.userData.sharedMaterial) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
    }
  }

  /** Compile all shaders for the current scene (call before __KCA.ready). */
  async compile() {
    if (!this.camera) return;
    try { await this.webgl.compileAsync(this.scene, this.camera); } catch { this.webgl.compile(this.scene, this.camera); }
  }

  _updateDRS() {
    const d = this.drs, g = this.game;
    if (d.off || g.manual || !g.perf) return;
    const ms = g.perf.dt * 1000;
    if (!(ms > 0) || ms > 60) return; // hitches (loads, tab switches) are not a throughput signal
    // only gameplay frames count: never scale down because of the map/title/tally screens or a stage load
    if (g.warming || (g.flow && g.flow.state && g.flow.state !== 'stage') || (g.levels && g.levels.phase && g.levels.phase !== 'fight' && g.levels.phase !== 'go')) return;
    const now = performance.now();
    d.win.push(ms > 20.5 ? 1 : 0);
    if (d.win.length > 480) d.win.shift();
    if (now - d.lastChange < 2500) return;
    const n = d.win.length;
    if (n >= 90) {
      let over = 0; for (let i = n - 90; i < n; i++) over += d.win[i];
      if (over > 18 && d.scale > d.min + 1e-3) { d.scale = Math.max(d.min, d.scale - 0.075); this._drsApply(now); return; }
    }
    if (d.scale < 1 && n >= 300 && now - d.lastChange > 6000) { // headroom: < 4 % missed frames over the last ~5 s
      let over = 0; for (let i = n - 300; i < n; i++) over += d.win[i];
      if (over < 12) { d.scale = Math.min(1, d.scale + 0.075); this._drsApply(now); }
    }
  }

  _drsApply(now) { const d = this.drs; d.lastChange = now; d.win.length = 0; d.changes++; this.resize(); }

  render(frameDt) {
    if (!this.camera) return;
    this._updateDRS();
    shared.uTime.value = this.game.realTime ?? this.game.time ?? 0;
    try { lookForActors(this.game.world); } catch (e) { /* cosmetic only */ }
    // Stage exposure × transient multiplier (magic darkening, flashes).
    if (this.post) this.post.exposure = (this.lighting.exposure ?? 1) * (this.exposureMul ?? 1);
    if (this.guard) { try { this.guard.update(this.scene, this.camera, this.post && this.postEnabled && this.post.composer ? this.post.composer.inputBuffer : null, this.game.levels ? this.game.levels.stage : null); } catch (e) { /* never block a frame */ } }
    this.webgl.info.reset();
    const pf = this.perf;
    if (pf) pf.frameBegin();
    if (this.post && this.postEnabled) this.post.render(frameDt);
    else this.webgl.render(this.scene, this.camera);
    if (pf) pf.frameEnd();
    this.frameInfo.calls = this.webgl.info.render.calls;
    this.frameInfo.triangles = this.webgl.info.render.triangles;
  }
}
