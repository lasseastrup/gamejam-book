"""What each picture shows, and the house style for the image API.

The model sees the guide (the game's own drawing) and a prompt. The drawing
already says where everything goes; the prompt says what it is, and how to
paint it. prompt_for() is one self-contained request for the image API
(paint.py); the fuller briefs for a chat image tool are in brief.py.

Descriptions are keyed by card ('p01-mum'), with STATES saying what each of a
card's states shows, in order (p01-mum-1, p01-mum-2, ...).
"""
import re

# -- the house style ------------------------------------------------------------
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
    "This is a flat print on the two facing pages of a book, seen from directly above: fill the printed area "
    "edge to edge, with no perspective, no horizon and nothing standing up on it."
)
REF = (
    "The second picture shows how this same thing was already painted: match its design, face, hair, clothes, "
    "colours and painting style exactly, changing only what the drawing changes."
)

# -- what each card is -------------------------------------------------------------
DESC = {
    # the act cards
    'act1-actmark': "a big red paper exclamation mark",
    'act2-actmark': "a big red paper question mark",
    'act3-stop': "a big red paper full stop (a round dot)",
    'act4-actmark': "a big red paper punctuation mark",
    'act4-little-hand': "a small child's hand and arm in a purple sleeve, reaching in from the side",
    # page 1: peekaboo
    'p01-mum': "a young mum with long brown hair in a rust-red dress, playing peekaboo with her baby",
    'p01-baby': "a cute baby in a yellow romper",
    'p01-window': "a piece of nursery wall with a night window: a crescent moon and stars, and a window sill",
    'p01-cloud': "a small fluffy white cloud",
    'p01-bed': "a little bed with a grey cat curled up asleep on it",
    'p01-blanket': "a small pale blue baby blanket with a pattern of yellow and pink squares and a darker blue hem along the top",
    'p01-crib': "a wooden baby crib seen from the side, with round posts and bars, a soft cream mattress, "
                "and a grey cat curled up asleep at its foot behind the bars",
    'p01-mumbust': "a young mum with long brown hair in a rust-red dress, close up like a portrait: her head, shoulders "
                   "and upper arms, down to the elbows, with a big happy face, smiling eyes and a huge grin: she has just "
                   "played peekaboo",
    'p01-hands': "a young mum's two hands side by side, fingers spread, on forearms in rust-red sleeves with cream cuffs "
                 "that slant down and out to the elbows",
    'p01-mobile': "the wooden stand of a baby's mobile: a tall thin wooden pole on a small base, with a curved wooden arm "
                  "at the top and a thread hanging down from the end of the arm",
    'p01-nightsky': "a round paper wheel printed as a little night sky: deep blue, with a pale yellow crescent moon, "
                    "small yellow stars, a dotted gold ring near the rim and a brass rivet in the middle",
    # page 2: the top of the world
    'p02-fridge': "a tall pale-blue kitchen fridge",
    'p02-fridgebody': "a tall pale-blue kitchen fridge with its door taken off, showing the inside: a freezer compartment "
                      "at the top, shelves with a bottle of milk, a wedge of cheese, three eggs and a red jelly, and a "
                      "salad drawer at the bottom",
    'p02-fridgedoor': "the front door of a pale-blue kitchen fridge, with a handle, a child's drawing of a sun and a hill "
                      "held on by a magnet, and three round fridge magnets: red, blue and green",
    'p02-chain': "a little brass cuckoo-clock chain with a carved wooden pine-cone weight on the end",
    'p02-magnets': "three blank fridge magnets in a row: red, yellow and blue",
    'p02-clock': "a little wooden cuckoo clock on a post",
    'p02-bird': "a little yellow cuckoo bird holding a blank white card",
    'p02-door': "a closed wooden hall door",
    'p02-sky': "a painted blue sky with a white cloud, on a pole",
    'p02-lamp': "a floor lamp with a yellow shade",
    'p02-dad': "a dad with short dark hair in a green jumper, arms up, playing with his toddler",
    'p02-kid': "a toddler in blue, being thrown up in the air",
    # page 3: the fox on page four
    'p03-mum': "a mum in a rust-red cardigan sitting on a wooden chair, reading a bedtime story aloud",
    'p03-slippers': "a pair of pink slippers",
    'p03-toybox': "a red-orange wooden toy box with a yellow circle and a blue square on the front",
    'p03-kidbed': "a small child tucked up in bed under a lilac blanket",
    'p03-storybook': "a little children's board book standing open on a small wooden stand, cream pages with a wavy line "
                     "at the top of the left page and little dots for page numbers: on the left page a little white cloud "
                     "(page one), on the right page a dark round hole, the fox's empty den (page four)",
    'p03-leaf1': "one leaf of a little children's board book: a single cream page, the right-hand page of the open book, "
                 "with a wavy line at the top and little dots for the page number",
    'p03-leaf2': "one leaf of a little children's board book: a single cream page, the right-hand page of the open book, "
                 "with a wavy line at the top and little dots for the page number",
    'p03-leaf3': "one leaf of a little children's board book: a single cream page, the right-hand page of the open book, "
                 "with a wavy line at the top and little dots for the page number",
    'p03-lamp': "a floor lamp with a yellow shade",
    'p03-fox': "a small, cute orange fox's head and tail",
    'p03-kid': "a small child in blue pyjamas sitting up in bed, seen from the waist up, hands resting at the sides",
    'p03-bed': "a little wooden bed seen from the side, its headboard on the left, with a lilac quilt with soft folds over the covers",
    'p03-pillow': "a small soft white pillow",
    'p03-cord': "a lamp's pull cord: a thin cord with a small round wooden bead on the end",
    'p03-pagewheel': "a round card wheel, like the turning wheel of a pop-up book: cream card with a ribbed rim, "
                     "four curved red arrows going round, and a brass rivet in the middle",
    # page 4: the pier
    'p04-friends': "three teenage friends standing on a low stone sea wall",
    'p04-gull': "a white seagull standing on a wooden post",
    'p04-ice': "a small, pale floe of ice",
    'p04-pier': "a wooden pier on posts in the sea, with a lamp post at the end",
    'p04-sign': "a little weather sign on a post",
    'p04-ladder': "a tall metal ladder",
    'p04-you': "a teenager in a blue swimsuit standing on the pier",
    'p04-swim': "swimmers' heads bobbing in the sea",
    'p04-splash': "a splash of sea water with two flying drops",
    # page 5: the bike shed
    'p05-shed': "the back wall of a bike shed with wooden posts and a tin roof, rain falling outside and grass below",
    'p05-bikes': "three red bicycles in a row, one with a little yellow bell",
    'p05-door': "a wooden shed door",
    'p05-you': "a teenager with short dark hair in a blue hoodie",
    'p05-them': "a teenager with long brown hair in a yellow hooded raincoat",
    # page 6: all of them
    'p06-lights': "the wall of a party hall with strings of little lights",
    'p06-staff': "a member of the venue's staff dressed in black, stacking chairs at the end of the night",
    'p06-uncles': "two old uncles at a little table with mugs, arguing happily: one in purple, one in brown with glasses",
    'p06-row': "a speech bubble full of wavy scribble (an argument)",
    'p06-cake': "a three-tier white wedding cake with pink icing swirls and a cherry on top, on a little table",
    'p06-menu': "a menu card with a plate, knife and fork",
    'p06-rota': "a work rota pinned on the wall, one day ringed in red",
    'p06-couple': "a just-married couple slow dancing: one in a dark blue suit, one in a white dress",
    'p06-phone': "a phone propped in an empty pint glass on a little table, as a speaker",
    'p06-box': "a little ring box",
    # page 7: one more push
    'p07-city': "a window onto a city at night, with tall buildings",
    'p07-clock': "a round white wall clock with no hands, on a post",
    'p07-hands': "a pair of black clock hands",
    'p07-coat': "a yellow raincoat hung over a wooden chair",
    'p07-table': "a little hospital side table with a blue mug on it",
    'p07-magazine': "a pink magazine with a red circle on the cover",
    'p07-you': "an adult with short dark hair in blue",
    'p07-bed': "a hospital bed with a woman with long brown hair lying in it, about to give birth",
    'p07-hand': "a hand and arm reaching out",
    'p07-baby': "a newborn baby swaddled in a white blanket, asleep",
    'p07-midwife': "a kind midwife in sage-green scrubs, with her hair in a bun",
    # page 8: the bottom of the sky
    'p08-wheel': "a round season wheel in four coloured quarters (green, yellow, orange and pale blue) "
                 "with a red pointer on top, on a post",
    'p08-door': "an old wooden door",
    'p08-table': "a long wooden kitchen table",
    'p08-bills': "a small pile of envelopes and bills",
    'p08-phone': "an old red telephone",
    'p08-yes-card': "a blank white card",
    'p08-laptop': "a grey laptop",
    'p08-window': "a kitchen window with a blue sky and a white cloud",
    'p08-you': "a parent with short dark hair in blue, both arms up high",
    'p08-kid': "a small kid with long brown hair in teal, arms up",
    'p08-form': "an official form with a red stamp",
    'p08-groan': "a speech bubble",
    # page 9: nobody rings a bell
    'p09-slide': "a red playground slide with a ladder",
    'p09-cereal': "a yellow cereal box with a red circle on it, a bowl of cereal and a spoon",
    'p09-birds': "a window at dawn: a peach sky, a rising sun and two birds",
    'p09-car': "a little blue family car",
    'p09-torch': "a blue torch",
    'p09-youngest': "two grown-ups at a party, one in lavender and one in rust, and a small child in blue in a red party hat between them",
    'p09-monsters': "a little kid tucked up in bed under a pale green blanket, at night",
    'p09-handhold': "an adult in blue holding hands with a kid in teal",
    'p09-story': "a little kid tucked up in bed under a pale green blanket",
    'p09-swing': "a tall swing frame",
    'p09-seat': "a kid in teal on a swing seat",
    'p09-bench': "a wooden park bench",
    'p09-drawers': "a wooden chest of drawers",
    'p09-nextweek': "a calendar page with one day ringed",
    'p09-telephone': "an old green telephone on a little table",
    'p09-runner': "an adult with short dark hair in blue",
    # page 10: full stop
    'p10-table': "a long wooden kitchen table",
    'p10-mug-down': "a red mug",
    'p10-window': "a window with a warm peach evening sky",
    'p10-you': "a parent in their fifties in blue, with grey at the temples",
    'p10-fold-scene': "a dad in a green jumper crouching beside a small child in blue",
    # page 11: read it again
    'p11-you': "an old person with grey hair in a blue cardigan, sitting in a cosy armchair",
    'p11-glasses': "a pair of round reading glasses",
    'p11-grandkid': "a small grandchild with brown hair in a bun, in purple",
    'p11-side-table': "a little side table",
    'p11-tape': "a roll of sticky tape",
    'p11-lamp': "a floor lamp with a yellow shade",
    'p11-book': "a very old, much-loved picture book, mended with strips of sticky tape, standing open on a stand",
    'p11-sheet': "a loose page from an old picture book",
    'p11-doorway': "a grown-up in teal standing in a dark doorway, talking on the phone",
    # page 12: the best lie there is
    'p12-you': "an old person with grey hair in a blue cardigan, sitting in a cosy armchair",
    'p12-tell': "a big speech bubble full of wavy scribbles",
    'p12-door': "a wooden door",
    'p12-kid': "a grown-up in teal, arms up, playing with their own child",
    'p12-grandkid': "a small grandchild in purple, arms up",
    # page 13 and 14: the old bedroom
    'p13-window': "a bedroom window at night with rain",
    'p13-lamp': "a floor lamp with a yellow shade",
    'p13-side-table': "a little bedside table",
    'p13-bed': "an old double bed seen from its foot, with two very old people with grey hair on the pillows",
    'p13-hands': "two old hands holding on to each other",
    'p13-coat': "a door with a yellow raincoat hanging on a hook beside it",
    'p14-bed': "an old double bed seen from its foot, with two very old people with grey hair on the pillows, both asleep",
    'p14-lamp': "a floor lamp, switched off",
    'p14-window': "a bedroom window at night with rain",
    'p14-mem-sea': "a tiny wooden pier and a bike shed side by side",
    'p14-mem-fox': "a small orange fox popping out of an open picture book",
    # the back cover
    'back-fox': "a small, cute orange fox in his den",
}

