const LIB = require('./lib.js'), js = (f, ...a) => `${LIB}; await (${f.toString()})(st, T${a.map(x => ', ' + JSON.stringify(x)).join('')});`;
// ---- the one long take: from the gold letters through the whole book and back. t = 0 is film 5.2
const O = 5.2;
async function take(st, T) {
  const F = 5.2, on = (a, f) => T.when(a - F, f), fly = (a, b, to, r) => T.fly(a - F, b - F, to, r), mv = (a, b, g, x, y, e) => T.move(a - F, b - F, g, x, y, e), S = T.page;
  await T.all(...T.PAGES.slice(0, -1)); st.book.set(-1);
  const lit = st.book.cover.uniforms.uFoilLit.value, L = [0, 0, 0]; [8.15, 8.60, 9.05].forEach((t, i) => on(t, () => { st.tween(0.42, p => { L[i] = 1.5 * p; lit.set(...L); }); })); on(9.45, () => st.tween(0.9, p => { lit.setScalar(1.5 + 1.6 * Math.sin(p * Math.PI)); })); on(10.4, () => st.tween(1.4, p => lit.setScalar(1.5 * (1 - p))));
  S('p1').wheel.grab.set(0, -0.25); S('p1').wheel.grab.drop(); S('p7').swap(); S('p7').light(1, 0); S('p7').part.move(1); S('p13').lampOn(); st.book.set(-1);
  fly(10.05, 11.25, 'act1'); fly(11.40, 12.32, 'p1'); on(11.41, () => { st.flying = true; }); on(12.0, () => { st.flying = false; });
  mv(12.42, 12.86, S('p1').grab, 0, 1); mv(13.52, 13.80, S('p1').grab, 1, 0); fly(13.56, 14.50, 'p2');
  { const g = S('p2').tab.grab; mv(15.90, 16.46, g, 0, 0.64, x => 1 - (1 - x) ** 2.4); mv(16.46, 16.92, g, 0.64, 0.655); mv(16.92, 17.36, g, 0.655, 0, x => x * x); } fly(17.52, 18.70, 'p4');
  on(18.36, () => { S('p4').to(0); S('p4').run.move(0.2); S('p4').run.on = true; }); fly(19.74, 20.56, 'p5');
  mv(20.56, 20.98, S('p5').hold, 0, 0.52); mv(20.98, 21.26, S('p5').hold, 0.52, 0); on(21.27, () => { S('p5').hold.move(0); st.book.squeeze(0); }); fly(21.30, 22.22, 'p6');
  on(21.9, () => st.tween(1.6, p => { S('p6').crank.grab.move(p * 0.85); }, x => x)); fly(23.10, 24.02, 'p7');
  fly(24.92, 25.72, 'p10'); { const g = S('p10').tab.grab; on(25.80, () => { g.goal = null; g.rest = 'stay'; const a = g.t; g.max = 1; st.tween(1.0, p => g.move(a + (0.62 - a) * p)); }); } fly(26.94, 27.92, 'p13');
  { const n = S('p13').nodding; mv(27.98, 28.75, n, 0, 1); } fly(29.47, 33.0, 'act1', 5);
  T.sort();
  T.path = T.keys([
    [5.2, [0.44, 0.64, 0.64], [0.62, 0.20, -0.42], 31, 0.028, [0.62, 0.20, -0.30]], [9.3, [0.79, 0.72, 0.62], [0.66, 0.20, -0.46], 31, 0.028, [0.66, 0.20, -0.34]], [10.5, [0.34, 1.62, 2.40], [0.30, 0.40, 0.0], 37, 0.010],
    [11.4, [0.06, 1.32, 3.00], [0.02, 0.58, 0], 37, 0.010], [12.5, [-0.04, 0.74, 2.48], [0.15, 0.50, 0.05], 37, 0.013], [13.5, [0.08, 0.62, 2.30], [0.14, 0.50, 0.08], 37, 0.014],
    [14.6, [-0.06, 0.84, 2.72], [0.10, 0.40, 0], 38, 0.012], [15.85, [-0.02, 0.60, 2.45], [0.24, 0.54, 0.05], 40, 0.013], [16.42, [-0.08, 0.72, 2.98], [0.24, 1.56, 0.05], 46, 0.010], [16.95, [-0.10, 0.76, 3.04], [0.24, 1.60, 0.05], 46, 0.010], [17.55, [0.0, 0.80, 2.85], [0.10, 0.52, 0], 39, 0.012],
    [18.7, [0.12, 0.66, 2.56], [0.10, 0.45, 0], 38, 0.013], [19.7, [0.20, 0.60, 2.42], [0.10, 0.41, 0.1], 38, 0.013], [20.6, [0.04, 0.66, 2.40], [0.0, 0.50, 0], 36, 0.014], [21.2, [0.0, 0.62, 2.22], [0, 0.50, 0.05], 36, 0.015],
    [22.25, [-0.14, 0.80, 2.72], [0, 0.49, 0.05], 37, 0.012], [23.1, [-0.30, 0.72, 2.50], [0.02, 0.47, 0.15], 37, 0.013], [24.05, [-0.08, 1.02, 2.62], [0, 0.40, 0.1], 36, 0.012], [24.9, [0.06, 0.96, 2.25], [0, 0.44, 0.08], 35, 0.014],
    [25.75, [0.06, 0.88, 2.68], [0, 0.42, 0.1], 38, 0.012], [26.9, [0.0, 0.66, 2.30], [0.04, 0.46, 0.15], 38, 0.014], [27.95, [0.02, 0.86, 2.60], [0, 0.36, 0.1], 36, 0.012], [29.4, [0.04, 0.66, 2.10], [0, 0.35, 0.15], 34, 0.014],
    [30.8, [0.02, 1.16, 3.05], [0, 0.48, 0], 37, 0.009], [32.6, [0.10, 1.22, 3.14], [0, 0.50, 0], 37, 0.009], [33.6, [0.05, 0.84, 2.92], [0, 0.585, 0], 34.5, 0.012], [35.8, [0.0, 0.68, 2.60], [0, 0.605, 0], 33, 0.014],
  ].map(k => [k[0] - F, ...k.slice(1)]));
}

