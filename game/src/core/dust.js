// Dust. It hangs in the air of the room, sinks slowly, turns over and glints, and goes out of the way
// when a page comes past. It can only be seen where light falls on it.
import * as THREE from 'three';
import { U } from './material.js';
import { COMMON, IN_AIR, WINDOW } from './glsl.js';
import { CLEAR } from './gfx.js';
import { LATE } from './ultra.js';

const BOX = new THREE.Vector3(4.2, 1.9, 3.4);
export class Dust {
  constructor(gfx, n = 680) {
    this.gfx = gfx; const P = new Float32Array(n * 3), S = new Float32Array(n * 4); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n * 3; i++) P[i] = rnd(); for (let i = 0; i < n * 4; i++) S[i] = rnd();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(S, 4)); this.wind = new THREE.Vector3(); this.v = new THREE.Vector3(); this.at = 0; this.k = 0;
    const u = this.u = { uBox: { value: BOX }, uAt: { value: new THREE.Vector3() }, uWind: { value: this.wind }, uLens: { value: new THREE.Vector4() }, uK: { value: 1 } }; for (const k of ['uPre', 'uSunDir', 'uSunColor', 'uSunVP', 'uSunMap', 'uSunOn', 'uLampPos', 'uLampColor', 'uLampVP', 'uLampMap', 'uLampOn', 'uGlowPos', 'uGlowColor', 'uCookie', 'uWin', 'uTime']) u[k] = U[k];
    this.g = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, vertexShader: `
${COMMON}
uniform vec3 uSunDir, uSunColor, uLampPos, uLampColor, uBox, uAt, uWind; uniform vec4 uCookie; uniform mat4 uSunVP, uLampVP; uniform highp sampler2DShadow uSunMap, uLampMap; uniform float uSunOn, uLampOn, uTime, uK; uniform vec4 uGlowPos[4], uWin, uLens; uniform vec3 uGlowColor[4];
attribute vec4 aSeed; varying vec3 vC; varying float vSoft;
#ifdef LATE
uniform highp sampler2D uPre;
#endif
${WINDOW}${IN_AIR}
void main() {
  float t = uTime; vec3 h = uBox * 0.5, a = aSeed.xyz * 6.2832;
  vec3 p = position * uBox + vec3(0.10 * sin(t * 0.13 + a.x) + 0.04 * sin(t * 0.41 + a.y) + t * 0.010, 0.05 * sin(t * 0.17 + a.y) - t * 0.008 * (0.4 + aSeed.w), 0.10 * cos(t * 0.11 + a.z) + 0.03 * sin(t * 0.37 + a.x)) + uWind * (0.35 + aSeed.w);
  p = mod(p - uAt + h, uBox) - h; vec3 e = abs(p) / h; float in1 = (1.0 - smoothstep(0.82, 1.0, e.x)) * (1.0 - smoothstep(0.86, 1.0, e.y)) * (1.0 - smoothstep(0.82, 1.0, e.z)); p += uAt;
  vec4 v = viewMatrix * vec4(p, 1.0); float z = max(-v.z, 0.02); gl_Position = projectionMatrix * v; vec3 dir = normalize(p - cameraPosition), c = vec3(0.0);
  if (uSunOn > 0.5) c += uSunColor * inSun(p) * cookie(p) * shafts(p) * ahead(dot(dir, uSunDir));
  if (uLampOn > 0.5) { vec3 l = uLampPos - p; float r2 = dot(l, l); c += 0.7 * uLampColor / (r2 + 0.10) * inLamp(p) * ahead(dot(dir, l / sqrt(r2))); }
  for (int k = 0; k < 4; k++) { vec3 l = uGlowPos[k].xyz - p; float R = uGlowPos[k].w, r2 = dot(l, l), f = max(1.0 - r2 / (R * R), 0.0); c += uGlowColor[k] * f * f / (1.0 + r2 * 22.0); }
  float r0 = (0.0009 + 0.0014 * aSeed.x * aSeed.x) * projectionMatrix[1][1] * 0.5 * uLens.z / z, co = clamp(abs(z - uLens.x) / z * uLens.y * uLens.z * 2.0, 0.0, uLens.z * 0.020), R = sqrt(r0 * r0 + co * co + 0.6);
  float glint = pow(abs(sin(t * (0.25 + 0.9 * aSeed.z) + aSeed.w * 40.0)), 14.0);                     // a flake that turns over
  float k = min(r0 * r0 / (R * R), 1.0); k = mix(k, sqrt(k), 0.13);
  vSoft = clamp(1.2 / R, 0.16, 1.0); vC = c * uK * in1 * k * (0.35 + 3.2 * glint * vSoft) * smoothstep(0.10, 0.45, z); gl_PointSize = R * 2.0 + 1.0;
#ifdef LATE
  { float w = textureLod(uPre, gl_Position.xy / gl_Position.w * 0.5 + 0.5, 0.0).w; vC *= w > 0.0 ? smoothstep(-0.02, 0.01, w - z) : 1.0; }      // it is drawn when everything else is done, so it has to look for itself what it is behind
#endif
  if (max(vC.r, max(vC.g, vC.b)) < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`, fragmentShader: `
varying vec3 vC; varying float vSoft;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = 1.0 - smoothstep(1.0 - vSoft, 1.0, d); if (a <= 0.0) discard; vec3 c = vC * a * mix(0.85 + 0.35 * d, 1.0, vSoft);
#ifdef LATE
  gl_FragColor = vec4(c, 0.0); return;
#endif
  gl_FragColor = vec4(c / (1.0 + max(c.r, max(c.g, c.b))), 0.0); }` }));
    this.g.layers.set(CLEAR); this.g.frustumCulled = false; this.g.renderOrder = 190; gfx.scene.add(this.g); gfx.others.push(u => this.dress(u));
  }
  // in ultra it is drawn last of all (see LATE)
  dress(late) {
    if (late === !!this.late) return; this.late = late; const m = this.g.material; m.defines = late ? { LATE: '' } : {}; m.blendSrc = late ? THREE.OneFactor : THREE.OneMinusDstColorFactor; m.needsUpdate = true; this.g.layers.set(late ? LATE : CLEAR);
  }
  // at: how far the book is open. A page on its way pushes the air along
  tick(dt, at) {
    const G = this.gfx, late = !!G.x; this.dress(late);
    const c = G.cam, w = this.v, d = Math.max(-6, Math.min(6, (at - this.at) / Math.max(dt, 1e-3))); this.at = at; w.x += (-d * 0.22 - w.x) * Math.min(1, dt * 2.2); w.y += (Math.abs(d) * 0.10 - w.y) * Math.min(1, dt * 2.0); w.z += (Math.abs(d) * 0.05 - w.z) * Math.min(1, dt * 1.6); this.wind.addScaledVector(w, dt);
    const u = this.u, f = Math.min(G.focus, 2.4) * 0.72; c.getWorldDirection(u.uAt.value).multiplyScalar(f).add(c.position); u.uAt.value.y = BOX.y * 0.5 - 0.02; u.uLens.value.set(G.focus, G.aperture, late ? G.H >> 1 : G.H, 0); u.uK.value = Math.min(G.look.air, 4) * 0.85; this.g.visible = u.uK.value > 0.001 && !G.noAir;
  }
}
