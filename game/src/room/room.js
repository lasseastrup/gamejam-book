// The real room: a table by the window. The things standing on it change as
// the years go by, only while nobody is looking. What they leave on the wood stays.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { solid } from '../core/material.js';
import { SOLID, CASTS } from '../core/gfx.js';
import { outline } from '../paper/figure.js';
import * as T from './things.js';
import { nr } from '../play/pages.js';

const TL = new THREE.TextureLoader();
export const tex = (url, srgb = true, rep = true) => { const t = TL.load(url); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export const real = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.layers.mask = (1 << SOLID) | (cast ? 1 << CASTS : 0); return m; };

// a thing, put down somewhere: x, z, which way it is turned, how far off the wood
const on = (g, x, z, a = 0, y = 0) => { const h = new THREE.Group(); h.add(g); h.position.set(x, y, z); h.rotation.y = a; return h; };
// photographs of what the book has told so far
const shot = (list, sky) => { const f = (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); sky.forEach((c, i) => g.addColorStop(i / (sky.length - 1), c)); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, w, h); }; const p = g => { Promise.all(list.map(([id]) => new Promise(r => { const i = new Image(); i.onload = () => outline(id, 1).then(o => r([i, o])).catch(() => r(null)); i.onerror = () => r(null); i.src = `assets/figures/${id}.webp`; }))).then(I => g.redraw((x, w, h) => { f(x, w, h); I.forEach((im, i) => { if (!im) return; const [, k, cx, cy, a = 0] = list[i], [pic, o] = im, H = h * k, W = H * pic.width / pic.height; x.save(); x.translate(cx * w, cy * h); x.rotate(a); x.beginPath(); o.forEach(([u, v], j) => x[j ? 'lineTo' : 'moveTo'](u * H, H / 2 - v * H)); x.closePath(); x.clip(); x.drawImage(pic, -W / 2, -H / 2, W, H); x.restore(); }); })); return g; }; return [f, p]; };
const photo = (list, sky) => { const [f, p] = shot(list, sky); return p(T.photo(f)); }, framed = (list, sky) => { const [f, p] = shot(list, sky); return p(T.frame(f)); };

// by act (to: its last page): what stands on the left of the book, and what on the right
const SETS = [
  { to: 'p3', L: () => [on(T.drawing(), -2.02, -0.42, 0.42), on(T.crayons(), -1.86, -0.40, 0.2, 0.004)], R: () => [on(T.milk(), 1.72, -0.72)] },
  { to: 'p6', L: () => [on(T.headphones(), -1.98, -0.38, 0.62)], R: () => [on(T.can(), 1.90, -0.72, 0.9), on(photo([['teen-bomb', 0.62, 0.56, 0.44, -0.2]], ['#f3b27a', '#f7d9a6', '#7fb9bd', '#3f8f9b']), 1.74, -0.22, -0.35), on(photo([['friend-1', 0.80, 0.30, 0.60], ['friend-2', 0.80, 0.70, 0.62]], ['#f2a06a', '#f6cf9a', '#5aa3a8']), 2.02, -0.42, 0.28, 0.0045)] },
  { to: 'p8', L: () => [on(T.bottle(), -1.70, -0.80), on(T.dummy(), -1.66, -0.30, 0.7)], R: () => [on(T.mug(0x51606b), 1.70, -0.78, 0.5), on(T.mug(0xd8cdb8, { fill: 0.30, h: 0.37 }), 2.02, -0.42, 2.6)] },
  { to: 'p10', L: () => [on(T.drawing('#f07c22', '#d9382c', 2), -2.02, -0.42, 0.30), on(T.crayons([[-0.06, 0.10, 0.9, 4, 0.55], [0.24, -0.06, -0.2, 0, 0.42], [-0.30, 0.22, 2.2, 3, 0.7]]), -1.90, -0.40, 0, 0.004)], R: () => [on(T.mug(0x51606b), 1.72, -0.74, 0.5)] },
  { to: 'p11', L: () => [on(T.letters(), -1.90, -0.42, 0.5), on(T.glasses(), -1.86, -0.24, 0.62, 0.016)], R: () => [on(T.mug(0x7c3a30), 1.70, -0.78, 0.9)] },
  { to: 'p12', L: () => [on(T.letters(), -1.90, -0.42, 0.5)], R: () => [on(T.mug(0x7c3a30, { fill: 0.25 }), 1.70, -0.78, 0.9), on(T.tapeRoll(), 1.72, -0.26, 0.4)] },
  { to: 'p14', L: () => [on(T.daisy(), -1.72, -0.80, 0.4), on(T.pills(), -1.98, -0.40, 0.8)], R: () => [on(T.teacup(), 1.80, -0.52, -0.5), on(framed([['dance', 0.80, 0.5, 0.56]], ['#3a2b4a', '#8a4a5e', '#e8a66a']), 1.98, -1.12, -0.42)] },
  { to: 'again', L: () => [on(T.drawing('#4a90d0', '#d9382c', 3), -2.02, -0.42, 0.42), on(T.crayons([[-0.10, 0.20, 0.5, 3, 0.95], [0.22, 0.05, -0.35, 0, 0.9], [0.02, -0.14, 1.9, 1, 1.0], [-0.32, -0.02, -1.05, 4, 0.96]]), -1.86, -0.40, 0.2, 0.004)], R: () => [on(T.milk(), 1.72, -0.72), on(framed([['dance', 0.80, 0.5, 0.56]], ['#3a2b4a', '#8a4a5e', '#e8a66a']), 1.98, -1.12, -0.42)] },
];
const age = i => i < 0 ? 0 : SETS.findIndex(s => i <= nr(s.to));

