// A quilt, sewn from everybody's clothes. Every patch is one sheet pressed into a cushion, with red thread along its edges.
import * as THREE from 'three';
import { cut, rect, circ, poly, piece, reseed, rr, rnd, warp, ink } from './sheet.js';
import { sheet } from './kit.js';
const { abs, PI } = Math;

// whose shirt it was
export const CLOTH = { dad: 0x5f9a63, mum: 0xe79ba2, you: 0xcf4438, person: 0xf1c13d, kid: 0xee8238, gk: 0x7fb4e2, linen: 0xfbf4e8, sheet: 0xefe4d2 };
const KIN = ['linen', 'you', 'mum', 'linen', 'person', 'dad', 'sheet', 'kid', 'linen', 'gk', 'person', 'linen', 'you', 'sheet', 'mum', 'kid', 'dad', 'linen', 'gk'];

// one patch, lying in the x-y plane with its middle at 0, 0. kind: 0 plain, 1 dots, 2 stripes, 3 checks
export function patch(w, d, who, { puff = 0.016, kind = 0, thread = 6 } = {}) {
  const color = CLOTH[who] ?? who, pale = who === 'linen' || who === 'sheet', up = (x, y) => puff * (1 - abs(2 * x / w) ** 3) * (1 - abs(2 * y / d) ** 3), lie = (g, z = 0) => warp(g, (x, y, q) => [x, y, q + z + up(x, y)]), over = pale ? 0xe9a3a8 : 0xfbf4e8;
  const out = [sheet(7, 7, (u, v) => { const x = (u - 0.5) * w, y = (v - 0.5) * d; return [x, y, up(x, y)]; }, { color, back: ink.white, thin: 0.6, t: 0.004 })];
  if (kind === 1) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) out.push(lie(cut(circ(0.013, (i - 1.5) * w * 0.22, (j - 1.5) * d * 0.22), { color: over, t: 0.003, seg: 8 }), 0.002));
  if (kind === 2) for (let i = 0; i < 4; i++) out.push(lie(cut(rect(w * 0.075, d * 0.92, (i - 1.5) * w * 0.23, -d * 0.46), { color: over, t: 0.003, max: 0.05 }), 0.002));
  if (kind === 3) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) out.push(lie(cut(rect(w * 0.22, d * 0.22, (i - 1.5) * w * 0.23, (j - 1.5) * d * 0.23 - d * 0.11), { color: over, t: 0.0025, max: 0.05 }), 0.002));
  // (the thread goes over the stripes and the checks, not through them)
  const top = kind > 1 ? 0.0048 : 0.002;
  if (thread) for (const s of [-1, 1]) { for (let i = 0; i < thread; i++) { const q = (i + 0.5) / thread - 0.5; out.push(lie(cut(rect(w / thread * 0.52, 0.0042, q * w * 0.94, s * (d / 2 - 0.013) - 0.002), { color: ink.red, t: 0.003 }), top)); } const m = Math.max(2, Math.round(thread * d / w)); for (let i = 0; i < m; i++) { const q = (i + 0.5) / m - 0.5; out.push(lie(cut(rect(0.0042, d / m * 0.52, s * (w / 2 - 0.013), q * d * 0.94 - d / m * 0.26), { color: ink.red, t: 0.003 }), top)); } }
  return out;
}
// A cogwheel of card: how far out its edge is, on average, and how deep it is cut. odd: where the other one has a cog, this one has a gap
export function cog(R, { n = 20, deep = 0.0095, odd = false, holes = [] } = {}) { return poly(Array.from({ length: n * 10 }, (_, i) => { const a = i / (n * 10) * 2 * PI, r = R + deep * Math.tanh(2.6 * Math.cos(n * a + (odd ? PI : 0))) / Math.tanh(2.6); return [Math.cos(a) * r, Math.sin(a) * r]; }), holes); }
// and a round blanket to lie on it, sewn from one piece of everybody. In the x-y plane, its middle at 0, 0.
// slit: how long the buttonhole across its middle is, in which a card can stand, lean and slide along
export function rosette(R, { n = 10, puff = 0.014, kin = KIN, slit = 0 } = {}) {
  const { sin, cos, min, max } = Math, w = 2 * PI / n, up = (x, y) => { const a = Math.atan2(y, x), r = Math.hypot(x, y), d = min(1, max(0, R - r) / 0.045), u = (((a / w) % 1) + 1) % 1; return puff * (1 - (1 - d) ** 2.4) * (1 - 0.62 * abs(2 * u - 1) ** 6 * min(1, r / 0.05)); }, lie = (g, z = 0) => warp(g, (x, y, q) => [x, y, q + z + up(x, y)]), out = [];
  for (let i = 0; i < n; i++) {
    const who = kin[i % kin.length], over = who === 'linen' || who === 'sheet' ? 0xe9a3a8 : 0xfbf4e8, a0 = i * w, am = a0 + w / 2;
    out.push(sheet(10, 12, (u, v) => { const a = a0 + w * (1 - u), r = 0.008 + (R - 0.008) * v; return [cos(a) * r, sin(a) * r, up(cos(a) * r, sin(a) * r)]; }, { color: CLOTH[who], back: ink.white, thin: 0.6, t: 0.0035 }));
    if (i % 3 === 1) for (const [q, r, k] of [[-0.25, 0.82, 0.0080], [0.25, 0.82, 0.0080], [0, 0.64, 0.0080], [0, 0.42, 0.0065]]) out.push(lie(cut(circ(k, cos(am + q * w) * R * r, sin(am + q * w) * R * r), { color: over, t: 0.003, seg: 10 }), 0.0014));
    if (i % 3 === 2) for (const q of [-0.28, 0, 0.28]) { const g = cut(rect(0.0075, R * 0.52, 0, R * 0.40), { color: over, t: 0.003, max: 0.02 }); g.rotateZ(am + q * w - PI / 2); out.push(lie(g, 0.0014)); }
    for (let k = 0; k < 7; k++) { if (slit && i % (n / 2) === 0 && R * (0.20 + k * 0.112) < slit / 2) continue; const g = cut(rect(0.0030, R * 0.070, 0, R * (0.20 + k * 0.112)), { color: ink.red, t: 0.003 }); g.rotateZ(a0 - PI / 2); out.push(lie(g, 0.0022)); }
  }
  if (slit) out.push(lie(cut(rect(slit, 0.0065, 0, -0.00325, 0.003), { color: 0x4a2f2a, t: 0.0012, max: 0.02 }), 0.0036), ...Array.from({ length: Math.round(slit / 0.0125) }, (_, i, a) => [-1, 1].map(s => lie(cut(rect(0.0024, 0.0085, -slit / 2 + slit * (i + 0.5) / Math.round(slit / 0.0125), s > 0 ? 0.0035 : -0.0120), { color: ink.red, t: 0.0024 }), 0.0032))).flat());
  return out;
}
// a fold of it, from x0 to x1 across the middle: whoever sits there has it up to the chest. Seen from both sides
export function tuck(x0, x1, { h = 0.046, r = 0.024, n = 3, kin = ['person', 'gk', 'mum', 'dad', 'kid', 'you'] } = {}) {
  const hump = (u, v, up = 0) => { const a = (v * 2 - 1) * 0.999, e = Math.min(1, Math.min(u, 1 - u) * (x1 - x0) / 0.022), H = h * Math.sqrt(1 - a * a) * Math.sqrt(e * (2 - e)); return [lerp(x0, x1, u) , a * r * (0.55 + 0.45 * e) * (1 + 0.07 * Math.sin(u * 17)), H + up]; };
  return [sheet(30, 24, (u, v) => hump(u, v, 0.0012 * Math.sin(u * 40)), { color: 0xfffaf2, thin: 0.9 }), ...[0, 1].flatMap(q => Array.from({ length: n }, (_, i) => sheet(9, 14, (u, v) => { const f = hump((i + 0.03 + 0.94 * u) / n, q ? 0.99 - 0.36 * (1 - v) : 0.01 + 0.36 * v, 0.0040); f[2] += 0.0045 * (1 - (2 * u - 1) ** 4); return f; }, { color: CLOTH[kin[(i + q * n) % kin.length]], thin: 0.5 })))];
}
const lerp = (a, b, t) => a + (b - a) * t;
// a big square pillow, standing on its edge, with a dent where a head lies. s: whose (-1 yours, 1 theirs)
export function pillow(s, { w = 0.186, y0 = 0.070, y1 = 0.480, round = 0, puff = 0.022, piping = null } = {}) {
  const { sin, exp, min, sqrt } = Math, bow = (x, y) => puff * (1 - min(1, abs(x / w)) ** 2.6) * (1 - min(1, abs((y - (y0 + y1) / 2) / ((y1 - y0) / 2))) ** 2.6), dent = (x, y) => 0.012 * exp(-(x * x + (y - 0.30) ** 2) / 0.012), pt = (u, v) => { const A = (u - 0.5) * 2, B = (v - 0.5) * 2, a = A * sqrt(1 - round * B * B / 2), b = B * sqrt(1 - round * A * A / 2), x = w * a * (1 - 0.055 * b * b * (1 - abs(a) ** 8)), y = lerp(y0, y1, (b + 1) / 2) - b * 0.016 * (1 - a * a); return [x, y, 0.004 + bow(x, y) - dent(x, y) + 0.0018 * sin(x * 90 + y * 40) * (1 - abs(a) ** 3)]; };
  const cloth = sheet(18, 18, pt, { thin: 0.5, t: 0.003, color: s < 0 ? 0xf2c9c0 : 0xf8e3a6 }); if (piping === null) return cloth;
  const rim = t => { const k = ((t % 1) + 1) % 1 * 4, f = k % 1; return k < 1 ? pt(f, 0) : k < 2 ? pt(1, f) : k < 3 ? pt(1 - f, 1) : pt(0, 1 - f); };      // all the way round it
  return [cloth, sheet(72, 6, (u, v) => { const p = rim(u), a = rim(u - 0.004), b = rim(u + 0.004), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, q = (v - 0.5) * PI * 1.1; return [p[0] + dy / l * 0.0062 * Math.cos(q), p[1] - dx / l * 0.0062 * Math.cos(q), p[2] - 0.0062 * sin(q)]; }, { color: piping, thin: 0.5, t: 0.001 })];
}
// ---- A quilt over two people who are asleep, and it is never quite still. It is sewn once, flat; then all of it is laid over
// whatever is under it, again and again. It doesn't stretch: what goes up in the middle comes in at the sides, along the pages.
//   W half its width, D how long it is from their chins to their feet, z0 where it starts, lift how high the page's own quilt lies
export class Cover {
  constructor({ W = 0.66, D = 0.74, z0 = 0.165, cols = 8, rows = 5, turn = 0.082, kin = KIN, nx = 20, nz = 18, lift = 0.018, mat } = {}) {
    Object.assign(this, { W, D, z0, nx, nz, lift, e: -1 }); const { sin, cos, min, max, tanh } = Math, P = [], N = [], C = [], E = [], I = [], col = new THREE.Color();
    // everything is written down flat first: x across, v towards the feet, h off the cloth. glow: how much light comes through there
    const at = (x, v, h, nx_, nv, nh, c, thin, e) => { P.push(x, v, h); const l = Math.hypot(nx_, nv, nh) || 1; N.push(nx_ / l, nv / l, nh / l); C.push(c.r, c.g, c.b, thin); E.push(e); return P.length / 3 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
    // a: the grid's corner nearest the chins on the left, then down towards the feet, then across
    const net = (m, n, f, back) => { const o = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) at(...f(i / m, j / n)); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + m + 1; back ? quad(a, a + 1, b + 1, b) : quad(a, b, b + 1, a + 1); } };
    const heart = (x, v) => { const q = Math.exp(-((x / (W * 0.62)) ** 2) - (((v - D * 0.32) / (D * 0.36)) ** 2)); return q; };      // where the breath is, there is the light
    const Red = new THREE.Color(ink.red), w = 2 * W / cols, d = (D - turn + 0.010) / rows, v0 = turn - 0.010; let n = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
      const who = kin[(n + (j % 2) * 3) % kin.length], c = new THREE.Color(CLOTH[who] ?? who), pale = who === 'linen' || who === 'sheet', over = new THREE.Color(pale ? 0xe9a3a8 : 0xfbf4e8), cx = -W + w * (i + 0.5), cv = v0 + d * (j + 0.5), puff = 0.0125 * rr(0.85, 1.15), kind = [0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 3, 0][(n * 5 + j * 3) % 13];
      const up = (x, y) => puff * (1 - abs(2 * x / w) ** 3) * (1 - abs(2 * y / d) ** 3), px = (x, y) => puff * 6 / w * (2 * x / w) ** 2 * Math.sign(x) * (1 - abs(2 * y / d) ** 3), py = (x, y) => puff * 6 / d * (2 * y / d) ** 2 * Math.sign(y) * (1 - abs(2 * x / w) ** 3), lit = (x, y) => -(1 - heart(cx + x, cv + y) * (0.30 + 0.70 * up(x, y) / puff));
      net(7, 7, (a, b) => { const x = (a - 0.5) * w, y = (b - 0.5) * d; return [cx + x, cv + y, up(x, y), px(x, y), py(x, y), 1, c, 0.6, lit(x, y)]; });
      if (kind === 1) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2 === 0) { const x = (a - 1.5) * w * 0.22, y = (b - 1.5) * d * 0.22, r = 0.0115, o = at(cx + x, cv + y, up(x, y) + 0.0022, px(x, y), py(x, y), 1, over, 0.6, lit(x, y)); for (let k = 0; k < 10; k++) { const q = -k / 10 * 2 * PI, X = x + cos(q) * r, Y = y + sin(q) * r; at(cx + X, cv + Y, up(X, Y) + 0.0016, px(X, Y) + cos(q) * 0.5, py(X, Y) + sin(q) * 0.5, 1, over, 0.6, lit(X, Y)); } for (let k = 0; k < 10; k++) I.push(o, o + 1 + k, o + 1 + (k + 1) % 10); }
      const band = (x0, x1, y0, y1, m, q) => net(m, q, (a, b) => { const x = lerp(x0, x1, a), y = lerp(y0, y1, b); return [cx + x, cv + y, up(x, y) + 0.0018, px(x, y), py(x, y), 1, over, 0.6, lit(x, y)]; });
      if (kind === 2) for (let a = 0; a < 4; a++) band((a - 1.5) * w * 0.23 - w * 0.0375, (a - 1.5) * w * 0.23 + w * 0.0375, -d * 0.46, d * 0.46, 1, 6);
      if (kind === 3) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) band((a - 1.5) * w * 0.23 - w * 0.11, (a - 1.5) * w * 0.23 + w * 0.11, (b - 1.5) * d * 0.23 - d * 0.11, (b - 1.5) * d * 0.23 + d * 0.11, 2, 2);
      // red thread, along all four sides
      const stitch = (x, y, along) => { const l = along ? w / 5 * 0.28 : d / 4 * 0.28, r = 0.0023; net(along ? 2 : 1, along ? 1 : 2, (a, b) => { const X = x + (a - 0.5) * 2 * (along ? l : r), Y = y + (b - 0.5) * 2 * (along ? r : l), k = 1 - abs((along ? a : b) - 0.5) * 2; return [cx + X, cv + Y, up(X, Y) + 0.0012 + 0.0022 * k, along ? (a - 0.5) * 1.2 : (a - 0.5) * 2.4, along ? (b - 0.5) * 2.4 : (b - 0.5) * 1.2, 1, Red, 0.5, -1]; }); };
      for (const s of [-1, 1]) { for (let q = 0; q < 5; q++) stitch(((q + 0.5) / 5 - 0.5) * w * 0.94, s * (d / 2 - 0.012), true); for (let q = 0; q < 4; q++) stitch(s * (w / 2 - 0.012), ((q + 0.5) / 4 - 0.5) * d * 0.94, false); }
    }
    // its lining, and a red binding all the way round: one line
    const cloth = new THREE.Color(0xf6e7dc); net(nx * 2, nz, (a, b) => [-W + 2 * W * a, D * b, -0.0040, 0, 0, -1, cloth, 0.6, -1], true);
    const rim = [[-0.015, 0.0088, -0.2, 1], [-0.004, 0.0104, 0.2, 1], [0.0055, 0.0070, 0.8, 0.6], [0.0085, 0.0010, 1, 0], [0.0050, -0.0040, 0.7, -0.7], [-0.012, -0.0045, 0, -1]];
    for (const s of [-1, 1]) { const f = (a, b) => { const [q, h, m, k] = rim[Math.round(a * 5)]; return [s * (W + q), v0 * 0.5 + (D + 0.004 - v0 * 0.5) * b, h, s * m, 0, k, Red, 0.5, -1]; }; net(5, nz * 2, f, s < 0); }
    net(nx * 3, 5, (a, b) => { const [q, h, m, k] = rim[Math.round(b * 5)]; return [(-W - 0.004) + 2 * (W + 0.004) * a, D + q, h, 0, m, k, Red, 0.5, -1]; });
    // the sheet turned down over it at their chins, with one red seam
    const linen = new THREE.Color(0xfffaf2), roll = [[0.012, -0.0050, 0, -1], [-0.007, -0.0045, -0.5, -0.8], [-0.0145, 0.0035, -1, 0], [-0.0100, 0.0125, -0.7, 0.7], [0.002, 0.0175, -0.15, 1], [0.022, 0.0190, 0, 1], [0.048, 0.0185, 0, 1], [0.070, 0.0165, 0.2, 1], [0.0835, 0.0125, 0.8, 0.7], [0.0850, 0.0020, 1, 0]], wave = x => 0.0016 * sin(x * 46) + 0.0011 * sin(x * 97 + 1);
    net(nx * 4, 9, (a, b) => { const x = -W - 0.006 + (2 * W + 0.012) * a, [q, h, m, k] = roll[Math.round(b * 9)], y = q + (b > 0.8 ? 0.0032 * sin(x * 38) : 0), e = min(1, (1 - abs(2 * a - 1)) * W / 0.012); return [x, y * turn / 0.082, (h + (k > 0 ? wave(x) : 0)) * (0.35 + 0.65 * Math.sqrt(e * (2 - e))), -0.05 * cos(x * 46), m, k, linen, 0.8, -1 + 0.35 * heart(x, 0.05)]; });
    for (let i = 0; i < 44; i++) { const x = -W + 2 * W * (i + 0.5) / 44; net(2, 1, (a, b) => [x + (a - 0.5) * 0.017, (0.0605 + (b - 0.5) * 0.0044) * turn / 0.082, 0.0190 + wave(x) + 0.0022 * (1 - abs(a - 0.5) * 2), (a - 0.5) * 1.2, (b - 0.5) * 2.4, 1, Red, 0.5, -1]); }
    const g = new THREE.BufferGeometry(), V = P.length / 3, attr = (k, a, z) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), z)); attr('position', P, 3); attr('normal', N, 3); attr('color', C, 4); attr('aEdge', E, 1); attr('uv', Array.from({ length: V * 2 }, (_, i) => P[(i >> 1) * 3 + i % 2]), 2); g.setIndex(I);
    this.g = piece(g, { mat }); this.g.frustumCulled = false; this.g.name = 'cover'; this.P = new Float32Array(P); this.N = new Float32Array(N); this.V = V;
    // which mesh of the net every point lies in, and where in it
    const X = nx * 2; this.cell = new Uint16Array(V); this.fx = new Float32Array(V); this.fz = new Float32Array(V);
    for (let i = 0; i < V; i++) { const a = (P[i * 3] + W) / (2 * W) * X, b = P[i * 3 + 1] / D * nz, ia = max(0, min(X - 1, Math.floor(a))), ib = max(0, min(nz - 1, Math.floor(b))); this.cell[i] = ib * (X + 1) + ia; this.fx[i] = a - ia; this.fz[i] = b - ib; }
    const M = (X + 1) * (nz + 1); for (const k of ['p', 'u', 'w', 'n']) this[k] = new Float32Array(M * 3); this.Z = new Float32Array(nz + 1); void tanh; void col;
  }
  // e: how far each page is raised. high(v): how high the middle of it is. press: 1 open, 0 shut. full: how much air is in it (it gets rounder, like a pillow)
  set(e, high, press = 1, full = 0) {
    const { W, D, nx, nz, p, u, w, n, Z } = this, us = this.us ??= new Float32Array(nz + 1), ut = this.ut ??= new Float32Array(nz + 1), row = this.row ??= Array.from({ length: nz + 1 }, () => ({})), { sin, cos, tan, min, max, sqrt, hypot } = Math, ce = cos(e), se = sin(e), te = tan(min(e, 0.62)), X = nx * 2, K = 22, L = this.len ??= new Float32Array(K + 1), Q = this.qh ??= new Float32Array(K + 1), base = this.lift * press;
    let z = this.z0, last = 0;
    for (let j = 0; j <= nz; j++) {
      const v = j / nz, y0 = max(0, high(v)), m = y0 * ce, a0 = y0 * se, r = lerp(2, 1.12, full), c = lerp(3.0, 1.55, full) - 0.7 * v, slope = te * min(1, m / 0.06), dv = D / nz; if (j) { const dh = (y0 - last) * 0.8; z += sqrt(max(dv * dv * 0.04, dv * dv - dh * dh)); } last = y0; Z[j] = z;
      const hill = (q, U) => { const s = (1 - q) ** 4; return max(0, m * max(0, 1 - q * q) ** r * (1 + c * q * q) - slope * U * q * s); };      // two people side by side: a little valley between them
      Object.assign(row[j], { m, a0, hill }); let U = W; for (let it = 0; it < 5; it++) { let len = 0, old = hill(0, U); for (let i = 1; i <= K; i++) { const h = hill(i / K, U); len += hypot(U / K, h - old); old = h; } U *= W / len; } us[j] = U + a0;
    }
    // (it is one piece of cloth: no thread of it slides in much further than its neighbours)
    for (let k = 0; k < 10; k++) { for (let j = 0; j <= nz; j++) ut[j] = (us[max(0, j - 1)] + 2 * us[j] + us[min(nz, j + 1)]) / 4; us.set(ut); }
    for (let j = 0; j <= nz; j++) {
      const { a0, hill } = row[j], U = us[j] - a0; z = Z[j];
      { let len = 0; L[0] = 0; Q[0] = hill(0, U); for (let i = 1; i <= K; i++) { Q[i] = hill(i / K, U); len += hypot(U / K, Q[i] - Q[i - 1]); L[i] = len; } for (let i = 1; i <= K; i++) L[i] *= W / len; }
      for (let i = 0, k = 0; i <= nx; i++) {
        const s = i / nx * W; while (k < K - 1 && L[k + 1] < s) k++; const f = (s - L[k]) / max(1e-6, L[k + 1] - L[k]), q = (k + f) / K, h = hill(q, U) + base, a = a0 + q * U, x = i ? max(0, a * ce - h * se) : 0, y = a * se + h * ce;
        for (const o of i ? [nx - i, nx + i] : [nx]) { const t = (j * (X + 1) + o) * 3; p[t] = o < nx ? -x : x; p[t + 1] = y; p[t + 2] = z; }
      }
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= X; i++) {
      const o = (j * (X + 1) + i) * 3, l = i ? o - 3 : o, r = i < X ? o + 3 : o, a = j ? o - (X + 1) * 3 : o, b = j < nz ? o + (X + 1) * 3 : o; let ux = p[r] - p[l], uy = p[r + 1] - p[l + 1], uz = p[r + 2] - p[l + 2], wx = p[b] - p[a], wy = p[b + 1] - p[a + 1], wz = p[b + 2] - p[a + 2], q = 1 / (hypot(ux, uy, uz) || 1); ux *= q; uy *= q; uz *= q; q = 1 / (hypot(wx, wy, wz) || 1); wx *= q; wy *= q; wz *= q;
      let ax = wy * uz - wz * uy, ay = wz * ux - wx * uz, az = wx * uy - wy * ux; q = 1 / (hypot(ax, ay, az) || 1); u[o] = ux; u[o + 1] = uy; u[o + 2] = uz; w[o] = wx; w[o + 1] = wy; w[o + 2] = wz; n[o] = ax * q; n[o + 1] = ay * q; n[o + 2] = az * q;
    }
    const G = this.g.geometry.attributes, pos = G.position.array, nor = G.normal.array, { P, N, V, cell, fx, fz } = this, R = (X + 1) * 3;
    for (let i = 0, k = 0; i < V; i++, k += 3) {
      const o = cell[i] * 3, a = fx[i], b = fz[i], w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, h = P[k + 2] * press, N0 = N[k], N1 = N[k + 1], N2 = N[k + 2]; let x = 0, y = 0, q = 0;
      for (let t = 0; t < 3; t++) { const c = o + t, m = n[c] * w0 + n[c + 3] * w1 + n[c + R] * w2 + n[c + R + 3] * w3; pos[k + t] = p[c] * w0 + p[c + 3] * w1 + p[c + R] * w2 + p[c + R + 3] * w3 + m * h; const v = u[c] * N0 + w[c] * N1 + m * N2; if (t === 0) x = v; else if (t === 1) y = v; else q = v; }
      const l = 1 / (hypot(x, y, q) || 1); nor[k] = x * l; nor[k + 1] = y * l; nor[k + 2] = q * l;
    }
    G.position.needsUpdate = G.normal.needsUpdate = true;
  }
  // how high the cloth lies at some place in the middle, as it is now
  top(v) { const { p, nx, nz } = this, a = Math.max(0, Math.min(nz - 1e-6, v * nz)), j = Math.floor(a), o = (j * (nx * 2 + 1) + nx) * 3 + 1; return lerp(p[o], p[o + (nx * 2 + 1) * 3], a - j); }
}

