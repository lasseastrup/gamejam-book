// A box of cut paper. Everything here is drawn with scissors: outlines, layers,
// pleats and curls. Shapes stand on y = 0 with their middle at x = 0, and come
// back as lists of cut pieces, ready to be glued onto a panel.
import * as THREE from 'three';
import { cut, put, warp, glue, poly, blob, smoothPoly, rect, circ, hole, star, ring, rr, rnd, reseed, ink, T, V2, piece, card } from './sheet.js';

const { sin, cos, PI, max, min, abs, sqrt, hypot } = Math;
export const lerp = (a, b, t) => a + (b - a) * t;
const at = (g, x, y, z = 0, rz = 0, s = 1) => put(g, x, y, z, rz, s);

// ---- cutting things in two along the crease (x = 0)
export function halves(g) {
  const names = Object.keys(g.attributes), A = names.map(n => g.attributes[n]), S = A.map(a => a.itemSize), P = g.attributes.position.array, idx = g.index.array;
  return [-1, 1].map(side => {
    const D = names.map(() => []), I = [], seen = new Map(); let n = 0;
    const keep = i => { let k = seen.get(i); if (k === undefined) { seen.set(i, k = n++); A.forEach((a, q) => { for (let c = 0; c < S[q]; c++) D[q].push(a.array[i * S[q] + c]); }); } return k; };
    const mid = (i, j, t) => { A.forEach((a, q) => { for (let c = 0; c < S[q]; c++) { const u = a.array[i * S[q] + c]; D[q].push(u + (a.array[j * S[q] + c] - u) * t); } }); return n++; };
    for (let i = 0; i < idx.length; i += 3) {
      const t = [idx[i], idx[i + 1], idx[i + 2]], d = t.map(k => P[k * 3] * side); if (d.every(x => x <= 1e-6)) continue;
      if (d.every(x => x >= -1e-6)) { I.push(...t.map(keep)); continue; }
      const p = []; for (let k = 0; k < 3; k++) { const a = d[k], b = d[(k + 1) % 3]; if (a >= 0) p.push(keep(t[k])); if (a * b < 0) p.push(mid(t[k], t[(k + 1) % 3], a / (a - b))); }
      for (let k = 2; k < p.length; k++) I.push(p[0], p[k - 1], p[k]);
    }
    if (!I.length) return null; const o = new THREE.BufferGeometry(); names.forEach((m, q) => o.setAttribute(m, new THREE.Float32BufferAttribute(D[q], S[q]))); o.setIndex(I); return o;
  });
}

// tells every point of a half how far it is from the fold (material.js cracks the paper there, in ultra)
export function folded(g) { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = 1 - Math.abs(p.getX(i)); g.setAttribute('aFold', new THREE.BufferAttribute(a, 1)); return g; }

// ---- outlines from a line of path text: M L H V C Q Z, y up, in hundredths
export function pen(d, k = 0.01) {
  const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+/g), subs = []; let i = 0, c = '', x = 0, y = 0, p = null; const n = () => +tk[i++];
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) c = tk[i++]; const rel = c === c.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (c.toUpperCase()) {
      case 'M': x = ox + n(); y = oy + n(); p = new THREE.Shape(); p.moveTo(x * k, y * k); subs.push(p); c = rel ? 'l' : 'L'; break;
      case 'L': x = ox + n(); y = oy + n(); p.lineTo(x * k, y * k); break;
      case 'H': x = ox + n(); p.lineTo(x * k, y * k); break;
      case 'V': y = oy + n(); p.lineTo(x * k, y * k); break;
      case 'C': { const a = [n(), n(), n(), n(), n(), n()].map((v, j) => (v + (j % 2 ? oy : ox)) * k); p.bezierCurveTo(...a); x = a[4] / k; y = a[5] / k; break; }
      case 'Q': { const a = [n(), n(), n(), n()].map((v, j) => (v + (j % 2 ? oy : ox)) * k); p.quadraticCurveTo(...a); x = a[2] / k; y = a[3] / k; break; }
      case 'Z': break;
      default: throw new Error('pen: ' + c);
    }
  }
  const pts = subs.map(s => s.getPoints(8)), inside = (q, r) => { let o = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a].y > q.y) !== (r[b].y > q.y) && q.x < (r[b].x - r[a].x) * (q.y - r[a].y) / (r[b].y - r[a].y) + r[a].x) o = !o; return o; };
  const out = []; subs.forEach((s, a) => { const h = subs.findIndex((_, b) => b !== a && inside(pts[a][0], pts[b]) && !subs.some((_, e) => e !== a && e !== b && inside(pts[a][0], pts[e]) && inside(pts[e][0], pts[b]))); const depth = subs.filter((_, b) => b !== a && inside(pts[a][0], pts[b])).length; if (depth % 2) subs[h].holes.push(new THREE.Path(pts[a])); else out.push(s); });
  return out;
}
// a line with a width that can change along it: stems, wires, spirals
export function stroke(pts, w, { w1 = w, round = true } = {}) {
  const L = [], R = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, t = i / (n - 1), h = lerp(w, w1, t) / 2; L.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); R.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
  const cap = (p, q, h) => { if (!round || h < 0.002) return []; const a = Math.atan2(p[1] - q[1], p[0] - q[0]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return [1, 2, 3].map(i => [c[0] + cos(a - i * PI / 4) * h / 2, c[1] + sin(a - i * PI / 4) * h / 2]); };
  return poly([...L, ...cap(L[n - 1], R[n - 1], w1), ...R.reverse(), ...cap(R[n - 1], L[0], w)]);
}
export const curve = (pts, div = 8, closed = false) => smoothPoly(pts, closed, div).map(p => [p.x, p.y]);

