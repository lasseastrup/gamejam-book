// Act V — …  (The Last One · One More Breath · the back cover)
import { K, C, tabArt, actPage, markArt, toss, pull, hop, mood, queue, ease, lerp } from './lib.js';
import { mumArt, dadArt, kidArt } from './act1.js';
import { pierArt, shedArt } from './act2.js';

const SKIN = '#F3D9C0', THEIR_HAIR = '#D9D4CC';
const heart = (x, y, s = 1) => K.G(K.P('M0 -3 C-5 -11 -14 -3 0 8 C14 -3 5 -11 0 -3 Z', { fill: C.red, sw: 1.2 }), `translate(${x} ${y}) scale(${s})`);
const lineStart = (d, id, l) => d.voice.cue(id)?.lines[l]?.start ?? 0;

// ------------------------------------------------------------------ the bedroom (pages 13 and 14)
// The old double bed, seen from its foot: two grey heads on two pillows.
// s: { turn (heads towards each other), kiss, sleep }
function bedArt(s) {
  const k = s.kiss ? 1 : s.turn ? 0.45 : 0;
  let inner = K.R(-96, -140, 192, 80, { fill: C.wood, sw: 1.6, rx: 22 });
  inner += K.R(-84, -128, 168, 6, { fill: '#9C7450', sw: 0.8, sh: false, rx: 3 });
  inner += K.E(-40, -86, 36, 14, { fill: '#FFFDF6', sw: 1.3 }) + K.E(40, -86, 36, 14, { fill: '#FFFDF6', sw: 1.3 });
  const r = 15, hy = -98;
  const eyes = s.kiss || s.sleep ? 'closed' : 'open';
  const head = (x, hair, color, glasses, tilt) => K.G(K.O(x, hy, r, { sh: false }) + K.hairShape(x, hy, r, hair, color) + K.face(x, hy, r, eyes, 'smile') + (glasses ? K.glassesShape(x, hy - 1, 1.3) : ''), `rotate(${tilt} ${x} ${hy + r})`);
  inner += head(-36 + k * 15, 'short', C.grey, !s.sleep, k * 16);
  inner += head(36 - k * 15, 'long', THEIR_HAIR, false, -k * 16);
  inner += K.P('M-106 -78 Q0 -90 106 -78 L102 -16 L-102 -16 Z', { fill: '#B7C7D6', sw: 1.6 });
  inner += K.P('M-106 -78 Q0 -90 106 -78 L105 -64 Q0 -76 -105 -64 Z', { fill: '#FFFDF6', sw: 1.2, sh: false });
  for (const x of [-60, -20, 20, 60]) inner += K.L(x, -60, x * 1.04, -18, { sw: 0.8, stroke: '#8FA3B8' });
  inner += K.R(-108, -18, 216, 13, { fill: C.wood, sw: 1.5 }) + K.L(-98, -5, -98, 0, { sw: 4 }) + K.L(98, -5, 98, 0, { sw: 4 });
  if (s.kiss) inner += heart(0, -136, 1.1);
  return { inner, box: [-112, -150, 224, 152] };
}
// Two old hands on the blanket, holding on.
function handsArt(s) {
  let inner = K.E(-8, -9, 12, 8, { fill: SKIN, sw: 1.3 }) + K.E(8, -11, 12, 8, { fill: '#EBCDB2', sw: 1.3 });
  for (const x of [-4, 0, 4]) inner += K.L(x - 2, -16, x + 2, -5, { sw: 0.9 });
  if (s.squeeze) inner += heart(0, -26, 0.8);
  return { inner, box: [-22, -36, 44, 38] };
}
function rainWindowArt(s) {
  let inner = K.R(-96, -128, 192, 128, { fill: '#D8C9B0', sw: 1.6 });
  inner += K.windowFrame(-62, -112, 124, 84, { pane: s.night ? '#2E3A52' : '#5D6E85', cloudy: !s.night });
  inner += K.rain(-56, 56, -108, -32, { count: s.hard ? 30 : 18, stroke: '#DDE6EE', seed: 3 + (s.seed || 0) });
  inner += K.R(-70, -30, 140, 7, { fill: C.wood, sw: 1.3 });
  return { inner, box: [-98, -130, 196, 132] };
}
function lampArt(s) {
  const on = s.on !== false;
  let inner = on ? `<circle cx="0" cy="-122" r="34" fill="rgba(246,215,122,${s.dim ? 0.16 : 0.38})"/>` : '';
  inner += K.L(0, -112, 0, -3, { sw: 2.6 }) + K.R(-16, -4, 32, 4, { fill: C.ink, sw: 1 });
  inner += K.P('M-11 -134 L11 -134 L22 -110 L-22 -110 Z', { fill: on ? (s.dim ? '#E6C979' : C.yellow) : '#B9A27E', sw: 1.4 });
  return { inner, box: [-36, -158, 72, 160] };
}
// The door, and on the hook beside it the yellow raincoat.
function coatArt(s) {
  let inner = K.door(-34, -116, 60, 116, { open: false, fill: '#B9A27E' });
  inner += K.coatHook(46, -100);
  if (s.drip) inner += `<circle cx="46" cy="-44" r="2.6" fill="#7FA9C9" stroke="${C.ink}" stroke-width="0.8"/>`;
  return { inner, box: [-38, -120, 104, 122] };
}
function sideTableArt() { return { inner: K.table(0, 0, 44, 34), box: [-26, -42, 52, 44] }; }
function boxArt(s) { return { inner: K.littleBox(0, 0, { open: !!s.open, glow: !!s.open }), box: [-24, -34, 48, 36] }; }

