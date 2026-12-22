# ONE MORE TIME: Art list

> This belongs to the **first version** of the game (now in [`first-version/`](../first-version/README.md)). The game as it is now is described in [next-level.md](next-level.md).

Everything the book needs, page by page, so real art can replace the placeholder drawings. Right now every picture in the game is drawn in code.

★ marks the things the player taps.

## How the art goes in

The game is a 3D pop-up book on a table. Each picture is a **paper cut-out**. It stands up on a hinge at its bottom edge, wobbles when tapped, and folds flat when its moment is over. Some cut-outs lie flat or lean forward from the back of the page. The pages themselves carry flat printed pictures, like the sea or a road.

**Format.** This list assumes 2D painted cut-outs, because that is what the engine does now. If you would rather model in 3D (GLB), the same list works as a list of models.

- **PNG with transparency**, one file per picture.
- **Front view.** The camera looks down at the book from about 25°, so standing cut-outs are seen nearly straight on and a little from above. Paint them straight on, like a real pop-up.
- **Standing on the bottom edge.** The bottom of the image is where the card meets the page. Leave no gap under the feet.
- **No paper border needed.** The game cuts a white paper edge around the shape, and adds the card's thickness and shadow. If you want your own hand-cut edge instead, paint it, and I'll switch the automatic one off.
- **No words in the book.** The only lettering is in the found words: the YES magnets, the YES card and the YES in the groan. Everything else tells it in pictures. The poem floats above the book in the game's own type.
- **States are separate files, on the same canvas.** A character with three expressions is three PNGs of the same size, with the feet in the same place, so swapping them doesn't make the card jump.
- **Moving parts are separate cut-outs.** For example, the kid on Dad's shoulders is its own card, and so is the cloud that slides off the moon. Each of these is listed as its own row below.
- **★ things should read on a phone.** On a phone held sideways, a 4 cm thing is about the size of a fingertip, so give ★ things a strong, chunky silhouette and avoid thin sticks and fine detail. When a player is stuck, the game draws a soft gold glow around the outline of the thing to tap, so a clean edge helps.

**Size.** Imagine a real book with pages **25 × 20 cm** (the open spread is 50 × 20). Sizes below are how big each thing stands on that page. Paint at **100 px per cm**, so a 14 cm Dad is about 1400 px tall. Bigger is fine.

**Flat page prints** are seen from straight above, filling a page edge to edge: **2500 × 2000 px** per page, or 5000 × 2000 for a picture across the spread. Leave the page's own paper colour wherever there's no print. The game ages the paper as the life goes on.

**Naming, and painting over the game's own drawings.** Every picture in the game already exists as a drawing in code, in the right pose and size. `game/tools/paint/harvest.js` saves each one as a guide picture (295 drawings and 34 page grounds), named after where it first appears: `p01-mum-1` (Mum hiding), `p01-mum-2` (Mum, BOO!), `p04-ground-L`, and so on. The request sheets (`game/tools/paint/sheets.py`) turn them into an art brief for ChatGPT or another chat image tool, in [`story/art-brief/`](art-brief/art-brief.md): the house style, a labelled cast sheet, a note on each spread, and 281 cards, plus 28 optional ones, each with the picture to paint over, the name to save it as and a full brief describing it. Paint over a guide, keeping its pose and framing, and save it as `game/tools/paint/raw/<the same name>.png`, with a transparent background for cut-outs (a plain background also works). `fit.py` then lines it up and the game uses it in place of the drawing, once every state of that card is painted; anything not painted yet stays drawn. See "Painted art" in `game/README.md`.

## Where to start

The most visible art, in order:

1. **You at five ages.** You are on almost every page.
2. **Mum, Dad, the partner in the yellow raincoat, and your kid.**
3. **The book itself:** the cover, page paper and endpapers. It's on screen the whole time.
4. **The act-card punctuation:** five big red marks.
5. **Then page by page.** Pages 2, 4 and 13 are a good first set, because they have the most going on.

---

## The book

