"""Paint over the guides with an image model (OpenAI gpt-image).

    python3 tools/paint/paint.py [pattern ...]       e.g.  p01-*  'p04-you-*'

For each job (jobs.py) whose name matches (all but the optional ones, if none
given) and has no painting yet in tools/paint/raw/, this sends the job's
request picture (the guide on warm paper) to the image model's edit endpoint
with a prompt (prompts.py), and saves the result as raw/<name>.png, with
raw/<name>.json saying where each guide sat in the picture that was sent.
Then run fit.py.

The second and later states of a card (p01-mum-2, ...) are painted after the
first, with the first painting given as a reference, so a character keeps
the same face and clothes from one state to the next.

Settings (environment): OPENAI_API_KEY, PAINT_MODEL (gpt-image-2),
PAINT_QUALITY (medium), PAINT_JOBS (4).
"""
import base64, fnmatch, io, json, os, sys, time, uuid
import urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jobs import load_jobs, canvas_for, BG  # noqa: E402
from prompts import LIKE  # noqa: E402

HERE = Path(__file__).resolve().parent
RAW = HERE / 'raw'
ART = HERE.parent.parent / 'assets' / 'art'
MODEL = os.environ.get('PAINT_MODEL', 'gpt-image-2')
QUALITY = os.environ.get('PAINT_QUALITY', 'medium')
JOBS = int(os.environ.get('PAINT_JOBS', '4'))
URL = 'https://api.openai.com/v1/images/edits'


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


def paint_one(job, reference=None, how=True):
    """how: True (reference is the card's first state) or 'like' (a painting of
    the same someone on another card, prompts.LIKE)."""
    canvas, rects, size = canvas_for(job)
    images = [canvas]
    if reference is not None:
        ref = Image.new('RGBA', reference.size, BG + (255,))
        ref.alpha_composite(reference.convert('RGBA'))
        images.append(ref.convert('RGB'))
    fields = {
        'model': MODEL, 'prompt': job.api_prompt(how if reference is not None else False),
        'size': f'{size[0]}x{size[1]}', 'quality': QUALITY, 'n': '1', 'output_format': 'png',
        'background': 'transparent' if job.kind == 'cutout' else 'opaque', 'input_fidelity': 'high',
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
        print(f'  {job.name}: {msg[:200]}', flush=True)
        return None
    else:
        return None
    data = base64.b64decode(res['data'][0]['b64_json'])
    RAW.mkdir(exist_ok=True)
    (RAW / f'{job.name}.png').write_bytes(data)
    (RAW / f'{job.name}.json').write_text(json.dumps({'rects': rects, 'size': size, 'kind': job.kind, 'model': MODEL,
                                                      'quality': QUALITY, 'usage': res.get('usage')}))
    print(f'  painted {job.name}', flush=True)
    return Image.open(io.BytesIO(data))


def painting(name):
    """A painting already made of this picture: its raw painting, or else the
    fitted one the game uses (assets/art), or None."""
    if (RAW / f'{name}.png').exists():
        return Image.open(RAW / f'{name}.png')
    if (ART / f'{name}.webp').exists():
        return Image.open(ART / f'{name}.webp')
    return None


def done(job):
    """Painted already: a raw painting, or every picture it stands for fitted."""
    return (RAW / f'{job.name}.png').exists() or all((ART / f'{m}.webp').exists() for m in job.members)


def main(patterns):
    jobs = load_jobs()
    if patterns:
        pick = [j for j in jobs if any(fnmatch.fnmatch(j.name, p) for p in patterns)]
    else:   # all but the cards that animate through many small steps
        pick = [j for j in jobs if not j.optional]
    first_of = {j.card: j for j in jobs if not j.first}
    groups = {}
    for j in pick:   # the states of one card, first state first
        groups.setdefault(j.card, []).append(j)

    def run(group):
        head = first_of[group[0].card]
        ref = painting(head.name)
        like = LIKE.get(group[0].card)
        for j in sorted(group, key=lambda j: j.state):
            if done(j):
                continue
            if j.first:
                img = paint_one(j, reference=ref)
            elif like and painting(like[0]) is not None:
                img = paint_one(j, reference=painting(like[0]), how='like')
            else:
                img = paint_one(j)
            if not j.first:
                ref = img
    todo = [g for g in groups.values() if any(not done(j) for j in g)]
    print(f'{sum(not done(j) for g in todo for j in g)} pictures to paint in {len(todo)} groups, {JOBS} at a time ({MODEL}, {QUALITY})', flush=True)
    with ThreadPoolExecutor(JOBS) as pool:
        list(pool.map(run, todo))


if __name__ == '__main__':
    main(sys.argv[1:])
