// Your glasses. While they are on, the world is sharp inside them. Take them off, and all that is left is light and colour.
import * as THREE from 'three';
import { clamp01, smooth } from '../core/light.js';
const { sin, tan, PI } = Math, mix = (a, b, t) => a + (b - a) * t;

export class Specs {
  constructor(S) {
    const st = this.st = S.st, L = st.gfx.look; Object.assign(this, { k: 0, y: 0, z: 1, roll: 0, apart: 0, blur: 1, far: 1, laugh: 0, come: 0 }); L.specs = this; S.bin.push(() => { if (L.specs === this) L.specs = null; }); const P = new THREE.Vector3();
    // a place on the frame, as a point in the air just in front of the camera, so that a finger can find it
    const at = (x, y, t) => { const c = st.gfx.cam, q = this.where(t), h = tan(c.fov * PI / 360) * 0.5; return P.set((x * q.z) / 0.8889 * h * c.aspect, (y * q.z + q.y) * 2 * h, -0.5).applyMatrix4(c.matrixWorld).clone(); };
    this.grab = S.grab({ sound: 'none', reach: 0.075, wide: 1.2, weight: 0.10, stiff: 38, damp: 10, at: t => at(mix(0.62, 0.50, t), mix(0.25, 0.37, t), t), spots: () => [[-0.42, 0.39], [0.42, 0.39], [-0.80, 0.0], [0.80, 0.0], [-0.70, -0.30], [0.70, -0.30], [-0.70, 0.30], [0.70, 0.30], [0, -0.42], [-0.35, -0.44], [0.35, -0.44], [0, 0.36]].map(([x, y]) => at(x, y, this.grab.t)), rest: (t, v) => t + v * 0.25 > 0.42 ? 1 : 0, set: () => {} });
    S.every.push((dt, t) => this.tick(dt, t));
  }
  // t: 0 on your nose, 1 in your lap
  where(t) { const s = smooth(clamp01(t)); return { y: mix(0, -0.595, s), z: mix(1.075, 0.74, s) }; }
  // lay them over the picture from outside its edges (p: 0 → 1), or take the eyes back out again
  enter(d = 1.6) { this.k = 1; return this.st.tween(d, p => { this.come = p; }); }
  leave(d = 1.6) { return this.st.tween(d, p => { this.come = 1 - p; if (p >= 1) this.k = 0; }); }
  tick(dt, t) { if (!this.k) return; const g = this.grab.t, q = this.where(g); this.y = q.y + sin(t * 21) * 0.006 * this.laugh + sin(t * 0.9) * 0.0016; this.z = q.z * mix(1.75, 1, this.come); this.roll = 0.10 * smooth(clamp01(g)) + sin(t * 10.5) * 0.004 * this.laugh; this.apart = smooth(clamp01(g * 1.5)); }
}
