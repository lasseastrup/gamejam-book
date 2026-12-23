// The last page there is. A loved book falls open by itself where it has been opened most: at the fox.
import * as THREE from 'three';
import { cut, circ, rect, poly, blob, star, hole, ink, reseed, rr, rnd } from '../paper/sheet.js';
import { pine, grass, fern, rays, ridge, gull, at } from '../paper/kit.js';
import { paper } from '../core/material.js';
import { smooth, clamp01 } from '../core/light.js';
import { LAIRS } from '../play/foxes.js';
const { sin, cos, exp, PI, max, min, abs, sign } = Math, A = 99, CY = 0.430;

// morning, from over the shoulder of whoever is reading now
export const MORNING = { az: -112, el: 33, leaf: 0.22, air: 2.0, size: 0.026, sun: [1.62, 1.12, 0.64], sky: [0.200, 0.235, 0.330], room: [0.20, 0.16, 0.13], lamp: 0, expo: 0.98, bloom: 0.09, vig: 0.46, sat: 1.10 };

// the greens of the little fox book, washed out by all the years, from the back of the wood to the front of it: the sheet, its leaves, its firs
const GREEN = [[0xe3ead0, [0xd7e2bd, 0xe6e8c4], 0xcadbc0], [0xd3e1c5, [0xc6d8ae, 0xdbe1b6], 0xb7cfb3], [0xc2d5b8, [0xb4cc9f, 0xcbd6a6], 0xa2c0a2], [0xb1caab, [0xa1be90, 0xbccb97], 0x8db193]], GRASS = [0xc4d7a4, 0xb4cd98, 0xa4c18c], STEM = 0x8fb081;
const leaf = (l, w, color = ink.white) => ridge(cut(blob([[0, 0], [w, l * 0.34], [w * 0.68, l * 0.74], [0, l], [-w * 0.68, l * 0.74], [-w, l * 0.34]]), { t: 0.004, max: 0.06, color }), 0.35);
// one ring of the wood: a sheet with a round clearing cut into it, and leaves all along the edge
const wood = (R, W, H, seed, front, [ground, foliage, fir]) => {
  reseed(seed); const top = Array.from({ length: 49 }, (_, i) => { const a = i / 48 * PI, c = cos(a); return [W * sign(c) * abs(c) ** 0.72, 0.02 + H * sin(a) ** 0.62]; }), open = R > CY - 0.05, out = []; let o;
  if (open) { const b = Math.asin(max(-1, (0.0 - CY) / R)), arc = Array.from({ length: 41 }, (_, i) => { const a = b + (PI - 2 * b) * i / 40; return [cos(a) * R, max(0, CY + sin(a) * R)]; }); o = poly([[W, 0], ...top, [-W, 0], [arc[40][0], 0], ...arc.reverse(), [arc[40][0], 0]]); }
  else { o = poly([[W, 0], ...top, [-W, 0]]); o.holes = [hole(circ(R, 0, CY))]; } out.push(cut(o, { max: 0.09, color: ground }));
  const n = Math.round(R * 84); for (let i = 0; i < n; i++) { const a = -PI / 2 + (i + rr(0.2, 0.8)) / n * 2 * PI, r = R + rr(-0.012, 0.020), x = cos(a) * r, y = CY + sin(a) * r; if (y < 0.05 || abs(x) < 0.012) continue; out.push(at(leaf(rr(0.075, 0.150), rr(0.018, 0.030), foliage[i % 2]), x, y, 0.004 + rnd() * 0.010, a + PI / 2 + rr(-0.75, 0.75))); }
  for (let i = 0; i < 17; i++) { const u = (i + 0.5) / 17 * 2 - 1, x = u * W * 0.94, c = min(1, abs(u) * 0.94) ** (1 / 0.72), y = H * max(0, 1 - c * c) ** 0.31; if (abs(x) < 0.05 || abs(x) > W * 0.95) continue; out.push(...pine(rr(0.15, 0.27), { n: 4, color: fir }).map(g => at(g, x, max(0, y - 0.05), -0.004))); }
  if (front) for (const [x, h, z] of [[-1.02, 0.36, 0.006], [-0.90, 0.52, 0.014], [-0.77, 0.40, 0.022], [-0.655, 0.27, 0.030], [0.66, 0.30, 0.030], [0.775, 0.45, 0.022], [0.905, 0.56, 0.014], [1.03, 0.34, 0.006]]) out.push(...pine(h, { n: 6, color: 0x7ba486 }).map(g => at(g, x, 0, z)));
  return out;
};

