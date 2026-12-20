// The same swallow dies are stamped on the front board and pressed into the
// app icon. Draw in design units so the cover paint and its metalness mask
// stay registered even if the canvas resolution changes.
export const BOOK_CLOTH = '#304457';
export const APP_BACKGROUND = '#24394A';

const swallow = new Path2D(`
  M220 55 198 65
  C194 81 179 88 163 94 C137 104 118 121 97 137
  C80 151 57 164 30 180 C48 162 65 142 75 117
  C52 123 26 129 1 124 C24 113 46 103 65 92 C74 87 80 82 85 77
  C63 67 38 47 24 13 C54 24 75 39 94 57 C107 68 115 73 125 73
  C127 52 142 26 176 2 C161 25 154 47 154 68
  C165 62 170 48 182 47 C189 47 195 50 198 55 Z
  M183 56 a3.4 3.4 0 1 0 0 6.8 a3.4 3.4 0 1 0 0 -6.8 Z
  M45 32 C66 48 94 65 113 73 C93 70 66 57 45 32 Z
  M64 60 C82 70 100 77 113 80 C102 82 83 76 64 60 Z
  M140 62 C146 43 154 30 162 21 C153 37 149 51 140 62 Z
  M106 102 C128 98 145 92 162 81 C150 96 127 104 106 102 Z
`);

const frame = new Path2D('M82 45 H942 A31 31 0 0 1 973 76 V744 A31 31 0 0 1 942 775 H82 A31 31 0 0 1 51 744 V76 A31 31 0 0 1 82 45 Z');

function star(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  ctx.fill();
}

function swallowMedallion(ctx) {
  ctx.save();
  // An incomplete orbit, like a pencil mark that nearly comes full circle.
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 106, -1.02, 4.55); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 112, 0.55, 2.02); ctx.stroke();
  ctx.save();
  ctx.translate(-81, -68);
  ctx.scale(0.76, 0.76);
  ctx.fill(swallow, 'evenodd');
  ctx.restore();
  star(ctx, 71, -78, 13);
  star(ctx, -54, 59, 8);
  ctx.restore();
}

function curve(ctx, x, y, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3); ctx.stroke();
}

function leaf(ctx, x, y, angle, scale) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(8, -24, 27, -32, 54, -31);
  ctx.bezierCurveTo(46, -16, 29, -5, 0, 0);
  ctx.fill(); ctx.restore();
}

function corner(ctx) {
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  curve(ctx, 0, 89, 15, 58, 38, 17, 100, 4);
  curve(ctx, 20, 54, 22, 30, 43, 26, 44, 13);
  leaf(ctx, 15, 63, 0.25, 0.65);
  leaf(ctx, 34, 39, -0.75, 0.70);
  leaf(ctx, 50, 23, 0.15, 0.66);
  leaf(ctx, 73, 12, -0.75, 0.48);
  star(ctx, 1, 21, 7); star(ctx, 42, 69, 6);
}

function coverPlate(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  // Blind space in the corners for the separately stamped leaf ornaments.
  for (const [x, y, sx, sy] of [[68, 61, 1, 1], [956, 61, -1, 1], [68, 759, 1, -1], [956, 759, -1, -1]]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.beginPath(); ctx.moveTo(0, 107); ctx.lineTo(0, 24);
    ctx.quadraticCurveTo(0, 0, 24, 0); ctx.lineTo(120, 0); ctx.stroke();
    ctx.translate(17, 15); corner(ctx);
    ctx.restore();
  }
  ctx.stroke(frame);
  ctx.lineWidth = 1.75;
  ctx.beginPath(); ctx.moveTo(204, 61); ctx.lineTo(820, 61);
  ctx.moveTo(204, 759); ctx.lineTo(820, 759);
  ctx.moveTo(68, 192); ctx.lineTo(68, 628);
  ctx.moveTo(956, 192); ctx.lineTo(956, 628); ctx.stroke();

  ctx.save(); ctx.translate(512, 213); ctx.scale(1.02, 1.02);
  swallowMedallion(ctx); ctx.restore();

  // Book typography, not a texture with baked lettering.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 135px Fraunces, Georgia, serif';
  ctx.fillText('One More', 512, 471, 778);
  ctx.font = 'italic 600 152px Fraunces, Georgia, serif';
  ctx.fillText('Time', 512, 605, 645);

  ctx.lineWidth = 2.2;
  for (const sx of [-1, 1]) {
    const x = 512 + sx * 22;
    curve(ctx, x, 660, x + sx * 65, 646, x + sx * 88, 663, x + sx * 139, 655);
  }
  star(ctx, 512, 655, 10);
  ctx.font = '400 32px Fraunces, Georgia, serif';
  ctx.fillText('a life in a pop-up book', 512, 712);
}

export function drawCoverFoil(ctx, width, height, { mask, titleColor } = {}) {
  ctx.save();
  ctx.scale(width / 1024, height / 820);
  if (!mask) {
    ctx.save(); ctx.translate(1.8, 2.4);
    ctx.fillStyle = ctx.strokeStyle = 'rgba(24,16,19,0.44)';
    coverPlate(ctx);
    ctx.restore();
  }
  const gold = ctx.createLinearGradient(98, 50, 853, 778);
  gold.addColorStop(0, '#D7A661');
  gold.addColorStop(0.25, '#EFD39A');
  gold.addColorStop(0.47, '#C79353');
  gold.addColorStop(0.70, '#F7DB9A');
  gold.addColorStop(1, '#BF874B');
  ctx.fillStyle = ctx.strokeStyle = titleColor || gold;
  coverPlate(ctx);
  ctx.restore();
}

export function drawAppIcon(ctx, pixels, { maskable = false, small = false } = {}) {
  ctx.save();
  ctx.scale(pixels / 256, pixels / 256);
  const base = ctx.createLinearGradient(22, 12, 235, 248);
  base.addColorStop(0, '#38576B');
  base.addColorStop(0.5, APP_BACKGROUND);
  base.addColorStop(1, '#152A3B');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (!small) {
    // Very fine canvas threads in the background only, no faux icon chrome.
    for (let i = 0; i < 256; i += 2) {
      ctx.fillStyle = i % 4 ? 'rgba(8,19,31,0.12)' : 'rgba(187,188,171,0.07)';
      ctx.fillRect(i, 0, 0.7, 256);
      ctx.fillRect(0, i, 256, 0.7);
    }
  }

  ctx.translate(128, 128);
  const s = small ? 0.9 : maskable ? 0.79 : 0.86;
  ctx.scale(s, s);   // even the outer stroke sits inside the 40% maskable radius
  const gilt = ctx.createLinearGradient(-63, -87, 67, 87);
  gilt.addColorStop(0, '#F5DB9D');
  gilt.addColorStop(0.53, '#F4CB81');
  gilt.addColorStop(1, '#DCA361');
  ctx.fillStyle = ctx.strokeStyle = gilt;
  if (small) {
    ctx.translate(-90, -73); ctx.scale(0.84, 0.84);
    ctx.fill(swallow, 'evenodd');
  } else {
    swallowMedallion(ctx);
  }
  ctx.restore();
}
