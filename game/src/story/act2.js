// Act II — ?  (The Pier, The Bike Shed, All of Them)
import { K, C, figure, markArt, tabArt, actCard, slideTo, spinTo, pull, hop, flipCard, mood, ease } from './lib.js';

const YOU = C.blue, PERSON = C.yellow;

export const act2 = {
  id: 'act2', title: 'Act II — ?', kind: 'act',
  async run(d) {
    const m = await actCard(d, { num: 'II', ch: '?', sub: ['a question. a dare.', 'a held breath.'], voice: 'act2.card', mood: 'noon', age: 0.1 });
    await d.click(m);
    // the question mark tips its hat, and waits to be asked
    d.sfx.whoosh(false);
    await spinTo(d, m, -0.35, 0.35, ease.out);
    hop(d, m, 0.06, 0.5);
    await spinTo(d, m, 0, 0.6, ease.back);
    await d.wait(0.6);
  },
};

// ------------------------------------------------------------------ Page 4 · The Pier
// You, as a teenager: a fixed box so the card keeps its size as the pose changes.
export function teenArt(s) {
  const pinch = s.pinch;
  const arms = s.arms || (pinch ? [12, 160] : [14, 14]);
  const f = figure({ body: s.body || YOU, hair: 'short', h: 110, arms, armLen: pinch ? 0.55 : 1, eyes: s.eyes || 'open', mouth: s.mouth || 'smile', legs: s.legs || 'stand' });
  const palm = s.palm ? K.palm(f.p.handR[0] + 2, f.p.handR[1] - 3, 1.5) : '';
  return { inner: f.inner + palm, box: [-48, -132, 96, 135] };
}
export function personArt(s) {
  const f = figure({ body: PERSON, hair: 'long', hairColor: '#7A4E2E', h: 112, hood: true, arms: s.arms || [16, 16], mouth: s.mouth || 'smile', eyes: s.eyes || 'open' });
  return { inner: f.inner, box: [-48, -136, 96, 139] };
}
export function pierArt() {
  let inner = '';
  for (const x of [-80, -30, 20, 70]) inner += K.L(x, -40, x, 0, { sw: 6, stroke: C.ink }) + K.L(x, -40, x, 0, { sw: 3.6, stroke: '#7A5A3C' });
  inner += K.R(-96, -48, 192, 10, { fill: C.wood, sw: 1.6 });
  for (let x = -82; x < 96; x += 14) inner += K.L(x, -48, x, -38, { sw: 0.8, stroke: '#7A5A3C' });
  inner += K.L(72, -48, 72, -150, { sw: 3 }) + K.P('M64 -150 L80 -150 L77 -160 L67 -160 Z', { fill: C.glow, sw: 1.3 });
  return { inner, box: [-100, -164, 200, 166] };
}
// The month, as weather on a little card: April rain, May sun behind a cloud, June sun.
function signArt(s) {
  const m = s.month || 'APRIL';
  let inner = K.R(-34, -26, 68, 26, { fill: '#F6EFD9', sw: 1.4, rx: 4 }) + K.L(0, 0, 0, 10, { sw: 2 });
  if (m === 'APRIL') {
    inner += K.cloud(0, -16, 0.42);
    for (const x of [-10, -2, 6, 14]) inner += K.L(x, -7, x - 2, -2, { sw: 1.4, stroke: '#5C88A6' });
  } else if (m === 'MAY') {
    inner += K.O(8, -16, 7, { fill: C.yellow, sw: 1.2 }) + K.cloud(-4, -11, 0.36);
  } else {
    inner += K.O(0, -13, 8, { fill: C.yellow, sw: 1.3 });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; inner += K.L(Math.cos(a) * 11, -13 + Math.sin(a) * 9, Math.cos(a) * 15, -13 + Math.sin(a) * 11.5, { sw: 1.4, stroke: '#C98A1E' }); }
  }
  return { inner, box: [-36, -28, 72, 40] };
}
function ladderArt() { return { inner: K.ladder(0, -70, 0), box: [-12, -72, 24, 74] }; }
function friendsArt(s) {
  const warm = !s.summer;
  const a = figure({ body: warm ? '#A0583B' : '#F0E3C8', hair: 'long', hairColor: '#3C2C22', h: 104, arms: s.cheer ? [150, 150] : [20, 20], mouth: s.cheer ? 'grin' : 'smile', eyes: s.roll ? 'closed' : 'open' });
  const b = figure({ body: warm ? '#5D6E8A' : '#F4F1E8', hair: 'short', h: 112, arms: s.cheer ? [160, 140] : [14, 30], mouth: s.cheer ? 'grin' : 'flat', eyes: s.roll ? 'closed' : 'open' });
  const c = figure({ body: warm ? '#7C8F5A' : '#E7C2C9', hair: 'bun', h: 98, arms: s.cheer ? [150, 160] : [24, 18], mouth: s.cheer ? 'grin' : 'smile', eyes: s.roll ? 'closed' : 'open' });
  const wall = K.R(-104, -2, 208, 30, { fill: '#B9B3A6', sw: 1.6 }) + K.L(-104, 10, 104, 10, { sw: 0.8, stroke: '#8E877C' }) + K.L(-40, -2, -40, 10, { sw: 0.8, stroke: '#8E877C' }) + K.L(30, 10, 30, 28, { sw: 0.8, stroke: '#8E877C' });
  const inner = wall + K.G(c.inner, 'translate(60 -2)') + K.G(a.inner, 'translate(-56 -2)') + K.G(b.inner, 'translate(2 -2)');
  return { inner, box: [-106, -142, 212, 172] };
}
function iceArt() { return { inner: K.ice(-20, 0, 2) + K.ice(14, -4, 1.4), box: [-24, -16, 60, 26] }; }
function splashArt() { return { inner: K.splash(0, -6), box: [-34, -44, 68, 48] }; }
function swimmersArt(s) {
  let inner = '';
  const heads = s.all ? [[-40, '#4A3B30', 'short'], [-12, '#3C2C22', 'long'], [16, '#4A3B30', 'short'], [44, '#4A3B30', 'bun']] : [[0, C.hair, 'short']];
  for (const [x, col, hair] of heads) inner += K.O(x, -16, 11, { sw: 1.4 }) + K.hairShape(x, -16, 11, hair, col) + K.face(x, -16, 11, 'happy', 'grin');
  inner += K.PL('M-60 -2 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0', { stroke: '#F4F1E8', sw: 2.2 });
  return { inner, box: [-62, -32, 124, 34] };
}
function gullArt(s) {
  const inner = K.L(0, -26, 0, 0, { sw: 3, stroke: '#7A5A3C' }) + K.E(0, -34, 12, 7, { fill: '#F4F4F2', sw: 1.3 }) + K.O(10, -40, 5, { fill: '#F4F4F2', sw: 1.2 }) +
    `<polygon points="14,-41 21,-39 14,-37" fill="${C.yellow}" stroke="${C.ink}" stroke-width="0.8"/>` + `<circle cx="11" cy="-41" r="1" fill="${C.ink}"/>` +
    (s.chip ? K.R(19, -42, 10, 3, { fill: C.yellow, sw: 0.8 }) : '');
  return { inner, box: [-14, -48, 46, 50] };
}
function seaPrint(ctx, { xy, W }) {
  // the sea, printed flat across the back of both pages
  const [, y0] = xy(0, -0.5), [, y1] = xy(0, 0.12);
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#A7CDDD'); g.addColorStop(1, '#79A9C2');
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, W, y1 - y0);
  ctx.strokeStyle = 'rgba(250,247,238,0.85)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let row = 0; row < 6; row++) {
    const y = y0 + 50 + row * (y1 - y0 - 80) / 5;
    for (let x = (row % 2) * 75 + 30; x < W - 60; x += 150) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 12, x + 30, y); ctx.quadraticCurveTo(x + 45, y - 12, x + 60, y); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(46,42,38,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, y1); ctx.lineTo(W, y1); ctx.stroke();
  ctx.restore();
}

