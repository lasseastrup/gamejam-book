// The parts of a page the reader works by hand, as in a real movable book:
// pull-tabs that slide out of the page's edge, flaps on paper hinges, and
// wheels (volvelles) and swinging arms on a pivot. Each wraps a piece. The
// reader takes hold of it and drags it; let go, paper does what paper does
// (a tab with an elastic springs back, a flap falls the way it leans, a wheel
// settles into its notch). A tap does the whole move for them.
// Each tells the director when something happens: { type: 'move', m, kind }.
import * as THREE from 'three';
import { clamp, lerp, ease } from './stage.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _g = new THREE.Vector3();
const _e = new THREE.Euler(), _r = new THREE.Vector3(), _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
const _plane = new THREE.Plane(), _m = new THREE.Matrix4();

class Movable {
  constructor(d, piece, o = {}) {
    this.d = d; this.p = piece; this.o = o;
    piece.movable = this;
    this.held = false;
    this.autoing = false;
    this.busy = false;
    d.movables.add(this);
  }
  get stage() { return this.d.stage; }
  // Is it in this state now? An event like the one it would send, or null.
  state() { return null; }
  emit(kind, extra = {}) {
    this.o.on?.(kind, extra, this);
    this.d._emit(Object.assign({ type: 'move', m: this, kind }, extra));
  }
  // frame pixels of a world point
  screen(v) { const s = this.stage.toScreen(v); return [s.x, s.y]; }
  dispose() { this.d.movables.delete(this); }
}

// ------------------------------------------------------------------ pull-tab
// A paper strip that slides in its own plane: out of the page's edge, or down
// a standing card. o: { dir: [x, y] (the way it pulls, in the card's plane),
// travel (world units), spring (an elastic pulls it home), tap (false: only a
// drag moves it, and a tap just tugs it a little, to show which way it goes),
// detent (a notch at each end of its slot that it settles into), onMove(s, tab) }.
export class PullTab extends Movable {
  constructor(d, piece, o = {}) {
    super(d, piece, o);
    const [x, y] = o.dir || [0, -1], n = Math.hypot(x, y) || 1;
    this.dir = [x / n, y / n];
    this.travel = o.travel ?? 0.11;
    this.spring = o.spring ?? false;
    this.tapMoves = o.tap !== false;
    this.s = 0; this.v = 0; this.target = 0;
    this.armed = true;
    this.kind = 'tab';
    this.rub = 0;
  }
  get value() { return this.s; }
  state(kind) { return (kind === 'pulled' && !this.armed) || (kind === 'back' && this.armed) ? {} : null; }
  _ends() {
    const h = this.p.hinge;
    h.updateWorldMatrix(true, false);
    const a = h.localToWorld(_v.set(0, 0, 0)), A = this.screen(a);
    const b = h.localToWorld(_v.set(this.dir[0] * this.travel, this.dir[1] * this.travel, 0)), B = this.screen(b);
    return [A, B];
  }
  _sAt(fx, fy) {
    const [A, B] = this._ends();
    const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
    return ((fx - A[0]) * dx + (fy - A[1]) * dy) / L2;
  }
  grab(hit, fx, fy) {
    this.held = true; this.autoing = false;
    this.off = this.s - this._sAt(fx, fy);
    this.target = this.s;
    this.d.sfx.slide?.(0.5);
  }
  drag(fx, fy) { if (this.held) this.target = clamp(this._sAt(fx, fy) + this.off, 0, 1); }
  release() { this.held = false; }
  // A tap pulls it all the way, holds a moment, and lets go (or, on a strip
  // that only a drag moves, tugs it).
  tap() { return this.tapMoves ? this.auto() : this.nudge(); }
  // the whole pull, as a tap does it (and the keyboard, and the autoplay)
  async auto() {
    if (this.autoing) return;
    this.autoing = true;
    this.d.sfx.slide?.(0.8);
    const s0 = this.s, back = s0 > 0.6 && !this.spring;
    await this.stage.animate(back ? 0.4 : 0.5, t => { this.target = lerp(s0, back ? 0 : 1, t); }, ease.inOut);
    await this.stage.wait(this.spring ? 0.35 : 0.1);
    this.autoing = false;
  }
  // a short tug the way it would go, and back: it moves, but by hand
  async nudge() {
    if (this.autoing || this.held) return;
    this.autoing = true;
    this.d.sfx.slide?.(0.35);
    const s0 = this.s, k = s0 > 0.5 ? -0.16 : 0.16;
    await this.stage.animate(0.36, t => { this.target = clamp(s0 + k * Math.sin(Math.PI * t), 0, 1); }, ease.linear);
    this.autoing = false;
  }
  // a little tug, to show it moves
  async hint() {
    if (this.held || this.autoing || this.s > 0.05) return;
    this.autoing = true;
    await this.stage.animate(0.28, t => { this.target = 0.22 * Math.sin(Math.PI * t); }, ease.linear);
    this.autoing = false;
  }
  update(dt) {
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (this.held || this.autoing) this.v += (420 * (this.target - this.s) - 40 * this.v) * h;
      else if (this.spring) this.v += (-70 * this.s - 7 * this.v) * h;
      else if (this.o.detent && (this.s > 0.8 || this.s < 0.2)) this.v += (60 * (Math.round(this.s) - this.s) - 9 * this.v) * h;
      else this.v *= Math.exp(-14 * h);             // paper rubs: it stays where it's left
      this.s += this.v * h;
      if (this.s < 0) { if (this.v < -0.8) this.d.sfx.tick(); this.s = 0; this.v = Math.max(0, -this.v * 0.18); }
      if (this.s > 1) { this.s = 1; this.v = Math.min(0, -this.v * 0.1); }
    }
    this.p.slide = [this.dir[0] * this.s * this.travel, this.dir[1] * this.s * this.travel];
    // the rasp of paper sliding on paper
    this.rub += Math.abs(this.v) * dt;
    if (this.rub > 0.35) { this.rub = 0; this.d.sfx.slide?.(clamp(Math.abs(this.v) / 4, 0.15, 0.7)); }
    this.o.onMove?.(this.s, this);
    if (this.armed && this.s > 0.88) { this.armed = false; this.emit('pulled'); }
    else if (!this.armed && this.s < 0.25) { this.armed = true; this.emit('back'); }
  }
}

