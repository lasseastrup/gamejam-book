// The gold foil on the front board. Red says how much foil there is, green
// says which of the three words it belongs to, so each can catch the light by
// itself as it is said. Fourteen of the stars are only drawn, until a fox has been found for them.
import * as THREE from 'three';

export function coverFoil(reads = 0, found = 99) {
  const W = 1080, H = 1520, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const ink = (n = 0) => `rgb(255,${[0, 60, 150, 255][n]},0)`; g.lineCap = g.lineJoin = 'round';
  // a double rule with turned-in corners
  const frame = (m, r, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(m + r, m); g.lineTo(W - m - r, m); g.arc(W - m, m, r, Math.PI, Math.PI / 2, true); g.lineTo(W - m, H - m - r); g.arc(W - m, H - m, r, -Math.PI / 2, Math.PI, true); g.lineTo(m + r, H - m); g.arc(m, H - m, r, 0, -Math.PI / 2, true); g.lineTo(m, m + r); g.arc(m, m, r, Math.PI / 2, 0, true); g.closePath(); g.stroke(); };
  g.strokeStyle = g.fillStyle = ink(); frame(62, 58, 7); frame(84, 50, 2.5);
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }, full = (...p) => { star(...p); g.fill(); }, WAIT = [];
  // the sunburst he jumps out of
  const cx = W / 2, cy = 1118; for (let i = 0; i <= 32; i++) { const a = Math.PI + i / 32 * Math.PI, r0 = 262, r1 = i % 2 ? 372 : 330; g.lineWidth = i % 2 ? 5 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); if (i % 4 === 2) WAIT.push([cx + Math.cos(a) * 406, cy + Math.sin(a) * 406, 14]); }
  g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 372, cy + 14); g.lineTo(cx + 372, cy + 14); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 330, cy + 30); g.lineTo(cx + 330, cy + 30); g.stroke();
  // the fox, cut from folds: solid foil with the creases left bare
  g.save(); g.translate(cx, cy + 2); g.scale(1.42, 1.42); const P = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, bare = (...p) => { g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#000'; g.lineWidth = 3.4; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  P([-30, 4], [-44, -34], [-30, -82], [30, -82], [44, -34], [30, 4]);                                                     // body
  P([-34, -76], [-92, -128], [-104, -118], [-98, -104], [-42, -46]); P([34, -76], [92, -128], [104, -118], [98, -104], [42, -46]);   // paws up
  P([-70, -150], [-66, -214], [-26, -176], [26, -176], [66, -214], [70, -150], [30, -96], [0, -78], [-30, -96]);                  // head
  P([36, -2], [74, -4], [112, -36], [124, -84], [100, -62], [72, -52], [44, -28]);                                                // tail
  bare([-30, -96], [0, -78], [30, -96]); bare([-70, -150], [-30, -136], [0, -104], [30, -136], [70, -150]); bare([-26, -176], [0, -136], [26, -176]); bare([-58, -196], [-46, -168]); bare([58, -196], [46, -168]); bare([-22, -76], [0, -40], [22, -76]); bare([-34, -76], [-42, -46]); bare([34, -76], [42, -46]); bare([72, -52], [92, -40], [112, -36]); bare([44, -28], [36, -2]);
  for (const s of [-1, 1]) { g.lineWidth = 4.4; g.strokeStyle = '#000'; g.beginPath(); g.arc(s * 27, -146, 9, Math.PI * 1.08, -0.08 * Math.PI); g.stroke(); } g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, -103, 8.5, 6.5, 0, 0, 7); g.fill(); g.restore();
  // the three words
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const word = (t, y, size, n, sp) => { g.fillStyle = ink(n); g.font = `600 ${size}px Fraunces, Georgia, serif`; if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; g.fillText(t, W / 2 + sp / 2, y); }; word('One', 342, 208, 1, 4); word('more', 520, 208, 2, 2); word('time', 690, 208, 3, 4); if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.fillStyle = g.strokeStyle = ink(); WAIT.push([214, 280, 17], [W - 214, 280, 17], [62, H - 62, 24], [W - 62, H - 62, 24], [62, 62, 24], [W - 62, 62, 24]);
  WAIT.forEach((p, i) => { if (i < found) return full(...p); g.lineWidth = 2; star(p[0], p[1], p[2] * 0.86); g.stroke(); });
  g.lineWidth = 3; g.strokeStyle = ink(); g.beginPath(); g.moveTo(cx - 96, 1262); g.quadraticCurveTo(cx - 40, 1244, cx - 18, 1262); g.moveTo(cx + 96, 1262); g.quadraticCurveTo(cx + 40, 1244, cx + 18, 1262); g.stroke(); full(cx, 1262, 13);
  // a loved book: the foil rubs off a little more with every reading
  const wear = Math.min(8, reads) * 130; let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 260 + wear; i++) { const x = rnd() * W, y = rnd() * H, r = 0.6 + rnd() * rnd() * 2.6; g.fillStyle = `rgba(0,0,0,${0.25 + rnd() * 0.5})`; g.beginPath(); g.ellipse(x, y, r * (1 + rnd() * 3), r, rnd() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
