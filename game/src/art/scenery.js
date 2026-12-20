// Painted scenery for the spreads, after the look of a hand-made pop-up book:
// a backdrop standing along the back of each page (a sky with a scalloped,
// cloud-shaped top, or a papered wall), low hills with trees in front of it
// outdoors, little tufts of grass at the front, and a painted ground printed
// on the pages (grass, floorboards, tiles, sand and sea).
// The scenery is all paint and no ink, so the inked characters stand out.
import { n } from './kit.js';

export function rng(seed = 1) {
  let s = (Math.imul((seed * 1000) | 0, 2654435761) >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const mix = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = sh => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return '#' + [16, 8, 0].map(sh => ch(sh).toString(16).padStart(2, '0')).join('');
};
const f2 = v => (Math.round(v * 100) / 100).toString();
const circ = (x, y, r, fill, op) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${op != null ? ` opacity="${f2(op)}"` : ''}/>`;

// widths that add up to total, each about a..b
function splits(total, a, b, rnd) {
  const ws = [];
  let sum = 0;
  while (sum < total) { const w = a + rnd() * (b - a); ws.push(w); sum += w; }
  return ws.map(w => w * total / sum);
}
// round bumps from x0 to x1 (left to right) on a base line y(x)
function bumps(x0, ws, y, dy = 0) {
  let d = '', x = x0;
  for (const w of ws) {
    const xb = x + w, r = w / 2;
    d += ` A${n(r)} ${n(r)} 0 0 1 ${n(xb)} ${n(y(xb) + dy)}`;
    x = xb;
  }
  return d;
}
// a smooth line through points (Catmull-Rom as cubic curves), from pts[0]
function smooth(pts) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}
const lineY = (pts, x) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [xa, ya] = pts[i], [xb, yb] = pts[i + 1];
    if (x >= xa && x <= xb) return ya + (yb - ya) * (x - xa) / (xb - xa);
  }
  return pts[pts.length - 1][1];
};

// ------------------------------------------------------------------ skies
const SKY = {
  day:    { top: '#79B0DB', mid: '#A6CEE9', low: '#D9EDF2', back: '#DDE7EC', cloud: '#FFFFFF', shade: '#BBD5E8', bird: '#5E6A86' },
  morning:{ top: '#8CBCE2', mid: '#BFDCEB', low: '#F6E3C8', back: '#E6E4DE', cloud: '#FFFDF8', shade: '#D3DCE6', bird: '#5E6A86', sun: '#FFF0BE' },
  dawn:   { top: '#93BEE0', mid: '#F0C6B6', low: '#FBE3C3', back: '#EFE1D6', cloud: '#FFF7EF', shade: '#EFC8BD', bird: '#7A5E6A', sun: '#FFEDB8' },
  sunset: { top: '#E2846B', mid: '#F2AA72', low: '#F9D692', back: '#F1DCC6', cloud: '#FFE6C6', shade: '#EC9F7E', bird: '#7A4A44', sun: '#FFF2C0' },
  dusk:   { top: '#4A4886', mid: '#8A6CA6', low: '#E0A39F', back: '#DCD3E0', cloud: '#B89AC4', shade: '#76609A', stars: true },
  night:  { top: '#232D5C', mid: '#38448A', low: '#5A68A6', back: '#D6D8E4', cloud: '#55649F', shade: '#2E396E', stars: true },
  rain:   { top: '#8E9CB4', mid: '#B4BECE', low: '#DADFE4', back: '#E0E2E6', cloud: '#EEF1F4', shade: '#A3ADC0', bird: '#5E6A86' },
};

function puff(x, y, s, fill, shade) {
  const parts = [[-30, -2, 12], [-15, -11, 16], [5, -16, 19], [23, -9, 14], [36, -2, 10]];
  let a = '', b = '';
  for (const [dx, dy, r] of parts) {
    a += circ(x + dx * s, y + (dy + 5) * s, r * s, shade);
    b += circ(x + dx * s, y + dy * s, r * s, fill);
  }
  a += `<rect x="${n(x - 31 * s)}" y="${n(y - 2 * s)}" width="${n(68 * s)}" height="${n(12 * s)}" rx="${n(6 * s)}" fill="${shade}"/>`;
  b += `<rect x="${n(x - 31 * s)}" y="${n(y - 7 * s)}" width="${n(68 * s)}" height="${n(12 * s)}" rx="${n(6 * s)}" fill="${fill}"/>`;
  return a + b;
}
const sparkle = (x, y, r, fill) => `<path d="M${n(x)} ${n(y - r)} Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)} Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)} Z" fill="${fill}"/>`;
function moon(x, y, r) {
  return circ(x, y, r * 2.4, '#FFF4C8', 0.07) + circ(x, y, r * 1.6, '#FFF4C8', 0.12) +
    `<path d="M${n(x)} ${n(y - r)} A${n(r)} ${n(r)} 0 1 0 ${n(x + r * .25)} ${n(y + r * .97)} A${n(r * .78)} ${n(r * .78)} 0 1 1 ${n(x)} ${n(y - r)} Z" fill="#FFF0B8"/>`;
}
function sun(x, y, r, col) {
  return circ(x, y, r * 2.3, col, 0.12) + circ(x, y, r * 1.55, col, 0.22) + circ(x, y, r, col);
}

// A sky panel standing on y = 0: W wide, H tall, its top a row of cloud bumps.
export function skyArt(tone = 'day', o = {}) {
  const { W = 600, H = 300, seed = 1, sunAt = null, moonAt = null, birds = 0, clouds = 3, sea = false, rain = false } = o;
  const c = SKY[tone] || SKY.day, rnd = rng(seed);
  const R1 = 26, R2 = 58;
  const y = x => -H + R2 + 9 * Math.sin(x / 85 + seed * 1.7) + 5 * Math.sin(x / 33 + seed);
  const ws = splits(W, R1 * 2, R2 * 2, rnd);
  const outline = `M${n(-W / 2)} 0 L${n(-W / 2)} ${n(y(-W / 2))}` + bumps(-W / 2, ws, y) + ` L${n(W / 2)} 0 Z`;
  let s = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset="0.55" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.low}"/></linearGradient><clipPath id="sc"><path d="${outline}"/></clipPath></defs>`;
  s += `<path d="${outline}" fill="url(#sg)"/><g clip-path="url(#sc)">`;
  // a paler band of cloud just inside the scalloped top
  s += `<path d="M${n(-W / 2)} ${n(y(-W / 2) + 16)}${bumps(-W / 2, ws, y, 16)} L${n(W / 2)} ${n(-H)} L${n(-W / 2)} ${n(-H)} Z" fill="${c.cloud}" opacity="0.22"/>`;
  // brush marks
  for (let i = 0; i < 16; i++) {
    const yy = -H + 30 + rnd() * (H - 40), xx = -W / 2 + rnd() * W, len = 50 + rnd() * 150;
    s += `<path d="M${n(xx)} ${n(yy)} q${n(len / 2)} ${n((rnd() - 0.5) * 12)} ${n(len)} 0" stroke="${rnd() < 0.5 ? c.low : '#FFFFFF'}" stroke-width="${n(7 + rnd() * 14)}" stroke-linecap="round" fill="none" opacity="${f2(0.06 + rnd() * 0.1)}"/>`;
  }
  if (c.stars) {
    for (let i = 0; i < 38; i++) s += circ(-W / 2 + rnd() * W, -H + 20 + rnd() * (H * 0.8), 0.9 + rnd() * 1.3, '#FFF4D0', 0.5 + rnd() * 0.5);
    for (let i = 0; i < 16; i++) s += sparkle(-W / 2 + 20 + rnd() * (W - 40), -H + 50 + rnd() * (H * 0.62), 3.5 + rnd() * 4.5, rnd() < 0.5 ? '#FFF4C8' : '#FFE6A6');
  }
  if (moonAt) s += moon(moonAt[0], moonAt[1], 22);
  if (sunAt) s += sun(sunAt[0], sunAt[1], 28, c.sun || '#FFF0BE');
  if (sea) {
    const hy = -H * 0.2;
    s += `<rect x="${n(-W / 2)}" y="${n(hy)}" width="${n(W)}" height="${n(-hy)}" fill="#7DB5CF"/>`;
    s += `<rect x="${n(-W / 2)}" y="${n(hy * 0.55)}" width="${n(W)}" height="${n(-hy * 0.55)}" fill="#93C5D7" opacity="0.8"/>`;
    s += `<rect x="${n(-W / 2)}" y="${n(hy - 1.5)}" width="${n(W)}" height="3" fill="#EAF6F8" opacity="0.8"/>`;
    for (let i = 0; i < 18; i++) { const xx = -W / 2 + rnd() * W, yy = hy * (0.15 + rnd() * 0.75); s += `<path d="M${n(xx)} ${n(yy)} q6 -4 12 0" stroke="#F4FBFC" stroke-width="2" fill="none" opacity="0.7" stroke-linecap="round"/>`; }
    if (typeof sea === 'object' && sea.island != null) {
      const ix = sea.island;
      s += `<path d="M${n(ix - 60)} ${n(hy)} Q${n(ix - 30)} ${n(hy - 26)} ${n(ix)} ${n(hy - 22)} Q${n(ix + 30)} ${n(hy - 28)} ${n(ix + 66)} ${n(hy)} Z" fill="#8FB59B"/>`;
    }
    if (typeof sea === 'object' && sea.boat != null) {
      const bx = sea.boat, by = hy * 0.45;
      s += `<path d="M${n(bx - 14)} ${n(by)} L${n(bx + 14)} ${n(by)} L${n(bx + 9)} ${n(by + 6)} L${n(bx - 9)} ${n(by + 6)} Z" fill="#B8634A"/>`;
      s += `<path d="M${n(bx)} ${n(by - 2)} L${n(bx)} ${n(by - 26)} L${n(bx + 13)} ${n(by - 4)} Z" fill="#FFFDF4"/><path d="M${n(bx - 2)} ${n(by - 4)} L${n(bx - 2)} ${n(by - 20)} L${n(bx - 12)} ${n(by - 4)} Z" fill="#F2E6CF"/>`;
    }
  }
  const cs = [];
  for (let i = 0; i < clouds; i++) {
    const cx = -W / 2 + (i + 0.5) * W / clouds + (rnd() - 0.5) * W / clouds * 0.5;
    const cy = -H * (sea ? 0.5 : 0.42) - rnd() * H * 0.25;
    cs.push([cx, cy]);
    s += puff(cx, cy, 0.85 + rnd() * 0.55, c.cloud, c.shade);
  }
  if (birds && c.bird) {
    const [bx, by] = cs.length ? cs[0] : [0, -H * 0.6];
    for (let i = 0; i < birds; i++) {
      const x = bx + 40 + i * 16 + rnd() * 8, yy = by - 30 + (rnd() - 0.5) * 14, w = 5 + rnd() * 2;
      s += `<path d="M${n(x - w)} ${n(yy)} Q${n(x - w / 2)} ${n(yy - w * .7)} ${n(x)} ${n(yy)} Q${n(x + w / 2)} ${n(yy - w * .7)} ${n(x + w)} ${n(yy)}" stroke="${c.bird}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }
  }
  if (rain) for (let i = 0; i < 70; i++) {
    const x = -W / 2 + rnd() * W, yy = -H + 40 + rnd() * (H - 40);
    s += `<path d="M${n(x)} ${n(yy)} l-4 11" stroke="#FFFFFF" stroke-width="1.6" opacity="${f2(0.3 + rnd() * 0.3)}" stroke-linecap="round"/>`;
  }
  s += `</g>`;
  return { inner: s, box: [-W / 2, -H, W, H], cut: { backColor: c.back } };
}

// ------------------------------------------------------------------ hills
const HILLS = {
  spring: { far: '#A8CB8E', farHi: '#C6E0A6', near: '#86B868', nearHi: '#A5D07F', leaf: '#6EA75A', leafHi: '#93C771', trunk: '#8A6446', flowers: ['#FFFFFF', '#F7C6D0', '#FCE38A'] },
  summer: { far: '#9CC484', farHi: '#BBDB98', near: '#79AF5C', nearHi: '#98C874', leaf: '#5E9A4E', leafHi: '#84BD66', trunk: '#83603F', flowers: ['#FFFFFF', '#FCE38A', '#F4A9A0'] },
  golden: { far: '#C8BF7E', farHi: '#E2D594', near: '#9DB05E', nearHi: '#BCC56E', leaf: '#8C9C4C', leafHi: '#B4B962', trunk: '#7A5638', flowers: ['#FFF1D0', '#F7C77A', '#F2A07B'] },
  autumn: { far: '#CDB57E', farHi: '#E3CC92', near: '#AFA05A', nearHi: '#C9B66A', leaf: '#D58A48', leafHi: '#EBB45A', leaf2: '#B95E3E', trunk: '#76533A', flowers: ['#FFFFFF', '#F2A65A', '#E9D27A'] },
  night:  { far: '#3E5873', farHi: '#56708A', near: '#2E465C', nearHi: '#40596E', leaf: '#2A4A55', leafHi: '#3D6370', trunk: '#2A2A36', flowers: ['#E8E2F6', '#C8D6F2', '#FFF1B8'] },
};
function lollipop(x, y, h, t, rnd) {
  const r = h * 0.36, ty = y - h + r, leaf = t.leaf2 && rnd() < 0.4 ? t.leaf2 : t.leaf;
  return `<rect x="${n(x - h * 0.05)}" y="${n(ty)}" width="${n(h * 0.1)}" height="${n(y - ty + 4)}" rx="${n(h * 0.04)}" fill="${t.trunk}"/>` +
    circ(x, ty, r, leaf) + circ(x - r * 0.18, ty - r * 0.18, r * 0.74, t.leafHi) + circ(x - r * 0.36, ty - r * 0.38, r * 0.26, '#FFFFFF', 0.18);
}
function pine(x, y, h, t) {
  let s = `<rect x="${n(x - h * 0.04)}" y="${n(y - h * 0.25)}" width="${n(h * 0.08)}" height="${n(h * 0.25 + 4)}" fill="${t.trunk}"/>`;
  for (let i = 0; i < 3; i++) {
    const ty = y - h + i * h * 0.24, w = h * (0.2 + i * 0.09), b = ty + h * 0.36;
    s += `<path d="M${n(x)} ${n(ty)} L${n(x + w)} ${n(b)} Q${n(x)} ${n(b + 5)} ${n(x - w)} ${n(b)} Z" fill="${t.leaf}"/>`;
    s += `<path d="M${n(x)} ${n(ty)} L${n(x - w)} ${n(b)} Q${n(x - w * 0.5)} ${n(b + 3)} ${n(x - w * 0.1)} ${n(b + 1)} Z" fill="${t.leafHi}"/>`;
  }
  return s;
}
function bush(x, y, s, t) {
  return circ(x - 12 * s, y - 8 * s, 10 * s, t.leaf) + circ(x + 10 * s, y - 8 * s, 11 * s, t.leaf) + circ(x, y - 15 * s, 13 * s, t.leaf) +
    circ(x - 3 * s, y - 18 * s, 9 * s, t.leafHi) + circ(x - 13 * s, y - 11 * s, 6 * s, t.leafHi);
}

// Low rolling hills standing on y = 0, with trees and bushes on them.
export function hillsArt(tone = 'spring', o = {}) {
  const { W = 600, H = 130, seed = 1, trees = 3, pines = 1, bushes = 3, flowers = 22 } = o;
  const t = HILLS[tone] || HILLS.spring, rnd = rng(seed);
  const hill = H * 0.62;
  const far = [], near = [];
  for (let i = 0; i <= 6; i++) far.push([-W / 2 + i * W / 6, -(hill * 0.62 + rnd() * hill * 0.38)]);
  for (let i = 0; i <= 8; i++) near.push([-W / 2 + i * W / 8, -(hill * 0.22 + rnd() * hill * 0.26)]);
  let s = `<path d="M${n(-W / 2)} 0 L${n(far[0][0])} ${n(far[0][1])}${smooth(far)} L${n(W / 2)} 0 Z" fill="${t.far}"/>`;
  s += `<path d="M${n(far[0][0])} ${n(far[0][1] + 3)}${smooth(far.map(([x, yy]) => [x, yy + 3]))}" stroke="${t.farHi}" stroke-width="5" fill="none" opacity="0.7" stroke-linecap="round"/>`;
  // trees along the far crest
  const spots = [];
  let pinesLeft = pines;
  for (let i = 0; i < trees + pines; i++) spots.push(-W / 2 + (i + 0.5) * W / (trees + pines) + (rnd() - 0.5) * 40);
  spots.forEach((x, i) => {
    const yy = lineY(far, x) + 8, h = H * (0.42 + rnd() * 0.22);
    s += i % 3 === 1 && pinesLeft-- > 0 ? pine(x, yy, h * 1.05, t) : lollipop(x, yy, h, t, rnd);
  });
  s += `<path d="M${n(-W / 2)} 0 L${n(near[0][0])} ${n(near[0][1])}${smooth(near)} L${n(W / 2)} 0 Z" fill="${t.near}"/>`;
  s += `<path d="M${n(near[0][0])} ${n(near[0][1] + 3)}${smooth(near.map(([x, yy]) => [x, yy + 3]))}" stroke="${t.nearHi}" stroke-width="4" fill="none" opacity="0.75" stroke-linecap="round"/>`;
  for (let i = 0; i < bushes; i++) {
    const x = -W / 2 + (i + 0.5) * W / bushes + (rnd() - 0.5) * 50;
    s += bush(x, lineY(near, x) + 10, 0.8 + rnd() * 0.5, t);
  }
  for (let i = 0; i < flowers; i++) {
    const x = -W / 2 + rnd() * W, yy = lineY(near, x) + 8 + rnd() * (-lineY(near, x) - 10);
    s += circ(x, yy, 1.8 + rnd() * 1.4, pick(t.flowers, rnd));
  }
  return { inner: s, box: [-W / 2, -H, W, H], cut: { backColor: '#D9D7B8' } };
}

// A tuft of grass and flowers for the front of an outdoor page.
export function tuftArt(tone = 'spring', o = {}) {
  const { seed = 1, flowers = 2 } = o;
  const t = HILLS[tone] || HILLS.spring, rnd = rng(seed);
  let s = '';
  for (let i = 0; i < 9; i++) {
    const x = -26 + i * 6.5 + (rnd() - 0.5) * 4, h = 18 + rnd() * 18, lean = (rnd() - 0.5) * 14;
    s += `<path d="M${n(x - 4)} 0 Q${n(x + lean * 0.4)} ${n(-h * 0.6)} ${n(x + lean)} ${n(-h)} Q${n(x + lean * 0.3 + 2)} ${n(-h * 0.5)} ${n(x + 4)} 0 Z" fill="${i % 2 ? t.leaf : t.leafHi}"/>`;
  }
  for (let i = 0; i < flowers; i++) {
    const x = -14 + i * 26 + (rnd() - 0.5) * 8, h = 30 + rnd() * 12, col = pick(t.flowers, rnd);
    s += `<path d="M${n(x)} 0 Q${n(x + 3)} ${n(-h / 2)} ${n(x)} ${n(-h)}" stroke="${t.leaf}" stroke-width="2.4" fill="none"/>`;
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; s += circ(x + Math.cos(a) * 4.6, -h + Math.sin(a) * 4.6, 3.8, col); }
    s += circ(x, -h, 2.8, '#F2B640');
  }
  return { inner: s, box: [-34, -48, 68, 50] };
}

// ------------------------------------------------------------------ walls
const WALLS = {
  nursery:  { c: '#F6E4B4', c2: '#EFCF85', trim: '#FFF7E2', base: '#E2C9A0', baseHi: '#FFF4DE', pattern: 'stars' },
  coastalNursery: { c: '#B3C9C6', c2: '#89AFAD', trim: '#E2E9D7', base: '#A8B6AA', baseHi: '#EBD7AF', pattern: 'flowers' },
  kitchen:  { c: '#CFE4D7', c2: '#BCD8C8', trim: '#F4FBF6', base: '#E8DDC8', baseHi: '#FFFFFF', pattern: 'stripes' },
  kitchen2: { c: '#F2DDB0', c2: '#E8CC90', trim: '#FFF8E8', base: '#D7C29E', baseHi: '#FFF6E4', pattern: 'stripes' },
  bedroom:  { c: '#465386', c2: '#5B68A0', trim: '#C9CCE6', base: '#323B66', baseHi: '#6C77A8', pattern: 'stars' },
  party:    { c: '#82404F', c2: '#9C5A68', trim: '#E9C988', base: '#532A34', baseHi: '#B27A63', pattern: 'diamonds' },
  hospital: { c: '#DCEBE5', c2: '#BFD9D0', trim: '#F7FCFA', base: '#9EC2BA', baseHi: '#E6F3EF', pattern: 'band' },
  living:   { c: '#F1D7B0', c2: '#E3BE8E', trim: '#FFF5E2', base: '#B5845A', baseHi: '#E9C59B', pattern: 'flowers' },
  living2:  { c: '#C9D7BC', c2: '#B2C6A2', trim: '#F4F8EE', base: '#9C7B58', baseHi: '#D9BE98', pattern: 'flowers' },
  living3:  { c: '#C7D3E2', c2: '#B2C2D6', trim: '#F2F6FB', base: '#A98A68', baseHi: '#E2CCAA', pattern: 'stripes' },
  old:      { c: '#E8CFC4', c2: '#DCB9AC', trim: '#FBF1EB', base: '#9E7E68', baseHi: '#D8BDA8', pattern: 'thin' },
};
function patternDef(t) {
  const p = t.pattern;
  if (p === 'stripes') return `<pattern id="wp" width="44" height="10" patternUnits="userSpaceOnUse"><rect width="22" height="10" fill="${t.c2}"/></pattern>`;
  if (p === 'thin') return `<pattern id="wp" width="30" height="10" patternUnits="userSpaceOnUse"><rect x="12" width="6" height="10" fill="${t.c2}"/></pattern>`;
  if (p === 'stars') return `<pattern id="wp" width="56" height="56" patternUnits="userSpaceOnUse">${sparkle(14, 14, 6, t.c2)}${sparkle(42, 42, 6, t.c2)}${circ(42, 14, 1.8, t.c2)}${circ(14, 42, 1.8, t.c2)}</pattern>`;
  if (p === 'diamonds') return `<pattern id="wp" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 2 L38 20 L20 38 L2 20 Z" fill="none" stroke="${t.c2}" stroke-width="2.2"/>${circ(20, 20, 2.6, t.trim, 0.55)}</pattern>`;
  if (p === 'flowers') {
    let f = '';
    for (const [x, y] of [[14, 14], [42, 42]]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566; f += circ(x + Math.cos(a) * 4.2, y + Math.sin(a) * 4.2, 3.2, t.c2); } f += circ(x, y, 2.2, t.trim); }
    return `<pattern id="wp" width="56" height="56" patternUnits="userSpaceOnUse">${f}</pattern>`;
  }
  return '';
}
function framed(x, y, w, h, kind) {
  let s = `<rect x="${n(x - 2)}" y="${n(y + 3)}" width="${n(w + 4)}" height="${n(h + 2)}" rx="2" fill="#3B2C24" opacity="0.14"/>`;
  s += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2" fill="#B98A5E"/><rect x="${n(x + 4)}" y="${n(y + 4)}" width="${n(w - 8)}" height="${n(h - 8)}" fill="#FBF3E2"/>`;
  const ix = x + 8, iy = y + 8, iw = w - 16, ih = h - 16;
  if (kind === 'hills') s += `<rect x="${n(ix)}" y="${n(iy)}" width="${n(iw)}" height="${n(ih)}" fill="#BFDDEB"/>${circ(ix + iw * 0.72, iy + ih * 0.32, ih * 0.16, '#FFE7A0')}<path d="M${n(ix)} ${n(iy + ih)} L${n(ix)} ${n(iy + ih * 0.7)} Q${n(ix + iw * 0.3)} ${n(iy + ih * 0.42)} ${n(ix + iw * 0.6)} ${n(iy + ih * 0.7)} Q${n(ix + iw * 0.8)} ${n(iy + ih * 0.55)} ${n(ix + iw)} ${n(iy + ih * 0.66)} L${n(ix + iw)} ${n(iy + ih)} Z" fill="#8DBA6C"/>`;
  if (kind === 'heart') s += `<path d="M${n(ix + iw / 2)} ${n(iy + ih * 0.82)} C${n(ix + iw * 0.1)} ${n(iy + ih * 0.5)} ${n(ix + iw * 0.2)} ${n(iy + ih * 0.1)} ${n(ix + iw / 2)} ${n(iy + ih * 0.32)} C${n(ix + iw * 0.8)} ${n(iy + ih * 0.1)} ${n(ix + iw * 0.9)} ${n(iy + ih * 0.5)} ${n(ix + iw / 2)} ${n(iy + ih * 0.82)} Z" fill="#D9655A"/>`;
  if (kind === 'boat') s += `<rect x="${n(ix)}" y="${n(iy)}" width="${n(iw)}" height="${n(ih)}" fill="#CFE6EE"/><rect x="${n(ix)}" y="${n(iy + ih * 0.66)}" width="${n(iw)}" height="${n(ih * 0.34)}" fill="#6FA9C6"/><path d="M${n(ix + iw * 0.5)} ${n(iy + ih * 0.15)} L${n(ix + iw * 0.5)} ${n(iy + ih * 0.62)} L${n(ix + iw * 0.78)} ${n(iy + ih * 0.62)} Z" fill="#FFFFFF"/><path d="M${n(ix + iw * 0.28)} ${n(iy + ih * 0.66)} L${n(ix + iw * 0.76)} ${n(iy + ih * 0.66)} L${n(ix + iw * 0.68)} ${n(iy + ih * 0.78)} L${n(ix + iw * 0.36)} ${n(iy + ih * 0.78)} Z" fill="#C4563F"/>`;
  if (kind === 'flower') s += `<rect x="${n(ix)}" y="${n(iy)}" width="${n(iw)}" height="${n(ih)}" fill="#F6E7CF"/><path d="M${n(ix + iw * 0.36)} ${n(iy + ih * 0.7)} L${n(ix + iw * 0.64)} ${n(iy + ih * 0.7)} L${n(ix + iw * 0.6)} ${n(iy + ih * 0.95)} L${n(ix + iw * 0.4)} ${n(iy + ih * 0.95)} Z" fill="#C46B4E"/><path d="M${n(ix + iw / 2)} ${n(iy + ih * 0.7)} L${n(ix + iw / 2)} ${n(iy + ih * 0.35)}" stroke="#6E9D4F" stroke-width="2"/>${[0, 1, 2, 3, 4].map(k => circ(ix + iw / 2 + Math.cos(k * 1.2566) * ih * 0.1, iy + ih * 0.3 + Math.sin(k * 1.2566) * ih * 0.1, ih * 0.08, '#E98A8A')).join('')}${circ(ix + iw / 2, iy + ih * 0.3, ih * 0.06, '#F5C24C')}`;
  return s;
}

// A papered wall standing on y = 0, with a lace of small scallops along the
// top, a skirting board, and maybe a picture or two: frames: [{ x, y, w, h, kind }]
// in art units (y up from the floor, as a positive number).
export function wallArt(tone = 'living', o = {}) {
  const { W = 600, H = 280, seed = 1, frames = [] } = o;
  const t = WALLS[tone] || WALLS.living, rnd = rng(seed);
  const r = 12, top = -H + r;
  const ws = splits(W, r * 1.8, r * 2.2, rnd), flat = () => top;
  const trim = `M${n(-W / 2)} 0 L${n(-W / 2)} ${n(top)}` + bumps(-W / 2, ws, flat) + ` L${n(W / 2)} 0 Z`;
  const wall = `M${n(-W / 2)} 0 L${n(-W / 2)} ${n(top + 9)}` + bumps(-W / 2, ws, flat, 9) + ` L${n(W / 2)} 0 Z`;
  let s = `<defs>${patternDef(t)}<clipPath id="wc"><path d="${wall}"/></clipPath><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.16"/><stop offset="0.6" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#3B2C24" stop-opacity="0.14"/></linearGradient></defs>`;
  s += `<path d="${trim}" fill="${t.trim}"/><path d="${wall}" fill="${t.c}"/>`;
  s += `<g clip-path="url(#wc)">`;
  if (t.pattern === 'band') {
    s += `<rect x="${n(-W / 2)}" y="${n(-H * 0.42)}" width="${n(W)}" height="${n(H * 0.42)}" fill="${t.c2}"/><rect x="${n(-W / 2)}" y="${n(-H * 0.42 - 6)}" width="${n(W)}" height="7" fill="${t.trim}"/>`;
  } else if (t.pattern) {
    s += `<rect x="${n(-W / 2)}" y="${n(-H)}" width="${n(W)}" height="${n(H)}" fill="url(#wp)" opacity="0.85"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const yy = -H + 20 + rnd() * (H - 40), xx = -W / 2 + rnd() * W, len = 60 + rnd() * 140;
    s += `<path d="M${n(xx)} ${n(yy)} q${n(len / 2)} ${n((rnd() - 0.5) * 8)} ${n(len)} 0" stroke="#FFFFFF" stroke-width="${n(8 + rnd() * 10)}" stroke-linecap="round" fill="none" opacity="${f2(0.05 + rnd() * 0.06)}"/>`;
  }
  s += `<rect x="${n(-W / 2)}" y="${n(-H)}" width="${n(W)}" height="${n(H)}" fill="url(#wg)"/>`;
  for (const fr of frames) s += framed(fr.x - fr.w / 2, -fr.y - fr.h / 2, fr.w, fr.h, fr.kind);
  s += `<rect x="${n(-W / 2)}" y="-24" width="${n(W)}" height="24" fill="${t.base}"/><rect x="${n(-W / 2)}" y="-24" width="${n(W)}" height="3.5" fill="${t.baseHi}" opacity="0.8"/>`;
  s += `</g>`;
  return { inner: s, box: [-W / 2, -H, W, H], cut: { backColor: mix(t.c, '#F3EBDD', 0.5) } };
}

// ------------------------------------------------------------------ scenes
// back: the backdrop on each page, [left, right]; mid: hills in front of it;
// front: tufts at the front corners; ground: what is printed on the pages.
const PANEL = { w: 1.2, z: -0.488, x: 0.625 };
const sky2 = (tone, a = {}, b = {}) => [{ kind: 'sky', tone, h: 0.56, seed: 11, ...a }, { kind: 'sky', tone, h: 0.6, seed: 23, ...b }];
const wall2 = (tone, a = {}, b = {}) => [{ kind: 'wall', tone, h: 0.55, seed: 5, ...a }, { kind: 'wall', tone, h: 0.55, seed: 9, ...b }];
const hills2 = (tone, a = {}, b = {}) => [{ kind: 'hills', tone, h: 0.2, seed: 3, ...a }, { kind: 'hills', tone, h: 0.22, seed: 8, ...b }];
const tufts = (tone, xs = [-1.12, 1.12]) => xs.map((x, i) => ({ kind: 'tuft', tone, x, z: 0.42, h: 0.1, seed: 4 + i }));

export const SCENES = {
  'card-dawn':   { back: sky2('dawn', { sunAt: [-120, -120], birds: 3 }, { clouds: 2 }), mid: hills2('spring'), front: tufts('spring'), ground: { kind: 'meadow', tone: 'spring' } },
  'card-first-light': {
    back: sky2('dawn',
      { h: 0.60, painting: 'first-light/sky-left.webp' },
      { h: 0.60, painting: 'first-light/sky-right.webp' }),
    mid: hills2('spring',
      { h: 0.30, painting: 'first-light/hill-left.webp' },
      { h: 0.30, painting: 'first-light/hill-right.webp' }),
    front: [
      { x: -0.97, z: 0.40, h: 0.18, width: 33.6, seed: 4, tone: 'spring', painting: 'first-light/chamomile.webp' },
      { x: 1.01, z: 0.32, h: 0.20, width: 38.5, seed: 5, tone: 'spring', painting: 'first-light/campion.webp' },
    ],
    groundL: { kind: 'meadow', tone: 'spring', painting: 'first-light/grass-left.webp' },
    groundR: { kind: 'meadow', tone: 'spring', painting: 'first-light/grass-right.webp' },
  },
  'card-day':    { back: sky2('day', { birds: 3 }, { sunAt: [170, -205] }), mid: hills2('summer', { pines: 2 }), front: tufts('summer'), ground: { kind: 'meadow', tone: 'summer' } },
  'card-sunset': { back: sky2('sunset', { clouds: 2 }, { sunAt: [40, -95], clouds: 2, birds: 3 }), mid: hills2('golden'), front: tufts('golden'), ground: { kind: 'meadow', tone: 'golden' } },
  'card-autumn': { back: sky2('morning', { birds: 2 }, { clouds: 2 }), mid: hills2('autumn', { pines: 0 }, { pines: 1 }), front: tufts('autumn'), ground: { kind: 'meadow', tone: 'autumn' } },
  'card-night':  { back: sky2('night', { clouds: 1 }, { moonAt: [120, -200], clouds: 1 }), mid: hills2('night'), front: tufts('night'), ground: { kind: 'meadow', tone: 'night' } },
  'back-cover':  { back: sky2('morning', { sunAt: [-150, -190], birds: 3 }, { clouds: 3 }), mid: hills2('spring', { pines: 2 }, { trees: 4 }), front: tufts('spring', [-1.12, -0.2]), ground: { kind: 'meadow', tone: 'spring' } },

  nursery:  { back: wall2('nursery', { frames: [{ x: 120, y: 180, w: 62, h: 50, kind: 'hills' }] }, {}), ground: { kind: 'floor', tone: 'honey', rug: { shape: 'oval', x: -0.52, z: 0.17, rx: 0.5, rz: 0.26, colors: ['#E8A19C', '#F8EBD3', '#9FC3D6', '#F2C46B'] } } },
  'peekaboo-nursery': {
    back: wall2('coastalNursery',
      { h: 0.65, painting: 'peekaboo/wall-left.webp' },
      { h: 0.65, painting: 'peekaboo/wall-right.webp' }),
    groundL: { kind: 'floor', tone: 'honey', painting: 'peekaboo/floor-left.webp' },
    groundR: { kind: 'floor', tone: 'honey', painting: 'peekaboo/floor-right.webp' },
  },
  kitchen: {
    back: wall2('kitchen',
      { h: 0.58, painting: 'top-of-the-world/wall-left.webp' },
      { h: 0.58, painting: 'top-of-the-world/wall-right.webp' }),
    groundL: { kind: 'tiles', tone: 'kitchen', painting: 'top-of-the-world/floor-left.webp' },
    groundR: { kind: 'tiles', tone: 'kitchen', painting: 'top-of-the-world/floor-right.webp' },
  },
  bedroom:  { back: wall2('bedroom', {}, { frames: [{ x: -40, y: 175, w: 60, h: 48, kind: 'boat' }] }), ground: { kind: 'floor', tone: 'honey', rug: { shape: 'oval', x: -0.48, z: 0.18, rx: 0.54, rz: 0.25, colors: ['#5B6FA8', '#F1E4C8', '#C96E5C', '#E9B957'] } } },
  'fox-bedtime': {
    back: wall2('bedroom',
      { h: 0.64, painting: 'bedtime/wall-left.webp' },
      { h: 0.64, painting: 'bedtime/wall-right.webp' }),
    groundL: { kind: 'floor', tone: 'honey', painting: 'bedtime/floor-left.webp' },
    groundR: { kind: 'floor', tone: 'honey', painting: 'bedtime/floor-right.webp' },
  },
  pier:     { back: sky2('day', { sea: { island: -120 }, birds: 3 }, { sea: { boat: 120 }, sunAt: [190, -215], clouds: 2 }), ground: { kind: 'beach', shore: 0.17 } },
  shed:     { back: sky2('rain', { rain: true, clouds: 3 }, { rain: true, clouds: 2 }), mid: [{ kind: 'hills', tone: 'summer', h: 0.2, seed: 3, side: 'L' }], front: tufts('summer', [-1.12]), ground: { kind: 'meadow', tone: 'summer', wet: true } },
  party:    { back: wall2('party'), ground: { kind: 'floor', tone: 'dark', confetti: true } },
  hospital: { back: wall2('hospital', {}, { frames: [{ x: -170, y: 190, w: 56, h: 44, kind: 'hills' }] }), ground: { kind: 'tiles', tone: 'mint' } },
  kitchen2: { back: wall2('kitchen2', { frames: [{ x: 210, y: 190, w: 54, h: 46, kind: 'heart' }] }, {}), ground: { kind: 'tiles', tone: 'kitchen2' } },
  park:     { back: sky2('day', { birds: 3 }, { sunAt: [-60, -200], clouds: 2 }), mid: hills2('summer', { trees: 4, pines: 1 }, { trees: 3, pines: 2 }), front: tufts('summer', [-1.15, 1.15]), ground: { kind: 'meadow', tone: 'summer' } },
  living:   { back: wall2('living', { frames: [{ x: -150, y: 185, w: 60, h: 50, kind: 'hills' }, { x: 160, y: 200, w: 44, h: 40, kind: 'heart' }] }, {}), ground: { kind: 'floor', tone: 'honey', rug: { shape: 'rect', x: -0.25, z: 0.14, w: 1.3, d: 0.5, colors: ['#B5523F', '#EBCB9C', '#B5523F', '#5E7FA0'] } } },
  living2:  { back: wall2('living2', { frames: [{ x: 60, y: 190, w: 58, h: 46, kind: 'boat' }] }, { frames: [{ x: -120, y: 185, w: 52, h: 44, kind: 'flower' }] }), ground: { kind: 'floor', tone: 'pale', rug: { shape: 'oval', x: -0.55, z: 0.16, rx: 0.54, rz: 0.26, colors: ['#7FA38B', '#F3E6CB', '#D99A5B', '#C9765A'] } } },
  living3:  { back: wall2('living3', {}, { frames: [{ x: 200, y: 190, w: 50, h: 42, kind: 'heart' }] }), ground: { kind: 'floor', tone: 'honey', rug: { shape: 'rect', x: 0.0, z: 0.16, w: 1.6, d: 0.5, colors: ['#5E7FA0', '#EFE0C2', '#5E7FA0', '#C9765A'] } } },
  oldroom:  { back: wall2('old', {}, { frames: [{ x: 120, y: 200, w: 56, h: 46, kind: 'hills' }] }), ground: { kind: 'carpet', tone: 'sage', rug: { shape: 'rect', x: 0.1, z: 0.12, w: 1.5, d: 0.52, colors: ['#B9786C', '#F1E1CC', '#B9786C', '#7E9A82'] } } },
  memories: { back: sky2('dusk', { clouds: 2 }, { moonAt: [-150, -190], clouds: 1 }), mid: hills2('night', { flowers: 30 }, { flowers: 30 }), front: tufts('night'), ground: { kind: 'meadow', tone: 'night', glow: true } },
  night:    { back: sky2('night', { clouds: 1 }, { moonAt: [120, -200], clouds: 1 }), mid: hills2('night'), ground: { kind: 'meadow', tone: 'night', glow: true } },
};

// The pieces of a scene, as options for the director's Piece.
export function sceneryPieces(scene) {
  const out = [];
  (scene.back || []).forEach((b, i) => {
    if (!b) return;
    const side = b.side || (i === 0 ? 'L' : 'R'), x = (side === 'L' ? -1 : 1) * PANEL.x;
    const H = b.kind === 'wall' ? 280 : 300, W = Math.round(PANEL.w * H / b.h);
    const art = () => {
      const printed = b.kind === 'wall' ? wallArt(b.tone, { W, H, seed: b.seed, frames: b.frames || [] })
        : skyArt(b.tone, { W, H, ...b });
      return b.painting ? { ...printed, painting: b.painting } : printed;
    };
    out.push({ id: 'scenery-back-' + side, art, h: b.h, x, z: PANEL.z, light: 0.45, res: 1.2 });
  });
  (scene.mid || []).forEach((m, i) => {
    const side = m.side || (i === 0 ? 'L' : 'R'), x = (side === 'L' ? -1 : 1) * PANEL.x;
    const H = 130, W = Math.round(1.18 * H / m.h);
    out.push({ id: 'scenery-mid-' + side, art: () => ({ ...hillsArt(m.tone, { W, H, ...m }), ...(m.painting ? { painting: m.painting } : {}) }), h: m.h, x, z: PANEL.z + 0.012, light: 0.5 });
  });
  (scene.front || []).forEach((f, i) => {
    const art = () => {
      const printed = tuftArt(f.tone, { seed: f.seed });
      if (!f.painting) return printed;
      const w = f.width ?? printed.box[2], [x, y, pw] = printed.box;
      return {
        inner: `<g transform="scale(${w / pw} 1)">${printed.inner}</g>`,
        box: [x * w / pw, y, w, printed.box[3]],
        painting: f.painting,
        cut: { margin: 0.8, edgeW: 0.25 },
      };
    };
    out.push({ id: 'scenery-tuft-' + i, art, h: f.h, x: f.x, z: f.z, fall: 'back', light: 0.6 });
  });
  return out;
}

// ------------------------------------------------------------------ grounds
const hexA = (hex, a) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`; };
function blot(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function flower(ctx, x, y, r, petal, centre, rot = 0) {
  ctx.fillStyle = petal;
  for (let k = 0; k < 5; k++) { const a = rot + k * 1.2566; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85, r * 0.72, 0, 6.2832); ctx.fill(); }
  ctx.fillStyle = centre; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.2832); ctx.fill();
}

const MEADOW = {
  spring: { back: '#AACB8A', front: '#7CAD62', blots: ['#C4DFA0', '#6FA257', '#9BC57E', '#D5E2A6'], blades: ['#6E9D4F', '#8DBB63', '#C3DC93', '#5E8D46'], flowers: ['#FFFFFF', '#F6C3CF', '#FBE287', '#CDBDEB'] },
  summer: { back: '#A0C67C', front: '#72A657', blots: ['#BAD995', '#64994C', '#90BE72', '#CCDD9C'], blades: ['#5F9146', '#80B05A', '#B7D688', '#527F3C'], flowers: ['#FFFFFF', '#FBE287', '#F4A9A0'] },
  golden: { back: '#CDCB80', front: '#9AAF5D', blots: ['#E0D795', '#8BA351', '#B9BE6C', '#EBD08E'], blades: ['#7D9446', '#A4B65E', '#D6CF88', '#6C8340'], flowers: ['#FFF4D6', '#F7C77A', '#F2A07B'] },
  autumn: { back: '#D0BC7E', front: '#A8A058', blots: ['#E2CC8E', '#9C8F4C', '#C6AE66', '#E7B877'], blades: ['#8F8A45', '#B8A15A', '#D9B66B', '#7E7A3E'], flowers: ['#FFFFFF', '#F2A65A', '#E9D27A'], leaves: ['#D9823F', '#E9B54F', '#B95E3E'] },
  night:  { back: '#41606A', front: '#2E4A52', blots: ['#54737A', '#27404A', '#3C5A62', '#5C6E8E'], blades: ['#4C6E6A', '#365753', '#6A8C80', '#2C4746'], flowers: ['#E8E2F6', '#C8D6F2', '#FFF1B8'] },
};
function meadow(ctx, { W, H, rnd, g }) {
  const t = MEADOW[g.tone] || MEADOW.spring;
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, t.back); gr.addColorStop(1, t.front);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) blot(ctx, rnd() * W, rnd() * H, 60 + rnd() * 170, pick(t.blots, rnd), 0.12 + rnd() * 0.14);
  if (g.wet) for (let i = 0; i < 6; i++) {          // puddles
    const x = rnd() * W, y = H * (0.25 + rnd() * 0.65), rx = 50 + rnd() * 70;
    ctx.fillStyle = 'rgba(165,190,205,0.55)';
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.42, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(235,244,248,0.5)';
    ctx.beginPath(); ctx.ellipse(x - rx * 0.25, y - rx * 0.1, rx * 0.35, rx * 0.08, 0, 0, 6.2832); ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * W, y = rnd() * H, l = (7 + rnd() * 12) * (0.75 + 0.5 * y / H), lean = (rnd() - 0.5) * 9;
    ctx.strokeStyle = pick(t.blades, rnd);
    ctx.globalAlpha = 0.3 + rnd() * 0.45;
    ctx.lineWidth = 1.5 + rnd() * 1.7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.3, y - l * 0.6, x + lean, y - l); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (t.leaves) for (let i = 0; i < 60; i++) {
    ctx.fillStyle = pick(t.leaves, rnd);
    ctx.save(); ctx.translate(rnd() * W, rnd() * H); ctx.rotate(rnd() * 6.28);
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0, 0, 6.2832); ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = rnd() * H, col = pick(t.flowers, rnd);
    if (g.glow) blot(ctx, x, y, 16, '#FFF1B8', 0.35);
    const k = 1 + Math.floor(rnd() * 3);
    for (let j = 0; j < k; j++) flower(ctx, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 18, 3.4 + rnd() * 2.6, col, g.tone === 'night' ? '#FFE9A8' : '#F2B640', rnd() * 6);
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = pick(t.flowers, rnd);
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 1.6 + rnd() * 1.6, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const FLOOR = {
  honey: { planks: ['#CFA676', '#D7B084', '#C79C6A', '#DBB78D', '#CBA171'], gap: '#93694A', grain: '#A57A52' },
  dark:  { planks: ['#8A5A3B', '#946342', '#7F5235', '#9C6A48'], gap: '#4C2E1E', grain: '#68402A' },
  pale:  { planks: ['#E2C79C', '#E9D2AB', '#DCC093', '#EDD7B2'], gap: '#B09064', grain: '#C6A678' },
};
function floor(ctx, { W, H, side, g }) {
  const t = FLOOR[g.tone] || FLOOR.honey;
  const x0 = side === 'L' ? -1.25 : 0, pxu = W / 1.25, pw = g.plank || 0.104;
  const k0 = Math.floor(x0 / pw) - 1, k1 = Math.ceil((x0 + 1.25) / pw) + 1;
  for (let k = k0; k <= k1; k++) {
    const r2 = rng(k * 7.31 + 3);                 // the same plank on both pages
    const xa = (k * pw - x0) * pxu, xb = ((k + 1) * pw - x0) * pxu, w = xb - xa;
    let y = -r2() * 500;
    while (y < H) {
      const len = 420 + r2() * 560;
      ctx.fillStyle = pick(t.planks, r2);
      ctx.fillRect(xa, y, w, len);
      ctx.strokeStyle = t.grain; ctx.lineWidth = 1.4;
      for (let j = 0; j < 5; j++) {
        const gx = xa + w * (0.12 + r2() * 0.76), amp = 3 + r2() * 6;
        ctx.globalAlpha = 0.18 + r2() * 0.2;
        ctx.beginPath(); ctx.moveTo(gx, y + 6);
        ctx.bezierCurveTo(gx + amp, y + len * 0.33, gx - amp, y + len * 0.66, gx + amp * 0.4, y + len - 6);
        ctx.stroke();
      }
      if (r2() < 0.35) {                           // a knot
        const kx = xa + w * (0.25 + r2() * 0.5), ky = y + len * (0.2 + r2() * 0.6);
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.ellipse(kx, ky, 5, 9, 0, 0, 6.2832); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(kx, ky, 2.4, 4.5, 0, 0, 6.2832); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,240,215,0.22)';
      ctx.fillRect(xa + 2, y, 3, len);
      ctx.fillStyle = t.gap;
      ctx.fillRect(xa, y + len - 2, w, 3);
      y += len;
    }
    ctx.fillStyle = t.gap;
    ctx.fillRect(xa - 1.5, 0, 3, H);
  }
  if (g.confetti) {
    const r3 = rng(side === 'L' ? 91 : 92), cols = ['#F2C14E', '#E86A5A', '#6FB3D9', '#9CCB72', '#F3A5C3', '#FFF6E0'];
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = pick(cols, r3); ctx.globalAlpha = 0.9;
      ctx.save(); ctx.translate(r3() * W, r3() * H); ctx.rotate(r3() * 6.28);
      if (r3() < 0.5) ctx.fillRect(-5, -2.5, 10, 5); else { ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.2832); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

const TILES = {
  kitchen:  { a: '#F4EAD6', b: '#E29E83', grout: '#E6D7BD', size: 0.125 },
  kitchen2: { a: '#F3E8D3', b: '#8FB4A1', grout: '#E0D4BC', size: 0.125 },
  mint:     { a: '#E8F1EC', b: '#CADFD5', grout: '#D5E3DC', size: 0.2 },
};
function tiles(ctx, { W, H, side, g }) {
  const t = TILES[g.tone] || TILES.kitchen;
  const x0 = side === 'L' ? -1.25 : 0, pxu = W / 1.25, s = t.size, sp = s * pxu;
  ctx.fillStyle = t.grout;
  ctx.fillRect(0, 0, W, H);
  for (let i = Math.floor(x0 / s) - 1; i <= Math.ceil((x0 + 1.25) / s); i++) {
    for (let j = 0; j <= Math.ceil(1 / s); j++) {
      const r2 = rng(i * 13.7 + j * 3.1 + 1);
      const x = (i * s - x0) * pxu, y = j * sp;
      ctx.fillStyle = (i + j) % 2 ? t.b : t.a;
      ctx.fillRect(x + 2, y + 2, sp - 4, sp - 4);
      ctx.fillStyle = r2() < 0.5 ? `rgba(255,255,255,${0.04 + r2() * 0.1})` : `rgba(80,50,30,${0.03 + r2() * 0.06})`;
      ctx.fillRect(x + 2, y + 2, sp - 4, sp - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 4, y + 4, sp - 8, 3);
    }
  }
}

const CARPET = { sage: { base: '#AFBB9C', dots: ['#C2CCAF', '#9DAA8A'] }, rose: { base: '#C9A79A', dots: ['#D8BAAE', '#B8958A'] } };
function carpet(ctx, { W, H, rnd, g }) {
  const t = CARPET[g.tone] || CARPET.sage;
  ctx.fillStyle = t.base;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 50; i++) blot(ctx, rnd() * W, rnd() * H, 80 + rnd() * 160, pick(t.dots, rnd), 0.25);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = pick(t.dots, rnd);
    ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
  }
}

