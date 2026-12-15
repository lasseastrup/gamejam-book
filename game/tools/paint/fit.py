"""Fit painted pictures to the drawings they replace, and write the manifest.

    python3 tools/paint/fit.py [name ...]

For every painting in tools/paint/raw/<name>.png (a job from jobs.py, painted
over its request picture), this lines the painting up with its guide and
writes assets/art/<guide>.webp, the same size and shape as the guide, so the
painted card lands exactly where the drawn one stood. Then it rewrites
assets/art/manifest.json.

Where the guide sat in the painting comes from raw/<name>.json (paint.py
writes it); a painting made elsewhere, such as in a chat app from the request
sheets, has none, and then it is the request picture's own layout, scaled to
the painting's size.

Three ways to line up:
  - cut-outs (people, props): the painting's outline is scaled and moved onto
    the guide's (same area, same bottom, same middle), and anything well
    outside the guide's outline is trimmed away.
  - scenery: the painted panel is found on its plain background and stretched
    onto the guide's outline, which it then keeps exactly.
  - grounds: one painting holds both pages; each half is cut out where its
    guide sat.

A cut-out with no transparency (saved on white, or on a painted checkerboard)
has its background taken out first: the colours round its edge, wherever they
join the edge.

A card is used only once all its states are painted, so a card never flips
between painted and drawn looks; the run lists cards that are part done.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jobs import load_jobs, load_harvest, canvas_for, card_members, GUIDES  # noqa: E402

HERE = Path(__file__).resolve().parent
GAME = HERE.parent.parent
OUT = GAME / 'assets' / 'art'
RAW = HERE / 'raw'


def alpha_bbox(a, thresh=24):
    ys, xs = np.nonzero(a > thresh)
    if not len(xs):
        return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def shift_or(m):
    n = m.copy()
    n[1:, :] |= m[:-1, :]; n[:-1, :] |= m[1:, :]
    n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
    return n


def grow(mask, r):
    """Square dilation of a 0..255 mask by r pixels, done at a quarter size."""
    if r <= 0:
        return mask
    h, w = mask.shape
    small = np.asarray(Image.fromarray(mask).resize((max(1, w // 4), max(1, h // 4)), Image.BILINEAR)).astype(np.uint8)
    m = small.copy()
    for _ in range(max(1, r // 4)):
        n = m.copy()
        n[1:, :] = np.maximum(n[1:, :], m[:-1, :]); n[:-1, :] = np.maximum(n[:-1, :], m[1:, :])
        n[:, 1:] = np.maximum(n[:, 1:], m[:, :-1]); n[:, :-1] = np.maximum(n[:, :-1], m[:, 1:])
        m = n
    return np.asarray(Image.fromarray(m).resize((w, h), Image.BILINEAR))


def edge_colours(rgb):
    """The one or two colours round the picture's edge (two: a checkerboard)."""
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(np.int16)
    q = border // 24
    keys, inv, counts = np.unique(q, axis=0, return_inverse=True, return_counts=True)
    cols = [np.median(border[inv.ravel() == i], axis=0) for i in np.argsort(-counts)[:3]
            if counts[i] >= 0.1 * len(border)]
    return cols or [np.median(border, axis=0)]


def joined_to_edge(like):
    """The part of a boolean mask that joins the picture's edge, 4-connected."""
    reach = np.zeros_like(like)
    reach[0], reach[-1], reach[:, 0], reach[:, -1] = like[0], like[-1], like[:, 0], like[:, -1]
    while True:
        nxt = shift_or(reach) & like
        if (nxt == reach).all():
            return reach
        reach = nxt


def take_out_background(im, tol=54):
    rgb = np.asarray(im.convert('RGB')).astype(np.int16)
    h, w = rgb.shape[:2]
    like = np.zeros((h, w), bool)
    for c in edge_colours(rgb):
        like |= np.abs(rgb - c).sum(axis=2) < tol
    # find what joins the edge at half size, then sharpen it at full size
    small = np.asarray(Image.fromarray(like.astype(np.uint8) * 255).resize((w // 2, h // 2), Image.BOX)) > 127
    reach = Image.fromarray(joined_to_edge(small).astype(np.uint8) * 255).resize((w, h), Image.BILINEAR)
    near = np.asarray(reach.filter(ImageFilter.MaxFilter(5))) > 0
    gone = like & near
    a = np.where(gone, 0, 255).astype(np.uint8)
    a = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(1.0)))
    out = im.convert('RGBA')
    out.putalpha(Image.fromarray(a))
    return out


def load_painting(path, cutout=True):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)[:, :, 3]
    if cutout and (a < 250).mean() < 0.01:          # a cut-out with no real transparency
        im = take_out_background(im)
    return im


