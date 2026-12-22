// A long strip of paper standing on its edge, the way quilled paper does. It follows a line from its
// foot, and whatever is left over is rolled up at its end. A little is rolled up at the foot too, if
// it has a dot to stand on. Rolled up altogether it is a full stop.
import * as THREE from 'three';
import { paper } from '../core/material.js';
import { piece, cut, circ, ink, V3 } from './sheet.js';
const { sin, cos, PI, max, min, abs, sqrt, atan2, hypot } = Math, smooth = x => x * x * (3 - 2 * x);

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
    this.foot = piece(cut(circ(1, 0, 0), { t: 0.002, color: 0x6d120d, max: 2, seg: 44 }), { noShadow: true }); this.foot.position.z = 0.0015; this.foot.userData.noCheck = true; this.g.add(this.foot); this.draw(0);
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

// One line through a whole page: a strip on its edge that goes wherever it likes, over things, under them and through the air.
// It comes off a roll, and only as much of it is there as the roll has let go. Nothing here is drawn anew while it runs: the strip lies
// ready from end to end, and a slice of it is shown. So is the roll: its outer turns go as they are used up, and it turns by just what it lost.
// path: [x, y, z] in the space of the open spread, y: how high its lower edge runs. rest: what stays on the roll in the end
export class Line {
  constructor(path, { deep = 0.05, t = 0.0045, pitch = 0.0033, rest = 0.9, step = 0.02, color = ink.red } = {}) {
    const d = [0]; for (let i = 1; i < path.length; i++) d.push(d[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
    const T = d[d.length - 1], n = Math.round(T / step), q = []; for (let i = 0, k = 1; i <= n; i++) { const s = T * i / n; while (k < d.length - 1 && d[k] < s) k++; const f = (s - d[k - 1]) / max(1e-9, d[k] - d[k - 1]), a = path[k - 1], b = path[k]; q.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * f)); }
    Object.assign(this, { T, n, deep, t, pitch, rest, all: T + rest, q, L: 0, side: 1, high: null });
    this.mat = paper({ thin: 0.25, slice: 1 }); this.wind = paper({ thin: 0.05, slice: 1 }); this.g = new THREE.Group(); const c = new THREE.Color(color), dark = new THREE.Color(0xb52c22);
    const make = (n, uv) => { const V = (n + 1) * 8, g = new THREE.BufferGeometry(), U = new Float32Array(V * 2), C = new Float32Array(V * 4), E = new Float32Array(V), I = []; for (let i = 0; i <= n; i++) for (let k = 0; k < 8; k++) { const j = i * 8 + k; C.set([c.r, c.g, c.b, 1], j * 4); E[j] = k > 3 ? -1 : 0; U.set([uv(i), (k % 2) * deep + (k % 4 < 2 ? 0 : 1)], j * 2); }
      const quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let i = 0; i < n; i++) { const q = i * 8, r = q + 8; quad(q, q + 1, r + 1, r); quad(q + 2, r + 2, r + 3, q + 3); quad(q + 5, q + 7, r + 7, r + 5); quad(q + 4, r + 4, r + 6, q + 6); }
      for (const [k, v, z] of [['position', new Float32Array(V * 3), 3], ['normal', new Float32Array(V * 3), 3], ['uv', U, 2], ['color', C, 4], ['aEdge', E, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, z)); g.setIndex(I); return g; };
    this.strip = piece(make(n, i => T * i / n), { mat: this.mat, name: 'line' }); this.strip.frustumCulled = false; this.g.add(this.strip);
    // the roll, lying in a plane of its own: x the way it runs, y to its left, z up
    this.r0 = 0.011; this.q0 = PI * this.r0 ** 2 / pitch; const R = this.R(0), m = Math.round(R / pitch * 32), g = make(m, i => this.at1(i / m)), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i <= m; i++) { const r = this.R(this.at1(i / m)), a = -2 * PI * r / pitch, x = cos(a), y = sin(a); for (let k = 0; k < 8; k++) { const s = k % 4 < 2 ? t / 2 : -t / 2, j = i * 8 + k; P.setXYZ(j, x * (r - s * 0.8 - t * 0.4), y * (r - s * 0.8 - t * 0.4), k % 2 ? deep : 0); if (k < 4) N.setXYZ(j, -x * Math.sign(s), -y * Math.sign(s), 0); else N.setXYZ(j, 0, 0, k % 2 ? 1 : -1); } }
    this.roll = new THREE.Group(); this.roll.name = 'roll'; this.roll.matrixAutoUpdate = false; this.spin = new THREE.Group(); this.roll.add(this.spin); const w = piece(g, { mat: this.wind, name: 'roll' }); w.userData.noCheck = true; this.spin.add(w);
    // between its turns it is as good as solid
    const disc = piece(cut(circ(1, 0, 0), { t: 0.001, color: dark, max: 2, seg: 44 })); disc.position.z = deep - 0.0035; disc.userData.noCheck = true; this.disc = disc; this.spin.add(disc); this.g.add(this.roll); this.lay(PI); this.draw(0);
  }
  at1(f) { return this.all * (1 - (1 - f) ** 2); }        // more steps where the turns are wide
  R(L) { return sqrt((this.all - L + this.q0) * this.pitch / PI); }
  // Where the line goes as the pages come together. It stays on its own page, as high as there is room; then it sinks, and at last it lies down.
  // high(i, h): how high it runs at step i just now, when what it runs over moves. under(i): what it must stay above, over(i): what hangs above it.
  // lean(i): to which side it falls, 1 the roll's or -1 the other; that changes only in the gutter, where it always stands. Where it crosses the gutter it hangs between the pages like a bridge
  lay(th = this.th) {
    this.th = th; const { n, q, deep, t } = this, s = sin(th / 2), c = cos(th / 2), flat = th > PI - 0.012, tn = Math.tan(min(PI / 2 - 1e-4, th / 2)), P = this.strip.geometry.attributes.position, N = this.strip.geometry.attributes.normal, F = this.F ??= Array.from({ length: n + 1 }, () => new Float32Array(12)), H = this.H ??= new Float32Array(n + 1), A = this.A ??= new Float32Array(n + 1), W = 0.10, g = this.T / n * 1.05;
    for (let i = 0; i <= n; i++) H[i] = this.high ? this.high(i, q[i][1]) : q[i][1]; A.fill(0); const low = this.low ??= new Float32Array(n + 1);
    if (flat) { // on the open page it only has to stay above what moves under it
      for (let i = 0; i <= n; i++) low[i] = (this.under?.(i) ?? 0) - 0.001;
      for (let i = 1; i <= n; i++) low[i] = max(low[i], low[i - 1] - g); for (let i = n - 1; i >= 0; i--) low[i] = max(low[i], low[i + 1] - g); for (let i = 0; i <= n; i++) H[i] = max(H[i], low[i]);
    } else {
      const top = this.top ??= new Float32Array(n + 1), near = i => { const x = q[i][0], nx = q[min(n, i + 1)][2] - q[max(0, i - 1)][2], in_ = (this.lean?.(i) || 1) * nx * x < 0; return max(abs(x) - (in_ ? min(deep, deep * abs(nx) * n / this.T / 2) : 0), W); };
      for (let i = 0; i <= n; i++) { low[i] = max(0.004, this.under?.(i) ?? 0); top[i] = min(this.over?.(i) ?? 9, near(i) * tn - 0.012); }
      // neither goes up or down steeper than a strip can follow
      for (let i = 1; i <= n; i++) { low[i] = max(low[i], low[i - 1] - g); top[i] = min(top[i], top[i - 1] + g); } for (let i = n - 1; i >= 0; i--) { low[i] = max(low[i], low[i + 1] - g); top[i] = min(top[i], top[i + 1] + g); }
      for (let i = 0; i <= n; i++) { H[i] = max(low[i], min(H[i], top[i] - deep)); A[i] = Math.acos(min(1, max(0.05, (top[i] - H[i]) / deep))) * (this.lean?.(i) || 1) * min(1, abs(q[i][0]) / W); }
      for (let k = 0; k < 2; k++) for (let i = 1, o = A[0]; i < n; i++) { const a = A[i]; A[i] = (o + 2 * a + A[i + 1]) / 4; o = a; }
    }
    for (let i = 0; i <= n; i++) {
      const p = q[i], a = q[max(0, i - 1)], b = q[min(n, i + 1)]; let tx = b[0] - a[0], ty = H[min(n, i + 1)] - H[max(0, i - 1)], tz = b[2] - a[2]; const l = 1 / (hypot(tx, ty, tz) || 1); tx *= l; ty *= l; tz *= l;
      let ux = -ty * tx, uy = 1 - ty * ty, uz = -ty * tz; const k = 1 / (hypot(ux, uy, uz) || 1); ux *= k; uy *= k; uz *= k; let nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx; const h = H[i];
      if (A[i]) { const e = cos(A[i]), o = sin(A[i]), vx = ux * e + nx * o, vy = uy * e + ny * o, vz = uz * e + nz * o; nx = vy * tz - vz * ty; ny = vz * tx - vx * tz; nz = vx * ty - vy * tx; ux = vx; uy = vy; uz = vz; }
      // from the open spread onto the page as it stands now
      const z = p[2], w = max(-1, min(1, p[0] / W)), X = max(abs(p[0]), W), side = (p[0] < 0 ? -1 : 1) * max(0, s * X - c * h), px = abs(p[0]) < W ? w * max(0, s * W - c * h) : side, py = c * X + s * h - (flat ? c * (X - abs(p[0])) : 0), r = (PI - th) / 2 * w, cr = cos(r), sr = sin(r), turn = (x, y) => [cr * x - sr * y, sr * x + cr * y];
      const [Tx, Ty] = turn(tx, ty), [Ux, Uy] = turn(ux, uy), [Nx, Ny] = turn(nx, ny), f = F[i]; f[0] = px; f[1] = py; f[2] = z; f[3] = Tx; f[4] = Ty; f[5] = tz; f[6] = Nx; f[7] = Ny; f[8] = nz; f[9] = Ux; f[10] = Uy; f[11] = uz;
      for (let k = 0; k < 8; k++) { const e = k % 4 < 2 ? t / 2 : -t / 2, w = k % 2 ? deep : 0, j = i * 8 + k; const y = py + Ny * e + Uy * w, m = flat ? 9 : max(0, y) * tn + 0.002; P.setXYZ(j, max(-m, min(m, px + Nx * e + Ux * w)), y, z + nz * e + uz * w); if (k < 4) { const d = e > 0 ? 1 : -1; N.setXYZ(j, Nx * d, Ny * d, nz * d); } else { const d = w ? 1 : -1; N.setXYZ(j, Ux * d, Uy * d, uz * d); } }       // never past the pages, which press it flat
    }
    P.needsUpdate = N.needsUpdate = true; if (this.L !== undefined) this.draw(this.L);
  }
  // how much of the roll's thickness there is room for, now that it lies on its side
  squash(v, y, r) { if (this.th > PI - 0.4) return 1; const s = sin(this.th / 2), c = cos(this.th / 2), up = v[0] < 0 ? c * y.x + s * y.y : -c * y.x + s * y.y, x = v[0] * (v[0] < 0 ? -s : s) + c * v[1]; if (abs(up) < 0.05) return 1; return max(0.06, min(1, (abs(x) * Math.tan(this.th / 2) + 0.004) / (2 * r * abs(up)))); }
  // Between two of its steps the line can lie straight or jump up in a zigzag (0 .. 1), as if the roll had let go of too much of it: which it then has
  zig(i0, i1) {
    const { q } = this, a = q[i0], b = q[i1], Q = q.slice(i0, i1 + 1).map(p => [...p]), l = this.T / this.n; this.loose = { from: i0 * l, long: (i1 - i0) * l, slack: (i1 - i0) * l - hypot(b[0] - a[0], b[2] - a[2]), k: 1 };
    return k => { this.loose.k = k; for (let i = i0 + 1; i < i1; i++) { const f = (i - i0) / (i1 - i0), p = Q[i - i0]; q[i][0] = a[0] + (b[0] - a[0]) * f + (p[0] - a[0] - (b[0] - a[0]) * f) * min(1, k); q[i][2] = a[2] + (b[2] - a[2]) * f + (p[2] - a[2] - (b[2] - a[2]) * f) * k; } };
  }
  // L: how much of it has come off the roll
  draw(L) {
    L = this.L = max(0, min(this.T, L)); const { n, T, all, F, roll, spin, deep } = this, x = L / T * n, i = min(n - 1, Math.floor(x)), f = x - i, a = F[i], b = F[i + 1], v = [...a].map((q, k) => q + (b[k] - q) * f), o = this.loose, off = o ? L - (1 - o.k) * o.slack * max(0, min(1, (L - o.from) / o.long)) : L, r = this.R(off), t = V3(v[3], v[4], v[5]).normalize(), u = V3(v[9], v[10], v[11]); u.addScaledVector(t, -u.dot(t)).normalize(); const y = new THREE.Vector3().crossVectors(u, t);
    this.mat.uniforms.uSlice.value.set(L / 2, L / 2); this.wind.uniforms.uSlice.value.set((L + all) / 2, (all - L) / 2);
    const flat = this.squash(v, y, r); roll.matrix.makeBasis(t.multiplyScalar(1 + 0.45 * (1 - flat)), y.clone().multiplyScalar(flat), u).setPosition(v[0] + y.x * r * flat, v[1] + y.y * r * flat, v[2] + y.z * r * flat); roll.matrixWorldNeedsUpdate = true; spin.rotation.z = -PI / 2 + 2 * PI * r / this.pitch; this.disc.scale.set(max(0.001, r - 0.002), max(0.001, r - 0.002), 1); this.r = r; this.p = v;
  }
}
