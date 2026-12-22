// The kitchen. The same room every time somebody gets thrown at the sky: a
// corner, a window, a lamp, a floor to be caught over.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, ink, reseed, rr, hole } from '../paper/sheet.js';
import { windowFrame, curtain, shelf, panelled, tiles, thing, plate, cloud, stroke, curve, at, pen } from '../paper/kit.js';
const { PI, sin, cos } = Math;

export const KA = 63, KW = 1.0, KH = 0.86;
// one storey of paper walls, with a strip of roof tiles along the top
const eaves = (s, w, y, colors) => Array.from({ length: 14 }, (_, i) => cut(blob([[-0.036, 0.02], [0.036, 0.02], [0.034, -0.022], [0, -0.046], [-0.034, -0.022]]), { color: colors[i % 2], t: 0.006 })).map((g, i) => at(g, s * (0.040 + i * 0.0705), y, 0.014 + (i % 2) * 0.004));

// Whoever lives here paints it again. Everything in it is pale paper, so the people stay the brightest thing in the room, but nothing in it is lost against the wall
export const PAINT = {
  0: { wall: 0xfaf3e4, eaves: [0xefc4b0, 0xe9b6a0], skirt: 0xe6cfa8, front: 0xc9dbc6, frame: 0xd8e6d4, top: 0xdfc096, tile: 0xcfe2e8, tap: 0xb9c6cc, sash: 0xfffaf0, swag: 0xf3c9c2, rod: 0xdfc096, metal: [0xe3a988, 0x9fc0cd, 0xe9bf9c], sink: [0xf0c37e, 0x9cc7b0, 0xa9c5de], door: 0xe8d6b6, panel: 0xf1e4cb, face: 0xfffaf0, ring: 0xd9a583, wood: 0xdfc096, plates: [0xbbd7e2, 0xf1c7bc, 0xbbd7e2, 0xf4d9a8], cups: [0xf1c7bc, 0xf1d7a3, 0xc2dac4, 0xbbd0e1], floor: 0xe6d8bd },
  4: { wall: 0xf5f2ea, eaves: [0xb9d0d2, 0xaac4c8], skirt: 0xd8c4a4, front: 0xb9cfd9, frame: 0xccdde4, top: 0xe0c8a4, tile: 0xe6e2c8, tap: 0xb4bfc4, sash: 0xfffaf0, swag: 0xf3d59a, rod: 0xcdb08a, metal: [0xa9b9c2, 0xe6a594, 0xc4cfd4], sink: [0xa7cfc0, 0xe9b98a, 0xf1d28c], door: 0xe3d2b6, panel: 0xeee1ca, face: 0xfffaf0, ring: 0xb99a78, wood: 0xd9bd95, plates: [0xf2daa3, 0xbad7ca, 0xf2daa3, 0xf1c5b6], cups: [0xbad7ca, 0xf1c5b6, 0xf2daa3, 0xbbd0e1], floor: 0xdfe3dc },
  9: { wall: 0xf8efdf, eaves: [0xe8cf9c, 0xdfc48e], skirt: 0xd2b48c, front: 0xd9c9b8, frame: 0xe6d9ca, top: 0xc9a67c, tile: 0xd5e0d2, tap: 0xb9c0c0, sash: 0xfffaf0, swag: 0xe9b8a8, rod: 0xc9a67c, metal: [0xb8c4c6, 0xd9a081, 0xa9c0b4], sink: [0xe9b98a, 0xa9c5de, 0xb2d3b8], door: 0xdcc6a2, panel: 0xeadbbf, face: 0xfffaf0, ring: 0xc9a67c, wood: 0xc9a67c, plates: [0xbbd0e1], cups: [0xf1c5b6], floor: 0xe6dcc6 },
};

