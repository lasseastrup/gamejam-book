// The voices of the poem, and the words that float up as they are spoken.
export const bare = w => w.toLowerCase().replace(/[^a-z0-9']/g, '');

export class Words {
  constructor(el) { this.el = el; this.lines = []; this.max = 2; }
  // a line comes in below, the older ones move up out of its way, and only then let go. Never more than two rows: they float above the paper, not over it
  // big: a shout, or a line of very few words. three: the three words this book is about, and they are red
  line(words, big, three) {
    const d = document.createElement('div'); d.className = 'line' + (big ? ' big' : '') + (three ? ' three' : ''); const spans = words.map(([t, style]) => { const s = document.createElement('span'); s.className = 'w' + (style ? ' ' + style : ''); s.textContent = t; d.append(s, ' '); return s; });
    d.style.transition = 'none'; this.el.append(d); const h = d.offsetHeight; for (const l of this.lines) l.y -= h; const me = { d, y: 0, spans, h }; this.lines.push(me); d.style.transform = 'translate(-50%, 0)'; void d.offsetWidth; d.style.transition = ''; this.lay(); return me;
  }
  lay() { const n = this.lines.length, room = this.el.offsetTop * 0.92; this.lines.forEach((l, i) => { const age = n - 1 - i; l.d.style.transform = `translate(-50%, ${l.y}px)`; if (age >= this.max || (age && l.h - l.y > room)) this.leave(l); else if (age >= 1) l.d.classList.add('old'); }); this.lines = this.lines.filter(l => !l.gone); }
  // where the lines are floating, as parts of the picture: [left, top, right, bottom] of each
  where() { if (!this.lines.length) return null; const o = this.el.offsetParent?.getBoundingClientRect(); if (!o?.width) return null; return this.lines.map(l => { const r = l.d.getBoundingClientRect(); return [(r.left - o.left) / o.width, (r.top - o.top) / o.height, (r.right - o.left) / o.width, (r.bottom - o.top) / o.height]; }); }
  // on the page that breathes, so do they: a little larger with the air in
  air(k) { k = Math.round(k * 200) / 200; if (k !== (this.k ?? 0)) { this.k = k; this.el.style.setProperty('--air', k); } }
  leave(l) { if (l.gone) return; l.gone = true; l.d.classList.add('gone'); setTimeout(() => l.d.remove(), 1600); }
  clear() { for (const l of this.lines) this.leave(l); this.lines = []; }
}

export class Voice {
  constructor(st) { this.st = st; this.cues = {}; this.buf = new Map(); this.used = new Map(); this.turn = 0; this.now = new Set(); this.base = 'assets/voice/'; }
  async load(url) { const m = await (await fetch(url)).json(); this.cues = m.cues; }
  get(id) {
    const c = this.cues[id]; if (!c || !this.st.ac) return Promise.resolve(null); this.used.set(id, this.turn);
    if (!this.buf.has(id)) this.buf.set(id, fetch(this.base + c.file).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.st.ac.decodeAudioData(b)).catch(() => null)); return this.buf.get(id);
  }
  ready(...ids) { for (const p of ids) for (const i of p.endsWith('*') ? Object.keys(this.cues).filter(k => k.startsWith(p.slice(0, -1))) : [p]) this.get(i); }
  // another page lies open: a line that nobody asked for since the page before the last one is let go (unpacked, the whole poem would be 200 MB)
  page() { this.turn++; for (const [k, n] of [...this.used]) if (n < this.turn - 1) { this.used.delete(k); this.buf.delete(k); } }
  // Say a cue, or some of its lines. on: { word: fn } calls back as that word is spoken ("word#2"
  // for its second time, end when it's over). quiet: a sound without words on the screen. tight: without the breath before it
  async say(id, { on = {}, quiet = false, vol = 1, rate = 1, lines = null, tight = false, pan = 0, show = false } = {}) {
    const st = this.st, c = this.cues[id]; if (!c) { console.warn('no cue', id); on.end?.(); return; }
    const L = lines ? c.lines.slice(lines[0], lines[1]) : c.lines, k0 = lines ? lines[0] : 0, t0 = k0 > 0 ? Math.max(0, tight ? L[0].start - 0.05 : (c.lines[k0 - 1].end + L[0].start) / 2) : 0, t1 = lines && lines[1] < c.lines.length ? (L[L.length - 1].end + c.lines[lines[1]].start) / 2 : c.duration;
    let live = null; const era = st.era, b = await this.get(id); if (era !== st.era) return new Promise(() => {}); const words = (c.speaker === 'narrator' || show) && !quiet, seen = {}, ev = [];
    L.forEach((l, i) => {      // a line is laid down a moment before its first word, so that the one above is out of the way when that word comes
      ev.push([l.start - 0.20, () => { if (!words) return; if (i && l.stanza !== L[i - 1].stanza) st.words.clear(); l.el = st.words.line(l.words, l.words.length < 4 && l.words.some(w => /b/.test(w[1]) || /^[“"]?[A-Z]{2,}[^a-z]*$/.test(w[0])), show && /^one more time/.test(l.words.map(w => bare(w[0])).join(' '))); }]);
      l.words.forEach((w, k) => { const s = bare(w[0]); seen[s] = (seen[s] ?? 0) + 1; const f = on[s + '#' + seen[s]] ?? (seen[s] === 1 ? on[s] : null); ev.push([w[2] - 0.04, () => { if (words) l.el?.spans[k].classList.add('on'); f?.(); }]); });
    });
    if (on.end) ev.push([t1 - 0.02, on.end]); ev.sort((a, b2) => a[0] - b2[0]);
    if (b && st.ac.state === 'running' && !st.fast) {
      const src = st.ac.createBufferSource(), g = st.ac.createGain(), now = st.ac.currentTime; src.buffer = b; src.playbackRate.value = rate; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(vol, now + (t0 ? 0.03 : 0.002)); const len = (t1 - t0) / rate; g.gain.setValueAtTime(vol, now + Math.max(0.03, len - 0.04)); g.gain.linearRampToValueAtTime(t1 < c.duration ? 0 : vol, now + len);
      live = { src, g }; let out = g; if (pan && st.ac.createStereoPanner) { out = st.ac.createStereoPanner(); out.pan.value = pan; g.connect(out); } src.connect(g); out.connect(st.bus.voice); src.start(now, t0); src.stop(now + len + 0.05);
    }
    const me = { t: 0, id, ev: ev.map(e => [(e[0] - t0) / rate, e[1]]), dur: (t1 - t0) / rate, nar: c.speaker === 'narrator', live }; this.now.add(me); st.talking = true;
    await new Promise(done => { me.done = done; }); this.now.delete(me); if (!this.now.size) st.talking = false;
  }
  // the reader went on before it was over: let it fall silent
  hush(d = 0.35) { for (const m of [...this.now]) { m.ev.length = 0; if (m.live) { const t = this.st.ac.currentTime, p = m.live.g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0, t, d / 3); m.live.src.stop(t + d * 2); } m.done(); } this.st.words.clear(); }
  // the page it belonged to is gone: it falls silent, and nobody goes on waiting for the end of it
  halt(d = 0.3) { for (const m of this.now) m.done = () => {}; this.hush(d); this.now.clear(); this.st.talking = false; }
  tick(dt) { for (const m of [...this.now]) { m.t += dt; while (m.ev.length && m.ev[0][0] <= m.t) m.ev.shift()[1](); if (m.t >= m.dur) m.done(); } }
}