async function bedroom(d, { tab = false, sleep = false } = {}) {
  const win = await d.add({ id: 'window', art: rainWindowArt, state: { night: sleep }, h: 0.38, x: -0.6, z: -0.47, fall: 'forward', hidden: true });
  const lamp = await d.add({ id: 'lamp', art: lampArt, state: {}, h: 0.36, x: -1.02, z: -0.2, hidden: true });
  const side = await d.add({ id: 'side-table', art: sideTableArt, h: 0.13, x: -0.2, z: -0.02, hidden: true });
  const box = await d.add({ id: 'box', parent: side, atArt: [0, -40], art: boxArt, state: {}, h: 0.085, depth: 0.008 });
  const bed = await d.add({ id: 'bed', art: bedArt, state: { sleep }, h: 0.42, x: 0.42, z: -0.06, hidden: true });
  const hands = await d.add({ id: 'hands', parent: bed, atArt: [0, -46], art: handsArt, state: {}, pivot: 'center', h: 0.085, depth: 0.012 });
  const coat = await d.add({ id: 'coat', art: coatArt, state: {}, h: 0.36, x: 1.02, z: -0.3, hidden: true });
  const t = tab ? await d.add({ id: 'tab', art: () => tabArt({ label: 'KISS' }), h: 0.12, x: 1.08, z: 0.57, flatClick: true, hidden: true }) : null;
  return { win, lamp, side, box, bed, hands, coat, tab: t };
}

// ------------------------------------------------------------------ Act V card
export const act5 = {
  id: 'act5', title: 'Act V — …', kind: 'act',
  enter(d) { d.tiles(['ONE', 'MORE', 'TIME', '!']); d.give('?'); d.give(','); },
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.82, cues: [], pencil: false, left: actPage('V', '“One more time…”', ['a promise kept.', 'a sentence trailing off into somebody else’s mouth.']) });
    const dots = [];
    for (const [i, x] of [0.24, 0.42, 0.6].entries()) dots.push(await d.add({ id: 'dot' + i, art: () => markArt('.'), h: 0.16, x, z: 0.05, hidden: true }));
    // one after another, each slower than the last
    for (const [i, p] of dots.entries()) {
      await d.wait(0.3 + i * 0.6);
      p.setVisible(true);
      d.sfx.pop();
      await p.rise(0.9 + i * 1.1);
    }
    await d.bark('act5.card', dots[1], { cls: 'soft' });
    await d.click(dots);
    d.sfx.sparkle();
    for (const p of dots) hop(d, p, 0.03, 0.5);
    // the button trails off; the [!] goes back in the pocket
    d.hud.setText('mark', '…');
    d.give('!');
    await d.wait(1.0);
  },
};