function beach(ctx, { W, H, rnd, g }) {
  const shore = (g.shore ?? 0.17) + 0.5, ys = shore * H;
  const sea = ctx.createLinearGradient(0, 0, 0, ys);
  sea.addColorStop(0, '#5D9EC2'); sea.addColorStop(1, '#93CCD8');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, ys);
  for (let i = 0; i < 30; i++) blot(ctx, rnd() * W, rnd() * ys, 50 + rnd() * 120, rnd() < 0.5 ? '#A9DCE2' : '#4E8DB4', 0.18);
  ctx.strokeStyle = '#F4FBFC'; ctx.lineCap = 'round';
  for (let row = 0; row < 9; row++) {
    const y = 40 + row * (ys - 90) / 8, step = 120 - row * 4;
    for (let x = (row % 2) * step / 2 + rnd() * 30; x < W; x += step + rnd() * 30) {
      ctx.globalAlpha = 0.45 + rnd() * 0.35; ctx.lineWidth = 3 + row * 0.25;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 9, x + 24, y); ctx.quadraticCurveTo(x + 36, y - 9, x + 48, y); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // sand
  const sand = ctx.createLinearGradient(0, ys, 0, H);
  sand.addColorStop(0, '#E2C58E'); sand.addColorStop(0.18, '#EFD9A9'); sand.addColorStop(1, '#F2DFB2');
  ctx.fillStyle = sand;
  ctx.beginPath(); ctx.moveTo(0, ys);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, ys + Math.sin(x / 70) * 7);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // foam
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 9; ctx.globalAlpha = 0.85;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) { const y = ys + Math.sin(x / 70) * 7 - 4 + Math.sin(x / 13) * 2.5; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) { const y = ys + Math.sin(x / 70) * 7 + 12 + Math.sin(x / 17) * 3; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(170,130,80,0.25)' : 'rgba(255,250,235,0.5)';
    ctx.fillRect(rnd() * W, ys + 18 + rnd() * (H - ys - 18), 2, 2);
  }
  for (let i = 0; i < 7; i++) {                     // shells and starfish
    const x = rnd() * W, y = ys + 50 + rnd() * (H - ys - 70);
    if (i % 3 === 0) {
      ctx.fillStyle = '#E9926E';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = -1.5708 + k * 0.6283, r = k % 2 ? 5 : 13; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#FFF6EA';
      ctx.beginPath(); ctx.moveTo(x - 9, y + 4); ctx.quadraticCurveTo(x, y - 14, x + 9, y + 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(190,150,120,0.6)'; ctx.lineWidth = 1.2;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 4, y + 4); ctx.lineTo(x + k * 1.2, y - 6); ctx.stroke(); }
    }
  }
}

