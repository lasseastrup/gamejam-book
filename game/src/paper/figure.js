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
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }, webp = s => new Blob([bytes(s)], { type: 'image/webp' });
// a picture (its address, or itself) is unpacked off to the side, so that no page ever has to wait for one, and its unpacked copy is let go as soon as the graphics card has it
const pic = async (from, srgb) => {
  let b = from, t; if (typeof from === 'string') { const r = await fetch(from); if (!r.ok) throw new Error('no picture ' + from); b = await r.blob(); }
  const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, max = srgb ? figures.max : figures.max * 0.625, h = new DataView(await b.slice(0, 30).arrayBuffer()), px = h.getUint32(12) === 0x56503820 ? [h.getUint16(26, true) & 0x3fff, h.getUint16(28, true) & 0x3fff] : null;      // how big it is, from its first bytes
  if (max && px && Math.max(...px) > max) Object.assign(o, { resizeWidth: Math.round(px[0] * max / Math.max(...px)), resizeHeight: Math.round(px[1] * max / Math.max(...px)), resizeQuality: 'high' });
  try { const i = await createImageBitmap(b, o); t = new THREE.Texture(i); t.onUpdate = () => { t.onUpdate = null; i.close?.(); }; } catch { t = await TL.loadAsync(typeof from === 'string' ? from : URL.createObjectURL(b)); }
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
};
// max: no picture longer than this (a small screen has no use for more, and a small memory neither). fine: ultra, where everybody has a rounder outline, and
// whoever comes near gets a larger picture as soon as it has arrived (nobody waits for it). swap: puts it in place in a quiet moment (false: too late, they have gone)
export const figures = { base: 'assets/figures/', list: null, max: 0, fine: () => false, swap: (t, f) => f() };
// the large pictures travel together, one packet for every part of the book (tools/figures/big.py writes them, and reads this list)
export const PACKS = [
  'face-away face-boo face-tender face-tongue mum-head mum-hands mum-read dad-putdown dad-up kid-fly kid-awake kid-asleep fox-jump',
  'kiss-person kiss-you dance dance-parents',
  'hands-hold newborn your-arms grandkid-pull',
  'armchair bookshelf floorlamp kid2-door you-old-shout grandkid-fly',
  'old-two nightlamp oak mum-laugh band',
  'fox-old',
].map(s => s.split(' '));
const packs = new Map();
async function larger(id, f) {
  const n = PACKS.findIndex(p => p.includes(id)); if (n < 0) return; if (!packs.has(n)) packs.set(n, fetch(`${figures.base}big${n + 1}.json`).then(r => r.ok ? r.json() : null).catch(() => null));
  const two = (await packs.get(n))?.[id]; if (!two || !f.on || !figures.fine()) return;
  const pics = await Promise.all(two.map(s => createImageBitmap(webp(s), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })));
  [f.art, f.nrm].forEach((t, i) => figures.swap(t, () => { if (!f.on) { pics[i].close?.(); return false; } t.dispose(); t.source = new THREE.TextureSource(pics[i]); t.anisotropy = 8; t.onUpdate = () => { t.onUpdate = null; pics[i].close?.(); }; t.needsUpdate = true; }));
}

// and some always come together, small ones too: a file for each, {"<id>": [outline, colours, slopes], …} (tools/figures/pack.py)
const FAMILIES = { mum: ['face-away', 'face-boo', 'face-tender', 'face-tongue', 'mum-head'] }, homes = new Map();
async function home(id) {
  const k = Object.keys(FAMILIES).find(k => FAMILIES[k].includes(id)); if (!k) return null; if (!homes.has(k)) homes.set(k, fetch(`${figures.base}${k}.json`).then(r => { if (!r.ok) throw new Error('no figures ' + k); return r.json(); }));
  try { return (await homes.get(k))[id]; } catch (e) { homes.delete(k); throw e; }
}

export async function loadFigure(id) {
  if (cache.has(id)) return cache.get(id);
  const p = (async () => {
    const b = figures.base + id, h = await home(id), [d, art, nrm] = await Promise.all(h ? [h[0], pic(webp(h[1]), true), pic(webp(h[2]), false)] : [fetch(b + '.json').then(r => { if (!r.ok) throw new Error('no figure ' + id); return r.json(); }), pic(b + '.webp', true), pic(b + '_n.webp', false)]);
    const f = { id, d, art, nrm, geos: new Map(), on: true }; if (figures.fine()) f.more = larger(id, f).catch(() => {}); return f;
  })();
  cache.set(id, p); return p;
}
// everybody who is there, in their larger pictures: for whoever takes photographs
export async function settled() { for (const p of [...cache.values()]) await (await p.catch(() => null))?.more; }
// all of them at once, before anything else can happen: a page that is made while they go must not be handed somebody who is leaving
export async function forget(ids) { for (const p of ids.map(id => { const p = cache.get(id); cache.delete(id); return p; })) { const f = p && await p.catch(() => null); if (f) { f.on = false; f.art.dispose(); f.nrm.dispose(); for (const g of f.geos.values()) g.dispose(); } } }

