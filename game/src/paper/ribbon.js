// A long strip of paper standing on its edge, the way quilled paper does. It follows a line from its
// foot, and whatever is left over is rolled up at its end. A little is rolled up at the foot too, if
// it has a dot to stand on. Rolled up altogether it is a full stop.
import * as THREE from 'three';
import { paper } from '../core/material.js';
import { piece, ink } from './sheet.js';
const { sin, cos, PI, max, min, sqrt, atan2, hypot } = Math;

// line: points [x, y] from the foot to the tip. deep: how wide the strip is (towards the reader), pitch: how tightly it rolls
export class Ribbon {
  constructor(line, { deep = 0.10, color = ink.red, back = color, pitch = 0.0135, n = 300, side = 1, t = 0.007, thin = 0.5, w1 = 1, foot = 0 } = {}) {
    Object.assign(this, { deep, pitch, n, side, t, foot }); const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); this.line = line; this.s = s; this.L = s[s.length - 1]; this.len = this.L;
    const V = (n + 1) * 4, P = new Float32Array(V * 3), N = new Float32Array(V * 3), U = new Float32Array(V * 2), C = new Float32Array(V * 4), E = new Float32Array(V), I = [], a = new THREE.Color(color), b = new THREE.Color(back);
    for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) { const q = i * 4 + k, c = k < 2 ? a : b; C.set([c.r, c.g, c.b, thin], q * 4); U.set([i / n * this.L, (k % 2) * deep + k], q * 2); }
    for (let i = 0; i < n; i++) { const q = i * 4; I.push(q, q + 4, q + 5, q, q + 5, q + 1, q + 2, q + 7, q + 6, q + 2, q + 3, q + 7, q, q + 2, q + 6, q, q + 6, q + 4, q + 1, q + 5, q + 7, q + 1, q + 7, q + 3); }
    const g = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 4], ['aEdge', E, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, z)); g.setIndex(I); this.w1 = w1;
    this.g = piece(g, { mat: paper({ thin: 0.34 }) }); this.g.frustumCulled = false; this.end = [0, 0]; this.draw(0);
  }
  at(s) { const S = this.s, l = this.line; s = max(0, min(this.L, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / max(1e-9, S[i] - S[i - 1]), a = l[i - 1], b = l[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[1] - a[1], b[0] - a[0])]; }
  // k: how much of it is rolled up. sway: bends the standing part
  draw(k, sway = 0) {
    this.k = k; const { n, side, t, deep, pitch, foot } = this, L = this.L, out = L * (1 - k), e = this.at(out), all = PI * foot * foot / pitch;
    let r0 = foot, R = 0; for (let i = 0; i < 6; i++) { R = sqrt(max(0, L * k + all - PI * r0 * r0 / pitch) * pitch / PI); r0 = max(0, min(foot, e[1] + (cos(e[2]) - 1) * R)); }       // the roll coming down takes the foot with it
    const pts = [], turns = R / pitch, n0 = foot ? Math.round(n * 0.22 * (r0 / foot)) : 0, m = n0 + max(3, Math.round((n - n0) * (1 - 0.78 * min(1, R / 0.06)))), bx = r0 * side, by = max(r0, R - (e[1] + cos(e[2]) * R * side)), cx = bx + e[0] - sin(e[2]) * R * side, cy = by + e[1] + cos(e[2]) * R * side;
    for (let i = 0; i <= n; i++) {
      let x, y, a; if (i < n0) { const r = r0 * sqrt(i / n0), th = 2 * PI * (r - r0) / pitch * side; x = cos(th) * r * side; y = by + sin(th) * r * side; a = th + PI / 2; }
      else if (i <= m) { [x, y, a] = this.at(out * (i - n0) / (m - n0)); x += bx; y += by; x += sway * y * y; }
      else { const f = (i - m) / (n - m), r = R * sqrt(max(0, 1 - f)), th = e[2] - side * PI / 2 + side * 2 * PI * (turns - r / pitch); x = cx + cos(th) * r + sway * e[1] * e[1]; y = cy + sin(th) * r; a = th + side * PI / 2; } pts.push([x, y, a]);
    }
    const g = this.g.geometry, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i <= n; i++) { const [x, y, a] = pts[i], nx = -sin(a), ny = cos(a), w = deep / 2 * (1 - (1 - this.w1) * i / n); for (let q = 0; q < 4; q++) { const f = q < 2 ? 1 : -1, z = q % 2 ? w : -w; P.setXYZ(i * 4 + q, x + nx * t / 2 * f, y + ny * t / 2 * f, z); N.setXYZ(i * 4 + q, nx * f, ny * f, 0); } }
    P.needsUpdate = N.needsUpdate = true; this.end = [cx + sway * e[1] * e[1], cy]; this.R = R; return this;
  }
  press(s) { this.g.scale.z = max(0.05, s); }
}
