// The book: two boards and two blocks of leaves, the front cover that opens,
// and the spreads. A spread is two pages hinged at the spine, with everything
// glued to them; its pop-ups move with the angle between its pages and with
// nothing else (pieces.js), so they unfold as the spread opens and fold away as
// it shuts. A turning leaf is the old spread's right page and the new spread's
// left page, back to back: as it goes over, the old spread closes and the new
// one opens. The reader takes hold of it (or of the cover) and drags it over;
// let go, it falls the way it leans (grab, drag, release).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { paintPaper, clothCanvas, edgesCanvas, paperNormalCanvas, clothNormalCanvas, titleMask } from './paper.js';
import { ease, clamp, lerp } from './stage.js';
import { BOOK_CLOTH } from './cover-art.js';

export const PW = 1.25, PD = 1.0;          // one page: width (x) and depth (z)
export const BOARD = 0.022, BLOCK = 0.05;   // board and leaf-block thickness
export const YS = BOARD + BLOCK;           // height of the page surface
const OVER = 0.03;                         // how far the boards overhang the pages
export const TEX = { w: 1280, h: 1024 };   // page canvas size (1024 px per unit)
export const SKIN = 0.0018;                // a page's face above the middle of its leaf
const PI = Math.PI;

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

let paperNormalTex = null;
export function paperNormal() {
  if (!paperNormalTex) {
    paperNormalTex = new THREE.CanvasTexture(paperNormalCanvas());
    paperNormalTex.wrapS = paperNormalTex.wrapT = THREE.RepeatWrapping;
    paperNormalTex.anisotropy = 4;
  }
  return paperNormalTex;
}

// ---------------------------------------------------------------- a spread
export class Spread {
  constructor(book) {
    this.book = book;
    const g = this.group = new THREE.Group();
    g.position.set(0, YS, 0);
    book.group.add(g);
    // each page turns on the spine; the gutter frame sits halfway between them,
    // where a fold across the spine is symmetric (pieces.js works in it)
    this.frameL = new THREE.Group(); this.frameR = new THREE.Group(); this.gutter = new THREE.Group();
    this.surfL = new THREE.Group(); this.surfR = new THREE.Group();
    this.frameL.add(this.surfL); this.frameR.add(this.surfR);
    g.add(this.frameL, this.frameR, this.gutter);
    this.pageL = book._pageMesh('L'); this.pageL.position.x = -PW / 2; this.surfL.add(this.pageL);
    this.pageR = book._pageMesh('R'); this.pageR.position.x = PW / 2; this.surfR.add(this.pageR);
    // the leaf's edge, seen while this spread's right page is in the air
    this.edge = new THREE.Mesh(book.leafEdgeGeo, book.edgeMats);
    this.edge.position.set(PW / 2, 0, 0);
    this.edge.castShadow = true;
    this.edge.visible = false;
    this.frameR.add(this.edge);
    this.aL = 0; this.aR = 0;
    this.pieces = new Set();    // the pieces glued to it (pieces.js)
    this.backLine = null;       // where its backdrop stands: { alpha, z0 } (the director)
    this.setLift(SKIN, SKIN);
    this.setAngles(0, 0);
  }
  // the angle between the pages: PI lying open, 0 shut
  get theta() { return PI - this.aL - this.aR; }
  // how far each page is lifted, in the symmetric (gutter) frame
  get delta() { return (this.aL + this.aR) / 2; }
  // aL, aR: how far each page is lifted off the table toward the other
  setAngles(aL, aR) {
    this.aL = aL; this.aR = aR;
    this.frameL.rotation.z = -aL;
    this.frameR.rotation.z = aR;
    this.gutter.rotation.z = (aR - aL) / 2;
  }
  // how far each page's face (and everything glued flat to it) sits above its leaf
  setLift(l, r) { this.surfL.position.y = l; this.surfR.position.y = r; }
  surface(side) { return side === 'L' ? this.surfL : this.surfR; }
  // the outward normal of a page's face, in the gutter frame
  normal(side, out = new THREE.Vector3()) {
    const d = this.delta;
    return side === 'L' ? out.set(Math.sin(d), Math.cos(d), 0) : out.set(-Math.sin(d), Math.cos(d), 0);
  }
  mesh(side) { return side === 'L' ? this.pageL : this.pageR; }
  canvas(side) { return this.mesh(side).userData.canvas; }
  setPage(side, canvas) {
    const m = this.mesh(side);
    const ctx = m.userData.canvas.getContext('2d');
    ctx.clearRect(0, 0, TEX.w, TEX.h);
    ctx.drawImage(canvas, 0, 0, TEX.w, TEX.h);
    m.material.map.needsUpdate = true;
  }
  dispose() {
    this.group.parent?.remove(this.group);
    for (const m of [this.pageL, this.pageR]) {
      m.geometry.dispose();
      m.material.map.dispose();
      m.material.dispose();
      const c = m.userData.canvas; c.width = c.height = 0;
    }
    this.disposed = true;
  }
}

