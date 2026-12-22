"""The backs of paper hands: smooth round fingers, small paper nails glued on, sleeves that are tubes.

    python hands.py game/assets/figures mum-hands your-arms [--look out.png]

Takes the outline and the sleeves' colour from what make.py wrote and works out everything else anew.
"""
import base64, json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from relief import SIDE, build, pack, soften

NAIL, SKIN = np.array([0.945, 0.775, 0.745]), np.array([0.955, 0.945, 0.930])


def tips(c, below):                              # the ends of the fingers: where the outline turns right round in a short way
    d = np.hypot(*(np.roll(c, -1, 0) - c).T); s = np.concatenate([[0], np.cumsum(d)]); n = int(s[-1] / 2); u = np.arange(n) * s[-1] / n; p = np.stack([np.interp(u, s, np.append(c[:, k], c[0, k])) for k in (0, 1)], 1)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); t = np.roll(p, -4, 0) - np.roll(p, 4, 0); a = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); a = np.concatenate([a, a + 2 * np.pi * np.sign(area)]); w = 24
    turn = np.array([a[(i + w) % n + (n if (i + w) % n < (i - w) % n else 0)] - a[(i - w) % n] for i in range(n)]) * np.sign(area); out = []
    for i in np.argsort(-turn):
        if turn[i] < 1.7: break
        if p[i, 1] < below and all(np.hypot(*(p[i] - q)) > 60 for q in out): out.append(p[i])
    return out


