// What it takes to hold somebody up: a pair of red paper arms, and a pleated strip at the small of a back.
import * as THREE from 'three';
import { cut, rect, piece, ink } from './sheet.js';
import { sheet } from './kit.js';
const { min, max, abs } = Math;

// your own two arms, seen from where you stand. One on each leaf of a V, so they fold away with it
export class Arms {
  constructor(S, v, { h = 0.60, lean = 0.36, long = 0.30, deep = 0.9 } = {}) {
    this.S = S; this.lean = lean; const w = h * 0.7715;
    this.both = [-1, 1].map(s => { const g = new THREE.Group(), f = S.person('your-arms', h, { half: s, tint: ink.red, deep }); g.add(f); f.position.set(-s * w * 0.265, -0.52 * h / 0.6, 0); const sl = piece(cut(rect(w * 0.295, long, 0, -0.50 * h / 0.6 - long), { color: 0xc2282a, t: 0.012, max: 0.08 })); g.add(sl); S.put(s < 0 ? v.left : v.right, g, { stiff: true, z: 0.004 }); sl.userData.noCheck = true; return { g, f, sl, s }; });
  }
  // x: how far apart the hands are, y: how high, lean: how far the elbows are out
  set(x, y, lean = this.lean) { const up = 0.14 * min(1, (1 - this.S.open) * 5); for (const a of this.both) { a.g.position.set(a.s * x, y + up, 0.004); a.g.rotation.z = a.s * lean; a.sl.visible = this.S.open > 0.995; } }
}

// a strip folded like a fan, from the page to whatever it carries
export class Spring {
  constructor(b, { n = 26, w = 0.026, color = ink.white } = {}) {
    this.n = n; this.y = -1; this.strips = [-1, 1].map(s => { const m = piece(sheet(1, n, (u, v) => [s * (0.002 + u * w), v, 0], { t: 0.003, color })); m.frustumCulled = false; (s < 0 ? b.L : b.R).add(m); return { m, P: m.geometry.attributes.position, b: m.geometry.attributes.position.array.slice() }; }); b.parts.push(...this.strips.map(q => q.m));
  }
  set(y) { if (abs(y - this.y) < 1e-4) return; this.y = y; for (const { m, P, b } of this.strips) { for (let i = 0; i < P.count; i++) { const v = b[i * 3 + 1], q = Math.round(v * this.n); P.setXYZ(i, b[i * 3], v * y, b[i * 3 + 2] + (q % 2 ? 1 : -1) * min(0.022, 0.016 / max(0.25, y))); } P.needsUpdate = true; m.geometry.computeVertexNormals(); } }
}
