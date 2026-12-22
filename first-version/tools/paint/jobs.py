"""The pictures to paint: one job per painting, shared by paint.py, sheets.py and fit.py.

A job is usually one guide from harvest.json (p05-them-2). Two kinds differ:
  - a page's two grounds are painted as one spread (p10-ground stands for
    p10-ground-L and p10-ground-R), so a rug that crosses the spine lines up;
  - a state that only flickers reuses another state's painting (ALIAS).

canvas_for(job) is the picture sent to the painter: the guide on warm paper,
on a canvas of a size image models paint (square, 3:2 or 2:3), and where each
guide sits on it. fit.py uses the same numbers to cut the painting back out.
"""
import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from PIL import Image

from prompts import CHARACTERS, prompt_for, card_of, state_no, page_of, describe

HERE = Path(__file__).resolve().parent
GUIDES = HERE / 'guides'
BG = (241, 234, 220)          # the warm paper the guides are shown on
SIZES = [(1024, 1024), (1536, 1024), (1024, 1536)]

# reuse another state's painting: the rain on the window only flickers
ALIAS = {'p13-window-3': 'p13-window-2', 'p13-window-4': 'p13-window-2'}
# left drawn: a soft strip of light, nothing to paint; and the pull-tabs, which
# are printed card in a real book too (a crisp arrow reads best)
SKIP = {'p10-fold-1'}
PRINTED = re.compile(r'(^|-)[a-z]*tab-\d+$')
# many near-identical steps (the old fox book, 18; the city lighting up, 10):
# optional, and, like every card, used only once all its steps are painted
OPTIONAL = {'p11-book', 'p07-city'}

ORDER = ['act1', 'p01', 'p02', 'p03', 'act2', 'p04', 'p05', 'p06', 'act3', 'p07', 'p08', 'p09', 'p10',
         'act4', 'p11', 'p12', 'act5', 'p13', 'p14', 'back']
TITLES = {
    'act1': "Act I · !", 'act2': "Act II · ?", 'act3': "Act III · .", 'act4': "Act IV · ,", 'act5': "Act V · …",
    'p01': "Spread 1 · Peekaboo", 'p02': "Spread 2 · The top of the world", 'p03': "Spread 3 · The fox on page four",
    'p04': "Spread 4 · The pier", 'p05': "Spread 5 · The bike shed", 'p06': "Spread 6 · All of them",
    'p07': "Spread 7 · One more push", 'p08': "Spread 8 · The bottom of the sky", 'p09': "Spread 9 · Nobody rings a bell",
    'p10': "Spread 10 · Full stop", 'p11': "Spread 11 · Read it again", 'p12': "Spread 12 · The best lie there is",
    'p13': "Spread 13 · The last one", 'p14': "Spread 14 · One more breath", 'back': "The back cover",
}
TIERS = ['characters', 'things', 'scenery', 'floors']


@dataclass
class Job:
    name: str                 # the painting is saved as raw/<name>.png
    kind: str                 # cutout | scenery | ground
    members: list             # the harvest names it stands in for
    page: str
    card: str
    state: int
    tier: str
    first: str = None         # the first state's job, for the later states of a card
    optional: bool = False
    aliases: list = field(default_factory=list)   # harvest names that reuse this painting
    entry: dict = None

    def api_prompt(self, has_ref=False):
        return prompt_for(self.name, self.entry, self.kind, has_ref)

    @property
    def what(self):
        return describe(self.name)


def kind_of(name, e):
    if '-ground' in name:
        return 'ground'
    return 'scenery' if e.get('scenery') and '-tuft-' not in name else 'cutout'


def tier_of(name, kind):
    if kind == 'ground':
        return 'floors'
    if '-scenery-' in name:
        return 'scenery'
    return 'characters' if card_of(name) in CHARACTERS else 'things'


def load_harvest():
    h = json.loads((HERE / 'harvest.json').read_text())
    by_name = {}
    for kind in ('arts', 'grounds'):
        for key, e in h[kind].items():
            by_name[e['name']] = dict(e, key=key, table=kind)
    return by_name


def load_jobs(include_optional=True):
    entries = load_harvest()
    jobs = {}
    for name, e in entries.items():
        if name in SKIP or name in ALIAS or PRINTED.search(name):
            continue
        if e['table'] == 'grounds':
            spread = f"{page_of(name)}-ground"
            j = jobs.get(spread) or Job(spread, 'ground', [], page_of(name), spread, 1, 'floors', entry=e)
            j.members = sorted(j.members + [name])          # L before R
            jobs[spread] = j
            continue
        kind = kind_of(name, e)
        card = card_of(name)
        jobs[name] = Job(name, kind, [name], page_of(name), card, state_no(name), tier_of(name, kind),
                         optional=card in OPTIONAL, entry=e)
    for alias, target in ALIAS.items():
        jobs[target].aliases.append(alias)
    # later states point at their card's first state
    firsts = {}
    for j in sorted(jobs.values(), key=lambda j: (j.card, j.state)):
        if j.card in firsts and j.kind != 'ground':
            j.first = firsts[j.card]
        else:
            firsts[j.card] = j.name
    out = [j for j in jobs.values() if include_optional or not j.optional]
    return sorted(out, key=lambda j: (ORDER.index(j.page), j.optional, TIERS.index(j.tier), j.card, j.state))


def card_members(jobs):
    """Every harvest name a card needs before its paintings are used."""
    cards = {}
    for j in jobs:
        cards.setdefault(j.card, []).extend(j.members + j.aliases)
    return cards


def _size_for(gw, gh):
    return min(SIZES, key=lambda s: abs((s[0] / s[1]) / (gw / gh) - 1) + abs((s[1] / s[0]) / (gh / gw) - 1))


def canvas_for(job):
    """(RGB canvas, [[x, y, w, h] per member], [W, H]): the guides side by side
    at one height, centred on warm paper, with a little margin but for grounds."""
    guides = [Image.open(GUIDES / f'{m}.png').convert('RGBA') for m in job.members]
    h0 = max(g.height for g in guides)
    ws = [g.width * h0 / g.height for g in guides]
    gw, gh = sum(ws), h0
    W, H = _size_for(gw, gh)
    margin = 0.0 if job.kind == 'ground' else 0.06
    s = min(W * (1 - 2 * margin) / gw, H * (1 - 2 * margin) / gh)
    h = round(gh * s)
    x, y = (W - round(gw * s)) // 2, (H - h) // 2
    canvas = Image.new('RGBA', (W, H), BG + (255,))
    rects = []
    for g, w0 in zip(guides, ws):
        w = round(w0 * s)
        canvas.alpha_composite(g.resize((w, h), Image.LANCZOS), (x, y))
        rects.append([x, y, w, h])
        x += w
    return canvas.convert('RGB'), rects, [W, H]


if __name__ == '__main__':
    jobs = load_jobs()
    from collections import Counter
    print(len(jobs), 'jobs;', sum(j.optional for j in jobs), 'optional;', Counter(j.tier for j in jobs if not j.optional))
