// The conductor. The pieces were played and mixed beforehand (tools/music); here they are started,
// muffled, held back, slowed down and let go, by what the reader's hands do. The music box is
// different: its teeth are plucked here, one at a time, because the reader's own hand turns it.
import { MARK } from './tune.js';
const DIR = 'assets/music/', ORDER = ['act1', 'p1', 'p2', 'p3', 'act2', 'p4', 'p5', 'p6', 'act3', 'p7', 'p8', 'p9', 'p10', 'act4', 'p11', 'p12', 'act5', 'p13', 'p14', 'again'];
const NEED = {
  cover: ['cover', 'flight'], act1: ['m1'], p1: ['p1', 'boo'], p2: ['p2', 'p2up', 'high', 'land'], p3: ['p3'], act2: ['m2'], p4: ['p4', 'high', 'p4eve'], p5: ['p5', 'oops', 'p5yes'], p6: ['p6', 'bars'], act3: ['m3'], p7: ['p7low', 'p7light'], p8: ['p8', 'p8up', 'high', 'land', 'p8dad'],
  p9: ['p9'], p10: ['p10', 'p2', 'p10lift'], act4: ['m4'], p11: ['p11'], p12: ['p12', 'th'], act5: ['m5'], p13: ['p13', 'hand', 'p13yes'], p14: ['breaths'], again: ['dawn', 'm1', 'end', 'cover'],
};
// what plays when a page has come to rest: [piece, how loud, seconds to wait]
const BED = { cover: ['cover', 0.9, 0.6], p1: ['p1', 0.85, 0.9], p3: ['p3', 0.95, 1.2], p4: ['p4', 0.95, 0.7], p5: ['p5', 1.0, 2.2], p7: ['p7low', 0.5, 0.8], p10: ['p10', 1.0, 1.0], p11: ['p11', 0.95, 1.4], p12: ['p12', 0.9, 0.6], p13: ['p13', 1.0, 1.6] };
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Score {
  constructor(st) { this.st = st; this.man = {}; this.buf = new Map(); this.beds = new Map(); this.live = new Set(); this.teeth = new Map(); this.talk = 1; this.id = null; this.ready = new Promise(ok => { this.go = ok; }); }
  // the first touch: sound is allowed from now on
  start() {
    const st = this.st, ac = st.ac, G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }; this.out = G(1, st.bus.music); this.low = G(1, this.out);
    fetch(DIR + 'music.json').then(r => r.json()).then(m => { this.man = m; this.go(); }).catch(() => {});
    fetch(DIR + 'tooth.wav').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { this.tooth(b); }).catch(() => {});
    fetch(DIR + 'room.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { st.bus.room.buffer = b; }).catch(() => {});
  }
  get(name) { let p = this.buf.get(name); if (!p) { p = this.ready.then(() => fetch(DIR + this.man[name].file)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.st.ac.decodeAudioData(b)).catch(() => null); this.buf.set(name, p); } return p; }

  // One playing of a piece. vol, cut (a lid over it: hertz) and rate can be changed while it plays
  play(name, o = {}) {
    const st = this.st, ac = st.ac, me = { name, vol: o.vol ?? 1, cut: o.cut ?? 20000, rate: o.rate ?? 1, gone: false, set() { return me; }, stop() { me.gone = true; } }; if (!ac || !this.out || st.fast) return me;
    const t0 = ac.currentTime, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = me.cut; g.gain.value = 0; lp.connect(g); g.connect(o.free ? this.out : this.low); let on = false; this.live.add(me);
    me.set = (p, tc = 0.12) => {
      const t = ac.currentTime; if (p.vol !== undefined && Math.abs(p.vol - me.vol) > 0.006) { me.vol = p.vol; if (on) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(p.vol, t, tc); } }
      if (p.cut !== undefined && Math.abs(p.cut / me.cut - 1) > 0.02) { me.cut = p.cut; lp.frequency.setTargetAtTime(clamp(p.cut, 60, 20000), t, tc); } if (p.rate !== undefined && Math.abs(p.rate - me.rate) > 0.001) { me.rate = p.rate; me.src?.playbackRate.setTargetAtTime(p.rate, t, tc); } return me;
    };
    me.stop = (fade = 1) => { if (me.gone) return; me.gone = true; this.live.delete(me); if (!me.src) return; const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, Math.max(0.008, fade / 4)); try { me.src.stop(t + fade * 1.6 + 0.05); } catch { /* it had not begun */ } };
    this.get(name).then(b => {
      if (!b || me.gone) return; const late = o.free && !o.when ? ac.currentTime - t0 : 0; if (late > 0.35 && (o.dur || late > b.duration - 1)) { this.live.delete(me); me.gone = true; return; }      // a note that comes too late is a wrong note
      const s = me.src = ac.createBufferSource(), d = this.man[name], t = Math.max(ac.currentTime + 0.004, o.when ?? 0), off = (o.off ?? 0) + (late > 0.35 ? late : 0); s.buffer = b; s.playbackRate.value = me.rate; const L = o.loop === true ? d.loop : o.loop; if (L) { s.loop = true; s.loopStart = L[0]; s.loopEnd = L[1]; } s.connect(lp); on = true;
      g.gain.setValueAtTime(o.fade ? 0 : me.vol, t); if (o.fade) g.gain.setTargetAtTime(me.vol, t, o.fade / 3); if (o.dur) { g.gain.setTargetAtTime(0, t + o.dur, (o.out ?? 0.2) / 3); s.start(t, off, o.dur + (o.out ?? 0.2) * 1.6); } else s.start(t, off); s.onended = () => { this.live.delete(me); me.gone = true; lp.disconnect(); g.disconnect(); };
    }); return me;
  }
  // a piece that goes round and round under a page. Asking for it again only changes it
  bed(name, o = {}) { const b = this.beds.get(name); if (b && !b.gone) return b.set(o, (o.fade ?? 0.36) / 3); const n = this.play(name, { fade: 1.2, ...o, loop: true }); this.beds.set(name, n); return n; }
  // two layers of one piece, in step
  async pair(a, va, b, vb, fade = 1.2) { const era = this.st.era; await Promise.all([this.get(a), this.get(b)]); if (!this.st.ac || era !== this.st.era) return; const when = this.st.ac.currentTime + 0.05; this.bed(a, { vol: va, fade, when }); this.bed(b, { vol: vb, fade, when }); }
  mix(name, p, tc) { const b = this.beds.get(name); if (b && !b.gone) b.set(p, tc); }
  drop(name, fade = 1.5) { this.beds.get(name)?.stop(fade); this.beds.delete(name); }
  once(name, o = {}) { return this.play(name, { ...o, free: true }); }
  // one bar, or one beat, out of a piece that was recorded bar by bar
  slice(name, k, o = {}) { const d = this.man[name]; if (!d?.at) return null; const at = d.at[((k % d.at.length) + d.at.length) % d.at.length]; return this.once(name, { off: Math.max(0, at - 0.03), dur: (o.long ?? d.beat) - 0.12, out: 0.12, ...o }); }
  // hold the beds back for a moment
  dip(to = 0.2, hold = 0.6, back = 0.9) { if (!this.low) return; const g = this.low.gain, t = this.st.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.03); g.setTargetAtTime(1, t + hold, back / 3); }
  hush(fade = 1.2) { for (const m of [...this.live]) m.stop(fade); this.beds.clear(); this.pad(null); this.breath(null); }
  // a breath that can be held for as long as you like. v: how full the lungs are
  breath(k, v = 0) {
    if (k === null) { this.air?.me.stop(1.2); this.air = null; return; } const m = this.man.breaths?.marks?.[k]; if (!m) return;
    if (this.air?.k !== k) { this.air?.me.stop(1.8); this.air = { k, me: this.once('breaths', { off: m[0], loop: [m[1], m[2]], vol: 0.001, cut: 500 }) }; }
    this.air.me.set({ vol: Math.max(0.001, v ** 1.35), cut: 420 * 2 ** (5.2 * v) }, 0.10);
  }

  tick() { const ac = this.st.ac; if (!ac || !this.out) return; const k = this.st.talking ? 0.52 : 1; if (k !== this.talk) { this.talk = k; const g = this.out.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, k < 1 ? 0.09 : 0.45); } }
  // a new page lies open: let the old one go, and begin this one's
  page(i) {
    const id = i < 0 ? 'cover' : ORDER[i], next = ORDER[Math.max(0, i + 1)], B = BED[id]; this.id = id; if (!this.st.ac) return; for (const [n, b] of [...this.beds]) if (n !== B?.[0]) { b.stop(3); this.beds.delete(n); } this.breath(null); this.pad(null); if (this.low) { const g = this.low.gain, t = this.st.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.2); }
    const now = NEED[id] ?? [], soon = NEED[next] ?? []; for (const n of [...this.buf.keys()]) if (!now.includes(n) && !soon.includes(n)) this.buf.delete(n); for (const n of now) this.get(n); this.st.wait(3).then(() => { if (this.id === id) for (const n of soon) this.get(n); });
    if (B) this.st.wait(B[2]).then(() => { if (this.id === id && !this.beds.has(B[0])) this.bed(B[0], { vol: B[1], fade: 1.6 }); });
  }

  // ---- the music box
  tooth(b) { const x = b.getChannelData(0), sr = b.sampleRate, F = 670.22; let re = 0, im = 0, n = 0; for (let i = Math.floor(sr * 0.05); i < sr * 0.16; i++) { const p = 2 * Math.PI * F * i / sr; re += x[i] * Math.cos(p); im -= x[i] * Math.sin(p); n++; } const a = 2 * Math.hypot(re, im) / n; this.pin = { x, sr, F, a, ph: Math.atan2(im, re) }; }
  // the tick of a real pin letting go, brought to this pitch, and the ring that follows from it
  steel(m) {
    const ac = this.st.ac, P = this.pin; if (!P) return null; let b = this.teeth.get(m); if (b) return b; const sr = ac.sampleRate, f = hz(m) * 2 ** (Math.sin(m * 91.7) * 2.4 / 1200), k = f / P.F * P.sr / sr, T = clamp(4.1 * (P.F / f) ** 0.75, 1.1, 5), n = Math.floor(sr * Math.min(3.4, T * 0.8)); b = ac.createBuffer(1, n, sr); const y = b.getChannelData(0), w = 2 * Math.PI * f / sr, d = 10 ** (-3 / T / sr); let e = 1;
    for (let i = 0; i < n; i++) { const u = i / sr, c = clamp((u - 0.035) / 0.125, 0, 1), q = c * c * (3 - 2 * c), j = i * k, i0 = j | 0; e *= d; let v = q * e * (Math.cos(w * i + P.ph) * (1 + 0.035 * Math.sin(10.7 * u + m)) + 0.028 * e * Math.sin(2 * w * i + m)); if (q < 1 && i0 + 1 < P.x.length) v += (P.x[i0] + (P.x[i0 + 1] - P.x[i0]) * (j - i0)) / P.a * (1 - q); y[i] = v * 0.42; } for (let i = 0; i < 2000; i++) y[n - 1 - i] *= i / 2000; this.teeth.set(m, b); return b;
  }
  // one tooth. wet: how much of the room (or of the memory) is in it
  box(n, vel = 1, { wet = 0.3, soft = 0 } = {}) {
    const st = this.st, ac = st.ac; if (!ac || !st.bus || st.fast) return; const b = this.steel(n); if (!b) return; const t = ac.currentTime + 0.003, s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain(); s.buffer = b; g.gain.setValueAtTime(soft ? 0 : vel * 0.62, t); if (soft) g.gain.linearRampToValueAtTime(vel * 0.62, t + 0.05 * soft); p.pan.value = clamp((n - 84) / 40, -0.6, 0.6); w.gain.value = wet; s.connect(g); g.connect(p); p.connect(st.bus.music); p.connect(w); w.connect(st.bus.room); s.start(t);
  }
  // the reader's three words are three notes, and the third is the punctuation
  word(mark, i) { if (!(i >= 0)) return; const n = (MARK[mark] ?? MARK['.'])[Math.min(2, i)]; this.box(n + 12, 0.62, { wet: 0.7 }); this.box(n, 0.34, { wet: 0.7 }); }

  // strings that follow a hand: three or four notes, held until the next ones
  pad(notes, k = 1) {
    const st = this.st, ac = st.ac; if (!ac || !st.bus) return; const t = ac.currentTime; if (this.held) { for (const { g, os } of this.held) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.5); for (const o of os) o.stop(t + 3); } this.held = null; } if (!notes) return;
    this.held = notes.map((n, i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), w = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900 + 500 * k; lp.Q.value = 0.3; g.gain.value = 0; g.gain.setTargetAtTime(0.034 * k, t, 0.55); g.connect(lp); lp.connect(st.bus.music); w.gain.value = 0.8; lp.connect(w); w.connect(st.bus.room);
      const os = [-7, 0, 6].map((c, j) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c + i; const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = 4.6 + j * 0.4 + i * 0.13; vg.gain.value = 5; v.connect(vg); vg.connect(o.detune); v.start(t); o.connect(g); o.start(t); o.onended = () => v.stop(); return o; }); return { g, os }; });
  }
  // the night after the last page, and everybody, at the end
  rest() { this.id = 'again'; this.hush(2); for (const n of [...this.buf.keys()]) if (!NEED.again.includes(n)) this.buf.delete(n); for (const n of NEED.again) this.get(n); }
  end() { const me = this.last = this.once('end', { vol: 1.5 }); this.st.wait(53).then(() => { if (this.last === me && !me.left) this.bed('cover', { vol: 0.75, fade: 5 }); }); }
  halt() { if (this.out) this.shut(0.8); }
  shut(fade = 2.6) { if (this.last) this.last.left = true; this.last = null; this.hush(fade); }
}