// a sheet made from a function: f(u, v) -> [x, y, z], u and v from 0 to 1. For anything softly curved
export function sheet(nx, ny, f, { color = ink.white, back, thin = 1.4, t = 0.003, close = false } = {}) {
  const P = [], N = [], UV = [], C = [], E = [], I = [], a = new THREE.Color(color), b = new THREE.Color(back ?? color), q = Array.from({ length: (nx + 1) * (ny + 1) }, (_, k) => new THREE.Vector3(...f((k % (nx + 1)) / nx, Math.floor(k / (nx + 1)) / ny))), id = (i, j) => j * (nx + 1) + i, ou = rnd() * 5, U = new THREE.Vector3(), W = new THREE.Vector3(), n = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { U.subVectors(q[id(min(nx, i + 1), j)], q[id(max(0, i - 1), j)]); if (close && (i === 0 || i === nx)) U.subVectors(q[id(1, j)], q[id(nx - 1, j)]); W.subVectors(q[id(i, min(ny, j + 1))], q[id(i, max(0, j - 1))]); n.push(U.clone().cross(W).normalize()); }
  for (const s of [1, -1]) { const o = P.length / 3; q.forEach((p, k) => { P.push(p.x + n[k].x * t / 2 * s, p.y + n[k].y * t / 2 * s, p.z + n[k].z * t / 2 * s); N.push(n[k].x * s, n[k].y * s, n[k].z * s); UV.push(p.x + ou, p.y + p.z); const c = s > 0 ? a : b; C.push(c.r, c.g, c.b, thin); E.push(0); }); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const A = o + id(i, j), B = o + id(i + 1, j), D = o + id(i, j + 1), F = o + id(i + 1, j + 1); s > 0 ? I.push(A, B, F, A, F, D) : I.push(A, F, B, A, D, F); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); return g;
}