// where each of them waits, from left to right: how tall, which row, how high up. And what they are: fourteen teeth of a music box
const SPOT = [[-0.905, 0.17, 3, 0.475], [-0.875, 0.23, 0, 0.02], [-0.745, 0.19, 1, 0.012], [-0.615, 0.23, 0, 0.02], [-0.485, 0.19, 1, 0.012], [-0.345, 0.16, 2, 0.006], [-0.125, 0.16, 2, 0.006], [0.125, 0.16, 2, 0.006], [0.345, 0.16, 2, 0.006], [0.485, 0.19, 1, 0.012], [0.615, 0.23, 0, 0.02], [0.745, 0.19, 1, 0.012], [0.875, 0.23, 0, 0.02], [0.905, 0.17, 3, 0.515]], NOTE = [74, 76, 78, 79, 81, 83, 85, 86, 88, 90, 91, 93, 95, 97];
// the waltz: beat, note. The big one keeps the time
const TUNE = [[0, 81], [1, 83], [2, 90], [3, 90], [5, 88], [6, 81], [7, 83], [8, 88], [9, 88], [12, 81], [13, 83], [14, 86], [15, 86], [16, 85], [17, 83], [18, 83], [19, 81], [20, 78], [21, 81], [24, 81], [25, 83], [26, 90], [27, 90], [28, 91], [29, 93], [30, 93], [32, 91], [33, 91], [34, 88], [35, 86], [36, 81], [37, 86], [38, 90], [39, 88], [41, 85], [42, 86]], BASS = [62, 66, 64, 69, 71, 66, 67, 69, 62, 66, 67, 67, 69, 69, 62, 62];

