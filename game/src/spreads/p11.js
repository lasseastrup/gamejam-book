// Page 11. The fox book again. It is mostly tape now, and so are you, more or less. It falls open by itself where it was
// always read. There is a roll of tape with a red end, and there is only so much of it: every "yes" costs you some.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, ring, hole, ink, piece, reseed, rr } from '../paper/sheet.js';
import { windowFrame, curtain, cloud, hills, panelled, stroke, at, lerp } from '../paper/kit.js';
import { Mini } from '../paper/mini.js';
import { Roll, stuck } from '../paper/tape.js';
import { paper } from '../core/material.js';
import { Spring } from '../paper/lift.js';
import { Shade } from '../play/shade.js';
import { between, clamp01, smooth } from '../core/light.js';
import { den } from './p3.js';
const { sin, cos, PI, max, min, abs } = Math, A = 78, W = 1.15, H = 0.76;

const SUN = { az: -116, el: 31, leaf: 0.72, size: 0.026, bloom: 0.07, vig: 0.42, sat: 1.05, sun: [1.66, 1.20, 0.66], sky: [0.27, 0.29, 0.34], room: [0.60, 0.48, 0.36], expo: 1.0 };
const LATE = { ...SUN, el: 24, leaf: 0.35, sun: [1.88, 1.14, 0.50], room: [0.66, 0.46, 0.30], bloom: 0.10 };
const DX = 0.80, DW = 0.29, DH = 0.565, MZ = 0.45;

