// Act III — .  (One More Push, The Bottom of the Sky, Nobody Rings a Bell, Full Stop)
import { K, C, figure, tag, magnets, markArt, tabArt, cityArt, actTitle, toss, slideTo, moveTo, tiltTo, spinTo, pull, hop, flipCard, mood, shrink, flyUp, ease, lerp } from './lib.js';
import { personArt } from './act2.js';

const YOU = C.blue, PERSON = C.yellow, KID = C.gkid, SKIN = '#F3D9C0';

// You, grown up. A fixed box so the card keeps its size as the pose changes.
function youArt(s) {
  const f = figure({ body: YOU, hair: s.hair || 'short', h: 120, arms: s.arms || [14, 14], legs: s.legs || 'stand', eyes: s.eyes || 'open', mouth: s.mouth || 'smile', armLen: s.armLen || 1 });
  return { inner: f.inner + (s.extra ? s.extra(f.p) : ''), box: [-60, -164, 120, 167] };
}
// Your kid. Same trick.
function kidArt(s) {
  const f = figure({ kind: 'child', body: KID, hair: 'long', hairColor: '#5A4030', arms: s.arms || [165, 165], legs: s.up ? 'tuck' : 'stand', mouth: s.mouth || 'grin', eyes: s.up ? 'happy' : (s.eyes || 'open'), h: 100 });
  return { inner: f.inner, box: [-40, -118, 80, 121] };
}

export const act3 = {
  id: 'act3', title: 'Act III — .', kind: 'act',
  async run(d) {
    await d.spread({ mood: 'golden', age: 0.3, cues: [] });
    actTitle(d, 'III', ['a decision.', 'a goodbye you finally get to hear.']);
    // the question from Act II, still standing; then, quietly, it folds down to a full stop
    const q = await d.add({ id: 'actmark', art: () => markArt('?'), h: 0.62, x: 0.42, z: 0.05, hidden: true });
    const stop = await d.add({ id: 'stop', art: () => markArt('.'), h: 0.62 * 44 / 120, x: 0.42, z: 0.05, hidden: true });
    await d.wait(0.3);
    await d.rise(q, { dur: 1.0 });
    await d.click(q);
    const said = d.say('act3.change');
    await d.wait(1.4);
    d.sfx.fold();
    stop.setVisible(true);
    await Promise.all([q.flatten(1.4), stop.rise(1.4)]);
    q.setVisible(false);
    await said;
    await d.bark('act3.card', stop, { cls: 'soft' });
    await d.wait(0.8);
  },
};

