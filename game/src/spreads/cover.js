// The outside of the book: how it starts, and how it comes back.
import * as THREE from 'three';
import { clamp01, smooth, between } from '../core/light.js';
import { Shade } from '../play/shade.js';
import { Grab } from '../play/hands.js';
import { again, MORNING } from './again.js';
import { PAGES, face } from '../play/foxes.js';

const { min, max } = Math;

const SHUT = { p: [0.74, 2.62, 2.35], t: [0.70, 0.12, 0.06], fov: 33, ap: 0.012 }, NEAR = { p: [0.70, 1.75, 1.75], t: [0.68, 0.22, -0.18], fov: 32, ap: 0.02 };
export const title = st => { st.coverLight = { hour: 6.7, own: null }; st.shot({ ...SHUT, p: [0.98, 1.72, 2.62], t: [0.66, 0.2, 0.12], fov: 31 }, 0); };

export async function cover(st) {
  const b = st.book, lit = b.cover.uniforms.uFoilLit.value; st.coverLight = { hour: 6.7, own: null };
  const P = { shoes: 1, cake: 2, pier: 5, shed: 6, morning: 7, hospital: 9, kitchen: 12, pillow: 17 };
  // the pages the wind will open are folded now, one at a time, while nobody is looking
  (async () => { for (const k of Object.values(P)) { await st.wait(0.45); st.need(k); } })();
  st.voice.ready('cover.*', 'act1.*'); st.shot(NEAR, 5); await st.wait(1.6);
  await st.say('cover.1'); await st.wait(0.5); await st.say('cover.yours'); await st.wait(0.2);
  st.words.clear(); const on = [0, 0, 0], glow = (l, p) => { for (let i = 0; i < 3; i++) on[i] = Math.max(on[i], clamp01(p * 3 - i)); lit.set(...on.map(x => x * 1.5)); };
  await st.yours.say({ mark: '', keep: 'cover', actor: 'act1.card', each: glow }); await st.tween(0.9, p => { lit.setScalar(1.5 + Math.sin(p * Math.PI) * 1.6); });
  st.tween(3, p => lit.setScalar(1.5 * (1 - p)));
  // the window blows open: the whole life goes by in one gust
  for (const k of Object.values(P)) st.need(k); st.score?.drop('cover', 1.0); st.score?.once('flight'); st.sfx('gust'); st.shot({ p: [0.1, 2.05, 2.75], t: [0, 0.34, 0.0], fov: 37, ap: 0.008 }, 2.2);
  const go = (to, d) => st.fly(to, d, 3); let at = -1; const hop = (k, d = 1.1) => { if (k <= at) return; at = k; cur = cur.then(() => go(k, d)); }; let cur = go(0, 1.5);
  await st.say('cover.2', { on: { shoes: () => hop(P.shoes, 0.9), cake: () => hop(P.cake), pier: () => hop(P.pier, 1.2), shed: () => hop(P.shed), morning: () => hop(P.morning), hospital: () => hop(P.hospital, 0.9), kitchen: () => hop(P.kitchen, 1), pillow: () => hop(P.pillow, 1.4), 'theyll#2': () => {}, "they'll": () => { cur = cur.then(() => st.fly(-1, 3.4, 5)).then(() => st.sfx('shut')); } } }); await cur;
  st.words.clear(); st.shot(SHUT, 2); st.wait(1).then(() => st.say('cover.3')); for (const k of Object.values(P)) if (k > 1) st.drop(k);
  await st.turn();
}

