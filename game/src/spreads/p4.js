// Page 4. The pier. Nobody throws you any more. Take hold of the boy in the red
// shorts and run: off the pier, off the harbour wall, off the high board. The
// last time it is you who jumps.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, star, ink, piece, reseed, rr, rnd, hole } from '../paper/sheet.js';
import { waves, cloud, gull, hills, stroke, curve, at, lerp, rays, windowFrame } from '../paper/kit.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs, floor } = Math, A = 99, SEA = [0xcfe6ee, 0xa9d3e3, 0x7cbbd8, 0x519fcb, 0x2f80b8, 0x2468a2, 0x1c4f87];

// a crown of drops on a slide, down in the slot between two waves until something falls in
function crown() { reseed(12); const g = new THREE.Group(), L = []; for (let k = 0; k < 3; k++) { const p = [], n = 9; for (let i = 0; i < n; i++) { const a = PI * (0.10 + 0.80 * i / (n - 1)), l = (0.20 + 0.07 * k) * rr(0.7, 1.15) * (0.7 + 0.5 * sin(a)), x = cos(a), y = sin(a), w = 0.018; p.push(cut(blob([[x * 0.05 - y * w * 0.5, y * 0.03], [x * l * 0.6 - y * w * 0.3, y * l * 0.6], [x * l - y * w, y * l], [x * (l + w * 1.4), y * (l + w * 1.4)], [x * l + y * w, y * l], [x * l * 0.6 + y * w * 0.3, y * l * 0.6], [x * 0.05 + y * w * 0.5, y * 0.03]]), { color: k === 1 ? 0xbfe0ec : ink.white, t: 0.004, thin: 1.3 })); if (i % 2) p.push(cut(circ(0.010 * rr(0.6, 1.2), x * (l + 0.06), y * (l + 0.06)), { color: k ? ink.white : 0xbfe0ec, t: 0.004 })); } const m = piece(p); m.position.z = (k - 1) * 0.022; m.scale.x = 1.15; g.add(m); L.push(m); } g.set = u => { g.visible = u > 0.01; L.forEach((m, k) => { const q = clamp01(u * 1.15 - k * 0.07); m.position.y = -0.52 * (1 - q); m.rotation.x = (1 - k) * 0.34 * q; }); }; g.set(0); return g; }

// white paper fish. Nobody sees them until they fall in
const fish = (s, o = {}) => [cut(blob([[1, 0], [0.55, 0.40], [-0.15, 0.36], [-0.60, 0.09], [-1.0, 0.40], [-0.86, 0], [-1.0, -0.36], [-0.60, -0.08], [-0.15, -0.34], [0.55, -0.36]].map(([x, y]) => [x * s, y * s])), { t: 0.003, thin: 1.4, ...o }), cut(circ(s * 0.075, s * 0.56, s * 0.08), { t: 0.004, z: 0.0008, color: ink.char, seg: 6 })];

