// The browser half of tools/check/folds.js: folds a spread from open to shut in
// small steps and finds where paper passes through paper. At each step it cuts
// every pair of card faces against each other (counting only where both are
// solid paper, clear of the pages a card's foot is glued to), watches parallel
// cards for changing places, and tests every card against the two pages and
// against the page edges (nothing may stick out of the shut book). At the open
// spread it also pokes every card, to see that the little give a poked card
// makes takes it into nothing, not even the card it's glued to.
// It is injected into the page before the game starts, and adds window.__folds.
window.__folds = (() => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const tx = (e, x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
  const at = (Q, s, t) => add(add(Q.O, mul(Q.E1, s)), mul(Q.E2, t));
  // the page's size (book.js), and the angle every standing card folds at (pieces.js)
  const PW = 1.25, PD = 1.0, LA = 100 * Math.PI / 180;

  const solid = (p, u, v) => {
    const mk = p.mask; if (!mk) return true;
    const x = Math.min(mk.w - 1, Math.max(0, Math.floor(u * mk.w)));
    const y = Math.min(mk.h - 1, Math.max(0, Math.floor((1 - v) * mk.h)));
    return mk.alpha[y * mk.w + x] > 100;
  };
  const shown = p => { for (let o = p.root; o; o = o.parent) if (!o.visible) return false; return true; };
  const ancestors = p => { const a = []; for (let q = p.o && p.o.parent; q; q = q.o && q.o.parent) a.push(q); return a; };
  const related = (a, b) => ancestors(a).includes(b) || ancestors(b).includes(a);

  function quads(spread) {
    const out = [];
    for (const p of spread.pieces) {
      if (!p.front || !p.meshes || !p.visible || !shown(p)) continue;
      for (const m of p.meshes) {
        if (m.userData.isBack || !m.geometry.attributes.uv) continue;
        const pos = m.geometry.attributes.position.array, uv = m.geometry.attributes.uv.array, e = m.matrixWorld.elements;
        const P00 = tx(e, pos[0], pos[1], pos[2]), P10 = tx(e, pos[3], pos[4], pos[5]), P01 = tx(e, pos[6], pos[7], pos[8]);
        const E1 = sub(P10, P00), E2 = sub(P01, P00), n = cross(E1, E2), nl = len(n);
        if (nl < 1e-10) continue;
        out.push({ p, k: p.id + '#' + out.filter(q => q.p === p).length, O: P00, E1, E2, n: mul(n, 1 / nl), u0: uv[0], u1: uv[2] });
      }
    }
    return out;
  }
  function pages(spread) {
    const skin = spread.surfL.position.y;
    return [spread.frameL, spread.frameR].map(f => {
      const e = f.matrixWorld.elements, n = [e[4], e[5], e[6]], l = len(n);
      return { O: [e[12], e[13], e[14]], n: mul(n, 1 / l), skin };
    });
  }
  const above = (X, pg) => Math.min(...pg.map(q => dot(sub(X, q.O), q.n) - q.skin));

  // Where B's plane cuts A, inside B, through solid card on both, clear of the
  // pages' faces (a card's foot is glued there): how long that cut is.
  function cut(A, B, pg, step = 0.0025) {
    const cs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const ds = cs.map(([s, t]) => dot(sub(at(A, s, t), B.O), B.n));
    if (Math.max(...ds.map(Math.abs)) < 0.0006) return null;          // lying on it
    const cuts = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, a = ds[i], b = ds[j];
      if ((a > 0) !== (b > 0)) { const k = a / (a - b); cuts.push([cs[i][0] + (cs[j][0] - cs[i][0]) * k, cs[i][1] + (cs[j][1] - cs[i][1]) * k]); }
    }
    if (cuts.length < 2) return null;
    // two halves meeting along a shared crease only touch
    const onEdge = (a, b) => [0, 1].some(i => [0, 1].some(e => Math.abs(a[i] - e) < 2e-3 && Math.abs(b[i] - e) < 2e-3));
    if (onEdge(cuts[0], cuts[1])) return null;
    const [c0, c1] = cuts, L = len(sub(at(A, ...c1), at(A, ...c0))), n = Math.max(2, Math.ceil(L / step));
    const g11 = dot(B.E1, B.E1), g12 = dot(B.E1, B.E2), g22 = dot(B.E2, B.E2), det = g11 * g22 - g12 * g12;
    let hit = 0, where = null;
    for (let i = 0; i <= n; i++) {
      const k = i / n, sA = c0[0] + (c1[0] - c0[0]) * k, tA = c0[1] + (c1[1] - c0[1]) * k, X = at(A, sA, tA);
      const r = sub(X, B.O), r1 = dot(r, B.E1), r2 = dot(r, B.E2);
      const sB = (g22 * r1 - g12 * r2) / det, tB = (g11 * r2 - g12 * r1) / det;
      if (sB < 0 || sB > 1 || tB < 0 || tB > 1) continue;
      if (!solid(A.p, A.u0 + (A.u1 - A.u0) * sA, tA) || !solid(B.p, B.u0 + (B.u1 - B.u0) * sB, tB)) continue;
      if (above(X, pg) < 0.004) continue;
      hit += L / n; if (!where) where = X.map(v => +v.toFixed(3));
    }
    return hit > 0 ? { len: hit, where } : null;
  }
  // Two parallel cards: does solid card on A lie over solid card on B (seen
  // along their normal), clear of the pages?
  function overlap(A, B, pg) {
    const g11 = dot(B.E1, B.E1), g12 = dot(B.E1, B.E2), g22 = dot(B.E2, B.E2), det = g11 * g22 - g12 * g12;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const s = i / 12, t = j / 12;
      if (!solid(A.p, A.u0 + (A.u1 - A.u0) * s, t)) continue;
      const X = at(A, s, t);
      if (above(X, pg) < 0.004) continue;
      const r = sub(X, B.O), r1 = dot(r, B.E1), r2 = dot(r, B.E2);
      const sB = (g22 * r1 - g12 * r2) / det, tB = (g11 * r2 - g12 * r1) / det;
      if (sB < 0 || sB > 1 || tB < 0 || tB > 1) continue;
      if (solid(B.p, B.u0 + (B.u1 - B.u0) * sB, tB)) return X.map(v => +v.toFixed(3));
    }
    return null;
  }
  // The outline of the solid card on a face, as (s, t) on it: the two ends of
  // each row of its picture's mask, so that no thin part (a pole, a string)
  // slips between the points tested.
  const outlines = new Map();
  function outline(Q) {
    const mk = Q.p.mask, key = Q.k;
    if (outlines.has(key)) return outlines.get(key);
    const pts = [];
    if (!mk) { for (const s of [0, 1]) for (const t of [0, 1]) pts.push([s, t]); }
    else {
      const ia = Math.max(0, Math.floor(Math.min(Q.u0, Q.u1) * mk.w)), ib = Math.min(mk.w - 1, Math.ceil(Math.max(Q.u0, Q.u1) * mk.w) - 1);
      const toS = u => Math.min(1, Math.max(0, (u - Q.u0) / (Q.u1 - Q.u0)));
      for (let j = 0; j < mk.h; j++) {
        let i0 = -1, i1 = -1;
        for (let i = ia; i <= ib; i++) if (mk.alpha[j * mk.w + i] > 100) { if (i0 < 0) i0 = i; i1 = i; }
        if (i0 < 0) continue;
        for (const t of [1 - j / mk.h, 1 - (j + 1) / mk.h]) pts.push([toS(i0 / mk.w), t], [toS((i1 + 1) / mk.w), t]);
      }
    }
    outlines.set(key, pts);
    return pts;
  }
  // Solid card on the wrong side of a page (through it).
  function through(Q, pg) {
    let worst = 0;
    for (const [s, t] of outline(Q)) worst = Math.min(worst, above(at(Q, s, t), pg));
    return worst;
  }

  // Solid card outside the book: past the pages' outer edge, or their front or
  // back edge (in the gutter frame: s along the page from the spine, z along it).
  // inv: the gutter frame's inverse world matrix (its elements).
  function outside(Q, spread, inv) {
    const delta = spread.delta, cd = Math.cos(delta), sd = Math.sin(delta);
    let worst = -9, where = null;
    for (const [s, t] of outline(Q)) {
      const X = at(Q, s, t), e = inv;
      const x = e[0] * X[0] + e[4] * X[1] + e[8] * X[2] + e[12], y = e[1] * X[0] + e[5] * X[1] + e[9] * X[2] + e[13], z = e[2] * X[0] + e[6] * X[1] + e[10] * X[2] + e[14];
      const sv = y * sd + Math.abs(x) * cd, o = Math.max(sv - PW, Math.abs(z) - PD / 2);
      if (o > worst) { worst = o; where = [+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]; }
    }
    return { worst, where };
  }

  // How far a standing card at the layers' angle would stick out when the spread
  // shuts: past the spine, the page's outer edge, its front edge, its back edge.
  function parts(p) {
    if (!p.ext || (p.mount !== 'wing' && p.mount !== 'vfold') || p.crease) return null;
    const { x0, x1, y0, y1 } = p.ext, alpha = p.alpha ?? LA;
    const sa = Math.sin(alpha), ca = Math.cos(alpha), sg = ca >= 0 ? 1 : -1;
    const vf = p.mount === 'vfold', along = vf ? 0 : Math.abs(p.at.x) / sa, z0 = vf ? p.at.z : p.at.z - along * ca;
    const sMin = vf ? -0.002 : 0.004;
    let spine = -9, outer = -9, front = -9, back = -9;
    for (const cx of [x0, x1]) for (const cy of [y0, y1]) {
      const a = along + (vf ? Math.abs(cx) : p.side === 'R' ? cx : -cx);
      const sv = a * sa + cy * Math.abs(ca), z = z0 + a * ca - cy * sa * sg;
      spine = Math.max(spine, sMin - sv); outer = Math.max(outer, sv - (PW - 0.012));
      front = Math.max(front, z - (PD / 2 - 0.012)); back = Math.max(back, -PD / 2 + 0.012 - z);
    }
    const r = v => +v.toFixed(3);
    return { spine: r(spine), outer: r(outer), front: r(front), back: r(back), w: r(x1 - x0), h: r(y1 - y0) };
  }
  const desc = p => ({ over: parts(p), id: p.id, mount: p.mount, alpha: p.alpha == null ? null : Math.round(p.alpha * 180 / Math.PI), scenery: !!p.scenery, z: +(p.at?.z ?? 0).toFixed(3), x: +(p.at?.x ?? 0).toFixed(3), layer: p.o.layer || 0, crease: !!p.crease, fold: +(p.fold || 0).toFixed(2) });

  // Poked, or speaking, a card gives a little on its fold (pieces.js, _give):
  // each card on its own, then all of them at once, a quarter, half, three
  // quarters and all of the way (a thin card can be passed right through
  // between two looks far apart), and a sticker on the page at both ends of
  // its jiggle. Nothing that moves may go into another card, the card it's
  // glued to included, or through a page. Only what the give adds is
  // reported: a pair that cuts at rest as well is left to the sweep (or, glued
  // together, reported once, as at rest).
  const GIVE = [3, 2, 1.5, 1].map(k => Math.PI / (22 * k)), JIGGLE = [Math.PI / 34, 3 * Math.PI / 34];
  function wiggles(spread, ps, deg, pairs, pagesHit) {
    const keep = ps.map(p => [p.wob, p.wobT, p.hover, p.swing, p.swingV]);
    const pose = (moving, ph) => {
      for (const p of ps) { p.wob = 0; p.hover = false; p._giveRoom = null; }   // (its room is measured afresh)
      for (const p of moving) { p.wob = 1; p.wobT = ph; }
      for (const p of ps) p.update(0);
      spread.group.updateMatrixWorld(true);
      for (const p of ps) { const k = keep[ps.indexOf(p)]; p.swing = k[3]; p.swingV = k[4]; }
    };
    const carried = p => ps.filter(q => q === p || ancestors(q).includes(p));
    const key = (A, B) => [A.p.id, B.p.id].sort().join(' x ');
    // what cuts, or goes through a page, with nothing giving
    pose([], 0);
    const pg = pages(spread), rest = new Set(), restPage = new Set();
    let qs = quads(spread);
    for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
      const A = qs[i], B = qs[j];
      if (A.p === B.p || (A.p.mount === 'flat' && B.p.mount === 'flat') || Math.abs(dot(A.n, B.n)) > 0.9995) continue;
      const h = cut(A, B, pg);
      if (!h) continue;
      rest.add(key(A, B));
      if (!related(A.p, B.p)) continue;
      const k = key(A, B) + ' (glued)';
      if (!pairs.has(k)) pairs.set(k, { a: desc(A.p), b: desc(B.p), from: deg, to: deg, worst: +h.len.toFixed(4), worstAt: deg, where: h.where });
    }
    for (const Q of qs) if (through(Q, pg) <= -0.003) restPage.add(Q.p.id);
    const test = (moving, by) => {
      const mv = new Set(moving.flatMap(carried));
      qs = quads(spread);
      for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
        const A = qs[i], B = qs[j];
        if (A.p === B.p || (!mv.has(A.p) && !mv.has(B.p))) continue;
        if ((A.p.mount === 'flat' && B.p.mount === 'flat') || Math.abs(dot(A.n, B.n)) > 0.9995) continue;
        if (rest.has(key(A, B))) continue;
        const h = cut(A, B, pg);
        if (!h) continue;
        const k = key(A, B) + ' (giving)';
        const r = pairs.get(k) || { a: desc(A.p), b: desc(B.p), from: deg, to: deg, worst: 0, worstAt: deg, where: h.where, give: by };
        if (h.len > r.worst) { r.worst = +h.len.toFixed(4); r.where = h.where; r.give = by; }
        pairs.set(k, r);
      }
      for (const Q of qs) {
        if (!mv.has(Q.p) || restPage.has(Q.p.id)) continue;
        const w = through(Q, pg);
        if (w > -0.003) continue;
        const k = Q.p.id + ' (giving)';
        const r = pagesHit.get(k) || { p: desc(Q.p), from: deg, to: deg, worst: 0, give: by };
        if (w < r.worst) { r.worst = +w.toFixed(4); r.give = by; }
        pagesHit.set(k, r);
      }
    };
    const cards = ps.filter(p => p.front && p.visible);
    for (const p of cards) {
      const jiggles = p.mount === 'flat' && !(p.movable && p.movable.kind === 'flap');
      for (const ph of jiggles ? JIGGLE : GIVE) { pose([p], ph); test([p], p.id); }
    }
    for (const ph of GIVE) { pose(cards, ph); test(cards, 'everything at once'); }
    ps.forEach((p, i) => { [p.wob, p.wobT, p.hover, p.swing, p.swingV] = keep[i]; p._giveRoom = null; });
    for (const p of ps) p.update(0);
  }

  // Fold the spread from open (0) to nearly shut and back to how it was; at
  // the open spread, poke every card as well (wiggles). wiggle: false skips that.
  function sweep(spread, { from = 0, to = 89, step = 1.5, wiggle = true } = {}) {
    const aL = spread.aL, aR = spread.aR, ps = [...spread.pieces];
    // as soon as a spread starts to shut, an open flap lies back down against
    // its card (movables.js), so it's shut for the sweep
    const flaps = ps.filter(p => p.movable && p.movable.kind === 'flap'), open = flaps.map(p => p.movable.a);
    const pairs = new Map(), pagesHit = new Map(), seps = new Map(), out = new Map();
    outlines.clear();
    if (wiggle) {
      spread.setAngles(from * Math.PI / 180, from * Math.PI / 180);
      wiggles(spread, ps, from, pairs, pagesHit);
    }
    for (let deg = from; deg <= to + 1e-9; deg += step) {
      const delta = deg * Math.PI / 180;
      spread.setAngles(delta, delta);
      if (deg > from) for (const p of flaps) { p.movable.a = 0; p.movable._apply(); }
      for (const p of ps) p.update(0);
      spread.group.updateMatrixWorld(true);
      const pg = pages(spread), qs = quads(spread);
      for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
        const A = qs[i], B = qs[j];
        if (A.p === B.p || related(A.p, B.p)) continue;
        if (A.p.mount === 'flat' && B.p.mount === 'flat') continue;
        // parallel cards can't cut each other, but they can change places
        if (Math.abs(dot(A.n, B.n)) > 0.9995) {
          const qk = A.k + '|' + B.k, sep = dot(sub(B.O, A.O), A.n), was = seps.get(qk);
          seps.set(qk, sep);
          if (was == null || Math.sign(was) === Math.sign(sep) || Math.min(Math.abs(was), Math.abs(sep)) < 0.0003) continue;
          const where = overlap(A, B, pg) || overlap(B, A, pg);
          if (!where) continue;
          const key = [A.p.id, B.p.id].sort().join(' x ') + ' (swapped)';
          const r = pairs.get(key) || { a: desc(A.p), b: desc(B.p), from: deg, to: deg, worst: 0, worstAt: deg, where, swap: true };
          r.to = deg; r.worst = Math.max(r.worst, +Math.abs(sep).toFixed(4));
          pairs.set(key, r);
          continue;
        }
        const h = cut(A, B, pg);
        if (!h) continue;
        const key = [A.p.id, B.p.id].sort().join(' x ');
        const r = pairs.get(key) || { a: desc(A.p), b: desc(B.p), from: deg, to: deg, worst: 0, worstAt: deg, where: h.where };
        r.to = deg; if (h.len > r.worst) { r.worst = +h.len.toFixed(4); r.worstAt = deg; r.where = h.where; }
        pairs.set(key, r);
      }
      spread.gutter.updateWorldMatrix(true, false);
      const inv = spread.gutter.matrixWorld.clone().invert().elements;
      for (const Q of qs) {
        if (Q.p.mount === 'flat') continue;     // a tab or a wheel's rim sticks out of the page's edge on purpose
        const o = outside(Q, spread, inv);
        if (o.worst > 0.012) {
          const r = out.get(Q.p.id) || { p: desc(Q.p), from: deg, to: deg, worst: 0, where: o.where };
          r.to = deg; if (o.worst > r.worst) { r.worst = +o.worst.toFixed(4); r.where = o.where; }
          out.set(Q.p.id, r);
        }
      }
      for (const Q of qs) {
        const w = through(Q, pg);
        if (w > -0.003) continue;
        const r = pagesHit.get(Q.p.id) || { p: desc(Q.p), from: deg, to: deg, worst: 0 };
        r.to = deg; r.worst = Math.min(r.worst, +w.toFixed(4));
        pagesHit.set(Q.p.id, r);
      }
    }
    spread.setAngles(aL, aR);
    flaps.forEach((p, i) => { p.movable.a = open[i]; p.movable._apply(); });
    for (const p of ps) p.update(0);
    spread.group.updateMatrixWorld(true);
    return { pairs: [...pairs.values()], pages: [...pagesHit.values()], outside: [...out.values()], pieces: ps.filter(p => p.visible && p.front).map(desc) };
  }
  return { sweep, parts };
})();