// ------------------------------------------------------------------ Page 13 · The Last One
export const page13 = {
  id: 'p13', title: '13 · The Last One', kind: 'page',
  enter(d) { d.tiles(['ONE', 'MORE', 'TIME', '…']); d.give('?'); d.give(','); d.give('!'); },
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.86, cues: ['p13.room', 'p13.window', 'p13.lamp', 'p13.coat', 'p13.hand', 'p13.promise', 'p13.left', 'p13.ask', 'p13.yes', 'p13.words'], preload: ['p13.you.ask', 'p13.person.yes'] });
    if (!d.mark()) d.tiles(['ONE', 'MORE', 'TIME', '…']);
    const { win, lamp, box, bed, hands, coat, tab, side } = await bedroom(d, { tab: true });
    d.sfx.rain(true, 0.025);
    await d.rise([win, lamp, side, bed, coat]);
    tab.setVisible(true);
    await d.say('p13.room');

    // 1. Here's the room: each thing, in any order, with its echo
    const q = queue();
    await d.each([
      [win, async () => {
        d.sfx.rain(true, 0.09);
        for (let i = 1; i <= 3; i++) { await win.draw({ hard: true, seed: i }); await d.wait(0.25); }
        await q(() => d.say('p13.window'));
        await win.draw({ hard: false, seed: 0 });
        d.sfx.rain(true, 0.025);
      }],
      [lamp, async () => {
        for (const dim of [true, false, true, false]) { d.sfx.tick(); await lamp.draw({ dim }); await d.wait(0.12); }
        await q(() => d.say('p13.lamp'));
      }],
      [coat, async () => {
        await coat.draw({ drip: true });
        d.sfx.drip();
        await q(() => d.say('p13.coat'));
        await coat.draw({ drip: false });
      }],
      [hands, async () => {
        d.sfx.heart();
        await hands.draw({ squeeze: true });
        await q(() => d.say('p13.hand'));
        await hands.draw({ squeeze: false });
      }],
    ]);

    // 2. The promise: one time left in the little box
    await d.click(box);
    d.sfx.chime();
    await box.draw({ open: true });
    await d.say('p13.promise');
    await d.say('p13.left');

    // 3. Ask, the way you asked in the bike shed
    await bed.draw({ turn: true });
    await d.say('p13.ask');
    await d.swapMark('?');
    await d.tile('mark');
    await d.bark('p13.you.ask', bed, { at: [-30, -126] });
    await d.bark('p13.person.yes', bed, { at: [30, -126] });
    await d.click(tab);
    const ret = await pull(d, tab);
    d.sfx.sparkle();
    await bed.draw({ kiss: true });
    hop(d, bed, 0.015, 0.5);
    ret();
    await d.say('p13.yes');

    // 4. Three little words
    const flip = { one: 'I', more: 'LOVE', time: 'YOU' }, back = { one: 'ONE', more: 'MORE', time: 'TIME' };
    const left = new Set(['one', 'more', 'time']);
    while (left.size) {
      const id = await d.tile([...left]);
      left.delete(id);
      d.sfx.tick();
      d.hud.setText(id, flip[id]);
    }
    await d.wait(1.0);
    const words = d.say('p13.words');
    await d.wait(lineStart(d, 'p13.words', 3));
    for (const id of ['one', 'more', 'time']) { d.sfx.tick(); d.hud.setText(id, back[id]); await d.wait(0.3); }
    await words;
    await box.draw({ open: false });
    d.sfx.rain(true, 0.02);
    await d.pageEnd();
  },
};

// ------------------------------------------------------------------ Page 14 · One More Breath
// Things from earlier that rise out of the bed for a moment.
function seaMemoryArt() {
  return { inner: K.G(pierArt().inner, 'translate(-104 0) scale(0.8)') + K.G(shedArt().inner, 'translate(102 0) scale(0.62)'), box: [-186, -136, 372, 138] };
}
function foxMemoryArt() {
  let inner = K.P('M0 -10 L-60 -16 L-60 0 L0 6 Z', { fill: C.paper, sw: 1.4 }) + K.P('M0 -10 L60 -16 L60 0 L0 6 Z', { fill: C.paper, sw: 1.4 });
  inner += K.E(26, -12, 16, 5, { fill: '#5C5048', sw: 1 });
  inner += K.fox(24, -16, 2.6, { fill: '#C9733A' });
  return { inner, box: [-64, -82, 128, 90] };
}

