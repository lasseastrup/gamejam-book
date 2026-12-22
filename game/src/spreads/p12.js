// Page 12. The kitchen, and you are the one in the chair by the window. The tab is orange now and goes without you: for
// once nothing here is yours to do but let the light in, and laugh. The sun throws three people onto the wall, though
// only one of them is in the room. And then you shout it with them, and the tab is yours again: one pull for every word.
import * as THREE from 'three';
import { cut, circ, rect, poly, ink, piece, blob } from '../paper/sheet.js';
import { lerp } from '../paper/kit.js';
import { Spring } from '../paper/lift.js';
import { kitchen, KA } from './kitchen.js';
import { solid } from '../core/material.js';
import { CASTS } from '../core/gfx.js';
import { Specs } from '../play/specs.js';
import { between, clamp01, smooth } from '../core/light.js';
const { sin, cos, tan, PI, max, min, sqrt, exp } = Math, AZ = -128, EL = 10.5, D = PI / 180;

const LOW = { az: AZ, el: EL, leaf: 0, size: 0.0085, bloom: 0.07, vig: 0.46, sat: 1.06, sun: [2.35, 1.36, 0.60], sky: [0.25, 0.25, 0.32], room: [0.50, 0.36, 0.26], expo: 1.02 };
const DUSK = { ...LOW, sky: [0.24, 0.26, 0.35], room: [0.30, 0.27, 0.29] };
const HK = 0.52, HC = 0.265, HOLD = 0.400, G = 2.5, SIDE = 78 * D;

