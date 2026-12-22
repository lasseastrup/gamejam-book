"""The shape of a paper figure: its outline, softened a little, and inside it a relief whose edges roll
down evenly, ring by ring, so it has a clean rim from every side.

    python relief.py figure.json [figure.json ...]     rebuilds these (what make.py wrote) in place

make.py calls redo() and calm() on every new figure, so this only has to be run by hand after a change in here.
Sizes are in points of a picture 1024 long.
"""
import base64, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay, cKDTree
from skimage import measure

SIDE, ROLL = 1024, 22.0                         # the edge rolls down over this far


def soften(c, sigma=4.0, most=2.0):             # take out the shake of the scissors, but keep every real corner
    d = np.hypot(*(np.roll(c, -1, 0) - c).T); s = np.concatenate([[0], np.cumsum(d)]); L = s[-1]; n = max(16, int(L)); u = np.arange(n) * L / n
    p = np.stack([np.interp(u, s, np.append(c[:, k], c[0, k])) for k in (0, 1)], 1); g = np.stack([nd.gaussian_filter1d(p[:, k], sigma, mode='wrap') for k in (0, 1)], 1)
    q = np.stack([np.interp(s[:-1], np.append(u, L), np.append(g[:, k], g[0, k])) for k in (0, 1)], 1) - c; l = np.hypot(*q.T)[:, None] + 1e-9; return c + q * np.minimum(1, most / l)


def even(c, step):                              # points along a closed line, evenly
    d = np.hypot(*(np.roll(c, -1, 0) - c).T); s = np.concatenate([[0], np.cumsum(d)]); n = max(6, int(round(s[-1] / step))); u = np.arange(n) * s[-1] / n
    return np.stack([np.interp(u, s, np.append(c[:, k], c[0, k])) for k in (0, 1)], 1)


