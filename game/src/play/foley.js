// The sounds paper makes, and the room the book lies in (made in tools/sound). The short ones are
// cut out of one long recording, a different take every time. The others go round and round:
// the clock, the rain, the sea, and paper sliding over paper, as fast as your hand does it.
import { PAGES } from './pages.js';
const DIR = 'assets/sound/', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// how much of the room is in a sound, and how far from the middle it may be
const WET = { shut: 0.30, bell: 0.35, knock: 0.35, feet: 0.5, birds: 0.6, cry: 0.45, coo: 0.3, gull: 0.7, laughs: 0.8, splash: 0.25, plunge: 0.3, switch: 0.4, gust: 0.25, heart: 0.1 }, WIDE = { gull: 0.8, laughs: 0.6, settle: 0.15, leaf: 0.2, birds: 0.5 };
// the ones your own hand makes
const HAND = ['rub', 'drag', 'cloth', 'tape'];
// never quite the same twice
const LOOSE = new Set(['settle', 'leaf', 'riffle', 'ratchet', 'rise', 'fall', 'whoosh', 'catch', 'strain', 'splash', 'breathin', 'breathout', 'gull', 'bump']);
// what the room and the page sound like while it lies open. Morning birds, a clock, a sea of paper
const AIR = {
  cover: { birds: 0.9, clock: 0.9, air: 0.35 }, first: { birds: 0.8, clock: 0.6, air: 0.35 }, act1: { birds: 0.7, clock: 0.6, air: 0.35 }, p1: { birds: 0.6, clock: 0.6, air: 0.35 }, p2: { birds: 0.5, clock: 0.9, leaves: 0.3 }, p3: { crickets: 0.9, clock: 0.7 }, act2: { leaves: 1.0, birds: 0.8 }, p4: { sea: 0.75, gull: 1 }, p5: { rain: 0.62, roof: 0.5 }, p6: { air: 0.9 },
  act3: { wind: 0.7, clock: 0.6 }, p7: { air: 1.1 }, p8: { birds: 0.6, clock: 0.8, air: 0.35 }, p9: { clock: 1.0, birds: 0.4, air: 0.55 }, p10: { leaves: 0.8, wind: 0.5 }, act4: { clock: 0.8, air: 0.4 }, p11: { clock: 0.8, leaves: 0.4 }, p12: { birds: 0.7, clock: 0.5, air: 0.35 }, act5: { crickets: 0.6 }, p13: { crickets: 1.0, clock: 0.5 }, p14: { crickets: 0.7 }, night: { clock: 0.9, crickets: 0.45, air: 0.4 }, again: { birds: 0.9, clock: 0.8, air: 0.35 },
};

