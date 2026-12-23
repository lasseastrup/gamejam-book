// The reader's hands. Anything that can be taken hold of is a Grab: it knows
// where its handle would be for every position it can have, and dragging finds
// the position that brings the handle under the finger. So tabs, flaps, arms,
// pages and wheels all follow the hand exactly, and never jump.
import * as THREE from 'three';

const v = new THREE.Vector3(), v2 = new THREE.Vector2(), NEAR = 46;          // a finger is never more precise than this (screen pixels)
export class Grab {
  // at(t): where the handle is (world). spots: other places to take hold of it (default: the handle)
  // drag: [dx, dy, len] in the screen (y down), len a share of its height for the whole way
  // reach: size of the thing in the world. min, max: how far it goes. free: a wheel, no ends
  // heavy(d): how fast it can go at most (in t a second) in this direction. It follows the finger, but it can't be hurried
  // rest: 'stay' | 'back' (springs home) | array of places it settles at | function(t, speed) -> goal
  // take(hands): somebody takes hold of it. Called before anything is measured, so it can still say on which side, or where along its edge
  constructor(o) { Object.assign(this, { t: 0, min: 0, max: 1, reach: 0.12, rest: 'stay', on: false, weight: 0.09, stiff: 60, damp: 11, v: 0, goal: null, held: false, wide: 1, idle: 0, isGrab: true, lure: 0 }, o); }
  move(t) { const u = this.free ? t : Math.max(this.min, Math.min(this.max, t)); const d = u - this.t; this.t = u; if (d) this.set?.(u, d); }
}

