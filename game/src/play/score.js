// The music. The big pieces are played by an orchestra and arrive as files; the music box, and the
// strings that answer it, are made here, note by note, because the reader's own hand plays them.
const hz = n => 440 * 2 ** ((n - 69) / 12);
export class Score {
  constructor(st) { this.st = st; }
  start() {} tick() {} page() {}
  // one tooth of a music box. wet: how much of the room (or of the memory) is in it
  box(n, vel = 1, { wet = 0.3, soft = 0 } = {}) {
    const st = this.st, ac = st.ac; if (!ac || !st.bus) return; const t = ac.currentTime + 0.005, f = hz(n), out = ac.createGain(), pan = ac.createStereoPanner(); out.gain.value = vel * 0.34; pan.pan.value = (n - 84) / 40; out.connect(pan); pan.connect(st.bus.music); const w = ac.createGain(); w.gain.value = wet; pan.connect(w); w.connect(st.bus.room);
    for (const [r, a, d] of [[1, 1, 2.6], [2.003, 0.16, 1.5], [3.01, 0.06, 0.8], [6.27, 0.17 * (1 - soft), 0.32], [17.5, 0.05 * (1 - soft), 0.07]]) { if (f * r > 16000) continue; const o = ac.createOscillator(), g = ac.createGain(), D = d * Math.min(1.4, 900 / f + 0.4); o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002 + soft * 0.03); g.gain.exponentialRampToValueAtTime(1e-4, t + D); o.connect(g); g.connect(out); o.start(t); o.stop(t + D + 0.05); }
  }
  // a breath of strings under it: three or four notes, held until the next ones
  pad(notes, k = 1) {
    const st = this.st, ac = st.ac; if (!ac || !st.bus) return; const t = ac.currentTime; if (this.held) { for (const { g, os } of this.held) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.5); for (const o of os) o.stop(t + 3); } this.held = null; } if (!notes) return;
    this.held = notes.map((n, i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), w = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900 + 500 * k; lp.Q.value = 0.3; g.gain.value = 0; g.gain.setTargetAtTime(0.034 * k, t, 0.55); g.connect(lp); lp.connect(st.bus.music); w.gain.value = 0.8; lp.connect(w); w.connect(st.bus.room);
      const os = [-7, 0, 6].map((c, j) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c + i; const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = 4.6 + j * 0.4 + i * 0.13; vg.gain.value = 5; v.connect(vg); vg.connect(o.detune); v.start(t); o.connect(g); o.start(t); o.onended = () => v.stop(); return o; }); return { g, os }; });
  }
}
