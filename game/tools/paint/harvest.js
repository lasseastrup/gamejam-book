// Records every drawing and every printed ground the game makes, as guide
// pictures to paint over.
//
//   node tools/paint/harvest.js [base-url]      (default http://127.0.0.1:8765/)
//
// Plays each act by itself (#auto, fast, with #harvest and #vector), collects
// window.__harvest, and writes tools/paint/guides/*.png and
// tools/paint/harvest.json. Each drawing appears once, named after the page
// and card it first shows up on: p01-mum-1, p01-mum-2 (a second state), …
// Needs Playwright with Chromium (npx playwright install chromium).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const OUT = __dirname;
const RUNS = [['cover', 'act1'], ['act1', 'act2'], ['act2', 'act3'], ['act3', 'act4'], ['act4', 'act5'], ['act5', 'done']];
const LONG = 1024;   // longest side of a guide, in pixels

const pad2 = id => id.replace(/^p(\d)$/, 'p0$1');

async function play(browser, [from, until]) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${BASE}index.html#start=${from}&auto&fast&speed=4&dt=0.3&harvest&vector`);
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(500);
    const s = await page.evaluate(() => ({ ch: window.__game?.chapter, done: window.__game?.done, err: window.__game?.errors.length }));
    if (s.err || errors.length) throw new Error(`${from}: ${errors.concat(await page.evaluate(() => window.__game.errors)).join(' | ')}`);
    if (s.done || (until !== 'done' && s.ch === until)) break;
    if (Date.now() - t0 > 30 * 60 * 1000) throw new Error(`${from}: timed out at ${s.ch}`);
  }
  const h = await page.evaluate(() => window.__harvest);
  await page.close();
  console.log(`${from}: ${Object.keys(h.arts).length} drawings, ${Object.keys(h.grounds).length} grounds, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return h;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  // three at a time: each one is a whole game drawing in software
  const results = [];
  for (let i = 0; i < RUNS.length; i += 3) results.push(...await Promise.all(RUNS.slice(i, i + 3).map(r => play(browser, r))));

  // merge, keeping the order things first appear in
  const arts = {}, grounds = {};
  for (const h of results) {
    for (const [k, a] of Object.entries(h.arts)) {
      if (arts[k]) { for (const p of a.pages) if (!arts[k].pages.includes(p)) arts[k].pages.push(p); } else arts[k] = a;
    }
    for (const [k, g] of Object.entries(h.grounds)) if (!grounds[k]) grounds[k] = g;
  }

  // names: a drawing keeps the name it had in an earlier harvest, so its
  // painting still matches; a new drawing takes the lowest number its card
  // has free, in the order the drawings first appear (a card drawn afresh
  // starts again at -1, so its states read in order)
  const prev = fs.existsSync(path.join(OUT, 'harvest.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'harvest.json'))) : { arts: {}, grounds: {} };
  const used = new Set(Object.keys(arts).filter(k => prev.arts[k]).map(k => prev.arts[k].name));
  const named = Object.entries(arts).map(([key, a]) => {
    if (prev.arts[key]) return [key, a, prev.arts[key].name];
    const base = `${pad2(a.page)}-${a.id}`;
    let n = 1;
    while (used.has(`${base}-${n}`)) n++;
    used.add(`${base}-${n}`);
    return [key, a, `${base}-${n}`];
  });
  // a name that now stands for a different drawing: its old painting no
  // longer fits, so it goes (git still has it); a name no drawing has now is
  // only listed
  const was = new Map(Object.entries(prev.arts).map(([k, e]) => [e.name, k]));
  const ART = path.join(OUT, '..', '..', 'assets', 'art');
  const stale = named.filter(([key, , name]) => was.has(name) && was.get(name) !== key).map(([, , name]) => name);
  for (const name of stale) {
    for (const f of [path.join(ART, name + '.webp'), path.join(OUT, 'raw', name + '.png'), path.join(OUT, 'raw', name + '.json')]) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
  if (stale.length) console.log(`drawn afresh, old paintings removed: ${stale.join(', ')}`);
  const now = new Set(named.map(([, , name]) => name));
  const gone = [...was.keys()].filter(name => !now.has(name));
  if (gone.length) console.log(`no longer drawn: ${gone.join(', ')}`);

  // guides: each drawing alone on a clear background, longest side LONG
  fs.mkdirSync(path.join(OUT, 'guides'), { recursive: true });
  const page = await browser.newPage();
  await page.goto(BASE + 'index.html#vector');
  const out = { arts: {}, grounds: {} };
  for (const [key, a, name] of named) {
    const [bx, by, bw, bh] = a.box;
    const s = LONG / Math.max(bw, bh);
    const w = Math.max(8, Math.round(bw * s)), h = Math.max(8, Math.round(bh * s));
    const png = await page.evaluate(async ({ inner, box, w, h }) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${w}" height="${h}">${inner}</svg>`;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      return c.toDataURL('image/png');
    }, { inner: a.inner, box: a.box, w, h });
    fs.writeFileSync(path.join(OUT, 'guides', name + '.png'), Buffer.from(png.split(',')[1], 'base64'));
    const { inner, ...meta } = a;
    out.arts[key] = { name, ...meta, w, h };
  }
  const taken = new Set(Object.values(prev.grounds).map(g => g.name));
  for (const [key, g] of Object.entries(grounds)) {
    let name = prev.grounds[key]?.name;
    if (!name) {
      name = `${pad2(g.page)}-ground-${g.side}`;
      for (let i = 2; taken.has(name); i++) name = `${pad2(g.page)}-ground-${g.side}-${i}`;
      taken.add(name);
    }
    fs.writeFileSync(path.join(OUT, 'guides', name + '.png'), Buffer.from(g.png.split(',')[1], 'base64'));
    const { png, ...meta } = g;
    out.grounds[key] = { name, ...meta };
  }
  fs.writeFileSync(path.join(OUT, 'harvest.json'), JSON.stringify(out, null, 1));
  console.log(`wrote ${named.length} drawings and ${Object.keys(grounds).length} grounds to ${OUT}`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
