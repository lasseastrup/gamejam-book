// helpers that run inside the page
module.exports = `
// a page by its name, as in game/src/play/pages.js; numbers stay what they are (-1 is the cover)
const { PAGES, nr } = await import('/src/play/pages.js'); T.PAGES = PAGES; T.nr = k => typeof k === 'string' ? nr(k) : k; T.page = k => st.sets[T.nr(k)]; T.at = k => st.book.set(T.nr(k));
T.keys = ks => { const K = ks.map(k => ({ t: k[0], v: [...k[1], ...k[2], ...(k[5] ?? k[2]), k[3], k[4] ?? 0.012, k[6] ?? 0] })), n = K.length, m = K.map((k, i) => k.v.map((x, j) => { if (i === 0 || i === n - 1) return 0; const a = K[i - 1], b = K[i + 1], s0 = (x - a.v[j]) / (k.t - a.t), s1 = (b.v[j] - x) / (b.t - k.t); return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); }));
  return t => { let i = 0; while (i < n - 2 && t > K[i + 1].t) i++; const a = K[i], b = K[i + 1], h = b.t - a.t, u = T.cl((t - a.t) / h), u2 = u * u, u3 = u2 * u, v = a.v.map((x, j) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m[i][j] + (3 * u2 - 2 * u3) * b.v[j] + (u3 - u2) * h * m[i + 1][j]); return { p: v.slice(0, 3), t: v.slice(3, 6), f: v.slice(6, 9), fov: v[9], ap: v[10], roll: v[11], sway: 0.5 }; }; };
T.list = []; T.when = (t, f) => T.list.push([t, f]); T.sort = () => T.list.sort((a, b) => a[0] - b[0]); T.play = t => { while (T.list.length && t >= T.list[0][0] - 1e-6) T.list.shift()[1](); };
T.fly = (a, b, to, r = 3) => T.when(a, () => st.fly(T.nr(to), b - a, r)); T.move = (a, b, g, x, y, e = T.sm) => T.when(a, () => { const o = typeof x === 'function' ? x() : x; st.tween(b - a, p => g.move(o + (y - o) * p), e); });
T.all = async (...ks) => { for (const k of ks) st.need(T.nr(k)); await Promise.all(st.sets.filter(Boolean).flatMap(s => s.ready)); await T.all.pics(); await T.rest(); };
// the large pictures of everybody, in ultra
T.all.pics = async () => { const { settled } = await import('/src/paper/figure.js'); await settled(); st.gfx.work(1e9); };
`;
