// node tools/check/jumps.js <seed> <how many>: picks pages from the list at any moment, now and then two in a row, and looks for anything the old page left behind
const { chromium } = require('playwright');
(async () => {
  let seed = +(process.argv[2] || 1); const N = +(process.argv[3] || 12), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
  let bad = 0; p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.stack.slice(0, 500)); }); p.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { if (!/ReadPixels|GPU stall|AudioContext/.test(m.text())) console.log(m.type(), m.text().slice(0, 200)); } });
  await p.goto('http://127.0.0.1:8765/index.html?sim&auto&q=0'); await p.waitForFunction(() => window.ready, null, { timeout: 60000, polling: 200 });
  const sim = (s, until) => p.evaluate(async ([s, until]) => { const st = game, f = until ? new Function('st', 'return ' + until) : null; let t = 0; for (; t < s; t += 1 / 30) { st.tick(1 / 30); await new Promise(r => setTimeout(r, 0)); if (f?.(st)) return t; } return f ? -1 : t; }, [s, until]);
  const n = await p.evaluate(() => document.querySelectorAll('#pages .list button').length), t0 = Date.now(); for (let i = 0; i < N && Date.now() - t0 < 95000; i++) {
    const before = rnd() * rnd() * 40 + 0.3; await sim(before); const from = await p.evaluate(() => [game.at, +game.book.at.toFixed(2), [...game.voice.now].map(m => m.id).join(' '), document.getElementById('yours').className]);
    const k = Math.floor(rnd() * n) - 1, twice = rnd() < 0.2; await p.evaluate(([k, twice]) => { const btn = document.querySelectorAll('#pages .list button'); if (twice) btn[(k + 7) % btn.length].click(); btn[k + 1].click(); }, [k, twice]); if (twice) { await sim(rnd() * 3); await p.evaluate(k => document.querySelectorAll('#pages .list button')[k + 1].click(), k); }
    const t = k < 0 ? await sim(20, "document.getElementById('title').classList.contains('on') && st.gfx.look.lid < 0.01") : await sim(30, `st.at === ${k} && Math.abs(st.book.at - ${k}) < 0.001 && !st.flying && st.gfx.look.lid < 0.01`);
    const s = await p.evaluate(() => { const st = game, live = new Set(st.sets.filter(Boolean).flatMap(S => [...S.grabs])); return { at: st.at, stray: [...st.hands.grabs].filter(g => g !== st.pg && !live.has(g)).length, sets: st.sets.map((x, i) => x ? i : -1).filter(i => i >= 0).length, time: st.time, dream: st.gfx.look.dream ?? 0, soft: st.gfx.look.soft ?? 0, spin: st.eyes.spin, sq: st.book.sq ?? 0, yours: document.getElementById('yours').className, voices: [...st.voice.now].map(m => m.id).join(' '), every: st.every.length, title: document.getElementById('title').className, end: document.getElementById('end').className }; });
    const wrong = t < 0 || s.stray || s.time !== 1 || s.dream || s.soft || s.spin || s.sq > 1e-4 || s.every || s.end.includes('on') || (k >= 0 && s.title.includes('on')); if (wrong) bad++;
    console.log(wrong ? 'WRONG' : 'ok', JSON.stringify(from), (twice ? '⇒⇒ ' : '→ ') + k, t.toFixed(1) + 's', wrong ? JSON.stringify(s) : s.voices);
    if (k < 0) await p.evaluate(() => document.getElementById('goTap').click());
  }
  console.log(bad ? bad + ' problems' : 'all fine'); await b.close();
})();
