"""The art brief: everything a chat image tool (ChatGPT, say) needs to paint the
book well, written out in full so it reads without the game.

  OPENER        the first message of each chat: the project, the house style,
                the rules and the cast
  STYLE_RULES   the house style, as a list (the page and art-brief.md)
  CAST          who is who, how they look at each age, and which drawings show them
  SCENES        each spread: where and when, what happens, and how it feels
  brief(job)    one picture's request: what to paint, who it is, the scene, the
                colours read from its drawing, the shape and the rules

The short prompts in prompts.py are still what paint.py sends to the image API.
"""
import re
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from prompts import DESC, LABELS, CHARACTERS, card_of, describe, state_words

HERE = Path(__file__).resolve().parent
GUIDES = HERE / 'guides'

# -- the house style -----------------------------------------------------------------
STYLE_RULES = [
    "Soft gouache with visible brush texture and a little paper grain, like a hand-made children's pop-up book.",
    "Warm golden-hour colours, gentle and slightly muted, never neon.",
    "Simple rounded shapes and thin warm dark-brown outlines (#3B2C24).",
    "Soft shading, with the light coming from the upper left.",
    "Characters are sweet and chibi-like: big round heads, simple tunic-like clothes, "
    "dot eyes with a tiny white highlight and rosy pink cheeks (#EE9C8C).",
    "Everything is seen straight on, like a paper figure standing up in a pop-up book.",
]
RULES = [
    "Treat the drawing as the layout: keep its pose, proportions, framing, colours and placement, "
    "and every object in it, but paint it as a lovely finished illustration.",
    "Cut-outs go on a transparent background (plain white is fine), whole and uncropped, "
    "with no border, frame, drop shadow or floor under them. The game cuts the paper edge itself.",
    "Paint everything in clear, even light with its true colours, even in night scenes: "
    "the game adds its own evening and night light.",
    "Keep every character exactly the same each time they come back.",
    "Never add text, letters or numbers, unless a request asks for them.",
    "Make exactly one picture per request, in the shape the request gives.",
]

