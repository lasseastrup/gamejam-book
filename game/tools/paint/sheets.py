"""Request sheets: every picture to paint, as a page to work through in a chat image tool.

    python3 tools/paint/sheets.py [out-dir]       (default: tools/paint/sheets/)

Writes, into out-dir:
  index.html, jobs.json   the page (from sheet.html) and its list of pictures
  req/<name>.webp         each request picture, shown and copied from the page
  request-sheets.zip      the same pictures as PNG, a folder per spread with that
                          spread's prompts in order, plus the chat opener, a CSV
                          of every prompt and a README

The paintings that come back are saved as <name>.png in tools/paint/raw/;
fit.py then lines them up with the drawings they replace.
"""
import csv, html, io, json, shutil, sys, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jobs import load_jobs, canvas_for, ORDER, TITLES, TIERS  # noqa: E402
from prompts import OPENER, LABELS  # noqa: E402

HERE = Path(__file__).resolve().parent
KIND = {'cutout': "Cut-out on a transparent background", 'scenery': "Panel: keep the outline", 'ground': "Floor print for both pages"}
SHAPE = {(1024, 1024): "square", (1536, 1024): "landscape 3:2", (1024, 1536): "portrait 2:3"}

README = """Painting requests for One More Time
====================================

Each folder is one spread of the book. Paint each folder in its own chat:

1. Start a new chat in your image tool and paste opener.txt as the first message.
   Attach one of your reference pictures to it if you have one.
2. Go through the folder's prompts.txt from the top. For each picture, attach the
   PNG of that name and paste its prompt. Later states of a character (say
   p05-them-2 after p05-them-1) point back at the first painting, so keep a
   spread's pictures in one chat, in order.
3. Save what comes back under the picture's own name, as PNG: p05-them-2.png.
   Cut-outs should come back on a transparent background; a plain white one is
   fine too, it gets taken out.
4. Put the paintings in game/tools/paint/raw/ in the repository (or send them
   over), then run:  python3 game/tools/paint/fit.py

A card only switches to its paintings once every state of it is painted, so
the game never mixes painted and drawn looks on one card. Anything not painted
stays drawn. The zz-optional folder holds two cards with many near-identical
steps (the old fox book and the city lighting up): skip them unless there is
time.
"""


def main(out):
    out = Path(out)
    jobs = load_jobs()
    if (out / 'req').exists():
        shutil.rmtree(out / 'req')
    (out / 'req').mkdir(parents=True)
    rows, buf = [], io.BytesIO()
    folders = {p: f'{i + 1:02d}-{p}' for i, p in enumerate(ORDER)}
    texts = {}
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for j in jobs:
            canvas, rects, size = canvas_for(j)
            folder = 'zz-optional' if j.optional else folders[j.page]
            small = canvas.copy()
            small.thumbnail((1024, 1024))       # plenty for a guide; the layout scales
            png = io.BytesIO()
            small.save(png, 'PNG', optimize=True)
            z.writestr(f'{folder}/{j.name}.png', png.getvalue())
            small.save(out / 'req' / f'{j.name}.webp', 'WEBP', quality=88, method=6)
            note = LABELS.get(j.name, '')
            rows.append({'name': j.name, 'page': j.page, 'kind': j.kind, 'tier': j.tier, 'card': j.card,
                         'state': j.state, 'first': j.first, 'optional': j.optional, 'what': j.what,
                         'prompt': j.chat, 'note': note, 'w': small.width, 'h': small.height,
                         'how': f"{KIND[j.kind]} · {SHAPE[tuple(size)]}"})
            after = f"(paint after {j.first}, in the same chat)\n" if j.first else ''
            texts.setdefault(folder, []).append(f"== {j.name}.png ==\n{after}{j.chat}\n")
        for folder, items in texts.items():
            head = "Start a new chat and paste ../opener.txt first. Then, in order:\n\n"
            z.writestr(f'{folder}/prompts.txt', head + '\n'.join(items))
        z.writestr('opener.txt', OPENER + '\n')
        z.writestr('README.txt', README)
        table = io.StringIO()
        w = csv.writer(table)
        w.writerow(['file', 'spread', 'kind', 'paint after', 'optional', 'prompt'])
        for r in rows:
            w.writerow([r['name'] + '.png', r['page'], r['kind'], r['first'] or '', 'yes' if r['optional'] else '', r['prompt']])
        z.writestr('prompts.csv', table.getvalue())
    (out / 'request-sheets.zip').write_bytes(buf.getvalue())
    meta = {'opener': OPENER, 'order': ORDER, 'titles': TITLES, 'tiers': TIERS, 'jobs': rows}
    (out / 'jobs.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')))
    main_n = sum(not r['optional'] for r in rows)
    page = (HERE / 'sheet.html').read_text()
    for k, v in {'COUNT': main_n, 'OPENER': html.escape(OPENER),
                 'PILOT': sum(r['page'] == 'p01' and not r['optional'] for r in rows)}.items():
        page = page.replace('{{%s}}' % k, str(v))
    (out / 'index.html').write_text(page)
    mb = lambda p: sum(f.stat().st_size for f in p.rglob('*') if f.is_file()) / 1e6
    print(f"{len(rows)} pictures ({main_n} main, {len(rows) - main_n} optional) -> {out}/  "
          f"req {mb(out / 'req'):.1f} MB, zip {(out / 'request-sheets.zip').stat().st_size / 1e6:.1f} MB")


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else HERE / 'sheets')
