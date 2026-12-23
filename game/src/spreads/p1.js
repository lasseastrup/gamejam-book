// Page 1. You are the baby. The crib stands up around you, and your mother
// leans in, as big as the page, behind her own two hands.
import * as THREE from 'three';
import { cut, put, circ, rect, ring, poly, blob, star, ink, piece, reseed, hole } from '../paper/sheet.js';
import { windowFrame, curtain, shelf, moon, cloud, stroke, curve, thing, at, sheet, lerp } from '../paper/kit.js';
import { figure } from '../paper/figure.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs } = Math, A = 64;

// Her faces are cut out of pictures of the same head, so they all fit the same window: along her fringe and her jaw. The first one is
// the back of her hair, for when she's gone. WINDOW: the window's line, a little wider, from the middle of her face (EYE in the
// pictures; made by tools/figures/faces.py)
const FACES = ['face-away', 'face-boo', 'face-tongue', 'face-tender'], EYE = [0.505, 0.392];
const WINDOW = [[.083, .206], [.108, .176], [.130, .145], [.148, .111], [.160, .075], [.167, .038], [.169, -.001], [.165, -.039], [.154, -.076], [.135, -.110], [.109, -.138], [.076, -.160], [.039, -.174], [.001, -.178], [-.037, -.174], [-.074, -.161], [-.107, -.141], [-.135, -.115], [-.156, -.082], [-.169, -.046], [-.174, -.007], [-.168, .032], [-.156, .067], [-.133, .101], [-.094, .105], [-.061, .116], [-.032, .136], [-.013, .164], [.005, .200], [.043, .215]];

// the nursery's own colours: the wall like early morning, everything else like sunshine
const C = { wall: 0xdcebe6, dot: 0xffffff, star: 0xf4cf74, plank: 0xf7eedc, trim: 0xfffaf0, drape: 0xf6c4b5, wood: 0xdcb98b, crib: 0xeacda3, branch: 0xa98660, leaf: 0xa3c48f, cloud: 0xc3dcea, books: [0xdcb98b, 0xe88f7c, 0x8fb6cf, 0xf0c867, 0xa3c48f], sun: 0xf6c868, ray: 0xf9db95, glow: 0xfdecc6 };

