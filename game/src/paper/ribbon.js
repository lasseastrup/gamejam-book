// A long strip of paper standing on its edge, the way quilled paper does. It follows a line from its
// foot, and whatever is left over is rolled up at its end. A little is rolled up at the foot too, if
// it has a dot to stand on. Rolled up altogether it is a full stop.
import * as THREE from 'three';
import { paper } from '../core/material.js';
import { piece, cut, circ, ink } from './sheet.js';
const { sin, cos, PI, max, min, sqrt, atan2, hypot } = Math, smooth = x => x * x * (3 - 2 * x);

// the paper of it: n pieces long, laid out anew whenever it moves
export class Strip {
  constructor(n, L, { deep, color = ink.red, back = color, t = 0.007, thin = 0.5, mat } = {}) {
    Object.assign(this, { n, t, deep }); const V = (n + 1) * 8, P = new Float32Array(V * 3), N = new Float32Array(V * 3), U = new Float32Array(V * 2), C = new Float32Array(V * 4), E = new Float32Array(V), I = [], a = new THREE.Color(color), b = new THREE.Color(back);
    // eight corners at every step: two faces, and the two narrow edges with a way of facing of their own
    for (let i = 0; i <= n; i++) for (let k = 0; k < 8; k++) { const q = i * 8 + k, c = k % 4 < 2 ? a : b; C.set([c.r, c.g, c.b, thin], q * 4); E[q] = k > 3 ? -1 : 0; U.set([i / n * L, (k % 2) * deep + (k % 4 < 2 ? 0 : 1)], q * 2); }
    const quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let i = 0; i < n; i++) { const q = i * 8, r = q + 8; quad(q, q + 1, r + 1, r); quad(q + 2, r + 2, r + 3, q + 3); quad(q + 5, q + 7, r + 7, r + 5); quad(q + 4, r + 4, r + 6, q + 6); }
    const g = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 4], ['aEdge', E, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, z)); g.setIndex(I);
    this.g = piece(g, { mat: mat ?? paper({ thin: 0.34 }) }); this.g.frustumCulled = false;
  }
  // pts: [x, y, direction]. w(i): half its height there, z(i): how high its middle is, tw(i): how far it lies down on its left side
  lay(pts, w, z = () => 0, tw = null) {
    const { n, t } = this, g = this.g.geometry, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i <= n; i++) {
      const [x, y, a] = pts[i], f = tw ? tw(i) : 0, sf = sin(f), cf = cos(f), px = -sin(a), py = cos(a), nx = px * cf, ny = py * cf, nz = -sf, ux = px * sf, uy = py * sf, uz = cf, h = w(i), m = z(i);
      for (let q = 0; q < 8; q++) { const s = q % 4 < 2 ? t / 2 : -t / 2, k = q % 2 ? h : -h, j = i * 8 + q; P.setXYZ(j, x + nx * s + ux * k, y + ny * s + uy * k, m + nz * s + uz * k); if (q < 4) { const d = s > 0 ? 1 : -1; N.setXYZ(j, nx * d, ny * d, nz * d); } else { const d = k > 0 ? 1 : -1; N.setXYZ(j, ux * d, uy * d, uz * d); } }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  press(s) { this.g.scale.z = max(0.05, s); }
}

// line: points [x, y] from the foot to the tip. deep: how wide the strip is (towards the reader), pitch: how tightly it rolls
export class Ribbon extends Strip {
  constructor(line, { deep = 0.10, pitch = 0.0135, n = 300, side = 1, w1 = 1, foot = 0, ...o } = {}) {
    const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); super(n, s[s.length - 1], { deep, ...o });
    Object.assign(this, { pitch, side, foot, line, s, w1 }); this.L = this.len = s[s.length - 1]; this.end = [0, 0];
    // the far side of a roll is closed, or you'd see right through it
    this.shut = [0, 1].map(() => { const m = piece(cut(circ(1, 0, 0), { t: 0.001, flat: true, color: o.color ?? ink.red, thin: o.thin ?? 0.5, max: 2 }), { mat: this.g.material, noShadow: true }); m.position.z = -deep / 2 + 0.004; m.userData.noCheck = true; this.g.add(m); return m; }); this.draw(0);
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
    this.lay(pts, i => deep / 2 * (1 - (1 - this.w1) * i / n)); this.end = [cx + sway * e[1] * e[1], cy]; this.R = R; [[...this.end, R], [0, by, r0]].forEach(([x, y, r], i) => { const m = this.shut[i]; m.visible = r > 0.012; m.position.x = x; m.position.y = y; m.scale.set(max(1e-3, r - 0.004), max(1e-3, r - 0.004), 1); }); return this;
  }
}

