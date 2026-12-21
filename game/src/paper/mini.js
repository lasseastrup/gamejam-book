// A book inside the book: two red boards, thick leaves, and a pop-up in every
// opening. Its back board is glued to the right half of what it lies on, and
// its spine sits on the crease, so it shuts when the big book does.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { solid } from '../core/material.js';
import { SOLID, CASTS } from '../core/gfx.js';
import { cut, rect, piece } from './sheet.js';
import { Joint, setFrame } from './fold.js';
import { clamp01, smooth } from '../core/light.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const MK = 0.35;                                    // its size, next to the big one
let clothMat = null;
export class Mini {
  // spreads: builders, each given (Set3, i). at: the leaf that lies open. y: how high it lies
  constructor(S, j, { z = 0.36, y = 0.004, spreads, k = MK, mat, color = 0xffffff }) {
    Object.assign(this, { S, z, y, k, n: spreads.length, g: new THREE.Group() }); const w = 1.3 * k, h = 1.8 * k, n = this.n, tt = this.tt = 0.0048, bt = this.bt = 0.012; this.w = w; this.h = h; j.add(this);
    const cm = mat ?? (clothMat ??= solid({ color: 0xa11f1a, rough: 0.8, spec: 0.6, sheen: 0.35 })), board = () => { const g = new RoundedBoxGeometry(w + 0.014, h + 0.026, bt, 2, 0.004); g.translate((w + 0.014) / 2, 0, 0); const m = new THREE.Mesh(g, cm); m.userData.keep = false; m.layers.mask = 1 << SOLID | 1 << CASTS; const o = new THREE.Group(); o.add(m); this.g.add(o); return o; };
    this.boards = [board(), board()]; this.leaves = Array.from({ length: n - 1 }, () => { const m = piece(cut(rect(w, h, w / 2, -h / 2, 0.006), { t: tt * 0.86, color })), o = new THREE.Group(); o.add(m); this.g.add(o); return o; });
    // the sheets glued inside the two boards
    for (const [b, s] of [[0, -1], [1, 1]]) { const m = piece(cut(rect(w, h, w / 2, -h / 2, 0.006), { t: 0.003, color })); m.position.z = s * (bt / 2 + 0.001); this.boards[b].add(m); }
    this.over = Array.from({ length: n }, () => 0); this.joints = spreads.map((f, i) => { const q = new Joint('mini' + i); q.g.scale.setScalar(k); q.g.visible = false; this.g.add(q.g); return q; });
    this.sets = spreads.map((f, i) => { const s = S.sub(this.joints[i]); s.api = f(s, i) ?? {}; s.done(); return s; });
  }
  pose(K) {
    this.K = K; const { n, tt, bt, over } = this, aR = PI / 2 - K.th / 2, aL = PI / 2 + K.th / 2, ang = [], o = V(0, 0, this.z), ey = V(0, 0, -1), sq = this.sq = Math.max(0.05, clamp01((K.th - 0.06) / 1.9)); this.g.position.set(0, 0, 0); for (const b of this.boards) b.children.forEach((m, i) => { m.scale.z = m.geometry.type === 'RoundedBoxGeometry' ? sq : 1; if (i) m.position.z = Math.sign(m.position.z) * (bt / 2 * sq + 0.001); });
    const lay = (g, a, d) => { d *= sq; const ex = V(Math.cos(a), Math.sin(a), 0), nn = V(-Math.sin(a), Math.cos(a), 0); setFrame(g, o.clone().addScaledVector(nn, d), ex, ey); };
    // lifted off what it lies on by its boards, and piled up on both sides
    const up = this.y + bt / 2;
    for (let i = 0; i < n; i++) { const p = over[i], a = ang[i] = aR + (aL - aR) * p, R = up + bt / 2 + (n - 1 - i) * tt + (i ? tt / 2 : bt / 2), L = i ? up + bt / 2 + (i - 0.5) * tt : up; lay(i ? this.leaves[i - 1] : this.boards[0], a, R + (-L - R) * smooth(p)); }
    lay(this.boards[1], aR, up); ang[n] = aR;
    for (let i = 0; i < n; i++) { const q = this.joints[i], th = Math.max(0, Math.min(PI, ang[i] - ang[i + 1])), on = th > 0.02; q.g.visible = on; if (!on) continue; const mid = (ang[i] + ang[i + 1]) / 2, hR = up + bt / 2 + (n - 1 - i) * tt, hL = up + bt / 2 + i * tt, s = Math.max(0.3, Math.sin(th / 2)), d = (hR + hL) / 2 / s * sq; q.g.position.set(-Math.sin(mid - PI / 2) * d, Math.cos(mid - PI / 2) * d, this.z); q.g.rotation.z = mid - PI / 2; q.pose(th); }
   
  }
  set(over) { for (let i = 0; i < this.n; i++) this.over[i] = over[i]; if (this.K) this.pose(this.K); }
  // one leaf after the other: t = 0 shut, 1 the first spread, 2 the second ...
  leaf(t) { this.t = t; this.set(this.over.map((_, i) => clamp01(t - i))); }
  // all the leaves but the cover in one go: u = 0 at the front, 1 at the last spread
  block(u) { this.set(this.over.map((_, i) => i ? clamp01(u) : 1)); }
  // everything before spread k in one lump, the way an old book falls open where it is always read
  fall(u, k) { this.set(this.over.map((_, i) => i <= k ? clamp01(u) : 0)); }
  edge(a, z = 0, r = this.w) { const K = this.K, aR = PI / 2 - K.th / 2, aL = PI / 2 + K.th / 2, b = aR + (aL - aR) * a; return this.g.parent.localToWorld(V(Math.cos(b) * r, Math.sin(b) * r + 0.02, this.z + z)); }
}
