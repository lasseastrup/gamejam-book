// The reader's own voice. It is only listened to while the book is waiting for
// it, it never leaves this tab and is gone when the tab is closed, and what
// counts is how it is said, not what: how loud, how long. A tap does the same.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// A phone wants to know what the sound is for: a book that reads aloud is heard with the ringer off too, and while it listens it may listen
export const route = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* then the phone decides */ } };

export class Mic {
  constructor(st) { this.st = st; this.on = false; this.takes = {}; this.level = 0; this.ref = null; }
  get able() { return !!navigator.mediaDevices?.getUserMedia; }
  // ask once, at the start
  async ask() { if (!this.able) return false; try { const s = await this.stream(); s.getTracks().forEach(t => t.stop()); this.on = true; } catch { this.on = false; } route('playback'); if (this.st.ac?.state !== 'running') this.st.ac?.resume?.(); return this.on; }
  stream() { route('play-and-record'); return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); }

  // Listen until something has been said. each(level, voiced) while it goes on.
  // Gives { loud, dur, buf } or null when stopped
  async listen(each, { max = 5, pause = 0.62 } = {}) {
    const ac = this.st.ac; if (!this.on || !ac) return null; let s; try { s = await this.stream(); } catch { this.on = false; route('playback'); return null; } if (this.cancel) { s.getTracks().forEach(t => t.stop()); route('playback'); return null; }
    const src = ac.createMediaStreamSource(s), sp = ac.createScriptProcessor(1024, 1, 1), hp = ac.createBiquadFilter(), mute = ac.createGain(); hp.type = 'highpass'; hp.frequency.value = 110; mute.gain.value = 0; src.connect(hp); hp.connect(sp); sp.connect(mute); mute.connect(ac.destination);
    const chunks = [], hist = [], step = 1024 / ac.sampleRate, full = this.ref ? clamp(this.ref * 4.5, 0.03, 0.3) : 0.12; let t = 0, heard = 0, still = 0, from = -1, peak = 0, sum = 0, n = 0;
    // how quiet the room is: the quietest fifth of the last second and a half. Right at the start the reader may already be talking
    const floor = () => { const h = hist.slice(-64).sort((a, b) => a - b); return Math.min(h.length ? h[Math.floor(h.length * 0.2)] : 0.004, t < 0.7 ? 0.010 : 0.06); }; let low = 0.004;
    return new Promise(done => {
      const end = r => { sp.onaudioprocess = null; for (const x of [src, hp, sp, mute]) try { x.disconnect(); } catch { /* gone already */ } s.getTracks().forEach(q => q.stop()); route('playback'); this.stop = null; this.level = 0; if (ac.state !== 'running' && !document.hidden) ac.resume?.(); done(r); };
      this.stop = () => end(null);
      sp.onaudioprocess = e => {
        const x = e.inputBuffer.getChannelData(0); let q = 0; for (let i = 0; i < x.length; i++) q += x[i] * x[i]; const rms = Math.sqrt(q / x.length); t += step; chunks.push(x.slice()); if (rms > 1e-5) hist.push(rms);
        if (heard === 0) { low = floor(); if (chunks.length > 40) { chunks.shift(); } } else if (heard > 3) low = floor();                                // a noise that never ends is a noise
        const voiced = hist.length > 3 && rms > Math.max(low * 3.2, 0.0062); this.level += (clamp(rms / full) - this.level) * 0.5;
        if (voiced) { if (heard === 0) from = Math.max(0, chunks.length - 8); heard += step; still = 0; peak = Math.max(peak, rms); sum += rms * rms; n++; } else if (heard) still += step;
        each?.(this.level, heard);
        if (heard && heard < 0.16 && still > 0.35) { heard = 0; still = 0; peak = 0; sum = 0; n = 0; }             // a cough, a chair
        else if (heard && (still > pause || heard > max)) end(this.take(chunks.slice(from), Math.floor((still - 0.2) / step), Math.sqrt(sum / n), heard));
      };
    });
  }
  // cut to what was said and brought up to where the actors are. How loud it was goes by how loud this reader was the first time
  take(keep, tail, rms, dur) {
    const ac = this.st.ac, len = Math.max(1, Math.min(keep.length, keep.length - tail)) * 1024, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); keep.slice(0, len / 1024).forEach((c, i) => d.set(c, i * 1024));
    const f = Math.min(900, len >> 2); for (let i = 0; i < f; i++) { d[i] *= i / f; d[len - 1 - i] *= i / f; } const g = Math.min(20, 0.115 / Math.max(rms, 1e-4)); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * g * 1.05) * 0.95;
    const db = 20 * Math.log10(rms), loud = this.ref ? clamp(0.45 + (db - 20 * Math.log10(this.ref)) / 22) : clamp((db + 42) / 30); this.ref ??= rms; return { loud, dur, buf };
  }
  // The takes live as long as this tab does, and nowhere else: going to another page from the list must not make the book forget them
  keep(name, r) {
    this.takes[name] = r; try { const x = r.buf.getChannelData(0), n = x.length >> 1, a = new Int16Array(n); for (let i = 0; i < n; i++) a[i] = (x[2 * i] + x[2 * i + 1]) * 16383; const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); const all = JSON.parse(sessionStorage.getItem('omt.voice') || '{}'); all[name] = { rate: r.buf.sampleRate / 2, d: btoa(s), loud: r.loud, dur: r.dur }; sessionStorage.setItem('omt.voice', JSON.stringify(all)); } catch { /* then only in memory */ }
  }
  find(name) {
    const ac = this.st.ac; if (this.takes[name]?.buf || !ac) return this.takes[name]; try { const k = JSON.parse(sessionStorage.getItem('omt.voice') || '{}')[name]; if (k) { const u = Uint8Array.from(atob(k.d), c => c.charCodeAt(0)), a = new Int16Array(u.buffer), buf = ac.createBuffer(1, a.length, k.rate), d = buf.getChannelData(0); for (let i = 0; i < a.length; i++) d[i] = a[i] / 32767; this.takes[name] = { loud: k.loud, dur: k.dur, buf, mine: true }; } } catch { /* the actors know it too */ } return this.takes[name];
  }
  halt() { this.cancel = true; this.stop?.(); try { this.src?.stop(); } catch { /* over already */ } this.src = null; }
  forget() { this.takes = {}; this.ref = null; try { sessionStorage.removeItem('omt.voice'); } catch { /* nothing was kept */ } }
  // give a take back, older or younger than it was. Without one, the actor says it
  play(name, { rate = 1, vol = 1, far = 0, actor } = {}) {
    const st = this.st, k = this.find(name); if (!k?.buf || !st.ac || st.fast) return st.say(actor, { quiet: true, vol, rate: 1 });
    const ac = st.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = k.buf; s.playbackRate.value = rate; g.gain.value = vol; let o = g; s.connect(g); if (far) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200 - far * 3600; o.connect(lp); o = lp; } o.connect(st.bus.voice); if (st.bus.room) { const w = ac.createGain(); w.gain.value = 0.12 + far * 0.6; o.connect(w); w.connect(st.bus.room); } s.start(); this.src = s; return st.wait(k.buf.duration / rate);
  }
}