| Thing | Notes | Size |
|---|---|---|
| Front cover | Cloth or paper cover with the title ONE MORE TIME. This is the one place with real lettering. | 26 × 21 cm, 2600 × 2100 px |
| Back cover | Plain, matching the front | same |
| Spine | The strip between the covers | 2 × 21 cm |
| Endpapers | The inside of the covers. A pattern is nice. | 25 × 20 cm |
| Page paper | Blank page texture, seamless if possible. The game warms and spots it with age. | 2500 × 2000 px |
| Page edges | The stacked page block seen from the side | a seamless strip |
| Table | The wood under the book. Optional: there's a photo texture now. | seamless, 2048 px |

## Scenery

Every spread is set in a scene, drawn in code for now (`game/src/art/scenery.js`). Each scene has up to three layers, and any of them can be replaced by a painting:

- **Backdrops:** one panel standing along the back of each page, **24 × 11–12 cm** (2400 × 1150 px). Skies have a scalloped, cloud-shaped top edge; walls have a lace of small scallops, a skirting board and maybe a framed picture. Paint the top edge into the shape; the game cuts the paper border around it.
- **Hills:** a low layer just in front of the backdrop outdoors, **24 × 4 cm** (2400 × 400 px), with trees and bushes poking up from it.
- **Ground:** printed on the pages edge to edge, **2500 × 2000 px** per page, like the flat page prints above. Keep it calm where the cast stands, because the cut-outs stand on it.
- **Tufts:** little clumps of grass and flowers at the front corners of outdoor pages, about **2 cm** tall.

| Spread | Backdrop | Ground |
|---|---|---|
| Act I card | dawn sky, spring hills | meadow |
| 1 · Peekaboo | nursery wall: butter yellow, little stars | floorboards, round pink rug |
| 2 · The Top of the World | kitchen wall: mint stripes | cream and terracotta tiles |
| 3 · The Fox on Page Four | bedroom wall at night: dusky blue, stars | floorboards, round blue rug |
| Act II card | summer sky, hills | meadow |
| 4 · The Pier | summer sky with the sea on the horizon, an island and a sailboat | sea, foam and sand |
| 5 · The Bike Shed | grey rain sky, hills on the left | wet grass with puddles |
| 6 · All of Them | party wall: plum with gold diamonds | dark floorboards with confetti |
| Act III card | sunset sky, golden hills | golden meadow |
| 7 · One More Push | hospital wall: pale mint with a band | big mint tiles |
| 8 · The Bottom of the Sky | the kitchen again, papered butter yellow | cream and sage tiles |
| 9 · Nobody Rings a Bell | summer sky, hills with trees | meadow (the road is printed on top) |
| 10 · Full Stop | living room wall: peach with little flowers | floorboards, long red rug |
| Act IV card | morning sky, autumn hills | autumn meadow with leaves |
| 11 · Read It Again | living room wall: sage with little flowers | pale floorboards, round green rug |
| 12 · The Best Lie There Is | living room wall: blue stripes | floorboards, long blue rug |
| Act V card | night sky with the moon, dark hills | meadow at night |
| 13 · The Last One, 14 · One More Breath | bedroom wall: dusty rose stripes | sage carpet, long rose rug |
| The back cover | morning sky, spring hills | meadow |

## The cast

These characters are used on more than one page. Each pose listed is used somewhere. Sizes are standing height.

**You.** Blue is your colour all the way through.

| Age | Poses | Size | Pages |
|---|---|---|---|
| Baby, sitting | calm (mouth open, curious); laughing (arms up) | 6 cm | 1 |
| Toddler, about 3 | standing, arms up; tucked in mid-air, delighted | 6 cm | 2, back cover |
| Kid, about 4, lying in bed | eyes open; sleepy and happy; asleep | 7 cm long | 3 |
| Teen, about 16, swimwear | standing; eyes shut; eyes shut with nose pinched | 8.5 cm | 4 |
| Teen, about 16, clothes | standing; "oh!" mouth (the bump); flat embarrassed mouth; grinning; hand held out palm up; eyes closed, leaning in | 10 cm | 5 |
| Adult, 30s | standing, arms down; arm out holding a hand | 12 cm | 7 |
| Adult, 30s | arms up (holding a kid on your shoulders); arms up, groaning | 14 cm | 8 |
| Adult, 40s, runner | running; standing; sitting on a bench; holding a torch down; shining a torch; bent over with a sore back | 5 cm | 9 |
| Adult, 50s, grey temples | holding a mug; arms down, knees bent; arms up, lifting | 14 cm | 10 |
| Old, 70s, in an armchair | smiling; laughing hard; arms up, hands cupped round mouth. Glasses are a separate cut-out. | 11 cm | 11, 12 |
| Old, 80s, in bed | (part of the bed, see Page 13) | | 13, 14 |