# -- the cast: who is who, and which drawings show them ---------------------------------
CAST = [
    {'id': 'you', 'name': "The main character", 'aka': '"you" in the story', 'colour': ("denim blue", '#46719C'),
     'look': "The player, who grows up through the whole book. Blue is their colour all the way through. "
             "Short dark-brown hair (#4A3B30), a round face, dot eyes and rosy cheeks.",
     'ages': [("baby", "a yellow romper, the one time not in blue", 'p01-baby-2'),
              ("about 3", "a toddler in blue", 'p02-kid-1'),
              ("16", "a blue swimsuit at the pier, a blue hoodie at the bike shed", 'p05-you-1'),
              ("wedding", "a dark navy suit", 'p06-couple-1'),
              ("30s and 40s", "a blue top", 'p08-you-1'),
              ("50s", "grey at the temples", 'p10-you-1'),
              ("70s", "grey hair, a blue cardigan, a rust-red armchair", 'p11-you-1'),
              ("very old", "in bed beside the partner", 'p13-bed-1')]},
    {'id': 'partner', 'name': "The partner", 'colour': ("golden yellow", '#E5AC2E'),
     'look': "The one the main character meets at sixteen and stays with to the end. Long brown hair. Their yellow hooded raincoat "
             "is the brightest thing in the book, from the bike shed to the last page.",
     'ages': [("16", "the yellow hooded raincoat, hood up", 'p05-them-1'),
              ("wedding", "a white dress", 'p06-couple-1'),
              ("giving birth", "in a hospital bed", 'p07-bed-1'),
              ("very old", "long white hair, in bed beside the main character", 'p13-bed-1')]},
    {'id': 'mum', 'name': "Mum", 'colour': ("rust", '#B9674C'),
     'look': "Long brown hair, in rust red: a dress in Spread 1, a cardigan when she reads in Spread 3.",
     'ages': [("peekaboo", "", 'p01-mum-1'), ("bedtime story", "", 'p03-mum-1')]},
    {'id': 'dad', 'name': "Dad", 'colour': ("moss green", '#6F8E62'),
     'look': "Short dark hair and a moss-green jumper.",
     'ages': [("throwing the toddler up", "", 'p02-dad-1'), ("carrying the child in", "", 'p09-car-2'),
              ("tiny, in the fold", "", 'p10-fold-scene-1')]},
    {'id': 'kid', 'name': "Their kid", 'colour': ("teal", '#3F9188'),
     'look': "Teal is their colour. Long brown hair as a little kid; as a grown-up, short dark hair going grey at the temples.",
     'ages': [("newborn", "swaddled in white", 'p07-baby-1'), ("about 4", "", 'p08-kid-1'),
              ("grown up", "", 'p11-doorway-1'), ("a parent", "", 'p12-kid-1')]},
    {'id': 'grandkid', 'name': "Their grandkid", 'colour': ("purple", '#86629E'),
     'look': "Small, in purple, with brown hair in a top bun.",
     'ages': [("on the armchair", "", 'p11-grandkid-1'), ("up high", "", 'p12-grandkid-1'),
              ("a small hand", "", 'act4-little-hand-1')]},
    {'id': 'fox', 'name': "The fox", 'colour': ("fox orange", '#D9782D'),
     'look': "A small, cute orange fox from the bedtime picture book: pointed ears, a white muzzle, dot eyes "
             "and a bushy tail with a white tip.",
     'ages': [("in the book", "", 'p03-fox-1'), ("in his den", "", 'back-fox-3'), ("a memory", "", 'p14-mem-fox-1')]},
    {'id': 'others', 'name': "Others", 'colour': None,
     'look': "A grey cat (Spread 1), three teenage friends (Spread 4), two old uncles and a member of staff in black "
             "(Spread 6), and a kind midwife in sage-green scrubs (#7FA7A0) with her hair in a bun (Spread 7).",
     'ages': [("the cat", "", 'p01-crib-1'), ("friends", "", 'p04-friends-1'), ("uncles", "", 'p06-uncles-1'),
              ("staff", "", 'p06-staff-1'), ("midwife", "", 'p07-midwife-1')]},
]

