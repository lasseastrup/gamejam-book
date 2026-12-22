// A spread can name other states it can be left in (S.states = { name: fn }); those are checked too.
// node tools/check/folds.mjs [page …]   (a name: p4, act2, first; or its number. Needs a web server for game/ : BASE=http://127.0.0.1:8765/. Q=4 checks the finer cut of ultra)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', src = readFileSync(new URL('./folds.js', import.meta.url), 'utf8');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 600))); await p.route('**/check-folds.js', r => r.fulfill({ contentType: 'text/javascript', body: src }));
await p.addInitScript(() => localStorage.setItem('omt.foxes', JSON.stringify(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p13', 'p14'])));      // the last page with everybody on it
await p.goto(base + `index.html?sim&q=${process.env.Q ?? 0}&p=0`); await p.waitForFunction('window.ready'); await p.evaluate(() => import('./check-folds.js')); const list = (process.argv.length > 2 ? process.argv.slice(2) : PAGES).map(x => isNaN(x) ? nr(x) : +x); let bad = 0;
for (const i of list) { const r = await p.evaluate(async i => { const S = game.need(i); await Promise.all(S.ready); const r = window.checkFolds(game, i); for (const [n, f] of Object.entries(S.states ?? {})) { f(); game.tick(0.03); r.push(...window.checkFolds(game, i).map(x => `[${n}] ${x}`)); } game.drop(i); return r; }, i); console.log(`${PAGES[i]}: ${r.length ? '' : 'clean'}`); for (const l of r.slice(0, +(process.env.MAX ?? 24))) console.log('  ' + l); bad += r.length; }
await b.close(); process.exit(bad ? 1 : 0);
