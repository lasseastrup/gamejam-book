// The cover and Act I — !  (Peekaboo, The Top of the World, The Fox on Page Four)
//
// Every spread is paper-engineered the way a real movable book is. Whatever
// stands up stands up because the pages open; after that nothing moves unless
// the reader moves it, and paper does what paper does (a flap falls back, a
// tab on an elastic springs home). Each spread is also a different shot:
// Peekaboo is a close-up (mum's face fills the page: fold her arms down), The Top
// of the World is the whole kitchen (the tab that throws you up, and a fridge
// door and a cuckoo clock's chain to play with), and The Fox on Page Four is a
// two-shot at bedtime (a wheel that turns the little book's pages, a strip that
// slides the fox home, a tab that sits you up in bed, the lamp's cord).
import { K, C, figure, markArt, actTitle, lerp, clamp } from './lib.js';
import { nurserySprite, nurseryPoint, NURSERY, windowFallback } from '../art/peekaboo.js';
import { tabArt } from '../movables.js';
import { PW, PD } from '../book.js';

const YOU = C.blue;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

// A line a toy says when it's played with: never over someone else, never twice at once.
function toyVoice(d) {
  let busy = false;
  return async (id, piece, o = {}) => {
    if (busy || d.narrating || d.speaking) return;
    busy = true;
    try { await d.bark(id, piece, Object.assign({ ambient: true }, o)); } finally { busy = false; }
  };
}

// ------------------------------------------------------------------ the cover
export const cover = {
  id: 'cover', title: 'The cover', kind: 'act',
  async run(d) {
    d.sfx.room(true);
    d.sfx.ambient(true, { level: 0.022 });
    await d.wait(1.2);
    await d.say('cover.1');
    await d.wait(0.9);
    await d.say('cover.2');
    await d.wait(0.7);
    await d.say('cover.3', { keep: true });
  },
};

// ------------------------------------------------------------------ Act I card
// The ribbon mark is its own printed cut-out. The vector remains available
// for diagnostic builds; it is not the shape or registration of the artwork.
function firstLightMark() {
  const debug = markArt('!');
  const width = 39.4;
  return {
    inner: `<g transform="scale(${width / 80} 1)">${debug.inner}</g>`,
    box: [-width / 2, -118, width, 120],
    painting: 'first-light/ribbon-mark.webp',
    cut: { margin: 1.2, edgeW: 0.28 },
  };
}
// The mark is a V-fold glued across the gutter, so it stands up as the cover
// opens; a tab at the foot of the page makes it jump, and you shout.
export const act1 = {
  id: 'act1', title: 'Act I — !', kind: 'act',
  async run(d) {
    await d.spread({ mood: 'morning', age: 0, scene: 'card-first-light', preload: ['act1.card'], onTurn: () => actTitle(d, 'I', ['a demand.', 'a delight.']) });
    const mark = await d.add({ id: 'actmark', art: firstLightMark, h: 0.63, mount: 'vfold', z: -0.145, click: false, strip: { len: 0.15, w: 0.035, top: 0.89 } });
    const shout = toyVoice(d);
    let ready = false;
    const tab = await d.tab({
      id: 'tab', edge: 'bottom', x: 0.17, icon: 'up', spring: true, travel: 0.09,
      onMove: s => { mark.lift = smooth(s) * 0.15; },
      on: kind => { if (kind === 'pulled' && ready) shout('act1.card', mark, { cls: 'shout' }); },
    });
    await d.pull(tab, { now: true });
    await d.bark('act1.card', mark, { cls: 'shout' });
    ready = true;
  },
};

