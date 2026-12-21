// Lazy tongs: strips riveted into a row of crosses. Squeeze the bottom and the
// top shoots away. One mesh, worked out again whenever it moves.
import * as THREE from 'three';
import { cut, rect, circ, ink, glue, piece } from './sheet.js';

export function tongs({ n = 11, L = 0.24, w = 0.026, t = 0.0065, color = ink.white } = {}) {
  const parts = [], how = [];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const g = cut(rect(L + w, w, 0, -w / 2, w / 2), { t, color, seg: 5 }); g.translate(0, 0, s * t * 0.62); parts.push(g); how.push([i + 0.5, 0, s]); }
  for (let i = 0; i <= n; i++) for (const x of i < n ? [-1, 0, 1] : [-1, 1]) { const g = cut(circ(w * 0.27), { t: t * 3.1, color, seg: 6 }); parts.push(g); how.push([x ? i : i + 0.5, x, 0]); }
  const range = parts.map(g => g.attributes.position.count), G = glue(parts), P = G.attributes.position, N = G.attributes.normal, p0 = P.array.slice(), n0 = N.array.slice(), m = piece(G); m.frustumCulled = false; m.top = 0;
  m.set = a => {
    const h = L * Math.sin(a), hw = L / 2 * Math.cos(a); let v = 0;
    how.forEach(([y, x, s], k) => {
      const c = Math.cos(a), d = Math.sin(a) * s, ox = x * hw, oy = y * h;
      for (let q = 0; q < range[k]; q++, v++) { const i = v * 3, X = p0[i], Y = p0[i + 1]; if (s) { P.array[i] = X * c - Y * d; P.array[i + 1] = X * d + Y * c + oy; N.array[i] = n0[i] * c - n0[i + 1] * d; N.array[i + 1] = n0[i] * d + n0[i + 1] * c; } else { P.array[i] = X + ox; P.array[i + 1] = Y + oy; } }
    });
    P.needsUpdate = N.needsUpdate = true; m.top = n * h; m.wide = hw * 2;
  };
  m.set(0.16); void THREE; return m;
}