export const page4 = {
  id: 'p4', title: '4 · The Pier', kind: 'page',
  async run(d) {
    await d.spread({
      mood: 'noon', age: 0.12, cues: ['p4.intro', 'p4.june', 'p4.jump', 'p4.splash', 'p4.ask', 'p4.yes'],
      preload: ['p4.you.shout', 'p4.you.ask', 'p4.friends.five', 'p4.friends.yes', 'p4.friends.go', 'p4.you.cold'],
      left: { draw: seaPrint }, right: { draw: seaPrint },
    });
    d.sfx.sea(true, 0.1);
    const friends = await d.add({ id: 'friends', art: friendsArt, state: {}, h: 0.6, x: -0.68, z: 0.02, hidden: true, poke: (p, d) => { d.sfx.laughTiny(); hop(d, p, 0.02, 0.3); } });
    const gull = await d.add({ id: 'gull', art: gullArt, state: { chip: false }, h: 0.17, x: -0.16, z: -0.3, hidden: true, poke: async (p, d) => { d.sfx.gull(); hop(d, p, 0.05, 0.4); await p.draw({ chip: !p.state.chip }); } });
    const ice = await d.add({ id: 'ice', art: iceArt, h: 0.06, x: 0.12, z: -0.1, hidden: true, poke: (p, d) => d.sfx.tick() });
    const ice2 = await d.add({ id: 'ice2', art: iceArt, h: 0.05, x: -0.32, z: -0.2, hidden: true, poke: (p, d) => d.sfx.tick() });
    const pier = await d.add({ id: 'pier', art: pierArt, h: 0.62, x: 0.74, z: 0.06, hidden: true });
    const sign = await d.add({ id: 'sign', parent: pier, atArt: [72, -112], art: signArt, state: { month: 'APRIL' }, h: 0.075, depth: 0.008 });
    const ladder = await d.add({ id: 'ladder', parent: pier, atArt: [-88, -4], art: ladderArt, h: 0.2, depth: 0.01 });
    const you = await d.add({ id: 'you', parent: pier, atArt: [-40, -48], art: teenArt, state: {}, h: 0.42, depth: 0.014, ax: 0 });
    const swim = await d.add({ id: 'swim', art: swimmersArt, state: {}, h: 0.09, x: 0.26, z: 0.13, hidden: true, click: false });
    const splash = await d.add({ id: 'splash', art: splashArt, h: 0.16, x: 0.26, z: 0.12, hidden: true, click: false });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ icon: 'go' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true });
    // a question mark, waiting under the water until shouting stops working
    const ask = await d.add({ id: 'ask', art: () => markArt('?'), h: 0.15, x: 0.3, z: -0.04, hidden: true, carry: true });
    await d.rise([friends, gull, ice, ice2, pier]);
    tab.setVisible(true);
    await d.say('p4.intro');

    const splashAt = async (x, z) => {
      splash.root.position.x = x; splash.root.position.z = z;
      splash.fold = 1; splash.setVisible(true);
      d.sfx.splash();
      await splash.rise(0.3);
      await d.wait(0.45);
      await splash.flatten(0.35);
      splash.setVisible(false);
    };
    // jump off the end of the pier (in the pier's own plane), down to the water
    const jump = async () => {
      d.sfx.whoosh(true);
      const x0 = you.slide[0];
      await d.stage.animate(0.9, t => { you.slide = [x0 - 0.17 * t, 0]; you.lift = Math.sin(Math.PI * t) * 0.14 - 0.19 * t * t; }, ease.linear);
      you.setVisible(false);
      you.lift = 0;
      await splashAt(0.26, 0.12);
    };
    const toEdge = () => { d.sfx.poke(); return slideTo(d, you, -0.16, 0, 1.0, ease.inOut); };

    // 1. Wait for summer: too cold in April
    await d.click(tab);
    let ret = await pull(d, tab);
    await toEdge();
    await hop(d, you, 0.02, 0.3);
    await d.bark('p4.you.cold', you);
    await slideTo(d, you, 0, 0, 0.8, ease.inOut);
    ret();
    for (const month of ['MAY', 'JUNE']) {
      await d.click(sign);
      await flipCard(d, sign, { month });
    }
    d.sfx.sparkle();
    await d.flatten([ice, ice2]);
    ice.setVisible(false); ice2.setVisible(false);
    await friends.draw({ summer: true });
    hop(d, friends, 0.03, 0.4);
    await d.say('p4.june');

    // 2. Get ready: eyes shut, nose pinched, then the jump
    await d.click(tab);
    ret = await pull(d, tab);
    await toEdge();
    ret();
    await d.click(you);
    d.sfx.tick();
    await you.draw({ eyes: 'closed' });
    await d.click(you);
    d.sfx.tick();
    await you.draw({ pinch: true });
    await friends.draw({ summer: true, cheer: true });
    await d.bark('p4.friends.go', friends, { cls: 'shout' });
    const jumpSay = d.say('p4.jump');
    await d.wait(0.6);
    await jump();
    await jumpSay;
    swim.setVisible(true);
    await swim.rise(0.4);
    const bob = d.stage.every(() => { swim.lift = Math.sin(d.stage.time * 2.2) * 0.008; });
    await d.say('p4.splash');

    // 3. Ask: climb the ladder, and ask the right way
    await d.click(ladder);
    d.sfx.poke();
    await swim.flatten(0.3);
    swim.setVisible(false);
    you.slide = [-0.16, 0]; you.lift = 0;
    await you.draw({ eyes: 'open', pinch: false });
    you.setVisible(true);
    await hop(d, you, 0.04, 0.4);
    await friends.draw({ summer: true, cheer: false });
    const shout = async () => {
      await d.bark('p4.you.shout', you, { cls: 'shout' });
      await friends.draw({ summer: true, roll: true });
      await d.bark('p4.friends.five', friends);
      await friends.draw({ summer: true });
    };
    await d.click(you);
    await shout();
    await d.say('p4.ask');
    // the question comes up out of the sea: give it to yourself
    ask.setVisible(true);
    d.sfx.splash();
    await ask.rise(0.7);
    let gt = 0;
    const shimmer = d.stage.every(dt => { gt += dt; ask.glow = 0.1 + 0.08 * Math.sin(gt * 2.6); });
    for (;;) {
      const r = await d.race([d.use(ask, you), d.click(you)]);
      if (r.i === 0) break;
      await shout();
    }
    shimmer();
    d.sfx.sparkle();
    hop(d, you, 0.03, 0.35);
    await d.bark('p4.you.ask', you);
    await friends.draw({ summer: true, cheer: true });
    await d.bark('p4.friends.yes', friends, { cls: 'shout' });
    // everybody jumps
    const them = (async () => {
      d.sfx.whoosh(true);
      await d.stage.animate(0.9, t => { friends.lift = Math.sin(Math.PI * t) * 0.12 - 0.05 * t; friends.slide = [0.3 * t, 0]; }, ease.linear);
      friends.setVisible(false);
      await splashAt(-0.36, 0.08);
    })();
    await jump();
    await them;
    await swim.draw({ all: true });
    swim.root.position.x = 0.0;
    swim.fold = 1; swim.setVisible(true);
    await swim.rise(0.4);
    await d.say('p4.yes');
    bob();
    d.sfx.sea(false);
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 5 · The Bike Shed
export function shedArt() {
  // the back of the bike shed: rain outside, two posts and a tin roof
  let inner = K.R(-124, -150, 248, 150, { fill: '#9AAEBF', sw: 1.6 });
  inner += K.R(-124, -44, 248, 44, { fill: '#7E9A74', sw: 1.4 });
  inner += K.rain(-118, 118, -138, -4, { count: 34, stroke: '#EEF3F6', seed: 5 });
  for (const x of [-108, 108]) inner += K.L(x, -150, x, 0, { sw: 8, stroke: C.ink }) + K.L(x, -150, x, 0, { sw: 5.6, stroke: '#7A5A3C' });
  inner += K.tinRoof(-132, 132, -178, 30);
  return { inner, box: [-134, -180, 268, 182] };
}
function bikesArt(s) {
  const n = s.fallen || 0;
  const inner = [-58, 0, 58].map((x, i) => K.bike(x, -15, 1, { bell: i === 2, fallen: i < n ? 26 : 0 })).join('');
  return { inner, box: [-90, -58, 180, 66] };
}
function shedDoorArt(s) { return { inner: K.door(-28, -100, 56, 100, { open: !!s.open, fill: '#C9A87C' }), box: [-58, -104, 90, 106] }; }

