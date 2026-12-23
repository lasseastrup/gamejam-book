// How paper folds. Everything that stands up in the book is worked out from
// one number, the angle between the two pages under it: 0 is shut, PI is open.
//
// A Joint is a valley between two half-planes. Its own space has z along the
// crease (towards the reader), y half way between the two halves, x to the
// right. The gutter of the book is a joint. So is any crease of any fold
// standing on it, so folds can stand on folds.
import * as THREE from 'three';

const { sin, cos, tan, acos, atan2, sqrt, min, max, PI } = Math, D = PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const m4 = new THREE.Matrix4(), ez = V(), t1 = V(), t2 = V();

// place an object by where its origin and its x and y directions go
export function setFrame(o, p, ex, ey) { ez.crossVectors(ex, ey).normalize(); m4.makeBasis(ex, ey, ez).setPosition(p); o.matrix.copy(m4); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; }

export class Joint {
  constructor(name = '') { this.g = new THREE.Group(); this.g.name = name; this.items = []; this.th = PI; this.up = [0, 0]; }     // up: how far the faces of the two pages lie above their middle (a page in the air has a thickness)
  add(...ms) { for (const m of ms) { this.items.push(m); this.g.add(m.g); m.joint = this; } return ms[0]; }
  pose(th) { this.th = th; const s = sin(th / 2), c = cos(th / 2); const k = { th, s, c, R: V(s, c, 0), L: V(-s, c, 0), open: th / PI }; for (const m of this.items) m.pose(k); }
}

// Something loose on one of the halves, lying in the page itself.
// side: 1 right, -1 left. Local x to the right, local y away from the reader, z up off the page
export class OnPage {
  constructor(side) { this.side = side; this.g = new THREE.Group(); this.g.name = side > 0 ? 'pageR' : 'pageL'; }
  add(...o) { this.g.add(...o); return o[0]; }
  pose(k) { const ex = this.side > 0 ? k.R.clone() : k.L.clone().negate(), u = this.joint?.up[this.side > 0 ? 1 : 0] ?? 0; setFrame(this.g, V(-ex.y * u, ex.x * u, 0), ex, V(0, 0, -1)); this.k = k; this.then?.(k); }
}

// The V-fold: two panels that meet in a crease over the gutter and are glued
// to the pages along two lines that open like a V.
//   z    where the point of the V sits on the gutter
//   a    angle between the gutter (towards the reader) and the glue lines, degrees.
//        under 90 the wings come forward, over 90 they go back
//   b    angle in the paper between glue line and crease. 90: the crease stands
//        upright when the book is flat open. Under/over 90 it leans
// Panels: local x to the right along the glue line (the left one has x < 0),
// y up in the paper, z out of the front.
export class VFold {
  constructor({ z = 0, a = 75, b = 90 } = {}) {
    Object.assign(this, { z, a: a * D, b: b * D });
    this.g = new THREE.Group(); this.right = new THREE.Group(); this.left = new THREE.Group(); this.g.add(this.right, this.left);
    this.crease = new Joint('crease'); this.g.add(this.crease.g); this.stem = new THREE.Group(); this.stem.name = 'stem'; this.g.add(this.stem); this.c = V(0, 1, 0); const n = `V${z}/${a}`; this.right.name = n + 'R'; this.left.name = n + 'L'; this.right.userData.fold = this.left.userData.fold = this; this.lift = 1;
  }
  pose(k) {
    const { a, b } = this, ca = cos(a), sa = sin(a), aR = V(k.R.x * sa, k.R.y * sa, ca), aL = V(-aR.x, aR.y, ca);
    // the crease lies in the plane x = 0 and keeps its angle b to both glue
    // lines: r cos(t - ph) = cos b. Of the two answers, the one above the pages
    const p = sa * k.c, r = sqrt(p * p + ca * ca), ph = atan2(ca, p), d = acos(max(-1, min(1, cos(b) / r))), t = a <= PI / 2 ? ph - d : ph + d;
    const c = this.c.set(0, cos(t), sin(t)), o = V(0, 0, this.z);
    const across = q => q.clone().addScaledVector(c, -c.dot(q)).normalize(), inPaper = q => c.clone().addScaledVector(q, -c.dot(q)).normalize();
    setFrame(this.stem, o, V(1, 0, 0), c.clone());                  // the crease itself: x to the right, y up along it
    setFrame(this.right, o, aR, inPaper(aR)); setFrame(this.left, o, aL.clone().negate(), inPaper(aL));
    { const n = V().crossVectors(aR, inPaper(aR)), d = -n.x * k.c + n.y * k.s; this.lift = sqrt(max(0, 1 - d * d)); }      // how far off the page it stands: 0 lying, 1 upright
    // the crease as a joint, on the side the V opens to: z runs down it, y out of it
    const rp = across(aR), y = V(0, rp.y, rp.z), ln = y.length();
    if (ln > 1e-6) { y.multiplyScalar(1 / ln); const x = V().crossVectors(y, c).negate(); setFrame(this.crease.g, o, x, y); this.crease.pose(2 * atan2(Math.abs(rp.x), ln)); }
    this.k = k; this.then?.(k);
  }
}

