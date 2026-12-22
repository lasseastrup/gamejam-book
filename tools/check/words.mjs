// node tools/check/words.mjs [page …]: plays each page by itself and asks, twice a second, what stands behind the floating words
// (needs a web server for game/ : BASE=http://127.0.0.1:8765/). W, H = the screen, a phone if not given. Lines over a plain wall or the sky are fine; a face is not
import { createRequire } from 'node:module';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', width = +(process.env.W ?? 844), height = +(process.env.H ?? 390);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), list = (process.argv.length > 2 ? process.argv.slice(2) : PAGES).map(x => isNaN(x) ? nr(x) : +x);
for (const i of list) {
  const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 600)));
  await p.goto(`${base}index.html?sim&auto&q=0&p=${i}`); await p.waitForFunction('window.ready', null, { timeout: 90000, polling: 200 }); await p.addStyleTag({ content: '#words, #words * { transition: none !important; }' });
  const rows = await p.evaluate(async i => {
    const T = await import('three'), st = game, seen = new Map(), ray = new T.Raycaster(), cam = st.eyes.cam; await Promise.all(st.need(i)?.ready ?? []); ray.layers.set(0);
    for (let k = 1; st.t < 300 && Math.round(st.book.at) === i; k++) {
      st.tick(1 / 30); if (k % 6 === 0) await new Promise(r => setTimeout(r, 0)); const boxes = k % 15 ? null : st.words.where(), S = st.sets[i]; if (!boxes || !S) continue; st.gfx.scene.updateMatrixWorld();
      boxes.forEach(([x0, y0, x1, y1], q) => {
        let hit = 0, all = 0, people = 0; const who = {};
        for (let a = 0; a < 14; a++) for (let c = 0; c < 3; c++) {
          all++; ray.setFromCamera(new T.Vector2((x0 + (x1 - x0) * (a + 0.5) / 14) * 2 - 1, 1 - (y0 + (y1 - y0) * (0.25 + 0.25 * c)) * 2), cam); const h = ray.intersectObject(S.j.g, true)[0]; if (!h) continue; let f = null, n = null; for (let o = h.object; o; o = o.parent) { f ??= o.userData.figure; n ??= o.name || null; }
          hit++; if (f) people++; who[f ?? n] = (who[f ?? n] ?? 0) + 1;
        }
        const key = st.words.lines[q].d.innerText.replace(/\s+/g, ' '), v = seen.get(key) ?? { hit: 0, people: 0 }; if (hit / all > v.hit) Object.assign(v, { hit: hit / all, who, t: st.t }); v.people = Math.max(v.people, people / all); seen.set(key, v);
      });
    }
    return [...seen];
  }, i);
  console.log(`== ${PAGES[i]}: ${rows.length} lines`); for (const [k, v] of rows.sort((a, b) => b[1].people - a[1].people)) if (v.people > 0.04 || v.hit > 0.3) console.log(`   over people ${(v.people * 100).toFixed(0).padStart(3)} %, over paper ${(v.hit * 100).toFixed(0).padStart(3)} %, at ${v.t.toFixed(0)} s: "${k}"  (${Object.entries(v.who).sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => q.join(' ')).join(', ')})`); await p.close();
}
await b.close();
