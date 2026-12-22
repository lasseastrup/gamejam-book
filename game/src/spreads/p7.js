// Page 7. The night. The book itself does the pushing: three times you help it close, further every time, until it is
// shut and dark. Then somebody switches on the light inside the paper, and you open it.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, ring, hole, ink, piece, reseed, rr } from '../paper/sheet.js';
import { sheet, skyline, stroke, lerp, at } from '../paper/kit.js';
import { paper } from '../core/material.js';
import { between, clamp01, smooth } from '../core/light.js';
import { Fan } from '../paper/beam.js';
const { sin, cos, PI, max, min, abs, tan, acos, sign } = Math, A = 62;

const NIGHT = { az: -34, el: 50, leaf: 0, sun: [0.19, 0.180, 0.345], sky: [0.062, 0.060, 0.118], room: [0.012, 0.016, 0.032], lamp: 0, lampAt: [0.05, 1.35, 0.75], lampAim: [0, 0.1, 0], lampCol: [1.5, 0.86, 0.38], expo: 1.35, bloom: 0.10, vig: 0.62, sat: 1.05, size: 0.05 };
const DARK = { ...NIGHT, sun: [0.004, 0.006, 0.012], sky: [0.004, 0.005, 0.010], room: [0.0015, 0.002, 0.004] };
const BORN = { ...DARK, lamp: 0.85, sky: [0.050, 0.040, 0.034], room: [0.012, 0.010, 0.010], expo: 1.22, bloom: 0.12 };
const DAWN = { ...BORN, az: -72, el: 16, sun: [1.10, 0.62, 0.36], sky: [0.26, 0.24, 0.29], room: [0.21, 0.17, 0.20], lamp: 0.30, expo: 1.12, bloom: 0.07, vig: 0.45, leaf: 0.3 };
const FIRST = { p: [0.06, 0.92, 2.55], t: [0.0, 0.52, 0.10], f: [0, 0.48, 0.2], fov: 34, ap: 0.018 };

