"""Request sheets: every picture to paint, with a full brief, as a page and a zip
to work through in ChatGPT or any chat image tool.

    python3 tools/paint/sheets.py [out-dir] [zip]
        out-dir defaults to story/art-brief/ (committed),
        zip to tools/paint/sheets/request-sheets.zip (not committed: it's big)

Writes, into out-dir:
  art-brief.md            the whole brief in one file, each brief with its picture
  index.html, jobs.json   the page (from sheet.html), with every brief written into
                          it so it reads without scripts, and the list as data
  req/<name>.webp         each request picture, shown and copied from the page
  cast-sheet.png          who is who (req/cast-sheet.webp for the page)
  opener.txt, README.md   the first message of each chat, and what all this is

and the zip: the same pictures as PNG, a folder per spread with that spread's
briefs in order, plus the opener, the cast sheet, art-brief.md, a CSV and a README.

The briefs come from brief.py. The paintings that come back are saved as
<name>.png in tools/paint/raw/; fit.py then lines them up with the drawings.
"""
import csv, html, io, json, shutil, sys, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jobs import load_jobs, canvas_for, ORDER, TITLES, TIERS  # noqa: E402
from prompts import CHARACTERS, LABELS, LIKE  # noqa: E402
from brief import (OPENER, STYLE_RULES, RULES, CAST, ANIMALS, brief, cast_sheet, cast_text,  # noqa: E402
                   main_colours, scene_text)

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
ART = REPO / 'game' / 'assets' / 'art'
PAINTED_NOTE = "Already painted in the game: skip it unless you want to redo it."
KIND = {'cutout': "Cut-out on a transparent background", 'scenery': "Panel: keep the outline", 'ground': "Floor print for both pages"}
SHAPE = {(1024, 1024): "square", (1536, 1024): "landscape 3:2", (1024, 1536): "portrait 2:3"}
TIER_NAMES = {'all': "All", 'characters': "Characters", 'things': "Things", 'scenery': "Rooms and skies", 'floors': "Floors"}
OPTIONAL_NOTE = ("Two cards that step through many near-identical pictures (the old fox book and the city lighting up). "
                 "Each is used only once every step is painted, so skip them unless there is time.")

README = """Painting requests for One More Time
====================================

art-brief.md has everything in one file: the style, the rules, the cast, a note
on each spread and a full brief for every picture. Each folder is one spread of
the book, with its pictures and a brief.md that lists them in order.

1. Start a new chat in ChatGPT (or another image tool) for each folder, and send
   opener.txt as the first message. Attach cast-sheet.png to it, and a style
   picture of your own if you have one.
2. Go through the folder's brief.md from the top. For each picture, attach the
   PNG of that name and paste its brief. Later states of a card (say
   p05-them-2 after p05-them-1) point back at the first painting, so keep a
   spread's pictures in one chat, in order.
3. Save what comes back under the picture's own name, as PNG: p05-them-2.png.
   Cut-outs should come back on a transparent background; a plain white one is
   fine too, it gets taken out.
4. Put the paintings in game/tools/paint/raw/ in the repository (or send them
   over), then run:  python3 game/tools/paint/fit.py

If your ChatGPT has Projects, you can also make one project for the book, put
opener.txt in its instructions and add art-brief.md and cast-sheet.png as
project files. Then each chat in it starts knowing the style and the cast.

A card only switches to its paintings once every state of it is painted, so
the game never mixes painted and drawn looks on one card. Anything not painted
stays drawn. The zz-optional folder holds two cards with many near-identical
steps (the old fox book and the city lighting up): skip them unless there is
time.
"""


def like_note(j):
    """For a card that shows someone already painted on another card (prompts.LIKE)."""
    if j.first or j.card not in LIKE:
        return ''
    other, what = LIKE[j.card]
    return (f"Attach the game's painting of {other} too (game/assets/art/{other}.webp), "
            f"so {what} match it.")


def esc(s):
    return html.escape(str(s), quote=True)


def cap(s):
    return s[:1].upper() + s[1:]