// ------------------------------------------------------------------ flap
// A card on a paper hinge along one edge (its pivot): 'top', 'bottom', 'left'
// or 'right'. Lifted, it turns on the hinge; let go, it falls the way gravity
// takes it (the fold is a little stiff, so it stays put when it's nearly
// balanced), or, with an elastic behind it, springs back shut. o: { hinge, max
// (radians it can open), openAt (past this, it's open), weight, stiff (0..1),
// spring (the elastic's pull), tapTo (where a tap lifts it to), hold (how long
// a tap holds it there) }.
export class Flap extends Movable {
  constructor(d, piece, o = {}) {
    super(d, piece, o);
    this.edge = o.hinge || 'top';
    this.max = o.max ?? Math.PI - 0.08;
    this.openAt = o.openAt ?? 1.2;
    this.weight = o.weight ?? 26;
    this.stiff = o.stiff ?? 0.28;
    this.spring = o.spring ?? 0;
    this.a = o.start ?? 0; this.w = 0; this.target = this.a;
    this.opened = this.a > this.openAt;
    this.kind = 'flap';
    this._apply();
  }
  get value() { return this.a / this.max; }
  state(kind) { return (kind === 'opened' && this.opened) || (kind === 'closed' && !this.opened) ? {} : null; }
  _rot(a, e = _e) {
    switch (this.edge) {
      case 'top': return e.set(-a, 0, 0);
      case 'bottom': return e.set(a, 0, 0);
      case 'left': return e.set(0, -a, 0);
      default: return e.set(0, a, 0);
    }
  }
  _apply() {
    if (this.edge === 'top') this.p.tilt = -this.a;
    else if (this.edge === 'bottom') this.p.tilt = this.a;
    else if (this.edge === 'left') this.p.swing = -this.a;
    else this.p.swing = this.a;
  }
  // a point on the card (hinge frame) where it would be at angle a, in the world
  _world(local, a, out) {
    this._rot(a);
    out.copy(local).applyEuler(_e);
    return this.p.root.localToWorld(out);
  }
  _centre() {
    const e = this.p.ext || { x0: 0, x1: 0, y0: 0, y1: 0 };
    return _r.set((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, 0);
  }
  grab(hit, fx, fy) {
    this.held = true; this.autoing = false;
    // where on the card it was taken hold of (card coordinates)
    const local = this.p.body.worldToLocal(hit.point.clone());
    this.hold = local.setZ(0);
    if (this.hold.length() < 0.02) this.hold.copy(this._centre()).multiplyScalar(1.6);
    this.target = this.a;
    this.d.sfx.fold();
  }
  drag(fx, fy) {
    if (!this.held) return;
    this.p.root.updateWorldMatrix(true, false);
    const dist = a => { const s = this.screen(this._world(this.hold, a, _w)); return (s[0] - fx) ** 2 + (s[1] - fy) ** 2; };
    let best = this.a, bd = dist(best);
    const N = 40;
    for (let i = 0; i <= N; i++) { const a = i / N * this.max, dd = dist(a); if (dd < bd) { bd = dd; best = a; } }
    let step = this.max / N;
    for (let k = 0; k < 5; k++) {
      step /= 2;
      for (const a of [best - step, best + step]) { if (a < 0 || a > this.max) continue; const dd = dist(a); if (dd < bd) { bd = dd; best = a; } }
    }
    this.target = best;
  }
  release() { this.held = false; }
  async tap() {
    if (this.autoing) return;
    this.autoing = true;
    this.d.sfx.fold();
    const a0 = this.a, to = this.a > this.openAt ? 0 : (this.o.tapTo ?? this.max * 0.94);
    await this.stage.animate(0.55, t => { this.target = lerp(a0, to, t); }, ease.inOut);
    await this.stage.wait(this.o.hold ?? 0.15);
    this.autoing = false;
  }
  auto() { return this.tap(); }
  async hint() {
    if (this.held || this.autoing || this.a > 0.1) return;
    this.autoing = true;
    await this.stage.animate(0.36, t => { this.target = 0.35 * Math.sin(Math.PI * t); }, ease.linear);
    this.autoing = false;
  }
  // gravity's turn on the flap: how fast its middle drops as it opens
  _torque() {
    this.p.root.updateWorldMatrix(true, false);
    const c = this._centre(), e = 0.01;
    const h0 = this._world(c, Math.max(0, this.a - e), _w).y;
    const h1 = this._world(c, Math.min(this.max, this.a + e), _v).y;
    return -(h1 - h0) / (Math.min(this.max, this.a + e) - Math.max(0, this.a - e)) / Math.max(0.02, c.length());
  }
  update(dt) {
    if (dt <= 0) return;
    // while its spread is still opening (or shutting), the flap lies pressed
    // against its card, the way paper does between two pages
    const sp = this.p.spread;
    if (sp && sp.theta < Math.PI - 0.04 && !this.held && !this.autoing) {
      this.w = 0;
      this.a = Math.max(0, this.a - dt * 4);
      this._apply();
      return;
    }
    const tq = this._torque() * this.weight;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (this.held || this.autoing) this.w += (300 * (this.target - this.a) - 30 * this.w) * h;
      else if (this.spring) this.w += (tq - this.spring * this.a - 3.2 * this.w) * h;   // the elastic takes it home
      else {
        // a stiff fold holds it where it's nearly balanced
        if (Math.abs(this.w) < 0.12 && Math.abs(tq) < this.stiff * this.weight) this.w *= Math.exp(-30 * h);
        else this.w += (tq - 2.4 * this.w) * h;
      }
      this.a += this.w * h;
      if (this.a < 0) { if (this.w < -1.5) { this.d.sfx.flap?.(clamp(-this.w / 9, 0.2, 1)); } this.a = 0; this.w = Math.max(0, -this.w * 0.22); }
      if (this.a > this.max) { if (this.w > 1.5) this.d.sfx.flap?.(clamp(this.w / 12, 0.15, 0.7)); this.a = this.max; this.w = Math.min(0, -this.w * 0.2); }
    }
    this._apply();
    this.o.onMove?.(this.a, this);
    if (!this.opened && this.a > this.openAt) { this.opened = true; this.emit('opened'); }
    else if (this.opened && this.a < 0.15) { this.opened = false; this.emit('closed'); }
  }
}

