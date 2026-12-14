// Procedural textures: paper, book cloth, page edges.

let noise = null;
function noiseTile() {
  if (noise) return noise;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(s, s);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < s * s; i++) {
    const v = 128 + (rnd() - 0.5) * 70;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // fibres
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 120; i++) {
    const x = rnd() * s, y = rnd() * s, a = rnd() * Math.PI * 2, l = 4 + rnd() * 14;
    ctx.strokeStyle = rnd() > 0.5 ? '#6b5f50' : '#ffffff';
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  noise = c;
  return c;
}

// A page: paper colour and grain (paintPaper), then whatever is printed on
// it, then age, a shadow toward the spine and soft edges (finishPaper).
// side: 'L' (spine on the right of the canvas) or 'R' (spine on the left).
export function paintPaper(ctx, W, H, o = {}) {
  const { tint = '#FBF6EA', finish = true } = o;
  ctx.save();
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (finish) finishPaper(ctx, W, H, o);
}
export function finishPaper(ctx, W, H, o = {}) {
  const { side = 'R', age = 0, seed = 1, printed = false } = o;
  ctx.save();
  // a printed page keeps the paper's grain on top of the ink
  if (printed) {
    ctx.globalAlpha = 0.06;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  // age: a warm wash and a few foxing spots
  if (age > 0) {
    ctx.globalAlpha = age * 0.22;
    const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75);
    g.addColorStop(0, 'rgba(214,180,120,0)');
    g.addColorStop(1, 'rgba(176,132,74,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    let s = seed * 9301;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    ctx.globalAlpha = age * 0.12;
    ctx.fillStyle = '#a07040';
    for (let i = 0; i < 14 * age; i++) {
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H, 2 + rnd() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // spine shadow
  ctx.globalAlpha = 1;
  const sx = side === 'L' ? W : 0;
  const gw = W * 0.09;
  const g2 = ctx.createLinearGradient(sx, 0, side === 'L' ? W - gw : gw, 0);
  g2.addColorStop(0, 'rgba(60,45,30,0.32)');
  g2.addColorStop(0.35, 'rgba(60,45,30,0.10)');
  g2.addColorStop(1, 'rgba(60,45,30,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(side === 'L' ? W - gw : 0, 0, gw, H);
  // edges
  const e = 18;
  const edge = (x0, y0, x1, y1) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(120,100,75,0.18)');
    g.addColorStop(1, 'rgba(120,100,75,0)');
    return g;
  };
  ctx.fillStyle = edge(0, 0, 0, e); ctx.fillRect(0, 0, W, e);
  ctx.fillStyle = edge(0, H, 0, H - e); ctx.fillRect(0, H - e, W, e);
  const ox = side === 'L' ? 0 : W;
  ctx.fillStyle = edge(ox, 0, side === 'L' ? e : W - e, 0);
  ctx.fillRect(side === 'L' ? 0 : W - e, 0, e, H);
  ctx.restore();
}

export function clothCanvas(W, H, color = '#34506A', o = {}) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.09;
  for (let y = 0; y < H; y += 3) { ctx.fillStyle = y % 6 ? '#000' : '#fff'; ctx.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 3) { ctx.fillStyle = x % 6 ? '#000' : '#fff'; ctx.fillRect(x, 0, 1, H); }
  ctx.globalAlpha = 0.12;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // worn corners
  const wear = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  wear.addColorStop(0, 'rgba(255,255,255,0)');
  wear.addColorStop(1, 'rgba(255,240,220,0.16)');
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, W, H);
  if (o.title) {
    // the title, pressed into the cloth in gold: "One more time" in script,
    // little rays either side, a curl with a heart under it, and the subtitle
    const cx = W / 2, cy = H * 0.43;
    const draw = (dx, dy, fill, line) => {
      ctx.save();
      ctx.translate(cx + dx, cy + dy);
      ctx.fillStyle = fill; ctx.strokeStyle = line;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(W * 0.15)}px "Dancing Script", Fraunces, cursive`;
      ctx.fillText('One more time', 0, 0);
      ctx.lineCap = 'round';
      ctx.lineWidth = W * 0.0075;
      const tw = Math.min(W * 0.4, ctx.measureText('One more time').width / 2) + W * 0.04;
      for (const sx of [-1, 1]) {
        for (const [a, b, c2, d2] of [[0.02, -0.075, 0.055, -0.11], [0.03, 0, 0.08, 0], [0.02, 0.075, 0.055, 0.11]]) {
          ctx.beginPath(); ctx.moveTo(sx * (tw + W * a), H * b); ctx.lineTo(sx * (tw + W * c2), H * d2); ctx.stroke();
        }
      }
      ctx.lineWidth = W * 0.0055;
      const y = H * 0.12;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * W * 0.26, y);
        ctx.bezierCurveTo(sx * W * 0.19, y - H * 0.035, sx * W * 0.12, y + H * 0.04, sx * W * 0.035, y);
        ctx.stroke();
      }
      const hs = W * 0.024;
      ctx.beginPath();
      ctx.moveTo(0, y + hs * 0.9);
      ctx.bezierCurveTo(-hs * 1.3, y, -hs * 0.9, y - hs * 0.9, 0, y - hs * 0.35);
      ctx.bezierCurveTo(hs * 0.9, y - hs * 0.9, hs * 1.3, y, 0, y + hs * 0.9);
      ctx.fill();
      ctx.font = `italic 400 ${Math.round(W * 0.034)}px Fraunces`;
      ctx.fillText('a life in a pop-up book', 0, H * 0.27);
      ctx.restore();
    };
    draw(-2, -2, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.10)');
    draw(2, 3, 'rgba(0,0,0,0.38)', 'rgba(0,0,0,0.38)');
    const gold = ctx.createLinearGradient(0, cy - H * 0.12, 0, cy + H * 0.3);
    gold.addColorStop(0, '#F7E2A8'); gold.addColorStop(0.45, '#E2B866'); gold.addColorStop(1, '#C8954A');
    draw(0, 0, o.titleColor || gold, o.titleColor || gold);
  }
  return c;
}

export function edgesCanvas(W = 512, H = 64) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F2E8D2';
  ctx.fillRect(0, 0, W, H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < H; y += 1.5) {
    ctx.fillStyle = `rgba(120,96,64,${0.05 + rnd() * 0.16})`;
    ctx.fillRect(0, y, W, 0.7);
  }
  return c;
}