export const page5 = {
  id: 'p5', title: '5 · The Bike Shed', kind: 'page',
  async run(d) {
    await d.spread({ mood: 'afternoon', age: 0.15, cues: ['p5.disaster', 'p5.bell', 'p5.saysit', 'p5.door', 'p5.palm', 'p5.yes'], preload: ['p5.you.ask', 'p5.person.um', 'p5.person.yes'] });
    d.sfx.rain(true, 0.035);
    const shed = await d.add({ id: 'shed', art: shedArt, h: 0.44, x: 0.6, z: -0.47, fall: 'forward', hidden: true, poke: (p, d) => { d.sfx.rain(true, 0.07); setTimeout(() => d.sfx.rain(true, 0.035), 2500); } });
    const bikes = await d.add({ id: 'bikes', art: bikesArt, state: {}, h: 0.22, x: -0.7, z: 0.0, hidden: true });
    const door = await d.add({ id: 'door', art: shedDoorArt, state: {}, h: 0.42, x: -0.3, z: -0.26, hidden: true, poke: (p, d) => d.sfx.creakSoft() });
    const you = await d.add({ id: 'you', art: teenArt, state: {}, h: 0.5, x: 0.34, z: 0.1, ax: 0, hidden: true });
    const them = await d.add({ id: 'them', art: personArt, state: {}, h: 0.5, x: 0.82, z: 0.112, ax: 0, hidden: true, poke: (p, d) => d.sfx.laughTiny() });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ icon: 'kiss' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true });
    await d.rise([shed, bikes, door, you, them]);
    tab.setVisible(true);
    // the bikes fall over like dominoes
    let busy = false;
    bikes.o.poke = async (p, d) => {
      if (busy) return;
      busy = true;
      for (let i = 1; i <= 3; i++) { d.sfx.thump(); await p.draw({ fallen: i }); await d.wait(0.1); }
      await d.wait(0.9);
      d.sfx.fold();
      await p.draw({ fallen: 0 });
      busy = false;
    };
    const lean = (dx, spin, dur, e) => Promise.all([
      slideTo(d, you, dx, 0, dur, e), slideTo(d, them, -dx, 0, dur, e),
      spinTo(d, you, -spin, dur, e), spinTo(d, them, spin, dur, e),
    ]);

    // 1. The disaster
    await d.click(tab);
    let ret = await pull(d, tab);
    await lean(0.17, 0, 0.45, ease.in);
    d.sfx.thump(); you.poke(); them.poke();
    await Promise.all([you.draw({ mouth: 'o' }), them.draw({ mouth: 'o' })]);
    await d.wait(0.3);
    await lean(0, 0, 0.6, ease.out);
    ret();
    await d.say('p5.disaster');
    await Promise.all([you.draw({ mouth: 'flat' }), them.draw({ mouth: 'flat' })]);

    // 2. Break the silence: ring the bell
    await d.click(bikes);
    d.sfx.bell(2);
    await d.wait(0.4);
    d.sfx.rain(true, 0.08);
    d.sfx.laughTiny();
    await Promise.all([you.draw({ mouth: 'grin', eyes: 'happy' }), them.draw({ mouth: 'grin', eyes: 'happy' })]);
    hop(d, you, 0.03, 0.4); hop(d, them, 0.03, 0.4);
    bikes.o.poke = (p, d) => d.sfx.bell(1);
    await d.say('p5.bell');
    d.sfx.rain(true, 0.04);
    await Promise.all([you.draw({ mouth: 'smile', eyes: 'open' }), them.draw({ mouth: 'smile', eyes: 'open' })]);

    // 3. Ask the right way: like a door left open, like a hand held out
    await d.click([you, them]);
    await d.bark('p5.you.ask', you);
    await d.bark('p5.person.um', them);
    await d.say('p5.saysit');
    let doorOpen = false, palmUp = false;
    for (;;) {
      const waits = [];
      if (!doorOpen) waits.push(['door', d.click(door)]);
      waits.push(['you', d.click(you)]);
      const r = await d.race(waits.map(w => w[1]));
      const k = waits[r.i][0];
      if (k === 'door') { doorOpen = true; d.sfx.creakSoft(); await door.draw({ open: true }); await d.say('p5.door'); }
      else if (!palmUp) { palmUp = true; d.sfx.tick(); await you.draw({ arms: [14, 62], palm: true }); await d.say('p5.palm'); }
      else if (doorOpen) break;
      else { await d.bark('p5.you.ask', you); await d.bark('p5.person.um', them); }
    }
    await d.bark('p5.you.ask', you);
    await them.draw({ arms: [16, 58], mouth: 'grin' });
    await d.bark('p5.person.yes', them);
    await d.click(tab);
    ret = await pull(d, tab);
    await Promise.all([you.draw({ eyes: 'closed', arms: [14, 14], palm: false }), them.draw({ eyes: 'closed', arms: [16, 16], mouth: 'smile' })]);
    await lean(0.12, 0.16, 1.1, ease.inOut);
    d.sfx.sparkle();
    ret();
    await d.say('p5.yes');
    d.sfx.rain(false);
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 6 · All of Them
function lightsArt(s) {
  let inner = K.R(-130, -120, 260, 120, { fill: s.bright ? '#E9E4D8' : '#3B3550', sw: 1.6 }) + K.stringLights(-120, 120, -104, 16, 11) + K.stringLights(-120, 120, -70, 12, 9);
  if (s.bright) inner += K.R(-40, -118, 80, 10, { fill: '#FFFFFF', sw: 1.2 }) + K.R(-110, -118, 50, 8, { fill: '#FFFFFF', sw: 1 }) + K.R(60, -118, 50, 8, { fill: '#FFFFFF', sw: 1 });
  return { inner, box: [-132, -122, 264, 124] };
}
function coupleArt(s) {
  const a = figure({ body: '#2F3A4F', hair: 'short', h: 116, arms: [30, 70], eyes: s.closed ? 'closed' : 'happy', mouth: 'smile' });
  const b = figure({ body: '#F4F1E8', hair: 'long', hairColor: '#7A4E2E', h: 110, arms: [70, 30], eyes: s.closed ? 'closed' : 'happy', mouth: 'smile' });
  const inner = K.G(b.inner, 'translate(18 0)') + K.G(a.inner, 'translate(-18 0)');
  return { inner, box: [-80, -138, 160, 141] };
}
function phoneTableArt(s) {
  return { inner: K.table(0, 0, 70, 40) + K.pint(-8, -46, { phoneOn: !s.dead }) + (s.dead ? '' : K.notes(14, -86, 0.9, '#8E877C')), box: [-40, -100, 80, 102] };
}
function unclesArt() {
  const a = figure({ body: '#6D5A7E', hair: 'temples', h: 108, arms: [20, 70], mouth: 'o' });
  const b = figure({ body: '#8A6E4A', hair: 'short', hairColor: C.grey, h: 104, arms: [70, 24], mouth: 'flat', glasses: true });
  const inner = K.G(a.inner, 'translate(-36 -10)') + K.G(b.inner, 'translate(36 -10)') + K.table(0, 0, 100, 44) + K.mug(-20, -50) + K.mug(24, -50, { fill: C.blue });
  return { inner, box: [-96, -130, 192, 132] };
}
function bubbleArt() { return { inner: K.bubble(-50, -46, 100, 36, -14, 0) + K.scribble(-36, -36, 70, 2), box: [-52, -48, 104, 50] }; }
function staffArt(s) {
  const f = figure({ body: '#2E2A26', hair: 'short', h: 108, arms: s.up ? [165, 165] : [12, 12], mouth: 'flat' });
  const chairs = s.up ? K.chair(0, -150, { up: true }) : K.chair(-36, 0) + K.chair(38, 0);
  return { inner: f.inner + chairs, box: [-60, -156, 120, 158] };
}
function cakeArt(s) {
  const sag = Math.min(s.sag || 0, 4) * 4;
  const tier = (w, y, k) => K.G(K.R(-w / 2, -16, w, 16, { fill: '#FFFDF6', sw: 1.3, rx: 2 }) + K.PL(`M${-w / 2 + 2} -10 q4 4 8 0 t8 0 t8 0 t8 0 t8 0`, { stroke: '#E7C2C9', sw: 1.6 }), `translate(${k * sag * 0.6} ${y}) rotate(${k * sag})`);
  const inner = K.table(0, 0, 70, 30) + tier(50, -36, 0.3) + tier(38, -52, 0.7) + tier(26, -68, 1.2) + K.G(K.L(0, -84, 0, -92, { sw: 1.4 }) + K.O(0, -94, 2.5, { fill: C.red, sw: 0.8 }), `translate(${sag * 1.6} 0) rotate(${sag * 1.5})`);
  return { inner, box: [-48, -102, 96, 104] };
}
// The menu card: a plate, a knife and fork, and lines of something delicious.
function menuArt() {
  let inner = K.R(-30, -42, 60, 42, { fill: '#FFFDF6', sw: 1.3, rx: 2 }) + K.O(0, -26, 9, { fill: '#F4F1E8', sw: 1.2 }) + K.O(0, -26, 5, { fill: '#FFFDF6', sw: 0.8 });
  inner += K.L(-15, -34, -15, -18, { sw: 1.6 }) + K.L(15, -34, 15, -18, { sw: 1.6 }) + K.L(-17, -34, -17, -29, { sw: 0.9 }) + K.L(-13, -34, -13, -29, { sw: 0.9 });
  inner += K.L(-18, -10, 18, -10, { sw: 0.8, stroke: '#8E877C' }) + K.L(-12, -6, 12, -6, { sw: 0.8, stroke: '#8E877C' });
  return { inner, box: [-32, -44, 64, 46] };
}
// The rota on the wall, with one day ringed in red.
function rotaArt() {
  let inner = K.rota(-36, -54, 72, 54);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) inner += K.R(-3 + c * 8, -50 + r * 13.5, 5, 5, { fill: (r + c) % 3 ? '#E9E1CF' : '#C9D7DF', sw: 0.6 });
  inner += K.L(-30, -43, -18, -43, { sw: 1.4, stroke: '#8E877C' }) + K.L(-30, -29, -20, -29, { sw: 1.4, stroke: '#8E877C' });
  inner += K.E(-24, -16, 10, 6, { fill: 'none', stroke: C.red, sw: 1.8 });
  return { inner, box: [-38, -56, 76, 58] };
}

