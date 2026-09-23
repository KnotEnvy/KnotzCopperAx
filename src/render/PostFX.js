// Post chain (pmndrs postprocessing): Render → [CA pulse] → [Exposure → Bloom → AgX tonemap → Grade → Vignette] → SMAA.
// Quality presets from core/config QUALITY. Look-dev owns this file; the public knobs are:
//   post.exposure, post.bloom (BloomEffect), post.grade.set({ saturation, contrast, lift, gain, tint, split }),
//   post.vignette (VignetteEffect), post.pulse({ ca, flash, desat, duration }) for magic/boss hits.
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode,
  VignetteEffect, SMAAEffect, SMAAPreset, Effect, BlendFunction, ChromaticAberrationEffect,
} from 'postprocessing';

const EXPOSURE_FRAG = /* glsl */`
uniform float exposure;
uniform vec3 flashColor;
uniform float flash;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * exposure;
  c = mix(c, flashColor, clamp(flash, 0.0, 1.0));
  outputColor = vec4(c, inputColor.a);
}`;

class ExposureEffect extends Effect {
  constructor() {
    super('ExposureEffect', EXPOSURE_FRAG, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map([['exposure', new THREE.Uniform(1)], ['flashColor', new THREE.Uniform(new THREE.Color(1, 1, 1))], ['flash', new THREE.Uniform(0)]]),
    });
  }
}

// Post-tonemap grade in display space: lift/gain, saturation, contrast, split toning, desaturation pulse.
const GRADE_FRAG = /* glsl */`
uniform float saturation;
uniform float contrast;
uniform vec3 lift;
uniform vec3 gain;
uniform vec3 shadowTint;
uniform vec3 highlightTint;
uniform float splitAmount;
uniform float desat;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  c = c * gain + lift * (1.0 - c);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 split = mix(shadowTint, highlightTint, smoothstep(0.1, 0.9, l));
  c = mix(c, c * split * 2.0, splitAmount);
  c = (c - 0.5) * contrast + 0.5;
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, saturation * (1.0 - desat));
  outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
}`;

class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', GRADE_FRAG, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map([
        ['saturation', new THREE.Uniform(1.08)], ['contrast', new THREE.Uniform(1.06)],
        ['lift', new THREE.Uniform(new THREE.Vector3(0.0, 0.0, 0.0))], ['gain', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['shadowTint', new THREE.Uniform(new THREE.Vector3(0.46, 0.49, 0.56))], ['highlightTint', new THREE.Uniform(new THREE.Vector3(0.56, 0.5, 0.44))],
        ['splitAmount', new THREE.Uniform(0.18)], ['desat', new THREE.Uniform(0)],
      ]),
    });
  }
  set(o = {}) {
    const u = this.uniforms;
    if (o.saturation !== undefined) u.get('saturation').value = o.saturation;
    if (o.contrast !== undefined) u.get('contrast').value = o.contrast;
    if (o.lift) u.get('lift').value.fromArray(o.lift);
    if (o.gain) u.get('gain').value.fromArray(o.gain);
    if (o.shadowTint) u.get('shadowTint').value.fromArray(o.shadowTint);
    if (o.highlightTint) u.get('highlightTint').value.fromArray(o.highlightTint);
    if (o.split !== undefined) u.get('splitAmount').value = o.split;
  }
}

export class PostFX {
  constructor(renderer, scene, camera, quality) {
    this.renderer = renderer;
    this.quality = quality;
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.exposureFx = new ExposureEffect();
    this.bloom = new BloomEffect({ mipmapBlur: true, intensity: 0.85, luminanceThreshold: 0.92, luminanceSmoothing: 0.2, radius: 0.72, resolutionScale: quality.bloomResolution });
    this.tonemap = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    this.grade = new GradeEffect();
    this.vignette = new VignetteEffect({ offset: 0.32, darkness: 0.52 });
    this.ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0, 0), radialModulation: true, modulationOffset: 0.3 });
    const fx = [this.exposureFx];
    if (quality.bloom) fx.push(this.bloom);
    fx.push(this.tonemap, this.grade, this.vignette);
    // The CA pulse pass sits BEFORE the main pass (it works fine on HDR input) so the pass that renders to screen
    // (main or SMAA) is always enabled. pmndrs only routes the LAST added pass to the screen; toggling a final
    // pass off would leave the canvas black (this bit quality=low, which has no SMAA pass).
    this.caPass = new EffectPass(camera, this.ca);
    this.caPass.enabled = false;
    this.composer.addPass(this.caPass);
    this.mainPass = new EffectPass(camera, ...fx);
    this.composer.addPass(this.mainPass);
    if (quality.smaa) {
      this.smaa = new SMAAEffect({ preset: SMAAPreset.HIGH });
      this.composer.addPass(new EffectPass(camera, this.smaa));
    }
    this._pulse = null;
  }

  get exposure() { return this.exposureFx.uniforms.get('exposure').value; }
  set exposure(v) { this.exposureFx.uniforms.get('exposure').value = v; }

  /** Short screen pulse for impacts / magic: { ca: 0..0.01, flash: 0..1, flashColor, desat: 0..1, duration: s } */
  pulse({ ca = 0.004, flash = 0, flashColor = null, desat = 0, duration = 0.25 } = {}) {
    this._pulse = { ca, flash, desat, duration, t: 0 };
    if (flashColor) this.exposureFx.uniforms.get('flashColor').value.set(flashColor);
  }

  setCamera(camera) {
    this.renderPass.mainCamera = camera;
    for (const p of this.composer.passes) if (p.mainCamera !== undefined) p.mainCamera = camera;
  }

  setSize(w, h) { this.composer.setSize(w, h); }

  render(frameDt) {
    const p = this._pulse;
    if (p) {
      p.t += frameDt;
      const k = Math.max(0, 1 - p.t / p.duration);
      const e = k * k;
      this.ca.offset.set(p.ca * e, p.ca * e * 0.6);
      this.caPass.enabled = p.ca > 0 && e > 0.001;
      this.exposureFx.uniforms.get('flash').value = p.flash * e;
      this.grade.uniforms.get('desat').value = p.desat * e;
      if (k <= 0) { this._pulse = null; this.caPass.enabled = false; }
    }
    this.composer.render(frameDt);
  }

  dispose() { this.composer.dispose(); }
}
