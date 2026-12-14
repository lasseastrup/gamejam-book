// The director runs the pages: it builds spreads, listens to the player, and
// gives the scripts small async verbs: say, bark, click, hold, tile, use, turn.
import * as THREE from 'three';
import { Piece, rasterize } from './pieces.js';
import { PW, PD, YS, TEX, makeCanvas, pageXY } from './book.js';
import { paintPaper } from './paper.js';
import { ease, clamp, lerp } from './stage.js';

const HINT_AFTER = 14, HINT_EVERY = 8;
const strip = s => s.replace(/\*\*|\*/g, '');

function visibleChain(o) {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}

// A promise you can call off. Cancelling removes its waiter.
function waitable(director, w) {
  let resolve;
  const p = new Promise(r => (resolve = r));
  w.resolve = v => { director.waiters.delete(w); resolve(v); };
  director.waiters.add(w);
  p.cancel = () => director.waiters.delete(w);
  p.waiter = w;
  return p;
}

export class Director {
  constructor({ stage, book, hud, voice, sfx, flow, caption }) {
    Object.assign(this, { stage, book, hud, voice, sfx, flow, caption });
    this.pieces = [];
    this.waiters = new Set();
    this.readers = new Set();
    this.holds = new Set();
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hovered = null;
    this.idle = 0;
    this.hintT = 0;
    this.auto = false;
    this.autoT = 0;
    this.clock = () => stage.time;
    this.age = 0;
    this.mood = 'morning';
    this.side = new Map();
    this.flowTimer = null;
    this.mouseInside = false;

    const cv = stage.canvas;
    const frame = stage.frame;
    frame.addEventListener('pointermove', e => { this.mouseInside = true; this._move(e); });
    frame.addEventListener('pointerleave', () => { this.mouseInside = false; this._setHover(null); });
    frame.addEventListener('pointerdown', e => this._down(e));
    window.addEventListener('pointerup', e => this._up(e));
    frame.addEventListener('contextmenu', e => { e.preventDefault(); if (hud.selected) hud.select(null); });
    window.addEventListener('keydown', e => this._key(e));
    hud.onTile = (id, t) => this._tile(id, t);
    hud.onItem = () => { this.idle = 0; sfx.tick(); };
    stage.every(dt => this._update(dt));
  }

  // ---------------------------------------------------------------- input
  _ndc(e) {
    const r = this.stage.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.lastNdc = this.ndc.clone();
  }
  pick() {
    if (!this.lastNdc) return null;
    this.ray.setFromCamera(this.lastNdc, this.stage.camera);
    const objs = [this.book.popups, this.book.corner, this.book.frontCover];
    const hits = this.ray.intersectObjects(objs, true);
    for (const h of hits) {
      const o = h.object;
      if (!visibleChain(o)) continue;
      if (o.userData.action) {
        if (o.userData.action === 'cover' && !this.coverActive) continue;
        return { action: o.userData.action, point: h.point };
      }
      const p = o.userData.piece;
      if (!p) continue;
      if (!p.solidAt(h.uv, o.userData.isBack)) continue;
      if (!this.touchable(p)) {
        if (p.fold > 0.55) return null;   // flat print: the past, not touchable
        continue;                        // a ghost: let the click through
      }
      return { piece: p, point: h.point, art: o.userData.isBack ? null : p.uvToArt(h.uv) };
    }
    return null;
  }
  touchable(p) { return p.visible && p.clickable && !p.ghost && (p.fold < 0.55 || p.o.flatClick); }

  _move(e) {
    this._ndc(e);
    this.idle = 0;
  }
  _setHover(hit) {
    const p = hit?.piece || null;
    if (this.hovered && this.hovered !== p) this.hovered.hover = false;
    this.hovered = p;
    if (p) p.hover = true;
    this.book.cornerHover = hit?.action === 'turn';
    this.book.coverHover = hit?.action === 'cover' ? 1 : 0;
    if (this.coverActive && this.book.openAmount < 0.01) this.book.setOpen(0);
    this.stage.frame.classList.toggle('pointing', !!hit);
  }