export class Room {
  constructor(gfx) {
    this.gfx = gfx; this.g = new THREE.Group(); gfx.scene.add(this.g);
    const wood = solid({ map: tex('assets/tex2/table.jpg'), nmap: tex('assets/tex2/table_n.jpg', false), rmap: tex('assets/tex2/table_r.jpg', false), color: 0xb9a591, rough: 0.8, nk: 0.6, uv: [1, 1, 0, 0] });
    // four boards, with a hair of a gap
    const W = 9, B = 1.35, n = 4;
    for (let i = 0; i < n; i++) {
      const g = new RoundedBoxGeometry(W, 0.16, B - 0.006, 2, 0.012), p = g.attributes.position, uv = g.attributes.uv, k = i * 0.37;
      for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / 3.1 + k * 1.7, (p.getZ(j) + (Math.abs(g.attributes.normal.getZ(j)) > 0.6 ? p.getY(j) : 0)) / 3.1 + k);
      const m = real(g, wood, false); m.position.set(0.2, -0.08, 2.3 - B / 2 - i * B); this.g.add(m);
    }
    this.sides = { L: null, R: null }; this.is = { L: -1, R: -1 }; this.want = 0; this.marks = new Map(); this.fr = new THREE.Frustum(); this.mx = new THREE.Matrix4(); this.sph = { L: new THREE.Sphere(new THREE.Vector3(-1.95, 0.2, -0.5), 0.62), R: new THREE.Sphere(new THREE.Vector3(1.90, 0.3, -0.65), 0.66) };
  }
  // i: the spread that lies open. now: don't wait until nobody looks
  year(i, now = false) { this.want = Math.max(0, age(i)); this.i = i; if (now) for (const s of ['L', 'R']) this.set(s); }
  set(s) {
    if (this.is[s] === this.want) return; const old = this.sides[s]; if (old) { this.g.remove(old); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const k of ['uMap']) o.material.uniforms[k]?.value?.isCanvasTexture && o.material.uniforms[k].value.dispose(); o.material.dispose(); } }); }
    const g = new THREE.Group(); g.add(...SETS[this.want][s]()); this.sides[s] = g; this.g.add(g); this.is[s] = this.want; this.keep();
  }
  // the wood remembers: a line of red wax that missed the paper, and every cup
  keep() {
    const M = [[0, 'wax', () => on(T.waxMark('#d9382c', 1), -1.60, -0.02, 0.5)], [2, 'ring1', () => on(T.ringMark(1, 0.75), 1.62, -0.44, 0.3)], [3, 'ring2', () => on(T.ringMark(2, 0.6), 1.86, -0.62, 1.4)], [3, 'wax2', () => on(T.waxMark('#f07c22', 2), -1.58, 0.30, -0.4)], [5, 'ring3', () => on(T.ringMark(3, 0.7), 1.58, -0.70, 2.4)], [6, 'ring4', () => on(T.ringMark(4, 0.5), 2.06, -0.28, 0.9)], [7, 'wax3', () => on(T.waxMark('#4a90d0', 3), -1.66, 0.14, 0.9)]], n = Math.max(this.is.L, this.is.R);
    for (const [from, id, f] of M) { const has = this.marks.get(id); if (n >= from && !has) { const g = f(); this.marks.set(id, g); this.g.add(g); } else if (n < from && has) { this.g.remove(has); has.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.uniforms.uMap.value.dispose(); o.material.dispose(); } }); this.marks.delete(id); } }
  }
  get old() { return this.is.L !== this.want || this.is.R !== this.want; }
  tick() {
    if (!this.old) return; const c = this.gfx.cam, L = this.gfx.look, shut = (L.lid ?? 0) > 0.97 || (L.fade ?? 0) > 0.97; this.fr.setFromProjectionMatrix(this.mx.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    for (const s of ['L', 'R']) if (this.is[s] !== this.want && (this.is[s] < 0 || shut || !this.fr.intersectsSphere(this.sph[s]))) this.set(s);
  }
}