// The outline of somebody who is seen from very near: every side of it becomes three, on a curve that runs through its neighbours too. Real corners stay corners
export function rounder(d) {
  const q0 = u16(d.p), tri = u16(d.t), nr = d.rings.reduce((s, r) => s + r[1], 0), q = [], rings = [], mids = new Map(), X = i => q0[i * 3] * d.w, Y = i => q0[i * 3 + 1], at = new Int32Array(d.n), key = (a, b) => a * 65536 + b;
  for (const [s, len] of d.rings) {
    const start = q.length / 3, end = i => s + (i % len + len) % len, sharp = i => { const a = end(i - 1), b = end(i), c = end(i + 1), ux = X(b) - X(a), uy = Y(b) - Y(a), vx = X(c) - X(b), vy = Y(c) - Y(b); return ux * vx + uy * vy < 0.80 * Math.hypot(ux, uy) * Math.hypot(vx, vy); }, long = (a, b) => Math.hypot(X(b) - X(a), Y(b) - Y(a)) || 1;
    for (let i = 0; i < len; i++) {
      const [z, a, b, c] = [end(i - 1), end(i), end(i + 1), end(i + 2)], L = long(a, b), way = (u, v, k) => [(X(v) - X(u)) * k, (Y(v) - Y(u)) * k], A = sharp(i) ? way(a, b, 1) : way(z, b, L / (long(z, a) + L)), B = sharp(i + 1) ? way(a, b, 1) : way(a, c, L / (L + long(b, c)));
      at[a] = q.length / 3; q.push(q0[a * 3], q0[a * 3 + 1], q0[a * 3 + 2]); const m = [];
      for (const t of [1 / 3, 2 / 3]) { const u = 1 - t, h0 = u * u * (1 + 2 * t), h1 = u * u * t, h2 = t * t * (3 - 2 * t), h3 = -t * t * u; m.push(q.length / 3); q.push((h0 * X(a) + h1 * A[0] + h2 * X(b) + h3 * B[0]) / d.w, h0 * Y(a) + h1 * A[1] + h2 * Y(b) + h3 * B[1], q0[a * 3 + 2] * u + q0[b * 3 + 2] * t); }
      mids.set(key(a, b), m); mids.set(key(b, a), [m[1], m[0]]);
    }
    rings.push([start, len * 3]);
  }
  for (let i = nr; i < d.n; i++) { at[i] = q.length / 3; q.push(q0[i * 3], q0[i * 3 + 1], q0[i * 3 + 2]); }
  // a triangle at the edge is cut up like a cake, from the corner across
  const I = [], cut = (a, b, c, ab, bc, ca) => { if (ab) { cut(c, a, ab[0], ca, null, null); I.push(c, ab[0], ab[1]); cut(c, ab[1], b, null, null, bc); } else if (bc) cut(b, c, a, bc, ca, null); else if (ca) cut(c, a, b, ca, null, null); else I.push(a, b, c); };
  for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2], e = (u, v) => u < nr && v < nr ? mids.get(key(u, v)) ?? null : null; cut(at[a], at[b], at[c], e(a, b), e(b, c), e(c, a)); }
  return { w: d.w, n: q.length / 3, rings, q, tri: I };
}
// A figure's outline with no more points in it than somebody of its size needs (nowhere further than tol from the real one), and the triangles
// that fill it and nothing more: for its back, which is flat, and for the shadow it throws, which is a flat card's
function outlines(d, X, Yy, tol) {
  const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const u = r[i], v = r[(i + 1) % r.length]; a += X(u) * Yy(v) - X(v) * Yy(u); } return a; };
  const thin = ([s, len]) => { const keep = new Uint8Array(len + 1); let far = 0, m = -1; for (let i = 1; i < len; i++) { const q = (X(s + i) - X(s)) ** 2 + (Yy(s + i) - Yy(s)) ** 2; if (q > m) { m = q; far = i; } } keep[0] = keep[far] = keep[len] = 1; const todo = [[0, far], [far, len]]; while (todo.length) { const [a, b] = todo.pop(), A = s + a, B = s + b % len, dx = X(B) - X(A), dy = Yy(B) - Yy(A), l = Math.hypot(dx, dy) || 1e-9; let k = 0, w = tol; for (let i = a + 1; i < b; i++) { const e = Math.abs((X(s + i) - X(A)) * dy - (Yy(s + i) - Yy(A)) * dx) / l; if (e > w) { w = e; k = i; } } if (k) { keep[k] = 1; todo.push([a, k], [k, b]); } } const o = []; for (let i = 0; i < len; i++) if (keep[i]) o.push(s + i); return o; };
  const R = d.rings.map(q => { let r = thin(q); if (r.length < 5) r = Array.from({ length: q[1] }, (_, i) => q[0] + i); return { r, a: area(r), holes: [] }; }).sort((a, b) => Math.abs(b.a) - Math.abs(a.a)), way = Math.sign(R[0].a) || 1, whole = R.filter(q => Math.sign(q.a) === way), I = [];
  const has = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (Yy(a) > y !== Yy(b) > y && x < (X(b) - X(a)) * (y - Yy(a)) / (Yy(b) - Yy(a)) + X(a)) c = !c; } return c; };
  for (const q of R) if (Math.sign(q.a) === -way) whole.filter(w => Math.abs(w.a) > Math.abs(q.a) && has(w.r, X(q.r[0]), Yy(q.r[0]))).pop()?.holes.push(q);
  for (const w of whole) { const L = [w, ...w.holes].map(q => q.r.map(i => new THREE.Vector2(X(i), Yy(i)))), at = [w, ...w.holes].flatMap(q => q.r); for (const t of THREE.ShapeUtils.triangulateShape(L[0], L.slice(1))) { const [a, b, c] = t.map(i => at[i]), s = (X(b) - X(a)) * (Yy(c) - Yy(a)) - (X(c) - X(a)) * (Yy(b) - Yy(a)); if (s > 0) I.push(a, b, c); else I.push(a, c, b); } }
  return { rings: R.map(q => q.r), way, flat: I };
}
// Build the mesh. h: how tall it is in the book. card: only the flat card that throws its shadow
function build(f, h, { flip = false, deep = 1, back = ink.white, t = 0.006, card = false } = {}) {
  const d = figures.fine() && !card ? f.round ??= rounder(f.d) : f.d, q = d.q ?? u16(d.p), tri = d.tri ?? u16(d.t), n = d.n, w = h * d.w, P = [], N = [], UV = [], A = [], C = [], E = [], I = [], bc = new THREE.Color(back), sx = flip ? -1 : 1;
  const X = i => (q[i * 3] / 65535 - 0.5) * w * sx, Yy = i => q[i * 3 + 1] / 65535 * h, Z = i => q[i * 3 + 2] / 65535 * 0.2 * h * deep;
  const rim = new Map(), { rings, way, flat } = outlines(d, X, Yy, d.q ? 0.00025 : 0.0007);
  if (!card) {
    for (let i = 0; i < n; i++) { P.push(X(i), Yy(i), Z(i) + t / 2); N.push(0, 0, 1); UV.push(X(i), Yy(i)); A.push(q[i * 3] / 65535, 1 - q[i * 3 + 1] / 65535); C.push(1, 1, 1, 0.8); E.push(0); }
    for (let i = 0; i < tri.length; i += 3) if (flip) I.push(tri[i], tri[i + 2], tri[i + 1]); else I.push(tri[i], tri[i + 1], tri[i + 2]);
  }
  for (const s of card ? [1, -1] : [-1]) { rim.clear(); for (const i of flat) if (!rim.has(i)) { rim.set(i, P.length / 3); P.push(X(i), Yy(i), s * t / 2); N.push(0, 0, s); UV.push(X(i), Yy(i)); A.push(-1, -1); C.push(bc.r, bc.g, bc.b, 0.8); E.push(0); } for (let i = 0; i < flat.length; i += 3) { const a = rim.get(flat[i]), b = rim.get(flat[i + 1]), c = rim.get(flat[i + 2]); if (s > 0) I.push(a, b, c); else I.push(c, b, a); } }
  // the cut edge, all the way round, facing out
  const white = new THREE.Color(ink.white);
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], x0 = X(a), y0 = Yy(a), x1 = X(b), y1 = Yy(b), l = Math.hypot(x1 - x0, y1 - y0) || 1, k = P.length / 3, nx = way * (y1 - y0) / l, ny = -way * (x1 - x0) / l;
    for (const [x, y, z, e] of [[x0, y0, (card ? 0 : Z(a)) + t / 2, 1], [x1, y1, (card ? 0 : Z(b)) + t / 2, 1], [x1, y1, -t / 2, 2], [x0, y0, -t / 2, 2]]) { P.push(x, y, z); N.push(nx, ny, 0); UV.push(x + y, z); A.push(-1, -1); C.push(white.r, white.g, white.b, 1); E.push(e); }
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
// towards a fold the paper lies flatter, so the two halves of somebody meet along it instead of tearing open
function sink(g, w) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.abs(P.getX(i)) / w), f = k * k * (3 - 2 * k), z = P.getZ(i); P.setZ(i, z * f); N.setXYZ(i, N.getX(i) * f, N.getY(i) * f, N.getZ(i) * f + (1 - f) * (N.getZ(i) < 0 ? -1 : 1)); } }