# what each state of a card shows, in order: <card>-1, <card>-2, ...
STATES = {
    'act4-actmark': ["a round full stop", "a comma"],
    'back-fox': ["just peeking out of his round den, tilted to one side",
                 "leaning further out of his den", "sitting up out of his den facing us, his tail curled out to the side"],
    'p01-baby': ["sitting, looking surprised, arms out", "laughing, both arms up"],
    'p01-mum': ["hiding her face behind both hands (peekaboo)", "arms flung up and a huge grin: boo!"],
    'p01-hands': ["seen from the front: the backs of her hands, held up over her eyes for peekaboo",
                  "seen from the other side (the back of the same card): her open palms, with soft creases, and the "
                  "darker insides of her sleeves"],
    'p02-dad': ["arms up, smiling", "arms still up, groaning, eyes squeezed shut"],
    'p02-kid': ["arms up, delighted", "arms up and knees tucked up, flying up in the air, delighted"],
    'p03-kidbed': ["eyes open, listening", "happy smiling eyes", "fast asleep, eyes closed"],
    'p03-kid': ["eyes open and a big grin", "fast asleep, eyes closed, smiling"],
    'p03-mum': ["arms open, reading aloud", "tired, eyes closed"],
    'p03-slippers': ["a fox's orange tail sticking up out of one slipper", "just the slippers, no tail"],
    'p03-leaf1': ["the front: a little yellow sun, and one dot",
                  "the back of the same card, printed mirror-wise so it reads right once the leaf has turned over to the left: a small green hill, and two dots"],
    'p03-leaf2': ["the front: a small green hill, and two dots",
                  "the back of the same card, printed mirror-wise so it reads right once the leaf has turned over to the left: a dark round hole, and three dots"],
    'p03-leaf3': ["the front: a green pointed hill like a tree, and three dots",
                  "the back of the same card, printed mirror-wise so it reads right once the leaf has turned over to the left: a red burst with an exclamation mark symbol (HELLO AGAIN), and four dots"],
    'p04-friends': [
        "in summer clothes (cream, white and pink), all three cheering with arms up, big grins, eyes shut",
        "in warm autumn clothes (rust, blue and green), arms down, smiling",
        "in summer clothes (cream, white and pink), arms down, smiling",
        "in summer clothes, all three cheering with arms up and big grins",
        "in summer clothes, arms down, rolling their eyes (eyes shut), smiling",
    ],
    'p04-sign': ["showing a rain cloud", "showing a cloud with the sun peeking out", "showing a bright sun"],
    'p04-swim': ["one swimmer's head bobbing in the waves", "four swimmers' heads bobbing in the waves"],
    'p04-you': ["standing, arms down, smiling", "eyes closed, smiling",
                "eyes closed, one hand up pinching their nose, ready to jump in"],
    'p05-door': ["closed", "standing open, dark inside"],
    'p05-them': ["arms down, a gentle smile", "mouth in a small surprised 'oh'", "a flat, unsure mouth",
                 "a big open grin and happy smiling eyes", "a big open grin, one arm reaching out to the side",
                 "eyes closed and a soft smile, arms down"],
    'p05-you': ["a small surprised 'oh' mouth", "a flat, unsure mouth", "a big open grin and happy smiling eyes",
                "a soft smile, one arm reaching out to the side, palm up"],
    'p06-box': ["closed", "open, with something glowing inside and a soft halo of light"],
    'p06-couple': ["smiling", "eyes closed, smiling"],
    'p06-lights': ["dark, with the little lights twinkling", "with the room lights on: pale and bright, ceiling lights and the strings of lights"],
    'p06-phone': ["playing music, a little music note floating above it", "its battery dead: dark screen, no music"],
    'p06-staff': ["standing between stacked chairs", "lifting a chair up over their head"],
    'p07-bed': ["lying calmly", "groaning, eyes squeezed shut", "happy, smiling"],
    'p07-hand': ["reaching out", "being held by another hand in a blue sleeve"],
    'p07-midwife': ["standing, arms down, smiling", "arms held out wide, mouth in a surprised 'oh'", "arms down, a big grin"],
    'p07-you': ["standing, arms down", "one arm reaching out"],
    'p08-groan': ["full of a wavy scribble (a groan)", "empty"],
    'p08-kid': ["arms up, standing", "arms up and knees tucked up, being lifted high"],
    'p08-laptop': ["open", "closed"],
    'p08-phone': ["ringing, with sound lines around it", "quiet, no sound lines"],
    'p08-wheel': ["turned as drawn", "turned to a new season", "turned to the next season"],
    'p08-you': ["smiling", "groaning, eyes squeezed shut"],
    'p09-car': ["with a child in the back seat, and a dad in green standing beside the car",
                "the dad now carrying the sleeping child in his arms",
                "the dad carrying the sleeping child, and the car's glovebox flap open"],
    'p09-drawers': ["the middle drawer pulled open", "all drawers closed"],
    'p09-monsters': ["two glowing eyes peeking out from under the bed", "the space under the bed lit up: nothing scary there"],
    'p09-runner': ["running, mid-stride", "standing still, arms down", "standing, holding a torch at their side",
                   "running, holding the torch", "standing, shining the torch out to the side, a soft yellow beam",
                   "sitting down, arms down", "standing, groaning, eyes squeezed shut",
                   "standing, eyes closed, a soft smile", "running, eyes closed, a soft smile"],
    'p09-story': ["reading a book", "hidden under the covers, reading by torchlight, with a warm glow"],
    'p09-telephone': ["quiet", "ringing, with sound lines around it", "with the handset lifted off, only the base left"],
    'p10-you': ["standing, one arm reaching out", "knees bent, crouching down, arms down", "standing, both arms up high"],
    'p11-grandkid': ["standing, arms down, smiling", "one arm reaching out, palm up",
                     "arms up, a big grin, happy eyes", "arms out a little, a big grin, happy eyes"],
    'p11-tape': ["a fat roll", "nearly used up, thin"],
    'p12-grandkid': ["arms up, standing", "arms up and knees tucked up, being lifted high"],
    'p12-kid': ["smiling", "groaning, eyes squeezed shut"],
    'p12-you': ["a big grin, happy eyes", "both arms up, a big grin"],
    'p13-bed': ["both lying on their backs, awake", "turned towards each other",
                "turned towards each other, a little red heart above them"],
    'p13-coat': ["the raincoat hanging still", "a single drop of rain dripping from the raincoat"],
    'p13-hands': ["holding hands", "holding hands tightly, a little red heart above them"],
    'p13-lamp': ["lit, glowing warmly", "dimmed, glowing faintly"],
    'p13-window': ["rain falling", "heavy rain", "heavy rain", "heavy rain"],
}

