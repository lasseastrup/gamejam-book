// Page 3. Bedtime. A book on the bed, and in the book a bed, and on the bed a
// book. Turn its pages; on page four the fox jumps up. Every time.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, star, ink, piece, reseed, rr, hole } from '../paper/sheet.js';
import { windowFrame, curtain, shelf, moon, cloud, hills, tree, pine, grass, stroke, curve, thing, panelled, at, lerp, sheet, belly } from '../paper/kit.js';
import { Mini } from '../paper/mini.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs } = Math, A = 78, W = 1.15, H = 0.76;

// ---- the bedroom. Built twice: once for you, and once, small, on the first page of your book
export function bedroom(S, { j, small = false, asleep = false } = {}) {
  const on = j ?? S.j, wx = -0.72, wy = 0.25, ww = 0.38, wh = 0.38, L = rect(W, H, -W / 2, 0), R = rect(W, H, W / 2, 0), win = windowFrame(ww, wh, { bars: [1, 1] }); L.holes = [hole(rect(ww, wh, wx, wy))]; reseed(83);
  const v = S.v({ z: -0.13, a: A, on }), skirt = s => cut(rect(W, 0.04, s * W / 2, 0), { z: 0.012, t: 0.018 }), stripes = s => small ? [] : Array.from({ length: 17 }, (_, i) => s * (0.05 + i * 0.07)).filter(x => abs(x - wx) > 0.27).map(x => cut(rect(0.027, H - 0.04, x, 0.04), { z: 0.0062, t: 0.001, flat: true, color: 0xf0e8db }));
  S.put(v.left, [cut(L), ...win.geos.map(g => at(g, wx, wy)), skirt(-1), ...stripes(-1), ...[-1, 1].flatMap(s => curtain(0.16, 0.52, { side: -s, tie: 0.30, n: small ? 3 : 5 }).map(g => at(g, wx + s * 0.255, wy - 0.07, 0.014))), cut(stroke([[wx - 0.30, wy + 0.45], [wx + 0.30, wy + 0.45]], 0.014), { z: 0.04, t: 0.012 })]);
  // the night: dark blue paper with holes pricked in it, and a gold moon
  const sky = rect(ww + 0.03, wh + 0.03, wx, wy - 0.015); S.put(v.left, [cut(sky, { color: ink.night, t: 0.003, z: -0.052 }), ...Array.from({ length: small ? 7 : 16 }, () => cut(star(rr(0.006, 0.014), 0.004, 4, wx + rr(-0.17, 0.17), wy + rr(0.06, 0.36)), { color: ink.gold, z: -0.046, t: 0.003 })), ...hills(ww + 0.02, 0.10, { seed: 3, color: 0x3a4a86 }).map(g => at(g, wx, wy - 0.01, -0.044))]);
  const lune = S.put(v.left, moon(0.052).map(g => at(g, wx + 0.075, wy + 0.215, -0.040)));
  S.put(v.right, [cut(R), skirt(1), ...stripes(1)]); S.put(v.right, shelf(0.46, ['books', 'jar', 'books', ''], { depth: 0.07, s: 1.0, seed: 8 }), { x: 0.86, y: 0.47, z: 0.004 });
  // bunting over the bed
  if (!small) S.put(v.right, Array.from({ length: 7 }, (_, i) => { const t = (i + 0.5) / 7; return at(cut(poly([[-0.030, 0], [0.030, 0], [0, -0.062]]), { t: 0.004 }), 0.06 + t * 0.52, 0.70 - 0.10 * t * (1 - t) * 4, 0.012, (t - 0.5) * 0.5); }));
  // ---- the bed: a raised floor, a headboard, a quilt
  const F = S.floor({ on, h: 0.15, l: 0.52, r: 0.66, z0: 0.05, z1: 0.735 }), D = 0.62, q = (w, s) => { const g = [cut(rect(w, D, s * w / 2, -0.735, 0.006), { t: 0.010 })]; if (!small) { const n = Math.round(w / 0.10), dx = w / n; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) g.push(cut(rect(dx * 0.86, 0.086, s * dx * (i + 0.5), -0.722 + k * 0.101, 0.014), { z: 0.007 + ((i + k) % 2) * 0.003, t: 0.007, seg: 3 })); } return g; };
  S.put(F.floorR, q(0.66, 1)); S.put(F.floorL, q(0.52, -1));
  const hang = (w, s) => [cut(poly([[0, 0.004], [s * w, 0.004], ...Array.from({ length: 9 }, (_, i) => [s * w * (1 - i / 8), -0.118 - (i % 2 ? 0.026 : 0)])]), { t: 0.007 })]; S.put(F.frontR, hang(0.66, 1)); S.put(F.frontL, hang(0.52, -1)); S.put(F.sideR, cut(rect(D, 0.145, D / 2 - 0.735, 0))); S.put(F.sideL, cut(rect(D, 0.145, 0.735 - D / 2, 0)));
  const hb = S.card(1, { on: F.top, z: 0.0, a: A }); S.put(hb, [cut(blob([[0.02, 0], [0.64, 0], [0.655, 0.24], [0.60, 0.31], [0.46, 0.33], [0.34, 0.385], [0.22, 0.33], [0.08, 0.31], [0.015, 0.24]]), { t: 0.016 }), cut(star(0.036, 0.016, 5, 0.34, 0.325), { z: 0.012 })]);
  const kc = S.card(1, { on: F.top, z: 0.082, a: A }), kid = {}; for (const id of small ? ['kid-awake'] : ['kid-awake', 'kid-asleep']) { kid[id] = S.put(kc, S.person(id, 0.44, { tint: ink.red, w: 0.9 }), { x: 0.335, y: -0.004 }); } if (!small) kid['kid-asleep'].visible = asleep;
  // ---- your mother, on her stool
  const mc = S.card(-1, { on, z: 0.30, a: A }), mum = S.put(mc, S.person('mum-read', 0.62, { tint: ink.rose }), { x: -0.74 });
  // ---- a lamp of paper on a small table, on her other side
  const lc = S.card(1, { on, z: 0.12, a: A }), lamp = S.put(lc, [cut(rect(0.24, 0.016, 0.95, 0.215, 0.004), { t: 0.014, z: 0.01 }), ...[-0.09, 0.09].map(x => cut(rect(0.018, 0.215, 0.95 + x, 0), {})), cut(blob([[0.905, 0.23], [0.995, 0.23], [0.975, 0.275], [0.96, 0.32], [0.94, 0.32], [0.925, 0.275]]), { z: 0.012 })]), shade = S.put(lc, [cut(poly([[-0.045, 0.12], [0.045, 0.12], [0.092, 0], [-0.092, 0]]), { color: ink.gold, thin: 2.4 }), cut(rect(0.188, 0.012, 0, -0.004, 0.004), { color: ink.gold, z: 0.004, thin: 2.4 })], { x: 0.95, y: 0.315, z: 0.014 }); shade.material = S.lampMat ?? shade.material;
  return { v, F, kid, mum, lamp, shade, lune, lc };
}

