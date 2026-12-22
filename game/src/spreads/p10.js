// Page 10. The kitchen, and it is your turn to know. The same red tab, but it has a round end now. The wind takes the
// book back to the one place nobody ever looks. Then you lift them, slowly, and hold them there for as long as you like.
// When the tab goes in for the last time, all that is left of it is a full stop.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, star, ink, piece, reseed, rr } from '../paper/sheet.js';
import { stroke, curve, chair, thing, at, lerp } from '../paper/kit.js';
import { Arms, Spring } from '../paper/lift.js';
import { outline } from '../paper/figure.js';
import { kitchen, KA } from './kitchen.js';
import { between, clamp01, smooth } from '../core/light.js';
import { nr } from '../play/pages.js';
const { sin, cos, PI, max, min, abs } = Math;

const EVE = { az: -108, el: 27, leaf: 0.10, size: 0.022, bloom: 0.06, vig: 0.44, sat: 1.06, sun: [1.72, 1.13, 0.58], sky: [0.23, 0.24, 0.31], room: [0.50, 0.37, 0.28], expo: 1.0 };
const RAIN = { ...EVE, el: 30, leaf: 0.5, sun: [0.62, 0.58, 0.54], sky: [0.25, 0.28, 0.35], room: [0.28, 0.27, 0.29], expo: 0.98, sat: 0.94 };
const GOLD = { ...EVE, el: 19, leaf: 0.02, sun: [2.12, 1.22, 0.50], sky: [0.25, 0.23, 0.28], room: [0.62, 0.40, 0.25], bloom: 0.09, expo: 1.0 };
// inside the fold: a little light from the reader's side, and nothing else
const FOLD = { az: 168, el: 34, leaf: 0.0, size: 0.03, bloom: 0.09, vig: 0.62, sat: 1.04, sun: [1.70, 1.16, 0.64], sky: [0.16, 0.16, 0.20], room: [0.16, 0.12, 0.10], expo: 1.06 };
const T0 = 0.24, T1 = 0.44, TX = 0.082, DAD = nr('p2');       // the page your father lifted you on

