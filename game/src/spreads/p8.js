// Page 8. The same kitchen, from underneath. The red arms at the bottom of the picture are yours now, and over them
// leans a paper sky with the whole year on a wheel. One pull, one throw, one quarter of a year.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, star, hole, ink, piece, reseed, rr, rnd, warp } from '../paper/sheet.js';
import { halves, sheet, windowFrame, panelled, shelf, thing, cloud, gull, rays, stroke, curve, tiles, chair, at, lerp } from '../paper/kit.js';
import { between, clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs, sqrt } = Math, A = 99, B = 93.8, D = PI / 180;

const base = { leaf: 0.1, size: 0.032, bloom: 0.06, vig: 0.40, sat: 1.05 };
const YEAR = [
  { ...base, az: -24, el: 47, sun: [2.10, 1.78, 1.26], sky: [0.44, 0.48, 0.55], room: [0.84, 0.80, 0.74], expo: 1.02 },
  { ...base, az: -30, el: 40, sun: [2.25, 1.36, 0.62], sky: [0.40, 0.36, 0.36], room: [0.58, 0.46, 0.36], expo: 1.04 },
  { ...base, az: -10, el: 38, sun: [0.92, 1.08, 1.42], sky: [0.44, 0.50, 0.62], room: [0.36, 0.42, 0.52], expo: 1.06 },
  { ...base, az: -30, el: 44, sun: [1.72, 1.74, 1.40], sky: [0.44, 0.50, 0.50], room: [0.70, 0.74, 0.68], expo: 1.02 }];
const DAD = { ...base, az: 1, el: 7, sun: [3.5, 1.86, 0.74], sky: [0.23, 0.20, 0.25], room: [0.34, 0.22, 0.16], expo: 1.04, size: 0.010, bloom: 0.08, vig: 0.5, leaf: 0 };

