// SVG drawing kit for the pop-up pieces, ported from the storyboard drawings.
// Coordinates are in art units; each piece maps its art box onto a card in 3D.
// Drawing library for the storyboard panels. Internal coordinates: 480 x 300.

export const C = {
  table: '#E7DCC6', skin: '#F3D5BA', cheek: '#EE9C8C', legs: '#4E3B30', shoe: '#6B4A3A', paper: '#FBF6EA', paper2: '#EFE5D1', ink: '#3B2C24', pencil: '#B3AB9D',
  red: '#C4462F', yellow: '#E5AC2E', sky: '#A9CBDC', blue: '#46719C', cover: '#3F5A73',
  mum: '#B9674C', dad: '#6F8E62', kid: '#86629E', gkid: '#3F9188', hair: '#4A3B30', grey: '#C9C2B6',
  wall: '#F1E6D0', wood: '#B88A5E', sea: '#8DB9CF', glow: '#F6D77A', night: '#3A4466', dark: '#26221F',
  shadow: 'rgba(59,44,36,0.18)', friend1: '#C9A27E', friend2: '#9C8FB0', midwife: '#7FA7A0'
};

export const n = v => (Math.round(v * 10) / 10).toString();
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const rad = a => a * Math.PI / 180;

export function attrs(o) {
  return Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}="${typeof v === 'number' ? n(v) : v}"`).join(' ');
}

// ---------- primitives (paper shapes cast a small shadow unless sh:false) ----------
export function R(x, y, w, h, o = {}) {
  const { fill = C.paper, stroke = C.ink, sw = 1.6, rx = 0, sh = false, op } = o;
  let s = '';
  if (sh) s += `<rect ${attrs({ x: x + 3, y: y + 3, width: w, height: h, rx, fill: C.shadow })}/>`;
  s += `<rect ${attrs({ x, y, width: w, height: h, rx, fill, stroke, 'stroke-width': sw, opacity: op })}/>`;
  return s;
}
export function O(cx, cy, r, o = {}) {
  const { fill = C.paper, stroke = C.ink, sw = 1.6, sh = false, op } = o;
  let s = '';
  if (sh) s += `<circle ${attrs({ cx: cx + 2.5, cy: cy + 2.5, r, fill: C.shadow })}/>`;
  s += `<circle ${attrs({ cx, cy, r, fill, stroke, 'stroke-width': sw, opacity: op })}/>`;
  return s;
}
export function E(cx, cy, rx, ry, o = {}) {
  const { fill = C.paper, stroke = C.ink, sw = 1.6, sh = false, op } = o;
  let s = '';
  if (sh) s += `<ellipse ${attrs({ cx: cx + 2.5, cy: cy + 2.5, rx, ry, fill: C.shadow })}/>`;
  s += `<ellipse ${attrs({ cx, cy, rx, ry, fill, stroke, 'stroke-width': sw, opacity: op })}/>`;
  return s;
}
export function P(d, o = {}) {
  const { fill = C.paper, stroke = C.ink, sw = 1.6, sh = false, op } = o;
  let s = '';
  if (sh) s += `<path ${attrs({ d, fill: C.shadow, transform: 'translate(3 3)' })}/>`;
  s += `<path ${attrs({ d, fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round', opacity: op })}/>`;
  return s;
}
export function L(x1, y1, x2, y2, o = {}) {
  const { stroke = C.ink, sw = 1.6, dash, cap = 'round', op } = o;
  return `<line ${attrs({ x1, y1, x2, y2, stroke, 'stroke-width': sw, 'stroke-dasharray': dash, 'stroke-linecap': cap, opacity: op })}/>`;
}
export function PL(d, o = {}) {
  const { stroke = C.ink, sw = 1.6, dash, cap = 'round', op } = o;
  return `<path ${attrs({ d, fill: 'none', stroke, 'stroke-width': sw, 'stroke-dasharray': dash, 'stroke-linecap': cap, 'stroke-linejoin': 'round', opacity: op })}/>`;
}
export const G = (inner, t) => `<g transform="${t}">${inner}</g>`;

// ---------- the open book ----------
export const PENCIL_LINES = [[48, 206, 112, 208], [46, 214, 100, 216], [44, 222, 116, 224], [370, 208, 432, 206], [382, 216, 436, 214], [366, 224, 440, 222]];
export function spread(o = {}) {
  const { inked = 0, lines = true, glow = false } = o;
  let s = '';
  if (glow) s += `<ellipse cx="240" cy="250" rx="250" ry="40" fill="rgba(246,215,122,0.10)"/>`;
  s += `<ellipse cx="240" cy="258" rx="228" ry="20" fill="rgba(20,18,16,0.20)"/>`;
  s += P('M240 100 Q148 86 50 94 L20 246 Q132 236 240 258 Z', { fill: C.cover, sh: false });
  s += P('M240 100 Q332 86 430 94 L460 246 Q348 236 240 258 Z', { fill: C.cover, sh: false });
  s += P('M240 97 Q150 83 57 91 L28 241 Q138 231 240 253 Z', { fill: C.paper2, sh: false, sw: 1 });
  s += P('M240 97 Q330 83 423 91 L452 241 Q342 231 240 253 Z', { fill: C.paper2, sh: false, sw: 1 });
  s += P('M240 95 Q150 81 58 89 L30 237 Q138 227 240 249 Z', { fill: C.paper, sh: false });
  s += P('M240 95 Q330 81 422 89 L450 237 Q342 227 240 249 Z', { fill: C.paper, sh: false });
  s += `<path d="M240 95 L231 95 Q235 170 231 248 L240 249 Z" fill="rgba(46,42,38,0.08)"/>`;
  s += `<path d="M240 95 L249 95 Q245 170 249 248 L240 249 Z" fill="rgba(46,42,38,0.05)"/>`;
  s += L(240, 95, 240, 249, { sw: 1.1 });
  if (lines) PENCIL_LINES.forEach((l, i) => {
    s += L(l[0], l[1], l[2], l[3], { stroke: i < inked ? C.ink : C.pencil, sw: i < inked ? 2.4 : 1.6 });
  });
  return s;
}

// a layer of the pop-up standing across the spread (its base is a line across the pages)
export function layer(x1, x2, top, base, o = {}) {
  const { fill = C.wall } = o;
  return `<path d="M${n(x1)} ${n(base)} L${n(x2)} ${n(base)} L${n(x2 + 12)} ${n(base + 7)} L${n(x1 + 12)} ${n(base + 7)} Z" fill="${C.shadow}"/>` +
    R(x1, top, x2 - x1, base - top, { fill, sh: false });
}
export const baseShadow = (x, base, w) => `<ellipse cx="${n(x + 4)}" cy="${n(base + 2)}" rx="${n(w)}" ry="3.5" fill="${C.shadow}"/>`;

// ---------- interaction markers ----------
export function click(x, y, o = {}) {
  const { ring = true, color = C.red } = o;
  let s = '';
  if (ring) s += `<circle cx="${n(x)}" cy="${n(y)}" r="13" fill="none" stroke="${color}" stroke-width="3"/>`;
  const pts = [[0, 0], [0, 25], [6.5, 19.5], [11, 29], [16, 27], [11.5, 17.5], [20, 17.5]].map(([a, b]) => `${n(x + a)},${n(y + b)}`).join(' ');
  s += `<polygon points="${pts}" fill="${color}" stroke="${C.paper}" stroke-width="2" stroke-linejoin="round"/>`;
  return s;
}
export function hold(x, y, o = {}) {
  const { color = C.red } = o;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="20" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="4 4"/>` + click(x, y, { color });
}
export function head(ex, ey, ang, color, size = 11) {
  const c = Math.cos(rad(ang)), s = Math.sin(rad(ang));
  const bx = ex - size * c, by = ey - size * s;
  const p1 = [bx - (size * .55) * s, by + (size * .55) * c], p2 = [bx + (size * .55) * s, by - (size * .55) * c];
  return `<polygon points="${n(ex)},${n(ey)} ${n(p1[0])},${n(p1[1])} ${n(p2[0])},${n(p2[1])}" fill="${color}"/>`;
}
// red = something you do; grey = something that happens by itself
export function arrow(d, ex, ey, ang, o = {}) {
  const { color = C.red, sw = 3, dash = '7 6' } = o;
  return PL(d, { stroke: color, sw, dash }) + head(ex, ey, ang, color);
}
export const garrow = (d, ex, ey, ang, o = {}) => arrow(d, ex, ey, ang, Object.assign({ color: '#8E877C', sw: 2.4, dash: '5 5' }, o));
export function motion(x, y, len = 14, ang = 0, count = 3, gap = 6, color = '#8E877C') {
  let s = '';
  const c = Math.cos(rad(ang)), sn = Math.sin(rad(ang));
  for (let i = 0; i < count; i++) {
    const ox = -sn * (i - (count - 1) / 2) * gap, oy = c * (i - (count - 1) / 2) * gap;
    s += L(x + ox, y + oy, x + ox + len * c, y + oy + len * sn, { stroke: color, sw: 2 });
  }
  return s;
}
// a pull-tab sticking out of the bottom edge of the right page
export function tab(x = 330, o = {}) {
  const { pulled = false, mark = 'none' } = o;
  const y = pulled ? 238 : 232;
  let s = P(`M${x - 11} ${y} L${x + 11} ${y} L${x + 11} ${y + 20} Q${x + 11} ${y + 29} ${x} ${y + 29} Q${x - 11} ${y + 29} ${x - 11} ${y + 20} Z`, { fill: '#F0D9A8', sw: 1.4 });
  s += `<circle cx="${x}" cy="${y + 19}" r="4.5" fill="${C.table}" stroke="${C.ink}" stroke-width="1.2"/>`;
  if (mark === 'pull') s += arrow(`M${x + 24} ${y + 2} L${x + 24} ${y + 30}`, x + 24, y + 38, 90) + click(x - 2, y + 16);
  if (mark === 'hold') s += hold(x - 2, y + 16);
  return s;
}

// ---------- people ----------
export function hairShape(x, hy, r, style, color) {
  if (!style) return '';
  const top = hy - r;
  if (style !== 'temples') {
    const shine = `<path d="M${n(x - r * .62)} ${n(top + r * .28)} Q${n(x - r * .25)} ${n(top - r * .02)} ${n(x + r * .12)} ${n(top + r * .02)}" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="${n(Math.max(0.8, r * .13))}" fill="none" stroke-linecap="round"/>`;
    return hairShape0(x, hy, r, style, color) + shine;
  }
  return hairShape0(x, hy, r, style, color);
}
function hairShape0(x, hy, r, style, color) {
  const top = hy - r;
  if (style === 'short') return P(`M${n(x - r * 1.02)} ${n(hy - r * .1)} Q${n(x - r)} ${n(top - r * .25)} ${n(x)} ${n(top - r * .12)} Q${n(x + r)} ${n(top - r * .25)} ${n(x + r * 1.02)} ${n(hy - r * .1)} Q${n(x + r * .5)} ${n(top + r * .45)} ${n(x - r * 1.02)} ${n(hy - r * .1)} Z`, { fill: color, sh: false, sw: 1.2 });
  if (style === 'long') return P(`M${n(x - r * 1.08)} ${n(hy + r * 1.15)} Q${n(x - r * 1.35)} ${n(top - r * .1)} ${n(x)} ${n(top - r * .15)} Q${n(x + r * 1.35)} ${n(top - r * .1)} ${n(x + r * 1.08)} ${n(hy + r * 1.15)} L${n(x + r * .78)} ${n(hy + r * 1.15)} Q${n(x + r * .6)} ${n(top + r * .5)} ${n(x)} ${n(top + r * .42)} Q${n(x - r * .6)} ${n(top + r * .5)} ${n(x - r * .78)} ${n(hy + r * 1.15)} Z`, { fill: color, sh: false, sw: 1.2 });
  if (style === 'bun') return O(x, top - r * .15, r * .45, { fill: color, sh: false, sw: 1.2 }) + hairShape0(x, hy, r, 'short', color);
  if (style === 'temples') return P(`M${n(x - r * 1.02)} ${n(hy - r * .1)} Q${n(x - r)} ${n(top - r * .25)} ${n(x)} ${n(top - r * .12)} Q${n(x + r)} ${n(top - r * .25)} ${n(x + r * 1.02)} ${n(hy - r * .1)} Q${n(x + r * .5)} ${n(top + r * .45)} ${n(x - r * 1.02)} ${n(hy - r * .1)} Z`, { fill: C.hair, sh: false, sw: 1.2 }) +
    E(x - r * .92, hy - r * .15, r * .18, r * .32, { fill: C.grey, sw: 0.8 }) + E(x + r * .92, hy - r * .15, r * .18, r * .32, { fill: C.grey, sw: 0.8 });
  return '';
}
export function face(x, hy, r, eyes, mouth, o = {}) {
  let s = '';
  const ex = r * .36, ey = hy - r * .02, er = Math.max(r * .11, 0.95);
  if (o.cheeks !== false) s += `<ellipse cx="${n(x - r * .56)}" cy="${n(hy + r * .3)}" rx="${n(r * .19)}" ry="${n(r * .13)}" fill="${C.cheek}" opacity="0.7"/><ellipse cx="${n(x + r * .56)}" cy="${n(hy + r * .3)}" rx="${n(r * .19)}" ry="${n(r * .13)}" fill="${C.cheek}" opacity="0.7"/>`;
  if (eyes === 'open') s += `<circle cx="${n(x - ex)}" cy="${n(ey)}" r="${n(er)}" fill="${C.ink}"/><circle cx="${n(x + ex)}" cy="${n(ey)}" r="${n(er)}" fill="${C.ink}"/>` +
    (er > 1.4 ? `<circle cx="${n(x - ex + er * .35)}" cy="${n(ey - er * .35)}" r="${n(er * .32)}" fill="#FFFFFF"/><circle cx="${n(x + ex + er * .35)}" cy="${n(ey - er * .35)}" r="${n(er * .32)}" fill="#FFFFFF"/>` : '');
  if (eyes === 'closed' || eyes === 'happy') {
    const d = eyes === 'closed' ? r * .18 : -r * .18;
    s += PL(`M${n(x - ex - r * .17)} ${n(ey)} Q${n(x - ex)} ${n(ey + d)} ${n(x - ex + r * .17)} ${n(ey)}`, { sw: 1.1 });
    s += PL(`M${n(x + ex - r * .17)} ${n(ey)} Q${n(x + ex)} ${n(ey + d)} ${n(x + ex + r * .17)} ${n(ey)}`, { sw: 1.1 });
  }
  if (eyes === 'wink') {
    s += `<circle cx="${n(x + ex)}" cy="${n(ey)}" r="${n(er)}" fill="${C.ink}"/>`;
    s += PL(`M${n(x - ex - r * .17)} ${n(ey)} Q${n(x - ex)} ${n(ey + r * .18)} ${n(x - ex + r * .17)} ${n(ey)}`, { sw: 1.1 });
  }
  if (mouth === 'smile') s += PL(`M${n(x - r * .3)} ${n(hy + r * .38)} Q${n(x)} ${n(hy + r * .62)} ${n(x + r * .3)} ${n(hy + r * .38)}`, { sw: 1.1 });
  if (mouth === 'grin') s += P(`M${n(x - r * .34)} ${n(hy + r * .32)} Q${n(x)} ${n(hy + r * .8)} ${n(x + r * .34)} ${n(hy + r * .32)} Z`, { fill: C.ink, sh: false, sw: 0.8 });
  if (mouth === 'o') s += `<circle cx="${n(x)}" cy="${n(hy + r * .45)}" r="${n(r * .14)}" fill="${C.ink}"/>`;
  if (mouth === 'flat') s += L(x - r * .22, hy + r * .45, x + r * .22, hy + r * .45, { sw: 1.1 });
  if (mouth === 'groan') s += PL(`M${n(x - r * .3)} ${n(hy + r * .55)} Q${n(x)} ${n(hy + r * .3)} ${n(x + r * .3)} ${n(hy + r * .55)}`, { sw: 1.2 });
  return s;
}
// arms: [left, right] angles in degrees from straight down; 90 = out to the side, 180 = straight up
export function person(o) {
  const { x, y, h = 120, body = C.blue, kind = 'adult', arms = [12, 12], legs = 'stand', hair = null, hairColor = C.hair,
    eyes = 'open', mouth = null, glasses = false, legColor = C.legs, hood = false, armLen = 1, skin = C.skin } = o;
  const k = kind === 'child'
    ? { r: .155, hip: .36, sw: .16, bw: .2, leg: .09, arm: .31, armw: .085 }
    : { r: .11, hip: .42, sw: .14, bw: .19, leg: .082, arm: .35, armw: .075 };
  const r = k.r * h, hy = y - h + r, ys = y - h + 2 * r + .02 * h, yh = y - k.hip * h;
  const lw = k.leg * h, lx = .068 * h;
  let s = '';
  // legs, as [from, knee, foot] or [from, foot]; a little shoe at each foot
  let lg = [];
  if (legs === 'stand') lg = [[[x - lx, yh], [x - lx, y - lw / 2]], [[x + lx, yh], [x + lx, y - lw / 2]]];
  else if (legs === 'run') lg = [[[x - lx * .5, yh], [x - .2 * h, yh + .2 * h], [x - .28 * h, y - .05 * h]], [[x + lx * .5, yh], [x + .14 * h, yh + .16 * h], [x + .24 * h, y - lw / 2]]];
  else if (legs === 'tuck') lg = [[[x - lx, yh], [x - lx - .12 * h, yh + .1 * h], [x - lx - .02 * h, yh + .2 * h]], [[x + lx, yh], [x + lx + .12 * h, yh + .1 * h], [x + lx + .02 * h, yh + .2 * h]]];
  else if (legs === 'sit') lg = [[[x - lx, yh], [x - lx, yh + .2 * h]], [[x + lx, yh], [x + lx, yh + .2 * h]]];
  else if (legs === 'bend') lg = [[[x - lx, yh], [x - lx - .1 * h, yh + .2 * h], [x - lx, y - lw / 2]], [[x + lx, yh], [x + lx + .1 * h, yh + .2 * h], [x + lx, y - lw / 2]]];
  for (const pts of lg) {
    s += PL('M' + pts.map(([a, b]) => `${n(a)} ${n(b)}`).join(' L'), { sw: lw, stroke: legColor });
    if (legs !== 'sit' && legs !== 'tuck') {
      const [fx, fy] = pts[pts.length - 1], dir = fx < x ? -1 : 1;
      s += E(fx + dir * lw * .28, fy + lw * .18, lw * .78, lw * .5, { fill: C.shoe, sw: 1.1 });
    }
  }
  // the body: rounded shoulders, a soft shade on the right and light on the left
  const long = kind !== 'child' && (legs === 'stand' || legs === 'run' || legs === 'bend');
  const l0 = x - k.sw * h, r0 = x + k.sw * h, l1 = x - k.bw * h, r1 = x + k.bw * h, by = yh + (long ? .1 : .05) * h, rr = Math.min(k.sw * h * .5, .06 * h);
  const bodyD = `M${n(l0 + rr)} ${n(ys)} L${n(r0 - rr)} ${n(ys)} Q${n(r0)} ${n(ys)} ${n(r0 + rr * .15)} ${n(ys + rr)} L${n(r1)} ${n(by)} L${n(l1)} ${n(by)} L${n(l0 - rr * .15)} ${n(ys + rr)} Q${n(l0)} ${n(ys)} ${n(l0 + rr)} ${n(ys)} Z`;
  s += P(bodyD, { fill: body, sh: false });
  s += `<path d="M${n(x + k.sw * h * .3)} ${n(ys + 1)} L${n(r0 - rr)} ${n(ys + 1)} Q${n(r0 - 1)} ${n(ys + 1)} ${n(r0 - .8 + rr * .1)} ${n(ys + rr)} L${n(r1 - 1)} ${n(by - 1)} L${n(x + k.bw * h * .25)} ${n(by - 1)} Z" fill="#2A1A10" opacity="0.13"/>`;
  s += `<path d="M${n(l0 + rr * .9)} ${n(ys + 2.2)} L${n(l0 + rr * 1.9)} ${n(ys + 2.2)} L${n(l1 + rr * 1.4)} ${n(by - 2.5)} L${n(l1 + rr * .5)} ${n(by - 2.5)} Z" fill="#FFFFFF" opacity="0.16"/>`;
  const len = k.arm * h * armLen, aw = k.armw * h;
  const shL = [x - (k.sw * h - aw * .45), ys + aw * .55], shR = [x + (k.sw * h - aw * .45), ys + aw * .55];
  const endL = [shL[0] - len * Math.sin(rad(arms[0])), shL[1] + len * Math.cos(rad(arms[0]))];
  const endR = [shR[0] + len * Math.sin(rad(arms[1])), shR[1] + len * Math.cos(rad(arms[1]))];
  if (hood) s += O(x, hy - r * .1, r * 1.32, { fill: body, sh: false });
  for (const [a, b] of [[shL, endL], [shR, endR]]) {
    s += L(a[0], a[1], b[0], b[1], { sw: aw + 2.6, stroke: C.ink });
    s += L(a[0], a[1], b[0], b[1], { sw: aw, stroke: body });
  }
  s += O(endL[0], endL[1], aw * .62, { sh: false, sw: 1.2, fill: skin }) + O(endR[0], endR[1], aw * .62, { sh: false, sw: 1.2, fill: skin });
  s += O(x, hy, r, { sh: false, fill: skin });
  s += `<path d="M${n(x + r * .35)} ${n(hy - r * .86)} A${n(r)} ${n(r)} 0 0 1 ${n(x + r * .35)} ${n(hy + r * .86)} A${n(r * 1.25)} ${n(r * 1.25)} 0 0 0 ${n(x + r * .35)} ${n(hy - r * .86)} Z" fill="#B0603C" opacity="0.1"/>`;
  s += hairShape(x, hy, r, hair, hairColor);
  s += face(x, hy, r, eyes, mouth);
  if (glasses) s += `<circle cx="${n(x - r * .36)}" cy="${n(hy)}" r="${n(r * .24)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/><circle cx="${n(x + r * .36)}" cy="${n(hy)}" r="${n(r * .24)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>` + L(x - r * .12, hy, x + r * .12, hy, { sw: 1.1 });
  return { s, handL: endL, handR: endR, head: [x, hy], r, top: y - h, hip: yh, shoulders: ys };
}
export const shadowUnder = (x, y, w = 22) => `<ellipse cx="${n(x + 3)}" cy="${n(y + 1)}" rx="${n(w)}" ry="4" fill="${C.shadow}"/>`;

// ---------- props ----------
export function cloud(cx, cy, s = 1, o = {}) {
  const { fill = C.paper } = o;
  const d = `M${n(cx - 34 * s)} ${n(cy + 10 * s)} a${n(12 * s)} ${n(12 * s)} 0 0 1 ${n(6 * s)} ${n(-20 * s)} a${n(17 * s)} ${n(17 * s)} 0 0 1 ${n(30 * s)} ${n(-8 * s)} a${n(13 * s)} ${n(13 * s)} 0 0 1 ${n(24 * s)} ${n(8 * s)} a${n(11 * s)} ${n(11 * s)} 0 0 1 ${n(8 * s)} ${n(20 * s)} Z`;
  return P(d, { fill });
}
export function skyPiece(x1 = 236, x2 = 392, o = {}) {
  const { cloudX = (x1 + x2) / 2 + 20, stalkX = (x1 + x2) / 2 } = o;
  return L(stalkX, 40, stalkX, 70, { sw: 2.2 }) + R(x1, 6, x2 - x1, 38, { fill: C.sky, rx: 8 }) + cloud(cloudX, 28, .62);
}
export function windowFrame(x, y, w, h, o = {}) {
  const { pane = C.sky, cross = true, moon = false, cloudy = false } = o;
  let s = R(x, y, w, h, { fill: pane, sw: 1.6 });
  if (moon) s += moonShape(x + w * .62, y + h * .38, Math.min(w, h) * .2);
  if (cloudy) s += cloud(x + w * .55, y + h * .5, Math.min(w, h) / 70);
  if (cross) s += L(x + w / 2, y, x + w / 2, y + h, { sw: 1.4 }) + L(x, y + h / 2, x + w, y + h / 2, { sw: 1.4 });
  return s;
}
export function moonShape(cx, cy, r) {
  return `<path d="M${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 1 0 ${n(cx + r * .2)} ${n(cy + r * .98)} A${n(r * .8)} ${n(r * .8)} 0 1 1 ${n(cx)} ${n(cy - r)} Z" fill="${C.glow}" stroke="${C.ink}" stroke-width="1.2"/>`;
}
export function star(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), rr = i % 2 ? r * .45 : r; pts.push(`${n(cx + rr * Math.cos(a))},${n(cy + rr * Math.sin(a))}`); }
  return `<polygon points="${pts.join(' ')}" fill="${C.glow}" stroke="${C.ink}" stroke-width="1"/>`;
}
export function lamp(x, top, len = 22, o = {}) {
  const { on = false } = o;
  let s = L(x, top, x, top + len, { sw: 1.4 });
  if (on) s += `<path d="M${n(x - 11)} ${n(top + len + 9)} L${n(x - 30)} ${n(top + len + 60)} L${n(x + 30)} ${n(top + len + 60)} L${n(x + 11)} ${n(top + len + 9)} Z" fill="rgba(246,215,122,0.35)"/>`;
  s += P(`M${n(x - 6)} ${n(top + len)} L${n(x + 6)} ${n(top + len)} L${n(x + 13)} ${n(top + len + 11)} L${n(x - 13)} ${n(top + len + 11)} Z`, { fill: C.yellow, sh: false, sw: 1.3 });
  return s;
}
export function fridge(x, y, w = 46, h = 82) {
  return R(x, y, w, h, { fill: '#E9EEF0', rx: 4 }) + L(x, y + h * .38, x + w, y + h * .38, { sw: 1.2 }) + L(x + w - 7, y + 8, x + w - 7, y + h * .3, { sw: 2 }) + L(x + w - 7, y + h * .46, x + w - 7, y + h * .62, { sw: 2 });
}
export function cuckoo(x, y, o = {}) {
  const { bird = false } = o;
  let s = P(`M${n(x - 15)} ${n(y + 8)} L${n(x)} ${n(y - 6)} L${n(x + 15)} ${n(y + 8)} L${n(x + 12)} ${n(y + 8)} L${n(x + 12)} ${n(y + 30)} L${n(x - 12)} ${n(y + 30)} L${n(x - 12)} ${n(y + 8)} Z`, { fill: C.wood });
  s += O(x, y + 18, 6.5, { sh: false, sw: 1.1 }) + L(x, y + 18, x, y + 14, { sw: 1 }) + L(x, y + 18, x + 3, y + 19, { sw: 1 });
  s += L(x - 3, y + 30, x - 3, y + 42, { sw: 1 }) + O(x - 3, y + 44, 2.5, { fill: C.yellow, sh: false, sw: 1 });
  if (bird) s += L(x, y + 4, x + 16, y + 4, { sw: 1.4 }) + E(x + 22, y + 2, 7, 5, { fill: C.yellow, sw: 1.2 }) + `<polygon points="${n(x + 29)},${n(y + 1)} ${n(x + 34)},${n(y + 3)} ${n(x + 29)},${n(y + 4)}" fill="${C.red}"/>`;
  return s;
}
export function door(x, y, w, h, o = {}) {
  const { open = false, fill = '#D9C3A0' } = o;
  if (!open) return R(x, y, w, h, { fill, sw: 1.5 }) + O(x + w - 7, y + h * .55, 2, { fill: C.ink, sh: false, sw: 0.5 });
  return R(x, y, w, h, { fill: '#5C5048', sw: 1.5 }) + P(`M${n(x)} ${n(y)} L${n(x - w * .45)} ${n(y + 6)} L${n(x - w * .45)} ${n(y + h + 4)} L${n(x)} ${n(y + h)} Z`, { fill, sw: 1.5 });
}
export function table(x, base, w = 70, h = 34, o = {}) {
  const { fill = C.wood } = o;
  return L(x - w / 2 + 6, base - h, x - w / 2 + 6, base, { sw: 3 }) + L(x + w / 2 - 6, base - h, x + w / 2 - 6, base, { sw: 3 }) + R(x - w / 2, base - h - 6, w, 7, { fill, sw: 1.4 });
}
export function mug(x, y, o = {}) {
  const { fill = C.red } = o;
  return R(x - 6, y - 12, 12, 12, { fill, sw: 1.2, sh: false, rx: 1.5 }) + PL(`M${n(x + 6)} ${n(y - 9)} q6 1 0 7`, { sw: 1.4 });
}
export function bed(x, base, w = 120, o = {}) {
  const { blanket = '#C9D7E3', head = 'left' } = o;
  const hx = head === 'left' ? x - w / 2 : x + w / 2 - 12;
  let s = R(hx, base - 54, 12, 54, { fill: C.wood, rx: 3 });
  s += R(x - w / 2, base - 26, w, 18, { fill: C.paper, sw: 1.4 });
  s += L(x - w / 2 + 4, base - 8, x - w / 2 + 4, base, { sw: 3 }) + L(x + w / 2 - 4, base - 8, x + w / 2 - 4, base, { sw: 3 });
  return { s, top: base - 26, blanket };
}
export function blanketOver(x1, x2, y, o = {}) {
  const { fill = '#C9D7E3', bump = 12 } = o;
  let s = E(x1 + 2, y + 10, 12, 6, { fill: C.paper, sw: 1.2 });
  s += P(`M${n(x1)} ${n(y + 14)} Q${n(x1 + 4)} ${n(y - bump)} ${n((x1 + x2) / 2)} ${n(y - bump)} Q${n(x2 - 4)} ${n(y - bump)} ${n(x2)} ${n(y + 14)} Z`, { fill, sw: 1.4 });
  const w = x2 - x1;
  [0.3, 0.5, 0.7].forEach(t => { s += PL(`M${n(x1 + w * t)} ${n(y - bump * .9)} Q${n(x1 + w * t + 2)} ${n(y)} ${n(x1 + w * t)} ${n(y + 13)}`, { stroke: '#8FA6BD', sw: 2.2 }); });
  return s;
}
export function fox(x, y, s = 1, o = {}) {
  const { lean = 0, fill = '#D9782D' } = o;
  const inner = P(`M0 0 L-12 -2 L-16 -16 L-8 -10 L0 -22 L8 -10 L16 -16 L12 -2 Z`, { fill, sw: 1.3, sh: false }) +
    P(`M-7 -6 L0 2 L7 -6 Z`, { fill: C.paper, sw: 1, sh: false }) + `<circle cx="-5" cy="-10" r="1.4" fill="${C.ink}"/><circle cx="5" cy="-10" r="1.4" fill="${C.ink}"/>` +
    P(`M10 -1 Q26 -2 24 -16 Q30 -4 18 4 Z`, { fill, sw: 1.2, sh: false });
  return G(inner, `translate(${n(x)} ${n(y)}) rotate(${n(lean)}) scale(${n(s)})`);
}
export function littleBook(x, y, w = 56, o = {}) {
  const { fill = C.paper, foxUp = false, empty = false } = o;
  const h = w * .42;
  let s = P(`M${n(x)} ${n(y)} L${n(x - w / 2)} ${n(y - 4)} L${n(x - w / 2)} ${n(y + h)} L${n(x)} ${n(y + h + 4)} Z`, { fill, sw: 1.3 });
  s += P(`M${n(x)} ${n(y)} L${n(x + w / 2)} ${n(y - 4)} L${n(x + w / 2)} ${n(y + h)} L${n(x)} ${n(y + h + 4)} Z`, { fill, sw: 1.3, sh: false });
  if (empty) s += E(x + w * .25, y + h * .62, w * .12, h * .14, { fill: '#5C5048', sw: 1 });
  if (foxUp) s += fox(x + w * .25, y + h * .55, w / 80);
  return s;
}
export function bubble(x, y, w, h, tailX, tailY, o = {}) {
  const { fill = C.paper } = o;
  return P(`M${n(x + 10)} ${n(y)} L${n(x + w - 10)} ${n(y)} Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + 10)} L${n(x + w)} ${n(y + h - 10)} Q${n(x + w)} ${n(y + h)} ${n(x + w - 10)} ${n(y + h)} L${n(x + w * .45)} ${n(y + h)} L${n(tailX)} ${n(tailY)} L${n(x + w * .3)} ${n(y + h)} L${n(x + 10)} ${n(y + h)} Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - 10)} L${n(x)} ${n(y + 10)} Q${n(x)} ${n(y)} ${n(x + 10)} ${n(y)} Z`, { fill });
}
export function scribble(x, y, w, rows = 3) {
  let s = '';
  for (let i = 0; i < rows; i++) {
    const yy = y + i * 7;
    s += PL(`M${n(x)} ${n(yy)} q${n(w / 8)} -4 ${n(w / 4)} 0 t${n(w / 4)} 0 t${n(w / 4)} 0 t${n(w / 4 * (i === rows - 1 ? .5 : 1))} 0`, { sw: 1.2, stroke: '#6B645A' });
  }
  return s;
}
export function notes(x, y, s = 1, color = C.ink) {
  return G(`<ellipse cx="0" cy="12" rx="4" ry="3" fill="${color}"/><line x1="4" y1="12" x2="4" y2="-4" stroke="${color}" stroke-width="1.6"/><path d="M4 -4 Q12 0 10 8" fill="none" stroke="${color}" stroke-width="1.6"/>`, `translate(${n(x)} ${n(y)}) scale(${n(s)})`);
}


// Extra props, the label context, and composite sets shared by the scenes.

export function cat(x, y, s = 1) {
  const inner = E(0, 0, 16, 10, { fill: '#8C8C8C', sw: 1.3 }) + O(-15, -9, 8, { fill: '#8C8C8C', sh: false, sw: 1.3 }) +
    `<polygon points="-21,-14 -20,-23 -15,-16" fill="#8C8C8C" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/><polygon points="-11,-16 -9,-24 -6,-14" fill="#8C8C8C" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>` +
    PL('M15 -2 Q28 -6 24 -20', { sw: 3, stroke: C.ink }) + PL('M15 -2 Q28 -6 24 -20', { sw: 1.4, stroke: '#8C8C8C' }) +
    `<circle cx="-18" cy="-10" r="1.2" fill="${C.ink}"/><circle cx="-12" cy="-10" r="1.2" fill="${C.ink}"/>`;
  return G(inner, `translate(${n(x)} ${n(y)}) scale(${n(s)})`);
}
export function slipper(x, y, o = {}) {
  const { tail = false } = o;
  let s = '';
  if (tail) s += P(`M${n(x + 6)} ${n(y - 6)} Q${n(x + 2)} ${n(y - 26)} ${n(x + 16)} ${n(y - 30)} Q${n(x + 14)} ${n(y - 18)} ${n(x + 14)} ${n(y - 6)} Z`, { fill: '#D9782D', sw: 1.3, sh: false }) +
    P(`M${n(x + 12)} ${n(y - 27)} Q${n(x + 14)} ${n(y - 31)} ${n(x + 16)} ${n(y - 30)} Q${n(x + 15)} ${n(y - 26)} ${n(x + 13)} ${n(y - 24)} Z`, { fill: C.paper, sw: 1, sh: false });
  s += P(`M${n(x - 12)} ${n(y)} Q${n(x - 14)} ${n(y - 9)} ${n(x - 2)} ${n(y - 10)} L${n(x + 18)} ${n(y - 8)} Q${n(x + 24)} ${n(y - 4)} ${n(x + 20)} ${n(y)} Z`, { fill: '#C98FA0', sw: 1.3 });
  return s;
}
export function toybox(x, y, w = 40, h = 30) {
  return R(x, y, w, h, { fill: '#C9724B', rx: 2 }) + L(x, y + 8, x + w, y + 8, { sw: 1.2 }) + O(x + w * .3, y + h * .62, 4, { fill: C.yellow, sh: false, sw: 1 }) + R(x + w * .55, y + h * .45, 9, 9, { fill: C.sky, sh: false, sw: 1 });
}
export function seaLayer(x1, x2, top, base, o = {}) {
  let s = layer(x1, x2, top, base, { fill: o.fill || C.sea });
  for (let xx = x1 + 14; xx < x2 - 20; xx += 34) {
    const yy = top + 14 + ((xx / 34) % 2) * 9;
    if (yy < base - 4) s += PL(`M${n(xx)} ${n(yy)} q6 -5 12 0 t12 0`, { stroke: '#F4F1E8', sw: 1.6 });
  }
  return s;
}
export function lampPost(x, base, top, o = {}) {
  return L(x, top, x, base, { sw: 3 }) + P(`M${n(x - 8)} ${n(top)} L${n(x + 8)} ${n(top)} L${n(x + 5)} ${n(top - 10)} L${n(x - 5)} ${n(top - 10)} Z`, { fill: C.glow, sw: 1.3, sh: false });
}
export function ladder(x, top, base) {
  let s = L(x - 8, top, x - 8, base, { sw: 2.2 }) + L(x + 8, top, x + 8, base, { sw: 2.2 });
  for (let y = top + 8; y < base; y += 10) s += L(x - 8, y, x + 8, y, { sw: 1.6 });
  return s;
}
export function ice(x, y, s = 1) {
  return P(`M${n(x)} ${n(y)} l${n(8 * s)} ${n(-5 * s)} l${n(9 * s)} ${n(3 * s)} l${n(-2 * s)} ${n(5 * s)} Z`, { fill: '#F4F8FA', sw: 1.1, sh: false });
}
export function splash(x, y) {
  let s = E(x, y, 24, 6, { fill: '#F4F8FA', sw: 1.3 });
  [[-18, -16, -10], [-6, -26, 0], [6, -24, 0], [18, -14, 10]].forEach(([dx, dy]) => {
    s += P(`M${n(x + dx * .4)} ${n(y - 2)} Q${n(x + dx)} ${n(y + dy)} ${n(x + dx * 1.15)} ${n(y + dy * .2)} Z`, { fill: '#F4F8FA', sw: 1.2, sh: false });
  });
  s += O(x - 22, y - 26, 2.5, { fill: '#F4F8FA', sh: false, sw: 1 }) + O(x + 21, y - 30, 2.5, { fill: '#F4F8FA', sh: false, sw: 1 });
  return s;
}
export function tinRoof(x1, x2, y, h = 18) {
  let d = `M${n(x1)} ${n(y + h)}`;
  const step = 12;
  for (let x = x1; x < x2; x += step) d += ` L${n(x + step / 2)} ${n(y)} L${n(Math.min(x + step, x2))} ${n(y + h * .3)}`;
  d += ` L${n(x2)} ${n(y + h)} Z`;
  return P(d, { fill: '#A7A9AB', sw: 1.4 });
}
export function rain(x1, x2, y1, y2, o = {}) {
  const { stroke = '#7E97AE', count = 14, seed = 3 } = o;
  let s = '';
  for (let i = 0; i < count; i++) {
    const fx = (i * 0.618 * 97 + seed * 13) % 1 * 0 + ((i * 37 + seed * 11) % 100) / 100;
    const fy = ((i * 53 + seed * 29) % 100) / 100;
    const x = x1 + fx * (x2 - x1), y = y1 + fy * (y2 - y1 - 10);
    s += L(x, y, x - 3, y + 10, { stroke, sw: 1.5 });
  }
  return s;
}
export function bike(x, y, s = 1, o = {}) {
  const { bell = false, fallen = 0 } = o;
  const inner = O(-16, 0, 13, { fill: 'none', sh: false, sw: 2 }) + O(16, 0, 13, { fill: 'none', sh: false, sw: 2 }) +
    PL('M-16 0 L-4 -16 L12 -16 L16 0 M-4 -16 L-1 0 L12 -16 M12 -16 L10 -24 L16 -26 M-7 -20 L-1 -20', { sw: 2, stroke: C.red }) +
    (bell ? O(17, -27, 3.5, { fill: C.yellow, sh: false, sw: 1.2 }) : '');
  return G(inner, `translate(${n(x)} ${n(y)}) rotate(${n(fallen)}) scale(${n(s)})`);
}
export function stringLights(x1, x2, y, sag = 14, count = 9) {
  let s = PL(`M${n(x1)} ${n(y)} Q${n((x1 + x2) / 2)} ${n(y + sag * 2)} ${n(x2)} ${n(y)}`, { sw: 1.2 });
  for (let i = 1; i < count; i++) {
    const t = i / count, xx = x1 + (x2 - x1) * t, yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    s += `<circle cx="${n(xx)}" cy="${n(yy + 4)}" r="3.2" fill="${C.glow}" stroke="${C.ink}" stroke-width="0.9"/>`;
  }
  return s;
}
export function chair(x, base, o = {}) {
  const { up = false, fill = C.wood } = o;
  if (up) return G(chair(0, 0, { fill }), `translate(${n(x)} ${n(base)}) rotate(180)`);
  return L(x - 9, base - 30, x - 9, base, { sw: 2.2 }) + L(x + 9, base - 14, x + 9, base, { sw: 2.2 }) + L(x - 9, base - 14, x + 9, base - 14, { sw: 3, stroke: fill }) + L(x - 9, base - 14, x + 9, base - 14, { sw: 1 });
}
export function pint(x, y, o = {}) {
  const { phoneOn = true } = o;
  return R(x - 4, y - 24, 8, 14, { fill: phoneOn ? '#9FD3E8' : '#3A3A3A', rx: 1.5, sh: false, sw: 1.1 }) +
    P(`M${n(x - 8)} ${n(y - 18)} L${n(x + 8)} ${n(y - 18)} L${n(x + 6)} ${n(y)} L${n(x - 6)} ${n(y)} Z`, { fill: 'rgba(230,200,120,0.55)', sw: 1.2, sh: false });
}
export function menuCard(x, y) {
  return P(`M${n(x - 9)} ${n(y)} L${n(x)} ${n(y - 22)} L${n(x + 9)} ${n(y)} Z`, { fill: C.paper, sw: 1.2 }) + L(x - 3, y - 12, x + 3, y - 12, { sw: 1 }) + L(x - 4, y - 7, x + 4, y - 7, { sw: 1 });
}
export function rota(x, y, w = 44, h = 36) {
  let s = R(x, y, w, h, { fill: C.paper, sw: 1.3 });
  for (let i = 1; i < 4; i++) s += L(x + 5, y + i * h / 4, x + w - 5, y + i * h / 4, { sw: 1, stroke: '#8E877C' });
  s += L(x + w * .38, y + 4, x + w * .38, y + h - 4, { sw: 1, stroke: '#8E877C' });
  return s;
}
export function clockFace(x, y, r = 12) {
  return O(x, y, r, { fill: C.paper, sw: 1.5 }) + L(x, y, x, y - r * .65, { sw: 1.4 }) + L(x, y, x + r * .45, y + r * .2, { sw: 1.4 });
}
export function skyline(x1, x2, base, o = {}) {
  const { lit = false } = o;
  let s = '';
  const bs = [[0, 22, 26], [24, 16, 38], [42, 20, 22], [64, 14, 44], [80, 22, 30], [104, 18, 36], [124, 20, 24]];
  bs.forEach(([dx, w, h], i) => {
    const x = x1 + dx * (x2 - x1) / 144;
    if (x + w > x2 + 2) return;
    s += R(x, base - h, w, h, { fill: '#2B3150', sh: false, sw: 1 });
    for (let wy = base - h + 5; wy < base - 4; wy += 8) for (let wx = x + 4; wx < x + w - 4; wx += 7) {
      const on = lit && ((wx * 7 + wy * 3 + i) % 5 !== 0);
      s += `<rect x="${n(wx)}" y="${n(wy)}" width="3" height="4" fill="${on ? C.glow : '#454C70'}"/>`;
    }
  });
  return s;
}
export function hospitalBed(x1, x2, top, o = {}) {
  return R(x1, top, x2 - x1, 16, { fill: '#EEF2F3', sw: 1.4 }) + L(x1 + 6, top + 16, x1 + 6, top + 38, { sw: 2.4 }) + L(x2 - 6, top + 16, x2 - 6, top + 38, { sw: 2.4 }) +
    R(x2 - 6, top - 26, 6, 42, { fill: '#C8D3D6', sw: 1.2, sh: false });
}
export function seasonWheel(x, y, season = 0, r = 17) {
  // season: 0 spring, 1 summer, 2 autumn, 3 winter; current season at the top
  const cols = ['#8DB36B', C.yellow, '#D9822B', '#C9DCEA'];
  let s = `<circle cx="${n(x + 2)}" cy="${n(y + 2)}" r="${n(r)}" fill="${C.shadow}"/>`;
  for (let i = 0; i < 4; i++) {
    const a0 = -135 + (i - season) * 90, a1 = a0 + 90;
    const p0 = [x + r * Math.cos(rad(a0)), y + r * Math.sin(rad(a0))], p1 = [x + r * Math.cos(rad(a1)), y + r * Math.sin(rad(a1))];
    s += `<path d="M${n(x)} ${n(y)} L${n(p0[0])} ${n(p0[1])} A${n(r)} ${n(r)} 0 0 1 ${n(p1[0])} ${n(p1[1])} Z" fill="${cols[i]}" stroke="${C.ink}" stroke-width="1.2"/>`;
  }
  s += `<polygon points="${n(x - 5)},${n(y - r - 9)} ${n(x + 5)},${n(y - r - 9)} ${n(x)},${n(y - r + 1)}" fill="${C.red}" stroke="${C.ink}" stroke-width="1"/>`;
  return s;
}
export function laptop(x, y, o = {}) {
  const { open = true } = o;
  if (!open) return R(x - 16, y - 4, 32, 4, { fill: '#9AA0A6', sw: 1.2 });
  return P(`M${n(x - 14)} ${n(y - 4)} L${n(x - 12)} ${n(y - 26)} L${n(x + 12)} ${n(y - 26)} L${n(x + 14)} ${n(y - 4)} Z`, { fill: '#9AA0A6', sw: 1.2 }) +
    R(x - 9, y - 23, 18, 15, { fill: '#C6E2EE', sh: false, sw: 0.8 }) + R(x - 18, y - 4, 36, 4, { fill: '#9AA0A6', sw: 1.2, sh: false });
}
export function phone(x, y, o = {}) {
  const { ringing = false } = o;
  let s = P(`M${n(x - 11)} ${n(y)} L${n(x - 8)} ${n(y - 10)} L${n(x + 8)} ${n(y - 10)} L${n(x + 11)} ${n(y)} Z`, { fill: C.red, sw: 1.2 }) +
    P(`M${n(x - 13)} ${n(y - 12)} Q${n(x)} ${n(y - 18)} ${n(x + 13)} ${n(y - 12)} L${n(x + 11)} ${n(y - 9)} Q${n(x)} ${n(y - 13)} ${n(x - 11)} ${n(y - 9)} Z`, { fill: C.red, sw: 1.2, sh: false });
  if (ringing) s += PL(`M${n(x - 18)} ${n(y - 20)} q-4 6 0 12 M${n(x + 18)} ${n(y - 20)} q4 6 0 12 M${n(x - 23)} ${n(y - 23)} q-6 9 0 18 M${n(x + 23)} ${n(y - 23)} q6 9 0 18`, { stroke: '#8E877C', sw: 1.6 });
  return s;
}
export function bills(x, y) {
  return R(x - 12, y - 4, 20, 4, { fill: C.paper, sw: 1, sh: false }) + R(x - 8, y - 8, 20, 4, { fill: '#F0E4E4', sw: 1, sh: false }) + R(x - 14, y - 12, 20, 4, { fill: C.paper, sw: 1, sh: false });
}
export function torch(x, y, ang = 0, o = {}) {
  const { beam = false, len = 70 } = o;
  let s = '';
  if (beam) s += `<path d="M6 -3 L${n(len)} -${n(len * .32)} L${n(len)} ${n(len * .32)} L6 3 Z" fill="rgba(246,215,122,0.5)"/>`;
  s += R(-8, -3.5, 14, 7, { fill: '#5C6E8C', sw: 1.1, sh: false, rx: 1 }) + R(5, -5, 4, 10, { fill: C.glow, sw: 1.1, sh: false });
  return G(s, `translate(${n(x)} ${n(y)}) rotate(${n(ang)})`);
}
export function car(x, y, o = {}) {
  const { glovebox = false } = o;
  let s = P(`M${n(x - 60)} ${n(y)} L${n(x - 60)} ${n(y - 22)} L${n(x - 38)} ${n(y - 24)} L${n(x - 26)} ${n(y - 46)} L${n(x + 24)} ${n(y - 46)} L${n(x + 40)} ${n(y - 24)} L${n(x + 60)} ${n(y - 20)} L${n(x + 60)} ${n(y)} Z`, { fill: '#7FA0C4', sw: 1.6 });
  s += P(`M${n(x - 22)} ${n(y - 26)} L${n(x - 16)} ${n(y - 41)} L${n(x - 2)} ${n(y - 41)} L${n(x - 2)} ${n(y - 26)} Z`, { fill: '#DCEBF2', sw: 1.2, sh: false });
  s += P(`M${n(x + 4)} ${n(y - 26)} L${n(x + 4)} ${n(y - 41)} L${n(x + 20)} ${n(y - 41)} L${n(x + 32)} ${n(y - 26)} Z`, { fill: '#DCEBF2', sw: 1.2, sh: false });
  s += O(x - 34, y, 11, { fill: '#3A3A3A', sh: false }) + O(x + 34, y, 11, { fill: '#3A3A3A', sh: false }) + O(x - 34, y, 4, { fill: '#BBB', sh: false, sw: 1 }) + O(x + 34, y, 4, { fill: '#BBB', sh: false, sw: 1 });
  if (glovebox) s += P(`M${n(x + 34)} ${n(y - 20)} L${n(x + 50)} ${n(y - 20)} L${n(x + 54)} ${n(y - 10)} L${n(x + 38)} ${n(y - 10)} Z`, { fill: '#5A7898', sw: 1.2, sh: false });
  return s;
}
export function swingFrame(x, base, top) {
  return L(x - 40, base, x - 26, top, { sw: 3, stroke: C.wood }) + L(x + 40, base, x + 26, top, { sw: 3, stroke: C.wood }) + L(x - 30, top, x + 30, top, { sw: 3.5, stroke: C.wood }) +
    L(x - 40, base, x - 26, top, { sw: 1 }) + L(x + 40, base, x + 26, top, { sw: 1 });
}
export function bench(x, base, w = 60) {
  return R(x - w / 2, base - 18, w, 5, { fill: C.wood, sw: 1.3 }) + R(x - w / 2, base - 32, w, 5, { fill: C.wood, sw: 1.3, sh: false }) +
    L(x - w / 2 + 6, base - 13, x - w / 2 + 6, base, { sw: 2.4 }) + L(x + w / 2 - 6, base - 13, x + w / 2 - 6, base, { sw: 2.4 }) + L(x - w / 2 + 6, base - 27, x - w / 2 + 6, base - 18, { sw: 2 }) + L(x + w / 2 - 6, base - 27, x + w / 2 - 6, base - 18, { sw: 2 });
}
export function drawers(x, base, o = {}) {
  const { open = -1, w = 46, h = 58 } = o;
  let s = R(x - w / 2, base - h, w, h, { fill: '#C79A6A', sw: 1.5 });
  for (let i = 0; i < 3; i++) {
    const y = base - h + 5 + i * (h - 8) / 3, dh = (h - 8) / 3 - 3;
    if (i === open) {
      s += R(x - w / 2 + 3, y, w - 6, dh, { fill: '#4A3B30', sw: 1, sh: false });
      s += P(`M${n(x - w / 2 - 6)} ${n(y + 4)} L${n(x + w / 2 + 6)} ${n(y + 4)} L${n(x + w / 2 + 2)} ${n(y + dh + 6)} L${n(x - w / 2 - 2)} ${n(y + dh + 6)} Z`, { fill: '#D9B184', sw: 1.2 });
    } else s += R(x - w / 2 + 3, y, w - 6, dh, { fill: '#D9B184', sw: 1, sh: false }) + O(x, y + dh / 2, 1.8, { fill: C.ink, sh: false, sw: .5 });
  }
  return s;
}
export function telephone(x, y, o = {}) {
  const { ringing = false, lifted = false } = o;
  let s = P(`M${n(x - 18)} ${n(y)} L${n(x - 13)} ${n(y - 16)} L${n(x + 13)} ${n(y - 16)} L${n(x + 18)} ${n(y)} Z`, { fill: '#5B8C6F', sw: 1.4 });
  s += O(x, y - 8, 5, { fill: C.paper, sh: false, sw: 1 });
  if (!lifted) s += P(`M${n(x - 20)} ${n(y - 18)} Q${n(x)} ${n(y - 26)} ${n(x + 20)} ${n(y - 18)} L${n(x + 17)} ${n(y - 14)} Q${n(x)} ${n(y - 20)} ${n(x - 17)} ${n(y - 14)} Z`, { fill: '#5B8C6F', sw: 1.3, sh: false });
  if (ringing) s += PL(`M${n(x - 26)} ${n(y - 24)} q-4 6 0 12 M${n(x + 26)} ${n(y - 24)} q4 6 0 12 M${n(x - 32)} ${n(y - 28)} q-6 9 0 18 M${n(x + 32)} ${n(y - 28)} q6 9 0 18`, { stroke: '#8E877C', sw: 1.6 });
  return s;
}
export function armchair(x, base, o = {}) {
  const { fill = '#9C5B4A' } = o;
  return R(x - 34, base - 66, 68, 44, { fill, rx: 10 }) + R(x - 40, base - 34, 80, 24, { fill, rx: 6 }) + R(x - 44, base - 46, 14, 36, { fill, rx: 6, sh: false }) + R(x + 30, base - 46, 14, 36, { fill, rx: 6, sh: false }) +
    L(x - 34, base - 10, x - 34, base, { sw: 3 }) + L(x + 34, base - 10, x + 34, base, { sw: 3 });
}
export function tapeRoll(x, y, r = 9, o = {}) {
  const { thin = false } = o;
  const inner = thin ? r * .78 : r * .45;
  return O(x, y, r, { fill: '#E9D9A6', sw: 1.4 }) + O(x, y, inner, { fill: C.paper, sh: false, sw: 1.2 });
}
export function tapeStrip(x, y, ang = 0, len = 18) {
  return G(`<rect x="${n(-len / 2)}" y="-3" width="${n(len)}" height="6" fill="rgba(235,220,160,0.85)" stroke="${C.ink}" stroke-width="0.8"/>`, `translate(${n(x)} ${n(y)}) rotate(${n(ang)})`);
}
export function looseSheet(x, y, ang = 0, w = 24, h = 30) {
  return G(R(-w / 2, -h / 2, w, h, { fill: C.paper, sw: 1.2 }) + L(-w / 2 + 4, -h / 2 + 8, w / 2 - 4, -h / 2 + 8, { sw: .9, stroke: C.pencil }) + L(-w / 2 + 4, -h / 2 + 14, w / 2 - 6, -h / 2 + 14, { sw: .9, stroke: C.pencil }), `translate(${n(x)} ${n(y)}) rotate(${n(ang)})`);
}
export function littleBox(x, y, o = {}) {
  const { open = false, glow = false } = o;
  let s = '';
  if (glow) s += `<circle cx="${n(x)}" cy="${n(y - 12)}" r="20" fill="rgba(246,215,122,0.45)"/>`;
  s += R(x - 11, y - 12, 22, 12, { fill: '#D7B98A', sw: 1.3 });
  if (open) s += P(`M${n(x - 11)} ${n(y - 12)} L${n(x - 14)} ${n(y - 26)} L${n(x + 8)} ${n(y - 26)} L${n(x + 11)} ${n(y - 12)} Z`, { fill: '#E3C99C', sw: 1.3, sh: false }) + R(x - 4, y - 18, 8, 9, { fill: C.paper, sw: 1, sh: false });
  else s += R(x - 12, y - 16, 24, 5, { fill: '#E3C99C', sw: 1.3, sh: false });
  return s;
}
export function coatHook(x, y, o = {}) {
  return L(x, y - 6, x, y, { sw: 2 }) + P(`M${n(x)} ${n(y)} L${n(x - 14)} ${n(y + 8)} L${n(x - 18)} ${n(y + 46)} L${n(x + 18)} ${n(y + 46)} L${n(x + 14)} ${n(y + 8)} Z`, { fill: C.yellow, sw: 1.4 }) + L(x, y + 10, x, y + 44, { sw: 1 });
}
export function glassesShape(x, y, s = 1) {
  return G(`<circle cx="-5" cy="0" r="4" fill="none" stroke="${C.ink}" stroke-width="1.2"/><circle cx="5" cy="0" r="4" fill="none" stroke="${C.ink}" stroke-width="1.2"/><line x1="-1" y1="0" x2="1" y2="0" stroke="${C.ink}" stroke-width="1.2"/>`, `translate(${n(x)} ${n(y)}) scale(${n(s)})`);
}
export function creak(x, y) { return PL(`M${n(x)} ${n(y)} l3 -3 l3 3 l3 -3 l3 3`, { stroke: '#8E877C', sw: 1.6 }); }
export function zzz(x, y, s = 1) {
  return G(PL('M0 0 h7 l-7 8 h7', { sw: 1.6, stroke: '#8E877C' }) + PL('M10 -10 h5 l-5 6 h5', { sw: 1.4, stroke: '#8E877C' }), `translate(${n(x)} ${n(y)}) scale(${n(s)})`);
}
export function burst(x, y, r = 14, color = C.red) {
  let s = '';
  for (let i = 0; i < 8; i++) { const a = rad(i * 45 + 10); s += L(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, x + Math.cos(a) * r, y + Math.sin(a) * r, { stroke: color, sw: 2 }); }
  return s;
}
export function heartLines(x, y) { return motion(x, y, 8, -90, 3, 6); }
// someone lying in bed: pillow at the left end; returns svg
export function lying(x, y, len, body, o = {}) {
  const { hair = 'short', hairColor = C.hair, eyes = 'closed', mouth = 'smile', blanket = '#C9D7E3', glasses = false, sit = 0 } = o;
  const r = 11;
  let s = E(x + 4, y - 4, 16, 7, { fill: C.paper, sw: 1.3 });
  const hx = x + 6, hy = y - 12 - sit;
  s += O(hx, hy, r, { sh: false, fill: C.skin });
  s += hairShape(hx, hy, r, hair, hairColor);
  s += face(hx, hy, r, eyes, mouth);
  if (glasses) s += `<circle cx="${n(hx - r * .36)}" cy="${n(hy)}" r="${n(r * .24)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/><circle cx="${n(hx + r * .36)}" cy="${n(hy)}" r="${n(r * .24)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
  s += P(`M${n(x + 12)} ${n(y + 6)} Q${n(x + 14)} ${n(y - 10 - sit * .6)} ${n(x + 30)} ${n(y - 10 - sit * .5)} L${n(x + len - 8)} ${n(y - 8)} Q${n(x + len)} ${n(y - 6)} ${n(x + len)} ${n(y + 6)} Z`, { fill: blanket, sw: 1.4 });
  return s;
}
// palm-up hand
export function palm(x, y, s = 1) {
  return G(`<path d="M-7 0 Q-7 6 0 6 Q7 6 7 0 Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="1.2"/><line x1="-7" y1="0" x2="7" y2="0" stroke="${C.ink}" stroke-width="1.2"/>`, `translate(${n(x)} ${n(y)}) scale(${n(s)})`);
}
// a word-tile drawn as a shape (no text) for little hints
export function speaker(x, y) {
  return P(`M${n(x - 10)} ${n(y - 4)} L${n(x - 4)} ${n(y - 4)} L${n(x + 3)} ${n(y - 10)} L${n(x + 3)} ${n(y + 10)} L${n(x - 4)} ${n(y + 4)} L${n(x - 10)} ${n(y + 4)} Z`, { fill: C.ink, sw: 1, sh: false }) +
    PL(`M${n(x + 8)} ${n(y - 5)} q4 5 0 10 M${n(x + 13)} ${n(y - 9)} q7 9 0 18`, { stroke: C.ink, sw: 1.6 });
}


