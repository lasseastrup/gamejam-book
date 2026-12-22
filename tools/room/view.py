#!/usr/bin/env python3
"""The room behind the book, large: game/assets/room/view.webp (only ultra loads it; everybody else has room.jpg).

    python3 view.py studio_country_hall_8k.hdr view.webp

The photo is "Studio Country Hall" from Poly Haven (CC0), its 8K .hdr. Kept is what the reader ever sees of it: 72 degrees to either side
of the way the book faces, 38 up and down. Below the picture lies a mask of the glass: what is behind it is another place, with a light of
its own (it gets a third of its brightness here, or it would be nothing but white). Colours are stored as (light / 16) ^ (1 / 3.2)."""
import sys, numpy as np
from PIL import Image, ImageFilter

W, H, GAP = 2048, 1080, 8
TURN, DP = np.radians(16.0), 11.9                       # the wall with the window isn't quite across; how far off it is (the same numbers as in view.js)


def read(path):
    raw = open(path, 'rb').read(); i = raw.index(b'\n\n') + 2; j = raw.index(b'\n', i); dims = raw[i:j].split(); h, w = int(dims[1]), int(dims[3]); p = j + 1; img = np.zeros((h, 4, w), np.uint8)
    for y in range(h):
        assert raw[p] == 2 and raw[p + 1] == 2; p += 4
        for c in range(4):
            x = 0; row = bytearray(w)
            while x < w:
                n = raw[p]
                if n > 128: n -= 128; row[x:x + n] = raw[p + 1:p + 2] * n; p += 2
                else: row[x:x + n] = raw[p + 1:p + 1 + n]; p += 1 + n
                x += n
            img[y, c] = np.frombuffer(row, np.uint8)
    return img.transpose(0, 2, 1)


def light(q): return q[..., :3].astype(np.float32) * np.where(q[..., 3:4] > 0, 2.0 ** (q[..., 3:4].astype(np.float32) - 136), 0)


def main(src, out):
    q = np.load(src, mmap_mode='r') if src.endswith('.npy') else read(src); h, w = q.shape[:2]
    az = np.radians(np.linspace(-72, 72, W * 2 + 1)[:-1] + 36 / W); el = np.radians(np.linspace(38, -38, H * 2 + 1)[:-1] - 19 / H)
    px = ((0.25 + az / (2 * np.pi)) * w).astype(int); py = ((0.5 - el / np.pi) * h).astype(int); f = light(np.array(q[py[0]:py[-1] + 1, px[0]:px[-1] + 1]))[np.ix_(py - py[0], px - px[0])]
    A, E = np.meshgrid(az, el); x = DP * np.tan(A - TURN); y = DP * np.tan(E) / np.cos(A - TURN); lum = f @ np.array([.25, .65, .1], np.float32)
    m = ((x > -3.98) & (x < -.38) & (y > -2.55) & (y < 2.47)) | ((x > -3.90) & (x < -.56) & (y > 2.88) & (y < 4.47))      # the two panes
    dog = (x > -1.42) & (x < -.20) & (y < -1.62); g = lum[(m & ~dog)]; print('outside, light:', np.percentile(g, [1, 5, 25, 50, 75, 95, 99]).round(2), '| dog', np.percentile(lum[m & dog], [5, 50, 95]).round(2), '| room', np.percentile(lum[~m], [5, 50, 95]).round(2))
    k = np.where(m, np.clip((lum - np.where(dog, 1.9, 0.75)) / np.where(dog, 0.8, 0.35), 0, 1), 0); k = Image.fromarray((k * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).resize((W, H), Image.BOX); k1 = np.asarray(k, np.float32) / 255
    f = f.reshape(H, 2, W, 2, 3).mean((1, 3)) * (1 - k1[..., None] * 2 / 3); e = (np.clip(f / 16, 0, 1) ** (1 / 3.2) * 255 + .5).astype(np.uint8)
    im = Image.new('RGB', (W, H + GAP + H // 2)); im.paste(Image.fromarray(e), (0, 0)); im.paste(k.resize((W // 2, H // 2), Image.BOX).convert('RGB'), (0, H + GAP)); im.save(out, quality=84, method=6); im.save(out.replace('.webp', '_look.png')) if '--look' in sys.argv else None; print(im.size)


main(sys.argv[1], sys.argv[2])
