// The kitchen. The same room every time somebody gets thrown at the sky: a
// corner, a window, a lamp, a floor to be caught over.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, ink, reseed, rr, hole } from '../paper/sheet.js';
import { windowFrame, curtain, shelf, panelled, tiles, thing, plate, cloud, stroke, curve, at, pen } from '../paper/kit.js';
const { PI, sin, cos } = Math;

export const KA = 63, KW = 1.0, KH = 0.86;
// one storey of paper walls, with a strip of roof tiles along the top
const eaves = (s, w, y, color) => Array.from({ length: 14 }, (_, i) => cut(blob([[-0.036, 0.02], [0.036, 0.02], [0.034, -0.022], [0, -0.046], [-0.034, -0.022]]), { color, t: 0.006 })).map((g, i) => at(g, s * (0.040 + i * 0.0705), y, 0.014 + (i % 2) * 0.004));

export function kitchen(S, { z = -0.12, year = 0, tissue = 0xfff3dc, lampLit = 0.0, view = null, floor = true, bare = false, rug = null } = {}) {
  reseed(61 + year); const v = S.v({ z, a: KA }), wx = -0.55, wy = 0.37, ww = 0.40, wh = 0.36, win = windowFrame(ww, wh, { bars: [1, 1] }), L = rect(KW, KH, -KW / 2, 0), R = rect(KW, KH, KW / 2, 0); L.holes = [hole(rect(ww, wh, wx, wy))];
  // ---- left: window, sink, pots
  const skirt = s => cut(rect(KW, 0.03, s * KW / 2, 0), { z: 0.012, t: 0.018 });
  S.put(v.left, [cut(L), ...win.geos.map(g => at(g, wx, wy)), ...eaves(-1, KW, KH - 0.02), skirt(-1),
    ...panelled(0.78, 0.235, 4, 1, { z: 0.05 }).map(g => at(g, wx, 0.0)), at(put(cut(rect(0.82, 0.085, 0, 0, 0.008), { t: 0.014 }), 0, 0, 0, 0, 1, 0, PI / 2), wx, 0.242, 0.015),
    ...tiles(0.78, 0.09, 13, 2, { z: 0.006 }).map(g => at(g, wx, 0.250)),
    cut(stroke(curve([[wx + 0.02, 0.25], [wx + 0.02, 0.33], [wx + 0.055, 0.352], [wx + 0.09, 0.33], [wx + 0.09, 0.312]]), 0.013), { z: 0.05, t: 0.010 }), cut(rect(0.05, 0.010, wx + 0.02, 0.268, 0.004), { z: 0.056 }),
    at(thing('mug', 0.72), wx - 0.27, 0.25, 0.066), at(thing('bottle', 0.62), wx - 0.19, 0.25, 0.058), at(thing('bowl', 0.8), wx + 0.27, 0.25, 0.064),
    cut(rect(0.26, 0.010, -0.17, 0.70, 0.004), { z: 0.03 }), ...[[-0.26, 'pot', 0.55], [-0.17, 'kettle', 0.42], [-0.09, 'pot', 0.42]].flatMap(([x, k, s]) => [cut(rect(0.004, 0.05, x, 0.655), { z: 0.03, t: 0.003 }), at(put(thing(k, s), 0, 0, 0, PI), x, 0.662, 0.034)])]);
  if (tissue) S.put(v.left, [cut(rect(ww + 0.03, wh + 0.03, wx, wy - 0.01), { color: tissue, thin: 2.7, t: 0.002, z: -0.030 })], { noShadow: true });
  if (view) view(v.left, wx, wy, ww, wh);
  const swag = Array.from({ length: 9 }, (_, i) => i / 8).map(u => [wx - ww * 0.58 + u * ww * 1.16, wy + wh + 0.035]); S.put(v.left, [cut(poly([...swag, ...swag.slice().reverse().map(([x], i) => [x, wy + wh - 0.045 - (i % 2 ? 0.022 : 0)])]), { z: 0.026, thin: 1.6 }), cut(rect(ww * 1.24, 0.012, wx, wy + wh + 0.034, 0.005), { z: 0.034 })]);
  // ---- right: a door, a clock, a dresser with plates
  const door = [cut(rect(0.30, 0.60, 0.25, 0.0, 0.01), { z: 0.008, t: 0.012 }), ...panelled(0.245, 0.55, 2, 2, { knob: false, z: 0.013, m: 0.018 }).map(g => at(g, 0.25, 0.018)), cut(circ(0.013, 0.352, 0.29), { z: 0.034, t: 0.02 })];
  S.put(v.right, [cut(R), ...eaves(1, KW, KH - 0.02), skirt(1), ...door, ...bare ? [] : [cut(circ(0.062, 0.25, 0.71), { z: 0.012, t: 0.014, seg: 22 }), cut(ring(0.070, 0.012, 0.25, 0.71), { z: 0.020, t: 0.016, seg: 22 }), cut(stroke([[0.25, 0.71], [0.25, 0.75]], 0.007), { z: 0.026, color: ink.char }), cut(stroke([[0.25, 0.71], [0.278, 0.70]], 0.008), { z: 0.028, color: ink.char })]]);
  if (!bare) S.put(v.right, shelf(0.50, ['plate', 'plate', 'plate', 'plate'], { depth: 0.06, s: 1.0 }), { x: 0.74, y: 0.60, z: 0.004 }); if (!bare) S.put(v.right, shelf(0.50, ['cup', 'jar', 'jar', 'cup'], { depth: 0.06, s: 0.8, seed: 4 }), { x: 0.74, y: 0.44, z: 0.004 });
  // ---- the lamp hangs from a strip across the corner
  const br = S.tent({ on: v.crease, l: 0.36, r: 0.36, pl: 0.405, pr: 0.405 }); for (const s of [1, -1]) S.put(s > 0 ? br.right : br.left, cut(rect(0.405, 0.020, s * 0.2025, 0.815)));
  const lamp = S.put(br.right, [cut(rect(0.004, 0.10, 0, -0.10), { t: 0.003 }), cut(poly([[-0.034, -0.10], [0.034, -0.10], [0.105, -0.205], [-0.105, -0.205]]), { color: ink.gold, thin: 2.2 }), cut(rect(0.214, 0.010, 0, -0.210, 0.004), { color: ink.gold, z: 0.004 }), cut(circ(0.028, 0, -0.216), { color: 0xfff2cf, thin: 2.4, z: -0.006 })], { stiff: true }); lamp.position.set(0.004, 0.815, 0.004); if (lampLit) S.glow(lamp, [lampLit * 1.5, lampLit * 0.95, lampLit * 0.5], 0.9);
  // ---- the floor: tiles, every other one a hair thicker. Where a rug lies (rug: half its width, where it begins and ends), they stop, and what would be left of one is no thin strip
  const tile = (d, x, Z) => {
    const a = x - 0.0595, b = x + 0.0595, e = Z + 0.082; if (!rug || a >= rug[0] || e <= rug[1] || Z >= rug[2]) return rect(0.119, 0.082, d * x, -e, 0.003); let [w, from, to] = rug; if (b - w < 0.03) w = b; if (from - Z < 0.03) from = Math.min(from, Z); if (e - to < 0.03) to = Math.max(to, e); const box = (a, b, c, e) => rect(b - a, e - c, d * (a + b) / 2, -e, 0.003), P = p => poly(p.map(([u, v]) => [d * u, -v]));
    if (b <= w) return Z < from ? box(a, b, Z, from) : e > to ? box(a, b, to, e) : null; if (Z >= from && e <= to) return box(w, b, Z, e);
    return Z < from ? P([[a, Z], [b, Z], [b, e], [w, e], [w, from], [a, from]]) : P([[a, to], [w, to], [w, Z], [b, Z], [b, e], [a, e]]);
  };
  if (floor) for (const p of [S.R.g, S.L.g]) { const d = p === S.R.g ? 1 : -1, sq = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) { if ((i + j) % 2 === (d > 0 ? 0 : 1)) continue; const x = 0.062 + i * 0.124, Z = -0.02 + j * 0.0865, edge = z + 0.03 + x * cos(KA * PI / 180) / sin(KA * PI / 180) + 0.075; if (Z < edge) continue; const q = tile(d, x, Z - 0.041); if (q) sq.push(q); } S.put(p, cut(sq, { color: 0xe9e2d4, t: 0.003, z: 0.003, seg: 2 })); }
  return { v, lamp, wx, wy, ww, wh, br };
}
void [cloud, plate, pen, THREE, rr];
