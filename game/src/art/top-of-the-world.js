// Original kitchen cut-outs, measured independently of the diagnostic vectors.
// A single plate size across each character's two expressions keeps the hinge
// and the acetate carrier registered when the face or pose changes.
const width = { dad: 692, kid: 793, fridge: 555, door: 842, clock: 862, bird: 1084, chain: 200, lamp: 838, pantry: 463 };
const H = 1000;
const boxOf = key => [-width[key] / 2, -H, width[key], H];

export function kitchenPoint(key, [u, v]) {
  const [x, y, w, h] = boxOf(key);
  return [x + w * u, y + h * v];
}

export const KITCHEN = {
  shot: { pos: [0.02, 1.53, 3.38], look: [0.015, 0.39, -0.07] },
  dadGrip: [0.797, 0.549],   // (the kid is glued 1.5 cm in front of his palms)
  lowerHinge: [0.04, 0.62],
  fridgeHeight: 0.55,
  doorHeight: 0.36,
  birdDock: [0.53, 0.26],
  chainEye: [0.68, 0.94],
};

export function kitchenSprite(key, vector, select = () => key) {
  return state => {
    const debug = vector(state);
    const box = boxOf(key);
    const [x, y, w, h] = box, [vx, vy, vw, vh] = debug.box;
    const inner = `<g transform="translate(${x} ${y}) scale(${w / vw} ${h / vh}) translate(${-vx} ${-vy})">${debug.inner}</g>`;
    return {
      box, inner, painting: 'top-of-the-world/' + select(state) + '.webp',
      cut: { margin: 11, edgeW: 2.2, paper: '#f5e8ca', backColor: '#dbcaac' },
    };
  };
}