function rug(ctx, { W, side }, r) {
  const x0 = side === 'L' ? -1.25 : 0, pxu = W / 1.25;
  const cx = (r.x - x0) * pxu, cy = (r.z + 0.5) * pxu;
  ctx.save();
  ctx.fillStyle = 'rgba(70,45,25,0.18)';                   // a soft shadow under it
  if (r.shape === 'oval') {
    // a round rug with a scalloped edge, a ring of dots and a flower in the middle
    const rx = r.rx * pxu, ry = r.rz * pxu, [edge, field, acc, acc2] = r.colors;
    const ring = (k, f) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, 6.2832); f(); };
    ctx.beginPath(); ctx.ellipse(cx + 4, cy + 6, rx + 10, ry + 10, 0, 0, 6.2832); ctx.fill();
    const N = Math.round((rx + ry) * 0.075);
    ctx.fillStyle = edge;
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 15, 0, 6.2832); ctx.fill(); }
    ring(1, () => ctx.fill());
    ctx.fillStyle = field; ring(0.9, () => ctx.fill());
    ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ring(0.84, () => ctx.stroke()); ctx.setLineDash([]);
    ctx.fillStyle = acc;
    const M = Math.round(N * 0.9);
    for (let i = 0; i < M; i++) { const a = i / M * 6.2832; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rx * 0.72, cy + Math.sin(a) * ry * 0.72, 7, 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = acc2 || acc; ring(0.42, () => ctx.fill());
    ctx.fillStyle = field; ring(0.36, () => ctx.fill());
    const pr = Math.min(rx, ry) * 0.16;
    ctx.fillStyle = edge;
    for (let k = 0; k < 6; k++) { const a = k * 1.0472; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * pr * 1.3, cy + Math.sin(a) * pr, pr * 0.62, pr * 0.62 * ry / rx + pr * 0.2, 0, 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = acc2 || acc; ctx.beginPath(); ctx.ellipse(cx, cy, pr * 0.7, pr * 0.55, 0, 0, 6.2832); ctx.fill();
  } else {
    const w = r.w * pxu, d = r.d * pxu, x = cx - w / 2, y = cy - d / 2;
    ctx.fillRect(x + 4, y + 6, w, d);
    ctx.fillStyle = r.colors[0]; ctx.fillRect(x, y, w, d);
    ctx.fillStyle = r.colors[1]; ctx.fillRect(x + 22, y + 22, w - 44, d - 44);
    ctx.strokeStyle = r.colors[2]; ctx.lineWidth = 6; ctx.strokeRect(x + 36, y + 36, w - 72, d - 72);
    ctx.fillStyle = r.colors[3];
    const step = 70;
    for (let xx = x + 70; xx < x + w - 60; xx += step) {
      ctx.beginPath(); ctx.moveTo(xx, cy - 26); ctx.lineTo(xx + 20, cy); ctx.lineTo(xx, cy + 26); ctx.lineTo(xx - 20, cy); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = r.colors[1]; ctx.lineWidth = 2.5;           // fringe
    for (let yy = y + 6; yy < y + d - 4; yy += 9) {
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - 12, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w, yy); ctx.lineTo(x + w + 12, yy); ctx.stroke();
    }
  }
  ctx.restore();
}

const PAINTERS = { meadow, floor, tiles, carpet, beach };
// Paint a ground over a whole page. info: { W, H, side }.
export function paintGround(ctx, info, g) {
  const p = PAINTERS[g.kind];
  if (!p) return;
  const rnd = rng((g.seed || 7) * 31 + (info.side === 'L' ? 1 : 2));
  ctx.save();
  p(ctx, { ...info, rnd, g });
  ctx.restore();
  if (g.rug) { ctx.save(); rug(ctx, info, g.rug); ctx.restore(); }
}