// ---- the closed book, before anybody is up
async function dawn(st, T) { st.book.set(-1); T.path = T.keys([[0, [1.62, 0.30, 1.30], [0.55, 0.16, 0.10], 30, 0.034, [0.95, 0.2, 0.6]], [2.6, [1.30, 0.52, 1.72], [0.60, 0.14, 0.02], 30, 0.028, [0.85, 0.2, 0.45]], [5.6, [0.92, 1.02, 2.05], [0.66, 0.12, -0.04], 31, 0.018, [0.68, 0.2, 0.2]]]); }
// ---- the four marks
const at = (id, film, dur, p, t, cam, x = {}) => ({ id, film, dur, p, at: t, cam, ...x });
// ---- two kisses, one frame
async function young(st, T) { await T.all('p5'); T.at('p5'); await T.rest(); const S = T.page('p5'); S.hold.move(0.18); T.when(0.35, () => st.tween(2.3, p => S.hold.move(0.18 + 0.82 * p))); T.sort(); }
async function old(st, T) { await T.all('p13'); T.at('p13'); await T.rest(); const S = T.page('p13'); S.lampOn(); S.states.kiss(); S.hold.move(1); for (let i = 0; i < 40; i++) st.tick(0.03); T.when(2.15, () => st.tween(1.1, p => S.hold.move(1 - 0.34 * p))); T.when(4.5, () => st.tween(1.2, p => S.hold.move(0.66 + 0.34 * p))); T.sort(); }
// ---- three dots, and the three words
async function dots(st, T) { await T.all('act5'); T.at('act5'); await T.rest(); const S = T.page('act5'); S.stand(0.25, 0); T.when(0.05, () => st.tween(6.0, p => S.stand(0.25 + 0.75 * p, 0))); const say = i => { const l = S.lamps[i]; l.goal = 1; st.tween(0.22, p => { l.k = Math.max(l.k, p); }); }; [8.2, 8.75, 9.3].forEach((t, i) => T.when(t, () => say(i))); T.sort(); }
// ---- three throws
async function throw1(st, T) { await T.all('p2'); T.at('p2'); await T.rest(); const g = T.page('p2').tab.grab; T.move(0.02, 0.62, g, 0, 0.62, x => 1 - (1 - x) ** 2.2); T.sort(); }
async function throw2(st, T) { await T.all('p8'); T.at('p8'); await T.rest(); const S = T.page('p8'); for (let i = 0; i < 20; i++) st.tick(0.03); T.put = t => { const q = 0.10 + 0.68 * T.cl(t / 1.2); S.set(q, 0.37 * 4 * q * (1 - q)); }; }
async function throw3(st, T) { await T.all('p12'); T.at('p12'); await T.rest(); const S = T.page('p12'); S.pull.move(1); for (let i = 0; i < 30; i++) st.tick(0.03); T.when(0.0, () => S.all(0.55)); T.sort(); }
// ---- everybody, and the book shuts like two hands
async function tree(st, T) {
  await T.all('p14'); T.at('p14'); await T.rest(); const S = T.page('p14'); S.states.all(); S.shutTo(0, true); S.breathe(8, 0.72); for (let i = 0; i < 60; i++) { S.br.move(0.72); st.tick(0.03); } T.W = S.wide();
  // one movement from wide open to shut, faster and faster. It is made of two: breathing out (the pages rise 0.36 each), and then the closing itself, which in the game waits at the kiss
  const OUT = 0.36, SHUT = 1.52, HOLD = [[0, 0, 0.66], [0.50, 0.330, 0.60], [0.58, 0.354, 0.08], [0.86, 0.380, 0.10], [0.93, 0.60, 3.9], [1, 1, 3.6]], slowly = k => { let i = 0; while (i < HOLD.length - 2 && k > HOLD[i + 1][0]) i++; const [a, u, m] = HOLD[i], [b, v, n] = HOLD[i + 1], d = b - a, q = T.cl((k - a) / d), q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * u + (q3 - 2 * q2 + q) * d * m + (3 * q2 - 2 * q3) * v + (q3 - q2) * d * n; };
  T.put = t => {
    if (t < 1.12) { S.br.move(0.72 + 0.28 * T.sm(t / 1.12)); return; } const e = 1.32 * T.cl((t - 1.12) / 1.28) ** 3; if (e < OUT) { S.br.move(1 - e / OUT); return; }
    S.br.move(0); const c = (e - OUT) / (SHUT - OUT); let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; slowly(m) < c ? a = m : b = m; } S.shut.move(a);
  };
}
// ---- the quilt, one stroke of the hand
async function quilt(st, T) { await T.all('p13'); T.at('p13'); await T.rest(); const S = T.page('p13'); S.lampOn(); for (let i = 0; i < 40; i++) st.tick(0.03); T.move(0.0, 1.16, S.go, 0.02, 1, x => x); T.sort(); T.A = u => { const x = -1.02 + 2.04 * u; return { p: [x * 0.80, 0.74, 1.86], t: [x * 0.92, 0.27, 0.30], f: [x, 0.12, 0.42], fov: 38, ap: 0.016 }; }; }
// ---- morning. Somebody small. And the whole life again, down to the fox. t = 0 is film 77
async function morning(st, T) {
  const F = 77, on = (a, f) => T.when(a - F, f), { Shade } = await import('/src/play/shade.js'); await T.all(...T.PAGES); const S = T.page('again'), lit = st.book.cover.uniforms.uFoilLit.value, L = [0, 0, 0]; st.book.set(-1);
  T.who = new Shade({ st, every: st.every, bin: [] }, 'curls'); T.who.far = 0.95; T.who.size = 0.92; on(80.5, () => T.who.come([0.62, 0.47], 1.7)); on(86.9, () => T.who.away(1.0)); on(89.6, () => { T.who.laugh = 1; });
  [86.22, 86.30, 86.61].forEach((t, i) => on(t, () => st.tween(0.3, p => { L[i] = 1.6 * p; lit.set(...L); }))); on(87.6, () => st.tween(1, p => lit.setScalar(1.6 * (1 - p))));
  on(87.15, () => { st.flying = true; st.tween(1.85, p => st.book.set(-1 + T.PAGES.length * p, 1 + 4 * Math.min(1, p * 6, (1 - p) * 8)), p => p * p * (3 - 2 * p)).then(() => { st.flying = false; }); });
  on(89.05, () => { S.leap(1.1); S.wave(1, 0.2); }); on(90.1, () => S.leap(0.6)); T.sort();
  T.path = T.keys([[0, [0.95, 1.76, 2.74], [0.67, 0.02, -0.08], 33, 0.012, [0.67, 0.12, -0.2]], [7.6, [0.79, 1.90, 2.28], [0.68, 0.08, -0.12], 33, 0.014, [0.68, 0.12, -0.2]], [9.9, [0.75, 1.88, 2.21], [0.68, 0.08, -0.12], 33, 0.014, [0.68, 0.12, -0.2]], [10.9, [0.30, 1.45, 3.10], [0.18, 0.40, 0], 36, 0.008], [12.0, [0.05, 0.76, 2.66], [0.0, 0.62, 0], 35, 0.013], [14.6, [0.0, 0.64, 2.16], [0.0, 0.61, 0], 34, 0.018]]);
}

