// The things people leave on a table. Real ones: glass, china, steel, wax. One unit is about 23 centimetres, y is up from
// the wood. Every maker returns a group that stands on y = 0, with its middle over the origin.
import * as THREE from 'three';
import { solid } from '../core/material.js';
import { SOLID, CASTS, CLEAR } from '../core/gfx.js';
import { mergeAll } from './merge.js';
const { sin, cos, PI, min, max, abs } = Math, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = PI * 2;

// ---- little helpers
const lathe = (P, n = 40, o = {}) => new THREE.LatheGeometry(P.map(p => V2(max(1e-5, p[0]), p[1])), n, o.from ?? 0, o.len ?? TAU);
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V3(s, s, s) : V3(...s)));
const tube = (pts, r, n = 40, m = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed), n, r, m, closed);
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(Array.isArray(geo) ? mergeAll(geo) : geo, mat); m.layers.mask = (1 << SOLID) | (cast ? 1 << CASTS : 0); return m; };
// see-through, but it has a place: the lens has to know how far away it is
const clear = (geo, mat) => { const m = new THREE.Mesh(Array.isArray(geo) ? mergeAll(geo) : geo, mat); m.layers.set(SOLID); return m; };
const group = (...m) => { const g = new THREE.Group(); g.add(...m.filter(Boolean)); return g; };
// a picture drawn once
const canvas = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd(), seed = n => { sd = n * 7919 + 13; };
// a line drawn by a hand with a wax crayon
function wax(x, pts, col, w = 9, k = 0.85) { x.lineCap = x.lineJoin = 'round'; for (let pass = 0; pass < 3; pass++) { x.strokeStyle = col; x.globalAlpha = k * (0.34 + 0.14 * pass); x.lineWidth = w * (1 - 0.24 * pass); x.beginPath(); pts.forEach(([a, b], i) => { const j = w * 0.22, p = [a + rr(-j, j), b + rr(-j, j)]; i ? x.lineTo(...p) : x.moveTo(...p); }); x.stroke(); } x.globalAlpha = 1; }
const loop = (cx, cy, rx, ry, n = 26, a0 = 0, turns = 1.04) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * TAU * turns; return [cx + cos(a) * rx, cy + sin(a) * ry]; });
const scrub = (x, cx, cy, w, h, col, lw = 10, n = 9, tilt = 0.25) => { const P = []; for (let i = 0; i <= n; i++) { const y = cy - h / 2 + h * i / n; P.push([cx + (i % 2 ? 1 : -1) * w / 2 * rr(0.82, 1.0), y + (i % 2 ? -1 : 1) * w * tilt / 2]); } wax(x, P, col, lw, 0.7); };
// the grain of paper, where wax does not take
const grain = (x, w, h, col, k = 0.35) => { x.fillStyle = col; for (let i = 0; i < w * h / 26; i++) { x.globalAlpha = rnd() * k; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); } x.globalAlpha = 1; };

let G = null; const glass = () => G ??= solid({ color: 0xdfe9e6, rough: 0.09, spec: 1.5, film: 0.10 });
const china = (c = 0xf4efe6, o = {}) => solid({ color: c, rough: 0.22, spec: 1.2, ...o });