  _down(e) {
    if (e.button !== 0) return;
    this._ndc(e);
    this.idle = 0;
    const hit = this.pick();
    const item = this.hud.selected;
    if (!hit) {
      if (item) { this.hud.select(null); this.sfx.tick(); }
      return;
    }
    if (hit.action === 'turn' || hit.action === 'cover') {
      this._emit({ type: hit.action });
      return;
    }
    const p = hit.piece;
    if (item) { this._use(item, { piece: p, art: hit.art }); return; }
    const used = this._emit({ type: 'press', piece: p, art: hit.art });
    const clicked = this._emit({ type: 'click', piece: p, art: hit.art });
    if (!used && !clicked) this.defaultPoke(p);
  }
  _up() {
    for (const h of [...this.holds]) h.release();
  }
  _key(e) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
      if (this.book.corner.visible) { e.preventDefault(); this._emit({ type: 'turn' }); }
      else if (this.coverActive) { e.preventDefault(); this._emit({ type: 'cover' }); }
    }
    if (e.key === 'Escape' && this.hud.selected) this.hud.select(null);
  }
  _tile(id, t) {
    this.idle = 0;
    const item = this.hud.selected;
    if (item) { this._use(item, { tile: id }); return; }
    this.sfx.tile();
    const used = this._emit({ type: 'tile', tile: id });
    if (!used && this.onTileIdle) this.onTileIdle(id);
  }
  _use(item, target) {
    const used = this._emit({ type: 'use', item: item.id, ...target });
    if (used) { this.sfx.pop(); return; }
    // nothing wants it here
    if (target.piece) { target.piece.poke(); this.sfx.poke(); }
    else this.hud.wiggleTile(target.tile);
    this.hud.wiggleItem(item.id);
    this.hud.select(null);
  }
  _emit(ev) {
    let used = false;
    for (const w of [...this.waiters]) {
      if (w.match(ev)) { used = true; w.resolve(w.value ? w.value(ev) : ev); }
    }
    return used;
  }

  defaultPoke(p) {
    p.poke();
    if (p.o.poke) p.o.poke(p, this);
    else this.sfx.poke();
  }

  // ---------------------------------------------------------------- waits
  _targets(t) { return (Array.isArray(t) ? t : [t]).filter(Boolean); }

  // Wait for a click on one of these pieces. Resolves to the piece.
  click(targets, { hint = true } = {}) {
    const ts = this._targets(targets);
    return waitable(this, { kind: 'click', targets: ts, hint, match: ev => ev.type === 'click' && ts.includes(ev.piece), value: ev => ev.piece });
  }
  // Wait for a press on a piece; resolves to { piece, released: Promise, held(): seconds }.
  hold(targets, { hint = true } = {}) {
    const ts = this._targets(targets);
    return waitable(this, {
      kind: 'hold', targets: ts, hint,
      match: ev => ev.type === 'press' && ts.includes(ev.piece),
      value: ev => {
        const t0 = this.stage.time;
        let release;
        const released = new Promise(r => (release = r));
        const h = { piece: ev.piece, released, held: () => this.stage.time - t0, down: true };
        h.release = () => { if (!h.down) return; h.down = false; this.holds.delete(h); release(this.stage.time - t0); };
        this.holds.add(h);
        return h;
      },
    });
  }
  tile(ids, { hint = true } = {}) {
    const ts = this._targets(ids);
    return waitable(this, { kind: 'tile', tiles: ts, hint, match: ev => ev.type === 'tile' && ts.includes(ev.tile), value: ev => ev.tile });
  }
  // Wait for the player to use an item from the pocket on a piece or a tile.
  use(itemIds, targets, { hint = true } = {}) {
    const items = this._targets(itemIds);
    const ts = this._targets(targets);
    return waitable(this, {
      kind: 'use', items, targets: ts.filter(t => typeof t !== 'string'), tiles: ts.filter(t => typeof t === 'string'), hint,
      match: ev => ev.type === 'use' && items.includes(ev.item) && (ts.includes(ev.piece) || ts.includes(ev.tile)),
      value: ev => ev,
    });
  }
  turnSignal() { return waitable(this, { kind: 'turn', hint: false, match: ev => ev.type === 'turn' }); }
  coverSignal() { return waitable(this, { kind: 'cover', hint: false, match: ev => ev.type === 'cover' }); }

  // The first of several waits; the rest are called off. Resolves to { i, v }.
  async race(waits) {
    const r = await Promise.race(waits.map((w, i) => w.then(v => ({ i, v }))));
    waits.forEach((w, j) => { if (j !== r.i) w.cancel?.(); });
    return r;
  }
  // Wait for all of these clicks, in any order, running each reaction as it happens.
  async each(pairs) {
    await Promise.all(pairs.map(async ([target, fn]) => { const v = await this.click(target); await fn?.(v); }));
  }
  wait(s) { return this.stage.wait(s); }

  // ---------------------------------------------------------------- voices
  // Narration: plays a cue and inks its words on the page (or in the caption).
  async say(id, { caption = false, volume = 1 } = {}) {
    const cue = this.voice.cue(id);
    if (!cue) { console.warn('missing cue', id); return; }
    clearTimeout(this.flowTimer);
    const target = caption ? this.caption : this.flow;
    if (caption) { this.caption.max = this.book.openAmount > 0.5 ? 3 : 0; this.caption.show(cue, id); } else this.flow.focus(id);
    const h = await this.voice.play(id, { volume, clock: this.clock });
    if (!h) return;
    const r = { h, id, target, cue, l: 0, w: 0 };
    this.readers.add(r);
    this.speaking = h;
    await h.done;
    this.readers.delete(r);
    this._inkUpTo(r, Infinity);
    if (this.speaking === h) this.speaking = null;
    if (!caption) this.flowTimer = setTimeout(() => this.flow.next(id), 1200);
  }
  _inkUpTo(r, t) {
    const lines = r.cue.lines;
    while (r.l < lines.length) {
      const words = lines[r.l].words;
      if (r.w >= words.length) { r.l++; r.w = 0; continue; }
      if (words[r.w][2] > t) break;
      r.target.ink(r.id, r.l, r.w);
      r.w++;
    }
  }

  // A character's line, in a speech bubble over a piece.
  async bark(id, piece, { at, wait = true, cls = '', volume = 1, hold = 0.5 } = {}) {
    const cue = this.voice.cue(id);
    if (!cue) { console.warn('missing cue', id); return; }
    const text = cue.lines.map(l => strip(l.text)).join(' ');
    const where = () => {
      if (!piece) return { x: this.stage.width / 2, y: this.stage.height * 0.18 };
      if (!piece.visible) return null;
      const v = at ? piece.artPoint(at[0], at[1]) : piece.topPoint();
      const s = this.stage.toScreen(v);
      return s.behind ? null : s;
    };
    const play = this.voice.play(id, { volume, clock: this.clock });
    const b = this.hud.bubble(text, where, { cls });
    const run = (async () => {
      const h = await play;
      if (h) await h.done;
      await this.wait(hold);
      b.remove();
    })();
    if (wait) await run;
    return run;
  }

  // ---------------------------------------------------------------- pieces
  async add(o) {
    const p = new Piece(this.book, o);
    p.ghost = !!o.ghost;
    await p.build();
    if (o.hidden) p.setVisible(false);
    this.pieces.push(p);
    return p;
  }
  async addAll(list) { return Promise.all(list.map(o => this.add(o))); }
  sideOf(p) {
    let r = p;
    while (r.o.parent) r = r.o.parent;
    return (r.o.x || 0) < 0 ? 'L' : 'R';
  }
  remove(p) {
    const i = this.pieces.indexOf(p);
    if (i >= 0) this.pieces.splice(i, 1);
    p.dispose();
  }
  // Pieces pop up from the page, one after another.
  async rise(list, { gap = 0.12, dur = 0.7 } = {}) {
    const ps = this._targets(list);
    await Promise.all(ps.map((p, i) => this.wait(i * gap).then(() => {
      p.setVisible(true);
      this.sfx.pop();
      return p.rise(dur);
    })));
  }
  async flatten(list, { dur = 0.45 } = {}) {
    const ps = this._targets(list);
    if (ps.length) this.sfx.fold();
    await Promise.all(ps.map(p => p.flatten(dur)));
  }

  // ---------------------------------------------------------------- pages
  // Paint a page: paper, then flat print, then whatever draw() adds.
  async makePage(side, spec = {}) {
    const c = makeCanvas(TEX.w, TEX.h);
    const ctx = c.getContext('2d');
    paintPaper(ctx, TEX.w, TEX.h, { side, age: spec.age ?? this.age, tint: spec.tint, seed: spec.seed || 1 });
    const xy = (x, z) => pageXY(side, x, z);
    for (const pr of spec.print || []) {
      // pr: { inner, box: [x, y, w, h], x, z (world centre), w (world width) }
      const [bx, by, bw, bh] = pr.box;
      const ww = pr.w, wh = pr.w * bh / bw;
      const [cx, cy] = xy(pr.x, pr.z);
      const pw = Math.round(ww / PW * TEX.w), ph = Math.round(wh / PD * TEX.h);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bx} ${by} ${bw} ${bh}" width="${pw}" height="${ph}">${pr.inner}</svg>`;
      const img = await rasterize(svg, pw, ph);
      ctx.save();
      ctx.globalAlpha = pr.alpha ?? 1;
      ctx.drawImage(img, cx - pw / 2, cy - ph / 2);
      ctx.restore();
    }
    spec.draw?.(ctx, { xy, W: TEX.w, H: TEX.h, side });
    return c;
  }

  // Everything on one side of the open book as a flat picture: the page,
  // its text, and its pop-ups folded flat.
  composite(side) {
    const c = makeCanvas(TEX.w, TEX.h);
    const ctx = c.getContext('2d');
    ctx.drawImage(this.book.pageCanvas(side), 0, 0);
    const s = this.flow.stripFor(side);
    ctx.drawImage(s.canvas, s.x, s.y);
    const list = this.pieces.filter(p => p.visible && p.front && this.sideOf(p) === side);
    this.book.group.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    const items = list.map(p => { p.front.getWorldPosition(v); return { p, y: v.y }; }).sort((a, b) => a.y - b.y);
    for (const { p } of items) {
      const mesh = p.o.fall === 'forward' ? p.back : p.front;
      const pos = mesh.geometry.getAttribute('position');
      const pts = [0, 1, 2].map(i => {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        return pageXY(side, v.x, v.z);
      });
      const img = mesh === p.back ? p.backCanvas : p.canvas, W = img.width, H = img.height;
      ctx.save();
      ctx.setTransform((pts[1][0] - pts[0][0]) / W, (pts[1][1] - pts[0][1]) / W, (pts[2][0] - pts[0][0]) / H, (pts[2][1] - pts[0][1]) / H, pts[0][0], pts[0][1]);
      ctx.shadowColor = 'rgba(50,38,25,0.28)';
      ctx.shadowBlur = 10; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 5;
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    return c;
  }

  // Show a new spread. If the book is open, the page turns to it.
  // spec: { left, right (page specs), cues, mood, age, tiles }
  async spread(spec = {}) {
    this.hud.clearBubbles();
    if (spec.age != null) this.age = spec.age;
    const [L, R] = await Promise.all([this.makePage('L', spec.left || {}), this.makePage('R', spec.right || {})]);
    if (spec.mood && spec.mood !== this.mood) { this.mood = spec.mood; this.stage.setMood(spec.mood, spec.moodTime ?? 2.5); }
    const old = this.pieces.slice();
    if (this.book.openAmount > 0.5) {
      await this.flatten(old.filter(p => p.visible && !p.o.parent && p.fold < 0.99));
      for (const p of old) { if (!p.o.parent) p.fold = 1; p.hover = false; p.update(0); }
      const front = this.composite('R');
      const back = makeCanvas(TEX.w, TEX.h);
      back.getContext('2d').drawImage(L, 0, 0);
      this.flow.strips[1].mesh.visible = false;
      await this.book.turn({
        front, back, dur: spec.turnTime ?? 1.5,
        onCover: () => {
          for (const p of old) if (this.sideOf(p) === 'R') p.setVisible(false);
          this.book.setPage('R', R);
        },
        onLand: () => {
          this.book.setPage('L', L);
          for (const p of old) this.remove(p);
          this.flow.setCues(spec.cues || [], { show: spec.pencil !== false });
          this.flow.strips[1].mesh.visible = true;
          this.flow.update(0);
        },
      });
    } else {
      for (const p of old) this.remove(p);
      this.book.setPage('L', L);
      this.book.setPage('R', R);
      this.flow.setCues(spec.cues || [], { show: spec.pencil !== false });
      if (spec.open !== false) await Promise.all([this.book.open(2.4), this.stage.moveCamera(this.POSE.open, 2.6)]);
    }
    if (spec.cues) this.voice.preload(spec.cues);
    if (spec.preload) this.voice.preload(spec.preload);
  }

  // Close the book: everything folds flat into the pages, and the cover comes down.
  async closeBook(dur = 2.8) {
    this.hud.clearBubbles();
    await this.flatten(this.pieces.filter(p => p.visible && !p.o.parent && p.fold < 0.99), { dur: 0.8 });
    for (const p of this.pieces) { if (!p.o.parent) p.fold = 1; p.hover = false; p.update(0); }
    const L = this.composite('L'), R = this.composite('R');
    this.book.setPage('L', L); this.book.setPage('R', R);
    for (const p of this.pieces.slice()) this.remove(p);
    this.flow.clear();
    this.flow.setVisible(false);
    await Promise.all([this.book.close(dur), this.stage.moveCamera(this.POSE.closed, dur + 0.4)]);
    this.flow.setVisible(true);
  }

  // The page is done: its corner lifts, and the player turns it.
  async pageEnd() {
    await this.wait(0.6);
    await this.book.showCorner();
    const sig = this.turnSignal();
    let t = 0;
    const stop = this.stage.every(dt => {
      t += dt;
      if (this.idle > 10 && t > 6) { t = 0; this.cornerNudge = 1; this.sfx.fold(); }
    });
    await sig;
    stop();
    this.book.hideCorner();
  }

  // ---------------------------------------------------------------- tiles & pocket helpers
  tiles(list, opts) { this.hud.setTiles(list.map(t => typeof t === 'string' ? tileSpec(t) : t), opts); }
  give(item) { this.hud.addItem(typeof item === 'string' ? markItem(item) : item); this.sfx.sparkle(); }
  take(id) { this.hud.removeItem(id); }
  mark() { return this.hud.tiles.find(t => t.kind === 'mark'); }

  // Let the player swap the button's punctuation with marks from the pocket.
  // Resolves when the button's mark is one of `want`.
  async swapMark(want) {
    const wants = this._targets(want);
    for (;;) {
      const m = this.mark();
      if (m && wants.includes(m.text)) return m.text;
      const marks = this.hud.items.filter(i => i.kind === 'mark').map(i => i.id);
      const ev = await this.use(marks, [m?.id || 'mark']);
      const it = this.hud.items.find(i => i.id === ev.item);
      const old = m?.text;
      this.hud.removeItem(ev.item);
      this.hud.setText(m.id, it.label);
      if (old) this.hud.addItem(markItem(old));
    }
  }

  // ---------------------------------------------------------------- the loop
  _update(dt) {
    // hover follows the pointer as the camera breathes
    if (this.mouseInside && this.lastNdc) this._setHover(this.pick());
    this.idle += dt;
    for (const r of this.readers) this._inkUpTo(r, r.h.elapsed());
    this.flow.update(dt);
    this.hud.update();
    for (const p of this.pieces) p.update(dt);
    // hints: wiggle what the page is waiting for
    if (this.waiters.size && this.idle > HINT_AFTER && !this.readers.size) {
      this.hintT -= dt;
      if (this.hintT <= 0) { this.hintT = HINT_EVERY; this.hint(); }
    } else if (this.idle < 1) this.hintT = 0;
    if (this.auto) this._autoplay(dt);
  }
  hint() {
    for (const w of this.waiters) {
      if (!w.hint) continue;
      for (const p of w.targets || []) if (p?.poke) p.poke();
      for (const t of w.tiles || []) this.hud.wiggleTile(t);
      for (const i of w.items || []) this.hud.wiggleItem(i);
    }
  }
  // For tests: answer whatever the page is waiting for.
  _autoplay(dt) {
    for (const h of [...this.holds]) if (h.held() > 1.2) h.release();
    if (!this.waiters.size || this.readers.size) { this.autoT = 0; return; }
    this.autoT += dt;
    if (this.autoT < 0.8) return;
    this.autoT = 0;
    // pick any of the things the page is waiting for, so loops with wrong answers still move on
    const ws = [...this.waiters];
    const w = ws[Math.floor(Math.random() * ws.length)];
    const any = a => a?.length ? a[Math.floor(Math.random() * a.length)] : undefined;
    if (w.kind === 'click') this._emit({ type: 'click', piece: any(w.targets) });
    else if (w.kind === 'hold') this._emit({ type: 'press', piece: any(w.targets) });
    else if (w.kind === 'tile') this._emit({ type: 'tile', tile: any(w.tiles) });
    else if (w.kind === 'use') this._emit({ type: 'use', item: any(w.items), piece: any(w.targets), tile: any(w.tiles) });
    else if (w.kind === 'turn' || w.kind === 'cover') this._emit({ type: w.kind });
  }
}

export function tileSpec(t) {
  const marks = ['!', '?', '.', ',', '…'];
  if (marks.includes(t)) return { id: 'mark', text: t, kind: 'mark' };
  return { id: t.toLowerCase(), text: t, kind: 'word' };
}
export function markItem(m) {
  const names = { '!': 'bang', '?': 'ask', '.': 'stop', ',': 'comma', '…': 'dots' };
  return { id: 'mark-' + (names[m] || m), label: m, kind: 'mark' };
}