**Mum**

| Pose | Size | Pages |
|---|---|---|
| Standing, both hands over her face | 14 cm | 1, 14 |
| Standing, BOO: arms up, huge grin | 14 cm | 1, 14 |
| Sitting on a chair, reading aloud; the same but tired, eyes closed | 11 cm | 3 |

**Dad**

| Pose | Size | Pages |
|---|---|---|
| Standing, arms up holding a kid on his shoulders; the same, groaning | 14 cm | 2, 14 |
| Carrying a sleepy kid in from the car | (part of the car scene, Page 9) | 9 |
| Crouched, knees bent, tiny, in the fold of the book | 2.5 cm | 10 |

**The partner,** in a yellow hooded raincoat. You met at 16 and they stay all the way to the end.

| Pose | Size | Pages |
|---|---|---|
| Teen, standing: smiling; "oh!" (the bump); flat embarrassed mouth; grinning; "um…"; arms out (yes); eyes closed, leaning in | 10 cm | 5 |
| Wedding: the two of you dancing as one cut-out, eyes open and happy; the same, eyes closed | 12 cm | 6 |
| In a hospital bed: eyes closed; groaning (pushing); happy smile. Their hand reaching out is a separate cut-out. | 18 cm wide | 7 |
| Old, in bed | (part of the bed, see Page 13) | 13, 14 |

**Your kid.** Teal is their colour.

| Age / pose | Size | Pages |
|---|---|---|
| Newborn bundle | 2.5 cm | 7 |
| About 4, on your shoulders: standing, arms up; tucked in mid-air | 6 cm | 8 |
| Kid moments | (part of each scene, see Page 9) | 9 |
| 9, "long and mostly elbows": running, arms up; held up high, delighted | 7 cm | 10 |
| Grown up, in a doorway, on the phone; the same, mouthing along with eyes closed | 10 cm | 11 |
| Grown up, arms up, a kid on their shoulders; the same, groaning | 14 cm | 12 |

**Your grandkid.** Purple is their colour.

| Pose | Size | Pages |
|---|---|---|
| Sitting on the arm of your chair; holding out a hand, palm up; cheering, arms up | 4.5 cm | 11 |
| On their parent's shoulders: standing, arms up; tucked in mid-air | 6 cm | 12 |
| A small hand and arm reaching in from the side | 1.5 cm | Act IV card |

**The fox.** A small orange fox from the picture book you love.

| Where | Poses |
|---|---|
| In the picture book, page four | jumping up out of his den (Page 3); the same in the old taped book, in four steps from lying down to standing (Page 11) |
| Hiding in a slipper | just his tail sticking out; out of the slipper, hopping (2.5 cm) |
| On the back cover, in his den | lying; half up; all the way up (6 cm tall) |

**Others:** a cat curled under a blanket (Page 1), three teen friends (Page 4), a midwife (Page 7), the wedding venue's staff member (Page 6), two arguing uncles (Page 6), and two grown-ups at a party (Page 9). Each is listed on its page.

---

## Page by page

### The cover
The closed book on the table: front cover, back cover and spine.

### The act cards
One big red paper punctuation mark per act, standing up from a plain spread: red paint with a dark ink outline, about 12 cm tall.

| Act | Mark |
|---|---|
| I | **!** |
| II | **?** |
| III | **?**, which folds down and a **.** rises in its place |
| IV | **.**, plus the same dot with a little tail tugged out of it (a comma), plus the grandkid's small hand |
| V | **. . .** three dots, 4 cm each |

### Page 1 · Peekaboo
*Morning, a nursery. You're a baby.*

