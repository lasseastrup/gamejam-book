// The outside of the book: how it starts, and how it comes back.
import * as THREE from 'three';
import { clamp01, smooth } from '../core/light.js';

const SHUT = { p: [0.74, 2.62, 2.35], t: [0.70, 0.12, 0.06], fov: 33, ap: 0.012 }, NEAR = { p: [0.70, 1.75, 1.75], t: [0.68, 0.22, -0.18], fov: 32, ap: 0.02 };
export const title = st => { st.coverLight = { hour: 6.7, own: null }; st.shot({ ...SHUT, p: [0.98, 1.72, 2.62], t: [0.66, 0.2, 0.12], fov: 31 }, 0); };

export async function cover(st) {
  const b = st.book, lit = b.cover.uniforms.uFoilLit.value; st.coverLight = { hour: 6.7, own: null };
  st.voice.ready('cover.*', 'act1.*'); st.shot(NEAR, 5); await st.wait(1.6);
  await st.say('cover.1'); await st.wait(0.5); await st.say('cover.yours'); await st.wait(0.2);
  st.words.clear(); const on = [0, 0, 0], glow = (l, p) => { for (let i = 0; i < 3; i++) on[i] = Math.max(on[i], clamp01(p * 3 - i)); lit.set(...on.map(x => x * 1.5)); };
  await st.yours.say({ mark: '', keep: 'cover', actor: 'act1.card', each: glow }); await st.tween(0.9, p => { lit.setScalar(1.5 + Math.sin(p * Math.PI) * 1.6); });
  st.tween(3, p => lit.setScalar(1.5 * (1 - p)));
  // the window blows open: the whole life goes by in one gust
  st.sfx('gust'); st.shot({ p: [0.1, 2.05, 2.75], t: [0, 0.34, 0.0], fov: 37, ap: 0.008 }, 2.2);
  const go = (to, d) => st.fly(to, d, 3), P = { shoes: 1, cake: 2, pier: 5, shed: 6, morning: 7, hospital: 9, kitchen: 12, pillow: 17 }; let at = -1; const hop = (k, d = 1.1) => { if (k <= at) return; at = k; cur = cur.then(() => go(k, d)); }; let cur = go(0, 1.5);
  for (const k of Object.values(P)) st.need(k); await st.say('cover.2', { on: { shoes: () => hop(P.shoes, 0.9), cake: () => hop(P.cake), pier: () => hop(P.pier, 1.2), shed: () => hop(P.shed), morning: () => hop(P.morning), hospital: () => hop(P.hospital, 0.9), kitchen: () => hop(P.kitchen, 1), pillow: () => hop(P.pillow, 1.4), 'theyll#2': () => {}, "they'll": () => { cur = cur.then(() => st.fly(-1, 3.4, 5)); } } }); await cur; st.sfx('shut');
  st.words.clear(); st.shot(SHUT, 2); st.wait(1).then(() => st.say('cover.3')); for (const k of Object.values(P)) if (k > 1) st.drop(k);
  await st.turn();
}

export async function back(st) { st.words.clear(); st.shot(SHUT, 3); await st.wait(3); }
void THREE; void smooth;