export function kitchen(S, { z = -0.12, year = 0, tissue = 0xfff3dc, lampLit = 0.0, view = null, floor = true, bare = false, rug = null } = {}) {
  reseed(61 + year); const c = PAINT[year] ?? PAINT[0], v = S.v({ z, a: KA }), wx = -0.55, wy = 0.37, ww = 0.40, wh = 0.36, win = windowFrame(ww, wh, { bars: [1, 1], color: c.sash }), L = rect(KW, KH, -KW / 2, 0), R = rect(KW, KH, KW / 2, 0); L.holes = [hole(rect(ww, wh, wx, wy))];
  // ---- left: window, sink, pots
  const skirt = s => cut(rect(KW, 0.03, s * KW / 2, 0), { z: 0.012, t: 0.018, color: c.skirt });
  S.put(v.left, [cut(L, { color: c.wall }), ...win.geos.map(g => at(g, wx, wy)), ...eaves(-1, KW, KH - 0.02, c.eaves), skirt(-1),
    ...panelled(0.78, 0.235, 4, 1, { z: 0.05, color: c.front, frame: c.frame, brass: ink.gold }).map(g => at(g, wx, 0.0)), at(put(cut(rect(0.82, 0.085, 0, 0, 0.008), { t: 0.014, color: c.top }), 0, 0, 0, 0, 1, 0, PI / 2), wx, 0.242, 0.015),
    ...tiles(0.78, 0.09, 13, 2, { z: 0.006, color: c.tile }).map(g => at(g, wx, 0.250)),
    cut(stroke(curve([[wx + 0.02, 0.25], [wx + 0.02, 0.33], [wx + 0.055, 0.352], [wx + 0.09, 0.33], [wx + 0.09, 0.312]]), 0.013), { z: 0.05, t: 0.010, color: c.tap }), cut(rect(0.05, 0.010, wx + 0.02, 0.268, 0.004), { z: 0.056, color: c.tap }),
    at(thing('mug', 0.72, c.sink[0]), wx - 0.27, 0.25, 0.066), at(thing('bottle', 0.62, c.sink[1]), wx - 0.19, 0.25, 0.058), at(thing('bowl', 0.8, c.sink[2]), wx + 0.27, 0.25, 0.064),
    cut(rect(0.26, 0.010, -0.17, 0.70, 0.004), { z: 0.03, color: c.wood }), ...[[-0.26, 'pot', 0.55], [-0.17, 'kettle', 0.42], [-0.09, 'pot', 0.42]].flatMap(([x, k, s], i) => [cut(rect(0.004, 0.05, x, 0.655), { z: 0.03, t: 0.003, color: c.wood }), at(put(thing(k, s, c.metal[i]), 0, 0, 0, PI), x, 0.662, 0.034)])]);
  if (tissue) S.put(v.left, [cut(rect(ww + 0.03, wh + 0.03, wx, wy - 0.01), { color: tissue, thin: 2.7, t: 0.002, z: -0.030 })], { noShadow: true });
  if (view) view(v.left, wx, wy, ww, wh);
  const swag = Array.from({ length: 9 }, (_, i) => i / 8).map(u => [wx - ww * 0.58 + u * ww * 1.16, wy + wh + 0.035]); S.put(v.left, [cut(poly([...swag, ...swag.slice().reverse().map(([x], i) => [x, wy + wh - 0.045 - (i % 2 ? 0.022 : 0)])]), { z: 0.026, thin: 1.6, color: c.swag }), cut(rect(ww * 1.24, 0.012, wx, wy + wh + 0.034, 0.005), { z: 0.034, color: c.rod })]);
  // ---- right: a door, a clock, a dresser with plates
  const door = [cut(rect(0.30, 0.60, 0.25, 0.0, 0.01), { z: 0.008, t: 0.012, color: c.panel }), ...panelled(0.245, 0.55, 2, 2, { knob: false, z: 0.013, m: 0.018, color: c.door, frame: c.panel }).map(g => at(g, 0.25, 0.018)), cut(circ(0.013, 0.352, 0.29), { z: 0.034, t: 0.02, color: ink.gold })];
  S.put(v.right, [cut(R, { color: c.wall }), ...eaves(1, KW, KH - 0.02, c.eaves), skirt(1), ...door, ...bare ? [] : [cut(circ(0.062, 0.25, 0.71), { z: 0.012, t: 0.014, seg: 22, color: c.face }), cut(ring(0.070, 0.012, 0.25, 0.71), { z: 0.020, t: 0.016, seg: 22, color: c.ring }), cut(stroke([[0.25, 0.71], [0.25, 0.75]], 0.007), { z: 0.026, color: ink.char }), cut(stroke([[0.25, 0.71], [0.278, 0.70]], 0.008), { z: 0.028, color: ink.char })]]);
  if (!bare) S.put(v.right, shelf(0.50, ['plate', 'plate', 'plate', 'plate'], { depth: 0.06, s: 1.0, color: c.wood, colors: c.plates }), { x: 0.74, y: 0.60, z: 0.004 }); if (!bare) S.put(v.right, shelf(0.50, ['cup', 'jar', 'jar', 'cup'], { depth: 0.06, s: 0.8, seed: 4, color: c.wood, colors: c.cups }), { x: 0.74, y: 0.44, z: 0.004 });
  // ---- the lamp hangs from a strip across the corner
  const br = S.tent({ on: v.crease, l: 0.36, r: 0.36, pl: 0.405, pr: 0.405 }); for (const s of [1, -1]) S.put(s > 0 ? br.right : br.left, cut(rect(0.405, 0.020, s * 0.2025, 0.815), { color: c.wood }));
  const lamp = S.put(br.right, [cut(rect(0.004, 0.10, 0, -0.10), { t: 0.003, color: c.ring }), cut(poly([[-0.034, -0.10], [0.034, -0.10], [0.105, -0.205], [-0.105, -0.205]]), { color: ink.gold, thin: 2.2 }), cut(rect(0.214, 0.010, 0, -0.210, 0.004), { color: ink.gold, z: 0.004 }), cut(circ(0.028, 0, -0.216), { color: 0xfff2cf, thin: 2.4, z: -0.006 })], { stiff: true }); lamp.position.set(0.004, 0.815, 0.004); if (lampLit) S.glow(lamp, [lampLit * 1.5, lampLit * 0.95, lampLit * 0.5], 0.9);
  // ---- the floor: tiles, every other one a hair thicker. Where a rug lies (rug: half its width, where it begins and ends), they stop, and what would be left of one is no thin strip
  const tile = (d, x, Z) => {
    const a = x - 0.0595, b = x + 0.0595, e = Z + 0.082; if (!rug || a >= rug[0] || e <= rug[1] || Z >= rug[2]) return rect(0.119, 0.082, d * x, -e, 0.003); let [w, from, to] = rug; if (b - w < 0.03) w = b; if (from - Z < 0.03) from = Math.min(from, Z); if (e - to < 0.03) to = Math.max(to, e); const box = (a, b, c, e) => rect(b - a, e - c, d * (a + b) / 2, -e, 0.003), P = p => poly(p.map(([u, v]) => [d * u, -v]));
    if (b <= w) return Z < from ? box(a, b, Z, from) : e > to ? box(a, b, to, e) : null; if (Z >= from && e <= to) return box(w, b, Z, e);
    return Z < from ? P([[a, Z], [b, Z], [b, e], [w, e], [w, from], [a, from]]) : P([[a, to], [w, to], [w, Z], [b, Z], [b, e], [a, e]]);
  };
  if (floor) for (const p of [S.R.g, S.L.g]) { const d = p === S.R.g ? 1 : -1, sq = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) { if ((i + j) % 2 === (d > 0 ? 0 : 1)) continue; const x = 0.062 + i * 0.124, Z = -0.02 + j * 0.0865, edge = z + 0.03 + x * cos(KA * PI / 180) / sin(KA * PI / 180) + 0.075; if (Z < edge) continue; const q = tile(d, x, Z - 0.041); if (q) sq.push(q); } S.put(p, cut(sq, { color: c.floor, t: 0.003, z: 0.003, seg: 2 })); }
  return { v, lamp, wx, wy, ww, wh, br, paint: c };
}
void [cloud, plate, pen, THREE, rr];