export const p4 = {
  hour: 14.2, light: { az: -36, el: 34, leaf: 0.0, sun: [1.50, 1.26, 0.92], sky: [0.44, 0.50, 0.58], expo: 1.03 },
  shot: { p: [0.04, 0.92, 2.86], t: [-0.02, 0.53, -0.05], fov: 36, ap: 0.012 },
  build(S) {
    const st = S.st, rows = [], V = (z, g) => S.v({ z, a: A }, g);
    // ---- seven rows of sea
    [[-0.46, 0.225, 0.045], [-0.33, 0.215, 0.048], [-0.12, 0.195, 0.052], [0.13, 0.165, 0.055], [0.41, 0.140, 0.055], [0.60, 0.105, 0.050], [0.78, 0.065, 0.045]].forEach(([z, h, amp], i) => { const v = S.v({ z, a: A }), r = S.across(v, waves(2.30, h, { n: 6 + i % 3, amp, color: SEA[i], seed: i + 3, thin: 1.5 })); rows.push({ v, r, z, h, i }); });
    // the water between them lies flat on the page: a sheet for every depth, and here and there a line of light
    for (const [p, d] of [[S.R.g, 1], [S.L.g, -1]]) {
      const Z = [-0.56, ...rows.map(q => q.z), 0.862], w = 1.155, g = []; reseed(21 + d);
      for (let i = 0; i < 8; i++) { const a = Z[i], b = Z[i + 1], edge = i === 7 ? Array.from({ length: 24 }, (_, k) => [d * w * (1 - k / 23), -b - 0.012 * sin(k * 1.7)]) : [[d * w, -b], [d * 0.0003, -b]]; g.push(cut(poly([[d * 0.0003, -a], [d * w, -a], ...edge]), { t: 0.001, flat: true, z: 0.0022, color: SEA[min(6, i + (i < 5 ? 1 : 0))] }));
        if (b - a > 0.10) for (let k = 0; k < 7; k++) { const x = d * (0.10 + (k + rr(0.1, 0.8)) * 0.145), y = -lerp(a, b, rr(0.22, 0.80)), l = rr(0.05, 0.10); g.push(cut(stroke(curve([[x - l, y], [x - l * 0.5, y + 0.007], [x, y], [x + l * 0.5, y - 0.007], [x + l, y]]), 0.0045), { t: 0.001, flat: true, z: 0.0034, color: i < 3 ? ink.white : 0xbfe0ec })); } }
      S.put(p, g, { noShadow: true });
    }
    [[-0.40, 0.23, 0.050, 0.5], [-0.27, 0.31, 0.034, 0.35], [0.20, 0.22, 0.040, 2.9], [0.36, 0.31, 0.052, 2.6], [-0.62, 0.32, 0.036, 0.2]].forEach(([x, z, s, a]) => S.put(x < 0 ? S.L.g : S.R.g, fish(s), { x, y: -z, z: 0.016, rz: a, rx: 0.42 }));
    { const [l] = rows[3].r, g = [...fish(0.021, { color: 0xe6f1f4 }).map(q => at(q, -0.128, 0.066, 0.006)), ...[[-0.047, 0.038, 0.0048], [-0.038, 0.053, 0.0032], [-0.050, 0.065, 0.0060], [-0.041, 0.081, 0.0038], [-0.052, 0.092, 0.0024]].map(([x, y, r]) => cut(ring(r, r * 0.34, x, y), { t: 0.002, z: 0.0050, color: 0xbfe0ec }))]; if (l) l.add(piece(g)); }
    // somebody has gone to sea in a sheet of paper
    const boat = new THREE.Group(), BX = -0.655; S.put(rows[4].v.left, boat, { x: BX, y: 0.118, z: -0.030 }); boat.add(piece([cut(poly([[-0.052, 0], [0.052, 0], [0.118, 0.078], [0.040, 0.066], [-0.040, 0.066], [-0.118, 0.078]]), { t: 0.005, z: 0.010 }), cut(poly([[-0.046, 0.004], [0.046, 0.004], [0.030, 0.062], [-0.030, 0.062]]), { t: 0.004, z: 0.015, color: 0xf1ece2 }), cut(poly([[-0.050, 0.004], [0.050, 0.004], [0.108, 0.070], [-0.108, 0.070]]), { t: 0.004, z: -0.012 })])); S.hide(boat, { y: 0.034, z: -0.003 }, { h: 0.150, r: 0.12, hop: 0.05, stiff: true });
    S.every.push((dt, t) => { boat.position.y = 0.118 + 0.008 * sin(t * 1.18 + 5.2); boat.rotation.z = 0.075 * sin(t * 0.9); });
    // ---- far away: hills, a lighthouse, a boat, clouds on their own card
    const far = S.card(-1, { z: -0.58, a: A }); S.put(far, [...hills(0.62, 0.34, { seed: 5, n: 1.2 }).map(g => at(g, -0.86, 0, 0)), at(cut(poly([[-0.028, 0], [0.028, 0], [0.019, 0.24], [-0.019, 0.24]])), -0.98, 0.29, 0.006), at(cut(rect(0.050, 0.012, 0, 0.24)), -0.98, 0.29, 0.010), at(cut(rect(0.026, 0.036, 0, 0.252)), -0.98, 0.29, 0.008), at(cut(poly([[-0.024, 0.288], [0.024, 0.288], [0, 0.318]])), -0.98, 0.29, 0.010)]);
    // the sun: a gold disc with a fringe, on a slide behind the first wave
    const sunG = new THREE.Group(), sunC = S.card(-1, { z: -0.52, a: A }); S.put(sunC, cut(rect(0.06, 0.05, -0.42, 0))); S.put(sunC, sunG, { x: -0.42, y: 0.86, z: 0.0 }); sunG.add(piece([cut(circ(0.150), { color: ink.gold, seg: 26, thin: 2.0 }), ...rays(0.165, 0.225, 28, { color: ink.gold, w: 0.62 })], { noShadow: true })); const sg = S.glow(sunG, [1.25, 0.72, 0.28], 0.9); sg.k = 0.0;
    const sky = S.v({ z: -0.62, a: A }); for (const [x, y, w, s] of [[-0.88, 0.86, 0.32, 4], [0.09, 0.88, 0.36, 7], [0.98, 0.98, 0.30, 9]]) S.put(x < 0 ? sky.left : sky.right, [...cloud(w, { seed: s }), cut(rect(0.006, y - 0.0, 0, -y), { t: 0.003 })], { x, y }); for (const [x, y, s] of [[-0.13, 0.70, 0.11], [-0.70, 0.66, 0.08], [0.25, 0.66, 0.07]]) S.put(x < 0 ? sky.left : sky.right, [...gull(s), cut(rect(0.003, y, 0, -y), { t: 0.002 })], { x, y });
    // ---- three places to jump from, each on its own card on the right
    const plank = (w, x, y, d = 0.13) => [cut(rect(w, 0.026, x, y - 0.026, 0.004), { t: 0.012, z: 0.004 }), put(cut(rect(w, d, x, 0, 0.004), { t: 0.010 }), 0, y - 0.004, -d, 0, 1, 0, -PI / 2), ...Array.from({ length: Math.round(w / 0.06) }, (_, i) => put(cut(rect(0.050, d, x - w / 2 + 0.03 + i * 0.06, 0, 0.002), { t: 0.005 }), 0, y + 0.004, -d, 0, 1, 0, -PI / 2))];
    const post = (x, y, w = 0.026) => cut(rect(w, y, x, 0, 0.004), { t: 0.02, z: -0.006 });
    const P = S.card(1, { z: 0.30, a: A }), W = S.card(1, { z: 0.01, a: A }), H = S.card(1, { z: -0.235, a: A }), py = 0.30, wy = 0.50, hy = 0.96;
    S.put(P, [...plank(0.80, 0.86, py), ...[0.49, 0.72, 0.95, 1.18].flatMap(x => [post(x, py + (x < 0.5 ? 0.12 : 0.05)), ...(x < 1.1 ? [cut(stroke([[x, 0.06], [x + 0.23, py - 0.05]], 0.010), { z: -0.012 })] : [])]), cut(circ(0.020, 0.49, py + 0.125), { t: 0.02 })]);
    reseed(9); const stones = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const w = 0.125, x = 0.52 + (r % 2) * 0.06 + i * w; if (x + w > 1.22) continue; stones.push(cut(rect(w - 0.012, 0.072, x + w / 2, 0.012 + r * 0.080, 0.012), { t: rr(0.008, 0.016), z: 0.009, seg: 3 })); } S.put(W, [cut(rect(0.70, wy, 0.865, 0, 0.006), { t: 0.012 }), ...stones, cut(rect(0.73, 0.030, 0.865, wy - 0.012, 0.008), { t: 0.034, z: 0.010 }), put(cut(rect(0.73, 0.15, 0.865, 0), { t: 0.01 }), 0, wy + 0.012, -0.15, 0, 1, 0, -PI / 2),
      ...[-0.026, 0.026].map(d => cut(rect(0.009, wy + 0.04, 0.60 + d, 0.06, 0.004), { z: 0.034, t: 0.012 })), ...Array.from({ length: 7 }, (_, i) => cut(rect(0.056, 0.009, 0.60, 0.085 + i * 0.069), { z: 0.034, t: 0.010 }))]);
    S.put(H, [...[0.80, 1.02].map(x => post(x, hy + 0.15, 0.022)), ...Array.from({ length: 5 }, (_, i) => cut(stroke([[i % 2 ? 0.80 : 1.02, i * 0.185 + 0.03], [i % 2 ? 1.02 : 0.80, i * 0.185 + 0.215]], 0.013), { z: -0.004 })), ...Array.from({ length: 12 }, (_, i) => cut(rect(0.07, 0.010, 0.91, 0.06 + i * 0.075), { z: 0.016, t: 0.008 })), ...[0.875, 0.945].map(x => cut(rect(0.010, hy - 0.04, x, 0.04), { z: 0.016, t: 0.010 })), ...plank(0.72, 0.70, hy, 0.11), cut(rect(0.24, 0.010, 0.91, hy + 0.14, 0.004), { z: 0.0 })]);
    // ---- friends
    const pals = [['friend-1', 0.30, P, 1.02, py, 0.0], ['friend-2', 0.30, W, 1.06, wy + 0.008, 0.0], ['friend-3', 0.28, P, 0.76, py, 0.0]].map(([id, h, c, x, y]) => { const g = new THREE.Group(); S.put(c, g, { x, y, z: -0.045 }); g.add(S.person(id, h, { tint: 0x9ad0c2 })); return { g, x, y, j: 0, v: 0 }; });
    // ---- you: a card with two sides, running on the one and jumping on the other
    const boy = new THREE.Group(), turn = new THREE.Group(), r = S.person('teen-run', 0.30, { tint: ink.red, flip: true }), b = S.person('teen-bomb', 0.28, { tint: ink.red, flip: false }); boy.add(turn); turn.add(r); const back = new THREE.Group(); back.rotation.y = PI; back.position.z = -0.012; turn.add(back); back.add(b); b.position.y = -0.0; const rod = piece(cut(rect(0.010, 1, 0, -1), { t: 0.004 })); boy.add(rod); rod.position.z = -0.008;
    // where he goes: up the ladder, along the boards, and off
    const T0 = 0.46, JUMP = [{ c: P, y: py, x0: 1.04, xe: 0.50, vx: 0.62, vy: 0.72, up: 0 }, { c: W, y: wy + 0.012, x0: 0.98, xe: 0.55, vx: 0.74, vy: 0.80, up: 1 }, { c: H, y: hy + 0.006, x0: 0.98, xe: 0.36, vx: 0.80, vy: 0.85, up: 1 }]; let J = JUMP[0], n = 0;
    const path = (t, o) => { const g = 3.4; if (t <= T0) { const c = J.up * 0.20, q = t / T0; if (q < c) return o.set(J.x0 === undefined ? 0 : (J === JUMP[1] ? 0.60 : 0.91), lerp(-0.12, J.y, q / c), 0.05); const e = (q - c) / (1 - c), xs = J.up ? (J === JUMP[1] ? 0.60 + 0.30 * smooth(clamp01(e * 3)) : 0.91) : J.x0; return o.set(lerp(xs, J.xe, J === JUMP[1] ? clamp01(e * 1.5 - 0.5) : e), J.y, -0.05); } const T = (J.vy + Math.sqrt(J.vy ** 2 + 2 * g * (J.y + 0.10))) / g, u = (t - T0) / (1 - T0) * T; return o.set(J.xe - J.vx * u, J.y + J.vy * u - g / 2 * u * u, -0.03); }, pv = new THREE.Vector3();
    const air = () => { const g = 3.4; return (J.vy + Math.sqrt(J.vy ** 2 + 2 * g * (J.y + 0.10))) / g; };
    const splash = crown(); let wet = 0, wv = 0, swell = 0, spinTo = 0, spin = 0, loops = 1, steps = 0; const to = k => { J = JUMP[k]; J.c.userData.soft.add(boy); J.c.userData.soft.add(splash); run.t = 0; run.v = 0; wet = 0; place(0); };
    const place = t => { path(t, pv); boy.position.copy(pv); const go = t > T0, u = clamp01((t - T0) / (1 - T0)); spinTo = go ? PI * (2 * loops - 1) * smooth(clamp01(u * 1.7)) : 0; turn.rotation.y = spinTo; turn.rotation.z = go ? 0 : sin(steps) * 0.05; boy.rotation.z = go ? lerp(0.05, 0.55, u) * (loops > 1 ? 1 + u * 1.4 : 1) : 0; turn.position.y = go ? 0 : abs(sin(steps)) * 0.016; boy.visible = t < 0.995; rod.scale.y = max(0.02, pv.y + 0.02); rod.visible = go; rod.rotation.z = -boy.rotation.z; };
    const run = S.grab({ sound: 'none', reach: 0.17, wide: 1.3, weight: 0.075, at: t => { path(t, pv); pv.y += 0.14; return J.c.userData.soft.localToWorld(pv.clone()); }, rest: () => null, set: (t, d) => { steps += abs(d) * 46; place(t); } }); J.c.userData.soft ?? S.put(J.c, new THREE.Group()); to(0);
    let under = 0;
    S.every.push((dt, t) => {
      { const up = run.t > T0 && run.t < 1 && !wet; st.score?.mix('p4', under ? { cut: 260, vol: 0.9 } : up ? { cut: 1300, vol: 0.55 } : { cut: 20000, vol: 0.95 }, up || under ? 0.04 : 0.14); }
      if (!run.held && run.t > T0 && run.t < 1) run.move(run.t + dt / air() * (1 - T0) * 0.92); else if (!run.held && run.on && run.t > 0.02 && run.t <= T0) { run.v = max(run.v, 0.25); run.move(run.t + dt * 0.55); }       // once he's off, he's off
      if (run.t >= 1 && !wet) { wet = 1; wv = 9; swell = 1; path(1, pv); splash.position.set(pv.x + 0.05, 0.10 + (rows.find(q => q.z > J.c.fold.z)?.h ?? 0.1) * 0.5, 0.02); st.sfx('splash'); st.eyes.shake = max(st.eyes.shake, 0.5); splash.u = 0; splash.v = 11; }
      if (splash.u !== undefined) { splash.v += (-(splash.u) * 34 - splash.v * 3.2) * dt; splash.u = splash.u + splash.v * dt; if (splash.u < 0) { splash.u = 0; splash.v = 0; } splash.set(min(1.3, splash.u * 0.62)); }
      swell *= Math.exp(-dt * 0.7); for (const q of rows) for (const m of q.r) if (m) { m.position.y = -0.012 + sin(t * (0.9 + q.i * 0.07) + q.i * 1.3) * (0.008 + 0.022 * swell); }
      for (const p of pals) { if (p.g.position.y > p.y || p.v > 0) { p.v -= 5.2 * dt; p.g.position.y = max(p.y, p.g.position.y + p.v * dt); if (p.g.position.y <= p.y) p.v = 0; } p.g.rotation.z = sin(t * 3 + p.x * 9) * 0.03 * (p.v ? 3 : 1); }
      void spin; void wv;
    });
    const cheer = k => pals.forEach((p, i) => st.wait(i * 0.12).then(() => { p.v = 0.75 * k; p.g.position.y += 0.001; }));
    const setSun = q => { sunG.position.y = lerp(0.86, 0.17, q); sg.k = smooth(clamp01(q * 1.4 - 0.2)); S.own = { ...p4.light, az: lerp(-36, -24, q), el: lerp(34, 9, q), sun: [lerp(1.50, 1.75, q), lerp(1.26, 0.80, q), lerp(0.92, 0.34, q)], sky: [lerp(0.44, 0.40, q), lerp(0.50, 0.36, q), lerp(0.58, 0.44, q)], bloom: lerp(0.055, 0.12, q) }; S.hour = lerp(14.2, 19.2, q); }; let sq = 0; const sink = (q, d = 2.4) => { const a = sq; sq = q; return st.tween(d, p => setSun(lerp(a, q, p))); };
    return {
      run, to, setSun, pals, splash, JUMP, async play(st) {
        const e = st.eyes, side = [{ p: [0.08, 0.60, 1.95], t: [0.24, 0.36, 0.25], fov: 34, ap: 0.018 }, { p: [0.00, 0.68, 2.44], t: [0.20, 0.555, -0.08], fov: 36, ap: 0.015 }, { p: [-0.10, 0.80, 2.45], t: [0.26, 0.60, -0.15], fov: 36, ap: 0.013 }];
        const jump = async (k, o = {}) => { to(k); loops = k === 2 ? 2 : 1; st.shot(side[k], o.d ?? 1.7); run.on = true; await st.until(() => run.t > T0, { hint: run, auto: () => { run.move(max(run.t, 0.03)); } }); cheer(1); st.sfx('whoosh'); };
        const land = () => st.until(() => wet > 0, { auto: () => {} });
        st.voice.ready('p4.*'); setSun(0); st.shot(p4.shot, 2.4); await st.wait(1.3); await st.say('p4.intro'); await st.wait(0.2);
        st.say('p4.june', { lines: [0, 1] }); await jump(0); await land(); run.on = false; sink(0.28); await st.wait(1.2); st.words.clear();
        st.say('p4.june', { lines: [1, 2] }); await jump(1); await land(); run.on = false; sink(0.55); await st.wait(1.0); await jump(2, { d: 1.9 }); await land(); run.on = false; sink(0.8); await st.wait(1.3); st.words.clear();
        // the edge of the page. This time the camera is you
        await st.say('p4.june', { lines: [2, 3] }); const EDGE = { p: [0.04, 0.78, 1.42], t: [-0.06, 0.52, -0.5], fov: 50, ap: 0.006, sway: 0.4 }; st.shot(EDGE, 2.2); await st.wait(1.6);
        const dive = S.grab({ sound: 'none', drag: [0, -1, 0.42], reach: 3, wide: 4, at: () => S.w(S.j.g, 0, 0.45, 0.5), lureAt: k => S.w(S.j.g, 0, 0.12 + 0.5 * k, 0.6), weight: 0.12, rest: (t, v) => t + v * 0.3 > 0.28 ? 1 : 0, stiff: 30, damp: 9 }); dive.on = true;
        await st.until(() => dive.t > 0.3, { hint: dive, auto: () => { dive.goal = 1; } }); dive.on = false; st.hands.drop(); st.words.clear(); st.sfx('whoosh'); cheer(1.6); st.score?.drop('p4', 0.5); const hi = st.score?.once('high', { vol: 1.1 }); let u = 0; const Q = new THREE.CatmullRomCurve3([[0.04, 0.78, 1.42], [0.03, 0.98, 1.12], [-0.02, 1.10, 0.78], [-0.06, 0.86, 0.46], [-0.08, 0.30, 0.29], [-0.08, 0.055, 0.265]].map(a => new THREE.Vector3(...a))), T = new THREE.CatmullRomCurve3([[-0.06, 0.52, -0.5], [-0.10, 0.75, -0.6], [-0.16, 0.60, -0.5], [-0.12, 0.10, -0.1], [-0.10, -0.2, 0.18], [-0.08, 0.16, -0.05]].map(a => new THREE.Vector3(...a))), qa = new THREE.Vector3();
        e.follow = g => { Q.getPoint(u, qa); g[0] = qa.x; g[1] = qa.y; g[2] = qa.z; T.getPoint(u, qa); g[3] = qa.x; g[4] = qa.y; g[5] = qa.z; const k = smooth(clamp01((u - 0.60) / 0.34)); g[8] = lerp(-0.1, -0.09, k); g[9] = lerp(0.4, 0.075, k); g[10] = lerp(-0.4, 0.135, k); }; e.time = 0.22; st.say('p4.friends.go', { vol: 0.8, quiet: true }); const fall = st.tween(6.6, p => { u = p < 0.80 ? p * 0.80 : 0.64 + (p - 0.8) / 0.2 * 0.36; }, x => x); await st.say('p4.jump'); await fall; hi?.stop(0.15); under = 1; st.score?.bed('p4', { vol: 0.9, cut: 260, fade: 0.3 }); st.sfx('plunge'); st.gfx.look.soft = 0.3; S.own = { ...S.own, sky: [0.22, 0.36, 0.52] };
        st.words.clear(); await st.wait(0.4); await st.say('p4.splash', { lines: [0, 1] }); await st.wait(0.3); st.gfx.look.soft = 0; e.follow = null; under = 0; st.sfx('gasp'); setSun(0.8); to(1); st.shot({ p: [-0.04, 0.50, 2.20], t: [0.18, 0.61, 0.0], fov: 36, ap: 0.016 }, 1.5); swell = 0.7; run.on = false; const climb = st.tween(4.2, p => { if (!run.held) run.move(p * 0.090); }); await st.say('p4.splash', { lines: [1, 4] }); await climb; await st.wait(0.4); st.words.clear();
        // the question
        st.shot({ p: [-0.14, 0.76, 2.40], t: [-0.04, 0.51, 0.0], fov: 36, ap: 0.014 }, 4); sink(0.95, 6); st.score?.drop('p4', 5); await st.say('p4.ask'); await st.yours.say({ mark: '?', keep: 'pier', actor: 'p4.you.ask', each: l => { swell = max(swell, l * 0.5); } }); st.say('p4.friends.yes'); st.score?.bed('p4eve', { vol: 0.95, fade: 2.4 }); st.foley?.breeze?.({ gull: 0, crickets: 0.6, sea: 0.6 }, 4); cheer(1.4); st.words.clear(); await st.wait(0.6);
        st.say('p4.yes'); run.on = true; run.t = max(run.t, 0.09); await st.until(() => run.t > T0, { hint: run, auto: () => { run.move(run.t + 0.02); } }); cheer(1.8); st.sfx('whoosh'); await land(); run.on = false; await st.wait(2.2); st.shot({ p: [-0.35, 1.0, 3.0], t: [-0.10, 0.42, -0.05], fov: 35, ap: 0.012 }, 5); await st.wait(2.4); S.done?.();
      },
    };
  },
};
void [ring, star, rnd, hole, stroke, curve, windowFrame, cos, floor];
