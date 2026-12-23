// The cut. Which clip comes when, where the camera is, and what moves. It shows the cover, the first page, the four marks between the chapters, and of the
// story nothing that comes after page 4: whoever has seen the film still has the whole book in front of them
const LIB = require('./lib.js'), FIRST = require('./first.js'), js = (f, ...a) => `${LIB}; await (${f.toString()})(st, T${a.map(x => ', ' + JSON.stringify(x)).join('')});`;
// ---- the one long take: the gold letters, the cover, the first page with everything that wakes up on it, and the turn into the first chapter. t = 0 is film 5.2.
// The poem starts at POEM, and the page is played to it as it is in the game
const POEM = 11.0, AGAIN = 20.8;
async function take(st, T, { EYES, TURNS }, POEM) {
  const F = 5.2, on = (a, f) => T.when(a - F, f); await T.all('first', 'act1'); st.book.set(-1); const A = T.page('first'); on(30, () => { A.hour = 6.9; });      // as in the game: from the cover to this page an hour goes by, and from here to the next one another
  const lit = st.book.cover.uniforms.uFoilLit.value, L = [0, 0, 0]; [8.15, 8.60, 9.05].forEach((t, i) => on(t, () => { st.tween(0.42, p => { L[i] = 1.5 * p; lit.set(...L); }); })); on(9.45, () => st.tween(0.9, p => { lit.setScalar(1.5 + 1.6 * Math.sin(p * Math.PI)); })); on(10.4, () => st.tween(1.4, p => lit.setScalar(1.5 * (1 - p))));
  T.fly(10.05 - F, 11.25 - F, 'first'); TURNS.slice(0, 8).forEach(([s, k]) => on(s + POEM, () => A.things[k].again())); T.fly(34.0 - F, 35.1 - F, 'act1'); T.move(34.95 - F, 35.75 - F, T.page('act1').tab.grab, 0, 1); T.sort();      // and a red tab spreads its fan
  T.put = t => { const s = t + F - POEM; if (s > -1 && s < 24.5) A.pose_(s); };
  T.soft = 0.42; T.path = T.keys([
    [5.2, [0.44, 0.64, 0.64], [0.62, 0.20, -0.42], 31, 0.028, [0.62, 0.20, -0.30]], [9.5, [0.79, 0.72, 0.62], [0.66, 0.20, -0.46], 31, 0.028, [0.66, 0.20, -0.34]], [10.75, [0.24, 1.44, 2.50], [0.16, 0.26, 0.06], 36, 0.010],
    [11.7, [-0.20, 1.10, 2.10], [-0.42, 0.14, 0.30], 34, 0.012], ...EYES.filter(k => k[0] > 1.5 && k[0] < 23.5).map(([t, e]) => [t + POEM, e.slice(0, 3), e.slice(3, 6), e[6], e[7]]),
    [35.7, [0.05, 0.84, 2.92], [0, 0.585, 0], 34.5, 0.012], [38.2, [0.0, 0.66, 2.56], [0, 0.605, 0], 33, 0.014],
  ].map(k => [k[0] - F, ...k.slice(1)]));
}

