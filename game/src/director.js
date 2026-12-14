// The director runs the pages: it builds spreads, listens to the player, and
// gives the scripts small async verbs: say, bark, click, turn.
// Everything the player does is a tap. Whatever the page is waiting for glows;
// a tap on it, or near it, or on something standing in front of it, counts.
// Nothing needs holding or dragging, and when several things glow, any order
// will do. A tap anywhere opens the cover, and turns a page once it is done.
import * as THREE from 'three';
import { Piece, rasterize } from './pieces.js';
import { PW, PD, TEX, makeCanvas, pageXY } from './book.js';
import { paintPaper, finishPaper } from './paper.js';
import { SCENES, sceneryPieces, paintGround } from './art/scenery.js';
import { groundKey, paintedGround, HARVEST, harvestGround } from './art/painted.js';
import { clamp } from './stage.js';

// The hint: after this long stuck (nothing done that the page wanted, not
// counting time while someone speaks), what the page wants glows and wiggles,
// and wiggles again every HINT_EVERY seconds. A finished page's corner nudges.
const HINT_AFTER = 30, HINT_EVERY = 6;
const NEAR_PX = 44;                     // a tap this close to a wanted thing (CSS px) counts as on it,
const NEAR_FRAC = 0.04;                 // or this much of the frame's height, if that's more

function visibleChain(o) {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}

