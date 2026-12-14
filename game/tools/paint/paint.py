"""Paint over the guides with an image model (OpenAI gpt-image).

    python3 tools/paint/paint.py [pattern ...]       e.g.  p01-*  'p04-you-*'

For each guide in harvest.json whose name matches (all, if none given) and
has no painting yet in tools/paint/raw/, this sends the guide to the image
model's edit endpoint with a prompt (tools/paint/prompts.py), and saves the
result as raw/<name>.png, with raw/<name>.json saying where the guide sat in
the picture that was sent. Then run fit.py.

The second and later states of a card (p01-mum-2, …) are painted after the
first, with the first painting given as a reference, so a character keeps
the same face and clothes from one state to the next.

Settings (environment): OPENAI_API_KEY, PAINT_MODEL (gpt-image-2),
PAINT_QUALITY (medium), PAINT_JOBS (4).
"""
import base64, fnmatch, io, json, os, re, sys, time, uuid
import urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prompts import prompt_for, kind_of  # noqa: E402

HERE = Path(__file__).resolve().parent
RAW = HERE / 'raw'
MODEL = os.environ.get('PAINT_MODEL', 'gpt-image-2')
QUALITY = os.environ.get('PAINT_QUALITY', 'medium')
JOBS = int(os.environ.get('PAINT_JOBS', '4'))
URL = 'https://api.openai.com/v1/images/edits'
BG = (241, 234, 220)          # the warm paper colour guides are shown on
SIZES = [(1024, 1024), (1536, 1024), (1024, 1536)]
# left drawn unless asked for by name: they step through many near-identical
# states (the old fox book, 18; the city lighting up, 10)
SKIP = ['p11-book-*', 'p07-city-*']


def request_canvas(guide, kind):
    """The guide on a canvas of a size the model paints, and where it sits."""
    gw, gh = guide.size
    W, H = min(SIZES, key=lambda s: abs((s[0] / s[1]) / (gw / gh) - 1) + abs((s[1] / s[0]) / (gh / gw) - 1))
    margin = 0.0 if kind == 'ground' else 0.06
    s = min(W * (1 - 2 * margin) / gw, H * (1 - 2 * margin) / gh)
    w, h = round(gw * s), round(gh * s)
    x, y = (W - w) // 2, (H - h) // 2
    canvas = Image.new('RGBA', (W, H), BG + (255,))
    canvas.alpha_composite(guide.resize((w, h), Image.LANCZOS), (x, y))
    return canvas.convert('RGB'), [x, y, w, h], [W, H]


def png_bytes(im):
    b = io.BytesIO()
    im.save(b, 'PNG')
    return b.getvalue()


def multipart(fields, files):
    boundary = uuid.uuid4().hex
    out = io.BytesIO()
    for k, v in fields.items():
        out.write(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for k, (fname, data) in files:
        out.write(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\nContent-Type: image/png\r\n\r\n'.encode())
        out.write(data)
        out.write(b'\r\n')
    out.write(f'--{boundary}--\r\n'.encode())
    return out.getvalue(), f'multipart/form-data; boundary={boundary}'


def call(fields, images):
    files = [('image[]', (f'in{i}.png', png_bytes(im))) for i, im in enumerate(images)]
    body, ctype = multipart(fields, files)
    headers = {'Content-Type': ctype}
    if os.environ.get('OPENAI_API_KEY'):
        headers['Authorization'] = 'Bearer ' + os.environ['OPENAI_API_KEY']
    req = urllib.request.Request(URL, data=body, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        return json.loads(e.read() or b'{}') or {'error': {'message': str(e)}}


def paint_one(name, e, reference=None):
    kind = kind_of(name, e)
    guide = Image.open(HERE / 'guides' / f'{name}.png').convert('RGBA')
    canvas, rect, size = request_canvas(guide, kind)
    images = [canvas]
    if reference is not None:
        ref = Image.new('RGBA', reference.size, BG + (255,))
        ref.alpha_composite(reference.convert('RGBA'))
        images.append(ref.convert('RGB'))
    fields = {
        'model': MODEL, 'prompt': prompt_for(name, e, kind, reference is not None),
        'size': f'{size[0]}x{size[1]}', 'quality': QUALITY, 'n': '1', 'output_format': 'png',
        'background': 'transparent' if kind == 'cutout' else 'opaque', 'input_fidelity': 'high',
    }
    for attempt in range(4):
        res = call(fields, images)
        err = res.get('error')
        if not err:
            break
        msg = err.get('message', '')
        if 'input_fidelity' in msg and 'input_fidelity' in fields:
            fields.pop('input_fidelity'); continue
        if err.get('code') in ('rate_limit_exceeded',) or 'rate' in msg.lower():
            time.sleep(20 * (attempt + 1)); continue
        print(f'  {name}: {msg[:200]}', flush=True)
        return None
    else:
        return None
    data = base64.b64decode(res['data'][0]['b64_json'])
    RAW.mkdir(exist_ok=True)
    (RAW / f'{name}.png').write_bytes(data)
    (RAW / f'{name}.json').write_text(json.dumps({'rect': rect, 'size': size, 'kind': kind, 'model': MODEL, 'quality': QUALITY, 'usage': res.get('usage')}))
    print(f'  painted {name}', flush=True)
    return Image.open(io.BytesIO(data))


def main(patterns):
    harvest = json.loads((HERE / 'harvest.json').read_text())
    entries = {e['name']: e for kind in ('arts', 'grounds') for e in harvest[kind].values()}
    if patterns:
        names = sorted(n for n in entries if any(fnmatch.fnmatch(n, p) for p in patterns))
    else:   # everything but the cards that animate through many small steps
        names = sorted(n for n in entries if not any(fnmatch.fnmatch(n, p) for p in SKIP))
    # group the states of one card, so the first is painted before the rest
    groups = {}
    for n in names:
        groups.setdefault(re.sub(r'-\d+$', '', n), []).append(n)
    for g in groups.values():
        g.sort(key=lambda n: int(re.search(r'-(\d+)$', n).group(1)) if re.search(r'-(\d+)$', n) else 0)

    def run(group):
        first = group[0]
        ref = None
        for n in group:
            if (RAW / f'{n}.png').exists():
                if n == first:
                    ref = Image.open(RAW / f'{n}.png')
                continue
            img = paint_one(n, entries[n], reference=ref if n != first else None)
            if n == first:
                ref = img
    todo = [g for g in groups.values() if any(not (RAW / f'{n}.png').exists() for n in g)]
    print(f'{sum(len(g) for g in todo)} pictures to paint in {len(todo)} groups, {JOBS} at a time ({MODEL}, {QUALITY})', flush=True)
    with ThreadPoolExecutor(JOBS) as pool:
        list(pool.map(run, todo))


if __name__ == '__main__':
    main(sys.argv[1:])
