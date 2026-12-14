// The book: two boards, two page blocks, the page surfaces, the cover that
// opens, and a leaf that curls over when you turn the page.
import * as THREE from 'three';
import { paintPaper, clothCanvas, edgesCanvas } from './paper.js';
import { ease, clamp, lerp } from './stage.js';

export const PW = 1.25, PD = 1.0;          // one page: width (x) and depth (z)
export const BOARD = 0.022, BLOCK = 0.05;   // board and page-block thickness
export const YS = BOARD + BLOCK;           // height of the page surface
const OVER = 0.03;                         // how far the boards overhang the pages
export const TEX = { w: 1280, h: 1024 };   // page canvas size (1024 px per unit)
const NX = 40, NZ = 2;                     // leaf segments

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Page canvas coordinates of a world point on the page plane.
// side 'L' covers x in [-PW, 0], 'R' covers x in [0, PW]. Top of the canvas is the far edge.
export function pageXY(side, x, z) {
  const x0 = side === 'L' ? -PW : 0;
  return [(x - x0) / PW * TEX.w, (z + PD / 2) / PD * TEX.h];
}

export class Book {
  constructor(stage) {
    this.stage = stage;
    this.PW = PW; this.PD = PD; this.YS = YS;
    const g = this.group = new THREE.Group();
    stage.scene.add(g);

    const edges = new THREE.CanvasTexture(edgesCanvas(512, 128));
    edges.colorSpace = THREE.SRGBColorSpace;
    const edgeMat = new THREE.MeshStandardMaterial({ map: edges, roughness: 0.95 });
    const paperTop = new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: 0.95 });

    const CLOTH = '#86302A';   // red book cloth
    const cloth = new THREE.CanvasTexture(clothCanvas(512, 512, CLOTH));
    cloth.colorSpace = THREE.SRGBColorSpace;
    const boardMat = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.78 });
    const coverTex = new THREE.CanvasTexture(clothCanvas(1024, 820, CLOTH, { title: true }));
    this.refreshCover = () => { coverTex.image = clothCanvas(1024, 820, CLOTH, { title: true }); coverTex.needsUpdate = true; };
    coverTex.colorSpace = THREE.SRGBColorSpace;
    coverTex.anisotropy = 8;
    coverTex.center.set(0.5, 0.5);
    coverTex.rotation = Math.PI;
    this.coverTex = coverTex;
    const endpaper = this._endpaperMat();

    const boardGeo = new THREE.BoxGeometry(PW + OVER, BOARD, PD + 2 * OVER);
    const blockGeo = new THREE.BoxGeometry(PW - 0.004, BLOCK, PD);
    // materials: +x, -x, +y, -y, +z, -z
    const blockMats = [edgeMat, edgeMat, paperTop, paperTop, edgeMat, edgeMat];

    // right half: fixed
    const rb = new THREE.Mesh(boardGeo, boardMat);
    rb.position.set((PW + OVER) / 2, BOARD / 2, 0);
    const rblock = new THREE.Mesh(blockGeo, blockMats);
    rblock.position.set(PW / 2 + 0.002, BOARD + BLOCK / 2 - 0.0006, 0);
    for (const m of [rb, rblock]) { m.castShadow = m.receiveShadow = true; g.add(m); }
    this.backCover = rb;

    // left half: hinged at the spine, rotates over to close the book
    const lh = this.leftHalf = new THREE.Group();
    lh.position.set(0, YS, 0);
    g.add(lh);
    const lb = new THREE.Mesh(boardGeo, boardMat);
    lb.position.set(-(PW + OVER) / 2, -BLOCK - BOARD / 2, 0);
    const lblock = new THREE.Mesh(blockGeo, blockMats);
    lblock.position.set(-PW / 2 - 0.002, -BLOCK / 2 - 0.0006, 0);
    for (const m of [lb, lblock]) { m.castShadow = m.receiveShadow = true; lh.add(m); }
    // the front cover's outside, with the title
    const front = this.frontCover = new THREE.Mesh(new THREE.PlaneGeometry(PW + OVER, PD + 2 * OVER), new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.8 }));
    front.rotation.x = Math.PI / 2;
    front.position.set(-(PW + OVER) / 2, -BLOCK - BOARD - 0.0006, 0);
    front.userData.action = 'cover';
    lh.add(front);
    // the spine, a soft curve under the gutter

    // the page surfaces
    this.pageL = this._pageMesh('L');
    this.pageL.position.set(-PW / 2, 0, 0);
    lh.add(this.pageL);
    this.pageR = this._pageMesh('R');
    this.pageR.position.set(PW / 2, YS, 0);
    g.add(this.pageR);
    this.endpaper = endpaper;

    // a soft shadow down the fold between the pages
    const gc = makeCanvas(128, 8);
    const gctx = gc.getContext('2d');
    const gg = gctx.createLinearGradient(0, 0, 128, 0);
    gg.addColorStop(0, 'rgba(40,28,18,0)'); gg.addColorStop(0.42, 'rgba(40,28,18,0.30)'); gg.addColorStop(0.5, 'rgba(40,28,18,0.42)');
    gg.addColorStop(0.58, 'rgba(40,28,18,0.30)'); gg.addColorStop(1, 'rgba(40,28,18,0)');
    gctx.fillStyle = gg; gctx.fillRect(0, 0, 128, 8);
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const gutter = this.gutter = new THREE.Mesh(new THREE.PlaneGeometry(0.11, PD), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    gutter.rotation.x = -Math.PI / 2;
    gutter.position.set(0, YS + 0.0006, 0);
    gutter.renderOrder = 2;
    g.add(gutter);

    // pop-ups live here; pieces on the left page go in leftPop so they close with the cover
    this.popups = new THREE.Group();
    g.add(this.popups);

    this._buildLeaf();
    this._buildCorner();
    this.openAmount = 0;
    this.setOpen(0);
    this.coverHover = 0;
  }

  _endpaperMat() {
    const c = makeCanvas(512, 410);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9FB4C4';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#F3E6C8';
    for (let y = 0; y < c.height + 40; y += 36) for (let x = (y / 36) % 2 ? 18 : 0; x < c.width + 40; x += 36) {
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _pageMesh(side) {
    const c = makeCanvas(TEX.w, TEX.h);
    paintPaper(c.getContext('2d'), TEX.w, TEX.h, { side });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    m.userData.side = side;
    m.userData.canvas = c;
    return m;
  }

  // Replace a page's picture with a canvas (TEX sized).
  setPage(side, canvas) {
    const m = side === 'L' ? this.pageL : this.pageR;
    const ctx = m.userData.canvas.getContext('2d');
    ctx.clearRect(0, 0, TEX.w, TEX.h);
    ctx.drawImage(canvas, 0, 0, TEX.w, TEX.h);
    m.material.map.needsUpdate = true;
  }
  pageCanvas(side) { return (side === 'L' ? this.pageL : this.pageR).userData.canvas; }

  // ---- opening and closing
  setOpen(a) {
    this.openAmount = a;
    if (this.gutter) this.gutter.visible = a > 0.97;
    this.leftHalf.rotation.z = -Math.PI * (1 - a) + (1 - a) * this.coverHoverAngle();
  }
  coverHoverAngle() { return ((this.coverHover || 0) + (this.coverNudge || 0)) * 0.09; }
  open(dur = 2.2) {
    const from = this.openAmount;
    this.stage.sfx?.creakSoft?.();
    return this.stage.animate(dur, t => this.setOpen(lerp(from, 1, t)), ease.inOut);
  }
  close(dur = 2.4) {
    const from = this.openAmount;
    return this.stage.animate(dur, t => this.setOpen(lerp(from, 0, t)), ease.inOut);
  }

  // ---- the turning leaf
  _buildLeaf() {
    const verts = (NX + 1) * (NZ + 1);
    const pos = new THREE.BufferAttribute(new Float32Array(verts * 3), 3);
    const uvF = new Float32Array(verts * 2), uvB = new Float32Array(verts * 2);
    const idx = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
      const k = i * (NZ + 1) + j;
      const u = i / NX, v = 1 - j / NZ;
      uvF[k * 2] = u; uvF[k * 2 + 1] = v;
      uvB[k * 2] = 1 - u; uvB[k * 2 + 1] = v;
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const a = i * (NZ + 1) + j, b = a + 1, c = a + (NZ + 1), d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const gF = new THREE.BufferGeometry(), gB = new THREE.BufferGeometry();
    gF.setAttribute('position', pos); gB.setAttribute('position', pos);
    gF.setAttribute('uv', new THREE.BufferAttribute(uvF, 2));
    gB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2));
    gF.setIndex(idx); gB.setIndex(idx);
    this.leafPos = pos;
    this.leafGeo = [gF, gB];
    const mk = side => {
      const c = makeCanvas(TEX.w, TEX.h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return { c, t, m: new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side }) };
    };
    this.leafF = mk(THREE.FrontSide);
    this.leafB = mk(THREE.BackSide);
    const leaf = this.leaf = new THREE.Group();
    const mf = new THREE.Mesh(gF, this.leafF.m), mb = new THREE.Mesh(gB, this.leafB.m);
    for (const m of [mf, mb]) { m.castShadow = true; m.receiveShadow = true; leaf.add(m); }
    leaf.visible = false;
    this.group.add(leaf);
    this._bendLeaf(0);
  }

  _bendLeaf(t, dir = 1) {
    // dir 1: right to left (forward). -1: left to right (back).
    const theta = dir > 0 ? Math.PI * t : Math.PI * (1 - t);
    const bend = Math.sin(Math.PI * t) * 0.8 * dir;
    const p = this.leafPos.array;
    const ds = PW / NX;
    let x = 0, y = 0;
    const lift = 0.0025 + Math.sin(Math.PI * t) * 0.004;
    for (let i = 0; i <= NX; i++) {
      for (let j = 0; j <= NZ; j++) {
        const k = (i * (NZ + 1) + j) * 3;
        p[k] = x; p[k + 1] = YS + y + lift; p[k + 2] = -PD / 2 + j * PD / NZ;
      }
      const s = (i + 0.5) * ds / PW;
      const phi = theta - bend * Math.pow(s, 1.3);
      x += Math.cos(phi) * ds; y += Math.sin(phi) * ds;
    }
    this.leafPos.needsUpdate = true;
    this.leafGeo[0].computeVertexNormals();
    this.leafGeo[0].computeBoundingSphere();
    this.leafGeo[1].setAttribute('normal', this.leafGeo[0].getAttribute('normal'));
    this.leafGeo[1].boundingSphere = this.leafGeo[0].boundingSphere;
  }

  // Turn a page. front: canvas for the side now on the right (it lifts away);
  // back: canvas for the side that lands on the left.
  // onCover: called when the leaf hides the right page (swap in the next right page);
  // onLand: called when it lands (swap in the next left page).
  async turn({ front, back, dur = 1.5, dir = 1, onCover, onLand }) {
    const draw = (L, c) => { const ctx = L.c.getContext('2d'); ctx.clearRect(0, 0, TEX.w, TEX.h); ctx.drawImage(c, 0, 0, TEX.w, TEX.h); L.t.needsUpdate = true; };
    draw(this.leafF, front);
    draw(this.leafB, back);
    this._bendLeaf(0, dir);
    this.leaf.visible = true;
    this.hideCorner();
    onCover?.();
    this.stage.sfx?.flip();
    await this.stage.animate(dur, t => this._bendLeaf(t, dir), ease.inOut);
    onLand?.();
    this.leaf.visible = false;
  }

  // ---- the dog-ear: the page corner lifts when the page is done
  _buildCorner() {
    const s = 0.2;
    const geo = new THREE.BufferGeometry();
    // a triangle at the front-right corner of the right page, hinged on its diagonal
    // local coords: hinge axis along x, triangle pointing toward -z... we build in place and rotate about the diagonal
    const a = new THREE.Vector3(PW - s, 0, PD / 2), b = new THREE.Vector3(PW, 0, PD / 2 - s), c = new THREE.Vector3(PW, 0, PD / 2);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const verts = [a, b, c].map(v => v.clone().sub(mid));
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts.flatMap(v => [v.x, v.y, v.z]), 3));
    const uv = [a, b, c].map(v => [v.x / PW, 1 - (v.z + PD / 2) / PD]);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
    geo.setIndex([0, 2, 1]);
    geo.computeVertexNormals();
    const pivot = this.corner = new THREE.Group();
    pivot.position.set(mid.x, YS + 0.0015, mid.z);
    const axis = a.clone().sub(b).normalize();   // positive angles lift the corner
    pivot.userData.axis = axis;
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.pageR.material.map, roughness: 0.9, side: THREE.FrontSide }));
    const backC = makeCanvas(64, 64);
    const bctx = backC.getContext('2d');
    const gr = bctx.createLinearGradient(0, 0, 64, 64);
    gr.addColorStop(0, '#efe6d2'); gr.addColorStop(1, '#d8ccb2');
    bctx.fillStyle = gr; bctx.fillRect(0, 0, 64, 64);
    const bt = new THREE.CanvasTexture(backC); bt.colorSpace = THREE.SRGBColorSpace;
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9, side: THREE.BackSide }));
    for (const m of [front, back]) { m.castShadow = true; m.userData.action = 'turn'; pivot.add(m); }
    pivot.visible = false;
    this.group.add(pivot);
    this.cornerLift = 0;
    this.stage.every((dt, time) => {
      if (!pivot.visible) return;
      // it bobs, lifts further under a mouse, and gives a little flick now and then as a hint
      this.cornerKick = Math.max(0, (this.cornerKick || 0) - dt * 1.6);
      const target = (this.cornerHover ? 0.95 : 0.55 + Math.sin(time * 2.4) * 0.12) + Math.sin(Math.min(1, this.cornerKick) * Math.PI) * 0.45;
      this.cornerLift += (target - this.cornerLift) * Math.min(1, dt * 8);
      pivot.quaternion.setFromAxisAngle(axis, this.cornerLift * this.cornerShow);
    });
  }
  showCorner() {
    this.corner.visible = true;
    this.cornerShow = 0;
    this.stage.sfx?.fold();
    return this.stage.animate(0.6, t => { this.cornerShow = t; }, ease.back);
  }
  hideCorner() { this.corner.visible = false; this.cornerHover = false; }
  nudgeCorner() { this.cornerKick = 1; }
}