// ------------------------------------------------------------------ wheel
// A paper disc on a pivot (a volvelle), or an arm swinging on one. It turns in
// its own plane, as far as the finger turns it; let go, and it clicks into the
// nearest notch. o: { stops: [angles] (its notches, in the order it turns
// through them, either way round), range: [a0, a1] (an arm's swing), start,
// tap (true: a tap turns it on to the next notch; otherwise a tap only tugs
// it, to show which way it goes), onMove(a, wheel) }. Angles in radians, the
// way the card's own plane turns (anticlockwise seen from its face).
export class Wheel extends Movable {
  constructor(d, piece, o = {}) {
    super(d, piece, o);
    this.stops = o.stops || null;
    this.range = o.range || null;
    // how far round it can go, whichever way its notches run
    const ends = this.stops || this.range;
    this.lo = ends ? Math.min(...ends) : -Infinity;
    this.hi = ends ? Math.max(...ends) : Infinity;
    // the shortest turn from one notch to the next
    this.step = this.stops && this.stops.length > 1 ? Math.min(...this.stops.slice(1).map((s, i) => Math.abs(s - this.stops[i]))) : 1;
    this.tapMoves = o.tap === true;
    this.a = o.start ?? (this.stops ? this.stops[0] : 0);
    this.w = 0; this.target = this.a;
    this.at = this.stops ? this._nearest(this.a) : -1;
    this.kind = 'wheel';
    this.last = this.a;
    this.p.spin = this.a;
  }
  get value() { return this.at; }
  state(kind) {
    if (kind === 'stop' && this.stops && this.at >= 0) return { stop: this.at };
    if (kind === 'swung' && this.range) return { end: this.atEnd ? 1 : 0 };
    return null;
  }
  _nearest(a) {
    let bi = 0, bd = Infinity;
    this.stops.forEach((s, i) => { const dd = Math.abs(s - a); if (dd < bd) { bd = dd; bi = i; } });
    return bi;
  }
  _clamp(a) { return this.range ? clamp(a, this.lo, this.hi) : this.stops ? clamp(a, this.lo - 0.15, this.hi + 0.15) : a; }
  // which way is on: towards the next notch (back, from the last one), or
  // towards the far end of an arm's swing
  _onward() {
    if (this.stops) {
      const i = Math.max(0, this.at), j = i + 1 < this.stops.length ? i + 1 : i - 1;
      return Math.sign(this.stops[j] - this.stops[i]) || 1;
    }
    if (this.range) return Math.sign((this.a < (this.range[0] + this.range[1]) / 2 ? this.range[1] : this.range[0]) - this.a) || 1;
    return 1;
  }
  // where the pointer is on the card's own plane, about the pivot
  _pointAt(fx, fy) {
    const st = this.stage, h = this.p.hinge;
    h.updateWorldMatrix(true, false);
    _ndc.set(fx / st.width * 2 - 1, -(fy / st.height) * 2 + 1);
    _ray.setFromCamera(_ndc, st.camera);
    const o = h.localToWorld(_v.set(0, 0, 0)).clone();
    const n = _w.set(0, 0, 1).applyQuaternion(h.getWorldQuaternion(_q)).normalize();
    _plane.setFromNormalAndCoplanarPoint(n, o);
    const hitP = _ray.ray.intersectPlane(_plane, _g);
    if (!hitP) return null;
    const local = h.worldToLocal(hitP.clone());
    return [local.x, local.y];
  }
  // the disc's radius (an arm's reach), in its own plane
  _radius() { const e = this.p.ext; return e ? Math.max(e.x1 - e.x0, e.y1 - e.y0) / 2 : 0.1; }
  grab(hit, fx, fy) {
    const pt = this._pointAt(fx, fy);
    if (!pt) return;
    this.held = true; this.autoing = false;
    this.prev = this.contact = pt;
    this.target = this.a;
    this.d.sfx.tick();
  }
  // It turns with the finger, as if the finger pushed its rim round: by how far
  // the finger goes round the pivot, over its distance from it (taken as at
  // least the rim's, so a press near the middle can't whip it round). A wheel
  // whose middle is hidden under the page, its rim showing at the page's edge,
  // is pushed along that edge: the rim runs under the finger where it took hold.
  drag(fx, fy) {
    if (!this.held) return;
    const pt = this._pointAt(fx, fy);
    if (!pt) return;
    const [x0, y0] = this.prev, [x, y] = pt;
    this.prev = pt;
    const [cx, cy] = this.o.under ? this.contact : pt, r = Math.hypot(cx, cy);
    if (r < 1e-6) return;
    const round = ((x - x0) * -cy + (y - y0) * cx) / r;      // anticlockwise, about the pivot
    this.target = this._clamp(this.target + round / Math.max(r, this._radius() * 0.9));
  }
  // Let go, it clicks into the notch nearest where it was left (a flick carries
  // it on a little, but never past the next one).
  release() {
    this.held = false;
    if (!this.stops) return;
    const carry = clamp(this.w * 0.05, -0.45 * this.step, 0.45 * this.step), i = this._nearest(this.a + carry);
    if (Math.abs(this.a - this.stops[i]) < 0.003 && Math.abs(this.w) < 0.05) { this.a = this.target = this.stops[i]; this.w = 0; return; }
    this._settle(i);
  }
  async _settle(i) {
    this.autoing = true;
    const a0 = this.a, to = this.stops[i];
    await this.stage.animate(0.3, t => { this.target = lerp(a0, to, t); }, ease.out);
    this.autoing = false;
    this.a = this.target = to; this.w = 0;
    if (i !== this.at) { this.at = i; this.d.sfx.tick(); this.emit('stop', { stop: i }); }
  }
  // A tap turns it on a notch only if it's one a tap may turn (tap: true);
  // otherwise it gets a little tug the way it goes: turning it is the finger's job.
  tap() { return this.tapMoves ? this.auto() : this.nudge(); }
  // the whole turn on to the next notch (or an arm's swing to its other end),
  // as the keyboard and the autoplay do it
  async auto() {
    if (this.autoing) return;
    if (this.stops) {
      const i = (this.at + 1) % this.stops.length;
      this.autoing = true;
      const a0 = this.a, to = i === 0 && this.o.loop ? this.stops[this.stops.length - 1] + (this.stops[1] - this.stops[0]) : this.stops[i];
      await this.stage.animate(0.45, t => { this.target = lerp(a0, to, t); }, ease.inOut);
      this.autoing = false;
      this.a = this.target = this.stops[i]; this.w = 0;
      if (i !== this.at) { this.at = i; this.d.sfx.tick(); this.emit('stop', { stop: i }); }
    } else if (this.range) {
      this.autoing = true;
      const a0 = this.a, mid = (this.range[0] + this.range[1]) / 2, to = this.a < mid ? this.range[1] : this.range[0];
      await this.stage.animate(0.7, t => { this.target = lerp(a0, to, t); }, ease.inOut);
      this.autoing = false;
    }
  }
  // a short tug the way it turns, and back
  async nudge() {
    if (this.held || this.autoing) return;
    this.autoing = true;
    const a0 = this.a, k = 0.14 * this._onward();
    await this.stage.animate(0.36, t => { this.target = a0 + k * Math.sin(Math.PI * t); }, ease.linear);
    this.autoing = false;
    this.a = this.target = a0; this.w = 0;
  }
  async hint() {
    if (this.held || this.autoing) return;
    this.autoing = true;
    const a0 = this.a, k = 0.12 * this._onward();
    await this.stage.animate(0.4, t => { this.target = a0 + k * Math.sin(Math.PI * t); }, ease.linear);
    this.autoing = false;
    this.a = this.target = a0; this.w = 0;
  }
  update(dt) {
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      if (this.held || this.autoing) this.w += (380 * (this.target - this.a) - 36 * this.w) * h;
      else this.w *= Math.exp(-10 * h);
      this.a += this.w * h;
    }
    this.p.spin = this.a;
    // the notches click as they go by
    if (this.stops) for (const s of this.stops) if ((this.last - s) * (this.a - s) < 0) this.d.sfx.tick();
    this.last = this.a;
    if (this.range && !this.held && !this.autoing) this.a = this._clamp(this.a);
    this.o.onMove?.(this.a, this);
    if (this.range) {
      const k = (this.a - this.range[0]) / (this.range[1] - this.range[0]);
      if (!this.atEnd && k > 0.92) { this.atEnd = true; this.emit('swung', { end: 1 }); }
      else if (this.atEnd && k < 0.5) { this.atEnd = false; this.emit('swung', { end: 0 }); }
    }
  }
}

