// Page 14. One more breath. The book is asleep, and it breathes: its two pages rise and sink. Every time you open it wide,
// somebody gets up out of the quilt they are sewn into, until the whole life stands behind the two of you. Then you close it.
import * as THREE from 'three';
import { cut, put, rect, poly, smoothPoly, piece, ink, reseed, rnd } from '../paper/sheet.js';
import { sheet, moon, waves, cloud, drops, stroke, at, lerp } from '../paper/kit.js';
import { felt } from '../paper/figure.js';
import { sew, duvet } from '../paper/quilt.js';
import { Ribbon } from '../paper/ribbon.js';
import { paper } from '../core/material.js';
import { mixLight, lightFor, clamp01, smooth } from '../core/light.js';
const { sin, cos, exp, PI, max, min } = Math;

const ASLEEP = { az: -146, el: 50, leaf: 0, size: 0.05, sun: [0.13, 0.15, 0.24], sky: [0.060, 0.068, 0.112], room: [0.012, 0.014, 0.026], lamp: 0.42, lampAt: [0.42, 1.35, 1.35], lampAim: [0, 0.15, 0.3], lampCol: [1.45, 0.86, 0.42], expo: 1.30, bloom: 0.10, vig: 0.62, sat: 1.05 };
const AWAKE = { az: -122, el: 36, leaf: 0, size: 0.05, sun: [1.72, 1.12, 0.60], sky: [0.30, 0.28, 0.31], room: [0.20, 0.13, 0.08], lamp: 0.07, lampAt: [0.42, 1.55, 1.35], lampAim: [0, 0.3, 0], lampCol: [1.45, 0.90, 0.46], expo: 0.98, bloom: 0.085, vig: 0.46, sat: 1.10 };
// how far each page comes up: when the book has breathed out, and at the end of every breath in. Every one is deeper
const OUT = 0.36, SHUT = 1.52, IN = [0.24, 0.20, 0.17, 0.14, 0.115, 0.085, 0.055, 0.028, 0];
// shut the book, and they take a bow and lie down again, the ones in front first, the tree last. Only the two of you are left
const FLAT = PI / 2 - 0.02, BOW = 0.125, lean = (e, c) => e <= OUT ? 0.26 * e / OUT : lerp(0.26, FLAT, smooth(clamp01((e - c.bow) / (c.long ?? BOW))));
const HZ = 0.470, KY = 0.380, KP = 0.405, LIP = [[0.865, 0.455, 0.646], [0.110, 0.490, 0.610]], LY = 0.245, LX = 0.094, HW = 0.039, HEART = [[0.0962, 0.113], [0.113, 0.0962]];
const PINK = 0xe79ba2, GREEN = 0x5f9a63, RED = 0xcf4438, YELLOW = 0xf1c13d, ORANGE = 0xee8238, BLUE = 0x7fb4e2, PALE = [0xfbf4e8, 0xf3e9da, 0xf7e6e0, 0xfbf4e8, 0xe7edf2, 0xf8f0d6, 0xefe4d2, 0xe9f0e5, 0xfbf4e8, 0xf5e4e4];

// the book doesn't want to shut: half way, where the two of you and the light are, it hesitates
const HOLD = [[0, 0, 0.66], [0.50, 0.330, 0.60], [0.58, 0.354, 0.08], [0.86, 0.380, 0.10], [0.93, 0.60, 3.9], [1, 1, 3.6]], slowly = k => { let i = 0; while (i < HOLD.length - 2 && k > HOLD[i + 1][0]) i++; const [a, u, m] = HOLD[i], [b, v, n] = HOLD[i + 1], d = b - a, q = clamp01((k - a) / d), q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * u + (q3 - 2 * q2 + q) * d * m + (3 * q2 - 2 * q3) * v + (q3 - q2) * d * n; };

