// The director runs the pages: it builds spreads, listens to the reader, and
// gives the scripts small async verbs: say, bark, click, pull, lift, turn.
// The book is worked by hand, like a real one. The reader takes hold of the
// cover or a page and drags it over, and the next spread's pop-ups stand up as
// its pages open. After that nothing on the page moves by itself: the reader
// pulls the tabs, lifts the flaps and turns the wheels. A tap still does
// something: it pulls a tab or lifts a flap all the way, pokes a character,
// or answers whatever the page is waiting for. The keyboard turns pages.
// Whatever the page wants glows once the reader has been stuck a while.
import * as THREE from 'three';
import { Piece, rasterize, LAYER_ALPHA } from './pieces.js';
import { PW, PD, TEX, YS, makeCanvas, pageXY } from './book.js';
import { PullTab, Flap, Wheel, tabArt } from './movables.js';
import { paintPaper, finishPaper } from './paper.js';
import { SCENES, sceneryPieces, paintGround } from './art/scenery.js';
import { groundKey, paintedGround, paintedFile, HARVEST, harvestGround } from './art/painted.js';
import { clamp } from './stage.js';

// The hint: after this long stuck (nothing done that the page wanted, not
// counting time while someone speaks), what the page wants glows and wiggles,
// and wiggles again every HINT_EVERY seconds.
const HINT_AFTER = 30, HINT_EVERY = 6;
const TURN_HINT_AFTER = 8;              // a page that could be turned shows a hand turning it after this long
const NEAR_PX = 44;                     // a tap this close to a wanted thing (CSS px) counts as on it,
const NEAR_FRAC = 0.04;                 // or this much of the frame's height, if that's more
const DRAG_PX = 7;                      // a press that moves further than this is a drag, not a tap
const DEG = Math.PI / 180;
// Backdrops stand at the back of the spread on a shallow V-fold: the crease at
// the spine, each half leaning back toward its far corner.
const BACKDROP = { alpha: LAYER_ALPHA, z: -0.272, k: 0.93 };
// Where to look at a card for the window's light (see _lightKeys): across it and
// up it, the top row (faces) mattering most.
const LIGHT_GRID = [];
for (const [fv, k] of [[0.8, 1.4], [0.5, 1], [0.2, 0.7]]) for (const fu of [0.25, 0.5, 0.75]) LIGHT_GRID.push([fu, fv, k]);