export class Hands {
  constructor(canvas, cam) {
    this.cv = canvas; this.cam = cam; this.grabs = new Set(); this.held = null; this.p = { x: 0, y: 0, down: false, nx: 0, ny: 0 }; this.touched = 0; this.taps = [];
    const at = e => { const r = canvas.getBoundingClientRect(); this.p.x = e.clientX - r.left; this.p.y = e.clientY - r.top; this.p.nx = this.p.x / r.width * 2 - 1; this.p.ny = 1 - this.p.y / r.height * 2; this.w = r.width; this.h = r.height; };
    canvas.addEventListener('pointerdown', e => { if (e.isPrimary === false) return; at(e); canvas.setPointerCapture?.(e.pointerId); this.p.down = true; this.sx = this.p.x; this.sy = this.p.y; this.moved = 0; this.touched = performance.now(); this.take(e.pointerType); e.preventDefault(); });
    canvas.addEventListener('pointermove', e => { if (e.isPrimary === false) return; at(e); this.mouse = e.pointerType === 'mouse'; if (this.p.down) { this.moved = Math.max(this.moved, Math.hypot(this.p.x - this.sx, this.p.y - this.sy)); this.touched = performance.now(); } else if (this.mouse) canvas.style.cursor = this.near(1) ? 'grab' : ''; });
    const up = e => { if (e.isPrimary === false || !this.p.down) return; at(e); this.p.down = false; const g = this.held; this.drop(); if (this.moved < 9) { if (g?.tap) g.tap(); else for (const f of [...this.taps]) f(this.p, g); } canvas.style.cursor = ''; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
    this.w = canvas.clientWidth || 1; this.h = canvas.clientHeight || 1;
  }
  add(g) { this.grabs.add(g); return g; }
  remove(g) { this.grabs.delete(g); if (this.held === g) this.drop(); }
  screen(p, out = new THREE.Vector2()) { v.copy(p).project(this.cam); return out.set((v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h); }
  size(p, r) { const d = v.copy(p).sub(this.cam.position).length(); return r / (d * Math.tan(this.cam.fov * Math.PI / 360)) * this.h / 2; }       // world size in pixels there

  // which of the places along an edge is under the finger
  along(at, a, b, n = 24) { const s = new THREE.Vector2(); let best = a, bd = Infinity; for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; this.screen(at(z), s); const d = Math.hypot(s.x - this.p.x, s.y - this.p.y); if (d < bd) { bd = d; best = z; } } return best; }

  near(slack = 1.25) {
    let best = null, bd = Infinity; const s = new THREE.Vector2();
    for (const g of this.grabs) {
      if (!g.on) continue;
      for (const q of g.spots ? g.spots() : [g.at(g.t)]) {
        this.screen(q, s); const r = Math.max(NEAR, this.size(q, g.reach)) * slack * g.wide, d = Math.hypot(s.x - this.p.x, s.y - this.p.y) / r;
        if (d < 1 && d < bd) { bd = d; best = g; }
      }
    }
    return best;
  }
  take() {
    const g = this.near(); if (!g) return; this.held = g; g.held = true; g.v = 0; g.t0 = g.t; g.idle = 0; g.goal = null; g.take?.(this); const h = this.screen(g.at(g.t)); this.off = { x: this.p.x - h.x, y: this.p.y - h.y };
    if (g.centre) { const c = this.screen(g.centre()); this.la = Math.atan2(this.p.y - c.y, this.p.x - c.x); }
    // a pull across the screen always fits in what is left of the screen
    if (g.drag) { const [dx, dy, L] = g.drag, side = (d, a, b) => d > 0 ? (b - a) / d : d < 0 ? a / -d : Infinity, room = 0.92 * Math.min(side(dx, this.p.x, this.w), side(dy, this.p.y, 0.955 * this.h));      // never all the way to the bottom: that strip belongs to the phone
      this.len = Math.min(L * this.h, Math.max(room, 0.07 * this.h) / Math.max(0.2, g.max - g.t)); }
    this.cv.style.cursor = 'grabbing';
  }
  drop() { const g = this.held; if (!g) return; this.held = null; g.held = false; g.goal = typeof g.rest === 'function' ? g.rest(g.t, g.v) : g.rest === 'back' ? g.home ?? g.min : Array.isArray(g.rest) ? settle(g) : null; g.drop?.(g.t, g.v); }

  tick(dt) {
    for (const g of this.grabs) {
      if (!g.on && g.goal === null && !g.held) continue;
      const t0 = g.t;
      if (g.held && this.p.down) {
        if (g.centre) {                                         // wheels turn by angle
          const c = this.screen(g.centre()), a = Math.atan2(this.p.y - c.y, this.p.x - c.x); let d = a - this.la; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
          this.la = a; g.want = (g.want ?? g.t) + d * (g.sense ?? 1) * (g.gear ?? 1); if (!g.free) g.want = Math.max(g.min, Math.min(g.max, g.want));
        } else if (g.drag) g.want = g.t0 + ((this.p.x - this.sx) * g.drag[0] + (this.p.y - this.sy) * g.drag[1]) / this.len;   // follows the finger's way across the screen, for when the camera goes along
        else g.want = this.solve(g, this.p.x - this.off.x, this.p.y - this.off.y);
        let d = (g.want - g.t) * (1 - Math.exp(-dt / g.weight)); if (g.heavy) { const most = g.heavy(d) * dt; d = Math.max(-most, Math.min(most, d)); } g.move(g.t + d);
        g.v += ((g.t - t0) / Math.max(dt, 1e-3) - g.v) * 0.35;
      } else {
        g.want = undefined;
        if (g.goal !== null) {                                   // springs home, or settles
          g.v += ((g.goal - g.t) * g.stiff - g.v * g.damp) * dt; g.move(g.t + g.v * dt);
          if (Math.abs(g.goal - g.t) < 5e-4 && Math.abs(g.v) < 5e-3) { g.move(g.goal); g.goal = null; g.v = 0; g.settled?.(g.t); }
        } else if (g.slide && Math.abs(g.v) > 1e-3) { g.move(g.t + g.v * dt); g.v *= Math.exp(-dt * g.slide); }
      }
    }
  }
  // Where a thing is when a finger that holds it is at (x, y). Its handle can only go along one line on the screen. If that line is straight, the thing is wherever the handle comes nearest to the finger.
  // But what turns over goes round in a high bow, and hardly anybody follows that: a finger goes straight across. So under the bow the thing is right above the finger, and on the bow or outside of it
  // right at the finger. Between the two one becomes the other, so whatever way the finger goes, the thing goes with it and never jumps
  solve(g, x, y) {
    const n = 60, lo = g.free ? g.t - 1 : g.min, hi = g.free ? g.t + 1 : g.max, X = LX, Y = LY; if (!(hi > lo)) return lo;
    for (let i = 0; i <= n; i++) { this.screen(g.at(lo + (hi - lo) * i / n), v2); X[i] = v2.x; Y[i] = v2.y; }
    // nearest
    let bd = Infinity, near = g.t; for (let i = 0; i < n; i++) { const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i], l = dx * dx + dy * dy, s = l > 1e-9 ? clamp01(((x - X[i]) * dx + (y - Y[i]) * dy) / l) : 0, t = lo + (hi - lo) * (i + s) / n, d = (X[i] + dx * s - x) ** 2 + (Y[i] + dy * s - y) ** 2 + (t - g.t) ** 2 * 4; if (d < bd) { bd = d; near = t; } }
    // the part of the line where something moves, and how high it bows over the straight way from its beginning to its end
    let a = 0, b = n; while (a < n && Math.hypot(X[a + 1] - X[0], Y[a + 1] - Y[0]) < 1) a++; while (b > a && Math.hypot(X[b - 1] - X[n], Y[b - 1] - Y[n]) < 1) b--; const ux = X[b] - X[a], uy = Y[b] - Y[a], L = Math.hypot(ux, uy); if (b - a < 3 || L < 8) return near;
    const along = (px, py) => ((px - X[a]) * ux + (py - Y[a]) * uy) / L, off = (px, py) => ((py - Y[a]) * ux - (px - X[a]) * uy) / L; let top = 0, way = 0; for (let i = a; i <= b; i++) { const o = off(X[i], Y[i]); if (Math.abs(o) > Math.abs(top)) top = o; if (i > a) way += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); }
    const bow = step01((Math.abs(top) / L - 0.12) / 0.16); if (bow === 0) return near; const side = Math.sign(top);
    // how far along each place is: never backwards, even where the line leans out over its ends
    let m = 0; for (let i = a; i <= b; i++) LM[i] = m = Math.max(m, along(X[i], Y[i])); m = L; for (let i = b, w = way; i >= a; i--) { m = Math.min(m, along(X[i], Y[i])); LM[i] = 0.75 * clamp01((LM[i] + m) / 2 / L) + 0.25 * w / way; if (i > a) w -= Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); } LM[a] = 0; LM[b] = 1;
    const f = clamp01(along(x, y) / L); let i = a; while (i < b - 1 && LM[i + 1] < f) i++; const s = clamp01((f - LM[i]) / Math.max(1e-6, LM[i + 1] - LM[i])), above = lo + (hi - lo) * (i + s) / n, high = side * (off(X[i], Y[i]) + (off(X[i + 1], Y[i + 1]) - off(X[i], Y[i])) * s);
    return near + (above - near) * bow * (1 - step01((side * off(x, y) / Math.max(high, 0.05 * L) - 0.78) / 0.2));
  }
}
const LX = new Float64Array(61), LY = new Float64Array(61), LM = new Float64Array(61), clamp01 = x => Math.max(0, Math.min(1, x)), step01 = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const settle = g => { const t = g.t + g.v * 0.12; return g.rest.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); };
