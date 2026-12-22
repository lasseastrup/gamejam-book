// node tools/check/moves.mjs [spread …]: plays each page from its beginning to its end and watches for paper that cuts through paper on the way
// (needs a web server for game/ : BASE=http://127.0.0.1:8765/). EVERY = seconds between two looks
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', src = readFileSync(new URL('./folds.js', import.meta.url), 'utf8'), every = +(process.env.EVERY ?? 0.2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), list = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [...Array(20).keys()]; let bad = 0;
for (const i of list) {
  const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 600))); await p.route('**/check-folds.js', r => r.fulfill({ contentType: 'text/javascript', body: src }));
  await p.addInitScript(() => localStorage.setItem('omt.foxes', '[1,2,3,5,6,7,9,10,11,12,14,15,17,18]')); await p.goto(`${base}index.html?sim&auto&q=0&p=${i}`); await p.waitForFunction('window.ready', null, { timeout: 90000, polling: 200 }); await p.evaluate(() => import('./check-folds.js'));
  const r = await p.evaluate(async ({ i, every }) => {
    const st = game, seen = new Map(); await Promise.all(st.need(i).ready); let t = 0, next = 0.8, end = 0;
    for (; t < 400 && end < 1; t += 1 / 30) { st.tick(1 / 30); if (t > next) { next = t + every; window.checkMoves(st, i, seen); await new Promise(r => setTimeout(r, 0)); } if (st.at !== i) end += 1 / 30; }
    return { t, out: [...seen].map(([k, r]) => ({ k, ...r })).filter(r => r.size > r.rest + 0.008).sort((a, b) => b.size - a.size) };
  }, { i, every });
  console.log(`spread ${i}: ${r.t.toFixed(0)} s, ${r.out.length || 'nothing'}${r.out.length ? ' crossing' : ''}`); for (const x of r.out.slice(0, +(process.env.MAX ?? 16))) console.log(`  ${x.size.toFixed(3)} (at rest ${x.rest.toFixed(3)}) after ${x.when.toFixed(1)} s, ${x.n} looks, ${x.k}  ${x.at}  ${x.said}`); bad += r.out.length; await p.close();
}
await b.close(); process.exit(bad ? 1 : 0);
