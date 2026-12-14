// The cover and Act I — !  (Peekaboo, The Top of the World, The Fox on Page Four)
import { K, C, figure, markArt, tag, magnets, tabArt, icon, actCard, toss, slideTo, tiltTo, spinTo, pull, hop, button, lowerTiles, ease, lerp } from './lib.js';

const YOU = C.blue;

// ------------------------------------------------------------------ the cover
export const cover = {
  id: 'cover', title: 'The cover', kind: 'act',
  async run(d) {
    d.sfx.room(true);
    d.sfx.ambient(true, { level: 0.022 });
    await d.wait(1.2);
    await d.say('cover.1', { caption: true });
    await d.wait(0.9);
    await d.say('cover.2', { caption: true });
    await d.wait(0.7);
    await d.say('cover.3', { caption: true });
    d.coverActive = true;
    const book = d.book;
    let t = 0;
    const stop = d.stage.every(dt => {
      t += dt;
      // the cover lifts a little at the edge, now and then, until you open it
      const k = Math.max(0, Math.sin(t * 1.7)) ** 6;
      book.coverNudge = k * 1.2;
      if (book.openAmount < 0.01) book.setOpen(0);
    });
    await d.coverSignal();
    stop();
    book.coverNudge = 0;
    d.coverActive = false;
    d.caption.hide();
    d.sfx.creakSoft();
  },
};

// ------------------------------------------------------------------ Act I card
export const act1 = {
  id: 'act1', title: 'Act I — !', kind: 'act',
  async run(d) {
    const m = await actCard(d, { num: 'I', ch: '!', line: '“ONE MORE TIME!”', sub: ['a demand.', 'a delight.'], voice: 'act1.card', mood: 'morning', age: 0 });
    await d.click(m);
    d.sfx.sparkle();
    await hop(d, m, 0.1, 0.5);
  },
};