# who a card shows, and how old: one line that anchors each brief to the cast
MAIN = "the main character (\"you\" in the story), whose colour is blue all the way through the book"
WHO = {
    'p01-baby': "This is the main character (\"you\" in the story) as a baby. Their colour is blue all the way through "
                "the book, but for this yellow romper.",
    'p02-kid': f"This is {MAIN}, as a toddler of about 3, with short dark-brown hair.",
    'p03-kidbed': f"This is {MAIN}, at about 4, tucked up in bed.",
    'p03-kid': f"This is {MAIN}, at about 4, in blue pyjamas, sitting up in bed (the bed is a separate card).",
    'p01-hands': "These are Mum's hands and forearms: rust-red sleeves, the same warm skin as her face.",
    'p04-you': f"This is {MAIN}, at 16, with short dark-brown hair.",
    'p05-you': f"This is {MAIN}, at 16, with short dark-brown hair.",
    'p06-couple': "These are the main character, in a dark navy suit with short dark-brown hair, and the partner, "
                  "in a white dress with long brown hair, on their wedding night.",
    'p07-you': f"This is {MAIN}, in their thirties, with short dark-brown hair.",
    'p08-you': f"This is {MAIN}, in their thirties and now the parent, with short dark-brown hair.",
    'p09-runner': f"This is {MAIN}, in their forties, with short dark-brown hair.",
    'p09-youngest': "The small child in blue is the main character, whose colour is blue all the way through the book.",
    'p09-handhold': "The grown-up in blue is the main character; the little kid in teal, with long brown hair, is their kid.",
    'p10-you': f"This is {MAIN}, in their fifties, short dark-brown hair going grey at the temples.",
    'p11-you': f"This is {MAIN}, in their seventies: grey hair, a blue cardigan, a rust-red armchair.",
    'p12-you': f"This is {MAIN}, in their seventies: grey hair, a blue cardigan, a rust-red armchair.",
    'p13-bed': "These are the main character and the partner, both very old, side by side in their bed.",
    'p14-bed': "These are the main character and the partner, both very old, side by side in their bed, asleep.",
    'p13-hands': "These are the hands of the main character and the partner, both very old.",
    'p05-them': "This is the partner, at 16. Their yellow raincoat is the brightest thing in the book from here to the very end.",
    'p07-bed': "This is the partner, with long brown hair, giving birth.",
    'p07-hand': "This is the partner's hand, reaching for the main character's.",
    'p07-coat': "This is the partner's yellow raincoat, the brightest thing in the book.",
    'p13-coat': "This is the partner's yellow raincoat, fifty years on and still the brightest thing in the room.",
    'p01-mum': "This is Mum: long brown hair, dressed in rust red.",
    'p01-mumbust': "This is Mum, close up: long brown hair, dressed in rust red.",
    'p03-mum': "This is Mum: long brown hair, dressed in rust red.",
    'p02-dad': "This is Dad: short dark hair, a moss-green jumper.",
    'p09-car': "The grown-up is Dad, in his moss-green jumper; the child is the main character, small.",
    'p10-fold-scene': "This is Dad, in his moss-green jumper, beside the main character as a small child in blue: a memory.",
    'p07-baby': "This is the main character's kid, just born.",
    'p08-kid': "This is the main character's kid, at about 4: teal is their colour, with long brown hair.",
    'p09-monsters': "This is the main character's kid, small: teal is their colour.",
    'p09-story': "This is the main character's kid, small: teal is their colour.",
    'p09-seat': "This is the main character's kid, small: teal is their colour, with long brown hair.",
    'p11-doorway': "This is the main character's kid, grown up: teal is their colour, short dark hair going grey at the temples.",
    'p12-kid': "This is the main character's kid, grown up and now a parent: teal is their colour, "
               "short dark hair going grey at the temples.",
    'p11-grandkid': "This is the grandkid: small, in purple, with brown hair in a top bun.",
    'p12-grandkid': "This is the grandkid: small, in purple, with brown hair in a top bun.",
    'act4-little-hand': "This is the grandkid's small hand; they always wear purple.",
    'p03-fox': "This is the fox from the bedtime picture book: small, cute and orange, with a white muzzle.",
    'back-fox': "This is the fox from the bedtime picture book: small, cute and orange, with a white muzzle and a white tail tip.",
    'p14-mem-fox': "This is the fox from the bedtime picture book, in a memory.",
    'p03-slippers-1': "The tail belongs to the fox from the bedtime picture book, hiding in the slipper.",
    'p07-midwife': "This is the midwife: kind, in sage-green scrubs, with her hair in a bun.",
}
ANIMALS = {'p03-fox', 'back-fox', 'p14-mem-fox', 'p04-gull', 'p02-bird', 'p01-bed', 'p01-blanket', 'p01-crib'}
HANDS = {'p01-hands', 'p07-hand', 'p13-hands'}   # cards of just hands: no face or hair to keep

# what "the same ..." calls a card in its later states' briefs
SAME = {
    'p01-mum': "Mum", 'p03-mum': "Mum", 'p02-dad': "Dad", 'p05-them': "partner", 'p07-bed': "hospital bed and partner",
    'p03-kidbed': "child in bed", 'p03-kid': "child", 'p09-monsters': "kid in bed", 'p09-story': "kid in bed", 'p13-bed': "bed and couple",
    'p09-car': "car, Dad and child", 'p04-friends': "three friends", 'p06-couple': "couple", 'p13-hands': "hands", 'p01-hands': "hands and sleeves",
    'p06-staff': "member of staff", 'p03-slippers': "slippers", 'p07-hand': "hand", 'back-fox': "fox in his den",
}