def build(rings, height, W, H, inner=None, rim=0.004, soft=True):
    """rings: closed lines (x, y down). height(x, y): how far it stands out there, 0..0.2. Returns points (x, y, z), triangles, rings as [from, how many]"""
    R = []
    for c in rings:
        c = soften(c) if soft else c; q = []
        for a, b in zip(c, np.roll(c, -1, 0)):
            n = max(1, int(np.ceil(np.hypot(*(b - a)) / 8.0))); q += [a + (b - a) * t / n for t in range(n)]
        R.append(np.array(q))
    k = 2; im = Image.new('L', (W * k, H * k), 0); area = lambda c: 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); big = np.sign(max((area(c) for c in R), key=abs)); d = ImageDraw.Draw(im)
    for c in sorted(R, key=lambda c: -abs(area(c))): d.polygon([(x * k, y * k) for x, y in c], fill=255 if np.sign(area(c)) == big else 0)
    mask = np.asarray(im) > 127; far = nd.gaussian_filter(nd.distance_transform_edt(np.pad(mask, 2)) / k, 1.2)[2:-2, 2:-2]; at = lambda p: nd.map_coordinates(far, [np.clip(p[:, 1] * k, 0, H * k - 1), np.clip(p[:, 0] * k, 0, W * k - 1)], order=1)
    long = sum(np.hypot(*(np.roll(c, -1, 0) - c).T).sum() for c in R); loose = max(1.0, (long / 5200) ** 0.5)        # somebody with a very long outline gets fewer points along it
    extra = []
    for lev, step, near in ((3.4, 9.0, 2.6), (7.5, 10.0, 3.8), (13.5, 12.0, 5.5), (21.0, 15.0, 8.0)):
        for c in measure.find_contours(np.pad(far, 1), lev):
            c = (c[:, ::-1] - 1) / k
            if len(c) > 30: extra.append((even(c[:-1], step * loose), near * loose))
    g = SIDE / 44; gx, gy = np.meshgrid(np.arange(g / 2, W, g), np.arange(g / 2, H, g)); rng = np.random.default_rng(3); p = np.stack([gx.ravel(), gy.ravel()], 1) + rng.uniform(-g * 0.2, g * 0.2, (gx.size, 2)); extra.append((p[at(p) > 26], 12.0))
    if inner is not None and len(inner): extra.append((inner[at(inner) > 24], 9.0))
    P = list(np.concatenate(R)); have = [np.concatenate(R)]
    for q, near in extra:
        if not len(q): continue
        dd, _ = cKDTree(np.concatenate(have)).query(q); q = q[dd > near]; keep = []; seen = {}
        for x, y in q:                                                    # and not too close to each other
            c = (int(x // near), int(y // near))
            if any((x - a) ** 2 + (y - b) ** 2 < near * near * 0.7 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in seen.get((c[0] + i, c[1] + j), ())): continue
            seen.setdefault(c, []).append((x, y)); keep.append((x, y))
        if keep: have.append(np.array(keep))
    pts = np.concatenate(have[1:]) if len(have) > 1 else np.zeros((0, 2))
    for turn in range(9):                                                 # every piece of the outline has to be a side of a triangle
        allp = np.concatenate(R + [pts]); tri = Delaunay(allp).simplices; e = np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1); E = set(map(tuple, e)); o, miss = 0, 0
        for i, c in enumerate(R):
            q = []
            for j in range(len(c)):
                q.append(c[j]); a, b = o + j, o + (j + 1) % len(c)
                if (min(a, b), max(a, b)) not in E: q.append((c[j] + c[(j + 1) % len(c)]) / 2); miss += 1
            o += len(c); R[i] = np.array(q)
        if not miss: break
    allp = np.concatenate(R + [pts]); tri = Delaunay(allp).simplices; mid = allp[tri].mean(1); a, b, c = allp[tri[:, 0]], allp[tri[:, 1]], allp[tri[:, 2]]; ar = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    fine = 4; im = Image.new('L', (W * fine, H * fine), 0); d = ImageDraw.Draw(im)
    for r in sorted(R, key=lambda c: -abs(area(c))): d.polygon([(x * fine, y * fine) for x, y in r], fill=255 if np.sign(area(r)) == big else 0)
    M = np.asarray(im) > 127; ins = M[np.clip((mid[:, 1] * fine).astype(int), 0, H * fine - 1), np.clip((mid[:, 0] * fine).astype(int), 0, W * fine - 1)]
    ok = ins & (np.abs(ar) > 0.05); tri, ar = tri[ok], ar[ok]; tri = np.where((ar > 0)[:, None], tri[:, [0, 2, 1]], tri)      # facing the reader (y is down here and up in the book)
    nr = sum(len(c) for c in R); dist = at(allp); roll = np.clip(dist / ROLL, 0, 1); roll = np.sqrt(np.clip(1 - (1 - roll) ** 2, 0, 1)); z = rim + (height(allp[:, 0], allp[:, 1]) - rim) * roll; z[:nr] = rim
    rl, o = [], 0
    for r in R: rl.append([o, len(r)]); o += len(r)
    return np.stack([allp[:, 0], allp[:, 1], z], 1), tri, rl, miss


def pack(p, tri, rl, W, H):
    q = np.stack([p[:, 0] / W, 1 - p[:, 1] / H, np.clip(p[:, 2] / 0.2, 0, 1)], 1); b = lambda x: base64.b64encode(x.tobytes()).decode()
    return {'n': len(p), 'rings': rl, 'p': b((np.clip(q, 0, 1) * 65535 + 0.5).astype('<u2')), 't': b(tri.astype('<u2'))}


def redo(path):
    j = json.load(open(path)); H = SIDE if j['w'] <= 1 else round(SIDE / j['w']); W = round(H * j['w'])
    q = np.frombuffer(base64.b64decode(j['p']), '<u2').reshape(-1, 3) / 65535; p = np.stack([q[:, 0] * W, (1 - q[:, 1]) * H], 1); nr = sum(l for _, l in j['rings'])
    rings = [p[s:s + l] for s, l in j['rings']]; ip, iz = p[nr:], q[nr:, 2] * 0.2
    # the soft body of it, from the points it had
    gx, gy = np.meshgrid(np.arange(0, W, 4), np.arange(0, H, 4)); f = LinearNDInterpolator(ip, iz)(gx, gy); bad = np.isnan(f); i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); f = nd.gaussian_filter(f[i[0], i[1]], 10 / 4)
    height = lambda x, y: nd.map_coordinates(f, [np.clip(y / 4, 0, f.shape[0] - 1), np.clip(x / 4, 0, f.shape[1] - 1)], order=1)
    out = build(rings, height, W, H, ip, soft=not j.get('soft')); j.update(pack(*out[:3], W, H)); j['soft'] = 1; json.dump(j, open(path, 'w'), separators=(',', ':'))
    print(os.path.basename(path)[:-5], len(q), '->', j['n'], 'points', len(out[1]), 'triangles', os.path.getsize(path) // 1024, 'KB', '' if not out[3] else f'({out[3]} sides missing)', flush=True)


def along(n, tx, ty, at, k, reach=9.0, near=0.34):
    """Every slope at the places at=(ys, xs) becomes the average of those along the line (tx, ty) that runs through it, as much of it as k says.
    near: a slope that differs by more than this belongs to something else, and there the line ends"""
    H, W = n.shape[:2]; yy, xx = at; here = n[yy, xx]; tot, w = here.copy(), np.ones(len(yy), np.float32); look = lambda a, y, x: nd.map_coordinates(a, [np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)], order=1)
    for way in (1, -1):
        y, x = yy.astype(np.float32), xx.astype(np.float32); px, py = tx[yy, xx] * way, ty[yy, xx] * way; on = np.ones(len(yy), np.float32)
        for i in range(1, int(reach * 1.6) + 1):
            x, y = x + px, y + py; vx, vy = look(tx, y, x), look(ty, y, x); s = np.where(vx * px + vy * py < 0, -1, 1); m = np.hypot(vx, vy) + 1e-6; vx, vy = vx * s / m, vy * s / m
            v = np.stack([look(n[..., c], y, x) for c in range(3)], 1); e = np.exp(-((v - here) ** 2).sum(1) / (2 * near ** 2)); on = np.minimum(on, e * 1.6).clip(0, 1); g = on * e * np.exp(-(i / reach) ** 2); tot += v * g[:, None]; w += g; px, py = vx, vy
    o = n.copy(); o[yy, xx] = here * (1 - k[:, None]) + tot / w[:, None] * k[:, None]; return o / (np.linalg.norm(o, axis=-1, keepdims=True) + 1e-6)