// ------------------------------------------------------------------ Page 1 · Peekaboo
export function mumArt(s) {
  const boo = !s.hide;
  const f = figure({ body: C.mum, hair: 'long', hairColor: '#6B4A34', arms: boo ? [150, 150] : [200, 200], armLen: boo ? 1 : 0.52, mouth: boo ? 'grin' : 'smile', eyes: boo ? 'happy' : 'open' });
  let hands = '';
  if (!boo) {
    // two big hands over her face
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
function windowArt() {
  // a bit of wall with a night window in it
  const inner = K.R(-58, -118, 116, 118, { fill: '#EADBC2', sw: 1.6 }) +
    K.R(-44, -106, 88, 70, { fill: '#33406A', sw: 1.6 }) +
    K.moonShape(12, -78, 15) + K.star(-26, -92, 4) + K.star(-12, -56, 3) + K.star(30, -48, 3) +
    K.L(0, -106, 0, -36, { sw: 1.4 }) + K.L(-44, -71, 44, -71, { sw: 1.4 }) +
    K.R(-50, -38, 100, 6, { fill: C.wood, sw: 1.3 });
  return { inner, box: [-60, -120, 120, 122] };
}
function bedArt() {
  const b = K.bed(0, 0, 140, { head: 'left' });
  return { inner: b.s + K.cat(12, b.top - 6, 0.85), box: [-74, -58, 148, 60] };
}

export const page1 = {
  id: 'p1', title: '1 · Peekaboo', kind: 'page',
  enter(d) { d.tiles([]); },
  async run(d) {
    await d.spread({ mood: 'morning', age: 0, cues: ['p1.intro', 'p1.find', 'p1.more', 'p1.back', 'p1.end'], preload: ['p1.boo', 'p1.boo2', 'p1.moon'] });
    d.flow.blank('p1.back', 3, 1);
    const mum = await d.add({ id: 'mum', art: mumArt, state: { hide: true }, h: 0.7, x: -0.74, z: 0.1, ax: 0, hidden: true });
    const baby = await d.add({ id: 'baby', art: babyArt, state: {}, h: 0.3, x: -0.3, z: 0.14, hidden: true, poke: (p, d) => { d.sfx.laughTiny(); hop(d, p, 0.03, 0.3); } });
    const win = await d.add({ id: 'window', art: windowArt, h: 0.4, x: 0.82, z: -0.1, hidden: true, poke: (p, d) => d.bark('p1.moon', p, { at: [12, -80], wait: false }) });
    const cloud = await d.add({ id: 'cloud', parent: win, atArt: [12, -62], art: () => ({ inner: K.cloud(0, 0, 0.9), box: [-34, -24, 66, 34] }), h: 0.1, depth: 0.01 });
    const bed = await d.add({ id: 'bed', art: bedArt, h: 0.3, x: 0.46, z: 0.12, hidden: true });
    const blanket = await d.add({ id: 'blanket', parent: bed, atArt: [12, -17], art: () => ({ inner: K.blanketOver(-46, 50, -6, { bump: 16 }), box: [-58, -26, 112, 34] }), h: 0.14, depth: 0.012 });
    const back = await d.add({ id: 'word-back', parent: bed, atArt: [-30, -26], art: () => tag('back', { w: 64, h: 26, size: 19, family: 'Fraunces', style: 'italic', weight: 400 }), h: 0.045, depth: 0.004, hidden: true });

    await d.rise([mum, baby, win, bed]);
    await d.say('p1.intro');

    // 1. Find Mum: lift the flap
    const peek = async (line = 'p1.boo') => {
      mum.state.hide = false;
      await mum.draw();
      d.sfx.pop();
      hop(d, mum, 0.03, 0.35);
      baby.draw({ laugh: true });
      const b = d.bark(line, mum, { cls: 'shout' });
      d.sfx.laughTiny();
      await spinTo(d, baby, 0.5, 0.35, ease.out);
      await spinTo(d, baby, 0, 0.6, ease.back);
      await b;
      await d.wait(0.5);
      mum.state.hide = true;
      await mum.draw();
      baby.draw({ laugh: false });
      d.sfx.fold();
    };
    await d.click(mum);
    await peek();
    await d.say('p1.find');

    // 2. More: one tile, as many times as you like
    d.tiles(['MORE']);
    d.onTileIdle = id => { if (id === 'more' && !busy) { busy = true; peek('p1.boo2').then(() => (busy = false)); } };
    let busy = false;
    await d.tile('more');
    busy = true;
    await peek('p1.boo2');
    busy = false;
    await d.say('p1.more');

    // 3. Bring it all back: the moon behind the cloud, the cat under the blanket
    let cloudAway = false;
    await d.each([
      [cloud, async () => {
        cloudAway = true;
        d.sfx.whoosh();
        await slideTo(d, cloud, 0.16, 0.02, 0.7, ease.out);
        d.bark('p1.moon', win, { at: [12, -80], wait: false });
        cloud.o.poke = async () => { cloudAway = !cloudAway; await slideTo(d, cloud, cloudAway ? 0.16 : 0, cloudAway ? 0.02 : 0, 0.6, ease.back); };
      }],
      [blanket, async () => {
        d.sfx.fold();
        await tiltTo(d, blanket, 1.45, 0.6, ease.out);
        d.sfx.laughTiny();
        back.setVisible(true);
        d.sfx.sparkle();
        await d.stage.animate(0.9, t => { back.lift = 0.12 * Math.sin(Math.PI * t * 0.5); }, ease.out);
        back.setVisible(false);
        d.flow.fill('p1.back', 3, 1);
        blanket.o.poke = async () => { await tiltTo(d, blanket, blanket.tilt > 0.5 ? 0 : 1.45, 0.5); };
      }],
    ]);
    await d.say('p1.back');
    await d.say('p1.end');
    d.onTileIdle = null;
    hop(d, baby, 0.05, 0.4);
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 2 · The Top of the World
export function dadArt(s) {
  const f = figure({ body: C.dad, hair: 'short', arms: [168, 168], mouth: s.groan ? 'groan' : 'smile', eyes: s.groan ? 'closed' : 'open' });
  return { inner: f.inner, box: [-44, -160, 88, 163] };
}
export function kidArt(s) {
  const f = figure({ kind: 'child', body: YOU, hair: 'short', arms: [165, 165], legs: s.up ? 'tuck' : 'stand', mouth: 'grin', eyes: s.up ? 'happy' : 'open', h: 100 });
  return { inner: f.inner, box: f.box };
}
function fridgeArt() {
  return { inner: K.fridge(-30, -110, 60, 110), box: [-32, -112, 64, 114] };
}
function clockArt(s) {
  return { inner: K.L(0, -40, 0, 0, { sw: 2.2 }) + K.cuckoo(0, -88, {}), box: [-18, -96, 36, 98] };
}
function birdArt() {
  const inner = K.L(-20, 0, -4, 0, { sw: 1.6 }) + K.E(4, -2, 9, 6.5, { fill: C.yellow, sw: 1.3 }) + `<polygon points="12,-4 19,-1 12,1" fill="${C.red}"/>` + `<circle cx="6" cy="-4" r="1.2" fill="${C.ink}"/>` +
    K.R(-6, 6, 44, 20, { fill: C.paper, rx: 3, sw: 1.2 });
  return { inner, box: [-22, -12, 62, 40], labels: [{ t: 'TIME', x: 16, y: 16.5, size: 13, weight: 800 }] };
}
function lampArt() {
  return { inner: K.L(0, -120, 0, 0, { sw: 2.4 }) + K.R(-14, 0, 28, 4, { fill: C.ink, sw: 1 }) + K.P('M-9 -120 L9 -120 L18 -100 L-18 -100 Z', { fill: C.yellow, sw: 1.4 }), box: [-20, -122, 40, 128] };
}
function skyArt() {
  return { inner: K.L(0, -36, 0, 80, { sw: 2.2 }) + K.R(-70, -80, 140, 46, { fill: C.sky, rx: 10 }) + K.cloud(14, -52, 0.75), box: [-72, -82, 144, 162] };
}
function doorArt(s) { return { inner: K.door(-26, -96, 52, 96, { open: false }), box: [-28, -98, 56, 100] }; }

export const page2 = {
  id: 'p2', title: '2 · The Top of the World', kind: 'page',
  enter(d) { d.tiles(['MORE']); },
  async run(d) {
    await d.spread({ mood: 'morning', age: 0.03, cues: ['p2.words', 'p2.up', 'p2.lying1', 'p2.lying2', 'p2.capital', 'p2.end'], preload: ['p2.kid', 'p2.kid.small', 'p2.dad.last1', 'p2.dad.last2', 'p2.dad.really', 'p2.dad.groan'] });
    d.tiles(['MORE']);
    const fridge = await d.add({ id: 'fridge', art: fridgeArt, h: 0.46, x: -0.98, z: -0.02, hidden: true });
    const mag = await d.add({ id: 'magnets', parent: fridge, atArt: [0, -64], art: () => magnets('ONE'), h: 0.07, depth: 0.008 });
    const clock = await d.add({ id: 'clock', art: clockArt, h: 0.34, x: -0.5, z: -0.16, hidden: true });
    const bird = await d.add({ id: 'bird', parent: clock, atArt: [0, -86], art: birdArt, h: 0.09, depth: -0.004, hidden: true });
    const door = await d.add({ id: 'door', art: doorArt, h: 0.3, x: -0.22, z: -0.2, hidden: true, poke: (p, d) => d.sfx.creak(0.9, 1.1) });
    const sky = await d.add({ id: 'sky', art: skyArt, h: 0.5, x: 0.52, z: -0.46, fall: 'forward', hidden: true });
    const lamp = await d.add({ id: 'lamp', art: lampArt, h: 0.5, x: 0.98, z: -0.02, hidden: true });
    const dad = await d.add({ id: 'dad', art: dadArt, state: {}, h: 0.7, x: 0.48, z: 0.12, ax: 0, hidden: true });
    const kid = await d.add({ id: 'kid', parent: dad, atArt: [0, -112], art: kidArt, state: {}, h: 0.3, ax: 0, depth: 0.012, click: false });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ label: 'UP' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true });
    await d.rise([fridge, clock, door, sky, lamp, dad]);
    tab.setVisible(true);

    // 1. Two more words: ONE from the fridge, TIME from the clock
    const has = { one: false, time: false };
    const gotWord = w => {
      has[w] = true;
      d.tiles([...(has.one ? ['ONE'] : []), 'MORE', ...(has.time ? ['TIME'] : []), ...(has.one && has.time ? ['!'] : [])]);
      if (has.one && has.time) d.sfx.sparkle();
    };
    await d.each([
      [mag, async () => { d.sfx.pop(); await hop(d, mag, 0.04, 0.3); mag.setVisible(false); gotWord('one'); }],
      [clock, async () => {
        d.sfx.cuckoo();
        bird.setVisible(true);
        await slideTo(d, bird, 0.08, 0, 0.35, ease.back);
        await d.click(bird);
        d.sfx.pop();
        bird.setVisible(false);
        gotWord('time');
      }],
    ]);
    await d.say('p2.words');

    // 2. Up: pull the tab
    await d.click(tab);
    const back = await pull(d, tab);
    const up = d.say('p2.up');
    await d.wait(1.2);
    kid.draw({ up: true });
    await toss(d, kid, { height: 0.5, up: 1.1, hang: 0.5, down: 0.8 });
    kid.draw({ up: false });
    back();
    await up;
    await d.bark('p2.dad.last1', dad);
    await d.say('p2.lying1');
    await d.tile('mark');
    await d.bark('p2.kid', kid, { cls: 'shout' });
    kid.draw({ up: true });
    await toss(d, kid, { height: 0.56, up: 1.0, hang: 0.4, down: 0.8 });
    kid.draw({ up: false });
    await d.bark('p2.dad.last2', dad);
    await d.say('p2.lying2');

    // 3. Mean it: the tiles go small; say it with every letter a capital
    lowerTiles(d);
    d.sfx.fold();
    const caps = new Set(['one', 'more', 'time']);
    for (;;) {
      const id = await d.tile(['one', 'more', 'time', 'mark']);
      if (id === 'mark') {
        if (caps.size) {
          await d.bark('p2.kid.small', kid, { cls: 'soft' });
          await d.bark('p2.dad.really', dad);
          continue;
        }
        break;
      }
      if (caps.has(id)) { caps.delete(id); d.hud.setText(id, id.toUpperCase()); d.sfx.tick(); }
    }
    await d.bark('p2.kid', kid, { cls: 'shout' });
    dad.draw({ groan: true });
    d.sfx.creak(1.0, 0.9);
    await d.bark('p2.dad.groan', dad);
    dad.draw({ groan: false });
    const cap = d.say('p2.capital');
    kid.draw({ up: true });
    await toss(d, kid, { height: 0.72, up: 1.3, hang: 0.9, down: 0.9 });
    kid.draw({ up: false });
    await cap;
    await d.say('p2.end');
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 3 · The Fox on Page Four
function storyBookArt(s) {
  // an open picture book on a little stand; s: { page, fox, word, animal }
  const w = 150, h = 74;
  let inner = K.L(-30, 0, 0, -12, { sw: 3, stroke: C.wood }) + K.L(30, 0, 0, -12, { sw: 3, stroke: C.wood });
  inner += K.P(`M0 -${h + 6} L${-w / 2} -${h + 12} L${-w / 2} -6 L0 0 Z`, { fill: C.paper, sw: 1.5 });
  inner += K.P(`M0 -${h + 6} L${w / 2} -${h + 12} L${w / 2} -6 L0 0 Z`, { fill: C.paper, sw: 1.5 });
  const labels = [];
  const pageNo = s.page || 1;
  labels.push({ t: String(pageNo * 2 - 1), x: -w / 2 + 10, y: -12, size: 9, weight: 700, color: '#8E877C' });
  labels.push({ t: String(pageNo * 2), x: w / 2 - 10, y: -12, size: 9, weight: 700, color: '#8E877C' });
  if (pageNo < 4) {
    const pics = [
      () => K.cloud(-38, -44, 0.5) + K.O(38, -46, 10, { fill: C.yellow, sw: 1.2 }),
      () => K.P('M-60 -20 Q-40 -50 -20 -20 Z', { fill: '#7FA06A', sw: 1.2 }) + K.P('M20 -20 Q40 -56 60 -20 Z', { fill: '#6E9460', sw: 1.2 }),
      () => K.E(-38, -34, 18, 10, { fill: '#5C5048', sw: 1.2 }) + K.P('M20 -24 L40 -56 L60 -24 Z', { fill: '#7FA06A', sw: 1.2 }),
    ];
    inner += pics[pageNo - 1]();
    labels.push({ t: ['Once upon a time…', 'Over the hill…', 'Down by the den…'][pageNo - 1], x: -38, y: -66, size: 9, weight: 400, family: 'Fraunces', style: 'italic' });
  } else {
    inner += K.E(-40, -26, 22, 10, { fill: '#5C5048', sw: 1.2 });   // the den
    if (s.fox) {
      inner += s.animal === 'cat' ? K.cat(-38, -36, 0.7) : K.fox(-40, -34, 1.1, {});
      labels.push({ t: s.word === 'THERE' ? 'HELLO THERE!' : 'HELLO AGAIN!', x: 36, y: -44, size: 13, weight: 800, color: s.word === 'THERE' ? '#8E877C' : C.red });
    } else {
      labels.push({ t: '…?', x: 36, y: -44, size: 14, weight: 800, color: '#8E877C' });
    }
    labels.push({ t: 'page four', x: 36, y: -66, size: 9, weight: 400, family: 'Fraunces', style: 'italic' });
  }
  return { inner, box: [-w / 2 - 4, -h - 16, w + 8, h + 18], labels };
}
function slippersArt(s) {
  return { inner: K.slipper(-14, 0, { tail: !!s.tail }) + K.slipper(22, 2, {}), box: [-30, -34, 78, 38] };
}
function kidInBedArt(s) {
  const b = K.bed(0, 0, 150, { head: 'left' });
  const lyingKid = K.lying(-70, b.top + 2, 132, YOU, { eyes: s.eyes || 'open', mouth: s.eyes === 'closed' ? 'smile' : 'smile', sit: 12, blanket: '#D7C9E8' });
  return { inner: b.s + lyingKid, box: [-79, -62, 158, 64] };
}
function mumSitArt(s) {
  const f = figure({ body: C.mum, hair: 'long', hairColor: '#6B4A34', legs: 'sit', arms: [55, 55], eyes: s.tired ? 'closed' : 'open', mouth: 'smile' });
  const chair = K.L(-20, -50, -20, 0, { sw: 2.4 }) + K.L(20, -26, 20, 0, { sw: 2.4 }) + K.R(-24, -30, 48, 5, { fill: C.wood, sw: 1.2 }) + K.L(-20, -50, -20, -90, { sw: 3, stroke: C.wood });
  return { inner: chair + f.inner, box: [-48, -128, 96, 131] };
}

export const page3 = {
  id: 'p3', title: '3 · The Fox on Page Four', kind: 'page',
  enter(d) { button(d, '!'); },
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.06, cues: ['p3.intro', 'p3.fox', 'p3.again', 'p3.words', 'p3.sleep', 'p3.end'], preload: ['p3.mum.read', 'p3.mum.empty', 'p3.mum.there', 'p3.mum.cat', 'p3.mum.sleepy', 'p3.mum.end', 'p3.kid', 'p3.kid.again', 'p3.kid.fox', 'p3.kid.sleepy'] });
    button(d, '!');
    const mum = await d.add({ id: 'mum', art: mumSitArt, state: {}, h: 0.56, x: -0.8, z: 0.04, ax: 0, hidden: true });
    const slippers = await d.add({ id: 'slippers', art: slippersArt, state: { tail: true }, h: 0.11, x: -1.06, z: 0.2, hidden: true });
    const toys = await d.add({ id: 'toybox', art: () => ({ inner: K.toybox(-22, -34, 44, 34), box: [-24, -36, 48, 38] }), h: 0.15, x: -0.42, z: -0.24, hidden: true, poke: (p, d) => { d.sfx.poke(); hop(d, p, 0.03, 0.3); } });
    const bed = await d.add({ id: 'kidbed', art: kidInBedArt, state: { eyes: 'open' }, h: 0.34, x: 0.7, z: 0.06, hidden: true });
    const book = await d.add({ id: 'storybook', art: storyBookArt, state: { page: 1, fox: false, word: 'AGAIN', animal: 'fox' }, h: 0.3, x: -0.3, z: 0.13, hidden: true });
    const lamp = await d.add({ id: 'lamp', art: () => ({ inner: K.L(0, -70, 0, 0, { sw: 2.4 }) + K.R(-12, -2, 24, 4, { fill: C.ink, sw: 1 }) + K.P('M-8 -70 L8 -70 L16 -54 L-16 -54 Z', { fill: C.yellow, sw: 1.4 }), box: [-18, -72, 36, 76] }), h: 0.3, x: 0.2, z: -0.18, hidden: true });
    await d.rise([mum, slippers, toys, bed, book, lamp]);
    await d.say('p3.intro');

    // 1. Find the fox: turn to page four, find him, put him back
    while (book.state.page < 4) {
      await d.click(book);
      d.sfx.flip();
      await book.draw({ page: book.state.page + 1 });
    }
    await d.bark('p3.mum.empty', mum);
    await d.click(slippers);
    d.sfx.pop();
    await slippers.draw({ tail: false });
    const foxIcon = icon(K.fox(0, 0, 1.6), [-30, -40, 64, 50]);
    d.give({ id: 'fox', label: foxIcon, kind: 'thing' });
    await d.use('fox', book);
    d.take('fox');
    await book.draw({ fox: true });
    d.sfx.pop();
    hop(d, book, 0.03, 0.3);
    await d.bark('p3.mum.read', mum);
    await d.say('p3.fox');

    // 2. Keep her honest
    const ask = async () => { await d.tile('mark'); await d.bark('p3.kid', bed, { at: [-58, -40], cls: 'shout' }); };
    await ask();
    await book.draw({ word: 'THERE' });
    await d.bark('p3.mum.there', mum);
    await d.click(book);
    d.sfx.tick();
    await book.draw({ word: 'AGAIN' });
    await d.bark('p3.kid.again', bed, { at: [-58, -40], cls: 'shout' });
    await d.say('p3.again');
    await ask();
    await book.draw({ animal: 'cat' });
    await d.bark('p3.mum.cat', mum);
    await d.click(book);
    d.sfx.tick();
    await book.draw({ animal: 'fox' });
    await d.bark('p3.kid.fox', bed, { at: [-58, -40], cls: 'shout' });
    await d.say('p3.words');

    // 3. Sleep: each read, the room gets darker and the eyes get heavier
    const dim = (k) => {
      const m = d.stage.mood;
      const from = { lamp: m.lamp, hemiI: m.hemiI, exposure: m.exposure };
      return d.stage.animate(1.5, t => {
        m.lamp = lerp(from.lamp, from.lamp * k, t); m.hemiI = lerp(from.hemiI, from.hemiI * k, t); m.exposure = lerp(from.exposure, from.exposure * (0.5 + k / 2), t);
        d.stage._applyMood();
      });
    };
    await d.tile('mark');
    await d.bark('p3.kid', bed, { at: [-58, -40] });
    mum.draw({ tired: true });
    dim(0.8);
    await d.bark('p3.mum.sleepy', mum, { cls: 'soft' });
    await bed.draw({ eyes: 'happy' });
    await d.tile('mark');
    await d.bark('p3.kid.sleepy', bed, { at: [-58, -40], cls: 'soft' });
    dim(0.75);
    await bed.draw({ eyes: 'closed' });
    await d.say('p3.sleep');
    await d.bark('p3.mum.end', mum, { cls: 'soft' });
    await d.say('p3.end');
    await d.pageEnd();
  },
};
