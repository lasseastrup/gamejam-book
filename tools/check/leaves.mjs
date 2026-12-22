// The pages of the big book: no leaf may go through the cover, the back or another leaf, however many are in the air at once,
// and no page may jump. Opens and shuts the book at every width of riffle, then flies through it the way page 10, the end, and going on where you stopped do.
// node tools/check/leaves.mjs   (needs a web server for game/ : BASE=http://127.0.0.1:8765/)
import { createRequire } from 'node:module';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
p.on('pageerror', e => { console.log('PAGEERROR', e.stack.slice(0, 600)); process.exitCode = 1; });
await p.goto(base + 'index.html?sim&q=0'); await p.waitForFunction('window.ready');
const { out: bad, fast } = await p.evaluate(async ([last, ten, two]) => {
  const st = window.game, k = st.book, V = k.front.position.constructor, out = [], fast = [], PI = Math.PI, W = 1.3, T = 0.0043, B = 0.034, deg = x => (x * 180 / PI).toFixed(1);
  // the outer edge of a leaf, seen from the gutter: how far round it has gone
  const tip = m => { m.updateMatrix(); return new V(W, 0, 0).applyMatrix4(m.matrix); }, round = v => { const a = Math.atan2(v.y - k.gutter(k.at), v.x); return a < -PI / 2 ? a + 2 * PI : a; };
  const look = what => {
    const t = k.leaves.map(tip), a = t.map(round), F = k.front, A = F.rotation.z, R = k.back.rotation.z;
    t.forEach((v, j) => {
      const c = v.x * Math.sin(A) - (v.y - F.position.y) * Math.cos(A), d = -v.x * Math.sin(R) + (v.y - k.back.position.y) * Math.cos(R) - B;
      if (c < T * 0.4) out.push(`${what} at ${k.at.toFixed(3)}: leaf ${j} is ${(T - c).toFixed(4)} through the cover`);
      if (d < T * 0.4) out.push(`${what} at ${k.at.toFixed(3)}: leaf ${j} is ${(T - d).toFixed(4)} through the back`);
      if (j && a[j] > a[j - 1] + 0.003) out.push(`${what} at ${k.at.toFixed(3)}: leaf ${j} (${deg(a[j])}) is over leaf ${j - 1} (${deg(a[j - 1])})`);
    }); return a;
  };
  k.squeeze(0); for (const w of [1, 1.5, 2, 3, 5]) for (let i = 0; i <= (k.K + 1) * 40; i++) { k.set(-1 + i / 40, w); look(`riffle ${w}`); }
  for (const [from, to, d, r] of [[-1, 2, 2.0, 2], [-1, two, 2.3, 3], [-1, ten - 5, 3.2, 5], [-1, last, 4.4, 5], [last, -1, 4.6, 5], [ten, two + 0.47, 3, 6], [two + 0.47, two + 0.985, 3.4, 1], [two + 0.985, ten, 2.8, 6]]) {
    k.set(from); let was = look('flight'), done = false, most = 0; st.fly(to, d, r).then(() => { done = true; }); for (let i = 0; !done && i < 600; i++) { for (const t of [...st.tweens]) { t.t = Math.min(t.d, t.t + 1 / 60); t.f(t.e(t.t / t.d), t.t); if (t.t >= t.d) { st.tweens.delete(t); t.done(); } } await 0; const a = look(`${from} to ${to}`); a.forEach((x, j) => { const g = Math.abs(x - was[j]); most = Math.max(most, g); if (g > 0.21) out.push(`${from} to ${to}: leaf ${j} jumps ${deg(g)} degrees in one picture, at ${k.at.toFixed(3)}`); }); was = a; }
    fast.push(`${from} to ${to}: at most ${deg(most)} degrees a picture`); if (Math.abs(k.at - to) > 1e-6) out.push(`${from} to ${to}: ended at ${k.at}`);
  }
  return { out, fast };
}, [PAGES.length - 1, nr('p10'), nr('p2')]);
for (const l of fast) console.log(l); for (const l of bad.slice(0, +(process.env.MAX ?? 24))) console.log('  ' + l); console.log(bad.length ? `${bad.length} things wrong` : 'clean'); await b.close(); process.exit(bad.length || process.exitCode ? 1 : 0);
