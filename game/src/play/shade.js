// Somebody leaning over the book. All you ever see of them is the shadow of their head on the page.
import * as THREE from 'three';
import { cut, circ, blob, piece } from '../paper/sheet.js';
import { stroke, curve } from '../paper/kit.js';
import { CASTS } from '../core/gfx.js';
import { U } from '../core/material.js';

const lock = (x, y, a, l) => cut(stroke(curve([[x, y], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6], [x + Math.cos(a - 0.9) * l, y + Math.sin(a - 0.9) * l]]), 0.05, { w1: 0.012 }), {});
const HAIR = {
  buns: () => [cut(blob([[-0.20, 0.02], [-0.185, 0.16], [-0.09, 0.265], [0.09, 0.265], [0.185, 0.16], [0.20, 0.02], [0.15, -0.14], [0.05, -0.215], [-0.05, -0.215], [-0.15, -0.14]])), cut(circ(0.092, -0.185, 0.255)), cut(circ(0.086, 0.19, 0.25)), lock(-0.23, 0.31, 2.2, 0.09), lock(0.22, 0.31, 0.9, 0.10), lock(0.02, 0.24, 1.7, 0.07)],
  curls: () => [cut(blob([[-0.18, 0.0], [-0.15, 0.17], [0.0, 0.225], [0.15, 0.17], [0.18, 0.0], [0.13, -0.15], [0.05, -0.21], [-0.05, -0.21], [-0.13, -0.15]])), ...[[-0.185, 0.07, 0.066], [-0.165, 0.165, 0.074], [-0.085, 0.225, 0.078], [0.02, 0.245, 0.076], [0.115, 0.215, 0.076], [0.175, 0.13, 0.070], [0.19, 0.04, 0.058]].map(([x, y, r]) => cut(circ(r, x, y))), lock(-0.10, 0.28, 2.0, 0.08), lock(0.08, 0.30, 1.0, 0.09)],
};
export class Shade {
  constructor(S, kind = 'buns') {
    const st = this.st = S.st; S.every.push((dt, t) => this.tick(dt, t)); S.bin.push(() => this.gone()); const g = this.g = new THREE.Group(); g.name = 'shade'; const neck = cut(blob([[-0.075, -0.15], [0.075, -0.15], [0.10, -0.34], [0.34, -0.44], [0.40, -0.95], [-0.40, -0.95], [-0.34, -0.44], [-0.10, -0.34]]));
    const m = this.m = piece([...HAIR[kind](), neck], { noShadow: false }); m.layers.set(CASTS); g.add(m); g.visible = false; st.gfx.scene.add(g); this.to = [0, 0]; this.k = 0; this.far = 1.5; this.roll = 0; this.size = 1; this.laugh = 0; this.x = new THREE.Vector3(1, 0, 0); this.y = new THREE.Vector3(0, 0, -1); this.up = new THREE.Vector3(0, 1, 0); g.matrixAutoUpdate = false;
  }
  // at: where on the page the head's shadow falls. It leans in over d seconds, and out again with away()
  come(at, d = 2.4) { this.to = at; this.g.visible = true; return this.st.tween(d, p => { this.k = p; }); }
  away(d = 1.6) { const k = this.k; return this.st.tween(d, p => { this.k = k * (1 - p); if (p >= 1) this.g.visible = false; }); }
  tick(dt, t) {
    if (!this.g.visible) return; const d = U.uSunDir.value, [x, z] = this.to, k = this.k; this.laugh = Math.max(0, this.laugh - dt * 0.45); const L = this.laugh, nod = Math.sin(t * 0.8) * 0.02 + Math.sin(t * 2.3) * 0.008 + L * Math.sin(t * 9) * 0.03;
    // held level with the page, its shadow keeps its shape however low the sun stands
    this.g.matrix.makeBasis(this.x, this.y, this.up); this.g.matrix.setPosition(x + d.x * this.far + nod, d.y * this.far, z + (1 - k) * 1.5 + d.z * this.far - L * Math.abs(Math.sin(t * 13)) * 0.05); this.m.rotation.z = this.roll + nod * 2; this.m.scale.setScalar(this.size);
  }
  gone() { this.st.gfx.scene.remove(this.g); this.m.geometry.dispose(); }
}
