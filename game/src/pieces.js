// Pop-up pieces: cut-out cards glued to a spread. Most stand on V-folds and
// unfold as its pages open (and fold away as they shut); some lie flat on a
// page (tabs, flaps, wheels). They wobble when poked and glow, with a soft gold
// halo round the cut-out, while the page is waiting for them.
import * as THREE from 'three';
import { cutout } from './art/kit.js';
import { artKey, paintedArt, paintedFile, HARVEST, harvestArt } from './art/painted.js';
import { ease, clamp } from './stage.js';
import { paperNormal, SKIN, PW, PD } from './book.js';

const PX_PER_UNIT = 1100;   // texture pixels per world unit
const MAX_PX = 1024;

export async function rasterize(svg, w, h) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c;
}

// The die-cut border round every card, in world units (smaller on tiny cards),
// and the darker cut edge just outside it.
const BORDER = 0.017, CUT_EDGE = 0.0028;

// A seamless tile of gouache: soft blotches at two sizes and a fine grain,
// grey around 128 so it can be laid on with soft-light.
let grainTile = null;
function grain() {
  if (grainTile) return grainTile;
  const S = 256;
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const grid = (g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = rnd() * 2 - 1; return a; };
  const sample = (a, g, x, y) => {
    const fx = x * g / S, fy = y * g / S, i = Math.floor(fx), j = Math.floor(fy);
    const u = fx - i, v = fy - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    const at = (ii, jj) => a[((jj % g + g) % g) * g + ((ii % g + g) % g)];
    return (at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv;
  };
  const g1 = grid(8), g2 = grid(32);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = 128 + 26 * sample(g1, 8, x, y) + 14 * sample(g2, 32, x, y) + (rnd() - 0.5) * 22;
    const k = (y * S + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, v));
    img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}
// Two scratch canvases, reused by every card (fewer canvases alive at once is
// kinder to phones, which cap the memory all canvases can use together).
const scratch = [];
function scratchOf(i, w, h) {
  const c = scratch[i] || (scratch[i] = document.createElement('canvas'));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const ctx = c.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);
  return c;
}
// Let go of a canvas's pixels now, rather than whenever it is collected.
function release(c) { if (c && c.width !== undefined && !scratch.includes(c)) { c.width = 0; c.height = 0; } }

// Lay the shape on src, grown by r pixels and filled with one colour, onto
// ctx: the die-cut border, made by stamping the shape round two rings.
function grownShape(ctx, src, r, color) {
  const w = src.width, h = src.height;
  const t = scratchOf(3, w, h), tc = t.getContext('2d');
  for (const rr of r > 3 ? [r, r * 0.5] : [r]) {
    const n = Math.min(48, Math.max(12, Math.ceil(rr * 2.2)));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; tc.drawImage(src, Math.cos(a) * rr, Math.sin(a) * rr); }
  }
  tc.drawImage(src, 0, 0);
  tc.globalCompositeOperation = 'source-in';
  tc.fillStyle = color;
  tc.fillRect(0, 0, w, h);
  tc.globalCompositeOperation = 'source-over';
  ctx.drawImage(t, 0, 0);
}

// A painted picture cut out like a drawn one: the picture fills the art box,
// with the same cream border and cut edge round it (or, for the back, the
// same silhouette in plain card). Mirrors cutout() in art/kit.js.
function cutImage(img, box, vb, pw, ph, co, back) {
  const c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  const ctx = c.getContext('2d');
  const sx = pw / vb[2];
  const art = scratchOf(2, pw, ph);
  art.getContext('2d').drawImage(img, (box[0] - vb[0]) * sx, (box[1] - vb[1]) * (ph / vb[3]), box[2] * sx, box[3] * (ph / vb[3]));
  const m = co.margin ?? 3.2, ew = co.edgeW ?? 0.7;
  if (back) { grownShape(ctx, art, (m + ew) * sx, co.backColor || '#DCCFB8'); return c; }
  if (m > 0) {
    grownShape(ctx, art, (m + ew) * sx, co.edge || '#B5A184');
    grownShape(ctx, art, m * sx, co.paper || '#FFFBF1');
  }
  ctx.drawImage(art, 0, 0);
  return c;
}

