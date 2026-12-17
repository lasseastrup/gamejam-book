// Sound effects, all made on the fly with WebAudio. No files: paper, bells,
// rain, the sea and a little music-box song.

const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const MIDI = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, D6: 86, E6: 88 };

// The song from the wedding (an original tune), in 3/4. [note, beats]
const SONG = [
  ['E5', 1], ['G5', 1], ['A5', 1], ['G5', 2], ['E5', 1], ['D5', 1], ['E5', 1], ['C5', 1], ['D5', 3],
  ['E5', 1], ['G5', 1], ['A5', 1], ['C6', 2], ['B5', 1], ['A5', 1], ['G5', 1], ['E5', 1], ['G5', 3],
  ['A5', 1], ['C6', 1], ['A5', 1], ['G5', 2], ['E5', 1], ['D5', 1], ['E5', 1], ['G5', 1], ['A5', 3],
  ['G5', 1], ['E5', 1], ['D5', 1], ['C5', 2], ['D5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['C5', 3],
];
const BASS = ['C4', 'A4', 'F4', 'G4', 'C4', 'E4', 'F4', 'G4', 'A4', 'F4', 'C4', 'G4', 'F4', 'G4', 'C4', 'C4'];

export class Sfx {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.out = out;
    const len = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.white = b;
    const br = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = br.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = br;
    this.loops = {};
    this.enabled = true;
  }
  get t() { return this.ctx.currentTime + 0.005; }

  _env(g, t, a, peak, d, sustain = 0) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain || 0.0001), t + a + d);
  }

  noise({ t = this.t, dur = 0.3, type = 'bandpass', f = 1200, f2, q = 1, gain = 0.3, a = 0.005, d, buffer, rate = 1, to = this.out } = {}) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer || this.white;
    src.playbackRate.value = rate;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ctx.createGain();
    this._env(g, t, a, gain, d ?? dur);
    src.connect(flt).connect(g).connect(to);
    src.start(t, Math.random() * 1.5);
    src.stop(t + a + (d ?? dur) + 0.05);
    return src;
  }

  tone({ t = this.t, f = 440, f2, type = 'sine', gain = 0.2, a = 0.005, d = 0.4, detune = 0, to = this.out, vib = 0 } = {}) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    o.detune.value = detune;
    const g = this.ctx.createGain();
    this._env(g, t, a, gain, d);
    if (vib) {
      const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
      l.frequency.value = 5.5; lg.gain.value = vib;
      l.connect(lg).connect(o.frequency);
      l.start(t); l.stop(t + a + d + 0.1);
    }
    o.connect(g).connect(to);
    o.start(t); o.stop(t + a + d + 0.1);
    return o;
  }

  // ---- paper
  pop() {
    const t = this.t;
    this.noise({ t, dur: 0.09, f: 1800, f2: 3800, q: 1.2, gain: 0.22, a: 0.004 });
    this.tone({ t, f: 170, f2: 70, gain: 0.25, d: 0.12 });
  }
  fold() { this.noise({ dur: 0.25, f: 2400, f2: 700, q: 0.8, gain: 0.12, a: 0.03 }); }
  flip() {
    const t = this.t;
    this.noise({ t, dur: 0.9, f: 500, f2: 2600, q: 0.7, gain: 0.16, a: 0.25, d: 0.65 });
    this.noise({ t: t + 0.75, dur: 0.18, f: 1200, f2: 400, q: 0.8, gain: 0.2, a: 0.01 });
    this.tone({ t: t + 0.8, f: 120, f2: 60, gain: 0.18, d: 0.15 });
  }
  // a page landing: a soft slap of paper; the cover adds a thump of board
  pageLand(v = 0.5, cover = false) {
    this.noise({ dur: 0.1 + 0.12 * v, type: 'lowpass', f: cover ? 700 : 1500, gain: (cover ? 0.3 : 0.15) * v, a: 0.002 });
    if (cover) this.tone({ f: 92, f2: 52, gain: 0.24 * v, d: 0.24 });
    else this.noise({ dur: 0.07, f: 2800, q: 0.7, gain: 0.045 * v, a: 0.002 });
  }
  // a little board-book leaf: the swish as it goes over, and the light slap
  // when it lands on the leaves already turned
  leaf(land = false, v = 0.6) {
    if (land) { this.noise({ dur: 0.06, type: 'lowpass', f: 2100, gain: 0.05 + 0.08 * v, a: 0.002 }); return; }
    this.noise({ dur: 0.24, f: 900, f2: 3000, q: 0.8, gain: 0.035 + 0.06 * v, a: 0.05, d: 0.17 });
  }
  // paper sliding over paper: a tab in its slot
  slide(v = 0.5) { this.noise({ dur: 0.08 + 0.08 * v, f: 1700 + 1400 * v, q: 0.9, gain: 0.04 + 0.06 * v, a: 0.012 }); }
  // a flap falling shut (or open) against the page
  flap(v = 0.5) { this.noise({ dur: 0.06 + 0.07 * v, type: 'lowpass', f: 1900, gain: 0.07 + 0.13 * v, a: 0.002 }); this.tone({ f: 170, f2: 90, gain: 0.05 * v, d: 0.08 }); }
  tick() { this.noise({ dur: 0.03, f: 3000, q: 2, gain: 0.12, a: 0.001 }); this.tone({ f: 1500, gain: 0.04, d: 0.05 }); }
  tile() { this.noise({ dur: 0.05, f: 1500, q: 1.5, gain: 0.18, a: 0.002 }); this.tone({ f: 220, f2: 140, gain: 0.12, d: 0.08 }); }
  poke() { this.noise({ dur: 0.08, f: 1100 + Math.random() * 600, q: 2, gain: 0.12, a: 0.003 }); }
  thump() { this.tone({ f: 110, f2: 50, gain: 0.35, d: 0.25 }); this.noise({ dur: 0.08, type: 'lowpass', f: 800, gain: 0.15 }); }
  whoosh(up = true) { this.noise({ dur: 0.5, f: up ? 400 : 2000, f2: up ? 2200 : 400, q: 0.9, gain: 0.18, a: 0.15, d: 0.35 }); }
  sparkle() {
    const t = this.t;
    [0, 0.07, 0.14].forEach((dt, i) => this.musicNote(NOTE([MIDI.G5, MIDI.C6, MIDI.E6][i]), t + dt, 0.07, 1.2));
  }
  chime() {
    const t = this.t;
    [MIDI.C5, MIDI.E5, MIDI.G5, MIDI.C6].forEach((m, i) => this.musicNote(NOTE(m), t + i * 0.11, 0.08, 1.6));
  }
  crumple() {
    const t = this.t;
    for (let i = 0; i < 14; i++) this.noise({ t: t + i * 0.035 + Math.random() * 0.02, dur: 0.03, f: 800 + Math.random() * 3500, q: 3, gain: 0.15 + Math.random() * 0.1, a: 0.002 });
  }
  tape() { this.noise({ dur: 0.45, f: 700, f2: 3800, q: 4, gain: 0.12, a: 0.02 }); this.noise({ dur: 0.45, type: 'highpass', f: 4000, gain: 0.04, a: 0.02 }); }

  // ---- the world
  bell(times = 2) {
    const t = this.t;
    for (let k = 0; k < times; k++) {
      const s = t + k * 0.22;
      [[2350, 0.13], [3640, 0.07], [5200, 0.04]].forEach(([f, g]) => this.tone({ t: s, f, gain: g, d: 0.9, a: 0.002 }));
    }
  }
  cuckoo() {
    const t = this.t;
    this.tone({ t, f: NOTE(MIDI.A5), gain: 0.14, a: 0.03, d: 0.3, type: 'sine' });
    this.noise({ t, dur: 0.25, f: NOTE(MIDI.A5), q: 12, gain: 0.05 });
    this.tone({ t: t + 0.34, f: NOTE(MIDI.F5), gain: 0.14, a: 0.03, d: 0.4 });
    this.noise({ t: t + 0.34, dur: 0.3, f: NOTE(MIDI.F5), q: 12, gain: 0.05 });
  }
  creak(len = 1.1, pitch = 1) {
    const t = this.t;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 * pitch, t);
    for (let i = 1; i < 10; i++) o.frequency.linearRampToValueAtTime((60 + Math.random() * 45) * pitch, t + len * i / 10);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 750 * pitch; f.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12);
    g.gain.linearRampToValueAtTime(0.12, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(f).connect(g).connect(this.out);
    o.start(t); o.stop(t + len + 0.05);
  }
  creakSoft() { this.creak(0.8, 1.4); }
  knees() { this.creak(0.35, 1.8); setTimeout(() => this.creak(0.3, 2.1), 260); }
  splash() {
    const t = this.t;
    this.noise({ t, dur: 1.4, type: 'lowpass', f: 4000, f2: 300, gain: 0.35, a: 0.01, d: 1.3 });
    this.noise({ t, dur: 0.5, f: 1200, f2: 600, q: 0.6, gain: 0.2, a: 0.005 });
    for (let i = 0; i < 6; i++) this.tone({ t: t + 0.4 + Math.random() * 0.8, f: 500 + Math.random() * 600, f2: 1400 + Math.random() * 500, gain: 0.03, d: 0.06 });
  }
  drip() { this.tone({ f: 1400, f2: 700, gain: 0.1, d: 0.07 }); }
  gull() {
    const t = this.t;
    [0, 0.32, 0.55].forEach((dt, i) => this.tone({ t: t + dt, f: 1700 - i * 120, f2: 1100, type: 'triangle', gain: 0.06, a: 0.02, d: 0.25, vib: 30 }));
  }
  ring(times = 2) {
    // an old telephone bell: two rings, trilled
    const t = this.t;
    for (let k = 0; k < times; k++) for (let r = 0; r < 2; r++) {
      const s = t + k * 2.2 + r * 0.55;
      for (let i = 0; i < 10; i++) {
        this.tone({ t: s + i * 0.04, f: 980, gain: 0.07, d: 0.035, a: 0.002 });
        this.tone({ t: s + i * 0.04 + 0.02, f: 1270, gain: 0.05, d: 0.03, a: 0.002 });
      }
    }
  }
  breath(inhale = true, dur = 2.2) {
    this.noise({ dur, type: 'bandpass', f: inhale ? 500 : 900, f2: inhale ? 1100 : 400, q: 0.5, gain: 0.08, a: dur * 0.6, d: dur * 0.4, buffer: this.brown, rate: 1 });
  }
  heart() { const t = this.t; this.tone({ t, f: 60, gain: 0.3, d: 0.12 }); this.tone({ t: t + 0.22, f: 55, gain: 0.22, d: 0.14 }); }
  pushes() { this.noise({ dur: 0.6, type: 'lowpass', f: 600, gain: 0.08, a: 0.2 }); }
  lightsOn() { this.tone({ f: 100, gain: 0.08, d: 0.6, type: 'square' }); this.noise({ dur: 0.06, f: 3000, gain: 0.2 }); }
  batteryDie() { this.tone({ f: 600, f2: 90, gain: 0.08, d: 0.5, type: 'triangle' }); }
  laughTiny() { const t = this.t; [0, 0.12, 0.24].forEach(dt => this.tone({ t: t + dt, f: 900, f2: 1200, gain: 0.04, d: 0.08, type: 'triangle' })); }

  // ---- loops
  loop(name, on, make) {
    if (!on) {
      const l = this.loops[name];
      if (l) {
        const t = this.ctx.currentTime;
        l.g.gain.cancelScheduledValues(t);
        l.g.gain.setValueAtTime(l.g.gain.value, t);
        l.g.gain.linearRampToValueAtTime(0.0001, t + 1.2);
        setTimeout(() => { l.stop(); }, 1400);
        delete this.loops[name];
      }
      return;
    }
    if (this.loops[name]) return;
    this.loops[name] = make();
  }
  rain(on = true, level = 0.05) {
    this.loop('rain', on, () => {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, this.t);
      g.gain.linearRampToValueAtTime(level, this.t + 1.5);
      g.connect(this.out);
      const src = this.ctx.createBufferSource();
      src.buffer = this.white; src.loop = true;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5500;
      src.connect(hp).connect(lp).connect(g);
      src.start();
      const iv = setInterval(() => {
        if (Math.random() < 0.7) this.noise({ dur: 0.02, f: 2500 + Math.random() * 3000, q: 4, gain: 0.05 + Math.random() * 0.05, a: 0.001, to: g });
      }, 60);
      return { g, stop: () => { clearInterval(iv); try { src.stop(); } catch (e) {} } };
    });
  }
  sea(on = true, level = 0.12) {
    this.loop('sea', on, () => {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, this.t);
      g.gain.linearRampToValueAtTime(level, this.t + 2);
      g.connect(this.out);
      const src = this.ctx.createBufferSource();
      src.buffer = this.brown; src.loop = true;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      const sw = this.ctx.createGain(); sw.gain.value = 0.6;
      const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      lfo.frequency.value = 0.13; lg.gain.value = 0.4;
      lfo.connect(lg).connect(sw.gain);
      src.connect(lp).connect(sw).connect(g);
      src.start(); lfo.start();
      return { g, stop: () => { try { src.stop(); lfo.stop(); } catch (e) {} } };
    });
  }
  room(on = true, level = 0.02) {
    this.loop('room', on, () => {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, this.t);
      g.gain.linearRampToValueAtTime(level, this.t + 2);
      g.connect(this.out);
      const src = this.ctx.createBufferSource();
      src.buffer = this.brown; src.loop = true;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
      src.connect(lp).connect(g);
      src.start();
      return { g, stop: () => { try { src.stop(); } catch (e) {} } };
    });
  }

  // ---- music
  musicNote(f, t, gain = 0.08, d = 1.4, to = this.out) {
    this.tone({ t, f, gain, d, a: 0.003, to });
    this.tone({ t, f: f * 2.01, gain: gain * 0.25, d: d * 0.5, a: 0.002, to });
    this.tone({ t, f: f * 4.2, gain: gain * 0.08, d: d * 0.2, a: 0.001, to });
  }
  humNote(f, t, len, gain = 0.05, to = this.out) {
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f / 2;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.12);
    g.gain.setValueAtTime(gain, t + len * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
    l.frequency.value = 5; lg.gain.value = 3;
    l.connect(lg).connect(o.frequency);
    o.connect(lp).connect(g).connect(to);
    o.start(t); o.stop(t + len + 0.05); l.start(t); l.stop(t + len + 0.05);
  }
  // Play the song. mode: 'box' (music box), 'phone' (tinny), 'hum'. Returns a stop function.
  song({ mode = 'box', loops = 1, tempo = 132, level = 1, onEnd, notes = SONG.length } = {}) {
    this.stopSong();
    const beat = 60 / tempo;
    const bus = this.ctx.createGain();
    bus.gain.value = level;
    let dest = bus;
    if (mode === 'phone') {
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
      const pk = this.ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2500; pk.gain.value = 8;
      bus.connect(hp).connect(pk).connect(this.out);
    } else bus.connect(this.out);
    let t = this.ctx.currentTime + 0.1;
    const start = t;
    for (let k = 0; k < loops; k++) {
      let bar = 0, beatInBar = 0;
      for (const [nm, len] of SONG.slice(0, notes)) {
        const f = NOTE(MIDI[nm]);
        if (mode === 'hum') this.humNote(f, t, len * beat * 0.98, 0.06, dest);
        else this.musicNote(f, t, mode === 'phone' ? 0.07 : 0.06, 1.2, dest);
        if (beatInBar === 0 && mode !== 'hum') this.musicNote(NOTE(MIDI[BASS[bar % BASS.length]]) / 2, t, 0.035, 1.6, dest);
        beatInBar += len;
        while (beatInBar >= 3) { beatInBar -= 3; bar++; }
        t += len * beat;
      }
    }
    const total = t - start;
    const timer = setTimeout(() => { this._song = null; onEnd?.(); }, total * 1000 + 100);
    this._song = { bus, timer, stop: () => { clearTimeout(timer); const n = this.ctx.currentTime; bus.gain.cancelScheduledValues(n); bus.gain.setValueAtTime(bus.gain.value, n); bus.gain.linearRampToValueAtTime(0.0001, n + 0.4); setTimeout(() => bus.disconnect(), 600); } };
    return total;
  }
  stopSong() { this._song?.stop(); this._song = null; }

  // A few quiet music-box notes now and then.
  ambient(on = true, { scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], level = 0.03, every = 3.5 } = {}) {
    clearInterval(this._amb);
    if (!on) return;
    this._amb = setInterval(() => {
      if (Math.random() < 0.55) {
        const n = scale[Math.floor(Math.random() * scale.length)];
        this.musicNote(NOTE(MIDI[n]), this.t, level, 2.2);
        if (Math.random() < 0.3) this.musicNote(NOTE(MIDI[n]) * 1.5, this.t + 0.25, level * 0.6, 2.2);
      }
    }, every * 1000);
  }
}

// A stand-in that does nothing, for when there is no audio.
export const silentSfx = new Proxy({}, { get: () => () => 0 });