// ---- childhood: milk, and five wax crayons on a drawing
export function milk() {
  const r0 = 0.112, r1 = 0.148, h = 0.52, R = y => r0 + (r1 - r0) * (y / h) ** 0.9, out = [], inn = []; for (let i = 0; i <= 14; i++) { const y = h * i / 14; out.push([R(y), y]); } for (let i = 14; i >= 1; i--) { const y = h * i / 14; inn.push([R(y) - 0.0075, max(0.042, y)]); }
  const shell = lathe([[0.02, 0.002], [r0 - 0.012, 0.0], [r0 - 0.003, 0.004], ...out.slice(1), [r1 - 0.0035, h + 0.0035], ...inn, [0.0, 0.040]], 48);
  const top = 0.245, m = [[0, 0.043], [R(0.05) - 0.012, 0.043]]; for (let i = 1; i <= 8; i++) { const y = 0.043 + (top - 0.043) * i / 8; m.push([R(y) - 0.0085, y]); } m.push([R(top) - 0.013, top + 0.0015], [R(top) - 0.025, top - 0.0015], [0, top - 0.002]);
  const film = solid({ color: 0xffffff, rough: 0.3, spec: 0.8, film: 0.30 }), ring = lathe(Array.from({ length: 7 }, (_, i) => { const y = top + 0.12 * i / 6; return [R(y) - 0.0082, y]; }), 48);
  return group(mesh(lathe(m, 48), solid({ color: 0xfdfaf2, rough: 0.28, sheen: 0.35 })), clear(ring, film), clear(shell, glass()));
}
const WAX = ['#d9382c', '#ffc31f', '#2f7a4d', '#2f80b8', '#f07c22'];
let CR = null; const crayonMap = () => CR ??= canvas(320, 256, (x, w, h) => {
  seed(3); WAX.forEach((c, i) => { const X = i * 64; x.fillStyle = c; x.fillRect(X, 0, 64, h); x.fillStyle = 'rgba(255,255,255,0.30)'; x.fillRect(X, h * 0.20, 64, h * 0.70); x.fillStyle = 'rgba(20,16,14,0.82)'; for (const y of [0.225, 0.245, 0.855, 0.875]) x.fillRect(X, h * y, 64, h * 0.010); x.beginPath(); for (let k = 0; k <= 16; k++) { const a = h * (0.30 + 0.012 * sin(k / 16 * TAU * 2)); k ? x.lineTo(X + k * 4, a) : x.moveTo(X, a); } for (let k = 16; k >= 0; k--) x.lineTo(X + k * 4, h * (0.79 + 0.012 * sin(k / 16 * TAU * 2))); x.globalAlpha = 0.16; x.fill(); x.globalAlpha = 1; x.fillStyle = 'rgba(20,16,14,0.7)'; x.fillRect(X + 26, h * 0.40, 12, h * 0.28); });
});
export function crayons(list = [[-0.10, 0.20, 0.5, 0, 0.9], [0.22, 0.05, -0.35, 1, 0.72], [0.02, -0.14, 1.9, 2, 0.98], [0.34, 0.26, 2.5, 3, 0.62], [-0.32, -0.02, -1.05, 4, 0.84]], y0 = 0.004) {
  const r = 0.0215, G = list.map(([x, z, a, c, k], i) => { const L = 0.40 * k, P = [[0.0, 0], [r - 0.002, 0], [r, 0.003], [r, L * 0.10], [r * 1.045, L * 0.105], [r * 1.045, L * 0.80], [r, L * 0.805], [r * 0.98, L * 0.86], [r * 0.56, L * 0.87], [r * 0.30, L * 0.985], [r * 0.16, L], [0, L * 1.002]], g = lathe(P, 14), p = g.attributes.position, uv = g.attributes.uv; for (let q = 0; q < p.count; q++) uv.setXY(q, (c + 0.06 + 0.88 * uv.getX(q)) / 5, p.getY(q) / L); at(g, 0, -L / 2, 0); return at(g, x, y0 + r * 1.05, z, 0, a, PI / 2 + 0.0001 * i); });
  return group(mesh(G, solid({ map: crayonMap(), rough: 0.55, spec: 0.7 })));
}
// what was being drawn: two people holding hands, and a fox. who: the colour of the small one
export function drawing(who = '#d9382c', big = '#e48a92', n = 1) {
  const w = 640, h = 480, t = canvas(w, h, x => {
    seed(20 + n); x.fillStyle = '#f7f1e4'; x.fillRect(0, 0, w, h); wax(x, [[10, 402], [130, 392], [260, 404], [390, 394], [520, 405], [632, 396]], '#2f7a4d', 15); for (let i = 0; i < 26; i++) { const a = 16 + i * 24; wax(x, [[a, 402], [a + rr(-8, 8), 402 - rr(16, 40)]], '#2f7a4d', 6); }
    wax(x, loop(556, 82, 40, 38), '#ffc31f', 11); scrub(x, 556, 82, 60, 56, '#ffc31f', 9); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; wax(x, [[556 + cos(a) * 56, 82 + sin(a) * 54], [556 + cos(a) * 80, 82 + sin(a) * 78]], '#ffc31f', 8); }
    const man = (cx, foot, H, c) => { const hd = H * 0.17; wax(x, loop(cx, foot - H + hd, hd, hd * 1.05), '#3a2a22', 6); wax(x, loop(cx, foot - H + hd * 0.5, hd * 1.1, hd * 0.7, 14, 0, 2.6), c === '#4a90d0' ? '#3a2a22' : '#8a5a34', 7); scrub(x, cx, foot - H * 0.47, H * 0.23, H * 0.32, c, 11, 11); wax(x, [[cx - H * 0.06, foot - H * 0.30], [cx - H * 0.09, foot]], '#3a2a22', 7); wax(x, [[cx + H * 0.06, foot - H * 0.30], [cx + H * 0.09, foot]], '#3a2a22', 7); for (const s of [-1, 1]) { x.fillStyle = '#2a1c18'; x.beginPath(); x.arc(cx + s * hd * 0.36, foot - H + hd * 0.95, 4, 0, TAU); x.fill(); } wax(x, Array.from({ length: 7 }, (_, i) => { const a = PI * (0.15 + 0.7 * i / 6); return [cx + cos(a) * hd * 0.5, foot - H + hd * 1.1 + sin(a) * hd * 0.42]; }), '#d9382c', 5); };
    man(176, 408, 300, big); man(312, 410, 190, who); wax(x, [[210, 246], [252, 292], [284, 316]], big, 10); wax(x, [[284, 316], [292, 318], [300, 312]], who, 10); wax(x, [[142, 250], [104, 200], [92, 158]], big, 10); wax(x, [[338, 316], [366, 280], [374, 250]], who, 10);
    // the fox
    const f = '#f07c22'; scrub(x, 470, 372, 78, 46, f, 11, 8); wax(x, loop(424, 344, 24, 20), f, 9); scrub(x, 424, 344, 34, 28, f, 8, 6); wax(x, [[406, 330], [404, 304], [420, 324]], f, 8); wax(x, [[428, 324], [442, 304], [444, 332]], f, 8); wax(x, [[508, 366], [548, 344], [556, 306]], f, 16); wax(x, [[554, 318], [557, 300]], '#f5ece0', 13); for (const a of [444, 458, 486, 500]) wax(x, [[a, 390], [a - 2, 410]], f, 8); x.fillStyle = '#2a1c18'; x.beginPath(); x.arc(416, 342, 3.4, 0, TAU); x.fill(); x.beginPath(); x.arc(402, 350, 4.4, 0, TAU); x.fill();
    grain(x, w, h, '#f7f1e4', 0.5);
  }), g = new THREE.PlaneGeometry(1.0, 0.75, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), k = max(0, a - 0.28) * 1.4 + max(0, -b - 0.20) * 0.5; p.setZ(i, 0.0025 + 0.16 * k * k + 0.0016 * sin(a * 9 + b * 5)); } g.computeVertexNormals(); at(g, 0, 0, 0, -PI / 2);
  return group(mesh(g, solid({ map: t, rough: 0.92, spec: 0.5 })));
}