// ---------- for the game ----------

// Wrap art in a die-cut card: a margin of paper around the drawing and a thin
// darker edge, like a shape cut out of printed card. box = [x, y, w, h] in art units.
// edgeW: how far the darker cut edge shows beyond the paper (art units).
export function cutout(inner, box, o = {}) {
  const { margin = 3.2, edgeW = 0.7, paper = '#FFFBF1', edge = '#B5A184', back = false, backColor = '#DCCFB8', px = 512 } = o;
  const m = margin + edgeW + 1.5;
  const vb = [box[0] - m, box[1] - m, box[2] + 2 * m, box[3] + 2 * m];
  const ratio = vb[3] / vb[2];
  const pw = Math.round(px), ph = Math.round(px * ratio);
  const f = back
    ? `<feMorphology in="SourceAlpha" operator="dilate" radius="${n(margin + edgeW)}" result="d"/><feFlood flood-color="${backColor}"/><feComposite in2="d" operator="in"/>`
    : margin > 0
      ? `<feMorphology in="SourceAlpha" operator="dilate" radius="${n(margin + edgeW)}" result="d2"/><feFlood flood-color="${edge}"/><feComposite in2="d2" operator="in" result="e"/>` +
        `<feMorphology in="SourceAlpha" operator="dilate" radius="${n(margin)}" result="d"/><feFlood flood-color="${paper}"/><feComposite in2="d" operator="in" result="p"/>` +
        `<feMerge><feMergeNode in="e"/><feMergeNode in="p"/><feMergeNode in="SourceGraphic"/></feMerge>`
      : `<feMerge><feMergeNode in="SourceGraphic"/></feMerge>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(n).join(' ')}" width="${pw}" height="${ph}">` +
    `<defs><filter id="f" filterUnits="userSpaceOnUse" x="${n(vb[0])}" y="${n(vb[1])}" width="${n(vb[2])}" height="${n(vb[3])}" color-interpolation-filters="sRGB">${f}</filter></defs>` +
    `<g filter="url(#f)">${inner}</g></svg>`;
  return { svg, vb, pw, ph };
}

// Text inside art (labels on signs, magnets, the little book).
export function text(t, x, y, o = {}) {
  const { size = 12, fill = C.ink, weight = 700, family = 'Nunito Sans', anchor = 'middle', style = 'normal', ls = 0 } = o;
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${n(size)}" font-weight="${weight}" font-style="${style}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}" dominant-baseline="middle">${esc(t)}</text>`;
}
