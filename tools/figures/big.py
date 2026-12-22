"""The large pictures of everybody who ever comes near, for ultra: up to twice as long as those in game/assets/figures.

    python tools/figures/big.py ENLARGED game/assets/figures              (only=mum-laugh,dad-up LOOK to look at some first)

ENLARGED/<id>.png is the piece of the original that <id>.webp shows, at twice its size, straight out of an enlarging
network (Real-ESRGAN x4plus, BSD: four times as large, then halved). <id>.own.png is <id>.webp itself, enlarged: for
those that were painted over after make.py. Mum's head and faces on page 1 are cut from mum-laugh.png, mum-away.png,
mum-boo.png, mum-tongue.png and mum-tender.png in the same way as faces.py does it.

This gives them the colours make.py gave the small ones, takes over whatever was changed in those afterwards, makes the
slopes (_n) to go with them, and packs them by the parts of the book:

    big1.json ... big6.json       {"<id>": ["<its colours>", "<its slopes>"], ...}      webp, base64

Who is in which packet: PACKS in game/src/paper/figure.js.
"""
import base64, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import small

# how many lines of a 4K picture somebody fills when they are nearest (their longer side). A picture has a few more, but no more than twice what the game has
LINES = {'mum-hands': 2696, 'face-tongue': 1022, 'face-tender': 1024, 'face-boo': 1004, 'face-away': 1030, 'mum-head': 2007, 'mum-read': 1927, 'bookshelf': 1858, 'oak': 1810, 'fox-old': 1728, 'armchair': 1648,
         'kiss-person': 1538, 'floorlamp': 1521, 'dad-up': 1441, 'your-arms': 1434, 'mum-laugh': 1348, 'dance': 1240, 'old-two': 1229, 'kiss-you': 1199, 'kid2-door': 1188, 'dad-putdown': 1153, 'hands-hold': 1149, 'you-old-shout': 1076}
FACES = ('away', 'boo', 'tongue', 'tender')
HERE = os.path.dirname(os.path.abspath(__file__)); JS = os.path.join(HERE, '../../game/src/paper/figure.js')
blur = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s)
load = lambda f, size=None: (lambda i: np.asarray(i if size is None or i.size == size else i.resize(size, Image.BICUBIC), np.float32) / 255)(Image.open(f).convert('RGB'))


def inside(j, W, H):                        # where there is paper
    q = np.frombuffer(base64.b64decode(j['p']), '<u2').reshape(-1, 3) / 65535; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    R = [np.stack([q[s:s + l, 0] * W, (1 - q[s:s + l, 1]) * H], 1) for s, l in j['rings']]; area = lambda c: 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); big = np.sign(max((area(c) for c in R), key=abs))
    for c in sorted(R, key=lambda c: -abs(area(c))): d.polygon([tuple(p) for p in c], fill=255 if np.sign(area(c)) == big else 0)
    return np.asarray(im) > 127


def bleed(a, mask):
    i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True); return a[i[0], i[1]]