// ------------------------------------------------------------------ Page 7 · One More Push
function cityWindowArt(s) {
  const city = cityArt(s.lit || 0);
  let inner = K.R(-136, -142, 272, 142, { fill: '#DCD3C2', sw: 1.6 });
  inner += K.R(-118, -128, 236, 112, { fill: '#232A47', sw: 2 });
  inner += K.star(-80, -112, 3) + K.star(40, -118, 2.5) + K.star(96, -104, 2.5);
  inner += K.G(city.inner, 'translate(0 -18)');
  inner += K.L(0, -128, 0, -16, { sw: 4, stroke: '#DCD3C2' }) + K.R(-126, -18, 252, 9, { fill: C.wood, sw: 1.3 });
  return { inner, box: [-138, -144, 276, 146] };
}
function wallClockArt() {
  let inner = K.L(0, -36, 0, 0, { sw: 2.4 }) + K.O(0, -60, 24, { fill: C.paper, sw: 2 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; inner += K.L(Math.sin(a) * 19, -60 - Math.cos(a) * 19, Math.sin(a) * 22, -60 - Math.cos(a) * 22, { sw: 1.4 }); }
  return { inner, box: [-28, -88, 56, 90] };
}
function handsArt() { return { inner: K.L(0, 0, 0, -16, { sw: 2.4 }) + K.L(0, 0, 11, 4, { sw: 2.4 }) + K.O(0, 0, 2.2, { fill: C.ink, sw: 0.5 }), box: [-4, -18, 18, 24] }; }
function coatChairArt() {
  let inner = K.L(-20, -92, -20, 0, { sw: 3 }) + K.L(20, -50, 20, 0, { sw: 3 }) + K.R(-26, -54, 52, 6, { fill: C.wood, sw: 1.3 }) + K.L(-20, -92, -20, -54, { sw: 4.5, stroke: C.wood });
  inner += K.P('M-32 -94 L-10 -94 L-2 -38 L-34 -34 Z', { fill: PERSON, sw: 1.4 }) + K.L(-21, -90, -17, -42, { sw: 1 }) + K.O(-15, -70, 1.6, { fill: C.ink, sw: 0.4 }) + K.O(-14, -58, 1.6, { fill: C.ink, sw: 0.4 });
  return { inner, box: [-38, -98, 66, 100] };
}
function sideTableArt() { return { inner: K.table(0, 0, 60, 40) + K.mug(18, -46, { fill: '#9FB8C8' }), box: [-34, -62, 68, 64] }; }
function magazineArt() {
  return { inner: K.R(-16, -24, 32, 24, { fill: '#E7C2C9', sw: 1.3 }) + K.R(-12, -20, 24, 8, { fill: '#FFFDF6', sw: 0.8 }) + K.O(-6, -16, 2.6, { fill: C.red, sw: 0.6 }) + K.L(-12, -8, 10, -8, { sw: 1, stroke: '#8E877C' }) + K.L(-12, -4, 6, -4, { sw: 1, stroke: '#8E877C' }), box: [-18, -26, 36, 28] };
}
function hospitalArt(s) {
  let inner = K.R(-88, -72, 8, 48, { fill: '#C8D3D6', sw: 1.3 });
  inner += K.R(-82, -38, 164, 14, { fill: '#EEF2F3', sw: 1.4 });
  inner += K.L(-72, -24, -72, -4, { sw: 2.6 }) + K.L(72, -24, 72, -4, { sw: 2.6 }) + K.O(-72, -2, 3, { fill: C.ink, sw: 0.5 }) + K.O(72, -2, 3, { fill: C.ink, sw: 0.5 });
  inner += K.lying(-78, -38, 156, PERSON, { hair: 'long', hairColor: '#7A4E2E', eyes: s.eyes || 'closed', mouth: s.mouth || 'flat', blanket: '#DCE6EA', sit: 12 });
  return { inner, box: [-92, -82, 184, 86] };
}
function reachArt(s) {
  let inner = K.L(0, 0, -30, 12, { sw: 10, stroke: C.ink }) + K.L(0, 0, -30, 12, { sw: 7.4, stroke: SKIN });
  if (s.held) inner += K.L(-64, 22, -40, 15, { sw: 10, stroke: C.ink }) + K.L(-64, 22, -40, 15, { sw: 7.4, stroke: YOU });
  inner += K.E(-36, 14, 8, 6.5, { fill: SKIN, sw: 1.3 });
  if (s.held) inner += K.E(-41, 16, 7, 6, { fill: '#EBCDB0', sw: 1.3 });
  return { inner, box: [-68, -8, 74, 34] };
}
function midwifeArt(s) {
  const f = figure({ body: C.midwife, hair: 'bun', hairColor: '#3C2C22', h: 116, arms: s.arms || [20, 20], mouth: s.mouth || 'smile' });
  return { inner: f.inner, box: [-60, -146, 120, 149] };
}
function bundleArt() {
  return { inner: K.E(4, -9, 16, 9, { fill: '#F4F1E8', sw: 1.3 }) + K.O(-13, -13, 8, { fill: SKIN, sw: 1.2 }) + K.face(-13, -13, 8, 'closed', 'smile'), box: [-23, -24, 44, 26] };
}

export const page7 = {
  id: 'p7', title: '7 · One More Push', kind: 'page',
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.32, cues: ['p7.hand', 'p7.brave', 'p7.hello', 'p7.end'], preload: ['p7.mw.push', 'p7.mw.breathe', 'p7.mw.again', 'p7.mw.omt', 'p7.person.coat', 'p7.person.mag'] });
    const win = await d.add({ id: 'city', art: cityWindowArt, state: { lit: 0 }, h: 0.42, x: -0.6, z: -0.47, fall: 'forward', hidden: true });
    const clock = await d.add({ id: 'clock', art: wallClockArt, h: 0.24, x: -1.06, z: -0.3, hidden: true });
    const hands = await d.add({ id: 'hands', parent: clock, atArt: [0, -60], art: handsArt, pivot: [0, 0], h: 0.05, depth: 0.006, click: false });
    const chair = await d.add({ id: 'coat', art: coatChairArt, h: 0.34, x: -0.96, z: 0.06, hidden: true });
    const table = await d.add({ id: 'table', art: sideTableArt, h: 0.2, x: -0.4, z: 0.08, hidden: true });
    const mag = await d.add({ id: 'magazine', parent: table, atArt: [-12, -46], art: magazineArt, h: 0.085, depth: 0.008 });
    const you = await d.add({ id: 'you', art: youArt, state: {}, h: 0.62, x: 0.1, z: 0.1, ax: 0, hidden: true });
    const bed = await d.add({ id: 'bed', art: hospitalArt, state: {}, h: 0.31, x: 0.62, z: 0.02, hidden: true });
    const hand = await d.add({ id: 'hand', parent: bed, atArt: [-64, -50], art: reachArt, state: {}, pivot: [0, 0], h: 0.125, depth: 0.014 });
    const baby = await d.add({ id: 'baby', parent: bed, atArt: [-36, -50], art: bundleArt, h: 0.095, depth: 0.02, hidden: true });
    const midwife = await d.add({ id: 'midwife', art: midwifeArt, state: {}, h: 0.56, x: 1.04, z: -0.12, ax: 0, hidden: true, poke: (p, d) => d.sfx.tick() });
    await d.rise([win, clock, chair, table, you, bed, midwife]);

    // the clock forgets how to count
    let ct = 0;
    const stopClock = d.stage.every(dt => { ct += dt; hands.spin -= dt * (0.4 + 3 * Math.max(0, Math.sin(ct * 0.7))); });
    // the hand keeps reaching for you
    let reaching = true, rt = 0;
    const stopReach = d.stage.every(dt => { rt += dt; if (reaching && rt > 3.5) { rt = 0; hand.poke(); } });

    // 1. Give them what they need
    const at = [-72, -80];
    for (;;) {
      const r = await d.race([d.click(chair), d.click(mag), d.click([you, hand])]);
      if (r.i === 0) {
        d.sfx.fold();
        await hop(d, chair, 0.05, 0.4);
        await d.bark('p7.person.coat', bed, { at });
      } else if (r.i === 1) {
        d.sfx.whoosh(true);
        await d.stage.animate(0.7, t => { mag.lift = Math.sin(Math.PI * t) * 0.14; mag.spin = t * Math.PI * 2; }, ease.linear);
        mag.spin = 0; d.sfx.thump();
        await d.bark('p7.person.mag', bed, { at });
      } else break;
    }
    reaching = false;
    stopReach();
    d.sfx.pop();
    await slideTo(d, you, 0.07, 0, 0.5);
    await Promise.all([you.draw({ arms: [14, 78] }), hand.draw({ held: true })]);
    d.sfx.heart(); hand.poke();
    await d.say('p7.hand');

    // 2. Push: hold the hand on "Push", let go on "Breathe"
    const squeeze = h => {
      let t = 0;
      const stop = d.stage.every(dt => { t += dt; if (t > 0.8) { t = 0; hand.poke(); bed.poke(); d.sfx.heart(); } });
      h.released.then(stop);
    };
    let pushes = 0;
    while (pushes < 2) {
      await midwife.draw({ arms: [75, 75], mouth: 'o' });
      await d.bark('p7.mw.push', midwife, { cls: 'shout' });
      const r = await d.race([d.hold(hand), d.wait(7)]);
      if (r.i === 1) { await d.bark('p7.mw.again', midwife); continue; }
      const h = r.v;
      squeeze(h);
      await bed.draw({ eyes: 'closed', mouth: 'groan' });
      await Promise.race([h.released, d.wait(2.2)]);
      await midwife.draw({ arms: [20, 20], mouth: 'smile' });
      await d.bark('p7.mw.breathe', midwife, { cls: 'soft' });
      await h.released;
      d.sfx.breath(false, 1.4);
      await bed.draw({ eyes: 'closed', mouth: 'flat' });
      pushes++;
      if (pushes < 2) await d.wait(0.6);
    }
    await midwife.draw({ arms: [75, 75], mouth: 'o' });
    await d.bark('p7.mw.omt', midwife, { cls: 'shout' });

    // 3. One more: hold on
    const h = await d.hold(hand);
    squeeze(h);
    await bed.draw({ eyes: 'closed', mouth: 'groan' });
    let lit = 0;
    const lighting = (async () => {
      await d.wait(2.5);
      while (lit < 130) { lit += 13; await win.draw({ lit }); await d.wait(0.45); }
    })();
    await d.say('p7.brave');
    await lighting;
    await Promise.race([h.released, d.wait(1.5)]);
    mood(d, 'morning', 1.2);
    d.sfx.chime();
    baby.fold = 1; baby.setVisible(true);
    await Promise.all([baby.rise(0.6), bed.draw({ eyes: 'happy', mouth: 'smile' }), midwife.draw({ arms: [20, 20], mouth: 'grin' })]);
    await d.click(baby);
    d.sfx.laughTiny();
    hop(d, baby, 0.02, 0.4);
    await d.say('p7.hello');
    await d.say('p7.end');
    stopClock();
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 8 · The Bottom of the Sky
function fridgeArt() { return { inner: K.fridge(-30, -110, 60, 110), box: [-32, -112, 64, 114] }; }
function wheelArt(s) { return { inner: K.L(0, -30, 0, 0, { sw: 2.4 }) + K.seasonWheel(0, -52, s.season || 0, 20), box: [-24, -84, 48, 86] }; }
function oldDoorArt() { return { inner: K.door(-26, -96, 52, 96, { open: false, fill: '#B9A27E' }) + K.creak(30, -60), box: [-28, -98, 74, 100] }; }
function kitchenTableArt() { return { inner: K.table(0, 0, 110, 44), box: [-58, -52, 116, 54] }; }
function windowArt8() {
  return { inner: K.R(-90, -120, 180, 120, { fill: '#EADBC2', sw: 1.6 }) + K.windowFrame(-60, -106, 120, 80, { pane: C.sky, cloudy: true }) + K.R(-68, -28, 136, 7, { fill: C.wood, sw: 1.3 }), box: [-92, -122, 184, 124] };
}
function lampArt() {
  return { inner: K.L(0, -120, 0, 0, { sw: 2.4 }) + K.R(-14, 0, 28, 4, { fill: C.ink, sw: 1 }) + K.P('M-9 -120 L9 -120 L18 -100 L-18 -100 Z', { fill: C.yellow, sw: 1.4 }), box: [-20, -122, 40, 128] };
}
// A form in triplicate from your back: boxes, lines, and a big red stamp.
function formArt() {
  return { inner: K.R(-16, -44, 32, 44, { fill: '#FFFDF6', sw: 1.2 }) + K.R(-11, -40, 22, 6, { fill: '#E9E1CF', sw: 0.6 }) + K.L(-11, -24, 11, -24, { sw: 0.9, stroke: C.pencil }) + K.L(-11, -18, 8, -18, { sw: 0.9, stroke: C.pencil }) + K.L(-11, -12, 11, -12, { sw: 0.9, stroke: C.pencil }) + K.R(4, -8, 8, 5, { fill: 'none', sw: 0.8 }) +
    `<circle cx="-5" cy="-29" r="6" fill="none" stroke="${C.red}" stroke-width="1.6" transform="rotate(-14 -5 -29)"/><path d="M-8 -29 L-2 -29" stroke="${C.red}" stroke-width="1.4"/>`,
    box: [-18, -46, 36, 48] };
}
function groanArt(s) {
  const inner = K.bubble(-58, -50, 116, 40, 18, 0, { fill: s.open ? '#FFFDF6' : '#EFE5D1' });
  // closed, it's just a long groan; open, there's a yes inside it
  const groanLine = s.open ? '' : K.PL('M-40 -30 q5 -7 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t8 0', { sw: 2.4, stroke: '#6B645A' });
  const labels = s.open ? [{ t: 'YES', x: 0, y: -30, size: 22, weight: 800, color: C.red }] : [];
  return { inner: inner + groanLine, box: [-60, -52, 120, 54], labels };
}