// ---- seventeen: headphones, a can, pictures from the pier
export function headphones() {
  const dark = solid({ color: 0x23252b, rough: 0.52, spec: 0.8 }), soft = solid({ color: 0x3a332f, rough: 0.86, sheen: 0.5 }), steel = solid({ color: 0xcfd2d4, rough: 0.28, metal: 1 }), W = 0.36, H = 0.56, arc = (w, h, y, k = 1) => Array.from({ length: 15 }, (_, i) => { const a = PI * i / 14; return [cos(a) * w * k, y, -sin(a) * h * k]; });
  const cup = s => { const g = lathe([[0, 0.052], [0.10, 0.052], [0.128, 0.044], [0.138, 0.028], [0.138, 0.004], [0.128, 0.0], [0, 0]], 34); return at(g, s * (W + 0.018), 0.150, 0.055, 0, 0, -s * PI / 2 + s * 0.12); }, cush = s => at(new THREE.TorusGeometry(0.100, 0.040, 14, 34), s * (W - 0.018), 0.150 + s * 0.0, 0.055, 0, PI / 2, 0, [1, 1, 1.1]), disc = s => at(lathe([[0, 0.0025], [0.074, 0.0025], [0.080, 0.0]], 30), s * (W + 0.071), 0.156, 0.055, 0, 0, -s * PI / 2 + s * 0.12);
  const band = tube(arc(W, H, 0.150), 0.0085, 60, 8), band2 = at(tube(arc(W, H, 0.150), 0.0085, 60, 8), 0, 0.034, 0), pad = tube(Array.from({ length: 11 }, (_, i) => { const a = PI * (0.24 + 0.52 * i / 10); return [cos(a) * (W - 0.022), 0.168, -sin(a) * (H - 0.022)]; }), 0.034, 40, 12);
  const wire = [[-0.40, 0.09, 0.10], [-0.44, 0.02, 0.20], [-0.30, 0.012, 0.36], [0.0, 0.012, 0.34], [0.20, 0.012, 0.44], [0.42, 0.012, 0.36], [0.50, 0.012, 0.16], [0.70, 0.012, 0.05]]; const g = group(mesh([cup(-1), cup(1)], dark), mesh([cush(-1), cush(1), pad], soft), mesh([band, band2, disc(-1), disc(1)], steel), mesh(tube(wire, 0.0075, 90, 7), dark)); return g;
}
export function can(a = '#e8e0cf', b = '#2c8c86') {
  const r = 0.143, h = 0.52, t = canvas(512, 256, (x, w, H) => { x.fillStyle = a; x.fillRect(0, 0, w, H); x.fillStyle = b; x.beginPath(); x.moveTo(0, H * 0.62); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, H * (0.55 + 0.09 * sin(i / 64 * TAU * 2))); x.lineTo(w, H); x.lineTo(0, H); x.fill(); x.fillStyle = '#d9382c'; for (const c of [w * 0.25, w * 0.75]) { x.beginPath(); x.arc(c, H * 0.36, 34, 0, TAU); x.fill(); x.fillStyle = a; x.beginPath(); x.arc(c - 6, H * 0.36 - 5, 13, 0, TAU); x.fill(); x.fillStyle = '#d9382c'; } });
  const body = lathe([[r, 0.045], [r, h * 0.5], [r, h - 0.055]], 40), end = [lathe([[0, 0.022], [r * 0.70, 0.022], [r * 0.80, 0.002], [r * 0.86, 0.0], [r * 0.93, 0.018], [r, 0.045]], 40), lathe([[r, h - 0.055], [r * 0.90, h - 0.018], [r * 0.87, h - 0.004], [r * 0.84, h], [r * 0.81, h - 0.004], [r * 0.79, h - 0.020], [0, h - 0.018]], 40), at(new THREE.TorusGeometry(0.026, 0.006, 8, 20), 0.018, h - 0.008, 0, PI / 2 - 0.16, 0, 0, [1.35, 1, 1]), at(new THREE.CylinderGeometry(0.034, 0.034, 0.0015, 20), -0.052, h - 0.0165, 0, 0, 0, 0, [1.25, 1, 1])];
  return group(mesh(body, solid({ map: t, rough: 0.30, spec: 1.6 })), mesh(end, solid({ color: 0xdadcde, rough: 0.26, metal: 1 })));
}
// an instant photograph. draw(ctx, w, h) paints what was in front of it
export function photo(draw, k = 1) {
  const t = canvas(352, 428, (x, w, h) => { x.fillStyle = '#f3efe6'; x.fillRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(24, 24, w - 48, w - 48); x.clip(); x.translate(24, 24); draw(x, w - 48, w - 48); x.restore(); const g = x.createLinearGradient(24, 24, w - 24, w - 24); g.addColorStop(0, 'rgba(255,240,210,0.20)'); g.addColorStop(1, 'rgba(60,30,60,0.16)'); x.fillStyle = g; x.fillRect(24, 24, w - 48, w - 48); });
  const g = new THREE.BoxGeometry(0.38 * k, 0.0035, 0.462 * k), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < uv.count; i++) n.getY(i) > 0.5 ? uv.setXY(i, p.getX(i) / (0.38 * k) + 0.5, 0.5 - p.getZ(i) / (0.462 * k)) : uv.setXY(i, 0.02, 0.02); const m = mesh(g, solid({ map: t, rough: 0.32, spec: 1.1 })); m.position.y = 0.002; const q = group(m); q.map = t; q.redraw = f => { const c = t.image, x = c.getContext('2d'); x.save(); x.beginPath(); x.rect(24, 24, 304, 304); x.clip(); x.translate(24, 24); f(x, 304, 304); x.restore(); t.needsUpdate = true; }; return q;
}

