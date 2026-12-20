// One More Time: start-up. Builds the stage and the book, waits for a tap
// (sound needs one), then plays the chapters in order.
import { Stage } from './stage.js';
import { Book } from './book.js';
import { Lines } from './text.js';
import { Voice } from './voice.js';
import { Hud } from './hud.js';
import { Sfx } from './sfx.js';
import { Director } from './director.js';
import { layoutIssues } from './pieces.js';
import { chapters } from './story/index.js';
import { loadPainted } from './art/painted.js';

// The book sits low in the frame, so the words have the sky above it to themselves.
// The camera looks across the book from low down, as you would at a real pop-up.
// Every shot keeps a strip of table below the book's front edge (it's at about
// 75-82% of the way down the frame), so the tabs at the foot of a page sit well
// clear of the bottom of a phone's screen, and the side tabs clear of its sides.
export const POSE = {
  closed: { pos: [0.64, 1.91, 2.47], look: [0.64, 0.13, -0.08] },
  open: { pos: [0, 1.85, 3.32], look: [0, 0.28, -0.1] },
  // the shots a spread can ask for, as the page turns to it
  close: { pos: [0.09, 1.46, 2.78], look: [0.04, 0.29, -0.12] },
  wide: { pos: [0, 1.58, 3.72], look: [0, 0.42, -0.12] },
  two: { pos: [-0.04, 1.68, 3.31], look: [-0.02, 0.28, -0.08] },
  // page 2's big throw: back and up, to see how high you go, with the tab still in view
  high: { pos: [0, 1.52, 4.32], look: [0, 0.6, -0.12] },
};

const frame = document.getElementById('frame');
const canvas = document.getElementById('gl');
const opts = new URLSearchParams(location.hash.slice(1));
const fast = opts.has('fast') || window.OMT_FAST;
// #cam=px,py,pz,lx,ly,lz tries another open pose (for lining up shots)
if (opts.has('cam')) { const v = opts.get('cam').split(',').map(Number); POSE.open = { pos: v.slice(0, 3), look: v.slice(3, 6) }; }

let stage;
try {
  stage = new Stage(canvas, frame);
} catch (e) {
  Object.assign(frame.style, { left: '0', top: '0', width: '100%', height: '100%' });
  document.getElementById('loading').innerHTML = '<span>This book is drawn in 3D, and this browser has 3D graphics (WebGL) turned off.<br>Try another browser, or turn on hardware acceleration.</span>';
  throw e;
}
// Sound starts after the first click; until then this stands in for it.
let real = null;
const sfx = new Proxy({}, { get: (_, k) => (...a) => (real && typeof real[k] === 'function' ? real[k](...a) : 0) });
stage.sfx = sfx;
const book = new Book(stage);
const voice = new Voice();
const hud = new Hud(frame);
const lines = new Lines(hud.linesEl);
const d = new Director({ stage, book, hud, voice, sfx, lines });
d.POSE = POSE;
if (fast) { stage.speed = +opts.get('speed') || 6; voice.silent = true; }
if (opts.has('auto')) d.auto = true;
if (opts.has('dt')) stage.maxDt = +opts.get('dt') || 0.5;

// #p9 (or #start=p9) opens the book at that chapter
const plain = decodeURIComponent(location.hash.slice(1));
const startId = opts.get('start') || (chapters.some(c => c.id === plain) ? plain : null);
let startIndex = Math.max(0, chapters.findIndex(c => c.id === startId));
let current = startIndex;

const pose = startIndex > 0 ? POSE.open : POSE.closed;
stage.camPose.pos.set(...pose.pos);
stage.camPose.look.set(...pose.look);

window.__game = { stage, book, d, voice, hud, lines, chapters, get chapter() { return chapters[current]?.id; }, errors: [], layoutIssues };

// A phone held upright gets asked to turn sideways; the book waits meanwhile.
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
const onTurn = () => {
  stage.paused = upright.matches;
  const a = window.__game.audio;
  if (a) (upright.matches ? a.suspend() : a.resume()).catch(() => {});
};
upright.addEventListener?.('change', onTurn);
onTurn();
window.addEventListener('error', e => window.__game.errors.push(String(e.message)));
window.addEventListener('unhandledrejection', e => window.__game.errors.push(String(e.reason?.stack || e.reason)));

async function boot() {
  await Promise.all([
    voice.load(),
    loadPainted(),
    document.fonts.load('italic 400 40px Fraunces'), document.fonts.load('400 40px Fraunces'),
    document.fonts.load('italic 600 40px Fraunces'), document.fonts.load('600 40px Fraunces'),
    document.fonts.load('800 20px "Nunito Sans"'), document.fonts.load('700 20px "Nunito Sans"'),
    document.fonts.load('400 20px Caveat'), document.fonts.load('600 20px Caveat'),
    document.fonts.load('700 40px "Dancing Script"'), document.fonts.load('600 40px "Dancing Script"'),
  ]);
  // repaint the cover now the fonts are in
  book.refreshCover?.();
  document.getElementById('loading').classList.add('done');

  hud.menu({
    chapters: chapters.map(c => ({ title: c.title, kind: c.kind })),
    current: () => current,
    onJump: i => { location.hash = chapters[i].id; location.reload(); },
    onMute: m => { if (master) master.gain.value = m ? 0 : 1; },
    muted: false,
  });

  if (!opts.has('auto')) {
    await hud.startScreen({
      title: 'One more time',
      sub: 'a life in a pop-up book',
      button: startIndex > 0 ? 'Continue' : 'Open',
      note: 'Best with sound · early version',
    });
  }
  startAudio();

  // jumping in part-way: set the stage as that chapter expects it
  if (startIndex > 0) {
    book.setOpen(1);
    chapters[startIndex].enter?.(d);
  }
  for (let i = startIndex; i < chapters.length; i++) {
    current = i;
    hud.markChapter(i);
    await chapters[i].run(d);
  }
}

let master = null;
function startAudio() {
  if (fast) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    voice.attach(ctx, master);
    real = new Sfx(ctx, master);
    window.__game.audio = ctx;
    onTurn();
  } catch (e) {
    console.warn('no audio', e);
    voice.silent = true;
  }
}

boot().catch(e => {
  console.error(e);
  window.__game.errors.push(String(e.stack || e));
  document.getElementById('loading').innerHTML = '<span>Something went wrong opening the book.</span>';
});
