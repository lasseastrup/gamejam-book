// The book as an object: two cloth boards, a spine, and nineteen thick leaves
// with a pop-up in every opening. One number says where it is open:
//   at = -1 shut, front up · at = k lying open at spread k · at = K shut, back up
// Everything in between is a page on its way over. As you read, the pile on
// the right gets thin and the pile on the left grows.
import * as THREE from 'three';
import { solid, paper, U } from '../core/material.js';
import { SOLID, CASTS } from '../core/gfx.js';
import { cut, rect, piece, ink, reseed, rr, warp, glue } from '../paper/sheet.js';
import { Joint } from '../paper/fold.js';
import { clamp01 } from '../core/light.js';
import { stuck } from '../paper/tape.js';

export const PW = 1.3, PH = 1.8;                            // a page: width, height
const STEP = 0.0094, LEAF = 0.0086, BOARD = 0.034, OVER = 0.05, PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;

function cloth(color, tile) {                               // woven book cloth
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), d = g.createImageData(s, s), h = new Float32Array(s * s), n = 16;
  reseed(5); const jx = Array.from({ length: n }, () => rr(-0.12, 0.12)), jy = Array.from({ length: n }, () => rr(-0.12, 0.12));
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const u = x / s * n, v = y / s * n, i = Math.floor(u), j = Math.floor(v), fu = u - i - 0.5 + jx[i], fv = v - j - 0.5 + jy[j], over = (i + j) & 1;
    const warp = Math.cos(Math.min(1, Math.abs(fu) * 1.7) * PI / 2) * (over ? 0.6 + 0.4 * Math.cos(fv * PI) : 0.35), weft = Math.cos(Math.min(1, Math.abs(fv) * 1.7) * PI / 2) * (over ? 0.35 : 0.6 + 0.4 * Math.cos(fu * PI));
    h[y * s + x] = Math.max(warp, weft);
  }
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = h[y * s + x], bx = h[y * s + (x + 1) % s], by = h[((y + 1) % s) * s + x], o = (y * s + x) * 4; d.data[o] = 128 + (a - bx) * 200; d.data[o + 1] = 128 - (a - by) * 200; d.data[o + 2] = 255; d.data[o + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// a board covered in cloth, edges turned over softly. Local: x from the hinge out, y up, z towards the reader
function boardGeo(w, h, t, r = 0.012) {
  const s = rect(w, h, w / 2, -h / 2, 0.018), g = new THREE.ExtrudeGeometry(s, { depth: t - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.8, bevelOffset: -r * 0.8, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, r); g.rotateX(-PI / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w, 0.5 - p.getZ(i) / h); return g;
}

export class Book {
  constructor(gfx, spreads, { title } = {}) {
    this.gfx = gfx; this.g = new THREE.Group(); gfx.scene.add(this.g); this.K = spreads; this.at = -1; this.shown = [];
    const K = spreads, L = this.L = K + 1; this.total = L * STEP; this.gut = BOARD + this.total / 2; this.wear = 0;
    const cm = solid({ color: 0x9e1d19, nmap: cloth(), nk: 0.75, rough: 0.82, spec: 0.7, sheen: 0.35, uv: [18, 25, 0, 0], ...(title ? { foil: title, foilColor: 0xf6d79a } : {}) });
    const plain = solid({ color: 0x9e1d19, nmap: cm.uniforms.uNMap.value, nk: 0.75, rough: 0.82, spec: 0.7, sheen: 0.35, uv: [18, 25, 0, 0] }); this.cover = cm; this.cloth = plain;
    const bw = PW + OVER, bh = PH + OVER * 2, mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.layers.mask = 1 << SOLID | 1 << CASTS; this.g.add(m); return m; };
    // the front board is only foiled on its outside, which is its top while the book is shut
    this.front = new THREE.Group(); this.g.add(this.front); const fb = mk(boardGeo(bw, bh, BOARD), cm); this.front.add(fb);
    this.back = mk(boardGeo(bw, bh, BOARD), plain);
    this.spine = mk(boardGeo(this.total + BOARD * 2, bh, 0.02), plain);
    // leaves
    reseed(11); this.leaves = []; const lm = paper({ thin: 0.2, leaf: true }), geos = [0, 1, 2].map(() => leafGeo());
    for (let i = 0; i < L; i++) { const m = piece(geos[i % 3].clone(), { mat: lm }); m.name = 'leaf'; m.renderOrder = -5; this.g.add(m); this.leaves.push(m); m.userData.off = [rr(-0.0035, 0.0035), rr(-0.0035, 0.0035)]; }
    this.joints = Array.from({ length: K }, (_, i) => { const j = new Joint('spread' + i); j.g.position.y = this.gut; j.g.visible = false; j.i = i; mark(j.g, i); this.g.add(j.g); return j; });
    this.set(-1);
  }
  // a loved book: one more strip of tape for every time it has been read
  mend(n = 0) {
    for (const m of this.tapes ?? []) this.front.remove(m); this.tapes = [[-0.004, -0.66, 0.20, 0.05], [-0.004, 0.57, 0.23, -0.04], [1.10, 0.66, 0.27, -0.80], [-0.004, -0.10, 0.18, 0.02], [1.13, -0.90, 0.25, 0.86], [0.44, 0.835, 0.26, -0.06], [-0.004, 0.24, 0.21, -0.07]].slice(0, n).map(([x, z, l, a], i) => { const m = stuck(l, 0.105, { torn: true }); m.position.set(x, BOARD + 0.0012 + i * 0.0004, z); m.rotation.set(-PI / 2, 0, 0); m.rotation.z = a; this.front.add(m); return m; });
  }
  // how far the open book leans, from the difference between its two piles
  tilt(k) { return Math.asin(((this.K - 1 - k) - k) * STEP / 2 / PW); }

  // lay a leaf: a = angle of its direction from +x, h = height of its inner edge. On both sides it dips down into the fold, so on its way over the bend changes sides
  lay(m, x, y, a) { const c = Math.cos(a); m.scale.z = (c < 0 ? -1 : 1) * Math.max(0.25, Math.min(1, Math.abs(c) * 4)); m.position.set(x, y, 0); m.rotation.set(-PI / 2, 0, 0); m.quaternion.setFromAxisAngle(AX, a).multiply(FLAT); }

  // where the outer edge of the page between spreads k and k + 1 is when the book is `at` (for dragging). Turned all the way it lies on the left: that place belongs to this page and not to the next one
  edgeAt(at, z = 0, k = Math.min(this.K - 1, Math.floor(at + 1e-9))) {
    const a = this.angle(k, at - k); return this.g.localToWorld(new THREE.Vector3(Math.cos(a) * PW, this.gutter(at) + Math.sin(a) * PW, z));
  }
  // the page between spreads k and k + 1, p of the way over. Shut, everything lies level
  angle(k, p) { return lerp(k < 0 ? 0 : this.tilt(k), PI + (k >= this.K - 1 ? 0 : this.tilt(k + 1)), p); }
  gutter(at) { const top = BOARD + (this.L - 1) * STEP; return at < 0 ? lerp(top, this.gut, soft(at + 1)) : at > this.K - 1 ? lerp(this.gut, top, soft(at - this.K + 1)) : this.gut; }

  tiltAt(at) { const k = Math.max(0, Math.min(this.K - 2, Math.floor(at))); return lerp(this.tilt(k), this.tilt(k + 1), clamp01(at - k)); }
  // riffle: how many pages are in the air at once (1 when a hand turns them)
  set(at, riffle = 1) {
    const { K, L, gut } = this; at = Math.max(-1, Math.min(K, at)); this.at = at; const w = Math.max(1, riffle), G = this.gutter(at), hit = at;
    const over = Array.from({ length: L }, (_, j) => clamp01((hit - j + 1 + (w - 1) / 2) / w));       // how far each leaf has gone over
    if (w > 1) { over[0] = clamp01(at + 1); over[L - 1] = clamp01(at - K + 1); }
    const nl = over.filter(p => p >= 1).length, nr = over.filter(p => p <= 0).length, open0 = clamp01(at + 1), open1 = 1 - clamp01(at - K + 1);
    const k = Math.min(K - 1, Math.floor(at + 1e-9)), p = clamp01(at - k), psi = k < 0 ? lerp(0, this.tilt(0), p) : k === K - 1 ? lerp(this.tilt(k), 0, p) : lerp(this.tilt(k), this.tilt(k + 1), p);
    const hb = BOARD + this.total, b = 1 - open1, A0 = PI * open0, Fy = lerp(hb, BOARD, soft(open0)), Ab = PI * b, By = lerp(0, hb + BOARD, soft(b));
    // Paper never goes through paper. A page in the air stays inside the cover, below the page before it, and above the pile it comes from: when the cover comes down, it takes them all with it
    const asin = x => Math.asin(Math.max(-1, Math.min(1, x))), fly = over.map((q, j) => q > 0 && q < 1 ? this.angle(j - 1, q) : null), thin = LEAF / PW;
    let cap = Math.min(PI - asin((BOARD + nl * STEP - lerp(gut, BOARD + nl * STEP, soft(1 - open1))) / PW), A0 - asin((LEAF * 0.75 + (G - Fy) * Math.cos(A0)) / PW)), low = Math.max(asin((BOARD + nr * STEP - lerp(gut, BOARD + nr * STEP, soft(1 - open0))) / PW), Ab + asin((LEAF * 0.75 + BOARD - (G - By) * Math.cos(Ab)) / PW));
    for (let j = L - 1; j >= 0; j--) if (fly[j] !== null) { fly[j] = low = Math.max(fly[j], low); low += thin; }
    for (let j = 0; j < L; j++) if (fly[j] !== null) { fly[j] = cap = Math.min(fly[j], cap); cap -= thin; }
    const ang = []; let li = 0;
    for (let j = 0; j < L; j++) {
      const m = this.leaves[j], [ox, oz] = m.userData.off, q = over[j]; m.position.z = oz;
      if (fly[j] !== null) { const a = fly[j]; ang[j] = a; this.lay(m, 0, G - LEAF / 2 * Math.abs(Math.cos(a)), a); m.position.z = oz; continue; }
      const left = q >= 1, n = left ? nl : nr, i = left ? ++li : L - j, f = i / n;                       // i: which one from the bottom
      const inner = lerp(BOARD, gut, Math.pow(f, 0.8)), full = BOARD + i * STEP, flat = soft(left ? 1 - open1 : 1 - open0);   // shut, the pile lies level
      const y0 = lerp(inner, full, flat), a = Math.asin((full - y0) / PW); ang[j] = left ? PI + psi : psi;
      this.lay(m, ox, y0 - LEAF / 2, left ? PI - a : a); m.position.z = oz;
    }
    // boards. The front one opens with leaf 0; at the end the back one comes over
    const F = this.front; F.position.set(0, Fy, 0); F.rotation.set(0, 0, A0); this.back.position.set(0, By, 0); this.back.rotation.set(0, 0, Ab);
    // the spine: a strip of cloth from the lower board up to the hinge of the upper one
    const sp = this.spine, up = b > 0 ? this.back.position.y : F.position.y;
    sp.visible = up > BOARD * 1.5; sp.scale.x = up / (this.total + BOARD * 2); sp.position.set(b > 0 ? 0.02 : 0, 0, 0); sp.rotation.z = PI / 2;
    // every pop-up opens as far as its two pages do
    for (let i = 0; i < K; i++) {
      const j = this.joints[i], aL = ang[i], aR = ang[i + 1], th = Math.max(0, Math.min(PI, aL - aR)), on = th > 0.012 && !j.off; j.g.visible = on; if (!on) continue;
      j.up[0] = LEAF / 2 * (1 + Math.abs(Math.cos(aL)) * Math.cos(aL)); j.up[1] = LEAF / 2 * (1 - Math.abs(Math.cos(aR)) * Math.cos(aR));      // what is glued flat on a page lies on its face, also while the page is in the air
      j.g.position.y = G; j.g.rotation.z = (aL + aR) / 2 - PI / 2; j.pose(th);
    }
    U.uGut.value.set(G, PW, PH / 2, LEAF / 2); for (const v of U.uAir.value) v.z = 0; fly.forEach((a, j) => { if (a !== null) U.uAir.value[j & 7].set(Math.cos(a), Math.sin(a), j + 1, Math.max(0.25, Math.min(1, Math.abs(Math.cos(a)) * 4))); });      // the pages in the air press what is under them
    this.k = k; this.p = p; this.psi = psi; if (this.sq > 1e-4) this.fold(ang);
  }
  // What the pages in the air hide from somebody who looks from here: for every spread, the pages that lie in front of it, as bits. A page hides everything on its far side (see gfx.js)
  veil(eye) {
    const V = this.veils ??= new Uint8Array(this.K), g = U.uGut.value.x; V.fill(0); let any = false; for (const m of this.leaves) m.userData.veil = 0;
    for (const a of U.uAir.value) if (a.z) { const j = a.z - 1, bit = 1 << (j & 7), left = a.x * (eye.y - g) - a.y * eye.x > 0; this.leaves[j].userData.veil = bit; for (let i = left ? j : 0; i < (left ? this.K : j); i++) V[i] |= bit; any = true; }
    return any ? V : null;
  }
  // Close the open book a little, both halves at once, the way two hands do it. e: how far each side comes up
  squeeze(e) { this.sq = Math.max(0, e); this.set(this.at); }
  fold(ang) {
    const e = this.sq, g = this.gut, up = (o, right) => { const a = right ? e : -e, s = Math.sin(a), c = Math.cos(a), x = o.position.x, y = o.position.y - g; o.position.x = x * c - y * s; o.position.y = g + x * s + y * c; o.quaternion.premultiply(Q1.setFromAxisAngle(AX, a)); };
    this.leaves.forEach((m, j) => up(m, j > this.k)); up(this.front, false); up(this.back, true); const sp = this.spine; sp.visible = true; sp.scale.x = 2 * g * Math.sin(e) / (this.total + BOARD * 2); sp.rotation.z = 0; sp.position.set(-g * Math.sin(e), 0.012, 0);
    const i = this.k, j = this.joints[i], th = Math.max(0, ang[i] - ang[i + 1] - 2 * e); j.pose(th);
  }
}
const Q1 = new THREE.Quaternion();
// everything in a spread knows which spread it is in: the last number of its matrix, always 1, is a hair more (see pressed() in material.js)
export function mark(g, i) { g.updateMatrix = function () { THREE.Object3D.prototype.updateMatrix.call(this); this.matrix.elements[15] = 1 + (i + 1) / 1048576; }; }
// a leaf: thick, dead flat where the pop-ups stand, dipping into the gutter at its inner edge, and a little past it, so no light comes through when the book is half shut
function leafGeo() {
  const xs = [-0.013, 0, 0.006, 0.014, 0.024, 0.036, 0.052, 0.075, 0.2, PW], ys = [-PH / 2, 0, PH / 2], P = [], N = [], U = [], C = [], E = [], I = [], c = new THREE.Color(ink.white), t = LEAF / 2;
  const dip = x => x < 0.075 ? -0.0105 * (1 - x / 0.075) ** 2 : 0, slope = x => x < 0.075 ? 0.28 * (1 - x / 0.075) : 0;
  const v = (x, y, z, nx, ny, nz, e) => { P.push(x, y, z + dip(x)); N.push(nx, ny, nz); U.push(x + 1.7, y + 2.3 + (e ? z : 0)); C.push(c.r, c.g, c.b, 1); E.push(e); return P.length / 3 - 1; }, quad = (a, b, d, e) => I.push(a, b, d, a, d, e);
  for (const f of [1, -1]) { const k = xs.map(x => { const d = slope(x), l = Math.hypot(d, 1); return ys.map(y => v(x, y, t * f, -d / l * f, 0, f / l, 0)); }); for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) f > 0 ? quad(k[i][j], k[i + 1][j], k[i + 1][j + 1], k[i][j + 1]) : quad(k[i][j], k[i][j + 1], k[i + 1][j + 1], k[i + 1][j]); }
  for (const [y, n] of [[-PH / 2, -1], [PH / 2, 1]]) { const k = xs.map(x => [v(x, y, t, 0, n, 0, 1), v(x, y, -t, 0, n, 0, 2)]); for (let i = 0; i + 1 < xs.length; i++) n < 0 ? quad(k[i][1], k[i + 1][1], k[i + 1][0], k[i][0]) : quad(k[i][0], k[i + 1][0], k[i + 1][1], k[i][1]); }
  for (const [x, n] of [[xs[0], -1], [PW, 1]]) { const k = [v(x, -PH / 2, t, n, 0, 0, 1), v(x, -PH / 2, -t, n, 0, 0, 2), v(x, PH / 2, -t, n, 0, 0, 2), v(x, PH / 2, t, n, 0, 0, 1)]; n > 0 ? quad(k[1], k[2], k[3], k[0]) : quad(k[2], k[1], k[0], k[3]); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 4], ['aEdge', E, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return g;
}
const soft = t => t * t * (3 - 2 * t);
const AX = new THREE.Vector3(0, 0, 1), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PI / 2);
