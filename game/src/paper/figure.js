// The paper people. Each is a relief: a sheet pressed and layered so that hair,
// cheeks and sleeves really stand out, with a white cut edge all round it.
// Made from a picture by tools/figures/make.py.
import * as THREE from 'three';
import { paper } from '../core/material.js';
import { SOLID, CASTS } from '../core/gfx.js';
import { cut, poly, circ, ink, piece } from './sheet.js';
import { halves } from './kit.js';

const cache = new Map(), TL = new THREE.TextureLoader();
const u16 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Uint16Array(a.buffer); };
// a picture is unpacked off to the side, so that no page ever has to wait for one, and its unpacked copy is let go as soon as the graphics card has it
const pic = async (url, srgb) => {
  const r = await fetch(url); if (!r.ok) throw new Error('no picture ' + url); let t; const b = await r.blob();
  const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, max = srgb ? figures.max : figures.max * 0.625, h = new DataView(await b.slice(0, 30).arrayBuffer()), px = h.getUint32(12) === 0x56503820 ? [h.getUint16(26, true) & 0x3fff, h.getUint16(28, true) & 0x3fff] : null;      // how big it is, from its first bytes
  if (max && px && Math.max(...px) > max) Object.assign(o, { resizeWidth: Math.round(px[0] * max / Math.max(...px)), resizeHeight: Math.round(px[1] * max / Math.max(...px)), resizeQuality: 'high' });
  try { const i = await createImageBitmap(b, o); t = new THREE.Texture(i); t.onUpdate = () => { t.onUpdate = null; i.close?.(); }; } catch { t = await TL.loadAsync(url); }
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
};
export const figures = { base: 'assets/figures/', list: null, max: 0 };      // max: no picture longer than this (a small screen has no use for more, and a small memory neither)

export async function loadFigure(id) {
  if (cache.has(id)) return cache.get(id);
  const p = (async () => {
    const b = figures.base + id, [d, art, nrm] = await Promise.all([fetch(b + '.json').then(r => { if (!r.ok) throw new Error('no figure ' + id); return r.json(); }), pic(b + '.webp', true), pic(b + '_n.webp', false)]);
    return { id, d, art, nrm, geos: new Map() };
  })();
  cache.set(id, p); return p;
}
export async function forget(ids) { for (const id of ids) { const p = cache.get(id); if (!p) continue; cache.delete(id); const f = await p.catch(() => null); if (f) { f.art.dispose(); f.nrm.dispose(); for (const g of f.geos.values()) g.dispose(); } } }

