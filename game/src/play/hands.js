// The reader's hands. Anything that can be taken hold of is a Grab: it knows
// where its handle would be for every position it can have, and dragging finds
// the position that brings the handle under the finger. So tabs, flaps, arms,
// pages and wheels all follow the hand exactly, and never jump.
import * as THREE from 'three';

const v = new THREE.Vector3(), NEAR = 46;          // a finger is never more precise than this (screen pixels)
export class Grab {
  // at(t): where the handle is (world). spots: other places to take hold of it (default: the handle)
  // drag: [dx, dy, len] in the screen (y down), len a share of its height for the whole way
  // reach: size of the thing in the world. min, max: how far it goes. free: a wheel, no ends
  // rest: 'stay' | 'back' (springs home) | array of places it settles at | function(t, speed) -> goal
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
    const g = this.near(); if (!g) return; this.held = g; g.held = true; g.v = 0; g.t0 = g.t; g.idle = 0; g.goal = null; const h = this.screen(g.at(g.t)); this.off = { x: this.p.x - h.x, y: this.p.y - h.y };
    if (g.centre) { const c = this.screen(g.centre()); this.la = Math.atan2(this.p.y - c.y, this.p.x - c.x); }
    // a pull across the screen always fits in what is left of the screen
    if (g.drag) { const [dx, dy, L] = g.drag, side = (d, a, b) => d > 0 ? (b - a) / d : d < 0 ? a / -d : Infinity, room = 0.92 * Math.min(side(dx, this.p.x, this.w), side(dy, this.p.y, 0.955 * this.h));      // never all the way to the bottom: that strip belongs to the phone
      this.len = Math.min(L * this.h, Math.max(room, 0.07 * this.h) / Math.max(0.2, g.max - g.t)); }
    this.cv.style.cursor = 'grabbing'; g.take?.();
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
        g.move(g.t + (g.want - g.t) * (1 - Math.exp(-dt / g.weight)));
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
  // the position whose handle is nearest the finger, looking outwards from where it is now
  solve(g, x, y) {
    const s = new THREE.Vector2(), d = t => { this.screen(g.at(t), s); return (s.x - x) ** 2 + (s.y - y) ** 2; }, lo = g.free ? g.t - 1 : g.min, hi = g.free ? g.t + 1 : g.max, n = 28; let bt = g.t, bd = d(g.t), span = (hi - lo) / n;
    for (let i = 0; i <= n; i++) { const t = lo + span * i, e = d(t) + (t - g.t) ** 2 * 4; if (e < bd) { bd = e; bt = t; } }
    for (let k = 0; k < 7; k++) { span *= 0.5; for (const t of [bt - span, bt + span]) if (t >= lo && t <= hi) { const e = d(t); if (e < bd) { bd = e; bt = t; } } }
    return bt;
  }
}
const settle = g => { const t = g.t + g.v * 0.12; return g.rest.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); };