// ------------------------------------------------------------------ Page 1 · Peekaboo
// Mum, close up: a portrait bust, her face big as weather. Her forearms and
// hands are a flap hinged at her elbows, with an elastic behind it: fold them
// down and there she is; let go and they come back up over her face.
const MUM = { h: 0.68, box: [-108, -192, 216, 195] };
const HANDS = { elbow: -8.6, box: [-88, -152, 176, 154] };
function mumBustArt() {
  const r = 48, hy = -128, hair = '#6B4A34', skin = C.skin;
  let s = '';
  s += K.P('M-64 -28 Q-84 -100 -62 -152 Q-40 -188 0 -188 Q40 -188 62 -152 Q84 -100 64 -28 Z', { fill: hair, sw: 1.5 });
  s += K.P('M-104 0 L-100 -36 Q-94 -68 -54 -76 L54 -76 Q94 -68 100 -36 L104 0 Z', { fill: C.mum, sw: 1.6 });
  s += '<path d="M30 -74 L54 -74 Q92 -66 98 -36 L102 -2 L58 -2 Z" fill="#2A1A10" opacity="0.12"/>';
  // her upper arms, down her sides to the elbows (where her forearms fold)
  for (const sx of [-1, 1]) {
    s += K.P(`M${sx * 66} -73 Q${sx * 95} -70 ${sx * 101} -42 L${sx * 91} -14 L${sx * 49} -14 Q${sx * 55} -48 ${sx * 66} -73 Z`, { fill: C.mum, sw: 1.5 });
    s += `<path d="M${sx * 51} -16 Q${sx * 57} -48 ${sx * 67} -71 L${sx * 74} -70 Q${sx * 63} -46 ${sx * 58} -16 Z" fill="#2A1A10" opacity="0.13"/>`;
  }
  s += K.P('M-22 -76 Q0 -44 22 -76 Z', { fill: skin, sw: 1.3 });
  s += K.R(-13, -95, 26, 22, { fill: skin, sw: 1.3 });
  s += K.O(0, hy, r, { fill: skin, sw: 1.6 });
  s += K.P('M-51 -118 Q-56 -178 0 -180 Q56 -178 51 -118 Q42 -154 8 -158 Q-30 -154 -51 -118 Z', { fill: hair, sw: 1.3 });
  s += K.face(0, hy, r, 'happy', 'grin');
  return { inner: s, box: MUM.box };
}
// her two hands over her eyes, the forearms slanting out to the elbows, so her
// chin, her neck and her collar show between them. On the back of the card:
// the same hands from the other side, her palms, which face up at you when
// she folds her arms down.
function handsArt() {
  const skin = C.skin, cuff = '#F6EBDD';
  const hand = (cx, sx, fill, extra) => {
    let h = '';
    for (let i = 0; i < 4; i++) {
      const fx = cx + (i - 1.5) * 10.5, len = [24, 33, 35, 28][sx < 0 ? 3 - i : i];
      h += K.R(fx - 5.2, -110 - len, 10.4, len + 8, { fill, rx: 5.2, sw: 1.4 });
      if (extra) h += K.PL(`M${fx - 3} ${-112 - len * 0.45} L${fx + 3} ${-112 - len * 0.45} M${fx - 3} ${-106} L${fx + 3} ${-106}`, { sw: 0.9, stroke: '#D9A487' });
    }
    h += K.P(`M${cx - 22} -64 Q${cx - 26} -98 ${cx - 21} -112 L${cx + 21} -112 Q${cx + 26} -98 ${cx + 22} -64 Q${cx} -58 ${cx - 22} -64 Z`, { fill, sw: 1.5 });
    h += K.P(`M${cx - sx * 16} -78 Q${cx - sx * 34} -92 ${cx - sx * 31} -106 Q${cx - sx * 25} -111 ${cx - sx * 19} -97 Z`, { fill, sw: 1.4 });
    return h;
  };
  let s = '', back = '';
  for (const sx of [-1, 1]) {
    const arm = `M${sx * 8} -66 L${sx * 46} -66 L${sx * 84} 0 L${sx * 46} 0 Z`, cuffs = `M${sx * 9} -66 L${sx * 46} -66 L${sx * 51} -57 L${sx * 13} -57 Z`;
    const cx = sx * 27;
    s += K.P(arm, { fill: C.mum, sw: 1.5 });
    s += `<path d="M${sx * 46} -66 L${sx * 84} 0 L${sx * 70} 0 L${sx * 38} -60 Z" fill="#2A1A10" opacity="0.10"/>`;
    s += K.P(cuffs, { fill: cuff, sw: 1.3 });
    s += hand(cx, sx, skin, false);
    s += `<ellipse cx="${cx}" cy="-66" rx="18" ry="4" fill="${C.cheek}" opacity="0.25"/>`;
    // the back: the insides of her sleeves, and her palms with their creases
    back += K.P(arm, { fill: '#A95C44', sw: 1.5 });
    back += K.P(cuffs, { fill: cuff, sw: 1.3 });
    back += hand(cx, sx, '#F6D9C2', true);
    back += K.PL(`M${cx - 15} -96 Q${cx - 2} -86 ${cx + 15} -93 M${cx - 13} -84 Q${cx - 4} -74 ${cx + 9} -72 M${cx + 4} -108 Q${cx + 1} -88 ${cx - 6} -70`, { sw: 1.1, stroke: '#D9A487' });
    back += `<ellipse cx="${cx}" cy="-80" rx="13" ry="9" fill="${C.cheek}" opacity="0.18"/>`;
  }
  return { inner: s, box: HANDS.box, back };
}
export function mumArt(s) {
  // mum standing, for later pages (hands over her face when s.hide)
  const boo = !s.hide;
  const f = figure({ body: C.mum, hair: 'long', hairColor: '#6B4A34', arms: boo ? [150, 150] : [200, 200], armLen: boo ? 1 : 0.52, mouth: boo ? 'grin' : 'smile', eyes: boo ? 'happy' : 'open' });
  let hands = '';
  if (!boo) {
    for (const sx of [-1, 1]) {
      const x = sx * 6.5, y = -107;
      hands += K.E(x, y, 9, 10.5, { fill: '#F3D9C0', sw: 1.3 });
      for (let i = -1; i <= 1; i++) hands += K.L(x + i * 3.6, y - 12, x + i * 3.6, y - 5, { sw: 3.4, stroke: C.ink }) + K.L(x + i * 3.6, y - 12, x + i * 3.6, y - 5, { sw: 2, stroke: '#F3D9C0' });
    }
  }
  return { inner: f.inner + hands, box: [-50, -150, 100, 153] };
}
function babyArt(s) {
  const f = figure({ kind: 'child', body: '#E8C547', hair: 'short', legs: 'sit', arms: s.laugh ? [150, 150] : [40, 40], eyes: s.laugh ? 'happy' : 'open', mouth: s.laugh ? 'grin' : 'o', h: 100 });
  return { inner: f.inner, box: f.box };
}
// The crib, side on: the cat is asleep at its foot, behind the bars, under a blanket.
const CRIB = { h: 0.3, box: [-112, -108, 224, 110] };
function cribArt() {
  const wood = '#E8C193', dark = '#BE8E5F';
  let s = K.R(-100, -70, 200, 56, { fill: '#FBF2E2', sw: 1.4 });
  s += K.cat(66, -26, 1.15);
  for (let x = -88; x <= 88; x += 16) s += K.R(x - 3, -70, 6, 56, { fill: wood, sw: 1.1 });
  s += K.R(-102, -79, 204, 11, { fill: wood, rx: 4, sw: 1.5 });
  s += K.R(-102, -18, 204, 12, { fill: wood, rx: 3, sw: 1.5 });
  for (const x of [-110, 98]) s += K.R(x, -96, 12, 96, { fill: dark, rx: 4, sw: 1.5 }) + K.O(x + 6, -99, 7, { fill: dark, sw: 1.4 });
  return { inner: s, box: CRIB.box };
}
function blanketArt() {
  let s = K.P('M-42 -62 L42 -62 L44 -8 Q33 2 22 -6 Q11 2 0 -6 Q-11 2 -22 -6 Q-33 2 -44 -8 Z', { fill: '#9FC3D6', sw: 1.5 });
  for (const [x, y, c] of [[-30, -46, '#F2C46B'], [-2, -46, '#E8A19C'], [26, -46, '#F2C46B'], [-16, -24, '#E8A19C'], [12, -24, '#F2C46B'], [36, -24, '#E8A19C']]) s += `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="2" fill="${c}" opacity="0.75"/>`;
  s += K.PL('M-44 -36 L44 -36 M-44 -14 L44 -14', { sw: 1, stroke: '#7FA9C0' });
  s += K.P('M-44 -62 Q0 -70 44 -62 L44 -54 Q0 -61 -44 -54 Z', { fill: '#7FA9C0', sw: 1.2 });
  return { inner: s, box: [-46, -66, 92, 68] };
}
// The crib's mobile: a pole with an arm, a night-sky wheel hanging from it, and
// a cloud in front of the wheel that the moon goes behind.
const MOBILE = { h: 0.56, box: [-26, -254, 146, 256], hub: [112, -158] };
function mobileArt() {
  const wood = '#DDB78C', [hx] = MOBILE.hub;
  let s = K.R(-22, -10, 44, 10, { fill: wood, rx: 3, sw: 1.4 });
  s += K.R(-5, -236, 10, 228, { fill: wood, rx: 3, sw: 1.4 });
  const arm = `M0 -232 Q60 -252 ${hx} -224`;
  s += K.PL(arm, { sw: 8.5, stroke: C.ink }) + K.PL(arm, { sw: 5.5, stroke: wood });
  s += K.L(hx, -222, hx, MOBILE.hub[1] - 50, { sw: 1.4 });
  s += K.O(0, -236, 7, { fill: wood, sw: 1.4 });
  return { inner: s, box: MOBILE.box };
}
function nightSkyArt() {
  let s = '<defs><radialGradient id="ns" cx="0.5" cy="0.42" r="0.62"><stop offset="0" stop-color="#53639A"/><stop offset="1" stop-color="#2A3460"/></radialGradient></defs>';
  s += `<circle cx="0" cy="0" r="50" fill="url(#ns)" stroke="${C.ink}" stroke-width="1.6"/>`;
  s += `<circle cx="0" cy="0" r="44" fill="none" stroke="#F6D77A" stroke-width="1" stroke-dasharray="2 5" opacity="0.7"/>`;
  s += K.moonShape(4, -31, 13);
  for (const [x, y, r] of [[-28, 12, 5], [24, 20, 4], [-6, 33, 3.5], [33, -4, 3], [-35, -14, 3.5], [10, 4, 2.6]]) s += K.star(x, y, r);
  s += `<circle cx="0" cy="0" r="4" fill="#C9A35A" stroke="${C.ink}" stroke-width="1"/>`;
  return { inner: s, box: [-52, -52, 104, 104] };
}
const cloudArt = () => ({ inner: K.cloud(0, 0, 1.15), box: [-44, -42, 88, 56] });