def card_html(r):
    sw = ''.join(f'<i style="background:{h}"></i>' for _, h in r['colours'])
    sw = f'<span class="sw" aria-hidden="true">{sw}</span>' if sw else ''
    after = (f'<p class="after">Paint after <a href="#c-{esc(r["first"])}">{esc(r["first"])}</a>, in the same chat</p>'
             if r['first'] else '')
    note = f'<p class="note">{esc(r["note"])}</p>' if r['note'] else ''
    opt = ' data-optional="1"' if r['optional'] else ''
    if r['painted']:
        opt += ' data-painted="1"'
        note = f'<p class="note">{esc(PAINTED_NOTE)}</p>' + note
    return (f'<article class="card" id="c-{esc(r["name"])}" data-name="{esc(r["name"])}" data-tier="{r["tier"]}" '
            f'data-q="{esc((r["name"] + " " + r["what"]).lower())}"{opt}>\n'
            f'<figure class="pic"><img loading="lazy" decoding="async" src="req/{esc(r["name"])}.webp" width="{r["w"]}" '
            f'height="{r["h"]}" alt="The game\'s drawing for {esc(r["name"])}: {esc(r["what"])}"></figure>\n'
            f'<div class="body"><h3><small>Save as</small>{esc(r["name"])}.png</h3>\n'
            f'<p class="what">{esc(cap(r["what"]))}</p>\n'
            f'<p class="meta">{sw}{esc(r["how"])}</p>\n'
            f'{after}{note}<div class="prompt">{esc(r["brief"])}</div>\n'
            f'<div class="acts"><button class="pri" data-act="pic">Copy picture</button>'
            f'<button data-act="txt">Copy brief</button>'
            f'<label class="tick"><input type="checkbox" data-act="done"> Done</label></div></div></article>')


def section_html(gid, title, scene, rows):
    tail = 'One chat for this spread: send the opener first.' if gid != 'optional' else 'Optional.'
    return (f'<section id="{gid}"><div class="sh"><div><h2>{esc(title)}</h2>\n<p class="scene">{esc(scene)}</p>\n'
            f'<p class="count"><span class="n">0</span> of {len(rows)} done · {tail}</p></div>'
            f'<button data-act="opener">Copy opener</button></div>\n<div class="grid">\n'
            + '\n'.join(card_html(r) for r in rows) + '\n</div></section>')


def cast_item(c):
    dot = f'<i style="background:{c["colour"][1]}"></i>' if c['colour'] else '<i class="none"></i>'
    aka = f' ({esc(c["aka"])})' if c.get('aka') else ''
    col = f', {esc(c["colour"][0])} {c["colour"][1]}' if c['colour'] else ''
    return f'<li>{dot}<span><b>{esc(c["name"])}</b>{aka}{col}. {esc(c["look"])}</span></li>'


def groups(rows):
    out = [(p, TITLES[p], scene_text(p), [r for r in rows if r['page'] == p and not r['optional']]) for p in ORDER]
    out.append(('optional', "Optional: many small steps", OPTIONAL_NOTE, [r for r in rows if r['optional']]))
    return out


def brief_md(rows, pic, where):
    """The whole brief in one Markdown file; pic(row) is the path of its picture."""
    out = ["# One More Time: the art brief", "",
           "This is the complete art brief for *One More Time*, a gentle, poetic video game played on a 3D paper "
           "pop-up book: a whole life, from a baby's peekaboo to a last goodnight. Every picture below replaces one of "
           "the game's simple placeholder drawings, shown with its brief. Each brief stands on its own; attach the "
           f"picture of the same name ({where}) to follow its layout.", "",
           "## How to use it", "",
           "Start one chat per spread. Send the opener (opener.txt) first, with cast-sheet.png attached. Then, for each "
           "picture in order, attach its PNG and paste its brief. Save each painting as PNG under the picture's name.", "",
           "## The house style", ""]
    out += [f"- {r}" for r in STYLE_RULES] + ["", "## Rules for every picture", ""]
    out += [f"- {r}" for r in RULES]
    out += ["", "## The cast", "", "![The cast: each character at each age](cast-sheet.png)", "", cast_text(), "",
            "## The pictures", ""]
    for _, title, scene, rs in groups(rows):
        out += [f"### {title}", "", f"*{scene}*", ""]
        for r in rs:
            after = f"Paint after {r['first']}, in the same chat.\n\n" if r['first'] else ''
            if r['painted']:
                after = f"*{PAINTED_NOTE}*\n\n" + after
            if r['note']:
                after += r['note'] + "\n\n"
            img = f'<img src="{pic(r)}" width="300" alt="The drawing for {r["name"]}">'
            out += [f"#### {r['name']}.png", "", img, "", after + r['brief'].replace('\n', '  \n'), ""]
    return '\n'.join(out)


