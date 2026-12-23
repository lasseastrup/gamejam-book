// Page 5. Behind the bike shed, in the rain. A red belt lies across the fold.
// Pull it tight: the whole book folds up a little round the two of them, and does the rest.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, ink, piece, reseed, rr, rnd } from '../paper/sheet.js';
import { sheet, stroke, curve, hills, tree, cloud, grass, bike, at, lerp } from '../paper/kit.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs } = Math, A = 80, RH = 0.80, RW = 0.47, E = 0.30, UP = 0.045;

const LIGHT = { az: -6, el: 27, leaf: 0, sun: [0.50, 0.54, 0.60], sky: [0.40, 0.45, 0.52], room: [0.40, 0.42, 0.47], expo: 1.10, size: 0.10, vig: 0.55, rain: 1 };
// a wet day's colours: tin, moss and old boards. Two bicycles, a red one and a yellow one; the yellow one comes back on page 14
const HUE = { tin: 0xb7c8d2, tin2: 0xd3dfe5, inside: 0xd9e4de, boards: [0x9dc2bb, 0xa9cbc3], trim: 0xf8efdd, fence: 0xefdfc2, grass: 0xb4cfa3, puddle: 0xaccbe0, ripple: 0xe6f0f5, tyre: 0xdfe3e6, mine: 0xdc7767, yours: 0xf2c24e, stand: 0xd8bf9a };

