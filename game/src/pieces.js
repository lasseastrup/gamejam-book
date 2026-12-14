// Pop-up pieces: cut-out cards that stand up on a hinge, wobble when you
// point at them, glow (with a soft gold halo round the cut-out) while a page
// is waiting for them, and fold flat when their moment is over.
import * as THREE from 'three';
import { cutout } from './art/kit.js';
import { artKey, paintedArt, HARVEST, harvestArt } from './art/painted.js';
import { ease, clamp } from './stage.js';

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

export class Piece {
  // o: { id, art: state => ({ inner, box, labels }), h (world height of the art box) or scale,
  //      x, z (on the page), yaw, parent, at: [x, y], depth, pivot, flat, layer, click, poke, cursor }
  constructor(book, o) {
    this.book = book;
    this.o = o;
    this.id = o.id;
    this.state = o.state || {};
    this.clickable = o.click !== false;
    this.root = new THREE.Group();
    this.hinge = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.hinge);
    this.hinge.add(this.body);
    this.root.userData.piece = this;
    this.fold = o.parent ? 0 : 1;          // 1 = lying flat on the page, 0 = standing
    this.flatAngle = o.flatAngle ?? (o.fall === 'forward' ? -(Math.PI / 2 - 0.004) : (Math.PI / 2 - 0.004));
    this.wob = 0; this.wobT = 0;
    this.hover = false;
    this.visible = true;
    this.lift = 0;                          // raise the card above its base
    this.tilt = 0;                          // extra rotation on the hinge (radians)
    this.spin = 0;                          // rotation in its own plane (radians)
    this.slide = [0, 0];                    // offset in its own plane (world units)
    this._place();
  }

  _place() {
    const o = this.o;
    if (o.parent) {
      const p = o.parent;
      p.body.add(this.root);
      const [ax, ay] = o.atArt ? p.localPoint(o.atArt[0], o.atArt[1]) : (o.at || [0, 0]);
      this.root.position.set(ax, ay, o.depth ?? 0.006);
    } else {
      this.book.popups.add(this.root);
      this.root.position.set(o.x || 0, this.book.YS + 0.0008 + (o.layer || 0) * 0.0009, o.z || 0);
      this.root.rotation.y = o.yaw || 0;
    }
  }

  async build() {
    await this.draw();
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
    const painted = this.o.paint === false ? null : await paintedArt(key);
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
    this.painted = !!painted;
    const fctx = front.getContext('2d');
    drawLabels(fctx, a.labels, vb, pw / vb[2], ph / vb[3]);
    // paint grain, light from above, and the cut edge catching it
    const pxPerUnit = pw / w;
    if (this.o.finish !== false) {
      finishCard(front, { edge: co.margin > 0 ? Math.max(1, Math.round(0.0024 * pxPerUnit)) : 0, light: this.o.light ?? 1, grainScale: Math.max(0.5, pxPerUnit / 1100) });
      finishCard(back, { edge: 0, light: 0.4, grainScale: Math.max(0.5, pxPerUnit / 1100) });
    }
    // the back is the same silhouette, mirrored, in plain card
    const bm = document.createElement('canvas');
    bm.width = pw; bm.height = ph;
    const bctx = bm.getContext('2d');
    bctx.translate(pw, 0); bctx.scale(-1, 1); bctx.drawImage(back, 0, 0);
    this.backCanvas = bm;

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
    const btex = new THREE.CanvasTexture(bm);
    for (const t of [ftex, btex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }

    // where the art's anchor (bottom-centre of its box by default) sits in the card
    // The hinge sits at the bottom edge of the card, under the centre of the art box,
    // or at a named edge, or at a point given in art units.
    const pivot = this.o.pivot || 'bottom';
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
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(off[0], off[1], 0);
    const bgeo = geo.clone();
    bgeo.rotateY(Math.PI);
    bgeo.translate(0, 0, -0.0012);

    if (!this.front) {
      const mat = () => new THREE.MeshStandardMaterial({ alphaTest: 0.5, roughness: 0.9, metalness: 0, side: THREE.FrontSide });
      this.front = new THREE.Mesh(geo, mat());
      this.back = new THREE.Mesh(bgeo, mat());
      for (const m of [this.front, this.back]) {
        m.castShadow = true; m.receiveShadow = true;
        m.userData.piece = this;
        this.body.add(m);
      }
      this.back.userData.isBack = true;
    } else {
      this.front.geometry.dispose(); this.back.geometry.dispose();
      for (const m of [this.front, this.back]) { const map = m.material.map; if (map) { map.dispose(); release(map.image); } }
      this.front.geometry = geo; this.back.geometry = bgeo;
    }
    this.front.material.map = ftex; this.front.material.needsUpdate = true;
    this.back.material.map = btex; this.back.material.needsUpdate = true;
    this.front.renderOrder = this.back.renderOrder = this.o.order || 0;

    // the halo: about 0.065 world units of soft gold round the cut-out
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
    this.size = { w, h, off };
    this.geom = { vb, scale, w, h, off };
    this.canvas = front;
    geo.computeBoundingBox();
  }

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
    const g = this.geom;
    const x = (ax - g.vb[0]) * g.scale - g.w / 2 + g.off[0];
    const y = (g.vb[1] + g.vb[3] - ay) * g.scale - g.h / 2 + g.off[1];
    this.body.updateWorldMatrix(true, false);
    return this.body.localToWorld(new THREE.Vector3(x, y, z));
  }
  // World position just above the top of the card.
  topPoint() {
    const b = this.front.geometry.boundingBox;
    this.body.updateWorldMatrix(true, false);
    return this.body.localToWorld(new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.02, 0));
  }

  // Is this point (uv on the front or back) solid card?
  solidAt(uv, isBack) {
    if (!this.mask) return true;
    const u = isBack ? 1 - uv.x : uv.x;
    const x = Math.floor(clamp(u, 0, 0.9999) * this.mask.w);
    const y = Math.floor(clamp(1 - uv.y, 0, 0.9999) * this.mask.h);
    return this.mask.alpha[y * this.mask.w + x] > 100;
  }

  poke() {
    this.wob = 1; this.wobT = 0;
  }

  setVisible(v) { this.visible = v; this.root.visible = v; }

  update(dt) {
    this.wobT += dt;
    this.wob = Math.max(0, this.wob - dt * 1.6);
    const hoverW = this.hover && this.clickable ? 0.35 : 0;
    const w = Math.max(this.wob, hoverW * 0.5);
    const wobble = Math.sin(this.wobT * 22) * 0.07 * w + (this.hover ? Math.sin(this.wobT * 9) * 0.02 : 0);
    const f = clamp(this.fold);
    this.hinge.rotation.x = -f * this.flatAngle + wobble * (1 - f) + this.tilt;
    this.body.position.set(this.slide[0], this.lift + this.slide[1], 0);
    this.body.rotation.z = this.spin + Math.sin(this.wobT * 17) * 0.03 * this.wob;
    const em = this.hover && this.clickable ? 0.06 : 0;
    // a warm glow: set by a page (glow), or by the director while the piece is wanted (callGlow)
    const g = (this.glow || 0) + (this.callGlow || 0);
    if (this.front) this.front.material.emissive.setRGB(em + g, em + g * 0.8, em + g * 0.45);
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
    for (const m of [this.front, this.back, this.halo]) {
      if (!m) continue;
      const map = m.material.map;
      m.geometry.dispose(); map?.dispose(); m.material.dispose();
      release(map?.image);
    }
    release(this.backCanvas);
    this.canvas = this.backCanvas = null;
  }
}