// A raised floor, parallel to the pages: a table top, a bed, a pier, a stage.
//   h height, w how far it reaches left and right [left, right], z0..z1 from back to front
// .top is a joint: stand things on it as if it were a pair of pages.
export class Floor {
  constructor({ h = 0.2, l = 0.5, r = 0.5, z0 = -0.3, z1 = 0.3, skirt = h } = {}) {
    Object.assign(this, { h, l, r, z0, z1, hs: min(skirt, h) });
    this.g = new THREE.Group(); this.top = new Joint('floor'); this.g.add(this.top.g);
    const G = n => { const o = new THREE.Group(); o.name = n; this.g.add(o); return o; };
    // floorR/floorL: local x right, y away from the reader. sideR/sideL: end walls. frontR/frontL: hang from the front edge
    this.hangs = []; this.floorR = G('floorR'); this.floorL = G('floorL'); this.sideR = G('sideR'); this.sideL = G('sideL'); this.spine = G('spine'); this.frontR = G('frontR'); this.frontL = G('frontL');
  }
  // a layer hanging under the floor, straight across: .R and .L turn with their own page, and slide forward (dir 1) or
  // back (dir -1) only when the book is nearly shut. Local x to the right, y = 0 on the page
  hang(z, hs = this.h * 0.945, dir = 1) { const o = { z, hs, dir, R: new THREE.Group(), L: new THREE.Group() }; o.R.name = `hang${z}R`; o.L.name = `hang${z}L`; this.g.add(o.R, o.L); this.hangs.push(o); return o; }
  pose(k) {
    const { h, l, r, z0, z1, hs } = this, up = V(0, 1, 0), o = V(0, h, 0), back = V(0, 0, -1);
    this.top.g.position.y = h; this.top.pose(k.th);
    setFrame(this.floorR, o, k.R, back); setFrame(this.floorL, o, k.L.clone().negate(), back);
    setFrame(this.sideR, k.R.clone().multiplyScalar(r), back, up); setFrame(this.sideL, k.L.clone().multiplyScalar(l), V(0, 0, 1), up);
    setFrame(this.spine, V(), back, up);
    // the front hangs down until it meets the page, then slides forward along it
    const clear = h * k.s, f = hs <= 0 ? 0 : acos(min(1, clear / hs)), cf = cos(f), sf = sin(f);
    const nR = V(-k.c, k.s, 0), nL = V(k.c, k.s, 0);                  // away from each page
    const dn = n => V(-n.x * cf, -n.y * cf, sf);                       // which way it hangs
    const pz = V(0, 0, z1);
    const dR = dn(nR), dL = dn(nL);
    setFrame(this.frontR, o.clone().add(pz), k.R, dR.clone().negate()); setFrame(this.frontL, o.clone().add(pz), k.L.clone().negate(), dL.clone().negate());
    for (const q of this.hangs) { const f = acos(min(1, h * k.s / q.hs)), cf = cos(f), sf = sin(f) * q.dir, put = (g, n, ex) => { const d = V(-n.x * cf, -n.y * cf, sf); setFrame(g, V(0, h, q.z).addScaledVector(d, h), ex, d.clone().negate()); }; put(q.R, nR, k.R); put(q.L, nL, k.L.clone().negate()); }
    void z0; this.k = k; this.then?.(k);
  }
}

