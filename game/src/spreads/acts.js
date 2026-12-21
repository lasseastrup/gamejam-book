// The five cards between the acts. The words never change, the punctuation does.
import * as THREE from 'three';
import { cut, put, circ, poly, ring, ink, rr, reseed, piece, blob, rect } from '../paper/sheet.js';
import { honey, ballProfile, fern, sheet, stroke, curve, lerp } from '../paper/kit.js';
import { clamp01 } from '../core/light.js';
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
    const bar = honey([[0.03, 0.30], [0.075, 0.32], [0.10, 0.42], [0.155, 0.98], [0.16, 1.05], [0.13, 1.10], [0.05, 1.125]], { n: 30, color: ink.red }), dot = honey(ballProfile(0.105, 0.03, 12), { n: 26, color: ink.red }); for (const m of [bar, dot]) { m.position.z = 0.05; S.j.g.add(m); S.press.push(m); }
    let kick = 0, vel = 0, goal = 0.5; S.every.push(dt => { vel += ((goal - fan.wide) * 90 - vel * 7.5) * dt; fan.wide += vel * dt; if (abs(vel) > 0.004) fan.draw(); kick *= Math.exp(-dt * 3.4); bar.rotation.z = sin(S.st.t * 34) * kick * 0.05; dot.rotation.z = -bar.rotation.z; bar.position.y = kick * 0.07 * abs(sin(S.st.t * 19)); });
    return { async play(st) {
      st.voice.ready('act1.*', 'p1.*'); st.shot(act1.shot, 2.4); await st.wait(1.1); await st.say('act1.say'); st.words.clear();
      const r = await st.yours.say({ mark: '!', loud: true, keep: 'first', actor: 'act1.card', each: (l, p) => { goal = 0.5 + 0.28 * p + 0.25 * l; kick = max(kick, l); st.eyes.shake = max(st.eyes.shake, l * 0.6); } });
      goal = 0.86 + 0.16 * r.loud; kick = 0.6 + r.loud; vel += 6 * r.loud; st.eyes.shake = 0.7 + r.loud; st.sfx('fan'); await st.wait(1.7); goal = 0.93; await st.wait(0.4);
    } };
  },
};
const blankAct = hour => ({ hour, build: () => ({}), play: st => st.wait(0.4) });
export const act2 = blankAct(9), act3 = blankAct(8), act4 = blankAct(9), act5 = blankAct(19);
void [cut, put, circ, poly, ring, rr, reseed, blob, rect, fern, stroke, curve, clamp01];