# a card that shows someone or something already painted on another card: that
# painting goes with the request, so it keeps the same face, clothes and colours
LIKE = {
    'p01-hands': ('p01-mum-1', "mum's hands, sleeves and skin"),
    'p01-mumbust': ('p01-mum-2', "mum's face, hair, skin and rust-red dress"),
    'p02-fridgebody': ('p02-fridge-1', "this fridge's colours and style"),
    'p02-fridgedoor': ('p02-fridge-1', "this fridge's door, colours and style"),
    'p03-kid': ('p02-kid-1', "this child's face, hair and blue clothes"),
    'p03-leaf1': ('p03-storybook-1', "the little book's cream pages, lines and dots"),
    'p03-leaf2': ('p03-storybook-1', "the little book's cream pages, lines and dots"),
    'p03-leaf3': ('p03-storybook-1', "the little book's cream pages, lines and dots"),
}
LIKE_REF = ("The second picture shows how {what} were already painted elsewhere in the book: match them exactly, "
            "in the same painting style, but follow the drawing for the pose and everything else.")

# the game writes these words on top of the picture: the painting leaves them blank
LABELS = {
    'p02-magnets-1': "Leave the magnets blank: the game puts a letter on each.",
    'p02-bird-1': "Leave the card blank: the game writes a word on it.",
    'p08-yes-card-1': "Leave the card blank: the game writes a word on it.",
    'p08-groan-2': "Leave the bubble empty: the game writes a word in it.",
}

