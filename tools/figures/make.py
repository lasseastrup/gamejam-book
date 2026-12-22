"""Turn a picture of a paper figure into a piece of real layered paper.

    python make.py OUT picture.png [picture.png ...]      (the file's name is the figure's id)

For every picture: cut it out (its own transparency, or a cut-out model when the
background is plain), guess how far each part stands out, take the baked shadows
down so the game can light it, and write
    OUT/<id>.webp     its colours
    OUT/<id>_n.webp   which way the paper faces at every point
    OUT/<id>.json     the shape: a relief with a cut edge and an even, round rim
                      (relief.py finishes it), 2000 to 3500 points
A picture that is hard to cut out can bring its own scissors: <picture>.a.png is what to keep of it (white), and
<picture>.keep.png where a colour is grey on purpose (hair, a moustache) and must not be lifted to white. With an .a.png
the frame of the picture stays the frame of the figure.

Models (not in the repo): Depth-Anything-V2-Small (Apache 2.0) and BiRefNet lite
as ONNX (MIT). MODELS says where they are.
"""
import base64, json, os, sys, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from skimage import measure

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief

MODELS = os.environ.get('MODELS', 'models')
SIDE = relief.SIDE = int(os.environ.get('SIDE', 1024))
_depth = _cut = None


def cutout(im):
    global _cut
    import onnxruntime as ort
    if _cut is None:
        so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('THREADS', 2)); _cut = ort.InferenceSession(f'{MODELS}/biref-onnx/model.onnx', so)
    x = np.asarray(im.convert('RGB').resize((1024, 1024), Image.BILINEAR), np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    y = _cut.run(None, {_cut.get_inputs()[0].name: x})[-1].squeeze()
    y = 1 / (1 + np.exp(-y)) if y.min() < 0 or y.max() > 1.001 else y
    return np.asarray(Image.fromarray((y * 255).astype(np.uint8)).resize(im.size, Image.BILINEAR), np.float32) / 255


def depth(rgb):
    global _depth
    import torch
    from transformers import AutoImageProcessor, AutoModelForDepthEstimation
    if _depth is None:
        torch.set_num_threads(int(os.environ.get('THREADS', 2)))
        _depth = AutoImageProcessor.from_pretrained(f'{MODELS}/depth'), AutoModelForDepthEstimation.from_pretrained(f'{MODELS}/depth')
    p, m = _depth; h, w = rgb.shape[:2]; k = 700 / max(h, w); size = {'height': max(14, round(h * k / 14)) * 14, 'width': max(14, round(w * k / 14)) * 14}
    with torch.no_grad():
        d = m(**p(images=Image.fromarray(rgb), return_tensors='pt', size=size, keep_aspect_ratio=False)).predicted_depth[0]
        d = torch.nn.functional.interpolate(d[None, None], size=(h, w), mode='bicubic')[0, 0].numpy()
    return d


def bleed(rgb, mask):                       # carry the colours out past the edge
    i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]]


def guided(p, g, r, e):                     # smooth p but keep to the edges of g
    b = lambda x: nd.uniform_filter(x, r * 2 + 1, mode='nearest')
    mg, mp = b(g), b(p); a = (b(g * p) - mg * mp) / (b(g * g) - mg * mg + e); return b(a) * g + b(mp - a * mg)


def simplify(c, eps):                       # Ramer-Douglas-Peucker on a closed line
    def rec(a, b):
        if b - a < 2: return []
        p, q = c[a], c[b]; d = q - p; n = np.hypot(*d) + 1e-9; s = np.abs(d[0] * (c[a + 1:b, 1] - p[1]) - d[1] * (c[a + 1:b, 0] - p[0])) / n; i = int(s.argmax())
        return [] if s[i] < eps else rec(a, a + 1 + i) + [a + 1 + i] + rec(a + 1 + i, b)
    far = int(np.hypot(*(c - c[0]).T).argmax()); return c[[0] + rec(0, far) + [far] + rec(far, len(c) - 1)]


