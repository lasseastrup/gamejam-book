// node shoot.js <cut.js> <out folder> <W> <H> <q> <fps> [clip ids…]: takes the clips of a cut out of the game, picture by picture. Every clip into its own folder
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [cutf, out, W, H, q, fps, ...ids] = process.argv.slice(2), cut = require(path.resolve(cutf)), list = cut.clips.filter(c => !ids.length || ids.includes(c.id));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const c of list) {
    const d = path.join(out, c.id), N = Math.round(c.dur * fps); fs.mkdirSync(d, { recursive: true }); if (fs.readdirSync(d).length >= N) { console.log(c.id, 'there'); continue; } const t0 = Date.now();
    const p = await b.newPage({ viewport: { width: +W, height: +H } }); p.on('pageerror', e => console.log(c.id, 'PAGEERROR', e.stack.slice(0, 400)));
    await p.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; localStorage.setItem('omt.foxes', '[]'); });
    await p.goto(`${process.env.GAME ?? 'http://127.0.0.1:8765'}/index.html?sim${c.live === false ? '' : '&auto'}&q=${c.q ?? q}${c.p === -1 ? '' : `&p=${c.p}`}`); await p.waitForFunction('window.ready', null, { timeout: 120000, polling: 200 });
    await p.evaluate(async ([at, pre, each, cam, p, dur]) => {
      const st = game, T = window.TR = { st, u: 0, t: 0 }, lerp = (a, b, k) => a + (b - a) * k, sm = k => k * k * (3 - 2 * k), E = { lin: k => k, io: sm, out: k => 1 - (1 - k) ** 2, in: k => k * k };
      T.lerp = lerp; T.sm = sm; T.cl = x => Math.min(1, Math.max(0, x)); T.rest = () => new Promise(r => setTimeout(r, 0)); T.mix = (A, B, k) => { const o = {}; for (const n of ['p', 't', 'f']) { const a = A[n] ?? A.t, b2 = B[n] ?? B.t; o[n] = a.map((x, i) => lerp(x, b2[i], k)); } o.fov = lerp(A.fov ?? 32, B.fov ?? A.fov ?? 32, k); o.ap = lerp(A.ap ?? 0.016, B.ap ?? A.ap ?? 0.016, k); o.roll = lerp(A.roll ?? 0, B.roll ?? 0, k); o.sway = A.sway ?? 0.5; return o; };
      const { nr } = await import('/src/play/pages.js'); await Promise.all(st.need(p === -1 ? 0 : nr(p))?.ready ?? []); let n = 0; while (st.t < at - 0.2) { st.tick(1 / 30); if (++n % 2 === 0) await T.rest(); } await Promise.all(st.sets.filter(Boolean).flatMap(s => s.ready));
      if (pre) await (0, eval)(`(async (st, T) => { ${pre} })`)(st, T); await Promise.all(st.sets.filter(Boolean).flatMap(s => s.ready)); T.each = each ? (0, eval)(`((st, T, t, u) => { ${each} })`) : null; T.go = cam ? (() => { const e = E[cam[2] ?? 'io'], v = typeof cam[0] === 'string' ? (0, eval)(`((st, T, u, t) => (${cam[0]}))`) : null; return (u, t) => v ? v(st, T, u, t) : T.mix(cam[0], cam[1] ?? cam[0], e(u)); })() : null;
      T.step = (dt, t) => { T.t = t; T.u = T.cl(t / dur); if (T.go) { st.eyes.follow = null; st.eyes.face = null; st.eyes.shot(T.go(T.u, t), 0); } T.each?.(st, T, t, T.u); st.tick(dt); };
      for (let i = 0; i < 3; i++) { T.step(1 / 60, 0); await T.rest(); st.gfx.peekAt = 0; st.draw(1 / 60); }
    }, [c.at ?? 0.5, c.pre, c.each, c.cam, c.p, c.dur]);
    for (let i = 0; i < N; i++) {
      const s = await p.evaluate(async ([dt, t, sub]) => { const st = game, T = TR; for (let k = 0; k < sub; k++) { T.step(dt / sub, t + dt * k / sub); await T.rest(); } st.draw(dt); return document.getElementById('gl').toDataURL('image/jpeg', 0.96); }, [1 / fps, i / fps, Math.max(1, Math.round(30 / fps))]);
      fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(s.slice(s.indexOf(',') + 1), 'base64'));
    }
    console.log(c.id, N, 'pictures', Math.round((Date.now() - t0) / 1000) + ' s'); await p.close();
  }
  await b.close();
})();