export const p10 = {
  hour: 17, light: EVE, shot: { p: [0.0, 0.86, 2.66], t: [0.0, 0.445, 0.02], fov: 36.5, ap: 0.013 },
  build(S) {
    const st = S.st, K = kitchen(S, { year: 4, tissue: 0xffd9a6, floor: false, lampLit: 0.42 }); reseed(410); K.lamp.scale.y = 0.62;
    // and there he is again, at the same window. Only his shadow, on the paper
    const shade = new THREE.Group(); S.put(K.v.left, shade, { x: K.wx + 0.102, y: K.wy - 0.045, z: -0.0275 }); S.ready.push(outline('fox-jump', 0.185, { step: 2 }).then(p => shade.add(piece([cut(poly(p), { color: 0xb87a3c, thin: 2.0, t: 0.0015 })], { noShadow: true }))).catch(() => {})); S.hide(null, null, { fox: shade, h: 0.185, r: 0.1, hop: 0.05 });
    for (const p of [S.R.g, S.L.g]) { const d = p === S.R.g ? 1 : -1, sq = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { if ((i + j) % 2 === (d > 0 ? 0 : 1)) continue; const x = d * (0.062 + i * 0.124), Z = -0.02 + j * 0.0865, edge = -0.09 + abs(x) * cos(KA * PI / 180) / sin(KA * PI / 180) + 0.075; if (Z < edge) continue; sq.push(rect(0.119, 0.082, x, -Z - 0.041, 0.003)); } if (sq.length) S.put(p, cut(sq, { color: 0xe9e2d4, t: 0.003, z: 0.003, seg: 2 })); }
    // ---- a house with somebody in it who is nine: drawings, a school bag on the door, and how tall they were, and when
    const draw = (x, y, a, geos) => [cut(rect(0.092, 0.112, 0, -0.056, 0.003), { t: 0.003 }), ...geos, cut(circ(0.006, 0, 0.046), { color: ink.gold, z: 0.006 })].map(g => put(g, x, y, 0.010, a)), kid = (x, y, c) => [cut(circ(0.009, x, y + 0.040), { z: 0.004, color: c, t: 0.002 }), cut(stroke([[x, y + 0.030], [x, y + 0.010], [x - 0.010, y - 0.006]], 0.0045), { z: 0.004, color: c, t: 0.002 }), cut(stroke([[x, y + 0.010], [x + 0.010, y - 0.006]], 0.0045), { z: 0.004, color: c, t: 0.002 }), cut(stroke([[x - 0.014, y + 0.038], [x, y + 0.022], [x + 0.014, y + 0.038]], 0.0045), { z: 0.004, color: c, t: 0.002 })];
    S.put(K.v.left, [...draw(-0.27, 0.50, 0.06, [...kid(-0.016, -0.012, ink.orange), ...kid(0.018, -0.012, ink.red)]), ...draw(-0.145, 0.535, -0.08, [cut(circ(0.018, 0.016, 0.018), { color: ink.yellow, z: 0.004, t: 0.002 }), cut(poly([[-0.034, -0.036], [0.010, -0.036], [0.010, -0.006], [-0.012, 0.014], [-0.034, -0.006]]), { color: ink.red, z: 0.004, t: 0.002 })]), ...draw(-0.20, 0.375, 0.03, [cut(star(0.028, 0.013, 5, 0, 0.0), { color: ink.orange, z: 0.004, t: 0.002 })])]);
    const bag = [cut(blob([[-0.056, 0], [0.056, 0], [0.060, 0.07], [0.050, 0.125], [-0.050, 0.125], [-0.060, 0.07]]), { color: ink.orange, t: 0.026 }), cut(poly([[-0.050, 0.060], [0.050, 0.060], [0.050, 0.122], [-0.050, 0.122]]), { color: 0xd8661a, z: 0.018, t: 0.006 }), cut(rect(0.018, 0.024, 0, 0.048, 0.003), { color: ink.gold, z: 0.023, t: 0.004 }), cut(stroke(curve([[-0.030, 0.12], [-0.012, 0.175], [0.012, 0.175], [0.030, 0.12]]), 0.008), { color: 0xd8661a, z: -0.002 })];
    S.put(K.v.right, bag.map(g => at(g, 0.352, 0.128, 0.050))); S.put(K.v.right, [0.24, 0.285, 0.325, 0.37, 0.405, 0.445].map((y, i) => cut(rect(0.030, 0.0045, 0.088, y), { z: 0.016, t: 0.002, color: i === 5 ? ink.orange : 0xb9a98f })));
    const C = S.card(1, { z: 0.05, a: KA }); S.put(C, S.person('cat', 0.19, { tint: ink.white }), { x: 0.60 }); const T = S.card(-1, { z: 0.14, a: KA }), tx = -0.74; S.put(T, [cut(rect(0.42, 0.022, tx, 0.225, 0.01), { t: 0.016, z: 0.02 }), ...[-0.17, 0.17].map(x => cut(rect(0.030, 0.225, tx + x, 0), { z: 0.014, t: 0.012 })), at(thing('bowl', 0.85), tx, 0.246, 0.03), ...[[-0.03, 0.040, 0.030], [0.035, 0.038, 0.030], [0.002, 0.066, 0.031]].map(([x, y, r], i) => cut(circ(r, tx + x, 0.246 + y + 0.035), { z: 0.022, color: i === 1 ? ink.orange : ink.white })), at(thing('mug', 0.6), tx + 0.14, 0.246, 0.03)]); S.put(T, chair(0.36).map(g => at(g, tx + 0.29, 0, -0.01)));
    // ---- somebody long, mostly elbows
    const Z0 = 0.02, Z1 = 0.345, HK = 0.62, kv = S.v({ z: Z0, a: KA }), kb = S.bent(kv, { y: 0, z: 0 }), laugh = []; for (const s of [-1, 1]) { const f = S.person('kid2-nine', HK, { half: s, tint: ink.orange, deep: 0.9 }); (s < 0 ? kb.L : kb.R).add(f); kb.parts.push(f); laugh.push(f); }
    const av = S.v({ z: 0.465, a: KA }), arms = new Arms(S, av, { h: 0.60 }), sb = S.bent(kv, { y: 0, z: -0.012 }), spring = new Spring(sb);
    // ---- the tab with the round end
    const tab = S.stop(1, { x: TX, y: -0.47, len: 0.30, r: 0.066, t: T0, min: T0, max: T1, drag: [0, 1, 0.46], reach: 0.22, weight: 0.08, stiff: 60, damp: 11, rest: 'stay' }), g = tab.grab;
    const face = new THREE.Group(); face.position.set(0.12, 0.85, 1.05); S.j.g.add(face); const fill = S.glow(face, [0.42, 0.35, 0.29], 1.5);
    let sink = 0, put_ = 0, slip = 0, vy = 0, last = T0, gold = 0, grey = 0, sway = 0, lampA = 0, lampV = 0; const now = { run: 0, up: 0 };
    const place = (dt, t) => {
      const q = g.t; now.run = put_ ? clamp01(q / T1) : clamp01((q - T0) / (T1 - T0)); now.up = clamp01((q - T1) / (1 - T1)); vy += ((q - last) / max(dt, 1e-3) - vy) * min(1, dt * 8); last = q;
      const r = smooth(now.run), u = now.up, hop = abs(sin(now.run * 15)) * 0.030 * sin(PI * now.run), rise = 0.47 * smooth(u) * (0.35 + 0.65 * u) / 1; kv.z = lerp(Z0, Z1, r); if (kv.k) kv.pose(kv.k);
      sway += ((u > 0.05 ? 0.05 * sin(t * 1.7) + 0.02 * sin(t * 3.9) : 0) - sway) * min(1, dt * 4); const open = S.open > 0.995; kb.position.y = hop + rise + 0.004 * sin(t * 2.0) * (1 - u); kb.rotation.z = open ? sway + 0.10 * sin(now.run * 15 + 0.6) * sin(PI * now.run) : 0; spring.set(max(0.02, rise + 0.22)); const got = smooth(clamp01((now.run - 0.72) / 0.28));
      arms.set(lerp(0.285, 0.130, got), lerp(0.30, 0.325, got) + rise + 0.006 * sin(t * 1.3) - 0.62 * sink, lerp(0.62, 0.36, got) + 0.012 * sin(t * 1.4)); for (const a of arms.both) a.g.visible = sink < 0.99;
      lampV += (-lampA * 16 - lampV * 0.9) * dt; lampA += lampV * dt; K.lamp.rotation.z = open ? lampA : 0;
    };
    S.every.push((dt, t) => {
      if (slip > 0 && !g.held && !push.held && g.goal === null) g.move(max(T1, g.t - dt * slip * (0.55 + 0.9 * (1 - now.up)))); place(dt, t); st.score?.mix('p10lift', { vol: 0.22 + 0.78 * now.up, cut: 520 * 2 ** (5.2 * now.up) }, 0.15); const L = between(EVE, GOLD, smooth(gold)); S.own = grey > 0 ? between(L, RAIN, smooth(grey)) : L; fill.k = 0.75 + 0.25 * gold - 0.3 * grey;
    }); place(0.001, 0);
    // ---- your eyes go up with them
    const LOW = [0.0, 1.08, 2.50, 0.0, 0.332, 0.14, 42], TOP = [0.0, 0.56, 1.50, 0.0, 0.88, 0.16, 46], pov = goal => { const k = smooth(now.up); for (let i = 0; i < 7; i++) goal[i] = lerp(LOW[i], TOP[i], k); goal[7] = 0.016; goal[8] = 0; goal[9] = lerp(0.45, 0.95, k); goal[10] = 0.32; };
    const hv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], spots = () => [S.w(arms.both[0].g, 0, -0.05, 0.05), S.w(arms.both[1].g, 0, -0.05, 0.05), S.w(kb, 0, HK * 0.55, 0.06)]; void hv;
    const push = S.grab({ min: 0, max: 1, t: 0, rest: 'stay', reach: 0.24, wide: 1.2, weight: 0.20, stiff: 60, damp: 13, drag: [0, -1, 0.40], at: () => spots()[2], spots, set: t => { g.move(lerp(T1, 1, t)); } }), sync = () => { if (!push.held) push.t = clamp01((g.t - T1) / (1 - T1)); }; S.every.push(sync);
    const held = () => g.held || push.held;
    const wind = k => { lampV += k; };
    return {
      tab, kb, stand: (q, o = {}) => { put_ = o.put ?? 0; gold = o.gold ?? 0; grey = o.grey ?? 0; sink = o.sink ?? 0; g.min = 0; g.max = 1; g.move(q); }, states: { up: () => { g.min = 0; g.max = 1; g.move(1); }, stop: () => { put_ = 1; g.min = 0; g.max = 1; g.move(0); } }, async play(st) {
        const e = st.eyes, b = st.book, home = S.i; st.voice.ready('p10.*'); st.shot(p10.shot, 2.6); await st.wait(1.4); const s0 = st.say('p10.intro', { lines: [0, 1] }); g.on = true; st.wait(1.4).then(() => st.shot({ p: LOW.slice(0, 3), t: LOW.slice(3, 6), fov: LOW[6], ap: 0.016, f: [0, 0.45, 0.25] }, 5)); await s0;
        // open your arms, and they come
        const s1 = st.say('p10.intro', { lines: [1, 3] }); await st.until(() => g.t > T1 - 0.012, { hint: g, auto: () => { g.goal = T1; } }); g.on = false; g.goal = null; st.hands.drop(); st.sfx('catch'); e.shake = 0.35; st.life(DAD, S.i - 1, 0.5); await s1; await st.say('p10.intro', { lines: [3, 6] }); await st.wait(0.6); st.words.clear();
        // your back knows
        st.sfx('gust', { vol: 0.35 }); st.score?.mix('p10', { cut: 1300, vol: 0.7 }, 1.4); st.tween(5, p => { grey = p; }); wind(0.5); await st.say('p10.knees', { lines: [0, 2] }); wind(0.9); await st.wait(0.4); await st.say('p10.knees', { lines: [2, 3] }); await st.wait(0.9); st.words.clear();
        // the wind takes the pages back
        st.sfx('gust', { vol: 1 }); st.score?.drop('p10', 1.4); wind(3); await st.tween(0.9, p => b.squeeze(0.05 * sin(p * PI) * abs(sin(p * 9)))); b.squeeze(0); const s2 = st.say('p10.fold', { lines: [0, 3] }); const over = st.over = { own: FOLD, k: 0 };
        st.shot({ p: [-0.35, 1.7, 3.0], t: [-0.05, 0.25, 0.1], fov: 36, ap: 0.006 }, 1.6); await st.fly(DAD + 0.47, 3.0, 6, x => smooth(x)); st.score?.bed('p2', { vol: 0.34, cut: 1000, rate: 0.965, fade: 4 }); st.shot({ p: [-0.25, 0.28, 1.50], t: [-0.145, 0.176, 0.702], fov: 35, ap: 0.014, roll: -0.92, f: [-0.10, 0.14, 0.73] }, 3.2); st.tween(2.6, p => { over.k = p; }); await s2; await st.wait(0.7);
        const br = st.tween(7.4, p => { b.set(DAD + 0.47 + 0.012 * sin(p * 9)); }); await st.say('p10.fold', { lines: [3, 4] }); await st.wait(0.6); await br;
        // and it falls shut on them. There is no sound at all
        const s3 = st.say('p10.fold', { lines: [4, 5] }); st.score?.mix('p2', { cut: 170, vol: 0.10 }, 1.0); await st.fly(DAD + 0.985, 3.4, 1, x => x * x * (1.6 - 0.6 * x)); st.score?.drop('p2', 0.25); st.foley?.hush?.(0.12); await s3; st.words.clear(); await st.wait(1.0);
        st.tween(1.4, p => { over.k = 1 - p; }).then(() => { st.over = null; }); st.shot({ p: [-0.1, 1.5, 3.0], t: [0, 0.25, 0.05], fov: 36, ap: 0.006 }, 1.8); await st.fly(home, 2.8, 6, x => smooth(x)); st.only(home - 1, home, home + 1); st.sfx('settle', { vol: 1 }); st.foley?.breeze?.({ leaves: 0.4, wind: 0.6, rain: 0.35 }, 1.5); st.shot({ p: LOW.slice(0, 3), t: LOW.slice(3, 6), fov: LOW[6], ap: 0.016, f: [0, 0.45, 0.25] }, 2.6); await st.wait(0.35); await st.say('p10.fold', { lines: [5, 6] }); await st.wait(0.3); st.tween(6, p => { grey = 1 - p; }); st.foley?.breeze?.({ leaves: 0.8, rain: 0 }, 3); await st.say('p10.fold', { lines: [6, 8] }); await st.wait(0.8); st.words.clear();
        // so you lift them slowly
        g.min = T1; g.max = 1; g.weight = 0.34; g.damp = 14; g.on = push.on = true; e.follow = pov; e.time = 0.8; st.score?.bed('p10lift', { vol: 0.22, cut: 520, fade: 3 }); const h = x => lerp(T1, 1, x), lift = x => st.until(() => g.t > h(x), { hint: push, auto: () => st.lead(g, h(x + 0.02), 3.2) }); st.tween(9, p => { gold = p; });
        const s4 = st.say('p10.lift', { lines: [0, 2] }); await lift(0.30); st.sfx('rise', { vol: 0.5 }); await s4; const s5 = st.say('p10.lift', { lines: [2, 3] }); await lift(0.96); await s5; g.min = T1; await st.say('p10.lift', { lines: [3, 4] }); await st.wait(0.4); st.words.clear(); slip = 0.012;
        await st.say('p10.lift', { lines: [4, 7] }); await st.say('p10.lift', { lines: [7, 8] }); await st.say('p10.hold1'); slip = 0.075;
        // as long as your arms will let you. Nobody is counting
        for (let n = 1; ; n++) {
          let low = 1; await st.until(() => { low = min(low, now.up); return low < 0.05 || (low < 0.88 && now.up > min(0.97, low + 0.09)); }, { auto: () => n < 3 ? st.wait(1.6).then(() => st.lead(g, 1, 1.4)) : null }); if (now.up < 0.05) break; st.sfx('strain', { vol: 0.5 }); if (n === 1) st.say('p10.hold2'); if (n === 2) st.say('p10.hold3'); slip = min(0.13, slip + 0.012); await st.until(() => now.up > 0.93 || (!held() && now.up < 0.6), { auto: () => {} });
        }
        slip = 0; push.on = false; g.goal = null; st.hands.drop(); st.words.clear(); st.score?.drop('p10lift', 3); st.sfx('settle', { vol: 0.4 }); await st.wait(0.5); await st.say('p10.down', { lines: [0, 1] }); put_ = 1; g.min = 0; g.max = T1; g.weight = 0.10; e.follow = null; st.shot({ p: [0.10, 0.95, 2.28], t: [0.12, 0.392, 0.10], fov: 42, ap: 0.014 }, 3.0);
        g.lureTo = 0; await st.until(() => g.t < 0.012, { hint: g, auto: () => st.lead(g, 0, 2.6) }); g.on = false; g.move(0); g.lock = true; st.hands.drop(); st.sfx('switch', { vol: 0.6 }); await st.say('p10.down', { lines: [1, 2] }); await st.wait(0.4);
        st.tween(2.4, p => { sink = p; }); st.shot({ p: [TX - 0.01, 0.95, 1.12], t: [TX, 0.0, 0.545], fov: 26, ap: 0.02 }, 2.6); await st.wait(1.9); await st.say('p10.stop'); await st.wait(1.6); st.words.clear(); st.shot({ p: [0.0, 0.62, 1.95], t: [0.0, 0.40, 0.0], fov: 37, ap: 0.016, f: [0, 0.4, 0] }, 2.6); await st.wait(1.9); await st.say('p10.kid', { quiet: true }); await st.wait(3.0);
      },
    };
  },
};
void [piece, rr];