// A tent over the gutter, its ridge along the gutter: roofs, hills, an open
// book lying on its face. l, r: how far its feet stand out, pl, pr: how long its slopes are
export class Tent {
  constructor({ l = 0.3, r = 0.3, pl, pr, h, z0 = -0.2, z1 = 0.2 } = {}) {
    if (h !== undefined) { pl = sqrt(l * l + h * h); pr = sqrt(r * r + h * h); }
    Object.assign(this, { l, r, pl, pr, z0, z1 }); this.g = new THREE.Group(); this.right = new THREE.Group(); this.left = new THREE.Group(); this.g.add(this.right, this.left); this.ridge = V(); this.right.name = `tent${z0}R`; this.left.name = `tent${z0}L`;
  }
  pose(k) {
    const A = k.L.clone().multiplyScalar(this.l), B = k.R.clone().multiplyScalar(this.r), ab = B.clone().sub(A), d = max(ab.length(), 1e-5), u = ab.multiplyScalar(1 / d);
    const x = (this.pl ** 2 - this.pr ** 2 + d * d) / (2 * d), y = sqrt(max(0, this.pl ** 2 - x * x)), n = V(-u.y, u.x, 0), P = this.ridge.copy(A).addScaledVector(u, x).addScaledVector(n, y);
    // slopes: local x from the ridge outwards to the right, local y away from the reader
    const dr = B.clone().sub(P).normalize(), dl = P.clone().sub(A).normalize(), back = V(0, 0, -1);
    setFrame(this.right, P, dr, back); setFrame(this.left, P, dl, back); this.k = k; this.then?.(k);
  }
}

// A card right across the gutter that stays upright while the pages breathe. It isn't glued to them, it stands on whatever spans them, and one
// crease down its middle lets it shut. turn: k -> how far each half has swung towards the reader (radians), high: k -> how high its foot is
export class Stand {
  constructor({ z = 0, turn = () => 0, high = () => 0 } = {}) {
    Object.assign(this, { z, turn, high, a: 0, lift: 1, c: V(0, 1, 0) }); this.g = new THREE.Group(); this.right = new THREE.Group(); this.left = new THREE.Group(); this.stem = new THREE.Group(); this.g.add(this.right, this.left, this.stem);
    this.right.name = `stand${z}R`; this.left.name = `stand${z}L`; this.stem.name = 'stem'; this.right.userData.fold = this.left.userData.fold = this;
  }
  pose(k) {
    const f = this.f = max(0, min(PI / 2 - 0.004, this.turn(k))), y = this.y = this.high(k), o = V(0, y, this.z), up = V(0, 1, 0); this.lift = min(1, 0.9 * cos(f) / max(1e-4, sin(f)));      // (what stands out of a face has to lie down before the two halves meet)
    setFrame(this.stem, o, V(1, 0, 0), up); setFrame(this.right, o, V(cos(f), 0, sin(f)), up); setFrame(this.left, o, V(cos(f), 0, -sin(f)), up); this.k = k; this.then?.(k);
  }
}

// a crease on any panel: a group that turns about a line. dir: angle of the line in the panel
export class Hinge {
  constructor(x = 0, y = 0, dir = 0) { this.g = new THREE.Group(); this.g.position.set(x, y, 0); this.g.rotation.order = 'ZXY'; this.g.rotation.z = dir; this.in = new THREE.Group(); this.g.add(this.in); }
  set angle(a) { this.in.rotation.x = a; }
  get angle() { return this.in.rotation.x; }
  add(...o) { this.in.add(...o); return o[0]; }
}
export { D as DEG };
