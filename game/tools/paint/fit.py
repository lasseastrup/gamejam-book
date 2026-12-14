"""Fit painted pictures to the drawings they replace, and write the manifest.

    python3 tools/paint/fit.py [name ...]

For every painting in tools/paint/raw/<name>.png (a guide from harvest.json,
painted over), this lines the painting up with its guide and writes
assets/art/<name>.webp, the same size and shape as the guide, so the painted
card lands exactly where the drawn one stood. Then it rewrites
assets/art/manifest.json to list every fitted picture.

Two ways to line up:
  - cut-outs (people, props): the painting's outline is scaled and moved onto
    the guide's (same area, same bottom, same middle), and anything well
    outside the guide's outline is trimmed away.
  - scenery and grounds: the painting is the whole frame; it is cropped back
    to where the guide sat, and keeps the guide's exact outline.

A painting with no transparency (say, saved from a chat app on white) has
its background taken out first: the colour round its edge, flooded inwards.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
GAME = HERE.parent.parent
OUT = GAME / 'assets' / 'art'
RAW = HERE / 'raw'


def alpha_bbox(a, thresh=24):
    ys, xs = np.nonzero(a > thresh)
    if not len(xs):
        return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def grow(mask, r):
    """Square dilation of a 0..255 mask by r pixels, done at a quarter size."""
    if r <= 0:
        return mask
    h, w = mask.shape
    small = np.asarray(Image.fromarray(mask).resize((max(1, w // 4), max(1, h // 4)), Image.BILINEAR)).astype(np.uint8)
    k = max(1, r // 4)
    m = small.copy()
    for _ in range(k):
        n = m.copy()
        n[1:, :] = np.maximum(n[1:, :], m[:-1, :]); n[:-1, :] = np.maximum(n[:-1, :], m[1:, :])
        n[:, 1:] = np.maximum(n[:, 1:], m[:, :-1]); n[:, :-1] = np.maximum(n[:, :-1], m[:, 1:])
        m = n
    return np.asarray(Image.fromarray(m).resize((w, h), Image.BILINEAR))


def take_out_background(im, tol=28):
    """For a painting on a plain background: flood the edge colour away."""
    rgb = im.convert('RGB')
    w, h = rgb.size
    work = rgb.copy()
    key = (255, 0, 255)
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if work.getpixel((x, y)) != key:
            ImageDraw.floodfill(work, (x, y), key, thresh=tol)
    arr = np.asarray(work)
    gone = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    a = np.where(gone, 0, 255).astype(np.uint8)
    a = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(1.2)))
    out = rgb.convert('RGBA')
    out.putalpha(Image.fromarray(a))
    return out


def load_painting(path, cutout=True):
    im = Image.open(path)
    im = im.convert('RGBA')
    a = np.asarray(im)[:, :, 3]
    if cutout and (a < 250).mean() < 0.01:          # a cut-out with no real transparency
        im = take_out_background(im)
    return im


def fit_cutout(paint, guide):
    """Scale and move the painting's outline onto the guide's."""
    ga = np.asarray(guide)[:, :, 3]
    gb = alpha_bbox(ga)
    pa = np.asarray(paint)[:, :, 3]
    pb = alpha_bbox(pa)
    if not gb or not pb:
        return None
    gw, gh = gb[2] - gb[0], gb[3] - gb[1]
    pw, ph = pb[2] - pb[0], pb[3] - pb[1]
    s = ((gw * gh) / (pw * ph)) ** 0.5
    crop = paint.crop(pb).resize((max(1, round(pw * s)), max(1, round(ph * s))), Image.LANCZOS)
    out = Image.new('RGBA', guide.size, (0, 0, 0, 0))
    x = round((gb[0] + gb[2]) / 2 - crop.width / 2)
    y = round(gb[3] - crop.height)
    out.paste(crop, (x, y))               # onto clear: copies colour and alpha as they are
    # trim strays: anything well outside the guide's outline
    keep = grow(ga, round(0.035 * max(guide.size)))
    arr = np.asarray(out).copy()
    arr[:, :, 3] = (arr[:, :, 3].astype(np.uint16) * keep // 255).astype(np.uint8)
    return Image.fromarray(arr)


def fit_frame(paint, guide, rect):
    """The painting is the whole request frame; crop back to where the guide sat."""
    if rect:
        x, y, w, h = rect[:4]
        sx, sy = paint.width / rect[4], paint.height / rect[5]
        paint = paint.crop((round(x * sx), round(y * sy), round((x + w) * sx), round((y + h) * sy)))
    paint = paint.resize(guide.size, Image.LANCZOS)
    g = np.asarray(guide).astype(np.float32)
    p = np.asarray(paint.convert('RGBA')).astype(np.float32)
    pa = p[:, :, 3:4] / 255
    rgb = p[:, :, :3] * pa + g[:, :, :3] * (1 - pa)      # fill any gap with the guide
    out = np.dstack([rgb, g[:, :, 3]]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out)


def main(names):
    harvest = json.loads((HERE / 'harvest.json').read_text())
    by_name = {}
    for kind in ('arts', 'grounds'):
        for key, e in harvest[kind].items():
            by_name[e['name']] = (kind, key, e)
    OUT.mkdir(parents=True, exist_ok=True)
    todo = names or sorted(p.stem for p in RAW.glob('*.png'))
    for name in todo:
        if name not in by_name:
            print('not in harvest.json:', name)
            continue
        kind, key, e = by_name[name]
        src = RAW / f'{name}.png'
        if not src.exists():
            print('no painting yet:', name)
            continue
        guide = Image.open(HERE / 'guides' / f'{name}.png').convert('RGBA')
        meta = RAW / f'{name}.json'
        info = json.loads(meta.read_text()) if meta.exists() else {}
        frame = kind == 'grounds' or (e.get('scenery') and '-tuft-' not in name)
        paint = load_painting(src, cutout=not frame)
        if frame:
            r = info.get('rect')
            fitted = fit_frame(paint, guide, r + info['size'] if r else None)
        else:
            fitted = fit_cutout(paint, guide)
        if fitted is None:
            print('could not fit (empty picture?):', name)
            continue
        if kind == 'grounds':
            fitted = fitted.convert('RGB')
        fitted.save(OUT / f'{name}.webp', 'WEBP', quality=86, method=6)
        print('fitted', name, fitted.size)

    # the manifest lists every fitted picture that harvest.json knows
    manifest = {'arts': {}, 'grounds': {}}
    for name, (kind, key, e) in sorted(by_name.items()):
        if (OUT / f'{name}.webp').exists():
            manifest[kind][key] = {'file': f'{name}.webp'}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    print(f"manifest: {len(manifest['arts'])} drawings, {len(manifest['grounds'])} grounds")


if __name__ == '__main__':
    main(sys.argv[1:])