# -- each spread ------------------------------------------------------------------------
# (where and when, what happens, how it feels)
SCENES = {
    'act1': ("a spring meadow at dawn",
             "The card for Act I, early childhood: a big red exclamation mark springs up out of the fold. A demand. A delight.",
             "bright, fresh, joyful"),
    'p01': ("the nursery in the morning, seen close up; the main character is a baby",
            "A close-up: Mum's face fills the right-hand page as a big portrait, hidden behind her hands, and the "
            "reader folds her forearms down at the elbows like a flap, her palms turning up: boo! On the left the baby laughs in a wooden crib, the cat sleeps under "
            "a blanket flap at its foot, and a night-sky wheel on the mobile turns the moon out from behind a cloud.",
            "giggly, tender, full of surprise"),
    'p02': ("the kitchen and hall in the morning, seen wide; the main character is about 3",
            "The whole kitchen: a fridge whose door opens like a flap, a cuckoo clock whose chain brings the bird out, just for play, and Dad in "
            "the middle throwing the toddler up towards the ceiling with a pull-tab, again and again, one more time, "
            "until his arms give out.",
            "bouncy, sunny, a little exhausted"),
    'p03': ("a child's bedroom in the evening, by lamplight, seen close on the left page, then as a two-shot; the main "
            "character is 4",
            "Mum reads the fox book in her chair on the left. It is a little board book on a stand, and its three "
            "leaves really turn over, one for each notch of a card wheel under the page, to page four and the fox's "
            "empty den. The fox hides behind the toy box and slides out on a paper strip to stand beside the book. On "
            "the right the child sits up in bed on a pull-tab, asking for one more time, until a pull on the lamp's "
            "cord and sleep.",
            "cosy, sleepy, warm"),
    'act2': ("a summer meadow at noon",
             "The card for Act II, growing up: a big red question mark. A question. A dare. A held breath.",
             "bright, breezy, curious"),
    'p04': ("the seaside at noon, from April to June; the main character is 16",
            "Friends cheer from the sea wall until the main character finally jumps off the end of the pier into the cold sea.",
            "bright, breezy, brave"),
    'p05': ("behind the bike shed on a rainy afternoon; the main character is 16",
            "They meet someone in a yellow raincoat: noses bump, the bikes fall like dominoes, a bell rings by itself, "
            "and then comes their first kiss.",
            "shy, awkward, sweet"),
    'p06': ("the wedding hall at two in the morning",
            "The party is over: the staff stack chairs, two uncles are still arguing, the cake is sagging, and the "
            "newlyweds keep slow dancing to a phone in a pint glass.",
            "tired, glowing, in love"),
    'act3': ("a golden late-summer meadow at sunset",
             "The card for Act III, the grown-up years: the question mark folds down and a full stop rises in its place.",
             "warm, golden, settled"),
    'p07': ("a hospital room, from night into dawn",
            "The partner is giving birth. The main character holds their hand while the midwife says \"one more push\", "
            "and the city outside lights up window by window.",
            "tense, then overwhelming joy"),
    'p08': ("the main character's own kitchen, through the seasons",
            "Now the main character is the parent at the bottom, throwing their kid up towards the sky between bills, "
            "a ringing phone and a laptop.",
            "busy, loving, a little worn"),
    'p09': ("a road that loops round and round, in fast-forward",
            "The main character keeps running while the last times of their kid's childhood stand up and fold away: "
            "the last slide, the last bedtime story, the last held hand. Nobody says it's the last time.",
            "quick, bittersweet"),
    'p10': ("the kitchen on a golden evening; the main character's kid is nine",
            "The kid runs in with their arms up, and the main character lifts them up high for the last time.",
            "warm, golden, quietly heartbreaking"),
    'act4': ("a golden autumn meadow",
             "The card for Act IV, old age: a grandchild's small hand tugs a little tail out of the full stop and makes it "
             "a comma. The sentence wasn't over after all.",
             "gentle, warm, hopeful"),
    'p11': ("the living room on a late afternoon; the main character is old",
            "The grandkid brings the old fox book, held together with tape, and they read it again while the grown-up "
            "kid mouths along from the doorway.",
            "gentle, funny, full circle"),
    'p12': ("by the living-room window, in golden light",
            "From the armchair, the main character watches their grown-up kid throw their own kid at the sky and groan "
            "\"last one!\": the best lie there is.",
            "proud, amused, tender"),
    'act5': ("a meadow at night, under the moon and stars",
             "The card for Act V, the end: three red dots, an ellipsis.",
             "hushed, peaceful"),
    'p13': ("the bedroom at night, with rain on the window; the main character and the partner are both very old",
            "The lamp glows, the yellow raincoat hangs by the door, and the two of them turn to each other and hold "
            "hands one more time.",
            "quiet, tender, peaceful"),
    'p14': ("the same bedroom at night, asleep",
            "With each breath a memory rises out of the bed and sinks back: Mum's peekaboo, Dad's shoulders, the pier "
            "and the bike shed, the fox in his book.",
            "still, dreamy, loving"),
    'back': ("a spring meadow in the morning",
             "The book falls open again where it has been loved the most: the little fox leans out of his den and a "
             "toddler jumps for joy. Hello again.",
             "bright, hopeful, starting again"),
}
NIGHT = {'p03', 'p06', 'p07', 'p13', 'p14', 'act5'}