// ------------------------------------------------------------------ art
// The tab itself: a strip with a round-ended head and an arrow (or a picture)
// on it, its head at the bottom of the art (y = 0), the strip running up.
// icon: 'arrow' | 'up' | 'turn' | 'wave' | 'heart' | an svg string.
export function tabArt({ icon = 'arrow', color = '#C8553D', paper = '#FFF8EA', len = 150, w = 46, head = 46, label } = {}) {
  const hw = w / 2, sw = w * 0.62;
  let inner = `<rect x="${-sw / 2}" y="${-len}" width="${sw}" height="${len - head + 6}" fill="#EFE3CC" stroke="#9C8668" stroke-width="1.2"/>`;
  inner += `<path d="M${-hw} ${-head} L${hw} ${-head} L${hw} ${-12} Q${hw} 0 ${hw - 12} 0 L${-hw + 12} 0 Q${-hw} 0 ${-hw} ${-12} Z" fill="${paper}" stroke="#7E6A52" stroke-width="1.6"/>`;
  const cx = 0, cy = -head / 2;
  const arrow = (rot) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M0 -13 L0 9 M-9 1 L0 11 L9 1" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  if (icon === 'arrow') inner += arrow(0);
  else if (icon === 'up') inner += arrow(180);
  else if (icon === 'turn') inner += `<g transform="translate(${cx} ${cy})"><path d="M-11 -3 A11 11 0 0 1 9 -6" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/><path d="M5 -12 L10 -5 L2 -3" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 3 A11 11 0 0 1 -9 6" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/><path d="M-5 12 L-10 5 L-2 3" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  else if (icon === 'wave') inner += `<path d="M-15 ${cy + 4} Q-8 ${cy - 8} 0 ${cy + 2} Q8 ${cy + 10} 15 ${cy - 4}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;
  else if (icon === 'heart') inner += `<path d="M0 ${cy + 11} C-16 ${cy} -12 ${cy - 14} 0 ${cy - 6} C12 ${cy - 14} 16 ${cy} 0 ${cy + 11} Z" fill="${color}" stroke="#7E3A2A" stroke-width="1.4"/>`;
  else if (icon) inner += icon;
  return { inner, box: [-hw - 2, -len - 2, w + 4, len + 4], labels: label ? [{ t: label, x: 0, y: -head / 2, size: 13, weight: 800, color }] : undefined };
}
