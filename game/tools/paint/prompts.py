"""Prompts for painting over the guides: one house style, and what each thing is.

The model sees the guide (the game's own drawing) and a prompt. The drawing
already says where everything goes; the prompt says what it is, and how to
paint it. Descriptions are keyed 'page.id' (p01.mum) or just 'id', with the
state's own words added where a card has several states.
"""
import re

STYLE = (
    "Repaint this drawing as a finished illustration for a hand-made children's pop-up book: "
    "cute, warm and storybook-like, in soft gouache with visible brush texture and a little paper grain, "
    "gentle golden-hour colours, simple rounded shapes, thin warm dark-brown outlines and soft shading. "
    "People are sweet and chibi-like, with dot eyes with a tiny white highlight and rosy pink cheeks."
)
KEEP = (
    "The drawing is a guide: keep its composition, pose, proportions, outline, colours and placement, "
    "and every object in it, but make it lovely, adding painterly detail and charm. "
    "Never add text, letters or numbers."
)
CUTOUT = (
    "Paint only the subject, on a fully transparent background: no border, no frame, no drop shadow, "
    "no ground or floor under it, nothing else around it."
)
SCENERY = (
    "This is a painted panel of a pop-up book: fill the whole shape edge to edge and keep its outline, "
    "including any scalloped or cloud-shaped top edge. The plain area around the shape is just the background."
)
GROUND = (
    "This is a flat print on a book page seen from directly above: fill the whole picture edge to edge, "
    "with no perspective, no horizon and nothing standing up on it."
)
REF = (
    "The second picture shows how this same thing was already painted: match its design, face, hair, clothes, "
    "colours and painting style exactly, changing only what the drawing changes."
)

