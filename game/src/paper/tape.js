// Sticky tape, old and yellow. The roll has a red core to take hold of, and there is only so much on it.
import * as THREE from 'three';
import { solid } from '../core/material.js';
import { CLEAR, SOLID, CASTS } from '../core/gfx.js';
import { Strip } from './ribbon.js';
import { cut, ring, circ, piece, ink } from './sheet.js';
import { sheet } from './kit.js';
const { sin, cos, PI, max, sqrt } = Math;

let film = null; export const tapeMat = () => film ??= solid({ color: 0xcf9130, rough: 0.34, spec: 0.55, film: 0.56 });
// a piece of it, stuck down flat: x along it, from 0 to l
export function stuck(l, w = 0.075, { torn = true } = {}) {
  const P = [], n = 7, z = i => torn ? (i % 2 ? 0.004 : -0.004) : 0; for (let i = 0; i <= n; i++) P.push([z(i), -w / 2 + w * i / n]); for (let i = n; i >= 0; i--) P.push([l + z(i + 1), -w / 2 + w * i / n]);
  const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), m = piece(cut(s, { t: 0.0016, max: 0.06 }), { mat: tapeMat() }); m.layers.set(CLEAR); m.userData.noCheck = true; return m;
}
export class Roll {
  // w: how wide it is. long: how much is on it. It turns in the plane of .g, x to the right and y up, and rolls to the left. Its tape stays behind at its foot
  constructor({ w = 0.055, r0 = 0.050, pitch = 0.0058, long = 2.8, n = 520 } = {}) {
    Object.assign(this, { w, r0, pitch, long, left: long, n, y: 0, a: 0, on: 0 }); this.g = new THREE.Group(); const r = r0 - 0.0082, dot = z => cut(circ(0.0044, 0, r), { z, t: 0.0014, seg: 8 }), face = z => cut(ring(r0 - 0.0004, 0.0156), { z, t: 0.0008, color: ink.red, seg: 34 }), wall = q => sheet(40, 1, (u, v) => [cos(u * 2 * PI) * q, sin(u * 2 * PI) * q, (v - 0.5) * w * 1.04], { color: ink.red, close: true, t: 0.001 });
    // what is on it is many layers deep: nearly solid. The core is red, because it is yours. The white dot shows that it turns
    this.coil = new Strip(n, long, { deep: w, color: 0xd59b34, t: pitch * 0.86, thin: 0.9 }); this.core = piece([wall(r + 0.0078), wall(r - 0.0078), face(w * 0.52 - 0.0008), face(-w * 0.52), dot(w * 0.52), dot(-w * 0.52 - 0.0014)]);
    this.g.add(this.coil.g, this.core); for (const m of [this.coil.g, this.core]) m.userData.noCheck = true; this.draw();
  }
  get R() { return sqrt(this.r0 ** 2 + max(0, this.left) * this.pitch / PI); }
  // a: which way its foot points, 0 straight down, more: to the right. y: how high it stands. on: how far the empty core has turned by itself
  draw(a = this.a) {
    this.a = a; const { n, pitch, r0, w } = this, R = this.R, y = this.y + R, b = a - PI / 2, pts = [];
    for (let i = 0; i <= n; i++) { const r = sqrt(r0 * r0 + (R * R - r0 * r0) * i / n), th = b - 2 * PI * (R - r) / pitch; pts.push([cos(th) * r, y + sin(th) * r, th + PI / 2]); }
    this.coil.g.visible = this.left > 0.004; if (this.coil.g.visible) this.coil.lay(pts, () => w / 2); this.core.position.y = y; this.core.rotation.z = b - 2 * PI * (R - r0) / pitch + this.on; return this;
  }
}
void [SOLID, CASTS];
