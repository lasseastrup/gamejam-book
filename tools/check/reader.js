// node tools/check/reader.js <from> <to>: plays the pages by hand, without pictures: finds what the page waits for, takes hold of it on the screen, drags it, lets go
// env W H (screen), TOUCH=1, SEED, MAX seconds of game per page, SLOPPY = how far off (pixels) the finger lands
// WAY=line: the finger doesn't go the way the thing goes, but straight from its beginning to its end, as people do. BOW: it sags on its way by this share of the screen's height (negative: it goes over the top)
// Then every drag also says how far the thing went in the biggest step of a sixtieth of a second (1 = all the way), and LEAPT if it didn't go with the finger
const { chromium } = require('playwright');
(async () => {
  const { PAGES, nr } = await import('../../game/src/play/pages.js'), page = x => x === 'cover' ? -1 : x === 'end' ? PAGES.length : isNaN(x) ? nr(x) : +x, [from, to] = process.argv.slice(2).map(page), END = PAGES.length, W = +(process.env.W || 1120), H = +(process.env.H || 630), MAX = +(process.env.MAX || 420);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); let nw = 0; p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall|AudioContext|ScriptProcessor|404/.test(m.text()) && ++nw < 20) console.log(m.type(), m.text().slice(0, 500)); }); p.on('pageerror', e => { if (++nw < 20) console.log('PAGEERROR', e.stack.slice(0, 900)); });
  await p.goto(`http://127.0.0.1:8765/index.html?sim&q=0&p=${from}`); await p.waitForFunction('window.ready', { timeout: 90000 });
  await p.evaluate(({ sloppy, touch, line, bow }) => {
    const st = game, cv = document.getElementById('gl'), H = st.hands, log = window.rlog = []; cv.setPointerCapture = () => {}; st.fast = 1; const R = cv.getBoundingClientRect();
    const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x + R.left, clientY: y + R.top, pointerId: 1, isPrimary: true, pointerType: touch ? 'touch' : 'mouse', bubbles: true, cancelable: true }));
    let ti = 0; let T = 0, act = null, rest = 0.6, yo = 0; const tries = new Map(), rnd = () => Math.random() * 2 - 1, name = g => { const S = st.here, i = S ? S.grabs.indexOf(g) : -1; return g === st.pg ? 'page' : i >= 0 ? 'g' + i : 'other'; };
    window.robot = dt => {
      T += dt; const y = document.getElementById('yours'); if (y.classList.contains('on') && !y.classList.contains('said')) { yo += dt; if (yo > 0.7) { yo = -9; y.click(); } } else yo = 0;
      if (document.getElementById('title').classList.contains('on') && T > 5) { ti += dt; if (ti > 3) { ti = -99; log.push({ note: 'the book is shut again; begin once more', reads: st.reads, T: +T.toFixed(1) }); document.getElementById('goTap').click(); } }
      if (document.getElementById('end').classList.contains('on') && !window.fx) { window.fx = (window.fx ?? 0) + 1; const S = st.here; log.push({ note: 'end card: ' + document.getElementById('end').innerText.replace(/\n+/g, ' / '), T: +T.toFixed(1), taps: S.taps.length }); const x = S.taps[0]; if (x) { const v = x.obj.getWorldPosition(new (Object.getPrototypeOf(st.gfx.cam.position).constructor)()); v.y += x.up || 0; const q = H.screen(v); ev('pointerdown', q.x, q.y); ev('pointerup', q.x, q.y); log.push({ note: 'tapped the fox', x: Math.round(q.x), y: Math.round(q.y) }); } }
      if (act) {
        const a = act, g = a.g; a.t += dt; const k = Math.min(1, a.t / a.d), e = k * k * (3 - 2 * k); let q;
        if (g.centre) { const c = H.screen(g.centre()).clone(), an = a.a0 + (g.sense ?? 1) * a.turn * 2 * Math.PI * k; q = { x: c.x + Math.cos(an) * a.r, y: c.y + Math.sin(an) * a.r }; }
        else if (g.drag) q = { x: a.x0 + g.drag[0] * H.len * (a.to - a.t0) * e, y: a.y0 + g.drag[1] * H.len * (a.to - a.t0) * e };
        else if (line) { const p0 = H.screen(g.at(a.t0)).clone(), p1 = H.screen(g.at(a.to)); q = { x: p0.x + (p1.x - p0.x) * k + a.ox, y: p0.y + (p1.y - p0.y) * k + bow * H.h * Math.sin(Math.PI * k) + a.oy }; }
        else { const s = H.screen(g.at(a.t0 + (a.to - a.t0) * e)); q = { x: s.x + a.ox, y: s.y + a.oy }; }
        if (g.want !== undefined && !g.free && k < 1) { a.step = Math.max(a.step ?? 0, Math.abs(g.want - (a.w ?? a.t0))); a.w = g.want; }
        a.out = Math.max(a.out, -q.x, -q.y, q.x - H.w, q.y - H.h); q.x = Math.min(H.w - 3, Math.max(3, q.x)); q.y = Math.min(H.h - 3, Math.max(3, q.y)); ev('pointermove', q.x, q.y); a.last = q;
        if (a.t > a.d + 0.3) { ev('pointerup', q.x, q.y); act = null; rest = 0.9; log.push({ at: st.book.at.toFixed(2), T: +T.toFixed(1), g: name(g), try: a.n, from: [Math.round(a.x0), Math.round(a.y0)], to: [Math.round(q.x), Math.round(q.y)], got: a.got, t: [+a.t0.toFixed(2), +g.t.toFixed(2)], px: Math.round(a.px), out: Math.round(a.out), ...(line ? { step: +(a.step ?? 0).toFixed(3), ...(a.step > 0.3 ? { note: 'LEAPT' } : {}) } : {}) }); }
        return;
      }
      if ((rest -= dt) > 0) return;
      const ws = [...st.waits].filter(w => w.hint?.isGrab && w.hint.on); let g = ws[0]?.hint; if (!g) { const idle = [...st.waits].length && [...H.grabs].filter(x => x.on && x !== st.pg); if (!idle || !idle.length || (window.lazy = (window.lazy ?? 0) + dt) < 7) return; g = idle[Math.floor(Math.random() * idle.length)]; log.push({ note: 'nothing asked for; moving ' + name(g), T: +T.toFixed(1) }); } window.lazy = 0;
      const n = (tries.get(ws[0] ?? g) ?? 0) + 1; tries.set(ws[0] ?? g, n); const to = g.lureTo ?? (g.free ? g.t + 0.5 : g.t < g.max - 0.03 * (g.max - g.min) ? g.max : g.min), spots = g.spots ? g.spots() : [g.at(g.t)], c = g.centre ? H.screen(g.centre()).clone() : null;
      let s = spots.map(q => H.screen(q).clone()).find(q => q.x > 8 && q.y > 8 && q.x < H.w - 8 && q.y < H.h - 8) ?? H.screen(g.at(g.t)).clone(); const px = Math.max(46, H.size(spots[0], g.reach)); if (c) { const r = Math.min(px * 0.6, 90); s = { x: c.x, y: c.y + r }; if (s.y > H.h - 6) { s.y = H.h - 6; } }
      if (s.x < 4 || s.y < 4 || s.x > H.w - 4 || s.y > H.h - 4) { tries.set(ws[0] ?? g, n - 1); window.off = (window.off ?? 0) + 0.3; rest = 0.3; if (window.off > 5) { log.push({ note: 'OFF SCREEN for 5 s: ' + name(g), x: Math.round(s.x), y: Math.round(s.y), T: +T.toFixed(1) }); window.off = 0; } return; } window.off = 0;
      if (window.wantShot && n === 1 && !window.shotDone?.has(ws[0])) { (window.shotDone ??= new Set()).add(ws[0]); window.posed = { g: name(g), x: Math.round(s.x), y: Math.round(s.y) }; rest = 0.05; return; }
      const x0 = s.x + rnd() * sloppy, y0 = s.y + rnd() * sloppy; ev('pointermove', x0, y0); ev('pointerdown', x0, y0); const h = H.screen(g.at(g.t));
      act = { g, t: 0, d: 1.5 + 0.5 * Math.random(), to, t0: g.t, x0, y0, ox: x0 - h.x, oy: y0 - h.y, n, px, got: H.held === g ? 'yes' : H.held ? 'OTHER ' + name(H.held) : 'MISSED', out: 0, a0: Math.PI / 2, r: c ? Math.hypot(x0 - c.x, y0 - c.y) : 0, turn: g.turns ?? 2 };
    };
  }, { sloppy: +(process.env.SLOPPY || 14), touch: !!process.env.TOUCH, line: process.env.WAY === 'line', bow: +(process.env.BOW || 0) });
  // begin as a reader does
  await p.evaluate(w => { window.wantShot = w; document.getElementById('goTap').click(); }, !!process.env.POSE); let npose = 0, nshot = 0, offs = 0, seen = 0, last = from, lt = 0, total = 0; const t0 = Date.now();
  for (;;) {
    const r = await p.evaluate(async () => { for (let i = 0; i < 150 && !window.posed; i++) { robot(1 / 30); game.tick(1 / 30); if (i % 2 === 0) await new Promise(r => setTimeout(r, 0)); } const w = [...game.waits].map(w => String(w.test).slice(0, 60)); const posed = window.posed; window.posed = null; return { posed, at: game.book.at, run: game.at, log: rlog.splice(0), waits: w, said: game.said }; }); total += 5; lt += 5;
    if (r.posed) { await p.evaluate(async () => { await Promise.all(game.sets.filter(Boolean).flatMap(s => s.ready)); for (let i = 0; i < 2; i++) game.draw(0.016); game.dark(); const m = document.createElement('div'); m.id = 'mk'; m.style.cssText = 'position:fixed;width:26px;height:26px;border:3px solid #f0f;border-radius:50%;z-index:99;transform:translate(-50%,-50%)'; document.body.append(m); }); await p.evaluate(q => { const m = document.getElementById('mk'), R = document.getElementById('gl').getBoundingClientRect(); m.style.left = q.x + R.left + 'px'; m.style.top = q.y + R.top + 'px'; }, r.posed); const f = `${process.env.POSE}-${r.run}-${++npose}.png`; await p.screenshot({ path: f }); await p.evaluate(() => document.getElementById('mk').remove()); }
    for (const l of r.log) { console.log(JSON.stringify(l)); if (/OFF|MISSED|OTHER/.test(JSON.stringify(l)) && nshot < +(process.env.SHOTS || 2)) { await p.evaluate(async () => { await Promise.all(game.sets.filter(Boolean).flatMap(s => s.ready)); for (let i = 0; i < 2; i++) game.draw(0.016); game.dark(); }); const f = `${process.env.OUT || '../ear/'}stuck-${r.run}-${++nshot}.png`; await p.screenshot({ path: f }); console.log('picture', f); if (/OFF/.test(JSON.stringify(l))) offs++; } } if (offs >= +(process.env.SHOTS || 2)) { console.log('GIVING UP on', r.run); break; } if (r.run !== last) { console.log(`== page ${last} took ${lt} s of play -> ${r.run}`); last = r.run; lt = 0; } void seen;
    if (lt > MAX) { console.log('STUCK on', r.run, 'at', r.at.toFixed(2), r.waits); break; } if (r.run > to || (r.run < from && from < END) || (to >= END && total > 150)) break; if (Date.now() - t0 > +(process.env.LIMIT || 108) * 1000) { console.log('out of time on page', r.run, 'after', lt, 's; at', r.at.toFixed(2), r.waits); break; }
  }
  await b.close();
})();