export const page8 = {
  id: 'p8', title: '8 · The Bottom of the Sky', kind: 'page',
  async run(d) {
    await d.spread({ mood: 'morning', age: 0.36, cues: ['p8.intro', 'p8.up', 'p8.lying1', 'p8.lying2', 'p8.complaint', 'p8.end'], preload: ['p8.kid', 'p8.you.yes', 'p8.you.last1', 'p8.you.last2', 'p8.you.notnow', 'p8.you.groan'] });
    const fridge = await d.add({ id: 'fridge', art: fridgeArt, h: 0.46, x: -1.0, z: -0.02, hidden: true });
    const yesMag = await d.add({ id: 'yes-magnets', parent: fridge, atArt: [0, -64], art: () => magnets('YES'), h: 0.07, depth: 0.008 });
    const wheel = await d.add({ id: 'wheel', art: wheelArt, state: { season: 0 }, h: 0.22, x: -0.64, z: -0.34, hidden: true, poke: (p, d) => d.sfx.tick() });
    const door = await d.add({ id: 'door', art: oldDoorArt, h: 0.34, x: -0.28, z: -0.26, hidden: true, poke: (p, d) => d.sfx.creak(1.0, 0.9) });
    const table = await d.add({ id: 'table', art: kitchenTableArt, h: 0.22, x: -0.56, z: 0.1, hidden: true });
    const bills = await d.add({ id: 'bills', parent: table, atArt: [-38, -50], art: () => ({ inner: K.bills(0, 0), box: [-16, -14, 32, 16] }), h: 0.065, depth: 0.006, hidden: true, poke: (p, d) => d.sfx.crumple() });
    const phone = await d.add({ id: 'phone', parent: table, atArt: [-8, -50], art: s => ({ inner: K.phone(0, 0, { ringing: !!s.ringing }), box: [-28, -26, 56, 28] }), state: { ringing: true }, h: 0.115, depth: 0.009, hidden: true });
    const yesCard = await d.add({ id: 'yes-card', parent: table, atArt: [30, -52], art: () => tag('YES', { w: 40, h: 20, size: 14, color: C.red }), h: 0.08, depth: 0.004, hidden: true });
    const laptop = await d.add({ id: 'laptop', parent: table, atArt: [30, -50], art: s => ({ inner: K.laptop(0, 0, { open: s.open !== false }), box: [-20, -28, 40, 30] }), state: { open: true }, h: 0.122, depth: 0.012, hidden: true });
    const win = await d.add({ id: 'window', art: windowArt8, h: 0.4, x: 0.55, z: -0.47, fall: 'forward', hidden: true });
    const lamp = await d.add({ id: 'lamp', art: lampArt, h: 0.5, x: 1.0, z: -0.04, hidden: true });
    const you = await d.add({ id: 'you', art: youArt, state: { arms: [168, 168] }, h: 0.7, x: 0.48, z: 0.12, ax: 0, hidden: true });
    const kid = await d.add({ id: 'kid', parent: you, atArt: [0, -128], art: kidArt, state: {}, h: 0.3, ax: 0, depth: 0.012 });
    const form = await d.add({ id: 'form', parent: you, atArt: [30, -88], art: formArt, h: 0.12, depth: -0.006, hidden: true });
    const groan = await d.add({ id: 'groan', parent: you, atArt: [-64, -112], art: groanArt, state: {}, h: 0.13, depth: 0.016, hidden: true });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ icon: 'up' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true });
    await d.rise([fridge, wheel, door, table, win, lamp, you]);
    tab.setVisible(true);
    await d.say('p8.intro');

    // found it: the yes floats up out of the book, and you say it
    const giveYes = async (from) => {
      const row = d.lines.words([]);
      d.sfx.pop();
      const fly = flyUp(d, from, row, 'YES', { cls: 'yes' });
      from.setVisible(false);
      await fly;
      d.sfx.sparkle();
      await d.bark('p8.you.yes', you, { cls: 'shout' });
    };
    const throwKid = async (height, dur) => {
      await d.click(tab);
      const back = await pull(d, tab, 0.07, dur);
      await kid.draw({ up: true });
      await toss(d, kid, { height, up: 0.9 + dur, hang: 0.35, down: 0.8 });
      await kid.draw({ up: false });
      back();
    };
    const season = async (s) => { await flipCard(d, wheel, { season: s }); hop(d, wheel, 0.03, 0.3); };

    // Spring: the fridge spells it out
    await d.bark('p8.kid', kid, { cls: 'shout' });
    await d.click(yesMag);
    await hop(d, yesMag, 0.04, 0.3);
    await giveYes(yesMag);
    const up = d.say('p8.up');
    await d.wait(1.0);
    await throwKid(0.55, 0.35);
    await up;
    await d.bark('p8.you.last1', you);
    await d.say('p8.lying1');

    // Autumn: the kitchen fills up, and the yes is behind the work
    await season(2);
    mood(d, 'afternoon', 2);
    for (const p of [bills, phone, laptop, yesCard]) p.setVisible(true);
    d.sfx.pop();
    let ringing = true, rg = 2.5;
    const stopRing = d.stage.every(dt => { rg += dt; if (ringing && rg > 3.2) { rg = 0; d.sfx.ring(1); phone.poke(); } });
    phone.o.poke = async (p, d) => {
      if (!ringing) { d.sfx.tick(); return; }
      ringing = false;
      await p.draw({ ringing: false });
      await d.bark('p8.you.notnow', you);
    };
    laptop.o.poke = (p, d) => d.sfx.tick();
    await d.bark('p8.kid', kid, { cls: 'shout' });
    await d.click(laptop);
    d.sfx.fold();
    await laptop.draw({ open: false });
    await d.click(yesCard);
    await giveYes(yesCard);
    await throwKid(0.44, 0.7);
    await d.bark('p8.you.last2', you);
    await d.say('p8.lying2');

    // Winter: no yes anywhere, except in the groan
    await season(3);
    mood(d, 'golden', 2);
    ringing = false;
    stopRing();
    await d.bark('p8.kid', kid, { cls: 'shout' });
    form.fold = 1; form.setVisible(true);
    d.sfx.pop();
    await form.rise(0.5);
    await d.click(form);
    d.sfx.crumple();
    await shrink(d, form, 0.4);
    await d.say('p8.complaint');
    d.sfx.creak(1.1, 0.85);
    await you.draw({ arms: [168, 168], mouth: 'groan', eyes: 'closed' });
    await d.bark('p8.you.groan', you);
    await you.draw({ arms: [168, 168] });
    groan.fold = 1; groan.setVisible(true);
    await groan.rise(0.5);
    await d.click(groan);
    d.sfx.fold();
    await flipCard(d, groan, { open: true });
    await d.click(groan);
    await giveYes(groan);
    await throwKid(0.42, 0.9);
    await d.say('p8.end');
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 9 · Nobody Rings a Bell
const ROAD = { cx: 0, cz: -0.1, rx: 1.14, rz: 0.15 };
const roadZ = x => ROAD.cz - ROAD.rz * Math.sqrt(Math.max(0, 1 - (x / ROAD.rx) ** 2));
function roadPrint(ctx, { xy }) {
  const pts = [];
  for (let a = 0; a <= 360; a += 3) { const r = a * Math.PI / 180; pts.push(xy(ROAD.cx + ROAD.rx * Math.cos(r), ROAD.cz + ROAD.rz * Math.sin(r))); }
  const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  ctx.save();
  ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = 'rgba(46,42,38,0.55)'; ctx.lineWidth = 92; ctx.stroke();
  path(); ctx.strokeStyle = '#CFC6B4'; ctx.lineWidth = 84; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(255,253,246,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([26, 26]); ctx.stroke();
  ctx.restore();
}
function runnerArt(s) {
  const legs = s.legs || 'stand';
  const aim = s.torch && s.beam;
  const f = figure({ body: YOU, hair: 'short', h: 120, arms: s.arms || (legs === 'run' ? [40, 30] : aim ? [14, 84] : [14, 14]), legs, mouth: s.mouth || 'smile', eyes: s.eyes || 'open' });
  let inner = f.inner;
  if (s.torch) { const [hx, hy] = f.p.handR; inner += K.torch(hx + 2, hy, aim ? -6 : 72, { beam: aim, len: 46 }); }
  return { inner, box: [-60, -150, aim ? 160 : 120, 153] };
}
function slideArt() {
  return { inner: K.ladder(-30, -64, 0) + K.PL('M-24 -64 Q2 -50 14 -26 Q22 -8 42 -4', { sw: 10, stroke: C.ink }) + K.PL('M-24 -64 Q2 -50 14 -26 Q22 -8 42 -4', { sw: 7, stroke: C.red }) + K.L(-40, -64, -22, -64, { sw: 2.4 }), box: [-44, -70, 92, 72] };
}
function cerealArt() {
  let inner = K.R(-38, -72, 36, 56, { fill: C.yellow, sw: 1.4 }) + K.O(-20, -50, 9, { fill: C.red, sw: 1.1 }) + K.L(-32, -30, -8, -30, { sw: 1, stroke: '#8E877C' });
  inner += K.P('M-6 -22 Q16 4 38 -22 Z', { fill: '#E9EEF0', sw: 1.4 });
  for (const [x, y] of [[4, -24], [12, -26], [20, -24], [27, -25]]) inner += K.O(x, y, 2.6, { fill: '#D9A35A', sw: 0.7 });
  inner += K.L(24, -26, 40, -46, { sw: 2.4 });
  return { inner, box: [-42, -76, 86, 78] };
}
function birdsArt() {
  let inner = K.R(-40, -90, 80, 80, { fill: '#F3C9A0', sw: 1.6 }) + K.P('M-26 -10 A26 26 0 0 1 26 -10 Z', { fill: C.glow, sw: 1.2 }) + K.R(-40, -50, 80, 40, { fill: 'rgba(244,190,140,0.35)', sw: 0 });
  inner += K.PL('M-22 -64 q5 -5 10 0 q5 -5 10 0', { sw: 1.6 }) + K.PL('M6 -76 q4 -4 8 0 q4 -4 8 0', { sw: 1.4 });
  inner += K.L(0, -90, 0, -10, { sw: 1.4 }) + K.L(-40, -50, 40, -50, { sw: 1.4 }) + K.R(-46, -12, 92, 6, { fill: C.wood, sw: 1.2 });
  return { inner, box: [-48, -92, 96, 94] };
}
function carArt(s) {
  let inner = K.car(0, -12, { glovebox: !!s.glovebox });
  if (!s.carried) inner += K.O(-10, -40, 6.5, { fill: SKIN, sw: 1.1 }) + K.hairShape(-10, -40, 6.5, 'short', C.hair) + K.face(-10, -40, 6.5, 'wink', 'smile');
  const dad = figure({ body: C.dad, hair: 'short', h: 92, arms: s.carried ? [70, 70] : [14, 14], mouth: 'smile' });
  inner += K.G(dad.inner, 'translate(86 0)');
  if (s.carried) inner += K.G(K.O(0, 0, 7, { fill: SKIN, sw: 1.1 }) + K.hairShape(0, 0, 7, 'short', C.hair) + K.face(0, 0, 7, 'closed', 'smile') + K.E(10, 6, 12, 6, { fill: YOU, sw: 1.1 }), 'translate(80 -58)');
  return { inner, box: [-66, -104, 200, 108] };
}
function torchArt() { return { inner: K.torch(0, 0, -20), box: [-12, -10, 26, 18] }; }
function calendarArt() {
  let inner = K.R(-22, -44, 44, 44, { fill: '#FFFDF6', sw: 1.3, rx: 2 }) + K.R(-22, -44, 44, 10, { fill: C.red, sw: 1.3, rx: 2 });
  inner += K.O(-10, -45, 2.4, { fill: '#FFFDF6', sw: 1 }) + K.O(10, -45, 2.4, { fill: '#FFFDF6', sw: 1 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) inner += K.O(-16 + c * 8, -27 + r * 7.5, 1.4, { fill: '#B3AB9D', stroke: 'none', sw: 0 });
  inner += `<ellipse cx="0" cy="-12" rx="5.6" ry="4.6" fill="none" stroke="${C.ink}" stroke-width="1.5" transform="rotate(-8 0 -12)"/>`;
  return { inner, box: [-24, -50, 48, 52] };
}
function youngestArt() {
  const a = figure({ body: '#8E7CA0', hair: 'temples', h: 100, mouth: 'smile' }), b = figure({ body: '#A0583B', hair: 'long', hairColor: '#5C4433', h: 96, mouth: 'smile' });
  const kid = figure({ kind: 'child', body: YOU, hair: 'short', h: 46, arms: [150, 150], mouth: 'grin', eyes: 'happy' });
  const hat = K.P('M-6 -48 L6 -48 L0 -64 Z', { fill: C.red, sw: 1 });
  return { inner: K.G(a.inner, 'translate(-34 0)') + K.G(b.inner, 'translate(34 0)') + kid.inner + hat, box: [-70, -124, 140, 127] };
}
function monstersArt(s) {
  const b = K.bed(0, 0, 150, { head: 'left' });
  let inner = K.E(0, -4, 64, 7, { fill: '#2F2A35', sw: 1 });
  if (!s.lit) inner += K.O(-12, -5, 2.2, { fill: '#F6D77A', sw: 0.6 }) + K.O(-4, -5, 2.2, { fill: '#F6D77A', sw: 0.6 });
  else inner += `<path d="M-80 -6 L10 -14 L10 4 Z" fill="rgba(246,215,122,0.6)"/>`;
  inner += b.s + K.lying(-70, b.top + 2, 132, KID, { eyes: 'open', mouth: s.lit ? 'smile' : 'o', blanket: '#C7DCCF', sit: 14 });
  return { inner, box: [-82, -64, 164, 66] };
}
function handholdArt() {
  const a = figure({ body: YOU, hair: 'short', h: 110, arms: [14, 38], mouth: 'smile' });
  const k = figure({ kind: 'child', body: KID, hair: 'long', hairColor: '#5A4030', h: 66, arms: [38, 14], mouth: 'smile' });
  return { inner: K.G(a.inner, 'translate(-26 0)') + K.G(k.inner, 'translate(28 0)'), box: [-70, -128, 130, 131] };
}
function storyArt(s) {
  const b = K.bed(0, 0, 150, { head: 'left' });
  let inner = b.s;
  if (s.torch) {
    inner += K.E(-40, b.top - 8, 44, 22, { fill: 'rgba(246,215,122,0.55)', sw: 0 });
    inner += K.blanketOver(-74, 74, b.top - 10, { fill: '#C7DCCF', bump: 22 });
    inner += K.littleBook(-36, b.top - 14, 26) + K.torch(-56, b.top - 10, -10, { beam: true, len: 30 });
  } else {
    inner += K.lying(-70, b.top + 2, 132, KID, { eyes: 'open', mouth: s.mouth || 'flat', blanket: '#C7DCCF', sit: 18 }) + K.littleBook(-24, b.top - 30, 34);
  }
  return { inner, box: [-82, -80, 164, 82] };
}
function swingArt() { return { inner: K.swingFrame(0, 0, -104), box: [-46, -110, 92, 112] }; }
function seatArt() {
  const k = figure({ kind: 'child', body: KID, hair: 'long', hairColor: '#5A4030', h: 44, arms: [172, 172], armLen: 0.9, legs: 'sit', mouth: 'grin', eyes: 'happy' });
  return { inner: K.L(-10, 0, -10, 70, { sw: 1.4 }) + K.L(10, 0, 10, 70, { sw: 1.4 }) + K.G(k.inner, 'translate(0 76)') + K.R(-14, 68, 28, 4, { fill: C.wood, sw: 1.1 }), box: [-20, -2, 40, 84] };
}
function benchArt() { return { inner: K.bench(0, 0, 60), box: [-34, -36, 68, 38] }; }
function drawersArt(s) { return { inner: K.drawers(0, 0, { open: s.open ?? 1, w: 62, h: 78 }), box: [-40, -82, 80, 84] }; }
function telephoneArt(s) { return { inner: K.table(0, 0, 54, 34) + K.telephone(0, -40, { ringing: !!s.ringing, lifted: !!s.lifted }), box: [-44, -78, 88, 80] }; }

export const page9 = {
  id: 'p9', title: '9 · Nobody Rings a Bell', kind: 'page',
  async run(d) {
    const cues = ['p9.intro', 'p9.slide', 'p9.cereal', 'p9.birds', 'p9.car', 'p9.youngest', 'p9.monsters', 'p9.handhold', 'p9.story', 'p9.swing', 'p9.run', 'p9.kiddo', 'p9.called'];
    await d.spread({ mood: 'afternoon', age: 0.42, cues, preload: ['p9.kid.read', 'p9.dad.kiddo'], left: { draw: roadPrint }, right: { draw: roadPrint } });
    const X = i => -1.02 + i * 0.204;
    const Z = -0.42;
    let layer = 1;
    const pop = (o) => d.add(Object.assign({ z: Z, fall: 'forward', hidden: true, layer: layer++ }, o));
    const slide = await pop({ id: 'slide', art: slideArt, h: 0.2, x: X(0) });
    const cereal = await pop({ id: 'cereal', art: cerealArt, h: 0.2, x: X(1) });
    const birds = await pop({ id: 'birds', art: birdsArt, h: 0.22, x: X(2) });
    const car = await pop({ id: 'car', art: carArt, state: {}, h: 0.25, x: X(3) + 0.04 });
    const torch = await d.add({ id: 'torch', parent: car, atArt: [44, -30], art: torchArt, h: 0.04, depth: 0.012, hidden: true });
    const youngest = await pop({ id: 'youngest', art: youngestArt, h: 0.24, x: X(4) + 0.02 });
    const monsters = await pop({ id: 'monsters', art: monstersArt, state: {}, h: 0.2, x: X(5) });
    const handhold = await pop({ id: 'handhold', art: handholdArt, h: 0.24, x: X(6) });
    const story = await pop({ id: 'story', art: storyArt, state: {}, h: 0.21, x: X(7) });
    const swing = await pop({ id: 'swing', art: swingArt, h: 0.27, x: X(8) });
    const seat = await d.add({ id: 'seat', parent: swing, atArt: [0, -104], art: seatArt, pivot: [0, 0], h: 0.2, depth: 0.01 });
    const bench = await d.add({ id: 'bench', art: benchArt, h: 0.09, x: X(8) - 0.12, z: -0.05, hidden: true, layer: layer++ });
    const drawers = await pop({ id: 'drawers', art: drawersArt, state: { open: 1 }, h: 0.24, x: X(9) });
    const nextWeek = await d.add({ id: 'nextweek', parent: drawers, atArt: [0, -58], art: calendarArt, h: 0.07, depth: 0.014, hidden: true });
    const tele = await pop({ id: 'telephone', art: telephoneArt, state: {}, h: 0.2, x: X(10) });
    const runner = await d.add({ id: 'runner', art: runnerArt, state: {}, h: 0.24, x: X(0) - 0.12, z: roadZ(X(0) - 0.12), ax: 0, hidden: true, layer: 20, poke: (p, d) => { d.sfx.poke(); hop(d, p, 0.012, 0.25); } });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ icon: 'run' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true, poke: (p, d) => { d.sfx.fold(); runner.poke(); } });
    await d.rise([runner]);
    tab.setVisible(true);
    await d.say('p9.intro');

    // one click, one footstep, one line
    let rx = runner.root.position.x;
    const runTo = async (x, dur = 0.9) => {
      await runner.draw({ legs: 'run' });
      const x0 = rx;
      let steps = 0;
      await d.stage.animate(dur, t => {
        rx = lerp(x0, x, t);
        runner.root.position.x = rx; runner.root.position.z = roadZ(rx);
        runner.lift = Math.abs(Math.sin(t * Math.PI * 4)) * 0.012;
        const s = Math.floor(t * 4); if (s > steps) { steps = s; d.sfx.poke(); }
      }, ease.inOut);
      runner.lift = 0;
      await runner.draw({ legs: 'stand' });
    };
    const go = async (i) => { await d.click([runner, tab]); await runTo(X(i) - 0.12); };
    const arrive = async (p) => { p.setVisible(true); d.sfx.pop(); await p.rise(0.6); };
    const leave = async (p) => { await d.flatten(p); p.setVisible(false); };
    const simple = async (i, p, cue) => { await go(i); await arrive(p); await d.say(cue); await leave(p); };

    await simple(0, slide, 'p9.slide');
    await simple(1, cereal, 'p9.cereal');
    await simple(2, birds, 'p9.birds');

    // the car: carried in anyway
    await go(3);
    mood(d, 'golden', 2);
    await arrive(car);
    await d.click(car);
    d.sfx.fold();
    await car.draw({ carried: true });
    await d.say('p9.car');
    d.sfx.thump();
    await car.draw({ carried: true, glovebox: true });
    torch.setVisible(true);
    await hop(d, torch, 0.03, 0.3);
    await d.click(torch);
    d.sfx.pop();
    torch.setVisible(false);
    await runner.draw({ torch: true });
    runner.poke();
    await leave(car);

    await simple(4, youngest, 'p9.youngest');

    // the monsters: shine the torch under the bed
    await go(5);
    mood(d, 'lamp', 2);
    await arrive(monsters);
    await d.click([monsters, runner]);
    d.sfx.tick();
    await runner.draw({ beam: true });
    await monsters.draw({ lit: true });
    await d.say('p9.monsters');
    await runner.draw({ beam: false });
    await leave(monsters);
    mood(d, 'afternoon', 2);

    await simple(6, handhold, 'p9.handhold');

    // the story: they can read it themselves
    await go(7);
    mood(d, 'lamp', 2);
    await arrive(story);
    await d.click(story);
    await d.bark('p9.kid.read', story);
    // so you hand over the torch
    await d.click([story, runner]);
    d.sfx.fold();
    await runner.draw({ torch: false });
    await story.draw({ torch: true });
    await d.say('p9.story');
    await leave(story);
    mood(d, 'afternoon', 2);

    // the swing: push, push, and then just watch
    await go(8);
    await arrive(swing);
    let amp = 0, sw = 0;
    const stopSwing = d.stage.every(dt => { sw += dt; amp *= Math.pow(0.97, dt * 10); seat.spin = Math.sin(sw * 2.6) * amp; });
    for (let i = 0; i < 2; i++) {
      await d.click([swing, seat]);
      d.sfx.whoosh(true);
      amp = Math.min(0.5, amp + 0.25);
      runner.poke();
    }
    // they pump their own legs now; your hands push air
    const keep = d.stage.every(() => { amp = Math.max(amp, 0.42); });
    swing.o.poke = seat.o.poke = (p, d) => { d.sfx.whoosh(false); runner.poke(); };
    bench.setVisible(true);
    await bench.rise(0.5);
    await d.click(bench);
    await runner.draw({ legs: 'sit' });
    rx = X(8) - 0.12;
    await moveTo(d, runner, rx, -0.07, 0.6);
    await d.say('p9.swing');
    keep(); stopSwing();
    seat.spin = 0;
    await d.flatten([swing, bench]);
    swing.setVisible(false); bench.setVisible(false);
    runner.root.position.z = roadZ(rx);
    await runner.draw({ legs: 'stand' });

    // the run: the road speeds up, and a drawer closes in another room
    await d.click([runner, tab]);
    await runTo(X(9) - 0.12, 0.5);
    await arrive(drawers);
    d.sfx.thump();
    await drawers.draw({ open: -1 });
    await runner.draw({ legs: 'stand', mouth: 'groan', eyes: 'closed' });
    runner.spin = -0.08;
    await d.click(drawers);
    d.sfx.fold();
    await drawers.draw({ open: 1 });
    nextWeek.fold = 1; nextWeek.setVisible(true);
    await nextWeek.rise(0.5);
    await d.click(nextWeek);
    await d.stage.animate(1.2, t => { nextWeek.lift = 0.05 * t; nextWeek.body.scale.setScalar(1 - 0.6 * t); }, ease.out);
    nextWeek.setVisible(false);
    await d.say('p9.run');
    await leave(drawers);
    runner.spin = 0;
    await runner.draw({ legs: 'stand', mouth: 'smile' });

    // the phone: nothing to solve, on purpose
    await go(10);
    mood(d, 'lamp', 3);
    await arrive(tele);
    await tele.draw({ ringing: true });
    let ring = true, rt = 2;
    const stopRing = d.stage.every(dt => { rt += dt; if (ring && rt > 2.6) { rt = 0; d.sfx.ring(2); tele.poke(); } });
    await d.click(tele);
    ring = false; stopRing();
    await tele.draw({ ringing: false, lifted: true });
    await d.bark('p9.dad.kiddo', tele, { cls: 'soft' });
    await d.say('p9.kiddo');
    await tele.draw({ ringing: false, lifted: false });
    await leave(tele);
    tele.clickable = false;
    await d.say('p9.called');
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 10 · Full Stop
function glowArt() {
  return { inner: `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#F6D77A" stop-opacity="0"/><stop offset="0.5" stop-color="#F6D77A" stop-opacity="0.95"/><stop offset="1" stop-color="#F6D77A" stop-opacity="0"/></linearGradient></defs><rect x="-14" y="-200" width="28" height="200" fill="url(#g)"/>`, box: [-14, -200, 28, 200], cut: { margin: 0 } };
}
function foldSceneArt() {
  const dad = figure({ body: C.dad, hair: 'short', h: 110, arms: [40, 40], legs: 'bend', mouth: 'smile' });
  const kid = figure({ kind: 'child', body: YOU, hair: 'short', h: 56, arms: [20, 20], mouth: 'smile' });
  return { inner: dad.inner + K.G(kid.inner, 'translate(30 0)'), box: [-60, -136, 130, 139] };
}
function kitchenTable10() { return { inner: K.table(0, 0, 100, 42), box: [-54, -50, 108, 52] }; }
function window10() {
  return { inner: K.R(-90, -120, 180, 120, { fill: '#EADBC2', sw: 1.6 }) + K.windowFrame(-60, -106, 120, 80, { pane: '#F2C79A' }) + K.R(-68, -28, 136, 7, { fill: C.wood, sw: 1.3 }), box: [-92, -122, 184, 124] };
}

export const page10 = {
  id: 'p10', title: '10 · Full Stop', kind: 'page',
  async run(d) {
    await d.spread({ mood: 'golden', age: 0.46, cues: ['p10.intro', 'p10.knees', 'p10.fold', 'p10.lift', 'p10.hold1', 'p10.hold2', 'p10.hold3', 'p10.down', 'p10.stop'], preload: ['p10.kid'] });
    const table = await d.add({ id: 'table', art: kitchenTable10, h: 0.2, x: -0.62, z: 0.02, hidden: true });
    const mugDown = await d.add({ id: 'mug-down', parent: table, atArt: [20, -48], art: () => ({ inner: K.mug(0, 0), box: [-8, -14, 22, 16] }), h: 0.06, depth: 0.008, hidden: true });
    const win = await d.add({ id: 'window', art: window10, h: 0.4, x: 0.6, z: -0.47, fall: 'forward', hidden: true });
    const lamp = await d.add({ id: 'lamp', art: lampArt, h: 0.5, x: 1.02, z: -0.06, hidden: true });
    const you = await d.add({ id: 'you', art: youArt, state: { hair: 'temples', arms: [14, 60] }, h: 0.72, x: 0.46, z: 0.12, ax: 0, hidden: true });
    const mug = await d.add({ id: 'mug', parent: you, atArt: [50, -70], art: () => ({ inner: K.mug(0, 0), box: [-8, -14, 22, 16] }), h: 0.065, depth: 0.012 });
    const kidUp = await d.add({ id: 'kid-up', parent: you, atArt: [0, -132], art: kidArt, state: {}, h: 0.32, ax: 0, depth: 0.012, hidden: true });
    const kid = await d.add({ id: 'kid', art: kidArt, state: {}, h: 0.34, x: -1.0, z: 0.14, ax: 0, hidden: true, poke: (p, d) => d.sfx.laughTiny() });
    const glow = await d.add({ id: 'fold', art: glowArt, h: 0.55, x: 0, z: 0.1, flatClick: true, hidden: true, layer: 1 });
    const scene = await d.add({ id: 'fold-scene', art: foldSceneArt, h: 0.12, x: 0, z: -0.14, hidden: true, click: false });
    const tab = await d.add({ id: 'tab', art: () => tabArt({ icon: 'up' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true });
    const dot = await d.add({ id: 'dot', art: () => markArt('.'), h: 0.13, x: 0.14, z: 0.22, hidden: true });
    await d.rise([table, win, lamp, you, kid]);
    tab.setVisible(true);

    // the kid comes running across the kitchen, arms up
    const intro = d.say('p10.intro');
    await d.wait(3.5);
    d.sfx.pushes();
    await moveTo(d, kid, 0.12, 0.16, 2.4, ease.inOut);
    await intro;
    await d.bark('p10.kid', kid, { cls: 'shout' });

    // 1. Get ready: mug down, knees bent
    let knees = false;
    await d.each([
      [mug, async () => { d.sfx.tick(); mug.setVisible(false); mugDown.setVisible(true); await you.draw({ hair: 'temples', arms: [14, 14], legs: knees ? 'bend' : 'stand' }); }],
      [you, async () => { knees = true; d.sfx.knees(); await you.draw({ hair: 'temples', arms: mug.visible ? [14, 60] : [14, 14], legs: 'bend' }); }],
    ]);
    await d.say('p10.knees');

    // 2. Look in the fold
    glow.setVisible(true);
    let gt = 0;
    const stopGlow = d.stage.every(dt => { gt += dt; glow.glow = 0.25 + 0.2 * Math.sin(gt * 2.4); });
    await d.click(glow);
    d.sfx.chime();
    const back = d.stage.camPose;
    const from = { pos: back.pos.toArray(), look: back.look.toArray() };
    await d.stage.moveCamera({ pos: [0.02, 0.95, 0.62], look: [0, 0.06, -0.12] }, 2.2);
    scene.setVisible(true);
    await scene.rise(1.2);
    await d.say('p10.fold');
    await scene.flatten(1.0);
    scene.setVisible(false);
    stopGlow(); glow.glow = 0; glow.setVisible(false);
    await d.stage.moveCamera(from, 2.0);

    // 3. Lift: hold on for as long as you like
    kid.setVisible(false);
    kidUp.setVisible(true);
    await you.draw({ hair: 'temples', arms: [168, 168], legs: 'stand' });
    const h = await d.hold(tab);
    await pull(d, tab, 0.07, 0.8);
    let shake = 0;
    const tremble = d.stage.every(dt => { shake += dt; if (h.down) { you.tilt = Math.sin(shake * 37) * 0.004; } });
    const rising = d.stage.animate(6, t => { kidUp.lift = 0.13 * t; }, ease.inOut);
    await kidUp.draw({ up: true });
    await d.say('p10.lift');
    await rising;
    for (const cue of ['p10.hold1', 'p10.hold2', 'p10.hold3']) {
      if (!h.down) break;
      await d.say(cue);
    }
    await h.released;
    tremble(); you.tilt = 0;
    const down = d.stage.animate(2.2, t => { kidUp.lift = 0.13 * (1 - t); }, ease.inOut);
    slideTo(d, tab, 0, 0, 0.6, ease.back);
    await d.say('p10.down', { keep: true, trimEnd: true });
    await down;
    await kidUp.draw({ up: false });
    d.sfx.thump();

    // 4. Full stop: a small red dot comes up out of the page, and goes at the end of the line
    await d.wait(0.4);
    await d.rise(dot, { dur: 0.6 });
    let st = 0;
    const shimmer = d.stage.every(dt => { st += dt; dot.glow = 0.1 + 0.08 * Math.sin(st * 2.6); });
    await d.click(dot);
    shimmer(); dot.glow = 0;
    const fly = flyUp(d, dot, d.lines.lastRow('p10.down'), '.', { cls: 'mark' });
    dot.setVisible(false);
    await fly;
    d.sfx.thump();
    await d.say('p10.stop');
    await d.wait(1.0);
    await d.pageEnd();
  },
};

export { youArt, kidArt, lampArt };
