"""Sew the white duvet under the old couple's arms from everybody's clothes, like the rest of their bed.

    python tools/figures/patchwork.py ORIGINALS game/assets/figures

ORIGINALS holds old-two.webp, old-two_n.webp and the packet with the large ones (big5.json) as make.py and big.py left
them; the ones with the white duvet are in the repository at commit d839300. What
lies between the arms and the hands is given by its outline here (in the pixels of the small picture); every patch keeps
the light and shade of the paper it is painted on, and its slopes get the puff of a stuffed patch.
"""
import base64, glob, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

W0, H0 = 1024, 857
CLOTH = dict(dad=0x5f9a63, mum=0xe79ba2, you=0xcf4438, person=0xf1c13d, kid=0xee8238, gk=0x7fb4e2, linen=0xfbf4e8)
# the outline: a little too wide where a sleeve ends it (the sleeve's colour is the edge there), exact where a white hand does.
# from: where the seams run together. at: which way each seam runs, in degrees. cloth: whose, and 0 plain, 1 dots, 2 stripes
HALVES = [
    dict(up=[(128, 636), (160, 624), (200, 608), (240, 599), (265, 597), (290, 599), (340, 609), (380, 629), (408, 652), (384, 674), (362, 692.5), (340, 691), (318, 689.5), (296, 688), (281, 685), (276, 684), (262, 681), (236, 672), (200, 657), (160, 646)],
         down=[(250, 752), (262, 762), (275, 773.5), (290, 784.5), (312, 795), (340, 806), (360, 818), (376, 826), (392, 828), (404, 827), (412, 815), (419, 806), (418, 800), (425, 797), (445, 780), (480, 752), (512, 730), (512, 857), (60, 857), (60, 750), (150, 768), (210, 776), (246, 784)],
         frm=(318, 772), at=[180, 121, 97, 74, 0, -62, -118], cloth=[('gk', 1), ('linen', 2), ('person', 0), ('dad', 1), ('linen', 2), ('mum', 0), ('gk', 1)]),
    dict(up=[(598, 652), (620, 632), (640, 618), (660, 609), (680, 602), (700, 598), (740, 595), (790, 601), (840, 612), (880, 631), (899, 640), (880, 647), (840, 662), (800, 678), (765, 690), (747, 696), (744, 706), (725, 704.5), (710, 702.5), (695, 702), (680, 703), (656, 694), (636, 680), (616, 665)],
         down=[(780, 764), (774, 772), (760, 783), (740, 796), (720, 806), (700, 815), (680, 826), (650, 844), (590, 844), (578, 812), (578, 800), (586, 786), (560, 772), (530, 757), (504, 736), (504, 857), (960, 857), (960, 745), (900, 768), (860, 780), (820, 790), (787, 800), (779, 780)],
         frm=(700, 782), at=[180, 113, 88, 66, 0, -62, -118], cloth=[('mum', 1), ('linen', 2), ('you', 0), ('gk', 1), ('linen', 2), ('kid', 0), ('dad', 1)]),
]
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
rgb = lambda c: np.array([c >> 16, c >> 8 & 255, c & 255], np.float32) / 255


def curve(p, n=8):                          # through all its points, round
    p = np.array(p, float); out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.arange(n) / n: out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