const play = { each: 'T.play(t);' }, own = { p: -1, live: false, at: 0.8, ...play };
module.exports = { LIB, js, clips: [
  { id: 'A', film: 0, dur: 5.2, ...own, pre: js(dawn), cam: ['T.path(t)'] },
  { id: 'B', film: 5.2, dur: 30.4, ...own, pre: js(take), cam: ['T.path(t)'] },
  at('C2', 35.6, 2.1, 'act2', 3.55, [{ p: [0.34, 0.56, 1.92], t: [0.20, 0.38, 0], fov: 34, ap: 0.017 }, { p: [0.22, 0.50, 1.62], t: [0.20, 0.42, 0], fov: 34, ap: 0.018 }, 'lin']),
  at('C3', 37.7, 2.1, 'act3', 6.55, [{ p: [0.22, 0.62, 2.10], t: [0.0, 0.32, 0], fov: 33, ap: 0.016 }, { p: [0.12, 0.44, 1.70], t: [0.0, 0.18, 0], fov: 31, ap: 0.020 }, 'io']),
  at('C4', 39.8, 2.3, 'act4', 15.6, [{ p: [0.02, 1.42, 2.08], t: [0.32, 0.03, -0.06], fov: 34, ap: 0.012 }, { p: [0.42, 1.24, 1.86], t: [0.42, 0.03, -0.03], fov: 34, ap: 0.013 }, 'io']),
  { id: 'D1', film: 42.0, dur: 4.3, ...own, pre: js(young), cam: [{ p: [0.02, 0.54, 2.02], t: [0.0, 0.555, 0.05], f: [0, 0.43, 0.12], fov: 33, ap: 0.026 }, { p: [0.0, 0.47, 1.42], t: [0.0, 0.520, 0.05], f: [0, 0.43, 0.12], fov: 33, ap: 0.030 }, 'out'] },
  { id: 'D2', film: 45.2, dur: 5.9, ...own, pre: js(old), cam: [{ p: [0.0, 0.50, 1.34], t: [0.0, 0.420, 0.10], f: [0, 0.28, 0.13], fov: 35, ap: 0.026 }, { p: [0.0, 0.50, 1.50], t: [0.0, 0.405, 0.10], f: [0, 0.28, 0.13], fov: 35, ap: 0.024 }, 'io'] },
  { id: 'E', film: 51.0, dur: 9.85, ...own, pre: js(dots), cam: [{ p: [0.0, 0.86, 2.62], t: [0.0, 0.30, 0.0], fov: 34, ap: 0.014 }, { p: [0.0, 0.46, 2.06], t: [0.0, 0.265, 0.0], fov: 34, ap: 0.018 }, 'io'] },
  at('F1', 60.85, 2.4, 'p4', 26.48, null),
  at('F3', 63.25, 1.2, 'p1', 30.35, [{ p: [0.04, 0.52, 2.30], t: [0.09, 0.40, 0.2], fov: 35, ap: 0.016 }, { p: [0.06, 0.48, 2.06], t: [0.11, 0.42, 0.2], fov: 35, ap: 0.018 }, 'out']),
  at('F4', 64.45, 1.2, 'p3', 20.45, [{ p: [-0.10, 0.70, 1.56], t: [0.03, 0.36, 0.30], f: [0.02, 0.36, 0.45], fov: 36, ap: 0.020 }, { p: [-0.06, 0.62, 1.34], t: [0.03, 0.38, 0.30], f: [0.02, 0.36, 0.45], fov: 36, ap: 0.022 }, 'out']),
  at('F5', 65.65, 2.4, 'p6', 36.0, [{ p: [-0.62, 0.62, 1.95], t: [0.02, 0.40, 0.22], f: [0, 0.35, 0.26], fov: 34, ap: 0.022 }, { p: [0.50, 0.52, 1.90], t: [0.02, 0.40, 0.22], f: [0, 0.35, 0.26], fov: 34, ap: 0.022 }, 'lin']),
  at('F7', 68.05, 1.2, 'p9', 107.5, [{ p: [-0.34, 0.40, 1.34], t: [0.03, 0.45, 0.05], fov: 40, ap: 0.017 }, { p: [-0.22, 0.34, 1.26], t: [0.04, 0.47, 0.05], fov: 40, ap: 0.017 }, 'lin']),
  { id: 'F8', film: 69.25, dur: 1.2, ...own, pre: js(quilt), cam: ['T.A(u)'] },
  { id: 'F9', film: 70.45, dur: 1.2, ...own, pre: js(throw1), cam: [{ p: [0.10, 0.44, 2.10], t: [0.38, 0.86, 0.1], fov: 46, ap: 0.014 }, { p: [0.12, 0.50, 2.70], t: [0.36, 1.62, 0.1], fov: 48, ap: 0.012 }, 'out'] },
  { id: 'F10', film: 71.65, dur: 1.2, ...own, pre: js(throw2), each: 'T.put(t);', cam: [{ p: [0.02, 0.56, 1.90], t: [0.02, 0.60, 0], fov: 44, ap: 0.013 }, { p: [0.0, 0.42, 1.60], t: [0.0, 0.74, -0.05], fov: 48, ap: 0.013 }, 'out'] },
  { id: 'F11', film: 72.85, dur: 1.2, ...own, pre: js(throw3), cam: [{ p: [0.06, 0.48, 2.02], t: [0.12, 0.56, 0.1], fov: 44, ap: 0.014 }, { p: [0.10, 0.46, 2.20], t: [0.12, 0.76, 0.1], fov: 46, ap: 0.013 }, 'out'] },
  { id: 'F12', film: 74.05, dur: 2.4, ...own, pre: js(tree), each: 'T.put(t);', cam: ['T.mix(T.W, { ...T.W, p: [T.W.p[0], T.W.p[1] + 0.06, T.W.p[2] + 0.30] }, T.sm(u))'] },
  { id: 'G', film: 77.0, dur: 14.4, ...own, pre: js(morning), cam: ['T.path(t)'] },
] };
