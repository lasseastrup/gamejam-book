// Painted art: pictures painted by hand (or by an image model, from the
// drawing as a guide) that stand in for the drawn ones.
//
// Every drawing a card makes has a key: a hash of its SVG and its box. The
// file assets/art/manifest.json maps keys to painted pictures, already fitted
// to the drawing's box, so a painted card lines up with everything placed on
// it. A drawing with no painting is drawn as before, so painted art can arrive
// one picture at a time. The grounds printed on the pages work the same way,
// keyed by the scene's ground and the side of the book.
//
// #vector draws everything by hand again. #harvest records every drawing and
// ground the game makes (window.__harvest), for tools/paint to paint over.
const opts = new URLSearchParams(location.hash.slice(1));
const OFF = opts.has('vector');
export const HARVEST = opts.has('harvest') ? (window.__harvest = { arts: {}, grounds: {} }) : null;

const BASE = 'assets/art/';
let manifest = { arts: {}, grounds: {} };
const cache = new Map();

export async function loadPainted() {
  if (OFF) return;
  try {
    const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' });
    if (r.ok) manifest = Object.assign({ arts: {}, grounds: {} }, await r.json());
  } catch { /* no painted art yet */ }
}

// 32-bit FNV-1a, as hex.
export function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export const artKey = a => fnv(a.inner + '|' + a.box.map(v => (+v).toFixed(2)).join(','));
export const groundKey = (g, side) => fnv(JSON.stringify(g) + '|' + side);

function load(file) {
  if (!cache.has(file)) {
    cache.set(file, new Promise(res => {
      const im = new Image();
      im.onload = () => im.decode().catch(() => {}).then(() => res(im));
      im.onerror = () => { console.warn('painted art missing:', file); res(null); };
      im.src = BASE + file;
    }));
  }
  return cache.get(file);
}

// Standalone authored art: not tied to an existing drawing or its silhouette.
export async function paintedFile(file) {
  if (OFF || !file) return null;
  const img = await load(file);
  return img ? { img } : null;
}

// The painted picture for a drawing's key, loaded, or null.
export async function paintedArt(key) {
  const e = manifest.arts[key];
  if (!e) return null;
  const img = await load(e.file);
  return img ? { img, ...e } : null;
}
export async function paintedGround(key) {
  const e = manifest.grounds[key];
  if (!e) return null;
  const img = await load(e.file);
  return img ? { img, ...e } : null;
}

const plain = v => { try { return JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'function' || (x && x.isObject3D) ? undefined : x))); } catch { return null; } };

// (extra: more to note in its state, such as { side: 'back' } for the picture
// printed on a card's back)
export function harvestArt(key, a, piece, scale, extra) {
  const page = window.__game?.chapter || '?';
  const seen = HARVEST.arts[key];
  if (seen) { if (!seen.pages.includes(page)) seen.pages.push(page); return; }
  HARVEST.arts[key] = {
    page, pages: [page], id: piece.id, state: extra ? { ...plain(piece.state), ...extra } : plain(piece.state), inner: a.inner, box: a.box.map(Number),
    scenery: !!piece.scenery || /^scenery-/.test(piece.id || ''), worldH: +(a.box[3] * scale).toFixed(4),
    labels: (a.labels || []).map(l => l.t ?? l.text ?? '').filter(Boolean),
  };
}
export function harvestGround(key, canvas, ground, side) {
  if (HARVEST.grounds[key]) return;
  HARVEST.grounds[key] = { page: window.__game?.chapter || '?', side, ground: plain(ground), png: canvas.toDataURL('image/png') };
}
