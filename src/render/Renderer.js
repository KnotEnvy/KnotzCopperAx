// Renderer: WebGL2 + sRGB output + soft PCF shadows + post chain (AgX tonemapping inside PostFX).
// Owns the THREE.Scene, the Lighting rig and resize handling. Frame stats (all passes incl. shadow and post)
// are exposed as renderer.frameInfo = { calls, triangles } for __KCA.info().
import * as THREE from 'three';
import { PostFX } from './PostFX.js';
import { Lighting } from './Lighting.js';
import { installFog } from './fog.js';
import { shared, noiseTexture } from './shaderlib.js';
import { lookForActors } from './characterLook.js';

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

export class Renderer {
  constructor(game, container) {
    installNanGuard();
    installFog();
    noiseTexture();
    this.game = game;
    this.container = container;
    this.quality = game.quality;
    const webgl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: false });
    webgl.setPixelRatio(this.quality.pixelRatio);
    webgl.outputColorSpace = THREE.SRGBColorSpace;
    webgl.toneMapping = THREE.NoToneMapping; // AgX is applied in PostFX (HDR half-float chain)
    webgl.shadowMap.enabled = true;
    webgl.shadowMap.type = THREE.PCFShadowMap;
    webgl.info.autoReset = false;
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
  }

  setCamera(camera) {
    this.camera = camera;
    if (!this.post) {
      this.post = new PostFX(this.webgl, this.scene, camera, this.quality);
      this.lighting.post = this.post;
      this.post.applyLook(this.lighting.look || {});
    } else this.post.setCamera(camera);
    this.resize();
  }

  get exposure() { return this.post ? this.post.exposure : 1; }
  set exposure(v) { if (this.post) this.post.exposure = v; }

  resize() {
    const w = this.container.clientWidth || window.innerWidth, h = this.container.clientHeight || window.innerHeight;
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

  render(frameDt) {
    if (!this.camera) return;
    shared.uTime.value = this.game.realTime ?? this.game.time ?? 0;
    try { lookForActors(this.game.world); } catch (e) { /* cosmetic only */ }
    // Stage exposure × transient multiplier (magic darkening, flashes).
    if (this.post) this.post.exposure = (this.lighting.exposure ?? 1) * (this.exposureMul ?? 1);
    this.webgl.info.reset();
    if (this.post && this.postEnabled) this.post.render(frameDt);
    else this.webgl.render(this.scene, this.camera);
    this.frameInfo.calls = this.webgl.info.render.calls;
    this.frameInfo.triangles = this.webgl.info.render.triangles;
  }
}
