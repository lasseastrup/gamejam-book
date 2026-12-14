// Shared bits for the chapters: figures, punctuation, labelled cards, act
// cards and a few common moves.
import * as K from '../art/kit.js';
import { ease, lerp, clamp } from '../stage.js';
export { K, ease, lerp, clamp };
export const C = K.C;

// A person standing on y = 0, sized to fit. Extra art can be layered with `add`.
export function figure(o = {}, add = '') {
  const h = o.h || 120;
  const p = K.person(Object.assign({ x: 0, y: 0, h }, o));
  const xs = [p.handL[0], p.handR[0], -h * 0.24, h * 0.24];
  const ys = [p.handL[1], p.handR[1], p.top - h * 0.06];
  const minX = Math.min(...xs) - 9, maxX = Math.max(...xs) + 9, minY = Math.min(...ys) - 9;
  return { inner: p.s + add, box: [minX, minY, maxX - minX, -minY + 3], p };
}

// Big paper punctuation, standing on y = 0. About 110 units tall.
export function markArt(ch, o = {}) {
  const fill = o.fill || C.red, sw = 22, iw = 13;
  const stroke = (d) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${iw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${C.ink}" stroke-width="4.5"/>`;
  let inner = '', box = [-40, -118, 80, 120];
  if (ch === '!') inner = stroke('M0 -104 L0 -44') + dot(0, -14);
  else if (ch === '?') inner = stroke('M-24 -80 Q-24 -106 0 -106 Q26 -106 26 -82 Q26 -64 6 -56 Q0 -53 0 -40') + dot(0, -14);
  else if (ch === '.') { inner = dot(0, -16, 16); box = [-30, -42, 60, 44]; }
  else if (ch === ',') { inner = dot(0, -30, 16) + stroke('M10 -26 Q12 -4 -6 8'); box = [-30, -56, 60, 76]; }
  else if (ch === '…') { inner = dot(-36, -16, 13) + dot(0, -16, 13) + dot(36, -16, 13); box = [-60, -40, 120, 42]; }
  return { inner, box };
}

// A plain card with words on it (drawn with the web fonts at render time).
export function tag(text, o = {}) {
  const { w = 90, h = 34, fill = C.paper, color = C.ink, size = 20, weight = 800, family = '"Nunito Sans"', style = 'normal', rx = 6, rot = 0, extra = '' } = o;
  return {
    inner: K.R(-w / 2, -h, w, h, { fill, rx }) + extra,
    box: [-w / 2, -h, w, h],
    labels: [{ t: text, x: 0, y: -h / 2 + 1, size, weight, family, style, color, rot }],
  };
}

// Fridge-magnet letters spelling a word.
export function magnets(word, o = {}) {
  const cols = o.colors || [C.red, C.yellow, C.blue, '#6FA36B', C.kid];
  const s = 26, gap = 4;
  const w = word.length * (s + gap) - gap;
  let inner = '';
  const labels = [];
  [...word].forEach((ch, i) => {
    const x = -w / 2 + i * (s + gap);
    inner += K.R(x, -s - 2, s, s, { fill: cols[i % cols.length], rx: 5, sw: 1.4 });
    labels.push({ t: ch, x: x + s / 2, y: -s / 2 - 1, size: 20, weight: 800, color: '#FFFDF6' });
  });
  return { inner, box: [-w / 2 - 2, -s - 4, w + 4, s + 6], labels };
}

// Glowing window grid for the city in Act III.
export function cityArt(lit = 0) {
  let inner = K.R(-110, -90, 220, 90, { fill: '#2A3150', rx: 3 });
  const bs = [[-104, 20, 56], [-80, 18, 74], [-58, 24, 48], [-30, 16, 80], [-10, 26, 60], [20, 18, 70], [42, 24, 52], [70, 18, 78], [90, 14, 58]];
  let k = 0;
  bs.forEach(([x, w, h]) => {
    inner += K.R(x, -h, w, h, { fill: '#1D2240', sw: 1 });
    for (let y = -h + 6; y < -6; y += 10) for (let xx = x + 4; xx < x + w - 4; xx += 7) {
      const on = k++ < lit && (k * 7) % 5 !== 0;
      inner += `<rect x="${xx}" y="${y}" width="3.5" height="5" fill="${on ? C.glow : '#3B4268'}"/>`;
    }
  });
  return { inner, box: [-112, -92, 224, 94] };
}

// An act card: a plain page, the punctuation popping up out of the fold, and the
// act's name floating above the book.
export function actTitle(d, num, sub) {
  return d.lines.title([`ACT ${num}`, sub.join(' ')]);
}
export async function actCard(d, o) {
  const { num, ch, sub, voice, mood, age, extra } = o;
  await d.spread({ mood, age, cues: [], scene: o.scene });
  actTitle(d, num, sub);
  const m = await d.add(Object.assign({ id: 'actmark', art: () => markArt(ch), h: 0.62, x: 0.42, z: 0.05, hidden: true }, o.markOpts || {}));
  await d.wait(0.3);
  await d.rise(m, { dur: 1.0 });
  if (extra) await extra(m);
  if (voice) await d.bark(voice, m, { cls: 'shout' });
  return m;
}

// Throw a kid up into the air (lift), and catch them.
export async function toss(d, kid, { height = 0.55, up = 0.9, hang = 0.25, down = 0.7, spin = 0 } = {}) {
  d.sfx.whoosh(true);
  await d.stage.animate(up, t => { kid.lift = height * t; kid.spin = spin * t; }, ease.out);
  await d.wait(hang);
  d.sfx.whoosh(false);
  await d.stage.animate(down, t => { kid.lift = height * (1 - t); kid.spin = spin * (1 - t); }, ease.in);
  d.sfx.thump();
  kid.poke();
}

// Slide a piece along the page (in its own plane) to an offset.
export function slideTo(d, p, dx, dy = 0, dur = 0.6, e = ease.inOut) {
  const x0 = p.slide[0], y0 = p.slide[1];
  return d.stage.animate(dur, t => { p.slide = [lerp(x0, dx, t), lerp(y0, dy, t)]; }, e);
}
// Move a whole piece across the page.
export function moveTo(d, p, x, z, dur = 0.8, e = ease.inOut) {
  const x0 = p.root.position.x, z0 = p.root.position.z;
  return d.stage.animate(dur, t => { p.root.position.x = lerp(x0, x, t); p.root.position.z = lerp(z0, z, t); }, e);
}
export function tiltTo(d, p, a, dur = 0.5, e = ease.back) {
  const a0 = p.tilt;
  return d.stage.animate(dur, t => { p.tilt = lerp(a0, a, t); }, e);
}
export function spinTo(d, p, a, dur = 0.5, e = ease.inOut) {
  const a0 = p.spin;
  return d.stage.animate(dur, t => { p.spin = lerp(a0, a, t); }, e);
}
// Flip a card round on its post (like a sign turning) and redraw it at the halfway point.
export async function flipCard(d, p, state, dur = 0.5) {
  d.sfx.tick();
  const r = p.root.rotation, y0 = r.y;
  await d.stage.animate(dur / 2, t => { r.y = y0 + Math.PI / 2 * t; }, ease.in);
  await p.draw(state);
  await d.stage.animate(dur / 2, t => { r.y = y0 + Math.PI / 2 * (1 - t); }, ease.out);
  r.y = y0;
}
// Run things one after another, even when they are started at the same time.
export function queue() { let p = Promise.resolve(); return fn => (p = p.then(fn, fn)); }
// Change the light (and remember it, so the next spread starts from here).
export function mood(d, name, dur = 2.5) { d.mood = name; return d.stage.setMood(name, dur); }
// Shrink a piece away to nothing (out of the story).
export async function shrink(d, p, dur = 0.5) {
  await d.stage.animate(dur, t => { p.body.scale.setScalar(Math.max(0.001, 1 - t)); }, ease.in);
  p.setVisible(false);
  p.body.scale.setScalar(1);
}
// Hop a piece (a little jump in place).
export function hop(d, p, h = 0.06, dur = 0.45) {
  return d.stage.animate(dur, t => { p.lift = Math.sin(Math.PI * t) * h; }, ease.linear);
}
// Say it like you mean it: tap the one who's saying it, once for each word.
// The words float above the book in small letters, and each tap turns the next
// one into capitals, and the speaker grows a little. ch: d.lines.charge(...).
export async function tapToShout(d, piece, ch, targets = piece) {
  const n = ch.row.words.length, k0 = piece.body.scale.x;
  for (let i = 1; i <= n; i++) {
    await d.click(targets);
    ch.set(i);
    d.sfx.tick();
    piece.poke();
    const from = piece.body.scale.x, to = k0 * (1 + 0.06 * i);
    d.stage.animate(0.25, t => piece.body.scale.setScalar(lerp(from, to, t)), ease.back);
  }
  await d.wait(0.3);
  const s0 = piece.body.scale.x;
  d.stage.animate(0.4, t => piece.body.scale.setScalar(lerp(s0, k0, t)), ease.back);
}
// A word (or a mark) lifts off a piece and floats up into the words above the book.
export function flyUp(d, piece, row, text, { at = 'end', cls = '', art } = {}) {
  return d.lines.fly(row, text, d.screenOf(piece, art), { at, cls });
}