def folder_readme(n_main, n_opt):
    return f"""# Art brief: painting requests

The art brief for painting *One More Time* in ChatGPT or another image tool: {n_main} pictures, plus {n_opt} optional
ones, each with the game's drawing to paint over and a full brief. Everything here is built by
`game/tools/paint/sheets.py`: to change it, edit `game/tools/paint/brief.py` (style, cast, scenes, how a brief
reads) or `game/tools/paint/prompts.py` (what each picture shows) and run `python3 game/tools/paint/sheets.py`.

- [`art-brief.md`](art-brief.md): everything in one file. The house style, the rules for every picture, the cast,
  a note on each spread, and a brief for every picture with its drawing.
- [`opener.txt`](opener.txt): the first message of each chat, with [`cast-sheet.png`](cast-sheet.png) attached.
- `index.html`: the same as a page with copy buttons and done ticks. Open it in a browser.
- `req/<name>.webp`: the drawing to paint over for each picture, on a canvas of the shape to paint
  (square, 3:2 or 2:3).
- `jobs.json`: the same list as data: name, spread, kind, the picture it follows, brief and colours.

Work through one chat per spread, in order: later states of a card point back at the card's first painting in the
same chat. Each painting is saved as `<name>.png` in `game/tools/paint/raw/` (not committed: paintings are big).
`python3 game/tools/paint/fit.py` then lines them up with the drawings and writes the game's art to
`game/assets/art/`, which is committed. A card switches to its paintings only once all its states are painted.
`fit.py` needs the full-size drawings in `game/tools/paint/guides/`, which are not committed either:
`node game/tools/paint/harvest.js` makes them, with the game served locally (see "Painted art" in `game/README.md`).
"""


