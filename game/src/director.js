// The director runs the pages: it builds spreads, listens to the player, and
// gives the scripts small async verbs: say, bark, click, hold, use, turn.
// Everything the player does happens in the book: point at things, press
// them, hold them, and pick things up and carry them to where they belong.
import * as THREE from 'three';
import { Piece, rasterize } from './pieces.js';
import { PW, PD, YS, TEX, makeCanvas, pageXY } from './book.js';
import { paintPaper } from './paper.js';
import { ease, clamp, lerp } from './stage.js';

const HINT_AFTER = 14, HINT_EVERY = 8;
const CARRY_Y = 0.2;      // how high a carried thing floats over the page
const DRAG_PX = 14;       // a press that moves this far is a drag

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
  constructor({ stage, book, hud, voice, sfx, lines }) {
    Object.assign(this, { stage, book, hud, voice, sfx, lines });
    this.pieces = [];
    this.waiters = new Set();
    this.readers = new Set();
    this.holds = new Set();
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hovered = null;
    this.idle = 0;
    this.hintT = 0;
    this.auto = false;
    this.autoT = 0;
    this.clock = () => stage.time;
    this.age = 0;
    this.mood = 'morning';
    this.mouseInside = false;
    this.carried = null;      // { p, home, k, t, target }
    this.narrating = 0;

    const frame = stage.frame;
    frame.addEventListener('pointermove', e => { this.mouseInside = true; this._move(e); });
    frame.addEventListener('pointerleave', () => { this.mouseInside = false; this._setHover(null); });
    frame.addEventListener('pointerdown', e => this._down(e));
    window.addEventListener('pointerup', e => this._up(e));
    frame.addEventListener('contextmenu', e => { e.preventDefault(); if (this.carried) this.putBack(); });
    window.addEventListener('keydown', e => this._key(e));
    window.addEventListener('resize', () => lines.refit());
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
        continue;                        // a ghost, or the thing you're carrying: look through it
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
    if (this.hovered && this.hovered !== p) { this.hovered.hover = false; this.hovered.lit = false; }
    this.hovered = p;
    if (p) {
      p.hover = true;
      // carrying something: what it belongs to lights up
      p.lit = !!this.carried && this._accepts(this.carried.p, p);
    }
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
    this.press = { x: e.clientX, y: e.clientY };
    if (this.carried) {
      // put it down where it belongs, or back where it came from
      if (!hit) { this.putBack(); return; }
      if (hit.action) { this.putBack(); this._emit({ type: hit.action }); return; }
      this._useOn(hit.piece);
      return;
    }
    if (!hit) return;
    if (hit.action === 'turn' || hit.action === 'cover') {
      this._emit({ type: hit.action });
      return;
    }
    const p = hit.piece;
    if (p.o.carry && this._wanted(p)) { this.pickUp(p); this.press.picked = p; return; }
    const used = this._emit({ type: 'press', piece: p, art: hit.art });
    const clicked = this._emit({ type: 'click', piece: p, art: hit.art });
    if (!used && !clicked) this.defaultPoke(p);
  }
  _up(e) {
    for (const h of [...this.holds]) h.release();
    const pr = this.press;
    this.press = null;
    // dragged something and let go: over where it belongs, or not
    if (pr?.picked && this.carried?.p === pr.picked && Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > DRAG_PX) {
      this._ndc(e);
      const hit = this.pick();
      if (!(hit?.piece && this._useOn(hit.piece, { quiet: true }))) this.putBack();
    }
  }
  _key(e) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
      if (this.book.corner.visible) { e.preventDefault(); this._emit({ type: 'turn' }); }
      else if (this.coverActive) { e.preventDefault(); this._emit({ type: 'cover' }); }
    }
    if (e.key === 'Escape' && this.carried) this.putBack();
  }
  _emit(ev) {
    let used = false, consume = false;
    for (const w of [...this.waiters]) {
      if (w.match(ev)) {
        used = true;
        if (w.kind === 'use') consume = consume || w.consume;
        w.resolve(w.value ? w.value(ev) : ev);
      }
    }
    if (used && ev.type === 'use') this._settle(ev.item, consume);
    return used;
  }

  defaultPoke(p) {
    p.poke();
    if (p.o.poke) p.o.poke(p, this);
    else this.sfx.poke();
  }

  // ---------------------------------------------------------------- carrying
  // A piece made with { carry: true } can be picked up while a use() wants it.
  _wanted(p) { for (const w of this.waiters) if (w.kind === 'use' && w.items.includes(p.id)) return true; return false; }
  _accepts(item, target) { for (const w of this.waiters) if (w.kind === 'use' && w.items.includes(item.id) && w.targets.includes(target)) return true; return false; }

  pickUp(p) {
    const home = {
      parent: p.root.parent, pos: p.root.position.clone(), rot: p.root.rotation.clone(),
      fold: p.fold, lift: p.lift, slide: p.slide.slice(), spin: p.spin, tilt: p.tilt, scale: p.body.scale.x,
      clickable: p.clickable, glow: p.glow || 0, visible: p.visible,
    };
    // lift it off its page into the air above the book, where it can follow the pointer
    const w = new THREE.Vector3();
    p.body.updateWorldMatrix(true, false);
    p.root.getWorldPosition(w);
    this.book.popups.worldToLocal(w);
    this.book.popups.add(p.root);
    p.root.position.copy(w);
    p.root.rotation.set(0, 0, 0);
    Object.assign(p, { fold: 0, tilt: -0.32, lift: 0, slide: [0, 0], spin: 0, clickable: false, glow: 0.1 });
    const h = p.size?.h || 0.1;
    this.carried = { p, home, k: clamp(0.15 / h, 1, 2.6), t: 0, target: null };
    this.stage.frame.classList.add('carrying');
    this.sfx.pop();
    p.poke();
  }
  _carryUpdate(dt) {
    const c = this.carried;
    if (!c) return;
    const p = c.p;
    c.t += dt;
    if (this.lastNdc) {
      // where the pointer meets a sheet of air a little above the page
      this.ray.setFromCamera(this.lastNdc, this.stage.camera);
      const g = this.book.group;
      g.updateMatrixWorld();
      this.plane.constant = -(g.position.y + YS + CARRY_Y);
      const at = new THREE.Vector3();
      if (this.ray.ray.intersectPlane(this.plane, at)) {
        this.book.popups.worldToLocal(at);
        at.x = clamp(at.x, -PW - 0.05, PW + 0.05);
        at.z = clamp(at.z, -PD / 2 - 0.05, PD / 2 + 0.12);
        at.y -= (p.size?.h || 0.1) * c.k * 0.55;   // the pointer holds it by the middle
        c.target = at;
      }
    }
    if (c.target) p.root.position.lerp(c.target, Math.min(1, dt * 14));
    p.body.scale.setScalar(lerp(p.body.scale.x, c.k, Math.min(1, dt * 8)));
    p.lift = Math.sin(c.t * 3.1) * 0.006;
  }
  // Try to put the carried thing on a piece. True if something wanted it there.
  _useOn(target, { quiet = false } = {}) {
    const c = this.carried;
    if (!c) return false;
    const ev = { type: 'use', item: c.p.id, piece: target };
    if (this._emit(ev)) return true;
    if (!quiet) { target.poke(); c.p.poke(); this.sfx.poke(); }
    return false;
  }
  // After a use: the thing is gone (consumed), or goes back where it lives.
  _settle(id, consume) {
    const c = this.carried;
    if (c && c.p.id === id) {
      if (consume) { this._endCarry(); c.p.setVisible(false); this._restore(c.p, c.home); c.p.setVisible(false); }
      else this.putBack();
      return;
    }
    if (consume) this.pieces.find(q => q.id === id && q.o.carry)?.setVisible(false);
  }
  _endCarry() {
    this.carried = null;
    this.stage.frame.classList.remove('carrying');
    if (this.hovered) this.hovered.lit = false;
  }
  // Back where it came from.
  putBack() {
    const c = this.carried;
    if (!c) return Promise.resolve();
    this._endCarry();
    const { p, home } = c;
    const to = home.pos.clone();
    home.parent.updateWorldMatrix(true, false);
    home.parent.localToWorld(to);
    this.book.popups.worldToLocal(to);
    const from = p.root.position.clone(), k0 = p.body.scale.x;
    p.lift = 0;
    this.sfx.fold();
    c.returning = true;
    return this.stage.animate(0.3, t => { p.root.position.lerpVectors(from, to, t); p.body.scale.setScalar(lerp(k0, home.scale, t)); }, ease.inOut)
      .then(() => this._restore(p, home));
  }
  _restore(p, home) {
    home.parent.add(p.root);
    p.root.position.copy(home.pos);
    p.root.rotation.copy(home.rot);
    Object.assign(p, { fold: home.fold, lift: home.lift, slide: home.slide, spin: home.spin, tilt: home.tilt, clickable: home.clickable, glow: home.glow, lit: false });
    p.body.scale.setScalar(home.scale);
    p.update(0);
  }
  _dropNow() {
    const c = this.carried;
    if (!c) return;
    this._endCarry();
    this._restore(c.p, c.home);
  }

  // ---------------------------------------------------------------- waits
  _targets(t) { return (Array.isArray(t) ? t : [t]).filter(Boolean); }

  // Wait for a click on one of these pieces. Resolves to the piece.
  click(targets, { hint = true } = {}) {
    const ts = this._targets(targets);
    return waitable(this, { kind: 'click', targets: ts, hint, match: ev => ev.type === 'click' && ts.includes(ev.piece), value: ev => ev.piece });
  }
  // Wait for a press on a piece; resolves to { piece, released: Promise, held(): seconds, down }.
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
  // Wait for the player to carry one of these things to one of these pieces.
  // Things are pieces made with { carry: true }. consume: it disappears into the
  // target (default); otherwise it goes back where it lives.
  use(items, targets, { consume = true, hint = true } = {}) {
    const its = this._targets(items);
    const ids = its.map(i => (typeof i === 'string' ? i : i.id));
    const ts = this._targets(targets);
    return waitable(this, {
      kind: 'use', items: ids, itemPieces: its.filter(i => typeof i !== 'string'), targets: ts, consume, hint,
      match: ev => ev.type === 'use' && ids.includes(ev.item) && ts.includes(ev.piece),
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
  // Narration: plays a cue, and its words float above the book, inking in as
  // they are said. opts: keep (don't fade), trimEnd (leave off the last mark),
  // morph ({ line: [words] } shown first, flipping as each is said), pinLast.
  async say(id, { volume = 1, keep = false, trimEnd = false, morph = null, pinLast = false } = {}) {
    const cue = this.voice.cue(id);
    if (!cue) { console.warn('missing cue', id); return; }
    this.lines.begin(id, cue, { kind: 'narr', speaker: 'narrator', keep, trimEnd, morph, pinLast });
    this.narrating++;
    try {
      const h = await this.voice.play(id, { volume, clock: this.clock });
      if (!h) return;
      const r = { h, id, cue, l: 0, w: 0 };
      this.readers.add(r);
      this.speaking = h;
      await h.done;
      this.readers.delete(r);
      this._inkUpTo(r, Infinity);
      if (this.speaking === h) this.speaking = null;
    } finally {
      this.narrating--;
      this.lines.done(id);
    }
  }
  _inkUpTo(r, t) {
    const lines = r.cue.lines;
    while (r.l < lines.length) {
      const words = lines[r.l].words;
      if (r.w >= words.length) { r.l++; r.w = 0; continue; }
      if (words[r.w][2] > t) break;
      this.lines.ink(r.id, r.l, r.w);
      r.w++;
    }
  }

  // A character's line: it floats up with the rest, in their colour, and the
  // one saying it wobbles as they talk. ambient: skipped if the narrator is talking.
  async bark(id, piece, { wait = true, cls = '', volume = 1, hold = 0.4, ambient = false } = {}) {
    const cue = this.voice.cue(id);
    if (!cue) { console.warn('missing cue', id); return; }
    if (ambient && this.narrating) return;
    const run = (async () => {
      this.lines.begin(id, cue, { kind: 'talk', speaker: cue.speaker, cls });
      if (piece?.visible) piece.poke();
      const h = await this.voice.play(id, { volume, clock: this.clock });
      if (h) {
        const r = { h, id, cue, l: 0, w: 0 };
        this.readers.add(r);
        let t = 0;
        const stop = this.stage.every(dt => { t += dt; if (t > 0.8) { t = 0; if (piece?.visible) piece.poke(); } });
        await h.done;
        stop();
        this.readers.delete(r);
        this._inkUpTo(r, Infinity);
      }
      this.lines.done(id);
      await this.wait(hold);
    })();
    if (wait) await run;
    return run;
  }

  // Where a piece is on screen (frame pixels), for words that fly up out of it.
  screenOf(piece, at) {
    const v = at ? piece.artPoint(at[0], at[1]) : piece.topPoint();
    return this.stage.toScreen(v);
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
    if (this.carried?.p === p) this._dropNow();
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

  // Everything on one side of the open book as a flat picture: the page and
  // its pop-ups folded flat.
  composite(side) {
    const c = makeCanvas(TEX.w, TEX.h);
    const ctx = c.getContext('2d');
    ctx.drawImage(this.book.pageCanvas(side), 0, 0);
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
  // spec: { left, right (page specs), cues (to preload), mood, age, keepText }
  async spread(spec = {}) {
    this._dropNow();
    if (!spec.keepText) this.lines.clear({ keepPinned: !!spec.keepPinned });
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
      await this.book.turn({
        front, back, dur: spec.turnTime ?? 1.5,
        onCover: () => {
          for (const p of old) if (this.sideOf(p) === 'R') p.setVisible(false);
          this.book.setPage('R', R);
        },
        onLand: () => {
          this.book.setPage('L', L);
          for (const p of old) this.remove(p);
        },
      });
    } else {
      for (const p of old) this.remove(p);
      this.book.setPage('L', L);
      this.book.setPage('R', R);
      if (spec.open !== false) await Promise.all([this.book.open(2.4), this.stage.moveCamera(this.POSE.open, 2.6)]);
    }
    if (spec.cues) this.voice.preload(spec.cues);
    if (spec.preload) this.voice.preload(spec.preload);
  }

  // Close the book: everything folds flat into the pages, and the cover comes down.
  async closeBook(dur = 2.8) {
    this._dropNow();
    await this.flatten(this.pieces.filter(p => p.visible && !p.o.parent && p.fold < 0.99), { dur: 0.8 });
    for (const p of this.pieces) { if (!p.o.parent) p.fold = 1; p.hover = false; p.update(0); }
    const L = this.composite('L'), R = this.composite('R');
    this.book.setPage('L', L); this.book.setPage('R', R);
    for (const p of this.pieces.slice()) this.remove(p);
    await Promise.all([this.book.close(dur), this.stage.moveCamera(this.POSE.closed, dur + 0.4)]);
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

  // ---------------------------------------------------------------- the loop
  _update(dt) {
    // hover follows the pointer as the camera breathes
    if (this.mouseInside && this.lastNdc) this._setHover(this.pick());
    this.idle += dt;
    for (const r of this.readers) this._inkUpTo(r, r.h.elapsed());
    this.lines.update(dt);
    this._carryUpdate(dt);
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
      // a thing to carry: first the thing, then (once it's in hand) where it goes
      if (w.kind === 'use' && !(this.carried && w.items.includes(this.carried.p.id))) {
        for (const p of w.itemPieces) if (p.visible) p.poke();
        continue;
      }
      for (const p of w.targets || []) if (p?.poke) p.poke();
    }
  }
  // For tests: answer whatever the page is waiting for.
  _autoplay(dt) {
    for (const h of [...this.holds]) {
      h.autoFor ??= 0.35 + Math.random() * 1.2;
      if (h.held() > h.autoFor) h.release();
    }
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
    else if (w.kind === 'use') this._emit({ type: 'use', item: any(w.items), piece: any(w.targets) });
    else if (w.kind === 'turn' || w.kind === 'cover') this._emit({ type: w.kind });
  }
}