# the painted panels behind each scene
SKY = {
    'act1': "a soft pink and peach dawn sky with a pale sun, small white clouds and two little birds",
    'act2': "a bright blue sky with white clouds and a pale sun",
    'act3': "a warm orange sunset sky with a big low sun, peach clouds and two little birds",
    'act4': "a soft blue sky with white clouds",
    'act5': "a deep blue night sky with stars and a moon behind a small cloud",
    'back': "a bright blue sky with white clouds and a pale sun",
    'p04': "a blue sky with white clouds over the sea, with a small green island and a little sailing boat",
    'p05': "a grey, rainy sky with soft clouds and falling rain",
    'p09': "a blue sky with white clouds and a pale sun",
}
HILLS = {
    'act1': "low rolling green hills with little round trees, a small pine and bushes",
    'act2': "low rolling green hills with little round trees, small pines and bushes",
    'act3': "low rolling olive-green late-summer hills with little round trees",
    'act4': "low rolling golden autumn hills with little orange trees",
    'act5': "low rolling dark blue hills at night with little dark trees",
    'back': "low rolling green hills with little round trees, small pines and bushes",
    'p05': "low rolling green hills with little round trees and a small pine",
    'p09': "low rolling green hills with little round trees, small pines and bushes",
}
WALL = {
    'p01': "the nursery wall: pale yellow wallpaper with tiny dots, a lace edge along the top and a little framed picture",
    'p02': "the hall wall: soft mint striped wallpaper with a little framed picture",
    'p03': "the bedroom wall at night: deep blue wallpaper with soft streaks and a little framed picture",
    'p06': "the party hall wall: deep raspberry wallpaper with a diamond pattern and a gold trim along the top",
    'p07': "the hospital room wall: pale mint, with a rail along it and a little framed picture",
    'p08': "the kitchen wall: golden striped wallpaper with a little framed heart picture",
    'p10': "the kitchen wall: peach wallpaper with a little dotted pattern and two framed pictures",
    'p11': "the living-room wall: sage green wallpaper with little dots and a framed picture",
    'p12': "the living-room wall: soft blue striped wallpaper with a little framed heart picture",
    'p13': "the bedroom wall: dusty pink striped wallpaper with a little framed picture",
}
FLOOR = {
    'act1': "green meadow grass with tiny flowers", 'act2': "green meadow grass with tiny flowers",
    'act3': "olive-green late-summer grass with tiny flowers", 'act4': "golden autumn grass with tiny flowers",
    'act5': "dark blue grass at night with tiny pale flowers",
    'p01': "warm wooden floorboards with a round rug with a pink scalloped edge on the left page",
    'p02': "peach and cream checked kitchen tiles",
    'p03': "wooden floorboards with a round rug with a blue scalloped edge on the left page",
    'p04': "the sea at the top and a sandy beach at the bottom, with a soft line of surf between them",
    'p05': "wet green grass with little puddles",
    'p06': "a dark wooden dance floor with a little confetti",
    'p07': "pale mint hospital floor tiles",
    'p08': "sage green and cream checked kitchen tiles",
    'p10': "wooden floorboards with a long red-edged rug across the middle of both pages",
    'p11': "light wooden floorboards with a round rug with a green scalloped edge on the left page",
    'p12': "wooden floorboards with a long blue-edged rug across the middle of both pages",
    'p13': "soft green carpet with a long pink-edged rug across the middle of both pages",
}
TUFT = "a little clump of grass with two flowers"

