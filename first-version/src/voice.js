// Voices: the cue manifest, loading, and playback with a clock that the
// text can follow word by word. If audio can't play, the same timings run on
// a silent clock, so the game never waits on a sound.

export class Voice {
  constructor(base = 'assets/voice/') {
    this.base = base;
    this.manifest = { cues: {} };
    this.buffers = new Map();
    this.ctx = null;
    this.out = null;
    this.muted = false;
    this.silent = false;      // no audio at all: run cues on the clock
    this.playing = new Set();
  }

  async load() {
    const r = await fetch(this.base + 'manifest.json');
    this.manifest = await r.json();
  }

  attach(ctx, out) { this.ctx = ctx; this.out = out; }
  cue(id) { return this.manifest.cues[id]; }

  buffer(id) {
    if (this.buffers.has(id)) return this.buffers.get(id);
    const cue = this.cue(id);
    const p = (async () => {
      if (!cue || !this.ctx || this.silent) return null;
      const r = await fetch(this.base + cue.file);
      if (!r.ok) throw new Error('missing ' + cue.file);
      const data = await r.arrayBuffer();
      return await this.ctx.decodeAudioData(data);
    })().catch(err => { console.warn('voice', id, err); return null; });
    this.buffers.set(id, p);
    return p;
  }
  preload(ids) { for (const id of ids) this.buffer(id); }

  // Play a cue. Resolves (once loaded) to a handle:
  // { cue, elapsed(), done: Promise, stop() }. clock() gives seconds for the silent fallback.
  async play(id, { volume = 1, clock, rate = 1 } = {}) {
    const cue = this.cue(id);
    if (!cue) { console.warn('no cue', id); return null; }
    const buf = await Promise.race([this.buffer(id), new Promise(r => setTimeout(() => r(null), 4000))]);
    let resolve;
    const done = new Promise(r => (resolve = r));
    const h = { id, cue, done, stopped: false };
    if (buf && this.ctx && !this.silent) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = this.muted ? 0 : volume;
      src.connect(g).connect(this.out);
      const t0 = this.ctx.currentTime + 0.02;
      src.start(t0);
      h.elapsed = () => Math.max(0, (this.ctx.currentTime - t0) * rate);
      h.stop = () => { if (h.stopped) return; h.stopped = true; try { src.stop(); } catch (e) {} finish(); };
      const finish = () => { this.playing.delete(h); resolve(); };
      src.onended = finish;
      // safety net in case onended never fires; it counts audio time, so a
      // suspended context (a phone turned upright) doesn't end the line early
      const end = t0 + buf.duration / rate + 1.5;
      const check = () => { if (h.stopped || !this.playing.has(h)) return; if (this.ctx.currentTime >= end) finish(); else setTimeout(check, 1000); };
      setTimeout(check, (buf.duration / rate + 1.5) * 1000);
    } else {
      const now = clock || (() => performance.now() / 1000);
      const t0 = now();
      const dur = cue.duration;
      h.elapsed = () => now() - t0;
      h.stop = () => { h.stopped = true; resolve(); };
      const tick = () => {
        if (h.stopped) return;
        if (h.elapsed() >= dur) { this.playing.delete(h); resolve(); return; }
        setTimeout(tick, 30);
      };
      tick();
    }
    this.playing.add(h);
    return h;
  }

  stopAll() { for (const h of [...this.playing]) h.stop(); }
}