// ---- thirty: coffee that went cold, twice, and a bottle at body temperature
export function mug(col = 0x51606b, o = {}) {
  const r = 0.172, h = o.h ?? 0.40, fill = o.fill ?? 0.72, y = h * fill, body = lathe([[0, 0.012], [r * 0.70, 0.012], [r * 0.76, 0.0], [r * 0.84, 0.002], [r * 0.95, 0.022], [r, 0.06], [r, h * 0.5], [r, h - 0.012], [r - 0.004, h - 0.002], [r - 0.011, h], [r - 0.018, h - 0.004], [r - 0.021, h - 0.016], [r - 0.022, h * 0.5], [r - 0.026, 0.07], [r * 0.60, 0.034], [0, 0.030]], 48), ear = tube([[r - 0.012, h * 0.80, 0], [r + 0.050, h * 0.83, 0], [r + 0.105, h * 0.68, 0], [r + 0.105, h * 0.42, 0], [r + 0.052, h * 0.24, 0], [r - 0.012, h * 0.22, 0]], 0.0205, 40, 12); ear.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1.25));
  const tea = lathe([[0, y], [r - 0.040, y], [r - 0.028, y + 0.002], [r - 0.0225, y + 0.006]], 44), g = group(mesh([body, ear], solid({ color: col, rough: 0.30, spec: 1.1, ...(o.mat ?? {}) })), mesh(tea, solid({ color: o.tea ?? 0x2a150b, rough: 0.07, spec: 1.6 }), false)); return g;
}
export function bottle() {
  const r = 0.118, R = y => y < 0.08 ? r * (0.90 + 0.10 * Math.sqrt(max(0, y) / 0.08)) : y < 0.36 ? r - 0.013 * sin((y - 0.08) / 0.28 * PI) : r * (1 - 0.32 * ((y - 0.36) / 0.08) ** 2), P = []; for (let i = 0; i <= 22; i++) P.push([R(0.44 * i / 22), 0.44 * i / 22]); const milkTop = 0.225, M = [[0, 0.014]]; for (let i = 0; i <= 12; i++) { const y = 0.014 + (milkTop - 0.014) * i / 12; M.push([R(y) - 0.009, y]); } M.push([0, milkTop]);
  const cap = solid({ color: 0x9fd0bd, rough: 0.42 }), ridges = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU; return at(new THREE.CylinderGeometry(0.0045, 0.0045, 0.062, 5), cos(a) * 0.0945, 0.476, sin(a) * 0.0945); });
  const teat = lathe([[0.070, 0.508], [0.066, 0.520], [0.052, 0.538], [0.030, 0.552], [0.021, 0.572], [0.020, 0.596], [0.025, 0.616], [0.023, 0.632], [0.013, 0.642], [0, 0.645]], 30), marks = Array.from({ length: 7 }, (_, i) => at(new THREE.TorusGeometry(R(0.09 + i * 0.045) + 0.0008, 0.0011, 4, 12, i % 2 ? 0.26 : 0.46), 0, 0.09 + i * 0.045, 0, PI / 2, 0, -1.8));
  return group(mesh(lathe(M, 40), solid({ color: 0xfaf4e6, rough: 0.35, sheen: 0.3 })), mesh([lathe([[0.074, 0.506], [0.092, 0.502], [0.094, 0.446], [0.080, 0.440]], 40), ...ridges], cap), mesh(marks, cap, false), clear(teat, solid({ color: 0xe9c896, rough: 0.35, film: 0.62 })), clear(lathe([[0, 0.002], [r * 0.8, 0.0], ...P.slice(1)], 44), glass()));
}
export function dummy(col = 0x9fd0bd) {
  const c = solid({ color: col, rough: 0.36 }), s = at(new THREE.SphereGeometry(0.095, 28, 12), 0, 0.022, 0, 0, 0, 0, [1.0, 0.17, 0.72]), ring = at(new THREE.TorusGeometry(0.050, 0.0095, 10, 28), 0, 0.040, 0.050, -PI / 2 + 0.55, 0, 0), knob = at(new THREE.SphereGeometry(0.030, 18, 12), 0, 0.034, 0, 0, 0, 0, [1, 0.6, 1]); return group(mesh([s, ring, knob], c));
}

