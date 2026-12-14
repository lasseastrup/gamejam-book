// Pop-up pieces: cut-out cards that stand up on a hinge, wobble when you
// point at them, and fold flat when their moment is over.
import * as THREE from 'three';
import { cutout } from './art/kit.js';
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

// Draw text labels (in art units) onto a canvas made from an art box.
function drawLabels(ctx, labels, vb, sx, sy, mirror = false) {
  for (const l of labels || []) {
    ctx.save();
    const x = (l.x - vb[0]) * sx, y = (l.y - vb[1]) * sy;
    ctx.translate(mirror ? ctx.canvas.width - x : x, y);
    if (l.rot) ctx.rotate(l.rot * Math.PI / 180);
    const size = (l.size || 12) * sy;
    ctx.font = `${l.style || 'normal'} ${l.weight || 800} ${size}px ${l.family || '"Nunito Sans"'}`;
    ctx.fillStyle = l.color || '#2E2A26';
    ctx.textAlign = l.align || 'center';
    ctx.textBaseline = 'middle';
    if (l.ls) ctx.letterSpacing = (l.ls * sy) + 'px';
    ctx.fillText(l.t, 0, 0);
    ctx.restore();
  }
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
    const cut = cutout(a.inner, a.box, Object.assign({ px: 64 }, this.o.cut || {}, a.cut || {}));
    const scale = this.o.scale || (this.o.h / a.box[3]);
    const vb = cut.vb;
    const w = vb[2] * scale, h = vb[3] * scale;
    let pw = Math.min(MAX_PX, Math.round(w * PX_PER_UNIT * (this.o.res || 1)));
    let ph = Math.round(pw * vb[3] / vb[2]);
    if (ph > MAX_PX) { ph = MAX_PX; pw = Math.round(ph * vb[2] / vb[3]); }
    pw = Math.max(pw, 16); ph = Math.max(ph, 16);
    const sized = s => s.replace(/width="\d+" height="\d+"/, `width="${pw}" height="${ph}"`);
    const backCut = cutout(a.inner, a.box, Object.assign({ px: 64, back: true }, this.o.cut || {}, a.cut || {}));
    const [front, back] = await Promise.all([rasterize(sized(cut.svg), pw, ph), rasterize(sized(backCut.svg), pw, ph)]);
    const fctx = front.getContext('2d');
    drawLabels(fctx, a.labels, vb, pw / vb[2], ph / vb[3]);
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
      this.front.material.map?.dispose(); this.back.material.map?.dispose();
      this.front.geometry = geo; this.back.geometry = bgeo;
    }
    this.front.material.map = ftex; this.front.material.needsUpdate = true;
    this.back.material.map = btex; this.back.material.needsUpdate = true;
    this.front.renderOrder = this.back.renderOrder = this.o.order || 0;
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
    const g = (this.glow || 0) + (this.lit ? 0.14 : 0);   // a warm glow, for things that call to you
    if (this.front) this.front.material.emissive.setRGB(em + g, em + g * 0.8, em + g * 0.45);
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
    for (const m of [this.front, this.back]) {
      if (!m) continue;
      m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose();
    }
  }
}