def fit_cutout(paint, guide):
    """Scale and move the painting's outline onto the guide's."""
    ga = np.asarray(guide)[:, :, 3]
    gb = alpha_bbox(ga)
    pb = alpha_bbox(np.asarray(paint)[:, :, 3])
    if not gb or not pb:
        return None
    gw, gh = gb[2] - gb[0], gb[3] - gb[1]
    pw, ph = pb[2] - pb[0], pb[3] - pb[1]
    s = ((gw * gh) / (pw * ph)) ** 0.5
    crop = paint.crop(pb).resize((max(1, round(pw * s)), max(1, round(ph * s))), Image.LANCZOS)
    out = Image.new('RGBA', guide.size, (0, 0, 0, 0))
    out.paste(crop, (round((gb[0] + gb[2]) / 2 - crop.width / 2), round(gb[3] - crop.height)))
    # trim strays: anything well outside the guide's outline
    keep = grow(ga, round(0.035 * max(guide.size)))
    arr = np.asarray(out).copy()
    arr[:, :, 3] = (arr[:, :, 3].astype(np.uint16) * keep // 255).astype(np.uint8)
    return Image.fromarray(arr)


def panel_box(paint, guide, box):
    """Where the painted panel really is, as a crop box for the whole guide;
    None if it can't be told apart from its background, or strays too far."""
    gb = alpha_bbox(np.asarray(guide)[:, :, 3])
    if not gb:
        return None
    rgb = np.asarray(paint.convert('RGB')).astype(np.int16)
    h, w = rgb.shape[:2]
    bg = np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), axis=0)
    mask = (np.abs(rgb - bg).sum(axis=2) > 45).astype(np.uint8) * 255
    small = np.asarray(Image.fromarray(mask).resize((max(1, w // 4), max(1, h // 4)), Image.BOX)) > 160
    ys, xs = np.nonzero(small)
    if len(xs) < 50:
        return None
    f = [xs.min() * 4, ys.min() * 4, (xs.max() + 1) * 4, (ys.max() + 1) * 4]
    GW, GH = guide.size
    kx, ky = (box[2] - box[0]) / GW, (box[3] - box[1]) / GH
    want = [box[0] + gb[0] * kx, box[1] + gb[1] * ky, box[0] + gb[2] * kx, box[1] + gb[3] * ky]
    ww, wh = want[2] - want[0], want[3] - want[1]
    if any(abs(a - b) > 0.15 * s for a, b, s in zip(f, want, (ww, wh, ww, wh))):
        return None
    kx, ky = (f[2] - f[0]) / (gb[2] - gb[0]), (f[3] - f[1]) / (gb[3] - gb[1])
    return (f[0] - gb[0] * kx, f[1] - gb[1] * ky, f[0] + (GW - gb[0]) * kx, f[1] + (GH - gb[1]) * ky)


def fit_frame(paint, guide, rect, size, align=False):
    """Crop the painting back to where the guide sat; keep the guide's outline."""
    x, y, w, h = rect
    sx, sy = paint.width / size[0], paint.height / size[1]
    box = (x * sx, y * sy, (x + w) * sx, (y + h) * sy)
    if align:
        box = panel_box(paint, guide, box) or box
    crop = paint.crop(tuple(round(v) for v in box)).resize(guide.size, Image.LANCZOS)
    g = np.asarray(guide).astype(np.float32)
    p = np.asarray(crop.convert('RGBA')).astype(np.float32)
    pa = p[:, :, 3:4] / 255
    rgb = p[:, :, :3] * pa + g[:, :, :3] * (1 - pa)      # fill any gap with the guide
    return Image.fromarray(np.dstack([rgb, g[:, :, 3]]).clip(0, 255).astype(np.uint8))


def fit_job(job):
    src = RAW / f'{job.name}.png'
    meta = RAW / f'{job.name}.json'
    info = json.loads(meta.read_text()) if meta.exists() else {}
    rects, size = info.get('rects'), info.get('size')
    if not rects:                       # painted from the request sheets
        _, rects, size = canvas_for(job)
    paint = load_painting(src, cutout=job.kind == 'cutout')
    done = []
    for member, rect in list(zip(job.members, rects)) + [(a, rects[0]) for a in job.aliases]:
        guide = Image.open(GUIDES / f'{member}.png').convert('RGBA')
        if job.kind == 'cutout':
            fitted = fit_cutout(paint, guide)
        else:
            fitted = fit_frame(paint, guide, rect, size, align=job.kind == 'scenery')
        if fitted is None:
            print('could not fit (empty picture?):', job.name)
            continue
        if job.kind == 'ground':
            fitted = fitted.convert('RGB')
        fitted.save(OUT / f'{member}.webp', 'WEBP', quality=86, method=6)
        done.append(member)
    return done


def write_manifest(jobs):
    """List a card's paintings only once every state of it is painted."""
    entries = load_harvest()
    manifest = {'arts': {}, 'grounds': {}}
    part = []
    for card, members in sorted(card_members(jobs).items()):
        have = [m for m in members if (OUT / f'{m}.webp').exists()]
        if have and len(have) < len(members):
            part.append(f'{card} ({len(have)}/{len(members)})')
        elif have:
            for m in members:
                manifest[entries[m]['table']][entries[m]['key']] = {'file': f'{m}.webp'}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
    print(f"manifest: {len(manifest['arts'])} drawings, {len(manifest['grounds'])} grounds")
    if part:
        print('waiting for the rest of their states, so still drawn:', ', '.join(part))


def main(names):
    jobs = load_jobs()
    by_name = {j.name: j for j in jobs}
    OUT.mkdir(parents=True, exist_ok=True)
    todo = names or sorted(p.stem for p in RAW.glob('*.png'))
    for name in todo:
        if name not in by_name:
            print('not a job (see jobs.py):', name)
        elif not (RAW / f'{name}.png').exists():
            print('no painting yet:', name)
        else:
            print('fitted', name, '->', ', '.join(fit_job(by_name[name])))
    write_manifest(jobs)


if __name__ == '__main__':
    main(sys.argv[1:])