// what is left of it above y, or under it
function over(g, y, under) { g.translate(0, -y, 0); g.rotateZ(-Math.PI / 2); const r = halves(g)[under ? 0 : 1]; r.rotateZ(Math.PI / 2); r.translate(0, y, 0); return r; }

// what is left of a half above a line that starts at y on the crease and climbs outwards: two pages that come up leave room for no more
function slant(g, y, a) { g.translate(0, -y, 0); g.rotateZ(-a); const r = over(g, 0); r.rotateZ(a); r.translate(0, y, 0); return r; }

// A place for a figure. It is there at once, and its paper arrives when it has
// loaded. Local origin: the middle of its bottom edge.
export function figure(id, h, o = {}) {
  const g = new THREE.Group(); g.name = id; g.userData.figure = id;
  g.ready = loadFigure(id).then(f => {
    // pic: h is the size of the whole picture and [x, y] the point of it that comes to the origin, so
    // pictures made alike line up
    let at = null; if (o.pic) { const b = f.d.box ?? [0, 0, 1, 1], P = h; h = P * (b[3] - b[1]); at = [((o.pic[0] - b[0]) / (b[2] - b[0]) - 0.5) * h * f.d.w * (o.flip ? -1 : 1), (1 - (o.pic[1] - b[1]) / (b[3] - b[1])) * h]; }
    const geo = card => { const key = `${h}|${!!o.flip}|${card ? 'card' : o.deep ?? 1}|${o.half ?? 0}|${card ? 0 : o.fold ?? 0}|${o.above ?? ''}|${o.below ?? ''}|${o.nip ?? ''}|${o.vee ?? ''}`; if (!f.geos.has(key)) { let q = build(f, h, { ...o, card }); if (o.half) { const [l, r] = halves(q); q = o.half < 0 ? l : r; if (o.fold && !card) { sink(q, o.fold); q.translate(-o.half * 0.0007, 0, 0); } } if (o.above !== undefined) q = over(q, o.above); if (o.below !== undefined) q = over(q, o.below, true); if (o.vee && o.half) q = slant(q, o.vee[0], Math.atan(o.vee[1]) * o.half); if (o.nip) { const P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > o.nip) P.setX(i, P.getX(i) * 0.70); } q.computeBoundingSphere(); f.geos.set(key, q); } return f.geos.get(key); };
    const mat = paper({ art: f.art, artN: f.nrm, thin: o.thin ?? 0.16, grain: 0.8, flip: o.flip, pale: o.pale, crease: !!o.half && !o.fold && !o.pic }), m = new THREE.Mesh(geo(false), mat); g.crease = k => { if (mat.uniforms.uCrease) mat.uniforms.uCrease.value = k; }; m.layers.mask = 1 << SOLID; m.name = id; m.userData.figure = id; g.mesh = m; if (!o.noShadow) { const c = new THREE.Mesh(geo(true), mat); c.layers.mask = 1 << CASTS; c.name = id; c.userData.noCheck = true; m.add(c); } g.w = h * f.d.w; g.h = h; if (at) m.position.set(-at[0], -at[1], 0); g.add(m); g.onReady?.(m); return g;
  }).catch(e => { console.warn(String(e)); const w = h * (o.w ?? 0.62), r = Math.min(w, h) * 0.24, m = piece([cut(poly([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.24, h - r * 1.9], [-w * 0.24, h - r * 1.9]]), { color: o.tint ?? 0xbfb8ae }), cut(circ(r, 0, h - r), { color: ink.white, z: 0.01 })], { mat: paper({}) }); g.mesh = m; g.w = w; g.add(m); g.onReady?.(m); return g; });
  // paper settles flat as the book closes
  g.press = open => { g.scale.z = Math.max(0.04, Math.min(1, open)); };
  return g;
}
