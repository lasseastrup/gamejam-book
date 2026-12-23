// node tools/check/eyes.mjs [from] [to]: the book reads itself (pages by name, cover, end), and the reader's eyes are watched sixty times a second. They may go fast, but they must never jump from one picture to the next
// (needs a web server for game/ : BASE=http://127.0.0.1:8765/). LIMIT: how far the picture may shift beside where it was going anyway, as a share of its height. What happens behind closed eyes or in the dark doesn't count, and neither do shakes
import { createRequire } from 'node:module';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', from = process.argv[2] ?? 'cover', to = process.argv[3] ?? 'end', LIMIT = +(process.env.LIMIT ?? 0.03), END = to === 'end' ? PAGES.length : isNaN(to) ? nr(to) : +to;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0, now = null; p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.stack.slice(0, 500)); });
await p.goto(`${base}index.html?sim&auto&q=0${from === 'cover' ? '' : '&p=' + from}`); await p.waitForFunction('window.ready', null, { timeout: 110000, polling: 200 });
await p.evaluate(() => {
  const cam = game.gfx.cam, E = game.eyes, W = window.watch = { t: 0 }, ch = new MessageChannel(); let done = null, at = null, v = null; ch.port1.onmessage = () => done?.(); W.nap = () => new Promise(f => { done = f; ch.port2.postMessage(0); }); Object.defineProperty(E, 'shake', { get: () => 0, set: () => {} });
  // how far the picture moved since the last look, at the distance the lens is set to, and how much that differs from the step before
  W.look = () => { const e = cam.matrixWorld.elements, h = 2 * Math.tan(cam.fov * Math.PI / 360), z = Math.max(0.3, game.gfx.focus), q = [e[12], e[13], e[14], e[8], e[9], e[10], e[0], e[1], e[2]], u = at && q.map((x, i) => (x - at[i]) / (i < 3 ? z : i > 5 ? 2 : 1) / h), j = u && v ? Math.hypot(...u.map((x, i) => x - v[i])) : 0; at = q; v = u; return j; };
});
for (;;) {
  const r = await p.evaluate(async LIMIT => {
    const L = [], t0 = performance.now(), on = id => document.getElementById(id).classList.contains('on'); while (performance.now() - t0 < 1500) { for (let i = 0; i < 4; i++) { game.tick(1 / 60); watch.t += 1 / 60; const j = watch.look(); const l = game.gfx.look; if (j > LIMIT && Math.max(l.lid ?? 0, l.fade ?? 0) < 0.95) L.push([watch.t.toFixed(1), Math.round(j * 100), game.book.at.toFixed(2)]); } await watch.nap(); }
    return { L, at: game.at ?? -1, t: watch.t, over: on('title') && watch.t > 60 };
  }, LIMIT);
  if (r.at !== now) { now = r.at; console.log(`${PAGES[now] ?? 'cover'} (${Math.round(r.t)} s)`); } for (const [t, j, at] of r.L) { bad++; console.log(`   JUMP at ${t} s, by ${j} % of the picture, the book at ${at}`); }
  if (r.at >= END || r.over || r.t > 3000) break;
}
await b.close(); console.log(bad ? `${bad} wrong` : 'the eyes never jump'); process.exit(bad ? 1 : 0);