// ---- the little book's pages. Each is drawn at the size of a big page
const WOOD = S => { const j = S.j, V = (z, a, g) => S.v({ z, a }, g); S.put(S.R.g, grass(1.1, 0.05, { n: 50, seed: 5 }).map(g => at(g, 0.65, -0.5))); for (const [k, z, n, h] of [[0, -0.02, 9, 0.80], [1, 0.22, 8, 0.66], [2, 0.46, 7, 0.50]]) { reseed(20 + k); const g = [...hills(2.1, 0.12, { seed: 6 + k })]; for (let i = 0; i < n; i++) { const x = -0.95 + 1.9 * (i + 0.5) / n + rr(-0.05, 0.05); if (abs(x) < 0.07) continue; g.push(...((i * 7 + k) % 3 ? pine(h * rr(0.75, 1), { n: 4 }) : tree(h * rr(0.7, 0.9), { seed: i + k * 9 })).map(q => at(q, x, 0.05, 0.004))); } V(z, 72, g); } void j; };
const HILL = S => { for (const [k, z, h] of [[0, 0.0, 0.62], [1, 0.24, 0.42], [2, 0.48, 0.22]]) { const g = [cut(poly(Array.from({ length: 41 }, (_, i) => { const u = i / 40 * 2 - 1; return [u * 1.12, h * (1 - u * u) ** 1.3 + 0.03]; }).concat([[1.12, 0], [-1.12, 0]])), {})]; if (!k) g.push(...tree(0.34, { seed: 5 }).map(q => at(q, 0.17, h - 0.03, 0.004)), ...moon(0.10).map(q => at(q, -0.40, 0.44, -0.012))); else for (let i = 0; i < 9; i++) g.push(...grass(0.16, 0.05, { n: 6, seed: i + k * 11 }).map(q => at(q, -0.9 + i * 0.22, h * (1 - ((-0.9 + i * 0.22) / 1.12) ** 2) ** 1.3 + 0.02, 0.005))); S.v({ z, a: 72 }, g); } };
export const den = (S, deep, fox) => { const out = {}; for (let k = 0; k < 4; k++) { const h = 0.80 - k * 0.06, r = 0.15 + k * 0.055, o = poly(Array.from({ length: 41 }, (_, i) => { const u = i / 40 * 2 - 1; return [u * (1.0 + 0.03 * k), h * (1 - u * u) ** 0.9 + 0.02]; }).concat([[1.0, 0], [-1.0, 0]])); const c = new THREE.Shape(); c.moveTo(-r, 0.0); c.lineTo(-r, r * 0.9); c.absarc(0, r * 0.9, r, PI, 0, true); c.lineTo(r, 0); if (k) o.holes = [hole(poly([[-r, 0.02], [r, 0.02], ...Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI; return [cos(a) * r, r * 0.9 + sin(a) * r]; })]))]; S.v({ z: -0.06 + k * 0.15, a: 74 }, [cut(o, { color: k ? ink.white : 0x4a3a34 }), ...(k === 3 ? Array.from({ length: 8 }, (_, i) => { const x = -0.86 + i * 0.246; return abs(x) < r + 0.06 ? null : grass(0.20, 0.07, { n: 7, seed: 40 + i }).map(q => at(q, x, h * (1 - x * x) ** 0.9, 0.004)); }).filter(Boolean).flat() : [])]); } if (deep) { const c = S.card(1, { z: 0.02, a: 74 }); out.eyes = S.put(c, [-0.045, 0.045].map(x => cut(blob([[x - 0.02, 0.15], [x, 0.17], [x + 0.02, 0.15], [x, 0.135]]), { color: ink.gold })), { x: 0.085, stiff: true }); } void fox; return out; };
// the fox stands up with the fold, like everything else. Behind him is a strip, and when the page lies flat he slides up it
const FOXY = S => { const o = den(S, false, true), v = S.v({ z: 0.52, a: 72 }), g = S.bent(v, { y: 0.10, z: 0.020 }); for (const s of [-1, 1]) { const f = S.person('fox-jump', 1.02, { half: s, tint: ink.orange }); S.put(s < 0 ? v.left : v.right, cut(rect(0.05, 0.42, s * 0.025, 0), { z: 0.004 })); (s < 0 ? g.L : g.R).add(f); g.parts.push(f); } return { ...o, fox: g }; };