# who and what -----------------------------------------------------------------
YOU = "you, the main character, whose colour is blue"
DESC = {
    # the cover and the act cards
    'cover': "the closed book's cover art",
    'act1.act1': "a big red paper exclamation mark", 'act2.act2': "a big red paper question mark",
    'act3.actmark': "a big red paper question mark", 'act3.stop': "a big red paper full stop (a round dot)",
    'act4.act4': "a big red paper full stop and comma", 'act4.little-hand': "a small child's hand and arm reaching in from the side",
    'act5.act5': "three big red paper dots", 'act5.dot': "a big red paper dot",
    # page 1
    'p01.mum': "a young mum with long brown hair in a red dress, playing peekaboo with her baby",
    'p01.baby': "a cute baby (you) sitting in a little blue romper",
    'p01.window': "a piece of nursery wall with a night window: a moon and stars, and a window sill",
    'p01.cloud': "a small fluffy cloud", 'p01.bed': "a little bed with a sleeping cat in it",
    'p01.blanket': "a soft blanket draped over a sleeping cat",
    # page 2
    'p02.fridge': "a cute old kitchen fridge", 'p02.magnets': "three fridge letter magnets",
    'p02.clock': "a wooden cuckoo clock on a post", 'p02.bird': "a little cuckoo bird holding a small card",
    'p02.door': "a closed wooden hall door", 'p02.sky': "a painted sky with a cloud, on a pole",
    'p02.lamp': "a floor lamp", 'p02.dad': "a dad with short hair in a green jumper, arms up, playing with his toddler",
    'p02.kid': "a toddler (you) in blue, being thrown up in the air, delighted",
    # page 3
    'p03.mum': "a mum in a red cardigan sitting on a chair, reading a bedtime story aloud",
    'p03.slippers': "a pair of cosy slippers", 'p03.toybox': "a little wooden toy box",
    'p03.kidbed': "a small child (you) tucked up in bed with a blue blanket",
    'p03.storybook': "an open children's picture book on a little stand, with simple pictures on its pages",
    'p03.lamp': "a little bedside lamp, glowing warmly", 'p03.fox': "a small, cute orange fox",
    # page 4
    'p04.friends': "three teenage friends sitting together on a stone sea wall",
    'p04.gull': "a seagull standing on a wooden post", 'p04.ice': "a small floe of ice", 'p04.ice2': "a small floe of ice",
    'p04.pier': "a wooden pier on posts in the sea, with a lamp post", 'p04.sign': "a little sign showing the weather",
    'p04.ladder': "a metal ladder at the side of a pier", 'p04.you': "a teenager (you) in blue swimwear standing on the pier",
    'p04.swim': "swimmers' heads bobbing in the sea", 'p04.splash': "a big splash of sea water",
    'p04.ask': "a big red question mark rising out of the sea",
    # page 5
    'p05.shed': "the back wall of a bike shed with posts and a tin roof, rain falling outside",
    'p05.bikes': "three bicycles, one with a bell", 'p05.door': "a wooden shed door",
    'p05.you': "a teenager (you) in a blue hoodie", 'p05.them': "a teenager in a yellow hooded raincoat, your first love",
    # page 6
    'p06.lights': "a dark party wall with string lights", 'p06.staff': "a member of the venue's staff, stacking chairs at the end of the night",
    'p06.uncles': "two uncles at a table with mugs, arguing happily", 'p06.row': "a speech bubble full of scribble",
    'p06.cake': "a three-tier wedding cake", 'p06.menu': "a menu card with a plate, knife and fork",
    'p06.rota': "a work rota pinned on the wall, one day ringed in red",
    'p06.couple': "a just-married couple slow dancing: you in a dark blue suit and your partner in a white dress",
    'p06.phone': "a phone on a little table next to a pint glass", 'p06.box': "a little ring box",
    # page 7
    'p07.city': "a window onto a city at night", 'p07.clock': "a round wall clock",
    'p07.hands': "a pair of clock hands", 'p07.coat': "a chair with a yellow raincoat hung over it",
    'p07.table': "a little hospital side table with a mug", 'p07.magazine': "a magazine",
    'p07.you': "an adult (you) in blue, waiting by the bed", 'p07.bed': "a hospital bed with your partner in it, about to give birth",
    'p07.hand': "your partner's hand reaching out", 'p07.baby': "a newborn baby swaddled in a blanket",
    'p07.midwife': "a kind midwife in scrubs",
    # page 8
    'p08.fridge': "a family kitchen fridge", 'p08.yes-magnets': "three fridge letter magnets",
    'p08.wheel': "a little season wheel on a post", 'p08.door': "an old wooden door",
    'p08.table': "a kitchen table", 'p08.bills': "a pile of bills", 'p08.phone': "a phone",
    'p08.yes-card': "a little card", 'p08.laptop': "a laptop", 'p08.window': "a kitchen window with a cloudy sky",
    'p08.lamp': "a floor lamp", 'p08.you': "a parent (you) in blue, arms up, playing with their kid",
    'p08.kid': "a small kid in teal, on their parent's shoulders", 'p08.form': "an official form with a red stamp",
    'p08.groan': "a speech bubble",
    # page 9
    'p09.slide': "a playground slide with a ladder", 'p09.cereal': "a cereal box, a bowl and a spoon",
    'p09.birds': "a window at dawn with birds in the sky", 'p09.car': "a little family car with a kid in the back seat and a dad beside it",
    'p09.torch': "a torch", 'p09.youngest': "two grown-ups at a party and a small child in a party hat",
    'p09.monsters': "a kid in bed at night, with something under the bed", 'p09.handhold': "a parent and a kid holding hands",
    'p09.story': "a kid in bed with a book", 'p09.swing': "a swing frame", 'p09.seat': "a kid on a swing seat",
    'p09.bench': "a park bench", 'p09.drawers': "a chest of drawers", 'p09.nextweek': "a calendar page with one day ringed",
    'p09.telephone': "an old telephone on a little table", 'p09.runner': "an adult (you) in blue, running",
    # page 10
    'p10.table': "a kitchen table", 'p10.mug-down': "a mug", 'p10.window': "a window with a warm evening sky",
    'p10.lamp': "a floor lamp", 'p10.you': "a parent in their fifties (you) in blue, with grey at the temples",
    'p10.mug': "a mug", 'p10.kid-up': "a lanky nine-year-old kid in teal, being lifted up high, delighted",
    'p10.kid': "a lanky nine-year-old kid in teal, running in with arms up",
    'p10.fold': "a soft strip of warm golden light", 'p10.fold-scene': "a tiny dad crouching beside a tiny child",
    'p10.dot': "a big red paper full stop (a round dot)",
    # page 11
    'p11.you': "an old person (you) in a cosy armchair, in a blue cardigan", 'p11.glasses': "a pair of reading glasses",
    'p11.grandkid': "a small grandchild in purple", 'p11.side-table': "a little side table",
    'p11.tape': "a roll of sticky tape", 'p11.lamp': "a floor lamp",
    'p11.book': "a very old, much-loved picture book, mended with tape, open on a stand",
    'p11.sheet': "a loose page from an old picture book", 'p11.doorway': "your grown-up kid in teal standing in a doorway, on the phone",
    # page 12
    'p12.window': "a window with golden light", 'p12.you': "an old person (you) in a cosy armchair, in a blue cardigan",
    'p12.glasses': "a pair of reading glasses", 'p12.tell': "a big speech bubble full of scribbles",
    'p12.sky': "a painted sky with a cloud, on a pole", 'p12.door': "a wooden door",
    'p12.kid': "your grown-up kid in teal, arms up, playing with their own child",
    'p12.grandkid': "a small grandchild in purple, on their parent's shoulders",
    # page 13, 14 (the old bedroom, also used by page 14)
    'window': "a bedroom window at night with rain", 'lamp': "a bedside lamp", 'side-table': "a little bedside table",
    'box': "a little ring box", 'bed': "an old double bed seen from its foot, with two very old people with grey hair on the pillows",
    'hands': "two old hands holding on to each other", 'coat': "a door with a yellow raincoat hanging on a hook beside it",
    'p14.mem-mum': "a mum playing peekaboo", 'p14.mem-dad': "a dad with a toddler on his shoulders",
    'p14.mem-kid': "a small kid", 'p14.mem-sea': "a wooden pier and a bike shed side by side by the sea",
    'p14.mem-fox': "a small orange fox in an open picture book",
    # the back cover
    'back.fox': "a small, cute orange fox in his den", 'back.kid': "a toddler (you) in blue, arms up",
}