export const p8 = {
  hour: 10, light: YEAR[0], shot: { p: [0.0, 0.70, 3.10], t: [0.0, 0.66, 0.0], fov: 39, ap: 0.013 },
  build(S) {
    const st = S.st; reseed(88);
    // ---- the sky: it leans over you like a hand over candlelight, and it is glued to both pages
    const cv = S.v({ z: -0.46, a: A, b: B }), ct = cos(B * D) / sin(B * D), over = (geos, m) => { const l = [], r = []; for (const g of geos.flat(3)) { const [a, b] = halves(g); if (a) l.push(warp(a, (x, y, z) => [x - y * ct + 0.0007, y, z])); if (b) r.push(warp(b, (x, y, z) => [x + y * ct - 0.0007, y, z])); } if (l.length) S.put(cv.left, l, m); if (r.length) S.put(cv.right, r, m); };
    const R = 0.605, HY = 0.665, puffs = (list, z, o = {}) => list.map(([x, y, r], i) => cut(circ(r, x, y), { z: z + (i % 3) * 0.007, seg: 14, thin: 1.9, t: 0.004, ...o }));
    const frame = poly([[-0.98, 0], [0.98, 0], [0.95, 0.64], [0.885, 0.84], ...Array.from({ length: 17 }, (_, i) => { const a = lerp(0.42, PI - 0.42, i / 16); return [cos(a) * 1.02 * 0.96, HY + sin(a) * 0.60 + 0.02]; }), [-0.885, 0.84], [-0.95, 0.64]]); frame.holes = [hole(circ(R - 0.035, 0, HY))]; over([cut(frame, { thin: 1.5 })]);
    // clouds in front of the wheel, banked up on both sides and along the foot
    const heap = (sd, list) => { reseed(sd); return list.flatMap(([x, y, r]) => [[x, y, r], [-x + rr(-0.03, 0.03), y + rr(-0.03, 0.03), r * rr(0.88, 1.08)]]); };
    over(puffs(heap(3, [[0.80, 0.86, 0.13], [0.70, 0.74, 0.14], [0.86, 0.70, 0.12], [0.60, 0.55, 0.12], [0.78, 0.54, 0.17], [0.64, 0.36, 0.17], [0.88, 0.36, 0.10], [0.46, 0.26, 0.15]]), 0.088));
    over(puffs(heap(8, [[0.84, 0.58, 0.10], [0.72, 0.42, 0.11], [0.86, 0.26, 0.12], [0.54, 0.23, 0.12], [0.34, 0.20, 0.12], [0.70, 0.22, 0.13], [0.16, 0.14, 0.085]]), 0.112));
    // ---- the wheel of the year. Light comes through it
    const hub = S.bent(cv, { y: HY, z: 0.046 }), sector = (r0, r1) => { const p = []; for (let i = 0; i <= 14; i++) { const a = PI / 4 + i / 14 * PI / 2; p.push([cos(a) * r1, sin(a) * r1]); } if (r0 < 0.002) p.push([0, 0]); else for (let i = 14; i >= 0; i--) { const a = PI / 4 + i / 14 * PI / 2; p.push([cos(a) * r0, sin(a) * r0]); } return poly(p); };
    const polar = (r, a) => [sin(a) * r, cos(a) * r], leaf = (s, c) => [cut(blob([[0, -s], [s * 0.55, -s * 0.1], [0, s], [-s * 0.55, -s * 0.1]]), { color: c, t: 0.004 })], flower = (s, c = ink.white) => [...Array.from({ length: 5 }, (_, i) => put(cut(blob([[0, 0], [s * 0.42, s * 0.55], [0, s], [-s * 0.42, s * 0.55]]), { color: c, t: 0.004 }), 0, 0, 0, i / 5 * 2 * PI)), cut(circ(s * 0.2), { color: ink.gold, z: 0.006, t: 0.004 })], flake = s => [...Array.from({ length: 3 }, (_, i) => put(cut(rect(s * 0.10, s * 2, 0, -s), { t: 0.003 }), 0, 0, 0, i * PI / 3)), ...Array.from({ length: 6 }, (_, i) => put(cut(poly([[0, s * 0.42], [s * 0.30, s * 0.78], [s * 0.22, s * 0.84], [0, s * 0.58], [-s * 0.22, s * 0.84], [-s * 0.30, s * 0.78]]), { t: 0.003, z: 0.003 }), 0, 0, 0, i * PI / 3))];
    const inside = (n, r0, r1, f, z = 0.010) => Array.from({ length: n }, (_, i) => { const a = lerp(-0.66, 0.66, (i + 0.5) / n) + rr(-0.03, 0.03), r = lerp(r0, r1, rnd()) * (abs(a) > 0.5 ? 0.97 : 1), [x, y] = polar(r, a); return f(i).map(g => put(g, x, y, z + 0.003 * (i % 3), rr(0, 6))); }).flat();
    const years = [
      () => [cut(sector(0, R), { color: 0xa9d6ee, thin: 2.5, t: 0.002 }), cut(circ(0.098, 0, 0.375), { color: 0xffd060, thin: 2.6, z: 0.016, t: 0.004, seg: 30 }), ...rays(0.124, 0.190, 18).map(g => put(g, 0, 0.375, 0.010)), ...[[-0.25, 0.33, 0.15], [0.23, 0.28, 0.16], [0.13, 0.515, 0.12]].flatMap(([x, y, w], i) => cloud(w, { seed: 4 + i }).map(g => put(g, x, y, 0.024))), ...[[-0.12, 0.515, 0.055], [-0.19, 0.475, 0.04]].flatMap(([x, y, s]) => gull(s).map(g => put(g, x, y, 0.022)))],
      () => [cut(sector(0, R), { color: 0xf3d9a4, thin: 2.5, t: 0.002 }), ...inside(19, 0.17, 0.56, i => leaf(0.030 + 0.007 * (i % 3), [0xd9a860, 0xb9783a, 0xf6ead2, 0xcf8f45][i % 4])), ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => { const k = i - 3; return gull(0.032).map(g => put(g, k * 0.040, 0.47 - abs(k) * 0.028, 0.024)); })],
      () => [cut(sector(0, R), { color: 0xa9bcd8, thin: 2.4, t: 0.002 }), ...inside(13, 0.18, 0.54, i => flake(0.036 + 0.014 * (i % 3))), ...inside(22, 0.12, 0.58, () => [cut(circ(rr(0.004, 0.008)), { t: 0.003 })], 0.006)],
      () => [cut(sector(0, R), { color: 0xc4e2c6, thin: 2.5, t: 0.002 }), ...inside(15, 0.18, 0.55, i => flower(0.040 + 0.010 * (i % 3), i % 3 ? ink.white : 0xf6c9cb)), ...[-0.55, -0.2, 0.2, 0.55].flatMap((a, i) => { const [x, y] = polar(0.30 + 0.12 * (i % 2), a); return [put(cut(blob([[0, 0.026], [0.010, -0.004], [0, -0.012], [-0.010, -0.004]]), { color: 0xa9d3e3, thin: 1.6 }), x, y, 0.02)]; })]];
    const wedges = []; reseed(23); years.forEach((f, k) => { const l = [], r = []; for (const g of [...f(), cut((() => { const p = []; for (let i = 0; i <= 14; i++) { const a = PI / 4 + i / 14 * PI / 2; p.push([cos(a) * R, sin(a) * R]); } for (let i = 14; i >= 0; i--) { const a = PI / 4 + i / 14 * PI / 2; p.push([cos(a) * (R - 0.022), sin(a) * (R - 0.022)]); } return poly(p); })(), { color: ink.gold, z: 0.012, t: 0.007 }), cut(rect(0.006, R - 0.05, 0, 0.03), { z: -0.004, t: 0.003 })].flat(3)) { const [a, b] = halves(g); if (a) l.push(a); if (b) r.push(b); } for (const [q, sd] of [[l, 1], [r, -1]]) { for (const g of q) g.rotateZ(-k * PI / 2); const m = piece(q), w = new THREE.Group(); w.add(m); wedges.push({ w, a: -k * PI / 2 + sd * PI / 8 }); hub.parts.push(m); if (k === 1 && sd < 0) { const g = new THREE.Group(); g.rotation.z = -k * PI / 2; w.add(g); hub.parts.push(S.hide(g, { x: 0.120, y: 0.325, z: 0.018 }, { h: 0.110, r: 0.09, hop: 0.03, deep: 0.35, stiff: true })); } } });
    const cap = cut(circ(0.042, 0, 0), { color: ink.gold, z: 0.026, t: 0.012 }), [cl, cr] = halves(cap); hub.L.add(piece(cl)); hub.R.add(piece(cr)); let W = 0;
    const seat = () => { for (const { w, a } of wedges) (sin(a + W) > 0 ? hub.L : hub.R).add(w); }, turn = a => { W = a; for (const { w } of wedges) w.rotation.z = a; }; turn(0); seat();
    // ---- the kitchen, small and far below the sky
    const H = 0.375, win = windowFrame(0.23, 0.18, { bars: [1, 1], sill: true }), wall = poly([[-0.98, 0], [0.98, 0], [0.98, H + 0.03], [-0.98, H + 0.03]]); wall.holes = [hole(rect(0.23, 0.18, -0.30, 0.16))]; const kv = S.v({ z: -0.10, a: A }, [cut(wall, { thin: 1.3 }), ...win.geos.map(g => at(g, -0.30, 0.16)), ...Array.from({ length: 27 }, (_, i) => at(cut(blob([[-0.036, 0.018], [0.036, 0.018], [0.034, -0.018], [0, -0.038], [-0.034, -0.018]]), { t: 0.006 }), -0.936 + i * 0.072, H + 0.012, 0.012 + (i % 2) * 0.004)), cut(rect(1.94, 0.024, 0, 0), { z: 0.010, t: 0.014 }), ...panelled(0.66, 0.125, 5, 1, { z: 0.03 }).map(g => at(g, -0.60, 0)), at(put(cut(rect(0.68, 0.05, 0, 0, 0.006), { t: 0.010 }), 0, 0, 0, 0, 1, 0, PI / 2), -0.60, 0.13, 0.012), ...[['pot', -0.80, 0.42], ['bowl', -0.66, 0.46], ['bottle', -0.52, 0.34]].map(([n, x, s]) => at(thing(n, s), x, 0.135, 0.042)),
      cut(rect(0.17, 0.32, 0.30, 0, 0.006), { z: 0.008, t: 0.010 }), ...panelled(0.14, 0.29, 2, 2, { knob: false, z: 0.013, m: 0.012 }).map(g => at(g, 0.30, 0.01)), cut(circ(0.008, 0.36, 0.155), { z: 0.03, t: 0.014 })]);
    for (const y of [0.17, 0.27]) S.put(kv.right, shelf(0.34, y < 0.2 ? ['cup', 'jar', 'cup'] : ['plate', 'plate', 'plate'], { depth: 0.04, s: 0.66 }), { x: 0.70, y, z: 0.004 });
    S.put(kv.right, [cut(rect(0.17, 0.010, 0.085, 0.366, 0.004), { z: 0.05 }), cut(rect(0.003, 0.05, 0.155, 0.318), { z: 0.05, t: 0.003 }), cut(poly([[0.133, 0.318], [0.177, 0.318], [0.214, 0.258], [0.096, 0.258]]), { color: ink.gold, thin: 2.2, z: 0.05 })]);
    const T = S.card(-1, { z: 0.02, a: A }), tx = -0.70; S.put(T, [cut(rect(0.34, 0.016, tx, 0.155, 0.006), { t: 0.014, z: 0.014 }), ...[-0.14, 0.14].map(x => cut(rect(0.018, 0.155, tx + x, 0), { z: 0.010 })), at(thing('bowl', 0.6), tx, 0.170, 0.022), at(thing('mug', 0.45), tx - 0.11, 0.170, 0.022), ...chair(0.27).map(g => at(g, tx - 0.21, 0, -0.008))]);
    for (const p of [S.R.g, S.L.g]) { const d = p === S.R.g ? 1 : -1, sq = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 2 === (d > 0 ? 0 : 1)) continue; sq.push(rect(0.119, 0.082, d * (0.062 + i * 0.124), -(0.06 + j * 0.0865) - 0.041, 0.003)); } S.put(p, cut(sq, { color: 0xe9e2d4, t: 0.003, z: 0.003, seg: 2 })); }
    // ---- your arms, and who is in them
    const av = S.v({ z: 0.14, a: A }), AH = 0.60, LEAN = 0.36, y0 = 0.245, KH0 = 0.42, arms = [-1, 1].map(s => { const g = new THREE.Group(), f = S.person('your-arms', AH, { half: s, tint: ink.red, deep: 0.9 }), lx = s * AH * 0.7715 * 0.265; g.add(f); f.position.set(-lx, -0.52, 0); const sl = piece(cut(rect(AH * 0.7715 * 0.295, 0.30, 0, -0.80), { color: 0xc2282a, t: 0.012, max: 0.08 })); g.add(sl); g.rotation.z = s * LEAN; S.put(s < 0 ? av.left : av.right, g, { stiff: true, x: s * 0.135, z: 0.004, rz: s * LEAN }); sl.userData.noCheck = true; return { g, f, sl, s }; });
    const fly = S.bent(av, { y: y0, z: 0.040 }), spin = new THREE.Group(); for (const s of [-1, 1]) { const f = S.person('kid2-fly', KH0, { half: s, tint: ink.orange, deep: 0.9 }); (s < 0 ? fly.L : fly.R).add(f); fly.parts.push(f); } void spin;
    // the paper spring at the kid's back
    const NP = 26, sp = S.bent(av, { y: 0, z: -0.004 }), strips = [-1, 1].map(s => { const g = sheet(1, NP, (u, v) => [s * (0.002 + u * 0.026), v, 0], { t: 0.003 }), m = piece(g); m.frustumCulled = false; (s < 0 ? sp.L : sp.R).add(m); return { m, P: m.geometry.attributes.position, b: m.geometry.attributes.position.array.slice() }; }); sp.parts.push(...strips.map(q => q.m)); let lastY = -1;
    const spring = y => { if (abs(y - lastY) < 1e-4) return; lastY = y; for (const { m, P, b } of strips) { for (let i = 0; i < P.count; i++) { const v = b[i * 3 + 1], q = Math.round(v * NP); P.setXYZ(i, b[i * 3], v * y, b[i * 3 + 2] + (q % 2 ? 1 : -1) * min(0.022, 0.016 / max(0.25, y))); } P.needsUpdate = true; m.geometry.computeVertexNormals(); } };
    // ---- the tab in the floor. The same one
    const tab = S.tab(1, { x: 0.44, y: -0.36, len: 0.28, w: 0.19, out: 0.12, drag: [0, 1, 0.36], reach: 0.22, weight: 0.09, stiff: 60, damp: 10, rest: 'back' }), g = tab.grab;
    // ---- and behind the sky, where nobody looks, your father has been standing all the time
    const ov = S.v({ z: -0.80, a: A }), OH = 1.19; for (const s of [-1, 1]) S.put(s < 0 ? ov.left : ov.right, S.person('dad-up', OH, { half: s, fold: 0.06, tint: ink.green }));
    const face = new THREE.Group(); face.position.set(0.10, 0.75, 0.95); S.j.g.add(face); const fill = S.glow(face, [0.62, 0.56, 0.50], 1.5);
    let up = 0, air = 0, dip = 0, dv = 0, grow = 1, heavy = 0, tilt = 0, sway = 0, yr = 0, dad = 0, hold = 0;
    let aloft = 0, tossed = 0;
    S.every.push((dt, t) => {
      { const q = clamp01(air * 4.2); st.score?.mix('p8', { vol: (0.95 - 0.45 * q) * (1 - aloft) }, 0.15); st.score?.mix('p8up', { vol: 0.95 * q * (1 - aloft) }, 0.15); }
      up = g.t; dv += (-dip * 170 - dv * 9) * dt; dip += dv * dt; const rise = 0.150 * smooth(clamp01(max(up, hold))) + dip * 0.9, ky = y0 + rise + air - 0.02 * (grow - 1) * 4; const wide = clamp01(air * 3.4); for (const a of arms) { a.g.position.y = 0.455 + rise + 0.14 * smooth(clamp01((1 - S.open) * 5)); a.g.position.x = a.s * (0.135 + 0.045 * wide); a.g.rotation.z = a.s * (LEAN - 0.10 * wide + 0.02 * sin(t * 1.4 + a.s)); a.sl.visible = S.open > 0.9999; }
      fly.position.y = ky + 0.006 * sin(t * 2.2) * (1 - clamp01(air * 4)); fly.scale.set(grow, grow, 1); tilt += ((air > 0.02 ? 0.16 * sin(t * 2.0) : 0.03 * sin(t * 1.3)) - tilt) * min(1, dt * 5); fly.rotation.z = S.open > 0.995 ? tilt : 0; sway = air; spring(ky + 0.10);
      const i = Math.floor(yr + 1e-6), L = between(YEAR[i % 4], YEAR[(i + 1) % 4], smooth(clamp01(yr - i))); fill.k = 1 - 0.35 * smooth(dad); S.own = dad > 0 ? between(L, DAD, smooth(dad)) : L; void sway;
    });
    S.every[S.every.length - 1](0.001, 0);
    const wt = new THREE.Vector3(), LOW = [0.02, 0.72, 2.42, 0.05, 0.545, 0.0, 46], HI = [0.0, 0.27, 1.10, 0.0, 0.90, -0.10, 52], pov = goal => { const k = smooth(clamp01(air / 0.27)); for (let i = 0; i < 7; i++) goal[i] = lerp(LOW[i], HI[i], k); goal[7] = 0.016; goal[8] = 0; goal[9] = lerp(0.6, 0.95, k); goal[10] = 0.14; }; void wt;
    // one throw. H: how high, d: how long it hangs there
    const toss = async (H, d, { weight = 0.09, k = 1 } = {}) => {
      g.weight = weight; g.on = true; await st.until(() => g.t > 0.88, { hint: g, auto: () => { g.goal = 1; } }); st.hands.drop(); g.on = false; g.goal = 0; hold = 1; st.sfx('rise'); st.sfx('whoosh', { vol: 0.5 }); const hi = d > 8 ? st.score?.once('high') : null; aloft = hi ? 1 : 0; const a0 = W, y1 = yr; seat();
      await st.tween(d, p => { air = H * 4 * p * (1 - p); turn(a0 + PI / 2 * smooth(clamp01(p * 1.15))); yr = y1 + smooth(clamp01(p * 1.15)); }, x => x); air = 0; seat(); heavy += k; grow = 1 + 0.055 * Math.min(5, heavy); dv = -1.1 - 0.42 * heavy; st.tween(0.9, p => { hold = 1 - smooth(p); }); st.eyes.shake = max(st.eyes.shake, 0.3 + 0.16 * heavy); st.sfx('catch', { vol: 0.8 + 0.1 * heavy }); aloft = 0; hi?.stop(0.4); if (hi) st.score?.once('land', { vol: 0.8 }); void tossed;
    };
    return {
      toss, tab, cast: k => { dad = k; }, set: (y, a) => { yr = y; turn(y * PI / 2); seat(); air = a; }, states: { autumn: () => { yr = 1; turn(PI / 2); seat(); } }, async play(st) {
        const e = st.eyes; st.voice.ready('p8.*'); st.wait(0.8).then(() => st.score?.pair('p8', 0.95, 'p8up', 0)); st.shot(p8.shot, 2.6); await st.wait(1.3); const s1 = st.say('p8.intro', { lines: [0, 2] }); await st.wait(1.6); st.shot({ p: LOW.slice(0, 3), t: LOW.slice(3, 6), fov: LOW[6], ap: 0.016, f: [0, 0.6, 0.14] }, 3.6); await s1; st.shot({ p: [0.0, 0.28, 1.26], t: [0.0, 0.79, -0.10], fov: 52, ap: 0.012, f: [0, 0.7, 0.0] }, 5); await st.say('p8.intro', { lines: [2, 4] }); await st.wait(0.5); st.words.clear();
        e.follow = pov; e.time = 0.55; await st.say('p8.kid', { quiet: true }); await st.wait(0.1); const s2 = st.say('p8.up', { lines: [0, 1] }); const t1 = toss(0.33, 9.2); await s2; await st.until(() => air > 0.001 || g.t > 0.5, { auto: () => {} }); st.words.clear(); const s3 = st.say('p8.up', { lines: [1, 4] }); await t1; await s3; await st.wait(0.4); st.words.clear();
        await st.say('p8.you.last1', { quiet: true }); await st.wait(0.25); await st.say('p8.lying1'); await st.wait(0.3); await st.say('p8.kid2', { quiet: true }); st.words.clear(); await toss(0.31, 2.7, { weight: 0.13 });
        await st.wait(0.3); await st.say('p8.you.last2', { quiet: true }); await st.wait(0.1); await st.say('p8.lying2'); await st.wait(0.2); st.words.clear(); await toss(0.28, 2.6, { weight: 0.18 }); const s4 = st.say('p8.complaint'); await st.wait(0.5); await toss(0.25, 2.5, { weight: 0.24 }); await s4; await st.say('p8.kid2', { quiet: true, rate: 0.97 }); st.words.clear(); await st.say('p8.you.groan', { quiet: true });
        // the sun goes down behind the sky, and somebody's shadow comes up
        e.follow = null; e.time = 0; st.shot({ p: [0.02, 0.72, 2.46], t: [0.04, 0.590, -0.05], fov: 48, ap: 0.012, f: [0, 0.6, 0.05] }, 4.2); st.score?.drop('p8', 3); st.score?.drop('p8up', 3); st.wait(0.8).then(() => st.score?.once('p8dad')); st.tween(3.4, p => { dad = p; }); await st.wait(2.0); const s5 = st.say('p8.end', { lines: [0, 1] }); await st.wait(1.0); await s5; const t5 = toss(0.34, 5.2, { weight: 0.26, k: 0 }); await st.until(() => air > 0.01, { auto: () => {} }); await st.say('p8.end', { lines: [1, 3] }); await t5; await st.wait(1.6);
      },
    };
  },
};
void [ring, star, stroke, curve, tiles, sqrt];
