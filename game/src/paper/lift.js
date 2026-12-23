// What it takes to hold somebody up: a pair of red paper arms, and a pleated strip at the small of a back.
import * as THREE from 'three';
import { cut, circ, piece, ink } from './sheet.js';
import { sheet, at } from './kit.js';
const { min, max, abs } = Math;

// A strip of paper folded like a fan, each panel a flat one. It never stretches: what it loses in length it gains in depth
class Fan {
  constructor(n, l, { w = 0.11, w1 = w, color = ink.red } = {}) {
    Object.assign(this, { n, l, w, w1 }); const N = n * 8, c = new THREE.Color(color), P = new Float32Array(N * 3), C = new Float32Array(N * 4), U = new Float32Array(N * 2), I = []; for (let i = 0; i < N; i++) C.set([c.r, c.g, c.b, 1.1], i * 4);
    for (let i = 0; i < n; i++) for (const s of [0, 4]) { const o = i * 8 + s; for (let k = 0; k < 4; k++) { U[(o + k) * 2] = (k & 1) * w; U[(o + k) * 2 + 1] = (i + (k >> 1)) * l; } s ? I.push(o, o + 3, o + 1, o, o + 2, o + 3) : I.push(o, o + 1, o + 3, o, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(N), 1)); g.setIndex(I); this.g = piece(g, { name: 'fan' }); this.g.frustumCulled = false;
  }
  // from a to b, the strip lying across at the angles ra and rb
  set(ax, ay, bx, by, ra = 0, rb = 0) {
    const { n, l, w, w1 } = this, q = Math.hypot(bx - ax, by - ay) / n, d = Math.sqrt(max(0.0025 ** 2, l * l - q * q)) / 2, P = this.g.geometry.attributes.position, N = this.g.geometry.attributes.normal, at = i => { const v = i / n, r = ra + (rb - ra) * v * v, h = (w + (w1 - w) * v) / 2, x = ax + (bx - ax) * v, y = ay + (by - ay) * v, c = Math.cos(r) * h, s = Math.sin(r) * h; return [x - c, y - s, x + c, y + s, i % 2 ? d : -d]; };
    let a = at(0); for (let i = 0; i < n; i++) { const b = at(i + 1), ex = a[2] - a[0], ey = a[3] - a[1], ux = (b[0] + b[2] - a[0] - a[2]) / 2, uy = (b[1] + b[3] - a[1] - a[3]) / 2, uz = b[4] - a[4]; let nx = ey * uz, ny = -ex * uz, nz = ex * uy - ey * ux; const k = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= k; ny *= k; nz *= k;
      for (const [o, s] of [[i * 8, 1], [i * 8 + 4, -1]]) { const t = 0.0012 * s; P.setXYZ(o, a[0] + nx * t, a[1] + ny * t, a[4] + nz * t); P.setXYZ(o + 1, a[2] + nx * t, a[3] + ny * t, a[4] + nz * t); P.setXYZ(o + 2, b[0] + nx * t, b[1] + ny * t, b[4] + nz * t); P.setXYZ(o + 3, b[2] + nx * t, b[3] + ny * t, b[4] + nz * t); for (let j = 0; j < 4; j++) N.setXYZ(o + j, nx * s, ny * s, nz * s); } a = b; }
    P.needsUpdate = N.needsUpdate = true;
  }
}

// your own two arms, seen from where you stand: a hand and a forearm, an elbow with a paper fastener through it, and a pleated sleeve that reaches from the page to
// the elbow, however high you lift. When they let go they bend at the elbow and lie down on the page, open, to the left and to the right
export class Arms {
  constructor(S, v, { h = 0.60, lean = 0.36, fore = 0.27, foot = 0.45, deep = 0.9 } = {}) {
    Object.assign(this, { S, lean, fore, foot }); const k = h / 0.6, w = h * 0.7715, red = 0xc2282a;
    this.both = [-1, 1].map(s => {
      const host = s < 0 ? v.left : v.right, g = new THREE.Group(), f = S.person('your-arms', h, { half: s, tint: ink.red, deep, above: 0.52 * k - fore }); f.position.set(-s * w * 0.265, -0.52 * k, 0); g.add(f);
      const dome = sheet(28, 7, (u, q) => { const a = u * 2 * Math.PI, r = 0.0610 * k * q; return [-r * Math.cos(a), r * Math.sin(a), 0.030 * Math.sqrt(max(0, 1 - q * q))]; }, { color: red, close: true }), el = piece([at(dome, 0, -fore, 0), at(cut(circ(0.012, 0, 0), { color: ink.gold, t: 0.006, z: 0.030 }), 0, -fore)]); g.add(el);
      const fan = new Fan(26, 0.0232, { w: 0.124 * k, w1: 0.108 * k, color: red }); S.put(host, fan.g, { z: 0.0135 }); S.put(host, g, { z: 0.029 }); return { g, f, el, fan, s };
    });
  }
  // x: how far apart the hands are, y: how high, lean: how far the elbows are out. rest: how far they have lain down
  set(x, y, lean = this.lean, rest = 0) {
    const F = this.fore, a = 1 - (1 - rest) ** 1.6, L = lean + (-1.43 - lean) * rest, ex = x + F * Math.sin(lean), ey = max(0.064, y - F * Math.cos(lean)), X = ex + (0.455 - ex) * a, Y = ey + (0.076 - ey) * a;
    for (const q of this.both) { q.g.position.set(q.s * (X - F * Math.sin(L)), Y + F * Math.cos(L), q.g.position.z); q.g.rotation.z = q.s * L; q.fan.set(q.s * this.foot, 0, q.s * X, Y, 0, q.s * lean * (1 - rest) * min(1, Y * 5)); }
  }
}

// a strip folded like a fan, from the page to whatever it carries
export class Spring {
  constructor(b, { n = 26, w = 0.026, color = ink.white, gap = 0.002 } = {}) {
    this.n = n; this.y = -1; this.strips = (b.L ? [-1, 1] : [0]).map(s => { const m = piece(sheet(1, n, (u, v) => [s ? s * (gap + u * w) : (u - 0.5) * 2 * w, v, 0], { t: 0.003, color })); m.frustumCulled = false; (s < 0 ? b.L : s ? b.R : b).add(m); return { m, P: m.geometry.attributes.position, b: m.geometry.attributes.position.array.slice() }; }); b.parts?.push(...this.strips.map(q => q.m));
  }
  set(y) { if (abs(y - this.y) < 1e-4) return; this.y = y; for (const { m, P, b } of this.strips) { for (let i = 0; i < P.count; i++) { const v = b[i * 3 + 1], q = Math.round(v * this.n); P.setXYZ(i, b[i * 3], v * y, b[i * 3 + 2] + (q % 2 ? 1 : -1) * min(0.022, 0.016 / max(0.25, y))); } P.needsUpdate = true; m.geometry.computeVertexNormals(); } }
}