// The three words on the screen: hollow until you say them, or tap them
export class Yours {
  constructor(st, el) { this.st = st; this.el = el; el.addEventListener('click', () => this.tapped?.()); }
  // mark: what the act does to them. loud: said with every letter a capital
  // keep: the name the take is remembered by. actor: who says it when you tap
  async say({ mark = '.', words = ['one', 'more', 'time'], loud = false, keep = null, actor = 'act1.card', each, pre = '', soft = false, end = true, slow = 0, answer = null, notes = true } = {}) {
    const st = this.st, el = this.el, W = words.map((w, i) => (loud ? w.toUpperCase() : w) + (i === words.length - 1 ? mark : '')); el.innerHTML = '';
    const b = W.map(w => { const x = document.createElement('b'); x.textContent = w; x.dataset.t = w; el.append(x); return x; }), sm = document.createElement('small'), can = st.mic.on; sm.innerHTML = can ? `<span class="ear"></span>${soft ? 'say it softly, or tap' : slow ? 'say it slowly, or tap' : loud ? 'shout it, or tap' : 'say it, or tap'}` : 'tap'; el.append(sm); void pre;
    const note = i => { if (notes) st.score?.word(mark, i + 3 - W.length); };
    el.className = 'on'; st.duck?.(can ? (loud ? 0.34 : 0.16) : 0.6); const fill = p => b.forEach((x, i) => x.style.setProperty('--f', clamp(p * W.length - i))); fill(0); let res = null;
    const tap = new Promise(ok => { this.tapped = () => { this.tapped = null; ok('tap'); }; if (st.auto) st.wait(1).then(() => this.tapped?.()); });
    if (can) { st.mic.cancel = false; const said = st.mic.listen((l, h) => { el.style.setProperty('--loud', l.toFixed(2)); const p = clamp(h / (slow || 0.85)); fill(p * 0.98); each?.(l, p); }, slow ? { max: slow * 2.2, pause: 1.5 } : {}); const r = await Promise.race([tap, said.then(x => x ?? tap)]); if (r !== 'tap') res = { ...r, mine: true }; else { st.mic.cancel = true; st.mic.stop?.(); } } else await tap;
    this.tapped = null; el.classList.add('said'); fill(res ? 1 : 0);
    // the book says it back: three words, three notes. On the cards of the acts everybody does
    if (res) { if (keep) st.mic.keep(keep, res); st.duck?.(1); if (answer) st.score?.once(answer); else W.forEach((w, i) => { st.wait(0.02 + i * 0.17).then(() => note(i)); }); await st.wait(0.35); }
    else { const c = st.voice.cues[actor], on = {}, w = c?.lines.flatMap(l => l.words) ?? []; w.forEach((x, i) => { const s = x[0].toLowerCase().replace(/[^a-z0-9']/g, ''); on[s] = () => { fill((i + 1) / w.length); note(i + W.length - w.length); each?.(loud ? 0.9 : 0.4, (i + 1) / w.length); }; }); await st.say(actor, { on, quiet: true, rate: slow ? 0.84 : 1 }); fill(1); st.duck?.(1); if (answer) st.score?.once(answer); res = { loud: loud ? 0.75 : 0.35, dur: 1, mine: false }; }
    st.said++; st.duck?.(1); if (end) { await st.wait(0.45); this.away(); } return res;
  }
  away() { this.el.classList.remove('on', 'said'); }
  halt() { this.tapped = null; this.away(); }
}