// ---- fifty: reading glasses on top of what they are for
export function glasses(col = 0x6a2420) {
  const w = 0.125, h = 0.098, rim = s => tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [s * 0.158 + cos(a) * w * (1 + 0.06 * abs(cos(a))), h + 0.012 + sin(a) * h, 0]; }), 0.0088, 70, 8, true), lens = s => at(new THREE.CircleGeometry(1, 36), s * 0.158, h + 0.012, 0, 0, 0, 0, [w * 1.03, h, 1]), arm = (s, bend) => tube([[s * 0.290, h * 1.5, 0.0], [s * 0.296, h * 1.52, -0.05], [s * (0.290 - bend * 0.5), h * 1.4, -0.28], [s * (0.284 - bend), h * 1.30, -0.44], [s * (0.280 - bend * 1.12), h * 0.78, -0.55]], 0.0082, 44, 8), bridge = tube([[-0.036, h * 1.30, 0], [-0.018, h * 1.52, 0.008], [0.018, h * 1.52, 0.008], [0.036, h * 1.30, 0]], 0.0078, 18, 8);
  const horn = solid({ color: col, rough: 0.20, spec: 1.5 }), g = group(mesh([rim(-1), rim(1), arm(-1, 0.03), arm(1, 0.02), bridge], horn), clear([lens(-1), lens(1)], solid({ color: 0xe6eef0, rough: 0.04, spec: 2.2, film: 0.07 }))); g.rotation.x = -0.14; return group(g);
}
export function tapeRoll() { const R = 0.150, r = 0.112, w = 0.082, P = [[r, 0], [R - 0.002, 0], [R, 0.002], [R, w - 0.002], [R - 0.002, w], [r, w]]; return group(mesh(lathe(P, 44), solid({ color: 0xc98a2c, rough: 0.24, spec: 1.3 })), mesh(lathe([[r, w], [r - 0.012, w], [r - 0.012, 0], [r, 0]], 40), solid({ color: 0xe6d9bd, rough: 0.85 })), clear(at(new THREE.PlaneGeometry(0.20, w, 8, 1), R * 0.62 + 0.10, w / 2, R * 0.785, 0, 0.10, 0), solid({ color: 0xcf9130, rough: 0.3, film: 0.5 }))); }
export function letters() { const E = (w, h, c, y, a, x = 0, z = 0) => { const m = mesh(at(new THREE.BoxGeometry(w, 0.004, h), x, y, z, 0, a, 0), solid({ color: c, rough: 0.9 })); return m; }; return group(E(0.62, 0.30, 0xe9e2d2, 0.003, 0.2), E(0.62, 0.30, 0xf6f3ec, 0.008, -0.1, 0.03, 0.02), E(0.50, 0.35, 0xd8c7a4, 0.013, 0.42, -0.02, -0.01)); }