// A promise you can call off. Cancelling removes its waiter.
function waitable(director, w) {
  let resolve;
  const p = new Promise(r => (resolve = r));
  w.t0 = director.stage.time;
  director.stuck = 0;               // something new is wanted: the hint clock starts again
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
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hovered = null;
    this.mouse = null;        // where a mouse is pointing (touch has no hover)
    this.stuck = 0;           // seconds waiting without progress (see HINT_AFTER)
    this.hintT = 0;
    this.auto = false;
    this.autoT = 0;
    this.clock = () => stage.time;
    this.age = 0;
    this.mood = 'morning';
    this.narrating = 0;

    const frame = stage.frame;
    frame.addEventListener('pointermove', e => { this.mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }; });
    frame.addEventListener('pointerleave', () => { this.mouse = null; this._setHover(null); });
    frame.addEventListener('pointerdown', e => this._down(e));
    frame.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => this._key(e));
    window.addEventListener('resize', () => lines.refit());
    stage.every(dt => this._update(dt));
  }

  // ---------------------------------------------------------------- what's wanted
  // Every piece a tap would answer, mapped to the target it counts as: the
  // targets themselves, and anything standing on them (the magnets on the fridge
  // count as the fridge, unless the magnets are a target of their own).
  wanted() {
    const m = new Map();
    for (const w of this.waiters) {
      if (w.kind !== 'click') continue;
      for (const p of w.targets) if (p.visible && visibleChain(p.root)) m.set(p, p);
    }
    if (!m.size) return m;
    for (const q of this.pieces) {
      if (m.has(q) || !q.visible) continue;
      for (let a = q.o.parent; a; a = a.o.parent) if (m.get(a) === a) { m.set(q, a); break; }
    }
    return m;
  }
  _has(kind) {
    const now = this.stage.time;
    for (const w of this.waiters) if (w.kind === kind && (kind !== 'turn' || now - w.t0 > 0.3)) return true;
    return false;
  }
  touchable(p) { return p.visible && p.clickable && !p.ghost && (p.fold < 0.55 || p.o.flatClick); }

  // Where a piece is on screen: the box around its solid card (frame pixels).
  rectOf(p) {
    const g = p.geom, s = p.solid || { u0: 0, u1: 1, v0: 0, v1: 1 };
    if (!g) return null;
    const x0 = -g.w / 2 + g.off[0], y0 = -g.h / 2 + g.off[1];
    p.body.updateWorldMatrix(true, false);
    const r = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
    for (const [u, v] of [[s.u0, s.v0], [s.u1, s.v0], [s.u0, s.v1], [s.u1, s.v1]]) {
      const q = this.stage.toScreen(p.body.localToWorld(new THREE.Vector3(x0 + u * g.w, y0 + v * g.h, 0)));
      r.l = Math.min(r.l, q.x); r.r = Math.max(r.r, q.x); r.t = Math.min(r.t, q.y); r.b = Math.max(r.b, q.y);
    }
    return r;
  }
  // The box around a target and everything standing on it.
  _targetRect(target, want) {
    let r = null;
    for (const [q, t] of want) {
      if (t !== target) continue;
      const b = this.rectOf(q);
      if (!b) continue;
      r = r ? { l: Math.min(r.l, b.l), t: Math.min(r.t, b.t), r: Math.max(r.r, b.r), b: Math.max(r.b, b.b) } : b;
    }
    return r;
  }

  // What a tap at this point (client pixels) means. A wanted thing wins: a tap
  // on it, even through something in front of it, or near enough to it. Failing
  // that, the first thing the tap lands on, to poke.
  pickAt(cx, cy) {
    const rect = this.stage.canvas.getBoundingClientRect();
    this.ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.stage.camera);
    const want = this.wanted();
    let first = null;
    for (const h of this.ray.intersectObjects([this.book.popups], true)) {
      const o = h.object;
      if (!visibleChain(o)) continue;
      const p = o.userData.piece;
      if (!p || !p.solidAt(h.uv, o.userData.isBack)) continue;
      if (want.has(p)) return { piece: want.get(p), wanted: true };
      if (!first && this.touchable(p)) first = p;
    }
    // a near miss on a wanted thing is a hit
    if (want.size) {
      const x = (cx - rect.left) * this.stage.width / rect.width, y = (cy - rect.top) * this.stage.height / rect.height;
      const reach = Math.max(NEAR_PX * this.stage.width / rect.width, NEAR_FRAC * this.stage.height);
      let best = null, bestD = reach;
      for (const [p, t] of want) {
        if (p !== t) continue;
        const r = this._targetRect(t, want);
        if (!r) continue;
        const dx = Math.max(r.l - x, 0, x - r.r), dy = Math.max(r.t - y, 0, y - r.b);
        const dist = Math.hypot(dx, dy);
        if (dist <= bestD) { best = t; bestD = dist; }
      }
      if (best) return { piece: best, wanted: true };
    }
    return first ? { piece: first, wanted: false } : null;
  }

  // ---------------------------------------------------------------- input
  _down(e) {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const rect = this.stage.frame.getBoundingClientRect();
    if (this.coverActive && this._has('cover')) { this._ripple(e, rect, true); this._emit({ type: 'cover' }); return; }
    if (this._has('turn')) { this._ripple(e, rect, true); this._emit({ type: 'turn' }); return; }
    const hit = this.pickAt(e.clientX, e.clientY);
    this._ripple(e, rect, !!hit?.wanted);
    if (hit?.wanted) { this._progress(); this._emit({ type: 'click', piece: hit.piece }); return; }
    // anything else just wobbles: a miss doesn't bring the hint any sooner
    if (hit) this.defaultPoke(hit.piece);
  }
  _progress() { this.stuck = 0; this.hintT = 0; }
  // A little ring where the finger came down, so every tap is answered.
  _ripple(e, rect, warm) {
    const r = document.createElement('div');
    r.className = 'tap' + (warm ? ' warm' : '');
    r.style.left = (e.clientX - rect.left) + 'px';
    r.style.top = (e.clientY - rect.top) + 'px';
    this.stage.frame.appendChild(r);
    setTimeout(() => r.remove(), 700);
  }
  _key(e) {
    if (e.target?.closest?.('button, input')) return;
    if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (this.coverActive && this._has('cover')) { this._emit({ type: 'cover' }); return; }
    if (this._has('turn')) { this._emit({ type: 'turn' }); return; }
    // the keyboard taps the first thing that's glowing
    for (const w of this.waiters) {
      const p = w.kind === 'click' && w.targets.find(t => t.visible);
      if (p) { this._progress(); this._emit({ type: 'click', piece: p }); return; }
    }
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

  _setHover(hit) {
    const p = hit?.piece || null;
    if (this.hovered && this.hovered !== p) this.hovered.hover = false;
    this.hovered = p;
    if (p) p.hover = true;
    const anywhere = (this.coverActive && this._has('cover')) || this._has('turn');
    this.book.cornerHover = this._has('turn') && !!this.mouse;
    this.book.coverHover = this.coverActive && this.mouse ? 1 : 0;
    this.stage.frame.classList.toggle('pointing', !!hit || (anywhere && !!this.mouse));
  }

  // ---------------------------------------------------------------- waits
  _targets(t) { return (Array.isArray(t) ? t : [t]).filter(Boolean); }

  // Wait for a tap on one of these pieces (or anything standing on them).
  // Resolves to the piece. They glow while they're wanted, unless glow is false.
  click(targets, { hint = true, glow = true } = {}) {
    const ts = this._targets(targets);
    return waitable(this, { kind: 'click', targets: ts, hint, glow, match: ev => ev.type === 'click' && ts.includes(ev.piece), value: ev => ev.piece });
  }
  // n taps on these pieces, running fn(i, piece) after each.
  async taps(targets, n, fn) {
    for (let i = 0; i < n; i++) { const p = await this.click(targets); await fn?.(i, p); }
  }
  turnSignal() { return waitable(this, { kind: 'turn', hint: false, match: ev => ev.type === 'turn' }); }
  coverSignal() { return waitable(this, { kind: 'cover', hint: false, match: ev => ev.type === 'cover' }); }

  // The first of several waits; the rest are called off. Resolves to { i, v }.
  async race(waits) {
    const r = await Promise.race(waits.map((w, i) => w.then(v => ({ i, v }))));
    waits.forEach((w, j) => { if (j !== r.i) w.cancel?.(); });
    return r;
  }
  // Wait for all of these taps, in any order, running each reaction as it happens.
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
    const i = this.pieces.indexOf(p);
    if (i >= 0) this.pieces.splice(i, 1);
    if (this.hovered === p) this.hovered = null;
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
    paintPaper(ctx, TEX.w, TEX.h, { side, tint: spec.tint, finish: false });
    const xy = (x, z) => pageXY(side, x, z);
    if (spec.ground) {
      // a painted ground if there is one (art/painted.js), else the drawn one
      const key = groundKey(spec.ground, side);
      const painted = await paintedGround(key);
      if (painted) ctx.drawImage(painted.img, 0, 0, TEX.w, TEX.h);
      else paintGround(ctx, { W: TEX.w, H: TEX.h, side, xy }, spec.ground);
      if (HARVEST && !painted) harvestGround(key, c, spec.ground, side);
    }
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
    finishPaper(ctx, TEX.w, TEX.h, { side, age: spec.age ?? this.age, seed: spec.seed || 1, printed: !!spec.ground });
    return c;
  }

  // The scenery of a spread (see art/scenery.js): backdrops, hills and tufts,
  // built while the page turns and standing up once it has landed.
  async _buildScenery(scene) {
    if (!scene) return [];
    return Promise.all(sceneryPieces(scene).map(async o => {
      const p = new Piece(this.book, Object.assign({ click: false, fall: 'forward' }, o));
      p.scenery = true;
      await p.build();
      p.setVisible(false);
      return p;
    }));
  }
  _raiseScenery(ps) {
    this.pieces.unshift(...ps);
    ps.forEach((p, i) => this.wait(0.05 + i * 0.07).then(() => { if (!p.front) return; p.setVisible(true); p.rise(0.9); }));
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
    const items = list.map(p => { p.front.getWorldPosition(v); return { p, y: v.y - (p.scenery ? 10 : 0) }; }).sort((a, b) => a.y - b.y);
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
    if (!spec.keepText) this.lines.clear({ keepPinned: !!spec.keepPinned });
    if (spec.age != null) this.age = spec.age;
    const scene = spec.scene ? SCENES[spec.scene] : null;
    if (spec.scene && !scene) console.warn('no such scene:', spec.scene);
    const ground = side => scene ? { ground: (side === 'L' ? scene.groundL : scene.groundR) || scene.ground } : {};
    let [L, R, scenery] = await Promise.all([
      this.makePage('L', Object.assign(ground('L'), spec.left || {})),
      this.makePage('R', Object.assign(ground('R'), spec.right || {})),
      this._buildScenery(scene),
    ]);
    if (spec.mood && spec.mood !== this.mood) { this.mood = spec.mood; this.stage.setMood(spec.mood, spec.moodTime ?? 2.5); }
    const old = this.pieces.slice();
    if (this.book.openAmount > 0.5) {
      await this.flatten(old.filter(p => p.visible && !p.o.parent && p.fold < 0.99));
      for (const p of old) { if (!p.o.parent) p.fold = 1; p.hover = false; p.call = 0; p.callGlow = 0; p.halo0 = 0; p.haloK = 0; p.update(0); }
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
      if (spec.open !== false) {
        const opening = Promise.all([this.book.open(2.4), this.stage.moveCamera(this.POSE.open, 2.6)]);
        const sc = scenery;
        this.wait(1.7).then(() => this._raiseScenery(sc));
        await opening;
        scenery = null;
      }
    }
    if (scenery) this._raiseScenery(scenery);
    if (spec.cues) this.voice.preload(spec.cues);
    if (spec.preload) this.voice.preload(spec.preload);
  }

  // Close the book: everything folds flat into the pages, and the cover comes down.
  async closeBook(dur = 2.8) {
    await this.flatten(this.pieces.filter(p => p.visible && !p.o.parent && p.fold < 0.99), { dur: 0.8 });
    for (const p of this.pieces) { if (!p.o.parent) p.fold = 1; p.hover = false; p.call = 0; p.callGlow = 0; p.halo0 = 0; p.haloK = 0; p.update(0); }
    const L = this.composite('L'), R = this.composite('R');
    this.book.setPage('L', L); this.book.setPage('R', R);
    for (const p of this.pieces.slice()) this.remove(p);
    await Promise.all([this.book.close(dur), this.stage.moveCamera(this.POSE.closed, dur + 0.4)]);
  }

  // The page is done: its corner lifts, and a tap anywhere turns it.
  async pageEnd() {
    await this.wait(0.6);
    await this.book.showCorner();
    const sig = this.turnSignal();
    let t = 0;
    const stop = this.stage.every(dt => {
      t += dt;
      if (this.stuck > HINT_AFTER && t > HINT_EVERY) { t = 0; this.book.nudgeCorner(); this.sfx.fold(); }
    });
    await sig;
    stop();
    this.book.hideCorner();
  }

  // ---------------------------------------------------------------- the loop
  _update(dt) {
    if (!this.readers.size && this.waiters.size) this.stuck += dt;
    for (const r of this.readers) this._inkUpTo(r, r.h.elapsed());
    this.lines.update(dt);
    this._glow(dt);
    // hover follows the mouse as the camera breathes
    if (this.mouse) this._setHover(this.pickAt(this.mouse.x, this.mouse.y));
    for (const p of this.pieces) p.update(dt);
    // hints: wiggle what the page is waiting for
    if (this._has('click') && this.stuck > HINT_AFTER && !this.readers.size) {
      this.hintT -= dt;
      if (this.hintT <= 0) { this.hintT = HINT_EVERY; this.hint(); }
    }
    if (this.auto) this._autoplay(dt);
  }
  // Once the player is stuck, wanted things glow warm, softly pulsing, with
  // anything standing on them, and the things themselves get a gold halo.
  _glow(dt) {
    const now = this.stage.time;
    const want = new Map(), own = new Set();
    for (const w of this.waiters) {
      if (w.kind !== 'click' || w.glow === false) continue;
      const k = clamp((this.stuck - HINT_AFTER) / 0.8);
      for (const p of w.targets) { want.set(p, Math.max(want.get(p) || 0, k)); own.add(p); }
    }
    for (const q of this.pieces) {
      if (want.has(q)) continue;
      for (let a = q.o.parent; a; a = a.o.parent) if (want.has(a)) { want.set(q, want.get(a)); break; }
    }
    const pulse = 0.11 + 0.07 * Math.sin(now * 3.4);
    const halo = 0.62 + 0.3 * Math.sin(now * 3.4);
    for (const p of this.pieces) {
      const k = want.get(p) || 0;
      p.call = (p.call || 0) + (k - (p.call || 0)) * Math.min(1, dt * 5);
      p.flash = Math.max(0, (p.flash || 0) - dt * 1.4);
      p.callGlow = p.call * pulse + p.flash * 0.22;
      const hk = own.has(p) ? k : 0;
      p.halo0 = (p.halo0 || 0) + (hk - (p.halo0 || 0)) * Math.min(1, dt * 5);
      p.haloK = p.halo0 * halo + (own.has(p) ? p.flash * 0.5 : 0);
    }
  }
  hint() {
    const want = this.wanted();
    for (const w of this.waiters) {
      if (w.kind !== 'click' || !w.hint) continue;
      for (const p of w.targets) if (p.visible) p.poke();
    }
    for (const q of want.keys()) q.flash = 1;
  }
  // For tests: answer whatever the page is waiting for.
  _autoplay(dt) {
    if (!this.waiters.size || this.readers.size) { this.autoT = 0; return; }
    this.autoT += dt;
    if (this.autoT < 0.8) return;
    this.autoT = 0;
    // pick any of the things the page is waiting for
    const ws = [...this.waiters];
    const w = ws[Math.floor(Math.random() * ws.length)];
    if (w.kind === 'click') {
      const ts = w.targets.filter(p => p.visible);
      if (ts.length) this._emit({ type: 'click', piece: ts[Math.floor(Math.random() * ts.length)] });
    } else if (w.kind === 'turn' || w.kind === 'cover') this._emit({ type: w.kind });
  }
}