| Thing | States | Size |
|---|---|---|
| ★ Mum | hands over face; BOO | 14 cm |
| ★ Baby you | calm; laughing | 6 cm |
| ★ Window: a piece of wall with a night window (moon, stars) and a sill | one | 8 × 8 cm |
| Cloud: separate, slides off the moon | one | 2 cm |
| ★ Little bed with a cat in it | one | 6 cm high, 9.5 cm long |
| Blanket: separate, lifts off the cat | one | 3 cm |

### Page 2 · The Top of the World
*Morning, the kitchen and hall. Dad throws you up in the air.*

| Thing | States | Size |
|---|---|---|
| ★ Fridge | one | 9 cm |
| ★ Cuckoo clock on a post | one | 7 cm |
| Cuckoo bird on its stick, separate; it pops up over the roof when the chain is pulled | one | 2.5 cm |
| Door | closed | 6 cm |
| Sky: a painted sky with a cloud, on a pole at the back | one | 14 cm wide, leans forward from the back edge |
| Floor lamp | one | 10 cm |
| ★ Dad | arms up; groaning | 14 cm |
| ★ Toddler you, on his shoulders, separate | standing; tucked in mid-air | 6 cm |

### Page 3 · The Fox on Page Four
*Evening, lamplight, your bedroom.*