export const page1 = {
  id: 'p1', title: '1 · Peekaboo', kind: 'page',
  async run(d) {
    await d.spread({
      scene: 'peekaboo-nursery', shot: { pos: [0.02, 1.47, 3.13], look: [0, 0.29, -0.07] },
      mood: 'morning', age: 0, cues: ['p1.intro', 'p1.find', 'p1.more', 'p1.back', 'p1.end'],
      preload: ['p1.boo', 'p1.boo2', 'p1.moon'],
    });
    await d.add({
      id: 'nursery-window', art: nurserySprite('window', windowFallback),
      h: 0.69, x: -0.75, z: -0.225, click: false, light: 0.4,
    });
    const mobile = await d.add({
      id: 'mobile', art: nurserySprite('mobile', mobileArt), h: 0.63, x: -0.94, z: -0.2, click: false,
      ax: nurseryPoint('mobile', NURSERY.standFoot)[0],
    });
    const hub = nurseryPoint('mobile', NURSERY.wheelHub);
    const sky = await d.wheel({
      id: 'nightsky', parent: mobile, atArt: hub, art: nurserySprite('wheel', nightSkyArt),
      h: 0.238, depth: 0.005, stops: [0, -2.05],
    });
    await d.add({
      id: 'cloud', parent: mobile, atArt: nurseryPoint('mobile', NURSERY.cloud), art: nurserySprite('cloud', cloudArt),
      h: 0.131, depth: 0.012, pivot: 'center', click: false,
    });
    const crib = await d.add({
      id: 'crib', art: nurserySprite('crib', cribArt), h: 0.36, x: -0.59, z: 0.09, click: false,
    });
    const baby = await d.add({
      id: 'baby', parent: crib, atArt: nurseryPoint('crib', NURSERY.babySeat),
      art: nurserySprite('baby', babyArt), state: { laugh: true }, h: 0.255, depth: -0.009,
      poke: (p, d) => d.sfx.laughTiny(),
    });
    const blanket = await d.flap({
      id: 'blanket', parent: crib, atArt: nurseryPoint('crib', NURSERY.quiltHook),
      art: nurserySprite('quilt', blanketArt), h: 0.205, hinge: 'top', depth: 0.013,
      tapTo: 1.75, hold: 1.4, max: 2.4,
    });
    // Mum is glued to the wall by her near edge, like a door, and creased to
    // stand turned toward the cot. As the spread shuts, the floor pushes her
    // flat against the wall before it lies down; she springs open again as the
    // page lands. The fold of her hands passes through her elbows: in the
    // closed pose the hand print overlaps her eyes.
    const wall = d.pieces.find(p => p.id === 'scenery-back-R' && p.spread === d.made);
    const mum = await d.add({
      id: 'mumbust', parent: wall, at: [0.27, 0], depth: 0.004, door: 'left', swing: 60,
      art: nurserySprite('mum', mumBustArt), h: NURSERY.mumHeight, click: false,
    });
    const hands = await d.flap({
      id: 'hands', parent: mum, atArt: nurseryPoint('mum', NURSERY.elbows),
      art: nurserySprite('hands', handsArt, 'palms'), h: NURSERY.handsHeight, hinge: 'bottom', depth: 0.012,
      spring: 46, openAt: 0.95, tapTo: 1.5, hold: 1.3, max: 1.62, onMove: a => { baby.spin = -0.32 * smooth(a / 1.1); },
    });

    // once she's been found twice it's a game: she's always found
    const toy = toyVoice(d);
    let free = false, moonOut = false;
    hands.movable.o.on = kind => {
      if (kind === 'opened') d.sfx.laughTiny();
      if (free && kind === 'opened') toy(Math.random() < 0.5 ? 'p1.boo' : 'p1.boo2', mum, { cls: 'shout' });
    };
    sky.movable.o.on = (kind, e) => { if (moonOut && kind === 'stop' && e.stop === 1) toy('p1.moon', sky); };

    await d.say('p1.intro');
    // 1. Lift the flap: BOO
    await d.lift(hands, { now: true });
    await d.bark('p1.boo', mum, { cls: 'shout' });
    await d.say('p1.find');
    // 2. More: lift it again
    await d.lift(hands);
    await d.bark('p1.boo2', mum, { cls: 'shout' });
    await d.say('p1.more');
    free = true;
    // 3. What goes away comes back: the moon from behind its cloud, the cat from under the blanket
    await d.each([
      [d.turnWheel(sky, 1, { now: true }), async () => { d.sfx.sparkle(); await d.bark('p1.moon', sky); moonOut = true; }],
      [d.lift(blanket, { now: true }), async () => { d.sfx.sparkle(); d.sfx.laughTiny(); }],
    ]);
    await d.say('p1.back');
    await d.say('p1.end');
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 2 · The Top of the World
// The whole kitchen, wide. Dad stands on a V-fold across the gutter with you
// in his hands, and a tab at the foot of the page throws you up. The fridge
// door opens and the cuckoo clock's chain brings the bird out, just for play.
export function dadArt(s) {
  const f = figure({ body: C.dad, hair: 'short', arms: [168, 168], mouth: s.groan ? 'groan' : 'smile', eyes: s.groan ? 'closed' : 'open' });
  return { inner: f.inner, box: [-44, -160, 88, 163] };
}
export function kidArt(s) {
  const f = figure({ kind: 'child', body: YOU, hair: 'short', arms: [165, 165], legs: s.up ? 'tuck' : 'stand', mouth: 'grin', eyes: s.up ? 'happy' : 'open', h: 100 });
  return { inner: f.inner, box: f.box };
}
const FRIDGE = { h: 0.5, box: [-62, -198, 124, 200] };
function fridgeArt() {
  const body = '#E9EEF0';
  let s = K.R(-60, -196, 120, 192, { fill: body, rx: 9, sw: 1.7 });
  s += K.R(-54, -190, 108, 52, { fill: '#F3F6F7', rx: 4, sw: 1.3 }) + K.R(38, -180, 6, 30, { fill: '#B7C2C8', rx: 3, sw: 1 });
  s += '<defs><radialGradient id="fl" cx="0.5" cy="0.15" r="0.9"><stop offset="0" stop-color="#FFFDF0"/><stop offset="1" stop-color="#E9EFE6"/></radialGradient></defs>';
  s += `<rect x="-54" y="-132" width="108" height="122" fill="url(#fl)" stroke="${C.ink}" stroke-width="1.3"/>`;
  for (const y of [-98, -62, -34]) s += K.R(-52, y, 104, 3.5, { fill: '#D5E0E5', sw: 0.8 });
  // milk and a cheese on the top shelf
  s += K.R(-40, -128, 16, 30, { fill: '#FFFFFF', rx: 3, sw: 1.2 }) + K.R(-40, -128, 16, 7, { fill: C.blue, rx: 2, sw: 1 });
  s += K.P('M10 -98 L34 -98 L34 -110 L10 -104 Z', { fill: C.yellow, sw: 1.2 });
  // eggs and a jelly below
  for (const x of [-38, -28, -18]) s += K.E(x, -42, 5, 7, { fill: '#F7EBD6', sw: 1 });
  s += K.P('M12 -34 L14 -52 Q24 -58 34 -52 L36 -34 Z', { fill: '#E1706A', sw: 1.2 });
  s += K.R(-50, -30, 100, 18, { fill: '#DDEBE4', rx: 3, sw: 1.1 });
  s += K.R(-50, -6, 12, 4, { fill: '#8E9AA0', sw: 0.8 }) + K.R(38, -6, 12, 4, { fill: '#8E9AA0', sw: 0.8 });
  return { inner: s, box: FRIDGE.box };
}
function fridgeDoorArt() {
  let s = K.R(-56, -126, 112, 126, { fill: '#E9EEF0', rx: 5, sw: 1.6 });
  s += K.R(40, -102, 7, 50, { fill: '#B7C2C8', rx: 3, sw: 1.1 });
  s += K.R(-42, -108, 46, 38, { fill: '#FFFDF6', sw: 1.1 }) + K.O(-30, -97, 6, { fill: C.yellow, sw: 0.8 });
  s += K.PL('M-40 -76 Q-28 -90 -16 -80 T 2 -80', { sw: 1.8, stroke: '#7FA06A' });
  s += K.O(-18, -108, 4, { fill: C.red, sw: 1 }) + K.O(-30, -40, 5, { fill: C.blue, sw: 1 }) + K.O(14, -30, 5, { fill: '#6FA36B', sw: 1 });
  return { inner: s, box: [-58, -128, 116, 130] };
}
const CLOCK = { h: 0.25, box: [-56, -150, 112, 152] };
function clockArt() {
  const wood = '#A8734A', dark = '#7A4E30';
  let s = K.R(-40, -96, 80, 92, { fill: wood, rx: 3, sw: 1.6 });
  s += K.P('M-56 -90 L0 -148 L56 -90 L47 -86 L0 -134 L-47 -86 Z', { fill: dark, sw: 1.6 });
  s += K.P('M-40 -92 L0 -134 L40 -92 Z', { fill: wood, sw: 1.2 });
  s += K.R(-8, -118, 16, 16, { fill: '#3B2C24', rx: 2, sw: 1.2 });
  s += K.O(0, -52, 23, { fill: C.paper, sw: 1.5 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += K.L(Math.sin(a) * 18, -52 - Math.cos(a) * 18, Math.sin(a) * 21, -52 - Math.cos(a) * 21, { sw: 1.2 }); }
  s += K.L(0, -52, 0, -66, { sw: 2 }) + K.L(0, -52, 9, -48, { sw: 2 }) + K.O(0, -52, 2.2, { fill: C.ink, sw: 0 });
  s += K.P('M-40 -8 Q-30 -20 -20 -8 Q-10 -20 0 -8 Q10 -20 20 -8 Q30 -20 40 -8 L40 -4 L-40 -4 Z', { fill: dark, sw: 1.1 });
  return { inner: s, box: CLOCK.box };
}
function chainArt() {
  let s = '';
  for (let y = -62; y < -20; y += 7) s += K.E(0, y, 2.4, 3.8, { fill: 'none', stroke: '#8E6A3A', sw: 1.4 });
  s += K.P('M0 -22 Q-8 -14 -7 -6 Q-5 0 0 2 Q5 0 7 -6 Q8 -14 0 -22 Z', { fill: '#8A5A34', sw: 1.3 });
  for (const y of [-14, -8, -2]) s += K.PL(`M-5 ${y} Q0 ${y + 3} 5 ${y}`, { sw: 1, stroke: '#5E3B20' });
  return { inner: s, box: [-9, -66, 18, 69] };
}
// the cuckoo: a little yellow bird on the end of its stick
function birdArt() {
  const inner = K.L(-20, 0, -4, 0, { sw: 1.6 }) + K.E(4, -2, 9, 6.5, { fill: C.yellow, sw: 1.3 }) + `<polygon points="12,-4 19,-1 12,1" fill="${C.red}"/>` + `<circle cx="6" cy="-4" r="1.2" fill="${C.ink}"/>`;
  return { inner, box: [-22, -11, 43, 17] };
}
function lampArt() {
  return { inner: K.L(0, -120, 0, 0, { sw: 2.4 }) + K.R(-14, 0, 28, 4, { fill: C.ink, sw: 1 }) + K.P('M-9 -120 L9 -120 L18 -100 L-18 -100 Z', { fill: C.yellow, sw: 1.4 }), box: [-20, -122, 40, 128] };
}
function doorArt() { return { inner: K.door(-26, -96, 52, 96, { open: false }), box: [-28, -98, 56, 100] }; }

export const page2 = {
  id: 'p2', title: '2 · The Top of the World', kind: 'page',
  async run(d) {
    const { kitchenPoint, kitchenSprite, KITCHEN } = await import('../art/top-of-the-world.js');
    await d.spread({ scene: 'kitchen', shot: KITCHEN.shot, mood: 'morning', age: 0.03, cues: ['p2.words', 'p2.up', 'p2.lying1', 'p2.lying2', 'p2.capital', 'p2.end'], preload: ['p2.kid', 'p2.kid.small', 'p2.dad.last1', 'p2.dad.last2', 'p2.dad.really', 'p2.dad.groan'] });
    const wall = d.pieces.find(p => p.id === 'scenery-back-L' && p.spread === d.made);
    // The enamel cabinet and its lower door are independent stocks. The
    // opening exposes the printed shelves instead of swapping the sprite.
    const fridge = await d.add({
      id: 'fridge', art: kitchenSprite('fridge', fridgeArt), h: KITCHEN.fridgeHeight, x: -0.94, z: -0.095, click: false,
    });
    await d.flap({
      id: 'fridgedoor', parent: fridge, atArt: kitchenPoint('fridge', KITCHEN.lowerHinge),
      art: kitchenSprite('door', fridgeDoorArt), h: KITCHEN.doorHeight, hinge: 'left', depth: 0.011,
      tapTo: 1.6, max: 1.75,   // (no further, or it hangs out past the page)
    });
    // Pulling the chain physically slides the bird out above the carved clock.
    const clock = await d.add({
      id: 'clock', parent: wall, atArt: [53, -137], art: kitchenSprite('clock', clockArt),
      h: 0.26, depth: 0.01, click: false,
    });
    const bird = await d.add({
      id: 'bird', parent: clock, atArt: kitchenPoint('clock', KITCHEN.birdDock),
      art: kitchenSprite('bird', birdArt), h: 0.083, depth: -0.003, click: false,
    });
    await d.tab({
      id: 'chain', parent: clock, atArt: kitchenPoint('clock', KITCHEN.chainEye),
      art: kitchenSprite('chain', chainArt), h: 0.13, depth: 0.014, travel: 0.055,
      onMove: s => { bird.slide = [0, smooth(s) * 0.18]; },
      on: kind => { if (kind === 'pulled') d.sfx.cuckoo(); },
    });
    await d.add({ id: 'door', art: kitchenSprite('pantry', doorArt), h: 0.47, x: -0.37, z: -0.33 });
    await d.add({
      id: 'lamp', art: kitchenSprite('lamp', lampArt), h: 0.48, x: 0.87, z: 0.00,
      ax: kitchenPoint('lamp', [0.23, 1])[0],
    });
    // The seated pose is registered to Dad's new cupped hands. The same
    // independent acetate strip now carries the tucked-knee print at the top.
    const dad = await d.add({
      id: 'dad', art: kitchenSprite('dad', dadArt, s => s.groan ? 'dad-groan' : 'dad'),
      state: {}, h: 0.64, mount: 'vfold', z: -0.16,
    });
    const kid = await d.add({
      id: 'kid', parent: dad, atArt: kitchenPoint('dad', KITCHEN.dadGrip),
      art: kitchenSprite('kid', kidArt, s => s.up ? 'kid-up' : 'kid'), state: {}, h: 0.245, depth: 0.015,   // (in front of his palms)
      strip: { len: 0.42, top: 0.4 }, poke: (p, d) => d.sfx.laughTiny(),
    });
    // the tab that throws you: pull it and up you go; let go and there are his hands
    let H = 0.26;
    const up = await d.tab({
      id: 'uptab', edge: 'bottom', x: 0.17, icon: 'up', spring: true, travel: 0.1,
      onMove: s => { kid.lift = smooth(s) * H; },
      on: kind => {
        if (kind === 'pulled') { d.sfx.whoosh(true); if (H > 0.2) kid.draw({ up: true }); }
        if (kind === 'back') { d.sfx.thump(); kid.poke(); if (kid.state.up) kid.draw({ up: false }); }
      },
    });

    // 1. Two more words either side of MORE, said, not found: ONE. MORE. TIME.
    await d.reveal();
    await d.say('p2.words');

    // 2. UP. When he says it's the last one, ask for another.
    const said = d.say('p2.up');
    await d.pull(up, { now: true });
    await said;
    await d.bark('p2.dad.last1', dad);
    await d.say('p2.lying1');
    await d.pull(up);
    await d.bark('p2.kid', kid, { cls: 'shout' });
    await d.bark('p2.dad.last2', dad);
    await d.say('p2.lying2');

    // 3. Mean it: a tug for each word, and each word goes up in capitals
    H = 0.08;
    const ch = d.lines.charge(['one', 'more', 'time'], { speaker: 'kid' });
    d.lines.pin(ch.row);
    for (let i = 1; i <= 3; i++) {
      await d.pull(up);
      ch.set(i);
      d.sfx.tick();
      kid.poke();
    }
    await d.wait(0.3);
    d.lines.clear();
    await d.bark('p2.kid', kid, { cls: 'shout' });
    dad.draw({ groan: true });
    d.sfx.creak(1.0, 0.9);
    await d.bark('p2.dad.groan', dad);
    dad.draw({ groan: false });
    // the big one: the camera draws back and looks up after you (the tab stays in view)
    H = 0.44;
    d.stage.moveCamera(d.POSE.high, 1.6);
    const cap = d.say('p2.capital');
    await d.pull(up);
    await cap;
    d.stage.moveCamera(KITCHEN.shot, 1.8);
    await d.say('p2.end');
    await d.pageEnd();
  },
};

import { bedtimePoint, bedtimeSprite, bedtimePainting, bedtimeWindowDebug, bedtimeWheel, bedtimeCord, preloadBedtime } from '../art/bedtime.js';

// ------------------------------------------------------------------ Page 3 · The Fox on Page Four
// What the fox says on page four: a burst with a bang in it, or (when somebody
// reads it wrong) a grey little bubble that trails off.
export function foxSays(x, y, kind) {
  if (kind === 'again') {
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 11 : 17; pts.push(`${(x + Math.cos(a) * r * 1.35).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`); }
    return `<polygon points="${pts.join(' ')}" fill="#FFF4E6" stroke="${C.red}" stroke-width="1.6" stroke-linejoin="round"/>` +
      K.L(x, y - 9, x, y + 2, { sw: 4, stroke: C.red }) + `<circle cx="${x}" cy="${y + 7}" r="2.3" fill="${C.red}"/>`;
  }
  if (kind === 'there') return K.E(x, y, 15, 10, { fill: '#F2EEE6', stroke: '#8E877C', sw: 1.2 }) + [-6, 0, 6].map(dx => `<circle cx="${x + dx}" cy="${y}" r="1.6" fill="#8E877C"/>`).join('');
  return K.E(x, y, 14, 10, { fill: '#F2EEE6', stroke: '#8E877C', sw: 1.2 }) + `<path d="M${x - 4} ${y - 3} Q${x - 4} ${y - 7} ${x} ${y - 7} Q${x + 4} ${y - 7} ${x + 4} ${y - 3} Q${x + 4} ${y - 1} ${x} ${y} L${x} ${y + 2}" fill="none" stroke="#8E877C" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x}" cy="${y + 5.5}" r="1.2" fill="#8E877C"/>`;
}
// Page numbers as dots, so the little book has no words in it.
export function pagePips(x, y, n) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(x + (i - (n - 1) / 2) * 5).toFixed(1)}" cy="${y}" r="1.5" fill="#8E877C"/>`;
  return s;
}
// The little book mum reads from: a board book standing open on a stand. Its
// three leaves are cards of their own, hinged at the spine, and the page wheel
// turns them over one at a time, the way a cam inside the page would. It has
// four spreads (pages, to a small child; dots count them): page one's left
// side and page four's right side are printed on the stand's book, under the
// leaves, and the rest on both sides of the leaves. On page four: HELLO AGAIN,
// and the fox's den, which he jumps up out of (it's empty: he's run off).
const SB = { h: 0.405, box: [-86, -102, 172, 111], hinge: [0, -51], gap: 0.0025 };
const PAGE_L = 'M0 -80 L-75 -86 L-75 -6 L0 0 Z', PAGE_R = 'M0 -80 L75 -86 L75 -6 L0 0 Z';
const flipX = s => `<g transform="scale(-1 1)">${s}</g>`;
// what's printed on page n (0..3), on its left or right side, in the open book's coordinates
function printed(n, side) {
  const words = x => K.scribble(x, -68, 40, 1);
  if (n === 3) {
    // page four: his HELLO AGAIN on the left, and on the right his den
    return side === 'L' ? flipX(foxSays(36, -42, 'again') + words(18) + pagePips(38, -13, 4))
      : flipX(K.E(-40, -26, 22, 10, { fill: '#5C5048', sw: 1.2 }) + pagePips(-38, -13, 4));
  }
  const pics = [
    [() => K.cloud(-38, -44, 0.5), () => K.O(38, -46, 10, { fill: C.yellow, sw: 1.2 })],
    [() => K.P('M-60 -20 Q-40 -50 -20 -20 Z', { fill: '#7FA06A', sw: 1.2 }), () => K.P('M20 -20 Q40 -56 60 -20 Z', { fill: '#6E9460', sw: 1.2 })],
    [() => K.E(-38, -34, 18, 10, { fill: '#5C5048', sw: 1.2 }), () => K.P('M20 -24 L40 -56 L60 -24 Z', { fill: '#7FA06A', sw: 1.2 })],
  ][n];
  return side === 'L' ? pics[0]() + words(-62) + pagePips(-38, -13, n + 1) : pics[1]() + words(18) + pagePips(38, -13, n + 1);
}
function storyBookArt() {
  let inner = K.L(-30, 0, 0, -12, { sw: 3, stroke: C.wood }) + K.L(30, 0, 0, -12, { sw: 3, stroke: C.wood });
  inner += K.P(PAGE_L, { fill: C.paper, sw: 1.5 }) + K.P(PAGE_R, { fill: C.paper, sw: 1.5 });
  return bedtimePainting({ inner: inner + printed(0, 'L') + printed(3, 'R'), box: SB.box }, 'storybook');
}
// Leaf i (1..3): the right side of page i, and on its back the left side of
// page i + 1, printed mirrored, so it reads true once the leaf has gone over.
function leafArt(i) {
  return () => bedtimePainting({
    inner: K.P(PAGE_R, { fill: C.paper, sw: 1.5 }) + printed(i - 1, 'R'),
    back: flipX(K.P(PAGE_L, { fill: C.paper, sw: 1.5 }) + printed(i, 'L')),
    box: [0, SB.box[1], SB.box[2] / 2, SB.box[3]],
  }, 'leaf-' + i + '-front', 'leaf-' + i + '-back');
}
function mumSitArt(s) {
  const f = figure({ body: C.mum, hair: 'long', hairColor: '#6B4A34', legs: 'sit', arms: [55, 55], eyes: s.tired ? 'closed' : 'open', mouth: 'smile' });
  const chair = K.L(-20, -50, -20, 0, { sw: 2.4 }) + K.L(20, -26, 20, 0, { sw: 2.4 }) + K.R(-24, -30, 48, 5, { fill: C.wood, sw: 1.2 }) + K.L(-20, -50, -20, -90, { sw: 3, stroke: C.wood });
  return { inner: chair + f.inner, box: [-48, -128, 96, 131] };
}
const toyboxArt = () => ({ inner: K.toybox(-22, -34, 44, 34), box: [-24, -36, 48, 38] });
const foxArt = () => ({ inner: K.fox(0, -7, 1.6), box: [-28, -44, 78, 46] });
// The wheel that turns the little book's pages: a card disc inside the page,
// its rim sticking out of the foot of the page for a thumb to turn. Each notch
// turns one leaf over.
const PAGE_STOPS = [0, -0.85, -1.7, -2.55];
// Where the little book stands, and the fox's slot: he runs on a strip from
// behind the toy box (hide) to just beside the book (home), clear of its
// leaves as they swing over.
const BOOK = { x: -0.835, z: -0.01 };
const FOX = { z: 0.13, home: -0.49, hide: -0.13 };
// close on the left page while the reader works the little book and the fox
const P3_LEFT = { pos: [-0.54, 1.47, 2.72], look: [-0.59, 0.27, 0] };
// You in bed: the bed with the covers over your legs, and you from the waist
// up, on a pivot at your hips. A tab at the edge of the page sits you up.
function bedArt() {
  const b = K.bed(0, 0, 150, { head: 'left' });
  let s = b.s;
  s += K.P(`M-34 ${b.top + 6} Q-32 ${b.top - 14} -16 ${b.top - 14} L64 ${b.top - 12} Q74 ${b.top - 10} 74 ${b.top + 6} Z`, { fill: '#D7C9E8', sw: 1.4 });
  for (const x of [0, 24, 48]) s += K.PL(`M${x} ${b.top - 12} Q${x + 2} ${b.top - 2} ${x} ${b.top + 5}`, { stroke: '#A897C2', sw: 2 });
  return { inner: s, box: [-79, -62, 158, 64] };
}
const pillowArt = () => ({ inner: K.E(0, -8, 18, 8, { fill: C.paper, sw: 1.3 }), box: [-20, -17, 40, 18] });
function kidUpArt(s) {
  const r = 14, hy = -64, eyes = s.eyes || 'open';
  let inner = K.P('M-17 0 L-17 -36 Q-16 -48 -6 -50 L6 -50 Q16 -48 17 -36 L17 0 Z', { fill: YOU, sw: 1.5 });
  inner += K.L(-14, -44, -20, -14, { sw: 8.5, stroke: C.ink }) + K.L(-14, -44, -20, -14, { sw: 6, stroke: YOU });
  inner += K.L(14, -44, 20, -14, { sw: 8.5, stroke: C.ink }) + K.L(14, -44, 20, -14, { sw: 6, stroke: YOU });
  inner += K.O(-20, -13, 4, { fill: C.skin, sw: 1.1 }) + K.O(20, -13, 4, { fill: C.skin, sw: 1.1 });
  inner += K.O(0, hy, r, { fill: C.skin, sw: 1.4 });
  inner += K.hairShape(0, hy, r, 'short', C.hair);
  inner += K.face(0, hy, r, eyes, eyes === 'closed' ? 'smile' : 'grin');
  return { inner, box: [-26, -82, 52, 84] };
}
function lamp3Art() {
  return { inner: K.L(0, -70, 0, 0, { sw: 2.4 }) + K.R(-12, -2, 24, 4, { fill: C.ink, sw: 1 }) + K.P('M-8 -70 L8 -70 L16 -54 L-16 -54 Z', { fill: C.yellow, sw: 1.4 }), box: [-18, -72, 36, 76] };
}
// the slot the fox's strip runs in, printed on the left page
function foxSlot(ctx, { xy }) {
  const [x0, y] = xy(FOX.home - 0.07, FOX.z), [x1] = xy(FOX.hide + 0.05, FOX.z);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(60,40,28,0.55)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,232,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y + 5); ctx.lineTo(x1, y + 5); ctx.stroke();
  ctx.restore();
}

