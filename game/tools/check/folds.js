// Checks the paper: plays the book by itself and, at every page turn, folds
// both spreads (the one being left and the one arriving) from open to shut,
// then reports any card that passes through another card or through a page,
// any card that sticks out of the shut book, and any card the engine listed
// as too big for where it stands (window.__game.layoutIssues). At the open
// spread it pokes every card too: the little give of a poked card must not take
// it, or what's glued on it, into anything, the card it's glued to included.
// See "The rule" in story/pop-up-design.md.
//
//   node tools/check/folds.js [from] [until] [base-url]
//   (defaults: cover, end, http://127.0.0.1:8765/)
//
// from and until are chapter ids (cover, act1, p1 … p14, back); until can be
// "end". Serve the game first (in game/: python3 -m http.server 8765). A whole
// run is slow in a headless browser, so run the acts side by side:
//
//   for r in "cover act2" "act2 act3" "act3 act4" "act4 end"; do node tools/check/folds.js $r & done; wait
//
// Exits with 1 if it finds anything. Needs Playwright with Chromium
// (npx playwright install chromium).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [from = 'cover', until = 'end', BASE = 'http://127.0.0.1:8765/'] = process.argv.slice(2);
const core = fs.readFileSync(path.join(__dirname, 'foldcore.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// every page turn, before the page moves: sweep both spreads
const hook = `
  window.__sweeps = [];
  const hookTimer = setInterval(() => {
    const g = window.__game;
    if (!g || !g.book) return;
    clearInterval(hookTimer);
    // the chapter that made each spread, to name it by
    setInterval(() => { const s = g.d.made; if (s && !s.__chapter) s.__chapter = g.chapter; }, 20);
    const sweep = (s, role) => window.__sweeps.push({ chapter: s.__chapter || g.chapter, role, ...window.__folds.sweep(s) });
    window.__sweepLast = () => { if (g.book.current) sweep(g.book.current, 'last'); };
    const book = g.book, orig = book.onTurnStart;
    book.onTurnStart = t => {
      try {
        for (const [role, s] of [['leaving', t.from], ['arriving', t.to]]) if (s) sweep(s, role);
      } catch (e) { window.__sweeps.push({ error: String(e.stack || e) }); }
      return orig.call(book, t);
    };
    window.__hooked = true;
  }, 5);`;

const name = p => `${p.id} (${p.mount}${p.scenery ? ', scenery' : ''}, x ${p.x} z ${p.z})`;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let found = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript({ content: core + hook });
    await page.goto(`${BASE}index.html#start=${from}&auto&fast&dt=0.3&nopost`);
    await page.waitForFunction(() => window.__hooked, null, { timeout: 120000 });
    const t0 = Date.now();
    let last = '';
    for (;;) {
      const st = await page.evaluate(() => ({ ch: window.__game.chapter, done: !!window.__game.done }));
      if (st.ch !== last) { console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${st.ch}`); last = st.ch; }
      if (st.done || (until !== 'end' && st.ch === until)) break;
      if (Date.now() - t0 > 40 * 60 * 1000) { console.log('timed out'); found++; break; }
      await sleep(2000);
    }
    // and the spread it stopped on, folded shut as well
    await page.evaluate(() => window.__sweepLast());
    const sweeps = await page.evaluate(() => window.__sweeps);
    const issues = await page.evaluate(() => (window.__game.layoutIssues || []).slice());
    errors.push(...await page.evaluate(() => window.__game.errors.slice()));

    console.log(`\n${sweeps.length} spreads folded shut, from ${from} to ${until}: ${[...new Set(sweeps.map(s => s.chapter))].join(', ')}`);
    for (const s of sweeps) {
      if (s.error) { console.log(`ERROR in the check: ${s.error}`); found++; continue; }
      const when = r => r.give ? `as ${r.give === 'everything at once' ? 'everything gives at once' : r.give + ' gives'}, open` : `${r.from}–${r.to}°`;
      const lines = [
        ...s.pairs.map(r => `${name(r.a)} ${r.swap ? 'changes places with' : 'passes through'} ${name(r.b)}, ${when(r)} (worst ${r.worst}${r.give ? '' : ` at ${r.worstAt ?? r.from}°`})`),
        ...s.pages.map(r => `${name(r.p)} goes through a page, ${when(r)} (by ${-r.worst})`),
        ...s.outside.map(r => `${name(r.p)} sticks out of the book, ${r.from}–${r.to}° (by ${r.worst})`),
      ];
      if (!lines.length) continue;
      found += lines.length;
      console.log(`${s.chapter}, ${{ leaving: 'as the page turns away from it', arriving: 'as the page turns to it', last: 'where the run stopped' }[s.role]}:`);
      for (const l of lines) console.log(`  ${l}`);
    }
    for (const i of issues) { console.log(`too big for where it stands: ${i.id} at x ${i.x} z ${i.z}, sticks out ${i.over}`); found++; }
    for (const e of errors) { console.log(`page error: ${e}`); found++; }
    console.log(found ? `\n${found} problems` : '\nAll clear: no paper passes through paper.');
  } finally {
    await browser.close();
  }
  process.exit(found ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
