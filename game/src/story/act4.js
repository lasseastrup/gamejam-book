// Act IV — ,  (Read It Again, The Best Lie There Is)
import { K, C, figure, actCard, toss, slideTo, spinTo, hop, tapToShout, shrink, queue, ease, lerp } from './lib.js';
import { foxSays, pagePips } from './act1.js';

const YOU = C.blue, KID = C.gkid, GKID = C.kid, SKIN = C.skin, OLD = C.grey;

// You, old, in the good chair. The glasses are a separate card, so they can come off.
export function chairArt(s) {
  const f = figure({ body: YOU, hair: 'short', hairColor: OLD, h: 112, legs: 'sit', arms: s.arms || [36, 36], eyes: s.eyes || 'open', mouth: s.mouth || 'smile' });
  return { inner: K.armchair(0, 0) + K.G(f.inner, 'translate(0 -8)'), box: [-52, -150, 104, 153] };
}
function glassesArt() { return { inner: K.glassesShape(0, 0, 1.1), box: [-11, -6, 22, 12] }; }
function grandkidArt(s) {
  const f = figure({ kind: 'child', body: GKID, hair: 'bun', hairColor: '#6B4A34', h: 60, legs: s.legs || 'sit', arms: s.arms || (s.palm ? [20, 80] : [30, 30]), mouth: s.mouth || 'smile', eyes: s.eyes || 'open' });
  const palm = s.palm ? K.palm(f.p.handR[0] + 2, f.p.handR[1] - 2, 1) : '';
  return { inner: f.inner + palm, box: [-34, -74, 68, 76] };
}
// The fox book, mostly tape now. s: { page, lean (0 lying .. 3 up), tape (strips) }
const TAPE = [[0, -40, 90, 26], [-58, -72, 30, 20], [58, -72, -30, 20], [0, -18, 90, 22], [-48, -14, -20, 22], [52, -16, 25, 22], [0, -64, 90, 24],
  [-30, -48, 10, 30], [30, -30, -10, 30], [-64, -40, 80, 20], [64, -44, 100, 20], [-20, -80, 0, 30], [20, -8, 0, 28], [-40, -30, 45, 26], [44, -56, -45, 26]];
function oldBookArt(s) {
  const w = 150, h = 74, paper = '#F1E6CC';
  let inner = K.L(-30, 0, 0, -12, { sw: 3, stroke: C.wood }) + K.L(30, 0, 0, -12, { sw: 3, stroke: C.wood });
  inner += K.P(`M0 -${h + 6} L${-w / 2} -${h + 12} L${-w / 2} -6 L0 0 Z`, { fill: paper, sw: 1.5 });
  inner += K.P(`M0 -${h + 6} L${w / 2} -${h + 12} L${w / 2} -6 L0 0 Z`, { fill: paper, sw: 1.5 });
  const page = s.page || 1;
  inner += pagePips(-38, -13, page) + pagePips(38, -13, page);
  if (page < 4) {
    const pics = [
      () => K.cloud(-38, -44, 0.5) + K.O(38, -46, 10, { fill: C.yellow, sw: 1.2 }),
      () => K.P('M-60 -20 Q-40 -50 -20 -20 Z', { fill: '#7FA06A', sw: 1.2 }) + K.P('M20 -20 Q40 -56 60 -20 Z', { fill: '#6E9460', sw: 1.2 }),
      () => K.E(-38, -34, 18, 10, { fill: '#5C5048', sw: 1.2 }) + K.P('M20 -24 L40 -56 L60 -24 Z', { fill: '#7FA06A', sw: 1.2 }),
    ];
    inner += pics[page - 1]() + K.scribble(-62, -68, 40, 1) + K.scribble(18, -68, 40, 1);
  } else {
    const lean = s.lean || 0;
    inner += K.E(-40, -26, 22, 10, { fill: '#5C5048', sw: 1.2 });
    inner += K.fox(-40, -30, 1.1, { lean: [72, 48, 24, 0][lean], fill: '#C9733A' });
    inner += foxSays(36, -42, lean >= 3 ? 'again' : 'there') + K.scribble(18, -68, 40, 1);
  }
  for (let i = 0; i < Math.min(s.tape || 0, TAPE.length); i++) inner += K.tapeStrip(...TAPE[i]);
  return { inner, box: [-w / 2 - 4, -h - 16, w + 8, h + 18] };
}
function sheetArt() { return { inner: K.looseSheet(0, -18, 14, 30, 38), box: [-22, -42, 44, 46] }; }
function tapeTableArt() { return { inner: K.table(0, 0, 50, 36), box: [-28, -44, 56, 46] }; }
function rollArt(s) { return { inner: K.tapeRoll(0, -10, 9, { thin: !!s.thin }), box: [-11, -21, 22, 22] }; }
function doorwayArt(s) {
  const f = figure({ body: KID, hair: 'temples', h: 112, arms: [14, s.mouthing ? 14 : 40], armLen: 1, eyes: s.mouthing ? 'closed' : 'open', mouth: s.mouthing ? 'o' : 'flat' });
  const ph = s.mouthing ? '' : K.R(18, -66, 8, 13, { fill: '#3A3A3A', sw: 1, rx: 1.5 });
  return { inner: K.R(-46, -124, 92, 124, { fill: '#5C5048', sw: 1.6 }) + K.R(-52, -130, 104, 8, { fill: C.wood, sw: 1.3 }) + f.inner + ph, box: [-54, -132, 108, 134] };
}