# -- colours, read from each drawing ----------------------------------------------------
NAMES = {
    'white': '#FFFFFF', 'off-white': '#FBF6EA', 'cream': '#F1E6D0', 'beige': '#E7DCC6', 'sand': '#E3CFA3',
    'light grey': '#D9D4CC', 'warm grey': '#C9C2B6', 'grey': '#9A948C', 'slate grey': '#6B6E78', 'charcoal': '#3F3B3A',
    'near black': '#26221F', 'skin': '#F3D5BA', 'peach': '#F4BE98', 'rosy pink': '#EE9C8C', 'pale pink': '#F3D3D3',
    'pink': '#E3A0B4', 'dusty pink': '#D3A19C', 'raspberry': '#A63A5A', 'plum': '#6E3B5E', 'tomato red': '#C4462F',
    'brick red': '#9B3527', 'rust': '#B9674C', 'terracotta': '#C9744E', 'burnt orange': '#CF6A2E', 'fox orange': '#E07B39',
    'orange': '#EE9A3A', 'apricot': '#F2B56B', 'golden yellow': '#E5AC2E', 'mustard': '#C99A2E', 'butter yellow': '#F3DC8A',
    'soft gold': '#F6D77A', 'pale yellow': '#F8EDB8', 'olive green': '#8C8E4A', 'moss green': '#6F8E62',
    'sage green': '#A3B58F', 'mint': '#BFDCC8', 'leaf green': '#6FA35A', 'grass green': '#86B25E', 'forest green': '#3F6B45',
    'teal': '#3F9188', 'seafoam': '#7FA7A0', 'pale blue': '#CFE0EA', 'sky blue': '#A9CBDC', 'sea blue': '#8DB9CF',
    'cornflower blue': '#7A9CC6', 'denim blue': '#46719C', 'slate blue': '#3F5A73', 'navy': '#2E3A55',
    'night blue': '#3A4466', 'lilac': '#C9B8DD', 'lavender': '#9C8FB0', 'purple': '#86629E', 'dusty purple': '#735E85', 'violet': '#6A4A8A',
    'light wood': '#D2AE82', 'wood brown': '#B88A5E', 'camel': '#C9A27E', 'chestnut brown': '#8A5A3C',
    'reddish brown': '#9A5646', 'brown': '#6B4A3A', 'dark brown': '#4A3B30',
}
INK = '#3B2C24'


