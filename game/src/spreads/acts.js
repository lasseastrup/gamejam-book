// The five cards between the acts. The words never change, the punctuation does.
import * as THREE from 'three';
import { cut, put, circ, poly, ring, ink, rr, rnd, reseed, piece, blob, rect } from '../paper/sheet.js';
import { honey, ballProfile, fern, sheet, stroke, curve, lerp, at, pine } from '../paper/kit.js';
import { clamp01, smooth } from '../core/light.js';
import { Ribbon, Coil } from '../paper/ribbon.js';
import { paper } from '../core/material.js';
import { between } from '../core/light.js';
import { Shade } from '../play/shade.js';
const { sin, cos, PI, max, min, abs, floor } = Math;

// A pleated fan that springs from the gutter: glued to both pages, folds up
// like an accordion. spread: how far round it goes (1 = flat on the pages either side)
function sunburst(S, { r = 1.15, n = 26, color = ink.white, tip = ink.gold, z = 0 }) {
  const rows = 5, cols = n * 2, pos = [], g = sheet(cols, rows, (u, v) => [u - 0.5, v, 0], { color, thin: 1.4, t: 0.004 }), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, base = P.array.slice(), k = P.count / 2, tc = new THREE.Color(tip);
  for (let i = 0; i < P.count; i++) { const v = base[i * 3 + 1]; if (v > 0.86) C.setXYZ(i, tc.r, tc.g, tc.b); pos.push([base[i * 3] + 0.5, v]); }
  const m = piece(g); m.frustumCulled = false; const f = { g: m, wide: 0, shake: 0, pose(K) { this.K = K; this.draw(); }, draw() {
    const open = (this.K?.th ?? PI) / PI, a = min(1, this.wide) * PI * 0.5 * open, dep = 0.085 * (1 - 0.72 * min(1, this.wide)) * open + 0.004, v3 = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const [u, v] = pos[i], fold = Math.round(u * cols) % 2 ? 1 : -1, t = (u - 0.5) * 2 * a, long = 1 + (Math.round(u * cols) % 4 === 0 ? 0.12 : 0) * v, q = lerp(0.10, r * long * (0.72 + 0.28 * min(1.25, this.wide)), v), side = i < k ? 1 : -1; P.setXYZ(i, sin(t) * q, cos(t) * q, z + fold * dep * (0.25 + 0.75 * v) + side * 0.002); v3.set(cos(t) * fold * dep * n / max(a, 0.05) * 0.9 / 3, 0, 0); const nx = fold > 0 ? 0 : 0; void nx; }
    P.needsUpdate = true; g.computeVertexNormals(); for (let i = k; i < P.count; i++) { /* the back looks the other way by itself */ } N.needsUpdate = true; } }; return f;
}

