// The Peekaboo production cut-outs were designed independently of the
// prototype. These boxes describe their own silhouettes; the anchors are
// measured on the new artwork. The prototype ink is only a #vector fallback.
const W = {
  crib: 1101, baby: 887, quilt: 1043, mobile: 771, wheel: 1000,
  cloud: 1737, mum: 987, hands: 1059, window: 679,
};
const height = 1000;
const boxOf = name => [-W[name] / 2, -height, W[name], height];
const fileOf = name => 'peekaboo/' + name + '.webp';

export function nurseryPoint(name, [u, v]) {
  const [x, y, w, h] = boxOf(name);
  return [x + u * w, y + v * h];
}

export const NURSERY = {
  standFoot: [0.27, 1],
  wheelHub: [0.965, 0.26],
  cloud: [0.83, 0.225],
  babySeat: [0.42, 0.78],
  quiltHook: [0.77, 0.37],
  elbows: [0.49, 0.94],
  mumHeight: 0.76,
  handsHeight: 0.50,
};

export function nurserySprite(name, vector, reverse) {
  return state => {
    const debug = vector(state);
    const box = boxOf(name);
    const [x, y, w, h] = box;
    const [vx, vy, vw, vh] = debug.box;
    const source = inner => `<g transform="translate(${x} ${y}) scale(${w / vw} ${h / vh}) translate(${-vx} ${-vy})">${inner}</g>`;
    return {
      box, painting: fileOf(name), inner: source(debug.inner),
      ...(reverse && debug.back ? { back: source(debug.back), backPainting: fileOf(reverse) } : {}),
      cut: { margin: 11, edgeW: 2.2, paper: '#f5e8ca', backColor: '#dbcaac' },
    };
  };
}

export const windowFallback = () => ({
  box: [-38, -100, 76, 100],
  inner: '<path d="M-36 0V-61a36 36 0 0 1 72 0V0Z" fill="#bddade" stroke="#f4e4c9" stroke-width="4"/><path d="M0 -97V0M-35 -57h70" stroke="#f4e4c9" stroke-width="4"/>',
});
