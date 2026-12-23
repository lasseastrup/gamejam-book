// Page 4. The pier. Nobody throws you any more. A lifebuoy floats in a slot on
// one of the front waves, and the paper stick the boy in the red shorts stands on goes with it.
// Push it out to sea: he runs, and jumps. Bring it back: he comes up the ladder.
// Off the pier, off the harbour wall, off the high board. The last time it is you who jumps.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, ink, piece, reseed, rr, rnd } from '../paper/sheet.js';
import { waves, cloud, gull, stroke, curve, at, lerp, rays } from '../paper/kit.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs, sqrt } = Math, A = 99, WOOD = [0xecdfc8, 0xe4d3b6, 0xf1e7d5], STONE = [0xd3dade, 0xc6d0d5, 0xdfe5e7], IRON = 0xf3f1ec, SEA = [0xcfe6ee, 0xa9d3e3, 0x7cbbd8, 0x519fcb, 0x2f80b8, 0x2468a2, 0x1c4f87];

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
      // (in three pieces: what is next to the fold is pressed flat when a page goes over, and must not take the rest of the sea with it)
      for (let i = 0; i < 8; i++) { const a = Z[i], b = Z[i + 1], front = x => i === 7 ? -b - 0.012 * sin((1 - x / w) * 23 * 1.7) : -b; for (const [x0, x1, n] of [[0.0003, 0.022, 1], [0.022, 0.09, 1], [0.09, w, 23]]) g.push(cut(poly([[d * x0, -a], [d * x1, -a], ...Array.from({ length: (i === 7 ? n : 1) + 1 }, (_, k, m = i === 7 ? n : 1) => { const x = lerp(x1, x0, k / m); return [d * x, front(x)]; })]), { t: 0.001, flat: true, z: 0.0022, color: SEA[min(6, i + (i < 5 ? 1 : 0))] }));
        if (b - a > 0.10) for (let k = 0; k < 7; k++) { const x = d * (0.10 + (k + rr(0.1, 0.8)) * 0.145), y = -lerp(a, b, rr(0.22, 0.80)), l = rr(0.05, 0.10); g.push(cut(stroke(curve([[x - l, y], [x - l * 0.5, y + 0.007], [x, y], [x + l * 0.5, y - 0.007], [x + l, y]]), 0.0045), { t: 0.001, flat: true, z: 0.0034, color: i < 3 ? ink.white : 0xbfe0ec })); } }
      S.put(p, g, { noShadow: true });
    }
    [[-0.40, 0.23, 0.050, 0.5], [-0.27, 0.31, 0.034, 0.35], [0.20, 0.22, 0.040, 2.9], [0.36, 0.31, 0.052, 2.6], [-0.62, 0.32, 0.036, 0.2]].forEach(([x, z, s, a]) => S.put(x < 0 ? S.L.g : S.R.g, fish(s), { x, y: -z, z: 0.016, rz: a, rx: 0.42 }));
    { const [l] = rows[3].r, g = [...fish(0.021, { color: 0xe6f1f4 }).map(q => at(q, -0.128, 0.066, 0.006)), ...[[-0.047, 0.038, 0.0048], [-0.038, 0.053, 0.0032], [-0.050, 0.065, 0.0060], [-0.041, 0.081, 0.0038], [-0.052, 0.092, 0.0024]].map(([x, y, r]) => cut(ring(r, r * 0.34, x, y), { t: 0.002, z: 0.0050, color: 0xbfe0ec }))]; if (l) l.add(piece(g)); }
    // somebody has gone to sea in a sheet of paper
    const boat = new THREE.Group(), BX = -0.655; S.put(rows[4].v.left, boat, { x: BX, y: 0.118, z: -0.030 }); boat.add(piece([cut(poly([[-0.052, 0], [0.052, 0], [0.118, 0.078], [0.040, 0.066], [-0.040, 0.066], [-0.118, 0.078]]), { t: 0.005, z: 0.010 }), cut(poly([[-0.046, 0.004], [0.046, 0.004], [0.030, 0.062], [-0.030, 0.062]]), { t: 0.004, z: 0.015, color: 0xf1ece2 }), cut(poly([[-0.050, 0.004], [0.050, 0.004], [0.108, 0.070], [-0.108, 0.070]]), { t: 0.004, z: -0.012 })])); S.hide(boat, { y: 0.034, z: -0.003 }, { h: 0.150, r: 0.12, hop: 0.05, stiff: true });
    S.every.push((dt, t) => { boat.position.y = 0.118 + 0.008 * sin(t * 1.18 + 5.2); boat.rotation.z = 0.075 * sin(t * 0.9); });
    // ---- far away: hills, a lighthouse, a boat, clouds on their own card
    const far = S.card(-1, { z: -0.58, a: A }), LX = -0.96; S.put(far, [
      cut(poly(curve([[-1.17, 0], [-1.17, 0.215], [-1.10, 0.290], [-1.02, 0.338], [-0.90, 0.338], [-0.80, 0.300], [-0.71, 0.272], [-0.62, 0.215], [-0.55, 0.12], [-0.53, 0]], 6)), { z: 0.004, color: 0xd3dcc6 }), cut(poly(curve([[-1.15, 0], [-1.15, 0.17], [-1.06, 0.262], [-0.93, 0.285], [-0.80, 0.255], [-0.66, 0.222], [-0.57, 0.11], [-0.56, 0]], 6)), { z: 0.012, color: 0xc4d1b6 }),
      ...[cut(poly([[-0.030, 0], [0.030, 0], [0.020, 0.24], [-0.020, 0.24]])), at(cut(poly([[-0.0262, 0], [0.0262, 0], [0.0236, 0.05], [-0.0236, 0.05]]), { color: 0x93b4c6 }), 0, 0.055, 0.003), at(cut(poly([[-0.0224, 0], [0.0224, 0], [0.0202, 0.045], [-0.0202, 0.045]]), { color: 0x93b4c6 }), 0, 0.155, 0.003), cut(rect(0.054, 0.012, 0, 0.24), { z: 0.004, color: 0x7e9fb2 }), cut(rect(0.028, 0.036, 0, 0.252), { z: 0.001, color: ink.gold }), cut(poly([[-0.026, 0.288], [0.026, 0.288], [0, 0.320]]), { z: 0.004, color: 0x7e9fb2 })].map(g => at(g, LX, 0.318, -0.010))]);
    // the sun: a gold disc with a fringe on a strip of paper, in a slot behind the first wave
    const sunG = new THREE.Group(), sunC = S.card(-1, { z: -0.52, a: A }); S.put(sunC, cut(rect(0.10, 0.05, -0.42, 0))); S.put(sunC, sunG, { x: -0.42, y: 0.86, z: 0.0 }); sunG.add(piece([cut(circ(0.150), { color: ink.gold, seg: 26, thin: 2.0 }), ...rays(0.165, 0.225, 28, { color: ink.gold, w: 0.62 })], { noShadow: true })); const sunS = piece(cut(rect(0.030, 1, 0, -1), { t: 0.004, color: 0xf4ead2 })); sunS.position.z = -0.006; sunG.add(sunS); const sg = S.glow(sunG, [1.25, 0.72, 0.28], 0.9); sg.k = 0.0;
    const sky = S.v({ z: -0.62, a: A }); for (const [x, y, w, s] of [[-0.88, 0.86, 0.32, 4], [0.09, 0.88, 0.36, 7], [0.98, 0.98, 0.30, 9]]) S.put(x < 0 ? sky.left : sky.right, [...cloud(w, { seed: s }), cut(rect(0.007, y, 0, -y), { t: 0.003 })], { x, y }); for (const [x, y, s] of [[-0.13, 0.70, 0.11], [-0.70, 0.66, 0.08], [0.25, 0.66, 0.07]]) S.put(x < 0 ? sky.left : sky.right, [...gull(s), cut(rect(0.0045, y, 0, -y), { t: 0.002 })], { x, y });
    // ---- three places to jump from, each on its own card on the right
    const plank = (w, x, y, d = 0.13) => [cut(rect(w, 0.026, x, y - 0.026, 0.004), { t: 0.012, z: 0.004, color: WOOD[1] }), put(cut(rect(w, d, x, 0, 0.004), { t: 0.010, color: WOOD[1] }), 0, y - 0.004, -d, 0, 1, 0, -PI / 2), ...Array.from({ length: Math.round(w / 0.06) }, (_, i) => put(cut(rect(0.050, d, x - w / 2 + 0.03 + i * 0.06, 0, 0.002), { t: 0.005, color: WOOD[i * 2 % 3] }), 0, y + 0.004, -d, 0, 1, 0, -PI / 2))];
    const post = (x, y, w = 0.026, color = WOOD[0]) => cut(rect(w, y, x, 0, 0.004), { t: 0.02, z: -0.006, color });
    const P = S.card(1, { z: 0.30, a: A }), W = S.card(1, { z: 0.01, a: A }), H = S.card(1, { z: -0.235, a: A }), py = 0.30, wy = 0.50, hy = 0.96;
    S.put(P, [...plank(0.80, 0.86, py), ...[0.49, 0.72, 0.95, 1.18].flatMap(x => [post(x, py + (x < 0.5 ? 0.12 : 0.05)), ...(x < 1.1 ? [cut(stroke([[x, 0.06], [x + 0.23, py - 0.05]], 0.010), { z: -0.012, color: WOOD[1] })] : [])]), cut(circ(0.020, 0.49, py + 0.125), { t: 0.02, color: ink.gold })]);
    reseed(9); const stones = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const w = 0.125, x = 0.52 + (r % 2) * 0.06 + i * w; if (x + w > 1.22) continue; stones.push(cut(rect(w - 0.012, 0.072, x + w / 2, 0.012 + r * 0.080, 0.012), { t: rr(0.008, 0.016), z: 0.009, seg: 3, color: STONE[(r * 5 + i * 2) % 3] })); } S.put(W, [cut(rect(0.70, wy, 0.865, 0, 0.006), { t: 0.012, color: 0xb4c0c6 }), ...stones, cut(rect(0.73, 0.030, 0.865, wy - 0.012, 0.008), { t: 0.034, z: 0.010, color: STONE[2] }), put(cut(rect(0.73, 0.15, 0.865, 0), { t: 0.01, color: STONE[2] }), 0, wy + 0.012, -0.15, 0, 1, 0, -PI / 2),
      ...[-0.026, 0.026].map(d => cut(rect(0.009, wy + 0.04, 0.60 + d, 0.06, 0.004), { z: 0.034, t: 0.012 })), ...Array.from({ length: 7 }, (_, i) => cut(rect(0.056, 0.009, 0.60, 0.085 + i * 0.069), { z: 0.034, t: 0.010 }))]);
    S.put(H, [...[0.80, 1.02].map(x => post(x, hy + 0.15, 0.022, IRON)), ...Array.from({ length: 5 }, (_, i) => cut(stroke([[i % 2 ? 0.80 : 1.02, i * 0.185 + 0.03], [i % 2 ? 1.02 : 0.80, i * 0.185 + 0.215]], 0.013), { z: -0.004 })), ...Array.from({ length: 12 }, (_, i) => cut(rect(0.07, 0.010, 0.91, 0.06 + i * 0.075), { z: 0.016, t: 0.008 })), ...[0.875, 0.945].map(x => cut(rect(0.010, hy - 0.04, x, 0.04), { z: 0.016, t: 0.010 })), ...plank(0.72, 0.70, hy, 0.11), cut(rect(0.24, 0.010, 0.91, hy + 0.14, 0.004), { z: 0.0 })]);
    // ---- friends
    const pals = [['friend-1', 0.30, P, 1.12, py], ['friend-2', 0.30, W, 1.10, wy + 0.008], ['friend-3', 0.28, P, 0.985, py]].map(([id, h, c, x, y]) => { const g = new THREE.Group(); S.put(c, g, { x, y, z: -0.075 }); g.add(S.person(id, h, { tint: 0x9ad0c2 })); return { g, x, y, j: 0, v: 0 }; });
    // ---- you: a card with two sides, running on the one and jumping on the other, on a paper stick that goes down into a slot between two waves. He is always in front of what he runs along
    const HIP = 0.115, DEEP = -0.36, GRAV = 3.4, boy = new THREE.Group(), turn = new THREE.Group(), back = new THREE.Group(), run = S.person('teen-run', 0.30, { tint: ink.red, flip: true }), bomb = S.person('teen-bomb', 0.28, { tint: ink.red, flip: false }), rod = piece(cut(rect(0.016, 1, 0, -1), { t: 0.005 })); run.position.y = bomb.position.y = -HIP; back.rotation.y = PI; back.position.z = -0.012; back.add(bomb); turn.add(run, back); rod.position.z = -0.022; boy.add(turn, rod);
    // three places. xl: the ladder, x0: where he starts, xe: where the boards end, xs: where he goes in, swim: how far he looks out of the water there, qc: how much of the way back is ladder
    const JUMP = [{ c: P, y: py, xl: 0.84, x0: 0.84, xe: 0.50, xs: 0.09, vy: 0.74, swim: -0.030, qc: 0.9 }, { c: W, y: wy + 0.012, xl: 0.60, x0: 0.90, xe: 0.55, xs: 0.08, vy: 0.82, swim: 0.000, qc: 0.76 }, { c: H, y: hy + 0.006, xl: 0.91, x0: 0.90, xe: 0.37, xs: 0.07, vy: 0.90, swim: 0.030, qc: 0.93 }];
    for (const j of JUMP) { j.T = (j.vy + sqrt(j.vy ** 2 + 2 * GRAV * (j.y - DEEP))) / GRAV; j.te = (j.x0 - j.xe) / (j.x0 - j.xs); if (!j.c.userData.soft) S.put(j.c, new THREE.Group()); }
    const LEGS = [[0, 0], [1, 1], [1, 0], [2, 1], [2, 0], [1, 1], [1, 0]], DAY = [0, 0.22, 0.30, 0.50, 0.57, 0.78, 0.90, 1];      // out, back, out, back, out ... and with every one of them it gets a little later
    let n = 0, steps = 0, wet = 1; const pv = new THREE.Vector3(), splash = crown(); splash.v = 0;
    // he is two cards, back to back, and their outlines differ. Only the one that faces you is there: the blank back of the other would stick out behind him
    const nz = new THREE.Vector3(), away = new THREE.Vector3(), sides = () => { turn.updateWorldMatrix(true, false); nz.setFromMatrixColumn(turn.matrixWorld, 2); run.visible = nz.dot(away.setFromMatrixPosition(turn.matrixWorld).sub(st.gfx.cam.position)) <= 0; back.visible = !run.visible; };
    const path = (j, up, t, o) => {
      if (!up) { const x = lerp(j.x0, j.xs, t); if (t <= j.te) return o.set(x, j.y, 0.05); const u = (t - j.te) / (1 - j.te) * j.T; return o.set(x, j.y + j.vy * u - GRAV / 2 * u * u, 0.05); }
      const q = 1 - t, x1 = j.xs + 0.05; if (q < 0.11) return o.set(lerp(j.xs, x1, q / 0.11), lerp(DEEP, j.swim, smooth(q / 0.11)), 0.05);
      if (q < 0.40) { const k = (q - 0.11) / 0.29; return o.set(lerp(x1, j.xl, k), j.swim + 0.010 * sin(k * 15), 0.05); }
      return q < j.qc ? o.set(j.xl, lerp(j.swim, j.y, (q - 0.40) / (j.qc - 0.40)), 0.05) : o.set(lerp(j.xl, j.x0, (q - j.qc) / (1 - j.qc)), j.y, 0.05);
    };
    const place = t => {
      const [k, up] = LEGS[n], j = JUMP[k], air = !up && t > j.te, u = air ? clamp01((t - j.te) / (1 - j.te)) : 0, wade = up && 1 - t < 0.40; path(j, up, t, pv); const y = min(pv.y, lerp(0.57 - j.c.fold.z, 3, clamp01((S.j.th - 1.0) / 1.4))); boy.position.set(pv.x, y + HIP, pv.z);      // (a book that shuts pushes his stick down)
      turn.rotation.y = air ? PI * (k === 2 ? 3 : 1) * smooth(clamp01(u * 1.6)) : 0; turn.rotation.z = air ? lerp(0.05, 0.60, u) * (k === 2 ? 1 + u * 1.4 : 1) : wade ? 0.10 * sin(t * 40) : sin(steps) * 0.05; turn.position.y = air || wade ? 0 : abs(sin(steps)) * 0.014;
      boy.visible = y > -0.33; rod.visible = y + HIP > 0.03; rod.scale.y = max(0.02, y + HIP); sides();
    };
    const onto = k => { for (const m of [boy, splash]) JUMP[k].c.userData.soft.add(m); }; onto(0);
    // ---- the lifebuoy, in a slot along the crest of the last wave but one. It goes where he goes
    const RI = 5, RW = rows[RI], CR = crest(2.30, 8, 0.050, RI + 3), bx = t => lerp(0.90, 0.13, t), by = x => RW.h + CR(x) + 0.047, buoy = new THREE.Group(), R0 = 0.092; S.put(RW.v.right, buoy, { x: bx(0), y: by(bx(0)), z: 0.020 });
    S.put(RW.v.right, cut(stroke(curve(Array.from({ length: 30 }, (_, i) => { const x = lerp(0.07, 1.0, i / 29); return [x, RW.h + CR(x) - 0.034]; })), 0.006), { t: 0.001, z: 0.0095, color: 0x123c70 }));
    buoy.add(piece([cut(ring(R0, 0.037), { t: 0.012, color: 0xfbf6ec, seg: 40 }), ...[0, 1, 2, 3].map(i => { const a0 = i * PI / 2 + PI / 4 - 0.40, arc = (r, a, b) => Array.from({ length: 9 }, (_, k) => { const a1 = lerp(a, b, k / 8); return [cos(a1) * r, sin(a1) * r]; }); return cut(poly([...arc(R0 + 0.003, a0, a0 + 0.80), ...arc(R0 - 0.040, a0 + 0.80, a0)]), { t: 0.008, z: 0.010, color: ink.red }); }),
      ...[0, 1, 2, 3].map(i => cut(stroke(Array.from({ length: 9 }, (_, k) => { const a = i * PI / 2 - PI / 4 + 0.36 + k / 8 * 0.85, r = R0 + 0.006 + 0.013 * sin(k / 8 * PI); return [cos(a) * r, sin(a) * r]; }), 0.005), { t: 0.004, z: 0.004, color: 0xe6d6b8 })), cut(rect(0.022, 0.05, 0, -R0 - 0.030), { t: 0.004, z: -0.004 })]));
    let ox = 0, oy = 0; const seat = t => { const x = bx(t) + ox; buoy.position.set(x, by(x) + oy, 0.020); };
    const float = S.grab({ sound: 'drag', reach: 0.15, wide: 1.45, weight: 0.10, stiff: 30, damp: 9, at: t => { const x = bx(t); return RW.v.right.userData.soft.localToWorld(pv.set(x, by(x), 0.03).clone()); }, rest: t => { const [k, up] = LEGS[n]; return !up && t > JUMP[k].te + 0.01 ? 1 : null; },      // once he's off, he's off
      set: (t, d) => { steps += abs(d) * 40; const [, up] = LEGS[n], p = up ? 1 - t : t; seat(t); place(t); setSun(lerp(DAY[n], DAY[n + 1], smooth(p))); if (p > 0.982 && n < LEGS.length - 1) { n++; onto(LEGS[n][0]); place(t); } } });
    let under = 0, off = 0, out = 0, swell = 0; const tmp = new THREE.Vector3(), where = (j, up) => path(j, up, float.t, tmp), dunk = (j, up, v) => { splash.position.set(where(j, up).x, 0.10 + (rows.find(q => q.z > j.c.fold.z + 0.05)?.h ?? 0.1) * 0.5, 0.05); splash.u = 0; splash.v = v; };
    S.every.push((dt, t) => {
      const [k, up] = LEGS[n], j = JUMP[k], t1 = float.t, y1 = where(j, up).y, fly = !up && t1 > j.te && y1 > 0.02;
      st.score?.mix('p4', under ? { cut: 260, vol: 0.9 } : fly ? { cut: 1300, vol: 0.55 } : { cut: 20000, vol: 0.95 }, fly || under ? 0.04 : 0.14);
      if (fly && !off) { off = 1; st.sfx('whoosh'); cheer(1); } if (!fly && !up && t1 < j.te) off = 0;
      // in he goes, and out he comes
      if (!up && y1 < 0 && !wet) { wet = 1; swell = 1; dunk(j, up, 11); st.sfx('splash'); st.eyes.shake = max(st.eyes.shake, 0.5); } if (!up && t1 < j.te) wet = 0; if (up) { if (1 - t1 > 0.06 && !out) { out = 1; swell = max(swell, 0.5); dunk(j, up, 5); st.sfx('splash', { vol: 0.35 }); } if (1 - t1 < 0.03) out = 0; }
      if (splash.u !== undefined) { splash.v += (-splash.u * 34 - splash.v * 3.2) * dt; splash.u += splash.v * dt; if (splash.u < 0) splash.u = splash.v = 0; splash.set(min(1.3, splash.u * 0.62)); }
      // the sea takes the lifebuoy along a little, and him with it
      const calm = float.held ? 0.25 : 1; ox = 0.011 * calm * sin(t * 1.05); oy = 0.006 * sin(t * 1.7 + 1) + (RW.r[1]?.position.y ?? 0) + 0.012; seat(t1); buoy.rotation.z = -bx(t1) * 7 + 0.09 * sin(t * 1.05 + 0.6); if (!fly) boy.position.x = where(j, up).x + ox * 0.8;
      swell *= Math.exp(-dt * 0.7); for (const q of rows) for (const m of q.r) if (m) { m.position.y = -0.012 + sin(t * (0.9 + q.i * 0.07) + q.i * 1.3) * (0.008 + 0.022 * swell); }
      for (const p of pals) { if (p.g.position.y > p.y || p.v > 0) { p.v -= 5.2 * dt; p.g.position.y = max(p.y, p.g.position.y + p.v * dt); if (p.g.position.y <= p.y) p.v = 0; } p.g.rotation.z = sin(t * 3 + p.x * 9) * 0.03 * (p.v ? 3 : 1); }
    });
    const cheer = k => pals.forEach((p, i) => st.wait(i * 0.12).then(() => { p.v = 0.75 * k; p.g.position.y += 0.001; }));
    function setSun(q) { sunG.position.y = lerp(0.86, 0.17, q); sunS.scale.y = sunG.position.y; sg.k = smooth(clamp01(q * 1.4 - 0.2)); S.own = { ...p4.light, az: lerp(-36, -24, q), el: lerp(34, 9, q), sun: [lerp(1.50, 1.75, q), lerp(1.26, 0.80, q), lerp(0.92, 0.34, q)], sky: [lerp(0.44, 0.40, q), lerp(0.50, 0.36, q), lerp(0.58, 0.44, q)], bloom: lerp(0.055, 0.12, q) }; S.hour = lerp(14.2, 19.2, q); } setSun(0); place(0); seat(0); S.press.push({ press: (s, k) => { if (k.th < 2.6) place(float.t); } });
    const go = (k, t) => { n = k; onto(LEGS[n][0]); float.t = 0; float.move(t); place(t); setSun(DAY[k]); };
    return {
      float, setSun, pals, splash, states: { run: () => go(0, 0.3), air: () => go(2, 0.6), sea: () => go(3, 0.7), ladder: () => go(3, 0.3), board: () => go(4, 0.7), end: () => go(6, 1) }, async play(st) {
        const e = st.eyes, SIDE = [{ p: [0.16, 0.73, 2.10], t: [0.35, 0.345, 0.25], fov: 33, ap: 0.014 }, { p: [0.09, 0.84, 2.42], t: [0.29, 0.44, 0.08], fov: 35, ap: 0.013 }, { p: [-0.02, 1.02, 3.02], t: [0.24, 0.68, 0.0], fov: 37, ap: 0.012 }];
        let talk = Promise.resolve(); const tell = (id, a, b, o) => { talk = talk.then(() => st.say(id, { lines: [a, b], ...o })); return talk; };
        const push = (to, d) => st.reach(float, to, { d });
        // he comes up by himself, and the lifebuoy with him
        const bob = async s => { await st.wait(s); if (!float.held && float.t > 0.95) float.goal = 0.86; };
        st.voice.ready('p4.*'); st.shot(p4.shot, 2.4); await st.wait(1.3); await st.say('p4.intro', { lines: [0, 1] }); st.shot(SIDE[0], 3.4); await st.say('p4.intro', { lines: [1, 2] }); await st.wait(0.2);
        tell('p4.june', 0, 1); await push(1, 1.9); bob(1.0); await st.wait(0.7); st.shot(SIDE[1], 2.2); await push(0, 2.0); st.words.clear();
        tell('p4.june', 1, 2); await push(1, 1.9); bob(1.0); await st.wait(0.7); st.shot(SIDE[2], 2.4); await push(0, 2.4);
        tell('p4.june', 2, 3); await push(1, 2.1); float.on = false; st.hands.drop(); await talk; await st.wait(1.2); st.words.clear();
        // the edge of the page. This time the camera is you
        await st.say('p4.june', { lines: [3, 4] }); const EDGE = { p: [0.04, 0.78, 1.42], t: [-0.06, 0.52, -0.5], fov: 50, ap: 0.006, sway: 0.4 }; st.shot(EDGE, 2.2); await st.wait(1.6);
        const dive = S.grab({ sound: 'none', drag: [0, -1, 0.42], reach: 3, wide: 4, at: () => S.w(S.j.g, 0, 0.45, 0.5), lureAt: k => S.w(S.j.g, 0, 0.12 + 0.5 * k, 0.6), weight: 0.12, rest: (t, v) => t + v * 0.3 > 0.28 ? 1 : 0, stiff: 30, damp: 9 }); dive.on = true;
        await st.until(() => dive.t > 0.3, { hint: dive, auto: () => { dive.goal = 1; } }); dive.on = false; st.hands.drop(); st.words.clear(); st.sfx('whoosh'); cheer(1.6); st.score?.drop('p4', 0.5); const hi = st.score?.once('high', { vol: 1.1 }); let u = 0; const Q = new THREE.CatmullRomCurve3([[0.04, 0.78, 1.42], [0.03, 0.98, 1.12], [-0.02, 1.10, 0.78], [-0.06, 0.86, 0.46], [-0.08, 0.30, 0.29], [-0.08, 0.055, 0.265]].map(a => new THREE.Vector3(...a))), T = new THREE.CatmullRomCurve3([[-0.06, 0.52, -0.5], [-0.10, 0.75, -0.6], [-0.16, 0.60, -0.5], [-0.12, 0.10, -0.1], [-0.10, -0.2, 0.18], [-0.08, 0.16, -0.05]].map(a => new THREE.Vector3(...a))), qa = new THREE.Vector3();
        e.follow = g => { Q.getPoint(u, qa); g[0] = qa.x; g[1] = qa.y; g[2] = qa.z; T.getPoint(u, qa); g[3] = qa.x; g[4] = qa.y; g[5] = qa.z; const k = smooth(clamp01((u - 0.60) / 0.34)); g[8] = lerp(-0.1, -0.09, k); g[9] = lerp(0.4, 0.075, k); g[10] = lerp(-0.4, 0.135, k); }; e.time = 0.22; st.say('p4.friends.go', { vol: 0.8, quiet: true }); const fall = st.tween(6.6, p => { u = p < 0.80 ? p * 0.80 : 0.64 + (p - 0.8) / 0.2 * 0.36; }, x => x); await st.say('p4.jump'); await fall; hi?.stop(0.15); under = 1; st.score?.bed('p4', { vol: 0.9, cut: 260, fade: 0.3 }); st.sfx('plunge'); st.gfx.look.soft = 0.3; S.own = { ...S.own, sky: [0.22, 0.36, 0.52] };
        st.words.clear(); await st.wait(0.4); await st.say('p4.splash', { lines: [0, 1] }); await st.wait(0.3); st.gfx.look.soft = 0; e.follow = null; under = 0; st.sfx('gasp'); st.shot({ p: [0.00, 0.80, 2.40], t: [0.22, 0.42, 0.06], fov: 35, ap: 0.014 }, 1.5); swell = 0.7; float.on = true; float.goal = 0.86; const up = push(0, 3.4); await tell('p4.splash', 1, 2); await st.until(() => float.t < 0.50, { hint: float }); await tell('p4.splash', 2, 4); await up; await st.wait(0.4); st.words.clear();
        // the question
        float.on = false; st.hands.drop(); st.shot({ p: [-0.10, 0.92, 2.72], t: [0.04, 0.47, 0.0], fov: 36, ap: 0.012 }, 4); st.score?.drop('p4', 5); await st.say('p4.ask'); await st.three('p4.you.ask', { mark: '?', each: l => { swell = max(swell, l * 0.7); } }); st.say('p4.friends.yes'); st.score?.bed('p4eve', { vol: 0.95, fade: 2.4 }); st.foley?.breeze?.({ gull: 0, crickets: 0.6, sea: 0.6 }, 4); cheer(1.4); await st.wait(0.8); st.words.clear();
        const last = push(1, 2.2); await st.wait(0.5); st.say('p4.yes'); await last; cheer(1.8); float.on = false; st.hands.drop(); await st.wait(2.2); st.shot({ p: [-0.35, 1.0, 3.0], t: [-0.10, 0.42, -0.05], fov: 35, ap: 0.012 }, 5); await st.wait(2.4); S.done?.();
      },
    };
  },
};
// how high the crest of a row of waves is at x (the same line as in waves())
function crest(w, n, amp, seed) { reseed(seed); const ph = rnd(); return x => { const u = (x / w + 0.5) * n + ph, k = u - Math.floor(u), s = k + 0.4 * 0.16 * sin(k * 2 * PI); return amp * (0.5 - 0.5 * cos(2 * PI * s)) ** 0.8 * (0.8 + 0.2 * sin(u * 1.7 + ph * 9)); }; }