# extra words for a state, by key in the card's state
STATE_WORDS = [
    (r'"hide": true', "hiding her face behind both hands"),
    (r'"hide": false', "arms flung up, a huge grin: BOO!"),
    (r'"laugh": true', "laughing with arms up"),
    (r'"sleepy": true', "sleepy, eyes half closed"),
    (r'"asleep": true', "fast asleep, eyes closed"),
    (r'"tired": true', "tired, eyes closed"),
    (r'"groan": true', "groaning, eyes squeezed shut"),
    (r'"lit": true|"on": true', "lit up"),
    (r'"open": true', "open"),
    (r'"open": false', "closed"),
    (r'"up": true', "held up high"),
]

SCENERY_DESC = {
    'back': "a painted backdrop: the sky or the papered wall of the room behind the scene",
    'mid': "low painted hills with little round trees and bushes",
    'tuft': "a little clump of grass and flowers",
}


def kind_of(name, e):
    if '-ground-' in name:
        return 'ground'
    return 'scenery' if e.get('scenery') and '-tuft-' not in name else 'cutout'


def describe(name, e):
    page = re.match(r'^([a-z]+\d*)', name).group(1)
    pid = e.get('id', '')
    if e.get('scenery'):
        part = 'tuft' if 'tuft' in pid else 'mid' if 'mid' in pid else 'back'
        return SCENERY_DESC[part]
    if '-ground-' in name:
        return "the floor or ground of the scene"
    d = DESC.get(f'{page}.{pid}') or DESC.get(pid) or pid.replace('-', ' ')
    import json
    st = json.dumps(e.get('state') or {})
    extra = [w for pat, w in STATE_WORDS if re.search(pat, st)]
    return d + (', ' + ', '.join(extra) if extra else '')


def prompt_for(name, e, kind, has_ref=False):
    what = describe(name, e)
    parts = [STYLE, f"It shows {what}.", KEEP]
    parts.append({'cutout': CUTOUT, 'scenery': SCENERY, 'ground': GROUND}[kind])
    if has_ref:
        parts.append(REF)
    return ' '.join(parts)


if __name__ == '__main__':
    # python3 tools/paint/prompts.py p01-mum-1 …  prints the prompt for each guide
    import json, sys
    from pathlib import Path
    h = json.loads((Path(__file__).resolve().parent / 'harvest.json').read_text())
    entries = {e['name']: e for k in ('arts', 'grounds') for e in h[k].values()}
    for name in sys.argv[1:]:
        e = entries[name]
        print(f'{name}:\n{prompt_for(name, e, kind_of(name, e))}\n')