// A full stop lying on the page: one strip, wound up tight. Somebody takes the loose end and pulls, and it is a comma.
// tail: the line the loose end is pulled along, from the right side of the coil. R: how big the coil is in the end
export class Coil extends Strip {
  constructor(tail, { R = 0.25, pitch = 0.022, deep = 0.15, n = 480, w1 = 0.4, ...o } = {}) {
    const s = [0]; for (let i = 1; i < tail.length; i++) s.push(s[i - 1] + hypot(tail[i][0] - tail[i - 1][0], tail[i][1] - tail[i - 1][1])); const T = s[s.length - 1]; super(n, T + PI * R * R / pitch, { deep, t: 0.013, ...o });
    Object.assign(this, { R1: R, R, pitch, line: tail, s, T, w1, tip: [0, 0, 0], high: deep / 2 });
    // it stands on a round of dark red, so no white looks up between its turns
    this.foot = piece(cut(circ(1, 0, 0), { t: 0.002, color: 0x6d120d, max: 2 }), { noShadow: true }); this.foot.position.z = 0.0015; this.foot.userData.noCheck = true; this.g.add(this.foot); this.draw(0);
  }
  at(q) { const S = this.s, l = this.line; q = max(0, min(this.T, q)); let i = 1; while (i < S.length - 1 && S[i] < q) i++; const k = (q - S[i - 1]) / max(1e-9, S[i] - S[i - 1]), a = l[i - 1], b = l[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[1] - a[1], b[0] - a[0])]; }
  // out: how much of the tail is out, 0..1. high: how high the hand holds its end
  draw(out, high = this.high, shake = 0) {
    this.out = out; this.high = high; const { n, pitch, deep, T, R1 } = this, L = T * out, R = this.R = sqrt(R1 * R1 + (T - L) * pitch / PI), m = n - max(6, Math.round(110 * out)), pts = [], d = R - R1; this.foot.scale.set(R - 0.012, R - 0.012, 1);
    for (let i = 0; i <= m; i++) { const r = 0.012 + (R - 0.012) * sqrt(i / m), th = 2 * PI * (R - r) / pitch; pts.push([cos(th) * r, sin(th) * r, th - PI / 2]); }
    for (let i = m + 1; i <= n; i++) { const q = (i - m) / (n - m), p = this.at(L * q), e = max(0, 1 - L * q / 0.35); pts.push([p[0] + d * e * e, p[1] + sin(q * PI) * shake, p[2]]); }
    const up = i => { const q = (i - m) / (n - m); if (q <= 0) return 0; const b = max(0, 1 - L * (1 - q) / min(0.30, L + 0.01)); return b * b * (3 - 2 * b); };
    // on its way the strip lies down on its side, so from above the tail is as bold as the dot
    const flat = i => { const q = (i - m) / (n - m); return q <= 0 ? 0 : -1.28 * min(1, L / 0.4) * smooth(min(1, q / 0.42)); }, wd = i => { const q = (i - m) / (n - m); return deep / 2 * (q <= 0 ? 1 : 1 - (1 - this.w1) * smooth(max(0, (q - 0.45) / 0.55))); };
    this.lay(pts, wd, i => { const f = flat(i), low = cos(f) * wd(i) + 0.012; return max(low, low + (high - low) * up(i)); }, flat); this.tip = [pts[n][0], pts[n][1], high]; return this;
  }
}
