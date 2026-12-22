// Named production artwork for the bedtime spread. The animated card mounts
// use these image bounds rather than stretching the new art over vector shapes.
import { BEDTIME_WIDTH } from './bedtime-size.js';
import { paintedFile } from './painted.js';

const file = name => 'bedtime/' + name + '.webp';

// Kick these off together while the spread is assembling. The painting
// loader shares the same promises with the individual piece constructors.
export function preloadBedtime() {
  const sheets = [1, 2, 3].flatMap(i => [`leaf-${i}-front`, `leaf-${i}-back`]);
  const paper = ['storybook', 'wall-left', 'wall-right', 'floor-left', 'floor-right'];
  for (const name of [...Object.keys(BEDTIME_WIDTH), ...sheets, ...paper]) void paintedFile(file(name));
}
const artBox = name => {
  const w = BEDTIME_WIDTH[name];
  return [-w / 2, -1000, w, 1000];
};
export function bedtimePoint(name, [u, v]) {
  const [x, y, w, h] = artBox(name);
  return [x + w * u, y + h * v];
}

// The vector artwork is kept as a low-fidelity #vector/debug fallback.
export function bedtimeSprite(name, fallback, choose = () => name) {
  return state => {
    const debug = fallback(state);
    const box = artBox(name);
    const [x, y, w, h] = box;
    const [dx, dy, dw, dh] = debug.box;
    const inner = `<g transform="translate(${x} ${y}) scale(${w / dw} ${h / dh}) translate(${-dx} ${-dy})">${debug.inner}</g>`;
    return {
      box, inner, painting: file(choose(state)),
      cut: { margin: 11, edgeW: 2.2, paper: '#f3e5c7', backColor: '#cfc0a4' },
    };
  };
}

export const bedtimePainting = (art, name, back) => ({
  ...art, painting: file(name), ...(back ? { backPainting: file(back) } : {}),
});

export const bedtimeWindowDebug = () => ({
  box: [-46, -135, 92, 136],
  inner: '<path d="M-44 0V-87a44 44 0 0 1 88 0V0Z" fill="#192d50" stroke="#e0b787" stroke-width="4"/><path d="M0 -130V0M-44 -64h88" stroke="#d2a876" stroke-width="4"/><circle cx="-19" cy="-86" r="13" fill="#efcf90"/><circle cx="-14" cy="-90" r="12" fill="#192d50"/>',
});

// Printed calibration marks on the actual exposed edge of the page wheel.
// Keep the repeated arrow silhouette legible through the partial slit.
export const bedtimeWheel = () => {
  const teeth = Array.from({ length: 104 }, (_, i) => {
    const a = i * Math.PI / 52, r = i % 4 === 0 || i % 4 === 3 ? 51 : 50;
    return (i === 0 ? 'M' : 'L') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2);
  }).join(' ') + 'Z';
  const ticks = Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16, r = i % 4 === 0 ? 44 : 47;
    const p = k => (Math.cos(a) * k).toFixed(2) + ' ' + (Math.sin(a) * k).toFixed(2);
    return `<path d="M${p(r)} L${p(49)}"/>`;
  }).join('');
  const marks = Array.from({ length: 8 }, (_, i) =>
    `<path transform="rotate(${i * 45})" d="M-8 -39 Q-1 -47 7 -39 M7 -39L3 -45 M7 -39l-7 1"/>`
  ).join('');
  return {
    box: [-52, -52, 104, 104],
    inner: `<path d="${teeth}" fill="#243f52" stroke="#9c7848" stroke-width="1"/><circle r="41.5" fill="#345361" stroke="#cda965" stroke-width=".75"/><circle r="29" stroke="#c89d58" stroke-width=".9" fill="#203647"/><g fill="none" stroke="#d6b773" stroke-width=".8">${ticks}</g><g stroke="#f6d79a" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">${marks}</g><circle r="5.4" fill="#b68b49"/><circle cx="-1" cy="-1" r="2.8" fill="#e2c47f"/>`,
  };
};

export const bedtimeCord = () => ({
  box: [-6, -52, 12, 53],
  inner: '<path d="M0 -52Q-1 -28 0 -12" fill="none" stroke="#7f4939" stroke-width="1.5"/><path d="M0 -11Q-8 -4 0 0Q8 -4 0 -11Z" fill="#cc9451" stroke="#654124" stroke-width=".8"/><path d="M0 -9Q-3 -5 -1 -3" fill="none" stroke="#f8dca0" stroke-width=".9" stroke-linecap="round"/>',
});
