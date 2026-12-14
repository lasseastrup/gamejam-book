// The finish on every frame, like a photo of a real pop-up book: a soft glow
// round bright things, the far table and the near edge a little out of focus,
// a warm grade, a vignette and a breath of film grain.
// The scene is drawn into an HDR target; a chain of small blurs makes the glow
// and the out-of-focus copy; one last pass mixes it all and tone-maps.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// dual-filter blur: a cheap, wide, smooth blur over a chain of halvings
const DOWN = /* glsl */`
uniform sampler2D src; uniform vec2 texel;
varying vec2 vUv;
void main() {
  vec2 o = texel;
  vec4 s = texture2D(src, vUv) * 4.0;
  s += texture2D(src, vUv - o) + texture2D(src, vUv + o);
  s += texture2D(src, vUv + vec2(o.x, -o.y)) + texture2D(src, vUv - vec2(o.x, -o.y));
  gl_FragColor = s / 8.0;
}`;
const UP = /* glsl */`
uniform sampler2D src; uniform sampler2D add; uniform vec2 texel; uniform float mixAdd;
varying vec2 vUv;
void main() {
  vec2 o = texel;
  vec4 s = texture2D(src, vUv + vec2(-2.0 * o.x, 0.0)) + texture2D(src, vUv + vec2(2.0 * o.x, 0.0));
  s += texture2D(src, vUv + vec2(0.0, 2.0 * o.y)) + texture2D(src, vUv + vec2(0.0, -2.0 * o.y));
  s += (texture2D(src, vUv + o) + texture2D(src, vUv - o) + texture2D(src, vUv + vec2(o.x, -o.y)) + texture2D(src, vUv - vec2(o.x, -o.y))) * 2.0;
  gl_FragColor = mix(s / 12.0, texture2D(add, vUv), mixAdd);
}`;

const FINAL = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tSoft; uniform sampler2D tBlur; uniform sampler2D tGlow;
uniform float glow, focus, exposure, vignette, grain, time, warm;
uniform vec2 aspect;
varying vec2 vUv;

// Khronos PBR Neutral: keeps the paint colours true while it rolls off highlights
vec3 neutral(vec3 c) {
  const float start = 0.76, desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  const float d = 1.0 - start;
  float np = 1.0 - d * d / (peak + d - start);
  c *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}
vec3 toSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  // focus: the book is sharp; the far table (top) and the very front soften
  float far = smoothstep(0.66, 0.98, vUv.y), near = smoothstep(0.1, 0.0, vUv.y);
  float f = clamp(far * 1.0 + near * 0.6, 0.0, 1.0) * focus;
  vec3 soft = texture2D(tSoft, vUv).rgb, blur = texture2D(tBlur, vUv).rgb;
  c = mix(c, mix(soft, blur, smoothstep(0.35, 1.0, f)), smoothstep(0.0, 0.45, f));
  // glow: everything bleeds a little light, bright things more
  vec3 g = texture2D(tGlow, vUv).rgb;
  c += g * glow + max(g - 0.9, 0.0) * glow * 2.0;
  c *= exposure;
  // warm grade: amber in the lights, a little brown lift in the darks
  c *= mix(vec3(1.0), vec3(1.05, 0.99, 0.9), warm);
  c += vec3(0.012, 0.007, 0.002) * warm;
  c = neutral(c);
  // vignette, a touch oval, heavier in the corners
  vec2 q = (vUv - 0.5) * aspect;
  float v = smoothstep(0.95, 0.28, length(q));
  c *= mix(1.0 - vignette, 1.0, v);
  c = toSRGB(c);
  c += (hash(vUv * 1000.0 + fract(time) * 37.0) - 0.5) * grain;
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.enabled = true;
    const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.down = [1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, rtOpts));
    this.up = [1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, rtOpts));
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri);
    this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.mDown = mat(DOWN, { src: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mUp = mat(UP, { src: { value: null }, add: { value: null }, texel: { value: new THREE.Vector2() }, mixAdd: { value: 0.5 } });
    this.mFinal = mat(FINAL, {
      tScene: { value: this.scene.texture }, tSoft: { value: null }, tBlur: { value: null }, tGlow: { value: null },
      glow: { value: 0.16 }, focus: { value: 0.85 }, exposure: { value: 1 }, vignette: { value: 0.42 }, grain: { value: 0.018 },
      time: { value: 0 }, warm: { value: 1 }, aspect: { value: new THREE.Vector2(1.25, 1) },
    });
    this.u = this.mFinal.uniforms;
  }

  setSize(w, h) {
    this.w = w; this.h = h;
    this.scene.setSize(w, h);
    let dw = w, dh = h;
    for (const rt of this.down) { dw = Math.max(1, dw >> 1); dh = Math.max(1, dh >> 1); rt.setSize(dw, dh); }
    this.up.forEach((rt, i) => rt.setSize(this.down[i].width, this.down[i].height));
    this.u.aspect.value.set(1.25 * w / h / (16 / 9), 1);
  }

  _pass(m, target) {
    this.quad.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.cam);
  }

  render(scene, camera, time = 0) {
    const r = this.r;
    if (!this.enabled) { r.setRenderTarget(null); r.render(scene, camera); return; }
    r.setRenderTarget(this.scene);
    r.render(scene, camera);
    // down the chain: 1/2, 1/4, 1/8, 1/16
    let src = this.scene;
    for (const rt of this.down) {
      this.mDown.uniforms.src.value = src.texture;
      this.mDown.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      this._pass(this.mDown, rt);
      src = rt;
    }
    // and back up to 1/2, mixing each level in
    for (let i = 2; i >= 0; i--) {
      this.mUp.uniforms.src.value = src.texture;
      this.mUp.uniforms.add.value = this.down[i].texture;
      this.mUp.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      this.mUp.uniforms.mixAdd.value = 0.45;
      this._pass(this.mUp, this.up[i]);
      src = this.up[i];
    }
    this.u.tSoft.value = this.down[0].texture;   // 1/2: slightly soft
    this.u.tBlur.value = this.up[1].texture;     // 1/4: well out of focus
    this.u.tGlow.value = this.up[0].texture;     // all levels: the glow
    this.u.time.value = time;
    this._pass(this.mFinal, null);
  }
}