# people and animals, for sorting the sheets
CHARACTERS = {
    'act4-little-hand', 'back-fox', 'p01-baby', 'p01-mum', 'p01-bed', 'p01-blanket', 'p02-bird', 'p02-dad',
    'p02-kid', 'p03-fox', 'p03-kid', 'p03-kidbed', 'p03-mum', 'p01-hands', 'p01-mumbust', 'p04-friends', 'p04-gull', 'p04-swim', 'p04-you',
    'p05-them', 'p05-you', 'p06-couple', 'p06-staff', 'p06-uncles', 'p07-baby', 'p07-bed', 'p07-hand',
    'p07-midwife', 'p07-you', 'p08-kid', 'p08-you', 'p09-car', 'p09-handhold', 'p09-monsters', 'p09-runner',
    'p09-seat', 'p09-story', 'p09-youngest', 'p10-fold-scene', 'p10-you', 'p11-doorway', 'p11-grandkid',
    'p11-you', 'p12-grandkid', 'p12-kid', 'p12-you', 'p13-bed', 'p13-hands', 'p14-bed', 'p14-mem-fox',
}


def page_of(name):
    return name.split('-')[0]


def card_of(name):
    """p05-them-2 -> p05-them; p01-ground -> p01-ground."""
    return re.sub(r'-\d+$', '', name)