// whose patch lies where: never the same twice in a row
let k = 0; export const next = () => KIN[k++ % KIN.length];
export function sew(S, side, { cols, w, rows, skip = () => false, seed = 1, z = 0.004, x0 = 0.004, kin = null }) {
  const page = side > 0 ? S.R.g : S.L.g, geos = []; reseed(seed); k = seed; for (let j = 0; j < rows.length; j++) for (let i = 0; i < cols; i++) { const who = kin ? kin[(k++ * 7) % kin.length] : next(), kind = [0, 1, 0, 2, 0, 3, 0][Math.floor(rnd() * 7)], [a, b] = rows[j]; if (skip(i, j)) continue; for (const g of patch(w, b - a, who, { kind: b - a > 0.12 ? kind : 0, thread: 5, puff: 0.016 * rr(0.8, 1.15) })) { g.translate(side * (x0 + w * (i + 0.5)), -(a + b) / 2, z); geos.push(g); } }
  return S.put(page, piece(geos));
}
// A fold of the quilt lying up to somebody's chest, with its white edge turned over. In a page's own space: x outwards from
// the gutter, y its middle, z up. h: how high it stands, r: half how deep it is
export function duvet(s, { w = 0.43, y = 0, h = 0.05, r = 0.022, n = 5, z = 0.004 } = {}) {
  const hump = (x, v, up) => { const a = (v * 2 - 1) * 0.999, H = h * Math.sqrt(1 - a * a) * (1 - 0.35 * (abs(x) / w) ** 4) * (0.55 + 0.45 * soft(abs(x) / 0.035)); return [x, y + a * r * (1 + 0.10 * Math.sin(x * 40)), z + H + up * (1 - a * a * 0.6)]; };
  return [sheet(30, 24, (u, v) => { const x = s * u * (w - 0.004); return hump(x, v, 0.0014 * Math.sin(x * 70)); }, { color: 0xfffaf2, thin: 0.9 }), ...Array.from({ length: n }, (_, i) => sheet(9, 16, (u, v) => { const p = hump(s * (w / n * (i + 0.025 + 0.95 * u)), 0.012 + v * 0.60, 0.0050); p[2] += 0.0055 * (1 - (2 * u - 1) ** 4); return p; }, { color: [CLOTH.person, CLOTH.mum, CLOTH.gk, CLOTH.you, CLOTH.kid, CLOTH.dad, CLOTH.gk][(i * 2 + (s > 0 ? 3 : 0)) % 7], thin: 0.5 }))];
}
const soft = t => { t = Math.min(1, t); return t * t * (3 - 2 * t); };
void PI;