function visibleChain(o) {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}
function release(c) { if (c) { c.width = 0; c.height = 0; } }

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
    this.movables = new Set();
    this.waiters = new Set();
    this.readers = new Set();
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hovered = null;
    this.mouse = null;        // where a mouse is pointing (touch has no hover)
    this.press = null;        // the pointer that is down, and what it has hold of
    this.stuck = 0;           // seconds waiting without progress (see HINT_AFTER)
    this.hintT = 0;
    this.auto = false;
    this.autoT = 0;
    this.clock = () => stage.time;
    this.age = 0;
    this.mood = 'morning';
    this.narrating = 0;
    this.building = null;     // the spread being made, not yet turned to
    this.turnIdle = 0;

    const frame = stage.frame;
    frame.addEventListener('pointerdown', e => this._down(e));
    frame.addEventListener('pointermove', e => this._move(e));
    frame.addEventListener('pointerup', e => this._up(e));
    frame.addEventListener('pointercancel', e => this._up(e, true));
    frame.addEventListener('pointerleave', () => { if (!this.press) { this.mouse = null; this._setHover(null); } });
    frame.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => this._key(e));
    window.addEventListener('resize', () => lines.refit());
    this.book.onTurnStart = t => this._turnStarted(t);
    stage.every(dt => this._update(dt));

    // a hand that shows how to turn a page, if nobody has
    this.handEl = document.createElement('div');
    this.handEl.className = 'turnhand';
    frame.appendChild(this.handEl);
  }

  // ---------------------------------------------------------------- what's wanted
  // Every piece a tap would answer, mapped to the target it counts as: the
  // targets themselves, and anything standing on them (the magnets on the fridge
  // count as the fridge, unless the magnets are a target of their own).
  wanted() {
    const m = new Map();
    for (const w of this.waiters) {
      if (w.kind !== 'click' && w.kind !== 'move') continue;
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
    for (const w of this.waiters) if (w.kind === kind) return true;
    return false;
  }
  touchable(p) { return p.visible && p.clickable && !p.ghost && (p.fold < 0.55 || p.o.flatClick); }

  // Where a piece is on screen: the box around its solid card (frame pixels).
  // A pull-tab's strip lies inside the page: only its head, out past the
  // edge, is there to take hold of.
  rectOf(p) {
    const g = p.geom;
    let s = p.solid || { u0: 0, u1: 1, v0: 0, v1: 1 };
    if (!g) return null;
    if (p.o.outside && p.mount === 'flat') s = { ...s, v1: Math.min(s.v1, s.v0 + p.o.outside / g.h) };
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
      if (t !== target || q.o.handle === false) continue;
      const b = this.rectOf(q);
      if (!b) continue;
      r = r ? { l: Math.min(r.l, b.l), t: Math.min(r.t, b.t), r: Math.max(r.r, b.r), b: Math.max(r.b, b.b) } : b;
    }
    return r;
  }

  // Frame pixels of a pointer event.
  _px(e) {
    const rect = this.stage.frame.getBoundingClientRect();
    return [(e.clientX - rect.left) * this.stage.width / rect.width, (e.clientY - rect.top) * this.stage.height / rect.height];
  }
  _cast(fx, fy) {
    this.ndc.set(fx / this.stage.width * 2 - 1, -(fy / this.stage.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.stage.camera);
    return this.ray.intersectObjects([this.book.group], true).filter(h => visibleChain(h.object) && !h.object.userData.noPick);
  }
  // Everything under the pointer: the first solid piece, a movable, a wanted
  // thing, and the page or cover the reader could turn, if it's there.
  _probe(fx, fy) {
    const hits = this._cast(fx, fy);
    const want = this.wanted();
    const out = { piece: null, wanted: null, movable: null, turn: null };
    for (const h of hits) {
      const o = h.object, p = o.userData.piece;
      if (p) {
        if (!p.solidAt(h.uv)) continue;
        // (a figure riding on a strip is not a handle for it: o.handle false)
        let m = null;
        for (let a = p; a && !m && a.o.handle !== false; a = a.o.parent) m = a.movable && this.movables.has(a.movable) ? a.movable : null;
        if (m && !out.movable && !out.wanted) out.movable = { m, hit: h };
        if (want.has(p) && !out.wanted) out.wanted = want.get(p);
        if (!out.piece && this.touchable(p)) out.piece = p;
        continue;
      }
      if (!out.turn && this.book.turn && this.book.turnable(o)) out.turn = h;
      // a page or the cover in the way: nothing behind it counts
      if (o.userData.page || this.book.coverMeshes.includes(o) || o === this.book.spine) break;
    }
    // a near miss on a wanted thing counts as a hit on it
    if (!out.wanted && !out.movable && want.size) {
      const rect = this.stage.frame.getBoundingClientRect();
      const reach = Math.max(NEAR_PX * this.stage.width / rect.width, NEAR_FRAC * this.stage.height);
      let best = null, bestD = reach;
      for (const [p, t] of want) {
        if (p !== t) continue;
        const r = this._targetRect(t, want);
        if (!r) continue;
        const dx = Math.max(r.l - fx, 0, fx - r.r), dy = Math.max(r.t - fy, 0, fy - r.b);
        const dist = Math.hypot(dx, dy);
        if (dist <= bestD) { best = t; bestD = dist; }
      }
      if (best) {
        out.wanted = best;
        // and a press near a wanted tab, flap or wheel takes hold of it
        let m = null;
        for (let a = best; a && !m; a = a.o.parent) m = a.movable && this.movables.has(a.movable) ? a.movable : null;
        if (m) {
          const e = m.p.ext || { x0: 0, x1: 0, y0: 0, y1: 0 };
          m.p.root.updateWorldMatrix(true, true);
          out.movable = { m, hit: { point: m.p.body.localToWorld(new THREE.Vector3((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, 0)), near: true } };
        }
      }
    }
    return out;
  }
  // (for the tests) what a tap at this point, in client pixels, would mean
  pickAt(cx, cy) {
    const rect = this.stage.frame.getBoundingClientRect();
    const pr = this._probe((cx - rect.left) * this.stage.width / rect.width, (cy - rect.top) * this.stage.height / rect.height);
    if (pr.wanted) return { piece: pr.wanted, wanted: true };
    return pr.piece ? { piece: pr.piece, wanted: false } : null;
  }

  // ---------------------------------------------------------------- input
  _down(e) {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || this.press) return;
    // a press on a button over the book (start, menu) is the button's, not the book's
    if (e.target !== this.stage.canvas && e.target.closest?.('button, a, input, label, .start, .menu-panel')) return;
    const [fx, fy] = this._px(e);
    const pr = this._probe(fx, fy);
    const press = this.press = { id: e.pointerId, x: fx, y: fy, t: performance.now(), pr, mode: null, moved: false };
    try { this.stage.frame.setPointerCapture(e.pointerId); } catch {}
    if (pr.movable) {
      // a tab, a flap or a wheel: take hold of it straight away
      press.mode = 'move';
      press.m = pr.movable.m;
      press.m.grab(pr.movable.hit, fx, fy);
    } else if (!pr.wanted && this.book.turn) {
      // the page (or the cover): take hold of it where the finger is
      const pt = pr.turn?.point || this._turnPoint(fx, fy);
      if (pt && this.book.grab(pt)) { press.mode = 'turn'; this.turnIdle = 0; this.hand(false); }
    }
    this.stage.frame.classList.toggle('grabbing', !!press.mode);
  }
  _move(e) {
    const [fx, fy] = this._px(e);
    if (e.pointerType !== 'touch') this.mouse = { fx, fy };
    const press = this.press;
    if (!press || e.pointerId !== press.id) return;
    if (!press.moved && Math.hypot(fx - press.x, fy - press.y) > DRAG_PX) press.moved = true;
    if (press.mode === 'move') press.m.drag(fx, fy);
    else if (press.mode === 'turn') this.book.drag(fx, fy);
  }
  _up(e, cancelled = false) {
    const press = this.press;
    if (!press || e.pointerId !== press.id) return;
    this.press = null;
    try { this.stage.frame.releasePointerCapture(e.pointerId); } catch {}
    this.stage.frame.classList.remove('grabbing');
    const [fx, fy] = this._px(e);
    const quick = !press.moved && performance.now() - press.t < 450 && !cancelled;
    if (press.mode === 'move') {
      press.m.release();
      if (quick) { this._ripple(fx, fy, true); press.m.tap(); }
      return;
    }
    if (press.mode === 'turn') {
      this.book.release();
      // a tap on a page that can be turned lifts its edge a little: it wants dragging
      if (quick) { this._ripple(fx, fy, false); this.book.nudge(1.3); }
      return;
    }
    if (cancelled || press.moved) return;
    const pr = press.pr;
    this._ripple(fx, fy, !!pr.wanted);
    if (pr.wanted) {
      const m = pr.wanted.movable;
      // (a tap on a strip only a drag moves just tugs it: no nearer the answer)
      if (!m || m.tapMoves !== false) this._progress();
      if (m && this.movables.has(m)) m.tap();
      else this._emit({ type: 'click', piece: pr.wanted });
      return;
    }
    // anything else just wobbles: a miss doesn't bring the hint any sooner
    if (pr.piece) this.defaultPoke(pr.piece);
  }
  // Where a pointer meets the page (or the cover) that can be turned, if it does.
  _turnPoint(fx, fy) {
    const t = this.book.turn;
    if (!t) return null;
    this.ndc.set(fx / this.stage.width * 2 - 1, -(fy / this.stage.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.stage.camera);
    const phi = t.phi, n = new THREE.Vector3(-Math.sin(phi), Math.cos(phi), 0);
    const at = new THREE.Vector3(0, YS, 0).addScaledVector(n, t.kind === 'cover' ? 0.072 : 0.002);
    const p = this.ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, at), new THREE.Vector3());
    if (!p) return null;
    const r = p.x * Math.cos(phi) + (p.y - YS) * Math.sin(phi);
    if (r > PW + 0.07 || r < 0.1 || Math.abs(p.z) > PD / 2 + 0.07) return null;
    return p;
  }
  _progress() { this.stuck = 0; this.hintT = 0; }
  // A little ring where the finger came down, so every tap is answered.
  _ripple(fx, fy, warm) {
    const r = document.createElement('div');
    r.className = 'tap' + (warm ? ' warm' : '');
    const rect = this.stage.frame.getBoundingClientRect();
    r.style.left = (fx * rect.width / this.stage.width) + 'px';
    r.style.top = (fy * rect.height / this.stage.height) + 'px';
    this.stage.frame.appendChild(r);
    setTimeout(() => r.remove(), 700);
  }
  _key(e) {
    if (e.target?.closest?.('button, input')) return;
    if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    // turn the page, if it can be turned
    if (this.book.turn && !this.book.turn.dragging) { this.book.autoTurn(); return; }
    // or work the first thing that's wanted
    for (const w of this.waiters) {
      if (w.kind === 'move') { const m = w.ms.find(m => m.p.visible); if (m) { this._progress(); m.auto(); return; } }
      const p = w.kind === 'click' && w.targets.find(t => t.visible);
      if (p) { this._progress(); this._emit({ type: 'click', piece: p }); return; }
    }
  }
  _emit(ev) {
    let used = false;
    for (const w of [...this.waiters]) {
      if (w.match(ev)) { used = true; w.resolve(w.value ? w.value(ev) : ev); }
    }
    if (used) this._progress();
    return used;
  }
  defaultPoke(p) {
    p.poke();
    if (p.o.poke) p.o.poke(p, this);
    else this.sfx.poke();
  }

  _setHover(pr) {
    const p = pr?.wanted || pr?.piece || null;
    if (this.hovered && this.hovered !== p) this.hovered.hover = false;
    this.hovered = p;
    if (p) p.hover = true;
    const f = this.stage.frame.classList;
    const grab = !!pr && (!!pr.movable || (!pr.wanted && !!this.book.turn && (!!pr.turn || (!!this.mouse && !!this._turnPoint(this.mouse.fx, this.mouse.fy)))));
    f.toggle('grab', grab);
    f.toggle('pointing', !grab && !!p);
  }

  // ---------------------------------------------------------------- waits
  _targets(t) { return (Array.isArray(t) ? t : [t]).filter(Boolean); }

  // Wait for a tap on one of these pieces (or anything standing on them).
  // Resolves to the piece. They glow while they're wanted, unless glow is false.
  click(targets, { hint = true, glow = true } = {}) {
    if (this.building) this.reveal();
    else this._settle();
    const ts = this._targets(targets);
    return waitable(this, { kind: 'click', targets: ts, hint, glow, match: ev => ev.type === 'click' && ts.includes(ev.piece), value: ev => ev.piece });
  }
  // n taps on these pieces, running fn(i, piece) after each.
  async taps(targets, n, fn) {
    for (let i = 0; i < n; i++) { const p = await this.click(targets); await fn?.(i, p); }
  }
  // Wait for one of these movables (or their pieces) to do something: kind is
  // 'pulled', 'back', 'opened', 'closed', 'stop', 'swung', or null for anything.
  // Resolves to the event.
  // now: it counts if it's that way already (pulled out, open, at that stop).
  move(ms, kind = null, { hint = true, glow = true, test, now = false } = {}) {
    if (this.building) this.reveal();
    else this._settle();
    const list = this._targets(ms).map(m => m.movable || m);
    const p = waitable(this, {
      kind: 'move', ms: list, targets: list.map(m => m.p), hint, glow,
      match: ev => ev.type === 'move' && list.includes(ev.m) && (!kind || ev.kind === kind) && (!test || test(ev)),
    });
    if (now && kind) {
      for (const m of list) {
        const e = m.state(kind);
        const ev = e && Object.assign({ type: 'move', m, kind }, e);
        if (ev && (!test || test(ev))) { queueMicrotask(() => p.waiter.resolve(ev)); break; }
      }
    }
    return p;
  }
  pull(tab, o) { return this.move(tab, 'pulled', o); }
  lift(flap, o) { return this.move(flap, 'opened', o); }
  turnWheel(wheel, stop, o = {}) { return this.move(wheel, 'stop', Object.assign({ test: ev => stop == null || ev.stop === stop }, o)); }
  swing(arm, end = 1, o = {}) { return this.move(arm, 'swung', Object.assign({ test: ev => ev.end === end }, o)); }

  // The first of several waits; the rest are called off. Resolves to { i, v }.
  async race(waits) {
    const r = await Promise.race(waits.map((w, i) => w.then(v => ({ i, v }))));
    waits.forEach((w, j) => { if (j !== r.i) w.cancel?.(); });
    return r;
  }
  // Wait for all of these (pieces to tap, or waits already made), in any
  // order, running each reaction as it happens.
  async each(pairs) {
    await Promise.all(pairs.map(async ([target, fn]) => {
      const v = await (target && typeof target.then === 'function' ? target : this.click(target));
      await fn?.(v);
    }));
  }
  wait(s) { return this.stage.wait(s); }

  // ---------------------------------------------------------------- voices
  // Narration: plays a cue, and its words float above the book, inking in as
  // they are said. opts: keep (don't fade), trimEnd (leave off the last mark),
  // morph ({ line: [words] } shown first, flipping as each is said), pinLast.
  async say(id, { volume = 1, keep = false, trimEnd = false, morph = null, pinLast = false } = {}) {
    if (this.building) await this.reveal();
    else this._settle();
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
    if (this.building) await this.reveal();
    else this._settle();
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
  // A piece glued into the spread being made (or the one lying open).
  async add(o) {
    const spread = o.parent?.spread || this.building?.spread || this.book.current;
    const p = new Piece(this.book, Object.assign({ spread }, o));
    p.ghost = !!o.ghost;
    await p.build();
    if (o.hidden) p.setVisible(false);
    this.pieces.push(p);
    return p;
  }
  async addAll(list) { return Promise.all(list.map(o => this.add(o))); }
  sideOf(p) { return p.side; }
  remove(p) {
    const i = this.pieces.indexOf(p);
    if (i >= 0) this.pieces.splice(i, 1);
    if (this.hovered === p) this.hovered = null;
    p.movable?.dispose();
    p.dispose();
  }

  // ---- the parts the reader works
  // A pull-tab: a strip in a page that slides out of its edge when pulled.
  // o: { edge: 'bottom' | 'right' | 'left' | 'top', x (along a bottom or top
  //      edge) or z (along a side), icon, color, travel, spring, onMove, out
  //      (how far its head sticks out past the edge), side, id, art, tap
  //      (false: it moves only when dragged), detent (it settles into a notch
  //      at either end of its slot) }
  async tab(o) {
    if (o.parent) {
      // a cord or a chain hanging off a standing card: pull it down
      const p = await this.add(Object.assign({ id: 'pull', pivot: 'top', depth: 0.004 }, o));
      new PullTab(this, p, { dir: [0, -1], travel: o.travel ?? 0.06, spring: o.spring ?? true, onMove: o.onMove, on: o.on });
      return p;
    }
    const edge = o.edge || 'bottom';
    const yaw = { bottom: 0, right: Math.PI / 2, left: -Math.PI / 2, top: Math.PI }[edge];
    // about as big as a real one: a finger's width, sticking well out of the page
    const head = o.head ?? 0.095, out = o.out ?? 0.09;
    const art = o.art || (() => tabArt({ icon: o.icon, color: o.color }));
    const a = art({});
    const h = o.h ?? head * a.box[3] / 46;
    let x = o.x ?? 0, z = o.z ?? 0;
    if (edge === 'bottom') z = PD / 2 + out;
    else if (edge === 'top') z = -PD / 2 - out;
    else if (edge === 'right') x = PW + out;
    else x = -PW - out;
    const side = o.side || (x < 0 ? 'L' : 'R');
    const p = await this.add({ id: o.id || 'tab', art, h, mount: 'flat', side, x, z, yaw, under: true, hidden: o.hidden, poke: o.poke, outside: out + head * 0.1 });
    new PullTab(this, p, { dir: [0, -1], travel: o.travel ?? 0.1, spring: o.spring ?? false, tap: o.tap, detent: o.detent, onMove: o.onMove, on: o.on });
    return p;
  }
  // A flap on a paper hinge (see movables.js). o: piece options, and hinge,
  // max, openAt, weight, stiff, tapTo, onMove.
  async flap(o) {
    const p = await this.add(Object.assign({ mount: o.parent ? undefined : 'flat', pivot: o.hinge || 'top' }, o));
    new Flap(this, p, o);
    return p;
  }
  // A wheel or an arm on a pivot. o: piece options, and stops, range, start, onMove.
  async wheel(o) {
    const p = await this.add(Object.assign({ mount: o.parent ? undefined : 'flat', pivot: 'center' }, o));
    new Wheel(this, p, o);
    return p;
  }

  // Before the page is turned to, pieces just become part of it. Once it's
  // open, a piece brought up mid-page unfolds out of it.
  async rise(list, { gap = 0.12, dur = 0.7 } = {}) {
    const ps = this._targets(list);
    if (this.building) {
      for (const p of ps) p.setVisible(true);
      await this.reveal();
      return;
    }
    await Promise.all(ps.map((p, i) => this.wait(i * gap).then(() => {
      if (!p.visible) p.fold = 1;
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
      const painted = spec.ground.painting
        ? await paintedFile(spec.ground.painting)
        : await paintedGround(key);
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

  // The scenery of a spread (see art/scenery.js): a backdrop on a V-fold across
  // the back, hills in front of it, tufts at the front corners.
  async _buildScenery(scene, spread) {
    if (!scene) return [];
    spread.backLine = { alpha: BACKDROP.alpha, z0: BACKDROP.z };
    return Promise.all(sceneryPieces(scene).map(async o => {
      const opt = { click: false, scenery: true, spread };
      const back = o.id.startsWith('scenery-back'), mid = o.id.startsWith('scenery-mid');
      if (back || mid) Object.assign(opt, { crease: true, alpha: BACKDROP.alpha / DEG, h: o.h * BACKDROP.k, z: BACKDROP.z + (mid ? 0.045 : 0), layer: mid ? 1 : 0 });
      const p = new Piece(this.book, Object.assign({}, o, opt));
      p.scenery = true;
      await p.build();
      return p;
    }));
  }

  // Make a new spread, under the page about to be turned (or under the cover).
  // The script glues its pieces in (add), and then the reader turns to it:
  // rise, say, bark, click and the rest wait for that (reveal).
  // spec: { left, right (page specs), scene, cues (to preload), mood, age,
  //         shot (a POSE name or { pos, look }), keepText }
  async spread(spec = {}) {
    if (this.building) await this.reveal();
    if (spec.age != null) this.age = spec.age;
    const scene = spec.scene ? SCENES[spec.scene] : null;
    if (spec.scene && !scene) console.warn('no such scene:', spec.scene);
    const ground = side => scene ? { ground: (side === 'L' ? scene.groundL : scene.groundR) || scene.ground } : {};
    const book = this.book, shut = book.cover < Math.PI - 0.01;
    // a spread shut inside the cover makes way for the new one
    if (shut && book.current) {
      for (const p of this.pieces.filter(p => p.spread === book.current)) this.remove(p);
      book.dropSpread(book.current);
      book.current = null;
    }
    const s = book.newSpread();
    if (shut) s.setAngles(Math.PI - book.cover, 0);
    else if (book.current) { s.setAngles(Math.PI, 0); s.group.visible = false; }
    const [L, R, scenery] = await Promise.all([
      this.makePage('L', Object.assign(ground('L'), spec.left || {})),
      this.makePage('R', Object.assign(ground('R'), spec.right || {})),
      this._buildScenery(scene, s),
    ]);
    s.setPage('L', L); s.setPage('R', R);
    release(L); release(R);
    this.pieces.unshift(...scenery);
    for (const p of scenery) p.update(0);
    const b = this.building = { spread: s, spec, revealing: null, started: false };
    this.made = s;            // the spread the page script is filling (still there after a jump-in)
    if (spec.cues) this.voice.preload(spec.cues);
    if (spec.preload) this.voice.preload(spec.preload);
    // nothing to turn from (opened part-way through the story): it's just there
    if (!shut && !book.current) {
      book.current = s;
      s.setAngles(0, 0);
      this._turnStarted({ kind: 'jump' }, b);
      this.building = null;
    }
  }

  // The reader turns to the spread being made: the page (or the cover) can be
  // taken hold of now, and this waits until it has gone over and landed.
  reveal() {
    const b = this.building;
    if (!b) { this._settle(); return Promise.resolve(); }
    if (b.revealing) return b.revealing;
    b.revealing = (async () => {
      this.turnIdle = 0;
      // where the window's light will go on it: worked out now, while the
      // reader is still on the last page, so the turn itself never waits on it
      b.light = this.stage.lightShiftFor(this._lightKeys(b.spread), b.spec.mood || this.mood);
      await this.book.armTurn(b.spread);
      this._landed(b);
    })();
    return b.revealing;
  }
  // The page has started over: the next spread's light, words and camera.
  _turnStarted(t, b = this.building) {
    if (!b || b.started) return;
    b.started = true;
    const spec = b.spec;
    if (!spec.keepText) this.lines.clear({ keepPinned: !!spec.keepPinned });
    if (spec.mood && spec.mood !== this.mood) { this.mood = spec.mood; this.stage.setMood(spec.mood, spec.moodTime ?? 2.2); }
    // the window's light slides to where its bars miss what matters on the new
    // spread (worked out in reveal; a spread opened part-way into the story
    // isn't filled yet, so that waits: see _settle)
    if (t.kind === 'jump') this.aimLater = b.spread;
    else this.stage.slideLight(b.light || this.stage.lightShiftFor(this._lightKeys(b.spread), this.mood), 2.2);
    spec.onTurn?.();
    const shot = typeof spec.shot === 'object' ? spec.shot : this.POSE?.[spec.shot || 'open'];
    if (!shot) return;
    if (t.kind === 'jump') { this.stage.camPose.pos.set(...shot.pos); this.stage.camPose.look.set(...shot.look); }
    else this.stage.moveCamera(shot, t.kind === 'cover' ? 2.8 : 2.0);
  }
  _landed(b) {
    for (const p of this.pieces.filter(p => p.spread !== b.spread)) this.remove(p);
    for (const s of this.book.spreads.slice()) if (s !== b.spread) this.book.dropSpread(s);
    if (this.building === b) this.building = null;
    this.hand(false);
  }

  // A spread opened part-way into the story is just there, so its window light
  // is laid once its page script has filled it: when it first speaks or waits.
  _settle() {
    if (!this.aimLater) return;
    const s = this.aimLater;
    this.aimLater = null;
    this.stage.slideLight(this.stage.lightShiftFor(this._lightKeys(s), this.mood), 0.6);
  }

  // Change the light in the middle of a page (time passes): the window's light
  // is laid again for where the sun will be.
  setMood(name, dur = 2.5) {
    this.mood = name;
    if (this.made) this.stage.slideLight(this.stage.lightShiftFor(this._lightKeys(this.made), name), dur);
    return this.stage.setMood(name, dur);
  }

  // What the window's light should keep off: points over each piece on a
  // spread, as it stands once the spread is open, and how much each matters
  // (the parts the reader works most, then people and things to tap, then the
  // rest; the upper part of a card most, where faces are). The backdrops and
  // grounds don't count: they're what the light is for.
  _lightKeys(spread) {
    const ps = this.pieces.filter(p => p.spread === spread && !p.scenery && p.front && p.ext);
    if (!ps.length) return [];
    // stand it all up in the open spread for a moment, to see where it'll be
    const angles = [spread.aL, spread.aR], folds = ps.map(p => p.fold);
    spread.setAngles(0, 0);
    for (const p of ps) { p.fold = 0; p.update(0); }
    spread.group.updateMatrixWorld(true);
    const keys = [];
    for (const p of ps) {
      const w = p.movable ? 1.6 : p.clickable ? 1 : 0.6, e = p.ext, sol = p.solid;
      // a pull-tab shows only its head, out past the page's edge
      const tabHead = p.movable?.kind === 'tab' && p.mount === 'flat' ? Math.min(0.5, 46 / p.geom.vb[3]) : 0;
      for (const [fu, fv, k] of LIGHT_GRID) {
        const u = sol.u0 + (sol.u1 - sol.u0) * fu, v = tabHead ? tabHead * fv : sol.v0 + (sol.v1 - sol.v0) * fv;
        const x = e.x0 + (e.x1 - e.x0) * u, y = e.y0 + (e.y1 - e.y0) * v;
        const g = p.halves ? p.halves[x < 0 ? 0 : 1] : p.body;
        keys.push({ p: g.localToWorld(new THREE.Vector3(x, y, 0)), w: w * k });
      }
    }
    spread.setAngles(...angles);
    ps.forEach((p, i) => { p.fold = folds[i]; p.update(0); });
    return keys;
  }

  // Close the book: the cover comes down, and everything folds into it.
  async closeBook(dur = 2.8) {
    if (this.building) await this.reveal();
    for (const p of this.pieces) { p.hover = false; p.call = 0; p.callGlow = 0; p.halo0 = 0; p.haloK = 0; }
    await Promise.all([this.book.close(dur), this.stage.moveCamera(this.POSE.closed, dur + 0.4)]);
  }

  // The page is done. The reader turns it once the next one is ready.
  async pageEnd() {
    await this.wait(0.5);
  }

  // A hand on the corner of a page waiting to be turned, showing how.
  hand(on) {
    const el = this.handEl;
    if (!on) { el.classList.remove('on'); return; }
    const t = this.book.turn;
    if (!t) return;
    const corner = new THREE.Vector3(PW * 0.9, YS + (t.kind === 'cover' ? 0.075 : 0.003), PD * 0.32);
    const s = this.stage.toScreen(corner);
    const rect = this.stage.frame.getBoundingClientRect();
    el.style.left = (s.x * rect.width / this.stage.width) + 'px';
    el.style.top = (s.y * rect.height / this.stage.height) + 'px';
    el.classList.add('on');
  }

  // ---------------------------------------------------------------- the loop
  _update(dt) {
    if (!this.readers.size && this.waiters.size) this.stuck += dt;
    for (const r of this.readers) this._inkUpTo(r, r.h.elapsed());
    this.lines.update(dt);
    this._glow(dt);
    // hover follows the mouse as the camera breathes
    if (this.mouse && !this.press) this._setHover(this._probe(this.mouse.fx, this.mouse.fy));
    for (const m of this.movables) m.update(dt);
    for (const p of this.pieces) p.update(dt);
    // a page waiting to be turned: after a while a hand shows how
    const t = this.book.turn;
    if (t && !t.dragging && !t.auto && t.phi < 0.03) {
      if (!this.readers.size) this.turnIdle += dt;
      if (this.turnIdle > TURN_HINT_AFTER) this.hand(true);
    } else if (this.handEl.classList.contains('on')) this.hand(false);
    // hints: wiggle what the page is waiting for
    if ((this._has('click') || this._has('move')) && this.stuck > HINT_AFTER && !this.readers.size) {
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
      if ((w.kind !== 'click' && w.kind !== 'move') || w.glow === false) continue;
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
      if (!w.hint) continue;
      if (w.kind === 'click') for (const p of w.targets) if (p.visible) p.poke();
      if (w.kind === 'move') for (const m of w.ms) if (m.p.visible) m.hint();
    }
    for (const q of want.keys()) q.flash = 1;
  }
  // For tests: turn the pages, and answer whatever the page is waiting for.
  _autoplay(dt) {
    const t = this.book.turn;
    if (t && this.building && !t.dragging && !t.auto && !this.readers.size) {
      this.autoT += dt;
      if (this.autoT > 0.6) { this.autoT = 0; this.book.autoTurn(); }
      return;
    }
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
    } else if (w.kind === 'move') {
      const ms = w.ms.filter(m => m.p.visible);
      if (ms.length) ms[Math.floor(Math.random() * ms.length)].auto();
    }
  }
}