export const page14 = {
  id: 'p14', title: '14 · One More Breath', kind: 'page',
  enter(d) { d.tiles([]); d.hud.clearItems(); },
  async run(d) {
    await d.spread({ mood: 'lamp', age: 0.9, cues: ['p14.in1', 'p14.out1', 'p14.in2', 'p14.in3', 'p14.in4', 'p14.in5', 'p14.in6', 'p14.close'], preload: ['p14.in7', 'p14.in8', 'p14.in9', 'p14.out'] });
    d.tiles([]);
    d.hud.setPocketVisible(false);
    const { win, lamp, side, bed, coat } = await bedroom(d, { sleep: true });
    await d.rise([win, lamp, side, bed, coat]);

    // the memories, waiting under the page
    const mum = await d.add({ id: 'mem-mum', art: mumArt, state: { hide: true }, h: 0.44, x: 0.42, z: -0.3, hidden: true, click: false });
    const dad = await d.add({ id: 'mem-dad', art: dadArt, state: {}, h: 0.4, x: 0.42, z: -0.3, hidden: true, click: false });
    const kid = await d.add({ id: 'mem-kid', parent: dad, atArt: [0, -112], art: kidArt, state: {}, h: 0.2, ax: 0, depth: 0.01, click: false });
    const sea = await d.add({ id: 'mem-sea', art: seaMemoryArt, h: 0.32, x: 0.42, z: -0.3, hidden: true, click: false });
    const fox = await d.add({ id: 'mem-fox', art: foxMemoryArt, h: 0.24, x: 0.42, z: -0.3, hidden: true, click: false });
    // up out of the bed, and a little into the air, glowing faintly
    const emerge = (p, H = 0.6, top = 0.14, dur = 1.8) => {
      p.fold = 0; p.lift = -H; p.glow = 0.18; p.update(0); p.setVisible(true);
      return d.stage.animate(dur, t => { p.lift = lerp(-H, top, t); }, ease.out);
    };
    const sink = async (p, H = 0.6, dur = 1.4) => { if (!p.visible) return; const l0 = p.lift; await d.stage.animate(dur, t => { p.lift = lerp(l0, -H, t); }, ease.in); p.setVisible(false); };

    // the whole book breathes with you
    const group = d.book.group;
    let target = 0, y = 0;
    const breathe = d.stage.every(dt => { y += (target - y) * Math.min(1, dt * 1.3); group.position.y = y; });
    const breath = async (cue, { up, down, out, caption = false } = {}) => {
      const h = await d.hold(bed);
      target = 0.045;
      d.sfx.breath(true, 2.6);
      const said = d.say(cue, { caption });
      const rising = up?.(h);
      await h.released;
      target = 0;
      d.sfx.breath(false, 2.6);
      await said;
      await rising;
      if (down) await down();
      if (out) await d.say(out, { caption });
    };

    await breath('p14.in1', { out: 'p14.out1' });
    await breath('p14.in2');
    // a face behind two hands
    await breath('p14.in3', {
      up: () => emerge(mum),
      down: async () => { d.sfx.laughTiny(); await mum.draw({ hide: false }); await d.wait(0.8); await sink(mum); },
    });
    // the top of the world
    await breath('p14.in4', {
      up: async () => { await emerge(dad, 0.6, 0.04); await kid.draw({ up: true }); await toss(d, kid, { height: 0.07, up: 0.8, hang: 0.3, down: 0.6 }); await kid.draw({ up: false }); },
      down: () => sink(dad),
    });
    // salt water, a bike bell, rain on a tin roof, a song
    const sounds = [];
    await breath('p14.in5', {
      up: async (h) => {
        d.sfx.sea(true, 0.06); sounds.push(() => d.sfx.sea(false));
        await emerge(sea);
        await d.wait(Math.max(0, lineStart(d, 'p14.in5', 1) + 1.2 - 1.6));
        if (h.down) d.sfx.bell(2);
        await d.wait(1.0);
        if (h.down) { d.sfx.rain(true, 0.06); sounds.push(() => d.sfx.rain(true, 0.02)); }
        await d.wait(1.2);
        if (h.down) { d.sfx.song({ mode: 'box', level: 0.5 }); sounds.push(() => d.sfx.stopSong()); }
      },
      down: async () => { for (const s of sounds.splice(0)) s(); await sink(sea); },
    });
    // a fox on page four
    await breath('p14.in6', { up: () => emerge(fox, 0.5, 0.2), down: () => sink(fox, 0.5) });

    // close your eyes
    await lamp.draw({ dim: true });
    await d.say('p14.close');
    d.sfx.rain(true, 0.012);
    // "What goes away" gets its dots one breath at a time; the third is the last breath
    const cue = d.voice.cue('p14.close');
    const L = cue.lines.length - 1, W = cue.lines[L].words.length - 1;
    for (const [i, c] of ['p14.in7', 'p14.in8'].entries()) {
      await breath(c, { caption: true, up: async () => { await d.wait(0.6); d.sfx.tick(); d.flow.suffix('p14.close', L, W, '.'.repeat(i + 1)); } });
      d.caption.hide();
    }
    const h = await d.hold(bed);
    target = 0.06;
    d.sfx.breath(true, 3);
    await d.say('p14.in9', { caption: true });
    d.sfx.tick();
    d.flow.suffix('p14.close', L, W, '...');
    await h.released;           // as long as you like
    target = 0;
    d.sfx.breath(false, 3);
    await d.say('p14.out', { caption: true });
    await d.wait(0.8);
    d.caption.hide();
    breathe();
    group.position.y = 0;
    d.sfx.rain(false);
    await lamp.draw({ on: false });
    mood(d, 'dark', 3);
    await d.closeBook(3.4);
    await d.wait(1.5);
  },
};

