// Page 14. One more breath. The two of you are asleep, and the quilt over you, sewn from everybody, breathes. Draw the book open wide
// and it fills, and what is under it shines through; let go, and it sinks. With each breath somebody gets up out of the page, and lies
// down again when it goes. For the last three they stay: your father throws you, you throw yours, yours throw theirs. Then you close it.
import * as THREE from 'three';
import { cut, put, rect, poly, piece, ink, reseed } from '../paper/sheet.js';
import { sheet, waves, cloud, at, lerp } from '../paper/kit.js';
import { felt } from '../paper/figure.js';
import { sew, pillow, Cover } from '../paper/quilt.js';
import { Spring } from '../paper/lift.js';
import { paper } from '../core/material.js';
import { mixLight, lightFor, clamp01, smooth } from '../core/light.js';
const { sin, cos, tan, acos, exp, PI, max, min } = Math;

const ASLEEP = { az: -146, el: 50, leaf: 0, size: 0.05, sun: [0.13, 0.15, 0.24], sky: [0.060, 0.068, 0.112], room: [0.012, 0.014, 0.026], lamp: 0.42, lampAt: [0.42, 1.35, 1.35], lampAim: [0, 0.15, 0.3], lampCol: [1.45, 0.86, 0.42], expo: 1.30, bloom: 0.10, vig: 0.62, sat: 1.05 };
const AWAKE = { az: -122, el: 36, leaf: 0, size: 0.05, sun: [1.72, 1.12, 0.60], sky: [0.30, 0.28, 0.31], room: [0.20, 0.13, 0.08], lamp: 0.07, lampAt: [0.42, 1.55, 1.35], lampAim: [0, 0.3, 0], lampCol: [1.45, 0.90, 0.46], expo: 0.98, bloom: 0.085, vig: 0.46, sat: 1.10 };
// how far each page comes up: when the book has breathed out, and at the end of every breath in. Every one is deeper
const OUT = 0.36, SHUT = 1.52, IN = [0.150, 0.135, 0.120, 0.105, 0.090, 0.072, 0.050, 0.025, 0];
const swell = e => max(0, 1 - e / OUT) ** 0.65, sink = e => 1 - 0.97 * smooth(clamp01((e - OUT) / 0.75));      // how full the quilt is; and what is left of it all when the book shuts
const curve = K => v => { let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return lerp(x, y, smooth(clamp01((v - a) / (b - a)))); };
// the hill the two of you make, from your chins to your feet, and what a breath adds to it
const LIE = curve([[0, 0.088], [0.24, 0.104], [0.62, 0.070], [0.84, 0.080], [1, 0]]), AIR = curve([[0, 0.085], [0.24, 0.150], [0.70, 0.030], [1, 0]]);
const FLAT = PI / 2 - 0.02, lean = e => lerp(0.24 * min(1, e / OUT), FLAT, smooth(clamp01((e - OUT - 0.04) / 0.42)));      // how far a card leans back that is up. When the pages come up further than a breath takes them, it lies down
const PINK = 0xe79ba2, GREEN = 0x5f9a63, RED = 0xcf4438, YELLOW = 0xf1c13d, ORANGE = 0xee8238, BLUE = 0x7fb4e2, PALE = [0xfbf4e8, 0xf3e9da, 0xf7e6e0, 0xfbf4e8, 0xe7edf2, 0xf8f0d6, 0xefe4d2, 0xe9f0e5, 0xfbf4e8, 0xf5e4e4];
const AIRY = { vol: 3 };      // how loud it breathes
const HT = 0.50, HZ = 0.100, VEE = 0.36;      // the two of you: how tall, where you stand, and how your card is cut so that the pages have room to come up under it