export class Foley {
  constructor(st) { this.st = st; this.last = {}; this.on = new Map(); this.buf = new Map(); this.want = {}; this.slide = 0; this.k = null; this.gulls = 0; st.rain = k => this.rain(k); }
  start() {
    const st = this.st, ac = st.ac, G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }; this.air = G(2.5, st.bus.low); this.dry = G(1, st.bus.sfx);
    fetch(DIR + 'sound.json').then(r => r.json()).then(m => { this.man = m; if (this.id) this.aired(); for (const k of ['rub', 'drag']) this.ring(k); }).catch(() => {});
    fetch(DIR + 'sound.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { this.tape = b; }).catch(() => {});
  }
  // one short sound. long: only so many seconds of it
  play(name, { vol = 1, rate = 1, pan = 0, wet, long } = {}) {
    const st = this.st, ac = st.ac; if (name === 'fox') { this.play('leaf', { vol: 0.7 * vol, rate: 1.35 }); st.score?.box(81, 0.34 * vol, { wet: 0.5 }); st.wait(0.075).then(() => st.score?.box(86, 0.46 * vol, { wet: 0.5 })); return; } if (name === 'chime') { st.score?.box(81, 0.3 * vol, { wet: 0.7 }); return; }
    const T = this.man?.shots[name]; if (!ac || !T || !this.tape || st.fast) return; let i = Math.floor(Math.random() * T.length); if (i === this.last[name]) i = (i + 1) % T.length; this.last[name] = i; const loose = LOOSE.has(name), [at, dur] = T[i], s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.002, r = rate * (loose ? 0.95 + Math.random() * 0.1 : 1);
    s.buffer = this.tape; s.playbackRate.value = r; g.gain.value = vol * (loose ? 0.84 + Math.random() * 0.3 : 1); s.connect(g); let o = g; const p = pan || (WIDE[name] ?? 0) * (Math.random() * 2 - 1); if (p && ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = clamp(p, -1, 1); g.connect(q); o = q; } o.connect(this.dry); const w = wet ?? WET[name] ?? 0.14; if (w) { const q = ac.createGain(); q.gain.value = w; o.connect(q); q.connect(st.bus.room); } s.start(t, at, long ?? dur + 0.05); return s;
  }
  get(k) { let p = this.buf.get(k); if (!p) { p = fetch(`${DIR}${k}.mp3`).then(r => r.arrayBuffer()).then(b => this.st.ac.decodeAudioData(b)).catch(() => null); this.buf.set(k, p); } return p; }
  // something that goes round. set(volume, seconds, lid over it in hertz, speed)
  ring(k, to = this.dry) {
    let me = this.on.get(k); if (me) return me; const ac = this.st.ac, d = this.man?.loops[k]; if (!ac || !d) return null; const g = ac.createGain(), lp = ac.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.3; lp.connect(g); g.connect(to); me = { vol: 0, idle: 0, src: null, end: () => { me.gone = true; try { me.src?.stop(); } catch { /* it never began */ } lp.disconnect(); g.disconnect(); }, set: (v, tc = 0.8, cut, rate) => { const t = ac.currentTime; if (Math.abs(v - me.vol) > 0.004 || (v === 0 && me.vol)) { me.vol = v; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * d.gain, t, tc); } if (cut) lp.frequency.setTargetAtTime(cut, t, 0.05); if (rate && me.src) me.src.playbackRate.setTargetAtTime(rate, t, 0.08); } }; this.on.set(k, me);
    this.get(k).then(b => { if (!b || me.gone) return; const s = me.src = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = d.loop[0]; s.loopEnd = d.loop[1]; s.connect(lp); s.start(ac.currentTime, d.loop[0] + Math.random() * (d.dur - 0.1)); }); return me;
  }
  // the page that now lies open has its own air
  page(i) { this.to(i < 0 ? 'cover' : PAGES[i]); }
  to(id, tc) { this.id = id; this.over = {}; this.aired(tc); }
  // and it may change while it does: { crickets: 0.6 }
  breeze(o, tc = 2) { Object.assign(this.over ??= {}, o); this.aired(tc); }
  aired(tc = 1.4) { if (!this.man || !this.air) return; const A = { ...AIR[this.id], ...this.over }; this.want = A; for (const k of Object.keys(this.man.loops)) { if (HAND.includes(k)) continue; const v = A[k] ?? 0; if (v || this.on.has(k)) this.ring(k, this.air)?.set(v, tc); } }
  rain(k) { this.breeze(this.id === 'p5' ? { rain: 0.62 * k, roof: 0.58 * k } : { rain: 0.6 * k }, 0.5); }
  // no sound at all, for a while
  hush(tc = 0.05) { this.over = Object.fromEntries(Object.keys(AIR[this.id] ?? {}).map(k => [k, 0])); this.aired(tc); }
  near() {}
  // something that runs by itself, as fast as this. Said again every moment, or it stops
  slip(v) { this.own = Math.abs(v); }

  tick(dt) {
    if (!this.st.ac || !this.man || !dt) return; const H = this.st.hands, h = H.held;
    if (h !== this.was) { if (h && (h.sound ?? 'rub') === 'drag') this.play('leaf', { vol: 0.4 }); this.was = h; }
    // whatever moves under a hand, or goes on by itself for a moment after it, can be heard to
    let v = 0, kind = null, loud = 1; for (const g of H.grabs) { const d = Math.abs(g.t - (g.heard ?? g.t)) / dt; g.heard = g.t; if (g.sound === 'none' || g.free || !(g.held || g.goal !== null)) continue; const q = d / Math.max(0.2, g.max - g.min) * (g.noise ?? 1); if (q > v) { v = q; kind = g.sound ?? 'rub'; } }
    if (this.own && this.own * 0.55 > v) { v = this.own * 0.55; kind = 'rub'; loud = 1.7; } this.own = 0;
    v = clamp(v / 1.5) ** 0.75; for (const k of HAND) { const on = k === kind && v > 0.015; if (!on && !this.on.has(k)) continue; const r = this.ring(k); if (on) r?.set(v * (k === 'drag' ? 0.62 : 0.5) * loud, 0.045, 900 + 9000 * v, 0.82 + 0.36 * v); else if (r?.vol) r.set(0, 0.07); }
    // what has not been heard for a while is stopped and thrown away, and fetched again when its page comes round
    for (const [k, me] of this.on) { me.idle = me.vol ? 0 : me.idle + dt; if (me.idle > 14 && !HAND.includes(k)) { me.end(); this.on.delete(k); this.buf.delete(k); } }
    if (this.want.gull && (this.gulls -= dt) < 0) { if (this.gulls > -1) this.play('gull', { vol: (0.6 + 0.5 * Math.random()) * this.want.gull }); this.gulls = 6 + Math.random() * 9; }
  }
}