def work(base, name, look=None):
    j = json.load(open(f'{base}/{name}.json')); H = SIDE if j['w'] <= 1 else round(SIDE / j['w']); W = round(H * j['w']); q = np.frombuffer(base64.b64decode(j['p']), '<u2').reshape(-1, 3) / 65535; P = np.stack([q[:, 0] * W, (1 - q[:, 1]) * H], 1)
    rings = [soften(P[s:s + l], 9, 3.5) for s, l in j['rings'] if l > 60]; art = np.asarray(Image.open(f'{base}/{name}.webp').convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255
    im = Image.new('L', (W * 4, H * 4), 0); dr = ImageDraw.Draw(im); [dr.polygon([(x * 4, y * 4) for x, y in r], fill=255) for r in rings]; big = np.asarray(im) > 0; mask = np.asarray(im.resize((W, H), Image.LANCZOS)) > 127
    # how far it is to the edge, inside and outside of it, fine enough that no step of the edge is left in it
    cut = lambda b: (nd.distance_transform_edt(b) - nd.distance_transform_edt(~b)).reshape(H, 4, W, 4).mean((1, 3)) / 4
    sd = nd.gaussian_filter(cut(big), 1.6)
    sat = art.max(2) - art.min(2); red = (sat > 0.16) & mask; rows = red.sum(1); cuff = int(np.argmax(rows > rows.max() * 0.6)); print(name, W, H, 'cuff at', cuff)
    far = np.maximum(sd, 0); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); col = art.copy()
    # the hands: puffed up a little, round at the edges, with knuckles
    R = 30; r = np.clip(sd / R, 0, 1); steep = np.where(r < 1, 0.050 * SIDE / R * (1 - r) / np.sqrt(np.clip(1 - (1 - r) ** 2, 0.02, 1)), 0); steep = np.minimum(steep, 1.7); dy, dx = np.gradient(sd); l = np.hypot(dx, dy) + 1e-6; gx, gy = dx / l * steep, dy / l * steep      # how steep, and which way: from the distance itself, so it goes on smoothly past the edge
    z = np.zeros((H, W), np.float32); nails = np.zeros((H, W), np.float32); found = 0
    for ring in rings:
        for t in tips(ring, cuff - 40):
            near = (np.hypot(xx - t[0], yy - t[1]) < 78) & mask; lb, _ = nd.label(near); near = lb == lb[tuple(np.array(np.unravel_index(np.argmin(np.where(near, np.hypot(xx - t[0], yy - t[1]), 1e9)), near.shape)))]
            a = np.array([xx[near].mean(), yy[near].mean()]) - t; a /= np.hypot(*a); m = t + a * 36; wide = 2 * nd.map_coordinates(far, [[m[1]], [m[0]]], order=1)[0]; found += 1
            dx, dy = xx - t[0], yy - t[1]; al = dx * a[0] + dy * a[1]; ac = -dx * a[1] + dy * a[0]; w, l = wide * 0.33, wide * 0.47; mid = wide * 0.24 + l
            oval = (np.abs((al - mid) / l) ** 2.6 + np.abs(ac / (w * (1.0 - 0.10 * np.clip((al - mid) / l, -1, 1)))) ** 2.6) ** (1 / 2.6); nails = np.maximum(nails, np.clip((1.0 - oval) * w / 1.6 + 0.5, 0, 1))
            for at, deep in ((mid + l * 1.9, 0.0016), (mid + l * 2.18, 0.0011)):      # two small creases where it bends
                bow = at + (ac / wide) ** 2 * wide * 0.5 * (1 if at < mid + l * 2 else -1); z -= deep * np.exp(-((al - bow) / 2.6) ** 2) * np.clip(1.15 - np.abs(ac) / (wide * 0.40), 0, 1) * near
    print('  fingers', found); z += nails * 0.0036
    # the sleeves: tubes
    slv = np.zeros((H, W), bool); sx = np.zeros((H, W), np.float32); tube = np.full((H, W), 0.050, np.float32); wall = yy >= cuff - 1
    lb, n = nd.label(nd.binary_opening(mask & (yy >= cuff), iterations=3))
    for i in range(1, n + 1):
        b = lb == i
        if b.sum() < 4000: continue
        ys = np.where(b.any(1))[0]; x0 = np.full(H, np.nan); x1 = np.full(H, np.nan)
        for y in ys: v = np.where(b[y])[0]; x0[y], x1[y] = v[0] - 2, v[-1] + 3
        g = np.arange(H); fit = lambda v: np.polyval(np.polyfit(ys[12:-12], v[ys[12:-12]], 2), g); a0, a1 = fit(x0), fit(x1); u = np.clip((xx - a0[:, None]) / (a1 - a0)[:, None] * 2 - 1, -1, 1)
        near = wall & (np.abs(xx - (a0 + a1)[:, None] / 2) < (a1 - a0)[:, None] * 0.60); slv |= near; sx = np.where(near, -0.056 * u * 0.985 / np.sqrt(1 - u ** 2 * 0.985 + 0.02) * 2 / (a1 - a0)[:, None] * SIDE, sx); tube = np.where(near, 0.052 + 0.056 * np.sqrt(np.clip(1 - u ** 2 * 0.985, 0, 1)), tube)
    lip = np.exp(-((yy - cuff - 3) / 5) ** 2)
    # which way it faces
    fib = nd.gaussian_filter(np.random.default_rng(5).normal(size=(H, W)), 1.4); fy, fx = np.gradient((nd.gaussian_filter(z, 0.9) + fib * 0.0001 / fib.std()) * SIDE); gx = np.where(slv, sx, gx) + fx; gy = np.where(slv, 0.30 * lip, gy) + fy
    nn = np.stack([-gx, gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    # colours
    k = (nd.gaussian_filter((~red & (yy < cuff + 4)).astype(np.float32), 0.7))[..., None]; hand = SKIN * (1 - 0.018 * np.clip(nd.gaussian_filter(np.random.default_rng(8).normal(size=(H, W)), 22) * 40, -1, 1))[..., None]; hand = hand * (1 - nails[..., None]) + NAIL * nails[..., None]
    ring = np.clip(nd.gaussian_filter(nails, 2.2) - nails, 0, 1)[..., None]; hand = hand * (1 - ring * 0.20); red_l = nd.gaussian_filter(art, (14, 14, 0)); flat = np.where(slv[..., None], art + (np.median(art[red], 0) - red_l) * 0.85, art); ix = nd.distance_transform_edt(~(slv & nd.binary_erosion(mask, iterations=9)), return_distances=False, return_indices=True); fl = flat[ix[0], ix[1]]; k9 = np.clip(9 - far, 0, 9)[..., None] / 9; fl = fl * (1 - k9) + nd.gaussian_filter(fl, (5, 5, 0)) * k9
    col = np.where((yy < cuff)[..., None], hand, fl); col = np.clip(col, 0, 1)
    Image.fromarray((col * 255 + 0.5).astype(np.uint8)).save(f'{base}/{name}.webp', quality=88, method=6); Image.fromarray(((nn * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)).resize((W * 5 // 8, H * 5 // 8), Image.LANCZOS).save(f'{base}/{name}_n.webp', quality=92, method=6)
    zs = nd.gaussian_filter(tube, 6); hz = lambda x, y: nd.map_coordinates(zs, [np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)], order=1)
    out = build(rings, hz, W, H, None, soft=False); j.update(pack(*out[:3], W, H)); j['soft'] = 1; json.dump(j, open(f'{base}/{name}.json', 'w'), separators=(',', ':')); print('  ', j['n'], 'points', len(out[1]), 'triangles')
    if look:
        s = np.clip((nn * np.array([-0.55, 0.62, 0.56])).sum(-1), 0, 1)[..., None]; pic = np.clip(col ** 2.2 * (0.32 + 0.85 * s), 0, 1) ** (1 / 2.2); pic = np.where(mask[..., None], pic, 0.45); Image.fromarray((np.concatenate([pic, nn * 0.5 + 0.5], 1) * 255).astype(np.uint8)).save(look.replace('.png', f'-{name}.png'))


if __name__ == '__main__':
    a = sys.argv[1:]; look = None
    if '--look' in a: i = a.index('--look'); look = a[i + 1]; del a[i:i + 2]
    for n in a[1:]: work(a[0], n, look)