// the same sheet, but it goes on moving: f(u, v, k) -> [x, y, z], where k is whatever it moves by
export class Skin {
  constructor(nx, ny, f, k, o = {}) { Object.assign(this, { nx, ny, f, t: o.t ?? 0.003, close: !!o.close, q: new Float32Array((nx + 1) * (ny + 1) * 3) }); this.g = piece(sheet(nx, ny, (u, v) => f(u, v, k), o), { mat: o.mat, name: o.name }); this.g.frustumCulled = false; if (o.free) this.g.userData.noCheck = true; }
  set(k) {
    const { nx, ny, f, q, t, close } = this, w = nx + 1, n = w * (ny + 1), P = this.g.geometry.attributes.position, N = this.g.geometry.attributes.normal, p = P.array, m = N.array;
    for (let j = 0, i = 0; j <= ny; j++) for (let a = 0; a <= nx; a++, i += 3) { const r = f(a / nx, j / ny, k); q[i] = r[0]; q[i + 1] = r[1]; q[i + 2] = r[2]; }
    for (let j = 0, i = 0; j <= ny; j++) for (let a = 0; a <= nx; a++, i++) {
      const edge = close && (a === 0 || a === nx), l = (edge ? j * w + nx - 1 : a ? i - 1 : i) * 3, r = (edge ? j * w + 1 : a < nx ? i + 1 : i) * 3, d = (j ? i - w : i) * 3, u = (j < ny ? i + w : i) * 3, ax = q[r] - q[l], ay = q[r + 1] - q[l + 1], az = q[r + 2] - q[l + 2], bx = q[u] - q[d], by = q[u + 1] - q[d + 1], bz = q[u + 2] - q[d + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const s = 1 / (hypot(x, y, z) || 1); x *= s; y *= s; z *= s; const o = i * 3, e = o + n * 3;
      p[o] = q[o] + x * t / 2; p[o + 1] = q[o + 1] + y * t / 2; p[o + 2] = q[o + 2] + z * t / 2; p[e] = q[o] - x * t / 2; p[e + 1] = q[o + 1] - y * t / 2; p[e + 2] = q[o + 2] - z * t / 2; m[o] = x; m[o + 1] = y; m[o + 2] = z; m[e] = -x; m[e + 1] = -y; m[e + 2] = -z;
    } P.needsUpdate = N.needsUpdate = true;
  }
}
// a round wall folded like an accordion: r wide, h high when it stands. It never stretches: what it loses in height it takes in towards the middle
export class Bellows {
  constructor(r, h, n, { m = 40, d = 0.010, color = ink.white, thin = 1.2 } = {}) {
    const c = new THREE.Color(color), V = n * 4 * (m + 1), I = [], U = new Float32Array(V * 2), C = new Float32Array(V * 4); Object.assign(this, { r, h, n, m, s: hypot(h / n / 2, d) });
    for (let b = 0; b < n * 2; b++) for (let i = 0; i <= m; i++) for (let e = 0; e < 2; e++) { const j = (b * (m + 1) + i) * 2 + e; U.set([i / m * 2 * PI * r, (b + e) * h / n / 2], j * 2); C.set([c.r, c.g, c.b, thin], j * 4); if (i < m) { if (e) I.push(j - 1, j + 1, j + 2, j - 1, j + 2, j); } }
    const g = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', new Float32Array(V * 3), 3], ['normal', new Float32Array(V * 3), 3], ['uv', U, 2], ['color', C, 4], ['aEdge', new Float32Array(V), 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, z)); g.setIndex(I); this.g = piece(g); this.g.frustumCulled = false; this.now = -1; this.set(1);
  }
  set(k) {
    if (abs(k - this.now) < 1e-3) return; this.now = k; const { r, h, n, m, s } = this, dy = min(s * 0.998, max(0.0004, h / n / 2 * k)), d = sqrt(max(0, s * s - dy * dy)), P = this.g.geometry.attributes.position, N = this.g.geometry.attributes.normal, l = 1 / s; this.y = dy * n * 2;
    for (let b = 0; b < n * 2; b++) { const a = b % 2 ? r - d : r, e = b % 2 ? r : r - d, nr = dy * l, ny = (a - e) * l; for (let i = 0; i <= m; i++) { const q = -i / m * 2 * PI, x = cos(q), z = sin(q), j = (b * (m + 1) + i) * 2; P.setXYZ(j, x * a, b * dy, z * a); P.setXYZ(j + 1, x * e, (b + 1) * dy, z * e); N.setXYZ(j, x * nr, ny, z * nr); N.setXYZ(j + 1, x * nr, ny, z * nr); } } P.needsUpdate = N.needsUpdate = true;
  }
}
// many of the same, in one mesh: .at(i, matrix) puts one of them somewhere
export class Many {
  constructor(geos, n, o = {}) { const one = Array.isArray(geos) ? glue(geos) : geos; this.k = one.attributes.position.count; this.p = one.attributes.position.array.slice(); this.n = one.attributes.normal.array.slice(); this.g = piece(glue(Array.from({ length: n }, () => one.clone())), o); this.g.frustumCulled = false; if (o.free ?? true) this.g.userData.noCheck = true; }
  at(i, M) { const e = M.elements, { k, p, n } = this, P = this.g.geometry.attributes.position, N = this.g.geometry.attributes.normal, a = P.array, b = N.array; for (let j = 0, q = i * k * 3; j < k * 3; j += 3, q += 3) { const x = p[j], y = p[j + 1], z = p[j + 2], u = n[j], v = n[j + 1], w = n[j + 2]; a[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; b[q] = e[0] * u + e[4] * v + e[8] * w; b[q + 1] = e[1] * u + e[5] * v + e[9] * w; b[q + 2] = e[2] * u + e[6] * v + e[10] * w; } P.needsUpdate = N.needsUpdate = true; }
}

// ---- giving flat paper a shape
export const pleats = (g, n, d, x0, x1) => warp(g, (x, y, z) => [x, y, z + d * sin((x - x0) / (x1 - x0) * n * PI * 2) * (0.35 + 0.65 * min(1, max(0, 1 - y / 9)))]);
export const ridge = (g, d, x0 = 0) => warp(g, (x, y, z) => [x, y, z - abs(x - x0) * d]);                       // folded once down its middle
export const belly = (g, d, w, x0 = 0) => warp(g, (x, y, z) => [x, y, z + d * (1 - ((x - x0) / w) ** 2)]);        // bowed out
export const nod = (g, d, h) => warp(g, (x, y, z) => { const t = max(0, y / h); return [x, y * (1 - d * d * t * 0.3), z + d * h * t * t]; });  // top leans out

// ---- outdoors
export function waves(w, h, { n = 7, amp = 0.05, color = ink.sea2, foam = ink.white, seed = 1, lean = 0.4, base = 0, thin = 1 } = {}) {
  reseed(seed); const ph = rnd(), top = [], N = n * 14, f = x => { const u = (x / w + 0.5) * n + ph, k = u - Math.floor(u), s = k + lean * 0.16 * sin(k * 2 * PI); return amp * (0.5 - 0.5 * cos(2 * PI * s)) ** 0.8 * (0.8 + 0.2 * sin(u * 1.7 + ph * 9)); };
  for (let i = 0; i <= N; i++) { const x = -w / 2 + w * i / N; top.push([x, h + f(x)]); }
  const out = [cut(poly([[-w / 2, base], [w / 2, base], ...top.slice().reverse()]), { color, thin })];
  if (foam) out.push(at(cut(poly([...top.map(p => [p[0], p[1] - 0.013 - 0.6 * (p[1] - h) * 0.4]), ...top.slice().reverse().map(p => [p[0], p[1] + 0.003])]), { color: foam, t: 0.004 }), 0, 0, 0.007));
  return out;
}
export function cloud(w, { color = ink.white, seed = 3, n = 5, flat = true } = {}) {
  reseed(seed); const c = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n * 2 - 1; const r = w * (0.13 + 0.11 * (1 - u * u)) * rr(0.85, 1.12); return [u * w * 0.34, r * 0.55, r]; }), up = [], lo = [], x0 = min(...c.map(q => q[0] - q[2])), x1 = max(...c.map(q => q[0] + q[2])), N = 64;
  for (let i = 0; i <= N; i++) { const x = lerp(x0, x1, 0.5 - 0.5 * cos(PI * i / N)); let a = -9, b = 9; for (const [cx, cy, r] of c) { const q = r * r - (x - cx) ** 2; if (q >= 0) { a = max(a, cy + sqrt(q)); b = min(b, cy - sqrt(q)); } } if (a < -8) continue; up.push([x, a]); lo.push([x, flat ? max(b, 0) : b]); }
  return [cut(poly([...lo, ...up.reverse()]), { color })];
}
export function hills(w, h, { n = 3, seed = 1, color = ink.white, rough = 0.35, tooth = 0 } = {}) {
  reseed(seed); const a = [rr(0, 6), rr(0, 6), rr(0, 6)], p = [[-w / 2, 0], [w / 2, 0]], N = 60; for (let i = N; i >= 0; i--) { const u = i / N; let y = h * (1 - rough + rough * (0.6 * sin(u * n * 2 * PI + a[0]) + 0.3 * sin(u * n * 4.3 * PI + a[1]) + 0.1 * sin(u * n * 9 * PI + a[2]))); if (tooth) y += tooth * rnd(); p.push([(u - 0.5) * w, y]); } return [cut(poly(p), { color })];
}
export function tree(h, { color = ink.white, seed = 1, trunk = ink.white } = {}) {      // a round tree, three leaves of paper deep
  reseed(seed); const r = h * 0.33, out = [cut(poly([[-h * 0.035, 0], [h * 0.035, 0], [h * 0.02, h * 0.6], [-h * 0.02, h * 0.6]]), { color: trunk })];
  for (let k = 0; k < 3; k++) { const q = r * (1 - k * 0.24), pts = Array.from({ length: 11 }, (_, i) => { const t = i / 11 * 2 * PI; return [cos(t) * q * rr(0.86, 1.08), h - r + sin(t) * q * rr(0.86, 1.08) + k * r * 0.12]; }); out.push(cut(blob(pts), { color, z: 0.008 + k * 0.011 })); } return out;
}
export function pine(h, { color = ink.white, n = 5 } = {}) { const out = []; for (let k = 0; k < n; k++) { const y = h * (0.12 + 0.8 * k / n), w = h * 0.27 * (1 - k / (n + 0.4)), q = h * 0.34, p = [[-w, y], [-w * 0.5, y + 0.03 * h], [0, y - 0.012 * h], [w * 0.5, y + 0.03 * h], [w, y], [0, y + q]]; out.push(ridge(cut(poly(p), { color, max: h * 0.12 }), 0.3)); at(out[k], 0, 0, 0.004 + k * 0.004); } out.push(cut(rect(h * 0.05, h * 0.2), { color })); return out; }
// a fern: a stem that ends in a curl. open: 0 rolled up, 1 stretched out
export function fern(h, { color = ink.white, open = 0.3, side = 1, leaves = 13, w = 0.03, len = 0.2 } = {}) {
  const N = 90, p = [[0, 0]], turns = lerp(2.3, 0.35, open); let a = PI / 2, x = 0, y = 0; const s = h * 1.5 / N;
  for (let i = 1; i <= N; i++) { const t = i / N; a -= side * (t < 0.4 ? 0.1 / N : turns * 2 * PI * ((t - 0.4) / 0.6) ** 1.8 * 2.8 / N / 0.6); const q = s * (t < 0.4 ? 1 : lerp(1, 0.16, ((t - 0.4) / 0.6) ** 0.8)); x += cos(a) * q; y += sin(a) * q; p.push([x, y]); }
  const out = [cut(stroke(p, w * h * 1.9, { w1: w * h * 0.5 }), { color })];
  for (let k = 0; k < leaves; k++) { const i = Math.floor(N * (0.10 + 0.52 * k / leaves)), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]), l = h * len * sin(PI * (0.28 + 0.68 * k / leaves)); for (const m of [-1, 1]) { const g = cut(blob([[0, 0], [l * 0.35, l * 0.15], [l * 0.75, l * 0.1], [l, 0], [l * 0.7, -l * 0.07], [l * 0.3, -l * 0.08]]), { color, t: 0.004, max: l * 0.4 }); warp(g, (X, Y, Z) => [X, Y, Z + X * X * 0.5 / l * (m > 0 ? 1 : 0.6)]); out.push(at(g, p[i][0], p[i][1], 0.003, b + m * lerp(1.05, 0.6, k / leaves))); } }
  return out;
}
export function gull(s, color = ink.white) { return [ridge(cut(pen('M-50 8C-38 26 -16 24 0 4C16 24 38 26 50 8C36 15 18 10 0 -8C-18 10 -36 15 -50 8Z', s / 100), { color, max: s * 0.2 }), -0.35)]; }
export function grass(w, h, { n = 40, color = ink.white, seed = 4 } = {}) { reseed(seed); const p = [[w / 2, 0], [-w / 2, 0]]; for (let i = 0; i < n; i++) { const x = -w / 2 + w * i / n, d = w / n, k = h * rr(0.5, 1); p.push([x, h * 0.16], [x + d * 0.5 + rr(-0.6, 0.6) * d, k], [x + d, h * 0.16]); } return [cut(poly(p), { color })]; }