export const act4 = {
  id: 'act4', title: 'Act IV — ,', kind: 'act',
  async run(d) {
    const commaArt = s => {
      const sw = 22, iw = 13;
      let inner = `<circle cx="0" cy="-30" r="16" fill="${C.red}" stroke="${C.ink}" stroke-width="4.5"/>`;
      if (s.tail) inner += `<path d="M10 -26 Q12 -4 -6 8" fill="none" stroke="${C.ink}" stroke-width="${sw}" stroke-linecap="round"/><path d="M10 -26 Q12 -4 -6 8" fill="none" stroke="${C.red}" stroke-width="${iw}" stroke-linecap="round"/><circle cx="0" cy="-30" r="14" fill="${C.red}"/>`;
      return { inner, box: [-32, -56, 64, 78] };
    };
    const m = await actCard(d, { num: 'IV', ch: '.', sub: ['a comma.', 'the sentence wasn’t over after all.'], mood: 'afternoon', age: 0.55, scene: 'card-autumn', markOpts: { art: commaArt, state: { tail: false }, h: 0.4 } });
    const hand = await d.add({ id: 'little-hand', parent: m, atArt: [6, -18], art: () => ({ inner: K.L(0, 0, 40, 10, { sw: 12, stroke: C.ink }) + K.L(0, 0, 40, 10, { sw: 9, stroke: GKID }) + K.E(-2, 0, 8, 7, { fill: SKIN, sw: 1.3 }), box: [-12, -9, 56, 22] }), pivot: [0, 0], h: 0.07, depth: 0.012, hidden: true });
    await d.click(m);
    // somebody small grabs the full stop, and tugs a little tail out of it
    const cue = d.voice.cue('act4.comma');
    const tugAt = (() => { for (const l of cue?.lines || []) for (const w of l.words) if (/^tugs/i.test(w[0])) return w[2]; return 9; })();
    const said = d.say('act4.comma');
    await d.wait(Math.max(0, tugAt - 2.2));
    hand.slide = [0.08, 0]; hand.setVisible(true);
    await slideTo(d, hand, 0, 0, 0.8, ease.out);
    await d.wait(0.6);
    d.sfx.tape();
    await slideTo(d, hand, 0, -0.03, 0.5, ease.inOut);
    await m.draw({ tail: true });
    d.sfx.pop();
    await slideTo(d, hand, 0.1, -0.04, 0.6, ease.in);
    hand.setVisible(false);
    await hop(d, m, 0.04, 0.4);
    await said;
    await d.bark('act4.card', m, { cls: 'shout' });
    await d.wait(0.8);
  },
};

