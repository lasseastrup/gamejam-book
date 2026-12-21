// Sticky tape, old and yellow. The roll stands on the page, its loose end is red, and there is only so much of it.
import * as THREE from 'three';
import { solid } from '../core/material.js';
import { CLEAR, SOLID, CASTS } from '../core/gfx.js';
import { Strip } from './ribbon.js';
import { cut, ring, rect, piece, ink } from './sheet.js';
const { sin, cos, PI, max, min, sqrt, atan2, acos, hypot } = Math;

let film = null; export const tapeMat = () => film ??= solid({ color: 0xcf9130, rough: 0.34, spec: 0.55, film: 0.56 });
// a piece of it, stuck down flat: x along it, from 0 to l
export function stuck(l, w = 0.075, { torn = true } = {}) {
  const P = [], n = 7, z = i => torn ? (i % 2 ? 0.004 : -0.004) : 0; for (let i = 0; i <= n; i++) P.push([z(i), -w / 2 + w * i / n]); for (let i = n; i >= 0; i--) P.push([l + z(i + 1), -w / 2 + w * i / n]);
  const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), m = piece(cut(s, { t: 0.0016, max: 0.06 }), { mat: tapeMat() }); m.layers.set(CLEAR); m.userData.noCheck = true; return m;
}
export class Roll {
  // w: how wide it is. long: how much is on it. The strip runs in the plane of .g, x to the right and y up
  constructor({ w = 0.075, r0 = 0.050, pitch = 0.0050, long = 2.2, n = 520 } = {}) {
    Object.assign(this, { w, r0, pitch, long, left: long, n }); this.g = new THREE.Group();
    // what is on the roll is many layers deep: nearly solid. What has been pulled off it is a film
    this.coil = new Strip(n, long, { deep: w, color: 0xd59b34, t: pitch * 0.86, thin: 0.9 }); this.tail = new Strip(40, 1, { deep: w, t: 0.0016, mat: tapeMat() }); this.tail.g.layers.set(CLEAR);
    this.core = piece([cut(ring(r0 - 0.005, 0.009), { t: w * 1.04, color: 0xe8dcc2 })]); this.end = piece([cut(rect(0.050, w * 1.02, 0, -w * 0.51, 0.006), { color: ink.red, t: 0.004 })]); this.end.rotation.x = -PI / 2; this.hand = new THREE.Group(); this.hand.add(this.end); this.g.add(this.coil.g, this.tail.g, this.core, this.hand); for (const m of [this.coil.g, this.tail.g, this.end, this.core]) m.userData.noCheck = true; this.tip = [0, 0]; this.turn = 0; this.draw([-0.16, 0.06]);
  }
  get R() { return sqrt(this.r0 ** 2 + max(0, this.left) * this.pitch / PI); }
  // tip: where the loose end is held. sag: how much it hangs
  draw(tip = this.tip, sag = 0.012) {
    this.tip = tip; const { n, pitch, r0, w } = this, R = this.R, c = [0, R], d = max(R * 1.02, hypot(tip[0] - c[0], tip[1] - c[1])), b = atan2(tip[1] - c[1], tip[0] - c[0]), a = (b < 0 ? b + 2 * PI : b) - acos(R / d), pts = [];
    for (let i = 0; i <= n; i++) { const r = sqrt(r0 * r0 + (R * R - r0 * r0) * i / n), th = a - 2 * PI * (R - r) / pitch; pts.push([c[0] + cos(th) * r, c[1] + sin(th) * r, th + PI / 2]); } this.coil.lay(pts, () => w / 2);
    const p = [c[0] + cos(a) * R, c[1] + sin(a) * R], q = []; for (let i = 0; i <= 40; i++) { const k = i / 40, y = 4 * k * (1 - k) * sag; q.push([p[0] + (tip[0] - p[0]) * k, max(0.004, p[1] + (tip[1] - p[1]) * k - y), 0]); } for (let i = 0; i <= 40; i++) { const u = q[max(0, i - 1)], v = q[min(40, i + 1)]; q[i][2] = atan2(v[1] - u[1], v[0] - u[0]); } this.tail.lay(q, () => w / 2);
    this.core.position.set(0, R, 0); this.core.rotation.z = a * 3; this.hand.position.set(tip[0], tip[1], 0); this.hand.rotation.z = q[40][2] + PI; return this;
  }
  show(on) { this.tail.g.visible = this.hand.visible = on; }
  used() { this.coil.g.visible = false; }
}
void [SOLID, CASTS];
