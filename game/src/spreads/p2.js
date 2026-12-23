// Page 2. The kitchen. You are four, your father is a crane. Pull the tab and
// paper tongs shoot you up past the window, past the lamp, past the roof, out
// of the book and into the real room, where the sun is.
import * as THREE from 'three';
import { cut, put, circ, rect, poly, blob, ring, ink, piece, reseed, rr } from '../paper/sheet.js';
import { stroke, curve, thing, chair, fruit, at, lerp } from '../paper/kit.js';
import { tongs } from '../paper/tongs.js';
import { kitchen, KA } from './kitchen.js';
import { clamp01, smooth } from '../core/light.js';
const { sin, cos, PI, max, min, abs } = Math;

const LIGHT = { az: -76, el: 23, leaf: 0.06, tall: 1.6, sun: [1.62, 1.26, 0.86], sky: [0.36, 0.40, 0.50], expo: 1.06, size: 0.03 };
export const p2 = {
  hour: 10.4, light: LIGHT, shot: { p: [0.0, 0.50, 2.18], t: [0.16, 0.53, 0.0], fov: 37, ap: 0.016 },
  build(S) {
    const K = kitchen(S, { tissue: null, rug: [0.398, 0.262, 0.778] });
    // somebody is outside, looking in
    S.hide(K.v.left, { x: K.wx + 0.105, y: K.wy - 0.058, z: -0.030 }, { h: 0.185, hop: 0.05 });
    // ---- the table, for scale: it is as tall as you are
    const T = S.card(-1, { z: 0.40, a: KA }), tx = -0.70; S.put(T, [cut(rect(0.50, 0.024, tx, 0.235, 0.01), { t: 0.016, z: 0.02, color: 0xdfc096 }), cut(rect(0.44, 0.04, tx, 0.198), { z: 0.012, color: 0xd2ae80 }), ...[-0.2, 0.2].map(x => cut(poly([[tx + x - 0.016, 0], [tx + x + 0.016, 0], [tx + x + 0.021, 0.2], [tx + x - 0.021, 0.2]]), { z: 0.014, t: 0.012, color: 0xd2ae80 })), ...fruit(0.95, { bowl: 0xf2c6bb, colors: [0xf4da98, 0xcbdaa2, 0xd8e2b2], leaf: 0x8aa274 }).map(g => at(g, tx + 0.05, 0.257, 0.034)), at(thing('mug', 0.7, 0xa9cfe0), tx - 0.15, 0.257, 0.03)]);
    S.put(T, chair(0.40, 0xd9b88c).map(g => at(g, tx - 0.32, 0, -0.01)));
    // ---- your father, and the tongs behind his back
    const M = S.card(1, { z: 0.15, a: KA }), X = 0.47, dh = 0.62, dad = S.put(M, new THREE.Group(), { x: X }), knees = S.body(dad, 'dad-up', dh, { tint: ink.green }), N = 12, SL = 0.225, lo = 0.155, hi = 1.10, y0 = 0.245;
    const tg = tongs({ n: N, L: SL, w: 0.024 }), G = new THREE.Group(); G.position.set(X + 0.004, y0, -0.020); (M.userData.soft).add(G); G.add(tg); const top = new THREE.Group(); G.add(top);
    const kid = S.person('kid-fly', 0.30, { tint: ink.red }), lean = new THREE.Group(); top.add(lean); kid.position.set(0, -0.13, 0.012); lean.add(kid); lean.position.z = 0.045;
    // ---- the tab in the floor. Red things are yours
    const st = S.st, ang = t => lerp(lo, hi, t), tab = S.tab(1, { x: 0.60, y: -0.33, len: 0.29, w: 0.19, out: 0.12, drag: [0, 1, 0.42], reach: 0.2, weight: 0.10, stiff: 70, damp: 9.5, rest: 'back' }), g = tab.grab;
    let up = 0, vy = 0, fast2 = 0, bob = 0, hug = 0, tilt = 0, spin = 0, gold = 0, slow = 0, wob = 0; const state = { ride: 0, lift: 1 }, wt = new THREE.Vector3(), wf = new THREE.Vector3();
    const place = () => { tg.set(ang(up)); top.position.y = tg.top; }; place();
    let aloft = 0, sky = null;
    S.every.push((dt, t) => {
      { const M = st.score, q = smooth(clamp01(g.t * 1.25)); M?.mix('p2', { vol: lerp(0.90, 0.50, q) * (1 - aloft) }, 0.15); M?.mix('p2up', { vol: 0.95 * q * (1 - aloft) }, 0.15); }
      const was = up; up = g.t; vy += ((up - was) / max(dt, 1e-3) - vy) * min(1, dt * 14); wob += (vy * 0.10 - wob) * min(1, dt * 9);
      bob = max(0, bob - dt * 1.6); hug = max(0, hug - dt * 2.4); const rest = 1 - smooth(clamp01(up * 6));
      const give = -dh * 0.8 * (0.06 * hug * abs(cos((1 - hug) * 9)) + 0.012 * bob); knees.dip(give); place(); top.position.y += rest * (0.010 * sin(t * 2.1) + 0.05 * bob * abs(sin(t * 9)) + give);
      // the higher, the further you lie back in the air
      const lie = smooth(clamp01((up - 0.42) / 0.5)) * state.lift; tilt += (lie * 1.12 - tilt) * min(1, dt * 7); lean.rotation.set(-tilt + sin(t * 1.7) * 0.05 * lie, 0, sin(t * 2.3) * 0.05 * rest + sin(t * 1.1) * 0.10 * lie + wob * 0.2);
      tg.rotation.z = 0; gold += (smooth(clamp01((up - 0.45) / 0.4)) - gold) * min(1, dt * 3); void spin; void slow; void fast2;
      // up there the kid flies into the sun: it comes round to the face
      S.own = { ...LIGHT, az: lerp(LIGHT.az, -104, gold), el: lerp(LIGHT.el, 30, gold), sun: LIGHT.sun.map((x, i) => lerp(x, [1.95, 1.36, 0.70][i], gold)), sky: LIGHT.sky.map((x, i) => lerp(x, [0.52, 0.46, 0.42][i], gold)), bloom: 0.055 + 0.10 * gold, expo: 1.04 + 0.05 * gold };
    });
    // ---- the camera goes up with you
    const LOW = [0.02, 0.66, 2.36, 0.28, 0.432, 0.05, 39], MID = [-0.10, 0.94, 2.10, 0.28, 1.32, 0.05, 42], TOP = [0.02, 3.62, 0.66, 0.30, 2.38, 0.10, 52];
    const follow = goal => { const a = clamp01(up / 0.42), b = smooth(clamp01((up - 0.36) / 0.60)); for (let i = 0; i < 7; i++) goal[i] = lerp(lerp(LOW[i], MID[i], smooth(a)), TOP[i], b); kid.getWorldPosition(wt); goal[8] = 0.36; goal[9] = wt.y; goal[10] = 0.12; goal[7] = lerp(0.016, 0.022, b); };
    // ---- the secret: under the rug, in the fold where nobody looks, he puts you down
    const rug = S.tent({ l: 0.40, r: 0.40, pl: 0.40, pr: 0.40, z0: 0.30, z1: 0.74 }), rw = 0.395; for (const s of [1, -1]) { const x = s * rw / 2; S.put(s > 0 ? rug.right : rug.left, [cut(rect(rw, 0.44, x, -0.74, 0.004), { t: 0.0075, color: 0xefe7da }), ...[-0.70, -0.62, -0.42, -0.34].map(y => cut(rect(rw - 0.02, 0.026, x, y), { z: 0.0065, t: 0.003, color: ink.rose })), ...Array.from({ length: 6 }, (_, i) => cut(poly([[s * (0.034 + i * 0.062), -0.52], [s * (0.062 + i * 0.062), -0.548], [s * (0.090 + i * 0.062), -0.52], [s * (0.062 + i * 0.062), -0.492]]), { z: 0.0065, t: 0.003, color: ink.rose })), ...[-0.772, -0.304].flatMap(y => Array.from({ length: 21 }, (_, i) => cut(rect(0.007, 0.036, s * (0.0095 + i * 0.0188), y), { t: 0.003, color: 0xefe7da })))]); }
    // it lies on its back under the rug while the book is open, and stands up half way through the turn
    const sec = S.v({ z: 0.735, a: 135, b: 45 }), H = 0.285, base = 0.095; for (const s of [-1, 1]) { const w = piece(cut(poly([[0, 0.006], [s * (base - 0.006), base - 0.003], [s * 0.078, base], [0, base]]), { t: 0.004, z: -0.004 })); w.rotation.z = -s * PI / 4; S.put(s > 0 ? sec.right : sec.left, w); }
    for (const s of [-1, 1]) { const f = S.person('dad-putdown', H, { half: s, fold: 0.05, tint: ink.green }); (s > 0 ? sec.right : sec.left).add(f); f.position.set(0, base, 0); f.rotation.z = 0; sec['fig' + s] = f; }
    // panels of a leaning V keep x along the glue line, so the figure turns to stand along the crease
    const stand = () => { for (const s of [-1, 1]) { const f = sec['fig' + s], a = s * (PI / 2 - 45 * PI / 180); f.rotation.z = -a; const o = new THREE.Vector3(0, base, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -a); f.position.copy(o); } }; stand(); const under = k => { const e = clamp01((PI - k.th) / 0.7), b = clamp01(k.th / 1.2); for (const s of [-1, 1]) { sec['fig' + s].visible = k.th < PI - 0.05; sec['fig' + s].scale.z = max(0.04, min(e, b)); } }; for (const s of [-1, 1]) S.press.splice(S.press.indexOf(sec['fig' + s]), 1); S.press.push({ press: (s, k) => under(k) });

    const land = () => { aloft = 0; sky?.stop(0.4); sky = null; st.score?.once('land', { vol: 0.9 }); hug = 1; bob = 0.7; st.eyes.shake = 0.5; st.sfx('catch'); };
    const fall = async (hard = 1) => { g.on = false; g.goal = 0; st.sfx('fall'); await st.until(() => g.t < 0.03, { auto: () => { g.goal = 0; } }); g.goal = null; g.move(0); g.v = 0; land(); void hard; };
    return {
      tab, tg, K, async play(st) {
        const e = st.eyes, face = () => kid.localToWorld(wf.set(0, 0.225, 0.03)), ride = on => { e.follow = on ? follow : null; e.face = face; e.time = on ? 0.5 : e.time; };
        st.voice.ready('p2.*'); st.wait(0.8).then(() => st.score?.pair('p2', 0.9, 'p2up', 0)); st.shot({ p: [0.0, 0.84, 2.46], t: [0.18, 0.436, 0.03], fov: 37, ap: 0.014 }, 2.4); st.wait(2.2).then(() => st.shot({ p: [0.05, 0.90, 2.36], t: [0.24, 0.415, 0.05], f: [0.42, 0.55, 0.36], fov: 37, ap: 0.016 }, 6)); await st.wait(0.9);
        await st.say('p2.words'); await st.wait(0.2); st.words.clear();
        await st.three('p2.kid', { mark: '!', loud: 0.9, each: l => { bob = max(bob, l * 1.5); } }); bob = 1;
        // the first time: all the way
        g.on = true; ride(true); st.say('p2.up', { lines: [0, 1] }); await st.until(() => g.t > 0.1, { hint: g, auto: () => { g.goal = 0.72; } }); st.sfx('rise'); st.words.clear(); g.min = 0;
        await st.say('p2.up', { lines: [1, 6] }); if (g.t < 0.93) await st.until(() => g.t > 0.93, { hint: g, auto: () => { g.goal = 1; } });
        st.hands.drop(); g.on = false; g.goal = 1; st.words.clear(); aloft = 1; sky = st.score?.once('high'); st.time = 0.6; const over = st.tween(5.4, p => { e.spin = p * PI; }); await st.say('p2.up', { lines: [6, 11] }); await over;
        st.time = 1; st.words.clear(); st.tween(0.55, p => { e.spin = PI * (1 + p); }).then(() => { e.spin = 0; }); await fall(); ride(false); st.shot({ p: [0.10, 0.62, 1.44], t: [0.42, 0.705, 0.12], fov: 36, ap: 0.024 }, 0.9);
        await st.say('p2.up', { lines: [11, 13] }); await st.say('p2.dad.catch'); await st.wait(0.2); st.words.clear(); await st.say('p2.dad.last1', { show: true }); await st.wait(0.15); await st.say('p2.lying1'); await st.wait(0.3);
        // again, seen from the table: a lift as tall as the lamp shoots out of the book
        st.words.clear(); state.lift = 0.12; st.shot({ p: [-0.66, 1.05, 4.95], t: [0.24, 1.02, 0], fov: 38, ap: 0.006 }, 1.6); g.on = true; g.max = 1; let best = 0; await st.until(() => { best = max(best, g.t); return best > 0.9 || (best > 0.35 && !g.held && g.t < best - 0.1); }, { hint: g, auto: () => { g.goal = 1; } }); st.sfx('rise');
        await st.wait(0.7); await fall(); st.shot({ p: [0.10, 0.62, 1.44], t: [0.42, 0.705, 0.12], fov: 36, ap: 0.024 }, 1.5); await st.wait(0.7); await st.say('p2.dad.last2', { show: true }); await st.say('p2.lying2'); await st.wait(0.3); st.words.clear();
        // and with every letter a capital. This time you see it from below
        await st.say('p2.capital', { lines: [0, 1] }); await st.three('p2.kid', { mark: '!', loud: 0.95, each: l => { bob = max(bob, l * 1.8); e.shake = max(e.shake, l * 0.7); } });
        await st.say('p2.capital', { lines: [1, 2] }); st.shot({ p: [0.05, 0.90, 2.36], t: [0.24, 0.415, 0.05], f: [0.42, 0.55, 0.36], fov: 37, ap: 0.016 }, 1.5); await st.say('p2.dad.groan'); st.words.clear(); state.lift = -0.74; g.on = true; g.max = 1; await st.until(() => g.t > 0.12, { hint: g, auto: () => { g.goal = 1; } }); st.sfx('rise'); st.say('p2.capital', { lines: [2, 3] });
        // from down there nobody could reach the tab: so the view goes down when it is well on its way, and the last bit it runs by itself
        let far = 0; await st.until(() => { far = max(far, g.t); return far > 0.6 || (far > 0.3 && !g.held); }, { hint: g, auto: () => { g.goal = 1; } }); st.hands.drop(); g.on = false; g.stiff = 26; g.goal = 1; st.shot({ p: [0.86, 0.40, 1.9], t: [0.40, 1.30, 0.1], fov: 54, ap: 0.012 }, 1.1); await st.until(() => g.t > 0.88); await st.wait(0.3); aloft = 1; sky = st.score?.once('high'); st.time = 0.45; e.follow = goal => { kid.getWorldPosition(wt); goal[3] = wt.x; goal[4] = wt.y + 0.06 + 0.17 * (1 - clamp01(up)); goal[5] = wt.z; goal[0] = 0.72; goal[1] = 0.98; goal[2] = 1.42; goal[6] = 40; goal[8] = wt.x; goal[9] = wt.y; goal[10] = wt.z; }; e.face = face; await st.wait(1.7); st.time = 1; g.stiff = 70;
        const quick = e.time; e.time = 0.2; await fall(); e.time = quick; e.follow = null; state.lift = 1; st.shot({ p: [0.12, 0.62, 1.54], t: [0.40, 0.69, 0.10], fov: 35, ap: 0.022 }, 1.8); await st.wait(0.8); st.words.clear(); await st.say('p2.end'); await st.wait(0.8);
      },
    };
  },
};
void [put, ring, piece, reseed, rr, stroke, curve, blob];
