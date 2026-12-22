// Page 11. The fox book again. It is mostly tape now, and so are you, more or less. It falls open by itself where it was
// always read. The fox's foot has come off, so he leans. There is a roll of tape with a red core, a little steamroller:
// it lays its tape wherever it rolls, and presses his foot flat. There is only so much on it: every "yes" costs you some.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, ring, hole, ink, piece, reseed, rr } from '../paper/sheet.js';
import { windowFrame, curtain, hills, halves, panelled, stroke, at, lerp, Skin } from '../paper/kit.js';
import { Mini } from '../paper/mini.js';
import { Roll, stuck, tapeMat } from '../paper/tape.js';
import { CLEAR } from '../core/gfx.js';
import { paper } from '../core/material.js';
import { Spring } from '../paper/lift.js';
import { Shade } from '../play/shade.js';
import { between, clamp01, smooth } from '../core/light.js';
import { den } from './p3.js';
const { sin, cos, PI, max, min, abs, sqrt } = Math, A = 78, W = 1.15, H = 0.76, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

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
    // the fox stands on a foot of card, FOOT to both sides, and the glue under it has given up: he tips over its right edge, and the foot comes up with him
    const FOOT = 0.30, old = paper({ tint: 0xf0dfba, thin: 0.4 }), page = s => {
      den(s, false, true, -0.09, 0.105); s.j.g.traverse(o => { if (o.isMesh && o.material.userData.shared) o.material = old; }); const fv = s.v({ z: 0.50, a: 72 }), foot = [[-0.285, -0.462], [0.285, -0.462], [0.300, -0.50], [0.300, -0.80], [0.225, -0.872], [-0.225, -0.872], [-0.300, -0.80], [-0.300, -0.50]], half = (q, o) => { const [l, r] = halves(cut(poly(foot), o)); return q < 0 ? l : r; };
      for (const p of [s.L.g, s.R.g]) s.put(p, half(p === s.L.g ? -1 : 1, { color: 0xd8bb82, t: 0.002, z: 0.001, max: 0.1 }), { mat: old });
      const feet = [s.L.g, s.R.g].map((p, i) => { const g = s.put(p, new THREE.Group()); g.add(piece(half(i ? 1 : -1, { color: 0xf3e4c2, t: 0.009, z: 0.0035, max: 0.1 }), { mat: old })); return g; });
      const g = s.bent(fv, { y: 0.03, z: 0.020 }); for (const q of [-1, 1]) { const f = s.person('fox-old', 1.08, { half: q, tint: ink.orange, deep: 0.8 }); (q < 0 ? g.L : g.R).add(f); g.parts.push(f); } const lift = new Spring(s.bent(fv, { z: 0.004 }), { w: 0.055, color: 0xf0dfba }); lift.set(0.05); return { fox: g, lift, feet };
    };
    const none = () => ({}), mini = new Mini(S, S.j, { z: MZ, y: 0.009, k: 0.355, spreads: [none, none, page, none, none], color: 0xf1e2c2 }), fx = mini.sets[2].api, k = 0.355, w = 1.3 * k, h = 1.8 * k;
    // tape on its back, tape on its corners
    for (const [x, y, l, a, wd] of [[-0.012, -h / 2 + 0.03, h - 0.06, PI / 2, 0.085], [w - 0.085, h / 2 - 0.13, 0.17, 0.85, 0.06], [w - 0.13, -h / 2 + 0.05, 0.16, -0.5, 0.06], [0.10, 0.10, 0.20, 0.22, 0.06]]) { const m = stuck(l, wd); m.rotation.z = a; m.position.set(x + (a === PI / 2 ? 0.036 : 0), y, 0.0085); mini.boards[0].add(m); }
    // lift the cover and it falls open by itself on page four
    const cover = S.grab({ sound: 'drag', reach: 0.26, wide: 1.2, stiff: 24, damp: 8, weight: 0.12, at: t => mini.edge(t, 0.10), spots: () => [0.22, 0.02, -0.18].map(z => mini.edge(cover.t, z)), rest: (t, u) => t + u * 0.25 > 0.30 ? 1 : 0, set: t => mini.fall(t, 2) }); mini.fall(0, 2);
    // ---- the tape. It goes along one lane in front of the fox, to and fro, and on every turn there is less of it
    // WAY: where the roll stands, one "yes" after the other. TURN: the first bit of every way back: it is torn off, lifted, and turned round. LEAN: how far he leans after each
    const Y1 = 0.0306, P = FOOT * k, LANE = MZ + 0.775 * k, TW = 0.055, RUG = 0.0072, STEP = [[0.5325, RUG], [0.4790, 0.0222], [0.4632, Y1]], WAY = [0.66, -0.335, 0.335, -0.335, 0.385], TURN = 0.15, LEAN = [0.98, 0.38, 0.20, 0.09, 0], OFF = [0, 0.004, -0.005, 0.002], SKEW = [0.010, -0.022, 0.024, -0.012];
    const from = i => i ? lerp(WAY[i], WAY[i + 1], TURN * 0.82) : 0.745, long = i => abs(WAY[i + 1] - (i ? lerp(WAY[i], WAY[i + 1], TURN) : WAY[0])), TOTAL = [0, 1, 2, 3].reduce((a, i) => a + long(i), 0), lane = (i, x) => LANE + OFF[i] + SKEW[i] * x;
    const host = S.prop(1, { x: WAY[0], y: -LANE, h: 0.18, w: 0.09, lean: PI / 2, z: 0 }), roll = new Roll({ long: TOTAL, w: TW }); host.up.add(roll.g); S.press.push({ press: s => { roll.g.scale.z = max(0.05, s); } });
    let n = 0, tilt = 0, tv = 0, core = 0, here = null;
    // the lowest place for something round over x: on the big page, on the corners of the little book, on its page, or on the foot that sticks up
    const ground = (x, R) => {
      let y = x > STEP[1][0] ? RUG + R : x <= STEP[2][0] ? Y1 + R : 0, m = x, a = 0; const hit = (h, q, b) => { if (h > y) { y = h; m = q; a = b; } }, corner = (cx, cy, q) => { const d = cx - x; if (abs(d) < R) hit(cy + sqrt(R * R - d * d), q, Math.asin(d / R)); }; for (const [cx, cy] of STEP.slice(1)) corner(cx, cy, cx);
      if (tilt > 1e-3) { const c = cos(tilt), s = sin(tilt), h = (R + (P - x) * s) / c, q = (P - x) * c + h * s; if (q > 0 && q < 2 * P) hit(Y1 + h, P - q, -tilt); if (2 * P * s < R) corner(P - 2 * P * c, Y1 + 2 * P * s, -P); } return { y, m, a };
    };
    const spot = t => { const i = min(3, n), x = lerp(WAY[i], WAY[i + 1], t), l = i ? clamp01((t - TURN) / (1 - TURN)) : t, f = i ? clamp01(t / TURN) : 1, left = [0, 1, 2, 3].reduce((a, j) => a + (j > i ? long(j) : j === i ? long(j) * (1 - l) : 0), 0), R = sqrt(roll.r0 ** 2 + left * roll.pitch / PI), g = ground(x, R); return { x, left, R, ...g, up: i ? 0.042 * sin(PI * f) : 0, laid: i ? t > TURN * 0.86 : true, turn: i ? PI * (i - 1 + smooth(f)) + lerp(SKEW[i - 1], SKEW[i], f) : SKEW[0], z: i ? lerp(lane(i - 1, WAY[i]), lane(i, x), smooth(f)) : lane(0, x) }; };
    // a strip of it: one sheet of film on each page. It lies on whatever is under it, and where the foot comes up it goes along, tight from the edge down to the page
    const under = x => { const [a, b, c] = STEP; return x >= a[0] ? RUG : x >= b[0] ? lerp(b[1], a[1], (x - b[0]) / (a[0] - b[0])) : x >= c[0] ? lerp(c[1], b[1], (x - c[0]) / (b[0] - c[0])) : Y1; }, CARD = 0.0046, held = () => here && here.x < -P ? max(-0.27, here.x) : -0.27;
    const lies = (x, i) => { const e = 0.0009 * (i + 1), c = cos(tilt), s = sin(tilt); if (x >= P) return [x, under(x) + e + CARD * clamp01(1 - (x - P) / 0.010)]; const y = CARD + e; if (x >= -P) return [P - (P - x) * c + y * s, Y1 + (P - x) * s + y * c]; const A = min(-P - 0.004, held()), q = clamp01((x + P) / (A + P)); return x <= A ? [x, Y1 + e + CARD * clamp01(1 + (x + P) / 0.010)] : [lerp(P - 2 * P * c + y * s, A, q), Y1 + e + 2 * P * s * (1 - q) + CARD * c * clamp01(1 + (x + P) / 0.010)]; };
    const strips = LEAN.slice(1).map((_, i) => [1, -1].map(q => { const f = (u, v, o) => { const x = lerp(o.a, o.b, u), [px, h] = lies(x, i), torn = (u === 0 && o.a === o.lo) || (u === 1 && o.b === o.hi) ? (Math.round(v * 6) % 2 ? 0.0035 : -0.0035) : 0; return [px + torn, -lane(i, x) + (v - 0.5) * TW, h * (mini.sq ?? 1)]; }, k0 = new Skin(q > 0 ? 64 : 40, 6, f, { a: q > 0 ? 0 : -0.1, b: q > 0 ? 0.1 : 0, lo: 9, hi: 9 }, { mat: tapeMat(), t: 0.0009, free: true, name: 'tape' }); k0.g.layers.set(CLEAR); k0.g.visible = false; (q > 0 ? S.R.g : S.L.g).add(k0.g); return k0; }));
    const tape = () => strips.forEach((two, i) => { const end = i < n ? WAY[i + 1] : i === n && here.laid ? here.m : null, lo = end === null ? 0 : min(from(i), end), hi = end === null ? 0 : max(from(i), end); two.forEach((s, q) => { const a = q ? lo : max(0, lo), b = q ? min(0, hi) : hi; s.g.visible = b - a > 0.004 && cover.t > 0.5 || (i === 0 && b - a > 0.004); if (s.g.visible) s.set({ a, b, lo, hi }); }); });
    const drive = () => { if (n > 3) return; here = spot(pull.t); host.position.set(here.x, -here.z, 0); host.turn = here.turn; host.set(); roll.left = here.left; roll.y = here.y - here.R + here.up; roll.draw((here.up > 0.002 ? 0 : here.a) * (cos(here.turn) < 0 ? -1 : 1)); };
    const pull = S.grab({ sound: 'tape', noise: 1.6, reach: 0.15, wide: 1.5, stiff: 30, damp: 9.5, weight: 0.12, rest: (t, u) => t + u * 0.2 > 0.82 ? 1 : t, at: t => { const q = spot(t); return S.R.g.localToWorld(V3(q.x, -q.z, q.y + q.up)); }, set: (t, d) => { const past = q => d > 0 && t >= q && t - d < q; if (n && past(0.02)) st.sfx('tear', { vol: 0.45 }); if (n && past(TURN * 0.95)) st.sfx('bump', { vol: 0.30 }); if (!n && past(0.13)) st.sfx('bump', { vol: 0.35 }); } });
    const next = () => { n++; if (n < 4) pull.t = 0; else { roll.left = 0; core = 1e-6; } };
    // how far his foot may be up with the roll where it is: under it or right beside it, not at all
    const most = () => { if (!here || n > 3 || here.up > 0.02) return 9; const { x, R } = here; if (x > P) return 2 * Math.atan((x - P) / R) + (n % 2 ? 0 : 9); if (x > -P) return 9; const d = P - x, r = Math.hypot(d, R), c = (4 * P * P + d * d) / (4 * P * r); return c >= 1 ? 9 : Math.atan2(R, d) - Math.acos(c); };
    const wants = () => { if (n > 3) return 0; const x = here.x, a = LEAN[n], b = LEAN[n + 1]; return n % 2 ? x < P - 0.03 ? a * (1 - smooth(clamp01((x + 0.30) / 0.175))) : b * smooth(clamp01((x - P + 0.03) / 0.08)) : x > -P ? a * (1 - smooth(clamp01((P + 0.05 - x) / 0.16))) : b * smooth(clamp01((-x - P - 0.02) / 0.09)); };
    // ---- the fox gets up as the page opens, and falls over, because nothing holds his foot. The roll presses it flat, and the tape keeps it there a little better every time
    let up = 0, jump = 0, jv = 0, late = 0, shy = 0, sway = 0, was = 0; const fox = fx.fox, shut = () => smooth(clamp01((S.open - 0.80) / 0.19)) * smooth(clamp01((cover.t - 0.93) / 0.06));
    const stand = () => { const a = tilt * shut(), c = cos(a), s = sin(a), y = 0.042 + max(0, jump) * 0.9; fox.rotation.z = -a + sway * shut(); fox.position.x = FOOT - FOOT * c + y * s; fox.position.y = FOOT * s + y * c; fx.lift.set(0.05 + max(0, jump) * 0.9); for (const g of fx.feet) { g.rotation.y = a; g.position.set(FOOT - FOOT * c, 0, FOOT * s); } }; S.press.push({ press: () => { stand(); if (S.open < 0.999) { if (host.position.x < 0 && host.parent !== S.L.g) S.L.g.add(host); if (here) tape(); } } });
    S.every.push((dt, t) => {
      drive(); const weak = 1 - n / 4, want = cover.t > 0.97 ? wants() : 0, lies = here && n < 4 && here.up < 0.02 && here.x < P + 0.06 && here.x > -0.30, K = lies ? 420 : 24 + 22 * n, C = lies ? 38 : 4.4 + n; for (let i = 0, h = min(dt, 0.05) / 4; i < 4; i++) { tv += ((want - tilt) * K - tv * C) * h; tilt += tv * h; if (tilt < 0) { tilt = 0; tv *= -0.25; } const q = most(); if (tilt > q) { tilt = q; tv = min(0, tv); } }
      if (was > 0.12 && tilt < 0.05) { st.sfx('rise', { vol: 0.35 }); was = 0; } was = max(was, tilt); if (n < 4) drive(); up += ((cover.t > 0.6 ? 1 : 0.05) - up) * min(1, dt * 3); jv += (-jump * 90 - jv * 5) * dt; jump += jv * dt; sway = (sin(t * 1.3) * 0.02 + sin(t * 11) * 0.010 * weak) * up; stand(); tape();
      chair.rotation.z = sin(t * 0.8) * 0.006; kid.rotation.y = -0.75 * shy; who.position.x = DX + 0.012 + 0.030 * shy + 0.004 * sin(t * 0.9); spillG.k = 0.10 + 1.0 * smooth(clamp01(door.grab.t * 1.2)); S.own = late > 0 ? between(SUN, LATE, smooth(late)) : SUN;
      // nothing left on it: the core runs on by itself, off the little book, and falls over
      if (core > 0) { core += dt; const q = clamp01(core / 2.1), x = lerp(WAY[4], 0.80, 1 - (1 - q) ** 2.2), g = ground(x, roll.r0), f = clamp01((core - 2.15) / 0.42) ** 2, low = f * (1 - 0.16 * Math.exp(-(core - 2.57) * 5) * abs(cos((core - 2.57) * 15)) * (core > 2.57 ? 1 : 0)); host.position.set(x, -lane(3, x), low * TW * 0.52); roll.on = (x - WAY[4]) / roll.r0; roll.y = g.y - roll.r0 - RUG * low; roll.draw(0); host.lean = lerp(PI / 2, 0.012, low); host.set(); if (core > 2.57 && core - dt <= 2.57) st.sfx('settle', { vol: 0.5 }); }
    });
    const shade = new Shade(S, 'buns'), COVER = { p: [0.16, 0.84, 1.90], t: [0.17, 0.150, 0.30], f: [0.17, 0.05, 0.42], fov: 35, ap: 0.018 }, FOX = { p: [0.03, 0.78, 2.00], t: [0.06, 0.318, 0.25], fov: 38, ap: 0.017, f: [0.05, 0.2, 0.62] }, PULL = { p: [0.16, 0.94, 2.14], t: [0.16, 0.285, 0.34], fov: 38, ap: 0.012, f: [0.1, 0.1, 0.66] };
    const set = (i, t = 0) => { cover.move(1); n = i; core = i > 3 ? 9 : 0; if (i > 3) roll.left = 0; else { pull.t = 0; pull.move(t); drive(); } tilt = i > 3 ? 0 : wants(); tv = 0; };
    return { mini, cover, door, pull, roll, shade, fx, set, states: { read: () => { cover.move(1); door.grab.move(1); }, taped: () => { set(4); door.grab.move(1); } }, async play(st) {
      const said = (id, o) => st.say(id, o); st.voice.ready('p11.*'); st.shot(p11.shot, 2.6); await st.wait(1.4); shade.come([-0.33, 0.72], 2.4); await st.wait(1.0); await said('p11.gk.read', { show: true }); await st.wait(0.2); st.words.clear();
      // the book
      st.shot(COVER, 3.0); const s0 = said('p11.fox', { lines: [0, 3] }); await st.wait(2.2); await st.reach(cover, 1, { d: 2.4 }); cover.on = false; cover.goal = null; cover.move(1); st.hands.drop(); st.sfx('settle', { vol: 0.5 }); st.shot(FOX, 2.6); await s0; await st.wait(0.4); tv = -5.2; st.sfx('strain', { vol: 0.35 }); await said('p11.fox', { lines: [3, 6] }); await st.wait(0.6); st.words.clear();
      await said('p11.you.fox', { show: true }); st.shot({ ...FOX, p: [-0.10, 0.80, 2.08] }, 3); shade.come([-0.27, 0.62], 1.0); await said('p11.gk.omt', { show: true }); await st.wait(0.3); st.words.clear();
      // by heart
      st.shot({ p: [-0.40, 0.60, 1.46], t: [-0.47, 0.46, 0.0], fov: 34, ap: 0.020 }, 3.6); await said('p11.heart', { lines: [0, 2] }); st.shot({ p: [0.52, 0.56, 1.46], t: [0.72, 0.40, -0.16], fov: 34, ap: 0.020 }, 3.6); const s1 = said('p11.heart', { lines: [2, 4] }); await st.wait(1.8); await st.reach(door.grab, 0.9, { d: 1.9 }); door.grab.on = false; await s1; st.tween(1.1, p => { shy = p; }); await said('p11.heart', { lines: [4, 6] }); await st.wait(0.6); st.tween(2.2, p => { shy = 1 - p; }); st.shot({ p: [0.04, 0.96, 2.30], t: [0.05, 0.26, 0.10], fov: 36, ap: 0.012 }, 4.4); await said('p11.heart', { lines: [6, 7] }); await st.wait(0.9); st.words.clear();
      // there is only so much on a roll
      st.shot({ p: [0.36, 0.42, 1.86], t: [0.55, 0.235, 0.24], f: [0.66, 0.09, 0.72], fov: 33, ap: 0.022 }, 3.4); st.tween(20, p => { late = max(late, p); }); await said('p11.tape', { lines: [0, 3] }); await said('p11.tape', { lines: [3, 5] }); st.shot(PULL, 3.0); await said('p11.tape', { lines: [5, 7] }); await st.wait(0.8);
      const give = async (d, a, b) => { await st.reach(pull, 1, { d }); pull.on = false; pull.goal = null; pull.move(1); st.hands.drop(); next(); if (b) { await st.wait(0.3); await said('p11.give', { lines: [a, b] }); } };
      const s2 = said('p11.give', { lines: [0, 2] }); await give(4.4); await s2; await said('p11.give', { lines: [2, 3] }); await st.wait(0.4); await said('p11.gk.omt', { quiet: true }); await give(2.7, 3, 4); await st.wait(0.4); shade.come([-0.23, 0.56], 0.8); await said('p11.gk.omt', { quiet: true, vol: 1 }); await give(2.5, 4, 5); await st.wait(0.5); st.words.clear(); await said('p11.gk.me', { show: true });
      // the last of it
      st.score?.mix('p11', { vol: 0.35, cut: 1500 }, 1.2); await give(3.0); st.score?.dip(0, 2.4, 3.5); st.score?.mix('p11', { vol: 0.95, cut: 20000 }, 0.5); st.shot({ ...PULL, p: [0.10, 0.86, 2.06] }, 2.4); await st.wait(2.4); st.shot(FOX, 2.0); await st.wait(0.8); jv = 3.4; st.sfx('fox'); await st.wait(0.9); st.words.clear(); await said('p11.give', { lines: [5, 6] }); await st.wait(0.5); st.shot({ p: [0.0, 1.10, 2.62], t: [0.0, 0.27, 0.10], fov: 36, ap: 0.012 }, 5); await said('p11.give', { lines: [6, 7] }); shade.away(); await st.wait(1.6);
    } };
  },
};
void [put, ring, rr];