export const p5 = {
  hour: 16, light: LIGHT, shot: { p: [0.30, 0.74, 2.75], t: [0.02, 0.44, 0], fov: 32, ap: 0.018 },
  build(S) {
    const st = S.st, V = (z, g, o) => S.v({ z, a: A }, g, o); reseed(71);
    // ---- the wet world outside, thin as breath: the light comes through it
    const wet = { thin: 2.6, t: 0.003 }, pale = [0xdfe9ec, 0xc6dbd6, 0xc0d3df];
    V(-0.53, [...hills(2.12, 0.295, { seed: 14, n: 1.3, color: pale[0] }), ...[[-0.90, 0.40], [-0.66, 0.33], [0.72, 0.42], [0.98, 0.36]].flatMap(([x, h], i) => tree(h, { seed: 30 + i, color: pale[1], trunk: 0xb9b3a6 }).map(g => at(g, x, 0.10, 0.006)))]);
    V(-0.465, [cut(poly([[-1.05, 0], [1.05, 0], [1.05, 0.20], [0.60, 0.20], [0.60, 0.34], [0.44, 0.40], [0.28, 0.34], [0.28, 0.20], [-0.24, 0.20], [-0.24, 0.36], [-0.34, 0.43], [-0.44, 0.36], [-0.44, 0.20], [-1.05, 0.20]], [...[-0.92, -0.78, -0.64, 0.72, 0.86, 1.0].map(x => [[x - 0.035, 0.07], [x + 0.035, 0.07], [x + 0.035, 0.15], [x - 0.035, 0.15]]), [[-0.37, 0.27], [-0.31, 0.27], [-0.31, 0.35], [-0.37, 0.35]]]), { color: pale[2], ...wet })]);
    // ---- the shed: a tin roof on two plank walls, and everything in it hangs from the roof, so it stays up round
    // them while the book folds
    const F = S.floor({ h: RH, l: RW, r: RW, z0: -0.40, z1: 0.215, skirt: RH * 0.945 }), D = 0.60, tin = s => sheet(44, 2, (u, v) => { const x = u * (RW + 0.03); return [s * x, -0.196 + v * D, 0.012 * sin(x / 0.044 * 2 * PI) + 0.004]; }, { color: HUE.tin, back: HUE.tin2, thin: 0.5, t: 0.005 }); S.put(F.floorR, tin(1)); S.put(F.floorL, tin(-1));
    // the walls stop just behind the two of them, so nothing has to pass through a wall when it all folds
    const planks = s => Array.from({ length: 4 }, (_, i) => cut(rect(0.103, RH - 0.02, s * (0.016 + i * 0.108), 0.0, 0.003), { t: rr(0.007, 0.012), z: s * rr(-0.002, 0.004), color: HUE.inside })); for (const [p, s] of [[F.sideR, 1], [F.sideL, -1]]) S.put(p, [...planks(s), cut(rect(0.43, 0.034, s * 0.178, 0.18), { z: -s * 0.010, color: HUE.trim }), cut(rect(0.43, 0.034, s * 0.178, 0.62), { z: -s * 0.010, color: HUE.trim })]);
    const layer = (z, f, hs, dir) => { const q = F.hang(z, hs, dir); return [[q.R, 1], [q.L, -1]].map(([p, s]) => S.put(p, f(s))); };
    // the eaves, and rain running off them on threads
    const drip = (s, n, x0, x1, l0, l1) => { const g = []; for (let i = 0; i < n; i++) { const x = s * lerp(x0, x1, (i + rr(0.2, 0.8)) / n), l = lerp(l0, l1, rnd() ** 1.4); g.push(cut(rect(0.0022, l, x, -l), { t: 0.0018, thin: 2 })); for (let k = 0; k < 6; k++) { const y = -l * (k + rr(0.1, 0.9)) / 6, q = rr(0.0045, 0.0085); g.push(cut(blob([[x, y + q * 2.6], [x + q, y + q * 0.3], [x + q * 0.7, y - q * 0.8], [x, y - q * 1.1], [x - q * 0.7, y - q * 0.8], [x - q, y + q * 0.3]]), { t: 0.003, thin: 2.2, color: 0xeef6fa, seg: 4 })); } } return g; };
    const fr = [[F.frontR, 1], [F.frontL, -1]].map(([p, s]) => { S.put(p, cut(poly([[0, -0.034], [s * (RW + 0.03), -0.034], [s * (RW + 0.03), 0.026], [0, 0.026]]), { t: 0.012, z: 0.006, color: HUE.trim })); return S.put(p, drip(s, 9, 0.235, 0.49, 0.18, 0.52), { y: -0.03, z: 0.004 }); });
    const vr = layer(-0.415, s => [cut(rect(0.47, 0.034, s * 0.235, RH - 0.034), { t: 0.010, color: HUE.trim }), ...drip(s, 26, 0.02, 0.46, 0.26, 0.42).map(g => at(g, 0, RH - 0.03, 0))], 0.47, -1);
    // ---- somebody's bikes, and one bell
S.put(S.card(-1, { z: -0.25, a: 74 }), [...bike(0.46, { color: HUE.tyre, frame: HUE.mine }).map(g => at(g, -0.236, 0.082, 0)), cut(rect(0.42, 0.075, -0.225, 0), { color: HUE.stand })]); const bk = S.card(1, { z: -0.20, a: 74 }); S.put(bk, [...bike(0.46, { color: HUE.tyre, frame: HUE.yours }).map(g => at(put(g, 0, 0, 0, 0, [-1, 1, 1]), 0.236, 0.082, 0)), cut(rect(0.42, 0.075, 0.225, 0), { color: HUE.stand })]); const bell = new THREE.Group(); S.put(bk, bell, { x: 0.141, y: 0.309, z: 0.016 }); bell.add(piece([cut(poly([...Array.from({ length: 19 }, (_, i) => { const a = i / 18 * PI; return [cos(a) * 0.036, sin(a) * 0.033]; }), [-0.041, 0], [-0.041, -0.007], [0.041, -0.007], [0.041, 0]]), { color: ink.gold, t: 0.012 }), cut(circ(0.007, 0, 0.037), { color: ink.gold }), cut(stroke([[0.030, -0.004], [0.058, -0.016]], 0.007), { color: ink.gold, z: 0.008 })]));
    // the front: two posts and half a wall to lean on. Its two halves lie over each other, so it stays shut while the book folds
    for (const s of [1, -1]) { const q = F.hang(s > 0 ? 0.172 : 0.152), x0 = -0.110; S.put(s > 0 ? q.R : q.L, [cut(rect(0.030, RH - 0.03 - UP, s * 0.455, UP), { t: 0.012, color: HUE.trim }), cut(rect(0.578, 0.026, s * (x0 + 0.289), 0.205, 0.003), { t: 0.012, z: 0.008, color: HUE.trim }), ...Array.from({ length: 8 }, (_, i) => cut(rect(0.068, 0.165, s * (x0 + 0.034 + i * 0.0735), UP), { t: rr(0.006, 0.009), color: HUE.boards[i % 2] }))]); }
    // ---- outside: fence, long grass, puddles
    for (const s of [-1, 1]) { const f = S.card(s, { z: 0.02, a: A }), g = []; for (let i = 0; i < 7; i++) { const x = s * (0.60 + i * 0.082), h = rr(0.25, 0.32); g.push(cut(poly([[x - 0.028, 0], [x + 0.028, 0], [x + 0.028, h], [x, h + 0.035], [x - 0.028, h]]), { z: rr(-0.003, 0.004), color: HUE.fence })); } g.push(cut(rect(0.56, 0.028, s * 0.845, 0.07), { z: -0.009, color: HUE.fence }), cut(rect(0.56, 0.028, s * 0.845, 0.20), { z: -0.009, color: HUE.fence })); S.put(f, g); const e = S.card(s, { z: 0.24, a: A }); S.put(e, grass(0.56, 0.13, { n: 22, seed: 5 + s, color: HUE.grass }).map(q => at(q, s * 0.84, 0, 0))); }
    for (const [p, x, y, r] of [[S.R.g, 0.80, -0.72, 0.17], [S.L.g, -0.58, -0.74, 0.20], [S.R.g, 0.26, -0.78, 0.09], [S.L.g, -1.02, -0.50, 0.10]]) S.put(p, [cut(blob([[-r, 0], [-r * 0.5, r * 0.32], [r * 0.3, r * 0.26], [r, r * 0.05], [r * 0.6, -r * 0.3], [-r * 0.3, -r * 0.34]]), { color: HUE.puddle, t: 0.003 }), cut(ring(r * 0.18, 0.004, r * 0.2, 0), { z: 0.003, t: 0.002, color: HUE.ripple }), cut(ring(r * 0.09, 0.003, r * 0.2, 0), { z: 0.003, t: 0.002, color: HUE.ripple })], { x, y, z: 0.003 });
    // ---- the two of you, each hanging straight over your own page. Fold the pages up and you lean in till you meet
    const C = F.hang(0.066), ML = 0.424, mk = (to, s, id, h, lip, o) => { const g = new THREE.Group(), f = S.person(id, h, o); S.put(to, g); g.add(f); const w = h * (s < 0 ? 0.705 : 0.575); f.position.set(-(lip[0] - 0.5) * w, -lip[1] * h, 0); return { g, f, s, y0: f.position.y }; }, y = mk(C.L, -1, 'kiss-you', 0.54, [0.862, 0.425], { tint: ink.red }), p = mk(C.R, 1, 'kiss-person', 0.684, [0.125, 0.56], { tint: ink.yellow }); y.g.position.z = 0.020; y.f.add(piece([cut(blob([[-0.12, -0.10], [0.10, -0.10], [0.10, 0.03], [0.04, 0.10], [-0.08, 0.10], [-0.12, 0.03]]), { color: ink.red, z: -0.004 })]));
    const gl = S.glow(p.f, [1.10, 0.74, 0.34], 0.80); gl.k = 0.7; const spot = new THREE.Group(); spot.position.set(-0.13, 0.30, 0.26); p.f.add(spot); gl.obj = spot;
    let u = 0, tilt = 0, tv = 0, tg = 0, laugh = 0, ring2 = 0, warm = 0, push = 0;
    // where their lips are and how they hold their heads, as seen by us; each panel has already turned by the fold
    const pose = () => { const q = smooth(clamp01(u)), e = E * u, ho = RH * sin(e), vo = RH * (1 - cos(e)); for (const a of [y, p]) { const wx = - a.s * ho + a.s * lerp(0.128, a.s < 0 ? 0.002 : 0.006, q) + (a.s < 0 ? 0.012 : -0.010) * tilt * q, wy = ML - vo, r = a.s * lerp(-0.07, 0.02, q) + (a.s < 0 ? -0.17 : -0.13) * tilt * q, c = cos(e), s = sin(e) * a.s; a.g.position.x = wx * c + wy * s; a.g.position.y = -wx * s + wy * c; a.g.rotation.z = r - e * a.s; } }; pose();
    // a red belt lies loose across the fold: glued down on the left page, through a loop on the right one. Pull it tight, and the
    // book closes a little round the two of them
    const BX = 0.37, BY = -0.50, BW = 0.096, LOOSE = 0.384, belt = S.tent({ l: BX, r: BX, pl: LOOSE, pr: LOOSE, z0: -BY - BW / 2, z1: -BY + BW / 2 }), halves = [1, -1].map(s => S.put(s > 0 ? belt.right : belt.left, cut(rect(LOOSE, BW, s * LOOSE / 2, BY - BW / 2, 0.002), { color: ink.red, t: 0.006 })));
    S.put(S.L.g, cut(rect(0.036, BW * 1.5, -BX - 0.010, BY - BW * 0.75, 0.004), { t: 0.004, z: 0.007 })); const tie = S.tab(1, { x: BX + 0.012, y: BY, dir: 0, len: 0.27, w: BW / 0.64, out: 0.13, sound: 'drag', weight: 0.10, stiff: 40, damp: 10, rest: 'back', also: t => { u = t; belt.pl = belt.pr = lerp(LOOSE, BX * cos(E * t), min(1, t * 1.15)); for (const h of halves) h.scale.x = belt.pl / LOOSE; pose(); st.book.squeeze(E * t); } }), hold = tie.grab;
    // the fox keeps dry behind the fence
    const fc = S.card(1, { z: -0.05, a: A }); S.hide(fc, { x: 0.80, y: 0.13 }, { h: 0.20, r: 0.1, hop: 0.06, deep: 1 });
    S.every.push((dt, t) => {
      tv += ((tg - tilt) * 60 - tv * 13) * dt; tilt += tv * dt; if (abs(tv) > 0.001) pose(); laugh = max(0, laugh - dt * 0.22); const j = laugh * 0.010; y.f.position.y = y.y0 + j * abs(sin(t * 13)); p.f.position.y = p.y0 + j * abs(sin(t * 12 + 1)); y.f.rotation.z = laugh * 0.05 * sin(t * 6.5); p.f.rotation.z = -laugh * 0.045 * sin(t * 6.1 + 0.6);
      ring2 *= Math.exp(-dt * 1.1); bell.rotation.z = sin(t * 47) * ring2 * 0.35; [...fr, ...vr].forEach((m, i) => { if (m) m.rotation.z = sin(t * 0.9 + i) * 0.006 + push * 0.02 * sin(t * 5 + i); }); push *= Math.exp(-dt * 1.4);
      warm += ((0.7 + 0.6 * smooth(clamp01(u))) - warm) * min(1, dt * 3); gl.k = warm;
    });
    return {
      hold, y, p, bell, async play(st) {
        const near = { p: [0.02, 0.52, 2.0], t: [0.0, 0.560, 0.05], f: [0, 0.45, 0.12], fov: 31.5, ap: 0.030 }, pull = { p: [0.02, 0.92, 2.42], t: [0.04, 0.385, 0.10], f: [0, 0.45, 0.12], fov: 31.5, ap: 0.014 }, close = { p: [0.0, 0.47, 1.42], t: [0.0, 0.520, 0.05], f: [0, 0.43, 0.12], fov: 33, ap: 0.036 };
        st.voice.ready('p5.*'); st.shot(p5.shot, 2.6); st.rain?.(1); await st.wait(1.5); st.shot(pull, 3.4); await st.wait(1.8);
        // the first one is a disaster
        hold.max = 0.93; tg = 0; hold.on = true; await st.until(() => hold.t > 0.90, { hint: hold, auto: () => { hold.goal = 0.95; } }); ring2 = 1; push = 1; st.score?.once('oops'); st.score?.dip(0, 3.4, 5); st.sfx('bump'); st.sfx('bell'); st.eyes.shake = 0.9; hold.on = false; st.hands.drop(); hold.goal = 0; laugh = 0.35;
        await st.wait(0.3); st.shot(near, 3.6); await st.say('p5.disaster'); laugh = 1; st.say('p5.laugh', { quiet: true }); await st.wait(0.4); ring2 = 0.8; st.sfx('bell'); await st.say('p5.bell', { lines: [0, 1], on: { reason: () => { ring2 = 1; st.sfx('bell'); } } }); st.words.clear(); st.rain?.(1.6); await st.say('p5.bell', { lines: [1, 2] }); st.rain?.(1); laugh = max(laugh, 0.7); st.words.clear(); await st.say('p5.bell', { lines: [2, 6] }); await st.wait(0.4); st.words.clear();
        // then one of you says it
        st.shot({ ...near, p: [0.10, 0.50, 1.80], t: [0.0, 0.565, 0.05] }, 7); await st.say('p5.saysit', { lines: [0, 4] }); st.words.clear(); await st.say('p5.saysit', { lines: [4, 6] }); await st.say('p5.door'); st.words.clear(); await st.say('p5.palm'); st.words.clear(); st.rain?.(0.45); st.score?.mix('p5', { vol: 0.5 }, 1.2);
        await st.three('p5.you.ask', { mark: '?', loud: 0.2 }); await st.wait(0.25); await st.say('p5.person.um', { quiet: true }); await st.say('p5.person.yes', { quiet: true });
        // slowly, this time
        st.shot(pull, 2.6); tg = 1; hold.max = 1; hold.rest = (t, v) => t + v * 0.2 > 0.7 ? 1 : 0; hold.stiff = 18; hold.damp = 9; hold.weight = 0.16; hold.on = true; await st.until(() => hold.t > 0.965, { hint: hold, auto: () => { hold.goal = 1; } }); hold.on = false; st.hands.drop(); hold.goal = 1; st.score?.drop('p5', 0.4); st.score?.once('p5yes'); st.sfx('kiss'); st.shot(close, 5); push = 0.6;
        await st.say('p5.yes', { lines: [0, 2] }); st.words.clear(); await st.say('p5.yes', { lines: [2, 3] }); ring2 = 0.35; st.sfx('bell', { vol: 0.35 }); await st.wait(1.6); st.words.clear(); st.rain?.(1); st.shot({ p: [0.0, 0.86, 2.75], t: [0.0, 0.40, 0.05], fov: 33, ap: 0.014 }, 4); hold.stiff = 5; hold.damp = 5; hold.goal = 0; await st.until(() => hold.t < 0.02 || hold.goal === null, { auto: () => {} }); hold.move(0); st.book.squeeze(0); await st.wait(0.4); st.rain?.(0);
      },
    };
  },
};
void [THREE, cloud];