// ---- light, sky, weather
export const moon = (r, color = ink.gold) => [cut(circ(r, 0, r), { color, seg: 24 }), ...[[-0.3, 0.2, 0.2], [0.25, -0.25, 0.28], [0.1, 0.42, 0.13]].map(([x, y, s]) => cut(ring(r * s, r * 0.03, x * r, r + y * r), { color, z: 0.006, t: 0.003 }))];
export function rays(r0, r1, n, { color = ink.gold, w = 0.5 } = {}) { return Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * PI, h = PI / n * w, l = i % 2 ? r1 : lerp(r0, r1, 0.72); return poly([[cos(a - h) * r0, sin(a - h) * r0], [cos(a + h) * r0, sin(a + h) * r0], [cos(a) * l, sin(a) * l]]); }).map(s => cut(s, { color })); }
export function drops(w, h, n, { color = ink.white, seed = 8, len = 0.09 } = {}) { reseed(seed); return Array.from({ length: n }, () => { const l = len * rr(0.6, 1.3), x = rr(-w / 2, w / 2), y = rr(0, h); return poly([[x - 0.0035, y], [x + 0.0035, y], [x + 0.001, y + l], [x - 0.001, y + l]]); }); }

// ---- indoors
export function windowFrame(w, h, { bars = [1, 1], f = 0.045, sill = true, color = ink.white, arch = 0 } = {}) {   // gives { hole, geos }: cut the hole out of the wall
  const o = rect(w, h, 0, 0, 0.004), geos = [], t = f * 0.42; const F = rect(w + f * 2, h + f * 2, 0, -f, 0.01); F.holes = [hole(o)]; geos.push(cut(F, { color, z: 0.010, t: 0.014 }));
  for (let i = 1; i <= bars[0]; i++) geos.push(cut(rect(t, h, -w / 2 + w * i / (bars[0] + 1), 0), { color, z: 0.004 })); for (let i = 1; i <= bars[1]; i++) geos.push(cut(rect(w, t, 0, h * i / (bars[1] + 1) - t / 2), { color, z: 0.004 }));
  if (sill) geos.push(put(cut(rect(w + f * 3.4, 0.055, 0, 0, 0.006), { color, t: 0.012 }), 0, -f, 0.012, 0, 1, 0, -PI / 2 + 0.0)); void arch; return { hole: o, geos };
}
export function curtain(w, h, { color = ink.white, side = 1, n = 5, tie = 0.36, thin = 1.6, d = 0.014 } = {}) {    // hangs from y = h, gathered at one side
  const k = t => t < tie ? lerp(0.66, 0.42, (t / tie) ** 1.5) : lerp(0.42, 1, ((t - tie) / (1 - tie)) ** 0.7), g = sheet(n * 6, 14, (u, v) => { const q = side > 0 ? u : 1 - u; return [w * k(v) * q * side, h * v, d * (1.2 + sin(q * n * 2 * PI) * (0.6 + 0.4 * v))]; }, { color, thin });
  return [g, cut(rect(w * 0.5, h * 0.035, w * 0.22 * side, h * (tie - 0.018), 0.006), { color, z: d * 2 + 0.006 })];
}
const JAR = { jar: 'M-9 0H9V2C10 4 10 18 9 20H7V24H-7V20H-9C-10 18 -10 4 -9 2Z', bottle: 'M-5 0H5V18C5 23 2 23 2 28V33H-2V28C-2 23 -5 23 -5 18Z', bowl: 'M-6 0H6C12 4 14 9 14 13H-14C-14 9 -12 4 -6 0Z', cup: 'M-7 0H7L9 15H-9ZM9 12C15 12 15 4 8 4L8 6C12 6 12 10 9 10Z', plate: 'M-13 13A0', pot: 'M-8 0H8L10 13H12V17H-12V13H-10Z', kettle: 'M-12 0H12C15 6 13 16 7 19H-7C-13 16 -15 6 -12 0ZM12 8L21 17L18 19L9 12ZM-8 19C-8 31 8 31 8 19L6 19C6 28 -6 28 -6 19Z', mug: 'M-7 0H7V15H-7ZM7 12C13 13 13 3 7 3V5C11 5 10 10 7 10Z', clock: 'M0 0' };
export const thing = (name, s = 1, color = ink.white, z = 0) => cut(pen(JAR[name], 0.006 * s), { color, z });
// a bowl of fruit: one behind the other, each a sheet of its own, and the bowl in front of them all
export const fruit = (s = 1, { bowl = ink.white, colors = [0xf2a552, 0xee9440, 0xf6b264], leaf = 0x6f9a5e } = {}) => [...[[0.003, 0.122, 0.0353], [-0.040, 0.094, 0.0365], [0.0424, 0.092, 0.0365]].flatMap(([x, y, r], i) => [cut(circ(r * s, x * s, y * s), { z: -0.028 + 0.0085 * i, t: 0.006, color: colors[i % colors.length], seg: 20 }), cut(star(0.010 * s, 0.004 * s, 5, (x + 0.006) * s, (y + r * 0.52) * s), { z: -0.0235 + 0.0085 * i, t: 0.002, color: leaf })]), thing('bowl', s, bowl)];
export const plate = (r, color = ink.white, z = 0) => [cut(circ(r, 0, r), { color, z, seg: 18 }), cut(ring(r * 0.68, r * 0.07, 0, r), { color: color === ink.white ? color : 0xfaf5ec, z: z + 0.006, t: 0.003, seg: 18 })];
// colors: what stands on it, one after the other, in these colours. color: the board
export function shelf(w, names, { s = 1, color: wood = ink.white, colors = null, depth = 0.05, seed = 2 } = {}) { reseed(seed); const n = names.length, out = [put(cut(rect(w, depth, 0, 0), { color: wood, t: 0.012 }), 0, 0, 0, 0, 1, 0, PI / 2)]; let c = 0; names.forEach((k, i) => { const color = colors ? colors[c++ % colors.length] : wood; const x = -w / 2 + w * (i + 0.5) / n; if (k === 'plate') out.push(...plate(0.05 * s, color, 0.02).map(g => at(g, x, 0.006))); else if (k === 'books') { let q = -0.045; for (let j = 0; j < 4; j++) { const b = rr(0.014, 0.024) * s, h = rr(0.08, 0.12) * s; out.push(cut(rect(b * 0.88, h, x + q + b / 2, 0.006), { color: colors && j ? colors[c++ % colors.length] : color, z: 0.02 })); q += b; } } else if (k !== '') out.push(at(thing(k, s, color), x, 0.006, 0.022 + 0.004 * (i % 2))); }); return out; }
export function panelled(w, h, nx, ny, { color = ink.white, frame = color, brass = color, m = 0.02, knob = true, z = 0 } = {}) {               // cupboard doors: each a raised frame
  const out = [cut(rect(w, h), { color, z })], cw = w / nx, ch = h / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = -w / 2 + cw * (i + 0.5), y = ch * j + m * 0.5, f = rect(cw - m, ch - m, x, y, 0.008); f.holes = [hole(rect(cw - m * 3.6, ch - m * 3.6, x, y + m * 1.3, 0.004))]; out.push(cut(f, { color: frame, z: z + 0.009, t: 0.008 })); if (knob) out.push(cut(circ(0.009, x + (i % 2 ? -1 : 1) * (cw / 2 - m * 1.7), y + ch * 0.5), { color: brass, z: z + 0.018, t: 0.012, seg: 6 })); } return out;
}
export function tiles(w, h, nx, ny, { color = ink.white, gap = 0.004, z = 0 } = {}) { const out = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push(rect(w / nx - gap, h / ny - gap, -w / 2 + w / nx * (i + 0.5), h / ny * j + gap / 2, 0.003)); return [cut(out, { color, z, t: 0.004, seg: 2 })]; }
export function chair(h, color = ink.white) { return [cut(pen('M-20 0H-15V42H15V0H20V48L18 100H13L14 84H-14L-13 100H-18L-20 48ZM-14 78H14L15 54H-15ZM-9 78H-6V54H-9ZM-1 78H2V54H-1ZM6 78H9V54H6Z', h / 100), { color })]; }
export function bike(s, { color = ink.white, frame = color } = {}) {
  const W = 0.34 * s, r = 0.25 * s, out = [], w = 0.013 * s, L = (a, b, k = 1, c = frame, z = 0.008) => out.push(cut(stroke([a, b], w * k), { color: c, z }));
  for (const x of [-W, W]) { out.push(cut(ring(r, w * 1.5, x, r), { color, seg: 26 })); for (let i = 0; i < 9; i++) { const a = i / 9 * PI; out.push(cut(stroke([[x - cos(a) * r * 0.97, r - sin(a) * r * 0.97], [x + cos(a) * r * 0.97, r + sin(a) * r * 0.97]], w * 0.22), { color, t: 0.002 })); } out.push(cut(circ(w * 1.6, x, r), { color, z: 0.006 })); }
  const B = [0, r * 0.95], S = [-W * 0.38, r * 2.15], H = [W * 0.62, r * 2.1], hb = [W * 0.5, r * 2.62]; L([-W, r], B); L([-W, r], S); L(B, S); L(B, H); L(S, H); L([W, r], hb); L(S, [-W * 0.44, r * 2.42]); out.push(cut(blob([[-W * 0.72, r * 2.42], [-W * 0.3, r * 2.5], [-W * 0.14, r * 2.44], [-W * 0.42, r * 2.34]]), { color, z: 0.014 })); out.push(cut(stroke(curve([[W * 0.36, r * 2.8], [W * 0.56, r * 2.66], [W * 0.44, r * 2.5], [W * 0.28, r * 2.52]]), w * 1.2), { color, z: 0.016 })); out.push(cut(ring(r * 0.26, w, ...B), { color, z: 0.013 })); L([B[0] - r * 0.3, B[1] - r * 0.2], [B[0] + r * 0.3, B[1] + r * 0.2], 0.8, color, 0.018); return out;
}
export function skyline(w, h, { seed = 1, n = 9, lit = 0.3, color = ink.white, win = 0.02 } = {}) {               // windows are real holes; some are filled with thin yellow paper
  reseed(seed); const out = [], glow = []; let x = -w / 2; const s = w / n; for (let i = 0; i < n; i++) { const b = s * rr(0.75, 1.25), H = h * rr(0.45, 1) * (0.75 + 0.25 * sin(i / n * PI)), W = min(b, w / 2 - x); if (W < 0.03) break; const c = x + W / 2, kind = rnd(), p = kind < 0.3 ? [[x, 0], [x + W, 0], [x + W, H * 0.88], [c, H], [x, H * 0.88]] : kind < 0.5 ? [[x, 0], [x + W, 0], [x + W, H * 0.9], [c + W * 0.2, H * 0.9], [c + W * 0.2, H], [c - W * 0.1, H], [c - W * 0.1, H * 0.9], [x, H * 0.9]] : [[x, 0], [x + W, 0], [x + W, H * 0.92], [x, H * 0.92]], holes = [], nx = max(1, Math.floor(W / (win * 2.3))), ny = Math.floor(H * 0.8 / (win * 2.8)), dx = W / (nx + 0.4), dy = H * 0.82 / (ny + 0.3); for (let a = 0; a < nx; a++) for (let e = 0; e < ny; e++) { if (rnd() < 0.12) continue; const r = rect(win, win * 1.45, x + dx * (a + 0.7), 0.02 + dy * (e + 0.3)); holes.push(hole(r)); if (rnd() < lit) glow.push(rect(win * 1.5, win * 1.9, x + dx * (a + 0.7), 0.014 + dy * (e + 0.3))); } const sh = poly(p); sh.holes = holes; out.push(cut(sh, { color, z: (i % 2) * 0.012, seg: 1 })); x += W; } return { geos: out, glow };
}

