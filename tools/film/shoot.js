// node shoot.js <cut.js> <out folder> <W> <H> <q> <fps> [clips…]: takes the clips of a cut out of the game, picture by picture. Every clip into its own folder.
// A clip by its id; B:120-240 takes only those pictures of it, so that several can share a long one (whatever is there already is not taken again)
//   DRAWS=2     how often every picture is drawn before it is taken: in ultra (q 4) light and edges are gathered over several
//   SCALE=0.8   in ultra: drawn that much smaller than it is taken
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), DRAWS = +(process.env.DRAWS ?? 1), SCALE = +(process.env.SCALE ?? 1);
(async () => {
  const [cutf, out, W, H, q, fps, ...ids] = process.argv.slice(2), cut = require(path.resolve(cutf)), jobs = (ids.length ? ids : cut.clips.map(c => c.id)).map(s => { const [id, r] = s.split(':'), c = cut.clips.find(c => c.id === id); if (!c) throw new Error('no clip ' + id); const N = Math.round(c.dur * fps), [a, b] = r ? r.split('-').map(Number) : [0, N]; return { c, N, a, b: Math.min(N, b) }; });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const { c, N, a: from, b: to } of jobs) {
    const d = path.join(out, c.id), file = i => path.join(d, String(i).padStart(4, '0') + '.jpg'); fs.mkdirSync(d, { recursive: true }); let first = from; while (first < to && fs.existsSync(file(first))) first++; if (first >= to) { console.log(c.id, from, to, 'there'); continue; } const t0 = Date.now();
    const p = await b.newPage({ viewport: { width: +W, height: +H } }); p.on('pageerror', e => console.log(c.id, 'PAGEERROR', e.stack.slice(0, 400))); if (process.env.TALK) p.on('console', m => m.type() === 'log' && console.log(c.id, m.text()));
    await p.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; localStorage.setItem('omt.foxes', '[]'); });
    await p.goto(`${process.env.GAME ?? 'http://127.0.0.1:8765'}/index.html?sim${c.live === false ? '' : '&auto'}&q=${c.q ?? q}${c.p === -1 ? '' : `&p=${c.p}`}`); await p.waitForFunction('window.ready', null, { timeout: 120000, polling: 200 });
    await p.evaluate(async ([at, pre, each, cam, p, dur, W, H, SCALE]) => {
      const st = game, G = st.gfx, T = window.TR = { st, u: 0, t: 0 }, lerp = (a, b, k) => a + (b - a) * k, sm = k => k * k * (3 - 2 * k), E = { lin: k => k, io: sm, out: k => 1 - (1 - k) ** 2, in: k => k * k };
      T.lerp = lerp; T.sm = sm; T.cl = x => Math.min(1, Math.max(0, x)); T.rest = () => new Promise(r => setTimeout(r, 0)); T.mix = (A, B, k) => { const o = {}; for (const n of ['p', 't', 'f']) { const a = A[n] ?? A.t, b2 = B[n] ?? B.t; o[n] = a.map((x, i) => lerp(x, b2[i], k)); } o.fov = lerp(A.fov ?? 32, B.fov ?? A.fov ?? 32, k); o.ap = lerp(A.ap ?? 0.016, B.ap ?? A.ap ?? 0.016, k); o.roll = lerp(A.roll ?? 0, B.roll ?? 0, k); o.sway = A.sway ?? 0.5; return o; };
      const { nr } = await import('/src/play/pages.js'), { settled } = await import('/src/paper/figure.js'); await Promise.all(st.need(p === -1 ? 0 : nr(p))?.ready ?? []); let n = 0; while (st.t < at - 0.2) { st.tick(1 / 30); if (++n % 2 === 0) await T.rest(); } await Promise.all(st.sets.filter(Boolean).flatMap(s => s.ready));
      if (pre) await (0, eval)(`(async (st, T) => { ${pre} })`)(st, T); await Promise.all(st.sets.filter(Boolean).flatMap(s => s.ready)); T.each = each ? (0, eval)(`((st, T, t, u) => { ${each} })`) : null; T.go = cam ? (() => { const e = E[cam[2] ?? 'io'], v = typeof cam[0] === 'string' ? (0, eval)(`((st, T, u, t) => (${cam[0]}))`) : null; return (u, t) => v ? v(st, T, u, t) : T.mix(cam[0], cam[1] ?? cam[0], e(u)); })() : null;
      // soft: the eyes run after where they should be, as they do in the game, and look a little ahead for it
      T.step = (dt, t) => { T.t = t; T.u = T.cl(t / dur); if (T.go) { const e = st.eyes; e.face = null; if (!T.soft || !T.on) { e.follow = null; e.shot(T.go(T.u, T.soft ? 0.3 : t), 0); T.on = true; } else { const s = T.go(T.cl((t + 0.3) / dur), t + 0.3); e.shot(s, T.soft / 0.62); } } T.each?.(st, T, t, T.u); st.tick(dt); };
      if (G.x) { await G.view?.ready; await settled(); G.shutter = 1 / 48; if (SCALE < 1) { G.scale = SCALE; G.resize(W, H, 1, true); } } G.work(1e9);
      for (let i = 0; i < (G.x ? 18 : 3); i++) { T.step(i < 3 ? 1 / 60 : 0.0001, 0); await T.rest(); G.peekAt = 0; st.draw(1 / 60); }
    }, [c.at ?? 0.5, c.pre, c.each, c.cam, c.p, c.dur, +W, +H, SCALE]);
    const sub = Math.max(DRAWS, Math.round(30 / fps)), warm = Math.ceil(12 / DRAWS); let made = 0;
    for (let i = 0; i < to; i++) {
      const see = i >= first && !fs.existsSync(file(i)), draw = i >= first - warm;
      const s = await p.evaluate(async ([dt, t, sub, draws, see]) => { const st = game, T = TR; for (let k = 0; k < sub; k++) { T.step(dt / sub, t + dt * k / sub); await T.rest(); if (k >= sub - draws) st.draw(dt / sub); } return see ? document.getElementById('gl').toDataURL('image/jpeg', 0.96) : null; }, [1 / fps, i / fps, sub, draw ? DRAWS : 0, see]);
      if (s) { fs.writeFileSync(file(i), Buffer.from(s.slice(s.indexOf(',') + 1), 'base64')); made++; }
    }
    console.log(c.id, from || to < N ? `${from}-${to}` : '', made, 'pictures', Math.round((Date.now() - t0) / 1000) + ' s'); await p.close();
  }
  await b.close();
})().catch(e => { console.log('FAILED', e.stack.slice(0, 600)); process.exit(1); });