// The picture on a card's back, laid on its plain back (and only on the card
// itself): a painting of it, if there is one, or else the drawing. The back
// shares the front's texture layout, so the picture is drawn in line with the
// front, each point of it right behind the same point of the front: whichever
// way the card turns over, it shows the way printed card does.
async function printBack(c, inner, img, box, vb, pw, ph) {
  const art = img ? null : await rasterize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${pw}" height="${ph}">${inner}</svg>`, pw, ph);
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  if (img) ctx.drawImage(img, (box[0] - vb[0]) * pw / vb[2], (box[1] - vb[1]) * ph / vb[3], box[2] * pw / vb[2], box[3] * ph / vb[3]);
  else ctx.drawImage(art, 0, 0);
  ctx.restore();
  if (art) release(art);
}

// Paint and light on a cut-out: a gouache grain, a soft fall of light from the
// top (light: 0..1), and the cut edge catching the light along the top and in
// shade along the bottom (edge: band width in pixels; 0 for none).
function finishCard(c, { edge = 2, light = 1, grainScale = 1 } = {}) {
  const w = c.width, h = c.height, ctx = c.getContext('2d');
  const sil = scratchOf(0, w, h), sctx = sil.getContext('2d');
  sctx.drawImage(c, 0, 0);
  const t = scratchOf(1, w, h), tc = t.getContext('2d');
  const pat = tc.createPattern(grain(), 'repeat');
  if (grainScale !== 1) pat.setTransform(new DOMMatrix().scale(grainScale));
  tc.fillStyle = pat;
  tc.fillRect(0, 0, w, h);
  if (light > 0) {
    const g = tc.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(255,248,235,${0.34 * light})`);
    g.addColorStop(0.5, 'rgba(128,128,128,0)');
    g.addColorStop(1, `rgba(40,25,15,${0.3 * light})`);
    tc.fillStyle = g;
    tc.fillRect(0, 0, w, h);
  }
  tc.globalCompositeOperation = 'destination-in';
  tc.drawImage(sil, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.drawImage(t, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(sil, 0, 0);
  ctx.restore();
  if (edge > 0) {
    for (const [dy, col, a] of [[edge, '#FFFDF6', 0.75], [-edge * 0.8, '#4A3326', 0.28]]) {
      tc.globalCompositeOperation = 'copy';
      tc.drawImage(sil, 0, 0);
      tc.globalCompositeOperation = 'source-in';
      tc.fillStyle = col;
      tc.fillRect(0, 0, w, h);
      tc.globalCompositeOperation = 'destination-out';
      tc.drawImage(sil, 0, dy);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.drawImage(t, 0, 0);
      ctx.restore();
    }
  }
}

// Draw text labels (in art units) onto a canvas made from an art box.
function drawLabels(ctx, labels, vb, sx, sy, mirror = false) {
  for (const l of labels || []) {
    ctx.save();
    const x = (l.x - vb[0]) * sx, y = (l.y - vb[1]) * sy;
    ctx.translate(mirror ? ctx.canvas.width - x : x, y);
    if (l.rot) ctx.rotate(l.rot * Math.PI / 180);
    const size = (l.size || 12) * sy;
    ctx.font = `${l.style || 'normal'} ${l.weight || 800} ${size}px ${l.family || '"Nunito Sans"'}`;
    ctx.fillStyle = l.color || '#3B2C24';
    ctx.textAlign = l.align || 'center';
    ctx.textBaseline = 'middle';
    if (l.ls) ctx.letterSpacing = (l.ls * sy) + 'px';
    ctx.fillText(l.t, 0, 0);
    ctx.restore();
  }
}

// A soft halo round a cut-out: the alpha mask, padded by `pad` pixels and
// blurred, in warm gold. Shown behind the card while the page wants it.
function haloCanvas(alpha, mw, mh, pad) {
  const W = mw + 2 * pad, H = mh + 2 * pad;
  const a = new Float32Array(W * H), tmp = new Float32Array(W * H);
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) a[(j + pad) * W + i + pad] = alpha[j * mw + i] / 255;
  const r = Math.max(1, Math.round(pad / 3)), n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {       // three box blurs, about a gaussian
    for (let j = 0; j < H; j++) {
      const row = j * W;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[row + Math.min(W - 1, Math.max(0, i))];
      for (let i = 0; i < W; i++) {
        tmp[row + i] = sum / n;
        sum += a[row + Math.min(W - 1, i + r + 1)] - a[row + Math.max(0, i - r)];
      }
    }
    for (let i = 0; i < W; i++) {
      let sum = 0;
      for (let j = -r; j <= r; j++) sum += tmp[Math.min(H - 1, Math.max(0, j)) * W + i];
      for (let j = 0; j < H; j++) {
        a[j * W + i] = sum / n;
        sum += tmp[Math.min(H - 1, j + r + 1) * W + i] - tmp[Math.max(0, j - r) * W + i];
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let k = 0; k < W * H; k++) {
    img.data[k * 4] = 255; img.data[k * 4 + 1] = 186; img.data[k * 4 + 2] = 64;
    img.data[k * 4 + 3] = Math.min(255, Math.round(a[k] * 2.5 * 255));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const PIVOT = {
  bottom: (w, h) => [0, h / 2],
  top: (w, h) => [0, -h / 2],
  center: () => [0, 0],
  left: (w) => [w / 2, 0],
  right: (w) => [-w / 2, 0],
};

// ------------------------------------------------------------------ the V-fold
// A card standing on a spread is glued along a line on the page that leaves the
// spine at an angle alpha (measured from the spine's run toward the reader).
// Folded so it stands upright when the spread lies open, it leans as the spread
// closes: back if alpha < 90°, forward if more, and lies flat between the pages
// when they meet. Each page is lifted delta off the table (the gutter frame is
// the one where both are lifted alike). Writes the base line u (from the spine
// outward along the page) and the crease direction c, which the card's height
// runs along; the card's face is the plane they span.
const DEG = Math.PI / 180;
export function vfoldAxes(alpha, delta, side, u, c) {
  const sa = Math.sin(alpha), ca = Math.cos(alpha), sd = Math.sin(delta), cd = Math.cos(delta);
  u.set(side === 'L' ? -sa * cd : sa * cd, sa * sd, ca);
  const k = (ca >= 0 ? 1 : -1) / (Math.hypot(ca, sa * sd) || 1);
  c.set(0, ca * k, -sa * sd * k);
  return cd;
}
// Every card that can leans forward as the spread shuts, at the backdrop's own
// angle: then all of them stay parallel to it and to each other as they fold,
// like the flats of a toy theatre, and none can pass through another. That
// needs a card to lie flat inside the page in front of it, so tall things stand
// at the back. A card that won't fit leans back instead, steeper the taller it is.
// Clear acetate: nearly invisible, with bright edges where it catches the light.
let _acetate = null;
function acetate() {
  if (_acetate) return _acetate;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 4;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, 32, 4);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 0, 2, 4); g.fillRect(30, 0, 2, 4);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(9, 0, 3, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _acetate = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, depthWrite: false });
  return _acetate;
}
export const LAYER_ALPHA = 100 * DEG;
const BACK = [74, 68, 62, 56, 50, 44, 38, 32].map(a => a * DEG);
const FORWARD = [106, 112, 118, 124, 130, 136, 142].map(a => a * DEG);
const HIDE_BELOW = 0.05;        // a spread shut tighter than this hides its standing pieces
const BASE = 0.0012, LAYER = 0.0008, THICK = 0.0012;

const _u = new THREE.Vector3(), _c = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _n = new THREE.Vector3();
const _m = new THREE.Matrix4();

// A card face (or its back: the same shape, facing the other way, with the same
// uv so that its picture reads mirrored from behind, as a real cut-out does).
// uv1 tiles the paper's tooth at the same size on every card.
function cardGeo(x0, x1, y0, y1, u0, u1, back = false) {
  const g = new THREE.BufferGeometry();
  const z = back ? -THICK : 0, nz = back ? -1 : 1, T = 2.4;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, x0, y1, z, x1, y1, z], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, nz, 0, 0, nz, 0, 0, nz, 0, 0, nz], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, 0, u1, 0, u0, 1, u1, 1], 2));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute([x0 * T, y0 * T, x1 * T, y0 * T, x0 * T, y1 * T, x1 * T, y1 * T], 2));
  g.setIndex(back ? [0, 2, 1, 2, 3, 1] : [0, 1, 2, 2, 1, 3]);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export class Piece {
  // o: { id, art: state => ({ inner, box, labels }), h (world height of the art box) or scale,
  //      x, z (where it stands on the spread, the open book's page coordinates),
  //      mount: 'wing' (default: stands on a V-fold), 'vfold' (a card folded down
  //      the middle, straddling the spine), 'flat' (glued flat to a page: tabs,
  //      flaps, wheels), or a parent piece (parent, at / atArt, depth),
  //      alpha (degrees, the V-fold's angle; chosen to fit if left out), fall ('back'|'forward'),
  //      crease (stands at the spine: its inner edge on the crease), yaw (flat pieces),
  //      pivot, layer, click, poke, light, res, paint }
  constructor(book, o) {
    this.book = book;
    this.o = o;
    this.id = o.id;
    this.state = o.state || {};
    this.clickable = o.click !== false;
    this.spread = o.spread || o.parent?.spread || book.current;
    this.mount = o.parent ? 'child' : (o.mount || 'wing');
    this.at = { x: o.x || 0, z: o.z || 0 };
    this.side = o.parent ? o.parent.side : (o.side || (this.at.x < 0 ? 'L' : 'R'));
    this.crease = !!o.crease;
    this.root = new THREE.Group();
    this.hinge = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.hinge);
    this.hinge.add(this.body);
    this.root.userData.piece = this;
    this.fold = 0;                          // laid down on its hinge as well (1 = flat); mostly the page does the folding
    this.flatAngle = Math.PI / 2 - 0.004;
    this.wob = 0; this.wobT = 0;
    this.hover = false;
    this.visible = true;
    this.lift = 0;                          // raise the card above its base
    this.tilt = 0;                          // extra rotation on the hinge (radians)
    this.swing = 0;                         // rotation about the card's upright (radians)
    this.spin = 0;                          // rotation in its own plane (radians)
    this.slide = [0, 0];                    // offset in its own plane (world units)
    this.standoff = 0;                      // how far it sits off its hinge, out of its face (a leaf of a little book)
    this.alpha = o.alpha != null ? o.alpha * DEG : null;
    this._place();
  }

  _place() {
    const o = this.o;
    if (this.mount === 'child') {
      const p = o.parent;
      p.body.add(this.root);
      const [ax, ay] = o.atArt ? p.localPoint(o.atArt[0], o.atArt[1]) : (o.at || [0, 0]);
      this.root.position.set(ax, ay, o.depth ?? 0.006);
      // standing up off a flat parent (a figure on a swinging arm)
      if (o.stand) this.root.rotation.order = 'ZXY';
    } else if (this.mount === 'flat') {
      this.spread.surface(this.side).add(this.root);
      this._poseFlat();
    } else {
      this.spread.gutter.add(this.root);
      this.lift0 = BASE + (o.layer || 0) * LAYER;
    }
    this.spread.pieces?.add(this);
  }
  _poseFlat() {
    // on the page's face; or, for a tab's strip, inside the leaf, under its face
    const y = this.o.under ? -0.0007 : 0.0004 + THICK + (this.o.layer || 0) * 0.0005;
    this.root.position.set(this.at.x, y, this.at.z);
    this.root.rotation.set(-Math.PI / 2, 0, this.o.yaw || 0);
  }
  // Move it on the page (open-book coordinates).
  place(x, z) {
    this.at.x = x; this.at.z = z;
    if (this.mount === 'flat') this._poseFlat();
    else if (this.mount === 'child') this.root.position.set(x, z, this.root.position.z);
  }

  async build() {
    await this.draw();
    if (this.alpha == null && (this.mount === 'wing' || this.mount === 'vfold')) this.alpha = this._fitAlpha();
    this.update(0);
    return this;
  }

  async draw(state) {
    if (state) Object.assign(this.state, state);
    const a = this.o.art(this.state);
    const scale = this.o.scale || (this.o.h / a.box[3]);
    // a painted picture of this drawing, if there is one (see art/painted.js)
    const key = artKey(a);
    if (HARVEST) harvestArt(key, a, this, scale);
    const painted = this.o.paint === false ? null
      : a.painting ? await paintedFile(a.painting) : await paintedArt(key);
    // the border is the same width in the world on every card, thinner on tiny ones
    const co = Object.assign({ px: 64 }, this.o.cut || {}, a.cut || {});
    if (co.margin == null) {
      const small = Math.min(a.box[2], a.box[3]) * scale;
      co.margin = Math.min(BORDER, 0.002 + 0.075 * small) / scale;
      co.edgeW = CUT_EDGE / scale;
    }
    const cut = cutout(a.inner, a.box, co);
    const vb = cut.vb;
    const w = vb[2] * scale, h = vb[3] * scale;
    let pw = Math.min(MAX_PX, Math.round(w * PX_PER_UNIT * (this.o.res || 1)));
    let ph = Math.round(pw * vb[3] / vb[2]);
    if (ph > MAX_PX) { ph = MAX_PX; pw = Math.round(ph * vb[2] / vb[3]); }
    pw = Math.max(pw, 16); ph = Math.max(ph, 16);
    const sized = s => s.replace(/width="\d+" height="\d+"/, `width="${pw}" height="${ph}"`);
    let front, back;
    if (painted) {
      front = cutImage(painted.img, a.box, vb, pw, ph, co, false);
      back = cutImage(painted.img, a.box, vb, pw, ph, co, true);
    } else {
      const backCut = cutout(a.inner, a.box, Object.assign({}, co, { back: true }));
      [front, back] = await Promise.all([rasterize(sized(cut.svg), pw, ph), rasterize(sized(backCut.svg), pw, ph)]);
    }
    // printed on the back as well (a flap shows its other side as it opens):
    // a drawing of its own, harvested and painted as the card's next state, and
    // painted only along with the front, so a card never mixes the two looks
    if (a.back) {
      const b = { inner: a.back, box: a.box }, bk = artKey(b);
      if (HARVEST) harvestArt(bk, b, this, scale, { side: 'back' });
      const pb = !painted ? null
        : a.backPainting ? await paintedFile(a.backPainting) : await paintedArt(bk);
      await printBack(back, a.back, pb && pb.img, a.box, vb, pw, ph);
    }
    this.painted = !!painted;
    const fctx = front.getContext('2d');
    drawLabels(fctx, a.labels, vb, pw / vb[2], ph / vb[3]);
    // paint grain, light from above, and the cut edge catching it
    const pxPerUnit = pw / w;
    if (this.o.finish !== false) {
      finishCard(front, { edge: co.margin > 0 ? Math.max(1, Math.round(0.0024 * pxPerUnit)) : 0, light: this.o.light ?? 1, grainScale: Math.max(0.5, pxPerUnit / 1100) });
      finishCard(back, { edge: 0, light: 0.4, grainScale: Math.max(0.5, pxPerUnit / 1100) });
    }
    release(this.backCanvas);
    this.backCanvas = back;

    // alpha mask for picking, at a quarter of the size
    const mw = Math.max(8, pw >> 2), mh = Math.max(8, ph >> 2);
    const mc = document.createElement('canvas');
    mc.width = mw; mc.height = mh;
    const mctx = mc.getContext('2d', { willReadFrequently: true });
    mctx.drawImage(front, 0, 0, mw, mh);
    const data = mctx.getImageData(0, 0, mw, mh).data;
    const alpha = new Uint8Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) alpha[i] = data[i * 4 + 3];
    this.mask = { w: mw, h: mh, alpha };
    // the box around the solid card, in uv, so a tap near it can count
    let i0 = mw, i1 = -1, j0 = mh, j1 = -1;
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
      if (alpha[j * mw + i] <= 100) continue;
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    this.solid = i1 < 0 ? { u0: 0, u1: 1, v0: 0, v1: 1 } : { u0: i0 / mw, u1: (i1 + 1) / mw, v0: 1 - (j1 + 1) / mh, v1: 1 - j0 / mh };

    const ftex = new THREE.CanvasTexture(front);
    const btex = new THREE.CanvasTexture(back);
    for (const t of [ftex, btex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }

    // The hinge sits at the bottom edge of the card, under the centre of the art box,
    // or at a named edge, or at a point given in art units. A card standing at the
    // spine has it at its inner bottom corner; a V-fold, at the foot of its crease.
    const pivot = this.crease ? (this.side === 'R' ? [vb[0], vb[1] + vb[3]] : [vb[0] + vb[2], vb[1] + vb[3]]) : (this.o.pivot || 'bottom');
    let off;
    if (Array.isArray(pivot)) {
      const cx = (pivot[0] - vb[0]) * scale, cy = (vb[1] + vb[3] - pivot[1]) * scale;
      off = [w / 2 - cx, h / 2 - cy];
    } else if (pivot === 'bottom') {
      const ax = this.o.ax ?? (a.box[0] + a.box[2] / 2);
      off = [w / 2 - (ax - vb[0]) * scale, h / 2];
    } else {
      off = (PIVOT[pivot] || PIVOT.center)(w, h);
    }
    const x0 = -w / 2 + off[0], x1 = w / 2 + off[0], y0 = -h / 2 + off[1], y1 = h / 2 + off[1];
    this.ext = { x0, x1, y0, y1 };

    if (!this.frontMat) {
      const nm = paperNormal();
      const mat = () => new THREE.MeshStandardMaterial({ alphaTest: 0.5, roughness: 0.86, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(0.16, 0.16) });
      this.frontMat = mat(); this.backMat = mat();
    } else {
      for (const m of [this.frontMat, this.backMat]) { const map = m.map; if (map) { map.dispose(); release(map.image); } }
      for (const m of this.meshes) { m.geometry.dispose(); m.parent?.remove(m); }
    }
    this.frontMat.map = ftex; this.frontMat.needsUpdate = true;
    this.backMat.map = btex; this.backMat.needsUpdate = true;
    this.meshes = [];
    const card = (parent, gx0, gx1) => {
      const u0 = (gx0 - x0) / w, u1 = (gx1 - x0) / w;
      const f = new THREE.Mesh(cardGeo(gx0, gx1, y0, y1, u0, u1), this.frontMat);
      const b = new THREE.Mesh(cardGeo(gx0, gx1, y0, y1, u0, u1, true), this.backMat);
      b.userData.isBack = true;
      for (const m of [f, b]) {
        m.castShadow = true; m.receiveShadow = true;
        m.userData.piece = this;
        m.renderOrder = this.o.order || 0;
        parent.add(m);
        this.meshes.push(m);
      }
      return f;
    };
    if (this.mount === 'vfold') {
      // folded down the middle: each half its own wing
      if (!this.halves) { this.halves = [new THREE.Group(), new THREE.Group()]; this.body.add(...this.halves); }
      this.front = card(this.halves[0], x0, Math.min(0, x1));
      card(this.halves[1], Math.max(0, x0), x1);
    } else {
      this.front = card(this.body, x0, x1);
    }
    this.back = this.meshes[1];

    // the halo: about 0.065 world units of soft gold round the cut-out
    if (this.mount !== 'vfold') {
      const pad = Math.max(2, Math.round(0.065 * mw / w));
      const hc = haloCanvas(alpha, mw, mh, pad);
      const hgeo = new THREE.PlaneGeometry(w * hc.width / mw, h * hc.height / mh);
      hgeo.translate(off[0], off[1], -0.0006);
      const htex = new THREE.CanvasTexture(hc);
      htex.colorSpace = THREE.SRGBColorSpace;
      if (!this.halo) {
        this.halo = new THREE.Mesh(hgeo, new THREE.MeshBasicMaterial({ map: htex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
        this.halo.raycast = () => {};
        this.halo.visible = false;
        this.body.add(this.halo);
      } else {
        this.halo.geometry.dispose();
        const old = this.halo.material.map;
        if (old) { old.dispose(); release(old.image); }
        this.halo.geometry = hgeo; this.halo.material.map = htex; this.halo.material.needsUpdate = true;
      }
    }
    // a clear acetate strip it rides on, the way a real pop-up makes a thing
    // fly: o.strip { len (below the card's foot), w, top (how far up the card
    // it's glued, 0..1), x }. It moves with the card.
    if (this.o.strip && !this.stripMesh) {
      const st = this.o.strip, len = st.len ?? 0.4, top = (st.top ?? 0.35) * h;
      const g = new THREE.PlaneGeometry(st.w ?? 0.034, len + top);
      g.translate(off[0] + (st.x || 0), y0 + top - (len + top) / 2, -0.0012);
      this.stripMesh = new THREE.Mesh(g, acetate());
      this.stripMesh.raycast = () => {};
      this.stripMesh.renderOrder = 2;
      this.body.add(this.stripMesh);
    }
    this.size = { w, h, off };
    this.geom = { vb, scale, w, h, off };
    this.canvas = front;
  }

  // ---- standing up
  // How far the card would stick out past its page (or back through the
  // backdrop) lying flat in the shut spread, folded at this alpha.
  _overflow(alpha) {
    const { x0, x1, y0, y1 } = this.ext;
    const sa = Math.sin(alpha), ca = Math.cos(alpha), sg = ca >= 0 ? 1 : -1;
    const atSpine = this.crease || this.mount === 'vfold';
    const along = atSpine ? 0 : Math.abs(this.at.x) / sa;
    const z0 = atSpine ? this.at.z : this.at.z - along * ca;
    const sMin = atSpine ? -0.002 : 0.004;
    const line = !this.o.scenery && this.spread.backLine;
    let over = 0;
    for (const cx of [x0, x1]) for (const cy of [y0, y1]) {
      if (this.crease && (this.side === 'R' ? cx < 0 : cx > 0)) continue;
      const a = along + (this.mount === 'vfold' ? Math.abs(cx) : this.side === 'R' ? cx : -cx);
      const s = a * sa + cy * Math.abs(ca);
      const z = z0 + a * ca - cy * sa * sg;
      let back = -PD / 2 + 0.012;
      if (line && sg > 0) {
        // stay in front of the backdrop, if the card starts in front of it
        const zb = line.z0 + (s / Math.sin(line.alpha)) * Math.cos(line.alpha) + 0.012;
        if (this.at.z > zb + 0.02) back = Math.max(back, zb);
      }
      over = Math.max(over, sMin - s, s - (PW - 0.012), back - z, z - (PD / 2 - 0.012));
    }
    return over;
  }
  // The fold angle it stands at: 100 degrees if it fits, else the nearest that
  // does (a card leant far back on its fold reads as a sliver).
  _fitAlpha() {
    const near = (a, b) => Math.abs(a - LAYER_ALPHA) - Math.abs(b - LAYER_ALPHA);
    const all = this.o.fall === 'back' ? [...BACK, ...FORWARD] : this.o.fall === 'forward' ? [LAYER_ALPHA, ...FORWARD, ...BACK] : [LAYER_ALPHA, ...BACK, ...FORWARD].sort(near);
    let best = all[0], least = Infinity;
    for (const a of all) {
      const over = this._overflow(a);
      if (over <= 0) return a;
      if (over < least) { least = over; best = a; }
    }
    // a few millimetres over the edge is better than a card bent out of true
    return this._overflow(LAYER_ALPHA) < 0.012 && this.o.fall !== 'back' ? LAYER_ALPHA : best;
  }

  // Where the page has it: stood up on its V-fold, at the spread's angle.
  _pose() {
    const s = this.spread, delta = s.delta;
    if (this.mount === 'wing') {
      const side = this.at.x < 0 ? 'L' : 'R';
      if (!this.crease) this.side = side;
      const cd = vfoldAxes(this.alpha, delta, this.side, _u, _c), sd = Math.sin(delta);
      if (this.side === 'R') _x.copy(_u); else _x.copy(_u).negate();
      _z.crossVectors(_x, _c);
      this.root.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _c, _z));
      const sa = Math.sin(this.alpha), ca = Math.cos(this.alpha);
      const along = this.crease ? 0 : Math.abs(this.at.x) / sa;
      const z0 = this.crease ? this.at.z : this.at.z - along * ca;
      _n.set(this.side === 'R' ? -sd : sd, cd, 0);
      this.root.position.set(0, 0, z0).addScaledVector(_u, along).addScaledVector(_n, SKIN + this.lift0);
    } else if (this.mount === 'vfold') {
      const cd = vfoldAxes(this.alpha, delta, 'R', _u, _c);
      // the crease frame: x across the spine, y up the crease
      _x.set(1, 0, 0);
      _z.crossVectors(_x, _c);
      this.root.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _c, _z));
      this.root.position.set(0, (SKIN + this.lift0) / Math.max(cd, 0.35), this.at.z);
      // each half turns about the crease to lie along its own base line
      const ux = _u.x, uz = _u.dot(_z);
      const b = Math.atan2(-uz, ux);
      this.halves[1].rotation.y = b;
      this.halves[0].rotation.y = -b;
    }
  }

  // ---- the old picture-book helpers
  // Card-local position (x, y) of a point given in art units.
  localPoint(ax, ay) {
    const g = this.geom;
    return [(ax - g.vb[0]) * g.scale - g.w / 2 + g.off[0], (g.vb[1] + g.vb[3] - ay) * g.scale - g.h / 2 + g.off[1]];
  }
  // Art coordinates of a uv on the card's front.
  uvToArt(uv) {
    const g = this.geom;
    return [g.vb[0] + uv.x * g.vb[2], g.vb[1] + (1 - uv.y) * g.vb[3]];
  }
  // World position of a point given in art units.
  artPoint(ax, ay, z = 0.004) {
    const [x, y] = this.localPoint(ax, ay);
    this.body.updateWorldMatrix(true, false);
    return this.body.localToWorld(new THREE.Vector3(x, y, z));
  }
  // World position just above the top of the card.
  topPoint() {
    const e = this.ext;
    this.body.updateWorldMatrix(true, false);
    return this.body.localToWorld(new THREE.Vector3((e.x0 + e.x1) / 2, e.y1 + 0.02, 0));
  }

  // Is this point (uv on the front or back) solid card?
  solidAt(uv) {
    if (!this.mask) return true;
    const x = Math.floor(clamp(uv.x, 0, 0.9999) * this.mask.w);
    const y = Math.floor(clamp(1 - uv.y, 0, 0.9999) * this.mask.h);
    return this.mask.alpha[y * this.mask.w + x] > 100;
  }

  poke() {
    this.wob = 1; this.wobT = 0;
  }

  setVisible(v) { this.visible = v; this._vis(); }
  _vis() {
    const standing = this.mount === 'wing' || this.mount === 'vfold';
    this.root.visible = this.visible && (!standing || this.spread.theta > HIDE_BELOW);
  }

  update(dt) {
    if (!this.front) return;
    this.wobT += dt;
    this.wob = Math.max(0, this.wob - dt * 1.6);
    const hoverW = this.hover && this.clickable ? 0.35 : 0;
    const w = Math.max(this.wob, hoverW * 0.5);
    const wobble = Math.sin(this.wobT * 22) * 0.07 * w + (this.hover ? Math.sin(this.wobT * 9) * 0.02 : 0);
    const f = clamp(this.fold);
    const lean = this.alpha != null && this.alpha > Math.PI / 2 ? -1 : 1;   // lie down the way the page folds it
    this._vis();
    if (this.mount === 'wing' || this.mount === 'vfold') this._pose();
    else if (this.o.stand) {
      // it stands while the spread lies open, and lies down as the spread shuts
      const k = clamp((this.spread.theta - 0.5) / 1.2);
      this.root.rotation.set(Math.PI / 2 * k * k * (3 - 2 * k), 0, (this.o.yaw || 0) - (this.o.upright ? this.o.parent.spin : 0));
    }
    this.hinge.rotation.set(-f * this.flatAngle * lean + (this.mount === 'flat' ? 0 : wobble * (1 - f)) + this.tilt, this.swing, 0);
    this.body.position.set(this.slide[0], this.lift + this.slide[1], this.standoff);
    this.body.rotation.z = this.spin + Math.sin(this.wobT * 17) * 0.03 * this.wob;
    const em = this.hover && this.clickable ? 0.06 : 0;
    // a warm glow: set by a page (glow), or by the director while the piece is wanted (callGlow)
    const g = (this.glow || 0) + (this.callGlow || 0);
    this.frontMat.emissive.setRGB(em + g, em + g * 0.8, em + g * 0.45);
    if (this.halo) {
      const k = Math.min(1, this.haloK || 0);
      this.halo.visible = k > 0.01;
      this.halo.material.opacity = k;
    }
  }

  rise(dur = 0.75, delay = 0) {
    const stage = this.book.stage;
    const from = this.fold;
    return stage.wait(delay).then(() => stage.animate(dur, t => { this.fold = from * (1 - t); }, ease.back));
  }

  flatten(dur = 0.5, delay = 0) {
    const stage = this.book.stage;
    const from = this.fold;
    return stage.wait(delay).then(() => stage.animate(dur, t => { this.fold = from + (1 - from) * t; }, ease.in));
  }

  // World position of a point on the card, in card units from its anchor.
  worldPoint(x = 0, y = null) {
    const v = new THREE.Vector3(x, y ?? (this.size ? this.size.h * 0.9 : 0.2), 0);
    return this.body.localToWorld(v);
  }

  dispose() {
    this.root.parent?.remove(this.root);
    this.spread?.pieces?.delete(this);
    for (const m of this.meshes || []) m.geometry.dispose();
    for (const mat of [this.frontMat, this.backMat, this.halo?.material]) {
      if (!mat) continue;
      const map = mat.map;
      map?.dispose(); mat.dispose();
      release(map?.image);
    }
    this.halo?.geometry.dispose();
    release(this.backCanvas);
    this.canvas = this.backCanvas = null;
    this.front = null;
  }
}
