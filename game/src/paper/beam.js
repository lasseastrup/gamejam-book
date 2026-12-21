// Light you can see in the air: it comes out of the fold between two pages, as wide as they stand apart.
import * as THREE from 'three';
import { CLEAR } from '../core/gfx.js';

export class Fan {
  // z0..z1: where along the gutter. R: how far it reaches. n: how many sheets of it
  constructor({ z0 = -0.86, z1 = 0.88, R = 3.4, n = 9, col = [1.0, 0.54, 0.23] } = {}) {
    const P = [], A = [], I = [], U = 28, V = 10; for (let k = 0; k < n; k++) for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { P.push(0, 0, z0 + (z1 - z0) * (n > 1 ? k / (n - 1) : 0.5)); A.push(i / U * 2 - 1, j / V, k * 7.3); }
    for (let k = 0; k < n; k++) for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = k * (U + 1) * (V + 1) + j * (U + 1) + i; I.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFan', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
    this.u = { uHalf: { value: 0.1 }, uR: { value: R }, uK: { value: 0 }, uCol: { value: new THREE.Color(...col) }, uT: { value: 0 }, uN: { value: n } };
    this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec3 aFan; uniform float uHalf, uR; varying vec3 vF; varying float vZ; void main() { vF = aFan; float a = aFan.x * uHalf, r = aFan.y * aFan.y * uR; vec4 p = modelViewMatrix * vec4(position + vec3(sin(a) * r, cos(a) * r, 0.0), 1.0); vZ = r; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform float uK, uHalf, uT, uN, uR; uniform vec3 uCol; varying vec3 vF; varying float vZ;
        float h(float x) { return fract(sin(x * 91.7) * 4375.5); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
        void main() { float a = vF.x, w = max(uHalf, 0.03); float ray = 0.55 + 0.9 * n1(a * w * 17.0 + vF.z + uT * 0.10) * n1(a * w * 41.0 - vF.z * 3.0 - uT * 0.16);
          float edge = 1.0 - smoothstep(0.72, 1.0, abs(a)); float far = exp(-vZ * 1.05) * (1.0 - smoothstep(0.55, 1.0, vZ / uR));
          float mote = 0.0; { vec2 q = vec2(a * w * vZ * 34.0 + vF.z, vZ * 34.0 - uT * 0.35 + vF.z); vec2 c = floor(q), f = fract(q) - 0.5; float r = h(c.x * 1.37 + c.y * 7.9 + vF.z); vec2 o = vec2(h(r + 0.3), h(r + 0.7)) - 0.5; mote = step(0.86, r) * smoothstep(0.10, 0.0, length(f - o * 0.7)) * (0.5 + 0.5 * sin(uT * 1.7 + r * 60.0)); }
          vec3 c = uCol * (uK / uN) * far * edge * (ray + mote * 5.0) * (0.30 / (w + 0.22)); gl_FragColor = vec4(c / (1.0 + max(c.r, max(c.g, c.b))), 0.0); }` }));
    this.g.layers.set(CLEAR); this.g.frustumCulled = false; this.g.renderOrder = 200; this.g.userData.keep = true; this.g.visible = false;
  }
  set(k, half, t) { this.g.visible = k > 0.002; this.u.uK.value = k; this.u.uHalf.value = half; this.u.uT.value = t; }
}
