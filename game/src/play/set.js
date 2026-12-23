// The workbench a spread is built on. It hands out folds, pages and people,
// keeps track of what the reader can take hold of, and presses everything flat
// again when the book is shut.
import * as THREE from 'three';
import { VFold, Stand, Floor, Tent, OnPage, Hinge, DEG } from '../paper/fold.js';
import { piece, cut, rect, ink, V3 } from '../paper/sheet.js';
import { figure, forget } from '../paper/figure.js';
import { folded, halves, lerp } from '../paper/kit.js';
import { Grab } from './hands.js';
import { PW, PH, mark } from '../book/book.js';
import { PAGES } from './pages.js';

const LAP = 0.0007, q = new THREE.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Set3 {
  constructor(st, j, i) {
    Object.assign(this, { st, j, i, id: PAGES[i], flat: [], press: [], grabs: [], glows: [], every: [], taps: [], figs: new Set(), ready: [], bin: [], open: 0 });
    this.R = j.add(new OnPage(1)); this.L = j.add(new OnPage(-1));
    j.items.push({ g: new THREE.Group(), pose: k => this.pose(k) });
  }
  pose(k) {
    this.open = k.open; const f = clamp((k.th - 0.06) / 1.5); const s = Math.max(0.03, f * (2 - f)); for (const g of this.flat) { const v = g.userData.fold; g.scale.z = v ? Math.max(0.03, Math.min(s, (v.a > Math.PI / 2 ? 1.25 : 3) * v.lift)) : s; } for (const o of this.press) o.press(s, k);
  }
  // a bench for a spread inside the spread (a book in the book): its own folds, one set of hands
  sub(j) { const s = new Set3(this.st, j, this.i); for (const k of ['grabs', 'glows', 'every', 'taps', 'figs', 'ready']) s[k] = this[k]; return s; }
  // glue something onto a panel or a page. what: cut pieces, or any object
  put(to, what, o = {}) {
    let p = to; if (to.isGroup && !o.stiff) { p = to.userData.soft; if (!p || !p.parent) { p = to.userData.soft = new THREE.Group(); p.userData.fold = to.userData.fold; to.add(p); this.flat.push(p); } }
    const m = what.isObject3D ? what : piece(what, o); if (o.x || o.y || o.z) m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); if (o.rz || o.ry || o.rx) m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); if (o.s) m.scale.setScalar(o.s); p.add(m); if (m.press && !this.press.includes(m)) this.press.push(m); return m;
  }
  // a V-fold right across the gutter. Its paper is given flat, x = 0 on the crease, and cut in two there. It is one sheet: the halves reach over each other by a hair (LAP), so no light comes through the crease
  v(o, geos, m = {}) { const v = (o.on ?? this.j).add(new VFold(o)); if (geos) this.across(v, geos, m); return v; }
  across(v, geos, m = {}) { const A = [], B = []; for (const g of geos.flat(3)) { const [l, r] = halves(g); if (l) A.push(folded(l).translate(LAP, 0, 0)); if (r) B.push(folded(r).translate(-LAP, 0, 0)); } return [A.length && this.put(v.left, A, m), B.length && this.put(v.right, B, m)]; }
  // one panel standing by itself on the right (1) or left (-1) page
  card(side, o, what, m) { const v = (o.on ?? this.j).add(new VFold(o)), p = side > 0 ? v.right : v.left; p.fold = v; if (what) this.put(p, what, m); return p; }
  floor(o) { return (o.on ?? this.j).add(new Floor(o)); }
  stand(o) { return (o.on ?? this.j).add(new Stand(o)); }
  tent(o) { return (o.on ?? this.j).add(new Tent(o)); }
  // a honeycomb standing in the gutter: its leaves lie in the gutter's own plane, and fan out only as far as the two pages let them
  round(m, { z = 0, y = 0, on } = {}) { const o = new THREE.Group(); o.rotation.y = Math.PI / 2; o.position.set(0, y, z); o.add(m); (on ?? this.j).g.add(o); const q = m.slim ?? 1; this.press.push({ press: (s, k) => m.press(Math.min(1, Math.asin(Math.min(1, (q + y * (m.lean ?? 0)) * Math.tan(k.th / 2))) / (Math.PI / 2))) }); return m; }
  // something on a pin in the gutter. It faces us on the open page (or looks where .turn says), and the closing pages
  // turn it into the gutter's own plane. w: half its width, low: the height of its lowest corner
  // R: it is round, and lies in the valley of the gutter: it rises as the valley narrows, but never further than top
  pin({ z = 0, y = 0, w = 0.2, low = 0.035, R = 0, top = 0.5 } = {}) {
    const g = new THREE.Group(); g.name = 'pin'; g.position.set(0, y, z); g.turn = 0; g.parts = []; g.lim = 1; this.j.g.add(g);
    g.face = () => { const c = Math.max(-g.lim, Math.min(g.lim, Math.cos(g.turn))); g.rotation.y = g.lim >= 1 ? g.turn : (Math.sin(g.turn) >= 0 ? 1 : -1) * Math.acos(c); };
    this.press.push({ press: (s, k) => { g.lim = k.th > Math.PI - 0.02 ? 1 : Math.min(1, Math.tan(k.th / 2) * low / w); if (R) g.position.y = y + Math.min(top, R * (1 / Math.sin(Math.max(0.05, k.th / 2)) - 1)); for (const f of g.parts) f.scale.z = Math.max(0.04, Math.min(f.scale.z, g.lim * 1.4)); g.face(); } }); return g;
  }
  // stands by itself on one page, held up by a spring of paper, and is pushed flat by the page that comes down on it.
  // .g moves it about, .turn looks round, .lean is how far up it stands (radians). h: how tall it is, w: how far it reaches towards the gutter
  prop(side, { x, y, h, w = 0.1, lean = 1.45, turn = 0, z = 0.004 }) {
    const page = side > 0 ? this.R.g : this.L.g, g = new THREE.Group(), up = new THREE.Group(); g.name = 'prop'; g.position.set(x, y, z); g.add(up); page.add(g); Object.assign(g, { up, lean, turn, parts: [], k: 1 });
    g.set = () => { const th = this.j.th ?? 0, room = th > 1.5 ? 9 : Math.max(0.0, (Math.abs(g.position.x) - w) * Math.tan(th) - 0.03), a = Math.min(g.lean, Math.asin(Math.min(1, room / h)) * 0.86 + 0.012 + 0.22 * clamp((th - 1.5) / 0.9)); g.k = a / g.lean; up.rotation.x = a; g.rotation.z = g.turn; for (const f of g.parts) f.scale.z = Math.max(0.04, Math.min(1, th / 1.2)) * (g.slim ?? 1); };
    this.press.push({ press: () => g.set() }); return g;
  }
  // on the crease of a V: two leaves (.L and .R) that lie in one plane while the book is open, so the pair can turn, slide
  // and be thrown about like one sheet, and that fold down the middle with the V when it shuts
  bent(v, { y = 0, z = 0 } = {}) {
    const g = new THREE.Group(); g.name = 'bent'; g.position.set(0, y, z); v.stem.add(g); g.L = new THREE.Group(); g.R = new THREE.Group(); g.add(g.L, g.R); g.parts = []; const c = new THREE.Vector3(), a = new THREE.Vector3(), zz = new THREE.Vector3();
    const old = v.then; v.then = k => {
      old?.(k); const e = v.right.matrix.elements; a.set(e[0], e[1], e[2]); c.copy(v.c); a.addScaledVector(c, -c.dot(a)).normalize(); zz.set(0, -c.z, c.y); const f = Math.atan2(-a.dot(zz), a.x) * clamp((Math.PI - k.th - 0.004) / 0.12); g.R.rotation.y = f; g.L.rotation.y = -f;
      const q = k.th > Math.PI - 0.004 ? 1 : Math.max(0.03, Math.min(1, k.th / 1.5, 1.25 * v.lift)); const cr = Math.min(1, Math.abs(f) / 0.06); for (const o of g.parts) { o.scale.z = q; if (!o.crease) continue; o.crease(cr); o.position.x = (o.parent === g.R ? -1 : 1) * (Math.max(0, o.position.z) * Math.tan(clamp(f, -1.1, 1.1)) + LAP * cr); }      // the halves reach over each other by a hair, and a card in front of another meets its other half a little further out
    }; return g;
  }
  // somebody who can bend the knees. Paper doesn't stretch, so it takes two cards: the legs stand still, and everything above the
  // hem (a share of the height) slides down in front of them (what the legs have above the hem is cut narrower, so it never peeps out). to: a group, or a bent pair. .dip(y) moves the upper card
  body(to, id, h, { hem = 0.395, ...o } = {}) {
    const tops = []; for (const [g, half] of to.L ? [[to.L, -1], [to.R, 1]] : [[to, 0]]) { const legs = this.person(id, h, { ...o, half, below: h * (hem + 0.085), nip: h * hem }), top = this.person(id, h, { ...o, half, above: h * hem }); top.position.z = 0.010; g.add(legs, top); tops.push(top); to.parts?.push(legs, top); } return { tops, dip: y => { for (const t of tops) t.position.y = y; } };
  }
  person(id, h, o = {}) { const f = figure(id, h, o); this.figs.add(id); this.ready.push(f.ready); this.press.push(f); return f; }

  // ---- things to take hold of
  grab(o) { const g = new Grab({ rest: 'stay', ...o }); this.grabs.push(g); this.st.hands.add(g); return g; }
  // something that swings on a crease: flaps, arms, doors. at: a point on the crease, dir: its direction in the panel
  swing(to, { at = [0, 0, 0], dir = 0, from = 0, to: end = 1, handle = [0, 0.3, 0], f = t => t, also, ...o }) {
    const h = new Hinge(at[0], at[1], dir); h.g.position.z = at[2] ?? 0; const G = to.userData.soft ?? to; G.add(h.g); const e = new THREE.Euler(), an = t => lerp(from, end, f(t)); h.angle = an(o.t ?? 0);
    h.grab = this.grab({ ...o, at: t => { q.set(...handle).applyEuler(e.set(an(t), 0, 0)); return h.g.localToWorld(q.clone()); }, set: (t, d) => { h.angle = an(t); also?.(t, d); } }); return h;
  }
  // turns in the paper about a rivet
  pivot(to, { at = [0, 0, 0], from = 0, to: end = 1, handle = [0, 0.3, 0], also, ...o }) {
    const p = new THREE.Group(); p.position.set(...at); (to.userData.soft ?? to).add(p); const an = t => lerp(from, end, t); p.rotation.z = an(o.t ?? 0); const z = new THREE.Vector3(0, 0, 1);
    p.grab = this.grab({ ...o, at: t => { q.set(...handle).applyAxisAngle(z, an(t)).add(p.position); return p.parent.localToWorld(q.clone()); }, set: (t, d) => { p.rotation.z = an(t); also?.(t, d); } }); return p;
  }
  // slides from one place to another. a, b: [x, y, z] in the panel
  slide(to, { from = [0, 0, 0], to: end = [0, 0.3, 0], handle = [0, 0, 0], also, ...o }) {
    const p = new THREE.Group(); (to.userData.soft ?? to).add(p); const A = V3(...from), B = V3(...end), H = V3(...handle); p.position.lerpVectors(A, B, o.t ?? 0);
    p.grab = this.grab({ ...o, at: t => p.parent.localToWorld(q.lerpVectors(A, B, t).add(H).clone()), set: (t, d) => { p.position.lerpVectors(A, B, t); also?.(t, d); } }); return p;
  }
  // a wheel on a rivet. t counts whole turns
  wheel(to, { at = [0, 0, 0], r = 0.4, sense = -1, also, ...o }) {
    const p = new THREE.Group(); p.position.set(...at); (to.userData.soft ?? to).add(p); const c = () => p.getWorldPosition(new THREE.Vector3());
    p.grab = this.grab({ free: true, gear: 1 / (2 * Math.PI), sense, reach: r, centre: c, at: () => c(), spots: () => [c()], ...o, set: (t, d) => { p.rotation.z = -sense * t * 2 * Math.PI; also?.(t, d); } }); return p;
  }
  // the same with a round end on a thin neck. Pushed all the way in, only the round end is left: a full stop
  stop(side, { x, y, dir = -Math.PI / 2, len = 0.38, r = 0.075, color = ink.red, also, ...o }) {
    const page = side > 0 ? this.R.g : this.L.g, G = new THREE.Group(); G.position.set(x, y, 0.004); G.rotation.z = dir; this.put(page, G); const p = new THREE.Group(), w = r * 0.62, x0 = r + 0.010;
    const s = new THREE.Shape(), a = Math.asin(w / 2 / r); s.absarc(0, 0, r, 0, 2 * Math.PI, false); void a; const m = piece(cut(s, { color, t: 0.009, seg: 30 })); m.position.z = 0.002; p.add(m); G.add(p); p.strip = m;
    G.add(piece(cut(rect(0.028, w * 2.1, -0.014, -w * 1.05, 0.004), { t: 0.004, z: 0.010 })));
    const neck = this.neck(G, w, color, 0.007); neck(x0 + (o.t ?? 0) * len); p.position.x = x0 + (o.t ?? 0) * len; p.grab = this.grab({ reach: r * 1.9, ...o, at: t => G.localToWorld(q.set(x0 + t * len, 0, 0).clone()), set: (t, d) => { p.position.x = x0 + t * len; neck(t < 0.004 ? 0 : x0 + t * len); also?.(t, d); } }); return p;
  }
  // a paper tab that comes out of a slot in the page. red ones are yours
  tab(side, { x, y, dir = -Math.PI / 2, len = 0.3, w = 0.17, color = ink.red, under = color, out = 0.1, also, ...o }) {
    const page = side > 0 ? this.R.g : this.L.g, G = new THREE.Group(); G.position.set(x, y, 0.004); G.rotation.z = dir; this.put(page, G);
    const s = new THREE.Shape(); s.moveTo(-0.004, -w * 0.32); s.lineTo(0, -w * 0.32); s.quadraticCurveTo(0.015, -w / 2, 0.04, -w / 2); s.lineTo(out - 0.03, -w / 2); s.absarc(out - 0.03, 0, w / 2, -Math.PI / 2, Math.PI / 2); s.lineTo(0.04, w / 2); s.quadraticCurveTo(0.015, w / 2, 0, w * 0.32); s.lineTo(-0.004, w * 0.32); const g = new THREE.Path(); g.absarc(out - 0.022, 0, w * 0.2, 0, Math.PI * 2, true); s.holes = [g];
    const st = piece(cut(s, { color, t: 0.007 })), p = new THREE.Group(), neck = this.neck(G, w * 0.64, under, 0.007); neck(0); p.add(st); st.position.x = 0.0; G.add(p); const cover = piece(cut(rect(0.03, w * 1.5, -0.015, -w * 0.75, 0.004), { t: 0.004, z: 0.007 })); G.add(cover); st.scale.x = 1;
    p.strip = st; p.grab = this.grab({ reach: w * 0.75, ...o, at: t => G.localToWorld(q.set(out * 0.7 + t * len, 0, 0).clone()), set: (t, d) => { p.position.x = t * len; neck(t * len); also?.(t, d); } }); return p;
  }
  // the part of a strip between its slot and its end
  neck(G, w, color, t) { const m = piece(cut(rect(1, w, 0.5, -w / 2), { color, t })); G.add(m); return x => { m.visible = x > 0.001; m.scale.x = Math.max(0.001, x); }; }
  // tap on something. r: its size
  tap(obj, r, fn, up = 0, when = null) { this.taps.push({ obj, r, fn, up, when }); }
  // one small fox hides on every page. Find him, and he jumps
  hide(to, at = {}, { h = 0.10, r = 0.085, hop = 0.045, when = null, fox = null, stiff = false, ...o } = {}) {
    const f = fox ?? this.put(to, this.person('fox-jump', h, { tint: 0xe9812f, deep: 0.5, ...o }), { ...at, stiff }); let k = 0, y0 = 0, z0 = 0;
    this.tap(f, r, () => { if (!k) { y0 = f.position.y; z0 = f.rotation.z; } k = 1; this.st.foxes.find(this.id); }, h * 0.5, when);
    this.every.push(dt => { if (!k) return; k = Math.max(0, k - dt * 0.8); f.position.y = y0 + hop * Math.abs(Math.sin(k * 9)) * k; f.rotation.z = z0 + 0.16 * Math.sin(k * 15) * k; }); return f;
  }
  // light coming off a thing. col: [r, g, b], R: how far it reaches
  glow(obj, col, R = 0.6) { const g = { obj, col, R, k: 1 }; this.glows.push(g); return g; }
  // this stands in the room and not in the book: a page in the air doesn't press it
  room(g) { mark(g, -65); this.j.g.add(g); return g; }
  w(obj, x = 0, y = 0, z = 0) { return obj.localToWorld(new THREE.Vector3(x, y, z)); }

  step(dt, t) { for (const f of this.every) f(dt, t); }
  done() { this.pose({ th: this.j.th, open: this.j.th / Math.PI }); this.j.pose(this.j.th); }
  dispose() {
    for (const f of this.bin) f(); for (const g of this.grabs) this.st.hands.remove(g); const keep = new Set(this.st.sets.filter(s => s && s !== this).flatMap(s => [...s.figs]));
    this.j.g.traverse(o => { if (o.isMesh && !o.userData.keep) { if (!o.material.userData.shared && o.material.uniforms?.uArt) o.material.dispose(); if (!o.parent?.userData.figure) o.geometry.dispose(); } }); this.j.g.clear(); this.j.items.length = 0; forget([...this.figs].filter(f => !keep.has(f)));
  }
}
export { PW, PH, DEG };
