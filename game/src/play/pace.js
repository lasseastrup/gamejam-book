// How much this computer can draw. Only computers ask: a phone or a tablet keeps the quality it was given (main.js).
//   strong()  a first answer in a few hundredths of a second, on a tiny canvas of its own, before anything is loaded: can it be ultra at all?
//   Pace      how many points a picture may have (gfx.budget, in millions): measured behind the loading screen, and watched while the game runs.
//             Whoever falls behind gets fewer points within a second or two, and if that isn't enough, the quality below.
// What a computer turned out to be good for is remembered, for this graphics card.
import { ULTRA } from '../core/gfx.js';

const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render|\bwarp\b/i, NEED = 0.30, GOAL = 10.5, LEAST = 0.55, now = () => performance.now();
const LOOK = `#version 300 es
precision highp float; uniform sampler2D t; uniform float k; out vec4 o;
void main() { vec2 p = gl_FragCoord.xy * 0.00097 + k; vec4 s = vec4(0.0); float a = k; for (int i = 0; i < 32; i++) { a += 2.399963; s += texture(t, p + vec2(cos(a), sin(a)) * 0.01 * sqrt(float(i)) + s.xy * 0.0001); } o = s / 32.0; }`;

export function strong(store) {
  const c = document.createElement('canvas'); c.width = c.height = 1; let gl = null; try { gl = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false, depth: false }); } catch { /* no such thing here */ } if (!gl) return { ok: false, card: '' };
  const info = gl.getExtension('WEBGL_debug_renderer_info'), card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), end = ok => { gl.getExtension('WEBGL_lose_context')?.loseContext(); return { ok, card }; };
  if (SOFT.test(card)) return end(false);
  const had = store.get('pace'); if (had?.card === card) { if (had.no > 0) { store.set('pace', { ...had, no: had.no - 1 }); return end(false); } if (had.budget) return end(true); }       // it couldn't last time: for a few evenings nobody asks again
  try {
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, LOOK)); gl.linkProgram(p); gl.useProgram(p); const k = gl.getUniformLocation(p, 'k');
    const tex = (n, d) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; }, d = new Uint8Array(512 * 512 * 4); for (let i = 0; i < d.length; i++) d[i] = i * 7919 >> 3;
    const to = tex(2048, null); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0); tex(512, d); const px = new Uint8Array(4);
    const go = n => { const t = now(); gl.viewport(0, 0, n, n); gl.uniform1f(k, Math.random()); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return now() - t; };
    go(8); const idle = Math.min(go(8), go(8), go(8)), t0 = now(); let n = 128, best = 0; while (n < 2048 && go(n) - idle < 5) n *= 2;
    while (best < NEED && now() - t0 < 170) best = Math.max(best, n * n / 1e6 / Math.max(0.15, go(n) - idle));       // a card that slept needs a moment to wake up
    return end(best >= NEED);
  } catch { return end(false); }
}

export class Pace {
  constructor(st, store, card) { this.st = st; this.store = store; this.card = card; this.skip = 60; this.D = []; this.bad = 0; this.good = 0; this.most = Infinity; this.fine = 0.0215; this.last = null; }
  set(b) { const G = this.st.gfx; G.budget = b; G.resize(G.cssW, G.cssH, G.dpr, true); this.skip = 20; this.D.length = 0; }
  keep(o) { this.store.set('pace', { card: this.card, ...o }); }
  // the quality below, for good (as soon as its programs are built)
  async less() { this.off = true; this.keep({ no: 4 }); await this.st.gfx.change(2); }

  // behind the loading screen: two sizes, some pictures of each. Every picture is waited for, so this counts what the graphics card and the rest need together
  async start() {
    const G = this.st.gfx, gl = G.r.getContext(), px = new Uint8Array(4), had = this.store.get('pace'), nap = () => new Promise(r => setTimeout(r, 0)), draw = () => { G.render(1 / 60); G.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    const time = async (b, long) => { this.set(b); draw(); await nap(); draw(); const T = [], t0 = now(); while (T.length < 4 || (T.length < 40 && now() - t0 < long)) { const t = now(); draw(); T.push(now() - t); if (T.length % 4 === 0) await nap(); } T.sort((a, b) => a - b); return T[T.length >> 2]; };
    const a = await time(0.7, 140); if (a > 42) { await this.less(); return false; } const b = await time(2.1, 90), k = Math.max(0.05, (b - a) / 1.4), fix = Math.max(0, a - 0.7 * k); let budget = (GOAL - fix) / k; this.seen = { a, b, budget };
    if (budget < LEAST) { if (a > 26) { await this.less(); return false; } budget = LEAST; }
    if (had?.card === this.card && had.most) { this.most = had.most * 1.15; budget = Math.min(budget, this.most); }              // it fell behind once with more than that. Perhaps it was only busy: every time it may try a little more
    this.set(Math.min(16, budget)); draw(); draw(); return true;
  }

  // once for every picture. dt: how long the one before took
  tick(dt) {
    const G = this.st.gfx; if (this.off || G.tier !== ULTRA || !G.budget) return; if (this.skip > 0) { this.skip--; return; } this.D.push(dt); if (this.D.length < 12 || this.D.reduce((s, d) => s + d, 0) < 0.6) return;
    const D = this.D.sort((a, b) => a - b), n = Math.ceil(D.length * 0.88), m = D.slice(0, n).reduce((s, d) => s + d, 0) / n; this.D = [];              // without the few late ones: something was being loaded
    const all = G.cssW * G.cssH * G.dpr * G.dpr / 1e6, b = Math.min(G.budget, all);
    if (m > this.fine) {
      this.good = 0; if (++this.bad < (m > 0.034 ? 1 : 2)) return; this.bad = 0; const L = this.last;
      if (L && m > L.m * 0.93) { if (m > 0.042) { this.less(); return; } this.last = null; this.fine = m * 1.15; this.most = Infinity; this.keep({ budget: L.b }); this.set(L.b); return; }        // fewer points didn't help, so it isn't the graphics card: a battery saver shows thirty pictures a second and no more. Then they may as well be good ones
      if (b <= LEAST * 1.01) { if (m > 0.030) this.less(); return; }
      this.last = { m, b }; this.most = b * 0.95; const to = Math.max(LEAST, b * Math.min(0.85, Math.max(0.45, 0.0175 / m))); this.keep({ budget: to, most: this.most }); this.set(to); return;
    }
    this.bad = 0; this.last = null; if (m < 0.0108 && b < all && b * 1.25 < this.most) { if (++this.good >= 4) { this.good = 0; this.set(b * 1.25); } } else this.good = 0;                     // a fast screen shows that there is room for more
  }
}
