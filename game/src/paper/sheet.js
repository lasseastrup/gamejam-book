// Scissors. Shapes are cut out of sheets with a real thickness: a front, a
// back, and the white edge where the blade went. Pieces that move together
// are glued into one mesh.
import * as THREE from 'three';
import { paper } from '../core/material.js';
import { SOLID, CASTS, CLEAR } from '../core/gfx.js';

export const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const T = 0.0065;                                   // card: a bit over a millimetre
export const ink = {
  white: 0xf6f2ea, cream: 0xf0e8d8, red: 0xd9382c, yellow: 0xffc31f, orange: 0xf07c22, rose: 0xe48a92, green: 0x4f8a66,
  sea1: 0xa9d3e3, sea2: 0x2f80b8, sea3: 0x1c4f87, sky: 0x79bfe0, night: 0x1f2b55, night2: 0x2d3c72, gold: 0xf1ce84, kraft: 0xb98a5a, char: 0x3b3a40, grey: 0xc9c6c0,
};
let seed = 7; export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const reseed = n => { seed = (n * 7919 + 13) % 2147483646 + 1; };
export const rr = (a, b) => a + (b - a) * rnd();
const colOf = c => c.isColor ? c : new THREE.Color(c);

class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.e = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c, a, e) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r, c.g, c.b, a); this.e.push(e); return this.p.length / 3 - 1; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(this.e, 1));
    g.setIndex(this.i); return g;
  }
}

// How finely curves are cut. For ultra so finely that nobody finds a corner in them, not even in 4K (stage.js)
export const knife = { fine: () => false };
const NEAR = 0.0002;                          // that far a corner may stand off its curve then
// An outline is a row of points. Where it turns a little, and again and again the same way, a curve was meant, and it gets more of them.
// Corners stay corners, and a single bend stays a bend.
function round(ring) {
  const n = ring.length; if (n < 7) return ring;
  const E = ring.map((p, i) => { const q = ring[(i + 1) % n]; return [q.x - p.x, q.y - p.y]; }), L = E.map(e => Math.hypot(...e)), W = new Float32Array(n), run = new Uint16Array(n);
  for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, a = E[h], b = E[i], w = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); W[i] = Math.abs(w) > 1e-4 && Math.abs(w) < 0.46 && Math.max(L[h], L[i]) < 2.6 * Math.min(L[h], L[i]) ? w : 0; }
  for (let i = 0; i < n; i++) if (W[i]) { let k = 1; for (let j = 1; j < 3 && W[(i + j) % n] * W[i] > 0; j++) k++; for (let j = 1; j < 3 && W[(i + n - j) % n] * W[i] > 0; j++) k++; run[i] = k; }
  const out = [], turn = ([x, y], w) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = ring[i], q = ring[j], l = L[i], A = run[i] > 2, B = run[j] > 2; out.push(p); if (!A && !B) continue;
    // which way the curve goes at each end, as an angle to the straight line between them
    let a = A ? -W[i] * L[(i + n - 1) % n] / (L[(i + n - 1) % n] + l) : 0, b = B ? W[j] * L[j] / (L[j] + l) : 0; if (!A) a = -b; if (!B) b = -a; if (a * b > 0) continue;
    const k = Math.min(16, Math.ceil(Math.sqrt(l * (Math.abs(a) + Math.abs(b)) / 8 / NEAR))), s = turn(E[i], a), e = turn(E[i], b);
    for (let m = 1; m < k; m++) { const t = m / k, u = t * t, v = u * t, h0 = v - 2 * u + t, h1 = v - u, h = 3 * u - 2 * v; out.push(new THREE.Vector2(p.x + E[i][0] * h + s[0] * h0 + e[0] * h1, p.y + E[i][1] * h + s[1] * h0 + e[1] * h1)); }
  }
  return out;
}