export const act1 = {
  hour: 8, light: { leaf: 0.2 },
  shot: { p: [0.0, 1.55, 2.98], t: [0, 0.47, -0.10], fov: 34, ap: 0.012 },
  build(S) {
    const fan = sunburst(S, { r: 1.02, n: 24, z: -0.32 }); S.j.items.push(fan); S.j.g.add(fan.g); fan.wide = 0.5;
    // the mark: a bar and a ball, sliced like a honeycomb so it can lie flat
    const bar = honey([[0.03, 0.30], [0.075, 0.32], [0.10, 0.42], [0.155, 0.98], [0.16, 1.05], [0.13, 1.10], [0.05, 1.125]], { n: 30, color: ink.red }), dot = honey(ballProfile(0.105, 0.03, 12), { n: 26, color: ink.red }); for (const m of [bar, dot]) S.round(m, { z: 0.05 });
    let kick = 0, vel = 0, goal = 0.5; S.every.push(dt => { vel += ((goal - fan.wide) * 90 - vel * 7.5) * dt; fan.wide += vel * dt; if (abs(vel) > 0.004) fan.draw(); kick *= Math.exp(-dt * 3.4); bar.rotation.z = sin(S.st.t * 34) * kick * 0.05; dot.rotation.z = -bar.rotation.z; bar.position.y = kick * 0.07 * abs(sin(S.st.t * 19)); });
    // a red tab spreads the fan, as wide as you pull it
    const tab = S.tab(1, { x: 0.40, y: -0.34, len: 0.28, w: 0.19, out: 0.12, reach: 0.2, weight: 0.10, rest: (t, v) => t + v * 0.2 > 0.55 ? 1 : 0, also: (t, d) => { goal = 0.5 + 0.30 * t; if (floor(t * 14) !== floor((t - d) * 14)) S.st.sfx('ratchet', { vol: 0.22 }); } }), g = tab.grab;
    return { tab, states: { wide: () => { g.move(1); fan.wide = 0.93; goal = 0.93; vel = 0; fan.draw(); } }, async play(st) {
      st.voice.ready('act1.*', 'p1.*'); st.shot(act1.shot, 2.4); await st.wait(1.1); const said = st.say('act1.say'); await st.wait(0.7); await st.reach(g, 1, { d: 1.1 }); g.on = false; g.goal = 1; st.hands.drop(); st.sfx('fan'); await said; st.words.clear();
      vel += 4; await st.three('act1.card', { mark: '!', loud: 0.9, answer: 'm1', each: (l, p) => { goal = 0.80 + 0.22 * p; kick = max(kick, l); st.eyes.shake = max(st.eyes.shake, l * 0.6); } });
      goal = 1.0; kick = 1.4; st.eyes.shake = 1.2; await st.wait(1.7); goal = 0.93; await st.wait(0.4);
    } };
  },
};
// ---- Act II: a wood of ferns, and one of them is a question
export const act2 = {
  hour: 9.2, light: { az: -62, el: 27, leaf: 0.5, sun: [1.5, 1.22, 0.80], sky: [0.40, 0.46, 0.46], expo: 1.05 },
  shot: { p: [0.0, 1.0, 2.7], t: [0.05, 0.42, 0], fov: 34, ap: 0.016 },
  build(S) {
    reseed(41); const rows = [[-0.42, 1.02, 7, 0.0], [-0.16, 0.80, 6, 0.4], [0.40, 0.46, 7, 0.2], [0.62, 0.30, 8, 0.5]], sway = [], GREEN = [[0xa9c7a6, 0x9dbf9f, 0xb6cfa9], [0x93b98f, 0xa5c493, 0x88b08d], [0xb4cd93, 0xa3c289, 0xc3d6a0], [0xc9dba6, 0xb8d09a, 0xd3e0b0]], MOSS = [0xc3d6bd, 0xb4ccaa, 0xc9daae, 0xdbe6c0];
    rows.forEach(([z, h, n, o], k) => { const v = S.v({ z, a: 98 }); S.across(v, [cut(poly([[-1.16, 0], [1.16, 0], [1.16, 0.03], [0.6, 0.055], [0, 0.03], [-0.6, 0.06], [-1.16, 0.03]]), { thin: 0.5, color: MOSS[k] })]); for (let i = 0; i < n; i++) { const x = (i + 0.5 + o * 0.3) / n * 2.16 - 1.08; if (abs(x) < 0.09 || (k > 0 && x > 0.05 && x < 0.62)) continue; const s = x < 0 ? 1 : -1, f = piece(fern(h * rr(0.62, 1), { open: rr(0.05, 0.55), side: s * (rnd() < 0.8 ? 1 : -1), leaves: 11, w: 0.026, color: GREEN[k][(i * 2 + k) % 3] })); const g = new THREE.Group(); g.add(f); S.put(x < 0 ? v.left : v.right, g, { x, y: 0.02, z: 0.006 + (i % 2) * 0.008, rz: rr(-0.14, 0.14) }); sway.push([g, g.rotation.z, rr(0, 6), k]); } });
    // the red one is wound up tight. A question uncoils it: stem, elbow, and the hook over the top
    const c = S.card(1, { z: -0.27, a: 98 }), g = new THREE.Group(), X = 0.34; S.put(c, cut(rect(0.16, 0.03, X, 0))); S.put(c, g, { x: X, y: 0.0, z: 0.012 }); const dot = honey(ballProfile(0.062, 0, 12), { n: 22, color: ink.red }); dot.press(1); S.put(c, dot, { x: X, y: 0.02, z: 0.052 }); S.press = S.press.filter(q => q !== dot);
    let mesh = null, now = -1, open = 0, goal = 0, vel = 0, lift = 0; const ss = q => { q = max(0, min(1, q)); return q * q * (3 - 2 * q); }; const draw = k => { if (abs(k - now) < 0.004) return; now = k; const w = max(0, 1 - k), N = 90, L = lerp(1.24, 1.34, w), p = [[0, 0]]; let x = 0, y = 0; for (let i = 1; i <= N; i++) { const t = i / N, u = max(0, (t - 0.26) / 0.74), e = lerp(0.62, 1.30, w), a = t < 0.13 ? PI / 2 : u <= 0 ? lerp(PI / 2, e, ss((t - 0.13) / 0.13)) : e + lerp((PI + 0.42) * u, (PI * 5.6) * u ** 1.7, w), q = L / N * lerp(1, 0.10 + 0.90 * (1 - u) ** 1.2, w); x += cos(a) * q; y += sin(a) * q; p.push([x, y]); }
      const geo = cut(stroke(p, 0.066, { w1: lerp(0.052, 0.030, w) }), { color: ink.red, t: 0.016 }), lf = []; for (let i = 5; i < 24; i += 6) for (const m of [-1, 1]) lf.push(at(cut(blob([[0, 0], [0.03, 0.013], [0.072, 0.0], [0.03, -0.010]]), { color: ink.red, t: 0.004 }), p[i][0], p[i][1], 0.0, Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) + m * 0.9)); const q = piece([geo, ...lf]); if (mesh) { mesh.geometry.dispose(); mesh.geometry = q.geometry; } else { mesh = q; g.add(q); } };
    draw(0); g.position.y = 0.185; S.every.push((dt, t) => { vel += ((goal - open) * 60 - vel * 8) * dt; open += vel * dt; draw(max(0, min(1.08, open))); lift = max(0, lift - dt); g.rotation.z = sin(t * 1.1) * 0.02 + vel * 0.02; for (const [q, r, o, k] of sway) q.rotation.z = r + sin(t * (0.6 + k * 0.13) + o) * 0.018 + lift * 0.05 * sin(t * 9 + o); });
    // it is wound up over a thread, and the thread ends in a red tab right in front of it: pull, and it unrolls
    const tab = S.tab(1, { x: 0.13, y: -0.115, dir: 0, len: 0.27, w: 0.17, out: 0.12, reach: 0.2, weight: 0.11, rest: (t, v) => t + v * 0.2 > 0.55 ? 1 : 0, also: (t, d) => { goal = t; if (floor(t * 12) !== floor((t - d) * 12)) S.st.sfx('ratchet', { vol: 0.18 }); } }), G = tab.grab;
    return { tab, states: { asked: () => { G.move(1); open = goal = 1; vel = 0; draw(1); } }, async play(st) {
      st.voice.ready('act2.*', 'p4.*'); st.shot(act2.shot, 2.6); st.wait(1.6).then(() => st.shot({ p: [0.12, 0.96, 2.35], t: [0.20, 0.36, 0], f: [0.34, 0.4, 0.05], fov: 34, ap: 0.020 }, 6)); await st.wait(1.0); const said = st.say('act2.say'); await st.wait(0.7);
      await st.reach(G, 1, { d: 1.5 }); G.on = false; G.goal = 1; st.hands.drop(); await said; await st.wait(0.35); st.words.clear(); lift = 0.8; st.sfx('fan'); await st.three('act2.card', { mark: '?', answer: 'm2', each: l => { lift = max(lift, l); } }); await st.wait(1.8);
    } };
  },
};
// ---- from here on every mark is one strip of red paper, standing on its edge
// Act III: an empty white page, and the question from before. Wind it up, and it's a full stop
const HOOK = (() => { const p = [[0, 0]]; let x = 0, y = 0; const N = 120, L = 1.34; for (let i = 1; i <= N; i++) { const t = i / N, u = max(0, (t - 0.28) / 0.72), a = t < 0.13 ? PI / 2 : u <= 0 ? lerp(PI / 2, 0.62, smooth(min(1, (t - 0.13) / 0.15))) : 0.62 + (PI + 0.62) * u; x += cos(a) * L / N; y += sin(a) * L / N; p.push([x, y]); } return p; })();
export const act3 = {
  hour: 8, light: { az: -70, el: 40, leaf: 0, sun: [0.42, 0.44, 0.48], sky: [0.66, 0.68, 0.73], room: [0.42, 0.44, 0.49], expo: 1.02, bloom: 0.03, vig: 0.36, sat: 0.95 },
  shot: { p: [0.42, 1.22, 2.50], t: [0.0, 0.52, 0], fov: 34.5, ap: 0.016 },
  build(S) {
    const g = S.pin({ z: 0, y: 0.006, w: 0.26, low: 0.10, R: 0.11, top: 0.40 }), r = new Ribbon(HOOK, { deep: 0.16, foot: 0.052, pitch: 0.0145 }); g.add(r.g); g.parts.push(r.g); S.press.push(r); 
    let k = 0, sw = 0, sv = 0, roll = 0; const wind = S.grab({ min: 0, max: 1, reach: 0.26, wide: 1.4, weight: 0.14, rest: (t, v) => t + v * 0.25 > 0.62 ? 1 : 0, stiff: 14, damp: 7, at: t => { const u = 1 - t, q = r.at(r.L * u); return S.w(g, q[0], q[1] + 0.06, 0); }, set: (t, d) => { k = t; sv += d * 1.2; if (Math.floor(t * 26) !== Math.floor((t - d) * 26)) S.st.sfx('ratchet', { vol: 0.2 }); } });
    S.every.push((dt, t) => { sv += (-sw * 60 - sv * 5) * dt; sw += sv * dt; const q = clamp01(k), e = q * q * (3 - 2 * q); if (abs(sw) > 1e-4 || e !== r.k) r.draw(e, (sw + sin(t * 0.9) * 0.006) * (1 - q)); roll *= Math.exp(-dt * 1.6); r.g.rotation.z = 0; r.g.position.x = lerp(0, r.R, smooth(clamp01((e - 0.8) / 0.2))) + sin(t * 5) * roll * 0.02; });
    return { wind, r, states: { rolled: () => { wind.move(1); r.draw(1); } }, async play(st) {
      st.voice.ready('act3.*', 'p7.*'); st.shot(act3.shot, 3.0); await st.wait(1.8); await st.say('act3.change'); await st.wait(0.2); await st.reach(wind, 1, { d: 2.4 }); wind.on = false; st.hands.drop(); wind.goal = 1; await st.until(() => wind.t > 0.985, { auto: () => {} }); roll = 1; st.sfx('settle', { vol: 0.4 }); st.shot({ p: [0.16, 0.66, 1.75], t: [0.0, 0.17, 0], f: [0, 0.08, 0.05], fov: 31, ap: 0.022 }, 4.5); await st.wait(1.6); st.words.clear();
      await st.three('act3.card', { mark: '.', answer: 'm3' }); await st.wait(3.2);
    } };
  },
};