export const p1 = {
  hour: 8.6, light: { az: -112, el: 31, leaf: 0.3, sun: [1.42, 1.16, 0.90], sky: [0.40, 0.42, 0.50] },
  shot: { p: [-0.02, 0.42, 1.98], t: [0.33, 0.5, 0.2], fov: 38, ap: 0.018 },
  build(S) {
    // ---- the nursery: two walls and a corner
    const H = 0.86, W = 1.02, wall = side => { const s = side > 0 ? rect(W, H, W / 2, 0) : rect(W, H, -W / 2, 0); return s; }, win = windowFrame(0.36, 0.34, { bars: [1, 1], color: C.trim }), L = wall(-1), R = wall(1);
    const wx = -0.60, wy = 0.34; L.holes = [new THREE.Path(rect(0.36, 0.34, wx, wy).getPoints())]; reseed(31);
    const v = S.v({ z: -0.12, a: A }), rail = s => cut(rect(W, 0.030, s * W / 2, 0.248), { color: C.trim, z: 0.018, t: 0.030 }), base = s => cut(rect(W, 0.045, s * W / 2, 0), { color: C.trim, z: 0.014, t: 0.022 }), planks = s => Array.from({ length: 12 }, (_, i) => cut(rect(0.070, 0.185, s * (0.045 + i * 0.085), 0.052, 0.006), { color: C.plank, z: 0.010, t: 0.012 }));
    const dots = (s, skip) => { const g = []; for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const x = s * (0.06 + i * 0.092 + (j % 2) * 0.046), y = 0.32 + j * 0.095; if (abs(x) > W - 0.03 || skip(x, y)) continue; g.push(at(cut((i + j) % 3 ? circ(0.011) : star(0.034, 0.015), { color: (i + j) % 3 ? C.dot : C.star, t: 0.001, flat: true, seg: 5 }), x, y, 0.0062, (i * 7 + j * 3) % 5 * 0.2)); } return g; };
    S.put(v.left, [cut(L, { color: C.wall }), rail(-1), base(-1), ...planks(-1), ...dots(-1, (x, y) => abs(x - wx) < 0.27 && y > 0.28 && y < 0.76), ...win.geos.map(g => at(g, wx, wy)), ...curtain(0.15, 0.46, { side: 1, color: C.drape }).map(g => at(g, wx - 0.235, wy - 0.06, 0.012)), ...curtain(0.15, 0.46, { side: -1, color: C.drape }).map(g => at(g, wx + 0.235, wy - 0.06, 0.012)), at(cut(stroke([[-0.27, 0], [0.27, 0]], 0.016), { color: C.wood }), wx, wy + 0.40, 0.04)]);
    S.put(v.left, [cut(rect(0.38, 0.36, wx, wy - 0.01), { color: 0xfff3dc, thin: 2.7, t: 0.002, z: -0.010 })], { noShadow: true }); S.put(v.left, [...cloud(0.2, { seed: 4 }).map(g => at(g, wx - 0.06, wy + 0.19, -0.05)), cut(stroke(curve([[wx + 0.24, wy - 0.02], [wx + 0.14, wy + 0.10], [wx + 0.05, wy + 0.16], [wx - 0.05, wy + 0.17]]), 0.02, { w1: 0.004 }), { z: -0.05, color: C.branch }), ...[[0.12, 0.13, 0.5], [0.05, 0.13, -0.4], [0.02, 0.19, 0.8], [0.17, 0.05, 0.2], [-0.02, 0.145, -0.7]].map(([x, y, a]) => at(cut(blob([[0, 0], [0.02, 0.014], [0.05, 0], [0.02, -0.014]]), { color: C.leaf }), wx + x, wy + y, -0.05, a))]);
    S.put(v.left, shelf(0.32, ['books', 'jar', ''], { s: 1.1, depth: 0.07, color: C.wood, colors: C.books.slice(1) }), { x: -0.235, y: 0.50, z: 0.004 });
    S.put(v.right, [cut(R, { color: C.wall }), rail(1), base(1), ...planks(1), ...dots(1, () => false)]);
    // ---- the mobile: a strip bridging the corner, with things on threads
    const mob = S.tent({ on: v.crease, l: 0.42, r: 0.42, pl: 0.47, pr: 0.47 }), hang = []; for (const s of [mob.left, mob.right]) S.put(s, cut(rect(0.47, 0.022, s === mob.right ? 0.235 : -0.235, 0.80), { color: C.wood }));
    [[mob.left, -0.36, 0.13, 'moon'], [mob.left, -0.10, 0.17, 'star'], [mob.right, 0.07, 0.10, 'cloud'], [mob.right, 0.20, 0.05, 'star']].forEach(([p, x, l, k], i) => { const g = S.put(p, [cut(rect(0.003, l, 0, -l), { t: 0.002 }), ...(k === 'moon' ? [cut(blob([[0.035, -l], [-0.03, -l - 0.02], [-0.055, -l - 0.07], [-0.03, -l - 0.12], [0.035, -l - 0.14], [-0.005, -l - 0.10], [-0.012, -l - 0.05]]), { color: ink.gold })] : k === 'cloud' ? cloud(0.17, { seed: 5, color: C.cloud }).map(c => at(c, 0, -l - 0.07)) : [cut(star(0.052, 0.024, 5, 0, -l - 0.04), { color: ink.gold })])], { stiff: true }); g.position.set(x, 0.805, 0.012); hang.push(g); void i; });
    // ---- mum, on her own card in front of the wall, turned to you
    const M = S.card(1, { z: 0.10, a: A }), X = 0.37, P = 0.93, h = P * 0.9074, fx = -0.011 * h, fy = 0.591 * h, RW = 0.28, hx = X + fx + RW;
    S.put(M, S.person('mum-head', P, { pic: EYE, tint: ink.rose }), { x: X + fx, y: fy });
    // the wheel with her faces, on a rivet beside her. Its rim shows behind her hair, like a sun
    const n = FACES.length, wheel = S.wheel(M, { at: [hx, fy, -0.019], r: 0.45 });
    const disc = [cut(circ(0.455), { seg: 48, t: 0.005 }), cut(ring(0.455, 0.060), { seg: 48, t: 0.0052, color: C.sun })]; for (let i = 0; i < 36; i++) disc.push(at(cut(poly([[-0.028, 0], [0.028, 0], [0, i % 2 ? 0.042 : 0.030]]), { t: 0.005, color: C.sun }), -sin(i / 36 * 2 * PI) * 0.449, cos(i / 36 * 2 * PI) * 0.449, 0, i / 36 * 2 * PI));
    // the sheet in front of it, with the window. Behind her hair it bulges a little, so there is paper all round the window
    const plate = poly(Array.from({ length: 120 }, (_, i) => { const w = (i / 120 - 0.5) * 2 * PI, r = 0.460 + 0.022 * max(0, cos(min(abs(w) * 3, PI / 2))) ** 2; return [hx - cos(w) * r, fy - sin(w) * r]; })), sun = []; plate.holes = [hole(poly(WINDOW.map(([x, y]) => [X + fx + x, fy + y])))];
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, x = hx + cos(a) * 0.320, y = fy + sin(a) * 0.320; if (Math.hypot(x - X - fx, y - fy) > 0.21) sun.push(at(cut(blob([[-0.075, 0], [0, 0.024], [0.075, 0], [0, -0.024]]), { t: 0.006, color: C.ray }), x, y, 0.006, a)); }
    S.put(M, [cut(plate, { seg: 48, t: 0.005, color: C.glow }), cut(stroke(Array.from({ length: 41 }, (_, i) => { const w = (i / 40 - 0.5) * 2 * PI * 0.735; return [hx + cos(w) * 0.215, fy + sin(w) * 0.215]; }), 0.012), { z: 0.006, t: 0.006, color: C.ray }), cut(circ(0.045, hx, fy), { z: 0.008, t: 0.008, color: C.sun }), ...sun], { z: -0.004 });
    wheel.add(piece(disc)); FACES.forEach((f, i) => { const m = S.person(f, P, { pic: EYE, deep: 0.03 }), q = new THREE.Group(); m.position.set(-RW, 0, 0.0055); q.rotation.z = -i / n * 2 * PI; q.add(m); wheel.add(q); });
    // her hands: one card each, hinged at the elbows, so they fold down towards you. Thumbs outside, the way you'd cover a face
    const arms = []; let side = 1; const TH = 1.72; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(X + fx - s * 0.028, 0.02, s > 0 ? 0.147 : 0.105); g.rotation.order = 'ZXY'; (M.userData.soft).add(g); const inn = new THREE.Group(); g.add(inn); const f = figure('mum-hands', 0.725, { half: -s, tint: ink.rose }); f.position.x = s * 0.337; S.figs.add('mum-hands'); S.press.push(f); inn.add(f); arms.push({ s, g, inn, f }); }
    const e = new THREE.Euler(0, 0, 0, 'ZXY'), q = new THREE.Vector3(), bend = (s, t) => [t * TH, 0, s * (0.10 - t * 0.42)], grab = S.grab({ reach: 0.2, wide: 1.3, weight: 0.05, stiff: 46, damp: 10, at: t => { const a = arms[side > 0 ? 1 : 0]; q.set(a.s * 0.17, 0.55, 0).applyEuler(e.set(...bend(a.s, t))); return a.g.parent.localToWorld(q.add(a.g.position).clone()); }, spots: () => arms.map(a => a.inn.localToWorld(new THREE.Vector3(a.s * 0.17, 0.5, 0))), take: () => { const p = S.st.hands, c = arms.map(a => p.screen(a.inn.localToWorld(new THREE.Vector3(a.s * 0.17, 0.5, 0)))); side = Math.hypot(c[0].x - p.p.x, c[0].y - p.p.y) < Math.hypot(c[1].x - p.p.x, c[1].y - p.p.y) ? -1 : 1; }, rest: t => t > 0.45 ? 1 : 0,
      set: t => { for (const a of arms) { const b = bend(a.s, t); a.inn.rotation.set(b[0], 0, 0); a.g.rotation.z = b[2]; } } }); grab.lureTo = 1; grab.set(0);
    // ---- the crib: a rail with bars, and you: two red feet
    const cr = S.v({ z: 0.70, a: 88 }, [cut(rect(2.1, 0.035, 0, 0.255, 0.016), { t: 0.018, color: C.crib }), cut(rect(2.1, 0.03, 0, 0.02), { t: 0.014, color: C.crib }), ...Array.from({ length: 15 }, (_, i) => cut(rect(0.026, 0.25, -0.98 + i * 0.14, 0.02, 0.01), { t: 0.012, z: -0.004, color: C.crib })), ...[-1.05, 1.05].flatMap(x => [cut(rect(0.05, 0.34, x, 0, 0.012), { t: 0.02, color: C.crib }), cut(circ(0.036, x, 0.365), { t: 0.02, color: C.crib })])]); void cr;
    const feet = [-1, 1].map(s => { const c = S.card(s, { z: 0.86, a: 88 }), g = new THREE.Group(); g.position.set(s * 0.085 - 0.02, 0.0, 0); (S.put(c, cut(rect(0.001, 0.001, s * 0.1, 0))), c.userData.soft).add(g); const f = piece([cut(blob([[-0.045, 0], [0.045, 0], [0.05, 0.12], [0.072, 0.19], [0.066, 0.255], [0.02, 0.285], [-0.03, 0.275], [-0.055, 0.22], [-0.045, 0.12]]), { color: ink.red, t: 0.010 }), cut(blob([[-0.036, 0.13], [0.04, 0.13], [0.06, 0.2], [0.052, 0.25], [0.016, 0.273], [-0.024, 0.262], [-0.044, 0.215]]), { color: ink.red, z: 0.014, t: 0.012 }), cut(blob([[-0.022, 0.15], [0.026, 0.15], [0.042, 0.2], [0.034, 0.24], [0.012, 0.255], [-0.014, 0.246], [-0.03, 0.21]]), { color: ink.red, z: 0.028, t: 0.012 }), cut(rect(0.092, 0.03, 0, 0.055, 0.012), { color: ink.white, z: 0.012, t: 0.012 })]); f.scale.x = s; g.add(f); g.rotation.z = -s * 0.16; f.scale.set(s * 0.62, 0.62, 0.62); return g; });
    // the fox, before he had a book: a toy on the shelf
    S.hide(v.left, { x: -0.215, y: 0.506, z: 0.055 }, { h: 0.13, r: 0.1, deep: 1 });

    let notch = 0, turn = 0, tv = 0;
    // the rim can be turned by hand as well: another face clicks into place
    wheel.grab.set = (t, d) => { turn -= d * n; }; wheel.grab.drop = () => { notch = Math.round(turn); S.st.sfx('ratchet'); }; wheel.grab.spots = () => [wheel.parent.localToWorld(new THREE.Vector3(hx + 0.40, fy, 0)), wheel.parent.localToWorld(new THREE.Vector3(hx + 0.33, fy + 0.25, 0)), wheel.parent.localToWorld(new THREE.Vector3(hx + 0.33, fy - 0.25, 0))]; wheel.grab.reach = 0.12;

    // ---- how it plays
    let shut = true, holdT = 0, kick = 0, laugh = 0, breeze = 0; const go = { free: false };
    let still = 0;
    S.every.push((dt, t) => {
      S.st.score?.mix('p1', { cut: 560 * 2 ** (5.2 * smooth(clamp01(grab.t * 1.15))), vol: (0.95 - 0.10 * grab.t) * (1 - still) }, 0.09);      // two hands over your ears, too
      if (grab.t < 0.12 && !shut) { shut = true; notch++; S.st.sfx('ratchet'); } if (grab.t > 0.5 && shut) { shut = false; breeze = 1; }
      if (!wheel.grab.held) { tv += ((notch - turn) * 160 - tv * 21) * dt; turn += tv * dt; } else tv = 0; wheel.rotation.z = turn / n * 2 * PI;
      if (!grab.held && grab.t > 0.9 && grab.goal === null) { holdT += dt; if (holdT > (go.keep ?? 1.5)) { grab.goal = 0; holdT = 0; } } else if (grab.held) holdT = 0;
      kick = max(0, kick - dt * 0.55); feet.forEach((f, i) => { f.rotation.z = -(i ? 1 : -1) * 0.16 + sin(t * 21 + i * 2.4) * 0.22 * kick; f.position.y = 0.02 * kick * abs(sin(t * 17 + i)); });
      breeze *= Math.exp(-dt * 0.5); hang.forEach((g, i) => { g.rotation.y = sin(t * (1.1 + i * 0.23) + i) * (0.12 + 0.75 * breeze); g.rotation.z = sin(t * (1.9 + i * 0.31) + i * 2) * 0.09 * breeze; });
      void laugh;
    });
    const near = { p: [0.03, 0.36, 1.62], t: [0.32, 0.628, 0.28], f: [0.36, 0.5, 0.32], fov: 37, ap: 0.024 };
    return {
      grab, wheel, arms, async play(st) {
        const open = o => st.until(() => grab.t > 0.82, { hint: grab, auto: () => { grab.goal = 1; }, ...o }), closed = () => st.until(() => grab.t < 0.12, { auto: () => { grab.goal = 0; } });
        st.voice.ready('p1.*'); st.shot(p1.shot, 2.6); st.wait(2).then(() => st.shot(near, 7)); await st.wait(1.2); await st.say('p1.intro'); await st.wait(0.3); st.words.clear();
        await st.say('p1.find', { lines: [0, 1] }); grab.on = true; go.keep = 0.9; await open(); await st.wait(0.25); await st.say('p1.find', { lines: [1, 2] }); await closed(); await st.wait(0.2); st.words.clear();
        go.keep = 2.2; await st.say('p1.find', { lines: [2, 3] }); still = 1; await open(); still = 0; st.score?.once('boo', { vol: 0.55 }); kick = 1; st.eyes.shake = 0.8; st.say('p1.boo', { show: true }); st.sfx('boo'); await st.wait(1.7); st.words.clear(); await st.say('p1.find', { lines: [4, 7] }); await closed();
        await st.say('p1.more', { lines: [0, 1] }); still = 1; go.keep = 9; await open(); still = 0; st.score?.once('boo', { vol: 0.62 }); st.sfx('boo'); kick = 1; st.eyes.shake = 1; st.say('p1.boo2', { show: true }); await st.wait(1.3); st.words.clear();
        st.shot({ p: [-0.10, 0.22, 1.66], t: [0.10, 0.86, 0.18], fov: 42, ap: 0.02, roll: 0.24 }, 1.1); breeze = 1; kick = 1.4; st.sfx('tumble'); await st.say('p1.more', { lines: [2, 3] }); await st.wait(0.4); st.words.clear(); st.shot(near, 2.2); await st.wait(1.1); await st.say('p1.laugh', { show: true }); go.keep = 0; await st.wait(0.9); st.words.clear();
        await st.say('p1.back'); await st.wait(0.3); st.words.clear(); await st.say('p1.end', { lines: [0, 3], on: { feet: () => { kick = 1.6; }, everything: () => { kick = 2; st.eyes.shake = 0.8; } } });
        await closed(); grab.on = false; const k0 = notch; while (FACES[((notch) % n + n) % n] !== 'face-tender') { notch++; if (notch - k0 > n) break; } st.words.clear();
        await st.three('p1.you', { mark: '!', loud: 0.9, each: l => { kick = max(kick, l * 1.6); } }); grab.on = true; go.keep = 5; await open(); st.words.clear(); st.say('p1.boo4'); st.shot({ ...near, p: [0.12, 0.42, 1.34], fov: 32 }, 4); await st.wait(3.2); grab.on = true; go.keep = 1.5;
      },
    };
  },
};
void [thing, sheet, lerp, moon];
