// The real room: a table by the window. The things standing on it change as
// the years go by, only while nobody is looking.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { solid } from '../core/material.js';
import { SOLID, CASTS } from '../core/gfx.js';

const TL = new THREE.TextureLoader();
export const tex = (url, srgb = true, rep = true) => { const t = TL.load(url); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export const real = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.layers.mask = (1 << SOLID) | (cast ? 1 << CASTS : 0); return m; };

export class Room {
  constructor(gfx) {
    this.g = new THREE.Group(); gfx.scene.add(this.g);
    const wood = solid({ map: tex('assets/tex2/table.jpg'), nmap: tex('assets/tex2/table_n.jpg', false), rmap: tex('assets/tex2/table_r.jpg', false), color: 0xb9a591, rough: 0.8, nk: 0.6, uv: [1, 1, 0, 0] });
    // four boards, with a hair of a gap
    const W = 9, B = 1.35, n = 4;
    for (let i = 0; i < n; i++) {
      const g = new RoundedBoxGeometry(W, 0.16, B - 0.006, 2, 0.012), p = g.attributes.position, uv = g.attributes.uv, k = i * 0.37;
      for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / 3.1 + k * 1.7, (p.getZ(j) + (Math.abs(g.attributes.normal.getZ(j)) > 0.6 ? p.getY(j) : 0)) / 3.1 + k);
      const m = real(g, wood, false); m.position.set(0.2, -0.08, 2.3 - B / 2 - i * B); this.g.add(m);
    }
  }
}
