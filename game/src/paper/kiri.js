// Cut from one sheet. A leaf that stands, a leaf that lies, and between them
// everything that was cut out of both: layers that stay parallel to the one and
// strips that stay parallel to the other. That's all a fold like this can do,
// so the whole thing is one slanting of space: shut it's flat, half open it's a
// room, and open all the way it's flat again.
// Build in the group as if it stood: x right, y up along the standing leaf, z
// out along the lying one.
import * as THREE from 'three';
const { sin, cos, PI } = Math;
export class Kiri {
  constructor() { this.g = new THREE.Group(); this.g.name = 'kiri'; this.g.matrixAutoUpdate = false; this.o = new THREE.Vector3(); this.set(PI / 2, 0); }
  // A: angle of the standing leaf, B: of the lying one. 0 lies towards the reader, PI/2 stands, PI lies away
  set(A, B, y = this.o.y, z = this.o.z) {
    this.A = A; this.B = B; this.o.set(0, y, z); const e = 0.045 * (1 - Math.max(0, sin(A - B)));   // paper on paper has some thickness
    this.g.matrix.set(1, 0, 0, 0, 0, sin(A), sin(B) - cos(A) * e, y, 0, cos(A), cos(B) + sin(A) * e, z, 0, 0, 0, 1); this.g.matrixWorldNeedsUpdate = true;
  }
}