export const page6 = {
  id: 'p6', title: '6 · All of Them', kind: 'page',
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.18, cues: ['p6.intro', 'p6.lights', 'p6.dance', 'p6.promise', 'p6.vow'], preload: ['p6.you.song', 'p6.staff', 'p6.uncle.a', 'p6.uncle.b', 'p6.you.every', 'p6.person.every'] });
    const lights = await d.add({ id: 'lights', art: lightsArt, state: {}, h: 0.44, x: -0.6, z: -0.47, fall: 'forward', hidden: true, poke: (p, d) => d.sfx.sparkle() });
    const staff = await d.add({ id: 'staff', art: staffArt, state: {}, h: 0.5, x: -1.02, z: 0.0, ax: 0, hidden: true });
    const uncles = await d.add({ id: 'uncles', art: unclesArt, h: 0.5, x: -0.5, z: 0.06, hidden: true });
    const row = await d.add({ id: 'row', parent: uncles, atArt: [4, -118], art: bubbleArt, h: 0.13, depth: 0.01 });
    const cake = await d.add({ id: 'cake', art: cakeArt, state: { sag: 0 }, h: 0.3, x: -0.1, z: -0.2, hidden: true });
    cake.o.poke = async (p, d) => { d.sfx.creakSoft(); await p.draw({ sag: (p.state.sag || 0) + 1 }); };
    const menu = await d.add({ id: 'menu', art: menuArt, h: 0.11, x: -0.16, z: 0.12, hidden: true });
    const rota = await d.add({ id: 'rota', art: rotaArt, h: 0.22, x: 1.02, z: -0.44, fall: 'forward', hidden: true });
    const couple = await d.add({ id: 'couple', art: coupleArt, state: {}, h: 0.6, x: 0.46, z: 0.1, hidden: true });
    const phone = await d.add({ id: 'phone', art: phoneTableArt, state: {}, h: 0.3, x: 0.98, z: 0.04, hidden: true });
    // a little box, for a promise
    const box = await d.add({ id: 'box', art: s => ({ inner: K.littleBox(0, 0, { open: !!s.open, glow: true }), box: [-24, -34, 48, 36] }), state: { open: false }, h: 0.1, x: 0.16, z: 0.16, hidden: true, carry: true });
    await d.rise([lights, staff, uncles, cake, menu, rota, couple, phone]);
    // the uncles argue louder whenever you look at them
    let louder = 0;
    uncles.o.poke = async (p, d) => { louder++; await d.bark(louder % 2 ? 'p6.uncle.a' : 'p6.uncle.b', p, { wait: false, ambient: true }); };
    row.o.poke = uncles.o.poke;
    d.sfx.song({ mode: 'phone', notes: 9, tempo: 150 });
    await d.say('p6.intro');

    // 1. One more song, three times; on the fourth the battery dies
    for (let i = 0; i < 4; i++) {
      await d.click([couple, phone]);
      await d.bark('p6.you.song', couple);
      if (i < 3) { d.sfx.song({ mode: 'phone', notes: 9, tempo: 150 }); hop(d, couple, 0.02, 0.5); await d.wait(1.2); }
    }
    d.sfx.stopSong();
    d.sfx.batteryDie();
    await phone.draw({ dead: true });
    await d.wait(0.6);
    d.sfx.thump();
    await staff.draw({ up: true });
    d.sfx.lightsOn();
    mood(d, 'noon', 0.4);
    await lights.draw({ bright: true });
    await d.bark('p6.staff', staff);
    await d.say('p6.lights');

    // 2. Keep dancing anyway, with no music at all
    phone.o.poke = (p, d) => d.sfx.tick();
    await d.click(couple);
    let sway = 0;
    const stopSway = d.stage.every(dt => { sway += dt; couple.spin = Math.sin(sway * 1.6) * 0.05; });
    await couple.draw({ closed: true });
    d.sfx.song({ mode: 'hum', notes: 18, tempo: 96 });
    mood(d, 'lamp', 3);
    lights.draw({ bright: false });
    await d.say('p6.dance');

    // 3. Promise every time: carry the little box to them
    await d.say('p6.promise');
    await d.rise(box);
    let gt = 0;
    const shimmer = d.stage.every(dt => { gt += dt; if (d.carried?.p !== box) box.glow = 0.08 + 0.07 * Math.sin(gt * 2.4); });
    await d.use(box, couple, { consume: false });
    shimmer();
    box.glow = 0;
    d.sfx.chime();
    await box.draw({ open: true });
    await d.bark('p6.you.every', couple);
    await d.bark('p6.person.every', couple);

    // 4. Name them: every breakfast, every argument, every Tuesday
    const vow = d.lines.prompt('p6.vow', d.voice.cue('p6.vow'), 1, [1, 3, 5]);
    const into = p => { d.sfx.sparkle(); hop(d, box, 0.03, 0.3); };
    await d.each([
      [menu, async () => { into(); hop(d, menu, 0.04, 0.4); vow.fill(1); }],
      [[uncles, row], async () => { into(); hop(d, row, 0.04, 0.4); vow.fill(3); }],
      [rota, async () => { into(); rota.poke(); vow.fill(5); }],
    ]);
    await d.wait(1.4);
    d.lines.clear();
    await d.wait(0.5);
    await d.say('p6.vow');
    await box.draw({ open: false });
    d.sfx.thump();
    stopSway();
    d.sfx.stopSong();
    await d.pageEnd();
  },
};