// ---------------------------------------------------------------- the book
export class Book {
  constructor(stage) {
    this.stage = stage;
    this.PW = PW; this.PD = PD; this.YS = YS;
    const g = this.group = new THREE.Group();
    stage.scene.add(g);

    const aniso = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
    const edges = new THREE.CanvasTexture(edgesCanvas(1024, 128, 11));
    edges.colorSpace = THREE.SRGBColorSpace;
    edges.anisotropy = aniso;
    const edgeMat = new THREE.MeshStandardMaterial({ map: edges, roughness: 0.92 });
    const edgeMatZ = edgeMat.clone();                 // the front and back faces run the other way
    edgeMatZ.map = edges.clone(); edgeMatZ.map.needsUpdate = true;
    const paperTop = new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: 0.95 });

    // book cloth: a weave you can see in a raking light
    const clothN = new THREE.CanvasTexture(clothNormalCanvas());
    clothN.wrapS = clothN.wrapT = THREE.RepeatWrapping;
    clothN.repeat.set(9, 9);
    const cloth = new THREE.CanvasTexture(clothCanvas(512, 512, BOOK_CLOTH));
    cloth.colorSpace = THREE.SRGBColorSpace;
    const boardMat = new THREE.MeshPhysicalMaterial({ map: cloth, roughness: 0.82, normalMap: clothN, normalScale: new THREE.Vector2(0.55, 0.55), sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9ca9aa) });
    this.boardMat = boardMat;

    // the front cover: Delft book cloth, lettered and stamped with gold foil
    const coverTex = new THREE.CanvasTexture(clothCanvas(1024, 820, BOOK_CLOTH, { title: true }));
    coverTex.colorSpace = THREE.SRGBColorSpace;
    coverTex.anisotropy = aniso;
    const gilt = new THREE.CanvasTexture(titleMask(1024, 820));
    for (const t of [coverTex, gilt]) { t.center.set(0.5, 0.5); t.rotation = PI; }
    const coverN = clothN.clone(); coverN.repeat.set(9, 9); coverN.needsUpdate = true;
    const coverMat = new THREE.MeshPhysicalMaterial({
      map: coverTex, metalnessMap: gilt, metalness: 1, roughness: 0.8, normalMap: coverN, normalScale: new THREE.Vector2(0.5, 0.5),
      sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9ca9aa),
    });
    // gold leaf is smooth where cloth is rough: roughness follows the gilt mask
    coverMat.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n#ifdef USE_METALNESSMAP\nroughnessFactor = mix(roughnessFactor, 0.3, texture2D(metalnessMap, vMetalnessMapUv).g);\n#endif');
    };
    this.coverTex = coverTex;
    this.refreshCover = () => {
      coverTex.image = clothCanvas(1024, 820, BOOK_CLOTH, { title: true }); coverTex.needsUpdate = true;
      gilt.image = titleMask(1024, 820); gilt.needsUpdate = true;
    };

    const boardGeo = new RoundedBoxGeometry(PW + OVER, BOARD, PD + 2 * OVER, 3, 0.006);
    const blockGeo = new THREE.BoxGeometry(PW - 0.004, BLOCK, PD);
    this._uvEdges(blockGeo);
    // materials: +x, -x, +y, -y, +z, -z
    const blockMats = [edgeMat, edgeMat, paperTop, paperTop, edgeMatZ, edgeMatZ];
    this.edgeMats = blockMats;
    this.leafEdgeGeo = new THREE.BoxGeometry(PW - 0.004, SKIN * 1.7, PD);
    this._uvEdges(this.leafEdgeGeo, 1 / 11);

    // right half: fixed
    const rb = new THREE.Mesh(boardGeo, boardMat);
    rb.position.set((PW + OVER) / 2, BOARD / 2, 0);
    const rblock = new THREE.Mesh(blockGeo, blockMats);
    rblock.position.set(PW / 2 + 0.002, BOARD + BLOCK / 2 - 0.0006, 0);
    for (const m of [rb, rblock]) { m.castShadow = m.receiveShadow = true; g.add(m); }
    this.backCover = rb;

    // left half: hinged at the spine, it goes over with the cover
    const lh = this.leftHalf = new THREE.Group();
    lh.position.set(0, YS, 0);
    g.add(lh);
    const lb = new THREE.Mesh(boardGeo, boardMat);
    lb.position.set(-(PW + OVER) / 2, -BLOCK - BOARD / 2, 0);
    const lblock = new THREE.Mesh(blockGeo, blockMats);
    lblock.position.set(-PW / 2 - 0.002, -BLOCK / 2 - 0.0006, 0);
    for (const m of [lb, lblock]) { m.castShadow = m.receiveShadow = true; lh.add(m); }
    const front = this.frontCover = new THREE.Mesh(new THREE.PlaneGeometry(PW + OVER - 0.01, PD + 2 * OVER - 0.01), coverMat);
    front.rotation.x = PI / 2;
    front.position.set(-(PW + OVER) / 2, -BLOCK - BOARD - 0.0004, 0);
    front.receiveShadow = true;
    front.userData.action = 'cover';
    lh.add(front);
    this.coverMeshes = [front, lb, lblock];

    // the spine: cloth round the back of the leaves, seen while the book is shut
    this._buildSpine(boardMat);

    // a soft shadow down the fold between the pages
    const gc = makeCanvas(128, 8);
    const gctx = gc.getContext('2d');
    const gg = gctx.createLinearGradient(0, 0, 128, 0);
    gg.addColorStop(0, 'rgba(40,28,18,0)'); gg.addColorStop(0.42, 'rgba(40,28,18,0.26)'); gg.addColorStop(0.5, 'rgba(40,28,18,0.38)');
    gg.addColorStop(0.58, 'rgba(40,28,18,0.26)'); gg.addColorStop(1, 'rgba(40,28,18,0)');
    gctx.fillStyle = gg; gctx.fillRect(0, 0, 128, 8);
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const gutter = this.gutterShade = new THREE.Mesh(new THREE.PlaneGeometry(0.1, PD), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    gutter.rotation.x = -PI / 2;
    gutter.position.set(0, YS + SKIN + 0.0004, 0);
    gutter.renderOrder = 2;
    g.add(gutter);

    this.spreads = [];
    this.current = null;        // the spread lying open (or shut inside the cover)
    this.turn = null;           // the leaf (or cover) the reader can take hold of
    this.cover = 0;             // the cover's angle: 0 shut, PI open
    this.openAmount = 0;
    this.setCover(0);
    stage.every(dt => this._tick(dt));
  }

  // The block's sides show the edges of its leaves (the texture's rows); a
  // single leaf's edge shows one of them (k: the share of the height shown).
  _uvEdges(geo, k = 1) {
    if (k === 1) return;
    // BoxGeometry faces: +x, -x, +y, -y, +z, -z, 4 vertices each; on the sides v runs up
    const uv = geo.getAttribute('uv');
    for (const f of [0, 1, 4, 5]) for (let i = 0; i < 4; i++) {
      const j = f * 4 + i;
      uv.setY(j, uv.getY(j) * k + (1 - k) / 2);
    }
    uv.needsUpdate = true;
  }

  _pageMesh(side) {
    const c = makeCanvas(TEX.w, TEX.h);
    paintPaper(c.getContext('2d'), TEX.w, TEX.h, { side });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.stage.renderer.capabilities.getMaxAnisotropy());
    const nm = paperNormal();
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, normalMap: nm, normalScale: new THREE.Vector2(0.22, 0.22) });
    const geo = new THREE.PlaneGeometry(PW, PD);
    // the paper's tooth: the normal map tiles about every 12 cm of page
    const uv2 = geo.getAttribute('uv').clone();
    for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) * PW * 2.2, uv2.getY(i) * PD * 2.2);
    geo.setAttribute('uv1', uv2);
    mat.normalMap.channel = 1;
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -PI / 2;
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.side = side;
    m.userData.canvas = c;
    m.userData.page = true;
    return m;
  }

  _buildSpine(mat) {
    const N = 10;
    const geo = new THREE.PlaneGeometry(1, PD + 2 * OVER, N, 1);
    geo.rotateX(PI / 2);        // columns run round the curve, the two rows along the spine
    this.spineGeo = geo;
    const m = this.spine = new THREE.Mesh(geo, Object.assign(mat.clone(), { side: THREE.DoubleSide }));
    m.castShadow = true;
    this.group.add(m);
  }
  // The spine runs from the back board's inner edge, round, to the front
  // board's: a curve that bulges out as the book shuts.
  _updateSpine() {
    const pos = this.spineGeo.getAttribute('position');
    const B = BLOCK + BOARD, w = -(this.cover - PI);   // w = PI shut, 0 open
    const ax = 0, ay = 0;                                // back board, inner bottom edge
    const bx = -B * Math.sin(w), by = YS - B * Math.cos(w); // front board's outer face, inner edge
    const bulge = 0.022 * Math.sin(w / 2) ** 2;
    const n = pos.count / 2;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = lerp(ax, bx, t) - bulge * 4 * t * (1 - t) * 1.6, y = lerp(ay, by, t);
      for (const j of [i, i + n]) { pos.setX(j, x); pos.setY(j, y); }
    }
    pos.needsUpdate = true;
    this.spineGeo.computeVertexNormals();
    this.spine.visible = w > 0.15;
  }

  // ---- spreads
  newSpread() { const s = new Spread(this); this.spreads.push(s); return s; }
  dropSpread(s) { this.spreads = this.spreads.filter(x => x !== s); s.dispose(); }

  // The cover's angle (0 shut, PI open). The spread inside goes with it.
  setCover(phi) {
    this.cover = phi;
    this.openAmount = phi / PI;
    this.leftHalf.rotation.z = -(PI - phi);
    const s = this.coverSpread || this.current;
    if (s) s.setAngles(PI - phi, s.aR);
    this._updateSpine();
    this.gutterShade.visible = phi > PI - 0.15;
    this.gutterShade.material.opacity = clamp((phi - (PI - 0.15)) / 0.15);
  }
  setOpen(a) { this.setCover(a * PI); }

  // Shut the book (or open it) by itself, over dur seconds.
  close(dur = 2.4) {
    const from = this.cover;
    this.coverSpread = this.current;
    return this.stage.animate(dur, t => this.setCover(lerp(from, 0, t)), ease.inOut);
  }
  open(dur = 2.2) {
    const from = this.cover;
    return this.stage.animate(dur, t => this.setCover(lerp(from, PI, t)), ease.inOut);
  }

  // ---- turning
  // Get a turn ready. to: the spread under the page that will turn (or, with
  // the book shut, under the cover). The reader can now take hold of the
  // page (or the cover) and drag it over. Resolves once it has landed.
  armTurn(to) {
    const from = this.cover < PI - 0.01 ? null : this.current;
    const kind = from ? 'page' : 'cover';
    if (from) { from.setLift(SKIN * 0.4, SKIN); to.setLift(SKIN, SKIN * 0.4); to.group.visible = false; }
    else { to.setLift(SKIN, SKIN); this.coverSpread = to; }
    const t = this.turn = { kind, from, to, phi: kind === 'cover' ? this.cover : 0, omega: 0, dragging: false, auto: false, target: 0, idle: 0, hist: [], landed: false, started: false, nudges: 0 };
    this._applyTurn();
    return new Promise(res => (t.resolve = res));
  }
  _applyTurn() {
    const t = this.turn, phi = t.phi;
    if (t.kind === 'page') {
      t.from.setAngles(0, phi);
      t.to.setAngles(PI - phi, 0);
      t.from.edge.visible = phi > 0.003 && phi < PI - 0.003;
      t.to.group.visible = phi > 1e-4;
    } else this.setCover(phi);
  }
  _tick(dt) {
    const t = this.turn;
    if (!t || t.landed || dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) this._step(t, h);
    this._applyTurn();
    if (!t.started && t.phi > 0.4) { t.started = true; this.onTurnStart?.(t); }
    // a breath of air lifts an untouched page now and then: it can be turned
    if (!t.dragging && !t.auto && t.phi <= 0.0001 && Math.abs(t.omega) < 0.01) {
      t.idle += dt;
      if (t.idle > (t.nudges ? 4.2 : 1.6)) { t.idle = 0; t.nudges++; this.nudge(); }
    } else t.idle = 0;
    if (!t.dragging && !t.auto && t.phi >= PI - 1e-4 && Math.abs(t.omega) < 0.06) this._land(t);
  }
  _step(t, h) {
    if (t.dragging || t.auto) {
      // held: the leaf follows the hand, a little behind it (paper has weight)
      const k = 340, c = 31;
      t.omega += (k * (t.target - t.phi) - c * t.omega) * h;
    } else {
      // let go: a stiff leaf falls the way it leans, slowed by the air under it
      const G = t.kind === 'cover' ? 15 : 12.5;
      t.omega += (-G * Math.cos(t.phi) - 1.4 * t.omega) * h;
    }
    t.phi += t.omega * h;
    if (t.phi >= PI) {
      if (t.omega > 0.6 && !t.dragging) { this._thud(t, t.omega); t.omega *= -0.14; }
      else t.omega = Math.min(0, t.omega);
      t.phi = PI;
    } else if (t.phi <= 0) {
      if (t.omega < -0.6 && !t.dragging) { this._thud(t, -t.omega * 0.5); t.omega *= -0.12; }
      else t.omega = Math.max(0, t.omega);
      t.phi = 0;
    }
  }
  _thud(t, v) { if (v > 1.2) this.stage.sfx?.pageLand?.(clamp(v / 6, 0.15, 1), t.kind === 'cover'); }
  _land(t) {
    t.landed = true;
    t.phi = PI; t.omega = 0;
    this._applyTurn();
    if (t.kind === 'page') t.from.edge.visible = false;
    t.to.setLift(SKIN, SKIN);
    this.current = t.to;
    this.coverSpread = null;
    this.turn = null;
    t.resolve?.(t);
  }
  // A small lift and let go, as if a draught got under the page: it can be turned.
  nudge(k = 1) {
    const t = this.turn;
    if (!t || t.dragging || t.auto) return;
    if (t.phi < 0.05) { t.omega = (t.kind === 'cover' ? 1.05 : 1.2) * k; this.stage.sfx?.fold?.(); }
  }

  // ---- taking hold
  // Is this mesh part of what can be turned right now?
  turnable(obj) {
    const t = this.turn;
    if (!t) return false;
    if (t.kind === 'cover') {
      for (let o = obj; o; o = o.parent) if (o === this.leftHalf || o === this.spine) return true;
      return false;
    }
    for (let o = obj; o; o = o.parent) if (o === t.from.frameR || o === t.to.frameL) return true;
    return false;
  }
  // The reader takes hold of the turning leaf at a world point on it.
  grab(point) {
    const t = this.turn;
    if (!t) return false;
    const r = Math.hypot(point.x, point.y - YS);
    const max = PW + (t.kind === 'cover' ? OVER : 0);
    t.grab = { r: clamp(r, 0.25, max), z: clamp(point.z, -PD / 2, PD / 2) };
    t.dragging = true; t.auto = false;
    t.target = t.phi; t.hist = [];
    this.stage.sfx?.fold?.();
    return true;
  }
  drag(fx, fy) {
    const t = this.turn;
    if (!t?.dragging) return;
    t.target = this._angleAt(fx, fy, t);
    const now = performance.now();
    t.hist.push([now, t.target]);
    while (t.hist.length > 2 && now - t.hist[0][0] > 110) t.hist.shift();
    if (!t.whooshed && t.target > PI * 0.5) { t.whooshed = true; this.stage.sfx?.flip?.(); }
  }
  release() {
    const t = this.turn;
    if (!t?.dragging) return;
    t.dragging = false;
    // a flick carries on: the leaf keeps the speed the hand had
    const h = t.hist;
    if (h.length >= 2) {
      const [t0, a0] = h[0], [t1, a1] = h[h.length - 1];
      const v = (a1 - a0) / Math.max(0.016, (t1 - t0) / 1000);
      if (Math.abs(v) > Math.abs(t.omega)) t.omega = lerp(t.omega, clamp(v, -14, 14), 0.7);
    }
  }
  // Turn it over for the reader (the keyboard, and tests): a hand takes the
  // edge and carries it over, then lets it fall.
  async autoTurn(dur = 1.15) {
    const t = this.turn;
    if (!t || t.dragging || t.auto) return;
    t.auto = true;
    t.grab ||= { r: PW * 0.9, z: PD * 0.25 };
    this.stage.sfx?.fold?.();
    const from = t.phi;
    let flipped = false;
    await this.stage.animate(dur, k => {
      t.target = lerp(from, PI * 0.93, k);
      if (!flipped && t.target > PI / 2) { flipped = true; this.stage.sfx?.flip?.(); }
    }, ease.inOut);
    t.auto = false;
  }
  // The angle that puts the held point nearest the pointer (frame pixels).
  _angleAt(fx, fy, t) {
    const v = this._v || (this._v = new THREE.Vector3());
    const cam = this.stage.camera, W = this.stage.width, H = this.stage.height;
    const dist = phi => {
      this._leafPoint(t, phi, v).project(cam);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      return (x - fx) ** 2 + (y - fy) ** 2;
    };
    let best = 0, bd = Infinity;
    const N = 48;
    for (let i = 0; i <= N; i++) { const a = i / N * PI, d = dist(a); if (d < bd) { bd = d; best = a; } }
    let step = PI / N;
    for (let k = 0; k < 6; k++) {
      step /= 2;
      for (const a of [best - step, best + step]) { if (a < 0 || a > PI) continue; const d = dist(a); if (d < bd) { bd = d; best = a; } }
    }
    return best;
  }
  _leafPoint(t, phi, v) {
    const r = t.grab.r, z = t.grab.z;
    if (t.kind === 'page') return v.set(r * Math.cos(phi), YS + r * Math.sin(phi), z);
    const B = BLOCK + BOARD;   // the cover's outer face, B above the hinge when shut
    return v.set(r * Math.cos(phi) - B * Math.sin(phi), YS + r * Math.sin(phi) + B * Math.cos(phi), z);
  }
}
