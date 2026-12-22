"""A head with a window in it, and the faces that show there.

    python tools/figures/faces.py tools/figures/heads game/assets/figures

The first folder has what make.py wrote for mum-away, mum-boo, mum-tongue and mum-tender (mum-laugh is in the game itself).

On page 1 mum's face changes behind her hands, the way it does in old paper books: a wheel turns behind a window.
The pictures all show the same head, so one line fits them all. It runs along the hair and the jaw, so nobody
sees where the head ends and the wheel begins.
    mum-head          the head of mum-laugh without its face
    face-*            only the faces, a little bigger than the window, without any hair
All five go into one file, OUT/mum.json (pack.py).
The line is in the units of the book, from the middle of her face (EYE in the picture), x right, y up, for a
picture HIGH units high. game/src/spreads/p1.js has the same one, for the sheet the head is glued to.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator, splev, splprep

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief
from pack import pack

EYE, HIGH = (0.505, 0.392), 0.93
JAW = [(.080, .2012), (.090, .188), (.100, .174), (.114, .160), (.122, .144), (.132, .126), (.142, .108), (.1488, .088), (.154, .068), (.158, .048), (.1612, .024), (.1624, 0), (.1608, -.02), (.1572, -.04), (.1512, -.064), (.142, -.086), (.130, -.106), (.116, -.122), (.098, -.138), (.080, -.149), (.060, -.159), (.040, -.166), (.020, -.171), (0, -.1724), (-.020, -.1705), (-.040, -.1655), (-.060, -.159), (-.080, -.150), (-.100, -.138), (-.118, -.123), (-.134, -.106), (-.146, -.088), (-.1552, -.066), (-.162, -.040), (-.166, -.020), (-.1668, 0), (-.1652, .016), (-.1608, .032), (-.1552, .048), (-.1488, .064), (-.144, .078), (-.139, .090)]
FRINGE = [(-.130, .0955), (-.115, .0960), (-.100, .097), (-.080, .102), (-.064, .108), (-.048, .115), (-.034, .125), (-.022, .138), (-.012, .150), (-.004, .166), (.0028, .182), (.010, .196), (.022, .2055), (.040, .207), (.060, .2056)]


def line(wider):                                # the window, that much wider all round
    p = np.array(JAW + FRINGE); tck, _ = splprep([np.append(p[:, 0], p[0, 0]), np.append(p[:, 1], p[0, 1])], s=2e-5, per=1); c = np.stack(splev(np.linspace(0, 1, 240, endpoint=False), tck), 1); t = np.roll(c, -1, 0) - np.roll(c, 1, 0); t /= np.hypot(*t.T)[:, None]
    n = np.stack([t[:, 1], -t[:, 0]], 1); a = 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); return c + n * np.sign(a) * wider


class Made:                                     # what make.py wrote
    def __init__(s, path):
        s.j = json.load(open(path + '.json')); s.art = np.asarray(Image.open(path + '.webp').convert('RGB'), np.float32) / 255; s.n = np.asarray(Image.open(path + '_n.webp').convert('RGB'), np.float32) / 127.5 - 1
        s.H, s.W = s.art.shape[:2]; b = s.box = s.j['box']; s.u = s.H / (HIGH * (b[3] - b[1])); s.at = ((EYE[0] - b[0]) / (b[2] - b[0]) * s.W, (EYE[1] - b[1]) / (b[3] - b[1]) * s.H)
        q = np.frombuffer(relief.base64.b64decode(s.j['p']), '<u2').reshape(-1, 3) / 65535; p = np.stack([q[:, 0] * s.W, (1 - q[:, 1]) * s.H], 1); nr = sum(l for _, l in s.j['rings']); s.rings = [p[a:a + l] for a, l in s.j['rings']]; s.inner = p[nr:]
        gx, gy = np.meshgrid(np.arange(0, s.W, 4), np.arange(0, s.H, 4)); f = LinearNDInterpolator(p[nr:], q[nr:, 2] * 0.2)(gx, gy); bad = np.isnan(f); i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); s.f = nd.gaussian_filter(f[i[0], i[1]], 2.5)

    def height(s, x, y): return nd.map_coordinates(s.f, [np.clip(y / 4, 0, s.f.shape[0] - 1), np.clip(x / 4, 0, s.f.shape[1] - 1)], order=1)
    def px(s, c): return np.stack([s.at[0] + c[:, 0] * s.u, s.at[1] - c[:, 1] * s.u], 1)


def inside(c, w, h): im = Image.new('L', (w * 4, h * 4), 0); ImageDraw.Draw(im).polygon([(x * 4, y * 4) for x, y in c], fill=255); return np.asarray(im.resize((w, h), Image.BOX)) > 127
def far(m): return nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)
area = lambda c: 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])


def save(out, art, n, j):
    Image.fromarray((art * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(out + '.webp', quality=88, method=6); Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(out + '_n.webp', quality=90, method=6)
    json.dump(j, open(out + '.json', 'w'), separators=(',', ':')); print(os.path.basename(out), f"{art.shape[1]}x{art.shape[0]}", j['n'], 'points', [os.path.getsize(out + e) // 1024 for e in ('.webp', '_n.webp', '.json')], 'KB')


def edge(n, d, k):                              # paper that rolls down towards a line d points away
    gy, gx = np.gradient(nd.gaussian_filter(d, 1.5)); l = np.hypot(gx, gy) + 1e-6; w = np.clip(1 - np.abs(d) / k, 0, 1) ** 1.5 * (d > -2); o = n.copy(); o[..., 0] += -gx / l * w * 0.9; o[..., 1] += gy / l * w * 0.9; return o / (np.linalg.norm(o, axis=-1, keepdims=True) + 1e-6)


where = lambda name, *folders: next(f'{d}/{name}' for d in folders if os.path.exists(f'{d}/{name}.json'))


def head(work, out, name='mum-laugh', new='mum-head', roll=0.075, low=0.022):
    """roll: how far from the window the hair begins to lie lower, low: how high it still stands at the window"""
    m = Made(where(name, work, out)); c = m.px(line(0.0025)); big = np.sign(area(max(m.rings, key=lambda r: abs(area(r))))); c = c if np.sign(area(c)) != big else c[::-1]; d = -far(inside(c, m.W, m.H)) / m.u; high = HIGH * (m.box[3] - m.box[1])
    def height(x, y): k = np.clip(nd.map_coordinates(d, [np.clip(y, 0, m.H - 1), np.clip(x, 0, m.W - 1)], order=1) / roll, 0, 1); k = k * k * (3 - 2 * k); f = m.height(x, y); return np.minimum(f, low / high) * (1 - k) + f * k
    # slivers of forehead outside the window become hair
    yy, _ = np.mgrid[0:m.H, 0:m.W]; Y = (m.at[1] - yy) / m.u; a = m.art; hair = nd.binary_erosion((a.max(2) - a.min(2) > 0.14) & (a[..., 0] > a[..., 2] * 1.25), iterations=3); near = (d > -0.02) & (d < 0.020) & (Y > 0.055); i = nd.distance_transform_edt(~hair, return_distances=False, return_indices=True)
    k = nd.gaussian_filter((near & ~nd.binary_dilation(hair, iterations=2)).astype(np.float32), 0.8)[..., None]; art = a * (1 - k) + nd.gaussian_filter(a[i[0], i[1]], (1.5, 1.5, 0)) * k
    o = relief.build(m.rings + [c], height, m.W, m.H, m.inner, soft=False); h, w = m.n.shape[:2]; d2 = -far(inside(c * w / m.W, w, h)); save(f'{out}/{new}', art, edge(m.n, d2, 11), {**m.j, **relief.pack(*o[:3], m.W, m.H), 'soft': 1, 'calm': 1})


def skin(m, art, n, X, Y, x0, y0, eye, tight=0.0035, brow=(0.0, -0.006)):
    """Only the face: no hair, neck or ears at the rim, and nobody's hair lies across it.
    eye: how high the eye reaches on the side where the hair hid the brow, tight: how far inside the line the hair
    of this picture comes, brow: how far the copy of the other brow is moved"""
    H, W = art.shape[:2]; flat = np.array([0, 0, 1.0]); inn = inside(m.px(line(-tight)) - (x0, y0), W, H)
    blur = lambda a, w, r: np.stack([nd.gaussian_filter(a[..., k] * w, r) for k in range(3)], -1) / (nd.gaussian_filter(w, r) + 1e-6)[..., None]
    tones = lambda a: (a.mean(2), a.max(2) - a.min(2)); cheeks = lambda a: (a[..., 0] - a[..., 1] > 0.12) & (a[..., 2] > a[..., 1] - 0.03)
    lum, sat = tones(art); hair = (sat > 0.16) & (art[..., 0] > art[..., 2] * 1.25) & (art[..., 1] > art[..., 2] * 1.06) & (Y > 0.02) | (lum < 0.62) & (Y < 0.02); lab, _ = nd.label(hair); rim = np.unique(lab[(far(inn) < 9) & (lab > 0)])
    good = far(inn & ~nd.binary_dilation(np.isin(lab, rim) & ~((Y > 0.02) & (Y < 0.13) & (X < 0) & (lum < 0.5)), iterations=4)); clean = ((lum > 0.80) & (sat < 0.07) & (good > 9)).astype(np.float32); tone = blur(art, clean, 34); old = art
    # one whole brow, and its mirror image on the other side
    lab, k = nd.label((lum < 0.70) & (np.abs(X - 0.092) < 0.050) & (Y > 0.066) & (Y < 0.178) & (good > 2)); one = lab == 1 + int(np.argmax(nd.sum(np.ones_like(lab), lab, range(1, k + 1)))); a = nd.gaussian_filter(nd.binary_dilation(one, iterations=2).astype(np.float32), 0.9)
    gone = nd.gaussian_filter((nd.binary_dilation(((lum < 0.86) | (sat > 0.08)) & (Y > eye) & (X < -0.03) & (X > -0.150), iterations=3) & (Y > eye - 0.002)).astype(np.float32), 1.5)[..., None]; art = art * (1 - gone) + tone * gone; n = n * (1 - gone) + flat * gone
    at = [m.at[1] - (Y - brow[1]) * m.u - y0, m.at[0] - (X - brow[0]) * m.u - x0]; A = nd.map_coordinates(a, at, order=1); F = np.stack([nd.map_coordinates(old[..., k], at, order=1) for k in range(3)], -1); art = art * (1 - A[..., None]) + F * A[..., None]
    # what lies near the rim, or up on the forehead, is left over from the hair; its shadow goes too, and past the rim the skin goes on
    lum, sat = tones(art); pink = nd.binary_opening(cheeks(art), iterations=3); lab, k = nd.label(((lum < 0.80) | (sat > 0.10)) & ~pink); every = range(1, k + 1); deep, high, wide = nd.maximum(good, lab, every), nd.mean(Y, lab, every), nd.mean(np.abs(X), lab, every)
    keep = np.isin(lab, [i + 1 for i in range(k) if deep[i] > 26 and high[i] < 0.112 and wide[i] < 0.146]) | nd.binary_dilation(one, iterations=2) | pink | (A > 0.1); left = nd.binary_dilation((lab > 0) & ~keep & ((good < 27) | (Y > 0.09)), iterations=4); keep = nd.gaussian_filter(nd.binary_dilation(keep, iterations=2).astype(np.float32), 0.8)
    k = nd.gaussian_filter(np.where(left, 1, np.clip(1 - good / 34, 0, 1) ** 0.8) * (1 - np.where(good < 1, A, keep)), 1.2)[..., None]; art = art * (1 - k) + tone * k; k = np.maximum(np.clip(1 - good / 12, 0, 1), nd.gaussian_filter(left.astype(np.float32), 1.0))[..., None]; n = n * (1 - k) + flat * k
    # a curl lay across a cheek: the circle is made whole again
    lab, k = nd.label(cheeks(art))
    for i in range(1, k + 1):
        one = lab == i; ys, xs = np.nonzero(one & ~nd.binary_erosion(one))
        if one.sum() < 900 or abs(X[one].mean()) < 0.05: continue
        for _ in range(4): q = np.linalg.lstsq(np.stack([xs, ys, np.ones_like(xs)], 1), xs ** 2.0 + ys ** 2.0, rcond=None)[0]; cx, cy = q[0] / 2, q[1] / 2; R = np.sqrt(q[2] + cx * cx + cy * cy); on = np.abs(np.hypot(xs - cx, ys - cy) - R) < 1.6; xs, ys = xs[on], ys[on]
        r = np.hypot(np.arange(W) - cx, np.arange(H)[:, None] - cy); gap = nd.gaussian_filter((nd.binary_dilation(~one, iterations=3) & (r < R - 0.5) & (good < 40)).astype(np.float32), 0.7)[..., None] * np.clip(R - r + 0.5, 0, 1)[..., None]; art = art * (1 - gap) + blur(art, nd.binary_erosion(one, iterations=3).astype(np.float32), 7) * gap
    return art, n / np.linalg.norm(n, axis=-1, keepdims=True)


def face(work, out, name, new, *how):
    """how: what skin() has to know about this picture. Without it, it's the back of her head: a little larger than it was, so
    the edges of the hair round it stay outside the window"""
    m = Made(where(name, work)); c = m.px(line(0.011)); x0, y0 = np.floor(c.min(0) - 5).astype(int); x1, y1 = np.ceil(c.max(0) + 5).astype(int); W, H = x1 - x0, y1 - y0; yy, xx = np.mgrid[y0:y1, x0:x1]; s = m.n.shape[0] / m.H; art = m.art[y0:y1, x0:x1]
    if not how: mx, my = m.px(np.array([[0, 0.017]]))[0]; xx, yy = mx + (xx - mx) / 1.10, my + (yy - my) / 1.10; art = np.stack([nd.map_coordinates(m.art[..., k], [yy, xx], order=1) for k in range(3)], -1)
    n = np.stack([nd.map_coordinates(m.n[..., k], [yy * s, xx * s], order=1) for k in range(3)], -1)
    if how: art, n = skin(m, art, n, (xx - m.at[0]) / m.u, (m.at[1] - yy) / m.u, x0, y0, *how)
    c = c - (x0, y0); big = c if area(c) > 0 else c[::-1]; ins = inside(m.px(line(0)), m.W, m.H)[m.inner[:, 1].astype(int).clip(0, m.H - 1), m.inner[:, 0].astype(int).clip(0, m.W - 1)]; o = relief.build([big], lambda x, y: m.height(x + x0, y + y0), W, H, m.inner[ins] - (x0, y0), soft=False)
    b = m.box; px = lambda x: round(b[0] + (b[2] - b[0]) * x / m.W, 5); py = lambda y: round(b[1] + (b[3] - b[1]) * y / m.H, 5); save(f'{out}/{new}', art, n, {'w': round(W / H, 5), 'cut': {'bottom': False, 'left': False, 'right': False}, **relief.pack(*o[:3], W, H), 'box': [px(x0), py(y0), px(x1), py(y1)], 'soft': 1, 'calm': 1})


if __name__ == '__main__':
    work, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); head(work, out)
    for k, *how in (('away',), ('boo', 0.103), ('tongue', 0.073), ('tender', 0.0615, 0.0085)):
        face(work, out, 'mum-' + k, 'face-' + k, *how)
    pack(out, 'mum', ['face-away', 'face-boo', 'face-tender', 'face-tongue', 'mum-head'])