// A flat piece. o: t thickness, color, back (colour of the other side), thin
// (1 = card, more lets more light through), flat (too thin to have an edge),
// seg (curve steps), max (cut into
// triangles no longer than this, for pieces that will be curled)
export function cut(shape, o = {}) {
  const t = o.t ?? T, front = colOf(o.color ?? ink.white), back = colOf(o.back ?? o.color ?? ink.white), thin = o.thin ?? 1;
  const b = new Buf(), ou = rnd() * 7, ov = rnd() * 7;
  for (const s of Array.isArray(shape) ? shape : [shape]) {
    const { shape: outer, holes } = s.extractPoints(o.seg ?? 10);
    const clean = r => { const q = r.filter((p, i) => p.distanceTo(r[(i + 1) % r.length]) > 1e-5); return q; };
    let ring = clean(outer), hs = holes.map(clean).filter(h => h.length > 2); if (knife.fine()) { ring = round(ring); hs = hs.map(round); }
    if (THREE.ShapeUtils.isClockWise(ring)) ring.reverse();
    hs = hs.map(h => THREE.ShapeUtils.isClockWise(h) ? h : h.reverse());
    let pts = [ring, ...hs].flat(), tri = THREE.ShapeUtils.triangulateShape(ring, hs);
    if (o.max) ({ pts, tri } = split(pts, tri, o.max));
    const f0 = b.p.length / 3;
    for (const p of pts) b.v(p.x, p.y, t / 2, 0, 0, 1, p.x + ou, p.y + ov, front, thin, 0);
    const b0 = b.p.length / 3;
    for (const p of pts) b.v(p.x, p.y, -t / 2, 0, 0, -1, p.x + ou, p.y + ov, back, thin, 0);
    for (const [x, y, z] of tri) { b.i.push(f0 + x, f0 + y, f0 + z); b.i.push(b0 + z, b0 + y, b0 + x); }
    if (!o.flat) for (const r0 of [ring, ...hs]) {
      const r = o.max ? r0.flatMap((p, i) => { const q = r0[(i + 1) % r0.length], n = Math.max(1, Math.ceil(p.distanceTo(q) / o.max)); return Array.from({ length: n }, (_, k) => p.clone().lerp(q, k / n)); }) : r0;
      let run = 0;
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy); if (l < 1e-7) continue;
        const nx = dy / l, ny = -dx / l, k = b.v(p.x, p.y, t / 2, nx, ny, 0, run, ov, front, thin, 1);      // the mark goes from 1 to 2 across the edge, so the light knows how wide it is on the screen
        b.v(q.x, q.y, t / 2, nx, ny, 0, run + l, ov, front, thin, 1); b.v(q.x, q.y, -t / 2, nx, ny, 0, run + l, ov + t, back, thin, 2); b.v(p.x, p.y, -t / 2, nx, ny, 0, run, ov + t, back, thin, 2);
        b.i.push(k, k + 2, k + 1, k, k + 3, k + 2); run += l;
      }
    }
  }
  const g = b.geo(); if (o.z) g.translate(0, 0, o.z); return g;
}
function split(pts, tri, max) {
  pts = pts.map(p => p.clone());
  for (let pass = 0; pass < 7; pass++) {
    let long = 0; for (const [a, b, c] of tri) long = Math.max(long, pts[a].distanceTo(pts[b]), pts[b].distanceTo(pts[c]), pts[c].distanceTo(pts[a]));
    if (long <= max * 1.4) break;
    // cut the longest edges first, both sides at once, so no cracks open
    const mid = new Map(), key = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, get = (a, b) => { const k = key(a, b); if (!mid.has(k) ) { if (pts[a].distanceTo(pts[b]) <= max) return -1; mid.set(k, pts.length); pts.push(pts[a].clone().lerp(pts[b], 0.5)); } return mid.get(k); };
    const next = [];
    for (const [a, b, c] of tri) {
      const m = [get(a, b), get(b, c), get(c, a)], n = m.filter(x => x >= 0).length;
      if (n === 0) next.push([a, b, c]);
      else if (n === 3) next.push([a, m[0], m[2]], [m[0], b, m[1]], [m[2], m[1], c], [m[0], m[1], m[2]]);
      else if (n === 1) { if (m[0] >= 0) next.push([a, m[0], c], [m[0], b, c]); else if (m[1] >= 0) next.push([a, b, m[1]], [a, m[1], c]); else next.push([a, b, m[2]], [m[2], b, c]); }
      else { if (m[0] < 0) next.push([a, b, m[1]], [a, m[1], m[2]], [m[2], m[1], c]); else if (m[1] < 0) next.push([b, c, m[2]], [b, m[2], m[0]], [m[0], m[2], a]); else next.push([c, a, m[0]], [c, m[0], m[1]], [m[1], m[0], b]); }
    }
    tri = next;
  }
  return { pts, tri };
}

