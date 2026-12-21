// The five cards between the acts. The words never change, the punctuation does.
import * as THREE from 'three';
import { cut, put, circ, poly, ring, ink, rr, rnd, reseed, piece, blob, rect } from '../paper/sheet.js';
import { honey, ballProfile, fern, sheet, stroke, curve, lerp, at } from '../paper/kit.js';
import { clamp01, smooth } from '../core/light.js';
import { Ribbon } from '../paper/ribbon.js';
const { sin, cos, PI, max, min, abs } = Math;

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
  shot: { p: [0.0, 1.55, 2.9], t: [0, 0.52, -0.15], fov: 34, ap: 0.014 },
  build(S) {
    const fan = sunburst(S, { r: 1.02, n: 24, z: -0.32 }); S.j.items.push(fan); S.j.g.add(fan.g); fan.wide = 0.5;
    // the mark: a bar and a ball, sliced like a honeycomb so it can lie flat
    const bar = honey([[0.03, 0.30], [0.075, 0.32], [0.10, 0.42], [0.155, 0.98], [0.16, 1.05], [0.13, 1.10], [0.05, 1.125]], { n: 30, color: ink.red }), dot = honey(ballProfile(0.105, 0.03, 12), { n: 26, color: ink.red }); for (const m of [bar, dot]) S.round(m, { z: 0.05 });
    let kick = 0, vel = 0, goal = 0.5; S.every.push(dt => { vel += ((goal - fan.wide) * 90 - vel * 7.5) * dt; fan.wide += vel * dt; if (abs(vel) > 0.004) fan.draw(); kick *= Math.exp(-dt * 3.4); bar.rotation.z = sin(S.st.t * 34) * kick * 0.05; dot.rotation.z = -bar.rotation.z; bar.position.y = kick * 0.07 * abs(sin(S.st.t * 19)); });
    return { async play(st) {
      st.voice.ready('act1.*', 'p1.*'); st.shot(act1.shot, 2.4); await st.wait(1.1); await st.say('act1.say'); st.words.clear();
      const r = await st.yours.say({ mark: '!', loud: true, keep: 'first', actor: 'act1.card', each: (l, p) => { goal = 0.5 + 0.28 * p + 0.25 * l; kick = max(kick, l); st.eyes.shake = max(st.eyes.shake, l * 0.6); } });
      goal = 0.86 + 0.16 * r.loud; kick = 0.6 + r.loud; vel += 6 * r.loud; st.eyes.shake = 0.7 + r.loud; st.sfx('fan'); await st.wait(1.7); goal = 0.93; await st.wait(0.4);
    } };
  },
};
const blankAct = hour => ({ hour, build: () => ({}), play: st => st.wait(0.4) });
// ---- Act II: a wood of ferns, and one of them is a question
export const act2 = {
  hour: 9.2, light: { az: -62, el: 27, leaf: 0.5, sun: [1.5, 1.22, 0.80], sky: [0.40, 0.46, 0.46], expo: 1.05 },
  shot: { p: [0.0, 1.0, 2.7], t: [0.05, 0.42, 0], fov: 34, ap: 0.016 },
  build(S) {
    reseed(41); const rows = [[-0.42, 1.02, 7, 0.0], [-0.16, 0.80, 6, 0.4], [0.40, 0.46, 7, 0.2], [0.62, 0.30, 8, 0.5]], sway = [];
    rows.forEach(([z, h, n, o], k) => { const v = S.v({ z, a: 98 }); S.across(v, [cut(poly([[-1.16, 0], [1.16, 0], [1.16, 0.03], [0.6, 0.055], [0, 0.03], [-0.6, 0.06], [-1.16, 0.03]]), { thin: 0.5 })]); for (let i = 0; i < n; i++) { const x = (i + 0.5 + o * 0.3) / n * 2.16 - 1.08; if (abs(x) < 0.09 || (k > 0 && x > 0.05 && x < 0.62)) continue; const s = x < 0 ? 1 : -1, f = piece(fern(h * rr(0.62, 1), { open: rr(0.05, 0.55), side: s * (rnd() < 0.8 ? 1 : -1), leaves: 11, w: 0.026 })); const g = new THREE.Group(); g.add(f); S.put(x < 0 ? v.left : v.right, g, { x, y: 0.02, z: 0.006 + (i % 2) * 0.008, rz: rr(-0.14, 0.14) }); sway.push([g, g.rotation.z, rr(0, 6), k]); } });
    // the red one is wound up tight. A question uncoils it: stem, elbow, and the hook over the top
    const c = S.card(1, { z: -0.27, a: 98 }), g = new THREE.Group(), X = 0.34; S.put(c, cut(rect(0.16, 0.03, X, 0))); S.put(c, g, { x: X, y: 0.0, z: 0.012 }); const dot = honey(ballProfile(0.062, 0, 12), { n: 22, color: ink.red }); S.put(c, dot, { x: X, y: 0.02, z: 0.03, stiff: true }); S.press.push(dot);
    let mesh = null, now = -1, open = 0, goal = 0, vel = 0, lift = 0; const ss = q => { q = max(0, min(1, q)); return q * q * (3 - 2 * q); }; const draw = k => { if (abs(k - now) < 0.004) return; now = k; const w = max(0, 1 - k), N = 90, L = lerp(1.24, 1.34, w), p = [[0, 0]]; let x = 0, y = 0; for (let i = 1; i <= N; i++) { const t = i / N, u = max(0, (t - 0.26) / 0.74), e = lerp(0.62, 1.30, w), a = t < 0.13 ? PI / 2 : u <= 0 ? lerp(PI / 2, e, ss((t - 0.13) / 0.13)) : e + lerp((PI + 0.42) * u, (PI * 5.6) * u ** 1.7, w), q = L / N * lerp(1, 0.10 + 0.90 * (1 - u) ** 1.2, w); x += cos(a) * q; y += sin(a) * q; p.push([x, y]); }
      const geo = cut(stroke(p, 0.066, { w1: lerp(0.052, 0.030, w) }), { color: ink.red, t: 0.016 }), lf = []; for (let i = 5; i < 24; i += 6) for (const m of [-1, 1]) lf.push(at(cut(blob([[0, 0], [0.03, 0.013], [0.072, 0.0], [0.03, -0.010]]), { color: ink.red, t: 0.004 }), p[i][0], p[i][1], 0.0, Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) + m * 0.9)); const q = piece([geo, ...lf]); if (mesh) { mesh.geometry.dispose(); mesh.geometry = q.geometry; } else { mesh = q; g.add(q); } };
    draw(0); g.position.y = 0.185; S.every.push((dt, t) => { vel += ((goal - open) * 60 - vel * 8) * dt; open += vel * dt; draw(max(0, min(1.08, open))); lift = max(0, lift - dt); g.rotation.z = sin(t * 1.1) * 0.02 + vel * 0.02; for (const [q, r, o, k] of sway) q.rotation.z = r + sin(t * (0.6 + k * 0.13) + o) * 0.018 + lift * 0.05 * sin(t * 9 + o); });
    return { async play(st) {
      st.voice.ready('act2.*', 'p4.*'); st.shot(act2.shot, 2.6); st.wait(1.6).then(() => st.shot({ p: [0.12, 0.80, 2.35], t: [0.20, 0.38, 0], f: [0.34, 0.5, 0.05], fov: 34, ap: 0.022 }, 6)); await st.wait(1.0); await st.say('act2.say'); st.words.clear();
      await st.yours.say({ mark: '?', keep: 'question', actor: 'act2.card', each: (l, p) => { goal = max(goal, p * 0.9); lift = max(lift, l); } }); goal = 1; lift = 0.8; st.sfx('fan'); await st.wait(1.8);
    } };
  },
};
// ---- from here on every mark is one strip of red paper, standing on its edge
// Act III: an empty white page, and the question from before. Wind it up, and it's a full stop
const HOOK = (() => { const p = [[0, 0]]; let x = 0, y = 0; const N = 120, L = 1.34; for (let i = 1; i <= N; i++) { const t = i / N, u = max(0, (t - 0.28) / 0.72), a = t < 0.13 ? PI / 2 : u <= 0 ? lerp(PI / 2, 0.62, smooth(min(1, (t - 0.13) / 0.15))) : 0.62 + (PI + 0.62) * u; x += cos(a) * L / N; y += sin(a) * L / N; p.push([x, y]); } return p; })();
export const act3 = {
  hour: 8, light: { az: -70, el: 40, leaf: 0, sun: [0.42, 0.44, 0.48], sky: [0.66, 0.68, 0.73], room: [0.42, 0.44, 0.49], expo: 1.02, bloom: 0.03, vig: 0.36, sat: 0.95 },
  shot: { p: [0.42, 1.22, 2.45], t: [0.0, 0.42, 0], fov: 32, ap: 0.016 },
  build(S) {
    const g = S.pin({ z: 0, y: 0.006, w: 0.26, low: 0.10, R: 0.11 }), r = new Ribbon(HOOK, { deep: 0.16, foot: 0.052, pitch: 0.0145 }); g.add(r.g); g.parts.push(r.g); S.press.push(r); 
    let k = 0, sw = 0, sv = 0, roll = 0; const wind = S.grab({ min: 0, max: 1, reach: 0.26, wide: 1.4, weight: 0.14, rest: (t, v) => t + v * 0.25 > 0.62 ? 1 : 0, stiff: 14, damp: 7, at: t => { const u = 1 - t, q = r.at(r.L * u); return S.w(g, q[0], q[1] + 0.06, 0); }, set: (t, d) => { k = t; sv += d * 1.2; if (Math.floor(t * 26) !== Math.floor((t - d) * 26)) S.st.sfx('ratchet', { vol: 0.2 }); } });
    S.every.push((dt, t) => { sv += (-sw * 60 - sv * 5) * dt; sw += sv * dt; const q = clamp01(k), e = q * q * (3 - 2 * q); if (abs(sw) > 1e-4 || e !== r.k) r.draw(e, (sw + sin(t * 0.9) * 0.006) * (1 - q)); roll *= Math.exp(-dt * 1.6); r.g.rotation.z = 0; r.g.position.x = lerp(0, r.R, smooth(clamp01((e - 0.8) / 0.2))) + sin(t * 5) * roll * 0.02; });
    return { wind, r, states: { rolled: () => { wind.move(1); r.draw(1); } }, async play(st) {
      st.voice.ready('act3.*', 'p7.*'); st.shot(act3.shot, 3.0); await st.wait(1.8); await st.say('act3.change'); await st.wait(0.2); await st.reach(wind, 1, { d: 2.4 }); wind.on = false; st.hands.drop(); wind.goal = 1; await st.until(() => wind.t > 0.985, { auto: () => {} }); roll = 1; st.sfx('settle', { vol: 0.4 }); st.shot({ p: [0.16, 0.66, 1.75], t: [0.0, 0.17, 0], f: [0, 0.08, 0.05], fov: 31, ap: 0.022 }, 4.5); await st.wait(1.6); st.words.clear();
      await st.yours.say({ mark: '.', actor: 'act3.card' }); await st.wait(1.4);
    } };
  },
};
export const act4 = blankAct(9), act5 = blankAct(19);
void [put, circ, ring, curve, clamp01];
