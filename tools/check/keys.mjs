// node tools/check/keys.mjs [from] [to]: reads the book with nothing but the space bar, as somebody does who can't drag. Pages by name (p4, act2) or number; cover is where it starts, again where it ends.
// (needs a web server for game/ : BASE=http://127.0.0.1:8765/). Every page has to come to its end; says how often the key was needed
import { createRequire } from 'node:module';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', page = x => x === 'cover' ? -1 : x === 'end' ? PAGES.length : isNaN(x) ? nr(x) : +x, from = page(process.argv[2] ?? 'cover'), to = page(process.argv[3] ?? 'again');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (let i = from; i <= to; i++) {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.stack.slice(0, 600)); });
  await p.goto(`${base}index.html?sim&q=0${i < 0 ? '' : `&p=${i}`}`); await p.waitForFunction('window.ready', null, { timeout: 90000, polling: 200 });
  const r = await p.evaluate(async i => {
    const st = game, key = k => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })), here = () => st.at ?? -1, t0 = st.t; let n = 0, wait = 0, seen = 0, done = false; const at = [];
    await Promise.all(st.need(Math.max(0, i))?.ready ?? []); document.getElementById('goTap').click(); await new Promise(r => setTimeout(r, 60)); const again = st.restart; st.restart = () => { done = true; again(); };
    for (let k = 1; st.t - t0 < 700 && !done; k++) {
      st.tick(1 / 30); if (k % 4 === 0) await new Promise(r => setTimeout(r, 0)); if (here() !== i) { done = true; break; }
      if (k % 15) continue; const w = [...st.waits].filter(w => w.auto && !w.busy && w.t > 0.8); if (!w.length && !st.yours.tapped) continue;        // it waits: one press, then a while to see what comes of it
      if (st.t - wait < 1.6) continue; wait = st.t; key(' '); n++; if (at.length < 60) at.push(Math.round(st.t - t0)); void seen;
    }
    return { done, n, t: Math.round(st.t - t0), at, left: done ? '' : [...st.waits].map(w => w.test.toString().slice(0, 120) + ' | ' + (w.auto?.toString().slice(0, 80) ?? 'no step')).join(' ;; ') };
  }, i);
  if (!r.done) bad++; console.log(`${r.done ? 'ok   ' : 'STUCK'} ${PAGES[i] ?? 'cover'}: ${r.t} s, ${r.n} presses at ${r.at.join(' ')}${r.left ? '\n   ' + r.left : ''}`); await p.close();
}
await b.close(); console.log(bad ? `${bad} wrong` : 'the space bar reads it all'); process.exit(bad ? 1 : 0);