// ---- eighty: tea, a flower somebody picked, and somebody's picture in a frame
export function teacup(o = {}) {
  const c = china(0xf7f2ea), gold = solid({ color: 0xd9b063, rough: 0.28, metal: 1 }), h = 0.235, P = [[0, 0.020], [0.070, 0.020], [0.074, 0.004], [0.086, 0.004], [0.088, 0.022], [0.120, 0.050], [0.158, 0.110], [0.178, 0.175], [0.188, h - 0.004], [0.186, h], [0.181, h - 0.003], [0.171, 0.176], [0.151, 0.114], [0.114, 0.058], [0.070, 0.036], [0, 0.034]], y = 0.165, lift = 0.020;
  const ear = tube([[0.170, 0.196, 0], [0.222, 0.205, 0], [0.250, 0.165, 0], [0.222, 0.112, 0], [0.146, 0.088, 0]], 0.0105, 34, 10), S = [[0, 0.010], [0.105, 0.010], [0.112, 0.0], [0.130, 0.0], [0.140, 0.012], [0.220, 0.028], [0.300, 0.052], [0.316, 0.058], [0.314, 0.062], [0.298, 0.058], [0.216, 0.036], [0.130, 0.024], [0.108, 0.020], [0, 0.020]], spoon = [at(new THREE.SphereGeometry(0.036, 18, 10), 0.205, 0.056, 0.150, 0, -0.63, 0.10, [1.45, 0.22, 1]), tube([[0.17, 0.058, 0.17], [0.06, 0.062, 0.245], [-0.06, 0.070, 0.318], [-0.15, 0.080, 0.365]], 0.0062, 26, 8)];
  const g = group(mesh([at(lathe(P, 48), 0, lift, 0), at(ear, 0, lift, 0), lathe(S, 52)], c), mesh([at(new THREE.TorusGeometry(0.1868, 0.0022, 6, 60), 0, h - 0.001 + lift, 0, PI / 2), at(new THREE.TorusGeometry(0.3155, 0.0024, 6, 64), 0, 0.0605, 0, PI / 2)], gold, false), mesh(spoon, solid({ color: 0xe0dcd2, rough: 0.20, metal: 1 })), mesh(at(lathe([[0, y], [0.140, y], [0.160, y + 0.003], [0.1665, y + 0.008]], 44), 0, lift, 0), solid({ color: o.tea ?? 0x8c4a16, rough: 0.05, spec: 1.7 }), false)); return g;
}
export function daisy() {
  const P = [[0, 0.004], [0.055, 0.0], [0.082, 0.010], [0.096, 0.050], [0.098, 0.12], [0.086, 0.20], [0.052, 0.255], [0.040, 0.285], [0.040, 0.335], [0.050, 0.350]], wet = [[0, 0.010], [0.054, 0.008], [0.080, 0.018], [0.090, 0.052], [0.092, 0.11], [0.086, 0.150], [0, 0.150]], green = solid({ color: 0x5c8a48, rough: 0.6 }), petals = [], hearts = [], stems = [];
  [[0.10, 0.80, 0.02, 0.35, 0.9], [-0.13, 0.66, 0.05, -0.5, 0.2], [0.02, 0.62, -0.10, 0.1, -0.6]].forEach(([x, y, z, tz, tx], k) => { stems.push(tube([[0.01 * k - 0.01, 0.03, 0.0], [x * 0.2, 0.30, z * 0.2], [x * 0.75, y * 0.72, z * 0.7], [x, y, z]], 0.0062, 26, 6)); const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.65 + 0.35 * tx, 0, -tz)), V3(1, 1, 1)); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, g = new THREE.SphereGeometry(1, 8, 5); at(g, 0, 0, 0.062, 0, 0, 0, [0.0155, 0.0036, 0.043]); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.10 - 0.05 * (i % 2))); g.applyMatrix4(new THREE.Matrix4().makeRotationY(a)); g.applyMatrix4(m); petals.push(g); } const c = at(new THREE.SphereGeometry(0.026, 16, 10), 0, 0.004, 0, 0, 0, 0, [1, 0.55, 1]); c.applyMatrix4(m); hearts.push(c); });
  return group(mesh(petals, solid({ color: 0xfbf8f0, rough: 0.72, sheen: 0.4 })), mesh(hearts, solid({ color: 0xf0b323, rough: 0.8 })), mesh(stems, green), clear(lathe(wet, 40), solid({ color: 0xd6e6e2, rough: 0.05, spec: 1.2, film: 0.14 })), clear(lathe(P, 44), glass()));
}
export function frame(draw, w = 0.52, h = 0.66) {
  const t = canvas(420, 540, (x, W, H) => { x.fillStyle = '#efe7d6'; x.fillRect(0, 0, W, H); draw(x, W, H); }), wood = solid({ color: 0x6d4526, rough: 0.42, spec: 1.1 }), b = 0.040, bar = (W, H, x, y) => at(new THREE.BoxGeometry(W, H, 0.034), x, y, 0), F = group(mesh([bar(w, b, 0, b / 2), bar(w, b, 0, h - b / 2), bar(b, h - 2 * b, -w / 2 + b / 2, h / 2), bar(b, h - 2 * b, w / 2 - b / 2, h / 2), at(new THREE.BoxGeometry(0.10, h * 0.78, 0.008), 0, h * 0.40, -0.10, 0.27, 0, 0)], wood), mesh(at(new THREE.PlaneGeometry(w - 2 * b + 0.004, h - 2 * b + 0.004), 0, h / 2, 0.004), solid({ map: t, rough: 0.5 })), clear(at(new THREE.PlaneGeometry(w - 2 * b, h - 2 * b), 0, h / 2, 0.009), solid({ color: 0xffffff, rough: 0.05, spec: 1.6, film: 0.03 }))); F.rotation.x = -0.17; const g = group(F); g.redraw = f => { const c = t.image, x = c.getContext('2d'); f(x, c.width, c.height); t.needsUpdate = true; }; return g;
}
export function pills() { const g = group(mesh([at(new THREE.CylinderGeometry(0.075, 0.075, 0.15, 30), 0, 0.075, 0)], solid({ color: 0xd98a3a, rough: 0.25, spec: 1.3 })), mesh(at(new THREE.CylinderGeometry(0.083, 0.083, 0.052, 30), 0, 0.176, 0), solid({ color: 0xf4f1ea, rough: 0.5 })), mesh(at(new THREE.CylinderGeometry(0.0765, 0.0765, 0.085, 30, 1, true, 0, 4.2), 0, 0.070, 0), solid({ color: 0xf7f4ec, rough: 0.8 }), false)); return g; }