// ------------------------------------------------------------------ The back cover
function backFoxArt(s) {
  let inner = K.E(0, -8, 34, 10, { fill: '#5C5048', sw: 1.3 });
  inner += K.fox(0, -12, 2.6, { lean: [70, 40, 0][s.lean || 0], fill: '#C9733A' });
  return { inner, box: [-60, -84, 120, 90] };
}
export const backCover = {
  id: 'back', title: 'The back cover', kind: 'act',
  enter(d) { d.tiles([]); d.hud.clearItems(); },
  async run(d) {
    d.hud.clearItems();
    d.tiles([]);
    if (d.book.openAmount > 0.5) await d.closeBook(1.6);
    mood(d, 'morning', 4);
    await d.wait(1.0);
    await d.say('back.1', { caption: true });
    await d.wait(0.8);
    d.caption.hide();
    // the book opens on its own
    const title = {
      draw: (ctx, { W, H }) => {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2E2A26';
        ctx.font = 'italic 400 70px Fraunces';
        ctx.fillText('What goes away…', W / 2, H * 0.4);
        ctx.restore();
      },
    };
    await d.spread({ mood: 'morning', age: 0.04, cues: ['back.comes'], left: title, right: {} });
    const fox = await d.add({ id: 'fox', art: backFoxArt, state: { lean: 0 }, h: 0.3, x: 0.44, z: 0.0, hidden: true });
    const kid = await d.add({ id: 'kid', art: kidArt, state: {}, h: 0.34, x: 0.86, z: -0.1, ax: 0, hidden: true });
    await d.rise(fox, { dur: 1.2 });
    for (const lean of [1, 2]) { await d.wait(0.5); d.sfx.creakSoft(); await fox.draw({ lean }); }
    await d.bark('back.fox', fox, { cls: 'shout' });
    await d.say('back.comes');
    // the button, back the way it was on page two
    d.tiles(['ONE', 'MORE', 'TIME', '!']);
    await d.tile(['mark', 'one', 'more', 'time']);
    await d.rise(kid, { dur: 0.6 });
    await kid.draw({ up: true });
    hop(d, kid, 0.08, 0.6);
    await d.bark('back.kid', kid, { cls: 'shout' });
    await d.wait(0.8);
    if (d.auto) { window.__game.done = true; return; }
    // again, from the top
    location.hash = '';
    location.reload();
  },
};