def _lab(rgb):
    c = np.asarray(rgb, dtype=float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def _hex(rgb):
    return '#%02X%02X%02X' % tuple(int(v) for v in rgb)


def _rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


_NAME_KEYS = list(NAMES)
_NAME_LAB = _lab([_rgb(NAMES[k]) for k in _NAME_KEYS])
_INK_LAB = _lab(_rgb(INK))


_SKIN_LAB = _lab(_rgb(NAMES['skin']))
_LIGHT, _SHADE = np.array([255.0, 255, 255]), np.array([42.0, 26, 16])   # the drawings' highlight and shade


def colour_name(rgb, people=True):
    lab = _lab(rgb)
    if people and np.linalg.norm(lab - _SKIN_LAB) < 9:
        return 'skin'
    d = np.linalg.norm(_NAME_LAB - lab, axis=1)
    if not people:
        d[_NAME_KEYS.index('skin')] = 1e9
    return _NAME_KEYS[int(d.argmin())]


def _shading_of(c, g):
    """Is colour c just colour g under the drawings' soft highlight or shade?"""
    c, g = np.asarray(c, float), np.asarray(g, float)
    for to in (_LIGHT, _SHADE):
        d = to - g
        if np.dot(d, d) < 1:
            continue
        t = float(np.clip(np.dot(c - g, d) / np.dot(d, d), 0, 1))
        if t < 0.45 and np.linalg.norm(c - (g + t * d)) < 12:
            return True
    return False


@lru_cache(maxsize=None)
def main_colours(members, people=True, n=4):
    """The main colours of one or more guides, as [(name, hex, share)], largest
    first: flat fills, with the outline ink and slivers of shading left out."""
    px = []
    for m in members:
        im = Image.open(GUIDES / f'{m}.png').convert('RGBA')
        im.thumbnail((512, 512))
        a = np.asarray(im)
        px.append(a[a[..., 3] > 220][:, :3])
    px = np.concatenate(px)
    if not len(px):
        return []
    q = Image.fromarray(px.reshape(1, -1, 3).astype(np.uint8)).quantize(colors=16, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:48]).reshape(-1, 3)
    counts = np.bincount(np.asarray(q).ravel(), minlength=16)[:len(pal)]
    groups = []                                   # [count, rgb of its biggest cluster, lab of it]
    for i in np.argsort(-counts):
        if not counts[i]:
            continue
        lab = _lab(pal[i])
        for g in groups:
            if np.linalg.norm(g[2] - lab) < 14 or _shading_of(pal[i], g[1]):
                g[0] += counts[i]
                break
        else:
            groups.append([int(counts[i]), pal[i], lab])
    total = sum(g[0] for g in groups)
    if all(np.linalg.norm(g[2] - _INK_LAB) < 12 for g in groups if g[0] / total >= 0.05):
        # a dark thing (a ladder, clock hands): its colour is the dark one
        g = max(groups, key=lambda g: g[0])
        return [(colour_name(g[1], people), _hex(g[1]), 1.0)]
    out, seen = [], {}
    for count, rgb, lab in sorted(groups, key=lambda g: -g[0]):
        if np.linalg.norm(lab - _INK_LAB) < 12 or count / total < 0.05:
            continue
        name = colour_name(rgb, people)
        if name in seen:                          # two shades of one colour: one entry
            seen[name][2] += count / total
            continue
        seen[name] = [name, _hex(rgb), count / total]
        out.append(seen[name])
    return [tuple(o) for o in out[:n]]


# -- one picture's brief ----------------------------------------------------------------
SHAPE = {(1024, 1024): "Square", (1536, 1024): "Wide landscape, 3:2", (1024, 1536): "Tall portrait, 2:3"}


def _cap(s):
    return s[:1].upper() + s[1:]


def frame_rules(job):
    """What kind of picture it is, and how to frame it."""
    name = job.name
    if job.kind == 'ground':
        return ("A flat print on the two facing pages of the open book, seen from directly above: fill the whole picture "
                "edge to edge, with no perspective, no horizon and nothing standing up on it. Keep it continuous across "
                "the middle fold, and calm where the characters stand. No text.")
    if job.kind == 'scenery':
        if '-mid-' in name:
            return ("A low strip of hills that stands in front of the sky at the back of the page: fill the drawn shape and "
                    "keep its outline, with the trees and bushes poking up from its top edge, and keep the plain area "
                    "around it plain. Keep it soft and calm so the characters in front stand out. No text.")
        return ("A backdrop panel that stands along the back of the page: fill the drawn shape edge to edge and keep its "
                "exact outline, size and position, including the scalloped top edge, and keep the plain area around it "
                "plain. Keep it soft and calm so the characters in front stand out. No text.")
    return ("A cut-out: paint only the subject, whole and uncropped, with a little space around it, on a transparent "
            "background (plain white is fine too). No border, frame, drop shadow, floor or ground line, and no text.")