// ---- marks. A table keeps them
const stain = (w, h, f, k) => { const g = new THREE.PlaneGeometry(w, h); at(g, 0, 0.0012, 0, -PI / 2); const m = new THREE.Mesh(g, solid({ map: canvas(256, max(64, Math.round(256 * h / w)), f), decal: true, rough: 0.55, film: k })); m.layers.set(CLEAR); m.renderOrder = -1; return m; };
export const ringMark = (n = 1, k = 0.42) => stain(0.40, 0.40, (x, w) => { seed(n * 31); for (let i = 0; i < 260; i++) { const a = i / 260 * TAU, gap = sin(a * 1.0 + n * 2.1) + 0.35 * sin(a * 3 + n); if (gap < -0.72) continue; x.globalAlpha = 0.22 + 0.55 * max(0, gap) * rr(0.6, 1); x.strokeStyle = '#2b1509'; x.lineWidth = rr(2.4, 6.5); x.beginPath(); x.arc(w / 2 + rr(-0.6, 0.6), w / 2 + rr(-0.6, 0.6), w * 0.42 + rr(-1.4, 1.4), a, a + 0.05); x.stroke(); } if (n % 2) for (const [a, r] of [[0.7, 0.47], [0.9, 0.485], [4.1, 0.46]]) { x.globalAlpha = 0.6; x.fillStyle = '#2b1509'; x.beginPath(); x.arc(w / 2 + cos(a) * w * r, w / 2 + sin(a) * w * r, rr(2, 5), 0, TAU); x.fill(); } }, k);
// where the paper ended and the drawing did not
export const waxMark = (col = '#d9382c', n = 1) => stain(0.52, 0.30, (x, w, h) => { seed(n * 17 + 2); const P = []; for (let i = 0; i <= 44; i++) { const t = i / 44; P.push([w * (0.06 + 0.86 * t) + 26 * cos(t * 26), h * (0.52 + 0.16 * sin(t * 5)) + h * 0.24 * sin(t * 26)]); } wax(x, P, col, 6, 0.9); x.globalCompositeOperation = 'destination-out'; grain(x, w, h, '#000', 0.95); }, 0.95);