export const p3 = {
  hour: 20.7, light: { lamp: 0.85, lampAt: [1.75, 1.5, 0.75], lampAim: [0, 0.12, 0.2], lampCol: [1.5, 0.96, 0.52], sky: [0.085, 0.108, 0.190], sun: [0.15, 0.20, 0.36], az: -46, el: 38, expo: 1.32 },
  shot: { p: [0.0, 0.78, 2.25], t: [0.04, 0.30, 0.1], fov: 35, ap: 0.018 },
  build(S) {
    const B = bedroom(S), st = S.st; let foxY = 0, foxV = 0, foxR = 0, hop = 0; S.glow(B.shade, [0.85, 0.50, 0.20], 0.62);
    // ---- the little book: the first page holds this very room
    const tiny = s => { const b = bedroom(s, { small: true }); const g = [cut(rect(0.38, 0.51, 0.195, -0.705, 0.01), { t: 0.02 }), cut(rect(0.38, 0.51, -0.195, -0.705, 0.01), { t: 0.02 })]; s.put(b.F.floorR, [cut(rect(0.41, 0.55, 0.206, -0.725, 0.012), { color: ink.red, t: 0.016, z: 0.018 }), g[0].translate(0, 0, 0.034)]); s.put(b.F.floorL, [cut(rect(0.41, 0.55, -0.206, -0.725, 0.012), { color: ink.red, t: 0.016, z: 0.018 }), g[1].translate(0, 0, 0.034)]); return b; };
    const mini = new Mini(S, B.F.top, { z: 0.445, y: 0.022, k: 0.31, spreads: [tiny, WOOD, HILL, s => den(s, true), FOXY] }), fx = mini.sets[4].api, gl = S.glow(mini.sets[0].api.shade, [0.5, 0.3, 0.12], 0.2);
    let mode = 'leaf', u = 0; const M = 5;
    const leaf = S.grab({ sound: 'drag', noise: 4, reach: 0.20, wide: 1.25, stiff: 60, damp: 12, weight: 0.07, max: M, at: t => { const k = min(M - 1, Math.floor(leaf ? base : 0)); return mini.edge(clamp01(t - k), 0.14); }, spots: () => [0.21, 0.04, -0.14].map(z => mini.edge(clamp01(leaf.t - base), z)), rest: (t, v) => clamp01(t - base) + v * 0.2 > 0.35 ? base + 1 : base, set: t => { if (mode === 'leaf') mini.leaf(t); } }); let base = 0;
    const block = S.grab({ sound: 'drag', reach: 0.20, wide: 1.25, stiff: 46, damp: 11, weight: 0.08, at: t => mini.edge(t, 0.14), spots: () => [0.21, 0.04, -0.14].map(z => mini.edge(block.t, z)), rest: (t, v) => t + v * 0.2 > 0.5 ? 1 : 0, set: t => { if (mode === 'block') { u = t; mini.block(t); } } });
    let drowsy = 0;
    S.every.push((dt, t) => {
      st.score?.mix('p3', { cut: 240 * 2 ** (6.3 * (1 - st.gfx.look.lid)), vol: 0.95 - 0.40 * drowsy, rate: 1 - 0.055 * drowsy }, 0.15);      // the box runs down, and so do you
      const open = mode === 'leaf' ? clamp01(leaf.t - 4) : u, d = min(dt, 0.033); if (open > 0.965 && !hop) { hop = 1; foxV = 2.5; foxR = 0.10; st.sfx('fox'); if (S.open > 0.9) st.foxes.find(S.id, { quiet: true }); } if (open < 0.6) hop = 0;
      foxV -= 11 * d; foxY += foxV * d; if (foxY < 0) { foxY = 0; foxV = foxV < -0.5 ? -foxV * 0.36 : 0; } foxR *= Math.exp(-d * 3.4);
      const flat = clamp01((mini.joints[4].th - PI + 0.10) / 0.08) * clamp01((S.open - 0.9) / 0.1); fx.fox.position.y = 0.10 + foxY * flat; fx.fox.rotation.z = (sin(t * 2.2) * 0.02 + foxR * sin(t * 13)) * flat; B.mum.rotation.z = sin(t * 0.7) * 0.008; void gl;
    });
    S.tap(fx.fox, 0.13, () => { foxV = max(foxV, 2.5); foxR = 0.10; st.sfx('fox'); }, 0.12, () => hop > 0);
    // where the camera goes to be in front of the little bed as it was in front of this one
    const inside = (s, d = 1) => { const q = mini.joints[0].g, f = a => { const v = q.localToWorld(new THREE.Vector3(...a)); return [v.x, v.y - st.book.gut, v.z]; }; const p = f(s.p), t = f(s.t); return { ...s, p: p.map((x, i) => lerp(s.p[i], x, d)), t: t.map((x, i) => lerp(s.t[i], x, d)), ap: s.ap * lerp(1, 0.35, d) }; };
    const lid = (a, b, d) => st.tween(d, p => { st.gfx.look.lid = lerp(a, b, p); });
    return {
      B, mini, leaf, block, async play(st) {
        const near = { p: [-0.02, 1.14, 1.86], t: [-0.03, 0.25, 0.20], fov: 36, ap: 0.018 }, foxy = { p: [-0.10, 0.78, 1.62], t: [0.03, 0.36, 0.30], f: [0.02, 0.36, 0.55], fov: 33, ap: 0.026 };
        const turnTo = async k => { mode = 'leaf'; base = leaf.min = k - 1; leaf.max = leaf.lureTo = k; leaf.on = true; await st.until(() => leaf.t > k - 0.03 && !leaf.held, { hint: leaf, auto: () => { leaf.goal = k; } }); leaf.on = false; leaf.goal = null; leaf.move(k); base = k; st.sfx('leaf'); };
        const sweep = async to => { mode = 'block'; block.t = 1 - to; block.v = 0; block.lureTo = to; block.on = true; await st.until(() => (to ? block.t > 0.97 : block.t < 0.03) && !block.held, { hint: block, auto: () => { block.goal = to; } }); block.on = false; block.goal = null; block.move(to); st.sfx('leaf'); };
        const dive = async (after, blink) => { st.shot(inside(near, 0.9), 2.6); await st.wait(1.15); await lid(0, 1, blink * 0.5); after?.(); st.shot({ ...near, p: near.p.map((x, i) => x + (x - near.t[i]) * 0.55) }, 0); st.shot(near, 2.4); await st.wait(blink * 0.3); await lid(1, 0, blink * 0.8); };
        st.voice.ready('p3.*'); st.gfx.look.lid = 0; st.shot(p3.shot, 2.4); await st.wait(1.4); await st.say('p3.intro'); st.shot(near, 2.4); await st.wait(0.4); st.words.clear();
        await turnTo(1); await st.wait(0.7); await turnTo(2); await st.say('p3.mum.one', { show: true }); await turnTo(3); await st.say('p3.mum.two', { show: true }); await turnTo(4); await st.say('p3.mum.three', { show: true }); await st.wait(0.2);
        st.words.clear(); await turnTo(5); st.shot(foxy, 1.6); st.say('p3.kid.fox'); await st.wait(0.5); await st.say('p3.mum.read', { show: true }); await st.wait(0.4); st.words.clear(); await st.say('p3.fox'); await st.wait(0.5); st.words.clear();
        await st.yours.say({ mark: '.', keep: 'bed', actor: 'p3.kid' }); st.shot(near, 1.8); st.say('p3.again', { lines: [1, 2] }); await sweep(0); await st.say('p3.again', { lines: [2, 3] }); st.words.clear(); await dive(null, 0.7);
        await sweep(1); st.shot(foxy, 2); await st.say('p3.mum.five', { quiet: true }); await st.say('p3.words'); await st.wait(0.3); st.words.clear(); await st.say('p3.kid.sleepy', { show: true }); st.shot(near, 2); await sweep(0); st.words.clear();
        const dim = st.tween(5, p => { S.own = { ...p3.light, lamp: lerp(0.85, 0.42, p) }; drowsy = p; }); await dive(() => { B.kid['kid-awake'].visible = false; B.kid['kid-asleep'].visible = true; }, 1.9); void dim;
        st.say('p3.sleep', { lines: [0, 2] }); await sweep(1); st.shot({ ...foxy, p: [-0.16, 0.86, 1.80] }, 3); await st.wait(0.4); await st.say('p3.mum.sleepy', { quiet: true, vol: 0.9 }); await st.say('p3.sleep', { lines: [2, 5] }); await st.say('p3.mum.end', { quiet: true, vol: 0.9 });
        await st.wait(0.9); st.words.clear(); st.score?.drop('p3', 9); st.shot({ p: [-0.45, 1.55, 3.35], t: [0.05, 0.16, 0.05], fov: 34, ap: 0.012 }, 9); await st.say('p3.end'); await st.wait(1.2);
      },
    };
  },
};
void [put, ring, piece, stroke, curve, thing, panelled, sheet, belly, cloud, min, smooth];