export const p12 = {
  hour: 17.5, light: DUSK, shot: { p: [0.0, 0.90, 2.62], t: [-0.02, 0.40, 0.02], fov: 36, ap: 0.013 },
  build(S) {
    const st = S.st, K = kitchen(S, { year: 9, tissue: 0xffc892, bare: true }); K.lamp.scale.setScalar(0.74); K.br.left.add(K.lamp); K.lamp.position.x = -0.235;
    // ---- the window you sit at. It stands outside the book, where the evening comes in, and all you see of it is what it does to the light
    const win = new THREE.Group(), R = 1.75, sx = sin(AZ * D), sz = -cos(AZ * D); win.position.set(sx * R, 0, sz * R); win.rotation.y = Math.atan2(sx, sz); S.room(win); const TOP = 1.86, SILL = 0.085;
    const wall = (w, h, x, y) => { const m = piece([cut(rect(w, h, x, y), { t: 0.02 })]); m.layers.set(CASTS); m.userData.noCheck = true; m.frustumCulled = false; return m; }, sides = [-1, 1].map(s => { const m = wall(2.0, 3.6, s * 2.26, -0.4); win.add(m); return m; }), top = wall(3.0, 2.2, 0, TOP), foot = wall(3.0, 0.5, 0, SILL - 0.5), bars = wall(0.040, TOP, 0.90, 0), bar2 = wall(2.8, 0.034, 0, 1.70), blind = new THREE.Group(), roll = piece([cut(poly([[-1.30, 0], ...Array.from({ length: 27 }, (_, i) => [-1.30 + 2.6 * i / 26, i % 2 ? -0.045 : 0]), [1.30, 0], [1.30, 1.9], [-1.30, 1.9]]), { t: 0.012 })]); roll.layers.set(CASTS); roll.userData.noCheck = true; roll.frustumCulled = false; blind.add(roll); win.add(top, foot, bars, bar2, blind);
    // its cord hangs down into the picture
    const cord = new THREE.Group(), red = solid({ color: 0xc4161c, rough: 0.55, sheen: 0.4 }), cm = (g, m = red) => { const o = new THREE.Mesh(g, m); o.layers.enable(CASTS); o.userData.noCheck = true; return o; }, line = cm(new THREE.CylinderGeometry(0.0062, 0.0062, 3, 8)), knob = cm(new THREE.LatheGeometry([[0.0, 0.0], [0.016, 0.002], [0.027, 0.016], [0.031, 0.036], [0.027, 0.058], [0.016, 0.074], [0.011, 0.084], [0.0, 0.088]].map(p => new THREE.Vector2(...p)), 28)); line.position.y = 1.58; cord.add(line, knob); const hang = new THREE.Group(); hang.add(cord); S.room(hang); hang.position.set(-0.80, 0, 0.86); hang.userData.noCheck = true;
    const CY = 0.50, pull = S.grab({ sound: 'cloth', reach: 0.17, wide: 1.5, weight: 0.10, stiff: 40, damp: 11, at: t => hang.localToWorld(new THREE.Vector3(0, CY + 0.04 - 0.30 * t, 0)), rest: 'stay', set: (t, d) => { swing += d * 0.4; } }); let swing = 0, sv = 0;
    // ---- you, in your chair
    const cv = S.card(-1, { z: 0.005, a: KA }); S.put(cv, S.person('you-old-shout', 0.47, { tint: ink.red, deep: 0.8 }), { x: -0.80, z: 0.006 }); S.hide(cv, { x: -0.660, y: 0.018, z: -0.014 }, { h: 0.150, r: 0.09, hop: 0.06, flip: true });
    // ---- them, in the middle of the room
    const kv = S.v({ z: 0.45, a: KA }), kb = S.bent(kv, { z: 0.012 }), sb = S.bent(kv, { z: -0.040 }), fb = S.bent(kv, { y: HOLD, z: -0.026 }), spring = new Spring(sb, { w: 0.020 }); for (const s of [-1, 1]) { const c = S.person('grandkid-fly', HC, { half: s, tint: 0x4a90d0, deep: 0.9 }); (s < 0 ? fb.L : fb.R).add(c); fb.parts.push(c); } const knees = S.body(kb, 'kid2-grown', HK, { tint: ink.orange, deep: 0.9 });
    // ---- and two more, who have been standing here edgeways all along, each pair on a small turntable
    const ghost = (side, x, y, big, small, tint, c2, hb, hc) => { const g = S.prop(side, { x, y, h: 0.70, w: 0.05, lean: PI / 2, turn: -side * SIDE }), f = new THREE.Group(), knees = S.body(Object.assign(f, { parts: g.parts }), big, hb, { tint, deep: 0.45 }), c = new THREE.Group(), q = S.person(small, hc, { tint: c2, deep: 0.45 }), pole = piece([cut(rect(0.030, 1, 0, 0), { t: 0.003 })]); g.up.add(f, c, pole); c.add(q); f.position.z = 0.018; c.position.z = 0.0; pole.position.z = -0.003; g.parts.push(q); const disc = [cut(circ(0.062, x, y), { t: 0.004, color: 0xf3e6cf, seg: 40 }), cut(rect(0.104, 0.010, x, y - 0.005, 0.004), { z: 0.0036, t: 0.0012, color: 0xc9b08a })], table = S.put(side > 0 ? S.R.g : S.L.g, new THREE.Group(), { x, y }); { const m = piece(disc); m.position.set(-x, -y, 0); table.add(m); } return { g, table, knees, c, pole, side, x, z: -y, hold: hb * 0.77 }; };
    const A = ghost(-1, -0.42, -0.56, 'dad-up', 'kid-fly', ink.green, ink.red, HK, HC), C = ghost(1, 0.46, -0.44, 'you-lift', 'kid2-fly', ink.red, ink.orange, HK * 0.97, HC);
    // ---- the same tab. It is not your colour any more, on top
    const tab = S.tab(1, { x: 0.215, y: -0.505, len: 0.235, w: 0.17, out: 0.115, color: ink.orange, under: ink.red, reach: 0.20, weight: 0.10, stiff: 70, damp: 10, rest: 'back' }), g = tab.grab; g.on = false;
    // ---- how high, how fast, how deep the knees
    const kin = [0, 1, 2].map(() => ({ y: 0, v: 0, up: false, d: 0, dv: 0, wind: 0, pre: 0, h: 0.4, n: 0 })); let mine = null, face = 0, dance = 0, beat = 0, gold = 0, look = 0, tt = 0;
    const toss = (i, h = 0.40) => { const k = kin[i]; if (k.up || k.wind > 0) return false; k.wind = 0.34; k.h = h; return true; }, all = h => { for (let i = 0; i < 3; i++) toss(i, h); }, fling = (i, h) => { const k = kin[i]; Object.assign(k, { wind: 0, pre: 0, up: true, v: sqrt(2 * G * h), dv: 0.75 }); };
    const step = (k, dt) => { if (k.wind > 0) { k.dv += ((-0.060 - k.d) * 200 - k.dv * 20) * dt; k.wind -= dt; if (k.wind <= 0) { k.wind = 0; k.up = true; k.v = sqrt(2 * G * k.h); k.dv = 0.75; if (k === kin[0]) st.sfx('whoosh', { vol: 0.35 }); } } else k.dv += ((-0.066 * k.pre - k.d) * 170 - k.dv * 13) * dt; k.d += k.dv * dt; if (k.up) { k.v -= G * dt; k.y += k.v * dt; if (k.y <= 0 && k.v < 0) { k.dv += k.v * 0.42; k.y = 0; k.up = false; k.v = 0; k.n++; if (k === kin[0]) st.sfx('catch', { vol: 0.4 }); } } };
    // kin[0]: the two in the room. 1: your father and you. 2: you and yours
    const place = t => {
      const o = smooth(clamp01((S.open - 0.90) / 0.09)), a = kin[0], d0 = HOLD * a.d * 1.5; knees.dip(d0); fb.position.y = HOLD + d0 + a.y * o; fb.rotation.z = (0.10 * sin(t * 5.1) * min(1, a.y * 5) + 0.02 * sin(t * 2)) * o; kb.rotation.z = 0.012 * sin(t * 1.4) * o; spring.set(max(0.05, fb.position.y + 0.06));
      for (const [q, k] of [[A, kin[1]], [C, kin[2]]]) { const d = q.hold * k.d * 1.5; q.knees.dip(d); q.c.position.y = q.hold + d + k.y * o; q.c.rotation.z = 0.10 * sin(t * 5.3 + q.side) * min(1, k.y * 5) * o; q.pole.scale.y = max(0.05, q.c.position.y + 0.08); const f = smooth(face) * o, cam = st.gfx.cam.position, hide = o > 0 ? Math.atan2(cam.x - q.x, max(0.3, cam.z - q.z)) + (q.side < 0 ? PI / 2 : -PI / 2) : 0; q.g.turn = lerp(lerp(-q.side * SIDE, hide, o), -q.side * 10 * D, f); q.g.slim = lerp(0.30, 1, f); q.g.set(); q.table.rotation.z = q.g.turn; }
      const p = pull.t, e = lerp(SILL - 0.02, TOP, p * lerp(0.72, 1, p)) + (1 - S.open) * 1.6; blind.position.y = min(TOP, e); sides[0].position.x = -(1 - S.open) * 2.2; sides[1].position.x = (1 - S.open) * 2.2; foot.position.y = -(1 - S.open); cord.position.y = CY - 0.30 * p + (1 - S.open) * 2.4; hang.visible = S.open > 0.3; hang.rotation.z = swing; hang.position.y = 0;
    };
    S.every.push((dt, t) => {
      const n = dt > 0.02 ? 2 : 1; for (let i = 0; i < n; i++) for (const k of kin) step(k, dt / n); tt += ((kin[0].wind > 0 || kin[0].up ? 1 : 0) - tt) * min(1, dt * 10); if (mine) for (const i of mine) kin[i].pre = kin[i].up ? 0 : smooth(clamp01(g.t * 1.2)); else g.move(tt); sv += (-swing * 30 - sv * 1.4) * dt; swing += sv * dt; swing = max(-0.12, min(0.12, swing));
      if (dance > 0) { beat -= dt; if (beat <= 0) { beat = 2.15; all(0.40); } } look += (kin[0].y - look) * min(1, dt * 3.4); place(t); S.own = between(DUSK, LOW, smooth(clamp01(pull.t * 0.9 + gold)));
    }); const specs = new Specs(S); st.need; S.tap(kb, 0.24, () => { if (pull.t > 0.9) all(0.44); }, 0.3); place(0);
    const SEE = { p: [0.34, 0.60, 2.08], t: [0.19, 0.45, 0.10], fov: 35, ap: 0.010, f: [0.0, 0.5, 0.45] }, WALL = { p: [0.30, 0.56, 1.72], t: [0.40, 0.45, 0.05], fov: 35, ap: 0.008, f: [0.45, 0.4, 0.15] }, SOFT = { p: [0.0, 0.60, 1.92], t: [0.0, 0.52, 0.30], fov: 38, ap: 0.012 }, HAND = { p: [0.30, 0.90, 2.80], t: [0.08, 0.580, 0.26], f: [0.1, 0.6, 0.40], fov: 41, ap: 0.010 }, HIGH = { p: [0.50, 0.46, 2.50], t: [0.03, 0.88, 0.32], f: [0.0, 1.1, 0.42], fov: 42, ap: 0.012 };
    const up = goal => { const k = look; goal[1] -= k * 0.22; goal[4] += k * 0.62; goal[9] = 0.5 + k * 0.5; };
    return {
      pull, specs, tab, all, toss, pairs: [A, C], HAND, hold: (i, y) => { const k = kin[i]; k.up = false; k.y = y; k.v = 0; place(0); S.every.push(() => { k.y = y; k.up = false; k.v = 0; }); }, facing: k => { face = k; place(0); }, SEE, WALL, SOFT, HIGH, states: { light: () => pull.move(1), meet: () => { face = 1; place(0); } }, async play(st) {
        let hit = null; const at = [0.12, 3.62, 7.12, 14.0], strike = k => { hit?.stop(0.35); hit = st.score?.once('th', { off: at[k] - 0.02, ...(k < 3 ? { dur: 3.2, out: 0.4 } : {}) }); };
        const say = (id, o) => st.say(id, o), e = st.eyes; st.voice.ready('p12.*'); await st.wait(0.9); const s0 = say('p12.intro', { lines: [0, 1] }); st.shot({ p: [-0.10, 0.74, 2.42], t: [-0.02, 0.42, 0.16], fov: 36, ap: 0.012 }, 3.0); await s0;
        // let the evening in
        await st.reach(pull, 1, { d: 3.0 }); pull.on = false; pull.goal = null; st.hands.drop(); st.sfx('settle', { vol: 0.25 }); specs.enter(2.2); st.shot(SEE, 2.6); await say('p12.intro', { lines: [1, 3] }); all(0.34); await say('p12.intro', { lines: [3, 4] }); await st.wait(0.3); e.follow = up; e.time = 0.55;
        st.wait(0.35).then(() => all(0.42)); await say('p12.intro', { lines: [4, 5] }); st.wait(0.2).then(() => all(0.50)); await say('p12.intro', { lines: [5, 6] }); await st.wait(0.4); e.follow = null; st.shot(WALL, 3.2); await say('p12.intro', { lines: [6, 7] }); all(0.42); await say('p12.intro', { lines: [7, 8] }); await st.wait(0.9); st.words.clear();
        // last one
        st.shot(SEE, 2.2); await say('p12.gk', { quiet: true }); await say('p12.kid.last', { show: true }); await st.wait(0.35); const l = say('p12.lying'); await st.wait(0.5); all(0.50); await l; await st.wait(0.5); st.tween(0.8, p => { specs.laugh = p; }); await say('p12.glasses'); st.wait(0.2).then(() => all(0.40));
        await st.reach(specs.grab, 1, { d: 1.7 }); specs.grab.on = false; specs.grab.goal = null; st.hands.drop(); st.tween(1.4, p => { specs.laugh = 1 - p; }); st.sfx('settle', { vol: 0.2 }); st.words.clear(); st.shot(SOFT, 5.0); st.tween(5, p => { st.gfx.look.dream = 0.16 * p; }); await st.wait(1.2);
        // you could tell them
        dance = 1; beat = 0.2; await say('p12.tell'); await st.wait(1.0); st.words.clear(); await say('p12.dont', { lines: [0, 2] }); st.tween(3.4, p => { face = p; }); await say('p12.dont', { lines: [2, 4] }); dance = 0; st.shot({ p: [-0.20, 0.60, 1.80], t: [-0.24, 0.62, 0.40], fov: 38, ap: 0.012 }, 4.0); st.wait(1.0).then(() => toss(1, 0.46)); await say('p12.dont', { lines: [4, 5] }); await st.wait(0.8); st.words.clear();
        // back on your nose. And now that you can see again, they are still there
        dance = 1; beat = 0.5; st.shot({ ...HAND, p: [0.14, 0.72, 2.46], t: [0.04, 0.50, 0.30] }, 4.0); st.tween(4, p => { st.gfx.look.dream = 0.16 * (1 - p); }); await st.reach(specs.grab, 0, { d: 1.6 }); specs.grab.on = false; specs.grab.goal = null; st.hands.drop(); specs.grab.move(0); st.sfx('settle', { vol: 0.2 }); await st.wait(1.6); specs.leave(2.2); await st.wait(1.4); dance = 0;
        // and shout it with them. The tab is yours once more, one pull for every word, and with every word there is one more of you in the air
        st.shot(HAND, 3.6); st.score?.drop('p12', 2.6); await say('p12.shout'); await st.until(() => kin.every(k => !k.up && k.wind <= 0), {}); st.words.clear(); const three = st.words.line([['ONE', ''], ['MORE', ''], ['TIME!', '']], true, true); st.wait(0.1).then(() => st.lead(g, 0.22, 0.34)).then(mine => { if (mine) g.goal = 0; }); st.duck(0.8);
        for (const [i, who] of [[1], [1, 2], [0, 1, 2]].entries()) {
          mine = who; g.on = true; g.lureTo = 1; await st.until(() => g.t > 0.80 && who.every(k => !kin[k].up), { hint: g, auto: () => st.lead(g, 1, 0.6) }); g.on = false; g.goal = 0; st.hands.drop(); mine = []; who.forEach(k => fling(k, i < 2 ? 0.44 : 0.62)); st.sfx('whoosh', { vol: 0.35 + 0.1 * i }); strike(i); e.shake = 0.25 + 0.2 * i; three.spans[i].classList.add('on'); say('p12.you.shout', { lines: [i, i + 1], tight: true, quiet: true }); if (i < 2) await st.until(() => g.t < 0.05, {});
        }
        st.shot(HIGH, 1.1); st.wait(1.5).then(() => { st.duck(1); say('p12.gk', { quiet: true }); }); await st.until(() => kin[0].up && kin[0].v < 0.75, {}); strike(3); st.tween(0.5, p => { st.time = lerp(1, 0.10, p); }); await st.wait(3.4); await st.tween(1.4, p => { st.time = lerp(0.10, 1, p); }); await st.wait(1.2); mine = null;
        // and they go back to where they have always been: edgeways, and on the wall
        st.score?.bed('p12', { vol: 0.9, fade: 2.5 }); st.words.clear(); st.tween(2.4, p => { face = 1 - p; }); st.sfx('ratchet', { vol: 0.25 }); st.shot(SEE, 3); await st.wait(2.2); await say('p12.end', { lines: [0, 1] }); await st.wait(0.15); await say('p12.kid.groan', { show: true }); const s2 = say('p12.end', { lines: [1, 2] }); dance = 1; beat = 0; await s2; await st.wait(1.4); st.words.clear(); st.shot({ ...p12.shot, p: [-0.05, 0.86, 2.70] }, 4); await st.wait(3.2);
      },
    };
  },
};
void [circ, blob, tan, exp];
