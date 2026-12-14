// The poem on the page. Each page has a band of text at its front edge.
// Lines wait there in pencil until they come true, then ink in word by word
// as the narrator says them.
import * as THREE from 'three';
import { PW, PD, YS, TEX, makeCanvas } from './book.js';
import { clamp } from './stage.js';

const BAND = { z0: 0.165, z1: 0.485 };         // the text band, front of each page
const PX = TEX.w / PW;                         // canvas px per world unit
const FONT = 47, LINE = 68, GAP = 20, TOP = 8;
const MARGIN = { outer: 96, gutter: 120 };
const INK = '#2E2A26', PENCIL = 'rgba(112,102,88,0.50)';
const FADE = 0.28;

const fontFor = (style, size = FONT) => {
  const italic = style === 'i' || style === 'bi' ? 'normal' : 'italic';   // emphasis inside italic is roman
  const weight = style === 'b' || style === 'bi' ? 600 : 400;
  return `${italic} ${weight} ${size}px Fraunces`;
};

class TextStrip {
  constructor(book, side) {
    this.side = side;
    const h = Math.round((BAND.z1 - BAND.z0) * PX);
    this.canvas = makeCanvas(TEX.w, h);
    this.ctx = this.canvas.getContext('2d');
    this.h = h;
    const tex = this.tex = new THREE.CanvasTexture(this.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, BAND.z1 - BAND.z0), mat);
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    m.renderOrder = 1;
    const zc = (BAND.z0 + BAND.z1) / 2;
    if (side === 'L') { m.position.set(-PW / 2, 0.0005, zc); book.leftHalf.add(m); }
    else { m.position.set(PW / 2, YS + 0.0005, zc); book.group.add(m); }
    this.x0 = side === 'L' ? MARGIN.outer : MARGIN.gutter;
    this.x1 = TEX.w - (side === 'L' ? MARGIN.gutter : MARGIN.outer);
  }
}

export class TextFlow {
  constructor(book, voice) {
    this.book = book;
    this.voice = voice;
    this.strips = [new TextStrip(book, 'L'), new TextStrip(book, 'R')];
    this.measureCtx = makeCanvas(8, 8).getContext('2d');
    this.cues = [];
    this.rows = [];
    this.inked = new Map();     // word key -> time it was inked
    this.blanks = new Set();    // words shown as a gap until filled
    this.suffixes = new Map();  // word key -> marks drawn after it, in red pencil
    this.time = 0;
    this.dirty = true;
    this.alpha = 1;
  }

  key(c, l, w) { return `${c}|${l}|${w}`; }
  lines(id) { return this.voice.cue(id)?.lines || []; }

  setCues(ids, { show = true } = {}) {
    this.cues = ids.slice();
    this.inked.clear();
    this.blanks.clear();
    this.suffixes.clear();
    this.rows = [];
    this.win = null;
    if (show && ids.length) this.layout(0, 0);
    this.dirty = true;
  }
  clear() { this.cues = []; this.rows = []; this.win = null; this.dirty = true; }

  // Words of a line, measured.
  _words(c, l) {
    const ctx = this.measureCtx;
    const line = this.lines(this.cues[c])[l];
    if (!line) return [];
    return line.words.map((w, i) => {
      ctx.font = fontFor(w[1]);
      return { key: this.key(this.cues[c], l, i), text: w[0], style: w[1], w: ctx.measureText(w[0]).width };
    });
  }

  // Rows for one cue from line l0, wrapped to the strip width.
  _wrapCue(c, l0) {
    const ctx = this.measureCtx;
    ctx.font = fontFor('');
    const space = ctx.measureText(' ').width;
    const width = TEX.w - MARGIN.outer - MARGIN.gutter;
    const out = [];
    const lines = this.lines(this.cues[c]);
    for (let l = l0; l < lines.length; l++) {
      const words = this._words(c, l);
      const stanzaGap = l > l0 && lines[l].stanza !== lines[l - 1].stanza;
      let row = { items: [], indent: 0, gap: stanzaGap, c, l }, x = 0;
      for (const w of words) {
        const avail = width - row.indent;
        if (row.items.length && x + space + w.w > avail) {
          out.push(row);
          row = { items: [], indent: 44, gap: false, c, l };
          x = 0;
        }
        if (row.items.length) x += space;
        row.items.push(Object.assign({}, w, { x }));
        x += w.w;
      }
      out.push(row);
    }
    return out;
  }