// ---- parties
export function bunting(a, b, sag, n, colors, { s = 0.09, seed = 5, string = ink.white } = {}) { reseed(seed); const f = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t)], out = [cut(stroke(Array.from({ length: 24 }, (_, i) => f(i / 23)), 0.006), { color: string })]; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = f(t), q = f(t + 0.01), g = cut(poly([[-s * 0.42, 0], [0, -s], [s * 0.42, 0]]), { color: colors[i % colors.length], t: 0.004, max: s * 0.5, thin: 1.6 }); warp(g, (x, y, z) => [x, y, z + y * y * 1.2]); out.push(at(g, p[0], p[1], 0.005, Math.atan2(q[1] - p[1], q[0] - p[0]))); } return out; }

// ---- paper that folds round an axis: honeycomb balls, bells, lanterns, sliced
// marks. One mesh; press(open) spreads its leaves from flat (0) to round (1)
export function honey(profile, { n = 26, color = ink.white, cover, thin = 1.5, t = 0.0022, mat, round = 1, seg = 1 } = {}) {            // cover: the colour of what lies on top as long as it is folded flat. When it is open all the way round, those two leaves meet back to back
  const y0 = profile[0][1], y1 = profile[profile.length - 1][1], leaf = cut(poly([[0, y0], ...profile, [0, y1]]), { t, color, thin, seg }), base = [], P0 = leaf.attributes.position, N0 = leaf.attributes.normal, one = P0.count, list = Array.from({ length: n }, () => leaf.clone()), g = glue(list), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < one; i++) base.push([P0.getX(i), P0.getY(i), P0.getZ(i), N0.getX(i), N0.getY(i), N0.getZ(i)]);
  const m = piece(g, { mat: mat ?? card() }); let last = -1; m.frustumCulled = false;
  // half the leaves lie one way and half the other; opening fans each half out to a right angle on both sides
  const way = Array.from({ length: n }, (_, l) => { const h = l % 2, c = h ? Math.floor(n / 2) : Math.ceil(n / 2); return [h ? 0 : PI, cover === undefined ? ((Math.floor(l / 2) + 0.5) / c - 0.5) * PI * round : (Math.floor(l / 2) / (c - 1) - 0.5) * (PI - 0.05)]; });
  if (cover !== undefined) { const c = new THREE.Color(cover), C = g.attributes.color, a = way.map(w => (w[0] ? -1 : 1) * w[1]); for (const h of [0, 1]) { let b = h; for (let l = h; l < n; l += 2) if (a[l] > a[b]) b = l; for (let i = 0; i < one; i++) if (N0.getZ(i) * (h ? 1 : -1) > 0.5) C.setXYZ(b * one + i, c.r, c.g, c.b); } }
  m.press = open => { open = min(1, max(cover === undefined ? 0 : 0.012, open)); if (abs(open - last) < 2e-3) return; last = open; for (let l = 0; l < n; l++) { const a = way[l][0] + way[l][1] * open, c = cos(a), s = sin(a); for (let i = 0; i < one; i++) { const [x, y, z, nx, ny, nz] = base[i], k = l * one + i; P.setXYZ(k, x * c - z * s, y, x * s + z * c); N.setXYZ(k, nx * c - nz * s, ny, nx * s + nz * c); } } P.needsUpdate = N.needsUpdate = true; };
  m.slim = min(...profile.filter(p => p[0] > 0.01).map(p => p[1] / p[0])); m.press(1); g.computeBoundingSphere(); return m;      // slim: the least height for its width, which says how far it may open in a gutter
}
export const ballProfile = (r, y = 0, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + PI * i / n; return [cos(a) * r + 0.0005, y + r + sin(a) * r]; });
export { at, T };
