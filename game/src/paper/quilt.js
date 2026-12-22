// A quilt, sewn from everybody's clothes. Every patch is one sheet pressed into a cushion, with red thread along its edges.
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