// where you see it from, breath by breath: from, at, how wide, what is sharp
const VIEW = [
  [[0, 0.88, 2.92], [0, 0.45, -0.05], 35, [0, 0.30, 0.14]], [[0, 0.70, 2.40], [0, 0.45, -0.05], 36, [0, 0.40, 0.05]], [[-0.18, 0.70, 2.40], [-0.38, 0.43, -0.10], 36, [-0.55, 0.40, -0.35]],
  [[-0.22, 0.52, 2.38], [-0.34, 0.47, 0.05], 36, [-0.60, 0.40, 0.08]], [[0, 0.82, 2.84], [0, 0.42, -0.20], 33, [0.30, 0.25, -0.20]], [[-0.36, 0.66, 2.30], [-0.46, 0.42, 0.10], 36, [-0.90, 0.18, 0.40]],
  [[-0.16, 0.74, 2.62], [-0.18, 0.46, 0], 36, [-0.40, 0.40, 0.08]], [[0, 0.90, 2.92], [0, 0.60, -0.05], 36, [0, 0.45, 0]], [[0, 0.98, 3.06], [0, 0.60, -0.05], 35.5, [0, 0.45, 0.05]], [[0, 0.76, 2.40], [0, 0.43, 0], 35, [0, 0.35, 0.12]],
];
// the book doesn't want to shut: half way, where the two of you and the light are, it hesitates
const HOLD = [[0, 0, 0.66], [0.50, 0.330, 0.60], [0.58, 0.354, 0.08], [0.86, 0.380, 0.10], [0.93, 0.60, 3.9], [1, 1, 3.6]], slowly = k => { let i = 0; while (i < HOLD.length - 2 && k > HOLD[i + 1][0]) i++; const [a, u, m] = HOLD[i], [b, v, n] = HOLD[i + 1], d = b - a, q = clamp01((k - a) / d), q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * u + (q3 - 2 * q2 + q) * d * m + (3 * q2 - 2 * q3) * v + (q3 - q2) * d * n; };