def colours(own, solid):                    # as in make.py
    S = max(own.shape[:2]); inner = nd.binary_erosion(solid, iterations=max(2, S // 400)); col = bleed(own, inner) ** 2.2; L = col.mean(2); sat = (col.max(2) - col.min(2)) / (col.max(2) + 1e-4)
    white = np.clip(1 - sat * 3.2, 0, 1) * np.clip((L - 0.12) / 0.25, 0, 1); gain = 1 + (np.clip(0.86 / (L + 0.02), 1, 1.75) - 1) * white * 0.72
    return np.clip(col * gain[..., None], 0, 0.93) ** (1 / 2.2)


def source(i, src, fig):                    # the enlarged piece, and whether it is the game's own picture already
    if i[5:] in FACES and i[:5] == 'face-':    # what face() in faces.py cuts out of the whole head
        from faces import Made, line
        m = Made(f'{HERE}/heads/mum-{i[5:]}'); c = m.px(line(0.011)); lo, hi = np.floor(c.min(0) - 5), np.ceil(c.max(0) + 5); im = Image.open(f'{src}/mum-{i[5:]}.png').convert('RGB'); k = im.width / m.W
        if i == 'face-away': mid = m.px(np.array([[0, 0.017]]))[0]; lo, hi = mid + (lo - mid) / 1.10, mid + (hi - mid) / 1.10
        return im.crop([round(v * k) for v in (*lo, *hi)]), False
    f = f"{src}/{'mum-laugh' if i == 'mum-head' else i}.png"; own = f'{src}/{i}.own.png'; mine = not os.path.exists(f); return Image.open(own if mine else f).convert('RGB'), mine


def fit(new, was, solid):
    """new, moved and stretched by the little it takes to lie exactly on was (a few pixels, where a piece was cut out by hand)"""
    H, W = solid.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); P = np.zeros(4); m0 = nd.binary_erosion(solid, iterations=10)
    fine = lambda a, s: (lambda l: l - blur(l, 5 * s))(blur(a.mean(2), s))
    at = lambda a, order=1: nd.map_coordinates(a, [yy * (1 + P[1]) + P[0], xx * (1 + P[3]) + P[2]], order=order, mode='nearest')
    for s in (8, 4, 2, 1.2):
        A, B = fine(new, s), fine(was, s); st = max(1, int(s))
        for _ in range(12):
            a = at(A); gy, gx = np.gradient(a); d = B - a; w = (m0 * np.exp(-(d / (2.5 * d[m0].std() + 1e-6)) ** 2))[::st, ::st].ravel(); J = np.stack([g[::st, ::st].ravel() for g in (gy, gy * yy, gx, gx * xx)], 1); q = np.linalg.lstsq((J * w[:, None]).T @ J, (J * w[:, None]).T @ d[::st, ::st].ravel(), rcond=1e-9)[0]; P += q
            if abs(q[0]) + abs(q[2]) + (abs(q[1]) + abs(q[3])) * W < 0.02: break
    far = max(abs(P[0]), abs(P[0] + P[1] * H), abs(P[2]), abs(P[2] + P[3] * W))
    return (np.stack([at(new[..., k], 3) for k in range(3)], -1).clip(0, 1), far) if 0.15 < far < 0.03 * W else (new, 0.0 if far <= 0.15 else far)


def there(i, src): return any(os.path.exists(f'{src}/{f}.png') for f in ('mum-laugh' if i == 'mum-head' else 'mum-' + i[5:] if i[:5] == 'face-' else i, i + '.own'))


def make(i, src, fig, look=None):
    j, own, slopes = small(fig, i); im, mine = source(i, src, fig); w, h = Image.open(own).size; k = min(2, max(1.06, LINES.get(i, 0) * 1.12 / max(w, h))); W, H = round(w * k), round(h * k); big = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255; solid = inside(j, W, H); was = load(own, (W, H)); inner = nd.binary_erosion(solid, iterations=4); big, moved = (big, 0.0) if mine else fit(big, was, solid)
    new = bleed(big, inner) if mine else colours(big, solid)
    # its colours are the small one's, whatever became of those: compared where both are calm, not at the edges, which are sharper now
    was = bleed(was, inner); k = np.exp(-(np.abs(was - new).max(2) / 0.05) ** 2) * nd.binary_erosion(solid, iterations=8) + 1e-4; new = np.clip(new + blur((was - new) * k[..., None], 12) / blur(k, 12)[..., None], 0, 1)
    # and where the two show different things, more than an edge that moved a little, the small one is right
    a, b = blur(was, 1.2), blur(new, 1.2); off = np.maximum(a - nd.maximum_filter(b, (11, 11, 1)), nd.minimum_filter(b, (11, 11, 1)) - a).max(2)
    hi, lo = nd.maximum_filter(a, (11, 11, 1)), nd.minimum_filter(a, (11, 11, 1)); d = 0.35 * (hi - lo); off = np.maximum(off, np.maximum(b - hi - d, lo - d - b).max(2)) * inner;          # (a speck or a slit in the middle of plain paper is something else, too)
    other = np.clip((blur(nd.maximum_filter(np.maximum(off, 0), 9), 3) - 0.035) / 0.03, 0, 1); new = new * (1 - other[..., None]) + was * other[..., None]
    # the slopes: the small ones, smoothly larger, and on top the finest lines the small ones had no room for
    w, h = W * 5 // 8, H * 5 // 8; n = load(slopes, (w, h)) * 2 - 1; n = blur(n, 0.5); lum = new.mean(2); fine = lum - blur(lum, 2.0); gy, gx = np.gradient(blur(np.clip(fine, -0.06, 0.06), 0.8)); far = nd.distance_transform_edt(solid); k = np.clip((far - 6) / 14, 0, 1) * 3.2
    g = lambda a: np.asarray(Image.fromarray((a * k).astype(np.float32)).resize((w, h), Image.BOX)); n[..., 0] -= g(gx); n[..., 1] += g(gy); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
    a = Image.fromarray((new * 255 + 0.5).astype(np.uint8)); b = Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype(np.uint8)); out = []
    for im, q in ((a, 80), (b, 84)):
        import io; s = io.BytesIO(); im.save(s, 'WEBP', quality=q, method=6); out.append(s.getvalue())
    print(f'{i:16} {w}x{h} -> {W}x{H}', 'its own' if mine else 'original', f'moved {moved:.1f}, elsewhere {other[inner].mean() * 100:.1f}%', [len(o) // 1024 for o in out], 'KB', flush=True)
    if look: os.makedirs(look, exist_ok=True); a.save(f'{look}/{i}.png'); b.save(f'{look}/{i}_n.png')
    return [base64.b64encode(o).decode() for o in out]


if __name__ == '__main__':
    src, fig, *rest = sys.argv[1:]; only = [r[5:].split(',') for r in rest if r.startswith('only=')]; to = [r for r in rest if '=' not in r]
    if only:
        for i in only[0]: make(i, src, fig, to[0])
    else:
        packs = [p.split() for p in re.findall(r"^\s*'([a-z0-9 -]+)',$", re.search(r'export const PACKS = \[(.*?)\]\.map', open(JS).read(), re.S).group(1), re.M)]
        for n, p in enumerate(packs, 1):
            f = f'{fig}/big{n}.json'; d = {i: make(i, src, fig) for i in p if there(i, src)}; json.dump(d, open(f, 'w'), separators=(',', ':')); print(f, len(d), 'of', len(p), os.path.getsize(f) // 1024, 'KB', flush=True)