def brief(job, size):
    """The full request for one picture, as text: works pasted into a chat on its own,
    best with the job's drawing attached."""
    name, card, page = job.name, job.card, job.page
    lines = [f"Picture {name}."]
    what = describe(name)
    lines.append(f"Paint {what}.")
    anchor = WHO.get(name) or WHO.get(card)
    if anchor:
        lines.append(anchor)
    if job.first:
        person = card in CHARACTERS
        thing = SAME.get(card) or ("character" if person else
                                   re.sub(r'^(a|an|the|two|three) ', '', DESC.get(card) or 'thing').split(',')[0])
        same = ("face, fur, colours and painting style" if card in ANIMALS else
                "skin, sleeves, colours and painting style" if card in HANDS else
                "face, hair, clothes, colours and painting style" if person else "design, colours and painting style")
        lines.append(f"Same {thing} as in your painting of {job.first} earlier in this chat: keep the {same} "
                     f"identical, and change only this: {state_words(name)}.")
    if job.kind == 'scenery' and '-tuft-' not in name:
        side, other = ('left', name.replace('-L-', '-R-')) if '-L-' in name else ('right', name.replace('-R-', '-L-'))
        if (GUIDES / f'{other}.png').exists():
            if side == 'left':
                lines.append(f"This is the left-hand panel of a pair; {other} is the right-hand one.")
            else:
                lines.append(f"This is the right-hand panel of a pair: paint it to match your painting of {other} "
                             f"earlier in this chat, so the two join up as one wall or sky.")
    where, _, mood = SCENES[page]
    lines.append(f"Scene: {where}. The feeling: {mood}.")
    if page in NIGHT and job.kind == 'cutout':
        lines.append("Paint it in clear, even light with its true colours: the game adds the night light itself.")
    cols = main_colours(tuple(job.members), card in CHARACTERS and card not in ANIMALS)
    if cols:
        lines.append("Main colours to match: " + ', '.join(f"{n} {h}" for n, h, _ in cols) + ".")
    follow = (f"Follow the attached drawing for the {'pose' if card in CHARACTERS else 'shape'}, proportions, "
              f"framing and placement.")
    if job.kind == 'ground':
        follow = "Follow the attached drawing for the layout, colours and pattern."
    elif job.kind == 'scenery':
        follow = "Follow the attached drawing for the shape, layout and colours."
    lines.append(follow)
    if name in LABELS:
        lines.append(LABELS[name])
    w, h = size
    lines.append(f"Shape: {SHAPE[(w, h)]} ({w} x {h}). {frame_rules(job)}")
    return '\n'.join(lines)


def scene_text(page):
    where, story, mood = SCENES[page]
    return f"{_cap(where)}. {story} The feeling: {mood}."


def cast_text():
    out = []
    for c in CAST:
        col = f", {c['colour'][0]} {c['colour'][1]}" if c['colour'] else ''
        ages = '; '.join(f"{a}{': ' + d if d else ''}" for a, d, _ in c['ages']) if c['id'] in ('you', 'partner') else ''
        aka = f", {c['aka']}" if c.get('aka') else ''
        out.append(f"- {c['name']}{aka}{col}: {c['look']}{' Through the book: ' + ages + '.' if ages else ''}")
    return '\n'.join(out)


FONT_DIRS = ['/usr/share/fonts/truetype/dejavu/', '/usr/share/fonts/truetype/liberation/', '/Library/Fonts/',
             '/System/Library/Fonts/Supplemental/', 'C:/Windows/Fonts/']