export const p11 = {
  hour: 16.5, light: SUN, shot: { p: [0.0, 0.88, 2.66], t: [0.0, 0.34, 0.04], fov: 36, ap: 0.013 },
  build(S) {
    const st = S.st; reseed(511); const v = S.v({ z: -0.13, a: A }), L = rect(W, H, -W / 2, 0), R = rect(W, H, W / 2, 0), wx = 0.33, wy = 0.27, ww = 0.36, wh = 0.36, win = windowFrame(ww, wh, { bars: [1, 1] }); R.holes = [hole(rect(ww, wh, wx, wy)), hole(rect(DW, DH - 0.03, DX, 0.033))];
    const skirt = (a, b) => cut(rect(b - a, 0.04, (a + b) / 2, 0), { z: 0.012, t: 0.018 }), rail = s => cut(rect(W, 0.014, s * W / 2, H - 0.05), { z: 0.010, t: 0.012 });
    S.put(v.left, [cut(L), skirt(-W, 0), rail(-1)]); S.put(v.right, [cut(R), skirt(0, DX - DW / 2 - 0.03), skirt(DX + DW / 2 + 0.03, W), rail(1), ...win.geos.map(g => at(g, wx, wy)), ...[-1, 1].flatMap(s => curtain(0.13, 0.47, { side: -s, tie: 0.30, n: 4 }).map(g => at(g, wx + s * 0.235, wy - 0.05, 0.014))), cut(stroke([[wx - 0.27, wy + 0.425], [wx + 0.27, wy + 0.425]], 0.014), { z: 0.04, t: 0.012 })]);
    // out there it is autumn
    S.put(v.right, [cut(rect(ww + 0.03, wh + 0.03, wx, wy - 0.015), { color: 0xffe2b0, thin: 1.5, t: 0.003, z: -0.046 }), ...hills(ww + 0.02, 0.13, { seed: 9 }).map(g => at(g, wx, wy - 0.01, -0.036)), ...[[-0.07, 0.10], [0.06, 0.13], [0.13, 0.08]].flatMap(([x, y], i) => [cut(rect(0.012, 0.08, wx + x, wy + y - 0.06), { z: -0.030, t: 0.004 }), cut(circ(0.040 - i * 0.004, wx + x, wy + y + 0.05), { z: -0.028, t: 0.005, color: [0xeab04a, 0xdb7b34, 0xf0c46a][i] })])]);
    // ---- everybody who was ever thrown at the sky, in frames
    const frame = (x, y, w, h, id, fh, o = {}) => { const f = rect(w + 0.028, h + 0.028, x, y - 0.014, 0.004); f.holes = [hole(rect(w, h, x, y))]; S.put(v.left, [cut(f, { t: 0.010, z: 0.006 }), cut(rect(w, h, x, y), { t: 0.002, z: 0.001, color: 0xefe6d6 })]); S.put(v.left, S.person(id, fh, { deep: 0.35, ...o }), { x: x + (o.dx ?? 0), y: y + (o.dy ?? 0.004), z: 0.004 }); };
    frame(-0.62, 0.575, 0.10, 0.125, 'kid2-swing', 0.118); frame(-0.455, 0.60, 0.125, 0.10, 'newborn', 0.088, { dy: 0.006 }); frame(-0.30, 0.545, 0.10, 0.13, 'dad-carry', 0.122); frame(-0.145, 0.60, 0.10, 0.11, 'dance', 0.100);
    // ---- the two of you in the big chair
    const ch = S.card(-1, { z: 0.02, a: A }), chair = S.put(ch, S.person('armchair', 0.60, { tint: ink.red }), { x: -0.50 }), sh = S.card(-1, { z: -0.075, a: A }); S.put(sh, S.person('bookshelf', 0.70, { tint: ink.white }), { x: -0.955 }); const lc = S.card(-1, { z: -0.055, a: A }), lampF = S.put(lc, S.person('floorlamp', 0.60, { tint: ink.white }), { x: -0.155 }); void lampF;
    const heart = new THREE.Group(); lc.userData.soft.add(heart); heart.position.set(-0.155, 0.50, 0.04); S.glow(heart, [0.30, 0.19, 0.08], 0.7); const cc = S.card(1, { z: 0.02, a: A }); S.put(cc, S.person('cat', 0.17, { tint: ink.white }), { x: 0.555 }); S.hide(cc, { x: 0.612, y: 0.018, z: -0.026 }, { h: 0.185, r: 0.09, hop: 0.09, deep: 0.4 });
    // ---- the door, and who is behind it
    S.put(v.right, [cut(rect(DW + 0.07, DH + 0.01, DX, 0.030), { color: 0xffe9c4, thin: 1.4, t: 0.003, z: -0.044 })]); const hall = v.right.userData.soft, back = paper({}); void hall;
    const who = new THREE.Group(); v.right.userData.soft.add(who); who.position.set(DX + 0.01, 0.030, -0.030); const kid = S.person('kid2-door', 0.505, { tint: ink.orange, deep: 0.45 }); who.add(kid);
    { const f = rect(DW + 0.055, DH + 0.028, DX, 0); f.holes = [hole(rect(DW, DH - 0.03, DX, 0.033))]; S.put(v.right, cut(f, { z: 0.012, t: 0.016 })); S.put(v.right, cut(rect(DW + 0.075, 0.030, DX, 0), { z: 0.020, t: 0.030 })); }
    const leafD = panelled(DW - 0.008, DH - 0.036, 2, 2, { knob: false }).map(g => { g.rotateZ(-PI / 2); return g; }), door = S.swing(v.right, { at: [DX + DW / 2 - 0.002, 0.034, 0.014], dir: PI / 2, from: 0.16, to: 1.95, handle: [0.27, DW - 0.03, 0.02], reach: 0.20, weight: 0.13, stiff: 40, damp: 9, rest: 'stay', drag: null }); door.add(piece(leafD.map(g => { g.translate(0, (DW - 0.008) / 2, 0); return g; }))); const knob = piece([cut(circ(0.017, 0.27, DW - 0.045), { color: ink.red, z: 0.018, t: 0.012 })]); door.add(knob);
    S.press.push({ press: () => { door.angle = min(lerp(0.16, 1.95, door.grab.t), S.open > 0.995 ? 9 : 1.6 * max(0, S.open - 0.12)); } }); void back; const spill = new THREE.Group(); v.right.userData.soft.add(spill); spill.position.set(DX - 0.02, 0.26, 0.10); const spillG = S.glow(spill, [0.95, 0.62, 0.28], 0.75); spillG.k = 0.06;
    // ---- a rug, and on it the book
    for (const s of [1, -1]) { const rug = (r, c, z) => { const o = []; for (let i = 0; i <= 40; i++) { const a = -PI / 2 + PI * i / 40; o.push([s * cos(a) * r * 1.22, -MZ + sin(a) * r * 0.92]); } return cut(poly(o), { color: c, t: 0.003, z }); }; S.put(s > 0 ? S.R.g : S.L.g, [rug(0.478, 0xe6d3b4, 0.002), rug(0.440, 0xf6efe2, 0.0035), rug(0.405, 0xe9b98a, 0.005), rug(0.388, 0xf6efe2, 0.0065)]); }
    const old = paper({ tint: 0xf0dfba, thin: 0.4 }), page = s => { const d = den(s, false, true); s.j.g.traverse(o => { if (o.isMesh && o.material.userData.shared) o.material = old; }); const fv = s.v({ z: 0.60, a: 72 }); s.put(fv.right, cut(rect(0.10, 0.05, 0.05, 0), { color: 0xf0dfba })); s.put(fv.left, cut(rect(0.10, 0.05, -0.05, 0), { color: 0xf0dfba })); const g = s.bent(fv, { y: 0.03, z: 0.020 }); for (const q of [-1, 1]) { const f = s.person('fox-old', 1.08, { half: q, tint: ink.orange, deep: 0.8 }); (q < 0 ? g.L : g.R).add(f); g.parts.push(f); } const lift = new Spring(s.bent(fv, { z: 0.004 }), { w: 0.055, color: 0xf0dfba }); lift.set(0.05); for (const [x, y, a, l] of [[0.40, 0.42, 0.5, 0.24], [0.62, 0.30, -0.3, 0.22]]) { const m = stuck(l, 0.07); s.put(d.last?.right ?? fv.right, m, { x, y, z: 0.012, rz: a }); m.visible = false; } return { ...d, fox: g, lift }; };
    const none = () => ({}), mini = new Mini(S, S.j, { z: MZ, y: 0.009, k: 0.355, spreads: [none, none, page, none, none], color: 0xf1e2c2 }), fx = mini.sets[2].api, k = 0.355, w = 1.3 * k, h = 1.8 * k;
    // tape on its back, tape on its corners
    for (const [x, y, l, a, wd] of [[-0.012, -h / 2 + 0.03, h - 0.06, PI / 2, 0.085], [w - 0.085, h / 2 - 0.13, 0.17, 0.85, 0.06], [w - 0.13, -h / 2 + 0.05, 0.16, -0.5, 0.06], [0.10, 0.10, 0.20, 0.22, 0.06]]) { const m = stuck(l, wd); m.rotation.z = a; m.position.set(x + (a === PI / 2 ? 0.036 : 0), y, 0.0085); mini.boards[0].add(m); }
    // lift the cover and it falls open by itself on page four
    const cover = S.grab({ sound: 'drag', reach: 0.26, wide: 1.2, stiff: 24, damp: 8, weight: 0.12, at: t => mini.edge(t, 0.10), spots: () => [0.22, 0.02, -0.18].map(z => mini.edge(cover.t, z)), rest: (t, u) => t + u * 0.25 > 0.30 ? 1 : 0, set: t => mini.fall(t, 2) }); mini.fall(0, 2);
    // ---- the tape
    const TOTAL = 3.0, EACH = TOTAL / 4, host = S.prop(1, { x: 0.86, y: -0.685, h: 0.20, w: 0.12, lean: PI / 2, z: 0.004 }), roll = new Roll({ long: TOTAL }); host.up.add(roll.g); S.press.push({ press: s => { roll.g.scale.z = max(0.05, s); } });
    const AIM = [[-0.02, 0.83], [0.10, 0.80], [-0.09, 0.84], [0.05, 0.98]]; let n = 0, used = 0, tug = 0, spin = 0; const rest0 = [-0.155, 0.055], tipAt = t => { const D = AIM[min(3, n)][1], e = smooth(t); return [lerp(rest0[0], -D, t), lerp(rest0[1], 0.040, e) + 0.10 * sin(PI * t)]; };
    const pull = S.grab({ sound: 'tape', reach: 0.17, wide: 1.45, stiff: 40, damp: 10, weight: 0.13, rest: (t, u) => t + u * 0.2 > 0.8 ? 1 : 'stay' === 0 ? 0 : t, at: t => { const p = tipAt(t); return roll.g.localToWorld(new THREE.Vector3(p[0], p[1], 0)); }, set: (t, d) => { roll.left = max(0, TOTAL - used - EACH * t); roll.draw(tipAt(t), 0.05 * t * (1 - t * 0.7)); tug = min(1, tug + abs(d) * 7); if (Math.floor(t * 16) !== Math.floor((t - d) * 16)) st.sfx('ratchet', { vol: 0.12 }); } }); roll.left = TOTAL; roll.draw(rest0);
    const strips = [], stick = () => {
      // it tears off at the roll, and what was in the air lies down where it was going
      const [x, y] = tipAt(1), l = [0.36, 0.42, 0.30, 0.66][n], m = stuck(l); m.position.set(x, 0, 0); const o = new THREE.Group(); roll.g.add(o); o.add(m); m.rotation.x = -PI / 2; m.position.y = y - 0.010; roll.g.updateWorldMatrix(true, true); (n === 3 ? S.R.g : mini.sets[2].R.g).attach(m); roll.g.remove(o); m.position.z = n === 3 ? 0.052 : 0.006 + n * 0.002; if (n === 3) m.rotation.set(0, 0.04, m.rotation.z); strips.push(m); used += EACH; n++; roll.left = max(0, TOTAL - used); if (n < 4) { pull.t = 0; roll.draw(rest0); } else { roll.show(false); roll.used(); } st.sfx('tear', { vol: 0.7 });
    };
    // ---- the fox: he stands up as the page opens, and falls over, because he is mostly tape. Every strip holds him up a little more
    const LEAN = [-0.98, -0.62, -0.34, -0.10, 0.0]; let lean = 0, lv = 0, goal = LEAN[0], up = 0, jump = 0, jv = 0, late = 0, shy = 0, core = 0, rot = -1.45; const fox = fx.fox, shut = () => smooth(clamp01((S.open - 0.80) / 0.19)) * smooth(clamp01((cover.t - 0.93) / 0.06)); const tip = 0.22, stand = () => { const a = rot * shut(); fox.rotation.z = a; fox.position.x = tip * (1 - cos(a)); fox.position.y = 0.03 + max(0, -sin(a)) * tip + max(0, jump) * 0.9; fx.lift.set(0.05 + max(0, jump) * 0.9); }; S.press.push({ press: stand });
    S.every.push((dt, t) => {
      const o = clamp01(cover.t), want = o > 0.97 ? goal : 0; lv += ((want - lean) * (22 + 20 * n) - lv * 4.6) * dt; lean += lv * dt; const weak = 1 - n / 4; jv += (-jump * 90 - jv * 5) * dt; jump += jv * dt; up += ((o > 0.6 ? 1 : 0.05) - up) * min(1, dt * 3); rot = min(0.35, lean) + sin(t * 1.3) * 0.02 + sin(t * 11) * 0.010 * weak * up; stand();
      tug *= Math.exp(-dt * 4); chair.rotation.z = sin(t * 0.8) * 0.006; kid.rotation.y = -0.75 * shy; who.position.x = DX + 0.012 + 0.030 * shy + 0.004 * sin(t * 0.9); spillG.k = 0.10 + 1.0 * smooth(clamp01(door.grab.t * 1.2)); S.own = late > 0 ? between(SUN, LATE, smooth(late)) : SUN;
      if (core > 0) { spin += dt; roll.core.rotation.z = -spin * 3.2 * max(0, 1 - spin / 2.2); host.position.x = 0.86 + 0.16 * smooth(clamp01(spin / 2.0)); if (spin > 2.0) { host.lean = lerp(PI / 2, 0.02, clamp01((spin - 2.0) / 0.35) ** 2); host.set(); } }
      if (n < 4) { host.turn = AIM[min(3, n)][0]; host.set(); }
    });
    const shade = new Shade(S, 'buns'), COVER = { p: [0.16, 0.84, 1.90], t: [0.17, 0.150, 0.30], f: [0.17, 0.05, 0.42], fov: 35, ap: 0.018 }, FOX = { p: [0.03, 0.78, 2.00], t: [0.06, 0.318, 0.25], fov: 38, ap: 0.017, f: [0.05, 0.2, 0.62] }, PULL = { p: [0.24, 1.02, 2.06], t: [0.25, 0.290, 0.28], fov: 39, ap: 0.012, f: [0.2, 0.1, 0.35] };
    return { mini, cover, door, pull, roll, shade, fx, tape: () => stick(), set(i) { while (n < i) { pull.move(1); stick(); } goal = LEAN[i]; }, states: { read: () => { cover.move(1); door.grab.move(1); } }, async play(st) {
      const said = (id, o) => st.say(id, o); st.voice.ready('p11.*'); st.shot(p11.shot, 2.6); await st.wait(1.4); shade.come([-0.33, 0.72], 2.4); await st.wait(1.0); await said('p11.gk.read', { show: true }); await st.wait(0.2); st.words.clear();
      // the book
      st.shot(COVER, 3.0); const s0 = said('p11.fox', { lines: [0, 3] }); await st.wait(2.2); await st.reach(cover, 1, { d: 2.4 }); cover.on = false; cover.goal = null; cover.move(1); st.hands.drop(); st.sfx('settle', { vol: 0.5 }); st.shot(FOX, 2.6); lv = 1.4; await s0; await st.wait(0.4); lv = 1.6; st.sfx('strain', { vol: 0.35 }); await said('p11.fox', { lines: [3, 6] }); await st.wait(0.6); st.words.clear();
      await said('p11.you.fox', { show: true }); st.shot({ ...FOX, p: [-0.10, 0.80, 2.08] }, 3); shade.come([-0.27, 0.62], 1.0); await said('p11.gk.omt', { show: true }); await st.wait(0.3); st.words.clear();
      // by heart
      st.shot({ p: [-0.40, 0.60, 1.46], t: [-0.47, 0.46, 0.0], fov: 34, ap: 0.020 }, 3.6); await said('p11.heart', { lines: [0, 2] }); st.shot({ p: [0.52, 0.56, 1.46], t: [0.72, 0.40, -0.16], fov: 34, ap: 0.020 }, 3.6); const s1 = said('p11.heart', { lines: [2, 4] }); await st.wait(1.8); await st.reach(door.grab, 0.9, { d: 1.9 }); door.grab.on = false; await s1; st.tween(1.1, p => { shy = p; }); await said('p11.heart', { lines: [4, 6] }); await st.wait(0.6); st.tween(2.2, p => { shy = 1 - p; }); st.shot({ p: [0.04, 0.96, 2.30], t: [0.05, 0.26, 0.10], fov: 36, ap: 0.012 }, 4.4); await said('p11.heart', { lines: [6, 7] }); await st.wait(0.9); st.words.clear();
      // there is only so much on a roll
      st.shot({ p: [0.50, 0.36, 1.80], t: [0.76, 0.255, 0.20], f: [0.80, 0.08, 0.52], fov: 32, ap: 0.022 }, 3.4); st.tween(20, p => { late = max(late, p); }); await said('p11.tape', { lines: [0, 3] }); await said('p11.tape', { lines: [3, 5] }); st.shot(PULL, 3.0); await said('p11.tape', { lines: [5, 7] }); await st.wait(0.8);
      const give = async (i, a, b) => { await st.reach(pull, 1, { d: 1.7 }); pull.on = false; pull.goal = null; st.hands.drop(); stick(); goal = LEAN[i + 1]; lv += 1.8; st.sfx('rise', { vol: 0.4 }); if (b) await said('p11.give', { lines: [a, b] }); };
      const s2 = said('p11.give', { lines: [0, 2] }); await st.reach(pull, 0.5, { d: 1.2 }); await s2; await give(0, 2, 3); await st.wait(0.4); await said('p11.gk.omt', { quiet: true }); await give(1, 3, 4); await st.wait(0.4); shade.come([-0.23, 0.56], 0.8); await said('p11.gk.omt', { quiet: true, vol: 1 }); await give(2, 4, 5); await st.wait(0.5); st.words.clear(); await said('p11.gk.me', { show: true });
      // the last of it
      st.score?.mix('p11', { vol: 0.35, cut: 1500 }, 1.2); await give(3); st.score?.dip(0, 2.4, 3.5); st.score?.mix('p11', { vol: 0.95, cut: 20000 }, 0.5); core = 1; st.sfx('settle', { vol: 0.3 }); st.shot(FOX, 2.4); await st.wait(1.0); jv = 3.4; st.sfx('fox'); await st.wait(0.9); st.words.clear(); await said('p11.give', { lines: [5, 6] }); await st.wait(0.5); st.shot({ p: [0.0, 1.10, 2.62], t: [0.0, 0.27, 0.10], fov: 36, ap: 0.012 }, 5); await said('p11.give', { lines: [6, 7] }); shade.away(); await st.wait(1.6);
    } };
  },
};
void [put, ring, cloud, rr];