// ---- the closed book, before anybody is up
async function dawn(st, T) { st.book.set(-1); T.path = T.keys([[0, [1.62, 0.30, 1.30], [0.55, 0.16, 0.10], 30, 0.034, [0.95, 0.2, 0.6]], [2.6, [1.30, 0.52, 1.72], [0.60, 0.14, 0.02], 30, 0.028, [0.85, 0.2, 0.45]], [5.6, [0.92, 1.02, 2.05], [0.66, 0.12, -0.04], 31, 0.018, [0.68, 0.2, 0.2]]]); }
// ---- the four marks
const at = (id, film, dur, p, t, cam, x = {}) => ({ id, film, dur, p, at: t, cam, ...x });
// ---- the first page from above, and the last line of the poem: all nine at once, three times. t = 0 is film 44.1
async function above(st, T, { ALL }, AGAIN) {
  const F = 44.1; await T.all('first'); T.at('first'); await T.rest(); const A = T.page('first'), all = Object.values(A.things); for (let i = 0; i < 40; i++) { A.pose_(22); st.tick(0.03); }
  T.put = t => A.pose_(t + F - AGAIN); ALL.forEach(s => T.when(s + AGAIN - F, () => all.forEach(o => o.again()))); T.sort();
  T.path = T.keys([[0, [0.30, 2.30, 2.24], [0.0, 0.12, -0.04], 33, 0.009], [2.1, [0.12, 3.62, 1.46], [0.0, 0.04, -0.17], 33, 0.007], [6.9, [-0.02, 4.10, 0.80], [0.0, 0.02, -0.20], 33, 0.007]]);
}
// ---- three dots, and the three words
async function dots(st, T) { await T.all('act5'); T.at('act5'); await T.rest(); const S = T.page('act5'); S.stand(0.25, 0); T.when(0.05, () => st.tween(6.0, p => S.stand(0.25 + 0.75 * p, 0))); const say = i => { const l = S.lamps[i]; l.goal = 1; st.tween(0.22, p => { l.k = Math.max(l.k, p); }); }; [8.2, 8.75, 9.3].forEach((t, i) => T.when(t, () => say(i))); T.sort(); }
// ---- the waltz: the first four pages, and the first page of all
async function throw1(st, T) { await T.all('p2'); T.at('p2'); await T.rest(); const g = T.page('p2').tab.grab; for (let i = 0; i < 20; i++) st.tick(0.03); T.move(0.02, 0.62, g, 0, 0.62, x => 1 - (1 - x) ** 2.2); T.sort(); }
// the kid flies up out of the book, towards a camera that waits high above it, and lies in the air there
async function float(st, T) {
  await T.all('p2'); T.at('p2'); await T.rest(); const S = T.page('p2'), g = S.tab.grab, V = st.gfx.cam.position.constructor, go = (k, n) => { g.move(k); for (let i = 0; i < n; i++) st.tick(0.04); };
  go(1, 40); let k = null; S.j.g.traverse(o => { if (o.isMesh && o.userData.figure === 'kid-fly' && o.layers.mask === 1) k = o.localToWorld(o.geometry.boundingSphere.center.clone()); }); console.log('kid', k.toArray().map(v => v.toFixed(2)).join(' ')); go(0.42, 40);
  T.move(0.0, 0.95, g, 0.42, 0.985, x => 1 - (1 - x) ** 2.4); T.move(0.95, 2.4, g, 0.985, 1.0); T.sort(); void V;
  T.V = u => ({ p: [k.x + 0.02 + 0.10 * u, k.y + 0.74 + 0.16 * u, k.z + 0.30 - 0.04 * u], t: [k.x - 0.03 + 0.02 * u, k.y - 0.04, k.z - 0.02], f: [k.x, k.y, k.z], fov: 43, ap: 0.012, roll: 0.16 - 0.22 * u });
}
// a page turns, seen from low down. What page 2 hides in its fold is for whoever looks there themselves
async function leaf(st, T) { await T.all('p1', 'p2'); T.at('p1'); await T.rest(); T.page('p2').j.g.traverse(o => { if (o.isMesh && o.userData.figure === 'dad-putdown') o.traverse(m => { m.layers.mask = 0; }); }); for (let i = 0; i < 30; i++) st.tick(0.03); T.fly(-0.10, 1.12, 'p2'); T.sort(); }
async function wave(st, T) { await T.all('first'); T.at('first'); await T.rest(); const A = T.page('first'); for (let i = 0; i < 40; i++) { A.pose_(26); st.tick(0.03); } ['shoes', 'cake', 'birds', 'pier', 'shed', 'clock', 'ward', 'pot', 'pillow'].forEach((k, i) => T.when(0.0 + i * 0.1, () => A.things[k].again())); T.sort(); }
// everything jumps once more, and the book shuts like two hands on the last note
async function shut(st, T) {
  await T.all('first'); T.at('first'); await T.rest(); const A = T.page('first'), all = Object.values(A.things); for (let i = 0; i < 40; i++) { A.pose_(26); st.tick(0.03); } T.when(0.0, () => all.forEach(o => o.again()));
  T.when(1.18, () => { st.flying = true; st.tween(1.22, p => st.book.set(-p), p => p * p * (0.35 + 0.65 * p)); }); T.sort();
}
// ---- the next morning, and somebody small who can't wait. t = 0 is film 77
async function morning(st, T) {
  const F = 77, on = (a, f) => T.when(a - F, f); await T.all('first'); const A = T.page('first'), all = Object.values(A.things), lit = st.book.cover.uniforms.uFoilLit.value, L = [0, 0, 0]; st.book.set(-1); A.pose_(-9);
  [86.22, 86.30, 86.61].forEach((t, i) => on(t, () => st.tween(0.3, p => { L[i] = 1.6 * p; lit.set(...L); }))); on(87.6, () => st.tween(1, p => lit.setScalar(1.6 * (1 - p))));
  T.fly(87.15 - F, 88.20 - F, 'first'); [90.42, 90.72, 91.02].forEach(t => on(t, () => all.forEach(o => o.again()))); T.sort();
  // the whole first page in a second and a half, and all nine stand
  T.put = t => { const u = T.cl((t + F - 87.55) / 1.50); A.pose_(u <= 0 ? -9 : 0.9 + 18.6 * u ** 0.9); };
  T.path = T.keys([[0, [0.95, 1.76, 2.74], [0.67, 0.02, -0.08], 33, 0.012, [0.67, 0.12, -0.2]], [7.6, [0.79, 1.90, 2.28], [0.68, 0.08, -0.12], 33, 0.014, [0.68, 0.12, -0.2]], [9.9, [0.75, 1.88, 2.21], [0.68, 0.08, -0.12], 33, 0.014, [0.68, 0.12, -0.2]], [11.0, [0.24, 1.70, 2.98], [0.10, 0.20, 0.02], 35, 0.009], [12.2, [0.02, 1.34, 2.66], [0.0, 0.17, 0.02], 33, 0.011], [14.6, [-0.04, 1.16, 2.34], [0.0, 0.17, 0.0], 33, 0.012]]);
}