export const p14 = {
  hour: 22, light: ASLEEP, shot: { p: [0.0, 0.88, 2.92], t: [0.0, 0.45, -0.05], fov: 35, ap: 0.016 }, last: true,
  build(S) {
    const st = S.st; reseed(1401); const soft = [], up = k => (PI - k.th) / 2; S.press.push({ press: (q, k) => { const z = max(0.03, min(1, tan(k.th / 2) * 0.5)); for (const o of soft) o.scale.z = z; } });
    // the pages are the bed. Under the quilt there is nothing to see
    for (const s of [1, -1]) soft.push(sew(S, s, { cols: 5, w: 0.252, rows: Array.from({ length: 7 }, (_, j) => [-0.862 + 0.246 * j, -0.862 + 0.246 * (j + 1)]), seed: s > 0 ? 3 : 8, x0: 0.012, kin: PALE, skip: (i, j) => i < 2 && j === 5 }));

    // ---- the two of you, asleep. One card right across the gutter; it stands on the quilt, so a breath lifts it, and otherwise nothing moves it
    const foot = e => (0.055 + 0.090 * swell(e)) * sink(e) + 0.012, fold = (e, y, s, vee, q = 0.030) => e < 0.30 ? 0 : acos(max(0.002, min(1, ((y + s * vee) * cos(e) - q * min(1, tan(PI / 2 - e))) / (s * sin(e)))));
    const you = S.stand({ z: HZ, turn: k => fold(up(k), foot(up(k)), 0.40, VEE), high: k => foot(up(k)) }), yb = S.bent(you, { z: 0.004 }), dear = [];
    for (const s of [-1, 1]) { const f = S.person('old-two', HT, { half: s, tint: s < 0 ? ink.red : ink.yellow, deep: 0.8, vee: [0.030, VEE] }); (s < 0 ? yb.L : yb.R).add(f); yb.parts.push(f); const d = new THREE.Group(); d.position.set(s * 0.14, 0.34, 0.03); (s < 0 ? yb.L : yb.R).add(d); dear.push(d); S.put(s < 0 ? you.left : you.right, pillow(s, { y0: 0.150, y1: 0.500, w: 0.176, round: 0.55, puff: 0.034, piping: s < 0 ? 0xd97f80 : 0xe3a838 }), { x: s * 0.172, z: -0.040, rz: s * -0.05 }); }
    S.across(you, [cut(rect(0.46, 0.235, 0, 0.185, 0.05), { z: -0.062, t: 0.010, color: 0xdfe8f1 })]);
    const cm = paper({ thin: 0.34 }), quilt = new Cover({ W: 0.66, D: 0.72, z0: 0.172, kin: ['you', 'person', 'linen', 'gk', 'kid', 'mum', 'sheet', 'dad', 'person', 'you', 'gk', 'linen', 'mum', 'kid', 'dad'], mat: cm }); S.j.g.add(quilt.g);
    const heart = new THREE.Group(); heart.position.set(0, 0.10, HZ + 0.30); S.j.g.add(heart); const inner = S.glow(heart, [0, 0, 0], 1.15);

    // ---- everybody else. One card each, sewn face down on the page in their own colour. Nobody lies on anybody: each has a place of their own
    const crew = [], card = (side, ns, x, z, o = {}) => { const g = new THREE.Group(), u = new THREE.Group(), z0 = 0.0235; g.position.set(x, -z, z0); g.add(u); (side > 0 ? S.R.g : S.L.g).add(g); const c = { g, up: u, ns: [].concat(ns), side, z0, from: 0.10, to: 0.85, rise: 0, a: FLAT, v: 0, hop: 0, keep: false, ...o }; crew.push(c); return c; };
    const wind = p => { if (p.w) return p.w; let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return p.w = a > 0 ? 1 : -1; };
    const fig = (c, id, h, color, { x = 0, y = 0, z = 0, flip = false, sewn = true, ...o } = {}) => {
      const to = o.on ?? c.up, f = S.person(id, h, { flip, deep: 0.7, tint: color, ...o }); f.position.set(x, y, z); to.add(f); (c.figs ??= []).push(f);
      if (sewn) S.ready.push(felt(id, h, { flip, soft: min(0.022, h * 0.05) }).then(p => {
        const g = [cut(poly(p), { color, t: 0.005, z: -0.010 })], n = p.length; let run = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); run += l; if (run < 0.026) continue; run = 0; const t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = wind(p); g.push(put(cut(rect(0.014, 0.0040, 0, -0.002), { color: 0xfff8ec, t: 0.0022, seg: 1 }), (a[0] + b[0]) / 2 - sin(t) * 0.010 * s, (a[1] + b[1]) / 2 + cos(t) * 0.010 * s, -0.0150, t)); }
        const m = piece(g); m.position.set(x, y, z); to.add(m);
      }).catch(() => {})); return f;
    };
    const paperOn = (c, geos, on) => { const m = piece(geos.flat(3)); (on ?? c.up).add(m); return m; }, sub = (c, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); c.up.add(g); return g; };
    // whoever is thrown sits on a strip, folded like a fan, and it comes out between the hands that throw. from: where it starts, top: where the hands are
    const throws = (c, big, H, color, small, h, own) => { const o = { c, kid: sub(c, 0, 0, -0.034), top: H * 0.925, from: H * 0.56, own: 0 }, b = sub(c, 0, o.from, -0.046); o.strip = new Spring(b, { w: 0.020, n: 22, color }); fig(c, big, H, color); fig(c, small, h, own, { on: o.kid }); return o; };

    // a white tree. It stands across the gutter too, and its two halves open and close with every breath, like two lungs
    const wood = S.stand({ z: -0.860, turn: k => { const e = up(k); return e <= OUT ? 0.66 * smooth(e / OUT) : lerp(0.66, PI / 2, smooth(clamp01((e - OUT) / 0.85))); }, high: () => 0.010 }), wb = S.bent(wood); for (const s of [-1, 1]) { const f = S.person('oak', 1.0, { half: s, tint: ink.white, vee: [0.0, 0.42] }); (s < 0 ? wb.L : wb.R).add(f); wb.parts.push(f); }
    // a face behind two hands
    const MH = 0.600, mu = card(-1, 2, -0.880, -0.620); fig(mu, 'mum-laugh', MH, PINK); const arms = [-1, 1].map(s => { const g = sub(mu, -0.008 - s * 0.042, 0.017, 0.036), f = S.person('mum-hands', MH * 0.86, { half: -s, tint: PINK, deep: 0.8 }); f.position.x = s * 0.264; g.add(f); return { g, s }; });
    // the top of the world: your father, and you
    const da = card(-1, [3, 6], -0.820, 0.080), kg = card(1, 8, 0.820, 0.080), T1 = throws(da, 'dad-up', 0.500, GREEN, 'kid-fly', 0.220, RED), T3 = throws(kg, 'kid2-grown', 0.460, ORANGE, 'grandkid-fly', 0.205, BLUE);
    // you, and yours. You get up from behind your own old heads
    const mid = { rise: 0, keep: false, hop: 0 }, M0 = 0.150, my = e => foot(e) - 0.012 - M0 + 0.012 + 0.285 * smooth(mid.rise), ms = S.stand({ z: -0.300, turn: k => { const e = up(k); return e < 0.45 ? 0 : fold(e, 0.055, 0.14, 0, 0.012); }, high: k => my(up(k)) }), mb = S.bent(ms), kids = [], hold = { L: new THREE.Group(), R: new THREE.Group(), parts: mb.parts };
    for (const s of [-1, 1]) { const to = s < 0 ? mb.L : mb.R, a = S.person('you-lift', 0.600, { half: s, tint: ink.red, deep: 0.7, above: M0 }), k = S.person('kid2-fly', 0.225, { half: s, tint: ink.orange, deep: 0.7 }), h = s < 0 ? hold.L : hold.R; to.add(a, k, h); mb.parts.push(a, k); k.position.z = -0.034; h.position.set(0, 0.330, -0.046); kids.push(k); } const mstrip = new Spring(hold, { w: 0.020, n: 22, color: RED, gap: -0.0004 });
    // salt water
    const se = card(1, 4, 1.035, -0.400, { from: 0.05, to: 0.55 }), bomb = sub(se, -0.105, 0.150, 0.010); paperOn(se, [cut(rect(0.30, 0.020, 0.075, 0.105, 0.003), { t: 0.016, z: 0.004, color: 0xe6cfa6 }), ...[-0.045, 0.075, 0.195].map(x => cut(rect(0.017, 0.105, x, 0), { t: 0.012, color: 0xd9bf93 })), ...waves(0.46, 0.075, { n: 5, amp: 0.028, color: ink.sea2, seed: 3 }).map(g => at(g, 0, 0, 0.026))]); fig(se, 'teen-bomb', 0.215, RED, { on: bomb }); const pole = new Spring(sub(se, -0.105, 0.012, -0.010), { w: 0.013, n: 14, color: 0xf6f0e4 });
    // a bike bell, rain on a tin roof
    const sh = card(1, 4, 0.610, -0.560, { from: 0.25, to: 0.75 }), rain = sub(sh), bike = sub(sh, 0.0, 0, 0.034); paperOn(sh, [sheet(34, 1, (u, v) => { const x = (u - 0.5) * 0.42; return [x, 0.250 + v * 0.062 - x * 0.12, 0.014 + 0.010 * sin(x / 0.028 * 2 * PI)]; }, { color: 0x86adc6, thin: 0.6 }), ...[-0.185, 0.185].map(x => cut(rect(0.016, 0.270 - x * 0.12, x, 0), { z: -0.002, color: 0xd9bf93 })), cut(rect(0.012, 0.30, 0.04, 0.24), { z: -0.022, t: 0.004, color: 0xe9e2d6 }), ...cloud(0.36, { seed: 4 }).map(g => at(cutTint(g, 0xc3d6e6), 0, 0.500, -0.010))]);
    paperOn(sh, Array.from({ length: 13 }, (_, i) => { const x = -0.135 + i * 0.0225, l = 0.165 + 0.035 * sin(i * 2.7); return [cut(rect(0.0030, l, x, 0.470 - l), { t: 0.0012, color: 0x8fc0e4 }), put(cut(poly([[0, 0.020], [0.0065, 0.004], [0.0045, -0.004], [0, -0.0062], [-0.0045, -0.004], [-0.0065, 0.004]]), { t: 0.003, color: 0x6aa9dc }), x, 0.470 - l, 0)]; }), rain); rain.position.set(0, 0.17, -0.016); { const f = fig(sh, 'bicycle', 0.175, YELLOW, { on: bike, sewn: false, z: 0.004 }); f.ready.then(() => f.mesh.material.uniforms.uTint.value.set(0xffd45e)); }
    // a song that ended fifty years ago
    const dn = card(-1, 4, -1.150, -0.025, { from: 0.45, to: 0.95 }), pair = sub(dn); fig(dn, 'dance', 0.430, YELLOW, { on: pair });
    // a fox on page four
    const fx = card(-1, 5, -1.130, 0.420, { from: 0.10, to: 0.70 }), fox = sub(fx); fig(fx, 'fox-jump', 0.205, 0xe9812f, { on: fox }); S.tap(fox, 0.13, () => { fx.hop = 1; st.foxes.find(S.id); }, 0.10, () => fx.rise > 0.7);

    // ---- breath
    let cur = -1, deep = OUT, listen = false, side = 1, close = 0, life = 0, lifeG = 0, sleep = 1, idle = 0.010, rainy = 0, sway = 0, live = false, T0 = 0, pads = 0, view = 0, posed = -1, aired = true, thud = 0; const now = () => (PI - (S.j.th ?? PI)) / 2, cam = VIEW[0].flat(2).slice(), far = () => lerp(0.70, 1.14, clamp01((cam[2] - 2.1) / 0.6));
    const edge = (s, z = 0.40, r = 1.14) => { const e = now(); return S.w(S.j.g, s * cos(e) * r, sin(e) * r, z); }, spots = () => [-1, 1].flatMap(s => [edge(s, 0.6), edge(s, 0.2), edge(s, -0.2), edge(s, 0.7, 0.75), edge(s, 0.3, 0.75), edge(s, 0.7, 0.35)]), pick = () => { side = st.hands.p.x < st.hands.w / 2 ? -1 : 1; };
    const breath = () => lerp(OUT * sleep + idle * sin(T0 * 1.25), deep, br.t);
    const br = S.grab({ sound: 'drag', noise: 0.6, reach: 0.36, wide: 1.5, weight: 0.20, stiff: 9, damp: 5.6, at: () => edge(side), spots, take: () => { pick(); br.drag = [side * 0.72, 0.70, 0.20]; }, drag: [0.72, 0.70, 0.20], rest: (t, v) => listen && t + v * 0.25 > 0.30 ? 1 : 0, lureAt: k => { const e = lerp(OUT, deep, k), r = far(); return S.w(S.j.g, cos(e) * r, sin(e) * r, 0.42); } });
    const shut = S.grab({ sound: 'drag', reach: 0.36, wide: 1.6, weight: 0.20, stiff: 0.42, damp: 1.30, at: () => edge(side), spots, take: () => { pick(); shut.drag = [-side * 0.75, -0.66, 0.42]; }, drag: [-0.75, -0.66, 0.42], rest: (t, v) => t + v * 0.3 > 0.30 ? 1 : 0, lureAt: k => { const e = lerp(OUT, SHUT * 0.8, k), r = far(); return S.w(S.j.g, cos(e) * r, sin(e) * r, 0.42); }, set: t => { close = slowly(t); } });

    // everything there is, laid in its place for the angle the pages have now
    const pose = t => {
      const e = now(), b = clamp01(br.t), low = max(0.04, min(1, tan((PI / 2 - e)) * 0.5)), full = swell(e), left = sink(e);
      if (Math.abs(e - posed) > 1e-5) { posed = e; quilt.set(e, v => (LIE(v) + full * AIR(v)) * left, low, full); heart.position.y = lerp(0.06, 0.13, full) * left; }
      for (const c of crew) { c.g.position.z = c.z0 * low; if (!live) { c.a = lerp(FLAT, lean(e), smooth(c.rise)); c.v = 0; } c.up.rotation.x = PI / 2 + min(FLAT, c.a); const q = smooth(clamp01((c.a - 0.7) / (FLAT - 0.7))), u = smooth(c.rise); c.up.scale.z = lerp(1, lerp(0.055, 0.10, u), q); if (c.figs) for (const f of c.figs) f.scale.z = lerp(0.07, 1, u) * lerp(1, 0.4, q); }      // pressed flat under their own felt, until it is their turn
      // what they do with a breath: up with the air, and back into the hands
      const on = c => smooth(clamp01((c.rise - 0.55) / 0.45)), B = smooth(clamp01(b * 1.12)), hop = q => q.hop * Math.abs(sin(q.hop * 9.5));
      for (const a of arms) { a.g.rotation.z = a.s * lerp(0.10, -1.02, B * on(mu)); a.g.position.y = 0.017 + 0.137 * B * on(mu); }
      for (const [T, h, w] of [[T1, 0.190, 1.3], [T3, 0.175, 1.5]]) { const u = on(T.c); T.kid.position.y = T.top + (h * B + 0.075 * hop(T.c)) * u; T.kid.rotation.z = 0.09 * sin(t * w + T.c.side) * u * B; T.strip.set(max(0.03, T.kid.position.y - T.from + 0.045)); }
      { const u = smooth(clamp01((mid.rise - 0.6) / 0.4)), y = 0.300 + 0.245 * smooth(clamp01(mid.rise * 1.2)) + (0.180 * B + 0.075 * hop(mid)) * u; const thin = max(0.04, min(1, (PI / 2 - e) / 0.75)); for (const k of kids) { k.position.y = y; k.position.z = -0.034 * thin; } for (const h of [hold.L, hold.R]) { h.position.z = -0.046 * thin; h.scale.z = thin; } mstrip.set(max(0.03, y - 0.330 + 0.045)); }
      bomb.position.y = 0.120 + (0.150 * B + 0.075 * hop(se)) * on(se); bomb.rotation.z = 0.5 * (1 - B) + 0.10 * sin(t * 1.1); pole.set(bomb.position.y + 0.036); fox.position.y = (0.030 * B + 0.09 * hop(fx)) * on(fx); fox.rotation.z = 0.07 * sin(t * 1.7) * on(fx); pair.rotation.z = (0.018 + 0.045 * sway) * sin(t * 1.9) * on(dn); bike.rotation.z = 0.10 * sin(sh.hop * 26) * sh.hop; rain.position.y = 0.17 * (1 - rainy) + 0.004 * sin(t * 9) * rainy;
    };
    S.every.push((dt, t) => {
      T0 = t; if (dt > 0) { life += (lifeG - life) * min(1, dt * 0.8); for (const c of crew) c.hop = max(0, c.hop - dt * 0.9); mid.hop = max(0, mid.hop - dt * 0.9); const to = VIEW[view].flat(2); for (let i = 0; i < cam.length; i++) cam[i] += (to[i] - cam[i]) * min(1, dt * 0.85); }
      // one hears it as soon as it moves
      if (br.t < 0.03) aired = false; else if (listen && live && dt > 0 && !aired && br.t > 0.07) { aired = true; st.sfx('breathin', AIRY); }
      if (live && dt > 0) st.book.squeeze(close > 0 ? lerp(OUT, SHUT, close) : max(0, breath()));
      const e = now(), b = clamp01(br.t), got = c => smooth(clamp01((b - c.from) / (c.to - c.from)));
      if (cur >= 0 && dt > 0) { for (const c of crew) { const r = c.ns.includes(cur) ? got(c) : 0; c.rise = c.keep ? max(c.rise, r) : max(r, c.rise - dt * 0.75); } const r = cur === 7 ? got({ from: 0.10, to: 0.95 }) : 0, was = mid.rise; mid.rise = mid.keep ? max(mid.rise, r) : max(r, mid.rise - dt * 0.55); if (was !== mid.rise && S.j.th !== undefined) ms.pose(ms.k ?? { th: S.j.th }); }
      if (live && dt > 0) for (const c of crew) { const to = lerp(FLAT, lean(e), smooth(c.rise)); if (e > 0.5) { c.a = to; c.v = 0; } else { const d = min(dt, 0.033); c.v += ((to - c.a) * 85 - c.v * 12.5) * d; c.a += c.v * d; if (c.a > FLAT) { c.a = FLAT; c.v = 0; } } }
      pose(t);
      const B = clamp01(1 - e / OUT), w = clamp01(life * (0.42 + 0.58 * smooth(B))); S.own = mixLight(lightFor(22, ASLEEP), lightFor(22, AWAKE), w);
      // the light is under the quilt, where the breath is
      const air = smooth(clamp01(b)) * (live ? 1 : 0.4); let f = (0.16 + 0.10 * life) + (0.42 + 0.58 * life) * air;
      if (close > 0) { const d = 1 - 0.86 * smooth(clamp01((close - 0.06) / 0.30)); for (const q of ['sun', 'sky', 'room']) S.own[q] = S.own[q].clone().multiplyScalar(d); S.own.lamp *= d; st.gfx.look.lid = smooth(clamp01((close - 0.405) / 0.42)); const h = smooth(clamp01((close - 0.20) / 0.14)), p = t * 0.95 % 1, beat = 0.80 + 0.50 * max(exp(-(((p - 0.12) / 0.075) ** 2)), 0.65 * exp(-(((p - 0.37) / 0.09) ** 2))); const n = Math.floor(t * 0.95 - 0.085), loud = h * (1 - smooth(clamp01((close - 0.42) / 0.20))); if (n !== thud) { thud = n; if (live && loud > 0.15) st.sfx('heart', { vol: 0.7 * loud, rate: 0.68, long: 0.40, wet: 0.25 }); } f = lerp(f * lerp(1, 0.6, d), 1.18 * beat, h) * (1 - smooth(clamp01((close - 0.42) / 0.20))); st.inkDark = close > 0.20 ? true : null; }
      cm.uniforms.uGlowIn.value.setRGB(0.92 * f, 0.62 * f, 0.36 * f); inner.k = 1; inner.col[0] = 1.05 * f; inner.col[1] = 0.50 * f; inner.col[2] = 0.21 * f;
      if (pads && live) st.score?.breath?.(min(8, pads - 1), smooth(B) * (1 - close)); st.words.air(live && close === 0 ? smooth(clamp01(b)) : 0);
    }); S.press.push({ press: () => { posed = -1; pose(T0); } });

    // the eyes breathe along: a little back and up with every breath in
    const eye = goal => {
      const b = smooth(clamp01(br.t)), q = smooth(clamp01(close * 2.4)), v = (i, d = 0) => cam[i] + d * b;
      goal[0] = lerp(v(0), 0, q); goal[1] = lerp(v(1, 0.03), 0.44, q); goal[2] = lerp(v(2, 0.10), 1.62, q); goal[3] = lerp(v(3), 0, q); goal[4] = lerp(v(4, 0.02), 0.30, q); goal[5] = lerp(v(5), 0.12, q); goal[6] = lerp(v(6), 38, q); goal[7] = lerp(0.014, 0.012, q); goal[8] = lerp(v(7), 0, q); goal[9] = lerp(v(8), 0.32, q); goal[10] = lerp(v(9), 0.14, q);
    };
    const settle = (n = 60) => { for (let i = 0; i < n; i++) S.every.forEach(f => f(0.03, T0)); }, jump = () => { VIEW[view].flat(2).forEach((x, i) => { cam[i] = x; }); };
    return {
      br, shut, crew, mid, quilt, eye, dear, breathe: (n, t = 1) => { cur = n; view = n; live = true; sleep = 1; deep = IN[min(n, 8)]; lifeG = life = clamp01((n + 1) / 9); rainy = sway = 1; da.keep = n > 5; mid.keep = n > 6; if (n > 5) da.rise = 1; if (n > 7) mid.rise = 1; if (n > 5) fx.rise = 1; fx.keep = n > 4; br.t = t; st.book.squeeze(lerp(OUT, deep, t)); settle(); jump(); }, sleepy: () => { live = true; sleep = 1; view = 0; st.book.squeeze(OUT); settle(); jump(); }, shutTo: k => { live = true; sleep = 1; view = 9; lifeG = life = 1; shut.move(k); st.book.squeeze(lerp(OUT, SHUT, close)); settle(); jump(); }, wide: () => { const g = new Array(11).fill(0); eye(g); return { p: g.slice(0, 3), t: g.slice(3, 6), fov: g[6], ap: g[7], f: g.slice(8) }; },
      states: { all: () => { for (const c of crew) c.rise = 1; } },
      async play(st) {
        const say = (id, o) => st.say(id, o), box = (m, v = 0.5) => { for (const x of [].concat(m)) st.score?.box?.(x, v, { wet: 0.7 }); }; st.voice.ready('p14.*', 'back.*'); for (const id of ['p2.kid', 'p10.kid', 'p12.gk']) st.voice.ready(id);
        // it falls asleep: the pages come up, and there you both are
        sleep = 0; live = true; st.eyes.follow = eye; st.eyes.time = 1.5; await st.wait(0.8); st.sfx('breathout', AIRY); await st.tween(3.6, k => { sleep = k; }); await st.wait(1.8);
        const settleOut = async (slow = 1) => { listen = false; await st.until(() => !br.held, { auto: () => {} }); br.on = false; br.stiff = 2.4 / slow; br.damp = 3.0 / slow; br.goal = 0; st.sfx('breathout', AIRY); await st.until(() => br.t < 0.10); };
        const breathe = async (n, cue, { from = 1, on, rest = 0.7, eyes = n } = {}) => {
          cur = n; deep = IN[n]; view = eyes; st.words.clear(); const a = say(cue, { lines: [0, from] }); br.stiff = 7; br.damp = 5.0; listen = true; br.on = true; idle = n ? 0.012 : 0.030;
          await st.until(() => br.t > 0.42, { hint: br, auto: () => { br.goal = 1; }, after: 0.8 }); if (!br.held) br.goal = 1; idle = 0.010; lifeG = (n + 1) / 9; pads = n + 1; await a; if (st.voice.cues[cue].lines.length > from) await say(cue, { lines: [from, 9], on }); await st.wait(rest);
        };
        await breathe(0, 'p14.in1', { rest: 0.9 }); st.words.clear(); { const o = say('p14.out1'); await st.wait(0.4); await settleOut(); await o; } await st.wait(0.5);
        await breathe(1, 'p14.in2'); await settleOut(); await st.wait(0.4);
        await breathe(2, 'p14.in3', { rest: 1.3 }); await settleOut(); await st.wait(0.4);
        await breathe(3, 'p14.in4', { on: { world: () => { da.hop = 1; } }, rest: 1.0 }); await settleOut(); await st.wait(0.4);
        await breathe(4, 'p14.in5', { rest: 0.9, on: { salt: () => { se.hop = 1; st.sfx('splash', { vol: 0.6 }); }, bike: () => { sh.hop = 1; st.sfx('bell'); }, rain: () => { st.tween(1.2, k => { rainy = k; }); st.rain?.(0.6); }, song: () => { st.rain?.(0.15); sway = 0; st.tween(2.5, k => { sway = k; }); [[69, 0], [71, 0.42], [74, 0.84], [73, 1.68], [71, 2.10], [69, 2.52], [66, 3.36]].forEach(([m, w]) => st.wait(w).then(() => box([m], 0.38))); } } }); await settleOut(); st.rain?.(0); await st.wait(0.4);
        fx.keep = true; await breathe(5, 'p14.in6', { on: { fox: () => { fx.hop = 1; st.sfx('fox', { vol: 0.7 }); } }, rest: 1.2 }); await settleOut(); await st.wait(0.4);
        // three times one more. They stay up, and the children go up with every breath and come back with it
        da.keep = true; await breathe(6, 'p14.in7', { on: { one: () => { da.hop = 1; box([69, 57]); } }, rest: 1.0 }); await settleOut(1.2); await st.wait(0.5);
        mid.keep = true; await breathe(7, 'p14.in8', { on: { one: () => { mid.hop = 1; box([71, 55]); } }, rest: 1.0 }); await settleOut(1.4); await st.wait(0.8);
        kg.keep = true; await breathe(8, 'p14.in9', { rest: 1.4 }); box([74, 50, 66], 0.55); await st.wait(0.8); st.words.clear(); await st.wait(0.6);
        // each of them says it, one after the other. Then it is quiet
        for (const [id, c] of [['p2.kid', da], ['p10.kid', mid], ['p12.gk', kg]]) { c.hop = 1; await say(id, { quiet: true, vol: 0.62 }); await st.wait(0.35); } await st.wait(2.2);
        { const o = say('p14.out'); await st.wait(0.6); await settleOut(2); await o; } st.words.clear(); cur = 9; view = 9; await st.wait(0.8);
        for (const c of [kg, mid, da, fx]) { c.keep = false; st.sfx('settle', { vol: 0.25 }); await st.wait(0.55); } await st.wait(1.0);
        // as many more as you like. Nobody says a word
        for (let i = 0; ; i++) { cur = [5, 2, 3, 4][i % 4]; br.stiff = 7; br.damp = 5.0; listen = true; br.on = true; const t0 = st.t; await st.until(() => st.t - t0 > 6 || br.t > 0.42); if (br.t <= 0.42) break; if (!br.held) br.goal = 1; view = 8; await st.wait(2.2); await settleOut(1.4); view = 9; }
        br.on = false; listen = false; view = 9; await st.until(() => !br.held && br.t < 0.06);
        // and close it
        const c0 = say('p14.close', { lines: [0, 1] }); shut.on = true; await c0; await st.until(() => shut.t > 0.30, { hint: shut, auto: () => { shut.goal = 1; }, after: 0.8 }); if (!shut.held) shut.goal = 1; idle = 0; st.sfx('breathout', AIRY); await st.wait(0.5); st.words.clear();
        // the two of you turn to each other. It is quiet, and something under the quilt goes on beating
        const half = { hint: shut, auto: () => {} }; await st.until(() => shut.t > 0.55, half); for (const [k, n] of [69, 71, 74].entries()) { await st.wait(k ? 0.72 : 0.35); box([n, n + 12], 0.42); } await st.until(() => shut.t > 0.935, half); const c1 = say('p14.close', { lines: [1, 5] }); await st.until(() => shut.t > 0.97, half); shut.on = false; st.hands.drop(); shut.goal = null; shut.move(1); st.sfx('shut', { vol: 0.5 }); pads = 0; st.score?.breath?.(null); await c1; await st.wait(1.2); st.words.clear(); await st.wait(1.6);
        live = false; st.eyes.follow = null; st.book.squeeze(0); close = 0; st.inkDark = null;
      },
    };
  },
};
// the same cut paper in another colour
function cutTint(g, color) { const c = new THREE.Color(color), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); return g; }
