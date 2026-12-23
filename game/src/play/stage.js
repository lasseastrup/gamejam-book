// Everything together: the room, the light, the book, the reader's hands and
// eyes, the voices, and the clock they all run on.
import * as THREE from 'three';
import { Gfx } from '../core/gfx.js';
import { U } from '../core/material.js';
import { Light, loadRoom, lightFor, mixLight, blankLight, clamp01, smooth } from '../core/light.js';
import { Dust } from '../core/dust.js';
import { Room } from '../room/room.js';
import { Book, PW, PH } from '../book/book.js';
import { Hands, Grab } from './hands.js';
import { Eyes } from './camera.js';
import { Tilt } from './tilt.js';
import { Voice, Words, bare } from './voice.js';
import { Set3 } from './set.js';
import { figures } from '../paper/figure.js';
import { knife } from '../paper/sheet.js';

const HINT = 30, gv = new THREE.Vector3(), gd = new THREE.Vector3();
// the whole book, to turn a page by
export const WHOLE = { p: [0.12, 2.3, 2.95], t: [0.04, 0.2, 0.0], fov: 34, ap: 0.01 };
// A phone wants to know what the sound is for: a book that reads aloud is heard with the ringer off too
const aloud = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* then the phone decides */ } };
export class Stage {
  constructor({ canvas, words, ui, tier, params }) {
    this.q = params; this.fast = params.get('fast') ? +params.get('fast') : 0; this.auto = params.has('auto'); this.ui = ui;
    figures.max = tier < 2 ? 704 : 0; this.gfx = new Gfx(canvas, tier); knife.fine = figures.fine = () => !!this.gfx.t.ultra; figures.swap = (t, f) => (this.gfx.jobs ??= []).push(() => { if (f() !== false && t.image) this.gfx.r.initTexture(t); }); this.words = new Words(words); this.gfx.where = () => this.words.where(); this.voice = new Voice(this); this.hands = new Hands(canvas, this.gfx.cam); this.eyes = new Eyes(this.gfx, this.hands); this.eyes.tilt = this.tilt = new Tilt(this.hands);
    this.hands.taps.push(p => this.tapped(p)); this.waits = new Set(); this.tweens = new Set(); this.t = 0; this.ts = 0; this.time = 1; this.sets = []; this.hour = 6.6; this.own = null; this.lit = blankLight(); this.la = blankLight(); this.lb = blankLight(); this.talking = false; this.quiet = 0; this.every = []; this.era = 0;
  }
  async load(spreads, title) {
    const [sh] = await Promise.all([loadRoom('assets/room/room.jpg'), this.gfx.view?.ready]); this.light = new Light(this.gfx, sh); this.room = new Room(this.gfx, this); this.dust = new Dust(this.gfx); this.spreads = spreads; this.book = new Book(this.gfx, spreads.length, { title }); this.gfx.hides = eye => this.book.veil(eye);
    await this.voice.load('assets/voice/manifest.json');
  }
  // sound needs a touch first
  wake() {
    if (this.ac) { this.ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; aloud(); const ac = this.ac = new A({ latencyHint: 'interactive' }); ac.resume(); const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.25; lim.connect(ac.destination);
    const all = g(this.mute ? 0 : 1, lim), low = g(1, all), room = ac.createConvolver(), n = Math.floor(ac.sampleRate * 1.5), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let k = 0; k < n; k++) { const t = k / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.42 * t); d[k] = lp * Math.pow(1 - t, 3.2) * (k < 300 ? k / 300 : 1); } } room.buffer = ir; room.connect(g(0.5, all));
    this.bus = { all, voice: g(1, all), low, music: g(1.25, low), sfx: g(1.05, low), room }; this.onWake?.(ac);
  }

  duck(k) { if (!this.bus) return; const p = this.bus.low.gain, t = this.ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(k, t, 0.12); }
  sound(on) { this.mute = !on; if (this.bus) this.bus.all.gain.setTargetAtTime(on ? 1 : 0, this.ac.currentTime, 0.05); }

  // ---- spreads: made a little ahead, thrown away a little behind
  need(i) { if (i < 0 || i >= this.spreads.length) return null; return this.sets[i] ??= this.make(i); }
  make(i) { const S = new Set3(this, this.book.joints[i], i), d = this.spreads[i]; S.def = d; const r = d.build(S) || {}; Object.assign(S, r); S.done(); Promise.all(S.ready).then(() => { const mine = () => this.sets[i] === S; if (mine()) this.gfx.warm(S.j.g, mine); }); return S; }
  get here() { return this.sets[Math.max(0, Math.min(this.book.K - 1, Math.round(this.book.at)))]; }
  drop(i) { const S = this.sets[i]; if (!S) return; S.dispose(); this.sets[i] = null; }
  // The pages from a to b folded into the book, one at a time, so that a flight through it goes through a life and not through white paper.
  // Page nine is a whole calendar (heavy): a phone leaves that one white
  async life(a, b, gap = 0.12) { const me = this.lives = (this.lives ?? 0) + 1; for (let k = a; k <= b && me === this.lives; k++) if (!this.sets[k] && !(this.gfx.tier < 2 && this.spreads[k]?.heavy)) { this.need(k); await this.wait(gap); } }
  only(...keep) { this.lives = (this.lives ?? 0) + 1; for (let k = 0; k < this.sets.length; k++) if (!keep.includes(k)) this.drop(k); }

  // ---- time
  tick(dt) {
    dt = Math.min(dt, 0.05) * (this.fast || 1); this.t += dt; const slow = dt * this.time; this.ts += slow;
    for (const w of [...this.tweens]) { w.t += dt; const p = Math.min(1, w.t / w.d); w.f(w.e(p), p); if (p >= 1) { this.tweens.delete(w); w.done(); } }
    this.voice.tick(dt); this.hands.tick(slow); this.foley?.tick(dt); this.score?.tick(dt);
    for (const S of this.sets) if (S && S.j.g.visible) { S.step(slow, this.ts); S.tick?.(slow, this.ts); }
    for (const f of this.every) f(slow, this.ts);
    this.glowing();
    this.room?.tick?.(dt, this.t);
    for (const w of [...this.waits]) this.check(w, dt);
    // the eyes live on the open page, which lies a little above the table and leans. They get there together with the cover, and in the end they leave with it
    this.shine(dt); const b = this.book; if (b) { const k = smooth(clamp01(b.at + 1)) * smooth(clamp01(b.K - b.at)); this.rest ??= new THREE.Matrix4(); this.rest.makeRotationZ(b.tiltAt(b.at) * k); this.rest.setPosition(0, b.gut * k, 0); this.eyes.frame = this.rest; }
    this.tilt.tick(dt); this.eyes.tick(dt, this.gfx.cssW / this.gfx.cssH); this.lens(dt); this.light?.tick(dt); this.dust?.tick(dt, this.book.at); this.gfx.scene.updateMatrixWorld();
  }
  // what you can take hold of is never more than a little soft: the lens finds it as soon as it is yours
  lens(dt) {
    const c = this.gfx.cam, f = this.gfx.focus; let k = 1; c.getWorldDirection(gd);
    for (const g of this.hands.grabs) { if (!g.on) continue; const z = gv.copy(g.at(g.t)).sub(c.position).dot(gd); if (z < 0.1 || z > f) continue; const b = (f / z - 1) * this.gfx.aperture; if (b > 0.0028) k = Math.min(k, 0.0028 / b); }
    for (const o of this.here?.dear ?? []) { const z = o.getWorldPosition(gv).sub(c.position).dot(gd); if (z < 0.1 || z > f) continue; const b = (f / z - 1) * this.gfx.aperture; if (b > 0.0030) k = Math.min(k, 0.0030 / b); }       // nor is whoever is dear to you
    this.gfx.nearK += (k - this.gfx.nearK) * (1 - Math.exp(-dt * 2.4));
  }
  // a tap finds the nearest thing on this spread that answers to one
  tapped(p) { const S = this.here; if (!S || !S.j.g.visible) return; let best = null, bd = 1; for (const x of S.taps) { if (x.when && !x.when()) continue; x.obj.getWorldPosition(gv); if (x.up) gv.y += x.up; const q = this.hands.screen(gv), r = Math.max(40, this.hands.size(gv, x.r)), d = Math.hypot(q.x - p.x, q.y - p.y) / r; if (d < bd) { bd = d; best = x; } } if (best) best.fn(); else S.missed?.(p); }
  // small lights belong to the spread they're on; four can burn at once
  glowing() {
    let n = 0; for (const S of this.sets) { if (!S || !S.j.g.visible) continue; for (const g of S.glows) { if (n > 3) break; const k = g.k * S.open * Math.min(1, S.open * 3); if (k < 0.004) continue; g.obj.getWorldPosition(gv); U.uGlowPos.value[n].set(gv.x, gv.y, gv.z, g.R); U.uGlowColor.value[n].setRGB(g.col[0] * k, g.col[1] * k, g.col[2] * k); n++; } } for (; n < 4; n++) U.uGlowColor.value[n].setRGB(0, 0, 0);
    U.uBall.value.w = 0; for (const S of this.sets) if (S?.ball && S.j.g.visible) { const b = S.ball; b.obj.getWorldPosition(gv); U.uBall.value.set(gv.x, gv.y, gv.z, b.k * Math.max(0, S.open * 2 - 1)); U.uBallCol.value.set(...(b.col ?? [1, 0.93, 0.8]), b.turn ?? 0); }
  }
  draw(dt) { this.gfx.render(dt); this.gfx.work(); this.lure(dt); }
  // where a thing wants to go
  aim(g) { return g.lureTo ?? (g.free ? g.t + 0.25 : g.t < g.max - 0.03 * (g.max - g.min) ? g.max : g.min); }
  // the hint: a ring that starts where to take hold and goes where it wants to go
  lure(dt) {
    let g = null; for (const x of this.hands.grabs) if (x.on && x.lure) g = x; const el = this.ui.lure; if (!g) { if (this.lu) { el.style.opacity = 0; this.lu = 0; } return; } this.lu = (this.lu || 0) + dt; const p = (this.lu % 2.6) / 2.6, k = smooth(clamp01((p - 0.18) / 0.55)), to = this.aim(g), q = this.hands.screen(g.lureAt ? g.lureAt(k) : g.at(g.t + (to - g.t) * k)); el.style.transform = `translate(${q.x}px, ${q.y}px) scale(${1.25 - 0.25 * clamp01(p * 8)})`; el.style.opacity = p < 0.86 ? 1 : 0;
  }
  // run without drawing (for tests)
  async sim(sec, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) { this.tick(dt); await new Promise(r => setTimeout(r, 0)); } }

  tween(d, f, e = smooth) { if (d <= 0) { f(1, 1); return Promise.resolve(); } return new Promise(done => this.tweens.add({ t: 0, d, f, e, done })); }
  wait(s) { return this.tween(s, () => {}); }
  // wait for something the reader does. hint: a Grab or a function, after half a minute in which nothing gets any further
  until(test, { hint = null, auto = null, after = 0.6 } = {}) { return new Promise(done => this.waits.add({ test, hint, auto, after, t: 0, calm: 9, seen: this.hands.touched, done })); }
  check(w, dt) {
    w.t += dt; if (w.test()) { this.waits.delete(w); w.stop?.(); if (w.hint?.isGrab) w.hint.lure = 0; w.done(); return; }
    if (this.auto && w.auto && w.t > w.after && !w.did) { w.did = true; w.auto(); }
    // whatever gets further in somebody's hand starts the half minute again. Trying in vain, or the wrong way, doesn't push the hint away: it only waits until the finger is gone
    const H = this.hands, h = H.held, g = w.hint?.isGrab ? w.hint : null; if (H.touched !== w.seen) { w.seen = H.touched; w.calm = 0; } else w.calm += dt; if (!w.hint) return;
    if (h) {
      const span = h.free ? 1 : h.max - h.min; let on; if (h === g && !h.free) { const d = Math.abs((w.aim ??= this.aim(g)) - g.t) / span; on = d < 0.1 || d < (w.near ?? 2) - 0.04; if (on) w.near = Math.min(w.near ?? 2, d); }
      else if (w.of !== h) { w.of = h; w.was = h.t; } else if (Math.abs(h.t - w.was) > 0.05 * span) { w.was = h.t; on = true; } if (on) w.t = Math.min(w.t, w.after);
    }
    if (g) g.lure = w.t > HINT && w.calm > 1.2 && !h ? 1 : 0; else if (w.t > HINT && !w.told) { w.told = true; w.hint(); }
  }
  // drive a grab from the outside, as if a hand did it. A real hand that takes hold of it goes first, and so does the next one of these; once it can't be taken hold of any more, this hand lets go of it too.
  // Tells whether it was this hand all the way
  async lead(g, to, d = 1.2) { const a = g.t, me = g.led = (g.led ?? 0) + 1; let mine = true; g.goal = null; await this.tween(d, p => { if (g.held || !g.on || g.led !== me) mine = false; if (mine) g.move(a + (to - a) * p); }); return mine && g.led === me && !g.held; }
  // The space bar, for whoever can't drag: the hand that plays the book by itself does whatever the book is waiting for. Every place that waits knows how
  step() {
    let any = false;
    for (const w of [...this.waits]) { if (!w.auto) continue; any = true; if (w.busy) continue; w.busy = true; Promise.resolve(w.auto()).then(() => { w.busy = false; }); } if (any) this.hands.touched = performance.now(); return any;
  }
  // wait until a grab has been brought to a place
  reach(g, to, o = {}) { const up = to >= g.t; g.on = true; g.lureTo = to; return this.until(() => up ? g.t >= to - 0.015 : g.t <= to + 0.015, { hint: g, auto: () => this.lead(g, to + (up ? 0.02 : -0.02), o.d ?? 1.3), ...o }); }
  say(id, o) { return this.voice.say(id, o); }
  // The three words, whoever says them. Every one has its note, and the page may listen: each(how loud, how far)
  // mark: what the chapter does to them, and with it the tune they go to. answer: a phrase of music that comes after them
  async three(id, { mark = '.', loud = 0.4, each = null, answer = null, notes = true, ...o } = {}) {
    const W = this.voice.cues[id]?.lines.flatMap(l => l.words) ?? [], n = Math.min(3, W.length), on = {}; W.slice(0, n).forEach((w, i) => { on[bare(w[0])] = () => { if (notes) this.score?.word(mark, i + 3 - n); each?.(loud, (i + 1) / n); }; });
    this.duck(0.6); await this.say(id, { show: true, on, ...o }); this.duck(1); if (answer) this.score?.once(answer);
  }
  shot(s, t = s.time ?? 1.8) { this.eyes.shot(s, t); return this.wait(t); }
  sfx(name, o) { this.foley?.play(name, o); }

  // ---- the hour: a turning page carries it over from one spread to the next
  lookOf(i) { const d = i < 0 ? this.coverLight : i >= this.spreads.length ? this.backLight : this.spreads[i]; const S = this.sets[i]; return { hour: S?.hour ?? d?.hour ?? 9, own: S?.own ?? d?.light }; }
  shine(dt = 0) {
    if (!this.light || !this.book) return; const at = this.book.at, k = Math.floor(at + 1e-6), p = at - k, a = this.lookOf(k); let L;
    if (p < 1e-4) L = Object.assign(this.lit, lightFor(a.hour + (this.hourShift ?? 0), a.own));
    else { const b = this.lookOf(k + 1); let h1 = b.hour; while (h1 < a.hour + 1) h1 += 24; if (h1 - a.hour > 30) h1 -= 24; const h = a.hour + (h1 - a.hour) * p, A = lightFor(h, null), wa = smooth(clamp01(1 - p * 3)), wb = smooth(clamp01(p * 3 - 2)); L = A; if (wa > 0 && a.own) L = mixLight(L, lightFor(h, a.own), wa); if (wb > 0 && b.own) L = mixLight(L, lightFor(h, b.own), wb); }
    if (this.over?.k > 0.001) L = mixLight(L, lightFor(9, this.over.own), smooth(clamp01(this.over.k)));      // a light of its own laid over all of it
    // while the pages fly the light can't keep up with them: days and nights go by as a shimmer, never as a flicker
    this.lag = this.flying ? 0.6 : Math.max(0, (this.lag ?? 0) - dt * 0.7);
    if (this.lag > 0.01) { this.trail = this.trail ? mixLight(this.trail, L, 1 - Math.exp(-dt / this.lag), this.trail) : mixLight(L, L, 0); L = mixLight(this.trail, this.trail, 0, this.seen ??= blankLight()); } else this.trail = null;
    this.bend?.(L); this.light.apply(L);
  }

  // ---- turning
  pageGrab() {
    const b = this.book, st = this; if (this.pg) return this.pg;
    const from = () => this.pg.k, g = this.pg = this.hands.add(new Grab({ isGrab: true, sound: 'drag', reach: 0.34, wide: 1.25, stiff: 26, damp: 8.5, weight: 0.12,
      at: t => b.edgeAt(from() + t, g.z ?? 0.35, from()), spots: () => [0.75, 0.35, -0.1, -0.6].map(z => b.edgeAt(from() + g.t, z, from())),
      lureAt: k => { const p = b.edgeAt(from(), 0.35, from()).lerp(b.edgeAt(from() + 1, 0.35, from()), k); p.y += 0.30 * Math.sin(Math.PI * k); return p; },       // what a finger does: across, in a low bow
      take: h => { g.z = h.along(z => b.edgeAt(from() + g.t, z, from()), -0.8, 0.85); },
      rest: (t, v) => t + v * 0.22 > 0.4 ? 1 : 0, set: (t, d) => { b.set(from() + t); st.turned?.(t, d); } })); return g;
  }
  // let the reader turn the page (or open the cover). Resolves when it lies down
  async turn() {
    const g = this.pageGrab(), k = Math.round(this.book.at); this.shot(this.whole ?? WHOLE, 2.2); g.k = k; g.z = undefined; for (const x of this.here?.grabs ?? []) x.on = false; g.t = 0; g.v = 0; g.goal = null; g.on = true; this.need(k + 1); this.foley?.near?.('turn');
    await this.until(() => { if (g.t > 0.35 && !this.talking) this.words.clear(); return g.t > 0.985 && !g.held; }, { hint: g, auto: () => { g.goal = 1; }, after: 1.4 }); g.on = false; g.goal = null; this.eyes.face = null; this.book.set(k + 1); this.words.clear(); this.sfx('settle'); if (this.room) { this.room.year(k + 1); if (this.room.old) this.blink(); }
  }
  // you blink, and some years have gone by: whatever stood on the table is something else
  async blink() { const L = this.gfx.look; if (this.blinking || L.lid > 0.02) return; this.blinking = true; await this.tween(0.20, p => { L.lid = p; }); await this.wait(0.12); await this.tween(0.52, p => { L.lid = 1 - p; }); L.lid = 0; await this.wait(0.35); this.blinking = false; }
  // fly to a place in the book by itself (wind, or starting in the middle)
  async fly(to, d = 1.6, riffle = 1, e = smooth) { const a = this.book.at; if (riffle > 1) this.sfx(Math.abs(to - a) > 1.6 ? 'riffle' : 'leaf', { vol: 0.45 + 0.09 * Math.min(6, Math.abs(to - a)) }); this.flying = riffle > 1 && Math.abs(to - a) > 1.6; const w = (riffle - 1) * Math.min(1, 0.34 + 0.22 * Math.abs(to - a)); await this.tween(d, p => this.book.set(a + (to - a) * p, 1 + w * Math.min(1, p * 4, (1 - p) * 4)), e); this.flying = false; }

  // ---- to another page, from the list
  // Whatever was going on is over, and nothing that was still waiting for something ever goes on
  halt() {
    this.hands.drop(); this.era++; this.lives = (this.lives ?? 0) + 1; this.waits.clear(); this.tweens.clear(); this.voice.halt(); this.score?.halt(); this.duck(1);
    for (const g of [...this.hands.grabs]) { g.on = false; g.goal = null; g.lure = 0; g.v = 0; if (g !== this.pg) this.hands.remove(g); }
  }
  // You shut your eyes. When they open, the book lies shut on the table of that age, and it falls open at page k
  async jump(k, scripts) {
    const L = this.gfx.look, e = this.eyes, b = this.book, lid = L.lid ?? 0; this.halt(); await this.tween(0.22, p => { L.lid = lid + (1 - lid) * p; });
    this.only(); this.every.length = 0; this.ghost?.gone(); this.ghost = null; Object.assign(L, { lid: 1, ember: 0, soft: 0, dream: 0, fade: 0 }); Object.assign(this, { time: 1, over: null, inkDark: undefined, flying: false, blinking: false }); Object.assign(e, { follow: null, face: null, spin: 0, shake: 0 });
    b.squeeze(0); b.set(-1); b.cover.uniforms.uFoilLit.value.setScalar(0); this.ui.end.classList.remove('on'); scripts.title(this);
    if (k < 0) this.restart(); else { this.at = k; this.foley?.to('cover', 1); this.room.year(k, true); await this.life(0, k, 0.01); } await this.wait(0.2);
    const eyes = this.tween(0.5, p => { L.lid = 1 - p; }); if (k < 0) return eyes; await scripts.open(this, k); this.run(k, scripts);
  }

  async run(from = -1, scripts) {
    for (let i = from; i <= this.spreads.length; i++) {
      this.at = i; if (i >= 0) for (let k = 0; k < this.sets.length; k++) if (k < i - 1 || k > i + 1) this.drop(k); this.need(i); this.wait(1.2).then(() => { if (this.at === i) this.need(i + 1); }); this.saveAt?.(i); this.voice.page(); this.score?.page(i); this.foley?.page(i);
      if (i < 0) await scripts.cover(this); else if (i >= this.spreads.length) return scripts.back(this); else { const S = this.need(i); await S.play?.(this); S.over = true; if (this.spreads[i].last) return scripts.back(this); await this.turn(); }   // the last one ends with the book shut
    }
  }
}
export { Grab, PW, PH, U };