export const again = {
  hour: 7.4, light: MORNING, shot: { p: [0.0, 0.70, 2.86], t: [0.0, 0.70, 0.0], fov: 34, ap: 0.012 },
  build(S) {
    const st = S.st;
    // ---- the sun comes up inside the book
    const sunM = paper({ thin: 0.9 }), rayM = paper({ thin: 0.9 }), lit = (m, k) => m.uniforms.uGlowIn.value.setRGB(0.62 * k, 0.40 * k, 0.12 * k); S.bin.push(() => { sunM.dispose?.(); rayM.dispose?.(); });
    S.v({ z: -0.790, a: A }, rays(0.40, 1.02, 40).filter((g, i) => { const a = (i + 0.5) / 40 * 2 * PI, l = i % 2 ? 1.02 : 0.40 + 0.62 * 0.72; return CY + sin(a) * l > 0.03 || sin(a) >= 0; }).map(g => at(g, 0, CY, 0)), { mat: rayM }); S.v({ z: -0.755, a: A }, [cut(circ(0.385, 0, CY), { color: ink.gold, seg: 48 })], { mat: sunM });
    // ---- four rings of the wood, one behind the other, and the grass he jumps out of
    const rows = []; [[0.300, 1.04, 1.14, -0.660], [0.372, 1.07, 1.10, -0.550], [0.446, 1.10, 1.06, -0.440], [0.520, 1.12, 1.02, -0.330]].forEach(([R, W, H, z], i) => { rows[3] = S.v({ z, a: A }, wood(R, W, H, 31 + i * 7, i === 3, GREEN[i])); });
    S.v({ z: 0.040, a: A }, [cut(poly([[-0.66, 0], [0.66, 0], ...Array.from({ length: 21 }, (_, i) => { const u = 1 - i / 10; return [u * 0.66, 0.055 + 0.055 * (1 - u * u)]; })]), { color: 0xb1caab }), ...grass(1.28, 0.10, { n: 58, seed: 9, color: 0xa4c18c }).map(g => at(g, 0, 0.055, 0.004)), ...[-0.52, -0.38, 0.40, 0.55].flatMap((x, i) => fern(0.24 + 0.05 * (i % 2), { side: x < 0 ? -1 : 1, color: 0x8fb588 }).map(g => at(g, x, 0.04, 0.008)))]);
    // a flower for everybody: red, yellow, orange, green, pink, blue
    const COL = [0xcf4438, 0xf1c13d, 0xee8238, 0x5f9a63, 0xe79ba2, 0x7fb4e2], flower = (x, h, r, c, k) => { const o = [cut(poly([[x - 0.0045, 0], [x + 0.0045, 0], [x + 0.003, h], [x - 0.003, h]]), { t: 0.004, color: STEM }), at(leaf(0.07, 0.014, STEM), x, h * 0.35, 0.002, k % 2 ? 0.8 : -0.8)]; for (let i = 0; i < 6; i++) o.push(at(cut(blob([[0, r * 0.18], [r * 0.38, r * 0.6], [r * 0.22, r], [-r * 0.22, r], [-r * 0.38, r * 0.6]]), { color: c, t: 0.004 }), x, h, 0.006 + (i % 2) * 0.003, i / 6 * 2 * PI + k)); o.push(cut(circ(r * 0.26, x, h), { color: ink.white, z: 0.014, t: 0.006 })); return o; };
    reseed(88); const bed = (n, w, h0, z, k0) => S.v({ z, a: A }, [...grass(w, h0 * 0.62, { n: Math.round(w * 42), seed: 15 + k0, color: GRASS[k0 / 2] }), ...Array.from({ length: n }, (_, i) => { const x = ((i + 0.5) / n - 0.5) * w * 0.94 + rr(-0.02, 0.02); return abs(x) < 0.055 ? [] : flower(x, h0 * rr(0.75, 1.2), rr(0.026, 0.036), COL[(i * 5 + k0) % 6], i); }).flat(), ...[-0.44, 0.47].flatMap(x => fern(0.18, { side: x < 0 ? 1 : -1, color: 0x9dbf8f }).map(g => at(g, x * w, 0.0, 0.006)))]); rows[0] = bed(13, 1.90, 0.165, 0.210, 0); rows[1] = bed(12, 1.72, 0.125, 0.390, 2); rows[2] = bed(9, 1.30, 0.090, 0.560, 4);
    // birds that get up when he does
    const birds = [[-0.80, 1.10, 0.115], [-0.60, 1.25, 0.085], [0.74, 1.17, 0.115], [0.92, 1.02, 0.080]].map(([x, y, s], i) => { const c = S.card(x < 0 ? -1 : 1, { z: -0.385, a: A }); S.put(c, cut(rect(0.004, y - 0.02, x, 0), { t: 0.002 })); const m = S.put(c, gull(s), { x, y, z: 0.006, stiff: true }); return { m, y, i }; });
    // ---- the fox: same page, same fox
    const fv = S.v({ z: -0.130, a: A }), fox = S.bent(fv, { y: 0.02, z: 0.0 }), H = 0.82; for (const q of [-1, 1]) { const f = S.person('fox-old', H, { half: q, tint: ink.orange, deep: 0.9 }); (q < 0 ? fox.L : fox.R).add(f); fox.parts.push(f); S.put(q < 0 ? fv.left : fv.right, cut(rect(0.055, 0.34, q * 0.0285, 0), { color: 0xf0dfba, z: -0.006 })); }
    // ---- and the small ones, all the ones you found
    const pack = LAIRS.flatMap((page, i) => { if (!st.foxes?.has(page)) return []; const [x, h, row, y] = SPOT[i], g = S.put(x < 0 ? rows[row].left : rows[row].right, S.person('fox-jump', h, { tint: ink.orange, deep: 0.5, flip: i % 2 > 0 }), { x, y, z: row === 3 ? 0.034 : -0.016 }), f = { g, i, y0: y, y: 0, v: 0, r: 0 }; f.hop = (k = 1, vel = 0.5) => { f.v = max(f.v, 0.95 * k); f.r += (rnd() - 0.5) * 0.5 * k; st.score?.box?.(NOTE[i], vel, { wet: 0.6 }); }; S.tap(g, 0.085, () => { f.hop(1, 0.62); st.sfx('fox', { vol: 0.16 }); }, h * 0.5); return [f]; });
    const wave = (k = 1, vel = 0.34) => pack.forEach((f, n) => st.wait(0.10 + n * 0.075).then(() => f.hop(k, vel)));
    // all fourteen of them know the tune
    let playing = false; const dance = async () => { if (playing) return; playing = true; const q = 0.47, t0 = st.t, on = (b, f) => st.wait(max(0.01, b * q * (1 + 0.0012 * b))).then(() => { if (S.open > 0.9) f(); }); void t0; for (const [b, n] of TUNE) on(b, () => pack.find(f => NOTE[f.i] === n)?.hop(n > 88 ? 1.25 : 0.85, 0.58)); BASS.forEach((n, i) => on(i * 3, () => { leap(0.42); st.score?.box?.(n, 0.40, { wet: 0.5 }); })); for (let i = 0; i < 14; i++) for (const k of [1, 2]) on(i * 3 + k, () => st.score?.box?.(BASS[i] + (k === 1 ? 7 : 12), 0.13, { wet: 0.5 })); await st.wait(44 * q * 1.05); wave(1.2, 0.30); await st.wait(2.4); playing = false; };
    const dawn = new THREE.Group(); dawn.position.set(0, CY, -0.60); S.j.g.add(dawn); const gl = S.glow(dawn, [0, 0, 0], 1.35); let y = 0, v = 0, w = 0, wv = 0, glow = 0, was = 0; S.fox = fox;
    const leap = (k = 1) => { v = max(v, 1.55 * k); wv += (rnd() - 0.5) * 2.4 * k; }, place = () => { const o = clamp01((S.open - 0.9) / 0.1); fox.position.y = 0.02 + y * o; fox.rotation.z = w * o; }; S.press.push({ press: place });
    S.every.push((dt, t) => {
      const d = min(dt, 0.033); v -= 4.6 * d; y += v * d; if (y < 0) { y = 0; v = v < -0.35 ? -v * 0.34 : 0; } wv += (-w * 60 - wv * 5) * d; w += wv * d; glow += ((S.open > 0.7 ? 1 : 0) - glow) * min(1, dt * 1.6); if (S.open > 0.93 && was < 0.93) { leap(1); wave(1, 0.22); } was = S.open; for (const f of pack) { f.v -= 5.2 * d; f.y += f.v * d; if (f.y < 0) { f.y = 0; f.v = f.v < -0.4 ? -f.v * 0.28 : 0; } f.r *= Math.exp(-d * 4); const o = clamp01((S.open - 0.9) / 0.1); f.g.position.y = f.y0 + f.y * o; f.g.rotation.z = f.r * o + 0.02 * sin(t * 1.7 + f.i * 1.9); }
      lit(sunM, 1.9 * glow * (1 + 0.04 * sin(t * 2.1))); lit(rayM, 0.9 * glow); gl.k = 1; gl.col[0] = 1.35 * glow; gl.col[1] = 0.74 * glow; gl.col[2] = 0.24 * glow; for (const b of birds) { b.m.position.y = b.y + 0.05 * y + 0.012 * sin(t * 1.4 + b.i * 2); b.m.rotation.z = 0.12 * sin(t * 1.1 + b.i); } place();
    }); S.every[S.every.length - 1](0.001, 0); void smooth; void exp;
    return { leap, fox, pack, wave, dance, async play(st) { await st.wait(3); } };
  },
};
void THREE; void star;