  // Fill the two strips starting at cue c, line l. Later cues are added only if they fit whole.
  layout(c, l) {
    const rows = [];
    let strip = 0, y = TOP, full = false, end = null;
    const H = this.strips[0].h;
    for (let ci = c; ci < this.cues.length && !full; ci++) {
      const cueRows = this._wrapCue(ci, ci === c ? l : 0);
      if (!cueRows.length) continue;
      // would it fit?
      let s = strip, yy = y + (rows.length && y > TOP ? GAP : 0), ok = true;
      for (const r of cueRows) {
        if (r.gap && yy > TOP) yy += GAP;
        if (yy + LINE > H) { s++; yy = TOP; if (s > 1) { ok = false; break; } }
        yy += LINE;
      }
      if (!ok && ci !== c) break;
      if (rows.length && y > TOP) y += GAP;
      for (const r of cueRows) {
        if (r.gap && y > TOP) y += GAP;
        if (y + LINE > H) {
          strip++; y = TOP;
          if (strip > 1) { full = true; end = { c: ci, l: r.l }; break; }
        }
        r.strip = strip; r.y = y;
        rows.push(r);
        y += LINE;
      }
    }
    this.rows = rows;
    this.win = { c, l, end };
    this.where = new Map();
    for (const r of rows) for (const it of r.items) this.where.set(it.key, r);
    this.dirty = true;
  }

  has(key) { return this.where?.has(key); }

  // Make sure the start of cue id is on the page, flipping to a fresh layout if needed.
  focus(id) {
    let c = this.cues.indexOf(id);
    if (c < 0) {
      // a cue the page didn't list: put it after the last inked cue
      let at = 0;
      this.cues.forEach((cid, i) => { if (this.isInked(cid)) at = i + 1; });
      this.cues.splice(at, 0, id);
      c = at;
    }
    if (!this.has(this.key(id, 0, 0))) this.layout(c, 0);
    return c;
  }

  isInked(id) {
    const ls = this.lines(id);
    if (!ls.length) return false;
    const last = ls[ls.length - 1];
    return this.inked.has(this.key(id, ls.length - 1, last.words.length - 1));
  }

  // Ink one word. If it is beyond the window, the page flips to show it.
  ink(id, l, w, instant = false) {
    const k = this.key(id, l, w);
    if (this.inked.has(k)) return;
    if (!this.has(k)) {
      const c = this.cues.indexOf(id);
      if (c >= 0) this.layout(c, l);
    }
    this.inked.set(k, instant ? -1e9 : this.time);
    this.dirty = true;
  }
  inkAll(id, instant = true) {
    this.lines(id).forEach((line, l) => line.words.forEach((_, w) => this.ink(id, l, w, instant)));
  }

  // A word that waits as a gap in the pencil until something fills it.
  blank(id, l, w) { this.blanks.add(this.key(id, l, w)); this.dirty = true; }
  // Marks that arrive after a word, one at a time (the dots on "What goes away").
  suffix(id, l, w, text) { this.suffixes.set(this.key(id, l, w), text); this.dirty = true; }
  fill(id, l, w) { this.blanks.delete(this.key(id, l, w)); this.filled = { key: this.key(id, l, w), t: this.time }; this.dirty = true; }

  // After a cue is said: if the next cue in pencil isn't visible, flip to it.
  next(id) {
    const c = this.cues.indexOf(id);
    for (let i = c + 1; i < this.cues.length; i++) {
      if (this.isInked(this.cues[i])) continue;
      if (!this.has(this.key(this.cues[i], 0, 0))) this.layout(i, 0);
      return this.cues[i];
    }
    return null;
  }

  update(dt) {
    this.time += dt;
    let fading = false;
    for (const t of this.inked.values()) if (this.time - t < FADE) { fading = true; break; }
    if (this.dirty || fading) this.draw();
  }