def _font(size, bold=False):
    names = (['DejaVuSans-Bold.ttf', 'LiberationSans-Bold.ttf', 'Arial Bold.ttf', 'arialbd.ttf'] if bold else
             ['DejaVuSans.ttf', 'LiberationSans-Regular.ttf', 'Arial.ttf', 'arial.ttf'])
    for d in FONT_DIRS:
        for n in names:
            try:
                return ImageFont.truetype(d + n, size)
            except OSError:
                pass
    return ImageFont.load_default(size=size)


def _wrap(text, font, width):
    lines, line = [], ''
    for word in text.split():
        trial = f"{line} {word}".strip()
        if font.getlength(trial) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line] if line else lines


def cast_sheet():
    """Who is who, as one labelled picture: each character at each age, from the
    game's own drawings. For the page, and to attach to a chat's first message."""
    ink, soft, paper = (59, 44, 36), (118, 88, 74), (241, 234, 220)
    W, pad, left, cell, img_h, cap_h, gap = 2000, 44, 380, 200, 180, 62, 30
    title_h = 150
    H = title_h + len(CAST) * (img_h + cap_h + gap) + pad
    sheet = Image.new('RGB', (W, H), paper)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 34), "One More Time: the cast", font=_font(50, True), fill=ink)
    d.text((pad, 98), "Who is who, from the game's simple placeholder drawings. Paint them in the brief's style, "
           "not like these drawings.", font=_font(24), fill=soft)
    f_name, f_aka, f_cap = _font(32, True), _font(23), _font(21)
    y = title_h
    for c in CAST:
        d.line([(pad, y - gap // 2), (W - pad, y - gap // 2)], fill=(215, 200, 178), width=2)
        ty = y + 20
        for line in _wrap(c['name'], f_name, left - pad - 20):
            d.text((pad, ty), line, font=f_name, fill=ink)
            ty += 40
        if c.get('aka'):
            d.text((pad, ty), c['aka'], font=f_aka, fill=soft)
            ty += 34
        if c['colour']:
            ty += 8
            d.ellipse([pad, ty, pad + 30, ty + 30], fill=c['colour'][1], outline=ink, width=2)
            d.text((pad + 42, ty + 2), f"{c['colour'][0]} {c['colour'][1]}", font=f_aka, fill=ink)
        x = left
        for age, _, guide in c['ages']:
            im = Image.open(GUIDES / f'{guide}.png').convert('RGBA')
            im = im.crop(im.getbbox())
            im.thumbnail((cell - 16, img_h))
            sheet.paste(im, (x + (cell - im.width) // 2, y + img_h - im.height), im)
            cy = y + img_h + 8
            for line in _wrap(age, f_cap, cell - 10)[:2]:
                d.text((x + (cell - f_cap.getlength(line)) / 2, cy), line, font=f_cap, fill=ink)
                cy += 25
            x += cell
        y += img_h + cap_h + gap
    return sheet


def opener():
    return (
        "I'm making the art for One More Time, a gentle, poetic video game played on a 3D paper pop-up book: a whole life, "
        "from a baby's peekaboo to a last goodnight, in fourteen spreads. In this chat I'll send you the game's simple "
        "placeholder drawings one at a time, each with a short brief, and you repaint each drawing as a finished "
        "illustration for the book.\n\n"
        "The style, always the same:\n" + '\n'.join(f"- {r}" for r in STYLE_RULES) + "\n\n"
        "The rules for every picture:\n" + '\n'.join(f"- {r}" for r in RULES) + "\n\n"
        "The cast:\n" + cast_text() + "\n\n"
        "If I attach pictures to this message, they show the look I'm after, or who is who. "
        "Please answer this message with just \"Ready\": don't paint anything yet."
    )


OPENER = opener()


if __name__ == '__main__':
    # python3 tools/paint/brief.py p05-them-2 ...   prints each picture's brief
    import sys
    sys.path.insert(0, str(HERE))
    from jobs import load_jobs, canvas_for
    jobs = {j.name: j for j in load_jobs()}
    if len(sys.argv) == 1:
        print(OPENER)
    for name in sys.argv[1:]:
        j = jobs[name]
        print(brief(j, canvas_for(j)[2]), '\n')