def main(out, zip_path):
    out, zip_path = Path(out), Path(zip_path)
    jobs = load_jobs()
    if (out / 'req').exists():
        shutil.rmtree(out / 'req')
    (out / 'req').mkdir(parents=True)
    rows, buf = [], io.BytesIO()
    folders = {p: f'{i + 1:02d}-{p}' for i, p in enumerate(ORDER)}
    folder_of = lambda r: 'zz-optional' if r['optional'] else folders[r['page']]
    texts = {}
    cast = cast_sheet()
    small_cast = cast.copy()
    small_cast.thumbnail((1400, 1400))
    small_cast.save(out / 'req' / 'cast-sheet.webp', 'WEBP', quality=86, method=6)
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
            text = brief(j, size)
            people = j.card in CHARACTERS and j.card not in ANIMALS
            rows.append({'name': j.name, 'page': j.page, 'kind': j.kind, 'tier': j.tier, 'card': j.card,
                         'state': j.state, 'first': j.first, 'optional': j.optional, 'what': j.what,
                         'brief': text, 'note': ' '.join(filter(None, [LABELS.get(j.name, ''), like_note(j)])),
                         'w': small.width, 'h': small.height,
                         'colours': [list(c[:2]) for c in main_colours(tuple(j.members), people)],
                         'how': f"{KIND[j.kind]} · {SHAPE[tuple(size)]}",
                         'painted': all((ART / f'{m}.webp').exists() for m in j.members)})
            after = f"(paint after {j.first}, in the same chat)\n\n" if j.first else ''
            if rows[-1]['painted']:
                after = f"({PAINTED_NOTE})\n\n" + after
            if rows[-1]['note']:
                after += rows[-1]['note'] + "\n\n"
            texts.setdefault(folder, []).append(f"## {j.name}.png\n\n{after}{text}\n")
        for folder, items in texts.items():
            page = folder.split('-', 1)[1]
            title, scene = (TITLES[page], scene_text(page)) if page in TITLES else ("Optional: many small steps", OPTIONAL_NOTE)
            head = (f"# {title}\n\n*{scene}*\n\n"
                    "Start a new chat and send ../opener.txt first, with ../cast-sheet.png attached. "
                    "Then, in order, attach each picture and paste its brief.\n\n")
            z.writestr(f'{folder}/brief.md', head + '\n'.join(items))
        cast_png = io.BytesIO()
        cast.save(cast_png, 'PNG', optimize=True)
        z.writestr('cast-sheet.png', cast_png.getvalue())
        z.writestr('opener.txt', OPENER + '\n')
        z.writestr('art-brief.md', brief_md(rows, lambda r: f"{folder_of(r)}/{r['name']}.png", "in the spread's folder") + '\n')
        z.writestr('README.txt', README)
        table = io.StringIO()
        w = csv.writer(table)
        w.writerow(['file', 'spread', 'kind', 'paint after', 'optional', 'brief'])
        for r in rows:
            w.writerow([r['name'] + '.png', r['page'], r['kind'], r['first'] or '', 'yes' if r['optional'] else '', r['brief']])
        z.writestr('briefs.csv', table.getvalue())
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    zip_path.write_bytes(buf.getvalue())
    (out / 'art-brief.md').write_text(brief_md(rows, lambda r: f"req/{r['name']}.webp", 'in req/') + '\n')
    (out / 'cast-sheet.png').write_bytes(cast_png.getvalue())
    (out / 'opener.txt').write_text(OPENER + '\n')
    (out / 'README.md').write_text(folder_readme(sum(not r['optional'] for r in rows), sum(r['optional'] for r in rows)))
    meta = {'opener': OPENER, 'order': ORDER, 'titles': TITLES, 'tiers': TIERS, 'jobs': rows}
    (out / 'jobs.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')))

    main_n = sum(not r['optional'] for r in rows)
    chips = ''.join(f'<button data-tier="{k}" aria-pressed="{str(k == "all").lower()}">{v}<small>'
                    f'{len(rows) if k == "all" else sum(r["tier"] == k for r in rows)}</small></button>'
                    for k, v in TIER_NAMES.items())
    gs = groups(rows)
    fill = {'COUNT': main_n, 'OPENER': esc(OPENER), 'PILOT': sum(r['page'] == 'p01' and not r['optional'] for r in rows),
            'STYLE': ''.join(f'<li>{esc(r)}</li>' for r in STYLE_RULES),
            'RULES': ''.join(f'<li>{esc(r)}</li>' for r in RULES),
            'CAST': ''.join(cast_item(c) for c in CAST), 'CAST_W': small_cast.width, 'CAST_H': small_cast.height,
            'CHIPS': chips, 'NAV': ''.join(f'<a href="#{gid}">{esc(title.split(" · ")[0])}</a>' for gid, title, _, _ in gs),
            'SECTIONS': '\n'.join(section_html(*g) for g in gs)}
    page = (HERE / 'sheet.html').read_text()
    for k, v in fill.items():
        page = page.replace('{{%s}}' % k, str(v))
    assert '{{' not in page, 'a placeholder was left unfilled'
    (out / 'index.html').write_text(page)
    mb = lambda p: sum(f.stat().st_size for f in p.rglob('*') if f.is_file()) / 1e6
    print(f"{len(rows)} pictures ({main_n} main, {len(rows) - main_n} optional) -> {out}/  "
          f"{mb(out):.1f} MB in all; zip {zip_path.stat().st_size / 1e6:.1f} MB -> {zip_path}")


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else REPO / 'story' / 'art-brief',
         sys.argv[2] if len(sys.argv) > 2 else HERE / 'sheets' / 'request-sheets.zip')
