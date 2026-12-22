// Several plain geometries (indexed or not) as one
import * as THREE from 'three';
export function mergeAll(list) {
  const G = list.filter(Boolean), nv = G.reduce((a, g) => a + g.attributes.position.count, 0), idx = [], P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = new Float32Array(nv * 2); let o = 0;
  for (const g of G) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < n; i++) idx.push(i + o); o += n; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.setAttribute('uv', new THREE.BufferAttribute(T, 2)); m.setIndex(nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); return m;
}