// ---- the end, which is the beginning. The book lies shut. The night goes by. Somebody small comes in
const NIGHT = { az: -70, el: 34, leaf: 0.18, size: 0.03, sun: [0.12, 0.155, 0.28], sky: [0.040, 0.050, 0.092], room: [0.010, 0.012, 0.024], lamp: 0, expo: 1.30, bloom: 0.08, vig: 0.62, sat: 1.0 }, DAWN = { az: -84, el: 12, leaf: 0.30, size: 0.03, sun: [1.55, 0.66, 0.28], sky: [0.135, 0.150, 0.235], room: [0.10, 0.07, 0.06], lamp: 0, expo: 1.08, bloom: 0.09, vig: 0.54, sat: 1.08 };
export async function back(st) {
  const b = st.book, L = st.gfx.look, K = st.spreads.indexOf(again), lit = b.cover.uniforms.uFoilLit.value; st.at = K; st.words.clear(); st.over = null; st.eyes.follow = null; st.gfx.look.lid = 1; b.squeeze(0); b.set(-1); for (let k = 0; k < K; k++) st.drop(k); lit.setScalar(0);
  let day = 0; const own = () => { st.coverLight = { hour: 7.4, light: day < 0.5 ? between(NIGHT, DAWN, smooth(day * 2)) : between(DAWN, MORNING, smooth(day * 2 - 1)) }; }; own(); st.voice.ready('back.*');
  st.shot({ p: [1.30, 0.74, 2.05], t: [0.66, 0.16, 0.02], fov: 31, ap: 0.016 }, 0); st.score?.rest?.(); st.foley?.to?.('night', 3); await st.wait(2.4); const S = st.need(K); await st.wait(1.2);
  // the eyes open again
  st.shot({ p: [1.02, 0.98, 2.24], t: [0.66, 0.15, 0.0], fov: 32, ap: 0.014 }, 17); await st.tween(4.2, p => { L.lid = 1 - p; }); st.tween(17, p => { day = p; own(); }, p => p); st.score?.once('dawn'); st.foley?.to?.('again', 5); await st.wait(0.6);
  await st.say('back.1'); await st.wait(1.2); st.words.clear(); st.sfx('birds'); await st.wait(3.6);
  // little feet
  const who = new Shade({ st, every: st.every, bin: [] }, 'curls'); st.sfx('feet'); await st.wait(1.7); st.shot({ p: [0.86, 1.92, 2.05], t: [0.66, 0.13, 0.08], fov: 32, ap: 0.012 }, 4.5); who.come([0.74, 0.26], 1.7); await st.wait(2.3);
  const knock = async () => { st.sfx('knock'); st.eyes.shake = max(st.eyes.shake, 0.10); st.tween(0.12, p => { b.front.position.y += 0.004 * Math.sin(p * Math.PI); }); await st.wait(0.24); }; await knock(); await knock(); await st.wait(0.9);
  st.tween(0.8, p => lit.setScalar(1.7 * Math.sin(p * Math.PI))); await st.mic.play('first', { rate: 1.22, vol: 0.95, far: 0.12, actor: 'back.kid' }); await st.wait(0.4);
  // you know what to do. And it falls open where it has been opened most
  const g = st.pageGrab(); g.k = -1; g.t = 0; g.v = 0; g.goal = null; g.on = true; st.shot({ p: [0.36, 1.95, 2.75], t: [0.18, 0.20, 0.02], fov: 34, ap: 0.010 }, 3); await st.until(() => g.t > 0.5, { hint: g, auto: () => { g.goal = 1; }, after: 1.4 }); g.on = false; st.hands.drop(); g.goal = null; who.away(1.2);
  const a = b.at, ease = p => p * p * (3 - 2 * p); st.sfx('riffle'); st.shot(again.shot, 3.0); await st.tween(2.7, p => { b.set(a + (K - a) * p, p < 1 ? 1 + 6 * min(1, p * 5, (1 - p) * 9) : 1); }, ease); st.sfx('settle'); st.sfx('fox');
  await st.say('back.fox', { show: true }); st.score?.once('m1', { vol: 0.75 }); S.leap(0.6); S.wave(0.8, 0.16); who.come([-0.34, 0.60], 1.6); st.wait(1.0).then(() => { who.laugh = 1; }); await st.wait(1.7); st.words.clear(); await st.say('back.comes'); st.score?.end?.(); await st.wait(3.2); st.words.clear();
  // the last page stays open for as long as you like. He jumps whenever you ask him to
  let n = 0, busy = false; const PITCH = [1.0, 1.07, 0.95, 1.12, 0.90]; S.tap(S.fox, 0.42, async () => { S.leap(1); st.sfx('fox'); if (st.foxes.all) S.dance(); else S.wave(); if (busy) return; busy = true; who.laugh = 1; await st.say('back.fox', { quiet: true, rate: PITCH[n++ % 5] }); busy = false; }, 0.42);
  const E = st.ui.end, reads = st.reads + 1, times = st.said; st.reads = reads; st.store?.set('reads', reads); st.store?.set('at', -1); E.innerHTML = `<b>One more time</b><p>${times > 1 ? `You said it ${times} times. ` : ''}${reads === 1 ? 'You have read this book once.' : `You have read this book ${reads} times.`}</p><small>Close it, and it will wait.</small>${st.foxes.n ? `<div class="foxes">${PAGES.map(i => face(st.foxes.has(i))).join('')}</div>` : ''}`; E.classList.add('on'); if (st.foxes.all) st.wait(4).then(S.dance); st.shot({ p: [0.0, 0.76, 3.08], t: [0.0, 0.79, 0.0], fov: 34, ap: 0.010 }, 6);
  const at = t => b.edgeAt(K - t, 0.35), c = st.hands.add(new Grab({ isGrab: true, sound: 'drag', reach: 0.34, wide: 1.3, stiff: 26, damp: 8.5, weight: 0.12, at, spots: () => [0.7, 0.35, -0.1, -0.5].map(z => b.edgeAt(K - c.t, z)), rest: (t, v) => t + v * 0.22 > 0.4 ? 1 : 0, set: t => b.set(K - t * 0.999) })); c.on = true; await st.until(() => c.t > 0.55, { hint: c, auto: () => { c.goal = 1; }, after: 9 }); c.on = false; st.hands.drop(); c.goal = null; st.hands.remove(c); E.classList.remove('on'); st.score?.shut?.(3);
  // and the whole life runs back under your thumb
  const z = b.at; who.away(1.4); st.sfx('riffle'); st.shot(SHUT, 3.4); await st.tween(3.0, p => { b.set(z + (-1 - z) * p, p < 1 ? 1 + 6 * min(1, p * 9, (1 - p) * 5) : 1); }, ease); st.sfx('shut'); await st.wait(1.6); await st.tween(1.8, p => { L.fade = p; }); who.gone(); st.every.length = 0; st.drop(K); st.restart?.(); await st.tween(1.6, p => { L.fade = 1 - p; });
}
void THREE; void clamp01;
