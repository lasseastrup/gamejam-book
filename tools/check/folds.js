// The rule: paper never passes through paper, and a shut book holds everything.
// Runs in the page. Poses one spread at many page angles and looks for
//   out    paper outside the pages when the book is shut
//   under  paper pushed through a page while it turns
//   cross  one sheet cutting through another
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const path = o => { const n = []; for (let q = o; q && n.length < 5; q = q.parent) { if (q.name && !/^spread\d/.test(q.name) && q.name !== n[0]) n.unshift(q.name); } return n.join('/') + '#' + (o.parent?.children.indexOf(o) ?? 0) + (o.geometry.attributes.color ? '·' + new THREE.Color().fromBufferAttribute(o.geometry.attributes.color, 0).getHexString() : ''); };

// a mesh as a flat sheet: its best plane, and its corners in the space of the spread
function sheetOf(m, inv) {
  const P = m.geometry.attributes.position, E = m.geometry.attributes.aEdge, I = m.geometry.index?.array ?? Array.from({ length: P.count }, (_, q) => q), M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), p = new Float32Array(P.count * 3), v = V(), c = V(), n = V(), a = V(), b = V(), d = V(), tri = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; }
  const hu = m.material.uniforms?.uHole?.value;
  let area = 0; for (let i = 0; i < I.length; i += 3) { if (E && E.getX(I[i]) > 0.5) continue; const [x, y, z] = [I[i], I[i + 1], I[i + 2]]; if (hu && hu.w === 0) { if (Math.abs((P.getX(x) + P.getX(y) + P.getX(z)) / 3 - hu.x) > hu.z) continue; } else if (hu) { const qx = (P.getX(x) + P.getX(y) + P.getX(z)) / 3 - hu.x, qy = (P.getY(x) + P.getY(y) + P.getY(z)) / 3 - hu.y, q = (qx / hu.z) ** 2 + (qy / hu.w) ** 2; if (hu.z > 0 ? q < 1 : q > 1) continue; } a.set(p[x * 3], p[x * 3 + 1], p[x * 3 + 2]); b.set(p[y * 3], p[y * 3 + 1], p[y * 3 + 2]).sub(a); d.set(p[z * 3], p[z * 3 + 1], p[z * 3 + 2]).sub(a); v.crossVectors(b, d); const w = v.length() / 2; if (w < 1e-9) continue; if (v.dot(n) < 0) v.negate(); n.add(v); area += w; c.addScaledVector(a, w).addScaledVector(b, w / 3).addScaledVector(d, w / 3); tri.push(x, y, z); }
  if (!area) return null; c.multiplyScalar(1 / area); n.normalize(); const k = n.dot(c); let off = 0; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of tri) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; off = Math.max(off, Math.abs(x * n.x + y * n.y + z * n.z - k)); lo[0] = Math.min(lo[0], x); lo[1] = Math.min(lo[1], y); lo[2] = Math.min(lo[2], z); hi[0] = Math.max(hi[0], x); hi[1] = Math.max(hi[1], y); hi[2] = Math.max(hi[2], z); }
  return { m, p, tri, n, k, off, lo, hi, area };
}
// what stands for a mesh here: a figure is a relief, too deep to pass for a sheet, but the card that throws its shadow is cut to the same outline
const flatOf = o => o.userData.figure ? o.children.find(c => c.isMesh && c.name === o.name) ?? o : o, asSheet = (o, inv) => { const c = flatOf(o); if (c !== o) c.updateMatrixWorld(true); const q = sheetOf(c, inv); if (q) q.m = o; return q; };
// where sheet A meets the plane of B: pieces of the line where the planes meet, and how far A goes to either side
function meets(A, B, dir, o) {
  const { p, tri } = A, { n, k } = B, out = [], s = new Float32Array(3), t = new Float32Array(3);
  for (let i = 0; i < tri.length; i += 3) {
    let up = 0, dn = 0; for (let j = 0; j < 3; j++) { const q = tri[i + j] * 3; s[j] = p[q] * n.x + p[q + 1] * n.y + p[q + 2] * n.z - k; t[j] = (p[q] - o.x) * dir.x + (p[q + 1] - o.y) * dir.y + (p[q + 2] - o.z) * dir.z; s[j] > 0 ? up++ : dn++; }
    if (!up || !dn) continue; let a = Infinity, b = -Infinity; for (let j = 0; j < 3; j++) { const u = j, w = (j + 1) % 3; if (s[u] > 0 === s[w] > 0) continue; const f = s[u] / (s[u] - s[w]), x = t[u] + (t[w] - t[u]) * f; a = Math.min(a, x); b = Math.max(b, x); } if (b > a) out.push([a, b]);
  }
  out.sort((x, y) => x[0] - y[0]); const r = []; for (const q of out) { const l = r[r.length - 1]; if (l && q[0] <= l[1] + 1e-3) l[1] = Math.max(l[1], q[1]); else r.push(q.slice()); } return r;
}
// how far A reaches to the thinner side of B's plane, near a stretch of the line
function depth(A, B, dir, o, a, b) {
  const { p, tri } = A, { n, k } = B; let up = 0, dn = 0; for (const i of tri) { const q = i * 3, t = (p[q] - o.x) * dir.x + (p[q + 1] - o.y) * dir.y + (p[q + 2] - o.z) * dir.z; if (t < a - 0.002 || t > b + 0.002) continue; const s = p[q] * n.x + p[q + 1] * n.y + p[q + 2] * n.z - k; if (s > up) up = s; if (-s > dn) dn = -s; } return Math.min(up, dn);
}