def calm(path):
    """Grain that runs out over a rim turns into a comb of stripes, and low light shows every tooth of it. So the slopes in
    the _n picture are averaged along the outline, the more the nearer they are to it, and then along every fold and
    strand inside it: never across them, and not where the paper is only rough."""
    j = json.load(open(path)); f = path[:-5] + '_n.webp'
    if j.get('calm'): return
    n = np.asarray(Image.open(f).convert('RGB'), np.float32) / 127.5 - 1; H, W = n.shape[:2]; q = np.frombuffer(base64.b64decode(j['p']), '<u2').reshape(-1, 3) / 65535
    im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im); R = [np.stack([q[s:s + l, 0] * W * 2, (1 - q[s:s + l, 1]) * H * 2], 1) for s, l in j['rings']]; area = lambda c: 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); big = np.sign(max((area(c) for c in R), key=abs))
    for c in sorted(R, key=lambda c: -abs(area(c))): d.polygon([tuple(p) for p in c], fill=255 if np.sign(area(c)) == big else 0)
    mask = np.asarray(im) > 127; roll = ROLL * max(W, H) / SIDE; far = (nd.distance_transform_edt(mask) - nd.distance_transform_edt(~mask)) / 2; far = nd.gaussian_filter(far, 2.4)[::2, ::2]
    gy, gx = np.gradient(nd.gaussian_filter(far, 1.0)); l = np.hypot(gx, gy) + 1e-6; at = np.where((far > -3) & (far < roll * 1.5)); n = along(n, -gy / l, gx / l, at, np.clip((roll * 1.5 - far[at]) / (roll * 0.7), 0, 1))
    for turn in range(2):                       # which way things run at every place, and how surely
        dy, dx = np.gradient(nd.gaussian_filter(n[..., :2], (0.8, 0.8, 0)), axis=(0, 1)); g = lambda a: nd.gaussian_filter(a.sum(2), 2.6); a, b, c = g(dx * dx), g(dx * dy), g(dy * dy); u = np.sqrt((a - c) ** 2 / 4 + b * b); th = 0.5 * np.arctan2(2 * b, a - c)
        sure = np.clip((2 * u / (a + c + 1e-7) - 0.45) / 0.35, 0, 1) * np.clip((np.sqrt(a + c) - 0.030) / 0.045, 0, 1); at = np.where((sure > 0.02) & (far > 1)); n = along(n, -np.sin(th), np.cos(th), at, sure[at], 5.0, 0.42)
    Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(f, quality=90, method=6); j['calm'] = 1; json.dump(j, open(path, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    for p in sys.argv[1:]: redo(p); calm(p)