| Thing | States | Size |
|---|---|---|
| Mum on a chair, reading | awake; tired | 11 cm |
| ★ The fox, separate | one (he hides behind the toy box, his tail peeking out, and slides out on a paper strip to stand by the book) | 2.5 cm |
| Toy box | one | 3 cm |
| ★ You in bed | eyes open; sleepy; asleep | 7 cm high, 15 cm long |
| ★ The picture book, open on a little stand | A board book whose three leaves really turn (the page wheel turns them), so nothing in it is ever redrawn. Page numbers are dots, not digits. The book under the leaves: page 1's left side (a cloud) and page 4's right side (the fox's den, empty). Each leaf is printed on both sides, the back mirror-wise: leaf 1, a sun and a hill; leaf 2, a hill and a dark hole; leaf 3, a tree and a red "!" burst (HELLO AGAIN). | 6.5 cm high, 14 cm wide |
| Bedside lamp | one | 6 cm |

### Page 4 · The Pier
*Noon, the seaside. You're 16.*

**Print:** the sea across the back of both pages, with waves and a horizon line. The front of the page is the shore.

| Thing | States | Size |
|---|---|---|
| Three friends sitting on a sea wall, as one cut-out | spring (jackets); summer (swimwear); cheering; rolling their eyes | 12 cm high, 15 cm wide |
| Gull on a post | plain; with a chip | 3.5 cm |
| Ice floes, two | one (they melt away in June) | 1 cm |
| The pier: deck, posts and a lamp post | one | 12 cm high, 15 cm wide |
| ★ Month sign on the lamp post, separate | April (rain cloud); May (sun behind a cloud); June (sun) | 3 cm |
| Ladder at the side of the pier | one | 4 cm |
| ★ Teen you on the pier | see the cast | 8.5 cm |
| Splash | one | 3 cm |
| Swimmers: heads bobbing in the water | your head alone; four heads | 2 cm high, 10 cm wide |
| ★ A big red **?** coming up out of the sea | one | 6.5 cm |

### Page 5 · The Bike Shed
*Afternoon, rain. Your first kiss.*

| Thing | States | Size |
|---|---|---|
| The back of the bike shed: wall, two posts, a tin roof, rain outside | one | 18 cm wide, leans forward from the back edge |
| ★ Three bikes, one with a bell | standing; then 1, 2, 3 fallen over like dominoes | 5.5 cm high, 16 cm wide |
| ★ Shed door | closed; open | 8.5 cm |
| ★ Teen you | see the cast | 10 cm |
| ★ The partner | see the cast | 10 cm |

### Page 6 · All of Them
*2 a.m., the wedding party's over.*

| Thing | States | Size |
|---|---|---|
| Back wall with string lights | party (dark, lights glowing); work lights on (bright) | 21 cm wide, leans forward |
| Staff member | standing; holding a chair over their head, chairs stacked | 10 cm |
| ★ Two uncles at a table, arguing, with mugs | one | 10 cm high, 15 cm wide |
| Their speech bubble, full of scribble, separate | one | 2.5 cm |
| Wedding cake, three tiers | upright; slowly sagging (4 steps) | 6 cm |
| ★ Menu card: a plate, knife and fork | one | 4.5 cm |
| ★ The rota on the wall, one day ringed in red | one | 5 cm, leans forward from the back |
| ★ The couple dancing | eyes open; eyes closed | 12 cm |
| ★ Phone on a table next to a pint | playing (screen lit, music notes); dead | 6.5 cm |
| ★ A little ring box, glowing inside | closed; open | 4 cm |

### Page 7 · One More Push
*Night into dawn, a hospital room.*

| Thing | States | Size |
|---|---|---|
| Window onto a night city | windows lighting up one by one. Either about 10 steps, or a dark version plus a lit version that I can blend. | 22 cm wide, leans forward |
| Wall clock | face | 5 cm |
| Clock hands, separate, they spin | one | 1 cm |
| Chair with the yellow raincoat over it | one | 7 cm |
| Side table with a mug | one | 4 cm |
| Magazine on it, separate | one | 1.7 cm |
| ★ You | standing; holding their hand | 12 cm |
| ★ Hospital bed with the partner | eyes closed; groaning; happy | 6 cm high, 18 cm long |
| ★ Their hand reaching out, separate | reaching; held in your hand | 2.5 cm |
| ★ Baby in a blanket, separate | one | 2.5 cm |
| Midwife | arms down, smiling; arms forward, "Push!"; grinning | 11 cm |

### Page 8 · The Bottom of the Sky
*Your kitchen, through spring, autumn and winter. Now you're the one doing the throwing.*

| Thing | States | Size |
|---|---|---|
| ★ Fridge | one | 9 cm |
| YES: three letter magnets, separate | one | 2 cm |
| Season wheel on a post | spring; summer; autumn; winter | 5 cm |
| Old door | one | 7 cm |
| ★ Kitchen table | one | 5 cm high, 10 cm wide |
| On it, separate: a pile of bills; a phone (ringing / quiet); a laptop (open / closed); a little card that says YES, hidden behind the laptop | as listed | 1.5–2.5 cm each |
| Window with a cloudy sky | one | 16 cm wide, leans forward |
| Floor lamp | one | 10 cm |
| ★ You, arms up | smiling; groaning | 14 cm |
| ★ Your kid on your shoulders, separate | standing; tucked in mid-air | 6 cm |
| ★ A form with a red stamp, held in your hand | one | 3.5 cm |
| ★ A speech bubble | closed, a long wavy groan line; open, YES inside | 3.5 cm |

### Page 9 · Nobody Rings a Bell
*A life in fast-forward. You run round a track while the last times go by.*

**Print:** an oval running track round both pages, with a dashed centre line.

Each memory stands up at the back of the page when you reach it. Tap it, and it folds away. All are about 5.5–6.5 cm high.

| ★ Memory | States |
|---|---|
| 1. A slide: ladder and a red slide | one |
| 2. Cereal for dinner: box, bowl, spoon | one |
| 3. A window at dawn, birds in the sky | one |
| 4. The car: a kid in the back seat pretending to be asleep, one eye open; Dad beside the car | before; Dad carrying the kid in; glovebox open |
| 4b. A torch, which comes out of the glovebox, separate | one (1 cm) |
| 5. Youngest in the room: two grown-ups, and you, small, in a party hat | one |
| 6. Monsters under the bed: your kid in bed, scared, two glowing eyes under it | dark; lit by a torch beam (kid smiling, no eyes) |
| 7. Holding hands: you and your kid | one |
| 8. Bedtime story: your kid in bed with a book | listening; under the covers reading by torchlight |
| 9. A swing frame | one |
| 9b. The seat with your kid on it, separate, it swings | one |
| 9c. A park bench | one (2 cm) |
| 10. A chest of drawers | open; slammed shut |
| 10b. A calendar page with one day ringed, separate, floats away | one (2 cm) |
| 11. A telephone on a little table | quiet; ringing; receiver lifted |
| ★ You running round the track | see the cast (5 cm) |

### Page 10 · Full Stop
*Golden evening, the kitchen. The last time you lift your kid.*

| Thing | States | Size |
|---|---|---|
| Kitchen table | one | 4 cm |
| Mug on the table, separate (appears when you put yours down) | one | 1.2 cm |
| Window, warm evening sky | one | 16 cm wide, leans forward |
| Floor lamp | one | 10 cm |
| ★ You | holding a mug; knees bent; arms up | 14 cm |
| Your mug, in your hand, separate | one | 1.3 cm |
| ★ Your kid | running in, arms up; held up high | 7 cm |
| ★ A glow in the fold: a soft strip of warm light along the middle of the book | one | 4.5 × 11 cm, flat |
| The tiny scene in the fold: Dad crouched, little you beside him | one | 2.5 cm (the camera zooms in on it) |
| ★ A red full stop | one | 4 cm |

### Page 11 · Read It Again
*Afternoon, the living room. You're old, and the fox book is mostly tape.*

| Thing | States | Size |
|---|---|---|
| ★ Old you in the armchair | smiling; laughing; arms up | 11 cm |
| Glasses, separate | one | 1 cm |
| ★ Grandkid on the arm of the chair, separate | sitting; palm held out; cheering | 4.5 cm |
| ★ Side table | one | 4 cm |
| ★ Roll of tape, separate | full; thin | 2.5 cm |
| Floor lamp | one | 8.5 cm |
| ★ The fox book, old, open on its stand | pages 1–4 as on Page 3 but worn. Page 4: the fox in four steps from lying flat to standing, with a grey "…" bubble while he's down and a red "!" burst when he's up. Tape strips get added over time: either about 15 separate strips I can lay on, or a few versions with more and more tape. | 7.5 cm high, 15 cm wide |
| ★ A loose page that falls out, separate | one | 4 cm |
| Your grown kid in the doorway, on the phone | on the phone; mouthing along | 10 cm |

### Page 12 · The Best Lie There Is
*Golden light, by the window. You watch your kid throw their kid.*

| Thing | States | Size |
|---|---|---|
| Window | one | 16 cm wide, leans forward |
| ★ Old you in the armchair | as Page 11 | 10.5 cm |
| Glasses, separate (they fly off when you laugh) | one | 1 cm |
| ★ A big speech bubble full of everything you could say, as scribbles | one | 4 cm |
| Sky with a cloud, on a pole at the back | one | 14 cm wide |
| Door | one | 6 cm |
| Your grown kid | arms up; groaning | 14 cm |
| Grandkid on their shoulders, separate | standing; tucked in mid-air | 6 cm |

### Page 13 · The Last One
*Night, rain, the bedroom. You're both very old.*

| Thing | States | Size |
|---|---|---|
| ★ Window with rain | light rain; heavy rain (two or three versions, so it flickers) | 15 cm wide, leans forward |
| ★ Bedside lamp | on; dim; off | 7 cm |
| Side table | one | 3 cm |
| ★ The little ring box from Page 6, on the table, separate | closed; open, glowing | 3.5 cm |
| ★ The old double bed seen from its foot: two grey heads on two pillows | heads apart, eyes open; turned towards each other; kissing (a small heart); asleep (for Page 14) | 8.5 cm high, 17 cm wide |
| ★ Two old hands holding on, on the blanket, separate | holding; squeezing (a small heart) | 2.5 cm |
| ★ Door, with the yellow raincoat on a hook beside it | dry; one drop of rain falling | 7 cm |

### Page 14 · One More Breath
*The same bedroom at night, asleep.* Memories rise up out of the bed, one per breath, and sink back.

| Memory | Notes |
|---|---|
| Mum hiding behind her hands, then BOO | reuses Page 1 |
| Dad with you on his shoulders | reuses Page 2 |
| The sea: the pier and the bike shed side by side | one cut-out, 7 cm high, 28 cm wide |
| The fox in his open book | one cut-out, 5 cm |

### The back cover
*Morning. The book opens by itself one last time.*

| Thing | States | Size |
|---|---|---|
| The fox in his den | lying; half up; all the way up | 6 cm |
| ★ Toddler you | standing, arms up; jumping | 8 cm |