// every two sheets of L that cut through each other
function crossings(L, { tol, long, flat }, found, some = null) {
  for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
    const A = L[a], B = L[b]; if (A.off > flat || B.off > flat || (some && !some.has(A.m) && !some.has(B.m))) continue; let sep = false; for (let q = 0; q < 3; q++) if (A.lo[q] > B.hi[q] || B.lo[q] > A.hi[q]) sep = true; if (sep) continue;
    const dir = V().crossVectors(A.n, B.n), l = dir.length(); if (l < 0.03) continue; dir.multiplyScalar(1 / l); const o = V().crossVectors(B.n, dir).multiplyScalar(A.k).add(V().crossVectors(dir, A.n).multiplyScalar(B.k)).multiplyScalar(1 / l);
    const ia = meets(A, B, dir, o); if (!ia.length) continue; const ib = meets(B, A, dir, o); if (!ib.length) continue;
    for (const [x0, x1] of ia) for (const [y0, y1] of ib) { const u = Math.max(x0, y0), w = Math.min(x1, y1); if (w - u < long) continue; const d = Math.min(depth(A, B, dir, o, u, w), depth(B, A, dir, o, u, w)); if (d > tol + Math.min(0.02, (A.off + B.off) * 0.5)) { const m = (u + w) / 2; found(A, B, d, [o.x + dir.x * m, o.y + dir.y * m, o.z + dir.z * m].map(x => +x.toFixed(2))); } }
  }
}

export function checkFolds(st, i, { angles = [0.05, 0.15, 0.3, 0.5, 0.8, 1.1, 1.5, 1.9, 2.3, 2.7, 3.0, Math.PI], tol = 0.016, long = 0.02, flat = 0.05, moved = null } = {}) {
  const S = st.need(i), j = S.j, rep = new Map(), was = j.g.visible, th0 = j.th, add = (kind, what, th, size, at) => { const k = kind + ' ' + what, r = rep.get(k) ?? { kind, what, size: 0, th: 0, n: 0 }; r.n++; if (size > r.size) { r.size = size; r.th = th; r.at = at; } rep.set(k, r); };
  j.g.visible = true; moved?.(S);
  for (const th of angles) {
    j.pose(th); j.g.updateMatrixWorld(true); const inv = j.g.matrixWorld.clone().invert(), L = [], s = Math.sin(th / 2), c = Math.cos(th / 2);
    j.g.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.position && !o.userData.noCheck) { const q = asSheet(o, inv); if (q) L.push(q); } });
    for (const q of L) {
      let over = 0, under = 0, at = null, au = null; const seen = new Set(); for (const t of q.tri) { if (seen.has(t)) continue; seen.add(t); const x = q.p[t * 3], y = q.p[t * 3 + 1], z = q.p[t * 3 + 2], r = Math.abs(x) * s + y * c, o = Math.max(r - 1.3, Math.abs(z) - 0.9), h = Math.min(-c * x + s * y, c * x + s * y), hh = (r > 0 && r < 1.32 && Math.abs(z) < 0.92) ? h : 1; if (th < 0.4 && o > over) { over = o; at = [x, y, z]; } if (-hh > under) { under = -hh; au = [x, y, z]; } }
      if (over > 0.006) add('out', path(q.m), th, over, at.map(x => +x.toFixed(2))); if (under > 0.02) add('under', path(q.m), th, under, au.map(x => +x.toFixed(2)));
    }
    crossings(L, { tol, long, flat }, (A, B, d, at) => add('cross', [path(A.m), path(B.m)].sort().join('  ×  '), th, d, at));
  }
  j.pose(th0); j.g.visible = was; return [...rep.values()].sort((a, b) => b.size - a.size).map(r => `${r.kind.padEnd(5)} ${r.size.toFixed(3)} at ${(r.th * 180 / Math.PI).toFixed(0)}° (${r.n}) ${r.what}  ${r.at ?? ''}`);
}
window.checkFolds = checkFolds;

// The same rule while the page is being played: called again and again, it looks at whatever has moved since the last time.
// seen: Map what -> { size, when, n }. The first call only learns how things stand to begin with
const near = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 2e-4) return false; return true; };
export function checkMoves(st, i, seen, { tol = 0.016, long = 0.02, flat = 0.05 } = {}) {
  const S = st.sets[i]; if (!S?.j.g.visible) return; const j = S.j, mem = seen.mem ??= new Map(), L = [], moved = new Set(), M = new THREE.Matrix4(); j.g.updateMatrixWorld(true); const inv = j.g.matrixWorld.clone().invert();
  j.g.traverseVisible(o => { const P = o.isMesh && !o.userData.noCheck && o.geometry.attributes.position; if (!P) return; M.multiplyMatrices(inv, o.matrixWorld); let q = mem.get(o); if (!q || q.v !== P.version || !near(q.e, M.elements)) { moved.add(o); mem.set(o, q = { v: P.version, e: M.elements.slice(), s: asSheet(o, inv) }); } if (q.s) L.push(q.s); });
  const first = !seen.begun; seen.begun = true; crossings(L, { tol, long, flat }, (A, B, d, at) => { const k = [path(A.m), path(B.m)].sort().join('  ×  '), r = seen.get(k) ?? { size: 0, n: 0, rest: 0 }; if (first) r.rest = Math.max(r.rest, d); r.n++; if (d > r.size) Object.assign(r, { size: d, when: st.t, at, said: [...st.voice.now].map(m => m.id).join(' ') }); seen.set(k, r); }, first ? null : moved);
}
window.checkMoves = checkMoves;