// Act IV: the full stop, lying on an empty page. Somebody small takes the loose end of it and pulls
const PALE = { az: -136, el: 33, leaf: 0, size: 0.030, sun: [0.92, 0.90, 0.86], sky: [0.50, 0.53, 0.59], room: [0.46, 0.47, 0.50], expo: 1.0, bloom: 0.03, vig: 0.38, sat: 0.96 };
const MORN = { ...PALE, el: 27, leaf: 0.62, sun: [2.05, 1.62, 1.04], sky: [0.42, 0.47, 0.54], room: [0.74, 0.65, 0.52], bloom: 0.07, sat: 1.06 };
export const act4 = {
  hour: 9, light: PALE, shot: { p: [0.10, 0.95, 1.39], t: [0.585, 0.05, -0.345], fov: 35, ap: 0.018 },
  build(S) {
    const st = S.st, page = S.R.g, H = [0.72, 0.27], R = 0.235, tail = curve([[R, 0], [R * 0.99, -0.12], [0.175, -0.31], [0.045, -0.49], [-0.14, -0.61], [-0.30, -0.655]]), com = new Coil(tail, { R, pitch: 0.0215, deep: 0.125 });
    // where it will lie is pressed into the paper already, white in white
    S.put(page, [cut(circ(R + 0.045, H[0], H[1]), { t: 0.003, z: 0.002, seg: 60 }), cut(stroke(tail.map(([x, y]) => [x + H[0], y + H[1]]), 0.11, { w1: 0.05, round: true }), { t: 0.003, z: 0.002 })]);
    const box = new THREE.Group(); box.position.set(H[0], H[1], 0.005); box.add(com.g); page.add(box); S.press.push(com); com.g.userData.noCheck = true;
    // the one who does it
    const h = 0.42, hand = [0.028, h * 0.515], kid = S.prop(1, { x: 0.9, y: 0, h, w: 0.24, lean: 1.22, turn: -0.10 }), f = S.person('grandkid-pull', h, { flip: true, tint: 0x7fb2d9, deep: 0.9 }); kid.up.add(f); f.traverse(o => { o.userData.noCheck = true; });
    let k = 0.06, tug = 0, bob = 0, day = 0, wob = 0; const g = S.grab({ t: 0.06, min: 0.06, max: 1, reach: 0.24, wide: 1.3, weight: 0.17, stiff: 30, damp: 9, rest: 'stay', at: t => { const p = com.at(com.T * t); return page.localToWorld(new THREE.Vector3(H[0] + p[0], H[1] + p[1], 0.19)); }, set: (t, d) => { if (Math.floor(t * 22) !== Math.floor((t - d) * 22)) st.sfx('ratchet', { vol: 0.16 }); tug = min(1, tug + abs(d) * 9); k = t; } });
    const place = () => { const a = kid.up.rotation.x, q = kid.turn, sz = com.g.scale.z, hy = hand[1] * cos(a); com.draw(k, max(0.02, hand[1] * sin(a) / max(0.05, sz)), wob); const [x, y] = com.tip; kid.position.set(H[0] + x - (cos(q) * hand[0] - sin(q) * hy), H[1] + y - (sin(q) * hand[0] + cos(q) * hy), 0.006 + abs(bob) * 0.10); };
    S.press.push({ press: place }); S.every.push((dt, t) => { tug *= Math.exp(-dt * 3.2); bob *= Math.exp(-dt * 2.4); const open = S.open > 0.99 ? 1 : 0; kid.lean = lerp(1.24, 1.02, smooth(clamp01(k * 1.4 - 0.4))) - 0.18 * tug - 0.03 * sin(t * 2.1) * (1 - k) * open; kid.turn = lerp(-0.16, 0.20, k) + 0.05 * sin(t * 9) * tug; kid.set(); wob = 0.006 * tug * sin(t * 23); if (open) place(); S.own = day > 0 ? between(PALE, MORN, smooth(day)) : PALE; });
    const shade = new Shade(S, 'buns');
    return { g, com, shade, states: { out: () => { g.min = 0; g.move(1); } }, stand: q => { g.move(q); day = q > 0.9 ? 1 : 0; }, async play(st) {
      st.voice.ready('act4.*', 'p11.*'); st.eyes.face = () => f.localToWorld(new THREE.Vector3(0, h * 0.78, 0.04)); st.shot(act4.shot, 2.6); await st.wait(1.5); await st.say('act4.comma', { lines: [0, 2] }); await st.wait(0.5);
      shade.come([-0.16, 0.42], 2.6); st.wait(1.3).then(() => { st.sfx('bump', { vol: 0.7 }); st.eyes.shake = 0.55; }); st.shot({ p: [0.24, 1.42, 1.74], t: [0.52, 0.0, -0.165], fov: 38, ap: 0.010 }, 3.4); await st.say('act4.comma', { lines: [2, 3] });
      const s = st.say('act4.comma', { lines: [3, 5] }); await st.wait(1.2); await st.reach(g, 1, { d: 3.0 }); g.on = false; g.goal = null; g.move(1); st.hands.drop(); bob = 1; st.sfx('catch', { vol: 0.6 }); st.tween(3.2, p => { day = p; }); await s;
      st.shot({ p: [0.50, 2.30, 1.16], t: [0.53, 0, 0.13], fov: 38, ap: 0.006 }, 3.4); await st.wait(0.5); await st.say('act4.comma', { lines: [5, 6] }); await st.wait(1.1); st.words.clear();
      await st.three('act4.card', { mark: ',', answer: 'm4', each: l => { bob = max(bob, l * 0.6); } }); st.shot({ p: [0.12, 1.20, 1.90], t: [0.46, 0.06, 0.02], fov: 36, ap: 0.012 }, 4); await st.wait(0.3); await st.say('act4.comma', { lines: [6, 8] }); shade.away(); await st.wait(1.0); st.eyes.face = null;
    } };
  },
};
// Act V: three full stops in a row, and a fourth in the sky. The sun goes down as slowly as you pull it, and they light up, one for every word
const LATE = { az: -76, el: 21, leaf: 0, size: 0.030, sun: [2.1, 1.30, 0.62], sky: [0.30, 0.29, 0.35], room: [0.60, 0.42, 0.30], expo: 1.0, bloom: 0.08, vig: 0.42, sat: 1.05 };
const LOW5 = { ...LATE, el: 8, sun: [1.35, 0.52, 0.20], sky: [0.20, 0.19, 0.28], room: [0.32, 0.20, 0.18] };
const DUSK = { ...LATE, el: 6, sun: [0.03, 0.02, 0.03], sky: [0.070, 0.088, 0.165], room: [0.055, 0.065, 0.12], bloom: 0.16, vig: 0.50 };
export const act5 = {
  hour: 19, light: LATE, shot: { p: [0.0, 0.98, 2.80], t: [0.0, 0.30, 0.0], fov: 33, ap: 0.014 },
  build(S) {
    const st = S.st, lamps = [], R = 0.135, len = PI * R * R / 0.0145; [-0.62, 0, 0.62].forEach((x, i) => {
      const r = new Ribbon([[0, 0], [0, len]], { deep: 0.17, pitch: 0.0145, n: 420, t: 0.0055, mat: paper({ thin: 0.85 }) }); r.draw(1); const rr0 = r.R, o = new THREE.Group(); o.add(r.g); r.g.position.x = -r.end[0]; let host;
      if (x) { const p = S.prop(x > 0 ? 1 : -1, { x, y: -0.04 + i * 0.0, h: 2 * rr0, lean: PI / 2, z: 0.004 }); p.up.add(o); host = p; } else { const p = S.pin({ z: 0.04, y: 0.004, w: rr0, low: 0.06, R: rr0 }); p.add(o); p.parts.push(o); host = p; } if (x) S.press.push({ press: s => { o.scale.z = max(0.05, s); } });
      const heart = new THREE.Group(); heart.position.set(0, rr0, 0.10); o.add(heart); const gl = S.glow(heart, [0, 0, 0], 1.15); lamps.push({ r, o, gl, host, k: 0, goal: 0 });
    });
    // the sun is held up by an arm of paper, on a rivet behind the hills. You bring it down
    const sky = S.card(-1, { z: -0.60, a: 97 }), RX = -0.30, RY = 0.085, AL = 0.53; S.put(sky, cut(rect(0.30, 0.13, RX, 0, 0.02)));
    const ridge = curve([[1.15, 0.045], [0.94, 0.10], [0.66, 0.225], [0.40, 0.165], [0.10, 0.145], [-0.18, 0.215], [-0.44, 0.255], [-0.70, 0.305], [-0.86, 0.322], [-1.01, 0.225], [-1.15, 0.06]]), hill = S.v({ z: -0.47, a: 97 }, [cut(poly([[-1.15, 0], [1.15, 0], ...ridge]), { color: 0xbccbb0 }), ...[[0.60, 0.205, 0.13], [0.68, 0.205, 0.17], [0.76, 0.185, 0.11]].flatMap(([x, y, h]) => pine(h, { n: 4, color: 0x86a98f }).map(g => at(g, x, y - 0.012, 0.004)))]); void hill;
    const sun = S.pivot(sky, { at: [RX, RY, 0.012], from: 1.36 - PI / 2, to: PI - 0.09 - PI / 2, handle: [0, AL, 0], sound: 'drag', reach: 0.2, wide: 1.25, weight: 0.20, also: t => { dg = t; } }), disc = new THREE.Group(); disc.position.set(0, AL, 0.006); sun.add(piece([cut(rect(0.030, AL, 0, 0, 0.010), { t: 0.005 })]), disc); disc.add(piece([cut(circ(0.128, 0, 0), { color: ink.red, t: 0.010, seg: 40, thin: 1.6 }), cut(ring(0.128, 0.012, 0, 0), { color: ink.red, z: 0.006, t: 0.004, seg: 40 })])); const sg = S.glow(disc, [0.9, 0.30, 0.10], 0.55), G = sun.grab;
    let day = 0, dg = 0; S.every.push((dt, t) => { sg.k = 1 - smooth(clamp01(G.t * 1.5 - 0.3)); lamps.forEach((l, i) => { const on = G.t > (i + 0.62) / 3 ? 1 : 0; if (on && !l.goal && G.on) { S.st.score?.box?.([69, 71, 69][i], 0.5, { wet: 0.7 }); three?.spans[i].classList.add('on'); } if (G.on) l.goal = on; }); day += (dg - day) * min(1, dt * 1.5); S.own = day < 0.5 ? between(LATE, LOW5, smooth(day * 2)) : between(LOW5, DUSK, smooth(day * 2 - 1)); lamps.forEach((l, i) => { l.k += (l.goal - l.k) * min(1, dt * 2.2); const f = l.k * (1 + 0.05 * sin(t * 3.1 + i * 2) + 0.03 * sin(t * 7.7 + i)); l.r.g.material.uniforms.uGlowIn.value.setRGB(1.9 * f, 9.5 * f, 3.2 * f); l.gl.col[0] = 1.05 * f; l.gl.col[1] = 0.42 * f; l.gl.col[2] = 0.17 * f; }); });
    let three = null; return { lamps, sun, states: { set: () => { G.move(1); } }, stand: (a, b) => { dg = day = a; G.move(a); lamps.forEach((l, i) => { l.k = l.goal = clamp01(b * 3 - i); }); }, async play(st) {
      st.voice.ready('act5.*', 'p13.*'); st.shot(act5.shot, 3.0); await st.wait(1.8); await st.say('act5.say'); await st.wait(0.3); st.words.clear(); st.shot({ p: [0.0, 0.76, 2.72], t: [-0.02, 0.33, 0.0], fov: 32, ap: 0.014 }, 5);
      // the words come as slowly as the lights do
      three = st.words.line([['one…', ''], ['more…', ''], ['time…', '']], false, true); await st.reach(G, 1, { d: 5 }); G.on = false; G.goal = 1; st.hands.drop(); for (const s of three.spans) s.classList.add('on'); for (const q of lamps) q.goal = 1; await st.wait(0.5); st.score?.once('m5'); await st.three('act5.card', { quiet: true, notes: false, rate: 0.84 }); three = null; await st.wait(2.9);
    } };
  },
};
void [put, ring, clamp01];
