// Opens the book.
import { Stage } from './play/stage.js';
import { spreads, scripts, names } from './spreads/index.js';
import { coverFoil } from './book/cover-art.js';
import { Foley } from './play/foley.js';
import { Score } from './play/score.js';
import { Foxes, LAIRS, face } from './play/foxes.js';
import { PAGES, nr, named } from './play/pages.js';
import { Pace, strong } from './play/pace.js';
import { ULTRA } from './core/gfx.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), touch = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 520;
const store = { get: k => { try { return JSON.parse(localStorage.getItem('omt.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('omt.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const load = p => $('load').style.setProperty('--p', p);

// a computer gets ultra if it can (pace.js), a phone or a tablet never: it would be warm and empty in an hour. ?q=0..4 decides it by hand
const able = touch || q.has('q') ? null : strong(store);
const st = new Stage({ canvas: $('gl'), words: $('words'), ui: { yours: $('yours'), lure: $('lure'), title: $('title'), menu: $('menu'), end: $('end') }, tier: q.has('q') ? +q.get('q') : touch ? (small ? 1 : 2) : able.ok ? ULTRA : 2, params: q });
let blank = false; window.game = st; st.store = store; st.reads = store.get('reads') ?? 0; st.foxes = new Foxes(st, store); const size = () => { const r = $('frame').getBoundingClientRect(); st.gfx.resize(r.width, r.height, Math.min(devicePixelRatio || 1, 2)); st.hands.w = r.width; st.hands.h = r.height; blank = true; const u = Math.min(r.width / 100, r.height / 56.25), D = document.documentElement.style; D.setProperty('--u', u + 'px');
  D.setProperty('--off', Math.max(0, r.width / 2 + Math.min(u * 68, Math.max(r.width - 290, r.width * 0.58)) / 2 + 10 - $('menu').offsetLeft) + 'px'); };       // on a small screen the words float a little further left, clear of the buttons
addEventListener('resize', size); size(); load(0.08);
await Promise.all([document.fonts.load('600 60px Fraunces'), document.fonts.load('italic 600 60px Fraunces'), document.fonts.load('400 20px Fraunces')]); load(0.16);
await st.load(spreads, coverFoil(st.reads, st.foxes.n)); load(0.5); st.foley = new Foley(st); st.score = new Score(st); st.onWake = () => { st.foley.start(); st.score.start(); };
st.saveAt = i => { store.set('at', PAGES[i] ?? null); };

// the ink of the words goes by how bright it is behind them: a great change turns it at once, a small one has to last a second (lamps twinkle, hair swings)
let dark = null, push = 0; st.dark = (dt = 1) => {
  if (st.blinking) return; const L = st.gfx.look, l = st.light.now, e = st.gfx.behind ?? (l.sky.g * 1.6 + l.sun.g * 0.5 + l.lamp * 0.05) * (L.expo || 1); let d = st.inkDark ?? (L.lid > 0.22 || L.fade > 0.5 ? true : null);
  if (d === null) { d = dark ?? e < 0.48; const over = d ? e - 0.51 : 0.46 - e; push = over > 0 ? push + dt * (1 + (over / 0.04) ** 2) : 0; if (push >= 1) d = !d; }
  if (d !== dark) { dark = d; push = 0; document.body.classList.toggle('night', d); }
};

// held upright, a phone only asks to be turned (see #rotate). The story waits, as it does behind another app and behind the list of pages
const upright = matchMedia('(orientation: portrait) and (max-width: 820px) and (pointer: coarse)'), over = $('pages'), away = () => document.hidden || upright.matches || over.classList.contains('on');
// quality follows the machine: slower than 27 frames a second for a while, one step down. On a big screen that is never late: once, one step up, and back if it can't keep up
const pace = able?.ok ? new Pace(st, store, able.card) : null; let busy = false;
let slow = 0, last = 0, warm = 0, up = touch || q.has('q') || store.get('big') === false ? 2 : 0, beat = 0; const D = [], loop = t => {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; if (busy) return; if (away()) { if (blank && !document.hidden) { blank = false; st.draw(0.001); } return; } blank = false; st.tick(dt); st.draw(dt); st.dark(dt);
  if (st.gfx.tier === ULTRA) { pace?.tick(dt); return; } if (st.gfx.changing) { slow = warm = 0; D.length = 0; return; }
  if (++warm > 90 && !q.has('q')) { slow = dt > 0.037 ? slow + dt : Math.max(0, slow - dt * 0.7); if (slow > 2.2 && st.gfx.tier > 0) { st.gfx.change(st.gfx.tier - 1); up = 2; } }
  if (up < 2 && warm > 60 && D.push(dt) >= 90) { D.sort((a, b) => a - b); const m = D[45], late = D[84]; D.length = 0; if (up === 0) { if (m < 0.0175 && late < m * 1.35 && st.gfx.tier === 2 && st.gfx.cssH * st.gfx.dpr > 1050) { up = 1; beat = m; st.gfx.change(3); } } else if (m > Math.max(beat * 1.3, 0.0172)) { up = 2; store.set('big', false); st.gfx.change(2); } }
};
if (!q.has('sim')) requestAnimationFrame(loop);

// ---- the first screen and the corner
// the whole screen: on a computer if you like, on a phone that can (its browser keeps a fifth of the picture for itself) from the first touch
const root = document.documentElement, full = () => document.fullscreenEnabled ? (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}) : null, wide = () => { if (touch && small && screen.orientation?.lock && !document.fullscreenElement) full()?.then(() => screen.orientation.lock('landscape')).catch(() => {}); };
if (!touch && document.fullscreenEnabled) { $('bFull').hidden = false; $('bFull').onclick = full; size(); }
let going = false; const start = async voice => { if (going) return; going = true; const asked = st.tilt.ask(); st.wake(); wide(); $('title').classList.remove('on'); await Promise.race([asked, new Promise(r => setTimeout(r, 20000))]); if (voice) await st.mic.ask(); else st.mic.forget(); mic(); $('menu').classList.add('on'); st.begin?.(); };
const mic = () => $('bMic').classList.toggle('off', !st.mic.on), snd = () => $('bSound').classList.toggle('off', !!st.mute);
$('title').classList.toggle('tilts', st.tilt.can); $('goVoice').onclick = () => start(true); $('goTap').onclick = () => start(false);
$('bMic').onclick = async () => { if (st.mic.on) st.mic.on = false; else await st.mic.ask(); mic(); }; $('bSound').onclick = () => { st.sound(!!st.mute); snd(); };
const list = document.querySelector('#pages .list'), mark = new Map(); ['cover', ...PAGES].forEach((id, i) => { if (!names[id]) return; const [a, b] = names[id], e = document.createElement('button'); e.type = 'button'; const s = document.createElement('small'); s.textContent = a; e.append(s, b); if (LAIRS.includes(id)) { e.insertAdjacentHTML('beforeend', face(st.foxes.has(id))); mark.set(id, e.lastElementChild); } e.onclick = () => { pages(false); st.jump(i - 1, scripts); }; list.append(e); });
// one more of them: a row of faces for a moment, and his place in the list
let shown = 0; st.foxes.seen = id => { mark.get(id)?.classList.add('on'); const F = $('foxes'), n = ++shown; F.innerHTML = LAIRS.map(k => face(st.foxes.has(k) && k !== id)).join(''); F.classList.add('on'); const e = F.children[LAIRS.indexOf(id)]; setTimeout(() => e.classList.add('on', 'new'), 420); setTimeout(() => { if (n === shown) F.classList.remove('on'); }, 4200); };
const hush = () => { if (st.ac) away() ? st.ac.suspend() : st.ac.resume(); }, pages = (on, key) => { over.classList.toggle('on', on); hush(); const at = Math.max(0, Math.min(list.children.length - 1, (st.at ?? -1) + 1)); [...list.children].forEach((b, i) => { if (i === at) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); if (key) (on ? $('goOn') : $('bPages')).focus(); };
$('bPages').onclick = e => pages(true, !e.detail); $('goOn').onclick = e => pages(false, !e.detail); over.onclick = e => { if (e.target === over || e.target === list) pages(false); };
// the keyboard: escape for the list, the space bar for whatever comes next. A button that was clicked with the mouse gives the keys back
addEventListener('click', e => { if (e.detail) document.activeElement?.blur?.(); });
addEventListener('keydown', e => {
  if (!going || e.repeat) return; if (e.key === 'Escape') { pages(!over.classList.contains('on'), true); return; }
  if ([' ', 'Enter', 'ArrowRight'].includes(e.key) && !away() && !e.target.closest?.('button') && st.step()) e.preventDefault();
});
addEventListener('visibilitychange', hush); upright.addEventListener?.('change', hush); addEventListener('pointerdown', () => { if (st.ac && st.ac.state !== 'running' && !away()) st.ac.resume(); }, true);           // a phone call, another app: the next touch brings the sound back

// a phone may take the picture away from a page that slept too long. Then the book is simply opened again where it was
$('gl').addEventListener('webglcontextlost', e => e.preventDefault()); $('gl').addEventListener('webglcontextrestored', () => location.reload());

// ---- off we go
// ?p= opens the book at a page: by its name (p4, act2), or by its number
const from = q.has('p') ? (isNaN(q.get('p')) ? nr(q.get('p')) : +q.get('p')) : -1; st.bend = L => { st.room?.lit?.(L); };
if (from >= 0) st.book.set(Math.min(from, spreads.length)); else st.book.set(-1); st.need(Math.max(0, from)); if (from < 0) scripts.title(st); else st.shot((spreads[from] ?? {}).shot ?? { p: [0.12, 2.3, 2.95], t: [0.04, 0.2, 0], fov: 34 }, 0);
// the page you stopped at: the table stands as it stood then, and the book will fall open there
const kept = store.get('at'); let place = q.has('p') || kept === null || kept < 0 ? -1 : nr(named(kept)); if (!(place > nr('act1') && place < spreads.length - 1)) place = -1; const W = document.querySelector('#title .where');
if (place > 0) { const [a, b] = names[PAGES[place]]; W.firstElementChild.textContent = /^Act/.test(a) ? `The book falls open at ${a}.` : `The book falls open at ${a.toLowerCase()}, ${b}.`; W.hidden = false; }
$('fresh').onclick = () => { place = -1; W.hidden = true; st.only(0); st.room.year(-1); if (st.room.old) st.blink(); soon(); };
// while you look at the cover: first the voices and sounds of the first minute (a slow line needs the time), then whatever pages the book will fall open through, one by one
let begun = false; const soon = async () => {
  const mine = place, still = () => !begun && mine === place, cues = place > 0 ? [] : ['cover.1', 'cover.yours', 'act1.card', 'cover.3', 'cover.2'].map(k => st.voice.cues?.[k]?.file).filter(Boolean).map(f => st.voice.base + f);
  await new Promise(r => setTimeout(r, 600)); for (const u of [...cues.slice(0, 2), 'assets/sound/sound.mp3', ...(place > 0 ? [] : ['assets/music/cover.mp3', 'assets/music/first.mp3']), ...cues.slice(2)]) { if (!still()) return; await fetch(u).then(r => r.arrayBuffer()).catch(() => {}); }
  if (still() && place > 0) st.life(0, place, 0.35);
};
st.room.year(place > 0 ? place : from, true); st.begin = async () => { begun = true; W.hidden = true; if (place > 0) await scripts.open(st, place); st.run(place > 0 ? place : from, scripts); }; st.book.mend(Math.min(7, st.reads));
// shut, and on the table again. A little more worn than it was
st.restart = () => { going = false; st.said = 0; st.foley.to('cover', 3); st.book.mend(Math.min(7, st.reads)); st.book.cover.uniforms.uFoil && (st.book.cover.uniforms.uFoil.value = coverFoil(st.reads, st.foxes.n)); st.book.set(-1); st.room.year(-1); if (st.room.old) st.blink(); st.need(0); scripts.title(st); $('menu').classList.remove('on'); $('title').classList.add('on'); st.begin = () => { st.run(-1, scripts); }; };
load(0.56); st.tick(0.016); if (!q.has('sim')) { busy = true; await st.gfx.build(undefined, k => load(0.56 + 0.38 * k)).catch(() => {}); await pace?.start().catch(() => {}); st.draw(0.016); busy = false; } load(1); $('load').classList.add('done');
if (q.has('auto')) start(false); else { $('title').classList.add('on'); soon(); }
window.ready = true;