def sew(own, slopes):
    H, W = own.shape[:2]; k = W / W0; h, w = slopes.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); x, y = (x + 0.5) / k, (y + 0.5) * H0 / H; rng = np.random.default_rng(13)
    lum = own.mean(2); sat = (own.max(2) - own.min(2)) / (own.max(2) + 1e-4); white = smooth((0.30 - sat) / 0.16) * smooth((lum - 0.38) / 0.25); new = own.copy(); puff = np.zeros((H, W), np.float32); cover = np.zeros((H, W), np.float32)
    fine = nd.gaussian_filter(rng.normal(size=(H, W)).astype(np.float32), 0.8 * k) * 1.6 * k + nd.gaussian_filter(rng.normal(size=(H, W)).astype(np.float32), 3.0 * k) * 5 * k
    for q in HALVES:
        im = Image.new('L', (W * 3, H * 3), 0); d = ImageDraw.Draw(im)
        for part in ('up', 'down'): d.polygon([(px * k * 3, py * H / H0 * 3) for px, py in (curve(q[part]) if part == 'up' else q[part])], fill=255)
        inside = nd.gaussian_filter(np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255, 0.6); m = inside * white; far = nd.distance_transform_edt(m > 0.5).astype(np.float32) / k
        cx, cy = q['frm']; dx, dy = x - cx, cy - y; ang = np.degrees(np.arctan2(dy, dx)); r = np.hypot(dx, dy); col = np.zeros((H, W, 3), np.float32); at = q['at'] + [q['at'][0] - 360]; near = np.full((H, W), 1e3, np.float32); seam = np.zeros((H, W), np.float32)
        ang = np.where(ang > at[0], ang - 360, ang)
        for i, (who, kind) in enumerate(q['cloth']):
            hi, lo = at[i], at[i + 1]; here = (ang <= hi) & (ang > lo); base, over = rgb(CLOTH[who]), rgb(0xe48a92 if who == 'linen' else 0xfbf4e8); c = np.broadcast_to(base, (H, W, 3)).copy(); mid = np.radians((hi + lo) / 2); u = dx * np.cos(mid) + dy * np.sin(mid); v = -dx * np.sin(mid) + dy * np.cos(mid); on = np.zeros((H, W), np.float32)
            if kind == 1: g = 25; a, b = u / g, v / g + 0.5 * (np.floor(u / g) % 2); on = smooth((6.0 - np.hypot(a - np.floor(a) - 0.5, b - np.floor(b) - 0.5) * g) / 1.2 + 0.5)
            if kind == 2: g = 17; on = smooth((3.6 - np.abs(v - np.round(v / g) * g)) / 1.2 + 0.5)
            c = c * (1 - on[..., None]) + over * on[..., None]; col[here] = c[here]
            for a in (hi, lo): t = np.radians(a); along = dx * np.cos(t) + dy * np.sin(t); off = np.where(along > 0, np.abs(-dx * np.sin(t) + dy * np.cos(t)), 1e3); near = np.minimum(near, off)
        for a in at[:-1]:                    # the thread along every seam
            t = np.radians(a); along = dx * np.cos(t) + dy * np.sin(t); off = np.abs(-dx * np.sin(t) + dy * np.cos(t)); dash = (along % 17) - 5.5; seam = np.maximum(seam, smooth((1.9 - np.maximum(off, np.abs(dash) - 3.6)) / 0.8) * (along > 0))
        d = np.minimum(near, far); hill = 1 - (1 - np.clip(d / 26, 0, 1)) ** 2.4; shade = np.clip(lum / 0.93, 0, 1.04) ** 1.15 * (0.80 + 0.22 * hill) * (1 + 0.035 * fine); c = col * (shade)[..., None]; c = c * (1 - seam[..., None]) + rgb(0xc93a30) * np.clip(lum / 0.93, 0, 1)[..., None] * seam[..., None]
        new = new * (1 - m[..., None]) + np.clip(c, 0, 1) * m[..., None]; puff += m * hill * 7.0; cover = np.maximum(cover, m)
    g = nd.gaussian_filter(puff, 1.2 * k); gy, gx = np.gradient(g, H0 / H, W0 / W); f = lambda a: np.asarray(Image.fromarray((a * cover).astype(np.float32)).resize((w, h), Image.BOX)); n = slopes * 2 - 1; n[..., 0] -= f(gx) * 0.8; n[..., 1] += f(gy) * 0.8; n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
    return np.clip(new, 0, 1), n * 0.5 + 0.5


if __name__ == '__main__':
    src, fig = sys.argv[1:3]; read = lambda f: np.asarray(Image.open(f).convert('RGB'), np.float32) / 255; pic = lambda a: Image.fromarray((a * 255 + 0.5).clip(0, 255).astype(np.uint8))
    a, b = sew(read(f'{src}/old-two.webp'), read(f'{src}/old-two_n.webp')); pic(a).save(f'{fig}/old-two.webp', quality=88, method=6); pic(b).save(f'{fig}/old-two_n.webp', quality=88, method=6); print([os.path.getsize(f'{fig}/old-two{e}.webp') // 1024 for e in ('', '_n')], 'KB')
    for f in glob.glob(f'{src}/big*.json'):
        d = json.load(open(f))
        if 'old-two' not in d: continue
        a, b = sew(*[read(io.BytesIO(base64.b64decode(s))) for s in d['old-two']]); out = []
        for p, q in ((a, 82), (b, 85)): s = io.BytesIO(); pic(p).save(s, 'WEBP', quality=q, method=6); out.append(base64.b64encode(s.getvalue()).decode())
        d['old-two'] = out; t = f'{fig}/{os.path.basename(f)}'; json.dump(d, open(t, 'w'), separators=(',', ':')); print(t, os.path.getsize(t) // 1024, 'KB', a.shape)
