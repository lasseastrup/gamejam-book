// The reader's eyes. One camera that never cuts: it leans in, looks round, and
// sits back. Places are given in the space of the open spread, so it leans
// with the book.
import * as THREE from 'three';
const V = (a = [0, 0, 0]) => new THREE.Vector3(...a);

// a spring without overshoot
class Ease { constructor(n) { this.x = new Float64Array(n); this.v = new Float64Array(n); }
  tick(goal, time, dt) { const w = 2 / Math.max(0.05, time), e = Math.exp(-w * dt); for (let i = 0; i < goal.length; i++) { const d = this.x[i] - goal[i], t = (this.v[i] + w * d) * dt; this.v[i] = (this.v[i] - w * t) * e; this.x[i] = goal[i] + (d + t) * e; } }
  jump(g) { for (let i = 0; i < g.length; i++) { this.x[i] = g[i]; this.v[i] = 0; } } }

export class Eyes {
  constructor(gfx, hands) { this.gfx = gfx; this.cam = gfx.cam; this.hands = hands; this.e = new Ease(13); this.goal = new Float64Array(13); this.time = 1.6; this.t = 0; this.par = [0, 0]; this.frame = null; this.shake = 0; this.spin = 0; this.follow = null; this.face = null; this.faceK = 0; this.shot({ p: [0.65, 2.7, 3.4], t: [0.65, 0.1, 0], fov: 30 }, 0); }
  // p: where from, t: at what, fov, f: focus point (default t), ap: how shallow, roll, sway: how much the eyes breathe and lean, time: seconds to get there. All of it is moved to, nothing is switched
  shot(s, time = s.time ?? 1.8) {
    this.last = s; const fov = s.fov ?? 30, f = s.f ?? s.t; this.goal.set([...s.p, ...s.t, fov, s.ap ?? 0.016, ...f, s.roll ?? 0, s.sway ?? 1]); this.time = Math.max(0.05, time * 0.62);
    if (time === 0) this.e.jump(this.goal);
  }
  tick(dt, aspect) {
    this.t += dt; const g = this.goal.slice(); if (this.follow) this.follow(g);
    this.e.tick(g, this.time, dt); const x = this.e.x, c = this.cam, m = this.frame, p = V([x[0], x[1], x[2]]), t = V([x[3], x[4], x[5]]), f = V([x[8], x[9], x[10]]), up = V([x[11] + Math.sin(this.spin), Math.cos(this.spin), 0]);
    // breathe, lean a little towards the finger, and look round when the phone is tilted
    const d = p.distanceTo(t), h = this.hands?.p, k = x[12] * d; const px = h ? h.nx : 0, py = h ? h.ny : 0, s = 1 - Math.exp(-dt * 1.6); this.par[0] += (px - this.par[0]) * s; this.par[1] += (py - this.par[1]) * s;
    const side = V().subVectors(t, p).cross(up).normalize(), T = this.t, q = this.tilt;
    p.addScaledVector(side, k * ((q?.x ?? 0) + 0.035 * this.par[0] + 0.006 * Math.sin(T * 0.31) + 0.003 * Math.sin(T * 0.83))); p.y += k * ((q?.y ?? 0) + 0.018 * this.par[1] + 0.005 * Math.sin(T * 0.43 + 1.3));
    if (this.shake > 0.001) { p.x += (Math.sin(T * 61) + Math.sin(T * 37.7)) * this.shake * 0.01; p.y += (Math.sin(T * 53.3) + Math.sin(T * 41.1)) * this.shake * 0.01; this.shake *= Math.exp(-dt * 5); }
    if (m) { p.applyMatrix4(m); t.applyMatrix4(m); f.applyMatrix4(m); up.transformDirection(m); }
    c.position.copy(p); c.up.copy(up); c.lookAt(t); const wide = (16 / 9) / Math.max(0.5, aspect); c.fov = 2 * Math.atan(Math.tan(x[6] * Math.PI / 360) * Math.max(1, wide)) * 180 / Math.PI; c.aspect = aspect; c.updateProjectionMatrix(); c.updateMatrixWorld();
    // face: somebody the lens stays on, wherever they go. () => a point in the world
    const dir = V().subVectors(t, p).normalize(); let z = V().subVectors(f, p).dot(dir); if (this.face) this.at = V().subVectors(this.face(), p).dot(dir); this.faceK += ((this.face ? 1 : 0) - this.faceK) * (1 - Math.exp(-dt * 4)); if (this.faceK > 0.001 && this.at) z += (this.at - z) * this.faceK;
    this.gfx.focus = Math.max(0.05, z); this.gfx.aperture = x[7];
  }
}