def make(path, out):
    name = os.path.splitext(os.path.basename(path))[0]; im = Image.open(path)
    has = im.mode in ('RGBA', 'LA') and np.asarray(im.convert('RGBA'))[..., 3].min() < 200
    side = lambda e: (lambda f: np.asarray(Image.open(f).convert('L').resize(im.size), np.float32) / 255 if os.path.exists(f) else None)(os.path.splitext(path)[0] + e); mine, keep_ = side('.a.png'), side('.keep.png')
    rgba = im.convert('RGBA'); a = np.asarray(rgba)[..., 3].astype(np.float32) / 255 if has else mine if mine is not None else cutout(im)
    # drop crumbs, close pinholes
    m = a > 0.5; lab, n = nd.label(m); s = nd.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i in range(n) if s[i] > s.max() * 0.004]); hl, hn = nd.label(~keep); hs = nd.sum(~keep, hl, range(1, hn + 1))
    fill = np.isin(hl, [i + 1 for i in range(hn) if hs[i] < keep.sum() * 0.0004]); a = np.where(keep, a, 0); a = np.where(fill, 1, a)
    ys, xs = np.where(a > 0.5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    edge = {'bottom': bool((a[-3:] > 0.5).any()), 'left': bool((a[:, :3] > 0.5).any()), 'right': bool((a[:, -3:] > 0.5).any())}
    pad = 6; box = (x0 - pad, y0 - pad, x1 + pad, y1 + pad) if mine is None else (0, 0, im.width, im.height); k = (SIDE) / max(box[2] - box[0], box[3] - box[1]); size = (round((box[2] - box[0]) * k), round((box[3] - box[1]) * k))
    grey = Image.new('RGBA', im.size, (142, 146, 150, 255))
    if has: grey.alpha_composite(rgba); flat = grey.convert('RGB')
    else: flat = im.convert('RGB')
    rgb = np.asarray(flat.crop(box).resize(size, Image.LANCZOS)); own = np.asarray(im.convert('RGB').crop(box).resize(size, Image.LANCZOS))
    al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).crop(box).resize(size, Image.LANCZOS), np.float32) / 255; al = nd.gaussian_filter(al, 0.8)
    H, W = al.shape; solid = al > 0.5; inner = nd.binary_erosion(solid, iterations=max(2, SIDE // 400))
    # how far things stand out
    d = depth(rgb); d = bleed(d[..., None], inner)[..., 0]; lo, hi = np.percentile(d[solid], [2, 98]); d = np.clip((d - lo) / (hi - lo + 1e-6), -0.1, 1.15)
    lum = rgb.astype(np.float32).mean(2) / 255; lum = bleed(lum[..., None], inner)[..., 0]
    d = guided(d, lum, max(3, SIDE // 170), 0.0006); big = nd.gaussian_filter(d, SIDE / 26); d = big * 0.55 + (d - big) * 1.0 + 0.2
    dist = nd.distance_transform_edt(solid) / SIDE; rim = np.clip(dist / 0.022, 0, 1); rim = np.sqrt(1 - (1 - rim) ** 2)         # edges roll down, as pressed paper does
    z = d * (0.35 + 0.65 * rim) * 0.105 + rim * 0.018
    fine = lum - nd.gaussian_filter(lum, 2.2); zf = nd.gaussian_filter(z, 1.1) + np.clip(fine, -0.05, 0.05) * 0.004
    gy, gx = np.gradient(zf * SIDE); nz = np.ones_like(gx); nn = np.stack([-gx, gy, nz], -1); nn[..., :2] = np.clip(nn[..., :2], -1.6, 1.6); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    # colours: lift the shadows that were photographed in
    col = bleed(own.astype(np.float32) / 255, inner) ** 2.2; L = col.mean(2); shade = nd.gaussian_filter(L, SIDE / 50) ; up = np.clip((np.percentile(L[solid], 90) + 0.02) / (L + 0.10), 1, 1.0 + 0.55); sat = (col.max(2) - col.min(2)) / (col.max(2) + 1e-4)
    white = np.clip(1 - sat * 3.2, 0, 1) * np.clip((L - 0.12) / 0.25, 0, 1); gain = 1 + (np.clip(0.86 / (L + 0.02), 1, 1.75) - 1) * white * 0.72; void = (up, shade)
    if keep_ is not None: gain = 1 + (gain - 1) * (1 - np.asarray(Image.fromarray((keep_ * 255).astype(np.uint8)).crop(box).resize(size, Image.BILINEAR), np.float32) / 255)
    col = np.clip(col * gain[..., None], 0, 0.93); col = col ** (1 / 2.2)
    os.makedirs(out, exist_ok=True)
    Image.fromarray((col * 255 + 0.5).astype(np.uint8)).save(f'{out}/{name}.webp', quality=84, method=6)
    Image.fromarray(((nn * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)).resize((max(1, W * 5 // 8), max(1, H * 5 // 8)), Image.LANCZOS).save(f'{out}/{name}_n.webp', quality=88, method=6)
    # the shape
    P = np.pad(al, 1); rings = []
    for c in measure.find_contours(P, 0.5):
        c = c[:, ::-1] - 1
        if len(c) < 24 or np.hypot(*(c[0] - c[-1])) > 1: continue
        area = 0.5 * np.sum(c[:-1, 0] * c[1:, 1] - c[1:, 0] * c[:-1, 1])
        if abs(area) < 60: continue
        c = simplify(c, SIDE / 1500); q = []
        for u, v in zip(c[:-1], c[1:]):
            n = max(1, int(np.ceil(np.hypot(*(v - u)) / (SIDE / 60)))); q += [u + (v - u) * t / n for t in range(n)]
        if len(q) > 5: rings.append(np.array(q))
    edgepts = np.concatenate(rings); step = SIDE / 44; rng = np.random.default_rng(3)
    gx0, gy0 = np.meshgrid(np.arange(step / 2, W, step), np.arange(step / 2, H, step)); pts = np.stack([gx0.ravel(), gy0.ravel()], 1) + rng.uniform(-step * 0.2, step * 0.2, (gx0.size, 2))
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z * SIDE, 1.5))); cy, cx = np.where((sl > np.percentile(sl[solid], 88)) & solid); pick = rng.permutation(len(cx))[:6000]; extra, grid = [], set()
    for i in pick:
        kx, ky = int(cx[i] // (step * 0.42)), int(cy[i] // (step * 0.42))
        if (kx, ky) not in grid: grid.add((kx, ky)); extra.append((cx[i], cy[i]))
    pts = np.concatenate([pts, np.array(extra[:900], float).reshape(-1, 2)]); ix, iy = np.clip(pts[:, 0].astype(int), 0, W - 1), np.clip(pts[:, 1].astype(int), 0, H - 1); dd = nd.distance_transform_edt(solid)
    pts = pts[dd[iy, ix] > step * 0.32]; allp = np.concatenate([edgepts, pts]); tri = Delaunay(allp).simplices; cen = allp[tri].mean(1); inside = nd.map_coordinates(al, [cen[:, 1], cen[:, 0]], order=1) > 0.5
    pa, pb, pc = allp[tri[:, 0]], allp[tri[:, 1]], allp[tri[:, 2]]; ar = (pb[:, 0] - pa[:, 0]) * (pc[:, 1] - pa[:, 1]) - (pb[:, 1] - pa[:, 1]) * (pc[:, 0] - pa[:, 0]); tri = tri[inside & (np.abs(ar) > 0.5)]; ar = ar[inside & (np.abs(ar) > 0.5)]; tri[ar > 0] = tri[ar > 0][:, ::-1]
    zs = bleed(z[..., None], inner)[..., 0]; zs = nd.grey_closing(zs, size=SIDE // 14); zs = nd.gaussian_filter(zs, SIDE / 90)      # the sheet itself bends softly; the fine steps are in the _n picture
    zz = nd.map_coordinates(zs, [np.clip(allp[:, 1], 0, H - 1), np.clip(allp[:, 0], 0, W - 1)], order=1); zz[:len(edgepts)] = 0.004
    q = np.stack([allp[:, 0] / W, 1 - allp[:, 1] / H, np.clip(zz / 0.2, 0, 1)], 1); o, rl = 0, []
    for r in rings: rl.append([o, len(r)]); o += len(r)
    b = lambda x: base64.b64encode(x.tobytes()).decode()
    where = [round(float(v), 4) for v in (box[0] / im.width, box[1] / im.height, box[2] / im.width, box[3] / im.height)]      # so that pictures made alike can be laid over each other
    json.dump({'w': round(W / H, 5), 'box': where, 'cut': edge, 'n': len(allp), 'rings': rl, 'p': b((q * 65535 + 0.5).astype('<u2')), 't': b(tri.astype('<u2'))}, open(f'{out}/{name}.json', 'w'), separators=(',', ':'))
    relief.redo(f'{out}/{name}.json'); relief.calm(f'{out}/{name}.json')
    print(name, f'{W}x{H}', [os.path.getsize(f'{out}/{name}{e}') // 1024 for e in ('.webp', '_n.webp', '.json')], 'KB', flush=True)
    if os.environ.get('DEBUG'): Image.fromarray((np.clip(z / 0.13, 0, 1) * al * 255).astype(np.uint8)).save(f'{out}/{name}_z.png')


if __name__ == '__main__':
    for p in sys.argv[2:]: make(p, sys.argv[1])