// Build the mesh. h: how tall it is in the book. clip: keep only part of it,
// [x0, y0, x1, y1] as shares of the picture (for pieces that move by themselves)
function build(f, h, { flip = false, deep = 1, back = ink.white, t = 0.006 } = {}) {
  const { d } = f, q = u16(d.p), tri = u16(d.t), n = d.n, w = h * d.w, P = [], N = [], UV = [], A = [], C = [], E = [], I = [], bc = new THREE.Color(back), sx = flip ? -1 : 1;
  const X = i => (q[i * 3] / 65535 - 0.5) * w * sx, Yy = i => q[i * 3 + 1] / 65535 * h, Z = i => q[i * 3 + 2] / 65535 * 0.2 * h * deep;
  for (let i = 0; i < n; i++) { P.push(X(i), Yy(i), Z(i) + t / 2); N.push(0, 0, 1); UV.push(X(i), Yy(i)); A.push(q[i * 3] / 65535, 1 - q[i * 3 + 1] / 65535); C.push(1, 1, 1, 0.8); E.push(0); }
  for (let i = 0; i < n; i++) { P.push(X(i), Yy(i), -t / 2); N.push(0, 0, -1); UV.push(X(i), Yy(i)); A.push(-1, -1); C.push(bc.r, bc.g, bc.b, 0.8); E.push(0); }
  for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = flip ? [tri[i], tri[i + 2], tri[i + 1]] : [tri[i], tri[i + 1], tri[i + 2]]; I.push(a, b, c, c + n, b + n, a + n); }
  // the cut edge, all the way round, facing out
  const white = new THREE.Color(ink.white), area = ([s, len]) => { let a = 0; for (let i = 0; i < len; i++) { const u = s + i, v = s + (i + 1) % len; a += X(u) * Yy(v) - X(v) * Yy(u); } return a; };
  const way = Math.sign(d.rings.map(area).sort((a, b) => Math.abs(b) - Math.abs(a))[0]) || 1;
  for (const [s, len] of d.rings) for (let i = 0; i < len; i++) {
    const a = s + i, b = s + (i + 1) % len, x0 = X(a), y0 = Yy(a), x1 = X(b), y1 = Yy(b), l = Math.hypot(x1 - x0, y1 - y0) || 1, k = P.length / 3, nx = way * (y1 - y0) / l, ny = -way * (x1 - x0) / l;
    for (const [x, y, z, e] of [[x0, y0, Z(a) + t / 2, 1], [x1, y1, Z(b) + t / 2, 1], [x1, y1, -t / 2, 2], [x0, y0, -t / 2, 2]]) { P.push(x, y, z); N.push(nx, ny, 0); UV.push(x + y, z); A.push(-1, -1); C.push(white.r, white.g, white.b, 1); E.push(e); }
    if (way > 0) I.push(k, k + 2, k + 1, k, k + 3, k + 2); else I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aArt', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

// the outline of a figure, to cut it out of something else: [[x, y], ...] with its feet in the middle at 0, 0
export async function outline(id, h, { flip = false, step = 1 } = {}) {
  const { d } = await loadFigure(id), q = u16(d.p), w = h * d.w, sx = flip ? -1 : 1, X = i => (q[i * 3] / 65535 - 0.5) * w * sx, Yy = i => q[i * 3 + 1] / 65535 * h, area = ([s, len]) => { let a = 0; for (let i = 0; i < len; i++) { const u = s + i, v = s + (i + 1) % len; a += X(u) * Yy(v) - X(v) * Yy(u); } return Math.abs(a); };
  const [s, len] = [...d.rings].sort((a, b) => area(b) - area(a))[0], out = []; for (let i = 0; i < len; i += step) out.push([X(s + i), Yy(s + i)]); return out;
}
// the same, cut out of felt: no curl or finger too thin for a pair of scissors. soft: how wide the scissors' bend is
export async function felt(id, h, { flip = false, soft = 0.020, inset = 0.003 } = {}) {
  const p = await outline(id, h, { flip }), D = [0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; D.push(D[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = D[p.length], step = 0.005, n = Math.round(L / step), q = []; let k = 0;
  for (let i = 0; i < n; i++) { const s = i / n * L; while (D[k + 1] < s) k++; const f = (s - D[k]) / Math.max(1e-9, D[k + 1] - D[k]), a = p[k], b = p[(k + 1) % p.length]; q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  // the bend is rounded by drawing the outline with a fat brush: average along the edge, twice
  let r = q; for (let pass = 0; pass < 2; pass++) { const w = Math.max(1, Math.round(soft / step)), o = []; for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let j = -w; j <= w; j++) { const c = r[(i + j + n * 9) % n]; x += c[0]; y += c[1]; } o.push([x / (2 * w + 1), y / (2 * w + 1)]); } r = o; }
  let A = 0; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1;
  return r.map((c, i) => { const a = r[(i + n - 1) % n], b = r[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [c[0] - ty / l * sg * inset, Math.max(0, c[1] + tx / l * sg * inset)]; }).filter((_, i) => i % 2 === 0);
}
// drop the triangles well outside an oval
function keepNear(g, [x, y, rx, ry]) { const P = g.attributes.position, I = g.index.array, k = [], near = i => ((P.getX(i) - x) / rx) ** 2 + ((P.getY(i) - y) / ry) ** 2 < 1.7; for (let i = 0; i < I.length; i += 3) if (near(I[i]) || near(I[i + 1]) || near(I[i + 2])) k.push(I[i], I[i + 1], I[i + 2]); g.setIndex(k); }

// towards a fold the paper lies flatter, so the two halves of somebody meet along it instead of tearing open
function sink(g, w) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.abs(P.getX(i)) / w), f = k * k * (3 - 2 * k), z = P.getZ(i); P.setZ(i, z * f); N.setXYZ(i, N.getX(i) * f, N.getY(i) * f, N.getZ(i) * f + (1 - f) * (N.getZ(i) < 0 ? -1 : 1)); } }

// A place for a figure. It is there at once, and its paper arrives when it has
// loaded. Local origin: the middle of its bottom edge.
export function figure(id, h, o = {}) {
  const g = new THREE.Group(); g.name = id; g.userData.figure = id;
  g.ready = loadFigure(id).then(f => {
    // pic: h is the size of the whole picture and [x, y] the point of it that comes to the origin, so
    // pictures made alike line up. only: [rx, ry] keeps an oval round that point
    let at = null, hole = o.hole; if (o.pic) { const b = f.d.box ?? [0, 0, 1, 1], P = h; h = P * (b[3] - b[1]); at = [((o.pic[0] - b[0]) / (b[2] - b[0]) - 0.5) * h * f.d.w * (o.flip ? -1 : 1), (1 - (o.pic[1] - b[1]) / (b[3] - b[1])) * h]; if (o.only) hole = [at[0], at[1], -o.only[0], -o.only[1]]; if (o.cutout) hole = [at[0], at[1], ...o.cutout]; }
    const key = `${h}|${!!o.flip}|${o.deep ?? 1}|${o.half ?? 0}|${o.fold ?? 0}|${o.only ?? ''}`; if (!f.geos.has(key)) { let q = build(f, h, o); if (o.only) keepNear(q, hole); if (o.half) { const [l, r] = halves(q); q = o.half < 0 ? l : r; if (o.fold) sink(q, o.fold); q.computeBoundingSphere(); } f.geos.set(key, q); }
    const mat = paper({ art: f.art, artN: f.nrm, thin: o.thin ?? 0.16, grain: 0.8, flip: o.flip, hole, pale: o.pale }), m = new THREE.Mesh(f.geos.get(key), mat); m.layers.mask = (1 << SOLID) | (1 << CASTS); m.name = id; g.mesh = m; g.w = h * f.d.w; g.h = h; if (at) m.position.set(-at[0], -at[1], 0); g.add(m); g.onReady?.(m); return g;
  }).catch(e => { console.warn(String(e)); const w = h * (o.w ?? 0.62), r = Math.min(w, h) * 0.24, m = piece([cut(poly([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.24, h - r * 1.9], [-w * 0.24, h - r * 1.9]]), { color: o.tint ?? 0xbfb8ae }), cut(circ(r, 0, h - r), { color: ink.white, z: 0.01 })], { mat: paper({}) }); g.mesh = m; g.w = w; g.add(m); g.onReady?.(m); return g; });
  // paper settles flat as the book closes
  g.press = open => { g.scale.z = Math.max(0.04, Math.min(1, open)); };
  return g;
}