export const p7 = {
  hour: 27.5, light: NIGHT, shot: FIRST,
  build(S) {
    const st = S.st, vs = [], V = (z, g, o) => { const v = S.v({ z, a: A }, g, o); vs.push(v); return v; }; reseed(77); S.own = NIGHT;
    // ---- a paper city in the middle of the night, and a moon that is a clock
    const stars = Array.from({ length: 70 }, () => circ(rr(0.002, 0.0055), rr(-0.96, 0.96), rr(0.36, 0.80))), sky = poly([[-1.0, 0], [1.0, 0], [1.0, 0.84], [0.88, 1.02], [0.6, 0.98], [0.3, 0.84], [0, 0.735], [-0.3, 0.84], [-0.6, 0.98], [-0.88, 1.02], [-1.0, 0.84]]); sky.holes = stars.map(hole);
    const v0 = V(-0.24, [cut(sky, { color: ink.night, back: ink.night, thin: 0.35 })]), moonM = paper({ thin: 0.5 }), MX = -0.60, MY = 0.72, mr = 0.135; moonM.uniforms.uGlowIn.value.setRGB(0.42, 0.44, 0.52);
    S.put(v0.left, [cut(circ(mr, MX, MY), { color: ink.white, t: 0.008, z: 0.014, seg: 24 }), cut(ring(mr, 0.007, MX, MY), { z: 0.021 }), ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return put(cut(rect(i % 3 ? 0.004 : 0.007, i % 3 ? 0.012 : 0.02, 0, mr * 0.70), { color: ink.char, t: 0.003 }), MX, MY, 0.020, a); })], { mat: moonM });
    const hand = (l, w, z) => { const g = new THREE.Group(); g.position.set(MX, MY, z); S.put(v0.left, g); g.add(piece(cut(poly([[-w, -0.018], [w, -0.018], [w * 0.5, l], [-w * 0.5, l]]), { color: ink.char, t: 0.004 }))); return g; }, h1 = hand(mr * 0.52, 0.0055, 0.024), h2 = hand(mr * 0.80, 0.004, 0.029); h1.rotation.z = -2.12; h2.rotation.z = -0.62; S.put(v0.left, cut(circ(0.008, MX, MY), { color: ink.char, z: 0.034 }));
    const wins = []; [[-0.15, 0.50, 11, 0.42, 2], [-0.045, 0.36, 12, 0.50, 5], [0.05, 0.225, 13, 0.36, 9]].forEach(([z, h, n, lit, seed], i) => { const { geos, glow } = skyline(1.98 - i * 0.04, h, { seed, n, lit, win: 0.018 + i * 0.002 }), v = V(z, geos), m = paper({ thin: 1.4 }); m.uniforms.uGlowIn.value.setRGB(1.5, 0.92, 0.34); const g2 = glow.filter((_, k) => k % 2), g1 = glow.filter((_, k) => !(k % 2)), m2 = paper({ thin: 1.4 }); if (g1.length) S.across(v, g1.map(s => cut(s, { color: 0xffd48a, t: 0.002, z: -0.010, seg: 1 })), { mat: m }); if (g2.length) S.across(v, g2.map(s => cut(s, { color: 0xffc873, t: 0.002, z: -0.010, seg: 1 })), { mat: m2 }); wins.push([m, 1 + i * 0.31], [m2, 1.6 + i * 0.27]); });
    // one of the roofs is taken
    const roof = S.hide(vs[2].left, { x: -0.592, y: 0.138, z: 0.012 }, { h: 0.115, when: () => !born });
    // ---- two hands, as big as the night. Each is glued to its own page
    const hv = V(0.15), HH = 0.40, HW = HH * 2.077, HY = 0.275, arm = (s, c, y0, y1) => { const x = s * HW * 0.485, X = s * 0.985, d = X - x, g = [], lo = k => HY + y0 * HH + abs(d) * k * 0.20 - 0.012 * sin(k * 9), hi = k => HY + y1 * HH + abs(d) * k * 0.235 + 0.016 * sin(k * 7 + 1); for (let i = 0; i < 5; i++) { const a = i / 5 - (i ? 0.035 : 0), b = (i + 1) / 5 + 0.02, L = 0.014 * (i % 2 ? 1 : -1); g.push(cut(poly([[x + d * a, lo(a)], [x + d * (a + b) / 2, lo((a + b) / 2) - 0.008], [x + d * b, lo(b)], [x + d * b + s * L, hi(b)], [x + d * (a + b) / 2 + s * L, hi((a + b) / 2) + 0.010], [x + d * a + s * L, hi(a)]]), { color: c[i % c.length], t: 0.010, z: 0.004 + (i % 2) * 0.012 })); } return [...g, cut(rect(0.018, HY + 0.18, s * 0.36, 0), { z: -0.02 }), cut(rect(0.018, HY + 0.25, s * 0.80, 0), { z: -0.02 })]; };
    S.put(hv.left, arm(-1, [0xe0202a, 0xd21a24], 0.24, 0.974)); S.put(hv.right, arm(1, [0xf7e60c, 0xf0dc08], 0.29, 0.998)); const hl = S.put(hv.left, S.person('hands-hold', HH, { half: -1, tint: ink.red, deep: 0.8 }), { y: HY }), hr = S.put(hv.right, S.person('hands-hold', HH, { half: 1, tint: ink.yellow, deep: 0.8 }), { y: HY });
    // ---- and what was in the fold all along: a flower with somebody in it
    // Every petal is glued to its own page and stands up from it, but never further than the gutter's own plane, where the child is
    const petals = [], sq = x => Math.sqrt(max(0.0004, x)), P = (az, len, w, up, cols, thin, r0, f, tw) => { for (const sd of [1, -1]) az.forEach((deg, i) => {
      const a = sd * deg / 180 * PI, dx = sin(a), dy = -cos(a), g = new THREE.Group(), q = new THREE.Group(), cup = 0.10 * w, m = piece(sheet(10, 22, (u, v) => { v = 1 - (1 - v) ** 1.9; const s = (u - 0.5) * 2, wd = w / 2 * (0.16 + 0.84 * sin(PI * min(1, v * 0.64 + 0.03))) * sq(1 - max(0, (v - 0.72) / 0.28) ** 2.2); return [s * wd, v * len, cup * (1 - (1 - s * s) * sin(PI * min(1, v * 1.1))) + 0.10 * len * max(0, v - 0.55) ** 2 * 3]; }, { color: cols[(i + (sd > 0)) % cols.length], thin, t: 0.004 }));
      m.frustumCulled = false; g.visible = false; g.name = 'petal'; q.add(m); g.add(q); S.put(sd > 0 ? S.R.g : S.L.g, g, { x: dx * r0, y: dy * r0 - 0.04, z: 0.004 + w * 0.05, rz: Math.atan2(dy, dx) - PI / 2, stiff: true }); petals.push({ g, q, m, up, f, i, tw: tw * sd, dx: abs(dx), dy: abs(dy), r0, len, w }); }); };
    P([33, 90, 147], 0.84, 0.64, 0.30, [0xf0342c, 0xffc31f], 1.7, 0.14, 0.60, 0.05); P([42, 74, 106, 138], 0.68, 0.40, 0.66, [0xf58a2c, 0xf07c22], 2.3, 0.14, 0.76, 0.10); P([50, 90, 130], 0.46, 0.34, 1.05, [0xf79a3f, 0xf07c22], 2.4, 0.165, 0.86, 0.08);
    const pin = S.pin({ z: 0.04, y: 0.055, w: 0.18, low: 0.05 }), baby = S.person('newborn', 0.64, { tint: ink.orange, deep: 0.8 }); pin.add(baby); pin.parts.push(baby); pin.visible = false; let th = PI, kick = 0, br = 0;
    // how far a petal may stand up when the pages are h from the gutter's plane: its nearest edge stays on its own side
    const room = (p, h) => { let lo = 0, hi = p.up; const ok = a => { for (const [l, w] of [[0.55, 1], [0.85, 0.72], [1, 0.2]]) { const x = p.dx * (p.len * l * cos(a) + p.r0) - p.dy * p.w * w / 2, z = p.len * l * sin(a) + 0.02; if (Math.atan2(z, x) > h) return false; } return true; }; if (ok(hi)) return hi; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return lo; };
    const bloom = () => { const h = th / 2, k = smooth(clamp01((h - 1.2) / 0.36)); for (const p of petals) { const al = min(p.up + 0.025 * sin(br + p.i), room(p, h * lerp(p.f, 1.06, k))) + kick * 0.04 * sin(br * 7 + p.i * 2) * k; p.q.rotation.x = al; p.m.scale.z = max(0.05, min(1, al / p.up)); p.m.rotation.y = p.tw * min(1, al / p.up); } };
    S.press.push({ press: (s, k) => { th = k.th; if (pin.visible) bloom(); } });
    // ---- light: a glow inside, that nobody has seen yet
    const seed = new THREE.Group(), front = new THREE.Group(), high = new THREE.Group(); seed.position.set(0, 0.24, 0.04); front.position.set(0.06, 0.60, 0.66); high.position.set(0, 0.80, 0.02); S.j.g.add(seed, front, high); const gs = S.glow(seed, [2.6, 1.25, 0.38], 1.5), gf = S.glow(front, [1.25, 0.80, 0.44], 0.95), gh = S.glow(high, [1.8, 0.92, 0.32], 1.35); gs.k = gf.k = gh.k = 0;
    // the city's windows warm the sleeves from below, for as long as anybody is up
    const town = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.60, -0.44, 0.34); (s > 0 ? S.R.g : S.L.g).add(o); return S.glow(o, [1.55, 0.80, 0.27], 1.25); });
    let u = 0, E = 0.32, born = 0, lit = 0, dim = 0, dawn = 0, tw = 0, near = 0;
    const spot = (s, t) => S.w(S.j.g, s * lerp(0.44, 0.16, t), lerp(0.50, 0.46, t), 0.30), hold = S.grab({ sound: 'drag', reach: 0.26, wide: 1.5, weight: 0.12, stiff: 26, damp: 9, rest: 'back', at: t => spot(hold?.side ?? 1, t), spots: () => [-1, 1].map(s => spot(s, hold.t)), take: () => { const h = st.hands, c = h.screen(S.w(S.j.g, 0, 0.46, 0.3)); hold.side = h.p.x < c.x ? -1 : 1; }, lureAt: k => spot(1, k), set: t => { u = t; st.book.squeeze(E * t); } }); hold.side = 1;
    const fan = new Fan(); S.j.g.add(fan.g); const SHUT = 1.505, edge = (s, t) => { const e = SHUT * (1 - t); return S.w(S.j.g, s * cos(e) * 1.12, sin(e) * 1.12, 0.35); }, part = S.grab({ sound: 'drag', reach: 0.40, wide: 1.6, weight: 0.16, stiff: 9, damp: 6.4, rest: (t, v) => t + v * 0.3 > 0.30 ? 1 : 0, at: t => edge(part?.side ?? 1, t), spots: () => [-1, 1].map(s => edge(s, part.t)), take: () => { const h = st.hands, c = h.screen(S.w(S.j.g, 0, 0.7, 0.3)); part.side = h.p.x < c.x ? -1 : 1; }, lureAt: k => edge(1, k), set: t => { st.book.squeeze(SHUT * (1 - t)); } }); part.side = 1;
    S.swap = () => { for (const v of vs) v.g.visible = false; for (const p of petals) p.g.visible = true; pin.visible = true; born = 1; bloom(); }; S.tap(baby, 0.2, () => { if (born) { kick = 1; st.sfx('coo'); } }, 0.3);
    S.every.push((dt, t) => {
      if (born) st.score?.mix('p7light', { cut: 620 * 2 ** (5 * smooth(part.t)), vol: 0.55 + 0.45 * part.t }, 0.2); else st.score?.mix('p7low', { vol: 0.40 + 0.46 * min(1, dim) + 0.22 * u, cut: 420 * 2 ** (2.2 * min(1, dim) + 1.1 * u) }, 0.12);
      br += dt * 1.5; kick *= Math.exp(-dt * 1.6); if (born) { bloom(); baby.scale.y = 1 + 0.010 * sin(br) + kick * 0.02 * sin(br * 9); baby.rotation.z = 0.02 * sin(br * 0.5) + kick * 0.05 * sin(br * 6); }
      else { h2.rotation.z = -0.62 - 0.05 * max(0, sin(t * 6.283)) ** 12 - u * 0.03 * sin(t * 40); for (const o of [hl, hr]) o.position.y = HY + u * 0.006 * sin(t * 37); wins.forEach(([m, k]) => { const q = clamp01(1.25 - dim * k) * (1 - 0.35 * u); m.uniforms.uGlowIn.value.setRGB(1.5 * q, 0.92 * q, 0.34 * q); }); { const q = 1 - smooth(clamp01(dim * 1.3 - 0.6)); moonM.uniforms.uGlowIn.value.setRGB(0.42 * q, 0.44 * q, 0.52 * q); roof.mesh?.material.uniforms?.uGlowIn?.value.setRGB(0.16 * q, 0.10 * q, 0.05 * q); } }
      tw += (lit - tw) * min(1, dt * (lit > tw ? 7 : 2)); const o = born ? part.t : 0, fl = tw < lit - 0.05 && lit > 0 ? 0.7 + 0.3 * sin(t * 61) : 1; fan.set(born ? tw * fl * (1.35 - 0.95 * smooth(o)) * (1 - dawn) * (1 - 0.6 * near) : 0, max(0.03, th / 2 - 0.02), t); gs.k = tw * fl * (0.85 + 0.25 * o); gh.k = tw * fl * (1.25 - 0.75 * o); gf.k = born ? tw * smooth(clamp01(o * 1.6 - 0.5)) * (1 - 0.3 * near) : (0.55 + 0.25 * u) * clamp01(1.5 - dim * 1.25);
      for (const g of town) g.k = born ? 0 : 0.80 * clamp01(1.22 - dim * 1.15) * (1 - 0.35 * u);
      S.own = !born ? between(NIGHT, DARK, smooth(clamp01(dim * 1.15 - 0.1 + u * 0.10))) : dawn > 0 ? between(BORN, DAWN, smooth(dawn)) : between(DARK, BORN, smooth(clamp01(o * 1.2 - 0.2)) * tw);
    });
    return {
      hold, part, states: { born: () => S.swap() }, light: (k, d = 0) => { lit = k; dawn = d; dim = 1.2; }, async play(st) {
        const NEAR = { p: [0.0, 0.70, 2.0], t: [0.0, 0.545, 0.15], f: [0, 0.48, 0.2], fov: 34, ap: 0.026 }, BOOK = { p: [0.0, 1.02, 3.15], t: [0.0, 0.66, 0], f: [0, 0.6, 0.4], fov: 35, ap: 0.012 }, HELLO = { p: [0.0, 1.05, 2.45], t: [0.0, 0.50, 0.05], f: [0, 0.46, 0.1], fov: 33, ap: 0.022 }, FACE = { p: [0.05, 0.74, 1.62], t: [0.0, 0.55, 0.05], f: [0, 0.48, 0.08], fov: 32, ap: 0.032 };
        const push = async (e, w, d) => { E = e; hold.weight = w; hold.on = true; hold.rest = 'back'; await st.until(() => hold.t > 0.93, { hint: hold, auto: () => st.lead(hold, 1, d) }); hold.on = false; st.hands.drop(); };
        st.voice.ready('p7.*'); st.shot(FIRST, 3); await st.wait(1.4); await st.say('p7.hand', { lines: [0, 2] }); await st.wait(0.3); st.say('p7.mw.push', { quiet: true }); await push(0.32, 0.13, 1.0); st.sfx('strain'); st.sfx('heart'); st.eyes.shake = 0.5; hold.goal = 1; st.words.clear(); await st.wait(0.7); hold.goal = 0; dim = 0.28; await st.say('p7.mw.breathe', { quiet: true });
        st.shot(NEAR, 6); await st.say('p7.hand', { lines: [2, 4] }); await st.wait(0.2); st.say('p7.mw.again', { quiet: true }); await push(0.56, 0.20, 1.3); st.sfx('strain'); st.sfx('heart'); st.eyes.shake = 0.9; hold.goal = 1; st.words.clear(); await st.wait(0.9); hold.goal = 0; dim = 0.58; await st.wait(0.8); await st.say('p7.brave', { lines: [0, 1] }); st.words.clear(); await st.say('p7.brave', { lines: [1, 2] });
        // the last one. The book goes all the way
        st.shot(BOOK, 4); st.say('p7.mw.omt', { quiet: true }); hold.stiff = 14; hold.damp = 8; await push(SHUT, 0.30, 2.6); st.say('p7.person.push', { quiet: true }); st.sfx('strain', { vol: 1.2 }); hold.goal = 1; st.words.clear(); dim = 1.2; await st.wait(1.3); hold.goal = null; hold.t = 1; st.book.squeeze(SHUT); S.swap(); st.score?.hush(0.10); st.foley?.hush?.(); st.sfx('shut', { vol: 0.5 });
        // nothing at all. Then
        await st.wait(1.9); await st.say('p7.brave', { lines: [2, 3] }); await st.wait(0.8); st.sfx('cry'); await st.say('p7.brave', { lines: [3, 4] }); lit = 1; st.sfx('switch'); st.foley?.breeze?.({ air: 0.7 }); st.score?.bed('p7light', { vol: 0.55, cut: 620, fade: 2.6 }); await st.say('p7.brave', { lines: [4, 6] }); await st.wait(0.3);
        part.on = true; st.shot({ ...BOOK, p: [0.0, 1.10, 3.0], t: [0, 0.56, 0] }, 3); await st.until(() => part.t > 0.97 && !part.held, { hint: part, auto: () => st.lead(part, 1, 3.2) }); part.on = false; part.goal = null; part.move(1); st.book.squeeze(0); st.words.clear(); st.sfx('settle', { vol: 0.4 });
        st.shot(HELLO, 3); await st.wait(1.0); await st.say('p7.hello', { lines: [0, 1] }); st.shot(FACE, 5); near = 1; await st.say('p7.hello', { lines: [1, 3] }); kick = 0.7; st.sfx('coo'); await st.wait(1.0); st.words.clear(); st.tween(9, p => { dawn = p; }); st.shot({ p: [0.10, 1.25, 2.95], t: [0.0, 0.42, 0], f: [0, 0.36, 0.1], fov: 33, ap: 0.015 }, 8); await st.say('p7.end'); await st.wait(1.8);
      },
    };
  },
};
void [stroke, at];