def state_no(name):
    m = re.search(r'-(\d+)$', name)
    return int(m.group(1)) if m else 1


def describe(name, e=None):
    """What one picture shows, in a phrase."""
    page, card = page_of(name), card_of(name)
    if name.endswith('-ground'):
        return FLOOR.get(page, "the floor of the scene")
    if '-scenery-' in name:
        if '-tuft-' in name:
            return TUFT
        if '-mid-' in name:
            return HILLS.get(page, HILLS['act1'])
        return SKY.get(page) or WALL.get(page) or "the backdrop behind the scene"
    d = DESC.get(card) or card.split('-', 1)[1].replace('-', ' ')
    states = STATES.get(card)
    if states and state_no(name) <= len(states):
        d += ', ' + states[state_no(name) - 1]
    return d


def state_words(name):
    states = STATES.get(card_of(name))
    if states and state_no(name) <= len(states):
        return states[state_no(name) - 1]
    # cards that step through many small changes: the drawing says what changed
    step = {'p07-city': "which windows are lit, exactly as in this drawing",
            'p11-book': "the pictures on the pages, the fox's lean and the strips of tape, exactly as in this drawing"}
    return step.get(card_of(name), "what differs, exactly as in this drawing") if state_no(name) > 1 else ''


def prompt_for(name, e, kind, has_ref=False):
    """One self-contained request for the image API. has_ref: True (the card's
    first state goes with it) or 'like' (a painting of the same someone, LIKE)."""
    parts = [STYLE, f"It shows {describe(name, e)}.", KEEP]
    parts.append({'cutout': CUTOUT, 'scenery': SCENERY, 'ground': GROUND}[kind])
    if name in LABELS:
        parts.append(LABELS[name])
    if has_ref == 'like':
        parts.append(LIKE_REF.format(what=LIKE[card_of(name)][1]))
    elif has_ref:
        parts.append(REF)
    return ' '.join(parts)


if __name__ == '__main__':
    # python3 tools/paint/prompts.py p01-mum-1 ...  prints the image API prompt for each picture
    # (python3 tools/paint/brief.py p01-mum-1 ... prints the chat brief)
    import sys
    sys.path.insert(0, __file__.rsplit('/', 1)[0])
    from jobs import load_jobs
    jobs = {j.name: j for j in load_jobs()}
    for name in sys.argv[1:]:
        j = jobs[name]
        print(f'{name} ({j.kind}):\n  {j.api_prompt()}\n')