export const page3 = {
  id: 'p3', title: '3 · The Fox on Page Four', kind: 'page',
  async run(d) {
    preloadBedtime();
    await d.spread({ scene: 'fox-bedtime', shot: P3_LEFT, mood: 'lamp', age: 0.06, left: { draw: foxSlot }, cues: ['p3.intro', 'p3.fox', 'p3.again', 'p3.words', 'p3.sleep', 'p3.end'], preload: ['p3.mum.read', 'p3.mum.empty', 'p3.mum.there', 'p3.mum.cat', 'p3.mum.sleepy', 'p3.mum.end', 'p3.kid', 'p3.kid.again', 'p3.kid.fox', 'p3.kid.sleepy'] });
    // left: mum in her chair, the little book on its stand beside her, the
    // wheel that turns its pages, and the toy box
    const mum = await d.add({ id: 'mum',
      art: bedtimeSprite('mum', mumSitArt, s => s.tired ? 'mum-tired' : 'mum'),
      state: {}, h: 0.59, x: -0.43, z: -0.24, ax: 0 });
    const book = await d.add({ id: 'storybook', art: storyBookArt, h: SB.h, x: BOOK.x, z: BOOK.z });
    // its leaves turn on one line, the spine: the first lies on top on the
    // right, the last on top once they're all over on the left
    const leaves = [];
    for (let i = 1; i <= 3; i++) {
      const leaf = await d.add({ id: 'leaf' + i, parent: book, atArt: SB.hinge, pivot: SB.hinge, art: leafArt(i), h: SB.h, depth: 2 * SB.gap, click: false, cut: { margin: 0 } });
      for (const m of leaf.meshes) m.userData.noPick = true;     // a tap on a leaf is a tap on the book
      leaves.push(leaf);
    }
    const over = leaves.map(() => null);
    const turnLeaves = a => {
      // (as the spread shuts, the pages press the leaves flat on the book, and
      // push a leaf that's part way over back down)
      const f = a / PAGE_STOPS[1];
      leaves.forEach((leaf, i) => {
        const t = clamp(f - i), th = Math.PI * smooth(t);
        leaf.swing = -th;
        leaf.standoff = (1 - i) * SB.gap;
        // the swish as it goes over, and the slap as it lands
        const o = over[i];
        if (o && (th > Math.PI / 2) !== o.side) d.sfx.leaf(false);
        if (o && t !== o.t && (t === 0 || t === 1)) d.sfx.leaf(true);
        over[i] = { side: th > Math.PI / 2, t };
      });
    };
    const pages = await d.wheel({ id: 'pagewheel', art: bedtimeWheel, h: 0.21, x: BOOK.x, z: PD / 2 - 0.035, under: true, stops: PAGE_STOPS, onMove: turnLeaves });
    turnLeaves(pages.movable.a);
    await d.add({ id: 'toybox', art: bedtimeSprite('toybox', toyboxArt), h: 0.144, x: -0.17, z: 0.22, poke: (p, d) => d.sfx.poke() });
    // the fox, hiding behind the toy box (his tail gives him away), stands on a
    // strip in a slot; its tab sticks out of the left edge of the page. Only
    // the tab moves him: he's not a handle, and a tap just tugs the strip.
    const LEN = 760, out = 0.09;
    const strip = await d.tab({ id: 'foxtab', edge: 'left', z: FOX.z, out, head: 0.075, art: () => tabArt({ icon: 'arrow', len: LEN }), travel: FOX.hide - FOX.home, spring: false, detent: true, tap: false });
    await d.add({ id: 'fox', parent: strip, atArt: [0, -(PW + out + FOX.hide) / (0.075 / 46)], art: bedtimeSprite('fox', foxArt), h: 0.166, stand: true, depth: 0.002, click: false, handle: false });
    // right: you in bed, the tab that sits you up, the lamp and its cord
    await d.add({ id: 'bedroom-window', art: bedtimeSprite('window', bedtimeWindowDebug),
      h: 0.62, x: 0.77, z: -0.22, click: false, light: 0.35 });
    const bed = await d.add({ id: 'bed', art: bedtimeSprite('bed', bedArt), h: 0.31, x: 0.64, z: 0.125, click: false });
    await d.add({ id: 'pillow', parent: bed, atArt: bedtimePoint('bed', [0.255, 0.555]),
      art: bedtimeSprite('pillow', pillowArt), h: 0.058, depth: 0.004, click: false });
    const kid = await d.add({ id: 'kid', parent: bed, atArt: bedtimePoint('bed', [0.48, 0.40]),
      art: bedtimeSprite('kid', kidUpArt, s => s.eyes === 'closed' ? 'kid-asleep' : 'kid'),
      state: { eyes: 'open' }, h: 0.215, depth: -0.007 });
    kid.spin = Math.PI / 2;
    const sit = await d.tab({ id: 'sittab', edge: 'right', z: 0.12, icon: 'arrow', spring: true, travel: 0.09, onMove: s => { kid.spin = Math.PI / 2 * (1 - smooth(s)); } });
    const lamp = await d.add({ id: 'lamp', art: bedtimeSprite('lamp', lamp3Art), h: 0.46, x: 0.19, z: -0.105 });
    const cord = await d.tab({ id: 'cord', parent: lamp, atArt: bedtimePoint('lamp', [0.67, 0.4]),
      art: bedtimeCord, h: 0.10, travel: 0.035 });

    await d.say('p3.intro');
    // 1. Find the fox: turn the wheel, and the little book's leaves go over,
    // one by one, to page four. His den is empty.
    const toPageFour = () => { if (pages.movable.at !== 3) return d.turnWheel(pages, 3); };
    await d.turnWheel(pages, 3, { now: true });
    await d.bark('p3.mum.empty', mum);
    // the tail behind the toy box: pull his tab, and he slides home along his
    // slot, to stand by the book where he jumps out
    await d.pull(strip, { now: true });
    d.sfx.pop();
    d.sfx.sparkle();
    await toPageFour();
    await d.bark('p3.mum.read', mum);
    // and back, to take in you in your bed as well
    const said = d.say('p3.fox');
    await d.wait(2.4);
    d.stage.moveCamera(d.POSE.two, 3);
    await said;

    // 2. One more time: sit up and ask. And when she reads it wrong, point at the book.
    const ask = async (cls = 'shout') => { await d.pull(sit); await d.bark('p3.kid', kid, { cls }); };
    await ask();
    await toPageFour();
    await d.bark('p3.mum.there', mum);
    await d.click(book);
    d.sfx.tick();
    await d.bark('p3.kid.again', kid, { cls: 'shout' });
    await d.say('p3.again');
    await ask();
    await toPageFour();
    await d.bark('p3.mum.cat', mum);
    await d.click(book);
    d.sfx.tick();
    await d.bark('p3.kid.fox', kid, { cls: 'shout' });
    await d.say('p3.words');

    // 3. Sleep: one more, and the lamp
    await ask('');
    mum.draw({ tired: true });
    await d.bark('p3.mum.sleepy', mum, { cls: 'soft' });
    await d.bark('p3.kid.sleepy', kid, { cls: 'soft' });
    await d.pull(cord);
    d.sfx.tick();
    dim(d, 0.62);
    kid.draw({ eyes: 'closed' });
    await d.say('p3.sleep');
    await d.bark('p3.mum.end', mum, { cls: 'soft' });
    await d.say('p3.end');
    await d.pageEnd();
  },
};

// The lamp goes down: the room gets darker.
function dim(d, k) {
  const m = d.stage.mood;
  const from = { lamp: m.lamp, hemiI: m.hemiI, exposure: m.exposure };
  return d.stage.animate(1.5, t => {
    m.lamp = lerp(from.lamp, from.lamp * k, t); m.hemiI = lerp(from.hemiI, from.hemiI * k, t); m.exposure = lerp(from.exposure, from.exposure * (0.5 + k / 2), t);
    d.stage._applyMood();
  });
}
