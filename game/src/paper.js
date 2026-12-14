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

// A page: paper colour, grain, a shadow toward the spine, soft edges.
// side: 'L' (spine on the right of the canvas) or 'R' (spine on the left).
export function paintPaper(ctx, W, H, o = {}) {
  const { tint = '#FBF6EA', side = 'R', age = 0, seed = 1 } = o;
  ctx.save();
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);
  // grain
  ctx.globalAlpha = 0.07;
  ctx.globalCompositeOperation = 'multiply';
  const pat = ctx.createPattern(noiseTile(), 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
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
    // debossed title, a pressed line and the three words
    const ink = (dx, dy, col) => {
      ctx.save();
      ctx.translate(W / 2 + dx, H * 0.44 + dy);
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.round(W * 0.105)}px Fraunces`;
      ctx.letterSpacing = `${Math.round(W * 0.012)}px`;
      ctx.fillText('ONE', 0, -W * 0.13);
      ctx.fillText('MORE', 0, 0);
      ctx.fillText('TIME', 0, W * 0.13);
      ctx.lineWidth = W * 0.004;
      ctx.strokeRect(-W * 0.34, -W * 0.26, W * 0.68, W * 0.52);
      ctx.font = `italic 400 ${Math.round(W * 0.034)}px Fraunces`;
      ctx.letterSpacing = '0px';
      ctx.fillText('a life in a pop-up book', 0, W * 0.33);
      ctx.restore();
    };
    ink(-2, -2, 'rgba(255,255,255,0.10)');
    ink(2, 2, 'rgba(0,0,0,0.35)');
    ink(0, 0, o.titleColor || 'rgba(232,214,170,0.92)');
  }
  return c;
}

export function edgesCanvas(W = 512, H = 64) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = `rgba(110,90,60,${0.08 + Math.random() * 0.12})`;
    ctx.fillRect(0, y, W, 1);
  }
  return c;
}