// shape something flat with a function of (x, y, z) -> [x, y, z]
export function warp(g, f) {
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, r[0], r[1], r[2]); }
  const flat = g.attributes.normal.array.slice(); g.computeVertexNormals(); void flat; g.boundingSphere = null; return g;
}
// roll a flat piece round a cylinder: along x, starting at x0, radius r (negative curls back)
export const curl = (g, x0, r) => warp(g, (x, y, z) => { if ((x - x0) * Math.sign(1) <= 0) return [x, y, z]; const a = (x - x0) / r; return [x0 + Math.sin(a) * (r - z), y, r - Math.cos(a) * (r - z)]; });

export function glue(list) {
  const G = list.filter(Boolean); let nv = 0, ni = 0; for (const g of G) { nv += g.attributes.position.count; ni += g.index.count; }
  const out = new THREE.BufferGeometry(), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 4], ['aEdge', 1], ['aFold', 1]]) {
    if (k === 'aFold' && !G.some(g => g.attributes[k])) continue;
    const a = new Float32Array(nv * s); let o = 0; for (const g of G) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; }
    out.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  let vo = 0, io = 0; for (const g of G) { const x = g.index.array; for (let i = 0; i < x.length; i++) idx[io + i] = x[i] + vo; io += x.length; vo += g.attributes.position.count; g.dispose(); }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
export const put = (g, x = 0, y = 0, z = 0, rz = 0, sc = 1, ry = 0, rx = 0) => {
  const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof sc === 'number' ? V3(sc, sc, sc) : V3(...sc));
  g.applyMatrix4(m); if (m.determinant() < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } return g;
};

let shared = null; export const card = () => shared ??= paper({ thin: 0.34 });
// a mesh out of cut pieces; what: 'solid' (default), 'clear' (see-through things), noShadow
export function piece(geos, o = {}) {
  const g = Array.isArray(geos) ? glue(geos) : geos; g.computeBoundingSphere(); g.computeBoundingBox();
  const m = new THREE.Mesh(g, o.mat ?? card()); m.layers.mask = o.clear ? 1 << CLEAR : (1 << SOLID) | (o.noShadow ? 0 : 1 << CASTS);
  if (o.name) m.name = o.name; return m;
}

// ---- outlines -------------------------------------------------------------
export function poly(pts, holes) { const s = new THREE.Shape(pts.map(p => Array.isArray(p) ? V2(...p) : p)); if (holes) s.holes = holes.map(h => h.isPath ? h : new THREE.Path(h.map(p => Array.isArray(p) ? V2(...p) : p))); return s; }
export function smoothPoly(pts, closed = true, div = 6, tension = 0.5) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], 0)), closed, 'catmullrom', tension); return c.getPoints(pts.length * div).slice(0, closed ? -1 : undefined).map(p => V2(p.x, p.y));
}
export const blob = (pts, holes) => poly(smoothPoly(pts), holes);
export function rect(w, h, x = 0, y = 0, r = 0) {        // x,y: middle of the bottom edge
  const s = new THREE.Shape(), l = x - w / 2, b = y; r = Math.min(r, w / 2, h / 2);
  if (r <= 0) return poly([[l, b], [l + w, b], [l + w, b + h], [l, b + h]]);
  s.moveTo(l + r, b); s.lineTo(l + w - r, b); s.absarc(l + w - r, b + r, r, -Math.PI / 2, 0); s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2);
  s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI); s.lineTo(l, b + r); s.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5); return s;
}
export const circ = (r, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2); return s; };
export const hole = s => new THREE.Path(s.getPoints(12));
export function star(r, r2 = r * 0.45, n = 5, x = 0, y = 0, a = Math.PI / 2) { return poly(Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r2 : r, t = a + i * Math.PI / n; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; })); }
export function ring(r, w, x = 0, y = 0) { const s = circ(r, x, y); s.holes = [hole(circ(r - w, x, y))]; return s; }