const play = { each: 'T.play(t); T.put?.(t);' }, own = { p: -1, live: false, at: 0.8, ...play };
module.exports = { LIB, js, clips: [
  { id: 'A', film: 0, dur: 5.2, ...own, pre: js(dawn), cam: ['T.path(t)'] },
  { id: 'B', film: 5.2, dur: 32.5, ...own, pre: js(take, FIRST, POEM), cam: ['T.path(t)'] },
  at('C2', 37.7, 2.1, 'act2', 2.87, [{ p: [0.34, 0.58, 2.00], t: [0.20, 0.38, 0], fov: 34, ap: 0.017 }, { p: [0.22, 0.52, 1.80], t: [0.20, 0.43, 0], fov: 34, ap: 0.018 }, 'lin']),
  at('C3', 39.8, 2.1, 'act3', 6.63, [{ p: [0.22, 0.62, 2.10], t: [0.0, 0.32, 0], fov: 33, ap: 0.016 }, { p: [0.12, 0.44, 1.70], t: [0.0, 0.18, 0], fov: 31, ap: 0.020 }, 'io']),
  at('C4', 41.9, 2.2, 'act4', 15.2, [{ p: [0.02, 1.42, 2.08], t: [0.32, 0.03, -0.06], fov: 34, ap: 0.012 }, { p: [0.42, 1.24, 1.86], t: [0.42, 0.03, -0.03], fov: 34, ap: 0.013 }, 'io']),
  { id: 'D', film: 44.1, dur: 6.9, ...own, pre: js(above, FIRST, AGAIN), cam: ['T.path(t)'] },
  { id: 'E', film: 51.0, dur: 9.85, ...own, pre: js(dots), cam: [{ p: [0.0, 0.86, 2.62], t: [0.0, 0.30, 0.0], fov: 34, ap: 0.014 }, { p: [0.0, 0.46, 2.06], t: [0.0, 0.265, 0.0], fov: 34, ap: 0.018 }, 'io'] },
  at('F1', 60.85, 2.4, 'p4', 30.95, null),
  at('F3', 63.25, 1.2, 'p1', 29.65, [{ p: [0.04, 0.52, 2.30], t: [0.09, 0.40, 0.2], fov: 35, ap: 0.016 }, { p: [0.06, 0.48, 2.06], t: [0.11, 0.42, 0.2], fov: 35, ap: 0.018 }, 'out']),
  at('F4', 64.45, 1.2, 'p3', 18.47, [{ p: [-0.10, 0.70, 1.56], t: [0.03, 0.36, 0.30], f: [0.04, 0.46, 0.50], fov: 36, ap: 0.020 }, { p: [-0.06, 0.62, 1.34], t: [0.03, 0.38, 0.30], f: [0.0, 0.56, 0.603], fov: 36, ap: 0.020 }, 'out']),
  { id: 'F5', film: 65.65, dur: 2.4, ...own, pre: js(float), cam: ['T.V(T.sm(u))'] },
  { id: 'F7', film: 68.05, dur: 1.2, ...own, pre: js(leaf), cam: [{ p: [-0.42, 0.40, 1.96], t: [0.04, 0.52, 0.0], fov: 42, ap: 0.015 }, { p: [-0.30, 0.44, 2.14], t: [0.06, 0.52, 0.0], fov: 42, ap: 0.015 }, 'lin'] },
  { id: 'F8', film: 69.25, dur: 1.2, ...own, pre: js(wave), cam: [{ p: [-0.86, 0.72, 1.86], t: [-0.34, 0.16, 0.06], fov: 36, ap: 0.012 }, { p: [0.36, 0.80, 1.92], t: [0.24, 0.18, 0.0], fov: 36, ap: 0.012 }, 'lin'] },
  { id: 'F9', film: 70.45, dur: 1.2, ...own, pre: js(throw1), cam: [{ p: [-0.66, 1.05, 4.95], t: [0.24, 0.92, 0], fov: 38, ap: 0.012 }, { p: [-0.60, 0.98, 4.60], t: [0.24, 1.10, 0], fov: 38, ap: 0.012 }, 'out'] },
  at('F10', 71.65, 1.2, 'p4', 12.98, [{ p: [0.26, 0.56, 2.30], t: [0.10, 0.48, 0], fov: 37, ap: 0.014 }, { p: [0.02, 0.50, 2.10], t: [-0.10, 0.42, 0], fov: 37, ap: 0.014 }, 'io']),
  at('F11', 72.85, 1.2, 'p1', 45.6, [{ p: [-0.14, 0.24, 1.78], t: [0.10, 0.84, 0.18], fov: 42, ap: 0.018, roll: 0.20 }, { p: [-0.06, 0.20, 1.56], t: [0.10, 0.88, 0.18], fov: 42, ap: 0.018, roll: 0.27 }, 'out']),
  { id: 'F12', film: 74.05, dur: 2.4, ...own, pre: js(shut), cam: [{ p: [0.10, 1.30, 2.70], t: [0.0, 0.18, 0.0], fov: 35, ap: 0.011 }, { p: [0.34, 1.20, 2.86], t: [0.30, 0.22, 0.0], fov: 35, ap: 0.011 }, 'io'] },
  { id: 'G', film: 77.0, dur: 14.4, ...own, pre: js(morning), cam: ['T.path(t)'] },
] };