  draw() {
    this.dirty = false;
    for (const s of this.strips) {
      const ctx = s.ctx;
      ctx.clearRect(0, 0, TEX.w, s.h);
    }
    for (const r of this.rows) {
      const s = this.strips[r.strip];
      const ctx = s.ctx;
      ctx.textBaseline = 'alphabetic';
      for (const it of r.items) {
        const t = this.inked.get(it.key);
        const k = t === undefined ? 0 : clamp((this.time - t) / FADE);
        const x = s.x0 + r.indent + it.x, y = r.y + FONT * 1.02;
        ctx.font = fontFor(it.style);
        if (this.blanks.has(it.key) && k === 0) {
          ctx.fillStyle = PENCIL;
          ctx.fillRect(x, y + 6, it.w, 3);
          continue;
        }
        if (this.filled?.key === it.key && k === 0) {
          const f = clamp((this.time - this.filled.t) / 0.5);
          if (f < 1) { this.dirty = true; ctx.save(); ctx.translate(0, -20 * (1 - f) * (1 - f)); ctx.fillStyle = 'rgba(196,70,47,0.85)'; ctx.fillText(it.text, x, y); ctx.restore(); continue; }
        }
        if (k < 1) { ctx.globalAlpha = 1 - k; ctx.fillStyle = PENCIL; ctx.fillText(it.text, x, y); }
        if (k > 0) {
          ctx.globalAlpha = k;
          ctx.fillStyle = INK;
          ctx.fillText(it.text, x, y + (1 - k) * 3);
        }
        ctx.globalAlpha = 1;
        const more = this.suffixes.get(it.key);
        if (more) { ctx.fillStyle = 'rgba(196,70,47,0.9)'; ctx.fillText(more, x + it.w + 1, y); }
      }
    }
    for (const s of this.strips) s.tex.needsUpdate = true;
  }

  setVisible(v) { for (const s of this.strips) s.mesh.visible = v; }
  setOpacity(a) { for (const s of this.strips) s.mesh.material.opacity = a; }

  // The strip canvas for a side and where it sits on the page canvas (for page turns).
  stripFor(side) {
    const s = this.strips[side === 'L' ? 0 : 1];
    const y = (BAND.z0 + PD / 2) / PD * TEX.h;
    return { canvas: s.canvas, x: 0, y, w: TEX.w, h: s.h };
  }
}

// Text over the whole frame, for when the book is closed.
export class Caption {
  constructor(el) { this.el = el; this.words = new Map(); this.lineEls = []; this.max = 0; this.cur = 0; }
  // max: when set (the book is open and there's less room), only the lines
  // around the one being spoken are shown: the last one, this one, the next.
  show(cue, id) {
    this.el.innerHTML = '';
    this.words.clear();
    this.lineEls = [];
    let last = -1;
    cue.lines.forEach((line, l) => {
      const div = document.createElement('div');
      div.className = 'cap-line' + (l > 0 && line.stanza !== last ? ' stanza' : '');
      last = line.stanza;
      line.words.forEach((w, i) => {
        const span = document.createElement('span');
        span.className = 'cap-w' + (w[1] ? ' s-' + w[1] : '');
        span.textContent = w[0];
        div.appendChild(span);
        div.appendChild(document.createTextNode(' '));
        this.words.set(`${id}|${l}|${i}`, span);
      });
      this.el.appendChild(div);
      this.lineEls.push(div);
    });
    this.cur = 0;
    this._window();
    this.el.classList.add('on');
  }
  ink(id, l, w) {
    this.words.get(`${id}|${l}|${w}`)?.classList.add('ink');
    if (l !== this.cur) { this.cur = l; this._window(); }
  }
  _window() {
    let first = true;
    this.lineEls.forEach((d, i) => {
      const off = this.max > 0 && (i < this.cur - 1 || i > this.cur + 1);
      d.classList.toggle('off', off);
      d.classList.toggle('first', !off && first);
      if (!off) first = false;
    });
  }
  hide() { this.el.classList.remove('on'); }
}