// ------------------------------------------------------------------ Page 11 · Read It Again
export const page11 = {
  id: 'p11', title: '11 · Read It Again', kind: 'page',
  async run(d) {
    await d.spread({ scene: 'living2', mood: 'afternoon', age: 0.62, cues: ['p11.fox', 'p11.heart', 'p11.tape', 'p11.give'], preload: ['p11.gk.read', 'p11.gk.omt', 'p11.gk.me', 'p11.you.fox'] });
    const chair = await d.add({ id: 'you', art: chairArt, state: {}, h: 0.56, x: -0.62, z: 0.04, hidden: true });
    const glasses = await d.add({ id: 'glasses', parent: chair, atArt: [0, -107], art: glassesArt, pivot: 'center', h: 0.04, depth: 0.004, click: false });
    const gk = await d.add({ id: 'grandkid', parent: chair, atArt: [26, -36], art: grandkidArt, state: {}, h: 0.22, ax: 0, depth: 0.016, poke: (p, d) => { d.sfx.laughTiny(); hop(d, p, 0.02, 0.3); } });
    const side = await d.add({ id: 'side-table', art: tapeTableArt, h: 0.2, x: -1.06, z: 0.1, hidden: true });
    const roll = await d.add({ id: 'tape', parent: side, atArt: [0, -44], art: rollArt, state: {}, h: 0.12, depth: 0.008 });
    const lamp = await d.add({ id: 'lamp', art: () => ({ inner: K.L(0, -110, 0, 0, { sw: 2.4 }) + K.R(-14, 0, 28, 4, { fill: C.ink, sw: 1 }) + K.P('M-9 -110 L9 -110 L18 -90 L-18 -90 Z', { fill: C.yellow, sw: 1.4 }), box: [-20, -112, 40, 118] }), h: 0.42, x: -0.22, z: -0.28, hidden: true });
    const book = await d.add({ id: 'book', art: oldBookArt, state: { page: 1, lean: 0, tape: 3 }, h: 0.38, x: 0.42, z: 0.06, hidden: true });
    const sheet = await d.add({ id: 'sheet', parent: book, atArt: [58, -10], art: sheetArt, h: 0.19, depth: 0.012, hidden: true });
    const kid = await d.add({ id: 'doorway', art: doorwayArt, state: {}, h: 0.5, x: 1.0, z: -0.3, hidden: true });
    kid.o.poke = async (p, d) => { d.sfx.tick(); await p.draw({ mouthing: !p.state.mouthing }); };
    await d.rise([chair, side, lamp, book, kid]);
    await d.bark('p11.gk.read', gk);
    const q = queue();

    // a page falls out of the book
    const looseSheet = async () => {
      sheet.slide = [0, 0.04]; sheet.spin = 0; sheet.setVisible(true);
      d.sfx.fold();
      await Promise.all([slideTo(d, sheet, 0.02, -0.02, 0.6, ease.in), spinTo(d, sheet, -0.3, 0.6, ease.in)]);
    };
    // tap the loose page (or the tape), and the tape hops over and fixes it
    const tapeIt = async () => {
      await d.click([sheet, roll, side]);
      await hop(d, roll, 0.06, 0.35);
      d.sfx.tape();
      sheet.setVisible(false);
      await book.draw({ tape: book.state.tape + 1 });
      hop(d, book, 0.02, 0.3);
    };
    const toPageFour = async () => {
      for (let pg = 2; pg <= 4; pg++) { await d.wait(0.45); d.sfx.flip(); await book.draw({ page: pg }); }
    };

    // 1. Fix the book: open it, and a page falls out; tape it back, and turn to the fox
    await d.click(book);
    d.sfx.flip();
    await looseSheet();
    await tapeIt();
    await toPageFour();
    q(() => d.say('p11.fox'));
    for (let l = 1; l <= 3; l++) { await d.wait(1.1); d.sfx.creakSoft(); await book.draw({ lean: l }); }
    await q(() => d.bark('p11.you.fox', chair));

    // 2. Again, and again: every read, another page comes loose, and the tape gets thinner
    for (const cue of ['p11.heart', 'p11.tape']) {
      await d.click([gk, book]);
      await d.bark('p11.gk.omt', gk, { cls: 'shout' });
      await book.draw({ page: 1, lean: 0 });
      d.sfx.flip();
      await toPageFour();
      await looseSheet();
      await tapeIt();
      await roll.draw({ thin: true });
      await book.draw({ lean: 3 });
      await d.say(cue);
    }

    // 3. Give it away: a small hand held out, palm up. Tap the tape, or the hand
    await gk.draw({ palm: true });
    await d.click([roll, side, gk]);
    // the tape hops across into the little hand
    const from = roll.artPoint(0, -10), to = gk.artPoint(20, -40);
    d.sfx.whoosh(true);
    roll.root.parent.worldToLocal(from); roll.root.parent.worldToLocal(to);
    const p0 = roll.root.position.clone();
    await d.stage.animate(0.7, t => { roll.root.position.x = lerp(p0.x, p0.x + (to.x - from.x), t); roll.root.position.y = lerp(p0.y, p0.y + (to.y - from.y), t) + Math.sin(Math.PI * t) * 0.1; }, ease.inOut);
    roll.setVisible(false);
    await gk.draw({ palm: false, arms: [150, 150], mouth: 'grin', eyes: 'happy' });
    await d.bark('p11.gk.me', gk, { cls: 'shout' });
    for (let i = 0; i < 4; i++) { d.sfx.tape(); await book.draw({ tape: book.state.tape + 3 }); await d.wait(0.25); }
    await gk.draw({ arms: [30, 30], mouth: 'grin', eyes: 'happy' });
    await d.say('p11.give');
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 12 · The Best Lie There Is
function grownKidArt(s) {
  const f = figure({ body: KID, hair: 'temples', arms: [168, 168], mouth: s.groan ? 'groan' : 'smile', eyes: s.groan ? 'closed' : 'open' });
  return { inner: f.inner, box: [-44, -160, 88, 163] };
}
function gkUpArt(s) {
  const f = figure({ kind: 'child', body: GKID, hair: 'bun', hairColor: '#6B4A34', arms: [165, 165], legs: s.up ? 'tuck' : 'stand', mouth: 'grin', eyes: s.up ? 'happy' : 'open', h: 100 });
  return { inner: f.inner, box: [-40, -118, 80, 121] };
}
function windowArt12() {
  return { inner: K.R(-90, -120, 180, 120, { fill: '#EADBC2', sw: 1.6 }) + K.windowFrame(-60, -106, 120, 80, { pane: C.sky, cloudy: true }) + K.R(-68, -28, 136, 7, { fill: C.wood, sw: 1.3 }), box: [-92, -122, 184, 124] };
}
function skyArt() {
  return { inner: K.L(0, -36, 0, 80, { sw: 2.2 }) + K.R(-70, -80, 140, 46, { fill: C.sky, rx: 10 }) + K.cloud(14, -52, 0.75), box: [-72, -82, 144, 162] };
}
function tellArt() {
  let inner = K.bubble(-70, -84, 140, 74, -20, 0, { fill: '#FFFDF6' });
  for (let i = 0; i < 6; i++) inner += K.scribble(-58, -74 + i * 10, 116 - (i % 3) * 18, 1);
  return { inner, box: [-72, -86, 144, 88] };
}

export const page12 = {
  id: 'p12', title: '12 · The Best Lie There Is', kind: 'page',
  async run(d) {
    await d.spread({ scene: 'living3', mood: 'golden', age: 0.7, cues: ['p12.intro', 'p12.lying', 'p12.glasses', 'p12.tell', 'p12.dont', 'p12.shout', 'p12.end'], preload: ['p12.gk', 'p12.kid.last', 'p12.kid.groan', 'p12.you.soft', 'p12.you.shout'] });
    const win = await d.add({ id: 'window', art: windowArt12, h: 0.4, x: -0.62, z: -0.47, fall: 'forward', hidden: true });
    const you = await d.add({ id: 'you', art: chairArt, state: {}, h: 0.52, x: -0.7, z: 0.04, hidden: true });
    const glasses = await d.add({ id: 'glasses', parent: you, atArt: [0, -107], art: glassesArt, pivot: 'center', h: 0.04, depth: 0.004 });
    const tell = await d.add({ id: 'tell', parent: you, atArt: [30, -150], art: tellArt, h: 0.2, depth: 0.02, hidden: true });
    const sky = await d.add({ id: 'sky', art: skyArt, h: 0.5, x: 0.55, z: -0.46, fall: 'forward', hidden: true });
    const door = await d.add({ id: 'door', art: () => ({ inner: K.door(-26, -96, 52, 96, { open: false, fill: '#B9A27E' }), box: [-28, -98, 56, 100] }), h: 0.3, x: 0.14, z: -0.24, hidden: true, poke: (p, d) => d.sfx.creak(1.0, 0.9) });
    const kid = await d.add({ id: 'kid', art: grownKidArt, state: {}, h: 0.7, x: 0.58, z: 0.12, ax: 0, hidden: true });
    const gk = await d.add({ id: 'grandkid', parent: kid, atArt: [0, -112], art: gkUpArt, state: {}, h: 0.3, ax: 0, depth: 0.012, click: false });
    await d.rise([win, you, sky, door, kid]);

    const throwUp = async (height = 0.55) => { await gk.draw({ up: true }); await toss(d, gk, { height, up: 1.0, hang: 0.4, down: 0.8 }); await gk.draw({ up: false }); };
    const intro = d.say('p12.intro');
    await d.wait(3);
    await throwUp(0.5);
    await intro;
    await d.bark('p12.kid.last', kid);
    await d.say('p12.lying');

    // 1. Laugh: tap yourself, and you laugh so hard the glasses come off
    await d.click(you);
    d.sfx.laughTiny();
    await you.draw({ mouth: 'grin', eyes: 'happy' });
    await slideTo(d, glasses, 0.06, -0.12, 0.5, ease.in);
    glasses.setVisible(false);
    await d.say('p12.glasses');

    // 2. Don't tell them: the bubble of everything you could say; tap it, and it pops
    tell.fold = 1; tell.setVisible(true);
    const told = d.say('p12.tell');
    await d.wait(1.0);
    d.sfx.pop();
    await tell.rise(0.9);
    await told;
    await d.click([tell, you]);
    d.sfx.pop();
    await shrink(d, tell, 0.25);
    await you.draw({ mouth: 'smile', eyes: 'open' });
    await d.say('p12.dont');

    // 3. Shout it with them: one tap for each word, every letter a capital
    const ch = d.lines.charge(['one', 'more', 'time'], { speaker: 'you_old' });
    d.lines.pin(ch.row);
    await tapToShout(d, you, ch);
    d.lines.clear();
    await you.draw({ arms: [150, 150], mouth: 'grin' });
    await d.say('p12.shout');
    d.bark('p12.gk', gk, { cls: 'shout', wait: false });
    await d.bark('p12.you.shout', you, { cls: 'shout' });
    await kid.draw({ groan: true });
    d.sfx.creak(1.0, 0.9);
    await d.bark('p12.kid.groan', kid);
    await kid.draw({ groan: false });
    await you.draw({ arms: [36, 36], mouth: 'grin', eyes: 'happy' });
    const end = d.say('p12.end');
    await throwUp(0.7);
    await end;
    await d.pageEnd();
  },
};