export const p14 = {
  hour: 22, light: ASLEEP, shot: { p: [0.0, 0.56, 1.92], t: [0.0, 0.24, 0.30], fov: 34, ap: 0.018 }, last: true,
  build(S) {
    const st = S.st; reseed(1401); const soft = []; S.press.push({ press: (q, k) => { const z = max(0.03, min(1, Math.tan(k.th / 2) * 0.5)); for (const o of soft) o.scale.z = z; } });
    for (const s of [1, -1]) { soft.push(sew(S, s, { cols: 5, w: 0.252, rows: Array.from({ length: 7 }, (_, j) => [-0.862 + 0.246 * j, -0.862 + 0.246 * (j + 1)]), seed: s > 0 ? 3 : 8, x0: 0.012, kin: PALE })); const d = new THREE.Group(); S.put(s > 0 ? S.R.g : S.L.g, d); soft.push(d); d.add(piece(duvet(s, { w: 0.46, y: -HZ - 0.062, h: 0.094, r: 0.034, n: 5, z: 0.012 }))); }

    // ---- the two of you, asleep, each straight across your own page. Breathed out, the pages bring you together
    const heads = [-1, 1].map(s => { const i = s < 0 ? 0 : 1, h = s < 0 ? KY : KP, [lx, ly, w] = LIP[i], up = new THREE.Group(), under = new THREE.Group(), strip = new THREE.Group(), g = new THREE.Group(), q = S.person(s < 0 ? 'kiss-you-old' : 'kiss-person-old', h, { tint: s < 0 ? ink.red : ink.yellow, deep: 0.8 }); for (const o of [up, under, strip]) { o.position.set(0, -HZ, 0.004); (s > 0 ? S.R.g : S.L.g).add(o); } up.add(g); g.add(q); q.position.set(s * LX - (lx - 0.5) * w * h, LY - ly * h, 0);
      const m = paper({ thin: 0.7 }), pil = piece([cut(poly(smoothPoly([[0.006, 0], [0.030, 0.118], [0.066, 0.156], [0.14, 0.170], [0.235, 0.160], [0.272, 0.176], [0.268, 0.130], [0.276, 0.060], [0.262, 0]].map(([x, y]) => [s * x, y]))), { color: 0xfffaf2, t: 0.010 }), cut(stroke([[0.030, 0.022], [0.246, 0.022], [0.246, 0.140], [0.14, 0.150], [0.076, 0.138], [0.050, 0.112]].map(([x, y]) => [s * x, y]), 0.003), { color: 0xe9d9cc, z: 0.0062, t: 0.002 })], { mat: m }); pil.position.z = s < 0 ? -0.026 : -0.016; under.add(pil);
      // a last bit of the red strip for each. Apart they are nothing much; with the book half shut they lie across each other, and make a heart
      const hm = paper({ thin: 0.9 }), arc = Array.from({ length: 25 }, (_, k) => [HW / 2 * cos(PI * k / 24), HW + HW / 2 * sin(PI * k / 24)]), hrt = piece([cut(poly([[-HW / 2, 0], [HW / 2, 0], ...arc].map(([x, y]) => [x + s * HEART[i][0], y + HEART[i][1] - HW / 2])), { color: ink.red, t: 0.0024 })], { mat: hm }); hrt.position.z = s < 0 ? -0.0086 : -0.0050; strip.add(hrt); return { up, under, strip, g, q, s, pil: m, hrt: hm }; });

    // ---- everybody. One card each, sewn face down on the quilt in their own colour until it is their turn. All of them stand
    // straight across the page, one behind the other, so they can lean in over one another when the pages rise and never touch
    const crew = [], card = (side, n, x, z, o = {}) => { const g = new THREE.Group(), up = new THREE.Group(); const z0 = 0.0135 + 0.0022 * (9 - n); g.position.set(x, -z, z0); g.add(up); (side > 0 ? S.R.g : S.L.g).add(g); const c = { g, up, n, side, z0, from: 0.12, to: 0.80, rise: 0, a: FLAT, v: 0, hop: 0, bow: lerp(OUT + 0.02, 0.60, (0.33 - z) / 0.91), ...o }; crew.push(c); return c; };
    const fig = (c, id, h, color, { x = 0, y = 0, z = 0, flip = false, sewn = true, ...o } = {}) => {
      const to = o.on ?? c.up, f = S.person(id, h, { flip, deep: 0.7, tint: color, ...o }); f.position.set(x, y, z); to.add(f); (c.figs ??= []).push(f);
      if (sewn) S.ready.push(felt(id, h, { flip, soft: min(0.022, h * 0.05) }).then(p => {
        const g = [cut(poly(p), { color, t: 0.005, z: -0.010 })], n = p.length; let run = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); run += l; if (run < 0.026) continue; run = 0; const t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = wind(p); g.push(put(cut(rect(0.014, 0.0040, 0, -0.002), { color: 0xfff8ec, t: 0.0022, seg: 1 }), (a[0] + b[0]) / 2 - sin(t) * 0.010 * s, (a[1] + b[1]) / 2 + cos(t) * 0.010 * s, -0.0150, t)); }
        const m = piece(g); m.position.set(x, y, z); to.add(m);
      }).catch(() => {})); return f;
    };
    const wind = p => { if (p.w) return p.w; let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return p.w = a > 0 ? 1 : -1; };
    const paperOn = (c, geos, o = {}) => { const m = piece(geos.flat(3), o); (o.on ?? c.up).add(m); return m; }, sub = c => { const g = new THREE.Group(); c.up.add(g); return g; };
    // a white tree, half on each page. Open wide, it is whole. Three lanterns hang in it
    const tl = card(-1, 0, 0, -0.700, { bow: 0.675, long: 0.115 }), tr = card(1, 0, 0, -0.625, { bow: 0.61, long: 0.115 }); fig(tl, 'oak', 1.07, ink.white, { half: -1, sewn: false }); fig(tr, 'oak', 1.07, ink.white, { half: 1, sewn: false });
    const lamps = [[tl, -0.262, 0.640], [tr, 0.272, 0.610], [tr, 0.075, 0.800]].map(([c, x, y]) => {
      const R = 0.056, r = new Ribbon([[0, 0], [0, PI * R * R / 0.0082]], { deep: 0.060, pitch: 0.0082, n: 230, t: 0.0036, mat: paper({ thin: 0.85 }) }); r.draw(1); const g = sub(c), k = r.R; r.g.position.set(-r.end[0], -k, 0); g.add(r.g, piece([cut(rect(0.003, 0.12, 0, k * 0.98), { t: 0.002 })])); g.position.set(x, y, 0.055); return { g, r, k: 0, goal: 0, gl: S.glow(g, [0, 0, 0], 0.62) };
    });
    // the moon you had when you were four, and weather
    const mo = card(-1, 1, -1.02, -0.560); paperOn(mo, [cut(rect(0.007, 0.71, 0, 0), {}), ...moon(0.115).map(g => at(g, 0, 0.69, 0))]); const cl = card(1, 1, 0.80, -0.575); paperOn(cl, [cut(rect(0.007, 0.83, 0.02, 0), {}), ...cloud(0.40, { seed: 4 }).map(g => at(g, 0, 0.83, 0)), cut(rect(0.007, 0.73, 0.33, 0), {}), ...cloud(0.24, { seed: 7 }).map(g => at(g, 0.33, 0.73, 0.012))]);
    // a face behind two hands
    const mu = card(-1, 2, -0.600, -0.460), MH = 0.78; fig(mu, 'mum-laugh', MH, PINK); const arms = [-1, 1].map(s => { const g = sub(mu); g.position.set(-0.009 - s * 0.050, 0.02, 0.040); const f = S.person('mum-hands', MH * 0.86, { half: -s, tint: PINK, deep: 0.8 }); f.position.x = s * 0.312; g.add(f); return { g, s }; });
    // the top of the world
    const da = card(1, 3, 0.535, -0.420), kid = sub(da); fig(da, 'dad-up', 0.60, GREEN); fig(da, 'kid-fly', 0.27, RED, { on: kid }); kid.position.y = 0.560;
    // salt water
    const se = card(-1, 4, -1.00, -0.165, { from: 0.05, to: 0.45 }), bomb = sub(se); paperOn(se, [cut(rect(0.40, 0.020, 0.05, 0.105, 0.003), { t: 0.016, z: 0.004 }), ...[-0.10, 0.05, 0.20].map(x => cut(rect(0.017, 0.105, x, 0), { t: 0.012 })), ...waves(0.56, 0.075, { n: 6, amp: 0.028, color: ink.sea2, seed: 3 }).map(g => at(g, 0, 0, 0.026))]); fig(se, 'friend-1', 0.27, 0xf2dfae, { x: 0.165, y: 0.122, flip: true }); fig(se, 'friend-2', 0.29, 0x3b8ed0, { x: 0.050, y: 0.122, z: 0.012 }); fig(se, 'teen-bomb', 0.23, RED, { on: bomb }); bomb.position.set(-0.140, 0.20, 0.014);
    // a bike bell, rain on a tin roof
    const sh = card(1, 4, 0.99, -0.130, { from: 0.40, to: 0.90 }); paperOn(sh, [sheet(34, 1, (u, v) => { const x = (u - 0.5) * 0.50; return [x, 0.375 + v * 0.045 - x * 0.10, 0.010 * sin(x / 0.030 * 2 * PI)]; }, { color: 0xe3e8ec, thin: 0.6 }), ...[-0.225, 0.225].map(x => cut(rect(0.016, 0.39 - x * 0.10, x, 0), { z: -0.004 }))]); const rain = sub(sh); paperOn(sh, drops(0.44, 0.16, 26, { seed: 5, len: 0.045 }).map(g => at(cut(g, { color: 0xa9cbe4, t: 0.002, seg: 1 }), 0, 0.50, 0.004)), { on: rain }); fig(sh, 'kiss-you', 0.245, RED, { x: -0.092, y: 0.006, z: 0.012 }); fig(sh, 'kiss-person', 0.305, YELLOW, { x: 0.052, y: -0.020, z: 0.008 }); const bike = sub(sh); fig(sh, 'bicycle', 0.150, 0xf3e9da, { on: bike, sewn: false }); bike.position.set(0.115, 0, 0.036);
    // a song that ended fifty years ago
    const ba = card(1, 4, 0.235, -0.375, { from: 0.10, to: 0.6 }), dn = card(-1, 4, -0.205, -0.270, { from: 0.30, to: 0.85 }), un = card(1, 4, 1.055, -0.470, { from: 0.30, to: 0.80 }), pair = sub(dn); paperOn(ba, [cut(rect(0.45, 0.165, 0, 0), { t: 0.012, z: 0.012 }), ...Array.from({ length: 6 }, (_, i) => cut(poly([[-0.030, 0.160], [0.030, 0.160], [0, 0.102]]), { color: [ink.red, ink.gold, ink.white, 0x7fb4e2, ink.orange, 0xe79ba2][i], z: 0.022, t: 0.003 }).translate((i - 2.5) * 0.070, 0, 0))]); fig(ba, 'band', 0.33, 0xf3e9da, { y: 0.163 }); fig(un, 'dance-uncles', 0.585, 0xb9c3d2); fig(dn, 'dance', 0.55, YELLOW, { on: pair });
    // a fox on page four
    const fx = card(-1, 5, -0.840, 0.330, { from: 0.10, to: 0.65 }), fox = sub(fx); fig(fx, 'fox-jump', 0.21, 0xe9812f, { on: fox }); S.tap(fox, 0.13, () => { fx.hop = 1; st.foxes.find(S.id); }, 0.10, () => fx.rise > 0.8);
    // one more, one more
    const kg = card(1, 6, 0.665, 0.060), gk = sub(kg); fig(kg, 'kid2-grown', 0.45, ORANGE); fig(kg, 'grandkid-fly', 0.215, BLUE, { on: gk }); gk.position.y = 0.420;
    const pb = card(-1, 7, -0.620, 0.020, { from: 0.08, to: 0.7 }), ni = card(-1, 7, -0.385, 0.130, { from: 0.25, to: 0.85 }), ct = card(1, 7, 1.02, 0.330, { from: 0.35, to: 0.95 }), nine = sub(ni); fig(pb, 'person-bed', 0.32, YELLOW); fig(pb, 'newborn', 0.135, ORANGE, { x: 0.004, y: 0.030, z: 0.030, sewn: false }); fig(ni, 'kid2-nine', 0.315, ORANGE, { on: nine }); fig(ct, 'cat', 0.150, 0xf3ece0);

    // ---- breath
    let cur = -1, deep = OUT, listen = false, side = 1, close = 0, life = 0, lifeG = 0, zoom = 0, zoomG = 0, sleep = 1, idle = 0.010, rainy = 0, fall = 0, sway = 0, live = false, T0 = 0, pads = 0; const now = () => (PI - (S.j.th ?? PI)) / 2;
    const edge = (s, z = 0.40, r = 1.14) => { const e = now(); return S.w(S.j.g, s * cos(e) * r, sin(e) * r, z); }, spots = () => [-1, 1].flatMap(s => [edge(s, 0.6), edge(s, 0.2), edge(s, -0.2), edge(s, 0.7, 0.75), edge(s, 0.3, 0.75), edge(s, 0.7, 0.35)]), pick = () => { side = st.hands.p.x < st.hands.w / 2 ? -1 : 1; };
    const breath = () => lerp(OUT * sleep + idle * sin(T0 * 1.25), deep, br.t);
    const br = S.grab({ sound: 'drag', noise: 0.6, reach: 0.36, wide: 1.5, weight: 0.20, stiff: 9, damp: 5.6, at: () => edge(side), spots, take: () => { pick(); br.drag = [side * 0.72, 0.70, 0.20]; }, drag: [0.72, 0.70, 0.20], rest: (t, v) => listen && t + v * 0.25 > 0.30 ? 1 : 0, lureAt: k => { const e = lerp(OUT, deep, k); return S.w(S.j.g, cos(e) * 1.14, sin(e) * 1.14, 0.40); } });
    const shut = S.grab({ sound: 'drag', reach: 0.36, wide: 1.6, weight: 0.20, stiff: 0.42, damp: 1.30, at: () => edge(side), spots, take: () => { pick(); shut.drag = [-side * 0.75, -0.66, 0.42]; }, drag: [-0.75, -0.66, 0.42], rest: (t, v) => t + v * 0.3 > 0.30 ? 1 : 0, lureAt: k => { const e = lerp(OUT, SHUT * 0.8, k); return S.w(S.j.g, cos(e) * 1.14, sin(e) * 1.14, 0.40); }, set: t => { close = slowly(t); } });

    // everything there is, laid in its place for the angle the pages have now
    const pose = t => {
      const e = now(), b = clamp01(br.t), low = max(0.04, min(1, Math.tan((PI / 2 - e)) * 0.5)); for (const c of crew) { c.g.position.z = c.z0 * low; if (!live) { c.a = lerp(FLAT, lean(e, c), smooth(c.rise)); c.v = 0; } c.up.rotation.x = PI / 2 + min(FLAT, c.a); const q = smooth(clamp01((c.a - 0.7) / (FLAT - 0.7))), u = smooth(c.rise); c.up.scale.z = lerp(1, lerp(0.055, 0.10, u), q); if (c.figs) for (const f of c.figs) f.scale.z = lerp(0.07, 1, u) * lerp(1, 0.4, q); }      // pressed flat under their own felt, until it is their turn
      // breathed out, you kiss. Deeper than that the pages just fold you down together
      // the last bit of the way everything lies down. What stands behind the two of you goes over backwards, the furthest back first: one pillow, the other, one strip, the other. Then you two, forwards, onto the quilt
      const c = min(e, live ? 1.02 : 0.50), k = smooth(clamp01(c / OUT)), F = live ? [[0.80, 0.88], [0.87, 0.95], [0.94, 1.01], [1.00, 1.07], [1.05, 1.34]] : [[0.36, 0.43], [0.42, 0.49], [0.48, 0.53], [0.52, 0.57], [0.56, 0.80]], down = i => smooth(clamp01((e - F[i][0]) / (F[i][1] - F[i][0]))), H = down(4) * FLAT, away = 0.022 * smooth(clamp01((e - F[4][0] + 0.02) / 0.08));
      for (const q of heads) {
        const s = q.s, wx = s * (lerp(LX, 0.003, k) + away), r = -s * 0.05 * k - c * s, X = wx * cos(c) + s * LY * sin(c), Y = -s * wx * sin(c) + LY * cos(c), C = cos(r), N = sin(r); q.up.rotation.x = PI / 2 + H; q.g.rotation.z = r; q.g.position.set(X - (s * LX * C - LY * N), Y - (s * LX * N + LY * C) + 0.0016 * sin(t * 1.15), (s < 0 ? 0.014 : 0) * (k > 0.2 ? 1 : k * 5)); q.up.scale.z = lerp(1, 0.12, smooth(clamp01(live ? (e - 0.95) / 0.3 : (e - 0.42) / 0.36))); q.up.position.z = 0.004 + 0.02 * low;
        for (const [o, i] of [[q.under, s < 0 ? 0 : 1], [q.strip, s < 0 ? 2 : 3]]) { const f = down(i); o.rotation.x = PI / 2 - f * (FLAT - 0.06); o.scale.z = lerp(1, 0.12, f); o.position.z = 0.004 + 0.02 * low * (1 - f); }
      }
      // what they do with a breath
      const up = q => smooth(clamp01((q.rise - 0.55) / 0.45)), B = smooth(clamp01((1 - e / OUT) * 1.35)), hop = q => q.hop * Math.abs(sin(q.hop * 9.5)); for (const a of arms) { a.g.rotation.z = a.s * lerp(0.10, -1.02, B * up(mu)); a.g.position.y = 0.02 + 0.162 * B * up(mu); } kid.position.y = 0.560 + (0.200 * B + 0.09 * hop(da)) * up(da); kid.rotation.z = 0.10 * sin(t * 1.3) * up(da); gk.position.y = 0.420 + (0.160 * B + 0.08 * hop(kg)) * up(kg); gk.rotation.z = -0.10 * sin(t * 1.5) * up(kg);
      bomb.position.y = 0.150 + (0.155 * B + 0.08 * hop(se)) * up(se); bomb.rotation.z = 0.5 * (1 - B) + 0.10 * sin(t * 1.1); fox.position.y = (0.085 * B * (0.85 + 0.15 * sin(t * 2.1)) + 0.09 * hop(fx)) * up(fx); fox.rotation.z = 0.08 * sin(t * 1.7) * up(fx); pair.rotation.z = (0.018 + 0.040 * sway) * sin(t * 1.9) * up(dn); nine.position.y = 0.06 * hop(ni) * up(ni); bike.rotation.z = 0.10 * sin(sh.hop * 26) * sh.hop; rain.position.y = -(fall % 0.045);
      for (const l of lamps) l.g.rotation.z = 0.10 * sin(t * 1.05 + l.g.position.x * 9) * up(tl);
    };
    S.every.push((dt, t) => {
      T0 = t; fall += dt * 0.14 * rainy; if (dt > 0) { lifeG = max(lifeG, 0); life += (lifeG - life) * min(1, dt * 0.8); zoom += (zoomG - zoom) * min(1, dt * 0.75); for (const c of crew) c.hop = max(0, c.hop - dt * 0.9); }
      if (live && dt > 0) st.book.squeeze(close > 0 ? lerp(OUT, SHUT, close) : max(0, breath()));
      const e = now(), b = clamp01(br.t); if (cur >= 0) for (const c of crew) if (c.n === cur) c.rise = max(c.rise, clamp01((b - c.from) / (c.to - c.from)));
      if (live && dt > 0) for (const c of crew) { const to = lerp(FLAT, lean(e, c), smooth(c.rise)); if (e > 0.5) { c.a = to; c.v = 0; } else { const d = min(dt, 0.033); c.v += ((to - c.a) * 85 - c.v * 10.5) * d; c.a += c.v * d; if (c.a > FLAT) { c.a = FLAT; c.v = 0; } } }
      pose(t);
      const B = clamp01(1 - e / OUT), w = clamp01(life * (0.42 + 0.58 * smooth(B))); S.own = mixLight(lightFor(22, ASLEEP), lightFor(22, AWAKE), w);
      lamps.forEach((l, i) => { l.k += (l.goal - l.k) * min(1, dt * 1.6); const f = l.k * (0.85 + 0.15 * B) * (1 + 0.05 * sin(t * 3.1 + i * 2) + 0.03 * sin(t * 7.7 + i)); l.r.g.material.uniforms.uGlowIn.value.setRGB(1.9 * f, 9.5 * f, 3.2 * f); l.gl.k = 1; l.gl.col[0] = 0.62 * f; l.gl.col[1] = 0.26 * f; l.gl.col[2] = 0.10 * f; });
      if (close > 0) { const d = 1 - 0.92 * smooth(clamp01((close - 0.08) / 0.44)); for (const q of ['sun', 'sky', 'room']) S.own[q] = S.own[q].clone().multiplyScalar(d); S.own.lamp *= d; st.gfx.look.lid = smooth(clamp01((close - 0.405) / 0.42)); const h = smooth(clamp01((close - 0.24) / 0.14)); for (const l of lamps) l.gl.k = d; lamps[2].gl.obj = h > 0 ? hob : lamps[2].g; if (h > 0) { const p = t * 0.95 % 1, f = h * (0.86 + 0.34 * max(exp(-(((p - 0.12) / 0.075) ** 2)), 0.65 * exp(-(((p - 0.37) / 0.09) ** 2)))) * (1 - smooth(clamp01((close - 0.42) / 0.20))); lamps[2].gl.k = 1; lamps[2].gl.col = [1.10 * f, 0.36 * f, 0.15 * f]; lamps[2].gl.R = 0.30; for (const q of heads) q.hrt.uniforms.uGlowIn.value.setRGB(2.0 * f, 3.0 * f, 1.1 * f); } for (const q of heads) { const g = h * (1 - smooth(clamp01((close - 0.42) / 0.20))); q.pil.uniforms.uGlowIn.value.setRGB(0.10 * g, 0.046 * g, 0.018 * g); } st.inkDark = close > 0.20 ? true : null; }
      if (pads && live) st.score?.breath?.(min(8, pads - 1), smooth(B) * (1 - close));
    }); S.press.push({ press: () => pose(T0) });

    const hob = new THREE.Group(); hob.position.set(0.012, 0.150, HZ + 0.055); S.j.g.add(hob);

    // the eyes breathe along: a little back and up with every breath in, and further back each time
    const eye = goal => {
      const D = clamp01(zoom), b = smooth(clamp01(br.t)), q = smooth(clamp01(close * 2.4)), A = smooth(clamp01(D / 0.35)), C = clamp01((D - 0.35) / 0.65), z = lerp(lerp(1.92, 2.62, A), 2.98, C) + 0.20 * b, y = lerp(lerp(0.56, 0.72, A), 0.98, C) + 0.05 * b, ty = lerp(lerp(0.25, 0.605, A), 0.610, C) + 0.02 * b;
      goal[0] = 0; goal[1] = lerp(y, 0.40, q); goal[2] = lerp(z, 1.50, q); goal[3] = 0; goal[4] = lerp(ty, 0.31, q); goal[5] = lerp(0.10 - 0.18 * D, 0.30, q); goal[6] = lerp(34, 38, q); goal[7] = lerp(0.016, 0.014, q); goal[8] = 0; goal[9] = 0.3; goal[10] = lerp(lerp(0.42, -0.15, clamp01(D * 1.4)), 0.47, q);
    };
    const settle = () => { for (let i = 0; i < 60; i++) S.every.forEach(f => f(0.03, T0)); };
    return {
      br, shut, crew, heads, eye, lamps, dear: heads.map(q => q.g), breathe: (n, t = 1) => { for (const c of crew) if (c.n < n) c.rise = 1; cur = n; deep = IN[min(n, 8)]; lifeG = life = clamp01((n + 1) / 9); zoomG = zoom = 0.35 + 0.65 * n / 8; rainy = sway = 1; lamps.forEach((l, i) => { l.goal = l.k = n > 5 + i ? 1 : 0; }); br.t = t; st.book.squeeze(lerp(OUT, deep, t)); settle(); }, sleepy: () => { st.book.squeeze(OUT); settle(); }, shutTo: (k, l) => { if (l) live = true; shut.move(k); st.book.squeeze(lerp(OUT, SHUT, close)); settle(); }, wide: () => { const g = new Array(11).fill(0); eye(g); return { p: g.slice(0, 3), t: g.slice(3, 6), fov: g[6], ap: g[7], f: g.slice(8) }; },
      states: { all: () => { for (const c of crew) c.rise = 1; } },
      async play(st) {
        const say = (id, o) => st.say(id, o), box = (m, v = 0.5) => { for (const x of [].concat(m)) st.score?.box?.(x, v, { wet: 0.7 }); }; st.voice.ready('p14.*', 'back.*'); for (const id of ['p2.kid', 'p4.you.ask', 'p5.you.ask', 'p6.you.every', 'p6.person.every', 'p10.kid', 'p12.gk', 'act5.card', 'act1.card']) st.voice.ready(id);
        // it falls asleep: the pages come up, and there you both are
        sleep = 0; live = true; st.eyes.follow = eye; st.eyes.time = 1.5; await st.wait(0.8); st.sfx('breathout'); await st.tween(3.6, k => { sleep = k; }); await st.wait(2.2);
        const settleOut = async (slow = 1) => { listen = false; await st.until(() => !br.held, { auto: () => {} }); br.on = false; br.stiff = 2.4 / slow; br.damp = 3.0 / slow; br.goal = 0; st.sfx('breathout'); await st.until(() => br.t < 0.10); };
        const breathe = async (n, cue, { from = 1, on, rest = 0.7 } = {}) => {
          cur = n; deep = IN[n]; st.words.clear(); const a = say(cue, { lines: [0, from] }); br.stiff = 9; br.damp = 5.6; listen = true; br.on = true; idle = n ? 0.012 : 0.030;
          await st.until(() => br.t > 0.42, { hint: br, auto: () => { br.goal = 1; }, after: 0.8 }); if (!br.held) br.goal = 1; idle = 0.010; st.sfx('breathin'); lifeG = (n + 1) / 9; zoomG = 0.35 + 0.65 * n / 8; pads = n + 1; await a; if (st.voice.cues[cue].lines.length > from) await say(cue, { lines: [from, 9], on }); await st.wait(rest);
        };
        await breathe(0, 'p14.in1', { rest: 0.9 }); st.words.clear(); { const o = say('p14.out1'); await st.wait(0.4); await settleOut(); await o; } await st.wait(0.5);
        await breathe(1, 'p14.in2'); await settleOut(); await st.wait(0.4);
        await breathe(2, 'p14.in3', { rest: 1.1 }); await settleOut(); await st.wait(0.4);
        await breathe(3, 'p14.in4', { on: { world: () => { da.hop = 1; } } }); await settleOut(); await st.wait(0.4);
        await breathe(4, 'p14.in5', { rest: 0.9, on: { salt: () => { se.hop = 1; st.sfx('splash', { vol: 0.6 }); }, bike: () => { sh.hop = 1; st.sfx('bell'); }, rain: () => { st.tween(1.2, k => { rainy = k; }); st.rain?.(0.6); }, song: () => { st.rain?.(0.15); sway = 0; st.tween(2.5, k => { sway = k; }); [[69, 0], [71, 0.42], [74, 0.84], [73, 1.68], [71, 2.10], [69, 2.52], [66, 3.36]].forEach(([m, w]) => st.wait(w).then(() => box([m], 0.38))); } } }); await settleOut(); st.rain?.(0); await st.wait(0.4);
        await breathe(5, 'p14.in6', { on: { fox: () => { fx.hop = 1; st.sfx('fox', { vol: 0.7 }); } }, rest: 0.8 }); await settleOut(); await st.wait(0.4);
        await breathe(6, 'p14.in7', { on: { one: () => { lamps[0].goal = 1; box([69, 57]); } }, rest: 1.0 }); await settleOut(1.2); await st.wait(0.5);
        await breathe(7, 'p14.in8', { on: { one: () => { lamps[1].goal = 1; box([71, 55]); } }, rest: 1.0 }); await settleOut(1.4); await st.wait(0.8);
        await breathe(8, 'p14.in9', { rest: 1.2 }); lamps[2].goal = 1; box([74, 50, 66], 0.55); await st.wait(1.9); st.words.clear();
        // and everybody who ever said it, says it
        const own = (name, actor, c, o) => { if (c) c.hop = 1; return st.mic.play(name, { vol: 0.62, far: 0.30, actor, ...o }); }, said = (id, c, o) => { if (c) c.hop = 1; return say(id, { quiet: true, vol: 0.62, ...o }); };
        await own('four', 'p2.kid', da, { rate: 1.16 }); await st.wait(0.2); await own('pier', 'p4.you.ask', se, { rate: 1.05 }); await st.wait(0.1); await own('shed', 'p5.you.ask', sh); own('vow', 'p6.you.every', dn); await st.wait(0.8); said('p6.person.every', dn); await st.wait(0.75); said('p10.kid', ni); await st.wait(0.65); said('p12.gk', kg); await st.wait(0.45); own('shout', 'act5.card', null, { rate: 0.92 }); await st.wait(0.30);
        own('four', 'p2.kid', da, { rate: 1.20, vol: 0.42 }); await st.wait(0.22); own('pier', 'p4.you.ask', se, { vol: 0.42 }); await st.wait(0.18); own('question', 'act2.card', fx, { vol: 0.40, rate: 1.06 }); await st.wait(0.15); said('p10.kid', ni, { vol: 0.40 }); said('p12.gk', kg, { vol: 0.42 }); await st.wait(0.12); own('cover', 'act1.card', mu, { vol: 0.42 }); await st.wait(3.4);
        { const o = say('p14.out'); await st.wait(0.6); await settleOut(2); await o; } st.words.clear();
        // as many more as you like. Nobody says a word
        for (;;) { br.stiff = 9; br.damp = 5.6; listen = true; br.on = true; const t0 = st.t; await st.until(() => st.t - t0 > 6 || br.t > 0.42); if (br.t <= 0.42) break; if (!br.held) br.goal = 1; st.sfx('breathin'); await st.wait(1.8); await settleOut(1.4); }
        br.on = false; listen = false; await st.until(() => !br.held && br.t < 0.06);
        // and close it
        const c0 = say('p14.close', { lines: [0, 1] }); shut.on = true; await c0; await st.until(() => shut.t > 0.30, { hint: shut, auto: () => { shut.goal = 1; }, after: 0.8 }); if (!shut.held) shut.goal = 1; idle = 0; st.sfx('breathout'); await st.wait(0.5); st.words.clear();
        // everybody lies down. It is quiet. Then the strip that was every mark in this book is one last thing
        const half = { hint: shut, auto: () => {} }; await st.until(() => shut.t > 0.55, half); for (const [k, n] of [69, 71, 74].entries()) { await st.wait(k ? 0.72 : 0.35); box([n, n + 12], 0.42); } await st.until(() => shut.t > 0.935, half); const c1 = say('p14.close', { lines: [1, 5] }); await st.until(() => shut.t > 0.97, half); shut.on = false; st.hands.drop(); shut.goal = null; shut.move(1); st.sfx('shut', { vol: 0.5 }); pads = 0; st.score?.breath?.(null); await c1; await st.wait(1.2); st.words.clear(); await st.wait(1.6);
        live = false; st.eyes.follow = null; st.book.squeeze(0); close = 0; st.inkDark = null;
      },
    };
  },
};
void rnd; void exp;
