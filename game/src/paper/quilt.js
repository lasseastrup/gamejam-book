// A quilt, sewn from everybody's clothes. Every patch is one sheet pressed into a cushion, with red thread along its edges.
import { cut, rect, circ, piece, reseed, rr, rnd, warp, ink } from './sheet.js';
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
  if (thread) for (const s of [-1, 1]) { for (let i = 0; i < thread; i++) { const q = (i + 0.5) / thread - 0.5; out.push(lie(cut(rect(w / thread * 0.52, 0.0042, q * w * 0.94, s * (d / 2 - 0.013) - 0.002), { color: ink.red, t: 0.003 }), 0.002)); } const m = Math.max(2, Math.round(thread * d / w)); for (let i = 0; i < m; i++) { const q = (i + 0.5) / m - 0.5; out.push(lie(cut(rect(0.0042, d / m * 0.52, s * (w / 2 - 0.013), q * d * 0.94 - d / m * 0.26), { color: ink.red, t: 0.003 }), 0.002)); } }
  return out;
}
// whose patch lies where: never the same twice in a row
let k = 0; export const next = () => KIN[k++ % KIN.length];
export function sew(S, side, { cols, w, rows, skip = () => false, seed = 1, z = 0.004, x0 = 0.004 }) {
  const page = side > 0 ? S.R.g : S.L.g, geos = []; reseed(seed); k = seed; for (let j = 0; j < rows.length; j++) for (let i = 0; i < cols; i++) { const who = next(), kind = [0, 1, 0, 2, 0, 3, 0][Math.floor(rnd() * 7)], [a, b] = rows[j]; if (skip(i, j)) continue; for (const g of patch(w, b - a, who, { kind: b - a > 0.12 ? kind : 0, thread: 5, puff: 0.016 * rr(0.8, 1.15) })) { g.translate(side * (x0 + w * (i + 0.5)), -(a + b) / 2, z); geos.push(g); } }
  return S.put(page, piece(geos));
}
void PI;
